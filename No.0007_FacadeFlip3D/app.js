import {createStudio,bindRange,bindPalette,bindColor,isShortcut,normalizeHex} from '../No.0000_Home/studio/studio.js?v=20261228-3';
import {markup} from './ui.js?v=20261228-5';
import {analyze,inkRatio} from './building.js?v=20261228-5';
import {sampleBuilding,footage,testCard} from './samples.js?v=20261228-5';
import {TRANSITIONS,EASES,ORDERS,DIVS,buildScene} from './transitions.js?v=20261228-5';
import {FRAGS,MODES,POINT_MAX} from './demolish.js?v=20261228-5';
import {createEngine} from './engine.js?v=20261228-5';
import {bake,makeScript} from './aescript.js?v=20261228-5';
import {makeZip} from './zip.js?v=20261228-5';

const AE=document.body.dataset.mode==='ae',FPS=30,FAV_KEY='facadeflip_favorites_v1',FAV_MAX=12;
document.body.innerHTML=markup(AE);
const $=id=>document.getElementById(id);
const f1=v=>v.toFixed(1),f2=v=>v.toFixed(2),pct=v=>Math.round(v*100)+'%',sec=v=>f1(v)+' 秒',or0=(f,z='なし')=>v=>v?f(v):z;
const THEMES=[['白い光',['#FFFFFF']],['電球',['#FFE2A8','#FF9A3C']],['シアン',['#8FF6FF','#1F8BFF']],['ネオン',['#FF4FD8','#7A5CFF','#31E1FF']],['炎',['#FFF0B0','#FF7A1A','#FF2A2A']],['森',['#D8FF7A','#2ED68A']],['金',['#FFF3C9','#E8B64A']],['虹',['#FF4D4D','#FFD24D','#4DFF88','#4DC3FF','#B04DFF']]];
// ボタン群: 置き場所 → [設定名, 選択肢]
const CHOICES={
 divs:['div',DIVS],orders:['order',ORDERS],axes:['axis',{auto:'おすすめ',y:'横に回す',x:'縦に回す'}],revs:['rev',{0:'標準の向き',1:'逆向き'}],
 eases:['ease',Object.fromEntries(Object.entries(EASES).map(([k,v])=>[k,v[0]]))],windows:['windows',{show:'映像を出す',black:'黒く抜く'}],blurs:['blur',{1:'なし',4:'標準',8:'なめらか'}],
 modes:['mode',MODES],frags:['frag',FRAGS],collides:['hit',{on:'ぶつかる',off:'すり抜ける'}],
 fits:['fit',{canvas:'画面全体',wall:'壁の範囲'}],bstarts:['bStart',{cut:'切り替えの始まり',zero:'最初から'}],
 ...(AE?{outputs:['output',{normal:'完成イメージ',shade:'影',light:'光',matteB:'Bのマット',matteA:'Aのマット'}]}:{})
};
const NUMERIC=new Set(['rev','blur']);
const NOTES={
 normal:'今の設定での見え方の確認用です。録画すると、プレビュー用の映像が入ったMP4になります。',
 shade:'白い模型の影です。AeでAやBの上に「乗算」で重ねます。ZIPにも入っています。',
 light:'縁とLineの光だけです。Aeで「加算」か「スクリーン」で重ねます。ZIPにも入っています。',
 matteB:'Bが見える範囲が白になります。Bのルミナンスマットに使います。切り抜くだけなので、映像自体は回転しません。',
 matteA:'Aが見える範囲が白になります。Aのルミナンスマットに使います。切り抜くだけなので、映像自体は回転しません。'
};
// id: [置き場所, 表示名, 最小, 最大, 刻み, 表示形式]
const RANGES={
 aIn:['clip','Aの使い始め',0,60,.1,sec],bIn:['clip','Bの使い始め',0,60,.1,sec],
 pre:['time','切り替え前の時間（A）',0,10,.1,or0(sec)],dur:['time','切り替えの長さ',.5,15,.1,sec],post:['time','切り替え後の時間（B）',0,10,.1,or0(sec)],
 stagger:['move','順番のずれ',0,1,.01,or0(pct,'一斉に')],turns:['move','余分に回す回数',0,4,1,or0(v=>'＋'+v+' 回転')],density:['move','分割の細かさ',.4,2.5,.05,pct],
 depth:['space','奥行きの量',.1,2,.05,pct],thick:['space','板の厚み',0,.2,.005,or0(pct)],persp:['space','視点の距離（近いほど迫力）',.35,3,.05,v=>'横幅の '+f2(v)+' 倍'],eyeX:['space','視点の左右',0,1,.01,v=>v===.5?'中央':v<.5?'左 '+pct(1-v*2):'右 '+pct(v*2-1)],eyeY:['space','視点の高さ',0,1.3,.01,v=>v>1?'画面の下':'上から '+pct(v)],
 crack:['break','亀裂が広がる時間',0,.6,.01,v=>v?'長さの '+pct(v):'すぐ割れる'],dark:['break','亀裂の黒い線',0,1,.05,or0(pct)],gap:['break','点ごとの衝撃のずれ',0,1,.01,or0(pct,'同時')],power:['break','衝撃の強さ',0,2.5,.05,or0(pct)],gravity:['break','重力',-1.5,2.5,.05,v=>v<0?'上へ '+pct(-v):v?'下へ '+pct(v):'無重力'],wind:['break','横風',-1.5,1.5,.05,v=>v<0?'左へ '+pct(-v):v?'右へ '+pct(v):'なし'],air:['break','空気の抵抗',0,1,.01,or0(pct)],drift:['break','漂うゆらぎ',0,1,.01,or0(pct)],spin:['break','破片の回転',0,3,.05,or0(pct)],bounce:['break','はね返り',0,.9,.01,or0(pct)],floor:['break','床の高さ（下端から）',0,.6,.01,or0(pct,'床なし')],slow:['break','途中のスロー',0,1,.01,or0(pct)],
 light:['shade','陰影の強さ',0,1,.01,or0(pct)],shadow:['shade','落ちる影',0,1,.01,or0(pct)],fog:['shade','奥の暗さ',0,1.5,.05,or0(pct)],spec:['shade','回るときの反射',0,1.5,.05,or0(pct)],
 edge:['glow','縁の光',0,1.5,.05,or0(pct)],edgeW:['glow','縁の太さ',1,20,.5,v=>v+' px'],lineLight:['glow','Lineの光',0,1.5,.05,or0(pct)],glow:['glow','にじみ（グロー）',0,2,.05,or0(f2)]
};
const BASE={dur:3,stagger:.6,order:'ltr',mode:'break',frag:'rock',hit:'on',crack:.15,dark:.8,gap:.35,power:.8,gravity:1,wind:0,air:.1,drift:0,spin:1,bounce:.4,floor:0,slow:0}; // トランジションごとの「おすすめ」がない項目の値
const DEFAULTS={aIn:0,bIn:0,pre:.7,post:.7,...BASE,turns:0,density:1,depth:.6,thick:.035,persp:.8,eyeX:.5,eyeY:.75,light:.85,shadow:.7,fog:.45,spec:.5,edge:.7,edgeW:4,lineLight:.6,glow:.8,div:'auto',axis:'auto',rev:0,ease:'normal',windows:'show',blur:4,fit:'canvas',bStart:'cut',side:'#3A3F4A',colors:['#8FF6FF','#1F8BFF'],seed:42,points:[]};
if(AE)DEFAULTS.density=.7; // Aeのレイヤー数を抑える
const ids=Object.keys(TRANSITIONS),state={id:'flip',...structuredClone(DEFAULTS),...TRANSITIONS.flip.look,output:'normal'};
let engine=null,failed=false,ready=false,paused=false,tour=false,frame=0,dirty=true,toastTimer=0,scene=null,sceneKey='',b=null,busy=true,fileNote='',thumbs=[];
let placing=false; // 衝撃点を置いている間だけ真
let pics=null,isSample=true,exporter=null,layerTimer=0;

