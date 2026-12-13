export const parseRequestQuery = (req) => {
  if (req?.query && typeof req.query === 'object') {
    return req.query;
  }
  const rawUrl = typeof req?.url === 'string' ? req.url : '';
  const queryIndex = rawUrl.indexOf('?');
  if (queryIndex === -1) return {};
  const searchParams = new URLSearchParams(rawUrl.slice(queryIndex + 1));
  const result = {};
  for (const [key, value] of searchParams.entries()) {
    result[key] = value;
  }
  return result;
};

export const getClientIdentifier = (req) => {
  const forwarded = req?.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req?.socket?.remoteAddress || 'local-client';
};

export const sendJson = (res, statusCode, payload, extraHeaders = {}) => {
  if (typeof res?.status === 'function' && typeof res?.json === 'function') {
    Object.entries(extraHeaders).forEach(([key, value]) => {
      if (typeof res.setHeader === 'function') res.setHeader(key, value);
    });
    return res.status(statusCode).json(payload);
  }

  if (typeof res?.writeHead === 'function' && typeof res?.end === 'function') {
    res.writeHead(statusCode, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    });
    res.end(JSON.stringify(payload));
    return undefined;
  }

  return { statusCode, payload, headers: extraHeaders };
};
