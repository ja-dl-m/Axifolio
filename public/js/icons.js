/* Link icons and social / professional networks, shared by the site (js/site.js) and the editor.
   Every icon is drawn on a 24×24 grid. Brand marks are filled; general icons are outlined.
   A network sets the default icon, label and the start of the web address. */
(function () {
  const S = (d) => `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
  const T = (txt, size = 9.5) => `<text x="12" y="${12 + size * 0.36}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${size}" fill="currentColor" stroke="none">${txt}</text>`;

  const icons = {
    // ---- general (outlined) ----
    website:   { name: 'Globe / website', svg: S('<circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c2.5 2.6 3.8 5.7 3.8 9.2s-1.3 6.6-3.8 9.2c-2.5-2.6-3.8-5.7-3.8-9.2S9.5 5.4 12 2.8z"/>') },
    link:      { name: 'Link', svg: S('<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>') },
    email:     { name: 'Email', svg: S('<rect x="2.8" y="5" width="18.4" height="14" rx="2.4"/><path d="m3.5 6.5 8.5 6.3 8.5-6.3"/>') },
    phone:     { name: 'Phone', svg: S('<path d="M21 16.5v3a2 2 0 0 1-2.2 2A18.8 18.8 0 0 1 2.5 5.2 2 2 0 0 1 4.5 3h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.5 10.8a15 15 0 0 0 4.7 4.7l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>') },
    chat:      { name: 'Chat / message', svg: S('<path d="M20.5 11.6a8.4 8.4 0 0 1-12.2 7.5L3.5 20.5l1.4-4.6A8.4 8.4 0 1 1 20.5 11.6z"/>') },
    calendar:  { name: 'Calendar / booking', svg: S('<rect x="3" y="4.5" width="18" height="16.5" rx="2.4"/><path d="M3 9.5h18M8 2.8v3.4M16 2.8v3.4"/><path d="M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2"/>') },
    location:  { name: 'Location', svg: S('<path d="M19.5 10.2c0 5.5-7.5 11.3-7.5 11.3s-7.5-5.8-7.5-11.3a7.5 7.5 0 0 1 15 0z"/><circle cx="12" cy="10.2" r="2.7"/>') },
    document:  { name: 'Document / CV', svg: S('<path d="M14 2.8H6.6A1.8 1.8 0 0 0 4.8 4.6v14.8a1.8 1.8 0 0 0 1.8 1.8h10.8a1.8 1.8 0 0 0 1.8-1.8V7.2z"/><path d="M14 2.8v4.4h4.4M8.5 12.5h7M8.5 16h7"/>') },
    briefcase: { name: 'Briefcase / work', svg: S('<rect x="2.8" y="7" width="18.4" height="13.2" rx="2.2"/><path d="M8.5 7V5.2a1.8 1.8 0 0 1 1.8-1.8h3.4a1.8 1.8 0 0 1 1.8 1.8V7M2.8 12.5h18.4"/>') },
    book:      { name: 'Book / publications', svg: S('<path d="M12 6.5c-1.8-1.5-4.6-2.3-8.5-2.3v14c3.9 0 6.7.8 8.5 2.3 1.8-1.5 4.6-2.3 8.5-2.3v-14c-3.9 0-6.7.8-8.5 2.3zM12 6.5v14"/>') },
    pen:       { name: 'Pen / blog', svg: S('<path d="M15.5 4.5 19.5 8.5 8.5 19.5H4.5v-4z"/><path d="m13.5 6.5 4 4"/>') },
    rss:       { name: 'Newsletter / RSS', svg: S('<path d="M4.5 11a8.5 8.5 0 0 1 8.5 8.5M4.5 4.5a15 15 0 0 1 15 15"/><circle cx="5.5" cy="18.5" r="1.3" fill="currentColor"/>') },
    camera:    { name: 'Camera / photography', svg: S('<path d="M3 8.6a1.8 1.8 0 0 1 1.8-1.8h2.4l1.6-2.4h6.4l1.6 2.4h2.4A1.8 1.8 0 0 1 21 8.6v9.6a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 18.2z"/><circle cx="12" cy="13.2" r="3.6"/>') },
    video:     { name: 'Video / film', svg: S('<rect x="2.8" y="6" width="13" height="12" rx="2.2"/><path d="m15.8 10.5 5.4-3.2v9.4l-5.4-3.2"/>') },
    mic:       { name: 'Microphone / podcast', svg: S('<rect x="9" y="2.8" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.7M8.5 21.2h7"/>') },
    music:     { name: 'Music', svg: S('<path d="M9 18V5.5l11-2v12"/><circle cx="6.5" cy="18" r="2.6"/><circle cx="17.5" cy="15.5" r="2.6"/>') },
    code:      { name: 'Code', svg: S('<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15"/>') },
    palette:   { name: 'Art / palette', svg: S('<path d="M12 3a9 9 0 0 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.8-1.7h2.1A4.3 4.3 0 0 0 21 11 8.6 8.6 0 0 0 12 3z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="7" r="1" fill="currentColor"/><circle cx="14.5" cy="7" r="1" fill="currentColor"/>') },
    shop:      { name: 'Shop / store', svg: S('<path d="M5 7.5h14l-1 12.2a1.6 1.6 0 0 1-1.6 1.5H7.6A1.6 1.6 0 0 1 6 19.7z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>') },
    education: { name: 'Graduation cap', svg: S('<path d="M12 4 2 9l10 5 10-5z"/><path d="M6 11v5c1.6 1.5 3.6 2.3 6 2.3s4.4-.8 6-2.3v-5M22 9v5.5"/>') },
    award:     { name: 'Award', svg: S('<circle cx="12" cy="9" r="6"/><path d="m8.6 13.8-1.6 7.2 5-2.6 5 2.6-1.6-7.2"/>') },
    heart:     { name: 'Heart / support', svg: S('<path d="M20.8 8.6a5 5 0 0 0-8.8-3.2 5 5 0 0 0-8.8 3.2c0 5.6 8.8 11 8.8 11s8.8-5.4 8.8-11z"/>') },
    coffee:    { name: 'Coffee / tip jar', svg: S('<path d="M4 8.5h12.5v6a5.5 5.5 0 0 1-5.5 5.5h-1.5A5.5 5.5 0 0 1 4 14.5z"/><path d="M16.5 10h1.8a2.7 2.7 0 0 1 0 5.4h-1.8M7.5 2.8v2.4M11 2.8v2.4"/>') },
    users:     { name: 'Community / team', svg: S('<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20.2a6.2 6.2 0 0 1 12.4 0"/><path d="M16 4.8a3.4 3.4 0 0 1 0 6.4M18 14.3a6.2 6.2 0 0 1 3.2 5.9"/>') },

    // ---- brands (filled) ----
    linkedin:  { name: 'LinkedIn', svg: '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V21H9z"/>' },
    github:    { name: 'GitHub', svg: '<path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/>' },
    gitlab:    { name: 'GitLab', svg: '<path d="M12 21.4 2.4 14.4a.8.8 0 0 1-.3-.9L3.2 10l2.2-6.7a.4.4 0 0 1 .8 0L8.4 10h7.2l2.2-6.7a.4.4 0 0 1 .8 0L20.8 10l1.1 3.5a.8.8 0 0 1-.3.9z"/>' },
    stackoverflow: { name: 'Stack Overflow', svg: '<path d="M17.5 21H4.2v-6.3H2.3V23h17.1v-8.3h-1.9z"/>' + S('<path d="M7 18.2h9M7.4 14.4l8.9 1.2M8.3 10.4l8.6 2.6M10 6.6l7.8 4.4M12.8 3.2l6.4 6.2"/>') },
    codepen:   { name: 'CodePen', svg: S('<path d="m12 2.8 9.2 6v6.4L12 21.2l-9.2-6V8.8z"/><path d="M12 21.2v-6M21.2 8.8 12 15.2 2.8 8.8M2.8 15.2 12 8.8l9.2 6.4M12 2.8v6"/>') },
    kaggle:    { name: 'Kaggle', svg: '<path d="M18.3 23.4c0 .3-.1.4-.4.4h-2.8c-.2 0-.3-.1-.5-.3l-4.4-5.6-1.2 1.2v4.3c0 .3-.1.4-.4.4H6.4c-.3 0-.4-.1-.4-.4V.6c0-.3.1-.4.4-.4h2.2c.3 0 .4.1.4.4v14.1l6.1-6.2c.2-.2.4-.3.6-.3h2.9c.2 0 .3.1.3.3 0 .1 0 .2-.1.3l-6.4 6.2 6.7 8.1z"/>' },
    behance:   { name: 'Behance', svg: '<path d="M8.2 11.4c.9-.4 1.4-1.1 1.4-2.2C9.6 7 8 6 5.9 6H1v12h5.1c2.2 0 4.2-1 4.2-3.5 0-1.5-.7-2.7-2.1-3.1zM3.3 8h2.2c.8 0 1.6.2 1.6 1.2 0 .9-.6 1.2-1.4 1.2H3.3zm2.5 8H3.3v-3.3h2.6c1 0 1.7.4 1.7 1.6s-.8 1.7-1.8 1.7zM15 3.1h5.6v1.5H15zM23 13.4c0-2.8-1.6-5.1-4.6-5.1-2.9 0-4.8 2.2-4.8 5 0 2.9 1.8 4.9 4.8 4.9 2.2 0 3.7-1 4.4-3.2h-2.3c-.3.8-1.2 1.2-2 1.2-1.6 0-2.4-.9-2.4-2.4h6.8zm-6.8-1.2c.1-1.3 1-2.1 2.2-2.1 1.3 0 2 .8 2.1 2.1z"/>' },
    dribbble:  { name: 'Dribbble', svg: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.6 4.6a8.4 8.4 0 0 1 1.9 5.2c-2.8-.6-5.3-.5-7.4 0l-.6-1.4c2.4-1 4.6-2.3 6.1-3.8zM12 3.6c2 0 3.9.7 5.4 1.9-1.4 1.4-3.4 2.6-5.6 3.5-1-1.9-2.2-3.6-3.4-5 1.1-.3 2.3-.4 3.6-.4zM6.8 4.8c1.3 1.4 2.4 3.1 3.4 5-2.6.8-5.4 1.2-7 1.2.5-2.6 1.8-4.8 3.6-6.2zM3.5 12.6c1.9 0 5.2-.4 7.7-1.3l.6 1.3c-3.1 1.1-5.7 3.2-7 5.6a8.4 8.4 0 0 1-1.3-5.6zm2.4 6.8c1.2-2.3 3.6-4.2 6.5-5.2 1 2.6 1.6 5.2 1.8 6.9a8.4 8.4 0 0 1-8.3-1.7zm9.9.9c-.3-1.8-.8-4.2-1.7-6.6 1.9-.4 4.1-.4 6.4.1a8.4 8.4 0 0 1-4.7 6.5z"/>' },
    figma:     { name: 'Figma', svg: '<path d="M8.7 2h3.3v6.6H8.7a3.3 3.3 0 0 1 0-6.6zM12 2h3.3a3.3 3.3 0 0 1 0 6.6H12zM8.7 8.7H12v6.6H8.7a3.3 3.3 0 0 1 0-6.6zM8.7 15.4H12v3.3a3.3 3.3 0 1 1-3.3-3.3z"/><circle cx="15.3" cy="12" r="3.3"/>' },
    instagram: { name: 'Instagram', svg: '<g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.2"/></g><circle cx="17.4" cy="6.6" r="1.25"/>' },
    pinterest: { name: 'Pinterest', svg: '<path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.4 1.8-2.4.8 0 1.2.6 1.2 1.4 0 .8-.5 2.1-.8 3.3-.2 1 .5 1.8 1.5 1.8 1.8 0 3.2-1.9 3.2-4.7 0-2.4-1.8-4.2-4.3-4.2-2.9 0-4.6 2.2-4.6 4.4 0 .9.3 1.8.8 2.3.1.1.1.2.1.3l-.3 1.2c0 .2-.2.2-.4.1-1.3-.6-2.1-2.5-2.1-4 0-3.3 2.4-6.3 6.9-6.3 3.6 0 6.4 2.6 6.4 6 0 3.6-2.3 6.5-5.4 6.5-1.1 0-2.1-.6-2.4-1.2l-.7 2.5c-.2.9-.9 2.1-1.3 2.8A10 10 0 1 0 12 2z"/>' },
    youtube:   { name: 'YouTube', svg: '<path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15V9l5.8 3z"/>' },
    vimeo:     { name: 'Vimeo', svg: '<path d="M23 7.2c-.1 2.1-1.6 5-4.5 8.8-3 3.9-5.5 5.8-7.6 5.8-1.3 0-2.4-1.2-3.3-3.6L5.8 11.6C5.1 9.2 4.4 8 3.7 8c-.2 0-.7.3-1.6.9L1 7.8l3-2.7c1.4-1.2 2.4-1.8 3.1-1.9 1.6-.2 2.6 1 3 3.3.4 2.6.7 4.1.8 4.7.5 2.1 1 3.2 1.6 3.2.4 0 1.1-.7 2-2.1.9-1.4 1.4-2.5 1.4-3.2.1-1.2-.4-1.8-1.4-1.8-.5 0-1 .1-1.5.3 1-3.3 2.9-4.9 5.7-4.8 2.1.1 3.1 1.4 3 4z"/>' },
    tiktok:    { name: 'TikTok', svg: '<path d="M16.6 2h-3.4v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.4 6.4 0 1 0 5.4 6.3V8.6a8 8 0 0 0 4.7 1.5V6.7a4.7 4.7 0 0 1-4.7-4.7z"/>' },
    spotify:   { name: 'Spotify', svg: S('<circle cx="12" cy="12" r="9.5"/><path d="M7 9.6c3.4-1 7.2-.7 10.2.9M7.6 12.8c2.8-.7 5.7-.4 8.1.9M8.2 15.8c2.2-.5 4.3-.3 6.1.6"/>') },
    medium:    { name: 'Medium', svg: '<path d="M13.5 12a6.75 6.75 0 1 1-13.5 0 6.75 6.75 0 0 1 13.5 0zm7.4 0c0 3.5-1.5 6.3-3.4 6.3s-3.4-2.8-3.4-6.3 1.5-6.3 3.4-6.3 3.4 2.8 3.4 6.3zM24 12c0 3.1-.5 5.7-1.2 5.7s-1.2-2.6-1.2-5.7.5-5.7 1.2-5.7S24 8.9 24 12z"/>' },
    substack:  { name: 'Substack', svg: '<path d="M21.5 6H2.5V3.4h19zM2.5 8.4v2.6h19V8.4zm0 5V22l9.5-5.3 9.5 5.3v-8.6z"/>' },
    x:         { name: 'X (Twitter)', svg: '<path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.5z"/>' },
    threads:   { name: 'Threads', svg: S('<path d="M16 12a4 4 0 1 1-1.2-2.8"/><path d="M16 8.2v5.3a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.6 7.2"/>') },
    bluesky:   { name: 'Bluesky', svg: '<path d="M6 3.6c2.5 1.9 5.2 5.7 6 7.8.8-2.1 3.5-5.9 6-7.8 1.8-1.3 4.8-2.4 4.8.9 0 .7-.4 5.5-.6 6.3-.8 2.8-3.6 3.5-6.2 3.1 4.5.8 5.6 3.3 3.2 5.8-4.7 4.8-6.7-1.2-7.2-2.7l-.1-.3-.1.3c-.5 1.5-2.5 7.5-7.2 2.7-2.5-2.5-1.3-5 3.2-5.8-2.6.4-5.4-.3-6.2-3.1C1.6 9.9 1.2 5.2 1.2 4.5c0-3.3 3-2.2 4.8-.9z"/>' },
    mastodon:  { name: 'Mastodon', svg: '<path fill-rule="evenodd" d="M21.3 8.6c0-4.3-2.8-5.6-2.8-5.6C17.1 2.3 14.6 2 12 2h-.1c-2.6 0-5.1.3-6.5 1 0 0-2.8 1.3-2.8 5.6v3.4c.1 4.2.8 8.3 4.7 9.4 1.8.5 3.3.6 4.6.5 2.2-.1 3.5-.8 3.5-.8l-.1-1.6s-1.6.5-3.4.4c-1.8-.1-3.6-.2-3.9-2.4v-.6s1.7.4 3.9.5c1.3.1 2.6-.1 3.9-.2 2.5-.3 4.6-1.8 4.9-3.2.4-2.2.4-5.4.4-5.4zm-3.3 5.6h-2.1V9c0-1.1-.5-1.6-1.4-1.6-1 0-1.5.6-1.5 1.9v2.8h-2V9.3c0-1.3-.5-1.9-1.5-1.9-.9 0-1.4.5-1.4 1.6v5.2H6V8.8c0-1.1.3-2 .8-2.6.6-.7 1.4-1 2.3-1 1.1 0 2 .4 2.5 1.3l.5.9.5-.9c.5-.9 1.4-1.3 2.5-1.3.9 0 1.7.3 2.3 1 .6.6.8 1.5.8 2.6z"/>' },
    facebook:  { name: 'Facebook', svg: '<path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/>' },
    whatsapp:  { name: 'WhatsApp', svg: S('<path d="M20.5 11.6a8.4 8.4 0 0 1-12.2 7.5L3.5 20.5l1.4-4.6A8.4 8.4 0 1 1 20.5 11.6z"/>') + '<path d="M9.2 7.6c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.5.8 1.1 1.4 1.9 1.9.2.1.4.1.5 0l.6-.7c.2-.2.3-.2.5-.1l1.6.7c.2.1.3.2.3.4 0 .9-.7 1.7-1.6 1.8-2.6.3-6.1-3.1-5.8-5.8.1-.9.6-1.5 1.4-1.5z"/>' },
    telegram:  { name: 'Telegram', svg: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM5.6 11.7l11.5-4.5c.5-.2 1 .1.8.9l-2 9.3c-.1.7-.5.8-1.1.5l-3-2.2-1.5 1.4c-.2.2-.3.3-.6.3l.2-3.1 5.6-5c.2-.2 0-.3-.4-.1l-6.9 4.3-3-.9c-.6-.2-.6-.6.2-.9z"/>' },
    scholar:   { name: 'Google Scholar', svg: '<path d="M12 2.5 1 10h4.3a7 7 0 0 0-.3 2 7 7 0 0 0 14 0 7 7 0 0 0-.3-2H23z"/>' },
    orcid:     { name: 'ORCID', svg: S('<circle cx="12" cy="12" r="9.5"/>') + T('iD', 9) },
    researchgate: { name: 'ResearchGate', svg: S('<rect x="2.8" y="2.8" width="18.4" height="18.4" rx="3"/>') + T('RG', 8.5) },
    imdb:      { name: 'IMDb', svg: S('<rect x="1.8" y="6" width="20.4" height="12" rx="2.2"/>') + T('IMDb', 7) },
  };

  // Networks, grouped for the picker. url = what to pre-fill in the address box.
  const P = (name, group, icon, url, hint) => ({ name, group, icon, url, hint });
  const platforms = {
    linkedin:  P('LinkedIn', 'Professional', 'linkedin', 'https://www.linkedin.com/in/', 'linkedin.com/in/your-name'),
    website:   P('Website', 'Professional', 'website', 'https://', 'Your own site'),
    email:     P('Email', 'Professional', 'email', 'mailto:', 'mailto:you@example.com'),
    phone:     P('Phone', 'Professional', 'phone', 'tel:', 'tel:+15551234567'),
    calendar:  P('Book a call (Calendly, Cal.com…)', 'Professional', 'calendar', 'https://calendly.com/', 'Your booking page'),
    resume:    P('Résumé / CV', 'Professional', 'document', 'uploads/', 'A PDF you uploaded, or a link'),

    github:    P('GitHub', 'Code & data', 'github', 'https://github.com/'),
    gitlab:    P('GitLab', 'Code & data', 'gitlab', 'https://gitlab.com/'),
    stackoverflow: P('Stack Overflow', 'Code & data', 'stackoverflow', 'https://stackoverflow.com/users/'),
    codepen:   P('CodePen', 'Code & data', 'codepen', 'https://codepen.io/'),
    kaggle:    P('Kaggle', 'Code & data', 'kaggle', 'https://www.kaggle.com/'),

    behance:   P('Behance', 'Design & visual', 'behance', 'https://www.behance.net/'),
    dribbble:  P('Dribbble', 'Design & visual', 'dribbble', 'https://dribbble.com/'),
    figma:     P('Figma Community', 'Design & visual', 'figma', 'https://www.figma.com/@'),
    instagram: P('Instagram', 'Design & visual', 'instagram', 'https://www.instagram.com/'),
    pinterest: P('Pinterest', 'Design & visual', 'pinterest', 'https://www.pinterest.com/'),

    youtube:   P('YouTube', 'Video, audio & film', 'youtube', 'https://www.youtube.com/@'),
    vimeo:     P('Vimeo', 'Video, audio & film', 'vimeo', 'https://vimeo.com/'),
    tiktok:    P('TikTok', 'Video, audio & film', 'tiktok', 'https://www.tiktok.com/@'),
    spotify:   P('Spotify', 'Video, audio & film', 'spotify', 'https://open.spotify.com/'),
    soundcloud: P('SoundCloud', 'Video, audio & film', 'music', 'https://soundcloud.com/'),
    podcast:   P('Podcast', 'Video, audio & film', 'mic', 'https://'),
    imdb:      P('IMDb', 'Video, audio & film', 'imdb', 'https://www.imdb.com/name/'),

    medium:    P('Medium', 'Writing & research', 'medium', 'https://medium.com/@'),
    substack:  P('Substack', 'Writing & research', 'substack', 'https://', 'yourname.substack.com'),
    blog:      P('Blog', 'Writing & research', 'pen', 'https://'),
    scholar:   P('Google Scholar', 'Writing & research', 'scholar', 'https://scholar.google.com/citations?user='),
    orcid:     P('ORCID', 'Writing & research', 'orcid', 'https://orcid.org/'),
    researchgate: P('ResearchGate', 'Writing & research', 'researchgate', 'https://www.researchgate.net/profile/'),

    x:         P('X (Twitter)', 'Social', 'x', 'https://x.com/'),
    threads:   P('Threads', 'Social', 'threads', 'https://www.threads.net/@'),
    bluesky:   P('Bluesky', 'Social', 'bluesky', 'https://bsky.app/profile/'),
    mastodon:  P('Mastodon', 'Social', 'mastodon', 'https://', 'mastodon.social/@you'),
    facebook:  P('Facebook', 'Social', 'facebook', 'https://www.facebook.com/'),

    whatsapp:  P('WhatsApp', 'Messaging', 'whatsapp', 'https://wa.me/', 'wa.me/15551234567'),
    telegram:  P('Telegram', 'Messaging', 'telegram', 'https://t.me/'),

    shop:      P('Shop', 'Other', 'shop', 'https://'),
    support:   P('Tip jar (Ko-fi, Buy Me a Coffee…)', 'Other', 'coffee', 'https://'),
    custom:    P('Other link', 'Other', 'link', 'https://'),
  };

  window.AXF_ICONS = { icons, platforms };
})();
