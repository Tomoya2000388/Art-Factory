import {createStudio,bindRange,bindPalette,bindColor,isShortcut,normalizeHex} from '../No.0000_Home/studio/studio.js?v=20261228-3';
import {createEngine,motion,totalFrames,greenish,WIDTH,HEIGHT,FPS,MAX} from './phyllotaxis.js?v=20261228-1';
import {DEFAULTS,LOOKS,THEMES} from './looks.js?v=20261228-1';
import {makeZip} from './zip.js?v=20261228-1';

const $=id=>document.getElementById(id);
const FAV_KEY='phyllotaxis_favorites_v1',FAV_MAX=12;
const GOLDEN=137.508;
// 選択肢: 設定名 → [ボタンの置き場所, {値: 表示名}]
const CHOICES={
 layout:['layouts',{disc:'円盤',sphere:'球',dome:'ドーム',cylinder:'柱'}],
 shape:['shapes',{sphere:'球体',octahedron:'結晶',box:'キューブ',petal:'花びら',drop:'種',coin:'コイン',ring:'リング',spike:'とげ'}],
 orient:['orients',{tumble:'くるくる回る',face:'面に沿ってそろう'}],
 finish:['finishes',{standard:'標準',soft:'マット',metal:'金属',flat:'発光'}],
 play:['plays',{endless:'ずっと動く',loop:'ループ',once:'登場→退場'}],
 inType:['in-types',{center:'中心から',outer:'外側から',random:'ばらばら',fly:'集まる'}],
 outType:['out-types',{center:'中心から',outer:'外側から',random:'ばらばら',fly:'散る'}],
 colorBy:['color-by',{radius:'中心→外周',arm:'らせんの腕',random:'ばらばら'}],
 arms:['arms',{5:'5',8:'8',13:'13',21:'21',34:'34'}],
 autoCam:['auto-cams',{off:'なし',turn:'一周',sway:'揺れ'}]
};
const ANGLES=[['黄金角',GOLDEN],['5本 144°',144],['8本 135°',135],['13本 138.5°',138.462],['21本 137.1°',137.143],['34本 137.6°',137.647]];
const CAMS=[['正面',[0,0,32]],['斜め',[0,-16,24]],['側面',[28,0,2]]];
const OUTPUTS={normal:'通常',matte:'白黒マット',depth:'奥行きマップ'};
const NOTES={
 normal:'グリーンなどの単色背景で録画し、編集ソフトで抜いて使います。',
 matte:'黒背景の「通常」とこの素材を1本ずつ録画すると、ルミナンスマットで透過合成できます。録画は毎回同じ最初のコマから始まるので、カメラに触れなければ2本の動きがそろいます。',
 depth:'手前が白、奥が黒です。After Effectsの「カメラレンズブラー」のブラーマップなど、奥行きを使う加工に使えます。'
};
const f2=v=>v.toFixed(2),sec=v=>v+' 秒',deg=v=>v+'°',or0=(f,z='なし')=>v=>v?f(v):z;
// id: [置き場所, 表示名, 最小, 最大, 刻み, 表示形式, 表示する条件]
const RANGES={
 count:['build','要素数 (Count)',20,MAX,10,String],
 angle:['build','発散角 (Angle)',130,145,.002,v=>v.toFixed(3)+'°'],
 spread:['build','広がり (Spread)',.1,1.2,.01,f2],
 zDepth:['build','立体の高さ (Z-Depth)',-.06,.06,.001,v=>v.toFixed(3),s=>s.layout==='disc'],
 tilt:['build','全体の傾き',-90,90,1,deg],
 scale:['shape','要素サイズ (Scale)',.05,3,.01,f2],
 sizeIn:['shape','中心の大きさ',0,2,.05,f2],
 sizeOut:['shape','外周の大きさ',0,2,.05,f2],
 tumble:['shape','要素が回る速さ',-3,3,.1,or0(v=>v.toFixed(1)),s=>s.orient==='tumble'],
 lean:['shape','起き上がり（内側ほど立つ）',0,90,1,or0(deg),s=>s.orient==='face'],
 rotSpeed:['motion','全体の回転 (Rotation)',-2,2,.05,or0(f2)],
 waveAmp:['motion','波の大きさ (Wave Amp)',0,4,.05,or0(f2)],
 waveSpeed:['motion','波の速さ (Wave Speed)',0,6,.1,or0(f2)],
 angleMorph:['motion','発散角の揺らぎ (Morph)',0,.35,.005,or0(v=>v.toFixed(3)+'°')],
 flow:['motion','湧き出し（＋外へ / −中へ）',-80,80,1,or0(v=>Math.abs(v)+' 個/秒')],
 loopSec:['play','1周の長さ',2,30,1,sec,s=>s.play==='loop'],
 inSec:['play','現れる時間',0,8,.1,or0(sec),s=>s.play==='once'],
 holdSec:['play','見せる時間',0,15,.1,or0(sec),s=>s.play==='once'],
 outSec:['play','消える時間',0,8,.1,or0(sec,'消えない'),s=>s.play==='once'],
 camPeriod:['cam','カメラの1往復・1周の時間',3,40,1,sec,s=>s.autoCam!=='off'],
 camSway:['cam','揺れの角度',3,80,1,deg,s=>s.autoCam==='sway']
};
const state={...structuredClone(DEFAULTS),output:'normal'};
let engine=null,failed=false,ready=false,paused=false,guide=false,frame=0,dirty=true,exporting=false,sequence=null,toastTimer=0;

