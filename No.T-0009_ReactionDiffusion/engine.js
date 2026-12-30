// 反応拡散の計算と描画。濃度u・vを32ビット浮動小数のテクスチャに置き、GPUで少しずつ進める。
import {HEAD,LIB,FORMULA_GLSL,parseFormula,rng} from '../No.0000_Home/studio/lab/lab.js?v=20261231-10';
import {MODELS,VARS} from './models.js?v=20261231-10';

const STEP=(f,g)=>HEAD+FORMULA_GLSL+`
out vec4 o;uniform sampler2D s,wall;uniform ivec2 n;uniform float du,dv,rate,dt,a0,b0,uT,aniso,ang,varyAmt,noise,windX,windY;uniform int periodic,vary,useWall;uniform sampler2D varyT;uniform vec3 brush;uniform vec2 brushUV;uniform float ratio;uniform int frame;
ivec2 c;vec2 m;
bool solid(ivec2 p){return useWall>0&&(texelFetch(wall,p,0).r>.5)==(useWall==1);}
vec2 at(ivec2 d){ivec2 p=c+d;if(periodic>0)p=(p+n)%n;else p=clamp(p,ivec2(0),n-1);if(solid(p))return m;return texelFetch(s,p,0).rg;}
float h(uvec3 q){q=q*uvec3(1597334677U,3812015801U,2798796415U);uint x=q.x^q.y^q.z;x^=x>>16;x*=0x7feb352dU;x^=x>>15;return float(x)/4294967295.;}
void main(){c=ivec2(gl_FragCoord.xy);m=texelFetch(s,c,0).rg;
 vec2 e=at(ivec2(1,0)),w=at(ivec2(-1,0)),t=at(ivec2(0,1)),d=at(ivec2(0,-1)),ne=at(ivec2(1,1)),nw=at(ivec2(-1,1)),se=at(ivec2(1,-1)),sw=at(ivec2(-1,-1));
 // 9点の差分。anisoを上げると、角度angの向きにだけ広がりやすくなる
 float cx=cos(2.*ang)*aniso,cy=sin(2.*ang)*aniso;
 vec2 L=(e+w)*(.2+.2*cx)+(t+d)*(.2-.2*cx)+(ne+sw)*(.05+.1*cy)+(nw+se)*(.05-.1*cy)-m;
 vec2 adv=(e-w)*.5*windX+(t-d)*.5*windY;
 float u=m.r,v=m.g,a=a0,b=b0;vec2 q=(vec2(c)+.5)/vec2(n);float x=(q.x*2.-1.)*ratio,y=q.y*2.-1.;
 if(vary>0){float k=vary==1?q.x*2.-1.:vary==2?length(vec2(x,y))*1.4-1.:vary==3?q.y*2.-1.:texture(varyT,q).r*2.-1.;a*=1.+k*varyAmt*.35;b*=1.+k*varyAmt*.05;}
 float f=f_ok(${f}),g=f_ok(${g});
 vec2 r=m+dt*(vec2(du,dv)*L+rate*vec2(f,g)-adv);
 if(noise>0.)r+=(h(uvec3(c,frame))-.5)*noise;
 if(brush.z>0.){float k=length((q-brushUV)*vec2(ratio,1));r=mix(r,brush.xy,smoothstep(brush.z,brush.z*.7,k)*.6);}
 if(solid(c))r=m;
 o=vec4(clamp(r,-20.,20.),0,1);}`;
// 表示用に、濃度を0〜1へそろえて、傾きと変化の速さも持たせる
const PREP=HEAD+`out vec4 o;uniform sampler2D s,p;uniform ivec2 n;uniform float lo,hi,level,contrast;uniform int showU,periodic;uniform sampler2D wall;uniform int useWall;
float f(ivec2 c){if(periodic>0)c=(c+n)%n;else c=clamp(c,ivec2(0),n-1);vec2 v=texelFetch(s,c,0).rg;return clamp(((showU>0?v.r:v.g)-lo)/(hi-lo)*contrast+level,-.2,1.4);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec2 v=texelFetch(s,c,0).rg-texelFetch(p,c,0).rg;float h=f(c),k=useWall>0&&(texelFetch(wall,c,0).r>.5)==(useWall==1)?0.:1.;
 o=vec4(h*k,(f(c+ivec2(1,0))-f(c-ivec2(1,0)))*.5,(f(c+ivec2(0,1))-f(c-ivec2(0,1)))*.5,(showU>0?v.r:v.g)/(hi-lo)*k);}`;
