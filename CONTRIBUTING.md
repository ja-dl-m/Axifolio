# Contributing to Axifolio

Thanks for helping out! Axifolio is meant to stay a small, readable starter that anyone can fork and change.

## Ground rules

- **No dependencies.** Plain Node.js 18+ on the server, plain JavaScript and CSS in the browser. No build step.
- **Keep it readable.** Clear names and short comments over clever code. Someone new to the project should be able to follow it.
- **Accessible by default.** Keyboard access, visible focus, alt text fields, enough color contrast, at least 15px text.
- **Never commit personal data.** `data/config.json` (your password hash) and `data/backups/` are git-ignored. Keep it that way, and use placeholder content in examples.

## Running it locally

```powershell
npm start
```

Open http://localhost:3000/admin/ and sign in with `admin123` (works on your own computer only).

To reset the sample content: `npm run seed -- --force`

## Making a change

1. Fork the repository and create a branch.
2. Make your change and try it in the editor and on the site, on a wide window and a phone-sized one.
3. Check that `node --check` passes for any JavaScript file you touched.
4. Open a pull request that says what changed and why. Screenshots help for visual changes.

## Good first contributions

- A new section type (see *Extending* in the README).
- A new design style, color palette or font.
- Translations of the editor's labels.
- Bug fixes and accessibility improvements.

## Reporting a security issue

Please don't open a public issue for security problems. Contact the maintainer through their GitHub profile instead.
