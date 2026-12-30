import {createSuite,P,BACKGROUNDS,h} from '../No.0000_Home/studio/suite.js?v=20261231-11';
import {applyGradient} from '../No.0000_Home/studio/studio.js?v=20261228-3';
import {createParticles,W,H,FPS} from './particles.js?v=20261231-11';

const THEMES=[['青と紫',['#1478FF','#7832FF']],['炎',['#FF3C1E','#FFAA1E']],['銀',['#C8DCFF']],['オーロラ',['#3DFFB0','#28C8FF','#7A5CFF']],['桜',['#FFE3EC','#FF7AB8']],['金',['#FFF3C9','#E8B64A']]];
const DEFAULTS={count:50,speed:3,swirl:350,width:1.5,tail:1,colors:THEMES[0][1],background:'#000000',point:[960,540],power:1,seed:1};
const LOOKS={
 original:['元のツール',{}],
 dense:['光の流れ',{count:900,speed:3.4,width:1.2,tail:1}],
 fine:['細い糸',{count:1600,speed:2,width:.7,tail:1,colors:THEMES[3][1]}],
 sparks:['短い火花',{count:700,speed:6.5,width:2,tail:.3,colors:THEMES[1][1]}],
 swirl:['中心の渦',{count:900,speed:4.5,swirl:600,width:1.4,power:1.6,point:[960,540],colors:THEMES[4][1]}]
};
const OUTPUTS={normal:'通常',matte:'白黒マット'};
const state={...structuredClone(DEFAULTS),output:'normal'};
const suite=createSuite({no:'T-0001',title:'ParticleTrail',links:[['Processing版（PDE）を保存','./ParticleTrail/ParticleTrail.pde']]}),{canvas}=suite,g=canvas.getContext('2d'),engine=createParticles();
canvas.width=1920;canvas.height=1080;

// ---------- ポイント：渦の中心。After Effectsの「位置」と同じ座標（左上が 0, 0）で、プレビューのドラッグでも動かせる ----------
const dot=suite.preview.appendChild(h('div',{class:'v2-handle',style:'pointer-events:none'}));let mark=true;
const place=e=>{const r=canvas.getBoundingClientRect(),c=v=>Math.min(1,Math.max(0,v));state.point=[Math.round(c((e.clientX-r.left)/r.width)*1920),Math.round(c((e.clientY-r.top)/r.height)*1080)]};
canvas.style.touchAction='none';canvas.style.cursor='crosshair';
canvas.addEventListener('pointerdown',e=>{if(e.button||suite.busy())return;canvas.setPointerCapture(e.pointerId);place(e)});
canvas.addEventListener('pointermove',e=>{if(canvas.hasPointerCapture(e.pointerId)&&!suite.busy())place(e)});

// 以前の版（渦のオン・オフと、画面をなぞった記録）で保存した設定を、ポイントと渦の強さに直す
const former=v=>v.vortex===undefined?{}:{power:v.vortex?1:0,point:[v.vx??1440,v.vy??810]};
function upgrade(d){
 if(d?.base?.vortex===undefined)return d;
 const b=d.base,T={...d.tracks},at=(id,f)=>{const l=T[id];if(!l?.length)return b[id];let i=l.findLastIndex(k=>k.frame<=f);if(i<0)return l[0].value;const p=l[i],q=l[i+1];return q&&typeof p.value==='number'?p.value+(q.value-p.value)*(f-p.frame)/(q.frame-p.frame):p.value};
 // オン・オフは急に切り替わっていたので、直前のコマにも前の値のキーを置く
 if(T.vortex)T.power=T.vortex.flatMap((k,i,l)=>{const key={frame:k.frame,value:k.value?1:0,ease:'linear'},q=l[i-1];return q&&q.value!==k.value&&k.frame-1>q.frame?[{...key,frame:k.frame-1,value:q.value?1:0},key]:[key]});
 const xy=[...(T.vx||[]),...(T.vy||[])],eases=new Map(xy.map(k=>[k.frame,k.ease]));
 if(xy.length)T.point=[...eases].sort((p,q)=>p[0]-q[0]).map(([frame,ease])=>({frame,ease,value:[at('vx',frame),at('vy',frame)]}));
 return {...d,base:{...b,...former(b)},tracks:T};
}

