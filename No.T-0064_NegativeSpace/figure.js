// 図と地（実体と空間）を描く部品。建物の開口と実体を距離の地図にして、白黒・縞・空洞の3通りに描き分ける
import {THREE,rng} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-14';
import {shader,fullscreen} from '../No.0000_Home/studio/architecture/relief.js?v=20261231-14';
// r:開口までの距離（実体がプラス・開口がマイナス）、g:建物の端までの距離。単位は画面の高さを10とした長さ
const cache=new WeakMap;
export function fieldOf(c,role){
 const b=c.b,key=b.regions.map(r=>role(r)>0?1:0).join('');let m=cache.get(b);if(!m)cache.set(b,m=new Map);if(m.has(key))return m.get(key);
 const n=b.W*b.H,L=b.label,cls=new Uint16Array(n),ins=new Uint16Array(n);for(let i=0;i<n;i++){const v=L[i];ins[i]=v?1:0;cls[i]=v&&key[v-1]==='0'?2:1}
 const a=distance(cls,b.W,b.H,2,false),o=distance(ins,b.W,b.H,0,true),h=THREE.DataUtils.toHalfFloat,lim=v=>Math.min(v,60),d=new Uint16Array(n*4),U=c.U;for(let i=0;i<n;i++){d[i*4]=h(lim(a[i]*U)*(cls[i]===2?-1:1));d[i*4+1]=h(lim(o[i]*U)*(ins[i]?1:-1))}
 const t=new THREE.DataTexture(d,b.W,b.H,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.keep=true;t.needsUpdate=true;if(m.size>3){m.values().next().value.dispose();m.delete(m.keys().next().value)}m.set(key,t);return t;
}
// 値がkeyの所とそうでない所の境目までの、正確な距離（画素）。edge=trueなら画面の端も境目に数える
function distance(a,W,H,key,edge){
 const g=new Float32Array(W*H),out=new Float32Array(W*H),big=1e5,m=Math.max(W,H)+2,f=new Float32Array(m),v=new Int32Array(m),z=new Float32Array(m+1);
 for(const inside of [true,false]){
  for(let x=0;x<W;x++){let d=edge?0:big;for(let y=0,i=x;y<H;y++,i+=W){d=(a[i]===key)===inside?d+1:0;g[i]=d}d=edge?0:big;for(let y=H-1,i=(H-1)*W+x;y>=0;y--,i-=W){d=(a[i]===key)===inside?d+1:0;if(d<g[i])g[i]=d}}
  for(let y=0;y<H;y++){const r=y*W,n=W+2;f[0]=f[n-1]=edge?0:big*big;for(let x=0;x<W;x++)f[x+1]=g[r+x]*g[r+x];let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;
   for(let q=1;q<n;q++){let s;do{const p=v[k];s=(f[q]+q*q-f[p]-p*p)/(2*q-2*p)}while(s<=z[k]&&--k>=0);k++;if(k<0)k=0;v[k]=q;z[k]=s;z[k+1]=1e20}
   k=0;for(let q=1;q<n-1;q++){while(z[k+1]<q)k++;if(f[q]>0){const p=v[k];out[r+q-1]=Math.sqrt((q-p)*(q-p)+f[p])-.5}}}
 }
 return out;
}
export const ORDERS=['all','ltr','rtl','btt','ttb','center','random'],SHAPES=['none','circle','band','checker','sector','diag'],LINES=['line','rings','radial','target','dots'],ENC=['fill','thick','dir','shift'];
const COMMON=`uniform sampler2D uIds,uField,uReg,uWall;uniform vec2 uRes,uWorld,uVp;uniform vec4 uBox;uniform float uCyc,uTr,uStag,uGrow,uE;uniform int uOrder,uUnitPx,uN;uniform vec3 uCol[6];
int idAt(vec2 uv){vec4 t=texelFetch(uIds,ivec2(clamp(vec2(uv.x,1.-uv.y)*uRes,vec2(0),uRes-1.)),0);return int(t.r*255.+.5)+int(t.g*255.+.5)*256;}
vec2 F(vec2 p){vec2 u=p/uWorld+.5;return texture(uField,vec2(u.x,1.-u.y)).rg;}
float rankAt(vec2 p,int id){vec4 r=texelFetch(uReg,ivec2(id,0),0);if(uOrder==0)return 0.;if(uUnitPx==0||uOrder==6)return uOrder==6?r.y:r.x;vec2 q=(p-uBox.xy)/uBox.zw;return uOrder==1?q.x+.5:uOrder==2?.5-q.x:uOrder==3?q.y+.5:uOrder==4?.5-q.y:length(q*uBox.zw)/length(uBox.zw)*2.;}
float inv(float k){float a=fract(uCyc-k*uStag);return smoothstep(0.,uTr,a)-smoothstep(.5,.5+uTr,a);}
`;
const FIG=COMMON+`uniform int uShape,uLine,uEnc,uColBy,uMode;uniform float uSize,uCount,uPh,uFreq,uAng,uOpp,uEdge,uTime,uBulge,uDuty;uniform vec2 uC;
float aa(float d,float w){return smoothstep(-w,w,d);}
float tri(float x){return abs(fract(x)-.5)*2.;}
float shapeAt(vec2 p){ // 反転させる図形。中が1
 vec2 q=p-uBox.xy;float S=uBox.w,w=fwidth(p.x);if(uShape==0)return 0.;
 if(uShape==1){float v=0.;for(int i=0;i<int(uCount);i++){float a=uTime*6.2832+float(i)*2.399,m=float(i+1);vec2 c=uC*uBox.zw*.5+vec2(cos(a),sin(a*(i%2==0?1.:-1.)))*uBox.zw*.26*(uCount>1.?1.:0.);float r=uSize*S*.5*(uCount>1.?.7+.3*sin(a+m):1.);float k=aa(r-length(q-c),w);v=v*(1.-k)+(1.-v)*k;}return v;}
 if(uShape==4){vec2 r=q-uC*uBox.zw*.5;float a=atan(r.y,r.x)/6.2832*uCount*2.+uTime*2.;return aa(sin(a*3.14159),fwidth(a)*2.+1e-4>1.?1.:w/max(length(r),.05)*uCount*2.);}
 float c=uSize*S*.5;
 if(uShape==2)return aa(sin((q.x/c+uTime*2.)*3.14159),w/c*3.2);if(uShape==5)return aa(sin(((q.x+q.y)/c/1.414+uTime*2.)*3.14159),w/c*3.2);
 float x=aa(sin((q.x/c+uTime*2.)*3.14159),w/c*3.2),y=aa(sin((q.y/c+.5)*3.14159),w/c*3.2);return x*(1.-y)+y*(1.-x);
}
float coord(vec2 p,vec2 f,float turn){float a=uAng+turn*1.5708;vec2 r=p-uVp;if(uLine==1)return abs(f.r)*(turn>.5?1.:1.);if(uLine==2)return atan(r.y,r.x)/6.2832*floor(uFreq*6.+.5)/uFreq;if(uLine==3)return length(r);return dot(p-uBox.xy,vec2(-sin(a),cos(a)));}
void main(){
 vec2 p=(vUv-.5)*uWorld,f=F(p);int id=idAt(vUv);float w=fwidth(p.x)*.8,g=f.r+uGrow,v=aa(g,w),I=inv(rankAt(p,id)),s=shapeAt(p);I=I*(1.-s)+(1.-I)*s;v=v*(1.-I)+(1.-v)*I;
 float ink=v,n=0.;
 if(uEnc>0){float dome=sqrt(clamp(1.-pow(1.-clamp(abs(f.r)/(uBox.w*.09),0.,1.),2.),0.,1.))*uBulge*uBox.w*.12*(v*2.-1.);
  float sg=uOpp>.5?v*2.-1.:1.;
  if(uLine==4){float a=uAng;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));vec2 q=m*(p-uBox.xy)*uFreq;q.y+=dome*uFreq;q.x+=uPh*sg;float d=length(fract(q)-.5),r=uEnc==3?.36:mix(.14,.62,uEnc==1?v:.6)*(.6+uDuty*.8);if(uEnc==3)d=length(fract(q+v*.5)-.5);ink=aa(r-d,w*uFreq);if(uEnc==2)ink=mix(1.-ink,ink,v);n=floor(q.x)+floor(q.y);}
  else{float x0=coord(p,f,0.),x1=uEnc==2&&uLine!=1?coord(p,f,1.):x0;float a=(x0+dome)*uFreq+uPh*sg,b=(x1+dome)*uFreq+uPh*sg,wa=uLine==2?uFreq*w/max(length(p-uVp),.05)*floor(uFreq*6.+.5)/uFreq/6.2832*2.:w*uFreq*2.*(1.+uBulge);
   if(uEnc==1){float d=mix(1.-uDuty*.45,uDuty*.45,v);ink=aa(tri(a)-d,wa);n=floor(a);}
   else if(uEnc==2){float i0=aa(tri(a)-1.+uDuty,wa),i1=uLine==1?1.-i0:aa(tri(b)-1.+uDuty,wa);ink=mix(i1,i0,v);n=floor(v>.5?a:b);}
   else{a+=v*.5;ink=aa(tri(a)-1.+uDuty,wa);n=floor(a);}}
 }
 if(uEdge>0.){float e=aa(uEdge-abs(g),w);ink=mix(ink,uEnc==0?1.-ink:1.,e);}
 vec3 A=uCol[0],B=uCol[1];if(uColBy==1&&uN>2){float r=texelFetch(uReg,ivec2(id,0),0).z;int k=int(floor(r*float(uN-1)-.0001));A=uCol[k==0?0:k+1];}if(uColBy==2&&uN>2){int k=int(mod(n,float(uN-1)));A=uCol[k==0?0:k+1];}
 o=uMode==1?vec4(vec3(ink),1.):uMode==2?vec4(vec3(v),1.):vec4(mix(B,A,ink),1.);
}`;
const CAVITY=COMMON+`uniform float uDn,uDp,uSoft,uAmb,uPow,uFog,uTex,uBandN,uBandPh,uBandA,uGlowB,uAo;uniform vec3 uLight;uniform int uMode;
float cl;float D(vec2 x){vec2 f=F(x);return min(cl*(f.r+uGrow),f.g);}
void main(){
 vec2 p=(vUv-.5)*uWorld;int id=idAt(vUv);if(id==0){o=vec4(0);return;}vec2 f=F(p);cl=f.r+uGrow>0.?1.:-1.;float I=inv(rankAt(p,id)),dep=cl>0.?uDp*I:uDn*(1.-I);
 vec2 dir=(p-uVp)/uE;float sp=length(dir),z=0.;bool side=false;vec2 x=p;
 if(dep>.001){for(int i=0;i<90;i++){float d=D(x);if(d<.004){side=true;break;}z+=max(d/max(sp,1e-4)*.96,.004);if(z>=dep){z=dep;break;}x=p+dir*z;}x=p+dir*z;}
 vec2 e=vec2(uWorld.x/uRes.x*1.5,0);vec3 N=vec3(0,0,1);if(side){vec2 g=vec2(D(x+e.xy)-D(x-e.xy),D(x+e.yx)-D(x-e.yx));N=vec3(normalize(g+1e-6),0.);}
 vec3 L=normalize(uLight);float nl=side?max(dot(N,L),0.):L.z,sh=1.;
 if(z>.01&&nl>0.){vec2 q=L.xy/L.z;for(int i=1;i<=36;i++){float t=z*float(i)/36.;float d=D(x+q*t+N.xy*.02);sh=min(sh,.5+.5*d/(uSoft*t+.01));}sh=clamp(sh,0.,1.);sh=sh*sh*(3.-2.*sh);}
 float ao=1.;if(dep>.001){float r=max(.12,min(dep,1.4)*.6);ao=side?mix(1.,smoothstep(0.,r,dep-z)*.6+.4,uAo):mix(1.,smoothstep(0.,r,D(x))*.65+.35,uAo);}
 float deep=1.-exp(-z*uFog),lit=(uAmb*ao+uPow*nl*sh*mix(1.,ao,.5));
 vec2 uv=(side?p:x)/uWorld+.5;vec3 al=mix(uCol[0],uCol[0]*texture(uWall,uv).rgb*1.5,uTex);
 float band=0.;if(uBandA>0.&&dep>.001){float a=z*uBandN-uBandPh,w=fwidth(a);w=min(w,1.);band=side?mix(smoothstep(.5-w,.5+w,abs(fract(a)-.5)*2.),.5,smoothstep(.5,1.,w)):0.;}
 vec3 A=uCol[0];if(uN>2&&side&&uBandA>0.){int k=int(mod(floor(z*uBandN-uBandPh+.5),float(uN-1)));A=uCol[k==0?0:k+1];}
 vec3 c=al*lit;if(side&&uBandA>0.)c=mix(c,mix(uCol[1],A,band)*(.35+lit),uBandA);
 c=mix(c,uCol[1]*(uGlowB>0.?.2+uGlowB*1.6:.35),deep);
 if(uMode==1)c=vec3(min(1.,lit)*(1.-deep*.9));if(uMode==3)c=vec3(1.-z/max(uDn,uDp));
 o=vec4(c,1.);
}`;
export function createFigure(c,role){
 const b=c.b,n=b.regions.length,data=new Float32Array((n+1)*4),reg=new THREE.DataTexture(data,n+1,1,THREE.RGBAFormat,THREE.FloatType);reg.minFilter=reg.magFilter=THREE.NearestFilter;
 const ids=new Uint8Array(b.W*b.H*4);for(let i=0;i<b.label.length;i++){ids[i*4]=b.label[i]&255;ids[i*4+1]=b.label[i]>>8}
 const idTex=new THREE.DataTexture(ids,b.W,b.H);idTex.minFilter=idTex.magFilter=THREE.NearestFilter;idTex.unpackAlignment=1;idTex.needsUpdate=true;
 const white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;const w=c.wall,cols=Array.from({length:6},()=>new THREE.Vector3);
 const common={uIds:idTex,uField:fieldOf(c,role),uReg:reg,uWall:white,uRes:new THREE.Vector2(b.W,b.H),uWorld:new THREE.Vector2(c.w,10),uVp:new THREE.Vector2,uBox:new THREE.Vector4(w.cx,w.cy,w.w,w.h),uCyc:0,uTr:.2,uStag:0,uGrow:0,uE:20,uOrder:0,uUnitPx:0,uN:2,uCol:cols};
 const fig=shader(FIG,{...common,uShape:0,uLine:0,uEnc:0,uColBy:0,uMode:0,uSize:.5,uCount:1,uPh:0,uFreq:2,uAng:0,uOpp:0,uEdge:0,uTime:0,uBulge:0,uDuty:.5,uC:new THREE.Vector2});
 const cav=shader(CAVITY,{...common,uDn:3,uDp:3,uSoft:.1,uAmb:.2,uPow:1,uFog:.1,uTex:0,uBandN:2,uBandPh:0,uBandA:0,uGlowB:0,uAo:1,uLight:new THREE.Vector3(0,1,1),uMode:0});
 let rt=null;const set=(m,q)=>{for(const [k,v] of Object.entries(q)){const u=m.uniforms[k];if(!u)continue;if(Array.isArray(v)&&u.value.set)u.value.set(...v);else u.value=v}};
 return {
  rank(k,seed){for(const r of b.regions){const x=(r.cx-b.wall.x0)/b.w,y=(b.wall.y1-r.cy)/b.h,o=(r.index+1)*4;data[o]=k==='ltr'?x:k==='rtl'?1-x:k==='btt'?y:k==='ttb'?1-y:k==='center'?Math.hypot((x-.5)*b.w,(y-.5)*b.h)/Math.hypot(b.w,b.h)*2:0;data[o+1]=rng(seed*31+r.index)();data[o+2]=rng(seed*17+r.index*7+5)();if(k==='random')data[o]=data[o+1]}reg.needsUpdate=true;return i=>data[(i+1)*4]},
  colors(list){const k=Math.min(6,list.length);for(let i=0;i<k;i++){const q=new THREE.Color(list[i]);cols[i].set(q.r,q.g,q.b)}if(k===1)cols[1].set(0,0,0);return Math.max(2,k)},
  figure(q,target){set(fig,q);fullscreen(c.renderer,fig,target)},cavity(q,target){set(cav,q);if(!q.uWall)cav.uniforms.uWall.value=white;fullscreen(c.renderer,cav,target)},
  sheet(q,W,H){if(!rt||rt.width!==W||rt.height!==H){rt?.dispose();rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,depthBuffer:false,colorSpace:THREE.LinearSRGBColorSpace,generateMipmaps:false});rt.texture.keep=true}this.figure(q,rt);return rt.texture},
  dispose(){rt?.dispose();reg.dispose();idTex.dispose();white.dispose();fig.dispose();cav.dispose()}};
}
