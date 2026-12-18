const hopByHopHeaders = [
  'connection',
  'content-length',
  'host',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
];

export function parseApiOrigin(value) {
  if (!value) {
    throw new Error('Set RAILWAY_API_ORIGIN in Vercel before deploying.');
  }

  let apiUrl;
  try {
    apiUrl = new URL(value);
  } catch {
    throw new Error('RAILWAY_API_ORIGIN must be a valid HTTPS origin.');
  }

  if (
    apiUrl.protocol !== 'https:' ||
    apiUrl.pathname !== '/' ||
    apiUrl.search ||
    apiUrl.hash ||
    apiUrl.username ||
    apiUrl.password
  ) {
    throw new Error('RAILWAY_API_ORIGIN must be an HTTPS origin without a path or credentials.');
  }

  return apiUrl;
}

export async function forwardApiRequest(request, apiOrigin) {
  const target = new URL(request.url);
  const origin = parseApiOrigin(apiOrigin);
  target.protocol = origin.protocol;
  target.host = origin.host;

  const headers = new Headers(request.headers);
  for (const header of hopByHopHeaders) headers.delete(header);

  const init = {
    method: request.method,
    headers,
    redirect: 'manual',
  };

  if (request.method !== 'GET' && request.method !== 'HEAD' && request.body) {
    init.body = request.body;
    init.duplex = 'half';
  }

  return fetch(target, init);
}
