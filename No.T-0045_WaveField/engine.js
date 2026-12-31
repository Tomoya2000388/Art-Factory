// 2次元の波動方程式を差分で解く。波の重ね合わせ・反射・回折・屈折は、個別に描かず計算の結果として現れる。
// 状態は (変位, 1つ前の変位, 強さの時間平均, 0)。座標は画面の縦が -1〜1。
import {HEAD,LIB,rng} from '../No.0000_Home/studio/lab/lab.js?v=20261231-13';
const MAXS=48;
const STEP=HEAD+`out vec4 o;uniform sampler2D s,wall,emit;uniform ivec2 n;uniform int bound,kind,nSrc,plane,useEmit,pad;uniform float dx,dt,c,damp,slow,time,envK,emitS,planeX,planeS,srcR;uniform vec4 src[${MAXS}];uniform vec4 drop[8];uniform int nDrop;
ivec2 q;vec4 m;float solid(ivec2 p){return texelFetch(wall,p,0).r;}
float at(ivec2 d){ivec2 p=q+d;if(bound==2)p=(p+n)%n;else if(any(lessThan(p,ivec2(0)))||any(greaterThanEqual(p,n)))return bound==1?m.x:0.;if(kind<2&&solid(p)>.5)return kind==0?m.x:0.;return texelFetch(s,p,0).x;}
void main(){q=ivec2(gl_FragCoord.xy);m=texelFetch(s,q,0);float w=solid(q);if(kind<2&&w>.5){o=vec4(0);return;}
 float L=(4.*(at(ivec2(1,0))+at(ivec2(-1,0))+at(ivec2(0,1))+at(ivec2(0,-1)))+at(ivec2(1,1))+at(ivec2(-1,1))+at(ivec2(1,-1))+at(ivec2(-1,-1))-20.*m.x)/(6.*dx*dx);
 vec2 p=(vec2(q)+.5-vec2(n)*.5)*dx;float cc=kind==3?c*mix(1.,slow,w):c,g=damp+(kind==2?w*w*40.*c:0.);
 if(bound==0){vec2 e=vec2(pad)-min(vec2(q)+.5,vec2(n)-vec2(q)-.5);float k=max(max(e.x,e.y),0.)/float(pad);g+=k*k*k*30.*c;}
 float S=0.;for(int i=0;i<nSrc;i++){vec2 d=p-src[i].xy;S+=src[i].z*exp(-dot(d,d)/(srcR*srcR));}S*=4.*c*c/(3.14159265*srcR*srcR);
 if(plane>0){float d=p.x-planeX;S+=planeS*2.*c*exp(-d*d/(srcR*srcR))/(1.7724539*srcR);}
 if(useEmit>0)S+=texelFetch(emit,q,0).r*emitS;
 float v=(m.x-m.y)*(1.-g*dt/(1.+g*dt*.5)),u=m.x+v+dt*dt*(cc*cc*L+S);float a=0.;for(int i=0;i<nDrop;i++){vec2 d=p-drop[i].xy;a+=drop[i].z*(1.-dot(d,d)/(drop[i].w*drop[i].w))*exp(-dot(d,d)/(drop[i].w*drop[i].w));}
 u=clamp(u,-20.,20.);o=vec4(u+a,m.x+a,mix(m.z,u*u,envK),0);}`;
