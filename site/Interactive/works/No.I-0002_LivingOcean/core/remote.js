// スマホから届く写真を、中継所（docs/Interactive/No.I-0002_LivingOcean_relay/）から受け取る。切れたら自動でつなぎ直す。
// 接続コードは「https://中継所のアドレス#合言葉」の形
export function parseCode(text) { try { const u = new URL(String(text).trim()), key = u.hash.slice(1), local = ['localhost', '127.0.0.1'].includes(u.hostname); if ((u.protocol !== 'https:' && !(local && u.protocol === 'http:')) || !/^[A-Za-z0-9_-]{20,100}$/.test(key)) return null; return { origin: u.origin, key }; } catch { return null; } }
export const newRoom = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
export const phoneUrl = (code, room) => `${parseCode(code).origin}/r/${room}`;

// 分けて届く写真を1枚に戻し、receive に渡して結果を返す。送り直しで同じ写真が2回届いても、登録は1回だけにする
export function photos(receive, seen = new Map()) {
  let head = null, got = 0, parts = [];
  return {
    head: (h) => { head = h; got = 0; parts = []; },
    part: (ws, data) => {
      if (!head) return; parts.push(data); got += data.byteLength; if (got < head.size) return;
      const h = head, blob = new Blob(parts, { type: h.kind ? h.type : 'image/jpeg' }); head = null; parts = []; if (got !== h.size) return ws.send(JSON.stringify({ id: h.id, code: 'error' }));
      let job = seen.get(h.photo); if (!job) { job = Promise.resolve(receive(blob, h)).catch((e) => { console.error(e); return { code: 'error' }; }); seen.set(h.photo, job); job.then((r) => { if (['error', 'busy'].includes(r.code)) seen.delete(h.photo); }); if (seen.size > 500) seen.delete(seen.keys().next().value); }
      job.then((r) => { if (ws.readyState === 1) ws.send(JSON.stringify({ id: h.id, ...r })); });
    },
  };
}
export class Remote {
  // receive(photo) は {code, number} を返す。state は 'off' | 'connecting' | 'on' | 'lost' | 'replaced'
  constructor({ receive, changed }) { this.receive = receive; this.changed = changed; this.state = 'off'; this.seen = new Map(); this.turn = 0; }
  set(state) { if (this.state !== state) { this.state = state; this.changed?.(state); } }
  start(code, room) { const c = parseCode(code); this.stop(); if (!c) return; this.to = { ...c, room }; this.fails = 0; this.open(); }
  stop() { this.turn++; clearTimeout(this.timer); clearInterval(this.beat); const w = this.ws; this.ws = this.to = null; w?.close(1000); this.set('off'); }
  open() {
    const turn = ++this.turn, ws = this.ws = new WebSocket(`${this.to.origin.replace('http', 'ws')}/host/${this.to.room}`, ['living-ocean', this.to.key]); ws.binaryType = 'arraybuffer'; if (this.state !== 'lost') this.set('connecting'); const photo = photos(this.receive, this.seen); let alive = Date.now();
    ws.onopen = () => { if (turn !== this.turn) return; this.fails = 0; alive = Date.now(); this.set('on'); clearInterval(this.beat); this.beat = setInterval(() => { if (Date.now() - alive > 50000) return ws.close(); ws.send('ping'); }, 20000); };
    ws.onmessage = ({ data }) => {
      if (turn !== this.turn) return; alive = Date.now();
      if (typeof data === 'string') { if (data === 'pong') return; try { photo.head(JSON.parse(data)); } catch { photo.head(null); } return; }
      photo.part(ws, data);
    };
    ws.onclose = (e) => { if (turn !== this.turn) return; clearInterval(this.beat); if (e.code === 4001) { this.turn++; return this.set('replaced'); } this.fails++; this.set('lost'); this.timer = setTimeout(() => this.open(), Math.min(15000, 1000 * 2 ** Math.min(4, this.fails - 1))); };
  }
}
