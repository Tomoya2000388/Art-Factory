// 舞台監督。だれを、いつ、どこへ登場させ、だれに退場してもらうかだけを決める（描画も通信も知らない）。
// 長さの単位は画面の高さ＝1。床の場所は「画面の短い辺の2％」をあけて予約する。
export const FLOOR_GAP = 0.02;

export class Floor {
  constructor(aspect) { this.aspect = aspect; this.spots = new Map(); this.walls = null; }        // id → {x, half, y}。walls：建物の形（core/walls.js）
  get edge() { return 0.09 * Math.min(1, this.aspect / 1.25); }              // 両端は手前のサンゴに隠れるので使わない
  get gap() { return FLOOR_GAP * Math.min(1, this.aspect); }
  seats(half) { return this.walls?.seats(half)?.list; }
  seat(x, half) { const s = this.walls?.seats(half); return { x, half, y: s ? this.walls.seat(x, s.half, s.strict)?.y : undefined }; }
  free(x, half, except) {
    const seats = this.seats(half); if (seats && !seats.some((r) => x >= r[0] - 1e-9 && x <= r[1] + 1e-9)) return false;
    if (x - half < this.edge - 1e-9 || x + half > this.aspect - this.edge + 1e-9) return false;
    for (const [id, s] of this.spots) if (id !== except && Math.abs(s.x - x) < s.half + half + this.gap - 1e-9) return false;
    return true;
  }
  // 空いている場所を1つ選んで予約する。なければ null
  reserve(id, half, random = Math.random) {
    const taken = [...this.spots.values()].sort((a, b) => a.x - b.x), seats = this.seats(half); let rooms = [];
    let left = this.edge + half;
    for (const s of [...taken, null]) {
      const right = s ? s.x - s.half - this.gap - half : this.aspect - this.edge - half;
      if (right >= left - 1e-9) rooms.push([left, Math.max(left, right)]);
      if (s) left = Math.max(left, s.x + s.half + this.gap + half);
    }
    if (seats) rooms = rooms.flatMap((r) => seats.map((s) => [Math.max(r[0], s[0]), Math.min(r[1], s[1])]).filter((q) => q[1] >= q[0]));
    if (!rooms.length) return null;
    // 広い所ほど選ばれやすい。端に寄せて置けば、後から来る分の場所も残る
    const total = rooms.reduce((n, r) => n + r[1] - r[0] + 0.02, 0); let pick = random() * total, room = rooms[0];
    for (const r of rooms) { pick -= r[1] - r[0] + 0.02; room = r; if (pick <= 0) break; }
    const need = 2 * half + this.gap, len = room[1] - room[0], n = Math.floor(len / need + 1e-9), slack = len - n * need;
    const x = room[0] + Math.floor(random() * (n + 1)) * need + random() * slack * (n ? 0.5 : 1);
    const spot = this.seat(Math.min(room[1], x), half);
    this.spots.set(id, spot);
    return spot;
  }
  release(id) { this.spots.delete(id); }
  // 画面の比率が変わった時に並べ直す。入りきらない分の id を返す（古い順に譲る）
  resize(aspect, halfOf, order) {
    const old = this.aspect, list = [...this.spots].map(([id, s]) => ({ id, x: s.x / old * aspect, half: halfOf(id, s.half) })).sort((a, b) => a.x - b.x), out = [];
    this.aspect = aspect;
    const width = () => list.reduce((n, s) => n + 2 * s.half, 0) + Math.max(0, list.length - 1) * this.gap;
    while (list.length && width() > aspect - 2 * this.edge) {
      const k = list.reduce((b, s, i) => order(s.id) < order(list[b].id) ? i : b, 0);
      out.push(list[k].id); list.splice(k, 1);
    }
    let edge = this.edge; for (const s of list) { s.x = Math.max(s.x, edge + s.half); edge = s.x + s.half + this.gap; }
    edge = aspect - this.edge; for (const s of list.slice().reverse()) { s.x = Math.min(s.x, edge - s.half); edge = s.x - s.half - this.gap; }
    this.spots = new Map(list.map((s) => [s.id, this.seat(s.x, s.half)]));
    // 建物の形で座れなくなったものは、空いている所へ移す。なければ譲る
    for (const s of list) if (!this.free(s.x, s.half, s.id)) { this.spots.delete(s.id); if (!this.reserve(s.id, s.half)) out.push(s.id); }
    return out;
  }
}

