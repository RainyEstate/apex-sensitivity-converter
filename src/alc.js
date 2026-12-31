// Preset -> ALC conversion. Pure math, no DOM.
// Evidence levels per parameter are documented in docs/RESEARCH.md:
//  - 'verified'     VPK preset values / multi-source agreement
//  - 'approx'       community convention (deadzone %, outer threshold, Classic curve)
//  - 'experimental' plausible but unconfirmed mapping (ramp % <-> seconds, extra scaling)

import { ADS_PRESETS, OPTICS, roundToSlider, validateCoefficient } from './engine.js';

export const HIPFIRE_4 = { yaw: 240, pitch: 200, extraYaw: 220, extraPitch: 0, delay: 0, ramp: 0.3 };

// Claimed (unverified) ALC ADS Yaw slider minimum. ADS 1 base yaw (35) is
// below it, so coefficients are rescaled against a higher ALC base speed.
export const CLAIMED_ADS_YAW_MIN = 60;

export const CURVES = { linear: 0, classic: 10 };
export const DEADZONES = { none: 0, small: 3 };
export const OUTER_THRESHOLD = 2;

/**
 * Choose an ALC ADS base speed + coefficient scale so effective speeds match
 * the preset. If the preset base already fits the claimed slider range,
 * coefficients carry over unchanged. Otherwise search integer base speeds
 * (preserving the preset yaw:pitch ratio) for the scale that minimises the
 * worst per-optic rounding error at the 0.1 coefficient step.
 */
export function chooseAdsBase(preset, coefficients) {
  if (preset.yaw >= CLAIMED_ADS_YAW_MIN) {
    return { baseYaw: preset.yaw, basePitch: preset.pitch, scale: 1, rescaled: false };
  }
  let best = null;
  for (let baseYaw = CLAIMED_ADS_YAW_MIN; baseYaw <= 300; baseYaw++) {
    const scale = baseYaw / preset.yaw;
    const basePitch = Math.round(preset.pitch * scale);
    let worst = 0;
    for (const c of coefficients) {
      const exact = c / scale;
      const rounded = Math.max(0.1, roundToSlider(exact));
      worst = Math.max(worst, Math.abs(rounded / exact - 1));
    }
    // Pitch base rounding also shifts vertical speed; count it too.
    worst = Math.max(worst, Math.abs(basePitch / (preset.pitch * scale) - 1));
    if (!best || worst < best.worst - 1e-12) {
      best = { baseYaw, basePitch, scale, worst, rescaled: true };
    }
  }
  return best;
}

const pct = (seconds) => Math.min(100, Math.round(seconds * 100));

/**
 * Convert a 4-x preset (hipfire 4 + ADS level) with per-optic coefficients
 * into a full ALC parameter set.
 */
export function convertPresetToALC({ adsLevel, curve = 'linear', deadzone = 'small', coefficients }) {
  const preset = ADS_PRESETS[adsLevel];
  if (!preset) throw new RangeError(`Unsupported ADS preset level: ${adsLevel}`);
  if (!(curve in CURVES)) throw new RangeError(`Unsupported response curve: ${curve}`);
  if (!(deadzone in DEADZONES)) throw new RangeError(`Unsupported deadzone: ${deadzone}`);

  // Partial input is allowed: null/undefined means "not filled in".
  const values = OPTICS.map((o) => coefficients[o.id] ?? null);
  for (const v of values) {
    if (v === null) continue;
    const check = validateCoefficient(v);
    if (!check.ok) throw new TypeError(`Invalid coefficient ${v}: ${check.error}`);
  }

  const base = chooseAdsBase(preset, values.filter((v) => v !== null));
  const optics = OPTICS.map((optic, i) => {
    const original = values[i];
    if (original === null) return { id: optic.id, label: optic.label, original: null, slider: null };
    const exact = original / base.scale;
    const slider = Math.max(0.1, roundToSlider(exact));
    const before = { yaw: preset.yaw * original, pitch: preset.pitch * original };
    const after = { yaw: base.baseYaw * slider, pitch: base.basePitch * slider };
    return {
      id: optic.id, label: optic.label, original, exact, slider, before, after,
      errorPct: {
        yaw: ((after.yaw - before.yaw) / before.yaw) * 100,
        pitch: ((after.pitch - before.pitch) / before.pitch) * 100,
      },
    };
  });

  const param = (key, value, unit, confidence) => ({ key, value, unit, confidence });
  const params = [
    param('deadzone', DEADZONES[deadzone], '%', deadzone === 'none' ? 'verified' : 'approx'),
    param('outerThreshold', OUTER_THRESHOLD, '%', 'approx'),
    param('responseCurve', CURVES[curve], '', curve === 'linear' ? 'verified' : 'approx'),
    param('yawSpeed', HIPFIRE_4.yaw, '', 'verified'),
    param('pitchSpeed', HIPFIRE_4.pitch, '', 'verified'),
    param('turningExtraYaw', HIPFIRE_4.extraYaw, '', 'verified'),
    param('turningExtraPitch', HIPFIRE_4.extraPitch, '', 'verified'),
    param('turningRampUpTime', pct(HIPFIRE_4.ramp), '%', 'experimental'),
    param('turningRampUpDelay', pct(HIPFIRE_4.delay), '%', 'experimental'),
    param('adsYawSpeed', base.baseYaw, '', base.rescaled ? 'approx' : 'verified'),
    param('adsPitchSpeed', base.basePitch, '', base.rescaled ? 'approx' : 'verified'),
    param('adsTurningExtraYaw', Math.round(preset.extraYaw * base.scale), '', 'experimental'),
    param('adsTurningExtraPitch', Math.round(preset.extraPitch * base.scale), '', 'experimental'),
    param('adsRampUpTime', pct(preset.ramp), '%', 'experimental'),
    param('adsRampUpDelay', pct(preset.delay), '%', 'experimental'),
  ];

  const filled = optics.filter((o) => o.slider !== null);
  const maxAbsError = filled.length ? Math.max(...filled.flatMap((o) => [Math.abs(o.errorPct.yaw), Math.abs(o.errorPct.pitch)])) : null;
  return { adsLevel, curve, deadzone, base, params, optics, maxAbsError };
}
