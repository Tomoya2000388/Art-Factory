// カオス力学系の軌跡。たくさんの出発点を4次のルンゲ・クッタ法でGPU上で同時に進め、履歴を線・帯・粒として描く。
import {HEAD,LIB,FORMULA_GLSL,parseFormula,rng} from '../No.0000_Home/studio/lab/lab.js?v=20261231-10';
import {TW,rows,AT,createRibbons} from '../No.0000_Home/studio/lab/particles.js?v=20261229-6';
import {SYSTEMS,VARS} from './systems.js?v=20261231-10';
const STEP=f=>HEAD+LIB+FORMULA_GLSL+AT+`out vec4 o;uniform sampler2D pos;uniform int N,iter,value,frame;uniform float a,b,c,d,e,f,t,dt,scl,bound,jitter,vref;uniform vec3 ctr,seed;
vec3 F(vec3 p){float x=p.x,y=p.y,z=p.z;return vec3(f_ok(${f[0]}),f_ok(${f[1]}),f_ok(${f[2]}));}
void main(){int id=int(gl_FragCoord.x)+int(gl_FragCoord.y)*1024;if(id>=N){o=vec4(0);return;}vec4 P=texelFetch(pos,pid(id),0);vec3 p=P.xyz/scl+ctr,v=vec3(0);
 for(int i=0;i<iter;i++){vec3 k1=F(p),k2=F(p+k1*dt*.5),k3=F(p+k2*dt*.5),k4=F(p+k3*dt);v=(k1+2.*k2+2.*k3+k4)/6.;p+=v*dt;}
 float w=value==0?clamp(length(v)/vref,0.,1.):value==1?clamp((p.z-ctr.z)*scl*.5+.5,0.,1.):hi(id,3);
 vec3 q=(p-ctr)*scl;
 // 発散した点は、出発点の近くへ戻す
 if(!(length(q)<bound)){q=(seed+(hi3(id,frame)-.5)/scl*.12-ctr)*scl;w=-1e6;}
 o=vec4(q,w);}`;
const DV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D pos;uniform mat4 vp;uniform float size,focal;uniform mat4 model;out vec2 q;out float vC,vZ;${AT}
void main(){int k=gl_VertexID;q=vec2(k==1||k==2||k==4?1:-1,k==2||k==4||k==5?1:-1);vec4 P=texelFetch(pos,pid(gl_InstanceID),0);vC=P.w;vec4 c=vp*vec4(P.xyz,1);vZ=c.w;c.xy+=q*size*vec2(focal,1.);gl_Position=c;}`;
const DF=HEAD+LIB+`in vec2 q;in float vC,vZ;out vec4 o;uniform float alpha,fog,camD;void main(){float l=dot(q,q);if(l>1.)discard;float a=alpha*exp(-l*3.)*(1.-l)*exp(-max(vZ-camD,0.)*fog);o=vec4(pal(clamp(vC,0.,1.))*a*1.6,a);}`;
export function createEngine(lab){
 const {kit}=lab,{gl}=kit,rib=createRibbons(kit);let sim=null,N=0,prog=null,key='',L=0;
 const text=p=>p.system==='custom'?[p.fx,p.fy,p.fz]:SYSTEMS[p.system].f;
 const compile=p=>{const e=text(p),k=e.join('|');if(k!==key){prog=kit.program(STEP(e.map(x=>parseFormula(x,VARS).glsl())));key=k}return prog};
 const sys=p=>p.system==='custom'?{c:[p.cx,p.cy,p.cz],s:p.scl,v:p.vmaxC,dt:p.dt,seed:[p.cx+1,p.cy+1,p.cz-4]}:SYSTEMS[p.system];
 function advance(p,iter,frame){const s=sys(p);kit.draw(compile(p),{...lab.common(),pos:sim.read.tex,N,iter,frame,a:p.a,b:p.b,c:p.c,d:p.d,e:p.e,f:p.f,t:frame/30,dt:s.dt,scl:s.s,ctr:s.c,seed:s.seed,bound:12,value:{speed:0,height:1,index:2}[p.colorBy]??0,vref:p.vref*(s.v||200)},sim.write);sim.swap()}
 function reset(p){
  const n=Math.round(p.count);if(n!==N){sim?.free();N=n;sim=kit.pair(TW,rows(N),'rgba32f')}
  const r=rng(p.seed),s=sys(p),d=new Float32Array(TW*rows(N)*4),b=[0,1,2].map(i=>(s.seed[i]-s.c[i])*s.s);
  for(let i=0;i<N;i++){const k=p.start==='near'?p.spread*.02:p.start==='cloud'?1.6:.5;d.set([b[0]*(p.start==='cloud'?0:1)+(r()-.5)*k,b[1]*(p.start==='cloud'?0:1)+(r()-.5)*k,b[2]*(p.start==='cloud'?0:1)+(r()-.5)*k,0],i*4)}
  gl.bindTexture(gl.TEXTURE_2D,sim.read.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TW,rows(N),gl.RGBA,gl.FLOAT,d);
  if(p.start==='on')for(let i=0;i<60;i++)advance(p,40,i);
  L=rib.setup(N,p.view==='dots'?2:Math.round(p.length));rib.push(sim.read.tex);
  // はじめから線が見えるように、履歴を先に埋めておく
  if(p.start==='on'&&p.view!=='dots'&&!p.draw)for(let i=0;i<L;i++){advance(p,Math.max(1,Math.round(p.detail)),i);rib.push(sim.read.tex)}
 }
 return {reset,
  step(p,frame){const total=Math.max(1,Math.round(p.flow*p.speed*4)),pushes=p.view==='dots'?1:Math.max(1,Math.ceil(total/Math.max(1,p.detail))),each=Math.max(1,Math.round(total/pushes));for(let i=0;i<pushes;i++){advance(p,each,frame*64+i);rib.push(sim.read.tex)}},
  scene:p=>p.view==='ribbon'?{depth:true,samples:4}:{},
  render(to,p){
   const c=lab.matrices(),base=lab.common(),camD=lab.state.cam.dist,solid=p.view==='ribbon',blend=solid?'none':'add';
   // 上下方向の軸（z）を画面の縦に合わせる
   const m=new Float32Array([1,0,0,0, 0,0,-1,0, 0,1,0,0, 0,0,0,1]),vp=new Float32Array(16);for(let a=0;a<4;a++)for(let b=0;b<4;b++){let v=0;for(let i=0;i<4;i++)v+=c.vp[i*4+b]*m[a*4+i];vp[a*4+b]=v}
   kit.draw(kit.program(HEAD+'out vec4 o;void main(){o=vec4(0);}'),{},to,{clear:[0,0,0,0]});
   if(p.view!=='dots')rib.draw(to,vp,base,{width:p.width*(solid?4:1),alpha:solid?1:p.alpha,taper:p.taper,fadePow:solid?0:p.fade,soft:solid?0:.7,jump:.8,colorBy:p.colorBy==='age'?1:0,flow:p.pulse,blend,persp:camD,depth:solid,write:solid,fog:p.fog*.7,camD,tube:solid?1:0});
   if(p.view==='dots'||p.head>0)kit.draw(kit.program(DF,DV),{...base,pos:sim.read.tex,vp,size:(p.view==='dots'?p.width*.0035:p.head*.012),focal:to.h/to.w,alpha:p.view==='dots'?p.alpha:1,fog:p.fog*.7,camD},to,{count:6,instances:N,blend:'add'});
  }
 };
}
