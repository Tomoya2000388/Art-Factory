// No.T-0025 Ribbon Body: 動く人体や動物を、体に沿うリボンの集まりに変える
import {createApp,fmt} from './kit/ui.js?v=20261231-13';
import {vatUniforms,setVat,vatGLSL,meshGeometry,cornerColor,rng} from './kit/model.js?v=20261231-13';
import {pickSamples} from './kit/samples.js?v=20261231-13';
import {analyze,trace} from './ribbon.js?v=20261231-13';

const themes=[['紅白金',['#D7263D','#FF6B5E','#FFF1DC','#E8B04A'],'#FFE7B0'],['シアンと紫',['#24D3FF','#5B7CFF','#C04DFF'],'#C8F6FF'],['絹',['#F7EFE2','#D9C7A8','#A8895C'],'#FFFFFF'],['炎',['#FF2E1F','#FF8A1F','#FFE08A'],'#FFF0C0'],['桜',['#FF6FA8','#FFC4DA','#FFFFFF'],'#FFFFFF'],['氷',['#1F5BFF','#7FDCFF','#FFFFFF'],'#FFFFFF'],['新緑',['#0C8F5C','#7BE36A','#F2FFB0'],'#F0FFD0'],['墨',['#F4F4F4','#8D8D92','#2C2C30'],'#FFFFFF'],['虹',['#FF4D4D','#FFC24D','#5BE37A','#4DB8FF','#A24DFF'],'#FFFFFF'],['藍と金',['#F0C35A','#C98B2B','#2F6BFF'],'#FFE9B0']];
const th=i=>({colors:themes[i][1],accent:themes[i][2]});
const looks={
 peel:['らせんのリボンが舞う',{pattern:'spiral',density:26,turns:1,width:.1,free:'tail',peel:.8,tail:.4,...th(0),colorBy:1}],
 unravel:['ほどけて消える',{pattern:'spiral',density:32,turns:2,width:.08,free:'wave',peel:1.5,...th(1),colorBy:1,finish:2}],
 silk:['絹の包帯',{pattern:'rings',density:52,width:.075,free:'none',lag:0,ghost:1,...th(2),colorBy:2,finish:0,jitter:.5,body:'hide',glow:.15,offset:.03}],
 neon:['ネオンの輪',{pattern:'rings',density:46,width:.022,free:'none',lag:0,finish:3,pulse:.8,ghost:5,ghostGap:3,...th(1),colorBy:1,body:'hide',shadow:0,glow:1}],
 muscle:['手足に沿う線',{pattern:'along',density:72,width:.04,lag:0,free:'tail',peel:.45,tail:.25,...th(3),colorBy:5,pulse:.6,finish:3,body:'hide',shadow:0}],
 wind:['風に流される',{pattern:'spiral',density:30,turns:3,width:.07,free:'wind',peel:1.6,windX:1.6,clip:3,...th(4),colorBy:2,lag:.3}],
 run:['走る残像',{clip:3,pattern:'level',density:46,width:.05,free:'none',ghost:6,ghostGap:2,ghostMove:.12,mX:-.4,mRotY:-90,...th(5),colorBy:1,finish:3,body:'none',shadow:0}],
 fox:['金のリボンの狐',{model:'fox',clip:1,pattern:'spiral',density:34,turns:2,width:.075,free:'tail',peel:.7,tail:.35,finish:1,...th(9),colorBy:1}]
};
const U={...vatUniforms(),uS:{value:null},uW:{value:.1},uMotion:{value:null},uFree:{value:0},uPeel:{value:1},uTail:{value:.3},uWave:{value:0},uLag:{value:0},uGh:{value:null},uWind:{value:null},uTwist:{value:1},uPulse:{value:null},uIO:{value:null},uBodyA:{value:.2},uJit:{value:.2},uFlowS:{value:.6},uOff:{value:.02}};
const VS=vatGLSL()+`
in vec4 aA;in vec4 aB;in float aSide;uniform highp sampler2D uS;uniform float uW,uPeel,uTail,uWave,uLag,uTwist,uJit,uFlowS,uOff;uniform int uFree;uniform vec4 uGh,uIO,uPulse;uniform vec3 uWind;
out vec3 vP,vN,vC;out vec4 vD;
void pt(float i,float fr,out vec3 p,out vec3 n,out vec4 c){int k=int(i+.5);ivec2 q=ivec2((k%1024)*2,k/1024);vec4 a=texelFetch(uS,q,0),d=texelFetch(uS,q+ivec2(1,0),0);vatTri(a.xyz,vec2(a.w,d.x),fr,p,n);c=d;}
float at(float d){float k=aA.x-aA.y+d,n=abs(aA.z);if(aA.z<0.)k=mod(k,n-1.);return aA.y+clamp(k,0.,n-1.);}
void main(){
 // aA: 点番号, リボンの先頭, 点の数（輪は負）, リボンの乱数  aB: 0→1の位置, 端からの距離, 全長, 残像番号用
 float seed=aA.w,g=float(gl_InstanceID);vec3 r=h31(seed*917.+3.);
 float fr=uFr-g*uGh.x-uLag*30.*(r.x*r.x+.25*aB.x);vec3 p,n,a,b,a2,b2,x,y;vec4 d,e;pt(aA.x,fr,p,n,d);
 // 前後の点とならして、モデルの角ばりを消す
 pt(at(-2.),fr,a,x,e);y=x;pt(at(2.),fr,b,x,e);y+=x;pt(at(-5.),fr,a2,x,e);y+=x*.7;pt(at(5.),fr,b2,x,e);y+=x*.7;p=p*.3+(a+b)*.22+(a2+b2)*.13;n=normalize(n+y+1e-5);
 vec3 T=normalize(b2-a2+(b-a)+1e-5),B=normalize(cross(n,T)+1e-5);float key=d.y;
 // ほどけ具合 q（0=体に密着）
 float q=0.;if(uFree==1)q=smoothstep(1.-uTail*(.5+r.y),1.,aB.x)*step(.35,r.z+uTail*.5);
 else if(uFree==2){float f=uWave*1.9-.45;q=1.-smoothstep(f-.22,f+.22,.55*key+.3*aB.x+.15*r.x);q*=1.-smoothstep(1.6,1.9,uWave*1.9);}
 else if(uFree==3){float s=.5+.5*sin(uTime*(1.)+r.x*TAU);q=smoothstep(.25,1.,vn(p*1.1+vec3(-uTime*.0,r.x*9.,0.))*.6+.55*aB.x*s);}
 q*=uPeel;
 float inn=uIO.x,out_=uIO.y;float qi=1.-smoothstep(0.,1.,clamp(inn*2.-(.6*key+.4*r.x),0.,1.)),qo=smoothstep(0.,1.,clamp(out_*2.-(.6*key+.4*r.x),0.,1.));float qa=max(qi,qo);
 float Q=q+qa*2.6;
 vec3 P=p+n*(uOff+Q*(.18+.35*r.y));vec3 fl=flow(p*uFlowS+vec3(seed*2.,0.,0.),uTime+aB.x*1.5);P+=fl*Q*.42+uWind*Q*(.35+.65*aB.x)*(.7+.5*sin(uTime+p.y*1.5+r.x*6.))+vec3(0.,qa*qa*.9*(qo>qi?1.:-.3),0.);
 float an=(r.x-.5)*uJit*1.2+Q*uTwist*sin(aB.y*2.6+uTime*2.+seed*30.)*1.5;B=rotAx(B,T,an);vec3 N=rotAx(n,T,an);
 float w=uW*(1.+uJit*(r.y-.5)*1.6)*(1.-pow(g/max(uGh.y,1.),1.)*.6)*smoothstep(0.,.12,min(aB.x,1.-aB.x)*aB.z*1.6+aB.w);w*=1.-smoothstep(.55,1.,qa);
 P+=n*g*uGh.z;P+=B*aSide*w*.5;
 vec4 W=uM*vec4(P,1.);W.x+=g*uGh.w;vP=W.xyz;vN=normalize(mat3(uM)*N);
 vec3 base=vec3(floor(d.w/65536.),mod(floor(d.w/256.),256.),mod(d.w,256.))/255.;vC=colorize(base,p,n,r.z,d.z);
 float pu=0.;if(uPulse.x>0.){float f=fract(aB.y*uPulse.y*.25+r.x-uPulse.z);pu=pow(f,14.)*uPulse.x*3.;}
 vD=vec4(pu,1.-g/max(uGh.y,1.)*.88,aSide,Q);gl_Position=projectionMatrix*viewMatrix*W;if(w<.0008)gl_Position=vec4(9,9,9,1);
}`;
const FS=`in vec3 vP,vN,vC;in vec4 vD;uniform vec4 uGh;
void main(){vec3 N=normalize(vN+cross(vN,vec3(0,1,0))*vD.z*.35);vec3 c=vC*(gl_FrontFacing?1.:.72);vec4 s=surf(c,N,vP,vD.x);float e=smoothstep(1.,.86,abs(vD.z));if(uFinish!=3)s.rgb*=.82+.18*e;
 float a=s.a*vD.y;if(uMode==3&&a<.4)discard;emit(s.rgb*mix(1.,vD.y,step(1.5,uGh.y)),a);}`;
