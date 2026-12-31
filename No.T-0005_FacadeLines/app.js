import {createSuite,P,BACKGROUNDS,h} from '../No.0000_Home/studio/suite.js?v=20261231-13';
import {createBuildingImages,sortPictures,combine,readPicture} from '../No.0000_Home/studio/building-images.js?v=20261231-13';
import {createShots} from '../No.0000_Home/studio/shots.js?v=20261231-13';
import {createEngine,cycleFrames,timing,tracing,FPS} from './engine.js?v=20261231-13';
import {STYLES,COLOR_THEMES} from './styles.js?v=20261228-2';
import {readSvg} from './svgpath.js?v=20261228-2';
import {SAMPLES} from './samples.js?v=20261231-13';

const DIR={up:'下から上',down:'上から下',right:'左から右',left:'右から左',out:'中心から',in:'外側から'};
const SHOW={draw:'描く',center:'中央から描く',fade:'フェード',flicker:'明滅',fly:'飛ぶ',dots:'点線'};
const CHOICES={
 order:{...DIR,random:'ランダム',large:'大きい順'},inMode:SHOW,outMode:{...SHOW,draw:'ほどける',center:'中央から消える'},
 colorBy:{order:'順番',random:'線ごと',height:'高さ',along:'線に沿って',across:'左右の位置'},
 faceMode:{fade:'フェード',rise:'下から満ちる',wipe:'横から満ちる',flicker:'明滅'},
 tracer:{off:'使わない',spread:'枝分かれして伝わる',stroke:'一筆書き',route:'道順を探す'},traceRun:{once:'1回たどる',loop:'拍ごとに流し続ける'},traceStep:{smooth:'なめらか',beat:'拍ごとに進む'},
 origin:{bottom:'下の中央',top:'上の中央',left:'左',right:'右',center:'中心',sides:'両端',corners:'4すみ',random:'ばらばら',points:'自分で置く'},bridge:{hidden:'見せずに飛び移る',show:'点線で見せる'},
 faceMotion:{none:'なし',twinkle:'またたき',eq:'イコライザー'},scanDir:DIR,
 backMode:{color:'単色',image:'写真'},guard:{on:'黒いまま',off:'光を重ねる'},output:{normal:'通常',line:'線だけ',face:'面だけ',matte:'白黒マット',mask:'面の色分け'}
};
const TRACE_CHOICES={traceMode:{auto:'自動',mask:'黒い部分',line:'線画',photo:'写真'},lines:{outline:'輪郭',wall:'壁の線',both:'両方'},fit:{image:'画像と同じ',contain:'1920×1080（全体）',cover:'1920×1080（いっぱい）'}};
const NOTES={
 normal:'背景を黒にして書き出し、編集ソフトで「スクリーン」や「加算」で重ねるのが基本です。',
 line:'「線だけ」と「面だけ」を1本ずつ書き出すと、動きのそろった2本になり、別々に加工できます。',
 matte:'黒背景の「通常」とこの素材を1本ずつ書き出すと、ルミナンスマットで透過合成できます（通常側は黒でプリマルチプライ）。',
 mask:'面ごとに違う色で塗った静止画です。PNGで保存し、編集ソフトで色を選ぶと、窓ごとのマスクを作れます。'
};
NOTES.face=NOTES.line;
const f1=v=>v.toFixed(1),f2=v=>v.toFixed(2),pct=v=>Math.round(v*100)+'%',sec=v=>f1(v)+' 秒',px=v=>v+' px',or0=(f,z='なし')=>v=>v?f(v):z;
// id: [まとまり, 表示名, 最小, 最大, 刻み, 表示形式]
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
const DEFAULTS={style:'trim',...STYLES.trim.look,faceMin:.005,faceMax:3,photoLight:.4,guard:'on',backMode:'color',background:'#000000',seed:42,points:[]};
// 線の取り出しの設定。絵を作り直すので、キーは打てない（画面全体で1つ）
const TRACE={traceMode:'auto',fit:'image',lines:'outline',offset:4,detail:55,blur:1.6,minLen:16,closeGap:2},NO_EDITS={added:[],erased:[],off:[]};
// 1回の途中では変えられない設定。キーを打つと、次に現れる回から変わる
const TIMING=['inTime','hold','outTime','gap','face','faceStart','faceTime','bpm','traceBeats','waveBeats','tracer','traceRun'];
const state={...structuredClone(DEFAULTS),...TRACE,edits:NO_EDITS,output:'normal'};
const suite=createSuite({no:'T-0005',title:'FacadeLines'}),{canvas,preview,toast}=suite;
const shots=createShots({ids:TIMING,length:cycleFrames,kf:()=>suite.kf});
let engine=null,local=0;
let WIDTH=1920,HEIGHT=1080,picture=null,backdrop=null,photo=null,sampleId='mansion',vector=null,art=null,busy=true;
let editing=false,tool='rect',draft=null,hover=null;
try{engine=createEngine({canvas,state,keyed:id=>!!suite.kf?.isAnimated(id),onLost(){suite.fail(Error('描画が中断されました。'))}})}catch(e){suite.fail(e)}
const locked=()=>{if(suite.busy()){toast('書き出しが終わってから操作してください');return true}return false};

