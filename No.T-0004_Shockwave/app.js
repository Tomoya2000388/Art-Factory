import {createSuite,P,BACKGROUNDS,h} from '../No.0000_Home/studio/suite.js?v=20261231-12';
import {createShots} from '../No.0000_Home/studio/shots.js?v=20261231-12';
import {hexToRgb} from '../No.0000_Home/studio/studio.js?v=20261228-3';
import {createShockwaveEngine,cycleFrames,WIDTH,HEIGHT,FPS,MAX_WAVES,MAX_SPARKS} from './shockwave.js?v=20261228-2';
import {STYLES,COLOR_THEMES} from './styles.js?v=20261228-1';

const FORMS={ring:'リング',sphere:'球',dome:'ドーム'},VIEWS={0:'正面',45:'斜め',76:'地面'},BACKS={color:'単色',image:'画像',grid:'方眼'},OUTPUTS={normal:'通常',matte:'白黒マット',map:'ゆがみマップ'};
const NOTES={
 normal:()=>'背景を黒にして書き出し、編集ソフトで「スクリーン」や「加算」で重ねるのが基本です。',
 matte:()=>'黒背景の「通常」とこの素材を1本ずつ書き出すと、同じ動きの2本がそろい、ルミナンスマットで透過合成できます（通常側は黒でプリマルチプライ）。',
 map:()=>`After Effectsの「ディスプレイスメントマップ」用です。水平＝レッド、垂直＝グリーン、最大置き換え量＝${state.distort}を目安に指定すると、実写の背景を衝撃波でゆがませられます。`
};
const DEFAULTS={style:'plasma',...STYLES.plasma.look,posX:WIDTH/2,posY:HEIGHT/2,background:'#000000',backMode:'color',seed:42,repeat:true};
const f1=v=>v.toFixed(1),f2=v=>v.toFixed(2),pct=v=>Math.round(v*100)+'%',sec=v=>f2(v)+' 秒',or0=(f,z='なし')=>v=>v?f(v):z;
// id: [置き場所, 表示名, 最小, 最大, 刻み, 表示形式]
const RANGES={
 life:['time','広がって消えるまで',.3,8,.05,sec],
 power:['time','勢い（出だしの速さ）',1,6,.1,f1],
 waves:['time','波の数',1,MAX_WAVES,1,v=>v+' 回'],
 delay:['time','波の間隔',.05,1.5,.05,sec],
 gap:['time','次の発生までの間',0,3,.05,sec],
 size:['shape','最大の大きさ',.2,3.5,.05,v=>Math.round(v*540)+' px'],
 tilt:['shape','傾き（奥に倒す）',0,85,1,v=>v+'°'],
 roll:['shape','回転',-180,180,1,v=>v+'°'],
 line:['wave','先端の線',0,3,.05,or0(f2)],
 width:['wave','太さ',.01,.3,.005,v=>Math.round(v*540)+' px'],
 body:['wave','光の帯',0,2,.05,or0(f2)],
 contour:['wave','等高線の模様',0,2,.05,or0(f2)],
 fiber:['wave','繊維（内側へ伸びる筋）',0,2,.05,or0(f2)],
 beads:['wave','先端の粒',0,2,.05,or0(f2)],
 rays:['wave','放射状の筋',0,2,.05,or0(f2)],
 arcs:['wave','稲妻',0,2,.05,or0(f2)],
 rough:['wave','輪郭の乱れ',0,.5,.005,or0(pct,'真円')],
 dust:['smoke','煙の濃さ',0,3,.05,or0(f2)],
 fire:['smoke','炎の強さ',0,3,.05,or0(f2)],
 dustHeight:['smoke','煙・炎の高さ',.05,1,.01,pct],
 sparks:['spark','粒子の数',0,MAX_SPARKS,10,or0(v=>v+' 個')],
 sparkSize:['spark','粒子の大きさ',.2,4,.05,f2],
 sparkTrail:['spark','尾の長さ',0,3,.05,or0(f2)],
 sparkSpeed:['spark','飛ぶ速さ',.1,3,.05,f2],
 sparkSpread:['spark','立体的な広がり',0,3,.05,or0(f2,'平面')],
 gravity:['spark','重力',-1,2,.05,or0(f2)],
 flash:['light','中心の閃光',0,2.5,.05,or0(f2)],
 glow:['light','にじみ（グロー）',0,2.5,.05,or0(f2)],
 white:['light','白飛び',0,2,.05,or0(f2)],
 exposure:['light','全体の明るさ',.2,3,.05,f2],
 distort:['light','背景のゆがみ',0,250,1,or0(v=>v+' px')],
 chroma:['light','ゆがみの色ずれ',0,1,.05,or0(pct)]
};
// 1回の発生の中で変えられない設定。キーを打つと、次に発生した時から変わる
const TIMING=['life','waves','delay','gap'];
const state={...structuredClone(DEFAULTS),output:'normal'},styleIds=Object.keys(STYLES);
const suite=createSuite({no:'T-0004',title:'Shockwave'}),{canvas,toast}=suite;
const dot=suite.preview.appendChild(h('div',{class:'v2-handle',style:'pointer-events:none'}));
let engine=null,hasImage=false,shot=0,mark=true;
try{engine=createShockwaveEngine({canvas,state,onLost(){suite.fail(Error('描画が中断されました。'))}})}catch(e){suite.fail(e)}

