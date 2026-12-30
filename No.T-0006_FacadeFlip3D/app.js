import {createSuite,P,h} from '../No.0000_Home/studio/suite.js?v=20261231-10';
import {analyze,inkRatio} from './building.js?v=20261228-5';
import {sampleBuilding,footage,testCard} from './samples.js?v=20261231-10';
import {TRANSITIONS,EASES,ORDERS,DIVS,buildScene} from './transitions.js?v=20261231-10';
import {FRAGS,MODES,POINT_MAX} from './demolish.js?v=20261231-10';
import {createEngine} from './engine.js?v=20261231-10';
import {bake,makeScript} from './aescript.js?v=20261231-10';
import {makeZip} from '../No.0000_Home/studio/zip.js?v=20261229-3';

const AE=document.body.dataset.mode==='ae',FPS=30;
const f1=v=>v.toFixed(1),f2=v=>v.toFixed(2),pct=v=>Math.round(v*100)+'%',sec=v=>f1(v)+' 秒',or0=(f,z='なし')=>v=>v?f(v):z;
const THEMES=[['白い光',['#FFFFFF']],['電球',['#FFE2A8','#FF9A3C']],['シアン',['#8FF6FF','#1F8BFF']],['ネオン',['#FF4FD8','#7A5CFF','#31E1FF']],['炎',['#FFF0B0','#FF7A1A','#FF2A2A']],['森',['#D8FF7A','#2ED68A']],['金',['#FFF3C9','#E8B64A']],['虹',['#FF4D4D','#FFD24D','#4DFF88','#4DC3FF','#B04DFF']]];
const CHOICES={
 div:DIVS,order:ORDERS,axis:{auto:'おすすめ',y:'横に回す',x:'縦に回す'},rev:{0:'標準の向き',1:'逆向き'},
 ease:Object.fromEntries(Object.entries(EASES).map(([k,v])=>[k,v[0]])),windows:{show:'映像を出す',black:'黒く抜く'},blur:{1:'なし',4:'標準',8:'なめらか'},
 mode:MODES,frag:FRAGS,hit:{on:'ぶつかる',off:'すり抜ける'},
 fit:{canvas:'画面全体',wall:'壁の範囲'},bStart:{cut:'切り替えの始まり',zero:'最初から'},
 ...(AE?{output:{normal:'完成イメージ',shade:'影',light:'光',matteB:'Bのマット',matteA:'Aのマット'}}:{})
};
const NOTES={
 normal:'今の設定での見え方の確認用です。書き出すと、プレビュー用の映像が入ったMP4になります。',
 shade:'白い模型の影です。AeでAやBの上に「乗算」で重ねます。ZIPにも入っています。',
 light:'縁とLineの光だけです。Aeで「加算」か「スクリーン」で重ねます。ZIPにも入っています。',
 matteB:'Bが見える範囲が白になります。Bのルミナンスマットに使います。切り抜くだけなので、映像自体は回転しません。',
 matteA:'Aが見える範囲が白になります。Aのルミナンスマットに使います。切り抜くだけなので、映像自体は回転しません。'
};
// id: [まとまり, 表示名, 最小, 最大, 刻み, 表示形式]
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
const ids=Object.keys(TRANSITIONS),state={id:'flip',...structuredClone(DEFAULTS),...TRANSITIONS.flip.look,manual:false,progress:0,output:'normal'};
const suite=createSuite({no:'T-0006',title:AE?'FacadeFlip 3D（Ae合成用版）':'FacadeFlip 3D（WEB完結版）',links:[AE?['WEB完結版を開く','./']:['Ae合成用版を開く','./ae.html']]}),{canvas,preview,toast}=suite;
let engine=null,scene=null,sceneKey='',b=null,busy=true,thumbs=[],tour=false,placing=false,pics=null,isSample=true,packing=false,layerTimer=0,begun=false,lastFrame=0;
const still=new URLSearchParams(location.search).has('still');
try{engine=createEngine({canvas,onLost(){suite.fail(Error('描画が中断されました。'))}})}catch(e){suite.fail(e)}
const locked=()=>{if(suite.busy()||packing){toast('書き出しが終わってから操作してください');return true}return false};

