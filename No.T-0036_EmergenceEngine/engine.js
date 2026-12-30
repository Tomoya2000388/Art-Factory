// 創発エンジン。目標の形はどこにも与えず、粒どうし・粒と場の「近所だけのやりとり」から構造を生む。
// 粒：位置・速度・向き・位相・種。場：化学物質c、反応拡散のu・v、相分離の濃度φ。
import {HEAD,LIB,rng} from '../No.0000_Home/studio/lab/lab.js?v=20261231-10';
import {TW,rows,AT,GRID_GLSL,createGrid,maskSdf} from '../No.0000_Home/studio/lab/particles.js?v=20261229-6';
export const MAX_SPECIES=5;

// 場は周期境界（または壁）の格子。3Dのときは断面を1枚のテクスチャに並べる
const FLD=`uniform sampler2D F;uniform ivec3 fDim;uniform int fTx,wrap;uniform vec3 ext;
ivec2 fPx(ivec3 c){return ivec2(c.x+(c.z%fTx)*fDim.x,c.y+(c.z/fTx)*fDim.y);}
ivec3 fWrap(ivec3 c){return wrap>0?(c+fDim*2)%fDim:clamp(c,ivec3(0),fDim-1);}
vec4 fAt(ivec3 c){return texelFetch(F,fPx(fWrap(c)),0);}
vec4 fld(vec3 p){vec3 q=(p/ext*.5+.5)*vec3(fDim)-.5,i=floor(q),t=q-i;ivec3 c=ivec3(i);
 vec4 a=mix(mix(fAt(c),fAt(c+ivec3(1,0,0)),t.x),mix(fAt(c+ivec3(0,1,0)),fAt(c+ivec3(1,1,0)),t.x),t.y);if(fDim.z<2)return a;
 c.z++;vec4 b=mix(mix(fAt(c),fAt(c+ivec3(1,0,0)),t.x),mix(fAt(c+ivec3(0,1,0)),fAt(c+ivec3(1,1,0)),t.x),t.y);return mix(a,b,t.z);}`;
