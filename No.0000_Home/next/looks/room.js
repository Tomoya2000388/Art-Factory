// 案6 光の部屋：白い部屋の壁と床に光を当て、部屋の形が変わったように見せる。
import {context,program,full,texture,release} from '../gl.js';
const FS=`uniform vec2 uR,uCam;uniform float uT,uTall,uA,uB,uW;uniform vec4 uTap;uniform sampler2D uM;out vec4 o;
const vec3 S=vec3(4.8,2.7,5.);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float wave(vec2 c,float t){return .5+.5*sin(length(c-vec2(1.5,-.5))*1.05-t*1.5);}
float depth(vec2 w,float m,float t,out vec2 q,out vec2 id){float s=.9;id=floor(w/s);q=fract(w/s)-.5;
 float a=0.;if(m<.5)a=wave(id,t);else if(m<1.5)a=0.;else if(m<2.5)a=step(.5,fract((id.x+id.y)*.5))*(.5+.5*sin(t*1.1));else a=pow(hash(id+floor(t*.35+hash(id)*4.)),3.);
 float dd=length(w-uTap.xy)-uTap.z*7.;a+=exp(-dd*dd*1.2)*exp(-uTap.z*1.1);return a;}
vec3 pattern(vec3 w,float m,float t,vec3 rp,vec3 rd){vec2 q,id;float a=depth(w.xy,m,t,q,id);float e=max(abs(q.x),abs(q.y));
 float keep=1.;
 if(m>.5&&m<1.5){// 縞が部屋の角を越えて曲がる
  float v=w.y*1.1+sin(w.x*.55+t*.6)*1.3+sin(w.x*1.3-t*.4)*.35;float aa=fwidth(v)*1.2;float s=abs(fract(v*1.15)-.5);return vec3(mix(.1,.96,smoothstep(.25-aa,.25+aa,s)));}
 // 各マスが箱のように奥へ引っ込んで見える、視点に合わせた絵
 float dep=a*.95;vec2 v=rd.xy;vec3 n=w.z<.5?vec3(0.,0.,1.):w.z<1.5?vec3(-sign(rp.x),0.,0.):vec3(0.,-sign(rp.y),0.);
 float nd=max(-dot(rd,n),.08);vec2 along=w.z<.5?rd.xy:w.z<1.5?vec2(rp.x>0.?rd.z:-rd.z,rd.y):vec2(rd.x,rp.y>0.?rd.z:-rd.z);
 vec2 dir=along/nd/.9;vec2 hf=vec2(.46);if(e>.46)return vec3(.93);
 vec2 tt=(sign(dir)*hf-q)/(dir+vec2(1e-4));float th=min(tt.x,tt.y);float c;
 if(th>dep){vec2 b=q+dir*dep;float ed=min(.46-abs(b.x),.46-abs(b.y));c=mix(.93,.5,min(dep*1.05,1.))*(.72+.28*smoothstep(0.,.22,ed+(1.-dep)*.2));}
 else{bool sx=tt.x<tt.y;float s=sx?(dir.x>0.?.62:.36):(dir.y>0.?.2:.8);c=mix(.9,s,smoothstep(0.,.12,dep))*(1.-.35*th);}
 return vec3(c);}
void main(){vec2 uv=(gl_FragCoord.xy*2.-uR)/uR.y;
 vec3 ro=vec3(uCam.x*.9,uCam.y*.5,mix(4.2,4.8,uTall));vec3 ta=vec3(mix(.0,0.,uTall)-uCam.x*.3,0.,-S.z);vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
 uv.y+=mix(0.,-.25,uTall);vec3 rd=normalize(f*mix(1.35,1.55,uTall)+uv.x*r+uv.y*u);
 vec3 inv=1./rd,tm=(sign(rd)*S-ro)*inv;tm.z=(-S.z-ro.z)*inv.z;if(rd.z>=0.)tm.z=1e5;float t=min(tm.x,min(tm.y,tm.z));vec3 p=ro+rd*t;
 vec3 w;if(t==tm.z)w=vec3(p.xy,0.);else if(t==tm.x)w=vec3(sign(p.x)*(S.x+p.z+S.z),p.y,1.);else w=vec3(p.x,sign(p.y)*(S.y+p.z+S.z),2.);
 // 光は奥の壁の中心から外へ切り替わる
 float dist=length(w.xy)*.055;float x=smoothstep(uW*1.15-.02,uW*1.15-.035,dist);
 vec3 A=pattern(w,uA,uT,p,rd),B=pattern(w,uB,uT,p,rd);vec3 c=mix(A,B,x);
 float rim=exp(-pow((dist-(uW*1.15-.027))*60.,2.))*step(.001,uW)*step(uW,.999);
 float cr=min(min(w.z==1.?9.:S.x-abs(p.x),w.z==2.?9.:S.y-abs(p.y)),w.z==0.?9.:p.z+S.z);float ao=.72+.28*smoothstep(0.,1.1,cr);
 float g=w.z<.5?1.:w.z<1.5?.88:(p.y<0.?.94:.8);c*=ao*g*(1.-.018*max(p.z+S.z,0.));
 // 題字は奥の壁の絵として投影する
 vec2 tu=vec2(p.x/S.x*.5,p.y/S.y*.5)*mix(1.,1.95,uTall)+.5;vec2 tx=w.z<.5?textureLod(uM,tu,0.).rg:vec2(0.);float txt=tx.r;c=mix(c,vec3(.95),smoothstep(.02,.75,tx.g)*.97);c=mix(c,vec3(.07,.075,.08),txt);
 c=mix(c,vec3(1.),rim*.8);c*=vec3(1.,.992,.975);c+=(hash(gl_FragCoord.xy*.01)-.5)*.012;o=vec4(clamp(c,0.,1.),1.);}`;