// ---------- 時間 ----------
const time=(s=state)=>{const at=f=>Math.min(1,Math.max(0,(f/FPS-s.pre)/s.dur)),first=Math.round(s.pre*FPS),end=Math.round((s.pre+s.dur)*FPS),total=Math.max(2,Math.round((s.pre+s.dur+s.post)*FPS));return {fps:FPS,at,first,last:Math.min(total-1,end),total}};
// 進み具合（0〜1）。「自分でキーを打つ」がONなら、その値をそのまま使う
const progress=f=>state.manual?suite.kf.value('progress',Math.min(suite.kf.duration-1,Math.max(0,Math.round(f)))):time().at(f);
const clipTime=(id,f)=>id==='A'?state.aIn+f/FPS:state.bIn+Math.max(0,f/FPS-(state.bStart==='cut'?state.pre:0));

// ---------- 切り替える映像 ----------
const clips={A:{},B:{}};
const area=()=>state.fit==='wall'?{x:b.wall.x0,y:b.wall.y0,w:b.wall.x1-b.wall.x0,h:b.wall.y1-b.wall.y0}:{x:0,y:0,w:b.W,h:b.H};
function upload(id){
 const c=clips[id];if(!b||!engine)return;
 if(c.video){if(c.video.readyState<2)return;engine.setClip(id,c.video,c.video.videoWidth,c.video.videoHeight,area());c.shown=c.video.currentTime}
 else{const p=c.image||(c.sample=c.sample||(AE?testCard:footage)(id,b));engine.setClip(id,p,p.width,p.height,c.image?area():{x:0,y:0,w:b.W,h:b.H})}
 suite.redraw?.();
}
function clipThumb(id){
 const c=clips[id],p=c.video||c.image||c.sample,g=c.canvas?.getContext('2d');if(!g||!p)return;
 const w=p.videoWidth||p.width,h=p.videoHeight||p.height;c.canvas.width=240;c.canvas.height=Math.max(30,Math.round(240*h/w));try{g.drawImage(p,0,0,c.canvas.width,c.canvas.height)}catch{}
 if(c.off)c.off.hidden=!(c.video||c.image);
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
 upload(id);clipThumb(id);queueThumbs();suite.redraw();suite.schedule();suite.edit({[id==='A'?'aIn':'bIn']:0});
}
// 外すと、見本の映像（Ae合成版ではテストカード）に戻る
function removeClip(id){const c=clips[id];if(!(c.video||c.image)||locked())return;dropClip(id);upload(id);clipThumb(id);queueThumbs();suite.redraw();suite.schedule();suite.edit({[id==='A'?'aIn':'bIn']:0});toast(`映像${id}を外しました`)}
const seekVideo=(v,t,patience)=>new Promise((res,rej)=>{
 t=Math.min(Math.max(0,v.duration-.02)||0,t+.002);if(!v.seeking&&Math.abs(v.currentTime-t)<.001&&v.readyState>=2){res();return}
 // 頭出しが終わっても、新しいコマが届くのは少し後のことがある。同じコマのままなら短い待ちで進む
 let over=false,sought=false,shown=!v.requestVideoFrameCallback,call=0,wait=0;
 const timer=setTimeout(()=>done(Error('動画の読み込みが止まりました。')),10000),done=e=>{if(over)return;over=true;clearTimeout(timer);clearTimeout(wait);if(call)v.cancelVideoFrameCallback(call);v.onseeked=v.onerror=null;e?rej(e):res()},both=()=>{if(sought&&shown)done()};
 // 再生中だった古いコマや、1つ前のコマの遅れた知らせは数えない
 const watch=()=>{call=v.requestVideoFrameCallback((_,m)=>{call=0;if(m.mediaTime>t+.001||t-m.mediaTime>.15||m.mediaTime===v.lastMedia)watch();else{v.lastMedia=m.mediaTime;shown=true;both()}})};if(!shown)watch();
 v.onseeked=()=>{sought=true;both();if(!over)wait=setTimeout(()=>done(),patience)};v.onerror=()=>done(Error('動画を読み込めませんでした。'));v.currentTime=t;
});
const videos=()=>['A','B'].filter(id=>clips[id].video);
// 書き出し・コマ送り用。そのコマに写る映像だけを、正確な時刻に合わせてから描く
async function prepare(f){
 if(!videos().length)return false;
 const T=progress(f);
 await Promise.all(videos().map(async id=>{
  const c=clips[id];if(id==='A'?T>=1:T<=0)return;const t=clipTime(id,f),running=!c.video.paused;c.video.pause();
  // 再生していた動画は、最初の頭出しで古いコマが残ることがあるため、1度別の時刻へ動かしてから合わせる
  if(running||c.fresh){c.fresh=false;await seekVideo(c.video,t+.15,300)}
  await seekVideo(c.video,t,80);upload(id,true);
 }));
}
// 再生中は止めずに流し、ずれたときだけ合わせる
function follow(f,playing){
 for(const id of videos()){
  const c=clips[id],v=c.video,t=clipTime(id,f),run=playing&&(id==='A'||state.bStart==='zero'||f/FPS>=state.pre)&&t<v.duration-.05;
  if(!run){if(!v.paused){v.pause();c.fresh=true}continue}
  if(!v.seeking&&Math.abs(v.currentTime-t)>.18)v.currentTime=t;if(v.paused)v.play().catch(()=>{});
  if(v.currentTime!==c.shown&&!v.seeking)upload(id);
 }
}