function toast(text){const e=$('toast');e.textContent=text;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.style.opacity=0},3000)}
function fail(e){
 console.error(e);failed=true;$('error').hidden=false;
 $('error-text').textContent=(e?.message||String(e))+'\nブラウザのハードウェアアクセラレーション（WebGL）を有効にして、再読み込みしてください。';
}
try{engine=createEngine({canvas:$('canvas'),state,onCamera(){dirty=true},onLost(){fail(Error('描画が中断されました。'));studio?.refresh()}})}catch(e){fail(e)}

// ---------- 録画（共通モジュール） ----------
const recording=()=>$('af-console').dataset.state==='recording';
const busy=()=>studio.active()||!!sequence;
let wasRecording=false;
const studio=createStudio({
 canvas:$('canvas'),
 // 共通モジュールは保存時に名前を文字列化するため、その時点の設定をファイル名に入れられる
 filename:{toString:()=>`Phyllotaxis-${state.look}-${state.output==='normal'?state.background.slice(1):state.output}${state.play==='loop'&&exporting?`-loop${state.loopSec}s`:''}`},
 canRecord:()=>!!engine&&!failed&&!sequence,
 quality:1.75, // 元のツールと同じ14Mbps
 frameLimit:()=>exporting?totalFrames(state):Infinity,
 // 録画は必ず最初のコマから始め、1コマ＝1/30秒で進める。PCが重くても動きはカクつかない
 beforeFrame(){
  if(failed)return;
  if(recording()){
   if(!wasRecording){wasRecording=true;frame=0;if(paused){paused=false;refresh()}}
   else advance(1);
   engine.controls.update();
  }
  draw();
 }
});
function advance(n){const total=totalFrames(state);frame+=n;if(frame>=total)frame%=total;dirty=true}
function draw(){
 engine.render(frame,state.output);dirty=false;
 const total=totalFrames(state);
 if(total<Infinity){$('frame').value=Math.floor(frame);$('frame-value').textContent=`${f2(frame/FPS)} / ${f2(total/FPS)} 秒`}
}
function restart(){frame=0;dirty=true;if(paused){paused=false;refresh()}}

// ---------- UI部品 ----------
function button(root,label,value,onPick){const b=document.createElement('button');b.type='button';b.dataset.value=value;b.append(...[label].flat());b.onclick=onPick;$(root).append(b);return b}
function mark(root,value){for(const b of $(root).children)b.setAttribute('aria-pressed',String(b.dataset.value===String(value)))}
function toggle(id,label,on){$(id).setAttribute('aria-pressed',String(on));$(id).textContent=`${label}：${on?'ON':'OFF'}`}
function swatch(colors){const s=document.createElement('span');s.className='ph-swatch';s.style.background=`linear-gradient(135deg,${colors.length>1?colors:[colors[0],colors[0]]})`;return s}

for(const [id,[place,label,min,max,step,format]] of Object.entries(RANGES)){
 const box=document.createElement('div');box.className='af-control';
 box.innerHTML=`<label for="${id}">${label}<output id="${id}-value"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${state[id]}">`;
 $(place+'-ranges').append(box);
 bindRange(id,v=>{if(ready)set({[id]:v})},format);
}
const palette=bindPalette('colors',{colors:state.colors,label:'配色（中心 → 外周）',onChange:v=>{state.colors=v;if(ready)refresh()}});
const background=bindColor('background',{value:state.background,label:'背景色 (Background)',presets:[{label:'純緑',value:'#00FF00'},{label:'標準GB',value:'#00B140'},{label:'ブルー',value:'#0000FF'},{label:'黒',value:'#000000'}],onChange:v=>{state.background=v;if(ready)refresh()}});

