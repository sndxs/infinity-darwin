// Zero-dependency static server. Only listens on this computer (127.0.0.1).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { officerTurn, describeError } from './grant-officer.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// The grant officer chat (an LLM agent). Only reachable from this computer.
function grantApi(req, res) {
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 400000) req.destroy(); });
  req.on('end', async () => {
    const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
    let input;
    try { input = JSON.parse(body); } catch { return send(400, { error: 'bad-json' }); }
    if (!Array.isArray(input.messages) || !input.messages.length) return send(400, { error: 'no-messages' });
    try {
      send(200, await officerTurn(input));
    } catch (err) {
      console.error('Grant officer error:', err?.message || err);
      send(502, { error: describeError(err) });
    }
  });
}

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/grant') return grantApi(req, res);
  let p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Infinity Darwin is running at http://localhost:${PORT}`);
});
