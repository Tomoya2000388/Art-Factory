// 粒の物理。位置ベースの計算（PBD）で、粒どうしの衝突・摩擦・くっつきをGPUで解く
import {rng,lin,distanceField} from './gl.js?v=20261231-14';
import {solid} from './models.js?v=20261231-14';
const W=256,FLOOR=-1;
const COMMON=`uniform float a,time,dt;uniform vec3 lo;uniform ivec3 dim;uniform int gw;
ivec3 cellOf(vec3 p){return ivec3(floor((p-lo)/(2.*a)));}
ivec2 addr(ivec3 c){int i=c.x+dim.x*(c.y+dim.y*c.z);return ivec2(i%gw,i/gw);}
bool inGrid(ivec3 c){return all(greaterThanEqual(c,ivec3(0)))&&all(lessThan(c,dim));}`;
const NOISE=`vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 r=vec3(0);for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,k>>2),w=mix(1.-f,f,o);r+=(h3(i+o)-.5)*w.x*w.y*w.z;}return r*2.;}
vec3 curl(vec3 p){float e=.25;vec3 x=vec3(e,0,0),y=vec3(0,e,0),z=vec3(0,0,e);vec3 a=vnoise(p+x)-vnoise(p-x),b=vnoise(p+y)-vnoise(p-y),c=vnoise(p+z)-vnoise(p-z);return vec3(b.z-c.y,c.x-a.z,a.y-b.x)/(2.*e);}`;
// 予測：重力・風・元の形へ戻る力。wは 0=まだ出ていない 1=固定 2=自由 3=集まる途中
const PRED=`layout(location=0) out vec4 o;layout(location=1) out vec4 z;uniform sampler2D X,V,home,goal;uniform float gravity,windK,turb,drag,backAt,backDur,pour;uniform vec3 wind;${COMMON}${NOISE}
void main(){z=vec4(0);ivec2 c=ivec2(gl_FragCoord.xy);vec4 x=texelFetch(X,c,0),v=texelFetch(V,c,0),h=texelFetch(home,c,0),g=texelFetch(goal,c,0);
 if(h.w<0.){o=vec4(0,-50,0,0);return;}
 if(time<h.w){o=vec4(h.xyz,pour>0.?0.:1.);return;}
 vec3 p=x.xyz;if(x.w<1.5&&x.w!=3.){p=h.xyz;v.xyz=pour>0.?vec3(0,-pour,0):vec3(0);}
 float tb=backAt+g.w;
 if(backAt>=0.&&time>=tb){float q=(time-tb)/backDur;if(q>=1.){o=vec4(g.xyz,1);return;}
  float k=mix(.8,14.,q*q);vec3 want=(g.xyz-p)*k+curl(p*1.3+vec3(0,time*.4,0))*1.6*(1.-q)*min(1.,q*5.);v.xyz=mix(v.xyz,want,1.-exp(-9.*dt));vec3 n=p+v.xyz*dt;n=mix(n,g.xyz,smoothstep(.85,1.,q));o=vec4(n,3);return;}
 vec3 f=vec3(0,-gravity,0)+(wind+curl(p*1.1+vec3(-time*.7,time*.2,0))*turb)*windK/(1.+v.w*.6);
 v.xyz=(v.xyz+f*dt)*exp(-drag*dt);float m=length(v.xyz),lim=a*.9/dt;if(m>lim)v.xyz*=lim/m;
 o=vec4(p+v.xyz*dt,2);}`;
const GRIDVS=`uniform sampler2D P;uniform float total;${COMMON}flat out float id;
void main(){vec4 p=texelFetch(P,ivec2(gl_VertexID%${W},gl_VertexID/${W}),0);ivec3 c=cellOf(p.xyz);gl_PointSize=1.;id=float(gl_VertexID+1);
 if(p.w<.5||p.w>2.5||!inGrid(c)){gl_Position=vec4(5);return;}ivec2 t=addr(c);vec2 s=vec2(gw,(dim.x*dim.y*dim.z+gw-1)/gw);gl_Position=vec4((vec2(t)+.5)/s*2.-1.,(id/(total+2.))*2.-1.,1);}`;
