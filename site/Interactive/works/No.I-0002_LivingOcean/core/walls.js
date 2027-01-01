// 建物の黒い所を、ぶつかる壁・床として扱うための地図。長さは壁を囲む四角の高さ＝1。描画も生き物の種類も知らない。
// 外とつながった黒（台・柱・段差など）と大きな黒は壁にする。小さな窓は壁にせず、後ろを通り抜ける。
const ROWS = 160, PAD = 48, BIG = 0.04;
function line(f, n, out, v, z) {               // 1列ぶんの「いちばん近い0までの距離の2乗」
  let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) { let s; do { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = Infinity; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; out[q] = (q - v[k]) ** 2 + f[v[k]]; }
}
function distance(hit, w, h) {
  const d = new Float32Array(w * h), m = Math.max(w, h), f = new Float64Array(m), o = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = hit(y * w + x) ? 0 : 1e6; line(f, h, o, v, z); for (let y = 0; y < h; y++) d[y * w + x] = o[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = d[y * w + x]; line(f, w, o, v, z); for (let x = 0; x < w; x++) d[y * w + x] = Math.sqrt(o[x]); }
  return d;
}
export class Walls {
  // wall(x, y) は、四角の中の割合（0〜1）で見て、映す壁なら true
  constructor(wall, aspect) {
    const h = this.h = ROWS, w = this.w = Math.max(8, Math.min(1600, Math.round(ROWS * aspect))), black = this.black = new Uint8Array(w * h), solid = this.solid = new Uint8Array(w * h), seen = new Uint8Array(w * h); this.aspect = aspect;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) black[y * w + x] = wall((x + 0.5) / w, (y + 0.5) / h) ? 0 : 1;
    for (let i = 0; i < black.length; i++) { if (!black[i] || seen[i]) continue; const all = [i]; let edge = false; seen[i] = 1; for (let j = 0; j < all.length; j++) { const q = all[j], x = q % w, y = (q - x) / w; if (!x || !y || x === w - 1 || y === h - 1) edge = true; for (const t of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (t >= 0 && t < black.length && black[t] && !seen[t]) { seen[t] = 1; all.push(t); } } if (edge || all.length > black.length * BIG) for (const q of all) solid[q] = 1; }
    this.full = this.field(true); this.open = this.field(false);
    // 列ごとの天井と、上から下りて最初に当たる床（なければ 1）
    this.top = new Float32Array(w); this.ground = new Float32Array(w).fill(1); for (let x = 0; x < w; x++) { let y = 0; while (y < h && solid[y * w + x]) y++; this.top[x] = y / h; while (y < h && !solid[y * w + x]) y++; this.ground[x] = y < h ? y / h : 1; if (this.top[x] >= 1) this.ground[x] = 0; }
    this.cache = new Map();
  }
  // 壁までの距離（壁の中は負）。outside：四角の外も壁とみなす
  field(outside) { const w = this.w + 2 * PAD, h = this.h + 2 * PAD, s = new Uint8Array(w * h).fill(outside ? 1 : 0); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) s[(y + PAD) * w + x + PAD] = this.solid[y * this.w + x]; let any = false; for (const v of s) if (v) { any = true; break; } if (!any) return null; const o = distance((i) => s[i], w, h), n = distance((i) => !s[i], w, h); for (let i = 0; i < o.length; i++) o[i] = (o[i] - n[i]) / ROWS; return o; }
  at(f, x, y) { if (!f) return 9; const w = this.w + 2 * PAD, h = this.h + 2 * PAD, u = Math.max(0, Math.min(w - 1.001, x / this.aspect * this.w + PAD - 0.5)), v = Math.max(0, Math.min(h - 1.001, y * ROWS + PAD - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * w + i; return (f[o] * (1 - a) + f[o + 1] * a) * (1 - b) + (f[o + w] * (1 - a) + f[o + w + 1] * a) * b; }
  // 横 l・縦 h（中心からの長さ）の体を、壁の外へ押し出す向きと量
  push(x, y, l, h, leaving) {
    const f = leaving ? this.open : this.full, r = Math.min(l, h); if (!f) return null; let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (let i = -2; i <= 2; i++) { const cx = x + (l - r) * i / 2, cy = y + (h - r) * i / 2, d = this.at(f, cx, cy) - r - 0.012; if (d >= 0) continue; const e = 0.012, gx = this.at(f, cx + e, cy) - this.at(f, cx - e, cy), gy = this.at(f, cx, cy + e) - this.at(f, cx, cy - e), g = Math.hypot(gx, gy); if (g < 1e-4) continue; const px = -d * gx / g, py = -d * gy / g; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    return [x0 + x1, y0 + y1];
  }
  // (x,y) から (tx,ty) まで、体がどれだけ余裕をもって通れるか。負なら壁に当たる
  clear(x, y, tx, ty, l, h, leaving) { const f = leaving ? this.open : this.full, r = Math.min(l, h), s = l - r; let m = 9; for (let i = 1; i <= 8; i++) { const k = i / 8, cx = x + (tx - x) * k, cy = y + (ty - y) * k; m = Math.min(m, this.at(f, cx, cy) - h, this.at(f, cx - s, cy) - r, this.at(f, cx + s, cy) - r); } return m; }
  span(x, l) { const k = this.w / this.aspect; return [Math.max(0, Math.floor((x - l) * k)), Math.min(this.w - 1, Math.ceil((x + l) * k) - 1)]; }
  under(x, l) { const [a, b] = this.span(x, l); let g = 1; for (let i = a; i <= b; i++) g = Math.min(g, this.ground[i] || 1); return g; }
  // 天井から入れる場所を1つ選ぶ
  entry(l, h, random = Math.random) { const list = []; let most = -1, best = this.aspect / 2; for (let i = 0; i < this.w; i++) { const x = (i + 0.5) / this.w * this.aspect; if (x < l || x > this.aspect - l) continue; const [a, b] = this.span(x, l); let t = 0, g = 1; for (let j = a; j <= b; j++) { t = Math.max(t, this.top[j]); g = Math.min(g, this.ground[j]); } const room = g - t; if (room > most) { most = room; best = x; } if (room > 2 * h + 0.12 && t < 0.6) list.push(x); } return list.length ? list[Math.floor(random() * list.length)] : best; }
  // 退場する側と高さ。なるべく壁のない道を選ぶ
  exit(x, y, l, h, prefer) { let best = null; for (const dir of [prefer, -prefer]) for (let r = 0.14; r <= 0.8; r += 0.06) { const to = dir > 0 ? this.aspect : 0, blocked = this.clear(x, r, to, r, l, h, true) < 0, cost = Math.abs(r - y) + (blocked ? 5 : 0) + (dir === prefer ? 0 : 0.8); if (!best || cost < best.cost) best = { dir, y: r, cost }; } return best; }
  // 海底の生き物が座れる場所。half：幅の半分。床の高さ y は、ふつうの海底なら undefined
  seat(x, half, strict = true) {
    const [a, b] = this.span(x, half); let lo = 1, hi = 0, t = 0; for (let i = a; i <= b; i++) { lo = Math.min(lo, this.ground[i]); hi = Math.max(hi, this.ground[i]); t = Math.max(t, this.top[i]); }
    const tall = half * 1.7, sea = !strict || lo >= 0.95; if (!sea && (hi - lo > 0.02 || lo - t < tall + 0.1)) return null;
    const floor = sea ? 0.95 : lo; for (let y = Math.max(0, Math.floor((floor - tall) * ROWS)); y < Math.floor(floor * ROWS); y++) for (let i = a; i <= b; i++) if (this.black[y * this.w + i]) return null;
    return { y: sea ? undefined : lo + 0.006 };
  }
  seats(half) {
    const key = half.toFixed(4); if (this.cache.has(key)) return this.cache.get(key); let out = null;
    // ぴったり入る場所がなければ、少しはみ出す場所で我慢する
    for (const [k, strict] of [[1, true], [1, false], [0.75, true], [0.75, false], [0.5, true], [0.5, false]]) { const list = []; let run = null; for (let i = 0; i <= this.w; i++) { const x = (i + 0.5) / this.w * this.aspect, ok = i < this.w && x >= half && x <= this.aspect - half && this.seat(x, half * k, strict); if (ok) { if (!run) list.push(run = [x, x]); run[1] = x; } else run = null; } if (list.length) { out = { list, strict, half: half * k }; break; } }
    this.cache.set(key, out); return out;                // null：座れる場所がない形。その時は場所を限らない
  }
}