const BVS=vatGLSL()+`in float aV,aLay,aPart;in vec2 aUv;in vec3 aCol;out vec3 vP,vN,vC;void main(){vec3 p,n;vat(int(aV+.5),uFr,p,n);vec4 W=uM*vec4(p-n*.05,1.);vP=W.xyz;vN=mat3(uM)*n;vC=colorize(aCol,p,n,.5,aPart);gl_Position=projectionMatrix*viewMatrix*W;}`;
const BFS=`in vec3 vP,vN,vC;uniform float uBodyA;void main(){if(uMode==3)discard;vec4 s=surf(vC*uBodyA,normalize(vN),vP,0.);emit(s.rgb,1.);}`;

function create({stage,state,app,THREE}){
 const scene=new THREE.Scene;U.uGh.value=new THREE.Vector4;U.uIO.value=new THREE.Vector4;U.uPulse.value=new THREE.Vector4;U.uWind.value=new THREE.Vector3;
 const solid=stage.material({vertex:VS,fragment:FS,uniforms:U}),bodyM=stage.material({vertex:BVS,fragment:BFS,uniforms:U}),hideM=stage.material({vertex:BVS,fragment:BFS,uniforms:U});hideM.colorWrite=false;
 const mesh=new THREE.Mesh(new THREE.BufferGeometry,solid),body=new THREE.Mesh(new THREE.BufferGeometry,bodyM);mesh.frustumCulled=body.frustumCulled=false;body.renderOrder=-1;scene.add(body,mesh);
 let baked=null,A=null,vat=null,sig='';
 function build(){
  if(!baked)return;const s=[state.pattern,state.density,state.turns,state.seed].join();if(s===sig)return;sig=s;
  const {S,strips}=trace(baked,A,state),R=rng(state.seed),n=S.length,H=Math.max(1,Math.ceil(n/1024)),d=new Float32Array(2048*H*4);
  const colOf=vertexColors(baked);
  S.forEach((p,i)=>{const c=colOf(p[0]),o=i*8;d.set([p[0],p[1],p[2],p[3],p[4],p[5],baked.part[p[0]],c],o)});
  U.uS.value?.dispose();const t=new THREE.DataTexture(d,2048,H,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;U.uS.value=t;
  const a=new Float32Array(n*8),b=new Float32Array(n*8),side=new Float32Array(n*2),ix=[];
  for(const st of strips){const seed=R(),flip=R()<.5;for(let i=0;i<st.n;i++){const k=st.from+i,u=flip?1-i/(st.n-1):i/(st.n-1),lp=st.loop&&state.free==='none'?1:0;for(let j=0;j<2;j++){const o=(k*2+j)*4;a.set([k,st.from,st.loop?-st.n:st.n,seed],o);b.set([u,i/(st.n-1)*st.L,st.L,lp],o);side[k*2+j]=j?1:-1}if(i)ix.push(k*2-2,k*2-1,k*2,k*2,k*2-1,k*2+1)}}
  mesh.geometry.dispose();const g=new THREE.InstancedBufferGeometry;g.setAttribute('aA',new THREE.BufferAttribute(a,4));g.setAttribute('aB',new THREE.BufferAttribute(b,4));g.setAttribute('aSide',new THREE.BufferAttribute(side,1));g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix),1));g.instanceCount=1;g.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e6);mesh.geometry=g;
 }
 return {
  setModel(b,v){baked=b;vat=v;A=analyze(b);sig='';body.geometry.dispose();body.geometry=meshGeometry(b);build()},
  change(k){if(k.some(x=>['pattern','density','turns','seed','free'].includes(x))){if(k.includes('free'))sig='';build()}},
  frame(T){
   const s=state;setVat(U,vat);U.uFr.value=app.modelFrame(T);U.uW.value=s.width;U.uFree.value={none:0,tail:1,wave:2,wind:3}[s.free];U.uPeel.value=s.peel;U.uTail.value=s.tail;const w=T.cycle(1/s.waveSec,'wave');U.uWave.value=w-Math.floor(w);
   U.uLag.value=s.lag;U.uTwist.value=s.twist;U.uJit.value=s.jitter;U.uFlowS.value=s.flowScale;U.uOff.value=s.offset;U.uWind.value.set(s.windX,s.windY,s.windZ);U.uGh.value.set(s.ghostGap,s.ghost,s.ghostOut,s.ghostMove);const pc=T.cycle(s.pulseSpeed*.5,'pulse');U.uPulse.value.set(s.pulse,s.pulseLen,pc-Math.floor(pc),0);U.uIO.value.set(T.in,T.out,0,0);U.uBodyA.value=s.bodyA;
   mesh.geometry.instanceCount=s.ghost;solid.depthWrite=s.ghost<2&&![4,6].includes(+s.finish);
   const io=T.in<1||T.out>0;body.visible=s.body!=='none'&&!(io&&s.body==='hide');body.material=s.body==='hide'?hideM:bodyM;U.uBodyA.value=s.bodyA*Math.min(1,T.in)*(1-T.out);if(s.body==='skin'&&io&&U.uBodyA.value<.02)body.visible=false;
   return scene;
  }};
}
function vertexColors(b){const c=new Float32Array(b.V).fill(-1);for(let i=0;i<b.vat.length;i++){const v=b.vat[i];if(c[v]>=0)continue;const q=cornerColor(b,i,b.uv[i*2],b.uv[i*2+1]).map(x=>Math.round(Math.min(1,x)*255));c[v]=q[0]*65536+q[1]*256+q[2]}return v=>Math.max(0,c[v])}

