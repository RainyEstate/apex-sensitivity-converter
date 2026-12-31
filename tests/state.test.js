import { test } from 'node:test';
import assert from 'node:assert/strict';
import { edit, fillSeries, initialState, parseInput, readInputs } from '../src/state.js';
import { translations } from '../src/i18n.js';
import { OPTICS } from '../src/data.js';

test('blank, malformed, locale and intermediate decimal text', () => {
  for (const s of ['','  ','\t']) assert.equal(parseInput(s).error,'blank');
  for (const s of ['12.1','0.09','0','-1','1x','1.2.3','1e2','NaN','Infinity','.','1 2','0x1']) {
    assert.ok(parseInput(s).error, s);
  }
  for (const [s,v] of [['1.',1],['.1',.1],['２．９',2.9],['12,0',12],['1.23456',1.23456]]) {
    assert.equal(parseInput(s).value,v);
  }
});

test('swap exchanges only levels, preserves raw inputs across tools and is reversible', () => {
  const state = initialState();
  assert.deepEqual(state.raw,{});
  state.raw = {'2x':'1.2350',seer:'bad'};
  const original = structuredClone(state);
  edit(state,'swap');
  assert.deepEqual([state.source,state.target],[original.target,original.source]);
  assert.deepEqual(state.raw,original.raw);
  edit(state,'swap');
  assert.deepEqual(state,original);
  state.tab = 'alc';
  state.raw['1x'] = '2.';
  assert.deepEqual(readInputs(state.raw),{coefficients:{'1x':2,'2x':1.235},invalid:['seer']});
});

test('default, partial delete and clear leave levels unchanged', () => {
  const state = initialState();
  edit(state,'defaults');
  assert.equal(Object.keys(state.raw).length,8);
  assert.ok(OPTICS.every(id=>state.raw[id]==='1.0'));
  state.raw['1x']='';
  assert.equal(Object.keys(readInputs(state.raw).coefficients).length,7);
  edit(state,'clear');
  assert.deepEqual(state,initialState());
});

test('multi-row insertion is atomic and starts at the chosen optic', () => {
  const raw = { '1x': '1.50' };
  assert.ok(fillSeries(raw, '2x', '1.2  1.4\t2.0\n2.3'));
  assert.equal(fillSeries(raw, '8x', '1.2 bad 4'), false);
  assert.equal(fillSeries(raw, 'seer', '1 2'), false);
  assert.deepEqual(raw, { '1x':'1.50', '2x':'1.2', '3x':'1.4', '4x':'2.0', '6x':'2.3' });
});

test('matching localized keys, optic labels and methodology sections', () => {
  const {zh,en} = translations;
  assert.deepEqual(Object.keys(zh).sort(),Object.keys(en).sort());
  assert.ok(OPTICS.every(id=>zh[id] && en[id] && zh[id]!==en[id]));
  assert.equal(zh.notes.length,en.notes.length);
  assert.ok(en.notes.every(([title,body])=>title && body));
});
