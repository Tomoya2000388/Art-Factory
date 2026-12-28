// 制作画面の土台。建物の読み込み、再生、録画、設定のUIをまとめ、作品側は「設定の一覧」と「3Dの作り方」だけを書く。
// 座標: 画面の高さを10とする。x右・y上・z手前、壁は z=0。視点を動かしても z=0 の面は必ず元の画素の位置に写る
import {createStudio,bindRange,bindPalette,bindColor,isShortcut,normalizeHex} from '../../No.0000_Home/studio/studio.js?v=20261228-3';
import * as THREE from '../vendor/three.r170.module.min.js';
import {createPipeline,makeEnvironment} from './render.js';
import {analyze,inkRatio} from './building.js';
import {WALLS,paintWall,traceShapes} from './wall.js';
import {sampleBuilding} from './samples.js';
export {THREE};
const FPS=30,FAV_MAX=12,$=id=>document.getElementById(id);
// 設定の部品。R=スライダー、C=選択ボタン、K=単色、N=説明文
export const R=(id,label,min,max,step,def,fmt=v=>String(v),opt={})=>({t:'range',id,label,min,max,step,def,fmt,...opt});
export const C=(id,label,items,def,opt={})=>({t:'choice',id,label,items,def,...opt});
export const K=(id,label,def,opt={})=>({t:'color',id,label,def,...opt});
export const N=(text,opt={})=>({t:'note',text,...opt});
export const f={pct:v=>Math.round(v*100)+'%',off:(g,z='なし')=>v=>v?g(v):z,sec:v=>v.toFixed(1)+' 秒',x:v=>v.toFixed(2)+' 倍',n1:v=>v.toFixed(1),n2:v=>v.toFixed(2),deg:v=>Math.round(v)+'°',int:v=>String(Math.round(v)),side:v=>v===0?'中央':(v<0?'左 ':'右 ')+Math.round(Math.abs(v)*100)+'%',tall:v=>v===0?'中央':(v<0?'下 ':'上 ')+Math.round(Math.abs(v)*100)+'%'};
export const THEMES=[['白い光',['#FFFFFF']],['電球',['#FFE2A8','#FF9A3C']],['シアン',['#8FF6FF','#1F8BFF']],['ネオン',['#FF4FD8','#7A5CFF','#31E1FF']],['炎',['#FFF0B0','#FF7A1A','#FF2A2A']],['森',['#D8FF7A','#2ED68A']],['金',['#FFF3C9','#E8B64A']],['虹',['#FF4D4D','#FFD24D','#4DFF88','#4DC3FF','#B04DFF']]];
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)},TAU=Math.PI*2;
export const rng=seed=>{let a=(seed*2654435761)>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}};
export const EASE={linear:t=>t,soft:t=>t*t*(3-2*t),inout:t=>t<.5?4*t**3:1-(2-2*t)**3/2,out:t=>1-(1-t)**3,in:t=>t**3,back:t=>{const c=1.4;return 1+(c+1)*(t-1)**3+c*(t-1)**2},bounce:t=>{const n=7.5625,d=2.75;return t<1/d?n*t*t:t<2/d?n*(t-=1.5/d)*t+.75:t<2.5/d?n*(t-=2.25/d)*t+.9375:n*(t-=2.625/d)*t+.984375}};

