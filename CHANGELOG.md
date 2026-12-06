# Changelog

Notable changes to Axifolio. To update, download the new version and copy your `data` folder into it.

## 1.0.0 (2026-12)

First release.

- **Editor:** visual editor with a live preview. It covers 8 section types, 2 design styles, 4 palettes plus custom colors, fonts and text sizes, a media library, automatic backups (last 30), JSON export and import, and undo/redo.
- **Publishing:** **Download my website** (.zip) for any free static host, plus `npm run export`. Anything you hide is left out of the published site.
- **Link previews and search engines:** the published page has your real title, description and preview picture built in, so shared links look right on LinkedIn, WhatsApp, Slack, Facebook and X. It also includes a short text version for search engines and visitors without JavaScript, a 404 page, robots.txt and, once you add your site's address, a sitemap.
- **Get started checklist:** the editor opens on a short first-run checklist (password, profile, sample pictures, look, download, site address) that ticks itself off.
- **Resizable editor:** drag the borders between the sidebar, the editing panel and the preview. The widths are remembered.
- **Footer credit:** "Built with Axifolio." always follows your footer text and isn't part of the editable text.
- **Light / dark switch:** an optional sun/moon button for visitors, with a second palette for the other mode. It follows the visitor's device until they pick.
- **Menu links land on their section**, even while pictures are still loading, and a shared link like `yoursite.com/#contact` opens at that section.
- **Web-sized photos:** uploaded photos are shrunk to at most 2400 px and saved again, which keeps the site fast and removes hidden photo data such as GPS location.
- **Windows app window:** an on/off switch, **Open editor** and **View site** buttons, status, addresses and your content folder.
- **Privacy:** everything stays in the `data` folder on your computer. No accounts, tracking or update checks. The editor only opens on the computer Axifolio runs on; online, only the site is served (editing your live site is part of Axifolio Pro).
- **Security:**
  - The editor lives at a private address (never `/admin`), or a fixed one you choose with `ADMIN_PATH`.
  - Passwords are hashed (scrypt) and at least 10 characters.
  - Sign-in is rate-limited, and you're signed out after 30 minutes without activity.
  - A Content-Security-Policy is in place, and uploads are checked against their file type.
- **Developers:** `npm test` runs a full check of the site, editor, security and **Download my website** in a temporary data folder.
- **Mac:** `Start Axifolio.command` is included but not yet tested on a Mac.
