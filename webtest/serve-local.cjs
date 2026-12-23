'use strict';
// Zero-dependency local HTTP server with HEAD + Range (206) support for fast ISO streaming.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const HOST = '127.0.0.1';
const START_PORT = Number(process.env.PM2_PORT) || 8765;
const OPEN = !process.argv.includes('--no-open');
const OUTFIT51_DIR = process.env.PM2_OUTFIT51_DIR || (process.platform === 'win32' ? 'C:/Users/wuzha/pm2-hd-outfits/outfit51-stage1-orig' : '/workspace/pm2-ui/outfit51-stage1-orig');
const OUTFIT51_FILE_RE = /^(1[0-7])_(medium|heavy)_51\.png$/;
const OUTFIT_BASE_DIR = process.env.PM2_OUTFIT_BASE_DIR || (process.platform === 'win32' ? 'C:/Users/wuzha/pm2-hd-outfits/outfit-base-stage1-orig' : '/workspace/pm2-ui/outfit-base-stage1-orig');
const OUTFIT_BASE_FILE_RE = /^(1[0-7])_(medium|heavy)_base\.png$/;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.iso': 'application/octet-stream',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8'
};

function safePath(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0]); } catch { return null; }
  if (decoded.includes('\0')) return null;
  const rel = decoded.replace(/^\/+/, '');
  const full = path.resolve(ROOT, rel);
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) return null;
  return full;
}

function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m) return { invalid: true };
  let start, end;
  if (m[1] === '' && m[2] === '') return { invalid: true };
  if (m[1] === '') {
    const suffix = Number(m[2]);
    if (!suffix) return { invalid: true };
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return { invalid: true };
  return { start, end };
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return;
  }
  const reqPath = (req.url || '').split('?')[0];
  if (reqPath === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  if (reqPath.startsWith('/local-outfit51/')) {
    const fname = reqPath.slice('/local-outfit51/'.length);
    if (!OUTFIT51_FILE_RE.test(fname)) { res.writeHead(403); res.end('Forbidden'); return; }
    const full = path.join(OUTFIT51_DIR, fname);
    fs.stat(full, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(full).pipe(res);
    });
    return;
  }
  if (reqPath.startsWith('/local-outfit-base/')) {
    const fname = reqPath.slice('/local-outfit-base/'.length);
    if (!OUTFIT_BASE_FILE_RE.test(fname)) { res.writeHead(403); res.end('Forbidden'); return; }
    const full = path.join(OUTFIT_BASE_DIR, fname);
    fs.stat(full, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(full).pipe(res);
    });
    return;
  }
  let target = safePath(req.url || '/');
  if (!target) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.stat(target, (err, st) => {
    if (!err && st.isDirectory()) target = path.join(target, 'index.html');
    fs.stat(target, (err2, st2) => {
      if (err2 || !st2.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
      const size = st2.size;
      const type = MIME[path.extname(target).toLowerCase()] || 'application/octet-stream';
      const base = {
        'Content-Type': type,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-cache',
        'Access-Control-Allow-Origin': 'null',
        'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Length, Content-Range'
      };
      const range = parseRange(req.headers.range, size);
      if (range && range.invalid) {
        res.writeHead(416, { ...base, 'Content-Range': 'bytes */' + size }); res.end(); return;
      }
      if (range) {
        const len = range.end - range.start + 1;
        res.writeHead(206, { ...base, 'Content-Length': len, 'Content-Range': 'bytes ' + range.start + '-' + range.end + '/' + size });
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(target, { start: range.start, end: range.end }).pipe(res);
        return;
      }
      res.writeHead(200, { ...base, 'Content-Length': size });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(target).pipe(res);
    });
  });
});

function listen(port, attempts) {
  server.once('error', err => {
    if (err.code === 'EADDRINUSE' && attempts > 0) listen(port + 1, attempts - 1);
    else { console.error(err.message); process.exit(1); }
  });
  server.listen(port, HOST, () => {
    const url = 'http://' + HOST + ':' + port + '/webtest/Journey.html';
    console.log('PM2 HTML preview: ' + url);
    console.log('Press Ctrl+C to stop.');
    if (OPEN) {
      if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', detached: true }).unref();
      else spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { stdio: 'ignore', detached: true }).unref();
    }
  });
}
listen(START_PORT, 20);
