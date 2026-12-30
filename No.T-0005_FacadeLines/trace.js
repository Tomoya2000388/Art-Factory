// 画像から線と面を取り出すWorker。
// 黒い部分（mask）：黒と透明の境目をたどって輪郭にする。壁の線は、窓の縁の高さ・位置で壁を横切る線
// 線画（line）・写真（photo）：線の画素を細線化し、つながりをたどって折れ線にする
// 最後に、線で囲まれた面を塗り分ける
let W=0,H=0,N=0,AROUND=[];
let rgba=null,rect=null,kind='line',baseKey='',base=null,solid=null;

self.onmessage=({data:m})=>{
 try{
  if(m.rgba){rgba=new Uint8ClampedArray(m.rgba);rect=m.rect;W=m.width;H=m.height;N=W*H;AROUND=[-W,-W+1,1,W+1,W,W-1,-1,-W-1];baseKey='';solid=null;kind=detectKind()}
  const mode=m.mode==='auto'?m.vector?'svg':kind:m.mode,key=[mode,m.detail,m.blur,m.minLen,m.offset,m.lines].join();
  if(key!==baseKey){base=mode==='svg'?m.vector.map(a=>finish(a.pts.map(p=>p.slice()),a.closed)).filter(p=>p.length>=Math.min(m.minLen,4)):mode==='mask'?outlines(m.offset,m.lines,m.minLen):trace(mode==='photo'?edges(m.detail/100,m.blur):ink(m.detail/100),mode==='photo'?1.5:1.1,m.minLen);baseKey=key}
  // 手作業の修正（消した線・描き足した線）は、線を取り直しても画面上の位置で当て直す
  let paths=base;
  for(const p of m.erased){const i=nearest(paths,p[0],p[1],14);if(i>=0)paths=paths.filter((_,j)=>j!==i)}
  paths=paths.concat(m.added.map(a=>finish(a.pts.map(p=>p.slice()),a.closed)));
  const f=faces(paths,m.gap,m.facesOff,mode==='mask'?blackness():null);
  self.postMessage({id:m.id,mode,paths,map:f.map,faces:f.list},[f.map.buffer]);
 }catch(e){self.postMessage({id:m.id,error:e?.message||String(e)})}
};

function gray(){const g=new Float32Array(N);for(let i=0,j=0;i<N;i++,j+=4)g[i]=(rgba[j]*.299+rgba[j+1]*.587+rgba[j+2]*.114)/255;return g}
const inside=(m,f)=>{for(let y=Math.max(m,rect.y+m);y<Math.min(H-m,rect.y+rect.h-m);y++)for(let x=Math.max(m,rect.x+m);x<Math.min(W-m,rect.x+rect.w-m);x++)f(y*W+x)};
// 透過PNGなら不透明度、そうでなければ地の色（いちばん多い明るさ）との差を「線の濃さ」とみなす
function inkLevel(){
 let n=0,opaque=0;inside(0,i=>{n++;if(rgba[i*4+3]>127)opaque++});
 const out=new Float32Array(N);
 if(opaque<n*.8){inside(0,i=>{out[i]=rgba[i*4+3]/255});return out}
 const g=gray(),hist=new Uint32Array(64);inside(0,i=>hist[Math.min(63,g[i]*64|0)]++);
 let bg=0;for(let i=1;i<64;i++)if(hist[i]>hist[bg])bg=i;
 const level=(bg+.5)/64,range=Math.max(level,1-level);
 inside(0,i=>{out[i]=Math.abs(g[i]-level)/range});return out;
}
function detectKind(){const v=inkLevel();let n=0,flat=0;inside(0,i=>{n++;if(v[i]<.06)flat++});return bold()?'mask':flat>n*.7?'line':'photo'}
// 黒い部分の濃さ（0〜1）。透過画像は不透明度、そうでなければ暗さ
function blackness(){
 if(solid)return solid;
 solid=new Float32Array(N);let n=0,opaque=0;inside(0,i=>{n++;if(rgba[i*4+3]>127)opaque++});rect.clear=opaque<n*.98;
 const g=rect.clear?null:gray();inside(0,i=>{solid[i]=g?1-g[i]:rgba[i*4+3]/255});return solid;
}
// ほぼ2色で、太い塗りがほとんどなら「黒い部分」の画像とみなす
function bold(){
 const v=blackness();let n=0,mid=0,ink=0,deep=0;const r=8;
 inside(r,i=>{n++;const a=v[i];if(a>.2&&a<.8)mid++;if(a>.5){ink++;if(v[i-r]>.5&&v[i+r]>.5&&v[i-r*W]>.5&&v[i+r*W]>.5)deep++}});
 return mid<n*.04&&ink>n*.005&&deep>ink*.5;
}

