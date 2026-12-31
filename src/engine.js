// Apex Legends controller sensitivity conversion engine.
// Pure math, no DOM. Data: community VPK extraction (2022), see docs/RESEARCH.md.

export const ADS_PRESETS = {
  1: { level: 1, yaw: 35,  pitch: 35, extraYaw: 20, extraPitch: 0,  delay: 0.05, ramp: 0.5, cutoff: 20 },
  2: { level: 2, yaw: 60,  pitch: 50, extraYaw: 35, extraPitch: 35, delay: 0,    ramp: 0.5, cutoff: 20 },
  3: { level: 3, yaw: 110, pitch: 75, extraYaw: 30, extraPitch: 30, delay: 0.25, ramp: 1.0, cutoff: 30 },
  4: { level: 4, yaw: 150, pitch: 80, extraYaw: 0,  extraPitch: 0,  delay: 0,    ramp: 0,   cutoff: 35 },
};

export const OPTICS = [
  { id: '1x',   label: '1x / Iron Sights' },
  { id: '2x',   label: '2x Optic' },
  { id: '3x',   label: '3x Optic' },
  { id: '4x',   label: '4x Optic' },
  { id: '6x',   label: '6x Optic' },
  { id: '8x',   label: '8x Optic' },
  { id: '10x',  label: '10x Optic' },
  { id: 'seer', label: 'Seer Passive' },
];

export const MODES = ['horizontal', 'vertical', 'balanced'];
export const SLIDER_STEP = 0.1;
// Observed in-game menu extremes; exact bounds unverified (docs/RESEARCH.md).
export const OBSERVED_MIN = 0.1;
export const OBSERVED_MAX = 12.0;

export function getPreset(level) {
  const p = ADS_PRESETS[level];
  if (!p) throw new RangeError(`Unsupported ADS preset level: ${level}`);
  return p;
}

/**
 * Multiplier that maps a per-optic coefficient from source to target preset.
 * Effective speed = preset base speed x coefficient (same coefficient for
 * yaw and pitch), so horizontal and vertical cannot both be preserved
 * unless the yaw/pitch ratios happen to match.
 */
export function conversionFactor(sourceLevel, targetLevel, mode = 'horizontal') {
  const s = getPreset(sourceLevel);
  const t = getPreset(targetLevel);
  const yawRatio = s.yaw / t.yaw;
  const pitchRatio = s.pitch / t.pitch;
  switch (mode) {
    case 'horizontal': return yawRatio;
    case 'vertical': return pitchRatio;
    case 'balanced': return Math.sqrt(yawRatio * pitchRatio);
    default: throw new RangeError(`Unknown conversion mode: ${mode}`);
  }
}

export function roundToSlider(value, step = SLIDER_STEP) {
  if (!Number.isFinite(value)) throw new TypeError(`Not a finite number: ${value}`);
  // Avoid binary float artifacts like 1.7000000000000002.
  return Math.round(Math.round(value / step + 1e-9) * step * 10) / 10;
}

export function validateCoefficient(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return { ok: false, error: 'not-a-number' };
  }
  if (value <= 0) return { ok: false, error: 'must-be-positive' };
  return { ok: true, warning: value > OBSERVED_MAX ? 'above-observed-max' : null };
}

/**
 * Convert one per-optic coefficient.
 * Returns exact value, slider-rounded value, effective yaw/pitch before and
 * after (using the rounded slider value, i.e. what the game will actually
 * apply), and percentage errors relative to the source effective speeds.
 */
export function convertCoefficient(value, sourceLevel, targetLevel, mode = 'horizontal') {
  const v = validateCoefficient(value);
  if (!v.ok) throw new TypeError(`Invalid coefficient ${value}: ${v.error}`);
  const s = getPreset(sourceLevel);
  const t = getPreset(targetLevel);
  const factor = conversionFactor(sourceLevel, targetLevel, mode);
  const exact = value * factor;
  const slider = Math.max(SLIDER_STEP, roundToSlider(exact));
  const before = { yaw: s.yaw * value, pitch: s.pitch * value };
  const after = { yaw: t.yaw * slider, pitch: t.pitch * slider };
  const afterExact = { yaw: t.yaw * exact, pitch: t.pitch * exact };
  const pct = (a, b) => ((a - b) / b) * 100;
  return {
    input: value,
    factor,
    exact,
    slider,
    clamped: slider !== roundToSlider(exact),
    warning: v.warning,
    before,
    after,
    errorPct: { yaw: pct(after.yaw, before.yaw), pitch: pct(after.pitch, before.pitch) },
    exactErrorPct: { yaw: pct(afterExact.yaw, before.yaw), pitch: pct(afterExact.pitch, before.pitch) },
    roundingErrorPct: pct(slider, exact),
  };
}

/** Batch-convert a map of opticId -> coefficient. Invalid entries are reported, not thrown. */
export function convertAll(values, sourceLevel, targetLevel, mode = 'horizontal') {
  const results = {};
  for (const optic of OPTICS) {
    const raw = values[optic.id];
    const check = validateCoefficient(raw);
    results[optic.id] = check.ok
      ? { ok: true, ...convertCoefficient(raw, sourceLevel, targetLevel, mode) }
      : { ok: false, error: check.error, input: raw };
  }
  return results;
}

/** Parameter differences that a coefficient conversion cannot preserve. */
export function presetDifferences(sourceLevel, targetLevel) {
  const s = getPreset(sourceLevel);
  const t = getPreset(targetLevel);
  return {
    yawRatio: s.yaw / t.yaw,
    pitchRatio: s.pitch / t.pitch,
    canPreserveBoth: Math.abs(s.yaw / t.yaw - s.pitch / t.pitch) < 1e-9,
    cutoff: { source: s.cutoff, target: t.cutoff },
    extra: {
      source: { yaw: s.extraYaw, pitch: s.extraPitch },
      target: { yaw: t.extraYaw, pitch: t.extraPitch },
    },
    delay: { source: s.delay, target: t.delay },
    ramp: { source: s.ramp, target: t.ramp },
  };
}