const STEP=HEAD+GRID_GLSL+LIB+FLD+`
layout(location=0) out vec4 oP;layout(location=1) out vec4 oV;layout(location=2) out vec4 oA;
uniform sampler2D pos,vel,aux,sdf;uniform int N,S,frame,pairs,hasSdf,three;uniform float R,dt,fric,v0,noise,chir,rep,repR,life,ali,coh,chemo,slime,sA,sD,turn,sync,syncJ,rdPull,chPull,nref,beta,ratio,vmax,kick,blast,friendR;uniform float M[25];uniform vec4 poke;
void main(){int id=int(gl_FragCoord.x)+int(gl_FragCoord.y)*1024;if(id>=N){oP=vec4(0,0,-99,0);oV=vec4(0);oA=vec4(0);return;}
 vec4 P=texelFetch(pos,pid(id),0),V=texelFetch(vel,pid(id),0),A=texelFetch(aux,pid(id),0);vec3 p=P.xyz,v=V.xyz,f=vec3(0),mv=vec3(0),mc=vec3(0);int s=id%S;float th=A.x,dth=0.,n=0.,same=0.,ns=0.;
 vec3 h=vec3(cos(V.w),sin(V.w),0.);if(three>0){float z=clamp(A.w,-1.,1.);h=vec3(h.xy*sqrt(1.-z*z),z);}
 if(pairs>0){ivec3 c=gCellOf(p);for(int z=(gDim.z>1?-1:0);z<=(gDim.z>1?1:0);z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec3 q=c+ivec3(x,y,z);float w=gWeight(q);for(int k=0;k<gK;k++){int j=gGet(q,k);if(j<0)break;if(j==id)continue;
  vec3 d=gDelta(texelFetch(pos,pid(j),0).xyz-p);float l=length(d);if(l>=R||l<1e-6)continue;vec3 e=d/l;float r=l/R;int t=j%S;vec4 B=texelFetch(aux,pid(j),0);float k1=w*(1.-r);n+=w;ns+=k1;if(t==s)same+=w;
  if(l<repR)f-=e*rep*(1./max(l/repR,.12)-1.)*.35*w;
  if(life!=0.&&r>beta)f+=e*life*M[s*5+t]*(1.-abs(2.*r-1.-beta)/(1.-beta))*w;
  if(ali!=0.){vec4 U=texelFetch(vel,pid(j),0);vec3 u=vec3(cos(U.w),sin(U.w),0);if(three>0){float zz=clamp(B.w,-1.,1.);u=vec3(u.xy*sqrt(1.-zz*zz),zz);}mv+=u*k1;}
  mc+=d*k1;
  if(sync!=0.||syncJ!=0.){float a=B.x-th;dth+=sin(a)*k1;f+=e*syncJ*cos(a)*(1.-r)*w*.8;}
 }}
  f/=nref;if(ns>0.){f+=coh*mc/ns/R*1.2;}}
 vec4 C=vec4(0);
 if(chemo!=0.||slime!=0.||rdPull!=0.||chPull!=0.){vec3 e=ext*2./vec3(fDim)*1.5;C=fld(p);vec4 gx=fld(p+vec3(e.x,0,0))-fld(p-vec3(e.x,0,0)),gy=fld(p+vec3(0,e.y,0))-fld(p-vec3(0,e.y,0)),gz=three>0?fld(p+vec3(0,0,e.z))-fld(p-vec3(0,0,e.z)):vec4(0);
  // 化学走性：濃いほど感度が鈍る（対数型の応答）
  vec3 g=vec3(gx.x,gy.x,gz.x)/(1.+C.x);f+=chemo*g*1.6/(1.+length(g)*1.5);f+=rdPull*vec3(gx.z,gy.z,gz.z)*5.;f+=chPull*vec3(gx.w,gy.w,gz.w)*1.2*(s%2==0?1.:-1.);
  if(slime!=0.){float a=V.w,r1=(hi(id,frame+5)-.5);vec3 z=vec3(0,0,h.z*sD);float c0=fld(p+vec3(cos(a),sin(a),0)*sD+z).x,cl=fld(p+vec3(cos(a+sA),sin(a+sA),0)*sD+z).x,cr=fld(p+vec3(cos(a-sA),sin(a-sA),0)*sD+z).x;
   float tn=c0>cl&&c0>cr?0.:c0<cl&&c0<cr?sign(r1):cl>cr?1.:-1.;V.w+=tn*turn*slime*dt*(.7+.6*hi(id,frame+9));
   if(three>0){float cu=fld(p+h*sD+vec3(0,0,sD*.7)).x,cd=fld(p+h*sD-vec3(0,0,sD*.7)).x;A.w+=sign(cu-cd)*slime*dt*2.;}}}
 // 向き：近所の平均へそろえる（Vicsek型）＋ゆらぎ＋回転の偏り
 if(ali!=0.&&ns>0.){vec3 m=mv/ns;float a=atan(m.y,m.x)-V.w;V.w+=sin(a)*length(m.xy)*min(ali*6.*dt,1.);A.w+=(m.z-A.w)*min(ali*4.*dt,1.);}
 V.w+=(hi(id,frame)-.5)*noise*sqrt(dt)*5.+chir*dt*3.;A.w=clamp(A.w+(hi(id,frame+3)-.5)*noise*sqrt(dt)*2.,-1.,1.);if(three==0)A.w=0.;
 V.w=mod(V.w+PI,TAU)-PI;h=vec3(cos(V.w),sin(V.w),0)*sqrt(1.-A.w*A.w)+vec3(0,0,A.w);
 th+=dt*(A.z+(ns>0.?sync*dth/ns*4.:0.));th=mod(th+PI,TAU)-PI;
 if(hasSdf>0){vec3 q=texture(sdf,vec2(p.x/ratio,p.y)*.5+.5).rgb;if(q.r<.05){f.xy+=q.gb*(1.-q.r/.05)*2.5;if(q.r<0.)p.xy+=q.gb*min(-q.r,.02);float into=dot(h.xy,q.gb);if(into<0.)V.w=atan(q.b,q.g)+(hi(id,frame+7)-.5)*2.;}}
 if(poke.z!=0.){vec2 d=p.xy-poke.xy;float l=length(d);f.xy+=d/max(l,.02)*poke.z*exp(-l*l/(poke.w*poke.w))*4.;}
 if(kick>0.)f+=(hi3(id,frame+13)-.5)*kick*60.*(three>0?vec3(1):vec3(1,1,0));if(blast>0.)f+=p/max(length(p),.05)*blast*30.*exp(-dot(p,p)*3.);
 float fm=length(f);if(fm>40.)f*=40./fm;
 v+=(f*fric+h*v0*fric-v*fric)*min(dt,1./fric);float sp=length(v);if(sp>vmax)v*=vmax/sp;if(three==0)v.z=0.;p+=v*dt;
 if(v0<=0.&&sp>1e-4)V.w=atan(v.y,v.x);
 if(wrap>0)p=mod(p+ext,ext*2.)-ext;else{vec3 q=sign(p)*step(ext*.985,abs(p));if(any(notEqual(q,vec3(0)))){v-=q*max(q*v,vec3(0))*1.5;if(q.x!=0.)V.w=PI-V.w;if(q.y!=0.)V.w=-V.w;if(q.z!=0.)A.w=-A.w;}p=clamp(p,-ext*.985,ext*.985);}
 if(three==0)p.z=0.;
 oP=vec4(p,1);oV=vec4(v,V.w);oA=vec4(th,mix(A.y,n/nref,.2),A.z,A.w);}`.replace("f/=nref;if(ns>0.){f+=coh*mc/ns/R*1.2;}}","f/=nref;if(ns>0.)f+=coh*mc/ns/R*1.2;}").replace("syncJ*cos(a)*(1.-r)*w*.8;}\n }}","syncJ*cos(a)*(1.-r)*w*.8;}\n }}");
