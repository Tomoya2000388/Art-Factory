// メッシュワーピングの計算。上映・管理画面・タブレットの3つが、同じこの計算を使う（ほかの部品を読み込まない、独立した部品）。
// もとは、iPad用アプリ「あみあみマッピング」の MeshModel.swift と MeshWarpRenderer.swift の考え方（網目の点、線の追加、押した所がどのマスかの計算、マスの内側を細かく分ける）。
// 網目 { u, v, p }：u・v＝元の映像の中での、縦線・横線の位置（0〜1）。p＝動かした後の点 [x, y] を、上の段から順に並べたもの（出力の左上が0、右下が1）。
export const LINES = 17;                        // 縦線・横線の、それぞれの上限（外枠を含む）
const MIN = -2, MAX = 3, NEAR = 0.004;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), round = (v) => Math.round(v * 1e5) / 1e5;
const even = (n) => Array.from({ length: n }, (_, i) => i / (n - 1));
export const flat = (cols = 2, rows = 2) => straight({ u: even(cols), v: even(rows) });
// 線の位置はそのままで、形だけをまっすぐに戻す
export const straight = ({ u, v }) => ({ u: [...u], v: [...v], p: v.flatMap((y) => u.map((x) => [x, y])) });
export const copy = (m) => ({ u: [...m.u], v: [...m.v], p: m.p.map((q) => [...q]) });
export const isFlat = (m) => m.p.every(([x, y], i) => Math.abs(x - m.u[i % m.u.length]) < 1e-5 && Math.abs(y - m.v[Math.floor(i / m.u.length)]) < 1e-5);
// 外から届いた網目を確かめる。正しくなければ null
export function clean(m) {
  const line = (a) => Array.isArray(a) && a.length >= 2 && a.length <= LINES && a[0] === 0 && a.at(-1) === 1 && a.every((x, i) => Number.isFinite(x) && (!i || x > a[i - 1])) ? a.map(Number) : null;
  const u = line(m?.u), v = line(m?.v); if (!u || !v || !Array.isArray(m.p) || m.p.length !== u.length * v.length) return null;
  if (!m.p.every((q) => Array.isArray(q) && q.length === 2 && q.every((x) => Number.isFinite(x) && x >= MIN && x <= MAX))) return null;
  return { u, v, p: m.p.map(([x, y]) => [round(x), round(y)]) };
}
export const inside = ([x, y]) => [clamp(x, MIN, MAX), clamp(y, MIN, MAX)];

