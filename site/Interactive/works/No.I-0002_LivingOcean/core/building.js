import { Walls } from './walls.js';
// 建物の形の画像を読む。映す壁・映さない所（黒）・天井の高さを調べる。
// 白い壁に黒い余白の画像が基本。壁が透明な画像や、細い線で窓や柱を描いた画像も使える（細い線は無視する）。
const N = 256;                                   // 天井の高さを調べる列の数
function spread(a, w, h, r, max) {                // 四角い範囲の最大・最小（縦横に分けて計算する）
  const pass = (src, n, m, step, jump) => { const out = new Uint8Array(src.length); for (let j = 0; j < m; j++) { let count = 0; const o = j * jump, hit = (i) => i >= 0 && i < n ? src[o + i * step] : max ? 0 : 1; for (let i = -r; i <= r; i++) count += hit(i); for (let i = 0; i < n; i++) { out[o + i * step] = max ? (count > 0 ? 1 : 0) : (count === 2 * r + 1 ? 1 : 0); count += hit(i + r + 1) - hit(i - r); } } return out; };
  return pass(pass(a, w, h, 1, w), h, w, w, 1);
}
export async function readBuilding(blob, { invert = false } = {}) {
  const url = URL.createObjectURL(blob), img = new Image(); img.src = url; try { await img.decode(); } catch { throw Object.assign(new Error('image'), { code: 'building-image' }); } finally { URL.revokeObjectURL(url); }
  const iw = img.naturalWidth || 1920, ih = img.naturalHeight || 1080, k = Math.min(1, 3840 / Math.max(iw, ih)), W = Math.max(8, Math.round(iw * k)), H = Math.max(8, Math.round(ih * k));
  const c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H); const im = g.getImageData(0, 0, W, H), d = im.data, lum = new Uint8Array(W * H);
  // 黒い所があれば、透明な所は壁。黒い所がなければ、透明な所は建物の外
  let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128 && d[i] + d[i + 1] + d[i + 2] < 240) dark++;
  const clear = dark > W * H * 0.005 ? 255 : 0;
  for (let i = 0, j = 0; i < d.length; i += 4, j++) { const a = d[i + 3] / 255, l = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) * a + clear * (1 - a); lum[j] = invert ? 255 - l : l; }
  // 小さくして、細い線をうめ、小さなごみを消す
  const s = Math.min(1, 960 / Math.max(W, H)), w = Math.max(4, Math.round(W * s)), h = Math.max(4, Math.round(H * s)); let a = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = lum[Math.min(H - 1, Math.floor((y + 0.5) / s)) * W + Math.min(W - 1, Math.floor((x + 0.5) / s))] > 127 ? 1 : 0;
  a = spread(spread(a, w, h, 2, true), w, h, 2, false);
  const label = new Int32Array(w * h), sizes = [0]; for (let i = 0; i < a.length; i++) { if (!a[i] || label[i]) continue; const id = sizes.length, stack = [i]; let n = 0; label[i] = id; while (stack.length) { const q = stack.pop(), x = q % w; n++; for (const t of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (t >= 0 && t < a.length && a[t] && !label[t]) { label[t] = id; stack.push(t); } } sizes.push(n); }
  let area = 0; for (let i = 0; i < a.length; i++) { a[i] = a[i] && sizes[label[i]] > w * h * 0.002 ? 1 : 0; area += a[i]; }
  if (area < w * h * 0.03) throw Object.assign(new Error('no wall'), { code: 'building-none' });
  if (area > w * h * 0.995) throw Object.assign(new Error('no outside'), { code: 'building-full' });
  let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  // 壁のいちばん上を、列ごとに調べる（0＝建物の最も高い所、1＝床）
  const top = new Float32Array(N), low = new Float32Array(N); for (let i = 0; i < N; i++) { const x = Math.min(x1 - 1, x0 + Math.floor((i + 0.5) / N * (x1 - x0))); let y = y0; while (y < y1 && !a[y * w + x]) y++; top[i] = (y - y0) / (y1 - y0); }
  const r = Math.round(N * 0.03); for (let i = 0; i < N; i++) for (let j = Math.max(0, i - r); j <= Math.min(N - 1, i + r); j++) if (top[j] < 0.7) low[i] = Math.max(low[i], top[j]);
  const walls = new Walls((u, v) => a[Math.min(y1 - 1, y0 + Math.floor(v * (y1 - y0))) * w + Math.min(x1 - 1, x0 + Math.floor(u * (x1 - x0)))], (x1 - x0) / (y1 - y0));
  // 出力に重ねる絵。縁は元の画像のなめらかさを残し、線をうめた所だけ白くする
  const core = spread(a, w, h, 1, false), near = spread(a, w, h, 2, true);
  for (let y = 0, j = 0; y < H; y++) { const v = Math.min(h - 1, Math.floor(y * s)) * w; for (let x = 0; x < W; x++, j++) { const q = v + Math.min(w - 1, Math.floor(x * s)), l = core[q] ? 255 : near[q] ? lum[j] : 0; d[j * 4] = d[j * 4 + 1] = d[j * 4 + 2] = l; d[j * 4 + 3] = 255; } }
  g.putImageData(im, 0, 0); return { mask: c, aspect: W / H, box: [x0 / w, y0 / h, (x1 - x0) / w, (y1 - y0) / h], top, low, walls };
}
// 出力の中で、画像全体と建物が入る場所（画素）。画像は縦横比を保って、はみ出さないように置く
export function placeBuilding(b, w, h) { const k = Math.min(w / b.aspect, h), iw = k * b.aspect, x = (w - iw) / 2, y = (h - k) / 2; return { image: [x, y, iw, k], box: [x + b.box[0] * iw, y + b.box[1] * k, b.box[2] * iw, b.box[3] * k] }; }
