// オフライン版に入れるファイルの一覧（files.json）を作り直す。作品のファイルを変えたら必ず実行する。
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../site'), work = 'Interactive/works/No.I-0002_LivingOcean';
const walk = (d) => fs.readdirSync(path.join(site, d), { withFileTypes: true }).flatMap((e) => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
const TOP = { 'server.pl': 'server.pl', 'server.ps1': 'server.ps1', 'start-windows.bat': 'start-windows.bat', 'readme.txt': 'はじめに読んでください.txt' };
const files = [...walk(work).filter((f) => !f.endsWith('/files.json') && !f.startsWith(`${work}/relay/`)), 'Shared/logo/horizontal.svg', 'Shared/logo/favicon.svg', 'Shared/logo/favicon-48.png', 'Shared/logo/touch-icon.png', 'Shared/fonts/archivo.woff2', 'Shared/fonts/Archivo-OFL.txt'].sort().map((p) => ({ path: p, size: fs.statSync(path.join(site, p)).size, ...(p.startsWith(`${work}/offline/`) ? { as: TOP[path.basename(p)] } : {}) }));
const text = JSON.stringify({ files }, null, 0).replaceAll('},{', '},\n{') + '\n', out = path.join(site, work, 'files.json');
if (process.argv.includes('--check')) { const same = fs.existsSync(out) && fs.readFileSync(out, 'utf8') === text; console.log(same ? 'files.json は最新' : 'files.json が古い。build-files.mjs を実行してください'); process.exitCode = same ? 0 : 1; } else { fs.writeFileSync(out, text); console.log(`${files.length}ファイル ${(files.reduce((s, f) => s + f.size, 0) / 1e6).toFixed(1)}MB`); }