const SAMPLE=`uniform sampler2D f;uniform vec2 fn;
// 双3次補間。計算の格子より大きく描いてもなめらかに見せる
vec4 smp(vec2 p){p=p*fn-.5;vec2 i=floor(p),t=p-i,t2=t*t,t3=t2*t;vec2 a=(1.-3.*t+3.*t2-t3)/6.,b=(4.-6.*t2+3.*t3)/6.,c=(1.+3.*t+3.*t2-3.*t3)/6.,d=t3/6.;vec2 g=a+b,h=c+d,q=i-.5+b/g,r=i+1.5+d/h;
 return (texture(f,q/fn)*g.x+texture(f,vec2(r.x,q.y)/fn)*h.x)*g.y+(texture(f,vec2(q.x,r.y)/fn)*g.x+texture(f,r/fn)*h.x)*h.y;}`;
const LIGHT=`uniform float front,lightAng,gloss;uniform int clearLow;
vec3 env(vec3 r){float y=r.y*.5+.5;vec3 c=mix(vec3(.03),vec3(.75),smoothstep(.35,.95,y));c+=vec3(1.6)*smoothstep(.93,.985,dot(r,normalize(vec3(cos(lightAng),sin(lightAng),.9))));c+=.5*smoothstep(.02,.0,abs(y-.62))*vec3(1);return c;}`;
const VIEW=HEAD+LIB+SAMPLE+LIGHT+`in vec2 uv;out vec4 o;uniform int style;uniform float lineW,relief,bands;uniform float simH;
void main(){vec4 s=smp(uv);float h=s.r;vec2 g=s.gb*simH*.02;vec3 col;float a=clearLow>0?smoothstep(.08,.4,h):1.;
 vec3 N=normalize(vec3(-g*relief*1.6,1)),L=normalize(vec3(cos(lightAng),sin(lightAng),.75));
 vec3 base=pal(h);
 if(style==0){col=base;}
 else if(style==1){float d=max(dot(N,L),0.);vec3 H=normalize(L+vec3(0,0,1));float ao=mix(.45,1.,smoothstep(0.,.6,h));col=base*(.22+.95*d)*ao+pow(max(dot(N,H),0.),60.)*gloss*(.35+base);}
 else if(style==2){float w=length(s.gb)*simH/540.*2.+1e-4,k=0.;for(int i=0;i<3;i++){float q=.2+float(i)*.28;k+=exp(-pow((h-q)/(w*lineW*.55),2.))*(1.-float(i)*.25)*smoothstep(.004,.03,w);}
  col=pal(.45+.55*fract(h*1.2+length(uv-.5)*.35-uTime*.03))*k*1.5+uPal[0]*.6;a=clearLow>0?clamp(k,0.,1.):1.;}
 else {vec3 R=reflect(vec3(0,0,-1),N);vec3 e=env(vec3(R.x,R.y,R.z));col=mix(base*.35,pal(.35+.65*clamp(h,0.,1.)),.55)*(.25+e*1.5)+e*e*gloss*.35;col*=mix(.25,1.,smoothstep(.02,.35,h));}
 col+=pal(1.)*clamp(abs(s.a)*60.,0.,2.5)*front;
 o=vec4(col*a,a);}`.replace('uniform float simH;','uniform float simH,uTime;');