// ---------- 分け方・動き（設定が変わった時だけ作り直す） ----------
const DRAWN=new Set(['aIn','bIn','output','colors','side','dark','edge','edgeW','lineLight','glow','light','shadow','fog','spec','windows','blur','manual','progress','bStart','fit','pre','dur','post']);
const SHAPE=Object.keys(state).filter(k=>!DRAWN.has(k)),LIVE=['gravity','wind','air','drift','bounce','floor'];
function getScene(){
 const {kf}=suite,t=time(),physics=TRANSITIONS[state.id].physics,s={};let key='';
 // 破片は、切り替えの始まりの設定で割れて飛び出す。重力や風などは、飛んでいる途中のキーにも従う
 const from=physics&&!state.manual?kf.values(Math.min(kf.duration-1,t.first)):state;
 for(const k of SHAPE)s[k]=from[k];
 if(physics){
  const moving=LIVE.filter(k=>kf.isAnimated(k));
  if(moving.length&&!state.manual){key=JSON.stringify([state.pre,state.dur,moving.map(k=>kf.doc.tracks[k])]);const n=kf.duration-1;s.live=(k,p)=>moving.includes(k)?kf.value(k,Math.min(n,Math.round((state.pre+(s.mode==='build'?1-p:p)*state.dur)*FPS))):s[k]}
 }
 key=JSON.stringify(s)+key;
 if(key!==sceneKey||!scene){scene=buildScene(state.id,b,s);sceneKey=key}
 return scene;
}
function show(f,{hq}){
 const n=hq?Number(state.blur):1,times=n>1?Array.from({length:n},(_,i)=>{const d=((i+.5)/n-.5)*.5;if(!state.manual)return time().at(f+d);const p=progress(f),q=progress(f+Math.sign(d));return p+(q-p)*Math.abs(d)}):[progress(f)];
 engine.render(getScene(),state,times,state.output);
 if(tour&&suite.playing&&f<lastFrame)setTimeout(()=>{if(tour)choose(next(state.id))});lastFrame=f;
}

