import { isSafeHttpUrl } from '../utils/validation.js';

export const DEFAULT_JOBS_API_URL = 'https://www.arbeitnow.com/api/job-board-api';
export const DEFAULT_SEARCH_ENDPOINT = '/api/jobs/search';
export const DEFAULT_API_TIMEOUT_MS = 10000;
export const DEFAULT_MAX_API_PAGES = 5;

const inFlightRequests = new Map();

export const getJobsApiUrl = () => {
  const configured =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_JOBS_API_URL
      : '';
  if (typeof configured === 'string' && isSafeHttpUrl(configured)) {
    return configured.trim();
  }
  return DEFAULT_JOBS_API_URL;
};

export const isValidNextPageUrl = (
  nextUrl,
  currentRequestUrl = '',
  baseApiUrl = getJobsApiUrl()
) => {
  if (typeof nextUrl !== 'string' || !nextUrl.trim()) return false;
  try {
    const parsedNext = new URL(nextUrl.trim());
    const parsedBase = new URL(baseApiUrl);
    const isLocalMock =
      parsedBase.protocol === 'http:' &&
      (parsedBase.hostname === 'localhost' || parsedBase.hostname === '127.0.0.1');

    if (parsedNext.protocol !== 'https:' && !isLocalMock) return false;
    if (isLocalMock && parsedNext.protocol !== parsedBase.protocol) return false;
    if (parsedNext.origin !== parsedBase.origin) return false;

    if (currentRequestUrl) {
      const parsedCurrent = new URL(currentRequestUrl.trim());
      if (parsedNext.href === parsedCurrent.href) return false;
    }
    return true;
  } catch {
    return false;
  }
};

const textValue = (value, fallback = '') =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback;

const decodeBasicEntities = (text) =>
  text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

export const sanitizePlainText = (rawHtml) => {
  if (typeof rawHtml !== 'string' || !rawHtml.trim()) return '';
  const withoutTags = rawHtml.replace(/<[^>]*>/g, ' ');
  return decodeBasicEntities(withoutTags).replace(/\s+/g, ' ').trim();
};

const tagsForJob = (value) => {
  if (Array.isArray(value)) {
    return [
      ...new Set(
        value
          .filter((tag) => typeof tag === 'string' && tag.trim())
          .map((tag) => tag.trim())
      ),
    ];
  }
  if (typeof value === 'string' && value.trim()) {
    return [
      ...new Set(
        value
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
      ),
    ];
  }
  return [];
};

const inferCountryFromLocation = (location, explicitCountry, isRemote) => {
  if (typeof explicitCountry === 'string' && explicitCountry.trim()) {
    return explicitCountry.trim();
  }
  const lower = String(location || '').toLowerCase();
  if (lower.includes('germany') || lower.includes('berlin') || lower.includes('munich')) {
    return 'Germany';
  }
  if (lower.includes('united kingdom') || lower.includes('london') || /\buk\b/.test(lower)) {
    return 'United Kingdom';
  }
  if (lower.includes('united states') || lower.includes('new york') || /\busa?\b/.test(lower)) {
    return 'United States';
  }
  if (lower.includes('india') || lower.includes('bengaluru') || lower.includes('hyderabad')) {
    return 'India';
  }
  if (lower.includes('canada') || lower.includes('toronto')) {
    return 'Canada';
  }
  if (lower.includes('france') || lower.includes('paris')) {
    return 'France';
  }
  if (lower.includes('singapore')) {
    return 'Singapore';
  }
  if (lower.includes('australia') || lower.includes('sydney')) {
    return 'Australia';
  }
  if (isRemote) return 'Worldwide';
  return location && location !== 'Location not specified' ? location : 'Not specified';
};

export const formatPostedDate = (createdAt) => {
  if (typeof createdAt === 'number' && Number.isFinite(createdAt)) {
    const ms = createdAt > 1e12 ? createdAt : createdAt * 1000;
    const date = new Date(ms);
    return Number.isFinite(date.getTime()) ? date.toISOString().split('T')[0] : '';
  }
  if (typeof createdAt === 'string' && createdAt.trim()) {
    const trimmed = createdAt.trim();
    const numeric = Number(trimmed);
    if (Number.isFinite(numeric) && /^\d+$/.test(trimmed)) {
      const ms = numeric > 1e12 ? numeric : numeric * 1000;
      const date = new Date(ms);
      return Number.isFinite(date.getTime()) ? date.toISOString().split('T')[0] : '';
    }
    const date = new Date(trimmed);
    return Number.isFinite(date.getTime()) ? date.toISOString().split('T')[0] : '';
  }
  return '';
};

