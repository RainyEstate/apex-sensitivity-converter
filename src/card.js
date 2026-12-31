import { OPTICS } from './data.js';
import { convertAll } from './engine.js';
import { convertPresetToALC } from './alc.js';
import { readInputs } from './state.js';
import { translations } from './i18n.js';
import { basicKeys, turnKeys, formatSetting, formatResult } from './display.js';

export function cardData(state, fields, kind, t) {
  const { coefficients, invalid } = readInputs(state.raw);
  if (invalid.length) return { error: t('invalid') };
  const alc = state.tab === 'alc';
  if (!alc && !Object.keys(coefficients).length) return { error: t('emptyCard') };
  const { lookLevel, curve, deadzone } = alc ? state : fields;
  if (!lookLevel || !curve || !deadzone) return { error: t('missing') };

  const source = lookLevel + '-' + (alc ? state.adsLevel : state.source);
  const target = lookLevel + '-' + state.target;
  const compare = kind === 'compare';
  const title = kind === 'after' ? target : source;
  const full = kind === 'full' ? convertPresetToALC({ ...state, coefficients }) : null;
  const batch = compare || kind === 'after'
    ? convertAll(coefficients, state.source, state.target, state.mode) : null;
  const rows = OPTICS.map((id, i) => {
    const value = coefficients[id];
    const raw = value == null ? '—' : Number.isInteger(value) ? value.toFixed(1) : String(value);
    const result = full ? full.optics[i] : batch?.[id];
    return [t(id), raw, result ? formatResult(result, t) : raw];
  });
  const suffix = translations.en[curve].replaceAll(' ', '');
  const name = compare ? source + '-to-' + target : (full ? 'ALC-' : '') + title + '-' + suffix;
  return { filename: 'Apex-' + name + '.png', title, target, compare, full, rows,
    heading: t(kind), mode: t(state.mode), curve: t(curve), deadzone: t(deadzone) };
}

const ink = '#f7f7f8', soft = '#d5d6dd', muted = '#a6a8b2', accent = '#ff7057';
const sans = '"Segoe UI", -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
const mono = 'Consolas, Menlo, "Roboto Mono", monospace';

// Fixed pixel coordinates keep the PNG independent of browser zoom and DPR.
export function renderCard(data, t) {
  const { full, compare, rows } = data;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = full ? 1920 : 1350;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#151619';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textBaseline = 'middle';
  function text(value, x, y, size, color, width, right = false, weight = 600, font = sans) {
    ctx.font = weight + ' ' + size + 'px ' + font;
    ctx.fillStyle = color;
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillText(value, x, y, width);
  }
  function rule(y, strong = false) {
    ctx.fillStyle = strong ? '#46474e' : '#303136';
    ctx.fillRect(68, y, 944, 2);
  }
  function number(value, x, y, width, color = ink) {
    const numeric = /^[\d.%]+$/.test(value);
    text(value, x, y, numeric ? (full ? 46 : 60) : 34, numeric ? color : muted,
      width, true, 700, numeric ? mono : sans);
  }

  ctx.save();
  ctx.translate(65, 51);
  ctx.scale(1.8, 1.8);
  ctx.fillStyle = accent;
  ctx.fill(new Path2D('M1 27 13 4h6L7 27zm11 0 8-15 11 15h-7l-3.6-5.3L18 27Z'));
  ctx.restore();
  text(t('game'), 142, 80, 38, ink, 390);
  text(data.heading, 1012, 80, 36, accent, 470, true);
  if (full) text(t('from'), 68, 160, 30, muted, 400);
  const y = full ? 260 : 225;
  if (compare) {
    text(data.title, 62, y, 130, ink, 220, false, 700);
    text('→', 290, y, 86, muted, 105);
    text(data.target, 414, y, 130, accent, 220, false, 700);
  } else {
    text(data.title, 58, y, 176, ink, 490, false, 700);
  }
  text(data.curve, 1012, y - 32, 48, ink, compare ? 330 : 465, true);
  text(t('deadzone') + ' · ' + data.deadzone, 1012, y + 36, 34, soft, 340, true, 500);
  rule(356, true);

  if (full) {
    text(t('basic'), 68, 412, 34, accent, 700);
    basicKeys.forEach((key, i) => {
      const x = 68 + i * 324;
      text(t(key), x, 482, 32, soft, 305, false, 500);
      text(formatSetting(key, full.basic[key], t), x, 545, 48, ink, 305, false, 700);
    });
    rule(608, true);
    text(t('turn'), 68, 666, 34, accent, 440);
    text(t('hipfire'), 784, 666, 32, muted, 214, true);
    text(t('ads'), 1012, 666, 32, muted, 214, true);
    turnKeys.forEach((key, i) => {
      const line = 749 + 78 * i;
      rule(line - 40);
      text(t(key), 68, line, 36, soft, 495, false, 500);
      number(formatSetting(key, full.hipfire[key], t), 784, line, 212);
      number(formatSetting(key, full.ads[key], t), 1012, line, 212);
    });
    rule(1194, true);
    text(t('perOptic'), 68, 1250, 34, accent, 870);
  } else {
    text(compare ? t('optic') + '   /   ' + data.mode : t('perOptic'), 68, 419, 34, muted, 535);
    if (compare) text(data.title, 758, 419, 36, soft, 190, true);
    text(compare ? data.target : data.title, 1012, 419, 36, accent, 205, true);
  }
  rows.forEach(([label, original, result], i) => {
    const line = full ? 1328 + i * 65 : 518 + i * 95;
    rule(line - (full ? 33 : 48));
    text(label, 68, line, full ? 35 : 42, soft, 465, false, 500);
    if (compare) number(original, 758, line, 222, soft);
    number(result, 1012, line, compare ? 232 : 465, compare ? accent : ink);
  });
  rule(canvas.height - 104, true);
  text('Apex Sensitivity Converter', 68, canvas.height - 52, 30, muted, 925, false, 500);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(), 'image/png'));
}
