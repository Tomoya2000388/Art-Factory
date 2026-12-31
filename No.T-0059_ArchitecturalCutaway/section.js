// 断面の形（外周・床・仕切り）と、外壁の開き方
import {THREE} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-14';
import {inset,shape,ring,area} from './frames.js?v=20261231-14';
export {area};
// 多角形を四角で切り取る（Sutherland–Hodgman）
export function clip(poly,x0,y0,x1,y1){let P=poly;for(const [k,v,s] of [[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]]){const Q=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],A=(a[k]-v)*s>=0,B=(b[k]-v)*s>=0;if(A)Q.push(a);if(A!==B){const t=(v-a[k])/(b[k]-a[k]);Q.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}P=Q;if(P.length<3)return []}return ring(P)}
export const bbox=P=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of P){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return {x0,y0,x1,y1,w:x1-x0,h:y1-y0,cx:(x0+x1)/2,cy:(y0+y1)/2}};
export const spans=(polys,y)=>{const L=[];for(const p of polys){const X=[];for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],b=p[i];if(a[1]>y!==b[1]>y)X.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))}X.sort((a,b)=>a-b);for(let i=0;i+1<X.length;i+=2)L.push([X[i],X[i+1]])}return L.sort((a,b)=>a[0]-b[0])};
// 階の区切り。0=検出した階。数を変えたときは、窓を横切らない高さへ寄せる
export function levels(c,n,shift){
 const {wall}=c,win=c.regions.filter(r=>r.type==='window'||r.type==='door'),free=y=>win.filter(w=>w.y0<y-.02&&w.y1>y+.02).length<=win.length*.04,snap=(y,room)=>{if(free(y))return y;for(let d=.02;d<room;d+=.04)for(const s of [-1,1])if(free(y+s*d))return y+s*d;return y};
 let F=(c.floors?.length?c.floors:[{y0:wall.y0,y1:wall.y1}]).map(f=>[f.y0,f.y1]).sort((a,b)=>a[0]-b[0]);const H=F.map(f=>f[1]-f[0]).sort((a,b)=>a-b),med=H[H.length>>1];
 if(n>0){const top=F.at(-1)[1],bot=F[0][0],h=(top-bot)/n,Y=[bot];for(let i=1;i<n;i++)Y.push(snap(bot+h*i,h*.42));Y.push(top);F=Y.slice(1).map((y,i)=>[Y[i],y]).filter(f=>f[1]-f[0]>.12)}
 else{const L=F.at(-1);if(F.length>1&&L[1]-L[0]>med*1.4){const lim=Math.max(L[0]+med*.8,...win.filter(w=>w.cy>L[0]&&w.cy<L[0]+med&&w.w<wall.w).map(w=>w.y1+.12)),y=Math.min(L[1]-med*.3,lim);if(y>L[0]+med*.5)F.splice(-1,1,[L[0],y],[y,L[1]])}}
 if(shift)F.forEach((f,i)=>{const d=shift*(f[1]-f[0])*.5;if(i)f[0]+=d;if(i<F.length-1)f[1]+=d});return F;
}
// 1つの階を部屋に分ける位置。窓を横切らない所だけを使う
export function walls(a,b,win,target,rnd){
 const W=win.filter(w=>w.x1>a&&w.x0<b).sort((p,q)=>p.x0-q.x0),cand=[];let e=-1e9;W.forEach((w,i)=>{if(i&&w.x0>e+.02)cand.push((w.x0+e)/2);e=Math.max(e,w.x1)});const out=[];let last=a,goal=target*(.75+.6*rnd());
 if(cand.length<1&&b-a>target*1.7){const n=Math.round((b-a)/target);for(let i=1;i<n;i++){const x=a+(b-a)*i/n;if(!W.some(w=>x>w.x0&&x<w.x1))out.push(x)}return out}
 for(const x of cand)if(x-last>=goal&&b-x>=target*.55){out.push(x);last=x;goal=target*(.75+.6*rnd())}return out;
}
// 2つの輪郭の間の帯
export function band(p,q){const P=[];p.forEach((a,i)=>{const j=(i+1)%p.length,b=p[j],c=q[i],d=q[j];P.push(...a,0,...d,0,...b,0,...a,0,...c,0,...d,0)});const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.computeVertexNormals();return g}
export const CUT=`uniform float uA,uB,uDir,uRag,uLens;uniform vec4 uBox;uniform vec3 uEye;
float ch(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y);}
float cutE(vec2 p){vec2 u=(p-uBox.xy)/uBox.zw;float e;if(uLens>.5)e=length(p-uEye.xy)/max(.001,uEye.z);else if(uDir<.5)e=u.x;else if(uDir<1.5)e=1.-u.x;else if(uDir<2.5)e=u.y;else if(uDir<3.5)e=1.-u.y;else if(uDir<4.5)e=length((p-uBox.xy-uBox.zw*.5)/uBox.zw)*1.4142;else e=(u.x+u.y)*.5;
 float a=cn(p*1.3)*.5+cn(p*4.)*.32+cn(p*13.)*.18;return e+(a-.5)*uRag;}`;
