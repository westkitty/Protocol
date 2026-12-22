# Protocol — Gay Scene Library & Negotiation Templates

A privacy-first, local-first toolkit of structured scene plans, language packs, task libraries, negotiation checklists, partner comparison links, and offline Markdown exports built for adult gay male kink dynamics.

## Install on your phone (Android)

The app is a static PWA. Once hosted (or served locally), you can install it and use it offline.

### Option A — GitHub Pages (easiest ongoing)

1. On your computer: clone the repo, run `npm install && npm run build`.
2. The static site is in the `out/` folder.
3. Push the contents of `out/` to a `gh-pages` branch (or use any static host).
4. On your phone, open the site in Chrome.
5. Tap the menu (three dots) → **Add to Home screen** / **Install app**.
6. It installs like a normal app and works offline after the first load.

### Option B — Local network (no hosting)

1. On your computer: `npm install && npm run build && npx serve out -l 3000`.
2. Find your computer’s local IP (e.g. `192.168.1.42`).
3. On your phone (same Wi-Fi), open `http://192.168.1.42:3000`.
4. Add to Home screen the same way.

### Option C — Just the content offline

Download the repo ZIP and open the Markdown files in `content/scenes/` with any reader. No build required.

---

## Core Architecture

- Structured Markdown + YAML scenes in `content/scenes/`.
- Language packs and task libraries.
- Zero server storage: checklists and notes stay in `localStorage`.
- Partner share links are compressed into the URL hash.
- Static export (`output: "export"`) + PWA manifest and service worker for offline use.

## Development

```bash
npm install
npm run validate:scenes
npm test
npx tsc --noEmit
npm run lint
npm run build          # produces out/
npx serve out          # local preview
```
