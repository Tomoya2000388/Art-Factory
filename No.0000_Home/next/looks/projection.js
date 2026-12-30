// 案1 投影：夜の建物に、Art Factoryの作品そのものを投影する。
// 窓の輪郭に線が走ってから、壁が次の作品に切り替わる。押した窓から切り替わりが広がる。
import {context,program,full,texture,release} from '../gl.js';
import {works,clips} from '../catalog.js';
const show=['0053','0048','0041','0051','0039','0022','0052','0010'];
const FS=`uniform vec2 uR,uCam,uOrg;uniform float uT,uP,uTall;uniform sampler2D uA,uB;out vec4 o;
const float BW=1.25,FH=1.5;const float NX=6.,NY=7.;
float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
vec2 cell(vec2 p){return vec2(clamp(floor(p.x/BW),-NX,NX-1.),clamp(floor(p.y/FH),0.,NY-1.));}
// 窓の形。1階と最上階はアーチ
float win(vec2 p,vec2 c){vec2 q=p-(c+.5)*vec2(BW,FH);float g=step(c.y,.5),t=step(NY-1.5,c.y),a=max(g,t);
 vec2 h=mix(vec2(.31,.46),vec2(.4,.42),a);float r=bx(q-vec2(0.,-.06*a),h);
 float arch=min(bx(q-vec2(0.,-.2),vec2(h.x,.36)),length(q-vec2(0.,.16))-h.x);return mix(r,arch,a);}
float map(vec3 p){vec2 c=cell(p.xy);float w=win(p.xy,c);vec2 q=p.xy-(c+.5)*vec2(BW,FH);
 float X=NX*BW,Y=NY*FH;float body=max(bx(p.xy-vec2(0.,Y*.5),vec2(X,Y*.5)),p.z);
 float d=max(body,-max(w,-(p.z+.42)));
 float ring=max(abs(w-.075)-.045,max(p.z-.07,-p.z-.1));
 float sill=max(bx(q-vec2(0.,-.58),vec2(.46,.045)),max(p.z-.16,-p.z-.1));
 float ly=p.y-FH*clamp(floor(p.y/FH+.5),1.,NY);float ledge=max(max(abs(ly)-.05,abs(p.x)-X-.1),max(p.z-.17,-p.z-.1));
 float lx=p.x-BW*clamp(floor(p.x/BW+.5),-NX,NX);float pil=max(max(abs(lx)-.1,abs(p.y-Y*.5)-Y*.5),max(p.z-.11,-p.z-.1));
 float cor=max(max(abs(p.y-Y-.1)-.16,abs(p.x)-X-.25),max(p.z-.42,-p.z-1.));
 float mul=max(max(min(abs(q.x)-.018,abs(q.y+.05)-.018),w),max(p.z+.34,-p.z-.45));
 return min(min(min(d,ring),min(sill,ledge)),min(min(pil,cor),mul));}
vec3 nor(vec3 p){vec2 e=vec2(.004,-.004);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 pic(sampler2D s,vec2 p){vec2 uv=vec2(p.x/(2.*NX*BW)+.5,p.y/(NY*FH));uv=(uv-.5)*vec2(.94,.94*.81*(2.*NX*BW)/(NY*FH)*.5625/.81)+.5;return textureLod(s,uv,0.).rgb;}
void main(){vec2 uv=(gl_FragCoord.xy*2.-uR)/uR.y;
 // 建築写真と同じように、縦の線をまっすぐに保つ（あおり）
 vec3 ro=mix(vec3(-9.2,1.5,12.5),vec3(-5.4,1.5,17.5),uTall),ta=mix(vec3(-4.5,1.5,0.),vec3(-1.1,1.5,0.),uTall);ro.xy+=uCam*vec2(1.7,.7);ta.y=ro.y;
 vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=vec3(0,1,0);vec3 rd=normalize(f*mix(1.92,1.3,uTall)+uv.x*r+(uv.y+mix(.63,-.22,uTall))*u);
 float wet=1.;vec3 col=vec3(0.);float gt=0.;
 if(rd.y<0.){float tg=-ro.y/rd.y;vec3 g=ro+rd*tg;if(g.z>.2){float n=hash(floor(g.xz*vec2(9.,3.)))-.5;ro=g+vec3(0,.002,0);rd=normalize(vec3(rd.x+n*.012,-rd.y,rd.z+n*.03));wet=.2;gt=tg;}}
 vec3 sky=mix(vec3(.013,.0145,.018),vec3(.004,.0045,.006),clamp(rd.y*1.6,0.,1.));col=sky;
 float X=NX*BW+.25,Y=NY*FH+.3;
 float t0=(.45-ro.z)/rd.z;
 if(rd.z<0.&&t0>0.){float t=t0;bool hit=false;
  for(int i=0;i<72;i++){vec3 p=ro+rd*t;float d=map(p);if(d<.0025*(1.+t*.05)){hit=true;break;}t+=d*.92;if(p.z<-1.3)break;}
  if(hit){vec3 p=ro+rd*t,n=nor(p);vec2 c=cell(p.xy);float w=win(p.xy,c);
   vec2 cc=(c+.5)*vec2(BW,FH);float far=length((uOrg-cc)/vec2(15.,11.))*.62+hash(c+3.)*.1;
   float inside=step(w,0.)*step(p.z,-.02);
   float a=smoothstep(0.,.06,uP*1.35-far-.2-.07*(1.-inside));
   vec3 A=pic(uA,p.xy),B=pic(uB,p.xy);vec3 img=mix(A,B,a);img=pow(img,vec3(1.7))*2.3;
   vec3 L=normalize(vec3(uCam.x*5.,4.,17.)-p);float dif=max(dot(n,L),0.);
   float ao=clamp(map(p+n*.14)/.14,0.,1.)*.6+.4;
   float glass=smoothstep(-.36,-.41,p.z);
   float stone=.82+.18*hash(floor(p.xy*vec2(3.,8.)+vec2(floor(p.y*8.)*.5,0.)));
   col=img*pow(dif,1.4)*ao*mix(stone,.5,glass);
   col+=vec3(.05,.056,.068)*(.35+.65*max(n.y,0.)+.3*max(-n.x,0.))*ao*stone;
   vec2 q=p.xy-cc;float ang=fract(atan(q.x,-q.y)/6.28318+.5);float run=clamp((uP*1.35-far)*5.,0.,1.);
   float line=smoothstep(.022,.006,abs(w-.075))*step(ang,run)*step(-.02,p.z)*smoothstep(0.,.02,run)*(1.-smoothstep(.0,.22,uP*1.35-far-.24));
   col+=vec3(1.,.98,.94)*line*1.6;
   col*=mix(1.,.55,smoothstep(3.,-1.5,p.y)*.6);
  }}
 col*=wet;if(gt>0.)col=col*exp(-gt*.01)+vec3(.006,.0065,.008);
 col*=mix(1.,mix(.3,1.,smoothstep(-.35,.12,uv.y)),uTall);
 col=col/(1.+col*.42);col=pow(col,vec3(1./2.2));col+=(hash(gl_FragCoord.xy*.01+fract(uT))-.5)*.012;o=vec4(col,1.);}`;
