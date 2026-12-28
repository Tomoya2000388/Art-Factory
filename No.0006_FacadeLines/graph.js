// 線を「つながりの図（グラフ）」に変え、光が伝わる順番・道順・一筆書きを求める
// 出力する線分は1本につき8個の数：始点xy、終点xy、始点と終点に光が届くまでの道のり、乱数、種類（0=線 1=つなぎの線 2=下地）
const cell=48;
function heap(){const a=[];return {get size(){return a.length},push(k,v){let i=a.length;a.push([k,v]);while(i){const p=(i-1)>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p}},pop(){const r=a[0],l=a.pop();if(a.length){a[0]=l;let i=0;for(;;){let c=i*2+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;if(a[c][0]>=a[i][0])break;[a[c],a[i]]=[a[i],a[c]];i=c}}return r}}}
function unions(n){const p=Int32Array.from({length:n},(_,i)=>i),find=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i};return {find,join(a,b){a=find(a);b=find(b);if(a===b)return false;p[b]=a;return true}}}

// 交わる所と、端が近い所（snap以内）で線を切ってつなぐ
export function buildGraph(paths,snap){
 const segs=[];paths.forEach((p,id)=>{const q=p.pts,n=q.length/2-1;for(let i=0;i<n;i++){const l=Math.hypot(q[i*2+2]-q[i*2],q[i*2+3]-q[i*2+1]);if(l>.01)segs.push({a:[q[i*2],q[i*2+1]],b:[q[i*2+2],q[i*2+3]],l,id,cuts:[],ends:p.closed?0:(i===0?1:0)|(i===n-1?2:0)})}});
 const grid=new Map,visit=(x0,y0,x1,y1,f)=>{for(let y=Math.floor(y0/cell);y<=Math.floor(y1/cell);y++)for(let x=Math.floor(x0/cell);x<=Math.floor(x1/cell);x++)f(x*65536+y)};
 const area=(s,r)=>[Math.min(s.a[0],s.b[0])-r,Math.min(s.a[1],s.b[1])-r,Math.max(s.a[0],s.b[0])+r,Math.max(s.a[1],s.b[1])+r];
 segs.forEach((s,i)=>visit(...area(s,0),k=>{const g=grid.get(k);if(g)g.push(i);else grid.set(k,[i])}));
 const seen=new Int32Array(segs.length).fill(-1),near=[];
 segs.forEach((s,i)=>visit(...area(s,snap),k=>{for(const j of grid.get(k)||[]){
  if(j===i||seen[j]===i)continue;seen[j]=i;const u=segs[j];
  // 端点が相手の線のそばにあるとき
  for(const [bit,p,t] of [[1,s.a,0],[2,s.b,1]])if(s.ends&bit){const dx=u.b[0]-u.a[0],dy=u.b[1]-u.a[1],v=Math.min(1,Math.max(0,((p[0]-u.a[0])*dx+(p[1]-u.a[1])*dy)/(u.l*u.l))),q=[u.a[0]+dx*v,u.a[1]+dy*v];if(Math.hypot(q[0]-p[0],q[1]-p[1])<=snap&&!(u.id===s.id&&(v===0||v===1)&&Math.hypot(q[0]-p[0],q[1]-p[1])<.01)){u.cuts.push(v);near.push([p,q])}}
  if(j<i)continue;const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],ex=u.b[0]-u.a[0],ey=u.b[1]-u.a[1],d=dx*ey-dy*ex;if(Math.abs(d)<1e-9)continue;
  const wx=u.a[0]-s.a[0],wy=u.a[1]-s.a[1],t=(wx*ey-wy*ex)/d,v=(wx*dy-wy*dx)/d;if(t>=-1e-6&&t<=1.000001&&v>=-1e-6&&v<=1.000001){s.cuts.push(t);u.cuts.push(v)}
 }}));
 const x=[],y=[],spots=new Map,node=(px,py)=>{const gx=Math.round(px),gy=Math.round(py);for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const l=spots.get((gx+i)*65536+gy+j);if(l)for(const n of l)if(Math.hypot(x[n]-px,y[n]-py)<.8)return n}const n=x.length;x.push(px);y.push(py);const k=gx*65536+gy,l=spots.get(k);if(l)l.push(n);else spots.set(k,[n]);return n};
 const raw=[];for(const s of segs){const t=[0,...s.cuts.filter(v=>v*s.l>.8&&(1-v)*s.l>.8).sort((a,b)=>a-b),1];let p=node(...s.a);for(let i=1;i<t.length;i++){const q=node(s.a[0]+(s.b[0]-s.a[0])*t[i],s.a[1]+(s.b[1]-s.a[1])*t[i]);if(q!==p)raw.push([p,q,s.id]);p=q}}
 const u=unions(x.length);for(const [p,q] of near)u.join(node(...p),node(...q));
 const g={x,y,edges:[],adj:x.map(()=>[])},have=new Set;for(const [a,b,id] of raw){const A=u.find(a),B=u.find(b);if(A===B)continue;const k=Math.min(A,B)*1e6+Math.max(A,B);if(have.has(k))continue;have.add(k);addEdge(g,A,B,id,0)}
 return g;
}
function addEdge(g,a,b,id,kind,cost=1){const l=Math.hypot(g.x[a]-g.x[b],g.y[a]-g.y[b]),i=g.edges.length;g.edges.push({a,b,l:Math.max(.01,l*cost),id,kind});g.adj[a].push(i);g.adj[b].push(i);return i}
const live=g=>g.adj.map((l,i)=>l.length?i:-1).filter(i=>i>=0);
function groupsOf(g){const u=unions(g.x.length);for(const e of g.edges)u.join(e.a,e.b);const m=new Map;for(const n of live(g)){const r=u.find(n);if(m.has(r))m.get(r).push(n);else m.set(r,[n])}return [...m.values()]}
// 離れているまとまりを、いちばん近い点どうしでつなぐ
function bridge(g,cost){
 let list=groupsOf(g);const count=list.length;
 for(let turn=0;list.length>1&&turn<12;turn++){
  const box=list.map(l=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const n of l){a=Math.min(a,g.x[n]);b=Math.min(b,g.y[n]);c=Math.max(c,g.x[n]);d=Math.max(d,g.y[n])}return [a,b,c,d]}),far=(p,q)=>Math.hypot(Math.max(0,p[0]-q[2],q[0]-p[2]),Math.max(0,p[1]-q[3],q[1]-p[3])),few=list.map(l=>{const s=Math.ceil(l.length/160);return l.filter((_,i)=>i%s===0)}),pairs=[];
  list.forEach((_,i)=>{const order=box.map((b,j)=>[j===i?1e9:far(box[i],b),j]).sort((a,b)=>a[0]-b[0]).slice(0,7);for(const [d,j] of order){if(j===i||d>=1e9)continue;let m=[1e9,0,0];for(const a of few[i])for(const b of few[j]){const q=(g.x[a]-g.x[b])**2+(g.y[a]-g.y[b])**2;if(q<m[0])m=[q,a,b]}pairs.push([m[0],m[1],m[2],i,j])}});
  const u=unions(list.length);for(const [,a,b,i,j] of pairs.sort((p,q)=>p[0]-q[0]))if(u.join(i,j))addEdge(g,a,b,-1,1,cost);
  list=groupsOf(g);
 }
 return count;
}
// 画面の点にいちばん近い線の上へ、出発点を作る
function insert(g,px,py){
 let best=[1e18,-1,0];g.edges.forEach((e,i)=>{if(e.dead||e.kind)return;const ax=g.x[e.a],ay=g.y[e.a],dx=g.x[e.b]-ax,dy=g.y[e.b]-ay,t=Math.min(1,Math.max(0,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1))),d=(px-ax-dx*t)**2+(py-ay-dy*t)**2;if(d<best[0])best=[d,i,t]});
 const [,i,t]=best;if(i<0)return -1;const e=g.edges[i];if(t*e.l<2)return e.a;if((1-t)*e.l<2)return e.b;
 const n=g.x.length;g.x.push(g.x[e.a]+(g.x[e.b]-g.x[e.a])*t);g.y.push(g.y[e.a]+(g.y[e.b]-g.y[e.a])*t);g.adj.push([]);e.dead=true;for(const v of [e.a,e.b])g.adj[v]=g.adj[v].filter(k=>k!==i);addEdge(g,e.a,n,e.id,0);addEdge(g,n,e.b,e.id,0);return n;
}
const other=(e,n)=>e.a===n?e.b:e.a;
function reach(g,from,{weight=null,stop=null}={}){
 const d=new Float64Array(g.x.length).fill(Infinity),by=new Int32Array(g.x.length).fill(-1),h=heap(),order=[];for(const [n,t] of from){d[n]=Math.min(d[n],t);h.push(d[n],n)}
 while(h.size){const [k,n]=h.pop();if(k>d[n])continue;order.push(n);if(stop&&stop(n))return {d,by,order,end:n};for(const i of g.adj[n]){const e=g.edges[i],m=other(e,n),v=k+e.l*(weight?weight(i):1);if(v<d[m]-1e-9){d[m]=v;by[m]=i;h.push(v,m)}}}
 return {d,by,order,end:-1};
}
// 枝分かれを間引く。いちばん長く続く枝は必ず残す
function prune(g,r,keep,rnd){
 const n=g.x.length,depth=new Float64Array(n),kids=Array.from({length:n},()=>[]),seen=new Uint8Array(n),order=r.order.filter(v=>seen[v]?false:(seen[v]=1));
 for(let i=order.length-1;i>=0;i--){const v=order[i],e=r.by[v];if(e<0)continue;const p=other(g.edges[e],v);kids[p].push(v);depth[p]=Math.max(depth[p],depth[v]+g.edges[e].l)}
 const off=new Uint8Array(n);for(const v of order){if(kids[v].length<2&&!off[v])continue;let m=kids[v][0];for(const k of kids[v])if(depth[k]+g.edges[r.by[k]].l>depth[m]+g.edges[r.by[m]].l)m=k;for(const k of kids[v])if(off[v]||(k!==m&&rnd()>=keep))off[k]=1}
 return off;
}
// 一筆書き：行き止まりや分かれ道（線の数が奇数の点）どうしを最短でつないでなぞり直し、すべての線を1回ずつ通る
function euler(g,start){
 const deg=g.adj.map(l=>l.length),odd=new Set(deg.map((d,i)=>d%2?i:-1).filter(i=>i>=0)),count=odd.size,extra=[],pairs=[];
 for(const a of [...odd]){if(!odd.has(a))continue;odd.delete(a);const r=reach(g,[[a,0]],{stop:n=>odd.has(n)});if(r.end<0)continue;odd.delete(r.end);const l=[];let n=r.end;while(n!==a){const e=r.by[n];l.push(e);n=other(g.edges[e],n)}pairs.push({a,b:r.end,l,d:r.d[r.end]})}
 // いちばん遠い組はつながず、そこを書き始めと書き終わりにする
 pairs.sort((p,q)=>q.d-p.d);let from=start;if(pairs.length&&pairs[0].d>0){const p=pairs.shift(),near=n=>Math.hypot(g.x[n]-g.x[start],g.y[n]-g.y[start]);from=near(p.a)<=near(p.b)?p.a:p.b}for(const p of pairs)extra.push(...p.l);
 const multi=[...g.edges.map((e,i)=>e.dead?-1:i).filter(i=>i>=0),...extra],at=g.x.map(()=>[]),used=new Uint8Array(multi.length);multi.forEach((i,k)=>{const e=g.edges[i];at[e.a].push(k);at[e.b].push(k)});
 const stack=[[from,-1]],out=[];
 while(stack.length){
  const [n,came]=stack.at(-1);at[n]=at[n].filter(k=>!used[k]);if(!at[n].length){out.push(stack.pop());continue}
  // なるべくまっすぐ進む
  let best=at[n][0];if(came>=0&&at[n].length>1){const p=other(g.edges[multi[came]],n),ux=g.x[n]-g.x[p],uy=g.y[n]-g.y[p];let top=-9;for(const k of at[n]){const m=other(g.edges[multi[k]],n),vx=g.x[m]-g.x[n],vy=g.y[m]-g.y[n],c=(ux*vx+uy*vy)/((Math.hypot(ux,uy)*Math.hypot(vx,vy))||1);if(c>top){top=c;best=k}}}
  used[best]=1;stack.push([other(g.edges[multi[best]],n),best]);
 }
 out.reverse();const walk=[];for(let i=1;i<out.length;i++)walk.push([out[i-1][0],out[i][0],multi[out[i][1]]]);
 return {walk,odd:count,again:extra.filter(i=>!g.edges[i].kind).reduce((s,i)=>s+g.edges[i].l,0)};
}

