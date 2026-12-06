// Exports the public site (without the editor) to dist/ for any static host.
// The editor's Hosting guide has a "Download my website" button that does the same as a .zip.
const fs = require('fs');
const path = require('path');
const { collectStaticSite } = require('./static-site');

const ROOT = path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const DIST = path.join(ROOT, 'dist');
const DATA = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));

if (!fs.existsSync(path.join(DATA, 'content.json'))) { console.error(`No content.json in ${DATA} — run "npm run seed" or save from the editor first.`); process.exit(1); }

const { files, copied, skipped } = collectStaticSite(PUBLIC, DATA);
fs.rmSync(DIST, { recursive: true, force: true });
for (const f of files) {
  const dest = path.join(DIST, ...f.name.split('/'));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, f.data);
}
console.log(`Exported static site to dist/ (${copied} upload(s) copied, ${skipped} unused skipped).`);
console.log('Upload the dist/ folder to Netlify, Cloudflare Pages or GitHub Pages.');
