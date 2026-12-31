import {
  ADS_PRESETS, OPTICS, convertAll, presetDifferences, conversionFactor,
} from './engine.js';

const I18N = {
  en: {
    navConverter: 'Converter', navMethodology: 'Methodology',
    title: 'Controller Sensitivity Converter',
    subtitle: 'Convert per-optic ADS coefficients between Apex Legends preset levels — based on the actual preset parameters, not the level numbers. 1 → 2 is not “divide by two”.',
    source: 'Source preset', target: 'Target preset', mode: 'Conversion mode',
    colOptic: 'Optic', colCurrent: 'Current', colConverted: 'Converted',
    colYaw: 'Effective yaw', colPitch: 'Effective pitch',
    copy: 'Copy results', copied: 'Copied to clipboard',
    example: 'Load 4-1 example', reset: 'Reset to 1.0',
    advanced: 'Advanced details & methodology',
    footerData: 'Preset data: community VPK extraction (2022). No later change to preset yaw/pitch values has been documented.',
    footerDisclaimer: 'Unofficial fan tool. Not affiliated with Respawn Entertainment or Electronic Arts. Apex Legends is a trademark of Electronic Arts.',
    modes: {
      horizontal: ['Preserve horizontal', 'Keeps horizontal (yaw) turn speed identical. Vertical speed will change — see the pitch column. Recommended for tracking.'],
      vertical: ['Preserve vertical', 'Keeps vertical (pitch) speed identical, e.g. for recoil control feel. Horizontal speed will change.'],
      balanced: ['Balanced', 'Splits the difference: horizontal and vertical are each off by the same proportion, in opposite directions.'],
    },
    exact: 'exact',
    invalid: 'Enter a number > 0',
    aboveMax: 'Above observed menu max (12.0)',
    clamped: 'clamped to slider minimum',
    noticeSame: '<strong>Same preset.</strong> Coefficients carry over unchanged.',
    noticeDiff: (s, t, d) => `<strong>What cannot be preserved:</strong> one coefficient scales both axes, but preset ${s} → ${t} changes yaw and pitch by different ratios, so only one axis can match exactly. Extra turn speed (outer stick) also differs — ${d.extra.source.yaw}/${d.extra.source.pitch} → ${d.extra.target.yaw}/${d.extra.target.pitch} — and is not converted. Aim-assist cutoff parameter: ${d.cutoff.source} → ${d.cutoff.target}.`,
    copyHeader: (s, t, mode) => `Apex sensitivity 4-${s} → 4-${t} (${mode})`,
  },
  zh: {
    navConverter: '转换器', navMethodology: '计算原理',
    title: '手柄灵敏度转换器',
    subtitle: '在 Apex Legends 预设档位之间转换各倍镜 ADS 系数——基于预设的实际参数，而不是档位编号。1 → 2 不是“除以二”。',
    source: '当前档位', target: '目标档位', mode: '转换模式',
    colOptic: '倍镜', colCurrent: '当前系数', colConverted: '转换后',
    colYaw: '有效水平速度', colPitch: '有效垂直速度',
    copy: '复制结果', copied: '已复制到剪贴板',
    example: '载入 4-1 示例', reset: '重置为 1.0',
    advanced: '高级详情与计算原理',
    footerData: '预设数据：社区 VPK 拆包（2022）。此后未见预设 Yaw/Pitch 数值被修改的记录。',
    footerDisclaimer: '非官方粉丝工具，与 Respawn Entertainment、Electronic Arts 无关。Apex Legends 是 Electronic Arts 的商标。',
    modes: {
      horizontal: ['优先水平', '保持水平（Yaw）转速完全一致，垂直速度会变化，见垂直列。跟枪优先推荐。'],
      vertical: ['优先垂直', '保持垂直（Pitch）速度完全一致，例如保留压枪手感；水平速度会变化。'],
      balanced: ['横竖折中', '把误差平分：水平和垂直各偏离相同比例、方向相反。'],
    },
    exact: '精确值',
    invalid: '请输入大于 0 的数字',
    aboveMax: '高于实机观察到的菜单上限（12.0）',
    clamped: '已钳制到滑杆最小值',
    noticeSame: '<strong>同一档位。</strong>系数原样保留。',
    noticeDiff: (s, t, d) => `<strong>无法同时保持的部分：</strong>一个系数同时缩放横竖两轴，但 ${s} → ${t} 档的 Yaw 与 Pitch 变化比例不同，所以只能精确匹配一轴。摇杆外圈额外转速也不同（${d.extra.source.yaw}/${d.extra.source.pitch} → ${d.extra.target.yaw}/${d.extra.target.pitch}），不在转换范围内。辅瞄 cutoff 参数：${d.cutoff.source} → ${d.cutoff.target}。`,
    copyHeader: (s, t, mode) => `Apex 灵敏度 4-${s} → 4-${t}（${mode}）`,
  },
};

