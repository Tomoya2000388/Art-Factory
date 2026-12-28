import {createStudio,bindRange,bindPalette,bindColor,isShortcut,normalizeHex} from '../No.0000_Home/studio/studio.js?v=20261228-3';
import {createEngine,cycleFrames,timing,tracing,FPS} from './engine.js?v=20261228-2';
import {STYLES,COLOR_THEMES} from './styles.js?v=20261228-2';
import {readSvg} from './svgpath.js?v=20261228-2';
import {SAMPLES} from './samples.js?v=20261228-2';

const $=id=>document.getElementById(id);
const FAV_KEY='facadelines_favorites_v1',FAV_MAX=12;
const DIR={up:'下から上',down:'上から下',right:'左から右',left:'右から左',out:'中心から',in:'外側から'};
const SHOW={draw:'描く',center:'中央から描く',fade:'フェード',flicker:'明滅',fly:'飛ぶ',dots:'点線'};
// ボタン群: 置き場所 → [設定名, 選択肢]
const CHOICES={
 orders:['order',{...DIR,random:'ランダム',large:'大きい順'}],'in-modes':['inMode',SHOW],'out-modes':['outMode',{...SHOW,draw:'ほどける',center:'中央から消える'}],
 'color-by':['colorBy',{order:'順番',random:'線ごと',height:'高さ',along:'線に沿って',across:'左右の位置'}],
 'face-modes':['faceMode',{fade:'フェード',rise:'下から満ちる',wipe:'横から満ちる',flicker:'明滅'}],
 tracers:['tracer',{off:'使わない',spread:'枝分かれして伝わる',stroke:'一筆書き',route:'道順を探す'}],'trace-runs':['traceRun',{once:'1回たどる',loop:'拍ごとに流し続ける'}],'trace-steps':['traceStep',{smooth:'なめらか',beat:'拍ごとに進む'}],
 origins:['origin',{bottom:'下の中央',top:'上の中央',left:'左',right:'右',center:'中心',sides:'両端',corners:'4すみ',random:'ばらばら',points:'自分で置く'}],bridges:['bridge',{hidden:'見せずに飛び移る',show:'点線で見せる'}],
 motions:['faceMotion',{none:'なし',twinkle:'またたき',eq:'イコライザー'}],'scan-dirs':['scanDir',DIR],
 'back-mode':['backMode',{color:'単色',image:'写真'}],guards:['guard',{on:'黒いまま',off:'光を重ねる'}],outputs:['output',{normal:'通常',line:'線だけ',face:'面だけ',matte:'白黒マット',mask:'面の色分け'}]
};
const TRACE_CHOICES={modes:['mode',{auto:'自動',mask:'黒い部分',line:'線画',photo:'写真'}],'line-kinds':['lines',{outline:'輪郭',wall:'壁の線',both:'両方'}],fits:['fit',{image:'画像と同じ',contain:'1920×1080（全体）',cover:'1920×1080（いっぱい）'}]};
const NOTES={
 normal:'背景を黒にして録画し、編集ソフトで「スクリーン」や「加算」で重ねるのが基本です。',
 line:'「線だけ」と「面だけ」を1本ずつ録画すると、動きのそろった2本になり、別々に加工できます。',
 matte:'黒背景の「通常」とこの素材を1本ずつ録画すると、ルミナンスマットで透過合成できます（通常側は黒でプリマルチプライ）。',
 mask:'面ごとに違う色で塗った静止画です。PNGで保存し、編集ソフトで色を選ぶと、窓ごとのマスクを作れます。'
};
NOTES.face=NOTES.line;
const f1=v=>v.toFixed(1),f2=v=>v.toFixed(2),pct=v=>Math.round(v*100)+'%',sec=v=>f1(v)+' 秒',px=v=>v+' px',or0=(f,z='なし')=>v=>v?f(v):z;
// id: [置き場所, 表示名, 最小, 最大, 刻み, 表示形式]
const RANGES={
 inTime:['time','線が現れるまで',0,15,.1,or0(sec,'最初から')],
 hold:['time','そのまま見せる',-10,30,.1,v=>v<0?f1(-v)+' 秒重ねる':sec(v)],
 outTime:['time','消えるまで',0,10,.1,or0(sec)],
 gap:['time','次までの間',0,5,.1,sec],
 stagger:['order','順番のずれ',0,1,.01,or0(pct,'一斉に')],
 line:['line','線の明るさ',0,1.5,.01,or0(pct)],
 width:['line','太さ',1,40,.5,px],
 head:['line','描く先端の光',0,3,.05,or0(f2)],
 headLen:['line','先端の尾の長さ',10,600,5,px],
 glow:['line','にじみ（グロー）',0,3,.05,or0(f2)],
 bpm:['tempo','BPM',60,200,1,String],
 traceBeats:['tempo','進みきるまで',1,64,1,v=>v+' 拍'],
 waveBeats:['tempo','次の光を出す間隔',.5,16,.5,v=>v+' 拍'],
 after:['tempo','残光の長さ',.03,5,.01,v=>f2(v)+' 秒'],
 keep:['tempo','残る明るさ',0,1,.01,or0(pct)],
 under:['tempo','光が届く前の線',0,1,.01,or0(pct,'見せない')],
 originN:['route','出発点の数',1,20,1,v=>v+' か所'],
 branch:['route','枝分かれの多さ',0,1,.01,pct],
 routes:['route','道の本数',1,12,1,v=>v+' 本'],
 detour:['route','寄り道',0,1,.01,or0(pct,'最短')],
 pens:['route','ペンの本数',1,24,1,v=>v===1?'1本（一筆書き）':v+' 本で分担'],
 snap:['link','つなぐ距離',0,40,1,or0(px,'触れている所だけ')],
 pulse:['pulse','明るさ',0,3,.05,or0(f2)],
 pulseSpeed:['pulse','速さ',50,2500,10,v=>v+' px/秒'],
 pulseLen:['pulse','尾の長さ',10,800,5,px],
 pulseGap:['pulse','光の間隔',80,3000,10,px],
 face:['face','明るさ',0,1.5,.01,or0(pct)],
 faceStart:['face','灯り始め',0,15,.1,sec],
 faceTime:['face','灯りきるまで',0,15,.1,or0(sec,'一斉に')],
 faceMin:['face','小さい面を除く',0,1,.005,or0(v=>'画面の'+v+'%未満')],
 faceMax:['face','大きい面を除く',.1,30,.1,v=>'画面の'+v+'%超'],
 shade:['face','上を暗くする',0,1,.01,or0(pct)],
 beat:['motion','動きの間隔',.1,4,.05,v=>f2(v)+' 秒'],
 scan:['scan','線への明るさ',0,3,.05,or0(f2)],
 scanFace:['scan','面への明るさ',0,2,.05,or0(f2)],
 scanTime:['scan','1回の長さ',.3,10,.1,sec],
 scanWidth:['scan','光の幅',.03,1,.01,pct],
 photoLight:['back','写真の明るさ',0,1,.01,pct]
};
const TRACE_RANGES={
 detail:['細かさ',0,100,1,String],blur:['ざらつきを抑える',.6,5,.1,f1],offset:['輪郭からの距離',0,40,.5,or0(px)],minLen:['短い線を省く',0,300,2,px],gap:['すき間をふさぐ（面を作る）',0,16,1,or0(px)]
};
const DEFAULTS={style:'trim',...STYLES.trim.look,faceMin:.005,faceMax:3,photoLight:.4,guard:'on',backMode:'color',background:'#000000',seed:42,points:[]};
const TRACE={mode:'auto',fit:'image',lines:'outline',offset:4,detail:55,blur:1.6,minLen:16,gap:2};
const state={...structuredClone(DEFAULTS),output:'normal'},source={...TRACE};
let engine=null,failed=false,ready=false,paused=false,frame=0,dirty=true,exporting=false,toastTimer=0;
let WIDTH=1920,HEIGHT=1080,picture=null,backdrop=null,photo=null,sampleId='windows',fileName='',vector=null,art=null,busy=true;
let added=[],erased=[],facesOff=[],history=[],editing=false,tool='rect',draft=null,hover=null;

