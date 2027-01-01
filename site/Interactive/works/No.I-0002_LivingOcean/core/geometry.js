// 射影変換（紙の座標mm → 写真の座標px）
function solve(a, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
    if (Math.abs(a[p][i]) < 1e-12) return null;
    [a[i], a[p]] = [a[p], a[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let r = i + 1; r < n; r++) {
      const f = a[r][i] / a[i][i];
      for (let c = i; c < n; c++) a[r][c] -= f * a[i][c];
      b[r] -= f * b[i];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let c = i + 1; c < n; c++) b[i] -= a[i][c] * b[c];
    b[i] /= a[i][i];
  }
  return b;
}
export const multiply = (a, b) => {
  const o = new Array(9).fill(0);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) o[r * 3 + c] += a[r * 3 + k] * b[k * 3 + c];
  return o;
};
const norm = (pts) => {
  const n = pts.length, cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const d = pts.reduce((s, p) => s + Math.hypot(p[0] - cx, p[1] - cy), 0) / n || 1;
  return { k: Math.SQRT2 / d, cx, cy };
};
// 4組以上の対応点から、最小二乗で変換を求める。求められない時は null
export function homography(from, to) {
  if (from.length < 4) return null;
  const a = norm(from), b = norm(to), M = Array.from({ length: 8 }, () => new Array(8).fill(0)), v = new Array(8).fill(0);
  from.forEach((p, i) => {
    const x = (p[0] - a.cx) * a.k, y = (p[1] - a.cy) * a.k, u = (to[i][0] - b.cx) * b.k, w = (to[i][1] - b.cy) * b.k;
    for (const [row, rhs] of [[[x, y, 1, 0, 0, 0, -u * x, -u * y], u], [[0, 0, 0, x, y, 1, -w * x, -w * y], w]]) {
      for (let r = 0; r < 8; r++) { v[r] += row[r] * rhs; for (let c = 0; c < 8; c++) M[r][c] += row[r] * row[c]; }
    }
  });
  const h = solve(M, v);
  if (!h || h.some((x) => !Number.isFinite(x))) return null;
  const back = [1 / b.k, 0, b.cx, 0, 1 / b.k, b.cy, 0, 0, 1], fore = [a.k, 0, -a.k * a.cx, 0, a.k, -a.k * a.cy, 0, 0, 1];
  const m = multiply(multiply(back, [...h, 1]), fore);
  return Math.abs(m[8]) < 1e-12 ? null : m.map((x) => x / m[8]);
}
export const apply = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };

// 四隅が「左上→右上→右下→左下」の順に、交差せず裏返しもなく並んでいるか
export function goodQuad(q) {
  if (!q || q.length !== 4 || q.some((p) => !p || !p.every(Number.isFinite))) return false;
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4];
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) return false;
    area += a[0] * b[1] - b[0] * a[1];
  }
  return area / 2 > 400;
}
