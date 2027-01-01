import { encode, decode, rotate, distance } from '../../site/Interactive/works/No.I-0002_LivingOcean/core/marker-code.js';
import { homography, apply, goodQuad } from '../../site/Interactive/works/No.I-0002_LivingOcean/core/geometry.js';
import assert from 'node:assert';
const book = Array.from({ length: 1024 }, (_, d) => encode(d >> 6, d >> 2 & 15, d & 3));
let min = 99;
book.forEach((a, i) => { let r = a; for (let t = 0; t < 4; t++) { book.forEach((b, j) => { if (t || i !== j) min = Math.min(min, distance(r, b)); }); r = rotate(r); } });
assert(min >= 6, `目印どうしの違いが${min}しかない`);
for (let type = 1; type < 8; type++) for (let c = 0; c < 4; c++) { let w = encode(type, 1, c); for (let t = 0; t < 4; t++) { const d = decode(w); assert(d.type === type && d.version === 1 && d.corner === c && d.turn === (4 - t) % 4); w = rotate(w); } }
const q = [[10, 12], [410, 30], [380, 300], [40, 260]], f = [[0, 0], [1, 0], [1, 1], [0, 1]], m = homography(f, q);
f.forEach((p, i) => { const a = apply(m, ...p); assert(Math.hypot(a[0] - q[i][0], a[1] - q[i][1]) < 1e-6); });
assert(goodQuad(q)); assert(!goodQuad([q[1], q[0], q[2], q[3]])); assert(!goodQuad([q[0], q[2], q[1], q[3]]));
console.log(`目印の符号と射影変換：合格（目印どうしの違いは最小${min}か所）`);
