// フィロタキシスの描画エンジン（Three.js r128）。絵は設定と時刻だけで決まる
const THREE=window.THREE;
export const WIDTH=1920,HEIGHT=1080,FPS=30,MAX=4000;
const TAU=Math.PI*2,RAD=Math.PI/180;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mod=(a,b)=>((a%b)+b)%b;
const hash=(n,s=0)=>{let h=Math.imul(n^0x9e3779b9,0x85ebca6b)^Math.imul(s+1,0xc2b2ae35);h=Math.imul(h^h>>>13,0x27d4eb2f);return ((h^h>>>15)>>>0)/4294967296};
const smooth=p=>p*p*(3-2*p),back=p=>1+2.2*(p-1)**3+1.2*(p-1)**2;

// 1周で必ず元に戻るよう、速さを「1周で整数回」にそろえる（ループのときだけ）
export function motion(s){
 const T=s.play==='loop'?s.loopSec:0;
 const snap=v=>!T||!v?v:Math.sign(v)*Math.max(1,Math.round(Math.abs(v)*T/TAU))*TAU/T;
 let steps=0,flow=s.flow;
 if(T&&flow){
  const m=s.colorBy==='arm'?s.arms:1;
  steps=Math.sign(flow)*Math.max(1,Math.round(Math.abs(flow)*T/m))*m;flow=steps/T;
 }
 let fix=0;
 if(steps){fix=mod(steps*s.angle*RAD,TAU);if(fix>Math.PI)fix-=TAU;fix/=T}
 return {T,steps,flow,fix,rot:snap(s.rotSpeed),wave:snap(s.waveSpeed),tumble:snap(s.tumble),morph:snap(.8),cam:snap(TAU/s.camPeriod)};
}
export const totalFrames=s=>s.play==='loop'?Math.round(s.loopSec*FPS):s.play==='once'?Math.max(1,Math.round((s.inSec+s.holdSec+s.outSec)*FPS)):Infinity;

// 緑の背景で抜けてしまう色を避ける（元のツールと同じ範囲・同じ置きかえ先）
const isGreen=h=>h.h>.21&&h.h<.46&&h.s>.15;
export function avoidGreen(hex){
 const c=new THREE.Color(hex),h=c.getHSL({});
 if(isGreen(h))c.setHSL(h.h<.335?.12:.54,h.s,h.l);
 return c;
}
export const greenish=hex=>isGreen(new THREE.Color(hex).getHSL({}));

function petal(){
 // 根元が原点、先端が +x の花びら
 const g=new THREE.SphereGeometry(1,18,12),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const u=(p.getX(i)+1)/2,w=.75*Math.pow(1-u,.25)*(.55+.75*u);
  p.setXYZ(i,u*2.1,p.getY(i)*w,p.getZ(i)*.07+.32*u*u+.3*(p.getY(i)*w)**2);
 }
 g.computeVertexNormals();return g;
}
const SHAPES={
 sphere:()=>new THREE.SphereGeometry(1,16,12),
 octahedron:()=>new THREE.OctahedronGeometry(1.15,0),
 box:()=>new THREE.BoxGeometry(1.5,1.5,1.5),
 drop:()=>{const g=new THREE.SphereGeometry(1,16,12);g.scale(1,.55,.5);return g},
 petal,
 coin:()=>{const g=new THREE.CylinderGeometry(1,1,.2,28);g.rotateX(Math.PI/2);return g},
 ring:()=>new THREE.TorusGeometry(.82,.2,8,26),
 spike:()=>{const g=new THREE.ConeGeometry(.55,2.6,12);g.rotateX(Math.PI/2);g.translate(0,0,1);return g}
};

