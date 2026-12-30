import {createTool,f1,f2,pct,sec,px,or0} from './kit.js?v=20261231-11';
import {ORDERS,WALLS} from './building.js?v=20261231-11';
import {MOTIONS} from './motion.js?v=20261231-11';
import {createEngine} from './engine.js?v=20261231-11';
import {DEFAULTS,STYLES,THEMES} from './looks.js?v=20261231-11';

let tool;
const duration=s=>s.timeBy==='bpm'?s.beats*60/s.bpm:s.cycle;
const out=v=>v?(v>0?'手前へ ':'奥へ ')+Math.round(Math.abs(v)*100)+'%':'動かさない',moves=s=>s.motion!=='still',centered=s=>moves(s)&&['center','edges','spiral'].includes(s.order),lit=(a,b,c)=>v=>v<.5?a+pct(1-v*2):v>.5?b+pct(v*2-1):c;
createTool({
 no:'T-0013',name:'FacadeExtrusion',title:'Facade Extrusion',duration,defaults:DEFAULTS,styles:STYLES,themes:THEMES,
 fixed:['timeBy','cycle','bpm','beats'],rates:{repeat:'rate',lampTurns:'rate'},engine:createEngine,
 media:{tex:{label:'壁に貼る写真・動画',note:'画像はCompare（建物写真）など。まとめて読み込むとき、名前にCompareがあれば自動でここに入ります。動画はH.264のMP4です。',onload:s=>{s.skin='photo'},onclear:s=>{if(s.skin==='photo')s.skin='clay'}}},
 ranges:{
  winOut:['窓を動かす量',-.45,.45,.01,out],wallOut:['壁を動かす量',-.3,.3,.01,out],base:['窓の基準の位置',-.2,.2,.01,v=>v?out(v):'壁と同じ'],
  tilt:['傾き',0,75,1,or0(v=>v+'°')],wallTilt:['壁も傾ける',0,1,.05,or0(pct),s=>s.tilt>0],tile:['タイルの細かさ',3,16,1,v=>'高さを '+v+' 分割',s=>s.walls==='tile'],
  cycle:['1周の長さ',1,30,.1,sec,s=>s.timeBy==='sec'],bpm:['BPM',60,200,1,String,s=>s.timeBy==='bpm'],beats:['1周の拍数',2,64,2,v=>v+' 拍',s=>s.timeBy==='bpm'],
  repeat:['1周でくり返す回数',1,8,1,v=>v+' 回',moves],stagger:['順番のずれ',0,1,.01,or0(pct,'一斉に'),moves],hard:['動きのキレ',0,1,.05,pct,moves],
  originX:['順番の中心（左右）',0,1,.01,pct,centered],originY:['順番の中心（上下）',0,1,.01,pct,centered],
  persp:['視点の距離（近いほど迫力）',.3,2.5,.05,v=>'横幅の '+f2(v)+' 倍'],eyeX:['視点の左右',0,1,.01,lit('左 ','右 ','中央')],eyeY:['視点の高さ',0,1.3,.01,v=>v>1?'画面の下':'上から '+pct(v)],sway:['視点を揺らす',0,1,.05,or0(pct)],
  lampX:['光源の左右',-.5,1.5,.01,pct],lampY:['光源の高さ（上から）',-.8,1.8,.01,pct],lampZ:['光源と壁の距離（近いほど影が長い）',.15,3,.05,v=>'高さの '+f2(v)+' 倍'],lampTurns:['1周で光源が動く回数',1,4,1,v=>v+' 回',s=>s.lampMove!=='still'],
  light:['陰影の強さ',0,1,.01,or0(pct)],ambient:['全体の明るさ（影の中）',0,1,.01,pct],gain:['仕上がりの明るさ',.2,2,.05,pct],shadow:['落ちる影',0,1,.01,or0(pct)],soft:['影のぼけ',0,1,.01,or0(pct,'くっきり')],ao:['すみの陰',0,1.5,.05,or0(pct)],fall:['光の届き方（遠くを暗く）',0,1,.05,or0(pct,'均一')],
  edge:['ふちの光',0,2,.05,or0(pct)],edgeW:['ふちの太さ',1,24,.5,px],lineLight:['Lineの光',0,2,.05,or0(pct)],leak:['すき間から漏れる光',0,3,.05,or0(pct)],winLight:['窓の明かり',0,2,.05,or0(pct)],glow:['にじみ（グロー）',0,2.5,.05,or0(f2)]
 },
 choices:{
  motion:['動き',MOTIONS,2],order:['動く順番',ORDERS,4,'',moves],walls:['壁の分け方',WALLS,3],tiltDir:['傾ける向き',{x:'上下',y:'左右',mix:'まぜる'},3,'',s=>s.tilt>0],
  timeBy:['長さの決め方',{sec:'秒',bpm:'BPMと拍数'},2],once:['始まりと終わり',{loop:'つねに動く',once:'平らから始まり平らに戻る'},2],
  lampMove:['光源の動き',{still:'止める',sway:'左右に往復',orbit:'ぐるっと回る'},3,'画面の目印「光」をドラッグしても動かせます。録画には映りません。'],
  skin:['壁の見た目',{clay:'1色の模型',photo:'写真・動画',palette:'領域ごとの色'},3],winSkin:['窓の見た目',{same:'壁と同じ',color:'窓の色',black:'黒く抜く'},3],fit:['写真・動画を敷く範囲',{canvas:'画面全体',wall:'壁の範囲'},2,'',s=>s.skin==='photo'],
  winBlink:['窓の明かり方',{on:'動きに合わせる',off:'つけたまま'},2,'',s=>s.winLight>0]
 },
 colors:{faces:['壁の色',{},s=>s.skin!=='photo'],side:['側面の色'],winColor:['窓の色',{presets:[{label:'夜の窓',value:'#10141C'},{label:'青空',value:'#7FB6E8'},{label:'白',value:'#FFFFFF'}]},s=>s.winSkin==='color'],back:['いちばん奥の色'],lampColor:['光源の色',{presets:[{label:'電球',value:'#FFF1DC'},{label:'白',value:'#FFFFFF'},{label:'月光',value:'#BFD4FF'}]}],colors:['光の色（順番に変わる）']},
 play:['c:timeBy','r:cycle','r:bpm','r:beats','c:once'],
 sections:[
  ['押し出し',['c:motion','r:winOut','r:wallOut','r:base','c:walls','r:tile','c:order','r:originX','r:originY','r:stagger','r:repeat','r:hard']],
  ['傾き',['r:tilt','c:tiltDir','r:wallTilt','n:押し出しに合わせて傾きます。大きな面ほど、めり込まないよう角度を抑えます。']],
  ['光源と影',['c:lampMove','r:lampX','r:lampY','r:lampZ','r:lampTurns','r:light','r:ambient','r:gain','r:shadow','r:soft','r:ao','r:fall']],
  ['壁と窓の見た目',['themes:','c:skin','m:tex','c:fit','p:faces','c:winSkin','col:winColor','col:side','col:back','col:lampColor']],
  ['光る部分',['p:colors','r:leak','r:winLight','c:winBlink','r:edge','r:edgeW','r:lineLight','r:glow']],
  ['視点（立体に見える位置）',['r:persp','r:eyeX','r:eyeY','r:sway','n:観客が立つ位置に合わせると、いちばん立体に見えます。押し出していない面は、視点を変えても動きません。']]
 ],
 outputs:{normal:'完成',shade:'影だけ',light:'光だけ',depth:'奥行き',ids:'領域の色分け',windows:'窓のマット'},
 notes:{normal:'建物の外は黒です。投影用にそのまま使えます。',shade:'白い模型の陰影です。Aeで建物の映像の上に「乗算」で重ねます。',light:'ふち・窓・すき間の光だけです。Aeで「加算」か「スクリーン」で重ねます。',depth:'手前ほど白い奥行きマップです。Aeのブラーや霧のかかり方に使えます。',ids:'領域ごとに違う色です。色で選んでマスクを作れます。',windows:'窓（側面を含む）が白になります。ルミナンスマットに使います。'},
 keep:['persp','eyeX','eyeY'],
 handles:s=>[{label:'光',color:'#ffd27a',title:'光源の位置',at:[.5,.5],...lampHandle(s)},...(['center','edges','spiral'].includes(s.order)&&s.motion!=='still'?[{label:'中心',color:'#8ff6ff',title:'順番の中心',...wallHandle(s,'originX','originY')}]:[])],
 random(s){const ids=Object.keys(STYLES),id=pick(ids),l={...structuredClone(DEFAULTS),...structuredClone(STYLES[id].look)};return {...l,style:id,order:id==='ripple'?l.order:pick(Object.keys(ORDERS)),winOut:+(l.winOut*(.6+Math.random()*.8)).toFixed(2),wallOut:+(l.wallOut*(.6+Math.random()*.8)).toFixed(2),lampX:+(Math.random()*1.2-.1).toFixed(2),lampMove:pick(['still','sway','orbit']),hard:+(Math.random()*.7).toFixed(2),...pick(THEMES)[1]}},
 init(t){tool=t}
});

function pick(a){return a[Math.floor(Math.random()*a.length)]}
// 壁の中の位置（0〜1）と、画面の中の位置（0〜1）を行き来する
function wallHandle(s,kx,ky,lo=0,hi=1){const b=tool?.b;if(!b)return {at:[.5,.5],move(){}};return {at:[(b.wall.x0+s[kx]*b.w)/b.W,(b.wall.y0+s[ky]*b.h)/b.H].map(v=>Math.min(1,Math.max(0,v))),move(p){s[kx]=+Math.min(hi,Math.max(lo,(p[0]*b.W-b.wall.x0)/b.w)).toFixed(3);s[ky]=+Math.min(hi,Math.max(lo,(p[1]*b.H-b.wall.y0)/b.h)).toFixed(3)}}}
function lampHandle(s){return wallHandle(s,'lampX','lampY',-.5,1.5)}
