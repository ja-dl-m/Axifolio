// Generates placeholder sample content (no real people, companies or places) + placeholder images for testing.
//   npm run seed            -> writes sample files, keeps existing content.json
//   npm run seed -- --force -> also overwrites data/content.json with the sample content
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const UPLOADS = path.join(DATA, 'uploads');
const CONTENT = path.join(DATA, 'content.json');
fs.mkdirSync(UPLOADS, { recursive: true });
fs.mkdirSync(DATA, { recursive: true });

// deterministic RNG so the artwork is the same every run
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function art(name, seed, colors, { w = 1600, h = 1200, label = '' } = {}) {
  const r = rng(seed);
  const [a, b, c, d] = colors;
  let shapes = '';
  for (let i = 0; i < 7; i++) {
    const cx = Math.round(r() * w), cy = Math.round(r() * h), rad = Math.round(120 + r() * 420);
    shapes += `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${[b, c, d][i % 3]}" opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`;
  }
  let waves = '';
  for (let i = 0; i < 4; i++) {
    const y = Math.round(h * (0.35 + i * 0.16));
    waves += `<path d="M0 ${y} C ${w * 0.25} ${y - 120 + r() * 240}, ${w * 0.6} ${y - 160 + r() * 320}, ${w} ${y - 60 + r() * 120} L ${w} ${h} L 0 ${h} Z" fill="${[c, d, b, a][i]}" opacity="0.35"/>`;
  }
  const text = label ? `<text x="${w / 2}" y="${Math.round(h * 0.34)}" font-family="Georgia, serif" font-size="${Math.round(w / 9)}" font-weight="700" fill="#fff" fill-opacity="0.92" text-anchor="middle" dominant-baseline="middle">${label}</text>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
<filter id="blur"><feGaussianBlur stdDeviation="60"/></filter></defs>
<rect width="${w}" height="${h}" fill="url(#g)"/><g filter="url(#blur)">${shapes}</g>${waves}${text}</svg>`;
  fs.writeFileSync(path.join(UPLOADS, name), svg);
  return 'uploads/' + name;
}

function avatar(name, seed, initials, [bg, fg, skin]) {
  const r = rng(seed);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${fg}"/></linearGradient></defs>
<rect width="800" height="1000" fill="url(#bg)"/>
<circle cx="${560 + r() * 120}" cy="${180 + r() * 80}" r="140" fill="#fff" opacity="0.12"/>
<ellipse cx="400" cy="1040" rx="330" ry="300" fill="${fg}" opacity="0.9"/>
<rect x="340" y="560" width="120" height="140" rx="50" fill="${skin}"/>
<circle cx="400" cy="440" r="170" fill="${skin}"/>
<path d="M230 420 C 230 260, 570 240, 572 420 C 540 330, 300 320, 230 420 Z" fill="#2a2320"/>
<text x="400" y="900" font-family="Georgia, serif" font-size="90" font-weight="700" fill="#fff" fill-opacity="0.85" text-anchor="middle">${initials}</text>
</svg>`;
  fs.writeFileSync(path.join(UPLOADS, name), svg);
  return 'uploads/' + name;
}

function logo(name) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#3b5bdb"/><path d="M16 46 L28 18 L36 36 L42 26 L50 46 Z" fill="#fff"/></svg>`;
  fs.writeFileSync(path.join(UPLOADS, name), svg);
  return 'uploads/' + name;
}