// ---------- 建物の画像 ----------
const SLOTS={black:['Black','窓などを塗った画像'],line:['Line','窓の細かい線'],nothing:['Nothing','外枠だけ']};
// H.264で扱える大きさ（横4096・縦2304・約830万画素まで、偶数）に収める
const outputSize=p=>{const k=Math.min(1,4096/p.width,2304/p.height,Math.sqrt(3840*2160/(p.width*p.height)));return [p.width,p.height].map(v=>Math.max(64,Math.round(v*k/2)*2))};
const busyNote=preview.appendChild(h('div',{class:'ff-busy',role:'status',text:'建物を読み取っています…'}));
function rebuild(){
 busy=true;busyNote.hidden=false;suite.transport?.stop();suite.schedule?.();
 return new Promise(done=>setTimeout(()=>{
  try{
   const main=pics.nothing||pics.black||pics.line,[W,H]=outputSize(main);b=analyze(pics,W,H);scene=null;engine?.setBuilding(b);
   for(const id of ['A','B']){delete clips[id].sample;upload(id);clipThumb(id)}
   const n=b.panes.reduce((s,p)=>s+(p.length?p.length+1:0),0);
   found.textContent=`読み取り結果：窓 ${b.windows.length}・区画 ${b.bays.length}・窓枠 ${n}`+(b.windows.length?'':'（窓が見つからないため、壁を均等に分けます）');
   for(const [k,s] of Object.entries(slotUI)){const p=pics[k],g=s.canvas.getContext('2d');s.canvas.width=180;s.canvas.height=Math.round(180*H/W);if(p)g.drawImage(p,0,0,s.canvas.width,s.canvas.height);s.label.textContent=p?(p.name||'見本'):'未読み込み'}
   sampleBtn.hidden=isSample;queueThumbs();
  }catch(e){suite.fail(e)}
  busy=false;busyNote.hidden=true;suite.sizeChanged();suite.reload();void suite.seek(0);suite.schedule();done();
 },30));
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
 pics=next;isSample=false;void rebuild();
}
function useSample(){pics=sampleBuilding();isSample=true;return rebuild()}
const slotUI={};let slotPick='',clipPick='A';
const pickFiles=h('input',{type:'file',accept:'image/*',multiple:true,hidden:true,async onchange(){const f=[...pickFiles.files];pickFiles.value='';if(f.length)await loadPictures(f,slotPick)}}),clipFile=h('input',{type:'file',accept:'video/*,image/*',hidden:true,onchange(){const f=clipFile.files[0];clipFile.value='';void loadClip(clipPick,f)}});
const slots=Object.entries(SLOTS).map(([k,[name,title]])=>{const c=h('canvas'),l=h('small');slotUI[k]={canvas:c,label:l};return h('button',{type:'button',title,onclick(){slotPick=k;pickFiles.multiple=false;pickFiles.click()}},c,name,l)});
const clipButtons=['A','B'].map(id=>{const c=h('canvas'),l=h('small'),e=h('button',{type:'button',class:'fc-clip',onclick(){clipPick=id;clipFile.click()}},c,id==='A'?'A：切り替え前':'B：切り替え後',l);
 e.addEventListener('drop',ev=>{ev.preventDefault();ev.stopPropagation();void loadClip(id,ev.dataTransfer?.files[0])});Object.assign(clips[id],{canvas:c,label:l});return e});
const clipOffs=['A','B'].map(id=>clips[id].off=h('button',{type:'button',hidden:true,text:`${id}を外す`,onclick:()=>removeClip(id)}));
const found=h('p',{class:'v2-help'}),sampleBtn=h('button',{type:'button',text:'見本の建物に戻す',style:'width:100%',onclick(){if(!locked())void useSample()}});
if(AE)suite.block('project','',h('details',{class:'ff-help'},h('summary',{text:'Aeでの使い方'}),...HELP()));
suite.block('project','建物の画像（3枚）',h('button',{type:'button',text:'Black・Line・Nothingをまとめて読み込む',style:'width:100%',onclick(){slotPick='';pickFiles.multiple=true;pickFiles.click()}}),pickFiles,h('div',{class:'fc-slots'},...slots),found,h('p',{class:'v2-help',text:'Black＝窓の位置で分割、Line＝窓枠と光の線、Nothing＝書き出す形。ドラッグ＆ドロップでも読み込めます。画像も映像も外部に送信されません。'}),sampleBtn);
suite.block('project',AE?'プレビュー用の映像（書き出しには入りません）':'切り替える映像',h('div',{class:'v2-grid',style:'--cols:2'},...clipButtons),h('div',{class:'v2-stack',style:'margin-top:4px'},...clipOffs),clipFile,h('p',{class:'v2-help',text:AE?'入れなくても作れます。本番の映像はAfter Effectsの中で差し替えます。':'H.264のMP4か、PNG・JPEGの静止画が使えます。ProResなどのMOVは、MP4に変換してから読み込んでください。'}));
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{
 e.preventDefault();const f=[...(e.dataTransfer?.files||[])],v=f.filter(x=>x.type.startsWith('video/')),p=f.filter(x=>x.type.startsWith('image/'));
 if(p.length)void loadPictures(p,'');if(v.length)void (async()=>{await loadClip(clips.A.video&&v.length===1?'B':'A',v[0]);if(v[1])await loadClip('B',v[1])})();
});


