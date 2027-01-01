// 画面を組み立てる小さな道具
export const $ = (id) => document.getElementById(id);
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (['checked', 'disabled', 'selected', 'value'].includes(k)) e[k] = v; else if (k.startsWith('aria-')) e.setAttribute(k, String(v)); else if (v !== false) e.setAttribute(k, v); }
  if (tag === 'button' && !props.type) e.type = 'button'; e.append(...kids.filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
// 確認の画面。input があれば入れた文字を、なければ true を返す。やめた時は null
export function ask({ title, text, input, max = 80, label, ok, only, match }) {
  const d = $('ask'); return new Promise((done) => {
    const field = input !== undefined && h('input', { type: 'text', value: input, maxlength: max, 'aria-label': label }), yes = h('button', { class: 'white', type: 'submit', disabled: match !== undefined }, ok); let out = null;
    if (field) field.addEventListener('input', () => { yes.disabled = match !== undefined && field.value.trim() !== match.trim(); });
    d.replaceChildren(h('form', { method: 'dialog', onsubmit: (e) => { e.preventDefault(); if (field && !field.value.trim()) return; out = field ? field.value.trim() : true; d.close(); } }, h('h3', {}, title), text ? h('p', {}, text) : null, field ? h('label', {}, h('span', { class: 'soft' }, label), field) : null, h('div', { class: 'row end' }, only ? null : h('button', { onclick: () => d.close() }, 'やめる'), yes)));
    d.onclose = () => done(out); d.showModal(); field && field.focus();
  });
}
let timer; export function say(text, ms = 4000) { const s = $('saved'); clearTimeout(timer); if (!text) return; let t = $('toast'); if (!t) { t = h('div', { id: 'toast', role: 'status', style: 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);background:#f5f4f0;color:#111;padding:12px 22px;font-weight:700;z-index:9;max-width:90vw' }); document.body.append(t); } t.textContent = text; t.hidden = false; timer = setTimeout(() => { t.hidden = true; }, ms || 60000); return s; }
export function pickFiles(accept, multiple) { const i = $('pick'); i.accept = accept; i.multiple = multiple; i.value = ''; return new Promise((r) => { i.onchange = () => r([...i.files]); i.oncancel = () => r([]); i.click(); }); }
export function saveFile(blob, name) { const u = URL.createObjectURL(blob); h('a', { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
export const size = (n) => !Number.isFinite(n) ? '–' : n > 1e9 ? `${(n / 1e9).toFixed(1)}GB` : n > 1e6 ? `${Math.round(n / 1e6)}MB` : `${Math.ceil(n / 1e3)}KB`;
