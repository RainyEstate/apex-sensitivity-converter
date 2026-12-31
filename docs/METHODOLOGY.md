# Methodology — sensitivity conversion math

Evidence levels used below: **verified** (game-file extraction or
multi-source agreement), **convention** (community-agreed value, not
measured), **experimental** (plausible mapping, unconfirmed),
**unverified** (claimed by a single unreliable source).

## Core model

A standard preset is a parameter bundle, not a single multiplier.
Effective turn speed for an optic:

```
effective_yaw   = base_yaw   × coefficient
effective_pitch = base_pitch × coefficient
```

One per-optic coefficient scales both axes. Coefficients are set in
Advanced Look Controls → Custom ADS Controls → Per Optic ADS Sensitivity
(8 entries: 1x/Iron, 2x, 3x, 4x, 6x, 8x, 10x, Seer Passive; default 1.0,
UI step 0.1). With Custom Look Controls **off**, the coefficients still
apply on top of the standard preset ("bleed-through", verified by player
testing); ALC yaw/pitch/curve/deadzone do not bleed through. This is what
makes the "41/42" setup work: low base ADS level + high coefficients.

Whether the coefficient also scales Extra Yaw/Pitch is **unverified**; it
affects only peak outer-stick speed, not base tracking speed.

## Preset parameters (verified, 2022 VPK extraction)

Hipfire level 4: Yaw 240, Pitch 200, Extra Yaw 220, Extra Pitch 0,
Ramp-up Delay 0 s, Ramp-up Time 0.3 s, Cutoff 55.

ADS levels:

| Level | Yaw | Pitch | Extra Yaw | Extra Pitch | Delay (s) | Ramp (s) | Cutoff |
|------:|----:|------:|----------:|------------:|----------:|---------:|-------:|
| 1 | 35 | 35 | 20 | 0 | 0.05 | 0.5 | 20 |
| 2 | 60 | 50 | 35 | 35 | 0 | 0.5 | 20 |
| 3 | 110 | 75 | 30 | 30 | 0.25 | 1.0 | 30 |
| 4 | 150 | 80 | 0 | 0 | 0 | 0 | 35 |

Units are degrees/second at full stick deflection (base, before Extra).
No evidence these changed after 2022; the Aug 2024 aim-assist reduction
(PC −25%) did not document preset speed changes. Hipfire 1–3/5–8 and
ADS 5–8 full rows are **unverified** and not implemented.

`Target Angle Vel Cutoff` is a real VPK field; its interpretation as the
aim-assist rotational-compensation threshold is player theory
(experimental), documented in docs/SOURCES.md, unused in calculations.

## Preset → preset conversion

Preserve effective speed: `new_coefficient = old × (source_base / target_base)`.

Yaw:pitch ratios differ per level (ADS1 35/35, ADS2 60/50, ADS3 110/75),
so both axes cannot be preserved simultaneously. Three modes:

- **Horizontal**: factor = source_yaw / target_yaw. Vertical error remains
  (e.g. 4-1→4-2 vertical ≈ −17% at base speed).
- **Vertical**: factor = source_pitch / target_pitch.
- **Balanced**: factor = √(yaw_ratio × pitch_ratio); yaw/pitch errors are
  equal magnitude, opposite sign (log-scale).

Preset level numbers are **not** linear: 4-1→4-2 yaw scales ×60/35 ≈ 1.71,
pitch ×50/35 ≈ 1.43. Dividing coefficients by 2 is wrong (regression
tested). Example 4-1→4-2 horizontal: 2.9 → 2.9×35/60 = 1.692 → slider 1.7.

Rounding: results round to the in-game 0.1 step (half up, with a 1e-9
epsilon against float error, e.g. 1.65 → 1.7), clamped to minimum 0.1.
Error percentages in the engine are computed from the rounded slider value
(what the player actually sets), not the exact value.

What conversion cannot preserve: Extra Yaw/Pitch, ramp delay/time and
cutoff belong to the base level and change with it. 4-1 and 4-2 share
cutoff 20; 4-3 has 30; 4-4 has 35.

## Preset → ALC conversion

ALC slider ranges are not officially published. Observed/claimed:
Response Curve 0–30, Extra max ≈250, ramp sliders in %, Yaw/Pitch max 500.
Claimed ADS Yaw minimum 60 is **unverified** (single unreliable source,
whose other bounds contradict observed values).

Parameter mapping implemented in `src/alc.js`:

| ALC parameter | Value | Evidence |
|---|---|---|
| Deadzone | None = 0%, Small = 3% | 0 verified; 3% convention (sources give 3–5%) |
| Outer Threshold | 2% | convention |
| Response Curve | Linear = 0, Classic = 10 | 0 verified; 10 mainstream, 8 minority |
| Yaw / Pitch Speed | 240 / 200 (hipfire 4) | verified (VPK) |
| Turning Extra Yaw / Pitch | 220 / 0 | verified (VPK) |
| Turning Ramp-up Time / Delay | 30% / 0% | experimental (% = seconds × 100) |
| ADS Yaw / Pitch Speed | preset base, or rescaled (below) | verified / approx. when rescaled |
| ADS Turning Extra Yaw / Pitch | preset Extra × scale | experimental |
| ADS Ramp-up Time / Delay | ramp/delay seconds × 100, capped 100% | experimental |
| Per-optic coefficients | unchanged, or ÷ scale when rescaled | verified model |

Steady / Fine Aim / High Velocity curves and Large deadzone: no reliable
ALC equivalents — not offered.

### The 35/35 → 67/67 rescale (ADS 1)

ADS 1 base speed 35/35 is below the claimed ALC ADS Yaw minimum (60). If
that minimum is real, 35 cannot be entered. The tool therefore searches
integer ALC base speeds ≥ 60 (preserving the preset yaw:pitch ratio) and
divides every coefficient by the same scale factor, choosing the base that
minimises the worst per-optic rounding error at the 0.1 coefficient step
(pitch-base rounding error included). Effective speeds are unchanged
except for rounding.

For the reference coefficient set used in tests
(2.9/3.4/3.2/3.3/4.0/4.0/4.0/7.8) the optimum is base **67/67**
(scale ≈ 1.914), coefficients 1.5/1.8/1.7/1.7/2.1/2.1/2.1/4.1, max
effective-speed error ≈ 1.3%. The optimum depends on the entered
coefficients; with none entered it falls back to 60/60. If the real
slider allows 35, entering 35/35 with original coefficients is exact —
this caveat is documented here and in the in-page Methodology, not on the
main UI (owner decision).

ADS 2 base 60/50 and ADS 3 base 110/75 fit the claimed range directly;
coefficients carry over unchanged, zero rounding error.

### Aim assist separation

ALC does not disable aim assist. Target Compensation and Melee Target
Compensation are independent toggles in Settings → Controller → Advanced
Look Controls (EA documentation). "Aim Assist Off Training" = these ALC
parameters + manually switching Target Compensation off (Melee optional).
Sensitivity conversion and aim assist are separate systems; the UI
therefore titles output "Suggested ALC settings", never "equivalent".

## Known errors / non-equivalence summary

- Preset→preset: one axis exact (or balanced split), other axis off by the
  ratio mismatch; Extra/ramp/cutoff change with base level; 0.1 rounding.
- Preset→ALC: base speeds exact (ADS 2/3/4) or ≤ ~1–2% rounding (ADS 1
  rescale); curve/deadzone/outer-threshold are convention values; ramp %
  and Extra scaling experimental; peak outer-stick feel may differ.
- Nothing in this tool is claimed to be 100% equivalent.
