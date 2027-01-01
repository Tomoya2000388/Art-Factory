// 上映画面の音。BGM・環境音はくり返し、登場の音は入水のたびに1回。登録がなければ鳴らさない。
const FADE = 1, VOICES = 6;
export class Sound {
  constructor() { this.tracks = { bgm: {}, ambient: {} }; this.splash = {}; this.voices = 0; this.master = null; this.set = null; this.errors = {}; }
  get allowed() { return this.ctx?.state === 'running'; }
  make() {
    if (this.ctx) return this.ctx; const c = this.ctx = new (self.AudioContext || self.webkitAudioContext)(); c.onstatechange = () => this.onState?.();
    this.limit = c.createDynamicsCompressor(); this.limit.threshold.value = -6; this.limit.ratio.value = 12; this.limit.attack.value = 0.003; this.master = c.createGain(); this.master.connect(this.limit); this.limit.connect(c.destination);
    for (const t of Object.values(this.tracks)) { t.gain = c.createGain(); t.gain.connect(this.master); } this.splash.gain = c.createGain(); this.splash.gain.connect(this.master);
    return c;
  }
  // 上映画面でのクリックかキー操作から呼ぶ
  async unlock() { try { this.make(); await this.ctx.resume(); } catch { /* 断られても映像は続ける */ } if (this.set) this.levels(0.05); this.onState?.(); }
  levels(time = 0.15) {
    const { sound, mute } = this.set, at = this.ctx.currentTime, go = (g, v) => g.gain.setTargetAtTime(v, at, time / 3); go(this.master, mute ? 0 : 1);
    for (const k of ['bgm', 'ambient']) go(this.tracks[k].gain, sound[k].mute ? 0 : sound[k].volume ** 1.6); go(this.splash.gain, sound.splash.mute ? 0 : sound.splash.volume ** 1.6);
  }
  // 設定を合わせる。変わった系統だけを差し替え、ほかの音は止めない
  async sync(project, load) {
    this.set = project; this.make(); this.levels();
    for (const k of ['bgm', 'ambient', 'splash']) {
      const t = k === 'splash' ? this.splash : this.tracks[k], want = project.sound[k].asset; if (t.want === want) continue; t.want = want;
      try {
        const buffer = want ? await this.ctx.decodeAudioData(await (await load(want)).arrayBuffer()) : null; if (t.want !== want) continue; delete this.errors[k];
        if (k === 'splash') { t.buffer = buffer; continue; }
        this.stop(t); if (buffer) this.loop(t, buffer);
      } catch { if (t.want === want) this.errors[k] = 'decode'; }
    }
    this.onState?.();
  }
  loop(t, buffer) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buffer; s.loop = true; s.connect(g); g.connect(t.gain); g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(1, c.currentTime + FADE); s.start(); t.now = { s, g }; }
  stop(t) { if (!t.now) return; const { s, g } = t.now, c = this.ctx; g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + FADE); s.stop(c.currentTime + FADE + 0.05); s.onended = () => g.disconnect(); t.now = null; }
  hit() {
    if (!this.allowed || !this.splash.buffer || this.voices >= VOICES) return false; const s = this.ctx.createBufferSource(); s.buffer = this.splash.buffer; s.playbackRate.value = 0.96 + Math.random() * 0.08; s.connect(this.splash.gain); this.voices++; s.onended = () => { this.voices--; s.disconnect(); }; s.start(); return true;
  }
  clear() { for (const t of Object.values(this.tracks)) { if (this.ctx) this.stop(t); t.want = undefined; } this.splash.buffer = null; this.splash.want = undefined; this.errors = {}; }
  state() { return { allowed: this.allowed, errors: { ...this.errors }, playing: Object.fromEntries(Object.entries(this.tracks).map(([k, t]) => [k, !!t.now])), splash: !!this.splash.buffer }; }
}
