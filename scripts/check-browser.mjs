import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { devServer } from './dev.mjs';

const preview = 'standalone/Apex-Sensitivity-Converter-Preview.html';
assert.deepEqual(readFileSync(preview), readFileSync('dist/index.html'));
const folder = '.work/screens';
mkdirSync(folder, { recursive: true });
const viewports = [
  [2560,1440], [1920,1080], [1440,900], [1280,720], [390,844],
  [980,880], [1024,576,1.25], [853,600,1.5], [420,640], [320,640],
];
const errors = [];
const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
const server = devServer().listen(0,'127.0.0.1');
await once(server,'listening');
const url = 'http://127.0.0.1:' + server.address().port + '/';

async function exercise(width,height,scale,offline) {
  const mobile = width <= 420;
  const ctx = await browser.newContext({
    viewport:{width,height}, deviceScaleFactor:scale, isMobile:mobile, hasTouch:mobile,
    locale:'zh-CN', offline, reducedMotion:'reduce',
  });
  // Supply the exact dev-server document, even on PCs where local HTTP content
  // gets third-party scripts injected in transit. All app requests are still audited.
  if (!offline) {
    const response = await fetch(url);
    assert.equal(response.status, 200);
    const body = await response.text();
    assert.equal(body, readFileSync('index.html','utf8'));
    await ctx.route(url, route=>route.fulfill({contentType:'text/html; charset=utf-8', body}));
  }
  const page = await ctx.newPage();
  page.setDefaultTimeout(4000);
  page.on('pageerror', e=>errors.push(e.message));
  page.on('console', msg=>{ if(msg.type()==='error') errors.push(msg.text()); });
  page.on('request', req=>{
    const u = req.url();
    if (!u.startsWith(offline ? 'file:' : url) && !u.startsWith('data:')) errors.push('Unexpected request to '+new URL(u).origin);
  });
  const $ = s=>page.locator(s);
  const click = s=>mobile ? $(s).tap() : $(s).click();
  const pick = (key,val)=>click('[name="'+key+'"][value="'+val+'"] + span');
  const first = $('#levels-1x');
  const outputs = $('#levels output');
  const actions = act=>click('[data-action="'+act+'"]');
  const check = async (tab,lang) => {
    const issues = await page.evaluate(({tab,width})=>{
      const problems = [];
      const bounds = el=>el.getBoundingClientRect();
      const on = el=>el.getClientRects().length>0;
      if (document.documentElement.scrollWidth>innerWidth || innerWidth!==width) problems.push('viewport');
      if (/NaN|Infinity|undefined|Copy results|复制结果/.test(document.body.innerText)) problems.push('unexpected text');
      for (const el of document.querySelectorAll('button,th,td,dt,dd,label span,[data-control]>span,h1')) {
        if (on(el) && (el.scrollWidth>el.clientWidth+1 || bounds(el).right>innerWidth+1)) {
          problems.push('overflow '+el.textContent);
        }
      }
      const panel = document.getElementById(tab);
      if (width>820 && innerHeight>=720 && bounds(panel).bottom>innerHeight) problems.push('panel bottom '+bounds(panel).bottom);
      const rows = Array.from(panel.querySelectorAll('.inputs tbody tr'));
      const center = el=>bounds(el).left+bounds(el).width/2;
      const x = center(rows[0].querySelector('input'));
      const y = center(rows[0].lastElementChild);
      for (const row of rows) {
        if (Math.abs(center(row.querySelector('input'))-x)>1 || Math.abs(center(row.lastElementChild)-y)>1) problems.push('alignment');
      }
      return problems;
    },{tab,width});
    assert.deepEqual(issues,[],[width,height,tab,lang,issues].join(' '));
    if (!offline) {
      await page.mouse.move(0,0);
      await page.screenshot({path:folder+'/'+tab+'-'+lang+'-'+width+'.png', fullPage:true, animations:'disabled'});
    }
  };

  await page.goto(offline ? pathToFileURL(preview).href : url);
  assert.equal(await $('input[type=text]').count(),16);
  assert.ok(await $('input[type=text]').evaluateAll(nodes=>nodes.every(n=>!n.value && !n.placeholder)));
  assert.deepEqual(await outputs.allTextContents(), Array(8).fill('—'));
  if (!offline && width===1440) await page.screenshot({path:folder+'/blank.png'});
  await first.evaluate(el=>el.dispatchEvent(new InputEvent('beforeinput', {
    inputType:'insertFromPaste', data:'2.8 3.1 3.5', cancelable:true,
  })));
  assert.equal(await $('#levels-3x').inputValue(),'3.5');
  await actions('clear');
  await pick('source',1);
  await first.pressSequentially('2.');
  assert.equal(await first.inputValue(),'2.');
  assert.equal(await first.evaluate(el=>el.selectionStart),2);
  await first.press('9');
  assert.equal(await outputs.first().innerText(),'1.7');
  await first.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'levels-2x');
  await pick('mode','vertical');
  assert.equal(await outputs.first().innerText(),'2.0');
  await pick('mode','balanced');
  assert.equal(await outputs.first().innerText(),'1.8');
  await pick('mode','horizontal');
  await actions('swap');
  assert.equal(await first.inputValue(),'2.9');
  assert.equal(await outputs.first().innerText(),'5.0');
  await actions('swap');
  await first.fill('2.9foo');
  assert.equal(await outputs.first().innerText(),'—');
  assert.equal(await first.getAttribute('aria-invalid'),'true');
  await first.fill('0.1');
  await pick('target',8);
  assert.equal(await outputs.first().innerText(),'超出范围');
  await pick('target',2);
  await first.fill('2.9050');
  await click('#alcTab');
  assert.equal(await $('#alc-1x').inputValue(),'2.9050');
  await $('#alc-1x').fill('');
  assert.equal(await $('#perOptic dd').first().textContent(),'—');
  await pick('lookLevel',8);
  await pick('adsLevel',2);
  assert.deepEqual(await $('.turn tbody tr:first-child td').allTextContents(),['500','60']);
  await pick('deadzone','small');
  assert.equal(await $('#basic dd').first().textContent(),'需实测');
  await pick('curve','classic');
  assert.equal(await $('#basic dd').last().textContent(),'10');
  await pick('deadzone','none');
  await pick('curve','linear');
  await pick('lookLevel',4);
  await pick('adsLevel',1);
  await actions('defaults');
  assert.deepEqual(await $('#perOptic dd').allTextContents(),Array(8).fill('1.0'));
  await actions('clear');
  assert.deepEqual(await $('#perOptic dd').allTextContents(),Array(8).fill('—'));
  const example = ['2.9','2.7','3.0','3.4','3.6','3.8','4.1','2.5'];
  for(let i=0;i<8;i++) await $('#alc input[type=text]').nth(i).fill(example[i]);
  await click('#levelsTab');
  assert.deepEqual(await $('#levels input[type=text]').evaluateAll(ns=>ns.map(n=>n.value)),example);
  assert.deepEqual(await outputs.allTextContents(),['1.7','1.6','1.8','2.0','2.1','2.2','2.4','1.5']);
  for(const lang of ['zh','en']) {
    await check('levels',lang);
    await click('#alcTab');
    assert.deepEqual(await $('#perOptic dd').allTextContents(),example);
    await check('alc',lang);
    await click('#info');
    assert.equal(await $('dialog').isVisible(),true);
    assert.equal(await $('dialog h2').innerText(),lang==='zh'?'计算说明':'Methodology');
    await page.keyboard.press('Escape');
    assert.equal(await $('dialog').isVisible(),false);
    await click('#levelsTab');
    await click('#lang');
    assert.equal(await first.inputValue(),'2.9');
  }
  await $('#levelsTab').press('ArrowRight');
  assert.ok(await $('#alc').isVisible());
  await $('#alcTab').press('ArrowLeft');
  await $('[name=source]:checked').press('ArrowRight');
  assert.equal(await $('[name=source]:checked').inputValue(),'2');
  await actions('clear');
  assert.deepEqual(await outputs.allTextContents(),Array(8).fill('—'));
  await actions('defaults');
  assert.deepEqual(await outputs.allTextContents(),Array(8).fill('1.0'));
  await ctx.close();
  console.log(width+'×'+height+' @'+scale+' '+(offline?'offline':'web')+' OK');
}

try {
  for (const [w,h,d=1] of viewports) await exercise(w,h,d,false);
  for (const [w,h] of [[1440,900],[390,844]]) await exercise(w,h,1,true);
  assert.deepEqual(errors,[]);
  console.log('No console errors or unexpected network requests.');
} finally {
  server.close();
  await browser.close();
}
