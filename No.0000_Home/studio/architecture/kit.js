// 建物を使うエンジンの制作画面の土台（使い方は README.md）。建物の読み込みと編集、再生、録画、設定のUIをまとめ、作品側は「設定の一覧」と「3Dの作り方」だけを書く。
// 座標: 画面の高さを10とする。x右・y上・z手前、壁は z=0。視点を動かしても z=0 の面は必ず元の画素の位置に写る
import {createStudio,bindRange,bindPalette,bindColor,isShortcut,normalizeHex} from '../studio.js?v=20261228-3';
import * as THREE from './vendor/three.r170.module.min.js';
import {createPipeline,makeEnvironment} from './render.js?v=20261229-1';
import {compile,detect,inkRatio,moveModel,readModel,writeModel,TYPES} from './core.js?v=20261229-1';
import {createEditor} from './editor.js?v=20261229-1';
import * as store from './store.js?v=20261229-1';
import {makeZip} from '../zip.js?v=20261228-3';
import {WALLS,paintWall,traceShapes} from './wall.js?v=20261229-1';
import {SAMPLES} from './samples.js?v=20261229-1';
export {THREE,TYPES};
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
  time:[C('timeBy','長さの決め方',{sec:'秒',bpm:'BPMと拍数'},'sec',{cols:2}),R('dur','1本の長さ',2,60,.5,10,f.sec,{when:s=>s.timeBy!=='bpm'}),R('tbpm','BPM',60,200,1,120,String,{when:s=>s.timeBy==='bpm'}),R('tbeats','1本の拍数',4,64,4,16,v=>v+' 拍',{when:s=>s.timeBy==='bpm'})],
  wall:wallOn?[C('wall','壁の絵柄',WALLS,'stone',{cols:3}),K('wallColor','壁の色','#D9CDBB'),R('winGlow','窓明かり',0,3,.05,.8,f.off(f.pct)),K('winColor','窓明かりの色','#FFC878')]:[],
  view:[R('persp','視点の距離（近いほど迫力）',.3,3,.05,.8,v=>'横幅の '+v.toFixed(2)+' 倍'),R('eyeX','視点の左右',-1,1,.02,0,f.side),R('eyeY','視点の高さ',-1,1,.02,-.3,f.tall),C('eyeMove','視点の動き',{none:'止める',lr:'左右',ud:'上下',orbit:'円を描く'},'none',{cols:4}),R('eyeAmp','視点の動く幅',0,1,.02,.35,f.pct,{when:s=>s.eyeMove!=='none'})],
  light:[R('light','光の強さ',0,2,.02,1,f.pct),R('lightX','光の左右',-1,1,.02,-.5,f.side),R('lightY','光の高さ',-1,1,.02,.6,f.tall),R('amb','影の中の明るさ',0,1,.02,.22,f.off(f.pct,'真っ黒')),R('shadow','落ちる影',0,1,.02,.9,f.off(f.pct)),R('env','映り込み',0,2,.02,.5,f.off(f.pct))],
  finish:[R('glow','にじみ（グロー）',0,2,.05,.8,f.off(f.n2)),R('expo','全体の明るさ',.3,2,.02,1,f.pct),R('sat','彩度',0,2,.02,1,f.pct),C('winCut','窓の部分（Black）',{show:'映像を出す',black:'黒く抜く',only:'窓だけ残す'},'show'),C('clip','映像を出す範囲',{in:'建物の中だけ',free:'建物の外も'},'in',{cols:2,note:'飛び出しを見せたいときだけ「建物の外も」にします。'}),C('blur','モーションブラー',{1:'なし',4:'標準',8:'なめらか'},4,{num:true,note:'書き出すときだけ掛かります。'}),C('quality','プレビューの画質',{auto:'軽め',full:'書き出しと同じ'},'auto',{cols:2}),K('bg','背景色（3Dのない部分）','#000000',{presets:[{label:'黒',value:'#000000'},{label:'グリーン',value:'#00FF00'},{label:'ブルー',value:'#0000FF'}]})]
 };
 const titles={wall:'壁の絵柄',view:'視点',light:'光と影',finish:'仕上げ'},hide=new Set(spec.hide||[]);
 const sections=[...spec.sections,...Object.keys(titles).map(k=>({title:titles[k],items:common[k].filter(i=>!hide.has(i.id))})).filter(s=>s.items.length)];
 for(const s of [{items:common.time},...sections])for(const i of s.items)if(i.id&&spec.defaults&&Object.hasOwn(spec.defaults,i.id))i.def=spec.defaults[i.id];
 const items=[...common.time,...sections.flatMap(s=>s.items)].filter(i=>i.id),byId=Object.fromEntries(items.map(i=>[i.id,i]));
 const types=spec.types,ids=Object.keys(types),outputs=spec.outputs||{normal:'通常',matte:'白黒マット'};
 const DEF={...Object.fromEntries(Object.values(common).flat().map(i=>[i.id,spec.defaults?.[i.id]??i.def])),...Object.fromEntries(items.map(i=>[i.id,i.def])),seed:42,colors:spec.colors||['#8FF6FF','#1F8BFF'],output:'normal'};
 const state={id:ids[0],...structuredClone(DEF),...types[ids[0]].look},media=spec.media||{A:'壁に貼る映像'},FAV=`${spec.slug.toLowerCase()}_favorites_v1`;
 const SIZES={image:'画像と同じ',fhd:'1920×1080',light:'軽い（横1920）'};DEF.keys=[];state.keys=[];DEF.keyEase=state.keyEase='soft';
 // ---------- 画面 ----------
 const kindGroups=[...new Set(ids.map(i=>types[i].group||''))];
 document.body.innerHTML=`<div class="af-workspace"><main class="af-left">
<header class="af-bar"><a class="af-home" href="../No.0000_Home/">← ART FACTORY</a><div class="af-title">${spec.title} <small>No.${spec.no}</small></div><div class="af-output"></div><div id="af-codec" class="af-codec">MP4 · 確認中</div></header>
<div id="af-stage" class="af-stage"><div id="af-preview" class="af-preview"><canvas id="canvas" width="1920" height="1080" aria-label="${spec.title}のプレビュー"></canvas><svg id="guide"></svg><canvas id="arch-bg" hidden></canvas><svg id="arch" hidden></svg><div id="busy" role="status" hidden></div><div id="toast" class="af-hint" role="status"></div><div id="error" class="af-overlay" hidden><h2>描画を開始できませんでした</h2><p id="error-text"></p></div></div></div><div id="arch-panel" hidden></div></main>
<aside id="af-console" class="af-console" aria-label="制作コンソール">
<section class="af-rec"><div class="af-rec-heading">RECORDING CONSOLE <span id="af-state" class="af-badge" role="status">CHECKING</span></div><div class="af-clock"><div><small>ELAPSED TIME (SEC)</small><output id="af-time" class="af-time">00.00</output></div><div class="af-spec"><span id="spec-size"></span><span>30 FPS / MP4</span></div></div><button id="af-record" class="af-record" type="button" disabled>● 録画開始 (SPACE)</button><p class="af-note">最初のコマから終わりまでを1コマずつ書き出し、自動で保存します。</p><p id="af-status" class="af-status" role="status"></p></section>
<div class="af-settings">
<section class="af-section"><h2 class="af-section-title">${spec.typeTitle||'タイプ'}（${ids.length}種類）</h2><div class="af-control"><div class="af-row"><span id="now"></span><span class="af-key">1–9・V</span></div><p id="note" class="af-note"></p><div class="ff-grid" style="--cols:2"><button id="random" type="button">おまかせ <span class="af-key">N</span></button><button id="reset" type="button">初期値に戻す <span class="af-key">R</span></button></div>
<div class="ff-seed"><label for="seed">シード（ばらつき方）</label><input id="seed" type="text" inputmode="numeric" maxlength="6" autocomplete="off"><button id="reseed" type="button">変える <span class="af-key">S</span></button></div></div><div id="kinds"></div></section>
<section class="af-section"><h2 class="af-section-title">再生・時間</h2><div class="af-control"><label for="frame">再生位置<output id="frame-value"></output></label><input id="frame" type="range" min="0" max="60" step="1" value="0"></div><div class="af-control af-buttons"><button id="restart" type="button">最初から <span class="af-key">T</span></button><button id="pause" type="button"></button></div><div class="af-control"><div class="af-row">キーフレーム <output id="key-now"></output></div><div id="key-track" class="aa-track"><i id="key-head"></i></div><div class="ff-grid" style="--cols:3"><button id="key-add" type="button">◆ 打つ <span class="af-key">K</span></button><button id="key-del" type="button">◆ 消す</button><button id="key-clear" type="button">すべて消す</button></div><div id="key-ease" class="ff-grid" style="--cols:2"></div><p class="af-note">再生位置を決めて「打つ」と、そのときのスライダーと色を覚えます。2つ以上打つと、間がなめらかに変わります。◆を選んでスライダーを動かすと、そのキーだけが変わります。</p></div><div id="sec-time"></div>${spec.timeNote?`<p class="af-note">${spec.timeNote}</p>`:''}</section>
<section class="af-section"><h2 class="af-section-title">建物</h2>
<div class="af-control"><div class="af-row">見本</div><div id="samples" class="ff-grid"></div><div id="saved-box"><div class="af-row" style="margin-top:12px">登録した建物</div><div id="saved" class="ff-favs"></div></div></div>
<div class="af-control"><div class="ff-grid" style="--cols:1;margin-top:0"><button id="pick-all" type="button">Black・Line・Nothingをまとめて読み込む</button></div><input id="files" type="file" accept="image/*,.svg" multiple hidden><div id="slots" class="ff-slots"></div><p id="found" class="af-note"></p><p class="af-note">${spec.buildingNote||'Black＝窓の位置、Line＝窓枠の線、Nothing＝書き出す形。'}Compare（写真）も一緒に読めます。ドラッグ＆ドロップでも読み込めます。素材は外部に送信されません。</p></div>
<div class="af-control"><div class="ff-grid" style="--cols:1;margin-top:0"><button id="edit-open" type="button">領域を編集する <span class="af-key">E</span></button></div><p class="af-note">窓・柱・壁・階・奥行き・左右の対を手で直せます。画像だけでは本当の奥行きは分からないので、最初の値は仮のものです。</p><div class="af-row" style="margin-top:9px">読み取り方</div><div id="sources" class="ff-grid"></div></div>
<div class="af-control"><div class="ff-seed" style="margin-top:0"><label for="b-name">名前</label><input id="b-name" type="text" maxlength="60" style="width:15em;font-family:inherit"></div><div class="ff-grid" style="--cols:3"><button id="b-save" type="button">登録する</button><button id="b-out" type="button">ファイルに保存</button><button id="b-in" type="button">ファイルを開く</button></div><input id="b-file" type="file" accept=".json,application/json" hidden><p class="af-note">読み込んだ建物は、このブラウザに自動で登録され、建物を使うほかのエンジンでもそのまま使えます。</p></div>
<div class="af-control"><div class="af-row">出力サイズ</div><div id="sizes" class="ff-grid"></div></div></section>
<div id="custom"></div>
<section class="af-section"><h2 class="af-section-title">光の色</h2><div class="af-control"><div class="af-row">配色 <span class="af-key">C</span></div><div id="themes" class="ff-grid" style="--cols:4"></div></div><div id="colors" class="af-control"></div></section>
<div id="rest"></div>
<section class="af-section"><h2 class="af-section-title">お気に入り <output id="fav-count"></output></h2><div class="af-control"><div class="ff-grid" style="--cols:1;margin-top:0"><button id="save-fav" type="button">今の設定を保存</button></div><div id="favs" class="ff-favs"></div><div class="ff-grid" style="--cols:2"><button id="s-out" type="button">設定をファイルに保存</button><button id="s-in" type="button">ファイルから読む</button></div><input id="s-file" type="file" accept=".json,application/json" hidden></div></section>
<section class="af-section"><h2 class="af-section-title">表示・書き出し</h2><div class="af-control"><div class="af-row">出力する素材 <span class="af-key">M</span></div><div id="outputs" class="ff-grid" style="--cols:${Math.min(3,Object.keys(outputs).length)}"></div><p id="output-note" class="af-note"></p></div><div class="af-control af-buttons"><button type="button" id="af-full">全画面 <span class="af-key">F</span></button><button type="button" id="af-png">PNG保存</button></div><div class="af-control"><div class="ff-grid" style="--cols:2;margin-top:0"><button id="alpha-png" type="button">透過PNG（1枚）</button><button id="alpha-zip" type="button">透過PNG連番（ZIP）</button></div><p class="af-note">連番は300枚（10秒）までです。長い素材は、黒背景のMP4をAeの「スクリーン」や「加算」で重ねるほうが軽く済みます。</p></div></section>
</div></aside></div>`;
 // ---------- 状態 ----------
 let pipe=null,failed=false,ready=false,paused=false,frame=0,dirty=true,busy=true,b=null,pics=null,raw=null,model=null,sampleId='',savedId='',size='image',source='auto',view={k:1,x:0,y:0},editor=null,keySel=-1,zipping=false,current=null,key='',thumbs=[],toastTimer=0,env=null,extra=0,exportScale=0,light=1;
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
 const studio=createStudio({canvas:$('canvas'),size:()=>b?{width:b.W,height:b.H}:{width:1920,height:1080},quality:2.5,filename:{toString:()=>`${spec.slug}-${state.id}-${state.output}-${b.W}x${b.H}`},canRecord:()=>!!pipe&&!failed&&!busy&&!!b&&!editor?.on,frameLimit:total,prepareFrame:prepare,beforeFrame(){if(!failed)draw()}});
 // ---------- 3Dの場面 ----------
 let shared=null;const walls=new Map();
 function ctx(){return current?.ctx}
 function geometryInfo(){
  const U=10/b.H,X=x=>(x-b.W/2)*U,Y=y=>(b.H/2-y)*U,rect=r=>({x0:X(r.x0),x1:X(r.x1),y0:Y(r.y1),y1:Y(r.y0),w:(r.x1-r.x0)*U,h:(r.y1-r.y0)*U,cx:X((r.x0+r.x1)/2),cy:Y((r.y0+r.y1)/2)}),wall=rect(b.wall);
  const lp=l=>l.map(q=>q.map(p=>[X(p[0]),Y(p[1])])),regions=b.regions.map(r=>{let l,s;return {id:r.id,type:r.type,name:r.name||r.id,on:true,visible:r.visible,index:r.index,depth:r.depth,profile:r.profile,floor:r.floor,pair:r.pair,neighbors:r.neighbors,data:r.data,...rect(r),area:r.n*U*U,get loops(){return l||(l=lp(r.shape))},px:{x0:r.x0,y0:r.y0,x1:r.x1,y1:r.y1,cx:r.cx,cy:r.cy,get loops(){return r.shape}}}}),byId=new Map(regions.map(r=>[r.id,r]));
  shared={U,X,Y,regions,region:id=>byId.get(id),floors:b.floors.map(q=>({y0:Y(q.y1),y1:Y(q.y0)})),axis:{x:X(b.axis.x),auto:b.axis.auto,score:b.axis.score},links:b.links,outline:lp(b.outline),w:b.W*U,h:10,wall,windows:b.windows.map(rect),units:b.units.map(rect),bays:b.bays.map(r=>({...rect(r),win:r.win})),rows:b.rowCuts.map(Y),cols:b.colCuts.map(X),panes:b.panes.map(p=>p.map(X)),S:wall.h};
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
 function wallMaps(s){
  const kind=s.wall==='photo'&&!b.photo?'stone':s.wall==='media'?(clips.A&&(clips.A.video||clips.A.image)?'media':'plain'):s.wall;if(walls.has(kind))return walls.get(kind);
  const w=paintWall(kind==='media'?'plain':kind,b);if(kind==='media'){w.maps.map.dispose();w.maps.map=clipTexture('A');fitClip(w.maps.map,'A');w.media=true}if(w.photo)w.media=true;walls.set(kind,w);return w;
 }
 function clearWalls(){for(const w of walls.values())for(const t of Object.values(w.maps))if(t!==clips.A?.tex)t.dispose();walls.clear()}
 let buildCount=0;
 function applyWall(m,s,w){m.map=w.maps.map;m.bumpMap=w.maps.bumpMap;m.emissiveMap=w.maps.emissiveMap;m.color.set(w.media?'#ffffff':s.wallColor);if(!w.media)m.color.multiplyScalar(1.18);m.emissive.set(s.winColor).multiplyScalar(s.winGlow*1.6)}
 const live=new Set(['keys','keyEase','clip','timeBy','tbpm','tbeats','output','bg','glow','expo','sat','winCut','blur','quality','persp','eyeX','eyeY','eyeMove','eyeAmp','light','lightX','lightY','amb','shadow','env','wallColor','winGlow','winColor','dur','colors',...items.filter(i=>i.live).map(i=>i.id),...(spec.live||[])]);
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
 const pending=[];
 function sceneOf(){const k=keyOf(state);if(k!==key||!current){dispose(current);current=null;current=build(state);key=k}return current}
 const step=(o,s,fr,n)=>(start,rt)=>{const p=(fr/n%1+1)%1,t={frame:fr,sec:fr/FPS,p,dur:s.dur,total:n,rt,beat:fr/FPS*s.tbpm/60};o.ctx.time.value=t.sec;applyCommon(o.ctx,s,p);o.update?.(t,s);start();if(o.draw)o.draw(rt,camera);else pipe.renderer.render(o.ctx.scene,o.camera||camera)};
 // ---------- キーフレーム（作り直しのいらない数値と色だけを、間でなめらかに変える） ----------
 const keyable=items.filter(i=>live.has(i.id)&&(i.t==='range'||i.t==='color')&&!['dur','tbpm','tbeats'].includes(i.id)),keyVals=()=>({...Object.fromEntries(keyable.map(i=>[i.id,state[i.id]])),colors:[...state.colors]});
 const mixHex=(a,z,t)=>'#'+[1,3,5].map(i=>Math.round(lerp(parseInt(a.slice(i,i+2),16),parseInt(z.slice(i,i+2),16),t)).toString(16).padStart(2,'0')).join('');
 function keyed(s,fr){
  const K=s.keys;if(!K||K.length<2)return s;const n=total(),p=(fr/n%1+1)%1;let i=K.length-1;while(i>=0&&K[i].p>p)i--;const a=K[(i+K.length)%K.length],z=K[(i+1)%K.length],span=((z.p-a.p)%1+1)%1||1;let t=(((p-a.p)%1+1)%1)/span;if(s.keyEase==='soft')t=t*t*(3-2*t);
  const o={...s};for(const q of keyable){const u=a.v[q.id],v=z.v[q.id];if(u===undefined||v===undefined)continue;o[q.id]=q.t==='range'?lerp(u,v,t):mixHex(u,v,t)}if(a.v.colors?.length&&z.v.colors?.length){const m=Math.max(a.v.colors.length,z.v.colors.length);o.colors=Array.from({length:m},(_,j)=>mixHex(a.v.colors[Math.min(j,a.v.colors.length-1)],z.v.colors[Math.min(j,z.v.colors.length-1)],t))}return o;
 }
 function keyTrack(){const T=$('key-track');T.querySelectorAll('button').forEach(e=>e.remove());state.keys.forEach((k,i)=>{const e=document.createElement('button');e.type='button';e.style.left=k.p*100+'%';e.title=(k.p*total()/FPS).toFixed(2)+' 秒';e.setAttribute('aria-pressed',String(i===keySel));e.onclick=()=>{if(!locked())pickKey(i)};T.append(e)});$('key-now').textContent=state.keys.length?`${state.keys.length}個`+(keySel>=0?`・${keySel+1}番目を編集中`:''):'なし';$('key-del').disabled=keySel<0;$('key-clear').disabled=!state.keys.length;for(const e of $('key-ease').children)e.setAttribute('aria-pressed',String(e.dataset.value===state.keyEase))}
 function pickKey(i){const k=state.keys[i];paused=true;frame=Math.round(k.p*total());keySel=-1;apply({...k.v,keys:state.keys});keySel=i;refresh()}
 function addKey(){if(!paused){paused=true;frame=Math.floor(frame)}const p=Math.floor(frame)/total(),now=keyed(state,frame),v={...Object.fromEntries(keyable.map(i=>[i.id,now[i.id]])),colors:[...now.colors]},at=state.keys.findIndex(k=>Math.abs(k.p-p)<.5/total()),K=state.keys.filter((_,i)=>i!==at);if(K.length>=24){toast('キーは24個までです');return}K.push({p,v});K.sort((a,z)=>a.p-z.p);state.keys=K;pickKey(K.findIndex(k=>k.p===p))}
 // スライダーや色を動かしたとき：キーを選んでいればそのキー、選んでいなければ全部のキーに入れる
 const keyChange=(id,v)=>{if(!ready||!state.keys.length)return;const q=structuredClone(v);if(keySel>=0)state.keys[keySel].v[id]=q;else for(const k of state.keys)k.v[id]=structuredClone(v)};
 $('key-add').onclick=()=>{if(!locked())addKey()};$('key-del').onclick=()=>{if(locked()||keySel<0)return;state.keys=state.keys.filter((_,i)=>i!==keySel);keySel=-1;refresh()};$('key-clear').onclick=()=>{if(locked())return;keySel=-1;state.keys=[];refresh()};
 for(const [v,l] of Object.entries({soft:'なめらか',linear:'一定の速さ'})){const e=document.createElement('button');e.type='button';e.dataset.value=v;e.textContent=l;e.onclick=()=>{if(!locked())set({keyEase:v})};$('key-ease').append(e)}
 const finish=s=>({glow:s.glow,expo:s.expo,sat:s.sat,winCut:{show:0,black:1,only:2}[s.winCut],matte:s.output==='matte',raw:(spec.rawOutputs||[]).includes(s.output),clip:s.clip!=='free',bg:s.bg});
 function draw(){
  if(!b||failed||editor?.on)return;
  const o=sceneOf(),n=total(),rec=recording(),m=rec?Number(state.blur):1,S=keyed(state,frame),steps=Array.from({length:m},(_,i)=>{const fr=Math.max(0,frame+(m>1?((i+.5)/m-.5)*.6:0));return step(o,m>1?keyed(state,fr):S,fr,n)});
  pipe.render(steps,{scale:rec||state.quality==='full'?1:Math.min(1,1920/b.W,exportScale||1)*(paused||exportScale?1:light),...finish(S)});dirty=false;$('key-head').style.left=frame/n*100+'%';$('frame').value=Math.floor(frame);$('frame-value').textContent=`${(frame/FPS).toFixed(2)} / ${(n/FPS).toFixed(2)} 秒`;spec.after?.(api);
 }
 function restart(){frame=0;dirty=true;if(paused){paused=false;refresh()}}
 // ---------- 建物の画像 ----------
 const SLOTS={black:['Black','窓などを塗った画像'],line:['Line','窓の細かい線'],nothing:['Nothing','外枠だけ']},slotUI={};let slotPick='',clipPick='A';
 const outputSize=p=>{const k=Math.min(1,4096/p.width,2304/p.height,Math.sqrt(3840*2160/(p.width*p.height)));return [p.width,p.height].map(v=>Math.max(64,Math.round(v*k/2)*2))};
 function setBusy(v,text='建物を読み取っています…'){busy=v;$('busy').hidden=!v;$('busy').textContent=text;studio.refresh()}
 // raw＝読み込んだままの画像、pics＝出力サイズに置いた画像、model＝領域のデータ（いまの出力サイズの画素）
 let nat=[1920,1080],hints=null,encoded=null,saveTimer=0,bName='';
 const sized=(p,W,H,x=0,y=0,CW=W,CH=H,edge=false)=>{if(!p)return null;if(p.width===CW&&p.height===CH&&!x&&!y&&W===CW)return p;const c=document.createElement('canvas');c.width=CW;c.height=CH;const g=c.getContext('2d');if(edge){g.fillStyle='#000';g.fillRect(0,0,CW,CH);g.clearRect(Math.round(x),Math.round(y),Math.round(W),Math.round(H))}g.imageSmoothingQuality='high';g.drawImage(p,x,y,W,H);c.name=p.name;return c};
 function viewOf(){const [w,h]=nat;if(size==='fhd'){const k=Math.min(1920/w,1080/h);return {k,x:(1920-w*k)/2,y:(1080-h*k)/2,W:1920,H:1080}}const k=size==='light'?Math.min(1,1920/w):1;return {k,x:0,y:0,W:Math.round(w*k/2)*2,H:Math.round(h*k/2)*2}}
 const place=()=>{const v=view;pics=Object.fromEntries(Object.entries(raw).filter(q=>q[1]).map(([k,p])=>[k,sized(p,nat[0]*v.k,nat[1]*v.k,v.x,v.y,v.W,v.H,size==='fhd')]))};
 function openBuilding(o){
  clearTimeout(saveTimer);raw=Object.fromEntries(['black','line','nothing','photo'].filter(k=>o.pics[k]).map(k=>[k,o.pics[k]]));encoded=null;const main=raw.nothing||raw.black||raw.line;nat=main?outputSize(main):[o.model.width,o.model.height];
  for(const k in raw){const n=raw[k].name;raw[k]=sized(raw[k],nat[0],nat[1]);raw[k].name=n}
  hints=o.hints||null;sampleId=o.sample||'';savedId=o.id||'';bName=o.name||'';if(o.source)source=o.source;view={k:1,x:0,y:0,W:nat[0],H:nat[1]};
  model=o.model?(o.model.width===nat[0]&&o.model.height===nat[1]?o.model:moveModel(o.model,nat[0]/o.model.width,0,0,...nat)):null;if(!o.quiet&&(sampleId||savedId))store.setCurrent(sampleId?'sample:'+sampleId:savedId);editor?.reset();rebuild();
 }
 function rebuild(keep=false){setBusy(true);setTimeout(()=>{try{
  if(!model){model=detect(raw,...nat,{source,name:bName,hints});view={k:1,x:0,y:0,W:nat[0],H:nat[1]}}
  const v=viewOf(),k=v.k/view.k;if(v.W!==view.W||v.H!==view.H||k!==1||v.x!==view.x)moveModel(model,k,v.x-view.x*k,v.y-view.y*k,v.W,v.H);view=v;place();compileNow();
  const {W,H}=b;$('af-preview').style.setProperty('--ratio',W/H);document.querySelector('.af-output').textContent=`OUTPUT: ${W}×${H}px / ${FPS} FPS`;$('spec-size').textContent=`${W} × ${H}`;$('guide').setAttribute('viewBox',`0 0 ${W} ${H}`);
  for(const [k,s] of Object.entries(slotUI)){const p=pics[k],g=s.canvas.getContext('2d');s.canvas.width=180;s.canvas.height=Math.round(180*H/W);if(p)g.drawImage(p,0,0,s.canvas.width,s.canvas.height);s.label.textContent=p?(p.name||SAMPLES_NAME):'未読み込み'}
  if(!keep)frame=0;if(document.activeElement!==$('b-name'))$('b-name').value=model.name||'';spec.onBuilding?.(api);if(!sampleId)saveSoon();void renderSaved()}catch(e){fail(e)}setBusy(false);studio.resize();refresh();editor?.refreshBg()},30)}
 // モデルが変わったら、建物を求め直して場面を作り直す
 function compileNow(){
  b=compile(model,pics);b.photo=pics.photo||null;dispose(current);current=null;key='';buildCount++;geometryInfo();clearWalls();pipe?.setBuilding(b);for(const id of Object.keys(clips))if(clips[id].tex)fitClip(clips[id].tex,id);
  const n=t=>b.regions.filter(r=>r.src&&r.type===t).length;$('found').textContent='読み取り結果：'+Object.entries(TYPES).filter(([t])=>n(t)).map(([t,l])=>`${l} ${n(t)}`).join('・')+`・${b.floors.length}階`+(b.windows.length?'':'（窓が見つかりません。読み取り方を変えるか、領域を足してください）');queueThumbs();dirty=true;
 }
 const editorHost={get b(){return b},get model(){return model},get pics(){return pics},busy:()=>busy,locked:()=>locked(),toast,
  changed(){compileNow();spec.onBuilding?.(api);editor.render();if(!sampleId)saveSoon()},replace(m){model=m;this.changed()},
  redetect(what,commit){const m=detect(raw,...nat,{source,hints}),v=view;moveModel(m,v.k,v.x,v.y,v.W,v.H);if(what==='floors')commit(q=>{q.floors=m.floors})},
  selected(l){spec.onSelect?.(regionsOf(l),api)},toggled(v){dirty=true;studio.refresh();document.body.classList.toggle('aa-open',v);$('edit-open').setAttribute('aria-pressed',String(v));if(!v)refresh()},
  overlay:spec.overlay?g=>spec.overlay(g,api):null,panel:spec.regionPanel?(el,l)=>{if(el)spec.regionPanel(el,regionsOf(l),api)}:null};
 const regionsOf=l=>l.map(r=>shared.region(r.id)).filter(Boolean);
 // 保存する形は、いつも元の画像の大きさにそろえる
 function buildingData(withPics=true){
  if(withPics&&!encoded){encoded={};for(const [k,p] of Object.entries(raw))encoded[k]=k==='photo'?p.toDataURL('image/jpeg',.86):p.toDataURL('image/png')}
  const v=view,m=moveModel(structuredClone(model),1/v.k,-v.x/v.k,-v.y/v.k,...nat),lp=l=>l.map(q=>q.map(p=>[(p[0]-v.x)/v.k,(p[1]-v.y)/v.k]));return writeModel(m,{outline:lp(b.outline)},withPics?encoded:null);
 }
 const thumbOf=()=>{const c=document.createElement('canvas');c.width=160;c.height=Math.max(24,Math.round(160*nat[1]/nat[0]));const g=c.getContext('2d');g.fillStyle='#8a8d96';g.fillRect(0,0,160,c.height);const p=raw.photo||raw.black||raw.nothing||raw.line;if(p)g.drawImage(p,0,0,160,c.height);return c.toDataURL('image/jpeg',.7)};
 async function saveNow(){if(!b||!model)return;if(!model.name)model.name=bName||`建物 ${new Date().toLocaleDateString('ja-JP')}`;if(!savedId)savedId='b'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);sampleId='';
  try{await store.put({id:savedId,name:model.name,thumb:thumbOf(),data:buildingData()});store.setCurrent(savedId);if(document.activeElement!==$('b-name'))$('b-name').value=model.name;await renderSaved();return true}catch(e){console.warn(e);toast('このブラウザには登録できませんでした。「ファイルに保存」を使ってください');return false}}
 const saveSoon=()=>{clearTimeout(saveTimer);saveTimer=setTimeout(()=>{if(studio.active()||busy)saveSoon();else void saveNow()},900)};
 async function readBuilding(v){const m=readModel(v),p={};for(const k of ['black','line','nothing','photo']){const u=v.pictures?.[k];if(typeof u==='string'&&/^data:image\/(png|jpeg);base64,/.test(u)){const i=new Image;i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);c.name=k==='photo'?'Compare':SLOTS[k][0];p[k]=c}}return {model:m,pics:p,name:m.name}}
 async function openSaved(id){setBusy(true);try{const it=await store.get(id);if(!it)throw Error('この建物は見つかりませんでした');openBuilding({...await readBuilding(it.data),id})}catch(e){setBusy(false);toast(e.message);return false}return true}
 function openSample(id,quiet=false){const p=SAMPLES[id][1]();openBuilding({pics:p,hints:p.parts.map(q=>({type:q.type,loops:q.loops,more:q.more})),sample:id,name:SAMPLES[id][0],source:'auto',quiet})}
 async function openFile(file){if(locked())return;try{openBuilding(await readBuilding(JSON.parse(await file.text())));toast('建物データを開きました')}catch(e){toast(e instanceof SyntaxError?'建物データのファイルではないようです':e.message)}}
 async function renderSaved(){let l=[];try{l=await store.list()}catch{}for(const e of $('samples').children)e.setAttribute('aria-pressed',String(e.dataset.value===sampleId));for(const e of $('sources').children)e.setAttribute('aria-pressed',String(e.dataset.value===source));for(const e of $('sizes').children)e.setAttribute('aria-pressed',String(e.dataset.value===size));
  $('saved-box').hidden=!l.length;$('saved').replaceChildren();for(const it of l){const row=document.createElement('div'),a=document.createElement('button'),d=document.createElement('button'),i=document.createElement('img');row.className='ff-fav';a.type=d.type='button';i.src=it.thumb;i.alt='';a.className='aa-saved';a.append(i,it.name);a.setAttribute('aria-pressed',String(it.id===savedId));a.onclick=()=>{if(!locked())void openSaved(it.id)};d.textContent='×';d.title=d.ariaLabel=`${it.name}の登録を消す`;d.onclick=async()=>{if(!d.dataset.sure){d.dataset.sure=1;d.textContent='消す？';setTimeout(()=>{delete d.dataset.sure;d.textContent='×'},3000);return}await store.remove(it.id);if(savedId===it.id){savedId='';clearTimeout(saveTimer)}void renderSaved()};row.append(a,d);$('saved').append(row)}}
 const buttons=(root,items,fn)=>{for(const [v,l] of Object.entries(items)){const e=document.createElement('button');e.type='button';e.dataset.value=v;e.textContent=l;e.onclick=()=>{if(!locked()&&!busy)fn(v)};$(root).append(e)}};
 async function readImage(file){
  let src;try{src=await createImageBitmap(file)}catch{src=await new Promise((res,rej)=>{const i=new Image,u=URL.createObjectURL(file);i.onload=()=>res(i);i.onerror=()=>rej(Error());i.src=u})}
  let w=src.width,h=src.height;if(file.type.includes('svg')&&w<1920){h=Math.round(h*1920/w);w=1920}const k=Math.min(1,8192/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(src,0,0,c.width,c.height);src.close?.();c.name=file.name;return c;
 }
 async function loadPictures(files,slot){
  if(locked())return;files=[...files].filter(x=>x.type.startsWith('image/'));if(!files.length){toast('画像ファイルを選んでください');return}
  const next=sampleId||!raw?{}:{black:raw.black,line:raw.line,nothing:raw.nothing,photo:raw.photo},left=[];let photo=null;
  try{for(const x of files){const n=x.name.toLowerCase(),k=files.length===1&&slot?slot:Object.keys(SLOTS).find(s=>n.includes(s));if(!k&&n.includes('compare')){photo=x;continue}const p=await readImage(x);if(k)next[k]=p;else left.push(p)}}catch{toast('読み込めない画像がありました');return}
  if(left.length){const free=['nothing','line','black'].filter(k=>!files.some(x=>x.name.toLowerCase().includes(k)));if(left.length>free.length||(left.length<free.length&&files.length<3)){toast('どの画像か分かりませんでした。下の枠を押して1枚ずつ選んでください');return}left.sort((p,q)=>inkRatio(p)-inkRatio(q)).forEach((p,i)=>{next[free[i]]=p})}
  if(photo){next.photo=await readImage(photo);if(wallOn){state.wall='photo';toast('Compareの写真を、壁の絵柄に使いました')}}
  for(const k in next)if(!next[k])delete next[k];if(locked()||!(next.black||next.line||next.nothing)){if(photo&&raw){raw.photo=sized(next.photo,...nat);encoded=null;place();b.photo=pics.photo;clearWalls();key='';queueThumbs();if(!sampleId)saveSoon();refresh()}return}const r=Object.values(next).map(p=>p.width/p.height);if(Math.max(...r)/Math.min(...r)>1.01)toast('縦横比の違う画像があります。同じ大きさで書き出した3枚を使ってください');openBuilding({pics:next,name:(files.find(x=>/black|nothing|line/i.test(x.name))?.name||'').replace(/\.\w+$/,'').replace(/[_\-\s]*(black|nothing|line)[_\-\s]*/i,'').slice(0,60)});
 }
 const saveFile=(blob,name)=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)};
 const locked=()=>{if(studio.active()||zipping){toast('書き出しが終わってから操作してください');return true}return false};
 for(const [k,[name,title]] of Object.entries(SLOTS)){const e=document.createElement('button'),c=document.createElement('canvas'),l=document.createElement('small');e.type='button';e.title=title;e.append(c,name,l);e.onclick=()=>{slotPick=k;$('files').multiple=false;$('files').click()};$('slots').append(e);slotUI[k]={canvas:c,label:l}}
 $('pick-all').onclick=()=>{slotPick='';$('files').multiple=true;$('files').click()};$('files').onchange=async e=>{const x=[...e.target.files];e.target.value='';if(x.length)await loadPictures(x,slotPick)};
 buttons('samples',Object.fromEntries(Object.entries(SAMPLES).map(([k,v])=>[k,v[0]])),openSample);buttons('sizes',SIZES,v=>{size=v;editor.reset();rebuild(true)});
 buttons('sources',{auto:'自動',black:'黒い部分',enclosed:'線で囲まれた所'},v=>{source=v;model=null;editor.reset();rebuild(true);toast('読み取り方を変えて、領域を作り直しました')});
 $('edit-open').onclick=()=>editor.show(!editor.on);$('b-name').onchange=e=>{if(model){model.name=bName=e.target.value.trim();if(!sampleId)saveSoon()}};$('b-save').onclick=async()=>{if(!locked()&&!busy&&await saveNow())toast('この建物を登録しました')};
 $('b-out').onclick=()=>{if(locked()||busy)return;const n=(model.name||'building').replace(/[\\/:*?"<>|]/g,'_');saveFile(new Blob([JSON.stringify(buildingData())],{type:'application/json'}),`${n}.building.json`)};$('b-in').onclick=()=>{if(!locked())$('b-file').click()};$('b-file').onchange=e=>{const x=e.target.files[0];e.target.value='';if(x)void openFile(x)};
 addEventListener('dragover',e=>e.preventDefault());
 addEventListener('drop',e=>{e.preventDefault();const x=[...(e.dataTransfer?.files||[])];if(spec.drop?.(x,api))return;const j=x.find(q=>/\.json$/i.test(q.name));if(j){void openFile(j);return}const v=x.filter(q=>q.type.startsWith('video/')),p=x.filter(q=>q.type.startsWith('image/'));if(p.length)void loadPictures(p,'');if(v[0]&&clips.A)void loadClip('A',v[0])});
 // ---------- 設定の部品 ----------
 const changed=()=>{if(ready)refresh()},ui=[],colorUI={};
 function control(i,root){
  const d=document.createElement('div');d.className='af-control';
  if(i.t==='note'){d.className='';d.innerHTML='<p class="af-note"></p>';d.firstChild.textContent=i.text;root.append(d)}
  if(i.t==='range'){d.innerHTML=`<label for="${i.id}">${i.label}<output id="${i.id}-value"></output></label><input id="${i.id}" type="range" min="${i.min}" max="${i.max}" step="${i.step}" value="${state[i.id]}">${i.note?`<p class="af-note">${i.note}</p>`:''}`;root.append(d);bindRange(i.id,v=>{if(ready&&studio.active()){$(i.id).value=state[i.id];return}state[i.id]=v;keyChange(i.id,v);changed()},i.fmt)}
  if(i.t==='choice'){d.innerHTML=`<div class="af-row">${i.label}</div><div id="c-${i.id}" class="ff-grid" style="--cols:${i.cols||3}"></div>${i.note?`<p class="af-note">${i.note}</p>`:''}`;root.append(d);for(const [v,l] of Object.entries(i.items)){const e=document.createElement('button');e.type='button';e.dataset.value=v;e.textContent=l;e.onclick=()=>{if(!locked())set({[i.id]:i.num?Number(v):v})};d.children[1].append(e)}}
  if(i.t==='color'){d.id='k-'+i.id;root.append(d);colorUI[i.id]=bindColor('k-'+i.id,{value:state[i.id],label:i.label,presets:i.presets||[],onChange:v=>{state[i.id]=v;keyChange(i.id,v);changed()}})}
  ui.push([i,d]);
 }
 function section(title,list,root){const s=document.createElement('section');s.className='af-section';const h=document.createElement('h2');h.className='af-section-title';h.textContent=title;s.append(h);root.append(s);for(const i of list)control(i,s);return s}
 for(const i of common.time)control(i,$('sec-time'));for(const s of spec.sections)s.el=section(s.title,s.items,$('custom'));for(const s of sections.slice(spec.sections.length))s.el=section(s.title,s.items,$('rest'));
 {const s=sections.find(x=>x.title===titles.wall)?.el||section('素材',[],$('rest')),d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-clips"></div><input type="file" accept="video/*,image/*" hidden><p class="af-note">H.264のMP4か、PNG・JPEGが使えます。Compareの写真も壁に貼れます。</p>';if(Object.keys(clips).length)s.append(d);const inp=d.children[1];inp.onchange=e=>{const x=e.target.files[0];e.target.value='';void loadClip(clipPick,x)};
 for(const id of Object.keys(clips)){const e=document.createElement('button'),c=document.createElement('canvas'),l=document.createElement('small');e.type='button';e.append(c,media[id],l);e.onclick=()=>{clipPick=id;inp.click()};e.addEventListener('drop',ev=>{ev.preventDefault();ev.stopPropagation();void loadClip(id,ev.dataTransfer?.files[0])});d.firstChild.append(e);Object.assign(clips[id],{canvas:c,label:l});clipThumb(id)}}
 for(const [v,l] of Object.entries(outputs)){const e=document.createElement('button');e.type='button';e.dataset.value=v;e.textContent=l;e.onclick=()=>{if(!locked())set({output:v})};$('outputs').append(e)}
 const palette=bindPalette('colors',{colors:state.colors,label:spec.colorLabel||'光の色',max:8,onChange:v=>{state.colors=v;keyChange('colors',v);changed()}});
 THEMES.forEach(([name,c],i)=>{const e=document.createElement('button'),s=document.createElement('span');e.type='button';e.dataset.value=i;e.title=e.ariaLabel=name;s.className='ff-swatch';s.style.background=c.length>1?`linear-gradient(135deg,${c})`:c[0];e.append(s);e.onclick=()=>{if(locked())return;keyChange('colors',c);apply({colors:c})};$('themes').append(e)});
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
  $('output-note').textContent=spec.outputNotes?.[state.output]?spec.outputNotes[state.output]:state.output==='matte'?'3Dがある部分が白、ない部分が黒です。After Effectsのルミナンスマットに使えます。':spec.outputNote||'建物の形に切り抜いた完成映像です。';
  if(document.activeElement!==$('seed'))$('seed').value=state.seed;$('now').textContent=t.name;$('note').textContent=t.note;if(state.timeBy==='bpm')state.dur=state.tbeats*60/state.tbpm;if(keySel>=state.keys.length)keySel=-1;$('frame').max=total()-1;if(frame>=total())frame=0;keyTrack();$('pause').innerHTML=`${paused?'再生':'一時停止'} <span class="af-key">P</span>`;dirty=true;spec.refresh?.(api);
 }
 function apply(c){ready=false;Object.assign(state,structuredClone(c));palette.set(state.colors);for(const [k,u] of Object.entries(colorUI))u.set([state[k]]);ready=true;refresh()}
 const set=c=>{Object.assign(state,c);refresh()};
 // タイプを変えると、そのタイプのおすすめ設定にする。視点・光・壁・色はタイプが指定しない限り引き継ぐ
 const own=new Set([...spec.sections.flatMap(s=>s.items).map(i=>i.id).filter(Boolean),'dur']);
 function choose(id){const prev=types[state.id].look||{},base={};for(const k of Object.keys(DEF))if(k!=='seed'&&k!=='output'&&(own.has(k)||(Object.hasOwn(prev,k)&&JSON.stringify(prev[k])===JSON.stringify(state[k]))))base[k]=DEF[k];const look={...types[id].look};if(clips.A&&(clips.A.image||clips.A.video)){delete look.wall;delete base.wall}for(const k of spec.keep||[])delete base[k];keySel=-1;apply({...base,...look,id,keys:[]});restart()}
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 function random(){const id=pick(ids),c={};choose(id);for(const i of items)if(i.rnd){if(i.t==='choice')c[i.id]=pick(i.rnd===true?Object.keys(i.items):i.rnd);else{const [a,z]=i.rnd;c[i.id]=+(Math.round((a+Math.random()*(z-a))/i.step)*i.step).toFixed(4)}if(i.num)c[i.id]=Number(c[i.id])}apply({...c,colors:pick(THEMES)[1],seed:Math.floor(Math.random()*1e6)});toast(`「${types[id].name}」をもとに作りました`)}
 function reset(){keySel=-1;apply({...DEF,...types[state.id].look,...(clips.A?.image||clips.A?.video?{wall:'media'}:{})});restart();toast('設定を初期値に戻しました（画像・映像・タイプはそのまま）')}
 const newSeed=()=>{set({seed:Math.floor(Math.random()*1e6)})},togglePause=()=>{paused=!paused;if(!paused)keySel=-1;refresh()};
 for(const [id,fn] of [['random',random],['reset',reset],['restart',restart],['pause',togglePause],['reseed',newSeed]])$(id).onclick=()=>{if(!locked())fn()};
 $('seed').addEventListener('change',e=>{const v=parseInt(e.target.value.normalize('NFKC').replace(/\D/g,''),10);if(locked()||!Number.isFinite(v)){e.target.value=state.seed;return}set({seed:v});e.target.value=v});$('seed').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
 $('frame').addEventListener('input',e=>{if(studio.active()||zipping)return;paused=true;frame=Number(e.target.value);keySel=state.keys.findIndex(k=>Math.round(k.p*total())===frame);if(keySel>=0)pickKey(keySel);else refresh()});
 addEventListener('keydown',e=>{
  if(editor?.on){if(!busy)editor.key(e);return}if(!isShortcut(e)||studio.active()||zipping||busy)return;const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if(n){if(ids[n[1]-1])choose(ids[n[1]-1])}else if(e.code==='KeyV')choose(ids[(ids.indexOf(state.id)+(e.shiftKey?-1:1)+ids.length)%ids.length]);else if(e.code==='KeyC'){const c=THEMES[(themeOf()+1)%THEMES.length][1];keyChange('colors',c);apply({colors:c})}else if(e.code==='KeyM'){const o=Object.keys(outputs);set({output:o[(o.indexOf(state.output)+1)%o.length]})}
  else if(e.code==='KeyS')newSeed();else if(e.code==='KeyN')random();else if(e.code==='KeyR')reset();else if(e.code==='KeyT')restart();else if(e.code==='KeyP')togglePause();else if(e.code==='KeyE')editor.show(true);else if(e.code==='KeyK')addKey();else spec.key?.(e,api);
 });
 // ---------- お気に入り（設定だけをブラウザ内に保存） ----------
 const loadFavs=()=>{try{const v=JSON.parse(localStorage.getItem(FAV));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}},saveFavs=l=>{try{localStorage.setItem(FAV,JSON.stringify(l));return true}catch{toast('このブラウザには保存できませんでした');return false}};
 function clean(v){const id=Object.hasOwn(types,v.id)?v.id:ids[0],o={...structuredClone(DEF),...types[id].look,id};for(const i of Object.values(byId)){const x=v[i.id];if(i.t==='range'&&Number.isFinite(x))o[i.id]=clamp(x,i.min,i.max);if(i.t==='choice'&&Object.hasOwn(i.items,x))o[i.id]=i.num?Number(x):x;if(i.t==='color'&&normalizeHex(x))o[i.id]=normalizeHex(x)}if(Array.isArray(v.colors)&&v.colors.length&&v.colors.length<=8&&v.colors.every(normalizeHex))o.colors=v.colors.map(normalizeHex);if(Number.isFinite(v.seed))o.seed=v.seed;if(v.keyEase==='linear')o.keyEase='linear';o.keys=(Array.isArray(v.keys)?v.keys:[]).filter(k=>k&&k.p>=0&&k.p<1&&k.v&&typeof k.v==='object').slice(0,24).map(k=>{const q={};for(const i of keyable){const x=k.v[i.id];if(i.t==='range'&&Number.isFinite(x))q[i.id]=clamp(x,i.min,i.max);if(i.t==='color'&&normalizeHex(x))q[i.id]=normalizeHex(x)}if(Array.isArray(k.v.colors)&&k.v.colors.length&&k.v.colors.length<=8&&k.v.colors.every(normalizeHex))q.colors=k.v.colors.map(normalizeHex);return {p:k.p,v:q}}).sort((a,z)=>a.p-z.p);return o}
 function renderFavs(){const l=loadFavs();$('fav-count').textContent=`${l.length} / ${FAV_MAX}`;$('favs').replaceChildren();l.forEach((raw,i)=>{const it=clean(raw),row=document.createElement('div'),a=document.createElement('button'),d=document.createElement('button'),s=document.createElement('small');row.className='ff-fav';a.type=d.type='button';a.textContent=types[it.id].name;s.textContent=`${it.dur.toFixed(1)}秒・シード ${it.seed}`;a.append(s);a.onclick=()=>{if(locked())return;spec.loadFav?.(raw);apply(clean(raw));restart();toast('お気に入りを復元しました')};d.textContent='×';d.setAttribute('aria-label',`${i+1}番目のお気に入りを削除`);d.onclick=()=>{const q=loadFavs();q.splice(i,1);saveFavs(q);renderFavs()};row.append(a,d);$('favs').append(row)})}
 $('save-fav').onclick=()=>{const l=loadFavs();if(l.length>=FAV_MAX){toast(`お気に入りは${FAV_MAX}件までです`);return}const v=structuredClone(state);spec.saveFav?.(v);l.push(v);if(saveFavs(l)){renderFavs();toast('お気に入りに保存しました')}};renderFavs();
 $('s-out').onclick=()=>{const v=structuredClone(state);spec.saveFav?.(v);saveFile(new Blob([JSON.stringify({tool:spec.slug,...v},null,1)],{type:'application/json'}),`${spec.slug}-設定-${Date.now()}.json`)};$('s-in').onclick=()=>{if(!locked())$('s-file').click()};
 $('s-file').onchange=async e=>{const x=e.target.files[0];e.target.value='';if(!x)return;try{const v=JSON.parse(await x.text());if(v.tool!==spec.slug)throw 0;spec.loadFav?.(v);keySel=-1;apply(clean(v));restart();toast('設定を読み込みました')}catch{toast('この作品の設定ファイルではないようです')}};
 // ---------- 透過PNG ----------
 const alphaPng=()=>{const S=keyed(state,frame),im=pipe.render([step(sceneOf(),S,Math.floor(frame),total())],{...finish(S),matte:false,alpha:true}),c=document.createElement('canvas');c.width=b.W;c.height=b.H;c.getContext('2d').putImageData(im,0,0);return new Promise((r,j)=>c.toBlob(v=>v?r(v):j(Error('PNGを生成できませんでした')),'image/png'))};
 $('alpha-png').onclick=async()=>{if(locked()||busy||editor.on)return;try{saveFile(await alphaPng(),`${spec.slug}-${state.id}-alpha.png`)}catch(e){toast(e.message)}dirty=true};
 $('alpha-zip').onclick=async()=>{if(locked()||busy||editor.on)return;const n=total();if(n>300){toast(`いまの長さは${n}枚です。10秒（300枚）以下にしてください`);return}zipping=true;const files=[],e=$('alpha-zip'),was=e.textContent;try{for(let i=0;i<n;i++){await prepare(i);files.push([`${spec.slug}_${String(i).padStart(4,'0')}.png`,await alphaPng()]);e.textContent=`${i+1} / ${n}`;await new Promise(r=>setTimeout(r))}saveFile(await makeZip(files),`${spec.slug}-${state.id}-alpha.zip`)}catch(x){toast('書き出せませんでした：'+(x.message||x))}zipping=false;e.textContent=was;frame=0;dirty=true};
 // ---------- 作品側に渡す操作 ----------
 const api={state,set,apply,refresh,toast,locked,choose,restart,$,studio,get b(){return b},get shared(){return shared},get ctx(){return current?.ctx},get frame(){return frame},get camera(){return camera},section,setBusy,readImage,openFile,get model(){return model},get selected(){return editor?regionsOf(editor.selected):[]},select(ids){if(!editor.on)editor.show(true);editor.select(ids)},editing:()=>!!editor?.on,
  // 領域ごとの、作品だけの値。建物データに保存される（nullを渡した項目は消える）
  setRegionData(ids,data){for(const i of [].concat(ids)){const r=model.regions.find(q=>q.id===i);if(!r)continue;for(const [k,v] of Object.entries(data))if(v===null)delete r.data[k];else r.data[k]=structuredClone(v)}buildCount++;dirty=true;queueThumbs();if(!sampleId)saveSoon()},
  keyed:()=>keyed(state,frame),saveFile,rebuildScene(){extra++;dirty=true},queueThumbs,guide:$('guide'),toPixel(e){const r=$('guide').getBoundingClientRect();return [(e.clientX-r.left)/r.width*b.W,(e.clientY-r.top)/r.height*b.H]},
  // 動作確認用。止めて、指定した位置（0〜1）の1コマを描く
  still(p,scale){paused=true;frame=Math.round(p*(total()-1));exportScale=scale||0;draw();return frame}};
 spec.setup?.(api);window.artwork=api;
 // 再生が追いつかないときは、プレビューだけを段階的に粗くする（録画と一時停止中の絵は変わらない）
 let last=performance.now(),gap=16;
 function loop(now){
  requestAnimationFrame(loop);const took=now-last,dt=Math.min(.1,took/1000);last=now;if(!paused&&(!thumbs.length||took>400)&&!document.hidden&&took<20000){gap+=(Math.min(took,400)-gap)*.2;if(gap>60&&light>.3){light=Math.max(.3,light*.75);gap=30}}if(failed||busy||!b||studio.active()||zipping||editor.on||api.hold)return;
  try{if(thumbs.length&&current&&!dirty){drawThumb();if(!paused)frame=(frame+dt*FPS)%total();draw();return}
   if(!paused){frame=(frame+dt*FPS)%total();dirty=true}follow();if(dirty||Object.values(clips).some(c=>c.video&&!paused))draw()}catch(e){fail(e)}
 }
 editor=createEditor(editorHost);ready=true;const want=new URLSearchParams(location.search).get('building'),cur=want&&SAMPLES[want]?'sample:'+want:store.current(),first=()=>openSample(SAMPLES[cur.slice(7)]&&cur.startsWith('sample:')?cur.slice(7):Object.keys(SAMPLES)[0],!!want);
 if(cur&&!cur.startsWith('sample:'))openSaved(cur).then(ok=>{if(!ok)first()});else first();requestAnimationFrame(loop);return api;
}
