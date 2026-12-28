import {createStudio,bindRange,bindPalette,bindColor,isShortcut,normalizeHex,hexToRgb} from '../No.0000_Home/studio/studio.js?v=20261228-1';
import {createShockwaveEngine,cycleFrames,WIDTH,HEIGHT,FPS,MAX_WAVES,MAX_SPARKS} from './shockwave.js?v=20261228-1';
import {STYLES,COLOR_THEMES} from './styles.js?v=20261228-1';

const $=id=>document.getElementById(id);
const FAV_KEY='shockwave_favorites_v1',FAV_MAX=12;
const FORMS={ring:'リング',sphere:'球',dome:'ドーム'};
const VIEWS={0:'正面',45:'斜め',76:'地面'};
const BACKS={color:'単色',image:'画像',grid:'方眼'};
const OUTPUTS={normal:'通常',matte:'白黒マット',map:'ゆがみマップ'};
const NOTES={
 normal:()=>'背景を黒にして録画し、編集ソフトで「スクリーン」や「加算」で重ねるのが基本です。',
 matte:()=>'黒背景の「通常」とこの素材を1本ずつ録画すると、同じ動きの2本がそろい、ルミナンスマットで透過合成できます（通常側は黒でプリマルチプライ）。',
 map:()=>`After Effectsの「ディスプレイスメントマップ」用です。水平＝レッド、垂直＝グリーン、最大置き換え量＝${state.distort}を目安に指定すると、実写の背景を衝撃波でゆがませられます。`
};
const DEFAULTS={style:'plasma',...STYLES.plasma.look,posX:WIDTH/2,posY:HEIGHT/2,background:'#000000',backMode:'color',seed:42};
const f1=v=>v.toFixed(1),f2=v=>v.toFixed(2),pct=v=>Math.round(v*100)+'%',sec=v=>f2(v)+' 秒',or0=(f,z='なし')=>v=>v?f(v):z;
// id: [置き場所, 表示名, 最小, 最大, 刻み, 表示形式]
const RANGES={
 life:['time','広がって消えるまで',.3,8,.05,sec],
 power:['time','勢い（出だしの速さ）',1,6,.1,f1],
 waves:['time','波の数',1,MAX_WAVES,1,v=>v+' 回'],
 delay:['time','波の間隔',.05,1.5,.05,sec],
 gap:['time','次の発生までの間',0,3,.05,sec],
 size:['shape','最大の大きさ',.2,3.5,.05,v=>Math.round(v*540)+' px'],
 tilt:['shape','傾き（奥に倒す）',0,85,1,v=>v+'°'],
 roll:['shape','回転',-180,180,1,v=>v+'°'],
 line:['wave','先端の線',0,3,.05,or0(f2)],
 width:['wave','太さ',.01,.3,.005,v=>Math.round(v*540)+' px'],
 body:['wave','光の帯',0,2,.05,or0(f2)],
 contour:['wave','等高線の模様',0,2,.05,or0(f2)],
 fiber:['wave','繊維（内側へ伸びる筋）',0,2,.05,or0(f2)],
 beads:['wave','先端の粒',0,2,.05,or0(f2)],
 rays:['wave','放射状の筋',0,2,.05,or0(f2)],
 arcs:['wave','稲妻',0,2,.05,or0(f2)],
 rough:['wave','輪郭の乱れ',0,.5,.005,or0(pct,'真円')],
 dust:['smoke','煙の濃さ',0,3,.05,or0(f2)],
 fire:['smoke','炎の強さ',0,3,.05,or0(f2)],
 dustHeight:['smoke','煙・炎の高さ',.05,1,.01,pct],
 sparks:['spark','粒子の数',0,MAX_SPARKS,10,or0(v=>v+' 個')],
 sparkSize:['spark','粒子の大きさ',.2,4,.05,f2],
 sparkTrail:['spark','尾の長さ',0,3,.05,or0(f2)],
 sparkSpeed:['spark','飛ぶ速さ',.1,3,.05,f2],
 sparkSpread:['spark','立体的な広がり',0,3,.05,or0(f2,'平面')],
 gravity:['spark','重力',-1,2,.05,or0(f2)],
 flash:['light','中心の閃光',0,2.5,.05,or0(f2)],
 glow:['light','にじみ（グロー）',0,2.5,.05,or0(f2)],
 white:['light','白飛び',0,2,.05,or0(f2)],
 exposure:['light','全体の明るさ',.2,3,.05,f2],
 distort:['light','背景のゆがみ',0,250,1,or0(v=>v+' px')],
 chroma:['light','ゆがみの色ずれ',0,1,.05,or0(pct)]
};
const state={...structuredClone(DEFAULTS),output:'normal'};
let engine=null,failed=false,ready=false,paused=false,repeat=true,guide=false,origin=false,hasImage=false,frame=0,dirty=true,exporting=false,toastTimer=0;

