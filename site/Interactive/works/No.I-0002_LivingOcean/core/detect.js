// 写真の中から台紙の四隅の目印を探す
import { homography, apply } from './geometry.js';
import { CELLS, decode, fromBits } from './marker-code.js';

export function toGray(rgba, w, h) {
  const g = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  return g;
}
function shrink(gray, w, h, limit) {
  const f = Math.max(1, Math.ceil(Math.max(w, h) / limit));
  if (f === 1) return { g: gray, w, h, f };
  const W = Math.floor(w / f), H = Math.floor(h / f), g = new Uint8ClampedArray(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0;
    for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) s += gray[(y * f + j) * w + x * f + i];
    g[y * W + x] = s / (f * f);
  }
  return { g, w: W, h: H, f };
}
const sample = (g, w, h, x, y) => {
  x = Math.min(w - 1.001, Math.max(0, x)); y = Math.min(h - 1.001, Math.max(0, y));
  const i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * w + i;
  return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + w] * (1 - a) + g[k + w + 1] * a) * b;
};

function candidates({ g, w, h }, windowDiv, ratio) {
  // まわりの明るさの平均より暗い所だけを残す（影があっても読めるように）
  const sum = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += g[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row; } }
  const r = Math.max(12, Math.round(Math.max(w, h) / windowDiv)), dark = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const mean = (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      dark[y * w + x] = g[y * w + x] < mean * ratio ? 1 : 0;
    }
  }
  const out = [], stack = new Int32Array(w * h), min = Math.max(14, Math.max(w, h) / 90), max = Math.max(w, h) / 4;
  for (let s = 0; s < dark.length; s++) {
    if (dark[s] !== 1) continue;
    let top = 0, n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; const edge = [];
    stack[top++] = s; dark[s] = 2;
    while (top) {
      const k = stack[--top], x = k % w, y = k / w | 0; n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      let inner = 0;
      if (x > 0) { if (dark[k - 1]) { inner++; if (dark[k - 1] === 1) { dark[k - 1] = 2; stack[top++] = k - 1; } } }
      if (x < w - 1) { if (dark[k + 1]) { inner++; if (dark[k + 1] === 1) { dark[k + 1] = 2; stack[top++] = k + 1; } } }
      if (y > 0) { if (dark[k - w]) { inner++; if (dark[k - w] === 1) { dark[k - w] = 2; stack[top++] = k - w; } } }
      if (y < h - 1) { if (dark[k + w]) { inner++; if (dark[k + w] === 1) { dark[k + w] = 2; stack[top++] = k + w; } } }
      if (inner < 4 && edge.length < 20000) edge.push(k);
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (Math.min(bw, bh) < min || Math.max(bw, bh) > max || Math.max(bw, bh) > Math.min(bw, bh) * 2.2 || n < bw * bh * 0.25) continue;
    const q = quad(edge, w);
    if (q) out.push(q);
  }
  return out;
}
// いちばん遠い2点を対角線とみなし、その両側でいちばん離れた点を残りの角にする
function quad(edge, w) {
  let cx = 0, cy = 0; for (const k of edge) { cx += k % w; cy += k / w | 0; } cx /= edge.length; cy /= edge.length;
  const far = (x, y) => { let b = -1, o = null; for (const k of edge) { const d = (k % w - x) ** 2 + ((k / w | 0) - y) ** 2; if (d > b) { b = d; o = [k % w, k / w | 0]; } } return o; };
  const a = far(cx, cy), c = far(...a), nx = -(c[1] - a[1]), ny = c[0] - a[0], len = Math.hypot(nx, ny);
  if (len < 10) return null;
  let p = 0, m = 0, b = null, d = null;
  for (const k of edge) { const v = ((k % w - a[0]) * nx + ((k / w | 0) - a[1]) * ny) / len; if (v > p) { p = v; b = [k % w, k / w | 0]; } if (v < m) { m = v; d = [k % w, k / w | 0]; } }
  if (!b || !d || p < len * 0.25 || -m < len * 0.25) return null;
  // 画面上で時計回りにそろえる
  return [a, d, c, b].map(([x, y]) => [x + 0.5, y + 0.5]);
}
// 辺を横切る明るさの変わり目を何か所も測り、直線に当てはめて角を求め直す
function refine(g, w, h, q, reach) {
  const lines = [];
  for (let i = 0; i < 4; i++) {
    const a = q[i], b = q[(i + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len;
    const nx = dy, ny = -dx, pts = [];               // 時計回りなので、この向きが外側
    for (let t = 0.12; t <= 0.88; t += 0.04) {
      const px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
      let best = 0, at = 0; const step = Math.max(0.5, reach / 12);
      for (let s = -reach; s <= reach; s += step) {
        const v = sample(g, w, h, px + nx * (s + step) - 0.5, py + ny * (s + step) - 0.5) - sample(g, w, h, px + nx * (s - step) - 0.5, py + ny * (s - step) - 0.5);
        if (v > best) { best = v; at = s; }
      }
      if (best > 18) pts.push([px + nx * at, py + ny * at]);
    }
    if (pts.length < 8) return null;
    let fit = line(pts);
    const keep = pts.filter((p) => Math.abs((p[0] - fit[0]) * -fit[3] + (p[1] - fit[1]) * fit[2]) < reach * 0.35);
    if (keep.length >= 6) fit = line(keep);
    lines.push(fit);
  }
  return lines.map((l, i) => cross(lines[(i + 3) % 4], l));
}
function line(p) {
  const n = p.length, mx = p.reduce((s, q) => s + q[0], 0) / n, my = p.reduce((s, q) => s + q[1], 0) / n;
  let xx = 0, xy = 0, yy = 0; for (const q of p) { xx += (q[0] - mx) ** 2; xy += (q[0] - mx) * (q[1] - my); yy += (q[1] - my) ** 2; }
  const t = 0.5 * Math.atan2(2 * xy, xx - yy);
  return [mx, my, Math.cos(t), Math.sin(t)];
}
function cross(a, b) {
  const d = a[2] * b[3] - a[3] * b[2];
  if (Math.abs(d) < 1e-6) return [NaN, NaN];
  const t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / d;
  return [a[0] + a[2] * t, a[1] + a[3] * t];
}
const UNIT = [[0, 0], [CELLS, 0], [CELLS, CELLS], [0, CELLS]];
function read(g, w, h, q) {
  if (q.some((p) => !p.every(Number.isFinite))) return null;
  const m = homography(UNIT, q); if (!m) return null;
  const val = [];
  for (let y = 0; y < CELLS; y++) for (let x = 0; x < CELLS; x++) {
    let s = 0;
    for (const [a, b] of [[0.5, 0.5], [0.36, 0.5], [0.64, 0.5], [0.5, 0.36], [0.5, 0.64]]) { const [u, v] = apply(m, x + a, y + b); s += sample(g, w, h, u - 0.5, v - 0.5); }
    val.push(s / 5);
  }
  const ring = [], inner = [];
  val.forEach((v, i) => { const x = i % CELLS, y = i / CELLS | 0; (x === 0 || y === 0 || x === CELLS - 1 || y === CELLS - 1 ? ring : inner).push(v); });
  const black = ring.reduce((a, b) => a + b, 0) / ring.length, white = Math.max(...inner);
  if (white - black < 30) return null;
  const cut = (black + white) / 2;
  if (ring.filter((v) => v > cut).length > 2) return null;
  const hit = decode(fromBits(inner.map((v) => v > cut ? 1 : 0)));
  return hit && { ...hit, quad: UNIT.map((_, i) => q[(i - hit.turn + 4) % 4]) };
}

// 見つかった目印の一覧 [{type, version, corner, quad:[左上,右上,右下,左下]}]。座標は元の画像のpx
export function findMarkers(gray, w, h) {
  const found = [];
  const add = (m) => {
    const c = m.quad.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), size = Math.hypot(m.quad[1][0] - m.quad[0][0], m.quad[1][1] - m.quad[0][1]);
    const same = found.find((f) => Math.hypot(f.c[0] - c[0], f.c[1] - c[1]) < size * 0.5);
    if (!same) found.push({ ...m, c }); else if (m.miss < same.miss) Object.assign(same, m, { c });
  };
  // 大きさと明るさの条件を変えて、4つそろうまで試す
  for (const [limit, div, ratio] of [[1600, 9, 0.72], [1600, 16, 0.82], [900, 8, 0.78], [2400, 12, 0.66]]) {
    const s = shrink(gray, w, h, limit);
    for (const q0 of candidates(s, div, ratio)) {
      const q = q0.map((p) => [p[0] * s.f, p[1] * s.f]), side = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
      const fine = refine(gray, w, h, q, Math.max(2.5, side * 0.07)) || q;
      const m = read(gray, w, h, fine) || read(gray, w, h, q);
      if (m) add(m);
    }
    const best = group(found);
    if (best && best.corners.size === 4) break;
  }
  return found;
}
// 同じ種類・版の目印をまとめる。いちばん多くそろった組を返す
export function group(found) {
  const sets = new Map();
  for (const m of found) {
    const key = `${m.type}/${m.version}`;
    if (!sets.has(key)) sets.set(key, { type: m.type, version: m.version, corners: new Map(), repeat: false });
    const s = sets.get(key), old = s.corners.get(m.corner);
    if (old) s.repeat = true;
    if (!old || m.miss < old.miss) s.corners.set(m.corner, m);
  }
  return [...sets.values()].sort((a, b) => b.corners.size - a.corners.size)[0] || null;
}
