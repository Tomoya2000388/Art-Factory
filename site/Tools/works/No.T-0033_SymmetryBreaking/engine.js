// 対称性の破れ。どのモデルも「対称な状態が不安定になり、ごく小さなゆらぎが育って非対称になる」方程式を解いている。
//  blade：要素ごとのピッチフォーク分岐の正規形 dx/dt = μx - x^3 + h（隣どうしの結合つき）
//  ring ：円の変形モードの振幅方程式 dz/dt = (μ - c(m-m0)^2 - |z|^2 - gΣ|z'|^2) z
//  field：ランダウ型の場 ∂φ/∂t = μφ - φ^3 + h + D∇²φ
//  wave ：有限の波長が不安定になる場（Swift-Hohenberg型）∂u/∂t = (μ - L(k))u + g u² - u³
import {HEAD,LIB,rng} from '../../../Shared/studio/lab/lab.js?v=20261231-14';
const smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

const BLADEV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D xs;uniform mat4 vp;uniform int nu,nr,shape,stagger,layer;uniform float len,wid,twist,lean,rise,r0,r1,uTime,bend;out vec3 wp;out vec2 q;out float vx,vr;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){int i=gl_InstanceID%nu,j=gl_InstanceID/nu,c=gl_VertexID/6,k=gl_VertexID%6;vec2 g=vec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);float s=(float(c/2)+g.x)/12.,t=float(c%2)+g.y-1.;q=vec2(s,t);
 float x=texelFetch(xs,ivec2(i,j),0).r,f=nr>1?float(j)/float(nr-1):0.;vx=x;vr=f;
 float R=mix(r0,r1,pow(f,.85)),pitch=TAU*R/float(nu),L=len*(r1-r0)/float(max(nr,2))*mix(1.1,1.9,f),w=shape==0?sin(PI*pow(s,.75)):shape==1?1.:shape==2?1.-s:sin(PI*s);
 float W=pitch*.5*wid;vec3 p=vec3(s*L,t*w*W,bend*L*s*s*.6);p.z-=t*t*w*W*.25;
 float a=x*twist*(.35+.65*s);p.yz=rot(a)*p.yz;p.xy=rot(x*lean*(.3+.7*s))*p.xy;
 p.x+=R;float th=(float(i)+(stagger>0&&j%2==1?.5:0.))/float(nu)*TAU+PI*.5;p.xy=rot(th)*p.xy;p.z+=rise*(1.-f)*.8-rise*.3;wp=p;gl_Position=vp*vec4(p,1);}`.replace('void main',`
#define PI 3.14159265
#define TAU 6.2831853
void main`);
const BLADEF=HEAD+LIB+`in vec3 wp;in vec2 q;in float vx,vr;out vec4 o;uniform vec3 eye;uniform float edge,gloss,hue;
void main(){vec3 n=normalize(cross(dFdx(wp),dFdy(wp))),v=normalize(eye-wp);if(dot(n,v)<0.)n=-n;vec3 L=normalize(vec3(-.4,.7,.8));float d=max(dot(n,L),0.),s=pow(max(dot(n,normalize(L+v)),0.),50.),fr=pow(1.-max(dot(n,v),0.),3.);
 float m=tanh(vx*1.6);vec3 base=pal(clamp(.5+.5*m*hue+(vr-.5)*(1.-hue)*.9,0.,1.));vec3 c=base*(.16+.8*d)+s*gloss*(.4+base)+fr*base*.7;
 c+=base*edge*(smoothstep(.72,1.,abs(q.y))+smoothstep(.0,.06,.06-q.x))*(.5+abs(m));c*=mix(.45,1.,smoothstep(0.,.35,q.x));o=vec4(c,1);}`;
const RINGV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D zs;uniform mat4 vp;uniform int nr,nm,seg,m0;uniform float r0,r1,amp,rise,width,uTime,spin;uniform vec2 px;out float vf,vs,vb;
vec3 at(float th,int j){float f=float(j)/float(max(nr-1,1)),R=mix(r0,r1,f),d=0.;for(int k=0;k<nm;k++){vec2 z=texelFetch(zs,ivec2(k,j),0).rg;float m=float(m0+k);d+=z.x*cos(m*th)+z.y*sin(m*th);}vb=d;
 float r=R*(1.+amp*d*.5/(.35+R));return vec3(cos(th+spin*f)*r,sin(th+spin*f)*r,rise*(d*.35*min(1.,R*2.2)+(1.-f)*.6));}
void main(){int j=gl_InstanceID,i=gl_VertexID/2;float s=float(gl_VertexID%2)*2.-1.,e=6.2831853/float(seg);vec4 a=vp*vec4(at(float(i-1)*e,j),1),b=vp*vec4(at(float(i+1)*e,j),1),p=vp*vec4(at(float(i)*e,j),1);
 vec2 d=normalize((b.xy/b.w-a.xy/a.w)/px+1e-6);vf=float(j)/float(max(nr-1,1));vs=s;p.xy+=vec2(-d.y,d.x)*s*width*px*p.w;gl_Position=p;}`;