function toast(text){const e=$('toast');e.textContent=text;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.style.opacity=0},4000)}
function fail(e){console.error(e);failed=true;$('error').hidden=false;$('error-text').textContent=(e?.message||String(e))+'\nブラウザのハードウェアアクセラレーション（WebGL2）を有効にして、再読み込みしてください。'}
try{engine=createEngine({canvas:$('canvas'),onLost(){fail(Error('描画が中断されました。'));studio?.refresh()}})}catch(e){fail(e)}

// ---------- 時間 ----------
const time=()=>{const at=f=>Math.min(1,Math.max(0,(f/FPS-state.pre)/state.dur)),first=Math.round(state.pre*FPS),end=Math.round((state.pre+state.dur)*FPS),total=Math.max(2,Math.round((state.pre+state.dur+state.post)*FPS));return {fps:FPS,at,first,last:Math.min(total-1,end),total}};
const clipTime=(id,f)=>id==='A'?state.aIn+f/FPS:state.bIn+Math.max(0,f/FPS-(state.bStart==='cut'?state.pre:0));

// ---------- 切り替える映像 ----------
const clips={A:{},B:{}};
const area=()=>state.fit==='wall'?{x:b.wall.x0,y:b.wall.y0,w:b.wall.x1-b.wall.x0,h:b.wall.y1-b.wall.y0}:{x:0,y:0,w:b.W,h:b.H};
function upload(id){
 const c=clips[id];if(!b||!engine)return;
 if(c.video){if(c.video.readyState<2)return;engine.setClip(id,c.video,c.video.videoWidth,c.video.videoHeight,area());c.shown=c.video.currentTime}
 else{const p=c.image||(c.sample=c.sample||(AE?testCard:footage)(id,b));engine.setClip(id,p,p.width,p.height,c.image?area():{x:0,y:0,w:b.W,h:b.H})}
 dirty=true;
}
function clipThumb(id){
 const c=clips[id],p=c.video||c.image||c.sample,g=c.canvas?.getContext('2d');if(!g||!p)return;
 const w=p.videoWidth||p.width,h=p.videoHeight||p.height;c.canvas.width=240;c.canvas.height=Math.max(30,Math.round(240*h/w));try{g.drawImage(p,0,0,c.canvas.width,c.canvas.height)}catch{}
 c.label.textContent=c.name||(AE?'テストカード':'見本の映像');
}
function dropClip(id){const c=clips[id];if(c.video){c.video.pause();c.video.removeAttribute('src');c.video.load();URL.revokeObjectURL(c.url)}c.image?.close?.();delete c.video;delete c.image;delete c.sample;c.name=''}
async function loadClip(id,file){
 if(!file||locked())return;
 if(file.type.startsWith('image/')){
  try{const p=await createImageBitmap(file);dropClip(id);Object.assign(clips[id],{image:p,name:file.name})}catch{toast('この画像は読み込めませんでした');return}
 }else{
  const v=document.createElement('video'),url=URL.createObjectURL(file);v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
  const ok=await new Promise(r=>{v.onloadeddata=()=>r(v.videoWidth>0);v.onerror=()=>r(false);setTimeout(()=>r(false),15000);v.load()});
  if(!ok){URL.revokeObjectURL(url);toast('この動画は再生できない形式です。H.264のMP4に変換してください');return}
  if(locked()){URL.revokeObjectURL(url);return}
  dropClip(id);Object.assign(clips[id],{video:v,url,name:file.name});
 }
 upload(id);clipThumb(id);queueThumbs();restart();refresh();
}
const seek=(v,t,patience)=>new Promise((res,rej)=>{
 t=Math.min(Math.max(0,v.duration-.02)||0,t+.002);if(!v.seeking&&Math.abs(v.currentTime-t)<.001&&v.readyState>=2){res();return}
 // 頭出しが終わっても、新しいコマが届くのは少し後のことがある。同じコマのままなら短い待ちで進む
 let over=false,sought=false,shown=!v.requestVideoFrameCallback,call=0,wait=0;
 const timer=setTimeout(()=>done(Error('動画の読み込みが止まりました。')),10000),done=e=>{if(over)return;over=true;clearTimeout(timer);clearTimeout(wait);if(call)v.cancelVideoFrameCallback(call);v.onseeked=v.onerror=null;e?rej(e):res()},both=()=>{if(sought&&shown)done()};
 // 再生中だった古いコマや、1つ前のコマの遅れた知らせは数えない
 const watch=()=>{call=v.requestVideoFrameCallback((_,m)=>{call=0;if(m.mediaTime>t+.001||t-m.mediaTime>.15||m.mediaTime===v.lastMedia)watch();else{v.lastMedia=m.mediaTime;shown=true;both()}})};if(!shown)watch();
 v.onseeked=()=>{sought=true;both();if(!over)wait=setTimeout(()=>done(),patience)};v.onerror=()=>done(Error('動画を読み込めませんでした。'));v.currentTime=t;
});
// 書き出し用。そのコマに写る映像だけを、正確な時刻に合わせてから描く
async function prepare(i){
 frame=i;
 // 再生していた動画は、最初の頭出しで古いコマが残ることがあるため、1度別の時刻へ動かしてから合わせる
 if(!i)clips.A.fresh=clips.B.fresh=true;
 const T=time().at(i);
 await Promise.all(['A','B'].map(async id=>{const c=clips[id];if(!c.video||(id==='A'?T>=1:T<=0))return;c.video.pause();const t=clipTime(id,i);if(c.fresh){c.fresh=false;await seek(c.video,t+.15,300)}await seek(c.video,t,80);upload(id)}));
}
// プレビュー用。再生しながら、ずれたときだけ合わせる
function follow(){
 for(const id of ['A','B']){
  const c=clips[id],v=c.video;if(!v)continue;const t=clipTime(id,frame),run=!paused&&(id==='A'||state.bStart==='zero'||frame/FPS>=state.pre)&&t<v.duration-.05;
  if(!v.seeking&&Math.abs(v.currentTime-Math.min(t,Math.max(0,v.duration-.02)))>(run?.18:.02))v.currentTime=Math.min(t,Math.max(0,v.duration-.02));
  if(run&&v.paused)v.play().catch(()=>{});else if(!run&&!v.paused)v.pause();
  if(v.currentTime!==c.shown&&!v.seeking)upload(id);
 }
}