const PREP=HEAD+`out vec4 o;uniform sampler2D s,wall;uniform int pad,kind;uniform ivec2 n;uniform float dx;float f(ivec2 p,float me){p=clamp(p,ivec2(0),n-1);return kind<2&&texelFetch(wall,p,0).r>.5?me:texelFetch(s,p,0).x;}
void main(){ivec2 q=ivec2(gl_FragCoord.xy)+pad;vec4 m=texelFetch(s,q,0);o=vec4(m.x,(f(q+ivec2(1,0),m.x)-f(q-ivec2(1,0),m.x))*.5/dx,(f(q+ivec2(0,1),m.x)-f(q-ivec2(0,1),m.x))*.5/dx,sqrt(max(m.z,0.)*2.));}`;
const SAMPLE=`uniform sampler2D f,wall;uniform vec2 fn,wn;uniform float padF;
vec4 smp(vec2 p){p=p*fn-.5;vec2 i=floor(p),t=p-i,t2=t*t,t3=t2*t;vec2 a=(1.-3.*t+3.*t2-t3)/6.,b=(4.-6.*t2+3.*t3)/6.,c=(1.+3.*t+3.*t2-3.*t3)/6.,d=t3/6.;vec2 g=a+b,h=c+d,q=i-.5+b/g,r=i+1.5+d/h;
 return (texture(f,q/fn)*g.x+texture(f,vec2(r.x,q.y)/fn)*h.x)*g.y+(texture(f,vec2(q.x,r.y)/fn)*g.x+texture(f,r/fn)*h.x)*h.y;}
float block(vec2 p){return smoothstep(.35,.65,texture(wall,(p*fn+padF)/wn).r);}`;
const VIEW=HEAD+LIB+SAMPLE+`in vec2 uv;out vec4 o;uniform int mode,kind;uniform float gain,relief,gloss,lightAng,lineW,wallShow,res;uniform vec3 wallCol;
vec3 env(vec3 r){float y=r.y*.5+.5;vec3 c=mix(vec3(.02),vec3(.7),smoothstep(.35,.95,y));return c+vec3(1.9)*smoothstep(.93,.985,dot(r,normalize(vec3(cos(lightAng),sin(lightAng),.9))));}
void main(){vec4 w=smp(uv);float h=w.r*gain;vec2 g=w.gb*gain;vec4 r;
 if(mode==0){float a=1.-exp(-abs(h)*1.6);vec3 c=h>0.?pal(.5+.5*a):pal(.5-.5*a);r=vec4(c*a*1.35,a);}
 else if(mode==1)r=vec4(pal(.5+.5*tanh(h*1.3)),1);
 else if(mode==2){vec3 N=normalize(vec3(-g*relief*.12,1)),R=reflect(vec3(0,0,-1),N),e=env(R);vec3 b=pal(.45+.5*tanh(h*1.2));r=vec4(mix(b*.3,b,.5)*(.2+e*1.4)+e*e*gloss*.4+pal(1.)*pow(clamp(.5+.5*h,0.,1.5),5.)*.35,1);}
 else if(mode==3){float a=1.-exp(-w.a*gain*1.8);r=vec4(pal(a)*a*1.2,a);}
 else{float d=max(length(g),.4),px=2./res,k=0.;for(int i=0;i<3;i++){float v=.12+float(i)*.3,e=abs(h-v)/(d*px*lineW*1.6);k+=(exp(-e*e)+.15*exp(-e*.4))*(1.-.25*float(i))*smoothstep(.0,.5,length(g));}r=vec4(pal(clamp(.2+h,0.,1.))*k,min(k,1.));}
 float b=block(uv);if(kind<3)r*=1.-b;o=r+vec4(wallCol,1)*b*wallShow;}`;
