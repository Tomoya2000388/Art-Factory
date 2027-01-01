// 台紙のPDF（全7種まとめ・1種ずつ）と見本の画像を作り直す。
// 準備：npm i playwright-core @fontsource/m-plus-rounded-1c @fontsource/noto-sans-kr @fontsource/noto-sans-sc
// 使い方：node build-sheets.mjs <node_modulesのある場所>
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const deps = path.resolve(process.argv[2] || '.');
const require = createRequire(path.join(deps, 'x.js'));
const { chromium } = require('playwright-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const work = path.resolve(here, '../../site/Interactive/works/No.I-0002_LivingOcean');
const load = (f) => import(pathToFileURL(path.join(work, f)));
const { sheet, SHEET_CSS } = await load('themes/ocean/sheet.js');
const { ORDER } = await load('themes/ocean/templates.js');

const logo = fs.readFileSync(path.resolve(work, '../../../Shared/logo/horizontal.svg'), 'utf8').replaceAll('#FFFFFF', '#111').replaceAll('#ffffff', '#111');
const face = (pkg, weights, sub) => weights.map((w) => {
  const dir = path.join(deps, 'node_modules/@fontsource', pkg);
  const file = [`${sub ? sub + '-' : ''}${w}.css`, `${w}.css`].map((f) => path.join(dir, f)).find(fs.existsSync);
  return fs.readFileSync(file, 'utf8').replaceAll('url(./', `url(${pathToFileURL(dir)}/`);
}).join('\n').replaceAll('M PLUS Rounded 1c', 'M PLUS Rounded 1c');
const fonts = face('m-plus-rounded-1c', [700, 800]) + face('noto-sans-sc', [700]) + face('noto-sans-kr', [700]);
const html = (types) => `<!doctype html><meta charset="utf-8"><style>${fonts}${SHEET_CSS}</style>${types.map((t) => sheet(t, logo)).join('')}`;

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const out = path.join(work, 'sheets');
fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'sheets-'));
const jobs = [['all', ORDER], ...ORDER.map((t) => [t, [t]])];
await Promise.all(jobs.map(async ([name, types]) => {
  const file = path.join(tmp, name + '.html');
  fs.writeFileSync(file, html(types));
  const page = await browser.newPage({ viewport: { width: 1123, height: 794 } });
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: path.join(out, `LivingOcean_${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  if (name !== 'all') {
    const png = await page.screenshot({ type: 'png' });
    const webp = await page.evaluate(async (b64) => {
      const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
      const c = new OffscreenCanvas(842, 595), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, 842, 595);
      const b = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: 0.86 })).arrayBuffer());
      let s = ''; for (const v of b) s += String.fromCharCode(v); return btoa(s);
    }, png.toString('base64'));
    fs.writeFileSync(path.join(out, name + '.webp'), Buffer.from(webp, 'base64'));
  }
  await page.close();
}));
await browser.close();
fs.rmSync(tmp, { recursive: true });
console.log(fs.readdirSync(out).map((f) => `${f} ${(fs.statSync(path.join(out, f)).size / 1024).toFixed(0)}KB`).join('\n'));