// s：設定、W・H：画面の大きさ、bounds：線全体の範囲
export function tracePaths(paths,s,W,H,bounds){
 const none={data:new Float32Array(0),count:0,length:1,strokes:[],starts:[],info:null};if(!paths.length)return none;
 const g=buildGraph(paths,s.snap),stroke=s.tracer==='stroke',raw=g.edges.length,groups=bridge(g,s.bridge==='hidden'&&stroke?.25:1);let seed=(s.seed|0)+11;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
 const [bx,by,bw,bh]=bounds,P=(u,v)=>[bx+bw*u,by+bh*v],preset={bottom:[P(.5,1)],top:[P(.5,0)],left:[P(0,.6)],right:[P(1,.6)],center:[P(.5,.5)],corners:[P(0,0),P(1,0),P(1,1),P(0,1)],sides:[P(0,.5),P(1,.5)]}[s.origin];
 let spots=s.origin==='points'&&s.points.length?s.points.map(p=>[p.x*W,p.y*H]):s.origin==='random'?Array.from({length:s.originN},()=>P(rnd(),rnd())):preset||[P(.5,1)];
 if(s.tracer==='route'&&spots.length<2)spots=s.origin==='points'&&spots.length?[...spots,P(1,0)]:{bottom:[P(.5,1),P(.5,0)],top:[P(.5,0),P(.5,1)],right:[P(1,1),P(0,0)]}[s.origin]||[P(0,1),P(1,0)];
 const starts=spots.map(p=>insert(g,...p)).filter(n=>n>=0),out=[],strokes=[];let far=1;if(!starts.length)return none;
 const tone=new Map,toneOf=id=>{if(!tone.has(id))tone.set(id,rnd());return tone.get(id)},put=(a,b,da,db,e)=>{if(e.kind&&s.bridge==='hidden')return;out.push(g.x[a],g.y[a],g.x[b],g.y[b],da,db,toneOf(e.id),e.kind)};
 for(const e of g.edges)if(!e.dead&&!e.kind)out.push(g.x[e.a],g.y[e.a],g.x[e.b],g.y[e.b],0,0,toneOf(e.id),2);
 let info={groups,odd:0,again:0,edges:raw};
 if(s.tracer==='spread'){
  const r=reach(g,starts.map(n=>[n,0])),off=s.branch<1?prune(g,r,s.branch,rnd):null;
  for(const [i,e] of g.edges.entries()){
   if(e.dead)continue;const {a,b,l}=e,da=r.d[a],db=r.d[b];if(!Number.isFinite(da)||!Number.isFinite(db)||(off&&(off[a]||off[b])))continue;
   if(off&&r.by[a]!==i&&r.by[b]!==i&&rnd()>=s.branch)continue;
   far=Math.max(far,da,db);
   if(Math.abs(da-db)>=l-1e-6){put(a,b,da,db,e);continue}
   // 両側から来た光が出会う所で分ける
   const x=(db-da+l)/2,t=x/l,mx=g.x[a]+(g.x[b]-g.x[a])*t,my=g.y[a]+(g.y[b]-g.y[a])*t,d=da+x;far=Math.max(far,d);if(e.kind&&s.bridge==='hidden')continue;out.push(g.x[a],g.y[a],mx,my,da,d,toneOf(e.id),e.kind,g.x[b],g.y[b],mx,my,db,d,toneOf(e.id),e.kind);
  }
 }else if(s.tracer==='route'){
  for(let q=0;q<s.routes;q++){
   const w=g.edges.map(()=>1+(q?1:s.detour)*rnd()*s.detour*6);let at=0;const line=[];
   for(let i=1;i<starts.length;i++){
    const r=reach(g,[[starts[i-1],0]],{weight:k=>w[k],stop:n=>n===starts[i]});if(r.end<0)continue;const way=[];let n=r.end;while(r.by[n]>=0&&n!==starts[i-1]){const k=r.by[n];way.push([other(g.edges[k],n),n,k]);n=other(g.edges[k],n)}
    for(const [a,b,k] of way.reverse()){const e=g.edges[k];put(a,b,at,at+e.l,e);if(!line.length)line.push([g.x[a],g.y[a]]);line.push([g.x[b],g.y[b]]);at+=e.l}
   }
   far=Math.max(far,at);if(line.length)strokes.push(line);
  }
 }else{
  const r=euler(g,starts[0]);info={...info,odd:r.odd,again:r.again/Math.max(1,g.edges.reduce((v,e)=>v+(e.dead||e.kind?0:e.l),0))};
  const sum=r.walk.reduce((v,w)=>v+g.edges[w[2]].l,0),piece=sum/s.pens;let at=0,pen=-1;far=piece;
  for(const [a,b,k] of r.walk){const e=g.edges[k],p=Math.min(s.pens-1,Math.floor(at/piece)),jump=e.kind&&s.bridge==='hidden';if(p!==pen||jump){pen=p;strokes.push([])}const from=at-p*piece;if(!jump){put(a,b,from,from+e.l,e);const l=strokes.at(-1);if(!l.length)l.push([g.x[a],g.y[a]]);l.push([g.x[b],g.y[b]])}far=Math.max(far,from+e.l);at+=e.l}
 }
 const data=Float32Array.from(out);
 return {data,count:data.length/8,length:far,strokes:strokes.filter(l=>l.length>1),starts:starts.map(n=>[g.x[n],g.y[n]]),info};
}
