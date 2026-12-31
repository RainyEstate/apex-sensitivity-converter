export const basicKeys = ['deadzone', 'outerThreshold', 'responseCurve'];
export const turnKeys = ['yaw', 'pitch', 'extraYaw', 'extraPitch', 'ramp', 'delay'];
const percent = new Set(['deadzone', 'outerThreshold', 'ramp', 'delay']);

export function formatSetting(key, value, t) {
  return value == null ? t('manual') : value + (percent.has(key) ? '%' : '');
}

export function formatResult(value, t) {
  return value.error === 'outside' ? t('outside') : value.slider?.toFixed(1) ?? '—';
}
