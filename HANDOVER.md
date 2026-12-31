# Handover — Apex Sensitivity Converter

Written 2026-12-31 by Muse (previous developer agent) for the next
developer (OpenAI Codex). The owner is Jade (GitHub: RainyEstate). This
repository is **private**; do not make it public, enable GitHub Pages,
publish a Release, or build/distribute a formal EXE without Jade's explicit
approval.

## Original request and goal

Jade plays Apex Legends on controller with a "4-1" preset plus custom
per-optic ADS coefficients (the community "41/42 bug" setup: low base ADS
level for stronger aim-assist behaviour, coefficients raise the actual turn
speed). He asked how to convert his coefficients to 4-2, found no complete
existing tool (see docs/SOURCES.md), and commissioned a polished, accurate,
shareable converter. Later he added a Preset→ALC converter so he can
reproduce his preset in ALC and practise with Target Compensation off.
Distribution plan (not yet approved for release): GitHub Pages web version +
Tauri Windows EXE (installer + portable) from the same codebase.

## User scenario (the product principle)

A player opens the tool to do exactly one thing:
**pick current sensitivity → type per-optic values → get converted values →
type them into the game.** Players do not need to learn the underlying math.
Core principle, in Jade's words: as few operations as possible, as clear
results as possible. A first-time Apex player should know within seconds
what to fill in, where the result is, and what to set in game.

## What is implemented

- **Sensitivity Converter （档位转换）**: current/target preset 4-1…4-4,
  three modes (Horizontal / Vertical / Balanced), 8 per-optic inputs
  (1x/Iron, 2x, 3x, 4x, 6x, 8x, 10x, Seer Passive), instant calculation,
  3-column table (Optic | Current | Converted), swap button (carries
  converted values over), copy results, clear all.
