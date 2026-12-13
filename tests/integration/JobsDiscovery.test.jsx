import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { Jobs } from '../../src/pages/Jobs.jsx';
import { AuthProvider } from '../../src/context/AuthContext.jsx';
import { JobsProvider } from '../../src/context/JobsContext.jsx';
import { useJobs } from '../../src/hooks/useContextHooks.js';

const buildExternalBatch = (prefix, count) =>
  Array.from({ length: count }, (_, idx) => ({
    id: `api-himalayas-${prefix}-${idx + 1}`,
    title: `${prefix === 'p1' ? 'React' : 'Java'} Role ${idx + 1}`,
    company: `GlobalTech ${idx + 1}`,
    location: idx % 2 === 0 ? 'Remote — Worldwide' : 'Berlin, Germany',
    country: idx % 2 === 0 ? 'Worldwide' : 'Germany',
    locationRestrictions: idx % 2 === 0 ? [] : ['Germany'],
    workMode: 'Remote',
    type: 'Full-time',
    category: 'Engineering',
    skills: ['React', 'JavaScript'],
    description: 'Build production frontend systems.',
    externalUrl: `https://himalayas.app/jobs/${prefix}-${idx + 1}`,
    sourceUrl: 'https://himalayas.app',
    provider: 'himalayas',
    providerLabel: 'Himalayas',
    postedDate: '2026-12-10',
    status: 'Active',
    isApiJob: true,
  }));

const JobsHarness = ({ autoFetchOnMount = true }) => {
  const { jobs, savedJobIds, liveJobsMeta, toggleSave, updateJobsList, appendJobsList } = useJobs();
  return (
    <Jobs
      jobs={jobs}
      savedJobIds={savedJobIds}
      appliedJobIds={[]}
      liveJobsMeta={liveJobsMeta}
      onToggleSave={toggleSave}
      onApplyClick={() => {}}
      onUpdateJobsList={updateJobsList}
      onAppendJobsList={appendJobsList}
      autoFetchOnMount={autoFetchOnMount}
    />
  );
};

