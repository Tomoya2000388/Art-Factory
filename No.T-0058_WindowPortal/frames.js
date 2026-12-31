// 窓の形から、壁の穴・枠・厚み・閉じた窓・桟を作る
import {THREE} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-14';
const V2=THREE.Vector2;
export const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2};
// 左回りにそろえ、近すぎる点を除いた輪郭
export const ring=p=>{let q=p.filter((v,i)=>{const n=p[(i+1)%p.length];return Math.hypot(v[0]-n[0],v[1]-n[1])>1e-3});return area(q)<0?q.reverse():q};
// 輪郭を内側へ d だけ寄せる
export function inset(p,d){const n=p.length;return p.map((v,i)=>{const a=p[(i+n-1)%n],b=p[(i+1)%n],e=[v[0]-a[0],v[1]-a[1]],f=[b[0]-v[0],b[1]-v[1]],l=Math.hypot(...e)||1,m=Math.hypot(...f)||1,n1=[-e[1]/l,e[0]/l],n2=[-f[1]/m,f[0]/m],s=[n1[0]+n2[0],n1[1]+n2[1]],k=Math.max(.35,1+n1[0]*n2[0]+n1[1]*n2[1]);return [v[0]+s[0]*d/k,v[1]+s[1]*d/k]})}
const path=p=>p.map(v=>new V2(v[0],v[1]));
export const shape=(p,holes=[])=>{const s=new THREE.Shape(path(p));for(const h of holes)s.holes.push(new THREE.Path(path(h)));return s};
export const face=(p,z=0)=>new THREE.ShapeGeometry(shape(p)).translate(0,0,z);
// 窓の数だけ穴の開いた壁
export function holedWall(c,list){return c.uv(new THREE.ShapeGeometry([shape([[-c.w/2,-5],[c.w/2,-5],[c.w/2,5],[-c.w/2,5]],list.map(w=>w.ring)),...list.flatMap(w=>w.islands.map(p=>shape(p)))]))}
// 壁の厚み（内側を向いた帯）
export function reveal(p,z0,z1){const pos=[],n=p.length;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];pos.push(a[0],a[1],z0,a[0],a[1],z1,b[0],b[1],z1,a[0],a[1],z0,b[0],b[1],z1,b[0],b[1],z0)}
 // 左回りの輪郭では、内側は進む向きの左
 const g=new THREE.BufferGeometry;for(let i=0;i<pos.length;i+=9){const A=pos.slice(i,i+9);if(false)pos.splice(i,9,...A)}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(pos.length/3*2),2));g.computeVertexNormals();
 const q=g.attributes.normal.array,e=[p[1][0]-p[0][0],p[1][1]-p[0][1]];if(q[0]*-e[1]+q[1]*e[0]<0){const P=g.attributes.position.array;for(let i=0;i<P.length;i+=9)for(let k=0;k<3;k++){const t=P[i+3+k];P[i+3+k]=P[i+6+k];P[i+6+k]=t}g.computeVertexNormals()}return g}
// 窓の内側に沿う額縁
export function frame(p,w,depth){const g=new THREE.ExtrudeGeometry(shape(p,[inset(p,w)]),{depth,bevelEnabled:false});g.translate(0,0,-depth);return g}
export function merge(list){let n=0;const L=list.map(g=>{const o=g.index?g.toNonIndexed():g;if(o!==g)g.dispose();n+=o.attributes.position.count;return o}),out=new THREE.BufferGeometry;for(const [k,s] of [['position',3],['normal',3],['uv',2]]){const a=new Float32Array(n*s);let i=0;for(const g of L){if(g.attributes[k])a.set(g.attributes[k].array,i);i+=g.attributes.position.count*s}out.setAttribute(k,new THREE.BufferAttribute(a,s))}L.forEach(g=>g.dispose());return out}
// Lineの線を太らせた、窓の桟の絵
export function barsTexture(b,px){if(!b.masks.line)return null;const k=Math.min(1,2560/b.W),W=Math.round(b.W*k),H=Math.round(b.H*k),c=document.createElement('canvas');c.width=b.W;c.height=b.H;const g=c.getContext('2d'),m=g.createImageData(b.W,b.H);for(let i=0;i<b.masks.line.length;i++){m.data[i*4]=m.data[i*4+1]=m.data[i*4+2]=255;m.data[i*4+3]=b.masks.outside[i]<128?b.masks.line[i]:0}g.putImageData(m,0,0);
 const o=document.createElement('canvas');o.width=W;o.height=H;const q=o.getContext('2d'),R=Math.max(1,px*k),n=Math.max(8,Math.ceil(R*3));q.drawImage(c,0,0,W,H);for(let r=R;r>.4;r-=1.2)for(let i=0;i<n;i++)q.drawImage(c,Math.cos(i/n*6.2832)*r,Math.sin(i/n*6.2832)*r,W,H);const t=new THREE.CanvasTexture(o);t.anisotropy=8;return t}
// 閉じた窓。open が 0→1 で開く。mode: 1=円, 2=上へ巻き上げ, 3=左右に分かれる, 4=溶ける, 5=両開きの扉
export function patchPanel(m,u){m.onBeforeCompile=o=>{Object.assign(o.uniforms,u);o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position;');
  o.fragmentShader=o.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vQ;uniform float pOpen,pMode,pSide,pBlack;uniform vec4 pBox;uniform vec3 pGlow;float ph(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float pn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+vec2(1,1)),f.x),f.y);}`)
  .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nvec2 pq=(vQ.xy-pBox.xy)/pBox.zw;float pe=9.;if(pMode<1.5){pe=length((vQ.xy-pBox.xy)/max(pBox.z,pBox.w))-pOpen*1.45;}else if(pMode<2.5)pe=(pq.y+1.)*.5-pOpen*1.02;else if(pMode<3.5)pe=abs(pq.x)-pOpen*1.02;else if(pMode<4.5){float n=pn(vQ.xy*3.)*.55+pn(vQ.xy*9.)*.3+pn(vQ.xy*25.)*.15;pe=(n-.12)/.76-pOpen*1.04;}else{if(pq.x*pSide<0.)discard;}if(pe<0.&&pOpen>0.)discard;`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\nif(pBlack>.5){diffuseColor.rgb*=0.;totalEmissiveRadiance*=0.;}if(pMode<4.5&&pOpen>0.)totalEmissiveRadiance+=pGlow*(exp(-pe*16.)*3.+exp(-pe*4.)*.35);`)};m.customProgramCacheKey=()=>'portalPanel';return m}
// 建物の外まで映すときの壁。輪郭の内側だけを張る
export function outlineWall(c,list){const inside=(p,q)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(a[1]>q[1]!==b[1]>q[1]&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])r=!r}return r},P=(c.outline||[]).map(ring).filter(p=>p.length>2),clampY=(w,p)=>{const y=Math.min(...p.map(v=>v[1]))+.004;return w.ring.map(v=>[v[0],Math.max(v[1],y)])};
 if(!P.length)return holedWall(c,list);return c.uv(new THREE.ShapeGeometry([...P.map(p=>shape(p,list.filter(w=>inside(p,[w.cx,w.cy])).map(w=>clampY(w,p)))),...list.flatMap(w=>w.islands.map(p=>shape(p)))]))}