// 濃さ0.5の境目を、画素より細かい精度でたどる（マーチングスクエア）。進む向きの右側が黒
function outlines(offset,lines,minLen){
 const v=blackness(),next=new Map,point=new Map,C=.5;
 const cut=(i,j)=>{const t=(C-v[i])/(v[j]-v[i]);return [(i%W)+.5+t*((j%W)-(i%W)),(i/W|0)+.5+t*((j/W|0)-(i/W|0))]};
 const link=(a,pa,b,pb)=>{point.set(a,pa);point.set(b,pb);next.set(a,b)};
 for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){
  const i=y*W+x,a=v[i]>C,b=v[i+1]>C,c=v[i+W+1]>C,d=v[i+W]>C;if(a===b&&b===c&&c===d)continue;
  // 4辺を時計回りに見て、黒→白に変わる辺と白→黒に変わる辺をつなぐ
  const e=[[i,i+1,i*2],[i+1,i+W+1,(i+1)*2+1],[i+W+1,i+W,(i+W)*2],[i+W,i,i*2+1]],s=[a,b,c,d],out=[],into=[];
  for(let k=0;k<4;k++)if(s[k]!==s[(k+1)%4])(s[k]?out:into).push(k);
  for(const k of out){let q=into[0];if(into.length>1)q=(k+1)%4;link(e[k][2],cut(e[k][0],e[k][1]),e[q][2],cut(e[q][0],e[q][1]))}
 }
 const has=new Set(next.values()),starts=[...next.keys()].filter(k=>!has.has(k)),loops=[],used=new Set;
 const walk=k=>{const pts=[];let c=k;while(c!==undefined&&!used.has(c)){used.add(c);pts.push(point.get(c));c=next.get(c)}return {pts,closed:c===k}};
 for(const k of starts)loops.push(walk(k));for(const k of next.keys())if(!used.has(k))loops.push(walk(k));
 const shapes=loops.filter(p=>p.pts.length>3&&length(p.pts)>=Math.max(minLen,8)).map(p=>({pts:shift(clean(p.pts,p.closed,.7),p.closed,offset),closed:p.closed}));
 let out=lines==='wall'?[]:shapes.map(p=>finish(p.pts,p.closed,true));
 if(lines!=='outline')out=out.concat(wallLines(shapes,offset));
 return out.filter(p=>p.length>=minLen);
}
// 折れ線を白い側（左側）へdだけずらす
function shift(p,closed,d){
 if(!d)return p;const n=p.length,dir=(a,b)=>{const l=dist(a,b)||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l]};
 return p.map((q,i)=>{
  const u=closed||i>0?dir(p[(i+n-1)%n],q):dir(q,p[1]),w=closed||i<n-1?dir(q,p[(i+1)%n]):u,k=d/Math.max(.35,1+u[0]*w[0]+u[1]*w[1]);
  return [q[0]+(u[1]+w[1])*k,q[1]-(u[0]+w[0])*k];
 });
}
// 窓の上下・左右の縁を延長し、黒い部分に当たるまで壁を横切る線を作る
function wallLines(shapes,offset){
 const rows=[],cols=[],v=blackness();
 for(const {pts,closed} of shapes)for(let i=0;i<pts.length-(closed?0:1);i++){
  const a=pts[i],b=pts[(i+1)%pts.length],dx=Math.abs(b[0]-a[0]),dy=Math.abs(b[1]-a[1]);
  if(dx>30&&dy<dx*.03)rows.push([(a[1]+b[1])/2,dx]);else if(dy>30&&dx<dy*.06)cols.push([(a[0]+b[0])/2,dy]);
 }
 // 近い位置の縁は、長い方に代表させる
 const pick=list=>{const r=[];for(const [p] of list.sort((a,b)=>b[1]-a[1]))if(r.every(q=>Math.abs(q-p)>Math.max(14,W/120,offset*2.5)))r.push(p);return r};
 const ys=pick(rows),xs=pick(cols),out=[],clear=Math.max(1,Math.floor(offset*.8)),wall=i=>v[i]<.5;
 // 壁が続く範囲を1本の線にし、直交する線との交点のいくつかで区切る
 const scan=(n,at,crossing,make,seed)=>{
  let s=-1;
  for(let i=0;i<=n;i++){
   const ok=i<n&&at(i);if(ok&&s<0)s=i;if(ok||s<0)continue;
   if(i-s>60){let from=s+offset;for(const c of crossing){const h=Math.sin(c*12.9898+seed*78.233)*43758.5453;if(c-from>W/32&&i-offset-c>W/32&&h-Math.floor(h)<.45){out.push(finish(make(from,c),false));from=c}}out.push(finish(make(from,i-offset),false))}
   s=-1;
  }
 };
 const asc=a=>a.slice().sort((p,q)=>p-q);
 // 線の太さの分だけ離れた画素も壁かどうかを見る
 for(const y of ys){const r=Math.floor(y)*W,c=clear*W;if(y<clear||y>=H-clear)continue;scan(W,x=>wall(r+x)&&wall(r-c+x)&&wall(r+c+x),asc(xs),(a,b)=>[[a,y],[b,y]],y)}
 for(const x of xs){const c=Math.floor(x);if(c<clear||c>=W-clear)continue;scan(H,y=>wall(y*W+c)&&wall(y*W+c-clear)&&wall(y*W+c+clear),asc(ys),(a,b)=>[[x,a],[x,b]],x)}
 return out;
}
function ink(detail){const v=inkLevel(),b=new Uint8Array(N),t=.85-detail*.75;inside(2,i=>{if(v[i]>t)b[i]=1});return b}

