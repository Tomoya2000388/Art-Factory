// 取り込みの試験：実際の台紙PDFに色を塗り、斜めの写真・スキャン・複数ページPDFにして読ませる
import { serve, launch, check, finish, base, out } from './harness.mjs';
import fs from 'node:fs';
const srv = await serve(), browser = await launch(), page = await browser.newPage();
page.on('pageerror', (e) => console.log('ERR', e.message));
await page.goto(srv.url + '/blank');
const results = await page.evaluate(async (root) => {
  const T = await import(root + 'themes/ocean/templates.js'), S = await import(root + 'themes/ocean/samples.js'), G = await import(root + 'core/geometry.js');
  const worker = new Worker(root + 'core/import.worker.js', { type: 'module' }); let n = 0; const wait = new Map();
  worker.onmessage = ({ data }) => { wait.get(data.id)(data); wait.delete(data.id); };
  worker.onerror = (e) => { for (const f of wait.values()) f({ ok: false, code: 'worker', detail: e.message }); };
  const ask = (m) => new Promise((r) => { const id = ++n; wait.set(id, r); worker.postMessage({ id, ...m }); });
  const all = await (await fetch(root + 'sheets/LivingOcean_all.pdf')).blob(), res = { opened: await ask({ job: 'open', key: 'a', blob: all }), tests: [], shots: {} };
  const b64 = async (b) => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const pages = [];
  for (let i = 0; i < 7; i++) { const t0 = performance.now(), r = await ask({ job: 'page', source: { key: 'a', blob: all, page: i + 1 } }); pages.push(r); res.tests.push({ name: `PDF ${i + 1}ページ目 ${T.ORDER[i]}`, want: T.ORDER[i], got: r.ok ? r.result.place.type : r.code + r.detail, problems: r.ok ? r.result.place.problems.join() : '', bend: r.result?.place.bend, ms: Math.round(performance.now() - t0) }); }
  if (!pages[0].ok) return res;
  // 塗り絵にする
  const colored = [];
  for (let i = 0; i < 7; i++) {
    const img = await createImageBitmap(pages[i].result.source), c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const k = img.width / 297; g.save(); g.scale(k, k); g.translate(T.ART.x, T.ART.y); g.globalCompositeOperation = 'multiply'; S.crayon(g, T.ORDER[i], i + 2); g.restore(); colored.push(c);
  }
  const shoot = async (src, { W = 2400, H = 1800, quad, shade = 0, blur = 0, hide = null, table = '#1c2026', q = 0.85 }) => {
    const sc = src.getContext('2d').getImageData(0, 0, src.width, src.height), o = new ImageData(W, H), inv = G.homography(quad, [[0, 0], [src.width, 0], [src.width, src.height], [0, src.height]]);
    const tb = [1, 3, 5].map((i) => parseInt(table.slice(i, i + 2), 16));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const [u, v] = G.apply(inv, x + 0.5, y + 0.5), d = (y * W + x) * 4; let p = tb;
      if (u >= 0 && v >= 0 && u < src.width && v < src.height) { const k = ((v | 0) * src.width + (u | 0)) * 4; p = [sc.data[k], sc.data[k + 1], sc.data[k + 2]]; }
      const l = 1 - shade * (0.25 + 0.75 * x / W) , warm = shade ? [1, 0.95, 0.82] : [1, 1, 1];
      for (let c = 0; c < 3; c++) o.data[d + c] = p[c] * l * warm[c] + (shade ? (Math.random() - 0.5) * 8 : 0); o.data[d + 3] = 255;
    }
    const c = new OffscreenCanvas(W, H), g = c.getContext('2d'); g.putImageData(o, 0, 0);
    if (blur) { g.filter = `blur(${blur}px)`; g.drawImage(c, 0, 0); g.filter = 'none'; }
    if (hide) { g.fillStyle = table; g.fillRect(...hide); }
    return c.convertToBlob({ type: 'image/jpeg', quality: q });
  };
  const cases = [
    ['斜めの写真（影・色かぶり・ぼけ）', 0, { quad: [[310, 260], [2050, 180], [2260, 1560], [190, 1480]], shade: 0.5, blur: 1.2 }],
    ['横向きの写真', 4, { W: 1800, H: 2400, quad: [[1650, 250], [1600, 2230], [220, 2160], [260, 180]], shade: 0.35 }],
    ['上下逆さまの写真', 5, { quad: [[2230, 1600], [200, 1650], [240, 190], [2180, 230]], shade: 0.2 }],
    ['小さく写った写真（1200px）', 2, { W: 1200, H: 900, quad: [[170, 120], [1040, 150], [1010, 780], [200, 740]], shade: 0.3 }],
    ['白い机の上', 1, { quad: [[300, 250], [2100, 270], [2080, 1540], [320, 1500]], table: '#e9e6e0', shade: 0.2 }],
    ['強い斜め', 6, { quad: [[620, 320], [1800, 330], [2300, 1700], [140, 1690]], shade: 0.3 }],
  ];
  for (const [name, i, o] of cases) {
    const blob = await shoot(colored[i], o), t0 = performance.now(), r = await ask({ job: 'page', source: { blob } });
    const e = r.ok && r.result.place.matrix ? Math.max(...o.quad.map((q, j) => { const p = G.apply(r.result.place.matrix, ...[[0, 0], [297, 0], [297, 210], [0, 210]][j]); return Math.hypot(p[0] - q[0], p[1] - q[1]) / (Math.hypot(o.quad[1][0] - o.quad[0][0], o.quad[1][1] - o.quad[0][1]) / 297); })) : null;
    res.tests.push({ name, want: T.ORDER[i], got: r.ok ? r.result.place.type : r.code + r.detail, problems: r.ok ? r.result.place.problems.join() : '', err: e, ms: Math.round(performance.now() - t0) });
    if (i === 0 || i === 4) { res.shots[T.ORDER[i] + '_photo.jpg'] = await b64(blob); if (r.result?.texture) res.shots[T.ORDER[i] + '_cut.webp'] = await b64(r.result.texture); }
  }
  // 目印が1つ隠れた写真：要修正になり、手で四隅を指定すると読める
  const quad = [[310, 260], [2050, 180], [2260, 1560], [190, 1480]], hidden = await shoot(colored[3], { quad, shade: 0.3, hide: [300, 170, 300, 260] }), r = await ask({ job: 'page', source: { blob: hidden } });
  res.hidden = { problems: r.result.place.problems, found: r.result.place.found };
  const m = G.homography([[0, 0], [297, 0], [297, 210], [0, 210]], quad), corners = T.markCorners().map((p) => G.apply(m, ...p));
  const fix = await ask({ job: 'redo', blob: r.result.source, corners, type: 'squid', version: 1 }); res.fixed = fix.ok && !!fix.result.texture;
  res.crossed = await ask({ job: 'redo', blob: r.result.source, corners: [corners[1], corners[0], corners[2], corners[3]], type: 'squid', version: 1 });
  // 何も塗っていない白い胴体が残り、外側は透明になる
  const white = await createImageBitmap(pages[0].result.texture), wc = new OffscreenCanvas(white.width, white.height), wg = wc.getContext('2d'); wg.drawImage(white, 0, 0);
  const at = (x, y) => [...wg.getImageData(Math.round(x / 241 * white.width), Math.round(y / 158 * white.height), 1, 1).data]; res.white = { body: at(90, 100), out: at(8, 8), notch: at(215, 80), size: [white.width, white.height] };
  // ふちに中間の透明度がある
  const row = wg.getImageData(0, Math.round(84 / 158 * white.height), white.width, 1).data; res.soft = [...row].filter((v, i) => i % 4 === 3 && v > 10 && v < 245).length;
  res.broken = [await ask({ job: 'open', key: 'x', blob: new Blob(['%PDF-1.7 broken']) }), await ask({ job: 'page', source: { blob: new Blob(['not an image'], { type: 'image/jpeg' }) } })];
  const none = new OffscreenCanvas(900, 600); none.getContext('2d').fillRect(0, 0, 10, 10); res.none = (await ask({ job: 'page', source: { blob: await none.convertToBlob() } })).result.place.problems;
  return res;
}, base);
for (const [f, b] of Object.entries(results.shots)) fs.writeFileSync(`${out}/${f}`, Buffer.from(b, 'base64'));
check('まとめPDFは7ページ', results.opened.ok && results.opened.result.pages === 7, results.opened.detail || '');
for (const t of results.tests) check(t.name, t.got === t.want && !t.problems && (t.err ?? 0) < 1, `${t.got} ${t.problems} ずれ${(t.err ?? t.bend ?? 0).toFixed(2)}mm ${t.ms}ms`);
check('目印が1つ欠けたら要修正', results.hidden?.problems.includes('missing-corner'), JSON.stringify(results.hidden));
check('四隅を手で指定して切り抜ける', results.fixed);
check('交差した四隅は断る', results.crossed?.code === 'bad-corners');
check('白い胴体は残り、外側は透明', results.white?.body[3] === 255 && results.white.body[0] > 235 && results.white.out[3] === 0 && results.white.notch[3] === 0, JSON.stringify(results.white));
check('輪郭の端は半透明でなめらか', results.soft >= 2, results.soft);
check('壊れたPDFと画像は理由を返す', results.broken?.[0].code === 'pdf-broken' && results.broken[1].code === 'image-broken', results.broken?.map((b) => b.code).join());
check('台紙でない画像は要修正', results.none?.includes('no-marker'));
await browser.close(); srv.close(); finish();
