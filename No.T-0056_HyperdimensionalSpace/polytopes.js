// 高次元の正多胞体を、定義どおりの座標から作る。すべて外接球の半径を1にそろえる。
// 返り値：{n:次元, V:頂点, E:辺[頂点2つ], F:面[頂点を一周する順], C:胞[頂点の集まり]}
const PHI=(1+Math.sqrt(5))/2,dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s},unit=v=>{const l=Math.sqrt(dot(v,v));return v.map(x=>x/l)};
export const SHAPES={cell5:'正五胞体（5胞体）',cell8:'超立方体（8胞体）',cell16:'16胞体',cell24:'24胞体',cell120:'120胞体',cell600:'600胞体',duo:'多角形どうしの直積',cube:'n次元の立方体',simplex:'n次元の単体',ortho:'n次元の正軸体'};
const signs=n=>Array.from({length:1<<n},(_,m)=>Array.from({length:n},(_,i)=>m>>i&1?1:-1));
const axes=n=>Array.from({length:n*2},(_,i)=>Array.from({length:n},(_,k)=>k===i>>1?(i&1?1:-1):0));
// 最短の距離にある頂点どうしを辺で結ぶ
function nearest(V){let best=-2;for(let i=1;i<V.length;i++)best=Math.max(best,dot(V[0],V[i]));const E=[];for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)if(dot(V[i],V[j])>best-1e-6)E.push([i,j]);return E}
const links=(n,E)=>{const a=Array.from({length:n},()=>new Set);for(const [i,j] of E){a[i].add(j);a[j].add(i)}return a};
function triangles(n,E){const L=links(n,E),F=[];for(const [i,j] of E)for(const k of L[i])if(k>j&&L[j].has(k))F.push([i,j,k]);return F}
// 1つの平面にある頂点を、一周する順に並べる
function cycle(V,ids){const n=V[0].length,c=Array(n).fill(0);for(const i of ids)V[i].forEach((x,k)=>c[k]+=x/ids.length);const u=unit(V[ids[0]].map((x,k)=>x-c[k]));let v=null;for(const i of ids){const d=V[i].map((x,k)=>x-c[k]),t=dot(d,u),r=d.map((x,k)=>x-t*u[k]);if(dot(r,r)>1e-8){v=unit(r);break}}return ids.map(i=>{const d=V[i].map((x,k)=>x-c[k]);return [Math.atan2(dot(d,v),dot(d,u)),i]}).sort((a,b)=>a[0]-b[0]).map(a=>a[1])}
// 法線の向きにいちばん遠い頂点の集まりが、1つの胞になる
const facets=(V,N)=>N.map(q=>{let m=-9;for(const v of V)m=Math.max(m,dot(v,q));return V.flatMap((v,i)=>dot(v,q)>m-1e-6?[i]:[])});
function cell600(){
 const V=[...axes(4),...signs(4).map(v=>v.map(x=>x/2))],even=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[1,0,3,2],[1,2,0,3],[1,3,2,0],[2,0,1,3],[2,1,3,0],[2,3,0,1],[3,0,2,1],[3,1,0,2],[3,2,1,0]];
 for(const p of even)for(const s of signs(3)){const b=[s[0]*PHI/2,s[1]/2,s[2]/(2*PHI),0],v=[0,0,0,0];p.forEach((to,i)=>v[to]=b[i]);V.push(v)}
 const E=nearest(V),F=triangles(120,E),L=links(120,E),C=[];for(const [i,j,k] of F)for(const l of L[i])if(l>k&&L[j].has(l)&&L[k].has(l))C.push([i,j,k,l]);
 return {n:4,V,E,F,C};
}
// 120胞体は600胞体の双対：胞の中心が頂点、三角形が辺、辺が五角形、頂点が十二面体になる
function cell120(){
 const d=cell600(),V=d.C.map(c=>unit([0,1,2,3].map(k=>c.reduce((s,i)=>s+d.V[i][k],0)))),tri=new Map,seg=new Map,at=d.V.map(()=>[]);
 const add=(m,k,i)=>{const a=m.get(k);a?a.push(i):m.set(k,[i])};d.C.forEach((c,i)=>{for(let a=0;a<4;a++){at[c[a]].push(i);for(let b=a+1;b<4;b++){add(seg,c[a]*1000+c[b],i);for(let e=b+1;e<4;e++)add(tri,(c[a]*1000+c[b])*1000+c[e],i)}}});
 return {n:4,V,E:[...tri.values()],F:[...seg.values()].map(f=>cycle(V,f)),C:at};
}
export function simplexVertices(n){const V=[];for(let i=0;i<=n;i++){const v=Array(n).fill(0);for(let k=0;k<Math.min(i,n);k++)v[k]=-1/(n-k)*Math.sqrt((n+1)*(n-k)/(n*(n-k+1)));if(i<n)v[i]=Math.sqrt((n+1)*(n-i)/(n*(n-i+1)));V.push(v)}return V}
export function make(kind,dim=5,p=6,q=6){
 if(kind==='cell5')return make('simplex',4);if(kind==='cell8')return make('cube',4);if(kind==='cell16')return make('ortho',4);if(kind==='cell600')return cell600();if(kind==='cell120')return cell120();
 if(kind==='cell24'){const V=[];for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)for(const s of signs(2)){const v=[0,0,0,0];v[i]=s[0]*Math.SQRT1_2;v[j]=s[1]*Math.SQRT1_2;V.push(v)}const E=nearest(V);return {n:4,V,E,F:triangles(24,E),C:facets(V,[...axes(4),...signs(4).map(v=>v.map(x=>x/2))])}}
 if(kind==='cube'){const V=signs(dim).map(v=>v.map(x=>x/Math.sqrt(dim))),E=[],F=[];for(let m=0;m<1<<dim;m++)for(let i=0;i<dim;i++)if(!(m>>i&1)){E.push([m,m|1<<i]);for(let j=i+1;j<dim;j++)if(!(m>>j&1))F.push([m,m|1<<i,m|1<<i|1<<j,m|1<<j])}return {n:dim,V,E,F,C:dim===4?facets(V,axes(4)):[]}}
 if(kind==='simplex'){const V=simplexVertices(dim),E=nearest(V);return {n:dim,V,E,F:triangles(V.length,E),C:dim===4?facets(V,V.map(v=>v.map(x=>-x))):[]}}
 if(kind==='ortho'){const V=axes(dim),E=[];for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)if(i>>1!==j>>1)E.push([i,j]);return {n:dim,V,E,F:triangles(V.length,E),C:dim===4?facets(V,signs(4).map(v=>v.map(x=>x/2))):[]}}
 // p角形×q角形。辺の長さがそろうように、2つの多角形の半径を決める
 let a=1/Math.sin(Math.PI/p),b=1/Math.sin(Math.PI/q);const l=Math.hypot(a,b);a/=l;b/=l;const V=[],E=[],F=[],id=(i,j)=>(i%p)*q+j%q,T=Math.PI*2;
 for(let i=0;i<p;i++)for(let j=0;j<q;j++){V.push([a*Math.cos(i/p*T),a*Math.sin(i/p*T),b*Math.cos(j/q*T),b*Math.sin(j/q*T)]);E.push([id(i,j),id(i+1,j)],[id(i,j),id(i,j+1)]);F.push([id(i,j),id(i+1,j),id(i+1,j+1),id(i,j+1)])}
 const P=Array.from({length:p},(_,i)=>i),Q=Array.from({length:q},(_,j)=>j);for(const j of Q)F.push(P.map(i=>id(i,j)));for(const i of P)F.push(Q.map(j=>id(i,j)));
 return {n:4,V,E,F,C:[...P.map(i=>Q.flatMap(j=>[id(i,j),id(i+1,j)])),...Q.map(j=>P.flatMap(i=>[id(i,j),id(i,j+1)]))]};
}
// 胞ごとの面と辺の番号
export function parts(g){const at=g.V.map(()=>[]);g.C.forEach((c,i)=>c.forEach(v=>at[v].push(i)));const own=list=>{const o=g.C.map(()=>[]);list.forEach((f,k)=>{for(const c of at[f[0]])if(f.every(v=>at[v].includes(c)))o[c].push(k)});return o};return {faces:own(g.F),edges:own(g.E)}}
