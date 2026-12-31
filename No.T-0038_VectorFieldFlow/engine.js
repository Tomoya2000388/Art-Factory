// ベクトル場に沿って粒を流す。数式・カールノイズ・画像・吸引点などの場を足し合わせ、その向きへ進ませる。
import {HEAD,LIB,FORMULA_GLSL,parseFormula,rng} from '../No.0000_Home/studio/lab/lab.js?v=20261231-14';
import {TW,rows,AT,createRibbons,maskSdf} from '../No.0000_Home/studio/lab/particles.js?v=20261229-6';
export const VARS=['x','y','z','r','a','t','k'];
const FIELD=f=>LIB+FORMULA_GLSL+`uniform float ratio,ut,k,wF,wC,wI,wP,wM,nScale,nSpeed,imgScale,detail,swirl;uniform int three,imgMode,nPole,hasImg,hasSdf;uniform vec4 pole[6];uniform vec4 mouse;uniform sampler2D img,sdf;uniform vec3 seedO;
float lum(vec2 q){return dot(texture(img,q).rgb,vec3(.3,.59,.11));}
vec3 field(vec3 p){vec3 v=vec3(0);float x=p.x,y=p.y,z=p.z,r=length(p.xy),a=atan(p.y,p.x),t=ut;
 if(wF!=0.)v+=wF*clamp(vec3(f_ok(${f[0]}),f_ok(${f[1]}),three>0?f_ok(${f[2]}):0.),-6.,6.);
 if(wC!=0.){vec3 q=p*nScale+seedO;if(three>0)v+=wC*(curl3(q+vec3(0,0,t*nSpeed))+detail*.5*curl3(q*2.3+9.));else v+=wC*vec3(curl2(vec3(q.xy,t*nSpeed+seedO.z))+detail*.5*curl2(vec3(q.xy*2.3,t*nSpeed*1.4+9.)),0)*.8;}
 if(wI!=0.&&hasImg>0){vec2 q=vec2(p.x/ratio,p.y)*.5+.5,e=vec2(imgScale/ratio,imgScale);vec2 g=vec2(lum(q+vec2(e.x,0))-lum(q-vec2(e.x,0)),lum(q+vec2(0,e.y))-lum(q-vec2(0,e.y)));float l=lum(q);
  vec2 w=imgMode==0?vec2(-g.y,g.x)*4.:imgMode==1?g*4.:vec2(cos(l*TAU*1.5),sin(l*TAU*1.5))*.8;v.xy+=wI*w/(1.+.5*length(w));}
 for(int i=0;i<nPole;i++){vec3 d=pole[i].xyz-p;if(three==0)d.z=0.;float l=length(d);vec3 e=d/max(l,.02);float s=pole[i].w;v+=wP*(e*s*(1.-swirl)+vec3(-e.y,e.x,0)*swirl*(i%2==0?1.:-1.))*.35/(l+.12);}
 if(mouse.w!=0.){vec2 d=mouse.xy-p.xy;float l=length(d);vec2 e=d/max(l,.02);v.xy+=wM*(mouse.z>.5?vec2(-e.y,e.x)*1.2+e*.35:e*mouse.w)*exp(-l*l*6.)*2.5;}
 return v;}`;
