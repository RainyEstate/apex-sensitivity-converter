import { ADS, LOOK, MENU, MODES, OPTICS, OPTIC } from './data.js';
import { convertAll } from './engine.js';
import { convertPresetToALC } from './alc.js';
import { edit, fillSeries, initialState, readInputs } from './state.js';
import { translations } from './i18n.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
const state = initialState();
let lang = navigator.language.startsWith('zh') ? 'zh' : 'en';
try {
  const stored = localStorage.getItem('asc-lang');
  if (stored === 'en' || stored === 'zh') lang = stored;
} catch { /* Local files and private browsing can disable storage. */ }

const range = [OPTIC.min, OPTIC.max].map(x => x.toFixed(1)).join('–');
const t = key => translations[lang][key].replace('{range}', range);
const keys = {
  source: Object.keys(ADS), target: Object.keys(ADS), mode: MODES,
  lookLevel: Object.keys(LOOK), adsLevel: Object.keys(ADS),
  curve: Object.keys(MENU.curves).filter(key => MENU.curves[key] !== null),
  deadzone: Object.keys(MENU.deadzones),
};
const basicKeys = ['deadzone', 'outerThreshold', 'responseCurve'];
const turnKeys = ['yaw', 'pitch', 'extraYaw', 'extraPitch', 'ramp', 'delay'];
const percent = new Set(['deadzone', 'outerThreshold', 'ramp', 'delay']);

function element(parent, tag, key) {
  const el = document.createElement(tag);
  if (key) el.dataset.text = key;
  parent.append(el);
  return el;
}

// Mount a single set of native radio groups for pointer and arrow-key navigation.
for (const field of $$('[data-control]')) {
  const key = field.dataset.control;
  const legend = element(field, 'span', key);
  legend.id = key + 'Label';
  const group = element(field, 'div');
  group.className = 'segments';
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-labelledby', legend.id);
  for (const value of keys[key]) {
    const label = element(group, 'label');
    const input = element(label, 'input');
    input.type = 'radio';
    input.name = key;
    input.value = value;
    const number = typeof state[key] === 'number';
    const span = element(label, 'span', number ? null : value);
    if (number) span.textContent = value;
    input.addEventListener('change', () => {
      state[key] = number ? Number(value) : value;
      calculate();
    });
  }
}

const inputs = [];
const results = { levels: {}, alc: {} };
for (const table of $$('.inputs')) {
  const tab = table.closest('section').id;
  for (const id of OPTICS) {
    const tr = table.tBodies[0].insertRow();
    const heading = element(tr, 'th');
    heading.scope = 'row';
    const label = element(heading, 'label', id);
    const input = element(tr.insertCell(), 'input');
    input.type = 'text';
    input.id = tab + '-' + id;
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.dataset.optic = id;
    label.htmlFor = input.id;
    inputs.push(input);
    const result = element(tr.insertCell(), 'output');
    results[tab][id] = result;
    result.setAttribute('for', input.id);
    input.addEventListener('beforeinput', event => {
      if (event.inputType !== 'insertFromPaste' || !event.data || !event.cancelable) return;
      if (fillSeries(state.raw, id, event.data)) {
        event.preventDefault();
        calculate();
      }
    });
    input.addEventListener('input', () => {
      state.raw[id] = input.value;
      calculate();
    });
  }
}

const settings = {};
for (const key of turnKeys) {
  const row = $('.turn tbody').insertRow();
  element(row, 'th', key).scope = 'row';
  settings[key] = [row.insertCell(), row.insertCell()];
}
function list(container, entries) {
  return Object.fromEntries(entries.map(key => {
    const pair = element(container, 'div');
    element(pair, 'dt', key);
    return [key, element(pair, 'dd')];
  }));
}
const basic = list($('#basic'), basicKeys);
const optics = list($('#perOptic'), OPTICS);

function displayResult(el, value) {
  const outside = value.error === 'outside';
  el.className = outside ? 'outside' : value.slider == null ? 'empty' : '';
  el.textContent = outside ? t('outside') : value.slider?.toFixed(1) ?? '—';
}

function displaySetting(cell, key, value) {
  cell.textContent = value == null ? t('manual') : value + (percent.has(key) ? '%' : '');
  cell.classList.toggle('manual', value == null);
}

function calculate() {
  const { coefficients, invalid } = readInputs(state.raw);
  for (const input of inputs) {
    const id = input.dataset.optic;
    const raw = state.raw[id] ?? '';
    if (input.value !== raw) input.value = raw;
    if (invalid.includes(id)) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', 'message');
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }
  let outside;
  if (state.tab === 'levels') {
    const batch = convertAll(coefficients, state.source, state.target, state.mode);
    for (const id of OPTICS) displayResult(results.levels[id], batch[id]);
    outside = Object.values(batch).some(row => row.error === 'outside');
  } else {
    const alc = convertPresetToALC({ ...state, coefficients });
    for (const key of basicKeys) displaySetting(basic[key], key, alc.basic[key]);
    for (const key of turnKeys) {
      displaySetting(settings[key][0], key, alc.hipfire[key]);
      displaySetting(settings[key][1], key, alc.ads[key]);
    }
    for (const entry of alc.optics) {
      displayResult(optics[entry.id], entry);
      displayResult(results.alc[entry.id], entry);
    }
    outside = alc.optics.some(row => row.error === 'outside');
  }
  $('#message').textContent = [invalid.length && t('invalid'), outside && t('limit')].filter(Boolean).join(' ');
}

function render() {
  for (const input of $$('input[type=radio]')) input.checked = String(state[input.name]) === input.value;
  for (const tab of $$('[role=tab]')) {
    const selected = tab.dataset.tab === state.tab;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.dataset.tab).hidden = !selected;
  }
  calculate();
}

function localize() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  for (const label of $$('[data-text]')) label.textContent = t(label.dataset.text);
  $('#lang span').textContent = lang === 'zh' ? 'EN' : '中文';
  $('#lang').setAttribute('aria-label', t('language'));
  $('#tabs').setAttribute('aria-label', t('tabs'));
  $('#swap').setAttribute('aria-label', t('swap'));
  $('#notes').replaceChildren();
  for (const [title, body] of translations[lang].notes) {
    element($('#notes'), 'h3').textContent = title;
    element($('#notes'), 'p').textContent = body.replace('{range}', range);
  }
  render();
}

for (const tab of $$('[role=tab]')) {
  tab.addEventListener('click', () => {
    state.tab = tab.dataset.tab;
    render();
  });
}
$('#tabs').addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const first = event.key === 'Home' || (event.key !== 'End' && state.tab === 'alc');
  const tab = first ? $('#levelsTab') : $('#alcTab');
  tab.focus();
  tab.click();
});
for (const button of $$('[data-action]')) {
  button.addEventListener('click', () => {
    edit(state, button.dataset.action);
    render();
  });
}
$('#lang').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('asc-lang', lang); } catch { /* In-memory preference only. */ }
  localize();
});
$('#info').addEventListener('click', () => $('dialog').showModal());
$('dialog').addEventListener('click', e => { if (e.target === $('dialog')) e.target.close(); });
localize();
