import {createTool,save,f1,f2,pct,sec,or0} from './kit.js?v=20261228-2';
import {ORDERS} from './building.js?v=20261228-2';
import {createEngine} from './engine.js?v=20261228-2';
import {analyzeAudio} from './audio.js?v=20261228-2';
import {createTimeline,markup} from './timeline.js?v=20261228-2';
import {CLIP,PATTERNS,TARGETS,FILLS,PARTS,RATES,REACTS,BLENDS,COLOR_BY,ROWS,duration} from './pattern.js?v=20261228-2';
import {DEFAULTS,STYLES,THEMES,makeClip} from './looks.js?v=20261228-2';

// 右の設定欄は、選んでいるクリップの写しを表示する。変更はすぐクリップへ書き戻す
const FIELDS=Object.keys(CLIP).filter(k=>!['t','d','row'].includes(k)),$=id=>document.getElementById(id),MAX=60,pick=a=>a[Math.floor(Math.random()*a.length)];
let tool,engine,tl,sel=0,list=null,past=[],ordering=false,audio=null;
const cur=()=>tool?.state.clips[sel],mirror=c=>structuredClone(Object.fromEntries(FIELDS.map(k=>[k,c[k]]))),is=(...k)=>s=>sel>=0&&k.includes(s.kind),any=()=>sel>=0,timed=s=>any()&&!['hold','eq'].includes(s.kind);

