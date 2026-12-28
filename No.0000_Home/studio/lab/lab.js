// 数理・シミュレーション系の作品で共通の制作画面。
// 作品は「見本・設定項目・エンジン」だけを渡し、画面づくり、再生、書き出し、自動変化、音楽連動、建物画像、お気に入りをここで受け持つ。
// 録画そのものは共通の studio.js を使う。
import {createStudio,bindPalette,bindColor,isShortcut,normalizeHex,hexToRgb} from '../studio.js?v=20261228-3';
import {createKit,createPost,cameraMatrices} from './gl.js?v=20261229-6';
import {parseFormula} from './formula.js?v=20261229-6';
import {makeZip} from './zip.js?v=20261229-6';
export * from './gl.js?v=20261229-6';
export * from './formula.js?v=20261229-6';

export const FPS=30;
const $=id=>document.getElementById(id);
export const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))if(k in e&&k!=='style')e[k]=v;else e.setAttribute(k,v);e.append(...kids.flat().filter(x=>x!==null&&x!==undefined));return e};
export function rng(seed){let a=seed*2654435761>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const fmt={x:v=>v.toFixed(2)+'x',pct:v=>Math.round(v*100)+'%',deg:v=>Math.round(v)+'°',sec:v=>v+' 秒',f1:v=>v.toFixed(1),f2:v=>v.toFixed(2),f3:v=>v.toFixed(3),f4:v=>v.toFixed(4),int:v=>Math.round(v).toLocaleString('ja-JP'),off:(f,z='なし')=>v=>v?f(v):z};
export const THEMES=[
 ['氷河',['#02060F','#0B3C6F','#2FA8E0','#E8FBFF']],['溶岩',['#0A0202','#7A1206','#FF5A1F','#FFE9A8']],['ネオン',['#07020F','#5B1AFF','#FF2E9A','#6CF6FF']],['金',['#0A0703','#6B4312','#E0A63A','#FFF3CC']],
 ['珊瑚',['#071018','#0E5E6F','#FF7A6B','#FFE6D5']],['森',['#030A06','#0F5132','#6FCF7A','#F2FFD9']],['紫水晶',['#07040E','#3C1D7A','#A66BFF','#F6E8FF']],['オーロラ',['#020910','#0A7D78','#52F2A0','#C78BFF']],
 ['白黒',['#000000','#4A4A4A','#FFFFFF']],['藍と朱',['#050A18','#17408B','#E8E4D8','#E0452F']],['桜',['#12060C','#8C2F54','#FF9EBB','#FFF4F6']],['虹',['#FF3B5C','#FFB13B','#5BE36B','#3BC4FF','#8A5BFF','#FF5BD6']]
];
const SIZES={hd:['1920×1080',1920,1080],uhd:['3840×2160',3840,2160],wide:['3840×1080',3840,1080],tall:['1080×1920',1080,1920],square:['1080×1080',1080,1080],image:['建物画像と同じ',0,0]};
const OUTPUTS={normal:'通常',matte:'白黒マット'};
const CAMS=[['正面',0,0],['斜め上',.45,.5],['真上',0,1.55],['見上げ',-.3,-.45]];
const BASE={look:'',seed:1,theme:-1,background:'#000000',gain:1,bloom:.6,bloomSize:.6,kaleido:0,play:'endless',lenSec:10,fadeIn:0,fadeOut:0,warm:0,recFrom:'start',size:'hd',output:'normal',maskUse:'off',cam:{yaw:0,pitch:0,dist:5},fov:40,autoCam:'off',camSec:20,camAmt:.4,speed:1,mods:[],bpm:120};
const SHAPES={once:'行き切り',back:'往復',beat:'拍で跳ねる',low:'曲の低音',mid:'曲の中音',high:'曲の高音',level:'曲の音量'};

export function createLab(spec){
 const D={...structuredClone(BASE),...structuredClone(spec.defaults)};
 const state=structuredClone(D),live={...state};   // state=画面の設定、live=自動変化をかけた後の値
 const images={};                                   // 読み込んだ画像（保存しない）
 let kit,post,engine,studio,failed=false,ready=false,paused=false,guide=false,frame=0,dirty=true,job=null,exporting=false,music=null,player=null,warming=0,maskTex=null,copyT=[],busyUI=false;
 const items=new Map,binders=[],shows=[];
 const api={state,live,items,images,onRefresh:f=>binders.push(f)};

 // ---------- 画面 ----------
 document.body.className='af-studio';
 document.title=spec.name+' | Art Factory';
 const root=el('div',{className:'af-workspace'});root.innerHTML=`
<main class="af-left"><header class="af-bar"><a class="af-home" href="../No.0000_Home/">← ART FACTORY</a><div class="af-title">${spec.name} <small>No.${spec.no}</small></div><div class="af-output"></div><div id="af-codec" class="af-codec">MP4 · 確認中</div></header>
<div id="af-stage" class="af-stage"><div id="af-preview" class="af-preview"><canvas id="canvas" width="1920" height="1080" aria-label="${spec.name}のプレビュー"></canvas><div id="lab-guide" hidden><i></i><i></i><b></b></div><div id="lab-toast" class="af-hint" role="status" style="opacity:0"></div><div id="lab-fail" class="af-overlay" hidden><h2>描画を開始できませんでした</h2><p id="lab-fail-text"></p></div></div></div></main>
<aside id="af-console" class="af-console" aria-label="制作コンソール"><section class="af-rec"><div class="af-rec-heading">RECORDING CONSOLE <span id="af-state" class="af-badge" role="status">CHECKING</span></div><div class="af-clock"><div><small>ELAPSED TIME (SEC)</small><output id="af-time" class="af-time">00.00</output></div><div class="af-spec"><span>1920 × 1080</span><span>30 FPS / MP4</span></div></div><button id="af-record" class="af-record" type="button" disabled>● 録画開始 (SPACE)</button><p class="af-note">作品canvasのみ録画。UI・カーソルは映り込みません。</p><p id="af-status" class="af-status" role="status"></p></section><div class="af-settings" id="lab-settings"></div></aside>`;
 document.body.append(root);
 const canvas=$('canvas');
 let toastTimer=0;const toast=t=>{const e=$('lab-toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.style.opacity=0,3000)};
 function fail(e){console.error(e);failed=true;$('lab-fail').hidden=false;$('lab-fail-text').textContent=(e?.message||e)+'　ブラウザのハードウェアアクセラレーション（WebGL）を有効にして、再読み込みしてください。';studio?.refresh()}
 const swatch=c=>{const s=el('span',{className:'lab-swatch'});s.style.background=c.length>1?`linear-gradient(135deg,${c})`:c[0];return s};
 const recording=()=>$('af-console').dataset.state==='recording';
 const busy=()=>studio.active()||!!job;
 const key=k=>el('span',{className:'af-key',textContent:k});

 // ---------- 設定項目 ----------
 function set(change,{restart=false}={}){Object.assign(state,change);if(ready)refresh();if(restart)api.restart()}
 function control(it){
  const box=el('div',{className:'af-control'}),id='p-'+it.k;
  if(it.k)items.set(it.k,it);
  if(it.show)shows.push(()=>{box.hidden=!it.show(state)});
  const changed=()=>{engine?.changed?.(it.k);if(it.reset&&!recording())api.restart()};
  if(it.note!==undefined){box.append(el('p',{className:'af-note',style:'margin:0'}));binders.push(()=>{box.firstChild.textContent=typeof it.note==='function'?it.note(state):it.note});return box}
  if(it.buttons){const g=el('div',{className:'lab-grid',style:`--cols:${it.cols||it.buttons.length};margin-top:${it.label?9:0}px`});if(it.label)box.append(el('div',{className:'af-row',textContent:it.label}));for(const [t,fn] of it.buttons)g.append(el('button',{type:'button',onclick:()=>{if(!job)fn(api)}},t));box.append(g);return box}
  if(it.custom){it.custom(box,api);return box}
  if(it.shape){shapeControl(box,it,changed);return box}
  if(it.palette||it.color){
   box.id=id;const opt={label:it.label,onChange:v=>{state[it.k]=v;if(ready){refresh();engine?.changed?.(it.k)}}};
   const c=it.palette?bindPalette(box,{...opt,colors:state[it.k],max:it.max||6}):bindColor(box,{...opt,value:state[it.k],presets:it.presets||[]});
   let now=JSON.stringify(state[it.k]);binders.push(()=>{const j=JSON.stringify([c.get()].flat()),s=JSON.stringify([state[it.k]].flat());if(j!==s)c.set(JSON.parse(s))});return box}
  if(it.toggle){const b=el('button',{type:'button',onclick:()=>{set({[it.k]:!state[it.k]});changed()}});box.append(el('div',{className:'lab-grid',style:'--cols:1;margin-top:0'},b));binders.push(()=>{b.textContent=`${it.label}：${state[it.k]?'ON':'OFF'}`;b.setAttribute('aria-pressed',String(!!state[it.k]))});return box}
  if(it.opts){
   const g=el('div',{className:'lab-grid',style:`--cols:${it.cols||3}`});box.append(el('div',{className:'af-row',textContent:it.label}),g);
   for(const [v,t] of Object.entries(it.opts)){const b=el('button',{type:'button',textContent:t,onclick:()=>{if(it.lock&&busy()){toast('書き出しが終わってから切り替えてください');return}set({[it.k]:typeof D[it.k]==='number'?+v:v});it.pick?.(state[it.k],api);changed()}});b.dataset.v=v;g.append(b)}
   binders.push(()=>{for(const b of g.children)b.setAttribute('aria-pressed',String(b.dataset.v===String(state[it.k])))});return box}
  if(it.text){
   const input=el('input',{className:'lab-text',id,type:'text',spellcheck:false,autocomplete:'off',maxLength:it.max||300}),err=el('p',{className:'lab-error',role:'status'});
   box.append(el('label',{htmlFor:id,textContent:it.label}),input,err);
   const check=v=>{try{if(it.vars)parseFormula(v,it.vars);it.check?.(v);err.textContent='';input.removeAttribute('aria-invalid');return true}catch(e){err.textContent=e.message;input.setAttribute('aria-invalid','true');return false}};
   let timer=0;input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{if(check(input.value)){state[it.k]=input.value;it.edit?.(api);refresh();changed()}},350)});
   binders.push(()=>{if(document.activeElement!==input&&input.value!==state[it.k]){input.value=state[it.k];check(input.value)}});return box}
  // スライダー
  const input=el('input',{id,type:'range',min:it.min,max:it.max,step:it.step}),out=el('output'),f=it.fmt||String;
  box.append(el('label',{htmlFor:id},it.label,out),input);
  input.addEventListener('input',()=>{set({[it.k]:+input.value});changed()});
  binders.push(()=>{input.value=state[it.k];out.textContent=f(state[it.k])});return box;
 }
 function section(title,list,{show}={}){const s=el('section',{className:'af-section'},el('h2',{className:'af-section-title',textContent:title}),list.map(control));if(show)shows.push(()=>{s.hidden=!show(state)});$('lab-settings').append(s);return s}

 // 画像か文字を1つ持つ項目。lab.shape(k) で描画済みのcanvasを取り出せる
 function shapeControl(box,it,changed){
  const file=el('input',{type:'file',accept:'image/*,.svg',hidden:true}),name=el('output'),text=el('input',{className:'lab-text',type:'text',maxLength:40,placeholder:'文字を入れて使うこともできます','aria-label':it.label+'の文字'});
  const clear=el('button',{type:'button',textContent:'画像を外す',onclick:()=>{delete images[it.k];refresh();changed();if(it.k==='building')buildMask()}});
  box.append(el('div',{className:'af-row'},it.label,name),el('div',{className:'lab-grid',style:'--cols:2'},el('button',{type:'button',textContent:'画像を選ぶ',onclick:()=>file.click()}),clear),file);
  if(it.k!=='building'){box.append(text);text.addEventListener('input',()=>{state[it.k]=text.value;delete images[it.k];refresh();changed()})}
  if(it.hint)box.append(el('p',{className:'af-note',textContent:it.hint}));
  file.onchange=async()=>{const f=file.files[0];file.value='';if(!f)return;try{images[it.k]=await loadImage(f);if(it.k==='building'){if(state.maskUse==='off')state.maskUse='wall';if(state.size==='image')applySize(true);buildMask()}it.loaded?.(api);refresh();changed();toast(f.name+' を読み込みました')}catch{toast('この画像は読み込めませんでした')}};
  binders.push(()=>{name.textContent=images[it.k]?.name||(it.k==='building'?'なし':state[it.k]?'文字':'なし');clear.disabled=!images[it.k];if(document.activeElement!==text)text.value=state[it.k]||''});
 }
 async function loadImage(f){
  const url=URL.createObjectURL(f);try{const i=new Image;i.src=url;await i.decode();let w=i.naturalWidth||1920,h=i.naturalHeight||1080;const s=Math.min(1,4096/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);const c=el('canvas',{width:w,height:h});c.getContext('2d').drawImage(i,0,0,w,h);return {canvas:c,name:f.name}}finally{URL.revokeObjectURL(url)}
 }
 function sampleBuilding(){
  const c=el('canvas',{width:1920,height:1080}),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1920,1080);g.clearRect(150,120,1620,960);g.beginPath();g.moveTo(130,120);g.lineTo(960,20);g.lineTo(1790,120);g.closePath();g.save();g.globalCompositeOperation='destination-out';g.fill();g.restore();
  for(let r=0;r<3;r++)for(let i=0;i<8;i++){if(r===2&&(i===3||i===4))continue;const x=230+i*188,y=190+r*290;g.beginPath();g.roundRect(x,y,110,190,[r===1?55:4,r===1?55:4,4,4]);g.fill()}g.beginPath();g.roundRect(850,760,220,320,[110,110,0,0]);g.fill();
  images.building={canvas:c,name:'見本の建物'};if(state.maskUse==='off')state.maskUse='wall';buildMask();refresh();engine?.changed?.('building');
 }

 // ---------- 画像の下ごしらえ ----------
 // 出力と同じ比率に収めて描く。fit='cover'なら余白なし
 function shapeCanvas(k,w,h,{pad=.12,fit='contain'}={}){
  const c=el('canvas',{width:w,height:h}),g=c.getContext('2d',{willReadFrequently:true}),im=images[k]?.canvas,t=(state[k]||'').trim();
  if(im){const area=1-2*pad,s=(fit==='cover'?Math.max:Math.min)(w*area/im.width,h*area/im.height);g.drawImage(im,(w-im.width*s)/2,(h-im.height*s)/2,im.width*s,im.height*s)}
  else if(t){let px=h*.6;g.font=`900 ${px}px "Hiragino Sans","Noto Sans JP",system-ui,sans-serif`;px=Math.min(px,px*w*(1-2*pad)/g.measureText(t).width);g.font=`900 ${px}px "Hiragino Sans","Noto Sans JP",system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(t,w/2,h/2+px*.04)}
  else return null;return c;
 }
 // 形の濃さ（0〜1）。透過画像は不透明な部分、透過のない画像は明るい部分を形とみなす
 function shapeField(k,w,h,opt){
  const c=shapeCanvas(k,w,h,opt);if(!c)return null;const d=c.getContext('2d').getImageData(0,0,w,h).data,out=new Float32Array(w*h),im=images[k]?.canvas;
  let opaque=true;if(im){const s=im.getContext('2d').getImageData(0,0,im.width,im.height).data;for(let i=3;i<s.length;i+=397*4)if(s[i]<250){opaque=false;break}}else opaque=false;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,a=d[i+3]/255;out[(h-1-y)*w+x]=opaque?a*(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255:a}
  return {data:out,rgba:d,w,h};
 }
 // 建物画像の「黒く塗った所」を1にしたマスク。下から上の順（WebGLの向き）
 function maskField(w,h){
  const im=images.building?.canvas;if(!im)return null;const c=el('canvas',{width:w,height:h}),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,w,h);const d=g.getImageData(0,0,w,h).data,out=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,a=d[i+3]/255,l=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255;out[(h-1-y)*w+x]=a*Math.min(1,Math.max(0,1-(l-.12)*5))}
  return out;
 }
 function buildMask(){
  if(!kit)return;if(maskTex)kit.gl.deleteTexture(maskTex);maskTex=null;const w=canvas.width>>(canvas.width>2000?1:0),h=canvas.height>>(canvas.width>2000?1:0),f=maskField(w,h);
  if(f)maskTex=kit.texture(w,h,'r8',{linear:true,data:Uint8Array.from(f,v=>v*255)});dirty=true;
 }

 // ---------- 自動変化（時間・拍・曲で設定を動かす） ----------
 const modRanges=()=>[...items.values()].filter(i=>i.min!==undefined&&!i.fixed);
 function musicAt(k,f=frame){return music?music[k][Math.min(music.frames-1,Math.max(0,Math.floor(f)))]:0}
 function beatAt(f=frame){const p=f/FPS*state.bpm/60;return Math.exp(-(p-Math.floor(p))*5)}
 function modulate(){
  Object.assign(live,state);
  for(const m of state.mods){const it=items.get(m.k);if(!it||it.min===undefined)continue;const t=frame/FPS;let w=0;
   if(m.shape==='once')w=Math.min(1,t/m.sec);else if(m.shape==='back')w=.5-.5*Math.cos(t/m.sec*Math.PI*2);else if(m.shape==='beat')w=beatAt();else w=musicAt(m.shape);
   if(m.shape==='once')w=w*w*(3-2*w);live[m.k]=Math.min(it.max,Math.max(it.min,live[m.k]+(m.to-state[m.k])*w));if(Number.isInteger(it.step)&&Number.isInteger(it.min))live[m.k]=Math.round(live[m.k]);
  }
 }
 function modSection(box){
  const list=el('div'),add=el('button',{type:'button',textContent:'＋ 動かす設定を追加',onclick:()=>{const r=modRanges().find(i=>!i.show||i.show(state))||modRanges()[0];state.mods=[...state.mods,{k:r.k,to:r.max,shape:'back',sec:8}];refresh()}});
  box.append(list,el('div',{className:'lab-grid',style:'--cols:1'},add));
  let shown='';binders.push(()=>{
   const j=JSON.stringify(state.mods);add.disabled=state.mods.length>=4;if(j===shown)return;shown=j;list.replaceChildren();
   state.mods.forEach((m,i)=>{const it=items.get(m.k);if(!it)return;const up=c=>{state.mods=state.mods.map((x,n)=>n===i?{...x,...c}:x);shown=JSON.stringify(state.mods);dirty=true};
    const sel=el('select',{className:'lab-sel','aria-label':'動かす設定',onchange:e=>{const r=items.get(e.target.value);up({k:r.k,to:r.max});shown='';refresh()}},modRanges().map(r=>el('option',{value:r.k,textContent:r.label,selected:r.k===m.k})));
    const how=el('select',{className:'lab-sel','aria-label':'動かし方',onchange:e=>{up({shape:e.target.value});shown='';refresh()}},Object.entries(SHAPES).map(([v,t])=>el('option',{value:v,textContent:t,selected:v===m.shape})));
    const o=el('output',{textContent:(it.fmt||String)(m.to)}),to=el('input',{type:'range',min:it.min,max:it.max,step:it.step,'aria-label':'変化先の値'});to.value=m.to;to.oninput=()=>{o.textContent=(it.fmt||String)(+to.value);up({to:+to.value})};
    const slot=el('div',{className:'lab-slot'},el('div',{className:'af-row'},`自動変化 ${i+1}`,el('button',{type:'button',textContent:'削除',onclick:()=>{state.mods=state.mods.filter((_,n)=>n!==i);refresh()}})),sel,how,el('label',{},'変化先の値',o),to);
    if(['once','back'].includes(m.shape)){const so=el('output',{textContent:m.sec+' 秒'}),s=el('input',{type:'range',min:1,max:60,step:1,'aria-label':'時間'});s.value=m.sec;s.oninput=()=>{so.textContent=s.value+' 秒';up({sec:+s.value})};slot.append(el('label',{},m.shape==='once'?'変わり切るまで':'1往復の時間',so),s)}
    list.append(slot)});
  });
 }
 function musicControl(box){
  const file=el('input',{type:'file',accept:'audio/*',hidden:true}),name=el('output'),off=el('button',{type:'button',textContent:'曲を外す',onclick:()=>{music=null;if(player){player.pause();URL.revokeObjectURL(player.src);player=null}refresh()}});
  box.append(el('div',{className:'af-row'},'曲ファイル',name),el('div',{className:'lab-grid',style:'--cols:2'},el('button',{type:'button',textContent:'曲を選ぶ',onclick:()=>file.click()}),off),file,el('p',{className:'af-note',textContent:'曲はブラウザの中だけで解析します。録画は曲の頭から始まり、MP4に音は入りません。'}));
  file.onchange=async()=>{const f=file.files[0];file.value='';if(!f||busy())return;toast('曲を解析しています…');try{const {analyse}=await import('./audio.js?v=20261229-6');const m=await analyse(f,p=>toast(`曲を解析しています… ${Math.round(p*100)}%`));music=m;if(player){player.pause();URL.revokeObjectURL(player.src)}player=new Audio(URL.createObjectURL(f));api.restart();refresh();toast('曲を読み込みました')}catch(e){console.error(e);toast('この曲は読み込めませんでした')}};
  binders.push(()=>{name.textContent=music?.name||'なし';off.disabled=!music});
 }
 function syncPlayer(){if(!player)return;const t=frame/FPS,on=!paused&&!busy()&&t<player.duration;if(on){if(Math.abs(player.currentTime-t)>.25)player.currentTime=t;if(player.paused)player.play().catch(()=>{})}else if(!player.paused)player.pause()}

 // ---------- 画面の組み立て ----------
 const lookIds=Object.keys(spec.looks),looksBox=el('div',{className:'lab-grid',style:'--cols:2'});
 lookIds.forEach((id,i)=>{const [label,v]=spec.looks[id];const b=el('button',{type:'button',className:'lab-look',title:i<9?'キー '+(i+1):'',onclick:()=>{if(!job)applyLook(id)}},swatch(v.colors||D.colors),label);b.dataset.v=id;looksBox.append(b)});
 binders.push(()=>{for(const b of looksBox.children)b.setAttribute('aria-pressed',String(b.dataset.v===state.look))});
 $('lab-settings').append(el('section',{className:'af-section'},el('h2',{className:'af-section-title',textContent:'見本から選ぶ'}),el('div',{className:'af-control'},el('div',{className:'af-row'},el('span',{},'見本 ',key('1–9・V')),el('button',{type:'button',onclick:()=>{if(!busy())random()}},'おまかせ ',key('N'))),looksBox)));
 for(const s of spec.sections)section(s.title,s.items,s);
 const has3D=spec.camera!==false,is3D=typeof spec.camera==='function'?spec.camera:()=>has3D;
 if(has3D)section('カメラ',[
  {label:'アングル',buttons:CAMS.map(([t,yaw,pitch])=>[t,()=>set({cam:{...state.cam,yaw,pitch}})]),cols:4},
  {note:'ドラッグ：回転 / ホイール・2本指：ズーム'},
  {k:'fov',label:'画角',min:15,max:90,step:1,fmt:fmt.deg},
  {k:'autoCam',label:'自動カメラ',cols:4,opts:{off:'なし',turn:'一周',sway:'揺れ',push:'寄り引き'}},
  {k:'camSec',label:'1周・1往復の時間',min:4,max:90,step:1,fmt:fmt.sec,show:s=>s.autoCam!=='off'},
  {k:'camAmt',label:'動きの大きさ',min:.05,max:1,step:.05,fmt:fmt.pct,show:s=>['sway','push'].includes(s.autoCam)}
 ],{show:is3D});
 section('自動変化・音楽連動',[{note:'スライダーの設定を、時間・拍・曲に合わせて自動で動かします。'},{custom:modSection},{k:'bpm',label:'テンポ (BPM)',min:50,max:200,step:1,fixed:true,show:s=>s.mods.some(m=>m.shape==='beat')||!!spec.usesBeat},{custom:musicControl}]);
 section('建物の画像',[{k:'building',shape:true,label:'黒く塗った画像（Black・Nothing）',hint:spec.maskHint||'窓などを黒く塗った透過画像を読み込むと、絵を出す場所を切り抜けます。'},{buttons:[['見本の建物で試す',sampleBuilding]]},{k:'maskUse',label:'絵を出す場所',cols:2,opts:{off:'全面',wall:'黒い所を避ける',window:'黒い所だけ',...(spec.maskExtra||{})}}]);
 section('仕上げ',[{k:'gain',label:'明るさ',min:.2,max:2.5,step:.05,fmt:fmt.x},{k:'bloom',label:'グロー（光のにじみ）',min:0,max:2,step:.05,fmt:fmt.off(fmt.f2)},{k:'bloomSize',label:'グローの広がり',min:0,max:1,step:.05,fmt:fmt.pct,show:s=>s.bloom>0},{k:'kaleido',label:'左右対称・万華鏡',cols:4,opts:{0:'なし',1:'左右対称',4:'4',6:'6',8:'8',10:'10',12:'12',16:'16'}}]);
 const themeBox=box=>{const g=el('div',{className:'lab-grid',style:'--cols:6'});box.append(el('div',{className:'af-row'},'配色プリセット ',key('C')),g);THEMES.forEach(([n,c],i)=>{const b=el('button',{type:'button',title:n,ariaLabel:n,onclick:()=>setTheme(i)},swatch(c));g.append(b)});binders.push(()=>[...g.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(JSON.stringify(state.colors)===JSON.stringify(THEMES[i][1])))))};
 section('配色',[{custom:themeBox},{k:'colors',palette:true,label:spec.colorsLabel||'作品の配色（弱い → 強い）'},...(spec.colorItems||[]),{k:'background',color:true,label:'背景色 (Background)',presets:[{label:'黒',value:'#000000'},{label:'純緑',value:'#00FF00'},{label:'標準GB',value:'#00B140'},{label:'ブルー',value:'#0000FF'}]}]);
 section('再生・書き出し',[
  {k:'speed',label:'動きの速さ',min:.1,max:3,step:.05,fmt:fmt.x},
  {k:'warm',label:'助走（始まりを飛ばす時間）',min:0,max:30,step:1,fmt:fmt.off(fmt.sec),fixed:true},
  {buttons:[['最初から（T）',()=>{if(!busy())api.restart()}],['一時停止 / 再生（P）',()=>{if(!busy()){paused=!paused;refresh()}}]]},
  {buttons:[['シードを変える（S）',()=>{if(!busy())reseed()}]]},
  {note:s=>`シード：${s.seed}　同じ設定と同じシードなら、同じ動きになります（同じ端末の場合）。`},
  {k:'recFrom',label:'録画の始まり',cols:2,opts:{start:'最初から',now:'今の状態から'}},
  {k:'lenSec',label:'書き出す長さ',min:2,max:60,step:1,fmt:fmt.sec,fixed:true},
  {k:'play',label:'書き出し方',cols:2,opts:{endless:'そのまま',loop:'ループ'}},
  {note:s=>s.play==='loop'?spec.loops?.(s)?'すべての動きを長さに合わせ、最後と最初をつなげます。':'最後の約1秒に、始まりの映像を重ねてつなげます。':'最初から決めた長さだけ書き出します。'},
  {k:'fadeIn',label:'フェードイン',min:0,max:5,step:.1,fmt:fmt.off(fmt.sec),fixed:true,show:s=>s.play!=='loop'},{k:'fadeOut',label:'フェードアウト',min:0,max:5,step:.1,fmt:fmt.off(fmt.sec),fixed:true,show:s=>s.play!=='loop'},
  {custom:exportBox}
 ]);
 section('出力',[{k:'size',label:'サイズ',cols:2,lock:true,opts:Object.fromEntries(Object.entries(SIZES).map(([k,v])=>[k,v[0]])),pick:()=>applySize()},{k:'output',label:'出力する素材（M）',cols:2,opts:OUTPUTS},{note:s=>s.output==='matte'?'黒背景の「通常」とこの素材を1本ずつ「最初から」録画すると、After Effectsのルミナンスマットで透過合成できます。':'黒背景なら、After Effectsで「加算」や「スクリーン」にして建物に重ねられます。'},{buttons:[['透過PNG保存',()=>alphaPng()],['セーフ枠',()=>{guide=!guide;$('lab-guide').hidden=!guide}]]}]);
 function exportBox(box){
  const mp4=el('button',{type:'button',onclick:()=>{if(busy()||$('af-record').disabled){toast('今は書き出しを開始できません');return}exporting=true;studio.start();if(!studio.active())exporting=false}}),seq=el('button',{type:'button',id:'lab-seq',onclick:sequence});
  box.append(el('div',{className:'lab-grid',style:'--cols:1;margin-top:0'},mp4,seq),el('p',{className:'af-note',textContent:'透過PNG連番は背景なしで、After EffectsやPremiere Proにそのまま重ねられます。'}));
  binders.push(()=>{mp4.textContent=`${state.lenSec}秒ぶんをMP4で書き出す`;if(!job)seq.textContent=`${state.lenSec}秒ぶんを透過PNG連番（ZIP）で書き出す`});
 }
 const FAV='lab_'+spec.no+'_favs_v1',favBox=el('div',{className:'lab-favs'}),favCount=el('output'),jsonFile=el('input',{type:'file',accept:'.json,application/json',hidden:true});
 $('lab-settings').append(el('section',{className:'af-section'},el('h2',{className:'af-section-title',textContent:'お気に入り・設定ファイル'}),el('div',{className:'af-control'},el('div',{className:'af-row'},'保存した設定 ',favCount),el('div',{className:'lab-grid',style:'--cols:1'},el('button',{type:'button',textContent:'今の設定を保存',onclick:saveFav})),favBox),
  el('div',{className:'af-control'},el('div',{className:'lab-grid',style:'--cols:2;margin-top:0'},el('button',{type:'button',textContent:'ファイルに書き出す',onclick:()=>{download(new Blob([JSON.stringify({work:spec.no,version:1,state},null,1)],{type:'application/json'}),`${spec.file}-${state.look||'custom'}-seed${state.seed}.json`)}}),el('button',{type:'button',textContent:'ファイルから読み込む',onclick:()=>jsonFile.click()})),jsonFile),
  el('div',{className:'af-control af-buttons'},el('button',{type:'button',onclick:()=>{if(!busy())resetAll()}},'初期値に戻す ',key('R')))));
 jsonFile.onchange=async()=>{const f=jsonFile.files[0];jsonFile.value='';if(!f||busy())return;try{const j=JSON.parse(await f.text());if(j.work!==spec.no)throw 0;apply(clean(j.state));api.restart();toast('設定を読み込みました')}catch{toast('この作品の設定ファイルではありません')}};
 $('lab-settings').append(el('section',{className:'af-section'},el('h2',{className:'af-section-title',textContent:'表示・書き出し'}),el('div',{className:'af-control af-buttons'},el('button',{type:'button',id:'af-full'},'全画面 ',key('F')),el('button',{type:'button',id:'af-png',textContent:'PNG保存'}))));

 // ---------- 状態の反映 ----------
 function refresh(){if(!ready||busyUI)return;busyUI=true;try{binders.forEach(f=>f());shows.forEach(f=>f());canvas.dataset.drag=dragMode();applySize();dirty=true}finally{busyUI=false}}
 function sizeOf(){const s=SIZES[state.size]||SIZES.hd,im=images.building?.canvas;if(state.size!=='image')return {width:s[1],height:s[2]};if(!im)return {width:1920,height:1080};
  let k=Math.min(1,4096/im.width,2304/im.height,Math.sqrt(8294400/(im.width*im.height)));return {width:Math.max(2,Math.round(im.width*k/2)*2),height:Math.max(2,Math.round(im.height*k/2)*2)}}
 let sizeNow='';
 function applySize(){
  const {width:w,height:h}=sizeOf(),k=w+'x'+h;if(k===sizeNow||!kit)return;sizeNow=k;canvas.width=w;canvas.height=h;$('af-preview').style.setProperty('--ratio',w/h);
  document.querySelector('.af-output').textContent=`OUTPUT: ${w}×${h}px / ${FPS} FPS`;document.querySelector('.af-spec span').textContent=`${w} × ${h}`;copyT.forEach(t=>t.free());copyT=[];buildMask();studio?.resize();if(engine){engine.resize?.(w,h);api.restart()}
 }
 function apply(change){Object.assign(state,structuredClone(change));refresh();engine?.changed?.('*')}
 const KEEP=['background','size','output','play','lenSec','fadeIn','fadeOut','recFrom','seed','maskUse','bpm'];
 function lookOf(id){const o={...structuredClone(D),...structuredClone(spec.looks[id][1]),look:id};for(const k of KEEP)if(!(k in spec.looks[id][1]))delete o[k];for(const [k,i] of items)if(i.shape&&!(k in spec.looks[id][1]))delete o[k];return o}
 function applyLook(id){apply(lookOf(id));if(!recording())api.restart()}
 function setTheme(i){set({colors:[...THEMES[i][1]]});engine?.changed?.('colors')}
 function reseed(){set({seed:1+Math.floor(Math.random()*99999)});api.restart()}
 function random(){
  const id=lookIds[Math.floor(Math.random()*lookIds.length)],o=lookOf(id);
  for(const k of spec.jitter||[]){const it=items.get(k);if(!it)continue;if(it.opts){const v=Object.keys(it.opts);const p=v[Math.floor(Math.random()*v.length)];o[k]=typeof D[k]==='number'?+p:p;continue}const v=(o[k]??D[k])+(it.max-it.min)*(Math.random()-.5)*(it.jit||.25);o[k]=+(Math.round(Math.min(it.max,Math.max(it.min,v))/it.step)*it.step).toFixed(6)}
  o.colors=[...THEMES[Math.floor(Math.random()*THEMES.length)][1]];o.seed=1+Math.floor(Math.random()*99999);spec.randomize?.(o);apply(o);api.restart();toast(`「${spec.looks[id][0]}」をもとに作りました`);
 }
 function resetAll(){apply({...structuredClone(D),size:state.size});paused=false;api.restart();toast('初期値に戻しました')}
 // 保存データから、使える値だけを取り出す
 function clean(raw){
  const o=structuredClone(D);if(!raw||typeof raw!=='object')return o;
  for(const [k,it] of items){const v=raw[k];if(v===undefined)continue;
   if(it.palette){if(Array.isArray(v)&&v.length>=1&&v.length<=(it.max||6)&&v.every(normalizeHex))o[k]=v.map(normalizeHex)}
   else if(it.color){if(normalizeHex(v))o[k]=normalizeHex(v)}else if(it.toggle){if(typeof v==='boolean')o[k]=v}else if(it.opts){if(Object.hasOwn(it.opts,String(v)))o[k]=typeof D[k]==='number'?+v:String(v)}
   else if(it.text){try{if(it.vars)parseFormula(v,it.vars);it.check?.(v);o[k]=String(v).slice(0,it.max||300)}catch{}}else if(it.shape){if(typeof v==='string')o[k]=v.slice(0,40)}
   else if(it.min!==undefined&&Number.isFinite(v))o[k]=Math.min(it.max,Math.max(it.min,v))}
  if(Number.isInteger(raw.seed))o.seed=raw.seed;if(Object.hasOwn(spec.looks,String(raw.look)))o.look=raw.look;
  if(raw.cam&&['yaw','pitch','dist'].every(k=>Number.isFinite(raw.cam[k])))o.cam={yaw:raw.cam.yaw,pitch:raw.cam.pitch,dist:raw.cam.dist};
  if(Array.isArray(raw.mods))o.mods=raw.mods.slice(0,4).filter(m=>m&&items.get(m.k)?.min!==undefined&&Number.isFinite(m.to)&&Object.hasOwn(SHAPES,m.shape)).map(m=>({k:m.k,to:m.to,shape:m.shape,sec:Math.min(60,Math.max(1,+m.sec||8))}));
  return spec.clean?.(raw,o)||o;
 }
 function favs(){try{const v=JSON.parse(localStorage.getItem(FAV));return Array.isArray(v)?v:[]}catch{return []}}
 function storeFavs(l){try{localStorage.setItem(FAV,JSON.stringify(l));renderFavs();return true}catch{toast('このブラウザには保存できませんでした');return false}}
 function saveFav(){const l=favs();if(l.length>=12){toast('保存できるのは12件までです');return}l.unshift(structuredClone(state));if(storeFavs(l))toast('お気に入りに保存しました')}
 function renderFavs(){const l=favs();favCount.textContent=l.length+' / 12';favBox.replaceChildren(...l.map((raw,i)=>{const o=clean(raw);return el('div',{className:'lab-fav'},el('button',{type:'button',onclick:()=>{if(busy())return;apply(o);api.restart()}},swatch(o.colors),`${spec.looks[o.look]?.[0]||'設定'}・シード${o.seed}`),el('button',{type:'button',textContent:'×',ariaLabel:`${i+1}番目のお気に入りを削除`,onclick:()=>{const n=favs();n.splice(i,1);storeFavs(n)}}))}))}

 // ---------- 時間と描画 ----------
 const clock=()=>exporting||job?{total:state.lenSec*FPS}:{total:0};
 function matrices(){
  const c={...state.cam,fov:live.fov},T=state.play==='loop'&&(exporting||job)?state.lenSec/Math.max(1,Math.round(state.lenSec/live.camSec)):live.camSec,a=frame/FPS/T*Math.PI*2;
  if(state.autoCam==='turn')c.yaw+=a;if(state.autoCam==='sway'){c.yaw+=Math.sin(a)*live.camAmt;c.pitch+=Math.sin(a*2)*live.camAmt*.12}if(state.autoCam==='push')c.dist*=1-Math.sin(a/2)**2*live.camAmt*.8;
  c.pitch=Math.max(-1.55,Math.min(1.55,c.pitch));return cameraMatrices(c,canvas.width/canvas.height);
 }
 const colors=(list=state.colors)=>{const a=new Float32Array(18);list.slice(0,6).forEach((c,i)=>a.set(hexToRgb(c).map(v=>v/255),i*3));return a};
 function common(){return {uPal:colors(),uPalN:state.colors.length,uTime:frame/FPS*state.speed,uFrame:frame,uSeed:state.seed,uRes:[canvas.width,canvas.height],uRatio:canvas.width/canvas.height}}
 function step(){frame++;modulate();engine.step?.(live,frame)}
 function paint(outMode,clearBg,to=null,fade=1){
  modulate();const s=post.scene(canvas.width,canvas.height,engine.scene?.(live)||{});engine.render(s,live,frame);
  const dark=hexToRgb(state.background).every(v=>v<20)||clearBg;
  post.finish({mask:maskTex,maskMode:maskTex?({wall:1,window:2}[state.maskUse]||0):0,bloom:live.bloom,spread:live.bloomSize,gain:live.gain,kal:state.kaleido,bg:hexToRgb(state.background).map(v=>v/255),fade,dark,clearBg,outMode},to);
 }
 const outMode=()=>state.output==='matte'?1:0;
 function draw(){paint(outMode(),false);dirty=false;engine.after?.(live,frame)}
 function rewind(){frame=0;modulate();engine.reset(live)}
 async function warmUp(cancel=()=>false){const n=Math.round(state.warm*FPS);for(let i=0;i<n&&!cancel();i++){step();if(i%10===9){kit.gl.flush();await new Promise(r=>setTimeout(r))}}frame=0}
 let warmId=0;
 function restart(){if(!engine||failed)return;const id=++warmId;try{rewind()}catch(e){fail(e);return}dirty=true;if(state.warm){warming=id;warmUp(()=>id!==warmId).then(()=>{if(warming===id)warming=0;dirty=true}).catch(fail)}else warming=0}

 // 決まった長さの書き出し。つなぎ目の処理が要るときは、始まりの数コマを先に取っておいて終わりに重ねる
 const COPY=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D a,b;uniform float k;void main(){o=mix(texture(a,uv),texture(b,uv),k);}`;
 let overlap=0;
 async function begin(clearBg){
  warmId++;warming=0;rewind();await warmUp();overlap=state.play==='loop'&&!spec.loops?.(state)?Math.min(canvas.width*canvas.height>3e6?12:28,Math.floor(state.lenSec*FPS/3)):0;
  while(copyT.length<overlap+(overlap?1:0))copyT.push(kit.target(canvas.width,canvas.height,'rgba8'));
  for(let i=0;i<overlap;i++){paint(outMode(),clearBg,copyT[i]);step();if(i%4===3)await new Promise(r=>setTimeout(r))}
 }
 function shot(i,clearBg){
  const n=state.lenSec*FPS,t=i/FPS,left=(n-1-i)/FPS;let fade=1;
  if(state.play!=='loop'){if(state.fadeIn)fade*=Math.min(1,t/state.fadeIn);if(state.fadeOut)fade*=Math.min(1,left/state.fadeOut)}
  const k=i-(n-overlap);if(overlap&&k>=0){paint(outMode(),clearBg,copyT[overlap]);const w=(k+1)/(overlap+1);kit.draw(kit.program(COPY),{a:copyT[overlap].tex,b:copyT[k].tex,k:w*w*(3-2*w)})}else paint(outMode(),clearBg,null,fade);
 }
 let recStart=0,recGo=false;
 studio=createStudio({canvas,filename:{toString:()=>`${spec.file}-${state.look||'custom'}${state.output==='matte'?'-matte':''}${exporting&&state.play==='loop'?'-loop':''}`},canRecord:()=>!!engine&&!failed&&!job,size:()=>sizeOf(),quality:2,frameLimit:()=>exporting?state.lenSec*FPS:Infinity,
  // 1コマ＝1/30秒で進めるので、重い設定でも書き出した映像はコマ落ちしない
  async prepareFrame(i){
   if(i===0){recGo=true;paused=false;if(exporting)await begin(false);else if(state.recFrom==='start'){warmId++;warming=0;rewind();await warmUp()}recStart=performance.now();if(!exporting)refresh()}
   else step();
   if(exporting)shot(i,false);else{const wait=recStart+i*1000/FPS-performance.now();if(wait>4)await new Promise(r=>setTimeout(r,wait));draw()}
  }});
 function download(blob,name){const url=URL.createObjectURL(blob),a=el('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
 const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-'),blobOf=()=>new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('PNGを生成できませんでした。')),'image/png'));
 async function alphaPng(){if(!engine||failed||busy()){toast('書き出しが終わってから保存してください');return}try{paint(0,true);const w=blobOf();dirty=true;download(await w,`${spec.file}-${state.look||'custom'}-alpha-${stamp()}.png`);studio.setStatus('背景なしの透過PNGを保存しました。')}catch(e){studio.setStatus(e.message)}}
 async function sequence(){
  if(job){job.stop=true;return}if(!engine||failed||busy()){toast('今は書き出しを開始できません');return}
  const j=job={stop:false},n=state.lenSec*FPS,files=[],name=`${spec.file}-${state.look||'custom'}-alpha`,ctl=[...document.querySelectorAll('.af-settings button,.af-settings input,.af-settings select')].filter(e=>e.id!=='lab-seq'&&!e.disabled);ctl.forEach(e=>e.disabled=true);studio.refresh();let bytes=0;
  try{await begin(true);for(let i=0;i<n&&!j.stop&&!failed;i++){if(i)step();shot(i,true);const b=await blobOf();bytes+=b.size;files.push([`${name}/${name}_${String(i).padStart(5,'0')}.png`,b]);if(bytes>3.5e9)throw Error('ZIPが大きくなりすぎるため中止しました。長さを短くしてください。');$('lab-seq').textContent=`中止する（${i+1} / ${n}）`;await new Promise(r=>setTimeout(r))}
   if(j.stop)studio.setStatus('透過PNG連番の書き出しを中止しました。');else{studio.setStatus('ZIPにまとめています…');download(await makeZip(files),`${name}-${stamp()}.zip`);studio.setStatus(`${n}コマの透過PNG連番を保存しました（30fps）。`)}
  }catch(e){studio.setStatus(e.message||String(e))}
  job=null;ctl.forEach(e=>e.disabled=false);studio.refresh();refresh();
 }

 // ---------- 操作 ----------
 const dragMode=()=>spec.drag?spec.drag(state):is3D(state)?'camera':'none';
 const pointers=new Map;let pinch=0;const at=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:1-(e.clientY-r.top)/r.height}};
 const pointer={down:false,x:.5,y:.5,px:.5,py:.5,vx:0,vy:0,button:0,inside:false};
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;if(dragMode()==='camera'||job)return;const p=at(e);Object.assign(pointer,{down:true,...p,px:p.x,py:p.y,button:e.button,shift:e.shiftKey});engine?.pointer?.('down',pointer,live);dirty=true});
 canvas.addEventListener('pointermove',e=>{
  const p=at(e),was=pointers.get(e.pointerId);pointer.inside=true;
  if(dragMode()==='camera'){if(!was||job)return;pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size>1){const [a,b]=[...pointers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;return}
   const r=canvas.clientHeight;state.cam={...state.cam,yaw:state.cam.yaw-(e.clientX-was[0])/r*3,pitch:Math.max(-1.55,Math.min(1.55,state.cam.pitch+(e.clientY-was[1])/r*3))};dirty=true;return}
  pointer.px=pointer.x;pointer.py=pointer.y;pointer.x=p.x;pointer.y=p.y;if(pointer.down&&!job){engine?.pointer?.('move',pointer,live);dirty=true}});
 const up=e=>{pointers.delete(e.pointerId);pinch=0;if(pointer.down){pointer.down=false;engine?.pointer?.('up',pointer,live)}};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('pointerleave',()=>pointer.inside=false);canvas.addEventListener('contextmenu',e=>e.preventDefault());
 function zoom(k){state.cam={...state.cam,dist:Math.max(.3,Math.min(40,state.cam.dist*k))};dirty=true}
 canvas.addEventListener('wheel',e=>{if(!is3D(state)||!has3D||job)return;e.preventDefault();zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0015))},{passive:false});
 addEventListener('keydown',e=>{
  if(!isShortcut(e)||job||e.target?.matches?.('select'))return;const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if(n){if(lookIds[n[1]-1])applyLook(lookIds[n[1]-1])}else if(e.code==='KeyV')applyLook(lookIds[(lookIds.indexOf(state.look)+(e.shiftKey?lookIds.length-1:1)+lookIds.length)%lookIds.length]);
  else if(e.code==='KeyC')setTheme((THEMES.findIndex(t=>JSON.stringify(t[1])===JSON.stringify(state.colors))+1)%THEMES.length);else if(e.code==='KeyM')set({output:state.output==='normal'?'matte':'normal'});
  else if(recording())return;else if(e.code==='KeyS')reseed();else if(e.code==='KeyN')random();else if(e.code==='KeyR')resetAll();else if(e.code==='KeyT')restart();else if(e.code==='KeyP'){paused=!paused;refresh()}else spec.key?.(e,api);
 });
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('描画が中断されました。'))});

 Object.defineProperties(api,Object.getOwnPropertyDescriptors({set,apply,refresh,restart,toast,common,colors,matrices,shapeCanvas,shapeField,maskField,beatAt,musicAt,pointer,control,download,fail,
  get kit(){return kit},get frame(){return frame},get time(){return frame/FPS},get music(){return music},get mask(){return maskTex},get size(){return [canvas.width,canvas.height]},get paused(){return paused},
  // ループで書き出すときの1周の長さ（コマ数）。作品がこの周期に合わせれば、重ねずにつながる
  get period(){return state.play==='loop'?state.lenSec*FPS:0},busy,get recording(){return recording()},redraw(){dirty=true}}));
 try{
  kit=createKit(canvas);post=createPost(kit);
  if(state.look==='')state.look=lookIds[0];Object.assign(state,structuredClone(lookOf(state.look)));Object.assign(live,state);
  ready=true;const s=sizeOf();canvas.width=s.width;canvas.height=s.height;engine=spec.engine(api);sizeNow='';busyUI=false;refresh();rewind();if(state.warm)restart();studio.refresh();
 }catch(e){ready=true;fail(e)}
 renderFavs();
 let last=performance.now(),acc=0;
 function loop(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(engine&&!failed&&!job)try{
   if(!studio.active()){
    if(recGo){recGo=false;exporting=false;refresh();dirty=true}
    if(!warming){if(!paused){acc+=dt*FPS;let n=0;while(acc>=1&&n<2){step();acc--;n++;dirty=true}if(acc>2)acc=0}if(dirty)draw();syncPlayer()}
   }else if(player&&!player.paused)player.pause();
  }catch(e){fail(e)}
  requestAnimationFrame(loop);
 }
 if(!new URLSearchParams(location.search).has('still'))requestAnimationFrame(loop);
 // 動作確認用：?still を付けると自動再生せず、コマを指定して描ける
 api.test={get kit(){return kit},run(n){for(let i=0;i<n;i++)step();draw()},draw,step,rewind,applyLook};
 return api;
}