const RINGF=HEAD+LIB+`in float vf,vs,vb;out vec4 o;uniform float hue,uTime,flow;void main(){float e=1.-vs*vs;float k=mix(vf,.5+.5*tanh(vb*2.5),hue);vec3 c=pal(.15+.85*k)*(1.+flow*2.*pow(.5+.5*sin(vf*18.-uTime*2.),8.));float a=e*.9;o=vec4(c*a,a);}`;
// 場のモデル：n回対称の型。中心のまわりを360/n度回しても、左右に裏返しても変わらない
const TEMPLATE=`float tmpl(vec2 p){float s=0.;if(kind==0){for(int i=0;i<fold;i++){float a=(float(i)+.0)*3.14159265/float(fold)*(fold%2==0?2.:2.);vec2 d=vec2(sin(a),cos(a));s+=cos(dot(p,d)*kw+(fold%2==1?.6:0.));}s/=float(fold)*.45;}
 else if(kind==1)s=cos(length(p)*kw)*1.1;else{float r=length(p),a=atan(p.x,p.y);s=cos(r*kw)*.6+cos(a*float(fold))*cos(r*kw*.5+1.)*.8;}return s;}`;
const FIELD=HEAD+LIB+`uniform int fold,kind;uniform float kw;${TEMPLATE}
out vec4 o;uniform sampler2D s,ga;uniform ivec2 n;uniform float mu,h,D,dt,noise,drive,quad,ratio,g1;uniform int model,uFrame;uniform vec4 brush;
void main(){ivec2 c=ivec2(gl_FragCoord.xy);float u=texelFetch(s,c,0).r;vec2 q=(vec2(c)+.5)/vec2(n),p=(q*2.-1.)*vec2(ratio,1);float T=tmpl(p),f;
 if(model==2){vec4 S=vec4(texelFetch(s,min(c+ivec2(1,0),n-1),0).r,texelFetch(s,max(c-ivec2(1,0),ivec2(0)),0).r,texelFetch(s,min(c+ivec2(0,1),n-1),0).r,texelFetch(s,max(c-ivec2(0,1),ivec2(0)),0).r);float L=dot(S,vec4(1))-4.*u;f=(mu+drive*T*1.6-.0)*u-u*u*u+h;u+=dt*f+D*L*dt*min(1.,.22/max(D*dt,1e-6));}
 else{vec2 g=texelFetch(ga,c,0).rg;f=(mu-5.)*u+5.*g1*(g.r-g.g)+quad*u*u-u*u*u+h*.3+drive*.12*T;u+=dt*f;}
 u+=(hi(c.x+c.y*n.x,uFrame)-.5)*noise;if(brush.z>0.)u+=brush.w*exp(-pow(length((q-brush.xy)*vec2(ratio,1))/brush.z,2.)*3.);
 o=vec4(clamp(u,-4.,4.),0,0,1);}`;
