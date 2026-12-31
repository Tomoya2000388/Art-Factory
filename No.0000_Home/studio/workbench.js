// Art Factory 制作ツールの組み立て部品（No.T-0009番台以降で任意に利用）。
// 設定の一覧（spec）を渡すと、Studio V2（suite.js）の画面に、見本・配色・建物画像・カメラ・仕上げなどをまとめて用意する。
// 作品固有の計算と描画は、各作品の engine に書く。同じフレームは、いつ・どの順に描いても同じ絵にすること。
import {hexToRgb} from './studio.js?v=20261228-3';
import {mansion,mansionBlack} from './mansion.js?v=20261231-14';
import {createSuite,P,BACKGROUNDS} from './suite.js?v=20261231-14';
import {createBuildingImages,sortPictures,combine,isBuildingDrop} from './building-images.js?v=20261231-14';
import {formerNo} from './keyframes.js?v=20261231-14';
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
export const text=(key,label,{max=200,hint='',when:shown}={},when=shown)=>({type:'text',key,label,max,hint,when});
// ---------- 数値の表示 ----------
export const fmt={f1:v=>v.toFixed(1),f2:v=>v.toFixed(2),x:v=>v.toFixed(2)+'x',pct:v=>Math.round(v*100)+'%',sec:v=>v.toFixed(1)+' 秒',deg:v=>Math.round(v)+'°',or0:(f,zero='なし')=>v=>v?f(v):zero,sign:v=>(v>0?'+':'')+v.toFixed(2)};
export function random(seed){let a=(seed*2654435761)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const SIZES={hd:['1920×1080',1920,1080],uhd:['3840×2160',3840,2160],wide:['3840×1080',3840,1080],square:['1080×1080',1080,1080],tall:['1080×1920',1080,1920],image:['建物の画像と同じ',0,0]};
const BASE={background:'#000000',glow:0,glowSize:1,mirror:'off',mask:'black',size:'hd',seed:1,play:'endless',loopSec:10,inSec:3,holdSec:3,outSec:2};
const CAMERA={yaw:0,pitch:0,dist:10,panX:0,panY:0,autoCam:'off',camSec:16,camAmp:25};
const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))k in e?e[k]=v:e.setAttribute(k,v);e.append(...kids);return e};

