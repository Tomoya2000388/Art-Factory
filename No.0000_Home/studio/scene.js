// Art Factory Studio V2：建物に3Dを重ねる作品（No.T-0018〜T-0021・T-0027・T-0046・T-0049・T-0057〜T-0066）の画面。
// 建物の読み込み、映像、視点と光、描画、設定のUIをまとめ、作品側は「設定の一覧」と「3Dの作り方」だけを書く。使い方は architecture/README.md。
// Three.js・描画・建物の読み取りは、呼ぶ側（architecture/kit.js か 各作品の base/kit.js）のものを受け取る。
// 座標: 画面の高さを10とする。x右・y上・z手前、壁は z=0。視点を動かしても z=0 の面は必ず元の画素の位置に写る
import {createSuite,P,h,ask,normalizeHex,download} from './suite.js?v=20261231-10';
const FPS=30,$=id=>document.getElementById(id);
// 設定の部品。R=スライダー、C=選択ボタン、K=単色、N=説明文
export const R=(id,label,min,max,step,def,fmt=v=>String(v),opt={})=>({t:'range',id,label,min,max,step,def,fmt,...opt});
export const C=(id,label,items,def,opt={})=>({t:'choice',id,label,items,def,...opt});
export const K=(id,label,def,opt={})=>({t:'color',id,label,def,...opt});
// 文字と、画面に出さない作品だけの値（折り目の線など）。値は必ず新しいものを代入する
export const TEXT=(id,label,def,opt={})=>({t:'text',id,label,def,max:60,...opt});
// 画面の点（プレビューの目印などで動かす、[x,y]の並び）
export const POINTS=(id,label,def,opt={})=>({t:'points',id,label,def,...opt});
export const DATA=(id,def,opt={})=>({t:'data',id,def,...opt});
export const N=(text,opt={})=>({t:'note',text,...opt});
export const f={pct:v=>Math.round(v*100)+'%',off:(g,z='なし')=>v=>v?g(v):z,sec:v=>v.toFixed(1)+' 秒',x:v=>v.toFixed(2)+' 倍',n1:v=>v.toFixed(1),n2:v=>v.toFixed(2),deg:v=>Math.round(v)+'°',int:v=>String(Math.round(v)),side:v=>v===0?'中央':(v<0?'左 ':'右 ')+Math.round(Math.abs(v)*100)+'%',tall:v=>v===0?'中央':(v<0?'下 ':'上 ')+Math.round(Math.abs(v)*100)+'%'};
export const THEMES=[['白い光',['#FFFFFF']],['電球',['#FFE2A8','#FF9A3C']],['シアン',['#8FF6FF','#1F8BFF']],['ネオン',['#FF4FD8','#7A5CFF','#31E1FF']],['炎',['#FFF0B0','#FF7A1A','#FF2A2A']],['森',['#D8FF7A','#2ED68A']],['金',['#FFF3C9','#E8B64A']],['虹',['#FF4D4D','#FFD24D','#4DFF88','#4DC3FF','#B04DFF']]];
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)},TAU=Math.PI*2;
export const rng=seed=>{let a=(seed*2654435761)>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}};
export const EASE={linear:t=>t,soft:t=>t*t*(3-2*t),inout:t=>t<.5?4*t**3:1-(2-2*t)**3/2,out:t=>1-(1-t)**3,in:t=>t**3,back:t=>{const c=1.4;return 1+(c+1)*(t-1)**3+c*(t-1)**2},bounce:t=>{const n=7.5625,d=2.75;return t<1/d?n*t*t:t<2/d?n*(t-=1.5/d)*t+.75:t<2.5/d?n*(t-=2.25/d)*t+.9375:n*(t-=2.625/d)*t+.984375}};