describe('Jobs Discovery Integration', () => {
  afterEach(() => {
    jest.useRealTimers();
    delete globalThis.fetch;
  });

  it('fetches external jobs, paginates 12 per page, supports Load More, and clears filters', async () => {
    const user = userEvent.setup();
    const page1Jobs = buildExternalBatch('p1', 10);
    const page2Jobs = buildExternalBatch('p2', 8);

    globalThis.fetch = jest.fn(async (url) => {
      const isPage2 = String(url).includes('page=2');
      const batch = isPage2 ? page2Jobs : page1Jobs;
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({
          success: true,
          partial: true,
          hasMore: !isPage2,
          page: isPage2 ? 2 : 1,
          jobs: batch,
          providers: {
            jooble: { ok: false, configured: false, country: 'India', count: 0 },
            himalayas: {
              ok: true,
              country: 'India',
              count: batch.length,
              totalCount: 16,
              hasMore: !isPage2,
              attribution: { name: 'Himalayas', url: 'https://himalayas.app' },
            },
          },
          fetchedAt: '2026-12-13T10:00:00Z',
        }),
      };
    });

    render(
      <MemoryRouter initialEntries={['/jobs']}>
        <AuthProvider>
          <JobsProvider>
            <Routes>
              <Route path="/jobs" element={<JobsHarness />} />
            </Routes>
          </JobsProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    // Wait for initial external jobs (10 external + 10 local demo = 20 active jobs -> 2 pages at 12/page)
    await waitFor(() => {
      expect(screen.getByText(/Multi-provider job search ready/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Page 2' })).toBeInTheDocument();
    });

    // Navigate to Page 2
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');

    // Click Load More External Jobs to fetch page 2 batch
    const loadMoreBtn = screen.getByRole('button', { name: /Load More External Jobs/i });
    await user.click(loadMoreBtn);

    await waitFor(() => {
      expect(screen.getByText(/No additional external pages reported/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Page 3' })).toBeInTheDocument();
    });

    // Filter with non-matching keywords -> empty state + Clear All Filters restores jobs
    const searchBox = screen.getByPlaceholderText(/Search roles, skills, or cities/i);
    await user.type(searchBox, 'AtlantisNonexistentXYZ');
    await waitFor(() => {
      expect(screen.getByText(/No matching jobs found/i)).toBeInTheDocument();
    });

    await user.click(screen.getAllByRole('button', { name: /Clear All Filters/i })[0]);
    await waitFor(() => {
      expect(screen.queryByText(/No matching jobs found/i)).not.toBeInTheDocument();
    });
  });

  it('debounces search input by 400ms before applying filter query and keeps local jobs on API failure', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    globalThis.fetch = jest.fn(async () => ({
      ok: false,
      status: 502,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: false,
        jobs: [],
        error: 'External providers temporarily unreachable.',
      }),
    }));

    render(
      <MemoryRouter initialEntries={['/jobs']}>
        <AuthProvider>
          <JobsProvider>
            <Routes>
              <Route path="/jobs" element={<JobsHarness />} />
            </Routes>
          </JobsProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/External providers temporarily unreachable/i);
    });

    // Local demo jobs remain visible even after external API failure
    expect(screen.getByText(/Frontend Engineer Intern/i)).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/Search roles, skills, or cities/i);
    await user.type(searchInput, 'Bengaluru');

    // Input updates immediately while filter debounce waits 400ms
    expect(searchInput).toHaveValue('Bengaluru');
    act(() => {
      jest.advanceTimersByTime(450);
    });

    await waitFor(() => {
      expect(screen.getByText(/Showing 1 matching job/i)).toBeInTheDocument();
    });
  });

  it('reproduces India + Delhi + Himalayas + Full-time + Engineering + Entry-Level without returning false zero results', async () => {
    const user = userEvent.setup();
    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: true,
        partial: false,
        hasMore: false,
        page: 1,
        jobs: [
          {
            id: 'api-himalayas-delhi-fix-1',
            title: 'Junior React Developer',
            company: 'CloudScale India',
            location: 'Remote (India)',
            country: 'India',
            locationRestrictions: ['India'],
            workMode: 'Remote',
            type: 'Full-time',
            category: 'Developer',
            parentCategories: ['Developer'],
            seniority: ['Entry-level'],
            provider: 'himalayas',
            providerLabel: 'Himalayas',
            externalUrl: 'https://himalayas.app/jobs/junior-react',
            sourceUrl: 'https://himalayas.app',
            postedDate: '2026-12-12',
            status: 'Active',
            isApiJob: true,
          },
          {
            id: 'api-jooble-delhi-fix-2',
            title: 'Junior Java Engineer',
            company: 'DelhiCorp',
            location: 'Delhi, India',
            country: 'India',
            workMode: 'Office',
            type: 'Full-time',
            category: 'Engineering',
            provider: 'jooble',
            providerLabel: 'Jooble',
            externalUrl: 'https://in.jooble.org/jpp/2',
            postedDate: '2026-12-11',
            status: 'Active',
            isApiJob: true,
          },
        ],
        providers: {
          himalayas: {
            ok: true,
            country: 'India',
            count: 1,
            totalCount: 1,
            attribution: { name: 'Himalayas', url: 'https://himalayas.app' },
          },
        },
      }),
    }));

    render(
      <MemoryRouter
        initialEntries={[
          '/jobs?country=India&location=Delhi&type=Full-time&category=Engineering&provider=himalayas&entryLevel=true',
        ]}
      >
        <AuthProvider>
          <JobsProvider>
            <Routes>
              <Route path="/jobs" element={<JobsHarness />} />
            </Routes>
          </JobsProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Junior React Developer')).toBeInTheDocument();
      expect(screen.getByText(/Showing 1 matching job/i)).toBeInTheDocument();
    });

    // Switch provider back to All Sources -> shows combined Jooble + Himalayas results
    await user.selectOptions(screen.getByLabelText(/Provider Source/i), 'all');
    await waitFor(() => {
      expect(screen.getByText('Junior React Developer')).toBeInTheDocument();
      expect(screen.getByText('Junior Java Engineer')).toBeInTheDocument();
    });

    // Narrow search to trigger genuine zero-match empty state with Clear City Filter Only option
    await user.type(screen.getByPlaceholderText(/Search roles, skills, or cities/i), 'NonexistentXYZ');
    await waitFor(() => {
      expect(screen.getByText(/No matching jobs found/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Clear City Filter Only/i })).toBeInTheDocument();
    });
  });

  it('shows provider error state instead of "No matching jobs found" when selected provider fails', async () => {
    globalThis.fetch = jest.fn(async () => ({
      ok: false,
      status: 502,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: false,
        jobs: [],
        providers: {
          himalayas: { ok: false, error: 'Himalayas API timed out.' },
        },
        error: 'Himalayas API timed out.',
      }),
    }));

    render(
      <MemoryRouter initialEntries={['/jobs?provider=himalayas&country=India']}>
        <AuthProvider>
          <JobsProvider>
            <Routes>
              <Route path="/jobs" element={<JobsHarness />} />
            </Routes>
          </JobsProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Unable to reach selected job provider/i })).toBeInTheDocument();
    });
    expect(screen.queryByText(/No matching jobs found/i)).not.toBeInTheDocument();
  });
});
