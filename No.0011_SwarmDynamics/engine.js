// 群れの計算と描画。1羽ずつが、近くの仲間だけを見て分離・整列・結合の3つの規則で動く（Boidsモデル）。
import {HEAD,LIB,rng} from '../No.0000_Home/studio/lab/lab.js?v=20261229-1';
import {TW,rows,GRID_GLSL,createGrid,createRibbons,samplePoints} from '../No.0000_Home/studio/lab/particles.js?v=20261229-1';

const STEP=HEAD+GRID_GLSL+LIB+`
layout(location=0) out vec4 oP;layout(location=1) out vec4 oV;
uniform sampler2D pos,vel,goal,sdf;uniform int N,nPred,nObs,nFlock,edge,hasSdf,hasGoal,predShape;uniform vec3 ext;uniform float R,rs,wSep,wAli,wCoh,wGoal,wFlock,wNoise,wFlee,wAvoid,wTurn,vmin,vmax,dt,uTime,gather,noiseScale,ratio,agile;uniform vec4 pred[5],obs[6];uniform vec3 flock[8];
void main(){int id=int(gl_FragCoord.x)+int(gl_FragCoord.y)*1024;if(id>=N){oP=vec4(0,0,-99,0);oV=vec4(0);return;}
 vec4 P=texelFetch(pos,pid(id),0),V=texelFetch(vel,pid(id),0);vec3 p=P.xyz,v=V.xyz,sep=vec3(0),ali=vec3(0),coh=vec3(0);float n=0.,ns=0.;
 ivec3 c=gCellOf(p);vec3 dir=normalize(v+1e-5);
 for(int z=(gDim.z>1?-1:0);z<=(gDim.z>1?1:0);z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)for(int k=0;k<gK;k++){
  int j=gGet(c+ivec3(x,y,z),k);if(j<0)break;if(j==id)continue;vec3 d=gDelta(texelFetch(pos,pid(j),0).xyz-p);float l=length(d);if(l>R||l<1e-6)continue;
  if(dot(d,dir)<-.75*l)continue; // 真後ろは見えない
  float w=1.-l/R;ali+=texelFetch(vel,pid(j),0).xyz*w;coh+=d*w;n+=w;if(l<rs){sep-=d/l*(1.-l/rs);ns+=1.;}}
 vec3 a=vec3(0);float g=hasGoal>0?gather:0.,free=1.-g*.85;
 if(n>0.){a+=(ali/n-v)*wAli*free;a+=coh/n/R*wCoh*free;}a+=sep*wSep*(1.-.75*g);
 a+=curl3(p*noiseScale+vec3(0,uTime*.15,float(nFlock>1?id%nFlock:0)*7.))*wNoise*free;
 if(nFlock>0){vec3 d=flock[id%nFlock]-p;a+=d*wFlock*free*(1.+.5*length(d));}
 a+=vec3(0,0,-p.z)*.25*free;
 for(int i=0;i<nPred;i++){vec3 d=p-pred[i].xyz;float l=length(d);float r=pred[i].w;if(l<r)a+=(d/max(l,1e-4)+cross(d/max(l,1e-4),vec3(0,.35,.2)))*wFlee*pow(1.-l/r,1.5)*(1.-g*.5);}
 for(int i=0;i<nObs;i++){vec3 d=p-obs[i].xyz;float l=length(d),r=obs[i].w,k=l-r;if(k<R*2.){vec3 q=d/max(l,1e-4);float into=max(-dot(v,q),0.);a+=q*wAvoid*pow(1.-max(k,0.)/(R*2.),2.)*(1.+into*2.);if(k<0.){p+=q*(-k)*.5;v+=q*into*.6;}}}
 if(hasSdf>0){vec2 q=vec2(p.x/ratio,p.y)*.5+.5;vec3 s=texture(sdf,q).rgb;if(s.r<R*1.6){float into=max(-dot(v.xy,s.gb),0.);a.xy+=s.gb*wAvoid*pow(1.-clamp(s.r,0.,R*1.6)/(R*1.6),2.)*(1.+into*2.);if(s.r<0.){p.xy+=s.gb*min(-s.r,.03);v.xy+=s.gb*into;}}}
 if(edge==1){vec3 q=smoothstep(ext*.72,ext,abs(p))*sign(p);a-=q*wTurn*(1.-g);}
 if(edge==2){float l=length(p/ext);a-=p/max(length(p),1e-3)*smoothstep(.7,1.05,l)*wTurn*(1.-g);}
 if(g>0.){vec3 d=texelFetch(goal,pid(id),0).xyz-p;float l=length(d);float late=smoothstep(0.,.35,gather*1.35-hi(id,5)*.35);a+=(d*wGoal*6.-v*3.2)*late;}
 float am=length(a),lim=agile*(1.+g*3.);if(am>lim)a*=lim/am;v+=a*dt;float s=length(v),lo=vmin*(1.-g),hi2=vmax*(1.+.6*g);
 v=s<1e-5?normalize(hi3(id,3)-.5)*vmin:v*clamp(s,lo,hi2)/s;p+=v*dt;
 if(edge==0){vec3 q=p;p=mod(p+ext,ext*2.)-ext;}
 oP=vec4(p,P.w+dt*(4.+10.*s));oV=vec4(v,mix(V.w,n,.1));}`;