// ---------- 種類の一覧。絵は、読み込んだ建物で実際に描く ----------
const cards=Object.fromEntries(ids.map(id=>[id,h('canvas',{width:240,height:70})]));
function queueThumbs(){thumbs=ids.slice();requestAnimationFrame(drawThumb)}
function drawThumb(){
 if(!thumbs.length||!b||busy||suite.failed)return;if(suite.busy()||packing||suite.transport.busy){setTimeout(drawThumb,400);return}
 const id=thumbs.shift(),s={...state,...DEFAULTS,...TRANSITIONS[id].look,colors:state.colors,side:state.side,fit:state.fit,id,output:'normal'},c=cards[id],{x0,y0,x1,y1}=b.wall,w=x1-x0,hh=y1-y0;
 engine.render(buildScene(id,b,s),s,[id==='wireframe'?.36:.46]);c.width=240;c.height=Math.max(40,Math.min(150,Math.round(240*hh/w)));c.getContext('2d').drawImage(canvas,x0,y0,w,hh,0,0,c.width,c.height);suite.redraw();
 // 再生中は、動きを止めないように間を空けて描く
 if(thumbs.length)suite.playing?setTimeout(drawThumb,180):requestAnimationFrame(drawThumb);
}
const recommended=id=>({id,div:'auto',axis:'auto',...BASE,...structuredClone(TRANSITIONS[id].look)});
// タイプを変えると、順番・ずれ・長さはおすすめに戻る。光や視点などの設定は引き継ぐ
function choose(id){if(!TRANSITIONS[id].points)placing=false;suite.edit(recommended(id));if(tour)void suite.restart()}
const next=(id,n=1)=>ids[(ids.indexOf(id)+n+ids.length)%ids.length];
const tourBtn=h('button',{type:'button',text:'全種類を順に見る',style:'width:100%',onclick(){if(locked())return;tour=!tour;tourBtn.setAttribute('aria-pressed',String(tour));if(tour)void suite.restart()}});
suite.block('presets','',tourBtn);

// ---------- 衝撃点（画面の上に重ねるだけで、書き出しには映らない） ----------
let grabbed=-1;
const hits=preview.appendChild(h('div',{class:'ff-hits',hidden:true})),hitBtn=h('button',{type:'button',text:'画面を押して置く（I）',onclick(){if(!locked())togglePlacing()}}),hitClear=h('button',{type:'button',text:'おまかせに戻す',onclick(){if(!locked())suite.edit({points:[]})}}),hitNote=h('p',{class:'v2-help'});
const spot=e=>{const r=canvas.getBoundingClientRect(),v=(a,b)=>+Math.min(1,Math.max(0,a/b)).toFixed(4);return {x:v(e.clientX-r.left,r.width),y:v(e.clientY-r.top,r.height)}};
function drawHits(){
 const n=state.points.length;hits.hidden=!placing;hitNote.textContent=`衝撃点：${n?`${n} か所`:'おまかせ'}。置いた順に衝撃が起きます。点はドラッグで動かし、ダブルクリックで消せます。`;hitBtn.setAttribute('aria-pressed',String(placing));hitClear.disabled=!n;
 if(grabbed>=0)return;hits.replaceChildren();
 state.points.forEach((p,i)=>{
  const e=h('button',{type:'button',text:String(i+1),'aria-label':`衝撃点 ${i+1}`,style:`left:${p.x*100}%;top:${p.y*100}%`});let to=null;
  e.onpointerdown=v=>{v.stopPropagation();if(v.button||locked())return;v.preventDefault();e.setPointerCapture(v.pointerId);grabbed=i};
  e.onpointermove=v=>{if(grabbed!==i)return;to=spot(v);e.style.left=to.x*100+'%';e.style.top=to.y*100+'%'};
  e.onpointerup=e.onpointercancel=()=>{if(grabbed!==i)return;grabbed=-1;if(to)suite.edit({points:state.points.map((q,k)=>k===i?to:q)})};
  e.ondblclick=v=>{v.stopPropagation();if(!locked())suite.edit({points:state.points.filter((_,k)=>k!==i)})};hits.append(e);
 });
}
hits.onpointerdown=e=>{if(e.button||locked())return;if(state.points.length>=POINT_MAX){toast(`衝撃点は${POINT_MAX}か所までです`);return}suite.edit({points:[...state.points,spot(e)]})};
const togglePlacing=()=>{if(!TRANSITIONS[state.id].points){toast('衝撃点は「破壊」のタイプで使えます');return}placing=!placing;suite.schedule()};