// ---------- 録画（共通モジュール） ----------
const recording=()=>['recording','saving'].includes($('af-console').dataset.state);
let saved=null,wasRecording=false;
const studio=createStudio({
 canvas:$('canvas'),size:()=>b?{width:b.W,height:b.H}:{width:1920,height:1080},quality:2.5,
 filename:{toString:()=>`FacadeFlip-${state.id}-${state.output}-${b.W}x${b.H}`},
 canRecord:()=>!!engine&&!failed&&!busy&&!!b,
 frameLimit:()=>time().total,prepareFrame:prepare,
 beforeFrame(){if(!failed)draw()},
 onSave(blob,name,info){if(saved){const s=saved;saved=null;info.complete?s.res(blob):s.rej(Error('書き出しが途中で止まりました。'))}else info.download(blob,name)}
});
function getScene(){
 const {aIn,bIn,output,colors,side,dark,edge,edgeW,lineLight,glow,light,shadow,fog,spec,...s}=state,key=JSON.stringify(s);
 if(key!==sceneKey||!scene){scene=buildScene(state.id,b,state);sceneKey=key}
 return scene;
}
function draw(){
 const t=time(),n=recording()?Number(state.blur):1,times=n>1?Array.from({length:n},(_,i)=>t.at(frame+((i+.5)/n-.5)*.5)):[t.at(frame)];
 engine.render(getScene(),state,times,state.output);dirty=false;$('frame').value=Math.floor(frame);$('frame-value').textContent=`${f2(frame/FPS)} / ${f2(t.total/FPS)} 秒`;
}
function restart(){frame=0;dirty=true;if(paused){paused=false;refresh()}}