// そのフレームが、どの発生の途中かを調べる
const shots=createShots({ids:TIMING,length:cycleFrames,repeat:v=>v.repeat,kf:()=>suite.kf});
const local=()=>Math.min(cycleFrames(state),shot);

const place=(name,extra={})=>Object.entries(RANGES).filter(([,r])=>r[0]===name).map(([id,[,label,min,max,step,format]])=>P.range(id,label,min,max,step,{format,...extra[id],...(TIMING.includes(id)?{hint:'キーを打つと、次に発生した時から変わります'}:{})}));
const help=(text,show=()=>true)=>{const p=h('p',{class:'v2-help'});return {el:h('div',{class:'v2-extra'},p),show,update(v){p.textContent=typeof text==='function'?text(v):text}}};
const buttons=(list,note)=>({el:h('div',{class:'v2-extra'},h('div',{class:'v2-grid',style:`--cols:${list.length}`},...list.map(([text,onclick])=>h('button',{type:'button',text,onclick}))),note?h('p',{class:'v2-help',text:note}):null),show:()=>true});
const f=h('input',{type:'file',accept:'image/*',hidden:true,onchange(){void loadImage(f.files[0]);f.value=''}}),imageName=h('p',{class:'v2-help'}),imageOff=h('button',{type:'button',hidden:true,text:'外す',style:'width:100%;margin-top:4px',onclick:removeImage});
function removeImage(){if(!hasImage)return;if(suite.busy()){toast('書き出しが終わってから操作してください');return}engine.setBackground(null);hasImage=false;imageName.textContent='';imageOff.hidden=true;suite.edit(state.backMode==='image'?{backMode:'color'}:{});suite.redraw();toast('背景の画像を外しました')}
suite.block('project','背景の画像',h('button',{type:'button',text:'画像を選ぶ…',style:'width:100%',onclick:()=>f.click()}),f,imageName,imageOff);
async function loadImage(file){
 if(!file||!engine)return;if(!file.type.startsWith('image/')){toast('画像ファイルを選んでください');return}if(suite.busy()){toast('書き出しが終わってから読み込んでください');return}
 try{
  const bmp=await createImageBitmap(file),k=Math.min(1,3840/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close();
  engine.setBackground(c);hasImage=true;imageName.textContent=file.name;imageOff.hidden=false;suite.edit({backMode:'image'});suite.redraw();
 }catch{toast('この画像は読み込めませんでした')}
}
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();void loadImage(e.dataTransfer?.files[0])});