function toast(text){const e=$('toast');e.textContent=text;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.style.opacity=0},3000)}
function fail(e){
 console.error(e);failed=true;$('error').hidden=false;
 $('error-text').textContent=(e?.message||String(e))+'\nブラウザのハードウェアアクセラレーション（WebGL2）を有効にして、再読み込みしてください。';
}
try{engine=createShockwaveEngine({canvas:$('canvas'),state,onLost(){fail(Error('描画が中断されました。'));studio?.refresh()}})}catch(e){fail(e)}

// ---------- 録画（共通モジュール） ----------
const recording=()=>$('af-console').dataset.state==='recording';
let wasRecording=false;
const studio=createStudio({
 canvas:$('canvas'),
 // 共通モジュールは保存時に名前を文字列化するため、その時点の設定をファイル名に入れられる
 filename:{toString:()=>`Shockwave-${state.style}-${state.output==='normal'?state.backMode==='color'?state.background.slice(1):state.backMode:state.output}-${state.seed}`},
 canRecord:()=>!!engine&&!failed,
 frameLimit:()=>exporting?cycleFrames(state):Infinity,
 // 録画は必ず発生の瞬間から始め、1コマ＝1/30秒で進める。PCが重くても映像の動きはカクつかない
 beforeFrame(){
  if(failed)return;
  if(recording()){
   if(!wasRecording){wasRecording=true;frame=0;if(paused){paused=false;refresh()}}
   else advance(1);
  }
  draw();
 }
});
function advance(n){
 const total=cycleFrames(state);
 frame+=n;if(frame>=total)frame=repeat||exporting?frame%total:total;
 dirty=true;
}
function draw(){engine.render(frame);dirty=false;$('frame').value=Math.floor(frame);$('frame-value').textContent=`${f2(frame/FPS)} / ${f2(cycleFrames(state)/FPS)} 秒`}
function fire(){frame=0;dirty=true;if(paused){paused=false;refresh()}}

// ---------- UI部品 ----------
function choices(root,items,onPick){
 for(const [value,label] of items){const b=document.createElement('button');b.type='button';b.dataset.value=value;b.textContent=label;b.onclick=()=>onPick(value);$(root).append(b)}
}
function mark(root,value){for(const b of $(root).children)b.setAttribute('aria-pressed',String(b.dataset.value===String(value)))}
function toggle(id,label,on){$(id).setAttribute('aria-pressed',String(on));$(id).textContent=`${label}：${on?'ON':'OFF'}`}
function swatch(colors){const s=document.createElement('span');s.className='sw-swatch';s.style.background=`linear-gradient(135deg,${colors.length>1?colors:[colors[0],colors[0]]})`;s.style.borderColor=colors.at(-1);return s}

for(const [id,[place,label,min,max,step]] of Object.entries(RANGES)){
 const box=document.createElement('div');box.className='af-control';
 box.innerHTML=`<label for="${id}">${label}<output id="${id}-value"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${state[id]}">`;
 $(place+'-ranges').append(box);
 bindRange(id,v=>{state[id]=v;if(ready)refresh()},RANGES[id][5]);
}
const changed=()=>{if(ready)refresh()};
const palette=bindPalette('colors',{colors:state.colors,label:'波の配色（先端 → 内側）',onChange:v=>{state.colors=v;changed()}});
const coreColor=bindColor('core',{value:state.core,label:'中心の閃光の色',onChange:v=>{state.core=v;changed()}});
const smokeColor=bindColor('smoke',{value:state.smoke,label:'煙の色',onChange:v=>{state.smoke=v;changed()}});
const background=bindColor('background',{value:state.background,label:'背景色 (Background)',presets:[{label:'黒',value:'#000000'},{label:'グリーン',value:'#00FF00'},{label:'ブルー',value:'#0000FF'},{label:'レッド',value:'#FF0000'}],onChange:v=>{state.background=v;changed()}});

