// 中継所のページに入れるプログラムを作る。スマホ送信画面の切り抜き（relay/cut.js → cut.txt）と、タブレットの網目の操作（relay/pad.js → pad.txt）。
// core/ の detect・extract・geometry・marker-code・shape・warp・warp-draw・warp-gl・warp-pad か themes/ocean/templates.js か
// relay/ の cut.js・pad.js を変えたら実行し、中継所へ載せ直す。--check を付けると、古くなっていないかだけを見る
// 環境変数 DEPS に esbuild を入れたフォルダを指定する（wrangler を入れたフォルダにも入っている）
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), dir = path.resolve(here, '../../docs/Interactive/No.I-0002_LivingOcean_relay'), { buildSync } = createRequire(path.join(process.env.DEPS || here, 'x.js'))('esbuild');
for (const [name, more] of [['cut', {}], ['pad', { globalName: 'Warp' }]]) {
  const js = buildSync({ entryPoints: [`${dir}/${name}.js`], bundle: true, minify: true, format: 'iife', target: 'es2020', charset: 'utf8', legalComments: 'none', write: false, ...more }).outputFiles[0].text, file = `${dir}/${name}.txt`;
  if (/<\/script|<!--|\{\{/i.test(js)) throw new Error('HTMLに入れられない文字がある');
  if (process.argv.includes('--check')) { const ok = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === js; console.log(ok ? `OK   ${name}.txt は最新` : `NG   ${name}.txt が古い。build-phone.mjs を実行する`); if (!ok) process.exitCode = 1; } else { fs.writeFileSync(file, js); console.log(`${name}.txt ${js.length}文字`); }
}
