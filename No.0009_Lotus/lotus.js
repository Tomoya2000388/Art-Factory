// 蓮の描画エンジン（Three.js r128）。絵は設定と時刻だけで決まる
import * as GL from './shaders.js?v=20261228-1';
const THREE=window.THREE;
export const FPS=30,MAX=160;
const TAU=Math.PI*2,RAD=Math.PI/180,FOV=40;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),fract=v=>v-Math.floor(v),lerp=(a,b,t)=>a+(b-a)*t;
const smooth=p=>{p=clamp(p);return p*p*(3-2*p)},back=p=>1+2.2*(p-1)**3+1.2*(p-1)**2;
const hash=(n,s=0)=>{let h=Math.imul(n^0x9e3779b9,0x85ebca6b)^Math.imul(s+1,0xc2b2ae35);h=Math.imul(h^h>>>13,0x27d4eb2f);h=Math.imul(h^h>>>15,0x2c1b3c6d);return ((h^h>>>16)>>>0)/4294967296};
export const totalFrames=s=>s.play==='loop'?Math.round(s.loopSec*FPS):s.play==='once'?Math.max(1,Math.round((s.inSec+s.holdSec+s.outSec)*FPS)):Infinity;
// 1周にちょうど入る拍の数（ループのときだけテンポをそろえる）
export const beats=s=>s.play==='loop'?Math.max(1,Math.round(s.loopSec*s.bpm/60/s.beatEvery)):0;
export const keyColor=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return g>90&&g>r*1.4&&g>b*1.4?'green':b>90&&b>r*1.4&&b>g*1.4?'blue':''};

// 花の形。段は [枚数, 長さ, 幅, くぼみ, 反り, 半径, 閉じた角度, 開いた角度, 高さ]（内側から）
const fan=(n,f)=>Array.from({length:n},(_,i)=>f(n>1?i/(n-1):1));
const FORMS={
 lotus:{tiers:[[6,1.68,.84,.30,.05,.36,.16,.64,.16],[8,2.05,1.02,.34,.16,.48,.26,.98,.10],[10,2.35,1.18,.36,.28,.58,.38,1.34,.03]]},
 lily:{sharp:1.25,tiers:fan(4,k=>[Math.round(7+k*6),1.45+k*.95,.6+k*.12,.2,.08+k*.1,.34+k*.24,.12+k*.26,.5+k*.98,.16-k*.13])},
 thousand:{tiers:fan(7,k=>[Math.round(7+k*13),.85+k*1.5,.42+k*.42,.2+k*.1,.04+k*.24,.3+k*.32,.1+k*.32,.28+k*1.2,.24-k*.22])},
 round:{sharp:.55,tiers:fan(3,k=>[5+Math.round(k*3),1.45+k*.75,1.25+k*.55,.42+k*.1,-.05+k*.2,.32+k*.26,.12+k*.2,.55+k*.78,.16-k*.13])},
 sword:{sharp:1.9,tiers:fan(4,k=>[6+Math.round(k*4),1.6+k*1.2,.95+k*.25,.38,.35+k*.35,.34+k*.24,.14+k*.22,.5+k*.8,.16-k*.13])},
 mum:{sharp:.7,tiers:fan(5,k=>[Math.round(12+k*16),1.1+k*1.5,.26+k*.1,.1,-.15+k*.2,.32+k*.3,.1+k*.3,.35+k*1.15,.2-k*.18])},
 crystal:{facet:true,sharp:1.1,tiers:fan(3,k=>[6+Math.round(k*3),1.6+k*.85,.8+k*.4,.3,.05+k*.2,.36+k*.22,.16+k*.22,.6+k*.72,.16-k*.13])}
};
function petalGeometry([,length,width,cup,curl],sharp=1,facet=false,U=14,V=20){
 if(facet){U=2;V=4}
 let g=new THREE.BufferGeometry();const P=[],T=[],I=[];
 for(let j=0;j<=V;j++){
  const v=j/V,pinch=v>.82?Math.cos((v-.82)/.18*Math.PI*.48):1;
  const w=width*.5*Math.pow(Math.max(0,Math.sin(Math.pow(v,.72)*Math.PI)),sharp)*(1-.18*v**3)*pinch;
  const out=Math.sin(v*Math.PI*.78)*length*.38-Math.pow(v,2.6)*curl;
  for(let i=0;i<=U;i++){const u=i/U,n=u*2-1;P.push(n*w,v*length,out-(1-n*n)*cup*Math.sin(v*Math.PI));T.push(u,v)}
 }
 for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+1,c=a+U+1,d=c+1;I.push(a,b,d,a,d,c)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);
 if(facet)g=g.toNonIndexed();
 g.computeVertexNormals();return g;
}
function leafGeometry(){
 // 切れ込みの入った、浅い皿の形
 const g=new THREE.BufferGeometry(),P=[],T=[],I=[],U=44,V=8;
 for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
  const v=j/V,u=i/U,a=.12+u*(TAU-.24),r=v*(1+.025*Math.sin(a*9)*v);
  P.push(Math.cos(a)*r,.14*v**3+.02*Math.sin(a*7)*v*v,Math.sin(a)*r);T.push(u,v);
 }
 for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+1,c=a+U+1,d=c+1;I.push(a,d,b,a,c,d)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);g.computeVertexNormals();return g;
}