// ---------- 建物の画像 ----------
const SLOTS={black:['Black','窓などを塗った画像'],line:['Line','窓の細かい線'],nothing:['Nothing','外枠だけ']};
// H.264で扱える大きさ（横4096・縦2304・約830万画素まで、偶数）に収める
const outputSize=p=>{const k=Math.min(1,4096/p.width,2304/p.height,Math.sqrt(3840*2160/(p.width*p.height)));return [p.width,p.height].map(v=>Math.max(64,Math.round(v*k/2)*2))};
function setBusy(v){busy=v;$('busy').hidden=!v;studio.refresh()}
function rebuild(){
 setBusy(true);
 setTimeout(()=>{
  try{
   const main=pics.nothing||pics.black||pics.line,[W,H]=outputSize(main);b=analyze(pics,W,H);scene=null;engine?.setBuilding(b);
   for(const id of ['A','B']){delete clips[id].sample;upload(id);clipThumb(id)}
   $('af-preview').style.setProperty('--ratio',W/H);document.querySelector('.af-output').textContent=`OUTPUT: ${W}×${H}px / ${FPS} FPS`;document.querySelector('.af-spec span').textContent=`${W} × ${H}`;
   const n=b.panes.reduce((s,p)=>s+(p.length?p.length+1:0),0);
   $('found').textContent=`読み取り結果：窓 ${b.windows.length}・区画 ${b.bays.length}・窓枠 ${n}`+(b.windows.length?'':'（窓が見つからないため、壁を均等に分けます）');
   for(const [k,s] of Object.entries(slotUI)){const p=pics[k],g=s.canvas.getContext('2d');s.canvas.width=180;s.canvas.height=Math.round(180*H/W);if(p)g.drawImage(p,0,0,s.canvas.width,s.canvas.height);s.label.textContent=p?(p.name||'見本'):'未読み込み'}
   $('sample').hidden=isSample;frame=0;queueThumbs();
  }catch(e){fail(e)}
  setBusy(false);studio.resize();refresh();
 },30);
}
async function readImage(file){
 const bmp=await createImageBitmap(file),k=Math.min(1,8192/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close();c.name=file.name;return c;
}
async function loadPictures(files,slot){
 if(locked())return;
 files=[...files].filter(f=>f.type.startsWith('image/'));if(!files.length){toast('画像ファイルを選んでください');return}
 const next=isSample?{}:{...pics},left=[];
 try{
  for(const f of files){
   const p=await readImage(f),n=f.name.toLowerCase(),k=files.length===1&&slot?slot:Object.keys(SLOTS).find(s=>n.includes(s));
   if(k)next[k]=p;else if(!n.includes('compare'))left.push(p);
  }
 }catch{toast('読み込めない画像がありました');return}
 // 名前で分からないものは、黒い部分の少ない順に Nothing・Line・Black とみなす
  if(left.length){
  const free=['nothing','line','black'].filter(k=>!files.some(f=>f.name.toLowerCase().includes(k)));
  if(left.length>free.length||(left.length<free.length&&files.length<3)){toast('どの画像か分かりませんでした。下の枠を押して1枚ずつ選んでください');return}
  left.sort((p,q)=>inkRatio(p)-inkRatio(q)).forEach((p,i)=>{next[free[i]]=p});
 }
 if(locked()||!Object.keys(next).length)return;
 const sizes=Object.values(next).map(p=>p.width/p.height);if(Math.max(...sizes)/Math.min(...sizes)>1.01)toast('縦横比の違う画像があります。同じ大きさで書き出した3枚を使ってください');
 pics=next;isSample=false;rebuild();
}
function useSample(){pics=sampleBuilding();isSample=true;rebuild()}
const locked=()=>{if(studio.active()||exporter){toast('書き出しが終わってから操作してください');return true}return false};
const slotUI={};let slotPick='',clipPick='A';
for(const [k,[name,title]] of Object.entries(SLOTS)){
 const e=document.createElement('button'),c=document.createElement('canvas'),l=document.createElement('small');e.type='button';e.title=title;e.append(c,name,l);e.onclick=()=>{slotPick=k;$('files').multiple=false;$('files').click()};$('slots').append(e);slotUI[k]={canvas:c,label:l};
}
for(const id of ['A','B']){
 const e=document.createElement('button'),c=document.createElement('canvas'),l=document.createElement('small');e.type='button';e.append(c,id==='A'?'A：切り替え前':'B：切り替え後',l);e.onclick=()=>{clipPick=id;$('clip-file').click()};
 e.addEventListener('drop',ev=>{ev.preventDefault();ev.stopPropagation();void loadClip(id,ev.dataTransfer?.files[0])});$('clips').append(e);Object.assign(clips[id],{canvas:c,label:l});
}
$('pick-all').onclick=()=>{slotPick='';$('files').multiple=true;$('files').click()};
$('files').onchange=async e=>{const f=[...e.target.files];e.target.value='';if(f.length)await loadPictures(f,slotPick)};
$('clip-file').onchange=e=>{const f=e.target.files[0];e.target.value='';void loadClip(clipPick,f)};
$('sample').onclick=()=>{if(!locked())useSample()};
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{
 e.preventDefault();const f=[...(e.dataTransfer?.files||[])],v=f.filter(x=>x.type.startsWith('video/')),p=f.filter(x=>x.type.startsWith('image/'));
 if(p.length)void loadPictures(p,'');if(v.length)void (async()=>{await loadClip(clips.A.video&&v.length===1?'B':'A',v[0]);if(v[1])await loadClip('B',v[1])})();
});

