import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convertPresetToALC, chooseAdsBase } from '../src/alc.js';
import { ADS } from '../src/data.js';

const sample = { '1x': 2.9, '2x': 3.4, '3x': 3.2, '4x': 3.3, '6x': 4, '8x': 4, '10x': 4, seer: 7.8 };
const grid = { min: 60, max: 500, step: 1 };
const forced = { yaw: grid, pitch: grid };
const defaults = { lookLevel: 4, adsLevel: 1, coefficients: sample };

test('all 64 pairs map independently to bounded menu candidates in menu order', () => {
  const look = [
    [50,50,60,0,50,5],[80,50,150,120,30,0],[160,120,220,0,33,0],[240,200,220,0,30,0],
    [380,240,0,0,0,0],[450,300,0,0,0,0],[500,500,0,0,0,0],[500,500,0,0,0,0],
  ];
  const zoom = [
    [35,35,20,0,50,5],[60,50,35,35,50,0],[110,75,30,30,100,25],[150,80,0,0,0,0],
    [200,90,0,0,0,0],[450,300,0,0,0,0],[500,500,0,0,0,0],[500,500,0,0,0,0],
  ];
  for (let lookLevel=1; lookLevel<=8; lookLevel++) for (let adsLevel=1; adsLevel<=8; adsLevel++) {
    const r = convertPresetToALC({lookLevel, adsLevel, coefficients: sample});
    assert.deepEqual(Object.values(r.hipfire), look[lookLevel-1]);
    assert.deepEqual(Object.values(r.ads), zoom[adsLevel-1]);
    assert.deepEqual(r.basic, {deadzone:0, outerThreshold:2, responseCurve:0});
    assert.equal(r.base.rescaled, false);
    assert.equal(r.maxAbsError,0);
    assert.deepEqual(r.optics.map(o=>o.slider), [2.9,3.4,3.2,3.3,4,4,4,7.8]);
    for (const set of [r.hipfire,r.ads]) Object.values(set).forEach((v,i) => {
      assert.ok(Number.isInteger(v) && v >= 0 && v <= [500,500,250,250,100,100][i]);
    });
  }
});

test('a hypothetical 60 floor reproduces 67/67 only with these inputs, with the actual worst error', () => {
  const r = convertPresetToALC(defaults,forced);
  assert.deepEqual([r.ads.yaw,r.ads.pitch],[67,67]);
  assert.equal(r.ads.extraYaw,20);
  assert.deepEqual(r.optics.map(o=>o.slider),[1.5,1.8,1.7,1.7,2.1,2.1,2.1,4.1]);
  assert.ok(Math.abs(r.maxAbsError-(113.9/112-1)*100)<1e-10);
  assert.ok(Math.abs(r.optics[0].after.yaw-101.5)/101.5<.02);
});

test('pitch bound alone triggers a search on ADS 2', () => {
  const r = convertPresetToALC({...defaults,adsLevel:2}, {pitch:grid});
  assert.ok(r.base.rescaled);
  assert.deepEqual([r.ads.yaw,r.ads.pitch],[73,61]);
  assert.ok(Math.abs(r.maxAbsError-1.14583333333333)<1e-9);
});

test('constrained minimax matches an independent exhaustive three-slider search', () => {
  const yaw = {min:60,max:90,step:3};
  const pitch = {min:62,max:84,step:2};
  const inputs = [1.45, 2.6, 3.1, 4.05];
  let best = Infinity;
  for (let y=60;y<=90;y+=3) for (let p=62;p<=84;p+=2) {
    let worst = 0;
    for (const v of inputs) {
      let cost = Infinity;
      for (let k=1;k<=120;k++) {
        const a = Math.abs(y*k/10-60*v)/(60*v);
        const b = Math.abs(p*k/10-50*v)/(50*v);
        cost = Math.min(cost,Math.max(a,b));
      }
      worst = Math.max(worst,cost);
    }
    best = Math.min(best,worst);
  }
  const found = chooseAdsBase(ADS[2],inputs,yaw,pitch);
  assert.ok(Math.abs(found.worst-best)<1e-10);
  assert.equal((found.yaw-60)%3,0);
  assert.equal((found.pitch-62)%2,0);
});

test('partial and absent entries contribute no phantom coefficients', () => {
  const single = convertPresetToALC({...defaults,coefficients:{'1x':2.9,'2x':null,'3x':''}},forced);
  assert.equal(single.base.yaw,single.base.pitch);
  assert.equal(single.base.yaw,145);
  assert.equal(single.optics[0].slider,.7);
  assert.ok(single.optics.slice(1).every(x=>x.slider===null));
  const blank = convertPresetToALC({lookLevel:2,adsLevel:2});
  assert.equal(blank.ads.yaw,60);
  assert.ok(blank.optics.every(o=>o.slider===null));
  assert.equal(blank.maxAbsError,null);
  const blocked = convertPresetToALC({...defaults,coefficients:{}},forced);
  assert.equal(blocked.base,null);
  assert.equal(blocked.ads.yaw,null);
  assert.equal(blocked.ads.pitch,null);
});

test('an unreachable multiplier is not shown as a valid match', () => {
  const r = convertPresetToALC({...defaults,coefficients:{'1x':.1}},forced);
  assert.equal(r.optics[0].error,'outside');
  assert.equal(r.optics[0].slider,null);
  assert.equal(r.maxAbsError,null);
});

test('classic starting point, unresolved small and large deadzones', () => {
  for (const deadzone of ['small','large']) {
    const r = convertPresetToALC({...defaults,curve:'classic',deadzone});
    assert.equal(r.basic.deadzone,null);
    assert.equal(r.basic.responseCurve,10);
  }
});

test('unknown curves, levels, deadzones, invalid grids and coefficients rejected', () => {
  for (const curve of ['fineAim','steady','highVelocity','toString','']) {
    assert.throws(()=>convertPresetToALC({...defaults,curve}),RangeError);
  }
  for (const arg of [{adsLevel:9},{lookLevel:0},{lookLevel:undefined},{deadzone:'other'}]) {
    assert.throws(()=>convertPresetToALC({...defaults,...arg}),RangeError);
  }
  for (const arg of [0,NaN,12.01,'1x']) {
    assert.throws(()=>convertPresetToALC({...defaults,coefficients:{'1x':arg}}),TypeError);
  }
  assert.throws(()=>chooseAdsBase(ADS[1],[],{...grid,step:0}),RangeError);
});