function edges(detail,sigma){
 let g=gray(),tmp=new Float32Array(N);
 const r=Math.max(1,Math.ceil(sigma*2.5)),k=[];let sum=0;
 for(let i=-r;i<=r;i++){const v=Math.exp(-i*i/(2*sigma*sigma));k.push(v);sum+=v}
 const x0=Math.max(0,rect.x),x1=Math.min(W,rect.x+rect.w)-1,y0=Math.max(0,rect.y),y1=Math.min(H,rect.y+rect.h)-1;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let s=0;for(let j=-r;j<=r;j++)s+=g[y*W+Math.min(x1,Math.max(x0,x+j))]*k[j+r];tmp[y*W+x]=s/sum}
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let s=0;for(let j=-r;j<=r;j++)s+=tmp[Math.min(y1,Math.max(y0,y+j))*W+x]*k[j+r];g[y*W+x]=s/sum}
 const mag=tmp.fill(0),dir=new Uint8Array(N);
 inside(3,i=>{
  const a=g[i-W-1],b=g[i-W],c=g[i-W+1],d=g[i-1],e=g[i+1],f=g[i+W-1],h=g[i+W],l=g[i+W+1];
  const gx=(c+2*e+l-a-2*d-f)/4,gy=(f+2*h+l-a-2*b-c)/4;
  mag[i]=Math.hypot(gx,gy);dir[i]=Math.round(((Math.atan2(gy,gx)+Math.PI)/Math.PI*4))%4;
 });
 const step=[1,W+1,W,W-1],hi=.13*Math.pow(.1,detail),lo=hi*.4,out=new Uint8Array(N),stack=[];
 const peak=i=>mag[i]>lo&&mag[i]>=mag[i-step[dir[i]]]&&mag[i]>mag[i+step[dir[i]]];
 inside(4,i=>{if(mag[i]>hi&&!out[i]&&peak(i)){out[i]=1;stack.push(i);while(stack.length){const p=stack.pop();for(const d of AROUND)if(!out[p+d]&&peak(p+d)){out[p+d]=1;stack.push(p+d)}}}});
 return out;
}