function toast(text){const e=$('toast');e.textContent=text;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{e.style.opacity=0},3500)}
function fail(e){
 console.error(e);failed=true;$('error').hidden=false;
 $('error-text').textContent=(e?.message||String(e))+'\nブラウザのハードウェアアクセラレーション（WebGL2）を有効にして、再読み込みしてください。';
}
try{engine=createEngine({canvas:$('canvas'),state,onLost(){fail(Error('描画が中断されました。'));studio?.refresh()}})}catch(e){fail(e)}

// ---------- 録画（共通モジュール） ----------
const recording=()=>$('af-console').dataset.state==='recording';
let wasRecording=false;
const studio=createStudio({
 canvas:$('canvas'),
 size:()=>({width:WIDTH,height:HEIGHT}),
 // 共通モジュールは保存時に名前を文字列化するため、その時点の設定をファイル名に入れられる
 filename:{toString:()=>`FacadeLines-${WIDTH}x${HEIGHT}-${state.style}-${state.output}-${state.seed}`},
 canRecord:()=>!!engine&&!failed&&!editing&&!busy&&!!art,
 frameLimit:()=>exporting?cycleFrames(state):Infinity,
 // 録画は必ず最初のコマから始め、1コマ＝1/30秒で進める。PCが重くても映像の動きはカクつかない
 beforeFrame(){
  if(failed)return;
  if(recording()){
   if(!wasRecording){wasRecording=true;frame=0;if(paused){paused=false;refresh()}}
   else advance(1);
  }
  draw();
 }
});
function advance(n){frame=(frame+n)%cycleFrames(state);dirty=true}
function draw(){engine.render(frame);dirty=false;$('frame').value=Math.floor(frame);$('frame-value').textContent=`${f2(frame/FPS)} / ${f2(cycleFrames(state)/FPS)} 秒`}
function restart(){frame=0;dirty=true;if(paused){paused=false;refresh()}}

