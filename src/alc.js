import { ADS, LOOK, MENU, OPTICS, levelAt } from './data.js';
import { matchSpeed, validateCoefficient } from './engine.js';

function allowed(n, { min, max, step }) {
  return Number.isInteger(n) && n >= min && n <= max && (n - min) % step === 0;
}

function checkGrid({ min, max, step }) {
  if (![min, max, step].every(Number.isSafeInteger) || min < 1 || max < min || step < 1 || max > 500) {
    throw new RangeError('Invalid speed grid');
  }
}

// Only change base speeds when required by a supplied menu profile.
// When forced, consider BOTH axes, not just multiples of the yaw.
export function chooseAdsBase(source, entries, yaw = MENU.adsYaw, pitch = MENU.adsPitch) {
  checkGrid(yaw);
  checkGrid(pitch);
  if (entries.some(v => !validateCoefficient(v).ok)) throw new TypeError('Invalid coefficient');
  if (allowed(source.yaw, yaw) && allowed(source.pitch, pitch)) {
    return { yaw: source.yaw, pitch: source.pitch, rescaled: false };
  }
  if (!entries.length) return null;

  let best = null;
  const eps = 1e-12;
  for (let y = yaw.min; y <= yaw.max; y += yaw.step) {
    for (let p = pitch.min; p <= pitch.max; p += pitch.step) {
      const a = y / source.yaw;
      const b = p / source.pitch;
      // Even a continuous coefficient cannot beat this relative error.
      if (best && Math.abs(a - b) / (a + b) > best.worst + eps) continue;
      const candidate = { yaw: y, pitch: p };
      let worst = 0;
      for (const v of entries) {
        const { errorPct } = matchSpeed(v, source, candidate);
        worst = Math.max(worst, Math.abs(errorPct.yaw) / 100, Math.abs(errorPct.pitch) / 100);
        if (best && worst > best.worst + eps) break;
      }
      const change = (a - 1) ** 2 + (b - 1) ** 2;
      if (!best || worst < best.worst - eps ||
          (Math.abs(worst - best.worst) <= eps && change < best.change)) {
        best = { ...candidate, worst, change, rescaled: true };
      }
    }
  }
  return best;
}

function setting(map, key) {
  if (!Object.hasOwn(map, key) || map[key] === null) throw new RangeError('Unsupported setting');
  return map[key];
}

// Keep the raw fields intact. Menu candidates are community mappings, not a claim
// about the physical duration or peak speed of a retail game build.
function turnSettings(raw, base, yaw, pitch) {
  const candidate = (v, grid) => allowed(v, grid) ? v : null;
  const percent = sec => candidate(Math.round(sec * 100), MENU.percent);
  return {
    yaw: candidate(base?.yaw, yaw),
    pitch: candidate(base?.pitch, pitch),
    extraYaw: candidate(raw.accelMaxYaw, MENU.extra),
    extraPitch: candidate(raw.accelMaxPitch, MENU.extra),
    ramp: percent(raw.ramp),
    delay: percent(raw.delay),
  };
}

export function convertPresetToALC({
  lookLevel, adsLevel, curve = 'linear', deadzone = 'none', coefficients = {},
}, { yaw = MENU.adsYaw, pitch = MENU.adsPitch } = {}) {
  const look = levelAt(LOOK, lookLevel);
  const source = levelAt(ADS, adsLevel);
  const basic = {
    deadzone: MENU.deadzones[deadzone],
    outerThreshold: MENU.outerThreshold,
    responseCurve: setting(MENU.curves, curve),
  };
  if (!Object.hasOwn(MENU.deadzones, deadzone)) throw new RangeError('Unknown deadzone');

  const values = OPTICS.map(id => coefficients[id]).filter(v => v != null && v !== '');
  const base = chooseAdsBase(source, values, yaw, pitch);
  const optics = OPTICS.map(id => {
    const original = coefficients[id];
    if (!base || original == null || original === '') return { id, slider: null };
    const result = matchSpeed(original, source, base);
    return result.clamped
      ? { id, slider: null, error: 'outside', analysis: result }
      : { id, ...result };
  });
  const errors = optics.flatMap(o => o.errorPct ? [Math.abs(o.errorPct.yaw), Math.abs(o.errorPct.pitch)] : []);
  return {
    base, basic, optics,
    hipfire: turnSettings(look, look, MENU.lookYaw, MENU.lookPitch),
    ads: turnSettings(source, base, yaw, pitch),
    maxAbsError: errors.length ? Math.max(...errors) : null,
  };
}
