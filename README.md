# Axifolio

Axifolio is a free, open-source starter for a personal portfolio website with a built-in visual editor. Everything on the site is edited in the built-in editor. Changes show in a live preview as you type and go live when you click **Save**.

- **No dependencies, no build step.** You only need Node.js 18 or newer.
- **Made to be changed.** Plain JavaScript and CSS, one file per job, with comments. Add your own sections, styles, palettes and fonts (see [Make it your own](#make-it-your-own)).
- **Free to publish.** Download the finished site as a .zip and put it on any free static host.

Licensed under the [MIT License](LICENSE).

## Get started (no coding needed)

It takes about 5 minutes the first time.

### 1. Install Node.js (one time only)

Axifolio runs on Node.js, a free program. Download the **LTS** version from [nodejs.org](https://nodejs.org/en/download) and install it with the default options. If you already have Node.js 18 or newer, skip this step.

### 2. Download Axifolio

On this GitHub page, click the green **Code** button → **Download ZIP**. Then unzip it:

- **Windows:** right-click the file → **Extract All…** → **Extract**.
- **Mac:** double-click the file.

Move the unzipped folder somewhere you'll find it again, such as Documents.

### 3. Start it

Open the folder and double-click:

- **Windows:** `Start Axifolio.bat`. If Windows shows "Windows protected your PC", click **More info** → **Run anyway**.
- **Mac:** `Start Axifolio.command`. The first time, macOS may block it: right-click the file → **Open** → **Open**.

Your browser opens the editor.

- **Windows:** the Axifolio window opens. It shows whether the editor is running, its addresses and your content folder, with an **on/off switch** and **Open editor** / **View site** buttons. Keep it open while you work; when you're done, save your work and close it.
  The editor only opens from this window's **Open editor** button. It gets a new private address every time you start, so typing `/admin` in a browser won't reach it, and neither will an old bookmark.
- **Mac:** a small window opens. **Keep it open while you work**, and close it when you're done.

> **Mac users:** the Mac start file hasn't been tested on a Mac yet. If it doesn't work, open Terminal in the Axifolio folder and run `node server.js --open`, and please [open an issue](https://github.com/ja-dl-m/Axifolio/issues) so it can be fixed.

### 4. Sign in and edit

Sign in with the password **`admin123`**. It only works on your own computer. Then:

1. Go to **Settings** and set your own password.
2. Replace the sample content (Your Name, Sample Banking App…) with your own, starting with **Profile**.
3. Click **Save**. To see the site the way visitors will, click **View site**.
4. When you're ready, open **Publish** at the bottom of the sidebar to download your site and put it online for free.

The editor opens on **Get started**, a short checklist of these steps that ticks itself off as you go. Hide it once you're done; **Settings** brings it back.

Next time, just double-click the start file again. Everything you saved is kept in the `data` folder.

### Updating to a new version

[CHANGELOG.md](CHANGELOG.md) lists what changed in each version. To update:

1. Close the Axifolio window (stop the editor).
2. **Back up your `data` folder** (copy it somewhere safe). It holds all your content, pictures, backups and password.
3. Download and unzip the new version, then copy your `data` folder into it, replacing the sample `data` folder.
4. Double-click the start file in the new folder. Your site is exactly as you left it.

### If something goes wrong

- **"Node.js isn't installed":** do step 1, then double-click the start file again.
- **"Port 3000 is busy":** Axifolio is already running in another window. Click **Open editor** in that window, or close it and start again. (A new window can't open the old one's editor: each start gets its own private address.)
- **The browser didn't open:** on Windows, click **Open editor** in the Axifolio window. On a Mac, copy the `Editor:` address from the Terminal window the start file opened.
- **You were signed out while editing:** that happens after 30 minutes without activity. Sign in again: your unsaved changes are still in the tab, so click **Save**.

### For developers

```powershell
npm start
```

- Site: http://localhost:3000/
- Editor: a private address printed in the terminal at start; it changes every start unless you set `ADMIN_PATH` (default password **`admin123`**, which works on this computer only)

To reset to the sample content: `npm run seed -- --force`

To check that everything works: `npm test`. It runs the site and editor with a temporary data folder (your own `data` is never touched) and checks sign-in, saving, hidden content, uploads, passwords and **Download my website**.

## What you can edit

| Area | What's in it |
|---|---|
| **Get started** | A first-run checklist: password, profile, sample pictures, look, download and site address. Steps tick themselves off and jump to the right place. Kept in your browser only |
| **Profile** | Name, role, tagline, photo, email, phone, location, availability badge, résumé (PDF) and social links, picked from a searchable list of networks |
| **Site & SEO** | Tab title and description (`{name}` is filled in for you), link preview image, your site's web address, logo, favicon, footer text (followed by a fixed "Built with Axifolio." credit), menu options, site language |
| **Theme & style** | 2 design styles (Classic, Swiss Minimal), 4 palettes + custom colors, accent color, readability (contrast) check, corner roundness, content width, spacing, animations, and an optional **light / dark switch** for visitors (with a second palette for the other mode; it follows the visitor's device until they pick) |
| **Text & fonts** | Heading and body fonts, heading weight and size, body text size and line height |
| **Sections** | Add, delete, reorder (drag), hide and duplicate. 8 types: Hero, About, Projects, Experience, Education, Skills, Text, Contact |
| **Media library** | Upload by click or drag and drop (images, PDFs, mp4/webm), see which files are in use, delete. Photos are made web-sized automatically (at most 2400 px, so the site stays fast on phones), which also removes hidden photo data such as GPS location |
| **Backups & data** | Automatic backup on every save (the last 30 are kept), restore, export or import everything as JSON, and where your work is saved on this computer |
| **Publish** | Download the finished site as a .zip (hidden sections and items are left out), with links to free hosts |
| **Settings** | Change your password (strength meter, *Suggest a strong password*), keyboard shortcuts, show the Get started checklist again, sign out |

Each section has a **Content** tab (its text, pictures and items; each item can be hidden on its own) and a **Settings** tab (menu label, anchor ID, background, width, show in menu).

Drag the borders between the sidebar, the editing panel and the preview to make them wider or narrower (arrow keys work too; double-click a border to reset it). While you edit, the preview scrolls to the part you're working on and outlines it. Text boxes marked *markdown* support `**bold**`, `*italic*`, `[links](https://…)`, `- lists` and blank-line paragraphs.

### Accessibility

Text stays at least 15px and grows with the visitor's browser text size. Menus and dialogs work with the keyboard, tap targets are 44px, and there's skip-to-content, reduced-motion support and alt text fields for every picture.

## Publishing

- **Static host (free, easiest):** in the editor open **Publish** → **Download my website**, or run `npm run export` to write the same files to `dist/`. Upload them to [Netlify Drop](https://app.netlify.com/drop), [Cloudflare Pages](https://dash.cloudflare.com) or [GitHub Pages](https://pages.github.com). To update, edit locally, download again and re-upload. The editor is not included.
- **Live editing online:** deploy the whole folder to any Node host with `npm start`. The site and the editor run as one service. Set `ADMIN_PASSWORD` and a secret `ADMIN_PATH`, and point `DATA_DIR` at persistent storage, because most hosts wipe app files on every redeploy.

### Link previews and search engines

When someone shares your link on LinkedIn, WhatsApp, Slack, Facebook or X, they see your name, description and a picture. **Download my website** writes these into the page itself, because those apps don't run the site's JavaScript. Set them under **Site & SEO**:

- **Browser tab title** and **Meta description**: the preview's title and text.
- **Link preview image**: the picture (a JPG or PNG, best at 1200 × 630). Empty = your profile photo.
- **Your site's web address**: add it once your site is online (with or without `https://`), then download and upload once more. Some apps (LinkedIn, Facebook) only show the picture with the full address, and the download then also includes a `sitemap.xml` for search engines.

The download also includes a `404.html` page for addresses that don't exist (all three free hosts use it automatically) and a `robots.txt`. Neither ever mentions the editor's address. A copy running online with `npm start` serves the same preview tags, 404 page, `robots.txt` and `sitemap.xml` by itself.

SVG pictures are never used as the preview picture, because most apps can't show them.

### Settings (environment variables)

| Variable | Default | What it does |
|---|---|---|
| `DATA_DIR` | `./data` | Folder for content, uploads, backups and password. If it is empty on startup, the sample content is added. |
| `ADMIN_PASSWORD` | `admin123` (this computer only) | Editor password. When set, it overrides the password saved in Settings. **Required online** unless you bring a `config.json` with a changed password. |
| `PORT` | `3000` | Port the server listens on. Most hosts set this for you. |
| `HOST` | this computer only with the Start files; all networks with `npm start` | Network address to listen on. Set `0.0.0.0` to reach a local copy from other devices. |
| `ADMIN_PATH` | a new random address every start | Secret address of the editor: `studio-7k2q` puts it at `https://<your-domain>/studio-7k2q/`. **Set it online** so the address stays the same. `/admin` never works; it always shows "page not found". |

## Your data stays on your computer

Everything you do in the editor is saved in the `data` folder inside your own copy of Axifolio, on your own computer: text in `content.json`, pictures and files in `uploads/`, automatic backups in `backups/`, and your scrambled password in `config.json`.

- Nothing is sent to the Axifolio authors or anyone else. There are no accounts, no tracking and no update checks.
- While it runs on your computer, the editor only accepts connections from that same computer, not from other devices on your network.
- The only outside downloads are fonts from Google Fonts. None of your content is sent with them.
- Your site only goes online when you upload it yourself (see Publishing).
- Photos are saved without their hidden photo data (camera details and GPS location), so a published picture never reveals where it was taken.
- Back up the `data` folder now and then. It holds all your work.

## Security

Axifolio uses no outside services, so there are **no API keys** to set up.

- The default password `admin123` only works on your own computer. An online copy refuses to sign in until you set `ADMIN_PASSWORD` (or change the password locally and keep `data/config.json`).
- After 10 wrong passwords in 15 minutes (100 across everyone), sign-in pauses.
- Passwords are at least 10 characters and stored hashed (scrypt) in `data/config.json`, never in plain text. Changing it signs out every other browser.
- The session cookie is HttpOnly, SameSite=Strict, and Secure over HTTPS. You're signed out after **30 minutes without activity** (12 hours at most). Unsaved changes stay in the open tab: sign in again and click Save.
- A **Content-Security-Policy** lets only the site's own script files run, so injected scripts are blocked. It's sent as a header and also built into the page, so it works on static hosts too.
- **Uploads are checked:** a file must really be the type its name says (a renamed program or web page is refused), and SVGs with scripts or embedded pages are refused.
- A downloaded site contains only the finished pages, never the editor, password or backups.
- Anything you hide in the editor (a whole section, or one item) is left out of the published site completely, so visitors can't find it in the page's files either.
- Visitors can't edit anything. With **Download my website** there is no editor online at all. The editor never answers at `/admin`. It lives at a private address: the app window opens it for you, and online you choose it with `ADMIN_PATH`. Until a browser has opened that address, even the sign-in endpoint answers "not found".

Found a security problem? Please report it privately, as described in [SECURITY.md](SECURITY.md).

## Make it your own

Everything is plain files you can edit. Restart the server (flip the switch off and on in the Axifolio window) after changing `server.js`; for everything else, just reload the page.

```
server.js                    Web server + API (login, save, uploads, backups, export)
data/                        Everything that changes (see DATA_DIR)
  content.json               All your site content (the editor writes this)
  uploads/                   Uploaded files (served at /uploads/…)
public/index.html            The public site page
public/js/site.js            Renders content.json into the page (one function per section type)
public/js/palettes.js        Color palettes (shared by the site and the editor)
public/js/icons.js           Social network list and icons
public/css/site.css          Site styles
public/css/themes.css        Design styles (one block per style, switched by <html data-style>)
public/admin/                The editor (admin.js, admin.css, index.html)
scripts/generate-samples.js  Sample content and placeholder images
scripts/static-site.js       Builds the downloadable site: page with link previews, 404.html, robots.txt, sitemap.xml
scripts/export.js            Static export to dist/ (npm run export)
scripts/test.js              Full check of the site, editor and security (npm test)
```

**Add a section type**

1. In `public/admin/admin.js`, add an entry to `SECTION_TYPES` with its fields. The editor form is generated from it.
2. In `public/js/site.js`, add a renderer with the same name to `SECTIONS`.
3. Add its styles to `public/css/site.css`.

Field types available in the editor: `text`, `email`, `number`, `slug`, `textarea`, `markdown`, `select`, `segmented`, `toggle`, `range`, `color`, `palette`, `altpalette`, `font`, `styles`, `tags`, `image`, `file`, `images`, `list`, `row`, `group`, `picker`.

**Add a color palette:** add one line to `public/js/palettes.js`. It shows up in the editor automatically.

**Add a font:** add any [Google Fonts](https://fonts.google.com) family name to `FONTS` in `public/admin/admin.js`.

**Add a design style:** copy the Swiss block in `public/css/themes.css`, rename it, and add a matching entry to `STYLES` in `public/admin/admin.js`.

**More typography controls:** `site.js` already supports letter spacing, label, menu and button styling (see `applyTheme`). Add fields for them to `TYPE_FIELDS` in `admin.js` to show them in the editor.

## Credits and trademarks

- Fonts come from [Google Fonts](https://fonts.google.com) and are licensed by their authors, mostly under the [SIL Open Font License](https://openfontlicense.org). They are loaded when the page is viewed, not shipped with Axifolio.
- All icons were drawn for Axifolio. Network names and logos (GitHub, LinkedIn…) belong to their owners and are only there so you can link to your own profiles.
- Sample pictures and the sample résumé are generated placeholders. Replace them with your own.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Bugs and ideas go in [Issues](https://github.com/ja-dl-m/Axifolio/issues/new/choose). To report a security problem privately, see [SECURITY.md](SECURITY.md). What changed in each version is in [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE). You can use, change and share Axifolio, including for commercial work. Keep the license notice in copies of the code.