document.documentElement.style.setProperty('--below','330px');
createTool({
 no:'0016',name:'FacadeSequencer',title:'Facade Sequencer',duration,defaults:DEFAULTS,styles:STYLES,themes:THEMES,styleTitle:'演出の見本',alpha:true,alphaMax:600,below:markup,
 engine:o=>engine=createEngine(o),
 media:{tex:{label:'写真・動画',note:'「塗り方」で写真・動画を選ぶと、領域の形に映します。まとめて読み込むとき、名前にCompareがあれば自動でここに入ります。'}},
 ranges:{
  bpm:['BPM',60,200,.5,String],beats:['全体の長さ',4,256,4,v=>`${v/4} 小節（${v} 拍）`],tile:['タイルの細かさ',3,24,1,v=>'高さを '+v+' 分割'],audioStart:['音声の始まり',0,60,.01,v=>f2(v)+' 秒から'],
  spread:['波の数・ずれの大きさ',0,4,.05,f2,is('chase','wave','ripple')],attack:['立ち上がり',0,.5,.01,or0(pct,'すぐ'),s=>timed(s)&&!['bounce','wave','stack'].includes(s.kind)],release:['光の残り',0,1,.01,or0(pct,'すぐ消える'),s=>timed(s)&&!['build','drain','inout','stack'].includes(s.kind)],density:['光る割合',.05,1,.05,pct,is('random','twinkle')],
  detail:['太さ・細かさ',0,1,.01,pct,s=>any()&&['outline','blinds','room','pixels','fade','noise'].includes(s.fill)],level:['明るさ',0,2,.05,pct,any],fadeIn:['だんだん明るく',0,16,.5,or0(v=>v+' 拍'),any],fadeOut:['だんだん暗く',0,16,.5,or0(v=>v+' 拍'),any],
  backLight:['写真の明るさ',.02,1.2,.02,pct,s=>s.base==='photo'],lineLight:['Lineの明るさ',0,1,.02,or0(pct)],glow:['にじみ（グロー）',0,2.5,.05,or0(f2)]
 },
 choices:{
  snap:['クリップを置く細かさ',{'1.0':'1拍','0.5':'1/2拍','0.25':'1/4拍'},3],
  target:['光らせる領域',TARGETS,3,'',any],part:['範囲',PARTS,3,'',any],kind:['動き',PATTERNS,3,'',any],order:['順番',{...ORDERS,custom:'自分で決める'},4,'「自分で決める」は、下の「順番を決める」で画面の領域を押した順に光ります。',s=>any()&&!['flash','check','random','twinkle','eq','hold','ripple'].includes(s.kind)],rate:['1回の長さ',RATES,4,'',timed],
  react:['音への反応',REACTS,5,'音声がないときは、拍に合わせた仮の音で動きます。',any],fill:['塗り方',FILLS,3,'',any],colorBy:['色の変わり方',COLOR_BY,3,'',s=>any()&&!['media','each'].includes(s.fill)],blend:['下の段との重なり',BLENDS,3,'タイムラインの下の段ほど手前に重なります。',any],
  base:['壁',{none:'黒（投影用）',color:'色',photo:'写真'},3],idSet:['番号を付ける領域',TARGETS,3]
 },
 colors:{colors:['光の色',{},s=>any()&&!['media','each'].includes(s.fill)],wallColor:['壁の色',{},s=>s.base==='color'],winColor:['窓の色',{},s=>s.base==='color']},
 play:['r:bpm','r:beats',audioUI,'r:audioStart','c:snap'],
 sections:[
  ['選んだクリップ',[none,'c:target','c:part','c:kind','c:rate','c:order',orderUI,'r:spread','r:attack','r:release','r:density','c:react']],
  ['クリップの見た目',['c:fill','r:detail','themes:','p:colors',spreadColors,'c:colorBy','r:level','r:fadeIn','r:fadeOut','c:blend','m:tex']],
  ['全体の見た目',['r:tile','c:base','col:wallColor','col:winColor','r:backLight','r:lineLight','r:glow']],
  ['領域の番号（ID）',['c:idSet',idUI]]
 ],
 outputs:{normal:'完成',light:'光だけ',matte:'光のマット',ids:'領域の番号の色分け',windows:'窓のマット'},
 notes:{normal:'壁の色や写真も含みます。壁を黒にすると、投影にそのまま使えます。',light:'黒背景に光だけです。Aeで「加算」か「スクリーン」で重ねます。',matte:'光っている所が白です。別の映像をルミナンスマットで切り抜けます。',ids:'「番号を付ける領域」ごとに違う色です。色で選んでマスクを作れます。',windows:'窓が白です。'},
 shotNote:(s,n)=>`${s.beats}拍・${f2(n/30)}秒（${n}コマ）を書き出します。音声は入りません。`,
 handles(s){
  if(ordering&&any()){
   const set=engine.setOf(s.target,s.tile),order=s.custom[s.target]||[];if(set.items.length>400)return [];
   return set.items.map((r,i)=>{const n=order.indexOf(i);return {at:[r.cx/tool.b.W,r.cy/tool.b.H],label:n<0?'・':String(n+1),color:n<0?'#777':'#ffd27a',title:`ID ${i+1}`,move(){}}});
  }
  return any()&&(s.kind==='ripple'||['center','edges','spiral'].includes(s.order)&&timed(s)&&!['flash','check','random','twinkle'].includes(s.kind))&&tool?.b?[{label:'中心',color:'#8ff6ff',title:'広がりの中心',at:[(tool.b.wall.x0+s.ox*tool.b.w)/tool.b.W,(tool.b.wall.y0+s.oy*tool.b.h)/tool.b.H],move(p){s.ox=+Math.min(1,Math.max(0,(p[0]*tool.b.W-tool.b.wall.x0)/tool.b.w)).toFixed(3);s.oy=+Math.min(1,Math.max(0,(p[1]*tool.b.H-tool.b.wall.y0)/tool.b.h)).toFixed(3)}}]:[];
 },
 onStage(p){if(ordering){const i=regionAt(p);if(i>=0)toggle(i)}},
 onFrame(f){const beat=f/30*tool.state.bpm/60;tl.head(beat);followAudio(f)},
 onRefresh(s){
  if(!tl)return;if(s.clips!==list){list=s.clips;sel=s.clips.length?0:-1;past=[]}
  else if(cur())Object.assign(cur(),mirror(s));
  if(!tl.dragging)tl.render(sel);$('no-clip').hidden=any();$('order-ui').hidden=!any()||s.order!=='custom';$('order-go').setAttribute('aria-pressed',String(ordering));const n=(s.custom[s.target]||[]).length;$('order-note').textContent=`${TARGETS[s.target]}：${n?n+'個の順番を決めてあります。決めていない領域は光りません。':'まだ順番がありません。ボタンを押してから、画面の領域を順に押すか、なぞってください。'}`;$('spread-colors').hidden=!any();
  if(ordering&&(!any()||s.order!=='custom')){ordering=false;setTimeout(()=>tool.refresh())}$('handles').classList.toggle('sq-order',ordering);$('tl-undo').disabled=!past.length;if(audio&&tool.paused)audio.el.pause();
 },
 onBuilding(b,keep){if(!keep&&tool)tool.state.custom={}},
 onKey(e){
  if(e.code==='KeyB')add();else if(e.code==='KeyD')duplicate();else if(e.code==='Delete'||e.code==='Backspace')del();else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();tool.setPaused(true);tool.seekTo(tool.frame+(e.code==='ArrowLeft'?-1:1))}else return false;return true;
 },
 onDrop(files){const f=files.find(x=>x.type.startsWith('audio/'));if(f)void loadAudio(f)},
 clean(it,out){
  const lim=(v,a,z,x)=>Number.isFinite(v)?Math.min(z,Math.max(a,v)):x,has=(o,v,x)=>Object.hasOwn(o,v)?v:x,hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
  if(Array.isArray(it.clips))out.clips=it.clips.slice(0,MAX).filter(c=>c&&typeof c==='object').map(c=>{
   const o=makeClip({t:lim(c.t,0,out.beats-.25,0),d:lim(c.d,.25,256,4),row:Math.round(lim(c.row,0,ROWS-1,0)),target:has(TARGETS,c.target,'windows'),part:has(PARTS,c.part,'all'),kind:has(PATTERNS,c.kind,'chase'),order:c.order==='custom'?'custom':has(ORDERS,c.order,'ltr'),rate:has(RATES,c.rate,'4.0'),react:has(REACTS,c.react,'none'),fill:has(FILLS,c.fill,'flat'),colorBy:has(COLOR_BY,c.colorBy,'order'),blend:has(BLENDS,c.blend,'add')});
   for(const [k,a,z] of [['spread',0,4],['attack',0,.5],['release',0,1],['density',.05,1],['detail',0,1],['level',0,2],['fadeIn',0,16],['fadeOut',0,16],['ox',0,1],['oy',0,1]])o[k]=lim(c[k],a,z,o[k]);if(Array.isArray(c.colors)&&c.colors.length&&c.colors.length<7&&c.colors.every(hex))o.colors=[...c.colors];o.d=Math.min(o.d,out.beats-o.t);return o;
  });
  out.custom={};for(const [k,v] of Object.entries(it.custom||{}))if(Object.hasOwn(TARGETS,k)&&Array.isArray(v))out.custom[k]=v.filter(Number.isInteger).slice(0,2000);
  if(out.clips.length)Object.assign(out,mirror(out.clips[0]));
 },
 normalize(s){s.beats=Math.round(s.beats/4)*4;for(const c of s.clips){c.t=Math.min(c.t,s.beats-.25);c.d=Math.min(c.d,s.beats-c.t)}},
 random(){ // 4つの場面を、似合う組み合わせから選んでつなぐ
  const cols=pick(THEMES)[1].colors,alt=pick(THEMES)[1].colors,orders=Object.keys(ORDERS),clips=[],mk=(t,d,row,kind,target,o={})=>clips.push(makeClip({t,d,row,kind,target,order:pick(orders),colors:cols,...o}));
  for(let i=0;i<4;i++){const t=i*8,k=pick(['chase','wave','inout','check','random','ripple','bounce','stack']);mk(t,8,0,k,'windows',{rate:k==='stack'?'clip':pick(['1.0','2.0','4.0']),fill:pick(['flat','flat','up','outline','iris','blinds']),colorBy:pick(['order','cycle','random'])});if(Math.random()<.75)mk(t,8,1,pick(['chase','wave','ripple','build']),pick(['piers','bays','floors','cols','tiles']),{rate:pick(['2.0','4.0','8.0']),colors:alt,level:.6,fill:pick(['flat','fade','side'])});if(Math.random()<.6)mk(t+4,4,2,pick(['chase','flash','bounce']),'lines',{rate:pick(['1.0','2.0']),level:.8})}
  mk(28,4,3,'flash','whole',{rate:'4.0',colors:['#FFFFFF'],release:.5});return {...structuredClone(DEFAULTS),style:tool.state.style,bpm:pick([100,110,120,128,136]),beats:32,tile:pick([6,9,14]),clips,...mirror(clips[0])};
 },
 init(t){
  tool=t;list=t.state.clips;tl=createTimeline({state:t.state,select,commit(before,i){remember(before);select(i)},seek(beat){t.seekTo(Math.round(beat*60/t.state.bpm*30))},locked:()=>t.studio.active()});
  $('tl-add').onclick=add;$('tl-dup').onclick=duplicate;$('tl-del').onclick=del;$('tl-undo').onclick=undo;
  addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'&&!t.editing()&&!e.target.closest?.('input[type=text]')){e.preventDefault();undo()}});
  // 順番を決めている間は、なぞった領域を順に加える
  const c=$('canvas');let trail=-1;c.addEventListener('pointerdown',e=>{if(ordering){trail=regionAt(spot(e));c.setPointerCapture(e.pointerId)}});c.addEventListener('pointermove',e=>{if(!ordering||!c.hasPointerCapture(e.pointerId))return;const i=regionAt(spot(e));if(i>=0&&i!==trail){trail=i;const l=t.state.custom[t.state.target]||[];if(!l.includes(i))toggle(i)}});
 }
});

