// 点の並びから、なめらかな輪郭（SVGのパス）を作る。角にしたい点は [x, y, 1] と書く。
const r = (v) => Math.round(v * 100) / 100;
export function smooth(points, closed = true, tension = 0.5) {
  const n = points.length, at = (i) => points[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${r(points[0][0])} ${r(points[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
    // 点の間隔がばらついても膨らみすぎないように、隣までの距離で引っぱる強さを決める
    const len = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const pull = (p, q, o) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l * len * tension * 0.68, (q[1] - p[1]) / l * len * tension * 0.68, o]; };
    const t1 = b[2] ? [0, 0] : pull(a, c), t2 = c[2] ? [0, 0] : pull(b, e);
    d += `C${r(b[0] + t1[0])} ${r(b[1] + t1[1])} ${r(c[0] - t2[0])} ${r(c[1] - t2[1])} ${r(c[0])} ${r(c[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
// 上半分（または左半分）の点から、対称な形を作る。軸の上にある最初と最後の点は重ねない
export function mirrorY(points, axis) {
  const on = (p) => Math.abs(p[1] - axis) < 0.01;
  return [...points, ...points.slice().reverse().filter((p) => !on(p)).map(([x, y, c]) => [x, 2 * axis - y, c])];
}
export function mirrorX(points, axis) {
  const on = (p) => Math.abs(p[0] - axis) < 0.01;
  return [...points, ...points.slice().reverse().filter((p) => !on(p)).map(([x, y, c]) => [2 * axis - x, y, c])];
}
