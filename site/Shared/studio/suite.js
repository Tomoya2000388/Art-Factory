// Art Factory Studio V2：After Effectsに近い制作画面を丸ごと用意する。作品（または作品群の部品）側は、
// 「設定の一覧」と「1フレームの計算・描画」だけを渡す。使い方は docs/studio.md の「Studio V2」を参照。
import {createStudio,bindPalette,isShortcut,normalizeHex} from './studio.js?v=20261228-3';
import {createKeyframes,shownNo,formerNo,parseTime,timecode,same,sanitize,MAX_FRAMES} from './keyframes.js?v=20261231-14';
import {createTransport} from './transport.js?v=20261231-14';
import {h,ask,dialog,hotNumber,createMenuBar,openMenu,createEditing,createControls,createTimeline,createSplitters,createTabs} from './timeline.js?v=20261231-14';
import {arrangeGroups,arrangePane,placeBlock} from './panel-order.js?v=20261231-14';
import {createPreviewScale} from './preview-scale.js?v=20261231-14';
import {makeZip} from './zip.js?v=20261229-3';
// 作品一覧。指で使う端末からは、その端末用の一覧へ戻す（分け方は入口の entrance.js と同じ）
const HOME=new URL(`../../Tools/${!matchMedia('(pointer:coarse)').matches?'desktop':Math.min(screen.width,screen.height)<600?'phone':'tablet'}/`,import.meta.url).href;
export {h,ask,dialog,timecode,parseTime,normalizeHex,sanitize};
export const FPS=30;
const $=id=>document.getElementById(id);
export const download=(blob,name)=>{const url=URL.createObjectURL(blob),a=h('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)};
export const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-');
export function swatch(colors){const c=[colors].flat().filter(Boolean),s=h('span',{class:'v2-dot'});s.style.background=c.length>1?`linear-gradient(135deg,${c})`:c[0]||'#888';return s}
export const BACKGROUNDS=[['黒','#000000'],['グリーン','#00FF00'],['標準GB','#00B140'],['ブルー','#0000FF']];

// ---------- 設定の書き方 ----------
// value（初期値）を省くと、作品のstateに入っている値を使う。when(values)がfalseの間は、使わない項目として隠す
const nice=v=>{const p=10**Math.floor(Math.log10(v));return +((v/p>=5?5:v/p>=2?2:1)*p).toPrecision(1)};
// 作品側の表示関数から、入力のしかた（%かどうか・整数かどうか）を決める
const SMOOTH=/°|秒|px|BPM|%|x$/;
export const P={
 range(id,label,min,max,step,o={}){
  const f=o.format,shown=f?String(f(min+(max-min)*.37)):'',whole=Number.isInteger(step)&&Number.isInteger(min);
  const type=o.type||(whole&&!SMOOTH.test(shown)?'int':'number'),percent=o.percent??(!!f&&!whole&&/^[+-]?\d+%$/.test(String(f(.5)))&&parseFloat(f(.5))===50);
  const raw=(max-min)/300,digits=Math.max(0,Math.ceil(-Math.log10(step)-1e-9));
  return {id,label,min,max,soft:[min,max],step,digits,...o,type,percent,scrub:percent?1:type==='int'?Math.max(.05,Math.min(1,nice(raw))):Math.min(step,nice(raw)),format:f};
 },
 choice:(id,label,options,o={})=>({id,label,type:'enum',options:Array.isArray(options)?options:Object.entries(options),...o}),
 toggle:(id,label,o={})=>({id,label,type:'bool',...o}),
 colors:(id,label,max=6,o={})=>({id,label,type:'colors',max,...o}),
 color:(id,label,o={})=>({id,label,type:'color',...o}),
 text:(id,label,max=200,o={})=>({id,label,type:'text',max,...o}),
 seed:(id='seed',label='シード（ばらつき方）',o={})=>({id,label,type:'seed',min:0,max:999999,hint:'キーを打つと、その時刻から別のばらつき方になります',...o}),
 // 位置合わせの角度・平行移動など、スライダーのない数値
 number:(id,label,min,max,step,o={})=>P.range(id,label,min,max,step,o),
 vec:(id,label,labels,min,max,o={})=>({id,label,type:'vec',labels,min,max,step:.01,digits:2,scrub:.02,...o}),
 points:(id,label,o={})=>({id,label,type:'points',...o}),
 // 画面には出さず、保存と取り消しだけを行う値
 data:(id,o={})=>({id,label:o.label||id,type:'data',static:true,...o})
};

// ---------- 画面の骨組み ----------
// canvasは suite.canvas。作品の画像・見本などの操作は suite.block() で左のパネルに置く
export function createSuite({no,title,links=[],canvasId='canvas'}){
 const css=(name,version)=>{if(!document.querySelector(`link[href*="studio/${name}"]`))document.head.append(h('link',{rel:'stylesheet',href:new URL(`./${name}?v=${version}`,import.meta.url).href}))};
 css('studio.css','20261228-3');css('timeline.css','20261231-12');
 if(!document.querySelector('link[rel=icon]'))document.head.append(h('link',{rel:'icon',type:'image/svg+xml',href:new URL('../logo/favicon.svg',import.meta.url).href}));
 document.title=`${title} | Art Factory`;document.body.className='af-studio af-v2';document.body.dataset.mobile='time';
 document.body.innerHTML=`<header class="v2-bar"><a class="v2-brand" href="${HOME}" title="作品一覧へ戻る"><span></span> <small>No.${shownNo(no)}</small></a><nav id="menubar" class="v2-menubar" aria-label="メニュー"></nav>
<div class="v2-bar-right"><span class="v2-codec-wrap"><span id="af-codec" class="af-codec">MP4 · 確認中</span></span><button id="save-project" type="button">保存</button><button id="af-full" type="button">全画面 <span class="af-key">F</span></button><button id="go-export" class="main" type="button">書き出し</button></div></header>
<aside class="v2-panel v2-left" id="left"><div class="v2-tabs" role="tablist"><button type="button" role="tab" data-tab="presets">プリセット</button><button type="button" role="tab" data-tab="project">素材・プロジェクト</button></div>
<div class="v2-pane" data-pane="presets"></div><div class="v2-pane" data-pane="project" hidden></div></aside>
<div id="split-left" class="v2-split" title="ドラッグで幅を変更、ダブルクリックで戻す"></div>
<main class="v2-panel v2-comp"><div class="v2-tabs"><span id="v2-comp-name"></span></div>
<div id="af-stage" class="af-stage"><div id="af-preview" class="af-preview"><canvas id="${canvasId}" width="1920" height="1080"></canvas>
<div id="v2-guide" class="v2-guide" hidden><i><span>ACTION 90%</span></i><i><span>TITLE 80%</span></i><b></b></div><div id="v2-busy" class="v2-busy" hidden></div>
<div id="v2-toast" class="af-hint v2-toast" role="status"></div><div id="v2-error" class="af-overlay" hidden><h2>描画を開始できませんでした</h2><p id="v2-error-text"></p></div></div></div>
<div class="v2-compbar" id="compbar"><select id="v2-zoom" aria-label="表示倍率"><option value="">全体表示</option><option value=".5">50%</option><option value="1">100%</option></select><select id="v2-quality" aria-label="プレビューの画質" title="プレビューの画質：下げると動きが軽くなります。書き出しとPNG保存は、いつもフル画質です"><option value="1">フル画質</option><option value=".5">1/2画質</option><option value=".25">1/4画質</option></select><select id="v2-output" aria-label="出力する素材" hidden></select><button id="v2-guide-toggle" type="button">セーフ枠</button><button id="v2-png" type="button">PNG</button><button id="v2-alpha" type="button">透過PNG</button><span class="v2-info"></span></div></main>
<div id="split-right" class="v2-split" title="ドラッグで幅を変更、ダブルクリックで戻す"></div>
<aside class="v2-panel v2-right"><div class="v2-tabs"><span>エフェクトコントロール</span></div><p id="v2-warning" class="v2-warn" role="status" hidden></p><div id="controls" class="v2-pane"></div></aside>
<div id="split-time" class="v2-split" title="ドラッグで高さを変更、ダブルクリックで戻す"></div>
<section class="v2-panel v2-time" id="time"><div class="v2-tabs" role="tablist"><button type="button" role="tab" data-tab="timeline">タイムライン</button><button type="button" role="tab" data-tab="render">レンダーキュー</button></div>
<div data-pane="timeline" id="timeline" class="v2-panel" style="flex:1"><div class="tl-bar" id="tl-bar"></div></div>
<div class="v2-pane" data-pane="render" hidden><div id="af-console" class="af-console" aria-label="レンダーキュー">
<section class="af-rec"><div class="af-rec-heading">MP4書き出し <span id="af-state" class="af-badge" role="status">CHECKING</span></div><div class="af-clock"><div><small>書き出し済み（秒）</small><output id="af-time" class="af-time">00.00</output></div><div class="af-spec"><span id="v2-size">1920 × 1080</span><span>30 FPS / MP4</span></div></div><button id="af-record" class="af-record" type="button" disabled>● 書き出し</button><p id="af-status" class="af-status" role="status"></p></section>
<section><dl class="v2-list"><dt>範囲</dt><dd id="v2-range"></dd><dt>形式</dt><dd>H.264 / MP4・音なし</dd></dl>
<div class="v2-stack" id="v2-render" style="margin-top:10px"><button id="v2-fresh" type="button"></button><button id="v2-loop" type="button" hidden>1周ぶんをMP4で書き出す</button><button id="v2-sequence" type="button"></button></div>
<p class="v2-help">1コマずつ計算して書き出すため、PCが重くてもコマ落ちしません。同じ範囲を「通常」と「白黒マット」で2本書き出すと、動きがぴったりそろい、編集ソフトのルミナンスマットで透過合成できます。透過PNG連番は、After Effectsにそのまま重ねられます。書き出し中はこのタブを表示したままにしてください。</p></section>
</div></div></section>
<nav class="v2-mobile-tabs" id="mobile" aria-label="画面の切り替え"><button type="button" data-go="time">タイムライン</button><button type="button" data-go="right">設定</button><button type="button" data-go="left">見本・素材</button></nav>`;
 document.querySelector('.v2-brand span').append(h('img',{src:new URL('../logo/horizontal.svg',import.meta.url).href,alt:'Art Factory',width:106,height:18}),title.toUpperCase());$('v2-comp-name').textContent=`コンポジション：${title}`;document.querySelector('[data-tab=timeline]').textContent=`タイムライン：${title}`;
 const canvas=$(canvasId);canvas.setAttribute('aria-label',`${title}のプレビュー`);
 const scaler=createPreviewScale(canvas);// 作品が canvas を使い始める前に入れる
 let failed=false,toastTimer=0,onFail=()=>{};
 const pane=id=>document.querySelector(`[data-pane="${id}"]`);
 const suite={
  no,title,canvas,h,scaler,preview:$('af-preview'),stage:$('af-stage'),compbar:$('compbar'),console:$('af-console'),
  get failed(){return failed},
  toast(text){const e=$('v2-toast');e.textContent=text;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.style.opacity=0},3500)},
  fail(e){if(failed)return;console.error(e);failed=true;$('v2-error').hidden=false;$('v2-error-text').textContent=(e?.message||String(e)).slice(0,400)+'\nブラウザのハードウェアアクセラレーション（WebGL）を有効にして、再読み込みしてください。';onFail()},
  // 左のパネルに、見出し付きのまとまりを足す。tab: 'project'（素材）か 'presets'
  block(tab,title,...nodes){const b=h('div',{class:'v2-block'},title?h('h3',{},...[title].flat()):null,...nodes.flat());suite.placed?placeBlock(pane(tab),b,tab):pane(tab).append(b);return b},
  pane,links,
  warn(text){$('v2-warning').hidden=!text;$('v2-warning').textContent=text||''}
 };
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();suite.fail(Error('描画が中断されました。'))});
 suite.start=o=>startSuite(suite,o,f=>{onFail=f});
 return suite;
}