// Zhang-Suenの細線化。最後に階段状の余分な角を取り、分岐以外の画素の隣を必ず2つにする
function thin(b){
 for(let x=0;x<W;x++)b[x]=b[N-1-x]=0;for(let y=0;y<H;y++)b[y*W]=b[y*W+W-1]=0;
 let list=[];for(let i=0;i<N;i++)if(b[i])list.push(i);
 for(let changed=true;changed;){
  changed=false;
  for(let s=0;s<2;s++){
   const del=[];
   for(const i of list){
    const p2=b[i-W],p3=b[i-W+1],p4=b[i+1],p5=b[i+W+1],p6=b[i+W],p7=b[i+W-1],p8=b[i-1],p9=b[i-W-1],n=p2+p3+p4+p5+p6+p7+p8+p9;
    if(n<2||n>6)continue;
    if((!p2&&p3)+(!p3&&p4)+(!p4&&p5)+(!p5&&p6)+(!p6&&p7)+(!p7&&p8)+(!p8&&p9)+(!p9&&p2)!==1)continue;
    if(s?(p2&&p4&&p8)||(p2&&p6&&p8):(p2&&p4&&p6)||(p4&&p6&&p8))continue;
    del.push(i);
   }
   for(const i of del)b[i]=0;
   if(del.length){changed=true;list=list.filter(i=>b[i])}
  }
 }
 for(const i of list){
  const u=b[i-W],r=b[i+1],d=b[i+W],l=b[i-1];
  if((u&&r&&!d&&!l&&!b[i+W-1])||(r&&d&&!u&&!l&&!b[i-W-1])||(d&&l&&!u&&!r&&!b[i-W+1])||(l&&u&&!r&&!d&&!b[i+W+1]))b[i]=0;
 }
 return list.filter(i=>b[i]);
}

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function length(p){let l=0;for(let i=1;i<p.length;i++)l+=dist(p[i-1],p[i]);return l}