const DEPV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D pos;uniform ivec3 fDim;uniform int fTx;uniform vec3 ext;${AT}
void main(){vec3 p=texelFetch(pos,pid(gl_VertexID),0).xyz;ivec3 c=clamp(ivec3((p/ext*.5+.5)*vec3(fDim)),ivec3(0),fDim-1);vec2 q=vec2(c.x+(c.z%fTx)*fDim.x,c.y+(c.z/fTx)*fDim.y)+.5;ivec2 s=ivec2(fDim.x*fTx,fDim.y*((fDim.z+fTx-1)/fTx));gl_PointSize=1.;gl_Position=vec4(q/vec2(s)*2.-1.,0,1);}`;
const ONE=HEAD+`uniform float amt;out vec4 o;void main(){o=vec4(amt);}`;
const FIELD=HEAD+FLD+`out vec4 o;uniform sampler2D dep;uniform float dC,decay,feed,kill,rdOn,rdSeed,chOn,kappa,dt,out_,chNoise,chGrow;uniform int first;
vec4 lap(ivec3 c,vec4 m){vec4 a=fAt(c+ivec3(1,0,0))+fAt(c-ivec3(1,0,0))+fAt(c+ivec3(0,1,0))+fAt(c-ivec3(0,1,0));if(fDim.z<2){vec4 b=fAt(c+ivec3(1,1,0))+fAt(c+ivec3(-1,1,0))+fAt(c+ivec3(1,-1,0))+fAt(c+ivec3(-1,-1,0));return a*.2+b*.05-m;}return (a+fAt(c+ivec3(0,0,1))+fAt(c-ivec3(0,0,1)))/6.-m;}
float lapW(ivec3 c){float m=fAt(c).w,s=fAt(c+ivec3(1,0,0)).w+fAt(c-ivec3(1,0,0)).w+fAt(c+ivec3(0,1,0)).w+fAt(c-ivec3(0,1,0)).w;if(fDim.z<2)return s-4.*m;return s+fAt(c+ivec3(0,0,1)).w+fAt(c-ivec3(0,0,1)).w-6.*m;}
// 化学ポテンシャル μ=φ³-φ-κ∇²φ。φはμの勾配に沿って移るだけなので、総量は変わらない
float mu(ivec3 c){c=fWrap(c);float f=fAt(c).w;return f*f*f-f-kappa*lapW(c);}
void main(){ivec2 q=ivec2(gl_FragCoord.xy);ivec3 c=ivec3(q.x%fDim.x,q.y%fDim.y,q.x/fDim.x+(q.y/fDim.y)*fTx);if(c.z>=fDim.z){o=vec4(0);return;}
 vec4 m=fAt(c),L=lap(c,m);float d=first>0?texelFetch(dep,q,0).r:0.;
 m.x=max(m.x+dC*L.x+d*out_-m.x*decay*dt,0.);m.x=min(m.x,60.);
 if(rdOn>0.){float u=m.y,v=m.z,r=u*v*v;m.y=clamp(u+(L.y-r+feed*(1.-u)),0.,1.5);m.z=clamp(v+(.5*L.z+r-(feed+kill)*v)+min(d*rdSeed*.05,.3),0.,1.5);}
 if(chOn>0.){float a=mu(c),s=mu(c+ivec3(1,0,0))+mu(c-ivec3(1,0,0))+mu(c+ivec3(0,1,0))+mu(c-ivec3(0,1,0));float n=4.;if(fDim.z>1){s+=mu(c+ivec3(0,0,1))+mu(c-ivec3(0,0,1));n=6.;}m.w+=chOn*.035*(s-n*a);}
 o=m;}`;
// ---------- 描画 ----------
const PV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D pos,vel,aux;uniform mat4 vp;uniform vec3 right,up,eye;uniform float size,vmax,grow;uniform int S,colorBy,shape;out vec2 q;out float vD;flat out float vC;flat out vec3 vP;${AT}
void main(){int i=gl_InstanceID,k=gl_VertexID;vec4 P=texelFetch(pos,pid(i),0),V=texelFetch(vel,pid(i),0),A=texelFetch(aux,pid(i),0);vec2 c=vec2(k==1||k==2||k==4?1:-1,k==2||k==4||k==5?1:-1);q=c;
 vC=colorBy==0?(S>1?float(i%S)/float(S-1):.8):colorBy==1?V.w/6.2831853+.5:colorBy==2?clamp(A.y*.45,0.,1.):colorBy==3?A.x/6.2831853+.5:clamp(length(V.xyz)/vmax*1.6,0.,1.);
 vec3 p=P.xyz;vP=p;float s=size*(1.+grow*min(A.y,2.));
 if(shape==1){vec3 h=vec3(cos(V.w),sin(V.w),0)*sqrt(max(1.-A.w*A.w,0.))+vec3(0,0,A.w);vec3 e=normalize(eye-p),r=normalize(cross(e,h)+1e-5);p+=(h*c.x*2.4+r*c.y*.8)*s;}else p+=(right*c.x+up*c.y)*s;
 vD=distance(p,eye);gl_Position=vp*vec4(p,1);}`;