const BLUR=HEAD+`out vec4 o;uniform sampler2D s;uniform ivec2 n,d;uniform float s1,s2;uniform int first;void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec2 a=vec2(0),w=vec2(0);int R=int(ceil(s2*4.2));for(int i=-R;i<=R;i++){ivec2 q=c+d*i;q=abs(q);q=n-1-abs(n-1-q);vec4 v=texelFetch(s,q,0);vec2 k=exp(-float(i*i)/(2.*vec2(s1*s1,s2*s2)));a+=k*(first>0?v.rr:v.rg);w+=k;}o=vec4(a/w,0,1);}`;
const MEASURE=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D s;uniform float ratio;uniform int fold;float f(vec2 p){return texture(s,p/vec2(ratio,1)*.5+.5).r;}
void main(){vec2 p=(uv*2.-1.)*.92;float u=f(p),a=6.2831853/float(fold),r=f(mat2(cos(a),sin(a),-sin(a),cos(a))*p),m=f(vec2(-p.x,p.y));float in_=step(length(p),.92);o=vec4((u-m)*(u-m),(u-r)*(u-r),u*u,u)*in_/.785;}`;
const PREP=HEAD+`out vec4 o;uniform sampler2D s;uniform ivec2 n;void main(){ivec2 c=ivec2(gl_FragCoord.xy);float u=texelFetch(s,c,0).r;o=vec4(u,(texelFetch(s,min(c+ivec2(1,0),n-1),0).r-texelFetch(s,max(c-ivec2(1,0),ivec2(0)),0).r)*.5,(texelFetch(s,min(c+ivec2(0,1),n-1),0).r-texelFetch(s,max(c-ivec2(0,1),ivec2(0)),0).r)*.5,1);}`;
const VIEW=HEAD+LIB+`uniform int fold,kind;uniform float kw;${TEMPLATE}in vec2 uv;out vec4 o;uniform sampler2D f;uniform vec2 fn;uniform float ratio,simH,relief,gloss,edge,disc,aa;uniform int style,model,clearLow;
vec4 smp(vec2 p){p=p*fn-.5;vec2 i=floor(p),t=p-i,t2=t*t,t3=t2*t;vec2 a=(1.-3.*t+3.*t2-t3)/6.,b=(4.-6.*t2+3.*t3)/6.,c=(1.+3.*t+3.*t2-3.*t3)/6.,d=t3/6.;vec2 g=a+b,h=c+d,q=i-.5+b/g,r=i+1.5+d/h;
 return (texture(f,q/fn)*g.x+texture(f,vec2(r.x,q.y)/fn)*h.x)*g.y+(texture(f,vec2(q.x,r.y)/fn)*g.x+texture(f,r/fn)*h.x)*h.y;}
void main(){vec2 p=(uv*2.-1.)*vec2(ratio,1);vec4 s=smp(uv);float u=s.r,h=.5+.5*tanh(u*1.7);vec2 g=s.gb*simH*.014*relief;vec3 c,N=normalize(vec3(-g,1)),L=normalize(vec3(-.5,.6,.7));float a=clearLow>0?smoothstep(.12,.5,abs(u)):1.;
 if(style==0)c=pal(h);
 else if(style==1){float d=max(dot(N,L),0.);c=pal(h)*(.2+.95*d)+pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),50.)*gloss*(.4+pal(h));}
 else if(style==2){float w=length(s.gb)*2.2+1e-3,k=0.;for(int i=-1;i<=1;i++)k+=exp(-pow((u-float(i)*.45)/(w*1.1),2.))*(i==0?1.:.55)*smoothstep(.002,.02,w);c=pal(h)*k*1.8+pal(.0)*.0;a=clearLow>0?clamp(k,0.,1.):1.;}
 else{vec3 R=reflect(vec3(0,0,-1),N);float y=R.y*.5+.5;vec3 e=vec3(mix(.04,.9,smoothstep(.3,.95,y)))+1.6*smoothstep(.9,.98,dot(R,L));c=mix(pal(h)*.4,pal(.3+.7*h),.6)*(.2+e*1.4)+e*e*gloss*.3;}
 float wall=exp(-u*u*14.)*smoothstep(.004,.03,length(s.gb));c+=pal(1.)*wall*edge;
 // 対称な「型」をうっすら見せる。場がまだ何も選んでいないときの姿
 float T=tmpl(p);if(model==2)c*=.35+.65*smoothstep(-.5,.7,T+abs(u)*.8);
 float D=disc>0.?smoothstep(disc,disc-.012,length(p)):1.;o=vec4(c*a*D,a*D);}`;
const OVER=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D t;void main(){vec4 c=texture(t,uv);o=vec4(c.rgb*c.a,c.a);}`;

