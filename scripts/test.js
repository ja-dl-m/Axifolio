// Checks that the site, editor, security and "Download my website" work, without touching your data:
// it starts a copy of the server with a temporary data folder, runs every check, then deletes it.
//   npm test                     test this folder
//   node scripts/test.js <dir>   test another copy of Axifolio
// Needs Node.js 18 or newer. Exits with code 1 if anything fails.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const app = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'axf-test-'));
const results = [];
const ok = (name, cond, extra = '') => results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  (' + extra + ')' : ''}`);

(async () => {
  const port = await new Promise((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
  const srv = spawn(process.execPath, [path.join(app, 'server.js')], { env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: data, ADMIN_PATH: 'test-editor', ADMIN_PASSWORD: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; srv.stdout.on('data', (d) => (log += d)); srv.stderr.on('data', (d) => (log += d));
  const base = `http://localhost:${port}`;
  let cookie = {};
  const unzip = (buf) => { const zlib = require('zlib'); const out = [];
    for (let i = 0; (i = buf.indexOf(Buffer.from([0x50, 0x4b, 3, 4]), i)) !== -1; i += 4) {
      const method = buf.readUInt16LE(i + 8), size = buf.readUInt32LE(i + 18), nl = buf.readUInt16LE(i + 26), xl = buf.readUInt16LE(i + 28);
      const name = buf.subarray(i + 30, i + 30 + nl).toString('utf8'); const body = buf.subarray(i + 30 + nl + xl, i + 30 + nl + xl + size);
      let text = ''; try { text = (method === 8 ? zlib.inflateRawSync(body) : body).toString('utf8'); } catch {}
      out.push({ name, text });
    } return out; };
  const req = async (p, opt = {}) => {
    const r = await fetch(base + p, { ...opt, redirect: 'manual', headers: { ...(opt.headers || {}), Cookie: Object.entries(cookie).map(([k, v]) => k + '=' + v).join('; ') } });
    const setCookies = r.headers.getSetCookie ? r.headers.getSetCookie() : (r.headers.get('set-cookie') || '').split(/,(?=\s*[\w-]+=)/).filter(Boolean);
    for (const c of setCookies) { const [kv] = c.split(';'); const [k, v] = kv.split('='); if (v) cookie[k] = v; else delete cookie[k]; }
    return r;
  };
  for (let i = 0; i < 40; i++) { try { await fetch(base + '/'); break; } catch { await new Promise((r) => setTimeout(r, 150)); } }
  try {
    const home = await req('/');
    ok('site loads', home.status === 200);
    ok('site has CSP header', /script-src 'self'/.test(home.headers.get('content-security-policy') || ''));
    ok('/admin is 404', (await req('/admin/')).status === 404);
    ok('API hidden before editor opened', (await req('/api/session')).status === 404);
    ok('editor loads at private address', (await req('/test-editor/')).status === 200);
    ok('API answers after editor opened', (await req('/api/session')).status === 200);
    {
      // Online (through a host's proxy): the site works, the editor and API don't exist.
      const fw = { headers: { 'X-Forwarded-For': '203.0.113.9' } };
      ok('online: site still served', (await req('/', fw)).status === 200);
      ok('online: editor not found', (await req('/test-editor/', fw)).status === 404);
      ok('online: API not found', (await req('/api/session', fw)).status === 404 && (await req('/api/login', { method: 'POST', headers: { 'X-Real-IP': '203.0.113.9', 'Content-Type': 'application/json' }, body: '{"password":"admin123"}' })).status === 404);
    }
    ok('wrong password refused', (await req('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"nope"}' })).status === 401);
    ok('sign in with default (local)', (await req('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"admin123"}' })).status === 200);
    const content = await (await req('/content.json')).json();
    content.sections[0].visible = false; content.sections[0].title = 'HIDDEN-SECTION-MARKER';
    const vis = content.sections.find((s, i) => i > 0 && s.visible !== false);
    vis.title = 'VISIBLE-SECTION-MARKER';
    const list = content.sections.find((s) => Array.isArray(s.items) && s.items.length > 1 && s.visible !== false && s !== content.sections[0]);
    if (list) { list.items[0].hidden = true; list.items[0].title = 'HIDDEN-ITEM-MARKER'; }
    ok('save content', (await req('/api/content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(content) })).status === 200);
    ok('backup created on save', (await (await req('/api/backups')).json()).length >= 1);
    const signedOut = { ...cookie }; cookie = {};
    const pub = await (await req('/content.json')).text();
    ok('visitors: hidden section stripped', !pub.includes('HIDDEN-SECTION-MARKER') && pub.includes('VISIBLE-SECTION-MARKER'));
    if (list) ok('visitors: hidden item stripped', !pub.includes('HIDDEN-ITEM-MARKER'));
    ok('visitors: cannot save (API not even visible)', (await req('/api/content', { method: 'PUT', body: '{}' })).status === 404);
    await req('/test-editor/');
    ok('visitors who find the editor still cannot save without password', (await req('/api/content', { method: 'PUT', body: '{}' })).status === 401);
    cookie = signedOut;
    const zipBuf = Buffer.from(await (await req('/api/export.zip')).arrayBuffer());
    // unpack every entry (stored or deflated) so text inside can be searched
    const zlib = require('zlib'); let zs = zipBuf.toString('latin1');
    for (let i = 0; (i = zipBuf.indexOf(Buffer.from([0x50, 0x4b, 3, 4]), i)) !== -1; i += 4) {
      const method = zipBuf.readUInt16LE(i + 8), size = zipBuf.readUInt32LE(i + 18), nl = zipBuf.readUInt16LE(i + 26), xl = zipBuf.readUInt16LE(i + 28);
      const start = i + 30 + nl + xl, body = zipBuf.subarray(start, start + size);
      try { zs += (method === 8 ? zlib.inflateRawSync(body) : body).toString('utf8'); } catch {}
    }
    ok('export zip downloads', zipBuf.length > 1000 && zs.startsWith('PK'));
    const entries = unzip(zipBuf); const names = entries.map((e) => e.name);
    ok('export has no editor/password/backup files', !names.some((n) => /^admin\/|config\.json|backups\//.test(n)));
    ok('export has 404.html and robots.txt', names.includes('404.html') && names.includes('robots.txt'));
    ok('no sitemap until the address is set', !names.includes('sitemap.xml'));
    const idx = entries.find((e) => e.name === 'index.html').text;
    ok('export index.html has real title + og tags', /<title>(?!Portfolio<)[^<]+<\/title>/.test(idx) && idx.includes('og:title') && idx.includes('og:description') && idx.includes('application/ld+json') && idx.includes('<noscript>'));
    ok('export index.html keeps hidden content out', !idx.includes('HIDDEN-SECTION-MARKER'));
    ok('export: hidden content left out, visible kept', zs.includes('VISIBLE-SECTION-MARKER') && !zs.includes('HIDDEN-SECTION-MARKER') && !zs.includes('HIDDEN-ITEM-MARKER'));
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    ok('real PNG upload accepted', (await req('/api/media?name=dot.png', { method: 'POST', body: png })).status === 200);
    ok('fake PNG (HTML) refused', (await req('/api/media?name=evil.png', { method: 'POST', body: '<html><script>alert(1)</script>' })).status === 400);
    ok('SVG with script refused', (await req('/api/media?name=x.svg', { method: 'POST', body: '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>' })).status === 400);
    ok('.exe upload refused', (await req('/api/media?name=x.exe', { method: 'POST', body: 'MZ' })).status === 400);
    ok('short password refused', (await req('/api/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"current":"admin123","next":"short"}' })).status === 400);
    ok('password change works', (await req('/api/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"current":"admin123","next":"a-much-longer-test-pass"}' })).status === 200);
    const cfg = JSON.parse(fs.readFileSync(path.join(data, 'config.json'), 'utf8'));
    ok('password stored hashed in data folder', cfg.passwordHash && !JSON.stringify(cfg).includes('a-much-longer'));
    ok('sign out', (await req('/api/logout', { method: 'POST' })).status === 200 && (await req('/api/backups')).status === 401);
    ok('old default password no longer works', (await req('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"admin123"}' })).status === 401);
    ok('everything saved inside the data folder', ['content.json', 'config.json', 'uploads', 'backups'].every((f) => fs.existsSync(path.join(data, f))));
    // ---- with the site's address set ----
    ok('sign in with new password', (await req('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"a-much-longer-test-pass"}' })).status === 200);
    const c2 = await (await req('/content.json')).json();
    c2.site.url = 'test-person.netlify.app/'; c2.site.shareImage = 'uploads/dot.png';
    c2.site.title = 'Ada <Test> & "Co"';
    ok('save with address', (await req('/api/content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c2) })).status === 200);
    const e2 = unzip(Buffer.from(await (await req('/api/export.zip')).arrayBuffer()));
    const idx2 = e2.find((e) => e.name === 'index.html').text;
    ok('sitemap.xml written with the address', (e2.find((e) => e.name === 'sitemap.xml') || {}).text?.includes('<loc>https://test-person.netlify.app/</loc>'));
    ok('robots.txt points to the sitemap', (e2.find((e) => e.name === 'robots.txt') || {}).text?.includes('Sitemap: https://test-person.netlify.app/sitemap.xml'));
    ok('og:image is a full address', idx2.includes('og:image" content="https://test-person.netlify.app/uploads/dot.png'));
    ok('demo SVG never used as preview image', !/og:image" content="[^"]*\.svg/.test(idx) && !/og:image" content="[^"]*\.svg/.test(idx2));
    ok('live 404 page uses site name', (await (await req('/nope/x', { headers: { Accept: 'text/html' } })).text()).includes('Go to Ada &lt;Test&gt;'));
    ok('title is escaped safely', idx2.includes('<title>Ada &lt;Test&gt; &amp; &quot;Co&quot;</title>'));
    cookie = {};
    const live = await (await req('/')).text();
    ok('live server page has og tags', live.includes('og:title') && live.includes('Ada &lt;Test&gt;'));
    const robots = await (await req('/robots.txt')).text();
    ok('live robots.txt never names the editor', !robots.includes('test-editor') && robots.includes('Sitemap:'));
    ok('live sitemap.xml', (await req('/sitemap.xml')).status === 200);
    const siteJs = await (await req('/js/site.js')).text();
    ok('site has the light/dark switch', siteJs.includes('mode-toggle'));
    ok('menu links and #section addresses land on their section', siteJs.includes('scrollToSection') && siteJs.includes('openFromHash()'));
    const editorJs = await (await req('/test-editor/admin.js')).text();
    ok('editor has the Get started checklist', editorJs.includes('renderStartPanel') && editorJs.includes("'altpalette'"));
    const editorHtml = await (await req('/test-editor/')).text();
    ok('editor panes can be resized', editorHtml.includes('id="resize-sb"') && editorHtml.includes('id="resize-ed"') && editorJs.includes('axf-pane-widths'));
    ok('footer credit is fixed, not part of the editable text', siteJs.includes("CREDIT = 'Built with Axifolio.'") && !String(content.site && content.site.footerText).includes('Built with'));
  } catch (e) { ok('test run', false, e.message); }
  srv.kill();
  await new Promise((r) => setTimeout(r, 300));
  fs.rmSync(data, { recursive: true, force: true });
  console.log(results.join('\n'));
  const failed = results.filter((r) => r.startsWith('FAIL')).length;
  console.log(failed ? `${failed} FAILED` : `all ${results.length} passed`);
  if (failed) { console.log(log.slice(-800)); process.exitCode = 1; }
})();
