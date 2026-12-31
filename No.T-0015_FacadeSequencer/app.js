import {createTool,download,h,f1,f2,pct,sec,or0} from './kit.js?v=20261231-13';
import {sanitize} from '../No.0000_Home/studio/suite.js?v=20261231-13';
import {ORDERS} from './building.js?v=20261231-13';
import {createEngine} from './engine.js?v=20261231-13';
import {analyzeAudio} from './audio.js?v=20261231-13';
import {createSequence} from './timeline.js?v=20261231-13';
import {CLIP,PATTERNS,TARGETS,FILLS,PARTS,RATES,REACTS,BLENDS,COLOR_BY,ROWS,duration} from './pattern.js?v=20261231-13';
import {DEFAULTS,STYLES,THEMES,makeClip} from './looks.js?v=20261231-13';

// 右の設定欄とタイムラインは、選んでいるクリップのもの。値は設定（kf）側にあり、ほかのクリップの値とキーは
// clips[i] の中（keys:{設定:[{frame,value,ease}]}）にしまっておく。選び直す時に、まとめて入れ替える
const FIELDS=Object.keys(CLIP).filter(k=>!['t','d','row'].includes(k)),MAX=60,pick=a=>a[Math.floor(Math.random()*a.length)];
let tool,kf,engine,seq,ordering=false,audio=null;
const help=text=>h('p',{class:'v2-help',text}),row=(...b)=>h('div',{class:'v2-grid',style:`--cols:${b.length}`},...b.map(([text,onclick])=>h('button',{type:'button',text,onclick})));
const nextLength=c=>{const now=kf.values(0),a=Math.round(duration(now)*30),b=Math.round(duration({...now,...c})*30);return a!==b&&kf.duration===a?b:0};
let audioText='BPMを自動で見積もり、周波数に合わせて光らせます。音声は外部に送信されません。MP4に音は入りません。',audioNote=null;
const is=(...k)=>s=>s.sel>=0&&k.includes(s.kind),any=s=>s.sel>=0,timed=s=>any(s)&&!['hold','eq'].includes(s.kind);
const centered=s=>any(s)&&(s.kind==='ripple'||['center','edges','spiral'].includes(s.order)&&timed(s)&&!['flash','check','random','twinkle'].includes(s.kind));