// ---------- 四隅の遠近 ----------
// 正方形を四隅（左上・右上・右下・左下）へ写す行列。四隅がへこんでいたり、つぶれていたりする時は null
export function square([a, b, c, d]) {
  let sign = 0; const q = [a, b, c, d];
  for (let i = 0; i < 4; i++) { const [x0, y0] = q[i], [x1, y1] = q[(i + 1) % 4], [x2, y2] = q[(i + 2) % 4], k = (x1 - x0) * (y2 - y1) - (y1 - y0) * (x2 - x1); if (Math.abs(k) < 1e-5 || (sign && Math.sign(k) !== sign)) return null; sign = Math.sign(k); }
  const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1], k = x1 * y2 - x2 * y1, g = (sx * y2 - x2 * sy) / k, h = (x1 * sy - sx * y1) / k;
  return [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1], g, h, 1];
}
const apply = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
const inverse = ([a, b, c, d, e, f, g, h, i]) => [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
export const corners = (m) => { const c = m.u.length, n = m.p.length; return [0, c - 1, n - 1, n - c]; };      // 左上・右上・右下・左下の番号
const quad = (m) => corners(m).map((i) => m.p[i]);

// ---------- 面 ----------
// 元の映像の (u, v) が、出力のどこに来るか。四隅だけなら正しい遠近になり、間の点を動かした分は、そのずれを各マスの中でなめらかに足す。
// 線を足しても、面の形は少しも変わらない
export function surface(m) {
  const c = m.u.length, q = quad(m), h = square(q), base = h ? (u, v) => apply(h, u, v) : (u, v) => [0, 1].map((k) => mix(mix(q[0][k], q[1][k], u), mix(q[3][k], q[2][k], u), v));
  const off = m.p.map(([x, y], i) => { const b = base(m.u[i % c], m.v[Math.floor(i / c)]); return [x - b[0], y - b[1]]; });
  const cell = (a, x) => { let i = 0; while (i < a.length - 2 && x > a[i + 1]) i++; return i; };
  return (u, v, i = cell(m.u, u), j = cell(m.v, v)) => {
    const s = (u - m.u[i]) / (m.u[i + 1] - m.u[i]), t = (v - m.v[j]) / (m.v[j + 1] - m.v[j]), k = j * c + i, b = base(u, v), a = off[k], e = off[k + 1], f = off[k + c], g = off[k + c + 1];
    return [b[0] + mix(mix(a[0], e[0], s), mix(f[0], g[0], s), t), b[1] + mix(mix(a[1], e[1], s), mix(f[1], g[1], s), t)];
  };
}
// 出力の (x, y) が、元の映像のどこか。いちばん近いマスで答える。gap は、面からの遠さ。k は縦横比（遠さを画面の上の長さで比べるため）
export function locate(m, x, y, k = 1, at = surface(m)) {
  let best = null;
  for (let j = 0; j < m.v.length - 1; j++) for (let i = 0; i < m.u.length - 1; i++) {
    const du = m.u[i + 1] - m.u[i], dv = m.v[j + 1] - m.v[j], e = 1e-4; let s = 0.5, t = 0.5;
    const f = (a, b) => at(m.u[i] + a * du, m.v[j] + b * dv, i, j);
    for (let n = 0; n < 12; n++) { const a = f(s, t), b = f(s + e, t), c = f(s, t + e), sx = (b[0] - a[0]) / e, sy = (b[1] - a[1]) / e, tx = (c[0] - a[0]) / e, ty = (c[1] - a[1]) / e, d = sx * ty - sy * tx; if (Math.abs(d) < 1e-9) break; const rx = a[0] - x, ry = a[1] - y; s = clamp(s - (rx * ty - ry * tx) / d, 0, 1); t = clamp(t - (sx * ry - sy * rx) / d, 0, 1); }
    const q = f(s, t), gap = Math.hypot((q[0] - x) * k, q[1] - y); if (!best || gap < best.gap) best = { u: m.u[i] + s * du, v: m.v[j] + t * dv, gap };
  }
  return best;
}

// ---------- 線 ----------
// 縦線（dir = 'u'）か横線（'v'）を1本足す。近すぎるか、上限なら null。at は足した線の番号
export function insert(m, dir, x) {
  const a = m[dir]; if (a.length >= LINES || !(x > 0 && x < 1) || a.some((o) => Math.abs(o - x) < NEAR)) return null;
  const at = a.findIndex((o) => o > x), f = surface(m), u = [...m.u], v = [...m.v]; (dir === 'u' ? u : v).splice(at, 0, x);
  const old = (i, n) => i < n ? i : i - 1, p = [];
  for (let j = 0; j < v.length; j++) for (let i = 0; i < u.length; i++) p.push((dir === 'u' ? i : j) === at ? inside(f(u[i], v[j])) : [...m.p[dir === 'u' ? j * m.u.length + old(i, at) : old(j, at) * m.u.length + i]]);
  return { mesh: { u, v, p }, at };
}
// いちばん広い所の真ん中へ足す
export function widen(m, dir, k = 1) {
  const c = m.u.length, a = m[dir], n = a.length, other = dir === 'u' ? m.v.length : c; let best = 0, most = -1;
  for (let i = 0; i < n - 1; i++) { let sum = 0; for (let o = 0; o < other; o++) { const [p, q] = dir === 'u' ? [m.p[o * c + i], m.p[o * c + i + 1]] : [m.p[i * c + o], m.p[(i + 1) * c + o]]; sum += Math.hypot((p[0] - q[0]) * k, p[1] - q[1]); } if (sum > most) { most = sum; best = i; } }
  return insert(m, dir, (a[best] + a[best + 1]) / 2);
}
export function remove(m, dir, at) {
  if (!(at > 0 && at < m[dir].length - 1)) return null; const c = m.u.length, r = copy(m); r[dir].splice(at, 1); r.p = r.p.filter((_, i) => (dir === 'u' ? i % c : Math.floor(i / c)) !== at); return r;
}
// 今の形のまま、線を等間隔に引き直す
export function redivide(m, cols, rows) { const f = surface(m), u = even(cols), v = even(rows); return { u, v, p: v.flatMap((y) => u.map((x) => inside(f(x, y)))) }; }
// 四隅の1つを動かし、中の点も遠近に合わせて付いてこさせる。四隅がつぶれるなら null
export function pull(m, corner, to) {
  const q = quad(m), from = square(q), next = [...q]; next[corner] = to; const h = square(next); if (!from || !h) return null;
  const back = inverse(from), r = { u: [...m.u], v: [...m.v], p: m.p.map(([x, y]) => inside(apply(h, ...apply(back, x, y)))) }; corners(m).forEach((i, n) => { r.p[i] = [...next[n]]; }); return r;
}

// ---------- 描画用 ----------
// 四角を三角形2枚に分けるだけだと、大きく曲げた時に絵が折れるので、マスの中を細かく分ける。points は [x, y, u, v] の並び
export function triangles(m, fine = 96) {
  const f = surface(m), points = [], index = [], cu = m.u.length - 1, cv = m.v.length - 1, nu = Math.max(6, Math.ceil(fine / cu)), nv = Math.max(6, Math.ceil(fine / cv)), w = cu * nu + 1;
  for (let j = 0; j <= cv * nv; j++) for (let i = 0; i < w; i++) { const a = Math.min(cu - 1, Math.floor(i / nu)), b = Math.min(cv - 1, Math.floor(j / nv)), u = mix(m.u[a], m.u[a + 1], i / nu - a), v = mix(m.v[b], m.v[b + 1], j / nv - b); points.push(...f(u, v, a, b), u, v); }
  for (let j = 0; j < cv * nv; j++) for (let i = 0; i < w - 1; i++) { const k = j * w + i; index.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); }
  return { points: new Float32Array(points), index: new Uint32Array(index) };
}
// 網目の線を、曲がりも含めて折れ線で返す（画面に出すため）
export function lines(m, step = 12) {
  const f = surface(m), out = [], run = (dir, n) => { const a = m[dir === 'u' ? 'v' : 'u'], pts = []; for (let i = 0; i < a.length - 1; i++) for (let s = i ? 1 : 0; s <= step; s++) { const x = mix(a[i], a[i + 1], s / step), at = m[dir][n], k = Math.min(n, m[dir].length - 2); pts.push(dir === 'u' ? f(at, x, k, i) : f(x, at, i, k)); } out.push({ dir, n, edge: n === 0 || n === m[dir].length - 1, pts }); };
  for (let i = 0; i < m.u.length; i++) run('u', i); for (let j = 0; j < m.v.length; j++) run('v', j); return out;
}
