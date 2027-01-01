// タブレット用管理画面（スタッフのiPadやAndroid）と、中継所ごしにつなぐ。保存と上映はこのパソコンが受け持ち、タブレットは指示と写真だけを送る。
import { parseCode, newRoom, photos } from './remote.js';
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((v) => v.toString(16).padStart(2, '0')).join('');
export const newDesk = () => ({ on: true, room: newRoom(), token: newRoom() });
export const deskUrl = (code, d) => `${parseCode(code).origin}/c/${d.room}#${d.token}`;
const GAP = 1000;

export class Desk {
  // snapshot()：タブレットに見せる一覧、command(m)：指示を実行して {ok,text} を返す、image(id,big)：画像（{type,data} か null）、receive(photo)：撮った写真を登録して {code,number} を返す
  constructor(o) { Object.assign(this, o); this.state = 'off'; this.turn = 0; this.count = 0; this.sent = ''; this.at = 0; this.seen = new Map(); }
  set(state) { if (this.state !== state) { this.state = state; if (state !== 'on') this.count = 0; this.changed?.(); } }
  start(code, d) { const c = parseCode(code); this.stop(); if (!c) return; this.to = { ...c, ...d }; this.fails = 0; this.open(); }
  stop() { this.turn++; clearTimeout(this.timer); clearInterval(this.beat); const w = this.ws; this.ws = this.to = null; w?.close(1000); this.set('off'); }
  async open() {
    const turn = ++this.turn, to = this.to, hash = await sha(to.token); if (turn !== this.turn) return;
    const ws = this.ws = new WebSocket(`${to.origin.replace('http', 'ws')}/desk/${to.room}`, ['living-ocean', to.key, hash]), photo = photos(this.receive, this.seen); ws.binaryType = 'arraybuffer'; let alive = Date.now(); if (this.state !== 'lost') this.set('connecting');
    ws.onopen = () => { if (turn !== this.turn) return; this.fails = 0; alive = Date.now(); this.set('on'); clearInterval(this.beat); this.beat = setInterval(() => { if (Date.now() - alive > 50000) return ws.close(); ws.send('ping'); }, 20000); };
    ws.onmessage = ({ data }) => {
      if (turn !== this.turn) return; alive = Date.now(); if (data === 'pong') return; if (typeof data !== 'string') return photo.part(ws, data); let o; try { o = JSON.parse(data); } catch { return; }
      if (o.photo) return photo.head(o);
      if (Number.isInteger(o.count)) { this.count = o.count; this.changed?.(); return; }
      if (o.from && o.m) this.hear(o.from, o.m).catch((e) => console.error(e));
    };
    ws.onclose = (e) => { if (turn !== this.turn) return; clearInterval(this.beat); if (e.code === 4001) { this.turn++; return this.set('replaced'); } this.fails++; this.set('lost'); this.timer = setTimeout(() => this.open(), Math.min(15000, 1000 * 2 ** Math.min(4, this.fails - 1))); };
  }
  send(m, to) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ to, m })); }
  // 変わった時だけ送る。つながっているタブレットがなければ何もしない
  push(now) { if (this.state !== 'on' || !this.count || (!now && Date.now() - this.at < GAP)) return; const s = this.snapshot(), key = JSON.stringify(s); if (!s || key === this.sent) return; this.sent = key; this.at = Date.now(); this.send({ t: 'state', ...s }); }
  async hear(from, m) {
    if (m.t === 'hi') { const s = this.snapshot(); if (s) this.send({ t: 'state', ...s }, from); }
    else if (m.t === 'img') { const r = await Promise.resolve(this.image(String(m.id), !!m.big)).catch(() => null); this.send({ t: 'img', id: m.id, big: !!m.big, ...(r || { none: true }) }, from); }
    else if (m.t === 'do') { const r = await Promise.resolve(this.command(m)).catch((e) => { console.error(e); return { ok: false }; }); this.push(true); this.send({ t: 'done', n: m.n, ...r }, from); }
  }
}
