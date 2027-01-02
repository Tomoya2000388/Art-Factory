// 「メッシュワーピング」の画面。網目を動かすと、上映ウィンドウの映像がその場で曲がる。指を離した時に保存する。
import { h, ask, say, pickFiles } from './dom.js';
import { MeshPad, WHY } from '../core/warp-pad.js';
import { clean, flat, isFlat } from '../core/warp.js';
import { guideCanvas } from '../core/guide.js';
import { placeBuilding } from '../core/building.js';
import { pattern } from '../show/pattern.js';

const VIEWS = [['off', '作品だけ'], ['mesh', '網目'], ['grid', '格子'], ['line', 'Line画像']], SIZES = [2, 3, 5, 9], REMOTE = 7000;
export class WarpPage {
  // o：{ project, save(patch), tell(body), store, act, refresh, walls() }
  constructor(o) { Object.assign(this, o, { view: 'off', open: false, saving: 0, remote: { until: 0 }, key: '', id: '', places: null }); setInterval(() => this.beat(), 1000); }
  get warp() { return this.project().warp || { on: false, lock: false, mesh: null }; }
  get mesh() { return this.warp.mesh || flat(); }

  // ---------- 上映へ知らせる ----------
  // タブレットで合わせている間は、タブレットが選んだ目印を出す
  now() { const r = this.remote; return performance.now() < r.until && r.view !== 'off' ? r : { view: this.open ? this.view : 'off', picked: this.pad ? [...this.pad.picked] : [] }; }
  send(mesh, on) { const p = this.project(); if (!p) return; const n = this.now(); this.tell({ projectId: p.id, on, mesh, view: n.view, picked: n.picked }); this.shown = n.view; }
  // 保存する前の、動かしている途中の形があれば、それを送る
  sync() { const a = this.pad, far = this.far && performance.now() < this.far.until && this.far.mesh, mine = a && (a.drag?.shifted || a.nudge || this.queued) && a.mesh, moving = far || mine; this.send(moving || this.warp.mesh, this.warp.on || !!moving); }
  beat() { if (!this.project()) return; const v = this.now().view; if (v !== 'off' || (this.shown && this.shown !== 'off')) this.sync(); }
  // ほかの画面へ移ったら、壁の目印を消す
  leave() { if (!this.open) return; this.open = false; this.view = 'off'; this.sync(); }
  async put(x) { this.saving++; try { await this.save({ warp: { ...this.warp, ...x } }); } finally { this.saving--; } this.update(); }

  // ---------- タブレット（高度権限）から ----------
  async fromTablet(v) {
    if (!v || typeof v !== 'object') return { ok: false }; const w = this.warp;
    if (typeof v.view === 'string' && VIEWS.some(([k]) => k === v.view)) this.remote = { view: v.view, picked: Array.isArray(v.picked) ? v.picked.filter(Number.isInteger).slice(0, 400) : [], until: performance.now() + REMOTE };
    if (typeof v.on === 'boolean' || typeof v.lock === 'boolean') { await this.put({ on: typeof v.on === 'boolean' ? v.on : w.on, lock: typeof v.lock === 'boolean' ? v.lock : w.lock }); this.sync(); return { ok: true }; }
    if (v.mesh === undefined) { this.sync(); return { ok: true, quiet: true }; }
    const mesh = clean(v.mesh); if (!mesh || w.lock || this.pad?.drag) return { ok: false };
    if (!v.end) { this.far = { mesh, until: performance.now() + 1500 }; this.send(mesh, true); this.pad?.load(mesh, this.out()); return { ok: true, quiet: true }; }
    this.far = null; this.send(mesh, true); await this.put({ on: true, mesh }); return { ok: true };
  }

