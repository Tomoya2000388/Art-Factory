// タブレット用管理画面（スタッフのiPadやAndroid）と、中継所ごしにつなぐ。保存と上映はこのパソコンが受け持ち、タブレットは指示と写真だけを送る。
import { parseCode, newRoom, photos } from './remote.js';
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((v) => v.toString(16).padStart(2, '0')).join('');
export const newDesk = () => ({ on: true, room: newRoom(), token: newRoom(), devices: {} });
export const deskUrl = (code, d) => `${parseCode(code).origin}/c/${d.room}#${d.token}`;
// 端末を見分ける4けたの番号。タブレットの画面と、許可を出す画面の両方に出す
export const deviceNo = (dev) => String(parseInt(String(dev).slice(0, 8), 16) % 10000).padStart(4, '0');
const GAP = 1000;

// 端末の権限は 'wait'（許可を待っている）、'no'（却下）、'staff'（管理用）、'high'（高度権限）。タブレットの言うことは信じず、届くたびにここで確かめる
export class Desk {
  // level(dev)：その端末の権限、snapshot(level)：タブレットに見せる内容、command(m, level, dev)：指示を実行して {ok,text} を返す、image(id, big, level)：画像（{type,data} か null）、meter()：今の様子、receive(blob, head, level)：写真やファイルを登録して {code,number} を返す
  constructor(o) { Object.assign(this, o); this.state = 'off'; this.turn = 0; this.conns = []; this.sent = {}; this.at = 0; this.seen = new Map(); this.take = (blob, h) => { const l = this.level(h.dev); return l === 'high' || (l === 'staff' && !h.kind) ? this.receive(blob, h, l) : { code: 'denied' }; }; }
  get count() { return this.conns.filter((c) => this.may(c.dev)).length; }
  may(dev) { return ['staff', 'high'].includes(this.level(dev)); }
  online(dev) { return this.conns.some((c) => c.dev === dev); }
  set(state) { if (this.state !== state) { this.state = state; if (state !== 'on') this.conns = []; this.changed?.(); } }
  start(code, d) { const c = parseCode(code); this.stop(); if (!c) return; this.to = { ...c, ...d }; this.fails = 0; this.open(); }
  stop() { this.turn++; clearTimeout(this.timer); clearInterval(this.beat); const w = this.ws; this.ws = this.to = null; w?.close(1000); this.set('off'); }
  async open() {
    const turn = ++this.turn, to = this.to, hash = await sha(to.token); if (turn !== this.turn) return;
    const ws = this.ws = new WebSocket(`${to.origin.replace('http', 'ws')}/desk/${to.room}`, ['living-ocean', to.key, hash]), photo = photos(this.take, this.seen); ws.binaryType = 'arraybuffer'; let alive = Date.now(); if (this.state !== 'lost') this.set('connecting');
    ws.onopen = () => { if (turn !== this.turn) return; this.fails = 0; alive = Date.now(); this.set('on'); clearInterval(this.beat); this.beat = setInterval(() => { if (Date.now() - alive > 50000) return ws.close(); ws.send('ping'); }, 20000); };
    ws.onmessage = ({ data }) => {
      if (turn !== this.turn) return; alive = Date.now(); if (data === 'pong') return; if (typeof data !== 'string') return photo.part(ws, data); let o; try { o = JSON.parse(data); } catch { return; }
      if (o.photo) return photo.head(o);
      if (Array.isArray(o.on)) { const key = JSON.stringify(o.on); if (key !== JSON.stringify(this.conns)) { this.conns = o.on; this.changed?.(); } return; }
      if (o.from && o.m) this.hear(o.from, o.dev, o.m).catch((e) => console.error(e));
    };
    ws.onclose = (e) => { if (turn !== this.turn) return; clearInterval(this.beat); if (e.code === 4001) { this.turn++; return this.set('replaced'); } this.fails++; this.set('lost'); this.timer = setTimeout(() => this.open(), Math.min(15000, 1000 * 2 ** Math.min(4, this.fails - 1))); };
  }
  raw(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }
  send(m, to) { if (to) this.raw({ to, m }); }
  // つながった時と、権限が変わった時に、その端末に合う画面を送る
  meet(id, dev) {
    const l = this.level(dev); if (l === 'no') return this.raw({ close: id }); if (l === 'wait') return this.send({ t: 'wait', no: deviceNo(dev) }, id);
    const s = this.snapshot(l); if (s) this.send({ t: 'state', me: dev, level: l, ...s }, id);
  }
  relevel(dev) { for (const c of this.conns) if (c.dev === dev) this.meet(c.id, dev); this.push(true); }
  // 変わった時だけ送る。つながっているタブレットがなければ何もしない
  push(now) {
    if (this.state !== 'on' || !this.conns.length || (!now && Date.now() - this.at < GAP)) return;
    for (const l of ['staff', 'high']) { const list = this.conns.filter((c) => this.level(c.dev) === l); if (!list.length) continue; const s = this.snapshot(l), key = JSON.stringify(s); if (!s || key === this.sent[l]) continue; this.sent[l] = key; this.at = Date.now(); for (const c of list) this.send({ t: 'state', me: c.dev, level: l, ...s }, c.id); }
  }
  async hear(from, dev, m) {
    if (m.t === 'hi') return this.meet(from, dev);
    const l = this.level(dev); if (!this.may(dev)) return m.t === 'do' ? this.send({ t: 'done', n: m.n, ok: false }, from) : undefined;
    if (m.t === 'img') { const r = await Promise.resolve(this.image(String(m.id), !!m.big, l)).catch(() => null); this.send({ t: 'img', id: m.id, big: !!m.big, ...(r || { none: true }) }, from); }
    else if (m.t === 'meter') this.send({ t: 'meter', rows: this.meter() }, from);
    else if (m.t === 'do') { const r = await Promise.resolve(this.command(m, l, dev)).catch((e) => { console.error(e); return { ok: false }; }); if (r.quiet) return; this.push(true); this.send({ t: 'done', n: m.n, ...r }, from); }
  }
}