// ---------- 線の取り出し ----------
let worker=null,job=0,traceTimer=0,pending=null;
try{
 worker=new Worker('./trace.js?v=20261228-2');
 worker.onerror=e=>{e.preventDefault?.();setBusy(false);toast('線の取り出しを開始できませんでした')};
 worker.onmessage=({data:m})=>{
  if(m.id!==job)return;
  setBusy(false);
  if(m.error){toast('線を取り出せませんでした：'+m.error);return}
  art=m;engine?.setArt(m.paths,m.faces,m.map,WIDTH,HEIGHT);engine?.setPhoto(backdropImage());
  const mask=m.mode==='mask';$('blur').parentElement.hidden=m.mode!=='photo';$('detail').parentElement.hidden=mask||m.mode==='svg';$('closeGap').parentElement.hidden=mask;$('offset').parentElement.hidden=$('line-kinds').parentElement.hidden=$('guards').parentElement.hidden=!mask;
  for(const b of $('modes').children)if(b.dataset.value==='auto')b.textContent=source.mode==='auto'?`自動（${TRACE_CHOICES.modes[1][m.mode]||'SVGのパス'}）`:'自動';
  if(!m.paths.length)toast('線が見つかりませんでした。「細かさ」を上げるか、種類を変えてください');
  refresh();studio.refresh();if(editing)drawEdit();
 };
}catch{toast('このブラウザでは線の取り出しを利用できません')}
function setBusy(v){busy=v;$('busy').hidden=!v;studio.refresh()}
// 設定を続けて動かしたときは、最後の値だけを計算する
function retrace(wait=120){
 if(!worker||!picture||recording())return;
 clearTimeout(traceTimer);setBusy(true);
 traceTimer=setTimeout(()=>{
  const m={id:++job,...source,added,erased,facesOff,vector:fitted};
  if(pending){m.rect=pending;m.width=WIDTH;m.height=HEIGHT;const d=photo.getContext('2d').getImageData(0,0,WIDTH,HEIGHT).data.buffer;m.rgba=d;pending=null;worker.postMessage(m,[d])}
  else worker.postMessage(m);
 },wait);
}
let fitted=null; // 出力の大きさに合わせたSVGの線
// H.264で扱える大きさ（横4096・縦2304・約830万画素まで、偶数）に収める
function outputSize(){
 if(source.fit!=='image')return [1920,1080];
 const w=picture.width,h=picture.height,k=Math.min(1,4096/w,2304/h,Math.sqrt(3840*2160/(w*h)));return [w,h].map(v=>Math.max(64,Math.round(v*k/2)*2));
}
function place(){
 [WIDTH,HEIGHT]=outputSize();
 const k=Math[source.fit==='cover'?'max':'min'](WIDTH/picture.width,HEIGHT/picture.height),exact=source.fit==='image',w=exact?WIDTH:Math.round(picture.width*k),h=exact?HEIGHT:Math.round(picture.height*k),r={x:Math.round((WIDTH-w)/2),y:Math.round((HEIGHT-h)/2),w,h};
 photo=document.createElement('canvas');photo.width=$('edit').width=WIDTH;photo.height=$('edit').height=HEIGHT;const g=photo.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(picture,r.x,r.y,w,h);pending=r;fitted=vector&&vector.lines.map(l=>({closed:l.closed,pts:l.pts.map(p=>[r.x+p[0]*w/vector.width,r.y+p[1]*h/vector.height])}));
 // 新しい大きさの線が届くまで、前の絵は消しておく
 art=null;$('af-preview').style.setProperty('--ratio',WIDTH/HEIGHT);document.querySelector('.af-output').textContent=`OUTPUT: ${WIDTH}×${HEIGHT}px / ${FPS} FPS`;document.querySelector('.af-spec span').textContent=`${WIDTH} × ${HEIGHT}`;
 studio.resize();retrace(0);
}
// 背景の写真は、出力の大きさに合わせて引き伸ばす（マスクと同じ範囲に補正した写真を想定）
function backdropImage(){
 if(!backdrop)return photo;
 const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;c.getContext('2d').drawImage(backdrop,0,0,WIDTH,HEIGHT);return c;
}
function usePicture(c,sample,lines=null){
 picture=c;vector=lines;sampleId=sample;added=[];erased=[];facesOff=[];history=[];draft=null;Object.assign(source,{detail:TRACE.detail,mode:'auto'});frame=0;place();refresh();
}
const locked=()=>{if(studio.active()){toast('録画を停止してから操作してください');return true}return false};
async function readImage(file){
 if(!file||locked())return null;
 if(!file.type.startsWith('image/')){toast('画像ファイルを選んでください');return null}
 try{const bmp=await createImageBitmap(file),c=document.createElement('canvas'),k=Math.min(1,8192/Math.max(bmp.width,bmp.height));c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close();return c}
 catch{toast('この画像は読み込めませんでした');return null}
}
// SVGは線のまま読み込む。編集画面の下絵には、同じ線を描いた画像を使う
async function loadSvg(file){
 if(locked())return;
 try{
  const v=await readSvg(await file.text());if(!v.lines.length){toast('このSVGには線がありません。文字や画像は、パスに変換してから書き出してください');return}
  const k=Math.min(1,8192/Math.max(v.width,v.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(v.width*k));c.height=Math.max(1,Math.round(v.height*k));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.scale(k,k);g.lineWidth=2;
  for(const l of v.lines){g.beginPath();l.pts.forEach(p=>g.lineTo(p[0],p[1]));if(l.closed)g.closePath();g.stroke()}
  if(!locked()){fileName=file.name;usePicture(c,'',v)}
 }catch(e){console.error(e);toast('このSVGは読み込めませんでした：'+(e.message||e))}
}
async function loadFile(file){if(file&&(file.type==='image/svg+xml'||/\.svg$/i.test(file.name)))return loadSvg(file);const c=await readImage(file);if(c&&!locked()){fileName=file.name;usePicture(c,'')}}
async function loadBackdrop(file){const c=await readImage(file);if(c){backdrop=c;engine?.setPhoto(backdropImage());set({backMode:'image'})}}
$('back-pick').onclick=()=>$('back-file').click();
$('back-file').onchange=e=>{void loadBackdrop(e.target.files[0]);e.target.value=''};
$('pick').onclick=()=>$('file').click();
$('file').onchange=e=>{void loadFile(e.target.files[0]);e.target.value=''};
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();void loadFile(e.dataTransfer?.files[0])});

