# Apex Sensitivity Converter

**[Use it online →](https://rainyestate.github.io/apex-sensitivity-converter/)**

A lightweight, open-source Apex Legends controller sensitivity converter
with per-optic conversion, ALC settings and shareable sensitivity cards.
Free, no install, no sign-up, no backend — everything runs in your browser.
English / [简体中文](README.zh-CN.md).

![Sensitivity converter](docs/screenshots/levels-en-1280.png)

## Features

- **Level conversion** — convert per-optic ADS coefficients between all
  in-game sensitivity levels (1–8), with hipfire and ADS selected
  independently.
- **ALC conversion** — generate a full Advanced Look Controls parameter set
  from your current preset, in in-game menu order.
- **Three modes** — preserve horizontal speed, preserve vertical speed, or
  a balanced compromise (both axes cannot always be preserved at once).
- **All optics** — 1x/Iron, 2x, 3x, 4x, 6x, 8x, 10x and Seer Passive,
  converted in one batch; fill in only the optics you use.
- **Shareable sensitivity cards** — export your current setup, the
  converted setup, a before/after comparison, or full ALC parameters as a
  PNG image, generated locally in the browser.
- **English / 简体中文**, desktop and mobile layouts, works offline after
  load. No tracking, no data collection.

![ALC converter](docs/screenshots/alc-en-1280.png)

## How to use

1. Open the [online tool](https://rainyestate.github.io/apex-sensitivity-converter/).
2. Pick your current and target sensitivity levels.
3. Type your per-optic coefficients (from Advanced Look Controls →
   Custom ADS Controls). Results update instantly at the in-game 0.1 step.
4. Copy the results or generate a sensitivity card, then enter the values
   in game.

For ALC, switch to the ALC tab, choose hipfire/ADS levels, response curve
and deadzone, and fill in the suggested parameters top to bottom.

An offline single-file version is attached to each
[release](https://github.com/RainyEstate/apex-sensitivity-converter/releases)
and also lives in `standalone/` — download the HTML file and open it in any
modern browser.

## Run locally

Requires Node.js 24 and npm. The web app itself has no runtime
dependencies.

```bash
npm ci
npm run dev     # http://localhost:8123
npm test
npm run build   # dist/index.html + standalone preview
```

## How it works

Preset levels are parameter bundles (base yaw/pitch speed, extra speed,
ramp-up), not simple multipliers — level 1→2 scales yaw by 60/35, not by 2.
The converter preserves effective turn speed
(`base speed × per-optic coefficient`) using community VPK-extracted
preset parameters. Full math, evidence levels and known limitations:
[docs/METHODOLOGY.md](docs/METHODOLOGY.md) ·
[docs/SOURCES.md](docs/SOURCES.md) ·
[docs/RESEARCH.md](docs/RESEARCH.md).

## References and thanks

This project builds on community research, in particular:

- _shiyu_ — [apex辅助瞄准的原理解析，43 41 42bug以及alc在辅瞄上有何不同](https://www.bilibili.com/video/BV1zaZFBCEcg/) (Bilibili)
- エイムアシストCの人 (@amanacchan) — [数字感度のエイムアシストCの秘密がついに判明！！](https://www.youtube.com/watch?v=nANFfCC5cI0) (YouTube)
- u/ChrisYooApproved — [Values for standard sensitivities from VPK files](https://www.reddit.com/r/CompetitiveApex/comments/wvr1w8/values_for_standard_sensitivities_from_vpk_files/) (Reddit)

These are community findings, not data confirmed by EA or Respawn.
Converted values match base turn speed as closely as the 0.1 slider step
allows; extra speed, ramp-up behaviour and aim-assist feel may still
differ in game. See the methodology doc for details.

## License

[MIT](LICENSE) © 2026 RainyEstate. The license covers this project's code
only, not EA/Respawn trademarks or game assets.

Unofficial fan tool. Not affiliated with Respawn Entertainment or
Electronic Arts.
