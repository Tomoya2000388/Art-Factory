// 動きの確認用：時間をおいた9コマを1枚に並べる。node strip.mjs fish 3 0.4 → 3秒後から0.4秒おき
import { serve, launch, base, out } from './harness.mjs';
const [only = 'fish', start = '3', gap = '0.4', n = '2', bg = 'open'] = process.argv.slice(2);
const srv = await serve(), b = await launch(), p = await b.newPage({ viewport: { width: 1680, height: 945 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(srv.url + '/blank');
await p.evaluate(async ([root, only, start, gap, n, bg]) => {
  const c = new OffscreenCanvas(560, 315); c.addEventListener ??= () => {}; const big = document.body.appendChild(document.createElement('canvas')); document.body.style.margin = 0; big.width = 1680; big.height = 945; const g = big.getContext('2d');
  const { Stage } = await import(root + 'show/stage.js'), theme = await import(root + 'themes/ocean/theme.js'), s = new Stage(c, theme);
  s.configure({ quality: 'high', auto: false }); s.resize(560, 315); s.renderer.setBackground(bg); s.samples(true, Array.from({ length: n }, (_, i) => ({ type: only, seed: i + 3 })));
  const go = async (t) => { for (let k = 0; k < t * 30; k++) { s.frame(1 / 30); if (k % 15 === 0) await new Promise((r) => setTimeout(r)); } }; await new Promise((r) => setTimeout(r, 50)); await go(start);
  for (let i = 0; i < 9; i++) { s.frame(1 / 30); g.drawImage(c, i % 3 * 560, (i / 3 | 0) * 315); await go(gap); }
}, [base, only, +start, +gap, +n, bg]);
await p.screenshot({ path: `${out}/strip_${only}.jpg`, type: 'jpeg', quality: 85 }); await b.close(); srv.close();
