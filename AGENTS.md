# AGENTS.md — developer guide

Web only. You are continuing development of the Apex Sensitivity Converter for its
owner, Jade (GitHub: RainyEstate). Read `HANDOVER.md` first, then
`docs/METHODOLOGY.md` and `docs/SOURCES.md`.

## Hard rules

- This repository is **private**. Never make it public, enable GitHub
  Pages, publish a Release, or create a release tag
  without Jade's explicit approval in chat.
- Never pre-fill personal sensitivity values or use them as defaults or
  placeholders. Inputs start blank.
- Never invent parameter values. Unverified data stays out of the
  calculation engine; uncertainty is documented in docs/, not hidden and
  not displayed as badges on the main UI.
- No personal data collection, no analytics, no backend, no API keys.

## Structure

```
index.html                  entry page (both tools, Methodology section)
src/data.js                 raw historical tables and menu constraints
src/engine.js               preset→preset math and error analysis
src/alc.js                  preset→ALC math
src/app.js                  UI rendering and events
src/state.js, src/i18n.js   input state and EN/ZH labels
src/styles.css              all styles
tests/                      node --test suites (engine + alc)
scripts/build-dist.mjs      bundles dist/ and standalone/ from one source
scripts/check-browser.mjs   Playwright UI and offline tests
src/card.js                 Canvas PNG rendering from shared engine results
src/card-dialog.js          preview, download and optional native file sharing
src/display.js              shared menu formatting
scripts/check-cards.mjs     offline and web PNG checks
standalone/                 single-file HTML build of current UI
docs/RESEARCH.md            original research notes
docs/METHODOLOGY.md         math + evidence levels
docs/SOURCES.md             sources, graded fact/theory/model
HANDOVER.md                 state, decisions, open items
```

## Commands

```bash
npm run dev     # local server http://localhost:8123 (ES modules need HTTP)
npm test        # node --test, no dependencies needed
npm run build   # build dist/ and standalone/ after npm ci
npm run test:browser  # run UI checks with Chrome or Edge
```

The web app has zero runtime dependencies. Development tools are esbuild and Playwright Core. Keep package-lock.json committed.

## Principles

- **Calculation/UI separation**: engines are pure math with tests; UI only
  displays settable values. Simplifying the UI never removes formulas,
  error analysis, sources, or tests.
- **Player-first UI**: pick sensitivity → type values → read result → set
  in game. No technical explanation, error %, exact values, badges, or
  tips on main pages; that content belongs in Methodology/docs.
- Design: dark, restrained, Linear/Apple/Vercel-like; red #e5483c only
  for primary action/selected emphasis; tabular numbers; no gradients,
  glassmorphism, glow, emoji, marketing copy. Desktop ALC two-column,
  mobile single column.
- Keep image export local. Reuse the engine, require explicit metadata for
  level cards, and reuse the preview Blob for download and native share.
- Partial input must keep working: blank = "—", excluded from calculation.
- EN and ZH must stay at parity; Chinese parameter names fully Chinese.
- Every engine change needs tests; run `npm test` before committing.
- Verify UI changes in a real browser (desktop + 390px mobile), check
  console errors and horizontal overflow.