// ---------- UI部品 ----------
function choices(root,items,onPick){for(const [value,label] of Object.entries(items)){const e=document.createElement('button');e.type='button';e.dataset.value=value;e.textContent=label;e.onclick=()=>onPick(value);$(root).append(e)}}
function mark(root,value){for(const e of $(root).children)e.setAttribute('aria-pressed',String(e.dataset.value===String(value)))}
const changed=()=>{if(ready)refresh()};
for(const [id,[place,label,min,max,step,format]] of Object.entries(RANGES)){
 const div=document.createElement('div');div.className='af-control';div.innerHTML=`<label for="${id}">${label}<output id="${id}-value"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${state[id]}">`;$(place+'-ranges').append(div);
 bindRange(id,v=>{if(ready&&studio.active()){$(id).value=state[id];return}state[id]=v;changed()},format);
}
for(const [root,[key,items]] of Object.entries(CHOICES))choices(root,items,v=>{if(!locked())set({[key]:NUMERIC.has(key)?Number(v):v})});
const palette=bindPalette('colors',{colors:state.colors,label:'光の色（動く順に変わる）',onChange:v=>{state.colors=v;changed()}});
const side=bindColor('side',{value:state.side,label:'側面の色',presets:[{label:'石',value:'#3A3F4A'},{label:'白',value:'#D8DADF'},{label:'黒',value:'#000000'}],onChange:v=>{state.side=v;changed()}});
THEMES.forEach(([name,c],i)=>{const e=document.createElement('button'),s=document.createElement('span');e.type='button';e.dataset.value=i;e.title=e.ariaLabel=name;s.className='ff-swatch';s.style.background=c.length>1?`linear-gradient(135deg,${c})`:c[0];e.append(s);e.onclick=()=>apply({colors:c});$('themes').append(e)});
const themeOf=()=>THEMES.findIndex(t=>t[1].join()===state.colors.join());
const kindUI={};
for(const group of new Set(ids.map(i=>TRANSITIONS[i].group))){
 const box=document.createElement('div'),grid=document.createElement('div');box.className='af-control';box.innerHTML=`<div class="af-row">${group}</div>`;grid.className='ff-kinds';box.append(grid);$('kinds').append(box);
 for(const id of ids.filter(i=>TRANSITIONS[i].group===group)){const e=document.createElement('button'),c=document.createElement('canvas');c.width=240;c.height=70;e.type='button';e.title=TRANSITIONS[id].note;e.append(c,TRANSITIONS[id].name);e.onclick=()=>{if(!locked()){tour=false;choose(id)}};grid.append(e);kindUI[id]={button:e,canvas:c}}
}
// 一覧の絵は、読み込んだ建物で実際に描く
function queueThumbs(){thumbs=ids.slice()}
function drawThumb(){
 const id=thumbs.shift(),s={...state,...DEFAULTS,...TRANSITIONS[id].look,colors:state.colors,side:state.side,fit:state.fit,id,output:'normal'},c=kindUI[id].canvas,{x0,y0,x1,y1}=b.wall,w=x1-x0,h=y1-y0;
 engine.render(buildScene(id,b,s),s,[id==='wireframe'?.36:.46]);c.width=240;c.height=Math.max(40,Math.min(150,Math.round(240*h/w)));c.getContext('2d').drawImage($('canvas'),x0,y0,w,h,0,0,c.width,c.height);dirty=true;
}