// ループでそろえた結果を、言葉で見せる
function loopNote(){
 const m=motion(state),turns=Math.round(m.rot*state.loopSec/(Math.PI*2)),waves=Math.round(m.wave*state.loopSec/(Math.PI*2)),list=[];
 if(turns)list.push(`回転${Math.abs(turns)}周`);
 if(waves&&state.waveAmp)list.push(`波${waves}回`);
 if(m.steps)list.push(`湧き出し${Math.abs(m.steps)}個`);
 return `最後と最初がつながります。速さは1周の長さに合わせて自動でそろえます${list.length?`（今は${list.join('・')}）`:''}。`;
}
// stateを画面の表示と描画に反映する
function refresh(){
 for(const [id,[,,,,,format,show]] of Object.entries(RANGES)){$(id).value=state[id];$(id+'-value').textContent=format(state[id]);$(id).parentElement.hidden=!!show&&!show(state)}
 for(const [key,[root]] of Object.entries(CHOICES))mark(root,state[key]);
 mark('looks',state.look);mark('outputs',state.output);mark('angles',state.angle);
 mark('themes',THEMES.findIndex(t=>t[1].join()===state.colors.join()));
 const once=state.play==='once',ends=state.play!=='endless';
 $('in-box').hidden=!once||!state.inSec;$('out-box').hidden=!once||!state.outSec;$('arm-box').hidden=state.colorBy!=='arm';
 $('frame-box').hidden=$('export-box').hidden=!ends;if(ends)$('frame').max=totalFrames(state)-1;
 $('play-note').textContent=state.play==='loop'?loopNote():once?'現れてから消えるまでを1本の素材にします。':'元のツールと同じ、終わりのない動きです。好きな長さで録画できます。';
 const what=once?'1回ぶん':'1周ぶん';$('mp4-export').textContent=`${what}をMP4で書き出す`;
 $('seq-export').textContent=sequence?`中止する（${sequence.done} / ${sequence.total}）`:`${what}を透過PNG連番（ZIP）で書き出す`;
 $('output-note').textContent=NOTES[state.output];
 toggle('guide-toggle','セーフ枠',guide);toggle('guard','背景が緑のとき、緑に近い色を避ける',state.guard);
 $('pause').innerHTML=`${paused?'再生':'一時停止'} <span class="af-key">P</span>`;
 const near=greenish(state.background)?state.colors.filter(greenish):[];
 $('warning').hidden=!near.length;
 $('warning').textContent=`${near.join('、')} は背景の緑と一緒に抜けるおそれがあるため、${state.guard?'黄色か水色に置きかえて描いています':'別の色にするか、「緑に近い色を避ける」をONにしてください'}。`;
 dirty=true;
}
const set=change=>{Object.assign(state,change);refresh()};
// 色やカメラを含む変更をまとめて反映する
function apply(change){
 ready=false;Object.assign(state,structuredClone(change));
 palette.set(state.colors);background.set([state.background]);engine?.setCamera(state.cam,state.target);
 ready=true;refresh();
}
const setPaused=v=>{paused=v;refresh()};

// ---------- 操作 ----------
for(const [key,[root,items]] of Object.entries(CHOICES))for(const [value,label] of Object.entries(items))
 button(root,label,value,()=>{
  if(key==='play'&&busy()){toast('書き出しが終わってから切り替えてください');return}
  set({[key]:key==='arms'?Number(value):value});if(key==='play'&&value!=='endless')restart();
 });
