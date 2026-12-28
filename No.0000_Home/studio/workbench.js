// Art Factory 制作ツールの組み立て部品（No.0010番台以降で任意に利用）。
// 設定の一覧（spec）を渡すと、共通UIの画面・見本・配色・再生・録画・透過PNG連番・建物画像・お気に入りをまとめて用意する。
// 録画そのものは studio.js を使う。作品固有の計算と描画は、各作品の engine に書く。
import {createStudio,bindRange,bindPalette,bindColor,isShortcut,normalizeHex,hexToRgb} from './studio.js?v=20261228-3';
import {makeZip} from './zip.js?v=20261229-3';
export {hexToRgb};
export const FPS=30;
const TAU=Math.PI*2,$=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// ---------- 設定項目の書き方 ----------
export const range=(key,label,min,max,step,format=String,when)=>({type:'range',key,label,min,max,step,format,when});
export const choice=(key,label,items,cols=3,when)=>({type:'choice',key,label,items,cols,when});
export const toggle=(key,label,when)=>({type:'toggle',key,label,when});
export const palette=(key,label,max=6,when)=>({type:'palette',key,label,max,when});
export const color=(key,label,when)=>({type:'color',key,label,when});
export const note=(text,when)=>({type:'note',text,when});
export const action=(label,run,when)=>({type:'action',label,run,when});
export const media=(key,label,{video=true,hint=''}={},when)=>({type:'media',key,label,video,hint,when});
export const text=(key,label,{max=200,hint=''}={},when)=>({type:'text',key,label,max,hint,when});
// ---------- 数値の表示 ----------
export const fmt={f1:v=>v.toFixed(1),f2:v=>v.toFixed(2),x:v=>v.toFixed(2)+'x',pct:v=>Math.round(v*100)+'%',sec:v=>v.toFixed(1)+' 秒',deg:v=>Math.round(v)+'°',or0:(f,zero='なし')=>v=>v?f(v):zero,sign:v=>(v>0?'+':'')+v.toFixed(2)};
export function random(seed){let a=(seed*2654435761)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const SIZES={hd:['1920×1080',1920,1080],uhd:['3840×2160',3840,2160],wide:['3840×1080',3840,1080],square:['1080×1080',1080,1080],tall:['1080×1920',1080,1920],image:['建物の画像と同じ',0,0]};
const BASE={background:'#000000',glow:0,glowSize:1,mirror:'off',mask:'black',size:'hd',seed:1,play:'endless',loopSec:10,inSec:3,holdSec:3,outSec:2};
const CAMERA={yaw:0,pitch:0,dist:10,panX:0,panY:0,autoCam:'off',camSec:16,camAmp:25};
const CSS=`.wb-grid{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:6px;margin-top:9px}.wb-grid button{padding:8px 4px;font-size:12px;line-height:1.35}.wb-grid .wb-look{display:flex;align-items:center;gap:8px;padding:8px 9px;text-align:left}
.wb-swatch{display:inline-block;width:18px;height:18px;flex:none;border-radius:50%;border:1px solid #fff5}button[aria-pressed="true"]{border-color:var(--af-accent);background:#501b20;color:#ffd9da}.af-row button{padding:7px 10px;font-size:12px;white-space:nowrap}
.wb-favs{display:grid;gap:5px;margin-top:9px;max-height:220px;overflow:auto}.wb-fav{display:flex;gap:5px}.wb-fav button:first-child{flex:1;min-width:0;display:flex;align-items:center;gap:8px;text-align:left;padding:6px 9px;font-size:12px}.wb-fav button:last-child{padding:6px 10px;color:var(--af-muted)}
.wb-file{display:none}.wb-drop{outline:2px dashed var(--af-accent);outline-offset:-8px}.wb-text{width:100%;margin-top:9px;padding:8px;background:#19191b;border:1px solid #39393d;border-radius:7px;color:var(--af-text);font:600 12px var(--af-mono)}.wb-text[aria-invalid=true]{border-color:var(--af-accent)}
#toast{background:#000a;width:max-content;max-width:90%;margin:auto;padding:4px 12px;border-radius:20px}#guide{position:absolute;inset:0;pointer-events:none}#guide i{position:absolute;inset:5%;border:1px dashed #fffa}#guide i+i{inset:10%;border-color:#fff7}
#af-preview{aspect-ratio:var(--ratio,1.7778);width:min(100%,calc((100dvh - 110px)*var(--ratio,1.7778)))}.af-stage:fullscreen #af-preview{width:min(100vw,calc(100vh*var(--ratio,1.7778)))}@media(max-width:760px){#af-preview{width:100%}}`;
const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))k in e?e[k]=v:e.setAttribute(k,v);e.append(...kids);return e};
const save=(blob,name)=>{const url=URL.createObjectURL(blob),a=el('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)};
const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-');
const swatch=colors=>{const s=el('span',{className:'wb-swatch'});s.style.background=`linear-gradient(135deg,${colors.length>1?colors:[colors[0],colors[0]]})`;return s};

// 見本の建物（黒い窓と外側、壁は透明）。建物の画像がなくても試せる
export function sampleBuilding(w=1920,h=1080){
 const c=el('canvas',{width:w,height:h}),g=c.getContext('2d'),u=h/1080,x0=w*.08,x1=w*.92,W=x1-x0;
 g.fillStyle='#000';g.fillRect(0,0,w,h);
 g.globalCompositeOperation='destination-out';
 g.fillRect(x0,190*u,W,830*u);g.beginPath();g.moveTo(w/2-W*.2,190*u);g.lineTo(w/2,60*u);g.lineTo(w/2+W*.2,190*u);g.fill();
 g.globalCompositeOperation='source-over';
 const n=Math.max(5,Math.round(W/(230*u))|1),p=W/n;
 for(let r=0;r<3;r++)for(let i=0;i<n;i++){
  const cx=x0+p*(i+.5),ww=p*.44,top=(255+r*255)*u,hh=(r===2?215:165)*u;
  if(r===2&&i===(n-1)/2){g.beginPath();g.moveTo(cx-p*.38,1020*u);g.lineTo(cx-p*.38,840*u);g.arc(cx,840*u,p*.38,Math.PI,0);g.lineTo(cx+p*.38,1020*u);g.fill();continue}
  if(r===0){g.beginPath();g.moveTo(cx-ww/2,top+hh);g.lineTo(cx-ww/2,top+ww/2);g.arc(cx,top+ww/2,ww/2,Math.PI,0);g.lineTo(cx+ww/2,top+hh);g.fill()}else g.fillRect(cx-ww/2,top,ww,hh);
 }
 return c;
}
// 見本の絵（画像を読み込む作品で、最初から試せるようにする）
export function samplePicture(kind=0,w=1920,h=1080){
 const c=el('canvas',{width:w,height:h}),g=c.getContext('2d'),r=random(kind+7),sets=[['#0b1b4d','#2d6cdf','#ffb35c','#ff5d73','#fff2cf'],['#05231f','#0f8f78','#b6f36a','#ffe66d','#f4fff1'],['#2b0a3d','#8f2dd6','#ff4fa3','#ffb86b','#fff']],p=sets[kind%sets.length];
 const bg=g.createLinearGradient(0,0,0,h);p.slice(0,4).forEach((v,i)=>bg.addColorStop(i/3,v));g.fillStyle=bg;g.fillRect(0,0,w,h);
 g.fillStyle=p[4];g.beginPath();g.arc(w*(.3+.2*kind),h*.42,h*.16,0,TAU);g.fill();
 for(let k=0;k<5;k++){g.fillStyle=p[k%2]+'';g.globalAlpha=.55+.09*k;g.beginPath();g.moveTo(0,h);const a=r()*9,b=r()*9;for(let x=0;x<=w;x+=8)g.lineTo(x,h*(.5+.1*k)+Math.sin(x/w*(5+k*2)+a)*h*.06+Math.sin(x/w*(13+k*5)+b)*h*.025);g.lineTo(w,h);g.fill()}
 g.globalAlpha=1;for(let i=0;i<140;i++){g.fillStyle=p[1+(r()*4|0)];g.globalAlpha=.3+r()*.7;g.beginPath();g.arc(r()*w,r()*h*.62,1+r()*r()*13,0,TAU);g.fill()}g.globalAlpha=1;
 return c;
}

export function createWorkbench(spec){
 const DEFAULTS={...BASE,...(spec.camera?CAMERA:{}),...spec.defaults},state=structuredClone(DEFAULTS);
 const plays=spec.plays||{endless:'ずっと動く',loop:'ループ',once:'登場→退場'},outputs={normal:'通常',matte:'白黒マット',...Object.fromEntries(Object.entries(spec.outputs||{}).map(([k,v])=>[k,v[0]]))};
 let engine=null,failed=false,ready=false,paused=false,guide=false,frame=0,dirty=true,exporting=false,sequence=null,toastTimer=0,wasRecording=false,output='normal',look=Object.keys(spec.looks)[0],offsets={},width=0,height=0,maskOpaque=false;
 const sources={},controls=[],pickers={};
 // ---------- 画面 ----------
 document.title=`${spec.title} | Art Factory`;document.body.className='af-studio';
 if(!document.querySelector('link[href*="studio.css"]'))document.head.append(el('link',{rel:'stylesheet',href:new URL('./studio.css',import.meta.url).href}));
 document.head.append(el('style',{textContent:CSS}));
 document.body.innerHTML=`<div class="af-workspace"><main class="af-left"><header class="af-bar"><a class="af-home" href="../No.0000_Home/">← ART FACTORY</a><div class="af-title">${spec.title} <small>No.${spec.no}</small></div><div class="af-output"></div><div id="af-codec" class="af-codec">MP4 · 確認中</div></header>
<div id="af-stage" class="af-stage"><div id="af-preview" class="af-preview"><canvas id="canvas" width="1920" height="1080" aria-label="${spec.title}のプレビュー"></canvas><div id="guide" hidden><i></i><i></i></div><div id="toast" class="af-hint" role="status"></div><div id="error" class="af-overlay" hidden><h2>描画を開始できませんでした</h2><p id="error-text"></p></div></div></div></main>
<aside id="af-console" class="af-console" aria-label="制作コンソール"><section class="af-rec"><div class="af-rec-heading">RECORDING CONSOLE <span id="af-state" class="af-badge" role="status">CHECKING</span></div><div class="af-clock"><div><small>ELAPSED TIME (SEC)</small><output id="af-time" class="af-time">00.00</output></div><div class="af-spec"><span id="spec-size"></span><span>30 FPS / MP4</span></div></div><button id="af-record" class="af-record" type="button" disabled>● 録画開始 (SPACE)</button><p class="af-note">最初のコマから1コマずつ書き出します。UI・カーソルは映り込みません。</p><p id="af-status" class="af-status" role="status"></p></section><div class="af-settings" id="settings"><section class="af-section" id="view-section"><h2 class="af-section-title">表示・書き出し</h2><div class="af-control af-buttons"><button type="button" id="af-full">全画面 <span class="af-key">F</span></button><button type="button" id="af-png">PNG保存</button></div></section></div></aside></div>`;
 const canvas=$('canvas'),ctx=canvas.getContext('2d');
 const toast=t=>{const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.style.opacity=0},3000)};
 const fail=e=>{console.error(e);failed=true;$('error').hidden=false;$('error-text').textContent=(e?.message||String(e))+'\nブラウザのハードウェアアクセラレーション（WebGL2）を有効にして、再読み込みしてください。'};
 // ---------- 時間 ----------
 const total=()=>spec.total?spec.total(state):state.play==='loop'?Math.round(state.loopSec*FPS):state.play==='once'?Math.max(1,Math.round((state.inSec+state.holdSec+state.outSec)*FPS)):Infinity;
 // 1コマぶんの時刻情報。phase(名前,速さ)は、ループ時に必ず整数周して元に戻る角度を返す
 function moment(){
  const t=frame/FPS,n=total(),loop=state.play==='loop',once=state.play==='once';
  return {frame,t,total:n,loop:loop?frame/n:null,output,seed:state.seed,width,height,recording:recording()||!!sequence,
   enter:once?(state.inSec?clamp(t/state.inSec,0,1):1):1,exit:once?(state.outSec?clamp((t-state.inSec-state.holdSec)/state.outSec,0,1):0):0,
   phase(name,speed){
    if(loop){const turns=Math.round(speed*state.loopSec/TAU)||(speed?Math.sign(speed):0);return TAU*turns*frame/n}
    const o=offsets[name]??={speed,add:0};if(o.speed!==speed){o.add+=(o.speed-speed)*t;o.speed=speed}
    return o.add+speed*t;
   },
   // 0〜1を往復する量（カメラの寄りなど）
   wave(name,seconds){return .5-.5*Math.cos(this.phase(name,TAU/seconds))},
   view(){return view(this)}
  };
 }
 function view(m){
  let yaw=state.yaw*Math.PI/180,pitch=state.pitch*Math.PI/180,dist=state.dist*Math.max(1,1.25/(width/height));const a=state.camAmp*Math.PI/180;
  if(state.autoCam==='turn')yaw+=m.phase('cam',TAU/state.camSec);
  if(state.autoCam==='sway'){const p=m.phase('cam',TAU/state.camSec);yaw+=Math.sin(p)*a;pitch+=Math.sin(p*2)*a*.2}
  if(state.autoCam==='push')dist*=1-m.wave('cam',state.camSec)*state.camAmp/100;
  pitch=clamp(pitch,-1.55,1.55);
  const cp=Math.cos(pitch),back=[Math.sin(yaw)*cp,Math.sin(pitch),Math.cos(yaw)*cp],right=[Math.cos(yaw),0,-Math.sin(yaw)],up=[back[1]*right[2]-back[2]*right[1],back[2]*right[0]-back[0]*right[2],back[0]*right[1]-back[1]*right[0]];
  const target=right.map((v,i)=>v*state.panX+up[i]*state.panY),eye=target.map((v,i)=>v+back[i]*dist),f=1/Math.tan(.35),near=Math.max(.02,dist*.02),far=dist*12+60,dot=u=>-(u[0]*eye[0]+u[1]*eye[1]+u[2]*eye[2]),asp=width/height;
  const V=[right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,dot(right),dot(up),dot(back),1],P=[f/asp,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0],vp=new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)vp[c*4+r]=P[r]*V[c*4]+P[4+r]*V[c*4+1]+P[8+r]*V[c*4+2]+P[12+r]*V[c*4+3];
  return {vp,eye,right,up,back,target,dist,tan:Math.tan(.35),aspect:asp};
 }
 const recording=()=>$('af-console').dataset.state==='recording',busy=()=>studio.active()||!!sequence;
 function restart(){frame=0;offsets={};dirty=true;if(engine){engine.reset?.(state)}for(const s of Object.values(sources))if(s?.video){s.el.currentTime=0}if(paused){paused=false;refresh()}}
 function advance(n){
  const end=total();
  if(spec.sim){for(let i=0;i<n;i++){if(frame+1>=end){restart();break}frame++;engine.step(state,moment())}}
  else{frame+=n;if(frame>=end)frame%=end}
  dirty=true;
 }
 // 読み込んだ動画を、今のコマの時刻に合わせる
 async function syncMedia(){
  await Promise.all(Object.values(sources).filter(s=>s?.video).map(s=>new Promise(done=>{
   const v=s.el,at=(frame/FPS)%Math.max(.04,v.duration||1);v.pause();
   const finish=()=>{clearTimeout(timer);v.removeEventListener('seeked',finish);s.version++;done()},timer=setTimeout(finish,3000);
   v.addEventListener('seeked',finish);v.currentTime=Math.min(at+.001,Math.max(0,(v.duration||1)-.01));
  })));
 }
 // ---------- 合成（背景・グロー・左右対称・建物の黒い部分・マット） ----------
 const small=[1,2,3,4,5].map(()=>{const c=el('canvas');return [c,c.getContext('2d')]}),alphaCanvas=el('canvas'),alphaCtx=alphaCanvas.getContext('2d');
 function overlay(g){
  const m=sources.building;if(!m||state.mask==='off')return;
  g.globalCompositeOperation=state.mask==='cut'&&!maskOpaque?'destination-out':maskOpaque?'multiply':'source-over';
  // 画像の比率が違うときは、出力いっぱいに広げて合わせる
  g.drawImage(m.el,0,0,width,height);g.globalCompositeOperation='source-over';
 }
 function compose(g,transparent){
  const m=moment(),src=engine.render(state,m),matte=output==='matte'&&!transparent,plain=output==='normal'||transparent;
  g.globalCompositeOperation='source-over';g.globalAlpha=1;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.clearRect(0,0,width,height);
  if(!matte&&!transparent){g.fillStyle=output==='normal'?state.background:'#000';g.fillRect(0,0,width,height)}
  const put=()=>{
   if(state.mirror==='off'){g.drawImage(src,0,0,width,height);return}
   const half=width/2,sw=src.width/2;g.drawImage(src,0,0,sw,src.height,0,0,half,height);g.save();g.translate(width,0);g.scale(-1,1);g.drawImage(src,0,0,sw,src.height,0,0,half,height);g.restore();
  };
  put();
  if(state.glow>0&&(plain||matte)){
   let from=src;
   small.forEach(([c,k],i)=>{const w=Math.max(2,width>>i+1),h=Math.max(2,height>>i+1);if(c.width!==w||c.height!==h){c.width=w;c.height=h}k.globalCompositeOperation='copy';k.imageSmoothingQuality='high';
    if(i===0&&state.mirror!=='off'){k.globalCompositeOperation='source-over';k.clearRect(0,0,w,h);k.drawImage(src,0,0,src.width/2,src.height,0,0,w/2,h);k.save();k.translate(w,0);k.scale(-1,1);k.drawImage(src,0,0,src.width/2,src.height,0,0,w/2,h);k.restore()}else k.drawImage(from,0,0,w,h);from=c});
   g.globalCompositeOperation='lighter';
   small.forEach(([c],i)=>{const a=state.glow*Math.exp(-((i-state.glowSize*1.6)**2)/3.2)*.5;for(let left=a;left>.004;left-=1){g.globalAlpha=Math.min(1,left);g.drawImage(c,0,0,width,height)}});
   g.globalAlpha=1;g.globalCompositeOperation='source-over';
  }
  if(matte){g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,width,height);g.globalCompositeOperation='destination-over';g.fillStyle='#000';g.fillRect(0,0,width,height);g.globalCompositeOperation='source-over'}
  overlay(g);
  if(state.mask==='cut'&&!transparent&&sources.building&&!maskOpaque){g.globalCompositeOperation='destination-over';g.fillStyle=output==='normal'?state.background:'#000';g.fillRect(0,0,width,height);g.globalCompositeOperation='source-over'}
 }
 function draw(){
  compose(ctx,false);dirty=false;const n=total();
  if(n<Infinity){$('frame').value=Math.floor(frame);$('frame-value').textContent=`${(frame/FPS).toFixed(2)} / ${(n/FPS).toFixed(2)} 秒`}
 }
 // ---------- 録画 ----------
 const fileName=()=>`${spec.file}-${look}${output==='normal'?'':'-'+output}`;
 const studio=createStudio({canvas,filename:{toString:fileName},canRecord:()=>!!engine&&!failed&&!sequence,size:()=>({width,height}),quality:1.7,
  frameLimit:()=>exporting?total():Infinity,
  async prepareFrame(i){if(i===0){restart();wasRecording=true}else advance(1);await syncMedia()},
  beforeFrame(){if(!failed)draw()}});
 // ---------- 大きさ ----------
 function applySize(){
  let [,w,h]=SIZES[state.size];
  if(state.size==='image'){const b=sources.building;if(b){const k=Math.min(1,4096/b.w,2304/b.h,Math.sqrt(8294400/(b.w*b.h)));w=Math.floor(b.w*k/2)*2;h=Math.floor(b.h*k/2)*2}else{w=1920;h=1080}}
  if(w===width&&h===height)return;width=canvas.width=alphaCanvas.width=w;height=canvas.height=alphaCanvas.height=h;
  $('af-preview').style.setProperty('--ratio',w/h);document.querySelector('.af-output').textContent=`OUTPUT: ${w}×${h}px / ${FPS} FPS`;$('spec-size').textContent=`${w} × ${h}`;engine?.resize?.(w,h);studio.resize();dirty=true;
 }
 // ---------- 部品 ----------
 const button=(label,run)=>el('button',{type:'button',onclick:run},...[label].flat());
 const keycap=k=>el('span',{className:'af-key',textContent:k});
 function build(item,root){
  const box=el('div',{className:'af-control'});let update=()=>{};
  if(item.type==='range'){
   const id='set-'+item.key;box.append(el('label',{htmlFor:id},item.label,el('output',{id:id+'-value'})),el('input',{id,type:'range',min:item.min,max:item.max,step:item.step,value:state[item.key]}));root.append(box);
   bindRange(id,v=>{if(ready)set({[item.key]:v})},item.format);update=()=>{$(id).value=state[item.key];$(id+'-value').textContent=item.format(state[item.key])};
  }else if(item.type==='choice'){
   const grid=el('div',{className:'wb-grid'});grid.style.setProperty('--cols',item.cols);box.append(el('div',{className:'af-row',textContent:item.label}),grid);
   const list=Object.entries(item.items).map(([v,label])=>{const b=button(label,()=>{if(['play','size'].includes(item.key)&&busy()){toast('書き出しが終わってから切り替えてください');return}set({[item.key]:typeof DEFAULTS[item.key]==='number'?Number(v):v});if(item.key==='play'||item.restart)restart()});b.dataset.value=v;grid.append(b);return b});
   update=()=>{for(const b of list)b.setAttribute('aria-pressed',String(b.dataset.value===String(state[item.key])))};
  }else if(item.type==='toggle'){
   const b=button('',()=>set({[item.key]:!state[item.key]}));b.style.width='100%';box.append(b);update=()=>{b.textContent=`${item.label}：${state[item.key]?'ON':'OFF'}`;b.setAttribute('aria-pressed',String(state[item.key]))};
  }else if(item.type==='palette'||item.type==='color'){
   box.id='col-'+item.key;root.append(box);const onChange=v=>{state[item.key]=v;if(ready)refresh()};
   pickers[item.key]=item.type==='palette'?bindPalette(box,{colors:state[item.key],label:item.label,max:item.max,onChange}):bindColor(box,{value:state[item.key],label:item.label,onChange,presets:item.presets||[]});
  }else if(item.type==='note'){
   box.className='';const p=el('p',{className:'af-note'});p.style.margin='0 0 9px';box.append(p);update=()=>{p.textContent=typeof item.text==='function'?item.text(state,api):item.text};
  }else if(item.type==='action'){
   const b=button(item.label,()=>item.run(api));b.style.width='100%';box.append(b);
  }else if(item.type==='text'){
   const input=el('input',{className:'wb-text',type:'text',maxLength:item.max,spellcheck:false,autocomplete:'off',ariaLabel:item.label});
   box.append(el('div',{className:'af-row',textContent:item.label}),input);if(item.hint)box.append(el('p',{className:'af-note',textContent:item.hint}));
   input.addEventListener('input',()=>{state[item.key]=input.value;refresh()});update=()=>{if(document.activeElement!==input)input.value=state[item.key];input.setAttribute('aria-invalid',String(!!item.invalid?.(state)))};
  }else if(item.type==='media'){
   const file=el('input',{type:'file',className:'wb-file',accept:item.accept||(item.video?'image/*,video/*':'image/*')}),pick=button('読み込む',()=>file.click()),clear=button('外す',()=>setSource(item.key,null)),name=el('p',{className:'af-note'});
   file.onchange=()=>{if(file.files[0])void load(item,file.files[0]);file.value=''};box.append(el('div',{className:'af-row',textContent:item.label}));const row=el('div',{className:'af-buttons'},pick,clear);row.style.marginTop='9px';if(item.sample)row.append(button('見本',()=>setSource(item.key,item.sample())));box.append(row,name,file);
   update=()=>{const s=sources[item.key];clear.disabled=!s;name.textContent=s?`${s.name}（${s.w}×${s.h}）`:item.hint};
  }
  if(!box.parentNode)root.append(box);controls.push({item,box,update});
 }
 const section=(title,items)=>{const s=el('section',{className:'af-section'},el('h2',{className:'af-section-title',textContent:title}));$('settings').insertBefore(s,$('view-section'));for(const i of items)build(i,s);return s};
 // ---------- 画像・動画の読み込み（ブラウザの中だけで処理） ----------
 function setSource(key,s){
  const old=sources[key];if(old?.url){URL.revokeObjectURL(old.url);old.el.pause?.()}
  if(s instanceof HTMLCanvasElement)s={el:s,w:s.width,h:s.height,name:'見本'};
  sources[key]=s?{version:(old?.version||0)+1,...s}:null;if(!s&&old)sources[key]=null;
  if(key==='building'){
   maskOpaque=false;if(s){const c=el('canvas',{width:64,height:64}),g=c.getContext('2d');g.drawImage(s.el,0,0,64,64);const d=g.getImageData(0,0,64,64).data;maskOpaque=true;for(let i=3;i<d.length;i+=4)if(d[i]<250){maskOpaque=false;break}}
   width=width&&state.size==='image'?0:width;applySize();
  }
  engine?.source?.(key,sources[key],state);refresh();
 }
 async function load(item,file){
  if(busy()){toast('書き出しが終わってから読み込んでください');return}
  try{
   if(item.read){const s=await item.read(file);setSource(item.key,{w:0,h:0,...s,name:file.name});return}
   if(file.type.startsWith('video/')&&item.video){
    const url=URL.createObjectURL(file),v=el('video',{src:url,muted:true,loop:true,playsInline:true});
    await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=()=>no(Error('この動画は、このブラウザで再生できません。H.264のMP4などでお試しください。'))});
    if(!paused)await v.play().catch(()=>{});setSource(item.key,{el:v,w:v.videoWidth,h:v.videoHeight,video:true,url,name:file.name});
   }else{
    const url=URL.createObjectURL(file),img=new Image;img.src=url;try{await img.decode()}catch{throw Error('この画像は読み込めませんでした。PNGかJPEGでお試しください。')}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}
    const iw=img.naturalWidth||1920,ih=img.naturalHeight||1080,k=Math.min(1,4096/Math.max(iw,ih)),c=el('canvas',{width:Math.round(iw*k),height:Math.round(ih*k)});c.getContext('2d').drawImage(img,0,0,c.width,c.height);setSource(item.key,{el:c,w:c.width,h:c.height,name:file.name});
   }
   toast(`「${file.name}」を読み込みました`);
  }catch(e){toast(e.message||'読み込めませんでした')}
 }
 // ---------- 画面の組み立て ----------
 const lookIds=Object.keys(spec.looks),keep=['play','loopSec','inSec','holdSec','outSec','background','mask','size','seed',...(spec.keep||[])];
 const lookOf=id=>{const s={...structuredClone(DEFAULTS),...structuredClone(spec.looks[id][1])};for(const k of keep)if(!(k in spec.looks[id][1]))delete s[k];return s};
 const colorKey=spec.colorKey||'colors',looksSection=section('見本から選ぶ',[]);
 {const row=el('div',{className:'af-row'},'見本 ',keycap('1–9・V'),button(['おまかせ ',keycap('N')],()=>{if(!busy())shuffle()})),grid=el('div',{className:'wb-grid'});grid.style.setProperty('--cols',2);
  lookIds.forEach((id,i)=>{const b=button([swatch(spec.looks[id][1][colorKey]||DEFAULTS[colorKey]||['#888']),spec.looks[id][0]],()=>pickLook(id));b.className='wb-look';b.dataset.value=id;if(i<9)b.title='キー '+(i+1);grid.append(b)});
  looksSection.append(el('div',{className:'af-control'},row,grid));controls.push({item:{},box:looksSection,update(){for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.value===look))}})}
 const pickLook=id=>{look=id;apply(lookOf(id));if(spec.sim)restart()};
 for(const [title,items] of spec.sections)section(title,items);
 if(spec.camera){const last=section('カメラ',[
  note('プレビューをドラッグ：回転　/　ホイール・ピンチ：寄り引き　/　右ドラッグ・Shift＋ドラッグ：移動'),
  {type:'views'},range('dist','距離',spec.camera.min||2,spec.camera.max||40,.1,fmt.f1),
  choice('autoCam','自動カメラ',{off:'なし',turn:'一周',sway:'揺れ',push:'寄る'},4),range('camSec','1往復・1周の時間',4,60,1,fmt.sec,s=>s.autoCam!=='off'),range('camAmp','動きの大きさ',5,80,1,String,s=>['sway','push'].includes(s.autoCam))]),grid=el('div',{className:'wb-grid'});grid.style.setProperty('--cols',4);for(const [n,y,p] of [['正面',0,0],['斜め',35,25],['真上',0,88],['見上げ',0,-35]])grid.append(button(n,()=>set({yaw:y,pitch:p,panX:0,panY:0})));last.querySelectorAll('.af-control')[0].append(el('div',{className:'af-row',textContent:'アングル'}),grid)}
 if(spec.themes){
  const s=section('配色',[]),grid=el('div',{className:'wb-grid'});grid.style.setProperty('--cols',6);
  spec.themes.forEach(([name,change],i)=>{const b=button(swatch(change[colorKey]),()=>setTheme(i));b.title=b.ariaLabel=name;grid.append(b)});s.append(el('div',{className:'af-control'},el('div',{className:'af-row'},'配色プリセット ',keycap('C')),grid));for(const i of spec.colorItems||[palette('colors','作品の配色')])build(i,s);
 }
 section('仕上げ・背景',[range('glow','グロー（光のにじみ）',0,2,.05,fmt.or0(fmt.f2)),range('glowSize','グローの広がり',0,2.5,.1,fmt.f1,s=>s.glow>0),choice('mirror','左右対称',{off:'なし',on:'左半分を右へ映す'},2),
  {...color('background','背景色 (Background)'),presets:[{label:'黒',value:'#000000'},{label:'グリーン',value:'#00FF00'},{label:'標準GB',value:'#00B140'},{label:'ブルー',value:'#0000FF'}]}]);
 if(spec.building!==false)section('建物の画像（Black・Nothing）',[
  {...media('building','建物の透過PNG',{video:false,hint:'窓や外側を黒く塗った透過画像を重ねます。画像は外部に送信しません。'}),sample:()=>{if(busy())return sources.building||null;return sampleBuilding(1920,1080)}},
  choice('mask','黒い部分',{black:'黒を重ねる',cut:'切り抜く',off:'重ねない'},3),...(spec.buildingItems||[])]);
 const playSection=section('再生・書き出し',[...(Object.keys(plays).length>1?[choice('play','再生のしかた',plays,Object.keys(plays).length)]:[]),...(spec.playItems||[range('loopSec','1周の長さ',3,30,1,fmt.sec,s=>s.play==='loop'),range('inSec','登場の時間',0,10,.1,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,20,.1,fmt.sec,s=>s.play==='once'),range('outSec','退場の時間',0,10,.1,fmt.sec,s=>s.play==='once')])]);
 {const s=playSection;s.insertAdjacentHTML('beforeend',`<div id="frame-box" class="af-control"><label for="frame">再生位置<output id="frame-value"></output></label><input id="frame" type="range" min="0" max="300" step="1" value="0"></div>`);
  s.append(el('div',{className:'af-control af-buttons'},button(['最初から ',keycap('T')],()=>{if(!busy())restart()}),el('button',{type:'button',id:'pause',onclick:()=>{if(!busy())setPaused(!paused)}})));
  const box=el('div',{className:'af-control',id:'export-box'}),grid=el('div',{className:'wb-grid'});grid.style.setProperty('--cols',1);grid.append(el('button',{type:'button',id:'mp4-export',textContent:'この長さをMP4で書き出す',onclick(){if(busy()||$('af-record').disabled){toast('今は書き出しを開始できません');return}exporting=true;studio.start();if(!studio.active())exporting=false}}),el('button',{type:'button',id:'seq-export',onclick:()=>void exportSequence()}));box.append(grid,el('p',{className:'af-note',textContent:'透過PNG連番は背景なしで、After Effectsにそのまま重ねられます。'}));s.append(box)}
 {const s=section('出力',[choice('size','サイズ',Object.fromEntries(Object.entries(SIZES).filter(([k])=>k!=='image'||spec.building!==false).map(([k,v])=>[k,v[0]])),2)]),grid=el('div',{className:'wb-grid'}),p=el('p',{className:'af-note'});grid.style.setProperty('--cols',2);
  for(const [v,label] of Object.entries(outputs)){const b=button(label,()=>setOutput(v));b.dataset.value=v;grid.append(b)}s.append(el('div',{className:'af-control'},el('div',{className:'af-row'},'出力する素材 ',keycap('M')),grid,p));
  controls.push({item:{},box:s,update(){for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.value===output));p.textContent=output==='normal'?'背景色の上に作品を描きます。':output==='matte'?'作品がある所が白くなります。設定を変えずに「通常」（黒背景）と1本ずつ録画すると、ルミナンスマットで合成できます。':spec.outputs[output][1]}});
  s.append(el('div',{className:'af-control af-buttons'},button('透過PNG保存',async()=>{if(busy()||failed)return;save(await alphaBlob(),`${fileName()}-alpha-${stamp()}.png`);studio.setStatus('背景なしの透過PNGを保存しました。')}),button('セーフ枠',e=>{guide=!guide;$('guide').hidden=!guide;e.currentTarget.setAttribute('aria-pressed',guide)})))}
 {const s=section('お気に入り・設定ファイル',[]),file=el('input',{type:'file',className:'wb-file',accept:'.json,application/json'}),list=el('div',{className:'wb-favs',id:'favs'}),b=button('今の設定を保存',()=>{const l=favs();if(l.length>=20){toast('保存できるのは20件までです');return}l.unshift({look,...state});if(putFavs(l)){renderFavs();toast('お気に入りに保存しました')}});b.style.width='100%';b.style.marginTop='9px';
  file.onchange=async()=>{try{const v=JSON.parse(await file.files[0].text());if(v.work!==spec.no)throw 0;if(busy())return;restore(v.state)}catch{toast('この作品の設定ファイルではありません')}file.value=''};
  s.append(el('div',{className:'af-control'},el('div',{className:'af-row'},'保存した設定 ',el('output',{id:'fav-count'})),b,list),el('div',{className:'af-control af-buttons'},button('設定を書き出す',()=>save(new Blob([JSON.stringify({work:spec.no,title:spec.title,state:{look,...state}},null,1)],{type:'application/json'}),`${spec.file}-settings-${stamp()}.json`)),button('設定を読み込む',()=>file.click()),file),el('div',{className:'af-control af-buttons'},button(['初期値に戻す ',keycap('R')],()=>{if(!busy())reset()}),button(['シード変更 ',keycap('S')],()=>{if(!busy())reseed()})))}
 // ---------- 状態 ----------
 function refresh(){
  for(const {item,box,update} of controls){if(item.when)box.hidden=!item.when(state,api);update()}
  applySize();const n=total(),ends=n<Infinity;$('frame-box').hidden=!ends||!!spec.sim;$('export-box').hidden=!ends;if(ends)$('frame').max=n-1;
  $('seq-export').textContent=sequence?`中止する（${sequence.done} / ${sequence.total}）`:'この長さを透過PNG連番（ZIP）で書き出す';
  $('pause').innerHTML=`${paused?'再生':'一時停止'} <span class="af-key">P</span>`;dirty=true;
 }
 const set=change=>{Object.assign(state,change);refresh();engine?.changed?.(state,Object.keys(change))};
 function apply(change){ready=false;Object.assign(state,structuredClone(change));for(const [k,p] of Object.entries(pickers))p.set([state[k]].flat());ready=true;refresh();engine?.changed?.(state,Object.keys(change))}
 const setTheme=i=>apply(spec.themes[i][1]),themeIndex=()=>spec.themes.findIndex(t=>Object.entries(t[1]).every(([k,v])=>String(state[k])===String(v)));
 const setOutput=v=>{output=v;refresh()},reseed=()=>{set({seed:1+Math.floor(Math.random()*99999)});if(spec.sim)restart();toast('シードを変えて作り直しました')};
 function setPaused(v){paused=v;for(const s of Object.values(sources))if(s?.video)v?s.el.pause():s.el.play().catch(()=>{});refresh()}
 function reset(){guide=false;$('guide').hidden=true;output='normal';look=lookIds[0];apply(DEFAULTS);restart();toast('初期値に戻しました')}
 const items=()=>controls.map(c=>c.item).filter(i=>i.key);
 function shuffle(){
  const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(lookIds),next={...lookOf(id),...(spec.themes?pick(spec.themes)[1]:{}),seed:1+Math.floor(Math.random()*99999)};
  for(const i of items())if((spec.vary||[]).includes(i.key)){
   if(i.type==='range'){const v=(next[i.key]??state[i.key])+(Math.random()-.5)*.4*(i.max-i.min);next[i.key]=+clamp(Math.round((v-i.min)/i.step)*i.step+i.min,i.min,i.max).toFixed(4)}
   if(i.type==='choice'&&Math.random()<.5)next[i.key]=typeof DEFAULTS[i.key]==='number'?Number(pick(Object.keys(i.items))):pick(Object.keys(i.items));
  }
  look=id;apply(next);if(spec.sim)restart();toast(`「${spec.looks[id][0]}」をもとに作りました`);
 }
 // ---------- 透過PNG ----------
 function alphaBlob(){const was=output;output='normal';compose(alphaCtx,true);output=was;dirty=true;return new Promise((ok,no)=>alphaCanvas.toBlob(b=>b?ok(b):no(Error('PNGを生成できませんでした。')),'image/png'))}
 async function exportSequence(){
  if(sequence){sequence.stop=true;return}
  if(failed||busy()){toast('今は書き出しを開始できません');return}
  const job=sequence={done:0,total:total(),stop:false},files=[],name=`${spec.file}-${look}-alpha`;let bytes=0;
  const locked=[...document.querySelectorAll('.af-settings button,.af-settings input')].filter(e=>e.id!=='seq-export'&&!e.disabled);for(const e of locked)e.disabled=true;studio.refresh();
  try{
   restart();
   for(let i=0;i<job.total&&!job.stop&&!failed;i++){
    if(i)advance(1);await syncMedia();const b=await alphaBlob();bytes+=b.size;files.push([`${name}/${name}_${String(i).padStart(5,'0')}.png`,b]);
    if(bytes>3.5e9)throw Error('ZIPが大きくなりすぎるため中止しました。長さを短くしてください。');
    job.done=i+1;$('seq-export').textContent=`中止する（${job.done} / ${job.total}）`;await new Promise(r=>setTimeout(r));
   }
   if(failed)throw Error('描画が中断されたため、書き出せませんでした。');
   if(job.stop)studio.setStatus('透過PNG連番の書き出しを中止しました。');else{studio.setStatus('ZIPにまとめています…');save(await makeZip(files),`${name}-${stamp()}.zip`);studio.setStatus(`${job.total}コマの透過PNG連番を保存しました（30fps）。`)}
  }catch(e){studio.setStatus(e.message||String(e))}
  sequence=null;for(const e of locked)e.disabled=false;for(const s of Object.values(sources))if(s?.video)s.el.play().catch(()=>{});studio.refresh();refresh();
 }
 // ---------- お気に入り ----------
 const FAV=`artfactory_${spec.no}_favorites`,favs=()=>{try{const v=JSON.parse(localStorage.getItem(FAV));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}},putFavs=l=>{try{localStorage.setItem(FAV,JSON.stringify(l));return true}catch{toast('このブラウザには保存できませんでした');return false}};
 // 古い・壊れたデータからも、使える値だけを取り出す
 function clean(v){
  const out=structuredClone(DEFAULTS);
  for(const i of items()){const x=v[i.key];
   if(i.type==='range'){if(Number.isFinite(x))out[i.key]=clamp(x,i.min,i.max)}
   else if(i.type==='choice'){if(Object.hasOwn(i.items,String(x)))out[i.key]=typeof DEFAULTS[i.key]==='number'?Number(x):String(x)}
   else if(i.type==='toggle'){if(typeof x==='boolean')out[i.key]=x}
   else if(i.type==='text'){if(typeof x==='string')out[i.key]=x.slice(0,i.max)}
   else if(i.type==='palette'){if(Array.isArray(x)&&x.length&&x.length<=i.max&&x.every(normalizeHex))out[i.key]=x.map(normalizeHex)}
   else if(i.type==='color'){if(typeof x==='string'&&normalizeHex(x))out[i.key]=normalizeHex(x)}}
  for(const k of ['seed','yaw','pitch','panX','panY'])if(k in out&&Number.isFinite(v[k]))out[k]=v[k];
  return out;
 }
 function restore(v){look=Object.hasOwn(spec.looks,String(v.look))?v.look:lookIds[0];apply(clean(v));restart();toast('設定を復元しました')}
 function renderFavs(){const l=favs();$('fav-count').textContent=`${l.length} / 20`;$('favs').replaceChildren(...l.map((v,i)=>el('div',{className:'wb-fav'},button([swatch(clean(v)[colorKey]||['#888']),`${spec.looks[v.look]?.[0]||'設定'}（シード ${Number(v.seed)||1}）`],()=>{if(!busy())restore(v)}),button('×',()=>{const n=favs();n.splice(i,1);putFavs(n);renderFavs()}))))}
 // ---------- 操作 ----------
 $('frame').addEventListener('input',e=>{if(busy())return;paused=true;frame=Number(e.target.value);refresh()});
 addEventListener('keydown',e=>{
  if(!isShortcut(e)||sequence)return;const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code),next=(l,v)=>l[(l.indexOf(v)+(e.shiftKey?l.length-1:1))%l.length];
  if(recording())return;
  if(n){if(lookIds[n[1]-1])pickLook(lookIds[n[1]-1])}else if(e.code==='KeyV')pickLook(next(lookIds,look));else if(e.code==='KeyC'&&spec.themes)setTheme((themeIndex()+1)%spec.themes.length);else if(e.code==='KeyM')setOutput(next(Object.keys(outputs),output));
  else if(e.code==='KeyS')reseed();else if(e.code==='KeyN')shuffle();else if(e.code==='KeyR')reset();else if(e.code==='KeyT')restart();else if(e.code==='KeyP')setPaused(!paused);
 });
 const at=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]},pointers=new Map;let pinch=0;
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;if(!spec.camera&&!sequence)engine?.pointer?.('down',...at(e),state)});
 canvas.addEventListener('pointermove',e=>{
  const p=pointers.get(e.pointerId);if(!p||sequence)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(!spec.camera){engine?.pointer?.('move',...at(e),state);dirty=true;return}
  if(pointers.size>1){const [a,b]=[...pointers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;return}
  const h=canvas.clientHeight;if(e.buttons&2||e.shiftKey){const k=state.dist*.73/h;set({panX:state.panX-dx*k,panY:state.panY+dy*k})}else set({yaw:state.yaw-dx/h*180,pitch:clamp(state.pitch+dy/h*180,-88,88)});
 });
 for(const n of ['pointerup','pointercancel'])canvas.addEventListener(n,e=>{pointers.delete(e.pointerId);if(!spec.camera)engine?.pointer?.('up',...at(e),state)});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 const zoom=k=>set({dist:clamp(state.dist*k,spec.camera.min||2,spec.camera.max||40)});
 if(spec.camera)canvas.addEventListener('wheel',e=>{e.preventDefault();if(!sequence)zoom(Math.exp(clamp(e.deltaY,-100,100)*.0012))},{passive:false});
 // 画像の入れ物へ直接ドロップする
 const first=()=>controls.map(c=>c.item).find(i=>i.type==='media'),stage=$('af-stage');
 stage.addEventListener('dragover',e=>{e.preventDefault();stage.classList.add('wb-drop')});stage.addEventListener('dragleave',()=>stage.classList.remove('wb-drop'));
 stage.addEventListener('drop',e=>{e.preventDefault();stage.classList.remove('wb-drop');const f=e.dataTransfer.files[0],i=first();if(f&&i)void load(i,f)});

 const api={state,sources,set,apply,restart,toast,setSource,draw,get frame(){return frame},get width(){return width},get height(){return height},
  // 動作確認用：指定のコマまで進めて描く（表示の更新は止めて使う）
  goto(n){paused=true;if(spec.sim){restart();paused=true;for(let i=0;i<n;i++){frame++;engine.step(state,moment())}}else frame=n;draw();refresh();dirty=false},pickLook,setOutput,get failed(){return failed}};
 ready=true;applySize();
 try{engine=spec.engine(api);engine.resize?.(width,height);engine.canvas?.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('描画が中断されました。'));studio.refresh()});engine.reset?.(state)}catch(e){fail(e)}
 api.engine=engine;refresh();renderFavs();studio.refresh();
 let last=performance.now(),acc=0;
 requestAnimationFrame(function loop(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(!failed&&engine&&!sequence&&!recording()){
   try{
    if(wasRecording){wasRecording=false;exporting=false;if(!paused)for(const s of Object.values(sources))if(s?.video)s.el.play().catch(()=>{})}
    if(!paused){if(spec.sim){acc+=dt*FPS;const n=Math.min(2,Math.floor(acc));acc=Math.min(1,acc-n);if(n)advance(n)}else advance(dt*FPS);for(const s of Object.values(sources))if(s?.video){s.version++;dirty=true}}
    if(dirty)draw();
   }catch(e){fail(e);studio.refresh()}
  }
  requestAnimationFrame(loop);
 });
 globalThis.workbench=api;return api;
}
