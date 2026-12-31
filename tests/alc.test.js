import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convertPresetToALC, chooseAdsBase } from '../src/alc.js';
import { ADS_PRESETS } from '../src/engine.js';

const EXAMPLE = { '1x': 2.9, '2x': 3.4, '3x': 3.2, '4x': 3.3, '6x': 4.0, '8x': 4.0, '10x': 4.0, seer: 7.8 };
const param = (r, key) => r.params.find((p) => p.key === key).value;

test('4-3 linear maps to known VPK-based ALC values', () => {
  const r = convertPresetToALC({ adsLevel: 3, curve: 'linear', deadzone: 'small', coefficients: EXAMPLE });
  assert.equal(param(r, 'yawSpeed'), 240);
  assert.equal(param(r, 'pitchSpeed'), 200);
  assert.equal(param(r, 'turningExtraYaw'), 220);
  assert.equal(param(r, 'adsYawSpeed'), 110);
  assert.equal(param(r, 'adsPitchSpeed'), 75);
  assert.equal(param(r, 'responseCurve'), 0);
  assert.equal(r.base.rescaled, false);
  assert.equal(r.maxAbsError, 0); // coefficients unchanged
});

test('4-2 base fits claimed slider range, coefficients unchanged', () => {
  const r = convertPresetToALC({ adsLevel: 2, coefficients: EXAMPLE });
  assert.equal(param(r, 'adsYawSpeed'), 60);
  assert.equal(param(r, 'adsPitchSpeed'), 50);
  assert.deepEqual(r.optics.map((o) => o.slider), [2.9, 3.4, 3.2, 3.3, 4.0, 4.0, 4.0, 7.8]);
});

test('4-1 rescales base above claimed minimum with small error', () => {
  const r = convertPresetToALC({ adsLevel: 1, coefficients: EXAMPLE });
  assert.equal(r.base.rescaled, true);
  assert.ok(r.base.baseYaw >= 60);
  assert.ok(r.maxAbsError < 2, `max error ${r.maxAbsError}%`);
  // Effective 1x yaw stays near 35 * 2.9 = 101.5
  assert.ok(Math.abs(r.optics[0].after.yaw - 101.5) / 101.5 < 0.02);
});

test('chooseAdsBase preserves yaw:pitch ratio', () => {
  const b = chooseAdsBase(ADS_PRESETS[1], [2.9]);
  assert.equal(b.baseYaw, b.basePitch); // 35/35 preset
});

test('classic curve and deadzone options', () => {
  const r = convertPresetToALC({ adsLevel: 3, curve: 'classic', deadzone: 'none', coefficients: EXAMPLE });
  assert.equal(param(r, 'responseCurve'), 10);
  assert.equal(param(r, 'deadzone'), 0);
  assert.equal(r.params.find((p) => p.key === 'responseCurve').confidence, 'approx');
});

test('ramp/delay are flagged experimental, base speeds verified', () => {
  const r = convertPresetToALC({ adsLevel: 3, coefficients: EXAMPLE });
  assert.equal(r.params.find((p) => p.key === 'adsRampUpTime').confidence, 'experimental');
  assert.equal(param(r, 'adsRampUpTime'), 100);
  assert.equal(param(r, 'adsRampUpDelay'), 25);
  assert.equal(r.params.find((p) => p.key === 'yawSpeed').confidence, 'verified');
});

test('invalid inputs rejected', () => {
  assert.throws(() => convertPresetToALC({ adsLevel: 9, coefficients: EXAMPLE }), RangeError);
  assert.throws(() => convertPresetToALC({ adsLevel: 1, curve: 'steady', coefficients: EXAMPLE }), RangeError);
  assert.throws(() => convertPresetToALC({ adsLevel: 1, coefficients: { ...EXAMPLE, '1x': 0 } }), TypeError);
});

test('partial coefficients: blanks stay blank, no fake results', () => {
  const r = convertPresetToALC({ adsLevel: 1, coefficients: { '1x': 2.9 } });
  assert.equal(typeof r.optics[0].slider, 'number');
  assert.equal(r.optics[1].slider, null);
  const empty = convertPresetToALC({ adsLevel: 2, coefficients: {} });
  assert.ok(empty.optics.every((o) => o.slider === null));
  assert.equal(empty.maxAbsError, null);
  assert.equal(param(empty, 'adsYawSpeed'), 60); // base params still generated
});