createApp({no:'T-0025',title:'Ribbon Body',rates:{waveSec:'period',pulseSpeed:'rate'},slug:'RibbonBody',looks,themes,models:pickSamples('human','fox','robot','bird','butterfly','fish','heart','knot','sphere'),create,
 defaults:{model:'human',cam:[1.9,.3,13.4],pattern:'spiral',density:26,turns:1,width:.1,jitter:.25,offset:.02,free:'tail',peel:.8,tail:.4,waveSec:5,windX:0,windY:0,windZ:0,twist:1,flowScale:.55,lag:.12,ghost:1,ghostGap:3,ghostOut:0,ghostMove:0,pulse:0,pulseLen:1,pulseSpeed:1,body:'none',bodyA:.2,colorBy:1,finish:2,glow:.35,glowKey:.5,shadow:.6},
 sections:[
  {title:'リボンの巻き方',items:[{choice:'pattern',label:'巻き方',options:{spiral:'らせん',rings:'輪',along:'手足に沿う',level:'水平'},cols:4},{range:'density',label:'リボンの細かさ',min:6,max:110,step:1},{range:'turns',label:'らせんの本数（傾き）',min:1,max:8,step:1,show:s=>s.pattern==='spiral'},{range:'width',label:'リボンの幅',min:.005,max:.4,step:.005,fmt:v=>v.toFixed(3)},{range:'jitter',label:'幅・傾きのばらつき',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},{range:'offset',label:'体から浮かせる',min:-.05,max:.8,step:.01,fmt:fmt.f2}]},
  {title:'ほどける・巻き付く',items:[{choice:'free',label:'ほどけ方',options:{none:'なし',tail:'端が舞う',wave:'上から順に',wind:'風に流れる'},cols:4,notes:{wave:'上からほどけていき、また巻き付きます。',tail:'リボンの片端が体から離れて舞います。'}},{range:'peel',label:'離れる量',min:0,max:4,step:.05,fmt:fmt.f2,show:s=>s.free!=='none'},{range:'tail',label:'舞う部分の長さ',min:.05,max:1,step:.05,fmt:fmt.pct,show:s=>s.free==='tail'},{range:'waveSec',label:'ほどけて戻るまでの時間',min:1.5,max:20,step:.5,fmt:fmt.sec,show:s=>s.free==='wave'},{range:'twist',label:'リボンのねじれ',min:0,max:3,step:.05,fmt:fmt.or0(fmt.f2)},{range:'flowScale',label:'舞い方の細かさ',min:.1,max:2,step:.05,fmt:fmt.f2},{range:'windX',label:'風（左右）',min:-3,max:3,step:.1,fmt:fmt.or0(fmt.sign)},{range:'windY',label:'風（上下）',min:-3,max:3,step:.1,fmt:fmt.or0(fmt.sign)},{range:'windZ',label:'風（奥・手前）',min:-3,max:3,step:.1,fmt:fmt.or0(fmt.sign)}]},
  {title:'動きの遅れ・残像',items:[{range:'lag',label:'体の動きに遅れてついてくる',min:0,max:1,step:.02,fmt:fmt.or0(v=>v.toFixed(2)+' 秒'),note:'速く動くほど、リボンが伸びて流れます。'},{range:'ghost',label:'残像の数',min:1,max:12,step:1,fmt:v=>v>1?v+' 枚':'なし',fixed:true},{range:'ghostGap',label:'残像の間隔',min:.5,max:12,step:.5,fmt:v=>v+' コマ',show:s=>s.ghost>1},{range:'ghostMove',label:'残像を横へずらす',min:-1,max:1,step:.02,fmt:fmt.or0(fmt.sign),show:s=>s.ghost>1},{range:'ghostOut',label:'残像を外へ広げる',min:0,max:.4,step:.01,fmt:fmt.or0(fmt.f2),show:s=>s.ghost>1}]},
  {title:'質感・光',items:[{choice:'finish',label:'質感',options:{0:'布',1:'金属',2:'サテン',3:'発光',4:'ガラス',5:'アニメ',6:'ホログラム'},cols:4},{range:'pulse',label:'走る光',min:0,max:2,step:.05,fmt:fmt.or0(fmt.f2)},{range:'pulseLen',label:'走る光の間隔（細かさ）',min:.2,max:4,step:.1,fmt:fmt.f2,show:s=>s.pulse>0},{range:'pulseSpeed',label:'走る光の速さ',min:-4,max:4,step:.1,fmt:fmt.f2,show:s=>s.pulse>0},{choice:'body',label:'中の体',options:{none:'見せない',hide:'裏側を隠す',skin:'うっすら見せる'},notes:{hide:'体は透明のまま、奥のリボンだけを隠します。'}},{range:'bodyA',label:'体の明るさ',min:.02,max:1,step:.02,fmt:fmt.pct,show:s=>s.body==='skin'}]}],
 playNotes:{endless:'好きな長さで録画できます。',loop:'最後と最初がつながります。速さは1周の長さに合わせて自動でそろえます。',once:'リボンが巻き付いて体が現れ、最後にほどけて消えます。'}
});
