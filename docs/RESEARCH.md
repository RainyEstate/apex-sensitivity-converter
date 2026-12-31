# Research notes

How the numbers in this tool were verified, and what remains uncertain.
Compiled 2026-12-31 from the sources below. Nothing here is official Respawn documentation.

## Preset parameters (VPK extraction)

Standard controller presets are bundles of parameters, not a single speed.
The table below comes from a community extraction of the game's VPK files
(r/CompetitiveApex, "Values for standard sensitivities from vpk files", 2022).
Hipfire 4 (240/200, Extra Yaw 220) and ADS 3 (110/75) are independently
restated by later ALC-equivalent tables, which supports that the values have
not changed since; no preset yaw/pitch change has been documented.

| State | Level | Yaw | Pitch | Extra Yaw | Extra Pitch | Delay | Ramp | Cutoff |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Hipfire | 4 | 240 | 200 | 220 | 0 | 0 | 0.3 | 55 |
| ADS | 1 | 35 | 35 | 20 | 0 | 0.05 | 0.5 | 20 |
| ADS | 2 | 60 | 50 | 35 | 35 | 0 | 0.5 | 20 |
| ADS | 3 | 110 | 75 | 30 | 30 | 0.25 | 1.0 | 30 |
| ADS | 4 | 150 | 80 | 0 | 0 | 0 | 0 | 35 |

Qualitative pattern from the same extraction: Extra turn speed and ramp
reach zero from hipfire 5 / ADS 4 upward.

Not included, deliberately:

- ADS 5–8 and hipfire 1–3, 5–8: the full seven-parameter rows exist in the
  original chart image but could not be re-verified value-by-value from text
  sources. Rather than approximate, the tool ships ADS 1–4 only.
- Third-party "preset → ALC" tables that model pitch as yaw × 0.75 and zero
  out Extra (e.g. SensCalc) contradict the VPK values and were rejected.
- Approximate ALC-equivalent tables (e.g. keymap.io) appear to fold Extra
  into base speed for some levels; used only as corroboration where they
  agree with the VPK rows.

## Per-optic coefficients

- Eight entries: 1x/Iron Sights, 2x, 3x, 4x, 6x, 8x, 10x, Seer Passive
  (Seer Passive added in Season 20 Breakout, Feb 2024). Config keys
  `gamepad_ads_advanced_sensitivity_scalar_0` … `_7` plus
  `gamepad_use_per_scope_sensitivity_scalars` match this list.
- Default 1.0 = base speed unchanged.
- Menu step is 0.1. Observed menu values range at least 0.4–12.0; exact
  bounds are undocumented, so the tool warns above 12.0 instead of blocking.
  On PC, `profile.cfg` / launch options accept finer values, which is why
  the tool also shows the exact (unrounded) result.
- Effective speed = preset base speed × coefficient, one coefficient for
  both axes. This is the premise of the existing Japanese converter
  (kaaariyaaa/Apex-Legends-Sensitivity-Converter) and matches community
  41→42 coefficients (2.8 → ~1.7–1.9, not 1.4).
- Unverified: whether the coefficient also scales Extra Yaw/Pitch. The
  conversion therefore preserves base (tracking) speed and discloses that
  peak outer-stick speed may differ.

## Bleed-through

Per-optic coefficients set in ALC → Custom ADS Controls keep applying after
Custom Look Controls is turned off; ALC yaw/pitch/extra/curve/deadzone do
not. Community testing (CoachFrosty and later 4-1/4-3 tutorials) consistently
reports per-optic bleed-through as real. This is the mechanism behind the
"41/42 bug" setups. Note the non-ALC menu's Per Optic Settings only selects
preset levels; decimal coefficients exist only in Custom ADS Controls.

## Aim assist context (not part of the math)

- `Target Angle Vel Cutoff` has no official explanation. The theory that it
  thresholds the relative angular velocity for the aim-assist "C" behaviour
  (amanacchan's research, summarised in Chinese by _shiyu_ on Bilibili) is a
  player inference. The tool displays cutoff values for reference only.
- Season 22 (Aug 2024) reduced aim-assist strength (PC controller −25%;
  console in PC lobbies −18%/−22%). This does not change preset turn speeds.

## Conversion model

```
factor(mode) =
  horizontal: sourceYaw / targetYaw
  vertical:   sourcePitch / targetPitch
  balanced:   sqrt((sourceYaw/targetYaw) × (sourcePitch/targetPitch))
newCoefficient = oldCoefficient × factor, rounded to the 0.1 slider step
```

Because yaw/pitch ratios differ between levels, horizontal and vertical
cannot both be preserved; balanced mode minimises the maximum proportional
error (equal and opposite in log terms). Errors reported in the UI are
computed from the rounded slider value — what the game will actually apply.

## Preset -> ALC equivalence

ALC slider ranges are not officially published. Community/observed values:
Response Curve 0-30 (Linear = 0, multi-source; Classic = 10 mainstream,
8 minority), Deadzone None = 0% / Small ~3% (convention), Outer Threshold
2% by convention, Extra max ~250, ramp sliders in %. Steady / Fine Aim /
High Velocity curves and Large deadzone have no reliable ALC equivalents
and are not offered.

Base speeds use VPK values directly (hipfire 4: 240/200, Extra Yaw 220;
ADS per level). Community "equivalent" tables that zero ADS Extra/Ramp only
match base speed, not peak outer-stick speed; this tool keeps VPK Extra
values and maps ramp seconds to % (delay 0.25s -> 25%, ramp 1.0s -> 100%)
as an explicitly experimental assumption.

ADS 1 base yaw (35) is below the claimed ALC ADS Yaw minimum (60,
unverified). The tool rescales: it searches integer ALC base speeds >= 60
preserving the yaw:pitch ratio and minimising worst per-optic rounding
error, dividing coefficients by the same factor. For the example 4-1
setup this yields base 67/67 with max error ~1.3%.

Target Compensation and Melee Target Compensation are independent toggles
in Settings -> Controller -> Advanced Look Controls (EA documentation);
enabling ALC does not disable aim assist.