const PF=HEAD+LIB+`in vec2 q;in float vD;flat in float vC;flat in vec3 vP;out vec4 o;uniform float alpha,fog,camD,size;uniform int shape,loopCol;uniform vec3 right,up,back;uniform mat4 vp;
void main(){float l=dot(q,q);vec3 c=loopCol>0?palLoop(vC):pal(vC);float a=alpha,f=exp(-max(vD-camD,0.)*fog)*mix(1.,exp(-max(camD-vD,0.)*0.),1.);
 if(shape==1){float w=(1.-q.x)*.5;float t=1.-smoothstep(.0,1.,abs(q.y)/max((q.x+1.)*.5,.05));if(q.x>.82)t*=smoothstep(1.,.82,q.x);a*=t*(.15+.85*(q.x+1.)*.5);o=vec4(c*a*f*1.3,a*f);return;}
 if(l>1.)discard;
 if(shape==2){float z=sqrt(1.-l);vec3 n=right*q.x+up*q.y+back*z;float d=max(dot(n,normalize(vec3(-.4,.8,.6))),0.);c=c*(.2+.9*d)+pow(max(dot(n,normalize(vec3(-.35,.7,.9))),0.),40.)*.6+c*pow(1.-z,3.)*.8;vec4 p=vp*vec4(vP+(right*q.x+up*q.y+back*z)*size,1);gl_FragDepth=p.z/p.w*.5+.5;o=vec4(c*f,1);return;}
 gl_FragDepth=gl_FragCoord.z;float k=exp(-l*3.5)*(1.-l);a*=k*f;o=vec4(c*a*1.5,a);}`;
