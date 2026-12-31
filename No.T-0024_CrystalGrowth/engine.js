// 結晶の成長。霜＝フェーズフィールド法（小林モデル）の計算、宝石＝凸多面体の中で光を屈折・反射させる描画
import {rng,distanceField,lin} from './gl.js?v=20261231-13';
const TAU=Math.PI*2,NMAX=1400;
// ---- 霜：R=固体の割合 G=温度 B=結晶の向き A=固まった時刻 ----
const FROST=`in vec2 uv;out vec4 o;uniform sampler2D src,mask;uniform vec2 px;uniform float dt,sym,delta,latent,noise,undercool,now,jit,eps;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
const float DX=.03;
vec4 S(vec2 d){return texture(src,uv+d*px);}
vec2 aniso(vec2 g,float th){float a=atan(g.y,g.x);return vec2(1.+delta*cos(sym*(a-th)),-delta*sym*sin(sym*(a-th)))*eps;}
void main(){
 vec4 c=S(vec2(0)),r=S(vec2(1,0)),l=S(vec2(-1,0)),u=S(vec2(0,1)),d=S(vec2(0,-1)),ru=S(vec2(1,1)),lu=S(vec2(-1,1)),rd=S(vec2(1,-1)),ld=S(vec2(-1,-1));
 float th=c.b;if(th<-1.){float best=.02;vec4 n[8]=vec4[8](r,l,u,d,ru,lu,rd,ld);for(int i=0;i<8;i++)if(n[i].b>-1.&&n[i].r>best){best=n[i].r;th=n[i].b;}}
 float t0=th<-1.?0.:th;
 // 面の向きで変わる界面の強さ（6回対称など）。半格子点の流れの差で計算する
 vec2 gr=vec2(r.r-c.r,(ru.r+u.r-rd.r-d.r)*.25)/DX,gb=vec2(c.r-l.r,(lu.r+u.r-ld.r-d.r)*.25)/DX,gu=vec2((ru.r+r.r-lu.r-l.r)*.25,u.r-c.r)/DX,gd=vec2((rd.r+r.r-ld.r-l.r)*.25,c.r-d.r)/DX;
 vec2 er=aniso(gr,t0),el=aniso(gb,t0),eu=aniso(gu,t0),ed=aniso(gd,t0);
 float div=(er.x*er.x*gr.x-er.x*er.y*gr.y-(el.x*el.x*gb.x-el.x*el.y*gb.y)+eu.x*eu.x*gu.y+eu.x*eu.y*gu.x-(ed.x*ed.x*gd.y+ed.x*ed.y*gd.x))/DX;
 float m=.2865*atan(10.*(undercool-c.g)),k=texture(mask,uv).r;if(k<.5)m=-.6;
 float p=c.r,dp=(div+p*(1.-p)*(p-.5+m+noise*(hash(gl_FragCoord.xy+jit)-.5)))/3e-4*dt;p=clamp(p+dp,0.,1.);
 float lap=((r.g+l.g+u.g+d.g)*4.+ru.g+lu.g+rd.g+ld.g-20.*c.g)/(6.*DX*DX);
 float T=c.g+dt*lap+latent*(p-c.r);
 o=vec4(p,clamp(T,-.2,2.),th,c.a<0.&&p>.5?now:c.a);}`;
