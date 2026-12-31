import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ADS_PRESETS, OPTICS, conversionFactor, convertCoefficient, convertAll,
  roundToSlider, validateCoefficient, presetDifferences,
} from '../src/engine.js';

const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

test('same preset conversion is identity', () => {
  for (const level of [1, 2, 3, 4]) {
    for (const mode of ['horizontal', 'vertical', 'balanced']) {
      assert.equal(conversionFactor(level, level, mode), 1);
      const r = convertCoefficient(2.9, level, level, mode);
      assert.equal(r.slider, 2.9);
      assert.ok(close(r.errorPct.yaw, 0));
      assert.ok(close(r.errorPct.pitch, 0));
    }
  }
});

test('4-1 -> 4-2 horizontal preserves yaw speed (2.9 -> 1.7)', () => {
  const r = convertCoefficient(2.9, 1, 2, 'horizontal');
  assert.ok(close(r.factor, 35 / 60));
  assert.ok(close(r.exact, 2.9 * 35 / 60));
  assert.equal(r.slider, 1.7);
  assert.ok(Math.abs(r.errorPct.yaw) < 1); // rounding only
  // Pitch cannot be preserved at the same time: ~ -17%.
  assert.ok(r.exactErrorPct.pitch < -16 && r.exactErrorPct.pitch > -18);
});

test('halving (divide by 2) is NOT equivalent for 1 -> 2', () => {
  const halvedYaw = ADS_PRESETS[2].yaw * (2.9 / 2);
  const originalYaw = ADS_PRESETS[1].yaw * 2.9;
  assert.ok(halvedYaw < originalYaw * 0.9);
});

test('4-2 -> 4-3 horizontal and vertical factors differ', () => {
  assert.ok(close(conversionFactor(2, 3, 'horizontal'), 60 / 110));
  assert.ok(close(conversionFactor(2, 3, 'vertical'), 50 / 75));
  const r = convertCoefficient(1.7, 2, 3, 'horizontal');
  assert.equal(r.slider, 0.9);
  assert.ok(Math.abs(r.exactErrorPct.yaw) < 1e-9);
});

test('4-3 -> 4-1 vertical preserves pitch speed', () => {
  const r = convertCoefficient(1.0, 3, 1, 'vertical');
  assert.ok(close(r.factor, 75 / 35));
  assert.ok(Math.abs(r.exactErrorPct.pitch) < 1e-9);
  assert.ok(r.exactErrorPct.yaw < -30); // yaw becomes much slower
});

test('balanced mode splits the error between yaw and pitch', () => {
  const r = convertCoefficient(2.9, 1, 2, 'balanced');
  assert.ok(close(r.factor, Math.sqrt((35 / 60) * (35 / 50))));
  // Equal magnitude, opposite sign (in log terms) before rounding.
  assert.ok(r.exactErrorPct.yaw > 0 && r.exactErrorPct.pitch < 0);
  assert.ok(Math.abs(Math.log1p(r.exactErrorPct.yaw / 100) +
                      Math.log1p(r.exactErrorPct.pitch / 100)) < 1e-9);
});

test('batch conversion covers all 8 optics', () => {
  const values = { '1x': 2.9, '2x': 3.4, '3x': 3.2, '4x': 3.3, '6x': 4.0, '8x': 4.0, '10x': 4.0, seer: 7.8 };
  const out = convertAll(values, 1, 2, 'horizontal');
  assert.deepEqual(OPTICS.map(o => out[o.id].slider), [1.7, 2.0, 1.9, 1.9, 2.3, 2.3, 2.3, 4.6]);
  assert.ok(Object.values(out).every(r => r.ok));
});

test('invalid input is rejected / reported, not silently converted', () => {
  assert.equal(validateCoefficient(NaN).ok, false);
  assert.equal(validateCoefficient(0).ok, false);
  assert.equal(validateCoefficient(-1).ok, false);
  assert.equal(validateCoefficient('2.9').ok, false);
  assert.throws(() => convertCoefficient(0, 1, 2), TypeError);
  assert.throws(() => conversionFactor(1, 9), RangeError);
  assert.throws(() => conversionFactor(1, 2, 'diagonal'), RangeError);
  const out = convertAll({ '1x': -1 }, 1, 2);
  assert.equal(out['1x'].ok, false);
  assert.equal(out['2x'].ok, false); // missing value
});

test('slider rounding to 0.1 step', () => {
  assert.equal(roundToSlider(1.6916666), 1.7);
  assert.equal(roundToSlider(1.65), 1.7);
  assert.equal(roundToSlider(1.64), 1.6);
  assert.equal(roundToSlider(4.55), 4.6);
  assert.equal(roundToSlider(2.0), 2.0);
  // Tiny results clamp to the smallest slider step instead of 0.
  const r = convertCoefficient(0.1, 4, 1, 'horizontal'); // exact ~0.43, no clamp
  assert.equal(r.clamped, false);
  const tiny = convertCoefficient(0.1, 1, 4, 'horizontal'); // exact ~0.023
  assert.equal(tiny.slider, 0.1);
  assert.equal(tiny.clamped, true);
});

test('preset differences expose what cannot be preserved', () => {
  const d = presetDifferences(1, 3);
  assert.equal(d.canPreserveBoth, false);
  assert.deepEqual(d.cutoff, { source: 20, target: 30 });
  assert.equal(presetDifferences(2, 2).canPreserveBoth, true);
});