const SPLAT=HEAD+LIB+`in vec2 q;in float vD;flat in float vC;flat in vec3 vP;out vec4 o;uniform int loopCol;uniform float amt;void main(){float l=dot(q,q);if(l>1.)discard;float k=(1.-l)*(1.-l)*amt;o=vec4((loopCol>0?palLoop(vC):pal(vC))*k,k);}`;
const LIQUID=HEAD+LIB+`in vec2 uv;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float level,gloss,heat;
void main(){vec4 s=texture(t,uv);float d=s.a;vec2 g=vec2(texture(t,uv+vec2(px.x,0)).a-texture(t,uv-vec2(px.x,0)).a,texture(t,uv+vec2(0,px.y)).a-texture(t,uv-vec2(0,px.y)).a);vec3 b=s.rgb/max(d,1e-3);
 if(heat>0.){vec3 c=pal(1.-exp(-d*.9));float a=smoothstep(.02,.4,d);o=vec4(c*a,a);return;}
 float h=log(1.+d/level),a=smoothstep(.62,.76,h);vec3 n=normalize(vec3(-g/(d+level)*2.2,.55+.25*h)),L=normalize(vec3(-.45,.75,.6));float df=max(dot(n,L),0.),sp=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),70.),rim=smoothstep(1.05,.68,h);
 vec3 c=b*(.25+.75*df)+sp*gloss+b*rim*.9+pow(1.-n.z,3.)*b*.7;o=vec4(c*a,a);}`;
const BACK=HEAD+LIB+FLD+`in vec2 uv;out vec4 o;uniform int what;uniform float k;void main(){vec3 p=vec3((uv*2.-1.)*ext.xy,0);vec4 f=vec4(0);if(fDim.z<2)f=fld(p);else for(int i=0;i<8;i++)f+=fld(vec3(p.xy,(float(i)+.5)/4.*ext.z-ext.z))/8.;
 float v=what==1?1.-exp(-f.x*.45):what==2?smoothstep(.08,.36,f.z):.5+.5*clamp(f.w,-1.,1.);vec3 c=pal(v);float a=what==3?1.:smoothstep(.0,.25,v);o=vec4(c*a,a)*k;}`;
const FADE=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D t;uniform float k;void main(){o=max(texture(t,uv)*k-.0006,0.);}`,COPY=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D t;uniform float k;void main(){o=texture(t,uv)*k;}`;
// 秩序変数を計算するために、粒ごとの量を並べる
const OBS=HEAD+AT+`layout(location=0) out vec4 a;layout(location=1) out vec4 b;uniform sampler2D pos,vel,aux;uniform int N;void main(){ivec2 q=ivec2(gl_FragCoord.xy);int id=q.x+q.y*1024;if(id>=N){a=b=vec4(0);return;}vec4 P=texelFetch(pos,q,0),V=texelFetch(vel,q,0),A=texelFetch(aux,q,0);bool ok=P.w>.5&&all(lessThan(abs(P.xyz),vec3(50)));vec2 e=length(V.xy)>1e-5?normalize(V.xy):vec2(0),r=length(P.xy)>1e-4?normalize(P.xy):vec2(0);a=ok?vec4(e,r.x*e.y-r.y*e.x,1):vec4(0);b=ok?vec4(cos(A.x),sin(A.x),length(V.xyz),A.y):vec4(0);}`;
const VARI=HEAD+`uniform sampler2D t;uniform ivec2 k;out vec4 o;void main(){ivec2 q=ivec2(gl_FragCoord.xy)*k;float s=0.;for(int y=0;y<k.y;y++)for(int x=0;x<k.x;x++)s+=texelFetch(t,q+ivec2(x,y),0).r;o=vec4(s,s*s,0,1);}`;

