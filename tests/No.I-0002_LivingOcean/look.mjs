// 見た目の確認用：node look.mjs reef 1920x1080 20 → 20秒後の画面を画像にする
import { serve, launch, base, out } from './harness.mjs';
const [bg = 'reef', size = '1920x1080', secs = '20', n = '14', only = ''] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const srv = await serve(), b = await launch(), p = await b.newPage({ viewport: { width: w, height: h } });
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text()));
await p.goto(srv.url + '/blank');
const ms = await p.evaluate(async ([root, bg, w, h, secs, n, only]) => {
  document.body.style.margin = 0; const c = document.body.appendChild(document.createElement('canvas')); c.style.cssText = 'display:block;width:100vw;height:100vh';
  const { Stage } = await import(root + 'show/stage.js'), theme = await import(root + 'themes/ocean/theme.js'), s = new Stage(c, theme);
  s.configure({ quality: 'high', auto: false, cap: 60 }); s.resize(w, h); s.renderer.setBackground(bg); s.samples(true, Array.from({ length: n }, (_, i) => only ? { type: only, seed: i + 1 } : { ...theme.sampleList[i % 14], seed: i + 1 }));
  const t0 = performance.now(); let k = 0; for (let t = 0; t < secs; t += 1 / 30) { s.frame(1 / 30); if (++k % 30 === 0) await new Promise((r) => setTimeout(r)); }
  const px = new Uint8Array(4); s.renderer.gl.readPixels(0, 0, 1, 1, 6408, 5121, px); window.stage = s; s.frame(1 / 30); return [(performance.now() - t0) / k, s.director.counts(), s.renderer.size, s.renderer.gpu];
}, [base, bg, w, h, +secs, +n, only]);
console.log(bg, size, JSON.stringify(ms));
await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => { stage.frame(1 / 60); r(); }))); await p.screenshot({ path: `${out}/look_${bg}_${size}${only}.jpg`, quality: 88, type: 'jpeg' });
await b.close(); srv.close();