const EXAMPLE = { '1x': 2.9, '2x': 3.4, '3x': 3.2, '4x': 3.3, '6x': 4.0, '8x': 4.0, '10x': 4.0, seer: 7.8 };

const state = {
  lang: localStorage.getItem('asc-lang') || (navigator.language.startsWith('zh') ? 'zh' : 'en'),
  source: 1,
  target: 2,
  mode: 'horizontal',
  values: { ...EXAMPLE },
};

const $ = (sel) => document.querySelector(sel);
const t = () => I18N[state.lang];
const fmt = (n, digits = 1) => n.toFixed(digits);
const fmtErr = (pct) => `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
const errClass = (pct) => (Math.abs(pct) <= 1 ? 'good' : Math.abs(pct) <= 8 ? 'mid' : 'bad');

function buildSegmented(el, options, current, onPick) {
  el.innerHTML = '';
  for (const opt of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = opt.label;
    btn.className = opt.value === current ? 'active' : '';
    btn.setAttribute('aria-pressed', opt.value === current);
    btn.addEventListener('click', () => onPick(opt.value));
    el.appendChild(btn);
  }
}

function renderControls() {
  const levels = [1, 2, 3, 4].map((l) => ({ value: l, label: `4-${l}` }));
  buildSegmented($('#sourceSeg'), levels, state.source, (v) => { state.source = v; render(); });
  buildSegmented($('#targetSeg'), levels, state.target, (v) => { state.target = v; render(); });
  buildSegmented(
    $('#modeSeg'),
    Object.keys(t().modes).map((m) => ({ value: m, label: t().modes[m][0] })),
    state.mode,
    (v) => { state.mode = v; render(); },
  );
  $('#modeNote').textContent = t().modes[state.mode][1];
}

function renderTable() {
  const results = convertAll(state.values, state.source, state.target, state.mode);
  const body = $('#opticBody');
  // Preserve focus/caret while typing: only rebuild cells, reuse inputs.
  if (!body.children.length) {
    for (const optic of OPTICS) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="optic-name">${optic.label}</td>
        <td><input class="optic-input" data-optic="${optic.id}" inputmode="decimal"
             aria-label="${optic.label} coefficient"><span class="input-error" hidden></span></td>
        <td class="converted-cell"></td>
        <td class="eff hide-sm yaw-cell"></td>
        <td class="eff hide-sm pitch-cell"></td>`;
      body.appendChild(tr);
      const input = tr.querySelector('input');
      input.addEventListener('input', () => {
        state.values[optic.id] = parseFloat(input.value);
        renderResults();
      });
    }
  }
  for (const optic of OPTICS) {
    const input = body.querySelector(`input[data-optic="${optic.id}"]`);
    if (document.activeElement !== input) {
      input.value = Number.isFinite(state.values[optic.id]) ? state.values[optic.id].toFixed(1) : '';
    }
  }
  renderResults(results);
}

