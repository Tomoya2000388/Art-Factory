// 実物のブラウザで確かめる試験の共通部品
import { createRequire } from 'node:module';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const here = path.dirname(fileURLToPath(import.meta.url));
export const site = path.resolve(here, '../../site');
export const base = '/Interactive/works/No.I-0002_LivingOcean/';
const deps = process.env.DEPS || here;
export const { chromium } = createRequire(path.join(deps, 'x.js'))('playwright-core');
export const out = process.env.OUT || path.join(here, 'out'); fs.mkdirSync(out, { recursive: true });
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', wasm: 'application/wasm', json: 'application/json', pdf: 'application/pdf', woff2: 'font/woff2', webp: 'image/webp' };
export async function serve() {
  const s = http.createServer((q, a) => {
    let p = path.join(site, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    if (q.url === '/blank') { a.writeHead(200, { 'content-type': TYPES.html }); return a.end('<!doctype html><title>x</title>'); }
    fs.readFile(p, (e, b) => { a.writeHead(e ? 404 : 200, { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(e ? '' : b); });
  });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${s.address().port}`, close: () => s.close() };
}
export const launch = (o = {}) => chromium.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']), '--enable-gpu', '--ignore-gpu-blocklist', ...(o.args || [])], ...o, });
let bad = 0;
export const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'OK  ' : 'NG  '} ${name}${more !== '' ? `  [${more}]` : ''}`); };
export const finish = () => { console.log(bad ? `\n${bad}件が不合格` : '\nすべて合格'); process.exitCode = bad ? 1 : 0; };
