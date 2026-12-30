import {createSuite,P,BACKGROUNDS,h} from '../No.0000_Home/studio/suite.js?v=20261231-11';
import {createKoiEngine,createSeededRandom} from './koi.js?v=20261231-11';

const DEFAULTS={paletteMode:'mixed',koiCount:26,swimSpeed:1,waveStrength:1.05,cohesion:.15,fishScale:1,pectoralScale:.58,finGrace:1.18,glowIntensity:.95,causticsIntensity:.55,cameraMode:'top',cameraOrbitSpeed:0,zoom:1};
const PALETTES={mixed:'混合',golden:'黄金',kohaku:'紅白',mystic:'青紫',crimson:'深紅',custom:'自由配色'};
const CAMERAS={top:'真上',angle:'斜め',orbit:'自動旋回'};
const PRESETS=[
 {label:'黄金発光',note:'山吹黄金と白金',set:{paletteMode:'golden',koiCount:30,glowIntensity:1.15,swimSpeed:.95,waveStrength:1.05,cohesion:.15,fishScale:1.05,pectoralScale:.58,finGrace:1.32,causticsIntensity:.65,cameraMode:'top',cameraOrbitSpeed:0}},
 {label:'紅白祝祭',note:'紅白・三色・丹頂',set:{paletteMode:'kohaku',koiCount:26,glowIntensity:.85,swimSpeed:1,waveStrength:1,cohesion:.15,fishScale:1.05,pectoralScale:.56,finGrace:1.18,causticsIntensity:.55,cameraMode:'top',cameraOrbitSpeed:0}},
 {label:'幻想青紫',note:'浅黄とバイオレット',set:{paletteMode:'mystic',koiCount:28,glowIntensity:1.25,swimSpeed:.85,waveStrength:1.15,cohesion:.12,fishScale:1,pectoralScale:.6,finGrace:1.45,causticsIntensity:.7,cameraMode:'orbit',cameraOrbitSpeed:.55}},
 {label:'深紅群泳',note:'昭和三色と緋鯉',set:{paletteMode:'crimson',koiCount:44,glowIntensity:.95,swimSpeed:1.2,waveStrength:1.1,cohesion:.2,fishScale:.9,pectoralScale:.55,finGrace:1.08,causticsIntensity:.5,cameraMode:'top',cameraOrbitSpeed:0}},
 {label:'優雅単体',note:'ヒレの長い大きな鯉が7匹',set:{paletteMode:'kohaku',koiCount:7,glowIntensity:1.05,swimSpeed:.72,waveStrength:1.2,cohesion:.05,fishScale:1.45,pectoralScale:.64,finGrace:1.65,causticsIntensity:.6,cameraMode:'angle',cameraOrbitSpeed:.35}}
];
const times=v=>v.toFixed(2)+'x',percent=v=>Math.round(v*100)+'%';
const state={seed:284910,background:'#000000',customColors:['#E62217','#FFB71C'],output:'normal',...DEFAULTS};
const suite=createSuite({no:'T-0002',title:'Koi Generator',links:[['4K（3840×2160）で書き出せるオリジナル版','./legacy.html']]}),{canvas}=suite;
let engine=null;try{engine=createKoiEngine({canvas,state})}catch(e){suite.fail(e)}

