# Sources and evidence grading

Strict separation: **fact** (game-file data / official docs), **community
measurement**, **player theory**, **our model**. Nothing below is presented
as official Respawn data unless marked official. No game files are
distributed in this repository.

## Primary data

- **VPK preset values** — Reddit r/CompetitiveApex, u/ChrisYooApproved,
  "Values for standard sensitivities from vpk files" (2022, archived):
  https://www.reddit.com/r/CompetitiveApex/comments/wvr1w8/values_for_standard_sensitivities_from_vpk_files/
  Source of all yaw/pitch/extra/delay/ramp/cutoff numbers in the engine.
  The 1–8 level chart in that post is an image; only the rows transcribed
  in docs/METHODOLOGY.md were verified. The author did not know what
  `Target Angle Vel Cutoff` means.
- **Target Compensation location/independence** — EA Help documentation
  for Advanced Look Controls (official): Settings → Controller → Advanced
  Look Controls; Target Compensation and Melee Target Compensation are
  separate toggles; enabling ALC does not disable aim assist.
- **Per-optic coefficient bleed-through** — player testing (CoachFrosty
  and multiple 2026 4-1/4-3 setup guides): coefficients set in Custom ADS
  Controls keep applying to standard presets when Custom Look Controls is
  off; ALC speed/curve/deadzone do not. Config keys
  `gamepad_ads_advanced_sensitivity_scalar_0..7` +
  `gamepad_use_per_scope_sensitivity_scalars` corroborate the 8 entries.
- **Seer Passive entry** added Season 20 "Breakout" (Feb 2024) patch
  notes (official).
- **Aim-assist reduction** Season 22 (Aug 2024): PC −25%, console in PC
  lobbies −18%/−22% (official patch notes). No documented preset speed
  change.

## Player theory (not official, not used in calculations)

- Aim-assist "A/B/C" model: outer rotational compensation (A), inner
  slowdown (B), centre oscillation equilibrium (C) triggered by
  counter-strafing; cutoff field as the relative-angular-velocity
  threshold; lower base ADS level ⇒ longer C range (≈1.5× for cutoff
  20 vs 30 at equal relative speed). Sources:
  - エイムアシストCの人 (@amanacchan), "The secret of the numerical
    sensitivity Aim Assist is finally revealed!" (2024):
    https://youtu.be/nANFfCC5cI0
  - _shiyu_, 《apex辅助瞄准的原理解析，43 41 42bug以及alc在辅瞄上有何不同》
    (Bilibili, summarises and spot-checks the above):
    https://www.bilibili.com/video/BV1zaZFBCEcg/
  - Distance figures from both are informal range tests under different
    conditions; treat as directional only. "ALC has no C" is disputed
    between the two sources; no controlled measurement exists.

## Community conventions (used, labelled as such in docs)

- Linear curve = ALC Response Curve 0 (multi-source, strong).
- Classic curve = 10 (mainstream; minority sources say ≈8).
- Deadzone None = 0%, Small ≈ 3% (sources span 3–5%), Outer Threshold 2%
  in equivalent-ALC tables (keymap.io and similar guides).
- 4-3 Linear equivalent ALC base values (240/200/220, ADS 110/75) in
  community tables agree with VPK; their zeroed ADS Extra/Ramp do not.

## Rejected sources (do not use as data)

- **SensCalc ALC Converter** (senscalc.org): self-declared model
  (pitch = yaw×0.75, Extra all 0, 4-3 yaw 210 vs VPK 240; claimed slider
  bounds contradict observed in-game values, e.g. ADS Yaw max 300 vs
  observed 500). Its claimed ADS Yaw minimum 60 is the only origin of that
  number — treated as unverified.
- **Keymap ALC Calculator** (keymap.io): approximate table (ADS 4 given as
  130/95 vs VPK 150/80, apparently folding Extra into base). Useful only
  as corroboration for conventions above.
- Generic cm/360 cross-game converters: unrelated to controller presets.
- GiantColonelKink40/apex-legends-sensitivity-converter (GitHub):
  cross-game/FOV offline tool with suspicious distribution; not used.

## Closest prior art

- Kariya, Apex Legends Sensitivity Converter (2024, Japanese):
  https://kariya.dev/Apex-Legends-Sensitivity-Converter/
  GitHub: https://github.com/kaaariyaaa/Apex-Legends-Sensitivity-Converter
  Converts one optic at a time between preset levels, horizontal only,
  paired with launch-option scalars instead of the in-game 0.1 step.
  Our differentiation: batch 8 optics, three modes, ALC conversion,
  EN/ZH, web + EXE. Its formula was **not** adopted; the engine was
  derived independently from the VPK model.

## Our own model (not sourced — derived, tested)

- Conversion factors, balanced-mode geometric mean, 0.1 rounding with
  epsilon, error computation from rounded values.
- ADS 1 ALC rescale search (integer base ≥ 60 minimising worst rounding
  error) — see docs/METHODOLOGY.md.
- Ramp seconds→percent (×100) and Extra×scale mappings: assumptions
  awaiting in-game verification.
