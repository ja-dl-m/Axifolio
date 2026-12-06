// Axifolio server — zero dependencies (Node 18+).
// Serves the public site, the editor (at a private address, see ADMIN_PATH), and a small JSON API for content + media.
//   node server.js          start the server
//   node server.js --open   …and open the editor in the browser (used by the "Start Axifolio" files)
if (Number(process.versions.node.split('.')[0]) < 18) {
  console.error(`\n  Axifolio needs Node.js 18 or newer - this computer has ${process.version}.\n  Download the LTS version from https://nodejs.org and try again.\n`);
  process.exit(1);
}
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
// Everything that changes at runtime (content, uploads, backups, password) lives in DATA_DIR,
// so a single persistent volume (e.g. Railway Volume mounted at /data) keeps it all.
const DATA = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const UPLOADS = path.join(DATA, 'uploads');
const BACKUPS = path.join(DATA, 'backups');
const CONTENT = path.join(DATA, 'content.json');
const CONFIG = path.join(DATA, 'config.json');

const PORT = Number(process.env.PORT) || 3000;
// Started on a computer (Start files / app window): only that computer can connect, so nothing is
// reachable from the local network and Windows doesn't ask about the firewall.
// Plain `npm start` (online hosting) listens on every network interface, as hosts need.
const HOST = process.env.HOST || (process.argv.includes('--open') ? '127.0.0.1' : '');
// The editor never lives at /admin (that always shows "page not found"). It is at ADMIN_PATH, a secret
// word you choose (e.g. ADMIN_PATH=studio-7k2q, for online hosting), or else at a new random address on
// every start. The Windows app window and the Start files open it for you; the address is also printed below.
let ADMIN_PATH_CHOSEN = false;
const ADMIN_PATH = (() => {
  const want = String(process.env.ADMIN_PATH || '').replace(/^\/+|\/+$/g, '');
  if (want && want.toLowerCase() !== 'admin' && /^[\w-]{4,64}$/.test(want)) { ADMIN_PATH_CHOSEN = true; return '/' + want; }
  if (want) console.log('  ADMIN_PATH must be a secret word (4-64 letters, numbers, - or _) other than "admin". Using a random address instead.');
  return '/edit-' + crypto.randomBytes(8).toString('hex');
})();
// Content-Security-Policy: only the site's own script files may run (no injected or inline scripts),
// fonts come from Google Fonts, and the only outside frames are YouTube / Vimeo players.
const CSP_SITE = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com; frame-ancestors 'self'";
const CSP_EDITOR = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'self'; frame-ancestors 'none'";
const MAX_UPLOAD = 25 * 1024 * 1024;
const MAX_BACKUPS = 30;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};
const UPLOAD_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg', '.ico', '.pdf', '.mp4', '.webm']);

for (const d of [DATA, UPLOADS, BACKUPS]) fs.mkdirSync(d, { recursive: true });

// First start with an empty data folder (e.g. a fresh volume): fill it with the sample content.
if (!fs.existsSync(CONTENT)) {
  console.log(`No content found in ${DATA} - adding sample content.`);
  require('./scripts/generate-samples.js');
}

// ---- admin password -------------------------------------------------------
// Priority: ADMIN_PASSWORD env var > data/config.json passwordHash > default "admin123".
// The default password only works from this computer (localhost): an online copy must set its own.
function hash(pw, salt) { return crypto.scryptSync(String(pw), salt, 32).toString('hex'); }
function loadConfig() { try { return JSON.parse(fs.readFileSync(CONFIG, 'utf8')); } catch { return {}; } }
const usingDefaultPassword = () => !process.env.ADMIN_PASSWORD && !loadConfig().passwordHash;
// A request straight from this machine (not forwarded by a proxy or host).
function isLocalRequest(req) {
  if (req.headers['x-forwarded-for'] || req.headers['forwarded'] || req.headers['x-real-ip']) return false;
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
}
function checkPassword(pw, req) {
  if (process.env.ADMIN_PASSWORD) return safeEq(pw, process.env.ADMIN_PASSWORD);
  const cfg = loadConfig();
  if (cfg.passwordHash && cfg.salt) return safeEq(hash(pw, cfg.salt), cfg.passwordHash);
  return isLocalRequest(req) && safeEq(pw, 'admin123');
}