// ---------- 線の取り出し ----------
let worker=null,job=0,traceTimer=0,pending=null,fitted=null; // fittedは、出力の大きさに合わせたSVGの線
const busyNote=preview.appendChild(h('div',{class:'fl-busy',role:'status',text:'線を取り出しています…'}));
try{
 worker=new Worker('./trace.js?v=20261228-2');
 worker.onerror=e=>{e.preventDefault?.();setBusy(false);toast('線の取り出しを開始できませんでした')};
 worker.onmessage=({data:m})=>{
  if(m.id!==job)return;
  if(m.error){setBusy(false);toast('線を取り出せませんでした：'+m.error);return}
  art=m;engine?.setArt(m.paths,m.faces,m.map,WIDTH,HEIGHT);engine?.setPhoto(backdropImage());setBusy(false);
  if(!m.paths.length)toast('線が見つかりませんでした。「細かさ」を上げるか、種類を変えてください');
  if(editing)drawEdit();
 };
}catch{toast('このブラウザでは線の取り出しを利用できません')}
function setBusy(v){busy=v;busyNote.hidden=!v;suite.redraw?.();suite.schedule?.()}
// 設定を続けて動かしたときは、最後の値だけを計算する
function retrace(wait=120){
 if(!worker||!picture)return;
 clearTimeout(traceTimer);setBusy(true);
 traceTimer=setTimeout(()=>{
  const s=state,m={id:++job,mode:s.traceMode,fit:s.fit,lines:s.lines,offset:s.offset,detail:s.detail,blur:s.blur,minLen:s.minLen,gap:s.closeGap,added:s.edits.added,erased:s.edits.erased,facesOff:s.edits.off,vector:fitted};
  if(pending){m.rect=pending;m.width=WIDTH;m.height=HEIGHT;const d=photo.getContext('2d').getImageData(0,0,WIDTH,HEIGHT).data.buffer;m.rgba=d;pending=null;worker.postMessage(m,[d])}
  else worker.postMessage(m);
 },wait);
}
// H.264で扱える大きさ（横4096・縦2304・約830万画素まで、偶数）に収める
function outputSize(){
 if(state.fit!=='image')return [1920,1080];
 const w=picture.width,h=picture.height,k=Math.min(1,4096/w,2304/h,Math.sqrt(3840*2160/(w*h)));return [w,h].map(v=>Math.max(64,Math.round(v*k/2)*2));
}
function place(){
 [WIDTH,HEIGHT]=outputSize();
 const k=Math[state.fit==='cover'?'max':'min'](WIDTH/picture.width,HEIGHT/picture.height),exact=state.fit==='image',w=exact?WIDTH:Math.round(picture.width*k),h=exact?HEIGHT:Math.round(picture.height*k),r={x:Math.round((WIDTH-w)/2),y:Math.round((HEIGHT-h)/2),w,h};
 photo=document.createElement('canvas');photo.width=edit.width=WIDTH;photo.height=edit.height=HEIGHT;const g=photo.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(picture,r.x,r.y,w,h);pending=r;fitted=vector&&vector.lines.map(l=>({closed:l.closed,pts:l.pts.map(p=>[r.x+p[0]*w/vector.width,r.y+p[1]*h/vector.height])}));
 art=null;suite.sizeChanged?.();retrace(0); // 新しい大きさの線が届くまで、前の絵は使わない
}
// 背景の写真は、出力の大きさに合わせて引き伸ばす（マスクと同じ範囲に補正した写真を想定）
function backdropImage(){
 if(!backdrop)return photo;
 const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;c.getContext('2d').drawImage(backdrop,0,0,WIDTH,HEIGHT);return c;
}
// 読み込んだ3枚（Black・Line・Nothing）のうち、どれから線を取り出すか
let pics={},from='black';
const KINDS={black:'Black（窓の形）',line:'Line（窓枠の線）',nothing:'Nothing（外枠）'};
function usePictures(next,sample=''){pics=next;sampleId=sample;if(!pics[from])from=['black','line','nothing'].find(k=>pics[k]);traceFrom(from)}
function traceFrom(k){
 from=k;const p=pics[k];picture=k==='black'&&!p.vector?combine(pics):k==='line'&&!p.vector&&pics.nothing?lineDrawing(p,pics.nothing):p;vector=p.vector||null;draft=null;showPictures();
 if(suite.kf){suite.edit({detail:TRACE.detail,traceMode:'auto',edits:NO_EDITS});void suite.seek(0)}
 place();
}
// Lineの画像は外側が黒い塗りなので、Nothingの形で抜いて、白地に黒の線画に直す（外形は細い線で残す）
function lineDrawing(line,nothing){
 const w=line.width,hh=line.height,c=document.createElement('canvas'),o=document.createElement('canvas');c.width=o.width=w;c.height=o.height=hh;const g=c.getContext('2d'),q=o.getContext('2d',{willReadFrequently:true});
 q.fillStyle='#fff';q.fillRect(0,0,w,hh);q.drawImage(nothing,0,0,w,hh);const d=q.getImageData(0,0,w,hh);for(let i=0;i<d.data.length;i+=4){const v=d.data[i]+d.data[i+1]+d.data[i+2];d.data[i]=d.data[i+1]=d.data[i+2]=0;d.data[i+3]=v<383?255:0}q.putImageData(d,0,0);
 g.fillStyle='#fff';g.fillRect(0,0,w,hh);g.drawImage(line,0,0);
 // 外側を白く塗り、その縁だけを黒い線にする
 const wide=document.createElement('canvas');wide.width=w;wide.height=hh;const k=wide.getContext('2d');for(let a=0;a<8;a++)k.drawImage(o,Math.round(Math.cos(a*Math.PI/4)*3),Math.round(Math.sin(a*Math.PI/4)*3));g.drawImage(wide,0,0);
 q.globalCompositeOperation='source-in';q.fillStyle='#fff';q.fillRect(0,0,w,hh);g.drawImage(o,0,0);return c;
}
async function readImage(file){
 if(!file||locked())return null;
 if(!file.type.startsWith('image/')){toast('画像ファイルを選んでください');return null}
 try{const bmp=await createImageBitmap(file),c=document.createElement('canvas'),k=Math.min(1,8192/Math.max(bmp.width,bmp.height));c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close();return c}
 catch{toast('この画像は読み込めませんでした');return null}
}
// SVGは線のまま読み込む。編集画面の下絵には、同じ線を描いた画像を使う
async function readBuilding(file){
 if(!(file.type==='image/svg+xml'||/\.svg$/i.test(file.name)))return readPicture(file);
 let v;try{v=await readSvg(await file.text())}catch(e){throw Object.assign(Error('svg'),{jp:'このSVGは読み込めませんでした：'+(e.message||e)})}
 if(!v.lines.length)throw Object.assign(Error('svg'),{jp:'このSVGには線がありません。文字や画像は、パスに変換してから書き出してください'});
 const k=Math.min(1,8192/Math.max(v.width,v.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(v.width*k));c.height=Math.max(1,Math.round(v.height*k));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.scale(k,k);g.lineWidth=2;
 for(const l of v.lines){g.beginPath();l.pts.forEach(p=>g.lineTo(p[0],p[1]));if(l.closed)g.closePath();g.stroke()}
 c.name=file.name;c.vector=v;return c;
}
async function loadBuilding(files,slot=''){
 if(locked())return;
 try{
  const {pics:next,photo:compare,warn}=await sortPictures(files,slot,sampleId?{}:pics,readBuilding);if(locked())return;
  if(Object.keys(next).length)usePictures(next);if(compare)setBackdrop(compare,compare.name);if(warn)toast(warn);
 }catch(e){console.warn(e);toast(e.message||'この画像は読み込めませんでした')}
}
function setBackdrop(c,name){backdrop=c;engine?.setPhoto(backdropImage());suite.edit({backMode:'image'});backName.textContent=name;backOff.hidden=false;suite.redraw();showPictures()}
async function loadBackdrop(file){const c=await readImage(file);if(c)setBackdrop(c,file.name)}
function removeBackdrop(){if(!backdrop||locked())return;backdrop=null;engine?.setPhoto(backdropImage());backName.textContent='';backOff.hidden=true;suite.edit(state.backMode==='image'?{backMode:'color'}:{});suite.redraw();showPictures();toast('背景の写真を外しました')}
const backOff=h('button',{type:'button',hidden:true,text:'外す',style:'width:100%;margin-top:4px',onclick:removeBackdrop});
const backFile=h('input',{type:'file',accept:'image/*',hidden:true,onchange(){void loadBackdrop(backFile.files[0]);backFile.value=''}});
const backName=h('p',{class:'v2-help'});
const kinds=Object.entries(KINDS).map(([k,t])=>{const b=h('button',{type:'button',text:t,onclick(){if(!locked()&&pics[k])traceFrom(k)}});b.dataset.kind=k;return b});
const pictures=createBuildingImages(suite,{load:loadBuilding,locked,compare:true,samples:Object.fromEntries(Object.entries(SAMPLES).map(([k,v])=>[k,v[0]])),sample:k=>usePictures(SAMPLES[k][1](),k),
 before:[h('p',{class:'v2-sub',text:'線を取り出す画像'}),h('div',{class:'v2-grid',style:'--cols:1'},...kinds)],use:'Illustratorで窓などを黒く塗ったBlackが、いちばんきれいに取り出せます。線画や写真1枚だけでも使えます。SVGは、パスを線のまま正確に読み込みます。'}),{found:count}=pictures;
function showPictures(){pictures.update(pics,{sample:sampleId,photo:backName.textContent});for(const b of kinds){b.disabled=!pics[b.dataset.kind];b.setAttribute('aria-pressed',String(b.dataset.kind===from))}}
suite.block('project','線の編集・保存',h('div',{class:'v2-grid',style:'--cols:2'},h('button',{type:'button',text:'線と面を編集（E）',onclick:()=>setEditing(!editing)}),h('button',{type:'button',text:'線をSVGで保存',onclick:saveSvg})),h('p',{class:'v2-help',text:'足りない窓を四角で描き足したり、いらない線を消したりできます。SVGはIllustratorなどで開けます。'}));
suite.block('project','背景の写真',h('button',{type:'button',text:'写真を選ぶ…',style:'width:100%',onclick:()=>backFile.click()}),backFile,backName,backOff,h('p',{class:'v2-help',text:'補正済みの建物写真を敷くと、投影したときの見え方を確認できます。書き出す前に「単色」へ戻してください。'}));
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();const l=[...(e.dataTransfer?.files||[])];if(l.length)void loadBuilding(l)});

