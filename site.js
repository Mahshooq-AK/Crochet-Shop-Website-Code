/* (c) 2026 Mahshooq Ayimbad Kandiyil. All rights reserved. */
// Crochet Therappy: the gift list (add several pieces, send them in one WhatsApp message),
// the collection filter and WhatsApp click counting (GA4, once an id is set in build/data.mjs).
// The catalogue and the words come from the page (#ct-catalog, #ct-strings), so it works in English and Arabic.
const WA = 'https://wa.me/YOUR_NUMBER?text=';
const KEY = 'ct-list';
const json = (id) => { try { return JSON.parse(document.getElementById(id)?.textContent || '{}'); } catch { return {}; } };
const catalog = json('ct-catalog');
const S = Object.assign({ add: 'Add to list', on: 'On your list ✓', empty: 'Your list is empty.', remove: 'Remove',
  intro: 'Hi Crochet Therappy! I would like to order:', outro: 'Could you confirm the prices, the ready date and delivery in Qatar?',
  count1: 'My list, 1 piece', countN: 'My list, {n} pieces' }, json('ct-strings'));

const read = () => { try { return (JSON.parse(localStorage.getItem(KEY)) || []).filter((s) => catalog[s]); } catch { return []; } };
const write = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {} };
let list = read();

const pill = document.querySelector('[data-list-open]');
const sheet = document.querySelector('.listsheet');
const count = document.querySelector('[data-list-count]');
const items = document.querySelector('[data-list-items]');
const note = document.querySelector('[data-list-note]');
const send = document.querySelector('[data-list-send]');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function message() {
  const lines = list.map((s, i) => `${i + 1}. ${catalog[s].n}\n${catalog[s].u}`);
  let t = `${S.intro}\n\n${lines.join('\n\n')}`;
  const extra = note?.value.trim();
  if (extra) t += `\n\n${extra}`;
  return WA + encodeURIComponent(`${t}\n\n${S.outro}`);
}

function render(bump) {
  if (count) count.textContent = list.length;
  if (pill) {
    pill.hidden = list.length === 0;
    pill.setAttribute('aria-label', list.length === 1 ? S.count1 : S.countN.replace('{n}', list.length));
    if (bump) { pill.classList.remove('is-bump'); void pill.offsetWidth; pill.classList.add('is-bump'); }
  }
  document.querySelectorAll('[data-add]').forEach((b) => {
    const on = list.includes(b.dataset.add);
    b.setAttribute('aria-pressed', on);
    b.textContent = on ? S.on : S.add;
  });
  if (items) {
    items.innerHTML = list.length
      ? list.map((s) => `<li><img src="${catalog[s].i}" alt=""><a href="${esc(catalog[s].u.replace(/^https?:\/\/[^/]+/, ''))}">${esc(catalog[s].n)}</a><button type="button" data-remove="${s}">${esc(S.remove)}</button></li>`).join('')
      : `<li class="listsheet__empty">${esc(S.empty)}</li>`;
  }
  if (send) send.href = message();
}

document.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  if (add) {
    const s = add.dataset.add;
    const had = list.includes(s);
    list = had ? list.filter((x) => x !== s) : [...list, s];
    write(list); render(!had);
    track('add_to_list', { item: catalog[s]?.n, added: !had });
    return;
  }
  const rm = e.target.closest('[data-remove]');
  if (rm) { list = list.filter((x) => x !== rm.dataset.remove); write(list); render(); return; }
  if (e.target.closest('[data-list-open]')) { render(); sheet?.showModal(); return; }
  if (e.target.closest('[data-list-close]') || e.target === sheet) { sheet?.close(); return; }
  const wa = e.target.closest('a[href^="https://wa.me"]');
  if (wa) track('whatsapp_click', { placement: wa.dataset.wa || 'link', language: document.documentElement.lang, items: wa.hasAttribute('data-list-send') ? list.length : 1 });
});
note?.addEventListener('input', () => { if (send) send.href = message(); });
window.addEventListener('storage', () => { list = read(); render(); });

// filter chips
document.querySelectorAll('.shop-filter').forEach((bar) => {
  const grid = bar.parentElement.querySelector('.pgrid');
  bar.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    bar.querySelectorAll('[data-filter]').forEach((c) => c.setAttribute('aria-pressed', c === chip));
    const f = chip.dataset.filter;
    grid.querySelectorAll('.pcard').forEach((c) => { c.hidden = f !== 'all' && c.dataset.cat !== f; });
  });
});

function track(name, params) { if (typeof window.gtag === 'function') window.gtag('event', name, params); }

render();
