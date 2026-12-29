// Plexus の描画エンジン（粒子・接続線・データパルス）。UI・時間・書き出しは index.html 側が持つ。
// plexus.js（classic.html用）をもとに、設定を途中で変えても同じフレームが必ず同じ絵になるようにした版。
//  ・カメラはstate.camPos / camTargetと、時間で積み上げた自動回転の角度から毎回求める（慣性なし）
//  ・save() / load() で途中の状態を保存・復元できる
import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.r170.js';

export const WIDTH=1920, HEIGHT=1080, FIXED_DT=1/30, MAX_PARTICLES=2000;
const MAX_LINES=14000, MAX_PULSES=220, MORPH_SEC=1.8;
const DRIFT=[7.4,4.3,4.2]; // ドリフトの範囲（半分の幅・高さ・奥行き）
export const VIEWS={front:[0,1.2,13.5],angle:[7.5,6.5,9.5],top:[0,13.5,.02]};

const fract=v=>v-Math.floor(v);
function random(seed){let a=(seed*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// 奥行きフェード。uDepth=0なら何もしない
const DEPTH=/* glsl */`
uniform float uDepth,uCamDist;
float depthFade(float d){return 1.0-uDepth*smoothstep(uCamDist-6.0,uCamDist+6.0,d);}
`;
const LINE_VERT=/* glsl */`
attribute vec3 aStart,aEnd,aColorA,aColorB;
attribute float aAlpha;
uniform vec2 uResolution;
uniform float uThickness,uOpacity,uKey;
varying float vAlpha,vEdge,vHalf;
varying vec3 vColor;
${DEPTH}
void main(){
 vec4 viewA=modelViewMatrix*vec4(aStart,1.0),viewB=modelViewMatrix*vec4(aEnd,1.0);
 vec4 a=projectionMatrix*viewA,b=projectionMatrix*viewB;
 vAlpha=0.0;vEdge=0.0;vHalf=1.0;vColor=aColorA;
 gl_Position=vec4(2.0,2.0,2.0,1.0);
 if(a.w<=0.05||b.w<=0.05||aAlpha<=0.001)return;
 vec2 delta=(b.xy/b.w-a.xy/a.w)*0.5*uResolution;
 float len=length(delta);
 if(len<0.001)return;
 vec2 normal=vec2(-delta.y,delta.x)/len;
 float t=position.x;
 float strength=aAlpha*uOpacity*depthFade(-mix(viewA.z,viewB.z,t));
 // 通常は「薄さ」、くっきりモードでは「細さ」で距離を表す
 float width=max(uThickness,1.0)*mix(1.0,sqrt(strength),uKey);
 vHalf=width*0.5+0.6;
 vec4 clip=mix(a,b,t);
 clip.xy+=normal*(position.y*2.0*vHalf)/(0.5*uResolution)*clip.w;
 gl_Position=clip;
 vAlpha=mix(strength,smoothstep(0.0,0.06,strength),uKey);
 vEdge=position.y*2.0;
 vColor=mix(aColorA,aColorB,t);
}`;
const LINE_FRAG=/* glsl */`
uniform float uKey;
varying float vAlpha,vEdge,vHalf;
varying vec3 vColor;
void main(){
 float d=abs(vEdge);
 float aa=mix(1.0-smoothstep(0.55,1.0,d),clamp((1.0-d)*vHalf,0.0,1.0),uKey);
 float a=vAlpha*aa;
 if(a<0.01)discard;
 gl_FragColor=vec4(vColor,a);
}`;
const NODE_VERT=/* glsl */`
attribute vec3 aOffset,aColor;
attribute float aSize;
uniform float uScale,uKey;
varying vec2 vUv;
varying vec3 vColor;
varying float vFade;
${DEPTH}
void main(){
 vUv=position.xy;vColor=aColor;
 vec4 center=modelViewMatrix*vec4(aOffset,1.0);
 float fade=depthFade(-center.z);
 vFade=mix(fade,1.0,uKey);
 center.xy+=position.xy*0.20*uScale*aSize*mix(1.0,fade,uKey);
 gl_Position=projectionMatrix*center;
}`;
const NODE_FRAG=/* glsl */`
uniform float uHalo,uKey,uMatte,uHot;
varying vec2 vUv;
varying vec3 vColor;
varying float vFade;
void main(){
 float r=length(vUv);
 if(r>1.0)discard;
 float core=1.0-smoothstep(0.28,0.42,r);
 float hot=1.0-smoothstep(0.0,0.22,r);
 float ring=exp(-pow((r-0.68)/0.14,2.0))*uHalo*0.85;
 float soft=(1.0-smoothstep(0.35,1.0,r))*uHalo*0.42;
 float a=clamp(core+ring+soft,0.0,1.0);
 // くっきりモード：にじみをなくし、芯と輪だけを不透明で描く
 float px=fwidth(r)+0.0001;
 float hardCore=1.0-smoothstep(0.36-px,0.36+px,r);
 float w=0.11*uHalo;
 float hardRing=(1.0-smoothstep(w-px*0.5,w+px*0.5,abs(r-0.68)))*step(0.01,uHalo);
 a=mix(a,max(hardCore,hardRing),uKey)*vFade;
 if(a<0.02)discard;
 gl_FragColor=vec4(mix(mix(vColor,vec3(1.0),hot*0.35*uHot),vec3(1.0),uMatte),a);
}`;
const PULSE_VERT=/* glsl */`
attribute vec3 aOffset;
attribute float aAlpha;
uniform float uKey,uSize;
varying vec2 vUv;
varying float vAlpha;
${DEPTH}
void main(){
 vUv=position.xy;
 vec4 center=modelViewMatrix*vec4(aOffset,1.0);
 float s=aAlpha*depthFade(-center.z);
 vAlpha=mix(s,step(0.02,s),uKey);
 center.xy+=position.xy*0.095*uSize*mix(1.0,sqrt(max(s,0.0)),uKey);
 gl_Position=projectionMatrix*center;
}`;
const PULSE_FRAG=/* glsl */`
uniform vec3 uColorPulse;
uniform float uKey;
varying vec2 vUv;
varying float vAlpha;
void main(){
 float r=length(vUv);
 if(vAlpha<=0.01||r>1.0)discard;
 float px=fwidth(r)+0.0001;
 float a=mix(1.0-smoothstep(0.25,0.95,r),1.0-smoothstep(0.7-px,0.7+px,r),uKey)*vAlpha;
 if(a<0.02)discard;
 gl_FragColor=vec4(uColorPulse,a);
}`;

export function createPlexusEngine({canvas,state,onCamera=()=>{}}){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,alpha:false,powerPreference:'high-performance'});
 renderer.toneMapping=THREE.NoToneMapping;
 renderer.setPixelRatio(1);renderer.setSize(WIDTH,HEIGHT,false);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(state.fov,WIDTH/HEIGHT,.1,100);
 const controls=new OrbitControls(camera,canvas);
 controls.enableDamping=false;controls.minDistance=4;controls.maxDistance=30;

 // ---------- バッファ ----------
 const positions=new Float32Array(MAX_PARTICLES*3),target=new Float32Array(MAX_PARTICLES*3),drift=new Float32Array(MAX_PARTICLES*3),from=new Float32Array(MAX_PARTICLES*3);
 const velocities=new Float32Array(MAX_PARTICLES*3),base=new Float32Array(MAX_PARTICLES*4);
 const mix=new Float32Array(MAX_PARTICLES),sizes=new Float32Array(MAX_PARTICLES),nodeColors=new Float32Array(MAX_PARTICLES*3),links=new Uint16Array(MAX_PARTICLES);
 const lineStart=new Float32Array(MAX_LINES*3),lineEnd=new Float32Array(MAX_LINES*3),lineColorA=new Float32Array(MAX_LINES*3),lineColorB=new Float32Array(MAX_LINES*3),lineAlpha=new Float32Array(MAX_LINES);
 const pulsePos=new Float32Array(MAX_PULSES*3),pulseAlpha=new Float32Array(MAX_PULSES),pulseA=new Int32Array(MAX_PULSES),pulseB=new Int32Array(MAX_PULSES),pulseCycle=new Int32Array(MAX_PULSES),pulsePhase=new Float32Array(MAX_PULSES),pulseT=new Float32Array(MAX_PULSES),pulseSpeed=new Float32Array(MAX_PULSES);
 const home=new Float32Array(MAX_PARTICLES*3),speeds=new Float32Array(MAX_PARTICLES*3); // ループ時のドリフト用
 const themeColors=new Float32Array(MAX_PARTICLES*3),lineColors=new Float32Array(MAX_PARTICLES*3),sizeNow=new Float32Array(MAX_PARTICLES);
 const amount=new Float32Array(MAX_PARTICLES),fromAmount=new Float32Array(MAX_PARTICLES); // 0=通常の形 1=ロゴ
 const lineI=new Uint16Array(MAX_LINES),lineJ=new Uint16Array(MAX_LINES);
 let time=0,round=0,beat=0,seeded=null,used=0,morph=1,mode='',orbitAngle=0,loopAngle=0,logo=null,logoMean=0,lineRgb=[1,1,1];

 // ---------- 描画物 ----------
 const shared={uDepth:{value:0},uCamDist:{value:13.5},uKey:{value:0}};
 function layer(corners,attributes,uniforms,vertexShader,fragmentShader,order){
  const g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(corners),3));
  g.setIndex([0,1,2,2,1,3]);
  const live=[];
  for(const [name,[array,size]] of Object.entries(attributes)){
   const a=new THREE.InstancedBufferAttribute(array,size);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(name,a);live.push(a);
  }
  const m=new THREE.ShaderMaterial({uniforms:{...shared,...uniforms},vertexShader,fragmentShader,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=order;scene.add(mesh);
  // 使っている分だけGPUへ送る
  return {uniforms:m.uniforms,commit(n){g.instanceCount=n;mesh.visible=n>0;for(const a of live){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}}};
 }
 const quad=[-1,-1,0, 1,-1,0, -1,1,0, 1,1,0];
 const lines=layer([0,-.5,0, 1,-.5,0, 0,.5,0, 1,.5,0],
  {aStart:[lineStart,3],aEnd:[lineEnd,3],aColorA:[lineColorA,3],aColorB:[lineColorB,3],aAlpha:[lineAlpha,1]},
  {uResolution:{value:new THREE.Vector2(WIDTH,HEIGHT)},uThickness:{value:1},uOpacity:{value:1}},LINE_VERT,LINE_FRAG,1);
 const pulses=layer(quad,{aOffset:[pulsePos,3],aAlpha:[pulseAlpha,1]},{uColorPulse:{value:new THREE.Vector3()},uSize:{value:1}},PULSE_VERT,PULSE_FRAG,2);
 const nodes=layer(quad,{aOffset:[positions,3],aColor:[nodeColors,3],aSize:[sizeNow,1]},{uScale:{value:1},uHalo:{value:0},uMatte:{value:0},uHot:{value:1}},NODE_VERT,NODE_FRAG,3);

 // ---------- 粒子の初期配置（同じシードなら毎回同じ） ----------
 function seedParticles(){
  const s=seeded=state.seed,r=random(s);
  for(let i=0;i<MAX_PARTICLES;i++){
   const a=i*3,b=i*4;
   const u1=fract(Math.sin(s+i*12.9898)*43758.5453),u2=fract(Math.sin(s+i*78.233)*43758.5453),u3=fract(Math.sin(s+i*39.425)*43758.5453);
   drift[a]=(u1-.5)*14;drift[a+1]=(u2-.5)*8.2;drift[a+2]=(u3-.5)*8;
   for(let k=0;k<3;k++)home[a+k]=drift[a+k]*.85;
   velocities[a]=Math.cos(u1*20)*.65;velocities[a+1]=Math.sin(u2*20)*.55;velocities[a+2]=Math.cos(u3*20)*.55;
   for(let k=0;k<3;k++)speeds[a+k]=velocities[a+k];
   base[b]=u1*Math.PI*2;base[b+1]=Math.acos(2*u2-1);base[b+2]=u3;base[b+3]=(i*.61803398875)%1;
   mix[i]=u1*.6+u2*.4;sizes[i]=.68+u3*.72;
  }
  for(let p=0;p<MAX_PULSES;p++){pulseCycle[p]=-1;pulsePhase[p]=pulseT[p]=r();pulseSpeed[p]=.35+r()*.75}
 }

 // ---------- 時間 ----------
 // ループ中は、すべての動きを「1周でちょうど元に戻る」周期にそろえる
 const TAU=Math.PI*2;
 const phase=()=>fract(round+1e-9);
 // 角速度wの動きの、今の角度。1周に満たない遅い回転は、同じ勢いの往復に置き換える
 function turn(w,speed=state.speed){
  if(!state.loop)return w*time;
  const rounds=w*speed*state.loopSec/TAU,k=Math.round(rounds);
  return k?k*TAU*phase():rounds*Math.sin(TAU*phase());
 }

 // ---------- フォーメーション ----------
 const FORMATIONS={
  drift(n,move){
   if(state.loop){
    const p=phase();
    for(let i=0;i<n*3;i++){
     const reach=speeds[i]*state.speed*state.loopSec/TAU,k=Math.max(1,Math.ceil(Math.abs(reach)/1.8)),offset=base[(i/3|0)*4]*(1+i%3);
     target[i]=home[i]+reach/k*Math.sin(TAU*k*p+offset);
    }
    return;
   }
   const t=time;
   for(let i=0;i<n;i++){
    const a=i*3,phase=base[i*4];
    drift[a]+=(velocities[a]+Math.sin(t*.7+phase)*.25)*move;
    drift[a+1]+=(velocities[a+1]+Math.cos(t*.6+phase*1.3)*.22)*move;
    drift[a+2]+=(velocities[a+2]+Math.sin(t*.5+phase*.8)*.22)*move;
    for(let k=0;k<3;k++)if(Math.abs(drift[a+k])>DRIFT[k]){const side=Math.sign(drift[a+k]);drift[a+k]=side*DRIFT[k];velocities[a+k]=-side*Math.abs(velocities[a+k])}
    target[a]=drift[a];target[a+1]=drift[a+1];target[a+2]=drift[a+2];
   }
  },
  sphere(n){
   const t8=turn(.8),t15=turn(1.5);
   for(let i=0;i<n;i++){
    const b=i*4,theta=base[b]+turn(.28+base[b+2]*.2),phi=base[b+1]+Math.sin(t8+base[b])*.12,r=(base[b+3]>.5?4.4:2.9)+Math.sin(t15+i*.35)*.45;
    put(i,r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));
   }
  },
  torus(n){
   const c=Math.cos(.48),s=Math.sin(.48),t4=turn(.4),t85=turn(.85),t2=turn(2);
   for(let i=0;i<n;i++){
    const u=base[i*4]+t4,v=base[i*4+1]*2+t85,r=1.65+Math.sin(u*3+t2)*.38,d=4.2+r*Math.cos(v),y=r*Math.sin(v),z=d*Math.sin(u);
    put(i,d*Math.cos(u),y*c-z*s,y*s+z*c);
   }
  },
  wave(n){
   const cols=Math.ceil(Math.sqrt(n*1.6)),rows=Math.ceil(n/cols),t16=turn(1.6),t12=turn(1.2);
   for(let i=0;i<n;i++){
    const x=((i%cols)/Math.max(1,cols-1)-.5)*13.5,z=(Math.floor(i/cols)/Math.max(1,rows-1)-.5)*8.2;
    put(i,x,Math.sin(x*.65+t16)*1.35+Math.cos(z*.85+t12)*.85,z);
   }
  },
  pulse(n){
   const breath=1+Math.sin(turn(1.9))*.55,t25=turn(.25),t32=turn(3.2);
   for(let i=0;i<n;i++){
    const b=i*4,theta=base[b]+t25,phi=base[b+1],size=1.2+base[b+2]*3.8,r=size*breath+Math.sin(t32+size)*.35;
    put(i,r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi)*.72,r*Math.sin(phi)*Math.sin(theta));
   }
  }
 };
 function put(i,x,y,z){target[i*3]=x;target[i*3+1]=y;target[i*3+2]=z}
 const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 // 粒子ごとに少しずつ時間をずらして動かす
 const stagger=(v,i)=>smooth(v*1.5-base[i*4+3]*.5);
 // 散る→集まる→見せる→散る の1周の中で、どれだけロゴになっているか
 const gather=p=>p<.6?(p-.12)/.3:(1-p)/.22;

 // 今の時刻の粒子の行き先と、ロゴになっている度合いを求める
 function aim(n,move){
  const isLogo=state.formation==='logo'&&logo,cycle=isLogo&&state.logoCycle;
  if(!isLogo||cycle)FORMATIONS[isLogo||state.formation==='logo'?state.logoBase:state.formation](n,move);
  if(!isLogo){amount.fill(0,0,n);return}
  const all=cycle?gather(phase()):1,swayA=turn(.9),swayB=turn(.7),drift=state.logoFloat*.16;
  for(let i=0;i<n;i++){
   const a=i*3,b=i*4,e=cycle?stagger(all,i):1;
   const x=logo.points[i*2]*state.logoScale+Math.sin(swayA+base[b])*drift,y=logo.points[i*2+1]*state.logoScale+Math.cos(swayB+base[b]*3)*drift,z=((base[b+2]-.5)*1.6+Math.sin(swayB+base[b]*5)*.5)*state.logoFloat;
   if(cycle){target[a]+=(x-target[a])*e;target[a+1]+=(y-target[a+1])*e;target[a+2]+=(z-target[a+2])*e}else put(i,x,y,z);
   amount[i]=e;
  }
 }
 // 点の間隔。粒子数や画像の大きさが変わっても、ロゴの粒と線の見え方をそろえるための基準
 const spacing=()=>logo?Math.sqrt(logo.area/state.count)*state.logoScale:1;

 function connect(n){
  links.fill(0,0,n);
  const max=state.dist+(spacing()*state.logoLink-state.dist)*logoMean,maxSq=max*max,limit=state.maxLinks;
  let count=0;
  if(max<=0)return 0;
  for(let i=0;i<n&&count<MAX_LINES;i++){
   const a=i*3,x=positions[a],y=positions[a+1],z=positions[a+2];
   for(let j=i+1;j<n&&links[i]<limit&&count<MAX_LINES;j++){
    if(links[j]>=limit)continue;
    const b=j*3,dx=x-positions[b],dy=y-positions[b+1],dz=z-positions[b+2],sq=dx*dx+dy*dy+dz*dz;
    if(sq>=maxSq)continue;
    const l=count*3;
    for(let k=0;k<3;k++){lineStart[l+k]=positions[a+k];lineEnd[l+k]=positions[b+k];lineColorA[l+k]=lineColors[a+k];lineColorB[l+k]=lineColors[b+k]}
    lineI[count]=i;lineJ[count]=j;lineAlpha[count++]=1-Math.sqrt(sq)/max;
    links[i]++;links[j]++;
   }
  }
  return count;
 }

 // パルスは出発時に選んだ2粒子の間を最後まで進む
 const pulseRounds=p=>Math.max(1,Math.round(pulseSpeed[p]*state.pulseIntensity*state.speed*state.loopSec));
 function movePulses(n,lineCount,move){
  const active=state.pulseEnabled&&lineCount?Math.min(MAX_PULSES,Math.floor(32*state.pulseIntensity)):0;
  const max=state.dist+(spacing()*state.logoLink-state.dist)*logoMean;
  for(let p=0;p<active;p++){
   let cycle,u;
   if(state.loop){
    const k=state.speed?pulseRounds(p):0,v=pulsePhase[p]+k*phase(),c=Math.floor(v+1e-6);
    u=Math.max(0,v-c);cycle=k?c%k:0;
   }else{
    pulseT[p]+=pulseSpeed[p]*state.pulseIntensity*move;
    cycle=Math.max(0,pulseCycle[p]);
    if(pulseT[p]>1){pulseT[p]%=1;cycle++}
    u=pulseT[p];
   }
   if(cycle!==pulseCycle[p]||pulseA[p]>=n||pulseB[p]>=n){
    const id=Math.floor(fract(Math.sin(p*12.9898+cycle*78.233+1)*43758.5453)*lineCount);
    pulseA[p]=lineI[id];pulseB[p]=lineJ[id];pulseCycle[p]=cycle;
   }
   const a=pulseA[p]*3,b=pulseB[p]*3;
   let sq=0;
   for(let k=0;k<3;k++){const d=positions[b+k]-positions[a+k];sq+=d*d;pulsePos[p*3+k]=positions[a+k]+d*u}
   pulseAlpha[p]=Math.sin(u*Math.PI)*Math.max(0,Math.min(1,(1-Math.sqrt(sq)/max)*1.4));
  }
  pulses.commit(active);
 }

 // 音やテンポに合わせた変化。levels=[低音,中音,高音]（0〜1）
 function react(levels){
  if(state.react==='bpm'){
   // ループ中は、1周にちょうど入る拍数にそろえる
   const beats=state.loop?phase()*Math.max(1,Math.round(state.loopSec*state.bpm/60)):beat,hit=Math.exp(-5*fract(beats+1e-6));
   levels=[hit,hit*.8,hit*.6];
  }else if(state.react!=='audio'||!levels)levels=[0,0,0];
  const [low,mid,high]=levels.map(v=>v*state.reactAmount);
  scene.scale.setScalar(1+low*.12);
  nodes.uniforms.uScale.value=1+low*.8;nodes.uniforms.uHalo.value=Math.min(1,state.halo+high*.6);
  lines.uniforms.uThickness.value=state.lineWidth*(1-.5*logoMean)*(1+mid);lines.uniforms.uOpacity.value=Math.min(1,state.lineOpacity*(1+mid*.5));
 }

 // dt秒進める。dt=0なら今の時刻のまま形だけ更新する
 function step(dt,levels){
  const n=state.count,move=dt*state.speed;
  // シードが変わったら、その場で粒子を置き直す（時刻とカメラはそのまま）
  if(seeded!==state.seed){seedParticles();mode='';morph=1;used=0}
  const next=`${state.formation==='logo'&&!logo?state.logoBase:state.formation}|${state.loop}|${state.logoCycle}|${logo?.id}`;
  if(mode!==next){
   if(mode){
    from.set(positions);fromAmount.set(amount);morph=0;
    for(let i=0;i<Math.min(n,used)*3;i++)drift[i]=Math.max(-DRIFT[i%3],Math.min(DRIFT[i%3],positions[i]));
   }
   mode=next;loopAngle=state.loop?orbit():0;
  }
  time+=move;round+=dt/state.loopSec;beat+=dt*state.bpm/60;
  aim(n,move);
  // 途中で増えた粒子は、変形の途中でも行き先にそのまま現れる
  for(let i=used;i<n;i++){fromAmount[i]=amount[i];for(let k=0;k<3;k++)from[i*3+k]=target[i*3+k]}
  used=Math.max(used,n);
  if(morph<1){
   morph=Math.min(1,morph+dt/MORPH_SEC);
   for(let i=0;i<n;i++){
    const e=stagger(morph,i),a=i*3;
    for(let k=0;k<3;k++)positions[a+k]=from[a+k]+(target[a+k]-from[a+k])*e;
    amount[i]=fromAmount[i]+(amount[i]-fromAmount[i])*e;
   }
  }else positions.set(target.subarray(0,n*3));
  // ロゴになった分だけ、色・大きさを画像側へ寄せる
  logoMean=0;
  const grain=spacing()*3.1*state.logoGrain,tint=state.logoColor&&!state.matte&&logo?1:0;
  for(let i=0;i<n;i++){
   const m=amount[i],a=i*3,c=m*tint;
   logoMean+=m;sizeNow[i]=sizes[i]*(state.nodeSize+(grain-state.nodeSize)*m);
   for(let k=0;k<3;k++){
    const image=c?logo.colors[a+k]:0;
    nodeColors[a+k]=themeColors[a+k]*(1-c)+image*c;
    lineColors[a+k]=(state.lineGradient&&!state.matte?themeColors[a+k]:lineRgb[k])*(1-c)+image*c;
   }
  }
  logoMean/=n;
  nodes.uniforms.uHot.value=1-logoMean*tint;
  pulses.uniforms.uSize.value=1+(Math.min(1,grain/1.3)-1)*logoMean;
  nodes.commit(n);
  const lineCount=connect(n);lines.commit(lineCount);
  movePulses(n,lineCount,move);react(levels);
  // 自動回転も時間で進める（録画とプレビューで同じ速さになる）
  if(state.loop){const angle=orbit();orbitAngle+=angle-loopAngle;loopAngle=angle}
  else if(dt)orbitAngle-=state.autoRotate*dt*Math.PI/15;
 }
 const orbit=()=>-turn(state.autoRotate*Math.PI/15,1);
 const UP=new THREE.Vector3(0,1,0);
 // 設定のカメラ位置を、自動回転の角度だけ注視点のまわりに回す
 function place(){
  controls.target.fromArray(state.camTarget);
  camera.position.fromArray(state.camPos).sub(controls.target).applyAxisAngle(UP,orbitAngle).add(controls.target);
  camera.lookAt(controls.target);
 }
 // ドラッグやホイールの結果を、自動回転を除いた位置に直して知らせる
 controls.addEventListener('change',()=>{
  const p=camera.position.clone().sub(controls.target).applyAxisAngle(UP,-orbitAngle).add(controls.target),round3=v=>Math.round(v*1000)/1000;
  onCamera({camPos:p.toArray().map(round3),camTarget:controls.target.toArray().map(round3)});
 });

 // ---------- 見た目 ----------
 // 元の版はHEXをリニア値のまま描くため、色が濃く沈む。exactColor=trueならHEXどおりに描く
 function rgb(hex){
  const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  return state.exactColor?v:v.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
 }
 function applyLook(){
  const matte=state.matte;
  const white=[1,1,1],palette=(matte?['#FFFFFF']:state.nodeColors).map(rgb);
  for(let i=0;i<MAX_PARTICLES;i++){
   const p=mix[i]*(palette.length-1),k=Math.min(Math.floor(p),Math.max(0,palette.length-2)),f=p-k,a=palette[k],b=palette[k+1]||a;
   for(let c=0;c<3;c++)themeColors[i*3+c]=a[c]+(b[c]-a[c])*f;
  }
  lineRgb=matte?white:rgb(state.line);
  pulses.uniforms.uColorPulse.value.set(...(matte?white:rgb(state.pulse)));
  nodes.uniforms.uMatte.value=matte?1:0;
  shared.uDepth.value=state.depth;shared.uKey.value=state.keyMode?1:0;
  renderer.setClearColor(new THREE.Color(matte?'#000000':state.background),1);
  if(camera.fov!==state.fov){camera.fov=state.fov;camera.updateProjectionMatrix()}
 }
 function render(){place();shared.uCamDist.value=camera.position.distanceTo(controls.target);renderer.render(scene,camera)}

 // 今のフレームを背景なしで描き、透過情報つきの画像にする
 function transparentImage(levels){
  const matte=state.matte;
  const rt=new THREE.WebGLRenderTarget(WIDTH,HEIGHT,{samples:4}),px=new Uint8Array(WIDTH*HEIGHT*4),image=new ImageData(WIDTH,HEIGHT),out=image.data;
  try{
   state.matte=false;applyLook();step(0,levels);
   renderer.setClearColor(0,0);renderer.setRenderTarget(rt);render();
   renderer.readRenderTargetPixels(rt,0,0,WIDTH,HEIGHT,px);
  }finally{renderer.setRenderTarget(null);rt.dispose();state.matte=matte;applyLook();step(0,levels);render()}
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
   const s=((HEIGHT-1-y)*WIDTH+x)*4,d=(y*WIDTH+x)*4,a=px[s+3];
   if(!a)continue;
   for(let c=0;c<3;c++)out[d+c]=Math.min(255,px[s+c]*255/a);
   out[d+3]=a;
  }
  return image;
 }

 // 0フレーム目の状態にする
 function restart(){
  orbitAngle=0;loopAngle=0;time=0;round=0;beat=0;morph=1;mode='';used=0;
  seedParticles();applyLook();
  if(state.loop&&state.pulseEnabled&&state.speed){
   // 1周の終わり際から始まるパルスを先に進めておき、最後のコマと最初のコマをつなげる
   const active=Math.min(MAX_PULSES,Math.floor(32*state.pulseIntensity)),frames=state.loopSec/FIXED_DT,seen=new Int32Array(active).fill(-1);
   let longest=0;for(let p=0;p<active;p++)longest=Math.max(longest,state.loopSec/pulseRounds(p));
   for(let f=Math.ceil(longest/FIXED_DT);f>0;f--){
    round=1-f/frames;
    // どれかのパルスが出発するコマだけ計算すればよい
    let start=false;
    for(let p=0;p<active;p++){const k=pulseRounds(p),c=Math.floor(pulsePhase[p]+k*phase()+1e-6)%k;if(c!==seen[p]){seen[p]=c;start=true}}
    if(start)step(0);
   }
   round=0;orbitAngle=0;loopAngle=0;
  }
  step(0);
 }
 // 途中の状態の保存と復元。粒子は使ったことのある数だけ持つ
 const perParticle=[[positions,3],[drift,3],[velocities,3],[from,3],[amount,1],[fromAmount,1]],perPulse=[pulseA,pulseB,pulseCycle,pulseT];
 function save(){return {scalars:[time,round,beat,morph,orbitAngle,loopAngle],mode,used,seed:seeded,arrays:[...perParticle.map(([a,size])=>a.slice(0,used*size)),...perPulse.map(a=>a.slice())]}}
 function load(s){
  // 保存されていない粒子は、シードから作った最初の状態に戻る
  const seed=state.seed;state.seed=s.seed;seedParticles();state.seed=seed;
  [time,round,beat,morph,orbitAngle,loopAngle]=s.scalars;mode=s.mode;used=s.used;
  [...perParticle.map(v=>v[0]),...perPulse].forEach((a,i)=>a.set(s.arrays[i]));
 }
 function setLogo(data){logo=data&&{...data,id:(logo?.id||0)+1}}
 seedParticles();applyLook();step(0);render();
 return {step,render,setLogo,applyLook,restart,transparentImage,save,load,controls};
}
