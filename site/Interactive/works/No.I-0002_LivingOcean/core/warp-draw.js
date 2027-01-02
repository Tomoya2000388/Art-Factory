// 網目の線と点を2Dで描く。上映（壁に出す目印）と、操作する画面の両方が使う
import { lines, corners } from './warp.js';
export const TINT = { u: '#7fe3ff', v: '#ffe08a', on: '#ff7a3d' };          // 縦線・横線・選んだ点
// place([x, y]) は画面の上の場所、size は線と点の太さのもと（画素）、picked は選んだ点の番号
export function drawMesh(g, mesh, place, size, picked = new Set()) {
  const trace = (pts) => { g.beginPath(); for (const p of pts) g.lineTo(...place(p)); g.stroke(); }, all = lines(mesh), c = mesh.u.length; g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = 'rgba(0,0,0,.65)'; for (const l of all) { g.lineWidth = size * (l.edge ? 2.6 : 2) * 2; trace(l.pts); }
  for (const l of all) { g.strokeStyle = TINT[l.dir]; g.lineWidth = size * (l.edge ? 2.6 : 1.6); trace(l.pts); }
  // 列や段がまるごと選ばれている時は、線も同じ色にする
  for (const l of all) { const n = mesh[l.dir === 'u' ? 'v' : 'u'].length; if (Array.from({ length: n }, (_, k) => l.dir === 'u' ? k * c + l.n : l.n * c + k).every((i) => picked.has(i))) { g.strokeStyle = TINT.on; g.lineWidth = size * 3.2; trace(l.pts); } }
  const big = new Set(corners(mesh)); mesh.p.forEach((p, i) => { const on = picked.has(i), r = size * (big.has(i) ? 9 : 6.5) * (on ? 1.15 : 1); g.beginPath(); g.arc(...place(p), r, 0, 7); g.fillStyle = on ? TINT.on : '#111'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = size * 2.2; g.stroke(); });
}