// ---- sign-in attempt limits -------------------------------------------------
// 10 wrong passwords per client in 15 minutes, and 100 overall, then sign-in pauses until the window ends.
const LIMIT_WINDOW = 15 * 60 * 1000, LIMIT_PER_CLIENT = 10, LIMIT_TOTAL = 100;
const failures = new Map(); // client -> [timestamps]
let allFailures = [];
// Behind a host's proxy the client is the last X-Forwarded-For entry (added by the proxy itself).
const clientKey = (req) => (req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean).pop() || req.socket.remoteAddress || '?';
function loginBlocked(req) {
  const now = Date.now();
  allFailures = allFailures.filter((t) => now - t < LIMIT_WINDOW);
  const mine = (failures.get(clientKey(req)) || []).filter((t) => now - t < LIMIT_WINDOW);
  if (mine.length >= LIMIT_PER_CLIENT) return Math.ceil((LIMIT_WINDOW - (now - mine[0])) / 60000);
  if (allFailures.length >= LIMIT_TOTAL) return Math.ceil((LIMIT_WINDOW - (now - allFailures[0])) / 60000);
  return 0;
}
function recordFailure(req) {
  const now = Date.now(), k = clientKey(req);
  failures.set(k, [...(failures.get(k) || []).filter((t) => now - t < LIMIT_WINDOW), now]);
  allFailures.push(now);
  if (failures.size > 5000) for (const [key, list] of failures) if (now - list[list.length - 1] > LIMIT_WINDOW) failures.delete(key);
}
const isHttps = (req) => req.socket.encrypted || (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
const readJson = async (req, limit) => { try { return JSON.parse((await readBody(req, limit)).toString() || '{}') || {}; } catch { return {}; } };
function safeEq(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

const COOKIE = 'axifolio_session_' + PORT; // per port: two copies on one computer don't sign each other out
// Only a browser that opened the editor at its private address gets this cookie, and the API answers
// nobody else: without it, even the sign-in endpoint shows "not found".
const EDITOR_COOKIE = 'axifolio_editor_' + PORT;
const EDITOR_KEY = crypto.createHash('sha256').update('axifolio-editor:' + ADMIN_PATH).digest('hex');
const sessions = new Map(); // token -> expiry
const SESSION_MS = 1000 * 60 * 60 * 12; // longest a sign-in lasts
const IDLE_MS = 1000 * 60 * 30;         // signed out after 30 minutes without activity
const sessionOver = (s, now) => s.exp < now || now - s.seen > IDLE_MS;
function newSession() {
  const now = Date.now();
  for (const [k, s] of sessions) if (sessionOver(s, now)) sessions.delete(k);
  const t = crypto.randomBytes(32).toString('hex');
  sessions.set(t, { exp: now + SESSION_MS, seen: now });
  return t;
}
function getCookie(req, name) {
  const m = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}
function isAuthed(req) {
  const t = getCookie(req, COOKIE);
  const s = t && sessions.get(t);
  if (!s) return false;
  const now = Date.now();
  if (sessionOver(s, now)) { sessions.delete(t); return false; }
  s.seen = now; // activity keeps the sign-in alive
  return true;
}

// ---- helpers ---------------------------------------------------------------
function send(res, status, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(body);
}
const json = (res, status, obj, extra) => send(res, status, JSON.stringify(obj), MIME['.json'], { 'Cache-Control': 'no-store', ...extra });

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('Payload too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function writeAtomic(file, data) {
  const tmp = file + '.' + process.pid + '.tmp';
  await fsp.writeFile(tmp, data);
  await fsp.rename(tmp, file);
}

// An upload must really be the kind of file its name says (checked from its first bytes),
// and an SVG may not contain scripts or embedded pages.
function checkUpload(ext, buf) {
  const hex = (n) => buf.subarray(0, n).toString('hex');
  const text = (a, b) => buf.toString('latin1', a, b);
  let ok = false;
  switch (ext) {
    case '.png': ok = hex(8) === '89504e470d0a1a0a'; break;
    case '.jpg': case '.jpeg': ok = hex(3) === 'ffd8ff'; break;
    case '.gif': ok = /^GIF8[79]a$/.test(text(0, 6)); break;
    case '.webp': ok = text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP'; break;
    case '.avif': case '.mp4': ok = text(4, 8) === 'ftyp'; break;
    case '.ico': ok = hex(4) === '00000100'; break;
    case '.webm': ok = hex(4) === '1a45dfa3'; break;
    case '.pdf': { const at = buf.indexOf('%PDF-'); ok = at >= 0 && at < 1024; break; }
    case '.svg': {
      const svg = buf.toString('utf8');
      if (!/<svg[\s>]/i.test(svg)) break;
      if (/<script|<foreignObject|<iframe|<embed|<object|javascript:|\son[a-z]+\s*=/i.test(svg)) {
        return "This SVG contains scripts or embedded content, so it can't be uploaded. Export it again without scripts, or use a PNG.";
      }
      ok = true; break;
    }
  }
  return ok ? '' : `This isn't a real ${ext.slice(1).toUpperCase()} file (its contents don't match its name). Try saving or exporting it again.`;
}

function slugName(name) {
  const ext = path.extname(name).toLowerCase();
  const base = path.basename(name, path.extname(name)).toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'file';
  return { base, ext };
}

async function backupContent() {
  try {
    const cur = await fsp.readFile(CONTENT);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    await fsp.writeFile(path.join(BACKUPS, `content-${stamp}.json`), cur);
    const files = (await fsp.readdir(BACKUPS)).filter(f => f.endsWith('.json')).sort();
    for (const f of files.slice(0, Math.max(0, files.length - MAX_BACKUPS))) await fsp.unlink(path.join(BACKUPS, f));
  } catch { /* no existing content yet */ }
}

// ---- API ------------------------------------------------------------------
async function api(req, res, url) {
  const p = url.pathname;
  const m = req.method;

  // usingDefault: still on the built-in test password (shown as a warning so it gets changed before going live)
  // needsPassword: an online copy that still has no password of its own (sign-in is refused until one is set)
  if (p === '/api/session' && m === 'GET') {
    const usingDefault = usingDefaultPassword();
    return json(res, 200, { authed: isAuthed(req), usingDefault, needsPassword: usingDefault && !isLocalRequest(req) });
  }

  if (p === '/api/login' && m === 'POST') {
    const wait = loginBlocked(req);
    if (wait) return json(res, 429, { error: `Too many wrong passwords. Try again in ${wait} minute${wait > 1 ? 's' : ''}.` });
    if (usingDefaultPassword() && !isLocalRequest(req)) {
      return json(res, 403, { error: 'This online copy has no password yet. Set the ADMIN_PASSWORD variable on your host, then restart it (see the README).' });
    }
    const body = await readJson(req, 10000);
    if (!checkPassword(body.password || '', req)) {
      recordFailure(req);
      await new Promise((r) => setTimeout(r, 400)); // slows down guessing
      return json(res, 401, { error: 'Wrong password' });
    }
    const t = newSession();
    return json(res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE}=${t}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${SESSION_MS / 1000}${isHttps(req) ? '; Secure' : ''}` });
  }
  if (p === '/api/logout' && m === 'POST') {
    const t = getCookie(req, COOKIE); if (t) sessions.delete(t);
    return json(res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0${isHttps(req) ? '; Secure' : ''}` });
  }

  if (!isAuthed(req)) return json(res, 401, { error: 'Not logged in' });

  if (p === '/api/content' && m === 'PUT') {
    const raw = (await readBody(req, 5 * 1024 * 1024)).toString();
    let data;
    try { data = JSON.parse(raw); } catch { return json(res, 400, { error: 'Invalid JSON' }); }
    if (!data || typeof data !== 'object' || !Array.isArray(data.sections)) return json(res, 400, { error: 'Content must be an object with a sections array' });
    data.updatedAt = new Date().toISOString();
    await backupContent();
    await writeAtomic(CONTENT, JSON.stringify(data, null, 2));
    return json(res, 200, { ok: true, updatedAt: data.updatedAt });
  }

  if (p === '/api/password' && m === 'POST') {
    if (process.env.ADMIN_PASSWORD) return json(res, 400, { error: 'This copy’s password comes from the ADMIN_PASSWORD setting on your host. Change it there and restart.' });
    const wait = loginBlocked(req);
    if (wait) return json(res, 429, { error: `Too many wrong passwords. Try again in ${wait} minute${wait > 1 ? 's' : ''}.` });
    const { current, next } = await readJson(req, 10000);
    // 400 (not 401) so the editor shows the message instead of signing you out
    if (!checkPassword(current || '', req)) { recordFailure(req); return json(res, 400, { error: 'Current password is wrong' }); }
    if (!next || String(next).length < 10) return json(res, 400, { error: 'New password must be at least 10 characters' });
    const salt = crypto.randomBytes(16).toString('hex');
    await writeAtomic(CONFIG, JSON.stringify({ ...loadConfig(), salt, passwordHash: hash(next, salt) }, null, 2));
    const mine = getCookie(req, COOKIE);
    for (const k of [...sessions.keys()]) if (k !== mine) sessions.delete(k); // sign out everywhere else
    return json(res, 200, { ok: true });
  }

  // The public site (no editor) as a .zip, ready to drop onto a free static host.
  if (p === '/api/export.zip' && m === 'GET') {
    const { collectStaticSite, zip } = require('./scripts/static-site');
    const { files } = collectStaticSite(PUBLIC, DATA);
    const body = zip(files);
    res.writeHead(200, {
      'Content-Type': 'application/zip', 'Content-Length': body.length, 'Cache-Control': 'no-store',
      'Content-Disposition': 'attachment; filename="my-website.zip"',
    });
    return res.end(body);
  }

  if (p === '/api/media' && m === 'GET') {
    const files = await fsp.readdir(UPLOADS);
    const list = [];
    for (const f of files) {
      if (!UPLOAD_EXT.has(path.extname(f).toLowerCase())) continue;
      const st = await fsp.stat(path.join(UPLOADS, f));
      list.push({ name: f, url: 'uploads/' + f, size: st.size, modified: st.mtimeMs });
    }
    list.sort((a, b) => b.modified - a.modified);
    return json(res, 200, list);
  }

  if (p === '/api/media' && m === 'POST') {
    const { base, ext } = slugName(url.searchParams.get('name') || 'upload');
    if (!UPLOAD_EXT.has(ext)) return json(res, 400, { error: `File type ${ext || '(none)'} not allowed` });
    const buf = await readBody(req, MAX_UPLOAD);
    if (!buf.length) return json(res, 400, { error: 'Empty file' });
    const bad = checkUpload(ext, buf);
    if (bad) return json(res, 400, { error: bad });
    let name = base + ext, i = 1;
    while (fs.existsSync(path.join(UPLOADS, name))) name = `${base}-${i++}${ext}`;
    await fsp.writeFile(path.join(UPLOADS, name), buf);
    return json(res, 200, { name, url: 'uploads/' + name, size: buf.length });
  }

  const del = p.match(/^\/api\/media\/([^/]+)$/);
  if (del && m === 'DELETE') {
    const name = path.basename(decodeURIComponent(del[1]));
    await fsp.unlink(path.join(UPLOADS, name)).catch(() => {});
    return json(res, 200, { ok: true });
  }

  if (p === '/api/backups' && m === 'GET') {
    const files = (await fsp.readdir(BACKUPS)).filter(f => f.endsWith('.json')).sort().reverse();
    return json(res, 200, files);
  }
  const bk = p.match(/^\/api\/backups\/([^/]+)$/);
  if (bk && m === 'GET') {
    const name = path.basename(decodeURIComponent(bk[1]));
    try { return send(res, 200, await fsp.readFile(path.join(BACKUPS, name)), MIME['.json']); }
    catch { return json(res, 404, { error: 'Not found' }); }
  }

  return json(res, 404, { error: 'Unknown endpoint' });
}

