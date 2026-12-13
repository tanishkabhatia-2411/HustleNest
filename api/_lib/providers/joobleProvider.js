import { normalizeJoobleJob } from '../normalize.js';
import { COUNTRY_CONFIG } from '../validation.js';

const DEFAULT_TIMEOUT_MS = 8500;

export const searchJoobleJobs = async (
  params,
  {
    env = process.env,
    fetchImpl = globalThis.fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = {}
) => {
  const targetCountry =
    !params?.countryConfig || params.countryConfig.code === 'ALL'
      ? COUNTRY_CONFIG.IN
      : params.countryConfig;

  const envKeyName = targetCountry.joobleEnvKey;
  const apiKey = envKeyName && typeof env?.[envKeyName] === 'string' ? env[envKeyName].trim() : '';

  if (!apiKey) {
    return {
      provider: 'jooble',
      ok: false,
      configured: false,
      statusCode: 503,
      country: targetCountry.name,
      countryCode: targetCountry.code,
      page: params?.page || 1,
      totalCount: 0,
      hasMore: false,
      jobs: [],
      filtering: {
        country: 'regional-endpoint',
        keywords: 'native',
        location: 'native',
        jobType: 'post-filter',
        workMode: 'post-filter',
      },
      error: `Jooble API credentials for ${targetCountry.name} (${envKeyName}) are not configured on the server.`,
    };
  }

  if (typeof fetchImpl !== 'function') {
    return {
      provider: 'jooble',
      ok: false,
      configured: true,
      statusCode: 500,
      country: targetCountry.name,
      countryCode: targetCountry.code,
      page: params?.page || 1,
      totalCount: 0,
      hasMore: false,
      jobs: [],
      error: 'Fetch API is not available in this server runtime.',
    };
  }

  const endpointUrl = `https://${targetCountry.joobleHost}/api/${encodeURIComponent(apiKey)}`;
  const page = Number(params?.page) || 1;
  const limit = Number(params?.limit) || 20;

  const requestBody = {
    keywords: params?.keywords || '',
    location: params?.location || targetCountry.name,
    page,
    ResultOnPage: limit,
  };

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchImpl(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorMessage =
        response.status === 401 || response.status === 403
          ? `Jooble API rejected authentication for ${targetCountry.name} (HTTP ${response.status}).`
          : response.status === 429
            ? 'Jooble API rate or daily quota limit reached (HTTP 429). Please retry later.'
            : `Jooble API returned HTTP ${response.status}.`;
      return {
        provider: 'jooble',
        ok: false,
        configured: true,
        statusCode: response.status >= 500 ? 502 : response.status,
        country: targetCountry.name,
        countryCode: targetCountry.code,
        page,
        totalCount: 0,
        hasMore: false,
        jobs: [],
        error: errorMessage,
      };
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      return {
        provider: 'jooble',
        ok: false,
        configured: true,
        statusCode: 502,
        country: targetCountry.name,
        countryCode: targetCountry.code,
        page,
        totalCount: 0,
        hasMore: false,
        jobs: [],
        error: 'Jooble API returned invalid JSON.',
      };
    }

    const rawJobs = Array.isArray(payload?.jobs) ? payload.jobs : [];
    const seenIds = new Set();
    const mappedJobs = [];

    for (let i = 0; i < rawJobs.length; i += 1) {
      const normalized = normalizeJoobleJob(rawJobs[i], targetCountry, i);
      if (!normalized || seenIds.has(normalized.id)) continue;
      seenIds.add(normalized.id);

      // Post-filter unsupported Jooble native filters safely
      if (params?.jobType && params.jobType !== 'All') {
        if (normalized.type.toLowerCase() !== params.jobType.toLowerCase()) continue;
      }
      if (params?.workMode && params.workMode !== 'All') {
        if (normalized.workMode.toLowerCase() !== params.workMode.toLowerCase()) continue;
      }
      if (params?.entryLevelOnly) {
        const lowerTitle = normalized.title.toLowerCase();
        const isEntryLike =
          normalized.type === 'Internship' ||
          lowerTitle.includes('intern') ||
          lowerTitle.includes('junior') ||
          lowerTitle.includes('entry') ||
          lowerTitle.includes('fresher') ||
          lowerTitle.includes('graduate') ||
          lowerTitle.includes('trainee');
        if (!isEntryLike) continue;
      }

      mappedJobs.push(normalized);
    }

    const upstreamTotal = Number(payload?.totalCount);
    const totalCount = Number.isFinite(upstreamTotal) ? upstreamTotal : mappedJobs.length;
    const hasMore = rawJobs.length > 0 && page * limit < totalCount;

    return {
      provider: 'jooble',
      ok: true,
      configured: true,
      statusCode: 200,
      country: targetCountry.name,
      countryCode: targetCountry.code,
      page,
      totalCount,
      hasMore,
      jobs: mappedJobs,
      filtering: {
        country: 'native-regional-endpoint',
        keywords: 'native',
        location: 'native',
        jobType: 'post-filter',
        workMode: 'post-filter',
      },
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return {
      provider: 'jooble',
      ok: false,
      configured: true,
      statusCode: timedOut ? 504 : 502,
      country: targetCountry.name,
      countryCode: targetCountry.code,
      page,
      totalCount: 0,
      hasMore: false,
      jobs: [],
      error: timedOut
        ? 'Jooble API request timed out. Please retry.'
        : 'Unable to reach Jooble API right now.',
    };
  } finally {
    clearTimeout(timer);
  }
};
