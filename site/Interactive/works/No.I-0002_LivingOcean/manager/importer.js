// 読み込みの順番待ち。待機中のページを1つずつ変換し、失敗しても次へ進む。
export class Importer {
  constructor(o) { Object.assign(this, o); this.wait = new Map(); this.n = 0; this.now = null; this.turn = 0; this.watch = new Map(); }
  worker() {
    if (this.w) return this.w; const w = this.w = new Worker(new URL('../core/import.worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => { const f = this.wait.get(data.id); if (!f) return; this.wait.delete(data.id); data.ok ? f.ok(data.result) : f.no(Object.assign(new Error(data.detail), { code: data.code, retry: data.retry })); };
    w.onerror = (e) => { e.preventDefault(); this.restart('unknown'); }; return w;
  }
  restart(code) { this.w?.terminate(); this.w = null; for (const f of this.wait.values()) f.no(Object.assign(new Error(code), { code, retry: true })); this.wait.clear(); }
  ask(job, x) { const w = this.worker(), id = ++this.n; return new Promise((ok, no) => { const t = setTimeout(() => { if (this.wait.has(id)) this.restart('unknown'); }, 90000); this.wait.set(id, { ok: (v) => { clearTimeout(t); ok(v); }, no: (e) => { clearTimeout(t); no(e); } }); w.postMessage({ id, job, ...x }); }); }
  async add(files) {
    const p = this.project();
    for (const f of files) {
      if (f.size > 400e6) { this.say(`「${f.name}」は大きすぎます（400MBまで）`); continue; }
      let n = 1; const pdf = /pdf/i.test(f.type) || /\.pdf$/i.test(f.name);
      if (pdf) try { n = (await this.ask('open', { key: `${f.name}${f.size}${f.lastModified}`, blob: f })).pages; } catch (e) { this.say(`「${f.name}」：${this.errors[e.code] || this.errors.unknown}`); continue; }
      await this.guard(() => this.store.addInput(p.id, f, n, f.name)); await this.changed(); this.run();
    }
  }
  // 1枚だけ登録し、変換（自動承認ならその承認）が終わった作品を返す。間に合わなければ null
  async one(blob, label) { const p = this.project(), made = await this.guard(() => this.store.addInput(p.id, blob, 1, label)); if (!made) throw new Error('save'); const id = made.value[0].id, done = new Promise((r) => { this.watch.set(id, r); setTimeout(() => { if (this.watch.delete(id)) r(null); }, 35000); }); await this.changed(); this.run(); return { id, work: await done }; }
  stop() { this.turn++; this.running = false; this.now = null; }
  async run() {
    if (this.running) return; this.running = true; const turn = ++this.turn, p = this.project();
    try {
      for (;;) {
        const { artworks } = await this.store.load(p.id), a = artworks.find((x) => x.status === 'waiting'); if (!a || turn !== this.turn) break;
        this.now = a.id; await this.changed(); let r = null, err = null;
        try { const blob = await this.store.asset(a.input.asset); if (!blob) throw Object.assign(new Error('gone'), { code: 'image-broken' }); r = await this.ask('page', { source: { key: a.input.asset, blob, page: a.input.page } }); } catch (e) { err = { code: e.code || 'unknown', retry: e.retry !== false }; }
        if (turn !== this.turn) break; const saved = await this.guard(() => this.store.converted(p.id, a.id, r, err), false); if (!saved) break;
        let work = saved.value; if (work?.status === 'review') work = (await this.ready?.(p.id, a.id)) || work; this.watch.get(a.id)?.(work); this.watch.delete(a.id);
      }
      await this.ask('close', {}).catch(() => {});
    } finally { if (turn === this.turn) { this.running = false; this.now = null; if (this.project()?.id === p.id) { await this.changed(); if (!this.running && (await this.store.load(p.id)).artworks.some((x) => x.status === 'waiting')) this.run(); } } }
  }
}