// A real, minimal one-page PDF built by hand (no dependencies).
function resumePdf(name, lines) {
  const escPdf = (s) => s.replace(/[\\()]/g, (m) => '\\' + m);
  let y = 760;
  const stream = ['BT', '/F2 22 Tf', `72 ${y} Td`, `(${escPdf(lines[0])}) Tj`, 'ET']
    .concat(lines.slice(1).flatMap((l) => {
      const bold = l.startsWith('# ');
      y -= bold ? 30 : 18;
      return ['BT', `${bold ? '/F2 13' : '/F1 11'} Tf`, `72 ${y} Td`, `(${escPdf(bold ? l.slice(2) : l)}) Tj`, 'ET'];
    })).join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objs.forEach((o, i) => { offsets.push(Buffer.byteLength(pdf)); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  fs.writeFileSync(path.join(UPLOADS, name), pdf);
  return 'uploads/' + name;
}

// ---------------- generate files ----------------
const P = {
  lumen: ['#1b2a6b', '#3b5bdb', '#74c0fc', '#d0bfff'],
  north: ['#7c2d12', '#e8590c', '#ffd8a8', '#fff4e6'],
  atlas: ['#0b3d2e', '#0ca678', '#96f2d7', '#e6fcf5'],
  mono: ['#212529', '#495057', '#adb5bd', '#f1f3f5'],
};

const img = {
  avatar: avatar('sample-avatar.svg', 7, 'YN', ['#dbe4ff', '#3b5bdb', '#f1c27d']),
  about: art('sample-studio.svg', 11, P.mono, { w: 1000, h: 1250 }),
  lumen: art('sample-project-1.svg', 21, P.lumen, { label: 'Banking App' }),
  lumen2: art('sample-project-1-2.svg', 22, P.lumen),
  north: art('sample-project-2.svg', 31, P.north, { label: 'Rebrand' }),
  atlas: art('sample-project-3.svg', 41, P.atlas, { label: 'Field Guide' }),
  logo: logo('sample-logo.svg'),
  resume: resumePdf('sample-resume.pdf', [
    'Your Name - Product Designer & Front-end Developer',
    'you@example.com  |  Your City, Country  |  example.com',
    '# Experience',
    'Senior Product Designer, Company Name (2022 - Present)',
    'Product Designer, Design Studio Name (2019 - 2022)',
    'Front-end Developer, Freelance (2016 - 2019)',
    '# Education',
    'B.F.A. Interaction Design, University Name (2016)',
    '# Skills',
    'Figma, Prototyping, Design Systems, HTML/CSS, JavaScript, React, User Research',
    '',
    'This is a sample resume generated for testing.',
  ]),
};

// ---------------- sample content ----------------
const sample = {
  site: {
    title: '{name} — Product Designer & Developer',
    description: 'Portfolio of {name}, a product designer and front-end developer crafting calm, useful digital products.',
    brandText: '',
    logo: '',
    favicon: img.logo,
    footerText: '© {year} {name}. Built with Axifolio.',
    stickyNav: true,
    showResumeInNav: true,
    resumeLabel: 'Résumé',
  },
  profile: {
    name: 'Your Name',
    role: 'Product Designer & Front-end Developer',
    tagline: 'I design and build calm, useful digital products — from first sketch to shipped code.',
    avatar: img.avatar,
    location: 'Your City, Country',
    email: 'you@example.com',
    phone: '+1 (555) 000-0000',
    availability: 'Available for new projects',
    resume: img.resume,
    socials: [
      { platform: 'github', label: 'GitHub', url: 'https://github.com/your-username' },
      { platform: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/your-username' },
      { platform: 'dribbble', label: 'Dribbble', url: 'https://dribbble.com/your-username' },
      { platform: 'instagram', label: 'Instagram', url: 'https://instagram.com/your-username' },
    ],
  },
  theme: {
    style: 'classic', palette: 'paper', accent: '#3b5bdb', font: 'Inter', headingFont: 'Fraunces',
    radius: 14, width: 1120, spacing: 'normal', animations: true,
    custom: { bg: '#fdfcfb', surface: '#ffffff', text: '#1d1d1f', muted: '#6b6b70', border: '#e6e3dc' },
  },
  sections: [
    {
      id: 'intro', type: 'hero', visible: true, showInNav: false, title: 'Intro', layout: 'split',
      eyebrow: 'Hello, I’m Your Name', heading: 'Designing products people actually enjoy using.',
      text: 'Product designer & front-end developer based in Your City. I help teams turn fuzzy ideas into clear, well-crafted experiences.',
      image: '', imageShape: '', showSocials: true, showAvailability: true,
      buttons: [{ label: 'See my work', url: '#work', style: 'primary' }, { label: 'Get in touch', url: '#contact', style: 'secondary' }],
    },
    {
      id: 'work', type: 'projects', visible: true, title: 'Selected work', navLabel: 'Work', eyebrow: 'Portfolio',
      subtitle: 'A few projects I’m proud of. Click any card for the full story.', columns: '3', cardStyle: 'overlay', showFilters: true,
      items: [
        { title: 'Sample Banking App', category: 'Product Design', year: '2025', client: 'Client Name', image: img.lumen, gallery: [img.lumen2], featured: true,
          summary: 'A friendlier mobile bank for first-time savers.', tags: ['UX', 'Mobile', 'Fintech'], link: 'https://example.com', linkLabel: 'View case study',
          description: 'The client wanted to make saving feel less intimidating for people opening their first account.\n\n**My role:** lead designer, from research to final UI.\n\n- Interviewed 24 first-time savers\n- Designed a goal-based savings flow\n- Built an interactive prototype for usability testing\n\nThe new onboarding increased completed sign-ups by **31%**.' },
        { title: 'Sample Rebrand', category: 'Branding', year: '2024', client: 'Shop Name', image: img.north,
          summary: 'A warm, outdoorsy identity for a gear shop.', tags: ['Branding', 'Print'], link: '',
          description: 'A complete visual identity refresh: logo, color system, typography and in-store signage for a family-run outdoor gear shop.' },
        { title: 'Sample Field Guide App', category: 'Web App', year: '2024', image: img.atlas,
          summary: 'An offline-first plant identification guide.', tags: ['Web', 'UX'], link: 'https://example.com',
          description: 'A progressive web app that works without signal on the trail. I designed the interface and built the front end with vanilla JavaScript and IndexedDB.' },
      ],
    },
    {
      id: 'about', type: 'about', visible: true, title: 'About me', navLabel: 'About', eyebrow: 'Background',
      image: img.about, imagePosition: 'left',
      body: 'I’m a designer who codes. For the past eight years I’ve worked with startups, studios and nonprofits to design products that feel simple — even when the problem isn’t.\n\nI believe good design starts with listening. I spend time with the people who will use what I make, then prototype quickly and refine until it feels obvious.\n\nWhen I’m not working you’ll find me hiking, shooting film photos, or tinkering with a side project. Currently re-reading a favorite design book.',
      facts: [{ label: 'Based in', value: 'Your City, Country' }, { label: 'Focus', value: 'Product & UX' }, { label: 'Languages', value: 'English, Spanish' }],
    },
    {
      id: 'experience', type: 'experience', visible: true, title: 'Experience', navLabel: 'Experience',
      items: [
        { role: 'Senior Product Designer', org: 'Company Name', url: 'https://example.com', start: '2022', end: 'Present', location: 'Remote', description: 'Lead designer for the core product. Built and maintain the design system used by 4 product teams.' },
        { role: 'Product Designer', org: 'Design Studio Name', start: '2019', end: '2022', location: 'Your City, Country', description: 'Designed apps and websites for clients in health, finance and retail.' },
        { role: 'Front-end Developer', org: 'Freelance', start: '2016', end: '2019', location: '', description: 'Built marketing sites and prototypes for small businesses and agencies.' },
      ],
    },
    {
      id: 'education', type: 'education', visible: true, title: 'Education', navLabel: 'Education', layout: 'list',
      items: [
        { degree: 'B.F.A.', field: 'Interaction Design', school: 'University Name', url: 'https://example.com', start: '2012', end: '2016', location: 'Your City, Country', grade: 'Graduated with honors', description: 'Thesis on accessible interfaces for older adults. President of the student design society.' },
        { degree: 'Certificate', field: 'Front-End Web Development', school: 'Coding Bootcamp Name', start: '2016', end: '2016', location: 'Online' },
      ],
    },
    {
      id: 'skills', type: 'skills', visible: true, title: 'Skills & tools', navLabel: 'Skills', style: 'tags',
      items: [
        { name: 'User research', group: 'Design', level: 85 }, { name: 'Interaction design', group: 'Design', level: 95 }, { name: 'Prototyping', group: 'Design', level: 90 }, { name: 'Design systems', group: 'Design', level: 90 },
        { name: 'HTML & CSS', group: 'Development', level: 95 }, { name: 'JavaScript', group: 'Development', level: 80 }, { name: 'React', group: 'Development', level: 70 }, { name: 'Accessibility', group: 'Development', level: 85 },
        { name: 'Figma', group: 'Tools', level: 95 }, { name: 'Framer', group: 'Tools', level: 75 }, { name: 'Notion', group: 'Tools', level: 80 }, { name: 'Git', group: 'Tools', level: 75 },
      ],
    },
    {
      id: 'contact', type: 'contact', visible: true, title: 'Let’s work together', navLabel: 'Contact', eyebrow: 'Contact',
      body: 'Have a project in mind, or just want to say hi? My inbox is always open.', showEmail: true, showPhone: false, showSocials: true,
      buttons: [{ label: 'Download résumé', url: img.resume, style: 'secondary' }],
    },
  ],
};

const force = process.argv.includes('--force');
if (!fs.existsSync(CONTENT) || force) {
  fs.writeFileSync(CONTENT, JSON.stringify(sample, null, 2));
  console.log(`Wrote ${CONTENT} with sample content.`);
} else {
  console.log(`${CONTENT} already exists — left it alone (use --force to overwrite).`);
}
fs.writeFileSync(path.join(DATA, 'sample-content.json'), JSON.stringify(sample, null, 2));
console.log(`Generated ${Object.keys(img).length} sample files in ${UPLOADS}`);
