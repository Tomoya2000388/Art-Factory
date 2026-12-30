import {createSuite,P,BACKGROUNDS,h} from '../No.0000_Home/studio/suite.js?v=20261231-3';
import {applyGradient} from '../No.0000_Home/studio/studio.js?v=20261228-3';
import {createParticles,W,H,FPS} from './particles.js?v=20261231-3';

const THEMES=[['青と紫',['#1478FF','#7832FF']],['炎',['#FF3C1E','#FFAA1E']],['銀',['#C8DCFF']],['オーロラ',['#3DFFB0','#28C8FF','#7A5CFF']],['桜',['#FFE3EC','#FF7AB8']],['金',['#FFF3C9','#E8B64A']]];
const DEFAULTS={count:50,speed:3,swirl:350,width:1.5,tail:1,colors:THEMES[0][1],background:'#000000',vortex:false,vx:W*.75,vy:H*.75,seed:1,strokes:[]};
const LOOKS={
 original:['元のツール',{}],
 dense:['光の流れ',{count:900,speed:3.4,width:1.2,tail:1}],
 fine:['細い糸',{count:1600,speed:2,width:.7,tail:1,colors:THEMES[3][1]}],
 sparks:['短い火花',{count:700,speed:6.5,width:2,tail:.3,colors:THEMES[1][1]}],
 swirl:['中心の渦',{count:900,speed:4.5,swirl:600,width:1.4,vortex:true,vx:960,vy:540,colors:THEMES[4][1]}]
};
const OUTPUTS={normal:'通常',matte:'白黒マット'},MAX=6000;
const state={...structuredClone(DEFAULTS),output:'normal'};
const suite=createSuite({no:'0001',title:'ParticleTrail',links:[['以前のWeb版を開く','./legacy.html'],['Processing版（PDE）を保存','./ParticleTrail/ParticleTrail.pde']]}),{canvas,toast}=suite,g=canvas.getContext('2d'),engine=createParticles();
canvas.width=1920;canvas.height=1080;

// ---------- 画面を押して作る渦。押した時刻と位置を記録し、再生や書き出しでも同じ動きにする ----------
// strokes: [[フレーム, x, y, 押しているか], …]
let live=null,cache=null,byFrame=null,held=null;
function events(f){if(cache!==state.strokes){cache=state.strokes;byFrame=new Map;for(const e of cache){const a=byFrame.get(e[0]);a?a.push(e):byFrame.set(e[0],[e])}}if(live)return;for(const [,x,y,on] of byFrame.get(f)||[])held=on?{x,y}:null}
const spot=e=>{const r=canvas.getBoundingClientRect(),c=v=>+Math.min(1,Math.max(0,v)).toFixed(4);return {x:c((e.clientX-r.left)/r.width),y:c((e.clientY-r.top)/r.height)}};
const put=(p,on)=>{const f=suite.playing?suite.frame:Math.min(suite.kf.duration-1,live.from+Math.floor((performance.now()-live.at)*FPS/1000));live.list.push([f,p.x,p.y,on]);held=on?p:null};
canvas.style.touchAction='none';canvas.style.cursor='crosshair';
canvas.addEventListener('pointerdown',e=>{if(e.button||live||suite.busy())return;canvas.setPointerCapture(e.pointerId);live={id:e.pointerId,list:[],from:suite.frame,at:performance.now(),paused:!suite.playing};put(spot(e),1)});
canvas.addEventListener('pointermove',e=>{if(live?.id===e.pointerId)put(spot(e),1)});
const release=e=>{
 if(live?.id!==e.pointerId)return;const at=held||{x:.5,y:.5};
 put(at,0);const {list,paused,from}=live,last=list.at(-1);live=null;if(last[0]<=from)last[0]=from+1; // ひと押しでも、1コマは渦を作る
 const old=suite.kf.doc.base.strokes,a=list[0][0],b=last[0];if(old.length+list.length>MAX){toast('記録がいっぱいです。「なぞった渦」で消してください');return}
 suite.edit({strokes:[...old.filter(x=>x[0]<a||x[0]>b),...list].sort((p,q)=>p[0]-q[0])});if(paused)toast('今のフレームから先に、なぞった渦を記録しました。再生すると見られます');
};
for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,release);

