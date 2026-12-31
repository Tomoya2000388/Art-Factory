// セルオートマトンの計算と描画。1セルを (状態, その状態が続いた世代数, 系統の色, 進化した性質) として32ビット浮動小数のテクスチャに置く。
import {HEAD,LIB,FORMULA_GLSL,parseFormula,rng} from '../No.0000_Home/studio/lab/lab.js?v=20261231-13';
import {VARS,PATTERNS,ORBIUM,parseRule,parseRLE,writeRLE} from './rules.js?v=20261231-13';
const COMMON=`out vec4 o;uniform sampler2D s,wall,part;uniform ivec2 n;uniform int periodic,useWall,rad,hood,states,gen,splitOn;uniform float mutate;uniform vec4 ev;uniform float ratio;
ivec2 c;vec4 me;
uint uh(uint x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
float rnd(int k){return float(uh(uint(c.x)^uh(uint(c.y)^uh(uint(gen*8+k)+77U))))/4294967295.;}
float rndc(ivec2 q,int k){return float(uh(uint(q.x)^uh(uint(q.y)^uh(uint(gen*8+k)+977U))))/4294967295.;}
bool solid(ivec2 p){return useWall>0&&(texelFetch(wall,p,0).r>.5)==(useWall==1);}
vec4 at(ivec2 d){ivec2 p=c+d;if(periodic>0){p+=n*ivec2(lessThan(p,ivec2(0)));p-=n*ivec2(greaterThanEqual(p,n));}else if(any(lessThan(p,ivec2(0)))||any(greaterThanEqual(p,n)))return vec4(0);return texelFetch(s,p,0);}
bool near(int i,int j){if(i==0&&j==0)return false;if(hood==1)return abs(i)+abs(j)<=rad;if(hood==2)return j==0||(c.y&1)==0?i<=0||j==0:i>=0;if(hood==3)return i*i+j*j<=rad*rad+rad;return true;}
// 出来事：円の中を消す（kind=1）、種をまく（kind=2）
bool inEvent(){vec2 q=(vec2(c)+.5)/vec2(n);vec2 d=abs(q-ev.xy);if(periodic>0)d=min(d,1.-d);float l=length(d*vec2(ratio,1))/max(ev.z,1e-4);return ev.z>0.&&l<1.&&(ev.w<1.5||rnd(7)>l);}
`;
const DISCRETE=HEAD+COMMON+`uniform int mode,b1,s1,b2,s2,thr,lineRule,lineDown;uniform vec4 range;
void main(){c=ivec2(gl_FragCoord.xy);me=texelFetch(s,c,0);int st=int(me.x+.5),nx=st;float hue=me.z;
 if(mode==4){ // 1行の規則。新しい行を端に書き、古い行を送る
  int y=lineDown>0?n.y-1:0,dy=lineDown>0?1:-1;if(c.y!=y){vec4 q=texelFetch(s,c+ivec2(0,dy),0);o=vec4(q.x,q.y+1.,q.zw);}
  else{int k=0;vec4 a=at(ivec2(-1,0)),b=at(ivec2(1,0));k=(a.x>.5?4:0)+(me.x>.5?2:0)+(b.x>.5?1:0);nx=(lineRule>>k)&1;if(mutate>0.&&rnd(1)<mutate*.01)nx=1-nx;hue=a.x>.5?a.z:b.x>.5?b.z:me.z;o=vec4(nx,0,hue,0);}
  if(solid(c))o.x=0.;if(inEvent()&&c.y==y)o.x=ev.w>1.5?float(rnd(3)<.5):0.;return;}
 int cnt=0,tot=0,want=mode==2||mode==3?(st+1)%states:1;float best=-1.;
 for(int j=-rad;j<=rad;j++)for(int i=-rad;i<=rad;i++){if(!near(i,j))continue;tot++;vec4 q=at(ivec2(i,j));if(int(q.x+.5)==want){cnt++;float r=rndc(c+ivec2(i,j)*31,5);if(r>best){best=r;if(st==0||mode>1)hue=q.z;}}}
 if(mode==2)nx=cnt>=thr?want:st;
 else if(mode==3)nx=float(cnt)+rnd(2)*3.-1.5>=float(thr)?want:st;
 else{bool other=splitOn>0&&texelFetch(part,c,0).r>.5;int B=other?b2:b1,S=other?s2:s1;bool born,live;
  if(mode==0){born=((B>>cnt)&1)>0;live=((S>>cnt)&1)>0;}else{float f=float(cnt)/float(tot);born=f>=range.x&&f<=range.y;live=f>=range.z&&f<=range.w;if(other){born=false;live=false;}}
  nx=st==0?(born?1:0):st==1?(live?1:(states>2?2:0)):(st+1)%states;}
 if(mutate>0.){if(rnd(1)<mutate*.002){if(mode>1)nx=int(rnd(3)*float(states));else if(st==0){nx=1;hue=rnd(4);}}}
 if(inEvent()){if(ev.w>1.5){if(mode>1)nx=int(rnd(3)*float(states));else if(splitOn==0||texelFetch(part,c,0).r<.5||mode==0&&b2+s2>0){nx=rnd(3)<.4?1:0;hue=ev.x;}}else nx=mode>1?int(ev.x*97.)%states:0;}
 if(solid(c))nx=0;
 o=vec4(nx,(nx>0)==(st>0)&&(mode<2||nx==st)?me.y+1.:0.,hue,0);}`;