function trace(b,eps,minLen){
 const list=thin(b),deg=new Uint8Array(N),node=new Int32Array(N).fill(-1),seen=new Uint8Array(N),at=i=>[i%W+.5,(i/W|0)+.5];
 for(const i of list){let n=0;for(const d of AROUND)n+=b[i+d];deg[i]=n}
 // 端点・分岐点（隣り合う分岐画素は1つの点にまとめる）
 let nodes=[];
 for(const i of list)if(deg[i]!==2&&node[i]<0){
  const id=nodes.length,stack=[i];let x=0,y=0,n=0;node[i]=id;
  while(stack.length){const p=stack.pop(),q=at(p);x+=q[0];y+=q[1];n++;for(const d of AROUND)if(b[p+d]&&deg[p+d]!==2&&node[p+d]<0){node[p+d]=id;stack.push(p+d)}}
  nodes.push({x:x/n,y:y/n,n,to:id});
 }
 let parts=[];
 const walk=(from,first)=>{
  const pts=[at(from),at(first)];let prev=from,cur=first;seen[cur]=1;
  for(;;){
   let next=-1;for(const d of AROUND){const p=cur+d;if(b[p]&&p!==prev&&(node[p]>=0||!seen[p]||p===from)){next=p;if(node[p]>=0)break}}
   if(next<0)return {pts,end:-1};
   pts.push(at(next));
   if(node[next]>=0)return {pts,end:node[next]};
   if(next===from)return {pts,end:-2};
   seen[next]=1;prev=cur;cur=next;
  }
 };
 for(const i of list)if(node[i]>=0)for(const d of AROUND){
  const p=i+d;if(!b[p]||node[p]>=0||seen[p])continue;
  const r=walk(i,p);if(r.end<0){nodes.push({x:r.pts.at(-1)[0],y:r.pts.at(-1)[1],n:1,to:nodes.length});r.end=nodes.length-1}
  parts.push({pts:r.pts,a:node[i],b:r.end});
 }
 const done=[];
 for(const i of list)if(node[i]<0&&!seen[i]){seen[i]=1;for(const d of AROUND){const p=i+d;if(b[p]&&!seen[p]&&node[p]<0){const r=walk(i,p);if(r.end===-2)r.pts.pop();done.push({pts:r.pts,closed:r.end===-2});break}}}
 // ごく短い線でつながる分岐は、本来1つの交点
 const root=i=>{while(nodes[i].to!==i)i=nodes[i].to;return i};
 const count=()=>{const c=new Map;for(const p of parts)for(const e of [p.a,p.b])c.set(root(e),(c.get(root(e))||0)+1);return c};
 let c=count();
 parts=parts.filter(p=>{
  const l=length(p.pts),a=root(p.a),z=root(p.b);
  if(l<6&&a!==z&&c.get(a)>1&&c.get(z)>1){const A=nodes[a],Z=nodes[z];A.x=(A.x+Z.x)/2;A.y=(A.y+Z.y)/2;Z.to=a;return false}
  return !(a===z&&l<10);
 });
 c=count();
 parts=parts.filter(p=>length(p.pts)>=9||c.get(root(p.a))===1&&c.get(root(p.b))===1||(c.get(root(p.a))>1&&c.get(root(p.b))>1));
 // 分岐では、まっすぐ続く線どうしをつなぐ
 const ends=new Map;
 parts.forEach((p,i)=>{
  p.link=[null,null];
  [p.a,p.b].forEach((n,s)=>{
   n=root(n);const o=[nodes[n].x,nodes[n].y],q=s?p.pts.slice().reverse():p.pts;p.pts[s?p.pts.length-1:0]=o;
   const t=q[Math.min(q.length-1,12)],l=dist(t,o)||1;
   if(!ends.has(n))ends.set(n,[]);ends.get(n).push({i,s,d:[(t[0]-o[0])/l,(t[1]-o[1])/l]});
  });
 });
 for(const e of ends.values()){
  const pairs=[];for(let i=0;i<e.length;i++)for(let j=i+1;j<e.length;j++)pairs.push([e[i].d[0]*e[j].d[0]+e[i].d[1]*e[j].d[1],e[i],e[j]]);
  pairs.sort((a,b)=>a[0]-b[0]);
  for(const [cos,p,q] of pairs)if((e.length===2||cos<-.88)&&!parts[p.i].link[p.s]&&!parts[q.i].link[q.s]){parts[p.i].link[p.s]=[q.i,q.s];parts[q.i].link[q.s]=[p.i,p.s]}
 }
 const used=new Uint8Array(parts.length);
 const chain=(i,s)=>{ // sの端から入ってたどる
  const pts=[];let closed=false;const i0=i;
  for(;;){
   used[i]=1;const q=s?parts[i].pts.slice().reverse():parts[i].pts;pts.push(...(pts.length?q.slice(1):q));
   const l=parts[i].link[1-s];if(!l)break;if(used[l[0]]){closed=l[0]===i0;break}
   [i,s]=l;
  }
  if(closed)pts.pop();done.push({pts,closed});
 };
 parts.forEach((p,i)=>{if(!used[i]){if(!p.link[0])chain(i,0);else if(!p.link[1])chain(i,1)}});
 parts.forEach((p,i)=>{if(!used[i])chain(i,0)});
 return done.map(p=>finish(clean(p.pts,p.closed,eps),p.closed,true)).filter(p=>p.length>=minLen&&p.pts.length>3);
}

