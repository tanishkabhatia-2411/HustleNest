import { normalizeHimalayasJob } from '../normalize.js';
import { HIMALAYAS_EMPLOYMENT_TYPE_MAP } from '../validation.js';

const HIMALAYAS_BROWSE_URL = 'https://himalayas.app/jobs/api';
const HIMALAYAS_SEARCH_URL = 'https://himalayas.app/jobs/api/search';
const DEFAULT_TIMEOUT_MS = 8500;

const CATEGORY_SEARCH_HINTS = {
  engineering: 'developer',
  design: 'design',
  'data & analytics': 'data',
  product: 'product',
  marketing: 'marketing',
  business: 'business',
  operations: 'operations',
};

const mapSortToHimalayas = (sort) => {
  if (sort === 'title-asc') return 'nameAToZ';
  return 'recent';
};

export const searchHimalayasJobs = async (
  params,
  {
    env = process.env,
    fetchImpl = globalThis.fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = {}
) => {
  const workMode = params?.workMode || 'All';
  const countryName = params?.countryConfig?.name || 'All';
  const page = Number(params?.page) || 1;
  const limit = Math.min(20, Number(params?.limit) || 20);
  const hasApiKey = Boolean(typeof env?.HIMALAYAS_API_KEY === 'string' && env.HIMALAYAS_API_KEY.trim());

  // Himalayas exclusively lists remote roles
  if (workMode === 'Office' || workMode === 'Hybrid') {
    return {
      provider: 'himalayas',
      ok: true,
      skipped: true,
      configured: true,
      hasApiKey,
      statusCode: 200,
      country: countryName,
      page,
      nextCursor: null,
      totalCount: 0,
      hasMore: false,
      jobs: [],
      attribution: { name: 'Himalayas', url: 'https://himalayas.app' },
      filtering: {
        workMode: 'remote-only-provider-skipped',
      },
      message: `Himalayas provides remote jobs only and was skipped for "${workMode}" work mode.`,
    };
  }

  if (typeof fetchImpl !== 'function') {
    return {
      provider: 'himalayas',
      ok: false,
      configured: true,
      hasApiKey,
      statusCode: 500,
      country: countryName,
      page,
      nextCursor: null,
      totalCount: 0,
      hasMore: false,
      jobs: [],
      attribution: { name: 'Himalayas', url: 'https://himalayas.app' },
      error: 'Fetch API is not available in this server runtime.',
    };
  }

  const trimmedCategory = String(params?.category || '').trim();
  const categoryHint =
    !params?.keywords && trimmedCategory && trimmedCategory !== 'All'
      ? CATEGORY_SEARCH_HINTS[trimmedCategory.toLowerCase()] || trimmedCategory
      : '';
  const effectiveKeywords = params?.keywords || categoryHint;

  const useCursorBrowse =
    Boolean(params?.cursor) ||
    (!effectiveKeywords &&
      (!params?.countryConfig || params.countryConfig.code === 'ALL') &&
      params?.jobType === 'All' &&
      !params?.entryLevelOnly &&
      page === 1);

  let targetUrl;
  if (useCursorBrowse && (params?.cursor || (!effectiveKeywords && params?.countryConfig?.code === 'ALL'))) {
    const query = new URLSearchParams({ limit: String(limit) });
    if (params?.cursor) query.set('cursor', params.cursor);
    targetUrl = `${HIMALAYAS_BROWSE_URL}?${query.toString()}`;
  } else {
    const query = new URLSearchParams({
      page: String(page),
      sort: mapSortToHimalayas(params?.sort),
    });
    if (effectiveKeywords) {
      query.set('q', effectiveKeywords);
    }
    if (params?.countryConfig?.himalayasCountry) {
      query.set('country', params.countryConfig.himalayasCountry);
    }
    if (params?.jobType && params.jobType !== 'All') {
      const mappedType = HIMALAYAS_EMPLOYMENT_TYPE_MAP[params.jobType];
      if (mappedType) query.set('employment_type', mappedType);
    }
    if (params?.entryLevelOnly) {
      query.set('seniority', 'Entry-level');
    }
    targetUrl = `${HIMALAYAS_SEARCH_URL}?${query.toString()}`;
  }

  const headers = { Accept: 'application/json' };
  if (hasApiKey) {
    headers.Authorization = `Bearer ${env.HIMALAYAS_API_KEY.trim()}`;
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchImpl(targetUrl, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorMessage =
        response.status === 429
          ? 'Himalayas API rate limit reached (HTTP 429). Please wait and retry.'
          : response.status >= 500
            ? `Himalayas service is temporarily unavailable (HTTP ${response.status}).`
            : `Himalayas API returned HTTP ${response.status}.`;
      return {
        provider: 'himalayas',
        ok: false,
        configured: true,
        hasApiKey,
        statusCode: response.status >= 500 ? 502 : response.status,
        country: countryName,
        page,
        nextCursor: null,
        totalCount: 0,
        hasMore: false,
        jobs: [],
        attribution: { name: 'Himalayas', url: 'https://himalayas.app' },
        error: errorMessage,
      };
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      return {
        provider: 'himalayas',
        ok: false,
        configured: true,
        hasApiKey,
        statusCode: 502,
        country: countryName,
        page,
        nextCursor: null,
        totalCount: 0,
        hasMore: false,
        jobs: [],
        attribution: { name: 'Himalayas', url: 'https://himalayas.app' },
        error: 'Himalayas API returned invalid JSON.',
      };
    }

    const rawJobs = Array.isArray(payload?.jobs) ? payload.jobs : [];
    const seenIds = new Set();
    const mappedJobs = [];
    const locationNeedle = (params?.location || '').trim().toLowerCase();

    for (let i = 0; i < rawJobs.length; i += 1) {
      const normalized = normalizeHimalayasJob(rawJobs[i], countryName, i);
      if (!normalized || seenIds.has(normalized.id)) continue;
      seenIds.add(normalized.id);

      // Himalayas filters by country/worldwide eligibility rather than physical city,
      // so do not discard remote India/Worldwide jobs when a city preference is entered.
      mappedJobs.push(normalized);
    }

    const nextCursor =
      typeof payload?.nextCursor === 'string' && payload.nextCursor.trim()
        ? payload.nextCursor.trim()
        : null;
    const totalCount = Number.isFinite(Number(payload?.totalCount))
      ? Number(payload.totalCount)
      : mappedJobs.length;

    // Search endpoint stops when a page returns 0 raw jobs; browse feed uses nextCursor
    const hasMore = useCursorBrowse
      ? Boolean(nextCursor)
      : rawJobs.length > 0;

    return {
      provider: 'himalayas',
      ok: true,
      configured: true,
      hasApiKey,
      statusCode: 200,
      country: countryName,
      page,
      nextCursor,
      totalCount,
      hasMore,
      jobs: mappedJobs,
      attribution: { name: 'Himalayas', url: 'https://himalayas.app' },
      filtering: {
        country: params?.countryConfig?.himalayasCountry ? 'native' : 'none',
        keywords: effectiveKeywords ? 'native' : 'none',
        jobType: params?.jobType !== 'All' ? 'native' : 'none',
        workMode: 'remote-only-native',
        seniority: params?.entryLevelOnly ? 'native-entry-level' : 'none',
        location: locationNeedle ? 'remote-country-eligibility' : 'none',
      },
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return {
      provider: 'himalayas',
      ok: false,
      configured: true,
      hasApiKey,
      statusCode: timedOut ? 504 : 502,
      country: countryName,
      page,
      nextCursor: null,
      totalCount: 0,
      hasMore: false,
      jobs: [],
      attribution: { name: 'Himalayas', url: 'https://himalayas.app' },
      error: timedOut
        ? 'Himalayas API request timed out. Please retry.'
        : 'Unable to reach Himalayas API right now.',
    };
  } finally {
    clearTimeout(timer);
  }
};
