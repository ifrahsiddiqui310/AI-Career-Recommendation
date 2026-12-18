import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));

test('Vercel rewrites API traffic to Railway before the SPA fallback', async () => {
  const config = await readJson('../vercel.json');

  assert.equal(config.outputDirectory, 'apps/web/dist');
  assert.equal(config.rewrites.length, 2);
  const [api, spa] = config.rewrites;
  assert.equal(api.source, '/api/:path*');
  assert.match(api.destination, /^https:\/\/[a-z0-9-]+\.up\.railway\.app\/api\/:path\*$/);
  assert.deepEqual(spa, { source: '/(.*)', destination: '/index.html' });
  assert.equal('proxy' in config, false, 'vercel.json has no "proxy" property');
});

test('Railway builds the API image and checks the health endpoint', async () => {
  const iac = await readFile(new URL('../.railway/railway.ts', import.meta.url), 'utf8');
  assert.match(iac, /service\(['"]tracepath-api['"]/);
  assert.match(iac, /builder: ['"]DOCKERFILE['"]/);
  assert.match(iac, /healthcheck: ['"]\/api\/v1\/health['"]/);
  assert.match(iac, /variables: \{ managed: false \}/, 'secrets stay out of the repository');

  const dockerfile = await readFile(new URL('../Dockerfile', import.meta.url), 'utf8');
  assert.match(dockerfile, /npm ci --include=dev/, 'build stage needs TypeScript');
  assert.match(dockerfile, /COPY data \.\/data/, 'API reads data/suggestions at runtime');
  assert.match(dockerfile, /CMD \["node", "apps\/api\/dist\/index\.js"\]/);
});
