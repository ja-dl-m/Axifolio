# Contributing to Axifolio

Thanks for helping out! Axifolio is meant to stay a small, readable starter that anyone can fork and change. Please follow the [code of conduct](CODE_OF_CONDUCT.md).

## Ground rules

- **No dependencies.** Plain Node.js 18+ on the server, plain JavaScript and CSS in the browser. No build step.
- **Keep it readable.** Clear names and short comments over clever code. Someone new to the project should be able to follow it.
- **Accessible by default.** Keyboard access, visible focus, alt text fields, enough color contrast, at least 15px text.
- **Never commit personal data.** `data/config.json` (your password hash) and `data/backups/` are git-ignored. Keep it that way, and use placeholder content in examples.

## Running it locally

```powershell
npm start
```

The terminal prints the site and editor addresses. The editor gets a new private address every start; to keep one while you work, set `ADMIN_PATH` first (`$env:ADMIN_PATH="dev-editor"; npm start`, then open http://localhost:3000/dev-editor/). `/admin` always shows "page not found". Sign in with `admin123` (works on your own computer only).

To reset the sample content: `npm run seed -- --force`

## Making a change

1. Fork the repository and create a branch.
2. Make your change and try it in the editor and on the site, on a wide window and a phone-sized one.
3. Run `npm test`. It starts a copy of the server with a temporary data folder (your own `data` is never touched) and checks the site, editor, sign-in, hidden content, uploads, passwords and **Download my website**. Every check should say PASS. If you added something new, add a check for it in `scripts/test.js`.
4. Add a line under a new version heading in [CHANGELOG.md](CHANGELOG.md) if users will notice the change.
5. Open a pull request that says what changed and why. Screenshots help for visual changes.

## Good first contributions

- A new section type (see *Make it your own* in the README).
- A new design style, color palette or font.
- Translations of the editor's labels.
- Bug fixes and accessibility improvements.

## Reporting a security issue

Please don't open a public issue for security problems. See [SECURITY.md](SECURITY.md) for how to report one privately.