// ---------- 線の編集（取り消しは、ほかの設定と同じ Ctrl＋Z） ----------
const TOOLS={rect:'四角を足す',poly:'線を足す',erase:'線を消す',face:'面のON/OFF'};
const edit=preview.appendChild(h('canvas',{class:'fl-edit',width:1920,height:1080,hidden:true,'aria-label':'線の編集画面'}));
const toolButtons=Object.entries(TOOLS).map(([k,t])=>h('button',{type:'button',text:t,onclick(){tool=k;draft=hover=null;drawEdit()}})),closeBtn=h('button',{type:'button',text:'線を確定',onclick:()=>endLine(false)}),undoBtn=h('button',{type:'button',text:'元に戻す',onclick:()=>undo()});
const bar=preview.appendChild(h('div',{class:'fl-bar',hidden:true},...toolButtons,closeBtn,undoBtn,h('button',{type:'button',text:'編集を終える','aria-pressed':'true',onclick:()=>setEditing(false)})));
const change=c=>{suite.edit({edits:{...state.edits,...c}});drawEdit()};
function setEditing(v){
 if(v&&(locked()||!art))return;
 editing=v;draft=null;hover=null;edit.hidden=bar.hidden=!v;suite.transport.stop();
 if(v){drawEdit();toast('ドラッグで囲んだ所に、四角い線が増えます')}suite.schedule();
}
function drawEdit(){
 const g=edit.getContext('2d');g.globalAlpha=1;g.fillStyle='#101011';g.fillRect(0,0,WIDTH,HEIGHT);g.globalAlpha=.55;g.drawImage(photo,0,0);g.globalAlpha=1;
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
 toolButtons.forEach((x,i)=>x.setAttribute('aria-pressed',String(Object.keys(TOOLS)[i]===tool)));closeBtn.hidden=tool!=='poly'||!draft||draft.length<2;
}
const box=(a,b)=>[[a[0],a[1]],[b[0],a[1]],[b[0],b[1]],[a[0],b[1]]];
function spot(e){
 const r=edit.getBoundingClientRect(),p=[(e.clientX-r.left)/r.width*WIDTH,(e.clientY-r.top)/r.height*HEIGHT].map((v,i)=>Math.min([WIDTH,HEIGHT][i]-1,Math.max(0,v)));
 if(tool==='poly'&&draft&&e.shiftKey){const a=draft.at(-1);if(Math.abs(p[0]-a[0])>Math.abs(p[1]-a[1]))p[1]=a[1];else p[0]=a[0]}
 return p;
}
function endLine(closed){const d=draft;draft=null;hover=null;if(d&&d.length>1)change({added:[...state.edits.added,{pts:d,closed:closed&&d.length>2}]});else drawEdit()}
edit.addEventListener('pointerdown',e=>{
 if(e.button)return;edit.setPointerCapture(e.pointerId);const p=spot(e);
 if(tool==='rect')draft=[p];
 else if(tool==='poly'){
  if(!draft)draft=[p];
  else if(draft.length>2&&Math.hypot(p[0]-draft[0][0],p[1]-draft[0][1])<20*WIDTH/1920)return endLine(true);
  else if(Math.hypot(p[0]-draft.at(-1)[0],p[1]-draft.at(-1)[1])<6)return endLine(false);
  else draft.push(p);
 }
 else if(tool==='erase')change({erased:[...state.edits.erased,p]});
 else change({off:[...state.edits.off,p]});
 drawEdit();
});
edit.addEventListener('pointermove',e=>{if(draft){hover=spot(e);drawEdit()}});
edit.addEventListener('pointerup',e=>{
 if(tool!=='rect'||!draft)return;
 const a=draft[0],b=spot(e);draft=null;hover=null;
 if(Math.abs(a[0]-b[0])>5&&Math.abs(a[1]-b[1])>5)change({added:[...state.edits.added,{pts:box(a,b),closed:true}]});else drawEdit();
});
edit.addEventListener('pointercancel',()=>{if(tool==='rect'){draft=null;hover=null;drawEdit()}});
function undo(){if(draft){draft.pop();if(!draft.length||tool==='rect')draft=null;hover=null;drawEdit()}else suite.kf.undo()}
addEventListener('keydown',e=>{
 if(!editing)return;const used=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'&&draft){used();undo()}
 else if(e.key==='Enter'&&draft&&e.target?.tagName!=='BUTTON'){used();endLine(false)}
 else if(e.key==='Escape'){used();if(draft){draft=null;hover=null;drawEdit()}else setEditing(false)}
},true);