function renderResults(precomputed) {
  const results = precomputed || convertAll(state.values, state.source, state.target, state.mode);
  const body = $('#opticBody');
  for (const optic of OPTICS) {
    const row = body.children[OPTICS.indexOf(optic)];
    const input = row.querySelector('input');
    const errSpan = row.querySelector('.input-error');
    const r = results[optic.id];
    if (!r.ok) {
      input.classList.add('invalid');
      errSpan.hidden = false;
      errSpan.textContent = t().invalid;
      row.querySelector('.converted-cell').innerHTML = '<span class="converted">—</span>';
      row.querySelector('.yaw-cell').textContent = '—';
      row.querySelector('.pitch-cell').textContent = '—';
      continue;
    }
    input.classList.remove('invalid');
    errSpan.hidden = !r.warning && !r.clamped;
    errSpan.textContent = r.clamped ? t().clamped : r.warning ? t().aboveMax : '';
    row.querySelector('.converted-cell').innerHTML =
      `<span class="converted">${fmt(r.slider)}<span class="exact">${t().exact} ${r.exact.toFixed(3)}</span></span>`;
    row.querySelector('.yaw-cell').innerHTML =
      `${fmt(r.before.yaw, 0)}<span class="arrow">→</span>${fmt(r.after.yaw, 0)}<span class="err ${errClass(r.errorPct.yaw)}">${fmtErr(r.errorPct.yaw)}</span>`;
    row.querySelector('.pitch-cell').innerHTML =
      `${fmt(r.before.pitch, 0)}<span class="arrow">→</span>${fmt(r.after.pitch, 0)}<span class="err ${errClass(r.errorPct.pitch)}">${fmtErr(r.errorPct.pitch)}</span>`;
  }

  const notice = $('#diffNotice');
  if (state.source === state.target) {
    notice.innerHTML = t().noticeSame;
  } else {
    notice.innerHTML = t().noticeDiff(state.source, state.target,
      presetDifferences(state.source, state.target));
  }
}

