// 写真の中継所。スマホから届いた写真を、つながっている管理画面へその場で渡す。写真は保存も記録もしない。
//   GET  /r/部屋          スマホで開くページ
//   GET  /r/部屋/state    受付中かどうか
//   POST /r/部屋/send     写真を送る（管理画面が読み終わるまで待って、結果を返す）
//   GET  /host/部屋       管理画面がつなぐ所（WebSocket。接続コードが要る）
import { DurableObject } from 'cloudflare:workers';
import page from './phone.html';
import logo from '../../../site/Shared/logo/horizontal.svg';

const MAX = 12 * 1024 * 1024, PART = 512 * 1024, WAIT = 40000, PENDING = 24;
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const same = async (a, b) => { const e = new TextEncoder(), [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest('SHA-256', e.encode(s)))); return crypto.subtle.timingSafeEqual(x, y); };

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = u.pathname.match(/^\/(r|host)\/([A-Za-z0-9_-]{22})(?:\/(state|send))?$/);
    if (!m) return new Response('Living Ocean', { status: u.pathname === '/' ? 200 : 404 });
    const [, kind, room, what] = m;
    if (kind === 'r' && !what) {
      if (req.method !== 'GET') return json({ code: 'method' }, 405);
      const nonce = crypto.randomUUID();
      return new Response(page.replaceAll('{{nonce}}', nonce).replace('{{logo}}', logo.replace(/<\?xml.*?\?>/, '')), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src blob: data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'` } });
    }
    if (kind === 'host') {
      if (what || req.headers.get('upgrade') !== 'websocket') return json({ code: 'websocket' }, 426);
      const key = (req.headers.get('sec-websocket-protocol') || '').split(',').map((s) => s.trim())[1] || '';
      if (!env.HOST_KEY || !await same(key, env.HOST_KEY)) return json({ code: 'key' }, 403);
    } else if (what === 'send') {
      if (req.method !== 'POST') return json({ code: 'method' }, 405);
      const size = +req.headers.get('content-length'); if (!(size > 0)) return json({ code: 'size' }, 411); if (size > MAX) return json({ code: 'big' }, 413);
      if (!/^[A-Za-z0-9-]{8,40}$/.test(req.headers.get('x-photo') || '')) return json({ code: 'id' }, 400);
    }
    return env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.wait = new Map(); this.hits = []; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  host() { return this.ctx.getWebSockets().filter((w) => w.readyState === WebSocket.OPEN).at(-1); }
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path.startsWith('/host/')) {
      for (const w of this.ctx.getWebSockets()) w.close(4001, 'replaced');        // 管理画面は1つだけ
      const { 0: client, 1: server } = new WebSocketPair(); this.ctx.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'living-ocean' } });
    }
    if (path.endsWith('/state')) return json({ open: !!this.host() });
    if (!this.host()) return json({ code: 'closed' }, 503);
    const now = Date.now(); this.hits = this.hits.filter((t) => now - t < 10000); if (this.hits.length >= 40 || this.wait.size >= PENDING) return json({ code: 'busy' }, 429); this.hits.push(now);
    const body = new Uint8Array(await req.arrayBuffer()); if (body.length > MAX) return json({ code: 'big' }, 413);
    if (!(body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff)) return json({ code: 'format' }, 415);
    const ws = this.host(); if (!ws) return json({ code: 'closed' }, 503);
    const id = crypto.randomUUID(), result = new Promise((done) => { const t = setTimeout(() => { this.wait.delete(id); done({ code: 'saved' }); }, WAIT); this.wait.set(id, (r) => { clearTimeout(t); this.wait.delete(id); done(r); }); });
    // 間に待ちを入れずに続けて送るので、ほかの写真と混ざらない
    try { ws.send(JSON.stringify({ id, photo: req.headers.get('x-photo'), size: body.length })); for (let i = 0; i < body.length; i += PART) ws.send(body.subarray(i, i + PART)); } catch { this.wait.get(id)?.({ code: 'closed' }); }
    const r = await result; return json(r, r.code === 'closed' ? 503 : 200);
  }
  webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > 2000) return; let m; try { m = JSON.parse(text); } catch { return; }
    this.wait.get(m?.id)?.({ code: String(m.code || 'saved').slice(0, 40), number: Number.isInteger(m.number) ? m.number : undefined });
  }
  webSocketClose(ws) { if (!this.ctx.getWebSockets().some((w) => w !== ws && w.readyState === WebSocket.OPEN)) for (const f of [...this.wait.values()]) f({ code: 'closed' }); }
  webSocketError(ws) { this.webSocketClose(ws); }
}
