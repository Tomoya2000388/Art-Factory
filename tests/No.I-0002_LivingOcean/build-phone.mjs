// スマホ送信画面に入れる切り抜きのプログラム（relay/cut.txt）を作る。core/ の detect・extract・geometry・marker-code・shape か
// themes/ocean/templates.js か relay/cut.js を変えたら実行し、中継所へ載せ直す。--check を付けると、古くなっていないかだけを見る
// 環境変数 DEPS に esbuild を入れたフォルダを指定する（wrangler を入れたフォルダにも入っている）
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), dir = path.resolve(here, '../../docs/Interactive/No.I-0002_LivingOcean_relay'), { buildSync } = createRequire(path.join(process.env.DEPS || here, 'x.js'))('esbuild');
const js = buildSync({ entryPoints: [`${dir}/cut.js`], bundle: true, minify: true, format: 'iife', target: 'es2020', charset: 'utf8', legalComments: 'none', write: false }).outputFiles[0].text;
if (/<\/script|<!--|\{\{/i.test(js)) throw new Error('HTMLに入れられない文字がある');
if (process.argv.includes('--check')) { const ok = fs.readFileSync(`${dir}/cut.txt`, 'utf8') === js; console.log(ok ? 'OK   cut.txt は最新' : 'NG   cut.txt が古い。build-phone.mjs を実行する'); process.exitCode = ok ? 0 : 1; } else { fs.writeFileSync(`${dir}/cut.txt`, js); console.log(`cut.txt ${js.length}文字`); }