// stateを画面の表示と描画に反映する
function refresh(){
 for(const [id,[,,,,,format]] of Object.entries(RANGES)){$(id).value=state[id];$(id+'-value').textContent=format(state[id])}
 for(const k of ['posX','posY']){$(k+'-range').value=state[k];if(document.activeElement!==$(k))$(k).value=state[k]}
 $('origin').style.left=state.posX/WIDTH*100+'%';$('origin').style.top=state.posY/HEIGHT*100+'%';$('origin').hidden=!origin;$('guide').hidden=!guide;
 $('seed').value=state.seed;$('frame').max=cycleFrames(state);
 mark('styles',state.style);mark('forms',state.form);mark('views',state.tilt);mark('back-mode',state.backMode);mark('outputs',state.output);
 mark('themes',COLOR_THEMES.findIndex(t=>t[1].join()===state.colors.join()));
 $('background').hidden=state.backMode!=='color';$('smoke').hidden=!state.dust;$('delay').parentElement.hidden=state.waves<2;
 $('output-note').textContent=NOTES[state.output]();
 toggle('repeat','くり返し',repeat);toggle('guide-toggle','セーフ枠',guide);toggle('origin-toggle','位置の印',origin);
 $('pause').innerHTML=`${paused?'再生':'一時停止'} <span class="af-key">P</span>`;
 const [r,g,b]=hexToRgb(state.background),keyed=state.output==='normal'&&state.backMode==='color'&&Math.max(r,g,b)>40;
 $('warning').hidden=!keyed;$('warning').textContent='光の半透明部分に背景色が混ざるため、色で抜くと縁に色が残ることがあります。きれいに合成するには、黒背景か白黒マットがおすすめです。';
 dirty=true;
}
// 色を含む変更をまとめて反映する
function apply(change){
 ready=false;Object.assign(state,structuredClone(change));
 palette.set(state.colors);coreColor.set([state.core]);smokeColor.set([state.smoke]);background.set([state.background]);
 ready=true;refresh();
}
const set=change=>{Object.assign(state,change);refresh()};
function setPaused(v){if(!v&&frame>=cycleFrames(state))frame=0;paused=v;refresh()}

// ---------- 操作 ----------
const styleIds=Object.keys(STYLES);
function setStyle(id){
 apply({...STYLES[id].look,style:id});if(!recording())fire();
 if(id==='warp'&&state.backMode==='color')toast('背景を「画像」か「方眼」にすると、ゆがみが見えます');
}
styleIds.forEach((id,i)=>{
 const b=document.createElement('button');b.type='button';b.className='sw-theme';b.dataset.value=id;
 b.append(swatch(STYLES[id].look.colors),STYLES[id].name);if(i<9)b.title='キー '+(i+1);b.onclick=()=>setStyle(id);$('styles').append(b);
});
const setTheme=i=>apply({colors:COLOR_THEMES[i][1],core:COLOR_THEMES[i][2]});
COLOR_THEMES.forEach(([name,colors],i)=>{
 const b=document.createElement('button');b.type='button';b.dataset.value=i;b.title=b.ariaLabel=name;const s=swatch(colors);s.style.display='inline-block';s.style.verticalAlign='middle';b.append(s);b.onclick=()=>setTheme(i);$('themes').append(b);
});
choices('forms',Object.entries(FORMS),v=>set({form:v}));
choices('views',Object.entries(VIEWS),v=>set({tilt:Number(v)}));
choices('outputs',Object.entries(OUTPUTS),setOutput);
choices('back-mode',Object.entries(BACKS),v=>{if(v==='image'){$('back-file').click();if(!hasImage)return}set({backMode:v})});
function setOutput(v){set({output:v});if(v==='map'&&!state.distort)toast('「背景のゆがみ」が0のため、マップは無地になります')}

