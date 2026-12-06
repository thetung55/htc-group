/**
 * Local fixture website for the smoke test. Binds to 127.0.0.1 only.
 * Records every request so the test can assert that no POST and no /logout request happened.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 4789;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixture-site');
const log: { method: string; url: string }[] = [];
const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain', '.xml': 'application/xml' };

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
  if (url.pathname === '/__health') return res.end('ok');
  if (url.pathname === '/__requests') {
    res.setHeader('content-type', 'application/json');
    return res.end(JSON.stringify(log));
  }
  if (url.pathname === '/__reset') {
    log.length = 0;
    return res.end('reset');
  }
  log.push({ method: req.method ?? 'GET', url: url.pathname + url.search });

  if (url.pathname === '/admin') {
    res.writeHead(302, { location: '/login.html?next=/admin' });
    return res.end();
  }
  if (url.pathname === '/logout') return res.end('logged out (should never be requested)');

  const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(root)) {
    res.writeHead(403);
    return res.end('forbidden');
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/html' });
    res.end('<!doctype html><title>Not found</title><h1>404</h1>');
  }
});

server.listen(PORT, '127.0.0.1', () => console.log(`fixture site on http://127.0.0.1:${PORT}`));