const BODY=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D pos,vel;uniform mat4 vp;uniform vec3 eye,right,up;uniform vec2 px;uniform float size,vmax,streak,uTime;uniform int shape,colorBy,nFlock,only;uniform vec4 pred[5];uniform float predSize;out vec3 wp;out vec2 q;flat out float vC;out float vD;
${`ivec2 pid(int i){return ivec2(i&1023,i>>10);}`}
float hh(int a){uint x=uint(a)*1597334677U;x^=x>>15;x*=0x7feb352dU;x^=x>>13;return float(x)/4294967295.;}
void main(){int i=gl_InstanceID,k=gl_VertexID;vec4 P=texelFetch(pos,pid(i),0),V=texelFetch(vel,pid(i),0);
 float sz=size*(.75+.5*hh(i));vec3 f=normalize(V.xyz+vec3(1e-5,0,0)),r=normalize(cross(f,vec3(0,1,0))+vec3(0,0,1e-4)),u=cross(r,f);float sp=length(V.xyz)/vmax,ph=P.w;vec3 l=vec3(0);q=vec2(0);
 vC=colorBy==0?clamp(sp*1.1-.1,0.,1.):colorBy==1?.5+.5*dot(f,normalize(vec3(.7,.6,.4))):colorBy==2?clamp(V.w/14.,0.,1.):colorBy==3?float(nFlock>1?i%nFlock:0)/float(max(nFlock-1,1)):hh(i+77);
 if(shape==0){vec2 c=vec2(k==1||k==2||k==4?1:-1,k==2||k==4||k==5?1:-1);q=c;wp=P.xyz+(right*c.x+up*c.y)*sz*.35;}
 else if(shape==1){vec2 c=vec2(k==1||k==2||k==4?1:-1,k==2||k==4||k==5?1:0);vec3 a=P.xyz-f*streak*sz*2.*(.3+sp)*(1.-c.y);vec3 s=normalize(cross(f,eye-P.xyz));wp=a+s*c.x*sz*.09;q=vec2(c.x,c.y);}
 else if(shape==2){ // 鳥：胴体と、2段に曲がる翼
  float w=sin(ph*1.3)*.75,w2=sin(ph*1.3-.7)*.9;
  vec3 T[21];float s;T[0]=vec3(1,0,0);T[1]=vec3(-.7,0,.13);T[2]=vec3(-.7,0,-.13);
  for(int m=0;m<2;m++){s=m==0?1.:-1.;int b=3+m*9;vec3 root0=vec3(.45,0,.06*s),root1=vec3(-.35,0,.06*s),mid0=vec3(.4,sin(w)*.55,s*cos(w)*.6),mid1=vec3(-.25,sin(w)*.55,s*cos(w)*.6),tip=mid1+vec3(-.15,sin(w2)*.75,s*cos(w2)*.75);T[b]=root0;T[b+1]=mid0;T[b+2]=root1;T[b+3]=mid0;T[b+4]=mid1;T[b+5]=root1;T[b+6]=mid0;T[b+7]=tip;T[b+8]=mid1;}
  l=T[min(k,20)];}
 else if(shape==3){ // 魚：ひし形の胴と、左右に振れる尾
  vec3 T[30];vec3 n=vec3(1,0,0),t=vec3(0,.3,0),b=vec3(0,-.3,0),a=vec3(.1,0,.14),c=vec3(.1,0,-.14),e=vec3(-.75,0,0);
  T[0]=n;T[1]=t;T[2]=a;T[3]=n;T[4]=a;T[5]=b;T[6]=n;T[7]=c;T[8]=t;T[9]=n;T[10]=b;T[11]=c;T[12]=e;T[13]=a;T[14]=t;T[15]=e;T[16]=b;T[17]=a;T[18]=e;T[19]=t;T[20]=c;T[21]=e;T[22]=c;T[23]=b;
  T[24]=vec3(-.7,0,0);T[25]=vec3(-1.25,.3,0);T[26]=vec3(-1.05,0,0);T[27]=vec3(-.7,0,0);T[28]=vec3(-1.05,0,0);T[29]=vec3(-1.25,-.3,0);l=T[k];l.z+=sin(ph*1.6+l.x*2.6)*.22*(.25+max(-l.x,0.));}
 else { // 紙飛行機
  vec3 T[12];vec3 n=vec3(1,0,0),a=vec3(-.6,.08,.42),b=vec3(-.6,.08,-.42),m=vec3(-.6,0,.05),m2=vec3(-.6,0,-.05),d=vec3(-.55,-.24,0);T[0]=n;T[1]=a;T[2]=m;T[3]=n;T[4]=m2;T[5]=b;T[6]=n;T[7]=m;T[8]=d;T[9]=n;T[10]=d;T[11]=m2;l=T[k];}
 if(shape>=2)wp=P.xyz+(f*l.x+u*l.y+r*l.z)*sz;
 if(only>0){vec3 F=normalize(pred[i].xyz-eye);wp=vec3(0);}
 vD=distance(wp,eye);gl_Position=vp*vec4(wp,1);}`;
const BF=HEAD+LIB+`in vec3 wp;in vec2 q;flat in float vC;in float vD;out vec4 o;uniform int shape;uniform vec3 eye;uniform float fog,camD,alpha;
void main(){vec3 c=pal(vC);float a=alpha;
 if(shape==0){float l=dot(q,q);if(l>1.)discard;c*=1.2-.6*l;a*=smoothstep(1.,.6,l);}
 else if(shape==1){a*=q.y*(1.-abs(q.x));c*=1.3;}
 else{vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));vec3 v=normalize(eye-wp);if(dot(n,v)<0.)n=-n;vec3 L=normalize(vec3(.4,.9,.5));c*=.35+.85*max(dot(n,L),0.)+.25*max(dot(n,v),0.);c+=pow(max(dot(n,normalize(L+v)),0.),24.)*.35;}
 float f=exp(-max(vD-camD,0.)*fog);a*=mix(1.,f,.92);if(shape>=2){c*=f;a=1.;}
 o=vec4(c*a,a);}`;
const BALL=[`#version 300 es
precision highp float;uniform mat4 vp;uniform vec3 right,up;uniform vec4 b;out vec2 q;out vec3 wp;void main(){int k=gl_VertexID;q=vec2(k==1||k==2||k==4?1:-1,k==2||k==4||k==5?1:-1);wp=b.xyz+(right*q.x+up*q.y)*b.w*1.02;gl_Position=vp*vec4(wp,1);}`,
HEAD+LIB+`in vec2 q;in vec3 wp;out vec4 o;uniform int kind;uniform vec3 back;uniform vec4 b;uniform mat4 vp;uniform float uTime;void main(){float l=dot(q,q);if(l>1.)discard;float z=sqrt(1.-l),e=pow(1.-z,2.5);
 if(kind==0){vec3 c=pal(.75)*e*.9+pal(.3)*.18*z;o=vec4(c,1);vec4 p=vp*vec4(wp+back*z*b.w,1);gl_FragDepth=p.z/p.w*.5+.5;}else{float k=exp(-l*5.)*1.6+exp(-l*40.)*2.;o=vec4(pal(1.)*k,min(k,1.));gl_FragDepth=gl_FragCoord.z;}}`];

export function createEngine(lab){
 const {kit}=lab,{gl}=kit,grid=createGrid(kit),trail=createRibbons(kit);let sim=null,N=0,goal=null,goalKey='',sdf=null,preds=new Float32Array(20),obst=new Float32Array(24),flocks=new Float32Array(24),order='',merged=0,tl=0;
 const MESH={dot:[0,6],streak:[1,6],bird:[2,21],fish:[3,30],plane:[4,12]};
 const ext=p=>{const r=lab.size[0]/lab.size[1];return [r*p.area,p.area,Math.max(.12,p.depth*p.area)]};
 function makeSdf(p){
  if(sdf)gl.deleteTexture(sdf);sdf=null;if(!p.wallAvoid)return;const h=270,w=Math.round(270*lab.size[0]/lab.size[1]),m=lab.maskField(w,h);if(!m)return;
  // 障害物までの距離（中は負）。上下左右と斜めの2回走査で求める
  const dist=inside=>{const d=new Float32Array(w*h);for(let i=0;i<w*h;i++)d[i]=(m[i]>.5)===inside?0:1e4;const f=(i,j,c)=>{if(d[j]+c<d[i])d[i]=d[j]+c};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x)f(i,i-1,1);if(y){f(i,i-w,1);if(x)f(i,i-w-1,1.414);if(x<w-1)f(i,i-w+1,1.414)}}for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(x<w-1)f(i,i+1,1);if(y<h-1){f(i,i+w,1);if(x)f(i,i+w-1,1.414);if(x<w-1)f(i,i+w+1,1.414)}}return d};
  const a=dist(true),b=dist(false),o=new Float32Array(w*h*4),s=i=>(a[i]-b[i])*2/h;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,gx=s(y*w+Math.min(w-1,x+1))-s(y*w+Math.max(0,x-1)),gy=s(Math.min(h-1,y+1)*w+x)-s(Math.max(0,y-1)*w+x),l=Math.hypot(gx,gy)||1;o.set([s(i),gx/l,gy/l,1],i*4)}
  sdf=kit.texture(w,h,'rgba16f',{linear:true});gl.bindTexture(gl.TEXTURE_2D,sdf);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.FLOAT,o);
 }
 function makeGoal(p){
  const f=p.goalFrom==='window'&&lab.images.building?{data:lab.maskField(960,Math.round(960*lab.size[1]/lab.size[0])),w:960,h:Math.round(960*lab.size[1]/lab.size[0])}:lab.shapeField('goalShape',960,Math.round(960*lab.size[1]/lab.size[0]),{pad:.06});
  if(goal)gl.deleteTexture(goal);goal=null;if(!f||!f.data)return;const pts=samplePoints(f,N,rng(p.seed+5),{size:p.goalFrom==='window'?1:p.goalSize,depth:.12});if(pts)goal=kit.texture(TW,rows(N),'rgba32f',{data:pts});
 }
 function reset(p){
  const n=Math.round(p.count);if(n!==N){sim?.free();N=n;sim=kit.pair(TW,rows(N),'rgba32f',{count:2})}
  const r=rng(p.seed),e=ext(p),P=new Float32Array(TW*rows(N)*4),V=new Float32Array(P.length);
  for(let i=0;i<N;i++){const a=r()*6.283,z=r()*2-1,q=Math.sqrt(1-z*z),rr=Math.cbrt(r());let x=[q*Math.cos(a)*rr*e[0]*.7,q*Math.sin(a)*rr*e[1]*.7,z*rr*e[2]*.7];if(p.start==='wide')x=e.map(v=>(r()*2-1)*v*.95);if(p.start==='side')x=[-e[0]*(1.05+r()*.6),(r()*2-1)*e[1]*.4,(r()*2-1)*e[2]*.5];if(p.start==='point')x=x.map(v=>v*.06);
   P.set([...x,r()*20],i*4);const b=r()*6.283,k=p.minSpeed+r()*(p.maxSpeed-p.minSpeed);V.set(p.start==='side'?[k,(r()-.5)*.2*k,0,0]:[Math.cos(b)*k,Math.sin(b)*k,(r()-.5)*k*.5,0],i*4)}
  gl.bindTexture(gl.TEXTURE_2D,sim.read.texs[0]);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TW,rows(N),gl.RGBA,gl.FLOAT,P);gl.bindTexture(gl.TEXTURE_2D,sim.read.texs[1]);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TW,rows(N),gl.RGBA,gl.FLOAT,V);
  makeGoal(p);makeSdf(p);tl=Math.round(p.trail);if(tl>1)tl=trail.setup(N,tl);
 }
 // 捕食者・障害物・群れの目印は、時刻だけで決まる道すじを動く
 function actors(p,frame){
  const t=frame/30*p.speed,e=ext(p),r=rng(p.seed+99),wave=(a,b,c)=>Math.sin(t*a*p.predSpeed+b)*.6+Math.sin(t*a*p.predSpeed*1.7+c)*.4;
  for(let i=0;i<5;i++){const a=.5+r()*.35,q=[r()*9,r()*9,r()*9,r()*9,r()*9,r()*9];preds.set([wave(a,q[0],q[1])*e[0]*.85,wave(a*1.23,q[2],q[3])*e[1]*.8,wave(a*.8,q[4],q[5])*e[2]*.6,p.predRange],i*4)}
  if(lab.pointer.down&&p.mouse!=='camera'){const c=pointerWorld(p);preds.set([...c,p.predRange*1.3],0)}
  for(let i=0;i<6;i++){const k=Math.round(p.obsCount),a=(i+.5)/Math.max(k,1),s=p.obsSize*(.7+r()*.6),y=(r()*2-1)*.45;obst.set([(a*2-1)*e[0]*.85,(k===1?0:y)*e[1]+Math.sin(t*.3+i*2)*.08*p.obsMove,Math.sin(t*.23+i)*.1*p.obsMove,s],i*4)}
  const cyc=p.mergeSec?.5-.5*Math.cos(t/p.mergeSec*Math.PI*2):0,sp=1-Math.min(1,Math.max(0,cyc*1.6-.3));merged=1-sp;
  for(let i=0;i<8;i++){const k=Math.max(1,Math.round(p.flocks)),a=i/k*Math.PI*2+t*.12*p.orbit,c=[Math.sin(t*.31*p.orbit)*e[0]*.2,Math.sin(t*.43*p.orbit+1)*e[1]*.2,0],w=k>1?p.spread*sp:0;flocks.set([c[0]+Math.cos(a)*e[0]*w,c[1]+Math.sin(a)*e[1]*w,Math.sin(a*2)*e[2]*.3*w],i*3)}
 }
 function pointerWorld(p){const c=lab.matrices(),x=(lab.pointer.x*2-1)*lab.size[0]/lab.size[1]/c.focal,y=(lab.pointer.y*2-1)/c.focal,d=[0,1,2].map(i=>c.right[i]*x+c.up[i]*y-c.back[i]),k=-c.eye[2]/(d[2]||1e-3);const s=k>0&&k<30?k:lab.state.cam.dist;return d.map((v,i)=>c.eye[i]+v*s)}
 function gatherAt(p,frame){if(p.goalMode==='off')return 0;if(p.goalMode==='on')return Math.min(1,frame/45);const t=(frame/30*p.speed)%p.goalSec/p.goalSec,s=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};return s(.32,.5,t)*(1-s(.88,.97,t))}
 return {
  reset,resize(){},changed(k){if(k==='building'||k==='wallAvoid')makeSdf(lab.live);if(['goalShape','goalFrom','goalSize','building'].includes(k)&&N)makeGoal(lab.live)},
  step(p,frame){
   const e=ext(p),R=p.radius,wrap=p.edge==='wrap';actors(p,frame);
   const lo=e.map(v=>-v*(wrap?1:1.25)),hi=lo.map(v=>-v),n=p.quality==='fast'?4:p.quality==='fine'?16:8,sub=p.speed>1.5?2:1;
   for(let s=0;s<sub;s++){const g=grid.build(sim.read.texs[0],N,{lo,hi,radius:Math.max(R,.025),K:n,wrap,salt:frame*2+s});
    kit.draw(kit.program(STEP),{...lab.common(),...g,pos:sim.read.texs[0],vel:sim.read.texs[1],goal,sdf,N,nPred:Math.round(p.predators)||(lab.pointer.down&&p.mouse==='predator'?1:0),nObs:Math.round(p.obsCount),nFlock:Math.round(p.flocks),edge:{wrap:0,turn:1,round:2}[p.edge],hasSdf:!!sdf,hasGoal:!!goal,ext:e,R,rs:R*p.sepRange,wSep:p.sep*3,wAli:p.ali*3,wCoh:p.coh*2.5,wGoal:p.goalPull,wFlock:p.flockPull*.5,wNoise:p.wander,wFlee:p.flee*7,wAvoid:6,wTurn:3,vmin:p.minSpeed,vmax:p.maxSpeed,dt:p.speed/30/sub,gather:gatherAt(p,frame),noiseScale:1.3,ratio:lab.size[0]/lab.size[1],agile:p.agile,pred:preds,obs:obst,flock:flocks},sim.write);sim.swap()}
   if(tl>1)trail.push(sim.read.texs[0],null);
  },
  scene:()=>({depth:true,samples:4}),
  render(to,p,frame){
   const c=lab.matrices(),[shape,count]=MESH[p.shape],glow=shape<2,common={...lab.common(),vp:c.vp,eye:c.eye,right:c.right,up:c.up,back:c.back};
   kit.draw(kit.program(HEAD+'out vec4 o;void main(){o=vec4(0);}'),{},to,{clear:[0,0,0,0]});
   if(p.obsShow)for(let i=0;i<Math.round(p.obsCount);i++)kit.draw(kit.program(BALL[1],BALL[0]),{...common,b:obst.slice(i*4,i*4+4),kind:0},to,{count:6,depth:true});
   if(tl>1)trail.draw(to,c.vp,common,{width:p.trailW,alpha:p.trailA,jump:.4,colorBy:1,persp:lab.state.cam.dist,blend:'add',depth:true});
   if(p.size>0)kit.draw(kit.program(BF,BODY),{...common,pos:sim.read.texs[0],vel:sim.read.texs[1],shape,colorBy:{speed:0,dir:1,density:2,flock:3,random:4}[p.colorBy],nFlock:Math.round(p.flocks),size:p.size*.01,vmax:p.maxSpeed,streak:p.streak,px:[2/to.w,2/to.h],fog:p.fog*.6,camD:lab.state.cam.dist,alpha:p.alpha},to,{count,instances:N,depth:true,write:!glow,blend:glow?'add':'none'});
   if(p.predShow)for(let i=0;i<Math.round(p.predators);i++)kit.draw(kit.program(BALL[1],BALL[0]),{...common,b:[preds[i*4],preds[i*4+1],preds[i*4+2],.09],kind:1},to,{count:6,depth:true,write:false,blend:'add'});
  }
 };
}
