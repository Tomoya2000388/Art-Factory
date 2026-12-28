// 立体の用意：計算で作る見本（距離関数→メッシュ）と、GLB・OBJ・STLの読み込み。最後に、表面の計算に向く均一なメッシュへ整える
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},len=Math.hypot;
const cap=(x,y,z,a,b,r,r2=r)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=Math.min(1,Math.max(0,(px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz)));return len(px-dx*h,py-dy*h,pz-dz*h)-(r+(r2-r)*h)};
const ell=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k=len(a,b,d);return (k-1)*Math.min(...r)};
export const SAMPLES={
 sphere:['球',(x,y,z)=>len(x,y,z)-1],
 torus:['輪',(x,y,z)=>len(len(x,y)-.78,z)-.36],
 knot:['結び目',(()=>{const p=[];for(let i=0;i<120;i++){const t=i/120*Math.PI*2,r=.62+.26*Math.cos(3*t);p.push([Math.cos(2*t)*r,Math.sin(2*t)*r,.36*Math.sin(3*t)])}return (x,y,z)=>{let d=9;for(const q of p){const e=(x-q[0])**2+(y-q[1])**2+(z-q[2])**2;if(e<d)d=e}return Math.sqrt(d)-.19}})()],
 bust:['胸像',(x,y,z)=>{const ax=Math.abs(x);let d=smin(ell(x,y,z,[0,.45,0],[.4,.47,.45]),ell(x,y,z,[0,.17,.13],[.27,.3,.28]),.2);
  d=smin(d,cap(x,y,z,[0,.5,.42],[0,.3,.5],.028,.05),.08);d=smin(d,cap(ax,y,z,[.06,.585,.4],[.22,.6,.33],.03,.02),.1);d=smin(d,ell(x,y,z,[0,.15,.41],[.12,.045,.07]),.05);d=smin(d,ell(x,y,z,[0,-.05,.33],[.1,.08,.1]),.1);d=smin(d,ell(ax,y,z,[.41,.41,-.02],[.05,.13,.09]),.04);
  d=Math.max(d,-(len(ax-.145,y-.5,z-.46)-.075));d=smin(d,ell(ax,y,z,[.145,.485,.345],[.085,.055,.07]),.05);
  d=smin(d,cap(x,y,z,[0,.1,-.08],[0,-.45,-.08],.2,.24),.12);d=smin(d,cap(ax,y,z,[0,-.55,-.08],[.6,-.68,-.08],.24,.2),.18);d=smin(d,ell(x,y,z,[0,-.8,-.02],[.55,.35,.3]),.2);return Math.max(d,-(y+.98))}],
 figure:['人',(x,y,z)=>{const ax=Math.abs(x);let d=ell(x,y,z,[0,.86,0],[.12,.155,.135]);d=smin(d,cap(x,y,z,[0,.75,0],[0,.62,0],.06),.06);d=smin(d,ell(x,y,z,[0,.45,0],[.22,.24,.13]),.1);d=smin(d,ell(x,y,z,[0,.1,0],[.185,.17,.13]),.14);d=smin(d,cap(ax,y,z,[.22,.56,0],[.4,.24,.03],.068,.052),.06);d=smin(d,cap(ax,y,z,[.4,.24,.03],[.5,-.05,.14],.05,.038),.03);d=smin(d,ell(ax,y,z,[.52,-.12,.17],[.04,.075,.045]),.04);d=smin(d,cap(ax,y,z,[.1,.02,0],[.14,-.42,.03],.1,.07),.07);d=smin(d,cap(ax,y,z,[.14,-.42,.03],[.16,-.88,-.03],.068,.045),.03);return smin(d,cap(ax,y,z,[.16,-.94,-.03],[.18,-.95,.14],.045,.04),.04)}],
 beast:['四つ足の動物',(x,y,z)=>{const az=Math.abs(z);let d=cap(x,y,z,[-.42,.12,0],[.35,.16,0],.24,.27);d=smin(d,cap(x,y,z,[.42,.28,0],[.68,.62,0],.16,.11),.15);d=smin(d,cap(x,y,z,[.7,.68,0],[.98,.56,0],.12,.06),.07);d=smin(d,cap(x,y,az,[.68,.74,.06],[.6,.93,.1],.04,.015),.03);d=smin(d,cap(x,y,az,[.38,.02,.13],[.42,-.42,.14],.1,.055),.09);d=smin(d,cap(x,y,az,[.42,-.42,.14],[.4,-.86,.14],.05,.04),.03);d=smin(d,cap(x,y,az,[-.45,.02,.13],[-.36,-.38,.14],.13,.06),.09);d=smin(d,cap(x,y,az,[-.36,-.38,.14],[-.47,-.86,.14],.055,.04),.03);return smin(d,cap(x,y,z,[-.64,.2,0],[-.92,-.12,0],.05,.025),.07)}],
 heart:['ハート',(x,y,z)=>{const X=Math.abs(x)*1.05,Y=y*1.05-.12,q=X*X+2.2*z*z+Y*Y-.72,f=q*q*q-X*X*Y*Y*Y-.11*z*z*Y*Y*Y;return Math.max(-.3,Math.min(.3,f*.25))}],
 gyroid:['ジャイロイド',(x,y,z)=>{const s=5.2,g=Math.sin(x*s)*Math.cos(y*s)+Math.sin(y*s)*Math.cos(z*s)+Math.sin(z*s)*Math.cos(x*s);return Math.max((Math.abs(g)-.42)/s*.72,len(x,y,z)-1)}]
};
// 距離関数の表面を、大きさのそろった三角形にする（Surface Nets）
export function polygonize(f,n){
 const lo=-1.12,h=2.24/(n-1),N=n*n*n,v=new Float32Array(N).fill(9),B=6,at=(i,j,k)=>k*n*n+j*n+i;
 for(let k=0;k<n;k+=B)for(let j=0;j<n;j+=B)for(let i=0;i<n;i+=B){const m=B/2,d=f(lo+(i+m)*h,lo+(j+m)*h,lo+(k+m)*h);if(Math.abs(d)>B*h*1.9){const s=d>0?9:-9;for(let c=k;c<Math.min(n,k+B);c++)for(let b=j;b<Math.min(n,j+B);b++)for(let a=i;a<Math.min(n,i+B);a++)v[at(a,b,c)]=s}else for(let c=k;c<Math.min(n,k+B);c++)for(let b=j;b<Math.min(n,j+B);b++)for(let a=i;a<Math.min(n,i+B);a++)v[at(a,b,c)]=f(lo+a*h,lo+b*h,lo+c*h)}
 const id=new Int32Array(N).fill(-1),pos=[],idx=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let k=0;k<n-1;k++)for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const c=[];let m=0;for(let q=0;q<8;q++){const d=v[at(i+(q&1),j+(q>>1&1),k+(q>>2))];c.push(d);if(d<0)m|=1<<q}if(!m||m===255)continue;let x=0,y=0,z=0,w=0;for(const [a,b] of E)if((c[a]<0)!==(c[b]<0)){const t=c[a]/(c[a]-c[b]);x+=(a&1)*(1-t)+(b&1)*t;y+=(a>>1&1)*(1-t)+(b>>1&1)*t;z+=(a>>2)*(1-t)+(b>>2)*t;w++}id[at(i,j,k)]=pos.length/3;pos.push(lo+(i+x/w)*h,lo+(j+y/w)*h,lo+(k+z/w)*h)}
 const quad=(a,b,c,d,flip)=>{if(Math.min(a,b,c,d)<0)return;flip?idx.push(a,c,b,a,d,c):idx.push(a,b,c,a,c,d)};
 for(let k=1;k<n-1;k++)for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const s=v[at(i,j,k)]<0;if(s!==(v[at(i+1,j,k)]<0))quad(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],!s);if(s!==(v[at(i,j+1,k)]<0))quad(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],!s);if(s!==(v[at(i,j,k+1)]<0))quad(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],!s)}
 // 格子の段差をならす（縮まないように、ならす→戻すを交互に行う）
 const V=pos.length/3;for(const w of [.6,-.62,.6,-.62,.6,-.62]){const sum=new Float64Array(V*3),c=new Uint16Array(V);for(let t=0;t<idx.length;t+=3)for(let k=0;k<3;k++){const a=idx[t+k],b=idx[t+(k+1)%3];for(let e=0;e<3;e++){sum[a*3+e]+=pos[b*3+e];sum[b*3+e]+=pos[a*3+e]}c[a]++;c[b]++}for(let i=0;i<V;i++)if(c[i])for(let e=0;e<3;e++)pos[i*3+e]+=(sum[i*3+e]/c[i]-pos[i*3+e])*w}
 return {pos:new Float32Array(pos),idx:new Uint32Array(idx)};
}
function parseGLB(buf){
 const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546C67)throw Error('GLBファイルではありません。');let o=12,json=null,bin=0;while(o<buf.byteLength){const l=dv.getUint32(o,true),t=dv.getUint32(o+4,true);if(t===0x4E4F534A)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,o+8,l)));else if(t===0x004E4942)bin=o+8;o+=8+l}
 if(json.extensionsRequired?.some(e=>/draco|meshopt/i.test(e)))throw Error('圧縮されたGLB（Dracoなど）は読めません。Blenderの書き出しで「圧縮」を外してください。');
 const T={5121:[Uint8Array,1],5123:[Uint16Array,2],5125:[Uint32Array,4],5126:[Float32Array,4]},read=i=>{const a=json.accessors[i],b=json.bufferViews[a.bufferView],[K,s]=T[a.componentType],n={SCALAR:1,VEC3:3}[a.type]||1,st=b.byteStride||s*n,out=new K(a.count*n),base=bin+(b.byteOffset||0)+(a.byteOffset||0);for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){const p=base+k*st+c*s;out[k*n+c]=s===1?dv.getUint8(p):s===2?dv.getUint16(p,true):K===Float32Array?dv.getFloat32(p,true):dv.getUint32(p,true)}return out};
 const pos=[],idx=[],mul=(a,b)=>{const r=new Array(16).fill(0);for(let c=0;c<4;c++)for(let q=0;q<4;q++)for(let k=0;k<4;k++)r[c*4+q]+=a[k*4+q]*b[c*4+k];return r},I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 const walk=(i,m)=>{const n=json.nodes[i];let l=n.matrix;if(!l){const [x,y,z,w]=n.rotation||[0,0,0,1],[a,b,c]=n.scale||[1,1,1],t=n.translation||[0,0,0];l=[(1-2*(y*y+z*z))*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,2*(x*y-z*w)*b,(1-2*(x*x+z*z))*b,2*(y*z+x*w)*b,0,2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*(x*x+y*y))*c,0,...t,1]}const g=mul(m,l);
  if(n.mesh!==undefined)for(const p of json.meshes[n.mesh].primitives){if((p.mode??4)!==4||p.attributes.POSITION===undefined)continue;const v=read(p.attributes.POSITION),base=pos.length/3;for(let k=0;k<v.length;k+=3)for(let r=0;r<3;r++)pos.push(g[r]*v[k]+g[4+r]*v[k+1]+g[8+r]*v[k+2]+g[12+r]);if(p.indices!==undefined)for(const q of read(p.indices))idx.push(base+q);else for(let q=0;q<v.length/3;q++)idx.push(base+q)}
  for(const c of n.children||[])walk(c,g)};
 for(const r of json.scenes?.[json.scene||0]?.nodes||json.nodes.map((_,i)=>i))walk(r,I);return {pos,idx};
}
function parseOBJ(text){const pos=[],idx=[];for(const line of text.split('\n')){const p=line.trim().split(/\s+/);if(p[0]==='v')pos.push(+p[1],+p[2],+p[3]);else if(p[0]==='f'){const f=p.slice(1).map(q=>{const i=parseInt(q);return i<0?pos.length/3+i:i-1});for(let i=1;i<f.length-1;i++)idx.push(f[0],f[i],f[i+1])}}return {pos,idx}}
function parseSTL(buf){const dv=new DataView(buf),n=buf.byteLength>84?dv.getUint32(80,true):0,pos=[];if(84+n*50===buf.byteLength){for(let i=0;i<n;i++)for(let k=0;k<9;k++)pos.push(dv.getFloat32(84+i*50+12+k*4,true))}else for(const m of new TextDecoder().decode(buf).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g))pos.push(+m[1],+m[2],+m[3]);return {pos,idx:Array.from({length:pos.length/3},(_,i)=>i)}}
export async function readModel(file){
 const ext=file.name.split('.').pop().toLowerCase(),buf=await file.arrayBuffer();let m;
 if(ext==='glb')m=parseGLB(buf);else if(ext==='obj')m=parseOBJ(new TextDecoder().decode(buf));else if(ext==='stl')m=parseSTL(buf);else throw Error('読めるのはGLB・OBJ・STLです。');
 if(m.idx.length<3||!m.pos.every(Number.isFinite))throw Error('立体の面が見つかりませんでした。');
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<m.pos.length;i++){lo[i%3]=Math.min(lo[i%3],m.pos[i]);hi[i%3]=Math.max(hi[i%3],m.pos[i])}const s=2/Math.max(1e-9,hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]);for(let i=0;i<m.pos.length;i++)m.pos[i]=(m.pos[i]-(lo[i%3]+hi[i%3])/2)*s;return m;
}
// 点をまとめ、長すぎる辺を分け、大きさのそろったメッシュに近づける
export function remesh({pos,idx},target){
 let area=0;for(let i=0;i<idx.length;i+=3){const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3,u=[0,1,2].map(k=>pos[b+k]-pos[a+k]),v=[0,1,2].map(k=>pos[c+k]-pos[a+k]);area+=len(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2}
 const edge=Math.sqrt(area/target*1.15);let P,I;
 const weld=(p,ix,g)=>{const map=new Map,sum=[],n=[],to=new Uint32Array(p.length/3);for(let i=0;i<p.length/3;i++){const k=Math.round(p[i*3]/g)+','+Math.round(p[i*3+1]/g)+','+Math.round(p[i*3+2]/g);let j=map.get(k);if(j===undefined){j=n.length;map.set(k,j);sum.push(0,0,0);n.push(0)}to[i]=j;n[j]++;for(let c=0;c<3;c++)sum[j*3+c]+=p[i*3+c]}for(let j=0;j<n.length;j++)for(let c=0;c<3;c++)sum[j*3+c]/=n[j];const out=[],seen=new Set;for(let i=0;i<ix.length;i+=3){const a=to[ix[i]],b=to[ix[i+1]],c=to[ix[i+2]];if(a===b||b===c||c===a)continue;const k=[a,b,c].sort((x,y)=>x-y).join();if(seen.has(k))continue;seen.add(k);out.push(a,b,c)}return [sum,out]};
 [P,I]=weld(pos,idx,edge*.62);
 for(let pass=0;pass<9;pass++){
  const mid=new Map,L=edge*1.35,cut=(a,b)=>{const d=len(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2]);if(d<L)return -1;const k=a<b?a*1e7+b:b*1e7+a;let m=mid.get(k);if(m===undefined){m=P.length/3;for(let c=0;c<3;c++)P.push((P[a*3+c]+P[b*3+c])/2);mid.set(k,m)}return m};
  const out=[];for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],c=I[i+2],x=cut(a,b),y=cut(b,c),z=cut(c,a),n=(x>=0)+(y>=0)+(z>=0);if(!n)out.push(a,b,c);else if(n===3)out.push(a,x,z,x,b,y,z,y,c,x,y,z);else if(n===1){if(x>=0)out.push(a,x,c,x,b,c);else if(y>=0)out.push(a,b,y,a,y,c);else out.push(a,b,z,z,b,c)}else if(x<0)out.push(c,z,y,z,a,b,z,b,y);else if(y<0)out.push(a,x,z,x,b,c,x,c,z);else out.push(b,y,x,y,c,a,y,a,x)}
  I=out;if(!mid.size||P.length/3>target*2.2)break;
 }
 return {pos:new Float32Array(P),idx:new Uint32Array(I)};
}
// 各点のとなりを、ぐるりと一周の順に並べる（最大8）
export function rings({pos,idx}){
 const n=pos.length/3,next=Array.from({length:n},()=>null);for(let i=0;i<idx.length;i+=3)for(let k=0;k<3;k++){const v=idx[i+k],a=idx[i+(k+1)%3],b=idx[i+(k+2)%3];(next[v]??=new Map).set(a,b)}
 const out=new Float32Array(n*8).fill(-1);for(let v=0;v<n;v++){const m=next[v];if(!m)continue;const targets=new Set(m.values());let s=null;for(const a of m.keys())if(!targets.has(a)){s=a;break}s??=m.keys().next().value;let a=s,c=0;while(c<8&&a!==undefined){out[v*8+c++]=a;a=m.get(a);if(a===s)break}}return out;
}
