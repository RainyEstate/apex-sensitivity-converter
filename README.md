# Apex Sensitivity Converter

Convert Apex Legends **controller per-optic ADS sensitivity coefficients**
between preset levels — 4-1, 4-2, 4-3 and 4-4 — in one batch, with the
horizontal/vertical trade-off shown instead of hidden.

**Live demo:** https://rainyestate.github.io/apex-sensitivity-converter/

## Why this exists

Preset levels are not linear. ADS 1 is Yaw 35 / Pitch 35; ADS 2 is
Yaw 60 / Pitch 50 (community VPK extraction). So converting a 4-1 setup to
4-2 is **not** "divide every coefficient by two" — that makes horizontal
tracking ~14% slower and vertical ~29% slower. The correct horizontal
factor is 35/60 ≈ 0.583: a 1x coefficient of 2.9 becomes **1.7**, not 1.45.

Existing tools either convert mouse sensitivity between games, translate
presets into ALC sliders with approximate models, or convert a single
coefficient at a time. This one batch-converts all eight per-optic values
(1x–10x + Seer Passive) and reports effective yaw/pitch before and after,
including rounding to the in-game 0.1 slider step.

## Features

- **Preset → Preset**: batch-convert coefficients between 4-1 … 4-4
- **Preset → ALC**: full ALC parameter set reproducing your preset, with
  per-parameter evidence tags (VPK-verified / approximate / experimental)
  and an Aim Assist Off Training profile (Target Compensation instructions)
- **Web + Windows EXE**: same codebase; GitHub Pages for the web version,
  Tauri-packaged installer + portable EXE in Releases, fully offline

- Source/target presets 4-1 … 4-4, one-click swap (carries converted values over)
- Three modes: **Preserve horizontal**, **Preserve vertical**, **Balanced**
  (splits the unavoidable error proportionally between axes)
- All 8 optics at once, live recalculation, input validation
- Exact value + slider-rounded value, effective yaw/pitch and % error per optic
- Copy results as text; load a 4-1 example; reset to 1.0
- English / 中文 UI, dark theme, mobile-friendly, no tracking, no backend

## The math

Effective turn speed = preset base speed × per-optic coefficient, and one
coefficient scales both axes. Since preset yaw/pitch ratios differ per level
(35/35 vs 60/50 vs 110/75 …), both axes cannot be preserved at once:

```
factor = sourceYaw / targetYaw            (horizontal)
       = sourcePitch / targetPitch        (vertical)
       = sqrt(yawRatio × pitchRatio)      (balanced)
newCoefficient = oldCoefficient × factor  (rounded to 0.1)
```

Data sources, verification status and known limitations (Extra turn speed,
slider bounds, cutoff parameter, why ADS 5–8 are not offered yet) are
documented in [docs/RESEARCH.md](docs/RESEARCH.md). Short version: preset
parameters come from a 2022 community VPK extraction; no later change to
preset yaw/pitch values has been documented.

## Run locally

No build step, no dependencies. ES modules require HTTP, so serve the folder:

```bash
npm run dev   # http://localhost:8123
```

Windows EXE is built by GitHub Actions (`.github/workflows/release.yml`)
on version tags: NSIS installer + portable EXE attached to the Release.
Locally, with Rust and the Tauri CLI installed: `npm install && npm run tauri build`.

## Tests

```bash
npm test   # node --test, covers identity, 4-1→4-2, 4-2→4-3, 4-3→4-1,
           # batch conversion, invalid input, slider rounding, all modes
```

## Project layout

```
index.html          page structure
src/engine.js       conversion math + preset data (pure, tested)
src/app.js          UI logic + EN/ZH i18n
src/styles.css      dark theme
tests/              node:test suite for the engine
docs/RESEARCH.md    data provenance and uncertainties
```

## License

MIT — see [LICENSE](LICENSE).

Unofficial fan tool. Not affiliated with Respawn Entertainment or
Electronic Arts. Apex Legends is a trademark of Electronic Arts.