  // ---------- 画面 ----------
  out() { const o = this.project().output; return [o.w, o.h]; }
  page() {
    if (!this.el) this.build(); this.open = true; const p = this.project(); if (this.id !== p.id) { this.id = p.id; this.view = 'off'; this.pad.load(this.warp.mesh, this.out(), true); this.key = ''; } this.update(); return this.el;
  }
  build() {
    const box = h('div', { class: 'pad', id: 'pad', role: 'application', 'aria-label': '網目。点をドラッグして動かします' }); this.side = h('div', { class: 'warp-side' });
    this.el = h('section', { class: 'warp' }, h('div', {}, h('div', { class: 'row', id: 'warp-tools' }), box, h('div', { class: 'row', id: 'warp-foot' }, h('p', { class: 'soft grow', id: 'warp-tip' }), h('div', { class: 'seg', id: 'warp-zoom', role: 'group', 'aria-label': 'この画面の拡大縮小' }, h('button', { 'aria-label': '縮小', onclick: () => this.pad.scale(this.pad.zoom / 1.5) }, '−'), h('button', { title: '全体を表示', 'aria-label': '全体を表示', onclick: () => this.pad.scale(1) }, '100%'), h('button', { 'aria-label': '拡大', onclick: () => this.pad.scale(this.pad.zoom * 1.5) }, '＋')))), this.side); this.tools = this.el.querySelector('#warp-tools'); this.tip = this.el.querySelector('#warp-tip');
    this.pad = new MeshPad(box, { preview: true, state: () => this.controls(), change: (end) => this.changed(end) }); this.pad.refuse = (r) => say(WHY[r]); this.pad.zoomed = () => { this.el.querySelectorAll('#warp-zoom button')[1].textContent = `${Math.round(this.pad.zoom * 100)}%`; this.picture(); }; new ResizeObserver(() => requestAnimationFrame(() => this.height())).observe(box); window.addEventListener('resize', () => this.height());
  }
  changed(end) {
    if (!this.queued) { this.queued = true; requestAnimationFrame(() => { this.queued = false; this.send(this.pad.mesh, true); }); }
    if (end) { const mesh = clean(this.pad.mesh); if (mesh) this.put({ on: true, mesh }); }
  }
  height() { const [w, hh] = this.out(), b = this.pad.box; if (!b.clientWidth) return; b.style.height = `${Math.round(Math.max(260, Math.min(innerHeight * 0.66, b.clientWidth * hh / w + 20)))}px`; }
  // 保存された内容に合わせて描き直す
  update() {
    if (!this.el || this.id !== this.project()?.id) return; this.pad.locked = !!this.warp.lock; if (!this.saving && !this.pad.nudge) this.pad.load(this.warp.mesh, this.out()); this.height(); this.picture(); this.controls(); if (!this.places) this.loadPlaces();
  }
  async picture() {
    const p = this.project(), b = this.walls(), [ow, oh] = this.out(), k = (this.view !== 'off' && this.view !== 'mesh' && this.pad.zoom > 2 ? 2560 : 1280) / Math.max(ow, oh), w = Math.max(2, Math.round(ow * k)), hh = Math.max(2, Math.round(oh * k)), key = [this.view, w, hh, p.background, p.guide?.asset, b && p.building?.asset, p.building?.invert, p.building?.show].join('|'); if (key === this.key) return; this.key = key; let c;
    try {
      if (this.view === 'line' && p.guide?.asset) c = await guideCanvas(await this.store.asset(p.guide.asset), w, hh); else if (this.view === 'grid') c = pattern(w, hh, null, [ow, oh]); else {
        const img = new Image(); img.src = `media/bg-${p.background}.webp`; await img.decode(); c = new OffscreenCanvas(w, hh); const g = c.getContext('2d'), at = b ? placeBuilding(b, w, hh) : { box: [0, 0, w, hh] }, [x, y, bw, bh] = at.box, s = Math.max(bw / img.width, bh / img.height); g.fillRect(0, 0, w, hh); g.beginPath(); g.rect(x, y, bw, bh); g.clip(); g.drawImage(img, x + (bw - img.width * s) / 2, y + bh - img.height * s, img.width * s, img.height * s); if (b) { g.globalCompositeOperation = 'multiply'; g.drawImage(b.mask, ...at.image); }
      }
      if (this.key === key) this.pad.picture(c);
    } catch (e) { console.warn('見本を表示できません', e); }
  }
  run(...a) { const r = this.pad.act(...a); if (r) say(WHY[r]); this.pad.box.focus({ preventScroll: true }); }
  controls() {
    const pad = this.pad; if (!pad) return; if (pad.full) return say(WHY.full); const w = this.warp, m = pad.mesh, n = pad.picked.size, lock = pad.locked, b = (t, f, o = {}) => h('button', { onclick: f, ...o }, t), keep = document.activeElement?.dataset?.keep;
    this.tools.replaceChildren(h('div', { class: 'seg' }, b('網目を動かす', () => this.run('whole', false), { 'aria-pressed': !pad.whole }), b('四隅で全体を動かす', () => this.run('whole', true), { 'aria-pressed': pad.whole })), b('点を追加', () => this.run('add'), { 'aria-pressed': pad.adding, disabled: lock, id: 'warp-add' }), b('選んだ線を消す', () => this.run('remove'), { disabled: lock || !n }), h('span', { class: 'grow' }), b('元に戻す', () => this.run('undo'), { disabled: lock || !pad.undo.length }), b('やり直す', () => this.run('redo'), { disabled: lock || !pad.redo.length }));
    this.tip.textContent = lock ? 'ロック中です。形は変えられません。' : pad.adding ? '点を足したい所を押してください。縦と横の線が入ります。線の上なら、交わる線だけが入ります。' : pad.whole ? '四隅を動かすと、中の点も遠近に合わせて付いてきます。' : n ? `${n}点を選んでいます。ドラッグか矢印キーで動かせます（矢印キーは1画素、Shiftと一緒なら10画素）。` : '点をドラッグすると、映像が曲がります。';
    const p = this.project(), field = (name, ...c) => h('div', { class: 'field' }, h('span', {}, name), h('div', { class: 'row' }, ...c)), mac = /Mac/.test(navigator.platform);
    this.side.replaceChildren(
      field('使う', h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'warp-on', 'data-keep': 'won', checked: w.on, onchange: (e) => this.put({ on: e.target.checked }).then(() => this.sync()) }), '映像を曲げる')),
      field('壁に出すもの', h('div', { class: 'seg', id: 'warp-view' }, ...VIEWS.map(([k, t]) => b(t, () => this.look(k), { 'aria-pressed': this.view === k })))),
      field('Line画像', b(p.guide?.asset ? '差し替える' : '画像を選ぶ', () => this.guide()), p.guide?.asset ? b('外す', async () => { if (this.view === 'line') this.look('mesh'); await this.act(() => this.store.setFile(p.id, 'guide', null, null)); await this.refresh(); }) : null, p.guide?.asset ? h('span', { class: 'soft' }, p.guide.name) : null),
      field('網目の数', h('div', { class: 'seg' }, ...SIZES.map((s) => b(`${s}×${s}`, () => this.run('divide', s, s), { 'aria-pressed': m.u.length === s && m.v.length === s, disabled: lock }))), h('span', { class: 'soft', id: 'warp-count' }, `今 ${m.u.length}×${m.v.length}点`)),
      field('線を足す', b('縦の線', () => this.run('line', 'u'), { disabled: lock }), b('横の線', () => this.run('line', 'v'), { disabled: lock })),
      field('形', b('まっすぐに戻す', () => this.run('straight'), { disabled: lock || isFlat(m) })),
      field('ロック', h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'warp-lock', 'data-keep': 'wlock', checked: lock, onchange: (e) => this.put({ lock: e.target.checked }) }), '合わせた形を動かせないようにする')),
      h('div', { class: 'field stack' }, h('div', { class: 'row' }, h('span', { class: 'grow' }, '会場の形'), b('今の形を保存', () => this.keep(), { class: 'small' })), ...(this.places || []).map((x) => h('div', { class: 'row place' }, h('b', { class: 'grow' }, x.name), h('span', { class: 'soft' }, `${x.mesh.u.length}×${x.mesh.v.length}`), b('使う', () => { this.run('use', x.mesh); }, { class: 'small', disabled: lock }), b('消す', () => this.drop(x), { class: 'small' }))), this.places?.length ? null : h('span', { class: 'soft' }, '会場ごとに名前を付けて、この端末に残せます。')),
      h('details', {}, h('summary', {}, '操作のしかた'), h('dl', {}, ...[[`${mac ? 'Option' : 'Alt'}＋クリック`, '編集点を足す'], ['ダブルクリック', '一列を丸ごと選ぶ。点の上でもう一度すると、縦と横が入れ替わる'], ['Shift＋クリック', '選ぶ点を足す・外す'], ['何もない所をドラッグ', '囲んで選ぶ'], ['矢印キー', '1画素ずつ動かす（Shiftで10画素）'], ['Delete', '選んだ線を消す'], ['ピンチ', `この画面を拡大・縮小（マウスは${mac ? 'Command' : 'Ctrl'}＋ホイール）`], ['スペース＋ドラッグ', '拡大中に見る所を動かす（2本指のスクロールでも）'], [`${mac ? 'Command' : 'Ctrl'}＋Z`, '元に戻す']].flatMap(([a, c]) => [h('dt', {}, a), h('dd', {}, c)])), h('p', { class: 'soft' }, 'プロジェクター1台で、平らな壁やゆるい曲面に合わせるための機能です。複数台のつなぎ合わせや複雑な立体は、MadMapperを使ってください。MadMapperで合わせる時は「映像を曲げる」をオフにします。')));
    this.side.querySelector('details').open = !!this.help; this.side.querySelector('details').ontoggle = (e) => { this.help = e.target.open; }; if (keep) this.side.querySelector(`[data-keep="${keep}"]`)?.focus(); if (this.open && this.view !== 'off' && !pad.drag) this.beat();
  }
  async look(v) { if (v === 'line' && !this.project().guide?.asset && !await this.guide()) return; this.view = v; this.sync(); this.picture(); this.controls(); }
  async guide() {
    const [f] = await pickFiles('image/png,image/jpeg,image/webp', false); if (!f) return false; try { await guideCanvas(f, 64, 36); } catch { say('この画像は開けません。PNGかJPEGにしてください'); return false; }
    const r = await this.act(() => this.store.setFile(this.project().id, 'guide', null, f)); await this.refresh(); return !!r;
  }
  async loadPlaces() { this.places = []; this.places = ((await this.store.note('warps').catch(() => null)) || []).filter((x) => clean(x.mesh)); this.controls(); }
  async write(list) { const r = await this.act(() => this.store.note('warps', list).then(() => ({}))); if (r) this.places = list; this.controls(); return !!r; }
  async keep() { const mesh = clean(this.pad.mesh), name = await ask({ title: '会場の形を保存', text: '同じ名前があれば、置き換えます。', input: this.project().name, label: '会場の名前', ok: '保存' }); if (name && await this.write([{ name, mesh, at: Date.now() }, ...this.places.filter((x) => x.name !== name)])) say(`「${name}」を保存しました`); }
  async drop(x) { if (await ask({ title: `「${x.name}」を消しますか？`, text: '今映している形は変わりません。', ok: '消す' })) this.write(this.places.filter((y) => y !== x)); }
}
