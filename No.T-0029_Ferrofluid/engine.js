// 磁性流体。とげの並びは、実際の磁性流体の「ローゼンツワイク不安定性」と同じ対称性をもつSwift–Hohenberg方程式で自然に作る
import {rng,distanceField,lin} from './gl.js?v=20261231-12';
const TAU=Math.PI*2,MAXP=8;
const FIELD=`uniform vec4 poles[${MAXP}];uniform int np;uniform float reach,strength;
float field(vec2 p){float s=0.;for(int i=0;i<np;i++){vec2 d=p-poles[i].xy;s+=poles[i].w*pow(1.+dot(d,d)/(reach*reach),-1.5);}return s*strength;}`;
const REGION=`uniform int region;uniform sampler2D shape;uniform vec2 ext;
float inside(vec2 p,float f){if(region==0)return 1.;if(region==1){vec2 b=abs(p)/plane;return smoothstep(.1,.42,f)*smoothstep(1.,.86,max(b.x,b.y));}float d=texture(shape,p/ext*.5+.5).r;return smoothstep(.0,-.05,d);}`;
// u_t = r u - (1+∇²)²u + g u² - u³ 。rは磁場の強さで決まり、しきい値を超えた所だけとげが育つ
const LAP=`in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 px;uniform float idx2;
void main(){vec4 c=texture(src,uv);float u=c.r;
float l=(texture(src,uv+vec2(px.x,0)).r+texture(src,uv-vec2(px.x,0)).r+texture(src,uv+vec2(0,px.y)).r+texture(src,uv-vec2(0,px.y)).r)*.6667+(texture(src,uv+px).r+texture(src,uv-px).r+texture(src,uv+vec2(px.x,-px.y)).r+texture(src,uv+vec2(-px.x,px.y)).r)*.16667-u*3.3333;
o=vec4(u,u+l*idx2,c.b,1);}`;
const STEP=`in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 px;uniform float idx2,dt,g,jitter;uniform vec2 plane;${FIELD}${REGION}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec4 c=texture(src,uv);float u=c.r,v=c.g;
float l=(texture(src,uv+vec2(px.x,0)).g+texture(src,uv-vec2(px.x,0)).g+texture(src,uv+vec2(0,px.y)).g+texture(src,uv-vec2(0,px.y)).g)*.6667+(texture(src,uv+px).g+texture(src,uv-px).g+texture(src,uv+vec2(px.x,-px.y)).g+texture(src,uv+vec2(-px.x,px.y)).g)*.16667-v*3.3333;
vec2 p=(uv*2.-1.)*plane;float f=field(p),i=inside(p,f),r=mix(-1.2,.34,smoothstep(.12,.6,f)*i);
float n=(hash(gl_FragCoord.xy+jitter*17.)-.5)*.02;
u+=dt*(r*u-(v+l*idx2)+g*u*u-u*u*u+n);o=vec4(clamp(u,-2.,3.),0,mix(c.b,clamp(u,-1.,3.),.02),1);}`;
const SURF=`uniform sampler2D sim;uniform vec2 plane,simPx;uniform float spike,swell,sharp,lean,time,wobble;uniform int ball;uniform float count,sphereR;uniform vec4 dirs[${MAXP}];
${FIELD}${REGION}
float cubic(vec2 q){vec2 s=1./simPx,t=q*s-.5,i=floor(t),f=t-i;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3;
 vec2 g0=w0+w1,g1=w2+w3,h0=(i-.5+w1/g0)*simPx,h1=(i+1.5+w3/g1)*simPx;
 return g0.y*(g0.x*textureLod(sim,vec2(h0.x,h0.y),0.).r+g1.x*textureLod(sim,vec2(h1.x,h0.y),0.).r)+g1.y*(g0.x*textureLod(sim,vec2(h0.x,h1.y),0.).r+g1.x*textureLod(sim,vec2(h1.x,h1.y),0.).r);}
const float PHI=1.6180339887,PI=3.14159265;
vec4 nearest(vec3 p,float n){float ph=min(atan(p.y,p.x),PI),c=p.z,k=max(2.,floor(log(n*PI*2.2360680*max(1e-4,1.-c*c))/log(PHI+1.))),Fk=pow(PHI,k)/2.2360680;
 vec2 F=vec2(round(Fk),round(Fk*PHI)),ka=2.*F/n,kb=2.*PI*(fract((F+1.)*(PHI-1.))-(PHI-1.));mat2 iB=mat2(ka.y,-ka.x,kb.y,-kb.x)/(ka.y*kb.x-ka.x*kb.y);
 vec2 q=floor(iB*vec2(ph,c-(1.-1./n)));float best=8.;vec3 b=p;
 for(int s=0;s<4;s++){vec2 e=vec2(s&1,s>>1);float z=(1.-1./n)-dot(ka,e+q);z=clamp(z,-1.,1.)*2.-z;float i=floor(n*.5-z*n*.5),a=2.*PI*fract(i*(PHI-1.));z=1.-(2.*i+1.)/n;float r=sqrt(max(0.,1.-z*z));vec3 v=vec3(cos(a)*r,sin(a)*r,z);float d=dot(v-p,v-p);if(d<best){best=d;b=v;}}
 return vec4(b,sqrt(best));}
// 面の上の点(q)から、立体の位置を求める。wは高さ（0〜1ほど）
vec4 surface(vec3 q){
 if(ball==1){
  vec3 n=normalize(q);vec4 b=nearest(n,count);float f=0.,fs=0.;for(int i=0;i<np;i++){float a=1.-dot(b.xyz,dirs[i].xyz),c=1.-dot(n,dirs[i].xyz);f+=dirs[i].w*exp(-a*1.5/(reach*reach+.05));fs+=dirs[i].w*exp(-c*1.5/(reach*reach+.05));}
  f*=strength;fs*=strength;float R=3.6/sqrt(count),x=clamp(1.-b.w/(R*.62),0.,1.),h=pow(x*x*(3.-2.*x),mix(.8,2.2,sharp))*smoothstep(.1,.55,f);
  float wob=wobble*(sin(n.x*3.+time)+sin(n.y*4.-time)+sin(n.z*3.5+time))*.03;
  return vec4(n*(sphereR+wob+fs*swell*.25)+mix(n,b.xyz,h*.6)*h*spike*(.5+f*.55)*1.1,h);
 }
 vec2 p=q.xy;float f=field(p),i=inside(p,f),u=cubic(p/plane*.5+.5),h=pow(clamp((u+.42)/1.75,0.,1.6),mix(.9,2.8,sharp))*smoothstep(.05,.5,f);
 vec2 g=vec2(0);for(int k=0;k<np;k++){vec2 d=p-poles[k].xy;g-=poles[k].w*d*pow(1.+dot(d,d)/(reach*reach),-2.5)/reach;}
 float wv=wobble*(sin(p.x*5.+time)+sin(p.y*6.-time)+sin((p.x+p.y)*4.+time))*.006;
 float base=(f*swell*.35+wv)*i,e=region==0?0.:-.1*(1.-i);float z=base+e+h*spike*(.35+.65*f)*.34*i;
 return vec4(vec3(p+g*lean*h*spike*.32*i,z),h*i);
}`;
const VS=SURF+`in vec3 pos;uniform mat4 vp;uniform vec2 grid;out vec3 q,w;out float hgt;
void main(){q=ball==1?pos:vec3((pos.xy*2.-1.)*plane,0.);vec4 s=surface(q);w=s.xyz;hgt=s.w;gl_Position=vp*vec4(w,1);}`;
const FS=SURF+`in vec3 q,w;in float hgt;out vec4 o;uniform vec3 eye,body,cA,cB,cC;uniform float shine,rough,film,envTurn,bodyMix;uniform int envType,mode;
float box(vec3 d,vec3 c,vec3 u,vec2 s){float z=dot(d,c);if(z<=0.)return 0.;vec3 v=normalize(cross(c,u));u=cross(v,c);vec2 k=vec2(dot(d,v),dot(d,u))/z;float e=.02+rough*.6;vec2 a=smoothstep(s+e,s-e*.6,abs(k));return a.x*a.y;}
vec3 env(vec3 d){float c=cos(envTurn),s=sin(envTurn);d.xz=mat2(c,-s,s,c)*d.xz;vec3 r;
 if(envType==0){float z=atan(d.y,d.x),l=length(d.xy),w=.05+rough*.5;r=vec3(.02)+vec3(.10,.115,.14)*l*l;r+=vec3(1.,.98,.95)*3.4*smoothstep(.34+w,.34-w,abs(z-2.2))*smoothstep(.25-w,.4+w,l);r+=vec3(.8,.9,1.)*2.2*smoothstep(.16+w,.16-w,abs(z-.35))*smoothstep(.3-w,.45+w,l);r+=vec3(.85,.9,1.)*1.1*smoothstep(.12+w,.12-w,abs(z+1.9))*smoothstep(.4-w,.55+w,l);r+=vec3(1.)*2.*box(d,normalize(vec3(-.15,.25,1.)),vec3(0,1,0),vec2(.09,.05));}
 else{r=cA*.06;r+=cA*4.*box(d,normalize(vec3(-1.,.35,.45)),vec3(0,1,0),vec2(.3,1.2));r+=cB*4.*box(d,normalize(vec3(1.,.1,.45)),vec3(0,1,0),vec2(.3,1.2));r+=cC*3.5*box(d,normalize(vec3(.1,1.,.3)),vec3(1,0,0),vec2(.25,1.2));r+=mix(cA,cB,.5+.5*d.x)*.5*exp(-abs(d.y)*4.);}
 return r;}
void main(){
 float a=1.;if(ball==0){float f=field(q.xy),i=inside(q.xy,f);if(region!=0){float e=fwidth(i)+1e-4;a=clamp((i-.35)/e+.5,0.,1.);if(a<=0.)discard;}}
 if(mode==1){float v=ball==1?clamp((length(w)-sphereR*.8)/(spike*1.3+.2),0.,1.):clamp(w.z/(.34*spike+.35*swell+.02),0.,1.);o=vec4(vec3(v)*a,a);return;}
 vec3 A,B;float e=ball==1?.004:.0025*plane.y;
 if(ball==1){vec3 n=normalize(q),t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);A=surface(n+t*e).xyz-surface(n-t*e).xyz;B=surface(n+b*e).xyz-surface(n-b*e).xyz;}
 else{A=surface(q+vec3(e,0,0)).xyz-surface(q-vec3(e,0,0)).xyz;B=surface(q+vec3(0,e,0)).xyz-surface(q-vec3(0,e,0)).xyz;}
 vec3 n=normalize(cross(A,B)),v=normalize(eye-w);if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.02);
 float c=clamp(dot(n,v),0.,1.),F=mix(.06,1.,pow(1.-c,4.))*shine;vec3 r=reflect(-v,n),L=env(r);
 float ao=mix(.35,1.,clamp(hgt*1.6+.25,0.,1.));
 vec3 col=body*(.04+.5*pow(max(dot(n,normalize(vec3(-.4,.8,.6))),0.),2.))*bodyMix+L*(F+.34*shine)*ao;
 if(film>0.){float d=film*(500.+300.*c+hgt*300.);vec3 p=6.28318*2.8*d*sqrt(1.-(1.-c*c)/1.96)/vec3(640.,540.,450.);col*=mix(vec3(1),(.5-.5*cos(p))*1.8,min(1.,film));}
 o=vec4(col*a,a);
}`;
export function createEngine(G,api){
 const {gl}=G,lap=G.program(LAP),stp=G.program(STEP),show=G.program(FS,VS);
 let sim=null,simKey='',mesh=null,meshKey='',ms=null,shape=null,shapeKey='';
 function meshOf(ball,asp){
  const k=ball?'ball':'plane'+asp.toFixed(2);if(k===meshKey)return;meshKey=k;if(mesh){gl.deleteVertexArray(mesh.vao);gl.deleteBuffer(mesh.a);gl.deleteBuffer(mesh.b)}
  const nx=ball?720:Math.round(Math.min(1100,520*asp)),ny=ball?360:520,p=new Float32Array((nx+1)*(ny+1)*3),id=new Uint32Array(nx*ny*6);let o=0;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){if(ball){const t=j/ny*Math.PI,f=i/nx*TAU;p[o++]=Math.sin(t)*Math.cos(f);p[o++]=Math.cos(t);p[o++]=Math.sin(t)*Math.sin(f)}else{p[o++]=i/nx;p[o++]=j/ny;p[o++]=0}}
  o=0;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;id[o++]=a;id[o++]=a+1;id[o++]=b;id[o++]=b;id[o++]=a+1;id[o++]=b+1}
  const vao=gl.createVertexArray(),a=gl.createBuffer(),b=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,a);gl.bufferData(gl.ARRAY_BUFFER,p,gl.STATIC_DRAW);
  const l=gl.getAttribLocation(show.p,'pos');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,id,gl.STATIC_DRAW);gl.bindVertexArray(null);mesh={vao,a,b,n:id.length};
 }
 const asp=()=>api.size[0]/api.size[1],region=s=>({fill:0,puddle:1,text:2,wall:2})[s.region];
 function setShape(s){
  const A=asp(),wall=s.region==='wall',b=api.building,k=region(s)!==2?'none':(wall?'b'+(b?.version||0):'t'+api.shape?.version)+A;if(k===shapeKey)return;shapeKey=k;
  const w=640,h=Math.round(640/A),d=new Float32Array(w*h).fill(-1);
  if(k!=='none'){
   if(wall&&b){const a=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)a[y*w+x]=b.wall[Math.floor((y+.5)/h*b.h)*b.w+Math.floor((x+.5)/w*b.w)];const q=distanceField(a,w,h);for(let i=0;i<w*h;i++)d[i]=q[i]*2/h}
   else if(!wall){const S=api.shape,z=Math.max(S.w/w*Math.max(1,A/1.7778),S.h/h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=Math.round((x-w/2)*z+S.w/2),Y=Math.round((y-h/2)*z+S.h/2);d[y*w+x]=X<0||Y<0||X>=S.w||Y>=S.h?.3:S.sdf[Y*S.w+X]/z*2/h}}
  }
  const up=new Float32Array(w*h);for(let y=0;y<h;y++)up.set(d.subarray(y*w,(y+1)*w),(h-1-y)*w);if(shape)gl.deleteTexture(shape.tex);shape=G.texture(w,h,{fmt:G.linear32?'r32f':'r16f',data:up});
 }
 // 磁極の位置。1回の長さの中で決まった回数だけ動く
 function poles(s,frame){
  const A=asp(),t=frame/30*s.moveSpeed,r=rng(s.seed),pl=new Float32Array(MAXP*4),dr=new Float32Array(MAXP*4),pulse=api.pulse(frame),n=Math.min(MAXP,s.poles.length);
  for(let i=0;i<n;i++){
   const [X,Y]=s.poles[i];let x=(X/api.size[0]*2-1)*A,y=1-Y/api.size[1]*2;const a=r()*TAU,b=r()*TAU,m=s.moveAmt;let w=1-s.breath*(.5+.5*Math.sin(t*2.1+a*1.7));
   if(s.move==='orbit'){x+=Math.cos(t+a)*m;y+=Math.sin(t+a)*m*.8}else if(s.move==='wander'){x+=(Math.sin(t*.9+a)+Math.sin(t*1.7+b)*.6)*m*.8;y+=(Math.cos(t*.8+b)+Math.sin(t*1.5+a)*.6)*m*.6}else if(s.move==='sweep')x+=Math.sin(t+(n>1?i/n*Math.PI:0))*m*1.6;
   else if(s.move==='blink')w*=Math.max(0,Math.sin(t*1.6+i/n*TAU))**.7;
   w*=1+pulse*1.6;pl.set([x,y,0,w],i*4);
   const px=x/A*1.2,py=y*1.1,q=Math.hypot(px,py,1);let dx=px/q,dy=py/q,dz=1/q;if(s.move==='orbit'||s.move==='wander'){const c=Math.cos(t*.7+a*(i?1:0)),e=Math.sin(t*.7+a*(i?1:0));[dx,dz]=[dx*c+dz*e,dz*c-dx*e]}dr.set([dx,dy,dz,w],i*4);
  }
  return {np:n,poles:pl,dirs:dr};
 }
 const common=(s,f)=>({...poles(s,f),reach:s.reach,strength:s.strength,region:region(s),shape,ext:[asp(),1]});
 const plane=s=>region(s)<2?[asp()*1.35,1.35]:[asp()*1.05,1.05];
 function advance(s,frame,n){
  const P=plane(s),u=common(s,frame),px=[1/sim.read.w,1/sim.read.h],idx2=1/(.7*.7);
  for(let i=0;i<n;i++){G.pass(lap,sim.write,{src:sim.read,px,idx2});sim.swap();G.pass(stp,sim.write,{...u,src:sim.read,px,idx2,dt:.0085,g:1.35,jitter:frame%97+i*.31,plane:P});sim.swap()}
 }
 return {
  reset(s){
   setShape(s);if(s.form==='ball')return;const P=plane(s),w=Math.round(s.density*9*P[0]/asp()),h=Math.max(16,Math.round(w*P[1]/P[0])),k=w+'x'+h;
   if(k!==simKey){sim?.free();sim=G.pair(w,h,{fmt:G.full&&G.linear32?'rgba32f':'rgba16f'});simKey=k}
   const r=rng(s.seed),d=new Float32Array(w*h*4);for(let i=0;i<w*h;i++)d[i*4]=(r()-.5)*.25;const t=G.texture(w,h,{fmt:'rgba32f',data:d,filter:'nearest'});
   for(let k=0;k<2;k++){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sim.read.fb)}G.pass(copy(),sim.read,{src:t});gl.deleteTexture(t.tex);
   if(s.warm)for(let i=0;i<60;i++)advance(s,0,16);
  },
  step(s,frame){if(s.form!=='ball')advance(s,frame,Math.round(s.speed))},
  render(s,{frame,target,w,h,output}){
   setShape(s);const A=asp(),ball=s.form==='ball';meshOf(ball,A);const cam=api.view(frame),pal=s.colors.map(lin),at=i=>pal[i%pal.length];
   if(!ms||ms.w!==w||ms.h!==h){ms?.free();ms=G.msaa(w,h)}G.clear(ms);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
   G.use(show,{...common(s,frame),sim:sim?sim.read:shape,simPx:sim?[1/sim.read.w,1/sim.read.h]:[1,1],plane:plane(s),spike:s.spike*(ball?26/Math.max(16,s.density):Math.min(1.7,34/s.density)),swell:s.swell,sharp:s.sharp,lean:s.lean,time:frame/30*2,wobble:s.wobble,ball:ball?1:0,count:Math.round(s.density*s.density*.16),sphereR:.75,vp:cam.vp,eye:cam.eye,body:lin(s.body),bodyMix:1,cA:at(0),cB:at(1),cC:at(2),shine:s.shine,rough:s.rough,film:s.film,envTurn:s.envTurn*Math.PI/180,envType:s.env==='studio'?0:1,mode:output==='height'?1:0});
   gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.n,gl.UNSIGNED_INT,0);gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);ms.resolve(target);
  }};
 function copy(){return copy.p??=G.program('in vec2 uv;out vec4 o;uniform sampler2D src;void main(){o=texture(src,uv);}')}
}