// 折れ線の頂点にする点の番号を返す（Douglas-Peucker）
function simplify(p,eps,from,to){
 const keep=[from,to],stack=[[from,to]];
 while(stack.length){
  const [a,z]=stack.pop();if(z-a<2)continue;
  const dx=p[z][0]-p[a][0],dy=p[z][1]-p[a][1],l=Math.hypot(dx,dy);let m=0,k=-1;
  for(let i=a+1;i<z;i++){const d=l?Math.abs((p[i][0]-p[a][0])*dy-(p[i][1]-p[a][1])*dx)/l:dist(p[i],p[a]);if(d>m){m=d;k=i}}
  if(m>eps){keep.push(k);stack.push([a,k],[k,z])}
 }
 return keep.sort((a,b)=>a-b);
}
// 長い辺は、通った画素全体に最もよく合う直線を求める（両端の丸まりは除く）
function fit(p,a,z){
 const m=Math.min(6,(z-a)*.15|0),n=z-a-2*m+1;let x=0,y=0,xx=0,xy=0,yy=0;
 for(let i=a+m;i<=z-m;i++){x+=p[i][0];y+=p[i][1]}x/=n;y/=n;
 for(let i=a+m;i<=z-m;i++){const u=p[i][0]-x,v=p[i][1]-y;xx+=u*u;xy+=u*v;yy+=v*v}
 const t=Math.atan2(2*xy,xx-yy)/2;return {x,y,c:Math.cos(t),s:Math.sin(t)};
}
const cross=(l,m)=>{const d=l.c*m.s-l.s*m.c,t=((m.x-l.x)*m.s-(m.y-l.y)*m.c)/d;return [l.x+l.c*t,l.y+l.s*t]};
const project=(l,q)=>{const t=(q[0]-l.x)*l.c+(q[1]-l.y)*l.s;return [l.x+l.c*t,l.y+l.s*t]};
// 画素のギザギザを直線に戻し、細線化で丸まった角を立てる
function clean(p,closed,eps){
 let keep;
 if(closed&&p.length>8){
  const far=q=>{let k=0;for(let i=1;i<p.length;i++)if(dist(p[i],q)>dist(p[k],q))k=i;return k};
  const s=far(p[0]);p=p.slice(s).concat(p.slice(0,s));p.push(p[0]);const k=far(p[0]);
  keep=simplify(p,eps,0,k).concat(simplify(p,eps,k,p.length-1).slice(1));
 }else{if(closed)p=p.concat([p[0]]);keep=simplify(p,eps,0,p.length-1)}
 let edge=[];for(let i=1;i<keep.length;i++)edge.push(keep[i]-keep[i-1]>=22?fit(p,keep[i-1],keep[i]):null);
 let v=keep.map(i=>p[i]);if(closed)v.pop();
 // 角の丸まりでできたごく短い辺を取り除く
 if(v.length>3)for(let i=closed?0:1;i<edge.length-(closed?0:1);i++){
  const a=edge[(i+edge.length-1)%edge.length],b=edge[(i+1)%edge.length],j=(i+1)%v.length;
  if(edge[i]||!a||!b||a===b||dist(v[i],v[j])>9||Math.abs(a.c*b.s-a.s*b.c)<.3||dist(cross(a,b),v[i])>9)continue;
  v.splice(j||i,1);edge.splice(i,1);i--;if(v.length<4)break;
 }
 return v.map((q,i)=>{
  const a=closed?edge[(i+edge.length-1)%edge.length]:edge[i-1],b=edge[i];
  if(a&&b){if(Math.abs(a.c*b.s-a.s*b.c)>.2){const r=cross(a,b);if(dist(r,q)<9)return r}const u=project(a,q),w=project(b,q);return [(u[0]+w[0])/2,(u[1]+w[1])/2]}
  return a||b?project(a||b,q):q;
 });
}
// 折れ線を {pts:[x,y,…], closed, length} にする。curve=trueなら、ゆるく曲がる所だけ曲線で補間する
function finish(p,closed,curve){
 if(closed&&p.length<3)closed=false;
 if(curve&&p.length>2){
  const n=p.length,at=i=>closed?p[(i+n)%n]:p[Math.min(n-1,Math.max(0,i))],soft=[];
  for(let i=0;i<n;i++){
   if(!closed&&(i===0||i===n-1)){soft.push(false);continue}
   const a=at(i-1),b=p[i],c=at(i+1),l=dist(a,b),m=dist(b,c);
   soft.push(l<90&&m<90&&((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(l*m||1)>.78);
  }
  const out=[];
  for(let i=0;i<n-(closed?0:1);i++){
   const a=p[i],b=at(i+1),l=dist(a,b);out.push(a);
   if(l<6||!(soft[i]||soft[(i+1)%n]))continue;
   const tan=(k,o)=>{if(!soft[(k+n)%n])return o;const u=at(k-1),v=at(k+1),d=dist(u,v)||1;return [(v[0]-u[0])/d*l,(v[1]-u[1])/d*l]};
   const e=[b[0]-a[0],b[1]-a[1]],ta=tan(i,e),tb=tan(i+1,e),k=Math.min(8,Math.ceil(l/5));
   for(let j=1;j<k;j++){const t=j/k,t2=t*t,t3=t2*t,h1=2*t3-3*t2+1,h2=t3-2*t2+t,h3=3*t2-2*t3,h4=t3-t2;out.push([h1*a[0]+h2*ta[0]+h3*b[0]+h4*tb[0],h1*a[1]+h2*ta[1]+h3*b[1]+h4*tb[1]])}
  }
  if(!closed)out.push(p[n-1]);p=out;
 }
 if(closed)p=p.concat([p[0]]);
 return {pts:p.flat(),closed,length:length(p)};
}
function nearest(paths,x,y,limit){
 let best=-1,min=limit;
 paths.forEach((p,k)=>{for(let i=0;i<p.pts.length-2;i+=2){
  const ax=p.pts[i],ay=p.pts[i+1],dx=p.pts[i+2]-ax,dy=p.pts[i+3]-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(x-ax-dx*t,y-ay-dy*t);
  if(d<min){min=d;best=k}
 }});
 return best;
}

// 線で囲まれた面に番号を付ける。map = 面番号(R,G)・縁のぼかし(B)・光を出してよい割合(A)
function faces(paths,gap,off,black){
 const wall=new Uint8Array(N),r=1.3+gap/2,R=Math.ceil(r);
 if(black)for(let i=0;i<N;i++)wall[i]=black[i]>.5?0:1; // 黒い部分がそのまま面になる
 else for(const {pts:p} of paths)for(let i=0;i<p.length-2;i+=2){
  const n=Math.ceil(Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]))||1;
  for(let j=0;j<=n;j++){
   const x=p[i]+(p[i+2]-p[i])*j/n,y=p[i+1]+(p[i+3]-p[i+1])*j/n,cx=Math.floor(x),cy=Math.floor(y);
   for(let v=-R;v<=R;v++)for(let u=-R;u<=R;u++){const X=cx+u,Y=cy+v;if(X>=0&&Y>=0&&X<W&&Y<H&&Math.hypot(X+.5-x,Y+.5-y)<=r)wall[Y*W+X]=1}
  }
 }
 const label=new Uint16Array(N),map=new Uint8Array(N*4),stack=new Int32Array(N),list=[];
 for(let s=0;s<N;s++){
  if(wall[s]||label[s])continue;
  const id=list.length+1;if(id>65000)break;
  let top=0,area=0,edge=0,border=0,sx=0,sy=0,x0=W,x1=0,y0=H,y1=0;stack[top++]=s;label[s]=id;
  while(top){
   const i=stack[--top],x=i%W,y=i/W|0;area++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   if(x===0||y===0||x===W-1||y===H-1){border++}
   let e=0;
   if(x>0){if(wall[i-1])e=1;else if(!label[i-1]){label[i-1]=id;stack[top++]=i-1}}
   if(x<W-1){if(wall[i+1])e=1;else if(!label[i+1]){label[i+1]=id;stack[top++]=i+1}}
   if(y>0){if(wall[i-W])e=1;else if(!label[i-W]){label[i-W]=id;stack[top++]=i-W}}
   if(y<H-1){if(wall[i+W])e=1;else if(!label[i+W]){label[i+W]=id;stack[top++]=i+W}}
   edge+=e;
  }
  // 画面の端に広く接する大きな面は「建物の外」、極端に細い面は二重線のすき間
  const outside=border>0&&area>N*.02,sliver=2*area/(edge||1)<4||area<30;
  list.push({area,cx:sx/area+.5,cy:sy/area+.5,x0,y0,x1:x1+1,y1:y1+1,use:!outside&&!sliver,off:false});
 }
 for(const [x,y] of off){const id=label[Math.floor(y)*W+Math.floor(x)];if(id)list[id-1].off=!list[id-1].off}
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const i=y*W+x,id=label[i];if(!id||!list[id-1].use)continue;
  let n=0;for(const d of AROUND)n+=label[i+d]===id;
  map[i*4]=id&255;map[i*4+1]=id>>8;map[i*4+2]=Math.min(255,90+n*21);
 }
 for(let i=0;i<N;i++)map[i*4+3]=black?255-Math.round(black[i]*255):255;
 return {map,list};
}