const SEED=`in vec2 uv;out vec4 o;uniform sampler2D src,mask;uniform vec4 seeds[64];uniform int n;uniform vec2 size;uniform float now;
void main(){o=texture(src,uv);vec2 q=uv*size;for(int i=0;i<n;i++){float d=length(q-seeds[i].xy);if(d<seeds[i].w&&o.r<.5&&texture(mask,uv).r>.5){o.r=1.;o.b=seeds[i].z;o.a=now;}}}`;
const ICE=`in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 px,aspect;uniform float cut,melt,relief,milk,sparkle,time,age,now,lightA,edge,tMax;uniform vec3 cols[6];uniform int nc,colorBy,mode;uniform vec3 light;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec4 cub(vec2 q){vec2 t=q/px-.5,i=floor(t),f=t-i;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,a=(i-.5+w1/g0)*px,b=(i+1.5+w3/g1)*px;return g0.y*(g0.x*texture(src,a)+g1.x*texture(src,vec2(b.x,a.y)))+g1.y*(g0.x*texture(src,vec2(a.x,b.y))+g1.x*texture(src,b));}
vec3 ramp(float t){t=clamp(t,0.,.9999)*float(nc-1);int i=int(t);return nc==1?cols[0]:mix(cols[i],cols[i+1],fract(t));}
float H(vec2 q){vec4 c=cub(q);return c.r*(.65+.6*c.g);}
void main(){
 vec4 c=cub(uv),n0=texture(src,uv);// まだ固まっていない画素（-1）を混ぜずに、固まった時刻だけを平均する
 float t=0.,wt=0.;ivec2 ic=ivec2(uv/px);vec2 fc=uv/px;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=ic+ivec2(i,j);float a=texelFetch(src,clamp(q,ivec2(0),textureSize(src,0)-1),0).a;vec2 e=fc-vec2(q)-.5;float w=exp(-dot(e,e)*1.5);if(a>=0.){t+=a*w;wt+=w;}}t=wt>0.?t/wt:1e6;
 float vis=smoothstep(.3,.62,c.r);
 if(cut<1e5){float k=t+(melt>0.?(vn(uv*aspect*26.)+vn(uv*aspect*70.)*.5-.75)*melt*tMax:0.);vis*=smoothstep(cut+edge*.5,cut-edge,k);}
 if(vis<.002){o=vec4(0);return;}
 vec2 e=px*1.1;vec2 g=vec2(H(uv+vec2(e.x,0))-H(uv-vec2(e.x,0)),H(uv+vec2(0,e.y))-H(uv-vec2(0,e.y)));vec3 n=normalize(vec3(-g*relief*3.,1.));
 float rim=clamp(length(g)*2.6,0.,1.),or=fract(n0.b*1.7+.13);
 float v=colorBy==0?clamp(t/max(tMax,1.),0.,1.):colorBy==1?or:colorBy==2?clamp((c.g-.35)*1.4,0.,1.):uv.y;vec3 base=ramp(v);
 float fresh=exp(-max(now-t,0.)/age);
 vec3 hv=normalize(light+vec3(0,0,1));float sp=pow(max(dot(n,hv),0.),42.)*1.6,df=max(dot(n,light),0.);
 float facet=pow(hash(floor(uv*aspect*340.)+floor(or*50.)),60.)*(.5+.5*sin(time*3.+hash(floor(uv*aspect*340.))*40.));
 float body=milk*(.35+.65*clamp(c.g*1.1,0.,1.));
 vec3 col=base*(body*(.35+.75*df)+rim*(.35+.9*df))+mix(base,vec3(1),.75)*sp*lightA+vec3(1)*facet*sparkle*3.+mix(base,vec3(1),.4)*fresh*1.6;
 float a=clamp(body+rim*.75+sp*.5+fresh,0.,1.)*vis;
 if(mode==1){float h=clamp(c.r*(.55+.45*c.g),0.,1.)*vis;o=vec4(vec3(h),vis);return;}
 o=vec4(col*vis,a);}`;