const MESHV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D f;uniform mat4 vp;uniform ivec2 g;uniform float height,ratio;out vec2 q;out vec3 wp;
void main(){int c=gl_VertexID/6,k=gl_VertexID%6;ivec2 d=ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);vec2 u=vec2(ivec2(c%g.x,c/g.x)+d)/vec2(g);q=u;float h=textureLod(f,u,0.).r;h=smoothstep(-.05,1.1,h);
 wp=vec3((u.x-.5)*ratio*2.,h*height,(.5-u.y)*2.);gl_Position=vp*vec4(wp,1);}`;
const MESHF=HEAD+LIB+SAMPLE+LIGHT+`in vec2 q;in vec3 wp;out vec4 o;uniform vec3 eye;uniform float height,ratio,simH;
void main(){vec4 s=smp(q);float h=s.r;if(clearLow>0&&h<.12)discard;vec2 g=s.gb*simH*.5*height;vec3 N=normalize(vec3(-g.x,1,g.y)),V=normalize(eye-wp),L=normalize(vec3(cos(lightAng),.9,-sin(lightAng)));
 vec3 b=pal(h),H=normalize(L+V);float d=max(dot(N,L),0.),ao=mix(.3,1.,smoothstep(0.,.7,h)),fr=pow(1.-max(dot(N,V),0.),4.);
 vec3 c=b*(.18+d)*ao+pow(max(dot(N,H),0.),70.)*gloss*(.4+b)+fr*b*.6+pal(1.)*clamp(abs(s.a)*60.,0.,2.5)*front;
 float edge=clearLow>0?1.:smoothstep(0.,.03,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));o=vec4(c*edge,edge);}`;

export function createEngine(lab){
 const {kit}=lab,{gl}=kit;let sim=null,view=null,W=0,H=0,wall=null,varyT=null,program=null,progKey='',brushOn=0,erase=false;
 function grid(p){
  const [w,h]=lab.size,nh=+p.res,nw=Math.round(nh*w/h/2)*2;if(sim&&nw===W&&nh===H)return false;
  sim?.free();view?.free();W=nw;H=nh;sim=kit.pair(W,H,'rg32f');view=kit.target(W,H,'rgba16f',{linear:true,repeat:p.boundary==='wrap'});return true;
 }
 function setWall(){if(wall)gl.deleteTexture(wall);wall=null;const m=lab.maskField(W,H);if(m)wall=kit.texture(W,H,'r8',{data:Uint8Array.from(m,v=>v*255)});
  if(varyT)gl.deleteTexture(varyT);varyT=null;const s=lab.shapeField('varyShape',480,Math.round(480*H/W),{pad:0,fit:'cover'});if(s)varyT=kit.texture(s.w,s.h,'r8',{linear:true,data:Uint8Array.from(s.data,v=>v*255)})}
 function equations(p){return p.model==='custom'?[p.fText,p.gText]:[MODELS[p.model].f,MODELS[p.model].g]}
 function compile(p){const e=equations(p),k=e.join('|');if(k!==progKey){const [f,g]=e.map(x=>parseFormula(x,VARS).glsl({t:'uT'}));program=kit.program(STEP(f,g));progKey=k}return program}
 const useWall=p=>wall?({avoid:1,only:2}[p.wallUse]||0):0;
 function init(p){
  const r=rng(p.seed),m=MODELS[p.model],n=W*H,d=new Float32Array(n*2),ratio=W/H;
  let rest=m.rest,seed=m.seed;
  if(rest==='bru'){rest=[p.a,p.b/Math.max(p.a,.01)];seed=[p.a+1.5,rest[1]-.5]}else if(rest==='sch'){const s=p.a+p.b;rest=[s,p.b/(s*s||1)];seed=[s+.8,rest[1]*.6]}
  else if(p.model==='custom'){rest=[p.u0,p.v0];seed=[p.u1,p.v1]}else if(!rest)rest=[-.6,-.3];
  for(let i=0;i<n;i++){d[i*2]=rest[0];d[i*2+1]=rest[1]}
  const put=(x,y,k=1)=>{x|=0;y|=0;if(x<0||y<0||x>=W||y>=H)return;const i=(y*W+x)*2;d[i]+=(seed[0]-d[i])*k;d[i+1]+=(seed[1]-d[i+1])*k},spot=(x,y,q)=>{for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i++)if(i*i+j*j<=q*q)put(x+i,y+j)};
  const R=Math.max(3,Math.round(H*.02*p.seedSize)),count=Math.round(p.seedCount);
  if(p.init==='center')spot(W/2,H/2,R);
  if(p.init==='spots')for(let i=0;i<count;i++)spot(r()*W,r()*H,Math.max(2,Math.round(R*(.5+r()*.8))));
  if(p.init==='grid'){const ny=Math.max(1,Math.round(Math.sqrt(count/ratio))),nx=Math.max(1,Math.round(ny*ratio));for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)spot((i+.5)*W/nx,(j+.5)*H/ny,R)}
  if(p.init==='ring')for(let k=1;k<=Math.max(1,Math.min(6,count/8));k++)for(let a=0;a<720;a++)spot(W/2+Math.cos(a*Math.PI/360)*H*.13*k,H/2+Math.sin(a*Math.PI/360)*H*.13*k,2);
  if(p.init==='line')for(let x=0;x<W;x++)spot(x,H/2+Math.sin(x*.05)*2,2);
  if(p.init==='bottom')for(let x=0;x<W;x+=1)for(let y=0;y<R;y++)put(x,y,r()<.6?1:0);
  if(p.init==='noise'){for(let i=0;i<n;i++){const k=(r()-.5)*.35;d[i*2]+=(seed[0]-rest[0])*k*(p.model==='gs'?0:1);d[i*2+1]+=(seed[1]-rest[1])*k*(p.model==='gs'?0:1)}if(p.model==='gs')for(let i=0;i<H*.7;i++)spot(r()*W,r()*H,3)}
  if(p.init==='broken'){ // 途中で切れた波。切れ端が巻いてらせんになる
   for(let k=0;k<Math.max(1,count/12);k++){const cx=r()*W,cy=r()*H,a=r()*6.283,ca=Math.cos(a),sa=Math.sin(a),len=H*(.15+.35*r());for(let s=0;s<len;s++)for(let q=-10;q<10;q++){const x=((cx+ca*s-sa*q)%W+W)%W|0,y=((cy+sa*s+ca*q)%H+H)%H|0,i=(y*W+x)*2;if(q>-2)d[i]=1;else d[i+1]=.6}}}
  const s=p.init==='shape'?lab.shapeField('seedShape',W,H,{pad:.1}):null;if(p.init==='shape'){if(s)for(let i=0;i<n;i++){const k=s.data[i]>.5&&r()<.9?1:0;if(k)put(i%W,i/W|0)}else spot(W/2,H/2,R)}
  if(p.init==='edge'){const m=lab.maskField(W,H);if(m)for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(m[i]<.5&&(m[i+1]>.5||m[i-1]>.5||m[i+W]>.5||m[i-W]>.5)&&r()<.35)spot(x,y,2)}else spot(W/2,H/2,R)}
  gl.bindTexture(gl.TEXTURE_2D,sim.read.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,H,gl.RG,gl.FLOAT,d);
 }
 function range(p){return p.model==='custom'?[p.lo,Math.max(p.hi,p.lo+.01)]:[MODELS[p.model].lo,MODELS[p.model].hi]}
 return {
  reset(p){grid(p);setWall();compile(p);init(p)},
  resize(){sim?.free();view?.free();sim=null},
  changed(k){if(k==='building'||k==='varyShape')setWall()},
  pointer(type,q){brushOn=type==='up'?0:1;erase=q.button===2||q.shift},
  step(p,frame){
   const m=MODELS[p.model],prog=compile(p),n=Math.max(1,Math.round(p.iters*p.speed)),seed=erase?(p.model==='gs'?[1,0]:[-.6,0]):m.seed,angle=p.ang*Math.PI/180;
   // 拡散が速すぎると計算が発散するので、時間の刻みを抑える
   const dt=Math.min(m.dt,1.0/Math.max(1,Math.max(p.du,p.dv)*(1+p.aniso*.6)));
   for(let i=0;i<n;i++){
    kit.draw(prog,{s:sim.read.tex,wall,varyT,n:[W,H],du:p.du,dv:p.dv,rate:p.rate,dt,a0:p.a,b0:p.b,uT:frame/30,aniso:p.aniso,ang:angle,vary:p.vary==='image'&&!varyT?0:{none:0,left:1,center:2,up:3,image:4}[p.vary],varyAmt:p.varyAmt,noise:p.noise*.02,windX:p.wind*.3*Math.cos(angle),windY:p.wind*.3*Math.sin(angle),periodic:p.boundary==='wrap',useWall:useWall(p),brush:[seed[0],seed[1],brushOn?p.brush:0],brushUV:[lab.pointer.x,lab.pointer.y],ratio:W/H,frame:(frame*64+i)%1000000},sim.write);sim.swap();
   }
  },
  scene:p=>p.style==='solid'?{depth:true,samples:4}:{},
  render(to,p){
   const [lo,hi]=range(p);kit.draw(kit.program(PREP),{s:sim.read.tex,p:sim.write.tex,n:[W,H],lo,hi,level:p.level,contrast:p.contrast,showU:p.model==='custom'?p.showWhat==='u':MODELS[p.model].show==='u',periodic:p.boundary==='wrap',wall,useWall:useWall(p)},view);
   const u={...lab.common(),f:view.tex,fn:[W,H],simH:H,front:p.front,lightAng:(p.light+(p.lightSpin*lab.time*12))*Math.PI/180,gloss:p.gloss,clearLow:p.clearLow,relief:p.relief,lineW:p.lineW,height:p.height,ratio:W/H};
   if(p.style==='solid'){const c=lab.matrices(),g=[Math.min(W,640),Math.round(Math.min(W,640)*H/W)];kit.draw(kit.program(MESHF,MESHV),{...u,vp:c.vp,eye:c.eye,g},to,{count:g[0]*g[1]*6,clear:[0,0,0,0],depth:true})}
   else kit.draw(kit.program(VIEW),{...u,style:{flat:0,relief:1,neon:2,metal:3}[p.style]},to,{clear:[0,0,0,0]});
  }
 };
}
