// Plexus の描画エンジン（粒子・接続線・データパルス）。UIと録画は index.html 側が持つ。
import * as THREE from 'three';
import {OrbitControls} from './vendor/OrbitControls.r170.js';

export const WIDTH=1920, HEIGHT=1080, FIXED_DT=1/30, MAX_PARTICLES=500;
const MAX_LINES=8000, MAX_PULSES=220, MORPH_SEC=1.4;
const DRIFT=[7.4,4.3,4.2]; // ドリフトの範囲（半分の幅・高さ・奥行き）
const VIEWS={front:[0,1.2,13.5],angle:[7.5,6.5,9.5],top:[0,13.5,.02]};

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
uniform float uThickness,uOpacity,uKey,uGradient;
uniform vec3 uColorLine;
varying float vAlpha,vEdge,vHalf;
varying vec3 vColor;
${DEPTH}
void main(){
 vec4 viewA=modelViewMatrix*vec4(aStart,1.0),viewB=modelViewMatrix*vec4(aEnd,1.0);
 vec4 a=projectionMatrix*viewA,b=projectionMatrix*viewB;
 vAlpha=0.0;vEdge=0.0;vHalf=1.0;vColor=uColorLine;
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
 vColor=mix(uColorLine,mix(aColorA,aColorB,t),uGradient);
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
uniform float uHalo,uKey,uMatte;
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
 gl_FragColor=vec4(mix(mix(vColor,vec3(1.0),hot*0.35),vec3(1.0),uMatte),a);
}`;
const PULSE_VERT=/* glsl */`
attribute vec3 aOffset;
attribute float aAlpha;
uniform float uKey;
varying vec2 vUv;
varying float vAlpha;
${DEPTH}
void main(){
 vUv=position.xy;
 vec4 center=modelViewMatrix*vec4(aOffset,1.0);
 float s=aAlpha*depthFade(-center.z);
 vAlpha=mix(s,step(0.02,s),uKey);
 center.xy+=position.xy*0.095*mix(1.0,sqrt(max(s,0.0)),uKey);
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

export function createPlexusEngine({canvas,state}){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,alpha:false,powerPreference:'high-performance'});
 renderer.toneMapping=THREE.NoToneMapping;
 renderer.setPixelRatio(1);renderer.setSize(WIDTH,HEIGHT,false);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(state.fov,WIDTH/HEIGHT,.1,100);
 const controls=new OrbitControls(camera,canvas);
 controls.enableDamping=true;controls.dampingFactor=.06;controls.minDistance=4;controls.maxDistance=30;

 // ---------- バッファ ----------
 const positions=new Float32Array(MAX_PARTICLES*3),target=new Float32Array(MAX_PARTICLES*3),drift=new Float32Array(MAX_PARTICLES*3),from=new Float32Array(MAX_PARTICLES*3);
 const velocities=new Float32Array(MAX_PARTICLES*3),base=new Float32Array(MAX_PARTICLES*4);
 const mix=new Float32Array(MAX_PARTICLES),sizes=new Float32Array(MAX_PARTICLES),nodeColors=new Float32Array(MAX_PARTICLES*3),links=new Uint16Array(MAX_PARTICLES);
 const lineStart=new Float32Array(MAX_LINES*3),lineEnd=new Float32Array(MAX_LINES*3),lineColorA=new Float32Array(MAX_LINES*3),lineColorB=new Float32Array(MAX_LINES*3),lineAlpha=new Float32Array(MAX_LINES);
 const pulsePos=new Float32Array(MAX_PULSES*3),pulseAlpha=new Float32Array(MAX_PULSES),pulseLine=new Int32Array(MAX_PULSES),pulseT=new Float32Array(MAX_PULSES),pulseSpeed=new Float32Array(MAX_PULSES);
 let time=0,morph=1,formation=state.formation,orbitAngle=0;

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
  {uResolution:{value:new THREE.Vector2(WIDTH,HEIGHT)},uThickness:{value:1},uOpacity:{value:1},uGradient:{value:0},uColorLine:{value:new THREE.Vector3()}},LINE_VERT,LINE_FRAG,1);
 const pulses=layer(quad,{aOffset:[pulsePos,3],aAlpha:[pulseAlpha,1]},{uColorPulse:{value:new THREE.Vector3()}},PULSE_VERT,PULSE_FRAG,2);
 const nodes=layer(quad,{aOffset:[positions,3],aColor:[nodeColors,3],aSize:[sizes,1]},{uScale:{value:1},uHalo:{value:0},uMatte:{value:0}},NODE_VERT,NODE_FRAG,3);

 // ---------- 粒子の初期配置（同じシードなら毎回同じ） ----------
 function seedParticles(){
  const s=state.seed,r=random(s);
  for(let i=0;i<MAX_PARTICLES;i++){
   const a=i*3,b=i*4;
   const u1=fract(Math.sin(s+i*12.9898)*43758.5453),u2=fract(Math.sin(s+i*78.233)*43758.5453),u3=fract(Math.sin(s+i*39.425)*43758.5453);
   drift[a]=(u1-.5)*14;drift[a+1]=(u2-.5)*8.2;drift[a+2]=(u3-.5)*8;
   velocities[a]=Math.cos(u1*20)*.65;velocities[a+1]=Math.sin(u2*20)*.55;velocities[a+2]=Math.cos(u3*20)*.55;
   base[b]=u1*Math.PI*2;base[b+1]=Math.acos(2*u2-1);base[b+2]=u3;base[b+3]=(i*.61803398875)%1;
   mix[i]=u1*.6+u2*.4;sizes[i]=.68+u3*.72;
  }
  for(let p=0;p<MAX_PULSES;p++){pulseLine[p]=p%120;pulseT[p]=r();pulseSpeed[p]=.35+r()*.75}
 }

 // ---------- フォーメーション ----------
 const FORMATIONS={
  drift(t,n,move){
   for(let i=0;i<n;i++){
    const a=i*3,phase=base[i*4];
    drift[a]+=(velocities[a]+Math.sin(t*.7+phase)*.25)*move;
    drift[a+1]+=(velocities[a+1]+Math.cos(t*.6+phase*1.3)*.22)*move;
    drift[a+2]+=(velocities[a+2]+Math.sin(t*.5+phase*.8)*.22)*move;
    for(let k=0;k<3;k++)if(Math.abs(drift[a+k])>DRIFT[k]){const side=Math.sign(drift[a+k]);drift[a+k]=side*DRIFT[k];velocities[a+k]=-side*Math.abs(velocities[a+k])}
    target[a]=drift[a];target[a+1]=drift[a+1];target[a+2]=drift[a+2];
   }
  },
  sphere(t,n){
   for(let i=0;i<n;i++){
    const b=i*4,theta=base[b]+t*(.28+base[b+2]*.2),phi=base[b+1]+Math.sin(t*.8+base[b])*.12,r=(base[b+3]>.5?4.4:2.9)+Math.sin(t*1.5+i*.35)*.45;
    put(i,r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));
   }
  },
  torus(t,n){
   const c=Math.cos(.48),s=Math.sin(.48);
   for(let i=0;i<n;i++){
    const u=base[i*4]+t*.4,v=base[i*4+1]*2+t*.85,r=1.65+Math.sin(u*3+t*2)*.38,d=4.2+r*Math.cos(v),y=r*Math.sin(v),z=d*Math.sin(u);
    put(i,d*Math.cos(u),y*c-z*s,y*s+z*c);
   }
  },
  wave(t,n){
   const cols=Math.ceil(Math.sqrt(n*1.6)),rows=Math.ceil(n/cols);
   for(let i=0;i<n;i++){
    const x=((i%cols)/Math.max(1,cols-1)-.5)*13.5,z=(Math.floor(i/cols)/Math.max(1,rows-1)-.5)*8.2;
    put(i,x,Math.sin(x*.65+t*1.6)*1.35+Math.cos(z*.85+t*1.2)*.85,z);
   }
  },
  pulse(t,n){
   const breath=1+Math.sin(t*1.9)*.55;
   for(let i=0;i<n;i++){
    const b=i*4,theta=base[b]+t*.25,phi=base[b+1],size=1.2+base[b+2]*3.8,r=size*breath+Math.sin(t*3.2+size)*.35;
    put(i,r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi)*.72,r*Math.sin(phi)*Math.sin(theta));
   }
  }
 };
 function put(i,x,y,z){target[i*3]=x;target[i*3+1]=y;target[i*3+2]=z}

 function connect(n){
  links.fill(0,0,n);
  const max=state.dist,maxSq=max*max,limit=state.maxLinks;
  let count=0;
  for(let i=0;i<n&&count<MAX_LINES;i++){
   const a=i*3,x=positions[a],y=positions[a+1],z=positions[a+2];
   for(let j=i+1;j<n&&links[i]<limit&&count<MAX_LINES;j++){
    if(links[j]>=limit)continue;
    const b=j*3,dx=x-positions[b],dy=y-positions[b+1],dz=z-positions[b+2],sq=dx*dx+dy*dy+dz*dz;
    if(sq>=maxSq)continue;
    const l=count*3;
    for(let k=0;k<3;k++){lineStart[l+k]=positions[a+k];lineEnd[l+k]=positions[b+k];lineColorA[l+k]=nodeColors[a+k];lineColorB[l+k]=nodeColors[b+k]}
    lineAlpha[count++]=1-Math.sqrt(sq)/max;
    links[i]++;links[j]++;
   }
  }
  return count;
 }

 // dt秒進める。dt=0なら今の時刻のまま形だけ更新する
 function step(dt){
  const n=state.count,move=dt*state.speed;
  if(formation!==state.formation){
   from.set(positions);morph=0;formation=state.formation;
   if(formation==='drift')for(let i=0;i<n*3;i++)drift[i]=Math.max(-DRIFT[i%3],Math.min(DRIFT[i%3],positions[i]));
  }
  time+=move;
  FORMATIONS[formation](time,n,move);
  if(morph<1){
   morph=Math.min(1,morph+dt/MORPH_SEC);
   const e=morph*morph*(3-2*morph);
   for(let i=0;i<n*3;i++)positions[i]=from[i]+(target[i]-from[i])*e;
  }else positions.set(target);
  nodes.commit(n);
  const lineCount=connect(n);lines.commit(lineCount);
  const active=state.pulseEnabled&&lineCount?Math.min(MAX_PULSES,Math.floor(32*state.pulseIntensity)):0;
  for(let p=0;p<active;p++){
   pulseT[p]+=pulseSpeed[p]*state.pulseIntensity*move;
   if(pulseT[p]>1){pulseT[p]%=1;pulseLine[p]=(pulseLine[p]*7+p*13+1)%lineCount}
   const id=pulseLine[p]%lineCount,l=id*3,u=pulseT[p];
   for(let k=0;k<3;k++)pulsePos[p*3+k]=lineStart[l+k]+(lineEnd[l+k]-lineStart[l+k])*u;
   pulseAlpha[p]=Math.sin(u*Math.PI)*Math.min(1,lineAlpha[id]*1.4);
  }
  pulses.commit(active);
  // 自動回転も時間で進める（録画とプレビューで同じ速さになる）
  if(state.autoRotate&&dt)rotate(-state.autoRotate*dt*Math.PI/15);
  controls.update();
 }
 const UP=new THREE.Vector3(0,1,0);
 function rotate(angle){orbitAngle+=angle;camera.position.sub(controls.target).applyAxisAngle(UP,angle).add(controls.target)}
 // ドラッグの慣性を止める
 function settle(){
  const p=camera.position.clone(),t=controls.target.clone();
  controls.enableDamping=false;controls.update();camera.position.copy(p);controls.target.copy(t);controls.enableDamping=true;controls.update();
 }

 // ---------- 見た目 ----------
 // 元の版はHEXをリニア値のまま描くため、色が濃く沈む。exactColor=trueならHEXどおりに描く
 function rgb(hex){
  const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  return state.exactColor?v:v.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
 }
 function applyLook(matte=state.matte){
  const white=[1,1,1],palette=(matte?['#FFFFFF']:state.nodeColors).map(rgb);
  for(let i=0;i<MAX_PARTICLES;i++){
   const p=mix[i]*(palette.length-1),k=Math.min(Math.floor(p),Math.max(0,palette.length-2)),f=p-k,a=palette[k],b=palette[k+1]||a;
   for(let c=0;c<3;c++)nodeColors[i*3+c]=a[c]+(b[c]-a[c])*f;
  }
  lines.uniforms.uColorLine.value.set(...(matte?white:rgb(state.line)));
  lines.uniforms.uGradient.value=state.lineGradient&&!matte?1:0;
  lines.uniforms.uThickness.value=state.lineWidth;lines.uniforms.uOpacity.value=state.lineOpacity;
  pulses.uniforms.uColorPulse.value.set(...(matte?white:rgb(state.pulse)));
  nodes.uniforms.uScale.value=state.nodeSize;nodes.uniforms.uHalo.value=state.halo;nodes.uniforms.uMatte.value=matte?1:0;
  shared.uDepth.value=state.depth;shared.uKey.value=state.keyMode?1:0;
  renderer.setClearColor(new THREE.Color(matte?'#000000':state.background),1);
  if(camera.fov!==state.fov){camera.fov=state.fov;camera.updateProjectionMatrix()}
 }
 function render(){shared.uCamDist.value=camera.position.distanceTo(controls.target);renderer.render(scene,camera)}

 // 今のフレームを背景なしで描き、透過情報つきの画像にする
 function transparentImage(){
  const rt=new THREE.WebGLRenderTarget(WIDTH,HEIGHT,{samples:4}),px=new Uint8Array(WIDTH*HEIGHT*4),image=new ImageData(WIDTH,HEIGHT),out=image.data;
  try{
   applyLook(false);step(0);
   renderer.setClearColor(0,0);renderer.setRenderTarget(rt);render();
   renderer.readRenderTargetPixels(rt,0,0,WIDTH,HEIGHT,px);
  }finally{renderer.setRenderTarget(null);rt.dispose();applyLook();step(0);render()}
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
   const s=((HEIGHT-1-y)*WIDTH+x)*4,d=(y*WIDTH+x)*4,a=px[s+3];
   if(!a)continue;
   for(let c=0;c<3;c++)out[d+c]=Math.min(255,px[s+c]*255/a);
   out[d+3]=a;
  }
  return image;
 }

 function setView(name){controls.target.set(0,0,0);camera.position.set(...VIEWS[name]);orbitAngle=0;settle()}
 function restart(){
  settle();rotate(-orbitAngle);orbitAngle=0;
  time=0;morph=1;formation=state.formation;
  seedParticles();applyLook();step(0);
 }
 seedParticles();setView('front');applyLook();step(0);render();
 return {step,render,applyLook,restart,setView,transparentImage,
  getCamera:()=>[...camera.position.toArray(),...controls.target.toArray()],
  setCamera(v){camera.position.fromArray(v,0);controls.target.fromArray(v,3);orbitAngle=0;settle()}};
}