function draw({alpha}){
 const matte=!alpha&&state.output==='matte',back=matte?'#000000':state.background;
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,canvas.width,canvas.height);if(!alpha){g.fillStyle=back;g.fillRect(0,0,canvas.width,canvas.height)}
 g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 engine.draw(g,{stroke:matte?'#ffffff':applyGradient(g.createLinearGradient(0,0,W,0),state.colors),width:state.width,tail:state.tail,add:!alpha&&!matte&&back==='#000000'});
}
const at=()=>held||(state.vortex?{x:state.vx/1920,y:state.vy/1080}:null),lookIds=Object.keys(LOOKS);
const lookOf=id=>{const {background,seed,strokes,...rest}=DEFAULTS;return structuredClone({...rest,...LOOKS[id][1]})};
const note=h('p',{class:'v2-help'}),clear=h('button',{type:'button',text:'なぞった渦を消す',style:'width:100%',onclick:()=>suite.edit({strokes:[]})});
suite.start({
 state,sim:true,simIds:['strokes'],outputs:OUTPUTS,params:[P.data('strokes',{check:l=>Array.isArray(l)?l.filter(e=>Array.isArray(e)&&e.length===4&&e.every(Number.isFinite)).slice(0,MAX):undefined})],
 groups:[
  {id:'sim',label:'粒子シミュレーション設定',open:true,items:[P.range('count','粒子の数 (Count)',10,2000,10,{format:String,type:'int'}),P.range('speed','最高速度 (Speed)',.5,8,.1,{format:v=>v.toFixed(1)}),P.range('width','線の太さ',.3,6,.1,{format:v=>v.toFixed(1)+' px'}),P.range('tail','尾の長さ',.05,1,.01,{format:v=>v.toFixed(2)+' 秒'})]},
  {id:'vortex',label:'渦',open:true,items:[P.toggle('vortex','渦を置く'),P.range('vx','渦の位置 X',0,1920,1,{type:'number',digits:0,when:s=>s.vortex}),P.range('vy','渦の位置 Y',0,1080,1,{type:'number',digits:0,when:s=>s.vortex}),P.range('swirl','渦の大きさ (Swirl)',50,600,10,{format:v=>v+' px'}),{el:h('div',{class:'v2-extra'},clear,note),show:()=>true,update(v){clear.disabled=!v.strokes.length;note.textContent=v.strokes.length?'画面をなぞった渦を記録しています。再生や書き出しでも同じ動きになります。':'プレビューを押した場所にも渦ができ、押した時刻と動きが記録されます。'}}]},
  {id:'color',label:'配色・背景',open:true,items:[P.colors('colors','粒子の色（左 → 右）',6),P.color('background','背景色 (Background)',{presets:BACKGROUNDS})]},
  {id:'out',label:'出力・シード',items:[P.choice('output','出力する素材',OUTPUTS,{static:true}),P.seed('seed','シード（粒子の出る場所と流れ）')]}
 ],
 begin(){held=null;engine.reset(state)},advance(f){events(f);engine.step(state,at())},
 save:()=>({...engine.save(),held}),load(s){engine.load(s);held=s.held},
 show:(f,o)=>draw(o),alpha:true,quality:1.5,file:v=>`ParticleTrail-${v.background.slice(1)}-${v.seed}`,
 looks:lookIds.map(id=>({id,label:LOOKS[id][0],colors:LOOKS[id][1].colors||DEFAULTS.colors})),look:v=>lookIds.find(id=>Object.entries(lookOf(id)).every(([k,x])=>String(v[k])===String(x))),pick:id=>suite.edit(lookOf(id)),
 themes:THEMES.map(([label,colors])=>({label,colors,change:{colors}})),reseed:true,
 random(){const r=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];suite.edit({count:Math.round(r(10,160))*10,speed:+r(1.5,7).toFixed(1),width:+r(.6,3).toFixed(1),tail:+r(.3,1).toFixed(2),swirl:Math.round(r(20,60))*10,colors:pick(THEMES)[1].slice(),seed:Math.floor(100000+Math.random()*900000)})},
 favorites:{key:'particletrail_favorites_v1',max:12,label:(v,c)=>({text:`${c.count}個・速さ ${c.speed.toFixed(1)}`,note:`シード ${c.seed}`,colors:c.colors})}
});