// ---------- 線の編集 ----------
const TOOLS={rect:'四角を足す',poly:'線を足す',erase:'線を消す',face:'面のON/OFF'};
const change=fn=>{history.push([added,erased,facesOff]);if(history.length>100)history.shift();fn();retrace(0);drawEdit()};
function setEditing(v){
 if(v&&(locked()||!art))return;
 editing=v;draft=null;hover=null;$('edit').hidden=$('edit-bar').hidden=!v;studio.refresh();
 if(v){mark('tools',tool);drawEdit();toast('ドラッグで囲んだ所に、四角い線が増えます')}
}
function drawEdit(){
 const g=$('edit').getContext('2d');g.globalAlpha=1;g.fillStyle='#101011';g.fillRect(0,0,WIDTH,HEIGHT);g.globalAlpha=.55;g.drawImage(photo,0,0);g.globalAlpha=1;
 if(art&&engine){
  const on=new Set(engine.activeFaces().map(f=>f.id));
  for(const [i,f] of art.faces.entries())if(f.use){g.fillStyle=f.off?'#ed454b':on.has(i+1)?'#ffc24d':'#888';g.beginPath();g.arc(f.cx,f.cy,(on.has(i+1)||f.off?6:3)*WIDTH/1920,0,7);g.fill()}
  g.strokeStyle='#00d5ff';g.lineWidth=WIDTH/760;g.lineJoin='round';
  for(const {pts:p} of art.paths){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}
 }
 if(draft){
  g.strokeStyle='#ff4fd8';g.lineWidth=WIDTH/640;g.beginPath();
  const p=tool==='rect'?box(draft[0],hover||draft[0]):[...draft,...(hover?[hover]:[])];
  p.forEach(q=>g.lineTo(q[0],q[1]));if(tool==='rect')g.closePath();g.stroke();
  if(tool==='poly'){g.beginPath();g.arc(draft[0][0],draft[0][1],12*WIDTH/1920,0,7);g.stroke()}
 }
 $('close-shape').hidden=tool!=='poly'||!draft||draft.length<2;$('undo').disabled=!history.length&&!draft;
}
const box=(a,b)=>[[a[0],a[1]],[b[0],a[1]],[b[0],b[1]],[a[0],b[1]]];
function spot(e){
 const r=$('edit').getBoundingClientRect(),p=[(e.clientX-r.left)/r.width*WIDTH,(e.clientY-r.top)/r.height*HEIGHT].map((v,i)=>Math.min([WIDTH,HEIGHT][i]-1,Math.max(0,v)));
 if(tool==='poly'&&draft&&e.shiftKey){const a=draft.at(-1);if(Math.abs(p[0]-a[0])>Math.abs(p[1]-a[1]))p[1]=a[1];else p[0]=a[0]}
 return p;
}
function endLine(closed){const d=draft;draft=null;hover=null;if(d&&d.length>1)change(()=>{added=[...added,{pts:d,closed:closed&&d.length>2}]});else drawEdit()}
$('edit').addEventListener('pointerdown',e=>{
 if(e.button)return;$('edit').setPointerCapture(e.pointerId);const p=spot(e);
 if(tool==='rect')draft=[p];
 else if(tool==='poly'){
  if(!draft)draft=[p];
  else if(draft.length>2&&Math.hypot(p[0]-draft[0][0],p[1]-draft[0][1])<20*WIDTH/1920)return endLine(true);
  else if(Math.hypot(p[0]-draft.at(-1)[0],p[1]-draft.at(-1)[1])<6)return endLine(false);
  else draft.push(p);
 }
 else if(tool==='erase')change(()=>{erased=[...erased,p]});
 else change(()=>{facesOff=[...facesOff,p]});
 drawEdit();
});
$('edit').addEventListener('pointermove',e=>{if(draft){hover=spot(e);drawEdit()}});
$('edit').addEventListener('pointerup',e=>{
 if(tool!=='rect'||!draft)return;
 const a=draft[0],b=spot(e);draft=null;hover=null;
 if(Math.abs(a[0]-b[0])>5&&Math.abs(a[1]-b[1])>5)change(()=>{added=[...added,{pts:box(a,b),closed:true}]});else drawEdit();
});
$('edit').addEventListener('pointercancel',()=>{if(tool==='rect'){draft=null;hover=null;drawEdit()}});
function undo(){if(draft){draft.pop();if(!draft.length||tool==='rect')draft=null;hover=null;drawEdit();return}const h=history.pop();if(h){[added,erased,facesOff]=h;retrace(0);drawEdit()}}
$('close-shape').onclick=()=>endLine(false);$('undo').onclick=undo;$('edit-done').onclick=()=>setEditing(false);$('edit-open').onclick=()=>setEditing(!editing);

