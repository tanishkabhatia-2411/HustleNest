import {
  isValidNextPageUrl,
  mapApiJob,
  normalizeApiJobsList,
  fetchJobsFromApi,
  searchMultiProviderJobs,
} from '../../src/services/jobService.js';

describe('jobService.js', () => {
  describe('mapApiJob & normalizeApiJobsList', () => {
    it('safely maps valid records, strips unsafe HTML/URLs, handles missing fields, and removes 50-item cap', () => {
      const mapped = mapApiJob({
        slug: 'backend-dev',
        title: 'Backend Engineer',
        company_name: '',
        location: '',
        remote: false,
        description: '<script>evil()</script><p>Build <strong>APIs</strong> &amp; services.</p>',
        url: 'javascript:alert(1)',
        tags: ['Node', 'Node', 'SQL'],
      });

      expect(mapped).toMatchObject({
        id: 'api-backend-dev',
        title: 'Backend Engineer',
        company: 'Company not specified',
        location: 'Location not specified',
        externalUrl: '',
        skills: ['Node', 'SQL'],
      });
      expect(mapped.description).toContain('Build APIs & services.');
      expect(mapped.description).not.toContain('<p>');

      const batch = Array.from({ length: 75 }, (_, i) => ({
        slug: `job-${i}`,
        title: `Role ${i}`,
      }));
      expect(normalizeApiJobsList(batch)).toHaveLength(75);
      expect(normalizeApiJobsList(batch, 10)).toHaveLength(10);
      expect(mapApiJob(null)).toBeNull();
    });
  });

  describe('isValidNextPageUrl', () => {
    it('accepts matching HTTPS Arbeitnow origin URLs and rejects cross-origin, HTTP, or self-loop links', () => {
      expect(
        isValidNextPageUrl(
          'https://www.arbeitnow.com/api/job-board-api?page=2',
          'https://www.arbeitnow.com/api/job-board-api'
        )
      ).toBe(true);
      expect(isValidNextPageUrl('https://evil.example/api?page=2')).toBe(false);
      expect(isValidNextPageUrl('http://www.arbeitnow.com/api/job-board-api?page=2')).toBe(false);
      expect(
        isValidNextPageUrl(
          'https://www.arbeitnow.com/api/job-board-api',
          'https://www.arbeitnow.com/api/job-board-api'
        )
      ).toBe(false);
    });
  });

  describe('fetchJobsFromApi', () => {
    it('handles HTTP errors, invalid JSON, network failures, aborts, and concurrent deduplication', async () => {
      const http429 = await fetchJobsFromApi({
        fetchImpl: async () => ({ ok: false, status: 429 }),
      });
      expect(http429.success).toBe(false);
      expect(http429.error).toMatch(/429/);

      const badJson = await fetchJobsFromApi({
        fetchImpl: async () => ({
          ok: true,
          status: 200,
          json: async () => {
            throw new SyntaxError('bad');
          },
        }),
      });
      expect(badJson.success).toBe(false);
      expect(badJson.error).toMatch(/invalid json/i);

      const netErr = await fetchJobsFromApi({
        fetchImpl: async () => {
          throw new TypeError('Failed to fetch');
        },
      });
      expect(netErr.success).toBe(false);
      expect(netErr.error).toMatch(/unable to reach/i);

      const controller = new AbortController();
      controller.abort();
      const aborted = await fetchJobsFromApi({ signal: controller.signal, fetchImpl: async () => ({}) });
      expect(aborted.aborted).toBe(true);

      let callCount = 0;
      const slowFetch = async () => {
        callCount += 1;
        await new Promise((r) => setTimeout(r, 10));
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: [{ slug: 'concurrent-1', title: 'Concurrent Dev' }],
            links: { next: null },
            meta: { current_page: 1, per_page: 1 },
          }),
        };
      };

      const [r1, r2] = await Promise.all([
        fetchJobsFromApi({ fetchImpl: slowFetch }),
        fetchJobsFromApi({ fetchImpl: slowFetch }),
      ]);
      expect(callCount).toBe(1);
      expect(r1.jobs[0].id).toBe(r2.jobs[0].id);
    });
  });

  describe('searchMultiProviderJobs', () => {
    it('builds query params cleanly, sanitizes returned jobs, and reports static preview 404 HTML gracefully', async () => {
      let requestedUrl = '';
      const ok = await searchMultiProviderJobs({
        provider: 'himalayas',
        keywords: 'React',
        country: 'India',
        jobType: 'Internship',
        workMode: 'Remote',
        entryLevelOnly: true,
        page: 2,
        fetchImpl: async (url) => {
          requestedUrl = url;
          return {
            ok: true,
            status: 200,
            headers: { get: () => 'application/json' },
            json: async () => ({
              success: true,
              partial: false,
              hasMore: true,
              page: 2,
              jobs: [
                {
                  id: 'api-himalayas-1',
                  title: 'React Intern',
                  company: 'RemoteOrg',
                  externalUrl: 'https://himalayas.app/jobs/react-intern',
                  sourceUrl: 'javascript:alert(1)',
                  provider: 'himalayas',
                  providerLabel: 'Himalayas',
                },
              ],
              providers: { himalayas: { ok: true, count: 1 } },
            }),
          };
        },
      });

      expect(requestedUrl).toContain('provider=himalayas');
      expect(requestedUrl).toContain('country=India');
      expect(requestedUrl).toContain('entryLevelOnly=true');
      expect(requestedUrl).toContain('page=2');
      expect(ok.success).toBe(true);
      expect(ok.jobs[0].externalUrl).toBe('https://himalayas.app/jobs/react-intern');
      expect(ok.jobs[0].sourceUrl).toBe('');

      const staticPreview404 = await searchMultiProviderJobs({
        fetchImpl: async () => ({
          ok: false,
          status: 404,
          headers: { get: () => 'text/html' },
          json: async () => {
            throw new Error('HTML');
          },
        }),
      });
      expect(staticPreview404.success).toBe(false);
      expect(staticPreview404.error).toMatch(/unavailable/i);
    });
  });
});
