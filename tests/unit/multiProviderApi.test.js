import { validateSearchParams } from '../../api/_lib/validation.js';
import { searchJoobleJobs } from '../../api/_lib/providers/joobleProvider.js';
import { searchHimalayasJobs } from '../../api/_lib/providers/himalayasProvider.js';
import { executeUnifiedSearch } from '../../api/jobs/search.js';
import { checkRateLimit, clearServerCaches } from '../../api/_lib/rateLimitAndCache.js';

describe('Multi-provider serverless API helpers', () => {
  beforeEach(() => {
    clearServerCaches();
  });

  it('validates country codes, job types, work modes, and bounded pages', () => {
    const valid = validateSearchParams({
      country: 'in',
      jobType: 'Internship',
      workMode: 'Remote',
      page: '2',
      entryLevelOnly: 'true',
    });
    expect(valid.valid).toBe(true);
    expect(valid.params.country).toBe('India');
    expect(valid.params.countryConfig.joobleHost).toBe('in.jooble.org');

    expect(validateSearchParams({ country: 'Mars' }).valid).toBe(false);
    expect(validateSearchParams({ jobType: 'Bogus' }).valid).toBe(false);
    expect(validateSearchParams({ page: '999' }).valid).toBe(false);
  });

  it('handles missing Jooble credentials safely and post-filters unsupported job types', async () => {
    const { params } = validateSearchParams({
      country: 'India',
      location: 'Chandigarh',
      keywords: 'Java',
      jobType: 'Internship',
      workMode: 'Office',
    });

    const unconfigured = await searchJoobleJobs(params, { env: {} });
    expect(unconfigured.ok).toBe(false);
    expect(unconfigured.configured).toBe(false);
    expect(unconfigured.statusCode).toBe(503);

    const mockFetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        totalCount: 2,
        jobs: [
          {
            id: '10',
            title: 'Java Intern',
            location: 'Chandigarh',
            snippet: 'Office role',
            type: 'Internship',
            link: 'https://in.jooble.org/jpp/10',
            company: 'Tricity Labs',
          },
          {
            id: '11',
            title: 'Senior Dev',
            location: 'Chandigarh',
            snippet: 'Remote full time',
            type: 'Full-time',
            link: 'https://in.jooble.org/jpp/11',
            company: 'OtherCo',
          },
        ],
      }),
    });

    const configured = await searchJoobleJobs(params, {
      env: { JOOBLE_API_KEY_IN: 'dummy-in-key' },
      fetchImpl: mockFetch,
    });
    expect(configured.ok).toBe(true);
    expect(configured.jobs).toHaveLength(1);
    expect(configured.jobs[0].id).toBe('api-jooble-in-10');
  });

  it('skips Himalayas for Office/Hybrid and removes expired jobs when active', async () => {
    const office = validateSearchParams({ country: 'India', workMode: 'Office' }).params;
    const skipped = await searchHimalayasJobs(office, {
      fetchImpl: async () => {
        throw new Error('Must not fetch');
      },
    });
    expect(skipped.skipped).toBe(true);
    expect(skipped.jobs).toEqual([]);

    const remote = validateSearchParams({
      country: 'India',
      keywords: 'react',
      jobType: 'Internship',
      workMode: 'Remote',
    }).params;

    const nowSec = Math.floor(Date.now() / 1000);
    const liveLike = await searchHimalayasJobs(remote, {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          totalCount: 2,
          jobs: [
            {
              title: 'React Intern',
              companyName: 'CloudCo',
              employmentType: 'Intern',
              expiryDate: nowSec + 3600,
              applicationLink: 'https://himalayas.app/jobs/react-intern',
              guid: 'https://himalayas.app/jobs/react-intern',
            },
            {
              title: 'Expired Role',
              companyName: 'OldCo',
              expiryDate: nowSec - 100,
              applicationLink: 'https://himalayas.app/jobs/expired',
              guid: 'https://himalayas.app/jobs/expired',
            },
          ],
        }),
      }),
    });

    expect(liveLike.ok).toBe(true);
    expect(liveLike.jobs).toHaveLength(1);
    expect(liveLike.jobs[0].type).toBe('Internship');
  });

  it('supports partial success in executeUnifiedSearch and enforces rate limits', async () => {
    const { params } = validateSearchParams({ country: 'India', workMode: 'Remote' });
    const unified = await executeUnifiedSearch(params, {
      joobleFn: async () => ({
        provider: 'jooble',
        ok: false,
        configured: false,
        jobs: [],
        error: 'No key',
      }),
      himalayasFn: async () => ({
        provider: 'himalayas',
        ok: true,
        configured: true,
        jobs: [{ id: 'api-himalayas-1', title: 'Remote Eng' }],
        totalCount: 1,
        hasMore: false,
      }),
    });

    expect(unified.success).toBe(true);
    expect(unified.partial).toBe(true);
    expect(unified.jobs).toHaveLength(1);

    for (let i = 0; i < 30; i += 1) {
      expect(checkRateLimit('client-a').allowed).toBe(true);
    }
    expect(checkRateLimit('client-a').allowed).toBe(false);
  });
});