function draw({alpha}){
 const matte=!alpha&&state.output==='matte',back=matte?'#000000':state.background;
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,canvas.width,canvas.height);if(!alpha){g.fillStyle=back;g.fillRect(0,0,canvas.width,canvas.height)}
 g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 engine.draw(g,{stroke:matte?'#ffffff':applyGradient(g.createLinearGradient(0,0,W,0),state.colors),width:state.width,tail:state.tail,add:!alpha&&!matte&&back==='#000000'});
}
const at=()=>({x:state.point[0]/1920,y:state.point[1]/1080}),lookIds=Object.keys(LOOKS);
const lookOf=id=>{const {background,seed,point,...rest}=DEFAULTS;return structuredClone({...rest,...LOOKS[id][1]})};
suite.start({
 state,sim:true,outputs:OUTPUTS,upgrade,
 groups:[
  {id:'sim',label:'粒子シミュレーション設定',open:true,items:[P.range('count','粒子の数 (Count)',10,2000,10,{format:String,type:'int'}),P.range('speed','最高速度 (Speed)',.5,8,.1,{format:v=>v.toFixed(1)}),P.range('width','線の太さ',.3,6,.1,{format:v=>v.toFixed(1)+' px'}),P.range('tail','尾の長さ',.05,1,.01,{format:v=>v.toFixed(2)+' 秒'})]},
  {id:'vortex',label:'渦',open:true,items:[P.vec('point','ポイント（渦の位置）',['X','Y'],-1920,3840,{step:1,digits:0,scrub:1}),P.range('power','渦の強さ',-4,4,.01,{soft:[-3,3],format:v=>Math.round(v*100)+'%'}),P.range('swirl','渦の大きさ (Swirl)',50,600,10,{format:v=>v+' px'}),
   {el:h('div',{class:'v2-extra'},h('div',{class:'v2-grid',style:'--cols:2'},h('button',{type:'button',text:'中央に戻す',onclick:()=>suite.edit({point:[960,540]})}),h('button',{type:'button',text:'印の表示',onclick(){mark=!mark;suite.schedule()}})),h('p',{class:'v2-help',text:'ポイントの場所に渦ができます。After Effectsの位置と同じく左上が 0, 0 で、プレビューのドラッグでも動かせます。渦の強さは100%が標準、0%で渦なし、マイナスで逆回りです。'})),show:()=>true}]},
  {id:'color',label:'配色・背景',open:true,items:[P.colors('colors','粒子の色（左 → 右）',6),P.color('background','背景色 (Background)',{presets:BACKGROUNDS})]},
  {id:'out',label:'出力・シード',items:[P.choice('output','出力する素材',OUTPUTS,{static:true}),P.seed('seed','シード（粒子の出る場所と流れ）')]}
 ],
 begin(){engine.reset(state)},advance(){engine.step(state,at())},save:engine.save,load:engine.load,
 refresh(v){dot.hidden=!mark||!v.power;dot.style.left=v.point[0]/1920*100+'%';dot.style.top=v.point[1]/1080*100+'%'},
 show:(f,o)=>draw(o),alpha:true,quality:1.5,file:v=>`ParticleTrail-${v.background.slice(1)}-${v.seed}`,
 looks:lookIds.map(id=>({id,label:LOOKS[id][0],colors:LOOKS[id][1].colors||DEFAULTS.colors})),look:v=>lookIds.find(id=>Object.entries(lookOf(id)).every(([k,x])=>String(v[k])===String(x))),pick:id=>suite.edit(lookOf(id)),
 themes:THEMES.map(([label,colors])=>({label,colors,change:{colors}})),reseed:true,
 random(){const r=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];suite.edit({count:Math.round(r(10,160))*10,speed:+r(1.5,7).toFixed(1),width:+r(.6,3).toFixed(1),tail:+r(.3,1).toFixed(2),swirl:Math.round(r(20,60))*10,power:+r(.4,2.2).toFixed(2),colors:pick(THEMES)[1].slice(),seed:Math.floor(100000+Math.random()*900000)})},
 favorites:{key:'particletrail_favorites_v1',max:12,read:(v,c)=>({...c,...former(v)}),label:(v,c)=>({text:`${c.count}個・速さ ${c.speed.toFixed(1)}`,note:`シード ${c.seed}`,colors:c.colors})}
});