createTool({
 no:'T-0015',name:'FacadeSequencer',title:'Facade Sequencer',duration,defaults:{...DEFAULTS,sel:0},styles:STYLES,themes:THEMES,styleTitle:'演出の見本',alpha:true,
 fixed:['bpm','beats','audioStart','snap','idSet'],
 engine:o=>engine=createEngine(o),
 media:{tex:{label:'写真・動画',note:'「塗り方」で写真・動画を選ぶと、領域の形に映します。まとめて読み込むとき、名前にCompareがあれば自動でここに入ります。',onclear:s=>{if(s.base==='photo')s.base='none'}}},
 ranges:{
  bpm:['BPM',60,200,.5,String],beats:['全体の長さ',4,256,4,v=>`${v/4} 小節（${v} 拍）`],tile:['タイルの細かさ',3,24,1,v=>'高さを '+v+' 分割'],audioStart:['音声の始まり',0,60,.01,v=>f2(v)+' 秒から'],
  spread:['波の数・ずれの大きさ',0,4,.05,f2,is('chase','wave','ripple')],attack:['立ち上がり',0,.5,.01,or0(pct,'すぐ'),s=>timed(s)&&!['bounce','wave','stack'].includes(s.kind)],release:['光の残り',0,1,.01,or0(pct,'すぐ消える'),s=>timed(s)&&!['build','drain','inout','stack'].includes(s.kind)],density:['光る割合',.05,1,.05,pct,is('random','twinkle')],
  ox:['広がりの中心（左右）',0,1,.01,pct,centered],oy:['広がりの中心（上下）',0,1,.01,pct,centered],
  detail:['太さ・細かさ',0,1,.01,pct,s=>any(s)&&['outline','blinds','room','pixels','fade','noise'].includes(s.fill)],level:['明るさ',0,2,.05,pct,any],fadeIn:['だんだん明るく',0,16,.5,or0(v=>v+' 拍'),any],fadeOut:['だんだん暗く',0,16,.5,or0(v=>v+' 拍'),any],
  backLight:['写真の明るさ',.02,1.2,.02,pct,s=>s.base==='photo'],lineLight:['Lineの明るさ',0,1,.02,or0(pct)],glow:['にじみ（グロー）',0,2.5,.05,or0(f2)]
 },
 choices:{
  snap:['クリップを置く細かさ',{'1.0':'1拍','0.5':'1/2拍','0.25':'1/4拍'},3],
  target:['光らせる領域',TARGETS,3,'',any],part:['範囲',PARTS,3,'',any],kind:['動き',PATTERNS,3,'',any],order:['順番',{...ORDERS,custom:'自分で決める'},4,'「自分で決める」は、「順番を決める」で画面の領域を押した順に光ります。',s=>any(s)&&!['flash','check','random','twinkle','eq','hold','ripple'].includes(s.kind)],rate:['1回の長さ',RATES,4,'',timed],
  react:['音への反応',REACTS,5,'音声がないときは、拍に合わせた仮の音で動きます。',any],fill:['塗り方',FILLS,3,'',any],colorBy:['色の変わり方',COLOR_BY,3,'',s=>any(s)&&!['media','each'].includes(s.fill)],blend:['下の段との重なり',BLENDS,3,'シーケンスの下の段ほど手前に重なります。',any],
  base:['壁',{none:'黒（投影用）',color:'色',photo:'写真'},3],idSet:['番号を付ける領域',TARGETS,3]
 },
 colors:{colors:['光の色',{},s=>any(s)&&!['media','each'].includes(s.fill)],wallColor:['壁の色',{},s=>s.base==='color'],winColor:['窓の色',{},s=>s.base==='color']},
 play:['r:bpm','r:beats','r:audioStart','c:snap'],panels:[['音声（光らせる音）',audioUI]],
 sections:[
  ['選んだクリップ',[none,'c:target','c:part','c:kind','c:rate','c:order',orderUI,'r:ox','r:oy','r:spread','r:attack','r:release','r:density','c:react']],
  ['クリップの見た目',['c:fill','r:detail','themes:','p:colors',spreadColors,'c:colorBy','r:level','r:fadeIn','r:fadeOut','c:blend','m:tex']],
  ['全体の見た目',['r:tile','c:base','col:wallColor','col:winColor','r:backLight','r:lineLight','r:glow']],
  ['領域の番号（ID）',['c:idSet',idUI]]
 ],
 outputs:{normal:'完成',light:'光だけ',matte:'光のマット',ids:'領域の番号の色分け',windows:'窓のマット'},
 notes:{normal:'壁の色や写真も含みます。壁を黒にすると、投影にそのまま使えます。',light:'黒背景に光だけです。Aeで「加算」か「スクリーン」で重ねます。',matte:'光っている所が白です。別の映像をルミナンスマットで切り抜けます。',ids:'「番号を付ける領域」ごとに違う色です。色で選んでマスクを作れます。',windows:'窓が白です。'},
 handles(s){
  if(ordering&&any(s)){
   const set=engine.setOf(s.target,s.tile),order=s.custom[s.target]||[];if(set.items.length>400)return [];
   return set.items.map((r,i)=>{const n=order.indexOf(i);return {at:[r.cx/tool.b.W,r.cy/tool.b.H],label:n<0?'・':String(n+1),color:n<0?'#777':'#ffd27a',title:`ID ${i+1}`,move(){}}});
  }
  const b=tool?.b;return centered(s)&&b?[{label:'中心',color:'#8ff6ff',title:'広がりの中心',at:[(b.wall.x0+s.ox*b.w)/b.W,(b.wall.y0+s.oy*b.h)/b.H],move(p){const c=(v,o,n)=>+Math.min(1,Math.max(0,(v-o)/n)).toFixed(3);tool.set({ox:c(p[0]*b.W,b.wall.x0,b.w),oy:c(p[1]*b.H,b.wall.y0,b.h)})}}]:[];
 },
 onStage(p){if(ordering){const i=regionAt(p);if(i>=0)toggle(i)}},
 onFrame(f,playing){if(!kf)return;seq.head(f%tool.total()/30*tool.state.bpm/60);followAudio(f,playing)},
 onRefresh(s){if(!kf)return;seq.render();if(ordering&&(!any(s)||s.order!=='custom')){ordering=false;setTimeout(()=>tool.refresh())}document.querySelector('.fc-layer').classList.toggle('sq-order',ordering)},
 onBuilding(b,keep){if(!keep&&kf&&Object.keys(kf.doc.base.custom).length)tool.set({custom:{}})},
 onKey(e){
  if(e.code==='KeyB')add();else if(e.code==='KeyD')duplicate();else if(e.code==='Delete'||e.code==='Backspace')del();else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();tool.suite.transport.stop();tool.seekTo(tool.frame+(e.code==='ArrowLeft'?-1:1))}else return false;return true;
 },
 onDrop(files){const f=files.find(x=>x.type.startsWith('audio/'));if(f)void loadAudio(f)},
 mediaNames:()=>audio?[audio.name]:[],
 // 見本・お気に入りなど、クリップの並びごと変わる編集は、前のクリップのキーを残さずに入れ替える
 intercept(c){
  if(!c.clips)return false;const clean=checkClips(c.clips,c.beats||kf.doc.base.beats);
  kf.update(d=>{const base={};for(const [id,v] of Object.entries(c)){const p=kf.map.get(id),x=p&&sanitize(p,v);if(x!==undefined)base[id]=x}const tracks={...d.tracks};for(const id in tracks)if(id in base||FIELDS.includes(id))delete tracks[id];return load({base:{...d.base,...base},tracks},clean,0)},null,nextLength(c));return true;
 },
 // クリップごとの値を、そのフレームのものにする
 derive(v,f){
  const list=v.clips.filter(c=>c.t<v.beats);v.clips=list.map((c,i)=>{const o={...c,...(i===v.sel?Object.fromEntries(FIELDS.map(k=>[k,v[k]])):Object.fromEntries(Object.entries(c.keys||{}).map(([k,l])=>[k,kf.valueOf(k,l,f)])))};o.d=Math.min(o.d,v.beats-o.t);return o});
  return v;
 },
 clean(it,out){
  if(Array.isArray(it.clips))out.clips=checkClips(it.clips,Number.isFinite(it.beats)?it.beats:32);
  out.custom={};for(const [k,v] of Object.entries(it.custom||{}))if(Object.hasOwn(TARGETS,k)&&Array.isArray(v))out.custom[k]=v.filter(Number.isInteger).slice(0,2000);
 },
 normalize(s){s.beats=Math.round(s.beats/4)*4},
 random(){ // 4つの場面を、似合う組み合わせから選んでつなぐ
  const cols=pick(THEMES)[1].colors,alt=pick(THEMES)[1].colors,orders=Object.keys(ORDERS),clips=[],mk=(t,d,row,kind,target,o={})=>clips.push(makeClip({t,d,row,kind,target,order:pick(orders),colors:cols,...o}));
  for(let i=0;i<4;i++){const t=i*8,k=pick(['chase','wave','inout','check','random','ripple','bounce','stack']);mk(t,8,0,k,'windows',{rate:k==='stack'?'clip':pick(['1.0','2.0','4.0']),fill:pick(['flat','flat','up','outline','iris','blinds']),colorBy:pick(['order','cycle','random'])});if(Math.random()<.75)mk(t,8,1,pick(['chase','wave','ripple','build']),pick(['piers','bays','floors','cols','tiles']),{rate:pick(['2.0','4.0','8.0']),colors:alt,level:.6,fill:pick(['flat','fade','side'])});if(Math.random()<.6)mk(t+4,4,2,pick(['chase','flash','bounce']),'lines',{rate:pick(['1.0','2.0']),level:.8})}
  mk(28,4,3,'flash','whole',{rate:'4.0',colors:['#FFFFFF'],release:.5});return {...structuredClone(DEFAULTS),style:tool.state.style,bpm:pick([100,110,120,128,136]),beats:32,tile:pick([6,9,14]),clips};
 },
 // 下のパネルに「シーケンス」のタブを足す
 setup(suite){
  seq=createSequence(h,{read:()=>{const v=kf.values(suite.frame);return {beats:v.beats,snap:Number(v.snap),sel:v.sel,clips:v.clips.map((c,i)=>i===v.sel?{...c,...Object.fromEntries(FIELDS.map(k=>[k,v[k]])),keys:Object.fromEntries(FIELDS.filter(k=>kf.isAnimated(k)).map(k=>[k,1]))}:c)}},
   select,move:moveClip,seek:beat=>tool.seekTo(beat*60/tool.state.bpm*30),locked:()=>suite.busy(),add,duplicate,remove:del});
  const time=document.getElementById('time');time.querySelector('.v2-tabs').prepend(h('button',{type:'button',role:'tab','data-tab':'seq',text:'シーケンス：クリップ'}));
  time.append(h('div',{'data-pane':'seq',class:'v2-panel',style:'flex:1;min-height:0'},seq.el));
 },
 init(t){
  tool=t;kf=t.suite.kf;kf.map.get('clips').check=l=>Array.isArray(l)?checkClips(l,256):undefined;
  // 順番を決めている間は、なぞった領域を順に加える
  const c=t.suite.canvas;let trail=-1;c.addEventListener('pointerdown',e=>{if(ordering){trail=regionAt(t.spot(e));c.setPointerCapture(e.pointerId)}});c.addEventListener('pointermove',e=>{if(!ordering||!c.hasPointerCapture(e.pointerId))return;const i=regionAt(t.spot(e));if(i>=0&&i!==trail){trail=i;const l=t.state.custom[t.state.target]||[];if(!l.includes(i))toggle(i)}});
 }
});

