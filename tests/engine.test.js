import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADS, LOOK, OPTICS } from '../src/data.js';
import {
  conversionFactor, convertCoefficient, convertAll, roundToSlider, validateCoefficient, presetDifferences,
} from '../src/engine.js';

// Independent transcription from the two corrected tables, menu levels 1–8.
const zoom = [
  [35,35,20,0,.05,.5,20], [60,50,35,35,0,.5,20], [110,75,30,30,.25,1,30],
  [150,80,0,0,0,0,35], [200,90,0,0,0,0,50], [450,300,0,0,0,0,-1],
  [500,500,0,0,0,0,-1], [500,500,0,0,0,0,-1],
];
const look = [
  [50,50,60,0,.05,.5,20], [80,50,150,120,0,.3,30], [160,120,220,0,0,.33,50],
  [240,200,220,0,0,.3,55], [380,240,0,0,0,0,60], [450,300,0,0,0,0,60],
  [500,500,0,0,0,0,60], [500,500,0,0,0,0,-1],
];
const modes = ['horizontal', 'vertical', 'balanced'];
const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-9, a + ' != ' + b);

test('16 historical rows, non-Titan sources, zero-based file offsets', () => {
  for (const [table, rows, name] of [[LOOK,look,'Looksensitivity'], [ADS,zoom,'Looksensitivity_zoomed']]) {
    assert.equal(Object.keys(table).length, 8);
    rows.forEach((row, index) => {
      const r = table[index+1];
      assert.equal(r.index, index);
      assert.equal(r.level, index+1);
      assert.equal(r.table, name);
      assert.equal(r.accelerationCurve, 'cfg/aimassist/accelcurve.txt');
      assert.deepEqual([r.yaw,r.pitch,r.accelMaxYaw,r.accelMaxPitch,r.delay,r.ramp,r.cutoff], row);
    });
  }
});

test('identity at every supported tick, level and mode', () => {
  for (let level = 1; level <= 8; level++) for (const mode of modes) {
    assert.equal(conversionFactor(level, level, mode), 1);
    for (let i = 1; i <= 120; i++) {
      const r = convertCoefficient(i/10, level, level, mode);
      assert.equal(r.slider, i/10);
      assert.deepEqual(r.errorPct, { yaw: 0, pitch: 0 });
      assert.equal(r.clamped, false);
    }
  }
});

// Independent brute force over every legal output tick. No analytical factor used.
for (const mode of modes) test(mode + ' minimizes the objective on the entire 8×8×120 grid', () => {
  for (let i=0; i<8; i++) for (let j=0; j<8; j++) for (let n=1; n<=120; n++) {
    let optimum = Infinity;
    const objective = tick => {
      const x = Math.abs(zoom[j][0]*tick / (zoom[i][0]*n) - 1);
      const y = Math.abs(zoom[j][1]*tick / (zoom[i][1]*n) - 1);
      return mode === 'horizontal' ? x : mode === 'vertical' ? y : Math.max(x,y);
    };
    for (let tick=1; tick<=120; tick++) optimum = Math.min(optimum, objective(tick));
    const r = convertCoefficient(n/10, i+1, j+1, mode);
    assert.ok(r.slider >= .1 && r.slider <= 12 && Number.isInteger(r.slider * 10));
    close(objective(r.slider * 10), optimum);
    close(r.errorPct.yaw, (zoom[j][0]*r.slider/(zoom[i][0]*n/10)-1)*100);
    close(r.errorPct.pitch, (zoom[j][1]*r.slider/(zoom[i][1]*n/10)-1)*100);
  }
});

test('ADS 1 → 2 horizontal preserves the requested axis before rounding, not halving', () => {
  const r = convertCoefficient(2.9, 1, 2);
  close(r.factor, 35/60);
  close(r.exact, 101.5/60);
  assert.equal(r.slider, 1.7);
  assert.deepEqual(r.after, { yaw: 102, pitch: 85 });
  close(r.exactErrorPct.pitch, -100/6);
  close(r.errorPct.pitch, -16.5/101.5*100);
  close(r.errorPct.yaw, .5/101.5*100);
  assert.ok(60*2.9/2 < r.before.yaw*.9);
});

