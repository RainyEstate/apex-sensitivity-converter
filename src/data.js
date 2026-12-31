// Fixed snapshot. Raw game fields are kept independent of menu recommendations.
export const SNAPSHOT = Object.freeze({
  source: 'https://www.reddit.com/r/CompetitiveApex/comments/wvr1w8/values_for_standard_sensitivities_from_vpk_files/',
  date: '2022-08', build: null, evidence: 'community-extraction',
  accelerationCurve: 'cfg/aimassist/accelcurve.txt',
  points: [[0.3, 0.15], [0.6, 0.4], [1, 1]],
});

function readTable(table, rows) {
  return Object.freeze(Object.fromEntries(rows.map((row, index) => {
    const [yaw, pitch, accelMaxYaw, accelMaxPitch, delay, ramp, cutoff] = row;
    const level = index + 1;
    return [level, Object.freeze({
      table, index, level, yaw, pitch, accelMaxYaw, accelMaxPitch, delay, ramp, cutoff,
      accelerationCurve: SNAPSHOT.accelerationCurve,
    })];
  })));
}

// Column order: yaw, pitch, accel max yaw/pitch, delay (s), ramp (s), cutoff.
export const LOOK = readTable('Looksensitivity', [
  [ 50,  50,  60,   0, .05, .50, 20],
  [ 80,  50, 150, 120,   0, .30, 30],
  [160, 120, 220,   0,   0, .33, 50],
  [240, 200, 220,   0,   0, .30, 55],
  [380, 240,   0,   0,   0,   0, 60],
  [450, 300,   0,   0,   0,   0, 60],
  [500, 500,   0,   0,   0,   0, 60],
  [500, 500,   0,   0,   0,   0, -1],
]);

export const ADS = readTable('Looksensitivity_zoomed', [
  [ 35,  35, 20,  0, .05, .5, 20],
  [ 60,  50, 35, 35,   0, .5, 20],
  [110,  75, 30, 30, .25,  1, 30],
  [150,  80,  0,  0,   0,  0, 35],
  [200,  90,  0,  0,   0,  0, 50],
  [450, 300,  0,  0,   0,  0, -1],
  [500, 500,  0,  0,   0,  0, -1],
  [500, 500,  0,  0,   0,  0, -1],
]);

export const OPTICS = Object.freeze(['1x', '2x', '3x', '4x', '6x', '8x', '10x', 'seer']);
export const MODES = Object.freeze(['horizontal', 'vertical', 'balanced']);

// Working envelope of this preview, NOT measured game limits. See docs/SOURCES.md.
export const OPTIC = Object.freeze({ min: 0.1, max: 12, step: 0.1, neutral: 1 });
export const SPEED = Object.freeze({ min: 1, max: 500, step: 1 });
export const MENU = Object.freeze({
  version: 'preview-1', evidence: 'community-starting-points',
  lookYaw: SPEED, lookPitch: SPEED, adsYaw: SPEED, adsPitch: SPEED,
  extra: { min: 0, max: 250, step: 1 },
  percent: { min: 0, max: 100, step: 1 },
  curves: { linear: 0, classic: 10, steady: null, fineAim: null, highVelocity: null },
  deadzones: { none: 0, small: null, large: null },
  outerThreshold: 2,
});

export function levelAt(table, level) {
  if (!Number.isInteger(level) || !Object.hasOwn(table, level)) throw new RangeError('Invalid level');
  return table[level];
}
