// Art Factory Studio V2：3Dモデル・人体の作品（No.T-0016・T-0025・T-0026・T-0031・T-0032・T-0035・T-0055）の画面。
// 設定の一覧（spec）から、モデルの読み込み・カメラ・光・再生のしかた・書き出しまでをまとめて用意する。
// 描画（stage.js）とモデルの読み込み（model.js）は各作品のものを受け取る。使い方は各作品の kit/ui.js と docs/studio.md を参照。
import {createSuite,P,h,normalizeHex} from './suite.js?v=20261231-14';
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const SIZES={hd:[1920,1080,'1920×1080'],wide:[3840,1080,'3840×1080'],tall:[1080,1920,'1080×1920'],square:[1920,1920,'1920×1920'],uhd:[3840,2160,'3840×2160']};
const OUTPUTS={normal:'通常',matte:'白黒マット',depth:'奥行きマップ'};
const NOTES={normal:'単色背景で書き出し、編集ソフトで抜いて使えます。',matte:'「通常」とこの素材を1本ずつ書き出すと、ルミナンスマットで透過合成できます。動きは2本でぴったりそろいます。',depth:'手前が白、奥が黒です。After Effectsの「カメラレンズブラー」などに使えます。'};
export const fmt={x:v=>v.toFixed(2)+'x',f2:v=>v.toFixed(2),pct:v=>Math.round(v*100)+'%',deg:v=>+v.toFixed(1)+'°',sec:v=>+v.toFixed(2)+' 秒',px:v=>v+' px',int:v=>v.toLocaleString(),or0:(f,z='なし')=>v=>v?f(v):z,sign:v=>(v>0?'+':'')+v.toFixed(2)};
const BASE={
 model:'',clip:0,animSpeed:1,inPlace:false,seam:true,mScale:1,mRotX:0,mRotY:0,mRotZ:0,mX:0,mY:0,spin:0,
 camMode:'free',fov:32,shiftX:0,shiftY:0,autoCam:'off',camPeriod:12,camAmt:.4,cam:[0,0,15.4],target:[0,0,0],
 finish:0,bright:1,lightA:35,lightE:45,shadow:.7,colorBy:0,colors:['#4FD8FF','#7A5CFF','#FF4FB0'],accent:'#9FF3FF',background:'#000000',
 glow:.5,glowKey:.35,glowWide:.5,ca:0,play:'endless',loopSec:8,inSec:2,holdSec:4,outSec:2,outSize:'hd',seed:1,look:''};
// 見本を選んでも変えない設定（書き出し条件・モデルの置き方）
const KEEP=['background','play','loopSec','inSec','holdSec','outSec','outSize','seed'],PLACE=['clip','mScale','mRotX','mRotY','mRotZ','mX','mY','spin','inPlace','seam','camMode','shiftX','shiftY','fov','cam','target'];
// 1本の長さ・画面の大きさを決める設定。途中で変えると映像の組み立てが変わってしまうので、キーは打てない
const FIXED=['play','loopSec','inSec','holdSec','outSec','outSize'];
const CLIPS={Dance:'ダンス',Turn:'ターン',Walk:'歩く',Run:'走る',Survey:'見回す',Idle:'待機',Dance2:'ダンス2',Jump:'ジャンプ',Wave:'手を振る',Punch:'パンチ',ThumbsUp:'いいね',Yes:'うなずく',No:'首を振る',Sitting:'座る',Standing:'立つ',Death:'倒れる',WalkJump:'歩いて跳ぶ',Running:'走る',Walking:'歩く',Fly:'羽ばたく',Swim:'泳ぐ'};
const ACCEPT='.glb,.gltf,.bin,.fbx,.obj,.mtl,.blend,image/*';

/* spec: {no, title, slug, defaults, looks:{id:[名前,変更]}, themes:[[名前,色,光の色]], sections, models:{id:{label,load}}（なしも可）, create(ctx)→engine, …}
   sectionsの項目: {range|choice|toggle|palette|color|text|buttons|custom, label, show(state), note, fixed（おまかせで変えない）, static（キーを打てない）}
   rates: {id:'rate'|'period'}  T.cycle(…) に渡す速さ・周期の設定。キーで変えても動きが飛ばない
   fixedIds: [id]  キーを打てなくする設定
   engine: {setModel?(baked,vat), change?(keys,state), frame(T,mode)→scene, total?(state), renderOpts?, ready?(), cameraModel?(),
            prepare?(values,frame)→Promise|null  そのフレームを描く準備（書き出し前に待つ）, edited?(kf)  設定やキーを編集した時} */