// ---- 宝石 ----
const GEMVS=`in vec3 pos,ip,id;in vec4 ia,ib;uniform mat4 vp;uniform float T,growDur,spread,endAt,endDur,overshoot;uniform int endMode;uniform float gravity;uniform vec4 ortho;
flat out vec3 B0,Bx,By,Bz;flat out vec4 g;flat out vec4 rnd;out vec3 wp;
float ease(float x){x=clamp(x,0.,1.);return 1.-pow(1.-x,3.);}
mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t);vec3 q=a*(1.-c);return mat3(q.x*a+vec3(c,s*a.z,-s*a.y),q.y*a+vec3(-s*a.z,c,s*a.x),q.z*a+vec3(s*a.y,-s*a.x,c));}
void main(){
 float s=ease((T-ia.z*spread)/(growDur*(.6+.8*ib.x)));vec3 b=ip,y=normalize(id),x=normalize(abs(y.y)<.95?cross(y,vec3(0,1,0)):cross(y,vec3(1,0,0))),z=cross(x,y);
 float e=T-endAt-(endMode==1?(1.-ia.z):ib.y)*endDur*.45;
 if(e>0.&&endMode>0){float k=e/(endDur*.55);if(endMode==1)s*=1.-ease(k);else{vec3 ax=normalize(vec3(ib.x,ib.y,ib.z)-.5);mat3 R=rot(ax,e*(2.+6.*ib.w));vec3 v=endMode==2?normalize(ip+y*.6+(ib.xyz-.5)*.6)*(1.2+1.6*ib.z):y*.35;vec3 mid=b+y*ia.y*.4;mid+=v*(1.-exp(-e*1.6))/1.6*1.4+vec3(0,-gravity*.5*e*e,0);x=R*x;y=R*y;z=R*z;b=mid-y*ia.y*.4;s*=1.-smoothstep(.75,1.3,k);}}
 float R=ia.x*mix(.35,1.,s)*step(.0005,s),L=ia.y*s;B0=b;Bx=x;By=y;Bz=z;g=vec4(R,L,ia.w,s);rnd=ib;
 vec3 l=vec3(pos.x*R*1.35,mix(-.02*ia.y,L,pos.y*.5+.5),pos.z*R*1.35);if(ia.w>1.5)l.y=(pos.y*1.35)*R+R*.8;
 wp=b+x*l.x+y*l.y+z*l.z;gl_Position=vp*vec4(wp,1);if(s<.001)gl_Position=vec4(5);}`;