const GRIDFS=`flat in float id;out vec4 o;void main(){o=vec4(id);}`;
const COLLIDE=`uniform int scene;uniform sampler2D sdf;uniform vec2 ext;uniform float slab,floorOn,neck;
void hit(inout vec3 p,vec3 x,vec3 n,float d,float mu){if(d>=a)return;float pen=a-d;p+=n*pen;vec3 m=p-x;m-=n*dot(m,n);float l=length(m);if(l>1e-7)p-=m*min(1.,mu*pen/l);}
float glass(vec3 p){float y=abs(p.y),r=mix(neck,.86,smoothstep(.02,.62,y));r*=smoothstep(1.16,.95,y)*.25+.75;return min((r-length(p.xz))*.75,1.02-y);}
void collide(inout vec3 p,vec3 x,float mu){
 if(scene==1){float d=glass(p);if(d<a){vec2 e=vec2(.004,0);vec3 n=normalize(vec3(glass(p+e.xyy)-glass(p-e.xyy),glass(p+e.yxy)-glass(p-e.yxy),glass(p+e.yyx)-glass(p-e.yyx)));hit(p,x,n,d,mu);}return;}
 if(scene==2){hit(p,x,vec3(0,0,1),p.z,mu*.15);hit(p,x,vec3(0,0,-1),slab-p.z,mu*.15);vec2 q=p.xy/ext*.5+.5;float d=texture(sdf,q).r;if(d<a){vec2 e=vec2(.006,0);vec2 n=vec2(texture(sdf,q+e.xy/ext*.5).r-texture(sdf,q-e.xy/ext*.5).r,texture(sdf,q+e.yx/ext*.5).r-texture(sdf,q-e.yx/ext*.5).r);if(dot(n,n)>1e-10)hit(p,x,vec3(normalize(n),0),d,mu);}}
 if(floorOn>0.)hit(p,x,vec3(0,1,0),p.y-(${FLOOR}.),mu);}`;
const SOLVE=`layout(location=0) out vec4 o;layout(location=1) out vec4 nrm;uniform sampler2D P,X,grid;uniform float mu,coh,omega;${COMMON}${COLLIDE}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);int me=c.x+c.y*${W}+1;vec4 p=texelFetch(P,c,0),x=texelFetch(X,c,0);o=p;nrm=vec4(0);if(p.w<.5||p.w>2.5)return;
 ivec3 q=cellOf(p.xyz);vec3 s=vec3(0),dir=vec3(0),mv=p.xyz-x.xyz;float n=0.,near=0.;
 for(int k=0;k<27;k++){ivec3 e=q+ivec3(k%3-1,(k/3)%3-1,k/9-1);if(!inGrid(e))continue;vec4 ids=texelFetch(grid,addr(e),0);
  for(int j=0;j<4;j++){int id=int(ids[j]+.5);if(id==0)break;if(id==me)continue;ivec2 t=ivec2((id-1)%${W},(id-1)/${W});vec4 r=texelFetch(P,t,0);vec3 d=p.xyz-r.xyz;float l=length(d);
   if(l<2.6*a){dir+=d/max(l,1e-6);near++;}
   if(l<2.*a){vec3 u=l>1e-6?d/l:vec3(0,1,0);float pen=2.*a-l,w=r.w<1.5?1.:.5;s+=u*pen*w;vec3 m=mv-(r.xyz-texelFetch(X,t,0).xyz);m-=u*dot(m,u);float g=length(m);if(g>1e-8)s-=m*w*min(1.,mu*pen/g);n++;}
   else if(coh>0.&&l<2.35*a){s-=d/l*(l-2.*a)*.5*coh;n+=coh;}}}
 if(p.w<1.5){nrm=vec4(dir,near);return;}
 if(n>0.)p.xyz+=s/max(n,1.)*(n>3.5?omega:1.);collide(p.xyz,x.xyz,mu);o=p;nrm=vec4(dir,near);}`;
