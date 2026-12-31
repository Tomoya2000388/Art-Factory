// No.T-0032 Slice Displacement: 3Dモデルを切り分け、切った部分をずらす・回す・拡大する・戻す
import {createApp,fmt} from './kit/ui.js?v=20261231-13';
import {vatUniforms,setVat,vatGLSL,meshGeometry,layerTexture} from './kit/model.js?v=20261231-13';
import {pickSamples} from './kit/samples.js?v=20261231-13';

const themes=[['白と朱',['#F4F1EA','#D9D4C8'],'#FF4A2B',0],['黒と青緑',['#1B2028','#39424F'],'#23F0D0'],['青',['#123A9C','#2F8CFF','#BFE6FF'],'#7FF3FF'],['金',['#7A5416','#E0A93B','#FFF0B8'],'#FFE9A8'],['桃',['#FF6FA8','#FFC1D8'],'#FFF36B'],['紫と橙',['#3A1C78','#8A4DFF'],'#FF8A2B'],['緑',['#0F4D3A','#35C98A','#D8FFE6'],'#F6FF6B'],['虹',['#FF4D4D','#FFC24D','#5BE37A','#4DB8FF','#A24DFF'],'#FFFFFF'],['白',['#FFFFFF','#E3E6EC'],'#5BC8FF']];
const th=i=>({colors:themes[i][1],accent:themes[i][2]});
const looks={
 split:['左右にずれる',{...th(0),axis:'y',count:12,slide:.55,slideTo:'x',sign:'alt',env:'cycle',order:'ramp'}],
 delay:['時間がずれる踊り',{...th(2),axis:'y',count:40,delay:1.6,gap:0,slide:0,env:'always',finish:3,edge:.3,colorBy:1,cap:'accent'}],
 turn:['ねじれる建物',{model:'building',...th(3),axis:'y',count:22,turn:200,slide:0,env:'cycle',sign:'ramp',order:'ramp',spread:.4,cycle:7,cam:[4,2.4,16.8]}],
 plates:['薄い板になる',{model:'heart',...th(4),axis:'x',count:26,thick:.45,gap:.25,slide:0,env:'wave',scale:.35,cycle:4,finish:2,cap:'accent',accent:'#FF3D8A',capGlow:.6,shadow:.5,cam:[7.4,1.7,16.4]}],
 fan:['扇のように開く',{model:'sphere',...th(7),axis:'fan',count:16,gap:1.1,slide:.35,slideTo:'y',sign:'wave',env:'cycle',order:'ramp',capPat:'ring',cap:'slice',colorBy:0,mScale:.62,cam:[3,6,14.6],finish:2}],
 grid:['角材に分かれる',{model:'knot',...th(5),axis:'grid',count:9,slide:1.2,slideTo:'dir',gap:.25,sign:'random',env:'cycle',order:'random',finish:2,capGlow:.6,mScale:.85}],
 ct:['断面だけが並ぶ',{model:'human',...th(1),axis:'y',count:44,thick:.12,slide:0,env:'always',cap:'accent',capGlow:.6,finish:3,bright:.6,edge:.6,shadow:0,cam:[5,3.4,14.2]}],
 glitch:['乱れて跳ぶ狐',{model:'fox',clip:2,...th(0),axis:'y',count:26,slide:.9,slideTo:'x',sign:'random',env:'beat',cycle:1,colorBy:0}],
 disc:['輪切りの回転盤',{model:'robot',...th(6),axis:'y',count:9,gap:.3,turn:180,sign:'alt',env:'cycle',order:'ramp',cycle:6,capPat:'ring',mScale:.72}]
};
const AX={x:0,y:1,z:2,fan:3,grid:4},SIGN={alt:0,same:1,ramp:2,random:3,wave:4},ENV={always:0,cycle:1,wave:2,beat:3},ORD={same:0,ramp:1,rev:2,center:3,random:4};
const U={...vatUniforms(),uTex:{value:null},uAxis:{value:0},uN:{value:12},uExt:{value:null},uB:{value:null},uMv:{value:null},uMv2:{value:null},uTo:{value:0},uSign:{value:0},uEnv:{value:0},uOrd:{value:0},uE:{value:null},uE2:{value:null},uIO:{value:null},uCap:{value:null},uCapC:{value:0},uPat:{value:0},uPatN:{value:8},uClose:{value:1},uEdge:{value:null},uDelay:{value:0},uSun:{value:null}};
const VS=vatGLSL()+`
in float aI;
#ifdef BOX
in vec3 position;const float aLay=-1.,aPart=0.;const vec2 aUv=vec2(0);const vec3 aCol=vec3(.8);
#else
in float aV,aLay,aPart;in vec2 aUv;in vec3 aCol;
#endif
uniform int uAxis,uTo,uSign,uEnv,uOrd;uniform float uN,uDelay;uniform vec3 uExt;uniform mat3 uB;uniform vec4 uMv,uMv2,uE,uE2,uIO;uniform vec3 uSun;
out vec3 vS,vW,vN,vC;out vec2 vUv;flat out float vLay,vPart,vK;flat out vec4 g0,g1,g2,g3;out vec3 vCam,vCW;out vec4 vClip,vCC;flat out mat3 vR;
void main(){
 vec3 r=h31(aI*1.31+3.7),p,n;float k01=uN>1.?aI/(uN-1.):.5,sx=0.,sy=0.,NN=uN;
 if(uAxis==4){float m=floor(sqrt(uN)+.5);sx=mod(aI,m);sy=floor(aI/m);k01=(sx+sy)/max(1.,2.*(m-1.));NN=m;}
 
#ifdef BOX
 p=position;n=vec3(0,1,0);
#else
 vat(int(aV+.5),uFr-uDelay*k01,p,n);
#endif
 vS=p;
 // 切る面。uBの列は切り口の座標軸（z列が切る方向）
 float far=1e3;vec3 X=uB[0],Y=uB[1],D=uB[2],dir=D,cen;g0=g1=g2=g3=vec4(0,0,0,far);
 if(uAxis<3){float w=2.*uExt.z/uN,a=-uExt.z+w*aI,mid=a+w*.5,h=w*.5*uIO.z;bool full=uIO.z>.999;g0=vec4(D,full&&aI>uN-1.5?far:mid+h);g1=vec4(-D,full&&aI<.5?far:-(mid-h));cen=D*mid;}
 else if(uAxis==3){float w=TAU/uN,a=w*aI,h=w*.5*uIO.z,m=a+w*.5;g0=vec4(normalize(-X*sin(m+h)+Y*cos(m+h)),0.);g1=vec4(-normalize(-X*sin(m-h)+Y*cos(m-h)),0.);dir=X*cos(m)+Y*sin(m);cen=dir*min(uExt.x,uExt.y)*.5;if(uN<2.5)g1.xyz=-g0.xyz;}
 else{float wx=2.*uExt.x/NN,wy=2.*uExt.y/NN,mx=-uExt.x+wx*(sx+.5),my=-uExt.y+wy*(sy+.5);g0=vec4(X,mx+wx*.5*uIO.z);g1=vec4(-X,-(mx-wx*.5*uIO.z));g2=vec4(Y,my+wy*.5*uIO.z);g3=vec4(-Y,-(my-wy*.5*uIO.z));cen=X*mx+Y*my;}
 // 向きの付け方
 float al=uAxis==4?mod(sx+sy,2.):mod(aI,2.),sg=uSign==0?1.-2.*al:uSign==1?1.:uSign==2?k01*2.-1.:uSign==3?(r.x*2.-1.):sin(k01*TAU*uMv2.w);
 // 時間の付け方: 行って戻る / 波 / 拍ごとに跳ぶ
 float d=uOrd==1?k01:uOrd==2?1.-k01:uOrd==3?abs(k01*2.-1.):uOrd==4?r.y:0.,e=1.;
 if(uEnv==1){float s=uE.z*.8;float a=clamp((uE.x-d*s)/(1.-s),0.,1.),b=clamp((uE.y-d*s)/(1.-s),0.,1.);a=a*a*a*(a*(a*6.-15.)+10.);b=b*b*b*(b*(b*6.-15.)+10.);e=a-b;}
 else if(uEnv==2)e=sin(uE.w*TAU-k01*TAU*uE2.x);
 else if(uEnv==3){float b=floor(uE2.y),f=uE2.y-b;vec3 q=h31(aI*2.7+b*17.3+1.);float on=step(q.x,uE2.z);sg=q.y*2.-1.;e=on*(1.-smoothstep(.25,.8,f));}
 float eg=uEnv==2?.5+.5*e:e;
 vec3 to=uTo==0?vec3(1,0,0):uTo==1?vec3(0,1,0):uTo==2?vec3(0,0,1):dir;
 vec3 off=to*sg*uMv.y*e;
 off+=uAxis<3?D*(k01-.5)*uExt.z*2.*uMv.x*eg:uAxis==3?dir*uMv.x*eg:cen*uMv.x*eg;
 if(uMv2.z>0.)off+=(r-.5)*2.*uMv2.z*e;
 float ang=uMv.z*sg*e,sc=max(.001,1.+uMv.w*(uEnv==2?e:sg*e));vec3 ax=uAxis==3?dir:D,c0=uAxis<3?vec3(0):cen;
 // 登場と退場
 float f=1.;if(uIO.x<1.)f=clamp((uIO.x-d*.6)/.4,0.,1.);if(uIO.y>0.)f=min(f,1.-clamp((uIO.y-d*.6)/.4,0.,1.));
 if(f<1.){float q=1.-f;q*=q;off+=to*(sg==0.?1.:sign(sg))*q*7.;sc*=smoothstep(0.,.35,f);ang+=q*1.5*sign(sg);}
 mat3 R=mat3(rotAx(vec3(1,0,0),ax,ang),rotAx(vec3(0,1,0),ax,ang),rotAx(vec3(0,0,1),ax,ang));
 vec3 P=R*((p-c0)*sc)+c0+off;vec4 w=uM*vec4(P,1.);vW=w.xyz;mat3 M=mat3(uM);vR=M*R;vN=normalize(vR*n);
 vCW=uMode==3?w.xyz+uSun*30.:cameraPosition;mat4 VP=projectionMatrix*viewMatrix;vClip=VP*w;vCC=VP*vec4(vCW,1.);vec3 cl=(inverse(uM)*vec4(vCW,1.)).xyz;vCam=transpose(R)*(cl-off-c0)/max(sc,1e-4)+c0;
 vC=aCol;vUv=aUv;vLay=aLay;vPart=aPart;vK=k01;gl_Position=projectionMatrix*viewMatrix*w;if(f<=0.)gl_Position=vec4(9,9,9,1);}`;