export function createEngine({canvas,state:s,onLost,onCamera}){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(1);renderer.setSize(WIDTH,HEIGHT,false);renderer.outputEncoding=THREE.sRGBEncoding;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost()});
 const scene=new THREE.Scene(),group=new THREE.Group();scene.add(group);
 const camera=new THREE.PerspectiveCamera(45,WIDTH/HEIGHT,.1,1000);
 const controls=new THREE.OrbitControls(camera,canvas);
 controls.enableDamping=true;controls.dampingFactor=.06;controls.minDistance=4;controls.maxDistance=300;
 controls.addEventListener('change',()=>{s.cam=camera.position.toArray();s.target=controls.target.toArray();onCamera()});

 scene.add(new THREE.AmbientLight(0xffffff,.65));
 const key=new THREE.DirectionalLight(0xffffff,.95);key.position.set(15,25,30);scene.add(key);
 const fill=new THREE.DirectionalLight(0xffb6e6,.45);fill.position.set(-20,-15,10);scene.add(fill);

 // 金属の映り込み用に、明るい板だけを置いた小さな部屋を焼く
 function studioEnv(){
  const room=new THREE.Scene(),pm=new THREE.PMREMGenerator(renderer),box=new THREE.BoxGeometry(1,1,1),junk=[box];
  const add=(v,p,z)=>{const m=new THREE.MeshBasicMaterial({color:new THREE.Color(v,v,v),side:THREE.DoubleSide}),b=new THREE.Mesh(box,m);b.position.set(...p);b.scale.set(...z);room.add(b);junk.push(m)};
  add(.22,[0,0,0],[30,30,30]);add(7,[0,13,4],[14,.3,8]);add(4,[-13,2,5],[.3,14,5]);add(4,[13,-2,6],[.3,12,4]);add(2.5,[0,-3,13],[12,3,.3]);
  const tex=pm.fromScene(room,.03).texture;pm.dispose();junk.forEach(j=>j.dispose());return tex;
 }
 const DOUBLE=THREE.DoubleSide;
 const make={
  standard:()=>new THREE.MeshStandardMaterial({roughness:.25,metalness:.15,side:DOUBLE}),
  soft:()=>new THREE.MeshStandardMaterial({roughness:1,metalness:0,side:DOUBLE}),
  metal:()=>new THREE.MeshStandardMaterial({roughness:.22,metalness:1,envMap:studioEnv(),envMapIntensity:1,side:DOUBLE}),
  // 「発光」は陰影なし。カラーコードどおりの色になるよう、出力の変換を打ち消す
  flat:()=>{const m=new THREE.MeshBasicMaterial({side:DOUBLE});m.toneMapped=false;m.onBeforeCompile=h=>{h.fragmentShader=h.fragmentShader.replace('#include <encodings_fragment>','')};return m}
 };
 const vertex='varying float vz;\nvoid main(){\n#include <begin_vertex>\n#include <project_vertex>\nvz=-mvPosition.z;}';
 make.matte=()=>new THREE.ShaderMaterial({side:DOUBLE,vertexShader:vertex,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});
 make.depth=()=>new THREE.ShaderMaterial({side:DOUBLE,uniforms:{near:{value:0},far:{value:1}},vertexShader:vertex,fragmentShader:'varying float vz;uniform float near,far;void main(){gl_FragColor=vec4(vec3(mix(1.,.08,clamp((vz-near)/(far-near),0.,1.))),1.);}'});
 const materials={},material=n=>materials[n]??=make[n]();

 let mesh=null,shape='';
 const matrices=new Float32Array(MAX*16),colors=new Float32Array(MAX*3);
 function build(){
  if(shape===s.shape)return;
  if(mesh){group.remove(mesh);mesh.geometry.dispose();mesh.dispose()}
  shape=s.shape;mesh=new THREE.InstancedMesh(SHAPES[shape](),material('standard'),MAX);
  mesh.instanceMatrix=new THREE.InstancedBufferAttribute(matrices,16).setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor=new THREE.InstancedBufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;group.add(mesh);
 }
 const dummy=new THREE.Object3D(),e1=new THREE.Vector3(),e2=new THREE.Vector3(),e3=new THREE.Vector3(),pos=new THREE.Vector3(),basis=new THREE.Matrix4(),col=new THREE.Color();

 // 全体の寸法。球・ドーム・柱は、円盤と同じ密度になる大きさにする
 function size(){
  const N=s.count,k=s.spread*Math.sqrt(N);
  if(s.layout==='sphere')return {R:k/2,reach:k/2};
  if(s.layout==='dome')return {R:k/Math.SQRT2,reach:k/Math.SQRT2};
  if(s.layout==='cylinder'){const R=k/Math.sqrt(5.2);return {R,h:2.6*R,reach:Math.hypot(R,1.3*R)}}
  return {R:k,reach:Math.hypot(k,.65*N*Math.abs(s.zDepth))};
 }
 const reach=()=>size().reach+s.waveAmp+s.scale*Math.max(s.sizeIn,s.sizeOut)*1.5;

 function appear(order,h,sec,at){
  if(!sec)return at>=0?1:0;
  const w=.35;return clamp((at/sec-(order===null?h:order)*(1-w))/w);
 }
 function update(t){
  build();
  const N=s.count,m=motion(s),{R,h}=size(),a0=s.angle*RAD,a=a0+Math.sin(t*m.morph)*s.angleMorph*RAD;
  const phase=m.flow*t,whole=Math.floor(phase+1e-7),frac=Math.max(0,phase-whole),flowing=s.flow!==0,fade=Math.max(4,N*.04);
  const wt=t*m.wave,once=s.play==='once',outAt=t-s.inSec-s.holdSec;
  const guard=s.guard&&greenish(s.background),stops=s.colors.map(c=>guard?avoidGreen(c):new THREE.Color(c)),last=stops.length-1;
  // 腕の色は、腕を角度順に並べてから交互に割り当てる
  let rank=null;
  if(s.colorBy==='arm'){rank=[];Array.from({length:s.arms},(_,i)=>i).sort((x,y)=>mod(x*a0,TAU)-mod(y*a0,TAU)).forEach((v,i)=>{rank[v]=i%stops.length})}
  mesh.count=N;group.rotation.x=s.tilt*RAD;mesh.rotation.z=t*m.rot;
  for(let i=0;i<N;i++){
   const n=i+frac,k=i-whole,id=m.steps?mod(k,Math.abs(m.steps)):k;
   const norm=Math.min(1,n/N),theta=n*a-phase*a0+m.fix*t,c=Math.cos(theta),q=Math.sin(theta);
   // 位置と、その場所の外向き（e3）・外周向き（e1）
   let r;
   if(s.layout==='disc'){
    r=s.spread*Math.sqrt(n);pos.set(r*c,r*q,n*s.zDepth-N*s.zDepth*.35);e1.set(c,q,0);e3.set(0,0,1);
   }else if(s.layout==='cylinder'){
    r=h*norm;pos.set(R*c,R*q,h*(.5-(n+.5)/N));e1.set(0,0,-1);e3.set(c,q,0);
   }else{
    const u=clamp((n+.5)/N),z=s.layout==='sphere'?1-2*u:1-u,w=Math.sqrt(Math.max(0,1-z*z));
    r=R*Math.acos(z);e3.set(w*c,w*q,z);e1.set(z*c,z*q,-w);pos.copy(e3).multiplyScalar(R);if(s.layout==='dome')pos.z-=R*.4;
   }
   pos.addScaledVector(e3,Math.sin(r*.9-wt)*s.waveAmp);
   let k1=s.scale*(s.sizeIn+(s.sizeOut-s.sizeIn)*Math.pow(norm,.4))*(1+.15*Math.sin(norm*10-wt));
   if(flowing)k1*=smooth(clamp(n/fade))*smooth(clamp((N-n)/fade));
   if(once){
    const rnd=hash(id),order=v=>v==='center'?norm:v==='outer'?1-norm:null;
    const p=appear(order(s.inType),rnd,s.inSec,t),o=s.outSec?1-appear(order(s.outType),rnd,s.outSec,outAt):1;
    k1*=s.inType==='fly'?smooth(clamp(p*3)):Math.max(0,p&&back(p));k1*=s.outType==='fly'?smooth(clamp(o*3)):smooth(o);
    const away=(s.inType==='fly'?(1-p)**3:0)+(s.outType==='fly'?(1-o)**2:0);
    if(away){const z=hash(id,1)*2-1,g=hash(id,2)*TAU,w=Math.sqrt(1-z*z),d=away*(R+4)*(1+hash(id,3));pos.x+=w*Math.cos(g)*d;pos.y+=w*Math.sin(g)*d;pos.z+=z*d}
   }
   if(s.orient==='tumble'){
    dummy.position.copy(pos);dummy.rotation.set((m.steps?id*a0:theta)*.5+t*m.tumble,r*.2,theta);dummy.scale.setScalar(k1);dummy.updateMatrix();dummy.matrix.toArray(matrices,i*16);
   }else{
    // 内側ほど起き上がらせる（花びらのつぼみ）
    const lean=s.lean*RAD*(1-norm*.85),cl=Math.cos(lean),sl=Math.sin(lean);
    dummy.position.copy(e1).multiplyScalar(cl).addScaledVector(e3,sl);
    e3.multiplyScalar(cl).addScaledVector(e1,-sl);e1.copy(dummy.position);e2.crossVectors(e3,e1);
    basis.makeBasis(e1.multiplyScalar(k1),e2.multiplyScalar(k1),e3.multiplyScalar(k1)).setPosition(pos).toArray(matrices,i*16);
   }
   if(rank)col.copy(stops[rank[mod(k,s.arms)]]);
   else{
    const x=(s.colorBy==='random'?hash(id,4):Math.pow(N>1?Math.min(1,n/(N-1)):0,.85))*last,j=Math.min(Math.max(0,last-1),Math.floor(x));
    col.copy(stops[j]);if(last)col.lerp(stops[j+1],x-j);
   }
   col.toArray(colors,i*3);
  }
  mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  return m;
 }
 const back0=new THREE.Color(),home=new THREE.Vector3(),turn=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
 function render(frame,output='normal',transparent=false){
  const t=frame/FPS,m=update(t);
  mesh.material=material(output==='normal'?s.finish:output);
  if(output==='depth'){const d=camera.position.length(),r=reach();mesh.material.uniforms.near.value=Math.max(.1,d-r);mesh.material.uniforms.far.value=d+r}
  renderer.setClearColor(back0.set(output==='normal'?s.background:'#000000'),transparent?0:1);
  // 自動カメラは、手で決めたアングルを基準に、その場で回して描いて戻す
  const moving=s.autoCam!=='off';home.copy(camera.position);
  if(moving){
   const ang=s.autoCam==='turn'?t*m.cam:Math.sin(t*m.cam)*s.camSway*RAD;
   turn.copy(home).sub(controls.target).applyAxisAngle(UP,ang).add(controls.target);camera.position.copy(turn);camera.lookAt(controls.target);
  }
  renderer.render(scene,camera);
  if(moving){camera.position.copy(home);camera.lookAt(controls.target)}
 }
 function setCamera(p,g=[0,0,0]){
  // 慣性の残りを消してから動かす
  controls.enableDamping=false;controls.update();camera.position.set(...p);controls.target.set(...g);controls.update();controls.enableDamping=true;
  s.cam=[...p];s.target=[...g];onCamera();
 }
 function fit(){const d=camera.position.clone().sub(controls.target).normalize().multiplyScalar(reach()/Math.sin(22.5*RAD)*1.02);setCamera(d.toArray())}
 camera.position.set(...s.cam);controls.update();
 return {render,setCamera,fit,controls};
}
