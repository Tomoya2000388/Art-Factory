import {createStudio,bindRange,bindPalette,bindColor,isShortcut,normalizeHex} from '../No.0000_Home/studio/studio.js?v=20261228-3';
import {createEngine,totalFrames,beats,keyColor,FPS,MAX} from './lotus.js?v=20261228-1';
import {DEFAULTS,LOOKS,THEMES,FORMS_LABEL,themeState} from './looks.js?v=20261228-2';
import {makeZip} from './zip.js?v=20261228-1';

const $=id=>document.getElementById(id);
const FAV_KEY='lotus_favorites_v1',FAV_MAX=12;
// 選択肢: 設定名 → [ボタンの置き場所, {値: 表示名}]
const CHOICES={
 form:['forms',FORMS_LABEL],
 finish:['finishes',{standard:'標準',metal:'金属',glass:'ガラス',line:'線画',neon:'ネオン',aurora:'オーロラ',lantern:'灯籠',cel:'アニメ'}],
 core:['cores',{glow:'光の玉',pod:'花托（はちす）',none:'なし'}],
 layout:['layouts',{flow:'流れ',single:'一輪',pond:'蓮池',ring:'円陣',mandala:'曼荼羅',grid:'花の壁',helix:'らせん',sphere:'花の球',tunnel:'トンネル',burst:'湧き出し'}],
 dir:['dirs',{left:'← 左へ',right:'→ 右へ',up:'↑ 上へ',down:'↓ 下へ',near:'手前へ',far:'奥へ'}],
 orient:['orients',{omni:'全方位ランダム',zeroG:'無重力',stage:'正面・横・背面',parade:'斜め俯瞰パレード',out:'配置に合わせる',front:'正面を向く',up:'上を向く'}],
 bloom:['blooms',{cycle:'ばらばら',wave:'波',beat:'拍',hold:'止める'}],
 order:['orders',{same:'同時',left:'左から',center:'中心から',random:'ばらばら'}],
 dustShape:['dust-shapes',{square:'金箔',dot:'丸',star:'きらめき',soft:'蛍'}],
 dustMove:['dust-moves',{left:'←',right:'→',up:'↑',down:'↓',drift:'漂う'}],
 kaleido:['kaleidos',{0:'なし',4:'4',6:'6',8:'8',12:'12'}],
 play:['plays',{endless:'ずっと動く',loop:'ループ',once:'登場→退場'}],
 inType:['in-types',{bloom:'咲く',gather:'花びらが集まる',rise:'昇る',fly:'飛んでくる'}],
 outType:['out-types',{scatter:'花びらが散る',close:'閉じる',sink:'沈む',fly:'飛び去る'}],
 remap:['remaps',{gold:'金',magenta:'紅',cyan:'水色',white:'白'}],
 autoCam:['auto-cams',{off:'なし',turn:'一周',sway:'揺れ',push:'寄り引き'}],
 size:['sizes',{hd:'1920×1080',square:'1920×1920（元）',tall:'1080×1920',wide:'3840×1080',uhd:'3840×2160'}]
};
const NUMERIC=['kaleido'];
const SIZES={square:[1920,1920],hd:[1920,1080],tall:[1080,1920],wide:[3840,1080],uhd:[3840,2160]};
const CAMS=[['正面',[0,0,26.5]],['斜め俯瞰',[0,14.5,22.5]],['真上',[0,26.5,.01]],['見上げ',[0,-14,22.5]]];
const OUTPUTS={normal:'通常',matte:'白黒マット',depth:'奥行きマップ'};
const NOTES={
 normal:'グリーンなどの単色背景で録画し、編集ソフトで抜いて使います。',
 matte:'黒背景の「通常」とこの素材を1本ずつ録画すると、ルミナンスマットで透過合成できます。録画は毎回同じ最初のコマから始まるので、設定とカメラに触れなければ2本の動きがそろいます。',
 depth:'手前が白、奥が黒です。After Effectsの「カメラレンズブラー」のブラーマップなど、奥行きを使う加工に使えます。'
};
const LAYOUT_NOTES={flow:'元のツールの並べ方です。',single:'1輪を大きく見せます。',pond:'水面に浮かべます。「斜め俯瞰」のアングルが向いています。',mandala:'37輪、61輪のときに輪がきれいに閉じます。'};
const f2=v=>v.toFixed(2),sec=v=>v+' 秒',deg=v=>v+'°',x2=v=>v.toFixed(2)+'x',pct=v=>Math.round(v*100)+'%',or0=(f,z='なし')=>v=>v?f(v):z;
const multi=s=>s.layout!=='single';
// id: [置き場所, 表示名, 最小, 最大, 刻み, 表示形式, 表示する条件]
const RANGES={
 petalMul:['form','花びらの枚数',.5,2,.05,x2],
 petalL:['form','花びらの長さ',.5,1.8,.05,x2],
 petalW:['form','花びらの幅',.3,1.8,.05,x2],
 curl:['form','花びらの反り',-.5,.9,.05,v=>(v>0?'+':'')+v.toFixed(2)],
 glow:['form','発光・透過輝度',.4,2.5,.05,f2],
 lineW:['form','線の太さ',1,10,.5,v=>v+' px',s=>['line','neon','cel','glass'].includes(s.finish)],
 count:['layout','花の数',1,MAX,1,v=>v+' 輪',multi],
 scaleMult:['layout','花の大きさ',.3,2.5,.05,x2],
 sizeVar:['layout','大きさのばらつき',0,1.4,.05,or0(pct),multi],
 depthSpread:['layout','広がり（奥行き・上下）',.3,1.8,.05,x2,multi],
 flowSpeed:['layout','流れる速さ',0,4,.05,or0(x2,'停止'),multi],
 float:['layout','ゆらぎ（浮き沈み）',0,3,.1,or0(x2)],
 stem:['pond','茎の高さ',0,6,.1,or0(v=>v.toFixed(1),'水面に浮く')],
 leaves:['pond','蓮の葉',0,60,1,or0(v=>v+' 枚')],
 ripples:['pond','波紋',0,24,1,or0(String)],
 angleSpread:['orient','角度の多様性',0,1,.01,v=>v===1?'100%（360°）':v?pct(v):'そろえる'],
 tumbleSpeed:['orient','回転の速さ',0,3,.05,or0(x2,'停止')],
 bloomSpeed:['bloom','咲く・閉じる速さ',0,3,.05,or0(x2,'停止'),s=>['cycle','wave'].includes(s.bloom)],
 bpm:['bloom','テンポ (BPM)',50,200,1,String,s=>s.bloom==='beat'],
 beatEvery:['bloom','何拍ごとに咲くか',1,8,1,v=>v+' 拍',s=>s.bloom==='beat'],
 bias:['bloom','開き具合（つぼみ ⇄ 満開）',-1,1,.05,v=>v?(v>0?'満開寄り +':'つぼみ寄り ')+v.toFixed(2):'標準'],
 petalLag:['bloom','花びらが順に開く',0,1,.05,or0(pct,'一斉')],
 explode:['bloom','花びらを離す（分解）',0,3,.05,or0(f2)],
 dust:['extra','粒の数',0,1500,10,or0(String)],
 dustSize:['extra','粒の大きさ',.04,.8,.02,f2,s=>s.dust>0],
 twinkle:['extra','粒のまたたき',0,1,.05,or0(pct),s=>s.dust>0],
 shower:['extra','舞う花びら',0,240,5,or0(v=>v+' 枚')],
 halo:['extra','後光',0,1,.05,or0(pct)],
 haloSize:['extra','後光の大きさ',6,50,1,String,s=>s.halo>0],
 bloomGlow:['post','グロー（光のにじみ）',0,2,.05,or0(f2)],
 glowSize:['post','グローの広がり',.4,3,.1,f2,s=>s.bloomGlow>0],
 loopSec:['play','1周の長さ',4,30,1,sec,s=>s.play==='loop'],
 inSec:['play','登場の時間',0,8,.1,or0(sec),s=>s.play==='once'],
 holdSec:['play','見せる時間',0,15,.1,or0(sec),s=>s.play==='once'],
 outSec:['play','退場の時間',0,8,.1,or0(sec,'消えない'),s=>s.play==='once'],
 hueVar:['color','花ごとの色の差',0,180,1,or0(v=>'±'+v+'°')],
 hueSpeed:['color','色のうつろい',0,4,.1,or0(x2)],
 guardPower:['guard','削る強さ',.05,1,.05,pct,s=>s.guard],
 camPeriod:['cam','カメラの1往復・1周の時間',3,40,1,sec,s=>s.autoCam!=='off'],
 camSway:['cam','揺れの角度',3,80,1,deg,s=>s.autoCam==='sway'],
 camPush:['cam','寄る量',.1,.8,.05,pct,s=>s.autoCam==='push']
};
const TOGGLES={sepals:'がく・花の裏側',reflect:'水面の映り込み',aura:'光の輪',mirror:'左右対称',guard:'背景と同じ色を花から除く（緑よけ）'};
const SPEEDS=['flowSpeed','bloomSpeed','tumbleSpeed'];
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
 filename:{toString:()=>`Lotus-${state.look}-${state.output==='normal'?state.background.slice(1):state.output}${state.play==='loop'&&exporting?`-loop${state.loopSec}s`:''}`},
 canRecord:()=>!!engine&&!failed&&!sequence,
 size:()=>{const [width,height]=SIZES[state.size];return {width,height}},
 quality:1.7, // 元のツールと同じ約24Mbps（1920×1920のとき）
 frameLimit:()=>exporting?totalFrames(state):Infinity,
 // 録画は必ず最初のコマから始め、1コマ＝1/30秒で進める。PCが重くても動きはカクつかない
 beforeFrame(){
  if(failed)return;
  if(recording()){
   if(!wasRecording){wasRecording=true;frame=0;engine.resetTime();if(paused){paused=false;refresh()}}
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
function restart(){frame=0;engine?.resetTime();dirty=true;if(paused){paused=false;refresh()}}

// ---------- UI部品 ----------
function button(root,label,value,onPick){const b=document.createElement('button');b.type='button';b.dataset.value=value;b.append(...[label].flat());b.onclick=onPick;$(root).append(b);return b}
function mark(root,value){for(const b of $(root).children)b.setAttribute('aria-pressed',String(b.dataset.value===String(value)))}
function toggle(id,label,on){$(id).setAttribute('aria-pressed',String(on));$(id).textContent=`${label}：${on?'ON':'OFF'}`}
function swatch(colors){const s=document.createElement('span');s.className='lo-swatch';s.style.background=`linear-gradient(135deg,${colors.length>1?colors:[colors[0],colors[0]]})`;return s}

for(const [id,[place,label,min,max,step,format]] of Object.entries(RANGES)){
 const box=document.createElement('div');box.className='af-control';
 box.innerHTML=`<label for="${id}">${label}<output id="${id}-value"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${state[id]}">`;
 $(place+'-ranges').append(box);
 bindRange(id,v=>{if(!ready)return;if(SPEEDS.includes(id))engine?.retime(id,state[id],v,frame);set({[id]:v})},format);
}
const change=(key,v)=>{state[key]=v;if(ready)refresh()};
const COLORS={
 colors:bindPalette('colors',{colors:state.colors,label:'花びら（根元 → 先端）',onChange:v=>change('colors',v)}),
 sepal:bindPalette('sepal',{colors:state.sepal,max:2,label:'がく（根元 → 先端）',onChange:v=>change('sepal',v)})
};
for(const [key,label] of Object.entries({stamenC:'しべ・茎',coreC:'芯の光',dustC:'粒・後光',leafC:'蓮の葉'}))COLORS[key]=bindColor(key,{value:state[key],label,onChange:v=>change(key,v)});
COLORS.background=bindColor('background',{value:state.background,label:'背景色 (Background)',presets:[{label:'純緑',value:'#00FF00'},{label:'標準GB',value:'#00B140'},{label:'ブルー',value:'#0000FF'},{label:'黒',value:'#000000'}],onChange:v=>change('background',v)});
const themeIndex=()=>THEMES.findIndex(t=>Object.entries(themeState(t)).every(([k,v])=>String(state[k])===String(v)));
let sizeNow='';
function applySize(){
 if(state.size===sizeNow)return;sizeNow=state.size;const [w,h]=SIZES[state.size];
 engine?.resize(w,h);$('af-preview').style.setProperty('--ratio',w/h);
 document.querySelector('.af-output').textContent=`OUTPUT: ${w}×${h}px / ${FPS} FPS`;document.querySelector('.af-spec span').textContent=`${w} × ${h}`;studio.resize();
}

function loopNote(){
 const n=state.bloom==='beat'?`（拍は1周に${beats(state)}回、実際のテンポは約${(beats(state)*state.beatEvery*60/state.loopSec).toFixed(1)}）`:'';
 return `最後と最初がつながります。流れ・開花・回転の速さは1周の長さに合わせて自動でそろえます${n}。`;
}
// stateを画面の表示と描画に反映する
function refresh(){
 for(const [id,[,,,,,format,show]] of Object.entries(RANGES)){$(id).value=state[id];$(id+'-value').textContent=format(state[id]);$(id).parentElement.hidden=!!show&&!show(state)}
 for(const [key,[root]] of Object.entries(CHOICES))mark(root,state[key]);
 mark('looks',state.look);mark('outputs',state.output);
 mark('themes',themeIndex());applySize();
 const once=state.play==='once',ends=state.play!=='endless';
 $('in-box').hidden=!once||!state.inSec;$('out-box').hidden=!once||!state.outSec;
 $('dir-box').hidden=state.layout!=='flow';$('pond-section').hidden=$('leafC').hidden=state.layout!=='pond';
 $('order-box').hidden=!once&&!['wave','beat'].includes(state.bloom);
 $('layout-note').textContent=LAYOUT_NOTES[state.layout]||'';$('layout-note').hidden=!LAYOUT_NOTES[state.layout];
 $('frame-box').hidden=$('export-box').hidden=!ends;if(ends)$('frame').max=totalFrames(state)-1;
 $('play-note').textContent=state.play==='loop'?loopNote():once?'現れてから消えるまでを1本の素材にします。':'元のツールと同じ、終わりのない動きです。好きな長さで録画できます。';
 const what=once?'1回ぶん':'1周ぶん';$('mp4-export').textContent=`${what}をMP4で書き出す`;
 $('seq-export').textContent=sequence?`中止する（${sequence.done} / ${sequence.total}）`:`${what}を透過PNG連番（ZIP）で書き出す`;
 $('output-note').textContent=NOTES[state.output];
 toggle('guide-toggle','セーフ枠',guide);for(const [id,label] of Object.entries(TOGGLES))toggle(id,label,state[id]);
 $('pause').innerHTML=`${paused?'再生':'一時停止'} <span class="af-key">P</span>`;
 const key=keyColor(state.background);$('remap-box').hidden=!state.guard||key==='blue';
 $('warning').hidden=!key||state.guard&&key==='green';
 $('warning').textContent=key==='blue'&&state.guard?'ブルー背景では、緑の代わりに青を削って描きます。青系の配色は紫や灰色に寄ります。':'「緑よけ」がOFFです。背景に近い色の部分が、花ごと抜けるおそれがあります。';
 dirty=true;
}
const set=change=>{Object.assign(state,change);refresh()};
// 色やカメラを含む変更をまとめて反映する
function apply(change){
 ready=false;
 if(engine)for(const k of SPEEDS)if(k in change)engine.retime(k,state[k],change[k],frame);
 Object.assign(state,structuredClone(change));
 for(const [k,c] of Object.entries(COLORS))c.set([state[k]].flat());engine?.setCamera(state.cam,state.target);
 ready=true;refresh();
}
const setPaused=v=>{paused=v;refresh()};

// ---------- 操作 ----------
for(const [key,[root,items]] of Object.entries(CHOICES))for(const [value,label] of Object.entries(items))
 button(root,label,value,()=>{
  if((key==='play'||key==='size')&&busy()){toast('書き出しが終わってから切り替えてください');return}
  set({[key]:NUMERIC.includes(key)?Number(value):value});if(key==='play')restart();
 });
const lookIds=Object.keys(LOOKS);
// 見本は見た目だけを変え、背景・再生のしかた・出力は今のまま残す
const KEEP=['play','loopSec','inSec','holdSec','outSec','inType','outType','background','guard','guardPower','remap','size','seed'];
function lookOf(id){const out={...structuredClone(DEFAULTS),...structuredClone(LOOKS[id][1]),look:id};for(const k of KEEP)delete out[k];return out}
lookIds.forEach((id,i)=>{const b=button('looks',[swatch(LOOKS[id][1].colors||DEFAULTS.colors),LOOKS[id][0]],id,()=>apply(lookOf(id)));b.className='lo-look';if(i<9)b.title='キー '+(i+1)});
const setTheme=i=>apply(themeState(THEMES[i]));
THEMES.forEach(([name,colors],i)=>{const b=button('themes',swatch(colors),i,()=>setTheme(i));b.title=b.ariaLabel=name});
for(const [label,p] of CAMS)button('cams',label,label,()=>engine?.setCamera(p));
for(const [v,label] of Object.entries(OUTPUTS))button('outputs',label,v,()=>set({output:v}));
for(const id of Object.keys(TOGGLES))$(id).onclick=()=>set({[id]:!state[id]});
const reseed=()=>{set({seed:1+Math.floor(Math.random()*9999)});toast('花の配置と角度を作り直しました')};
$('reseed').onclick=()=>{if(!busy())reseed()};
$('guide-toggle').onclick=()=>{guide=!guide;$('guide').hidden=!guide;refresh()};
$('frame').addEventListener('input',e=>{if(busy())return;paused=true;frame=Number(e.target.value);refresh()});
$('restart').onclick=()=>{if(!busy())restart()};
$('pause').onclick=()=>{if(!busy())setPaused(!paused)};
$('mp4-export').onclick=()=>{if(busy()||$('af-record').disabled){toast('今は書き出しを開始できません');return}exporting=true;studio.start();if(!studio.active())exporting=false};

function random(){
 const pick=a=>a[Math.floor(Math.random()*a.length)],keys=k=>Object.keys(CHOICES[k][1]),id=pick(lookIds),look=lookOf(id);
 for(const k of ['petalL','petalW','petalMul','flowSpeed','tumbleSpeed','bloomSpeed']){
  const [,,min,max,step]=RANGES[k];look[k]=+Math.min(max,Math.max(min,Math.round(look[k]*(.75+Math.random()*.6)/step)*step)).toFixed(3);
 }
 if(Math.random()<.7)look.form=pick(keys('form'));
 if(Math.random()<.6)look.finish=pick(keys('finish'));
 if(Math.random()<.25)look.kaleido=pick([4,6,8,12]);
 if(Math.random()<.3)look.hueVar=pick([15,30,60]);
 if(Math.random()<.3)look.shower=pick([30,60,100]);
 if(look.layout==='flow')look.dir=pick(keys('dir'));
 look.core=pick(['glow','glow','pod']);
 apply({...look,...themeState(pick(THEMES)),seed:1+Math.floor(Math.random()*9999)});toast(`「${LOOKS[id][0]}」をもとに作りました（背景・再生・サイズはそのまま）`);
}
function reset(){guide=false;$('guide').hidden=true;apply({...DEFAULTS,output:'normal'});restart();toast('初期値に戻しました')}
const cycle=(list,now)=>list[(list.indexOf(now)+1)%list.length];
$('random').onclick=()=>{if(!busy())random()};$('reset').onclick=()=>{if(!busy())reset()};
addEventListener('keydown',e=>{
 if(!isShortcut(e)||sequence)return;
 const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
 if(n)apply(lookOf(lookIds[n[1]-1]));
 else if(e.code==='KeyV')apply(lookOf(cycle(lookIds,state.look)));
 else if(e.code==='KeyC')setTheme((themeIndex()+1)%THEMES.length);
 else if(e.code==='KeyM')set({output:cycle(Object.keys(OUTPUTS),state.output)});
 else if(recording())return;
 else if(e.code==='KeyS')reseed();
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
 try{const wait=alphaBlob(frame);dirty=true;download(await wait,`Lotus-${state.look}-alpha-${stamp()}.png`);studio.setStatus('背景なしの透過PNGを保存しました。')}catch(e){studio.setStatus(e.message)}
};
$('seq-export').onclick=async()=>{
 if(sequence){sequence.stop=true;return}
 if(!engine||failed||busy()){toast('今は書き出しを開始できません');return}
 // 書き出し中に設定やカメラが変わっても、途中で絵が変わらないように操作を止める
 const job=sequence={done:0,total:totalFrames(state),stop:false},files=[],name=`Lotus-${state.look}-alpha`;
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
 for(const [k,[,items]] of Object.entries(CHOICES))if(Object.hasOwn(items,String(item[k])))out[k]=NUMERIC.includes(k)?Number(item[k]):item[k];
 for(const k of Object.keys(TOGGLES))if(typeof item[k]==='boolean')out[k]=item[k];
 if(Object.hasOwn(LOOKS,String(item.look)))out.look=item.look;
 if(Number.isInteger(item.seed))out.seed=item.seed;
 for(const [k,max] of [['colors',6],['sepal',2]])if(Array.isArray(item[k])&&item[k].length>=1&&item[k].length<=max&&item[k].every(normalizeHex))out[k]=item[k].map(normalizeHex);
 for(const k of ['stamenC','coreC','dustC','leafC','background'])out[k]=(typeof item[k]==='string'&&normalizeHex(item[k]))||out[k];
 if(vec(item.cam))out.cam=item.cam;if(vec(item.target))out.target=item.target;
 return out;
}
function renderFavs(){
 const list=loadFavs();$('fav-count').textContent=`${list.length} / ${FAV_MAX}`;$('favs').replaceChildren();
 list.forEach((raw,i)=>{
  const item=clean(raw),row=document.createElement('div'),load=document.createElement('button'),del=document.createElement('button'),text=document.createElement('span'),sub=document.createElement('small');
  row.className='lo-fav';load.type=del.type='button';text.textContent=LOOKS[item.look][0];sub.textContent=`${FORMS_LABEL[item.form]}・${CHOICES.finish[1][item.finish]}・${CHOICES.layout[1][item.layout]}`;text.append(sub);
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