export async function start(canvas,{touch,say,still}){
 const gl=context(canvas),{p,u}=program(gl,full,FS),vao=gl.createVertexArray();
 // 見せる作品。動画があれば動画を、なければ静止画を投影する
 const slots=show.map(no=>({no,name:works.find(w=>w.no===no)?.name||'',tex:null,video:null,ready:false}));
 const load=s=>s.job||=new Promise(done=>{const im=new Image;im.onload=()=>{s.tex=texture(gl,im);s.ready=true;done()};im.onerror=()=>done();im.src=`../thumbs/${s.no}.webp`;
  if(!still&&clips.has(s.no)){const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.preload='auto';v.src=`../thumbs/${s.no}.mp4`;v.oncanplay=()=>{s.video=v};}});
 await Promise.all([load(slots[0]),load(slots[1])]);
 let cur=0,next=1,prog=0,hold=0,org=[-3,3],cam=[0,0],go=true,tall=0;
 const label=i=>say(`投影中：No.${slots[i].no} ${slots[i].name}\n${touch?'建物をタップ':'建物をクリック'}すると切り替わります`);label(1);
 const live=(s,on)=>{if(!s.video)return;if(on)s.video.play?.().catch(()=>{});else s.video.pause()};
 function step(){cur=next;next=(next+1)%slots.length;prog=0;go=false;hold=0;void load(slots[next])}
 return {pixels:touch?6e5:1.25e6,resize(w,h){gl.viewport(0,0,w,h);tall=Math.max(0,Math.min(1,(h/w-.7)/.8))},
  frame(t,dt,ptr){
   if(ptr.tap&&!go&&slots[next].ready){org=[(ptr.tap.x-.5)*15,(1-ptr.tap.y)*11];go=true;label(next)}
   if(go){prog+=dt/3.6;if(prog>=1)step()}else{hold+=dt;if(hold>3.4&&slots[next].ready){org=[Math.sin(t*3)*6,5+Math.cos(t*5)*4];go=true;label(next)}}
   const tx=ptr.seen?(ptr.x-.5)*2:Math.sin(t*.25)*.7,ty=ptr.seen?(.5-ptr.y)*2:Math.sin(t*.19)*.4,k=1-Math.exp(-dt*2.5);cam[0]+=(tx-cam[0])*k;cam[1]+=(ty-cam[1])*k;
   gl.useProgram(p);gl.bindVertexArray(vao);
   [cur,next].forEach((i,n)=>{const s=slots[i];gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,s.tex);const on=n===0||go;live(s,on);
    if(on&&s.video&&s.video.readyState>1&&s.at!==s.video.currentTime){s.at=s.video.currentTime;gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s.video)}catch{}}});
   gl.uniform1i(u.uA,0);gl.uniform1i(u.uB,1);gl.uniform2f(u.uR,canvas.width,canvas.height);gl.uniform2f(u.uCam,cam[0],cam[1]);gl.uniform2f(u.uOrg,org[0],org[1]);gl.uniform1f(u.uT,t%10);gl.uniform1f(u.uP,go?prog:0);gl.uniform1f(u.uTall,tall);
   gl.drawArrays(gl.TRIANGLES,0,3)},
  set(i,pr,o){cur=i;next=(i+1)%slots.length;go=true;prog=pr;if(o)org=o;return Promise.all([load(slots[cur]),load(slots[next])])},
  destroy(){slots.forEach(s=>{if(s.video){s.video.pause();s.video.removeAttribute('src')}});release(gl)}};
}