function renderDetails() {
  const zh = state.lang === 'zh';
  const rows = Object.values(ADS_PRESETS).map((p) => `
    <tr class="${p.level === state.source || p.level === state.target ? 'current' : ''}">
      <td>4-${p.level} (ADS ${p.level})</td><td>${p.yaw}</td><td>${p.pitch}</td>
      <td>${p.extraYaw}</td><td>${p.extraPitch}</td><td>${p.delay}</td><td>${p.ramp}</td><td>${p.cutoff}</td>
    </tr>`).join('');
  const factor = conversionFactor(state.source, state.target, state.mode);
  $('#detailsBody').innerHTML = zh ? `
    <h3>计算模型</h3>
    <p>有效转速 = 预设基础速度 × 倍镜系数，同一个系数同时作用于水平（Yaw）和垂直（Pitch）。
    因此转换系数 = 源档位基础速度 ÷ 目标档位基础速度。当前选择（${state.source} → ${state.target}，${t().modes[state.mode][0]}）的换算因子为 <code>× ${factor.toFixed(4)}</code>。</p>
    <p>因为各档位的 Yaw/Pitch 比例不同（例如 1 档 35/35、2 档 60/50），横竖无法同时精确保持：
    保水平则垂直偏离，保垂直则水平偏离，折中模式把误差按比例平分。结果表中的误差已包含游戏滑杆 0.1 步进取整的影响。</p>
    <h3>预设参数（VPK 拆包，2022）</h3>
    <table class="param-table"><thead><tr><th>档位</th><th>Yaw</th><th>Pitch</th><th>Extra Yaw</th><th>Extra Pitch</th><th>Delay</th><th>Ramp</th><th>Cutoff</th></tr></thead><tbody>${rows}</tbody></table>
    <p>腰射 4 档为 Yaw 240 / Pitch 200 / Extra Yaw 220；本工具只转换开镜系数，腰射档位固定按 4 显示。</p>
    <h3>已知限制与待验证项</h3>
    <ul>
      <li>系数是否同时缩放 Extra Yaw/Pitch（摇杆推满时的峰值转速）尚无可靠结论；本工具按基础速度换算。</li>
      <li>倍镜系数滑杆的精确上下限未公开核实；实机观察到 0.4–12.0，步进 0.1。PC 上可通过 <code>profile.cfg</code> 写入更细的值（结果表给出精确值）。</li>
      <li>开镜 5–8 档与腰射其他档位的完整参数未核实到可逐项引用的程度，暂不提供，避免用近似值冒充精确换算。</li>
      <li><code>Target Angle Vel Cutoff</code> 的确切作用无官方说明；“它决定辅瞄 C 的生效距离”是玩家理论推断，本工具仅展示数值。</li>
      <li>数据来自 2022 年社区 VPK 拆包；2024 年辅瞄强度削弱（PC −25%）不改变预设转速参数，未见预设数值被改的记录。</li>
    </ul>
    <h3>使用方法（41/42bug 式设置）</h3>
    <p>在 ALC 的 Custom ADS Controls 中开启 Per Optic ADS Sensitivity，填入转换后的系数，
    然后关闭 Custom Look Controls——倍镜系数会继续作用于标准预设（bleed-through），
    而 ALC 的 Yaw/Pitch/曲线不会。最后把开镜预设切到目标档位。</p>
    <h3>数据来源</h3>
    <ul>
      <li><a href="https://www.reddit.com/r/CompetitiveApex/comments/wvr1w8/values_for_standard_sensitivities_from_vpk_files/" target="_blank" rel="noopener">Values for standard sensitivities from vpk files</a>（r/CompetitiveApex，VPK 拆包）</li>
      <li>Per-optic bleed-through 与系数作用方式：社区实机测试与教程交叉验证，详见仓库 docs/RESEARCH.md。</li>
    </ul>` : `
    <h3>Model</h3>
    <p>Effective turn speed = preset base speed × per-optic coefficient, and one coefficient
    scales both yaw and pitch. The conversion factor is therefore
    source base speed ÷ target base speed. For the current selection
    (${state.source} → ${state.target}, ${t().modes[state.mode][0]}) it is <code>× ${factor.toFixed(4)}</code>.</p>
    <p>Preset yaw/pitch ratios differ per level (ADS 1 is 35/35, ADS 2 is 60/50), so both axes
    cannot match at once: preserving horizontal moves vertical and vice versa. Balanced mode
    splits the error proportionally. Errors in the table include rounding to the in-game 0.1 slider step.</p>
    <h3>Preset parameters (VPK extraction, 2022)</h3>
    <table class="param-table"><thead><tr><th>Preset</th><th>Yaw</th><th>Pitch</th><th>Extra Yaw</th><th>Extra Pitch</th><th>Delay</th><th>Ramp</th><th>Cutoff</th></tr></thead><tbody>${rows}</tbody></table>
    <p>Hipfire level 4 is Yaw 240 / Pitch 200 / Extra Yaw 220. This tool converts ADS coefficients only; presets are labelled with hipfire 4.</p>
    <h3>Known limitations</h3>
    <ul>
      <li>Whether the coefficient also scales Extra Yaw/Pitch (peak speed at full stick deflection) is unverified; conversion uses base speeds.</li>
      <li>Exact slider bounds are undocumented; 0.4–12.0 observed in game, step 0.1. On PC, finer values can be written via <code>profile.cfg</code> (exact values shown in the table).</li>
      <li>ADS levels 5–8 and other hipfire levels lack fully verifiable parameter tables, so they are not offered rather than approximated.</li>
      <li>The exact role of <code>Target Angle Vel Cutoff</code> is undocumented; its link to aim-assist range is a community theory. Shown for reference only.</li>
      <li>Data is from a 2022 community VPK extraction. The 2024 aim-assist strength reduction (PC −25%) did not change preset turn speeds, and no preset value change has been documented since.</li>
    </ul>
    <h3>How to apply (the “bug” setup)</h3>
    <p>In ALC → Custom ADS Controls, enable Per Optic ADS Sensitivity and enter the converted
    coefficients, then turn Custom Look Controls off — per-optic coefficients keep applying to the
    standard preset (bleed-through) while ALC yaw/pitch/curve do not. Finally set the ADS preset
    to the target level.</p>
    <h3>Sources</h3>
    <ul>
      <li><a href="https://www.reddit.com/r/CompetitiveApex/comments/wvr1w8/values_for_standard_sensitivities_from_vpk_files/" target="_blank" rel="noopener">Values for standard sensitivities from vpk files</a> (r/CompetitiveApex, VPK extraction)</li>
      <li>Per-optic bleed-through and coefficient behaviour: cross-checked community testing; see docs/RESEARCH.md in the repository.</li>
    </ul>`;
}