// ---------- UI部品 ----------
function choices(root,items,onPick){for(const [value,label] of Object.entries(items)){const b=document.createElement('button');b.type='button';b.dataset.value=value;b.textContent=label;b.onclick=()=>onPick(value);$(root).append(b)}}
function mark(root,value){for(const b of $(root).children)b.setAttribute('aria-pressed',String(b.dataset.value===String(value)))}
function swatch(colors){const s=document.createElement('span');s.className='fl-swatch';s.style.background=`linear-gradient(135deg,${colors.length>1?colors:[colors[0],colors[0]]})`;s.style.borderColor=colors.at(-1);return s}
function slider(place,id,label,min,max,step,value,onChange,format){
 const div=document.createElement('div');div.className='af-control';
 div.innerHTML=`<label for="${id}">${label}<output id="${id}-value"></output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">`;
 $(place).append(div);bindRange(id,onChange,format);
}
const changed=()=>{if(ready)refresh()};
for(const [id,[place,label,min,max,step,format]] of Object.entries(RANGES))slider(place+'-ranges',id,label,min,max,step,state[id],v=>{state[id]=v;changed()},format);
// 線の取り出しの設定は、録画中に変えられない
for(const [k,[label,min,max,step,format]] of Object.entries(TRACE_RANGES)){const id=k==='gap'?'closeGap':k;slider('trace-ranges',id,label,min,max,step,source[k],v=>{if(ready&&!recording()&&source[k]!==v){source[k]=v;retrace()}},format)}
for(const [root,[key,items]] of Object.entries(CHOICES))choices(root,items,v=>{if(key==='backMode'&&v==='image'&&!backdrop&&art?.mode==='mask'){$('back-file').click();return}set({[key]:v})});
choices('modes',TRACE_CHOICES.modes[1],v=>{if(locked())return;source.mode=v;refresh();retrace(0)});
choices('line-kinds',TRACE_CHOICES['line-kinds'][1],v=>{if(locked())return;source.lines=v;refresh();retrace(0)});
choices('fits',TRACE_CHOICES.fits[1],v=>{if(locked()||source.fit===v)return;source.fit=v;const had=history.length;added=[];erased=[];facesOff=[];history=[];if(had)toast('位置が変わるため、線の編集を取り消しました');refresh();place()});
choices('tools',TOOLS,v=>{tool=v;draft=null;hover=null;mark('tools',v);drawEdit()});
choices('samples',Object.fromEntries(Object.entries(SAMPLES).map(([k,v])=>[k,v[0]])),v=>{if(!locked())usePicture(SAMPLES[v][1](),v)});
const palette=bindPalette('colors',{colors:state.colors,label:'線の色',onChange:v=>{state.colors=v;changed()}});
const facePalette=bindPalette('faceColors',{colors:state.faceColors,label:'面の色',onChange:v=>{state.faceColors=v;changed()}});
const background=bindColor('background',{value:state.background,label:'背景色 (Background)',presets:[{label:'黒',value:'#000000'},{label:'グリーン',value:'#00FF00'},{label:'ブルー',value:'#0000FF'},{label:'設計図',value:'#0B2A5B'}],onChange:v=>{state.background=v;changed()}});

