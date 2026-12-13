import { isSafeHttpUrl } from '../utils/validation.js';

export const DEFAULT_JOBS_API_URL = 'https://www.arbeitnow.com/api/job-board-api';
export const DEFAULT_API_TIMEOUT_MS = 10000;
export const MAX_API_JOBS = 50;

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

export const normalizeApiJobsList = (records, limit = MAX_API_JOBS) => {
  if (!Array.isArray(records)) return [];
  const seenIds = new Set();
  const mapped = [];

  for (let i = 0; i < records.length && mapped.length < limit; i += 1) {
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

/**
 * Fetches live listings from the configured public jobs API and normalizes valid records.
 * Supports external AbortController cancellation, timeout protection, and safe fallbacks.
 */
export const fetchJobsFromApi = async ({
  signal,
  timeoutMs = DEFAULT_API_TIMEOUT_MS,
  apiUrl = getJobsApiUrl(),
  fetchImpl = globalThis.fetch,
} = {}) => {
  if (typeof fetchImpl !== 'function') {
    return {
      success: false,
      jobs: [],
      error: 'Fetch API is not available in this environment.',
      source: 'Local Dataset',
    };
  }

  if (signal?.aborted) {
    return {
      success: false,
      aborted: true,
      jobs: [],
      error: 'Request cancelled.',
      source: 'Local Dataset',
    };
  }

  const internalController = new AbortController();
  let timedOut = false;
  let externallyAborted = false;

  const handleExternalAbort = () => {
    externallyAborted = true;
    internalController.abort();
  };

  if (signal) {
    signal.addEventListener('abort', handleExternalAbort, { once: true });
  }

  const timeoutId =
    Number.isFinite(timeoutMs) && timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          internalController.abort();
        }, timeoutMs)
      : null;

  try {
    const response = await fetchImpl(apiUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: internalController.signal,
    });

    if (!response.ok) {
      return {
        success: false,
        jobs: [],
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
        error: 'The external jobs API returned an unexpected response format.',
        source: 'Local Dataset',
      };
    }

    const apiJobs = normalizeApiJobsList(rawRecords, MAX_API_JOBS);
    if (apiJobs.length === 0) {
      return {
        success: false,
        empty: true,
        jobs: [],
        error: 'The external jobs API returned no valid job listings.',
        source: 'Local Dataset',
      };
    }

    return {
      success: true,
      jobs: apiJobs,
      source: 'Arbeitnow Public API',
    };
  } catch (error) {
    if (externallyAborted || (error?.name === 'AbortError' && !timedOut)) {
      return {
        success: false,
        aborted: true,
        jobs: [],
        error: 'Request cancelled.',
        source: 'Local Dataset',
      };
    }

    if (timedOut) {
      return {
        success: false,
        jobs: [],
        error: 'The external jobs request timed out. Please try again.',
        source: 'Local Dataset',
      };
    }

    return {
      success: false,
      jobs: [],
      error: 'Unable to reach the external jobs API. Check your network connection and retry.',
      source: 'Local Dataset',
    };
  } finally {
    if (timeoutId !== null) clearTimeout(timeoutId);
    if (signal) signal.removeEventListener('abort', handleExternalAbort);
  }
};