export async function start(canvas,{touch,say}){
 const gl=context(canvas),{p,u}=program(gl,full,FS),vao=gl.createVertexArray(),b=document.createElement('canvas');b.width=1920;b.height=1080;
 const c=b.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,1920,1080);c.fillStyle='#ff0';c.textAlign='center';c.font='900 520px Archivo, sans-serif';const k=1660/c.measureText('Factory').width;c.font=`900 ${520*k}px Archivo, sans-serif`;c.strokeStyle='#0f0';c.lineWidth=34;c.lineJoin='round';c.filter='blur(26px)';c.strokeText('Art',960,480);c.strokeText('Factory',960,480+520*k*.83);c.filter='none';c.fillText('Art',960,480);c.fillText('Factory',960,480+520*k*.83);
 const tex=texture(gl,b,{});let a=0,n=1,w=0,time=0,go=false,tap=[0,0,9],cam=[0,0],tall=0;
 say(touch?'壁をタップすると、光が広がります':'壁をクリックすると、光が広がります');
 return {pixels:touch?9e5:2e6,resize(W,H){gl.viewport(0,0,W,H);tall=Math.max(0,Math.min(1,(H/W-.7)/.8))},
  frame(t,dt,ptr){time+=dt;tap[2]+=dt;
   if(ptr.tap){tap=[(ptr.tap.x-.5)*14,(.5-ptr.tap.y)*8,0];if(!go){go=true;time=0}}
   if(!go&&time>6.5)go=true;if(go){w+=dt/2.4;if(w>=1){a=n;n=(n+1)%4;w=0;go=false;time=0}}
   const tx=ptr.seen?(ptr.x-.5)*2:Math.sin(t*.3)*.8,ty=ptr.seen?(.5-ptr.y)*2:Math.sin(t*.23)*.4,q=1-Math.exp(-dt*2.5);cam[0]+=(tx-cam[0])*q;cam[1]+=(ty-cam[1])*q;
   gl.useProgram(p);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u.uM,0);gl.uniform2f(u.uR,canvas.width,canvas.height);gl.uniform2f(u.uCam,...cam);gl.uniform1f(u.uT,t);gl.uniform1f(u.uTall,tall);gl.uniform1f(u.uA,a);gl.uniform1f(u.uB,n);gl.uniform1f(u.uW,w);gl.uniform4f(u.uTap,...tap,0);gl.drawArrays(gl.TRIANGLES,0,3)},
  set(i,ww){a=i;n=(i+1)%4;w=ww||0;go=!!ww},destroy(){release(gl)}};
}