// WindowsのChrome・Edge（Direct3D）では、回数が変数の面のループと、変数の添字への代入があると変換に失敗して描画が止まる。回数は定数にして途中で抜け、成分は名前で代入する
const GEMFS=`flat in vec3 B0,Bx,By,Bz;flat in vec4 g;flat in vec4 rnd;in vec3 wp;out vec4 o;
uniform mat4 vp;uniform vec3 eye,cols[6],lA,lB,lC;uniform int nc,mode,metal,bounces;uniform float ior,disp,density,milk,core,rough,envTurn,envK,time,sparkle,T;
float hash(float n){return fract(sin(n*91.7)*43758.5);}
vec3 ramp(float t){t=clamp(t,0.,.9999)*float(nc-1);int i=int(t);return nc==1?cols[0]:mix(cols[i],cols[i+1],fract(t));}
int np;
void pl(int i,out vec3 n,out float d){float R=g.x,L=g.y;
 if(g.z<1.5){ // 六角柱＋とがった先
  if(i<6){float a=float(i)*1.0471976+.2;n=vec3(cos(a),0,sin(a));d=R*(.8+.28*hash(rnd.x*7.+float(i)));}
  else if(i<12){float a=float(i-6)*1.0471976+.2,e=.62+.1*hash(rnd.y*5.+float(i));n=normalize(vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e)));d=n.y*L*(1.-.12*R/max(L,1e-4)*hash(rnd.z*3.+float(i)));}
  else{n=vec3(0,-1,0);d=.02*L;}}
 else if(g.z<2.5){n=i<2?vec3(i==0?1:-1,0,0):i<4?vec3(0,i==2?1:-1,0):vec3(0,0,i==4?1:-1);d=R*.78+n.y*R*.8;}
 else{vec3 s=vec3(i&1,(i>>1)&1,(i>>2)&1)*2.-1.;n=s/1.7320508;d=R*.72+n.y*R*.8;}}
float box(vec3 d,vec3 c,vec3 u,vec2 s){float z=dot(d,c);if(z<=0.)return 0.;vec3 v=normalize(cross(c,u));u=cross(v,c);vec2 q=vec2(dot(d,v),dot(d,u))/z;float e=.02+rough*.5;vec2 a=smoothstep(s+e,s-e*.5,abs(q));return a.x*a.y;}
vec3 env(vec3 d){float c=cos(envTurn),s=sin(envTurn);d.xz=mat2(c,-s,s,c)*d.xz;vec3 r=mix(lC*.03,lA*.10,smoothstep(-.8,.9,d.y))+vec3(.012);
 r+=lA*4.*box(d,normalize(vec3(-.7,.8,.5)),vec3(0,1,0),vec2(.4,.28));r+=lB*3.*box(d,normalize(vec3(1.,.25,.3)),vec3(0,1,0),vec2(.16,.9));r+=lC*2.4*box(d,normalize(vec3(-.4,-.5,-.9)),vec3(0,1,0),vec2(.6,.25));
 r+=lA*3.*box(d,normalize(vec3(.35,.55,-1.)),vec3(0,1,0),vec2(.3,.22));r+=lB*1.6*box(d,normalize(vec3(-1.,-.1,-.2)),vec3(0,1,0),vec2(.1,.8));r+=(lA+lB)*.35*exp(-abs(d.y+.05)*10.);return r*envK;}
void main(){
 vec3 w=wp-eye;mat3 M=mat3(Bx,By,Bz);vec3 ro=(eye-B0)*M,rd=normalize(w)*M;
 np=g.z<1.5?13:g.z<2.5?6:8;float t0=-1e9,t1=1e9;vec3 n0=vec3(0,1,0),n;float d;
 for(int i=0;i<13;i++){if(i>=np)break;pl(i,n,d);float k=dot(n,rd),q=d-dot(n,ro);if(abs(k)<1e-6){if(q<0.)discard;continue;}q/=k;if(k<0.){if(q>t0){t0=q;n0=n;}}else t1=min(t1,q);}
 if(t0>t1||t0<0.)discard;
 vec3 p=ro+rd*t0,W=B0+M*p;vec4 c=vp*vec4(W,1);gl_FragDepth=clamp(c.z/c.w*.5+.5,0.,1.);
 if(mode==1){o=vec4(vec3(clamp(1.-(c.w-1.)/6.,0.,1.)),1);return;}
 if(g.z<1.5&&abs(n0.y)<.01){n0.y+=.011*sin(p.y/g.x*21.+rnd.x*30.)*sin(p.y/g.x*7.3+rnd.y*9.);n0=normalize(n0);}
 vec3 tint=ramp(rnd.w),sig=-log(clamp(tint,.02,.985))*density/max(g.x,.01)*.8;
 float ci=clamp(-dot(rd,n0),0.,1.),f0=pow((ior-1.)/(ior+1.),2.),F=f0+(1.-f0)*pow(1.-ci,5.);
 vec3 R=M*reflect(rd,n0);
 if(metal==1){vec3 L=env(R);o=vec4(L*(tint+(1.-tint)*pow(1.-ci,5.))*1.2+tint*.02,1);return;}
 vec3 col=env(R)*F,tr=vec3(1.-F),q=p,v=refract(rd,n0,1./ior);
 for(int b=0;b<bounces;b++){
  float te=1e9;vec3 ne=vec3(0,1,0);for(int i=0;i<13;i++){if(i>=np)break;pl(i,n,d);float k=dot(n,v);if(k<=1e-5)continue;float s=(d-dot(n,q))/k;if(s>-1e-4&&s<te){te=s;ne=n;}}
  te=max(te,0.);q+=v*te;vec3 ab=exp(-sig*te);
  // 根元の光と、にごりによる明るさ
  float along=clamp(q.y/max(g.y,.001),0.,1.);
  col+=tr*(1.-ab*.9)*tint*(milk*.35*(.4+.6*along)+core*pow(1.-along,2.5)*2.2)*(b==0?1.:.5);
  tr*=ab;float c2=dot(v,ne),k=1.-ior*ior*(1.-c2*c2);
  if(k>0.){float fr=f0+(1.-f0)*pow(1.-sqrt(k),5.);vec3 e;
   for(int j=0;j<3;j++){float ii=ior+disp*(float(j)-1.)*.05;vec3 u=refract(v,-ne,ii);if(dot(u,u)<.5)u=reflect(v,-ne);vec3 q3=env(M*u);if(j==0)e.r=q3.r;else if(j==1)e.g=q3.g;else e.b=q3.b;}
   col+=tr*(1.-fr)*e;tr*=fr;}
  v=reflect(v,-ne);if(max(tr.r,max(tr.g,tr.b))<.02)break;}
 col+=tr*tint*.12;
 float tw=pow(max(0.,sin(dot(M*n0,vec3(31.,17.,23.))+time*1.4+rnd.z*40.)),60.);col+=vec3(1)*tw*sparkle*.8;
 o=vec4(col,1);}`;
