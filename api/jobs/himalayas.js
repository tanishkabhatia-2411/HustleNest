import { getClientIdentifier, parseRequestQuery, sendJson } from '../_lib/http.js';
import { searchHimalayasJobs } from '../_lib/providers/himalayasProvider.js';
import {
  buildCacheKey,
  checkRateLimit,
  coalesceInFlight,
  getCachedValue,
  setCachedValue,
} from '../_lib/rateLimitAndCache.js';
import { validateSearchParams } from '../_lib/validation.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(
      res,
      405,
      { success: false, provider: 'himalayas', error: 'Method not allowed. Use GET.' },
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
        provider: 'himalayas',
        jobs: [],
        error: 'Too many job search requests. Please wait a moment and try again.',
      },
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const query = parseRequestQuery(req);
  const validation = validateSearchParams(query, {
    defaultCountry: 'All',
    defaultProvider: 'himalayas',
  });

  if (!validation.valid) {
    return sendJson(res, validation.status, {
      success: false,
      provider: 'himalayas',
      jobs: [],
      error: validation.error,
    });
  }

  const { params } = validation;
  const cacheKey = buildCacheKey('himalayas', {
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
    return sendJson(res, cached.statusCode || 200, { ...cached, cached: true });
  }

  const result = await coalesceInFlight(cacheKey, () => searchHimalayasJobs(params));
  const payload = {
    success: result.ok,
    ...result,
    cached: false,
  };

  if (result.ok) {
    setCachedValue(cacheKey, payload);
  }

  return sendJson(res, result.statusCode || (result.ok ? 200 : 502), payload);
}
