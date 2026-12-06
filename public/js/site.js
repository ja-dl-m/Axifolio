/* Axifolio site renderer: reads content.json and builds the whole page from it.
   Every section type has a renderer in SECTIONS below — add your own there. */
(function () {
  'use strict';

  // Palettes live in js/palettes.js (shared with the editor). Strip the display name for use as CSS vars.
  const PALETTES = Object.fromEntries(Object.entries(window.AXF_PALETTES || {}).map(([k, { name, ...colors }]) => [k, colors]));

  // Google Fonts axes for families that don't ship weights 400–700 (otherwise the whole request fails).
  // Add a family here when you add a font that needs a special weight/italic range.
  const FONT_AXES = {
    'Roboto': 'wght@300;400;500;700',
    'Fraunces': 'ital,wght@0,300..800;1,300..800', 'Lora': 'ital,wght@0,400..700;1,400..700',
  };
  const cleanFont = (f) => String(f || '').replace(/[^A-Za-z0-9 ]/g, '').trim();
  const fontStack = (f) => {
    f = cleanFont(f);
    const serif = /serif|Fraunces|Playfair|Lora|Baskerville|Newsreader/i.test(f) && !/Sans/i.test(f);
    const mono = /Mono/i.test(f);
    return `'${f}', ${mono ? 'ui-monospace, monospace' : serif ? 'Georgia, serif' : 'system-ui, sans-serif'}`;
  };
  // Text line lengths ("measure") for body text and section headings.
  const MEASURES = {
    narrow: { '--measure': '55ch', '--head-measure': '34rem' },
    normal: { '--measure': '70ch', '--head-measure': '42rem' },
    wide:   { '--measure': '88ch', '--head-measure': '56rem' },
    full:   { '--measure': 'none', '--head-measure': 'none' },
  };
  const FOCUS = { center: '50% 50%', top: '50% 0%', bottom: '50% 100%', left: '0% 50%', right: '100% 50%', 'top-left': '0% 0%', 'top-right': '100% 0%', 'bottom-left': '0% 100%', 'bottom-right': '100% 100%' };
  const isNum = (x) => x !== undefined && x !== null && x !== '' && Number.isFinite(Number(x));

  // Per-section overrides → inline CSS variables on <section>.
  function sectionVars(s) {
    const v = {};
    if (isNum(s.headingSize)) v['--hs'] = Number(s.headingSize) / 100;
    if (isNum(s.textSize)) v['--ts'] = Number(s.textSize) / 100;
    if (isNum(s.lineHeight)) v['--lh'] = Number(s.lineHeight);
    if (isNum(s.headingTracking)) v['--head-track'] = Number(s.headingTracking) + 'em';
    if (s.headingFont) v['--font-head'] = fontStack(s.headingFont);
    if (s.bodyFont) v['--font'] = fontStack(s.bodyFont);
    if (['none', 'uppercase', 'capitalize'].includes(s.headingCase)) v['--head-case'] = s.headingCase;
    if (MEASURES[s.textWidth]) Object.assign(v, MEASURES[s.textWidth]);
    if (isNum(s.imageSize)) v['--img-size'] = Number(s.imageSize) / 100;
    if (/^(auto|\d+(\.\d+)?\/\d+(\.\d+)?)$/.test(s.imageRatio || '')) v['--img-ratio'] = s.imageRatio;
    if (['cover', 'contain'].includes(s.imageFit)) v['--img-fit'] = s.imageFit;
    if (FOCUS[s.imageFocus]) v['--img-pos'] = FOCUS[s.imageFocus];
    return Object.entries(v).map(([k, x]) => `${k}:${x}`).join(';');
  }

  const isPreview = new URLSearchParams(location.search).has('preview');
  // Editor-preview only: tag elements with the content keys they show, so the editor can highlight them.
  const E = (...keys) => (isPreview ? ` data-edit="${keys.join(' ').replace(/[&<>"']/g, '')}"` : '');
  const app = document.getElementById('app');
  let content = null;
  let cleanup = [];

  // ---------- utils ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => {
    u = String(u ?? '').trim();
    if (!u) return '';
    if (/^(https?:|mailto:|tel:|#|\/|\.\/|uploads\/|data:image\/)/i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return ''; // block javascript: etc.
    return u;
  };
  const attrUrl = (u) => esc(safeUrl(u));
  const isExternal = (u) => /^https?:/i.test(u || '');
  const linkAttrs = (u) => `href="${attrUrl(u)}"${isExternal(u) ? ' target="_blank" rel="noopener"' : ''}`;
  const list = (a) => (Array.isArray(a) ? a : []);
  const visibleItems = (a) => list(a).filter((x) => x && x.hidden !== true);

  // Tiny markdown: paragraphs, line breaks, **bold**, *italic*, `code`, [links](url), "- " lists, "## " headings.
  function md(src) {
    const inline = (t) => esc(t)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, url) => `<a ${linkAttrs(url.replace(/&amp;/g, '&'))}>${txt}</a>`);
    return String(src ?? '').trim().split(/\n\s*\n/).map((block) => {
      const lines = block.split('\n');
      if (lines.every((l) => /^\s*[-*]\s+/.test(l))) return '<ul>' + lines.map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('') + '</ul>';
      const h = block.match(/^(#{2,4})\s+(.*)$/);
      if (h && lines.length === 1) return `<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`;
      return `<p>${lines.map(inline).join('<br>')}</p>`;
    }).join('');
  }

  const img = (src, alt, cls = '', extra = '') => src ? `<img src="${attrUrl(src)}" alt="${esc(alt)}" loading="lazy" class="${cls}" ${extra}>` : '';

  // Icons and networks live in js/icons.js (shared with the editor).
  const AXI = window.AXF_ICONS || { icons: {}, platforms: {} };
  const iconKey = (it) => (AXI.icons[it.icon] ? it.icon : AXI.platforms[it.platform]?.icon || (AXI.icons[it.platform] ? it.platform : 'website'));
  const socialIcon = (it) => `<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="currentColor">${(AXI.icons[iconKey(it)] || AXI.icons.website || { svg: '' }).svg}</svg>`;
  const socialName = (it) => it.label || AXI.platforms[it.platform]?.name || it.platform || 'Link';  const socialsHtml = (profile, cls = 'socials') => {
    const s = visibleItems(profile.socials).filter((x) => x.url);
    if (!s.length) return '';
    return `<div class="${cls}"${E('profile.socials')}>${s.map((x) => `<a ${linkAttrs(x.url)} aria-label="${esc(socialName(x))}" title="${esc(socialName(x))}"${E('profile.socials.' + list(profile.socials).indexOf(x))}>${socialIcon(x)}</a>`).join('')}</div>`;
  };
  const buttonsHtml = (buttons) => {
    const b = visibleItems(buttons).filter((x) => x.label);
    if (!b.length) return '';
    return `<div class="btn-row"${E('buttons')}>${b.map((x) => `<a class="btn ${x.style === 'secondary' ? 'btn-secondary' : x.style === 'link' ? 'btn-link' : 'btn-primary'}" ${linkAttrs(x.url || '#')}${E('buttons.' + list(buttons).indexOf(x))}>${esc(x.label)}</a>`).join('')}</div>`;
  };
  const head = (s) => (s.title || s.subtitle || s.eyebrow) ? `<header class="section-head">${s.eyebrow ? `<p class="eyebrow"${E('eyebrow')}>${esc(s.eyebrow)}</p>` : ''}${s.title ? `<h2${E('title')}>${esc(s.title)}</h2>` : ''}${s.subtitle ? `<div class="section-sub"${E('subtitle')}>${md(s.subtitle)}</div>` : ''}</header>` : '';
  // Original index of a (possibly filtered) list item, for editor highlight keys like "items.3".
  const ix = (arr, it) => list(arr).indexOf(it);

  // ---------- section renderers ----------
  const SECTIONS = {
    hero(s, c) {
      const p = c.profile || {};
      const image = s.image || p.avatar;
      const layout = s.layout || 'split';
      return `<div class="hero hero-${esc(layout)}">
        <div class="hero-text">
          ${s.eyebrow ? `<p class="eyebrow"${E('eyebrow')}>${esc(s.eyebrow)}</p>` : ''}
          ${p.availability && s.showAvailability !== false ? `<p class="badge"${E('profile.availability', 'showAvailability')}><span class="dot"></span>${esc(p.availability)}</p>` : ''}
          <h1${E('heading', 'profile.name')}>${esc(s.heading || p.name || '')}</h1>
          ${s.text || p.tagline ? `<div class="lead"${E('text', 'profile.tagline')}>${md(s.text || p.tagline)}</div>` : ''}
          ${buttonsHtml(s.buttons)}
          ${s.showSocials !== false ? socialsHtml(p) : ''}
        </div>
        ${layout !== 'minimal' && image ? `<div class="hero-media ${s.imageShape === 'circle' ? 'is-circle' : ''}"${E('image', 'imageAlt', 'imageShape', 'profile.avatar')}>${img(image, s.imageAlt ?? (s.image ? '' : `Photo of ${p.name || ''}`), '', 'loading="eager" fetchpriority="high"')}</div>` : ''}
      </div>`;
    },

    about(s) {
      const facts = visibleItems(s.facts);
      return `${head(s)}<div class="about ${s.image ? 'has-image' : ''} ${s.imagePosition === 'right' ? 'img-right' : ''}">
        ${s.image ? `<div class="about-media"${E('image', 'imageAlt', 'imagePosition')}>${img(s.image, s.imageAlt || '')}</div>` : ''}
        <div class="about-body prose"><div${E('body')}>${md(s.body)}</div>
          ${facts.length ? `<dl class="facts"${E('facts')}>${facts.map((f) => `<div${E('facts.' + ix(s.facts, f))}><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}</dl>` : ''}
        </div></div>`;
    },

    projects(s) {
      const items = visibleItems(s.items);
      const tags = [...new Set(items.flatMap((i) => list(i.tags)))];
      const filters = s.showFilters !== false && tags.length > 1
        ? `<div class="filters" role="group" aria-label="Filter projects by tag"${E('showFilters')}><button class="chip is-active" data-filter="*" aria-pressed="true">All</button>${tags.map((t) => `<button class="chip" data-filter="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('')}</div>` : '';
      return `${head(s)}${filters}<div class="grid cols-${Number(s.columns) || 3} cards-${esc(s.cardStyle || 'overlay')}"${E('items', 'columns', 'cardStyle')}>
        ${items.map((it, i) => `<article class="card project ${it.featured ? 'is-featured' : ''}" data-tags="${esc(list(it.tags).join('|'))}" data-project="${i}" tabindex="0" role="button" aria-haspopup="dialog" aria-label="${esc(`Open project: ${it.title || ''}`)}"${E('items.' + ix(s.items, it))}>
          <div class="card-media"${E(`items.${ix(s.items, it)}.image`, `items.${ix(s.items, it)}.imageAlt`)}>${it.image ? img(it.image, it.imageAlt || '') : '<div class="ph"></div>'}</div>
          <div class="card-body">
            <p class="meta">${esc([it.category, it.year].filter(Boolean).join(' · '))}</p>
            <h3${E(`items.${ix(s.items, it)}.title`)}>${esc(it.title)}</h3>
            ${it.summary ? `<p class="card-text"${E(`items.${ix(s.items, it)}.summary`)}>${esc(it.summary)}</p>` : ''}
            ${list(it.tags).length ? `<div class="tags"${E(`items.${ix(s.items, it)}.tags`)}>${it.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
          </div>
        </article>`).join('')}
      </div>`;
    },

    experience(s) {
      return `${head(s)}<ol class="timeline"${E('items')}>${visibleItems(s.items).map((it) => `<li${E('items.' + ix(s.items, it))}>
        <div class="tl-when">${esc(it.start)}${it.end ? ' — ' + esc(it.end) : ''}</div>
        <div class="tl-body">
          <h3>${esc(it.role)}${it.org ? ` <span class="at">· ${it.url ? `<a ${linkAttrs(it.url)}>${esc(it.org)}</a>` : esc(it.org)}</span>` : ''}</h3>
          ${it.location ? `<p class="meta">${esc(it.location)}</p>` : ''}
          <div class="prose">${md(it.description)}</div>
        </div></li>`).join('')}</ol>`;
    },

    skills(s) {
      const items = visibleItems(s.items);
      const groups = {};
      items.forEach((it) => (groups[it.group || ''] ||= []).push(it));
      if (s.style === 'bars') {
        return `${head(s)}<div class="skill-bars"${E('items', 'style')}>${items.map((it) => `<div class="bar"${E('items.' + ix(s.items, it))}><div class="bar-label"><span>${esc(it.name)}</span><span>${Number(it.level) || 0}%</span></div><div class="bar-track"><div class="bar-fill" style="--w:${Math.max(0, Math.min(100, Number(it.level) || 0))}%"></div></div></div>`).join('')}</div>`;
      }
      return `${head(s)}<div class="skill-groups"${E('items', 'style')}>${Object.entries(groups).map(([g, its]) => `<div class="skill-group">${g ? `<h3>${esc(g)}</h3>` : ''}<div class="tags lg">${its.map((it) => `<span${E('items.' + ix(s.items, it))}>${esc(it.name)}</span>`).join('')}</div></div>`).join('')}</div>`;
    },

    education(s) {
      const items = visibleItems(s.items);
      const cards = s.layout === 'cards';
      const initials = (t) => String(t || '').split(/\s+/).filter((w) => /^[A-Za-zÀ-ž]/.test(w) && !/^(of|the|and|for|de|la|du)$/i.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
      const cap = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 2 9l10 5 10-5z"/><path d="M6 11v5c1.6 1.5 3.6 2.3 6 2.3s4.4-.8 6-2.3v-5M22 9v5.5"/></svg>';
      const tag = cards ? 'div' : 'ol';
      return `${head(s)}<${tag} class="edu ${cards ? `edu-cards grid cols-${Number(s.columns) || 2}` : 'edu-list'}"${E('items', 'layout', 'columns')}>${items.map((it) => {
        const k = 'items.' + ix(s.items, it);
        const when = [it.start, it.end].filter(Boolean).map(esc).join(' — ');
        const school = it.school ? (it.url ? `<a ${linkAttrs(it.url)}>${esc(it.school)}</a>` : esc(it.school)) : '';
        const meta = [it.location, it.grade].filter(Boolean).map(esc).join(' · ');
        return `<${cards ? 'article' : 'li'} class="edu-item ${cards ? 'card' : ''}"${E(k)}>
          ${s.showLogos === false ? '' : `<div class="cert-logo edu-logo"${E(k + '.logo')}>${it.logo ? img(it.logo, it.school ? `${it.school} logo` : '') : (initials(it.school) ? `<span class="cert-mono" aria-hidden="true">${esc(initials(it.school))}</span>` : cap)}</div>`}
          <div class="edu-body">
            <h3${E(k + '.degree')}>${esc(it.degree)}${it.field ? `<span class="edu-field">${it.degree ? ', ' : ''}${esc(it.field)}</span>` : ''}</h3>
            ${school ? `<p class="edu-school"${E(k + '.school')}>${school}</p>` : ''}
            ${cards && when ? `<p class="meta edu-when-inline">${when}</p>` : ''}
            ${meta ? `<p class="meta">${meta}</p>` : ''}
            ${it.description ? `<div class="prose"${E(k + '.description')}>${md(it.description)}</div>` : ''}
          </div>
          ${!cards && when ? `<p class="edu-when">${when}</p>` : ''}
        </${cards ? 'article' : 'li'}>`;
      }).join('')}</${tag}>`;
    },

    text(s) {
      return `${head(s)}<div class="prose text-block"${E('body')}>${md(s.body)}</div>${buttonsHtml(s.buttons)}`;
    },

    contact(s, c) {
      const p = c.profile || {};
      return `<div class="contact card">
        ${head(s)}
        ${s.body ? `<div class="prose"${E('body')}>${md(s.body)}</div>` : ''}
        ${s.showEmail !== false && p.email ? `<a class="contact-email" href="mailto:${esc(p.email)}"${E('showEmail', 'profile.email')}>${esc(p.email)}</a>` : ''}
        ${s.showPhone && p.phone ? `<p class="meta"${E('showPhone', 'profile.phone')}>${esc(p.phone)}</p>` : ''}
        ${buttonsHtml(s.buttons)}
        ${s.showSocials !== false ? socialsHtml(p, 'socials center') : ''}
      </div>`;
    },
  };

  // ---------- footer ----------
  // The footer text from Site & SEO, followed by the "Built with Axifolio" credit, which isn't part of
  // the editable text. Older content had the credit inside the text, so a copy there is left out.
  const CREDIT = 'Built with Axifolio.';
  function footerHtml(site, p) {
    const text = String(site.footerText || '© {year} {name}.')
      .replace(/\s*Built with Axifolio( Pro)?\.?/gi, ' ').replace(/\s+/g, ' ').trim()
      .replace(/\{year\}/g, new Date().getFullYear()).replace(/\{name\}/g, p.name || '');
    const own = text ? md(text).replace(/^<p>|<\/p>$/g, '') : '';
    return `${own}${own ? (/[.!?…)]$/.test(text) ? ' ' : ' · ') : ''}<span class="footer-credit">${CREDIT}</span>`;
  }

  // ---------- theme ----------
  // Light / dark switch for visitors (Theme & style). Until a visitor picks a mode, the site follows their
  // device's light or dark setting. Their pick is kept in their own browser only (localStorage).
  const MODE_KEY = 'axf-mode';
  const darkQuery = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  const storedMode = () => { try { return localStorage.getItem(MODE_KEY); } catch { return null; } };
  function paletteFor(t) {
    const main = t.palette === 'custom' ? { ...PALETTES.paper, ...(t.custom || {}) } : (PALETTES[t.palette] || PALETTES.paper);
    if (!t.darkSwitch) return main;
    const mainDark = isDark(main.bg);
    const other = PALETTES[t.altPalette] && isDark(PALETTES[t.altPalette].bg) !== mainDark ? PALETTES[t.altPalette] : PALETTES[mainDark ? 'paper' : 'ink'];
    const wanted = storedMode() || (darkQuery && darkQuery.matches ? 'dark' : 'light');
    return (wanted === 'dark') === mainDark || !other ? main : other;
  }
  const MOON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';
  const SUN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>';
  const modeButton = () => {
    const dark = document.documentElement.dataset.dark === 'true';
    return { html: dark ? SUN : MOON, label: dark ? 'Switch to light mode' : 'Switch to dark mode' };
  };
  function applyTheme(c) {
    const t = c.theme || {};
    const pal = paletteFor(t);
    const r = document.documentElement.style;
    Object.entries(pal).forEach(([k, v]) => r.setProperty('--' + k, v));
    r.setProperty('--accent', t.accent || '#3b5bdb');
    r.setProperty('--accent-ink', contrastInk(t.accent || '#3b5bdb'));
    r.setProperty('--radius', (t.radius ?? 14) + 'px');
    r.setProperty('--maxw', (t.width || 1120) + 'px');
    r.setProperty('--font', fontStack(t.font || 'Inter'));
    r.setProperty('--font-head', fontStack(t.headingFont || t.font || 'Inter'));
    r.setProperty('--section-space', ({ compact: '64px', normal: '104px', airy: '144px' })[t.spacing || 'normal']);

    // Typography for each kind of text. Defaults match the original design.
    const n = (x, d) => (isNum(x) ? Number(x) : d);
    r.setProperty('--fs', n(t.baseSize, 17) / 16 + 'rem');
    r.setProperty('--lh', n(t.lineHeight, 1.65));
    r.setProperty('--para', n(t.paraSpacing, 1) + 'em');
    r.setProperty('--head-scale', n(t.headingScale, 100) / 100);
    r.setProperty('--head-weight', n(t.headingWeight, 600));
    r.setProperty('--head-track', n(t.headingTracking, -0.02) + 'em');
    r.setProperty('--head-lh', n(t.headingLineHeight, 1.15));
    r.setProperty('--head-case', t.headingCase || 'none');
    r.setProperty('--label-case', t.labelCase || 'uppercase');
    r.setProperty('--label-track', n(t.labelTracking, 0.14) + 'em');
    r.setProperty('--label-size', n(t.labelSize, 74) / 100 + 'em');
    r.setProperty('--nav-size', n(t.navSize, 15) / 16 + 'rem');
    r.setProperty('--nav-case', t.navCase || 'none');
    r.setProperty('--nav-track', n(t.navTracking, 0) + 'em');
    r.setProperty('--btn-case', t.buttonCase || 'none');
    r.setProperty('--btn-weight', n(t.buttonWeight, 600));
    r.setProperty('--btn-track', n(t.buttonTracking, 0) + 'em');
    Object.entries(MEASURES[t.textWidth] || MEASURES.normal).forEach(([k, v]) => r.setProperty(k, v));

    document.documentElement.dataset.dark = isDark(pal.bg) ? 'true' : 'false';
    document.documentElement.dataset.anim = t.animations === false ? 'off' : 'on';
    document.documentElement.dataset.style = t.style || 'classic';
    // Load every font in use: theme fonts + any per-section overrides.
    const used = [t.font || 'Inter', t.headingFont || t.font || 'Inter'];
    list(c.sections).forEach((s) => { if (s && s.visible !== false) used.push(s.headingFont, s.bodyFont); });
    const fams = [...new Set(used.map(cleanFont).filter(Boolean))]
      .map((f) => 'family=' + encodeURIComponent(f).replace(/%20/g, '+') + ':' + (FONT_AXES[f] || 'wght@400;500;600;700')).join('&');
    const href = `https://fonts.googleapis.com/css2?${fams}&display=swap`;
    const link = document.getElementById('font-link');
    if (link.getAttribute('href') !== href) link.setAttribute('href', href);
  }
  function hexRgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map((x) => x + x).join(''); const n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function lum(h) { const [r, g, b] = hexRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
  const isDark = (h) => lum(h) < 0.2;
  // Pick whichever text color reads better on the accent (WCAG contrast), not a fixed brightness cutoff.
  const contrastInk = (h) => { const L = lum(h); return (L + 0.05) / (0.0056 + 0.05) >= 1.05 / (L + 0.05) ? '#111111' : '#ffffff'; };

  // ---------- page ----------
  function render() {
    cleanup.forEach((fn) => fn()); cleanup = [];
    const c = content;
    const p = c.profile || {};
    const site = c.site || {};
    applyTheme(c);
    const withName = (s) => String(s || '').replace(/\{name\}/g, p.name || '').trim();
    document.title = withName(site.title) || p.name || 'Portfolio';
    document.documentElement.lang = /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(site.lang || '') ? site.lang : 'en';
    setMeta('description', withName(site.description) || p.tagline || '');
    const icon = document.querySelector('link[rel=icon]');
    icon.href = site.favicon ? safeUrl(site.favicon) : 'data:,';

    const sections = list(c.sections).filter((s) => s && s.visible !== false && SECTIONS[s.type]);
    const navItems = sections.filter((s) => s.type !== 'hero' && s.showInNav !== false && (s.navLabel || s.title));
    const navHtml = navItems.map((s) => `<a href="#${esc(s.id)}">${esc(s.navLabel || s.title)}</a>`).join('');
    const brand = site.logo ? img(site.logo, p.name, 'logo', 'loading="eager"') : `<span>${esc(site.brandText || p.name || '')}</span>`;

    app.innerHTML = `
      <a class="skip" href="#main">Skip to content</a>
      <header class="nav ${site.stickyNav === false ? '' : 'is-sticky'}">
        <div class="wrap nav-inner">
          <a class="brand" href="#top">${brand}</a>
          <button class="nav-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav"><span></span><span></span></button>
          <nav class="nav-links" id="site-nav" aria-label="Main">
            ${navHtml}
            ${p.resume && site.showResumeInNav !== false ? `<a class="btn btn-small btn-primary" ${linkAttrs(p.resume)}>${esc(site.resumeLabel || 'Résumé')}</a>` : ''}
          </nav>
          ${(c.theme || {}).darkSwitch ? `<button type="button" class="mode-toggle" aria-label="${modeButton().label}" title="${modeButton().label}">${modeButton().html}</button>` : ''}
        </div>
      </header>
      <main id="main"><span id="top"></span>
        ${sections.map((s, i) => `<section id="${esc(s.id)}" class="section section-${esc(s.type)} ${s.background === 'alt' ? 'bg-alt' : s.background === 'accent' ? 'bg-accent' : ''} ${i === 0 && s.type === 'hero' ? 'is-first' : ''} ${['left', 'center', 'right'].includes(s.align) ? 'align-' + s.align : ''}" data-section-id="${esc(s.id)}" style="${esc(sectionVars(s))}"${s.title && s.type !== 'hero' ? ` aria-label="${esc(s.title)}"` : ''}>
          <div class="wrap ${s.width === 'narrow' ? 'narrow' : s.width === 'wide' ? 'wide' : ''}">${safeRender(s, c)}</div>
        </section>`).join('')}
      </main>
      <footer class="footer"><div class="wrap footer-inner">
        <p>${footerHtml(site, p)}</p>
        ${socialsHtml(p)}
      </div></footer>
      <div class="modal" id="modal" hidden><div class="modal-backdrop" data-close></div><div class="modal-panel" role="dialog" aria-modal="true" aria-label="Details"><button class="modal-close" data-close aria-label="Close">×</button><div class="modal-content"></div></div></div>`;
    wire();
  }

  function safeRender(s, c) {
    try { return SECTIONS[s.type](s, c); }
    catch (e) { console.error(e); return isPreview ? `<p class="meta">Could not render “${esc(s.title || s.type)}”: ${esc(e.message)}</p>` : ''; }
  }

  function setMeta(name, val) {
    let m = document.querySelector(`meta[name="${name}"]`);
    if (!m) { m = document.createElement('meta'); m.name = name; document.head.appendChild(m); }
    m.content = val;
  }

  // ---------- interactions ----------
  // Scrolls to a section (smoothly, below the top menu: see scroll-padding in site.css). Pictures
  // that load on the way can push the section further down, so it checks where the section ended
  // up and scrolls again, a few times at most. Stops as soon as the visitor scrolls themselves.
  let scrollRun = 0;
  function scrollToSection(target) {
    const run = ++scrollRun;
    let tries = 0;
    const stop = () => { scrollRun++; };
    const opts = { passive: true, once: true };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) => window.addEventListener(ev, stop, opts));
    const settled = () => {
      if (run !== scrollRun || !document.contains(target)) return;
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const off = target.getBoundingClientRect().top - pad;
      const atBottom = Math.ceil(window.scrollY + innerHeight) >= document.documentElement.scrollHeight - 2;
      if (Math.abs(off) <= 4 || (off > 0 && atBottom) || ++tries > 5) return;
      target.scrollIntoView({ block: 'start' }); wait();
    };
    // 'scrollend' where the browser has it; otherwise wait until the page stops moving.
    const wait = () => {
      if ('onscrollend' in window) {
        const t = setTimeout(settled, 1500);
        window.addEventListener('scrollend', () => { clearTimeout(t); setTimeout(settled, 120); }, { once: true });
      } else {
        let y = -1; const poll = () => { if (run !== scrollRun) return; if (window.scrollY === y) settled(); else { y = window.scrollY; setTimeout(poll, 150); } }; setTimeout(poll, 150);
      }
    };
    target.scrollIntoView({ block: 'start' });
    wait();
  }
  // Opened with a section in the address (yoursite.com/#contact): the page is drawn after it loads,
  // too late for the browser's own jump, so scroll there now.
  function openFromHash() {
    if (isPreview || !location.hash) return;
    let id = location.hash.slice(1); try { id = decodeURIComponent(id); } catch { /* keep as is */ }
    const target = id && document.getElementById(id);
    if (target) requestAnimationFrame(() => scrollToSection(target));
  }

  function on(el, ev, fn, opts) { el.addEventListener(ev, fn, opts); cleanup.push(() => el.removeEventListener(ev, fn, opts)); }

  function wire() {
    const toggle = app.querySelector('.nav-toggle');
    const nav = app.querySelector('.nav');
    const links = nav.querySelector('.nav-links');
    // Full-screen menu (phones, or whenever the links don't fit): solid panel under the bar, page locked behind it.
    const setMenu = (open, { focus = false } = {}) => {
      if (open) {
        nav.style.setProperty('--nav-h', Math.max(0, nav.getBoundingClientRect().bottom) + 'px');
        // mark the section currently on screen
        const navH = nav.offsetHeight;
        let current = null;
        app.querySelectorAll('main section[id]').forEach((s) => { if (s.getBoundingClientRect().top <= navH + 80) current = s.id; });
        links.querySelectorAll('a[href^="#"]').forEach((a) => (a.getAttribute('href') === '#' + current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      }
      nav.classList.toggle('is-open', open);
      document.documentElement.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) links.querySelector('a, button')?.focus({ preventScroll: true });
      else if (focus) toggle.focus();
    };
    cleanup.push(() => document.documentElement.classList.remove('menu-open'));
    on(toggle, 'click', () => setMenu(!nav.classList.contains('is-open')));
    links.querySelectorAll('a').forEach((a) => on(a, 'click', () => setMenu(false)));
    on(document, 'keydown', (e) => {
      if (!nav.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); setMenu(false, { focus: true }); }
      if (e.key === 'Tab') { // keep focus in the open menu (toggle + links)
        const f = [toggle, ...[...links.querySelectorAll('a, button')].filter((x) => x.offsetParent !== null)];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    // Compact menu on phones, and whenever the links don't fit on one line (many sections, long labels, big text).
    const inner = nav.querySelector('.nav-inner');
    const fitNav = () => {
      nav.classList.remove('is-compact');
      const compact = innerWidth <= 760 || inner.scrollWidth > inner.clientWidth + 1;
      nav.classList.toggle('is-compact', compact);
      if (!compact && nav.classList.contains('is-open')) setMenu(false);
      else if (nav.classList.contains('is-open')) nav.style.setProperty('--nav-h', Math.max(0, nav.getBoundingClientRect().bottom) + 'px');
    };
    fitNav(); on(window, 'resize', fitNav); document.fonts?.ready.then(fitNav);
    // Light / dark switch: remember the visitor's pick; follow the device setting until they pick one.
    const modeBtn = nav.querySelector('.mode-toggle');
    if (modeBtn) {
      const paint = () => { const m = modeButton(); modeBtn.innerHTML = m.html; modeBtn.setAttribute('aria-label', m.label); modeBtn.title = m.label; };
      on(modeBtn, 'click', () => {
        const next = document.documentElement.dataset.dark === 'true' ? 'light' : 'dark';
        try { localStorage.setItem(MODE_KEY, next); } catch { /* private mode: works until the page closes */ }
        applyTheme(content); paint();
      });
      if (darkQuery) on(darkQuery, 'change', () => { if (!storedMode()) { applyTheme(content); paint(); } });
    }
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
    on(window, 'scroll', onScroll, { passive: true }); onScroll();

    // reveal
    if (document.documentElement.dataset.anim === 'on' && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
      app.querySelectorAll('.section .wrap > *, .card, .timeline li, figure').forEach((el) => { el.classList.add('reveal'); io.observe(el); });
      cleanup.push(() => io.disconnect());
    }

    // project filters + modal
    app.querySelectorAll('.section-projects').forEach((sec) => {
      const sData = content.sections.find((x) => x.id === sec.dataset.sectionId);
      const items = visibleItems(sData.items);
      sec.querySelectorAll('.chip').forEach((chip) => on(chip, 'click', () => {
        sec.querySelectorAll('.chip').forEach((c) => { c.classList.toggle('is-active', c === chip); c.setAttribute('aria-pressed', c === chip); });
        const f = chip.dataset.filter;
        sec.querySelectorAll('.project').forEach((card) => { card.hidden = f !== '*' && !card.dataset.tags.split('|').includes(f); });
      }));
      sec.querySelectorAll('.project').forEach((card) => {
        const open = () => openProject(items[+card.dataset.project]);
        on(card, 'click', open);
        on(card, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      });
    });

    const modal = app.querySelector('#modal');
    // Close buttons, including ones inside content added later (e.g. the PDF viewer's bar).
    on(modal, 'click', (e) => { if (e.target.closest('[data-close]')) closeModal(); });

    // Links within the page (#work, #contact…): scroll there in a way that still lands on the section
    // when pictures load on the way (see scrollToSection).
    on(app, 'click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || modal.contains(a) || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      let id = a.getAttribute('href').slice(1); try { id = decodeURIComponent(id); } catch { /* keep as is */ }
      const target = document.getElementById(id || 'top');
      if (!target) return;
      e.preventDefault();
      try { history.pushState(null, '', location.pathname + location.search + (id ? '#' + encodeURIComponent(id) : '')); } catch { /* file:// */ }
      scrollToSection(target);
      if (a.classList.contains('skip')) { if (!target.hasAttribute('tabindex')) target.tabIndex = -1; target.focus({ preventScroll: true }); }
    });

    // Links to PDFs (résumé, case studies…) open in an in-page viewer with a Close button,
    // instead of leaving the site. Ctrl/Cmd/Shift-click still opens them the normal way.
    on(app, 'click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || modal.contains(a) || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      let url; try { url = new URL(a.getAttribute('href'), location.href); } catch { return; }
      if (!/\.pdf$/i.test(url.pathname)) return;
      e.preventDefault();
      openPdf(a.getAttribute('href'), a.getAttribute('aria-label') || a.textContent.trim() || 'Document');
    });
    on(document, 'keydown', (e) => {
      if (modal.hidden) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') { // keep keyboard focus inside the open dialog
        const f = [...modal.querySelectorAll('a[href], button, [tabindex]:not([tabindex="-1"]), video, iframe')].filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  let lastFocus = null;
  function openModal(html, cls = '', label = 'Details') {
    const modal = app.querySelector('#modal');
    if (modal.hidden) lastFocus = document.activeElement;
    modal.className = 'modal ' + cls;
    modal.querySelector('.modal-panel').setAttribute('aria-label', label);
    modal.querySelector('.modal-content').innerHTML = html;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-close').focus();
  }
  function closeModal() {
    const modal = app.querySelector('#modal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.querySelector('.modal-content').innerHTML = ''; // stops videos / unloads PDFs
    document.body.style.overflow = '';
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  function openPdf(href, title) {
    const u = attrUrl(href);
    const file = decodeURIComponent(String(href).split(/[?#]/)[0].split('/').pop() || 'document.pdf');
    const ext = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
    const dl = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
    // Phones and some browsers can't show a PDF inside a page: offer open/download instead.
    const inline = navigator.pdfViewerEnabled !== false && !matchMedia('(hover: none) and (pointer: coarse)').matches;
    openModal(`<div class="pdf-viewer">
      <div class="pdf-bar">
        <p class="pdf-title" title="${esc(file)}">${esc(title)}</p>
        <div class="pdf-actions">
          <a class="pdf-act" href="${u}" download="${esc(file)}" aria-label="Download ${esc(title)}">${dl}<span>Download</span></a>
          <a class="pdf-act" href="${u}" target="_blank" rel="noopener" aria-label="Open ${esc(title)} in a new tab">${ext}<span>New tab</span></a>
          <button class="pdf-close" type="button" data-close aria-label="Close ${esc(title)}"><span aria-hidden="true">✕</span><span>Close</span></button>
        </div>
      </div>
      ${inline
        ? `<iframe class="pdf-frame" src="${u}#view=FitH" title="${esc(title)} (PDF)"></iframe>`
        : `<div class="pdf-fallback"><p>Your device can’t show the PDF here.</p><div class="btn-row"><a class="btn btn-primary" href="${u}" target="_blank" rel="noopener">Open PDF</a><a class="btn btn-secondary" href="${u}" download="${esc(file)}">Download</a></div></div>`}
    </div>`, 'modal-pdf', title);
    app.querySelector('#modal .pdf-close')?.focus();
  }

  function openProject(it) {
    if (!it) return;
    const imgs = [it.image, ...list(it.gallery).map((g) => (typeof g === 'string' ? g : g.image))].filter(Boolean);
    const links = visibleItems(it.links).filter((l) => l.url);
    if (it.link) links.unshift({ label: it.linkLabel || 'View project', url: it.link });
    openModal(`
      ${imgs[0] ? `<div class="modal-hero">${img(imgs[0], it.imageAlt || '', '', 'loading="eager"')}</div>` : ''}
      <div class="modal-body">
        <p class="meta">${esc([it.category, it.year, it.client].filter(Boolean).join(' · '))}</p>
        <h2>${esc(it.title)}</h2>
        ${list(it.tags).length ? `<div class="tags">${it.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
        <div class="prose">${md(it.description || it.summary)}</div>
        ${links.length ? `<div class="btn-row">${links.map((l, i) => `<a class="btn ${i ? 'btn-secondary' : 'btn-primary'}" ${linkAttrs(l.url)}>${esc(l.label || 'Link')}</a>`).join('')}</div>` : ''}
        ${imgs.length > 1 ? `<div class="modal-gallery">${imgs.slice(1).map((s, n) => img(s, `${it.title || 'Project'} — image ${n + 2}`)).join('')}</div>` : ''}
      </div>`, 'modal-project', it.title || 'Project');
  }

  // ---------- boot ----------
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.type === 'axf-preview') {
      // The editor can send before its content has loaded (e.g. still on the sign-in screen).
      if (!e.data.content || !Array.isArray(e.data.content.sections)) return;
      const y = window.scrollY;
      content = e.data.content;
      render();
      window.scrollTo(0, y);
      drawHighlight(true);
    }
    if (e.data.type === 'axf-scroll-to') {
      document.getElementById(e.data.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (e.data.type === 'axf-ping' && isPreview && content) parent.postMessage({ type: 'axf-ready' }, location.origin);
    if (e.data.type === 'axf-highlight') { highlight = e.data.key || e.data.section ? e.data : null; drawHighlight(true); }
  });

  // ---------- editor highlight (preview only) ----------
  // Finds the element showing the field being edited (most specific match first, e.g.
  // "items.2.title" → "items.2" → "items"), outlines it with a label and scrolls it into view.
  let highlight = null, hlFade = null;
  const IMAGE_KEYS = /^(imageSize|imageRatio|imageFit|imageFocus)$/;
  function findTarget(h) {
    const root = h.section ? document.querySelector(`[data-section-id="${CSS.escape(h.section)}"]`) : document;
    if (!root) return { el: null };
    if (h.key) {
      const parts = h.key.split('.');
      if (IMAGE_KEYS.test(parts[0])) parts.splice(0, 1, 'image');
      for (let n = parts.length; n > 0; n--) {
        const k = parts.slice(0, n).join('.');
        const tries = [k]; if (k === 'image' && h.section) tries.push('items');
        for (const t of tries) {
          const hit = [...root.querySelectorAll(`[data-edit~="${CSS.escape(t)}"]`)].find((x) => x.getClientRects().length && !x.closest('[hidden]'));
          if (hit) return { el: hit, exact: n === parts.length };
        }
      }
    }
    return { el: h.section ? root : null, exact: !h.key };
  }
  function drawHighlight(scroll) {
    if (!isPreview) return;
    let box = document.getElementById('axf-hl');
    clearTimeout(hlFade);
    // Hidden boxes collapse to 0×0 so a stale box never widens the page (e.g. after switching to phone size).
    const hide = () => { if (!box) return; box.classList.remove('on'); hlFade = setTimeout(() => Object.assign(box.style, { width: '0px', height: '0px' }), 220); };
    if (!highlight) { hide(); return; }
    const { el, exact } = findTarget(highlight);
    if (!el) { hide(); return; }
    if (!box) {
      box = Object.assign(document.createElement('div'), { id: 'axf-hl', className: 'axf-hl' });
      box.setAttribute('aria-hidden', 'true');
      box.innerHTML = '<span class="axf-hl-tag"></span>';
      document.body.appendChild(box);
    }
    // Text blocks: hug the actual text instead of the full-width box.
    let r = el.getBoundingClientRect();
    if (el.matches('h1, h2, h3, p, .lead, .section-sub, .eyebrow')) { const rg = document.createRange(); rg.selectNodeContents(el); const t = rg.getBoundingClientRect(); if (t.width && t.height) r = t; }
    const pad = el.matches('section') ? 0 : 6;
    Object.assign(box.style, { top: r.top + scrollY - pad + 'px', left: Math.max(2, r.left + scrollX - pad) + 'px', width: Math.min(r.width + pad * 2, document.documentElement.clientWidth - 4) + 'px', height: r.height + pad * 2 + 'px' });
    const label = highlight.label || (el.matches('section') ? (el.getAttribute('aria-label') || 'This section') : '');
    const note = highlight.empty ? (exact ? 'empty' : 'empty — not shown on the site yet') : '';
    box.querySelector('.axf-hl-tag').textContent = [label, note].filter(Boolean).join(' · ') || 'Editing';
    box.classList.toggle('is-section', el.matches('section'));
    box.classList.toggle('tag-in', r.top + scrollY - pad < 34);
    box.classList.toggle('is-missing', !!note);
    box.classList.add('on');
    if (scroll) {
      const vh = innerHeight, navH = document.querySelector('.nav.is-sticky')?.offsetHeight || 0;
      const fits = r.height < vh - navH - 40;
      if (r.top < navH + 10 || r.bottom > vh - 10) {
        const y = scrollY + r.top - (fits ? (vh - r.height) / 2 : navH + 24);
        scrollTo({ top: Math.max(0, y), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    }
    if (highlight.flash) hlFade = setTimeout(() => { highlight = null; drawHighlight(false); }, 1600);
  }
  if (isPreview) addEventListener('resize', () => drawHighlight(false));

  fetch('content.json?v=' + Date.now(), { cache: 'no-store' })
    .then((r) => { if (!r.ok) throw new Error('content.json not found'); return r.json(); })
    .then((data) => { if (!content) { content = data; render(); openFromHash(); } if (isPreview) parent.postMessage({ type: 'axf-ready' }, location.origin); })
    .catch((err) => { app.innerHTML = `<div class="boot">Could not load content: ${esc(err.message)}</div>`; });
})();
