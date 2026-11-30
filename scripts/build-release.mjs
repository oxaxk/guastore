import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { STATIC_CANONICALS } from '../src/lib/seo.mjs';
import { renderPageHead } from '../server/page-head.mjs';

// Vercel adds public platform telemetry/metadata VITE_ variables automatically.
// This static inquiry site does not consume them; keep them out of its bundle.
const env = { ...process.env };
for (const name of Object.keys(env)) if (name.startsWith('VITE_VERCEL_')) delete env[name];
for (const args of [['scripts/secret-gate.mjs'], ['node_modules/vite/bin/vite.js', 'build']]) {
  const r = spawnSync(process.execPath, args, { env, stdio:'inherit', timeout:120000 });
  if (r.status !== 0 || r.error) process.exit(r.status || 1);
}

const html = readFileSync('dist/index.html', 'utf8');
mkdirSync('dist/_pages', { recursive: true });
writeFileSync('dist/_pages/shell.html', html);
for (const [canonical, file] of Object.entries(STATIC_CANONICALS)) {
  const output = canonical === '/' ? 'dist/index.html' : `dist/_pages/${file}.html`;
  writeFileSync(output, renderPageHead(html, canonical));
}