// ---------- 光の出発点（録画には映らない） ----------
let grab=-1;
function drawPoints(){
 const root=$('points');root.hidden=editing||!tracing(state)||state.origin!=='points';if(grab>=0)return;root.replaceChildren();
 state.points.forEach((p,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=i+1;b.title='光の出発点（ダブルクリックで消す）';b.style.left=p.x*100+'%';b.style.top=p.y*100+'%';
  b.onpointerdown=e=>{if(e.button||recording())return;e.preventDefault();b.setPointerCapture(e.pointerId);grab=i};
  b.onpointermove=e=>{if(grab!==i)return;const q=place01(e);b.style.left=q.x*100+'%';b.style.top=q.y*100+'%';b.q=q};
  b.onpointerup=b.onpointercancel=()=>{if(grab!==i)return;grab=-1;if(b.q)set({points:state.points.map((o,k)=>k===i?b.q:o)})};
  b.ondblclick=()=>{if(!recording())set({points:state.points.filter((_,k)=>k!==i)})};root.append(b);
 });
}
const place01=e=>{const r=$('canvas').getBoundingClientRect(),c=v=>+Math.min(1,Math.max(0,v)).toFixed(4);return {x:c((e.clientX-r.left)/r.width),y:c((e.clientY-r.top)/r.height)}};
$('canvas').addEventListener('pointerdown',e=>{if(e.button||editing||recording()||!tracing(state)||state.origin!=='points')return;if(state.points.length>=20){toast('20個まで置けます');return}set({points:[...state.points,place01(e)]})});
function routeNote(){
 const r=engine?.route();if(!r?.info){$('route-note').textContent='線の交わりとつながりを調べて、光の通り道を自動で作ります。「走らせる線」を「両方」にすると、道が増えます。';return}
 const {groups,odd,again}=r.info;$('route-note').textContent=state.tracer==='stroke'?(groups>1?`${groups}個に分かれた線をつなぎ、`:'')+(odd<=2&&groups===1?'なぞり直しなしの一筆書きで描けます。':`全体の約${Math.max(1,Math.round(again*100))}%をなぞり直して、途切れずに描きます。`)+'「線をSVGで保存」では、描く順番どおりのパスになります（飛び移る所で分かれます）。':`${groups}個のまとまりを、${r.starts.length}か所からたどります。`;
}

// stateを画面の表示と描画に反映する
const themeOf=s=>COLOR_THEMES.findIndex(t=>t[1].join()===s.colors.join()&&t[2].join()===s.faceColors.join());
function refresh(){
 for(const [id,r] of Object.entries(RANGES)){$(id).value=state[id];$(id+'-value').textContent=r[5](state[id])}
 for(const k of ['detail','minLen','offset'])if(document.activeElement!==$(k)){$(k).value=source[k];$(k+'-value').textContent=TRACE_RANGES[k][4](source[k])}
 for(const [root,[key]] of Object.entries(CHOICES))mark(root,state[key]);
 for(const [root,[key]] of Object.entries(TRACE_CHOICES))mark(root,source[key]);
 mark('styles',state.style);mark('themes',themeOf(state));mark('samples',sampleId);
 $('pick').textContent=sampleId?'透過画像・線画・写真を読み込む':`別の画像を読み込む（今は ${fileName}）`;
 const follow=tracing(state),loops=follow?state.traceRun==='loop':!state.inTime&&!state.outTime&&!state.gap&&!(state.face&&state.faceStart+state.faceTime);
 $('loop-note').textContent=(loops?'この設定は、つなげて継ぎ目なくくり返せます。':'最初のコマから消えるまでを録画し、自動で停止します。')+'通常の録画（SPACE）も、必ず最初のコマから始まります。';
 $('background').hidden=state.backMode!=='color';$('photoLight').parentElement.hidden=state.backMode==='color';$('beat').parentElement.hidden=state.faceMotion==='none';
 // 使わない設定は隠す
 $('tracer-only').hidden=!follow;for(const id of ['inTime','headLen'])$(id).parentElement.hidden=id==='inTime'&&follow;for(const id of ['pulse-ranges','scan-ranges'])$(id).closest('details').hidden=follow;$('faceStart').parentElement.hidden=$('faceTime').parentElement.hidden=follow;$('order-ranges').hidden=follow;
 for(const [id,on] of [['waveBeats',state.traceRun==='loop'],['keep',state.traceRun==='once'],['originN',state.origin==='random'],['branch',state.tracer==='spread'],['routes',state.tracer==='route'],['detour',state.tracer==='route'],['pens',state.tracer==='stroke']])$(id).parentElement.hidden=!on;
 $('output-note').textContent=NOTES[state.output];$('seed').value=state.seed;$('frame').max=cycleFrames(state)-1;
 if(frame>=cycleFrames(state))frame=0;
 $('pause').innerHTML=`${paused?'再生':'一時停止'} <span class="af-key">P</span>`;
 if(art&&engine)$('count').textContent=`${art.paths.length} 本・面 ${engine.activeFaces().length}`;
 if(art&&engine)routeNote();drawPoints();
 dirty=true;
}
// 色を含む変更をまとめて反映する
function apply(change){
 ready=false;Object.assign(state,structuredClone(change));palette.set(state.colors);facePalette.set(state.faceColors);background.set([state.background]);ready=true;refresh();
}
const set=change=>{Object.assign(state,change);refresh()};