// ---------- 光の出発点（書き出しには映らない） ----------
let grab=-1;
const dots=preview.appendChild(h('div',{class:'fl-points'}));
function drawPoints(){
 dots.hidden=editing||!tracing(state)||state.origin!=='points';if(grab>=0)return;dots.replaceChildren();if(dots.hidden)return;
 state.points.forEach((p,i)=>{
  const b=h('button',{type:'button',text:String(i+1),title:'光の出発点（ダブルクリックで消す）',style:`left:${p.x*100}%;top:${p.y*100}%`});
  b.onpointerdown=e=>{if(e.button||suite.busy())return;e.preventDefault();b.setPointerCapture(e.pointerId);grab=i};
  b.onpointermove=e=>{if(grab!==i)return;const q=place01(e);b.style.left=q.x*100+'%';b.style.top=q.y*100+'%';b.q=q};
  b.onpointerup=b.onpointercancel=()=>{if(grab!==i)return;grab=-1;if(b.q)suite.edit({points:state.points.map((o,k)=>k===i?b.q:o)})};
  b.ondblclick=()=>{if(!suite.busy())suite.edit({points:state.points.filter((_,k)=>k!==i)})};dots.append(b);
 });
}
const place01=e=>{const r=canvas.getBoundingClientRect(),c=v=>+Math.min(1,Math.max(0,v)).toFixed(4);return {x:c((e.clientX-r.left)/r.width),y:c((e.clientY-r.top)/r.height)}};
canvas.addEventListener('pointerdown',e=>{if(e.button||editing||suite.busy()||!tracing(state)||state.origin!=='points')return;if(state.points.length>=20){toast('20個まで置けます');return}suite.edit({points:[...state.points,place01(e)]})});
function routeNote(){
 const r=engine?.route();if(!r?.info)return '線の交わりとつながりを調べて、光の通り道を自動で作ります。「走らせる線」を「両方」にすると、道が増えます。';
 const {groups,odd,again}=r.info;return state.tracer==='stroke'?(groups>1?`${groups}個に分かれた線をつなぎ、`:'')+(odd<=2&&groups===1?'なぞり直しなしの一筆書きで描けます。':`全体の約${Math.max(1,Math.round(again*100))}%をなぞり直して、途切れずに描きます。`)+'「線をSVGで保存」では、描く順番どおりのパスになります（飛び移る所で分かれます）。':`${groups}個のまとまりを、${r.starts.length}か所からたどります。`;
}

