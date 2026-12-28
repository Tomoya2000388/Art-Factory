// 粒子の共通部品。位置は幅1024の32ビット浮動小数テクスチャに並べる（id → (id%1024, id/1024)）。
import {HEAD,LIB} from './gl.js?v=20261229-5';
export const TW=1024;
export const rows=n=>Math.ceil(n/TW);
export const AT=`ivec2 pid(int i){return ivec2(i&1023,i>>10);}`;

// ---------- 近傍探索 ----------
// 空間を格子に分け、1つの升に入っている粒の番号をK個まで記録する。
// 「まだ記録していない中でいちばん小さい鍵」を奥行きテストで選ぶ、をK回くり返すので、升ごとの一覧を正確に作れる。
export const GRID_GLSL=AT+`
uniform sampler2D gTex,gCnt;uniform ivec3 gDim;uniform ivec2 gAt;uniform int gK,gWrap;uniform vec3 gLo,gCell;
ivec3 gCellOf(vec3 p){return clamp(ivec3(floor((p-gLo)/gCell)),ivec3(0),gDim-1);}
// 升cのk番目にいる粒の番号。いなければ-1
int gGet(ivec3 c,int k){if(gWrap>0)c=(c+gDim)%gDim;else if(any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,gDim)))return -1;
 ivec2 q=ivec2(c.x+(c.z%gAt.x)*gDim.x,c.y+(c.z/gAt.x)*gDim.y+k*gAt.y);return int(texelFetch(gTex,q,0).r)-1;}
// 升に入り切らなかった粒の分だけ、記録できた粒の重みを増やす（平均として正しい合計になる）
float gWeight(ivec3 c){if(gWrap>0)c=(c+gDim)%gDim;else if(any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,gDim)))return 1.;return max(1.,texelFetch(gCnt,ivec2(c.x+(c.z%gAt.x)*gDim.x,c.y+(c.z/gAt.x)*gDim.y),0).r/float(gK));}
vec3 gDelta(vec3 d){if(gWrap>0){vec3 s=gCell*vec3(gDim);d-=s*round(d/s);}return d;}
`;
export function createGrid(kit){
 const {gl}=kit;let slots=[],counts=null,atlas=null,key='',now=null;
 const VS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D pos,prev;uniform ivec3 gDim;uniform ivec2 gAt;uniform vec3 gLo,gCell;uniform int k;uniform uint n,salt;flat out float vId;${AT}
uint keyOf(int i){return (uint(i)*7919U+salt)%n;}
void main(){int i=gl_VertexID;vec4 p=texelFetch(pos,pid(i),0);vId=float(i+1);gl_PointSize=1.;
 ivec3 c=clamp(ivec3(floor((p.xyz-gLo)/gCell)),ivec3(0),gDim-1);ivec2 q=ivec2(c.x+(c.z%gAt.x)*gDim.x,c.y+(c.z/gAt.x)*gDim.y);uint key=keyOf(i);
 if(k>0){int o=int(texelFetch(prev,q,0).r)-1;if(o<0||key<=keyOf(o)){gl_Position=vec4(2,2,2,1);return;}}
 vec2 s=vec2(gDim.x*gAt.x,gAt.y);gl_Position=vec4((vec2(q)+.5)/s*2.-1.,(float(key)+.5)/float(n)*1.98-.99,1);}`;
 const FS=HEAD+`flat in float vId;out vec4 o;void main(){o=vec4(vId,0,0,1);}`;
 return {
  // lo・hi：範囲、radius：相互作用の届く距離（升の一辺になる）
  build(pos,n,{lo,hi,radius,K=8,wrap=false,salt=0}){
   const dim=lo.map((a,i)=>Math.max(1,Math.min(200,Math.floor((hi[i]-a)/radius+1e-6))));if(wrap)for(let i=0;i<3;i++)if(dim[i]===2)dim[i]=1;
   const cell=dim.map((d,i)=>(hi[i]-lo[i])/d);let tx=Math.max(1,Math.round(Math.sqrt(dim[2]*dim[1]*K/dim[0])));tx=Math.min(tx,dim[2],Math.floor(kit.maxTex/dim[0]));const w=dim[0]*tx,h=dim[1]*Math.ceil(dim[2]/tx),k=[w,h,K].join();
   if(h*K>kit.maxTex)throw Error('相互作用の距離が小さすぎます。');
   if(k!==key){slots.forEach(t=>t.free());counts?.free();if(atlas)gl.deleteTexture(atlas);slots=Array.from({length:2},()=>kit.target(w,h,'r32f',{depth:true}));counts=kit.target(w,h,'r16f');atlas=kit.texture(w,h*K,'r32f');key=k}
   const u={pos,gDim:dim,gAt:[tx,h],gLo:lo,gCell:cell,n,salt:salt*48271%n},p=kit.program(FS,VS);
   kit.draw(kit.program(HEAD+'out vec4 o;void main(){o=vec4(1);}',VS),{...u,k:0,prev:kit.blank},counts,{mode:'points',count:n,clear:[0,0,0,0],blend:'add'});
   for(let i=0;i<K;i++){const t=slots[i%2];kit.draw(p,{...u,k:i,prev:slots[(i+1)%2].tex},t,{mode:'points',count:n,clear:[0,0,0,0],depth:true});gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,i*h,0,0,w,h)}
   return now={gTex:atlas,gCnt:counts.tex,gDim:dim,gAt:[tx,h],gK:K,gWrap:wrap?1:0,gLo:lo,gCell:cell};
  },
  get uniforms(){return now}
 };
}

// ---------- 軌跡（帯） ----------
// 位置の履歴をテクスチャに輪のように書き込み、太さのある帯として描く
const RV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D hist;uniform int L,rowsN,head,filled,skip;uniform mat4 vp;uniform vec2 px;uniform float width,jump,taper,persp;out float vT,vC,vS;flat out int vI;out vec3 vP;out float vZ;out vec2 vN;
vec4 at(int i,int k){int r=((head-k)%L+L)%L;return texelFetch(hist,ivec2(i&1023,(i>>10)+r*rowsN),0);}
void main(){int i=gl_InstanceID*skip,k=gl_VertexID/2;float s=float(gl_VertexID%2)*2.-1.;int m=max(filled-1,1);k=min(k,m);
 vec4 p=at(i,k),a=at(i,max(k-1,0)),b=at(i,min(k+1,m));vT=float(k)/float(max(L-1,1));vC=p.w;vS=s;vI=i;vP=p.xyz;
 bool cut=distance(p.xyz,a.xyz)>jump||distance(p.xyz,b.xyz)>jump||p.w<-1e5||filled<2;
 vec4 q=vp*vec4(p.xyz,1),qa=vp*vec4(a.xyz,1),qb=vp*vec4(b.xyz,1);
 // 途切れる所は太さを0にして、離れた点どうしを線で結ばない
 if(q.w<=.05||qa.w<=.05||qb.w<=.05)cut=true;
 vec2 d=(qa.xy/qa.w-qb.xy/qb.w)/px;float l=length(d);d=l>1e-5?d/l:vec2(1,0);float w=width*mix(1.,1.-vT,taper)*(persp>0.?persp/q.w:1.);
 if(!cut)q.xy+=vec2(-d.y,d.x)*s*max(w,.6)*px*q.w;gl_Position=q;vZ=q.w;vN=vec2(-d.y,d.x);}`;
const RF=HEAD+LIB+`in float vT,vC,vS;in vec3 vP;flat in int vI;in float vZ;in vec2 vN;out vec4 o;uniform float fog,camD,tube;uniform float alpha,fadePow,soft,flow,uTime,minW;uniform int colorBy;uniform float shine;
void main(){float e=mix(1.,1.-vS*vS,soft),a=alpha*pow(max(1.-vT,0.),fadePow)*e;float t=colorBy==0?clamp(vC,0.,1.):colorBy==1?1.-vT:hi(vI,3);vec3 c=pal(t);
 if(flow>0.){float k=fract(vT*2.+uTime*.7*flow+hi(vI,9));c*=.35+2.2*smoothstep(.75,1.,k);}
 c+=shine*(1.-abs(vS))*.5*c;
 if(tube>0.){float z=sqrt(max(1.-vS*vS,0.)),d=max(dot(vec3(normalize(vN)*vS,z),normalize(vec3(-.4,.6,.75))),0.);c=c*(.18+.9*d)+pow(d,28.)*.55*tube;}
 float f=exp(-max(vZ-camD,0.)*fog);if(tube>0.)c*=f;else a*=f;o=vec4(c*a,a);}`;
export function createRibbons(kit){
 let hist=null,n=0,L=0,head=-1,filled=0;const COPY=HEAD+AT+`uniform sampler2D pos,extra;uniform int off,useW;out vec4 o;void main(){ivec2 q=ivec2(gl_FragCoord.xy)-ivec2(0,off);vec4 p=texelFetch(pos,q,0);o=vec4(p.xyz,useW>0?p.w:texelFetch(extra,q,0).r);}`;
 return {
  setup(count,length){length=Math.max(2,Math.min(length,Math.floor(Math.min(kit.maxTex,4096)/rows(count))));if(count!==n||length!==L){hist?.free();n=count;L=length;hist=kit.target(TW,rows(n)*L,'rgba32f')}head=-1;filled=0;return L},
  // 今の位置を履歴に足す。valueは配色に使う値（省略時は位置のw成分）
  push(pos,value=null){head=(head+1)%L;filled=Math.min(L,filled+1);const r=rows(n);kit.draw(kit.program(COPY),{pos,extra:value,off:head*r,useW:value?0:1},hist,{view:[0,head*r,TW,r]})},
  draw(to,vp,common,{width=2,alpha=.8,taper=1,fadePow=1,soft=.7,jump=.5,colorBy=0,flow=0,blend='add',persp=0,skip=1,shine=0,depth=false,write=false,fog=0,camD=3,tube=0}={}){if(filled<2)return;kit.draw(kit.program(RF,RV),{...common,hist:hist.tex,L,rowsN:rows(n),head,filled,vp,px:[2/to.w,2/to.h],width:width*to.h/1080,jump,taper,alpha,fadePow,soft,colorBy,flow,persp,skip,shine,fog,camD,tube},to,{mode:'strip',count:Math.min(L,filled)*2,instances:Math.floor(n/skip),blend,depth,write})},
  get length(){return L},get filled(){return filled}
 };
}
// 文字・画像の形から、粒の数だけ点を選ぶ（xは比率、yは-1〜1）
export function samplePoints(field,n,random,{size=.9,depth=0}={}){
 const {data,w,h}=field,cum=new Float32Array(data.length);let s=0;for(let i=0;i<data.length;i++){s+=data[i]>.35?data[i]:0;cum[i]=s}
 const out=new Float32Array(TW*rows(n)*4);if(!s)return null;
 for(let i=0;i<n;i++){const t=(i+random())/n*s;let a=0,b=cum.length-1;while(a<b){const m=a+b>>1;cum[m]<t?a=m+1:b=m}out.set([((a%w+random())/w*2-1)*w/h*size,((Math.floor(a/w)+random())/h*2-1)*size,(random()-.5)*depth,1],i*4)}
 // 番号順だと下から埋まるので、並びを混ぜる
 for(let i=n-1;i>0;i--){const j=Math.floor(random()*(i+1));for(let k=0;k<4;k++){const x=out[i*4+k];out[i*4+k]=out[j*4+k];out[j*4+k]=x}}
 return out;
}
// 建物の黒い所までの距離（中は負）と、離れる向き。xに距離、yzに向き
export function maskSdf(lab){
 const {kit}=lab,{gl}=kit,h=270,w=Math.round(270*lab.size[0]/lab.size[1]),m=lab.maskField(w,h);if(!m)return null;
  // 障害物までの距離（中は負）。上下左右と斜めの2回走査で求める
  const dist=inside=>{const d=new Float32Array(w*h);for(let i=0;i<w*h;i++)d[i]=(m[i]>.5)===inside?0:1e4;const f=(i,j,c)=>{if(d[j]+c<d[i])d[i]=d[j]+c};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(x)f(i,i-1,1);if(y){f(i,i-w,1);if(x)f(i,i-w-1,1.414);if(x<w-1)f(i,i-w+1,1.414)}}for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(x<w-1)f(i,i+1,1);if(y<h-1){f(i,i+w,1);if(x)f(i,i+w-1,1.414);if(x<w-1)f(i,i+w+1,1.414)}}return d};
  const a=dist(true),b=dist(false),o=new Float32Array(w*h*4),s=i=>(a[i]-b[i])*2/h;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,gx=s(y*w+Math.min(w-1,x+1))-s(y*w+Math.max(0,x-1)),gy=s(Math.min(h-1,y+1)*w+x)-s(Math.max(0,y-1)*w+x),l=Math.hypot(gx,gy)||1;o.set([s(i),gx/l,gy/l,1],i*4)}
 const t=kit.texture(w,h,'rgba16f',{linear:true});gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.FLOAT,o);return t;
}