export function runWork(spec){
 const SAMPLES_NAME='見本';
 const wallOn=spec.wall!==false,common={
  time:[R('dur','1本の長さ',2,60,.5,10,f.sec)],
  wall:wallOn?[C('wall','壁の絵柄',WALLS,'stone',{cols:3}),K('wallColor','壁の色','#D9CDBB'),R('winGlow','窓明かり',0,3,.05,.8,f.off(f.pct)),K('winColor','窓明かりの色','#FFC878')]:[],
  view:[R('persp','視点の距離（近いほど迫力）',.3,3,.05,.8,v=>'横幅の '+v.toFixed(2)+' 倍'),R('eyeX','視点の左右',-1,1,.02,0,f.side),R('eyeY','視点の高さ',-1,1,.02,-.3,f.tall),C('eyeMove','視点の動き',{none:'止める',lr:'左右',ud:'上下',orbit:'円を描く'},'none',{cols:4}),R('eyeAmp','視点の動く幅',0,1,.02,.35,f.pct,{when:s=>s.eyeMove!=='none'})],
  light:[R('light','光の強さ',0,2,.02,1,f.pct),R('lightX','光の左右',-1,1,.02,-.5,f.side),R('lightY','光の高さ',-1,1,.02,.6,f.tall),R('amb','影の中の明るさ',0,1,.02,.22,f.off(f.pct,'真っ黒')),R('shadow','落ちる影',0,1,.02,.9,f.off(f.pct)),R('env','映り込み',0,2,.02,.5,f.off(f.pct))],
  finish:[R('glow','にじみ（グロー）',0,2,.05,.8,f.off(f.n2)),R('expo','全体の明るさ',.3,2,.02,1,f.pct),R('sat','彩度',0,2,.02,1,f.pct),C('winCut','窓の部分（Black）',{show:'映像を出す',black:'黒く抜く'},'show',{cols:2}),C('blur','モーションブラー',{1:'なし',4:'標準',8:'なめらか'},4,{num:true,note:'書き出すときだけ掛かります。'}),C('quality','プレビューの画質',{auto:'軽め',full:'書き出しと同じ'},'auto',{cols:2}),K('bg','背景色（3Dのない部分）','#000000',{presets:[{label:'黒',value:'#000000'},{label:'グリーン',value:'#00FF00'},{label:'ブルー',value:'#0000FF'}]})]
 };
 const titles={wall:'壁の絵柄',view:'視点',light:'光と影',finish:'仕上げ'},hide=new Set(spec.hide||[]);
 const sections=[...spec.sections,...Object.keys(titles).map(k=>({title:titles[k],items:common[k].filter(i=>!hide.has(i.id))})).filter(s=>s.items.length)];
 for(const s of [{items:common.time},...sections])for(const i of s.items)if(i.id&&spec.defaults&&Object.hasOwn(spec.defaults,i.id))i.def=spec.defaults[i.id];
 const items=[...common.time,...sections.flatMap(s=>s.items)].filter(i=>i.id),byId=Object.fromEntries(items.map(i=>[i.id,i]));
 const types=spec.types,ids=Object.keys(types),outputs=spec.outputs||{normal:'通常',matte:'白黒マット'};
 const DEF={...Object.fromEntries(Object.values(common).flat().map(i=>[i.id,spec.defaults?.[i.id]??i.def])),...Object.fromEntries(items.map(i=>[i.id,i.def])),seed:42,colors:spec.colors||['#8FF6FF','#1F8BFF'],output:'normal'};
 const state={id:ids[0],...structuredClone(DEF),...types[ids[0]].look},media=spec.media||{A:'壁に貼る映像'},FAV=`${spec.slug.toLowerCase()}_favorites_v1`;
 // ---------- 画面 ----------
 const kindGroups=[...new Set(ids.map(i=>types[i].group||''))];
 document.body.innerHTML=`<div class="af-workspace"><main class="af-left">
<header class="af-bar"><a class="af-home" href="../No.0000_Home/">← ART FACTORY</a><div class="af-title">${spec.title} <small>No.${spec.no}</small></div><div class="af-output"></div><div id="af-codec" class="af-codec">MP4 · 確認中</div></header>
<div id="af-stage" class="af-stage"><div id="af-preview" class="af-preview"><canvas id="canvas" width="1920" height="1080" aria-label="${spec.title}のプレビュー"></canvas><svg id="guide"></svg><div id="busy" role="status" hidden></div><div id="toast" class="af-hint" role="status"></div><div id="error" class="af-overlay" hidden><h2>描画を開始できませんでした</h2><p id="error-text"></p></div></div></div></main>
<aside id="af-console" class="af-console" aria-label="制作コンソール">
<section class="af-rec"><div class="af-rec-heading">RECORDING CONSOLE <span id="af-state" class="af-badge" role="status">CHECKING</span></div><div class="af-clock"><div><small>ELAPSED TIME (SEC)</small><output id="af-time" class="af-time">00.00</output></div><div class="af-spec"><span id="spec-size"></span><span>30 FPS / MP4</span></div></div><button id="af-record" class="af-record" type="button" disabled>● 録画開始 (SPACE)</button><p class="af-note">最初のコマから終わりまでを1コマずつ書き出し、自動で保存します。</p><p id="af-status" class="af-status" role="status"></p></section>
<div class="af-settings">
<section class="af-section"><h2 class="af-section-title">${spec.typeTitle||'タイプ'}（${ids.length}種類）</h2><div class="af-control"><div class="af-row"><span id="now"></span><span class="af-key">1–9・V</span></div><p id="note" class="af-note"></p><div class="ff-grid" style="--cols:2"><button id="random" type="button">おまかせ <span class="af-key">N</span></button><button id="reset" type="button">初期値に戻す <span class="af-key">R</span></button></div>
<div class="ff-seed"><label for="seed">シード（ばらつき方）</label><input id="seed" type="text" inputmode="numeric" maxlength="6" autocomplete="off"><button id="reseed" type="button">変える <span class="af-key">S</span></button></div></div><div id="kinds"></div></section>
<section class="af-section"><h2 class="af-section-title">再生・時間</h2><div class="af-control"><label for="frame">再生位置<output id="frame-value"></output></label><input id="frame" type="range" min="0" max="60" step="1" value="0"></div><div class="af-control af-buttons"><button id="restart" type="button">最初から <span class="af-key">T</span></button><button id="pause" type="button"></button></div><div id="sec-time"></div>${spec.timeNote?`<p class="af-note">${spec.timeNote}</p>`:''}</section>
<section class="af-section"><h2 class="af-section-title">建物の画像（3枚）</h2><div class="af-control"><div class="ff-grid" style="--cols:1;margin-top:0"><button id="pick-all" type="button">Black・Line・Nothingをまとめて読み込む</button></div><input id="files" type="file" accept="image/*,.svg" multiple hidden><div id="slots" class="ff-slots"></div><p id="found" class="af-note"></p><p class="af-note">${spec.buildingNote||'Black＝窓の位置、Line＝窓枠の線、Nothing＝書き出す形。'}ドラッグ＆ドロップでも読み込めます。画像も映像も外部に送信されません。</p><div class="ff-grid" style="--cols:1"><button id="sample" type="button">見本の建物に戻す</button></div></div></section>
<div id="custom"></div>
<section class="af-section"><h2 class="af-section-title">光の色</h2><div class="af-control"><div class="af-row">配色 <span class="af-key">C</span></div><div id="themes" class="ff-grid" style="--cols:4"></div></div><div id="colors" class="af-control"></div></section>
<div id="rest"></div>
<section class="af-section"><h2 class="af-section-title">お気に入り <output id="fav-count"></output></h2><div class="af-control"><div class="ff-grid" style="--cols:1;margin-top:0"><button id="save-fav" type="button">今の設定を保存</button></div><div id="favs" class="ff-favs"></div></div></section>
<section class="af-section"><h2 class="af-section-title">表示・書き出し</h2><div class="af-control"><div class="af-row">出力する素材 <span class="af-key">M</span></div><div id="outputs" class="ff-grid" style="--cols:${Math.min(3,Object.keys(outputs).length)}"></div><p id="output-note" class="af-note"></p></div><div class="af-control af-buttons"><button type="button" id="af-full">全画面 <span class="af-key">F</span></button><button type="button" id="af-png">PNG保存</button></div></section>
</div></aside></div>`;
 // ---------- 状態 ----------
 let pipe=null,failed=false,ready=false,paused=false,frame=0,dirty=true,busy=true,b=null,pics=null,isSample=true,current=null,key='',thumbs=[],toastTimer=0,env=null,extra=0,exportScale=0;
 const camera=new THREE.PerspectiveCamera();camera.matrixAutoUpdate=true;
 const toast=t=>{const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.style.opacity=0},4500)};
 function fail(e){console.error(e);failed=true;$('error').hidden=false;$('error-text').textContent=(e?.message||String(e))+'\nブラウザのハードウェアアクセラレーション（WebGL2）を有効にして、再読み込みしてください。'}
 try{pipe=createPipeline($('canvas'));env=makeEnvironment(pipe.renderer);$('canvas').addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('描画が中断されました。'));studio?.refresh()})}catch(e){fail(e)}
 const total=()=>Math.max(2,Math.round(state.dur*FPS)),recording=()=>['recording','saving'].includes($('af-console').dataset.state);
 // ---------- 映像・画像の素材 ----------
 const clips=Object.fromEntries(Object.keys(media).map(k=>[k,{}])),blank=new THREE.DataTexture(new Uint8Array([90,90,96,255]),1,1);blank.colorSpace=THREE.SRGBColorSpace;blank.needsUpdate=true;
 function clipTexture(id){const c=clips[id];if(!c)return null;if(c.tex)return c.tex;const src=c.video||c.image;if(!src)return null;const t=c.tex=new THREE.Texture(src);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;return t}
 // 壁の範囲いっぱいに、縦横比を保って敷く
 function fitClip(t,id){const c=clips[id],s=c.video||c.image;if(!s||!b)return;const iw=s.videoWidth||s.width,ih=s.videoHeight||s.height,full=Math.abs(iw/ih-b.W/b.H)<.02,a=full?{x0:0,y0:0,x1:b.W,y1:b.H}:b.wall,aw=a.x1-a.x0,ah=a.y1-a.y0,k=Math.max(aw/iw,ah/ih),w=iw*k,h=ih*k,x=a.x0+(aw-w)/2,y=a.y0+(ah-h)/2;t.repeat.set(b.W/w,b.H/h);t.offset.set(-x/w,1-(b.H-y)/h);t.offset.y=(y+h-b.H)/h}
 function dropClip(id){dispose(current);current=null;clearWalls();const c=clips[id];if(c.video){c.video.pause();c.video.removeAttribute('src');c.video.load();URL.revokeObjectURL(c.url)}c.tex?.dispose();c.image?.close?.();for(const k of ['tex','video','image','url','name'])delete c[k]}
 async function loadClip(id,file){
  if(!file||locked())return;
  if(file.type.startsWith('image/')){try{const p=await readImage(file);dropClip(id);Object.assign(clips[id],{image:p,name:file.name})}catch{toast('この画像は読み込めませんでした');return}}
  else{const v=document.createElement('video'),url=URL.createObjectURL(file);v.muted=v.loop=v.playsInline=true;v.preload='auto';v.src=url;const ok=await new Promise(r=>{v.onloadeddata=()=>r(v.videoWidth>0);v.onerror=()=>r(false);setTimeout(()=>r(false),15000);v.load()});if(!ok){URL.revokeObjectURL(url);toast('この動画は再生できない形式です。H.264のMP4に変換してください');return}dropClip(id);Object.assign(clips[id],{video:v,url,name:file.name})}
  if(id==='A'&&wallOn)state.wall='media';key='';clearWalls();clipThumb(id);queueThumbs();refresh();
 }
 function clipThumb(id){const c=clips[id],p=c.video||c.image,g=c.canvas?.getContext('2d');if(!g)return;c.canvas.width=240;c.canvas.height=80;if(p){const w=p.videoWidth||p.width,h=p.videoHeight||p.height;c.canvas.height=Math.max(30,Math.round(240*h/w));try{g.drawImage(p,0,0,240,c.canvas.height)}catch{}}c.label.textContent=c.name||'未読み込み'}
 const seek=(v,t)=>new Promise((res,rej)=>{t=(v.duration?t%v.duration:0)+.002;if(!v.seeking&&Math.abs(v.currentTime-t)<.001&&v.readyState>=2){res();return}let over=false,wait=0;const done=e=>{if(over)return;over=true;clearTimeout(timer);clearTimeout(wait);v.onseeked=v.onerror=null;e?rej(e):res()},timer=setTimeout(()=>done(Error('動画の読み込みが止まりました。')),10000);
  v.onseeked=()=>{if(v.requestVideoFrameCallback){v.requestVideoFrameCallback(()=>done());wait=setTimeout(()=>done(),80)}else done()};v.onerror=()=>done(Error('動画を読み込めませんでした。'));v.currentTime=t});
 async function prepare(i){frame=i;await Promise.all(Object.values(clips).map(async c=>{if(!c.video)return;c.video.pause();if(!i)await seek(c.video,(i/FPS+.2));await seek(c.video,i/FPS);if(c.tex)c.tex.needsUpdate=true}));await spec.prepare?.(i,ctx())}
 function follow(){for(const c of Object.values(clips)){const v=c.video;if(!v)continue;const t=frame/FPS%(v.duration||1);if(!v.seeking&&Math.abs(v.currentTime-t)>(paused?.03:.25))v.currentTime=t;if(paused!==v.paused)paused?v.pause():v.play().catch(()=>{});if(c.tex&&v.readyState>=2&&v.currentTime!==c.shown){c.shown=v.currentTime;c.tex.needsUpdate=true}}}
 // ---------- 録画 ----------
 const studio=createStudio({canvas:$('canvas'),size:()=>b?{width:b.W,height:b.H}:{width:1920,height:1080},quality:2.5,filename:{toString:()=>`${spec.slug}-${state.id}-${state.output}-${b.W}x${b.H}`},canRecord:()=>!!pipe&&!failed&&!busy&&!!b,frameLimit:total,prepareFrame:prepare,beforeFrame(){if(!failed)draw()}});
 // ---------- 3Dの場面 ----------
 let shared=null;const walls=new Map();
 function ctx(){return current?.ctx}
 function geometryInfo(){
  const U=10/b.H,X=x=>(x-b.W/2)*U,Y=y=>(b.H/2-y)*U,rect=r=>({x0:X(r.x0),x1:X(r.x1),y0:Y(r.y1),y1:Y(r.y0),w:(r.x1-r.x0)*U,h:(r.y1-r.y0)*U,cx:X((r.x0+r.x1)/2),cy:Y((r.y0+r.y1)/2)}),wall=rect(b.wall);
  shared={U,X,Y,w:b.W*U,h:10,wall,windows:b.windows.map(rect),units:b.units.map(rect),bays:b.bays.map(r=>({...rect(r),win:r.win})),rows:b.rowCuts.map(Y),cols:b.colCuts.map(X),panes:b.panes.map(p=>p.map(X)),S:wall.h};
 }
 // 外形・窓の多角形は、必要な作品だけが呼ぶ
 function shapes(which){
  const k=Math.min(1,960/b.W),W=Math.round(b.W*k),H=Math.round(b.H*k),m=which==='outline'?b.masks.outside:b.masks.black,on=new Uint8Array(W*H);if(!m)return [];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=Math.min(b.H-1,Math.round((y+.5)/k))*b.W+Math.min(b.W-1,Math.round((x+.5)/k));on[y*W+x]=which==='outline'?(b.masks.outside[i]<128?1:0):(m[i]>127&&b.masks.outside[i]<128?1:0)}
  return traceShapes(on,W,H,{min:which==='outline'?.01:.0004,tolerance:1.3}).map(s=>s.poly.map(([x,y])=>[shared.X(x/k),shared.Y(y/k)]));
 }
 function makeCtx(s,thumb){
  const scene=new THREE.Scene(),sun=new THREE.DirectionalLight(0xffffff,1),sky=new THREE.HemisphereLight(0xdfe8ff,0x8a8078,1),mats=[];scene.environment=env;
  const c={THREE,renderer:pipe.renderer,scene,camera,sun,sky,state:s,thumb,b,...shared,rand:rng(s.seed+1),shapes,pal:Array.from({length:8},()=>new THREE.Color),palN:{value:1},time:{value:0},clips,clipTexture,fitClip,setup:spec};
  scene.add(sun,sun.target,sky);sun.castShadow=true;const m=thumb?1024:2048,sc=sun.shadow.camera;sun.shadow.mapSize.set(m,m);sun.shadow.radius=2.2;sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;const e=Math.max(c.wall.w,c.wall.h)*.62+2;Object.assign(sc,{left:-e,right:e,top:Math.min(e,c.wall.h*1.1+2),bottom:-Math.min(e,c.wall.h*1.1+2),near:1,far:120});sc.updateProjectionMatrix();
  c.wallMaterial=(o={})=>{const w=c.wallTex=wallMaps(s),mt=new THREE.MeshStandardMaterial({roughness:s.wall==='metal'?.42:.88,metalness:s.wall==='metal'?.75:0,bumpScale:s.wall==='plain'?1.5:3,...o});mt.userData.wall=true;mats.push(mt);applyWall(mt,s,w);return mt};
  c.palette=t=>{const n=c.palN.value,p=(((t%1)+1)%1)*n,i=Math.floor(p)%n;return new THREE.Color().copy(c.pal[i]).lerp(c.pal[(i+1)%n],p-Math.floor(p))};
  c.ramp=t=>{const n=c.palN.value-1,p=clamp(t)*n,i=Math.min(Math.floor(p),Math.max(0,n-1));return new THREE.Color().copy(c.pal[i]).lerp(c.pal[Math.min(i+1,n)],p-i)};
  // 壁の一部を切り出した面。絵柄の位置は元の壁のまま
  c.sheet=(x0,y0,x1,y1,nx=1,ny=1)=>{const g=new THREE.PlaneGeometry(x1-x0,y1-y0,nx,ny);g.translate((x0+x1)/2,(y0+y1)/2,0);c.uv(g);return g};
  c.uv=g=>{const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u[i*2]=p.getX(i)/c.w+.5;u[i*2+1]=p.getY(i)/10+.5}g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g};
  c.setEye=(x,y,D)=>setEye(c,x,y,D);c.mats=mats;c.setPal=()=>{c.palN.value=s.colors.length;s.colors.forEach((v,i)=>c.pal[i].set(v))};c.setPal();return c;
 }
 function wallMaps(s){
  const kind=s.wall==='media'?(clips.A&&(clips.A.video||clips.A.image)?'media':'plain'):s.wall;if(walls.has(kind))return walls.get(kind);
  const w=paintWall(kind==='media'?'plain':kind,b);if(kind==='media'){w.maps.map.dispose();w.maps.map=clipTexture('A');fitClip(w.maps.map,'A');w.media=true}walls.set(kind,w);return w;
 }
 function clearWalls(){for(const w of walls.values())for(const t of Object.values(w.maps))if(t!==clips.A?.tex)t.dispose();walls.clear()}
 let buildCount=0;
 function applyWall(m,s,w){m.map=w.maps.map;m.bumpMap=w.maps.bumpMap;m.emissiveMap=w.maps.emissiveMap;m.color.set(w.media?'#ffffff':s.wallColor);if(!w.media)m.color.multiplyScalar(1.18);m.emissive.set(s.winColor).multiplyScalar(s.winGlow*1.6)}
 const live=new Set(['output','bg','glow','expo','sat','winCut','blur','quality','persp','eyeX','eyeY','eyeMove','eyeAmp','light','lightX','lightY','amb','shadow','env','wallColor','winGlow','winColor','dur','colors',...items.filter(i=>i.live).map(i=>i.id),...(spec.live||[])]);
 const keyOf=s=>JSON.stringify(Object.entries(s).filter(([k])=>!live.has(k)))+extra+'|'+buildCount;
 function build(s,thumb=false){const c=makeCtx(s,thumb),w=spec.build(c,s)||{};return {ctx:c,...w}}
 function dispose(o){if(!o)return;o.dispose?.();const maps=new Set([...walls.values()].flatMap(w=>Object.values(w.maps)));for(const c of Object.values(clips))if(c.tex)maps.add(c.tex);o.ctx.scene.traverse(n=>{n.geometry?.dispose();for(const m of [].concat(n.material||[])){for(const v of Object.values(m))if(v?.isTexture&&!maps.has(v)&&!v.keep&&v!==env)v.dispose();m.dispose()}if(n.isInstancedMesh)n.dispose()});o.ctx.sun.shadow.map?.dispose()}
 const eye=new THREE.Vector3;
 // 視点の位置（壁の座標）から、壁の面 z=0 が動かない投影を作る
 function setEye(c,x,y,D){
  const near=D*.04,far=D+400,q=near/D;eye.set(x,y,D);camera.position.copy(eye);camera.rotation.set(0,0,0);camera.near=near;camera.far=far;camera.updateMatrixWorld(true);
  camera.projectionMatrix.makePerspective((-c.w/2-x)*q,(c.w/2-x)*q,(5-y)*q,(-5-y)*q,near,far);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();c.eye=eye;
 }
 function applyCommon(c,s,p){
  const a=p*TAU,k=s.eyeAmp,ex=s.eyeX+(s.eyeMove==='lr'||s.eyeMove==='orbit'?Math.sin(a)*k:0),ey=s.eyeY+(s.eyeMove==='ud'?Math.sin(a)*k:s.eyeMove==='orbit'?Math.cos(a)*k:0),D=s.persp*c.w;setEye(c,ex*c.w/2,ey*5,D);
  c.sun.position.set(c.wall.cx+s.lightX*30,c.wall.cy+s.lightY*24,30);c.sun.target.position.set(c.wall.cx,c.wall.cy,0);const face=30/c.sun.position.distanceTo(c.sun.target.position);
  c.sun.intensity=s.light*Math.PI*(1-s.amb*.6)/face*.92;c.sun.shadow.intensity=s.shadow;c.sky.intensity=s.amb*Math.PI*1.1;c.scene.environmentIntensity=s.env;c.setPal();
  for(const m of c.mats)applyWall(m,s,c.wallTex);
 }
 const pending=[];
 function sceneOf(){const k=keyOf(state);if(k!==key||!current){dispose(current);current=null;current=build(state);key=k}return current}
 const step=(o,s,fr,n)=>(start,rt)=>{const p=(fr/n%1+1)%1,t={frame:fr,sec:fr/FPS,p,dur:s.dur,total:n,rt};o.ctx.time.value=t.sec;applyCommon(o.ctx,s,p);o.update?.(t,s);start();if(o.draw)o.draw(rt,camera);else pipe.renderer.render(o.ctx.scene,o.camera||camera)};
 function draw(){
  if(!b||failed)return;
  const o=sceneOf(),n=total(),rec=recording(),m=rec?Number(state.blur):1,steps=Array.from({length:m},(_,i)=>step(o,state,Math.max(0,frame+(m>1?((i+.5)/m-.5)*.6:0)),n));
  pipe.render(steps,{scale:rec||state.quality==='full'?1:Math.min(1,1920/b.W,exportScale||1),glow:state.glow,expo:state.expo,sat:state.sat,winCut:state.winCut==='black',matte:state.output==='matte',bg:state.bg});dirty=false;$('frame').value=Math.floor(frame);$('frame-value').textContent=`${(frame/FPS).toFixed(2)} / ${(n/FPS).toFixed(2)} 秒`;spec.after?.(api);
 }
 function restart(){frame=0;dirty=true;if(paused){paused=false;refresh()}}
 // ---------- 建物の画像 ----------
 const SLOTS={black:['Black','窓などを塗った画像'],line:['Line','窓の細かい線'],nothing:['Nothing','外枠だけ']},slotUI={};let slotPick='',clipPick='A';
 const outputSize=p=>{const k=Math.min(1,4096/p.width,2304/p.height,Math.sqrt(3840*2160/(p.width*p.height)));return [p.width,p.height].map(v=>Math.max(64,Math.round(v*k/2)*2))};
 function setBusy(v,text='建物を読み取っています…'){busy=v;$('busy').hidden=!v;$('busy').textContent=text;studio.refresh()}
 function rebuild(){setBusy(true);setTimeout(()=>{try{
  const main=pics.nothing||pics.black||pics.line,[W,H]=outputSize(main);b=analyze(pics,W,H);dispose(current);current=null;key='';buildCount++;geometryInfo();clearWalls();pipe?.setBuilding(b);for(const id of Object.keys(clips))if(clips[id].tex)fitClip(clips[id].tex,id);
  $('af-preview').style.setProperty('--ratio',W/H);document.querySelector('.af-output').textContent=`OUTPUT: ${W}×${H}px / ${FPS} FPS`;$('spec-size').textContent=`${W} × ${H}`;$('guide').setAttribute('viewBox',`0 0 ${W} ${H}`);
  $('found').textContent=`読み取り結果：窓 ${b.windows.length}・区画 ${b.bays.length}`+(b.windows.length?'':'（窓が見つからないため、壁を均等に分けます）');
  for(const [k,s] of Object.entries(slotUI)){const p=pics[k],g=s.canvas.getContext('2d');s.canvas.width=180;s.canvas.height=Math.round(180*H/W);if(p)g.drawImage(p,0,0,s.canvas.width,s.canvas.height);s.label.textContent=p?(p.name||SAMPLES_NAME):'未読み込み'}
  $('sample').hidden=isSample;frame=0;spec.onBuilding?.(api);queueThumbs()}catch(e){fail(e)}setBusy(false);studio.resize();refresh()},30)}
 async function readImage(file){
  let src;try{src=await createImageBitmap(file)}catch{src=await new Promise((res,rej)=>{const i=new Image,u=URL.createObjectURL(file);i.onload=()=>res(i);i.onerror=()=>rej(Error());i.src=u})}
  let w=src.width,h=src.height;if(file.type.includes('svg')&&w<1920){h=Math.round(h*1920/w);w=1920}const k=Math.min(1,8192/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(src,0,0,c.width,c.height);src.close?.();c.name=file.name;return c;
 }
 async function loadPictures(files,slot){
  if(locked())return;files=[...files].filter(x=>x.type.startsWith('image/'));if(!files.length){toast('画像ファイルを選んでください');return}
  const next=isSample?{}:{...pics},left=[];let photo=null;
  try{for(const x of files){const n=x.name.toLowerCase(),k=files.length===1&&slot?slot:Object.keys(SLOTS).find(s=>n.includes(s));if(!k&&n.includes('compare')){photo=x;continue}const p=await readImage(x);if(k)next[k]=p;else left.push(p)}}catch{toast('読み込めない画像がありました');return}
  if(left.length){const free=['nothing','line','black'].filter(k=>!files.some(x=>x.name.toLowerCase().includes(k)));if(left.length>free.length||(left.length<free.length&&files.length<3)){toast('どの画像か分かりませんでした。下の枠を押して1枚ずつ選んでください');return}left.sort((p,q)=>inkRatio(p)-inkRatio(q)).forEach((p,i)=>{next[free[i]]=p})}
  if(photo&&clips.A&&wallOn){await loadClip('A',photo);toast('Compareの写真を、壁の絵柄に使いました')}
  if(locked()||!Object.keys(next).length)return;const r=Object.values(next).map(p=>p.width/p.height);if(Math.max(...r)/Math.min(...r)>1.01)toast('縦横比の違う画像があります。同じ大きさで書き出した3枚を使ってください');pics=next;isSample=false;rebuild();
 }
 const locked=()=>{if(studio.active()){toast('書き出しが終わってから操作してください');return true}return false};
 for(const [k,[name,title]] of Object.entries(SLOTS)){const e=document.createElement('button'),c=document.createElement('canvas'),l=document.createElement('small');e.type='button';e.title=title;e.append(c,name,l);e.onclick=()=>{slotPick=k;$('files').multiple=false;$('files').click()};$('slots').append(e);slotUI[k]={canvas:c,label:l}}
 $('pick-all').onclick=()=>{slotPick='';$('files').multiple=true;$('files').click()};$('files').onchange=async e=>{const x=[...e.target.files];e.target.value='';if(x.length)await loadPictures(x,slotPick)};$('sample').onclick=()=>{if(!locked()){pics=sampleBuilding();isSample=true;rebuild()}};
 addEventListener('dragover',e=>e.preventDefault());
 addEventListener('drop',e=>{e.preventDefault();const x=[...(e.dataTransfer?.files||[])];if(spec.drop?.(x,api))return;const v=x.filter(q=>q.type.startsWith('video/')),p=x.filter(q=>q.type.startsWith('image/'));if(p.length)void loadPictures(p,'');if(v[0]&&clips.A)void loadClip('A',v[0])});
 // ---------- 設定の部品 ----------
 const changed=()=>{if(ready)refresh()},ui=[],colorUI={};
 function control(i,root){
  const d=document.createElement('div');d.className='af-control';
  if(i.t==='note'){d.className='';d.innerHTML='<p class="af-note"></p>';d.firstChild.textContent=i.text;root.append(d)}
  if(i.t==='range'){d.innerHTML=`<label for="${i.id}">${i.label}<output id="${i.id}-value"></output></label><input id="${i.id}" type="range" min="${i.min}" max="${i.max}" step="${i.step}" value="${state[i.id]}">${i.note?`<p class="af-note">${i.note}</p>`:''}`;root.append(d);bindRange(i.id,v=>{if(ready&&studio.active()){$(i.id).value=state[i.id];return}state[i.id]=v;changed()},i.fmt)}
  if(i.t==='choice'){d.innerHTML=`<div class="af-row">${i.label}</div><div id="c-${i.id}" class="ff-grid" style="--cols:${i.cols||3}"></div>${i.note?`<p class="af-note">${i.note}</p>`:''}`;root.append(d);for(const [v,l] of Object.entries(i.items)){const e=document.createElement('button');e.type='button';e.dataset.value=v;e.textContent=l;e.onclick=()=>{if(!locked())set({[i.id]:i.num?Number(v):v})};d.children[1].append(e)}}
  if(i.t==='color'){d.id='k-'+i.id;root.append(d);colorUI[i.id]=bindColor('k-'+i.id,{value:state[i.id],label:i.label,presets:i.presets||[],onChange:v=>{state[i.id]=v;changed()}})}
  ui.push([i,d]);
 }
 function section(title,list,root){const s=document.createElement('section');s.className='af-section';const h=document.createElement('h2');h.className='af-section-title';h.textContent=title;s.append(h);root.append(s);for(const i of list)control(i,s);return s}
 for(const i of common.time)control(i,$('sec-time'));for(const s of spec.sections)s.el=section(s.title,s.items,$('custom'));for(const s of sections.slice(spec.sections.length))s.el=section(s.title,s.items,$('rest'));
 {const s=sections.find(x=>x.title===titles.wall)?.el||section('素材',[],$('rest')),d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-clips"></div><input type="file" accept="video/*,image/*" hidden><p class="af-note">H.264のMP4か、PNG・JPEGが使えます。Compareの写真も壁に貼れます。</p>';if(Object.keys(clips).length)s.append(d);const inp=d.children[1];inp.onchange=e=>{const x=e.target.files[0];e.target.value='';void loadClip(clipPick,x)};
 for(const id of Object.keys(clips)){const e=document.createElement('button'),c=document.createElement('canvas'),l=document.createElement('small');e.type='button';e.append(c,media[id],l);e.onclick=()=>{clipPick=id;inp.click()};e.addEventListener('drop',ev=>{ev.preventDefault();ev.stopPropagation();void loadClip(id,ev.dataTransfer?.files[0])});d.firstChild.append(e);Object.assign(clips[id],{canvas:c,label:l});clipThumb(id)}}
 for(const [v,l] of Object.entries(outputs)){const e=document.createElement('button');e.type='button';e.dataset.value=v;e.textContent=l;e.onclick=()=>{if(!locked())set({output:v})};$('outputs').append(e)}
 const palette=bindPalette('colors',{colors:state.colors,label:spec.colorLabel||'光の色',max:8,onChange:v=>{state.colors=v;changed()}});
 THEMES.forEach(([name,c],i)=>{const e=document.createElement('button'),s=document.createElement('span');e.type='button';e.dataset.value=i;e.title=e.ariaLabel=name;s.className='ff-swatch';s.style.background=c.length>1?`linear-gradient(135deg,${c})`:c[0];e.append(s);e.onclick=()=>apply({colors:c});$('themes').append(e)});
 const themeOf=()=>THEMES.findIndex(t=>t[1].join()===state.colors.join()),kindUI={};
 for(const g of kindGroups){const box=document.createElement('div'),grid=document.createElement('div');box.className='af-control';box.innerHTML=g?`<div class="af-row">${g}</div>`:'';grid.className='ff-kinds';if(!g)grid.style.marginTop=0;box.append(grid);$('kinds').append(box);for(const id of ids.filter(i=>(types[i].group||'')===g)){const e=document.createElement('button'),c=document.createElement('canvas');c.width=240;c.height=70;e.type='button';e.title=types[id].note;e.append(c,types[id].name);e.onclick=()=>{if(!locked())choose(id)};grid.append(e);kindUI[id]={button:e,canvas:c}}}
 function queueThumbs(){thumbs=ids.slice()}
 function drawThumb(){
  const id=thumbs.shift(),s={...structuredClone(DEF),...types[id].look,id,colors:types[id].look?.colors||state.colors,wall:clips.A?.image||clips.A?.video?'media':(types[id].look?.wall||DEF.wall)},cv=kindUI[id].canvas,{x0,y0,x1,y1}=b.wall,h=Math.round(480*b.H/b.W);let o;
  try{o=build(s,true);const n=Math.round(s.dur*FPS);pipe.render([step(o,s,(types[id].thumb??.5)*n,n)],{thumb:[480,h],glow:s.glow,expo:s.expo,sat:s.sat});const k=480/b.W,W=cv.width=240;cv.height=clamp(Math.round(W*(y1-y0)/(x1-x0)),40,150);cv.getContext('2d').drawImage($('canvas'),x0*k,$('canvas').height-h+y0*k,(x1-x0)*k,(y1-y0)*k,0,0,W,cv.height)}finally{dispose(o)}
  dirty=true;
 }
 const mark=(root,v)=>{for(const e of root.children)e.setAttribute('aria-pressed',String(e.dataset.value===String(v)))};
 function refresh(){
  const t=types[state.id];for(const [i,d] of ui){d.hidden=!!(i.when&&!i.when(state));if(i.t==='range'){$(i.id).value=state[i.id];$(i.id+'-value').textContent=i.fmt(state[i.id])}if(i.t==='choice')mark($('c-'+i.id),state[i.id])}
  for(const s of sections)if(s.el)s.el.hidden=s.when?!s.when(state):false;
  mark($('outputs'),state.output);mark($('themes'),themeOf());for(const id of ids)kindUI[id].button.setAttribute('aria-pressed',String(id===state.id));
  $('output-note').textContent=state.output==='matte'?'3Dがある部分が白、ない部分が黒です。After Effectsのルミナンスマットに使えます。':spec.outputNote||'建物の形に切り抜いた完成映像です。';
  if(document.activeElement!==$('seed'))$('seed').value=state.seed;$('now').textContent=t.name;$('note').textContent=t.note;$('frame').max=total()-1;if(frame>=total())frame=0;$('pause').innerHTML=`${paused?'再生':'一時停止'} <span class="af-key">P</span>`;dirty=true;spec.refresh?.(api);
 }
 function apply(c){ready=false;Object.assign(state,structuredClone(c));palette.set(state.colors);for(const [k,u] of Object.entries(colorUI))u.set([state[k]]);ready=true;refresh()}
 const set=c=>{Object.assign(state,c);refresh()};
 // タイプを変えると、そのタイプのおすすめ設定にする。視点・光・壁・色はタイプが指定しない限り引き継ぐ
 const own=new Set([...spec.sections.flatMap(s=>s.items).map(i=>i.id).filter(Boolean),'dur']);
 function choose(id){const prev=types[state.id].look||{},base={};for(const k of Object.keys(DEF))if(k!=='seed'&&k!=='output'&&(own.has(k)||(Object.hasOwn(prev,k)&&JSON.stringify(prev[k])===JSON.stringify(state[k]))))base[k]=DEF[k];const look={...types[id].look};if(clips.A&&(clips.A.image||clips.A.video)){delete look.wall;delete base.wall}for(const k of spec.keep||[])delete base[k];apply({...base,...look,id});restart()}
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 function random(){const id=pick(ids),c={};choose(id);for(const i of items)if(i.rnd){if(i.t==='choice')c[i.id]=pick(i.rnd===true?Object.keys(i.items):i.rnd);else{const [a,z]=i.rnd;c[i.id]=+(Math.round((a+Math.random()*(z-a))/i.step)*i.step).toFixed(4)}if(i.num)c[i.id]=Number(c[i.id])}apply({...c,colors:pick(THEMES)[1],seed:Math.floor(Math.random()*1e6)});toast(`「${types[id].name}」をもとに作りました`)}
 function reset(){apply({...DEF,...types[state.id].look,...(clips.A?.image||clips.A?.video?{wall:'media'}:{})});restart();toast('設定を初期値に戻しました（画像・映像・タイプはそのまま）')}
 const newSeed=()=>{set({seed:Math.floor(Math.random()*1e6)})},togglePause=()=>{paused=!paused;refresh()};
 for(const [id,fn] of [['random',random],['reset',reset],['restart',restart],['pause',togglePause],['reseed',newSeed]])$(id).onclick=()=>{if(!locked())fn()};
 $('seed').addEventListener('change',e=>{const v=parseInt(e.target.value.normalize('NFKC').replace(/\D/g,''),10);if(locked()||!Number.isFinite(v)){e.target.value=state.seed;return}set({seed:v});e.target.value=v});$('seed').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
 $('frame').addEventListener('input',e=>{if(studio.active())return;paused=true;frame=Number(e.target.value);refresh()});
 addEventListener('keydown',e=>{
  if(!isShortcut(e)||studio.active()||busy)return;const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if(n){if(ids[n[1]-1])choose(ids[n[1]-1])}else if(e.code==='KeyV')choose(ids[(ids.indexOf(state.id)+(e.shiftKey?-1:1)+ids.length)%ids.length]);else if(e.code==='KeyC')apply({colors:THEMES[(themeOf()+1)%THEMES.length][1]});else if(e.code==='KeyM'){const o=Object.keys(outputs);set({output:o[(o.indexOf(state.output)+1)%o.length]})}
  else if(e.code==='KeyS')newSeed();else if(e.code==='KeyN')random();else if(e.code==='KeyR')reset();else if(e.code==='KeyT')restart();else if(e.code==='KeyP')togglePause();else spec.key?.(e,api);
 });
 // ---------- お気に入り（設定だけをブラウザ内に保存） ----------
 const loadFavs=()=>{try{const v=JSON.parse(localStorage.getItem(FAV));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}},saveFavs=l=>{try{localStorage.setItem(FAV,JSON.stringify(l));return true}catch{toast('このブラウザには保存できませんでした');return false}};
 function clean(v){const id=Object.hasOwn(types,v.id)?v.id:ids[0],o={...structuredClone(DEF),...types[id].look,id};for(const i of Object.values(byId)){const x=v[i.id];if(i.t==='range'&&Number.isFinite(x))o[i.id]=clamp(x,i.min,i.max);if(i.t==='choice'&&Object.hasOwn(i.items,x))o[i.id]=i.num?Number(x):x;if(i.t==='color'&&normalizeHex(x))o[i.id]=normalizeHex(x)}if(Array.isArray(v.colors)&&v.colors.length&&v.colors.length<=8&&v.colors.every(normalizeHex))o.colors=v.colors.map(normalizeHex);if(Number.isFinite(v.seed))o.seed=v.seed;return o}
 function renderFavs(){const l=loadFavs();$('fav-count').textContent=`${l.length} / ${FAV_MAX}`;$('favs').replaceChildren();l.forEach((raw,i)=>{const it=clean(raw),row=document.createElement('div'),a=document.createElement('button'),d=document.createElement('button'),s=document.createElement('small');row.className='ff-fav';a.type=d.type='button';a.textContent=types[it.id].name;s.textContent=`${it.dur.toFixed(1)}秒・シード ${it.seed}`;a.append(s);a.onclick=()=>{if(locked())return;spec.loadFav?.(raw);apply(clean(raw));restart();toast('お気に入りを復元しました')};d.textContent='×';d.setAttribute('aria-label',`${i+1}番目のお気に入りを削除`);d.onclick=()=>{const q=loadFavs();q.splice(i,1);saveFavs(q);renderFavs()};row.append(a,d);$('favs').append(row)})}
 $('save-fav').onclick=()=>{const l=loadFavs();if(l.length>=FAV_MAX){toast(`お気に入りは${FAV_MAX}件までです`);return}const v=structuredClone(state);spec.saveFav?.(v);l.push(v);if(saveFavs(l)){renderFavs();toast('お気に入りに保存しました')}};renderFavs();
 // ---------- 作品側に渡す操作 ----------
 const api={state,set,apply,refresh,toast,locked,choose,restart,$,studio,get b(){return b},get shared(){return shared},get ctx(){return current?.ctx},get frame(){return frame},get camera(){return camera},section,setBusy,readImage,rebuildScene(){extra++;dirty=true},queueThumbs,guide:$('guide'),toPixel(e){const r=$('guide').getBoundingClientRect();return [(e.clientX-r.left)/r.width*b.W,(e.clientY-r.top)/r.height*b.H]},
  // 動作確認用。止めて、指定した位置（0〜1）の1コマを描く
  still(p,scale){paused=true;frame=Math.round(p*(total()-1));exportScale=scale||0;draw();return frame}};
 spec.setup?.(api);window.artwork=api;
 let last=performance.now();
 function loop(now){
  requestAnimationFrame(loop);const dt=Math.min(.1,(now-last)/1000);last=now;if(failed||busy||!b||studio.active()||api.hold)return;
  try{if(thumbs.length&&current&&!dirty){drawThumb();if(!paused)frame=(frame+dt*FPS)%total();draw();return}
   if(!paused){frame=(frame+dt*FPS)%total();dirty=true}follow();if(dirty||Object.values(clips).some(c=>c.video&&!paused))draw()}catch(e){fail(e)}
 }
 ready=true;pics=sampleBuilding();rebuild();requestAnimationFrame(loop);return api;
}
