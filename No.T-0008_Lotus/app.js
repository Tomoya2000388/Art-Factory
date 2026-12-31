import {createSuite,P,BACKGROUNDS,h} from '../No.0000_Home/studio/suite.js?v=20261231-12';
import {createEngine,totalFrames,beats,keyColor,FPS,MAX} from './lotus.js?v=20261231-12';
import {DEFAULTS as BASE,LOOKS,THEMES,FORMS_LABEL,themeState} from './looks.js?v=20261231-12';

const CHOICES={
 form:FORMS_LABEL,
 finish:{standard:'標準',metal:'金属',glass:'ガラス',line:'線画',neon:'ネオン',aurora:'オーロラ',lantern:'灯籠',cel:'アニメ'},
 core:{glow:'光の玉',pod:'花托（はちす）',none:'なし'},
 layout:{flow:'流れ',single:'一輪',pond:'蓮池',ring:'円陣',mandala:'曼荼羅',grid:'花の壁',helix:'らせん',sphere:'花の球',tunnel:'トンネル',burst:'湧き出し'},
 dir:{left:'← 左へ',right:'→ 右へ',up:'↑ 上へ',down:'↓ 下へ',near:'手前へ',far:'奥へ'},
 orient:{omni:'全方位ランダム',zeroG:'無重力',stage:'正面・横・背面',parade:'斜め俯瞰パレード',out:'配置に合わせる',front:'正面を向く',up:'上を向く'},
 bloom:{cycle:'ばらばら',wave:'波',beat:'拍',hold:'止める'},
 order:{same:'同時',left:'左から',center:'中心から',random:'ばらばら'},
 dustShape:{square:'金箔',dot:'丸',star:'きらめき',soft:'蛍'},
 dustMove:{left:'←',right:'→',up:'↑',down:'↓',drift:'漂う'},
 kaleido:{0:'なし',4:'4',6:'6',8:'8',12:'12'},
 play:{endless:'ずっと動く',loop:'ループ',once:'登場→退場'},
 inType:{bloom:'咲く',gather:'花びらが集まる',rise:'昇る',fly:'飛んでくる'},
 outType:{scatter:'花びらが散る',close:'閉じる',sink:'沈む',fly:'飛び去る'},
 remap:{gold:'金',magenta:'紅',cyan:'水色',white:'白'},
 autoCam:{off:'なし',turn:'一周',sway:'揺れ',push:'寄り引き'},
 outSize:{hd:'1920×1080',square:'1920×1920（元）',tall:'1080×1920',wide:'3840×1080',uhd:'3840×2160'}
};
const SIZES={square:[1920,1920],hd:[1920,1080],tall:[1080,1920],wide:[3840,1080],uhd:[3840,2160]};
const CAMS=[['正面',[0,0,26.5]],['斜め俯瞰',[0,14.5,22.5]],['真上',[0,26.5,.01]],['見上げ',[0,-14,22.5]]];
const OUTPUTS={normal:'通常',matte:'白黒マット',depth:'奥行きマップ'};
const NOTES={
 normal:'グリーンなどの単色背景で書き出し、編集ソフトで抜いて使います。',
 matte:'黒背景の「通常」とこの素材を1本ずつ書き出しすると、ルミナンスマットで透過合成できます。同じ設定のまま続けて書き出せば、2本の動きがそろいます。',
 depth:'手前が白、奥が黒です。After Effectsの「カメラレンズブラー」のブラーマップなど、奥行きを使う加工に使えます。'
};
const LAYOUT_NOTES={flow:'元のツールの並べ方です。',single:'1輪を大きく見せます。',pond:'水面に浮かべます。「斜め俯瞰」のアングルが向いています。',mandala:'37輪、61輪のときに輪がきれいに閉じます。'};
const f2=v=>v.toFixed(2),sec=v=>v+' 秒',deg=v=>v+'°',x2=v=>v.toFixed(2)+'x',pct=v=>Math.round(v*100)+'%',or0=(f,z='なし')=>v=>v?f(v):z;
const multi=s=>s.layout!=='single';
// id: [置き場所, 表示名, 最小, 最大, 刻み, 表示形式, 表示する条件]
const RANGES={
 petalMul:['form','花びらの枚数',.5,2,.05,x2],
 petalL:['form','花びらの長さ',.5,1.8,.05,x2],
 petalW:['form','花びらの幅',.3,1.8,.05,x2],
 curl:['form','花びらの反り',-.5,.9,.05,v=>(v>0?'+':'')+v.toFixed(2)],
 glow:['form','発光・透過輝度',.4,2.5,.05,f2],
 lineW:['form','線の太さ',1,10,.5,v=>v+' px',s=>['line','neon','cel','glass'].includes(s.finish)],
 count:['layout','花の数',1,MAX,1,v=>v+' 輪',multi],
 scaleMult:['layout','花の大きさ',.3,2.5,.05,x2],
 sizeVar:['layout','大きさのばらつき',0,1.4,.05,or0(pct),multi],
 depthSpread:['layout','広がり（奥行き・上下）',.3,1.8,.05,x2,multi],
 flowSpeed:['layout','流れる速さ',0,4,.05,or0(x2,'停止'),multi],
 float:['layout','ゆらぎ（浮き沈み）',0,3,.1,or0(x2)],
 stem:['pond','茎の高さ',0,6,.1,or0(v=>v.toFixed(1),'水面に浮く')],
 leaves:['pond','蓮の葉',0,60,1,or0(v=>v+' 枚')],
 ripples:['pond','波紋',0,24,1,or0(String)],
 angleSpread:['orient','角度の多様性',0,1,.01,v=>v===1?'100%（360°）':v?pct(v):'そろえる'],
 tumbleSpeed:['orient','回転の速さ',0,3,.05,or0(x2,'停止')],
 bloomSpeed:['bloom','咲く・閉じる速さ',0,3,.05,or0(x2,'停止'),s=>['cycle','wave'].includes(s.bloom)],
 bpm:['bloom','テンポ (BPM)',50,200,1,String,s=>s.bloom==='beat'],
 beatEvery:['bloom','何拍ごとに咲くか',1,8,1,v=>v+' 拍',s=>s.bloom==='beat'],
 bias:['bloom','開き具合（つぼみ ⇄ 満開）',-1,1,.05,v=>v?(v>0?'満開寄り +':'つぼみ寄り ')+v.toFixed(2):'標準'],
 petalLag:['bloom','花びらが順に開く',0,1,.05,or0(pct,'一斉')],
 explode:['bloom','花びらを離す（分解）',0,3,.05,or0(f2)],
 dust:['extra','粒の数',0,1500,10,or0(String)],
 dustSize:['extra','粒の大きさ',.04,.8,.02,f2,s=>s.dust>0],
 twinkle:['extra','粒のまたたき',0,1,.05,or0(pct),s=>s.dust>0],
 shower:['extra','舞う花びら',0,240,5,or0(v=>v+' 枚')],
 halo:['extra','後光',0,1,.05,or0(pct)],
 haloSize:['extra','後光の大きさ',6,50,1,String,s=>s.halo>0],
 bloomGlow:['post','グロー（光のにじみ）',0,2,.05,or0(f2)],
 glowSize:['post','グローの広がり',.4,3,.1,f2,s=>s.bloomGlow>0],
 loopSec:['play','1周の長さ',4,30,1,sec,s=>s.play==='loop'],
 inSec:['play','登場の時間',0,8,.1,or0(sec),s=>s.play==='once'],
 holdSec:['play','見せる時間',0,15,.1,or0(sec),s=>s.play==='once'],
 outSec:['play','退場の時間',0,8,.1,or0(sec,'消えない'),s=>s.play==='once'],
 hueVar:['color','花ごとの色の差',0,180,1,or0(v=>'±'+v+'°')],
 hueSpeed:['color','色のうつろい',0,4,.1,or0(x2)],
 guardPower:['guard','削る強さ',.05,1,.05,pct,s=>s.guard],
 camPeriod:['cam','カメラの1往復・1周の時間',3,40,1,sec,s=>s.autoCam!=='off'],
 camSway:['cam','揺れの角度',3,80,1,deg,s=>s.autoCam==='sway'],
 camPush:['cam','寄る量',.1,.8,.05,pct,s=>s.autoCam==='push']
};
const TOGGLES={sepals:'がく・花の裏側',reflect:'水面の映り込み',aura:'光の輪',mirror:'左右対称',guard:'背景と同じ色を花から除く（緑よけ）'};
const {size:_size,...REST}=BASE,DEFAULTS={...REST,outSize:_size};
const state={...structuredClone(DEFAULTS),output:'normal'};
const suite=createSuite({no:'T-0008',title:'Lotus 蓮'}),{canvas,toast}=suite;
// カメラは「位置」と「見る点」の設定で決まる。ドラッグすると、その設定が変わる（キーがONなら、今のフレームにキーが打たれる）
const r4=v=>v.map(x=>+x.toFixed(4));
let engine=null;
try{engine=createEngine({canvas,state,onCamera(cam,target){if(!suite.busy())Object.assign(state,{cam:r4(cam),target:r4(target)})},onLost(){suite.fail(Error('描画が中断されました。'))}});engine.resize(...SIZES[state.outSize])}catch(e){suite.fail(e)}