const VERT=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D f,wall;uniform mat4 vp;uniform ivec2 g;uniform float height,ratio,gain,size,asp,jit,padF;uniform vec2 fn,wn;uniform int kind;`;
const MESHV=VERT+`out vec2 q;out vec3 wp;
void main(){int c=gl_VertexID/6,k=gl_VertexID%6;ivec2 d=ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);q=vec2(ivec2(c%g.x,c/g.x)+d)/vec2(g);float h=textureLod(f,q,0.).r;wp=vec3((q.x*2.-1.)*ratio,clamp(h*gain,-2.,2.)*height*.22,1.-q.y*2.);gl_Position=vp*vec4(wp,1);}`;
const MESHF=HEAD+LIB+SAMPLE+`in vec2 q;in vec3 wp;out vec4 o;uniform vec3 eye,wallCol;uniform float height,gain,gloss,lightAng,mesh,wallShow;uniform int kind;
void main(){vec4 w=texture(f,q);float b=block(q);vec2 g=w.gb*gain*height*.22;vec3 N=normalize(vec3(-g.x,1,g.y)),V=normalize(eye-wp),L=normalize(vec3(cos(lightAng),.8,-sin(lightAng)));if(dot(N,V)<0.)N=-N;vec3 c0=pal(.5+.5*tanh(w.r*gain*1.3));
 float d=max(dot(N,L),0.),fr=pow(1.-max(dot(N,V),0.),3.);vec3 c=c0*(.12+.9*d)+pow(max(dot(N,normalize(L+V)),0.),60.)*gloss*(.3+c0)+fr*c0*.7;float a=1.;
 if(mesh>0.){vec2 u=wp.xz*mesh*.5,e=(.5-abs(fract(u)-.5))/fwidth(u);float l=1.-smoothstep(.4,1.6,min(e.x,e.y));c=c*.18+c0*l*(.5+1.2*abs(w.r*gain)+.5*d);}
 if(kind<3){c=mix(c,wallCol*wallShow,b);}else c+=wallCol*wallShow*b*.5;vec2 e=min(q,1.-q);c*=smoothstep(0.,.02,min(e.x,e.y));o=vec4(c,1);}`;
const DOTV=VERT+`out vec2 q;out float vC;uint uh(uint x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
void main(){int k=gl_VertexID,i=gl_InstanceID;q=vec2(k==1||k==2||k==4?1:-1,k==2||k==4||k==5?1:-1);uint a=uh(uint(i)*2654435761U);vec2 r=vec2(float(a&65535U),float(a>>16))/65535.-.5;vec2 u=(vec2(i%g.x,i/g.x)+.5+r*jit)/vec2(g);u=clamp(u,.001,.999);float h=textureLod(f,u,0.).r*gain;
 if(kind<3&&textureLod(wall,(u*fn+padF)/wn,0.).r>.5){gl_Position=vec4(2,2,2,1);return;}
 vC=h;vec4 c=vp*vec4((u.x*2.-1.)*ratio,clamp(h,-2.,2.)*height*.22,1.-u.y*2.,1);c.xy+=q*size*(.6+min(abs(h),1.5)*.8)*vec2(asp,1);gl_Position=c;}`;
const DOTF=HEAD+LIB+`in vec2 q;in float vC;out vec4 o;uniform float alpha;void main(){float l=dot(q,q);if(l>1.)discard;float a=exp(-l*2.5)*alpha*(.22+min(abs(vC),1.5));o=vec4(pal(.5+.5*tanh(vC*1.6))*a,a);}`;

export function createEngine(lab){
 const {kit}=lab,{gl}=kit;let w=0,h=0,W=0,H=0,P=0,sim=null,view=null,wall=null,emit=null,time=0,swing=0,moved=0,paint=null,strokes=false,drops=[],rand=null,hand=null,prev=null;
 const three=p=>p.view==='mesh'||p.view==='dots',ratio=()=>lab.size[0]/lab.size[1],MODE={glow:0,color:1,liquid:2,energy:3,lines:4},KIND={hard:0,fixed:1,soak:2,slow:3},BOUND={absorb:0,reflect:1,wrap:2};
 function grid(p){const a=+p.res,b=Math.round(a*ratio()/2)*2,pad=p.bound==='absorb'?Math.round(a*.12):0;if(sim&&a===h&&b===w&&pad===P)return;sim?.free();view?.free();h=a;w=b;P=pad;W=w+2*P;H=h+2*P;sim=kit.pair(W,H,'rgba32f');view=kit.target(w,h,'rgba16f',{linear:true});
  const o=paint;paint=Object.assign(document.createElement('canvas'),{width:w,height:h});if(o&&strokes)paint.getContext('2d').drawImage(o,0,0,w,h)}
 // 障害物の形を描いて、計算用の面にする
 function obstacles(p){
  if(!sim)return;const c=Object.assign(document.createElement('canvas'),{width:W,height:H}),g=c.getContext('2d',{willReadFrequently:true}),u=h/2,X=x=>W/2+x*u,Y=y=>H/2-y*u,R=ratio(),x0=p.obstX,s=p.obstSize;g.fillStyle='#fff';
  const disc=(x,y,r)=>{g.beginPath();g.arc(X(x),Y(y),Math.max(1,r*u),0,7);g.fill()};
  if(p.obst==='slits'){const n=Math.round(p.slits),th=Math.max(.03,4/u);g.fillRect(X(x0-th/2),0,th*u,H);for(let i=0;i<n;i++){const y=(i-(n-1)/2)*p.slitGap;g.clearRect(X(x0-th/2)-1,Y(y+p.slitW/2),th*u+2,p.slitW*u)}}
  if(p.obst==='disc')disc(x0,0,s);if(p.obst==='wedge'){g.beginPath();g.moveTo(X(x0-s),Y(0));g.lineTo(X(x0+s*.7),Y(s));g.lineTo(X(x0+s*.7),Y(-s));g.fill()}
  if(p.obst==='pillars'){const n=Math.round(p.pillars),d=2/n;for(let j=-1;j<=n;j++)for(let i=0;i<n;i++)disc(x0-1+(i+.5)*d,-1+(j+.5+(i%2)*.5)*d,d*.5*s*1.6)}
  if(p.obst==='lens'){const r=s*1.5,t=r-Math.sqrt(r*r-s*s);g.beginPath();g.arc(X(x0-r+t),Y(0),r*u,-Math.asin(s/r),Math.asin(s/r));g.arc(X(x0+r-t),Y(0),r*u,Math.PI-Math.asin(s/r),Math.PI+Math.asin(s/r));g.fill()}
  if(p.obst==='ellipse'){g.fillRect(0,0,W,H);g.globalCompositeOperation='destination-out';g.beginPath();g.ellipse(X(0),Y(0),Math.min(R*.95,s*1.5)*u,s*u,0,0,7);g.fill();g.globalCompositeOperation='source-over'}
  if(p.obst==='maze'){const r=rng(p.seed+5),d=.25,t=.03;for(let y=-1;y<1;y+=d)for(let x=-R+.3;x<R;x+=d)if(r()<.38)r()<.5?g.fillRect(X(x),Y(y),d*u,t*u):g.fillRect(X(x),Y(y),t*u,d*u)}
  if(p.obst==='shape'){const m=lab.shapeCanvas('obstShape',w,h,{pad:.14});if(m)g.drawImage(m,P,P)}
  g.drawImage(paint,P,P);let d=g.getImageData(0,0,W,H).data;const a=new Uint8Array(W*H);
  if(p.obst==='shape'&&lab.images.obstShape){const f=lab.shapeField('obstShape',w,h,{pad:.14});if(f)for(let y=0;y<h;y++)for(let x=0;x<w;x++)d[((H-1-P-y)*W+x+P)*4+3]=f.data[y*w+x]*255}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)a[(H-1-y)*W+x]=d[(y*W+x)*4+3];
  if(p.wallUse!=='pass'){const m=lab.maskField(w,h);if(m)for(let y=0;y<h;y++)for(let x=0;x<w;x++)if((m[y*w+x]>.5)===(p.wallUse==='avoid'))a[(y+P)*W+x+P]=255}
  if(p.kind==='soak'){ // 縁をぼかすと、反射せずに吸い込まれる
   const r=Math.round(h*.02);for(let k=0;k<2;k++)for(const [n,m,sx,sy] of [[H,W,1,W],[W,H,W,1]])for(let j=0;j<n;j++){const line=new Float32Array(m);let q=0;for(let i=-r;i<m;i++){if(i+r<m)q+=a[j*sy+(i+r)*sx];if(i-r-1>=0)q-=a[j*sy+(i-r-1)*sx];if(i>=0)line[i]=q/(2*r+1)}for(let i=0;i<m;i++)a[j*sy+i*sx]=line[i]}}
  if(wall)gl.deleteTexture(wall);wall=kit.texture(W,H,'r8',{linear:true,data:a});
 }
 function emitter(p){
  if(emit)gl.deleteTexture(emit);emit=null;if(!sim||p.src!=='shape'&&p.src!=='window')return;const m=p.src==='window'?lab.maskField(w,h):lab.shapeField('srcShape',w,h,{pad:.12})?.data;if(!m)return;const d=new Uint8Array(W*H);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(m[i]>.5&&(m[i-1]<.5||m[i+1]<.5||m[i-w]<.5||m[i+w]<.5))d[(y+P)*W+x+P]=255}
  emit=kit.texture(W,H,'r8',{data:d});
 }
 function layout(p){ // 波源の場所と位相。位置は毎コマ計算して、動く波源にも対応する
  const n=['line','ring','random'].includes(p.src)?Math.min(MAXS,Math.round(p.count)):0,r=rng(p.seed+11),out=[],R=ratio(),a0=p.turn*Math.PI/180;
  for(let i=0;i<n;i++){let x,y,ph=(i-(n-1)/2)*p.phase*Math.PI/180;const e=[r(),r(),r(),r()];
   if(p.src==='line'){const k=(i-(n-1)/2)*p.gap;x=p.srcX+k*Math.cos(a0);y=p.srcY+k*Math.sin(a0)}else if(p.src==='ring'){const a=i/n*Math.PI*2+a0;x=p.srcX+Math.cos(a)*p.ringR;y=p.srcY+Math.sin(a)*p.ringR}else{x=(e[0]*2-1)*R*.8;y=(e[1]*2-1)*.8;ph+=e[2]*6.283}
   const q=p.moveR;if(p.move==='circle'){const a=moved/Math.max(.05,q)+i/n*6.283;x+=Math.cos(a)*q;y+=Math.sin(a)*q}else if(p.move==='swing'){x+=Math.sin(moved/Math.max(.05,q)+i)*q}else if(p.move==='drift'){const k=moved/Math.max(.05,q);x+=Math.sin(k*.83+e[2]*6.283)*q;y+=Math.cos(k*.61+e[3]*6.283)*q}
   out.push([x,y,ph,1+(e[3]-.5)*p.detune])}
  return out;
 }
 // 出し方の強さと、その増え方。増え方の分を引くと、短い波を出した後に水面が持ち上がったまま残らない
 // 続けて出すか、短いひとかたまりを一定の間隔・拍で出す
 function gate(p,t,frame,om){
  if(p.mode==='steady')return [Math.min(1,t/.25),0,swing/om];const T=p.mode==='beat'?60/lab.state.bpm*p.pulseBeats:p.pulseSec,u=p.mode==='beat'?(lab.run('bpm',frame)/60/p.pulseBeats%1)*T:(t%T+T)%T,len=p.waves*p.wave/p.speedC;return u<len?[Math.sin(Math.PI*u/len)**2,Math.PI/len*Math.sin(2*Math.PI*u/len),u]:[0,0,u];
 }
 const upload=()=>{for(const t of [sim.read,sim.write])kit.draw(kit.program(HEAD+'out vec4 o;void main(){o=vec4(0);}'),{},t,{clear:[0,0,0,0]})};
 return {
  get size(){return [w,h,P]},
  read(){const d=new Float32Array(W*H*4);gl.bindFramebuffer(gl.FRAMEBUFFER,sim.read.fbo);gl.readPixels(0,0,W,H,gl.RGBA,gl.FLOAT,d);return (x,y)=>{const i=Math.round(W/2-.5+x*h/2),j=Math.round(H/2-.5+y*h/2);return d[(j*W+i)*4]}},
  clearPaint(){strokes=false;paint?.getContext('2d').clearRect(0,0,w,h);obstacles(lab.live);lab.redraw()},
  reset(p){grid(p);strokes=false;hand=prev=null;swing=moved=0;paint?.getContext('2d').clearRect(0,0,w,h);obstacles(p);emitter(p);upload();time=0;rand=rng(p.seed);drops=[]},
  resize(){sim?.free();view?.free();sim=null},
  changed(k){if(!sim)return;if(['obst','obstX','obstSize','slits','slitGap','slitW','pillars','obstShape','building','wallUse','kind','*'].includes(k)&&h===+lab.live.res)obstacles(lab.live);if(['srcShape','building','src'].includes(k))emitter(lab.live)},
  pointer(type,q,p){
   if(type==='up'){hand=null;prev=null;return}const x=(q.x*2-1)*ratio(),y=q.y*2-1;
   if(p.pen==='wave'){hand=[x,y];if(type==='down')drops.push([x,y,p.touch*1.2,p.dropSize*1.2]);return}
   const g=paint.getContext('2d'),erase=p.pen==='erase'||q.button===2||q.shift;g.globalCompositeOperation=erase?'destination-out':'source-over';g.strokeStyle='#fff';g.lineCap='round';g.lineWidth=p.penW*h/2;const a=[q.x*w,(1-q.y)*h];g.beginPath();g.moveTo(...(prev||a));g.lineTo(a[0]+.01,a[1]);g.stroke();prev=a;strokes=true;obstacles(p);lab.redraw();
  },
  step(p,frame){
   const dx=2/h,cMax=p.kind==='slow'?Math.max(1,p.slow)*p.speedC:p.speedC,T=p.speed/30,n=Math.max(1,Math.ceil(T*cMax/(dx*.6))),dt=T/n,kind=KIND[p.kind];
   if(p.src==='rain'){let k=p.drops*p.speed/30;while(k>0){if(rand()<k)drops.push([(rand()*2-1)*ratio(),rand()*2-1,.9*(.5+rand()),p.dropSize*(.7+rand()*.6)]);k--}}
   if(hand&&frame%3===0)drops.push([hand[0],hand[1],p.touch*.35,p.dropSize]);
   const lam=Math.max(p.wave,dx*7),om=2*Math.PI*p.speedC/lam,srcR=Math.max(dx*1.6,lam*.12);
   for(let i=0;i<n;i++){
    time+=dt;swing+=om*dt;moved+=p.moveV*p.speedC*dt;const [amp,rise,u]=gate(p,time,frame,om),osc=x=>amp*Math.sin(x)-rise*Math.cos(x)/om,list=layout(p),norm=1/Math.sqrt(Math.max(1,list.length)),a=new Float32Array(MAXS*4),d=new Float32Array(32),now=i?[]:drops.splice(0,8);
    list.forEach(([x,y,ph,f],j)=>a.set([x,y,p.power*1.84*norm*osc(om*f*u-ph)],j*4));now.forEach((v,j)=>d.set(v,j*4));
    kit.draw(kit.program(STEP),{s:sim.read.tex,wall,emit,n:[W,H],bound:BOUND[p.bound],kind,nSrc:list.length,src:a,plane:p.src==='plane',planeX:-ratio()*.97,planeS:p.power*om*.9*osc(om*u),useEmit:!!emit,emitS:emit?p.power*p.speedC*om*.6*osc(om*u)/dx:0,pad:Math.max(P,1),dx,dt,c:p.speedC,damp:p.damp*1.5,slow:p.slow,srcR,envK:1-Math.exp(-dt/Math.max(.05,p.trailE)),drop:d,nDrop:now.length},sim.write);sim.swap();
   }
  },
  scene:p=>p.view==='mesh'?{depth:true,samples:4}:{},
  render(to,p){
   const c=three(p)?lab.matrices():null,wc=lab.colors([p.wallColor]).slice(0,3),u={...lab.common(),f:view.tex,wall,fn:[w,h],wn:[W,H],padF:P,ratio:ratio(),gain:p.gainV,gloss:p.gloss,lightAng:p.light*Math.PI/180,wallShow:p.wallShow,wallCol:wc,kind:KIND[p.kind],height:p.height};
   kit.draw(kit.program(PREP),{s:sim.read.tex,wall,pad:P,n:[W,H],dx:2/h,kind:KIND[p.kind]},view);
   if(p.view==='mesh'){const g=[Math.round(320*Math.min(2,ratio())),320];kit.draw(kit.program(MESHF,MESHV),{...u,vp:c.vp,eye:c.eye,g,mesh:p.mesh},to,{count:g[0]*g[1]*6,clear:[0,0,0,0],depth:true});return}
   if(p.view==='dots'){const n=Math.round(p.dotRows),g=[Math.round(n*ratio()),n];kit.draw(kit.program(DOTF,DOTV),{...u,vp:c.vp,g,jit:p.jit,size:p.size*.009*lab.state.cam.dist*.5,asp:to.h/to.w,alpha:p.alpha*3},to,{count:6,instances:g[0]*g[1],clear:[0,0,0,0],blend:'add'});return}
   kit.draw(kit.program(VIEW),{...u,mode:MODE[p.view],relief:p.relief,lineW:p.lineW,res:to.h},to,{clear:[0,0,0,0]});
  }
 };
}
