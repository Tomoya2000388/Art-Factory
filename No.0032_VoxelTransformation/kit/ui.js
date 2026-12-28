// 設定の一覧から共通制作UIを組み立て、モデルの読み込み・再生・書き出し・お気に入りをまとめて扱う。
// 作品ごとの違い（設定・描画）は app.js 側にあり、ここには作品固有の処理を書かない。
import {createStudio,bindPalette,bindColor,isShortcut,normalizeHex} from '../../No.0000_Home/studio/studio.js?v=20261228-3';
import {createStage,THREE,FINISHES,COLOR_BY,CAMS,keyColor} from './stage.js';
import {loadFiles,bake,makeVat,FPS} from './model.js';
import {makeZip} from './zip.js';
export {FINISHES,COLOR_BY,FPS};

const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const SIZES={hd:[1920,1080,'1920×1080'],wide:[3840,1080,'3840×1080'],tall:[1080,1920,'1080×1920'],square:[1920,1920,'1920×1920'],uhd:[3840,2160,'3840×2160']};
const OUTPUTS={normal:'通常',matte:'白黒マット',depth:'奥行きマップ'};
export const fmt={x:v=>v.toFixed(2)+'x',f2:v=>v.toFixed(2),pct:v=>Math.round(v*100)+'%',deg:v=>v+'°',sec:v=>v+' 秒',px:v=>v+' px',int:v=>v.toLocaleString(),or0:(f,z='なし')=>v=>v?f(v):z,sign:v=>(v>0?'+':'')+v.toFixed(2)};
const BASE={
 model:'',clip:0,animSpeed:1,inPlace:false,seam:true,mScale:1,mRotX:0,mRotY:0,mRotZ:0,mX:0,mY:0,spin:0,
 camMode:'free',fov:32,shiftX:0,shiftY:0,autoCam:'off',camPeriod:12,camAmt:.4,cam:[0,0,15.4],target:[0,0,0],
 finish:0,bright:1,lightA:35,lightE:45,shadow:.7,colorBy:0,colors:['#4FD8FF','#7A5CFF','#FF4FB0'],accent:'#9FF3FF',background:'#000000',
 glow:.5,glowKey:.35,glowWide:.5,ca:0,play:'endless',loopSec:8,inSec:2,holdSec:4,outSec:2,outSize:'hd',seed:1,look:''};
// 見本を選んでも変えない設定（書き出し条件・モデルの置き方）
const KEEP=['background','play','loopSec','inSec','holdSec','outSec','outSize','seed'];

/* spec: {slug, defaults, looks, themes, sections, models:{id:{label,load}}, create(ctx)→engine, playLabels, hide:[…], models:null可}
   engine: {setModel?(baked,vat), change?(keys), frame(T,mode)→scene, total?(state), renderOpts?} */
