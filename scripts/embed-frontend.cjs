const { readFileSync, readdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const dist = join(__dirname, '..', 'frontend', 'dist');
const assets = readdirSync(join(dist, 'assets'));
const paths = ['index.html', ...assets.map((asset) => `assets/${asset}`)];
const encoded = Object.fromEntries(paths.map((path) => [
  path,
  readFileSync(join(dist, path)).toString('base64'),
]));

writeFileSync(join(__dirname, '..', 'frontend-assets.json'), JSON.stringify(encoded));