const VEL=`layout(location=0) out vec4 o;layout(location=1) out vec4 v;layout(location=2) out vec4 n;uniform sampler2D P,X,N,NO,V;uniform float dt,rest,gain;
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec4 p=texelFetch(P,c,0),x=texelFetch(X,c,0),q=texelFetch(N,c,0);o=p;vec3 u=(p.xyz-x.xyz)/dt;if(p.w<1.5||x.w<.5)u=vec3(0);float sp=length(u),lim=length(texelFetch(V,c,0).xyz)+gain;if(p.w<2.5&&q.w>0.&&sp>lim)u*=lim/sp;if(q.w>3.&&sp<rest)u*=.6;v=vec4(u,q.w);n=mix(texelFetch(NO,c,0),q,.25);}`;
const DRAWVS=`uniform sampler2D X,V,N,home,shadow;uniform mat4 vp,lvp;uniform vec3 eye,light,L0,L1,amb;uniform float a,px,ortho,glint,rough,heat,time,jitter,shadowOn,colorVar,bandLo,bandHi,seed;uniform int fine,mode,colorBy;uniform sampler2D ramp,tint;uniform vec2 texSize;
out vec3 col;out float round_;flat out float keep;
float h1(float n){return fract(sin(n*12.9898+seed)*43758.5453);}
void main(){ivec2 c=ivec2(gl_VertexID%${W},gl_VertexID/${W});vec4 x=texelFetch(X,c,0),n4=texelFetch(N,c,0),v=texelFetch(V,c,0),h=texelFetch(home,c,0);
 if(x.w<.5){gl_Position=vec4(5);gl_PointSize=1.;return;}
 float id=float(gl_VertexID),s=float(gl_InstanceID);vec3 off=vec3(0);float r=a;
 if(fine>1){float u=h1(id*.731+s*17.13),w=h1(id*.377+s*5.71)*2.-1.,q=h1(id*1.31+s*9.17)*6.2832;off=vec3(sqrt(1.-w*w)*vec2(cos(q),sin(q)),w)*pow(u,.4)*a*1.3;r=a*1.45*pow(float(fine),-1./3.);}
 r*=mix(1.,.55+.9*h1(id*2.17+s),jitter);vec3 p=x.xyz+off;
 gl_Position=(mode==1?lvp:vp)*vec4(p,1);
 float w=ortho>0.||mode==1?1.:gl_Position.w;gl_PointSize=max(1.,r*px/w*2.1);keep=min(1.,r*px/w*2.1);
 if(mode==1)return;
 float cnt=clamp(n4.w/9.,0.,1.);vec3 view=ortho>0.?vec3(0,0,1):normalize(eye-p),n=normalize(n4.xyz/max(n4.w,1.)+vec3(0,.02,0)+view*.05);vec3 rnd=normalize(vec3(h1(id+s*3.1),h1(id*1.7+s*7.7),h1(id*2.3+s*1.9))-.5);
 float open=smoothstep(.05,.45,length(n4.xyz)/max(n4.w,1.));n=normalize(mix(rnd,n,.35+open*.6)+rnd*rough*.45);if(cnt<.35)n=normalize(mix(normalize(light+view),n,cnt/.35)+rnd*.5);
 vec4 q=lvp*vec4(p+n*a*2.,1);vec3 sc=q.xyz*.5+.5;float sh=1.;if(shadowOn>0.){sh=0.;for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1)-.5;sh+=step(sc.z-.004,textureLod(shadow,sc.xy+e*3./1024.,0.).r);}sh=mix(1.,sh/4.,shadowOn);}
 float t=colorBy==0?.5+(h1(id*3.3+s*.7)-.5)*.75:colorBy==1?clamp((h.y-bandLo)/(bandHi-bandLo),0.,1.):colorBy==2?clamp(length(v.xyz)*.45,0.,1.):fract((h.y-bandLo)/(bandHi-bandLo)*2.999);
 vec3 base=colorBy==4?texelFetch(tint,c,0).rgb:texture(ramp,vec2(t,.5)).rgb;base*=1.+(h1(id*7.7+s*3.)-.5)*colorVar;
 float ao=mix(1.,.3,smoothstep(.45,1.,cnt)*(1.-open*.8));
 col=base*(L0*max(dot(n,light),0.)*sh+amb*(.6+.4*n.y)*ao+L1*max(dot(n,normalize(vec3(-light.x,.15,light.z*.5+.3))),0.)*.5*ao);
 vec3 hv=normalize(light+view);col+=L0*sh*glint*pow(max(dot(rnd,hv),0.),24.)*mix(vec3(1),base*1.6,.6)*2.2;
 if(heat>0.){float e=exp(-max(time-h.w,0.)*.9)*step(h.w,time)+clamp(length(v.xyz)*.35,0.,1.);col+=base*heat*e*3.;}
}`;
const DRAWFS=`in vec3 col;flat in float keep;out vec4 o;uniform int mode;uniform float soft;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;if(mode==1){o=vec4(gl_FragCoord.z);return;}if(mode==2){o=vec4(vec3(1.-gl_FragCoord.z),1);return;}o=vec4(col*(1.-.45*r)*1.15,1);}`;
const FLOORFS=`in vec2 uv;out vec4 o;uniform sampler2D shadow;uniform mat4 lvp;uniform vec3 eye,right,up,fwd,fc,light;uniform vec2 lens;uniform float a,k;
void main(){vec2 q=uv*2.-1.;vec3 d=normalize(fwd+right*q.x*lens.x+up*q.y*lens.y);float t=(${FLOOR}.-eye.y)/d.y;if(t<0.){o=vec4(0);return;}vec3 p=eye+d*t;vec4 s=lvp*vec4(p,1);vec3 c=s.xyz*.5+.5;float sh=0.;for(int i=0;i<16;i++){vec2 e=(vec2(i&3,i>>2)-1.5)*2.2/1024.;sh+=step(c.z-.003,textureLod(shadow,c.xy+e,0.).r);}sh/=16.;
 float f=exp(-dot(p.xz,p.xz)*.09);float m=k*f;o=vec4(fc*light.y*sh*m,m);}`;