// ---- static ---------------------------------------------------------------
async function serveStatic(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (p === '/content.json') {
    let raw;
    try { raw = await fsp.readFile(CONTENT); } catch { return json(res, 404, { error: 'No content yet. Run: npm run seed' }); }
    // Signed in (the editor): everything. Visitors: only what is shown on the site.
    if (isAuthed(req)) return send(res, 200, raw, MIME['.json'], { 'Cache-Control': 'no-store' });
    const { publicContent } = require('./scripts/static-site');
    return send(res, 200, JSON.stringify(publicContent(JSON.parse(raw.toString('utf8').replace(/^\uFEFF/, '')))), MIME['.json'], { 'Cache-Control': 'no-store' });
  }
  // The editor is only served at its private address; /admin itself never works.
  if (p === '/admin' || p.startsWith('/admin/')) return notFound(req, res);
  if (p === ADMIN_PATH) return send(res, 301, '', 'text/plain', { Location: ADMIN_PATH + '/' });
  let editorPage = false;
  if (p.startsWith(ADMIN_PATH + '/')) { p = '/admin/' + p.slice(ADMIN_PATH.length + 1); editorPage = p === '/admin/' || p === '/admin/index.html'; }
  if (p.endsWith('/')) p += 'index.html';
  if (!editorPage && (p === '/index.html' || p === '/robots.txt' || p === '/sitemap.xml')) return sendSiteFile(req, res, p);
  let file;
  if (p.startsWith('/uploads/')) {
    file = path.join(UPLOADS, path.basename(p));
  } else {
    file = path.normalize(path.join(PUBLIC, p));
    if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Forbidden');
  }
  try {
    const st = await fsp.stat(file);
    if (st.isDirectory()) return send(res, 301, '', 'text/plain', { Location: p + '/' });
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const headers = { 'Cache-Control': 'no-cache' };
    if (editorPage) {
      headers['Cache-Control'] = 'no-store';
      headers['Set-Cookie'] = `${EDITOR_COOKIE}=${EDITOR_KEY}; HttpOnly; Path=/; SameSite=Strict${isHttps(req) ? '; Secure' : ''}`;
    }
    // Uploaded SVGs can contain script; sandbox them when opened directly.
    if (file.startsWith(UPLOADS)) headers['Content-Security-Policy'] = "default-src 'none'; img-src * data:; style-src 'unsafe-inline'; sandbox";
    else if (type.startsWith('text/html')) headers['Content-Security-Policy'] = p.startsWith('/admin/') ? CSP_EDITOR : CSP_SITE;
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'X-Content-Type-Options': 'nosniff', ...headers });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  } catch {
    notFound(req, res);
  }
}