function regionAt([x,y]){const b=tool.b,s=tool.state,set=engine.setOf(s.target,s.tile);if(x<0||y<0||x>=1||y>=1)return -1;return set.id[Math.floor(y*b.H)*b.W+Math.floor(x*b.W)]-1}
function toggle(i){if(tool.locked())return;const s=tool.state,l=s.custom[s.target]||[],k=l.indexOf(i);tool.set({custom:{...s.custom,[s.target]:k<0?[...l,i]:l.filter(v=>v!==i)}})}
// 壊れた・古いデータでも、使える値だけのクリップにする
function checkClips(list,beats){
 const lim=(v,a,z,x)=>Number.isFinite(v)?Math.min(z,Math.max(a,v)):x;
 return list.slice(0,MAX).filter(c=>c&&typeof c==='object').map(c=>{
  const o=makeClip({t:lim(c.t,0,beats-.25,0),d:lim(c.d,.25,256,4),row:Math.round(lim(c.row,0,ROWS-1,0))}),keys={};o.d=Math.min(o.d,Math.max(.25,beats-o.t));
  for(const k of FIELDS){const p=kf.map.get(k),x=c[k]===undefined?undefined:sanitize(p,c[k]);if(x!==undefined)o[k]=x;
   const l=Array.isArray(c.keys?.[k])?c.keys[k].map(q=>({frame:Math.round(q?.frame),value:sanitize(p,q?.value),ease:['linear','inout','in','out'].includes(q?.ease)?q.ease:'linear'})).filter(q=>q.frame>=0&&q.value!==undefined).sort((a,b)=>a.frame-b.frame):[];if(l.length)keys[k]=l}
  if(Object.keys(keys).length)o.keys=keys;return o;
 });
}
// ---------- クリップの操作 ----------
// 今の値とキーを、選んでいるクリップにしまった一覧を返す
function stored(d){const {clips,sel}=d.base;return clips.map((c,i)=>{if(i!==sel)return c;const {keys,...o}=c,now=Object.fromEntries(FIELDS.filter(k=>d.tracks[k]).map(k=>[k,d.tracks[k]]));for(const k of FIELDS)o[k]=d.base[k];if(Object.keys(now).length)o.keys=now;return o})}
// i番目のクリップの値とキーを、設定欄に出す
function load(d,clips,i){const base={...d.base,clips,sel:clips[i]?i:-1},tracks={...d.tracks},c=clips[i];for(const k of FIELDS){delete tracks[k];if(c){base[k]=c[k];if(c.keys?.[k]?.length)tracks[k]=c.keys[k]}}return {base,tracks}}
function select(i){if(i!==kf.doc.base.sel)kf.update(d=>load(d,stored(d),i),'select')}
function change(f){if(tool.locked())return;kf.update(d=>{const r=f(stored(d));return r?load(d,r[0],r[1]):{}})}
function moveClip({i,from,tag},c){kf.update(d=>{
 const list=stored(d),old=from[i],o={...list[i],...c},shift=c.t===undefined?0:Math.round((c.t-list[i].t)*60/d.base.bpm*30);if(!old)return {};
 if(shift&&o.keys)o.keys=Object.fromEntries(Object.entries(o.keys).map(([k,l])=>[k,l.map(q=>({...q,frame:Math.max(0,q.frame+shift)}))]));return load(d,list.map((x,j)=>j===i?o:x),i)},tag)}