const pickOne=a=>a[Math.floor(Math.random()*a.length)];
function random(){
 const id=pickOne(ids),t=TRANSITIONS[id];tour=false;
 suite.edit({id,axis:'auto',div:'auto',...BASE,...t.look,order:t.look.stagger?pickOne(Object.keys(ORDERS)):t.look.order,rev:Math.random()<.5?1:0,turns:Math.random()<.25?1:0,ease:pickOne(['normal','soft','sharp','over']),density:+(.7+Math.random()*.7).toFixed(2),colors:pickOne(THEMES)[1],seed:Math.floor(Math.random()*1e6)});void suite.restart();toast(`「${t.name}」をもとに作りました`);
}

// ---------- After Effects用の書き出し ----------
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)}
const script=()=>makeScript(getScene(),state,b,time(),{name:TRANSITIONS[state.id].name,bStart:state.bStart==='cut'?Math.round(state.pre*FPS):0}).text;
function maskData(){const {outside,black}=b.masks;return state.windows==='black'&&black?outside.map((v,i)=>Math.max(v,black[i])):outside}
function maskPng(){
 const c=document.createElement('canvas');c.width=b.W;c.height=b.H;const g=c.getContext('2d'),d=g.createImageData(b.W,b.H),m=maskData();
 for(let i=0;i<m.length;i++)d.data[i*4+3]=m[i];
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
// 位置や形を変える設定のキーは、Aeのスクリプトには書き出せない（切り替えの始まりの値を使う）
const baked=()=>[...SHAPE,'manual','progress'].filter(k=>suite.kf.isAnimated(k)).map(k=>suite.params.find(p=>p.id===k)?.label||k);
async function atStart(fn){const back=suite.frame;await suite.seek(Math.min(suite.kf.duration-1,time().first));try{return await fn()}finally{await suite.seek(back)}}
async function exportPackage(){
 if(locked()||busy||!b)return;
 if(state.manual||baked().length){toast('Ae用セットでは「進み具合」や形・動き・視点のキーを使えません。キーをOFFにしてから書き出してください');return}
 packing=true;tour=false;const dir=`FacadeFlip_${state.id}`,say=t=>{packBtn.textContent=t},name=packBtn.textContent;packBtn.disabled=true;suite.transport.stop();
 try{
  const files=[[`${dir}/FacadeFlip_build.jsx`,await atStart(script)],[`${dir}/readme.txt`,'\ufeff'+README().replace(/\n/g,'\r\n')],[`${dir}/mask.png`,await maskPng()]];
  say('影を書き出し中…（1/2）');files.push([`${dir}/shade.mp4`,await suite.film({output:'shade'})]);
  say('光を書き出し中…（2/2）');files.push([`${dir}/light.mp4`,await suite.film({output:'light'})]);
  save(await makeZip(files),`${dir}.zip`);suite.studio.setStatus('Ae用セット（ZIP）を保存しました。');toast('Ae用セット（ZIP）を保存しました');
 }catch(e){suite.studio.setStatus('Ae用セットを書き出せませんでした：'+(e.message||e));toast('Ae用セットを書き出せませんでした')}
 packing=false;packBtn.disabled=false;say(name);suite.schedule();
}
const packBtn=h('button',{type:'button',class:'main',text:'Ae用セットを書き出す（ZIP）',style:'width:100%',onclick:()=>void exportPackage()}),layers=h('p',{class:'v2-help'});
if(AE)suite.block('project','After Effectsへ書き出す',h('div',{class:'v2-stack'},packBtn,h('button',{type:'button',text:'スクリプト（.jsx）だけ保存',onclick(){if(!locked()&&b)void atStart(()=>save(new Blob([script()],{type:'text/plain'}),`FacadeFlip_${state.id}.jsx`))}})),layers);
function HELP(){
 const list=(tag,rows)=>h(tag,{},...rows.map(t=>h('li',{text:t})));
 return [h('h3',{text:'1. ブラウザで書き出す（パソコンのChrome）'}),list('ol',['下のボタンから、Black・Line・Nothingをまとめて読み込みます。','トランジションを選びます。最初は軽い「キューブ回転」がおすすめです。','「Ae用セットを書き出す（ZIP）」を押します。終わるまで、このタブを表示したままにします。','ZIPをすべて展開します。中のファイルは同じフォルダに置いたままにします。']),
  h('h3',{text:'2. Aeで組み立てる'}),list('ol',['切り替え前（A）と切り替え後（B）の映像を、先にプロジェクトへ読み込みます。','「ファイル＞スクリプト＞スクリプトファイルを実行」で、FacadeFlip_build.jsx を選びます。','AとBの映像を選び、「作成」を押します。','影・光・外枠マスクまで重なった「FacadeFlip_完成」コンポができます。']),
  h('h3',{text:'3. 本編で使う'}),list('ul',['「FacadeFlip_完成」を、本編のコンポのタイムラインに置きます。','Aは映像の先頭から使われます。途中から使うときは、「A_切り替え前」の中でレイヤーを前にずらします。','映像を替えるときは、「A_切り替え前」「B_切り替え後」の中身を入れ替えます。','長さや動きは、ここで変えて書き出し直します。Aeでキーフレームを直すと、影と光がずれます。','この画面で光・色・影の強さに打ったキーは、影と光の映像に入ります。形・動き・視点のキーはAeには渡せません。'])];
}

// ---------- 設定の並び ----------
const FIXED=new Set(['aIn','bIn','pre','dur','post']),physics=s=>!!TRANSITIONS[s.id].physics,THROWN=new Set(['crack','gap','power','spin','slow']);
const place=(name,when)=>Object.entries(RANGES).filter(([,r])=>r[0]===name).map(([id,[,label,min,max,step,format]])=>P.range(id,label,min,max,step,{format,when:id==='aIn'?()=>!!clips.A.video:id==='bIn'?()=>!!clips.B.video:when,...(FIXED.has(id)?{static:true}:{}),...(THROWN.has(id)?{hint:'切り替えが始まる時の値で、割れて飛び出します'}:{})}));
const choice=(id,label,extra)=>P.choice(id,label,CHOICES[id],extra);
const help=(text,show=()=>true)=>{const p=h('p',{class:'v2-help'});return {el:h('div',{class:'v2-extra'},p),show,update(v){p.textContent=typeof text==='function'?text(v):text}}};
suite.start({
 state,outputs:AE?CHOICES.output:undefined,
 params:AE?[]:[P.data('output')],
 groups:[
  {id:'time',label:'切り替えの時間',open:true,items:[P.choice('id','種類',ids.map(i=>[i,TRANSITIONS[i].name]),{static:true}),help(s=>TRANSITIONS[s.id].note),...place('time'),P.toggle('manual','進み具合に自分でキーを打つ',{static:true}),P.range('progress','進み具合',0,1,.001,{format:pct,when:s=>s.manual,hint:'0%がA、100%がB。途中で止めたり、逆に戻したりできます'}),
   help('下のタイムラインで「進み具合」にキーを打つと、好きな速さで動かせます。0%から100%へ2つ打つのが基本です。',s=>s.manual),choice('ease','動きの緩急')]},
  {id:'move',label:'順番・回り方',open:true,items:[choice('div','分け方',{when:s=>!!TRANSITIONS[s.id].div}),choice('order','動く順番'),choice('axis','回す軸'),choice('rev','回す向き'),...place('move')]},
  {id:'break',label:'破壊の設定',items:[{el:h('div',{class:'v2-extra'},h('div',{class:'v2-grid',style:'--cols:2'},hitBtn,hitClear),hitNote),show:s=>!!TRANSITIONS[s.id].points},choice('mode','壊れ方',{when:physics}),choice('frag','破片の形',{when:physics}),choice('hit','破片どうしの衝突',{when:physics}),...place('break',physics),P.data('points',{static:false,label:'衝撃点'}),help('「破壊」の種類を選ぶと使えます。',s=>!TRANSITIONS[s.id].points)]},
  {id:'space',label:'立体感・視点',open:true,items:[...place('space'),...place('shade'),P.color('side','側面の色',{presets:[['石','#3A3F4A'],['白','#D8DADF'],['黒','#000000']]})]},
  {id:'glow',label:'光の線',open:true,items:[P.colors('colors','光の色（動く順に変わる）',6),...place('glow')]},
  {id:'clip',label:'映像の敷き方',items:[...place('clip'),choice('fit','映像を敷く範囲',{static:true}),choice('bStart','Bの再生を始める時',{static:true})]},
  {id:'final',label:'仕上げ・出力',items:[choice('windows','窓の部分（Black）'),P.choice('blur','モーションブラー',CHOICES.blur,{static:true,hint:'書き出すときだけ掛かります'}),...(AE?[P.choice('output','出力する素材',CHOICES.output,{static:true}),help(s=>NOTES[s.output])]:[]),P.seed('seed','シード（割れ方・ばらつき方）')]}
 ],
 samples:ids.map(i=>TRANSITIONS[i].look),
 companion(c){
  const keys=Object.keys(c);if(keys.length===1&&c.id&&c.id!==state.id)return recommended(c.id);
  if(c.manual===true&&!suite.kf.isAnimated('progress'))queueMicrotask(()=>{const t=time(),{kf}=suite;kf.addKeys(['progress'],t.first);kf.edit({progress:0},t.first);kf.edit({progress:1},Math.min(kf.duration-1,t.last))});
  return {};
 },
 changed(keys){if(keys.includes('fit')&&b)for(const id of ['A','B'])upload(id)},
 show,prepare,follow,ready:()=>!!engine&&!!b&&!busy,
 size:()=>b?{width:b.W,height:b.H}:{width:1920,height:1080},resize(){},quality:2.5,cycle:v=>time(v).total,file:v=>`FacadeFlip-${v.id}-${b?.W}x${b?.H}`,
 // 建物の外（と、黒く抜いた窓）を透明にする
 alphaBlob(){const c=document.createElement('canvas');c.width=b.W;c.height=b.H;const g=c.getContext('2d'),d=g.createImageData(b.W,b.H),m=maskData();for(let i=0;i<m.length;i++)d.data[i*4+3]=255-m[i];g.putImageData(d,0,0);g.globalCompositeOperation='source-in';g.drawImage(canvas,0,0);return new Promise((ok,no)=>c.toBlob(v=>v?ok(v):no(Error('PNGを生成できませんでした。')),'image/png'))},
 looksTitle:`3Dトランジション（${ids.length}種類）`,looks:ids.map(id=>({id,label:TRANSITIONS[id].name,hint:TRANSITIONS[id].note,group:TRANSITIONS[id].group,node:cards[id]})),look:v=>v.id,pick(id){tour=false;tourBtn.setAttribute('aria-pressed','false');choose(id)},
 themes:THEMES.map(([label,colors])=>({label,colors,change:{colors}})),random,reseed:true,reset:()=>({...structuredClone(DEFAULTS),...TRANSITIONS[state.id].look,id:state.id,manual:false,progress:0}),
 favorites:{key:'facadeflip_favorites_v1',max:12,label:(v,c)=>({text:TRANSITIONS[c.id].name,note:`${ORDERS[c.order]}・${f1(c.dur)}秒`,colors:c.colors}),read(v,c){const {aIn,bIn,...r}=c;return {...r,id:Object.hasOwn(TRANSITIONS,String(c.id))?c.id:'flip'}}},
 keys(e){if(e.code==='KeyI'){togglePlacing();return true}return false},
 media:()=>[...(isSample?[]:Object.values(pics).map(p=>p.name)),clips.A.name,clips.B.name].filter(Boolean),
 refresh(v){
  if(!TRANSITIONS[v.id].points)placing=false;drawHits();if(!AE||!b)return;
  const keyed=baked();suite.warn(v.manual||keyed.length?`Ae用セットには、${[...(v.manual?['進み具合']:[]),...keyed].slice(0,4).join('・')} のキーを渡せません。`:'');
  clearTimeout(layerTimer);layerTimer=setTimeout(()=>{if(suite.playing||suite.busy()||packing||busy)return;const n=bake(getScene(),state,b,time()).length;layers.textContent=`この設定では、Aeの3Dレイヤーが ${n} 枚できます。`+(n>400?'枚数が多く、作成と再生が重くなります。「分割の細かさ」を下げるか「板の厚み」を0にすると減ります。':'')},300);
 }
});
suite.wait=()=>!busy&&!!b;
void useSample().then(()=>{if(still)return;if(begun||suite.failed)return;begun=true;void suite.transport.play()});