// The site page with its real title, description and link-preview tags filled in (the same as
// "Download my website" writes), plus robots.txt and sitemap.xml. Uses the address set in
// Site & SEO, or else the address this server was reached at.
async function sendSiteFile(req, res, p) {
  const site = require('./scripts/static-site');
  let content = { profile: {}, site: {}, sections: [] };
  try { content = site.publicContent(JSON.parse((await fsp.readFile(CONTENT, 'utf8')).replace(/^\uFEFF/, ''))); } catch { /* no content yet */ }
  const host = String(req.headers.host || '').replace(/[^\w.:[\]-]/g, '');
  const base = site.siteAddress(content) || (host ? `${isHttps(req) ? 'https' : 'http'}://${host}` : '');
  if (p === '/robots.txt') return send(res, 200, site.robotsTxt(base), 'text/plain; charset=utf-8', { 'Cache-Control': 'no-cache' });
  if (p === '/sitemap.xml') return base ? send(res, 200, site.sitemapXml(base, content.updatedAt), 'application/xml; charset=utf-8', { 'Cache-Control': 'no-cache' }) : notFound(req, res);
  const html = site.renderIndexHtml(await fsp.readFile(path.join(PUBLIC, 'index.html'), 'utf8'), content, base);
  send(res, 200, req.method === 'HEAD' ? '' : html, MIME['.html'], { 'Cache-Control': 'no-cache', 'Content-Security-Policy': CSP_SITE });
}

