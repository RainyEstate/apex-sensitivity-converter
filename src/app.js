import { ADS_PRESETS, OPTICS, convertAll } from './engine.js';
import { convertPresetToALC } from './alc.js';

const I18N = {
  en: {
    navMethodology: 'Methodology',
    tabPreset: 'Sensitivity Converter', tabAlc: 'ALC Converter',
    current: 'Current', target: 'Target', mode: 'Mode',
    curve: 'Response curve', deadzone: 'Look deadzone',
    linear: 'Linear', classic: 'Classic', none: 'None', small: 'Small',
    modes: { horizontal: 'Horizontal', vertical: 'Vertical', balanced: 'Balanced' },
    colOptic: 'Optic', colCurrent: 'Current', colResult: 'Converted',
    copy: 'Copy results', copied: 'Copied', clear: 'Clear all',
    fillDefault: 'Use default 1.0',
    alcResultTitle: 'Suggested ALC settings',
    groups: { basic: 'Basic', hipfire: 'Hipfire', ads: 'ADS', optics: 'Per-optic sensitivity' },
    labels: {
      deadzone: 'Deadzone', outerThreshold: 'Outer Threshold', responseCurve: 'Response Curve',
      yawSpeed: 'Yaw Speed', pitchSpeed: 'Pitch Speed',
      turningExtraYaw: 'Turning Extra Yaw', turningExtraPitch: 'Turning Extra Pitch',
      turningRampUpTime: 'Turning Ramp-up Time', turningRampUpDelay: 'Turning Ramp-up Delay',
      adsYawSpeed: 'ADS Yaw Speed', adsPitchSpeed: 'ADS Pitch Speed',
      adsTurningExtraYaw: 'ADS Turning Extra Yaw', adsTurningExtraPitch: 'ADS Turning Extra Pitch',
      adsRampUpTime: 'ADS Ramp-up Time', adsRampUpDelay: 'ADS Ramp-up Delay',
    },
    footerDisclaimer: 'Unofficial fan tool. Not affiliated with Respawn Entertainment or Electronic Arts.',
  },
  zh: {
    navMethodology: '计算说明',
    tabPreset: '档位转换', tabAlc: 'ALC 转换',
    current: '当前灵敏度', target: '目标灵敏度', mode: '转换模式',
    curve: '响应曲线', deadzone: '视角死区',
    linear: '线性', classic: '经典', none: '无', small: '小',
    modes: { horizontal: '保水平', vertical: '保垂直', balanced: '折中' },
    colOptic: '倍镜', colCurrent: '当前灵敏度', colResult: '转换结果',
    copy: '复制结果', copied: '已复制', clear: '全部清空',
    fillDefault: '使用默认 1.0',
    alcResultTitle: 'ALC 建议参数',
    groups: { basic: '基础设置', hipfire: '腰射设置', ads: '开镜设置', optics: '各倍镜灵敏度' },
    labels: {
      deadzone: '死区', outerThreshold: '外部阈值', responseCurve: '响应曲线',
      yawSpeed: '水平速度', pitchSpeed: '垂直速度',
      turningExtraYaw: '转向额外水平速度', turningExtraPitch: '转向额外垂直速度',
      turningRampUpTime: '转向加速时间', turningRampUpDelay: '转向加速延迟',
      adsYawSpeed: '开镜水平速度', adsPitchSpeed: '开镜垂直速度',
      adsTurningExtraYaw: '开镜转向额外水平速度', adsTurningExtraPitch: '开镜转向额外垂直速度',
      adsRampUpTime: '开镜加速时间', adsRampUpDelay: '开镜加速延迟',
    },
    footerDisclaimer: '非官方粉丝工具，与 Respawn Entertainment、Electronic Arts 无关。',
  },
};

const state = {
  lang: localStorage.getItem('asc-lang') || (navigator.language.startsWith('zh') ? 'zh' : 'en'),
  tab: 'preset',
  source: 1, target: 2, mode: 'horizontal',
  alcLevel: 1, curve: 'linear', deadzone: 'small',
  values: {}, // opticId -> number; absent = blank
};
const $ = (s) => document.querySelector(s);
const t = () => I18N[state.lang];

function buildSegmented(el, options, current, onPick) {
  el.innerHTML = '';
  for (const opt of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = opt.label;
    btn.className = opt.value === current ? 'active' : '';
    btn.addEventListener('click', () => onPick(opt.value));
    el.appendChild(btn);
  }
}

