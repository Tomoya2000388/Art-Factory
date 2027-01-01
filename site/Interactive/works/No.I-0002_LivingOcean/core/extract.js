// 台紙の位置合わせと切り抜き。写真の画素は端末の外へ出さない。
import { homography, apply, goodQuad } from './geometry.js';
import { toGray, findMarkers, group } from './detect.js';

// theme は台紙の定義（template / typeOf / markOrigin / MARK）を持つ
export function locate(image, theme) {
  const { data, width: w, height: h } = image, gray = toGray(data, w, h);
  const all = findMarkers(gray, w, h), best = group(all), problems = [];
  if (!best) return { type: null, version: null, corners: null, matrix: null, found: 0, problems: ['no-marker'] };
  const type = theme.typeOf(best.type), t = type && theme.template(type, best.version);
  if (!type) problems.push('unknown-type'); else if (!t) problems.push('unknown-version');
  if (new Set(all.map((m) => `${m.type}/${m.version}`)).size > 1) problems.push('mixed');
  if (best.repeat) problems.push('two-sheets');
  const size = theme.MARK.size, from = [], to = [];
  for (const [i, m] of best.corners) {
    const [x, y] = theme.markOrigin(i);
    from.push([x, y], [x + size, y], [x + size, y + size], [x, y + size]); to.push(...m.quad);
  }
  const matrix = homography(from, to);
  const corners = matrix && theme.markCorners().map((p) => apply(matrix, ...p));
  if (best.corners.size < 4) problems.push('missing-corner');
  if (!goodQuad(corners)) problems.push('bad-corners');
  let bend = 0;
  if (matrix) {
    const px = Math.hypot(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1]) / (theme.PAGE.w - 2 * theme.MARK.inset);
    bend = Math.sqrt(from.reduce((s, p, i) => { const q = apply(matrix, ...p); return s + (q[0] - to[i][0]) ** 2 + (q[1] - to[i][1]) ** 2; }, 0) / from.length) / px;
    if (bend > 1.2) problems.push('bent');
  }
  return { type: t ? type : null, version: t ? best.version : null, code: best.type, readVersion: best.version, corners, matrix, found: best.corners.size, bend, problems };
}
export const fromCorners = (corners, theme) => goodQuad(corners) ? homography(theme.markCorners(), corners) : null;

// 目印のまわりの白い余白から、その場所の「紙の白」を測る
function paperWhite(image, matrix, theme) {
  const { data, width: w, height: h } = image, s = theme.MARK.size;
  return [0, 1, 2, 3].map((i) => {
    const [x, y] = theme.markOrigin(i), list = [];
    for (let t = 0; t <= 1; t += 0.05) for (const p of [[x + s * t, y - 1], [x + s * t, y + s + 1], [x - 1, y + s * t], [x + s + 1, y + s * t]]) {
      const [u, v] = apply(matrix, ...p), a = Math.round(u), b = Math.round(v);
      if (a < 0 || b < 0 || a >= w || b >= h) continue;
      const k = (b * w + a) * 4; list.push([data[k], data[k + 1], data[k + 2]]);
    }
    if (list.length < 20) return null;
    list.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
    const mid = list.slice(list.length * 0.5 | 0, list.length * 0.85 | 0), c = [0, 1, 2].map((k) => mid.reduce((q, p) => q + p[k], 0) / mid.length);
    return Math.min(...c) < 40 ? null : c;
  });
}
export const TONE = { light: 1, bright: 0, contrast: 0, warm: 0 };   // 照明ムラの補正、明るさ、くっきり、色味

// 正しい向きに直した絵（透明なし）を作る。area はページのmm
export function straighten(image, matrix, theme, area, width, tone = TONE) {
  const W = width, H = Math.round(width * area.h / area.w), out = new Uint8ClampedArray(W * H * 4);
  const { data, width: w, height: h } = image, mm = area.w / W;
  const whites = paperWhite(image, matrix, theme), known = whites.filter(Boolean);
  const mean = known.length ? [0, 1, 2].map((k) => known.reduce((s, c) => s + c[k], 0) / known.length) : [250, 250, 250];
  const at = whites.map((c) => c || mean), x0 = theme.MARK.inset, pw = theme.PAGE.w - 2 * x0, ph = theme.PAGE.h - 2 * x0;
  const a = apply(matrix, area.x + area.w / 2, area.y + area.h / 2), b = apply(matrix, area.x + area.w / 2 + mm, area.y + area.h / 2);
  const n = Math.max(1, Math.min(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))));   // 縮む時は平均をとる
  const con = 1 + tone.contrast, add = tone.bright * 70, warm = tone.warm * 0.16, gain = [0, 0, 0];
  const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = matrix;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, bl = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const px = area.x + (x + (i + 0.5) / n) * mm, py = area.y + (y + (j + 0.5) / n) * mm, z = m6 * px + m7 * py + m8;
      let u = (m0 * px + m1 * py + m2) / z - 0.5, v = (m3 * px + m4 * py + m5) / z - 0.5;
      u = u < 0 ? 0 : u > w - 1.001 ? w - 1.001 : u; v = v < 0 ? 0 : v > h - 1.001 ? h - 1.001 : v;
      const ui = u | 0, vi = v | 0, fu = u - ui, fv = v - vi, k = (vi * w + ui) * 4, d = k + w * 4;
      const A = (1 - fu) * (1 - fv), B = fu * (1 - fv), C = (1 - fu) * fv, D = fu * fv;
      r += data[k] * A + data[k + 4] * B + data[d] * C + data[d + 4] * D;
      g += data[k + 1] * A + data[k + 5] * B + data[d + 1] * C + data[d + 5] * D;
      bl += data[k + 2] * A + data[k + 6] * B + data[d + 2] * C + data[d + 6] * D;
    }
    const fx = (area.x + x * mm - x0) / pw, fy = (area.y + y * mm - x0) / ph;
    for (let c = 0; c < 3; c++) {
      const white = (at[0][c] * (1 - fx) + at[1][c] * fx) * (1 - fy) + (at[3][c] * (1 - fx) + at[2][c] * fx) * fy;
      gain[c] = 1 + (Math.min(2.6, Math.max(1, 252 / white)) - 1) * tone.light;
    }
    const q = (y * W + x) * 4, N = n * n;
    out[q] = (r / N * gain[0] * (1 + warm) - 128) * con + 128 + add;
    out[q + 1] = (g / N * gain[1] - 128) * con + 128 + add;
    out[q + 2] = (bl / N * gain[2] * (1 - warm) - 128) * con + 128 + add;
    out[q + 3] = 255;
  }
  return { data: out, width: W, height: H };
}
// 輪郭の内側だけを残す形。線の外側のふちまで含め、端は半透明でなめらかにする
export function maskCanvas(t, width, make = (w, h) => new OffscreenCanvas(w, h)) {
  const k = width / t.art.w, c = make(width, Math.round(width * t.art.h / t.art.w)), g = c.getContext('2d');
  g.scale(k, k); g.fillStyle = g.strokeStyle = '#000'; g.lineJoin = 'round'; g.lineWidth = t.line * 0.8;
  const p = new Path2D(t.outline); g.fill(p); g.stroke(p);
  return c;
}
export function cutout(image, matrix, t, theme, width, tone) {
  const flat = straighten(image, matrix, theme, t.art, width, tone), c = new OffscreenCanvas(flat.width, flat.height), g = c.getContext('2d');
  g.putImageData(new ImageData(flat.data, flat.width, flat.height), 0, 0);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(maskCanvas(t, width), 0, 0);
  return c;
}
