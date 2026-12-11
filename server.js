import { createServer } from 'node:http';
import { readFile, readFileSync, writeFile } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4173);
const dataFile = join(root, 'zverturet-data.json');

let state = {};
try { state = JSON.parse(readFileSync(dataFile, 'utf8')); } catch {}

function send(response, status, value, type = 'application/json; charset=utf-8') {
  response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  if (Buffer.isBuffer(value)) response.end(value);
  else response.end(typeof value === 'string' ? value : JSON.stringify(value));
}

function saveState() {
  writeFile(dataFile, JSON.stringify(state, null, 2), () => {});
}

const server = createServer((request, response) => {
  const pathname = new URL(request.url || '/', 'http://127.0.0.1').pathname;

  if (pathname.startsWith('/api/state')) {
    const key = pathname.slice('/api/state/'.length);
    if (request.method === 'GET') {
      send(response, 200, key ? state[key] ?? null : state);
      return;
    }
    if (request.method === 'PUT' && key) {
      let body = '';
      request.on('data', chunk => { body += chunk; });
      request.on('end', () => {
        try { state[key] = JSON.parse(body); saveState(); send(response, 200, { ok: true }); }
        catch { send(response, 400, { error: 'Invalid JSON' }); }
      });
      return;
    }
  }

  if (request.method !== 'GET' || (pathname !== '/' && pathname !== '/index.html')) {
    send(response, 404, 'Not found', 'text/plain; charset=utf-8');
    return;
  }

  readFile(join(root, 'index.html'), (error, data) => {
    if (error) send(response, 500, 'Unable to load index.html', 'text/plain; charset=utf-8');
    else send(response, 200, data, 'text/html; charset=utf-8');
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`ZVERTURET доступен: http://localhost:${port}`);
});
