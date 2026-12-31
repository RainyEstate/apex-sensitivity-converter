import { OPTICS, OPTIC } from './data.js';
import { validateCoefficient } from './engine.js';

export function initialState() {
  return {
    tab: 'levels', source: 3, target: 2, mode: 'horizontal',
    lookLevel: 3, adsLevel: 3, curve: 'linear', deadzone: 'none',
    raw: {},
  };
}

export function parseInput(raw = '') {
  const text = raw.trim().normalize('NFKC').replace(',', '.');
  if (!text) return { error: 'blank' };
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return { error: 'number' };
  const value = Number(text);
  const check = validateCoefficient(value);
  return check.ok ? { value } : check;
}

export function readInputs(raw) {
  const coefficients = {};
  const invalid = [];
  for (const id of OPTICS) {
    const parsed = parseInput(raw[id]);
    if (!parsed.error) coefficients[id] = parsed.value;
    else if (parsed.error !== 'blank') invalid.push(id);
  }
  return { coefficients, invalid };
}

// A single user-initiated text insertion can cover consecutive rows.
// Accept the entire group or leave it for ordinary single-field validation.
export function fillSeries(raw, id, text) {
  const start = OPTICS.indexOf(id);
  const parts = text.trim().split(/\s+/);
  if (start < 0 || parts.length < 2 || start + parts.length > OPTICS.length ||
      parts.some(part => parseInput(part).error)) return false;
  parts.forEach((part, index) => { raw[OPTICS[start + index]] = part; });
  return true;
}

export function edit(state, action) {
  switch (action) {
    case 'defaults':
      state.raw = Object.fromEntries(OPTICS.map(id => [id, OPTIC.neutral.toFixed(1)]));
      break;
    case 'clear':
      state.raw = {};
      break;
    case 'swap':
      [state.source, state.target] = [state.target, state.source];
      break;
    default:
      throw new RangeError('Unknown action');
  }
}