// シードから構成を作る。乱数を引く順番はオリジナル版と同じ（同じシードで同じ構成になる）
function generate(seed){
 const r=createSeededRandom(seed),pick=a=>a[Math.floor(r()*a.length)],num=(a,b)=>+(a+r()*b).toFixed(2),v={seed};
 v.paletteMode=pick(['mixed','golden','kohaku','mystic','crimson']);
 v.koiCount=12+Math.floor(r()*36);
 v.glowIntensity=num(.65,.7);v.swimSpeed=num(.75,.7);v.waveStrength=num(.85,.5);v.cohesion=num(.05,.25);
 v.fishScale=num(.85,.4);v.pectoralScale=num(.5,.2);v.finGrace=num(.95,.55);v.causticsIntensity=num(.35,.5);
 v.cameraMode=pick(['top','angle','orbit']);
 v.cameraOrbitSpeed=v.cameraMode==='orbit'?num(.35,.65):0;
 suite.edit(v);suite.toast(`シード ${seed} の構成にしました`);
}
const again=h('div',{class:'v2-extra'},h('button',{type:'button',style:'width:100%',text:'このシードの構成（配色・数・泳ぎ）を再現',onclick:()=>generate(state.seed)}),h('p',{class:'v2-help',text:'「おまかせ生成」と同じ番号なら、同じ構成になります。オリジナル版の番号も使えます。'}));
suite.start({
 state,sim:true,outputs:{normal:'通常'},
 groups:[
  {id:'koi',label:'鯉',open:true,items:[P.range('koiCount','鯉の数',3,70,1,{format:v=>v+' 匹'}),P.range('fishScale','鯉の大きさ',.5,1.8,.01,{format:times}),P.range('swimSpeed','泳ぐ速さ',.2,2.5,.01,{format:times}),P.range('waveStrength','体のくねり',.3,2,.01,{format:times}),P.range('cohesion','群れのまとまり',0,1,.01,{format:percent}),P.range('pectoralScale','胸びれの大きさ',.35,1.15,.01,{format:times}),P.range('finGrace','ヒレの長さ',.8,1.85,.01,{format:times})]},
  {id:'color',label:'配色・背景',open:true,items:[P.choice('paletteMode','鯉の配色',PALETTES),P.colors('customColors','模様の色',6,{when:v=>v.paletteMode==='custom'}),P.range('glowIntensity','発光の強さ',0,1.5,.01,{format:percent}),P.range('causticsIntensity','水面の光と水紋',0,1,.01,{format:percent}),P.color('background','背景色 (Background)',{presets:BACKGROUNDS}),{el:h('div',{class:'v2-extra'},h('p',{class:'v2-help',text:'グリーン・ブルー背景と透過PNGでは、合成時ににじまないよう、発光のにじみと水紋を自動で消します。'})),show:()=>true}]},
  {id:'camera',label:'カメラ',open:true,items:[P.choice('cameraMode','アングル',CAMERAS),P.range('cameraOrbitSpeed','旋回速度',0,2,.01,{format:v=>v?times(v):'静止'}),P.range('zoom','寄り引き',.5,4,.01,{format:times})]},
  {id:'seed',label:'シード',open:true,items:[P.seed('seed','シード（構成の番号）',{max:99999999}),{el:again,show:()=>true}]}
 ],
 samples:PRESETS.map(p=>p.set),
 begin:()=>engine.reset(),advance:()=>engine.step(),save:()=>engine.save(),load:s=>engine.load(s),
 show(f,{alpha}){engine.render(alpha)},ready:()=>!!engine,alpha:true,
 companion(c){const ids=Object.keys(c);if(ids.length!==1)return {};if(c.cameraMode==='orbit'&&!state.cameraOrbitSpeed)return {cameraOrbitSpeed:.65};if(c.cameraOrbitSpeed>0&&state.cameraMode==='top')return {cameraMode:'orbit'};return {}},
 looksTitle:'プリセット',looks:PRESETS.map((p,i)=>({id:String(i),label:p.label,hint:p.note,colors:{golden:['#FFB71C','#FFF0F5'],kohaku:['#FFF9F5','#E62217'],mystic:['#4852B8','#826EFF'],crimson:['#161321','#E82515']}[p.set.paletteMode]})),
 look:v=>String(PRESETS.findIndex(p=>Object.entries(p.set).every(([k,x])=>v[k]===x))),pick:i=>suite.edit({...PRESETS[i].set}),
 themes:Object.entries(PALETTES).map(([k,label])=>({label,colors:{mixed:['#E62217','#FFB71C','#6C76E8'],golden:['#FFB71C','#FFF0F5'],kohaku:['#FFF9F5','#E62217'],mystic:['#4852B8','#826EFF'],crimson:['#161321','#E82515'],custom:['#888888']}[k],change:{paletteMode:k}})),
 random:()=>generate(Math.floor(100000+Math.random()*900000)),reseed:true,file:v=>`KoiGenerator-${v.background.slice(1)}-${v.seed}`,
 // オリジナル版と同じ保存先・互換の形式
 favorites:{key:'koi_art_generator_favorites_v1',max:12,read:(v,c)=>({...c,background:v.background?c.background:v.bgMode==='chroma'?'#00FF00':'#000000'}),write:v=>({...v,bgMode:v.background==='#00FF00'?'chroma':'dark'}),
  label:(v,c)=>({text:`シード ${v.seed}`,note:`${PALETTES[c.paletteMode]}・${c.koiCount}匹・${CAMERAS[c.cameraMode]}`,colors:c.paletteMode==='custom'?c.customColors:['#E62217','#FFB71C']})}
});
