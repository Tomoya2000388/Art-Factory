// 描画を使わない試験：登場の順番、海底の予約、画質の調整、命令の重複、ZIP
import assert from 'node:assert';
const R = '../../site/Interactive/works/No.I-0002_LivingOcean/core/';
const { Director, Floor, FLOOR_GAP } = await import(R + 'director.js'), { Governor, settings, DEEPEST } = await import(R + 'quality.js'), { Inbox } = await import(R + 'bus.js'), { zip, unzip, safeName } = await import(R + 'zip.js');
const T = ['fish', 'shark', 'anemone', 'jellyfish', 'squid', 'turtle', 'ray'], settles = (t) => t === 'anemone';
for (const aspect of [16 / 9, 4 / 3, 21 / 9, 32 / 9, 9 / 16]) for (const cap of [1, 6, 20, 60]) {
  const half = () => 0.25 * Math.min(1, aspect / 1.25) * 0.38, d = new Director({ aspect, settles, half }); d.cap = cap; const seen = []; d.onEnter = (a) => seen.push(a.seq);
  d.setQueue(Array.from({ length: 150 }, (_, i) => ({ id: 'w' + i, type: T[i % 7], seq: i + 1 }))); const leaving = new Map(); let most = 0;
  for (let t = 0; t < 4000 && seen.length < 150; t += 0.25) {
    d.tick(t); for (const a of d.live.values()) { if (a.state === 'falling' && t - a.at > 3) a.state = a.spot ? 'settled' : 'swim'; if (a.state === 'leaving') { if (!leaving.has(a.id)) leaving.set(a.id, t); else if (t - leaving.get(a.id) > 5) { d.remove(a.id); leaving.delete(a.id); } } }
    most = Math.max(most, d.live.size); const s = [...d.floor.spots.values()].sort((a, b) => a.x - b.x); for (let i = 1; i < s.length; i++) assert(s[i].x - s[i - 1].x >= s[i].half + s[i - 1].half + FLOOR_GAP * Math.min(1, aspect) - 1e-6, '海底で重なった'); for (const q of s) assert(q.x - q.half >= 0 && q.x + q.half <= aspect);
  }
  assert.equal(seen.length, 150, `${aspect} ${cap}: ${seen.length}点しか登場していない`); assert.deepEqual(seen, [...seen].sort((a, b) => a - b), '登録順でない'); assert(most <= cap, `上限${cap}を超えて${most}`);
  // 同じ作品は2回並ばず、登場済みの番号は戻らない
  d.setQueue([{ id: 'x', type: 'fish', seq: 151 }, { id: 'x', type: 'fish', seq: 152 }, { id: 'w3', type: 'fish', seq: 4 }]); assert.equal(d.queue.length, 1);
}
{ const d = new Director({ aspect: 1.78, settles, half: () => 0.1 }); d.cap = 3; d.setQueue([1, 2, 3, 4].map((n) => ({ id: 'a' + n, type: 'fish', seq: n }))); for (let t = 0; t < 10; t++) d.tick(t * 2); assert.equal(d.live.get('a1').state, 'leaving'); assert.equal(d.counts().leaving, 1); d.remove('a1'); d.tick(50); assert(d.live.has('a4')); d.hold = true; d.setQueue([{ id: 'b', type: 'fish', seq: 9 }]); d.remove('a2'); d.tick(99); assert(!d.live.has('b'), '黒画面の間に登場した'); }
{ const f = new Floor(3.5); let n = 0; while (f.reserve('s' + n, 0.1)) n++; const out = f.resize(1.33, (_, h) => h, (id) => +id.slice(1)); assert(out.length > 0 && out.includes('s0')); assert.equal(f.spots.size + out.length, n); const s = [...f.spots.values()].sort((a, b) => a.x - b.x); for (let i = 1; i < s.length; i++) assert(s[i].x - s[i - 1].x >= 0.22 - 1e-6); }
{ const g = new Governor(), run = (fps, secs) => { for (let i = 0; i < fps * secs; i++) g.frame(1 / fps); }; run(25, 4); assert.equal(g.level, 0); run(25, 2.5); assert.equal(g.level, 1); run(30, 20); assert.equal(g.level, 1); run(30, 13); assert.equal(g.level, 0); run(10, 200); assert.equal(g.level, DEEPEST); run(28, 100); assert.equal(g.level, DEEPEST);
  const s = Array.from({ length: DEEPEST + 1 }, (_, i) => settings('standard', i)); assert(s[1].particles < s[0].particles && s[1].effects === s[0].effects); assert(s[2].effects < s[1].effects && s[2].mesh === s[1].mesh); assert(s[3].mesh < s[2].mesh && s[3].height === s[2].height); assert(s[4].height < s[3].height && s[4].cap === s[3].cap); assert(s[7].cap < s[6].cap); }
{ const b = new Inbox(); b.projectId = 'p'; b.revision = 5; const m = (c, r, p = 'p') => b.judge({ projectId: p, commandId: c, revision: r }); assert.equal(m('a', 6), 'apply'); assert.equal(m('a', 6), 'again'); assert.equal(m('b', 9), 'reload'); assert.equal(m('c', 7), 'old'); assert.equal(m('d', 10, 'q'), 'other'); }
{ const z = await zip([{ name: 'manifest.json', blob: new Blob(['{"a":1}']) }, { name: 'assets/日本語.bin', blob: new Blob([new Uint8Array(300000).map((_, i) => i * 7)]) }]), f = await unzip(z); assert.equal(await f.get('manifest.json').text(), '{"a":1}'); assert.equal(f.get('assets/日本語.bin').size, 300000);
  const bytes = new Uint8Array(await z.arrayBuffer()), fails = async (b, what) => assert.rejects(() => unzip(new Blob([b])), undefined, what); const flip = bytes.slice(); flip[200000] ^= 255; await fails(flip, '壊れた中身'); await fails(bytes.slice(0, 150000), '途中で切れたZIP'); await fails(new Uint8Array(10), '小さすぎる'); await fails(new Uint8Array(await (await zip([{ name: '../evil', blob: new Blob(['x']) }])).arrayBuffer()), '外へ出るパス'); for (const n of ['../a', '/a', 'a/../b', 'a\\b', 'C:/a', 'a//b']) assert(!safeName(n), n); }
console.log('登場の順番・海底の予約・画質の調整・重複の防止・ZIP：合格');
