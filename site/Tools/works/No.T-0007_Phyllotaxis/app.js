import {createSuite,P,BACKGROUNDS,h} from '../../../Shared/studio/suite.js?v=20261231-14';
import {createEngine,motion,totalFrames,greenish,WIDTH,HEIGHT,FPS,MAX} from './phyllotaxis.js?v=20261231-14';
import {DEFAULTS,LOOKS,THEMES} from './looks.js?v=20261231-14';

const GOLDEN=137.508;
const CHOICES={
 layout:{disc:'円盤',sphere:'球',dome:'ドーム',cylinder:'柱'},
 shape:{sphere:'球体',octahedron:'結晶',box:'キューブ',petal:'花びら',drop:'種',coin:'コイン',ring:'リング',spike:'とげ'},
 orient:{tumble:'くるくる回る',face:'面に沿ってそろう'},
 finish:{standard:'標準',soft:'マット',metal:'金属',flat:'発光'},
 play:{endless:'ずっと動く',loop:'ループ',once:'登場→退場'},
 inType:{center:'中心から',outer:'外側から',random:'ばらばら',fly:'集まる'},
 outType:{center:'中心から',outer:'外側から',random:'ばらばら',fly:'散る'},
 colorBy:{radius:'中心→外周',arm:'らせんの腕',random:'ばらばら'},
 arms:{5:'5',8:'8',13:'13',21:'21',34:'34'},
 autoCam:{off:'なし',turn:'一周',sway:'揺れ'}
};
const ANGLES=[['黄金角',GOLDEN],['5本 144°',144],['8本 135°',135],['13本 138.5°',138.462],['21本 137.1°',137.143],['34本 137.6°',137.647]];
const CAMS=[['正面',[0,0,32]],['斜め',[0,-16,24]],['側面',[28,0,2]]];
const OUTPUTS={normal:'通常',matte:'白黒マット',depth:'奥行きマップ'};
const NOTES={
 normal:'グリーンなどの単色背景で書き出し、編集ソフトで抜いて使います。',
 matte:'黒背景の「通常」とこの素材を1本ずつ書き出しすると、ルミナンスマットで透過合成できます。同じ設定のまま続けて書き出せば、2本の動きがそろいます。',
 depth:'手前が白、奥が黒です。After Effectsの「カメラレンズブラー」のブラーマップなど、奥行きを使う加工に使えます。'
};
const f2=v=>v.toFixed(2),sec=v=>v+' 秒',deg=v=>v+'°',or0=(f,z='なし')=>v=>v?f(v):z;
// id: [置き場所, 表示名, 最小, 最大, 刻み, 表示形式, 表示する条件]
const RANGES={
 count:['build','要素数 (Count)',20,MAX,10,String],
 angle:['build','発散角 (Angle)',130,145,.002,v=>v.toFixed(3)+'°'],
 spread:['build','広がり (Spread)',.1,1.2,.01,f2],
 zDepth:['build','立体の高さ (Z-Depth)',-.06,.06,.001,v=>v.toFixed(3),s=>s.layout==='disc'],
 tilt:['build','全体の傾き',-90,90,1,deg],
 scale:['shape','要素サイズ (Scale)',.05,3,.01,f2],
 sizeIn:['shape','中心の大きさ',0,2,.05,f2],
 sizeOut:['shape','外周の大きさ',0,2,.05,f2],
 tumble:['shape','要素が回る速さ',-3,3,.1,or0(v=>v.toFixed(1)),s=>s.orient==='tumble'],
 lean:['shape','起き上がり（内側ほど立つ）',0,90,1,or0(deg),s=>s.orient==='face'],
 rotSpeed:['motion','全体の回転 (Rotation)',-2,2,.05,or0(f2)],
 waveAmp:['motion','波の大きさ (Wave Amp)',0,4,.05,or0(f2)],
 waveSpeed:['motion','波の速さ (Wave Speed)',0,6,.1,or0(f2)],
 angleMorph:['motion','発散角の揺らぎ (Morph)',0,.35,.005,or0(v=>v.toFixed(3)+'°')],
 flow:['motion','湧き出し（＋外へ / −中へ）',-80,80,1,or0(v=>Math.abs(v)+' 個/秒')],
 loopSec:['play','1周の長さ',2,30,1,sec,s=>s.play==='loop'],
 inSec:['play','現れる時間',0,8,.1,or0(sec),s=>s.play==='once'],
 holdSec:['play','見せる時間',0,15,.1,or0(sec),s=>s.play==='once'],
 outSec:['play','消える時間',0,8,.1,or0(sec,'消えない'),s=>s.play==='once'],
 camPeriod:['cam','カメラの1往復・1周の時間',3,40,1,sec,s=>s.autoCam!=='off'],
 camSway:['cam','揺れの角度',3,80,1,deg,s=>s.autoCam==='sway']
};
const state={...structuredClone(DEFAULTS),output:'normal'};
const suite=createSuite({no:'T-0007',title:'Phyllotaxis'}),{canvas,toast}=suite;
// カメラは「位置」と「見る点」の設定で決まる。ドラッグすると、その設定が変わる（キーがONなら、今のフレームにキーが打たれる）
const r4=v=>v.map(x=>+x.toFixed(4));
let engine=null;
try{engine=createEngine({canvas,state,onCamera(cam,target){if(!suite.busy())Object.assign(state,{cam:r4(cam),target:r4(target)})},onLost(){suite.fail(Error('描画が中断されました。'))}})}catch(e){suite.fail(e)}

