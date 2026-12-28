// 制作画面の組み立て。設定の一覧（cfg）から共通制作UIの部品を並べ、録画・書き出し・建物マスク・お気に入りをつなぐ
import {createStudio,bindPalette,bindColor,isShortcut,normalizeHex} from '../No.0000_Home/studio/studio.js?v=20261228-3';
import {createGL,createPost,distanceField,camera,lin,srgb} from './gl.js?v=20261229-2';
import {makeZip} from './zip.js?v=20261229-2';
import {analyze,createPlayer} from './audio.js?v=20261229-2';

export const FPS=30;
const FAV_MAX=12;
const $=id=>document.getElementById(id);
const SIZES={hd:[1920,1080,'1920×1080'],wide:[3840,1080,'3840×1080'],uhd:[3840,2160,'3840×2160'],square:[1920,1920,'1920×1920'],tall:[1080,1920,'1080×1920']};
const f2=v=>v.toFixed(2),pct=v=>Math.round(v*100)+'%',sec=v=>v+' 秒';
export const fmt={f1:v=>v.toFixed(1),f2,f3:v=>v.toFixed(3),pct,sec,deg:v=>v+'°',int:String,x:v=>v.toFixed(2)+'x',n:u=>v=>v.toLocaleString()+u,or0:(f,z='なし')=>v=>v?f(v):z};
const CSS=`
.k-grid{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:6px;margin-top:9px}
.k-grid button{padding:8px 4px;font-size:12px}
.k-grid .k-look{display:flex;align-items:center;gap:8px;padding:8px 9px;text-align:left;font-size:11px;line-height:1.35}
.k-swatch{width:18px;height:18px;flex:none;border-radius:50%;border:1px solid #fff5;display:inline-block;vertical-align:middle}
button[aria-pressed="true"]{border-color:var(--af-accent);background:#501b20;color:#ffd9da}
.k-seed{display:flex;gap:6px;margin-top:9px}.k-seed input,.k-text{flex:1;min-width:0;width:100%;padding:7px 9px;border:1px solid #39393d;border-radius:7px;background:#19191b;color:var(--af-text);font:700 13px var(--af-mono)}
.k-text{margin-top:9px;font-family:inherit}
.k-seed button,.af-row button{padding:7px 10px;font-size:12px;white-space:nowrap}
.k-favs{display:grid;gap:5px;margin-top:9px;max-height:220px;overflow:auto}.k-fav{display:flex;gap:5px}
.k-fav button:first-child{flex:1;min-width:0;display:flex;align-items:center;gap:8px;text-align:left;padding:6px 9px;font-size:12px}.k-fav button:last-child{padding:6px 10px;color:var(--af-muted)}
.k-point{display:grid;grid-template-columns:22px 1fr 1fr auto;align-items:center;gap:6px;margin-top:6px;font:700 12px var(--af-mono)}
.k-point input{width:100%;padding:6px;border:1px solid #39393d;border-radius:7px;background:#19191b;color:var(--af-text);font:700 13px var(--af-mono);text-align:right}.k-point button{padding:5px 9px}
.k-handle{position:absolute;width:24px;height:24px;padding:0;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #fff;background:#0006;color:#fff;font:700 11px/1 var(--af-mono);cursor:grab;touch-action:none;box-shadow:0 0 4px #000;z-index:2}
.k-handle.sel,.k-handle:hover:not(:disabled){background:var(--af-accent);border-color:#fff}
details.af-section>summary{cursor:pointer;list-style-position:outside}details.af-section>summary::-webkit-details-marker{display:none}details.af-section>summary:after{content:"＋";margin-left:auto}details.af-section[open]>summary:after{content:"−"}
#toast{background:#000a;width:max-content;max-width:90%;margin:auto;padding:4px 12px;border-radius:20px;z-index:3}
#guide{position:absolute;inset:0;pointer-events:none}#guide i{position:absolute;inset:5%;border:1px dashed #fffa;outline:1px solid #0004}#guide i+i{inset:10%;border-color:#fff7}
#warning{color:#f0c36a;margin:9px 0}
.af-preview.k-fit{aspect-ratio:var(--ratio)!important;width:min(100%,calc((100dvh - 110px)*var(--ratio)))!important;height:auto!important;max-height:none!important}
.af-preview.k-fit canvas{width:100%;height:100%;display:block;touch-action:none}
:fullscreen .af-preview.k-fit{width:min(100vw,calc(100vh*var(--ratio)))!important}
@media(max-width:760px){.af-preview.k-fit{width:100%!important}.af-preview.k-fit canvas{touch-action:pan-y}}
`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---- 建物の絵（この作品集のために描いた見本） ----
function sampleBuilding(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),s=h/1080,m=90*s;
 g.fillRect(0,0,w,h);g.clearRect(m,m,w-2*m,h-m*1.5);
 const n=Math.max(2,Math.round(w/h*2.6)|1),step=(w-2*m)/n;
 for(let y=0;y<3;y++)for(let x=0;x<n;x++){
  const mid=x===(n-1)/2,cx=m+step*(x+.5),ww=step*.5;
  if(y===2&&mid){g.beginPath();g.moveTo(cx-ww/2,h-m*.5);g.lineTo(cx-ww/2,760*s+ww/2);g.arc(cx,760*s+ww/2,ww/2,Math.PI,0);g.lineTo(cx+ww/2,h-m*.5);g.fill()}
  else g.fillRect(cx-ww/2,(190+y*285)*s,ww,165*s);
 }
 return c;
}

