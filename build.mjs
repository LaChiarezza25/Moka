import { build } from 'esbuild';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
fs.cpSync('public', 'docs', { recursive: true });
fs.copyFileSync(
  'node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
  'docs/manrope.woff2',
);
fs.copyFileSync('node_modules/@fontsource-variable/manrope/LICENSE', 'docs/Manrope-LICENSE.txt');
await build({
  entryPoints: ['src/app.jsx'],
  outfile: 'docs/app.js',
  minify: true,
  bundle: true,
  external: ['*.woff2', '*.svg'],
  target: ['safari16', 'chrome100'],
  legalComments: 'eof',
});
const assets = fs.readdirSync('docs').filter((f) => !['sw.js', '.nojekyll'].includes(f));
const hash = createHash('sha256');
hash.update(fs.readFileSync('src/worker.js'));
for (const f of assets) hash.update(fs.readFileSync('docs/' + f));
fs.writeFileSync('docs/.nojekyll', '');
fs.writeFileSync(
  'docs/sw.js',
  'const CACHE="moka-v1-' +
    hash.digest('hex').slice(0, 12) +
    '",files=' +
    JSON.stringify(['./', ...assets]) +
    ';\n' +
    fs.readFileSync('src/worker.js', 'utf8'),
);
