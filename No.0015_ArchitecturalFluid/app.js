import {createTool,f1,f2,pct,sec,or0} from './kit.js?v=20261228-1';
import {ORDERS} from './building.js?v=20261228-1';
import {createEngine} from './engine.js?v=20261228-1';
import {DEFAULTS,STYLES,THEMES} from './looks.js?v=20261228-1';

const MAX=8,liquid=s=>s.solver==='liquid',gas=s=>!liquid(s),strip=s=>['top','bottom','left','right'].includes(s.inlet),flows=s=>s.inlet!=='none'||s.points.length>0,num=(v,a,z)=>Number.isFinite(v)?Math.min(z,Math.max(a,v)):null;
const LIQUIDS={water:'水',paint:'絵の具・光る液',lava:'溶岩'},GASES={smoke:'煙・インク',fire:'炎',glow:'光'};
let tool;
createTool({
 no:'0015',name:'ArchitecturalFluid',title:'Architectural Fluid',duration:s=>s.length,defaults:DEFAULTS,styles:STYLES,themes:THEMES,styleTitle:'流体のタイプ',sim:true,thumbs:false,alpha:true,
 engine:o=>createEngine(o),
 media:{tex:{label:'壁の写真・動画',note:'水ごしに見える壁の絵です。まとめて読み込むとき、名前にCompareがあれば自動でここに入ります。',onload:s=>{s.backdrop='photo'}}},
 ranges:{
  length:['書き出す長さ',1,60,.5,sec],pre:['始まる前に流しておく時間',0,8,.5,or0(sec)],
  amount:['流す量',.02,1,.01,pct,flows],speed:['勢い',.02,2,.01,v=>'1秒に高さの '+pct(v),flows],inCount:['流れの本数',1,24,1,v=>v+' 本',strip],inWidth:['流す範囲の広さ',.03,1,.01,pct,strip],inPos:['流す範囲の位置',0,1,.01,pct,s=>strip(s)&&s.inWidth<1],inFill:['1本の太さ',.05,1,.01,pct,s=>s.inlet==='windows'||strip(s)&&s.inCount>1],spread:['散らばり',0,2,.05,or0(pct),liquid],
  stagger:['順番に流し始める',0,20,.5,or0(v=>v+' 秒かけて','一斉に'),s=>s.inlet!=='none'],stop:['流すのを止める時間',.5,60,.5,v=>v>=60?'止めない':sec(v),flows],bpm:['BPM',60,200,1,String,s=>s.pulse==='beat'],level:['最初の水の量',.05,1,.01,pct,s=>liquid(s)&&s.start!=='empty'],
  gravity:['重さ（落ちる・昇る強さ）',0,2,.01,or0(pct)],gravDir:['重さの向き',0,360,5,v=>({0:'下',90:'右',180:'上',270:'左',360:'下'})[v]||v+'°'],rock:['建物の揺れ',0,60,1,or0(v=>v+'°')],rockSec:['揺れの1往復',1,12,.1,sec,s=>s.rock>0],wind:['横風',-2,2,.05,v=>v?(v>0?'右へ ':'左へ ')+pct(Math.abs(v)):'なし'],rate:['時間の進み方',.1,2,.05,pct],
  visc:['粘り気',0,.4,.005,or0(v=>Math.round(v*250)+'%'),liquid],turb:['乱れ',0,2,.05,or0(pct)],eddy:['乱れの大きさ',0,1,.05,pct,s=>s.turb>0],curl:['細かい渦',0,1.5,.05,or0(pct),gas],fade:['消える速さ',0,2,.01,or0(pct),gas],drag:['流れの抵抗',0,2,.05,or0(pct),gas],
  blob:['粒の丸み',.7,2,.05,pct,liquid],shine:['つや・照り返し',0,2,.05,or0(pct),liquid],foam:['白い泡',0,1.5,.05,or0(pct),s=>liquid(s)&&s.skin!=='lava'],ripple:['水面の揺らめき',0,1.5,.05,or0(pct),liquid],heat:['熱の残り・光の強さ',0,12,.1,f1,s=>liquid(s)&&s.skin!=='water'],
  dense:['濃さ',.1,5,.05,f2,s=>gas(s)&&s.skin!=='fire'],deep:['陰影・水の濃さ',0,2,.05,or0(pct),s=>['water','smoke'].includes(s.skin)],glow:['にじみ（グロー）',0,2.5,.05,or0(f2)],backLight:['写真の明るさ',.05,1.2,.05,pct,s=>s.backdrop==='photo'],
  dotCount:['粒の数',.05,1,.05,pct,s=>gas(s)&&s.dots==='on'],dotLight:['粒の明るさ',.1,3,.05,pct,s=>gas(s)&&s.dots==='on'],dotTail:['尾の長さ',.05,2,.05,sec,s=>gas(s)&&s.dots==='on'],dotLife:['粒の寿命',.5,8,.1,sec,s=>gas(s)&&s.dots==='on']
 },
 choices:{
  solver:['流体の種類',{liquid:'液体（溜まる・はねる）',gas:'煙・インク・炎'},2],skin:['見た目',{...LIQUIDS,...GASES},3],
  block:['流れを避ける所',{windows:'窓',piers:'柱',inside:'窓の外（窓の中だけ流す）',none:'なし'},2,'「領域を足す・消す」で足した形も、窓と同じように流れをせき止めます。'],
  sides:['建物の左右',{walls:'輪郭でせき止める',through:'通り抜ける'},2],top:['建物の上',{open:'開いている',closed:'ふさぐ'},2],floor:['建物の下',{open:'流れ出る',closed:'溜める'},2],
  inlet:['流れ出る所',{top:'上',bottom:'下',left:'左',right:'右',windows:'窓から',none:'点だけ・なし'},3],order:['窓の順番',ORDERS,4,'',s=>s.inlet==='windows'&&s.stagger>0],pulse:['流し方',{steady:'流し続ける',beat:'拍に合わせて出す'},2,'',flows],
  start:['最初にある水',{empty:'なし',pool:'下に溜まる',top:'上に浮かぶ',left:'左の壁',block:'中央の柱'},3,'',liquid],
  tap:['画面を押して点を置く',{none:'置かない',in:'流入点',out:'流出点'},3,'点はドラッグで動かし、ダブルクリックで消せます。流入点の矢印で向きを変えます。それぞれ8個までです。'],
  quality:['計算の細かさ',{fast:'軽い',normal:'標準',fine:'細かい'},3,'変えると、しぶきや渦の細かさと形が変わります。動きが重いときは「軽い」にしてください。書き出しはどれでもコマ落ちしません。'],
  colorBy:['色の付け方',{amount:'量・深さ',speed:'速さ',age:'時間',source:'流れごと'},4,'',s=>!['lava','fire'].includes(s.skin)&&!(gas(s)&&s.colorBy==='age')],backdrop:['壁',{color:'1色（投影は黒）',photo:'写真・動画'},2],dots:['光の粒',{off:'なし',on:'流れに乗せる'},2,'',gas]
 },
 colors:{colors:['流体の色'],foamColor:['泡の色',{},s=>liquid(s)&&s.skin!=='lava'],back:['壁の色',{presets:[{label:'黒',value:'#000000'},{label:'白壁',value:'#F4F1EA'},{label:'紺',value:'#0A1224'}]},s=>s.backdrop==='color'],blockColor:['避けた所の色',{presets:[{label:'黒',value:'#000000'},{label:'夜の窓',value:'#10141C'},{label:'白',value:'#FFFFFF'}]},s=>['windows','piers'].includes(s.block)]},
 play:['r:length','r:pre','r:rate'],
 shotNote:(s,n)=>`${f2(n/30)}秒（${n}コマ）を書き出します。流体は最初から順に計算するため、途中の位置へは飛べません。`,
 sections:[
  ['流れの入口と出口',['c:inlet','r:inCount','r:inWidth','r:inPos','r:inFill','r:amount','r:speed','r:spread','c:pulse','r:bpm','r:stagger','c:order','r:stop','c:start','r:level','c:tap',points]],
  ['建物との関係',['c:block','c:sides','c:top','c:floor']],
  ['流れ方',['c:solver','c:quality','r:gravity','r:gravDir','r:visc','r:turb','r:eddy','r:curl','r:fade','r:drag','r:wind','r:rock','r:rockSec']],
  ['見た目',['themes:','c:skin','p:colors','c:colorBy','col:foamColor','r:foam','r:shine','r:ripple','r:blob','r:heat','r:dense','r:deep','r:glow']],
  ['光の粒',['c:dots','r:dotCount','r:dotLight','r:dotTail','r:dotLife']],
  ['壁',['c:backdrop','m:tex','r:backLight','col:back','col:blockColor']]
 ],
 outputs:{normal:'完成',matte:'流体のマット',flow:'流れの向き'},
 notes:{normal:'建物の外と、避けた所は黒です。投影用にそのまま使えます。',matte:'流体のある所が白になります。Aeのルミナンスマットに使います。',flow:'赤が左右、緑が上下の速さです。Aeのディスプレイスメントマップなどに使えます。'},
 handles(s){
  const r=tool?.b?tool.b.W/tool.b.H:16/9,at=v=>v.map(q=>Math.min(1,Math.max(0,q)));
  return [...s.points.flatMap((p,i)=>[
   {label:'入',color:'#ffd27a',title:'流入点（ダブルクリックで消す）',at:[p.x,p.y],move(q){p.x=q[0];p.y=q[1]},remove(){s.points.splice(i,1)}},
   {label:'➤',color:'#fff',title:'流れの向き',at:at([p.x+Math.cos(p.a)*.11/r,p.y+Math.sin(p.a)*.11]),move(q){p.a=+Math.atan2(q[1]-p.y,(q[0]-p.x)*r).toFixed(3)}}]),
   ...s.outs.map((p,i)=>({label:'出',color:'#8ff6ff',title:'流出点（ダブルクリックで消す）',at:[p.x,p.y],move(q){p.x=q[0];p.y=q[1]},remove(){s.outs.splice(i,1)}}))];
 },
 onStage(p){const s=tool.state;if(s.tap==='none')return;const list=s.tap==='in'?s.points:s.outs;if(list.length>=MAX){tool.toast(`${MAX}個まで置けます`);return}list.push(s.tap==='in'?{x:p[0],y:p[1],a:Math.cos(s.gravDir*Math.PI/180)<0?-1.571:1.571,r:.03}:{x:p[0],y:p[1],r:.06});tool.refresh()},
 normalize(s){if(!(s.skin in (liquid(s)?LIQUIDS:GASES)))s.skin=liquid(s)?'water':'smoke'},
 onRefresh(s){for(const e of document.querySelectorAll('#c-skin button'))e.hidden=!(e.dataset.value in (liquid(s)?LIQUIDS:GASES))},
 clean(it,out){
  const list=(v,f)=>Array.isArray(v)?v.slice(0,MAX).map(f).filter(p=>Object.values(p).every(q=>q!==null)):null;
  out.points=list(it.points,p=>({x:num(p?.x,0,1),y:num(p?.y,0,1),a:num(p?.a,-7,7),r:num(p?.r,.005,.3)}))||out.points;out.outs=list(it.outs,p=>({x:num(p?.x,0,1),y:num(p?.y,0,1),r:num(p?.r,.005,.5)}))||out.outs;
 },
 random(){
  const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(Object.keys(STYLES)),l={...structuredClone(DEFAULTS),...structuredClone(STYLES[id].look)},near=(v,k,max)=>+Math.min(max,v*(1+(Math.random()-.5)*k)).toFixed(3);
  return {...l,style:id,speed:near(l.speed,.8,2),amount:near(l.amount,.5,1),gravity:near(l.gravity,.6,2),turb:near(l.turb,1,2),wind:Math.random()<.3?+(Math.random()-.5).toFixed(2):l.wind,inCount:l.inCount>1?1+Math.floor(Math.random()*12):l.inCount,order:pick(Object.keys(ORDERS)),...(['lava','fire'].includes(l.skin)||id==='sumi'?{}:pick(THEMES)[1])};
 },
 init(t){tool=t}
});
// 置いた点の大きさと、まとめて消すボタン
function points(root,t){
 const e=document.createElement('div');e.className='af-control';e.innerHTML='<label for="size-in">流入点の大きさ<output id="size-in-value"></output></label><input id="size-in" type="range" min=".5" max="20" step=".5" value="3"><label for="size-out">流出点の大きさ<output id="size-out-value"></output></label><input id="size-out" type="range" min="1" max="30" step=".5" value="6"><div class="fk-grid" style="--cols:1"><button id="clear-points" type="button">点をすべて消す</button></div>';root.append(e);
 for(const [id,key] of [['size-in','points'],['size-out','outs']]){const r=e.querySelector('#'+id),o=e.querySelector(`#${id}-value`),show=()=>o.textContent=`高さの ${r.value}%`;show();r.oninput=()=>{show();if(t.locked())return;t.state[key].forEach(p=>{p.r=r.value/100});t.refresh()}}
 e.querySelector('#clear-points').onclick=()=>{if(!t.locked())t.set({points:[],outs:[]})};
}
