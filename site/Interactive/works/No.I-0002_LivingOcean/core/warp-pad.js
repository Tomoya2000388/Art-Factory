// 網目を手で動かす画面。管理画面とタブレットの両方が使う（ボタンは、使う側が作って act で呼ぶ）。
// 点か線をドラッグ＝動かす／Shift＋クリック＝選ぶ点を足す／ダブルクリック＝一列まるごと（点の上では、もう一度で縦と横が入れ替わる）／Alt・Option＋クリック＝編集点を足す／何もない所をドラッグ＝囲んで選ぶ
// 拡大縮小（この画面だけ。映像は変わらない）：ピンチか、Ctrl・Command＋ホイール。拡大中は、2本指・ホイール、スペース＋ドラッグ、中ボタンで見る所を動かす
import { clean, flat, straight, copy, surface, locate, insert, widen, remove, redivide, pull, inside, corners, LINES } from './warp.js';
import { drawMesh, TINT } from './warp-draw.js';
import { WarpGL } from './warp-gl.js';
const clampView = (v) => Math.min(3, Math.max(-2, v)), ZOOM = 16;
export class MeshPad {
  // change(end)：形が変わった（end は1つの操作の終わり）、state()：選び方やモードが変わった
  constructor(box, { change, state, preview = false }) {
    Object.assign(this, { box, change, state, mesh: flat(), out: [1920, 1080], picked: new Set(), undo: [], redo: [], adding: false, whole: false, locked: false, drag: null, last: { t: 0 }, hover: null, zoom: 1, mid: [0.5, 0.5], touches: new Map(), pinch: null, space: false });
    box.style.cssText += ';position:relative;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;outline-offset:-2px'; box.tabIndex = 0;
    const layer = () => { const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; box.append(c); return c; };
    if (preview) { const c = layer(), gl = c.getContext('webgl2', { alpha: false, antialias: true }); if (gl) { this.glc = c; this.gl = gl; this.ready(); c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.warper = null; }); c.addEventListener('webglcontextrestored', () => { this.ready(); if (this.image) this.picture(this.image); this.paint(); }); } }
    this.top = layer(); this.g = this.top.getContext('2d');
    for (const [n, f] of [['pointerdown', this.down], ['pointermove', this.move], ['pointerup', this.up], ['pointercancel', this.up], ['pointerleave', () => { this.hover = null; this.paint(); }], ['keydown', this.key], ['keyup', this.key], ['contextmenu', (e) => e.preventDefault()], ['blur', () => { this.hover = null; this.space = false; this.paint(); }], ['wheel', this.wheel]]) box.addEventListener(n, f.bind(this), { passive: false });
    // MacのSafariのトラックパッドは、ピンチを別の知らせで送ってくる（iPadの指は touches で受ける）
    let z = 1; for (const n of ['gesturestart', 'gesturechange', 'gestureend']) box.addEventListener(n, (e) => { e.preventDefault(); if (this.touches.size) return; if (n === 'gesturestart') z = this.zoom; else this.scale(z * e.scale, this.local(e)); }, { passive: false });
    this.size = new ResizeObserver(() => { this.fit(); this.paint(); }); this.size.observe(box);
  }
  ready() { this.warper = new WarpGL(this.gl); this.texture = null; this.made = null; }
  // 保存されている形や、ほかの端末が変えた形を入れる。操作の途中なら受け取らない
  load(mesh, out, fresh) { if (this.drag) return false; if (out.join() !== this.out.join()) this.out = out; const next = mesh || flat(); if (fresh || JSON.stringify(next) !== JSON.stringify(this.mesh)) { this.mesh = copy(next); this.undo = []; this.redo = []; if (fresh) { this.picked.clear(); this.zoom = 1; this.zoomed?.(); } this.trim(); } this.fit(); this.paint(); this.state?.(); return true; }
  picture(image) { this.image = image; const gl = this.gl; if (!this.warper) return; if (this.texture) gl.deleteTexture(this.texture); this.texture = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); this.paint(); }
  trim() { for (const i of this.picked) if (i >= this.mesh.p.length) this.picked.delete(i); }
  get k() { return this.out[0] / this.out[1]; }

  // ---------- 見える範囲 ----------
  // 出力の枠と、はみ出した点が、全部入るように合わせる。拡大中は、点を動かしても見ている所を変えない
  fit() {
    const w = this.w = this.box.clientWidth, h = this.h = this.box.clientHeight; if (!w || !h) return; let x0 = 0, y0 = 0, x1 = 1, y1 = 1; for (const [x, y] of this.mesh.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pad = Math.min(34, w * 0.07), size = [w, h, this.k].join(); if (this.zoom === 1 || this.sized !== size) { this.base = Math.min((w - pad * 2) / ((x1 - x0) * this.k), (h - pad * 2) / (y1 - y0)); this.sized = size; }
    if (this.zoom === 1) this.mid = [(x0 + x1) / 2, (y0 + y1) / 2]; else this.mid = [Math.min(x1, Math.max(x0, this.mid[0])), Math.min(y1, Math.max(y0, this.mid[1]))];
    const s = this.base * this.zoom; this.sx = s * this.k; this.sy = s; this.ox = w / 2 - this.mid[0] * this.sx; this.oy = h / 2 - this.mid[1] * this.sy;
  }
  local(e) { const r = this.box.getBoundingClientRect(); return [e.clientX - r.left - this.box.clientLeft, e.clientY - r.top - this.box.clientTop]; }
  // 倍率を変える。at（画面の中の位置）にある所は動かさない
  scale(z, at = [this.w / 2, this.h / 2]) {
    if (!this.w || !Number.isFinite(z)) return; const p = [(at[0] - this.ox) / this.sx, (at[1] - this.oy) / this.sy]; this.zoom = z < 1.02 ? 1 : Math.min(ZOOM, z); const s = this.base * this.zoom; this.mid = [p[0] + (this.w / 2 - at[0]) / (s * this.k), p[1] + (this.h / 2 - at[1]) / s]; this.seen();
  }
  pan(dx, dy) { if (this.zoom === 1) return; this.mid = [this.mid[0] - dx / this.sx, this.mid[1] - dy / this.sy]; this.seen(); }
  seen() { this.hover = null; this.fit(); this.paint(); this.zoomed?.(); }
  wheel(e) {
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.h : 1; if (e.ctrlKey || e.metaKey) { e.preventDefault(); const d = Math.max(-60, Math.min(60, e.deltaY * k)); this.scale(this.zoom * Math.exp(-d * 0.01), this.local(e)); return; }
    if (this.zoom === 1) return; e.preventDefault(); this.pan(-(e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k, -(e.shiftKey && !e.deltaX ? 0 : e.deltaY) * k);
  }
  // 2本目の指が触れたら、点の操作はやめて、拡大縮小と移動に替える
  two() { const [a, b] = [...this.touches.values()]; return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], gap: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; }
  startPinch() {
    const d = this.drag; this.drag = null; if (d?.shifted) { if (!d.made) this.undo.pop(); this.become(d.from, true); } this.pinch = { ...this.two(), zoom: this.zoom }; this.last.t = 0; this.paint();
  }
  place([x, y]) { return [this.ox + x * this.sx, this.oy + y * this.sy]; }
  spot(e) { const r = this.box.getBoundingClientRect(); return [clampView((e.clientX - r.left - this.box.clientLeft - this.ox) / this.sx), clampView((e.clientY - r.top - this.box.clientTop - this.oy) / this.sy)]; }
  paint() { if (!this.wait) this.wait = requestAnimationFrame(() => { this.wait = 0; this.draw(); }); }
  draw() {
    const { w, h, g } = this; if (!w || !h) return; const d = devicePixelRatio, W = Math.round(w * d), H = Math.round(h * d);
    if (this.glc && this.warper && this.texture) { const c = this.glc; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } if (this.made !== this.mesh) { this.made = this.mesh; this.warper.set(this.mesh, 48); } this.gl.viewport(0, 0, W, H); this.warper.draw(this.texture, { view: [this.sx / w, this.sy / h, this.ox / w, this.oy / h] }); }
    if (this.top.width !== W || this.top.height !== H) { this.top.width = W; this.top.height = H; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    // 出力の枠。外は投影されないので暗くする
    const [x, y] = this.place([0, 0]); g.fillStyle = 'rgba(0,0,0,.62)'; g.beginPath(); g.rect(0, 0, w, h); g.rect(x, y, this.sx, this.sy); g.fill('evenodd'); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.setLineDash([5, 5]); g.strokeRect(x, y, this.sx, this.sy); g.setLineDash([]);
    g.globalAlpha = this.locked ? 0.4 : 1; drawMesh(g, this.mesh, (p) => this.place(p), 1, this.picked); g.globalAlpha = 1;
    const s = this.drag?.box; if (s) { const [a, b] = [this.place(s.from), this.place(s.to)]; g.fillStyle = 'rgba(255,255,255,.12)'; g.strokeStyle = '#fff'; g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
    // 点を足す時は、どこに線が入るかを先に見せる
    const n = this.hover; if (n && !this.drag && !this.locked) { const f = surface(this.mesh); for (const [dir, v] of [['u', n.u], ['v', n.v]]) { if (v === null) continue; g.strokeStyle = TINT[dir]; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(...this.place(dir === 'u' ? f(v, i / 40) : f(i / 40, v))); g.stroke(); g.setLineDash([]); } }
  }

  // ---------- 何を押したか ----------
  hit(at, touch) {
    const P = this.place(at), m = this.mesh, c = m.u.length, near = (r, i, best) => { const q = this.place(m.p[i]), d = Math.hypot(q[0] - P[0], q[1] - P[1]); return d < (best?.d ?? r) ? { point: i, d } : best; };
    let b = null; for (let i = 0; i < m.p.length; i++) b = near(touch ? 26 : 13, i, b); if (b) return b;
    // 線：2つの点の間の区切りごとに調べる
    const f = surface(m), r = touch ? 16 : 8; let l = null;
    m.p.forEach((_, i) => { const x = i % c, y = Math.floor(i / c); for (const [dir, j] of [['v', x < c - 1 ? i + 1 : -1], ['u', y < m.v.length - 1 ? i + c : -1]]) { if (j < 0) continue; let old = null; for (let s = 0; s <= 12; s++) { const q = this.place(dir === 'v' ? f(m.u[x] + (m.u[x + 1] - m.u[x]) * s / 12, m.v[y], x, Math.min(y, m.v.length - 2)) : f(m.u[x], m.v[y] + (m.v[y + 1] - m.v[y]) * s / 12, Math.min(x, c - 2), y)); if (old) { const dx = q[0] - old[0], dy = q[1] - old[1], t = Math.min(1, Math.max(0, ((P[0] - old[0]) * dx + (P[1] - old[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(old[0] + dx * t - P[0], old[1] + dy * t - P[1]); if (d < (l?.d ?? r)) l = { dir, ends: [i, j], n: dir === 'u' ? x : y, d }; } old = q; } } });
    return l;
  }
  line(dir, n) { const c = this.mesh.u.length; return dir === 'u' ? this.mesh.v.map((_, j) => j * c + n) : this.mesh.u.map((_, i) => n * c + i); }
  pick(list) { this.picked = new Set(list); this.state?.(); this.paint(); }
  // 足す線の位置。線の上なら、それに交わる線だけを足す
  plan(at, touch) { const h = this.hit(at, touch); if (h?.point !== undefined) return null; const q = locate(this.mesh, ...at, this.k); if (q.gap * this.sy > (touch ? 26 : 13)) return null; return { u: h?.dir === 'u' ? null : q.u, v: h?.dir === 'v' ? null : q.v, h }; }

  // ---------- 形を変える ----------
  save() { this.undo.push(copy(this.mesh)); if (this.undo.length > 100) this.undo.shift(); this.redo = []; }
  become(mesh, end = true) { this.mesh = clean(mesh) || this.mesh; this.trim(); this.paint(); this.change(end); if (end) this.state?.(); }
  add(at, touch) {
    const n = this.plan(at, touch); if (!n) return false; let m = this.mesh, x = n.h?.dir === 'u' ? n.h.n : null, y = n.h?.dir === 'v' ? n.h.n : null;
    for (const [dir, v] of [['u', n.u], ['v', n.v]]) { if (v === null) continue; const r = insert(m, dir, v); let i; if (r) { m = r.mesh; i = r.at; } else { if (m[dir].length >= LINES) { this.full = true; this.state?.(); this.full = false; return false; } i = m[dir].reduce((b, o, k) => Math.abs(o - v) < Math.abs(m[dir][b] - v) ? k : b, 0); } if (dir === 'u') x = i; else y = i; }
    this.save(); this.hover = null; this.picked = new Set([y * m.u.length + x]); this.become(m); return true;
  }
  shift(from, dx, dy, end) {
    const only = [...this.picked], c = this.whole && only.length === 1 ? corners(from).indexOf(only[0]) : -1;
    if (c >= 0) { const q = from.p[only[0]], m = pull(from, c, inside([q[0] + dx, q[1] + dy])); if (m) this.become(m, end); else if (end) this.become(this.mesh, true); return; }
    const m = copy(from); for (const i of this.picked) m.p[i] = inside([m.p[i][0] + dx, m.p[i][1] + dy]); this.become(m, end);
  }
  // ボタンとキーから呼ぶ操作。できなければ理由を返す
  act(name, a, b) {
    if (name === 'pick-all') return void this.pick(this.mesh.p.keys()); if (name === 'pick-none') return void this.pick([]); if (name === 'add') { this.adding = !this.adding; this.hover = null; this.paint(); return void this.state?.(); } if (name === 'whole') { this.whole = a; if (a) this.picked = new Set([...this.picked].filter((i) => corners(this.mesh).includes(i)).slice(0, 1)); this.paint(); return void this.state?.(); }
    if (this.locked) return 'locked';
    if (name === 'undo' || name === 'redo') { const [x, y] = name === 'undo' ? [this.undo, this.redo] : [this.redo, this.undo]; if (!x.length) return 'none'; y.push(copy(this.mesh)); return void this.become(x.pop()); }
    if (name === 'move') { if (!this.picked.size) return 'pick'; if (!this.nudge) { this.save(); } clearTimeout(this.nudge); this.nudge = setTimeout(() => { this.nudge = 0; this.change(true); this.state?.(); }, 350); return void this.shift(this.mesh, a / this.out[0], b / this.out[1], false); }
    let m = null;
    if (name === 'line') { m = widen(this.mesh, a, this.k)?.mesh; if (!m) return 'full'; } else if (name === 'divide') m = redivide(this.mesh, a, b); else if (name === 'straight') m = straight(this.mesh); else if (name === 'use') m = copy(a);
    else if (name === 'remove') { m = this.without(a); if (!m) return 'keep'; }
    if (m) { this.save(); this.picked.clear(); this.become(m); }
  }
  // 選んだ所の線を消す。列か段がまるごと選ばれていればその線、点が1つならその点を通る線。外枠は消さない
  without(only) {
    let m = this.mesh; const c = m.u.length, full = { u: [], v: [] }; for (const d of ['u', 'v']) for (let n = 1; n < m[d].length - 1; n++) if (this.line(d, n).every((i) => this.picked.has(i))) full[d].push(n);
    if (!full.u.length && !full.v.length && this.picked.size === 1) { const [i] = this.picked; full.u.push(i % c); full.v.push(Math.floor(i / c)); } if (this.picked.size === m.p.length) return null;
    let done = false; for (const d of ['u', 'v']) if (!only || only === d) for (const n of full[d].reverse()) { const r = remove(m, d, n); if (r) { m = r; done = true; } } return done ? m : null;
  }

  // ---------- 手の動き ----------
  down(e) {
    if (e.pointerType === 'touch') { this.touches.set(e.pointerId, this.local(e)); if (this.touches.size === 2) { e.preventDefault(); try { this.box.setPointerCapture(e.pointerId); } catch { /* もう離れている */ } this.startPinch(); return; } if (this.touches.size > 2 || this.pinch) return; }
    if (!this.drag && this.zoom > 1 && (e.button === 1 || (!e.button && this.space))) { e.preventDefault(); this.box.focus({ preventScroll: true }); this.box.setPointerCapture(e.pointerId); this.drag = { id: e.pointerId, pan: [e.clientX, e.clientY] }; this.box.style.cursor = 'grabbing'; return; }
    if (this.space || e.button || (this.drag && this.drag.id !== e.pointerId)) return; this.box.focus({ preventScroll: true }); e.preventDefault(); const touch = e.pointerType === 'touch', at = this.spot(e), now = e.timeStamp, L = this.last, twice = now - L.t < 420 && Math.hypot(e.clientX - L.x, e.clientY - L.y) < (touch ? 24 : 7); this.last = { t: twice ? 0 : now, x: e.clientX, y: e.clientY };
    try { this.box.setPointerCapture(e.pointerId); } catch { /* もう離れている */ }
    if (this.nudge) { clearTimeout(this.nudge); this.nudge = 0; this.change(true); }
    if ((e.altKey || this.adding) && !this.locked) { const made = this.add(at, touch); if (made) { this.last.t = 0; this.drag = { id: e.pointerId, at, from: copy(this.mesh), saved: true, made: true, x: e.clientX, y: e.clientY }; this.adding = false; this.state?.(); return; } if (e.altKey) return; }
    const h = this.hit(at, touch); this.drag = { id: e.pointerId, at, x: e.clientX, y: e.clientY, from: copy(this.mesh) };
    if (!h) { this.drag.box = { from: at, to: at, keep: e.shiftKey ? [...this.picked] : [] }; if (!e.shiftKey) this.pick([]); return; }
    if (!twice && h.point !== this.row?.p) this.row = null; const hitPoints = h.point !== undefined ? [h.point] : h.ends;
    if (twice && !this.whole) {
      // 点の上：1回目は縦の列、同じ点でもう一度なら横の段
      const c = this.mesh.u.length, p = h.point, dir = p === undefined ? h.dir : this.row?.p === p && this.row.dir === 'u' ? 'v' : 'u', n = p === undefined ? h.n : dir === 'u' ? p % c : Math.floor(p / c), list = this.line(dir, n);
      this.pick(e.shiftKey ? [...this.picked, ...list] : list); this.row = p === undefined ? null : { p, dir }; this.drag.row = true; return;
    }
    if (this.whole) { if (h.point === undefined || !corners(this.mesh).includes(h.point)) { this.drag = null; return; } this.pick([h.point]); return; }
    if (e.shiftKey) { const s = new Set(this.picked), all = hitPoints.every((i) => s.has(i)); for (const i of hitPoints) all ? s.delete(i) : s.add(i); this.pick(s); if (all) this.drag.still = true; return; }
    if (hitPoints.every((i) => this.picked.has(i))) this.drag.single = hitPoints; else this.pick(hitPoints);      // 選んである点を押した時は、まとめて動かせるように選んだままにする
  }
  move(e) {
    if (this.touches.has(e.pointerId)) this.touches.set(e.pointerId, this.local(e));
    if (this.pinch) { if (this.touches.size < 2) return; const q = this.pinch, n = this.two(); this.scale(q.zoom * n.gap / q.gap, q.at); this.pan(n.at[0] - q.at[0], n.at[1] - q.at[1]); this.pinch = { at: n.at, gap: n.gap, zoom: q.zoom * n.gap / q.gap }; return; }
    if (this.drag?.pan) { if (e.pointerId !== this.drag.id) return; const [x, y] = this.drag.pan; this.drag.pan = [e.clientX, e.clientY]; this.pan(e.clientX - x, e.clientY - y); return; }
    if (this.space && !this.drag) { this.box.style.cursor = 'grab'; return; }
    const d = this.drag, at = this.spot(e); if (!d) { const on = (e.altKey || this.adding) && !this.locked && e.pointerType !== 'touch', n = on ? this.plan(at) : null; if (n || this.hover) { this.hover = n; this.paint(); } this.box.style.cursor = on ? 'copy' : this.hit(at) ? 'move' : 'default'; return; }
    if (e.pointerId !== d.id) return; if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 3) return; d.moved = true;
    if (d.box) { d.box.to = at; const [a, b] = [d.box.from, at], in1 = (i) => { const [x, y] = this.mesh.p[i]; return x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0]) && y >= Math.min(a[1], b[1]) && y <= Math.max(a[1], b[1]); }; if (!this.whole) this.pick([...d.box.keep, ...[...this.mesh.p.keys()].filter(in1)]); this.paint(); return; }
    if (this.locked || d.still || !this.picked.size) return; if (!d.saved) { this.save(); d.saved = true; } d.shifted = true; this.shift(d.from, at[0] - d.at[0], at[1] - d.at[1], false);
  }
  up(e) {
    this.touches.delete(e.pointerId); if (this.pinch) { if (!this.touches.size) { this.pinch = null; this.state?.(); } return; }
    if (this.drag?.pan) { if (e.pointerId === this.drag.id) { this.drag = null; this.box.style.cursor = this.space ? 'grab' : 'default'; } return; }
    const d = this.drag; if (!d || e.pointerId !== d.id) return; this.drag = null;
    if (!d.moved && d.single && !d.row) this.pick(d.single);
    if (d.shifted) this.change(true); this.fit(); this.paint(); this.state?.();
  }
  key(e) {
    if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); this.space = e.type === 'keydown'; if (!this.drag) this.box.style.cursor = this.space && this.zoom > 1 ? 'grab' : 'default'; return; }
    if (e.key === 'Alt') { e.preventDefault(); if (e.type === 'keyup') { this.hover = null; this.paint(); } return; } if (e.type === 'keyup') return;
    const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = e.shiftKey ? 10 : 1, cmd = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); let r;
    if (go) r = this.act('move', go[0] * s, go[1] * s); else if (cmd && k === 'z') r = this.act(e.shiftKey ? 'redo' : 'undo'); else if (cmd && k === 'y') r = this.act('redo'); else if (cmd && k === 'a') this.act('pick-all'); else if (!cmd && (k === '+' || k === ';' || k === '=')) this.scale(this.zoom * 1.5); else if (!cmd && k === '-') this.scale(this.zoom / 1.5); else if (!cmd && k === '0') this.scale(1); else if (e.key === 'Delete' || e.key === 'Backspace') r = this.act('remove'); else if (e.key === 'Escape') { this.adding = false; this.act('pick-none'); } else return;
    e.preventDefault(); e.stopPropagation(); if (r) this.refuse?.(r);
  }
}
export const WHY = { locked: 'ロックしています。動かすには、ロックを外してください', none: 'これ以上は戻せません', pick: '動かす点を選んでください', full: `線は、縦・横とも${LINES}本までです`, keep: '外枠の線は消せません。中の線か、中の点を1つ選んでください' };