function applyI18n() {
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (typeof t()[key] === 'string') el.textContent = t()[key];
  });
  $('#langToggle').textContent = state.lang === 'zh' ? 'EN' : '中文';
}

function render() {
  applyI18n();
  renderControls();
  renderTable();
  renderDetails();
}

$('#swapBtn').addEventListener('click', () => {
  const results = convertAll(state.values, state.source, state.target, state.mode);
  for (const optic of OPTICS) {
    if (results[optic.id].ok) state.values[optic.id] = results[optic.id].slider;
  }
  [state.source, state.target] = [state.target, state.source];
  render();
});

$('#resetBtn').addEventListener('click', () => {
  for (const optic of OPTICS) state.values[optic.id] = 1.0;
  render();
});

$('#exampleBtn').addEventListener('click', () => {
  state.values = { ...EXAMPLE };
  state.source = 1;
  render();
});

$('#langToggle').addEventListener('click', () => {
  state.lang = state.lang === 'zh' ? 'en' : 'zh';
  localStorage.setItem('asc-lang', state.lang);
  render();
});

$('#copyBtn').addEventListener('click', async () => {
  const results = convertAll(state.values, state.source, state.target, state.mode);
  const lines = [t().copyHeader(state.source, state.target, t().modes[state.mode][0])];
  for (const optic of OPTICS) {
    const r = results[optic.id];
    lines.push(`${optic.label}: ${r.ok ? r.slider.toFixed(1) : '—'}`);
  }
  try {
    await navigator.clipboard.writeText(lines.join('\n'));
  } catch {
    const ta = document.createElement('textarea');
    ta.value = lines.join('\n');
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  const fb = $('#copyFeedback');
  fb.textContent = t().copied;
  fb.classList.add('show');
  setTimeout(() => fb.classList.remove('show'), 2000);
});

render();

// ---------- Preset -> ALC ----------
import { convertPresetToALC } from './alc.js';

const ALC_I18N = {
  en: {
    tabPreset: 'Preset → Preset', tabAlc: 'Preset → ALC',
    alcSource: 'Original preset', curve: 'Response curve', deadzone: 'Look deadzone',
    linear: 'Linear', classic: 'Classic', none: 'None', small: 'Small',
    coeffNote: 'Your current per-optic coefficients (shared with the preset converter):',
    params: 'ALC parameters', copyAlc: 'Copy ALC parameters',
    training: 'Aim Assist Off Training',
    trainingBody: 'ALC does not turn aim assist off by itself. After entering these parameters, go to Settings → Controller → Advanced Look Controls and manually set <strong>Target Compensation: Off</strong>. Melee Target Compensation is a separate toggle — turn it off too if you want no assist at all. Sensitivity conversion and aim assist are separate systems; these parameters only reproduce your turn speeds.',
    rescaled: (b) => `ADS base speed rescaled to ${b.baseYaw}/${b.basePitch} because preset ADS 1 base (35/35) is below the claimed ALC slider minimum (60, unverified). Per-optic coefficients are divided by the same factor, so effective speeds stay matched. If your slider allows 35, you can enter 35/35 and keep your original coefficients instead.`,
    equivalence: (max) => `Equivalence: base turn speeds match the preset (max per-optic error ${max.toFixed(1)}% after slider rounding). Response curve and deadzone use community-convention values; ramp-up % mapping and extra-speed scaling are experimental — peak outer-stick feel may differ slightly. This is a close match, not 100% identical.`,
    conf: { verified: 'VPK / verified', approx: 'approx.', experimental: 'experimental' },
    labels: {
      deadzone: 'Deadzone', outerThreshold: 'Outer Threshold', responseCurve: 'Response Curve',
      yawSpeed: 'Yaw Speed', pitchSpeed: 'Pitch Speed',
      turningExtraYaw: 'Turning Extra Yaw', turningExtraPitch: 'Turning Extra Pitch',
      turningRampUpTime: 'Turning Ramp-up Time', turningRampUpDelay: 'Turning Ramp-up Delay',
      adsYawSpeed: 'ADS Yaw Speed', adsPitchSpeed: 'ADS Pitch Speed',
      adsTurningExtraYaw: 'ADS Turning Extra Yaw', adsTurningExtraPitch: 'ADS Turning Extra Pitch',
      adsRampUpTime: 'ADS Ramp-up Time', adsRampUpDelay: 'ADS Ramp-up Delay',
    },
    perOptic: 'Per Optic ADS Sensitivity',
  },
  zh: {
    tabPreset: '预设 → 预设', tabAlc: '预设 → ALC',
    alcSource: '原始预设', curve: '响应曲线', deadzone: '视角死区',
    linear: '线性 Linear', classic: '经典 Classic', none: '无 None', small: '小 Small',
    coeffNote: '你当前的各倍镜系数（与预设转换器共用）：',
    params: 'ALC 参数', copyAlc: '复制 ALC 参数',
    training: '无辅瞄训练配置（Aim Assist Off Training）',
    trainingBody: 'ALC 本身不会关闭辅助瞄准。填入这些参数后，去 设置 → 手柄 → 高级视角控制，手动把 <strong>Target Compensation（目标补偿）设为关</strong>。Melee Target Compensation（近战目标补偿）是独立开关，想完全无辅助也要关掉。灵敏度转换与辅助瞄准是两个独立系统；这套参数只负责复现你的转速。',
    rescaled: (b) => `开镜基础速度已缩放为 ${b.baseYaw}/${b.basePitch}，因为开镜 1 档基础值（35/35）低于 ALC 滑杆的声称下限（60，未经官方核实）。各倍镜系数已等比缩小，有效转速保持一致。如果你的滑杆能填 35，也可以直接填 35/35 并保留原系数。`,
    equivalence: (max) => `等效程度：基础转速与原预设一致（滑杆取整后单倍镜最大误差 ${max.toFixed(1)}%）。响应曲线与死区为社区约定值；Ramp-up 百分比换算与 Extra 缩放为实验性，摇杆推满时的峰值手感可能略有差异。这是高度接近，不是 100% 等同。`,
    conf: { verified: 'VPK/已核实', approx: '近似', experimental: '实验性' },
    labels: {
      deadzone: 'Deadzone（死区）', outerThreshold: 'Outer Threshold（外圈阈值）', responseCurve: 'Response Curve（响应曲线）',
      yawSpeed: 'Yaw Speed（水平速度）', pitchSpeed: 'Pitch Speed（垂直速度）',
      turningExtraYaw: 'Turning Extra Yaw', turningExtraPitch: 'Turning Extra Pitch',
      turningRampUpTime: 'Turning Ramp-up Time', turningRampUpDelay: 'Turning Ramp-up Delay',
      adsYawSpeed: 'ADS Yaw Speed（开镜水平）', adsPitchSpeed: 'ADS Pitch Speed（开镜垂直）',
      adsTurningExtraYaw: 'ADS Turning Extra Yaw', adsTurningExtraPitch: 'ADS Turning Extra Pitch',
      adsRampUpTime: 'ADS Ramp-up Time', adsRampUpDelay: 'ADS Ramp-up Delay',
    },
    perOptic: 'Per Optic ADS Sensitivity（各倍镜系数）',
  },
};

const alcState = { tab: 'preset', adsLevel: 1, curve: 'linear', deadzone: 'small' };
const at = () => ALC_I18N[state.lang];

function renderTabs() {
  buildSegmented($('#toolTabs'), [
    { value: 'preset', label: at().tabPreset },
    { value: 'alc', label: at().tabAlc },
  ], alcState.tab, (v) => { alcState.tab = v; render(); });
  $('#presetPanel').hidden = alcState.tab !== 'preset';
  $('#alcPanel').hidden = alcState.tab !== 'alc';
}

function renderAlc() {
  const panel = $('#alcPanel');
  if (alcState.tab !== 'alc') { panel.innerHTML = ''; return; }
  let result;
  try {
    result = convertPresetToALC({
      adsLevel: alcState.adsLevel, curve: alcState.curve,
      deadzone: alcState.deadzone, coefficients: state.values,
    });
  } catch {
    panel.innerHTML = `<p class="mode-note">${t().invalid}</p>`;
    return;
  }
  const seg = (id, options, current) =>
    `<div class="segmented" id="${id}">${options.map((o) =>
      `<button type="button" data-v="${o.value}" class="${o.value === current ? 'active' : ''}">${o.label}</button>`).join('')}</div>`;
  panel.innerHTML = `
    <div class="preset-row">
      <div class="field"><label>${at().alcSource}</label>
        ${seg('alcSourceSeg', [1,2,3,4].map((l) => ({ value: l, label: `4-${l}` })), alcState.adsLevel)}</div>
      <div class="field"><label>${at().curve}</label>
        ${seg('alcCurveSeg', [{value:'linear',label:at().linear},{value:'classic',label:at().classic}], alcState.curve)}</div>
      <div class="field"><label>${at().deadzone}</label>
        ${seg('alcDzSeg', [{value:'none',label:at().none},{value:'small',label:at().small}], alcState.deadzone)}</div>
    </div>
    <p class="mode-note">${at().coeffNote} ${OPTICS.map((o) => `${o.id} ${state.values[o.id]}`).join(' · ')}</p>
    <h3 class="alc-heading">${at().params}</h3>
    <table class="param-table alc-table"><tbody>
      ${result.params.map((p) => `<tr><td>${at().labels[p.key]}</td><td class="alc-value">${p.value}${p.unit}</td><td><span class="conf conf-${p.confidence}">${at().conf[p.confidence]}</span></td></tr>`).join('')}
    </tbody></table>
    <h3 class="alc-heading">${at().perOptic}</h3>
    <table class="param-table alc-table"><tbody>
      ${result.optics.map((o) => `<tr><td>${o.label}</td><td class="alc-value">${o.slider.toFixed(1)}</td><td class="eff">${fmtErr(o.errorPct.yaw)} / ${fmtErr(o.errorPct.pitch)}</td></tr>`).join('')}
    </tbody></table>
    ${result.base.rescaled ? `<div class="notice">${at().rescaled(result.base)}</div>` : ''}
    <div class="notice">${at().equivalence(result.maxAbsError)}</div>
    <div class="notice training"><strong>${at().training}</strong><br>${at().trainingBody}</div>
    <div class="actions">
      <button id="copyAlcBtn" class="primary-btn" type="button">${at().copyAlc}</button>
      <span id="copyAlcFeedback" class="copy-feedback" role="status"></span>
    </div>`;
  const bind = (id, key, numeric) => panel.querySelectorAll(`#${id} button`).forEach((b) =>
    b.addEventListener('click', () => { alcState[key] = numeric ? Number(b.dataset.v) : b.dataset.v; render(); }));
  bind('alcSourceSeg', 'adsLevel', true);
  bind('alcCurveSeg', 'curve');
  bind('alcDzSeg', 'deadzone');
  panel.querySelector('#copyAlcBtn').addEventListener('click', async () => {
    const lines = [`Apex ALC from 4-${alcState.adsLevel} (${alcState.curve})`];
    for (const p of result.params) lines.push(`${at().labels[p.key]}: ${p.value}${p.unit}`);
    lines.push(at().perOptic + ':');
    for (const o of result.optics) lines.push(`${o.label}: ${o.slider.toFixed(1)}`);
    lines.push('Target Compensation: Off (manual, for aim-assist-off training)');
    try { await navigator.clipboard.writeText(lines.join('\n')); } catch { /* clipboard unavailable */ }
    const fb = panel.querySelector('#copyAlcFeedback');
    fb.textContent = t().copied; fb.classList.add('show');
    setTimeout(() => fb.classList.remove('show'), 2000);
  });
}

const _render = render;
render = function () { _render(); renderTabs(); renderAlc(); };
render();
