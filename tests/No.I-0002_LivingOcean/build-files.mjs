// オフライン版に入れるファイルの一覧（files.json）を作り直す。作品のファイルを変えたら必ず実行する。
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../site'), work = 'Interactive/works/No.I-0002_LivingOcean';
const walk = (d) => fs.readdirSync(path.join(site, d), { withFileTypes: true }).flatMap((e) => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
// 版の印（?v=）：公開した直後に、ブラウザに残った古いプログラムと混ざらないよう、3つのページの読み込み先をそろえて変える
const at = path.join(site, work), code = walk(work).map((f) => f.slice(work.length + 1)).filter((f) => /\.(m?js|css)$/.test(f)).sort(), v = crypto.createHash('sha256').update(code.map((f) => f + fs.readFileSync(path.join(at, f), 'utf8')).join('\0')).digest('hex').slice(0, 8); let old = false;
for (const page of ['index.html', 'manager.html', 'show.html']) {
  const f = path.join(at, page), was = fs.readFileSync(f, 'utf8'), map = JSON.stringify({ imports: Object.fromEntries(code.filter((c) => !c.endsWith('.css') && !c.startsWith('vendor/pdf')).map((c) => [`./${c}`, `./${c}?v=${v}`])) });
  const now = was.replace(/<script type="importmap">.*?<\/script>\n/s, '').replace(/((?:src|href)="(?:manager|show)\/[\w.]+\.(?:js|css))(?:\?v=\w+)?"/g, `$1?v=${v}"`).replace('<script type="module"', `<script type="importmap">${map}</script>\n<script type="module"`);
  if (now !== was) { old = true; if (!process.argv.includes('--check')) fs.writeFileSync(f, now); }
}
const TOP = { 'server.pl': 'server.pl', 'server.ps1': 'server.ps1', 'start-windows.bat': 'start-windows.bat', 'readme.txt': 'はじめに読んでください.txt' };
const files = [...walk(work).filter((f) => !f.endsWith('/files.json')), 'Shared/logo/horizontal.svg', 'Shared/logo/favicon.svg', 'Shared/logo/favicon-48.png', 'Shared/logo/touch-icon.png', 'Shared/fonts/archivo.woff2', 'Shared/fonts/Archivo-OFL.txt'].sort().map((p) => ({ path: p, size: fs.statSync(path.join(site, p)).size, ...(p.startsWith(`${work}/offline/`) ? { as: TOP[path.basename(p)] } : {}) }));
const text = JSON.stringify({ files }, null, 0).replaceAll('},{', '},\n{') + '\n', out = path.join(site, work, 'files.json');
if (process.argv.includes('--check')) { const same = fs.existsSync(out) && fs.readFileSync(out, 'utf8') === text && !old; console.log(same ? 'files.json は最新' : 'files.json が古い。build-files.mjs を実行してください'); process.exitCode = same ? 0 : 1; } else { fs.writeFileSync(out, text); console.log(`${files.length}ファイル ${(files.reduce((s, f) => s + f.size, 0) / 1e6).toFixed(1)}MB`); }