export function createEngine(lab){
 const {kit}=lab,{gl}=kit;let r=null,x=null,nu=0,nr=0,tex=null,z=null,nm=8,sim=null,view=null,blurA=null,blurB=null,W=0,H=0,gain=1,trace=[],stats={mu:0,order:0,mirror:0,turn:0},measure=null,plotTex=null,kick=0;
 const plot=document.createElement('canvas');plot.width=720;plot.height=300;
 const gauss=()=>{let a=0;for(let i=0;i<6;i++)a+=r();return (a-3)*1.41};
 // 分岐パラメータμの時間変化
 function muAt(p,frame){const t=lab.run('speed',frame);if(p.course==='hold')return p.muMax;if(p.course==='ramp')return p.muMin+(p.muMax-p.muMin)*smooth(0,p.courseSec*.6,t);const s=(t%p.courseSec)/p.courseSec;return p.muMin+(p.muMax-p.muMin)*smooth(.08,.3,s)*(1-smooth(.72,.9,s))}
 function uploadX(){gl.bindTexture(gl.TEXTURE_2D,tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,nu,nr,gl.RED,gl.FLOAT,x)}
 function gridSetup(p){const nh=+p.res,nw=Math.round(nh*lab.size[0]/lab.size[1]);if(!sim||W!==nw||H!==nh){for(const t of [sim,view,blurA,blurB])t?.free();W=nw;H=nh;sim=kit.pair(W,H,'r32f');view=kit.target(W,H,'rgba16f',{linear:true});blurA=kit.target(W,H,'rg32f');blurB=kit.target(W,H,'rg32f')}measure??=kit.target(256,256,'rgba32f')}
 const sigma=p=>Math.max(1.2,H/p.waves*.19);
 function reset(p){
  r=rng(p.seed);trace=[];kick=0;stats={mu:muAt(p,0),order:0,mirror:0,turn:0};
  if(p.model==='blade'){nu=Math.round(p.fold*p.perFold);nr=Math.round(p.rings);x=Float32Array.from({length:nu*nr},()=>gauss()*p.perturb*.01);if(tex)gl.deleteTexture(tex);tex=kit.texture(nu,nr,'r32f');uploadX()}
  else if(p.model==='ring'){nr=Math.round(p.lines);z=Float32Array.from({length:nm*nr*2},()=>gauss()*p.perturb*.01);if(tex)gl.deleteTexture(tex);tex=kit.texture(nm,nr,'rg32f',{data:z})}
  else{gridSetup(p);const d=new Float32Array(W*H);for(let i=0;i<d.length;i++)d[i]=(r()-.5)*p.perturb*.02;gl.bindTexture(gl.TEXTURE_2D,sim.read.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,H,gl.RED,gl.FLOAT,d);
   const s1=sigma(p),s2=s1*1.6;let best=0;for(let k=.01;k<3;k+=.005){const v=Math.exp(-k*k*s1*s1/2)-Math.exp(-k*k*s2*s2/2);best=Math.max(best,v)}gain=1/best}
 }
 function stepBlade(p,mu){
  const sub=4,dt=p.rate*p.speed/30/sub*2,D=p.couple*1.5,y=new Float32Array(x.length),s=p.noise*.03*Math.sqrt(dt);
  for(let q=0;q<sub;q++){for(let j=0;j<nr;j++)for(let i=0;i<nu;i++){const k=j*nu+i,v=x[k];let m=x[j*nu+(i+1)%nu]+x[j*nu+(i+nu-1)%nu],c=2;if(j){m+=x[k-nu];c++}if(j<nr-1){m+=x[k+nu];c++}
   // 外側ほど遅れて不安定になるようにして、破れを内から外へ伝える
   const mm=mu-p.lag*(nr>1?j/(nr-1):0)*(p.muMax-p.muMin)*.5;y[k]=Math.max(-2.5,Math.min(2.5,v+dt*(mm*v-v*v*v+p.bias*.15+D*(D>=0?m/c-v:m/c+v))+(s?gauss()*s:0)))}[x]=[y.slice()]}
  uploadX();
 }
 function stepRing(p,mu){
  const sub=4,dt=p.rate*p.speed/30/sub*2,m0=2,y=new Float32Array(z.length),g=p.compete,s=p.noise*.02*Math.sqrt(dt);
  for(let q=0;q<sub;q++){for(let j=0;j<nr;j++){let tot=0;for(let k=0;k<nm;k++){const i=(j*nm+k)*2;tot+=z[i]*z[i]+z[i+1]*z[i+1]}
   const mm=mu-p.lag*(j/Math.max(1,nr-1))*(p.muMax-p.muMin)*.5;
   for(let k=0;k<nm;k++){const i=(j*nm+k)*2,a=z[i],b=z[i+1],me=a*a+b*b,gr=mm-.06*(m0+k-p.lobes)**2-me-g*(tot-me),up=j?i-nm*2:i,dn=j<nr-1?i+nm*2:i,D=p.couple*6;
    y[i]=a+dt*(gr*a+D*(z[up]+z[dn]-2*a)*.5+(k+m0===Math.round(p.lobes)?p.bias*.1:0))+(s?gauss()*s:0);y[i+1]=b+dt*(gr*b+D*(z[up+1]+z[dn+1]-2*b)*.5)+(s?gauss()*s:0)}}z=y.slice()}
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,nm,nr,gl.RG,gl.FLOAT,z);
 }
 const shapeU=p=>({fold:Math.round(p.fold),kind:{wave:0,rings:1,petal:2}[p.template],kw:Math.PI*p.waves*(p.model==='field'?.35:1),ratio:W/H});
 function stepField(p,mu,frame){
  // μが上がるにつれて好む波長が短くなり、初めの模様が「伸びすぎ」になって、波打つ向きへ不安定化する（ジグザグ不安定性）
  const up=smooth(0,Math.max(.05,p.muMax),mu),sg=sigma(p)/(1+p.shift*up),sub=p.model==='wave'?3:4,dt=Math.min(.45,p.rate*p.speed/30/sub*(p.model==='wave'?5:3)),u={...lab.common(),...shapeU(p),n:[W,H],mu,h:p.bias*.12,D:(p.couple+1.02)*30*(H/540)**2,dt,noise:p.noise*.004+(kick>0?kick*.5:0),drive:p.model==='wave'?p.drive*(1-smooth(0,Math.max(.05,p.muMax*.7),mu)):p.drive,quad:p.quad,g1:gain,model:p.model==='wave'?3:2,s1:sg,s2:sg*1.6,brush:[lab.pointer.x,lab.pointer.y,lab.pointer.down?.06:0,lab.pointer.button===2||lab.pointer.shift?-.12:.12]};kick=0;
  for(let i=0;i<sub;i++){if(p.model==='wave'){kit.draw(kit.program(BLUR),{...u,s:sim.read.tex,d:[1,0],first:1},blurA);kit.draw(kit.program(BLUR),{...u,s:blurA.tex,d:[0,1],first:0},blurB)}kit.draw(kit.program(FIELD),{...u,uFrame:frame*8+i,s:sim.read.tex,ga:blurB.tex},sim.write);sim.swap()}
 }
 function measureNow(p,mu){
  let s={mu,order:0,mirror:0,turn:0};
  if(p.model==='blade'){let a=0,m=0,t=0,sum=0;const f=Math.round(p.perFold);for(let j=0;j<nr;j++)for(let i=0;i<nu;i++){const v=x[j*nu+i],off=p.stagger&&j%2?nu-1-i:(nu-i)%nu;a+=v*v;sum+=v;m+=(v+x[j*nu+off])**2;t+=(v-x[j*nu+(i+f)%nu])**2}const n=nu*nr;s.order=sum/n;s.amp=Math.sqrt(a/n);s.mirror=Math.sqrt(m/n)/2;s.turn=Math.sqrt(t/n)/2}
  else if(p.model==='ring'){let a=0,t=0;for(let j=0;j<nr;j++)for(let k=0;k<nm;k++){const i=(j*nm+k)*2;a+=z[i]**2+z[i+1]**2;t+=z[i+1]**2}s.amp=s.order=Math.sqrt(a/nr);s.turn=s.amp;s.mirror=Math.sqrt(t/nr)}
  else{kit.draw(kit.program(MEASURE),{...shapeU(p),s:view.tex},measure);const m=kit.mean(measure.tex,256,256);s.order=m[3];s.amp=Math.sqrt(Math.max(m[2],0));s.mirror=Math.sqrt(Math.max(m[0],0))/2;s.turn=Math.sqrt(Math.max(m[1],0))/2}
  stats=s;const last=trace.at(-1);if(!last||last.f!==lab.frame)trace.push({f:lab.frame,...s});if(trace.length>600)trace.shift();
 }
 function drawPlot(p){
  const g=plot.getContext('2d'),c=lab.state.colors,X=720,Y=300;g.clearRect(0,0,X,Y);g.font='15px system-ui,sans-serif';g.lineWidth=1.5;const a=p.muMin-.1,b=Math.max(p.muMax,.2)+.1,mx=v=>24+(v-a)/(b-a)*300,my=v=>150-v/1.4*110;
  g.strokeStyle='#fff5';g.beginPath();g.moveTo(24,150);g.lineTo(324,150);g.moveTo(mx(0),30);g.lineTo(mx(0),270);g.stroke();
  // 理論値：x=0（μ>0では不安定なので点線）と x=±√μ
  g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(mx(a),150);g.lineTo(mx(0),150);for(const s of [1,-1]){g.moveTo(mx(0),150);for(let v=0;v<=b;v+=.01)g.lineTo(mx(v),my(s*Math.sqrt(v)))}g.stroke();g.setLineDash([5,6]);g.beginPath();g.moveTo(mx(0),150);g.lineTo(mx(b),150);g.stroke();g.setLineDash([]);
  g.fillStyle=c.at(-1);if(p.model==='blade')for(let i=0;i<x.length;i+=Math.max(1,x.length>>8)){g.globalAlpha=.5;g.beginPath();g.arc(mx(stats.mu),my(x[i]),3,0,7);g.fill()}else{g.beginPath();g.arc(mx(stats.mu),my(stats.amp||0),6,0,7);g.arc(mx(stats.mu),my(-(stats.amp||0)),6,0,7);g.fill()}g.globalAlpha=1;
  g.fillStyle='#fffc';g.fillText('分岐図　横：μ　縦：x',24,20);g.fillText('時間 →',640,20);
  const L=trace.length,tx=i=>360+i/Math.max(1,L-1)*336,line=(k,col,n,s)=>{g.strokeStyle=col;g.lineWidth=2;g.beginPath();trace.forEach((t,i)=>{const y=270-Math.min(1.15,Math.abs(t[k]||0)*s)*200;i?g.lineTo(tx(i),y):g.moveTo(tx(i),y)});g.stroke();g.fillStyle=col;g.fillText(n[0],n[1],292)};
  line('amp','#ffffff',['秩序変数',360],1);line('mirror','#ff7a8a',['鏡映の破れ',470],1);line('turn','#6cf6ff',['回転の破れ',590],1);
 }
 const out={};lab.panel=box=>{plot.className='lab-panel';const s=document.createElement('div');s.className='lab-stats';for(const [k,t] of [['mu','分岐パラメータ μ'],['amp','秩序変数（ゆらぎの育ち）'],['order','平均（左右どちらに寄ったか）'],['mirror','鏡映対称性の破れ'],['turn','回転対称性の破れ']]){out[k]=document.createElement('output');s.append(t,out[k])}box.append(plot,s)};
 return {
  reset,resize(){},pointer(){},kick(){if(lab.live.model==='blade')for(let i=0;i<x.length;i++)x[i]+=gauss()*.25;else if(lab.live.model==='ring')for(let i=0;i<z.length;i++)z[i]+=gauss()*.12;else kick=1},
  step(p,frame){const mu=muAt(p,frame);stats.mu=mu;if(p.model==='blade')stepBlade(p,mu);else if(p.model==='ring')stepRing(p,mu);else stepField(p,mu,frame)},
  scene:p=>['blade'].includes(p.model)?{depth:true,samples:4}:p.model==='ring'?{samples:4}:{},
  render(to,p,frame){
   const c=lab.matrices(),base=lab.common(),rot=p.spin*lab.time*.2;
   if(p.model==='blade'||p.model==='ring'){const s=Math.sin(rot),k=Math.cos(rot),m=new Float32Array([k,s,0,0,-s,k,0,0,0,0,1,0,0,0,0,1]);const vp=new Float32Array(16);for(let a=0;a<4;a++)for(let b=0;b<4;b++){let v=0;for(let i=0;i<4;i++)v+=c.vp[i*4+b]*m[a*4+i];vp[a*4+b]=v}c.vp=vp;const e=c.eye;c.eye=[e[0]*k+e[1]*s,-e[0]*s+e[1]*k,e[2]]}
   if(p.model==='blade')kit.draw(kit.program(BLADEF,BLADEV),{...base,xs:tex,vp:c.vp,eye:c.eye,nu,nr,shape:{petal:0,plate:1,needle:2,leaf:3}[p.unit],stagger:p.stagger,len:p.len,wid:p.wid,twist:p.twist,lean:p.lean,rise:p.rise,bend:p.bend,r0:p.hole,r1:.92,edge:p.edge,gloss:p.gloss,hue:p.hue},to,{count:144,instances:nu*nr,clear:[0,0,0,0],depth:true});
   else if(p.model==='ring')kit.draw(kit.program(RINGF,RINGV),{...base,zs:tex,vp:c.vp,nr,nm,m0:2,seg:360,r0:p.hole,r1:.88,amp:p.twist*.45,rise:p.rise,width:p.lineW*to.h/1080,px:[2/to.w,2/to.h],hue:p.hue,flow:p.edge,spin:p.lean},to,{mode:'strip',count:722,instances:nr,blend:'add',clear:[0,0,0,0]});
   else{kit.draw(kit.program(PREP),{s:sim.read.tex,n:[W,H]},view);kit.draw(kit.program(VIEW),{...base,...shapeU(p),f:view.tex,fn:[W,H],simH:H,relief:p.relief,gloss:p.gloss,edge:p.edge,disc:p.disc,style:{flat:0,relief:1,neon:2,metal:3}[p.style],model:p.model==='wave'?3:2,clearLow:p.clearLow},to,{clear:[0,0,0,0]})}
   if(frame%3===0||!trace.length||p.plot){if(frame%6===0||!trace.length)measureNow(p,stats.mu);drawPlot(p);for(const k in out)out[k].textContent=(stats[k]||0).toFixed(3)}
   if(p.plot){to.resolve();if(plotTex)gl.deleteTexture(plotTex);plotTex=kit.fromImage(plot);const w=Math.round(to.w*.3),h=Math.round(w*300/720);kit.draw(kit.program(OVER),{t:plotTex},to,{view:[to.w-w-to.w*.03|0,to.h*.05|0,w,h],blend:'over'})}
  }
 };
}
