import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'apps', 'web', 'dist');
const manifest = JSON.parse(await readFile(path.join(dist, '.vite', 'manifest.json'), 'utf8'));
const entries = Object.entries(manifest);
const mainEntry =
  entries.find(([key]) => key === 'index.html') ??
  entries.find(([, asset]) => asset.src === 'src/main.tsx' && asset.isEntry);
const landingPage = entries.find(([key, asset]) => {
  const source = (asset.src ?? key).replaceAll('\\', '/');
  return (
    asset.name === 'catalogue' ||
    source.endsWith('/src/pages/catalogue.tsx') ||
    source === 'src/pages/catalogue.tsx'
  );
});

if (!mainEntry || !landingPage) {
  throw new Error(
    'Could not find the main entry and lazy landing-page chunk in the Vite manifest.',
  );
}

const included = new Set();
function includeStaticImports(key) {
  if (included.has(key)) return;
  const asset = manifest[key];
  if (!asset) throw new Error(`Missing Vite manifest entry: ${key}`);
  included.add(key);
  for (const importedKey of asset.imports ?? []) includeStaticImports(importedKey);
}

includeStaticImports(mainEntry[0]);
includeStaticImports(landingPage[0]);

let totalGzipBytes = 0;
const files = [];
for (const key of included) {
  const asset = manifest[key];
  if (!/\.(?:m?js)$/.test(asset.file)) continue;
  const file = path.resolve(dist, asset.file);
  const relative = path.relative(dist, file);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Build asset escapes the web output directory: ${asset.file}`);
  }
  const source = await readFile(file);
  const bytes = gzipSync(source).length;
  totalGzipBytes += bytes;
  files.push({ file: asset.file, bytes });
}

const budgetBytes = 180 * 1024;
console.log(
  `Landing route JavaScript: ${(totalGzipBytes / 1024).toFixed(2)} KiB gzip (budget: 180 KiB)`,
);
for (const file of files) {
  console.log(`  ${(file.bytes / 1024).toFixed(2)} KiB  ${file.file}`);
}

if (totalGzipBytes > budgetBytes) {
  throw new Error(`Landing route exceeds the 180 KiB gzip JavaScript budget.`);
}
