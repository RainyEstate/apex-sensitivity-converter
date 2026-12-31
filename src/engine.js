import { ADS, MODES, OPTIC, OPTICS, levelAt } from './data.js';

export function validateCoefficient(value) {
  if (value == null || value === '') return { ok: false, error: 'blank' };
  if (!Number.isFinite(value)) return { ok: false, error: 'number' };
  if (value < OPTIC.min || value > OPTIC.max) return { ok: false, error: 'range' };
  return { ok: true };
}

// Compare on the integer tick grid. Only compensate for machine precision at a tie.
export function roundToSlider(value) {
  if (!Number.isFinite(value)) throw new TypeError('Invalid number');
  const ticks = value / OPTIC.step;
  return Math.round(ticks + 2 * Number.EPSILON * ticks) / (1 / OPTIC.step);
}

export function conversionFactor(sourceLevel, targetLevel, mode = 'horizontal') {
  return ratio(levelAt(ADS, sourceLevel), levelAt(ADS, targetLevel), mode);
}

function ratio(s, t, mode) {
  if (!MODES.includes(mode)) throw new RangeError('Invalid mode');
  if (mode === 'horizontal') return s.yaw / t.yaw;
  if (mode === 'vertical') return s.pitch / t.pitch;
  return 2 / (t.yaw / s.yaw + t.pitch / s.pitch);
}

const delta = (actual, goal) => 100 * (actual / goal - 1);

// For balanced mode the two sides of the minimum have different slopes.
// Compare both adjacent ticks, even when the nearest one looks obvious.
export function matchSpeed(value, source, target, mode = 'balanced') {
  const before = { yaw: source.yaw * value, pitch: source.pitch * value };
  const a = target.yaw / source.yaw;
  const b = target.pitch / source.pitch;
  const factor = ratio(source, target, mode);
  const exact = value * factor;
  const cost = k => Math.max(Math.abs(a * k / value - 1), Math.abs(b * k / value - 1));
  const ticks = 1 / OPTIC.step;
  let slider = roundToSlider(exact);
  if (mode === 'balanced') {
    const lo = Math.floor(exact * ticks) / ticks;
    const hi = Math.ceil(exact * ticks) / ticks;
    slider = cost(lo) + 4 * Number.EPSILON < cost(hi) ? lo : hi;
  }
  slider = Math.min(OPTIC.max, Math.max(OPTIC.min, slider));
  const after = { yaw: target.yaw * slider, pitch: target.pitch * slider };
  return {
    input: value, factor, exact, slider, before, after,
    clamped: exact < OPTIC.min - 1e-12 || exact > OPTIC.max + 1e-12,
    errorPct: { yaw: delta(after.yaw, before.yaw), pitch: delta(after.pitch, before.pitch) },
    exactErrorPct: { yaw: delta(target.yaw * exact, before.yaw), pitch: delta(target.pitch * exact, before.pitch) },
    roundingErrorPct: delta(slider, exact),
  };
}

export function convertCoefficient(value, sourceLevel, targetLevel, mode = 'horizontal') {
  if (!validateCoefficient(value).ok) throw new TypeError('Invalid coefficient');
  return matchSpeed(value, levelAt(ADS, sourceLevel), levelAt(ADS, targetLevel), mode);
}

export function convertAll(values, sourceLevel, targetLevel, mode = 'horizontal') {
  conversionFactor(sourceLevel, targetLevel, mode);
  return Object.fromEntries(OPTICS.map(id => {
    const check = validateCoefficient(values[id]);
    if (!check.ok) return [id, check];
    const result = convertCoefficient(values[id], sourceLevel, targetLevel, mode);
    return [id, result.clamped ? { ok: false, error: 'outside', analysis: result } : { ok: true, ...result }];
  }));
}

export function presetDifferences(sourceLevel, targetLevel) {
  const s = levelAt(ADS, sourceLevel);
  const t = levelAt(ADS, targetLevel);
  const extra = p => ({ yaw: p.accelMaxYaw, pitch: p.accelMaxPitch });
  const pair = key => ({ source: s[key], target: t[key] });
  return {
    yawRatio: s.yaw / t.yaw, pitchRatio: s.pitch / t.pitch,
    canPreserveBoth: s.yaw * t.pitch === s.pitch * t.yaw,
    cutoff: pair('cutoff'), extra: { source: extra(s), target: extra(t) },
    delay: pair('delay'), ramp: pair('ramp'),
  };
}
