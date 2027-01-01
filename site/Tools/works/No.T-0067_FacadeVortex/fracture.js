// 壁を割る。どの割り方も「すき間なく敷き詰めた凸多角形」を作り、最後に建物の外形で切り取る。座標は壁の座標（y上）
export const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2};
export const centroid=p=>{let a=0,x=0,y=0;for(let i=0,j=p.length-1;i<p.length;j=i++){const k=p[j][0]*p[i][1]-p[i][0]*p[j][1];a+=k;x+=(p[j][0]+p[i][0])*k;y+=(p[j][1]+p[i][1])*k}if(Math.abs(a)<1e-9)return [p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];return [x/a/3,y/a/3]};
// nx*x+ny*y<=d の側を残す
const half=(p,nx,ny,d)=>{const o=[];for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],b=p[i],u=nx*a[0]+ny*a[1]-d,v=nx*b[0]+ny*b[1]-d;if(u<=0!==v<=0){const t=u/(u-v);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}if(v<=0)o.push(b)}return o};
const box=p=>{let a=1/0,b=1/0,c=-1/0,d=-1/0;for(const [x,y] of p){if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y}return [a,b,c,d]};
export const inside=(loops,x,y)=>{let v=false;for(const p of loops)for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],b=p[i];if(a[1]>y!==b[1]>y&&x<a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))v=!v}return v};
function voronoi(sites,B,cell){
 const g=new Map,key=(i,j)=>i*8192+j,I=v=>Math.floor((v-B[0])/cell)+64,J=v=>Math.floor((v-B[1])/cell)+64;sites.forEach((s,n)=>{const k=key(I(s[0]),J(s[1]));(g.get(k)||g.set(k,[]).get(k)).push(n)});
 const far=Math.ceil(Math.max(B[2]-B[0],B[3]-B[1])/cell)+2;
 return sites.map((s,n)=>{let p=[[B[0],B[1]],[B[2],B[1]],[B[2],B[3]],[B[0],B[3]]];const i=I(s[0]),j=J(s[1]);
  for(let r=0;r<far;r++){for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b+=Math.abs(a)===r?1:Math.max(1,2*r)){for(const m of g.get(key(i+a,j+b))||[]){if(m===n)continue;const q=sites[m],nx=q[0]-s[0],ny=q[1]-s[1];p=half(p,nx,ny,(q[0]*q[0]+q[1]*q[1]-s[0]*s[0]-s[1]*s[1])/2);if(p.length<3)return null}}
   let R=0;for(const v of p)R=Math.max(R,Math.hypot(v[0]-s[0],v[1]-s[1]));if(r*cell>2*R)break}
  return p}).filter(Boolean);
}
export const CUTS={shard:'鋭い破片',crack:'ひび割れ',impact:'放射状のひび',block:'石のブロック',tri:'三角形',bar:'縦長の板',hex:'六角形',layer:'横の層',window:'窓ごと',spiral:'うず巻きのひび'};
export function fracture({cut,size,vary,rnd,wall,outline,center,max=2600,bays=[],windows=[]}){
 const {x0,y0,x1,y1}=wall,w=x1-x0,h=y1-y0,e=.02,B=[x0-e,y0-e,x1+e,y1+e],z=Math.max(size,Math.sqrt(w*h/max)),rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];let cells=[];
 if(cut==='shard'){ // まっすぐな割れ目で、何度も2つに割る。大きさも形もばらばらになる
  const st=[rect(...B)];while(st.length){const p=st.pop(),A=area(p),b=box(p),goal=z*z*Math.exp((rnd()*2-1.15)*1.5*vary);if(A<goal||cells.length+st.length>max*1.6){cells.push(p);continue}
   const c=centroid(p);let xx=0,xy=0,yy=0;for(const [x,y] of p){const a=x-c[0],d=y-c[1];xx+=a*a;xy+=a*d;yy+=d*d}
   const a=.5*Math.atan2(2*xy,xx-yy)+(rnd()-.5)*(A>z*z*30?.7:1.9),nx=Math.cos(a),ny=Math.sin(a),k=Math.sqrt(A)*.32*(rnd()-.5),d=nx*c[0]+ny*c[1]+k,u=half(p,nx,ny,d),v=half(p,-nx,-ny,-d);if(u.length<3||v.length<3)cells.push(p);else st.push(u,v)}
 }else if(cut==='block'){const n=Math.max(2,Math.round(h/(z*.8))),s=(B[3]-B[1])/n;for(let j=0;j<n;j++){let x=B[0]-rnd()*z;while(x<B[2]){const l=z*(1.25+(rnd()*2-1)*.75*vary);cells.push(rect(Math.max(B[0],x),B[1]+j*s,Math.min(B[2],x+l),B[1]+(j+1)*s));x+=l}}cells=cells.filter(p=>p[1][0]-p[0][0]>1e-3)}
 else if(cut==='bar'){let x=B[0];while(x<B[2]-1e-4){const l=z*(.42+.4*rnd()*vary),r=B[2]-x-l<z*.2?B[2]:x+l;let y=B[1];while(y<B[3]-1e-4){const m=z*(2.6+4*rnd()*vary),t=B[3]-y-m<z?B[3]:y+m;cells.push(rect(x,y,r,t));y=t}x=r}}
 else if(cut==='hex'){const r=z*.68,n=Math.ceil((B[2]-B[0])/(r*1.5))+1,m=Math.ceil((B[3]-B[1])/(r*Math.sqrt(3)))+1;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const x=B[0]+i*r*1.5,y=B[1]+(j+(i%2)*.5)*r*Math.sqrt(3);cells.push(Array.from({length:6},(_,k)=>[x+Math.cos(k*Math.PI/3)*r,y+Math.sin(k*Math.PI/3)*r]))}}
 else if(cut==='layer'){let y=B[1];while(y<B[3]-1e-4){const l=z*(.4+.35*rnd()*vary),t=B[3]-y-l<z*.25?B[3]:y+l;let x=B[0];while(x<B[2]-1e-4){const m=z*(2.4+4*rnd()*vary),r=B[2]-x-m<z?B[2]:x+m;cells.push(rect(x,y,r,t));x=r}y=t}}
 else if(cut==='window'){ // 窓は1枚のまま、まわりの壁だけを割る
  const put=(a,b,c,d,keep)=>{if(c-a<1e-4||d-b<1e-4)return;const n=keep?1:Math.max(1,Math.round((c-a)/z/1.5)),m=keep?1:Math.max(1,Math.round((d-b)/z/1.5));for(let i=0;i<n;i++)for(let j=0;j<m;j++)cells.push(rect(a+(c-a)*i/n,b+(d-b)*j/m,a+(c-a)*(i+1)/n,b+(d-b)*(j+1)/m))};
  for(const q of bays){const a=q.x0<=x0+.01?B[0]:q.x0,b=q.y0<=y0+.01?B[1]:q.y0,c=q.x1>=x1-.01?B[2]:q.x1,d=q.y1>=y1-.01?B[3]:q.y1,W=q.win.map(i=>windows[i]).filter(Boolean).sort((p,q)=>p.x0-q.x0),g=h*.012;let x=a;
   for(const w of W){const u=Math.max(x,w.x0-g),v=Math.min(c,w.x1+g),s=Math.max(b,w.y0-g),t=Math.min(d,w.y1+g);if(v-u<1e-3||t-s<1e-3)continue;put(x,b,u,d);put(u,b,v,s);put(u,s,v,t,true);put(u,t,v,d);x=v}put(x,b,c,d)}}
 else if(cut==='tri'){const n=Math.max(1,Math.round((B[2]-B[0])/z/1.25)),m=Math.max(1,Math.round((B[3]-B[1])/z/1.25)),dx=(B[2]-B[0])/n,dy=(B[3]-B[1])/m,P=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)P.push([B[0]+dx*(i+(i&&i<n?(rnd()-.5)*.55*vary:0)),B[1]+dy*(j+(j&&j<m?(rnd()-.5)*.55*vary:0))]);for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=P[j*(n+1)+i],b=P[j*(n+1)+i+1],c=P[(j+1)*(n+1)+i+1],d=P[(j+1)*(n+1)+i];cells.push(...(rnd()<.5?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]]))}}
 else{const S=[];if(cut==='impact'){const R=Math.hypot(w,h);let r=z*.35,k=0;while(r<R&&S.length<max){const step=Math.max(z*.45,r*.3),n=Math.max(5,Math.round(Math.PI*2*r/(z*(.7+r/h*.5))));for(let i=0;i<n;i++){const a=(i+(k%2)*.5+(rnd()-.5)*.8*vary)/n*Math.PI*2,q=r+(rnd()-.5)*step*vary,x=center[0]+Math.cos(a)*q,y=center[1]+Math.sin(a)*q;if(x>B[0]&&x<B[2]&&y>B[1]&&y<B[3])S.push([x,y])}r+=step;k++}}
  else if(cut==='spiral'){const R=Math.hypot(w,h),n=Math.min(max*2,Math.round(Math.PI*R*R/(z*z)));for(let i=0;i<n;i++){const r=z*.56*Math.sqrt(i+.3),a=i*2.399963+(rnd()-.5)*.12*vary,x=center[0]+Math.cos(a)*r,y=center[1]+Math.sin(a)*r;if(x>B[0]&&x<B[2]&&y>B[1]&&y<B[3])S.push([x,y])}}
  else{const n=Math.max(2,Math.round(w/z)),m=Math.max(2,Math.round(h/z));for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=.98*vary;S.push([x0+(i+.5+(rnd()-.5)*k)*w/n,y0+(j+.5+(rnd()-.5)*k)*h/m]);if(rnd()<.35*vary)S.push([x0+(i+rnd())*w/n,y0+(j+rnd())*h/m])}}
  cells=voronoi(S,B,z*1.2)}
 // 建物の外形で切る
 const loops=outline?.length?outline:[rect(...B)],edges=[];for(const l of loops)for(let i=0,j=l.length-1;i<l.length;j=i++)edges.push([Math.min(l[i][0],l[j][0]),Math.min(l[i][1],l[j][1]),Math.max(l[i][0],l[j][0]),Math.max(l[i][1],l[j][1])]);
 const out=[];for(const p of cells){const b=box(p),near=edges.some(q=>q[0]<b[2]&&q[2]>b[0]&&q[1]<b[3]&&q[3]>b[1]);if(!near){const c=centroid(p);if(inside(loops,...c))out.push({poly:p,convex:true});continue}
  const s=area(p)>0?1:-1;for(const l of loops){if(area(l)*area(loops[0])<0)continue;let q=l;for(let i=0,j=p.length-1;i<p.length&&q.length>2;j=i++){const a=p[j],c=p[i],nx=(c[1]-a[1])*s,ny=-(c[0]-a[0])*s;q=half(q,nx,ny,nx*a[0]+ny*a[1])}
   q=q.filter((v,i)=>{const u=q[(i+1)%q.length];return Math.hypot(v[0]-u[0],v[1]-u[1])>1e-5});if(q.length>2&&Math.abs(area(q))>1e-5)out.push({poly:area(q)<0?q.reverse():q,convex:false})}}
 return out;
}