- **ALC Converter (ALC 转换）**: fully independent page — current preset,
  response curve (Linear/Classic), look deadzone (None/Small), its own 8
  per-optic inputs, grouped result ("Suggested ALC settings" / ALC 建议参数：
  Basic / Hipfire / ADS / Per-optic), copy, clear all, "Use default 1.0"
  button. The two pages share typed values but both are independently
  editable.
- Blank defaults everywhere. No pre-filled or placeholder values (an early
  build pre-filled Jade's personal coefficients; he rejected that — never
  reintroduce personal defaults). Partial input is supported; blank shows
  "—" and is excluded from calculation and from copied output.
- EN / 中文 UI toggle (localStorage + browser-language default). Chinese
  labels use Chinese parameter names, no mixed EN/ZH parameter names.
- Methodology section (collapsed, bottom of page) with formulas, preset
  table and sources. All technical explanation lives there and in docs/,
  never on the main converter pages.
- Pure-math engines: `src/engine.js` (preset→preset), `src/alc.js`
  (preset→ALC). UI in `src/app.js`, styles `src/styles.css`, entry
  `index.html`. No framework, no backend, no runtime dependencies.
- Tauri 2 scaffold in `src-tauri/` (window 980×880, icons generated,
  NSIS current-user installer config) sharing the same frontend via
  `dist/` build (`scripts/build-dist.mjs`). **Never compiled yet** — the
  previous environment had no Rust toolchain. First build must happen via
  GitHub Actions (`release.yml`, manual/tag only) or a local Rust setup.
- GitHub Actions: `pages.yml` (manual dispatch only — automatic publishing
  deliberately disabled), `release.yml` (manual dispatch or `v*` tag;
  builds installer + portable EXE, attaches to Release on tag).
- `standalone/Apex-Sensitivity-Converter.html`: single-file build of the
  current UI (regenerate by inlining CSS/JS; there is no build script for
  it yet — it was generated ad hoc, consider adding one).
- 18 automated tests (`tests/engine.test.js`, `tests/alc.test.js`),
  `node --test`, all passing at handover.

## Not yet done / open items

1. **Owner acceptance pending.** Jade reviewed the simplified UI build but
   has not approved release. Do not publish anything until he says so.
2. Tauri EXE never compiled or tested. Verify `npm run tauri build` on
   Windows (or via Actions workflow_dispatch) before promising downloads.
   Unsigned EXE will trigger SmartScreen; README should explain.
3. ALC parameter verification gaps (see docs/METHODOLOGY.md and
   docs/SOURCES.md): ramp seconds→percent mapping, Extra scaling by
   per-optic coefficient, claimed ALC ADS Yaw slider minimum (60),
   Small deadzone ≈3%, Classic curve = 10 (minority says 8), Outer
   Threshold 2% convention. These were removed from the UI as labels at
   Jade's request, but the underlying uncertainty remains — verify against
   the actual game where possible; do not present ALC output as 100%
   equivalent (hence "Suggested ALC settings").
4. Steady / Fine Aim / High Velocity curves and Large deadzone have no
   reliable ALC equivalents and are intentionally not offered.
5. Hipfire levels other than 4 and ADS levels 5–8: full parameter rows
   unverified (source table was an image), intentionally not implemented.
   Do not fill with approximated values from other converter sites.
6. No single-file build script; no favicon file (inline SVG data URI);
   no analytics (by design — no personal data collection).
7. Copy-to-clipboard verified by code path only, not in a real browser
   with clipboard permissions.

## Known bugs / limitations

- Coefficient upper bound: in-game range not fully verified (observed
  0.4–12.0). Engine warns above 12.0 in validation API but UI accepts any
  positive number; slider result clamps at minimum 0.1.
- Whether per-optic coefficients also scale Extra Yaw/Pitch is unverified;
  peak outer-stick speed equivalence is therefore approximate.
- Preset parameters are from a 2022 VPK extraction; no evidence of later
  changes, but not re-verified against current game files.
- `Target Angle Vel Cutoff` → aim-assist "C" threshold is a player theory,
  not official. It is documented, not used in calculations.

## UI / interaction decisions (owner-mandated, do not regress)

- Names: 档位转换 / ALC 转换； Sensitivity Converter / ALC Converter.
  Avoid "preset/预设" wording in player-facing UI.
- Main pages: no technical explanations, no error percentages, no
  exact (pre-rounding) values, no status badges, no tips boxes, no
  tooltips carrying research content. Results show only the value the
  player can actually set in game (0.1 step), large and tabular.
- Dark, restrained, Linear/Apple/Vercel-like. Red (#e5483c) only for the
  primary button and necessary selected-state emphasis. No gradients,
  glassmorphism, glow, emoji, decorative icons, marketing copy.
- Desktop ALC page is two-column (inputs left, results right); mobile
  single column. Minimise scrolling and information density.
- Calculation logic and UI presentation are strictly separated: removing
  explanations from the UI must never remove formulas, precision/error
  analysis, sources, or tests from code and docs.

## Solutions already tried

- Dividing coefficients by 2 for 4-1→4-2 (Jade's first guess): wrong —
  preset levels are not linear multiples (yaw 35→60 is ×1.71). Engine
  uses base-speed ratios; a regression test guards this.
- SensCalc/Keymap ALC tables: rejected as data sources (self-built models
  contradicting VPK values; see docs/SOURCES.md).
- Community "equivalent ALC" tables that zero ADS Extra/Ramp: rejected —
  they match base speed only, not peak speed. We keep VPK Extra values and
  map ramp seconds→percent as an explicitly experimental assumption.
- Electron for EXE: rejected (size). Tauri chosen; same codebase for web
  and EXE, no dual maintenance.
- Pre-filled example coefficients + "load example" button: implemented,
  then removed at owner's request (personal data in a public tool).

## Suggested next steps (in order)

1. Get Jade's acceptance of the current UI; iterate only on his feedback.
2. Verify Tauri build via Actions workflow_dispatch (private artifacts).
3. In-game verification of ALC slider minimums and ramp % mapping if Jade
   can test; update docs/METHODOLOGY.md evidence levels accordingly.
4. Add a script to regenerate `standalone/` single-file HTML.
5. Only after explicit approval: make repo public, enable Pages, tag a
   release for EXE builds.