const smoothstep=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
export function createEngine(G,api){
 const {gl}=G,P={pred:G.program(PRED),grid:G.program(GRIDFS,GRIDVS),solve:G.program(SOLVE),vel:G.program(VEL),draw:G.program(DRAWFS,DRAWVS),floor:G.program(FLOORFS)};
 let n=0,a=.02,rows=1,X=null,Pp=null,home=null,goal=null,tint=null,grid=null,sdf=null,info=null,shadow=null,ms=null,depthRT=null,ramp=null,rampKey='',lo=[0,0,0],dim=[1,1,1],gw=2048;
 const F={fmt:'rgba32f',filter:'nearest'};
 function inside(s,which){
  const src=which==='goal'?s.goalShape:s.shape;
  if(src==='text'||src==='text2'){const S=which==='goal'&&src==='text2'?api.shapeOf(api.textCanvas(s.text2)):api.shape,k=S.w/4.6,z=s.depth/2;return {f:(x,y,Z)=>{if(Math.abs(Z)>z)return false;const i=Math.round(x*k+S.w/2),j=Math.round((-y+(.12))*k+S.h/2);return i>=0&&j>=0&&i<S.w&&j<S.h&&S.alpha[j*S.w+i]>.5},b:[-2.3,-1,-z,2.3,1.3,z]}}
  if(src==='wall'){const A=api.size[0]/api.size[1],b=api.building,z=Math.max(.05,s.depth*.35);return {f:(x,y,Z)=>{if(Z<0||Z>z)return false;if(!b)return Math.abs(x)<A*.94&&Math.abs(y)<.9;const i=Math.floor((x/A*.5+.5)*b.w),j=Math.floor((.5-y*.5)*b.h);return i>=0&&j>=0&&i<b.w&&j<b.h&&b.wall[j*b.w+i]>.5},b:[-A,-1,0,A,1,z]}}
  if(src==='model'&&api.model)return {f:solid(api.model),b:[-2,-1,-1.2,2,1,1.2]};
  if(src==='cube')return {f:(x,y,z)=>Math.abs(x)<.75&&y<.5&&Math.abs(z)<.75,b:[-.75,-1,-.75,.75,.5,.75]};
  if(src==='torus')return {f:(x,y,z)=>{const q=Math.hypot(x,y-.05)-.75;return q*q+z*z<.27*.27},b:[-1.05,-1,-.3,1.05,1.1,.3]};
  if(src==='human'){const S=(p,q,r)=>[p,q,r],L=[S([0,.78,0],[0,.86,.02],.17),S([0,.55,0],[0,.62,0],.08),S([-.2,.42,0],[.2,.42,0],.12),S([0,.36,0],[0,-.05,0],.2),S([-.24,.44,0],[-.62,.74,.02],.075),S([-.62,.74,.02],[-.78,1.08,.05],.06),S([.24,.44,0],[.6,.2,.06],.075),S([.6,.2,.06],[.86,.42,.12],.06),S([-.11,-.08,0],[-.2,-.52,.04],.105),S([-.2,-.52,.04],[-.24,-.94,0],.08),S([.11,-.08,0],[.24,-.5,.06],.105),S([.24,-.5,.06],[.2,-.94,-.04],.08),S([-.24,-.95,0],[-.26,-.95,.14],.06),S([.2,-.95,-.04],[.22,-.95,.1],.06)];
   return {f:(x,y,z)=>L.some(([p,q,r])=>{const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],v=[x-p[0],y-p[1],z-p[2]],t=Math.max(0,Math.min(1,(v[0]*d[0]+v[1]*d[1]+v[2]*d[2])/(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])));return Math.hypot(v[0]-d[0]*t,v[1]-d[1]*t,v[2]-d[2]*t)<r}),b:[-1,-1,-.25,1,1.2,.3]}}
  if(src==='castle'){const tower=(cx,cz,r,h)=>(x,y,z)=>{const q=Math.hypot(x-cx,z-cz);if(y<h)return q<r&&!(y>h-.1&&q<r*.72)&&!(y>h-.1&&Math.sin(Math.atan2(z-cz,x-cx)*8)>.2);return false},cone=(cx,cz,r,h,t)=>(x,y,z)=>y>=h&&Math.hypot(x-cx,z-cz)<r*(1-(y-h)/t);
   const p=[tower(-.85,.55,.24,.15),tower(.85,.55,.24,.15),tower(-.85,-.55,.24,.15),tower(.85,-.55,.24,.15),tower(0,0,.42,.5),cone(0,0,.34,.42,.62),(x,y,z)=>y<-.25&&((Math.abs(Math.abs(z)-.55)<.09&&Math.abs(x)<.85)||(Math.abs(Math.abs(x)-.85)<.09&&Math.abs(z)<.55))&&!(z>0&&Math.abs(x)<.17&&y<-.55-.0*x),(x,y,z)=>y<-.85&&Math.hypot(x/1.35,z/1.05)<1-(y+1)*.6];return {f:(x,y,z)=>p.some(q=>q(x,y,z)),b:[-1.4,-1,-1.1,1.4,1.1,1.1]}}
  return {f:(x,y,z)=>x*x+(y-.05)**2+z*z<.81,b:[-.9,-.9,-.9,.9,.95,.9]};
 }
 // 六方最密の並びで形の中を埋める。粒の数がnに近くなる半径を探す
 function fill(shape,want,r){
  const [x0,y0,z0,x1,y1,z1]=shape.b,gen=q=>{const o=[],d=q*2,dy=d*.81650,dz=d*.86603;let j=0;for(let y=y0+q;y<=y1;y+=dy,j++){let k=0;for(let z=z0+q;z<=z1-q*.5||k===0;z+=dz,k++)for(let x=x0+q+(k&1?q:0)+(j&1?q:0);x<=x1;x+=d){const Z=z+(j&1?dz/3:0);if(shape.f(x,y,Z))o.push(x,y,Z)}}return o};
  if(r)return [gen(r),r];
  let vol=0;const R=rng(3),M=60000,B=(x1-x0)*(y1-y0)*(z1-z0);for(let i=0;i<M;i++)if(shape.f(x0+R()*(x1-x0),y0+R()*(y1-y0),z0+R()*(z1-z0)))vol++;vol=Math.max(1e-4,vol/M*B);
  let q=Math.cbrt(.74*vol/want/4.18879),o=gen(q);for(let i=0;i<4&&Math.abs(o.length/3/want-1)>.05;i++){q*=Math.cbrt(o.length/3/want);o=gen(q)}while(o.length/3>want)q*=1.01,o=gen(q);return [o,q];
 }
 function reset(s){
  const r=rng(s.seed),A=api.size[0]/api.size[1],facade=s.scene==='facade'||s.scene==='collapse'&&s.shape==='wall',max=s.amount*1024;rows=max/W;
  const H=new Float32Array(max*4),T=new Float32Array(max*4),C=new Float32Array(max*4);for(let i=0;i<max;i++)H[i*4+3]=-1;
  info={facade,scene:0,pour:0,back:-1,floor:1,slab:.2,lo:-1,hi:1};let count=0;
  const jit=k=>(r()-.5)*k;
  if(s.scene==='collapse'){
   const [pts,q]=fill(inside(s,'home'),max);a=q;count=pts.length/3;let y0=9,y1=-9,x0=9,x1=-9;for(let i=0;i<count;i++){y0=Math.min(y0,pts[i*3+1]);y1=Math.max(y1,pts[i*3+1]);x0=Math.min(x0,pts[i*3]);x1=Math.max(x1,pts[i*3])}info.lo=y0;info.hi=y1;
   const img=s.shape==='text'&&s.colorBy===4?api.images.logo:null;let px=null,cw=0,ch=0;if(img){const c=document.createElement('canvas');cw=c.width=512;ch=c.height=288;const g=c.getContext('2d'),k=Math.min(cw*.86/img.width,ch*.86/img.height);g.drawImage(img,(cw-img.width*k)/2,(ch-img.height*k)/2,img.width*k,img.height*k);px=g.getImageData(0,0,cw,ch).data}
   for(let i=0;i<count;i++){const x=pts[i*3],y=pts[i*3+1],z=pts[i*3+2],u=(x-x0)/(x1-x0||1),v=(y-y0)/(y1-y0||1);let o={all:0,top:1-v,bottom:v,left:u,right:1-u,center:Math.min(1,Math.hypot(u-.5,v-.5)*1.5),random:r()}[s.order];if(s.order!=='random'&&s.order!=='all')o=Math.max(0,o+jit(.12));H.set([x+jit(a*.02),y+jit(a*.02),z+jit(a*.02),s.start+o*s.spread],i*4);
    if(px){const X=Math.round(x*cw/4.6+cw/2),Y=Math.round((-y+.12)*cw/4.6+ch/2),k=(Math.min(ch-1,Math.max(0,Y))*cw+Math.min(cw-1,Math.max(0,X)))*4;C.set([px[k]/255,px[k+1]/255,px[k+2]/255].map(c=>c**2.2),i*4)}else C.set([.8,.8,.8,1],i*4)}
   if(s.rebuild){
    let g=pts;if(s.goalShape!=='same'&&!facade){const sh=inside(s,'goal');[g]=fill(sh,count,null)}
    const m=g.length/3,key=(arr,i)=>arr[i*3]+arr[i*3+1]*.15,ia=[...Array(count).keys()].sort((p,q)=>key(pts,p)-key(pts,q)),ib=[...Array(m).keys()].sort((p,q)=>key(g,p)-key(g,q)),same=g===pts;
    for(let k=0;k<count;k++){const i=same?k:ia[k],j=same?k:ib[Math.min(m-1,Math.floor(k*m/count))],v=(g[j*3+1]-y0)/(y1-y0||1),u=(g[j*3]-x0)/(x1-x0||1);T.set([g[j*3],g[j*3+1],g[j*3+2],Math.max(0,Math.min(1,(s.backOrder==='bottom'?v:s.backOrder==='left'?u:r())))*s.backSpread],i*4)}
    info.back=s.backAt;
   }
   if(facade){info.scene=2;info.slab=1.2;info.floor=s.floor?1:0}
  }else{
   // 注ぐ：口から粒を順番に出す
   const glass=s.scene==='hourglass',VOL=glass?.62:facade?.16*A:1.1;a=Math.cbrt(.6*VOL*(glass?1:s.pile)/max/4.18879);count=max;
   if(glass){const h={f:(x,y,z)=>y>.05&&y<.86&&Math.hypot(x,z)<(s.neck+(.86-s.neck)*smoothstep(.02,.62,y)-a*1.2),b:[-.86,.05,-.86,.86,.95,.86]};const [p,q]=fill(h,max);a=q;count=p.length/3;for(let i=0;i<count;i++)H.set([p[i*3]+jit(a*.02),p[i*3+1],p[i*3+2]+jit(a*.02),s.start+.0001],i*4);info.scene=1;info.floor=0;info.lo=0;info.hi=.9}
   else{
    const v0=1.1;info.pour=v0;info.lo=-1;info.hi=1;if(facade){info.scene=2;info.slab=Math.max(a*6,.07+s.depth*.15);info.floor=s.floor?1:0}
    let em=s.points.map(p=>[(p[0]/api.size[0]*2-1)*A*(facade?1:1.25),facade?1-p[1]/api.size[1]*2:1.25-p[1]/api.size[1]*2,0]);
    const ap=facade?Math.max(a*4,s.mouth*.5):Math.max(a*3,s.mouth),sp=2.15*a,slots=[];const nx=Math.max(1,Math.floor(ap*2/sp)),nz=facade?Math.max(1,Math.floor((info.slab-2*a)/sp)):nx;
    for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const x=(i-(nx-1)/2)*sp,z=facade?a*1.05+k*sp:(k-(nz-1)/2)*sp;if(facade||Math.hypot(x,z)<=ap)slots.push([x,z])}
    const per=slots.length*em.length,layerT=sp/v0,need=count/per*layerT,gap=Math.max(1,(s.pourSec)/need);let i=0;
    for(let l=0;i<count;l++)for(const e of em)for(const q of slots){if(i>=count)break;if(r()>.92)continue;H.set([e[0]+q[0]+jit(a*.1),e[1],e[2]+q[1]+jit(a*.1),s.start+(l*gap+r()*Math.max(0,gap-1.05))*layerT],i*4);C.set([.8,.8,.8,1],i*4);i++}
   }
  }
  n=count;
  // 計算の範囲と升目
  const wide=facade?A*1.15:3.6;lo=facade?[-wide,-1.1,-.02]:[-wide,-1.05,-2];const hi=facade?[wide,1.35,info.scene===2?Math.min(1.25,info.slab+.05):1.2]:[wide,1.9,2];
  if(facade&&s.scene==='collapse')hi[2]=1.2;
  const calc=()=>dim=[0,1,2].map(i=>Math.max(1,Math.ceil((hi[i]-lo[i])/(2*a))));calc();const cap=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?4096*1800:2048*2048;
  while(dim[0]*dim[1]*dim[2]>cap){const k=lo.map((v,i)=>i===1?0:(hi[i]+v)/2);for(const i of [0,2]){lo[i]=k[i]+(lo[i]-k[i])*.94;hi[i]=k[i]+(hi[i]-k[i])*.94}calc()}
  gw=Math.min(4096,Math.max(64,Math.ceil(Math.sqrt(dim[0]*dim[1]*dim[2]*1.6))));const gh=Math.ceil(dim[0]*dim[1]*dim[2]/gw);
  if(!grid||grid.w!==gw||grid.h!==gh){grid?.free();grid=G.target(gw,gh,{fmt:'rgba32f',filter:'nearest'});const rb=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,grid.fb);gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH24_STENCIL8,gw,gh);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,rb);const f=grid.free;grid.free=()=>{f();gl.deleteRenderbuffer(rb)}}
  for(const t of [home,goal,tint])t&&gl.deleteTexture(t.tex);home=G.texture(W,rows,{...F,data:H});goal=G.texture(W,rows,{...F,data:T});tint=G.texture(W,rows,{...F,data:C});
  X?.free();Pp?.free();X=G.pair(W,rows,{...F,count:3});Pp=G.pair(W,rows,{...F,count:2});
  const init=init_();G.pass(init,X.read,{home,pour:info.pour});
  if(info.scene===2){
   const w=640,h=Math.round(640/A),m=new Float32Array(w*h),b=api.building;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;if(b&&s.scene==='facade'){const k=Math.floor((y+.5)/h*b.h)*b.w+Math.floor((x+.5)/w*b.w);v=s.solid==='window'?(1-b.wall[k])*(b.out[k]?0:1):b.wall[k]}m[y*w+x]=v}
   const d=s.scene==='facade'?distanceField(m,w,h):m.fill(1e3),up=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)up[(h-1-y)*w+x]=Math.min(9,d[y*w+x]*2/h);if(sdf)gl.deleteTexture(sdf.tex);sdf=G.texture(w,h,{fmt:G.linear32?'r32f':'r16f',data:up});
  }
 }
 function init_(){return init_.p??=G.program(`layout(location=0) out vec4 o;layout(location=1) out vec4 v;layout(location=2) out vec4 n;uniform sampler2D home;uniform float pour;void main(){vec4 h=texelFetch(home,ivec2(gl_FragCoord.xy),0);o=vec4(h.xyz,h.w<0.||pour>0.?0.:1.);v=vec4(0);n=vec4(0,0,0,6);}`)}
 function build(u){
  G.bind(grid);gl.clearColor(0,0,0,0);gl.clearDepth(0);gl.clearStencil(0);gl.depthMask(true);gl.stencilMask(255);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.GREATER);gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);gl.bindVertexArray(G.empty);
  G.use(P.grid,{...u,P:Pp.read.texs[0],total:W*rows});
  // 粒は番号順に描かれるので、1回ごとに「次に大きい番号」がひとつだけ残る。4回で1升に4粒まで入る
  for(let k=0;k<4;k++){gl.clear(gl.STENCIL_BUFFER_BIT);gl.colorMask(k===0,k===1,k===2,k===3);gl.drawArrays(gl.POINTS,0,n)}
  gl.colorMask(true,true,true,true);gl.disable(gl.STENCIL_TEST);gl.disable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.clearDepth(1);
 }
 function step(s,frame){
  const sub=s.sub,dt=1/30/sub*s.slow,blank=sdf||home;
  for(let i=0;i<sub;i++){
   const time=(frame+(i+1)/sub)/30*s.slow,u={a,time,dt,lo,dim,gw},ang=s.windDir*Math.PI/180,gust=1+.5*Math.sin(time*1.3)+.3*Math.sin(time*3.1);
   G.pass(P.pred,Pp.write,{...u,X:X.read.texs[0],V:X.read.texs[1],home,goal,gravity:s.gravity,windK:1,turb:s.turb*3,wind:[Math.cos(ang)*s.wind*gust*2.5,Math.sin(ang)*s.wind*gust*2.5,s.wind*.3*Math.sin(time*2)],drag:.15+s.wind*.6,backAt:info.back,backDur:s.backDur,pour:info.pour});Pp.swap();
   build(u);
   for(let k=0;k<2;k++){G.pass(P.solve,Pp.write,{...u,P:Pp.read.texs[0],X:X.read.texs[0],grid,mu:s.friction,coh:s.cohesion,omega:1.35,scene:info.scene,sdf:blank,ext:[api.size[0]/api.size[1],1],slab:info.slab,floorOn:info.floor,neck:s.neck});Pp.swap()}
   G.pass(P.vel,X.write,{P:Pp.read.texs[0],X:X.read.texs[0],N:Pp.read.texs[1],NO:X.read.texs[2],V:X.read.texs[1],dt,rest:a*2.2,gain:(Math.abs(s.gravity)+1)*dt*2.5});X.swap();
  }
 }
 function render(s,{frame,target,w,h,output}){
  const key=s.colors.join();if(key!==rampKey){rampKey=key;const c=s.colors.map(lin),d=new Float32Array(256*4);for(let i=0;i<256;i++){const p=i/255*(c.length-1),k=Math.min(c.length-1,Math.floor(p)),f=p-k,q=c[Math.min(c.length-1,k+1)];for(let j=0;j<3;j++)d[i*4+j]=c[k][j]+(q[j]-c[k][j])*f;d[i*4+3]=1}if(ramp)gl.deleteTexture(ramp.tex);ramp=G.texture(256,1,{fmt:'rgba32f',data:d})}
  const cam=api.view(frame),A=w/h,la=s.lightDir*Math.PI/180,lh=s.lightHeight*Math.PI/180,L=[Math.sin(la)*Math.cos(lh),Math.sin(lh),Math.cos(la)*Math.cos(lh)];
  // 光から見た平行投影
  const R=info.facade?A*1.15:2.6,z=L,xa=[Math.cos(la),0,-Math.sin(la)],ya=[z[1]*xa[2]-0,z[2]*xa[0]-z[0]*xa[2],0-z[1]*xa[0]].map((v,i)=>v),lvp=[xa[0]/R,ya[0]/R,-z[0]/8,0,xa[1]/R,ya[1]/R,-z[1]/8,0,xa[2]/R,ya[2]/R,-z[2]/8,0,0,0,0,1];
  const vp=info.facade?[1/A,0,0,0,0,1,0,0,0,0,-.4,0,0,0,0,1]:cam.vp;
  shadow??=G.target(1024,1024,{fmt:'r32f',filter:'nearest',depth:true});
  const time=frame/30*s.slow,k=Math.min(1,1),light=lin(s.light),v={X:X.read.texs[0],V:X.read.texs[1],N:X.read.texs[2],home,tint,ramp,shadow,vp,lvp,eye:cam.eye,light:L,L0:light.map(c=>c*s.sun*1.5),L1:lin(s.rim).map(c=>c*s.rimAmt*2),amb:[.2*s.ambient,.23*s.ambient,.29*s.ambient],a,ortho:info.facade?1:0,glint:s.glint,rough:s.rough,heat:s.heat,time,jitter:s.jitter,shadowOn:s.shadow,colorVar:s.colorVar,bandLo:info.lo,bandHi:info.hi,seed:s.seed%97,colorBy:s.colorBy,fine:s.fine};
  gl.enable(gl.DEPTH_TEST);G.clear(shadow,[1,1,1,1]);gl.bindVertexArray(G.empty);G.use(P.draw,{...v,shadow:home,mode:1,px:512/R*1.3,fine:1});gl.drawArrays(gl.POINTS,0,n);
  const HQ=target;if(!depthRT||depthRT.w!==HQ.w||depthRT.h!==HQ.h){ms?.free();ms=G.msaa(HQ.w,HQ.h);depthRT=HQ}
  G.clear(ms);
  gl.enable(gl.DEPTH_TEST);G.use(P.draw,{...v,mode:output==='depth'?2:0,px:info.facade?h/2:cam.k*h/2});gl.bindVertexArray(G.empty);gl.drawArraysInstanced(gl.POINTS,0,n,s.fine);
  if(!info.facade&&s.ground>0&&output!=='depth'){gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE_MINUS_DST_ALPHA,gl.ONE);gl.useProgram(P.floor.p);G.use(P.floor,{shadow,lvp,eye:cam.eye,right:cam.right,up:cam.up,fwd:cam.fwd,fc:lin(s.floorC).map(c=>c*s.sun*2),light:L,lens:[cam.aspect/cam.k,1/cam.k],a,k:s.ground});gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND)}
  gl.disable(gl.DEPTH_TEST);ms.resolve(target);
 }
 return {reset,step,render,stats(){const d=new Float32Array(W*rows*4);gl.bindFramebuffer(gl.FRAMEBUFFER,X.read.fb);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.readPixels(0,0,W,rows,gl.RGBA,gl.FLOAT,d);return {n,a,dim,gw,d}}};
}
