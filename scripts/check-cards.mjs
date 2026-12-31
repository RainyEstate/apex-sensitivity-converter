import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

import { once } from 'node:events';
import { devServer } from './dev.mjs';

const out = '.work/examples/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
const sample = (process.env.CARD_SAMPLE || '1.5 2 2.5 3 3.5 4 4.5 5').split(' ');
const errors = [];
const server = devServer().listen(0, '127.0.0.1');
await once(server, 'listening');
const url = 'http://127.0.0.1:' + server.address().port + '/';

async function check(width, height, locale, offline = true) {
  const mobile = width < 600;
  const context = await browser.newContext({ viewport: { width, height }, locale, offline,
    deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  if (!offline) {
    const body = await (await fetch(url)).text();
    assert.equal(body, readFileSync('index.html', 'utf8'));
    await context.route(url, route => route.fulfill({ contentType: 'text/html; charset=utf-8', body }));
  }
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (/^https?:/.test(r.url()) && (offline || !r.url().startsWith(url))) errors.push(r.url()); });
  await page.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype;
    const draw = proto.fillText;
    proto.fillText = function (...args) {
      if (!this.lines) window.lines = this.lines = [];
      this.lines.push(args[0]);
      draw.apply(this, args);
    };
  });
  await page.goto(offline ? pathToFileURL('standalone/Apex-Sensitivity-Converter-Preview.html').href : url);
  const $ = s => page.locator(s);
  const click = s => $(s).click();
  const pick = (key, value) => click('[name="' + key + '"][value="' + value + '"] + span');
  const choose = (key, value) => $('#card select[name="' + key + '"]').selectOption(value);
  const open = () => click('#generate');
  const close = async () => { await click('#card .dismiss'); await $('#card').waitFor({ state: 'detached' }); };
  const mode = key => click('[data-kind="' + key + '"]');
  const blocked = async () => {
    assert.equal(await $('#card a').getAttribute('href'), null);
    assert.ok(await $('#card p').innerText());
  };
  const ready = async () => {
    await $('#card a[href]').waitFor();
    assert.ok(await $('#card').evaluate(el => el.scrollWidth <= el.clientWidth));
    return page.evaluate(() => window.lines);
  };
  const save = async (name, full = false) => {
    const lines = await ready();
    const [download] = await Promise.all([page.waitForEvent('download'), click('#card a')]);
    assert.equal(download.suggestedFilename(), 'Apex-' + name + '.png');
    const path = out + locale + '-' + download.suggestedFilename();
    await download.saveAs(path);
    const file = readFileSync(path);
    assert.equal(file.readUInt32BE(16), 1080);
    assert.equal(file.readUInt32BE(20), full ? 1920 : 1350);
    const preview = await $('#card img').evaluate(async img => {
      const blob = await (await fetch(img.src)).blob();
      return new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(blob);
      });
    });
    assert.equal(file.toString('base64'), preview);
    return lines;
  };
  await open();
  await blocked();
  await close();
  await pick('source', 1);
  await pick('target', 1);
  await $('#levels-1x').fill('1.25');
  await open();
  await blocked();
  await choose('lookLevel', '8');
  await choose('curve', 'highVelocity');
  await blocked();
  await choose('deadzone', 'large');
  const single = await ready();
  assert.ok(single.includes('8-1') && single.includes('1.25'));
  assert.equal(single.filter(x => x === '—').length, 7);
  await choose('lookLevel', '4');
  await choose('curve', 'linear');
  await choose('deadzone', 'none');
  await close();
  await pick('target', 2);
  const inputs = $('#levels input[type=text]');
  for (const [i, v] of sample.entries()) await inputs.nth(i).fill(v);
  const results = await $('#levels output').allTextContents();
  const original = sample.map(v => Number(v).toFixed(1));
  await page.screenshot({ path: out + locale + '-levels-' + width + '.png', scale: 'css' });
  await open();
  const current = await save('4-1-Linear');
  assert.deepEqual(current.slice(-17,-1).filter((_, i) => i % 2), original);
  await mode('after');
  const after = await save('4-2-Linear');
  assert.equal(after[2], '4-2');
  assert.deepEqual(after.slice(-17,-1).filter((_, i) => i % 2), results);
  await mode('compare');
  const both = await save('4-1-to-4-2');
  assert.deepEqual(both.slice(-25,-1).filter((_, i) => i % 3), original.flatMap((x, i) => [x, results[i]]));
  const screenshot = tab => page.screenshot({ path: out + locale + '-' + tab + '-' + width + '.png', scale: 'css' });
  await screenshot('compare');
  await close();
  await click('#alcTab');
  await pick('lookLevel', 4);
  await pick('adsLevel', 1);
  await open();
  const full = await save('ALC-4-1-Linear', true);
  const values = await $('#basic dd,.turn td,#perOptic dd').allTextContents();
  assert.equal(values.length, 23);
  assert.deepEqual([...full.slice(7,13).filter((_, i) => i % 2),
    ...full.slice(16,34).filter((_, i) => i % 3), ...full.slice(-17,-1).filter((_, i) => i % 2)], values);
  await screenshot('alc');
  await mode('original');
  assert.deepEqual(await ready(), current);
  await close();
  await click('[data-action=clear]');
  await pick('deadzone', 'small');
  await click('#lang');
  await open();
  const partial = await ready();
  assert.equal(partial.filter(v => v === '—').length, 8);
  assert.ok(partial.includes(await $('#basic dd').first().innerText()));
  await close();
  await click('#levelsTab');
  await open();
  await blocked();
  await close();
  await inputs.first().fill('bad');
  await open();
  await blocked();
  await close();
  await inputs.first().fill('12');
  await inputs.last().fill('1');
  await pick('source', 8);
  await pick('target', 1);
  await pick('mode', 'vertical');
  await open();
  await mode('after');
  const outside = await ready();
  assert.equal(outside.filter(x => x === '—').length, 6);
  assert.equal(outside[2], '4-1');
  assert.deepEqual(outside.slice(-17,-1).filter((_, i) => i % 2), await $('#levels output').allTextContents());
  await context.close();
  console.log(offline ? 'Offline PNG checks passed' : 'Web PNG checks passed', locale, width);
}
try {
  await check(1440, 900, 'zh-CN', false);
  await check(390, 844, 'en');
  await check(320, 640, 'en');
  await check(390, 844, 'zh-CN');
  assert.deepEqual(errors, []);
} finally { server.close(); await browser.close(); }
