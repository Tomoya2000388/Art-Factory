// 体の表面に沿ったリボンの線を作る。
// 表面上の距離（頭から手足の先へ）と、手足の軸まわりの角度から模様の値を作り、その等高線をたどる。
export function analyze(b){
 // 位置が同じ頂点をまとめて、つながりを調べる
 const key=new Map,topo=new Uint32Array(b.V),rep=[],P=b.rest||b.pos;
 for(let i=0;i<b.V;i++){const k=Math.round(P[i*3]*2e4)+','+Math.round(P[i*3+1]*2e4)+','+Math.round(P[i*3+2]*2e4);let v=key.get(k);if(v===undefined){v=rep.length;rep.push(i);key.set(k,v)}topo[i]=v}
 const n=rep.length,tri=[];for(let i=0;i<b.tri.length;i+=3){const t=[topo[b.tri[i]],topo[b.tri[i+1]],topo[b.tri[i+2]]];if(t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2])tri.push(t)}
 const nb=Array.from({length:n},()=>new Set);for(const [a,c,d] of tri){nb[a].add(c).add(d);nb[c].add(a).add(d);nb[d].add(a).add(c)}
 const adj=nb.map(s=>[...s]),X=i=>P[rep[i]*3],Y=i=>P[rep[i]*3+1],Z=i=>P[rep[i]*3+2],dist=(a,c)=>Math.hypot(X(a)-X(c),Y(a)-Y(c),Z(a)-Z(c));
 // 表面上の距離（ダイクストラ法）。離れた部品ごとに、一番高い点から測る
 const geo=new Float32Array(n).fill(Infinity),order=Array.from({length:n},(_,i)=>i).sort((a,c)=>Y(c)-Y(a));let top=null;
 for(const s of order){
  if(geo[s]<Infinity)continue;
  let g0=0;if(top!==null)g0=Math.max(0,Y(top)-Y(s));else top=s;
  geo[s]=g0;const heap=[[g0,s]];
  while(heap.length){
   const [g,v]=heap[0],l=heap.pop();if(heap.length){let i=0;heap[0]=l;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=heap[i][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c}}
   if(g>geo[v])continue;
   for(const w of adj[v]){const d=g+dist(v,w);if(d<geo[w]-1e-7){geo[w]=d;let i=heap.push([d,w])-1;while(i&&heap[(i-1)>>1][0]>heap[i][0]){[heap[i],heap[(i-1)>>1]]=[heap[(i-1)>>1],heap[i]];i=(i-1)>>1}}}
  }
 }
 const relax=(f,times)=>{let a=f;for(let k=0;k<times;k++){const o=new Float32Array(n);for(let i=0;i<n;i++){let s=0;for(const w of adj[i])s+=a[w];o[i]=adj[i].length?a[i]*.4+s/adj[i].length*.6:a[i]}a=o}return a};
 const g=relax(geo,24);let max=0;for(const v of g)max=Math.max(max,v);
 // 距離が同じ輪ごとの中心と軸 → 軸まわりの角度
 const bins=36,h=max/bins+1e-6,id=new Int32Array(n).fill(-1),rings=[];
 for(let s=0;s<n;s++){if(id[s]>=0)continue;const bin=Math.floor(g[s]/h),r={bin,c:[0,0,0],n:0,up:new Set,down:new Set},st=[s];id[s]=rings.length;while(st.length){const v=st.pop();r.c[0]+=X(v);r.c[1]+=Y(v);r.c[2]+=Z(v);r.n++;for(const w of adj[v])if(id[w]<0&&Math.floor(g[w]/h)===bin){id[w]=rings.length;st.push(w)}}r.c=r.c.map(x=>x/r.n);rings.push(r)}
 for(let v=0;v<n;v++)for(const w of adj[v])if(id[w]!==id[v])(rings[id[w]].bin>rings[id[v]].bin?rings[id[v]].up:rings[id[v]].down).add(id[w]);
 const mean=(set,d)=>{let c=[0,0,0],m=0;for(const i of set){const r=rings[i];c=c.map((x,j)=>x+r.c[j]*r.n);m+=r.n}return m?c.map(x=>x/m):d};
 for(const r of rings){const a=mean(r.up,r.c),c=mean(r.down,r.c),d=a.map((x,j)=>x-c[j]),l=Math.hypot(...d);r.axis=l>1e-4?d.map(x=>x/l):[0,-1,0]}
 const f=j=>relax(Float32Array.from({length:n},(_,i)=>rings[id[i]].c[j]),10),a=j=>relax(Float32Array.from({length:n},(_,i)=>rings[id[i]].axis[j]),10),C=[f(0),f(1),f(2)],A=[a(0),a(1),a(2)],theta=new Float32Array(n),cs=new Float32Array(n),sn=new Float32Array(n);
 for(let i=0;i<n;i++){
  const ax=[A[0][i],A[1][i],A[2][i]],ref=Math.abs(ax[2])<.8*Math.hypot(...ax)?[0,0,1]:[0,1,0],cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],e1=cr(ax,ref),e2=cr(ax,e1),d=[X(i)-C[0][i],Y(i)-C[1][i],Z(i)-C[2][i]],dot=(p,q)=>(p[0]*q[0]+p[1]*q[1]+p[2]*q[2])/(Math.hypot(...q)||1);
  const t=Math.atan2(dot(d,e2),dot(d,e1));cs[i]=Math.cos(t);sn[i]=Math.sin(t);
 }
 const c2=relax(cs,5),s2=relax(sn,5);for(let i=0;i<n;i++)theta[i]=Math.atan2(s2[i],c2[i])/(2*Math.PI);
 return {n,tri,rep,g,max,theta,X,Y,Z};
}
// pattern: rings=輪 / spiral=らせん / along=手足に沿う / level=水平
export function trace(b,A,{pattern,density,turns,step=.024}){
 const wrap=d=>d-Math.round(d),k=pattern==='along'?0:density/A.max,q=pattern==='along'?Math.max(1,Math.round(density/4)):pattern==='spiral'?turns:0,dens=density/4.2;
 const base=pattern==='level'?i=>(A.Y(i)+2.2)*dens:i=>A.g[i]*k,fr=new Float64Array(A.n);
 for(let i=0;i<A.n;i++){const v=base(i)+q*A.theta[i]+.37;fr[i]=v-Math.floor(v)}
 const diff=(i,j)=>base(j)-base(i)+q*wrap(A.theta[j]-A.theta[i]);
 const nodes=new Map,list=[],node=(a,c,ua,uc,m)=>{if(a>c){[a,c]=[c,a];[ua,uc]=[uc,ua]}const j=Math.round(m-(ua-fr[a])),key=(a*A.n+c)*64+((j%64)+64)%64;let x=nodes.get(key);if(x===undefined){x=list.length;list.push({a,c,t:(m-ua)/(uc-ua),l:[]});nodes.set(key,x)}return x};
 for(const [v0,v1,v2] of A.tri){
  const u0=fr[v0],u1=u0+diff(v0,v1),u2=u0+diff(v0,v2);if(Math.abs(diff(v1,v2)-(u2-u1))>1e-3)continue; // 角度がつながらない点（手足の先など）
  const lo=Math.min(u0,u1,u2),hi=Math.max(u0,u1,u2);if(hi-lo>40)continue;
  for(let m=Math.ceil(lo+1e-9);m<=hi-1e-9;m++){const s=[];if((u0-m)*(u1-m)<0)s.push(node(v0,v1,u0,u1,m));if((u1-m)*(u2-m)<0)s.push(node(v1,v2,u1,u2,m));if((u2-m)*(u0-m)<0)s.push(node(v2,v0,u2,u0,m));if(s.length===2&&s[0]!==s[1]){list[s[0]].l.push(s[1]);list[s[1]].l.push(s[0])}}
 }
 const pos=x=>[0,1,2].map(j=>{const f=[A.X,A.Y,A.Z][j];return f(x.a)*(1-x.t)+f(x.c)*x.t}),used=new Uint8Array(list.length),lines=[];
 const walk=s=>{const out=[s];used[s]=1;let v=s;for(;;){const w=list[v].l.find(x=>!used[x]);if(w===undefined)break;used[w]=1;out.push(w);v=w}const loop=out.length>2&&list[v].l.includes(s);if(loop)out.push(s);return {out,loop}};
 for(let i=0;i<list.length;i++)if(!used[i]&&list[i].l.length===1)lines.push(walk(i));for(let i=0;i<list.length;i++)if(!used[i]&&list[i].l.length>1)lines.push(walk(i));
 // 等間隔に並べ直し、点ごとに「3頂点と重み」を持たせる
 const S=[],strips=[];
 for(const {out,loop} of lines){
  const p=out.map(i=>pos(list[i])),acc=[0];for(let i=1;i<p.length;i++)acc.push(acc[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1],p[i][2]-p[i-1][2]));
  const L=acc.at(-1);if(L<.22)continue;const n=Math.max(4,Math.min(1200,Math.round(L/step))),from=S.length;let j=0;
  for(let i=0;i<=n;i++){const d=i/n*L;while(j<acc.length-2&&acc[j+1]<d)j++;const w=Math.min(1,Math.max(0,(d-acc[j])/(acc[j+1]-acc[j]||1))),x=list[out[j]],y=list[out[j+1]],m=new Map;for(const [v,c] of [[x.a,(1-x.t)*(1-w)],[x.c,x.t*(1-w)],[y.a,(1-y.t)*w],[y.c,y.t*w]])m.set(v,(m.get(v)||0)+c);const e=[...m].sort((a,c)=>c[1]-a[1]).slice(0,3);while(e.length<3)e.push([e[0][0],0]);const s=e[0][1]+e[1][1]+e[2][1];
   S.push([A.rep[e[0][0]],A.rep[e[1][0]],A.rep[e[2][0]],e[0][1]/s,e[1][1]/s,(A.g[e[0][0]]*e[0][1]+A.g[e[1][0]]*e[1][1]+A.g[e[2][0]]*e[2][1])/s/A.max])}
  strips.push({from,n:n+1,L,loop});
 }
 return {S,strips};
}