const lookIds=Object.keys(LOOKS);
// 見本は見た目だけを変え、背景・再生のしかた・出力は今のまま残す
const KEEP=['play','loopSec','inSec','holdSec','outSec','inType','outType','background','guard'];
function lookOf(id){const out={...structuredClone(DEFAULTS),...structuredClone(LOOKS[id][1]),look:id};for(const k of KEEP)delete out[k];return out}
lookIds.forEach((id,i)=>{const b=button('looks',[swatch(LOOKS[id][1].colors||DEFAULTS.colors),LOOKS[id][0]],id,()=>apply(lookOf(id)));b.className='ph-look';b.title='キー '+(i+1)});
const setTheme=i=>apply({colors:THEMES[i][1]});
THEMES.forEach(([name,colors],i)=>{const b=button('themes',swatch(colors),i,()=>setTheme(i));b.title=b.ariaLabel=name});
for(const [label,v] of ANGLES)button('angles',label,v,()=>set({angle:v}));
for(const [label,p] of CAMS)button('cams',label,label,()=>engine?.setCamera(p));
button('cams','全体','fit',()=>engine?.fit());
for(const [v,label] of Object.entries(OUTPUTS))button('outputs',label,v,()=>set({output:v}));
$('guard').onclick=()=>set({guard:!state.guard});
$('guide-toggle').onclick=()=>{guide=!guide;$('guide').hidden=!guide;refresh()};
$('frame').addEventListener('input',e=>{if(busy())return;paused=true;frame=Number(e.target.value);refresh()});
$('restart').onclick=()=>{if(!busy())restart()};
$('pause').onclick=()=>{if(!busy())setPaused(!paused)};
$('mp4-export').onclick=()=>{if(busy()||$('af-record').disabled){toast('今は書き出しを開始できません');return}exporting=true;studio.start();if(!studio.active())exporting=false};

function random(){
 const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(lookIds),look=lookOf(id);
 for(const k of ['count','spread','scale','rotSpeed','waveAmp','waveSpeed']){
  const [,,min,max,step]=RANGES[k];if(look[k])look[k]=+Math.min(max,Math.max(min,Math.round(look[k]*(.7+Math.random()*.7)/step)*step)).toFixed(3);
 }
 if(look.shape!=='petal'&&Math.random()<.7){look.shape=pick(Object.keys(CHOICES.shape[1]).filter(v=>v!=='petal'));look.orient=pick(['tumble','face'])}
 if(Math.random()<.35)look.angle=pick(ANGLES)[1];
 if(Math.random()<.3){look.colorBy='arm';look.arms=pick([8,13,21,34])}
 if(Math.random()<.5)look.rotSpeed*=-1;
 look.finish=pick(Object.keys(CHOICES.finish[1]));look.colors=pick(THEMES)[1];
 apply(look);toast(`「${LOOKS[id][0]}」をもとに作りました（背景と再生のしかたはそのまま）`);
}
function reset(){guide=false;$('guide').hidden=true;apply({...DEFAULTS,output:'normal'});restart();toast('初期値に戻しました')}
const cycle=(list,now)=>list[(list.indexOf(now)+1)%list.length];
$('random').onclick=()=>{if(!busy())random()};$('reset').onclick=()=>{if(!busy())reset()};
addEventListener('keydown',e=>{
 if(!isShortcut(e)||sequence)return;
 const n=/^(?:Digit|Numpad)([1-8])$/.exec(e.code);
 if(n)apply(lookOf(lookIds[n[1]-1]));
 else if(e.code==='KeyV')apply(lookOf(cycle(lookIds,state.look)));
 else if(e.code==='KeyC')setTheme((THEMES.findIndex(t=>t[1].join()===state.colors.join())+1)%THEMES.length);
 else if(e.code==='KeyM')set({output:cycle(Object.keys(OUTPUTS),state.output)});
 else if(recording())return;
 else if(e.code==='KeyN')random();
 else if(e.code==='KeyR')reset();
 else if(e.code==='KeyT')restart();
 else if(e.code==='KeyP')setPaused(!paused);
});

