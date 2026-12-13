import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import FilterPanel from '../components/FilterPanel';
import JobCard from '../components/JobCard';
import Pagination from '../components/Pagination';
import Button from '../components/Button';
import { searchMultiProviderJobs } from '../services/jobService';
import { useAuth } from '../hooks/useContextHooks';
import { useDebounce } from '../hooks/useDebounce';
import { isJobAcceptingApplications } from '../utils/storage';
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
  'provider',
  'entryLevel',
];

const CACHE_STALE_MS = 2 * 60 * 1000;

const isExternalJobRecord = (job) =>
  Boolean(job?.isApiJob || String(job?.id || '').startsWith('api-'));

const formatRefreshTimestamp = (isoString) => {
  if (!isoString || typeof isoString !== 'string') return '';
  const date = new Date(isoString);
  if (!Number.isFinite(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const Jobs = ({
  jobs = [],
  savedJobIds = [],
  appliedJobIds = [],
  liveJobsMeta = null,
  onToggleSave,
  onApplyClick,
  onUpdateJobsList,
  onAppendJobsList,
  onNotify,
  autoFetchOnMount = true,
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
        includeProviderParams: true,
      }),
    [searchParams, availableCategories]
  );

  // Controlled text inputs for immediate keystroke responsiveness
  const [searchTerm, setSearchTerm] = useState(urlState.search);
  const [locationInput, setLocationInput] = useState(urlState.location);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlState.search);
  const [prevUrlLocation, setPrevUrlLocation] = useState(urlState.location);

  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [loadMoreError, setLoadMoreError] = useState(null);
  const [localMeta, setLocalMeta] = useState(() => ({
    hasMore: Boolean(liveJobsMeta?.hasMore),
    pagesLoaded: Number(liveJobsMeta?.pagesLoaded) || 0,
    lastFetchedAt: liveJobsMeta?.lastFetchedAt || null,
    providers: liveJobsMeta?.providers || null,
    queryKey: liveJobsMeta?.queryKey || '',
  }));

  const effectiveMeta = liveJobsMeta || localMeta;
  const activeRequestControllerRef = useRef(null);
  const loadMoreControllerRef = useRef(null);
  const requestSequenceRef = useRef(0);
  const loadMoreSequenceRef = useRef(0);
  const loadingMorePageRef = useRef(0);
  const lastToastedErrorRef = useRef('');

  const activeJobsSummary = useMemo(() => {
    const visibleJobs = jobs.filter(isJobAcceptingApplications);
    let externalCount = 0;
    let localCount = 0;
    visibleJobs.forEach((job) => {
      if (isExternalJobRecord(job)) externalCount += 1;
      else localCount += 1;
    });
    return { externalCount, localCount };
  }, [jobs]);

  // Abort any in-flight API requests on unmount
  useEffect(() => {
    return () => {
      activeRequestControllerRef.current?.abort();
      loadMoreControllerRef.current?.abort();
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
          if ('provider' in updates) setOrDelete('provider', updates.provider, 'all');
          if ('entryLevel' in updates) {
            if (updates.entryLevel) next.set('entryLevel', 'true');
            else next.delete('entryLevel');
          }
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

  const currentServerQuery = useMemo(
    () => ({
      provider: urlState.provider,
      keywords: effectiveSearch.trim(),
      country: urlState.country,
      location: effectiveLocation.trim(),
      category: urlState.category,
      jobType: urlState.type,
      workMode: urlState.workMode,
      entryLevelOnly: urlState.entryLevelOnly,
    }),
    [
      urlState.provider,
      effectiveSearch,
      urlState.country,
      effectiveLocation,
      urlState.category,
      urlState.type,
      urlState.workMode,
      urlState.entryLevelOnly,
    ]
  );

  const serverQueryKey = useMemo(
    () => JSON.stringify(currentServerQuery),
    [currentServerQuery]
  );

  const reportUniqueErrorToast = useCallback(
    (message) => {
      if (!onNotify || !message) return;
      if (lastToastedErrorRef.current === message) return;
      lastToastedErrorRef.current = message;
      onNotify(message, 'error');
    },
    [onNotify]
  );

  // Run multi-provider search (page 1) via `/api/jobs/search`
  const runMultiProviderSearch = useCallback(
    async ({ background = false, userTriggered = false, queryParams = currentServerQuery, queryKey = serverQueryKey } = {}) => {
      if (queryParams.provider === 'local') {
        return;
      }

      activeRequestControllerRef.current?.abort();
      loadMoreControllerRef.current?.abort();
      loadingMorePageRef.current = 0;
      setLoadingMore(false);
      setLoadMoreError(null);

      const controller = new AbortController();
      activeRequestControllerRef.current = controller;
      const reqId = ++requestSequenceRef.current;

      if (background) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setApiError(null);

      try {
        const result = await searchMultiProviderJobs({
          ...queryParams,
          sort: urlState.sortBy,
          page: 1,
          limit: 20,
          signal: controller.signal,
        });

        if (result.aborted || reqId !== requestSequenceRef.current) {
          return;
        }

        if (result.success) {
          lastToastedErrorRef.current = '';
          const metaUpdate = {
            hasMore: Boolean(result.hasMore),
            pagesLoaded: result.page || 1,
            lastFetchedAt: result.fetchedAt || new Date().toISOString(),
            providers: result.providers || null,
            queryKey,
          };
          setLocalMeta(metaUpdate);

          const saveResult = onUpdateJobsList?.(result.jobs, metaUpdate);
          if (saveResult && saveResult.success === false) {
            setApiError(
              saveResult.message || 'Live jobs were fetched, but could not be saved locally.'
            );
          } else if (userTriggered && onNotify) {
            onNotify(
              `Loaded ${result.jobs.length} external jobs matching your search.`,
              'success'
            );
          }
        } else {
          const providerErrors = Object.values(result.providers || {})
            .map((p) => p?.error)
            .filter(Boolean);
          const errorMsg =
            result.error ||
            providerErrors[0] ||
            'External job providers are currently unavailable. Local jobs remain active.';
          setApiError(errorMsg);
          setLocalMeta((prev) => ({
            ...prev,
            providers: result.providers || prev.providers,
            queryKey,
          }));
          if (userTriggered) {
            reportUniqueErrorToast(errorMsg);
          }
        }
      } catch {
        if (reqId === requestSequenceRef.current) {
          const fallbackMsg =
            'Unable to reach the external job search service. Local jobs remain available.';
          setApiError(fallbackMsg);
          if (userTriggered) {
            reportUniqueErrorToast(fallbackMsg);
          }
        }
      } finally {
        if (reqId === requestSequenceRef.current) {
          setLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [currentServerQuery, serverQueryKey, urlState.sortBy, onUpdateJobsList, onNotify, reportUniqueErrorToast]
  );

  // Load next page from external providers and append without losing existing results
  const loadMoreExternalJobs = useCallback(async () => {
    if (loading || loadingMore || isRefreshing || !effectiveMeta?.hasMore) return;
    if (currentServerQuery.provider === 'local') return;

    const nextPage = (Number(effectiveMeta?.pagesLoaded) || 1) + 1;
    if (loadingMorePageRef.current === nextPage) return;

    loadingMorePageRef.current = nextPage;
    loadMoreControllerRef.current?.abort();
    const controller = new AbortController();
    loadMoreControllerRef.current = controller;
    const reqId = ++loadMoreSequenceRef.current;

    setLoadingMore(true);
    setLoadMoreError(null);

    try {
      const result = await searchMultiProviderJobs({
        ...currentServerQuery,
        sort: urlState.sortBy,
        page: nextPage,
        limit: 20,
        signal: controller.signal,
      });

      if (result.aborted || reqId !== loadMoreSequenceRef.current) {
        return;
      }

      if (result.success) {
        lastToastedErrorRef.current = '';
        const metaUpdate = {
          hasMore: Boolean(result.hasMore),
          pagesLoaded: nextPage,
          lastFetchedAt: result.fetchedAt || new Date().toISOString(),
          providers: result.providers || effectiveMeta?.providers || null,
          queryKey: serverQueryKey,
        };
        setLocalMeta(metaUpdate);

        const appendResult = onAppendJobsList
          ? onAppendJobsList(result.jobs, metaUpdate)
          : onUpdateJobsList?.(result.jobs, metaUpdate);

        if (appendResult && appendResult.success === false) {
          setLoadMoreError(
            appendResult.message ||
              'Additional external jobs were fetched, but could not be saved locally.'
          );
        } else if (onNotify) {
          const addedCount =
            typeof appendResult?.addedCount === 'number'
              ? appendResult.addedCount
              : result.jobs.length;
          onNotify(
            addedCount > 0
              ? `Loaded ${addedCount} additional external jobs (Page ${nextPage}).`
              : `Checked page ${nextPage} — no new unique listings added.`,
            'success'
          );
        }
      } else {
        const msg =
          result.error ||
          'Failed to fetch additional external jobs. Previously loaded jobs are preserved.';
        setLoadMoreError(msg);
        reportUniqueErrorToast(msg);
      }
    } catch {
      if (reqId === loadMoreSequenceRef.current) {
        const msg =
          'Network error while loading more jobs. Previously loaded jobs remain available.';
        setLoadMoreError(msg);
        reportUniqueErrorToast(msg);
      }
    } finally {
      if (reqId === loadMoreSequenceRef.current) {
        loadingMorePageRef.current = 0;
        setLoadingMore(false);
      }
    }
  }, [
    loading,
    loadingMore,
    isRefreshing,
    effectiveMeta,
    currentServerQuery,
    serverQueryKey,
    urlState.sortBy,
    onAppendJobsList,
    onUpdateJobsList,
    onNotify,
    reportUniqueErrorToast,
  ]);

  // Ref for triggering auto-search smoothly on mount or query change without extra re-triggers
  const latestSearchTriggerRef = useRef({
    externalCount: activeJobsSummary.externalCount,
    meta: effectiveMeta,
    runSearch: runMultiProviderSearch,
  });

  useEffect(() => {
    latestSearchTriggerRef.current = {
      externalCount: activeJobsSummary.externalCount,
      meta: effectiveMeta,
      runSearch: runMultiProviderSearch,
    };
  }, [activeJobsSummary.externalCount, effectiveMeta, runMultiProviderSearch]);

  // Auto-fetch on initial load and whenever debounced external search parameters change
  useEffect(() => {
    if (!autoFetchOnMount || currentServerQuery.provider === 'local') {
      return undefined;
    }

    const { externalCount, meta, runSearch } = latestSearchTriggerRef.current;
    const sameQuery = meta?.queryKey === serverQueryKey;
    const lastFetchedMs = meta?.lastFetchedAt ? Date.parse(meta.lastFetchedAt) : NaN;
    const cacheIsFresh =
      sameQuery &&
      externalCount > 0 &&
      Number.isFinite(lastFetchedMs) &&
      Date.now() - lastFetchedMs < CACHE_STALE_MS;

    if (cacheIsFresh) {
      return undefined;
    }

    runSearch({
      background: externalCount > 0,
      userTriggered: false,
      queryParams: currentServerQuery,
      queryKey: serverQueryKey,
    });

    return () => {
      activeRequestControllerRef.current?.abort();
    };
  }, [autoFetchOnMount, serverQueryKey, currentServerQuery]);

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
          provider: urlState.provider,
          entryLevelOnly: urlState.entryLevelOnly,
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
      urlState.provider,
      urlState.entryLevelOnly,
      urlState.sortBy,
      urlState.page,
    ]
  );

  // Clamp URL page if the filtered/job collection shrinks while on a later page
  useEffect(() => {
    if (loading || isRefreshing) return;
    if (totalPages === 0 && urlState.page > 1) {
      updateQueryParams({ page: 1 }, { replace: true });
    } else if (totalPages > 0 && urlState.page > totalPages) {
      updateQueryParams({ page: totalPages }, { replace: true });
    }
  }, [loading, isRefreshing, totalPages, urlState.page, updateQueryParams]);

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

  const handleProviderChange = (nextProvider) => {
    updateQueryParams({ provider: nextProvider, page: 1 });
  };

  const handleEntryLevelToggle = (nextValue) => {
    updateQueryParams({ entryLevel: Boolean(nextValue), page: 1 });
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
      provider: 'all',
      entryLevel: false,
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

  const formattedLastRefresh = formatRefreshTimestamp(effectiveMeta?.lastFetchedAt);
  const joobleStatus = effectiveMeta?.providers?.jooble;
  const himalayasStatus = effectiveMeta?.providers?.himalayas;

  const apiStatusLabel = loading
    ? 'Searching multi-provider job feeds...'
    : isRefreshing
      ? 'Updating external job results...'
      : loadingMore
        ? 'Loading additional external jobs...'
        : urlState.provider === 'local'
          ? 'Showing local & recruiter listings only'
          : apiError
            ? 'External job search had partial or full errors (local jobs active)'
            : activeJobsSummary.externalCount > 0
              ? 'Multi-provider job search ready'
              : 'Local dataset active';

  const statusIndicatorIcon =
    loading || isRefreshing || loadingMore
      ? '⏳'
      : apiError
        ? '⚠️'
        : activeJobsSummary.externalCount > 0
          ? '✅'
          : '📦';

  return (
    <div className="jobs-page section">
      <div className="container">
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 className="section-title">Global &amp; Country Job Discovery</h1>
          <p className="section-subtitle" style={{ marginBottom: 0 }}>
            Search country-specific openings via Jooble, remote &amp; entry-level tech roles via Himalayas, and HustleNest local listings.
          </p>

          <div style={{ marginTop: '1.5rem' }}>
            <SearchBar
              searchTerm={searchTerm}
              setSearchTerm={handleSearchChange}
              onSearchSubmit={handleSearchSubmit}
              placeholder="Search roles, skills, or cities (e.g. React Developer, Internship, Bengaluru)..."
            />
          </div>
        </div>

        {/* MULTI-PROVIDER API STATUS BAR */}
        <section className="api-status-bar" aria-label="Multi-provider job feed status">
          <div className="api-status-main">
            <div className="api-status-headline">
              <span aria-hidden="true">{statusIndicatorIcon}</span>
              <span>{apiStatusLabel}</span>
            </div>

            <div className="api-status-meta">
              <span>
                External jobs: <strong>{activeJobsSummary.externalCount}</strong>
              </span>
              <span>•</span>
              <span>
                Local &amp; recruiter jobs: <strong>{activeJobsSummary.localCount}</strong>
              </span>

              {joobleStatus && (
                <span
                  className={`provider-pill ${joobleStatus.ok ? 'ok' : 'warn'}`}
                  title={joobleStatus.error || ''}
                >
                  {joobleStatus.ok
                    ? `Jooble (${joobleStatus.country}): ${joobleStatus.count}`
                    : joobleStatus.configured === false
                      ? `Jooble (${joobleStatus.country}): Key Not Configured`
                      : `Jooble (${joobleStatus.country}): Unavailable`}
                </span>
              )}

              {himalayasStatus && (
                <span
                  className={`provider-pill ${himalayasStatus.ok ? 'ok' : 'warn'}`}
                  title={himalayasStatus.message || himalayasStatus.error || ''}
                >
                  {himalayasStatus.skipped
                    ? 'Himalayas: Remote-only (skipped)'
                    : himalayasStatus.ok
                      ? `Himalayas (Remote): ${himalayasStatus.count}`
                      : 'Himalayas: Unavailable'}
                </span>
              )}

              <a
                href="https://himalayas.app"
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.78rem', color: 'var(--primary-color)', textDecoration: 'underline' }}
              >
                Remote data by Himalayas
              </a>

              {formattedLastRefresh && (
                <>
                  <span>•</span>
                  <span title={effectiveMeta.lastFetchedAt}>
                    Refreshed: <strong>{formattedLastRefresh}</strong>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="api-status-actions">
            {urlState.provider !== 'local' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  runMultiProviderSearch({
                    background: activeJobsSummary.externalCount > 0,
                    userTriggered: true,
                  })
                }
                disabled={loading || isRefreshing || loadingMore}
              >
                {loading || isRefreshing ? 'Searching...' : '🔄 Refresh Search'}
              </Button>
            )}
          </div>
        </section>

        {apiError && urlState.provider !== 'local' && (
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
              <strong>{apiError}</strong> Existing demo, recruiter, and other active provider jobs remain available.
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                runMultiProviderSearch({
                  background: activeJobsSummary.externalCount > 0,
                  userTriggered: true,
                })
              }
              disabled={loading || isRefreshing}
            >
              Retry ↺
            </Button>
          </div>
        )}

        <FilterPanel
          filters={activeFiltersForPanel}
          onFilterChange={handleFilterChange}
          sortBy={urlState.sortBy}
          onSortChange={handleSortChange}
          provider={urlState.provider}
          onProviderChange={handleProviderChange}
          entryLevelOnly={urlState.entryLevelOnly}
          onEntryLevelToggle={handleEntryLevelToggle}
          categories={availableCategories}
          onResetFilters={handleResetFilters}
          totalResults={totalItems}
          rangeStart={startItem}
          rangeEnd={endItem}
        />

        {/* LOADING SKELETON */}
        {loading && activeJobsSummary.externalCount === 0 ? (
          <div>
            <div style={{ textAlign: 'center', padding: '1rem 0 1.5rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                ⏳ Searching External &amp; Local Job Feeds...
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Querying configured job providers based on your selected filters...
              </p>
            </div>
            <div className="jobs-grid" aria-hidden="true">
              {Array.from({ length: 6 }, (_, idx) => (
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

            {urlState.provider !== 'local' && (
              <section className="load-more-panel" aria-label="Load more external jobs">
                <div className="api-status-main">
                  <div className="api-status-headline">
                    <span>
                      Loaded <strong>{activeJobsSummary.externalCount}</strong> external{' '}
                      {activeJobsSummary.externalCount === 1 ? 'job' : 'jobs'}
                      {effectiveMeta?.pagesLoaded > 0
                        ? ` (API Page ${effectiveMeta.pagesLoaded})`
                        : ''}
                    </span>
                  </div>
                  <div className="api-status-meta">
                    {loadMoreError ? (
                      <span role="alert" style={{ color: 'var(--status-error-text)', fontWeight: 600 }}>
                        {loadMoreError}
                      </span>
                    ) : effectiveMeta?.hasMore ? (
                      <span>
                        Fetch the next page of external results matching your current search filters.
                      </span>
                    ) : activeJobsSummary.externalCount > 0 ? (
                      <span>No additional external pages reported for the current query.</span>
                    ) : (
                      <span>Use Refresh Search to query external providers again.</span>
                    )}
                  </div>
                </div>

                <div className="api-status-actions">
                  {loadMoreError ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={loadMoreExternalJobs}
                      disabled={loadingMore || loading || isRefreshing}
                    >
                      {loadingMore ? 'Retrying...' : 'Retry Load More ↺'}
                    </Button>
                  ) : effectiveMeta?.hasMore ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={loadMoreExternalJobs}
                      disabled={loadingMore || loading || isRefreshing}
                    >
                      {loadingMore
                        ? 'Loading More Jobs...'
                        : `Load More External Jobs (${activeJobsSummary.externalCount} loaded)`}
                    </Button>
                  ) : null}
                </div>
              </section>
            )}
          </>
        ) : (
          (() => {
            const activeProviderFailed =
              Boolean(apiError) &&
              urlState.provider !== 'local' &&
              (urlState.provider === 'jooble' ||
                urlState.provider === 'himalayas' ||
                (effectiveMeta?.providers?.jooble?.ok === false &&
                  effectiveMeta?.providers?.himalayas?.ok === false));

            const restrictiveReasons = [
              urlState.country !== 'All' && `Country: ${urlState.country}`,
              effectiveLocation.trim() && `City: ${effectiveLocation.trim()}`,
              urlState.type !== 'All' && `Job Type: ${urlState.type}`,
              urlState.category !== 'All' && `Category: ${urlState.category}`,
              urlState.workMode !== 'All' && `Work Mode: ${urlState.workMode}`,
              urlState.entryLevelOnly && 'Experience Focus: Entry-Level & Internships',
            ].filter(Boolean);

            if (activeProviderFailed) {
              return (
                <div className="empty-state" role="alert">
                  <div className="empty-icon">⚠️</div>
                  <h3 className="empty-title">Unable to reach selected job provider</h3>
                  <p className="empty-desc">
                    <strong>{apiError}</strong> Retry the request or switch to All Sources to view local and other available listings.
                  </p>
                  <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() =>
                        runMultiProviderSearch({
                          background: activeJobsSummary.externalCount > 0,
                          userTriggered: true,
                        })
                      }
                      disabled={loading || isRefreshing}
                    >
                      Retry Search ↺
                    </Button>
                    {urlState.provider !== 'all' && (
                      <Button variant="outline" size="md" onClick={() => handleProviderChange('all')}>
                        Switch to All Sources
                      </Button>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div className="empty-state">
                <div className="empty-icon">🔍</div>
                <h3 className="empty-title">No matching jobs found</h3>
                <p className="empty-desc">
                  {effectiveSearch.trim()
                    ? `No openings matched "${effectiveSearch.trim()}" with the selected filters.`
                    : 'No openings matched the current combination of filters.'}{' '}
                  {urlState.provider === 'himalayas' && effectiveLocation.trim()
                    ? `Note: Himalayas focuses on country-eligible remote jobs (e.g. Country: ${urlState.country}) rather than city-specific hubs like "${effectiveLocation.trim()}". `
                    : ''}
                  {restrictiveReasons.length > 0
                    ? `Active constraints: ${restrictiveReasons.join(' • ')}.`
                    : ''}
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  {locationInput.trim() && (
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => handleFilterChange('location', '')}
                    >
                      Clear City Filter Only
                    </Button>
                  )}
                  {urlState.provider !== 'all' && (
                    <Button variant="outline" size="md" onClick={() => handleProviderChange('all')}>
                      Switch to All Sources
                    </Button>
                  )}
                  <Button variant="primary" size="md" onClick={handleResetFilters}>
                    Clear All Filters
                  </Button>
                </div>
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
};

export default Jobs;
