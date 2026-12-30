// 数理・シミュレーション系の作品で共通の制作画面（Studio V2）。
// 作品は「見本・設定項目・エンジン」だけを渡し、画面づくり、再生、書き出し、自動変化、音楽連動、建物画像、お気に入りをここで受け持つ。
// 画面・タイムライン・書き出しは共通の suite.js を使う。設定項目の書き方は変わらず、すべての項目にキーフレームを打てる。
import {mansion,mansionBlack} from '../mansion.js?v=20261231-11';
import {createSuite,P,h,normalizeHex,swatch,download} from '../suite.js?v=20261231-11';
import {createBuildingImages,sortPictures,combine,isBuildingDrop} from '../building-images.js?v=20261231-11';
import {formerNo} from '../keyframes.js?v=20261231-11';
import {hexToRgb} from '../studio.js?v=20261228-3';
import {createKit,createPost,cameraMatrices} from './gl.js?v=20261229-6';
import {parseFormula} from './formula.js?v=20261229-6';
export * from './gl.js?v=20261229-6';
export * from './formula.js?v=20261229-6';

export const FPS=30;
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
const BASE={look:'',seed:1,background:'#000000',gain:1,bloom:.6,bloomSize:.6,kaleido:0,play:'endless',fadeIn:0,fadeOut:0,warm:0,frameSize:'hd',output:'normal',maskUse:'off',yaw:0,pitch:0,dist:5,fov:40,autoCam:'off',camSec:20,camAmt:.4,speed:1,mods:[],strokes:[],bpm:120};
const SHAPES={once:'行き切り',back:'往復',beat:'拍で跳ねる',low:'曲の低音',mid:'曲の中音',high:'曲の高音',level:'曲の音量'};

/* spec:{no,name,file,defaults,looks,sections,engine(lab)→engine,jitter,camera,drag,…}
   項目    {k,label,min,max,step} / {k,opts} / {k,toggle} / {k,color} / {k,palette} / {k,text,vars|check} / {k,shape} / {buttons} / {note} / {custom(box,lab)}
           reset:true は計算の始まりに使う値（キーを打つと、その時刻から始め直す）、static:true はキーを打てない値
   rates   {id:'period'} 時刻を割る周期。speed・回転・BPMのように時刻へ掛ける値は、エンジンで lab.run(id,frame) を使うと、キーで速さが変わっても動きが飛ばない
   expand(values)  見本・お気に入り・古い設定ファイルの値を、今の設定項目の形に直す
   engine:{reset(p),step(p,frame),render(target,p,frame),scene?,changed?(k),pointer?(type,pointer,p),resize?,after?} 同じ順に呼べば、いつも同じ絵になるように作る
   画面をなぞった跡とボタンの操作（lab.act）は、いつ・どこを、の記録として保存し、再生や書き出しのたびに同じ時刻に再現する */