for(const [k,size] of [['posX',WIDTH],['posY',HEIGHT]]){
 const put=v=>{if(Number.isFinite(v))set({[k]:Math.round(Math.min(size*2,Math.max(-size,v)))})};
 $(k+'-range').addEventListener('input',e=>put(Number(e.target.value)));
 $(k).addEventListener('input',e=>{if(e.target.value!=='')put(Number(e.target.value))});
 $(k).addEventListener('blur',refresh);
 $(k).addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
}
$('center').onclick=()=>set({posX:WIDTH/2,posY:HEIGHT/2});
const point=e=>{const r=$('canvas').getBoundingClientRect();set({posX:Math.round(Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))*WIDTH),posY:Math.round(Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))*HEIGHT)})};
$('canvas').addEventListener('pointerdown',e=>{if(e.button||recording())return;$('canvas').setPointerCapture(e.pointerId);point(e);if(!paused)fire()});
$('canvas').addEventListener('pointermove',e=>{if($('canvas').hasPointerCapture(e.pointerId)&&!recording())point(e)});

$('frame').addEventListener('input',e=>{if(recording())return;paused=true;frame=Number(e.target.value);refresh()});
$('fire-now').onclick=()=>{if(!recording())fire()};
$('pause').onclick=()=>{if(!recording())setPaused(!paused)};
$('repeat').onclick=()=>{repeat=!repeat;if(repeat&&frame>=cycleFrames(state))frame=0;refresh()};
$('guide-toggle').onclick=()=>{guide=!guide;refresh()};
$('origin-toggle').onclick=()=>{origin=!origin;refresh()};
$('shot-export').onclick=()=>{if(studio.active()||$('af-record').disabled){toast('今は書き出しを開始できません');return}exporting=true;$('af-record').click();if(!studio.active())exporting=false};

async function loadImage(file){
 if(!file||!engine)return;
 if(!file.type.startsWith('image/')){toast('画像ファイルを選んでください');return}
 if(studio.active()){toast('録画を停止してから読み込んでください');return}
 try{
  const bmp=await createImageBitmap(file),k=Math.min(1,3840/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close();
  engine.setBackground(c);hasImage=true;set({backMode:'image'});
 }catch{toast('この画像は読み込めませんでした')}
}
$('back-file').onchange=e=>{void loadImage(e.target.files[0]);e.target.value=''};
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();void loadImage(e.dataTransfer?.files[0])});