export function createModelApp({THREE,createStage,COLOR_BY,CAMS,keyColor,loadFiles,bake,makeVat,FPS}){return function createApp(spec){
 const DEF={...BASE,...spec.defaults},state={...structuredClone(DEF),output:'normal'},LOOKS=spec.looks,THEMES=spec.themes||[],hide=new Set(spec.hide||[]),lookIds=Object.keys(LOOKS),fixed=new Set([...FIXED,...spec.fixedIds||[]]);
 if(!spec.models){delete DEF.model;delete state.model}
 const suite=createSuite({no:spec.no,title:spec.title}),{canvas,toast,fail}=suite;
 let stage=null,engine=null,baked=null,vat=null,fileModel=null,loading='',loadId=0,ready=false,frameNow=0,begun=false;
 const cache=new Map,made=new Map,still=new URLSearchParams(location.search).has('still');

 // ---------- 時間 ----------
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const total=(s=state)=>engine?.total?.(s)??(s.play==='loop'?Math.round(s.loopSec*FPS):s.play==='once'?Math.max(1,Math.round((s.inSec+s.holdSec+s.outSec)*FPS)):Infinity);
 // 1コマぶんの時間の情報。cycle(速さ)は「何周したか」。ループ再生では1周で必ず元に戻る速さにそろえる
 function time(f){
  const n=total(),t=f/FPS,L=n/FPS,loop=state.play==='loop';
  const T={f,t,total:n,loop,L,p:n<Infinity?f/n:0,
   cycle(rate,key){if(!rate)return 0;if(!loop)return rate*t;const c=Math.sign(rate)*Math.max(1,Math.round(Math.abs(rate)*L));return c*(key==='time'||key==='lit'?f/n:suite.progress(f,n))},
   // 登場→退場の進み具合。in: 0→1、out: 0→1
   in:1,out:0};
  if(state.play==='once'&&!engine?.total){T.in=state.inSec?clamp(t/state.inSec):1;const o=t-state.inSec-state.holdSec;T.out=state.outSec?clamp(o/state.outSec*(1+1/(state.outSec*FPS))):0}
  return T;
 }
 const modelFrame=(T,b=baked,speed)=>!b?.dur?0:T.cycle((speed??state.animSpeed)/b.dur,'anim')*b.F;
 const mUser=new THREE.Matrix4,qe=new THREE.Euler,qq=new THREE.Quaternion;
 function modelMatrix(T){
  qe.set(state.mRotX*Math.PI/180,state.mRotY*Math.PI/180+T.cycle(state.spin/60,'spin')*Math.PI*2,state.mRotZ*Math.PI/180,'YXZ');
  return mUser.compose(new THREE.Vector3(state.mX,state.mY,0),qq.setFromEuler(qe),new THREE.Vector3(state.mScale,state.mScale,state.mScale));
 }
 const engineReady=()=>spec.models?!!baked:engine?.ready?.()!==false,camB=()=>spec.models?baked:engine?.cameraModel?.()||null;
 const fileCam=()=>state.camMode==='file'&&!!camB()?.camera;
 function draw(mode,f){
  const n=total(),g=n<Infinity?f%n:f;frameNow=g;const T=time(g);
  stage.apply(state);stage.u.uM.value.copy(modelMatrix(T));stage.u.uTime.value=T.cycle(1/6.283185,'time')*Math.PI*2;
  stage.free.pos.fromArray(state.cam);stage.free.target.fromArray(state.target);
  const b=camB(),turn=d=>((T.cycle(state.animSpeed/d,'anim')%1)+1)%1,ct=b?.camera&&b.camDur?turn(b.dur||b.camDur)*b.camDur*FPS:0;
  stage.placeCamera(state,T,b?.camera,ct);
  const scene=engine.frame(T,mode);stage.render(scene,state,mode,engine.renderOpts?.(T)||{});
  // 自動カメラの位置で操作が始まらないよう、設定した位置へ戻しておく
  stage.syncControls(!fileCam()&&!suite.busy());
 }

 // ---------- モデル ----------
 const usable=id=>id==='file'?!!fileModel:!!spec.models[id];
 const keyOf=v=>[v.model==='file'?'file'+(fileModel?.uid||0):v.model,v.clip,v.inPlace,v.seam].join('|');
 const wanted=v=>usable(v.model)?v:{...v,model:DEF.model,clip:0};
 // 必要なモデルを読み込み、動きを焼き込んで控えておく。キーで切り替わるモデルも、書き出しの前にここで待つ
 function ensure(v){
  v=wanted(v);const key=keyOf(v);if(cache.has(key))return cache.get(key).done||null;
  const item={},job=(async()=>{
   const m=v.model==='file'?fileModel:await(made.get(v.model)||made.set(v.model,spec.models[v.model].load()).get(v.model));
   await new Promise(r=>setTimeout(r,10));
   const b=m.custom||bake(m,{clip:v.clip<Math.max(1,m.clips.length)?v.clip:0,inPlace:v.inPlace,seam:v.seam&&!(v.model==='file'&&m.hasCamera),frames:spec.maxFrames});
   m.hasCamera=!!b.camera;Object.assign(item,{b,vat:makeVat(b),done:null});
   for(const [k,x] of cache)if(cache.size>5&&x.vat&&x.vat!==vat&&k!==key){x.vat.dispose();cache.delete(k)}
  })().catch(e=>{cache.delete(key);made.delete(v.model);throw e});
  item.done=job;cache.set(key,item);return job;
 }
 function attach(v){const x=cache.get(keyOf(wanted(v)));if(!x?.b)return false;if(x.vat!==vat){vat=x.vat;baked=x.b;engine.setModel?.(baked,vat)}loading='';return true}
 async function useModel(){
  const id=++loadId;loading='モデルを準備しています…';suite.schedule();
  try{await ensure(state);if(id!==loadId)return;attach(state);suite.redraw()}
  catch(e){if(id!==loadId)return;console.error(e);loading='読み込めませんでした：'+(e.message||e);toast(e.message||String(e));if(state.model!==DEF.model)suite.edit({model:DEF.model,clip:0})}
  suite.schedule();
 }
 const placed={clip:0,mRotX:0,mRotY:0,mRotZ:0,mX:0,mY:0,mScale:1,spin:0};
 // 読み込んだモデルを外す。モデル・位置・カメラは、読み込む前に戻す
 const BEFORE=['model','inPlace','shiftX','shiftY','camMode','autoCam','cam','target','outSize',...Object.keys(placed)];let before=null;
 const remember=()=>{if(state.model!=='file')before=Object.fromEntries(BEFORE.filter(k=>k in state).map(k=>[k,structuredClone(state[k])]))};
 function removeModel(){
  if(!fileModel||suite.busy())return;const used=state.model==='file';fileModel=null;loading='';
  if(used)suite.edit(before||{...placed,model:DEF.model,camMode:'free'});void useModel();toast('外しました');
 }
 async function openFiles(files){files=[...files]; // 選び直しで一覧が空になる前に控える
  if(!files.length)return;if(suite.busy()){toast('書き出しが終わってから読み込んでください');return}
  if(spec.onFiles&&await spec.onFiles([...files],app))return;
  if(!spec.models)return;
  loading='ファイルを読んでいます…';suite.schedule();
  try{
   const m=await loadFiles(files),keep=fileModel;fileModel=m;m.uid=Math.random();m.hasCamera=false;m.root.traverse(o=>{if(o.isPerspectiveCamera)m.hasCamera=true});
   const v={...placed,model:'file',inPlace:false,shiftX:0,shiftY:0,camMode:m.hasCamera?'file':'free',...(m.hasCamera?{autoCam:'off'}:{})};
   try{await ensure({...state,...v})}catch(e){fileModel=keep;throw e}
   const b=cache.get(keyOf({...state,...v})).b;
   if(b.camera){const a=b.camera.aspect,now=SIZES[state.outSize],best=Object.entries(SIZES).find(([,x])=>Math.abs(x[0]/x[1]-a)<.01);if(best&&Math.abs(now[0]/now[1]-a)>.01)v.outSize=best[0]}
   else{v.camMode='free';v.cam=[0,0,viewDist(b)];v.target=[0,0,0]}
   remember();suite.edit(v);void suite.seek(0);toast(b.camera?'モデルとカメラを読み込みました':'モデルを読み込みました');
  }catch(e){console.error(e);loading='読み込めませんでした：'+(e.message||e);toast(e.message||String(e))}suite.schedule();
 }
 // 画像などから作品側で作った形を、モデルの代わりに使う
 async function useCustom(b,name){fileModel={custom:b,clips:[],name,uid:Math.random()};const v={...placed,model:'file',camMode:'free'};await ensure({...state,...v});remember();suite.edit(v);if(!attach(state))await useModel();void suite.seek(0)}

 // ---------- 設定の並び ----------
 const items=[],have=new Set,shows=[];
 const add=p=>{if(have.has(p.id))throw Error('設定が重複しています：'+p.id);have.add(p.id);return p};
 const buttons=(list,cols)=>h('div',{class:'v2-extra'},h('div',{class:'v2-grid',style:`--cols:${cols||list.length}`},...list.map(([text,run,id])=>h('button',{type:'button',text,...(id?{id}:{}),onclick(){if(suite.busy())toast('書き出しが終わってから操作してください');else run()}}))));
 const when=f=>f&&(v=>!!f(v));
 function convert(it){
  if(!it)return [];
  if(it instanceof Node)return [{el:h('div',{class:'v2-extra'},it),show:()=>true}];
  const id=it.range||it.choice||it.toggle||it.palette||it.color||it.text,o={when:when(it.show),...(it.static||fixed.has(id)?{static:true}:{}),...(typeof it.note==='string'?{hint:it.note}:{}),...it.hard};if(id&&!it.base)items.push(it);
  if(it.range)return [add(P.range(id,it.label,it.min,it.max,it.step,{format:it.fmt||String,...o}))];
  if(it.toggle)return [add(P.toggle(id,it.label,o))];
  if(it.text)return [add(P.text(id,it.label,it.max||40,o))];
  if(it.palette)return [add(P.colors(id,it.label,it.max||6,o))];
  if(it.color)return [add(P.color(id,it.label,{presets:it.presets?.map(p=>Array.isArray(p)?p:[p.label,p.value]),...o}))];
  if(it.choice){
   const out=[add(P.choice(id,it.label||'',it.options,o))],tell=v=>typeof it.note==='function'?it.note(v):it.notes?.[v[id]]||'';
   if(it.notes||typeof it.note==='function'){const p=h('p',{class:'v2-help'});out.push({el:h('div',{class:'v2-extra'},p),show:v=>(!it.show||!!it.show(v))&&!!tell(v),update(v){p.textContent=tell(v)}})}
   return out;
  }
  if(it.buttons){const e=buttons(it.buttons,it.cols);if(it.label)e.prepend(h('p',{class:'v2-help',text:it.label}));if(it.note)e.append(h('p',{class:'v2-help',text:it.note}));return [{el:e,show:when(it.show)||(()=>true)}]}
  if(it.custom){const d=h('div',{class:'v2-extra'});it.custom(d,app);return [{el:d,show:when(it.show)||(()=>true),update:it.update}]}
  return [];
 }
 const group=(label,list,open)=>({id:label,label,items:list.flatMap(convert),open});
 const app={state,toast,get baked(){return baked},get stage(){return stage},suite,refresh(){suite.redraw();suite.schedule()},set:c=>suite.edit(c),dirty:()=>suite.redraw(),invalidate:()=>suite.redraw(),busy:()=>suite.busy(),time,modelFrame,restart:()=>suite.restart(),el,fail,openFiles,useCustom,get frame(){return frameNow}};
 const groups=[],moving=()=>!!baked?.dur;
 if(spec.models){
  const clips=h('div',{class:'v2-extra'}),grid=h('div',{class:'v2-grid',style:'--cols:2'});clips.append(grid);
  const showClips=v=>{const names=baked?.clipNames||[];if(grid.dataset.of!==names.join('|')){grid.dataset.of=names.join('|');grid.replaceChildren(...names.map((n,i)=>h('button',{type:'button',text:`${i}：${CLIPS[n]||n}`,onclick:()=>suite.edit({clip:i})})))}[...grid.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===v.clip)))};
  groups.push(group(spec.modelTitle||'3Dモデル',[
   {choice:'model',label:'モデル',options:{...Object.fromEntries(Object.entries(spec.models).map(([k,m])=>[k,m.label])),file:'読み込んだモデル'},base:true,note:'キーを打つと、その時刻にモデルが切り替わります'},
   {range:'clip',label:'モデルの動き（番号）',min:0,max:40,step:1,base:true,show:()=>(baked?.clipNames.length||0)>1},{custom:d=>d.append(clips),show:()=>(baked?.clipNames.length||0)>1,update:showClips},
   {range:'animSpeed',label:'動きの速さ',min:0,max:3,step:.05,fmt:fmt.or0(fmt.x,'停止'),base:true,show:moving},
   {toggle:'inPlace',label:'その場で動かす',note:'歩いて移動するモデルを、画面の中央に留めます。',base:true,show:moving},{toggle:'seam',label:'動きのつなぎ目をなじませる',base:true,show:moving},
   {range:'mScale',label:'モデルの大きさ',min:.2,max:3,step:.01,fmt:fmt.x,base:true},{range:'mRotY',label:'向き（左右）',min:-180,max:180,step:1,fmt:fmt.deg,base:true,hard:{min:-36000,max:36000}},{range:'mRotX',label:'向き（上下）',min:-180,max:180,step:1,fmt:fmt.deg,base:true,hard:{min:-36000,max:36000}},{range:'mRotZ',label:'傾き',min:-180,max:180,step:1,fmt:fmt.deg,base:true,hard:{min:-36000,max:36000}},
   {range:'mX',label:'左右の位置',min:-6,max:6,step:.02,fmt:fmt.sign,base:true},{range:'mY',label:'上下の位置',min:-4,max:4,step:.02,fmt:fmt.sign,base:true},{range:'spin',label:'自転（1分あたりの回転数）',min:-30,max:30,step:1,fmt:fmt.or0(v=>+v.toFixed(1)+' 回','なし'),base:true}],true));
 }
 spec.sections.forEach((s,i)=>groups.push(group(s.title,s.items,i<2)));
 const base=l=>l.map(x=>x&&!(x instanceof Node)?{...x,base:true}:x);
 groups.push(group('光・仕上げ',base([
  hide.has('light')?null:{range:'lightA',label:'光の向き（左右）',min:-180,max:180,step:1,fmt:fmt.deg,hard:{min:-36000,max:36000}},hide.has('light')?null:{range:'lightE',label:'光の高さ',min:-10,max:89,step:1,fmt:fmt.deg},hide.has('light')||hide.has('shadow')?null:{range:'shadow',label:'影の濃さ',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},
  {range:'bright',label:'明るさ',min:.2,max:3,step:.05,fmt:fmt.f2},{range:'glow',label:'グロー（光のにじみ）',min:0,max:2,step:.05,fmt:fmt.or0(fmt.f2)},{range:'glowKey',label:'グローする明るさ',min:.05,max:1,step:.05,fmt:v=>v.toFixed(2)+' 以上',show:s=>s.glow>0},{range:'glowWide',label:'グローの広がり',min:0,max:1,step:.05,fmt:fmt.pct,show:s=>s.glow>0},
  {range:'ca',label:'色ずれ（端ほど強い）',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)}])));
 groups.push(group('配色・背景',base([hide.has('colorBy')?null:{choice:'colorBy',label:'色の付け方',options:spec.colorBy||COLOR_BY},{palette:'colors',label:spec.colorsLabel||'作品の配色'},{color:'accent',label:spec.accentLabel||'光の色'},{color:'background',label:'背景色 (Background)',presets:[['黒','#000000'],['グリーン','#00FF00'],['標準GB','#00B140'],['ブルー','#0000FF']]}])));
 const free=s=>!(s.camMode==='file'&&camB()?.camera),camInfo=h('p',{class:'v2-help'});
 function viewDist(b=baked){const [w,hh]=SIZES[state.outSize],a=w/hh,t=Math.tan(state.fov*Math.PI/360),ty=a>=1?t/a:t,tx=a>=1?t:t*a,x=spec.frameBox||[b?Math.max(2,b.dim[0]/2):2,b?Math.max(1,b.dim[1]/2):2];return Math.min(60,Math.max(x[1]*1.22/ty,x[0]*1.15/tx)+(b?Math.min(2,b.dim[2]/2):0))}
 const vec=(id,label,note)=>({...add(P.vec(id,label,['X','Y','Z'],-200,200,{when:free,hint:note}))});
 {const g=group('カメラ',base([
  {choice:'camMode',label:'使うカメラ',options:{file:'モデルのカメラ',free:'自由に動かす'},show:()=>!!camB()?.camera,notes:{file:'ファイルに入っているカメラの位置・向き・画角・動きをそのまま使います。ドラッグでは動きません。'}},camInfo,
  {buttons:Object.values(CAMS).map(([l,d])=>[l,()=>{const r=viewDist(),n=Math.hypot(...d);suite.edit({camMode:'free',cam:d.map(v=>+(v/n*r).toFixed(4)),target:[0,0,0]})}]),cols:3,note:'ドラッグ：回転 / ホイール：ズーム / 右ドラッグ：移動',show:free},
  {range:'fov',label:'画角（長い辺）',min:8,max:100,step:1,fmt:fmt.deg,show:free,hard:{type:'number'}},{range:'shiftX',label:'レンズシフト X',min:-1,max:1,step:.001,fmt:v=>v.toFixed(3)},{range:'shiftY',label:'レンズシフト Y',min:-1,max:1,step:.001,fmt:v=>v.toFixed(3),note:'Blenderの「レンズシフト」と同じ数値です。GLBにはシフトが保存されないため、Blenderで使っている場合は同じ値を入れてください（FBXは自動で入ります）'},
  {choice:'autoCam',label:'自動カメラ',options:{off:'なし',turn:'一周',sway:'揺れ',push:'寄り引き',orbit:'回り込み'},show:free},
  {range:'camPeriod',label:'カメラの1周・1往復の時間',min:3,max:60,step:1,fmt:fmt.sec,show:s=>free(s)&&s.autoCam!=='off',hard:{type:'number'}},{range:'camAmt',label:'カメラの動く量',min:.05,max:1,step:.05,fmt:fmt.pct,show:s=>free(s)&&!['off','turn'].includes(s.autoCam)}]));
  g.items.splice(-5,0,vec('cam','カメラの位置'),vec('target','カメラが見る点'));groups.push(g)}
 const outNote=h('p',{class:'v2-help'}),secs=[['loopSec','1周の長さ',2,30,.5,'loop'],['inSec','登場の時間',0,10,.1,'once'],['holdSec','見せる時間',0,20,.1,'once'],['outSec','退場の時間',0,10,.1,'once']];
 groups.push(group('再生・出力',base([
  {choice:'play',label:'再生のしかた',options:spec.playLabels||{endless:'ずっと動く',loop:'ループ',once:'登場→退場'},notes:spec.playNotes||{endless:'好きな長さで書き出せます。',loop:'最後と最初がつながります。速さは1周の長さに合わせて自動でそろえます。',once:'現れてから消えるまでを1本の素材にします。'}},
  ...(spec.playItems||secs.map(([k,l,a,b,c,m])=>({range:k,label:l,min:a,max:b,step:c,fmt:k==='loopSec'?fmt.sec:fmt.or0(fmt.sec,k==='outSec'?'消えない':'なし'),show:s=>s.play===m}))),
  {choice:'outSize',label:'出力サイズ',options:Object.fromEntries(Object.entries(SIZES).map(([k,v])=>[k,v[2]]))},{choice:'output',label:'出力する素材',options:OUTPUTS},outNote])));
 if(!have.has('seed'))groups.at(-1).items.push(add(P.seed('seed','シード（ばらつき方）',fixed.has('seed')?{static:true,hint:undefined}:{})));
 // 画面に出さない設定（形の並びなど）
 const params=Object.keys(DEF).filter(k=>!have.has(k)).map(k=>P.data(k,spec.clean?{check:v=>k==='look'?v:spec.clean(k,v)===undefined&&Array.isArray(DEF[k])?undefined:structuredClone(v)}:{}));

 // ---------- 素材（左のパネル） ----------
 let info=null,modelOff=null;
 const picker=(text,accept,multiple,run,id)=>{const f=h('input',{type:'file',accept,multiple,hidden:true,onchange(){run([...f.files]);f.value=''}});return h('div',{},h('button',{type:'button',text,...(id?{id}:{}),style:'width:100%',onclick(){if(!suite.busy())f.click()}}),f)};
 if(spec.models){info=h('p',{class:'v2-help',id:'model-info'});modelOff=h('button',{type:'button',id:'model-off',hidden:true,text:'外す',style:'width:100%;margin-top:4px',onclick:removeModel});suite.block('project',spec.modelTitle||'3Dモデル',picker('モデルを読み込む（GLB / FBX / OBJ）…',ACCEPT,true,f=>void openFiles(f),'open-model'),modelOff,info)}
 for(const [title,build] of spec.panels||[]){const d=h('div');build(d,app);suite.block('project',title,d)}
 {const img=h('img',{alt:'',hidden:true,style:'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:.5;pointer-events:none'});canvas.after(img);
  const r=h('input',{type:'range',min:0,max:1,step:.01,value:.5,'aria-label':'下絵の濃さ',style:'width:100%',oninput(){img.style.opacity=r.value}});
  suite.block('project','位置合わせ用の下絵',h('div',{class:'v2-stack two'},picker('写真を重ねる…','image/*',false,([f])=>{if(!f)return;URL.revokeObjectURL(img.src);img.src=URL.createObjectURL(f);img.hidden=false}),h('button',{type:'button',text:'外す',onclick(){img.hidden=true;img.removeAttribute('src')}})),r,h('p',{class:'v2-help',text:'建物の写真やレンダー画像を画面の上に重ねて、カメラのずれを確かめられます。書き出しには写りません。'}))}
 addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer?.files.length)void openFiles(e.dataTransfer.files)});

 // ---------- 見本・おまかせ ----------
 const own=id=>LOOKS[id][1];
 function lookOf(id){const o={...structuredClone(DEF),...structuredClone(own(id)),look:id};for(const k of KEEP)if(!(own(id).keep||[]).includes(k))delete o[k];delete o.keep;return o}
 function lookChange(id,extra={}){
  const o={...lookOf(id),...extra};
  // 自分のモデルを使っているときは、見本を選んでもモデルとカメラを変えない
  if(state.model==='file')for(const k of ['model',...PLACE,...(state.camMode==='file'?['autoCam']:[])])delete o[k];
  return o;
 }
 const themeList=THEMES.map(([label,colors,accent])=>({label,colors,change:{colors,...(accent?{accent}:{})}}));
 function random(){
  const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(lookIds),ex={seed:1+Math.floor(Math.random()*9999)},from={...DEF,...own(id)};
  for(const it of items){if(it.static||it.fixed||fixed.has(it.range||it.choice))continue;
   if(it.range&&Math.random()<.35){const v=from[it.range]+(Math.random()-.5)*(it.max-it.min)*.35;ex[it.range]=+(Math.min(it.max,Math.max(it.min,Math.round(v/it.step)*it.step))).toFixed(4)}
   if(it.choice&&Math.random()<.25){const k=pick(Object.keys(it.options));ex[it.choice]=typeof DEF[it.choice]==='number'?+k:k}}
  if(THEMES.length&&Math.random()<.7){const [,colors,accent]=pick(THEMES);ex.colors=structuredClone(colors);if(accent)ex.accent=accent;if(from.colorBy===0&&Math.random()<.5&&!hide.has('colorBy'))ex.colorBy=1}
  spec.random?.(ex,pick,from);suite.edit(lookChange(id,ex));toast(`「${LOOKS[id][0]}」をもとに作りました`);
 }
 const first=()=>{const id=LOOKS[new URLSearchParams(location.search).get('look')]?new URLSearchParams(location.search).get('look'):lookIds[0],o={...lookOf(id)};for(const k of own(id).keep||[])o[k]=structuredClone(own(id)[k]);return o};

 // ---------- 開始 ----------
 try{
  stage=createStage({canvas,stencil:!!spec.stencil,onCamera(){if(!ready||!stage||suite.busy())return;const r=v=>v.toArray().map(x=>+x.toFixed(4));state.cam=r(stage.free.pos);state.target=r(stage.free.target)},onLost(){fail(Error('描画が中断されました。'))}});
  stage.renderer.debug.onShaderError=(gl,p,v,f)=>{console.error('SHADER',gl.getShaderInfoLog(v)||gl.getShaderInfoLog(f)||gl.getProgramInfoLog(p));fail(Error('シェーダーを準備できませんでした。'))};
  stage.resize(1920,1080);Object.assign(state,first());engine=spec.create({...app,stage,state,THREE,app});
 }catch(e){fail(e)}
 const MODEL_KEYS=['model','clip','inPlace','seam'];
 suite.start({
  state,groups,params,samples:[DEF,...lookIds.map(own)],outputs:OUTPUTS,autoplay:false,
  rates:{animSpeed:'rate',spin:'rate',camPeriod:'period',...spec.rates},seamless:v=>v.play==='loop',wraps:v=>v.play==='once',
  ready:()=>!!engine&&engineReady(),
  show(f,{alpha}){draw(alpha?'alpha':state.output,f)},
  changed(keys){
   if(spec.models&&keys.some(k=>MODEL_KEYS.includes(k))&&!attach(state))void useModel();
   try{engine?.change?.(keys,state)}catch(e){fail(e)}
  },
  // モデルや形の準備ができるまで待つ（書き出しと、止めて見る時）
  async prepare(f){const v=suite.kf.values(f);let did=false;if(spec.models){const p=ensure(v);if(p){await p;did=true}if(f===suite.frame&&attach(v)&&did)suite.schedule()}const q=engine?.prepare?.(v,f);if(q){await q;did=true}return did?undefined:false},
  size:v=>({width:SIZES[v.outSize][0],height:SIZES[v.outSize][1]}),resize(w,hh){stage?.resize(w,hh)},quality:1.8,cycle:v=>total(v),duration:300,
  file:v=>`${spec.slug}-${v.look||'custom'}`,locked(on){stage?.syncControls(!on&&!fileCam())},
  companion(c){
   const ids=Object.keys(c);if(c.model==='file'&&!fileModel){toast('「素材・プロジェクト」からモデルを読み込んでください');suite.showLeft('project')}
   if(ids.length===1&&ids[0]==='model'&&c.model!=='file')return {clip:0,...(state.camMode==='file'?{camMode:'free'}:{})};
   return c.colors&&!('colorBy' in c)&&ids.length<3&&state.colorBy===0&&!hide.has('colorBy')&&THEMES.some(t=>String(t[1])===String(c.colors))?{colorBy:spec.themeColorBy??1}:{};
  },
  looks:lookIds.map(id=>({id,label:LOOKS[id][0],colors:own(id).colors||DEF.colors})),look:v=>v.look,pick:id=>suite.edit(lookChange(id)),themes:themeList,random,reseed:true,reset:()=>({...structuredClone(DEF),...first()}),
  favorites:{key:`artfactory_${spec.slug}_v1`,max:12,label:(v,c)=>({text:LOOKS[c.look]?.[0]||'カスタム',colors:c.colors}),read(v,c){if(!LOOKS[c.look])c.look='';if(c.model==='file'){if(state.model==='file'){delete c.model;delete c.clip}else{c.model=DEF.model;c.clip=0}}return c}},
  keys:e=>spec.keys?.[e.code]?(spec.keys[e.code](app),true):false,media:()=>[fileModel?.name,...(spec.media?.()||[])].filter(Boolean),
  refresh(v){
   outNote.textContent=NOTES[v.output]||'';const c=camB()?.camera;camInfo.parentElement.hidden=!c;
   if(c){const [w,hh]=SIZES[v.outSize],same=Math.abs(c.aspect-w/hh)<.01,d=x=>(Math.atan(x)*360/Math.PI).toFixed(1);camInfo.textContent=`「${c.name}」：水平画角 ${d(c.tanX)}°、比率 ${c.aspect.toFixed(3)}${c.n>1?'、動きあり':''}${c.shift.some(Boolean)?`、シフト ${c.shift.map(x=>x.toFixed(3)).join(' / ')}`:''}。`+(same?'':'出力サイズの縦横比がファイルと違います。Blenderの解像度と同じ比率のサイズを選ぶと、同じ見え方になります。')}
   if(modelOff)modelOff.hidden=!fileModel;
   if(info)info.textContent=loading||(baked?(v.model==='file'&&fileModel?`「${baked.name}」 `:'')+`${baked.tris.toLocaleString()}面${baked.clipNames.length?`・動き${baked.clipNames.length}種`:''}${baked.dur?`（${baked.dur.toFixed(2)}秒）`:''}`+(baked.missing.length?`。見つからない画像: ${baked.missing.join('、')}（モデルと一緒に選んでください）`:'')+(spec.models[v.model]?.credit?`　${spec.models[v.model].credit}`:''):'');
   suite.warn(keyColor(v.background)&&v.output==='normal'?'グリーン・ブルー背景では、光る粒や半透明の部分に背景色が混ざります。光る素材は黒背景か、透過PNG連番がおすすめです。':'');spec.refresh?.(v,app);
  }
 });
 ready=true;engine?.edited?.(suite.kf);suite.kf.on(()=>engine?.edited?.(suite.kf));
 if(spec.models&&!attach(state))void useModel();
 app.draw=(f=frameNow)=>suite.seek(f);globalThis.artApp=app;suite.wait=()=>engineReady()&&!loading&&!engine?.isBusy?.();
 const wait=setInterval(()=>{if(suite.failed){clearInterval(wait);return}if(!suite.wait())return;clearInterval(wait);if(begun)return;begun=true;suite.reload();suite.schedule();if(!still&&!suite.playing)void suite.transport.play()},50);
 return app;
}}