// 見本の建物は、全作品共通の洋館
export const sampleBuilding=(w,h)=>mansionBlack(w,h);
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
 const DEFAULTS={...BASE,...(spec.camera?CAMERA:{}),...spec.defaults,output:'normal'},state=structuredClone(DEFAULTS),lookIds=Object.keys(spec.looks),colorKey=spec.colorKey||'colors';
 DEFAULTS.preset=state.preset=lookIds[0];
 const plays=spec.plays||{endless:'ずっと動く',loop:'ループ',once:'登場→退場'},outputs={normal:'通常',matte:'白黒マット',...Object.fromEntries(Object.entries(spec.outputs||{}).map(([k,v])=>[k,v[0]]))};
 const suite=createSuite({no:spec.no,title:spec.title}),{canvas,toast}=suite,ctx=canvas.getContext('2d'),sources={},media=[];
 let engine=null,width=0,height=0,maskOpaque=false,resetting=false,now={frame:0,hq:false,alpha:false};
 const videos=()=>Object.values(sources).filter(s=>s?.video);
 // ---------- 時間 ----------
 const total=(s=state)=>s.play==='loop'?Math.max(1,Math.round(s.loopSec*FPS)):s.play==='once'?Math.max(1,Math.round((s.inSec+s.holdSec+s.outSec)*FPS)):Infinity;
 // ループでは、尺が1周より長くても同じ動きをくり返す。「登場→退場」は、終わった後もその姿のままにする
 const wrap=f=>state.play==='loop'?f%total():f;
 // 1コマぶんの時刻情報。phase(名前,速さ)は、ループ時に必ず整数周して元に戻る角度を返す。
 // 速さは「s.設定*数」のように、呼ぶ直前に読むこと（キーで速さを変えても動きが飛ばない。対象は spec.rates）
 function moment(at=now){
  const frame=wrap(at.frame),t=frame/FPS,n=total(),loop=state.play==='loop',once=state.play==='once';
  return {frame,t,total:n,loop:loop?frame/n:null,output:at.alpha?'normal':state.output,seed:state.seed,width,height,recording:at.hq,
   enter:once?(state.inSec?clamp(t/state.inSec,0,1):1):1,exit:once?(state.outSec?clamp((t-state.inSec-state.holdSec)/state.outSec,0,1):0):0,
   phase(name,speed){
    if(loop){const turns=Math.round(speed*state.loopSec/TAU)||(speed?Math.sign(speed):0);return TAU*turns*suite.progress(frame,n)}
    return speed*t;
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
 // ---------- 合成（背景・グロー・左右対称・建物の黒い部分・マット） ----------
 const small=[1,2,3,4,5].map(()=>{const c=el('canvas');return [c,c.getContext('2d')]});
 function overlay(g){
  const m=sources.building;if(!m||state.mask==='off')return;
  g.globalCompositeOperation=state.mask==='cut'&&!maskOpaque?'destination-out':maskOpaque?'multiply':'source-over';
  // 画像の比率が違うときは、出力いっぱいに広げて合わせる
  g.drawImage(m.el,0,0,width,height);g.globalCompositeOperation='source-over';
 }
 function compose(g){
  const m=moment(),{output}=m,transparent=now.alpha,src=engine.render(state,m),matte=output==='matte'&&!transparent,plain=output==='normal'||transparent;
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

 // ---------- 大きさ ----------
 function sizeOf(v){
  const [,w,h]=SIZES[v.size],b=sources.building;if(v.size!=='image')return {width:w,height:h};if(!b)return {width:1920,height:1080};
  const k=Math.min(1,4096/b.w,2304/b.h,Math.sqrt(8294400/(b.w*b.h)));return {width:Math.floor(b.w*k/2)*2,height:Math.floor(b.h*k/2)*2};
 }
 // ---------- 画像・動画の読み込み（ブラウザの中だけで処理） ----------
 function setSource(key,s){
  const old=sources[key];if(old?.url){URL.revokeObjectURL(old.url);old.el.pause?.()}
  if(s instanceof HTMLCanvasElement)s={el:s,w:s.width,h:s.height,name:'見本'};
  sources[key]=s?{version:(old?.version||0)+1,...s}:null;
  if(key==='building'){
   maskOpaque=false;if(s){const c=el('canvas',{width:64,height:64}),g=c.getContext('2d');g.drawImage(s.el,0,0,64,64);const d=g.getImageData(0,0,64,64).data;maskOpaque=true;for(let i=3;i<d.length;i+=4)if(d[i]<250){maskOpaque=false;break}}
   suite.applySize();
  }
  engine?.source?.(key,sources[key],state);suite.schedule();void suite.reload().then(()=>suite.settle());
 }
 async function load(item,file){
  if(suite.busy()){toast('書き出しが終わってから読み込んでください');return}
  try{
   if(item.read){const s=await item.read(file);setSource(item.key,{w:0,h:0,...s,name:file.name});return}
   if(file.type.startsWith('video/')&&item.video){
    const url=URL.createObjectURL(file),v=el('video',{src:url,muted:true,loop:true,playsInline:true});
    await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=()=>no(Error('この動画は、このブラウザで再生できません。H.264のMP4などでお試しください。'))});
    setSource(item.key,{el:v,w:v.videoWidth,h:v.videoHeight,video:true,url,name:file.name});
   }else{
    const url=URL.createObjectURL(file),img=new Image;img.src=url;try{await img.decode()}catch{throw Error('この画像は読み込めませんでした。PNGかJPEGでお試しください。')}finally{setTimeout(()=>URL.revokeObjectURL(url),1000)}
    const iw=img.naturalWidth||1920,ih=img.naturalHeight||1080,k=Math.min(1,4096/Math.max(iw,ih)),c=el('canvas',{width:Math.round(iw*k),height:Math.round(ih*k)});c.getContext('2d').drawImage(img,0,0,c.width,c.height);setSource(item.key,{el:c,w:c.width,h:c.height,name:file.name});
   }
   toast(`「${file.name}」を読み込みました`);
  }catch(e){toast(e.message||'読み込めませんでした')}
 }
 // 読み込んだ動画を、今のフレームの時刻に合わせる
 async function prepare(frame){
  const list=videos();if(!list.length)return false;const at0=wrap(frame)/FPS;
  await Promise.all(list.map(s=>new Promise(done=>{
   const v=s.el,at=at0%Math.max(.04,v.duration||1);v.pause();
   const finish=()=>{clearTimeout(timer);v.removeEventListener('seeked',finish);s.version++;done()},timer=setTimeout(finish,3000);
   v.addEventListener('seeked',finish);v.currentTime=Math.min(at+.001,Math.max(0,(v.duration||1)-.01));
  })));
 }
 function follow(frame,playing,started){
  for(const s of videos()){const v=s.el;if(!playing){v.pause();continue}
   const d=v.duration||1,want=wrap(frame)/FPS%d;if(started||Math.abs(v.currentTime-want)>.35&&Math.abs(v.currentTime-want)<d-.35)v.currentTime=want;if(v.paused)v.play().catch(()=>{})}
 }
 // ---------- 設定の一覧 ----------
 const api={state,sources,toast,setSource,
  set:change=>{Object.assign(state,structuredClone(change))},apply:change=>{Object.assign(state,structuredClone(change))},
  // 形の作り直しが要る設定が途中のキーで変わった時は、そのフレームから作り直す
  restart(){if(resetting)engine.reset?.(state,moment())},
  progress:(f,n)=>suite.progress(f,n),pickLook:id=>suite.edit(lookChange(id)),
  get engine(){return engine},get frame(){return now.frame},get width(){return width},get height(){return height},get failed(){return suite.failed}};
 const FIXED=new Set(['play','size','loopSec','inSec','holdSec','outSec',...(spec.fixed||[])]),made=new Map;
 function convert(i){
  const when=i.when&&(v=>!!i.when(v,api)),o={when,...(FIXED.has(i.key)?{static:true}:{})};
  if(i.type==='note'){const p=el('p',{className:'v2-help'}),box=el('div',{className:'v2-extra'},p);return {el:box,show:when||(()=>true),update:v=>{p.textContent=typeof i.text==='function'?i.text(v,api):i.text}}}
  if(i.type==='action')return {el:el('div',{className:'v2-extra'},el('div',{className:'v2-stack'},el('button',{type:'button',textContent:i.label,onclick:()=>{if(!suite.busy())i.run(api)}}))),show:when||(()=>true),update(){}};
  if(i.type==='media'){media.push(i);return null}
  if(i.el)return i;
  // 同じ設定を、条件ごとに違う名前で並べている時は1つにまとめる
  const old=made.get(i.key);if(old){old.min=Math.min(old.min,i.min);old.max=Math.max(old.max,i.max);old.soft=[old.min,old.max];const w=old.when;old.when=w&&when?v=>w(v)||when(v):undefined;return null}
  const p=i.type==='range'?P.range(i.key,i.label,i.min,i.max,i.step,{format:i.format,...o,...i.hard}):i.type==='choice'?P.choice(i.key,i.label,i.items,o):i.type==='toggle'?P.toggle(i.key,i.label,o):i.type==='palette'?P.colors(i.key,i.label,i.max,o):i.type==='color'?P.color(i.key,i.label,{presets:i.presets,...o}):i.type==='text'?P.text(i.key,i.label,i.max,{...o,hint:i.hint}):null;
  made.set(i.key,p);return p;
 }
 const group=(label,items,open)=>({id:label,label,items:items.map(convert).filter(Boolean),open});
 const button=(label,run)=>el('button',{type:'button',textContent:label,onclick:run});
 const groups=[...spec.sections.map(([label,items],i)=>group(label,items,i<3))];
 if(spec.camera){
  const {min=2,max=40}=spec.camera,deg=v=>v.toFixed(1)+'°',far={min:.05,max:500};
  groups.push(group('カメラ',[
   {el:el('div',{className:'v2-extra'},el('p',{className:'v2-help',textContent:'プレビューをドラッグ：回転　/　ホイール・ピンチ：寄り引き　/　右ドラッグ・Shift＋ドラッグ：移動'}),el('div',{className:'v2-stack four'},...[['正面',0,0],['斜め',35,25],['真上',0,88],['見上げ',0,-35]].map(([n,y,p])=>button(n,()=>api.set({yaw:y,pitch:p,panX:0,panY:0}))))),show:()=>true,update(){}},
   {...range('yaw','回転（横）',-180,180,.1,deg),hard:{min:-36000,max:36000}},range('pitch','回転（縦）',-88,88,.1,deg),{...range('dist','距離',min,max,.1,fmt.f1),hard:far},
   {...range('panX','移動（横）',-4,4,.01,fmt.f2),hard:{min:-100,max:100}},{...range('panY','移動（縦）',-4,4,.01,fmt.f2),hard:{min:-100,max:100}},
   choice('autoCam','自動カメラ',{off:'なし',turn:'一周',sway:'揺れ',push:'寄る'},4),range('camSec','1往復・1周の時間',4,60,1,fmt.sec,s=>s.autoCam!=='off'),range('camAmp','動きの大きさ',5,80,1,String,s=>['sway','push'].includes(s.autoCam))]));
 }
 if(spec.themes)groups.push(group('配色',spec.colorItems||[palette('colors','作品の配色')]));
 groups.push(group('仕上げ・背景',[range('glow','グロー（光のにじみ）',0,2,.05,fmt.or0(fmt.f2)),range('glowSize','グローの広がり',0,2.5,.1,fmt.f1,s=>s.glow>0),choice('mirror','左右対称',{off:'なし',on:'左半分を右へ映す'},2),{...color('background','背景色 (Background)'),presets:BACKGROUNDS}]));
 if(spec.building!==false){
  groups.push(group('建物の画像（Black・Nothing）',[choice('mask','黒い部分',{black:'黒を重ねる',cut:'切り抜く',off:'重ねない'},3),...(spec.buildingItems||[])]));
 }
 groups.push(group('再生',[...(Object.keys(plays).length>1?[choice('play','再生のしかた',plays)]:[]),...(spec.playItems||[range('loopSec','1周の長さ',3,30,1,fmt.sec,s=>s.play==='loop'),range('inSec','登場の時間',0,10,.1,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,20,.1,fmt.sec,s=>s.play==='once'),range('outSec','退場の時間',0,10,.1,fmt.sec,s=>s.play==='once')])]));
 {const g=group('出力',[choice('size','サイズ',Object.fromEntries(Object.entries(SIZES).filter(([k])=>k!=='image'||spec.building!==false).map(([k,v])=>[k,v[0]]))),choice('output','出力する素材',outputs),
  note(v=>v.output==='normal'?'背景色の上に作品を描きます。':v.output==='matte'?'作品がある所が白くなります。設定を変えずに「通常」（黒背景）と1本ずつ書き出すと、ルミナンスマットで合成できます。':spec.outputs[v.output]?.[1]||'')]);g.items.splice(-1,0,P.seed());groups.push(g);made.set('seed',{})}
 // 一覧に無い値：点の並びはキーを打てる項目に、それ以外は保存だけ行う
 const params=[P.data('preset')],extra=[];
 for(const k in DEFAULTS){if(made.has(k)||k==='preset')continue;const v=DEFAULTS[k],o=spec.points?.[k];if(o)extra.push([o.group,P.points(k,o.label,{...o,when:o.when}),k]);else{params.push(P.data(k));if(k in spec.defaults)console.info('画面に出ていない設定',k)}}
 for(const [id,p] of extra){const g=groups.find(x=>x.label===id);g.items.push(p)}

 // ---------- 素材（左のパネル） ----------
 const files=media.map(item=>{
  const file=el('input',{type:'file',hidden:true,accept:item.accept||(item.video?'image/*,video/*':'image/*')}),clear=button('外す',()=>{if(!suite.busy())setSource(item.key,null)}),name=el('p',{className:'v2-help'});
  file.onchange=()=>{if(file.files[0])void load(item,file.files[0]);file.value=''};
  const row=el('div',{className:'v2-stack three'},button('読み込む…',()=>file.click()),...(item.sample?[button('見本',()=>{if(!suite.busy())setSource(item.key,item.sample())})]:[]),clear);
  return {item,box:suite.block('project',item.label,row,name,file),update(){const s=sources[item.key];clear.disabled=!s;name.textContent=s?`${s.name}${s.w?`（${s.w}×${s.h}）`:''}`:item.hint}};
 });
 let bPics={},bSample='';
 const pictures=spec.building===false?null:createBuildingImages(suite,{load:loadBuilding,locked:()=>{if(!suite.busy())return false;toast('書き出しが終わってから読み込んでください');return true},samples:{mansion:'洋館'},use:'この作品では、BlackとNothingの黒い所を使います（Lineは絵には使いません）。',
  sample(){const {black,line,nothing}=mansion();bPics={black,line,nothing};bSample='mansion';suite.edit({size:'wide'});setSource('building',mansionBlack());pictures.update(bPics,{sample:bSample})},clear(){bPics={};bSample='';setSource('building',null);pictures.update()}});
 async function loadBuilding(list,slot=''){
  try{
   const {pics,photo,warn}=await sortPictures(list,slot,bSample?{}:bPics);if(!Object.keys(pics).length){toast('この作品はCompare（写真）を使いません。BlackかNothingを選んでください');return}
   bPics=pics;bSample='';const c=combine(pics),[,w,hh]=SIZES[state.size];if(state.size!=='image'&&Math.abs(Math.log(c.width/c.height/(w/hh)))>.02)suite.edit({size:'image'});
   setSource('building',{el:c,w:c.width,h:c.height,name:Object.values(pics).map(p=>p.name).join('、')});pictures.update(pics);toast(warn||'建物の画像を読み込みました')
  }catch(e){toast(e.message||'読み込めませんでした')}
 }
 const stage=suite.stage;
 stage.addEventListener('dragover',e=>{if(!files.length&&!pictures)return;e.preventDefault();stage.classList.add('v2-drop')});stage.addEventListener('dragleave',()=>stage.classList.remove('v2-drop'));
 stage.addEventListener('drop',e=>{e.preventDefault();stage.classList.remove('v2-drop');const l=[...e.dataTransfer.files];if(l.length&&pictures&&(!files.length||isBuildingDrop(l)))void loadBuilding(l);else if(l[0]&&files.length)void load(files[0].item,l[0])});

 // ---------- 見本・おまかせ ----------
 const keep=['play','loopSec','inSec','holdSec','outSec','background','mask','size','seed','output',...(spec.keep||[])];
 const lookOf=id=>{const s={...structuredClone(DEFAULTS),...structuredClone(spec.looks[id][1])};for(const k of keep)if(!(k in spec.looks[id][1]))delete s[k];return s},lookChange=id=>({...lookOf(id),preset:id});
 function random_(){
  const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(lookIds),next={...lookChange(id),...(spec.themes?structuredClone(pick(spec.themes)[1]):{}),seed:1+Math.floor(Math.random()*99999)};
  for(const k of spec.vary||[]){const p=made.get(k);if(!p?.id)continue;
   if(p.type==='int'||p.type==='number'){const [a,b]=p.soft,v=(next[k]??state[k])+(Math.random()-.5)*.4*(b-a);next[k]=+clamp(Math.round((v-a)/p.step)*p.step+a,a,b).toFixed(4)}
   if(p.type==='enum'&&Math.random()<.5)next[k]=pick(p.options)[0];
  }
  suite.edit(next);toast(`「${spec.looks[id][0]}」をもとに作りました`);
 }

 try{engine=spec.engine(api);engine.canvas?.addEventListener('webglcontextlost',e=>{e.preventDefault();suite.fail(Error('描画が中断されました。'))})}catch(e){suite.fail(e)}
 const holds=k=>['enum','bool','seed','text','colors','color'].includes(made.get(k)?.type);
 const step=(frame,begin)=>{
  now={frame,hq:true,alpha:false};void state.size;// 大きさが変わった時も計算し直す
  const m=moment();if(begin||state.play==='loop'&&m.frame===0&&!state.seamless)engine.reset?.(state,m);else engine.step(state,m);
 };
 suite.start({
  state,groups,params,samples:[...lookIds.map(id=>spec.looks[id][1]),...(spec.themes||[]).map(t=>t[1])],outputs,sim:!!spec.sim,rates:{camSec:'period',...spec.rates},seamless:v=>v.play==='loop',
  begin:f=>step(f,true),
  advance(f){step(f,false)},
  ...(spec.sim&&engine?.save?{save:()=>engine.save(),load:s=>engine.load(s)}:{}),
  changed(keys,_,stepping,f){
   if(!spec.sim){engine?.changed?.(state,keys);return}
   // 途中のキーで形やシードが切り替わったら、そのフレームから育て直す（数値は、キーの位置に来た時に育て直す）
   const list=stepping?keys.filter(k=>holds(k)||suite.due([k],f)):[];if(!list.length)return;
   resetting=true;try{if(list.includes('seed'))api.restart();else engine?.changed?.(state,list)}finally{resetting=false}
  },
  show(frame,{hq,alpha}){now={frame,hq,alpha};if(suite.playing&&!hq)for(const s of videos())s.version++;compose(ctx)},
  prepare,follow,exactMedia:()=>videos().length>0,ready:()=>!!engine,
  size:sizeOf,resize(w,h){width=canvas.width=w;height=canvas.height=h;engine?.resize?.(w,h)},quality:1.7,file:v=>`${spec.file}-${v.preset}`,cycle:total,
  looks:lookIds.map(id=>({id,label:spec.looks[id][0],colors:spec.looks[id][1][colorKey]||DEFAULTS[colorKey]||['#888888']})),look:v=>v.preset,pick:id=>suite.edit(lookChange(id)),
  themes:spec.themes?.map(([label,change])=>({label,colors:change[colorKey],change})),random:random_,reseed:true,reset:()=>({}),
  favorites:{key:`artfactory_${spec.no}_favorites`,former:`artfactory_${formerNo(spec.no)}_favorites`,max:20,
   // 以前の画面では、見本の名前を look に保存していた
   read:(v,c)=>({...c,preset:Object.hasOwn(spec.looks,String(v.preset??v.look))?v.preset??v.look:lookIds[0]}),
   label:(v,c)=>({colors:c[colorKey],text:`${spec.looks[v.preset??v.look]?.[0]||'設定'}（シード ${Number(v.seed)||1}）`})},
  oldFile:d=>(d?.work===spec.no||d?.work===formerNo(spec.no))&&d.state&&typeof d.state==='object'?d.state:null,
  media:()=>Object.values(sources).filter(s=>s&&s.name!=='見本').map(s=>s.name),
  refresh(){for(const f of files)f.update()}
 });

 // ---------- プレビューの操作 ----------
 const at=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]},pointers=new Map;let pinch=0;
 const poke=(type,e)=>{if(!spec.camera&&engine?.pointer&&!suite.busy()){engine.pointer(type,...at(e),state);suite.redraw()}};
 canvas.style.touchAction='none';if(spec.camera||engine?.pointer)canvas.style.cursor=spec.camera?'grab':'crosshair';
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;poke('down',e)});
 canvas.addEventListener('pointermove',e=>{
  const p=pointers.get(e.pointerId);if(!p||suite.busy())return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(!spec.camera){poke('move',e);return}
  if(pointers.size>1){const [a,b]=[...pointers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;return}
  const h=canvas.clientHeight;if(e.buttons&2||e.shiftKey){const k=state.dist*.73/h;api.set({panX:state.panX-dx*k,panY:state.panY+dy*k})}else api.set({yaw:state.yaw-dx/h*180,pitch:clamp(state.pitch+dy/h*180,-88,88)});
 });
 for(const n of ['pointerup','pointercancel'])canvas.addEventListener(n,e=>{if(pointers.delete(e.pointerId))poke('up',e)});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 const zoom=k=>api.set({dist:clamp(state.dist*k,spec.camera.min||2,spec.camera.max||40)});
 if(spec.camera)canvas.addEventListener('wheel',e=>{e.preventDefault();if(!suite.busy())zoom(Math.exp(clamp(e.deltaY,-100,100)*.0012))},{passive:false});
 globalThis.workbench=api;return api;
}