function loopNote(){
 const n=state.bloom==='beat'?`（拍は1周に${beats(state)}回、実際のテンポは約${(beats(state)*state.beatEvery*60/state.loopSec).toFixed(1)}）`:'';
 return `最後と最初がつながります。流れ・開花・回転の速さは1周の長さに合わせて自動でそろえます${n}。`;
}
const help=(text,show=()=>true)=>{const p=h('p',{class:'v2-help'});return {el:h('div',{class:'v2-extra'},p),show,update(v){p.textContent=typeof text==='function'?text(v):text}}};
const buttons=(list,cols,note)=>({el:h('div',{class:'v2-extra'},h('div',{class:'v2-grid',style:`--cols:${cols}`},...list.map(([text,onclick])=>h('button',{type:'button',text,onclick}))),note?h('p',{class:'v2-help',text:note}):null),show:()=>true});
const FIXED=['loopSec','inSec','holdSec','outSec'];
const place=name=>Object.entries(RANGES).filter(([,r])=>r[0]===name).map(([id,[,label,min,max,step,format,when]])=>P.range(id,label,min,max,step,{format,when,...(FIXED.includes(id)?{static:true}:{})}));
const choice=(id,label,extra)=>P.choice(id,label,CHOICES[id],extra),toggle=(id,extra)=>P.toggle(id,TOGGLES[id],extra);
const once=s=>s.play==='once',pond=s=>s.layout==='pond';
const lookIds=Object.keys(LOOKS);
// 見本は見た目だけを変え、背景・再生のしかた・出力は今のまま残す
const KEEP=['play','loopSec','inSec','holdSec','outSec','inType','outType','background','guard','guardPower','remap','outSize','seed'];
function lookOf(id){const out={...structuredClone(DEFAULTS),...structuredClone(LOOKS[id][1]),look:id};for(const k of [...KEEP,'size'])delete out[k];return out}
function random(){
 const pick=a=>a[Math.floor(Math.random()*a.length)],keys=k=>Object.keys(CHOICES[k]),id=pick(lookIds),look=lookOf(id);
 for(const k of ['petalL','petalW','petalMul','flowSpeed','tumbleSpeed','bloomSpeed']){
  const [,,min,max,step]=RANGES[k];look[k]=+Math.min(max,Math.max(min,Math.round(look[k]*(.75+Math.random()*.6)/step)*step)).toFixed(3);
 }
 if(Math.random()<.7)look.form=pick(keys('form'));
 if(Math.random()<.6)look.finish=pick(keys('finish'));
 if(Math.random()<.25)look.kaleido=pick([4,6,8,12]);
 if(Math.random()<.3)look.hueVar=pick([15,30,60]);
 if(Math.random()<.3)look.shower=pick([30,60,100]);
 if(look.layout==='flow')look.dir=pick(keys('dir'));
 look.core=pick(['glow','glow','pod']);
 suite.edit({...look,...themeState(pick(THEMES)),seed:1+Math.floor(Math.random()*9999)});toast(`「${LOOKS[id][0]}」をもとに作りました（背景・再生・サイズはそのまま）`);
}
suite.start({
 state,outputs:OUTPUTS,params:[P.data('look')],
 groups:[
  {id:'form',label:'花の形・質感',open:true,items:[choice('form','花の形'),choice('finish','質感'),...place('form'),choice('core','花の中心'),toggle('sepals')]},
  {id:'layout',label:'配置・流れ',open:true,items:[choice('layout','配置'),help(s=>LAYOUT_NOTES[s.layout]||'',s=>!!LAYOUT_NOTES[s.layout]),choice('dir','流れる方向',{when:s=>s.layout==='flow'}),...place('layout'),P.seed('seed','シード（花の配置と角度）')]},
  {id:'pond',label:'水面・茎',items:[...place('pond').map(p=>({...p,when:pond})),toggle('reflect',{when:pond}),help('配置を「蓮池」にすると使えます。',s=>!pond(s))]},
  {id:'orient',label:'3Dの向き・回転',items:[choice('orient','姿勢'),...place('orient')]},
  {id:'bloom',label:'咲き方',open:true,items:[choice('bloom','動き'),...place('bloom'),choice('order','咲く順番',{when:s=>once(s)||['wave','beat'].includes(s.bloom)})]},
  {id:'extra',label:'演出',items:[toggle('aura'),...place('extra'),choice('dustShape','粒の形',{when:s=>s.dust>0}),choice('dustMove','粒の動き',{when:s=>s.dust>0})]},
  {id:'post',label:'仕上げ',items:[choice('kaleido','万華鏡'),toggle('mirror'),...place('post'),help('グローは黒背景・透過PNGで光が外へ広がります。グリーン・ブルー背景では花の内側だけに効きます。')]},
  {id:'color',label:'配色',open:true,items:[P.colors('colors','花びら（根元 → 先端）',6),P.colors('sepal','がく（根元 → 先端）',2),P.color('stamenC','しべ・茎'),P.color('coreC','芯の光'),P.color('dustC','粒・後光'),P.color('leafC','蓮の葉',{when:pond}),...place('color')]},
  {id:'back',label:'背景・緑よけ',items:[P.color('background','背景色 (Background)',{presets:BACKGROUNDS}),toggle('guard'),...place('guard'),choice('remap','削った緑の代わりの色',{when:s=>s.guard&&keyColor(s.background)!=='blue'})]},
  {id:'play',label:'再生のしかた',items:[choice('play','再生のしかた',{static:true}),help(s=>s.play==='loop'?loopNote():s.play==='once'?'現れてから消えるまでを1本の素材にします。':'終わりのない動きです。好きな尺で書き出せます。'),...place('play'),choice('inType','登場',{when:s=>once(s)&&s.inSec>0}),choice('outType','退場',{when:s=>once(s)&&s.outSec>0})]},
  {id:'cam',label:'カメラ',items:[P.vec('cam','カメラの位置',['X','Y','Z'],-160,160),P.vec('target','カメラが見る点',['X','Y','Z'],-160,160),
   buttons(CAMS.map(([t,p])=>[t,()=>suite.edit({cam:p,target:[0,0,0]})]),4,'ドラッグ：回転 / ホイール：ズーム / 右ドラッグ：移動'),choice('autoCam','自動カメラ'),...place('cam')]},
  {id:'out',label:'出力',items:[choice('outSize','出力サイズ',{static:true}),P.choice('output','出力する素材',OUTPUTS,{static:true}),help(s=>NOTES[s.output])]}
 ],
 samples:lookIds.map(id=>LOOKS[id][1]),
 rates:{flowSpeed:'rate',bloomSpeed:'rate',tumbleSpeed:'rate',hueSpeed:'rate',bpm:'rate',camPeriod:'period'},seamless:v=>v.play==='loop',wraps:once,
 show(f,{alpha}){const n=totalFrames(state);engine.render(n<Infinity?f%n:f,state.output,alpha)},
 size:v=>({width:SIZES[v.outSize][0],height:SIZES[v.outSize][1]}),resize(w,hh){engine?.resize(w,hh)},
 ready:()=>!!engine,cycle:totalFrames,quality:1.7,locked(on){if(engine)engine.controls.enabled=!on},
 file:v=>`Lotus-${v.look}-${v.output==='normal'?v.background.slice(1):v.output}`,
 looks:lookIds.map(id=>({id,label:LOOKS[id][0],colors:LOOKS[id][1].colors||DEFAULTS.colors})),look:v=>v.look,pick:id=>suite.edit(lookOf(id)),
 themes:THEMES.map(t=>({label:t[0],colors:t[1],change:themeState(t)})),random,reseed:true,
 favorites:{key:'lotus_favorites_v1',max:12,label:(v,c)=>({text:LOOKS[c.look][0],note:`${FORMS_LABEL[c.form]}・${CHOICES.finish[c.finish]}・${CHOICES.layout[c.layout]}`,colors:c.colors}),read:(v,c)=>({...c,...(SIZES[v.size]?{outSize:v.size}:{}),look:Object.hasOwn(LOOKS,String(c.look))?c.look:lookIds[0]})},
 refresh(v){
  const key=keyColor(v.background);
  suite.warn(!key||v.guard&&key==='green'?'':key==='blue'&&v.guard?'ブルー背景では、緑の代わりに青を削って描きます。青系の配色は紫や灰色に寄ります。':'「緑よけ」がOFFです。背景に近い色の部分が、花ごと抜けるおそれがあります。');
 }
});