function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function saveSvg(){
 if(!art?.paths.length){toast('保存できる線がありません');return}
 const strokes=state.tracer==='stroke'||state.tracer==='route'?engine.route()?.strokes:null,n=v=>+v.toFixed(2),d=strokes?strokes.map(l=>`<path d="M${l.map(p=>n(p[0])+' '+n(p[1])).join('L')}"/>`):art.paths.map(p=>{const q=[];for(let i=0;i<p.pts.length-(p.closed?2:0);i+=2)q.push(n(p.pts[i])+' '+n(p.pts[i+1]));return `<path d="M${q.join('L')}${p.closed?'Z':''}"/>`});
 save(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}"><g fill="none" stroke="#000" stroke-width="2">\n${d.join('\n')}\n</g></svg>`],{type:'image/svg+xml'}),`FacadeLines-${Date.now()}.svg`);
}

const styleIds=Object.keys(STYLES);
function random(){
 const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(styleIds),look=structuredClone(STYLES[id].look),t=pick(COLOR_THEMES);
 // タイプの持ち味が残るよう、使っている要素だけを増減する
 for(const k of ['inTime','outTime','width','head','headLen','pulse','pulseSpeed','pulseLen','pulseGap','faceTime','scanTime','scanWidth','beat','glow']){
  const [,,min,max,step]=RANGES[k];if(look[k])look[k]=+Math.min(max,Math.max(min,Math.round(look[k]*(.65+Math.random()*.8)/step)*step)).toFixed(3);
 }
 look.order=pick(Object.keys(CHOICES.order));if(look.tracer!=='off'){look.origin=pick(['bottom','top','left','right','center','sides','corners','random']);look.traceBeats=Math.max(2,Math.round(look.traceBeats*(.6+Math.random()*.9)));look.branch=look.branch<1?+(.15+Math.random()*.5).toFixed(2):1}look.scanDir=pick(Object.keys(DIR));look.colors=t[1].slice();look.faceColors=t[2];
 suite.edit({...look,style:id,seed:Math.floor(100000+Math.random()*900000)});toast(`「${STYLES[id].name}」をもとに作りました`);
}
// ---------- 設定の並び ----------
const choice=(id,label,extra)=>P.choice(id,label,CHOICES[id],extra),trace=(id,label,extra)=>P.choice(id,label,TRACE_CHOICES[id],{static:true,...extra});
const follow=tracing,free=s=>!tracing(s),mask=()=>art?.mode==='mask';
const WHEN={inTime:free,headLen:s=>s.head>0,faceStart:free,faceTime:free,waveBeats:s=>s.traceRun==='loop',keep:s=>s.traceRun==='once',originN:s=>s.origin==='random',branch:s=>s.tracer==='spread',routes:s=>s.tracer==='route',detour:s=>s.tracer==='route',pens:s=>s.tracer==='stroke',beat:s=>s.faceMotion!=='none',photoLight:s=>s.backMode==='image',stagger:free,scan:free,scanFace:free,scanTime:free,scanWidth:free,pulse:free,pulseSpeed:free,pulseLen:free,pulseGap:free};
const TRACED=new Set(['tempo','route','link']);
const place_=name=>Object.entries(RANGES).filter(([,r])=>r[0]===name).map(([id,[,label,min,max,step,format]])=>P.range(id,label,min,max,step,{format,when:s=>(!TRACED.has(name)||follow(s))&&(!WHEN[id]||WHEN[id](s)),...(TIMING.includes(id)?{hint:'キーを打つと、次に現れる回から変わります'}:{})}));
const traced=(id,label,[l,min,max,step,format],when)=>P.range(id,l,min,max,step,{format,static:true,when});
const help=(text,show=()=>true)=>{const p=h('p',{class:'v2-help'});return {el:h('div',{class:'v2-extra'},p),show,update(v){p.textContent=typeof text==='function'?text(v):text}}};
const TR={
 detail:['細かさ',0,100,1,String],blur:['ざらつきを抑える',.6,5,.1,f1],offset:['輪郭からの距離',0,40,.5,or0(px)],minLen:['短い線を省く',0,300,2,px],gap:['すき間をふさぐ（面を作る）',0,16,1,or0(px)]
};
suite.start({
 state,outputs:CHOICES.output,params:[P.data('style'),P.data('edits'),P.data('points',{static:false,label:'光の出発点'})],
 groups:[
  {id:'time',label:'時間',open:true,items:[...place_('time'),help(s=>{const f=follow(s),loops=f?s.traceRun==='loop':!s.inTime&&!s.outTime&&!s.gap&&!(s.face&&s.faceStart+s.faceTime);return `1回は ${f2(cycleFrames(s)/FPS)} 秒です。`+(loops?'この設定は、つなげて継ぎ目なくくり返せます。':'尺の間、現れて消えるまでをくり返します。')})]},
  {id:'color',label:'配色・背景',open:true,items:[P.colors('colors','線の色',6),choice('colorBy','線の色の付け方'),P.colors('faceColors','面の色',6),choice('backMode','背景'),P.color('background','背景色 (Background)',{presets:[...BACKGROUNDS,['設計図','#0B2A5B']],when:s=>s.backMode==='color'}),...place_('back'),choice('guard','黒い部分（窓など）',{when:mask,hint:'「黒いまま」なら、線のにじみも窓に掛かりません。面を光らせるタイプでは自動で外れます'})]},
  {id:'order',label:'順番・出方',open:true,items:[choice('order','現れる順番',{when:free}),...place_('order'),choice('inMode','線の現れ方',{when:free}),choice('outMode','消え方')]},
  {id:'line',label:'線',open:true,items:place_('line')},
  {id:'tracer',label:'経路をたどる光（トレーサー）',items:[choice('tracer','たどり方'),help(routeNote,follow),choice('traceRun','くり返し方',{when:follow}),choice('traceStep','進み方',{when:follow}),...place_('tempo'),choice('origin','光の出発点',{when:follow}),help('画面を押すと点が増えます。点はドラッグで動かし、ダブルクリックで消せます。「道順を探す」は、置いた順にたどります。',s=>follow(s)&&s.origin==='points'),...place_('route'),choice('bridge','離れた線のつなぎ方',{when:follow}),...place_('link')]},
  {id:'pulse',label:'線の上を走る光',items:[...place_('pulse'),help('トレーサーを使っている間は使えません。',follow)]},
  {id:'face',label:'面（窓・壁）',items:[...place_('face'),choice('faceMode','灯り方',{when:free}),choice('faceMotion','灯ったあとの動き'),...place_('motion')]},
  {id:'scan',label:'スキャンの光',items:[choice('scanDir','方向',{when:free}),...place_('scan'),help('トレーサーを使っている間は使えません。',follow)]},
  {id:'trace',label:'線の取り出し・出力サイズ',items:[trace('traceMode','絵の種類'),trace('lines','走らせる線',{when:mask,hint:'「壁の線」は、窓の縁の高さと位置で壁を横切り、黒い部分の手前で止まります'}),trace('fit','出力サイズ'),
   traced('detail','',TR.detail,()=>!mask()&&art?.mode!=='svg'),traced('blur','',TR.blur,()=>art?.mode==='photo'),traced('offset','',TR.offset,mask),traced('minLen','',TR.minLen),traced('closeGap','',TR.gap,()=>!mask())]},
  {id:'out',label:'出力・シード',items:[P.choice('output','出力する素材',CHOICES.output,{static:true}),help(s=>NOTES[s.output]),P.seed('seed','シード（ばらつき方）')]}
 ],
 samples:styleIds.map(k=>STYLES[k].look),
 rates:{pulseSpeed:'rate',scanTime:'period',beat:'period'},wraps:true,
 derive(v,f){shots.latch(v,f);return v},
 companion(c){
  if(c.backMode==='image'&&!backdrop&&art?.mode==='mask'){toast('「素材・プロジェクト」で、背景の写真を選んでください');suite.showLeft('project')}
  if('fit' in c&&c.fit!==state.fit&&[state.edits.added,state.edits.erased,state.edits.off].some(l=>l.length)){toast('位置が変わるため、線の編集を取り消しました');return {edits:NO_EDITS}}
  return {};
 },
 changed(keys){if(!picture)return;if(keys.includes('fit'))place();else if(keys.some(k=>k==='edits'||k in TRACE))retrace(keys.includes('edits')?0:120)},
 show(f){local=f-shots.start(f);engine.render(local)},
 alphaBlob(){const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;c.getContext('2d').putImageData(engine.transparentImage(local),0,0);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('PNGを生成できませんでした')),'image/png'))},
 ready:()=>!!engine&&!!art&&!busy&&!editing,size:()=>({width:WIDTH,height:HEIGHT}),resize(){},cycle:v=>cycleFrames(v),file:v=>`FacadeLines-${WIDTH}x${HEIGHT}-${v.style}-${v.output}-${v.seed}`,
 looksTitle:'動きのタイプ',looks:styleIds.map(id=>({id,label:STYLES[id].name,colors:STYLES[id].look.colors})),look:v=>v.style,pick:id=>suite.edit({...structuredClone(STYLES[id].look),style:id}),
 themes:COLOR_THEMES.map(([label,colors,faceColors])=>({label,colors,change:{colors,faceColors}})),random,reseed:true,
 reset:()=>{const s=state;return {...structuredClone(DEFAULTS),traceMode:s.traceMode,fit:s.fit,lines:s.lines,offset:s.offset,detail:s.detail,blur:s.blur,minLen:s.minLen,closeGap:s.closeGap,edits:s.edits}},
 favorites:{key:'facadelines_favorites_v1',max:12,label:(v,c)=>({text:STYLES[c.style].name,note:`${CHOICES.order[c.order]}・${f1(timing(c).total)}秒・シード ${c.seed}`,colors:c.colors}),read(v,c){for(const k of [...Object.keys(TRACE),'edits'])delete c[k];return {...c,style:Object.hasOwn(STYLES,String(c.style))?c.style:'trim'}}},
 keys(e){if(e.code==='KeyE'){setEditing(!editing);return true}return false},
 media:()=>[...(sampleId?[]:Object.values(pics).map(p=>p.name)),backName.textContent].filter(Boolean),
 refresh(){if(art&&engine)count.textContent=`線 ${art.paths.length} 本・面 ${engine.activeFaces().length}`;drawPoints()}
});
suite.wait=()=>!busy&&!!art;
usePictures(SAMPLES.mansion[1](),'mansion');
