// 管理画面と上映画面の連絡。同じ端末の同じ場所で開いた画面どうしだけに届く。
const NAME = 'art-factory-living-ocean';
export const uid = () => crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
export class Bus {
  constructor(me, hear) { this.me = me; this.ch = new BroadcastChannel(NAME); this.ch.onmessage = ({ data }) => { if (data?.to === me) hear(data); }; }
  send(to, kind, body = {}) { this.ch.postMessage({ to, from: this.me, kind, ...body }); }
  close() { this.ch.close(); }
}
// 上映側の受け取り係：同じ命令は2回目から無視し、別のイベントの命令は捨て、版が飛んだら全体を読み直す
export class Inbox {
  constructor() { this.seen = new Set(); this.projectId = null; this.revision = 0; }
  judge(m) {
    if (m.projectId !== this.projectId) return 'other';
    if (this.seen.has(m.commandId)) return 'again';
    this.seen.add(m.commandId); if (this.seen.size > 500) this.seen.delete(this.seen.values().next().value);
    if (m.revision <= this.revision) return 'old';
    const next = m.revision === this.revision + 1; this.revision = m.revision;
    return next ? 'apply' : 'reload';
  }
}