// ループでそろえた結果を、言葉で見せる
function loopNote(){
 const m=motion(state),turns=Math.round(m.rot*state.loopSec/(Math.PI*2)),waves=Math.round(m.wave*state.loopSec/(Math.PI*2)),list=[];
 if(turns)list.push(`回転${Math.abs(turns)}周`);
 if(waves&&state.waveAmp)list.push(`波${waves}回`);
 if(m.steps)list.push(`湧き出し${Math.abs(m.steps)}個`);
 return `最後と最初がつながります。速さは1周の長さに合わせて自動でそろえます${list.length?`（今は${list.join('・')}）`:''}。`;
}
const help=(text,show=()=>true)=>{const p=h('p',{class:'v2-help'});return {el:h('div',{class:'v2-extra'},p),show,update(v){p.textContent=typeof text==='function'?text(v):text}}};
const buttons=(list,cols,note)=>({el:h('div',{class:'v2-extra'},h('div',{class:'v2-grid',style:`--cols:${cols}`},...list.map(([text,onclick])=>h('button',{type:'button',text,onclick}))),note?h('p',{class:'v2-help',text:note}):null),show:()=>true});
const FIXED=['loopSec','inSec','holdSec','outSec'];
const place=name=>Object.entries(RANGES).filter(([,r])=>r[0]===name).map(([id,[,label,min,max,step,format,when]])=>P.range(id,label,min,max,step,{format,when,...(FIXED.includes(id)?{static:true}:{})}));
const choice=(id,label,extra)=>P.choice(id,label,CHOICES[id],extra),once=s=>s.play==='once';
const lookIds=Object.keys(LOOKS);
// 見本は見た目だけを変え、背景・再生のしかた・出力は今のまま残す
const KEEP=['play','loopSec','inSec','holdSec','outSec','inType','outType','background','guard'];
function lookOf(id){const out={...structuredClone(DEFAULTS),...structuredClone(LOOKS[id][1]),look:id};for(const k of KEEP)delete out[k];return out}
function random(){
 const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(lookIds),look=lookOf(id);
 for(const k of ['count','spread','scale','rotSpeed','waveAmp','waveSpeed']){
  const [,,min,max,step]=RANGES[k];if(look[k])look[k]=+Math.min(max,Math.max(min,Math.round(look[k]*(.7+Math.random()*.7)/step)*step)).toFixed(3);
 }
 if(look.shape!=='petal'&&Math.random()<.7){look.shape=pick(Object.keys(CHOICES.shape).filter(v=>v!=='petal'));look.orient=pick(['tumble','face'])}
 if(Math.random()<.35)look.angle=pick(ANGLES)[1];
 if(Math.random()<.3){look.colorBy='arm';look.arms=pick([8,13,21,34])}
 if(Math.random()<.5)look.rotSpeed*=-1;
 look.finish=pick(Object.keys(CHOICES.finish));look.colors=pick(THEMES)[1];
 suite.edit(structuredClone(look));toast(`「${LOOKS[id][0]}」をもとに作りました（背景と再生のしかたはそのまま）`);
}
suite.start({
 state,outputs:OUTPUTS,params:[P.data('look')],
 groups:[
  {id:'build',label:'フィロタキシス構造',open:true,items:[choice('layout','並べる面'),...place('build'),buttons(ANGLES.map(([t,v])=>[t,()=>suite.edit({angle:v})]),3,'黄金角ではすき間なく並び、ほかの角度では腕の形が現れます。')]},
  {id:'shape',label:'要素の形・質感',open:true,items:[choice('shape','形'),choice('orient','向き'),choice('finish','質感'),...place('shape')]},
  {id:'motion',label:'モーション・波動',open:true,items:place('motion')},
  {id:'color',label:'配色・背景',open:true,items:[P.colors('colors','配色（中心 → 外周）',6),choice('colorBy','色の付け方'),choice('arms','腕の本数',{when:s=>s.colorBy==='arm'}),P.color('background','背景色 (Background)',{presets:BACKGROUNDS}),P.toggle('guard','背景が緑のとき、緑に近い色を避ける')]},
  {id:'play',label:'再生のしかた',items:[choice('play','再生のしかた',{static:true}),help(s=>s.play==='loop'?loopNote():s.play==='once'?'現れてから消えるまでを1本の素材にします。':'終わりのない動きです。好きな尺で書き出せます。'),...place('play'),choice('inType','現れ方',{when:s=>once(s)&&s.inSec>0}),choice('outType','消え方',{when:s=>once(s)&&s.outSec>0})]},
  {id:'cam',label:'カメラ',items:[P.vec('cam','カメラの位置',['X','Y','Z'],-300,300),P.vec('target','カメラが見る点',['X','Y','Z'],-300,300),
   buttons([...CAMS.map(([t,p])=>[t,()=>suite.edit({cam:p,target:[0,0,0]})]),['全体',()=>engine&&suite.edit({cam:r4(engine.fit()),target:[0,0,0]})]],4,'ドラッグ：回転 / ホイール：ズーム / 右ドラッグ：移動'),choice('autoCam','自動カメラ'),...place('cam')]},
  {id:'out',label:'出力',items:[P.choice('output','出力する素材',OUTPUTS,{static:true}),help(s=>NOTES[s.output])]}
 ],
 samples:lookIds.map(id=>LOOKS[id][1]),
 rates:{rotSpeed:'rate',waveSpeed:'rate',tumble:'rate',flow:'rate',camPeriod:'period'},seamless:v=>v.play==='loop',wraps:once,
 show(f,{alpha}){const n=totalFrames(state);engine.render(n<Infinity?f%n:f,state.output,alpha)},
 ready:()=>!!engine,cycle:totalFrames,quality:1.75,locked(on){if(engine)engine.controls.enabled=!on},
 file:v=>`Phyllotaxis-${v.look}-${v.output==='normal'?v.background.slice(1):v.output}`,
 looks:lookIds.map(id=>({id,label:LOOKS[id][0],colors:LOOKS[id][1].colors||DEFAULTS.colors})),look:v=>v.look,pick:id=>suite.edit(lookOf(id)),
 themes:THEMES.map(([label,colors])=>({label,colors,change:{colors}})),random,
 favorites:{key:'phyllotaxis_favorites_v1',max:12,label:(v,c)=>({text:LOOKS[c.look][0],note:`${CHOICES.shape[c.shape]}・${c.count}個・${c.angle.toFixed(3)}°`,colors:c.colors}),read:(v,c)=>({...c,look:Object.hasOwn(LOOKS,String(c.look))?c.look:'original'})},
 refresh(v){
  const near=greenish(v.background)?v.colors.filter(greenish):[];
  suite.warn(near.length?`${near.join('、')} は背景の緑と一緒に抜けるおそれがあるため、${v.guard?'黄色か水色に置きかえて描いています':'別の色にするか、「緑に近い色を避ける」をONにしてください'}。`:'');
 }
});
