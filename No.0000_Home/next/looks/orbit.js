// 案3 軌道：微分方程式の解の軌道を、そのまま光の線にする。数式ごとに形が移り変わる。
import {context,program,release} from '../gl.js';
const sys=[
 {name:'Aizawa',eq:'dx = (z−0.7)x − 3.5y\ndy = 3.5x + (z−0.7)y\ndz = 0.6 + 0.95z − z³/3 − (x²+y²)(1+0.25z) + 0.1zx³',dt:.012,s:.62,c:[0,0,.6],p:[.1,0,0],f:(x,y,z)=>[(z-.7)*x-3.5*y,3.5*x+(z-.7)*y,.6+.95*z-z*z*z/3-(x*x+y*y)*(1+.25*z)+.1*z*x*x*x]},
 {name:'Lorenz',eq:'dx = 10(y−x)\ndy = x(28−z) − y\ndz = xy − 8z/3',dt:.005,s:.038,c:[0,0,25],p:[1,1,20],f:(x,y,z)=>[10*(y-x),x*(28-z)-y,x*y-8/3*z]},
 {name:'Thomas',eq:'dx = sin y − 0.19x\ndy = sin z − 0.19y\ndz = sin x − 0.19z',dt:.05,s:.24,c:[0,0,0],p:[1,.2,0],f:(x,y,z)=>[Math.sin(y)-.19*x,Math.sin(z)-.19*y,Math.sin(x)-.19*z]},
 {name:'Halvorsen',eq:'dx = −1.4x − 4y − 4z − y²\ndy = −1.4y − 4z − 4x − z²\ndz = −1.4z − 4x − 4y − x²',dt:.0045,s:.085,c:[-3,-3,-3],p:[-1.5,-1.5,1],f:(x,y,z)=>[-1.4*x-4*y-4*z-y*y,-1.4*y-4*z-4*x-z*z,-1.4*z-4*x-4*y-x*x]}
];
function solve({dt,s,c,p,f},n){
 const out=new Float32Array(n*3);let [x,y,z]=p;
 for(let i=-1500;i<n;i++){const a=f(x,y,z),b=f(x+a[0]*dt/2,y+a[1]*dt/2,z+a[2]*dt/2),d=f(x+b[0]*dt/2,y+b[1]*dt/2,z+b[2]*dt/2),e=f(x+d[0]*dt,y+d[1]*dt,z+d[2]*dt);
  x+=(a[0]+2*b[0]+2*d[0]+e[0])*dt/6;y+=(a[1]+2*b[1]+2*d[1]+e[1])*dt/6;z+=(a[2]+2*b[2]+2*d[2]+e[2])*dt/6;
  if(i>=0){out[i*3]=(x-c[0])*s;out[i*3+1]=(z-c[2])*s;out[i*3+2]=(y-c[1])*s}}
 return out;
}
const VS=`layout(location=0) in vec3 a;layout(location=1) in vec3 b;uniform mat3 uV;uniform vec2 uC,uPtr;uniform float uA,uM,uT,uN,uS,uZ,uHit;out float vB;out float vW;
float h(float n){return fract(sin(n*12.9898)*43758.547);}
void main(){float id=float(gl_VertexID),r=h(id);float m=clamp(uM*1.8-float(gl_VertexID)/uN*.8,0.,1.);m=m*m*(3.-2.*m);
 vec3 p=mix(a,b,m);p+=(vec3(h(id+1.),h(id+2.),h(id+3.))-.5)*(sin(m*3.14159)*.35+.004+step(.93,r)*.05);
 p=uV*p;float d=3.4-p.z;vec2 q=p.xy*uZ*3.4/d;q.x/=uA;q+=uC;
 vec2 e=q-uPtr;e.x*=uA;float k=exp(-dot(e,e)*22.)*uHit;vec2 sw=vec2(-e.y,e.x)*1.1+e*.6;sw.x/=uA;q+=sw*k;
 float blur=abs(d-3.2);float size=uS*(1.05+blur*blur*2.6)*3.4/d;gl_PointSize=clamp(size,1.,14.*uS);gl_Position=vec4(q,0.,1.);
 float pulse=pow(fract(id/2600.-uT*.22),14.);vW=pulse;vB=(.16+pulse*1.5)/(1.+blur*blur*9.)*clamp(1.8-d*.32,.15,1.3)*(1.+k*1.4);}`;
const FS=`in float vB;in float vW;uniform float uG;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float a=smoothstep(1.,.1,dot(p,p));vec3 c=mix(vec3(.62,.72,.80),vec3(1.,.93,.82),clamp(vW*1.6,0.,1.));o=vec4(c*a*vB*uG,1.);}`;
export async function start(canvas,{touch,say}){
 const gl=context(canvas),N=touch?70000:150000,{p,u}=program(gl,VS,FS);
 const bufs=sys.map(s=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,solve(s,N),gl.STATIC_DRAW);return b});
 const vaos=sys.map((_,i)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);[i,(i+1)%sys.length].forEach((k,l)=>{gl.bindBuffer(gl.ARRAY_BUFFER,bufs[k]);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0)});return v});
 let cur=0,m=0,time=0,yaw=.4,pitch=.25,vy=0,vp=0,s=1,hit=0;
 const label=i=>say(`${sys[i].name} attractor\n${sys[i].eq}`);label(0);
 return {pixels:3e6,resize(w,h,k){gl.viewport(0,0,w,h);s=k},
  frame(t,dt,ptr){
   time+=dt;if(ptr.down){vy=ptr.dx*7/Math.max(dt,.008)*.016;vp=ptr.dy*5/Math.max(dt,.008)*.016}else{const k=Math.exp(-dt*2);vy*=k;vp*=k}
   yaw+=vy+dt*.11;pitch=Math.max(-1.2,Math.min(1.2,pitch+vp));
   if(time>11){const was=m;m=Math.min(1,m+dt/4.5);if(was<.4&&m>=.4)label((cur+1)%sys.length);if(m>=1){cur=(cur+1)%sys.length;m=0;time=0}}
   hit+=((ptr.seen&&!ptr.down?1:0)-hit)*(1-Math.exp(-dt*3));
   const A=canvas.width/canvas.height,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),tall=A<1;
   gl.clearColor(.030,.034,.039,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(vaos[cur]);
   gl.uniformMatrix3fv(u.uV,false,[cy,sp*sy,-cp*sy,0,cp,sp,sy,-sp*cy,cp*cy]);
   gl.uniform1f(u.uA,A);gl.uniform1f(u.uM,m);gl.uniform1f(u.uT,t);gl.uniform1f(u.uN,N);gl.uniform1f(u.uS,Math.max(1.35,s*1.35));gl.uniform1f(u.uZ,tall?A*.95:.98);gl.uniform1f(u.uHit,hit);gl.uniform1f(u.uG,touch?1.5:1.25);
   gl.uniform2f(u.uC,tall?0:.24,tall?.36:.06);gl.uniform2f(u.uPtr,ptr.x*2-1,1-ptr.y*2);gl.drawArrays(gl.POINTS,0,N)},
  set(i,mm){cur=i;m=mm||0;time=mm?12:0;label(i)},
  destroy(){release(gl)}};
}