function buildOpticRows(body, withResult) {
  body.innerHTML = '';
  for (const optic of OPTICS) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="optic-name">${optic.label}</td>
      <td><input class="optic-input" data-optic="${optic.id}" inputmode="decimal" autocomplete="off" aria-label="${optic.label}"></td>
      ${withResult ? '<td class="converted-cell"><span class="converted">—</span></td>' : ''}`;
    body.appendChild(tr);
    tr.querySelector('input').addEventListener('input', (e) => {
      const raw = e.target.value.trim();
      const num = parseFloat(raw);
      if (raw === '' || !Number.isFinite(num) || num <= 0) delete state.values[optic.id];
      else state.values[optic.id] = num;
      renderResults();
    });
  }
}

function syncInputs() {
  document.querySelectorAll('.optic-input').forEach((input) => {
    if (document.activeElement === input) return;
    const v = state.values[input.dataset.optic];
    input.value = v === undefined ? '' : v.toFixed(1);
  });
}

function renderResults() {
  // Preset panel
  const results = convertAll(state.values, state.source, state.target, state.mode);
  const rows = $('#presetBody').children;
  OPTICS.forEach((optic, i) => {
    const r = results[optic.id];
    rows[i].querySelector('.converted').textContent =
      state.values[optic.id] !== undefined && r.ok ? r.slider.toFixed(1) : '—';
  });
  renderAlcResults();
}

const ALC_GROUPS = [
  ['basic', ['deadzone', 'outerThreshold', 'responseCurve']],
  ['hipfire', ['yawSpeed', 'pitchSpeed', 'turningExtraYaw', 'turningExtraPitch', 'turningRampUpTime', 'turningRampUpDelay']],
  ['ads', ['adsYawSpeed', 'adsPitchSpeed', 'adsTurningExtraYaw', 'adsTurningExtraPitch', 'adsRampUpTime', 'adsRampUpDelay']],
];

function alcResult() {
  return convertPresetToALC({
    adsLevel: state.alcLevel, curve: state.curve,
    deadzone: state.deadzone, coefficients: state.values,
  });
}

function renderAlcResults() {
  const r = alcResult();
  const byKey = Object.fromEntries(r.params.map((p) => [p.key, p]));
  let html = '';
  for (const [group, keys] of ALC_GROUPS) {
    html += `<h3>${t().groups[group]}</h3><table class="param-table"><tbody>`;
    for (const key of keys) {
      const p = byKey[key];
      html += `<tr><td>${t().labels[key]}</td><td class="param-value">${p.value}${p.unit}</td></tr>`;
    }
    html += '</tbody></table>';
  }
  html += `<h3>${t().groups.optics}</h3><table class="param-table"><tbody>`;
  for (const o of r.optics) {
    html += `<tr><td>${o.label}</td><td class="param-value">${o.slider === null ? '—' : o.slider.toFixed(1)}</td></tr>`;
  }
  html += '</tbody></table>';
  $('#alcResultBody').innerHTML = html;
}

function renderControls() {
  buildSegmented($('#toolTabs'), [
    { value: 'preset', label: t().tabPreset },
    { value: 'alc', label: t().tabAlc },
  ], state.tab, (v) => { state.tab = v; render(); });
  $('#presetPanel').hidden = state.tab !== 'preset';
  $('#alcPanel').hidden = state.tab !== 'alc';

  const levels = [1, 2, 3, 4].map((l) => ({ value: l, label: `4-${l}` }));
  buildSegmented($('#sourceSeg'), levels, state.source, (v) => { state.source = v; render(); });
  buildSegmented($('#targetSeg'), levels, state.target, (v) => { state.target = v; render(); });
  buildSegmented($('#modeSeg'),
    Object.keys(t().modes).map((m) => ({ value: m, label: t().modes[m] })),
    state.mode, (v) => { state.mode = v; render(); });
  buildSegmented($('#alcSourceSeg'), levels, state.alcLevel, (v) => { state.alcLevel = v; render(); });
  buildSegmented($('#alcCurveSeg'), [
    { value: 'linear', label: t().linear }, { value: 'classic', label: t().classic },
  ], state.curve, (v) => { state.curve = v; render(); });
  buildSegmented($('#alcDzSeg'), [
    { value: 'none', label: t().none }, { value: 'small', label: t().small },
  ], state.deadzone, (v) => { state.deadzone = v; render(); });
}

function renderDetails() {
  const zh = state.lang === 'zh';
  const rows = Object.values(ADS_PRESETS).map((p) =>
    `<tr><td>4-${p.level}</td><td>${p.yaw}</td><td>${p.pitch}</td><td>${p.extraYaw}</td><td>${p.extraPitch}</td><td>${p.delay}</td><td>${p.ramp}</td><td>${p.cutoff}</td></tr>`).join('');
  $('#detailsBody').innerHTML = zh ? `
    <p>有效转速 = 预设基础速度 × 倍镜系数，同一系数同时作用于水平与垂直。
    转换因子 = 源档位基础速度 ÷ 目标档位基础速度；各档位横竖比例不同，
    因此保水平、保垂直、折中三种模式只能选其一。结果按游戏滑杆 0.1 步进取整。</p>
    <p>预设参数来自 2022 年社区 VPK 拆包，此后未见预设转速被修改的记录；
    2024 年辅瞄强度削弱不改变预设转速。ALC 中死区 Small≈3%、外部阈值 2%、
    经典曲线=10 为社区约定值；加速时间/延迟的秒→百分比换算与 Extra 缩放未经官方验证，
    因此 ALC 结果为建议参数而非完全等效。开镜 1 档基础速度低于 ALC 滑杆下限时，
    工具等比缩放基础速度与倍镜系数以保持有效转速。</p>
    <table class="param-table"><thead><tr><th>档位</th><th>Yaw</th><th>Pitch</th><th>Extra Yaw</th><th>Extra Pitch</th><th>Delay</th><th>Ramp</th><th>Cutoff</th></tr></thead><tbody>${rows}</tbody></table>
    <p>来源：<a href="https://www.reddit.com/r/CompetitiveApex/comments/wvr1w8/values_for_standard_sensitivities_from_vpk_files/" target="_blank" rel="noopener">VPK 拆包数值表</a>；完整研究记录见 GitHub 仓库 docs/RESEARCH.md。</p>` : `
    <p>Effective turn speed = preset base speed × per-optic coefficient, and one
    coefficient scales both axes. The conversion factor is source base speed ÷
    target base speed; because yaw/pitch ratios differ per level, horizontal,
    vertical and balanced modes are mutually exclusive. Results are rounded to
    the in-game 0.1 slider step.</p>
    <p>Preset parameters come from a 2022 community VPK extraction; no later
    preset speed change has been documented, and the 2024 aim-assist reduction
    did not change turn speeds. In ALC, Small deadzone ≈3%, Outer Threshold 2%
    and Classic curve = 10 are community conventions; ramp seconds→percent and
    Extra scaling are unverified, so ALC output is suggested settings, not a
    perfect equivalent. When ADS 1 base speed is below the ALC slider minimum,
    base speed and coefficients are rescaled together to keep effective speeds.</p>
    <table class="param-table"><thead><tr><th>Preset</th><th>Yaw</th><th>Pitch</th><th>Extra Yaw</th><th>Extra Pitch</th><th>Delay</th><th>Ramp</th><th>Cutoff</th></tr></thead><tbody>${rows}</tbody></table>
    <p>Source: <a href="https://www.reddit.com/r/CompetitiveApex/comments/wvr1w8/values_for_standard_sensitivities_from_vpk_files/" target="_blank" rel="noopener">VPK extraction table</a>. Full research notes: docs/RESEARCH.md in the GitHub repository.</p>`;
}

function render() {
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    if (typeof t()[el.dataset.i18n] === 'string') el.textContent = t()[el.dataset.i18n];
  });
  $('#langToggle').textContent = state.lang === 'zh' ? 'EN' : '中文';
  renderControls();
  syncInputs();
  renderResults();
  renderDetails();
}

async function copyText(text, feedbackEl) {
  try { await navigator.clipboard.writeText(text); } catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  feedbackEl.textContent = t().copied;
  feedbackEl.classList.add('show');
  setTimeout(() => feedbackEl.classList.remove('show'), 1800);
}

$('#swapBtn').addEventListener('click', () => {
  const results = convertAll(state.values, state.source, state.target, state.mode);
  for (const optic of OPTICS) {
    if (state.values[optic.id] !== undefined && results[optic.id].ok) {
      state.values[optic.id] = results[optic.id].slider;
    }
  }
  [state.source, state.target] = [state.target, state.source];
  render();
});
const clearAll = () => { state.values = {}; render(); };
$('#clearBtn').addEventListener('click', clearAll);
$('#alcClearBtn').addEventListener('click', clearAll);
$('#alcDefaultBtn').addEventListener('click', () => {
  for (const optic of OPTICS) state.values[optic.id] = 1.0;
  render();
});
$('#langToggle').addEventListener('click', () => {
  state.lang = state.lang === 'zh' ? 'en' : 'zh';
  localStorage.setItem('asc-lang', state.lang);
  render();
});
$('#copyBtn').addEventListener('click', () => {
  const results = convertAll(state.values, state.source, state.target, state.mode);
  const lines = [];
  for (const optic of OPTICS) {
    if (state.values[optic.id] !== undefined && results[optic.id].ok) {
      lines.push(`${optic.label}: ${results[optic.id].slider.toFixed(1)}`);
    }
  }
  copyText(lines.join('\n'), $('#copyFeedback'));
});
$('#copyAlcBtn').addEventListener('click', () => {
  const r = alcResult();
  const lines = [];
  for (const [group, keys] of ALC_GROUPS) {
    lines.push(t().groups[group]);
    for (const key of keys) {
      const p = r.params.find((x) => x.key === key);
      lines.push(`${t().labels[key]}: ${p.value}${p.unit}`);
    }
  }
  const filled = r.optics.filter((o) => o.slider !== null);
  if (filled.length) {
    lines.push(t().groups.optics);
    for (const o of filled) lines.push(`${o.label}: ${o.slider.toFixed(1)}`);
  }
  copyText(lines.join('\n'), $('#copyAlcFeedback'));
});

buildOpticRows($('#presetBody'), true);
buildOpticRows($('#alcBody'), false);
render();