function add(){
 change(l=>{
  if(l.length>=MAX){tool.toast(`クリップは${MAX}個までです`);return null}const {bpm,beats}=kf.doc.base,beat=Math.floor(tool.frame/30*bpm/60/4)*4,t=Math.min(beat,beats-4),d=Math.min(8,beats-t),busy=r=>l.some(c=>c.row===r&&c.t<t+d&&c.t+c.d>t);let row=0;while(row<ROWS-1&&busy(row))row++;return [[...l,makeClip({t,d,row,colors:[...pick(THEMES)[1].colors]})],l.length];
 });
}
function duplicate(){change(l=>{const c=l[kf.doc.base.sel],{beats}=kf.doc.base;if(!c||l.length>=MAX)return null;const t=c.t+c.d,n=structuredClone(c),shift=Math.round(c.d*60/kf.doc.base.bpm*30);if(t+c.d<=beats){n.t=t;for(const k in n.keys||{})n.keys[k]=n.keys[k].map(q=>({...q,frame:q.frame+shift}))}else n.row=Math.min(ROWS-1,c.row+1);return [[...l,n],l.length]})}
function del(){change(l=>{const {sel}=kf.doc.base;if(!l[sel])return null;const n=l.filter((_,i)=>i!==sel);return [n,Math.min(sel,n.length-1)]})}
// ---------- 設定欄の部品 ----------
function none(root){root.append(help('下の「シーケンス」のクリップを押すと、ここで動きや色を変えられます。'));return {show:s=>!any(s)}}
function orderUI(root){
 const b=row(['順番を決める',()=>{ordering=!ordering;if(ordering)tool.toast('光らせたい順に、画面の領域を押すか、なぞってください');tool.refresh()}],['順番を消す',()=>{const s=tool.state;tool.set({custom:{...s.custom,[s.target]:[]}})}]),p=help('');root.append(b,p);
 return {show:s=>any(s)&&s.order==='custom',update(s){b.firstChild.setAttribute('aria-pressed',String(ordering));const n=(s.custom[s.target]||[]).length;p.textContent=`${TARGETS[s.target]}：${n?n+'個の順番を決めてあります。決めていない領域は光りません。':'まだ順番がありません。ボタンを押してから、画面の領域を順に押すか、なぞってください。'}`}};
}
function spreadColors(root){root.append(row(['この色を全部のクリップに使う',()=>change(l=>{const colors=[...tool.state.colors];return [l.map(c=>{const o={...c,colors};if(o.keys?.colors){o.keys={...o.keys};delete o.keys.colors}return o}),kf.doc.base.sel]})]));return {show:any}}
function idUI(root){
 root.append(row(['番号の色分けを見る',()=>tool.set({output:tool.state.output==='ids'?'normal':'ids'})],['番号と位置をCSVで保存',()=>{const s=tool.state,set=engine.setOf(s.idSet,s.tile);download(new Blob(['\ufeffid,kind,x0,y0,x1,y1,center_x,center_y\n'+set.items.map((r,i)=>[i+1,TARGETS[s.idSet],r.x0,r.y0,r.x1,r.y1,f1(r.cx),f1(r.cy)].join()).join('\n')],{type:'text/csv'}),`FacadeSequencer-${s.idSet}-id.csv`)}]),help('左上の窓から順に番号が付きます。位置の単位はピクセルで、After Effectsの座標と同じです。'));
}
// ---------- 音声 ----------
const say=text=>{audioText=text;if(audioNote)audioNote.textContent=text};
function audioUI(root,t){
 const f=h('input',{type:'file',accept:'audio/*',hidden:true,onchange(){const x=f.files[0];f.value='';if(x)void loadAudio(x)}});audioNote=help(audioText);
 const more=row(['長さを音声に合わせる',()=>{if(audio&&!tool.locked())tool.set({beats:Math.min(256,Math.max(4,Math.round((audio.track.duration-tool.state.audioStart)*tool.state.bpm/60/4)*4))})}],['音声を外す',()=>{if(tool.locked())return;audio?.el.pause();if(audio)URL.revokeObjectURL(audio.url);audio=null;engine.setTrack(null);say('音声を外しました。');if(beatBefore){tool.set(beatBefore);beatBefore=null}tool.refresh()}]);
 root.append(h('button',{type:'button',text:'音声を読み込む（MP3・WAVなど）…',style:'width:100%',onclick:()=>f.click()}),f,audioNote,more);return {update(){more.hidden=!audio}};
}
let beatBefore=null; // 音声に合わせて変える前の、BPMと「音声の始まり」
async function loadAudio(file){
 if(tool.locked())return;say('音声を解析しています…');
 try{
  const track=await analyzeAudio(file,p=>say(`音声を解析しています… ${Math.round(p*100)}%`));if(audio){audio.el.pause();URL.revokeObjectURL(audio.url)}
  const url=URL.createObjectURL(file);audio={track,url,el:new Audio(url),name:file.name};engine.setTrack(track);
  say(`${file.name}（${sec(track.duration)}）`+(track.bpm?`：BPMはおよそ ${track.bpm} です。ずれるときは、BPMと「音声の始まり」を直してください。`:'：BPMは見積もれませんでした。'));if(!beatBefore)beatBefore={bpm:tool.state.bpm,audioStart:tool.state.audioStart};if(track.bpm)tool.set({bpm:Math.min(200,Math.max(60,track.bpm)),audioStart:track.offset});tool.restart();
 }catch(e){console.error(e);say('この音声は読み込めませんでした。MP3かWAVをお試しください。')}
}
function followAudio(f,playing){
 if(!audio)return;const {el,track}=audio,t=f%tool.total()/30+tool.state.audioStart;if(!playing||t>=track.duration){if(!el.paused)el.pause();return}
 if(Math.abs(el.currentTime-t)>.12)el.currentTime=t;if(el.paused)el.play().catch(()=>{});
}
