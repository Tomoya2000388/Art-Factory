// 全作品の色の欄を本当に押して、標準のカラーパネルではなく共通の色選びが開き、動かした色が作品に入るかを確かめる
//   node tests/color-picker/check.mjs [pc|tablet|phone] [何番目の組 / 組の数] [名前の一部]
// Playwright が必要（作業用の環境には入っている）。標準のパネルを出そうとした欄が1つでもあれば「だめ」と出る
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const {chromium}=createRequire(process.env.PW||'/opt/node22/lib/node_modules/')('playwright'),R=path.resolve(import.meta.dirname,'../../site'),[,,kind='pc',part='1/1',only='']=process.argv,[no,of]=part.split('/').map(Number);
const T={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',json:'application/json',wasm:'application/wasm'};
const server=http.createServer((q,r)=>{let p=path.join(R,decodeURIComponent(new URL(q.url,'http://x').pathname));if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p+='/index.html';if(!fs.existsSync(p)){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});fs.createReadStream(p).pipe(r)}).listen(0);await new Promise(r=>server.once('listening',r));
const works=d=>fs.readdirSync(path.join(R,d)).sort().map(n=>`${d}/${n}/`),ui=kind==='pc'?'':'?ui='+kind;
const all=[...works('Tools/works').map(u=>u+ui),...fs.readdirSync(path.join(R,'Tools/works')).flatMap(n=>['legacy.html','classic.html'].filter(f=>fs.existsSync(path.join(R,'Tools/works',n,f))).map(f=>`Tools/works/${n}/${f}`)).filter(()=>kind==='pc'),...works('Interactive/works'),...works('Production_Tools/works'),...works('MathArt_Lab/works').filter((_,i)=>i%24===0).map(u=>`MathArt_Lab/play.html?w=${u.match(/MA-\d+/)[0]}`)].filter(u=>u.includes(only)).filter((_,i)=>i%of===no-1);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),size={pc:[1440,900],tablet:[1180,820],phone:[390,844]}[kind];let bad=0,none=[];
for(const u of all){
 const c=await b.newContext({viewport:{width:size[0],height:size[1]},hasTouch:kind!=='pc',isMobile:kind!=='pc'}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));let out='';
 // クリックが誰にも止められずに最後まで届いた＝標準のパネルが出る
 // 画像処理の無い環境では描画が重いので、3Dの描画は省き、描く回数も減らす（色の欄の動きだけを見る）
 await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>setTimeout(()=>raf(f),150);for(const G of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(G)for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','readPixels'])if(G.prototype[k])G.prototype[k]=()=>{};window.cancelAnimationFrame=clearTimeout;window.__native=0;addEventListener('click',e=>{const t=e.composedPath()[0];if(t.matches?.('input[type=color]'))setTimeout(()=>{if(!e.defaultPrevented)window.__native++})},true)});
 try{
  await p.goto(`http://localhost:${server.address().port}/${u}`,{waitUntil:'commit',timeout:60000});await p.waitForFunction(()=>document.querySelector('input[type=color]'),null,{timeout:/Production_Tools|Interactive|T-0001.*legacy|T-0002.*legacy/.test(u)?6000:45000}).catch(()=>{});// 欄の数が落ち着くまで待つ（タッチ版の欄は、あとから並ぶ）
  for(let a=-1,same=0;same<3;){await p.waitForTimeout(400);const c=await p.evaluate(()=>document.querySelectorAll('input[type=color]').length);same=c===a?same+1:0;a=c}
  const r=await p.evaluate(async()=>{
   const wait=ms=>new Promise(r=>setTimeout(r,ms)),all=()=>[...document.querySelectorAll('input[type=color]')],n=all().length,host=()=>document.querySelector('af-color-picker');if(!n)return {n};
   let opened=0;for(let i=0;i<n;i++){const e=all()[i];if(!e||e.disabled){opened++;continue}e.click();if(host())opened++;window.afColorPicker?.close()}
   const seen=all().findIndex(e=>!e.disabled&&e.getBoundingClientRect().width),i=seen<0?all().findIndex(e=>!e.disabled):seen,e=all()[i],before=e.value;e.click();const sv=host()?.shadowRoot.querySelector('.sv');if(!sv)return {n,opened};
   const box=sv.getBoundingClientRect(),fire=(t,x,y)=>sv.dispatchEvent(new PointerEvent(t,{bubbles:true,composed:true,cancelable:true,pointerId:7,isPrimary:true,button:t==='pointermove'?-1:0,buttons:t==='pointerup'?0:1,pointerType:'mouse',clientX:box.left+box.width*x,clientY:box.top+box.height*y}));
   fire('pointerdown',.3,.3);for(let k=1;k<5;k++){fire('pointermove',.3+k*.08,.3+k*.04);await wait(30)}await wait(200);fire('pointerup',.62,.46);await wait(300);
   const after=all()[i]?.value,hex=host()?.shadowRoot.querySelector('.hex').value.toLowerCase(),b2=host()?.shadowRoot.querySelector('.box').getBoundingClientRect(),fit=b2&&b2.width>200&&b2.left>=0&&b2.top>=0&&b2.right<=innerWidth+1&&b2.bottom<=innerHeight+1;
   dispatchEvent(new KeyboardEvent('keydown',{key:'z',code:'KeyZ',ctrlKey:true,bubbles:true}));for(let k=0;k<20&&all()[i]?.value!==before;k++)await wait(150);const undone=all()[i]?.value;window.afColorPicker.close();return {n,opened,before,after,hex,undone,fit}});
  const native=await p.evaluate(()=>window.__native);if(!r.n)none.push(u);else{const ok=r.opened===r.n&&!native&&r.after===r.hex&&r.after!==r.before&&r.fit;if(!ok){bad++;out='だめ '+JSON.stringify({...r,native})}else if(r.undone!==r.before)out='取り消しは効かない '+JSON.stringify(r)}
 }catch(e){bad++;out='だめ '+e.message.split('\n')[0].slice(0,160)}
 if(err.length)out+=' エラー：'+err[0].slice(0,120);if(out)console.log(u,out);await c.close().catch(()=>{});
}
console.log(`${kind} ${part}：${all.length}ページ、だめ ${bad}、色の欄なし ${none.length}`,none.join(' '));await b.close();server.close();process.exitCode=bad?1:0;