function refresh(){
 const t=TRANSITIONS[state.id],len=c=>c.video?Math.max(0,c.video.duration-.1):0;
 $('aIn').max=Math.max(.1,len(clips.A)).toFixed(1);$('bIn').max=Math.max(.1,len(clips.B)).toFixed(1);$('aIn').parentElement.hidden=!clips.A.video;$('bIn').parentElement.hidden=!clips.B.video;
 if(!clips.A.video)state.aIn=0;if(!clips.B.video)state.bIn=0;$('bstarts').parentElement.hidden=!AE&&!clips.B.video;
 for(const [id,r] of Object.entries(RANGES)){$(id).value=state[id];$(id+'-value').textContent=r[5](state[id])}
 for(const [root,[key]] of Object.entries(CHOICES))mark(root,state[key]);
 mark('themes',themeOf());for(const id of ids)kindUI[id].button.setAttribute('aria-pressed',String(id===state.id));
 if(document.activeElement!==$('seed'))$('seed').value=state.seed;$('now').textContent=t.name;$('note').textContent=t.note;$('tour').setAttribute('aria-pressed',String(tour));
 for(const e of $('divs').children)e.disabled=!t.div&&e.dataset.value!=='auto';$('div-note').textContent=t.div?'':'このトランジションは専用の分け方を使います。';
 $('break-section').hidden=!t.points;$('physics').hidden=!t.physics;drawHits();
 if(AE)$('output-note').textContent=NOTES[state.output];
 const total=time().total;$('frame').max=total-1;if(frame>=total)frame=0;
 $('pause').innerHTML=`${paused?'再生':'一時停止'} <span class="af-key">P</span>`;dirty=true;
 if(AE&&b&&ready){clearTimeout(layerTimer);layerTimer=setTimeout(()=>{if(studio.active())return;const n=bake(getScene(),state,b,time()).length;$('layers').textContent=`この設定では、Aeの3Dレイヤーが ${n} 枚できます。`+(n>400?'枚数が多く、作成と再生が重くなります。「分割の細かさ」を下げるか「板の厚み」を0にすると減ります。':'')},250)}
}
// 色を含む変更をまとめて反映する
function apply(change){ready=false;Object.assign(state,structuredClone(change));palette.set(state.colors);side.set([state.side]);ready=true;refresh()}
const set=change=>{Object.assign(state,change);refresh()};
// タイプを変えると、順番・ずれ・長さはおすすめに戻る。光や視点などの設定は引き継ぐ
function choose(id){if(!TRANSITIONS[id].points)placing=false;set({id,div:'auto',axis:'auto',...BASE,...TRANSITIONS[id].look});restart()}
const next=(id,n=1)=>ids[(ids.indexOf(id)+n+ids.length)%ids.length];

// ---------- 衝撃点（画面の上に重ねるだけで、録画には映らない） ----------
let grabbed=-1;
const spot=e=>{const r=$('canvas').getBoundingClientRect(),v=(a,b)=>+Math.min(1,Math.max(0,a/b)).toFixed(4);return {x:v(e.clientX-r.left,r.width),y:v(e.clientY-r.top,r.height)}};
function drawHits(){
 const root=$('hits'),n=state.points.length;root.hidden=!placing;$('hit-count').textContent=n?`${n} か所`:'おまかせ';$('hit-edit').setAttribute('aria-pressed',String(placing));$('hit-clear').disabled=!n;
 if(grabbed>=0)return;root.replaceChildren();
 state.points.forEach((p,i)=>{
  const e=document.createElement('button');let to=null;e.type='button';e.textContent=i+1;e.setAttribute('aria-label',`衝撃点 ${i+1}`);e.style.left=p.x*100+'%';e.style.top=p.y*100+'%';
  e.onpointerdown=v=>{v.stopPropagation();if(v.button||locked())return;v.preventDefault();e.setPointerCapture(v.pointerId);grabbed=i};
  e.onpointermove=v=>{if(grabbed!==i)return;to=spot(v);e.style.left=to.x*100+'%';e.style.top=to.y*100+'%'};
  e.onpointerup=e.onpointercancel=()=>{if(grabbed!==i)return;grabbed=-1;if(to)set({points:state.points.map((q,k)=>k===i?to:q)})};
  e.ondblclick=v=>{v.stopPropagation();if(!locked())set({points:state.points.filter((_,k)=>k!==i)})};root.append(e);
 });
}
$('hits').onpointerdown=e=>{if(e.button||locked())return;if(state.points.length>=POINT_MAX){toast(`衝撃点は${POINT_MAX}か所までです`);return}set({points:[...state.points,spot(e)]})};
const togglePlacing=()=>{if(!TRANSITIONS[state.id].points){toast('衝撃点は「破壊」のタイプで使えます');return}placing=!placing;refresh()};
$('hit-edit').onclick=()=>{if(!locked())togglePlacing()};$('hit-clear').onclick=()=>{if(!locked())set({points:[]})};