export function createEngine({canvas,state:s,onLost,onCamera}){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(1);renderer.autoClear=false;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost()});
 const v3=()=>new THREE.Vector3(),scene=new THREE.Scene(),group=new THREE.Group();scene.add(group);
 const camera=new THREE.PerspectiveCamera(FOV,1,.1,400),controls=new THREE.OrbitControls(camera,canvas);
 controls.enableDamping=true;controls.dampingFactor=.06;controls.minDistance=3;controls.maxDistance=160;
 controls.addEventListener('change',()=>{s.cam=camera.position.toArray();s.target=controls.target.toArray();onCamera()});

 const col=()=>({value:new THREE.Color()}),num=(v=0)=>({value:v});
 // 全部の材質で共有する値
 const U={pal:{value:Array.from({length:6},()=>new THREE.Color())},palN:num(1),sepA:col(),sepB:col(),stamenC:col(),coreC:col(),leafC:col(),dustC:col(),
  glow:num(1),lineW:num(2),near:num(0),far:num(1),hueTime:num(),mirrorPass:num(),wob:num(),fin:num(),depthOut:num(),guard:num(1),remap:num(),keyBlue:num(),
  unit:num(1),shape:num(),power:num(),turn:num(),rays:num(24)};
 const over={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
 const mats=Array.from({length:8},(_,KIND)=>new THREE.ShaderMaterial({defines:{KIND},uniforms:U,vertexShader:GL.partVertex,fragmentShader:GL.partFragment,side:THREE.DoubleSide,extensions:{derivatives:true},...(KIND===5||KIND===6?over:{blending:THREE.NoBlending})}));
 // ガラスだけは、重なりを足し合わせる
 let additive=null;
 function finishMode(add){
  if(add===additive)return;additive=add;
  mats.forEach((m,i)=>{if(i===5||i===6)return;m.transparent=add;m.depthWrite=!add;m.blending=add?THREE.CustomBlending:THREE.NoBlending;m.blendSrc=m.blendDst=THREE.OneFactor;m.needsUpdate=true});
 }

 // ---------- 部品 ----------
 function part(geometry,kind,max){
  const mesh=new THREE.InstancedMesh(geometry,mats[kind],Math.max(1,max)),info=new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1,max)*2),2);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);info.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('info',info);
  mesh.frustumCulled=false;mesh.count=0;group.add(mesh);
  return {mesh,a:mesh.instanceMatrix.array,info:info.array,n:0,
   add(m,h=0,l=1){m.toArray(this.a,this.n*16);this.info[this.n*2]=h;this.info[this.n*2+1]=l;this.n++},
   done(){mesh.count=this.n;mesh.visible=this.n>0;mesh.instanceMatrix.needsUpdate=info.needsUpdate=true;this.n=0},
   free(){group.remove(mesh);geometry.dispose();mesh.dispose()}};
 }
 const LEAVES=60,RIPPLES=24,SHOWER=240,DUST=1500;
 const leaf=part(leafGeometry(),2,LEAVES),ripple=part((()=>{const g=new THREE.PlaneGeometry(2,2);g.rotateX(-Math.PI/2);return g})(),6,RIPPLES);
 let P=null,key='',tiers=[],perFlower=0;
 function build(){
  const N=count(),lod=N<=6?[20,28]:N<=64?[14,20]:[8,12],k=[s.form,s.curl,s.petalMul,N].join();
  if(k===key)return;key=k;if(P)for(const p of Object.values(P).flat())p.free();
  const f=FORMS[s.form];
  tiers=f.tiers.map(t=>{const c=t.slice();c[0]=Math.max(3,Math.round(t[0]*s.petalMul));c[4]+=s.curl;return c});
  perFlower=tiers.reduce((a,t)=>a+t[0],0);
  const sphere=(r,a=16,b=12)=>new THREE.SphereGeometry(r,a,b),place=(g,y)=>{g.translate(0,y,0);return g};
  P={
   petals:tiers.map(t=>part(petalGeometry(t,f.sharp,f.facet,...lod),0,N*t[0])),
   sepals:part(petalGeometry([6,1.38,.76,.22,.35],1,f.facet,8,12),1,N*6),
   calyx:part(place(new THREE.CylinderGeometry(.62,.14,.68,24,4),.06),1,N),
   stub:part(place(new THREE.CylinderGeometry(.11,.08,.45,14),-.42),4,N),
   jewel:part(place(sphere(.14,12,10),-.66),3,N),
   core:part(sphere(.34),3,N),pod:part(place(new THREE.CylinderGeometry(.56,.22,.5,28),0),7,N),
   stamens:part(sphere(.055,8,6),4,N*26),ring:part((()=>{const g=new THREE.RingGeometry(1.75,1.86,64);g.rotateX(-Math.PI/2);return g})(),5,N),
   stem:part(place(new THREE.CylinderGeometry(.09,.12,1,10),-.5),4,N),
   shower:part(petalGeometry(tiers[Math.min(1,tiers.length-1)],f.sharp,f.facet,8,12),0,SHOWER)
  };
 }
 // 粒
 const dustGeo=new THREE.BufferGeometry(),dustPos=new THREE.BufferAttribute(new Float32Array(DUST*3),3),dustInfo=new THREE.BufferAttribute(new Float32Array(DUST*2),2);
 dustGeo.setAttribute('position',dustPos);dustGeo.setAttribute('info',dustInfo);
 const dust=new THREE.Points(dustGeo,new THREE.ShaderMaterial({uniforms:U,vertexShader:GL.dustVertex,fragmentShader:GL.dustFragment,...over}));dust.frustumCulled=false;dust.renderOrder=3;scene.add(dust);
 const halo=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:U,vertexShader:GL.planeVertex,fragmentShader:GL.haloFragment,...over,transparent:false,depthTest:false}));halo.renderOrder=-5;halo.frustumCulled=false;scene.add(halo);

 // ---------- 合成 ----------
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),flat=new THREE.Scene(),flatCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;flat.add(quad);
 const pass=(fragmentShader,uniforms)=>new THREE.ShaderMaterial({uniforms,vertexShader:GL.flatVertex,fragmentShader,depthTest:false,depthWrite:false,blending:THREE.NoBlending});
 const target=renderer.capabilities.isWebGL2?new THREE.WebGLMultisampleRenderTarget(4,4,{format:THREE.RGBAFormat}):new THREE.WebGLRenderTarget(4,4,{format:THREE.RGBAFormat});
 const small=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,{format:THREE.RGBAFormat,depthBuffer:false}));
 const blur=pass(GL.blurFragment,{map:num(),dir:{value:new THREE.Vector2()}});
 const comp=pass(GL.compositeFragment,{map:{value:target.texture},blur:{value:small[0].texture},back:col(),chroma:num(),bloom:num(),aspect:num(1),fold:num(),flip:num(),mode:num(),guard:U.guard,remap:U.remap,keyBlue:U.keyBlue});
 const draw=(m,t)=>{quad.material=m;renderer.setRenderTarget(t);renderer.render(flat,flatCam)};
 let W=0,H=0,aspect=1;
 function resize(w,h){
  if(w===W&&h===H)return;W=w;H=h;aspect=w/h;renderer.setSize(w,h,false);target.setSize(w,h);small.forEach(t=>t.setSize(w>>2,h>>2));
  camera.aspect=aspect;camera.updateProjectionMatrix();
 }

 // ---------- 時間 ----------
 // 速さを変えても絵が飛ばないように、終わりのない再生ではずれを足して続ける
 const off={flowSpeed:0,bloomSpeed:0,tumbleSpeed:0};
 function retime(k,from,to,frame){if(s.play==='endless')off[k]+=frame/FPS*(from-to)}
 function resetTime(){for(const k in off)off[k]=0}
 let t=0;
 // 角速度 rate の回転量。ループでは1周で整数回にそろえる
 function ang(rate,name){
  if(name){if(s.play!=='loop')return rate*(s[name]*t+off[name]);rate*=s[name]}
  if(s.play!=='loop'||!rate)return rate*t;
  const T=s.loopSec;return Math.sign(rate)*Math.max(1,Math.round(Math.abs(rate)*T/TAU))*TAU*t/T;
 }
 const travel=(u,rate)=>fract(u+ang(TAU*rate,'flowSpeed')/TAU);

 // ---------- 並べ方 ----------
 const pos=v3(),nrm=v3(),Y=new THREE.Vector3(0,1,0),FRONT=new THREE.Vector3(0,0,1);
 const gridRows=()=>Math.max(1,Math.round(Math.sqrt(s.count/aspect)));
 const count=()=>s.layout==='single'?1:s.layout==='grid'?gridRows()*Math.max(1,Math.round(s.count/gridRows())):s.count; // 壁は端の段が欠けない数にする
 const viewH=2*26.5*Math.tan(FOV/2*RAD); // 正面カメラで見える高さ
 let size=1,cut=1;
 const LAY={
  flow(i,N,h){
   const v=1.65+h(1)*1.45,d=s.depthSpread,wide=Math.max(1,aspect),even=fract(i*.618034+hash(s.seed,99)+h(2)*.16); // evenで上下のかたよりを防ぐ
   if(s.dir==='left'||s.dir==='right'){
    const half=16*wide,u=travel((i+h(0))/N,v/(half*2));cut=Math.min(u,1-u)*12;
    pos.set((s.dir==='left'?1:-1)*(half-u*half*2),(even-.5)*14.5*d,(h(3)-.5)*13*d);
   }else if(s.dir==='up'||s.dir==='down'){
    const u=travel((i+h(0))/N,v/32);cut=Math.min(u,1-u)*12;pos.set((even-.5)*viewH*.95*Math.max(.6,aspect)*d,(s.dir==='up'?-1:1)*(16-u*32),(h(3)-.5)*13*d);
   }else{
    const u=travel((i+h(0))/N,v/60);cut=Math.min(u,1-u)*9;pos.set((even-.5)*24*Math.max(.7,aspect)*d,(h(3)-.5)*22*d,(s.dir==='near'?1:-1)*(u*68-34)-10);
   }
  },
  single(){pos.set(0,-.35*2.4*s.scaleMult,0);size=2.4;nrm.set(0,1,0)},
  ring(i,N){const a=i/N*TAU+ang(.3,'flowSpeed'),R=6.7*s.depthSpread;pos.set(Math.cos(a)*R*Math.max(1,Math.min(2.2,aspect)),Math.sin(a)*R,0);nrm.copy(FRONT);size=clamp(13/N,.45,1.25)},
  mandala(i){
   // 中心に1輪、外へ 6・12・18…輪
   let k=0,n=i;while(n>=Math.max(1,k*6)){n-=Math.max(1,k*6);k++}
   const c=Math.max(1,k*6),a=(n+(k%2)*.5)/c*TAU+(k?ang(.24/Math.sqrt(k),'flowSpeed')*(k%2?1:-1):0),R=k*3.5*s.depthSpread;
   pos.set(Math.cos(a)*R,Math.sin(a)*R,-k*.5);nrm.copy(FRONT);size=k?.62:.95;
  },
  grid(i,N){
   const rows=gridRows(),cols=N/rows,c=i%cols,r=Math.floor(i/cols),cell=viewH/rows,wide=Math.max(cols*cell,viewH*aspect+cell);
   const u=travel((c+(r%2)*.5+.25)/cols,.6/wide);pos.set((.5-u)*wide*s.depthSpread,((r+.5)/rows-.5)*viewH*s.depthSpread,0);nrm.copy(FRONT);size=cell/6.2;
  },
  helix(i,N){const u=travel(i/N,.035);cut=Math.min(u,1-u)*7;const a=u*TAU*3;pos.set(Math.cos(a)*5.6*s.depthSpread,(u-.5)*25,Math.sin(a)*5.6*s.depthSpread);nrm.set(Math.cos(a),.55,Math.sin(a)).normalize();size=.85},
  sphere(i,N){const z=1-2*(i+.5)/N,w=Math.sqrt(1-z*z),a=i*2.39996+ang(.3,'flowSpeed');nrm.set(w*Math.cos(a),z,w*Math.sin(a));pos.copy(nrm).multiplyScalar(5.8*s.depthSpread);size=clamp(5.2/Math.sqrt(N),.35,1.3)},
  tunnel(i,N){const per=9,rings=Math.max(1,Math.ceil(N/per)),r=Math.floor(i/per),u=travel(r/rings,.055);cut=Math.min(u*5,(1-u)*9);const a=(i%per+(r%2)*.5)/per*TAU,R=8*s.depthSpread;pos.set(Math.cos(a)*R*clamp(aspect,.8,1.8),Math.sin(a)*R,u*92-66);nrm.set(-Math.cos(a),-Math.sin(a),.8).normalize();size=1},
  burst(i,N,h){const u=travel(i/N,.09),a=i*2.39996,R=Math.pow(u,.8)*15*Math.max(1,aspect)*s.depthSpread;pos.set(Math.cos(a)*R,Math.sin(a)*R,(h(3)-.3)*10*u);nrm.set(Math.cos(a)*.8,Math.sin(a)*.8,1).normalize();size=.25+u*1.05;cut=Math.min(u*7,(1-u)*7)},
  pond(i){
   const wide=34*Math.max(1,aspect*.8),u=travel(i*.75487766+.5,.35/wide);cut=Math.min(u,1-u)*14;
   pos.set((.5-u)*wide,0,(fract(i*.56984029+.55)*28-19)*s.depthSpread);nrm.copy(Y);size=.92;
  }
 };
 const REACH={flow:13,single:7,ring:9,mandala:12,grid:5,helix:13,sphere:8,tunnel:50,burst:12,pond:20};

 // ---------- 向き ----------
 const euler=new THREE.Euler(0,0,0,'YXZ'),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),axis=v3();
 function orient(i,h){
  const sp=s.angleSpread,yaw=h(10)*TAU,sign=h(11)<.5?-1:1;let rate;
  axis.set(h(12)-.5,h(13)-.5,h(14)-.5);if(axis.lengthSq()<.001)axis.set(.5,.8,.3);axis.normalize();
  if(s.orient==='omni'||s.orient==='zeroG'){
   euler.set(Math.acos(h(15)*2-1)*sp,yaw,(h(16)-.5)*TAU*sp);q0.setFromEuler(euler);rate=s.orient==='omni'?.28+h(17)*.45:.65+h(17)*.75;
  }else if(s.orient==='stage'){
   euler.set(([.48,.32,.68,.92,.18][i%5]*Math.PI+(h(15)-.5)*.25)*sp,yaw,(h(16)-.5)*1.4*sp);q0.setFromEuler(euler);axis.set((h(12)-.5)*.5,.85,(h(14)-.5)*.6).normalize();rate=.22+h(17)*.3;
  }else if(s.orient==='parade'){
   euler.set((.45+h(15)*.85)*sp,yaw,(h(16)-.5)*.9*sp);q0.setFromEuler(euler);axis.set(.25,.9,.25).normalize();rate=.2+h(17)*.25;
  }else{ // 向きをそろえる：外向き・正面・上
   q0.setFromUnitVectors(Y,s.orient==='out'?nrm:s.orient==='front'?FRONT:Y);
   euler.set((h(15)-.5)*1.5*sp,sp?yaw:0,(h(16)-.5)*1.5*sp);q0.multiply(q1.setFromEuler(euler));axis.copy(Y);rate=.3+h(17)*.15;
  }
  q0.multiply(q1.setFromAxisAngle(axis,ang(rate*sign,'tumbleSpeed')));
  const w=.14*sp*s.float,ph=h(18)*TAU;
  if(w){euler.set(Math.sin(ang(.95)+ph)*w,Math.cos(ang(.75)+ph)*w,Math.sin(ang(.85)+ph*1.3)*w);q0.multiply(q2.setFromEuler(euler))}
 }

 // ---------- 咲き方 ----------
 const spot=()=>s.order==='left'?clamp(pos.x/(viewH*Math.max(1,aspect))+.5):s.order==='center'?clamp(Math.hypot(pos.x/Math.max(1,aspect),pos.y,s.layout==='pond'?pos.z:0)/(viewH*.62)):0;
 let pulse=1;
 function bloomOf(h){
  pulse=1;
  if(s.bloom==='hold')return clamp(1+Math.min(0,s.bias));
  if(s.bloom==='beat'){
   const n=beats(s),p=fract(n?t/s.loopSec*n:t*s.bpm/60/s.beatEvery),o=s.order==='random'?h(20)<.5?.5:0:spot()*.6,q=fract(p-o+1);
   const e=q<.14?smooth(q/.14):1-.8*smooth((q-.14)/.86);pulse=1+.1*e;return clamp(.1+.9*e+s.bias);
  }
  const wave=s.bloom==='wave';
  const a=wave?ang(1,'bloomSpeed')-(s.order==='random'?h(20):spot())*TAU*.8:ang(.75+h(21)*.55,'bloomSpeed')+h(20)*TAU;
  return clamp(smooth(.5-.5*Math.cos(a))+s.bias);
 }
 function appear(h,sec,at){
  if(!sec)return at>=0?1:0;
  if(s.order==='same')return clamp(at/sec);
  const w=.45;return clamp((at/sec-(s.order==='random'?h:spot())*(1-w))/w);
 }

 // ---------- 1コマ分を組み立てる ----------
 const M=new THREE.Matrix4(),L=new THREE.Matrix4(),R=new THREE.Matrix4(),S=v3(),dir=v3(),tmp=v3(),qp=new THREE.Quaternion(),pp=v3();
 const up=v3();
 function update(){
  build();
  const N=count(),once=s.play==='once',outAt=t-s.inSec-s.holdSec,seed=s.seed*7919;
  const env=once?smooth(s.inSec?t/s.inSec:1)*(s.outSec?1-smooth(outAt/s.outSec):1):1;
  U.hueTime.value=s.hueSpeed?ang(s.hueSpeed*TAU/10):0;
  for(let i=0;i<N;i++){
   const h=k=>hash(i+seed,k);
   size=1;cut=1;nrm.copy(Y);LAY[s.layout](i,N,h);
   let b=bloomOf(h),k=(1.02+(h(4)-.5)*.72*s.sizeVar)*size*s.scaleMult*pulse*smooth(cut),burst=0,light=1;
   const hue=(h(5)-.5)*2*s.hueVar*RAD;
   if(s.layout!=='pond')pos.y+=Math.sin(ang(1.25)+h(19)*TAU)*.45*s.float*(s.layout==='single'?.5:s.layout==='grid'||s.layout==='mandala'?.2:1);
   else pos.y=.42*k+s.stem*(.45+h(6)*.55);
   if(once){
    const p=appear(h(7),s.inSec,t),q=s.outSec?1-appear(h(7),s.outSec,outAt):1,e=1-p,x=1-q;
    if(s.inType==='bloom'){k*=p?Math.max(0,back(clamp(p*1.8))):0;b*=smooth((p-.25)/.75)}
    else if(s.inType==='gather'){burst=e;k*=smooth(p*4)}
    else{k*=smooth(p*3);if(s.inType==='rise'){pos.y-=e**3*16;b*=smooth(p*1.2-.2)}}
    if(s.outType==='close'){b*=smooth(q*1.5);k*=smooth(q*2)}
    else if(s.outType==='scatter')burst=Math.max(burst,x);
    else{k*=smooth(q*3);if(s.outType==='sink'){pos.y-=x**2*16;b*=smooth(q*1.2)}}
    const away=(s.inType==='fly'?e**3:0)+(s.outType==='fly'?x**2:0);
    if(away){const z=h(22)*2-1,a=h(23)*TAU,w=Math.sqrt(1-z*z)*24*away;pos.x+=w*Math.cos(a);pos.y+=w*Math.sin(a);pos.z+=z*24*away}
   }
   if(k<=.001)continue;
   orient(i,h);
   M.compose(pos,q0,S.setScalar(k));
   up.set(0,1,0).applyQuaternion(q0);
   const body=burst?1-smooth(burst*1.6):1;
   // 花びら
   let index=0;
   tiers.forEach((T,ti)=>{
    const [n,len,,,,radius,shut,open,yo]=T,lead=(tiers.length>1?ti/(tiers.length-1)*2:2)*.08;
    for(let j=0;j<n;j++){
     let lb=clamp((b+lead)/(1+lead));
     if(s.petalLag){const o=1-(index+.5)/perFlower;lb=smooth(lb*(1+s.petalLag*2)-o*s.petalLag*2)}
     const id=(i*977+index+seed)|0;index++;
     const az=j/n*TAU+ti*.28,c=Math.cos(az),d=Math.sin(az),th=lerp(shut,open,lb),ct=Math.cos(th),st=Math.sin(th),w=s.petalW,l=s.petalL;
     let ex=s.explode*(.5+.5*hash(id,1)),gone=1;
     const f=burst?clamp(burst*1.7-hash(id,2)*.7):0;
     if(f){ex+=f*3;gone=1-smooth((f-.55)/.45)}
     if(!gone)continue;
     // 花びらの基底：x=幅 y=先端の向き z=外側
     L.set(c*w,st*d*l,ct*d*l,d*(radius+ex*st*1.2), 0,ct*l,-st*l,yo+ex*ct, -d*w,st*c*l,ct*c*l,c*(radius+ex*st*1.2), 0,0,0,1);
     R.multiplyMatrices(M,L);
     if(f){
      // 散る：その場で回りながら、風に流れて落ちる
      const e=R.elements;pp.set(e[12],e[13],e[14]);R.setPosition(0,0,0);
      dir.set(hash(id,3)-.5,hash(id,4)-.5,hash(id,5)-.5).normalize();
      L.makeRotationFromQuaternion(qp.setFromAxisAngle(dir,f*(3+hash(id,6)*5)));L.multiply(R);L.scale(S.setScalar(gone));
      L.setPosition(pp.x+(hash(id,7)-.5)*f*5-f*f*2,pp.y-f*f*(3+hash(id,8)*5),pp.z+(hash(id,9)-.5)*f*5);
      P.petals[ti].add(L,hue,light);
     }else P.petals[ti].add(R,hue,light);
    }
   });
   if(body<=0)continue;
   if(body<1)M.scale(S.setScalar(body));
   // がく
   if(s.sepals){
    for(let j=0;j<6;j++){
     const az=j/6*TAU+.15,c=Math.cos(az),d=Math.sin(az),th=lerp(1.15,1.85,b),ct=Math.cos(th),st=Math.sin(th);
     L.set(c,st*d,ct*d,d*.52, 0,ct,-st,-.06, -d,st*c,ct*c,c*.52, 0,0,0,1);P.sepals.add(R.multiplyMatrices(M,L),hue);
    }
    P.calyx.add(M,hue);if(!(s.layout==='pond'&&s.stem)){P.stub.add(M,hue);P.jewel.add(M,hue)}
   }
   // 芯としべ
   if(s.core==='glow')P.core.add(R.multiplyMatrices(M,L.makeTranslation(0,.45,0)),hue);
   else if(s.core==='pod')P.pod.add(R.multiplyMatrices(M,L.makeTranslation(0,.42,0)),hue);
   if(s.core!=='none')for(let j=0;j<26;j++){const a=j/26*TAU,r=.5+(j%2)*.09+(s.core==='pod'?.16:0);P.stamens.add(R.multiplyMatrices(M,L.makeTranslation(Math.cos(a)*r,.5+(j%3)*.04,Math.sin(a)*r)),hue)}
   if(s.aura){const r=.78+b*.78;P.ring.add(R.multiplyMatrices(M,L.makeScale(r,1,r).setPosition(0,-.04,0)),hue,env)}
   if(s.layout==='pond'&&s.stem){L.makeScale(k,Math.max(.01,pos.y),k).setPosition(pos.x,pos.y,pos.z);P.stem.add(L,hue,.7)}
  }
  // 水面の葉と波紋
  if(s.layout==='pond'){
   for(let i=0;i<s.leaves;i++){
    const h=k=>hash(i+seed+5000,k);cut=1;LAY.pond(i*1.37+.41);const r=(1.3+h(1)*1.5)*s.scaleMult*smooth(cut)*env;if(r<.001)continue;
    q0.setFromAxisAngle(Y,h(2)*TAU+Math.sin(ang(.4)+h(3)*TAU)*.1);M.compose(tmp.set(pos.x,-.02-h(4)*.05,pos.z),q0,S.setScalar(r));leaf.add(M,(h(5)-.5)*s.hueVar*RAD,.85+h(6)*.3);
   }
   for(let i=0;i<s.ripples;i++){
    const h=k=>hash(i+seed+9000,k),u=fract(h(0)+ang(TAU*(.12+h(1)*.08))/TAU),r=2.2+h(2)*3;
    M.makeScale(r,1,r).setPosition((h(3)-.5)*30*Math.max(1,aspect*.8),-.01,h(4)*26-18);if(env>.01)ripple.add(M,0,1-(1-u)*env);
   }
  }
  // 舞う花びら
  for(let i=0;i<s.shower;i++){
   const h=k=>hash(i+seed+13000,k),u=fract(h(0)+ang(TAU*(.05+h(1)*.05))/TAU),k=(.14+h(2)*.2)*s.scaleMult*smooth(Math.min(u,1-u)*12)*env;if(k<=.001)continue;
   pos.set((h(3)-.5)*34*Math.max(1,aspect)-(u-.5)*5+Math.sin(ang(.9)+h(4)*TAU)*1.3,14-u*28,(h(5)-.5)*22);
   axis.set(h(6)-.5,h(7)-.5,h(8)-.5).normalize();q0.setFromAxisAngle(axis,ang(1+h(9)*1.4)+h(10)*TAU);M.compose(pos,q0,S.setScalar(k));P.shower.add(M,(h(11)-.5)*2*s.hueVar*RAD);
  }
  for(const p of Object.values(P).flat())p.done();leaf.done();ripple.done();
  // 粒
  const D=s.dust,wide=16.5*Math.max(1,aspect),mv=s.dustMove;dustGeo.setDrawRange(0,D);dust.visible=D>0&&env>.01;
  for(let i=0;i<D;i++){
   const h=k=>hash(i+seed+20000,k),v=(.6+h(3)*1.4)*1.45,a=h(0),span=mv==='left'||mv==='right'?wide*2:26,u=mv==='drift'?a:fract(a+ang(TAU*v/span)/TAU);
   let x=(h(1)-.5)*wide*2,y=(h(2)-.5)*20;const z=(h(4)-.5)*20,ph=h(5)*TAU;
   if(mv==='left')x=wide-u*wide*2;else if(mv==='right')x=u*wide*2-wide;else if(mv==='up')y=u*26-13;else if(mv==='down')y=13-u*26;
   else{x+=Math.sin(ang(.3+h(6)*.3)+ph)*2;y+=Math.cos(ang(.25+h(7)*.3)+ph)*1.6}
   dustPos.array.set([x+(mv==='up'||mv==='down'?Math.sin(ang(.7)+ph)*.6:0),y+Math.sin(ang(1.8)+ph)*.17,z],i*3);
   dustInfo.array[i*2]=s.dustSize*(s.dustShape==='square'?1:s.dustShape==='dot'?1.1:3.2)*(s.dustShape==='square'?1:.6+h(8)*.8);
   dustInfo.array[i*2+1]=env*(s.twinkle?1-s.twinkle*(.5+.5*Math.sin(ang(2.5+h(9)*3)+ph)):1);
  }
  dustPos.needsUpdate=dustInfo.needsUpdate=true;
  halo.visible=s.halo>0;U.power.value=s.halo*env;U.turn.value=ang(.08*U.rays.value)/U.rays.value;
 }

 const home=v3(),turned=v3(),FIN=['standard','metal','glass','line','neon','aurora','lantern','cel'];
 function render(frame,output='normal',transparent=false){
  t=frame/FPS;
  const depth=output==='depth',key=keyColor(s.background);
  s.colors.forEach((c,i)=>U.pal.value[i].set(c));U.palN.value=s.colors.length;
  U.sepA.value.set(s.sepal[0]);U.sepB.value.set(s.sepal[s.sepal.length-1]);
  U.stamenC.value.set(s.stamenC);U.coreC.value.set(s.coreC);U.dustC.value.set(s.dustC);U.leafC.value.set(s.leafC);
  U.glow.value=s.glow;U.lineW.value=s.lineW*Math.min(W,H)/1080;U.fin.value=FIN.indexOf(s.finish);U.depthOut.value=depth?1:0;
  U.guard.value=s.guard?s.guardPower:0;U.remap.value=['gold','magenta','cyan','white'].indexOf(s.remap);U.keyBlue.value=key==='blue'?1:0;
  U.unit.value=H*.5;U.shape.value=['square','dot','star','soft'].indexOf(s.dustShape);
  finishMode(s.finish==='glass'&&!depth);
  update();if(depth){dust.visible=halo.visible=false}

  // 自動カメラは、手で決めたアングルを基準に、その場で動かして描いて戻す
  home.copy(camera.position);
  if(s.autoCam!=='off'){
   const a=ang(TAU/s.camPeriod);turned.copy(home).sub(controls.target);
   if(s.autoCam==='turn')turned.applyAxisAngle(Y,a);else if(s.autoCam==='sway')turned.applyAxisAngle(Y,Math.sin(a)*s.camSway*RAD);else turned.multiplyScalar(1-(.5-.5*Math.cos(a))*s.camPush);
   camera.position.copy(turned.add(controls.target));camera.lookAt(controls.target);
  }
  camera.updateMatrixWorld();
  const d=camera.position.distanceTo(controls.target),r=REACH[s.layout]*(s.layout==='flow'&&(s.dir==='near'||s.dir==='far')?3:1);
  U.near.value=Math.max(.5,d-r);U.far.value=d+r;
  halo.quaternion.copy(camera.quaternion);halo.position.copy(controls.target);halo.scale.setScalar(s.haloSize);

  renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();
  if(s.layout==='pond'&&s.reflect&&!depth&&camera.position.y>0){
   // 水面の映り込み：上下を返して先に描く
   const hidden=[dust,halo,leaf.mesh,ripple.mesh,P.ring.mesh].map(o=>[o,o.visible]);for(const [o] of hidden)o.visible=false;
   group.scale.y=-1;U.mirrorPass.value=1;U.wob.value=ang(2.2);renderer.render(scene,camera);
   group.scale.y=1;U.mirrorPass.value=0;for(const [o,v] of hidden)o.visible=v;renderer.clearDepth();
  }
  renderer.render(scene,camera);
  if(s.bloomGlow&&!depth){
   const step=(from,to,x,y)=>{blur.uniforms.map.value=from.texture;blur.uniforms.dir.value.set(x/(W>>2),y/(H>>2));draw(blur,to)},k=Math.min(W,H)/1920;
   step(target,small[1],k,0);step(small[1],small[0],0,k);
   for(const w of [2.2,4.6]){step(small[0],small[1],w*k*s.glowSize,0);step(small[1],small[0],0,w*k*s.glowSize)}
  }
  const c=comp.uniforms;c.back.value.set(s.background);c.chroma.value=key?1:0;c.bloom.value=depth?0:s.bloomGlow;c.aspect.value=aspect;c.fold.value=s.kaleido;c.flip.value=s.mirror?1:0;
  c.mode.value=transparent?1:depth?3:output==='matte'?2:0;
  draw(comp,null);
  if(s.autoCam!=='off'){camera.position.copy(home);camera.lookAt(controls.target)}
 }
 function setCamera(p,g=[0,0,0]){
  // 慣性の残りを消してから動かす
  controls.enableDamping=false;controls.update();camera.position.set(...p);controls.target.set(...g);controls.update();controls.enableDamping=true;
  s.cam=[...p];s.target=[...g];onCamera();
 }
 camera.position.set(...s.cam);controls.update();
 return {render,setCamera,controls,resize,retime,resetTime};
}
