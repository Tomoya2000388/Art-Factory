// 台紙の四隅に置く目印の符号。6×6の泡（白＝1）で「生き物の種類4bit・台紙の版4bit・どの角か2bit」を表す。
// 36bitのうち残りは誤り検出用。向きを変えた形も含めて、どの2つの目印も6か所以上違うように選んである
// （tests/No.I-0002_LivingOcean/marker.test.mjs で確認する）。印刷した台紙が読めなくなるので、数字は変えない。
const GEN = [[254951, 204334], [200851, 6027], [94335, 52860], [97687, 94388], [46215, 106887], [192927, 177101], [132052, 115202], [84732, 2195], [35576, 113087], [254460, 153602]];
const MASK = [196254, 189640];
const N = 6;
export const CELLS = N + 2;        // 黒い縁を含めた1辺のマス数

export const bit = (w, i) => w[i / 18 | 0] >> (i % 18) & 1;
export function fromBits(list) {
  const w = [0, 0];
  list.forEach((v, i) => { if (v) w[i / 18 | 0] |= 1 << (i % 18); });
  return w;
}
export function encode(type, version, corner) {
  const data = (type & 15) << 6 | (version & 15) << 2 | (corner & 3);
  const w = [...MASK];
  for (let i = 0; i < 10; i++) if (data >> i & 1) { w[0] ^= GEN[i][0]; w[1] ^= GEN[i][1]; }
  return w;
}
// 時計回りに90度回した並び
export function rotate(w) {
  const list = new Array(N * N).fill(0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) list[x * N + (N - 1 - y)] = bit(w, y * N + x);
  return fromBits(list);
}
const count = (n) => { let c = 0; while (n) { n &= n - 1; c++; } return c; };
export const distance = (a, b) => count(a[0] ^ b[0]) + count(a[1] ^ b[1]);

let book = null;
// 読み取った並びから、いちばん近い目印を探す。2か所までの読み違いは許す。
// turn は、写真の中の目印を時計回りに何回（90度ずつ）回すと正しい向きになるか
export function decode(word) {
  book ||= Array.from({ length: 1024 }, (_, d) => encode(d >> 6, d >> 2 & 15, d & 3));
  let best = null, w = word;
  for (let turn = 0; turn < 4; turn++) {
    for (let d = 0; d < 1024; d++) {
      const miss = distance(book[d], w);
      if (miss <= 2 && (!best || miss < best.miss)) best = { type: d >> 6, version: d >> 2 & 15, corner: d & 3, turn, miss };
    }
    w = rotate(w);
  }
  return best;
}
