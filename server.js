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
  '.webm': 'video/webm',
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

// Dev only: tools/record.js sends a finished gameplay video here, saved in videos/.
function saveVideo(req, res) {
  const name = new URL(req.url, 'http://localhost').searchParams.get('name') || '';
  if (!/^[\w-]{1,60}\.webm$/.test(name)) { res.writeHead(400); res.end('bad name'); return; }
  const dir = path.join(ROOT, 'videos');
  fs.mkdirSync(dir, { recursive: true });
  const out = fs.createWriteStream(path.join(dir, name));
  req.pipe(out);
  out.on('finish', () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ saved: `videos/${name}` })); });
  out.on('error', () => { res.writeHead(500); res.end('write failed'); });
}

http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/grant') return grantApi(req, res);
  if (req.method === 'POST' && req.url.startsWith('/api/video')) return saveVideo(req, res);
  let p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  // videos: byte ranges, so a player can jump around in them
  if (path.extname(file) === '.webm' && fs.existsSync(file)) {
    const size = fs.statSync(file).size, m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (!m) { res.writeHead(200, { 'Content-Type': 'video/webm', 'Content-Length': size, 'Accept-Ranges': 'bytes' }); fs.createReadStream(file).pipe(res); return; }
    const a = m[1] ? +m[1] : 0, b = m[2] ? +m[2] : size - 1;
    res.writeHead(206, { 'Content-Type': 'video/webm', 'Content-Length': b - a + 1, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file, { start: a, end: b }).pipe(res);
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Infinity Darwin is running at http://localhost:${PORT}`);
});
