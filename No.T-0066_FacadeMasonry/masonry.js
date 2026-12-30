// 石の割り付け。窓・扉・柱の輪郭からの距離と、輪郭に沿った位置を測り、空いた壁を部材で敷き詰める。
// 座標は画素の升目（gw×gh）。境界は升目でたどるので、どんな形の窓でも部材どうしが重ならない
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const hash=(a,b=0,c=0)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return v-Math.floor(v)};
// 輪郭を、角と角のあいだの「辺」に分け、細かい点の列にする
function contour(loop,owner,out,sides){
 const n=loop.length,A=[];for(let i=0;i<n;i++){const p=loop[(i+n-1)%n],q=loop[i],r=loop[(i+1)%n];A.push(Math.abs(Math.atan2((q[0]-p[0])*(r[1]-q[1])-(q[1]-p[1])*(r[0]-q[0]),(q[0]-p[0])*(r[0]-q[0])+(q[1]-p[1])*(r[1]-q[1]))))}
 let corner=A.map(a=>a>.62);if(!corner.some(v=>v)){let b=0;for(let i=1;i<n;i++)if(loop[i][1]>loop[b][1])b=i;corner[b]=true}
 const s0=corner.indexOf(true);let i=s0;
 do{const pts=[loop[i]];let j=i,turn=0;do{j=(j+1)%n;pts.push(loop[j]);if(!corner[j])turn+=A[j]}while(!corner[j]);
  const L=[0];for(let k=1;k<pts.length;k++)L.push(L[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));const len=L.at(-1),id=sides.length;sides.push({len,turn,arch:turn>.9,owner});
  // 両端の点は「角」。角に最も近い画素は、隅石になる
  {const u=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=outward(loop);return [(b[1]-a[1])/l*d,-(b[0]-a[0])/l*d]},p=loop[(i+n-1)%n],n1=u(p,loop[i]),n2=u(loop[i],pts[1]);out.push({x:pts[0][0],y:pts[0][1],side:id,t:0,corner:A[i]>.62,owner,n1,n2,span:A[i]})}const m=Math.max(2,Math.ceil(len/.7));let g=0;for(let k=1;k<m;k++){const d=len*k/m;while(L[g+1]<d)g++;const f=(d-L[g])/(L[g+1]-L[g]||1);out.push({x:pts[g][0]+(pts[g+1][0]-pts[g][0])*f,y:pts[g][1]+(pts[g+1][1]-pts[g][1])*f,side:id,t:k/m,corner:false,owner})}
  i=j}while(i!==s0);
}
const outward=P=>{let A=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];A+=a[0]*b[1]-b[0]*a[1]}return A>0?1:-1};
// 最も近い輪郭の点を、全画素に伝える
function nearest(pts,gw,gh){
 const src=new Int32Array(gw*gh).fill(-1),D=new Float32Array(gw*gh).fill(1e9),d2=(p,x,y)=>{const a=pts[p].x-x-.5,b=pts[p].y-y-.5;return a*a+b*b};
 pts.forEach((p,i)=>{for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=Math.floor(p.x)+dx,y=Math.floor(p.y)+dy;if(x<0||y<0||x>=gw||y>=gh)continue;const k=y*gw+x,d=d2(i,x,y);if(d<D[k]){D[k]=d;src[k]=i}}});
 const pull=(k,x,y,dx,dy)=>{const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=gw||Y>=gh)return;const s=src[Y*gw+X];if(s<0||s===src[k])return;const d=d2(s,x,y);if(d<D[k]){D[k]=d;src[k]=s}};
 for(let it=0;it<2;it++){
  for(let y=0;y<gh;y++){for(let x=0;x<gw;x++){const k=y*gw+x;pull(k,x,y,-1,0);pull(k,x,y,0,-1);pull(k,x,y,-1,-1);pull(k,x,y,1,-1)}for(let x=gw-1;x>=0;x--)pull(y*gw+x,x,y,1,0)}
  for(let y=gh-1;y>=0;y--){for(let x=gw-1;x>=0;x--){const k=y*gw+x;pull(k,x,y,1,0);pull(k,x,y,0,1);pull(k,x,y,1,1);pull(k,x,y,-1,1)}for(let x=0;x<gw;x++)pull(y*gw+x,x,y,-1,0)}
 }
 for(let k=0;k<D.length;k++)D[k]=Math.sqrt(D[k]);return {src,D};
}
// 割り付けの規則。kind: 0=外 1=壁 2=窓・扉 3=柱
export function layout({gw,gh,kind,loops,box,keys,columns},o){
 const N=gw*gh,label=new Int32Array(N).fill(-1),ids=new Map,meta=[],put=(k,key,m)=>{let v=ids.get(key);if(v===undefined){v=meta.length;ids.set(key,v);meta.push(m())}label[k]=v};
 const pts=[],sides=[];loops.forEach((L,i)=>{for(const P of L)if(P.length>2)contour(P,i,pts,sides)});
 const near=pts.length?nearest(pts,gw,gh):null,h=o.size,len=o.size*o.ratio,H=box.y1-box.y0,cx=(box.x0+box.x1)/2,cy=(box.y0+box.y1)/2;
 const cnt=sides.map(s=>{let n=Math.max(1,Math.round(s.len/(s.arch?h*1.05:len)));if(s.arch&&n%2===0)n++;return n});
 const rings=o.rule==='ring'||o.rule==='zigzag'||o.rule==='scale'?1e9:o.rings,ringH=o.ringH*h;
 // 輪郭からの距離。角のまわりは、四角く回すか丸く回すかを選べる
 const away=(k,x,y)=>{const p=pts[near.src[k]];if(!p.corner||o.corner==='round')return near.D[k];const a=x+.5-p.x,b=y+.5-p.y,v=Math.max(a*p.n1[0]+b*p.n1[1],a*p.n2[0]+b*p.n2[1]);return v>0?v:near.D[k]};
 // 窓のまわりの輪。外側の輪ほど長くなるので、石の数も増やす
 const ringAt=(k,x,y)=>{const p=pts[near.src[k]],s=sides[p.side],d=away(k,x,y);let r=d/ringH;
  if(o.rule==='zigzag'){const n=Math.max(2,cnt[p.side]),q=p.t*n,z=Math.abs(q%1-.5)*2;r+=p.corner?0:z*.9;const R=Math.floor(r);put(k,`z${p.owner}|${p.corner?'c'+p.side:p.side+'|'+Math.floor(q+(R%2?.5:0))}|${R}`,()=>({ring:R,owner:p.owner}));return}
  if(o.rule==='scale'){const n=Math.max(2,cnt[p.side]);let R=Math.floor(r),q=p.t*n+(R%2?.5:0),f=q%1-.5;if((r%1)>Math.sqrt(Math.max(0,1-4*f*f))*.62+.38){R++;q=p.t*n+(R%2?.5:0)}put(k,`s${p.owner}|${p.corner?'c'+p.side:p.side+'|'+Math.floor(q)}|${R}`,()=>({ring:R,owner:p.owner}));return}
  const R=Math.floor(r);if(p.corner){const n=o.corner==='round'?Math.max(1,Math.round(p.span*(R+.5)*ringH/len)):Math.max(1,2*Math.round((R+.5)*ringH/len)),a=x+.5-p.x,b=y+.5-p.y,f=clamp(Math.acos(clamp((a*p.n1[0]+b*p.n1[1])/(Math.hypot(a,b)||1),-1,1))/p.span,0,.999);put(k,`c${p.side}|${R}|${Math.floor(f*n)}`,()=>({ring:R,owner:p.owner,corner:true}));return}
  const grow=s.turn>.3?1+(R+.5)*ringH*s.turn/s.len:1,n=R<2||grow<1.4?cnt[p.side]:Math.max(1,Math.round(s.len*grow/len)),q=s.arch&&R<2||R===0?Math.floor(p.t*n):Math.floor(p.t*n+(R%2?.5:0));put(k,`r${p.side}|${R}|${q}`,()=>({ring:R,owner:p.owner,arch:s.arch}))};
 // 残りの壁
 const free=new Uint8Array(N);for(let k=0;k<N;k++){if(kind[k]===1||(kind[k]===3&&!o.drums)){if(near&&away(k,k%gw,(k/gw)|0)<rings*ringH)ringAt(k,k%gw,(k/gw)|0);else free[k]=1}}
 if(o.drums)for(const c of columns){const n=Math.max(1,Math.round((c.y1-c.y0)/(h*1.6)));for(let y=Math.max(0,Math.floor(c.y0));y<Math.min(gh,c.y1+1);y++)for(let x=Math.max(0,Math.floor(c.x0));x<Math.min(gw,c.x1+1);x++){const k=y*gw+x;if(kind[k]===3&&label[k]<0)put(k,`d${c.i}|${clamp(Math.floor((y-c.y0)/(c.y1-c.y0)*n),0,n-1)}`,()=>({ring:0,owner:-1,drum:true}))}}
 const rule=o.rule;
 if(rule==='course'||rule==='ashlar'){
  // 段の線は、窓の上端・下端にそろえる
  let ks=[box.y0,...keys.filter(y=>y>box.y0+h*.6&&y<box.y1-h*.6),box.y1].sort((a,b)=>a-b);const m=[ks[0]];for(const y of ks.slice(1))if(y-m.at(-1)>h*.55)m.push(y);m[m.length-1]=box.y1;
  const rows=[];for(let i=0;i<m.length-1;i++){const n=Math.max(1,Math.round((m[i+1]-m[i])/h));for(let j=0;j<n;j++)rows.push([m[i]+(m[i+1]-m[i])*j/n,m[i]+(m[i+1]-m[i])*(j+1)/n])}
  rows.forEach(([a,b],r)=>{const y0=Math.max(0,Math.round(a)),y1=Math.min(gh,Math.round(b));if(y1<=y0)return;
   // 窓や輪で切れた区間ごとに、端までちょうど割り切れる長さにする
   const need=(y1-y0)*.5,runs=[];let s=-1;for(let x=0;x<=gw;x++){let n=0;if(x<gw)for(let y=y0;y<y1;y++)n+=free[y*gw+x];const on=x<gw&&n>=need;if(on&&s<0)s=x;if(!on&&s>=0){runs.push([s,x]);s=-1}}
   if(!runs.length)runs.push([0,gw]);const cut=runs.map(([p,q],i)=>{const L=q-p,v=rule==='ashlar'?.7+hash(r,i,o.seed)*.7:1,n=Math.max(1,Math.round(L/(len*v))),c=[p],odd=r%2;if(odd&&n>1){for(let j=0;j<n;j++)c.push(p+L*(j+.5)/n)}else for(let j=1;j<n;j++)c.push(p+L*(j+(rule==='ashlar'?(hash(r*7+j,i,o.seed)-.5)*.5:0))/n);c.push(q);return c});
   for(let x=0;x<gw;x++){let i=0,bd=1e9;runs.forEach(([p,q],j)=>{const d=x<p?p-x:x>=q?x-q+1:0;if(d<bd){bd=d;i=j}});let j=0;const c=cut[i];while(j<c.length-2&&x>=Math.round(c[j+1]))j++;for(let y=y0;y<y1;y++){const k=y*gw+x;if(free[k])put(k,`w${r}|${i}|${j}`,()=>({ring:99,owner:-1,row:r}))}}});
 }else if(rule==='rubble'){
  const cell=h*1.25,nx=Math.ceil(gw/cell)+1,ny=Math.ceil(gh/cell)+1;let P=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)P.push([(i+.5+(hash(i,j,o.seed)-.5)*.95)*cell,(j+.5+(hash(j,i,o.seed+9)-.5)*.95)*cell]);
  const own=(x,y)=>{const i0=Math.floor(x/cell),j0=Math.floor(y/cell);let b=0,d=1e18;for(let j=Math.max(0,j0-2);j<=Math.min(ny-1,j0+2);j++)for(let i=Math.max(0,i0-2);i<=Math.min(nx-1,i0+2);i++){const p=P[j*nx+i],a=(p[0]-x)/1.25,c=p[1]-y,e=a*a+c*c;if(e<d){d=e;b=j*nx+i}}return b};
  {const S=P.map(()=>[0,0,0]);for(let y=0;y<gh;y+=2)for(let x=0;x<gw;x+=2)if(free[y*gw+x]){const s=S[own(x,y)];s[0]+=x;s[1]+=y;s[2]++}P=P.map((p,i)=>S[i][2]?[(p[0]+S[i][0]/S[i][2])/2,(p[1]+S[i][1]/S[i][2])/2]:p)}
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const k=y*gw+x;if(free[k]){const b=own(x,y);put(k,'v'+b,()=>({ring:99,owner:-1}))}}
 }else if(!['ring','zigzag','scale'].includes(rule))for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const k=y*gw+x;if(!free[k])continue;const X=x+.5-cx,Y=y+.5-box.y0;let key;
  if(rule==='hex'){const s=h*.72,q=(Math.sqrt(3)/3*X-Y/3)/s,r=2/3*Y/s;let a=Math.round(q),b=Math.round(r),c=Math.round(-q-r);const da=Math.abs(a-q),db=Math.abs(b-r),dc=Math.abs(c+q+r);if(da>db&&da>dc)a=-b-c;else if(db>dc)b=-a-c;key=`h${a}|${b}`}
  else if(rule==='herring'){const w=h*.8,u=(X+Y)*Math.SQRT1_2/w,v=(Y-X)*Math.SQRT1_2/w,i=Math.floor(u),j=Math.floor(v),m=(((i-j)%4)+4)%4;key=m<2?`x${i-m}|${j}`:`y${i}|${j-(3-m)}`}
  else if(rule==='diamond'){const w=h*1.7;key=`d${Math.floor((X/1.5+Y)/w)}|${Math.floor((Y-X/1.5)/w)}`}
  else{const px=(o.px-.5)*(box.x1-box.x0),py=(1-o.py)*H,dx=X-px,dy=Y-py,d=Math.hypot(dx,dy),r=Math.floor(d/(h*1.15)),n=r?Math.max(6,Math.round(6.2832*(r+.5)*h*1.15/(len*1.05)/6)*6):1;key=`m${r}|${Math.floor(((Math.atan2(dy,dx)/6.28318+1.75)%1)*n+(r%2)*.5)%n}`}
  put(k,key,()=>({ring:99,owner:-1}))}
 return {...finish(label,meta,gw,gh,Math.max(6,h*h*o.minStone),h*o.minStone*1.7),near};
}
// つながっていない破片を分ける。小さい石と細長い切れ端は消し、まわりの石を同じ速さで広げて埋める
function finish(label,meta,gw,gh,min,thin){
 const N=gw*gh,comp=new Int32Array(N).fill(-1),stack=new Int32Array(N),C=[],find=i=>i;
 for(let i=0;i<N;i++){if(label[i]<0||comp[i]>=0)continue;const id=C.length,l=label[i];let sp=0,n=0,x0=gw,x1=0,y0=gh,y1=0;stack[sp++]=i;comp[i]=id;while(sp){const k=stack[--sp],x=k%gw,y=(k/gw)|0;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(x&&label[k-1]===l&&comp[k-1]<0){comp[k-1]=id;stack[sp++]=k-1}if(x<gw-1&&label[k+1]===l&&comp[k+1]<0){comp[k+1]=id;stack[sp++]=k+1}if(k>=gw&&label[k-gw]===l&&comp[k-gw]<0){comp[k-gw]=id;stack[sp++]=k-gw}if(k<N-gw&&label[k+gw]===l&&comp[k+gw]<0){comp[k+gw]=id;stack[sp++]=k+gw}}const L=Math.hypot(x1-x0+1,y1-y0+1);C.push({n,l,bad:n<min||n/L<thin})}
 let front=[];for(let k=0;k<N;k++){const c=comp[k];if(c<0||C[c].bad)continue;const x=k%gw;if((x&&comp[k-1]>=0&&C[comp[k-1]].bad)||(x<gw-1&&comp[k+1]>=0&&C[comp[k+1]].bad)||(k>=gw&&comp[k-gw]>=0&&C[comp[k-gw]].bad)||(k<N-gw&&comp[k+gw]>=0&&C[comp[k+gw]].bad))front.push(k)}
 while(front.length){const next=[];for(const k of front){const c=comp[k],x=k%gw,go=j=>{if(comp[j]>=0&&C[comp[j]].bad){comp[j]=c;next.push(j)}};if(x)go(k-1);if(x<gw-1)go(k+1);if(k>=gw)go(k-gw);if(k<N-gw)go(k+gw)}front=next}
 const S=new Map;for(let i=0;i<N;i++){if(comp[i]<0)continue;const r=find(comp[i]);comp[i]=r;let s=S.get(r);if(!s){s={id:S.size,first:i,n:0,x:0,y:0,...meta[C[r].l]};S.set(r,s)}s.n++;s.x+=i%gw;s.y+=(i/gw)|0}
 const list=[...S.values()].filter(s=>s.n>=6);for(const s of list){s.x=s.x/s.n+.5;s.y=s.y/s.n+.5;const r=comp[s.first];s.poly=trace(comp,r,s.first,gw,gh)}
 return {stones:list.filter(s=>s.poly.length>2),comp};
}
// 画素の角をたどった外周を、直線にまとめる
function trace(comp,id,first,gw,gh){
 const at=(x,y)=>x>=0&&y>=0&&x<gw&&y<gh&&comp[y*gw+x]===id,x0=first%gw,y0=(first/gw)|0,P=[];let x=x0,y=y0,d=0,g=0; // d: 0右 1下 2左 3上（左手側が外）
 do{P.push([x,y]);const [l,r]=d===0?[at(x,y-1),at(x,y)]:d===1?[at(x,y),at(x-1,y)]:d===2?[at(x-1,y),at(x-1,y-1)]:[at(x-1,y-1),at(x,y-1)];
  if(l)d=(d+3)%4;else if(!r)d=(d+1)%4;x+=[1,0,-1,0][d];y+=[0,1,0,-1][d]}while((x!==x0||y!==y0||g<3)&&++g<200000&&!(x===x0&&y===y0));
 return simplify(P,1.05);
}
function simplify(P,e){
 // 端点を角に置くため、最も離れた2点から始める
 const far=a=>{let k=0,m=-1;P.forEach((p,i)=>{const d=Math.hypot(p[0]-P[a][0],p[1]-P[a][1]);if(d>m){m=d;k=i}});return k};let a=far(0),b=far(a);if(a>b)[a,b]=[b,a];
 const rdp=(s,t,out)=>{const p=P[s%P.length],q=P[t%P.length],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;let k=0,m=0;for(let i=s+1;i<t;i++){const r=P[i%P.length],d=Math.abs((q[0]-p[0])*(p[1]-r[1])-(p[0]-r[0])*(q[1]-p[1]))/l;if(d>m){m=d;k=i}}if(m>e){rdp(s,k,out);rdp(k,t,out)}else out.push(p)};
 const o=[];rdp(a,b,o);rdp(b,a+P.length,o);
 // 斜めの線に残る1画素の段を落とす
 return o.filter((p,i)=>{const q=o[(i+o.length-1)%o.length],r=o[(i+1)%o.length];return Math.abs((p[0]-q[0])*(r[1]-q[1])-(p[1]-q[1])*(r[0]-q[0]))>.6});
}
// 外周を内側へ寄せる（目地と面取り）
export function inset(P,d){
 const n=P.length;let A=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const s=A>0?1:-1;
 return P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],l1=Math.hypot(p[0]-a[0],p[1]-a[1])||1,l2=Math.hypot(b[0]-p[0],b[1]-p[1])||1,n1=[-(p[1]-a[1])/l1*s,(p[0]-a[0])/l1*s],n2=[-(b[1]-p[1])/l2*s,(b[0]-p[0])/l2*s],k=Math.max(.35,1+n1[0]*n2[0]+n1[1]*n2[1]);return [p[0]+(n1[0]+n2[0])/k*d,p[1]+(n1[1]+n2[1])/k*d]});
}
export const polyArea=P=>{let A=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];A+=a[0]*b[1]-b[0]*a[1]}return A/2};