// ---------- 透過PNG ----------
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
const alphaBlob=at=>new Promise((resolve,reject)=>{engine.render(at,'normal',true);$('canvas').toBlob(b=>b?resolve(b):reject(Error('PNGを生成できませんでした。')),'image/png')});
const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-');
$('alpha-png').onclick=async()=>{
 if(!engine||failed)return;
 if(busy()){toast('書き出しが終わってから保存してください');return}
 try{const wait=alphaBlob(frame);dirty=true;download(await wait,`Phyllotaxis-${state.look}-alpha-${stamp()}.png`);studio.setStatus('背景なしの透過PNGを保存しました。')}catch(e){studio.setStatus(e.message)}
};
$('seq-export').onclick=async()=>{
 if(sequence){sequence.stop=true;return}
 if(!engine||failed||busy()){toast('今は書き出しを開始できません');return}
 // 書き出し中に設定やカメラが変わっても、途中で絵が変わらないように操作を止める
 const job=sequence={done:0,total:totalFrames(state),stop:false},files=[],name=`Phyllotaxis-${state.look}-alpha`;
 const lock=on=>{engine.controls.enabled=!on;for(const e of document.querySelectorAll('.af-settings button,.af-settings input'))if(e.id!=='seq-export')e.disabled=on};
 engine.setCamera(state.cam,state.target);lock(true);studio.refresh();let bytes=0;
 try{
  for(let i=0;i<job.total&&!job.stop&&!failed;i++){
   const b=await alphaBlob(i);bytes+=b.size;files.push([`${name}/${name}_${String(i).padStart(5,'0')}.png`,b]);
   if(bytes>3.5e9)throw Error('ZIPが大きくなりすぎるため中止しました。長さを短くしてください。');
   job.done=i+1;$('seq-export').textContent=`中止する（${job.done} / ${job.total}）`;await new Promise(r=>setTimeout(r));
  }
  if(failed)throw Error('描画が中断されたため、書き出せませんでした。');
  if(job.stop)studio.setStatus('透過PNG連番の書き出しを中止しました。');
  else{studio.setStatus('ZIPにまとめています…');download(await makeZip(files),`${name}-${stamp()}.zip`);studio.setStatus(`${job.total}コマの透過PNG連番を保存しました（30fps）。`)}
 }catch(e){studio.setStatus(e.message||String(e))}
 // 色の編集欄は上下ボタンの使える・使えないを自分で決めるので、作り直して戻す
 sequence=null;lock(false);apply({});studio.refresh();
};

// ---------- お気に入り（ブラウザ内に保存） ----------
function loadFavs(){try{const v=JSON.parse(localStorage.getItem(FAV_KEY));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}}
function saveFavs(list){try{localStorage.setItem(FAV_KEY,JSON.stringify(list));return true}catch{toast('このブラウザには保存できませんでした');return false}}
// 保存データが古い・壊れている場合も、使える値だけを取り出す
function clean(item){
 const out=structuredClone(DEFAULTS),vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 for(const [k,[,,min,max]] of Object.entries(RANGES))if(Number.isFinite(item[k]))out[k]=Math.min(max,Math.max(min,item[k]));
 out.count=Math.round(out.count);
 for(const [k,[,items]] of Object.entries(CHOICES))if(Object.hasOwn(items,String(item[k])))out[k]=k==='arms'?Number(item[k]):item[k];
 if(Object.hasOwn(LOOKS,String(item.look)))out.look=item.look;
 if(typeof item.guard==='boolean')out.guard=item.guard;
 out.background=(typeof item.background==='string'&&normalizeHex(item.background))||out.background;
 if(Array.isArray(item.colors)&&item.colors.length>=1&&item.colors.length<=6&&item.colors.every(normalizeHex))out.colors=item.colors.map(normalizeHex);
 if(vec(item.cam))out.cam=item.cam;if(vec(item.target))out.target=item.target;
 return out;
}
function renderFavs(){
 const list=loadFavs();$('fav-count').textContent=`${list.length} / ${FAV_MAX}`;$('favs').replaceChildren();
 list.forEach((raw,i)=>{
  const item=clean(raw),row=document.createElement('div'),load=document.createElement('button'),del=document.createElement('button'),text=document.createElement('span'),sub=document.createElement('small');
  row.className='ph-fav';load.type=del.type='button';text.textContent=LOOKS[item.look][0];sub.textContent=`${CHOICES.shape[1][item.shape]}・${item.count}個・${item.angle.toFixed(3)}°`;text.append(sub);
  load.append(swatch(item.colors),text);load.onclick=()=>{if(busy())return;apply(clean(raw));restart();toast('お気に入りを復元しました')};
  del.textContent='×';del.setAttribute('aria-label',`${i+1}番目のお気に入りを削除`);del.onclick=()=>{const l=loadFavs();l.splice(i,1);saveFavs(l);renderFavs()};
  row.append(load,del);$('favs').append(row);
 });
}
$('save-fav').onclick=()=>{
 const list=loadFavs();if(list.length>=FAV_MAX){toast(`保存できるのは${FAV_MAX}件までです`);return}
 const {output,...item}=state;list.unshift(item);if(saveFavs(list)){renderFavs();toast('お気に入りに保存しました')}
};

// ---------- 描画ループ ----------
ready=true;refresh();renderFavs();
let last=performance.now();
function loop(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if(!failed&&engine&&!sequence){
  try{
   if(!recording()){
    if(wasRecording){wasRecording=false;exporting=false}
    engine.controls.update();
    if(!paused)advance(dt*FPS);
    if(dirty)draw();
   }
  }catch(e){fail(e);studio.refresh()}
 }
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