export function createApp(spec){
 const DEF={...BASE,...spec.defaults},state={...structuredClone(DEF),output:'normal'};
 const LOOKS=spec.looks,THEMES=spec.themes||[],hide=new Set(spec.hide||[]),FAV_KEY=`artfactory_${spec.slug}_v1`,FAV_MAX=12;
 let stage=null,engine=null,failed=false,ready=false,paused=false,frame=0,dirty=true,exporting=false,sequence=null,guide=false,toastTimer=0;
 let baked=null,fileModel=null,modelBusy=false,vat=null,loadId=0;const cache=new Map;
 const toast=text=>{const e=$('toast');e.textContent=text;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.style.opacity=0},3500)};
 function fail(e){console.error(e);failed=true;$('error').hidden=false;$('error-text').textContent=(e?.message||String(e))+'\nブラウザのハードウェアアクセラレーション（WebGL）を有効にして、再読み込みしてください。'}

 // ---------- 時間 ----------
 const shift={};
 const total=()=>engine?.total?.(state)??(state.play==='loop'?Math.round(state.loopSec*FPS):state.play==='once'?Math.max(1,Math.round((state.inSec+state.holdSec+state.outSec)*FPS)):Infinity);
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 // 1コマぶんの時間の情報。cycle(速さ)は「何周したか」。ループ再生では1周で必ず元に戻る速さにそろえる
 function time(f){
  const n=total(),t=f/FPS,L=n/FPS,loop=state.play==='loop';
  const T={f,t,total:n,loop,L,p:n<Infinity?f/n:0,
   cycle(rate,key){if(!rate)return 0;if(loop){const c=Math.sign(rate)*Math.max(1,Math.round(Math.abs(rate)*L));return c*t/L}
    if(key){const s=shift[key]||={rate,o:0};if(s.rate!==rate){s.o+=(s.rate-rate)*t;s.rate=rate}return rate*t+s.o}return rate*t},
   // 登場→退場の進み具合。in: 0→1、out: 0→1
   in:1,out:0};
  if(state.play==='once'&&!engine?.total){T.in=state.inSec?clamp(t/state.inSec):1;const o=t-state.inSec-state.holdSec;T.out=state.outSec?clamp(o/state.outSec*(1+1/(state.outSec*FPS))):0}
  return T;
 }
 // モデルの動きのコマ位置
 function modelFrame(T,b=baked,speed=state.animSpeed){if(!b||!b.dur)return 0;return T.cycle(speed/b.dur,'anim')*b.F}
 const mUser=new THREE.Matrix4,qe=new THREE.Euler,qq=new THREE.Quaternion;
 function modelMatrix(T){
  qe.set(state.mRotX*Math.PI/180,state.mRotY*Math.PI/180+T.cycle(state.spin/60,'spin')*Math.PI*2,state.mRotZ*Math.PI/180,'YXZ');
  return mUser.compose(new THREE.Vector3(state.mX,state.mY,0),qq.setFromEuler(qe),new THREE.Vector3(state.mScale,state.mScale,state.mScale));
 }
 function draw(mode=state.output,f=frame){
  dirty=false;if(!engine||!engineReady())return;
  const T=time(f);stage.u.uM.value.copy(modelMatrix(T));stage.u.uTime.value=T.cycle(1/6.283185,'time')*Math.PI*2;
  const b=camB(),ct=b?.camera&&b.camDur?(b.dur?((T.cycle(state.animSpeed/b.dur,'anim')%1)+1)%1*b.camDur:((T.cycle(state.animSpeed/b.camDur,'anim')%1)+1)%1*b.camDur)*FPS:0;
  stage.placeCamera(state,T,b?.camera,ct);
  const scene=engine.frame(T,mode);stage.render(scene,state,mode,engine.renderOpts?.(T)||{});
  const n=T.total;if(n<Infinity){$('frame').value=Math.floor(f);$('frame-value').textContent=`${(f/FPS).toFixed(2)} / ${(n/FPS).toFixed(2)} 秒`}
 }
 const engineReady=()=>spec.models?!!baked:engine?.ready?.()!==false;
 const camB=()=>spec.models?baked:engine?.cameraModel?.()||null;
 const recording=()=>$('af-console').dataset.state==='recording';
 const busy=()=>studio.active()||!!sequence||modelBusy||!!engine?.isBusy?.();
 function advance(n){const t=total();frame+=n;if(frame>=t)frame%=t;dirty=true}
 function restart(){frame=0;for(const k in shift)delete shift[k];engine?.restart?.();dirty=true;if(paused){paused=false;refresh()}}

 // ---------- 録画（共通モジュール） ----------
 let wasRecording=false;
 const studio=createStudio({
  canvas:$('canvas'),filename:{toString:()=>`${spec.slug}-${state.look||'custom'}-${state.output==='normal'?state.background.slice(1):state.output}${state.play==='loop'&&exporting?'-loop':''}`},
  canRecord:()=>!!engine&&!failed&&!sequence&&engineReady()&&!modelBusy&&!engine.isBusy?.(),
  size:()=>({width:SIZES[state.outSize][0],height:SIZES[state.outSize][1]}),quality:1.8,
  frameLimit:()=>exporting?total():Infinity,
  // 録画は必ず最初のコマから始め、1コマ＝1/30秒で進める。PCが重くても動きはカクつかない
  beforeFrame(){if(failed)return;if(recording()){if(!wasRecording){wasRecording=true;restart()}else advance(1)}draw()}
 });

 // ---------- UIを組み立てる ----------
 const root=$('settings'),CTRL={},PALS={},notes=[];
 function section(title,items,id){const s=el('section','af-section');if(id)s.id=id;s.append(el('h2','af-section-title',title));for(const it of items)if(it)s.append(control(it));root.append(s);return s}
 function control(it){
  if(it instanceof Node)return it;
  if(it.range){
   const id=it.range,d=el('div','af-control'),l=el('label');l.htmlFor=id;l.append(it.label);const o=el('output');o.id=id+'-value';l.append(o);
   const i=el('input');Object.assign(i,{id,type:'range'});i.min=it.min;i.max=it.max;i.step=it.step;d.append(l,i);if(it.note)d.append(el('p','af-note',it.note));
   i.addEventListener('input',()=>set({[id]:Number(i.value)}));
   i.addEventListener('dblclick',()=>set({[id]:DEF[id]}));i.title='ダブルクリックで初期値に戻す';
   CTRL[id]={it,box:d,show(){i.value=state[id];o.textContent=(it.fmt||String)(state[id])}};return d;
  }
  if(it.choice){
   const id=it.choice,d=el('div','af-control'),g=el('div','kx-grid'),num=typeof DEF[id]==='number';if(it.label){const r=el('div','af-row',it.label);d.append(r)}else g.style.marginTop=0;g.style.setProperty('--cols',it.cols||3);
   for(const [v,label] of Object.entries(it.options)){const b=el('button','',label);b.type='button';b.dataset.v=v;b.onclick=()=>{if(it.lock&&busy()){toast('書き出しが終わってから切り替えてください');return}set({[id]:num?Number(v):v});if(it.restart)restart()};g.append(b)}
   d.append(g);const n=el('p','af-note');d.append(n);
   CTRL[id]={it,box:d,show(){for(const b of g.children)b.setAttribute('aria-pressed',String(b.dataset.v===String(state[id])));const t=typeof it.note==='function'?it.note(state):it.notes?.[state[id]]||it.note||'';n.textContent=t;n.hidden=!t}};return d;
  }
  if(it.toggle){
   const id=it.toggle,d=el('div','af-control'),b=el('button','kx-full');b.type='button';b.onclick=()=>set({[id]:!state[id]});d.append(b);if(it.note)d.append(el('p','af-note',it.note));
   CTRL[id]={it,box:d,show(){b.setAttribute('aria-pressed',String(state[id]));b.textContent=`${it.label}：${state[id]?'ON':'OFF'}`}};return d;
  }
  if(it.palette||it.color){
   const id=it.palette||it.color,d=el('div','af-control');d.id='pal-'+id;root.append(d);const cb=v=>{if(ready)set({[id]:v})};
   PALS[id]=it.palette?bindPalette(d,{colors:state[id],label:it.label,max:it.max||6,onChange:cb}):bindColor(d,{value:state[id],label:it.label,onChange:cb,presets:it.presets||[]});
   CTRL[id]={it,box:d,show(){}};return d;
  }
  if(it.buttons){const d=el('div','af-control');if(it.label)d.append(el('div','af-row',it.label));const g=el('div','kx-grid');g.style.setProperty('--cols',it.cols||it.buttons.length);if(!it.label)g.style.marginTop=0;for(const [label,fn,id,key] of it.buttons){const b=el('button','',label);if(key)b.append(' ',el('span','af-key',key));b.type='button';if(id)b.id=id;b.onclick=fn;g.append(b)}d.append(g);if(it.note)d.append(el('p','af-note',it.note));if(it.show)notes.push(()=>{d.hidden=!it.show(state)});return d}
  if(it.custom){const d=el('div','af-control');it.custom(d,app);if(it.show)notes.push(()=>{d.hidden=!it.show(state)});return d}
  return el('div');
 }
 const swatch=c=>{const s=el('span','kx-swatch');s.style.background=`linear-gradient(135deg,${c.length>1?c:[c[0],c[0]]})`;return s};
 const app={state,toast,get baked(){return baked},get stage(){return stage},refresh:()=>refresh(),set:c=>set(c),dirty(){dirty=true},busy,time,modelFrame,restart,el,
  invalidate(){dirty=true},fail};

 const lookIds=Object.keys(LOOKS);
 {
  const d=el('div','af-control'),r=el('div','af-row','見本 ');r.append(el('span','af-key','1–9・V'));const b=el('button','','おまかせ ');b.type='button';b.append(el('span','af-key','N'));b.onclick=()=>{if(!busy())random()};r.append(b);d.append(r);
  const g=el('div','kx-grid');g.style.setProperty('--cols',2);g.id='looks';
  lookIds.forEach((id,i)=>{const [label,ch]=LOOKS[id],x=el('button','kx-look');x.type='button';x.dataset.v=id;x.append(swatch(ch.colors||DEF.colors),label);if(i<9)x.title='キー '+(i+1);x.onclick=()=>pickLook(id);g.append(x)});d.append(g);section('見本から選ぶ',[d]);
 }
 // ---- モデル
 let modelInfo=null;
 if(spec.models){
  const pick=el('div','af-control');pick.append(el('div','af-row','見本のモデル'));const g=el('div','kx-grid');g.id='models';
  for(const [id,m] of Object.entries(spec.models)){const b=el('button','',m.label);b.type='button';b.dataset.v=id;b.onclick=()=>{if(!busy())set({model:id,clip:0})};g.append(b)}pick.append(g);
  const file=el('input');file.type='file';file.multiple=true;file.accept='.glb,.gltf,.bin,.fbx,.obj,.mtl,.blend,image/*';file.hidden=true;file.onchange=()=>{openFiles(file.files);file.value=''};
  const b=el('button','kx-full','3Dモデルを読み込む（GLB / FBX / OBJ）');b.type='button';b.id='open-model';b.style.marginTop='7px';b.onclick=()=>{if(!busy())file.click()};
  modelInfo=el('p','af-note');modelInfo.id='model-info';pick.append(b,file,modelInfo);
  const clipBox=el('div','af-control');clipBox.append(el('div','af-row','モデルの動き'));const cg=el('div','kx-grid');cg.style.setProperty('--cols',2);clipBox.append(cg);
  notes.push(()=>{clipBox.hidden=!baked||baked.clipNames.length<2;if(baked&&cg.dataset.of!==baked.clipNames.join('|')){cg.dataset.of=baked.clipNames.join('|');cg.replaceChildren(...baked.clipNames.map((n,i)=>{const b=el('button','',CLIPS[n]||n);b.type='button';b.dataset.v=i;b.onclick=()=>{if(!busy())set({clip:i})};return b}))}for(const b of cg.children)b.setAttribute('aria-pressed',String(+b.dataset.v===state.clip))});
  const moving=()=>!!baked?.dur;
  section(spec.modelTitle||'3Dモデル',[pick,clipBox,
   {range:'animSpeed',label:'動きの速さ',min:0,max:3,step:.05,fmt:fmt.or0(fmt.x,'停止'),show:moving},
   {toggle:'inPlace',label:'その場で動かす',note:'歩いて移動するモデルを、画面の中央に留めます。',show:moving},
   {toggle:'seam',label:'動きのつなぎ目をなじませる',show:moving},
   {range:'mScale',label:'モデルの大きさ',min:.2,max:3,step:.01,fmt:fmt.x},{range:'mRotY',label:'向き（左右）',min:-180,max:180,step:1,fmt:fmt.deg},{range:'mRotX',label:'向き（上下）',min:-180,max:180,step:1,fmt:fmt.deg},{range:'mRotZ',label:'傾き',min:-180,max:180,step:1,fmt:fmt.deg},
   {range:'mX',label:'左右の位置',min:-6,max:6,step:.02,fmt:fmt.sign},{range:'mY',label:'上下の位置',min:-4,max:4,step:.02,fmt:fmt.sign},{range:'spin',label:'自転（1分あたりの回転数）',min:-30,max:30,step:1,fmt:fmt.or0(v=>v+' 回','なし')}]);
 }
 for(const s of spec.sections)section(s.title,s.items);
 // ---- 仕上げ
 section('光・仕上げ',[
  hide.has('light')?null:{range:'lightA',label:'光の向き（左右）',min:-180,max:180,step:1,fmt:fmt.deg},hide.has('light')?null:{range:'lightE',label:'光の高さ',min:-10,max:89,step:1,fmt:fmt.deg},hide.has('light')||hide.has('shadow')?null:{range:'shadow',label:'影の濃さ',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},
  {range:'bright',label:'明るさ',min:.2,max:3,step:.05,fmt:fmt.f2},
  {range:'glow',label:'グロー（光のにじみ）',min:0,max:2,step:.05,fmt:fmt.or0(fmt.f2)},{range:'glowKey',label:'グローする明るさ',min:.05,max:1,step:.05,fmt:v=>v.toFixed(2)+' 以上',show:s=>s.glow>0},{range:'glowWide',label:'グローの広がり',min:0,max:1,step:.05,fmt:fmt.pct,show:s=>s.glow>0},
  {range:'ca',label:'色ずれ（端ほど強い）',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},
  el('p','af-note','グリーン・ブルー背景では、グローは形の内側だけに効きます。')]);
 // ---- 再生・書き出し
 const playOpts=spec.playLabels||{endless:'ずっと動く',loop:'ループ',once:'登場→退場'};
 section('再生・書き出し',[
  {choice:'play',label:'再生のしかた',options:playOpts,lock:true,restart:true,notes:spec.playNotes||{endless:'好きな長さで録画できます。',loop:'最後と最初がつながります。速さは1周の長さに合わせて自動でそろえます。',once:'現れてから消えるまでを1本の素材にします。'}},
  ...(spec.playItems||[{range:'loopSec',label:'1周の長さ',min:2,max:30,step:.5,fmt:fmt.sec,show:s=>s.play==='loop'},{range:'inSec',label:'登場の時間',min:0,max:10,step:.1,fmt:fmt.or0(fmt.sec),show:s=>s.play==='once'},{range:'holdSec',label:'見せる時間',min:0,max:20,step:.1,fmt:fmt.or0(fmt.sec),show:s=>s.play==='once'},{range:'outSec',label:'退場の時間',min:0,max:10,step:.1,fmt:fmt.or0(fmt.sec,'消えない'),show:s=>s.play==='once'}]),
  {custom:d=>{d.innerHTML='<label for="frame">再生位置<output id="frame-value"></output></label><input id="frame" type="range" min="0" max="300" step="1" value="0">'},show:()=>total()<Infinity},
  {buttons:[['最初から',()=>{if(!busy())restart()},'restart','T'],['',()=>{if(!busy()){paused=!paused;refresh()}},'pause']]},
  {buttons:[['',()=>{if(busy()||$('af-record').disabled){toast('今は書き出しを開始できません');return}exporting=true;studio.start();if(!studio.active())exporting=false},'mp4-export'],['',()=>seqExport(),'seq-export']],cols:1,note:'透過PNG連番は背景なしで、After EffectsやPremiere Proにそのまま重ねられます。',show:()=>total()<Infinity}]);
 // ---- 配色・背景
 const themeBox=THEMES.length?{custom:d=>{const r=el('div','af-row','配色プリセット ');r.append(el('span','af-key','C'));const g=el('div','kx-grid');g.id='themes';g.style.setProperty('--cols',6);THEMES.forEach(([name,colors],i)=>{const b=el('button');b.append(swatch(colors));b.type='button';b.dataset.v=i;b.title=b.ariaLabel=name;b.onclick=()=>setTheme(i);g.append(b)});d.append(r,g)}}:null;
 section('配色',[hide.has('colorBy')?null:{choice:'colorBy',label:'色の付け方',options:spec.colorBy||COLOR_BY,cols:3},themeBox,{palette:'colors',label:spec.colorsLabel||'作品の配色'},{color:'accent',label:spec.accentLabel||'光の色'}]);
 const warn=el('p','af-note kx-warn');warn.id='warning';
 section('背景',[{color:'background',label:'背景色 (Background)',presets:[{label:'黒',value:'#000000'},{label:'純緑',value:'#00FF00'},{label:'標準GB',value:'#00B140'},{label:'ブルー',value:'#0000FF'}]},warn]);
 // ---- カメラ
 const camInfo=el('p','af-note');camInfo.id='cam-info';
 const fileCam=()=>!!camB()?.camera;
 section('カメラ',[
  {choice:'camMode',label:'使うカメラ',options:{file:'モデルのカメラ',free:'自由に動かす'},cols:2,show:fileCam,notes:{file:'ファイルに入っているカメラの位置・向き・画角・動きをそのまま使います。ドラッグでは動きません。'}},camInfo,
  {buttons:Object.entries(CAMS).map(([,[l,d]])=>[l,()=>{const r=viewDist(),n=Math.hypot(...d);set({camMode:'free'});stage?.setCamera(d.map(v=>v/n*r))}]),label:'アングル',cols:3,note:'ドラッグ：回転 / ホイール：ズーム / 右ドラッグ：移動',show:s=>s.camMode!=='file'},
  {range:'fov',label:'画角（長い辺）',min:8,max:100,step:1,fmt:fmt.deg,show:s=>s.camMode!=='file'},
  {range:'shiftX',label:'レンズシフト X',min:-1,max:1,step:.001,fmt:v=>v.toFixed(3)},{range:'shiftY',label:'レンズシフト Y',min:-1,max:1,step:.001,fmt:v=>v.toFixed(3),note:'Blenderの「レンズシフト」と同じ数値です。GLBにはシフトが保存されないため、Blenderで使っている場合は同じ値を入れてください（FBXは自動で入ります）。'},
  {choice:'autoCam',label:'自動カメラ',options:{off:'なし',turn:'一周',sway:'揺れ',push:'寄り引き',orbit:'回り込み'},cols:3,show:s=>s.camMode!=='file'},
  {range:'camPeriod',label:'カメラの1周・1往復の時間',min:3,max:60,step:1,fmt:fmt.sec,show:s=>s.camMode!=='file'&&s.autoCam!=='off'},{range:'camAmt',label:'カメラの動く量',min:.05,max:1,step:.05,fmt:fmt.pct,show:s=>s.camMode!=='file'&&!['off','turn'].includes(s.autoCam)},
  {custom:d=>{
   d.append(el('div','af-row','位置合わせ用の下絵'));const g=el('div','kx-grid');g.style.setProperty('--cols',2);const f=el('input');f.type='file';f.accept='image/*';f.hidden=true;
   const a=el('button','','写真を重ねる'),b=el('button','','外す');a.type=b.type='button';a.id='ref-open';a.onclick=()=>f.click();const r=el('input');r.type='range';r.min=0;r.max=1;r.step=.01;r.value=.5;r.ariaLabel='下絵の濃さ';
   const img=$('ref');f.onchange=()=>{if(!f.files[0])return;URL.revokeObjectURL(img.src);img.src=URL.createObjectURL(f.files[0]);img.hidden=false;f.value=''};b.onclick=()=>{img.hidden=true;img.removeAttribute('src')};r.oninput=()=>{img.style.opacity=r.value};
   g.append(a,b);d.append(g,f,r,el('p','af-note','建物の写真やレンダー画像を画面の上に重ねて、カメラのずれを確かめられます。録画や画像には写りません。'))}}]);
 // ---- 出力
 section('出力',[
  {choice:'outSize',label:'サイズ',options:Object.fromEntries(Object.entries(SIZES).map(([k,v])=>[k,v[2]])),cols:2,lock:true},
  {choice:'output',label:'出力する素材（Mキー）',options:OUTPUTS,notes:{normal:'単色背景で録画し、編集ソフトで抜いて使えます。',matte:'黒背景の「通常」とこの素材を1本ずつ録画すると、ルミナンスマットで透過合成できます。録画は毎回最初のコマから始まるので、動きがそろいます。',depth:'手前が白、奥が黒です。After Effectsの「カメラレンズブラー」などに使えます。'}},
  {buttons:[['透過PNG保存',()=>alphaPng(),'alpha-png'],['',()=>{guide=!guide;$('guide').hidden=!guide;refresh()},'guide-toggle']]}]);
 section('お気に入り',[{custom:d=>{const r=el('div','af-row','保存した設定 ');const o=el('output');o.id='fav-count';r.append(o);const b=el('button','kx-full','今の設定を保存');b.type='button';b.id='save-fav';b.style.marginTop='8px';const l=el('div','kx-favs');l.id='favs';d.append(r,b,l)}},{buttons:[['初期値に戻す',()=>{if(!busy())reset()},'reset','R']]}]);
 section('表示・画像',[{custom:d=>{d.className='af-control af-buttons';for(const [id,t,k] of [['af-full','全画面 ','F'],['af-png','PNG保存','']]){const b=el('button','',t);b.type='button';b.id=id+'-x';if(k)b.append(el('span','af-key',k));b.onclick=()=>$(id).click();d.append(b)}}}]);

 // ---------- 反映 ----------
 const themeIndex=()=>THEMES.findIndex(([,c,a])=>String(c)===String(state.colors)&&(!a||a===state.accent));
 let sizeNow='';
 function applySize(){if(state.outSize===sizeNow)return;sizeNow=state.outSize;const [w,h]=SIZES[state.outSize];stage?.resize(w,h);$('af-preview').style.setProperty('--ratio',w/h);document.querySelector('.af-output').textContent=`OUTPUT: ${w}×${h}px / ${FPS} FPS`;document.querySelector('.af-spec span').textContent=`${w} × ${h}`;studio.resize()}
 function viewDist(){const [w,h]=SIZES[state.outSize],a=w/h,t=Math.tan(state.fov*Math.PI/360),ty=a>=1?t/a:t,tx=a>=1?t:t*a,b=spec.frameBox||[baked?Math.max(2,baked.dim[0]/2):2,baked?Math.max(1,baked.dim[1]/2):2];return Math.min(60,Math.max(b[1]*1.22/ty,b[0]*1.15/tx)+(baked?Math.min(2,baked.dim[2]/2):0))}
 function refresh(){
  for(const c of Object.values(CTRL)){c.box.hidden=!!c.it.show&&!c.it.show(state);c.show()}
  applySize();stage?.apply(state);if(stage)stage.controls.enabled=!(state.camMode==='file'&&camB()?.camera);
  for(const n of notes)n();
  for(const b of $('looks').children)b.setAttribute('aria-pressed',String(b.dataset.v===state.look));
  if($('themes')){const t=themeIndex();for(const b of $('themes').children)b.setAttribute('aria-pressed',String(+b.dataset.v===t))}
  if($('models'))for(const b of $('models').children)b.setAttribute('aria-pressed',String(b.dataset.v===state.model));
  const n=total();if(n<Infinity)$('frame').max=n-1;if(engine)studio.refresh();
  const what=state.play==='once'?'1回ぶん':'1周ぶん';$('mp4-export').textContent=`${what}をMP4で書き出す`;$('seq-export').textContent=sequence?`中止する（${sequence.done} / ${sequence.total}）`:`${what}を透過PNG連番（ZIP）で書き出す`;
  $('pause').replaceChildren(paused?'再生 ':'一時停止 ',el('span','af-key','P'));$('guide-toggle').textContent=`セーフ枠：${guide?'ON':'OFF'}`;$('guide-toggle').setAttribute('aria-pressed',String(guide));
  const key=keyColor(state.background);warn.hidden=!key;warn.textContent='グリーン・ブルー背景では、光る粒や半透明の部分に背景色が混ざります。光る素材は黒背景か、透過PNG連番がおすすめです。';
  const c=camB()?.camera;camInfo.hidden=!c;if(c){const [w,h]=SIZES[state.outSize],same=Math.abs(c.aspect-w/h)<.01,d=v=>(Math.atan(v)*360/Math.PI).toFixed(1);camInfo.textContent=`「${c.name}」：水平画角 ${d(c.tanX)}°、比率 ${c.aspect.toFixed(3)}${c.n>1?'、動きあり':''}${c.shift.some(Boolean)?`、シフト ${c.shift.map(x=>x.toFixed(3)).join(' / ')}`:''}。`+(same?'':'書き出しサイズの縦横比がファイルと違います。Blenderの解像度と同じ比率のサイズを選ぶと、同じ見え方になります。')}
  dirty=true;
 }
 function set(change){
  const keys=Object.keys(change).filter(k=>String(state[k])!==String(change[k]));Object.assign(state,change);if(!keys.length&&ready){refresh();return}
  if(!ready)return;
  if(spec.models&&keys.some(k=>['model','clip','inPlace','seam'].includes(k)))void useModel(keys);
  try{engine?.change?.(keys,state)}catch(e){fail(e)}
  refresh();
 }
 function apply(change){
  ready=false;const keys=Object.keys(change).filter(k=>JSON.stringify(state[k])!==JSON.stringify(change[k]));Object.assign(state,structuredClone(change));
  for(const [k,p] of Object.entries(PALS))p.set([state[k]].flat());ready=true;
  stage?.setCamera(state.cam,state.target);
  if(spec.models&&keys.some(k=>['model','clip','inPlace','seam'].includes(k)))void useModel(keys);
  try{engine?.change?.(keys,state)}catch(e){fail(e)}refresh();
 }
 // ---------- モデル ----------
 const CLIPS={Dance:'ダンス',Turn:'ターン',Walk:'歩く',Run:'走る',Survey:'見回す',Idle:'待機',Dance2:'ダンス2',Jump:'ジャンプ',Wave:'手を振る',Punch:'パンチ',ThumbsUp:'いいね',Yes:'うなずく',No:'首を振る',Sitting:'座る',Standing:'立つ',Death:'倒れる',WalkJump:'歩いて跳ぶ',Running:'走る',Walking:'歩く',Fly:'羽ばたく',Swim:'泳ぐ'};
 async function modelOf(id){
  if(id==='file')return fileModel;
  if(!cache.has(id))cache.set(id,spec.models[id].load().catch(e=>{cache.delete(id);throw e}));return cache.get(id);
 }
 async function useModel(keys=[]){
  const id=++loadId;modelBusy=true;studio.refresh();modelInfo.textContent='モデルを準備しています…';
  try{
   if(state.model==='file'&&!fileModel){state.model=DEF.model;state.clip=0}
   const m=await modelOf(state.model);if(id!==loadId)return;await new Promise(r=>setTimeout(r,20));if(id!==loadId)return;
   if(state.clip>=Math.max(1,m.clips.length))state.clip=0;
   const b=m.custom||bake(m,{clip:state.clip,inPlace:state.inPlace,seam:state.seam&&!(state.model==='file'&&m.hasCamera),frames:spec.maxFrames});
   m.hasCamera=!!b.camera;const old=vat;vat=makeVat(b);baked=b;engine.setModel?.(b,vat);old?.dispose();
   if(!b.camera&&state.camMode==='file')state.camMode='free';
   modelInfo.textContent=(state.model==='file'?`「${b.name}」 `:'')+`${b.tris.toLocaleString()}面${b.clipNames.length?`・動き${b.clipNames.length}種`:''}${b.dur?`（${b.dur.toFixed(2)}秒）`:''}`+(b.missing.length?`。見つからない画像: ${b.missing.join('、')}（モデルと一緒に選んでください）`:'')+(spec.models[state.model]?.credit?`　${spec.models[state.model].credit}`:'');
  }catch(e){if(id!==loadId)return;console.error(e);modelInfo.textContent='読み込めませんでした：'+(e.message||e);toast(e.message||String(e));if(!baked&&state.model!==DEF.model){state.model=DEF.model;state.clip=0;modelBusy=false;return useModel()}}
  finally{if(id===loadId){modelBusy=false;studio.refresh();refresh()}}
 }
 async function openFiles(files){files=[...files]; // 選び直しで一覧が空になる前に控える
  if(!files?.length||busy())return;
  if(spec.onFiles&&await spec.onFiles([...files],app))return;
  if(!spec.models)return;
  modelBusy=true;modelInfo.textContent='ファイルを読んでいます…';studio.refresh();
  try{
   const m=await loadFiles(files),keep=fileModel;fileModel=m;
   let cam=false;m.root.traverse(o=>{if(o.isPerspectiveCamera)cam=true});m.hasCamera=cam;
   ready=false;Object.assign(state,{model:'file',clip:0,mRotX:0,mRotY:0,mRotZ:0,mX:0,mY:0,mScale:1,spin:0,inPlace:false,shiftX:0,shiftY:0,camMode:cam?'file':'free'});if(cam)state.autoCam='off';ready=true;
   await useModel();if(baked?.name!==m.name){fileModel=keep;state.model=keep?'file':DEF.model;return useModel()}
   restart();if(!cam)stage.setCamera([0,0,viewDist()]);else{const a=baked.camera.aspect;const best=Object.entries(SIZES).find(([,v])=>Math.abs(v[0]/v[1]-a)<.01);if(best&&!studio.active()&&Math.abs(SIZES[state.outSize][0]/SIZES[state.outSize][1]-a)>.01){state.outSize=best[0];refresh()}}
   refresh();toast(cam?'モデルとカメラを読み込みました':'モデルを読み込みました');
  }catch(e){console.error(e);modelBusy=false;studio.refresh();modelInfo.textContent='読み込めませんでした：'+(e.message||e);toast(e.message||String(e))}
 }
 app.openFiles=openFiles;
 // 画像などから作品側で作った形を、モデルの代わりに使う
 app.useCustom=async(b,name)=>{fileModel={custom:b,clips:[],name};ready=false;Object.assign(state,{model:'file',clip:0,mRotX:0,mRotY:0,mRotZ:0,mX:0,mY:0,mScale:1,spin:0,camMode:'free'});ready=true;await useModel();restart()};
 const drop=$('af-stage');
 addEventListener('dragover',e=>{e.preventDefault()});addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer.files.length)void openFiles(e.dataTransfer.files)});

 // ---------- 見本・おまかせ ----------
 function lookOf(id){const o={...structuredClone(DEF),...structuredClone(LOOKS[id][1]),look:id};for(const k of KEEP)if(!(LOOKS[id][1].keep||[]).includes(k))delete o[k];delete o.keep;return o}
 function pickLook(id,extra={}){
  const o={...lookOf(id),...extra};
  // 自分のモデルを使っているときは、見本を選んでもモデルとカメラを変えない
  if(state.model==='file')for(const k of ['model','clip','mScale','mRotX','mRotY','mRotZ','mX','mY','spin','inPlace','seam','camMode','shiftX','shiftY','fov',...(state.camMode==='file'?['autoCam']:[]),'cam','target'])delete o[k];
  if(studio.active()||sequence){for(const k of ['model','clip','inPlace','seam'])delete o[k]}
  apply(o);
 }
 const setTheme=i=>{const [,colors,accent]=THEMES[i];apply({colors,...(accent?{accent}:{}),...(state.colorBy===0&&!hide.has('colorBy')?{colorBy:spec.themeColorBy??1}:{})})};
 function random(){
  const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(lookIds),ex={seed:1+Math.floor(Math.random()*9999)};
  const base={...DEF,...LOOKS[id][1]};
  for(const s of spec.sections)for(const it of s.items){if(!it)continue;if(it.range&&!it.fixed&&Math.random()<.35){const v=base[it.range]+(Math.random()-.5)*(it.max-it.min)*.35;ex[it.range]=+(Math.min(it.max,Math.max(it.min,Math.round(v/it.step)*it.step))).toFixed(4)}if(it.choice&&!it.fixed&&Math.random()<.25){const k=pick(Object.keys(it.options));ex[it.choice]=typeof DEF[it.choice]==='number'?+k:k}}
  if(THEMES.length&&Math.random()<.7){const [,colors,accent]=pick(THEMES);ex.colors=colors;if(accent)ex.accent=accent;if(base.colorBy===0&&Math.random()<.5&&!hide.has('colorBy'))ex.colorBy=1}
  spec.random?.(ex,pick,base);pickLook(id,ex);toast(`「${LOOKS[id][0]}」をもとに作りました`);
 }
 function reset(){guide=false;$('guide').hidden=true;const d=lookOf(lookIds[0]);apply({...structuredClone(DEF),...d,look:lookIds[0],output:'normal'});for(const k of KEEP)state[k]=structuredClone(LOOKS[lookIds[0]][1].keep?.includes(k)?LOOKS[lookIds[0]][1][k]:DEF[k]);apply({});restart();toast('初期値に戻しました')}
 const cyc=(l,n)=>l[(l.indexOf(n)+1)%l.length];
 $('frame').addEventListener('input',e=>{if(busy())return;paused=true;frame=Number(e.target.value);refresh()});
 addEventListener('keydown',e=>{
  if(!isShortcut(e)||sequence)return;const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if(n){if(lookIds[n[1]-1])pickLook(lookIds[n[1]-1])}
  else if(e.code==='KeyV')pickLook(cyc(lookIds,state.look));
  else if(e.code==='KeyC'&&THEMES.length)setTheme((themeIndex()+1)%THEMES.length);
  else if(e.code==='KeyM')set({output:cyc(Object.keys(OUTPUTS),state.output)});
  else if(recording()||busy())return;
  else if(e.code==='KeyN')random();else if(e.code==='KeyR')reset();else if(e.code==='KeyT')restart();
  else if(e.code==='KeyP'){paused=!paused;refresh()}else spec.keys?.[e.code]?.(app);
 });

 // ---------- 透過PNG ----------
 const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-');
 function download(blob,name){const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
 function alphaBlob(f){draw('alpha',f);return new Promise((ok,no)=>$('canvas').toBlob(b=>b?ok(b):no(Error('PNGを生成できませんでした。')),'image/png'))}
 async function alphaPng(){if(busy()||failed){toast('今は保存できません');return}try{download(await alphaBlob(frame),`${spec.slug}-${state.look}-alpha-${stamp()}.png`);dirty=true;studio.setStatus('背景なしの透過PNGを保存しました。')}catch(e){studio.setStatus(e.message)}}
 async function seqExport(){
  if(sequence){sequence.stop=true;return}if(!engine||failed||busy()){toast('今は書き出しを開始できません');return}
  const job=sequence={done:0,total:total(),stop:false},files=[],name=`${spec.slug}-${state.look||'custom'}-alpha`;
  const off=[...document.querySelectorAll('.af-settings button,.af-settings input')].filter(e=>e.id!=='seq-export'&&!e.disabled);off.forEach(e=>e.disabled=true);stage.syncControls(false);studio.refresh();restart();let bytes=0;
  try{
   for(let i=0;i<job.total&&!job.stop&&!failed;i++){const b=await alphaBlob(i);bytes+=b.size;files.push([`${name}/${name}_${String(i).padStart(5,'0')}.png`,b]);if(bytes>3.5e9)throw Error('ZIPが大きくなりすぎるため中止しました。長さを短くしてください。');job.done=i+1;$('seq-export').textContent=`中止する（${job.done} / ${job.total}）`;await new Promise(r=>setTimeout(r))}
   if(failed)throw Error('描画が中断されたため、書き出せませんでした。');
   if(job.stop)studio.setStatus('透過PNG連番の書き出しを中止しました。');else{studio.setStatus('ZIPにまとめています…');download(await makeZip(files),`${name}-${stamp()}.zip`);studio.setStatus(`${job.total}コマの透過PNG連番を保存しました（30fps）。`)}
  }catch(e){studio.setStatus(e.message||String(e))}
  sequence=null;off.forEach(e=>e.disabled=false);stage.syncControls(true);studio.refresh();refresh();
 }

 // ---------- お気に入り（ブラウザ内に保存） ----------
 const loadFavs=()=>{try{const v=JSON.parse(localStorage.getItem(FAV_KEY));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}};
 const saveFavs=l=>{try{localStorage.setItem(FAV_KEY,JSON.stringify(l));return true}catch{toast('このブラウザには保存できませんでした');return false}};
 function clean(item){ // 保存データが古い・壊れている場合も、使える値だけを取り出す
  const o=structuredClone(DEF);
  for(const [k,d] of Object.entries(DEF)){
   const v=item[k],it=CTRL[k]?.it;if(v===undefined||typeof v!==typeof d)continue;
   if(it?.range){if(Number.isFinite(v))o[k]=Math.min(it.max,Math.max(it.min,v))}
   else if(it?.choice){if(Object.hasOwn(it.options,String(v)))o[k]=v}
   else if(it?.palette){if(Array.isArray(v)&&v.length&&v.length<=(it.max||6)&&v.every(normalizeHex))o[k]=v.map(normalizeHex)}
   else if(it?.color)o[k]=normalizeHex(v)||d;
   else if(it?.toggle)o[k]=v;
   else if(k==='cam'||k==='target'){if(Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))o[k]=v}
   else if(k==='look'){if(LOOKS[v])o[k]=v}
   else if(k==='model'){if(spec.models?.[v])o[k]=v}
   else if(k==='clip'||k==='seed'){if(Number.isInteger(v)&&v>=0)o[k]=v}
   else if(spec.clean){const c=spec.clean(k,v);if(c!==undefined)o[k]=c}
  }
  return o;
 }
 function renderFavs(){
  const list=loadFavs();$('fav-count').textContent=`${list.length} / ${FAV_MAX}`;$('favs').replaceChildren();
  list.forEach((raw,i)=>{const it=clean(raw),row=el('div','kx-fav'),a=el('button'),d=el('button','','×');a.type=d.type='button';a.append(swatch(it.colors),LOOKS[it.look]?.[0]||'カスタム');
   a.onclick=()=>{if(busy())return;const c=clean(raw);if(state.model==='file'&&raw.model==='file')for(const k of ['model','clip'])delete c[k];apply(c);restart();toast('お気に入りを復元しました')};
   d.setAttribute('aria-label',`${i+1}番目のお気に入りを削除`);d.onclick=()=>{const l=loadFavs();l.splice(i,1);saveFavs(l);renderFavs()};row.append(a,d);$('favs').append(row)});
 }
 $('save-fav').onclick=()=>{const l=loadFavs();if(l.length>=FAV_MAX){toast(`保存できるのは${FAV_MAX}件までです`);return}const {output,...it}=state;l.unshift(it);if(saveFavs(l)){renderFavs();toast('お気に入りに保存しました')}};

 // ---------- 開始 ----------
 app.draw=(f=frame,mode='normal')=>{frame=f;draw(mode,f)};
 try{
  stage=createStage({canvas:$('canvas'),stencil:!!spec.stencil,onCamera(){state.cam=stage?stage.free.pos.toArray().map(v=>+v.toFixed(4)):state.cam;state.target=stage?stage.free.target.toArray().map(v=>+v.toFixed(4)):state.target;dirty=true},onLost(){fail(Error('描画が中断されました。'));studio.refresh()}});
  stage.renderer.debug.onShaderError=(gl,p,v,f)=>{const m=gl.getShaderInfoLog(v)||gl.getShaderInfoLog(f)||gl.getProgramInfoLog(p);console.error('SHADER',m);fail(Error('シェーダーを準備できませんでした。'))};
  applySize();engine=spec.create({...app,stage,state,THREE,app});
  ready=true;const q=new URLSearchParams(location.search).get('look');pickLook(LOOKS[q]?q:lookIds[0],Object.fromEntries(KEEP.filter(k=>(LOOKS[LOOKS[q]?q:lookIds[0]][1].keep||[]).includes(k)).map(k=>[k,LOOKS[LOOKS[q]?q:lookIds[0]][1][k]])));
  if(spec.models&&!modelBusy)void useModel();
 }catch(e){fail(e)}
 renderFavs();studio.refresh();
 let last=performance.now();
 function loop(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(!failed&&engine&&!sequence&&!app.hold){
   try{if(!recording()){
     if(wasRecording){wasRecording=false;exporting=false}
     if(engineReady()&&!paused)advance(dt*FPS);
     if(dirty)draw();
     // 自動カメラの位置で操作が始まらないよう、設定した位置へ戻しておく
     if(!(state.camMode==='file'&&camB()?.camera))stage.syncControls(true);
    }}catch(e){fail(e);studio.refresh()}
  }
  requestAnimationFrame(loop);
 }
 requestAnimationFrame(loop);
 globalThis.artApp=app;return app;
}