// ---------- 操作 ----------
const styleIds=Object.keys(STYLES);
function setStyle(id){apply({...STYLES[id].look,style:id});if(!recording())restart()}
styleIds.forEach((id,i)=>{
 const b=document.createElement('button');b.type='button';b.className='fl-theme';b.dataset.value=id;b.append(swatch(STYLES[id].look.colors),STYLES[id].name);if(i<9)b.title='キー '+(i+1);b.onclick=()=>setStyle(id);$('styles').append(b);
});
const setTheme=i=>apply({colors:COLOR_THEMES[i][1],faceColors:COLOR_THEMES[i][2]});
COLOR_THEMES.forEach(([name,colors],i)=>{
 const b=document.createElement('button');b.type='button';b.dataset.value=i;b.title=b.ariaLabel=name;const s=swatch(colors);s.style.display='inline-block';s.style.verticalAlign='middle';b.append(s);b.onclick=()=>setTheme(i);$('themes').append(b);
});
$('frame').addEventListener('input',e=>{if(recording())return;paused=true;frame=Number(e.target.value);refresh()});
const togglePause=()=>{if(!recording()){paused=!paused;refresh()}};
$('restart').onclick=()=>{if(!recording())restart()};$('pause').onclick=togglePause;
$('shot-export').onclick=()=>{if(studio.active()||$('af-record').disabled){toast('今は書き出しを開始できません');return}exporting=true;$('af-record').click();if(!studio.active())exporting=false};

const newSeed=()=>Math.floor(100000+Math.random()*900000);
function applySeed(){const v=parseInt($('seed').value.replace(/\D/g,''),10);if(!Number.isFinite(v)){toast('シードは数字で入力してください');return}set({seed:v})}
function random(){
 const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(styleIds),look=structuredClone(STYLES[id].look),t=pick(COLOR_THEMES);
 // タイプの持ち味が残るよう、使っている要素だけを増減する
 for(const k of ['inTime','outTime','width','head','headLen','pulse','pulseSpeed','pulseLen','pulseGap','faceTime','scanTime','scanWidth','beat','glow']){
  const [,,min,max,step]=RANGES[k];if(look[k])look[k]=+Math.min(max,Math.max(min,Math.round(look[k]*(.65+Math.random()*.8)/step)*step)).toFixed(3);
 }
 look.order=pick(Object.keys(CHOICES.orders[1]));if(look.tracer!=='off'){look.origin=pick(['bottom','top','left','right','center','sides','corners','random']);look.traceBeats=Math.max(2,Math.round(look.traceBeats*(.6+Math.random()*.9)));look.branch=look.branch<1?+(.15+Math.random()*.5).toFixed(2):1}look.scanDir=pick(Object.keys(DIR));look.colors=t[1];look.faceColors=t[2];
 apply({...look,style:id,seed:newSeed()});if(!recording())restart();toast(`「${STYLES[id].name}」をもとに作りました`);
}
function reset(){apply({...DEFAULTS,output:'normal'});if(!recording())restart();toast('動きの設定を初期値に戻しました（建物の絵はそのまま）')}
const cycle=(list,now)=>list[(list.indexOf(now)+1)%list.length];
$('random').onclick=random;$('reset').onclick=reset;$('apply-seed').onclick=applySeed;$('reseed').onclick=()=>set({seed:newSeed()});
$('seed').addEventListener('keydown',e=>{if(e.key==='Enter')applySeed()});
addEventListener('keydown',e=>{
 if(editing){
  if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();undo();return}
  if(e.key==='Enter'&&draft&&e.target?.tagName!=='BUTTON'){endLine(false);return}
  if(e.key==='Escape'){if(draft){draft=null;hover=null;drawEdit()}else setEditing(false);return}
 }
 if(!isShortcut(e))return;
 if(e.code==='KeyE'){setEditing(!editing);return}
 if(editing)return;
 const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
 if(n)setStyle(styleIds[n[1]-1]);
 else if(e.code==='KeyV')setStyle(cycle(styleIds,state.style));
 else if(e.code==='KeyC')setTheme((themeOf(state)+1)%COLOR_THEMES.length);
 else if(e.code==='KeyM')set({output:cycle(Object.keys(CHOICES.outputs[1]),state.output)});
 else if(e.code==='KeyN')random();
 else if(recording())return;
 else if(e.code==='KeyR')reset();
 else if(e.code==='KeyT')restart();
 else if(e.code==='KeyP')togglePause();
});
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
$('alpha-png').onclick=()=>{
 if(!engine||failed||locked())return;
 const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;c.getContext('2d').putImageData(engine.transparentImage(frame),0,0);
 c.toBlob(b=>{if(!b){studio.setStatus('PNGを生成できませんでした。');return}save(b,`FacadeLines-alpha-${Date.now()}.png`);studio.setStatus('背景なしの透過PNGを保存しました。')},'image/png');
};
$('svg').onclick=()=>{
 if(!art?.paths.length){toast('保存できる線がありません');return}
 const strokes=state.tracer==='stroke'||state.tracer==='route'?engine.route()?.strokes:null,n=v=>+v.toFixed(2),d=strokes?strokes.map(l=>`<path d="M${l.map(p=>n(p[0])+' '+n(p[1])).join('L')}"/>`):art.paths.map(p=>{const q=[];for(let i=0;i<p.pts.length-(p.closed?2:0);i+=2)q.push(n(p.pts[i])+' '+n(p.pts[i+1]));return `<path d="M${q.join('L')}${p.closed?'Z':''}"/>`});
 save(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}"><g fill="none" stroke="#000" stroke-width="2">\n${d.join('\n')}\n</g></svg>`],{type:'image/svg+xml'}),`FacadeLines-${Date.now()}.svg`);
};