export function createEngine(G,api){
 const {gl}=G,P={frost:G.program(FROST),seed:G.program(SEED),ice:G.program(ICE),gem:G.program(GEMFS,GEMVS),copy:G.program('in vec2 uv;out vec4 o;uniform sampler2D src;void main(){o=texture(src,uv);}')};
 let sim=null,simKey='',mask=null,seeds=[],count=0,big=null,now=0,buf=null,vao=null,total=1;
 const A=()=>api.size[0]/api.size[1];
 // 育ってよい所（1）と、種を置く縁を作る
 function region(s,w,h){
  const m=new Float32Array(w*h).fill(1),b=api.building,S=api.shape;
  if(s.area==='text'){const z=Math.max(S.w/w,S.h/h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=Math.round((x-w/2)*z+S.w/2),Y=Math.round((y-h/2)*z+S.h/2);m[y*w+x]=X>=0&&Y>=0&&X<S.w&&Y<S.h?S.alpha[Y*S.w+X]:0}}
  else if(s.area!=='all'&&b)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=Math.floor((y+.5)/h*b.h)*b.w+Math.floor((x+.5)/w*b.w);m[y*w+x]=s.area==='wall'?b.wall[i]:b.out[i]?0:1-b.wall[i]}
  return m;
 }
 function edges(m,w,h,r,n,screen){
  const d=distanceField(m,w,h),l=[];for(let i=0;i<w*h;i++){const x=i%w,y=i/w|0;if(screen?m[i]>.5&&(x<2||y<2||x>w-3||y>h-3):d[i]<-1&&d[i]>-3)l.push(i)}
  const o=[];for(let k=0;k<n&&l.length;k++){const i=l[Math.floor(r()*l.length)];o.push([i%w,i/w|0])}return o;
 }
 function resetFrost(s){
  const w=s.fine,h=Math.round(w/A()),k=w+'x'+h;if(simKey!==k){sim?.free();sim=G.pair(w,h,{fmt:G.full?'rgba32f':'rgba16f',filter:'linear'});simKey=k}
  const m=region(s,w,h),up=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)up[(h-1-y)*w+x]=m[y*w+x]*255;if(mask)gl.deleteTexture(mask.tex);mask=G.texture(w,h,{fmt:'r8',data:up});
  G.bind(sim.read);gl.clearBufferfv(gl.COLOR,0,[0,0,-9,-1]);
  const r=rng(s.seed);let l=[];
  if(s.nucleus==='points')l=s.points.map(p=>[p[0]/api.size[0]*w,p[1]/api.size[1]*h]);
  else if(s.nucleus==='random')for(let i=0;i<s.count*40&&l.length<s.count;i++){const x=r()*w,y=r()*h;if(m[(y|0)*w+(x|0)]>.5)l.push([x,y])}
  else if(s.nucleus==='edge')l=edges(m,w,h,r,s.count*3,s.area==='all');
  else l=edges(m,w,h,r,s.count*3,true).filter(p=>p[1]>h-4||s.area!=='all');
  if(!l.length)l=[[w/2,h/2]];
  seeds=l.map(p=>({x:p[0]+.5,y:h-p[1]-.5,a:s.align?0:r()*TAU/s.sym,t:Math.floor(r()*s.stagger*30)})).sort((a,b)=>a.t-b.t);now=0;
 }
 function stepFrost(s,frame){
  const [w,h]=[sim.read.w,sim.read.h];if(frame/30>s.growSec)return;now=frame;
  const due=seeds.filter(q=>q.t===frame);for(let i=0;i<due.length;i+=64){const d=new Float32Array(256);due.slice(i,i+64).forEach((q,j)=>d.set([q.x,q.y,q.a,2.6],j*4));G.pass(P.seed,sim.write,{src:sim.read,mask,seeds:d,n:Math.min(64,due.length-i),size:[w,h],now:frame});sim.swap()}
  const n=Math.max(1,Math.round(s.speed*sim.read.w/640));for(let i=0;i<n;i++){G.pass(P.frost,sim.write,{src:sim.read,mask,px:[1/w,1/h],dt:1.7e-4,sym:s.sym,delta:s.aniso,latent:s.latent,noise:s.branch,undercool:1,eps:.01,now:frame,jit:frame*7.13%997+i*.77});sim.swap()}
 }
 // ---- 宝石の配置 ----
 function resetGem(s){
  const r=rng(s.seed),N=Math.min(NMAX,s.gems),f=new Float32Array(N*14),a=A();let k=0;const type=()=>({quartz:0,needle:1,cube:2,octa:3})[s.kind]??(r()<.7?0:r()<.5?2:3);
  const nrm=v=>{const m=Math.hypot(...v)||1;return v.map(q=>q/m)};
  const put=(p,d,sz,t0)=>{if(k>=N)return;const T=type(),v=1-s.vary*.75+s.vary*1.3*r()**1.6;let L=s.length*sz*v,R=s.width*sz*(.55+.6*v)*(.8+.4*r());if(T===1){R*=.32;L*=1.25}if(T>=2){R=s.length*sz*v*.33;L=R*1.8}f.set([...p,...nrm(d),R,L,t0,T,r(),r(),r(),r()],k++*14)};
  const j=q=>(r()-.5)*q,tilt=s.tilt;
  if(s.layout==='cluster')for(let i=0;i<N;i++){const an=r()*TAU,q=r()**.6,d=[Math.cos(an)*q*tilt*1.5,1,Math.sin(an)*q*tilt*1.5];put([Math.cos(an)*q*.55*s.spreadR,-.95-q*.1,Math.sin(an)*q*.55*s.spreadR],d,1.25-q*.75,q*.8+r()*.2)}
  else if(s.layout==='ball')for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,an=i*2.39996,q=Math.sqrt(1-y*y),d=[Math.cos(an)*q+j(tilt*.5),y+j(tilt*.5),Math.sin(an)*q+j(tilt*.5)];put([d[0]*.12,d[1]*.12,d[2]*.12],d,.8+.4*r(),r())}
  else if(s.layout==='floor')for(let i=0;i<N;i++){const x=j(5.6)*s.spreadR,z=j(4.4)*s.spreadR;put([x,-1,z],[j(tilt*1.6),1,j(tilt*1.6)],.35+.75*r()**2,Math.min(1,Math.hypot(x,z)/3.2*.85+r()*.15))}
  else if(s.layout==='ring')for(let i=0;i<N;i++){const an=r()*TAU,q=[Math.cos(an),Math.sin(an),0];put([q[0]*1.0*s.spreadR,q[1]*1.0*s.spreadR,j(.1)],[q[0]*(r()<.7?1:-.6)+j(tilt),q[1]*(r()<.7?1:-.6)+j(tilt),.5+j(1.6)],.35+.5*r(),((an/TAU+.75)%1)*.85+r()*.15)}
  else{ // 絵の縁や面から生える
   const w=480,h=Math.round(480/a),m=region({...s,area:s.layout==='text'?'text':s.layout==='window'?'window':'wall'},w,h),d=distanceField(m,w,h),band=s.layout==='text'?99:s.band*h*.5,l=[];
   for(let i=0;i<w*h;i++)if(d[i]<-.5&&d[i]>-band-1)l.push(i);
   for(let i=0;i<N&&l.length;i++){const q=l[Math.floor(r()*l.length)],x=q%w,y=q/w|0,gx=(d[y*w+Math.min(w-1,x+2)]-d[y*w+Math.max(0,x-2)]),gy=(d[Math.min(h-1,y+2)*w+x]-d[Math.max(0,y-2)*w+x]),g=nrm([gx||.001,-gy,0]),near=1-Math.min(1,-d[q]/(band+1));
    put([(x/w*2-1)*a+j(.01),1-y/h*2+j(.01),0],[g[0]*tilt*1.2*near+j(tilt),g[1]*tilt*1.2*near+j(tilt),1],(s.layout==='text'?.42:.5)*(.5+.8*r()),Math.min(1,(s.layout==='text'?x/w:Math.abs(x/w-.5)*1.2)*.8+r()*.2))}
  }
  count=k;buf??=gl.createBuffer();
  if(!vao){vao=gl.createVertexArray();gl.bindVertexArray(vao);const c=[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>[x,y,z]))),F=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]],v=[];for(const q of F)for(const i of [0,1,2,0,2,3])v.push(...c[q[i]]);const cb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,cb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);const at=n=>gl.getAttribLocation(P.gem.p,n);gl.enableVertexAttribArray(at('pos'));gl.vertexAttribPointer(at('pos'),3,gl.FLOAT,false,0,0);
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);let o=0;for(const [n,z] of [['ip',3],['id',3],['ia',4],['ib',4]]){const l=at(n);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,z,gl.FLOAT,false,56,o*4);gl.vertexAttribDivisor(l,1)}o+=z}gl.bindVertexArray(null)}
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);
 }
 const palette=s=>{const c=s.colors.map(lin),d=new Float32Array(18);c.forEach((v,i)=>d.set(v,i*3));return {cols:d,nc:c.length}};
 return {
  reset(s){if(s.mode==='frost')resetFrost(s);else resetGem(s)},
  step(s,frame){if(s.mode==='frost')stepFrost(s,frame)},
  render(s,{frame,target,w,h,output}){
   const t=frame/30,la=s.lightDir*Math.PI/180,pulse=api.pulse(frame);
   if(s.mode==='frost'){
    if(!sim)return;const e=t-s.endAt,tMax=Math.min(s.growSec*30,s.endAt*30);let cut=1e6;if(s.end!=='none'&&e>0)cut=tMax*(1-e/s.endDur)*(s.end==='melt'?1.35:1)-(s.end==='melt'?tMax*.35*Math.min(1,e/s.endDur):0)-1;
    G.pass(P.ice,target,{src:sim.read,px:[1/sim.read.w,1/sim.read.h],aspect:[A(),1],cut,melt:s.end==='melt'?.35:0,relief:s.relief,milk:s.milk,sparkle:s.sparkle*(1+pulse*2),time:t,age:Math.max(1,s.fresh*30),now:frame,lightA:s.gloss*(1+pulse),edge:4,tMax,colorBy:s.colorBy,mode:output==='height'?1:0,light:[Math.sin(la)*.75,Math.cos(la)*.75*.8,.6],...palette(s)});return;
   }
   if(!count)return;const cam=api.view(frame),k=Math.min(2,4096/w,Math.sqrt(8.4e6/(w*h))),W=Math.round(w*k),H=Math.round(h*k);if(!big||big.w!==W||big.h!==H){big?.free();big=G.target(W,H,{depth:true})}
   G.clear(big);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.frontFace(gl.CCW);const l=s.lights.map(lin),at=i=>l[i%l.length];
   gl.disable(gl.CULL_FACE);G.use(P.gem,{vp:cam.vp,eye:cam.eye,T:t,growDur:s.growDur,spread:Math.max(.01,s.growSec-s.growDur),endAt:s.endAt,endDur:s.endDur,endMode:{none:0,rewind:1,burst:2,melt:3}[s.end],gravity:s.gravity,ior:s.ior,disp:s.disp,density:s.density,milk:s.milk,core:s.core*(1+pulse*2.5),rough:s.rough,envTurn:la+(s.envSpin*t*TAU/s.sec),envK:s.gloss,time:t,sparkle:s.sparkle*(1+pulse*2),metal:s.metal?1:0,bounces:s.bounces,mode:output==='height'?1:0,lA:at(0),lB:at(1),lC:at(2),...palette(s)});
   gl.bindVertexArray(vao);gl.drawArraysInstanced(gl.TRIANGLES,0,36,count);gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);G.pass(P.copy,target,{src:big});
  }};
}
