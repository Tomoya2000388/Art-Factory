// 1点ずつの修正：四隅、向き、種類、色を直して、切り抜きを作り直す
import { h, $ } from './dom.js';
import { goodQuad } from '../core/geometry.js';

const NAMES = ['左上', '右上', '右下', '左下'];
export async function openEditor({ art, theme, store, errors, redo, save }) {
  const d = $('edit'), base = art.draft || art, source = await store.asset(base.assets.source); if (!source) return;
  let blob = source, url = URL.createObjectURL(blob), result = null, busy = false, again = false, thumb = base.assets.texture && await store.asset(base.assets.texture).then((b) => b && URL.createObjectURL(b));
  const st = { corners: base.place?.corners?.map((p) => [...p]) || null, matrix: base.place?.matrix, type: base.type || theme.ORDER[0], version: base.version || theme.LATEST, tone: { light: 1, bright: 0, contrast: 0, warm: 0, ...base.tone }, moved: false, turned: null };
  const img = h('img', { alt: '原稿', src: url }), poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.append(poly); svg.setAttribute('preserveAspectRatio', 'none');
  const pins = NAMES.map((n, i) => h('button', { class: 'pin', 'data-name': n, 'aria-label': `${n}の角。矢印キーで動かせます` })), wrap = h('div', { class: 'wrap' }, img, svg, ...pins), paper = h('div', { class: 'paper' }, wrap), loupe = h('div', { class: 'loupe', hidden: '' });
  const view = h('div', { class: 'view sea' }, h('img', { alt: '切り抜き' })), note = h('p', { role: 'status' }), yes = h('button', { class: 'white', onclick: () => finish(true) }, '承認する'), keep = h('button', { onclick: () => finish(false) }, '直して、確認待ちに残す');
  const W = () => img.naturalWidth || 1, H = () => img.naturalHeight || 1;
  const layout = () => { const k = Math.min((paper.clientWidth - 48) / W(), (paper.clientHeight - 48) / H()); img.style.width = `${W() * k}px`; img.style.height = `${H() * k}px`; svg.setAttribute('viewBox', `0 0 ${W()} ${H()}`); draw(); };
  const draw = () => { st.corners ||= [[0.04, 0.05], [0.96, 0.05], [0.96, 0.95], [0.04, 0.95]].map(([x, y]) => [x * W(), y * H()]); poly.setAttribute('points', st.corners.map((p) => p.join()).join(' ')); pins.forEach((p, i) => { p.style.left = `${st.corners[i][0] / W() * 100}%`; p.style.top = `${st.corners[i][1] / H() * 100}%`; }); };
  const tell = (t, warn) => { note.textContent = t; note.className = warn ? 'warn' : 'soft'; };
  async function make(find) {
    if (busy) { again = again || 1; if (find) again = 'find'; return; } if (!find && !goodQuad(st.corners)) { result = null; yes.disabled = keep.disabled = true; return tell(errors['bad-corners'], true); }
    busy = true; view.classList.add('busy'); yes.disabled = keep.disabled = true;
    try {
      const r = await redo({ blob, find, corners: st.corners, matrix: st.moved ? null : st.matrix, type: st.type, version: st.version, tone: st.tone });
      if (find) { const p = r.place; if (p.corners) { st.corners = p.corners; st.matrix = p.matrix; st.moved = false; } if (p.type) { st.type = p.type; st.version = p.version; } controls(); draw(); tell(p.problems.length ? p.problems.map((x) => errors[x]).join('。') : '台紙を見つけました', !!p.problems.length); } else tell('海の色の上で、はみ出しや欠けがないか確かめてください');
      result = r.texture ? r : null; if (result) { if (thumb) URL.revokeObjectURL(thumb); thumb = URL.createObjectURL(r.texture); view.firstChild.src = thumb; }
    } catch (e) { result = null; tell(errors[e.code] || errors.unknown, true); }
    busy = false; view.classList.remove('busy'); yes.disabled = keep.disabled = !result; if (again) { const f = again === 'find'; again = false; make(f); }
  }
  let timer; const soon = () => { clearTimeout(timer); timer = setTimeout(() => make(), 160); };
  async function turn(by) {
    const b = await createImageBitmap(blob), c = new OffscreenCanvas(b.height, b.width), g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(by * Math.PI / 2); g.drawImage(b, -b.width / 2, -b.height / 2);
    const move = ([x, y]) => by > 0 ? [b.height - y, x] : [y, b.width - x], q = st.corners.map(move); st.corners = by > 0 ? [q[3], q[0], q[1], q[2]] : [q[1], q[2], q[3], q[0]]; st.moved = true;
    blob = st.turned = await c.convertToBlob({ type: 'image/jpeg', quality: 0.92 }); URL.revokeObjectURL(url); url = URL.createObjectURL(blob); img.src = url; await img.decode(); layout(); make();
  }
  const box = h('div'); function controls() {
    const slide = (k, name, min) => h('label', { class: 'slide' }, name, h('input', { type: 'range', min, max: 100, value: Math.round(st.tone[k] * 100), oninput: (e) => { st.tone[k] = e.target.value / 100; soon(); } }));
    box.replaceChildren(h('div', { class: 'row' }, h('button', { class: 'small', onclick: () => turn(-1) }, '左に回す'), h('button', { class: 'small', onclick: () => turn(1) }, '右に回す'), h('button', { class: 'small', onclick: () => make(true) }, '自動で探し直す')),
      h('div', { class: 'row', style: 'margin:12px 0' }, h('select', { 'aria-label': '種類', onchange: (e) => { st.type = e.target.value; make(); } }, ...theme.ORDER.map((t) => h('option', { value: t, selected: t === st.type }, theme.SPECIES[t].ja))), h('select', { 'aria-label': '台紙の版', onchange: (e) => { st.version = +e.target.value; make(); } }, ...theme.versionsOf(st.type).map((v) => h('option', { value: v, selected: v === st.version }, `版 ${v}`)))),
      slide('light', '照明ムラを直す', 0), slide('bright', '明るさ', -100), slide('contrast', 'くっきり', -100), slide('warm', '色味（青〜赤）', -100));
  }
  async function finish(ok) { if (!result) return; if (st.turned && !result.source) result.source = st.turned; yes.disabled = keep.disabled = true; if (await save(result, { ...st.tone }, ok)) d.close(); else yes.disabled = keep.disabled = false; }
  const at = (e) => { const r = img.getBoundingClientRect(); return [Math.min(1.1, Math.max(-0.1, (e.clientX - r.left) / r.width)) * W(), Math.min(1.1, Math.max(-0.1, (e.clientY - r.top) / r.height)) * H()]; };
  const zoom = (i) => { const [x, y] = st.corners[i], k = Math.max(1.2, 2600 / W()), r = paper.getBoundingClientRect(), p = pins[i].getBoundingClientRect(), px = p.left + 22 - r.left, py = p.top + 22 - r.top; loupe.hidden = false; loupe.style.backgroundImage = `url(${url})`; loupe.style.backgroundSize = `${W() * k}px ${H() * k}px`; loupe.style.backgroundPosition = `${83 - x * k}px ${83 - y * k}px`; loupe.style.left = `${px > r.width / 2 ? px - 220 : px + 50}px`; loupe.style.top = `${Math.min(r.height - 180, Math.max(8, py - 85))}px`; };
  pins.forEach((p, i) => {
    let off = null; p.addEventListener('pointerdown', (e) => { p.setPointerCapture(e.pointerId); const a = at(e); off = [st.corners[i][0] - a[0], st.corners[i][1] - a[1]]; zoom(i); }); p.addEventListener('pointermove', (e) => { if (!off) return; const a = at(e); st.corners[i] = [a[0] + off[0], a[1] + off[1]]; st.moved = true; draw(); zoom(i); });
    for (const n of ['pointerup', 'pointercancel']) p.addEventListener(n, () => { if (!off) return; off = null; loupe.hidden = true; if (st.moved) make(); });
    p.addEventListener('keydown', (e) => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!m) return; e.preventDefault(); const s = e.shiftKey ? 10 : 1; st.corners[i] = [st.corners[i][0] + m[0] * s, st.corners[i][1] + m[1] * s]; st.moved = true; draw(); zoom(i); soon(); }); p.addEventListener('blur', () => { loupe.hidden = true; });
  });
  const shade = h('div', { class: 'seg' }, ...[['sea', '海'], ['black', '黒'], ['white', '白']].map(([k, t]) => h('button', { class: 'small', 'aria-pressed': k === 'sea', onclick: (e) => { view.className = `view ${k}`; for (const b of shade.children) b.setAttribute('aria-pressed', b === e.currentTarget); } }, t)));
  controls(); paper.append(loupe);
  d.replaceChildren(paper, h('div', { class: 'side' }, h('h3', {}, `${String(art.number).padStart(3, '0')}の修正`), h('p', { class: 'soft' }, '四隅の丸を、黒い目印の外側の角に合わせます。'), view, shade, note, box, h('div', { class: 'end' }, yes, art.status === 'approved' ? h('p', { class: 'soft' }, '承認するまで、上映中の絵は変わりません。') : null, keep, h('button', { class: 'plain', onclick: () => d.close() }, '直さずに閉じる'))));
  if (thumb) view.firstChild.src = thumb; yes.disabled = keep.disabled = true; if (base.place?.problems?.length) tell(base.place.problems.map((x) => errors[x]).join('。'), true);
  const ro = new ResizeObserver(layout); d.onclose = () => { ro.disconnect(); clearTimeout(timer); URL.revokeObjectURL(url); if (thumb) URL.revokeObjectURL(thumb); d.replaceChildren(); };
  d.showModal(); try { await img.decode(); } catch { /* 表示できなくても閉じられるようにする */ } ro.observe(paper); layout(); make();
}