// 壁の素材に切り抜きを足す。side: 動く板の範囲 [x0,x1,y0,y1]
export function patchCut(m,u,{pane}={}){
 m.onBeforeCompile=o=>{Object.assign(o.uniforms,u,{uPane:{value:pane||new THREE.Vector4(-1e6,1e6,-1e6,1e6)}});o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position;');
  o.fragmentShader=o.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vQ;uniform vec4 uPane;uniform vec3 uGlow;${CUT}`).replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nif(vQ.x<uPane.x||vQ.x>uPane.y||vQ.y<uPane.z||vQ.y>uPane.w)discard;float ce=cutE(vQ.xy);if(ce>uA&&ce<uB)discard;`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n{float d=min(abs(ce-uA),abs(ce-uB))*(uLens>.5?uEye.z:(uDir<1.5?uBox.z:uDir<3.5?uBox.w:max(uBox.z,uBox.w)*.7));if(uB>-.2&&uA<1.3)totalEmissiveRadiance+=uGlow*exp(-d*3.);}`)};
 m.customProgramCacheKey=()=>'cutWall';return m}
// 壁を小さなかけらに分けた1つの形。頂点の側で動かす。windows は絵で抜く
export function rubble(c,x0,y0,x1,y1,size,t,rnd,dirOf){
 const nx=Math.max(4,Math.round((x1-x0)/size)),ny=Math.max(3,Math.round((y1-y0)/size*1.6)),pos=[],nor=[],uv=[],ce=[],rn=[],g=new THREE.BoxGeometry(1,1,1).toNonIndexed(),P=g.attributes.position.array,N=g.attributes.normal.array;
 for(let j=0;j<ny;j++){const h=(y1-y0)/ny,w=(x1-x0)/nx,off=j%2?w/2:0;for(let i=j%2?-1:0;i<nx;i++){const a=Math.max(x0,x0+i*w+off),b=Math.min(x1,x0+(i+1)*w+off);if(b-a<.01)continue;const cx=(a+b)/2,cy=y0+h*(j+.5),r=[rnd(),rnd(),rnd()],e=dirOf(cx,cy);for(let k=0;k<108;k+=3){const x=cx+P[k]*(b-a),y=cy+P[k+1]*h,z=(P[k+2]-.5)*t;pos.push(x,y,z);nor.push(N[k],N[k+1],N[k+2]);uv.push(x/c.w+.5,y/10+.5);ce.push(cx,cy,-t/2,e);rn.push(...r)}}}
 g.dispose();const o=new THREE.BufferGeometry;for(const [k,a,n] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['aC',ce,4],['aR',rn,3]])o.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),n));return o}
export function patchRubble(m,u,holes){m.onBeforeCompile=o=>{Object.assign(o.uniforms,u,{uHole:{value:holes}});
  const fn=`attribute vec4 aC;attribute vec3 aR;uniform float uB,uFall,uSpan;varying vec2 vH;mat3 rot(vec3 a,float t){a=normalize(a);float s=sin(t),c=cos(t),k=1.-c;return mat3(c+a.x*a.x*k,a.y*a.x*k+a.z*s,a.z*a.x*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.z*a.y*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k);}float kT(){return clamp((uB*(1.+uSpan)-aC.w-aR.x*.08)/uSpan,0.,1.);}`;
  o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\n'+fn).replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nfloat kt=kT();mat3 rm=rot(aR-.5+vec3(.001),kt*(3.+6.*aR.y));objectNormal=rm*objectNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=uv;transformed=rm*(transformed-aC.xyz)*(1.-smoothstep(.75,1.,kt))+aC.xyz+vec3((aR.x-.5)*uFall*.35*kt,uFall*(.12*kt-1.15*kt*kt),uFall*(.1+.35*aR.z)*kt);');
  o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vH;uniform sampler2D uHole;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(texture2D(uHole,vH).r>.5)discard;')};m.customProgramCacheKey=()=>'cutRubble';return m}
// 窓と、建物の外を白く塗った絵
export function holeTexture(c,wins,outline){const W=2560,H=Math.round(W*10/c.w),v=document.createElement('canvas');v.width=W;v.height=H;const g=v.getContext('2d'),X=x=>(x/c.w+.5)*W,Y=y=>(.5-y/10)*H,path=L=>{g.beginPath();for(const p of L){p.forEach((q,i)=>g[i?'lineTo':'moveTo'](X(q[0]),Y(q[1])));g.closePath()}};g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#000';path(outline);g.fill('evenodd');g.fillStyle='#fff';for(const w of wins){path(w.loops);g.fill('evenodd')}const t=new THREE.CanvasTexture(v);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t}
export {inset,shape,ring};