const STEP=f=>HEAD+FIELD(f)+AT+`layout(location=0) out vec4 oP;layout(location=1) out vec4 oV;uniform sampler2D pos,vel,src;uniform int N,frame,edge,colorBy,srcMode,hasSrc,iter;uniform float dt,spd,inertia,life,vref,depth,jitter;
vec3 born(int id,int s){vec3 h=hi3(id,s);vec3 p=vec3((h.x*2.-1.)*ratio,h.y*2.-1.,(h.z*2.-1.)*depth);
 if(three>0&&srcMode==0){float z=h.z*2.-1.,a=h.x*TAU,q=sqrt(1.-z*z);p=vec3(cos(a)*q*ratio,sin(a)*q,z*depth)*pow(h.y,.333);}
 if(srcMode==1)p=vec3(-ratio*(1.+.02*h.x),p.yz);if(srcMode==2)p=vec3(p.x,-1.-.02*h.y,p.z);if(srcMode==3){float a=h.x*TAU,q=sqrt(h.y)*.05;p=vec3(cos(a)*q,sin(a)*q,p.z*.1);}if(srcMode==4){float a=h.x*TAU;p=vec3(cos(a)*.55,sin(a)*.55,p.z*.3);}
 if(srcMode==5&&hasSrc>0){vec4 q=texelFetch(src,ivec2(int(h.x*1024.)&1023,int(h.y*32.)&31),0);p.xy=q.xy+(h.zx-.5)*.004;}
 return p;}
void main(){int id=int(gl_FragCoord.x)+int(gl_FragCoord.y)*1024;if(id>=N){oP=vec4(0,0,-99,0);oV=vec4(0);return;}vec4 P=texelFetch(pos,pid(id),0),V=texelFetch(vel,pid(id),0);vec3 p=P.xyz,v=V.xyz;float age=V.w+dt;bool cut=false;
 if(V.w<0.){if(age<0.){oP=vec4(0,0,0,-1e6);oV=vec4(0,0,0,age);return;}p=born(id,0);v=vec3(0);age=0.;cut=true;}
 vec3 f=field(p);float q=1.-exp(-dt*mix(60.,1.2,inertia));v=mix(v,f*spd,q);if(jitter>0.)v+=(hi3(id,frame)-.5)*jitter*(three>0?vec3(1):vec3(1,1,0));
 if(hasSdf>0){vec3 s=texture(sdf,vec2(p.x/ratio,p.y)*.5+.5).rgb;if(s.r<.06){float into=min(dot(v.xy,s.gb),0.);v.xy-=s.gb*into*(1.-clamp(s.r/.06,0.,1.));if(s.r<0.)p.xy+=s.gb*min(-s.r,.03);}}
 p+=v*dt;float L=life*(.5+hi(id,17));bool dead=life>0.&&age>L;vec3 b=vec3(ratio,1.,depth)*1.04;bool outside=three>0?length(p/b)>1.:any(greaterThan(abs(p),b));
 if(edge==1&&outside){if(three>0)p=-p*.98;else p=mod(p+b,b*2.)-b;cut=true;outside=false;}
 if(dead||outside){p=born(id,frame+1);v=field(p)*spd*.5;age=0.;cut=true;}
 float c=colorBy==0?clamp(length(v)/vref,0.,1.):colorBy==1?atan(v.y,v.x)/TAU+.5:colorBy==2?hi(id,3):colorBy==3?clamp(age/max(L,.1),0.,1.):p.y*.5+.5;
 oP=vec4(p,cut?-1e6:c);oV=vec4(v,age);}`;