test('ADS 2 → 3 has unequal factors, 3 → 1 vertical sacrifices yaw', () => {
  close(conversionFactor(2,3), 60/110);
  close(conversionFactor(2,3,'vertical'), 50/75);
  assert.equal(convertCoefficient(1.7,2,3).slider,.9);
  const r = convertCoefficient(1,3,1,'vertical');
  close(r.factor,75/35);
  close(r.exactErrorPct.pitch,0);
  assert.ok(r.exactErrorPct.yaw < -30);
});

test('balanced equalizes relative errors continuously but chooses the better adjacent tick', () => {
  const r = convertCoefficient(2.9,4,2,'balanced');
  close(r.exact, 5.658536585365854);
  close(r.exactErrorPct.yaw, -r.exactErrorPct.pitch);
  assert.equal(r.slider, 5.6);
  assert.ok(Math.abs(r.errorPct.yaw) < (5.7*50/232-1)*100);
});

test('eight independent inputs including the conditional Seer estimate', () => {
  const values = { '1x': 2.9, '2x': 3.4, '3x': 3.2, '4x': 3.3, '6x': 4, '8x': 4, '10x': 4, seer: 7.8 };
  const out = convertAll(values,1,2);
  assert.deepEqual(OPTICS.map(id => out[id].slider), [1.7,2,1.9,1.9,2.3,2.3,2.3,4.6]);
  assert.ok(Object.values(out).every(r => r.ok));
});

test('invalid level, mode and numeric types never fall back to valid numbers', () => {
  for (const value of [NaN, Infinity, -Infinity, null, undefined, '', '2.9', .09, 0, -1, 12.01]) {
    assert.equal(validateCoefficient(value).ok, false);
    assert.throws(() => convertCoefficient(value,1,2), TypeError);
  }
  for (const bad of [0, 1.1, '1', 'toString', 9, null]) assert.throws(() => conversionFactor(bad,2), RangeError);
  assert.throws(() => convertAll({},1,9), RangeError);
  assert.throws(() => conversionFactor(1,2,'diagonal'), RangeError);
  assert.throws(() => roundToSlider(Infinity), TypeError);
});

test('half-up on decimal ties, no early rounding', () => {
  for (let i=1; i<120; i++) assert.equal(roundToSlider((i+.5)/10), (i+1)/10);
  assert.equal(roundToSlider(1.65-1e-10), 1.6);
  assert.equal(roundToSlider(1.6916666), 1.7);
  close(convertCoefficient(1.2345678,2,3).exact,1.2345678*60/110);
});

test('bounds, partial and invalid entries retain distinct outcomes, no silent clipping', () => {
  const low = convertAll({'1x': .1,'2x': -1,'3x': 3},1,4);
  assert.equal(low['1x'].analysis.slider,.1);
  assert.equal(low['1x'].error,'outside');
  assert.equal(low['2x'].error,'range');
  assert.equal(low['3x'].slider,.7);
  assert.equal(low['4x'].error,'blank');
  assert.equal(convertAll({'1x':12},8,1)['1x'].error,'outside');
  assert.equal(convertCoefficient(.1,4,1).clamped,false);
});

test('cutoff, extra and timing deltas survive even where speeds match', () => {
  const d = presetDifferences(1,2);
  assert.equal(d.canPreserveBoth,false);
  assert.deepEqual(d.extra,{ source: {yaw:20,pitch:0}, target: {yaw:35,pitch:35} });
  assert.deepEqual(d.delay,{source:.05,target:0});
  assert.deepEqual(d.ramp,{source:.5,target:.5});
  assert.deepEqual(presetDifferences(1,3).cutoff,{source:20,target:30});
  assert.equal(presetDifferences(7,8).canPreserveBoth,true);
  assert.equal(presetDifferences(2,2).canPreserveBoth,true);
});
