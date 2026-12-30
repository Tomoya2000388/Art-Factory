// 押した場所に粒子が渦を巻く、展示でも使える全画面の版。録画や書き出しの機能はない（素材作りは制作ツールの No.T-0001）
import {createParticles,H} from './particles.js?v=1';
const $=id=>document.getElementById(id),root=document.documentElement,canvas=$('c'),g=canvas.getContext('2d'),engine=createParticles();
const COLORS=[['#1478FF','#7832FF'],['#FF3C1E','#FFAA1E'],['#C8DCFF','#C8DCFF'],['#3DFFB0','#28C8FF','#7A5CFF'],['#FFE3EC','#FF7AB8'],['#FFF3C9','#E8B64A']];
// 見た目：元のツール、光の流れ、細い糸、短い火花、大きな渦。color は、その見た目に合う色の番号
const LOOKS=[
 {count:50,speed:3,swirl:350,width:1.5,tail:1,color:0},
 {count:900,speed:3.4,swirl:350,width:1.2,tail:1,color:0},
 {count:1600,speed:2,swirl:350,width:.7,tail:1,color:3},
 {count:700,speed:6.5,swirl:350,width:2,tail:.3,color:1},
 {count:900,speed:4.5,swirl:600,width:1.4,tail:1,color:4}
];
let look=LOOKS[0],color=0,W=1280,stroke='#fff';
const down=new Map; // 押している指・マウスの位置

function paint(){const c=COLORS[color];stroke=g.createLinearGradient(0,0,W,0);c.forEach((x,i)=>stroke.addColorStop(i/(c.length-1),x))}
function resize(){
 const w=innerWidth,h=innerHeight,s=Math.min(devicePixelRatio||1,2,Math.sqrt(8.3e6/(w*h)));canvas.width=Math.round(w*s);canvas.height=Math.round(h*s);
 W=H*w/h;engine.wide(W);paint();down.clear();
}
const restart=()=>engine.reset({...look,seed:Math.floor(Math.random()*1e6)});
const nextColor=()=>{color=(color+1)%COLORS.length;paint()},nextLook=()=>{look=LOOKS[(LOOKS.indexOf(look)+1)%LOOKS.length];color=look.color;paint()};
const full=()=>{if(document.fullscreenElement)document.exitFullscreen();else root.requestFullscreen?.().catch(()=>{})};

let last=performance.now(),rest=0;
function frame(now){
 requestAnimationFrame(frame);rest+=Math.min(Math.max(now-last,0),50)*.06;last=now; // 画面の更新速度が違っても、動きの速さは同じ
 if(rest<1)return;const spots=[...down.values()];while(rest>=1){rest--;engine.step(look,spots)}
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,canvas.width,canvas.height);
 g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);engine.draw(g,{stroke,width:look.width,tail:look.tail,add:true});
}

// 触っている間は案内を消し、離してしばらくすると戻す。マウスが止まったらカーソルも消す
let idle=0,calm=0;const wake=()=>{root.classList.remove('rest');clearTimeout(calm);calm=setTimeout(()=>root.classList.add('rest'),3000)};
const put=e=>down.set(e.pointerId,{x:e.clientX/innerWidth*W,y:e.clientY/innerHeight*H});
canvas.addEventListener('pointerdown',e=>{if(e.button)return;canvas.setPointerCapture(e.pointerId);put(e);clearTimeout(idle);root.classList.add('play')});
canvas.addEventListener('pointermove',e=>{wake();if(down.has(e.pointerId))put(e)});
const up=e=>{if(!down.delete(e.pointerId)||down.size)return;clearTimeout(idle);idle=setTimeout(()=>root.classList.remove('play'),2500)};
for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,up);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('blur',()=>{down.clear();root.classList.remove('play')});addEventListener('resize',resize);
for(const [id,f] of [['color',nextColor],['look',nextLook],['full',full]])$(id).onclick=f;
if(!root.requestFullscreen)$('full').hidden=true;
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 if(e.code==='KeyC')nextColor();else if(e.code==='KeyV')nextLook();else if(e.code==='KeyF')full();
 else if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();restart()}
});
resize();restart();wake();requestAnimationFrame(frame);
