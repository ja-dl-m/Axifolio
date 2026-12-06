/* Axifolio editor. Forms are generated from the schemas below, so adding a field
   is one line in the schema + one line in public/js/site.js to display it. */
(() => {
  'use strict';

  // ================= helpers =================
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const abs = (u) => (!u ? '' : /^(https?:|data:|blob:|\/)/i.test(u) ? u : '/' + u);
  const uid = (p = 's') => p + '-' + Math.random().toString(36).slice(2, 7);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  const isImage = (u) => /\.(png|jpe?g|gif|webp|avif|svg|ico)(\?|$)/i.test(u || '') || /^data:image\//.test(u || '');
  function el(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) n.append(k.nodeType ? k : document.createTextNode(k));
    return n;
  }
  // Small stroke icons (24px grid), drawn with currentColor.
  const ICONS = {
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.2 3.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m2 2 20 20"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5V6"/><path d="M5.5 6l1 13.2A2 2 0 0 0 8.5 21h7a2 2 0 0 0 2-1.8L18.5 6"/><path d="M10 11v6M14 11v6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8"/><path d="m17 6 3 3"/><path d="m14.5 8.5 2 2"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    folder: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2.5h7.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/>',
    pencil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    ungroup: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    out: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="m9 17-5-5 5-5"/><path d="M4 12h12"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  };
  const svgIcon = (name, size = 16) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
    s.classList.add('i'); s.innerHTML = ICONS[name] || '';
    return s;
  };

  function toast(msg, type = '') {
    const t = el('div', { class: 'toast ' + type }, msg);
    $('#toasts').append(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3000);
  }
  const SIGNED_OUT = 'You were signed out after 30 minutes without activity. Sign in again: your unsaved changes are still here.';
  async function api(path, opts = {}) {
    const r = await fetch(path, { credentials: 'same-origin', ...opts });
    const ct = r.headers.get('content-type') || '';
    const data = ct.includes('json') ? await r.json() : await r.text();
    if (r.status === 401 && path !== '/api/login') { showLogin(SIGNED_OUT); throw new Error('Please sign in again'); }
    if (!r.ok) throw new Error((data && data.error) || r.statusText);
    return data;
  }

  // ================= schemas =================
  const AXI = window.AXF_ICONS || { icons: {}, platforms: {} };
  const PLATFORMS = AXI.platforms;
  // Any Google Fonts family works: add its exact name here (and to FONT_AXES in js/site.js if it needs special weights).
  const FONTS = ['Inter', 'Roboto', 'DM Sans', 'Space Grotesk', 'Fraunces', 'Lora'];
  const LINK_HINT = 'A section link (#contact), a web address (https://…), mailto:you@…, or an uploaded file (uploads/…)';

  const buttonsField = (label = 'Buttons') => ({
    key: 'buttons', label, type: 'list', itemTitle: (i) => i.label || 'Button',
    newItem: () => ({ label: 'New button', url: '#contact', style: 'primary' }),
    item: [
      { key: 'label', label: 'Label', type: 'text' },
      { key: 'url', label: 'Link', type: 'text', hint: LINK_HINT },
      { key: 'style', label: 'Style', type: 'select', options: [['primary', 'Filled'], ['secondary', 'Outline'], ['link', 'Text link']] },
    ],
  });
  const columnsField = (def = 3) => ({ key: 'columns', label: 'Columns', type: 'select', options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], default: String(def) });

  const PROFILE_FIELDS = [
    { type: 'row', fields: [{ key: 'name', label: 'Full name', type: 'text' }, { key: 'role', label: 'Role / title', type: 'text' }] },
    { key: 'tagline', label: 'Tagline', type: 'markdown', rows: 2, hint: 'Shown in the hero when it has no text of its own.' },
    { key: 'avatar', label: 'Profile photo', type: 'image' },
    { type: 'row', fields: [{ key: 'email', label: 'Email', type: 'email' }, { key: 'phone', label: 'Phone', type: 'text' }] },
    { type: 'row', fields: [{ key: 'location', label: 'Location', type: 'text' }, { key: 'availability', label: 'Availability badge', type: 'text', hint: 'Empty = hidden' }] },
    { key: 'resume', label: 'Résumé / CV file', type: 'file', accept: '.pdf,application/pdf' },
    {
      key: 'socials', label: 'Social & contact links', type: 'list', itemTitle: (i) => i.label || PLATFORMS[i.platform]?.name || i.platform || 'Link',
      itemIcon: (i) => (AXI.icons[i.icon] ? i.icon : PLATFORMS[i.platform]?.icon || (AXI.icons[i.platform] ? i.platform : 'website')),
      hint: 'Shown as icons in the hero, contact section and footer. Drag to reorder.',
      newItem: () => ({ platform: 'linkedin', url: PLATFORMS.linkedin?.url || 'https://' }),
      item: [
        { type: 'row', fields: [
          { key: 'platform', label: 'Network', type: 'picker', source: 'platforms', rerender: true },
          { key: 'icon', label: 'Icon', type: 'picker', source: 'icons', hint: 'Automatic uses the network’s own icon.' },
        ] },
        { key: 'url', label: 'Address', type: 'text', placeholder: (i) => PLATFORMS[i.platform]?.hint || PLATFORMS[i.platform]?.url || 'https://…' },
        { key: 'label', label: 'Name for screen readers & tooltip', type: 'text', placeholder: (i) => PLATFORMS[i.platform]?.name || 'Link', hint: 'Empty = the network’s name.' },
      ],
    },
  ];

  const SITE_FIELDS = [
    { key: 'title', label: 'Browser tab title', type: 'text', hint: 'Also used by search engines. {name} is replaced by your name.' },
    { key: 'description', label: 'Meta description', type: 'textarea', rows: 2, hint: 'One or two sentences shown in search results and link previews. {name} works here too.' },
    { key: 'shareImage', label: 'Link preview image', type: 'image', hint: 'Shown when someone shares your link on LinkedIn, WhatsApp, Slack and others. Use a JPG or PNG, best at 1200 × 630. Empty = your profile photo.' },
    { key: 'url', label: 'Your site’s web address', type: 'text', placeholder: 'https://your-name.netlify.app', hint: 'Add it once your site is online, then download and upload your site once more. Then every app shows your preview picture, and search engines get a map of your site (sitemap).' },
    { type: 'row', fields: [{ key: 'brandText', label: 'Menu brand text', type: 'text', hint: 'Defaults to your name' }, { key: 'resumeLabel', label: 'Résumé button label', type: 'text' }] },
    { type: 'row', fields: [{ key: 'logo', label: 'Logo (replaces brand text)', type: 'image' }, { key: 'favicon', label: 'Favicon', type: 'image' }] },
    { key: 'footerText', label: 'Footer text', type: 'text', placeholder: '© {year} {name}.', hint: 'Use {year} and {name} as placeholders. Markdown links work. “Built with Axifolio.” is always added after it.' },
    { type: 'row', fields: [{ key: 'stickyNav', label: 'Sticky top menu', type: 'toggle', default: true }, { key: 'showResumeInNav', label: 'Résumé button in menu', type: 'toggle', default: true }] },
    { key: 'lang', label: 'Site language code', type: 'text', placeholder: 'en', hint: 'Helps screen readers pronounce your text correctly, e.g. en, en-GB, es, fr, de, ja.' },
  ];

  // Design styles: each sets html[data-style] (see public/css/themes.css) and applies a matching preset.
  // Presets also set the style's typography character (weights, letter spacing, casing) — never sizes,
  // so a maker's readability choices (text size, line height) survive a style change.
  const TYPE_BASE = { headingWeight: 600, headingTracking: -0.02, headingCase: 'none', labelCase: 'uppercase', labelTracking: 0.14, labelSize: 74, buttonCase: 'none', buttonTracking: 0, buttonWeight: 600 };
  const STYLES = {
    classic:   { name: 'Classic', desc: 'Balanced and friendly. The all-round default.', preset: { ...TYPE_BASE, palette: 'paper', accent: '#3b5bdb', font: 'Inter', headingFont: 'Fraunces', radius: 14, headingWeight: 600 }, thumb: { bg: '#fbfaf7', card: '#ffffff', text: '#1d1d1f', accent: '#3b5bdb', r: 6, serif: true } },
    swiss:     { name: 'Swiss Minimal', desc: 'Whitespace, strict grid, bold sans type, numbered sections.', preset: { ...TYPE_BASE, palette: 'white', accent: '#e5322d', font: 'Inter', headingFont: 'Inter', radius: 0, headingWeight: 700, headingTracking: -0.035, labelTracking: 0.1, buttonCase: 'uppercase', buttonTracking: 0.07 }, thumb: { bg: '#ffffff', card: '#f5f5f5', text: '#0a0a0a', accent: '#e5322d', r: 0 } },
  };

  const THEME_FIELDS = [
    { key: 'style', label: 'Design style', type: 'styles', hint: 'Picking a style also applies its recommended palette, accent color, fonts and corners. You can fine-tune all of them below and under Text & fonts.' },
    { key: 'palette', label: 'Color palette', type: 'palette', rerender: true },
    { key: 'accent', label: 'Accent color', type: 'color', swatches: ['#3b5bdb', '#e8590c', '#0ca678', '#d6336c', '#7048e8', '#1098ad', '#f59f00', '#111111'] },
    { type: 'contrast', label: 'Readability check' },
    {
      key: 'custom', label: 'Custom palette', type: 'group', showIf: (o) => o.palette === 'custom',
      fields: [
        { type: 'row', fields: [{ key: 'bg', label: 'Background', type: 'color' }, { key: 'surface', label: 'Cards / panels', type: 'color' }] },
        { type: 'row', fields: [{ key: 'text', label: 'Text', type: 'color' }, { key: 'muted', label: 'Secondary text', type: 'color' }] },
        { key: 'border', label: 'Borders', type: 'color' },
      ],
    },
    { key: 'darkSwitch', label: 'Light / dark switch for visitors', type: 'toggle', rerender: true, hint: 'Adds a sun / moon button to the top menu. Visitors start in their device’s light or dark setting, and the site remembers what they pick.' },
    { key: 'altPalette', label: 'Palette for the other mode', type: 'altpalette', showIf: (o) => !!o.darkSwitch },
    { key: 'radius', label: 'Corner roundness', type: 'range', min: 0, max: 28, unit: 'px', default: 14 },
    { key: 'width', label: 'Content width', type: 'range', min: 880, max: 1440, step: 20, unit: 'px', default: 1120 },
    { type: 'row', fields: [{ key: 'spacing', label: 'Section spacing', type: 'segmented', options: [['compact', 'Compact'], ['normal', 'Normal'], ['airy', 'Airy']], default: 'normal' }, { key: 'animations', label: 'Scroll animations', type: 'toggle', default: true, hint: 'Always off for visitors who ask their device for reduced motion.' }] },
  ];
  const PALETTES = {
    ...Object.fromEntries(Object.entries(window.AXF_PALETTES || {}).map(([k, p]) => [k, [p.name, p.bg, p.text]])),
    custom: ['Custom', 'conic-gradient(#f66,#fd6,#6f9,#6cf,#c6f,#f66)', '#000'],
  };

  // ---- typography ----
  const WEIGHTS = [['300', 'Light'], ['400', 'Regular'], ['500', 'Medium'], ['600', 'Semibold'], ['700', 'Bold'], ['800', 'Extra bold']];
  const TYPE_FIELDS = [
    // More typography keys (letter spacing, label/menu/button styling…) are supported by js/site.js:
    // see TYPE_KEYS below and applyTheme() there. Add fields here to expose them in the editor.
    { type: 'group', label: 'Headings', desc: 'Page title, section titles and card titles.', fields: [
      { type: 'row', fields: [{ key: 'headingFont', label: 'Font', type: 'font' }, { key: 'headingWeight', label: 'Weight', type: 'select', options: WEIGHTS, default: '600', hint: 'Some fonts only come in one weight.' }] },
      { key: 'headingScale', label: 'Size', type: 'range', min: 70, max: 150, step: 5, unit: '%', default: 100, optional: true },
    ] },
    { type: 'group', label: 'Body text', desc: 'Paragraphs, descriptions and lists.', fields: [
      { key: 'font', label: 'Font', type: 'font' },
      { key: 'baseSize', label: 'Size', type: 'range', min: 14, max: 22, step: 0.5, unit: 'px', default: 17, optional: true, hint: '16–18px suits most sites. Visitors who enlarge text in their browser still get bigger text.' },
      { key: 'lineHeight', label: 'Line height', type: 'range', min: 1.3, max: 2.1, step: 0.05, unit: '×', default: 1.65, optional: true, hint: 'At least 1.5× is easiest to read.' },
    ] },
  ];
  const TYPE_KEYS = ['headingWeight', 'headingScale', 'headingTracking', 'headingLineHeight', 'headingCase', 'baseSize', 'lineHeight', 'paraSpacing', 'textWidth', 'labelCase', 'labelSize', 'labelTracking', 'navSize', 'navCase', 'navTracking', 'buttonWeight', 'buttonCase', 'buttonTracking'];

  // ---- per-section tabs ----
  const SETTINGS_FIELDS = [
    { type: 'row', fields: [{ key: 'navLabel', label: 'Menu label', type: 'text', hint: 'Empty = use title' }, { key: 'id', label: 'Anchor ID', type: 'slug', hint: 'For links like #about' }] },
    { key: 'background', label: 'Background', type: 'segmented', options: [['', 'Default'], ['alt', 'Subtle panel'], ['accent', 'Accent color']] },
    { key: 'width', label: 'Section width', type: 'segmented', options: [['narrow', 'Narrow'], ['', 'Normal'], ['wide', 'Wide']] },
    { key: 'showInNav', label: 'Show in top menu', type: 'toggle', default: true },
  ];

  const ALT_HINT = 'Describe the picture for people using screen readers. Leave empty if it is purely decorative.';
  const TITLE_FIELDS = [
    { type: 'row', fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'eyebrow', label: 'Small label above title', type: 'text' }] },
    { key: 'subtitle', label: 'Intro text', type: 'markdown', rows: 2 },
  ];

  const SECTION_TYPES = {
    hero: {
      label: 'Hero / intro', icon: '★', desc: 'Big headline at the top with photo and buttons.',
      fields: [
        { key: 'layout', label: 'Layout', type: 'select', options: [['split', 'Text + image side by side'], ['centered', 'Centered with round photo'], ['minimal', 'Big text, no image']] },
        { key: 'eyebrow', label: 'Small label above headline', type: 'text' },
        { key: 'heading', label: 'Headline', type: 'text', hint: 'Empty = your name from Profile' },
        { key: 'text', label: 'Text', type: 'markdown', rows: 3, hint: 'Empty = your tagline from Profile' },
        { key: 'image', label: 'Image', type: 'image', hint: 'Empty = your profile photo' },
        { key: 'imageAlt', label: 'Image description (alt text)', type: 'text', hint: ALT_HINT + ' With your profile photo it defaults to “Photo of <your name>”.' },
        { type: 'row', fields: [{ key: 'imageShape', label: 'Image shape', type: 'select', options: [['', 'Rounded rectangle'], ['circle', 'Circle']] }, { key: 'showSocials', label: 'Show social icons', type: 'toggle', default: true }] },
        { key: 'showAvailability', label: 'Show availability badge', type: 'toggle', default: true },
        buttonsField(),
      ],
      defaults: () => ({ title: 'Intro', layout: 'split', heading: '', text: '', buttons: [{ label: 'See my work', url: '#work', style: 'primary' }], showInNav: false }),
    },
    about: {
      label: 'About', icon: '☺', desc: 'A bio with an optional photo and quick facts.',
      fields: [...TITLE_FIELDS, { key: 'body', label: 'Body', type: 'markdown', rows: 8 },
        { type: 'row', fields: [{ key: 'image', label: 'Image', type: 'image' }, { key: 'imagePosition', label: 'Image position', type: 'segmented', options: [['left', 'Left'], ['right', 'Right']], default: 'left' }] },
        { key: 'imageAlt', label: 'Image description (alt text)', type: 'text', hint: ALT_HINT },
        { key: 'facts', label: 'Quick facts', type: 'list', itemTitle: (i) => `${i.label || ''}: ${i.value || ''}`, newItem: () => ({ label: 'Label', value: 'Value' }),
          item: [{ type: 'row', fields: [{ key: 'label', label: 'Label', type: 'text' }, { key: 'value', label: 'Value', type: 'text' }] }] }],
      defaults: () => ({ title: 'About me', body: 'Write a few paragraphs about yourself.', facts: [] }),
    },
    projects: {
      label: 'Projects / work', icon: '▤', desc: 'Grid of project cards that open into a detail view.',
      fields: [...TITLE_FIELDS,
        { type: 'row', fields: [columnsField(3), { key: 'cardStyle', label: 'Card style', type: 'select', options: [['overlay', 'Text over image'], ['card', 'Card'], ['minimal', 'Minimal']] }] },
        { key: 'showFilters', label: 'Show tag filters', type: 'toggle', default: true },
        { key: 'items', label: 'Projects', type: 'list', itemTitle: (i) => i.title || 'Untitled project', itemThumb: (i) => i.image,
          newItem: () => ({ title: 'New project', category: '', year: String(new Date().getFullYear()), summary: '', description: '', image: '', gallery: [], tags: [], link: '' }),
          item: [
            { key: 'title', label: 'Title', type: 'text' },
            { type: 'row', fields: [{ key: 'category', label: 'Category', type: 'text' }, { key: 'year', label: 'Year', type: 'text' }, { key: 'client', label: 'Client', type: 'text' }] },
            { key: 'image', label: 'Cover image', type: 'image' },
            { key: 'imageAlt', label: 'Cover image description (alt text)', type: 'text', hint: ALT_HINT },
            { key: 'summary', label: 'Short summary (on the card)', type: 'text' },
            { key: 'description', label: 'Full description (in the detail view)', type: 'markdown', rows: 6 },
            { key: 'tags', label: 'Tags', type: 'tags', hint: 'Comma separated. Used for filters.' },
            { type: 'row', fields: [{ key: 'link', label: 'Project link', type: 'text' }, { key: 'linkLabel', label: 'Link label', type: 'text' }] },
            { key: 'gallery', label: 'More images (detail view)', type: 'images' },
            { key: 'featured', label: 'Featured (double width)', type: 'toggle' },
          ] }],
      defaults: () => ({ title: 'Selected work', columns: '3', cardStyle: 'overlay', items: [] }),
    },
    experience: {
      label: 'Experience / timeline', icon: '☰', desc: 'Jobs, education or any dated list.',
      fields: [...TITLE_FIELDS, { key: 'items', label: 'Entries', type: 'list', itemTitle: (i) => [i.role, i.org].filter(Boolean).join(' · ') || 'Entry',
        newItem: () => ({ role: 'Role', org: 'Company', start: '2024', end: 'Present', location: '', description: '' }),
        item: [
          { type: 'row', fields: [{ key: 'role', label: 'Role / title', type: 'text' }, { key: 'org', label: 'Organization', type: 'text' }] },
          { type: 'row', fields: [{ key: 'start', label: 'Start', type: 'text' }, { key: 'end', label: 'End', type: 'text' }, { key: 'location', label: 'Location', type: 'text' }] },
          { key: 'url', label: 'Organization link', type: 'text' },
          { key: 'description', label: 'Description', type: 'markdown', rows: 3 },
        ] }],
      defaults: () => ({ title: 'Experience', items: [] }),
    },
    skills: {
      label: 'Skills', icon: '✦', desc: 'Skills as grouped tags or progress bars.',
      fields: [...TITLE_FIELDS, { key: 'style', label: 'Display', type: 'select', options: [['tags', 'Grouped tags'], ['bars', 'Progress bars']], rerender: true },
        { key: 'items', label: 'Skills', type: 'list', compact: true, itemTitle: (i) => `${i.name || 'Skill'}${i.group ? ' — ' + i.group : ''}`, newItem: () => ({ name: 'New skill', group: '', level: 70 }),
          item: [{ type: 'row', fields: [{ key: 'name', label: 'Skill', type: 'text' }, { key: 'group', label: 'Group', type: 'text' }] }, { key: 'level', label: 'Level', type: 'range', min: 0, max: 100, unit: '%' }] }],
      defaults: () => ({ title: 'Skills', style: 'tags', items: [] }),
    },
    education: {
      label: 'Education', icon: '🎓', desc: 'Degrees, diplomas, bootcamps and other studies, with dates and highlights.',
      fields: [...TITLE_FIELDS,
        { type: 'row', fields: [
          { key: 'layout', label: 'Layout', type: 'segmented', options: [['list', 'List'], ['cards', 'Cards']], default: 'list', rerender: true },
          { key: 'columns', label: 'Columns', type: 'select', options: [['1', '1'], ['2', '2'], ['3', '3']], default: '2', showIf: (s) => s.layout === 'cards' },
        ] },
        { key: 'showLogos', label: 'Show school logos / initials', type: 'toggle', default: true },
        { key: 'items', label: 'Schools', type: 'list', itemTitle: (i) => [i.degree, i.school].filter(Boolean).join(' — ') || 'Entry', itemThumb: (i) => i.logo,
          newItem: () => ({ degree: 'Degree', field: '', school: 'School or university', start: '', end: String(new Date().getFullYear()) }),
          item: [
            { type: 'row', fields: [
              { key: 'degree', label: 'Degree / qualification', type: 'text', placeholder: 'B.A., M.Sc., Diploma…' },
              { key: 'field', label: 'Field of study', type: 'text', placeholder: 'e.g. Graphic Design' },
            ] },
            { key: 'school', label: 'School', type: 'text' },
            { type: 'row', fields: [{ key: 'start', label: 'Start', type: 'text', placeholder: '2018' }, { key: 'end', label: 'End', type: 'text', placeholder: '2022 or Present' }] },
            { type: 'row', fields: [{ key: 'location', label: 'Location', type: 'text' }, { key: 'grade', label: 'Grade / honors', type: 'text', placeholder: 'e.g. First-class honors, GPA 3.8' }] },
            { key: 'description', label: 'Details', type: 'markdown', rows: 3, hint: 'Thesis, activities, awards, relevant courses…' },
            { key: 'url', label: 'School website', type: 'text', placeholder: 'https://…' },
            { key: 'logo', label: 'School logo', type: 'image', hint: 'Empty = the school’s initials.' },
          ] }],
      defaults: () => ({ title: 'Education', layout: 'list', items: [
        { degree: 'Degree', field: 'Field of study', school: 'School or university', start: '2018', end: '2022' },
      ] }),
    },
    text: {
      label: 'Text block', icon: '¶', desc: 'Free-form text with optional buttons. Use it for anything.',
      fields: [...TITLE_FIELDS, { key: 'body', label: 'Body', type: 'markdown', rows: 8 }, buttonsField()],
      defaults: () => ({ title: 'New section', body: 'Write anything here.', buttons: [] }),
    },
    contact: {
      label: 'Contact', icon: '✉', desc: 'Call to action with your email and socials.',
      fields: [...TITLE_FIELDS, { key: 'body', label: 'Body', type: 'markdown', rows: 3 },
        { type: 'row', fields: [{ key: 'showEmail', label: 'Show email', type: 'toggle', default: true }, { key: 'showPhone', label: 'Show phone', type: 'toggle' }, { key: 'showSocials', label: 'Show socials', type: 'toggle', default: true }] },
        buttonsField()],
      defaults: () => ({ title: "Let's work together", body: 'Have a project in mind? Get in touch.', buttons: [] }),
    },
  };

  // ================= state =================
  let content = null;
  let savedJson = '';
  let current = { kind: 'profile' };
  let history = [], hIdx = -1, histTimer = null;
  let previewReady = false, previewQueued = false;
  const openItems = new WeakSet();
  const collapsedGroups = new Set();
  let sectionTab = 'content';

  function changed({ history: rec = true } = {}) {
    updateStatus();
    paintStartBadge();
    queuePreview();
    if (current.kind === 'theme') paintContrast();
    if (rec) { clearTimeout(histTimer); histTimer = setTimeout(pushHistory, 350); }
  }
  function pushHistory() {
    const snap = JSON.stringify(content);
    if (history[hIdx] === snap) return;
    history = history.slice(0, hIdx + 1); history.push(snap);
    if (history.length > 100) history.shift();
    hIdx = history.length - 1; updateUndo();
  }
  function restore(i) {
    hIdx = i; content = JSON.parse(history[i]);
    if (current.kind === 'section' && !content.sections.some((s) => s.id === current.id)) current = { kind: 'profile' };
    renderAll(); changed({ history: false }); updateUndo();
  }
  const undo = () => { clearTimeout(histTimer); pushHistory(); if (hIdx > 0) restore(hIdx - 1); };
  const redo = () => { if (hIdx < history.length - 1) restore(hIdx + 1); };
  function updateUndo() { $('#undo-btn').disabled = hIdx <= 0; $('#redo-btn').disabled = hIdx >= history.length - 1; }
  const isDirty = () => JSON.stringify(content) !== savedJson;
  function updateStatus() {
    const d = isDirty();
    $('#status').textContent = d ? 'Unsaved changes' : 'All changes saved';
    $('#status').classList.toggle('dirty', d);
    $('#save-btn').disabled = !d;
    document.title = (d ? '● ' : '') + 'Axifolio';
  }

  // ================= preview =================
  const iframe = () => $('#preview-iframe');
  function queuePreview() {
    if (previewQueued) return; previewQueued = true;
    requestAnimationFrame(() => { previewQueued = false; if (previewReady) iframe().contentWindow.postMessage({ type: 'axf-preview', content: clone(content) }, location.origin); });
  }
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin) return;
    if (e.data?.type === 'axf-ready') { previewReady = true; queuePreview(); }
  });
  // The preview may finish loading before this script runs; ask it to announce itself again.
  const pingPreview = () => { if (!previewReady) iframe()?.contentWindow?.postMessage({ type: 'axf-ping' }, location.origin); };
  iframe()?.addEventListener('load', pingPreview);
  pingPreview();
  const scrollPreviewTo = (id) => previewReady && iframe().contentWindow.postMessage({ type: 'axf-scroll-to', id }, location.origin);

  // ---- "you are editing this" highlight in the preview ----
  // Each field carries data-edit-key (e.g. "title", "items.2.summary", "profile.name"); the site marks
  // matching elements with data-edit and draws an outline + label around the best match, scrolling to it.
  let hlTimer = null, lastHl = '';
  function sendHighlight(node, { flash = false } = {}) {
    if (!previewReady) return;
    const w = node?.closest?.('[data-edit-key]');
    let msg = { type: 'axf-highlight', key: null };
    if (w && $('#editor').contains(w)) {
      const key = w.dataset.editKey;
      const scoped = /^(profile|site)\./.test(key);
      if (scoped || current.kind === 'section') {
        const input = node.matches?.('input, textarea, select') ? node : null;
        const empty = !!input && !['range', 'checkbox', 'color', 'radio'].includes(input.type) && !String(input.value).trim();
        const label = w.dataset.editLabel || w.querySelector('.label, .switch-label')?.textContent || '';
        msg = { type: 'axf-highlight', key, section: scoped ? null : current.id, label, empty, flash };
      }
    }
    const sig = JSON.stringify(msg);
    if (sig === lastHl && !flash) return;
    lastHl = sig;
    iframe().contentWindow.postMessage(msg, location.origin);
  }
  function highlightSection(id) {
    if (!previewReady) return;
    lastHl = '';
    iframe().contentWindow.postMessage({ type: 'axf-highlight', key: null, section: id, flash: true }, location.origin);
  }
  document.addEventListener('focusin', (e) => { if ($('#editor')?.contains(e.target)) { clearTimeout(hlTimer); sendHighlight(e.target); } });
  document.addEventListener('input', (e) => { if ($('#editor')?.contains(e.target)) sendHighlight(e.target); });
  document.addEventListener('pointerdown', (e) => { if ($('#editor')?.contains(e.target)) { clearTimeout(hlTimer); sendHighlight(e.target); } });
  document.addEventListener('focusout', (e) => {
    if (!$('#editor')?.contains(e.target)) return;
    clearTimeout(hlTimer);
    hlTimer = setTimeout(() => { if (!$('#editor').contains(document.activeElement)) sendHighlight(null); }, 1500);
  });

  // ================= media =================
  // Photos are made web-sized before they are uploaded: at most 2400 px on the long side, saved again
  // as JPEG (or PNG/WebP when they have see-through parts). That keeps the site fast on phones, and
  // removes hidden photo data such as the GPS location where a phone photo was taken.
  // GIFs (animation), SVGs and AVIFs are uploaded as they are.
  const SHRINK_MAX = 2400;
  async function shrinkImage(file) {
    const type = (file.type || '').toLowerCase();
    if (!/^image\/(jpeg|png|webp)$/.test(type) || typeof createImageBitmap !== 'function') return file;
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return file; }
    const scale = Math.min(1, SHRINK_MAX / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bmp, 0, 0, w, h); bmp.close?.();
    let outType = 'image/jpeg';
    if (type !== 'image/jpeg') {
      const px = ctx.getImageData(0, 0, w, h).data;
      for (let i = 3; i < px.length; i += 4) if (px[i] < 255) { outType = type; break; }
    }
    if (outType === 'image/png' && scale === 1) return file; // a see-through PNG that's already small enough
    const blob = await new Promise((r) => canvas.toBlob(r, outType, 0.85));
    if (!blob) return file;
    // A JPEG is always saved again (that removes its location data); others only when it helps.
    if (type !== 'image/jpeg' && blob.size >= file.size) return file;
    const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[outType];
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + ext, { type: outType });
  }
  async function uploadFile(file) {
    const before = file.size;
    file = await shrinkImage(file);
    const res = await api('/api/media?name=' + encodeURIComponent(file.name), { method: 'POST', body: file, headers: { 'Content-Type': file.type || 'application/octet-stream' } });
    toast(file.size < before * 0.9 ? `Uploaded ${res.name}, made web-sized: ${fmtSize(before)} → ${fmtSize(file.size)}` : `Uploaded ${res.name}`, 'ok');
    return res.url;
  }
  async function uploadMany(files) {
    const urls = [];
    for (const f of files) { try { urls.push(await uploadFile(f)); } catch (e) { toast(`${f.name}: ${e.message}`, 'err'); } }
    return urls;
  }
  function pickFiles(accept = 'image/*', multiple = false) {
    return new Promise((resolve) => {
      const inp = el('input', { type: 'file', accept, multiple });
      inp.addEventListener('change', () => resolve([...inp.files]));
      inp.click();
    });
  }
  async function openMediaPicker({ accept = 'image', multiple = false } = {}) {
    return new Promise(async (resolve) => {
      const chosen = new Set();
      const body = el('div', { class: 'picker' });
      const grid = el('div', { class: 'media-grid' });
      const footer = el('div', { class: 'dialog-foot' });
      const done = el('button', { class: 'btn primary', onclick: () => { closeDialog(); resolve([...chosen]); } }, 'Use selected');
      async function load() {
        const files = (await api('/api/media')).filter((f) => accept === 'any' || (accept === 'image' ? isImage(f.url) : true));
        grid.replaceChildren(...(files.length ? files.map((f) => {
          const card = el('button', { class: 'media-card', title: f.name, onclick: () => {
            if (!multiple) { closeDialog(); resolve([f.url]); return; }
            chosen.has(f.url) ? chosen.delete(f.url) : chosen.add(f.url); card.classList.toggle('sel'); done.textContent = `Use selected (${chosen.size})`;
          } }, mediaThumb(f.url), el('span', { class: 'media-name' }, f.name));
          return card;
        }) : [el('p', { class: 'muted' }, 'No files yet — upload some.')]));
      }
      const up = el('button', { class: 'btn', onclick: async () => {
        const files = await pickFiles(accept === 'image' ? 'image/*' : '*/*', true);
        if (files.length) { await uploadMany(files); load(); }
      } }, '⇪ Upload new');
      footer.append(up, multiple ? done : '');
      body.append(grid, footer);
      openDialog('Choose from media library', body, () => resolve([]));
      load();
    });
  }
  function mediaThumb(url) {
    if (isImage(url)) return el('img', { src: abs(url), alt: '', loading: 'lazy' });
    const ext = (url.split('.').pop() || '').toUpperCase().slice(0, 4);
    return el('div', { class: 'file-ico' }, ext || 'FILE');
  }
  function dropTarget(node, onFiles) {
    node.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); node.classList.add('drop'); } });
    node.addEventListener('dragleave', () => node.classList.remove('drop'));
    node.addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); node.classList.remove('drop'); onFiles([...e.dataTransfer.files]); });
  }

  // ================= form builder =================
  let fid = 0;
  const pathOf = (ctx, key) => (ctx.path ? ctx.path + '.' : '') + key;
  function renderFields(fields, obj, ctx = {}) {
    const frag = document.createDocumentFragment();
    for (const f of fields) {
      if (f.showIf && !f.showIf(obj)) continue;
      frag.append(renderField(f, obj, ctx));
    }
    return frag;
  }

  function renderField(f, obj, ctx) {
    if (f.type === 'row') return el('div', { class: 'row' }, renderFields(f.fields, obj, ctx));
    if (f.type === 'group') {
      const target = f.key ? (obj[f.key] ||= {}) : obj;
      if (f.key) ctx = { ...ctx, path: pathOf(ctx, f.key) };
      const collapsed = f.collapsible && collapsedGroups.has(f.label);
      const g = el('fieldset', { class: 'group' + (collapsed ? ' collapsed' : '') });
      const legend = el('legend', {}, f.collapsible ? el('button', { type: 'button', class: 'group-toggle', onclick: () => {
        g.classList.toggle('collapsed'); g.classList.contains('collapsed') ? collapsedGroups.add(f.label) : collapsedGroups.delete(f.label);
      } }, f.label) : f.label);
      g.append(legend, el('div', { class: 'group-body' }, f.desc ? el('p', { class: 'group-desc muted small' }, f.desc) : '', renderFields(f.fields, target, ctx)));
      return g;
    }
    if (f.type === 'contrast') return contrastCheck();

    const id = 'f' + ++fid;
    const wrap = el('div', { class: 'field t-' + f.type, 'data-edit-key': f.key ? pathOf(ctx, f.key) : null });
    const value = obj[f.key] ?? f.default ?? (f.type === 'toggle' ? false : '');
    const set = (v) => {
      obj[f.key] = v; changed();
      if (f.rerender) renderPanel();
      ctx.onChange?.();
    };
    const label = el('label', { class: 'label', for: id }, f.label || '');
    const hint = f.hint ? el('p', { class: 'hint' }, f.hint) : '';

    switch (f.type) {
      case 'text': case 'email': case 'number': {
        wrap.append(label, el('input', { id, type: f.type, value, placeholder: typeof f.placeholder === 'function' ? f.placeholder(obj) : f.placeholder, oninput: (e) => set(f.type === 'number' ? Number(e.target.value) : e.target.value) }), hint);
        break;
      }
      case 'slug': {
        wrap.append(label, el('input', { id, type: 'text', value, onchange: (e) => {
          const v = e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || uid();
          if (content.sections.some((s) => s !== obj && s.id === v)) { toast('Another section already uses that ID', 'err'); e.target.value = obj.id; return; }
          if (current.kind === 'section' && current.id === obj.id) current.id = v;
          e.target.value = v; set(v); renderSidebar();
        } }), hint);
        break;
      }
      case 'textarea': case 'markdown': {
        const ta = el('textarea', { id, rows: f.rows || 4, oninput: (e) => set(e.target.value) });
        ta.value = value;
        wrap.append(label, ta, f.type === 'markdown' ? el('p', { class: 'hint' }, (f.hint ? f.hint + ' ' : '') + 'Supports **bold**, *italic*, [link](https://…), "- " lists and blank lines for paragraphs.') : hint);
        break;
      }
      case 'select': {
        const opts = f.options.map((o) => (Array.isArray(o) ? o : [o, o]));
        const sel = el('select', { id, onchange: (e) => set(e.target.value) }, opts.map(([v, l]) => el('option', { value: v, selected: String(value) === String(v) }, l)));
        wrap.append(label, sel, hint);
        break;
      }
      case 'toggle': {
        wrap.classList.add('inline');
        wrap.append(el('label', { class: 'switch' }, el('input', { id, type: 'checkbox', checked: !!value, onchange: (e) => set(e.target.checked) }), el('span', { class: 'track' }), el('span', { class: 'switch-label' }, f.label)), hint);
        break;
      }
      case 'range': {
        // optional ranges: unset = "use the default", shown as such, with a Reset link to go back to it
        const fmt = (v) => fmtNum(v) + (f.unit || '');
        const out = el('span', { class: 'range-val' });
        const reset = f.optional ? el('button', { type: 'button', class: 'reset-link', onclick: () => {
          delete obj[f.key]; input.value = f.default; paint(); changed(); ctx.onChange?.();
        } }, 'Reset') : '';
        const paint = () => {
          const isSet = obj[f.key] !== undefined && obj[f.key] !== '';
          out.textContent = fmt(input.value) + (f.optional && !isSet ? ' · default' : '');
          if (reset) reset.hidden = !isSet;
        };
        const input = el('input', { id, type: 'range', min: f.min, max: f.max, step: f.step || 1, value, oninput: (e) => { set(Number(e.target.value)); paint(); } });
        wrap.append(el('div', { class: 'label-row' }, label, el('span', { class: 'range-meta' }, reset, out)), input, hint);
        paint();
        break;
      }
      case 'font': {
        const fallback = f.inherit ? '' : ((f.key === 'headingFont' && obj.font) || 'Inter');
        const fv = obj[f.key] || fallback;
        const opts = [...(f.inherit ? [['', 'Same as site']] : []), ...FONTS.map((x) => [x, x])];
        if (fv && !FONTS.includes(fv)) opts.push([fv, fv]);
        const sample = el('div', { class: 'font-sample', 'aria-hidden': 'true' }, 'Aa Bb Cc 123');
        const paintSample = (v) => { sample.style.fontFamily = v ? `'${v}', system-ui, sans-serif` : ''; sample.hidden = !v; };
        const sel = el('select', { id, onchange: (e) => { set(e.target.value || undefined); if (!e.target.value) delete obj[f.key]; paintSample(e.target.value); } },
          opts.map(([v, l]) => el('option', { value: v, selected: fv === v, style: v ? `font-family:'${v}'` : '' }, l)));
        loadAdminFonts();
        paintSample(fv);
        wrap.append(label, sel, sample, hint);
        break;
      }
      case 'segmented': {
        const opts = f.options.map((o) => (Array.isArray(o) ? o : [o, o]));
        const group = el('div', { class: 'seg-ctrl', role: 'radiogroup', 'aria-labelledby': id });
        const paint = () => [...group.children].forEach((b) => { const on = b.dataset.v === String(obj[f.key] ?? f.default ?? ''); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
        opts.forEach(([v, l]) => group.append(el('button', { type: 'button', role: 'radio', 'data-v': v, onclick: () => {
          if (v === '' && f.default === undefined) { delete obj[f.key]; changed(); f.rerender && renderPanel(); ctx.onChange?.(); } else set(v);
          paint();
        } }, l)));
        paint();
        wrap.append(el('span', { class: 'label', id }, f.label), group, hint);
        break;
      }
      case 'color': {
        const txt = el('input', { type: 'text', value: value || '', class: 'color-text', oninput: (e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { pick.value = e.target.value; set(e.target.value); } } });
        const pick = el('input', { id, type: 'color', value: /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000', oninput: (e) => { txt.value = e.target.value; set(e.target.value); } });
        const sw = f.swatches ? el('div', { class: 'swatches' }, f.swatches.map((c) => el('button', { type: 'button', class: 'swatch', style: `background:${c}`, title: c, onclick: () => { pick.value = c; txt.value = c; set(c); } }))) : null;
        wrap.append(label, el('div', { class: 'color-row' }, pick, txt, sw), hint);
        break;
      }
      case 'altpalette': {
        // Only palettes of the opposite brightness: light sites get a dark one, dark sites a light one.
        const all = window.AXF_PALETTES || {};
        const lumOf = (h) => { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join(''); const n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0); };
        const dark = (p) => lumOf(p && p.bg) < 0.2;
        const main = obj.palette === 'custom' ? { ...all.paper, ...(obj.custom || {}) } : (all[obj.palette] || all.paper);
        const opts = Object.entries(all).filter(([, p]) => dark(p) !== dark(main));
        const cur = opts.some(([k]) => k === value) ? value : (dark(main) ? 'paper' : 'ink');
        wrap.append(label, el('div', { class: 'palettes' }, opts.map(([k, p]) => el('button', {
          type: 'button', class: 'palette' + (cur === k ? ' on' : ''), 'aria-pressed': String(cur === k), onclick: () => { set(k); renderPanel(); },
        }, el('span', { class: 'pal-chip', style: `background:${p.bg};color:${p.text}` }, 'Aa'), p.name))),
        el('p', { class: 'hint' }, `Used when a visitor switches to ${dark(main) ? 'light' : 'dark'} mode. Your accent color stays the same, so check it reads well on both: click the sun / moon button in the preview.`));
        break;
      }
      case 'palette': {
        wrap.append(label, el('div', { class: 'palettes' }, Object.entries(PALETTES).map(([k, [name, bg, fg]]) => el('button', {
          type: 'button', class: 'palette' + (value === k ? ' on' : ''), onclick: () => set(k),
        }, el('span', { class: 'pal-chip', style: `background:${bg};color:${fg}` }, 'Aa'), name))));
        break;
      }
      case 'styles': {
        const cur = value || 'classic';
        wrap.append(label, hint, el('div', { class: 'styles' }, Object.entries(STYLES).map(([k, s]) => {
          const t = s.thumb;
          const thumb = el('span', { class: `st-thumb st-${k}`, style: `--bg:${t.bg};--card:${t.card};--ink:${t.text};--acc:${t.accent};--r:${t.r}px`, 'aria-hidden': 'true' },
            el('span', { class: 'st-head', style: t.serif ? 'font-family:Georgia,serif' : '' }, 'Aa'),
            el('span', { class: 'st-line' }), el('span', { class: 'st-btn' }),
            el('span', { class: 'st-cards' }, el('span'), el('span'), el('span')));
          return el('button', {
            type: 'button', class: 'style-card' + (cur === k ? ' on' : ''), title: s.desc,
            onclick: () => {
              if (cur === k) return;
              Object.assign(content.theme, { style: k, ...s.preset });
              changed(); renderPanel();
              toast(`${s.name} style applied`, 'ok');
            },
          }, thumb, el('strong', {}, s.name), el('span', { class: 'muted small' }, s.desc));
        })));
        return wrap;
      }
      case 'picker': {
        wrap.append(label, pickerControl(f, obj, id, (v) => {
          if (f.source === 'platforms') {
            const prev = PLATFORMS[obj.platform], next = PLATFORMS[v] || {};
            if (obj.label && obj.label === prev?.name) delete obj.label;
            if (!obj.url || obj.url === prev?.url || obj.url === 'https://') obj.url = next.url || 'https://';
          }
          v ? set(v) : (delete obj[f.key], changed(), ctx.onChange?.(), f.rerender && renderPanel());
        }), hint);
        break;
      }
      case 'tags': {
        wrap.append(label, el('input', { id, type: 'text', value: (Array.isArray(value) ? value : []).join(', '), oninput: (e) => set(e.target.value.split(',').map((s) => s.trim()).filter(Boolean)) }), hint);
        break;
      }
      case 'image': case 'file': {
        wrap.append(label, mediaField(f, value, set), hint);
        break;
      }
      case 'images': {
        wrap.append(label, imagesField(Array.isArray(value) ? value : (obj[f.key] = []), () => changed()), hint);
        break;
      }
      case 'list': {
        wrap.append(el('div', { class: 'label-row' }, el('span', { class: 'label' }, f.label)), listField(f, obj[f.key] ||= [], pathOf(ctx, f.key)), hint);
        break;
      }
      default: wrap.append(label, el('em', {}, `Unknown field type ${f.type}`));
    }
    return wrap;
  }

  const fmtNum = (v) => String(Math.round(Number(v) * 1000) / 1000);
  let adminFontsLoaded = false;
  function loadAdminFonts() {
    // Lets the font dropdowns and samples show each font for real (regular weight only — light request).
    if (adminFontsLoaded) return; adminFontsLoaded = true;
    const fams = FONTS.map((f) => 'family=' + f.replace(/ /g, '+')).join('&');
    document.head.append(el('link', { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?${fams}&display=swap` }));
  }

  // ---- readability (WCAG contrast) check for the current theme colors ----
  function hexRgb(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join(''); const n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function lum(h) { const [r, g, b] = hexRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  function themeColors() {
    const t = content.theme || {};
    const base = (window.AXF_PALETTES || {}).paper || {};
    const pal = t.palette === 'custom' ? { ...base, ...(t.custom || {}) } : ((window.AXF_PALETTES || {})[t.palette] || base);
    const accent = t.accent || '#3b5bdb';
    const L = lum(accent);
    return { ...pal, accent, accentInk: (L + 0.05) / (0.0056 + 0.05) >= 1.05 / (L + 0.05) ? '#111111' : '#ffffff' }; // same rule as the site
  }
  function contrastCheck() {
    const box = el('div', { class: 'field contrast', id: 'contrast-check' });
    paintContrast(box);
    return box;
  }
  function paintContrast(box = $('#contrast-check')) {
    if (!box) return;
    const c = themeColors();
    const rows = [
      ['Main text', c.text, c.bg, 4.5],
      ['Secondary text', c.muted, c.bg, 4.5],
      ['Text on cards', c.muted, c.surface, 4.5],
      ['Links & accent text', c.accent, c.bg, 3],
      ['Button text', c.accentInk, c.accent, 4.5],
    ];
    let bad = 0;
    const list = el('ul', { class: 'contrast-list' }, rows.map(([name, fg, bg, min]) => {
      const r = ratio(fg, bg); const ok = r >= min; if (!ok) bad++;
      return el('li', { class: ok ? 'ok' : 'warn' },
        el('span', { class: 'cc-sample', style: `color:${fg};background:${bg}` }, 'Aa'),
        el('span', { class: 'cc-name' }, name),
        el('span', { class: 'cc-val' }, `${r.toFixed(1)}:1 ${ok ? '✓' : '⚠'}`));
    }));
    box.replaceChildren(
      el('div', { class: 'label-row' }, el('span', { class: 'label' }, 'Readability check'), el('span', { class: 'cc-sum ' + (bad ? 'warn' : 'ok') }, bad ? `${bad} to improve` : 'All easy to read')),
      list,
      el('p', { class: 'hint' }, bad ? 'Some colors are hard to read for people with low vision or on bright screens. Try a darker or lighter accent, or another palette. (Target: 4.5:1 for text, 3:1 for large accents.)' : 'Your colors meet the WCAG AA contrast guidelines, so text is readable for nearly everyone.'));
  }

  // ---- icon / network dropdown (searchable, grouped, keyboard friendly) ----
  function linkIcon(key, size = 18) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
    s.setAttribute('fill', 'currentColor'); s.setAttribute('aria-hidden', 'true'); s.classList.add('i');
    s.innerHTML = (AXI.icons[key] || AXI.icons.website || { svg: '' }).svg;
    return s;
  }
  function pickerOptions(f, obj) {
    if (f.source === 'platforms') return Object.entries(PLATFORMS).map(([k, p]) => ({ value: k, label: p.name, group: p.group, icon: p.icon }));
    const auto = PLATFORMS[obj.platform]?.icon || (AXI.icons[obj.platform] ? obj.platform : 'website');
    const keys = Object.keys(AXI.icons), firstBrand = keys.indexOf('linkedin'); // icons.js lists general icons first, then brands
    const brand = (k) => firstBrand >= 0 && keys.indexOf(k) >= firstBrand;
    return [{ value: '', label: 'Automatic', group: '', icon: auto, note: AXI.icons[auto]?.name },
      ...Object.entries(AXI.icons).map(([k, i]) => ({ value: k, label: i.name, group: brand(k) ? 'Brands' : 'General', icon: k }))];
  }
  let openPicker = null;
  function pickerControl(f, obj, id, onPick) {
    const opts = pickerOptions(f, obj);
    const cur = opts.find((o) => o.value === (obj[f.key] || '')) || opts.find((o) => o.value === obj[f.key]) ||
      (f.source === 'platforms' ? { value: obj.platform || '', label: obj.platform || 'Choose…', icon: AXI.icons[obj.platform] ? obj.platform : 'link' } : opts[0]);
    const btn = el('button', { type: 'button', id, class: 'picker-btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false' },
      el('span', { class: 'picker-ico' }, linkIcon(cur.icon)), el('span', { class: 'picker-label' }, cur.label, cur.note ? el('span', { class: 'muted' }, ` · ${cur.note}`) : ''), el('span', { class: 'picker-chev', 'aria-hidden': 'true' }, '▾'));
    const box = el('div', { class: 'picker' }, btn);
    let pop = null, active = 0, shown = [];
    const close = (focus = true) => { if (!pop) return; pop.remove(); pop = null; openPicker = null; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside, true); if (focus) btn.focus(); };
    const outside = (e) => { if (!box.contains(e.target)) close(false); };
    const choose = (o) => { close(); onPick(o.value); };
    function open() {
      if (openPicker) openPicker(false);
      const search = el('input', { type: 'search', class: 'picker-search', placeholder: f.source === 'platforms' ? 'Search networks…' : 'Search icons…', 'aria-label': 'Search', autocomplete: 'off' });
      const list = el('ul', { class: 'picker-list', role: 'listbox', 'aria-label': f.label, id: id + '-list' });
      const paint = () => {
        const q = search.value.trim().toLowerCase();
        shown = opts.filter((o) => !q || o.label.toLowerCase().includes(q) || o.value.includes(q) || (o.group || '').toLowerCase().includes(q));
        active = Math.max(0, Math.min(active, shown.length - 1));
        list.replaceChildren();
        let g = null;
        shown.forEach((o, i) => {
          if (o.group !== g) { g = o.group; if (g) list.append(el('li', { class: 'picker-group', role: 'presentation' }, g)); }
          const li = el('li', { role: 'option', id: `${id}-o${i}`, class: 'picker-opt' + (i === active ? ' active' : '') + (o.value === (obj[f.key] || '') ? ' sel' : ''), 'aria-selected': String(o.value === (obj[f.key] || '')),
            onpointerdown: (e) => { e.preventDefault(); choose(o); }, onpointermove: () => { if (active !== i) { active = i; mark(); } } },
            el('span', { class: 'picker-ico' }, linkIcon(o.icon)), el('span', {}, o.label, o.note ? el('span', { class: 'muted' }, ` · ${o.note}`) : ''));
          list.append(li);
        });
        if (!shown.length) list.append(el('li', { class: 'picker-empty muted', role: 'presentation' }, 'No matches'));
        mark();
      };
      const mark = () => {
        list.querySelectorAll('.picker-opt').forEach((n) => n.classList.toggle('active', n.id === `${id}-o${active}`));
        const a = list.querySelector('.picker-opt.active');
        search.setAttribute('aria-activedescendant', a ? a.id : '');
        a?.scrollIntoView({ block: 'nearest' });
      };
      search.addEventListener('input', () => { active = 0; paint(); });
      search.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, shown.length - 1); mark(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); mark(); }
        else if (e.key === 'Enter') { e.preventDefault(); if (shown[active]) choose(shown[active]); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
        else if (e.key === 'Tab') close(false);
      });
      search.setAttribute('role', 'combobox'); search.setAttribute('aria-controls', list.id); search.setAttribute('aria-expanded', 'true');
      active = Math.max(0, opts.findIndex((o) => o.value === (obj[f.key] || '')));
      pop = el('div', { class: 'picker-pop' }, search, list);
      box.append(pop); paint();
      btn.setAttribute('aria-expanded', 'true');
      document.addEventListener('pointerdown', outside, true);
      openPicker = close;
      search.focus();
    }
    btn.addEventListener('click', () => (pop ? close() : open()));
    btn.addEventListener('keydown', (e) => { if ((e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') && !pop) { e.preventDefault(); open(); } });
    return box;
  }

  function mediaField(f, value, set) {
    const isImg = f.type === 'image';
    const box = el('div', { class: 'media-field' });
    const thumb = el('div', { class: 'mf-thumb' });
    const input = el('input', { type: 'text', value, placeholder: isImg ? 'uploads/photo.jpg or https://…' : 'uploads/file.pdf or https://…', oninput: (e) => { set(e.target.value); paint(); } });
    function paint() {
      const v = input.value;
      thumb.replaceChildren(v ? (isImg || isImage(v) ? el('img', { src: abs(v), alt: '', onerror: (e) => e.target.replaceWith(el('span', { class: 'muted small' }, 'Not found')) }) : mediaThumb(v)) : el('span', { class: 'muted small' }, isImg ? 'No image' : 'No file'));
    }
    const apply = (url) => { input.value = url; set(url); paint(); };
    const actions = el('div', { class: 'mf-actions' },
      el('button', { type: 'button', class: 'mini-btn', onclick: async () => { const [file] = await pickFiles(f.accept || 'image/*'); if (file) apply(await uploadFile(file).catch((e) => (toast(e.message, 'err'), input.value))); } }, '⇪ Upload'),
      el('button', { type: 'button', class: 'mini-btn', onclick: async () => { const [u] = await openMediaPicker({ accept: isImg ? 'image' : 'any' }); if (u) apply(u); } }, '▦ Library'),
      el('button', { type: 'button', class: 'mini-btn danger', onclick: () => apply('') }, 'Remove'));
    box.append(thumb, el('div', { class: 'mf-ctrl' }, input, actions));
    dropTarget(box, async (files) => { const u = await uploadFile(files[0]).catch((e) => toast(e.message, 'err')); if (u) apply(u); });
    paint();
    return box;
  }

  function imagesField(arr, onChange) {
    const box = el('div', { class: 'images-field' });
    function paint() {
      box.replaceChildren(
        ...arr.map((u, i) => el('div', { class: 'img-tile' }, el('img', { src: abs(u), alt: '' }),
          el('div', { class: 'tile-actions' },
            i > 0 ? el('button', { type: 'button', title: 'Move left', onclick: () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; onChange(); paint(); } }, '‹') : '',
            el('button', { type: 'button', title: 'Remove', onclick: () => { arr.splice(i, 1); onChange(); paint(); } }, '×')))),
        el('div', { class: 'img-add' },
          el('button', { type: 'button', class: 'mini-btn', onclick: async () => { const urls = await uploadMany(await pickFiles('image/*', true)); arr.push(...urls); onChange(); paint(); } }, '⇪ Upload'),
          el('button', { type: 'button', class: 'mini-btn', onclick: async () => { arr.push(...(await openMediaPicker({ multiple: true }))); onChange(); paint(); } }, '▦ Library')));
    }
    dropTarget(box, async (files) => { arr.push(...(await uploadMany(files))); onChange(); paint(); });
    paint();
    return box;
  }

  function listField(f, arr, path = f.key) {
    const box = el('div', { class: 'list' + (f.compact ? ' compact' : '') });
    let dragFrom = null;
    function paint() {
      box.replaceChildren();
      arr.forEach((item, i) => {
        const open = openItems.has(item);
        const titleEl = el('span', { class: 'li-title' }, f.itemTitle ? f.itemTitle(item) : `Item ${i + 1}`);
        const thumbUrl = f.itemThumb?.(item);
        const thumbEl = f.itemThumb ? el('span', { class: 'li-thumb' }, thumbUrl ? el('img', { src: abs(thumbUrl), alt: '' }) : '') : f.itemIcon ? el('span', { class: 'li-thumb li-icon' }, linkIcon(f.itemIcon(item), 16)) : null;
        const head = el('div', { class: 'li-head', draggable: 'true' },
          el('span', { class: 'drag', title: 'Drag to reorder' }, '⋮⋮'),
          thumbEl,
          el('button', { type: 'button', class: 'li-open', onclick: () => { open ? openItems.delete(item) : openItems.add(item); paint(); } }, titleEl, el('span', { class: 'chev' }, open ? '▴' : '▾')),
          el('div', { class: 'li-actions' },
            el('button', { type: 'button', title: item.hidden ? 'Hidden — click to show' : 'Visible — click to hide', class: item.hidden ? 'off' : '', onclick: () => { item.hidden = !item.hidden; changed(); paint(); } }, item.hidden ? '◌' : '◉'),
            el('button', { type: 'button', title: 'Move up', disabled: i === 0, onclick: () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; changed(); paint(); } }, '↑'),
            el('button', { type: 'button', title: 'Move down', disabled: i === arr.length - 1, onclick: () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; changed(); paint(); } }, '↓'),
            el('button', { type: 'button', title: 'Duplicate', onclick: () => { const c = clone(item); arr.splice(i + 1, 0, c); openItems.add(c); changed(); paint(); } }, '⧉'),
            el('button', { type: 'button', title: 'Delete', class: 'danger', onclick: () => { if (confirm(`Delete “${f.itemTitle ? f.itemTitle(item) : 'item'}”?`)) { arr.splice(i, 1); changed(); paint(); } } }, '🗑')));
        head.addEventListener('dragstart', (e) => { dragFrom = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); });
        const li = el('div', { class: 'li' + (open ? ' open' : '') + (item.hidden ? ' is-hidden' : ''), 'data-edit-key': `${path}.${i}`, 'data-edit-label': f.itemTitle ? f.itemTitle(item) : `Item ${i + 1}` }, head);
        li.addEventListener('dragover', (e) => { if (dragFrom !== null) { e.preventDefault(); li.classList.add('drag-over'); } });
        li.addEventListener('dragleave', () => li.classList.remove('drag-over'));
        li.addEventListener('drop', (e) => {
          if (dragFrom === null) return; e.preventDefault(); e.stopPropagation();
          const [m] = arr.splice(dragFrom, 1); arr.splice(i, 0, m); dragFrom = null; changed(); paint();
        });
        head.addEventListener('dragend', () => { dragFrom = null; });
        if (open) {
          const body = el('div', { class: 'li-body' }, renderFields(f.item, item, { path: `${path}.${i}`, onChange: () => {
            titleEl.textContent = f.itemTitle ? f.itemTitle(item) : `Item ${i + 1}`;
            if (thumbEl && f.itemThumb) { const u = f.itemThumb(item); thumbEl.replaceChildren(u ? el('img', { src: abs(u), alt: '' }) : ''); }
            if (thumbEl && f.itemIcon) thumbEl.replaceChildren(linkIcon(f.itemIcon(item), 16));
          } }));
          li.append(body);
        }
        box.append(li);
      });
      const add = el('button', { type: 'button', class: 'btn add-btn', onclick: () => { const n = f.newItem ? f.newItem() : {}; arr.push(n); openItems.add(n); changed(); paint(); } }, '+ Add ' + (f.label || 'item').toLowerCase().replace(/s$/, ''));
      const foot = el('div', { class: 'list-foot' }, add);
      if (f.bulkImages) {
        foot.append(el('button', { type: 'button', class: 'btn', onclick: async () => {
          const urls = await uploadMany(await pickFiles('image/*', true));
          urls.forEach((u) => arr.push({ ...(f.newItem ? f.newItem() : {}), image: u })); changed(); paint();
        } }, '⇪ Upload several'));
        dropTarget(foot, async (files) => { (await uploadMany(files)).forEach((u) => arr.push({ ...(f.newItem ? f.newItem() : {}), image: u })); changed(); paint(); });
      }
      if (!arr.length) box.append(el('p', { class: 'muted small empty' }, 'Nothing here yet.'));
      box.append(foot);
    }
    paint();
    return box;
  }

  // ================= sidebar =================
  function renderSidebar() {
    $$('.sb-item').forEach((b) => b.classList.toggle('on', b.dataset.kind === current.kind));
    const ul = $('#sb-sections');
    ul.replaceChildren();
    const secs = content.sections;
    let dragged = null;
    secs.forEach((s) => {
      const t = SECTION_TYPES[s.type] || { icon: '?', label: s.type };
      const name = s.title || s.navLabel || t.label;
      const hidden = s.visible === false;
      const li = el('li', { class: 'sb-sec' + (current.kind === 'section' && current.id === s.id ? ' on' : '') + (hidden ? ' is-hidden' : ''), draggable: 'true' },
        el('button', { class: 'sb-sec-main', onclick: () => select({ kind: 'section', id: s.id }) },
          el('span', { class: 'ico' }, t.icon), el('span', { class: 'sb-sec-name' }, name)),
        el('span', { class: 'sb-sec-actions' },
          el('button', { class: 'sb-act', title: hidden ? 'Hidden on site — click to show' : 'Visible — click to hide', 'aria-label': (hidden ? 'Show ' : 'Hide ') + name, onclick: () => { s.visible = hidden; changed(); renderSidebar(); if (current.id === s.id) renderPanel(); } }, svgIcon(hidden ? 'eyeOff' : 'eye')),
          el('button', { class: 'sb-act danger', title: 'Delete section', 'aria-label': 'Delete ' + name, onclick: () => deleteSection(s) }, svgIcon('trash'))));
      // Drag a section onto another one to move it there.
      li.addEventListener('dragstart', (e) => { dragged = s; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.id); });
      li.addEventListener('dragover', (e) => { if (dragged && dragged !== s) { e.preventDefault(); li.classList.add('drag-over'); } });
      li.addEventListener('dragleave', () => li.classList.remove('drag-over'));
      li.addEventListener('drop', (e) => {
        e.preventDefault(); li.classList.remove('drag-over');
        if (!dragged || dragged === s) return;
        const from = secs.indexOf(dragged);
        secs.splice(from, 1);
        secs.splice(secs.indexOf(s) + (from <= secs.indexOf(s) ? 1 : 0), 0, dragged);
        dragged = null; changed(); renderSidebar(); if (current.kind === 'section') renderPanel();
      });
      ul.append(li);
    });
  }

  function select(c) {
    current = c;
    renderSidebar(); renderPanel();
    $('#shell').classList.remove('menu-open');
    if (c.kind === 'section') highlightSection(c.id); else sendHighlight(null);
    $('#editor').scrollTop = 0;
  }

  // ================= panels =================
  function panel(title, sub, ...kids) {
    return [el('div', { class: 'panel-head' }, el('div', {}, el('h1', {}, title), sub ? el('p', { class: 'muted' }, sub) : '')), ...kids];
  }

  function renderPanel() {
    const ed = $('#editor');
    const y = ed.scrollTop;
    ed.replaceChildren();
    const k = current.kind;
    if (k === 'profile') ed.append(...panel('Profile', 'Your name, photo and contact details — used across the whole site.', el('div', { class: 'form' }, renderFields(PROFILE_FIELDS, content.profile ||= {}, { path: 'profile' }))));
    else if (k === 'site') ed.append(...panel('Site & SEO', 'Tab title, search description, logo, favicon and footer.', el('div', { class: 'form' }, renderFields(SITE_FIELDS, content.site ||= {}, { path: 'site' }))));
    else if (k === 'theme') ed.append(...panel('Theme & style', 'Design style, colors and layout feel. Changes show instantly in the preview.', el('div', { class: 'form' }, renderFields(THEME_FIELDS, content.theme ||= {}))));
    else if (k === 'type') ed.append(...panel('Text & fonts', 'Fonts, sizes and spacing for all text on the site.',
      el('div', { class: 'panel-actions' }, el('button', { class: 'mini-btn', onclick: () => {
        const t = content.theme ||= {};
        const preset = STYLES[t.style || 'classic']?.preset || {};
        TYPE_KEYS.forEach((key) => { if (key in preset) t[key] = preset[key]; else delete t[key]; });
        changed(); renderPanel(); toast('Text settings reset to the style’s defaults', 'ok');
      } }, '↺ Reset to style defaults')),
      el('div', { class: 'form' }, renderFields(TYPE_FIELDS, content.theme ||= {}))));
    else if (k === 'section') renderSectionPanel(ed);
    else if (k === 'media') renderMediaPanel(ed);
    else if (k === 'data') renderDataPanel(ed);
    else if (k === 'settings') renderSettingsPanel(ed);
    else if (k === 'hosting') renderHostingPanel(ed);
    else if (k === 'start') renderStartPanel(ed);
    ed.scrollTop = y;
  }

  function renderSectionPanel(ed) {
    const i = content.sections.findIndex((s) => s.id === current.id);
    const s = content.sections[i];
    if (!s) { select({ kind: 'profile' }); return; }
    const t = SECTION_TYPES[s.type];
    const visible = s.visible !== false;
    const actions = el('div', { class: 'panel-actions' },
      ...[[-1, '↑ Move up'], [1, '↓ Move down']].map(([dir, text]) => {
        const n = content.sections[i + dir];
        return el('button', { class: 'mini-btn', disabled: !n, onclick: () => { content.sections[i] = n; content.sections[i + dir] = s; changed(); renderSidebar(); renderPanel(); } }, text);
      }),
      el('button', { class: 'mini-btn', onclick: () => { s.visible = !visible; changed(); renderSidebar(); renderPanel(); } }, visible ? '◌ Hide' : '◉ Show'),
      el('button', { class: 'mini-btn', onclick: () => { const c = clone(s); c.id = uniqueId(s.type); c.title = (s.title || '') + ' (copy)'; content.sections.splice(i + 1, 0, c); changed(); select({ kind: 'section', id: c.id }); } }, '⧉ Duplicate'),
      el('button', { class: 'mini-btn danger', onclick: () => deleteSection(s) }, svgIcon('trash'), 'Delete'));
    if (!t) { ed.append(...panel(s.title || s.type, '', actions, el('p', {}, `Unknown section type “${s.type}”.`))); return; }

    const tabs = [['content', 'Content'], ['settings', 'Settings']];
    if (!tabs.some(([k]) => k === sectionTab)) sectionTab = 'content';
    const tabBar = el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Section editor' }, tabs.map(([k, l]) => el('button', {
      type: 'button', role: 'tab', id: 'tab-' + k, class: 'tab' + (sectionTab === k ? ' on' : ''), 'aria-selected': String(sectionTab === k), 'aria-controls': 'tab-panel',
      tabindex: sectionTab === k ? '0' : '-1',
      onclick: () => { sectionTab = k; renderPanel(); $('#tab-' + k)?.focus(); },
      onkeydown: (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const idx = tabs.findIndex(([x]) => x === sectionTab);
        sectionTab = tabs[(idx + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length][0];
        renderPanel(); $('#tab-' + sectionTab)?.focus();
      },
    }, l)));

    const form = el('div', { class: 'form', id: 'tab-panel', role: 'tabpanel', 'aria-labelledby': 'tab-' + sectionTab });
    form.append(renderFields(sectionTab === 'content' ? t.fields : SETTINGS_FIELDS, s));

    ed.append(...panel(s.title || t.label || s.type, `${t.label || s.type} section${visible ? '' : ' · hidden on site'}`, actions, tabBar, form));
  }

  function deleteSection(s) {
    const label = s.title || SECTION_TYPES[s.type]?.label || s.type;
    if (!confirm(`Delete the “${label}” section?\n\nYou can bring it back with Undo (Ctrl+Z) until you leave the editor.`)) return;
    const i = content.sections.indexOf(s);
    if (i < 0) return;
    content.sections.splice(i, 1);
    changed();
    if (current.kind === 'section' && current.id === s.id) select({ kind: 'profile' }); else renderSidebar();
    toast(`Deleted “${label}” — press Undo to restore`, 'ok');
  }

  function uniqueId(base) {
    let id = base, n = 2;
    while (content.sections.some((s) => s.id === id)) id = `${base}-${n++}`;
    return id;
  }

  function openAddSection() {
    const grid = el('div', { class: 'type-grid' }, Object.entries(SECTION_TYPES).map(([type, t]) => el('button', {
      class: 'type-card', onclick: () => {
        const s = { id: uniqueId(type), type, visible: true, ...t.defaults() };
        const at = current.kind === 'section' ? content.sections.findIndex((x) => x.id === current.id) + 1 : content.sections.length;
        content.sections.splice(at, 0, s);
        closeDialog(); changed(); select({ kind: 'section', id: s.id });
        toast(`Added ${t.label}`, 'ok');
      },
    }, el('span', { class: 'type-ico' }, t.icon), el('strong', {}, t.label), el('span', { class: 'muted small' }, t.desc))));
    openDialog('Add a section', grid);
  }

  async function renderMediaPanel(ed) {
    const grid = el('div', { class: 'media-grid large' }, el('p', { class: 'muted' }, 'Loading…'));
    const drop = el('div', { class: 'dropzone', onclick: async () => { const files = await pickFiles('image/*,application/pdf,video/mp4,video/webm', true); if (files.length) { await uploadMany(files); renderPanel(); } } },
      el('strong', {}, 'Drop files here or click to upload'), el('span', { class: 'muted small' }, 'Images (jpg, png, webp, gif, svg), PDFs and mp4/webm videos up to 25 MB'));
    dropTarget(drop, async (files) => { await uploadMany(files); renderPanel(); });
    ed.append(...panel('Media library', 'Everything you upload is saved in the uploads folder inside your data folder. Files used in your content are marked.', drop, grid));
    try {
      const files = await api('/api/media');
      const json = JSON.stringify(content);
      grid.replaceChildren(...(files.length ? files.map((f) => {
        const used = json.includes(f.url);
        return el('div', { class: 'media-card static' }, mediaThumb(f.url),
          el('div', { class: 'media-meta' }, el('span', { class: 'media-name', title: f.name }, f.name), el('span', { class: 'muted small' }, fmtSize(f.size) + (used ? ' · in use' : ''))),
          el('div', { class: 'media-actions' },
            el('button', { class: 'mini-btn', onclick: () => { navigator.clipboard?.writeText(f.url); toast('Path copied: ' + f.url); } }, 'Copy path'),
            el('a', { class: 'mini-btn', href: abs(f.url), target: '_blank' }, 'Open'),
            el('button', { class: 'mini-btn danger', onclick: async () => {
              if (!confirm(`Permanently delete ${f.name}?${used ? '\n\nIt is used in your content — those spots will show a broken image.' : ''}`)) return;
              await api('/api/media/' + encodeURIComponent(f.name), { method: 'DELETE' }); toast('Deleted ' + f.name); renderPanel();
            } }, 'Delete')));
      }) : [el('p', { class: 'muted' }, 'No uploads yet.')]));
    } catch (e) { grid.replaceChildren(el('p', { class: 'error' }, e.message)); }
  }

  async function renderDataPanel(ed) {
    const backups = el('ul', { class: 'backup-list' }, el('li', { class: 'muted' }, 'Loading…'));
    ed.append(...panel('Backups & data', 'Every save keeps a backup of the previous version (last 30).',
      el('div', { class: 'card-block' },
        el('h3', {}, 'Export / import'),
        el('p', { class: 'muted small' }, 'Download all your content as one JSON file, or load one back in. Imported content is not saved until you click Save.'),
        el('div', { class: 'btn-row' },
          el('button', { class: 'btn', onclick: () => {
            const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' })), download: `axifolio-content-${new Date().toISOString().slice(0, 10)}.json` });
            a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          } }, '⇩ Export JSON'),
          el('button', { class: 'btn', onclick: async () => {
            const [file] = await pickFiles('.json,application/json'); if (!file) return;
            let data; try { data = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); } catch { toast('Could not import: that file isn’t a valid .json file.', 'err'); return; }
            // Only Axifolio content (from Export JSON or a backup), so a wrong file never empties your site.
            if (!data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.sections) || (data.profile && typeof data.profile !== 'object')) { toast('Could not import: that file isn’t Axifolio content. Use a file from Export JSON or from the backups folder.', 'err'); return; }
            loadContent(data); toast('Imported — review and click Save', 'ok');
          } }, '⇧ Import JSON'))),
      el('div', { class: 'card-block' }, el('h3', {}, 'Restore a backup'), el('p', { class: 'muted small' }, 'Loads a backup into the editor. Nothing changes on the live site until you Save.'), backups),
      el('div', { class: 'card-block' }, el('h3', {}, 'Where your work is saved'),
        el('p', { class: 'muted small' }, /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
          ? 'On this computer only, in your data folder (the app window shows it under “Your content”; click it to open the folder). It holds your text (content.json), pictures and files (uploads), these backups, and your scrambled password (config.json). Copy that folder to back up your work or move it to another computer.'
          : 'In the data folder on your host (DATA_DIR): your text, uploads, these backups and your scrambled password.')),
      el('div', { class: 'card-block' }, el('h3', {}, 'Put your site online'),
        el('p', { class: 'muted small' }, 'Download your finished site and upload it to a free host. Anything you hid is left out, and the editor and your password are never included. '), el('button', { type: 'button', class: 'link-btn', onclick: () => select({ kind: 'hosting' }) }, 'Open Publish'))));
    try {
      const list = await api('/api/backups');
      backups.replaceChildren(...(list.length ? list.map((name) => {
        const m = name.match(/content-(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)/);
        const when = m ? new Date(`${m[1]}T${m[2]}:${m[3]}:${m[4]}Z`).toLocaleString() : name;
        return el('li', {}, el('span', {}, when), el('button', { class: 'mini-btn', onclick: async () => {
          if (isDirty() && !confirm('Replace your unsaved changes with this backup?')) return;
          loadContent(await api('/api/backups/' + encodeURIComponent(name))); toast('Backup loaded — click Save to make it live', 'ok');
        } }, 'Load'));
      }) : [el('li', { class: 'muted' }, 'No backups yet — they appear after your first save.')]));
    } catch (e) { backups.replaceChildren(el('li', { class: 'error' }, e.message)); }
  }

  // ================= publish =================
  function renderHostingPanel(ed) {
    const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text, el('span', { 'aria-hidden': 'true' }, ' ↗'));
    const download = async () => {
      if (isDirty()) {
        if (confirm('You have changes that aren’t saved yet.\n\nOK = save them and download.\nCancel = download the last saved version.')) { await save(); if (isDirty()) return; }
      }
      const a = el('a', { href: '/api/export.zip', download: 'my-website.zip' });
      document.body.append(a); a.click(); a.remove();
      startStore.set('downloaded', true); paintStartBadge();
      toast('Downloading my-website.zip…', 'ok');
    };
    ed.append(...panel('Publish your site', 'Download the finished site and upload it to any free static host. The editor, your password and anything you hid are not included.',
      el('div', { class: 'card-block' },
        el('h3', {}, '1. Download'),
        el('p', { class: 'muted small' }, 'Save first, then download one .zip with your whole site. (Developers: ', el('code', {}, 'npm run export'), ' writes the same files to dist/.)'),
        el('div', {}, el('button', { type: 'button', class: 'btn primary', onclick: download }, '⬇  Download my website (.zip)'))),
      el('div', { class: 'card-block' },
        el('h3', {}, '2. Upload to a free host'),
        el('ul', { class: 'host-list' },
          el('li', {}, link('https://app.netlify.com/drop', 'Netlify Drop'), ' — unzip it and drag the folder onto the page.'),
          el('li', {}, link('https://dash.cloudflare.com', 'Cloudflare Pages'), ' — Workers & Pages → Create → Pages → Upload assets, then upload the .zip.'),
          el('li', {}, link('https://pages.github.com', 'GitHub Pages'), ' — upload the unzipped files to a repository and turn on Pages.')),
        el('p', { class: 'muted small' }, 'Once it’s online, copy your address into Site & SEO → Your site’s web address, then download and upload once more. Then every app shows your preview picture when your link is shared, and search engines get a map of your site.')),
      el('div', { class: 'card-block' },
        el('h3', {}, '3. Update later'),
        el('p', { class: 'muted small' }, 'Edit here, Save, download again and upload the new files to the same place. See the README for running the editor online.'))));
  }

  // ================= get started checklist =================
  // First-run steps from the sample site to your own site online. Each step ticks itself off from your
  // content. What only this browser knows (you downloaded, ticked "looks good", hid the list) is kept in
  // this browser's storage, never in content.json, so it never ends up on your site.
  const startStore = {
    get(k) { try { return localStorage.getItem('axf-start-' + k) === '1'; } catch { return false; } },
    set(k, v) { try { if (v) localStorage.setItem('axf-start-' + k, '1'); else localStorage.removeItem('axf-start-' + k); } catch { /* storage blocked */ } },
  };
  const isSample = (u) => /(^|\/)uploads\/sample-/.test(String(u || ''));
  // Shown sections that still show a sample picture. Hidden items don't count: they never reach the site.
  const sampleSections = () => content.sections.filter((s) => s.visible !== false && /uploads\/sample-/.test(JSON.stringify({ ...s, items: Array.isArray(s.items) ? s.items.filter((i) => !i || i.hidden !== true) : s.items })));
  function startSteps() {
    const p = content.profile || {}, t = content.theme || {};
    const samples = sampleSections();
    const lookChanged = (t.style || 'classic') !== 'classic' || (t.palette || 'paper') !== 'paper' || (t.accent && t.accent.toLowerCase() !== '#3b5bdb');
    return [
      { id: 'password', title: 'Set your own password', go: 'settings', goText: 'Open Settings', done: !usingDefault,
        text: 'The test password admin123 only works on this computer. Your own password keeps the editor yours once your site is online.' },
      { id: 'profile', title: 'Add your name, photo, email and résumé', go: 'profile', goText: 'Open Profile',
        done: !!p.name && p.name !== 'Your Name' && !!p.avatar && !isSample(p.avatar) && !!p.email && p.email !== 'you@example.com' && !isSample(p.resume),
        text: 'Used all over your site. Remove the sample résumé if you don’t want one.' },
      { id: 'sections', title: 'Replace the sample work', go: null, done: !samples.length, list: samples,
        text: samples.length ? `${samples.length} shown section${samples.length > 1 ? 's' : ''} still use${samples.length > 1 ? '' : 's'} sample pictures. Put in your own work, or hide or delete what you don’t need:` : 'No shown section uses sample pictures any more.' },
      { id: 'look', title: 'Choose a look', go: 'theme', goText: 'Open Theme & style', done: lookChanged || startStore.get('look'), manual: 'I like the look as it is',
        text: 'Pick a design style, colors and fonts. Check the Phone view at the top too.' },
      { id: 'download', title: 'Download your website', go: 'hosting', goText: 'Open the download', done: startStore.get('downloaded'),
        text: 'Click Save, then Download my website. You get one .zip file with your finished site.' },
      { id: 'online', title: 'Put it online and add its address', go: 'hosting', goText: 'Show me how', done: !!String((content.site || {}).url || '').trim(),
        text: 'Upload it to a free host (about 10 minutes), then copy its address into Site & SEO → Your site’s web address and upload once more.' },
    ];
  }
  function renderStartPanel(ed) {
    const steps = startSteps();
    const n = steps.filter((s) => s.done).length, all = n === steps.length;
    const goBtn = (s) => (s.go ? el('button', { type: 'button', class: 'mini-btn', onclick: () => select({ kind: s.go }) }, s.goText) : '');
    ed.append(...panel('Get started', 'From the sample site to your own site online, in six steps. They tick themselves off as you go.',
      el('div', { class: 'start-head' },
        el('div', { class: 'start-bar', role: 'progressbar', 'aria-label': 'Steps done', 'aria-valuemin': '0', 'aria-valuemax': String(steps.length), 'aria-valuenow': String(n) }, el('span', { style: `width:${(n / steps.length) * 100}%` })),
        el('p', { class: 'small' + (all ? ' start-all' : ' muted') }, all ? 'All done: your site is yours and online.' : `${n} of ${steps.length} done`)),
      el('ol', { class: 'start-list' }, steps.map((s, i) => el('li', { class: 'start-step' + (s.done ? ' done' : '') },
        el('span', { class: 'start-check', 'aria-hidden': 'true' }, s.done ? '✓' : String(i + 1)),
        el('div', { class: 'start-body' },
          el('h3', {}, s.title, el('span', { class: 'sr-only' }, s.done ? ' (done)' : ' (to do)')),
          el('p', { class: 'muted small' }, s.text),
          s.list && s.list.length ? el('ul', { class: 'start-sub' }, s.list.map((x) => el('li', {}, el('button', { type: 'button', class: 'link-btn', onclick: () => select({ kind: 'section', id: x.id }) }, x.title || x.navLabel || SECTION_TYPES[x.type]?.label || x.type)))) : '',
          (s.go || s.manual) ? el('div', { class: 'start-actions' }, goBtn(s),
            s.manual ? el('label', { class: 'start-manual' }, el('input', { type: 'checkbox', checked: startStore.get(s.id), onchange: (e) => { startStore.set(s.id, e.target.checked); renderPanel(); paintStartBadge(); } }), s.manual) : '') : '')))),
      el('div', { class: 'start-foot' }, el('button', { type: 'button', class: 'mini-btn', onclick: () => {
        startStore.set('hidden', true); paintStartBadge(); select({ kind: 'profile' });
        toast('Checklist hidden. You can bring it back under Settings.', 'ok');
      } }, 'Hide this checklist'))));
  }
  function paintStartBadge() {
    const item = $('.sb-item[data-kind="start"]');
    if (!item || !content) return;
    const steps = startSteps(), n = steps.filter((s) => s.done).length;
    item.hidden = startStore.get('hidden');
    const b = $('#start-badge');
    b.textContent = n === steps.length ? '✓' : `${n}/${steps.length}`;
    b.classList.toggle('all', n === steps.length);
    b.title = `${n} of ${steps.length} steps done`;
  }

  function renderSettingsPanel(ed) {
    const cur = el('input', { type: 'password', id: 'pw-cur', autocomplete: 'current-password', required: true });
    const nxt = el('input', { type: 'password', id: 'pw-new', autocomplete: 'new-password', minlength: 10, required: true, 'aria-describedby': 'pw-meter-text' });
    const rep = el('input', { type: 'password', id: 'pw-rep', autocomplete: 'new-password', required: true });
    const meter = strengthMeter(nxt);
    const match = el('p', { class: 'hint pw-match', 'aria-live': 'polite' });
    const checkMatch = () => {
      const bad = rep.value && rep.value !== nxt.value;
      match.textContent = !rep.value ? '' : bad ? 'Passwords don’t match yet' : 'Passwords match ✓';
      match.className = 'hint pw-match ' + (!rep.value ? '' : bad ? 'bad' : 'good');
      rep.setCustomValidity(bad ? 'Passwords don’t match' : '');
    };
    nxt.addEventListener('input', checkMatch); rep.addEventListener('input', checkMatch);
    const suggest = el('button', { type: 'button', class: 'mini-btn', onclick: () => {
      const pw = strongPassword();
      nxt.value = rep.value = pw;
      [nxt, rep].forEach((i) => { i.type = 'text'; i.closest('.pw-wrap')?.querySelector('.pw-eye')?.replaceChildren(svgIcon('eyeOff')); });
      nxt.dispatchEvent(new Event('input'));
      navigator.clipboard?.writeText(pw).then(() => toast('Strong password created and copied — store it in your password manager', 'ok'), () => toast('Strong password created — copy it somewhere safe', 'ok'));
    } }, svgIcon('key', 14), 'Suggest a strong password');
    ed.append(...panel('Settings', 'Your password, session and shortcuts.',
      usingDefault ? el('div', { class: 'notice warn', id: 'pw-default-warn', role: 'status' }, el('strong', {}, 'You’re using the default test password.'), ' Anyone who knows it can edit your site. Set a strong password below before you publish.') : '',
      el('form', { class: 'card-block', onsubmit: async (e) => {
        e.preventDefault();
        if (nxt.value !== rep.value) { toast('The new passwords don’t match', 'err'); return; }
        try {
          await api('/api/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current: cur.value, next: nxt.value }) });
          toast('Password changed', 'ok'); usingDefault = false; paintStartBadge(); $('#pw-default-warn')?.remove(); cur.value = nxt.value = rep.value = ''; nxt.dispatchEvent(new Event('input'));
        } catch (err) { toast(err.message, 'err'); }
      } },
        el('h3', {}, 'Change password'),
        el('p', { class: 'muted small' }, 'Your password is stored scrambled in config.json in your data folder, so it moves with that folder. Changing it signs out every other browser.'),
        el('label', { class: 'field' }, el('span', { class: 'label' }, 'Current password'), pwWrap(cur)),
        el('div', { class: 'field' }, el('div', { class: 'label-row' }, el('label', { class: 'label', for: 'pw-new' }, 'New password'), suggest), pwWrap(nxt), meter),
        el('div', { class: 'field' }, el('label', { class: 'label', for: 'pw-rep' }, 'Confirm new password'), pwWrap(rep), match),
        el('div', {}, el('button', { class: 'btn primary', type: 'submit' }, 'Update password'))),
      el('div', { class: 'card-block' }, el('h3', {}, 'Keyboard shortcuts'),
        el('ul', { class: 'kbd-list', html: '<li><kbd>Ctrl</kbd>+<kbd>S</kbd> Save</li><li><kbd>Ctrl</kbd>+<kbd>Z</kbd> Undo (outside text boxes)</li><li><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> Redo</li>' })),
      startStore.get('hidden') ? el('div', { class: 'card-block' }, el('h3', {}, 'Get started checklist'),
        el('p', { class: 'muted small' }, 'The six first steps, from the sample site to your own site online.'),
        el('div', {}, el('button', { type: 'button', class: 'btn', onclick: () => { startStore.set('hidden', false); paintStartBadge(); select({ kind: 'start' }); } }, 'Show the checklist again'))) : '',
      el('div', { class: 'card-block session' },
        el('div', {}, el('h3', {}, 'Session'), el('p', { class: 'muted small' }, 'You’re signed out automatically after 30 minutes without activity. Sign out now on this device; unsaved changes will be lost.')),
        el('button', { class: 'btn danger-outline', onclick: async () => {
          if (isDirty() && !confirm('You have unsaved changes. Sign out anyway?')) return;
          await api('/api/logout', { method: 'POST' }); savedJson = JSON.stringify(content); location.reload();
        } }, svgIcon('logout'), 'Sign out'))));
  }

  // ---- password helpers ----
  function pwWrap(input) {
    const eye = el('button', { type: 'button', class: 'pw-eye', 'aria-label': 'Show password', 'aria-pressed': 'false', title: 'Show password', onclick: () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      eye.setAttribute('aria-pressed', String(show)); eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); eye.title = eye.getAttribute('aria-label');
      eye.replaceChildren(svgIcon(show ? 'eyeOff' : 'eye'));
      input.focus();
    } }, svgIcon('eye'));
    return el('div', { class: 'pw-wrap' }, input, eye);
  }
  function strongPassword(len = 20) {
    // Unambiguous characters (no 0/O, 1/l/I), at least one of each kind, from the browser's secure random source.
    const sets = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%^&*-_=+?'];
    const all = sets.join('');
    const rnd = (n) => { const a = new Uint32Array(1); const lim = Math.floor(0x100000000 / n) * n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
    const chars = sets.map((s) => s[rnd(s.length)]);
    while (chars.length < len) chars.push(all[rnd(all.length)]);
    for (let i = chars.length - 1; i > 0; i--) { const j = rnd(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
    return chars.join('');
  }
  function pwScore(pw) {
    if (!pw) return 0;
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26; if (/[A-Z]/.test(pw)) pool += 26; if (/\d/.test(pw)) pool += 10; if (/[^A-Za-z0-9]/.test(pw)) pool += 30;
    let bits = pw.length * Math.log2(Math.max(pool, 2));
    if (/^(.)\1+$/.test(pw) || /^(?:password|admin|qwerty|letmein|welcome|123456)/i.test(pw)) bits = Math.min(bits, 20);
    if (/(.)\1\1/.test(pw)) bits -= 10;
    return bits < 36 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
  }
  function strengthMeter(input) {
    const LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];
    const TIPS = ['At least 10 characters. Longer is better — try 3–4 random words or use “Suggest”.', 'Too easy to guess. Make it longer and mix in capitals, numbers and symbols.', 'Okay, but longer would be safer.', 'Good password.', 'Strong password.'];
    const bar = el('div', { class: 'pw-bar' }, el('span'), el('span'), el('span'), el('span'));
    const text = el('p', { class: 'hint', id: 'pw-meter-text', 'aria-live': 'polite' });
    const box = el('div', { class: 'pw-meter' }, bar, text);
    const paint = () => {
      const s = pwScore(input.value);
      box.dataset.score = s;
      text.textContent = s ? `${LABELS[s]} — ${TIPS[s]}` : TIPS[0];
    };
    input.addEventListener('input', paint); paint();
    return box;
  }

  // ================= dialog =================
  let dialogOnClose = null;
  function openDialog(title, body, onClose) {
    $('#dialog-title').textContent = title;
    $('#dialog-body').replaceChildren(body);
    $('#dialog').hidden = false;
    dialogOnClose = onClose || null;
  }
  function closeDialog(cancelled) {
    $('#dialog').hidden = true;
    if (cancelled && dialogOnClose) dialogOnClose();
    dialogOnClose = null;
  }
  $$('#dialog [data-close]').forEach((n) => n.addEventListener('click', () => closeDialog(true)));

  // ================= save / load =================
  async function save() {
    if (!isDirty()) return;
    const btn = $('#save-btn'); btn.disabled = true; btn.textContent = 'Saving…';
    try {
      const body = JSON.stringify(content);
      const res = await api('/api/content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body });
      content.updatedAt = res.updatedAt;
      savedJson = JSON.stringify(content);
      toast('Saved — your site is updated', 'ok');
    } catch (e) { toast('Save failed: ' + e.message, 'err'); }
    btn.textContent = 'Save'; updateStatus();
  }

  function normalize(c) {
    if (!c || typeof c !== 'object' || !Array.isArray(c.sections)) throw new Error('This file has no "sections" list');
    c.profile ||= {}; c.site ||= {}; c.theme ||= {};
    const seen = new Set();
    c.sections.forEach((s) => { if (!s.id || seen.has(s.id)) s.id = uid(s.type || 'section'); seen.add(s.id); });
    return c;
  }
  function loadContent(c) {
    content = normalize(c);
    if (current.kind === 'section' && !content.sections.some((s) => s.id === current.id)) current = { kind: 'profile' };
    renderAll(); changed();
  }
  function renderAll() { renderSidebar(); renderPanel(); }

  async function boot() {
    const data = await fetch('/content.json?v=' + Date.now(), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
    content = normalize(data || { profile: { name: 'Your Name' }, site: {}, theme: {}, sections: [] });
    savedJson = data ? JSON.stringify(content) : '';
    history = [JSON.stringify(content)]; hIdx = 0; updateUndo();
    $('#login').hidden = true; $('#shell').hidden = false;
    // First visits open the Get started checklist until its steps are done (or it is hidden).
    if (!startStore.get('hidden') && startSteps().some((s) => !s.done)) current = { kind: 'start' };
    renderAll(); updateStatus(); paintStartBadge(); queuePreview();
  }

  // ================= login =================
  function showLogin(msg) {
    $('#shell').hidden = true; $('#login').hidden = false;
    const err = $('#login-error');
    if (typeof msg === 'string' && err) { err.textContent = msg; err.hidden = false; }
    $('#login-pw').focus();
  }
  { const pw = $('#login-pw'); const holder = pw.parentNode; holder.append(pwWrap(pw)); }
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#login-error'); err.hidden = true;
    try {
      await api('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $('#login-pw').value }) });
      $('#login-pw').value = '';
      if (content) { $('#login').hidden = true; $('#shell').hidden = false; } else { await boot(); warnDefault(); }
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  });

  // ================= chrome =================
  $$('.sb-item').forEach((b) => b.addEventListener('click', () => select({ kind: b.dataset.kind })));
  document.addEventListener('dragend', () => $('#sb-sections').classList.remove('is-dragging', 'drag-sec'));
  document.addEventListener('drop', () => $('#sb-sections').classList.remove('is-dragging', 'drag-sec'));
  $('#add-section-btn').addEventListener('click', openAddSection);
  $('#save-btn').addEventListener('click', save);
  $('#undo-btn').addEventListener('click', undo);
  $('#redo-btn').addEventListener('click', redo);
  $('#menu-btn').addEventListener('click', () => $('#shell').classList.toggle('menu-open'));
  $('#toggle-preview').addEventListener('click', () => { $('#shell').classList.toggle('no-preview'); fitPanes(); });

  // ---- Resizable panes: drag the border between the sidebar and the editing panel, or between the
  // editing panel and the preview. Arrow keys work too (Shift = bigger steps); double-click resets.
  // The widths are kept in this browser only (localStorage), never in your content.
  const PANE_KEY = 'axf-pane-widths';
  const PANES = { sb: { prop: '--sb-w', handle: '#resize-sb', min: 180, max: 440 }, ed: { prop: '--ed-w', handle: '#resize-ed', min: 320, max: 960 } };
  let paneWidths = (() => { try { return JSON.parse(localStorage.getItem(PANE_KEY) || '{}') || {}; } catch { return {}; } })();
  const paneNow = (k) => parseFloat(getComputedStyle($('#shell')).getPropertyValue(PANES[k].prop)) || 0;
  // Leave room for the other panes: the editing panel and preview keep at least 320 px each.
  function paneMax(k) {
    const shell = $('#shell'), previewShown = !shell.classList.contains('no-preview') && window.innerWidth > 1080;
    const others = k === 'sb' ? (previewShown ? paneNow('ed') + 320 : 320) : paneNow('sb') + 320;
    return Math.max(PANES[k].min, Math.min(PANES[k].max, document.documentElement.clientWidth - others));
  }
  function setPane(k, px, { save = true } = {}) {
    const p = PANES[k], v = Math.round(Math.min(paneMax(k), Math.max(p.min, px)));
    $('#shell').style.setProperty(p.prop, v + 'px');
    $(p.handle).setAttribute('aria-valuenow', String(v));
    if (save) { paneWidths[k] = v; try { localStorage.setItem(PANE_KEY, JSON.stringify(paneWidths)); } catch { /* storage blocked */ } }
  }
  function resetPane(k) {
    delete paneWidths[k];
    try { localStorage.setItem(PANE_KEY, JSON.stringify(paneWidths)); } catch { /* storage blocked */ }
    $('#shell').style.removeProperty(PANES[k].prop);
    $(PANES[k].handle).setAttribute('aria-valuenow', String(Math.round(paneNow(k))));
  }
  // Saved widths, shrunk to fit when the window is smaller (and grown back when it is bigger again).
  function fitPanes() { Object.keys(PANES).forEach((k) => (paneWidths[k] ? setPane(k, paneWidths[k], { save: false }) : $(PANES[k].handle).setAttribute('aria-valuenow', String(Math.round(paneNow(k)))))); }
  Object.entries(PANES).forEach(([k, p]) => {
    const h = $(p.handle);
    h.setAttribute('aria-valuemin', String(p.min)); h.setAttribute('aria-valuemax', String(p.max));
    h.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const startX = e.clientX, startW = paneNow(k), shell = $('#shell');
      h.setPointerCapture(e.pointerId); h.classList.add('active'); shell.classList.add('resizing');
      const move = (ev) => setPane(k, startW + ev.clientX - startX, { save: false });
      const end = () => {
        h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', end); h.removeEventListener('pointercancel', end);
        h.classList.remove('active'); shell.classList.remove('resizing');
        if (Math.round(paneNow(k)) !== Math.round(startW)) setPane(k, paneNow(k));
      };
      h.addEventListener('pointermove', move); h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    });
    h.addEventListener('dblclick', () => resetPane(k));
    h.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 64 : 16;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setPane(k, paneNow(k) + (e.key === 'ArrowRight' ? step : -step)); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); setPane(k, e.key === 'Home' ? p.min : p.max); }
    });
  });
  window.addEventListener('resize', fitPanes);
  fitPanes();
  $$('#device-seg button').forEach((b) => b.addEventListener('click', () => {
    $$('#device-seg button').forEach((x) => x.classList.toggle('on', x === b));
    $('#preview-frame').dataset.device = b.dataset.device;
  }));
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if (mod && !typing && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    if (mod && !typing && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    if (e.key === 'Escape' && !$('#dialog').hidden) closeDialog(true);
  });
  window.addEventListener('beforeunload', (e) => { if (content && isDirty()) { e.preventDefault(); e.returnValue = ''; } });

  let usingDefault = false;
  const checkSession = () => fetch('/api/session').then((r) => r.json()).then((s) => {
    usingDefault = !!s.usingDefault;
    const hint = $('#login-hint');
    hint.hidden = !usingDefault;
    // Online copy with no password of its own: the default doesn't work there, so say what to do instead.
    if (s.needsPassword) hint.replaceChildren('This online copy has no password yet. Set the ', el('code', {}, 'ADMIN_PASSWORD'), ' variable in your host’s settings, restart it, and sign in with that password.');
    return s;
  });
  checkSession().then((s) => (s.authed ? boot().then(warnDefault) : showLogin())).catch(showLogin);

  // The server signs you out after 30 minutes without activity. While you work, any click or key
  // tells it you're still here (at most every 4 minutes). Unsaved changes stay in this tab either way.
  let lastPing = Date.now();
  ['pointerdown', 'keydown', 'input'].forEach((type) => document.addEventListener(type, () => {
    if ($('#shell').hidden || Date.now() - lastPing < 4 * 60 * 1000) return;
    lastPing = Date.now();
    fetch('/api/session').then((r) => r.json()).then((s) => { if (!s.authed) showLogin(SIGNED_OUT); }).catch(() => {});
  }, { capture: true, passive: true }));
  function warnDefault() { if (usingDefault) toast('You are using the default test password. Set a strong one under Settings before going live.', 'warn'); }
})();
