// 海の中身。だれが出るか（director）、どう動くか（theme）、どう描くか（renderer）をつなぐ。
import { Renderer } from './renderer.js';
import { Director } from '../core/director.js';
import { Governor, settings } from '../core/quality.js';
import { pattern } from './pattern.js';

const MAX = 800;
export class Stage {
  constructor(canvas, theme) {
    this.theme = theme; this.canvas = canvas; this.renderer = new Renderer(canvas, theme); this.governor = new Governor();
    this.mode = 'play'; this.time = Math.random() * 500; this.quality = 'standard'; this.auto = true; this.operatorCap = 40; this.scale = 1; this.bodySize = this.bodyNow = 1; this.fadeIn = 0; this.bubbles = []; this.data = this.renderer.bubbleData; this.pending = new Map(); this.sampling = false; this.entered = 0; this.still = '';
    const d = this.director = new Director({ aspect: 16 / 9, settles: theme.settles, half: (type) => theme.half(type, this.renderer.aspect) * this.bodySize });
    d.onEnter = (a) => { theme.place(a, this.world()); this.entered++; if (!a.sample) this.onEnter?.(a); };
    d.onLeave = (a) => this.onLeave?.(a);
    this.renderer.onRestore = () => { for (const a of d.live.values()) this.bring(a); this.onLogo?.(); };
    this.apply();
  }
  world() {
    return this.w = Object.assign(this.w || {}, { aspect: this.renderer.aspect, unit: this.theme.unit(this.renderer.aspect) * this.bodyNow, body: (t) => this.theme.BODY[t], actors: [...this.director.live.values()], wall: this.renderer.building?.walls, top: (x) => this.ceil(x, 'top'), low: (x) => this.ceil(x, 'low'), splash: (a) => this.splash(a), gone: (a) => this.out.push(a),
      flow: (x, y) => [0.010 * Math.sin(y * 4 + this.time * 0.11) + 0.006 * Math.sin(x * 2.3 - this.time * 0.17), 0.005 * Math.sin(x * 3.1 + this.time * 0.13)] });
  }
  // 画質の設定を反映する。preset：軽量・標準・高品質、cap：運営者が決めた上限
  configure({ quality, cap, auto }) { const changed = quality && quality !== this.quality; if (changed) { this.quality = quality; this.governor.level = 0; this.governor.reset(); } if (cap) this.operatorCap = cap; if (auto !== undefined) { this.auto = auto; if (!auto) this.governor.level = 0; } this.apply(); }
  apply() {
    const q = this.q = settings(this.quality, this.governor.level), r = this.renderer;
    // 自動で段を下げた時だけ表示数も減らす。運営者の上限は超えない
    const base = settings(this.quality, 0).cap; this.director.cap = Math.max(1, Math.min(this.operatorCap, Math.round(this.operatorCap * q.cap / base)));
    r.effects = q.effects; r.particles = q.particles; r.mesh = q.mesh; if (this.output) r.resize(...this.output, q.height);
  }
  resize(w, h) { this.output = [w, h]; const before = this.renderer.aspect; this.renderer.resize(w, h, this.q.height); const a = this.renderer.aspect; if (Math.abs(a - before) > 1e-4 || this.director.floor.aspect !== a) { this.director.resize(a); for (const o of this.director.live.values()) { o.x *= a / before; if (o.tx) o.tx *= a / before; } } this.still = ''; }
  // 生き物の大きさ（1＝標準）。泳いでいるものは、なめらかに大きさを変える
  setSize(v) { if (v === this.bodySize) return; this.bodySize = v; if (!this.director.live.size) this.bodyNow = v; if (this.output) this.director.resize(this.renderer.aspect); }
  // 建物の形。null なら画面いっぱいの海
  setBuilding(b) {
    const d = this.director; this.renderer.setBuilding(b); d.floor.walls = b?.walls || null; this.resize(...this.output); d.resize(this.renderer.aspect);
    for (const a of d.live.values()) if (a.spot && a.size && a.state !== 'leaving' && Math.abs(a.x - a.spot.x) > a.spot.half * 0.5) { a.state = 'falling'; this.theme.place(a, this.world()); }   // 場所が変わったら、上から入り直す
  }
  ceil(x, key) { const b = this.renderer.building; if (!b) return 0; const l = b[key], i = x / this.renderer.aspect * l.length - 0.5, k = Math.max(0, Math.min(l.length - 1, Math.floor(i))), f = Math.max(0, Math.min(1, i - k)); return l[k] + (l[Math.min(l.length - 1, k + 1)] - l[k]) * f; }
  // 作品の画像を読み込んでから登場させる。load(actor) は画像（ImageBitmapなど）を返す
  async bring(a) {
    if (this.pending.has(a.id)) return; this.pending.set(a.id, 1);
    try { const img = a.sample ? this.theme.sampleCanvas(a.type, a.paint, Math.min(768, this.q.texture)) : await this.load(a, this.q.texture); if (img && this.director.live.has(a.id)) this.renderer.setWork(a.id, a.type, img); img?.close?.(); if (!img) throw new Error('no image'); } catch (e) { console.warn('作品を表示できません', a.id, e); this.director.remove(a.id); this.onFail?.(a.id); } finally { this.pending.delete(a.id); }
  }
  splash(a) {
    const u = this.w.unit, n = Math.round(34 * (0.35 + 0.65 * this.q.effects)); a.glow = 1;
    for (let i = 0; i < n && this.bubbles.length < MAX; i++) { const s = Math.random(); this.bubbles.push({ x: a.x + (Math.random() - 0.5) * a.size * 0.75, y: a.y + (Math.random() - 0.35) * 0.1, vx: (Math.random() - 0.5) * 0.16, vy: 0.10 + Math.random() * 0.34, r: (0.0022 + 0.011 * s * s * s) * u, t: 0, life: 1.6 + Math.random() * 2.4, p: Math.random() * 7 }); }
    for (let i = 0; i < 3; i++) this.bubbles.push({ light: true, x: a.x + (i - 1) * a.size * 0.18, y: a.y, vx: 0, vy: 0.12, r: a.size * (0.5 + 0.25 * i), t: 0, life: 1.5 + 0.3 * i });
    if (!a.sample) this.onSplash?.(a); else this.onSampleSplash?.(a);
  }
  samples(on, list) { this.sampling = on; if (on) this.sampleQueue = [...(list || this.theme.sampleList)].map((s, i) => ({ id: `sample-${s.seed}-${i}`, type: s.type, seed: s.seed, sample: true })); else { this.sampleQueue = []; for (const a of this.director.live.values()) if (a.sample) this.director.leave(a); } }
  clear() { for (const a of this.director.live.values()) this.renderer.dropWork(a.id); this.director.live.clear(); this.director.floor.spots.clear(); this.director.queue = []; this.director.cursor = 0; this.bubbles = []; this.sampleQueue = []; this.sampling = false; }
  setMode(mode) { this.mode = mode; this.still = ''; this.director.hold = mode !== 'play'; }
  // 1コマ進めて描く。dt は秒
  frame(dt) {
    if (this.mode === 'black' || this.waiting) { this.renderer.black(); return; }
    // 位置合わせ用の目印（管理画面かタブレットで合わせている間だけ）
    if (this.guide === 'line' && this.guideImage) { this.renderer.show(this.guideImage); return; }
    if (this.mode === 'test' || this.guide === 'grid') { const key = this.output.join(); if (this.still !== key) { this.still = key; this.testImage = pattern(...this.output, this.renderer.building && { ...this.renderer.place, mask: this.renderer.building.mask }); } this.renderer.show(this.testImage); return; }
    const step = Math.min(dt, 0.1), d = this.director;
    if (this.mode === 'play') {
      this.time += step; d.tick(this.time); this.out = [];
      if (this.sampling && this.sampleQueue?.length && !d.queue.length && this.time - d.last > 1.1 && d.live.size < d.cap) { const s = this.sampleQueue.shift(); if (!d.live.has(s.id)) d.admit(s, this.time); }
      this.bodyNow += (this.bodySize - this.bodyNow) * (1 - Math.exp(-3 * step)); const w = this.world(), want = Math.max(0.56, Math.min(1, Math.sqrt(17 * Math.max(0.6, w.aspect / 1.78) / Math.max(1, d.live.size)))); this.scale += (want - this.scale) * (1 - Math.exp(-0.5 * step));
      for (const a of w.actors) {
        const b = this.theme.BODY[a.type]; a.size = b.size * w.unit * (a.spot ? 1 : this.scale * (1.14 - 0.5 * a.depth));
        if (!this.renderer.works.has(a.id)) { if (!this.pending.has(a.id)) this.bring(a); if (a.state === 'falling' && a.clock === 0) continue; }   // 絵の準備ができるまで待つ
        // 大きな間があいても飛ばないよう、細かく分けて動かす
        for (let left = step; left > 1e-5; left -= 1 / 30) this.theme.update(a, Math.min(left, 1 / 30), w);
        a.glow = (a.glow || 0) * Math.exp(-2.2 * step);
      }
      for (const a of this.out) if (d.live.has(a.id)) { d.remove(a.id); this.renderer.dropWork(a.id); if (!a.sample) this.onGone?.(a); }
      for (const b of this.bubbles) { b.t += step; if (b.light) { b.y += b.vy * step; continue; } b.vy += (-0.13 - b.r * 9 - b.vy) * (1 - Math.exp(-1.9 * step)); b.vx *= Math.exp(-1.4 * step); b.x += (b.vx + Math.sin(b.t * 5 + b.p) * 0.012) * step; b.y += b.vy * step; }
      this.bubbles = this.bubbles.filter((b) => b.t < b.life && b.y > -0.05);
    }
    let n = 0; for (const b of this.bubbles) { const k = b.t / b.life, o = n++ * 4; this.data[o] = b.x; this.data[o + 1] = b.y; this.data[o + 2] = b.light ? -b.r * (0.7 + 0.6 * k) : b.r; this.data[o + 3] = b.light ? 0.5 * Math.min(1, b.t * 8) * (1 - k) ** 2 : Math.min(1, b.t * 9) * Math.min(1, (1 - k) * 3) * 0.9; if (n >= 900) break; }
    this.fadeIn = Math.min(1, this.fadeIn + step / 1.2);
    this.renderer.render({ time: this.time, actors: [...d.live.values()].filter((a) => a.size), bubbles: this.data, count: n, fade: this.fadeIn, logo: this.logo, dt: step });
  }
  // 実際に描いた間隔を渡す。段が変わったら反映する
  measure(dt) { if (this.mode !== 'play') { this.governor.reset(); return; } const before = this.governor.level; if (this.auto) { if (this.governor.frame(dt)) { this.apply(); this.onQuality?.(before, this.governor.level); } } else { const g = this.governor; g.frame(dt); g.level = 0; } }
}