// THREE・描画・壁の絵柄と、建物の用意のしかた（core＝領域を編集できる共通の建物、base＝画像3枚から読むだけの建物）を渡して runWork を作る
export function createRunWork({THREE,createPipeline,makeEnvironment,WALLS,paintWall,traceShapes,core,base}){
return function runWork(spec){
 if(!document.querySelector('link[href*="architecture/style.css"]'))document.head.append(h('link',{rel:'stylesheet',href:new URL('./architecture/style.css?v=20261231-10',import.meta.url).href}));
 const wallOn=spec.wall!==false,common={
  time:[...(core?[C('timeBy','長さの決め方',{sec:'秒',bpm:'BPMと拍数'},'sec',{cols:2}),R('dur','1本の長さ',2,60,.5,10,f.sec,{when:s=>s.timeBy!=='bpm'}),R('tbpm','BPM',60,200,1,120,String,{when:s=>s.timeBy==='bpm'}),R('tbeats','1本の拍数',4,64,4,16,v=>v+' 拍',{when:s=>s.timeBy==='bpm'})]:[R('dur','1本の長さ',2,60,.5,10,f.sec)])],
  wall:wallOn?[C('wall','壁の絵柄',WALLS,'stone',{cols:3}),K('wallColor','壁の色','#D9CDBB'),R('winGlow','窓明かり',0,3,.05,.8,f.off(f.pct)),K('winColor','窓明かりの色','#FFC878')]:[],
  view:[R('persp','視点の距離（近いほど迫力）',.3,3,.05,.8,v=>'横幅の '+v.toFixed(2)+' 倍'),R('eyeX','視点の左右',-1,1,.02,0,f.side),R('eyeY','視点の高さ',-1,1,.02,-.3,f.tall),C('eyeMove','視点の動き',{none:'止める',lr:'左右',ud:'上下',orbit:'円を描く'},'none',{cols:4}),R('eyeAmp','視点の動く幅',0,1,.02,.35,f.pct,{when:s=>s.eyeMove!=='none'})],
  light:[R('light','光の強さ',0,2,.02,1,f.pct),R('lightX','光の左右',-1,1,.02,-.5,f.side),R('lightY','光の高さ',-1,1,.02,.6,f.tall),R('amb','影の中の明るさ',0,1,.02,.22,f.off(f.pct,'真っ黒')),R('shadow','落ちる影',0,1,.02,.9,f.off(f.pct)),R('env','映り込み',0,2,.02,.5,f.off(f.pct))],
  finish:[R('glow','にじみ（グロー）',0,2,.05,.8,f.off(f.n2)),R('expo','全体の明るさ',.3,2,.02,1,f.pct),R('sat','彩度',0,2,.02,1,f.pct),C('winCut','窓の部分（Black）',{show:'映像を出す',black:'黒く抜く',only:'窓だけ残す'},'show'),...(!core?[]:[C('clip','映像を出す範囲',{in:'建物の中だけ',free:'建物の外も'},'in',{cols:2,note:'飛び出しを見せたいときだけ「建物の外も」にします。'})]),C('blur','モーションブラー',{1:'なし',4:'標準',8:'なめらか'},4,{num:true,note:'書き出すときだけ掛かります。'}),C('quality','プレビューの画質',{auto:'軽め',full:'書き出しと同じ'},'auto',{cols:2}),K('bg','背景色（3Dのない部分）','#000000',{presets:[{label:'黒',value:'#000000'},{label:'グリーン',value:'#00FF00'},{label:'ブルー',value:'#0000FF'}]})]
 };
 const titles={wall:'壁の絵柄',view:'視点',light:'光と影',finish:'仕上げ'},hide=new Set(spec.hide||[]);
 const sections=[...spec.sections,...Object.keys(titles).map(k=>({title:titles[k],items:common[k].filter(i=>!hide.has(i.id))})).filter(s=>s.items.length)];
 for(const s of [{items:common.time},...sections])for(const i of s.items)if(i.id&&spec.defaults&&Object.hasOwn(spec.defaults,i.id))i.def=spec.defaults[i.id];
 // 小見出しの条件は、中の項目すべての条件にする
 for(const s of sections)if(s.when)for(const i of s.items){const w=i.when;i.when=w?v=>s.when(v)&&w(v):s.when}
 const items=[...common.time,...sections.flatMap(s=>s.items)].filter(i=>i.id),byId=Object.fromEntries(items.map(i=>[i.id,i]));
 const types=spec.types,ids=Object.keys(types),outputs=spec.outputs||{normal:'通常',matte:'白黒マット'};
 const DEF={...Object.fromEntries(Object.values(common).flat().filter(i=>i.id).map(i=>[i.id,spec.defaults?.[i.id]??i.def])),...Object.fromEntries(items.map(i=>[i.id,i.def])),seed:42,colors:spec.colors||['#8FF6FF','#1F8BFF'],output:'normal'};
 const state={id:ids[0],...structuredClone(DEF),...types[ids[0]].look},media=spec.media||{A:'壁に貼る映像'},FAV=`${spec.slug.toLowerCase()}_favorites_v1`;
 const suite=createSuite({no:spec.no,title:spec.title,links:spec.links}),{canvas,toast}=suite;
 let pipe=null,ready=false,busy=true,b=null,pics=null,raw=null,model=null,sampleId='',savedId='',size='image',source='auto',view={k:1,x:0,y:0},editor=null,current=null,key='',thumbs=[],env=null,extra=0,exportScale=0,light=1,gap=16,shownAt=0,last=null;
 const camera=new THREE.PerspectiveCamera();camera.matrixAutoUpdate=true;
 try{pipe=createPipeline(canvas);env=makeEnvironment(pipe.renderer)}catch(e){suite.fail(e)}
 const lengthOf=s=>s.timeBy==='bpm'?s.tbeats*60/s.tbpm:s.dur,total=(s=state)=>Math.max(2,Math.round(lengthOf(s)*FPS));
 const locked=()=>{if(suite.busy?.()){toast('書き出しが終わってから操作してください');return true}return false};
 const saveFile=download,SAMPLES_NAME='見本';
 // プレビューの上に重ねる、目印と領域の編集画面（録画には映らない）
 const NS='http://www.w3.org/2000/svg',guide=document.createElementNS(NS,'svg');guide.id='guide';suite.stage.querySelector('#canvas').after(guide);
 if(core){const s=document.createElementNS(NS,'svg');s.id='arch';s.setAttribute('hidden','');guide.after(h('canvas',{id:'arch-bg',hidden:true}),s);suite.stage.after(h('div',{id:'arch-panel',hidden:true}))}
 const busyBox=h('div',{class:'v2-busy',hidden:true});suite.preview.append(busyBox);
 function setBusy(v,text='建物を読み取っています…'){busy=v;busyBox.hidden=!v;busyBox.textContent=text;suite.studio?.refresh()}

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
  if(id==='A'&&wallOn&&state.wall!=='media')suite.edit({wall:'media'});key='';clearWalls();clipThumb(id);queueThumbs();reload();
 }
 // 読み込んだ映像・画像を外して、読み込む前の状態に戻す
 function removeClip(id){const c=clips[id];if(!c||!(c.video||c.image)||locked())return;dropClip(id);if(id==='A'&&wallOn&&state.wall==='media'){const w=types[state.id].look?.wall||DEF.wall;suite.edit({wall:w==='media'?'stone':w})}key='';clipThumb(id);queueThumbs();reload();toast(`「${media[id]}」を外しました`)}
 function clipThumb(id){const c=clips[id],p=c.video||c.image,g=c.canvas?.getContext('2d');if(!g)return;if(c.off)c.off.hidden=!p;c.canvas.width=240;c.canvas.height=80;if(p){const w=p.videoWidth||p.width,q=p.videoHeight||p.height;c.canvas.height=Math.max(30,Math.round(240*q/w));try{g.drawImage(p,0,0,240,c.canvas.height)}catch{}}c.label.textContent=c.name||'未読み込み'}
 const seek=(v,t)=>new Promise((res,rej)=>{t=(v.duration?t%v.duration:0)+.002;if(!v.seeking&&Math.abs(v.currentTime-t)<.001&&v.readyState>=2){res();return}let over=false,wait=0;const done=e=>{if(over)return;over=true;clearTimeout(timer);clearTimeout(wait);v.onseeked=v.onerror=null;e?rej(e):res()},timer=setTimeout(()=>done(Error('動画の読み込みが止まりました。')),10000);
  v.onseeked=()=>{if(v.requestVideoFrameCallback){v.requestVideoFrameCallback(()=>done());wait=setTimeout(()=>done(),80)}else done()};v.onerror=()=>done(Error('動画を読み込めませんでした。'));v.currentTime=t});
 const videos=()=>Object.values(clips).filter(c=>c.video);
 async function prepare(i){
  if(!videos().length&&!spec.prepare)return false;
  await Promise.all(videos().map(async c=>{c.video.pause();if(!i)await seek(c.video,.2);await seek(c.video,i/FPS);if(c.tex)c.tex.needsUpdate=true}));await spec.prepare?.(i,ctx());
 }
 function follow(f,playing){for(const c of videos()){const v=c.video,t=f/FPS%(v.duration||1);if(!playing){if(!v.paused)v.pause();continue}if(!v.seeking&&Math.abs(v.currentTime-t)>.25)v.currentTime=t;if(v.paused)v.play().catch(()=>{});if(c.tex&&v.readyState>=2&&v.currentTime!==c.shown){c.shown=v.currentTime;c.tex.needsUpdate=true}}}

 // ---------- 3Dの場面 ----------
 let shared=null;const walls=new Map();
 function ctx(){return current?.ctx}
 function geometryInfo(){
  const U=10/b.H,X=x=>(x-b.W/2)*U,Y=y=>(b.H/2-y)*U,rect=r=>({x0:X(r.x0),x1:X(r.x1),y0:Y(r.y1),y1:Y(r.y0),w:(r.x1-r.x0)*U,h:(r.y1-r.y0)*U,cx:X((r.x0+r.x1)/2),cy:Y((r.y0+r.y1)/2)}),wall=rect(b.wall);
  const lp=l=>l.map(q=>q.map(p=>[X(p[0]),Y(p[1])])),regions=(b.regions||[]).map(r=>{let l,s;return {id:r.id,type:r.type,name:r.name||r.id,on:true,visible:r.visible,index:r.index,depth:r.depth,profile:r.profile,floor:r.floor,pair:r.pair,neighbors:r.neighbors,data:r.data,...rect(r),area:r.n*U*U,get loops(){return l||(l=lp(r.shape))},px:{x0:r.x0,y0:r.y0,x1:r.x1,y1:r.y1,cx:r.cx,cy:r.cy,get loops(){return r.shape}}}}),byId=new Map(regions.map(r=>[r.id,r]));
  shared=!core?{U,X,Y,w:b.W*U,h:10,wall,windows:b.windows.map(rect),units:b.units.map(rect),bays:b.bays.map(r=>({...rect(r),win:r.win})),rows:b.rowCuts.map(Y),cols:b.colCuts.map(X),panes:b.panes.map(p=>p.map(X)),S:wall.h}:{U,X,Y,regions,region:id=>byId.get(id),floors:b.floors.map(q=>({y0:Y(q.y1),y1:Y(q.y0)})),axis:{x:X(b.axis.x),auto:b.axis.auto,score:b.axis.score},links:b.links,outline:lp(b.outline),w:b.W*U,h:10,wall,windows:b.windows.map(rect),units:b.units.map(rect),bays:b.bays.map(r=>({...rect(r),win:r.win})),rows:b.rowCuts.map(Y),cols:b.colCuts.map(X),panes:b.panes.map(p=>p.map(X)),S:wall.h};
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
  c.setEye=(x,y,D)=>setEye(c,x,y,D);c.mats=mats;c.setPal=(l=s.colors)=>{c.palN.value=l.length;l.forEach((v,i)=>c.pal[i].set(v))};c.setPal();return c;
 }
 // 壁の絵柄は、一度作ったものを使い回す
 function wallMaps(s){
  const kind=s.wall==='photo'&&!b.photo?'stone':s.wall==='media'?(clips.A&&(clips.A.video||clips.A.image)?'media':'plain'):s.wall;if(walls.has(kind))return walls.get(kind);
  const w=paintWall(kind==='media'?'plain':kind,b);if(kind==='media'){w.maps.map.dispose();w.maps.map=clipTexture('A');fitClip(w.maps.map,'A');w.media=true}if(w.photo)w.media=true;walls.set(kind,w);return w;
 }
 function clearWalls(){for(const w of walls.values())for(const t of Object.values(w.maps))if(t!==clips.A?.tex)t.dispose();walls.clear()}
 let buildCount=0;
 function applyWall(m,s,w){m.map=w.maps.map;m.bumpMap=w.maps.bumpMap;m.emissiveMap=w.maps.emissiveMap;m.color.set(w.media?'#ffffff':s.wallColor);if(!w.media)m.color.multiplyScalar(1.18);m.emissive.set(s.winColor).multiplyScalar(s.winGlow*1.6)}
 const live=new Set(['clip','timeBy','tbpm','tbeats','output','bg','glow','expo','sat','winCut','blur','quality','persp','eyeX','eyeY','eyeMove','eyeAmp','light','lightX','lightY','amb','shadow','env','wallColor','winGlow','winColor','dur','colors',...items.filter(i=>i.live).map(i=>i.id),...(spec.live||[])]);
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
  c.sun.intensity=s.light*Math.PI*(1-s.amb*.6)/face*.92;c.sun.shadow.intensity=s.shadow;c.sky.intensity=s.amb*Math.PI*1.1;c.scene.environmentIntensity=s.env;c.setPal(s.colors);
  for(const m of c.mats)applyWall(m,s,c.wallTex);
 }
 // 値が変わったら場面を作り直す項目（作り直さない項目として用意してあるものを、作品側で外す）
 for(const k of spec.rebuild||[])live.delete(k);
 function sceneOf(){const k=keyOf(state);if(k!==key||!current){dispose(current);current=null;current=build(state);key=k}return current}
 // 1本の中の回数。ふだんは終わりと始めがつながる整数にそろえ、キーで動かしている間はなめらかに変える
 const whole=(id,v,min=1)=>suite.kf?.isAnimated(id)?v:Math.max(min,Math.round(v));
 // 1本が終わったら、最初に戻ってくり返す
 const step=(o,s,fr0,n)=>(start,rt)=>{const fr=((fr0%n)+n)%n;const p=(fr/n%1+1)%1,t={frame:fr,sec:fr/FPS,p,dur:s.dur,total:n,rt,whole,beat:fr/FPS*(s.tbpm||120)/60};o.ctx.time.value=t.sec;applyCommon(o.ctx,s,p);o.update?.(t,s);start();if(o.draw)o.draw(rt,camera);else pipe.renderer.render(o.ctx.scene,o.camera||camera)};
 const finish=s=>({glow:s.glow,expo:s.expo,sat:s.sat,winCut:{show:0,black:1,only:2}[s.winCut],matte:s.output==='matte',raw:(spec.rawOutputs||[]).includes(s.output),clip:!core||s.clip!=='free',bg:s.bg});
 let alphaImage=null;
 function show(fr,{hq,alpha}){
  // 再生が追いつかない時は、プレビューだけを段階的に粗くする（書き出しと停止中の絵は変わらない）
  const now=performance.now(),took=now-shownAt;shownAt=now;if(suite.playing&&!hq&&took<20000){gap+=(Math.min(took,400)-gap)*.2;if(gap>60&&light>.3){light=Math.max(.3,light*.75);gap=30}}
  const o=sceneOf(),n=total(),m=hq&&!alpha?Number(state.blur):1,keys=m>1&&suite.kf&&Object.keys(suite.kf.doc.tracks).length;
  const steps=Array.from({length:m},(_,i)=>{const at=Math.max(0,fr+(m>1?((i+.5)/m-.5)*.6:0));let s=state;if(keys){const v=suite.kf.values(at);s={...state};for(const id of Object.keys(suite.kf.doc.tracks))if(live.has(id)&&!spec.rates?.[id])s[id]=v[id]}return step(o,s,at,n)});
  if(alpha)alphaImage=pipe.render(steps,{...finish(state),matte:false,raw:false,alpha:true});
  else pipe.render(steps,{scale:hq||state.quality==='full'?1:Math.min(1,1920/b.W,exportScale||1)*(suite.playing&&!exportScale?light:1),...finish(state)});
  last=[fr,{hq,alpha}];spec.after?.(api);
 }
 const alphaBlob=()=>{const c=document.createElement('canvas');c.width=b.W;c.height=b.H;c.getContext('2d').putImageData(alphaImage,0,0);return new Promise((r,j)=>c.toBlob(v=>v?r(v):j(Error('PNGを生成できませんでした')),'image/png'))};
 const reload=()=>{if(ready){suite.schedule();void suite.reload();suite.settle()}};

 // ---------- 建物 ----------
 const SLOTS={black:['Black','窓などを塗った画像'],line:['Line','窓の細かい線'],nothing:['Nothing','外枠だけ']},slotUI={};let slotPick='',clipPick='A';
 const outputSize=p=>{const k=Math.min(1,4096/p.width,2304/p.height,Math.sqrt(3840*2160/(p.width*p.height)));return [p.width,p.height].map(v=>Math.max(64,Math.round(v*k/2)*2))};
 // raw＝読み込んだままの画像、pics＝出力サイズに置いた画像、model＝領域のデータ（いまの出力サイズの画素）
 let nat=[1920,1080],hints=null,encoded=null,saveTimer=0,bName='';
 const sized=(p,W,H,x=0,y=0,CW=W,CH=H,edge=false)=>{if(!p)return null;if(p.width===CW&&p.height===CH&&!x&&!y&&W===CW)return p;const c=document.createElement('canvas');c.width=CW;c.height=CH;const g=c.getContext('2d');if(edge){g.fillStyle='#000';g.fillRect(0,0,CW,CH);g.clearRect(Math.round(x),Math.round(y),Math.round(W),Math.round(H))}g.imageSmoothingQuality='high';g.drawImage(p,x,y,W,H);c.name=p.name;return c};
 function viewOf(){const [w,h]=nat;if(size==='fhd'){const k=Math.min(1920/w,1080/h);return {k,x:(1920-w*k)/2,y:(1080-h*k)/2,W:1920,H:1080}}const k=size==='light'?Math.min(1,1920/w):1;return {k,x:0,y:0,W:Math.round(w*k/2)*2,H:Math.round(h*k/2)*2}}
 const place=()=>{const v=view;pics=Object.fromEntries(Object.entries(raw).filter(q=>q[1]).map(([k,p])=>[k,sized(p,nat[0]*v.k,nat[1]*v.k,v.x,v.y,v.W,v.H,size==='fhd')]))};
 function openBuilding(o){
  clearTimeout(saveTimer);raw=Object.fromEntries(['black','line','nothing','photo'].filter(k=>o.pics[k]).map(k=>[k,o.pics[k]]));encoded=null;const main=raw.nothing||raw.black||raw.line;nat=main?outputSize(main):[o.model.width,o.model.height];
  for(const k in raw){const n=raw[k].name;raw[k]=sized(raw[k],nat[0],nat[1]);raw[k].name=n}
  hints=o.hints||null;sampleId=o.sample||'';savedId=o.id||'';bName=o.name||'';if(o.source)source=o.source;view={k:1,x:0,y:0,W:nat[0],H:nat[1]};
  if(core){model=o.model?(o.model.width===nat[0]&&o.model.height===nat[1]?o.model:core.moveModel(o.model,nat[0]/o.model.width,0,0,...nat)):null;if(!o.quiet&&(sampleId||savedId))core.store.setCurrent(sampleId?'sample:'+sampleId:savedId);editor?.reset()}
  return rebuild();
 }
 const rebuild=()=>new Promise(done=>{setBusy(true);setTimeout(()=>{try{
  if(core){
   if(!model){model=core.detect(raw,...nat,{source,name:bName,hints});view={k:1,x:0,y:0,W:nat[0],H:nat[1]}}
   const v=viewOf(),k=v.k/view.k;if(v.W!==view.W||v.H!==view.H||k!==1||v.x!==view.x)core.moveModel(model,k,v.x-view.x*k,v.y-view.y*k,v.W,v.H);view=v;place();
  }else pics=raw;
  compileNow();const {W,H}=b;guide.setAttribute('viewBox',`0 0 ${W} ${H}`);
  for(const [k,s] of Object.entries(slotUI)){const p=pics[k],g=s.canvas.getContext('2d');s.canvas.width=180;s.canvas.height=Math.round(180*H/W);if(p)g.drawImage(p,0,0,s.canvas.width,s.canvas.height);s.label.textContent=p?(p.name||SAMPLES_NAME):'未読み込み'}
  if(core){if(document.activeElement!==nameBox)nameBox.value=model.name||'';if(!sampleId)saveSoon();void renderSaved()}
  spec.onBuilding?.(api)}catch(e){suite.fail(e)}setBusy(false);suite.sizeChanged?.();reload();editor?.refreshBg();done()},30)});
 // モデルが変わったら、建物を求め直して場面を作り直す
 function compileNow(){
  b=core?core.compile(model,pics):base.analyze(pics,...nat);b.photo=pics.photo||null;dispose(current);current=null;key='';buildCount++;geometryInfo();clearWalls();pipe?.setBuilding(b);for(const id of Object.keys(clips))if(clips[id].tex)fitClip(clips[id].tex,id);
  const n=t=>b.regions.filter(r=>r.src&&r.type===t).length;found.textContent='読み取り結果：'+(core?Object.entries(core.TYPES).filter(([t])=>n(t)).map(([t,l])=>`${l} ${n(t)}`).join('・')+`・${b.floors.length}階`:`窓 ${b.windows.length}・区画 ${b.bays.length}`)+(b.windows.length?'':core?'（窓が見つかりません。読み取り方を変えるか、領域を足してください）':'（窓が見つからないため、壁を均等に分けます）');queueThumbs();
 }
 const regionsOf=l=>l.map(r=>shared.region(r.id)).filter(Boolean);
 async function readImage(file){
  let src;try{src=await createImageBitmap(file)}catch{src=await new Promise((res,rej)=>{const i=new Image,u=URL.createObjectURL(file);i.onload=()=>res(i);i.onerror=()=>rej(Error());i.src=u})}
  let w=src.width,h=src.height;if(file.type.includes('svg')&&w<1920){h=Math.round(h*1920/w);w=1920}const k=Math.min(1,8192/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(src,0,0,c.width,c.height);src.close?.();c.name=file.name;return c;
 }
 let saveNow,saveSoon,renderSaved=()=>{},openSaved,openSample,openFile,nameBox=h('input');
 async function loadPictures(files,slot){
  if(locked())return;files=[...files].filter(x=>x.type.startsWith('image/'));if(!files.length){toast('画像ファイルを選んでください');return}
  const next=sampleId||!raw?{}:{black:raw.black,line:raw.line,nothing:raw.nothing,photo:raw.photo},left=[];let photo=null;
  try{for(const x of files){const n=x.name.toLowerCase(),k=files.length===1&&slot?slot:Object.keys(SLOTS).find(s=>n.includes(s));if(!k&&n.includes('compare')){photo=x;continue}const p=await readImage(x);if(k)next[k]=p;else left.push(p)}}catch{toast('読み込めない画像がありました');return}
  if(left.length){const free=['nothing','line','black'].filter(k=>!files.some(x=>x.name.toLowerCase().includes(k)));if(left.length>free.length||(left.length<free.length&&files.length<3)){toast('どの画像か分かりませんでした。下の枠を押して1枚ずつ選んでください');return}left.sort((p,q)=>inkRatio(p)-inkRatio(q)).forEach((p,i)=>{next[free[i]]=p})}
  if(photo&&!core){if(clips.A&&wallOn){await loadClip('A',photo);toast('Compareの写真を、壁の絵柄に使いました')}}
  else if(photo){next.photo=await readImage(photo);if(wallOn){suite.edit({wall:'photo'});toast('Compareの写真を、壁の絵柄に使いました')}}
  for(const k in next)if(!next[k])delete next[k];
  if(!(next.black||next.line||next.nothing)){if(photo&&raw&&core){raw.photo=sized(next.photo,...nat);encoded=null;place();b.photo=pics.photo;clearWalls();key='';queueThumbs();if(!sampleId)saveSoon();reload()}return}
  const r=Object.values(next).map(p=>p.width/p.height);if(Math.max(...r)/Math.min(...r)>1.01)toast('縦横比の違う画像があります。同じ大きさで書き出した3枚を使ってください');
  void openBuilding({pics:next,name:(files.find(x=>/black|nothing|line/i.test(x.name))?.name||'').replace(/\.\w+$/,'').replace(/[_\-\s]*(black|nothing|line)[_\-\s]*/i,'').slice(0,60)});
 }
 const inkRatio=(core||base).inkRatio;

 // ---------- 左のパネル：建物と映像 ----------
 const btn=(text,run,o={})=>h('button',{type:'button',text,...o,onclick:()=>{if(!locked()&&!busy)run()}}),pressed=(root,v)=>{for(const e of root.children)e.setAttribute('aria-pressed',String(e.dataset.value===v))};
 const choices=(items,run,cols=3)=>h('div',{class:'v2-grid',style:`--cols:${cols}`},...Object.entries(items).map(([v,l])=>{const e=btn(l,()=>run(v));e.dataset.value=v;return e}));
 const picker=(accept,run,multiple=false)=>h('input',{type:'file',accept,multiple,hidden:true,onchange(e){const x=[...e.target.files];e.target.value='';if(x.length)run(x)}});
 const note=(text,o={})=>h('p',{class:'v2-help',text,...o}),found=note('');
 {
  const files=picker('image/*,.svg',x=>void loadPictures(x,slotPick),true),slots=h('div',{class:'ff-slots'});
  for(const [k,[name,title]] of Object.entries(SLOTS)){const c=h('canvas'),l=h('small');slots.append(h('button',{type:'button',title,onclick(){if(locked())return;slotPick=k;files.multiple=false;files.click()}},c,name,l));slotUI[k]={canvas:c,label:l}}
  const all=btn('Black・Line・Nothingをまとめて読み込む…',()=>{slotPick='';files.multiple=true;files.click()},{style:'width:100%'}),help=note(`${spec.buildingNote||'Black＝窓の位置、Line＝窓枠の線、Nothing＝書き出す形。'}Compare（写真）も一緒に読めます。ドラッグ＆ドロップでも読み込めます。素材は外部に送信されません。`);
  if(!core){suite.block('project','建物の画像',all,files,slots,found,help,btn('見本の建物に戻す',()=>void openBuilding({pics:base.sampleBuilding(),sample:'sample'}),{style:'width:100%'}))}
  else{
   const {store,moveModel,writeModel,readModel}=core,samples=choices(Object.fromEntries(Object.entries(core.SAMPLES).map(([k,v])=>[k,v[0]])),v=>openSample(v)),savedBox=h('div',{hidden:true}),saved=h('div',{class:'v2-stack'}),
    sources=choices({auto:'自動',black:'黒い部分',enclosed:'線で囲まれた所'},v=>{source=v;model=null;editor.reset();void rebuild();toast('読み取り方を変えて、領域を作り直しました')}),sizes=choices({image:'画像と同じ',fhd:'1920×1080',light:'軽い（横1920）'},v=>{size=v;editor.reset();void rebuild()}),
    json=picker('.json,application/json',x=>void openFile(x[0])),open=h('button',{type:'button',id:'edit-open',style:'width:100%',onclick:()=>{if(!locked()&&!busy)editor.show(!editor.on)}},'領域を編集する ',h('span',{class:'af-key',text:'E'}));
   nameBox=h('input',{type:'text',maxlength:60,'aria-label':'建物の名前',placeholder:'建物の名前',onchange(){if(model){model.name=bName=nameBox.value.trim();if(!sampleId)saveSoon()}}});savedBox.append(note('登録した建物'),saved);
   suite.block('project','建物',samples,savedBox,h('div',{class:'v2-stack',style:'margin-top:6px'},all),files,slots,found,help,open,note('窓・柱・壁・階・奥行き・左右の対を手で直せます。画像だけでは本当の奥行きは分からないので、最初の値は仮のものです。'));
   suite.block('project','読み取り方',sources);suite.block('project','出力サイズ',sizes);
   suite.block('project','建物の登録',nameBox,h('div',{class:'v2-stack three',style:'margin-top:4px'},btn('登録する',async()=>{if(await saveNow())toast('この建物を登録しました')}),btn('ファイルに保存',()=>saveFile(new Blob([JSON.stringify(buildingData())],{type:'application/json'}),`${(model.name||'building').replace(/[\\/:*?"<>|]/g,'_')}.building.json`)),btn('ファイルを開く…',()=>json.click())),json,note('読み込んだ建物は、このブラウザに自動で登録され、建物を使うほかのエンジンでもそのまま使えます。'));
 // 保存する形は、いつも元の画像の大きさにそろえる
 function buildingData(withPics=true){
  if(withPics&&!encoded){encoded={};for(const [k,p] of Object.entries(raw))encoded[k]=k==='photo'?p.toDataURL('image/jpeg',.86):p.toDataURL('image/png')}
  const v=view,m=moveModel(structuredClone(model),1/v.k,-v.x/v.k,-v.y/v.k,...nat),lp=l=>l.map(q=>q.map(p=>[(p[0]-v.x)/v.k,(p[1]-v.y)/v.k]));return writeModel(m,{outline:lp(b.outline)},withPics?encoded:null);
 }
 const thumbOf=()=>{const c=document.createElement('canvas');c.width=160;c.height=Math.max(24,Math.round(160*nat[1]/nat[0]));const g=c.getContext('2d');g.fillStyle='#8a8d96';g.fillRect(0,0,160,c.height);const p=raw.photo||raw.black||raw.nothing||raw.line;if(p)g.drawImage(p,0,0,160,c.height);return c.toDataURL('image/jpeg',.7)};
 async function saveNow(){if(!b||!model)return;if(!model.name)model.name=bName||`建物 ${new Date().toLocaleDateString('ja-JP')}`;if(!savedId)savedId='b'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);sampleId='';
  try{await store.put({id:savedId,name:model.name,thumb:thumbOf(),data:buildingData()});store.setCurrent(savedId);if(document.activeElement!==nameBox)nameBox.value=model.name;await renderSaved();return true}catch(e){console.warn(e);toast('このブラウザには登録できませんでした。「ファイルに保存」を使ってください');return false}}
   saveSoon=()=>{clearTimeout(saveTimer);saveTimer=setTimeout(()=>{if(suite.busy()||busy)saveSoon();else void saveNow()},900)};
 async function readBuilding(v){const m=readModel(v),p={};for(const k of ['black','line','nothing','photo']){const u=v.pictures?.[k];if(typeof u==='string'&&/^data:image\/(png|jpeg);base64,/.test(u)){const i=new Image;i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);c.name=k==='photo'?'Compare':SLOTS[k][0];p[k]=c}}return {model:m,pics:p,name:m.name}}
   openSaved=async id=>{setBusy(true);try{const it=await store.get(id);if(!it)throw Error('この建物は見つかりませんでした');await openBuilding({...await readBuilding(it.data),id})}catch(e){setBusy(false);toast(e.message);return false}return true};
   openSample=(id,quiet=false)=>{const p=core.SAMPLES[id][1]();return openBuilding({pics:p,hints:p.parts.map(q=>({type:q.type,loops:q.loops,more:q.more})),sample:id,name:core.SAMPLES[id][0],source:'auto',quiet})};
   openFile=async file=>{if(locked())return;try{await openBuilding(await readBuilding(JSON.parse(await file.text())));toast('建物データを開きました')}catch(e){toast(e instanceof SyntaxError?'建物データのファイルではないようです':e.message)}};
   renderSaved=async()=>{
    let l=[];try{l=await store.list()}catch{}pressed(samples,sampleId);pressed(sources,source);pressed(sizes,size);savedBox.hidden=!l.length;
    saved.replaceChildren(...l.map(it=>h('div',{class:'v2-fav'},h('button',{class:'aa-saved','aria-pressed':String(it.id===savedId),onclick:()=>{if(!locked())void openSaved(it.id)}},h('img',{src:it.thumb,alt:''}),h('span',{text:it.name})),h('button',{text:'×',title:`${it.name}の登録を消す`,async onclick(){if(!await ask('登録を消しますか？',`「${it.name}」を、このブラウザの登録から消します。元に戻せません。`,'消す'))return;await store.remove(it.id);if(savedId===it.id){savedId='';clearTimeout(saveTimer)}void renderSaved()}}))));
   };
  }
 }
 if(Object.keys(clips).length){
  const inp=picker('video/*,image/*',x=>void loadClip(clipPick,x[0])),box=h('div',{class:'ff-clips'}),offs=h('div',{class:'v2-stack',style:'margin-top:4px'});
  for(const id of Object.keys(clips)){const c=h('canvas'),l=h('small'),e=h('button',{type:'button',onclick(){if(!locked()){clipPick=id;inp.click()}}},c,media[id],l);e.addEventListener('drop',ev=>{ev.preventDefault();ev.stopPropagation();void loadClip(id,ev.dataTransfer?.files[0])});box.append(e);const off=h('button',{type:'button',hidden:true,text:`「${media[id]}」を外す`,onclick:()=>removeClip(id)});offs.append(off);Object.assign(clips[id],{canvas:c,label:l,off});clipThumb(id)}
  suite.block('project',wallOn?'壁に貼る映像・写真':'映像・写真',box,offs,inp,note('H.264のMP4か、PNG・JPEGが使えます。'));
 }
 addEventListener('dragover',e=>e.preventDefault());
 addEventListener('drop',e=>{e.preventDefault();const x=[...(e.dataTransfer?.files||[])];if(spec.drop?.(x,api))return;const j=core&&x.find(q=>/\.json$/i.test(q.name));if(j){void openFile(j);return}const v=x.filter(q=>q.type.startsWith('video/')),p=x.filter(q=>q.type.startsWith('image/'));if(p.length)void loadPictures(p,'');if(v[0]&&clips.A)void loadClip('A',v[0])});

 // ---------- 見本（タイプ） ----------
 const cards=Object.fromEntries(ids.map(id=>[id,h('canvas',{width:240,height:70})]));
 const hasMedia=()=>!!(clips.A&&(clips.A.image||clips.A.video));
 function queueThumbs(){thumbs=ids.slice()}
 function drawThumb(){
  const id=thumbs.shift(),s={...structuredClone(DEF),...types[id].look,id,colors:types[id].look?.colors||state.colors,wall:hasMedia()?'media':(types[id].look?.wall||DEF.wall)},cv=cards[id],{x0,y0,x1,y1}=b.wall,H=Math.round(480*b.H/b.W);let o;for(const i of items)if(['text','data','points'].includes(i.t))s[i.id]=structuredClone(state[i.id]);
  try{o=build(s,true);const n=Math.round(lengthOf(s)*FPS);pipe.render([step(o,s,(types[id].thumb??.5)*n,n)],{thumb:[480,H],glow:s.glow,expo:s.expo,sat:s.sat});const k=480/b.W,W=cv.width=240;cv.height=clamp(Math.round(W*(y1-y0)/(x1-x0)),40,150);cv.getContext('2d').drawImage(canvas,x0*k,canvas.height-H+y0*k,(x1-x0)*k,(y1-y0)*k,0,0,W,cv.height)}finally{dispose(o)}
 }
 // タイプの見本は、手の空いた時に1つずつ描く。同じcanvasを使うので、すぐに元の絵へ描き直す
 function idle(){
  setTimeout(idle,thumbs.length?(suite.playing?400:30):500);if(!thumbs.length||!last||!b||busy||suite.failed||document.hidden||suite.exporting||editor?.on)return;
  try{drawThumb();if(!suite.exporting&&last)show(...last)}catch(e){suite.fail(e)}
 }

 // ---------- 設定の一覧 ----------
 const FIXED=new Set(['timeBy','dur','tbpm','tbeats','blur','quality']);
 function convert(i){
  if(!i.id)return {el:h('div',{class:'v2-extra'},note(i.text)),show:i.when||(()=>true)};
  const o={when:i.when,hint:[i.note,i.t!=='text'&&!live.has(i.id)&&'値を変えるたびに形を作り直すため、キーで動かすとプレビューが重くなります'].filter(Boolean).join('　')||undefined,...(FIXED.has(i.id)?{static:true,hint:i.note}:{})};
  if(i.t==='range')return P.range(i.id,i.label,i.min,i.max,i.step,{format:i.fmt,...o,...i.opt});
  if(i.t==='choice')return P.choice(i.id,i.label,i.num?Object.entries(i.items).map(([v,l])=>[+v,l]):i.items,o);
  if(i.t==='color')return P.color(i.id,i.label,{presets:i.presets?.map(p=>[p.label,p.value]),...o});
  if(i.t==='text')return P.text(i.id,i.label,i.max,o);
  if(i.t==='points')return P.points(i.id,i.label,{...o,min:i.min,max:i.max,step:i.step,digits:i.digits});
  throw Error('使えない設定の種類です：'+i.t);
 }
 const outNote=h('p',{class:'v2-help'}),data=items.filter(i=>i.t==='data'),shownItems=l=>l.filter(i=>i.t!=='data').map(convert);
 const outputText=v=>spec.outputNotes?.[v.output]||(v.output==='matte'?'3Dがある部分が白、ない部分が黒です。After Effectsのルミナンスマットに使えます。':spec.outputNote||'建物の形に切り抜いた完成映像です。');
 const groups=[{id:'type',label:spec.typeTitle||'タイプ',open:true,items:[P.choice('id',spec.typeTitle||'タイプ',ids.map(i=>[i,types[i].name]),{hint:'左の一覧から選ぶと、そのタイプのおすすめ設定になります。ここやキーフレームで変えると、ほかの設定はそのまま、タイプだけが変わります'}),{el:h('div',{class:'v2-extra'},h('p',{class:'v2-help',id:'type-note'})),show:()=>true,update(v){$('type-note').textContent=types[v.id].note||''}},P.seed()]},
  ...sections.map((s,i)=>({id:s.title,label:s.title,open:i<3,items:shownItems(s.items)})),
  {id:'光の色',label:spec.colorLabel||'光の色',open:true,items:[P.colors('colors',spec.colorLabel||'光の色',8)]},
  {id:'time',label:'1本の長さ',items:[...common.time.map(convert),...(spec.timeNote?[{el:h('div',{class:'v2-extra'},note(spec.timeNote)),show:()=>true}]:[])]},
  {id:'out',label:'出力',items:[P.choice('output','出力する素材',outputs),{el:h('div',{class:'v2-extra'},outNote),show:()=>true,update(v){outNote.textContent=outputText(v)}}]}];

 // ---------- 作品側に渡す操作 ----------
 const api={state,toast,locked,choose:id=>suite.edit(choose(id)),$,suite,h,P,readImage,openFile,setBusy,queueThumbs,saveFile,guide,camera,loadClip,removeClip,loadPictures,openSample,
  set:c=>{Object.assign(state,structuredClone(c))},get apply(){return api.set},
  // 今のフレームを描き直す
  refresh(){if(ready){suite.redraw();suite.schedule()}},restart:()=>suite.restart(),rebuildScene(){extra++;api.refresh()},
  // 読み込んだモデルや曲の「外す」。elの後に置く。keys={設定の名前:戻す値}で、値がvalueの設定を、読み込む前の値に戻す。
  // 読み込む前にremember()、読み込めたらshow()を呼ぶ
  unloadButton(el,{keys={},value='own',also=[],clear}){
   const back={...keys},names=[...Object.keys(keys),...also];
   const e=h('button',{type:'button',class:'af-unload',hidden:true,text:'外す',style:'width:100%;margin-top:4px',onclick(){if(locked())return;const c={};for(const k in keys)if(state[k]===value){c[k]=back[k];for(const j of also)if(j in back)c[j]=back[j]}clear();e.hidden=true;api.rebuildScene();if(Object.keys(c).length)api.set(c);toast('外しました')}});
   el.after(e);return {remember(){if(!Object.keys(keys).some(k=>state[k]===value))for(const k of names)back[k]=structuredClone(state[k])},show(){e.hidden=false}};
  },
  // 左の「素材・プロジェクト」に、見出し付きの場所を足す
  panel:(title,...nodes)=>suite.block('project',title,...nodes),
  get studio(){return suite.studio},get b(){return b},get shared(){return shared},get ctx(){return current?.ctx},get frame(){return suite.frame||0},get playing(){return !!suite.playing},get model(){return model},
  get selected(){return editor?regionsOf(editor.selected):[]},select(l){if(!editor.on)editor.show(true);editor.select(l)},editing:()=>!!editor?.on,keyed:()=>state,
  // 領域ごとの、作品だけの値。建物データに保存される（nullを渡した項目は消える）
  setRegionData(l,v){for(const i of [].concat(l)){const r=model.regions.find(q=>q.id===i);if(!r)continue;for(const [k,x] of Object.entries(v))if(x===null)delete r.data[k];else r.data[k]=structuredClone(x)}buildCount++;api.refresh();queueThumbs();if(!sampleId)saveSoon()},
  toPixel(e){const r=guide.getBoundingClientRect();return [(e.clientX-r.left)/r.width*b.W,(e.clientY-r.top)/r.height*b.H]},
  // 動作確認用。指定した位置（0〜1）の1コマを描く
  still(p,scale){suite.transport.stop();exportScale=scale||0;const fr=Math.round(p*(total()-1));void suite.seek(fr);return fr}};
 if(core)editor=core.createEditor({get b(){return b},get model(){return model},get pics(){return pics},busy:()=>busy,locked,toast,
  changed(){compileNow();spec.onBuilding?.(api);editor.render();if(!sampleId)saveSoon();reload()},replace(m){model=m;this.changed()},
  redetect(what,commit){const m=core.detect(raw,...nat,{source,hints}),v=view;core.moveModel(m,v.k,v.x,v.y,v.W,v.H);if(what==='floors')commit(q=>{q.floors=m.floors})},
  selected(l){spec.onSelect?.(regionsOf(l),api)},toggled(v){if(v)suite.transport.stop();suite.studio.refresh();document.body.classList.toggle('aa-open',v);$('edit-open').setAttribute('aria-pressed',String(v));if(!v)reload()},
  overlay:spec.overlay?g=>spec.overlay(g,api):null,panel:spec.regionPanel?(el,l)=>{if(el)spec.regionPanel(el,regionsOf(l),api)}:null});
 // 領域の編集中は、キー操作をすべて編集画面に渡す
 addEventListener('keydown',e=>{if(!editor?.on||e.target.closest?.('input,textarea,select,dialog'))return;e.stopImmediatePropagation();if(e.code==='Space')e.preventDefault();if(!busy)editor.key(e)},true);

 // タイプを変えると、そのタイプのおすすめ設定にする。視点・光・壁・色はタイプが指定しない限り引き継ぐ
 const own=new Set([...spec.sections.flatMap(s=>s.items).filter(i=>i.id&&!['text','data','points'].includes(i.t)).map(i=>i.id),'dur']);
 function choose(id){const prev=types[state.id].look||{},v={};for(const k of Object.keys(DEF))if(k!=='seed'&&k!=='output'&&(own.has(k)||(Object.hasOwn(prev,k)&&JSON.stringify(prev[k])===JSON.stringify(state[k]))))v[k]=DEF[k];const look={...types[id].look};if(hasMedia()){delete look.wall;delete v.wall}for(const k of spec.keep||[])delete v[k];return structuredClone({...v,...look,id})}
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 function random(){const id=pick(ids),c=choose(id);for(const i of items)if(i.rnd){if(i.t==='choice')c[i.id]=pick(i.rnd===true?Object.keys(i.items):i.rnd);else{const [a,z]=i.rnd===true?[i.min,i.max]:i.rnd;c[i.id]=+(Math.round((a+Math.random()*(z-a))/i.step)*i.step).toFixed(4)}if(i.num)c[i.id]=Number(c[i.id])}suite.edit({...c,colors:pick(THEMES)[1],seed:Math.floor(Math.random()*1e6)});toast(`「${types[id].name}」をもとに作りました`)}
 // 以前の画面の簡易キーフレーム（1本を0〜1とした位置）を、今のキーフレームに置き換える
 function importOld(v){
  const K=(Array.isArray(v.keys)?v.keys:[]).filter(k=>k&&k.p>=0&&k.p<1&&k.v&&typeof k.v==='object').sort((a,z)=>a.p-z.p);if(K.length<2)return;
  const n=total({...DEF,...types[v.id]?.look,...v}),tracks={},ease=v.keyEase==='linear'?'linear':'ease';for(const k of K)for(const [id,x] of Object.entries(k.v))if(live.has(id))(tracks[id]||(tracks[id]=[])).push({frame:Math.round(k.p*n),value:x,ease});
  for(const id in tracks){const t=tracks[id];if(t[0].frame>0)t.unshift({...t.at(-1),frame:0});t.push({...t[0],frame:n-1})}
  const d=suite.kf.serialize();suite.kf.load({...d,durationFrames:n,range:[0,n],tracks});
 }
 suite.start({state,groups,params:[...data.map(i=>P.data(i.id,{value:i.def})),...Object.keys(DEF).filter(k=>!byId[k]&&!['seed','colors','output'].includes(k)).map(k=>P.data(k))],samples:ids.map(i=>types[i].look).filter(Boolean),
  ready:()=>!!pipe&&!!b&&!busy&&!editor?.on,show,prepare,follow,derive:v=>{v.dur=lengthOf(v);return v},rates:spec.rates,wraps:true,companion:c=>spec.companion?.(c,state),
  size:()=>b?{width:b.W,height:b.H}:{width:1920,height:1080},resize(){},quality:2.5,cycle:s=>total(s),duration:300,file:s=>`${spec.slug}-${s.id}-${b.W}x${b.H}`,
  alphaBlob,looks:ids.map(id=>({id,label:types[id].name,hint:types[id].note,group:types[id].group,node:cards[id]})),looksTitle:`${spec.typeTitle||'タイプ'}（${ids.length}種類）`,look:s=>s.id,pick:id=>suite.edit(choose(id)),
  themes:THEMES.map(([label,c])=>({label,colors:c,change:{colors:c}})),random,reseed:true,reset:()=>({...structuredClone(DEF),...types[state.id].look,id:state.id,...(hasMedia()?{wall:'media'}:{})}),
  favorites:{key:FAV,max:12,base:v=>{const id=Object.hasOwn(types,v.id)?v.id:ids[0];return {...structuredClone(DEF),...types[id].look,id}},write:v=>{const o={...v};delete o.output;return o},label:(v,c)=>({text:types[c.id]?.name||'設定',colors:c.colors,note:`${lengthOf(c).toFixed(1)}秒・シード ${c.seed}`})},
  oldFile:v=>{if(v?.tool!==spec.slug)return null;setTimeout(()=>importOld(v));return v},media:()=>[...videos().map(c=>c.name),...Object.values(clips).filter(c=>c.image).map(c=>c.name)].filter(Boolean),
  projectData:()=>core?{sample:sampleId,saved:savedId,name:model?.name,size}:{},
  async loadProject(d){if(!core)return;if(['image','fhd','light'].includes(d.size))size=d.size;if(core.SAMPLES[d.sample]){if(d.sample!==sampleId)await openSample(d.sample)}else if(d.saved&&d.saved!==savedId&&!await openSaved(d.saved))toast(`建物「${d.name||''}」が、このブラウザに登録されていません。建物のファイルを開いてください`)},
  keys(e){if(e.code==='KeyE'&&core){editor.show(true);return true}return spec.key?.(e,api)},refresh:()=>spec.refresh?.(api)});
 // ---------- 開始 ----------
 ready=true;spec.setup?.(api);window.artwork=api;
 if(core){
  const want=new URLSearchParams(location.search).get('building'),cur=want&&core.SAMPLES[want]?'sample:'+want:core.store.current(),first=()=>openSample(core.SAMPLES[cur.slice(7)]&&cur.startsWith('sample:')?cur.slice(7):Object.keys(core.SAMPLES)[0],!!want);
  if(cur&&!cur.startsWith('sample:'))openSaved(cur).then(ok=>{if(!ok)first()});else void first();
 }else void openBuilding({pics:base.sampleBuilding(),sample:'sample'});
 let begun=false;const wait=setInterval(()=>{if(busy||begun||suite.failed)return;begun=true;clearInterval(wait);if(!new URLSearchParams(location.search).has('still'))void suite.transport.play();idle()},60);
 return api;
}}
