// 負荷に合わせて、画質を一段ずつ上げ下げする。
// 下げる順は、背景の粒子 → 効果 → 網目の細かさ → 内部解像度 → 表示数（仕様書10ページ）
export const PRESETS = {
  light: { ja: '軽量', height: 900, cap: 20, particles: 0.4, effects: 0.5, mesh: 1, texture: 512 },
  standard: { ja: '標準', height: 1440, cap: 40, particles: 0.8, effects: 1, mesh: 2, texture: 1024 },
  high: { ja: '高品質', height: 2160, cap: 60, particles: 1, effects: 1, mesh: 3, texture: 1024 },
};
const STEPS = [
  (q) => { q.particles *= 0.35; },
  (q) => { q.effects *= 0.4; },
  (q) => { q.mesh = Math.max(1, q.mesh - 1); },
  (q) => { q.height *= 0.8; },
  (q) => { q.height *= 0.8; },
  (q) => { q.height = Math.max(540, q.height * 0.8); },
  (q) => { q.cap = Math.round(q.cap * 0.75); },
  (q) => { q.cap = Math.round(q.cap * 0.7); },
];
export const DEEPEST = STEPS.length;
export function settings(preset, level) { const q = { ...(PRESETS[preset] || PRESETS.standard) }; for (let i = 0; i < level; i++) STEPS[i](q); return q; }

export class Governor {
  constructor() { this.level = 0; this.log = []; this.reset(); }
  reset() { this.time = 0; this.frames = 0; this.slow = 0; this.fast = 0; this.fps = this.fps || 0; }
  // 1コマごとに呼ぶ。dt は秒。段階を変えたら true
  frame(dt, now = Date.now()) {
    if (dt > 1) { this.reset(); return false; }          // 画面が隠れていた時などは測り直す
    this.time += dt; this.frames++;
    if (this.time < 1) return false;
    this.fps = this.frames / this.time; const span = this.time; this.time = this.frames = 0;
    this.slow = this.fps < 27 ? this.slow + span : 0;
    this.fast = this.fps >= 29 ? this.fast + span : 0;
    if (this.slow >= 5 && this.level < DEEPEST) return this.move(1, now);
    if (this.fast >= 30 && this.level > 0) return this.move(-1, now);
    return false;
  }
  move(by, now) { this.level += by; this.log.push({ at: now, level: this.level, fps: Math.round(this.fps * 10) / 10 }); if (this.log.length > 200) this.log.shift(); this.reset(); return true; }
}