// 断面: 視線がこの1枚に入る点を求め、そこから先にある裏の面と表の面を数える。裏が多ければ、入口はモデルの内側
const ENTER=`in vec3 vS,vCam;flat in vec4 g0,g1,g2,g3;
void cut(vec4 g,vec3 d,inout float t,inout vec3 n){float a=dot(vCam,g.xyz)-g.w,b=dot(d,g.xyz);if(a>0.&&b<0.){float x=-a/b;if(x>t){t=x;n=g.xyz;}}}
float enter(vec3 d,out vec3 n){float t=0.;n=vec3(0);cut(g0,d,t,n);cut(g1,d,t,n);cut(g2,d,t,n);cut(g3,d,t,n);return t;}
bool miss(vec3 p){return max(max(dot(p,g0.xyz)-g0.w,dot(p,g1.xyz)-g1.w),max(dot(p,g2.xyz)-g2.w,dot(p,g3.xyz)-g3.w))>.0005;}
`;
const COUNT=ENTER+`void main(){vec3 n;float t=enter(vS-vCam,n);if(t<=0.||t>=1.||miss(vCam+(vS-vCam)*t))discard;oC=vec4(0);}`;
const CAP=ENTER+`in vec3 vW,vCW,vC;in vec4 vClip,vCC;flat in float vPart,vK;flat in mat3 vR;uniform vec4 uCap;uniform int uCapC,uPat;uniform float uPatN;uniform mat3 uB;
void main(){vec3 d=vS-vCam,n;float t=enter(d,n);vec3 p=vCam+d*t;if(t<=0.||miss(p)){gl_FragDepth=1.;oC=vec4(0);return;} // 数えた跡を必ず消すため、捨てずに見えない点を書く
 vec4 cl=mix(vCC,vClip,t);gl_FragDepth=cl.z/cl.w*.5+.5;vec3 W=mix(vCW,vW,t),Nc=normalize(vR*n);
 if(uMode==3){oC=vec4(1);return;}
 if(uMode==2){oC=vec4(vec3(1.-clamp((cl.w-uDepthR.x)/(uDepthR.y-uDepthR.x),0.,1.)),1.);return;}
 vec3 c=uCapC==0?uAccent:uCapC==1?pal(vK):colorize(vC,p,n,h11(vK*91.7+2.),floor(vK*20.));vec2 u=vec2(dot(p,uB[0]),dot(p,uB[1]));if(abs(dot(n,uB[2]))<.5)u=vec2(dot(p,uB[2]),dot(p,abs(dot(n,uB[0]))>.5?uB[1]:uB[0]));
 float k=1.,v=0.;if(uPat==1)v=length(u)*uPatN;else if(uPat==2)v=(u.x+u.y)*uPatN*.7;else if(uPat==3){vec2 g=abs(fract(u*uPatN*.5)-.5)/fwidth(u*uPatN*.5+1e-6);k=mix(.3,1.,1.-clamp(min(g.x,g.y)-.6,0.,1.));}else if(uPat==4)v=length(u+vec2(vn(p*1.3+3.),vn(p*1.3+9.))*.5)*uPatN;
 if(uPat==1||uPat==2||uPat==4){float w=fwidth(v)+1e-4,h=abs(fract(v)-.5)*2.;k=mix(.42,1.,smoothstep(.5-w*2.,.5+w*2.,h));}
 vec4 s=surf(c*k,Nc,W,0.);s.rgb=mix(s.rgb,c*k*(1.+uCap.x*.6),clamp(uCap.x*.8,0.,1.));emit(s.rgb,uFinish==4||uFinish==6?max(s.a,.75):s.a);}`;
