import { LOOK, MENU } from './data.js';
import { cardData, renderCard } from './card.js';

// Only remember deliberate choices for the lifetime of this page.
const fields = {};
export function openCard(state, t) {
  const alc = state.tab === 'alc';
  const dialog = document.createElement('dialog');
  dialog.id = 'card';
  if (alc) dialog.classList.add('alc-card');
  dialog.setAttribute('aria-labelledby', 'cardTitle');
  dialog.innerHTML = `
    <div class="card-head"><h2 id="cardTitle"></h2><button class="dismiss">×</button></div>
    <div class="card-body">
      <div class="card-options">
        <div class="kinds"></div>
        <div class="fields"></div>
      </div>
      <div class="paper"><img hidden><p role="status"></p></div>
      <div class="save"><small></small><button hidden></button><a></a></div>
    </div>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  find('h2').textContent = t('generate');
  const close = find('.dismiss');
  close.setAttribute('aria-label', t('close'));
  close.onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  const img = find('img');
  const status = find('p');
  const share = find('.save button');
  const download = find('a');
  const hint = find('small');
  share.textContent = t('share');
  download.textContent = t('download');
  let kind = alc ? 'full' : 'original';
  for (const key of alc ? ['original', 'full'] : ['original', 'after', 'compare']) {
    const button = document.createElement('button');
    button.textContent = t(key);
    button.dataset.kind = key;
    button.onclick = () => { kind = key; update(); };
    find('.kinds').append(button);
  }
  if (!alc) {
    for (const [key, choices] of Object.entries({ lookLevel: LOOK, curve: MENU.curves, deadzone: MENU.deadzones })) {
      const label = document.createElement('label');
      label.textContent = t(key);
      const select = document.createElement('select');
      select.name = key;
      select.add(new Option(t('choose'), ''));
      for (const value of Object.keys(choices)) select.add(new Option(key === 'lookLevel' ? value : t(value), value));
      select.value = fields[key] || '';
      select.onchange = () => { fields[key] = select.value; update(); };
      label.append(select);
      find('.fields').append(label);
    }
  }

  let revision = 0;
  let url;
  function reset() {
    revision++;
    if (url) URL.revokeObjectURL(url);
    url = null;
    img.hidden = share.hidden = true;
    img.removeAttribute('src');
    share.onclick = null;
    download.removeAttribute('href');
    download.removeAttribute('download');
    hint.textContent = status.textContent = '';
  }
  async function update() {
    reset();
    const current = revision;
    for (const button of dialog.querySelectorAll('[data-kind]')) {
      button.setAttribute('aria-pressed', button.dataset.kind === kind);
    }
    try {
      const data = cardData(state, fields, kind, t);
      if (data.error) {
        status.textContent = data.error;
        return;
      }
      const blob = await renderCard(data, t);
      if (current !== revision) return;
      url = URL.createObjectURL(blob);
      img.src = url;
      img.alt = data.heading + ' · ' + data.title;
      await img.decode();
      if (current !== revision) return;
      img.hidden = false;
      download.download = data.filename;
      download.href = url;
      if (matchMedia('(pointer: coarse)').matches) hint.textContent = t('saveHint');
      if (navigator.share && navigator.canShare && window.File) {
        const files = [new File([blob], data.filename, { type: blob.type })];
        if (!navigator.canShare({ files })) return;
        share.hidden = false;
        share.onclick = async () => {
          try { await navigator.share({ files }); }
          catch (err) {
            if (err.name !== 'AbortError' && current === revision) hint.textContent = t('shareFailed');
          }
        };
      }
    } catch {
      if (current === revision && img.hidden) status.textContent = t('failed');
    }
  }
  dialog.onclose = () => { reset(); dialog.remove(); };
  dialog.showModal();
  update();
}