// ---------- 操作 ----------
const pickOne=a=>a[Math.floor(Math.random()*a.length)];
function random(){
 const id=pickOne(ids),t=TRANSITIONS[id];tour=false;
 apply({id,axis:'auto',div:'auto',...BASE,...t.look,order:t.look.stagger?pickOne(Object.keys(ORDERS)):t.look.order,rev:Math.random()<.5?1:0,turns:Math.random()<.25?1:0,ease:pickOne(['normal','soft','sharp','over']),density:+(.7+Math.random()*.7).toFixed(2),colors:pickOne(THEMES)[1],seed:Math.floor(Math.random()*1e6)});restart();toast(`「${t.name}」をもとに作りました`);
}
function reset(){apply({...DEFAULTS,...TRANSITIONS[state.id].look,output:'normal'});restart();toast('設定を初期値に戻しました（画像・映像・タイプはそのまま）')}
// シードを変えると、割れ方・ばらつき方だけが変わる
const newSeed=()=>{set({seed:Math.floor(Math.random()*1e6)});restart()};
$('reseed').onclick=()=>{if(!locked())newSeed()};
$('seed').addEventListener('change',e=>{const v=parseInt(e.target.value.normalize('NFKC').replace(/\D/g,''),10);if(locked()||!Number.isFinite(v)){e.target.value=state.seed;return}set({seed:v});e.target.value=v;restart()});
$('seed').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
const togglePause=()=>{paused=!paused;refresh()};
$('random').onclick=()=>{if(!locked())random()};$('reset').onclick=()=>{if(!locked())reset()};$('restart').onclick=()=>{if(!locked())restart()};$('pause').onclick=()=>{if(!locked())togglePause()};
$('tour').onclick=()=>{if(locked())return;tour=!tour;restart();refresh()};
$('frame').addEventListener('input',e=>{if(studio.active()||exporter)return;paused=true;tour=false;frame=Number(e.target.value);refresh()});
addEventListener('keydown',e=>{
 if(!isShortcut(e)||studio.active()||exporter||busy)return;const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
 if(n){tour=false;choose(ids[n[1]-1])}
 else if(e.code==='KeyV'){tour=false;choose(next(state.id,e.shiftKey?-1:1))}
 else if(e.code==='KeyI')togglePlacing();
 else if(e.code==='KeyC')apply({colors:THEMES[(themeOf()+1)%THEMES.length][1]});
 else if(e.code==='KeyM'&&AE){const o=Object.keys(CHOICES.outputs[1]);set({output:o[(o.indexOf(state.output)+1)%o.length]})}
 else if(e.code==='KeyS')newSeed();else if(e.code==='KeyN')random();else if(e.code==='KeyR')reset();else if(e.code==='KeyT')restart();else if(e.code==='KeyP')togglePause();
});

// ---------- After Effects用の書き出し ----------
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}
const script=()=>makeScript(getScene(),state,b,time(),{name:TRANSITIONS[state.id].name,bStart:state.bStart==='cut'?Math.round(state.pre*FPS):0}).text;
const film=output=>new Promise((res,rej)=>{state.output=output;saved={res,rej};studio.start();if(!studio.active()){saved=null;rej(Error('録画を開始できませんでした。'));return}
 // 保存に失敗したときはonSaveが呼ばれないため、待機状態に戻ったことで気づく
 const watch=setInterval(()=>{if(!studio.active()){clearInterval(watch);setTimeout(()=>{if(saved){saved=null;rej(Error($('af-status').textContent||'書き出しに失敗しました。'))}},50)}},100)});