const newSeed=()=>Math.floor(100000+Math.random()*900000);
function applySeed(){const v=parseInt($('seed').value.replace(/\D/g,''),10);if(!Number.isFinite(v)){toast('シードは数字で入力してください');return}set({seed:v})}
function random(){
 const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(styleIds),look=structuredClone(STYLES[id].look),t=pick(COLOR_THEMES);
 // タイプの持ち味が残るよう、使っている成分だけを増減する
 for(const k of ['line','width','body','contour','rays','fiber','beads','arcs','fire','dust','rough','glow','life','power','sparks','sparkSize','sparkTrail','sparkSpeed']){
  const [,,min,max,step]=RANGES[k];if(look[k])look[k]=+Math.min(max,Math.max(min,Math.round(look[k]*(.6+Math.random()*.9)/step)*step)).toFixed(3);
 }
 if(!look.waves||Math.random()<.25)look.waves=pick([1,2,3]);
 if(id!=='dust'&&Math.random()<.75){look.colors=t[1];look.core=t[2]}
 apply({...look,style:id,seed:newSeed()});if(!recording())fire();
 toast(`${STYLES[id].name}をもとに作りました（位置・背景はそのまま）`);
}
function reset(){repeat=true;guide=origin=false;apply({...DEFAULTS,output:'normal'});if(!recording())fire();toast('初期値に戻しました')}
const cycle=(list,now)=>list[(list.indexOf(now)+1)%list.length];
const nextTheme=()=>setTheme((COLOR_THEMES.findIndex(t=>t[1].join()===state.colors.join())+1)%COLOR_THEMES.length);
$('random').onclick=random;$('reset').onclick=reset;$('apply-seed').onclick=applySeed;$('reseed').onclick=()=>set({seed:newSeed()});
$('seed').addEventListener('keydown',e=>{if(e.key==='Enter')applySeed()});
addEventListener('keydown',e=>{
 if(!isShortcut(e))return;
 const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
 if(n)setStyle(styleIds[n[1]-1]);
 else if(e.code==='KeyV')setStyle(cycle(styleIds,state.style));
 else if(e.code==='KeyC')nextTheme();
 else if(e.code==='KeyM')setOutput(cycle(Object.keys(OUTPUTS),state.output));
 else if(e.code==='KeyN')random();
 else if(recording())return;
 else if(e.code==='KeyR')reset();
 else if(e.code==='KeyT')fire();
 else if(e.code==='KeyP')setPaused(!paused);
});
$('alpha-png').onclick=()=>{
 if(!engine||failed)return;
 if(studio.active()){toast('録画を停止してから保存してください');return}
 const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;c.getContext('2d').putImageData(engine.transparentImage(frame),0,0);
 c.toBlob(blob=>{
  if(!blob){studio.setStatus('PNGを生成できませんでした。');return}
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`Shockwave-${state.style}-alpha-${state.seed}-${Date.now()}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  studio.setStatus('背景なしの透過PNGを保存しました。');
 },'image/png');
};

// ---------- お気に入り（ブラウザ内に保存） ----------
function loadFavs(){try{const v=JSON.parse(localStorage.getItem(FAV_KEY));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}}
function saveFavs(list){try{localStorage.setItem(FAV_KEY,JSON.stringify(list));return true}catch{toast('このブラウザには保存できませんでした');return false}}
// 保存データが古い・壊れている場合も、使える値だけを取り出す
function clean(item){
 const out=structuredClone(DEFAULTS);
 for(const [k,v] of Object.entries(DEFAULTS))if(!Array.isArray(v)&&typeof item[k]===typeof v)out[k]=item[k];
 for(const [k,[,,min,max]] of Object.entries(RANGES))out[k]=Number.isFinite(out[k])?Math.min(max,Math.max(min,out[k])):DEFAULTS[k];
 for(const k of ['waves','sparks'])out[k]=Math.round(out[k]);
 for(const [k,size] of [['posX',WIDTH],['posY',HEIGHT]])out[k]=Number.isFinite(out[k])?Math.min(size*2,Math.max(-size,out[k])):DEFAULTS[k];
 if(!Number.isFinite(out.seed))out.seed=DEFAULTS.seed;
 for(const k of ['core','smoke','background'])out[k]=normalizeHex(out[k])||DEFAULTS[k];
 const c=item.colors;if(Array.isArray(c)&&c.length>=1&&c.length<=6&&c.every(normalizeHex))out.colors=c.map(normalizeHex);
 if(!Object.hasOwn(STYLES,out.style))out.style=DEFAULTS.style;
 if(!Object.hasOwn(FORMS,out.form))out.form='ring';
 if(!Object.hasOwn(BACKS,out.backMode)||(out.backMode==='image'&&!hasImage))out.backMode='color';
 return out;
}
function renderFavs(){
 const list=loadFavs();$('fav-count').textContent=`${list.length} / ${FAV_MAX}`;$('favs').replaceChildren();
 list.forEach((raw,i)=>{
  const item=clean(raw),row=document.createElement('div'),load=document.createElement('button'),del=document.createElement('button'),text=document.createElement('span'),sub=document.createElement('small');
  row.className='sw-fav';load.type=del.type='button';text.textContent=STYLES[item.style].name;sub.textContent=`${item.posX}, ${item.posY}・シード ${item.seed}`;text.append(sub);
  load.append(swatch(item.colors),text);load.onclick=()=>{apply(clean(raw));if(!recording())fire();toast('お気に入りを復元しました')};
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
 if(!failed&&engine){
  try{
   if(!recording()){
    if(wasRecording){wasRecording=false;exporting=false}
    if(!paused&&(repeat||frame<cycleFrames(state)))advance(dt*FPS);
    if(dirty)draw();
   }
  }catch(e){fail(e);studio.refresh()}
 }
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
