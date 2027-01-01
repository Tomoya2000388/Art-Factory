// 建物の黒い所を壁・床として扱う：台のある壁、柱、段差、窓の多い壁などで、生き物が黒い所に入らず、全員が退場できること
import { serve, launch, check, finish, base, out } from './harness.mjs'; import fs from 'node:fs';
const srv = await serve(), b = await launch(), SHAPES = ['舞台', '柱', '段差', '窓', '戸口', '体育館'];
await Promise.all(SHAPES.map(async (name) => {
  const p = await b.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.stack)); await p.goto(srv.url + '/blank');
  const r = await p.evaluate(async ({ root, name }) => {
    const { readBuilding } = await import(root + 'core/building.js'), { Stage } = await import(root + 'show/stage.js'), theme = await import(root + 'themes/ocean/theme.js');
    const c0 = new OffscreenCanvas(1920, 1080), g = c0.getContext('2d'), rect = (k, ...a) => { g.fillStyle = k; g.fillRect(...a); }; rect('#000', 0, 0, 1920, 1080); const W = '#fff', K = '#000';
    if (name !== '体育館') rect(W, 20, 15, 1832, 1030);
    if (name === '舞台') { rect(K, 1836, 0, 20, 165); rect(K, 650, 808, 578, 84); rect(K, 676, 890, 516, 160); }
    if (name === '柱') rect(K, 900, 300, 130, 760);
    if (name === '段差') { rect(K, 0, 800, 620, 260); rect(K, 0, 0, 400, 200); rect(K, 1500, 640, 400, 420); }
    if (name === '窓') for (let y = 0; y < 3; y++) for (let x = 0; x < 7; x++) rect(K, 130 + x * 245, 130 + y * 290, 110, 150);
    if (name === '戸口') for (let x = 0; x < 5; x++) rect(K, 120 + x * 360, 740, 170, 320);
    if (name === '体育館') { g.fillStyle = W; g.beginPath(); for (const q of [[56, 144], [512, 54], [902, 32], [1038, 32], [1424, 56], [1876, 144], [1876, 930], [56, 930]]) g.lineTo(...q); g.fill(); }
    const q = await readBuilding(await c0.convertToBlob()), c = new OffscreenCanvas(1280, 720), s = new Stage(c, theme); s.configure({ quality: 'light', auto: false, cap: 16 }); s.resize(1280, 720); s.renderer.setBackground('reef'); s.setBuilding(q); s.onFail = () => {};
    const types = Object.keys(theme.BODY), w = q.walls, EX = { fish: [0.42, 0.29], shark: [0.475, 0.295], jellyfish: [0.277, 0.293], squid: [0.465, 0.225], turtle: [0.462, 0.312], ray: [0.45, 0.298], anemone: [0.362, 0.305] };
    let bad = 0, deep = 0, total = 0, seats = 0, seatBad = 0, stuck = 0, turns = 0, longest = 0, gone = 0, seq = 0, shot = null; let wait = 0; const front = new Map(), leaving = new Map(), still = new Map(), why = {};
    for (let i = 0; i < 9000; i++) {
      if (i % 90 === 0) { seq++; s.director.queue.push({ id: 'sample-' + seq, seq, type: types[seq % 7], seed: seq, sample: true }); }
      s.fast = true; const draw = i % 30 === 0; if (!draw) { const old = s.renderer.render; s.renderer.render = () => {}; s.frame(1 / 30); s.renderer.render = old; } else { s.frame(1 / 30); await new Promise((f) => setTimeout(f)); }
      for (const a of s.director.live.values()) {
        if (a.state === 'leaving') { const n = (leaving.get(a.id) || 0) + 1 / 30; leaving.set(a.id, n); longest = Math.max(longest, n); continue; }
        if (a.state === 'settled' && i % 30 === 0) { seats++; const e = a.size, x0 = a.x - 0.34 * e, x1 = a.x + 0.34 * e; let hid = 0; for (let k = 0; k <= 8; k++) for (let j = 0; j <= 4; j++) { const X = Math.floor((x0 + (x1 - x0) * k / 8) / w.aspect * w.w), Y = Math.floor((a.y - 0.2 * e + 0.46 * e * j / 4) * w.h); if (w.black[Y * w.w + X]) hid++; } seatBad = Math.max(seatBad, hid / 45); }
        if (a.type !== 'anemone') { const f = front.get(a.id) || front.set(a.id, [i, 0, 0]).get(a.id); f[2]++; if (a.depth < 0.2) { f[1]++; f[0] = i; } wait = Math.max(wait, (i - f[0]) / 30); }
        if (a.state !== 'swim' || a.clock < 2) continue; total++; const [l, h] = EX[a.type].map((v) => v * a.size), m = Math.max(0.35, Math.abs(Math.cos(a.yaw))), r = Math.min(l * m, h), d = Math.min(w.at(w.full, a.x - l * m + r, a.y), w.at(w.full, a.x, a.y), w.at(w.full, a.x + l * m - r, a.y)) - r; if (d < -0.03) { bad++; why[a.type] = (why[a.type] || 0) + 1; } if (w.at(w.full, a.x, a.y) < 0) deep++;
        const g = still.get(a.id) || still.set(a.id, [a.x, a.x, a.y, a.y, 0]).get(a.id); g[0] = Math.min(g[0], a.x); g[1] = Math.max(g[1], a.x); g[2] = Math.min(g[2], a.y); g[3] = Math.max(g[3], a.y); if (++g[4] >= 300) { if (a.type !== 'jellyfish') { turns++; if (Math.hypot(g[1] - g[0], g[3] - g[2]) < 0.15) stuck++; } still.delete(a.id); }   // 10秒間に動いた範囲で見る
      }
      if (i === 3000) { const o = new OffscreenCanvas(1280, 720); s.frame(1 / 30); o.getContext('2d').drawImage(c, 0, 0); const u = new Uint8Array(await (await o.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer()); let t = ''; for (let k = 0; k < u.length; k += 8192) t += String.fromCharCode(...u.subarray(k, k + 8192)); shot = btoa(t); }
    }
    const share = [...front.values()].filter((f) => f[2] > 3000).map((f) => f[1] / f[2]);
    return { turns, wait, least: Math.min(...share), most: Math.max(...share), bad: bad / total, deep: deep / total, seats, seatBad, stuck, longest, entered: s.entered, waiting: s.director.queue.length, seq, why, shot, kinds: q.walls.seats(theme.half('anemone', s.renderer.aspect))?.list.length };
  }, { root: base, name });
  fs.writeFileSync(`${out}/wall-${name}.jpg`, Buffer.from(r.shot, 'base64')); delete r.shot; const more = JSON.stringify(r, (k, v) => typeof v === 'number' ? +v.toFixed(4) : v);
  check(`${name}：泳ぐ生き物が黒い所に入らない`, r.bad < 0.02 && r.deep < 0.001, more); check(`${name}：イソギンチャクが黒い所に隠れない`, r.seats > 0 && r.seatBad <= (['窓', '戸口'].includes(name) ? 0.3 : 0), `隠れる割合 ${r.seatBad.toFixed(2)}`); check(`${name}：止まらず、全員が順に入れ替わる`, r.stuck <= 1 && r.turns > 100 && r.longest < 35 && r.entered >= 30, `登場 ${r.entered}・10秒ほとんど動かなかった回数 ${r.stuck}／${r.turns}・最長の退場 ${r.longest.toFixed(0)}秒`); check(`${name}：どの生き物も順番に手前へ来る`, r.wait < 70 && r.least > 0.1 && r.most < 0.45, `待つ時間は最長 ${r.wait.toFixed(0)}秒・手前にいる割合 ${(r.least * 100).toFixed(0)}〜${(r.most * 100).toFixed(0)}％`); check(`${name}：エラーがない`, !errors.length, errors[0] || ''); await p.close();
}));
await b.close(); srv.close(); finish();
