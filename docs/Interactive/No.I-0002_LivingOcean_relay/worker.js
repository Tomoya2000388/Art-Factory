// 写真の中継所。スマホから届いた写真を、つながっている管理画面へその場で渡す。写真は保存も記録もしない。
//   GET  /r/部屋          スマホで開くページ
//   GET  /r/部屋/state    受付中かどうか
//   POST /r/部屋/send     写真を送る（管理画面が読み終わるまで待って、結果を返す）
//   GET  /host/部屋       管理画面がつなぐ所（WebSocket。接続コードが要る）
// タブレット用管理画面。スタッフのタブレットから、管理画面へ指示と写真を渡す。中身は保存も記録もしない。
//   GET  /c/部屋          タブレット用管理画面のページ（合言葉はアドレスの # の後ろにあり、ページを開くだけでは中継所に届かない）
//   POST /c/部屋/send     タブレットで撮った写真や、ロゴ・音などのファイルを送る（合言葉と端末の鍵が要る。参加者の受付が止まっていても使える）
//   GET  /desk/部屋       管理画面がつなぐ所（WebSocket。接続コードと、タブレットの合言葉のハッシュが要る）
//   GET  /ctl/部屋        タブレットがつなぐ所（WebSocket。合言葉と端末の鍵が要る）
// 端末の鍵は、端末が自分で作って持つ。管理画面へはハッシュだけを渡し、どの端末に何を許すかは管理画面が決める。
import { DurableObject } from 'cloudflare:workers';
import page from './phone.html';
import staff from './staff.html';
import cut from './cut.txt';
import pad from './pad.txt';
import logo from '../../../site/Shared/logo/horizontal.svg';

