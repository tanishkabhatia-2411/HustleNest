const DEFAULT_CACHE_TTL_MS = 2 * 60 * 1000;
const DEFAULT_RATE_WINDOW_MS = 60 * 1000;
const DEFAULT_MAX_REQUESTS_PER_WINDOW = 30;
const MAX_CACHE_ENTRIES = 100;

const responseCache = new Map();
const rateBuckets = new Map();
const inFlightRequests = new Map();

export const buildCacheKey = (prefix, params) => {
  const stableEntries = Object.entries(params || {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  return `${prefix}:${JSON.stringify(stableEntries)}`;
};

export const getCachedValue = (key) => {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
};

export const setCachedValue = (key, value, ttlMs = DEFAULT_CACHE_TTL_MS) => {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) responseCache.delete(oldestKey);
  }
  responseCache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
};

export const checkRateLimit = (
  clientId,
  { windowMs = DEFAULT_RATE_WINDOW_MS, maxRequests = DEFAULT_MAX_REQUESTS_PER_WINDOW } = {}
) => {
  const now = Date.now();
  const key = clientId || 'anonymous';
  const existing = rateBuckets.get(key);

  if (!existing || now > existing.resetAt) {
    const bucket = { count: 1, resetAt: now + windowMs };
    rateBuckets.set(key, bucket);
    return { allowed: true, remaining: maxRequests - 1, retryAfterSeconds: 0 };
  }

  if (existing.count >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: 0,
  };
};

export const coalesceInFlight = async (key, factory) => {
  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing;
  }

  const promise = Promise.resolve().then(factory).finally(() => {
    if (inFlightRequests.get(key) === promise) {
      inFlightRequests.delete(key);
    }
  });

  inFlightRequests.set(key, promise);
  return promise;
};

export const clearServerCaches = () => {
  responseCache.clear();
  rateBuckets.clear();
  inFlightRequests.clear();
};
