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

// Returns [{ name: 'css/site.css', data: Buffer }, …] plus counts of uploads included / skipped.
function collectStaticSite(publicDir, dataDir) {
  const raw = JSON.parse(fs.readFileSync(path.join(dataDir, 'content.json'), 'utf8').replace(/^\uFEFF/, ''));
  const text = JSON.stringify(publicContent(raw), null, 2);
  const content = Buffer.from(text, 'utf8');
  const files = [];
  const walk = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = rel ? rel + '/' + e.name : e.name;
      if (r === 'admin') continue; // the editor stays private
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else if (e.isFile()) files.push({ name: r, data: fs.readFileSync(path.join(dir, e.name)) });
    }
  };
  walk(publicDir, '');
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
  return { files, copied, skipped };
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

module.exports = { collectStaticSite, publicContent, zip };