const LENIA=HEAD+COMMON+`uniform sampler2D kern;uniform float mu,sigma,dt,evo;
void main(){c=ivec2(gl_FragCoord.xy);me=texelFetch(s,c,0);float U=0.;vec3 g=vec3(me.zw*me.x,me.x)*.6;
 for(int j=-rad;j<=rad;j++)for(int i=-rad;i<=rad;i++){float w=texelFetch(kern,ivec2(i,j)+rad,0).r;if(w<=0.)continue;vec4 q=at(ivec2(i,j));if(q.x<=0.)continue;U+=w*q.x;g+=vec3(q.zw*q.x,q.x)*w;}
 vec2 gene=g.z>1e-4?g.xy/g.z:me.zw;
 if(evo>0.){ivec2 b=c/max(rad,2);if(rndc(b,1)<.01*evo){gene+=(vec2(rndc(b,2),rndc(b,3))-.5)*vec2(.5,1.);}gene=vec2(fract(gene.x),clamp(gene.y,-1.,1.));}
 float m=mu*(1.+.35*evo*gene.y),z=(U-m)/(sigma*(1.+.25*evo*gene.y));if(texelFetch(part,c,0).r>.5&&splitOn>0)z=9.;
 float a=clamp(me.x+dt*(2.*exp(-z*z*.5)-1.),0.,1.);
 if(mutate>0.&&rndc(c/6,4)<mutate*.0004)a=rnd(6);
 if(inEvent())a=ev.w>1.5?rndc(c/2,3):0.;if(solid(c))a=0.;
 o=vec4(a,(a>.1)==(me.x>.1)?me.y+1.:0.,gene);}`;
const CUSTOM=f=>HEAD+COMMON+FORMULA_GLSL+`uniform float a,b,t;uniform int levels;
void main(){c=ivec2(gl_FragCoord.xy);vec4 me=texelFetch(s,c,0);float c0=me.x,sum=0.,m=0.,k=0.,hue=me.z,best=.0;vec2 q=(vec2(c)+.5)/vec2(n);float x=(q.x*2.-1.)*ratio,y=q.y*2.-1.;
 for(int j=-rad;j<=rad;j++)for(int i=-rad;i<=rad;i++){vec4 v=at(ivec2(i,j));if(abs(i)<=1&&abs(j)<=1&&(i!=0||j!=0)){sum+=v.x;if(v.x>best){best=v.x;hue=mix(hue,v.z,step(c0,.05));}}m+=v.x;k+=1.;}m/=k;
 float r=clamp(f_ok(${f}),0.,1.);if(levels>1)r=floor(r*float(levels-1)+.5)/float(levels-1);
 if(mutate>0.&&rnd(1)<mutate*.002)r=rnd(2);if(inEvent())r=ev.w>1.5?rnd(3):0.;if(solid(c))r=0.;
 o=vec4(r,(r>.1)==(c0>.1)?me.y+1.:0.,hue,0);}`;
// 前の世代と今の世代をつないで、表示用の (大きさ, 残光, 色の位置, 生きているか) に直す
const PREP=HEAD+`out vec4 o;uniform sampler2D s,p;uniform ivec2 n;uniform int kind,states,colorBy;uniform float ph,trail,trailLen,ageLen,moving;uniform ivec2 org;
float val(vec4 v){if(kind==1)return v.x;if(kind==2)return 1.-abs(2.*v.x/float(states)-1.);return v.x<.5?0.:v.x<1.5?1.:1.-(v.x-1.)/float(states-1);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy)-org;vec4 a=texelFetch(s,c,0),b=texelFetch(p,c,0);float h=mix(val(b),val(a),ph),g=0.;
 float dead=kind==1?1.-smoothstep(.0,.1,a.x):a.x<.5?1.:0.;if(trail>0.&&kind!=2)g=trail*exp(-(a.y+ph)/trailLen)*dead*(a.y<400.?1.:0.);
 float cc=colorBy==0?1.-exp(-(a.y+ph)/ageLen):colorBy==1?(kind==1?a.x:kind==2?a.x/float(states):1.-(a.x-1.)/float(max(states-1,1))):colorBy==2?a.z:colorBy==3?h:moving>0.?clamp(float(c.y)/float(n.y),0.,1.):float(c.y)/float(n.y);
 if(dead>.5&&colorBy==0&&kind==0)cc=1.;
 o=vec4(h,g,cc,dead);}`;
