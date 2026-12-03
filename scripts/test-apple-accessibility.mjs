// One process tree owns the server and tests. No separate terminal or deployment
// is needed, and the ephemeral HTTP listener is bound only to loopback.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const engines = (process.env.TESSERA_BROWSERS || 'chromium,webkit').split(',');
if (engines.some((engine) => !['chromium', 'webkit'].includes(engine))) throw new Error('TESSERA_BROWSERS must contain chromium and/or webkit');

const server = createServer(async (request, response) => {
  try {
    let pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = resolve(root, `.${pathname}`);
    if (!file.startsWith(root.endsWith(sep) ? root : root + sep)) { response.writeHead(403).end(); return; }
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const base = `http://127.0.0.1:${server.address().port}`;
try {
  for (const engine of engines) for (const test of ['dynamic-type.e2e.cjs', 'apple-accessibility.e2e.cjs']) {
    const code = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [`tests/e2e/${test}`], {
        cwd: root,
        stdio: 'inherit',
        env: { ...process.env, TESSERA_BROWSER: engine, TESSERA_BASE: base },
      });
      child.once('error', reject);
      child.once('exit', (code) => resolve(code ?? 1));
    });
    if (code) process.exitCode = 1;
  }
} finally { await new Promise((resolve) => server.close(resolve)); }
