import { getClientIdentifier, parseRequestQuery, sendJson } from '../_lib/http.js';
import { searchHimalayasJobs } from '../_lib/providers/himalayasProvider.js';
import { searchJoobleJobs } from '../_lib/providers/joobleProvider.js';
import {
  buildCacheKey,
  checkRateLimit,
  coalesceInFlight,
  getCachedValue,
  setCachedValue,
} from '../_lib/rateLimitAndCache.js';
import { validateSearchParams } from '../_lib/validation.js';

export const executeUnifiedSearch = async (
  params,
  { joobleFn = searchJoobleJobs, himalayasFn = searchHimalayasJobs } = {}
) => {
  const runJooble = params.provider === 'all' || params.provider === 'jooble';
  const runHimalayas = params.provider === 'all' || params.provider === 'himalayas';

  const tasks = [];
  if (runJooble) tasks.push(joobleFn(params));
  if (runHimalayas) tasks.push(himalayasFn(params));

  const settled = await Promise.all(tasks);
  const providers = {};
  const combinedJobs = [];
  const seenIds = new Set();

  settled.forEach((res) => {
    if (!res?.provider) return;
    providers[res.provider] = {
      ok: Boolean(res.ok),
      configured: res.configured !== false,
      skipped: Boolean(res.skipped),
      country: res.country || params.country,
      count: Array.isArray(res.jobs) ? res.jobs.length : 0,
      totalCount: Number(res.totalCount) || 0,
      hasMore: Boolean(res.hasMore),
      nextCursor: res.nextCursor || null,
      attribution: res.attribution || null,
      filtering: res.filtering || null,
      message: res.message || null,
      error: res.error || null,
    };

    if (Array.isArray(res.jobs)) {
      res.jobs.forEach((job) => {
        if (!job?.id || seenIds.has(job.id)) return;
        seenIds.add(job.id);
        combinedJobs.push(job);
      });
    }
  });

  const activeProviders = Object.values(providers).filter((p) => !p.skipped);
  const anySucceeded = activeProviders.some((p) => p.ok);
  const allSkipped = activeProviders.length === 0 && Object.keys(providers).length > 0;
  const hasMore = Object.values(providers).some((p) => p.hasMore);

  return {
    success: anySucceeded || allSkipped,
    partial: anySucceeded && activeProviders.some((p) => !p.ok),
    provider: params.provider,
    country: params.country,
    page: params.page,
    hasMore,
    totalReturned: combinedJobs.length,
    jobs: combinedJobs,
    providers,
    fetchedAt: new Date().toISOString(),
  };
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(
      res,
      405,
      { success: false, error: 'Method not allowed. Use GET.' },
      { Allow: 'GET' }
    );
  }

  const clientId = getClientIdentifier(req);
  const rate = checkRateLimit(clientId);
  if (!rate.allowed) {
    return sendJson(
      res,
      429,
      {
        success: false,
        jobs: [],
        error: 'Too many job search requests. Please wait a moment and retry.',
      },
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const query = parseRequestQuery(req);
  const validation = validateSearchParams(query, {
    defaultCountry: 'India',
    defaultProvider: 'all',
  });

  if (!validation.valid) {
    return sendJson(res, validation.status, {
      success: false,
      jobs: [],
      error: validation.error,
    });
  }

  const { params } = validation;
  const cacheKey = buildCacheKey('search', {
    provider: params.provider,
    country: params.countryCode,
    keywords: params.keywords,
    location: params.location,
    category: params.category,
    jobType: params.jobType,
    workMode: params.workMode,
    entryLevelOnly: params.entryLevelOnly,
    sort: params.sort,
    page: params.page,
    cursor: params.cursor,
    limit: params.limit,
  });

  const cached = getCachedValue(cacheKey);
  if (cached) {
    return sendJson(res, 200, { ...cached, cached: true });
  }

  const payload = await coalesceInFlight(cacheKey, () => executeUnifiedSearch(params));

  if (payload.success) {
    setCachedValue(cacheKey, payload);
  }

  const statusCode = payload.success ? 200 : 502;
  return sendJson(res, statusCode, { ...payload, cached: false });
}