export function createLab(spec){
 const DEG=180/Math.PI,round=(v,n=3)=>+v.toFixed(n);
 // 以前の形の値（カメラの向き、出力サイズ）を、今の設定の形に直す
 function modern(raw){
  const o={...raw};if(o.cam){for(const [a,b] of [['yaw',DEG],['pitch',DEG],['dist',1]])if(Number.isFinite(o.cam[a]))o[a]=round(o.cam[a]*b,2);delete o.cam}
  if(typeof o.size==='string'){o.frameSize=o.size;delete o.size}return spec.expand?.(o)||o;
 }
 const D=modern({...structuredClone(BASE),...structuredClone(spec.defaults)}),looks=Object.fromEntries(Object.entries(spec.looks).map(([k,[label,v]])=>[k,[label,modern(structuredClone(v))]])),lookIds=Object.keys(looks);
 if(!D.look)D.look=lookIds[0];const LEN=Math.round((D.lenSec||10)*FPS);for(const k of ['lenSec','recFrom','theme'])delete D[k];Object.assign(D,structuredClone(looks[D.look][1]));
 const state=structuredClone(D),live=state;Object.defineProperty(state,'cam',{get:()=>({yaw:state.yaw/DEG,pitch:state.pitch/DEG,dist:state.dist}),enumerable:false});
 const images={};                                   // 読み込んだ画像（保存しない）
 const suite=createSuite({no:spec.no,title:spec.name}),{canvas}=suite,toast=suite.toast;canvas.dataset.lab='';
 let kit,post,engine,frame=0,origin=0,now=0,music=null,player=null,maskTex=null,copies=[],collect=null,ready=false;
 const items=new Map,binders=[],texts=[],resets=['seed'],made=new Set;
 const api={state,live,items,images,suite,onRefresh:f=>binders.push(f)};
 if(!document.querySelector('link[href*="lab/lab.css"]'))document.head.append(h('link',{rel:'stylesheet',href:new URL('./lab.css?v=20261231-11',import.meta.url).href}));

 // ---------- 設定項目 ----------
 // 選んだ時に合う設定も変える処理（pick）の途中なら、変更をまとめて一度に反映する
 function set(change){if(collect)Object.assign(collect,change);else Object.assign(state,structuredClone(change))}
 const grid=(list,cols)=>h('div',{class:'v2-grid',style:`--cols:${cols||list.length}`},...list.map(([text,run])=>h('button',{type:'button',text,onclick:()=>{if(suite.busy()){toast('書き出しが終わってから操作してください');return}suite.edit(gather(()=>run(api)))}})));
 function gather(run){const mine=collect={};try{run()}finally{collect=null}return mine}
 function custom(it){
  const box=h('div',{class:'v2-extra lab-custom'}),from=binders.length;it.custom(box,api);const own=binders.splice(from);if(!box.childNodes.length)own.push(()=>{});
  return {el:box,show:it.show||(()=>true),update(v){for(const f of own)f(v)}};
 }
 function convert(it){
  const when=it.show,o={when,...(it.static||it.fixed&&it.reset?{static:true}:{}),...(it.hint?{hint:it.hint}:{})};
  if(it.note!==undefined){const p=h('p',{class:'v2-help'});return {el:h('div',{class:'v2-extra'},p),show:when||(()=>true),update(v){p.textContent=typeof it.note==='function'?it.note(v):it.note}}}
  if(it.buttons)return {el:h('div',{class:'v2-extra'},it.label?h('p',{class:'v2-help',text:it.label}):null,grid(it.buttons,it.cols)),show:when||(()=>true)};
  if(it.custom)return custom(it);
  if(made.has(it.k))throw Error('設定が重複しています：'+it.k);made.add(it.k);items.set(it.k,it);if(it.reset&&!it.shape)resets.push(it.k);
  if(it.reset&&!o.static&&!it.shape)o.hint='計算の始まりに使う値です。キーを打つと、その時刻から始め直します';
  if(it.palette)return P.colors(it.k,it.label,it.max||6,o);
  if(it.color)return P.color(it.k,it.label,{...o,presets:it.presets?.map(p=>[p.label,p.value])});
  if(it.toggle)return P.toggle(it.k,it.label,o);
  if(it.opts)return P.choice(it.k,it.label,Object.entries(it.opts).map(([v,t])=>[typeof D[it.k]==='number'?+v:v,t]),o);
  if(it.text){texts.push(it);return P.text(it.k,it.label,it.max||300,o)}
  if(it.shape){shapeBlock(it);if(it.reset)resets.push(it.k);return P.text(it.k,it.label+'（文字で入れる時）',40,{...o,hint:'画像を使う時は、左の「素材・プロジェクト」で選びます。画像がある間は、画像を優先します'})}
  return P.range(it.k,it.label,it.min,it.max,it.step,{format:it.fmt||String,...o,...it.hard});
 }
 const group=(s,open)=>({id:s.title,label:s.title,open,when:s.show,items:s.items.map(i=>convert(s.show?{...i,show:i.show?v=>s.show(v)&&i.show(v):s.show}:i))});

 // ---------- 画像 ----------
 const picker=(text,accept,run)=>{const f=h('input',{type:'file',accept,hidden:true,onchange(){const x=f.files[0];f.value='';if(!x)return;if(suite.busy()){toast('書き出しが終わってから読み込んでください');return}void run(x)}});return [h('button',{type:'button',text,onclick:()=>f.click()}),f]};
 function mediaChanged(k){engine?.changed?.(k);suite.schedule();if(ready)void suite.reload().then(()=>suite.settle())}
 const shapeKeys=[];
 function shapeBlock(it){
  shapeKeys.push(it.k);
  const name=h('p',{class:'v2-help'}),clear=h('button',{type:'button',text:'外す',onclick(){if(suite.busy())return;delete images[it.k];mediaChanged(it.k)}}),file=picker('画像を選ぶ…','image/*,.svg',f=>void useImage(it.k,f));
  suite.block('project',it.label,h('div',{class:'v2-stack two'},...file,clear),name,it.hint?h('p',{class:'v2-help',text:it.hint}):null);
  binders.push(()=>{name.textContent=images[it.k]?.name||'';name.hidden=!name.textContent;clear.disabled=!images[it.k]});
 }
 async function useImage(k,f){
  try{images[k]=await loadImage(f);toast(f.name+' を読み込みました');mediaChanged(k)}
  catch(e){console.error(e);toast('この画像は読み込めませんでした')}
 }
 async function loadImage(f){
  const url=URL.createObjectURL(f);try{const i=new Image;i.src=url;await i.decode();let w=i.naturalWidth||1920,h=i.naturalHeight||1080;const s=Math.min(1,4096/Math.max(w,h));w=Math.round(w*s);h=Math.round(h*s);const c=el('canvas',{width:w,height:h});c.getContext('2d').drawImage(i,0,0,w,h);return {canvas:c,name:f.name}}finally{URL.revokeObjectURL(url)}
 }
 // 建物の画像。BlackとNothingの黒い所を1枚にまとめて、マスクにする
 let bPics={},bSample='',pictures=null;
 function setBuilding(c,change){images.building=c;suite.edit({...change,...(state.maskUse==='off'?{maskUse:'wall'}:{})});if(state.frameSize==='image')suite.sizeChanged?.();buildMask();pictures.update(bPics,{sample:bSample});mediaChanged('building')}
 function buildingBlock(){
  pictures=createBuildingImages(suite,{load:loadBuilding,locked:()=>{if(!suite.busy())return false;toast('書き出しが終わってから読み込んでください');return true},samples:{mansion:'洋館'},use:(spec.maskHint?spec.maskHint+' ':'')+'この作品では、BlackとNothingの黒い所を使います（Lineは絵には使いません）。',
   sample(){const {black,line,nothing}=mansion();bPics={black,line,nothing};bSample='mansion';setBuilding({canvas:mansionBlack(),name:'見本の建物'},{frameSize:'wide'})},
   clear(){delete images.building;bPics={};bSample='';buildMask();pictures.update();mediaChanged('building')}});
 }
 async function loadBuilding(list,slot=''){
  try{
   const {pics,warn}=await sortPictures(list,slot,bSample?{}:bPics);if(!Object.keys(pics).length){toast('この作品はCompare（写真）を使いません。BlackかNothingを選んでください');return}
   bPics=pics;bSample='';const c=combine(pics),fit=Math.abs(Math.log(c.width/c.height/(canvas.width/canvas.height)))<=.02;setBuilding({canvas:c,name:Object.values(pics).map(p=>p.name).join('、')},fit?{}:{frameSize:'image'});toast(warn||'建物の画像を読み込みました')
  }catch(e){toast(e.message||'この画像は読み込めませんでした')}
 }
 addEventListener('dragover',e=>e.preventDefault());
 addEventListener('drop',e=>{e.preventDefault();const l=[...(e.dataTransfer?.files||[])];if(!l.length||suite.busy())return;if(isBuildingDrop(l)||!shapeKeys.length&&l[0].type.startsWith('image/'))void loadBuilding(l);else if(l[0].type.startsWith('image/')||/\.svg$/i.test(l[0].name))void useImage(shapeKeys[0],l[0])});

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
  if(f)maskTex=kit.texture(w,h,'r8',{linear:true,data:Uint8Array.from(f,v=>v*255)});
 }


 // ---------- 自動変化（時間・拍・曲で設定を動かす） ----------
 const modRanges=()=>[...items.values()].filter(i=>i.min!==undefined&&!i.fixed&&!i.static);
 function musicAt(k,f=now){return music?music[k][Math.min(music.frames-1,Math.max(0,Math.floor(f)))]:0}
 function beatAt(f=now,bpm=null){const p=bpm===null?integral('bpm',f)/60:f/FPS*bpm/60;return Math.exp(-(p-Math.floor(p))*5)}
 // 設定kの、fフレーム目の値vに自動変化を足す
 function modulated(m,v,base,f){
  const it=items.get(m.k),t=f/FPS;let w=0;if(!it||it.min===undefined)return v;
  if(m.shape==='once')w=Math.min(1,t/m.sec);else if(m.shape==='back')w=.5-.5*Math.cos(t/m.sec*Math.PI*2);else if(m.shape==='beat')w=beatAt(f);else w=musicAt(m.shape,f);
  if(m.shape==='once')w=w*w*(3-2*w);v=Math.min(it.max,Math.max(it.min,v+(m.to-base)*w));return Number.isInteger(it.step)&&Number.isInteger(it.min)?Math.round(v):v;
 }
 function derive(v,f){const base={...v};for(const m of v.mods)if(typeof v[m.k]==='number')v[m.k]=modulated(m,v[m.k],base[m.k],f);return v}
 // 設定kを0〜fフレームまで足し合わせた値（秒×値）。速さにキーや自動変化があっても、動きが飛ばない
 const sums=new Map;
 function integral(k,f){
  const v=state[k],kf=suite.kf,mods=kf?kf.doc.base.mods.filter(m=>m.k===k):[],keys=kf?.isAnimated(k)?kf.keys(k):null;if(!keys&&!mods.length||!(f>0))return f/FPS*v;
  const base=kf.doc.base[k],bpm=kf.doc.tracks.bpm,b0=kf.doc.base.bpm;let s=sums.get(k);
  if(!s||s.keys!==keys||s.base!==base||s.mods!==kf.doc.base.mods||s.music!==music||s.bpm!==bpm||s.b0!==b0)sums.set(k,s={keys,base,mods:kf.doc.base.mods,music,bpm,b0,list:[0]});
  while(s.list.length<=f){const i=s.list.length-1,v0=kf.value(k,i);let x=v0;for(const m of mods)x=modulated(m,x,v0,i);s.list.push(s.list[i]+x/FPS)}return s.list[Math.floor(f)];
 }
 const upTo=(k,x)=>x<0?integral(k,1)*x:integral(k,x),run=(k,f=frame)=>upTo(k,origin+f)-(origin?upTo(k,origin):0);
 function modUI(box){
  const list=h('div'),add=h('button',{type:'button',text:'＋ 動かす設定を追加',style:'width:100%',onclick(){const v=suite.kf.values(now),r=modRanges().find(i=>!i.show||i.show(v))||modRanges()[0];suite.edit({mods:[...v.mods,{k:r.k,to:r.max,shape:'back',sec:8}]})}});
  box.append(h('p',{class:'v2-help',text:'設定を、時間・拍・曲に合わせて自動で動かします。キーフレームで動かした値の上に足されます。'}),list,add);
  const pick=(entries,value,label,run)=>h('select',{'aria-label':label,onchange:e=>run(e.target.value)},...entries.map(([v,t])=>h('option',{value:v,text:t,selected:v===value})));
  const slider=(label,min,max,step,value,f,run)=>{const o=h('output',{text:f(value)}),i=h('input',{type:'range',min,max,step,'aria-label':label});i.value=value;i.oninput=()=>{o.textContent=f(+i.value);run(+i.value)};return [h('label',{class:'lab-line'},label,o),i]};
  let shown='';api.onRefresh(v=>{
   const j=JSON.stringify(v.mods);add.disabled=v.mods.length>=4;if(j===shown)return;shown=j;
   list.replaceChildren(...v.mods.map((m,i)=>{const it=items.get(m.k);if(!it)return h('i');const mods=()=>suite.kf.doc.base.mods,up=(c,quiet)=>{const next=mods().map((x,n)=>n===i?{...x,...c}:x);if(quiet)shown=JSON.stringify(next);suite.edit({mods:next},quiet?'mod'+i+Object.keys(c)[0]:null)};
    return h('div',{class:'lab-slot'},h('div',{class:'lab-line'},`自動変化 ${i+1}`,h('button',{type:'button',text:'削除',onclick:()=>suite.edit({mods:mods().filter((_,n)=>n!==i)})})),
     pick(modRanges().map(r=>[r.k,r.label]),m.k,'動かす設定',k=>up({k,to:items.get(k).max})),pick(Object.entries(SHAPES),m.shape,'動かし方',shape=>up({shape})),
     ...slider('変化先の値',it.min,it.max,it.step,m.to,it.fmt||String,to=>up({to},true)),...(['once','back'].includes(m.shape)?slider(m.shape==='once'?'変わり切るまで':'1往復の時間',1,60,1,m.sec,x=>x+' 秒',sec=>up({sec},true)):[]))}));
  });
 }
 function musicBlock(){
  const name=h('p',{class:'v2-help'}),off=h('button',{type:'button',text:'外す',onclick(){if(suite.busy())return;music=null;if(player){player.pause();URL.revokeObjectURL(player.src);player=null}mediaChanged('music')}});
  const pick=picker('曲を選ぶ…','audio/*',async f=>{toast('曲を解析しています…');try{const {analyse}=await import('./audio.js?v=20261229-6'),m=await analyse(f,p=>toast(`曲を解析しています… ${Math.round(p*100)}%`));music=m;music.name||=f.name;if(player){player.pause();URL.revokeObjectURL(player.src)}player=new Audio(URL.createObjectURL(f));mediaChanged('music');toast('曲を読み込みました')}catch(e){console.error(e);toast('この曲は読み込めませんでした')}});
  suite.block('project','曲（音楽連動）',h('div',{class:'v2-stack two'},...pick,off),name);
  binders.push(()=>{name.textContent=(music?.name?music.name+'。':'「音・テンポ連動」で、曲に合わせて設定を動かせます。')+'曲はブラウザの中だけで解析します。0フレーム目と曲の頭がそろい、MP4に音は入りません。';off.disabled=!music});
 }

 // ---------- 画面の組み立て ----------
 const groups=spec.sections.map((s,i)=>group(s,i<3)),has3D=spec.camera!==false,is3D=typeof spec.camera==='function'?spec.camera:()=>has3D;
 if(has3D)groups.push(group({title:'カメラ',show:is3D,items:[
  {note:'ドラッグ：回転 / ホイール・2本指：ズーム'},
  {buttons:CAMS.map(([t,yaw,pitch])=>[t,l=>l.set({yaw:round(yaw*DEG,1),pitch:round(pitch*DEG,1)})]),cols:4},
  {k:'yaw',label:'横の角度',min:-180,max:180,step:.5,fmt:v=>v.toFixed(1)+'°',hard:{min:-36000,max:36000}},{k:'pitch',label:'縦の角度',min:-88.8,max:88.8,step:.2,fmt:v=>v.toFixed(1)+'°'},{k:'dist',label:'距離',min:.3,max:12,step:.02,fmt:fmt.f2,hard:{max:40}},
  {k:'fov',label:'画角',min:15,max:90,step:1,fmt:fmt.deg,hard:{type:'number'}},{k:'autoCam',label:'自動カメラ',opts:{off:'なし',turn:'一周',sway:'揺れ',push:'寄り引き'}},
  {k:'camSec',label:'1周・1往復の時間',min:4,max:90,step:1,fmt:fmt.sec,show:s=>s.autoCam!=='off'},{k:'camAmt',label:'動きの大きさ',min:.05,max:1,step:.05,fmt:fmt.pct,show:s=>['sway','push'].includes(s.autoCam)}]},false));
 groups.push(group({title:'自動変化・音楽連動',items:[{custom:modUI},{k:'bpm',label:'テンポ (BPM)',min:50,max:200,step:1,fixed:true,fmt:v=>String(round(v,1)),hard:{type:'number'},show:s=>s.mods.some(m=>m.shape==='beat')||!!spec.usesBeat}]},false));
 buildingBlock();musicBlock();
 groups.push(group({title:'建物マスク',items:[{k:'maskUse',label:'絵を出す場所',opts:{off:'全面',wall:'黒い所を避ける',window:'黒い所だけ',...(spec.maskExtra||{})}},{note:()=>images.building?'':'建物の画像は、左の「素材・プロジェクト」で読み込みます。'}]},false));
 groups.push(group({title:'配色・背景',items:[{k:'colors',palette:true,label:spec.colorsLabel||'作品の配色（弱い → 強い）'},...(spec.colorItems||[]),{k:'background',color:true,label:'背景色 (Background)',presets:[{label:'黒',value:'#000000'},{label:'グリーン',value:'#00FF00'},{label:'標準GB',value:'#00B140'},{label:'ブルー',value:'#0000FF'}]}]},true));
 groups.push(group({title:'仕上げ',items:[{k:'gain',label:'明るさ',min:.2,max:2.5,step:.05,fmt:fmt.x,hard:{min:0}},{k:'bloom',label:'グロー（光のにじみ）',min:0,max:2,step:.05,fmt:fmt.off(fmt.f2)},{k:'bloomSize',label:'グローの広がり',min:0,max:1,step:.05,fmt:fmt.pct,show:s=>s.bloom>0},{k:'kaleido',label:'左右対称・万華鏡',opts:{0:'なし',1:'左右対称',4:'4',6:'6',8:'8',10:'10',12:'12',16:'16'}}]},false));
 groups.push(group({title:'時間・出力',items:[
  {k:'speed',label:'動きの速さ',min:.1,max:3,step:.05,fmt:fmt.x},{k:'warm',label:'助走（始まりを飛ばす時間）',min:0,max:30,step:1,fmt:fmt.off(fmt.sec),static:true},
  {k:'play',label:'つなぎ方',opts:{endless:'そのまま',loop:'ループ'},static:true},{note:s=>s.play==='loop'?'コンポジションの最後に、始まりの映像を重ねてつなげます（約0.5秒）。全体を書き出してください。':'コンポジションの長さは、タイムラインの「尺」で変えられます。'},
  {k:'fadeIn',label:'フェードイン',min:0,max:5,step:.1,fmt:fmt.off(fmt.sec),static:true,show:s=>s.play!=='loop'},{k:'fadeOut',label:'フェードアウト',min:0,max:5,step:.1,fmt:fmt.off(fmt.sec),static:true,show:s=>s.play!=='loop'},
  {k:'frameSize',label:'出力サイズ',static:true,opts:Object.fromEntries(Object.entries(SIZES).map(([k,v])=>[k,v[0]]))},{k:'output',label:'出力する素材',opts:OUTPUTS,static:true},
  {note:s=>s.output==='matte'?'黒背景の「通常」とこの素材を1本ずつ書き出すと、ルミナンスマットで透過合成できます。いつ書き出しても同じ動きになるので、2本がそろいます。':'黒背景なら、編集ソフトで「加算」や「スクリーン」にして建物に重ねられます。'}]},false));
 groups.at(-1).items.push(P.seed());made.add('seed');
 const paints=spec.paint!==false&&(spec.drag||spec.acts);
 if(paints)groups.push(group({title:'手で加えた動き',items:[{note:s=>s.strokes.length?`画面をなぞった跡とボタンの操作を ${s.strokes.length} 個記録しています。再生や書き出しでも、同じ時刻に同じ動きになります。`:'画面をなぞった跡とボタンの操作は、その時刻に記録されます。再生しながらでも、止めてからでも使えます。再生や書き出しでも、同じ動きになります。'},{buttons:[['記録をすべて消す',l=>l.set({strokes:[]})]]}]},false));
 const params=[P.data('look'),P.data('mods',{check:cleanMods}),P.data('strokes',{check:l=>Array.isArray(l)?l.filter(e=>Array.isArray(e)&&Number.isFinite(e[0])&&typeof e[1]==='string').slice(0,MAX):undefined})];
 for(const k in D)if(!made.has(k)&&!['look','mods','strokes','cam'].includes(k))params.push(P.data(k));
 function cleanMods(l){return Array.isArray(l)?l.slice(0,4).filter(m=>m&&items.get(m.k)?.min!==undefined&&Number.isFinite(m.to)&&Object.hasOwn(SHAPES,m.shape)).map(m=>({k:m.k,to:m.to,shape:m.shape,sec:Math.min(60,Math.max(1,+m.sec||8))})):undefined}

 // ---------- 見本・おまかせ ----------
 const KEEP=['background','frameSize','output','play','warm','fadeIn','fadeOut','seed','maskUse','bpm','strokes'];
 function lookOf(id){const own=looks[id][1],o={...structuredClone(D),...structuredClone(own),look:id};for(const k of KEEP)if(!(k in own))delete o[k];for(const [k,i] of items)if(i.shape&&!(k in own))delete o[k];o.strokes=[];return o}
 function random(){
  const id=lookIds[Math.floor(Math.random()*lookIds.length)],o=lookOf(id);
  for(const k of spec.jitter||[]){const it=items.get(k);if(!it)continue;if(it.opts){const v=Object.keys(it.opts),p=v[Math.floor(Math.random()*v.length)];o[k]=typeof D[k]==='number'?+p:p;continue}const v=(o[k]??D[k])+(it.max-it.min)*(Math.random()-.5)*(it.jit||.25);o[k]=+(Math.round(Math.min(it.max,Math.max(it.min,v))/it.step)*it.step).toFixed(6)}
  o.colors=[...THEMES[Math.floor(Math.random()*THEMES.length)][1]];o.seed=1+Math.floor(Math.random()*99999);spec.randomize?.(o);suite.edit(modern(o));toast(`「${looks[id][0]}」をもとに作りました`);
 }

 // ---------- 描画 ----------
 const loopLen=()=>state.play==='loop'&&suite.kf?.duration>=90?canvas.width*canvas.height>3e6?6:20:0;
 function matrices(){
  const c={...state.cam,fov:state.fov},n=suite.kf?.duration||LEN;let T=state.camSec;if(state.play==='loop'&&!suite.kf?.isAnimated('camSec'))T=n/FPS/Math.max(1,Math.round(n/FPS/T));const a=now/FPS/T*Math.PI*2;
  if(state.autoCam==='turn')c.yaw+=a;if(state.autoCam==='sway'){c.yaw+=Math.sin(a)*state.camAmt;c.pitch+=Math.sin(a*2)*state.camAmt*.12}if(state.autoCam==='push')c.dist*=1-Math.sin(a/2)**2*state.camAmt*.8;
  c.pitch=Math.max(-1.55,Math.min(1.55,c.pitch));return cameraMatrices(c,canvas.width/canvas.height);
 }
 const colors=(list=state.colors)=>{const a=new Float32Array(18);list.slice(0,6).forEach((c,i)=>a.set(hexToRgb(c).map(v=>v/255),i*3));return a};
 function common(){return {uPal:colors(),uPalN:state.colors.length,uTime:run('speed'),uFrame:frame,uSeed:state.seed,uRes:[canvas.width,canvas.height],uRatio:canvas.width/canvas.height}}
 function paint(outMode,clearBg,to=null,fade=1){
  const s=post.scene(canvas.width,canvas.height,engine.scene?.(state)||{});engine.render(s,state,frame);
  const dark=hexToRgb(state.background).every(v=>v<20)||clearBg;
  post.finish({mask:maskTex,maskMode:maskTex?({wall:1,window:2}[state.maskUse]||0):0,bloom:state.bloom,spread:state.bloomSize,gain:state.gain,kal:state.kaleido,bg:hexToRgb(state.background).map(v=>v/255),fade,dark,clearBg,outMode},to);
 }
 const COPY=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D a,b;uniform float k;void main(){o=mix(texture(a,uv),texture(b,uv),k);}`;
 const outMode=()=>state.output==='matte'?1:0,copy=i=>copies[i]||(copies[i]=kit.target(canvas.width,canvas.height,'rgba8'));
 function freeCopies(){copies.forEach(t=>t?.free());copies=[]}
 // ループ：見せ始める前の数コマを取っておき、終わりに重ねる（通常と背景なしの2通り）。最後のコマの続きが、ちょうど最初のコマになる
 function preroll(){const n=loopLen();origin=-n;for(let i=0;i<n;i++){frame=i;now=i-n;if(i)engine.step(state,i);paint(outMode(),false,copy(1+i*2));paint(0,true,copy(2+i*2))}if(n){frame=n;engine.step(state,n)}now=0}

 // ---------- 手で加えた動き ----------
 const MAX=6000,pointer={down:false,x:.5,y:.5,px:.5,py:.5,vx:0,vy:0,button:0,shift:false,inside:false};let stroke=null,held=null;// held＝描き始めた時のペンの設定
 function apply(e){
  const [,type,x,y,flag,tools]=e;if(type==='act'){engine[x]?.(state);return}
  if(type==='down')held=tools||null;if(type==='down')Object.assign(pointer,{down:true,x,y,px:x,py:y,button:flag&2,shift:!!(flag&1)});else if(type==='move')Object.assign(pointer,{px:pointer.x,py:pointer.y,x,y});else pointer.down=false;
  engine.pointer?.(type,pointer,held?new Proxy(state,{get:(s,k)=>Object.hasOwn(held,k)?held[k]:s[k]}):state);
 }
 let byFrame=null,byList=null;
 function events(f){const l=state.strokes;if(stroke)return;if(byList!==l){byList=l;byFrame=new Map;for(const e of l){const a=byFrame.get(e[0]);a?a.push(e):byFrame.set(e[0],[e])}}if(pointer.down){pointer.px=pointer.x;pointer.py=pointer.y}for(const e of byFrame.get(f)||[])apply(e)}
 function record(list){const l=suite.kf.doc.base.strokes;if(l.length+list.length>MAX){toast('記録がいっぱいです。「手で加えた動き」で消してください');return}suite.edit({strokes:[...l,...list].sort((a,b)=>a[0]-b[0])})}
 const act=name=>record([[suite.transport.frame,'act',name]]);

 // ---------- 起動 ----------
 function sizeOf(v=state){const s=SIZES[v.frameSize]||SIZES.hd,im=images.building?.canvas;if(v.frameSize!=='image')return {width:s[1],height:s[2]};if(!im)return {width:1920,height:1080};
  const k=Math.min(1,4096/im.width,2304/im.height,Math.sqrt(8294400/(im.width*im.height)));return {width:Math.max(2,Math.round(im.width*k/2)*2),height:Math.max(2,Math.round(im.height*k/2)*2)}}
 let woke='';const shape=()=>JSON.stringify(resets.map(k=>state[k]));
 function display(f,{hq,alpha}){
   if(!alpha&&stroke)stroke.shown=f;now=f;const n=suite.kf?.duration||LEN,over=loopLen(),k=f-(n-over),o=alpha?0:outMode();let fade=1;
   if(state.play!=='loop'){if(state.fadeIn)fade*=Math.min(1,f/FPS/state.fadeIn);if(state.fadeOut)fade*=Math.min(1,Math.max(0,n-1-f)/FPS/state.fadeOut)}
   if(over&&k>=0&&copies[1+k*2]){paint(o,!!alpha,copy(0));const w=(k+1)/(over+1);kit.draw(kit.program(COPY),{a:copy(0).tex,b:copy((alpha?2:1)+k*2).tex,k:w*w*(3-2*w)})}else paint(o,!!alpha,null,fade);
   if(!hq&&!alpha)engine.after?.(state,f);
 }
 function wake(f){woke=shape();origin=f;frame=0;now=f;if(pointer.down){pointer.down=false;engine.pointer?.('up',pointer,state)}engine.reset(state)}
 Object.defineProperties(api,Object.getOwnPropertyDescriptors({set,act,run,toast,common,colors,matrices,shapeCanvas,shapeField,maskField,beatAt,musicAt,pointer,download,restart(){},fail:suite.fail,
  apply:set,refresh:()=>suite.schedule(),redraw(){},busy:()=>suite.busy(),
  get kit(){return kit},get frame(){return frame},get time(){return frame/FPS},get now(){return now},get music(){return music},get mask(){return maskTex},get size(){return [canvas.width,canvas.height]}}));
 try{kit=createKit(canvas);post=createPost(kit);const s=sizeOf();canvas.width=s.width;canvas.height=s.height;engine=spec.engine(api)}catch(e){suite.fail(e)}
 api.engine=engine;
 const sampleValues=lookIds.map(id=>looks[id][1]),formulas=new Map(texts.map(i=>[i.k,i]));
 suite.start({
  state,groups,params,samples:sampleValues,outputs:OUTPUTS,sim:true,simIds:['strokes','mods','play','frameSize','warm',...resets],derive,rates:{camSec:'period',...spec.rates},duration:LEN,
  begin(){wake(0);const n=Math.round(state.warm*FPS);for(let i=1;i<=n;i++){frame=now=i;engine.step(state,i);if(i%10===9)kit.gl.flush()}frame=now=0;preroll();events(0)},
  advance(f){if(suite.due(resets,f))wake(f);else{now=f;frame=f-origin;engine.step(state,frame)}events(f)},
  // 形を作り直す設定や出力サイズを変えた直後は、計算し直すまで前の絵のままにする
  show(f,o){try{display(f,o)}catch(e){if(woke===shape())throw e}},
  changed(keys){for(const k of keys)engine.changed?.(k)},
  guard(c){for(const [k,v] of Object.entries(c)){const it=formulas.get(k);if(!it||typeof v!=='string')continue;try{if(it.vars)parseFormula(v,it.vars);it.check?.(v)}catch(e){toast(`${it.label.replace(/ =$/,'')}：${e.message}`);return false}}return true},
  companion(c){const ids=Object.keys(c),it=ids.length===1&&items.get(ids[0]);return it?.pick?modern(gather(()=>it.pick(c[ids[0]],api))):{}},
  size:sizeOf,resize(w,hh){canvas.width=w;canvas.height=hh;freeCopies();buildMask();woke='';engine?.resize?.(w,hh);if(ready)queueMicrotask(()=>void suite.reload())},
  quality:2,ready:()=>!!engine,file:v=>`${spec.file}-${v.look||'custom'}-seed${v.seed}`,
  follow(f,playing,started){if(!player)return;const t=f/FPS;if(playing&&t<player.duration){if(started||Math.abs(player.currentTime-t)>.25)player.currentTime=t;if(player.paused)player.play().catch(()=>{})}else if(!player.paused)player.pause()},
  looks:lookIds.map(id=>({id,label:looks[id][0],colors:looks[id][1].colors||D.colors})),looksTitle:'見本',look:v=>v.look,pick:id=>suite.edit(lookOf(id)),
  themes:THEMES.map(([label,c])=>({label,colors:c,change:{colors:[...c]}})),random,reseed:true,reset:()=>({frameSize:state.frameSize}),
  favorites:{key:'lab_'+spec.no+'_favs_v1',former:'lab_'+formerNo(spec.no)+'_favs_v1',max:12,label:(v,c)=>({colors:c.colors||D.colors,text:`${looks[c.look]?.[0]||'設定'}・シード ${c.seed}`}),read(v,c){const m=modern(v),o={...c};for(const p of suite.params)if(p.id in m&&!(p.id in v)&&p.id!=='output')o[p.id]=m[p.id];if(typeof v.size==='string'&&items.get('size'))o.size=D.size;o.look=Object.hasOwn(looks,String(c.look))?c.look:lookIds[0];return o}},
  oldFile:j=>(j?.work===spec.no||j?.work===formerNo(spec.no))&&j.state?j.state:null,
  media:()=>[...Object.values(images).map(i=>i.name),...(music?[music.name]:[])],
  refresh(v){canvas.dataset.drag=dragMode(v);for(const f of binders)f(v)}
 });
 ready=true;

 // ---------- 画面の操作 ----------
 function dragMode(v=state){return spec.drag?spec.drag(v):is3D(v)?'camera':'none'}
 const pointers=new Map;let pinch=0;const at=e=>{const r=canvas.getBoundingClientRect();return [round((e.clientX-r.left)/r.width,4),round(1-(e.clientY-r.top)/r.height,4)]};
 const put=e=>{e[0]=stroke.still?stroke.from:suite.transport.playing?stroke.shown:Math.min(suite.kf.duration-1,stroke.from+Math.floor((performance.now()-stroke.at)*FPS/1000));stroke.list.push(e);try{apply(e)}catch(x){suite.fail(x)}suite.redraw()};
 canvas.addEventListener('pointerdown',e=>{
  if(suite.busy())return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;if(dragMode()!=='paint'||stroke)return;
  const from=suite.transport.frame,playing=suite.transport.playing;stroke={list:[],shown:from,from,at:performance.now(),still:!playing&&(typeof spec.still==='function'?spec.still(state):!!spec.still),paused:!playing,id:e.pointerId};
  put([0,'down',...at(e),(e.shiftKey?1:0)+(e.button===2?2:0),...(spec.tools?[Object.fromEntries(spec.tools.map(k=>[k,state[k]]))]:[])]);
 });
 canvas.addEventListener('pointermove',e=>{
  const was=pointers.get(e.pointerId);if(!was||suite.busy())return;
  if(stroke){if(e.pointerId===stroke.id)put([0,'move',...at(e)]);return}if(dragMode()!=='camera')return;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size>1){const [a,b]=[...pointers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;return}
  const r=canvas.clientHeight;set({yaw:round(state.yaw-(e.clientX-was[0])/r*3*DEG,2),pitch:round(Math.max(-88.8,Math.min(88.8,state.pitch+(e.clientY-was[1])/r*3*DEG)),2)});
 });
 const up=e=>{pointers.delete(e.pointerId);pinch=0;if(stroke&&e.pointerId===stroke.id){put([0,'up',...at(e)]);const {list,still,paused}=stroke;stroke=null;record(list);if(paused&&!still)toast('今のフレームから先に、なぞった動きを記録しました。再生すると見られます')}};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('contextmenu',e=>e.preventDefault());
 function zoom(k){set({dist:round(Math.max(.3,Math.min(40,state.dist*k)))})}
 canvas.addEventListener('wheel',e=>{if(!has3D||!is3D(state)||suite.busy())return;e.preventDefault();zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0015))},{passive:false});
 return api;
}
