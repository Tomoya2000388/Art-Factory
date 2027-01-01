// ネットなしで使う版（VideoInspector_Offline.html）を作る。必要なものを全部1つのファイルに入れる
//   npm i --prefix <どこか> esbuild  →  node tests/No.P-0003_VideoInspector/build.mjs <どこか>/node_modules
import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../site/Production_Tools/works/No.P-0003_VideoInspector'),es=createRequire(path.resolve(process.argv[2]||'node_modules')+'/')('esbuild'),read=p=>fs.readFileSync(path.resolve(root,p)),uri=(p,t)=>`data:${t};base64,${read(p).toString('base64')}`;
const plain={name:'plain',setup(b){b.onResolve({filter:/\?v=/},a=>({path:path.resolve(a.resolveDir,a.path.split('?')[0])}))}},opts={bundle:true,write:false,minify:true,target:'es2022',legalComments:'none',charset:'utf8'};
const worker=(await es.build({...opts,format:'iife',entryPoints:[root+'/engine.worker.js'],plugins:[plain]})).outputFiles[0].text;
const swap={name:'swap',setup(b){b.onLoad({filter:/spawn\.js$/},()=>({contents:`const T=${JSON.stringify(worker)};let u;export const OFFLINE=true;export const spawn=()=>new Worker(u??=URL.createObjectURL(new Blob([T],{type:'text/javascript'})));`,loader:'js'}))}};
const js=(await es.build({...opts,format:'iife',entryPoints:[root+'/app.js'],plugins:[swap,plain]})).outputFiles[0].text.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
const css=(read('../../../Shared/support-kit/ui.css')+'\n'+read('styles.css')).replace(/url\([^)]*archivo\.woff2\)/,()=>`url(${uri('../../../Shared/fonts/archivo.woff2','font/woff2')})`),hash=s=>`'sha256-${createHash('sha256').update(s).digest('base64')}'`;
let html=read('index.html').toString();
html=html.replace(/<meta http-equiv[^>]*>/,()=>`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src ${hash(js)} blob: 'wasm-unsafe-eval'; worker-src blob:; style-src ${hash(css)}; img-src data:; media-src blob:; font-src data:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'">`)
 .replace(/<link rel="(icon|apple-touch-icon)"[^>]*>\n/g,'').replace(/<link rel="stylesheet"[^>]*>\n/,()=>`<style>${css}</style>\n`).replace(/<link rel="stylesheet"[^>]*>\n/,'').replace(/<a class="home" href="[^"]*">/,'<a class="home">')
 .replace(/src="((?:\.\.\/)+Shared\/logo\/[^"]*\.svg)"/g,(_,p)=>`src="${uri(p,'image/svg+xml')}"`).replace(/<script type="module"[^>]*><\/script>/,()=>`<!-- MediaInfo.js 0.3.9（BSD-2-Clause）を含みます。\n${read('vendor/mediainfo-LICENSE.txt').toString().replace(/--/g,'- -')}-->\n<script>${js}</script>`);
if(/(src|href)="(?!data:)/.test(html.replace(/<script>[\s\S]*<\/script>/,'')))throw Error('外のファイルへの参照が残っています');
fs.writeFileSync(root+'/VideoInspector_Offline.html',html);console.log('VideoInspector_Offline.html',(html.length/1e6).toFixed(1)+'MB','sha256',createHash('sha256').update(html).digest('hex'));
