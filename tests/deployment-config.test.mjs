import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { forwardApiRequest, parseApiOrigin } from '../proxy-handler.mjs';

test('Vercel routes API traffic through the proxy before the SPA fallback', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));

  assert.equal(config.proxy.entrypoint, 'proxy.ts');
  assert.equal(config.proxy.matcher, '/api/:path*');
  assert.deepEqual(config.rewrites, [{ source: '/(.*)', destination: '/index.html' }]);
  assert.equal(config.outputDirectory, 'apps/web/dist');
});

test('API proxy forwards path, query, method, cookies, and body to Railway', async () => {
  const previousFetch = globalThis.fetch;
  let forwarded;

  globalThis.fetch = async (url, init) => {
    forwarded = { url: new URL(url), init };
    return new Response('created', {
      status: 201,
      headers: { 'set-cookie': 'session=token; HttpOnly; SameSite=Lax' },
    });
  };

  try {
    const request = new Request('https://tracepath.vercel.app/api/v1/profile?include=skills', {
      method: 'POST',
      headers: {
        cookie: 'session=existing',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ name: 'Student' }),
    });
    const response = await forwardApiRequest(request, 'https://tracepath-api.up.railway.app');

    assert.equal(
      forwarded.url.href,
      'https://tracepath-api.up.railway.app/api/v1/profile?include=skills',
    );
    assert.equal(forwarded.init.method, 'POST');
    assert.equal(forwarded.init.headers.get('cookie'), 'session=existing');
    assert.equal(await new Response(forwarded.init.body).text(), '{"name":"Student"}');
    assert.equal(response.status, 201);
    assert.equal(response.headers.get('set-cookie'), 'session=token; HttpOnly; SameSite=Lax');
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test('API proxy rejects missing, non-HTTPS, and non-origin URLs', () => {
  assert.throws(() => parseApiOrigin(undefined), /Set RAILWAY_API_ORIGIN/);
  assert.throws(() => parseApiOrigin('http://tracepath-api.up.railway.app'), /HTTPS origin/);
  assert.throws(
    () => parseApiOrigin('https://tracepath-api.up.railway.app/api'),
    /without a path or credentials/,
  );
});