function maskPng(){
 const c=document.createElement('canvas');c.width=b.W;c.height=b.H;const g=c.getContext('2d'),d=g.createImageData(b.W,b.H),{outside,black}=b.masks;
 for(let i=0;i<outside.length;i++)d.data[i*4+3]=state.windows==='black'&&black?Math.max(outside[i],black[i]):outside[i];
 g.putImageData(d,0,0);return new Promise((res,rej)=>c.toBlob(v=>v?res(v):rej(Error('マスク画像を作れませんでした。')),'image/png'));
}
const README=()=>`FacadeFlip 3D / ${TRANSITIONS[state.id].name}
${b.W}x${b.H} / ${FPS}fps / ${time().total}フレーム

■ 使い方
1. このZIPをすべて展開します（ファイルは同じフォルダに置いたままにします）。
2. After Effectsで、切り替える2本の映像を読み込んでおきます。
3. ファイル > スクリプト > スクリプトファイルを実行 から FacadeFlip_build.jsx を選びます。
4. AとBの映像を選ぶと「FacadeFlip_完成」コンポができます。

■ 中身
FacadeFlip_build.jsx  映像を3Dレイヤーに分け、カメラとキーフレームを付けるスクリプト
shade.mp4             影（乗算で重ねる）
light.mp4             縁とLineの光（加算で重ねる）
mask.png              建物の外を黒にする画像（いちばん上に置く）

■ 差し替え
「A_切り替え前」「B_切り替え後」の中身を入れ替えると、全体に反映されます。
3Dの動きを手で変えたときは、影と光がずれるので非表示にしてください。
`;
async function exportPackage(){
 if(locked()||busy||!b)return;if($('af-record').disabled){toast('このブラウザではMP4を書き出せません。「スクリプトだけ保存」は使えます');return}
 exporter=true;tour=false;const before=state.output,dir=`FacadeFlip_${state.id}`;$('package').disabled=true;
 try{
  const files=[[`${dir}/FacadeFlip_build.jsx`,script()],[`${dir}/readme.txt`,'\ufeff'+README().replace(/\n/g,'\r\n')],[`${dir}/mask.png`,await maskPng()]];
  $('package').textContent='影を書き出し中…（1/2）';files.push([`${dir}/shade.mp4`,await film('shade')]);await settle();
  $('package').textContent='光を書き出し中…（2/2）';files.push([`${dir}/light.mp4`,await film('light')]);await settle();
  save(await makeZip(files),`${dir}.zip`);studio.setStatus('Ae用セット（ZIP）を保存しました。');
 }catch(e){studio.setStatus('Ae用セットを書き出せませんでした：'+(e.message||e))}
 finally{exporter=null;state.output=before;$('package').disabled=false;$('package').textContent='Ae用セットを書き出す（ZIP）';refresh()}
}
const settle=async()=>{while(studio.active())await new Promise(r=>setTimeout(r,20))};
if(AE){
 $('package').onclick=()=>void exportPackage();
 $('script').onclick=()=>{if(!locked()&&b)save(new Blob([script()],{type:'text/plain'}),`FacadeFlip_${state.id}.jsx`)};
}

// ---------- お気に入り（動きの設定だけをブラウザ内に保存） ----------
function loadFavs(){try{const v=JSON.parse(localStorage.getItem(FAV_KEY));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}}
function saveFavs(list){try{localStorage.setItem(FAV_KEY,JSON.stringify(list));return true}catch{toast('このブラウザには保存できませんでした');return false}}
// 保存データが古い・壊れている場合も、使える値だけを取り出す
function clean(item){
 const out={id:Object.hasOwn(TRANSITIONS,item.id)?item.id:'flip',...structuredClone(DEFAULTS)};
 for(const [k,[,,min,max]] of Object.entries(RANGES))if(Number.isFinite(item[k]))out[k]=Math.min(max,Math.max(min,item[k]));
 for(const [key,items] of Object.values(CHOICES))if(key!=='output'&&Object.hasOwn(items,item[key]))out[key]=NUMERIC.has(key)?Number(item[key]):item[key];
 if(Array.isArray(item.colors)&&item.colors.length&&item.colors.length<=6&&item.colors.every(normalizeHex))out.colors=item.colors.map(normalizeHex);
 out.side=normalizeHex(item.side)||DEFAULTS.side;if(Number.isFinite(item.seed))out.seed=item.seed;
 if(Array.isArray(item.points))out.points=item.points.filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)).slice(0,POINT_MAX).map(p=>({x:Math.min(1,Math.max(0,p.x)),y:Math.min(1,Math.max(0,p.y))}));
 return out;
}
function renderFavs(){
 const list=loadFavs();$('fav-count').textContent=`${list.length} / ${FAV_MAX}`;$('favs').replaceChildren();
 list.forEach((raw,i)=>{
  const item=clean(raw),row=document.createElement('div'),load=document.createElement('button'),del=document.createElement('button'),sub=document.createElement('small');row.className='ff-fav';load.type=del.type='button';
  load.textContent=TRANSITIONS[item.id].name;sub.textContent=`${ORDERS[item.order]}・${f1(item.dur)}秒`;load.append(sub);load.onclick=()=>{if(locked())return;tour=false;const {aIn,bIn,...rest}=clean(raw);apply(rest);restart();toast('お気に入りを復元しました')};
  del.textContent='×';del.setAttribute('aria-label',`${i+1}番目のお気に入りを削除`);del.onclick=()=>{const l=loadFavs();l.splice(i,1);saveFavs(l);renderFavs()};row.append(load,del);$('favs').append(row);
 });
}
$('save-fav').onclick=()=>{const list=loadFavs();if(list.length>=FAV_MAX){toast(`保存できるのは${FAV_MAX}件までです`);return}const {output,...item}=state;list.unshift(item);if(saveFavs(list)){renderFavs();toast('お気に入りに保存しました')}};

// ---------- 描画ループ ----------
ready=true;renderFavs();useSample();
let last=performance.now();
function loop(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if(!failed&&engine&&b&&!busy){
  try{
   if(studio.active()||exporter)wasRecording=true;
   else{
    if(wasRecording){wasRecording=false;frame=0;dirty=true}
    if(thumbs.length)drawThumb();
    if(!paused){frame+=dt*FPS;dirty=true;if(frame>=time().total){frame=0;if(tour)choose(next(state.id))}}
    follow();if(dirty)draw();
   }
  }catch(e){fail(e);studio.refresh()}
 }
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
