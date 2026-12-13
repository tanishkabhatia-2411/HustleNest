import { getClientIdentifier, parseRequestQuery, sendJson } from '../_lib/http.js';
import { searchJoobleJobs } from '../_lib/providers/joobleProvider.js';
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
      { success: false, provider: 'jooble', error: 'Method not allowed. Use GET.' },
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
        provider: 'jooble',
        jobs: [],
        error: 'Too many job search requests. Please wait a moment and try again.',
      },
      { 'Retry-After': String(rate.retryAfterSeconds) }
    );
  }

  const query = parseRequestQuery(req);
  const validation = validateSearchParams(query, {
    defaultCountry: 'India',
    defaultProvider: 'jooble',
  });

  if (!validation.valid) {
    return sendJson(res, validation.status, {
      success: false,
      provider: 'jooble',
      jobs: [],
      error: validation.error,
    });
  }

  const { params } = validation;
  const cacheKey = buildCacheKey('jooble', {
    country: params.countryCode,
    keywords: params.keywords,
    location: params.location,
    jobType: params.jobType,
    workMode: params.workMode,
    entryLevelOnly: params.entryLevelOnly,
    page: params.page,
    limit: params.limit,
  });

  const cached = getCachedValue(cacheKey);
  if (cached) {
    return sendJson(res, cached.statusCode || 200, { ...cached, cached: true });
  }

  const result = await coalesceInFlight(cacheKey, () => searchJoobleJobs(params));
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