const SAMPLE=`uniform sampler2D f;uniform vec2 fn;
vec4 smp(vec2 p){p=p*fn-.5;vec2 i=floor(p),t=p-i,t2=t*t,t3=t2*t;vec2 a=(1.-3.*t+3.*t2-t3)/6.,b=(4.-6.*t2+3.*t3)/6.,c=(1.+3.*t+3.*t2-3.*t3)/6.,d=t3/6.;vec2 g=a+b,h=c+d,q=i-.5+b/g,r=i+1.5+d/h;
 return (texture(f,q/fn)*g.x+texture(f,vec2(r.x,q.y)/fn)*h.x)*g.y+(texture(f,vec2(q.x,r.y)/fn)*g.x+texture(f,r/fn)*h.x)*h.y;}`;
const COLOR=`uniform int loopCol,byValue;uniform float lift;
vec3 tint(float k){return loopCol>0?palLoop(k):pal(mix(lift,1.,k));}
vec3 ghost(float k){return loopCol>0?palLoop(k):pal(.4);}`;
const VIEW=HEAD+LIB+SAMPLE+COLOR+`in vec2 uv;out vec4 o;uniform int style,shape,hex,winOn,moving;uniform sampler2D win;uniform float gap,relief,gloss,lightAng,lineW,ph,scroll;uniform float uTime;
vec3 env(vec3 r){float y=r.y*.5+.5;vec3 c=mix(vec3(.03),vec3(.75),smoothstep(.35,.95,y));return c+vec3(1.6)*smoothstep(.93,.985,dot(r,normalize(vec3(cos(lightAng),sin(lightAng),.9))));}
float sd(vec2 p,float r){p=abs(p);if(shape==1)return length(p)-r;if(shape==2)return (p.x+p.y-r*1.25)*.707;if(shape==3){float q=r*.4;vec2 d=max(p-vec2(r-q),0.);return length(d)+min(max(p.x-r+q,p.y-r+q),0.)-q;}if(shape==4)return abs(length(p)-r*.72)-r*.24;return max(p.x,p.y)-r;}
void main(){vec2 u=uv;
 if(winOn>0){vec4 w=texture(win,uv);if(w.b<.5){o=vec4(0);return;}u=w.rg;vec4 s=texelFetch(f,ivec2(u*fn),0);float k=max(s.r,s.g*.6);o=vec4(tint(byValue>0?s.r:s.b)*s.r+ghost(s.b)*s.g*.6*(1.-s.r),k);return;}
 if(style==0){vec2 q=u*fn;q.y-=scroll;if(hex>0&&(int(floor(q.y))&1)==1)q.x-=.5;ivec2 i=ivec2(floor(q));if(moving>0&&(i.y<0||float(i.y)>=fn.y)){o=vec4(0);return;}i=(i+ivec2(fn))%ivec2(fn);vec4 s=texelFetch(f,i,0);vec2 l=fract(q)-.5;float px=fwidth(q.y),r=.5*(1.-gap);
  float a=s.r>0.?clamp(.5-sd(l,r*(gap>0.||shape>0?mix(.35,1.,s.r):1.))/px,0.,1.)*smoothstep(0.,.25,s.r):0.,g=clamp(.5-sd(l,r*(gap>0.||shape>0?.55+.45*s.g:1.))/px,0.,1.)*s.g;if(gap<=0.&&shape==0)a=s.r;
  vec3 c=tint(byValue>0?s.r:s.b)*a+ghost(s.b)*.5*g*(1.-a);o=vec4(c,max(a,g*.6));return;}
 vec4 s=smp(u);float e=1./fn.y,h=max(s.r,s.g*.5);vec2 dx=vec2(e*fn.y/fn.x,0),dy=vec2(0,e);vec4 A=smp(u+dx),B=smp(u-dx),C=smp(u+dy),D=smp(u-dy);
 vec2 g=vec2(max(A.r,A.g*.5)-max(B.r,B.g*.5),max(C.r,C.g*.5)-max(D.r,D.g*.5))*.5*fn.y*.02;float K=byValue>0?h:s.b;vec3 base=tint(K);
 vec3 N=normalize(vec3(-g*relief*1.4,1)),L=normalize(vec3(cos(lightAng),sin(lightAng),.75));float cover=smoothstep(.04,.3,h);
 if(style==1){o=vec4(base*(.25+1.1*h)*cover,cover);}
 else if(style==2){float d=max(dot(N,L),0.);vec3 H=normalize(L+vec3(0,0,1));o=vec4((base*(.22+.95*d)*mix(.45,1.,smoothstep(0.,.6,h))+pow(max(dot(N,H),0.),60.)*gloss*(.35+base))*cover,cover);}
 else if(style==3){float w=length(g)/.02/fn.y*fwidth(u.y)*fn.y*1.6+1e-4,k=0.;for(int i=0;i<3;i++){float q=.2+float(i)*.28;k+=exp(-pow((h-q)/(w*lineW),2.))*(1.-float(i)*.25)*smoothstep(.002,.02,w);}k=min(k,1.4);o=vec4(tint(byValue>0?.3+.7*fract(h+length(uv-.5)*.5):s.b)*k*1.4,min(k,1.));}
 else{vec3 R=reflect(vec3(0,0,-1),N),e2=env(R);vec3 c=mix(base*.35,base,.55)*(.25+e2*1.5)+e2*e2*gloss*.35;o=vec4(c*cover,cover);}
}`;
// 立体。セルごとに箱を1つ置く。tower では過去の世代を下へ積む
const BOXV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D f;uniform mat4 vp;uniform ivec2 g;uniform int tower,layers,top,cols;uniform float ratio,height,gap,ph,layerH;out vec3 nrm,wp;out float vC,vA,vV;
void main(){int id=gl_InstanceID,cell=id%(g.x*g.y),lay=id/(g.x*g.y);ivec2 c=ivec2(cell%g.x,cell/g.x);vec4 s;float fade=1.;
 if(tower>0){int k=(top-lay+layers*2)%layers;s=texelFetch(f,c+ivec2(k%cols,k/cols)*g,0);}else s=texelFetch(f,c,0);
 float v=tower>0?s.r:max(s.r,s.g*.6);if(v<.03){gl_Position=vec4(2,2,2,1);return;}
 int k=gl_VertexID/6,q=gl_VertexID%6;vec2 e=vec2(q==1||q==2||q==4?1:-1,q==2||q==4||q==5?1:-1);float sg=(k&1)==0?1.:-1.;vec3 n=k<2?vec3(0,0,sg):k<4?vec3(sg,0,0):vec3(0,sg,0);vec3 a=k<2?vec3(sg,0,0):k<4?vec3(0,0,-sg):vec3(1,0,0),b=cross(n,a);vec3 p=n+a*e.x+b*e.y;
 float w=1./float(g.y),r=w*(1.-gap);vec3 o=vec3((float(c.x)+.5)/float(g.x)*2.*ratio-ratio,0,1.-(float(c.y)+.5)*2.*w);
 if(tower>0){float y=(float(layers)*.5-float(lay)-ph)*layerH;float grow=lay==0?ph:1.;fade=1.-smoothstep(float(layers)*.7,float(layers),float(lay)+ph);o.y=y;p=o+p*vec3(r,layerH*.5*(1.-gap)*grow,r)*mix(.4,1.,min(fade*2.,1.));vA=float(lay)/float(layers);}
 else{float hh=height*v*(.35+.65*s.b)*(.5+.5*s.r)+w*.3;p=o+vec3(p.x*r,(p.y*.5+.5)*hh-height*.3,p.z*r);vA=0.;}
 nrm=n;wp=p;vC=s.b;vV=v*fade;gl_Position=vp*vec4(p,1);}`;
const BOXF=HEAD+LIB+COLOR+`in vec3 nrm,wp;in float vC,vA,vV;out vec4 o;uniform vec3 eye;uniform float gloss,lightAng,height;uniform int tower,byTime;
void main(){vec3 N=normalize(nrm),V=normalize(eye-wp),L=normalize(vec3(cos(lightAng),.9,sin(lightAng)));vec3 b=byTime>0?pal(1.-vA):byValue>0?tint(vV):tint(vC);float d=max(dot(N,L),0.),fr=pow(1.-abs(dot(N,V)),3.);
 vec3 c=b*(.16+.95*d+.15*N.y)+pow(max(dot(N,normalize(L+V)),0.),40.)*gloss*(.3+b)+fr*b*.25;if(tower==0)c*=mix(.35,1.,smoothstep(-height*.3,height*.15,wp.y));o=vec4(c*mix(.12,1.,vV),1);}`;

export function createEngine(lab){
 const {kit}=lab,{gl}=kit;let sim=null,view=null,W=0,H=0,wall=null,part=null,win=null,kern=null,kernKey='',hist=null,histKey='',top=0,filled=0,gen=0,acc=0,ph=1,lastEvent=0,alive=-1,prevStroke=null,saved='';
 const tower=p=>p.style==='tower',solid=p=>tower(p)||p.style==='blocks',M={life:0,ltl:1,cyclic:2,rps:3,line:4};
 const kind=p=>p.model==='lenia'||p.model==='custom'?1:p.model==='cyclic'||p.model==='rps'?2:0;
 const nStates=p=>p.model==='life'?parseRule(p.rule).states:p.model==='cyclic'||p.model==='rps'?Math.round(p.states):2;
 const radius=p=>p.model==='lenia'||p.model==='ltl'?Math.round(p.radius):p.model==='custom'?Math.min(6,Math.round(p.radius)):p.model==='cyclic'?Math.min(4,Math.round(p.radius)):1;
 function grid(p){const [w,h]=lab.size,nh=solid(p)?Math.min(+p.res,tower(p)?72:135):+p.res,nw=Math.max(2,Math.round(nh*w/h/2)*2);if(sim&&nw===W&&nh===H)return;sim?.free();view?.free();W=nw;H=nh;sim=kit.pair(W,H,'rgba32f');view=kit.target(W,H,'rgba16f',{linear:true,repeat:true})}
 function maps(p){
  for(const t of [wall,part,win])if(t)gl.deleteTexture(t);wall=part=win=null;const m=lab.maskField(W,H);if(m)wall=kit.texture(W,H,'r8',{data:Uint8Array.from(m,v=>v*255)});
  if(p.split!=='none'){const d=new Uint8Array(W*H),s=p.split==='inside'||p.split==='outside'?lab.shapeField('splitShape',W,H,{pad:.08}):null;for(let i=0;i<d.length;i++)d[i]=(p.split==='half'?i%W>=W/2:s?(s.data[i]>.45)===(p.split==='outside'):0)?255:0;part=kit.texture(W,H,'r8',{data:d})}
  if(p.winCell&&lab.images.building)win=windows();
 }
 // 黒い所のかたまり（窓）ごとに番号を付け、その中心の位置を書き込む
 function windows(){
  const w=960,h=Math.round(960*lab.size[1]/lab.size[0]),m=lab.maskField(w,h),d=new Float32Array(w*h*4),seen=new Uint8Array(w*h),q=new Int32Array(w*h);
  for(let i=0;i<w*h;i++){if(seen[i]||m[i]<.5)continue;let a=0,b=0,sx=0,sy=0,side=false;q[b++]=i;seen[i]=1;while(a<b){const k=q[a++],x=k%w,y=k/w|0;sx+=x;sy+=y;if(!x||x===w-1||y===h-1)side=true;for(const [j,ok] of [[k-1,x>0],[k+1,x<w-1],[k-w,y>0],[k+w,y<h-1]])if(ok&&!seen[j]&&m[j]>=.5){seen[j]=1;q[b++]=j}}const cx=(sx/b+.5)/w,cy=(sy/b+.5)/h,big=side||b>w*h*.25;for(let j=0;j<b;j++){const k=q[j]*4;d[k]=cx;d[k+1]=cy;d[k+2]=big?0:1}}
  return kit.texture(w,h,'rgba32f',{data:d});
 }
 function kernel(p){
  const R=radius(p),k=p.rings+R;if(k===kernKey&&kern)return;kernKey=k;if(kern)gl.deleteTexture(kern);const b={one:[1],edge:[.7,1],three:[.5,1,.667]}[p.rings],n=2*R+1,d=new Float32Array(n*n);let sum=0;
  for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const r=Math.hypot(x,y)/R*b.length;if(r<b.length){const f=r%1,v=b[Math.floor(r)]*Math.exp(-(((f-.5)/.15)**2)/2);d[(y+R)*n+x+R]=v;sum+=v}}
  kern=kit.texture(n,n,'r32f',{data:d.map(v=>v/sum)});
 }
 const useWall=p=>wall?({avoid:1,only:2}[p.wallUse]||0):0;
 function init(p){
  const r=rng(p.seed),d=new Float32Array(W*H*4),k=kind(p),S=nStates(p),line=p.model==='line',copies=Math.max(1,Math.round(p.copies)),ratio=W/H;
  const tribes=Array.from({length:Math.max(2,copies)},()=>[r()*W,r()*H,r(),Math.floor(r()*S)]),nearest=(x,y)=>{let b=null,m=1e9;for(const t of tribes){let dx=Math.abs(x-t[0]),dy=Math.abs(y-t[1]);dx=Math.min(dx,W-dx);const q=dx*dx+dy*dy;if(q<m){m=q;b=t}}return b};
  const put=(x,y,v,hue,gene=0)=>{x=((Math.round(x)%W)+W)%W;y=((Math.round(y)%H)+H)%H;const i=(y*W+x)*4;d[i]=v;d[i+2]=hue;d[i+3]=gene};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;d[i+1]=9999;d[i+2]=nearest(x,y)[2]}
  const some=()=>k===1?r():k===2?Math.floor(r()*S):1,draw=(q,cx,cy,hue,a=0,flip=1)=>{const c=Math.cos(a),s=Math.sin(a);for(const [x,y,v] of q.cells){const u=(x-(q.w-1)/2)*flip,w=(y-(q.h-1)/2);put(cx+u*c-w*s,cy-(u*s+w*c),k===1?Math.min(1,p.model==='lenia'?v/24:1):Math.min(v,Math.max(1,S-1)),hue)}};
  let mode=p.init;const rowY=line&&p.lineDown?H-1:0;
  if(line){ // 1行だけを決める
   if(mode==='pattern')put(W/2,rowY,1,r());else if(mode==='shape'){const s=lab.shapeField('seedShape',W,H,{pad:.1});for(let x=0;x<W;x++){let v=0;if(s)for(let y=0;y<H;y+=3)v+=s.data[y*W+x];if(v>H*.08)put(x,rowY,1,x/W)}}else for(let x=0;x<W;x++)if(r()<p.density)put(x,rowY,1,nearest(x,0)[2]);
   return upload(d)}
  if(k===2&&['random','symmetric'].includes(mode))for(let i=0;i<W*H;i++)d[i*4]=Math.floor(r()*S);
  else if(mode==='tribes'||k===2&&mode==='patches')for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=nearest(x,y),i=(y*W+x)*4;d[i]=k===2?t[3]:r()<p.density?some():0;d[i+3]=t[2]*2-1}
  else if(mode==='random'){if(p.model==='lenia')mode='patches';else for(let i=0;i<W*H;i++)if(r()<p.density)d[i*4]=k===1?r():1}
  else if(mode==='symmetric'){const w=Math.round(Math.min(W,H)*.32),h=w;for(let y=0;y<h;y++)for(let x=0;x<=y;x++)if(r()<p.density){const v=some(),u=r()*.3;for(const [a,b] of [[x,y],[y,x]])for(const [sx,sy] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(W/2+(a+.5)*sx-.5,H/2+(b+.5)*sy-.5,v,u)}}
  if(mode==='patches'){const R=Math.max(3,radius(p)*1.6);for(let j=0;j<copies;j++){const cx=r()*W,cy=r()*H,u=r(),q=r()*2-1,a=.5+r()*.5;for(let y=-R/2;y<R/2;y++)for(let x=-R/2;x<R/2;x++)if(k===1||r()<p.density)put(cx+x,cy+y,k===1?r()*a:1,u,q)}}
  if(mode==='orbium'){const z=radius(p)/13,R=Math.ceil(12*z);for(let j=0;j<copies;j++){const g=Math.ceil(Math.sqrt(copies/ratio)),nx=Math.ceil(copies/g),cx=(j%nx+.5+(r()-.5)*.4)*W/nx,cy=(Math.floor(j/nx)+.5+(r()-.5)*.4)*H/g,a=r()*6.283,c=Math.cos(a),s=Math.sin(a),u=r();
    for(let y=-R*1.3|0;y<=R*1.3;y++)for(let x=-R*1.3|0;x<=R*1.3;x++){const X=(x*c+y*s)/z+9.5,Y=(-x*s+y*c)/z+9.5,i=Math.floor(X),l=Math.floor(Y),fx=X-i,fy=Y-l,A=(a,b)=>ORBIUM[b]?.[a]||0,v=(A(i,l)*(1-fx)+A(i+1,l)*fx)*(1-fy)+(A(i,l+1)*(1-fx)+A(i+1,l+1)*fx)*fy;if(v>.01)put(cx+x,cy+y,v,u)}}}
  if(mode==='pattern'||mode==='rle'){const q=parseRLE(mode==='rle'?p.rle:PATTERNS[p.pattern][1]);if(mode==='rle'&&(q.w>=W*.95||q.h>=H*.95||p.copies<2))draw(q,W/2-.5,H/2-.5,r());else if(copies===1)draw(q,p.pattern==='gun'&&mode==='pattern'?q.w/2+3:W/2,p.pattern==='gun'&&mode==='pattern'?H-q.h/2-3:H/2,.2);
   else{const ny=Math.max(1,Math.round(Math.sqrt(copies/ratio))),nx=Math.ceil(copies/ny);for(let j=0;j<copies;j++)draw(q,(j%nx+.5)*W/nx,(Math.floor(j/nx)+.5)*H/ny,r(),p.turn?Math.floor(r()*4)*Math.PI/2:0,p.turn&&r()<.5?-1:1)}}
  if(mode==='shape'){const s=lab.shapeField('seedShape',W,H,{pad:.12});if(s)for(let i=0;i<W*H;i++)if(s.data[i]>.45&&r()<Math.min(1,p.density*2)){d[i*4]=some();d[i*4+2]=(i%W)/W}}
  if(mode==='edge'){const m=lab.maskField(W,H);if(m)for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(m[i]<.5&&(m[i+1]>.5||m[i-1]>.5||m[i+W]>.5||m[i-W]>.5)&&r()<.7)put(x,y,some(),(x*7+y*3)%50/50)}else draw(parseRLE(PATTERNS.acorn[1]),W/2,H/2,.3)}
  upload(d);
 }
 const upload=d=>{for(const t of [sim.read,sim.write]){gl.bindTexture(gl.TEXTURE_2D,t.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,H,gl.RGBA,gl.FLOAT,d)}};
 function prep(p,to,opt,blend=ph){kit.draw(kit.program(PREP),{s:sim.read.tex,p:sim.write.tex,n:[W,H],kind:kind(p),states:nStates(p),colorBy:{age:0,state:1,tribe:2,value:3,time:4}[p.colorBy],ph:blend,trail:p.trail,trailLen:p.trailLen,ageLen:p.ageLen,moving:p.model==='line'?1:0,org:opt?.view?.slice(0,2)||[0,0]},to,opt||{})}
 function layersOf(p){return Math.min(Math.round(p.layers),Math.floor(420000/(W*H)))}
 function record(p){if(!tower(p))return;const n=layersOf(p),cols=Math.max(1,Math.min(n,Math.floor(4096/W))),k=[W,H,n].join();if(k!==histKey){hist?.free();hist=kit.target(W*cols,H*Math.ceil(n/cols),'rgba16f');histKey=k;top=0;kit.draw(kit.program(HEAD+'out vec4 o;void main(){o=vec4(0);}'),{},hist,{clear:[0,0,0,0]})}top=(top+1)%n;prep(p,hist,{view:[top%cols*W,Math.floor(top/cols)*H,W,H]},1)}
 function advance(p,ev=[0,0,0,0]){
  gen++;const base={s:sim.read.tex,wall,part,splitOn:!!part,n:[W,H],ratio:W/H,periodic:p.boundary==='wrap',useWall:useWall(p),rad:radius(p),hood:p.model==='life'&&p.hood==='circle'?0:{moore:0,neumann:1,hex:2,circle:3}[p.hood],states:nStates(p),gen:gen+p.seed*131,mutate:p.mutate,ev};
  if(p.hood==='hex'&&base.rad>1)base.hood=3;
  if(p.model==='lenia'){kernel(p);kit.draw(kit.program(LENIA),{...base,kern,mu:p.mu,sigma:p.sigma,dt:1/p.steps,evo:p.evo},sim.write)}
  else if(p.model==='custom')kit.draw(kit.program(CUSTOM(parseFormula(p.formula,VARS).glsl({c:'c0',n:'sum'}))),{...base,a:p.a,b:p.b,t:lab.time,levels:Math.round(p.levels)},sim.write);
  else{const A=parseRule(p.rule),B=parseRule(p.rule2);kit.draw(kit.program(DISCRETE),{...base,mode:M[p.model],b1:A.b,s1:A.s,b2:B.b,s2:B.s,thr:Math.round(p.threshold),lineRule:Math.round(p.lineRule),lineDown:p.lineDown,range:[p.bLo,p.bHi,p.sLo,p.sHi]},sim.write)}
  sim.swap();record(p);
 }
 function population(p){prep(p,view,null,1);const m=kit.mean(view.tex,W,H);return m[0]}
 // 画面をなぞったセルを直接書き換える。止めているときも編集できる
 function stroke(q,p,first){
  if(p.model==='line')return;const erase=q.button===2||q.shift,X=Math.floor(q.x*W),Y=Math.floor(q.y*H),k=kind(p),S=nStates(p);
  const cell=(x,y,v,hue)=>{if(x<0||y<0||x>=W||y>=H)return;gl.bindTexture(gl.TEXTURE_2D,sim.read.tex);const d=new Float32Array([v,v?0:9999,hue,0]);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,1,1,gl.RGBA,gl.FLOAT,d);gl.bindTexture(gl.TEXTURE_2D,sim.write.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,1,1,gl.RGBA,gl.FLOAT,d)};
  if(p.pen!=='free'&&!erase){if(!first)return;if(p.model==='lenia')return blob(X,Y,cell);const s=parseRLE(PATTERNS[p.pen][1]);for(const [x,y] of s.cells)cell(X+x-(s.w>>1),Y-(y-(s.h>>1)),1,.7);return}
  const R=Math.max(0,Math.round(p.brush)-1),from=first||!prevStroke?[X,Y]:prevStroke,n=Math.max(1,Math.abs(X-from[0]),Math.abs(Y-from[1]));prevStroke=[X,Y];const done=new Set;
  for(let i=0;i<=n;i++){const cx=Math.round(from[0]+(X-from[0])*i/n),cy=Math.round(from[1]+(Y-from[1])*i/n);for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){if(x*x+y*y>R*R+R)continue;const id=(cy+y)*W+cx+x;if(done.has(id))continue;done.add(id);cell(cx+x,cy+y,erase?0:k===2?(prevHue+0)%S:k===1?rand():1,(prevHue%10)/10)}}
 }
 let prevHue=1,rand=rng(1);const blob=(X,Y,cell)=>{const z=radius(lab.live)/13,c=rand()*6.283,C=Math.cos(c),S=Math.sin(c),R=Math.ceil(13*z);for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const i=Math.round((x*C+y*S)/z+9.5),l=Math.round((-x*S+y*C)/z+9.5),v=ORBIUM[l]?.[i]||0;if(v>.02)cell(X+x,Y+y,v,.5)}};
 // 今の盤面をRLEの文字列にする
 function snapshot(p){const d=new Float32Array(W*H*4);gl.bindFramebuffer(gl.FRAMEBUFFER,sim.read.fbo);gl.readPixels(0,0,W,H,gl.RGBA,gl.FLOAT,d);const k=kind(p);return writeRLE((x,y)=>{const v=d[((H-1-y)*W+x)*4];return k===1?Math.round(v*24):Math.round(v)},W,H)}
 return {
  snapshot,population:()=>population(lab.live),get gen(){return gen},get grid(){return [W,H]},
  advance(p){advance(p);ph=1;lab.redraw()},
  reset(p){prevHue=1;prevStroke=null;rand=rng(p.seed+77);parseRule(p.rule);parseRule(p.rule2);grid(p);maps(p);init(p);gen=0;acc=0;ph=1;lastEvent=0;histKey='';if(tower(p))record(p)},
  resize(){sim?.free();view?.free();sim=null},
  changed(k){if(sim&&['building','splitShape','split','winCell','wallUse'].includes(k))maps(lab.live)},
  pointer(type,q,p){if(type==='up'){prevStroke=null;return}if(type==='down')prevHue++;stroke(q,p,type==='down');lab.redraw()},
  step(p,frame){
   let n;if(p.beatStep){const beats=f=>lab.run('bpm',f)/60*p.perBeat,b=f=>Math.floor(beats(f)+1e-6);n=b(frame)-b(frame-1);const w=beats(frame);acc=w-Math.floor(w);const len=60/lab.state.bpm/p.perBeat;ph=Math.min(1,acc*len/.12)}
   else{acc+=p.rate*p.speed/30;n=Math.floor(acc);acc-=n;ph=p.rate*p.speed>=29.9||p.model==='line'&&p.style==='cells'?acc:Math.min(1,acc/Math.max(.02,p.ease))}
   for(let i=0;i<Math.min(n,8);i++){
    let ev=[0,0,0,0];const r=rng(p.seed*7+gen);if(p.disaster>0&&Math.floor(frame/30/p.disaster)>lastEvent){lastEvent=Math.floor(frame/30/p.disaster);ev=[r(),r(),p.disasterSize,1]}
    else if(p.rescue==='sow'&&gen%20===19&&population(p)<(p.model==='line'?.02:p.model==='ltl'?.05:.035))ev=[r(),r(),.35,2];
    advance(p,ev)}
  },
  scene:p=>solid(p)?{depth:true,samples:4}:{},
  render(to,p){
   const by=p.colorBy,line=p.model==='line',u={...lab.common(),loopCol:by==='tribe'||by==='state'&&kind(p)===2,byValue:by==='value',lift:kind(p)===1&&by==='value'?0:.0,gloss:p.gloss,lightAng:p.light*Math.PI/180};
   if(solid(p)){const c=lab.matrices(),n=tower(p)?layersOf(p):1,cols=Math.max(1,Math.min(n,Math.floor(4096/W)));if(!tower(p))prep(p,view);kit.draw(kit.program(BOXF,BOXV),{...u,f:tower(p)?hist.tex:view.tex,vp:c.vp,eye:c.eye,g:[W,H],tower:tower(p),layers:n,top,cols,ratio:W/H,height:p.height,gap:p.gap,ph,layerH:2/H*p.layerH,byTime:by==='time'},to,{count:36,instances:W*H*n,clear:[0,0,0,0],depth:true});return}
   prep(p,view);kit.draw(kit.program(VIEW),{...u,f:view.tex,fn:[W,H],style:{cells:0,glow:1,relief:2,neon:3,metal:4}[p.style],shape:{square:0,circle:1,diamond:2,round:3,ring:4}[p.cell],hex:p.hood==='hex',moving:line,win,winOn:!!win&&p.winCell,gap:p.gap,relief:p.relief,lineW:p.lineW,ph,scroll:line&&p.style==='cells'?(p.lineDown?1-ph:ph-1):0},to,{clear:[0,0,0,0]});
  }
 };
}