function spot(e){const r=$('canvas').getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
function regionAt([x,y]){const b=tool.b,s=tool.state,set=engine.setOf(s.target,s.tile);if(x<0||y<0||x>=1||y>=1)return -1;return set.id[Math.floor(y*b.H)*b.W+Math.floor(x*b.W)]-1}
function toggle(i){if(tool.locked())return;const s=tool.state,l=s.custom[s.target]||[],k=l.indexOf(i);s.custom={...s.custom,[s.target]:k<0?[...l,i]:l.filter(v=>v!==i)};tool.refresh()}
// ---------- クリップの操作 ----------
function select(i){sel=i;if(i>=0)tool.apply(mirror(tool.state.clips[i]));else tool.refresh()}
function remember(json=JSON.stringify(tool.state.clips)){past.push(json);if(past.length>40)past.shift()}
function edit(f){if(tool.locked())return;remember();f(tool.state.clips);select(sel)}
function add(){
  const s=tool.state;if(s.clips.length>=MAX){tool.toast(`クリップは${MAX}個までです`);return}
  edit(l=>{const beat=Math.floor(tool.frame/30*s.bpm/60/4)*4,t=Math.min(beat,s.beats-4),d=Math.min(8,s.beats-t),busy=r=>l.some(c=>c.row===r&&c.t<t+d&&c.t+c.d>t);let row=0;while(row<ROWS-1&&busy(row))row++;l.push(makeClip({t,d,row,colors:[...pick(THEMES)[1].colors]}));sel=l.length-1});
}
function duplicate(){const c=cur();if(!c||tool.state.clips.length>=MAX)return;edit(l=>{const t=c.t+c.d;l.push({...structuredClone(c),...(t+c.d<=tool.state.beats?{t}:{row:Math.min(ROWS-1,c.row+1)})});sel=l.length-1})}
function del(){if(cur())edit(l=>{l.splice(sel,1);sel=Math.min(sel,l.length-1)})}
function undo(){if(tool.locked()||!past.length)return;const l=JSON.parse(past.pop());tool.state.clips.splice(0,Infinity,...l);select(Math.min(sel,l.length-1))}
// ---------- 設定欄の部品 ----------
function block(root,html,id){const e=document.createElement('div');e.className='af-control';if(id)e.id=id;e.innerHTML=html;root.append(e);return e};
function none(root){block(root,'<p class="af-note">タイムラインのクリップを押すと、ここで動きや色を変えられます。</p>','no-clip')}
function orderUI(root){
 block(root,'<div class="fk-grid" style="--cols:2;margin-top:0"><button id="order-go" type="button" aria-pressed="false">順番を決める</button><button id="order-clear" type="button">順番を消す</button></div><p id="order-note" class="af-note"></p>','order-ui');
 $('order-go').onclick=()=>{ordering=!ordering;if(ordering)tool.toast('光らせたい順に、画面の領域を押すか、なぞってください');tool.refresh()};$('order-clear').onclick=()=>{const s=tool.state;s.custom={...s.custom,[s.target]:[]};tool.refresh()};
}
function spreadColors(root){block(root,'<div class="fk-grid" style="--cols:1;margin-top:0"><button type="button">この色を全部のクリップに使う</button></div>','spread-colors').querySelector('button').onclick=()=>edit(l=>l.forEach(c=>{c.colors=[...tool.state.colors]}))}
function idUI(root){
 block(root,'<div class="fk-grid" style="--cols:2;margin-top:0"><button id="id-show" type="button">番号の色分けを見る</button><button id="id-csv" type="button">番号と位置をCSVで保存</button></div><p class="af-note">左上の窓から順に番号が付きます。位置の単位はピクセルで、After Effectsの座標と同じです。</p>');
 $('id-show').onclick=()=>tool.set({output:tool.state.output==='ids'?'normal':'ids'});
 $('id-csv').onclick=()=>{const s=tool.state,set=engine.setOf(s.idSet,s.tile);save(new Blob(['\ufeffid,kind,x0,y0,x1,y1,center_x,center_y\n'+set.items.map((r,i)=>[i+1,TARGETS[s.idSet],r.x0,r.y0,r.x1,r.y1,f1(r.cx),f1(r.cy)].join()).join('\n')],{type:'text/csv'}),`FacadeSequencer-${s.idSet}-id.csv`)};
}
// ---------- 音声 ----------
function audioUI(root){
 block(root,'<div class="fk-grid" style="--cols:1;margin-top:0"><button id="audio-pick" type="button">音声を読み込む（MP3・WAVなど）</button></div><input id="audio-file" type="file" accept="audio/*" hidden><p id="audio-note" class="af-note">BPMを自動で見積もり、周波数に合わせて光らせます。音声は外部に送信されません。</p><div id="audio-more" class="fk-grid" style="--cols:2" hidden><button id="audio-fit" type="button">長さを音声に合わせる</button><button id="audio-off" type="button">音声を外す</button></div>');
 $('audio-pick').onclick=()=>$('audio-file').click();$('audio-file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)void loadAudio(f)};
 $('audio-fit').onclick=()=>{if(audio&&!tool.locked())tool.set({beats:Math.min(256,Math.max(4,Math.round((audio.track.duration-tool.state.audioStart)*tool.state.bpm/60/4)*4))})};
 $('audio-off').onclick=()=>{if(tool.locked())return;audio?.el.pause();if(audio)URL.revokeObjectURL(audio.url);audio=null;engine.setTrack(null);$('audio-more').hidden=true;$('audio-note').textContent='音声を外しました。';tool.refresh()};
}
async function loadAudio(file){
 if(tool.locked())return;const note=$('audio-note');note.textContent='音声を解析しています…';
 try{
  const track=await analyzeAudio(file,p=>{note.textContent=`音声を解析しています… ${Math.round(p*100)}%`});if(audio){audio.el.pause();URL.revokeObjectURL(audio.url)}
  const url=URL.createObjectURL(file);audio={track,url,el:new Audio(url)};engine.setTrack(track);$('audio-more').hidden=false;
  note.textContent=`${file.name}（${sec(track.duration)}）`+(track.bpm?`：BPMはおよそ ${track.bpm} です。ずれるときは、BPMと「音声の始まり」を直してください。`:'：BPMは見積もれませんでした。');tool.set(track.bpm?{bpm:Math.min(200,Math.max(60,track.bpm)),audioStart:track.offset}:{});tool.restart();
 }catch(e){console.error(e);note.textContent='この音声は読み込めませんでした。MP3かWAVをお試しください。'}
}
function followAudio(f){
 if(!audio)return;const {el,track}=audio,t=f/30+tool.state.audioStart;if(tool.paused||tool.studio.active()||t>=track.duration){if(!el.paused)el.pause();return}
 if(Math.abs(el.currentTime-t)>.12)el.currentTime=t;if(el.paused)el.play().catch(()=>{});
}
