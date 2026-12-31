// 人の頭。MakeHuman（CC0）の頭部と表情を読み込み、細分化してなめらかにする。表情はモーフで切り替わる
import {THREE} from './base/kit.js?v=20261231-13';
// Catmull-Clark の1段。位置にも表情の差分にも、同じ重みをかける
function subdivide(n,Q,layers){
 const E=new Map,ends=[],ef=[],f=Q.length/4,vf=Array.from({length:n},()=>[]),ve=Array.from({length:n},()=>[]),fe=new Int32Array(f*4).fill(-1),corners=[];
 for(let i=0;i<f;i++){const q=[...Q.subarray(i*4,i*4+4)];if(q[2]===q[3])q.pop();corners.push(q);q.forEach((a,j)=>{const b=q[(j+1)%q.length],k=a<b?a*65536+b:b*65536+a;let e=E.get(k);if(e===undefined){e=ends.length;E.set(k,e);ends.push([a,b]);ef.push([]);ve[a].push(e);ve[b].push(e)}ef[e].push(i);fe[i*4+j]=e;vf[a].push(i)})}
 const m=ends.length,N=n+m+f,out=layers.map(P=>{const R=new Float32Array(N*3);for(let c=0;c<3;c++){
  const fp=i=>R[(n+m+i)*3+c];corners.forEach((q,i)=>{let s=0;for(const v of q)s+=P[v*3+c];R[(n+m+i)*3+c]=s/q.length});
  ends.forEach(([a,b],e)=>{const s=P[a*3+c]+P[b*3+c];R[(n+e)*3+c]=ef[e].length===2?(s+fp(ef[e][0])+fp(ef[e][1]))/4:s/2});
  for(let v=0;v<n;v++){const p=P[v*3+c],edge=ve[v].filter(e=>ef[e].length<2);if(edge.length){let s=0;for(const e of edge)s+=P[(ends[e][0]===v?ends[e][1]:ends[e][0])*3+c];R[v*3+c]=p*.75+s/edge.length*.25}else{const k=ve[v].length;let a=0,b=0;for(const i of vf[v])a+=fp(i);for(const e of ve[v])b+=(P[ends[e][0]*3+c]+P[ends[e][1]*3+c])/2;R[v*3+c]=k?(a/k+2*b/k+(k-3)*p)/k:p}}
 }return R}),I=[];
 corners.forEach((q,i)=>q.forEach((v,j)=>{const a=n+fe[i*4+j],z=n+fe[i*4+(j+q.length-1)%q.length],m0=n+m+i;I.push(v,a,m0,v,m0,z)}));return {n:N,I,layers:out};
}
const normals=(P,I)=>{const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
export async function loadHead(url){
 const r=await fetch(url);if(!r.ok)throw Error('head');const buf=await r.arrayBuffer(),n=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));let o=4+n;
 const layers=h.scale.map(s=>{const a=new Int16Array(buf,o,h.v*3);o+=h.v*6;return Float32Array.from(a,v=>v/32767*s)}),tone=new Uint8Array(buf,o+h.f*8,h.v),S=subdivide(h.v,new Uint16Array(buf,o,h.f*4),[...layers,Float32Array.from({length:h.v*3},(_,i)=>tone[(i/3)|0]/255)]),col=S.layers.pop(),g=normals(S.layers[0],S.I),P=S.layers[0],N=g.attributes.normal.array,mp=[],mn=[];
 for(const d of S.layers.slice(1)){const q=normals(P.map((v,i)=>v+d[i]),S.I).attributes.normal.array;mp.push(new THREE.BufferAttribute(d,3));mn.push(new THREE.BufferAttribute(q.map((v,i)=>v-N[i]),3))}
 g.morphAttributes.position=mp;g.morphAttributes.normal=mn;g.morphTargetsRelative=true;g.setAttribute('color',new THREE.BufferAttribute(col,3));return {geo:g,zf:.5,names:h.names};
}
// 角ばったポリゴンに減らす。近い頂点を1つにまとめるので、骨や表情もそのまま動く
export function facet(src,cell){
 const P=src.attributes.position,map=new Map,sum=[],of=new Int32Array(P.count);for(let i=0;i<P.count;i++){const k=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v/cell)).join();let c=map.get(k);if(c===undefined){c=sum.length;map.set(k,c);sum.push([0,0,0,0])}of[i]=c;const s=sum[c];s[0]+=P.getX(i);s[1]+=P.getY(i);s[2]+=P.getZ(i);s[3]++}
 const best=sum.map(()=>[1e9,0]);for(let i=0;i<P.count;i++){const s=sum[of[i]],d=(P.getX(i)-s[0]/s[3])**2+(P.getY(i)-s[1]/s[3])**2+(P.getZ(i)-s[2]/s[3])**2;if(d<best[of[i]][0])best[of[i]]=[d,i]}
 const C=src.attributes.color,I=[],q=src.index.array,seen=new Set;for(let i=0;i<q.length;i+=3){if(C&&C.getX(q[i])<.9)continue;const t=[of[q[i]],of[q[i+1]],of[q[i+2]]];if(t[0]===t[1]||t[1]===t[2]||t[0]===t[2])continue;const k=[...t].sort((a,b)=>a-b).join();if(seen.has(k))continue;seen.add(k);I.push(...t.map(c=>best[c][1]))}
 const g=src.clone();g.setIndex(I);return g;
}