/* start(o) に渡すもの（*は必須）
 *state     作品が読む設定のオブジェクト。設定の一覧にあるキーは、今のフレームの値を返すように置き換わる。
            作品側が state.x=… と書き込むと、画面の操作と同じ「編集」になる（キーがONなら、今のフレームにキーを打つ）
 *groups    [{id,label,items:[P.*で作った設定 | {el,show(values),update(values)}]}]
  params    画面に出さない設定（P.data など）
  samples   見本などの設定の例。スライダーの外の値を使っていれば、入力できる範囲を広げる
 *show(frame,{hq,alpha,values})   今の設定で描く。hqは書き出し用の画質、alphaは背景なし
  sim       true：前のコマの結果を使う作品。begin(frame) と advance(frame) を使う。save()/load(s) があれば、戻るシークが速くなる
  companion(changes)  同時に変えるべき設定を足す、guard(changes)→falseなら断る、remap(changes)→{id:値→値} すべてのキーの値を変換する（サイズ変更時の座標など）
  derive(values,frame)  補間した値に、音などの変化を足す
  rates     {id:'rate'|'period'} 「時刻×速さ」「時刻÷周期」の式で使う設定。速さにキーを打っても動きが飛ばないよう、平均の値にして渡す。
            wraps:true なら1周ごとに平均を取り直す（「1周あたり何回」の設定）
  changed(keys,values,stepping,frame)   値が変わった時。形の作り直しなどに使う。steppingは、計算を1コマ進める時の変化
  intercept(changes)→true  編集を作品側で済ませた時（クリップの総入れ替えなど）
  prepare(frame)  動画などの準備（書き出し前に待つ）。準備が要らなければfalseを返す
  upgrade(data)→data  以前の版で保存した設定ファイルを、今の形に直す
  follow(frame,playing)  再生中・停止中の動画や曲を合わせる
  size(values)→{width,height}、resize(w,h)、quality、file(values)→ファイル名、ready()
  cycle(values)→1周・1回のフレーム数（無ければInfinity）、duration 最初の尺
  outputs   {id:名前}  output という設定で切り替える
  looks     [{id,label,colors,node}]、look()→今のid、pick(id)、themes [{label,colors,change}]
  random/reseed/reset()  resetは戻したい値を返す、favorites {key,max,capture(),read(raw)→変更,label(v)→{text,colors}}
  keys(e)→処理したらtrue、refresh(values)  画面を直す時、menu 「ファイル」に足す項目、media()→選び直しが要る素材の名前  */
