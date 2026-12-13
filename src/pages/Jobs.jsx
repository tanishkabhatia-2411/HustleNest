import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import FilterPanel from '../components/FilterPanel';
import JobCard from '../components/JobCard';
import Pagination from '../components/Pagination';
import Button from '../components/Button';
import { fetchJobsFromApi } from '../services/jobService';
import { useAuth } from '../hooks/useContextHooks';
import { useDebounce } from '../hooks/useDebounce';
import { COUNTRIES } from './Login';
import {
  JOBS_PER_PAGE,
  getAvailableCategories,
  parseJobsQueryParams,
  processJobs,
} from '../utils/jobDiscovery';

const JOB_QUERY_KEYS = [
  'search',
  'location',
  'workMode',
  'type',
  'country',
  'category',
  'sort',
  'page',
];

export const Jobs = ({
  jobs = [],
  savedJobIds = [],
  appliedJobIds = [],
  onToggleSave,
  onApplyClick,
  onUpdateJobsList,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const hasAppliedInitialPrefsRef = useRef(false);

  const availableCategories = useMemo(() => getAvailableCategories(jobs), [jobs]);

  const urlState = useMemo(
    () =>
      parseJobsQueryParams(searchParams, {
        countries: COUNTRIES,
        categories: availableCategories,
      }),
    [searchParams, availableCategories]
  );

  // Controlled text inputs for immediate keystroke responsiveness
  const [searchTerm, setSearchTerm] = useState(urlState.search);
  const [locationInput, setLocationInput] = useState(urlState.location);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlState.search);
  const [prevUrlLocation, setPrevUrlLocation] = useState(urlState.location);

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [dataSource, setDataSource] = useState(() =>
    jobs.some((job) => job?.isApiJob)
      ? 'Local + Cached Live API Jobs'
      : 'Local Demo & Recruiter Jobs'
  );
  const activeRequestControllerRef = useRef(null);
  const requestSequenceRef = useRef(0);

  // Abort any in-flight API fetch if the Jobs page unmounts
  useEffect(() => {
    return () => {
      activeRequestControllerRef.current?.abort();
    };
  }, []);

  // Sync external URL query changes (Back/Forward, clearing URL params, navigation) into text inputs
  if (urlState.search !== prevUrlSearch) {
    setPrevUrlSearch(urlState.search);
    if (urlState.search !== searchTerm.trim()) {
      setSearchTerm(urlState.search);
    }
  }
  if (urlState.location !== prevUrlLocation) {
    setPrevUrlLocation(urlState.location);
    if (urlState.location !== locationInput.trim()) {
      setLocationInput(urlState.location);
    }
  }

  const debouncedSearch = useDebounce(searchTerm, 400);
  const debouncedLocation = useDebounce(locationInput, 400);

  const updateQueryParams = useCallback(
    (updates, { replace = false } = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          const setOrDelete = (key, value, defaultValue = '') => {
            const normalized = typeof value === 'string' ? value.trim() : value;
            if (!normalized || normalized === defaultValue) {
              next.delete(key);
            } else {
              next.set(key, String(normalized));
            }
          };

          if ('search' in updates) setOrDelete('search', updates.search, '');
          if ('location' in updates) setOrDelete('location', updates.location, '');
          if ('workMode' in updates) setOrDelete('workMode', updates.workMode, 'All');
          if ('type' in updates) setOrDelete('type', updates.type, 'All');
          if ('country' in updates) setOrDelete('country', updates.country, 'All');
          if ('category' in updates) setOrDelete('category', updates.category, 'All');
          if ('sort' in updates) setOrDelete('sort', updates.sort, 'newest');
          if ('page' in updates) {
            const parsedPage = Number(updates.page);
            if (!Number.isFinite(parsedPage) || parsedPage <= 1) {
              next.delete('page');
            } else {
              next.set('page', String(Math.floor(parsedPage)));
            }
          }

          return next;
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  // Apply saved user preference defaults once on initial visit if no job query params exist
  useEffect(() => {
    if (hasAppliedInitialPrefsRef.current) return;
    hasAppliedInitialPrefsRef.current = true;

    const hasAnyJobParam = JOB_QUERY_KEYS.some((key) => searchParams.has(key));
    if (hasAnyJobParam) return;

    const prefWorkMode = user?.workMode?.includes('Remote') ? 'Remote' : 'All';
    const prefCountry =
      user?.searchLocation === 'My country' ? user?.country || 'India' : 'All';

    if (prefWorkMode !== 'All' || prefCountry !== 'All') {
      updateQueryParams(
        { workMode: prefWorkMode, country: prefCountry },
        { replace: true }
      );
    }
  }, [searchParams, user, updateQueryParams]);

  // Synchronize debounced search input -> URL (resets to page 1)
  useEffect(() => {
    const trimmedDebounced = debouncedSearch.trim();
    const trimmedInput = searchTerm.trim();
    if (trimmedDebounced !== trimmedInput) return;
    if (trimmedDebounced === urlState.search) return;
    updateQueryParams({ search: trimmedDebounced, page: 1 }, { replace: true });
  }, [debouncedSearch, searchTerm, urlState.search, updateQueryParams]);

  // Synchronize debounced location input -> URL (resets to page 1)
  useEffect(() => {
    const trimmedDebounced = debouncedLocation.trim();
    const trimmedInput = locationInput.trim();
    if (trimmedDebounced !== trimmedInput) return;
    if (trimmedDebounced === urlState.location) return;
    updateQueryParams({ location: trimmedDebounced, page: 1 }, { replace: true });
  }, [debouncedLocation, locationInput, urlState.location, updateQueryParams]);

  // Use immediate empty clearing and external/submitted URL sync, while debouncing active typing
  const effectiveSearch =
    searchTerm === ''
      ? ''
      : searchTerm.trim() === urlState.search
        ? urlState.search
        : debouncedSearch;

  const effectiveLocation =
    locationInput === ''
      ? ''
      : locationInput.trim() === urlState.location
        ? urlState.location
        : debouncedLocation;

  // Load API Jobs via Fetch API with AbortController cancellation and stale-response protection
  const loadApiJobs = useCallback(async () => {
    activeRequestControllerRef.current?.abort();
    const controller = new AbortController();
    activeRequestControllerRef.current = controller;
    const reqId = ++requestSequenceRef.current;

    setLoading(true);
    setApiError(null);

    try {
      const result = await fetchJobsFromApi({ signal: controller.signal });
      if (result.aborted || reqId !== requestSequenceRef.current) {
        return;
      }

      if (result.success && Array.isArray(result.jobs)) {
        const saveResult = onUpdateJobsList(result.jobs);
        if (saveResult && saveResult.success === false) {
          setApiError(saveResult.message || 'Live jobs were fetched, but could not be saved locally.');
        } else {
          setDataSource(`${result.source || 'Arbeitnow Public API'} (Live + Local)`);
        }
      } else if (result.error) {
        setApiError(result.error);
      }
    } catch {
      if (reqId === requestSequenceRef.current) {
        setApiError('Unable to refresh live job listings. Local jobs remain available.');
      }
    } finally {
      if (reqId === requestSequenceRef.current) {
        setLoading(false);
      }
    }
  }, [onUpdateJobsList]);

  // Correct processing pipeline: search -> filters -> sort -> count -> paginate
  const {
    items: paginatedJobs,
    currentPage,
    totalPages,
    totalItems,
    startItem,
    endItem,
  } = useMemo(
    () =>
      processJobs(jobs, {
        search: effectiveSearch,
        filters: {
          workMode: urlState.workMode,
          type: urlState.type,
          country: urlState.country,
          category: urlState.category,
          location: effectiveLocation,
        },
        sortBy: urlState.sortBy,
        page: urlState.page,
        pageSize: JOBS_PER_PAGE,
      }),
    [
      jobs,
      effectiveSearch,
      effectiveLocation,
      urlState.workMode,
      urlState.type,
      urlState.country,
      urlState.category,
      urlState.sortBy,
      urlState.page,
    ]
  );

  // Clamp URL page if the filtered/job collection shrinks while on a later page
  useEffect(() => {
    if (loading) return;
    if (totalPages === 0 && urlState.page > 1) {
      updateQueryParams({ page: 1 }, { replace: true });
    } else if (totalPages > 0 && urlState.page > totalPages) {
      updateQueryParams({ page: totalPages }, { replace: true });
    }
  }, [loading, totalPages, urlState.page, updateQueryParams]);

  const handleSearchChange = (nextValue) => {
    setSearchTerm(nextValue);
    if (nextValue === '' && urlState.search !== '') {
      updateQueryParams({ search: '', page: 1 }, { replace: true });
    }
  };

  const handleSearchSubmit = (submittedTerm) => {
    const trimmed = (submittedTerm || '').trim();
    setSearchTerm(submittedTerm);
    if (trimmed !== urlState.search || urlState.page !== 1) {
      updateQueryParams({ search: trimmed, page: 1 });
    }
  };

  const handleFilterChange = (key, value) => {
    if (key === 'location') {
      setLocationInput(value);
      if (value === '' && urlState.location !== '') {
        updateQueryParams({ location: '', page: 1 }, { replace: true });
      }
      return;
    }
    updateQueryParams({ [key]: value, page: 1 });
  };

  const handleSortChange = (nextSort) => {
    updateQueryParams({ sort: nextSort, page: 1 });
  };

  const handlePageChange = (nextPage) => {
    updateQueryParams({ page: nextPage });
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setLocationInput('');
    updateQueryParams({
      search: '',
      location: '',
      workMode: 'All',
      type: 'All',
      country: 'All',
      category: 'All',
      sort: 'newest',
      page: 1,
    });
  };

  const activeFiltersForPanel = {
    workMode: urlState.workMode,
    type: urlState.type,
    country: urlState.country,
    category: urlState.category,
    location: locationInput,
    search: searchTerm,
  };

  return (
    <div className="jobs-page section">
      <div className="container">
        <div style={{ marginBottom: '2rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <h1 className="section-title">Global Job Discovery</h1>
              <p className="section-subtitle" style={{ marginBottom: 0 }}>
                Find your next opportunity. Explore national, remote, and international career drives.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  padding: '0.3rem 0.75rem',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--bg-surface-secondary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-muted)',
                }}
              >
                Source: <strong>{dataSource}</strong>
              </span>

              <Button variant="outline" size="sm" onClick={loadApiJobs} disabled={loading}>
                {loading ? 'Fetching Jobs...' : '⚡ Fetch Live API Jobs'}
              </Button>
            </div>
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            <SearchBar
              searchTerm={searchTerm}
              setSearchTerm={handleSearchChange}
              onSearchSubmit={handleSearchSubmit}
              placeholder="Search by role, company, location, country, or skills (e.g. React, Bengaluru, India)..."
            />
          </div>
        </div>

        {apiError && (
          <div
            role="alert"
            style={{
              backgroundColor: 'var(--status-warning-bg)',
              color: 'var(--status-warning-text)',
              padding: '0.75rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1.5rem',
              fontSize: '0.88rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <span>
              <strong>{apiError}</strong> Existing demo, recruiter, and previously loaded jobs remain available.
            </span>
            <Button variant="ghost" size="sm" onClick={loadApiJobs} disabled={loading}>
              Retry API ↺
            </Button>
          </div>
        )}

        <FilterPanel
          filters={activeFiltersForPanel}
          onFilterChange={handleFilterChange}
          sortBy={urlState.sortBy}
          onSortChange={handleSortChange}
          categories={availableCategories}
          onResetFilters={handleResetFilters}
          totalResults={totalItems}
          rangeStart={startItem}
          rangeEnd={endItem}
        />

        {/* LOADING SKELETON */}
        {loading ? (
          <div>
            <div style={{ textAlign: 'center', padding: '1rem 0 1.5rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                ⚡ Fetching Live Global Jobs...
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Querying public jobs API service...
              </p>
            </div>
            <div className="jobs-grid" aria-hidden="true">
              {Array.from({ length: 4 }, (_, idx) => (
                <div key={idx} className="job-skeleton-card">
                  <div className="skeleton-line short" />
                  <div className="skeleton-line title" />
                  <div className="skeleton-line medium" />
                  <div className="skeleton-line" />
                </div>
              ))}
            </div>
          </div>
        ) : paginatedJobs.length > 0 ? (
          <>
            <div className="jobs-grid">
              {paginatedJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  isSaved={savedJobIds.includes(job.id)}
                  isApplied={appliedJobIds.includes(job.id)}
                  onToggleSave={onToggleSave}
                  onApplyClick={onApplyClick}
                />
              ))}
            </div>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              startItem={startItem}
              endItem={endItem}
              onPageChange={handlePageChange}
            />
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <h3 className="empty-title">No matching jobs found</h3>
            <p className="empty-desc">
              {effectiveSearch.trim()
                ? `No openings matched "${effectiveSearch.trim()}" with the selected filters.`
                : 'We could not find any job openings matching your current filters.'}{' '}
              Try adjusting your search keywords, location, or resetting all filters.
            </p>
            <Button variant="primary" size="md" onClick={handleResetFilters}>
              Clear All Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Jobs;