const FS=`precision highp sampler2DArray;in vec3 vS,vW,vN,vC;in vec2 vUv;flat in float vLay,vPart,vK;flat in vec4 g0,g1,g2,g3;flat in mat3 vR;
uniform sampler2DArray uTex;uniform float uClose;uniform vec2 uEdge;
void main(){
 vec4 q=vec4(g0.w-dot(vS,g0.xyz),g1.w-dot(vS,g1.xyz),g2.w-dot(vS,g2.xyz),g3.w-dot(vS,g3.xyz));if(min(min(q.x,q.y),min(q.z,q.w))<0.)discard;if(uMode==3){emit(vec3(0),1.);return;}
 if(!gl_FrontFacing&&uClose>.5)discard;
 vec3 tx=vLay<-.5?vec3(1):texture(uTex,vec3(vUv,vLay)).rgb,base=vC*tx,N=normalize(vN);float r=h11(vK*91.7+2.);
 float e=min(min(q.x,q.y),min(q.z,q.w)),fw=length(vec2(dFdx(e),dFdy(e))),g=uEdge.x*(1.-smoothstep(uEdge.y,uEdge.y+max(fw*1.5,.004),e));
 vec4 s=surf(colorize(base,vS,normalize(transpose(vR)*N),r,vPart),N,vW,g);emit(s.rgb,min(1.,s.a+g));}`;