export function createTool(cfg){
 document.head.append(Object.assign(document.createElement('style'),{textContent:CSS}));
 const stateful=!!cfg.stateful,KEY=cfg.file.toLowerCase()+'_favorites_v1';
 const DEFAULTS={look:Object.keys(cfg.looks)[0],background:'#000000',frameSize:'hd',sec:cfg.sec||10,endless:false,seed:7,clip:'none',photoK:0,glow:.4,glowSize:1,exposure:1,sat:1,contrast:1,sync:'none',syncAmt:.6,bpm:120,band:'low',text:'ART',lite:cfg.lite?1:0,autoCam:'none',camAmp:20,...cfg.camera?{yaw:0,pitch:0,dist:5,fov:35,panX:0,panY:0}:{},...cfg.defaults};
 const look0=cfg.looks[DEFAULTS.look][1];Object.assign(DEFAULTS,structuredClone(look0));
 const state={...structuredClone(DEFAULTS),output:'normal'};
 const OUTPUTS={normal:'通常',matte:'白黒マット',...cfg.outputs};
 const NOTES={normal:'黒背景で録画し、編集ソフトで「スクリーン」や「加算」で重ねるか、白黒マットと組み合わせて使います。',matte:'黒背景の「通常」とこの素材を1本ずつ録画すると、ルミナンスマットで透過合成できます。録画は毎回最初のコマから同じ動きになるので、2本がそろいます。',...cfg.outputNotes};

 // ---- 設定の並び ----
 const extra=[];
 if(cfg.camera)extra.push({title:'カメラ',items:[
  {t:'buttons',list:(cfg.cams||[['正面',{yaw:0,pitch:0}],['斜め上',{yaw:-28,pitch:28}],['真上',{yaw:0,pitch:85}],['見上げ',{yaw:20,pitch:-20}]]).map(([l,v])=>[l,()=>set({...v,panX:0,panY:0})]),cols:4},
  {t:'range',k:'yaw',l:'横の角度',min:-180,max:180,step:1,f:fmt.deg},{t:'range',k:'pitch',l:'縦の角度',min:cfg.minPitch??-89,max:89,step:1,f:fmt.deg},
  {t:'range',k:'dist',l:'距離',min:cfg.camera.min||1.5,max:cfg.camera.max||14,step:.05,f:f2},{t:'range',k:'fov',l:'画角',min:8,max:80,step:1,f:fmt.deg},
  {t:'choice',k:'autoCam',l:'自動の動き',o:{none:'なし',turn:'一周',sway:'ゆれる',push:'寄り引き'},cols:4},
  {t:'range',k:'camAmp',l:'動きの大きさ',min:1,max:90,step:1,f:fmt.deg,show:s=>s.autoCam==='sway'||s.autoCam==='push'},
  {t:'note',x:'プレビューのドラッグで回転、ホイールで寄り引き、Shift＋ドラッグで平行移動できます。'}]});
 extra.push({title:'建物マスク',closed:cfg.maskClosed!==false,items:[
  {t:'files',slots:[['black','Black（窓・外が黒）'],['nothing','Nothing（外枠だけ）'],['compare','Compare（建物の写真）']]},
  {t:'buttons',list:[['見本を使う',()=>useSample()],['マスクを外す',()=>clearBuilding()]],cols:2},
  {t:'choice',k:'clip',l:'切り抜き',o:{none:'なし',inside:'建物の形',wall:'壁だけ',window:'窓だけ'},cols:4,redraw:1},
  {t:'range',k:'photoK',l:'写真を下に敷く明るさ',min:0,max:1,step:.05,f:fmt.or0(pct),redraw:1},
  {t:'note',x:'Black1枚だけでも、窓と建物の外を自動で見分けます。敷いた写真は録画にも入るので、確認用に使ってください。画像は外部に送信されません。'}]});
 if(cfg.pulse)extra.push({title:'音・テンポ連動',closed:true,items:[
  {t:'choice',k:'sync',l:'連動のしかた',o:{none:'なし',bpm:'テンポ',audio:'音声'},cols:3},
  {t:'range',k:'syncAmt',l:cfg.pulse,min:0,max:1.5,step:.05,f:pct,show:s=>s.sync!=='none'},
  {t:'range',k:'bpm',l:'テンポ (BPM)',min:40,max:200,step:1,f:String,show:s=>s.sync==='bpm'},
  {t:'choice',k:'band',l:'反応する音',o:{low:'低音',mid:'中音',high:'高音',all:'全体'},cols:4,show:s=>s.sync==='audio'},
  {t:'custom',id:'audio',html:'<div class="k-grid" style="--cols:2"><button type="button" id="audio-load">曲を選ぶ</button><button type="button" id="audio-play">試聴</button></div><input type="file" id="audio-file" accept="audio/*" hidden><p class="af-note" id="audio-note">曲を選んでいません。映像の先頭と曲の先頭がそろいます。MP4に音は入りません。</p>',show:s=>s.sync==='audio'}]});
 const groups=[...cfg.groups,...extra];
 let uid=0;const items=[];
 function itemHTML(it){
  it.id='i'+uid++;items.push(it);const v=`id="${it.id}" class="af-control"`;
  switch(it.t){
   case 'range':return `<div ${v}><label for="${it.k}">${it.l}<output id="${it.k}-value"></output></label><input id="${it.k}" type="range" min="${it.min}" max="${it.max}" step="${it.step}"></div>`;
   case 'choice':return `<div ${v}><div class="af-row">${it.l||''}</div><div class="k-grid" style="--cols:${it.cols||3}">${Object.entries(it.o).map(([a,b])=>`<button type="button" data-v="${a}">${b}</button>`).join('')}</div>${it.note?`<p class="af-note">${it.note}</p>`:''}</div>`;
   case 'toggle':return `<div ${v}><div class="k-grid" style="--cols:1"><button type="button"></button></div></div>`;
   case 'buttons':return `<div ${v}><div class="k-grid" style="--cols:${it.cols||2}">${it.list.map(([a])=>`<button type="button">${a}</button>`).join('')}</div></div>`;
   case 'text':return `<div ${v}><label for="${it.k}">${it.l}</label><input id="${it.k}" class="k-text" type="text" maxlength="${it.max||24}" autocomplete="off"></div>`;
   case 'files':return `<div ${v}><div class="k-grid" style="--cols:1">${it.slots.map(([k,l])=>`<button type="button" data-slot="${k}">${l}を選ぶ</button><input type="file" data-file="${k}" accept="${it.accept||'image/*'}" hidden>`).join('')}</div>${it.note?`<p class="af-note">${it.note}</p>`:''}</div>`;
   case 'points':return `<div ${v}><div class="af-row">${it.l} <output></output></div><div class="k-points"></div><div class="k-grid" style="--cols:2"><button type="button" data-add>＋ 追加</button><button type="button" data-show></button></div><p class="af-note">${it.note||''}座標はAfter Effectsと同じく左上が 0, 0 です。プレビューの丸い印をドラッグしても動かせます。</p></div>`;
   case 'color':case 'palette':return `<div ${v}></div>`;
   case 'note':return `<div ${v}><p class="af-note">${it.x}</p></div>`;
   case 'custom':return `<div ${v}>${it.html}</div>`;
  }return '';
 }
 const groupHTML=g=>g.closed?`<details class="af-section" ${g.id?`id="${g.id}"`:''}><summary class="af-section-title">${g.title}</summary>${g.items.map(itemHTML).join('')}</details>`:`<section class="af-section"><h2 class="af-section-title">${g.title}</h2>${g.items.map(itemHTML).join('')}</section>`;
 const colorItems=[...cfg.colors||[],{t:'color',k:'background',l:'背景色 (Background)',presets:[{label:'黒',value:'#000000'},{label:'グリーン',value:'#00FF00'},{label:'ブルー',value:'#0000FF'}]}];
 const post=[{t:'range',k:'exposure',l:'明るさ',min:.2,max:3,step:.05,f:f2,redraw:1},{t:'range',k:'contrast',l:'コントラスト',min:.6,max:1.8,step:.05,f:f2,redraw:1},{t:'range',k:'sat',l:'彩度',min:0,max:2,step:.05,f:f2,redraw:1},{t:'range',k:'glow',l:'グロー（光のにじみ）',min:0,max:2,step:.05,f:fmt.or0(f2),redraw:1},{t:'range',k:'glowSize',l:'グローの広がり',min:.2,max:1.6,step:.05,f:f2,redraw:1}];
 const shot=stateful?'1回ぶん':'1周ぶん';
 document.body.insertAdjacentHTML('afterbegin',`<div class="af-workspace"><main class="af-left">
<header class="af-bar"><a class="af-home" href="../No.0000_Home/">← ART FACTORY</a><div class="af-title">${cfg.name} <small>No.${cfg.no}</small></div><div class="af-output"></div><div id="af-codec" class="af-codec">MP4 · 確認中</div></header>
<div id="af-stage" class="af-stage"><div id="af-preview" class="af-preview k-fit" style="--ratio:1.7778"><canvas id="canvas" width="1920" height="1080" aria-label="${esc(cfg.name)}のプレビュー"></canvas><div id="handles"></div><div id="guide" hidden><i></i><i></i></div><div id="toast" class="af-hint" role="status" style="opacity:0"></div><div id="error" class="af-overlay" hidden><h2>描画を開始できませんでした</h2><p id="error-text"></p></div></div></div></main>
<aside id="af-console" class="af-console" aria-label="制作コンソール">
<section class="af-rec"><div class="af-rec-heading">RECORDING CONSOLE <span id="af-state" class="af-badge" role="status">CHECKING</span></div><div class="af-clock"><div><small>ELAPSED TIME (SEC)</small><output id="af-time" class="af-time">00.00</output></div><div class="af-spec"><span id="spec-size">1920 × 1080</span><span>30 FPS / MP4</span></div></div><button id="af-record" class="af-record" type="button" disabled>● 録画開始 (SPACE)</button><p class="af-note">作品canvasのみ録画。UI・カーソルは映り込みません。</p><p id="af-status" class="af-status" role="status"></p></section>
<div class="af-settings">
<section class="af-section"><h2 class="af-section-title">見本</h2><div class="af-control"><div class="af-row">見本から選ぶ <span class="af-key">1–9・V</span></div><div id="looks" class="k-grid" style="--cols:2"></div></div></section>
${groups.filter(g=>!g.last&&!extra.includes(g)).map(groupHTML).join('')}
<section class="af-section"><h2 class="af-section-title">配色・背景</h2>${cfg.themes?'<div class="af-control"><div class="af-row">配色プリセット <span class="af-key">C</span></div><div id="themes" class="k-grid" style="--cols:5"></div></div>':''}${colorItems.map(itemHTML).join('')}</section>
${extra.map(groupHTML).join('')}
${groupHTML({title:'仕上げ',closed:true,items:post})}
<section class="af-section"><h2 class="af-section-title">再生・書き出し</h2>
<div class="af-control"><label for="sec">${stateful?'1回の長さ':'1周の長さ（ループ）'}<output id="sec-value"></output></label><input id="sec" type="range" min="2" max="60" step="1"></div>
<div class="af-control"><label for="frame">再生位置<output id="frame-value"></output></label><input id="frame" type="range" min="0" max="100" step="1" ${stateful?'disabled':''}></div>
<div class="af-control af-buttons"><button id="restart" type="button">最初から <span class="af-key">T</span></button><button id="pause" type="button"></button>${stateful?'<button id="endless" type="button"></button>':''}</div>
<div class="af-control"><div class="k-grid" style="--cols:1;margin-top:0"><button id="mp4-export" type="button">${shot}をMP4で書き出す</button><button id="seq-export" type="button"></button></div><p class="af-note">${stateful?'計算を積み重ねる映像なので、再生位置は前へ戻せません。録画は必ず最初のコマから始まり、同じ設定とシードなら同じ動きになります。':'最後と最初がつながるループです。録画は必ず最初のコマから始まります。'}PCの処理が追いつかないときは、コマを落とさずに時間をかけて録画します。</p></div>
<div class="af-control"><div class="af-row">出力サイズ</div><div id="sizes" class="k-grid" style="--cols:3">${Object.entries(SIZES).map(([k,v])=>`<button type="button" data-v="${k}">${v[2]}</button>`).join('')}</div></div>
<div class="af-control"><div class="k-grid" style="--cols:1"><button id="lite" type="button"></button></div><p class="af-note">軽くするのはプレビューだけです。録画と画像の保存は、いつも最高画質です。</p></div></section>
<section class="af-section"><h2 class="af-section-title">合成用</h2><div class="af-control"><div class="af-row">出力する素材 <span class="af-key">M</span></div><div id="outputs" class="k-grid" style="--cols:${Math.min(4,Object.keys(OUTPUTS).length)}">${Object.entries(OUTPUTS).map(([k,v])=>`<button type="button" data-v="${k}">${v}</button>`).join('')}</div><p id="output-note" class="af-note"></p><p id="warning" class="af-note" hidden>光の半透明部分に背景色が混ざるため、色で抜くと縁に色が残ることがあります。きれいに合成するには、黒背景か白黒マットがおすすめです。</p></div><div class="af-control af-buttons"><button id="alpha-png" type="button">透過PNG保存</button><button id="guide-toggle" type="button"></button></div></section>
<section class="af-section"><h2 class="af-section-title">ジェネレーター</h2><div class="af-control"><div class="af-row"><label for="seed">シード（ばらつき方）</label><button id="random" type="button">おまかせ <span class="af-key">N</span></button></div><div class="k-seed"><input id="seed" type="text" inputmode="numeric" maxlength="6" autocomplete="off"><button id="reseed" type="button">変更 <span class="af-key">S</span></button></div></div>
<div class="af-control af-buttons"><button id="reset" type="button">初期値に戻す <span class="af-key">R</span></button></div><div class="af-control"><div class="af-row">お気に入り <output id="fav-count"></output></div><div class="k-grid" style="--cols:1"><button id="save-fav" type="button">今の設定を保存</button></div><div id="favs" class="k-favs"></div></div></section>
<section class="af-section"><h2 class="af-section-title">表示・書き出し</h2><div class="af-control af-buttons"><button type="button" id="af-full">全画面 <span class="af-key">F</span></button><button type="button" id="af-png">PNG保存</button></div></section>
</div></aside></div>`);

 // ---- 状態 ----
 const canvas=$('canvas');
 let G=null,post3=null,engine=null,failed=false,ready=false,paused=false,guide=false,frame=0,simFrame=-1,needReset=true,dirty=true,exporting=false,sequence=null,toastTimer=0,sizeNow='',autoClip=false,rt=null,showPoints=true,selected=0,track=null,photoTex=null;
 const player=createPlayer(),sources={},images={};
 const api={images,building:null,shape:null,size:[1920,1080],toast,lin,srgb,camera,
  total:()=>state.sec*FPS,
  // 0〜1の拍。テンポは1周にちょうど収まる回数へそろえる
  pulse(fr){
   if(state.sync==='none'||!cfg.pulse)return 0;
   if(state.sync==='bpm'){const n=stateful?state.sec*state.bpm/60:Math.max(1,Math.round(state.sec*state.bpm/60)),p=fr/api.total()*n,x=p-Math.floor(p);return Math.exp(-x*4)*Math.min(1,x*14)*state.syncAmt}
   if(!track)return 0;const l=track.at(fr/FPS);return({low:l[0],mid:l[1],high:l[2],all:(l[0]+l[1]+l[2])/3})[state.band]*state.syncAmt;
  },
  // 自動の動きを足したカメラ
  view(fr){
   const p=fr/api.total(),s={...state};
   if(state.autoCam==='turn')s.yaw+=360*p;
   if(state.autoCam==='sway'){s.yaw+=Math.sin(p*6.28319)*state.camAmp;s.pitch=Math.max(-89,Math.min(89,s.pitch+Math.sin(p*12.56637)*state.camAmp*.18))}
   if(state.autoCam==='push')s.dist*=1-(.5-.5*Math.cos(p*6.28319))*state.camAmp/110;
   return camera(s,canvas.width/canvas.height);
  }};
 function toast(text){const e=$('toast');e.textContent=text;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.style.opacity=0},3000)}
 function fail(e){console.error(e);if(failed)return;failed=true;$('error').hidden=false;$('error-text').textContent=(e?.message||String(e)).slice(0,300)+'\nブラウザのハードウェアアクセラレーション（WebGL2）を有効にして、再読み込みしてください。'}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('描画が中断されました。'));studio.refresh()});
 try{G=createGL(canvas);api.G=G;post3=createPost(G);engine=cfg.engine(G,api)}catch(e){fail(e)}

 // ---- 形（文字・ロゴ）と建物 ----
 // 画像の「描かれている部分」を0〜1で取り出す。透明部分のある画像は不透明な所、ない画像は暗い所か明るい所の少ないほう
 function silhouette(img,w,h,pad=.86){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true}),k=Math.min(w*pad/img.width,h*pad/img.height);
  g.drawImage(img,(w-img.width*k)/2,(h-img.height*k)/2,img.width*k,img.height*k);const d=g.getImageData(0,0,w,h).data,a=new Float32Array(w*h),x0=Math.ceil((w-img.width*k)/2)+1,y0=Math.ceil((h-img.height*k)/2)+1;
  let clear=0,dark=0,n=0;for(let y=y0;y<h-y0;y++)for(let x=x0;x<w-x0;x++){const i=(y*w+x)*4;n++;if(d[i+3]<128)clear++;else if(d[i]+d[i+1]+d[i+2]<384)dark++}
  const byAlpha=clear>n*.02,useDark=dark<n/2;
  for(let i=0;i<w*h;i++){const l=(d[i*4]+d[i*4+1]+d[i*4+2])/765,al=d[i*4+3]/255;a[i]=byAlpha?al:al*(useDark?1-l:l)}
  return a;
 }
 function makeShape(img){const w=512,h=288,a=silhouette(img,w,h),d=distanceField(a,w,h);return {w,h,alpha:a,sdf:d}} // 上が0行目
 function textCanvas(t,font='900'){
  const c=document.createElement('canvas');c.width=1536;c.height=864;const g=c.getContext('2d'),lines=String(t||' ').split(/[\/／\n]/);
  g.textAlign='center';g.textBaseline='middle';let s=600/lines.length;const f=()=>g.font=`${font} ${s}px "Hiragino Sans","Noto Sans JP","Arial Black",Arial,sans-serif`;f();
  const m=Math.max(...lines.map(l=>g.measureText(l).width));s=Math.min(s,s*1450/m);f();g.fillStyle='#000';lines.forEach((l,i)=>g.fillText(l,768,432+(i-(lines.length-1)/2)*s*1.05));return c;
 }
 api.shapeOf=img=>makeShape(img);api.textCanvas=textCanvas;
 function updateShape(){
  if(!cfg.shape||!G)return;
  try{api.shape=makeShape(state.shapeSrc==='logo'&&images.logo?images.logo:textCanvas(state.text));api.shape.version=(updateShape.n=(updateShape.n||0)+1)}catch(e){toast('形を作れませんでした')}
 }
 function updateBuilding(){
  if(!G)return;const [W,H]=api.size,src=sources.sample?sampleBuilding(W,H):null,black=src||sources.black,nothing=sources.nothing;
  api.building?.tex&&G.gl.deleteTexture(api.building.tex.tex);api.building=null;
  if(black||nothing){
   const s=Math.min(1,1920/W),w=Math.round(W*s),h=Math.round(H*s);
   const dark=img=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true}),k=Math.min(w/img.width,h/img.height);g.fillStyle='#000';g.fillRect(0,0,w,h);const x=(w-img.width*k)/2,y=(h-img.height*k)/2;g.fillStyle='#fff';g.fillRect(x,y,img.width*k,img.height*k);g.drawImage(img,x,y,img.width*k,img.height*k);const d=g.getImageData(0,0,w,h).data,a=new Float32Array(w*h);for(let i=0;i<w*h;i++)a[i]=1-(d[i*4]+d[i*4+1]+d[i*4+2])/765;return a};
   const b=dark(black||nothing),out=new Uint8Array(w*h);
   if(nothing&&!src){const n=dark(nothing);for(let i=0;i<w*h;i++)out[i]=n[i]>.5?1:0}
   else{ // 画像の端とつながっている黒を、建物の外とみなす
    const st=[];for(let x=0;x<w;x++)st.push(x,(h-1)*w+x);for(let y=0;y<h;y++)st.push(y*w,y*w+w-1);
    while(st.length){const i=st.pop();if(out[i]||b[i]<=.5)continue;out[i]=1;const x=i%w;if(x)st.push(i-1);if(x<w-1)st.push(i+1);if(i>=w)st.push(i-w);if(i<w*(h-1))st.push(i+w)}
   }
   const px=new Uint8Array(w*h*4),wall=new Float32Array(w*h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=((h-1-y)*w+x)*4,v=out[i]?0:1-b[i];wall[i]=v;px[j]=v*255;px[j+1]=out[i]?0:255;px[j+2]=out[i]?0:b[i]*255;px[j+3]=255}
   api.building={w,h,wall,out,tex:G.texture(w,h,{fmt:'rgba8',data:px})}; // wall/outは上が0行目
   api.building.version=(updateBuilding.n=(updateBuilding.n||0)+1);
  }
  if(photoTex){G.gl.deleteTexture(photoTex.tex);photoTex=null}
  if(sources.compare){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),i=sources.compare,k=Math.min(W/i.width,H/i.height);g.drawImage(i,(W-i.width*k)/2,(H-i.height*k)/2,i.width*k,i.height*k);photoTex=G.texture(W,H,{fmt:'rgba8',data:c})}
  if(cfg.building)needReset=true;dirty=true;
 }
 function useSample(){delete sources.black;delete sources.nothing;sources.sample=true;updateBuilding();if(state.clip==='none')set({clip:'wall'});toast('見本の建物を読み込みました')}
 function clearBuilding(){for(const k of ['black','nothing','compare','sample'])delete sources[k];updateBuilding();set({clip:'none',photoK:0})}
 async function loadImage(slot,file){
  if(!file)return;if(busy()){toast('書き出しが終わってから読み込んでください');return}
  try{
   if(cfg.loaders?.[slot]){await cfg.loaders[slot](file,api,set);needReset=true;dirty=true;return}
   const bmp=await createImageBitmap(file),k=Math.min(1,3840/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close();
   if(['black','nothing','compare'].includes(slot)){
    delete sources.sample;sources[slot]=c;const r=c.width/c.height,best=Object.entries(SIZES).sort((a,b)=>Math.abs(Math.log(a[1][0]/a[1][1]/r))-Math.abs(Math.log(b[1][0]/b[1][1]/r)))[0][0],now=SIZES[state.frameSize];
    if(Math.abs(Math.log(now[0]/now[1]/r))>.05&&best!==state.frameSize){state.frameSize=best;toast('画像の比率に合わせて、出力サイズを変えました')}
    applySize(true);updateBuilding();if(slot==='compare'){if(!state.photoK)state.photoK=.5}else if(state.clip==='none')state.clip=slot==='nothing'?'inside':'wall';refresh();
   }else{images[slot]=c;if(slot==='logo'){state.shapeSrc='logo';updateShape()}cfg.onImage?.(slot,c,api,set);needReset=true;refresh()}
  }catch(e){console.error(e);toast('このファイルは読み込めませんでした'+(e?.jp?'：'+e.jp:''))}
 }

 // ---- 録画（共通モジュール） ----
 const recording=()=>$('af-console').dataset.state==='recording';
 const busy=()=>studio.active()||!!sequence;
 let wasRecording=false,recStart=0;
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const studio=createStudio({canvas,
  filename:{toString:()=>`${cfg.file}-${state.look}-${state.output==='normal'?state.background.slice(1):state.output}-${state.seed}`},
  canRecord:()=>!!engine&&!failed&&!sequence,size:()=>({width:SIZES[state.frameSize][0],height:SIZES[state.frameSize][1]}),quality:1.6,
  frameLimit:()=>exporting?api.total():Infinity,
  // 1コマずつ計算して書き出す。手で録画するときは実時間より速く進まないように待つ
  async prepareFrame(n){if(!n){recStart=performance.now();frame=0;needReset=true;paused=false;player.stop();refresh()}else advance(1);if(!exporting){const d=recStart+n*1000/FPS-performance.now();if(d>1)await wait(d)}await cfg.prepare?.(frame,api,state,true)},
  beforeFrame(){if(!failed)draw(true)}
 });
 function advance(n){const total=api.total();frame+=n;if(frame>=total&&!(stateful&&state.endless)){if(stateful){frame=0;needReset=true}else frame%=total}dirty=true}
 function draw(hq=false,out=state.output,alpha=false){
  const q=hq||!state.lite?1:.5,w=Math.round(canvas.width*q),h=Math.round(canvas.height*q);
  if(!rt||rt.w!==w||rt.h!==h){rt?.free();rt=G.target(w,h,{fmt:'rgba16f'})}
  if(needReset){engine.reset?.(state);simFrame=-1;needReset=false}
  if(stateful){const to=Math.floor(frame);while(simFrame<to){simFrame++;engine.step(state,simFrame)}}
  G.gl.disable(G.gl.BLEND);
  const total=api.total(),custom=out!=='normal'&&out!=='matte';
  engine.render(state,{frame,phase:frame/total,time:frame/FPS,target:rt,w,h,output:out});
  G.gl.disable(G.gl.BLEND);G.gl.disable(G.gl.DEPTH_TEST);G.gl.disable(G.gl.CULL_FACE);G.gl.depthMask(true);
  const pu=1;post3(rt,{mode:alpha?2:out==='matte'?1:0,raw:custom,clip:{none:0,inside:1,wall:2,window:3}[state.clip],wall:api.building?.tex,photo:photoTex,photoK:custom?0:state.photoK,back:custom?cfg.outputBack?.[out]||[0,0,0]:srgb(state.background),exposure:state.exposure*pu,glow:state.glow,glowSize:state.glowSize,sat:state.sat,contrast:state.contrast});
  dirty=false;$('frame').value=Math.floor(frame);$('frame-value').textContent=stateful&&state.endless?f2(frame/FPS)+' 秒':`${f2(frame/FPS)} / ${f2(total/FPS)} 秒`;
 }
 function restart(){frame=0;needReset=true;dirty=true;if(paused)paused=false;refresh();if(player.playing()&&track)player.play(track,0)}

 // ---- 部品と状態をつなぐ ----
 const pickers={},btns=(root,fn)=>[...root.querySelectorAll('button')].forEach(fn);
 const RANGES={},CHOICES={},TOGGLES=[],COLORS={},POINTS={},TEXTS=[];
 function changed(it){if(it.reset)needReset=true;if(it.shape)updateShape();refresh()}
 items.push({t:'range',k:'sec',min:2,max:60,step:1,f:sec,std:1});
 for(const it of items){
  const root=it.id&&$(it.id);
  if(it.t==='range'){RANGES[it.k]=it;$(it.k).addEventListener('input',e=>{state[it.k]=Number(e.target.value);changed(it)})}
  else if(it.t==='choice'){CHOICES[it.k]=it;btns(root,b=>b.onclick=()=>{state[it.k]=typeof DEFAULTS[it.k]==='number'?Number(b.dataset.v):b.dataset.v;if(it.pick)Object.assign(state,it.pick(state[it.k],state)||{});changed(it)})}
  else if(it.t==='toggle'){TOGGLES.push(it);root.querySelector('button').onclick=()=>{state[it.k]=!state[it.k];changed(it)}}
  else if(it.t==='buttons')btns(root,(b,i)=>b.onclick=()=>it.list[i][1](api,state,set));
  else if(it.t==='text'){TEXTS.push(it);$(it.k).addEventListener('input',e=>{state[it.k]=e.target.value;if(it.k==='text')state.shapeSrc='text';changed(it)})}
  else if(it.t==='files')btns(root,b=>{const input=root.querySelector(`[data-file="${b.dataset.slot}"]`);b.onclick=()=>input.click();input.onchange=()=>{void loadImage(b.dataset.slot,input.files[0]);input.value=''}});
  else if(it.t==='color'){COLORS[it.k]=1;pickers[it.k]=bindColor(root,{value:DEFAULTS[it.k],label:it.l,presets:it.presets||[],onChange:v=>{state[it.k]=v;if(ready)changed(it)}})}
  else if(it.t==='palette'){COLORS[it.k]=it.max||6;pickers[it.k]=bindPalette(root,{colors:DEFAULTS[it.k],max:it.max||6,label:it.l,onChange:v=>{state[it.k]=v;if(ready)changed(it)}})}
  else if(it.t==='points'){POINTS[it.k]=it;root.querySelector('[data-add]').onclick=()=>{if(state[it.k].length>=it.max){toast(`${it.max}か所までです`);return}const [w,h]=api.size,n=state[it.k].length;state[it.k].push([Math.round(w*(.25+.5*((n*.618)%1))),Math.round(h*(.3+.4*((n*.37)%1)))]);selected=n;changed(it)};root.querySelector('[data-show]').onclick=()=>{showPoints=!showPoints;refresh()}}
 }
 const pointItem=Object.values(POINTS)[0];
 function renderPoints(){
  for(const it of Object.values(POINTS)){
   const root=$(it.id),list=root.querySelector('.k-points'),pts=state[it.k];root.querySelector('output').textContent=`${pts.length} / ${it.max}`;
   root.querySelector('[data-show]').textContent=`印の表示：${showPoints?'ON':'OFF'}`;root.querySelector('[data-show]').setAttribute('aria-pressed',showPoints);
   if(list.contains(document.activeElement)&&list.children.length===pts.length)pts.forEach((p,i)=>{const a=list.children[i].querySelectorAll('input');for(const j of [0,1])if(a[j]!==document.activeElement)a[j].value=p[j]});
   else list.replaceChildren(...pts.map((p,i)=>{
    const row=document.createElement('div');row.className='k-point';row.innerHTML=`<span>${i+1}</span><input type="number" step="1" aria-label="${i+1}番目のX"><input type="number" step="1" aria-label="${i+1}番目のY"><button type="button" aria-label="${i+1}番目を削除">×</button>`;
    row.querySelectorAll('input').forEach((e,j)=>{e.value=p[j];e.oninput=()=>{const v=Number(e.value);if(e.value!==''&&Number.isFinite(v)){pts[i][j]=Math.max(-4000,Math.min(8000,v));if(it.reset)needReset=true;refresh()}}});
    row.querySelector('button').onclick=()=>{if(pts.length>(it.min??1)){pts.splice(i,1);changed(it)}};return row}));
  }
  const box=$('handles'),pts=pointItem&&(!pointItem.show||pointItem.show(state))&&showPoints?state[pointItem.k]:[];
  while(box.children.length>pts.length)box.lastChild.remove();
  pts.forEach((p,i)=>{
   let b=box.children[i];if(!b){b=document.createElement('button');b.type='button';b.className='k-handle';b.textContent=i+1;box.append(b);
    b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);selected=i};
    b.onpointermove=e=>{if(!b.hasPointerCapture(e.pointerId))return;const r=canvas.getBoundingClientRect(),[w,h]=api.size;state[pointItem.k][i]=[Math.round((e.clientX-r.left)/r.width*w),Math.round((e.clientY-r.top)/r.height*h)];if(pointItem.reset)needReset=true;refresh()};
    b.ondblclick=()=>{const l=state[pointItem.k];if(l.length>(pointItem.min??1)){l.splice(i,1);changed(pointItem)}}}
   b.style.left=p[0]/api.size[0]*100+'%';b.style.top=p[1]/api.size[1]*100+'%';b.classList.toggle('sel',i===selected);
  });
 }
 function applySize(quiet){
  if(state.frameSize===sizeNow)return;const old=api.size,[w,h]=SIZES[state.frameSize];sizeNow=state.frameSize;api.size=[w,h];canvas.width=w;canvas.height=h;
  if(ready&&!quiet||quiet)for(const k in POINTS)state[k]=state[k].map(p=>[Math.round(p[0]*w/old[0]),Math.round(p[1]*h/old[1])]);
  $('af-preview').style.setProperty('--ratio',w/h);document.querySelector('.af-output').textContent=`OUTPUT: ${w}×${h}px / ${FPS} FPS`;$('spec-size').textContent=`${w} × ${h}`;
  studio.resize();updateBuilding();needReset=true;
 }
 const toggle=(e,l,on)=>{e.setAttribute('aria-pressed',String(!!on));e.textContent=`${l}：${on?'ON':'OFF'}`};
 const mark=(root,v)=>btns(root,b=>b.setAttribute('aria-pressed',String(b.dataset.v===String(v))));
 const themeIndex=()=>cfg.themes?.findIndex(t=>Object.entries(t[1]).every(([k,v])=>String(state[k])===String(v)))??-1;
 function refresh(){
  for(const it of items){
   if(it.show&&it.id)$(it.id).hidden=!it.show(state);
   if(it.t==='range'){$(it.k).value=state[it.k];$(it.k+'-value').textContent=(it.f||String)(state[it.k])}
   else if(it.t==='choice')mark($(it.id),state[it.k]);
   else if(it.t==='toggle')toggle($(it.id).querySelector('button'),it.l,state[it.k]);
   else if(it.t==='text'&&document.activeElement!==$(it.k))$(it.k).value=state[it.k];
  }
  applySize();renderPoints();mark($('looks'),state.look);mark($('sizes'),state.frameSize);mark($('outputs'),state.output);if(cfg.themes)mark($('themes'),themeIndex());
  $('frame').max=api.total()-1;$('output-note').textContent=NOTES[state.output]||'';if(document.activeElement!==$('seed'))$('seed').value=state.seed;
  $('pause').innerHTML=`${paused?'再生':'一時停止'} <span class="af-key">P</span>`;if(stateful)toggle($('endless'),'続けて計算',state.endless);
  toggle($('lite'),'プレビューを軽くする',state.lite);toggle($('guide-toggle'),'セーフ枠',guide);$('guide').hidden=!guide;
  $('seq-export').textContent=sequence?`中止する（${sequence.done} / ${sequence.total}）`:`${shot}を透過PNG連番（ZIP）で書き出す`;
  const b=srgb(state.background);$('warning').hidden=state.output!=='normal'||Math.max(...b)<.15;
  if(cfg.pulse)$('audio-play').textContent=player.playing()?'試聴を止める':'最初から試聴';
  dirty=true;
 }
 const set=v=>{Object.assign(state,v);const keys=Object.keys(v);for(const it of items)if(it.reset&&keys.includes(it.k))needReset=true;if(keys.some(k=>pickers[k])){ready=false;for(const k of keys)pickers[k]?.set([state[k]].flat());ready=true}if('text' in v||'shapeSrc' in v)updateShape();refresh()};
 api.set=set;api.state=state;api.invalidate=(reset)=>{if(reset)needReset=true;dirty=true};
 // 見本は見た目と動きだけを変え、背景・サイズ・建物・出力は残す
 const KEEP=['background','frameSize','clip','photoK','seed','lite','output','endless','sync','bpm','syncAmt','band',...cfg.keep||[]];
 function applyLook(id){
  const v={...structuredClone(DEFAULTS),...structuredClone(cfg.looks[id][1]),look:id};for(const k of KEEP)if(!(k in cfg.looks[id][1]))delete v[k];
  const [w,h]=api.size;for(const k in POINTS)if(v[k])v[k]=v[k].map(p=>[Math.round(p[0]*w/1920),Math.round(p[1]*h/1080)]);
  if(images.logo&&state.shapeSrc==='logo'){v.shapeSrc='logo'}else if(cfg.shape&&!('text' in cfg.looks[id][1]))v.text=state.text;
  // 見本が付けた切り抜きは、次の見本へ持ち越さない
  if('clip' in cfg.looks[id][1])autoClip=true;else if(autoClip){v.clip='none';autoClip=false}
  if(!api.building&&(v.clip&&v.clip!=='none'||cfg.looks[id][3])){sources.sample=true;updateBuilding();toast('見本の建物を使っています。「建物マスク」で自分の画像に替えられます')}
  frame=0;needReset=true;set(v);
 }
 const swatch=c=>{const s=document.createElement('span');s.className='k-swatch';s.style.background=`linear-gradient(135deg,${c.length>1?c:[c[0],c[0]]})`;return s};
 const lookIds=Object.keys(cfg.looks);
 const lookColors=id=>[cfg.looks[id][2]||cfg.looks[id][1].colors||DEFAULTS.colors||['#888888']].flat();
 lookIds.forEach((id,i)=>{const b=document.createElement('button');b.type='button';b.className='k-look';b.dataset.v=id;b.append(swatch(lookColors(id)),cfg.looks[id][0]);if(i<9)b.title='キー '+(i+1);b.onclick=()=>{if(!busy())applyLook(id)};$('looks').append(b)});
 const setTheme=i=>set(structuredClone(cfg.themes[i][1]));
 cfg.themes?.forEach(([name,v],i)=>{const b=document.createElement('button');b.type='button';b.dataset.v=i;b.title=b.ariaLabel=name;b.append(swatch([v.colors||Object.values(v)].flat()));b.onclick=()=>setTheme(i);$('themes').append(b)});
 btns($('sizes'),b=>b.onclick=()=>{if(busy()){toast('書き出しが終わってから切り替えてください');return}state.frameSize=b.dataset.v;refresh()});
 btns($('outputs'),b=>b.onclick=()=>set({output:b.dataset.v}));
 $('frame').addEventListener('input',e=>{if(busy()||stateful)return;paused=true;frame=Number(e.target.value);refresh()});
 $('restart').onclick=()=>{if(!busy())restart()};$('pause').onclick=()=>{if(!busy()){paused=!paused;refresh()}};
 if(stateful)$('endless').onclick=()=>{if(!busy())set({endless:!state.endless})};
 $('lite').onclick=()=>set({lite:state.lite?0:1});$('guide-toggle').onclick=()=>{guide=!guide;refresh()};
 $('mp4-export').onclick=()=>{if(busy()||$('af-record').disabled){toast('今は書き出しを開始できません');return}exporting=true;studio.start();if(!studio.active())exporting=false};
 const reseed=()=>set({seed:1+Math.floor(Math.random()*99999)});
 $('reseed').onclick=()=>{if(!busy()){reseed();needReset=true}};$('seed').addEventListener('input',e=>{const v=parseInt(e.target.value.replace(/\D/g,''),10);if(Number.isFinite(v)&&!busy()){state.seed=v;needReset=true;refresh()}});
 function random(){
  const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(lookIds);applyLook(id);const v={seed:1+Math.floor(Math.random()*99999)};
  for(const it of cfg.groups.flatMap(g=>g.items)){
   if(it.fix||it.show&&!it.show(state))continue;
   if(it.t==='range'&&!it.reset&&Math.random()<.6)v[it.k]=+Math.min(it.max,Math.max(it.min,Math.round((state[it.k]+(Math.random()-.5)*.35*(it.max-it.min))/it.step)*it.step)).toFixed(4);
   if(it.t==='choice'&&it.rand&&Math.random()<.5)v[it.k]=pick(Object.keys(it.o));
  }
  if(cfg.themes&&Math.random()<.6)Object.assign(v,structuredClone(pick(cfg.themes)[1]));
  frame=0;needReset=true;set(v);toast(`「${cfg.looks[id][0]}」をもとに作りました`);
 }
 $('random').onclick=()=>{if(!busy())random()};
 $('reset').onclick=()=>{if(busy())return;paused=false;frame=0;needReset=true;set({...structuredClone(DEFAULTS),output:'normal'});toast('初期値に戻しました')};
 const cycle=(l,n)=>l[(l.indexOf(n)+1)%l.length];
 addEventListener('keydown',e=>{
  if(!isShortcut(e)||busy())return;const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if(n){if(lookIds[n[1]-1])applyLook(lookIds[n[1]-1])}
  else if(e.code==='KeyV')applyLook(cycle(lookIds,state.look));else if(e.code==='KeyC'&&cfg.themes)setTheme((themeIndex()+1)%cfg.themes.length);
  else if(e.code==='KeyM')set({output:cycle(Object.keys(OUTPUTS),state.output)});else if(e.code==='KeyN')random();else if(e.code==='KeyS'){reseed();needReset=true}
  else if(e.code==='KeyR')$('reset').click();else if(e.code==='KeyT')restart();else if(e.code==='KeyP')$('pause').click();
 });
 // ---- カメラとポインター ----
 let drag=null;
 canvas.addEventListener('pointerdown',e=>{
  if(e.button||busy())return;const r=canvas.getBoundingClientRect(),p=[(e.clientX-r.left)/r.width*api.size[0],(e.clientY-r.top)/r.height*api.size[1]];
  if(cfg.camera){drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
  else if(pointItem&&(!pointItem.show||pointItem.show(state))){const l=state[pointItem.k];selected=Math.min(selected,l.length-1);if(selected>=0){l[selected]=p.map(Math.round);drag='point';canvas.setPointerCapture(e.pointerId);changed(pointItem)}}
 });
 canvas.addEventListener('pointermove',e=>{
  if(!drag||busy())return;const r=canvas.getBoundingClientRect();
  if(drag==='point'){state[pointItem.k][selected]=[Math.round((e.clientX-r.left)/r.width*api.size[0]),Math.round((e.clientY-r.top)/r.height*api.size[1])];changed(pointItem);return}
  const dx=(e.clientX-drag[0])/r.height,dy=(e.clientY-drag[1])/r.height;drag=[e.clientX,e.clientY];
  if(e.shiftKey){const k=2*state.dist*Math.tan(state.fov*Math.PI/360);state.panX-=dx*k;state.panY+=dy*k}
  else{state.yaw=((state.yaw-dx*180+540)%360)-180;state.pitch=Math.max(cfg.minPitch??-89,Math.min(89,state.pitch+dy*140));state.yaw=Math.round(state.yaw);state.pitch=Math.round(state.pitch*2)/2}
  refresh();
 });
 for(const t of ['pointerup','pointercancel'])canvas.addEventListener(t,()=>{drag=null});
 canvas.addEventListener('wheel',e=>{if(!cfg.camera||busy())return;e.preventDefault();state.dist=+Math.min(RANGES.dist.max,Math.max(RANGES.dist.min,state.dist*Math.exp(e.deltaY*.001))).toFixed(3);refresh()},{passive:false});
 addEventListener('dragover',e=>e.preventDefault());
 addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer?.files[0];if(!f)return;if(f.type.startsWith('audio/')&&cfg.pulse){void loadAudio(f);return}const n=f.name.toLowerCase();void loadImage(/nothing/.test(n)?'nothing':/compare/.test(n)?'compare':/black/.test(n)?'black':cfg.dropSlot?.(f)||(cfg.shape?'logo':'black'),f)});
 async function loadAudio(f){if(!f)return;$('audio-note').textContent='解析しています…';try{track=await analyze(f);state.sync='audio';$('audio-note').textContent=`${f.name}（${track.duration.toFixed(1)}秒）。映像の先頭と曲の先頭がそろいます。MP4に音は入りません。`}catch(e){$('audio-note').textContent=e.message}refresh()}
 if(cfg.pulse){$('audio-load').onclick=()=>$('audio-file').click();$('audio-file').onchange=e=>{void loadAudio(e.target.files[0]);e.target.value=''};$('audio-play').onclick=()=>{if(busy())return;if(player.playing())player.stop();else if(track){restart();player.play(track,0)}else toast('先に曲を選んでください');refresh()}}

 // ---- 透過PNG ----
 function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
 const png=()=>new Promise((ok,ng)=>{draw(true,state.output==='matte'?'normal':state.output,true);canvas.toBlob(b=>b?ok(b):ng(Error('PNGを生成できませんでした。')),'image/png')});
 const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-');
 $('alpha-png').onclick=async()=>{if(!engine||failed)return;if(busy()){toast('書き出しが終わってから保存してください');return}try{const w=png();dirty=true;download(await w,`${cfg.file}-${state.look}-alpha-${stamp()}.png`);studio.setStatus('背景なしの透過PNGを保存しました。')}catch(e){studio.setStatus(e.message)}};
 $('seq-export').onclick=async()=>{
  if(sequence){sequence.stop=true;return}if(!engine||failed||busy()){toast('今は書き出しを開始できません');return}
  const job=sequence={done:0,total:api.total(),stop:false},files=[],name=`${cfg.file}-${state.look}-alpha`,locked=[...document.querySelectorAll('.af-settings button,.af-settings input')].filter(e=>e.id!=='seq-export'&&!e.disabled);
  locked.forEach(e=>e.disabled=true);studio.refresh();let bytes=0;frame=0;needReset=true;
  try{
   for(let i=0;i<job.total&&!job.stop&&!failed;i++){
    frame=i;await cfg.prepare?.(frame,api,state,true);const b=await png();bytes+=b.size;files.push([`${name}/${name}_${String(i).padStart(5,'0')}.png`,b]);if(bytes>3.5e9)throw Error('ZIPが大きくなりすぎるため中止しました。長さを短くしてください。');
    job.done=i+1;$('seq-export').textContent=`中止する（${job.done} / ${job.total}）`;await wait(0);
   }
   if(job.stop)studio.setStatus('透過PNG連番の書き出しを中止しました。');else if(!failed){studio.setStatus('ZIPにまとめています…');download(await makeZip(files),`${name}-${stamp()}.zip`);studio.setStatus(`${job.total}コマの透過PNG連番を保存しました（30fps）。`)}
  }catch(e){studio.setStatus(e.message||String(e))}
  sequence=null;locked.forEach(e=>e.disabled=false);frame=0;needReset=true;refresh();studio.refresh();
 };

 // ---- お気に入り ----
 const loadFavs=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}};
 const saveFavs=l=>{try{localStorage.setItem(KEY,JSON.stringify(l));return true}catch{toast('このブラウザには保存できませんでした');return false}};
 function clean(item){
  const out=structuredClone(DEFAULTS);
  for(const [k,r] of Object.entries(RANGES))if(Number.isFinite(item[k]))out[k]=Math.min(r.max,Math.max(r.min,item[k]));
  for(const k of ['panX','panY'])if(k in out&&Number.isFinite(item[k]))out[k]=item[k];
  for(const [k,c] of Object.entries(CHOICES))if(Object.hasOwn(c.o,String(item[k])))out[k]=typeof DEFAULTS[k]==='number'?Number(item[k]):item[k];
  for(const t of TOGGLES)if(typeof item[t.k]==='boolean')out[t.k]=item[t.k];for(const t of TEXTS)if(typeof item[t.k]==='string')out[t.k]=item[t.k].slice(0,40);
  for(const [k,m] of Object.entries(COLORS)){const c=[item[k]].flat();if(c.length>=1&&c.length<=m&&c.every(x=>typeof x==='string'&&normalizeHex(x)))out[k]=m===1?normalizeHex(c[0]):c.map(normalizeHex)}
  for(const [k,p] of Object.entries(POINTS))if(Array.isArray(item[k])&&item[k].length<=p.max&&item[k].every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)))out[k]=item[k];
  if(Object.hasOwn(SIZES,String(item.frameSize)))out.frameSize=item.frameSize;if(Object.hasOwn(cfg.looks,String(item.look)))out.look=item.look;if(Number.isInteger(item.seed))out.seed=item.seed;if(typeof item.endless==='boolean')out.endless=item.endless;out.lite=state.lite;return out;
 }
 function renderFavs(){
  const list=loadFavs();$('fav-count').textContent=`${list.length} / ${FAV_MAX}`;$('favs').replaceChildren(...list.map((raw,i)=>{
   const it=clean(raw),row=document.createElement('div'),a=document.createElement('button'),d=document.createElement('button');row.className='k-fav';a.type=d.type='button';a.append(swatch([it.colors||lookColors(it.look)].flat()),`${cfg.looks[it.look][0]}・シード ${it.seed}`);
   a.onclick=()=>{if(busy())return;const v=clean(raw);if(v.frameSize!==state.frameSize){const pts={};for(const k in POINTS)pts[k]=v[k];state.frameSize=v.frameSize;applySize();Object.assign(v,pts)}frame=0;needReset=true;set(v);toast('お気に入りを復元しました')};
   d.textContent='×';d.setAttribute('aria-label',`${i+1}番目のお気に入りを削除`);d.onclick=()=>{const l=loadFavs();l.splice(i,1);saveFavs(l);renderFavs()};row.append(a,d);return row}));
 }
 $('save-fav').onclick=()=>{const l=loadFavs();if(l.length>=FAV_MAX){toast(`保存できるのは${FAV_MAX}件までです`);return}const {output,...v}=state;l.unshift(structuredClone(v));if(saveFavs(l)){renderFavs();toast('お気に入りに保存しました')}};

 // ---- 描画ループ ----
 const [bw,bh]=api.size;void bw;void bh;updateShape();cfg.init?.(api,state,set);ready=true;refresh();renderFavs();
 let last=performance.now(),acc=0,preparing=false;
 function loop(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(!failed&&engine&&!sequence&&!preparing){
   try{
    if(!studio.active()){
     if(wasRecording){wasRecording=false;exporting=false}
     if(!paused){if(stateful){acc=Math.min(acc+dt*FPS,2);if(acc>=1){acc=Math.min(acc-1,1);advance(1)}}else advance(player.playing()?0:dt*FPS);
      if(player.playing()&&track){const t=player.time()*FPS;if(!stateful)frame=t%api.total();dirty=true}}
     if(dirty){if(cfg.prepare){preparing=true;Promise.resolve(cfg.prepare(frame,api,state,false)).catch(()=>{}).then(()=>{preparing=false;try{if(!studio.active()&&!sequence&&!failed)draw()}catch(e){fail(e);studio.refresh()}})}else draw()}
    }else wasRecording=true;
   }catch(e){fail(e);studio.refresh()}
  }
  requestAnimationFrame(loop);
 }
 if(!window.__still)requestAnimationFrame(loop);
 // 動作確認用の入口
 window.__tool={state,set,api,applyLook,draw:(f,out,alpha)=>{frame=f;draw(true,out||state.output,alpha)},reset(){needReset=true;frame=0},studio,failed:()=>failed,looks:lookIds};
 return window.__tool;
}