function setStyle(id){suite.edit({...structuredClone(STYLES[id].look),style:id});if(id==='warp'&&state.backMode==='color')toast('背景を「画像」か「方眼」にすると、ゆがみが見えます')}
function random(){
 const pick=a=>a[Math.floor(Math.random()*a.length)],id=pick(styleIds),look=structuredClone(STYLES[id].look),t=pick(COLOR_THEMES);
 // タイプの持ち味が残るよう、使っている成分だけを増減する
 for(const k of ['line','width','body','contour','rays','fiber','beads','arcs','fire','dust','rough','glow','life','power','sparks','sparkSize','sparkTrail','sparkSpeed']){
  const [,,min,max,step]=RANGES[k];if(look[k])look[k]=+Math.min(max,Math.max(min,Math.round(look[k]*(.6+Math.random()*.9)/step)*step)).toFixed(3);
 }
 if(!look.waves||Math.random()<.25)look.waves=pick([1,2,3]);
 if(id!=='dust'&&Math.random()<.75){look.colors=t[1];look.core=t[2]}
 suite.edit({...structuredClone(look),style:id,seed:Math.floor(100000+Math.random()*900000)});toast(`${STYLES[id].name}をもとに作りました（位置・背景はそのまま）`);
}
suite.start({
 state,outputs:OUTPUTS,params:[P.data('style')],
 groups:[
  {id:'pos',label:'発生位置',open:true,items:[P.range('posX','X',-WIDTH,WIDTH*2,1,{type:'number',soft:[0,WIDTH],digits:0}),P.range('posY','Y',-HEIGHT,HEIGHT*2,1,{type:'number',soft:[0,HEIGHT],digits:0}),
   buttons([['中央に戻す',()=>suite.edit({posX:WIDTH/2,posY:HEIGHT/2})],['印の表示',()=>{mark=!mark;suite.schedule()}]],'After Effectsと同じく左上が 0, 0 です。プレビューのドラッグでも動かせます。')]},
  {id:'time',label:'時間',open:true,items:[...place('time',{delay:{when:s=>s.waves>1}}),P.toggle('repeat','くり返し発生させる',{static:true})]},
  {id:'shape',label:'形・視点',open:true,items:[P.choice('form','形',FORMS),...place('shape'),buttons(Object.entries(VIEWS).map(([v,t])=>[t,()=>suite.edit({tilt:Number(v)})]))]},
  {id:'wave',label:'波の成分',items:place('wave')},
  {id:'smoke',label:'煙・炎',items:[...place('smoke'),P.color('smoke','煙の色',{when:s=>s.dust>0})]},
  {id:'spark',label:'飛び散る粒子',items:place('spark')},
  {id:'light',label:'光・ゆがみ',items:place('light')},
  {id:'color',label:'配色・背景',open:true,items:[P.colors('colors','波の配色（先端 → 内側）',6),P.color('core','中心の閃光の色'),P.choice('backMode','背景',BACKS),P.color('background','背景色 (Background)',{presets:[...BACKGROUNDS,['レッド','#FF0000']],when:s=>s.backMode==='color'}),
   help(s=>s.backMode==='image'&&!hasImage?'背景の画像は、左の「素材・プロジェクト」で選びます。':'画像と方眼は、「ゆがみ」で背景が押し出される様子を見られます。画像は外部に送信されません。')]},
  {id:'out',label:'出力・シード',items:[P.choice('output','出力する素材',OUTPUTS,{static:true}),help(s=>NOTES[s.output]()),P.seed('seed','シード（乱れ方・粒子の散り方）')]}
 ],
 samples:styleIds.map(k=>STYLES[k].look),
 derive(v,fr){shots.latch(v,fr);return v},
 show(fr){shot=fr-shots.start(fr);engine.render(local())},
 alphaBlob(){const c=document.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;c.getContext('2d').putImageData(engine.transparentImage(local()),0,0);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('PNGを生成できませんでした')),'image/png'))},
 ready:()=>!!engine,cycle:v=>cycleFrames(v),file:v=>`Shockwave-${v.style}-${v.output==='normal'?v.backMode==='color'?v.background.slice(1):v.backMode:v.output}-${v.seed}`,
 looksTitle:'衝撃波の種類',looks:styleIds.map(id=>({id,label:STYLES[id].name,colors:STYLES[id].look.colors})),look:v=>v.style,pick:setStyle,
 themes:COLOR_THEMES.map(([label,colors,core])=>({label,colors,change:{colors,core}})),random,reseed:true,
 favorites:{key:'shockwave_favorites_v1',max:12,label:(v,c)=>({text:STYLES[c.style].name,note:`${c.posX}, ${c.posY}・シード ${c.seed}`,colors:c.colors}),read:(v,c)=>({...c,style:Object.hasOwn(STYLES,String(c.style))?c.style:'plasma',backMode:c.backMode==='image'&&!hasImage?'color':c.backMode})},
 media:()=>hasImage?[imageName.textContent]:[],
 refresh(v){
  dot.hidden=!mark;dot.style.left=v.posX/WIDTH*100+'%';dot.style.top=v.posY/HEIGHT*100+'%';
  const keyed=v.output==='normal'&&v.backMode==='color'&&Math.max(...hexToRgb(v.background))>40;
  suite.warn(keyed?'光の半透明部分に背景色が混ざるため、色で抜くと縁に色が残ることがあります。きれいに合成するには、黒背景・白黒マット・透過PNGがおすすめです。':v.output==='map'&&!v.distort?'「背景のゆがみ」が0のため、マップは無地になります。':'');
 }
});
const point=e=>{const r=canvas.getBoundingClientRect();Object.assign(state,{posX:Math.round(Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))*WIDTH),posY:Math.round(Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))*HEIGHT)})};
canvas.style.touchAction='none';canvas.style.cursor='crosshair';
canvas.addEventListener('pointerdown',e=>{if(e.button||suite.busy())return;canvas.setPointerCapture(e.pointerId);point(e)});
canvas.addEventListener('pointermove',e=>{if(canvas.hasPointerCapture(e.pointerId)&&!suite.busy())point(e)});