// ---------- お気に入り（動きの設定だけをブラウザ内に保存） ----------
function loadFavs(){try{const v=JSON.parse(localStorage.getItem(FAV_KEY));return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[]}catch{return []}}
function saveFavs(list){try{localStorage.setItem(FAV_KEY,JSON.stringify(list));return true}catch{toast('このブラウザには保存できませんでした');return false}}
// 保存データが古い・壊れている場合も、使える値だけを取り出す
function clean(item){
 const out=structuredClone(DEFAULTS);
 for(const [k,[,,min,max]] of Object.entries(RANGES))if(Number.isFinite(item[k]))out[k]=Math.min(max,Math.max(min,item[k]));
 for(const [key,items] of Object.values(CHOICES))if(key!=='output'&&Object.hasOwn(items,item[key]))out[key]=item[key];
 for(const k of ['colors','faceColors']){const c=item[k];if(Array.isArray(c)&&c.length&&c.length<=6&&c.every(normalizeHex))out[k]=c.map(normalizeHex)}
 if(Array.isArray(item.points))out.points=item.points.slice(0,20).filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)).map(p=>({x:Math.min(1,Math.max(0,p.x)),y:Math.min(1,Math.max(0,p.y))}));
 out.background=normalizeHex(item.background)||DEFAULTS.background;
 if(Object.hasOwn(STYLES,item.style))out.style=item.style;if(Number.isFinite(item.seed))out.seed=item.seed;
 return out;
}
function renderFavs(){
 const list=loadFavs();$('fav-count').textContent=`${list.length} / ${FAV_MAX}`;$('favs').replaceChildren();
 list.forEach((raw,i)=>{
  const item=clean(raw),row=document.createElement('div'),load=document.createElement('button'),del=document.createElement('button'),text=document.createElement('span'),sub=document.createElement('small');
  row.className='fl-fav';load.type=del.type='button';text.textContent=STYLES[item.style].name;sub.textContent=`${CHOICES.orders[1][item.order]}・${f1(timing(item).total)}秒・シード ${item.seed}`;text.append(sub);
  load.append(swatch(item.colors),text);load.onclick=()=>{apply(clean(raw));if(!recording())restart();toast('お気に入りを復元しました')};
  del.textContent='×';del.setAttribute('aria-label',`${i+1}番目のお気に入りを削除`);del.onclick=()=>{const l=loadFavs();l.splice(i,1);saveFavs(l);renderFavs()};
  row.append(load,del);$('favs').append(row);
 });
}
$('save-fav').onclick=()=>{
 const list=loadFavs();if(list.length>=FAV_MAX){toast(`保存できるのは${FAV_MAX}件までです`);return}
 const {output,...item}=state;list.unshift(item);if(saveFavs(list)){renderFavs();toast('お気に入りに保存しました')}
};

// ---------- 描画ループ ----------
ready=true;refresh();renderFavs();usePicture(SAMPLES.windows[1](),'windows');
let last=performance.now();
function loop(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if(!failed&&engine&&!editing){
  try{
   if(!recording()){
    if(wasRecording){wasRecording=false;exporting=false}
    if(!paused&&art)advance(dt*FPS);
    if(dirty)draw();
   }
  }catch(e){fail(e);studio.refresh()}
 }
 requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
