// 制作支援ツールの背景：暗闇の霧の中を、プロジェクターの光の膜が動く。触れた所が影になる。
import {context,program,full,release} from '../gl.js';
const FS=`uniform vec2 uR,uC;uniform float uT,uTall,uM,uH;uniform vec3 uP,uA,uB,uD;out vec4 o;
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
// スライドに描いた線。光はこの線の形をした膜になる
float slide(vec2 q,float m){float t=uT*.35;
 if(m<.5){float a=atan(q.y,q.x);float r=.3+.045*sin(a*3.+t*2.)+.03*sin(a*2.-t*1.7);return abs(length(q)-r);}
 if(m<1.5){float y=.17*sin(q.x*7.+t*2.4)+.08*sin(q.x*13.-t*1.6);float d=abs(q.y-y)/sqrt(1.+pow(1.19*cos(q.x*7.+t*2.4),2.));return max(d,abs(q.x)-.42);}
 float c=cos(t*.8),s=sin(t*.8);q=mat2(c,-s,s,c)*q;float d1=abs(length(q-vec2(.13,0.))-.24),d2=abs(length(q+vec2(.13,0.))-.24);float l=max(abs(q.x),abs(q.y)-.42);return min(min(d1,d2),l);}
void main(){vec2 uv=(gl_FragCoord.xy*2.-uR)/uR.y;
 vec3 ro=vec3(0.,0.,6.2),rd=normalize(vec3(uv-vec2(0.,mix(0.,.28,uTall)),-2.));
 vec3 src=mix(vec3(4.3,2.1,-2.6),vec3(1.5,2.9,-2.4),uTall);vec3 aim=mix(vec3(-2.6,-1.5,2.6),vec3(-.9,-2.4,2.8),uTall)+vec3(uC*vec2(1.3,.8),0.);
 vec3 f=normalize(aim-src),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
 vec3 hand=ro+normalize(vec3((uP.xy*2.-1.)*vec2(uR.x/uR.y,1.)-vec2(0.,mix(0.,.28,uTall)),-2.))*5.9;
 float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+fract(uT)*61.)*43758.5453);vec3 acc=vec3(0.);float T0=2.6,T1=10.4,dt=(T1-T0)/76.;
 for(int i=0;i<76;i++){vec3 p=ro+rd*(T0+(float(i)+j)*dt),v=p-src;float z=dot(v,f);if(z<.05)continue;vec2 q=vec2(dot(v,r),dot(v,u))/z;if(dot(q,q)>.4)continue;
  float d=mix(slide(q,uM),slide(q,mod(uM+1.,3.)),uH);float w=.0062+.003/z;float den=exp(-d*d/(w*w))*1.0+exp(-d*60.)*.022;
  // 手の影
  vec3 hv=hand-src;float hz=dot(hv,f);vec2 hq=vec2(dot(hv,r),dot(hv,u))/hz;float sh=mix(1.,smoothstep(.028,.06,length(q-hq)),uP.z*step(hz,z));
  float fog=.45+1.05*pow(noise(p*vec3(1.1,1.5,1.1)+vec3(uT*.12,-uT*.05,uT*.08)),2.)+.5*noise(p*3.7-vec3(uT*.2,0.,0.));// 光の膜の左・中・右で色を変える
  vec3 tint=mix(mix(uA,uB,smoothstep(-.32,-.02,q.x)),uD,smoothstep(.02,.32,q.x));acc+=tint*den*sh*fog*dt/(.35+z*z*.11);}
 vec3 v0=src-ro;float b=dot(v0,rd);float g=length(v0-rd*b);vec3 c=acc*2.2;c+=vec3(1.,.97,.9)*(.0022/(g*g+.0012)+.02/(g+.15)*.35);
 c+=vec3(.0022,.0025,.003)*(1.+noise(vec3(uv*1.4,uT*.06)));c=c/(1.+c*.62);c=pow(c,vec3(1./2.2));c+=(hash(vec3(gl_FragCoord.xy,uT))-.5)*.014;o=vec4(c,1.);}`;
export async function start(canvas,{touch,say}){
 const gl=context(canvas),{p,u}=program(gl,full,FS),vao=gl.createVertexArray();let m=0,h=0,time=0,go=false,c=[0,0],on=0,tall=0;const tint=[0,1,2].map(()=>[.94,.97,1]);
 say(touch?'触れると影ができ、光の形が変わります':'マウスが光をさえぎります\nクリックすると光の形が変わります');
 return {pixels:touch?6e5:1e6,resize(w,hh){gl.viewport(0,0,w,hh);tall=Math.max(0,Math.min(1,(hh/w-.7)/.8))},
  frame(t,dt,ptr){time+=dt;if(ptr.tap||time>10)go=true;if(go){h+=dt/3;if(h>=1){m=(m+1)%3;h=0;go=false;time=0}}
   const tx=Math.sin(t*.17),ty=Math.sin(t*.13+1),k=1-Math.exp(-dt*3);c[0]+=(tx-c[0])*k;c[1]+=(ty-c[1])*k;on+=((ptr.seen&&(!touch||ptr.down)?1:0)-on)*k;const e=h*h*(3-2*h);
   // 画面側が canvas.light に色（0〜255の3色）を入れると、光がその色に染まる
   canvas.light?.forEach((l,i)=>{const top=Math.max(...l,1);tint[i]=tint[i].map((v,j)=>v+((l[j]/top)**1.6*1.15+.1-v)*(1-Math.exp(-dt*2.5)))});
   gl.useProgram(p);['uA','uB','uD'].forEach((n,i)=>gl.uniform3f(u[n],...tint[i]));gl.bindVertexArray(vao);gl.uniform2f(u.uR,canvas.width,canvas.height);gl.uniform2f(u.uC,...c);gl.uniform1f(u.uT,t);gl.uniform1f(u.uTall,tall);gl.uniform1f(u.uM,m);gl.uniform1f(u.uH,e);gl.uniform3f(u.uP,ptr.x,1-ptr.y,on);gl.drawArrays(gl.TRIANGLES,0,3)},
  set(i){m=i;h=0},destroy(){release(gl)}};
}
