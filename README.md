# Apex Sensitivity Converter

Convert Apex Legends controller sensitivity between preset levels (4-1 …
4-4) and into ALC settings — batch per-optic coefficients, based on the
actual preset parameters from game-file (VPK) data, not the level numbers.
English / 中文. Unofficial fan tool, not affiliated with Respawn or EA.

> Status: private development build, pending owner acceptance. Not yet
> publicly released.

## Features

- **Sensitivity Converter （档位转换）** — current/target preset, Horizontal /
  Vertical / Balanced modes, 8 per-optic inputs (1x–10x, Seer Passive),
  instant results at the in-game 0.1 step, swap, copy, clear all.
- **ALC Converter (ALC 转换）** — independent page: preset, response curve,
  deadzone and per-optic inputs → grouped suggested ALC settings in
  in-game menu order, copy-ready.
- Blank defaults, partial input supported, no account, no tracking,
  fully offline-capable.
- Web version (GitHub Pages, manual deploy) and Windows EXE (Tauri,
  installer + portable) share one codebase and one calculation engine.

## Tech stack

Vanilla HTML/CSS/JS (ES modules), zero runtime dependencies. Pure-math
engines in `src/engine.js` and `src/alc.js`, UI in `src/app.js`.
Tauri 2 shell in `src-tauri/` for the Windows EXE. Tests use Node's
built-in test runner.

## Project structure

```
index.html            entry page
src/engine.js         preset→preset engine + parameter table
src/alc.js            preset→ALC engine
src/app.js            UI + i18n
src/styles.css        styles
tests/                automated tests
scripts/build-dist.mjs  frontend build to dist/
src-tauri/            Tauri Windows app
standalone/           single-file HTML build
docs/                 RESEARCH / METHODOLOGY / SOURCES
HANDOVER.md           developer handover notes
AGENTS.md             contributor/agent guide
```

## Run locally

```bash
npm run dev        # http://localhost:8123
```

Or open `standalone/Apex-Sensitivity-Converter.html` directly in a browser.

## Test

```bash
npm test           # node --test, 18 tests
```

## Build

```bash
npm run build      # dist/ for GitHub Pages / Tauri frontend
npm install
npm run tauri build   # Windows EXE (requires Rust toolchain)
```

GitHub Actions: `pages.yml` is manual-dispatch only; `release.yml` builds
the Windows installer + portable EXE on manual dispatch or `v*` tags.

## Documentation

- [HANDOVER.md](HANDOVER.md) — project state, decisions, open items
- [docs/METHODOLOGY.md](docs/METHODOLOGY.md) — conversion math, evidence levels
- [docs/SOURCES.md](docs/SOURCES.md) — sources graded fact / theory / model
- [docs/RESEARCH.md](docs/RESEARCH.md) — original research notes

## License

MIT