// actor: {id, type, sample, state:'falling'|'swim'|'seek'|'settled'|'leaving', at:登場時刻, seq}
export class Director {
  constructor({ aspect, settles, half, gap = 1.3, random = Math.random }) {
    Object.assign(this, { settles, half, gap, random });
    this.floor = new Floor(aspect); this.live = new Map(); this.queue = []; this.cap = 40; this.cursor = 0; this.last = -1e9; this.hold = false; this.order = 0;
  }
  // 保存されている待ち列に合わせる。登場済みの番号（cursor以下）と、いま出ている作品は入れない
  setQueue(list) {
    const seen = new Set();
    this.queue = list.filter((q) => q.seq > this.cursor && !seen.has(q.id) && seen.add(q.id)).sort((a, b) => a.seq - b.seq);
  }
  counts() { let works = 0, samples = 0, leaving = 0; for (const a of this.live.values()) { a.sample ? samples++ : works++; if (a.state === 'leaving') leaving++; } return { works, samples, leaving, all: this.live.size }; }
  oldest(test = () => true) { let b = null; for (const a of this.live.values()) if (a.state !== 'leaving' && test(a) && (!b || a.order < b.order)) b = a; return b; }
  leave(a) { if (a && a.state !== 'leaving') { a.state = 'leaving'; this.onLeave?.(a); } return a; }
  // いちばん先に譲る人。見本がいれば見本から、いなければ登場が最も古い作品から
  makeRoom() { return this.leave(this.oldest((a) => a.sample) || this.oldest()); }
  remove(id) { this.floor.release(id); this.live.delete(id); }
  admit(item, now) {
    const a = { id: item.id, type: item.type, sample: !!item.sample, paint: item.seed, seq: item.seq || 0, state: 'falling', at: now, order: ++this.order };
    if (this.settles(a.type)) { const spot = this.floor.reserve(a.id, this.half(a.type), this.random); if (!spot) return null; a.spot = spot; }
    this.live.set(a.id, a); this.last = now; this.onEnter?.(a);
    return a;
  }
  // 再読み込みの後に、途中から再開する。入水の演出はくり返さない
  restore(item, state, spot) {
    const a = { ...item, state: 'swim', order: ++this.order };
    if (this.settles(a.type)) {
      if (spot && this.floor.free(spot.x, this.half(a.type))) { a.spot = this.floor.seat(spot.x, this.half(a.type)); this.floor.spots.set(a.id, a.spot); } else a.spot = this.floor.reserve(a.id, this.half(a.type), this.random);
      if (!a.spot) return null;
      a.state = state === 'settled' ? 'settled' : 'seek';
    }
    this.live.set(a.id, a);
    return a;
  }
  tick(now) {
    if (this.hold) return;
    const c = this.counts();
    // 上限を下げた時は、1体ずつ自然に退場してもらう
    if (this.live.size - c.leaving > this.cap) { if (c.leaving < 2) this.makeRoom(); return; }
    while (this.queue.length && this.live.has(this.queue[0].id)) { this.cursor = Math.max(this.cursor, this.queue[0].seq); this.queue.shift(); }
    const head = this.queue[0];
    if (!head || now - this.last < this.gap) return;
    const sits = this.settles(head.type), half = sits && this.half(head.type);
    if (sits && !this.room(half)) {
      // 海底が満員：いちばん長くいる着底の生き物に譲ってもらう（全体が満員でも、この1体で両方空く）
      if (![...this.live.values()].some((a) => a.state === 'leaving' && a.spot)) this.leave(this.oldest((a) => a.spot && a.sample) || this.oldest((a) => a.spot));
      return;
    }
    if (this.live.size >= this.cap) { if (!c.leaving) this.makeRoom(); return; }
    if (this.admit(head, now)) { this.queue.shift(); this.cursor = Math.max(this.cursor, head.seq); }
  }
  room(half) { const f = new Floor(this.floor.aspect); f.walls = this.floor.walls; f.spots = new Map(this.floor.spots); return !!f.reserve('?', half, () => 0); }
  resize(aspect) { for (const id of this.floor.resize(aspect, (id) => this.half(this.live.get(id).type), (id) => this.live.get(id).order)) this.leave(this.live.get(id)); for (const [id, s] of this.floor.spots) this.live.get(id).spot = s; }
}