export function createEngine(lab){
 const {kit}=lab,{gl}=kit,grid=createGrid(kit);let sim=null,N=0,F=null,dep=null,dim=null,tx=1,sdf=null,splat=null,acc=null,obs=null,vari=null,first=null,log=[],kick=0,blast=0,stats={};
 const S=p=>Math.max(1,Math.min(MAX_SPECIES,Math.round(p.species))),three=p=>p.dims==='3d',ext=p=>{const r=lab.size[0]/lab.size[1],k=p.area;return three(p)?[r*k,k,p.depth*k]:[r*k,k,.05]};
 function setup(p){
  const n=Math.round(p.count);if(n!==N){sim?.free();obs?.free();N=n;sim=kit.pair(TW,rows(N),'rgba32f',{count:3});obs=kit.target(TW,rows(N),'rgba32f',{count:2})}
  const e=ext(p),h=three(p)?{low:32,mid:48,high:72}[p.res]:{low:200,mid:360,high:600}[p.res],d=[Math.round(h*e[0]/e[1]),h,three(p)?Math.max(4,Math.round(h*e[2]/e[1])):1],k=d.join();
  if(!dim||dim.join()!==k){F?.free();dep?.free();vari?.free();dim=d;tx=d[2]>1?Math.ceil(Math.sqrt(d[2]*d[1]/d[0])):1;const w=d[0]*tx,hh=d[1]*Math.ceil(d[2]/tx);F=kit.pair(w,hh,'rgba32f');dep=kit.target(w,hh,'r16f');vari=kit.target(Math.floor(w/10),Math.floor(hh/10),'rgba32f')}
 }
 const fu=p=>({F:F.read.tex,fDim:dim,fTx:tx,wrap:p.boundary==='wrap',ext:ext(p)});
 function reset(p){
  setup(p);kick=blast=0;log=[];first=null;stats={};const r=rng(p.seed),e=ext(p),T=three(p),P=new Float32Array(TW*rows(N)*4),V=new Float32Array(P.length),A=new Float32Array(P.length),s=S(p);let shape=null,cum=null,tot=0;
  if(p.init==='shape'){shape=lab.shapeField('initShape',480,Math.round(480*e[1]/e[0]),{pad:.08});if(shape){cum=new Float32Array(shape.data.length);for(let i=0;i<cum.length;i++){tot+=shape.data[i]>.35?1:0;cum[i]=tot}}}
  const fold=Math.round(p.initFold);
  for(let i=0;i<N;i++){let x=[(r()*2-1)*e[0],(r()*2-1)*e[1],T?(r()*2-1)*e[2]:0],a=r()*6.2832;const g=r()*6.2832,q=Math.sqrt(r()),m=Math.min(e[0],e[1]);
   if(p.init==='disc')x=[Math.cos(g)*q*m*p.initSize,Math.sin(g)*q*m*p.initSize,x[2]*.6];
   if(p.init==='ring')x=[Math.cos(g)*m*(p.initSize+(r()-.5)*.08),Math.sin(g)*m*(p.initSize+(r()-.5)*.08),x[2]*.3];
   if(p.init==='split')x=[(i%s+.5+(r()-.5)*.8)/s*2*e[0]-e[0],x[1]*.8,x[2]];
   if(p.init==='shape'&&tot){const t=r()*tot;let lo=0,hi=cum.length-1;while(lo<hi){const c=lo+hi>>1;cum[c]<t?lo=c+1:hi=c}x=[((lo%shape.w+r())/shape.w*2-1)*e[0],((Math.floor(lo/shape.w)+r())/shape.h*2-1)*e[1],x[2]*.2]}
   if(p.init==='sym'){ // 最初の1区画を写して、ぴったりn回対称に置く。同じ種どうしが対応する
    const b=Math.floor(i/(fold*s)),c=Math.floor(i/s)%fold,k=rng(p.seed*7919+b*s+i%s),rr=Math.sqrt(k())*m*p.initSize,aa=k()*6.2832/fold,z=c*6.2832/fold;x=[Math.cos(aa+z)*rr,Math.sin(aa+z)*rr,T?(k()*2-1)*e[2]*.5:0];a=k()*6.2832+z}
   if(p.init==='sym'&&p.perturb)x=x.map((v,j)=>j<2||T?v+(r()-.5)*p.perturb*.004:v);
   P.set([...x,1],i*4);V.set([0,0,0,((a+Math.PI)%6.28318)-Math.PI],i*4);A.set([p.init==='sym'?0:r()*6.2832-3.1416,0,(r()-.5)*2*p.omega,T?r()*2-1:0],i*4)}
  [P,V,A].forEach((d,i)=>{gl.bindTexture(gl.TEXTURE_2D,sim.read.texs[i]);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TW,rows(N),gl.RGBA,gl.FLOAT,d)});
  const f=new Float32Array(F.w*F.h*4);let mean=0;for(let i=0;i<f.length;i+=4){f[i+1]=1;f[i+3]=p.phiMean+(r()-.5)*.2;mean+=f[i+3]}
  // 反応拡散は、種になる点をいくつか置いて始める
  if(p.rdOn)for(let k=0;k<24;k++){const cx=r()*F.w|0,cy=r()*F.h|0;for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++){const X=(cx+x+F.w)%F.w,Y=(cy+y+F.h)%F.h,i=(Y*F.w+X)*4;f[i+1]=.5;f[i+2]=.5}}
  gl.bindTexture(gl.TEXTURE_2D,F.read.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,F.w,F.h,gl.RGBA,gl.FLOAT,f);
  if(sdf)gl.deleteTexture(sdf);sdf=p.wallUse?maskSdf(lab):null;acc?.free();acc=null;
 }
 function step(p,frame){
  const e=ext(p),T=three(p),s=S(p),wrap=p.boundary==='wrap',sub=Math.max(1,Math.round(p.sub)),dt=Math.min(.05,p.speed/30/sub),R=p.radius,pairs=[p.rep,p.life,p.ali,p.coh,p.sync,p.syncJ].some(v=>v!==0);
  const area=T?8*e[0]*e[1]*e[2]:4*e[0]*e[1],nref=Math.max(3,N*(T?4.19*R**3:Math.PI*R*R)/area),usesField=p.chemo||p.slime||p.rdOn||p.phiOn||p.back!=='none';
  if(p.pulseSec&&frame%Math.round(p.pulseSec*30)===0){if(p.pulseKind==='kick')kick=p.pulseAmt;else blast=p.pulseAmt}
  for(let q=0;q<sub;q++){
   if(usesField){kit.draw(kit.program(ONE,DEPV),{pos:sim.read.texs[0],...fu(p),amt:1},dep,{mode:'points',count:N,clear:[0,0,0,0],blend:'add'});
    const it=p.rdOn||p.phiOn?8:Math.max(1,Math.ceil(p.chemDiff*4)),cells=dim[0]*dim[1]*dim[2],decay=p.chemDecay;
    for(let i=0;i<it;i++){kit.draw(kit.program(FIELD),{...fu(p),dep:dep.tex,first:i===0,dC:Math.min(.9,p.chemDiff*4/it),decay,dt:dt/it,out_:decay*dt*cells/N*p.chemOut,feed:p.feed,kill:p.kill,rdOn:p.rdOn?1:0,rdSeed:p.rdSeed,chOn:p.phiOn?1:0,kappa:p.kappa},F.write);F.swap()}}
   let g={gK:0,gDim:[1,1,1],gAt:[1,1],gLo:e.map(v=>-v),gCell:[1,1,1],gWrap:0};
   if(pairs)g=grid.build(sim.read.texs[0],N,{lo:e.map(v=>-v),hi:e,radius:R,K:{fast:10,normal:20,fine:40}[p.quality],wrap,salt:frame*8+q});
   const w=lab.pointer,poke=w.down?[(w.x*2-1)*e[0],(w.y*2-1)*e[1],(w.button===2||w.shift?-1:1)*2.5,.18]:[0,0,0,1];
   kit.draw(kit.program(STEP),{...lab.common(),...g,...fu(p),pos:sim.read.texs[0],vel:sim.read.texs[1],aux:sim.read.texs[2],sdf,hasSdf:!!sdf,N,S:s,frame:(frame*8+q)%16777000,pairs,three:T,R,dt,fric:p.fric,v0:p.v0,noise:p.noise,chir:p.chir,rep:p.rep*3,repR:Math.min(R,p.repR*R),beta:Math.min(.9,p.repR*.8),life:p.life*4,ali:p.ali,coh:p.coh,chemo:p.chemo,slime:p.slime,sA:p.senseA*Math.PI/180,sD:p.senseD,turn:p.turn,sync:p.sync,syncJ:p.syncJ*2,rdPull:p.rdOn?p.rdPull:0,chPull:p.phiOn?p.phiPull:0,nref,ratio:lab.size[0]/lab.size[1],vmax:p.vmax,kick:q?0:kick,blast:q?0:blast,M:Float32Array.from({length:25},(_,i)=>p[`m${Math.floor(i/5)+1}${i%5+1}`]||0),poke},sim.write);sim.swap();kick=blast=0;
  }
  if(p.view==='trail'){const w=lab.size[0],h=lab.size[1];if(!acc||acc.w!==w){acc?.free();acc=kit.pair(w,h,'rgba16f',{linear:true})}kit.draw(kit.program(FADE),{t:acc.read.tex,k:Math.pow(.02,1/(30*p.trailSec))},acc.write);particles(acc.write,p,{shape:0,blend:'add',alpha:p.trailA*.35,size:p.size});acc.swap()}
 }
 const palLoop=p=>['dir','phase'].includes(p.colorBy);
 function particles(to,p,{shape,blend,alpha=p.alpha,size=p.size,fs=PF,extra={},depth=false,clear=null}){
  const c=lab.matrices();kit.draw(kit.program(fs,PV),{...lab.common(),pos:sim.read.texs[0],vel:sim.read.texs[1],aux:sim.read.texs[2],vp:c.vp,eye:c.eye,right:c.right,up:c.up,back:c.back,size:size*.004,vmax:p.vmax,grow:p.grow,S:S(p),colorBy:{species:0,dir:1,density:2,phase:3,speed:4}[p.colorBy],shape,loopCol:palLoop(p),alpha,fog:three(p)?p.fog:0,camD:lab.state.cam.dist,...extra},to,{count:6,instances:N,blend,depth,clear});
 }
 function observe(p,frame){
  kit.draw(kit.program(OBS),{pos:sim.read.texs[0],vel:sim.read.texs[1],aux:sim.read.texs[2],N},obs);const a=kit.mean(obs.texs[0],TW,rows(N)),b=kit.mean(obs.texs[1],TW,rows(N)),alive=a[3]*TW*rows(N),k=1/Math.max(a[3],1e-9);
  // 密度のむら：10×10マスごとの粒の数のばらつき（0で一様、大きいほど集まっている）
  kit.draw(kit.program(ONE,DEPV),{pos:sim.read.texs[0],...fu(p),amt:1},dep,{mode:'points',count:N,clear:[0,0,0,0],blend:'add'});const kk=[Math.min(10,dim[0]),Math.min(10,dim[1])];kit.draw(kit.program(VARI),{t:dep.tex,k:kk},vari);const v=kit.mean(vari.tex,vari.w,vari.h),f=kit.mean(F.read.tex,F.w,F.h);
  first??={alive,phi:f[3]};const mu=v[0]||1e-9;
  stats={t:frame/30,polar:Math.hypot(a[0],a[1])*k,mill:Math.abs(a[2])*k,phase:Math.hypot(b[0],b[1])*k,cluster:Math.max(0,(v[1]/(mu*mu)-1-1/mu)),speed:b[2]*k,near:b[3]*k,alive:Math.round(alive),phi:f[3],phiDrift:f[3]-first.phi,chem:f[0]};
  const last=log.at(-1);if(!last||last.t<stats.t){log.push(stats);if(log.length>4000)log.shift()}
 }
 return {
  reset,step,resize(){acc?.free();acc=null;splat?.free();splat=null},
  changed(k){if(k==='wallUse'||k==='building'){if(sdf)gl.deleteTexture(sdf);sdf=lab.live.wallUse?maskSdf(lab):null}},
  kick(){kick=lab.live.pulseAmt},blast(){blast=lab.live.pulseAmt},get log(){return log},get stats(){return stats},
  scene:p=>p.view==='ball'?{depth:true,samples:4}:{},
  render(to,p,frame){
   const base=lab.common();kit.draw(kit.program(HEAD+'out vec4 o;void main(){o=vec4(0);}'),{},to,{clear:[0,0,0,0]});
   if(p.back!=='none'&&!three(p))kit.draw(kit.program(BACK),{...base,...fu(p),what:{chem:1,rd:2,phi:3}[p.back],k:p.backMix},to,{blend:'over'});
   if(p.view==='glow')particles(to,p,{shape:0,blend:'add'});
   if(p.view==='comet')particles(to,p,{shape:1,blend:'add'});
   if(p.view==='ball')particles(to,p,{shape:2,blend:'none',depth:true,size:p.size*.8});
   if(p.view==='trail'){if(acc)kit.draw(kit.program(COPY),{t:acc.read.tex,k:1},to,{blend:'over'});}
   if(p.view==='liquid'||p.view==='heat'){const w=to.w>>1,h=to.h>>1;if(!splat||splat.w!==w){splat?.free();splat=kit.target(w,h,'rgba16f',{linear:true})}particles(splat,p,{shape:0,blend:'add',fs:SPLAT,size:p.size*p.blobR,extra:{amt:p.view==='heat'?.12:.5},clear:[0,0,0,0]});kit.draw(kit.program(LIQUID),{...base,t:splat.tex,px:[1.5/w,1.5/h],level:p.level,gloss:p.gloss,heat:p.view==='heat'?1:0},to,{blend:'over'})}
   if(frame%10===0||!log.length)observe(p,frame);lab.showStats?.(stats,log);
  }
 };
}
