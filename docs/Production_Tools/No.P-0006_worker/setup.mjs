// 中継点を作る（団体ごとに1回）。Cloudflareに載せ、鍵を自動で作って入れ、「中継点のURL」を1本出す。
//   node setup.mjs          初めて作る。もう鍵がある時は、画面だけを新しくして鍵は変えない
//   node setup.mjs --new    鍵を作り直す（URLがもれた時）。前のURLは使えなくなる
import {spawnSync} from 'node:child_process';import {randomBytes} from 'node:crypto';import {fileURLToPath} from 'node:url';import {dirname} from 'node:path';
const cwd=dirname(fileURLToPath(import.meta.url)),run=(args,o={})=>spawnSync('npx',['--yes','wrangler@4',...args],{cwd,encoding:'utf8',shell:process.platform==='win32',stdio:['inherit','pipe','inherit'],...o});
const stop=t=>{console.error('\n'+t);process.exit(1)};
console.log('Cloudflareに載せています…');const d=run(['deploy']);process.stdout.write(d.stdout||'');if(d.status!==0)stop('載せられませんでした。先に「npx wrangler login」でCloudflareに入ってください。');
const url=/https:\/\/[\w.-]+\.workers\.dev/.exec(d.stdout)?.[0];if(!url)stop('載せた先のアドレスが分かりませんでした。上の表示を確かめてください。');
const list=run(['secret','list']);if(list.status!==0)stop('鍵があるかを確かめられませんでした。もう一度実行してください。');
if(/"ADMIN_KEY"/.test(list.stdout)&&!process.argv.includes('--new')){console.log(`\n新しくしました。中継点のURLは前と同じです。\n忘れた時は ${url} の一覧にある「中継点のURLを写す」、入れない時は node setup.mjs --new`);process.exit()}
const key=randomBytes(24).toString('hex'),put=run(['secret','put','ADMIN_KEY'],{input:key,stdio:['pipe','pipe','inherit']});if(put.status!==0)stop('鍵を入れられませんでした。もう一度実行してください。');
console.log(`\n中継点のURL（これ1本で管理画面に入れます。人に見せないでください）\n\n${url}#${key}\n`);