function startSuite(suite,o,setFail){
 const {canvas,toast,fail,no,title}=suite,{state}=o;
 let hq=false,alpha=false,fresh=false,guide=false,rec=null,exporting=false,sequence=null,ready=false,showAll=false,previous=null,forced=null,capture=null,rate=1,lastRate=null;

 // ---------- 設定 ----------
 o.groups=arrangeGroups(o.groups);
 const groups=o.groups.filter(Boolean).map((g,i)=>({id:g.id||'g'+i,label:g.label,open:g.open,extra:g.extra,params:g.items.filter(Boolean).map(it=>it.el?it:it.id)}));
 const params=[...o.groups.filter(Boolean).flatMap(g=>g.items).filter(p=>p&&!p.el),...(o.params||[])],byId=new Map;
 suite.params=params; // お気に入りの読み込み（start の途中）でも使うので、先に渡す
 if(o.outputs&&!params.some(p=>p.id==='output'))params.push(P.choice('output','出力する素材',o.outputs));
 for(const p of params){
  if(byId.has(p.id))throw Error('設定のIDが重複しています：'+p.id);byId.set(p.id,p);
  p.value=structuredClone(p.value??state[p.id]);
  for(const s of [state,...(o.samples||[])]){const v=s?.[p.id];if(typeof v==='number'&&p.min!==undefined){p.min=Math.min(p.min,v);p.max=Math.max(p.max,v);if(p.type==='int'&&!Number.isInteger(v))p.type='number'}
   if(p.type==='enum'&&v!==undefined&&!p.options.some(x=>String(x[0])===String(v)))p.options=[...p.options,[v,String(v)]]}
  if(p.type==='enum')p.options=p.options.map(([v,l])=>[typeof p.value==='number'&&v!==''&&Number.isFinite(+v)?+v:v,l]);
  if(p.type==='colors'&&!p.extra){
   // 色の追加・並べ替え・HEX入力（共通のパレット部品）
   const box=h('div',{class:'v2-extra'});let quiet=true,turn=0;p.extra=box;box.addEventListener('pointerdown',()=>{turn++},true);
   queueMicrotask(()=>{const b=bindPalette(box,{colors:kf.value(p.id,0),max:p.max,label:'色の追加・並べ替え',onChange:v=>{if(!quiet)edit({[p.id]:v},`palette-${p.id}#${turn}`)}});quiet=false;
    palettes.push(values=>{const v=values[p.id];if(b.get().join()===v.join()||box.contains(document.activeElement)&&document.activeElement.matches('input'))return;quiet=true;b.set(v);quiet=false})});
  }
  if(p.presets&&p.type==='color'&&!p.extra)p.extra=h('div',{class:'v2-extra'},h('div',{class:'v2-stack three'},...p.presets.map(([t,c])=>h('button',{text:t,onclick:()=>edit({[p.id]:c})}))));
  const v=sanitize(p,p.value);if(v===undefined)console.warn('初期値が使えません',p.id,p.value);else p.value=v;
 }
 const palettes=[],initial=Object.fromEntries(params.map(p=>[p.id,structuredClone(p.value)]));
 const cycle=v=>{const n=o.cycle?o.cycle(v):Infinity;return Number.isFinite(n)?Math.max(1,Math.min(MAX_FRAMES,Math.round(n))):Infinity};
 const first=cycle(initial),kf=createKeyframes({work:no,params,fps:FPS,durationFrames:first<Infinity?first:o.duration||300});

 // ---------- 作品が読む設定（state）を、今のフレームの値につなぐ ----------
 const raw=structuredClone(initial),applied={...raw},used=new Set(o.simIds||[]);let tracking=false,assigning=0,pending=null;
 for(const p of params)Object.defineProperty(state,p.id,{enumerable:true,configurable:true,
  get(){if(tracking)used.add(p.id);if(o.rates?.[p.id])lastRate=p.id;return raw[p.id]},
  set(v){raw[p.id]=v;if(assigning||tracking)return;if(!pending){pending={};queueMicrotask(flush)}pending[p.id]=v}});
 // 作品側の書き込み（プレビューのドラッグなど）をまとめて1回の編集にする
 let writeTag='',writeTime=0;
 function flush(){const c=pending;pending=null;if(!c)return;const now=performance.now();if(now-writeTime>500)writeTag='write#'+now;writeTime=now;if(edit(structuredClone(c),kf.gesture?null:writeTag)===false)transport.redraw()}
 // 速さ（rate）・周期（period）にキーがある時、0フレーム目からの積み重ね
 const sums=new Map;
 function sum(id,f){
  const track=kf.doc.tracks[id];let s=sums.get(id);if(!s||s.track!==track){s={track,list:[0]};sums.set(id,s)}
  const inv=o.rates[id]==='period';while(s.list.length<=f){const j=s.list.length-1,v=kf.value(id,j);s.list.push(s.list[j]+(inv?1/Math.max(1e-6,v):v))}return s.list[f];
 }
 const mean=(id,f)=>{const a=sum(id,f)/f;return o.rates[id]==='period'?1/a:a};
 function valuesAt(f){
  let v=kf.values(f);
  if(o.rates){const n=cycle(v);for(const id in o.rates)if(kf.isAnimated(id)&&byId.get(id)){if(n<Infinity&&(typeof o.wraps==='function'?o.wraps(v):o.wraps)){const c=Math.floor(f/n)*n;if(f>c){const a=(sum(id,f)-sum(id,c))/(f-c);v[id]=o.rates[id]==='period'?1/a:a}continue}
   const at=n<Infinity&&o.seamless?.(v)?n:f;if(at>0)v[id]=mean(id,Math.round(at))}}
  const r=o.derive?o.derive(v,f)||v:v;return forced?Object.assign(r,forced):r;
 }
 // ループの中で、直前に読んだ速さの積み重ねが何割まで進んだか（0〜1）。キーが無ければ f/n
 function progress(f,n){const id=lastRate;lastRate=null;if(!id||!kf.isAnimated(id)||!Number.isInteger(n))return f/n;const all=sum(id,n),k=Math.floor(f),a=sum(id,k),b=k<n?sum(id,k+1):a;return all?(a+(b-a)*(f-k))/all:f/n}
 function assign(v,stepping=false,f=0){
  assigning++;const keys=[];
  try{for(const p of params){const x=v[p.id];raw[p.id]=x;if(!same(applied[p.id],x)){applied[p.id]=x;keys.push(p.id)}}if(keys.length)applySize(keys);if(keys.length)o.changed?.(keys,v,stepping,f)}finally{assigning--}
 }
 // 作り直しが要る設定（idsの中）に、このフレームで値の変わるキーがあるか。途中で形を変える時の合図に使う
 const due=(ids,f)=>f>0&&ids.some(id=>{const t=kf.keys(id),i=t.findIndex(k=>k.frame===f);return i>0&&!same(t[i].value,t[i-1].value)});
 const guarded=run=>{assigning++;try{return run()}finally{assigning--}};
 const track=run=>{tracking=true;try{return run()}finally{tracking=false}};

 // ---------- 時間 ----------
 const canDraw=()=>!suite.failed&&(!o.ready||o.ready());
 let shown=-1;
 // 後から読み込みが終わる作品でも、描けるようになった時に書き出しボタンを押せるようにする
 let able=false;const checkAble=()=>{const v=ready&&canDraw();if(v!==able){able=v;studio.refresh()}};
 function show(values,f){checkAble();if(!canDraw())return;assign(values);shown=f;guarded(()=>o.show(f,{hq,alpha,values}))}
 const transport=createTransport({kf,stateless:!o.sim,simIds:()=>used,
  sim:{
   begin(){if(canDraw()){assign(valuesAt(0));guarded(()=>track(()=>o.begin(0)))}},
   advance(_,f){if(canDraw()){assign(valuesAt(f),true,f);guarded(()=>track(()=>o.advance(f)))}},
   show(_,f){show(valuesAt(f),f)},
   ...(o.save?{save:()=>o.save(),load(s,_){guarded(()=>o.load(s))}}:{})
  },
  onFrame(f){o.follow?.(f,transport.playing&&!rec);schedule()},
  onBusy(on,p){$('v2-busy').hidden=!on;$('v2-busy').textContent=`計算中 ${Math.round(p*100)}%`},
  onPlay(on,f){o.follow?.(f,on,true);if(!on)settle();schedule()},
  onError(e){fail(e);studio.refresh()},
  fence:()=>suite.scaler.fence(),tune:ms=>tune(ms)
 });
 // 止まっている時は、動画などをそのフレームに正確に合わせて描き直す
 let settling=0;
 function settle(){
  if(!o.prepare)return;clearTimeout(settling);
  settling=setTimeout(async()=>{if(kf.gesture){settle();return}const f=transport.frame;if(transport.playing||rec||sequence)return;if(await o.prepare(f)===false)return;if(f===transport.frame&&!transport.playing&&!rec)transport.redraw()},60);
 }
 async function exact(f){if(o.prepare)await o.prepare(f);return transport.goto(f)}

 // ---------- 編集 ----------
 const now=id=>kf.value(id,transport.frame);
 const lengthFor=c=>{
  const v=kf.values(transport.frame),a=cycle(v),b=cycle({...v,...c});
  // 尺を自分で変えていない間は、1周・1回の長さに尺を合わせる
  if(a===b||b===Infinity||kf.keysBeyond(b))return 0;return a===Infinity?(kf.doc.durationFrames===300?b:0):kf.duration===a?b:0;
 };
 const editing=createEditing({kf,transport,toast,length:lengthFor,guard:c=>o.guard?.(c)!==false,companion:c=>o.companion?.(c)||{},remap:c=>o.remap?.(c)||null});
 function edit(c,tag=null){if(busy()){toast('書き出しが終わってから操作してください');return false}return o.intercept?.(c,tag)?true:editing.edit(c,tag)}
 const busy=()=>!!rec||!!sequence||studio.active();
 const hidden=(id,values)=>{if(showAll)return false;const p=byId.get(id);return !!p.when&&!p.when(values)};
 const inactive=(id,values)=>{const p=byId.get(id);return !!p.when&&!p.when(values)||!!o.inactive?.(id,values)};

 // ---------- 部品 ----------
 const controls=createControls({root:$('controls'),editing,groups,title,inactive,hidden,buttons:[h('button',{text:'リセット',title:'すべての設定を初期値に戻す',onclick:()=>void reset()})]});
 const timeline=createTimeline({root:$('timeline'),editing,groups,layer:title,inactive,hidden,onSelect:()=>schedule()});
 const icon=d=>{const b=h('span');b.innerHTML=`<svg viewBox="0 0 14 14" aria-hidden="true"><path d="${d}"/></svg>`;return b.firstChild};
 const PLAY='M3 1.5v11l9.5-5.5z',STOP='M2.5 2.5h9v9h-9z';
 const seek=f=>{transport.stop();return transport.seek(f).then(ok=>{if(ok)settle();return ok})};
 const btn=(label,d,run,cls='')=>h('button',{title:label,'aria-label':label,class:cls,onclick:run},icon(d));
 const text=(label,run,tip=label)=>h('button',{text:label,title:tip,onclick:run});
 const time=(label,set,show,unit,cls='')=>hotNumber({label,cls,scrub:false,show,get:show,set:v=>set(v),parse:t=>parseTime(t,unit,FPS)});
 const nowFields=[time('現在の時間',seek,()=>timecode(transport.frame),'f','v2-tc'),time('現在のフレーム',seek,()=>transport.frame+'f','f'),time('現在の秒',seek,()=>(transport.frame/FPS).toFixed(2)+'秒','s')];
 const lenFields=[time('尺（秒）',editing.setDuration,()=>(kf.duration/FPS).toFixed(2)+'秒','s'),time('尺（フレーム）',editing.setDuration,()=>kf.duration+'f','f')];
 const playBtn=btn('再生/停止（Space）',PLAY,()=>transport.toggle(),'play');
 const loopBtn=btn('ワークエリアを繰り返し再生','M4 3h6a3 3 0 0 1 3 3v1h-1.6V6A1.4 1.4 0 0 0 10 4.6H4v1.9L.9 3.8 4 1zM10 11H4a3 3 0 0 1-3-3V7h1.6v1A1.4 1.4 0 0 0 4 9.4h6V7.5l3.1 2.7L10 13z',()=>{transport.loop=!transport.loop;schedule()});
 const undoBtn=text('↶',()=>kf.undo(),'取り消し（'+timeline.undoKeys[0]+'）'),redoBtn=text('↷',()=>kf.redo(),'やり直し（'+timeline.undoKeys[1]+'）');
 const copyBtn=text('コピー',()=>timeline.copy()),pasteBtn=text('貼り付け',()=>timeline.paste(),'再生ヘッドの位置に貼り付け'),delBtn=text('削除',()=>timeline.remove(),'選んだキーフレームを削除（Delete / BackSpace）');
 const easeBtn=text('補間 ▾',function(){const r=this.getBoundingClientRect();openMenu(timeline.easeItems(),r.left,r.bottom,this)}),keyBtn=text('キー編集…',()=>void timeline.editKeys(),'選んだキーの時刻・値・補間を編集');
 const onlyBtn=text('キーありのみ',()=>{timeline.onlyKeys=!timeline.onlyKeys;schedule()},'キーフレームのある項目だけ表示（U）');
 $('tl-bar').append(
  h('div',{class:'tl-now'},nowFields[0].el,h('small',{},nowFields[1].el,nowFields[2].el)),
  h('div',{class:'tl-set'},btn('先頭へ','M2 2h1.8v10H2zM12.5 2v10L4.6 7z',()=>seek(0)),btn('1フレーム戻る','M9.5 2v10L3 7zM10.6 2h1.6v10h-1.6z',()=>seek(transport.frame-1)),playBtn,btn('1フレーム進む','M4.5 2v10L11 7zM1.8 2h1.6v10H1.8z',()=>seek(transport.frame+1)),btn('末尾へ','M10.2 2H12v10h-1.8zM1.5 2v10L9.4 7z',()=>seek(kf.duration-1)),loopBtn),
  h('div',{class:'tl-set'},undoBtn,redoBtn),
  h('div',{class:'tl-set'},copyBtn,pasteBtn,delBtn,easeBtn,keyBtn),
  h('div',{class:'tl-set'},onlyBtn,h('input',{type:'search',placeholder:'項目を検索','aria-label':'項目を検索',oninput(){timeline.query=this.value}})),
  h('div',{class:'tl-set'},h('span',{text:'尺'}),lenFields[0].el,lenFields[1].el));
 const setStart=f=>kf.setRange(Math.min(f,kf.range[1]-1),kf.range[1]),setEnd=f=>kf.setRange(kf.range[0],Math.max(f,kf.range[0]+1));
 const rangeFields=[time('ワークエリアの開始',setStart,()=>timecode(kf.range[0]),'f'),time('ワークエリアの終了',setEnd,()=>timecode(kf.range[1]),'f')],rangeInfo=h('span');
 $('timeline').append(h('div',{class:'tl-foot'},text('−',()=>timeline.zoom(.6),'縮小'),text('＋',()=>timeline.zoom(1/.6),'拡大'),text('全体表示',()=>timeline.fitAll()),
  h('span',{class:'gap',text:'ワークエリア'}),rangeFields[0].el,'–',rangeFields[1].el,rangeInfo,text('ここから',()=>setStart(transport.frame),'再生ヘッドの位置をワークエリアの開始にする'),text('ここまで',()=>setEnd(transport.frame+1),'再生ヘッドの位置までをワークエリアにする')));

 // ---------- 左のパネル：見本・配色・お気に入り・プロジェクト ----------
 const {presets,project}={presets:suite.pane('presets'),project:suite.pane('project')},tools=[];
 const lookButtons=new Map;
 if(o.looks?.length){
  const box=h('div',{class:o.looks[0].node?'v2-cards':'v2-stack'});
  o.looks.forEach((l,i)=>{if(l.group&&l.group!==o.looks[i-1]?.group)box.append(h('small',{class:'v2-sub',text:l.group}));const b=h('button',{class:l.node?'v2-card':'v2-look',title:[i<9?`キー ${i+1}`:'',l.hint].filter(Boolean).join('　'),onclick:()=>pick(l.id)},l.node||swatch(l.colors),h('span',{text:l.label}));lookButtons.set(l.id,b);box.append(b)});
  presets.prepend(h('div',{class:'v2-block'},h('h3',{},o.looksTitle||'見本から選ぶ',h('span',{class:'af-key',text:'1–9・V'})),box));
 }
 const themeButtons=[];
 if(o.themes?.length){
  const box=h('div',{class:'v2-themes'});for(const t of o.themes){const b=h('button',{title:t.label,'aria-label':t.label,onclick:()=>edit(structuredClone(t.change))},swatch(t.colors));themeButtons.push(b);box.append(b)}
  presets.append(h('div',{class:'v2-block'},h('h3',{},'配色プリセット',h('span',{class:'af-key',text:'C'})),box));
 }
 if(o.random)tools.push(h('button',{onclick:()=>random()},'おまかせ生成 ',h('span',{class:'af-key',text:'N'})));
 if(o.reseed)tools.push(h('button',{onclick:()=>reseed()},'シードを変える ',h('span',{class:'af-key',text:'S'})));
 tools.push(h('button',{onclick:()=>void reset()},'初期値に戻す ',h('span',{class:'af-key',text:'R'})));
 presets.append(h('div',{class:'v2-block'},h('h3',{text:'生成'}),h('div',{class:'v2-stack'},...tools)));
 // お気に入り（以前の画面と同じ保存場所を使う）
 const fav=o.favorites,favCount=h('output'),favBox=h('div',{class:'v2-stack'});
 const loadFavs=()=>{try{const v=JSON.parse(localStorage.getItem(fav.key)||(fav.former?localStorage.getItem(fav.former):null));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}};
 const saveFavs=l=>{try{localStorage.setItem(fav.key,JSON.stringify(l));return true}catch{toast('このブラウザには保存できませんでした');return false}};
 // 保存データが古い・壊れている場合も、使える値だけを取り出す
 const clean=v=>{const out={};for(const p of params){if(v[p.id]===undefined)continue;const x=sanitize(p,v[p.id]);if(x!==undefined)out[p.id]=x}return out};
 function favChange(v){const base={...structuredClone(initial),...(fav.base?.(v)||{})};for(const id of fav.skip||[])delete base[id];const c={...base,...clean(v)};delete c.output;return fav.read?.(v,c)||c}
 function showFavs(){
  const list=loadFavs();favCount.textContent=`${list.length} / ${fav.max||12}`;favBox.replaceChildren(...list.map((v,i)=>{
   const c=favChange(v),l=fav.label?.(v,c)||{text:'設定'};
   return h('div',{class:'v2-fav'},h('button',{onclick(){if(edit(favChange(v))!==false){replay();toast('お気に入りを復元しました')}}},swatch(l.colors),h('span',{},l.text,l.note?h('small',{text:l.note}):null)),h('button',{text:'×','aria-label':`${i+1}番目のお気に入りを削除`,onclick(){const n=loadFavs();n.splice(i,1);saveFavs(n);showFavs()}}))}));
 }
 if(fav){
  presets.append(h('div',{class:'v2-block'},h('h3',{},'お気に入り',favCount),h('div',{class:'v2-stack'},h('button',{text:'今の見た目を保存',onclick(){const l=loadFavs();if(l.length>=(fav.max||12)){toast(`保存できるのは${fav.max||12}件までです`);return}const v={...kf.values(transport.frame)};delete v.output;l.unshift(fav.write?.(v)||v);if(saveFavs(l)){showFavs();toast('お気に入りに保存しました')}}}),favBox),h('p',{class:'v2-help',text:'今のフレームの見た目を保存します。キーフレームごと残す時は、プロジェクトファイルに保存してください。'})));
  showFavs();
 }
 const file=h('input',{type:'file',accept:'.json,application/json',hidden:true,onchange(){void openProject(file.files[0]);file.value=''}}),recoverBtn=h('button',{text:'前回の作業を復元',hidden:true,style:'margin-top:4px;width:100%',onclick:()=>recover()});
 project.append(h('div',{class:'v2-block'},h('h3',{text:'プロジェクトファイル'}),h('div',{class:'v2-stack two'},h('button',{text:'開く…',onclick:()=>file.click()}),h('button',{text:'保存',onclick:()=>saveProject()})),recoverBtn,file,h('p',{class:'v2-help',text:'設定・キーフレーム・尺・ワークエリアを保存します。読み込んだ画像・動画・曲などは含まれないため、開いた後にもう一度選んでください。'})));
 if(suite.links.length)project.append(h('div',{class:'v2-block'},...suite.links.flatMap(([t,href])=>[h('a',{class:'af-link',href,text:t}),h('br')])));
 suite.placed=true;arrangePane(presets,'presets');arrangePane(project,'project');

 // ---------- パネルとメニュー ----------
 const showTime=createTabs($('time')),showLeft=createTabs($('left'));
 const splitters=createSplitters(document.documentElement,{'split-left':['--left-w','x',1,150,.35],'split-right':['--right-w','x',-1,250,.5],'split-time':['--timeline-h','y',-1,150,.75]},'artfactory_v2_layout');
 for(const b of $('mobile').children)b.onclick=()=>{document.body.dataset.mobile=b.dataset.go;schedule()};
 const goRender=()=>{showTime('render');document.body.dataset.mobile='time';schedule()};
 const outputIds=o.outputs?Object.keys(o.outputs):[];
 if(outputIds.length>1){const s=$('v2-output');s.hidden=false;s.append(...outputIds.map(id=>h('option',{value:id,text:o.outputs[id]})));s.onchange=()=>{s.blur();edit({output:s.value})}}
 createMenuBar($('menubar'),[
  ['ファイル',()=>[{label:'プロジェクトを開く…',run:()=>file.click()},{label:'プロジェクトを保存',run:saveProject},{label:'前回の作業を復元',disabled:!previous,run:recover},'-',...(o.menu?[...o.menu(),'-']:[]),{label:'今のフレームをPNGで保存',run:()=>void savePng()},{label:'透過PNGで保存',disabled:!o.alpha&&o.alpha!==undefined,run:()=>void savePng(true)},{label:'MP4・PNG連番を書き出す…',run:goRender},'-',...suite.links.map(([t,href])=>({label:t,run:()=>{location.href=href}})),{label:'作品一覧へ戻る',run:()=>{location.href=HOME}}]],
  ['編集',()=>[{label:'取り消し',hint:timeline.undoKeys[0],disabled:!kf.canUndo(),run:()=>kf.undo()},{label:'やり直し',hint:timeline.undoKeys[1],disabled:!kf.canRedo(),run:()=>kf.redo()},'-',{label:'キーフレームをコピー',disabled:!timeline.count,run:()=>timeline.copy()},{label:'キーフレームを貼り付け',disabled:!timeline.canPaste,run:()=>timeline.paste()},{label:'キーフレームを削除',hint:'Delete',disabled:!timeline.count,run:()=>timeline.remove()},{label:'すべてのキーフレームを選択',run:()=>timeline.selectAll()},'-',{label:'初期値に戻す',hint:'R',run:()=>void reset()}]],
  ['コンポジション',()=>[{label:'尺を変更…',run:()=>void durationDialog()},...(cycle(kf.values(transport.frame))<Infinity?[{label:'尺を1周（1回）の長さに合わせる',run:()=>void editing.setDuration(cycle(kf.values(transport.frame)))}]:[]),'-',{label:'ワークエリアの開始を再生ヘッドに',run:()=>setStart(transport.frame)},{label:'ワークエリアの終了を再生ヘッドに',run:()=>setEnd(transport.frame+1)},{label:'ワークエリアを全体に戻す',run:()=>kf.setRange(0,kf.duration)},'-',{label:'レンダーキューに表示',run:goRender}]],
  ['アニメーション',()=>[{label:'キーフレームを編集…',disabled:!timeline.count,run:()=>void timeline.editKeys()},'-',{label:'選んだキーの補間'},...timeline.easeItems(),'-',{label:'表示中の全項目にキーフレームを追加',run(){transport.stop();const v=kf.values(transport.frame);kf.addKeys(groups.flatMap(g=>g.params).filter(id=>typeof id==='string'&&!hidden(id,v)),transport.frame)}},{label:'キーのある項目すべてに追加',run(){transport.stop();kf.addKeys(params.map(p=>p.id).filter(kf.isAnimated),transport.frame)}},...(o.random?['-',{label:'おまかせ生成',hint:'N',run:random}]:[]),...(o.themes?.length?[{label:'次の配色',hint:'C',run:nextTheme}]:[])]],
  ['ビュー',()=>[{label:'再生/停止',hint:'Space / P',run:()=>transport.toggle()},{label:'先頭から再生',hint:'T',run:restart},{label:'1フレーム進む',run:()=>seek(transport.frame+1)},{label:'1フレーム戻る',run:()=>seek(transport.frame-1)},'-',...(o.views?[...o.views(),'-']:[]),{label:'セーフ枠',checked:guide,run:toggleGuide},...outputIds.map(id=>({label:'出力：'+o.outputs[id],checked:now('output')===id,run:()=>edit({output:id})})),{label:'全画面',hint:'F',run:()=>void studio.full()}]],
  ['ウィンドウ',()=>[{label:'今は使わない項目も表示',checked:showAll,run(){showAll=!showAll;schedule()}},{label:'キーフレームのある項目だけ表示',hint:'U',checked:timeline.onlyKeys,run(){timeline.onlyKeys=!timeline.onlyKeys;schedule()}},{label:'カテゴリをすべて閉じる',run:()=>timeline.foldAll(true)},{label:'カテゴリをすべて開く',run:()=>timeline.foldAll(false)},'-',{label:'タイムラインを拡大',run:()=>timeline.zoom(1/.6)},{label:'タイムラインを縮小',run:()=>timeline.zoom(.6)},{label:'タイムラインを全体表示',run:()=>timeline.fitAll()},'-',{label:'パネルの配置をリセット',run:()=>splitters.reset()}]]
 ]);

 // ---------- 表示の更新 ----------
 const press=(id,on)=>$(id).setAttribute('aria-pressed',String(!!on));
 let drawing=false;const seen={doc:null,playing:false,skipped:0};
 function schedule(){if(drawing)return;drawing=true;requestAnimationFrame(()=>{drawing=false;refresh()})}
 function refresh(){
  if(!ready)return;
  const v=kf.values(transport.frame),[a,b]=kf.range,loop=cycle(v);
  // 再生中で、設定にキーが無ければ、変わるのは時刻だけ。ほかの表示は時々だけ確かめ、描画に時間を回す
  const same=transport.playing&&seen.playing&&seen.doc===kf.doc&&!Object.keys(kf.doc.tracks).length;
  seen.playing=transport.playing;seen.doc=kf.doc;
  if(same&&++seen.skipped<10){timeline.head();for(const f of nowFields)f.update();o.refresh?.(v);return}
  seen.skipped=0;
  controls.update();timeline.update();for(const f of palettes)f(v);
  for(const f of [...nowFields,...lenFields,...rangeFields])f.update();
  const n=fresh?b:b-a,from=fresh?0:a;
  rangeInfo.textContent=`${b-a}f / ${((b-a)/FPS).toFixed(2)}秒`;
  $('v2-range').textContent=`${timecode(from)} – ${timecode(b)}（${n}フレーム / ${(n/FPS).toFixed(2)}秒）`;
  playBtn.querySelector('path').setAttribute('d',transport.playing?STOP:PLAY);playBtn.setAttribute('aria-pressed',String(transport.playing));loopBtn.setAttribute('aria-pressed',String(transport.loop));
  undoBtn.disabled=!kf.canUndo();redoBtn.disabled=!kf.canRedo();
  for(const x of [copyBtn,delBtn,easeBtn,keyBtn])x.disabled=!timeline.count;pasteBtn.disabled=!timeline.canPaste;
  onlyBtn.setAttribute('aria-pressed',String(timeline.onlyKeys));
  const look=o.look?.(v);for(const [id,x] of lookButtons)x.setAttribute('aria-pressed',String(id===look));
  const theme=themeOf(v);themeButtons.forEach((x,i)=>x.setAttribute('aria-pressed',String(i===theme)));
  if(outputIds.length>1&&$('v2-output').value!==v.output)$('v2-output').value=v.output;
  press('v2-guide-toggle',guide);$('v2-guide').hidden=!guide;
  press('v2-fresh',fresh);$('v2-fresh').textContent=`0フレーム目から書き出す：${fresh?'ON':'OFF'}`;
  $('v2-loop').hidden=loop===Infinity||loop===kf.duration;$('v2-loop').textContent=`1周ぶん（${(loop/FPS).toFixed(2)}秒）をMP4で書き出す`;
  $('v2-sequence').hidden=$('v2-alpha').hidden=o.alpha===false;$('v2-sequence').textContent=sequence?`中止する（${sequence.done} / ${sequence.total}）`:'同じ範囲を透過PNG連番（ZIP）で書き出す';
  for(const x of $('mobile').children)x.setAttribute('aria-selected',String(x.dataset.go===document.body.dataset.mobile));
  o.refresh?.(v);
 }

 // ---------- 大きさ ----------
 let width=0,height=0;
 function applySize(){
  const s=o.size?o.size(raw):{width:1920,height:1080};if(s.width===width&&s.height===height)return;
  width=s.width;height=s.height;
  if(o.resize)o.resize(width,height);else{canvas.width=width;canvas.height=height}
  suite.preview.style.setProperty('--ratio',width/height);$('v2-size').textContent=`${width} × ${height}`;document.querySelector('.v2-info').textContent=`${width}×${height} · 30fps`;zoom();
  if(ready){fitRate();studio.resize()}
 }
 const zoom=()=>{const k=+$('v2-zoom').value;if(k)suite.stage.style.setProperty('--zoom-w',width*k+'px');else suite.stage.style.removeProperty('--zoom-w')};
 $('v2-zoom').onchange=e=>{e.target.blur();zoom()};

 // ---------- プレビューの画質 ----------
 // 粗く描くのは見ている間だけ。書き出しとPNG保存の間（fine）は、必ずフルにする
 const QUALITY='artfactory_v2_quality',query=new URLSearchParams(location.search),fixed=query.has('bench')||query.has('ui');// 測定とタッチ版はフルのまま
 let quality=1,fine=false,ease=1;
 const redo=async()=>{if(o.sim)await transport.reload();else if(!transport.playing)await transport.seek(transport.frame)};
 async function rescale(){
  if(!suite.scaler.set(fine?1:Math.min(quality,ease))||!ready)return;
  await redo();
  // 作品が作り置きしている下絵が粗いままなら、すべての設定を渡し直して作り直してもらう
  if(suite.scaler.scale<1)return;
  if(transport.playing)await new Promise(r=>setTimeout(r,120));
  if(suite.scaler.blurred())await refill();
 }
 async function refill(){
  for(const id in applied)applied[id]=undefined;width=0;applySize();transport.redraw();
  for(let i=0;i<400&&!canDraw()&&!suite.failed;i++)await new Promise(r=>setTimeout(r,50));
  await redo();
 }
 // アダプティブ解像度（After Effectsと同じ）：値をドラッグしている間、描くのに時間がかかる作品だけ粗く描き、手を離したら選んだ画質に戻す
 // 前のコマの結果を使う作品（sim）と、粗い下絵を使い回す作品では、戻す時の計算が重いので行わない
 let adaptive=!fixed&&!o.sim,skip=0,easing=0;
 function tune(ms){
  if(!adaptive||fine||!ready)return;if(skip>0){skip--;return}
  const next=ms>120?.25:ms>30?Math.min(ease,ease<1&&ms>45?.25:.5):ease;
  if(next<ease&&next<quality){ease=next;skip=1;suite.scaler.set(Math.min(quality,ease));clearTimeout(easing);easing=setTimeout(relax,120)}
 }
 async function relax(){
  if(kf.gesture||busy()){easing=setTimeout(relax,80);return}
  easing=0;ease=1;skip=0;if(!suite.scaler.set(fine?1:quality))return;transport.redraw();
  if(suite.scaler.scale===1&&suite.scaler.blurred()){adaptive=false;await refill()}
 }
 async function setFine(on){fine=on;await rescale()}
 function setQuality(q){quality=[1,.5,.25].includes(q)&&!fixed?q:1;$('v2-quality').value=String(quality).replace('0.','.');if(!busy())void rescale()}
 $('v2-quality').hidden=fixed;
 $('v2-quality').onchange=e=>{const q=+e.target.value;e.target.blur();if(busy()){e.target.value=String(quality).replace('0.','.');toast('書き出しが終わってから切り替えてください');return}setQuality(q);try{localStorage.setItem(QUALITY,q)}catch{}};

 // ---------- 書き出し（共通モジュール） ----------
 // 共通モジュールの上限（256MiB）に収まるよう、長い映像だけビットレートを下げる
 const area=()=>Math.max(1,width*height/(1920*1080));
 function fitRate(){const q=o.quality||1,sec=Math.max(kf.range[1],cycle(kf.values(0))<Infinity?cycle(kf.values(0)):0)/FPS,next=Math.min(q,Math.max(.1,Math.round(256*1024*1024*8*.85/(8e6*area()*sec)*20)/20));if(next===rate||busy())return false;const low=next<q&&next<rate;rate=next;if(low)toast(`長い映像のため、画質を約${Math.round(rate*area()*8)}Mbpsに調整します`);return true}
 rate=o.quality||1;
 const name=()=>{const v=kf.values(transport.frame);return (o.file?o.file(v):title.replace(/\s+/g,''))+(v.output&&v.output!=='normal'?'-'+v.output:'')};
 const studio=createStudio({
  canvas,quality:{valueOf:()=>rate},size:()=>({width:width||1920,height:height||1080}),
  filename:{toString:()=>name()+(rec?.loop?`-loop${+(rec.count/FPS).toFixed(2)}s`:'')},
  canRecord:()=>ready&&canDraw()&&!sequence,
  onSave(blob,n,info){if(!capture){info.download(blob,n);return}const c=capture;capture=null;info.complete?c.ok(blob):c.no(Error('書き出しが途中で止まりました。'))},
  frameLimit(){
   const [a,b]=kf.range;rec=exporting?{start:0,count:cycle(kf.values(transport.frame)),loop:true}:{start:fresh?0:a,count:fresh?b:b-a};
   rec.back=transport.frame;exporting=false;return rec.count;
  },
  // 範囲の先頭まで計算してから、必ず1コマずつ進める
  async prepareFrame(i){
   if(!i){lock(true);await setFine(true);await lead(rec.start)}
   if(!await exact(rec.start+i)&&studio.active()&&!suite.failed)throw Error('描画の準備が中断されました。');
   if(suite.failed)throw Error('描画が中断されました。');
  }
 });
 setFail(()=>studio.refresh());
 // 動画を取り込みながら計算する作品は、途中から書き出す時も0フレーム目から1コマずつ進める
 async function lead(start){if(o.sim&&o.prepare&&start>0&&o.exactMedia?.()){transport.reload();for(let f=0;f<start&&(rec||sequence);f++)await exact(f)}}
 function lock(on){transport.stop();hq=on;if(on)kf.locked=true;else kf.locked=false;document.body.classList.toggle('v2-locked',on);o.locked?.(on)}
 function release(back){rec=null;lock(false);void setFine(false);void seek(Math.min(kf.duration-1,back));schedule()}
 new MutationObserver(()=>{
  // Spaceは再生に使うため、共通モジュールのボタン表示を書き出し用に直す
  const b=$('af-record');b.textContent=studio.active()?(b.disabled?'保存中…':'■ 中止してここまでを保存'):'● 書き出し開始';
  if(rec&&!studio.active())release(rec.back);
 }).observe($('af-console'),{attributes:true,attributeFilter:['data-state']});
 $('v2-loop').onclick=()=>{if(busy()||$('af-record').disabled){toast('今は書き出しを開始できません');return}exporting=true;studio.start();exporting=false};
 // 1回ぶんを録画し、保存せずにBlobで受け取る。changesは、その間だけ使う設定（出力する素材の切り替えなど）
 suite.film=changes=>new Promise((ok,no)=>{
  if(busy()||$('af-record').disabled){no(Error('今は書き出しを開始できません。'));return}
  const back=transport.frame;forced=changes||null;const mine=capture={ok,no};exporting=true;studio.start();exporting=false;
  const watch=setInterval(()=>{if(studio.active())return;clearInterval(watch);forced=null;void seek(back);setTimeout(()=>{if(capture===mine){capture=null;no(Error($('af-status').textContent||'書き出しに失敗しました。'))}},50)},60);
 }).finally(async()=>{while(busy())await new Promise(r=>setTimeout(r,20))});
 const blobOf=()=>new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('PNGを生成できませんでした。')),'image/png'));
 // 今のフレームを、書き出しと同じ画質で画像にする
 async function image(clear){const was=alpha;alpha=clear;hq=true;try{if(o.alphaBlob&&clear){show(valuesAt(shown),shown);return await o.alphaBlob()}show(valuesAt(shown),shown);return await blobOf()}finally{alpha=was;hq=!!rec||!!sequence}}
 async function savePng(clear=false){
  if(!canDraw())return;if(busy()){toast('書き出しを停止してから保存してください');return}
  try{transport.stop();await setFine(true);await transport.seek(transport.frame);if(o.prepare)await o.prepare(transport.frame);let blob;try{blob=await image(clear)}finally{await setFine(false)}transport.redraw();download(blob,`${name()}${clear?'-alpha':''}-${stamp()}.png`);toast(clear?'背景なしの透過PNGを保存しました':'今のフレームをPNGで保存しました')}catch(e){toast(e.message||'保存できませんでした')}
 }
 async function exportSequence(){
  if(sequence){sequence.stop=true;return}
  if(!canDraw()||busy()){toast('今は書き出しを開始できません');return}
  const [a,b]=kf.range,start=fresh?0:a,job=sequence={done:0,total:b-start,stop:false},back=transport.frame,files=[],base=name()+'-alpha';let bytes=0;
  lock(true);studio.refresh();studio.setStatus('');schedule();
  try{
   await setFine(true);
   await lead(start);
   for(let i=0;i<job.total&&!job.stop&&!suite.failed;i++){
    await exact(start+i);const blob=await image(true);bytes+=blob.size;files.push([`${base}/${base}_${String(i).padStart(5,'0')}.png`,blob]);
    if(bytes>3.5e9)throw Error('ZIPが大きくなりすぎるため中止しました。範囲を短くしてください。');
    job.done=i+1;schedule();await new Promise(r=>setTimeout(r));
   }
   if(suite.failed)throw Error('描画が中断されたため、書き出せませんでした。');
   if(job.stop)studio.setStatus('透過PNG連番の書き出しを中止しました。');
   else{studio.setStatus('ZIPにまとめています…');download(await makeZip(files),`${base}-${stamp()}.zip`);studio.setStatus(`${job.total}コマの透過PNG連番を保存しました（30fps）。`)}
  }catch(e){studio.setStatus(e.message||String(e))}
  sequence=null;release(back);studio.refresh();
 }
 $('v2-sequence').onclick=()=>void exportSequence();$('v2-png').onclick=()=>void savePng();$('v2-alpha').onclick=()=>void savePng(true);
 $('v2-fresh').onclick=()=>{fresh=!fresh;schedule()};$('v2-guide-toggle').onclick=toggleGuide;$('go-export').onclick=goRender;$('save-project').onclick=()=>saveProject();
 function toggleGuide(){guide=!guide;schedule()}
 async function durationDialog(){
  const input=h('input',{type:'text',value:timecode(kf.duration),autocomplete:'off',oninput(){const n=parseTime(input.value,'f',FPS);input.setCustomValidity(n>=1&&n<=MAX_FRAMES?'':'1フレーム〜10分の範囲で入力してください')}});
  if(await dialog('コンポジションの尺',[h('p',{text:'「10s」「300f」「00:00:10:00」のどの書き方でも入力できます。'}),h('div',{class:'v2-form'},h('label',{},h('span',{text:'尺'}),input))],[['キャンセル',false],['OK',true,'main']]))await editing.setDuration(parseTime(input.value,'f',FPS));
 }

 // ---------- プロジェクト ----------
 const AUTO=`artfactory_${no}_v2_autosave`;
 function saveProject(){download(new Blob([JSON.stringify({...kf.serialize(),media:o.media?.()||[],...(o.projectData?{extra:o.projectData()}:{})})],{type:'application/json'}),`${title.replace(/\s+/g,'')}-project-${stamp()}.json`);toast('プロジェクトを保存しました')}
 async function loadDoc(data,message){
  transport.stop();if(o.upgrade)data=o.upgrade(data);const skipped=kf.load(data);if(data.extra)await o.loadProject?.(data.extra);
  void seek(0);timeline.fitAll();const have=o.media?.()||[],need=(Array.isArray(data.media)?data.media:[]).filter(x=>typeof x==='string'&&!have.includes(x));
  toast(message+(need.length?`。${need.join('・').slice(0,120)}をもう一度選んでください`:'')+(skipped?`（読めなかった項目${skipped}個は飛ばしました）`:''));
 }
 async function openProject(f){
  if(!f)return;if(busy()){toast('書き出しを停止してから開いてください');return}
  try{let data;try{data=JSON.parse(await f.text())}catch{throw Error('設定ファイルを読み込めませんでした。')}
   // 以前の画面で書き出した設定ファイルも読む
   const old=data?.version!==2&&o.oldFile?.(data);if(old){if(edit(favChange(old))!==false){replay();toast('以前の画面の設定ファイルを読み込みました')}return}
   await loadDoc(data,'プロジェクトを開きました')}catch(e){toast(e.message)}
 }
 function recover(){if(!previous)return;const d=previous;previous=null;recoverBtn.hidden=true;loadDoc(d,'前回の作業を復元しました').catch(e=>toast(e.message))}
 try{previous=JSON.parse(localStorage.getItem(AUTO)||(formerNo(no)?localStorage.getItem(`artfactory_${formerNo(no)}_v2_autosave`):null))}catch{}
 recoverBtn.hidden=!previous;
 let autoTimer=0;
 kf.on(()=>{if(fitRate())studio.resize();schedule();settle();clearTimeout(autoTimer);autoTimer=setTimeout(()=>{try{localStorage.setItem(AUTO,JSON.stringify(kf.doc))}catch{}},700)});

 // ---------- 生成 ----------
 const themeOf=v=>(o.themes||[]).findIndex(t=>Object.entries(t.change).every(([k,x])=>same(v[k],x)));
 function nextTheme(){if(o.themes?.length)edit(structuredClone(o.themes[(themeOf(kf.values(transport.frame))+1)%o.themes.length].change))}
 function restart(){transport.stop();void transport.seek(kf.range[0]).then(ok=>{if(ok)void transport.play()})}
 // 計算を積み重ねる作品で、再生中に作り直した時は、頭から見せる
 function replay(){if(o.sim&&transport.playing)restart()}
 function pick(id){if(busy()){toast('書き出しが終わってから切り替えてください');return}o.pick(id);if(pending)flush();replay()}
 function random(){if(busy()||!o.random)return;o.random();if(pending)flush();replay()}
 function reseed(){if(busy())return;const s=1+Math.floor(Math.random()*99999);if(typeof o.reseed==='function')o.reseed(s);else edit({seed:s});if(pending)flush();toast(`シードを変えました（${now('seed')??s}）`);replay()}
 async function reset(){
  if(busy())return;const n=Object.values(kf.doc.tracks).reduce((s,k)=>s+k.length,0);
  if(n&&!await ask('初期値に戻しますか？',`すべての設定を初期値に戻し、キーフレーム${n}個を削除します。「取り消し」で元に戻せます。`,'初期値に戻す'))return;
  transport.stop();fresh=guide=false;const v=o.reset?.()||{};kf.reset(v,cycle({...initial,...v})<Infinity?cycle({...initial,...v}):0);schedule();toast('初期値に戻しました');
 }
 // Spaceは、After Effectsと同じ再生/停止。書き出し中だけは共通モジュールの停止操作に任せる
 addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||studio.active()||sequence||timeline.shortcut(e)||!isShortcut(e))return;
  const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code),looks=o.looks||[];
  if(e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();transport.toggle()}
  else if(o.keys?.(e));
  else if(n){if(looks[n[1]-1])pick(looks[n[1]-1].id)}
  else if(e.code==='KeyV'&&looks.length)pick(looks[(looks.findIndex(l=>l.id===o.look?.(kf.values(transport.frame)))+(e.shiftKey?-1:1)+looks.length)%looks.length].id);
  else if(e.code==='KeyC')nextTheme();else if(e.code==='KeyN')random();else if(e.code==='KeyS'&&o.reseed)reseed();else if(e.code==='KeyR')void reset();else if(e.code==='KeyT')restart();else if(e.code==='KeyP')transport.toggle();
  else if(e.code==='KeyM'&&outputIds.length>1)edit({output:outputIds[(outputIds.indexOf(now('output'))+1)%outputIds.length]});
 },true);

 Object.defineProperties(suite,Object.getOwnPropertyDescriptors({
  kf,transport,editing,timeline,studio,params,edit,busy,seek,restart,progress,due,showLeft,openProject,schedule,
  get frame(){return transport.frame},get playing(){return transport.playing},get exporting(){return !!rec||!!sequence},get width(){return width},get height(){return height},
  // 素材を読み込んだ時など、設定以外が変わった時に呼ぶ。計算を積み重ねる作品は最初から計算し直す
  reload:()=>transport.reload(),redraw(){if(transport.playing)return;transport.redraw()},settle,
  setQuality,setFine,get quality(){return quality},applySize(){applySize()},sizeChanged(){width=0;applySize()}
 }));
 window.__studio=suite;// 動作確認用の入口
 applySize();ready=true;studio.resize();
 try{setQuality(+localStorage.getItem(QUALITY)||1)}catch{}
 const still=new URLSearchParams(location.search).has('still');
 void seek(0).then(()=>{if(!still&&o.autoplay!==false&&canDraw())void transport.play()});
 schedule();return suite;
}