const DV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D pos;uniform mat4 vp;uniform float size,asp;out vec2 q;out float vC,vZ;flat out vec3 vP;${AT}
void main(){int k=gl_VertexID;q=vec2(k==1||k==2||k==4?1:-1,k==2||k==4||k==5?1:-1);vec4 P=texelFetch(pos,pid(gl_InstanceID),0);vC=P.w;vP=P.xyz;vec4 c=vp*vec4(P.xyz,1);vZ=c.w;c.xy+=q*size*vec2(asp,1.);gl_Position=P.w<-1e5?vec4(2,2,2,1):c;}`;
const DF=HEAD+LIB+`in vec2 q;in float vC,vZ;flat in vec3 vP;out vec4 o;uniform float alpha,fog,camD,ratio;uniform int loopCol,useImg;uniform sampler2D img;void main(){float l=dot(q,q);if(l>1.)discard;float a=alpha*exp(-l*2.5)*(1.-l)*exp(-max(vZ-camD,0.)*fog);vec3 c=useImg>0?texture(img,vec2(vP.x/ratio,vP.y)*.5+.5).rgb*1.2:loopCol>0?palLoop(vC):pal(clamp(vC,0.,1.));o=vec4(c*a*1.6,a);}`;
const FADE=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D t;uniform float k;void main(){o=max(texture(t,uv)*k-.0005,0.);}`,COPY=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D t;void main(){o=texture(t,uv);}`;
export function createEngine(lab){
 const {kit}=lab,{gl}=kit,rib=createRibbons(kit);let sim=null,N=0,prog=null,key='',sdf=null,img=null,src=null,acc=null,poles=new Float32Array(24);
 const compile=p=>{const e=[p.fx,p.fy,p.fz],k=e.join('|');if(k!==key){prog=kit.program(STEP(e.map(x=>parseFormula(x,VARS).glsl())));key=k}return prog};
 const three=p=>p.dims==='3d',ratio=()=>lab.size[0]/lab.size[1];
 function images(p){
  for(const t of [img,src,sdf])if(t)gl.deleteTexture(t);img=src=sdf=null;const w=960,h=Math.round(960/ratio());
  let c=lab.images.flowImg||p.flowImg?lab.shapeCanvas('flowImg',w,h,{pad:lab.images.flowImg?0:.1,fit:'cover'}):null;
  if(c){const g=document.createElement('canvas');g.width=w;g.height=h;const q=g.getContext('2d');q.fillStyle='#000';q.fillRect(0,0,w,h);if(p.imgBlur)q.filter=`blur(${p.imgBlur}px)`;q.drawImage(c,0,0);img=kit.fromImage(g)}
  if(p.wallUse)sdf=maskSdf(lab);
  if(p.source==='shape'){const m=p.srcFrom==='window'?lab.maskField(w,h):lab.shapeField('flowImg',w,h,{pad:lab.images.flowImg?0:.1,fit:'cover'})?.data;
   if(m){const r=rng(p.seed),at=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(m[i]>.4&&(!p.srcEdge||m[i-1]<.4||m[i+1]<.4||m[i-w]<.4||m[i+w]<.4))at.push(i)}if(at.length){const d=new Float32Array(1024*32*4);for(let i=0;i<1024*32;i++){const k=at[Math.floor(r()*at.length)];d[i*4]=((k%w+.5)/w*2-1)*ratio();d[i*4+1]=(Math.floor(k/w)+.5)/h*2-1}src=kit.texture(1024,32,'rgba32f',{data:d})}}}
 }
 function reset(p){
  const n=Math.round(p.count);if(n!==N){sim?.free();N=n;sim=kit.pair(TW,rows(N),'rgba32f',{count:2})}images(p);
  const r=rng(p.seed),d=new Float32Array(TW*rows(N)*4),v=new Float32Array(d.length);for(let i=0;i<N;i++){d.set([0,0,0,-1e6],i*4);v[i*4+3]=-.01-r()*Math.min(6,p.life||3)}
  // 出発点から生まれる設定では、生まれる時刻をずらして、流れが途切れないようにする
  if(p.source==='all'||p.scatter)for(let i=0;i<N;i++){d.set([(r()*2-1)*ratio(),r()*2-1,three(p)?(r()*2-1)*p.depth:0,-1e6],i*4);v[i*4+3]=r()*p.life}
  gl.bindTexture(gl.TEXTURE_2D,sim.read.texs[0]);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TW,rows(N),gl.RGBA,gl.FLOAT,d);gl.bindTexture(gl.TEXTURE_2D,sim.read.texs[1]);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TW,rows(N),gl.RGBA,gl.FLOAT,v);
  if(p.view!=='dots'&&p.view!=='trail')rib.setup(N,Math.round(p.length));acc?.free();acc=null;
 }
 const cam=p=>three(p)?lab.matrices():{vp:new Float32Array([1/ratio(),0,0,0,0,1,0,0,0,0,-.1,0,0,0,0,1])};
 function dots(to,p,frame,alpha){const c=cam(p);kit.draw(kit.program(DF,DV),{...lab.common(),pos:sim.read.texs[0],vp:c.vp,size:p.width*.0045*(three(p)?lab.state.cam.dist*.9:1),asp:to.h/to.w,alpha,fog:three(p)?p.fog*.7:0,camD:lab.state.cam.dist,loopCol:p.colorBy==='dir',useImg:p.colorBy==='image'&&!!img,img,ratio:ratio()},to,{count:6,instances:N,blend:'add'})}
 return {reset,resize(){acc?.free();acc=null},changed(k){if(['flowImg','building','wallUse','imgBlur','source','srcFrom','srcEdge'].includes(k)&&N)images(lab.live)},
  step(p,frame){
   const t=lab.run('speed',frame),r=rng(p.seed+3),np=Math.round(p.poles);for(let i=0;i<6;i++){const a=r()*6.28,b=.3+r()*.5,q=r()*6.28;poles.set([Math.sin(t*b*p.poleMove+a)*ratio()*.65,Math.sin(t*b*1.3*p.poleMove+q)*.65,three(p)?Math.sin(t*b*.8+q)*p.depth*.5:0,p.poleKind==='pull'?1:p.poleKind==='push'?-1:i%2?-1:1],i*4)}
   const w=lab.pointer,sub=p.view==='line'||p.view==='ribbon'?Math.max(1,Math.min(4,Math.round(p.speed*p.smooth))):Math.max(1,Math.ceil(p.speed));
   for(let i=0;i<sub;i++){kit.draw(compile(p),{...lab.common(),pos:sim.read.texs[0],vel:sim.read.texs[1],src,hasSrc:!!src,img,hasImg:!!img,sdf,hasSdf:!!sdf,N,frame:frame*4+i,three:three(p),dt:p.speed/30/sub,spd:p.flow*.45,ratio:ratio(),ut:t,k:p.k,wF:p.wF,wC:p.wC,wI:p.wI,wP:np?p.wP:0,wM:p.wM,nScale:p.nScale,nSpeed:p.nSpeed,detail:p.detail,imgScale:.004,imgMode:{along:0,up:1,angle:2}[p.imgMode],nPole:np,pole:poles,swirl:p.swirl,mouse:[(w.x*2-1)*ratio(),w.y*2-1,p.mouseKind==='swirl'?1:0,w.down&&!three(p)?(w.button===2||w.shift?-1:1):0],seedO:[p.seed%97*1.7,p.seed%89*2.3,p.seed%83*1.1],inertia:p.inertia,life:p.life,edge:p.edge==='wrap'?1:0,colorBy:{speed:0,dir:1,random:2,age:3,height:4,image:0}[p.colorBy],vref:p.flow*.45*p.vref,srcMode:{all:0,left:1,bottom:2,center:3,ring:4,shape:5}[p.source],depth:three(p)?p.depth:0,jitter:p.jitter*.05},sim.write);sim.swap();if(p.view==='line'||p.view==='ribbon')rib.push(sim.read.texs[0])}
   if(p.view==='trail'){const [a,b]=lab.size;if(!acc||acc.w!==a){acc?.free();acc=kit.pair(a,b,'rgba16f',{linear:true})}kit.draw(kit.program(FADE),{t:acc.read.tex,k:Math.pow(.02,1/(30*p.trailSec))},acc.write);dots(acc.write,p,frame,p.alpha*1.1);acc.swap()}
  },
  scene:p=>p.view==='ribbon'?{depth:true,samples:4}:{},
  render(to,p,frame){
   kit.draw(kit.program(HEAD+'out vec4 o;void main(){o=vec4(0);}'),{},to,{clear:[0,0,0,0]});const c=cam(p),solid=p.view==='ribbon',camD=lab.state.cam.dist;
   if(p.view==='line'||solid)rib.draw(to,c.vp,lab.common(),{width:p.width*(solid?4:1),alpha:solid?1:p.alpha,taper:p.taper,fadePow:solid?0:1,soft:solid?0:.7,jump:.12,colorBy:p.colorBy==='random'?2:0,flow:p.pulse,blend:solid?'none':'add',persp:three(p)?camD:0,depth:solid,write:solid,fog:three(p)?p.fog*.7:0,camD,tube:solid?1:0});
   if(p.view==='dots')dots(to,p,frame,p.alpha);if(p.view==='trail'&&acc)kit.draw(kit.program(COPY),{t:acc.read.tex},to,{blend:'over'});
  }
 };
}
