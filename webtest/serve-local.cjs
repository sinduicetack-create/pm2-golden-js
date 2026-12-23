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
const OUTFIT_BASE_VARIANTS_DIR = process.env.PM2_OUTFIT_BASE_VARIANTS_DIR || (process.platform === 'win32' ? 'C:/Users/wuzha/pm2-hd-outfits/outfit-base-variants' : '/workspace/pm2-ui/outfit-base-variants');
const OUTFIT_BASE_PREVIEW_DIR = process.env.PM2_OUTFIT_BASE_PREVIEW_DIR || (process.platform === 'win32' ? 'C:/Users/wuzha/pm2-hd-outfits/outfit-base-preview' : '/workspace/pm2-ui/outfit-base-preview');
const OUTFIT_BASE_FILE_RE = /^(1[0-7])_(medium|heavy)_base\.png$/;
const OUTFIT_BASE_COLOR_FILE_RE = /^(navy|white|pink)\/((1[0-7])_(medium|heavy)_base\.png)$/;
const OUTFIT_EXP_ROOT = process.env.PM2_OUTFIT_EXP_DIR || (process.platform === 'win32' ? 'C:/Users/wuzha/pm2-hd-outfits' : '/workspace/pm2-ui');
const OUTFIT_EXP_ROUTE_RE = /^([a-z0-9-]+)\/((1[0-7])_(medium|heavy)_base\.png)$/;

function loadAllowedExpansionDirs() {
  const allowed = new Set(['outfit-gym-candidate']);
  try {
    const raw = fs.readFileSync(path.join(ROOT, 'rng', 'data', 'wardrobe-expansion.json'), 'utf8');
    const catalog = JSON.parse(raw);
    if (Array.isArray(catalog.outfits)) {
      for (const item of catalog.outfits) {
        if (item && item.status === 'ready' && typeof item.assetDir === 'string' && /^[a-z0-9-]+$/.test(item.assetDir)) {
          allowed.add(item.assetDir);
        }
      }
    }
  } catch {}
  return allowed;
}
const OUTFIT_EXP_ALLOWED = loadAllowedExpansionDirs();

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

function nearestSlotFilenames(ageNum, form) {
  const exact = ageNum + '_' + form + '_base.png';
  const altForm = ageNum + '_' + (form === 'heavy' ? 'medium' : 'heavy') + '_base.png';
  const nearestRef = ageNum <= 12 ? '10_medium_base.png' : (ageNum <= 15 ? '14_medium_base.png' : '17_heavy_base.png');
  return [...new Set([exact, altForm, nearestRef, '14_medium_base.png', '10_medium_base.png', '17_heavy_base.png'])];
}

function resolveBaseOutfitCandidates(relPath) {
  if (typeof relPath !== 'string' || relPath.includes('\0') || relPath.includes('..')) return null;
  const cm = OUTFIT_BASE_COLOR_FILE_RE.exec(relPath);
  if (cm) {
    const color = cm[1], fname = cm[2], ageNum = Number(cm[3]), form = cm[4];
    const colorDir = path.join(OUTFIT_BASE_VARIANTS_DIR, color);
    const out = [path.join(colorDir, fname), path.join(OUTFIT_BASE_DIR, fname)];
    for (const slot of nearestSlotFilenames(ageNum, form)) {
      const p = path.join(colorDir, slot);
      if (!out.includes(p)) out.push(p);
    }
    out.push(path.join(OUTFIT_BASE_PREVIEW_DIR, fname));
    return out;
  }
  const bm = OUTFIT_BASE_FILE_RE.exec(relPath);
  if (bm) {
    const fname = relPath, ageNum = Number(bm[1]), form = bm[2];
    const out = [
      path.join(OUTFIT_BASE_DIR, fname),
      path.join(OUTFIT_BASE_VARIANTS_DIR, 'pink', fname),
      path.join(OUTFIT_BASE_PREVIEW_DIR, fname)
    ];
    for (const slot of nearestSlotFilenames(ageNum, form)) {
      const p = path.join(OUTFIT_BASE_VARIANTS_DIR, 'pink', slot);
      if (!out.includes(p)) out.push(p);
    }
    return out;
  }
  return null;
}

function resolveExpansionOutfitCandidates(relPath) {
  if (typeof relPath !== 'string' || relPath.includes('\0') || relPath.includes('..')) return null;
  const m = OUTFIT_EXP_ROUTE_RE.exec(relPath);
  if (!m) return null;
  const outfitDir = m[1], fname = m[2], ageNum = Number(m[3]), form = m[4];
  if (!OUTFIT_EXP_ALLOWED.has(outfitDir)) return null;
  const dir = path.join(OUTFIT_EXP_ROOT, outfitDir);
  return nearestSlotFilenames(ageNum, form).map(slot => path.join(dir, slot));
}

function serveFirstExistingPng(candidates, req, res) {
  let idx = 0;
  function tryNext() {
    if (idx >= candidates.length) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const full = candidates[idx++];
    fs.stat(full, (err, st) => {
      if (err || !st.isFile()) { tryNext(); return; }
      res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(full).pipe(res);
    });
  }
  tryNext();
}

function handleRequest(req, res) {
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
    const rel = reqPath.slice('/local-outfit-base/'.length);
    const candidates = resolveBaseOutfitCandidates(rel);
    if (!candidates) { res.writeHead(403); res.end('Forbidden'); return; }
    serveFirstExistingPng(candidates, req, res);
    return;
  }
  if (reqPath.startsWith('/local-outfit-exp/')) {
    const rel = reqPath.slice('/local-outfit-exp/'.length);
    const candidates = resolveExpansionOutfitCandidates(rel);
    if (!candidates) { res.writeHead(403); res.end('Forbidden'); return; }
    serveFirstExistingPng(candidates, req, res);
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
}

const server = http.createServer(handleRequest);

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

if (require.main === module) {
  listen(START_PORT, 20);
}

module.exports = {
  OUTFIT_BASE_FILE_RE,
  OUTFIT_BASE_COLOR_FILE_RE,
  OUTFIT_EXP_ROUTE_RE,
  OUTFIT_EXP_ALLOWED,
  resolveBaseOutfitCandidates,
  resolveExpansionOutfitCandidates,
  handleRequest
};