function notFound(req, res) {
  if (!(req.headers.accept || '').includes('text/html')) return send(res, 404, 'Not found');
  send(res, 404, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found</title><style>
:root{color-scheme:light dark;--bg:#fbfaf7;--text:#1d1d1f;--muted:#6b6b70;--accent:#5b5bd6}
@media (prefers-color-scheme:dark){:root{--bg:#111317;--text:#e8eaee;--muted:#949bab;--accent:#8d8dfa}}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--text);font:16px/1.6 system-ui,-apple-system,'Segoe UI',sans-serif;text-align:center;padding:24px}
h1{font-size:72px;margin:0;letter-spacing:-.04em;line-height:1}p{color:var(--muted);margin:12px 0 28px}
a{display:inline-block;background:var(--accent);color:#fff;text-decoration:none;padding:11px 20px;border-radius:9px;font-weight:600}
</style></head><body><main><h1>404</h1><p>This page doesn’t exist or has moved.</p><a href="/">Go to the homepage</a></main></body></html>`, MIME['.html']);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  // Baseline security headers on every response.
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN'); // no framing by other sites (the editor's own preview is same-origin)
  if (url.pathname.startsWith(ADMIN_PATH) || url.pathname.startsWith('/api/')) res.setHeader('X-Robots-Tag', 'noindex');
  try {
    if (url.pathname.startsWith('/api/')) {
      if (!safeEq(getCookie(req, EDITOR_COOKIE) || '', EDITOR_KEY)) return notFound(req, res);
      return await api(req, res, url);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    await serveStatic(req, res, url);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) json(res, err.status || 500, { error: err.message || 'Server error' });
  }
});

// Open the editor in the default browser (only with --open).
function openBrowser(url) {
  if (!process.argv.includes('--open')) return;
  const { exec } = require('child_process');
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, { windowsHide: true }, () => {});
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`\n  Port ${PORT} is already in use - Axifolio is probably already running.`);
    if (ADMIN_PATH_CHOSEN) {
      console.log(`  Open http://localhost:${PORT}${ADMIN_PATH}/ in your browser, or close the other window first.\n`);
      openBrowser(`http://localhost:${PORT}${ADMIN_PATH}/`);
    } else {
      // The running copy has its own private editor address, so a new one would only show "page not found".
      console.log('  Use the window that is already open (its Open editor button), or close it and start again.\n');
    }
    process.exit(1);
  }
  throw err;
});

const listenArgs = HOST ? [PORT, HOST] : [PORT];
server.listen(...listenArgs, () => {
  openBrowser(`http://localhost:${PORT}${ADMIN_PATH}/`);
  if (process.argv.includes('--open')) console.log('\n  Keep this window open while you edit. Close it to stop Axifolio.');
  console.log(`\n  Axifolio is running`);
  console.log(`  Site:       http://localhost:${PORT}/`);
  console.log(`  Editor:     http://localhost:${PORT}${ADMIN_PATH}/`);
  console.log(`  Data dir:   ${DATA}`);
  if (usingDefaultPassword()) console.log('  Password:   admin123 - works on this computer only (change it in the editor > Settings).\n              Online, set the ADMIN_PASSWORD variable instead.\n');
});