function create({stage,state,app,THREE}){
 const scene=new THREE.Scene;for(const k of ['uMv','uMv2','uE','uE2','uIO','uCap'])U[k].value=new THREE.Vector4;U.uExt.value=new THREE.Vector3;U.uSun.value=new THREE.Vector3;U.uB.value=new THREE.Matrix3;U.uEdge.value=new THREE.Vector2;
 const mesh=new THREE.Mesh(new THREE.BufferGeometry,stage.material({vertex:VS,fragment:FS,uniforms:U,side:THREE.DoubleSide}));mesh.frustumCulled=false;scene.add(mesh);
 // 1枚ごとに「数える（裏・表）」「断面を塗る」の順で描く
 const count=(side,op)=>{const m=stage.material({vertex:VS,fragment:COUNT,uniforms:U,side,depthTest:false,depthWrite:false});Object.assign(m,{colorWrite:false,stencilWrite:true,stencilFunc:THREE.AlwaysStencilFunc,stencilFail:THREE.KeepStencilOp,stencilZFail:op,stencilZPass:op});return m};
 const backM=count(THREE.BackSide,THREE.IncrementWrapStencilOp),frontM=count(THREE.FrontSide,THREE.DecrementWrapStencilOp),capM=stage.material({vertex:VS,fragment:CAP,uniforms:U,side:THREE.BackSide,defines:{BOX:1}});
 Object.assign(capM,{stencilWrite:true,stencilRef:0,stencilFunc:THREE.NotEqualStencilFunc,stencilFail:THREE.ZeroStencilOp,stencilZFail:THREE.ZeroStencilOp,stencilZPass:THREE.ZeroStencilOp});
 const caps=[],box=new THREE.BoxGeometry(40,40,40);
 for(let i=0;i<100;i++){const a=new THREE.InstancedBufferAttribute(new Float32Array([i]),1),B=new THREE.InstancedBufferGeometry;B.index=box.index;B.setAttribute('position',box.attributes.position);B.setAttribute('aI',a);B.instanceCount=1;
  const o=[backM,frontM,capM].map((m,k)=>{const h=new THREE.Mesh(k===2?B:new THREE.BufferGeometry,m);h.frustumCulled=false;h.renderOrder=1+i*3+k;scene.add(h);return h});caps.push({a,o})}
 let baked=null,vat=null,limit=64;const V=(x,y,z)=>new THREE.Vector3(x,y,z);
 function build(){
  if(!baked)return;const src=meshGeometry(baked),g=new THREE.InstancedBufferGeometry;g.index=src.index;for(const k in src.attributes)g.setAttribute(k,src.attributes[k]);
  limit=Math.max(4,Math.min(100,Math.floor(3e6/baked.tris)));g.setAttribute('aI',new THREE.InstancedBufferAttribute(Float32Array.from({length:100},(_,i)=>i),1));g.boundingSphere=new THREE.Sphere(V(0,0,0),1e6);mesh.geometry.dispose();mesh.geometry=g;
  for(const c of caps){const h=new THREE.InstancedBufferGeometry;h.index=src.index;h.setAttribute('aV',src.attributes.aV);h.setAttribute('aI',c.a);h.instanceCount=1;h.boundingSphere=g.boundingSphere;c.o[0].geometry.dispose();c.o[0].geometry=c.o[1].geometry=h}U.uTex.value?.dispose();U.uTex.value=layerTexture(baked);
 }
 const e=new THREE.Euler,q=new THREE.Quaternion,p=V(0,0,0);
 // 動きの全部のコマで、切る方向の端がどこまで届くか
 function extent(a){let m=0;const s=Math.max(1,Math.floor(baked.V*baked.F/40000));for(let i=0;i<baked.V*baked.F;i+=s){const d=Math.abs(baked.pos[i*3]*a.x+baked.pos[i*3+1]*a.y+baked.pos[i*3+2]*a.z);if(d>m)m=d}return m*1.002}
 let extKey='';
 return {
  setModel(b,v){baked=b;vat=v;extKey='';build()},change(){},
  frame(T){
   const s=state,fr=x=>x-Math.floor(x),x=(a,b,p)=>Math.min(1,Math.max(0,(p-a)/(b-a)));setVat(U,vat);U.uFr.value=app.modelFrame(T);U.uAxis.value=AX[s.axis];
   let n=s.count;if(s.axis==='grid'){const m=Math.max(2,Math.min(10,Math.round(Math.sqrt(limit)),Math.round(s.count/3)+1));n=m*m}n=Math.min(n,limit);U.uN.value=n;mesh.geometry.instanceCount=n;
   // 切る向き
   const sway=Math.sin(T.cycle(1/s.cycle,'cycle')*Math.PI*2)*s.sway,A=s.axis==='x'?[V(0,0,1),V(0,1,0),V(1,0,0)]:s.axis==='y'||s.axis==='fan'?[V(1,0,0),V(0,0,-1),V(0,1,0)]:[V(1,0,0),V(0,1,0),V(0,0,1)];
   q.setFromEuler(e.set((s.tiltX+(s.axis==='z'?sway:0))*Math.PI/180,0,(s.tiltZ+(s.axis!=='z'?sway:0))*Math.PI/180));A.forEach(v=>v.applyQuaternion(q));U.uB.value.set(A[0].x,A[1].x,A[2].x,A[0].y,A[1].y,A[2].y,A[0].z,A[1].z,A[2].z);
   const key=[s.axis,s.tiltX,s.tiltZ,sway.toFixed(2)].join();if(key!==extKey){extKey=key;U.uExt.value.set(...A.map(extent))}
   U.uMv.value.set(s.gap,s.slide,s.turn*Math.PI/180,s.scale);U.uMv2.value.set(0,0,s.scatter,s.waves);U.uTo.value={x:0,y:1,z:2,dir:3}[s.slideTo];U.uSign.value=SIGN[s.sign];U.uEnv.value=ENV[s.env];U.uOrd.value=ORD[s.order];
   const c=fr(T.cycle(1/s.cycle,'cycle')),once=s.play==='once';
   // 「登場→退場」では、登場しきった後に1度だけ分かれて戻る
   const c1=once?Math.min(1,Math.max(0,(T.t-s.inSec)/Math.max(.1,s.holdSec))):c;U.uE.value.set(x(.08,.48,c1),x(.55,.95,c1),s.order==='same'?0:s.spread,c);
   U.uE2.value.set(s.waves,T.cycle(1/s.cycle,'cycle')*2,s.hit,0);
   U.uIO.value.set(T.in,T.out,s.thick,0);U.uCap.value.set(s.capGlow,0,0,0);U.uCapC.value={accent:0,slice:1,model:2}[s.cap];U.uPat.value={none:0,ring:1,line:2,grid:3,wood:4}[s.capPat];U.uPatN.value=s.patN;U.uClose.value=s.close?1:0;U.uEdge.value.set(s.edge,s.edgeW);U.uDelay.value=s.delay*(baked.dur?baked.F/baked.dur:0);
   U.uSun.value.copy(stage.u.uL.value);caps.forEach((c,i)=>c.o.forEach(h=>{h.visible=s.close&&i<n}));
   return scene;
  },renderOpts:()=>({range:5})};
}
const cyc=s=>s.env!=='always'||s.sway>0;
createApp({no:'T-0032',title:'Slice Displacement',rates:{cycle:'period'},slug:'SliceDisplacement',stencil:true,looks,themes,models:pickSamples('human','fox','robot','building','heart','sphere','knot','diamond','cube'),create,
 defaults:{model:'human',cam:[2.6,1.4,15.2],axis:'y',count:12,tiltX:0,tiltZ:0,sway:0,thick:1,gap:0,slide:.5,slideTo:'x',sign:'alt',waves:1,turn:0,scale:0,scatter:0,delay:0,env:'cycle',order:'ramp',spread:.5,cycle:5,hit:.5,cap:'accent',capPat:'none',patN:8,capGlow:.35,close:true,edge:0,edgeW:.02,finish:0,colorBy:1,glow:.35,glowKey:.6,shadow:.8,lightA:-35,lightE:42},
 sections:[
  {title:'切り方',items:[{choice:'axis',label:'切る形',options:{y:'横に輪切り',x:'縦に切る',z:'奥行きで切る',fan:'扇形',grid:'格子'}},{range:'count',label:'切り分ける数',min:2,max:100,step:1,note:'面の多いモデルでは、重くならないよう自動で上限を下げます。'},{range:'tiltZ',label:'切る面の傾き（左右）',min:-90,max:90,step:1,fmt:fmt.deg},{range:'tiltX',label:'切る面の傾き（前後）',min:-90,max:90,step:1,fmt:fmt.deg},{range:'sway',label:'切る面を揺らす',min:0,max:60,step:1,fmt:fmt.or0(fmt.deg)},{range:'thick',label:'板の厚み',min:.02,max:1,step:.01,fmt:fmt.pct}]},
  {title:'ずらし方',items:[{range:'slide',label:'ずらす量',min:0,max:4,step:.05,fmt:fmt.or0(fmt.f2)},{choice:'slideTo',label:'ずらす方向',options:{x:'左右',y:'上下',z:'前後',dir:'切る方向'},cols:4,show:s=>s.slide>0},{range:'gap',label:'間を空ける',min:0,max:3,step:.05,fmt:fmt.or0(fmt.f2)},{range:'turn',label:'回す',min:0,max:720,step:5,fmt:fmt.or0(fmt.deg)},{range:'scale',label:'大きさを変える',min:-1,max:1,step:.05,fmt:fmt.f2},{range:'scatter',label:'ばらばらに散らす',min:0,max:3,step:.05,fmt:fmt.or0(fmt.f2)},{choice:'sign',label:'向きの付け方',options:{alt:'互い違い',same:'同じ向き',ramp:'端ほど大きく',wave:'波',random:'ばらばら'}},{range:'delay',label:'動きの時間差（動くモデル）',min:0,max:4,step:.05,fmt:fmt.or0(fmt.sec),note:'1枚ごとに少し前の動きを見せます。'}]},
  {title:'時間の動き',items:[{choice:'env',label:'ずれ方の変化',options:{cycle:'分かれて戻る',wave:'波打ち続ける',beat:'拍ごとに跳ぶ',always:'ずれたまま'},cols:2},{range:'cycle',label:'1回の時間',min:.4,max:20,step:.1,fmt:fmt.sec,show:cyc},{choice:'order',label:'動き出す順番',options:{same:'同時',ramp:'端から順に',rev:'逆の端から',center:'中央から',random:'ばらばら'},show:s=>s.env==='cycle'||s.play==='once'},{range:'spread',label:'順番の差',min:0,max:1,step:.05,fmt:fmt.pct,show:s=>s.env==='cycle'&&s.order!=='same'},{range:'waves',label:'波の数',min:.25,max:6,step:.25,show:s=>s.env==='wave'||s.sign==='wave'},{range:'hit',label:'跳ぶ割合',min:.05,max:1,step:.05,fmt:fmt.pct,show:s=>s.env==='beat'}]},
  {title:'断面と質感',items:[{toggle:'close',label:'断面をふさぐ',note:'穴の開いたモデルで断面が乱れるときはオフにします。'},{choice:'cap',label:'断面の色',options:{accent:'アクセント',slice:'配色を順に',model:'本体と同じ'},show:s=>s.close},{choice:'capPat',label:'断面の模様',options:{none:'なし',ring:'輪',line:'斜線',grid:'方眼',wood:'年輪'},show:s=>s.close},{range:'patN',label:'模様の細かさ',min:1,max:30,step:1,show:s=>s.close&&s.capPat!=='none'},{range:'capGlow',label:'断面の光',min:0,max:2,step:.05,fmt:fmt.or0(fmt.f2),show:s=>s.close},{range:'edge',label:'切り口の線の光',min:0,max:3,step:.05,fmt:fmt.or0(fmt.f2)},{range:'edgeW',label:'線の太さ',min:.004,max:.1,step:.002,fmt:v=>v.toFixed(3),show:s=>s.edge>0},{choice:'finish',label:'本体の質感',options:{0:'標準',1:'金属',2:'陶器',3:'発光',4:'ガラス',5:'アニメ',6:'ホログラム'},cols:4}]}],
 playNotes:{endless:'好きな長さで録画できます。',loop:'最後と最初がつながります。速さは1周の長さに合わせて自動でそろえます。',once:'1枚ずつ飛んできて組み上がり、見せる時間の間に1度分かれて戻り、最後にばらけて消えます。'}
});
