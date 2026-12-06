// Builds the public site (without the editor) as a list of files, and packs files into a .zip.
// Used by scripts/export.js (writes dist/) and by the editor's "Download my website" button (server.js).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// The content visitors may see: hidden sections (visible: false) and hidden items (hidden: true)
// are removed completely, so they can't be read from content.json on the live site either.
function publicContent(data) {
  const strip = (v) => {
    if (Array.isArray(v)) return v.filter((x) => !(x && typeof x === 'object' && x.hidden === true)).map(strip);
    if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = strip(x); return o; }
    return v;
  };
  const out = strip(data);
  if (Array.isArray(out.sections)) out.sections = out.sections.filter((s) => s && s.visible !== false);
  return out;
}

// ---- page head for link previews and search engines ---------------------------
// The site is drawn by JavaScript, but link previews (LinkedIn, WhatsApp, Slack, Facebook, X…) and
// some search engines don't run JavaScript. So the real title, description, preview image, icon and
// a plain-text summary are written straight into index.html.

const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Markdown → plain text (for descriptions).
const plain = (s) => String(s || '')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/[*_`#>]+/g, '')
  .replace(/^\s*-\s+/gm, '')
  .replace(/\s+/g, ' ').trim();
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s);

// The site's own address from Site & SEO ("https://you.netlify.app"), without a trailing slash, or ''.
// "you.netlify.app" without https:// is accepted too.
function siteAddress(content) {
  let u = String((content && content.site && content.site.url) || '').trim();
  if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u) && /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/|$)/i.test(u)) u = 'https://' + u;
  return /^https?:\/\/[^\s/$.?#"'<>][^\s"'<>]*$/i.test(u) ? u.replace(/\/+$/, '') : '';
}

// Title, description, preview image, icon and page address, worked out the same way the site does.
function headInfo(content, base) {
  const p = content.profile || {};
  const site = content.site || {};
  const withName = (s) => String(s || '').replace(/\{name\}/g, p.name || '').trim();
  const sections = Array.isArray(content.sections) ? content.sections : [];
  const hero = sections.find((s) => s && s.type === 'hero');
  const abs = (u) => {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return ''; // no javascript:, data: …
    return base ? base + '/' + u.replace(/^\.?\/+/, '') : u.replace(/^\/+/, '');
  };
  const title = withName(site.title) || p.name || 'Portfolio';
  const description = clip(plain(withName(site.description) || p.tagline || (hero && hero.text) || (p.role ? `${p.name || ''} – ${p.role}` : '')), 300);
  return {
    title, description,
    // The first picture apps can show in a preview (they can't show SVG).
    image: [site.shareImage, p.avatar, hero && hero.image].map(abs).find((u) => u && !/\.svg(\?|#|$)/i.test(u)) || '',
    icon: abs(site.favicon),
    url: base ? base + '/' : '',
    lang: /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(site.lang || '') ? site.lang : 'en',
  };
}

// index.html with the real head filled in, plus a short text version of the page for visitors and
// tools without JavaScript. `base` is the site's address (from Site & SEO, or the server's own).
function renderIndexHtml(html, content, base = '') {
  const h = headInfo(content, base);
  const p = content.profile || {};
  const tags = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${escHtml(h.title)}">`,
    h.description ? `<meta property="og:description" content="${escHtml(h.description)}">` : '',
    h.url ? `<meta property="og:url" content="${escHtml(h.url)}">` : '',
    h.image ? `<meta property="og:image" content="${escHtml(h.image)}">` : '',
    h.image && p.name ? `<meta property="og:image:alt" content="${escHtml(p.name)}">` : '',
    `<meta name="twitter:card" content="${h.image ? 'summary_large_image' : 'summary'}">`,
    h.url ? `<link rel="canonical" href="${escHtml(h.url)}">` : '',
  ].filter(Boolean);
  // Structured data, so search engines know who the site is about. It is data, never run as a script.
  const sameAs = (Array.isArray(p.socials) ? p.socials : []).map((s) => s && s.url).filter((u) => /^https?:\/\//i.test(u || ''));
  if (p.name) {
    const person = { '@context': 'https://schema.org', '@type': 'Person', name: p.name, jobTitle: p.role || undefined, description: h.description || undefined, url: h.url || undefined, image: /^https?:/.test(h.image) ? h.image : undefined, sameAs: sameAs.length ? sameAs : undefined };
    tags.push(`<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>`);
  }

  const sections = (Array.isArray(content.sections) ? content.sections : []).filter((s) => s && s.visible !== false && s.type !== 'hero');
  const summary = [
    '<noscript><main class="noscript">',
    `<h1>${escHtml(p.name || h.title)}</h1>`,
    p.role ? `<p>${escHtml(p.role)}</p>` : '',
    h.description ? `<p>${escHtml(h.description)}</p>` : '',
    sections.length ? `<ul>${sections.map((s) => `<li>${escHtml(s.title || s.navLabel || s.type)}</li>`).join('')}</ul>` : '',
    p.email ? `<p><a href="mailto:${escHtml(p.email)}">${escHtml(p.email)}</a></p>` : '',
    sameAs.length ? `<p>${sameAs.map((u) => `<a href="${escHtml(u)}">${escHtml(u.replace(/^https?:\/\/(www\.)?/, ''))}</a>`).join(' · ')}</p>` : '',
    '<p>Turn on JavaScript to see the full site.</p>',
    '</main></noscript>',
  ].filter(Boolean).join('\n  ');

  return html
    .replace(/<html lang="[^"]*">/, () => `<html lang="${escHtml(h.lang)}">`)
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escHtml(h.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${escHtml(h.description)}">\n  ${tags.join('\n  ')}`)
    .replace(/<link rel="icon" href="[^"]*">/, () => `<link rel="icon" href="${escHtml(h.icon || 'data:,')}">`)
    .replace(/<div id="app">/, () => `${summary}\n  <div id="app">`);
}

// The page hosts show for an address that doesn't exist. Its link goes to "/" because it can be
// shown at any depth (yoursite.com/old/page).
function notFoundHtml(content) {
  const h = headInfo(content, '');
  return `<!doctype html>
<html lang="${escHtml(h.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Page not found · ${escHtml(h.title)}</title>
<style>
:root{color-scheme:light dark;--bg:#fbfaf7;--text:#1d1d1f;--muted:#5f5f66;--accent:#3b5bdb}
@media (prefers-color-scheme:dark){:root{--bg:#111317;--text:#e8eaee;--muted:#a0a6b4;--accent:#3b5bdb}}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--text);font:17px/1.6 system-ui,-apple-system,'Segoe UI',sans-serif;text-align:center;padding:24px}
h1{font-size:clamp(56px,14vw,96px);margin:0;letter-spacing:-.04em;line-height:1}
p{color:var(--muted);margin:12px 0 28px}
a{display:inline-block;background:var(--accent);color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:600}
a:focus-visible{outline:3px solid var(--text);outline-offset:3px}
</style>
</head>
<body><main><h1>404</h1><p>This page doesn’t exist or has moved.</p><a href="/">Go to ${escHtml(h.title)}</a></main></body>
</html>
`;
}

// Never lists the editor's address: robots.txt is public, and naming it would give it away.
function robotsTxt(base) {
  return `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`;
}
function sitemapXml(base, updatedAt) {
  const d = new Date(updatedAt || Date.now());
  const lastmod = isNaN(d) ? '' : `<lastmod>${d.toISOString().slice(0, 10)}</lastmod>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${escHtml(base)}/</loc>${lastmod}</url>\n</urlset>\n`;
}

// Returns [{ name: 'css/site.css', data: Buffer }, …] plus counts of uploads included / skipped.
// Besides the site's own files it writes 404.html, robots.txt and (once the site's address is set
// in Site & SEO) sitemap.xml. All three free hosts pick up 404.html by themselves.
function collectStaticSite(publicDir, dataDir) {
  const raw = JSON.parse(fs.readFileSync(path.join(dataDir, 'content.json'), 'utf8').replace(/^\uFEFF/, ''));
  const pub = publicContent(raw);
  const text = JSON.stringify(pub, null, 2);
  const content = Buffer.from(text, 'utf8');
  const base = siteAddress(pub);
  const files = [];
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = rel ? rel + '/' + e.name : e.name;
      if (r === 'admin') continue; // the editor stays private
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else if (e.isFile()) {
        let data = fs.readFileSync(path.join(dir, e.name));
        if (r === 'index.html') data = Buffer.from(renderIndexHtml(data.toString('utf8'), pub, base), 'utf8');
        files.push({ name: r, data });
      }
    }
  };
  walk(publicDir, '');
  files.push({ name: '404.html', data: Buffer.from(notFoundHtml(pub), 'utf8') });
  files.push({ name: 'robots.txt', data: Buffer.from(robotsTxt(base), 'utf8') });
  if (base) files.push({ name: 'sitemap.xml', data: Buffer.from(sitemapXml(base, raw.updatedAt), 'utf8') });
  // Only ship uploads that the content actually uses.
  let copied = 0, skipped = 0;
  const uploads = path.join(dataDir, 'uploads');
  if (fs.existsSync(uploads)) {
    for (const f of fs.readdirSync(uploads)) {
      if (!fs.statSync(path.join(uploads, f)).isFile()) continue;
      if (text.includes('uploads/' + f)) { files.push({ name: 'uploads/' + f, data: fs.readFileSync(path.join(uploads, f)) }); copied++; }
      else skipped++;
    }
  }
  files.push({ name: 'content.json', data: content });
  return { files, copied, skipped, base };
}

// ---- minimal .zip writer (deflate, no dependencies) ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function dosTime(d) {
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
    date: ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}
function zip(files) {
  const { time, date } = dosTime(new Date());
  const locals = [], centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const deflated = zlib.deflateRawSync(f.data, { level: 9 });
    const store = deflated.length >= f.data.length; // already-compressed files (images, video) are stored as-is
    const body = store ? f.data : deflated;
    const crc = crc32(f.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(store ? 0 : 8, 8); local.writeUInt16LE(time, 10); local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(body.length, 18); local.writeUInt32LE(f.data.length, 22);
    local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(store ? 0 : 8, 10); central.writeUInt16LE(time, 12); central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(body.length, 20); central.writeUInt32LE(f.data.length, 24);
    central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, name, body);
    centrals.push(central, name);
    offset += local.length + name.length + body.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

module.exports = { collectStaticSite, publicContent, renderIndexHtml, notFoundHtml, robotsTxt, sitemapXml, siteAddress, zip };
