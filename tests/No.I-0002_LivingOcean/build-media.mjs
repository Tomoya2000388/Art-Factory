// 作品一覧と入口で使う画像と動画（site/Interactive/media/ の I-0002）を作る
import { serve, launch, base, site } from './harness.mjs'; import fs from 'node:fs';
const srv = await serve(), b = await launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message)); await p.goto(srv.url + '/blank');
const r = await p.evaluate(async (root) => {
  const { Stage } = await import(root + 'show/stage.js'), theme = await import(root + 'themes/ocean/theme.js'), { mansion } = await import('/Shared/studio/mansion.js');
  const b64 = async (bl) => { const a = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
  const make = (w, h, n) => { const c = document.createElement('canvas'), s = new Stage(c, theme); s.configure({ quality: 'high', auto: false, cap: 60 }); s.resize(w, h); s.renderer.setBackground('reef'); s.time = 40; s.samples(true, Array.from({ length: n }, (_, i) => ({ ...theme.sampleList[i % 14], seed: i + 1 }))); for (let i = 0; i < 1500; i++) s.frame(1 / 30); return [c, s]; };
  const shot = (c, w, h, q, over) => { const o = new OffscreenCanvas(w, h), g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); if (over) g.drawImage(over, 0, 0, w, h); return o.convertToBlob({ type: 'image/webp', quality: q }).then(b64); };
  const [c, s] = make(1280, 720, 11); s.frame(1 / 30); const thumb = await shot(c, 640, 360, 0.86);
  const small = document.createElement('canvas'); small.width = 640; small.height = 360; const g = small.getContext('2d'), rec = new MediaRecorder(small.captureStream(30), { mimeType: 'video/mp4;codecs=avc1.4d401e', videoBitsPerSecond: 1600000 }), parts = []; rec.ondataavailable = (e) => parts.push(e.data);
  await new Promise((done) => { rec.onstop = done; let last = performance.now(), t0 = last; const loop = (now) => { const dt = Math.min(0.1, (now - last) / 1000); if (now - t0 > 5000) return rec.stop(); requestAnimationFrame(loop); if (dt < 0.03) return; last = now; s.frame(dt); g.drawImage(c, 0, 0, 640, 360); }; rec.start(); requestAnimationFrame(loop); });
  const [c2, s2] = make(3840, 1080, 24); s2.frame(1 / 30); return { thumb, clip: await b64(new Blob(parts)), still: await shot(c2, 3840, 1080, 0.8, mansion().black) };
}, base); for (const [k, e] of [['thumb', 'webp'], ['still', 'webp'], ['clip', 'mp4']]) { const f = `${site}/Interactive/media/${k}s/I-0002.${e}`; fs.writeFileSync(f, Buffer.from(r[k], 'base64')); console.log(k, fs.statSync(f).size); }
await b.close(); srv.close();