export const mapApiJob = (item, index = 0) => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;

  const title = textValue(item.title || item.role || item.position);
  if (!title) return null;

  const company = textValue(item.company_name || item.company, 'Company not specified');
  const rawLocation = textValue(item.location);
  const lowerLocation = rawLocation.toLowerCase();
  const isRemote = item.remote === true || lowerLocation.includes('remote');
  const location = rawLocation || (isRemote ? 'Remote' : 'Location not specified');
  const country = inferCountryFromLocation(location, item.country, isRemote);
  const workMode = isRemote ? 'Remote' : 'Office';

  const jobTags = tagsForJob(item.tags);
  const rawType = Array.isArray(item.job_types)
    ? item.job_types.find((t) => typeof t === 'string' && t.trim())
    : item.job_types || item.type;
  const type = textValue(rawType, 'Not specified');

  const slug = textValue(item.slug);
  const apiId =
    typeof item.id === 'number' && Number.isFinite(item.id)
      ? String(item.id)
      : textValue(item.id);
  const fallbackSlug = `${company}-${title}-${location}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const stablePart = slug || apiId || fallbackSlug || `item-${index}`;

  const cleanedDescription = sanitizePlainText(item.description);
  const externalUrl = isSafeHttpUrl(item.url) ? item.url.trim() : '';

  return {
    id: `api-${stablePart}`,
    title,
    company,
    logo: isRemote ? '🌐' : '🏛️',
    location,
    country,
    type,
    workMode,
    workModeLabel: isRemote
      ? rawLocation
        ? `Remote — ${rawLocation}`
        : 'Remote — Worldwide'
      : rawLocation
        ? `On-site — ${rawLocation}`
        : 'On-site',
    salary: textValue(item.salary, 'Salary not disclosed'),
    category: jobTags[0] || textValue(item.category, 'Engineering'),
    skills: jobTags,
    description: cleanedDescription
      ? cleanedDescription.slice(0, 1500)
      : 'No job description provided by the external listing.',
    eligibility: textValue(
      item.eligibility,
      'Refer to the external listing for complete eligibility requirements.'
    ),
    postedDate: formatPostedDate(item.created_at || item.postedDate),
    deadline: textValue(item.deadline, ''),
    externalUrl,
    applicantsCount: 0,
    status: 'Active',
    isApiJob: true,
  };
};

export const normalizeApiJobsList = (records, limit = Infinity) => {
  if (!Array.isArray(records)) return [];
  const maxItems =
    typeof limit === 'number' && limit > 0 ? Math.floor(limit) : Infinity;
  const seenIds = new Set();
  const mapped = [];

  for (let i = 0; i < records.length && mapped.length < maxItems; i += 1) {
    const job = mapApiJob(records[i], i);
    if (!job || seenIds.has(job.id)) continue;
    seenIds.add(job.id);
    mapped.push(job);
  }

  return mapped;
};

const getHttpErrorMessage = (status) => {
  if (status === 404) return 'The external jobs endpoint could not be found (HTTP 404).';
  if (status === 429) return 'The external jobs API rate limit was reached (HTTP 429). Please wait and retry.';
  if (status >= 500) return `The external jobs service is temporarily unavailable (HTTP ${status}).`;
  return `The external jobs API returned an unexpected response (HTTP ${status}).`;
};

const createAbortedResult = () => ({
  success: false,
  aborted: true,
  jobs: [],
  nextPageUrl: null,
  hasMore: false,
  reachedPageLimit: false,
  error: 'Request cancelled.',
  source: 'Local Dataset',
});

/**
 * Fetches live listings from the configured public jobs API and normalizes valid records.
 * Supports `links.next` traversal, origin validation, concurrent request deduplication,
 * AbortController cancellation, and timeout protection.
 */
export const fetchJobsFromApi = async ({
  signal,
  timeoutMs = DEFAULT_API_TIMEOUT_MS,
  apiUrl = getJobsApiUrl(),
  pageUrl = '',
  maxPages = DEFAULT_MAX_API_PAGES,
  currentPageNumber = 1,
  fetchImpl = globalThis.fetch,
} = {}) => {
  if (typeof fetchImpl !== 'function') {
    return {
      success: false,
      jobs: [],
      nextPageUrl: null,
      hasMore: false,
      reachedPageLimit: false,
      error: 'Fetch API is not available in this environment.',
      source: 'Local Dataset',
    };
  }

  if (signal?.aborted) {
    return createAbortedResult();
  }

  const trimmedBaseUrl = typeof apiUrl === 'string' && apiUrl.trim() ? apiUrl.trim() : getJobsApiUrl();
  const trimmedPageUrl = typeof pageUrl === 'string' ? pageUrl.trim() : '';

  if (trimmedPageUrl && !isValidNextPageUrl(trimmedPageUrl, '', trimmedBaseUrl)) {
    return {
      success: false,
      invalidNextUrl: true,
      jobs: [],
      nextPageUrl: null,
      hasMore: false,
      reachedPageLimit: false,
      error: 'Rejected an invalid or untrusted next-page URL from the external jobs API.',
      source: 'Local Dataset',
    };
  }

  const requestUrl = trimmedPageUrl || trimmedBaseUrl;
  const safeMaxPages =
    Number.isFinite(maxPages) && maxPages > 0 ? Math.floor(maxPages) : DEFAULT_MAX_API_PAGES;
  const safePageNum =
    Number.isFinite(currentPageNumber) && currentPageNumber > 0
      ? Math.floor(currentPageNumber)
      : 1;

  let entry = inFlightRequests.get(requestUrl);
  if (entry && entry.fetchImpl !== fetchImpl) {
    entry = null;
  }

  if (!entry) {
    const internalController = new AbortController();
    let timedOut = false;

    const timeoutId =
      Number.isFinite(timeoutMs) && timeoutMs > 0
        ? setTimeout(() => {
          timedOut = true;
          internalController.abort();
        }, timeoutMs)
        : null;

    const newEntry = {
      fetchImpl,
      internalController,
      activeConsumers: 0,
      allConsumersAborted: () => newEntry.activeConsumers <= 0,
      promise: null,
    };

    newEntry.promise = (async () => {
      try {
        const response = await fetchImpl(requestUrl, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: internalController.signal,
        });

        if (!response.ok) {
          return {
            success: false,
            jobs: [],
            nextPageUrl: null,
            hasMore: false,
            reachedPageLimit: false,
            error: getHttpErrorMessage(response.status),
            source: 'Local Dataset',
          };
        }

        let payload;
        try {
          payload = await response.json();
        } catch {
          return {
            success: false,
            jobs: [],
            nextPageUrl: null,
            hasMore: false,
            reachedPageLimit: false,
            error: 'The external jobs API returned invalid JSON data.',
            source: 'Local Dataset',
          };
        }

        const rawRecords = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.data)
            ? payload.data
            : null;

        if (!rawRecords) {
          return {
            success: false,
            jobs: [],
            nextPageUrl: null,
            hasMore: false,
            reachedPageLimit: false,
            error: 'The external jobs API returned an unexpected response format.',
            source: 'Local Dataset',
          };
        }

        const rawNextUrl =
          typeof payload?.links?.next === 'string' && payload.links.next.trim()
            ? payload.links.next.trim()
            : '';
        const validNextPageUrl =
          rawNextUrl && isValidNextPageUrl(rawNextUrl, requestUrl, trimmedBaseUrl)
            ? rawNextUrl
            : null;

        const observedPage = Number(payload?.meta?.current_page) || safePageNum;
        const observedPerPage = Number(payload?.meta?.per_page) || rawRecords.length;
        const meta = {
          currentPage: observedPage,
          perPage: observedPerPage,
        };

        const apiJobs = normalizeApiJobsList(rawRecords);
        if (apiJobs.length === 0) {
          return {
            success: false,
            empty: true,
            jobs: [],
            nextPageUrl: validNextPageUrl,
            hasMore: Boolean(validNextPageUrl) && observedPage < safeMaxPages,
            reachedPageLimit: Boolean(validNextPageUrl) && observedPage >= safeMaxPages,
            meta,
            error: 'The external jobs API returned no valid job listings.',
            source: 'Local Dataset',
          };
        }

        const hasMore = Boolean(validNextPageUrl) && observedPage < safeMaxPages;
        const reachedPageLimit = Boolean(validNextPageUrl) && observedPage >= safeMaxPages;

        return {
          success: true,
          jobs: apiJobs,
          nextPageUrl: hasMore ? validNextPageUrl : null,
          hasMore,
          reachedPageLimit,
          meta,
          fetchedAt: new Date().toISOString(),
          source: 'Arbeitnow Public API',
        };
      } catch (error) {
        if (error?.name === 'AbortError' && !timedOut) {
          return createAbortedResult();
        }

        if (timedOut) {
          return {
            success: false,
            jobs: [],
            nextPageUrl: null,
            hasMore: false,
            reachedPageLimit: false,
            error: 'The external jobs request timed out. Please try again.',
            source: 'Local Dataset',
          };
        }

        return {
          success: false,
          jobs: [],
          nextPageUrl: null,
          hasMore: false,
          reachedPageLimit: false,
          error: 'Unable to reach the external jobs API. Check your network connection and retry.',
          source: 'Local Dataset',
        };
      } finally {
        if (timeoutId !== null) clearTimeout(timeoutId);
        if (inFlightRequests.get(requestUrl) === newEntry) {
          inFlightRequests.delete(requestUrl);
        }
      }
    })();

    inFlightRequests.set(requestUrl, newEntry);
    entry = newEntry;
  }

  entry.activeConsumers += 1;

  if (!signal) {
    try {
      return await entry.promise;
    } finally {
      entry.activeConsumers = Math.max(0, entry.activeConsumers - 1);
    }
  }

  let abortedLocally = false;
  let cleanupAbortListener = null;

  const abortRacePromise = new Promise((resolve) => {
    const onAbort = () => {
      abortedLocally = true;
      entry.activeConsumers = Math.max(0, entry.activeConsumers - 1);
      if (entry.allConsumersAborted()) {
        if (inFlightRequests.get(requestUrl) === entry) {
          inFlightRequests.delete(requestUrl);
        }
        entry.internalController.abort();
      }
      resolve(createAbortedResult());
    };
    signal.addEventListener('abort', onAbort, { once: true });
    cleanupAbortListener = () => signal.removeEventListener('abort', onAbort);
  });

  try {
    const result = await Promise.race([entry.promise, abortRacePromise]);
    return abortedLocally ? createAbortedResult() : result;
  } finally {
    if (cleanupAbortListener) cleanupAbortListener();
    if (!abortedLocally) {
      entry.activeConsumers = Math.max(0, entry.activeConsumers - 1);
    }
  }
};

const sanitizeServerReturnedJob = (item) => {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const title = textValue(item.title);
  const id = textValue(item.id);
  if (!title || !id) return null;

  return {
    ...item,
    id,
    title,
    company: textValue(item.company, 'Company not specified'),
    location: textValue(item.location, 'Location not specified'),
    country: textValue(item.country, 'Not specified'),
    type: textValue(item.type, 'Not specified'),
    workMode: textValue(item.workMode, 'Office'),
    salary: textValue(item.salary, 'Salary not disclosed'),
    skills: Array.isArray(item.skills) ? item.skills : [],
    description: sanitizePlainText(item.description || ''),
    externalUrl: isSafeHttpUrl(item.externalUrl) ? item.externalUrl.trim() : '',
    sourceUrl: isSafeHttpUrl(item.sourceUrl) ? item.sourceUrl.trim() : '',
    provider: textValue(item.provider),
    providerLabel: textValue(item.providerLabel),
    applicantsCount: Math.max(0, Number(item.applicantsCount) || 0),
    status: 'Active',
    isApiJob: true,
  };
};

/**
 * Searches Jooble and Himalayas through HustleNest's secure server endpoints (`/api/jobs/search`).
 * Never exposes provider API keys to browser code.
 */
export const searchMultiProviderJobs = async ({
  provider = 'all',
  keywords = '',
  country = 'India',
  location = '',
  category = 'All',
  jobType = 'All',
  workMode = 'All',
  entryLevelOnly = false,
  sort = 'newest',
  page = 1,
  limit = 20,
  signal,
  timeoutMs = DEFAULT_API_TIMEOUT_MS,
  endpointUrl = DEFAULT_SEARCH_ENDPOINT,
  fetchImpl = globalThis.fetch,
} = {}) => {
  if (typeof fetchImpl !== 'function') {
    return {
      success: false,
      jobs: [],
      providers: {},
      hasMore: false,
      error: 'Fetch API is not available in this environment.',
    };
  }

  if (signal?.aborted) {
    return createAbortedResult();
  }

  const query = new URLSearchParams({
    provider: provider === 'local' ? 'all' : provider || 'all',
    country: country || 'India',
    jobType: jobType || 'All',
    workMode: workMode || 'All',
    sort: sort || 'newest',
    page: String(Math.max(1, Number(page) || 1)),
    limit: String(Math.max(1, Math.min(50, Number(limit) || 20))),
  });
  if (keywords && String(keywords).trim()) query.set('keywords', String(keywords).trim());
  if (location && String(location).trim()) query.set('location', String(location).trim());
  if (category && category !== 'All') query.set('category', String(category).trim());
  if (entryLevelOnly) query.set('entryLevelOnly', 'true');

  const requestUrl = `${endpointUrl}?${query.toString()}`;
  const internalController = new AbortController();
  let timedOut = false;
  let externallyAborted = false;

  const onExternalAbort = () => {
    externallyAborted = true;
    internalController.abort();
  };
  if (signal) {
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer =
    Number.isFinite(timeoutMs) && timeoutMs > 0
      ? setTimeout(() => {
        timedOut = true;
        internalController.abort();
      }, timeoutMs)
      : null;

  try {
    const response = await fetchImpl(requestUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: internalController.signal,
    });

    const contentType = response.headers?.get?.('content-type') || '';
    if (contentType && !contentType.toLowerCase().includes('application/json') && response.status === 404) {
      return {
        success: false,
        jobs: [],
        providers: {},
        hasMore: false,
        error:
          'Multi-provider search endpoint (/api/jobs/search) is unavailable on this static server. Use "npm run dev" or Vercel deployment.',
      };
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      return {
        success: false,
        jobs: [],
        providers: {},
        hasMore: false,
        error:
          response.status === 404
            ? 'Multi-provider search endpoint (/api/jobs/search) is not running on this server.'
            : 'The job search endpoint returned an unexpected response.',
      };
    }

    if (!response.ok && !payload?.partial && !payload?.providers) {
      return {
        success: false,
        jobs: [],
        providers: payload?.providers || {},
        hasMore: false,
        error: payload?.error || getHttpErrorMessage(response.status),
      };
    }

    const sanitizedJobs = Array.isArray(payload?.jobs)
      ? payload.jobs.map(sanitizeServerReturnedJob).filter(Boolean)
      : [];

    return {
      success: Boolean(payload?.success),
      partial: Boolean(payload?.partial),
      jobs: sanitizedJobs,
      providers: payload?.providers || {},
      hasMore: Boolean(payload?.hasMore),
      page: Number(payload?.page) || 1,
      fetchedAt: payload?.fetchedAt || new Date().toISOString(),
      error: payload?.error || null,
    };
  } catch (error) {
    if (externallyAborted || (error?.name === 'AbortError' && !timedOut)) {
      return createAbortedResult();
    }
    if (timedOut) {
      return {
        success: false,
        jobs: [],
        providers: {},
        hasMore: false,
        error: 'The multi-provider job search timed out. Please retry.',
      };
    }
    return {
      success: false,
      jobs: [],
      providers: {},
      hasMore: false,
      error: 'Unable to reach the job search backend right now. Local jobs remain available.',
    };
  } finally {
    if (timer !== null) clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onExternalAbort);
  }
};