const MAX = 12 * 1024 * 1024, PART = 512 * 1024, WAIT = 40000, PENDING = 24, REMOTES = 12, FILE = 30 * 1024 * 1024, KINDS = ['building', 'logo', 'bgm', 'ambient', 'splash'], KEY = /^[A-Za-z0-9_-]{22}$/;
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((v) => v.toString(16).padStart(2, '0')).join('');
const words = (req) => (req.headers.get('sec-websocket-protocol') || '').split(',').map((s) => s.trim());
const same = async (a, b) => { const e = new TextEncoder(), [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest('SHA-256', e.encode(s)))); return crypto.subtle.timingSafeEqual(x, y); };

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = u.pathname.match(/^\/(r|host|c|desk|ctl)\/([A-Za-z0-9_-]{22})(?:\/(state|send))?$/);
    if (!m) return new Response('Living Ocean', { status: u.pathname === '/' ? 200 : 404 });
    const [, kind, room, what] = m;
    if (kind !== 'r' && what && !(kind === 'c' && what === 'send')) return json({ code: 'path' }, 404);
    if ((kind === 'r' || kind === 'c') && !what) {
      if (req.method !== 'GET') return json({ code: 'method' }, 405);
      const nonce = crypto.randomUUID();
      return new Response((kind === 'c' ? staff : page).replaceAll('{{nonce}}', nonce).replace('{{logo}}', logo.replace(/<\?xml.*?\?>/, '')).replace('{{cut}}', () => cut).replace('{{pad}}', () => pad), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src blob: data:; worker-src blob:; connect-src 'self' ${u.origin.replace('http', 'ws')}; frame-ancestors 'none'; base-uri 'none'; form-action 'none'` } });
    }
    if (kind !== 'r' && kind !== 'c') {
      if (req.headers.get('upgrade') !== 'websocket') return json({ code: 'websocket' }, 426);
      const key = words(req)[1] || '';
      if (kind !== 'ctl' && (!env.HOST_KEY || !await same(key, env.HOST_KEY))) return json({ code: 'key' }, 403);
    } else if (what === 'send') {
      if (req.method !== 'POST') return json({ code: 'method' }, 405);
      const size = +req.headers.get('content-length'); if (!(size > 0)) return json({ code: 'size' }, 411); if (size > (kind === 'c' && KINDS.includes(req.headers.get('x-kind')) ? FILE : MAX)) return json({ code: 'big' }, 413);
      if (!/^[A-Za-z0-9-]{8,40}$/.test(req.headers.get('x-photo') || '')) return json({ code: 'id' }, 400);
    }
    return env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.wait = new Map(); this.hits = []; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  host() { return this.open('host').at(-1); }
  open(tag) { return this.ctx.getWebSockets(tag).filter((w) => w.readyState === WebSocket.OPEN); }
  // 管理画面へ、つながっているタブレットの一覧を知らせる
  list() { const on = this.open('ctl').map((w) => w.deserializeAttachment()); for (const w of this.open('desk')) w.send(JSON.stringify({ count: on.length, on })); }
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path.startsWith('/host/')) {
      for (const w of this.ctx.getWebSockets('host')) w.close(4001, 'replaced');        // 管理画面は1つだけ
      const { 0: client, 1: server } = new WebSocketPair(); this.ctx.acceptWebSocket(server, ['host']);
      return new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'living-ocean' } });
    }
    const up = (client) => new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'living-ocean' } });
    if (path.startsWith('/desk/')) {
      const hash = words(req)[2] || ''; if (!/^[0-9a-f]{64}$/.test(hash)) return json({ code: 'hash' }, 400);
      for (const w of this.ctx.getWebSockets('desk')) w.close(4001, 'replaced');
      const { 0: client, 1: server } = new WebSocketPair(); this.ctx.acceptWebSocket(server, ['desk']); server.serializeAttachment({ hash }); this.list(); for (const w of this.open('ctl')) this.pass(server, w, { t: 'hi' }); return up(client);
    }
    if (path.startsWith('/ctl/')) {
      const { 0: client, 1: server } = new WebSocketPair(), [, token = '', key = '', kind = ''] = words(req), mine = await sha(token), dev = KEY.test(key) ? await sha(key) : '', desk = this.open('desk').at(-1);
      // 同じ端末からつなぎ直した時は、前のつながりを切る
      const old = dev ? this.open('ctl').filter((w) => w.deserializeAttachment().dev === dev) : [];
      // 理由を伝えるため、いったんつないでから切る
      const no = !desk ? 4004 : !await same(mine, desk.deserializeAttachment().hash) ? 4003 : !dev ? 4009 : this.open('ctl').length - old.length >= REMOTES ? 4008 : 0;
      if (no) { server.accept(); server.close(no); return up(client); }
      for (const w of old) w.close(4001, 'replaced'); this.ctx.acceptWebSocket(server, ['ctl']); server.serializeAttachment({ id: crypto.randomUUID(), dev, kind: /^[a-z]{1,12}$/.test(kind) ? kind : '' }); this.list(); return up(client);
    }
    if (path.endsWith('/state')) return json({ open: !!this.host() });
    // 参加者のスマホは受付へ、スタッフのタブレットは合言葉を確かめてから管理画面へ
    const staff = path.startsWith('/c/'), to = () => staff ? this.open('desk').at(-1) : this.host(); if (!to()) return json({ code: 'closed' }, 503);
    if (staff && !await same(await sha(req.headers.get('x-token') || ''), to().deserializeAttachment().hash)) return json({ code: 'key' }, 403);
    const key = req.headers.get('x-device') || ''; if (staff && !KEY.test(key)) return json({ code: 'denied' }, 403);
    // 大きいファイルは1つずつ
    const kind = staff && KINDS.includes(req.headers.get('x-kind')) ? req.headers.get('x-kind') : ''; if (kind && this.filing) return json({ code: 'busy' }, 429);
    if (!kind) return this.send(req, to, staff && { dev: await sha(key) }); this.filing = true;
    try { return await this.send(req, to, { dev: await sha(key), kind, name: (req.headers.get('x-name') || '').slice(0, 600), type: (req.headers.get('content-type') || '').slice(0, 60) }); } finally { this.filing = false; }
  }
  async send(req, to, extra) {
    const now = Date.now(); this.hits = this.hits.filter((t) => now - t < 10000); if (this.hits.length >= 40 || this.wait.size >= PENDING) return json({ code: 'busy' }, 429); this.hits.push(now);
    const body = new Uint8Array(await req.arrayBuffer()); if (body.length > (extra?.kind ? FILE : MAX)) return json({ code: 'big' }, 413);
    if (!extra?.kind && !(body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff)) return json({ code: 'format' }, 415);
    const ws = to(); if (!ws) return json({ code: 'closed' }, 503);
    const id = crypto.randomUUID(), result = new Promise((done) => { const t = setTimeout(() => { this.wait.delete(id); done({ code: 'saved' }); }, WAIT); this.wait.set(id, (r) => { clearTimeout(t); this.wait.delete(id); done(r); }); });
    // 間に待ちを入れずに続けて送るので、ほかの写真と混ざらない
    try { ws.send(JSON.stringify({ id, photo: req.headers.get('x-photo'), size: body.length, ...extra })); for (let i = 0; i < body.length; i += PART) ws.send(body.subarray(i, i + PART)); } catch { this.wait.get(id)?.({ code: 'closed' }); }
    const r = await result; return json(r, r.code === 'closed' ? 503 : 200);
  }
  pass(desk, ws, m) { const { id, dev } = ws.deserializeAttachment(); desk.send(JSON.stringify({ from: id, dev, m })); }
  webSocketMessage(ws, text) {
    const [tag] = this.ctx.getTags(ws);
    if (tag === 'ctl' || tag === 'desk') {
      if (typeof text !== 'string' || text.length > (tag === 'ctl' ? 20000 : 1000000)) return; let m; try { m = JSON.parse(text); } catch { return; }
      if (tag === 'ctl') { const desk = this.open('desk').at(-1); if (desk) this.pass(desk, ws, m); return; }
      if (m?.code) return this.answer(m);
      if (m?.close) { for (const w of this.open('ctl')) if (w.deserializeAttachment().id === m.close) w.close(4005, 'denied'); return this.list(); } const out = JSON.stringify(m.m); for (const w of this.open('ctl')) if (!m.to || w.deserializeAttachment().id === m.to) w.send(out); return;
    }
    if (typeof text !== 'string' || text.length > 2000) return; let m; try { m = JSON.parse(text); } catch { return; }
    this.answer(m);
  }
  answer(m) {
    this.wait.get(m?.id)?.({ code: String(m.code || 'saved').slice(0, 40), number: Number.isInteger(m.number) ? m.number : undefined });
  }
  webSocketClose(ws) {
    const [tag] = this.ctx.getTags(ws);
    if (tag === 'ctl') return this.list();
    // 管理画面が切れたら、タブレットも切って知らせる
    if (tag === 'desk') { if (!this.open('desk').some((w) => w !== ws)) { for (const f of [...this.wait.values()]) f({ code: 'closed' }); for (const w of this.open('ctl')) w.close(4004, 'closed'); } return; }
    if (!this.ctx.getWebSockets('host').some((w) => w !== ws && w.readyState === WebSocket.OPEN)) for (const f of [...this.wait.values()]) f({ code: 'closed' });
  }
  webSocketError(ws) { this.webSocketClose(ws); }
}
