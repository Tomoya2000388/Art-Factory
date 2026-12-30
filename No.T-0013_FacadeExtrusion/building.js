// Black・Line・Nothingの画像から、窓・柱・壁の区画を読み取る
// 透過画像は不透明度、透過のない画像は暗さを「黒い部分」とみなす
export function inkOf(canvas,W,H){
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(canvas,0,0,W,H);
 const d=g.getImageData(0,0,W,H).data,n=W*H,out=new Uint8Array(n);let clear=0;
 for(let i=0;i<n;i++)if(d[i*4+3]<128)clear++;
 if(clear>n*.01)for(let i=0;i<n;i++)out[i]=d[i*4+3];
 else for(let i=0;i<n;i++)out[i]=255-(d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114);
 return out;
}
// 名前がない3枚を、黒い部分の量で見分ける（Nothing＜Line＜Black）
export function inkRatio(canvas){const k=Math.min(1,1200/canvas.width),w=Math.round(canvas.width*k),h=Math.round(canvas.height*k),v=inkOf(canvas,w,h);let s=0;for(const a of v)s+=a;return s/255/v.length}

// つながった画素のまとまり。labelに番号（1〜）を書き、外接矩形と画素数を返す
function islands(on,W,H,label,eight=true){
 const list=[],stack=[];
 for(let i=0;i<W*H;i++){
  if(!on[i]||label[i])continue;
  const id=list.length+1;if(id>65000)break;
  let x0=W,y0=H,x1=0,y1=0,n=0,sx=0,sy=0,edge=false;label[i]=id;stack.push(i);
  while(stack.length){
   const p=stack.pop(),x=p%W,y=(p/W)|0;n++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(!x||!y||x===W-1||y===H-1)edge=true;
   for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!eight&&dx&&dy)continue;const X=x+dx,Y=y+dy,q=Y*W+X;if(X>=0&&Y>=0&&X<W&&Y<H&&on[q]&&!label[q]){label[q]=id;stack.push(q)}}
  }
  list.push({label:id,x0,y0,x1:x1+1,y1:y1+1,n,cx:sx/n+.5,cy:sy/n+.5,edge});
 }
 return list;
}
// 濃さ0.5の境目を、画素より細かい精度でたどる（マーチングスクエア）。進む向きの右側が中
export function contours(v,W,H,box=[0,0,W,H],eps=.8){
 const next=new Map,point=new Map,C=127.5,x0=Math.max(0,box[0]-2),y0=Math.max(0,box[1]-2),x1=Math.min(W-1,box[2]+2),y1=Math.min(H-1,box[3]+2);
 const cut=(i,j)=>{const t=(C-v[i])/(v[j]-v[i]);return [(i%W)+.5+t*((j%W)-(i%W)),(i/W|0)+.5+t*((j/W|0)-(i/W|0))]};
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const i=y*W+x,a=v[i]>C,b=v[i+1]>C,c=v[i+W+1]>C,d=v[i+W]>C;if(a===b&&b===c&&c===d)continue;
  const e=[[i,i+1,i*2],[i+1,i+W+1,(i+1)*2+1],[i+W+1,i+W,(i+W)*2],[i+W,i,i*2+1]],s=[a,b,c,d],out=[],into=[];
  for(let k=0;k<4;k++)if(s[k]!==s[(k+1)%4])(s[k]?out:into).push(k);
  for(const k of out){const q=into.length>1?(k+1)%4:into[0];point.set(e[k][2],cut(e[k][0],e[k][1]));point.set(e[q][2],cut(e[q][0],e[q][1]));next.set(e[k][2],e[q][2])}
 }
 const has=new Set(next.values()),used=new Set,loops=[];
 const walk=k=>{const pts=[];let c=k;while(c!==undefined&&!used.has(c)){used.add(c);pts.push(point.get(c));c=next.get(c)}return {pts:simplify(pts,c===k,eps),closed:c===k}};
 for(const k of next.keys())if(!has.has(k))loops.push(walk(k));
 for(const k of next.keys())if(!used.has(k))loops.push(walk(k));
 return loops.filter(l=>l.pts.length>2);
}
function simplify(p,closed,eps){
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const run=q=>{
  const keep=new Uint8Array(q.length);keep[0]=keep[q.length-1]=1;const st=[[0,q.length-1]];
  while(st.length){const [a,z]=st.pop();if(z-a<2)continue;const dx=q[z][0]-q[a][0],dy=q[z][1]-q[a][1],l=Math.hypot(dx,dy);let m=eps,k=-1;for(let i=a+1;i<z;i++){const d=l?Math.abs((q[i][0]-q[a][0])*dy-(q[i][1]-q[a][1])*dx)/l:dist(q[i],q[a]);if(d>m){m=d;k=i}}if(k>0){keep[k]=1;st.push([a,k],[k,z])}}
  return q.filter((_,i)=>keep[i]);
 };
 if(!closed||p.length<6)return run(p);
 let s=0,f=0;for(let i=0;i<p.length;i++)if(dist(p[i],p[0])>dist(p[s],p[0]))s=i;p=p.slice(s).concat(p.slice(0,s));for(let i=0;i<p.length;i++)if(dist(p[i],p[0])>dist(p[f],p[0]))f=i;
 return run(p.slice(0,f+1)).slice(0,-1).concat(run(p.slice(f).concat([p[0]])).slice(0,-1));
}

// 1方向に投影して、重なるものをまとめる
function groups(items,lo,hi,slack=0){
 const out=[];for(const it of items.slice().sort((a,b)=>a[lo]-b[lo])){const g=out.at(-1);if(g&&it[lo]<g.b-slack){g.b=Math.max(g.b,it[hi]);g.items.push(it)}else out.push({a:it[lo],b:it[hi],items:[it]})}
 return out;
}
const cuts=(gs,from,to)=>[from,...gs.slice(1).map((g,i)=>Math.round((gs[i].b+g.a)/2)),to];
export const WALLS={pier:'柱と壁',bay:'窓ごと',row:'階ごと',col:'縦の列',tile:'タイル',whole:'分けない'};

// 壁をどう分けるか。それぞれ、窓と建物の外を除いた長方形の一覧
function wallCells(kind,wall,windows,tile){
 const {x0,y0,x1,y1}=wall,w=x1-x0,h=y1-y0,rect=(a,b,c,d,k)=>({x0:a,y0:b,x1:c,y1:d,kind:k});
 const even=(a,b,n)=>Array.from({length:n+1},(_,i)=>Math.round(a+(b-a)*i/n)),grid=(X,Y,k)=>Y.slice(1).flatMap((_,j)=>X.slice(1).map((_,i)=>rect(X[i],Y[j],X[i+1],Y[j+1],k)));
 if(kind==='whole')return [rect(x0,y0,x1,y1,'壁')];
 if(kind==='tile')return grid(even(x0,x1,Math.max(1,Math.round(w/tile))),even(y0,y1,Math.max(1,Math.round(h/tile))),'タイル');
 const rows=groups(windows,'y0','y1',h*.01),cols=groups(windows,'x0','x1',w*.003);
 if(!windows.length){const X=even(x0,x1,Math.max(2,Math.round(w/h*3))),Y=even(y0,y1,3);return kind==='row'?grid([x0,x1],Y,'階'):kind==='col'?grid(X,[y0,y1],'列'):grid(X,Y,'壁')}
 // 階ごとに窓の並びが違う建物は、全体ではなく階ごとに縦に分ける
 const most=Math.max(...rows.map(r=>groups(r.items,'x0','x1').length)),aligned=cols.length>=most*.6,rc=cuts(rows,y0,y1),cc=cuts(cols,x0,x1);
 if(kind==='row')return grid([x0,x1],rows.length>1?rc:even(y0,y1,3),'階');
 if(kind==='col')return grid(cols.length>1?cc:even(x0,x1,Math.max(3,Math.round(w/h*3))),[y0,y1],'列');
 if(kind==='bay')return rows.flatMap((r,j)=>{const gs=groups(r.items,'x0','x1'),c=aligned&&gs.length===cols.length?cc:cuts(gs,x0,x1);return gs.map((_,i)=>rect(c[i],rc[j],c[i+1],rc[j+1],'区画'))});
 // 柱：窓の列と列の間を、上から下まで通す。残りは窓の上下の壁
 const out=[],pier=(gs,a,b)=>{let x=x0;for(const g of gs){if(g.a-x>2)out.push(rect(x,a,g.a,b,'柱'));x=g.b}if(x1-x>2)out.push(rect(x,a,x1,b,'柱'))};
 if(aligned){
  pier(cols,y0,y1);
  for(const g of cols){let y=y0;for(const r of groups(g.items,'y0','y1')){if(r.a-y>2)out.push(rect(g.a,y,g.b,r.a,'壁'));out.push(rect(g.a,r.a,g.b,r.b,'窓まわり'));y=r.b}if(y1-y>2)out.push(rect(g.a,y,g.b,y1,'壁'))}
 }else rows.forEach((r,j)=>{
  const gs=groups(r.items,'x0','x1');pier(gs,rc[j],rc[j+1]);
  for(const g of gs){const a=Math.min(...g.items.map(q=>q.y0)),b=Math.max(...g.items.map(q=>q.y1));if(a-rc[j]>2)out.push(rect(g.a,rc[j],g.b,a,'壁'));out.push(rect(g.a,a,g.b,b,'窓まわり'));if(rc[j+1]-b>2)out.push(rect(g.a,b,g.b,rc[j+1],'壁'))}
 });
 return out;
}

// source: black=黒い部分、enclosed=線で囲まれた所
export function analyze({black,line,nothing},W,H,{source='auto',edits=[]}={}){
 const N=W*H;let b=black?inkOf(black,W,H):null;const l=line&&inkOf(line,W,H);let out=nothing&&inkOf(nothing,W,H);
 if(!out){ // Nothingがないときは、画面の端につながる黒を「外側」とみなす
  const src=b||l;out=new Uint8Array(N);
  if(src){const st=[],push=i=>{if(src[i]>127&&!out[i]){out[i]=255;st.push(i)}};for(let x=0;x<W;x++){push(x);push(N-1-x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}while(st.length){const i=st.pop(),x=i%W;if(x)push(i-1);if(x<W-1)push(i+1);if(i>=W)push(i-W);if(i<N-W)push(i+W)}}
 }
 let x0=W,y0=H,x1=0,y1=0;for(let i=0;i<N;i++)if(out[i]<128){const x=i%W,y=(i/W)|0;if(x<x0)x0=x;if(x>=x1)x1=x+1;if(y<y0)y0=y;y1=y+1}
 if(x1-x0<W*.05||y1-y0<H*.05){x0=y0=0;x1=W;y1=H;out.fill(0)}
 const wall={x0,y0,x1,y1},w=x1-x0,h=y1-y0,area=w*h,label=new Uint16Array(N),on=new Uint8Array(N);
 if(source==='enclosed'||(source==='auto'&&!b&&l)){ // 線で囲まれた面。いちばん大きい面は壁とみなす
  const ink=l||b;for(let i=0;i<N;i++)on[i]=ink&&ink[i]<=100&&out[i]<128?1:0;
  const tmp=new Uint16Array(N),list=islands(on,W,H,tmp,false).filter(r=>r.n>area*.0002&&r.n<area*.2);const keep=new Set(list.map(r=>r.label));
  b=new Uint8Array(N);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(keep.has(tmp[i])||keep.has(tmp[i-1])||keep.has(tmp[i+1])||keep.has(tmp[i-W])||keep.has(tmp[i+W]))b[i]=255}
 }
 if(!b)b=new Uint8Array(N);
 for(const e of edits){ // 手で足した領域と、消した領域
  if(e.add){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.beginPath();e.add.forEach(p=>g.lineTo(p[0]*W,p[1]*H));g.closePath();g.fill();const d=g.getImageData(0,0,W,H).data;for(let i=0;i<N;i++)if(d[i*4+3]>b[i])b[i]=d[i*4+3]}
  else{const s=Math.min(N-1,Math.floor(e.erase[1]*H)*W+Math.floor(e.erase[0]*W)),st=[s];if(b[s]>127&&out[s]<128){b[s]=0;while(st.length){const i=st.pop(),x=i%W;for(const q of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(q>=0&&q<N&&b[q]>0){const go=b[q]>127;b[q]=0;if(go)st.push(q)}}}}
 }
 for(let i=0;i<N;i++)on[i]=b[i]>127&&out[i]<128?1:0;
 const windows=islands(on,W,H,label).filter(r=>r.x1-r.x0>h*.012&&r.y1-r.y0>h*.012&&r.n>area*.00012&&r.n<area*.7);
 // 小さすぎる点は窓に数えない
 const map=new Uint16Array(65536);windows.forEach((r,i)=>{map[r.label]=i+1;r.id=i;r.kind=r.y1-r.y0>(r.x1-r.x0)*1.15?'縦長の窓':'窓'});for(let i=0;i<N;i++){const k=map[label[i]];if(label[i]&&!k)b[i]=0;label[i]=k}
 for(const r of windows){
  const v=new Uint8Array((r.x1-r.x0+6)*(r.y1-r.y0+6)),vw=r.x1-r.x0+6,vh=r.y1-r.y0+6;
  for(let y=0;y<vh;y++)for(let x=0;x<vw;x++){const X=x+r.x0-3,Y=y+r.y0-3;if(X>=0&&Y>=0&&X<W&&Y<H){const i=Y*W+X;if(label[i]===r.id+1||(!label[i]&&out[i]<128))v[y*vw+x]=b[i]}}
  r.loops=contours(v,vw,vh).filter(l=>l.closed).map(l=>l.pts.map(p=>[p[0]+r.x0-3,p[1]+r.y0-3]));
 }
 const inv=new Uint8Array(N);for(let i=0;i<N;i++)inv[i]=255-out[i];
 // 画像の端まで壁がある場合も輪郭が閉じるよう、1画素外側を「外」とみなす
 const PW=W+2,PH=H+2,pad=new Uint8Array(PW*PH);for(let y=0;y<H;y++)pad.set(inv.subarray(y*W,y*W+W),(y+1)*PW+1);
 const outline=contours(pad,PW,PH).filter(l=>l.closed).map(l=>l.pts.map(p=>[p[0]-1,p[1]-1]));
 const cells=(kind,tile=h/6)=>{
  const list=wallCells(kind,wall,windows,tile);
  return list.filter(c=>{let n=0,m=0;const sx=Math.max(1,(c.x1-c.x0)/24),sy=Math.max(1,(c.y1-c.y0)/24);for(let y=c.y0+.5;y<c.y1;y+=sy)for(let x=c.x0+.5;x<c.x1;x+=sx){const i=Math.min(H-1,y|0)*W+Math.min(W-1,x|0);m++;if(out[i]<128&&b[i]<128)n++}c.fill=n/m;c.cx=(c.x0+c.x1)/2;c.cy=(c.y0+c.y1)/2;return n>m*.004});
 };
 return {W,H,wall,w,h,windows,label,outline,cells,masks:{outside:out,black:b,line:l||new Uint8Array(N)}};
}
// 窓などの境目までの距離（画素）。光のふちに使う
export function edgeDistance(b,max=63){
 const {W,H,masks:{black,outside}}=b,N=W*H,d=new Float32Array(N).fill(max);
 for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){const i=y*W+x,a=black[i]>127,o=outside[i]>127;if(o)continue;if(a!==black[i+1]>127){d[i]=Math.min(d[i],.5);d[i+1]=.5}if(a!==black[i+W]>127){d[i]=Math.min(d[i],.5);d[i+W]=.5}}
 const s=1.41421;
 for(let y=1;y<H;y++)for(let x=1;x<W-1;x++){const i=y*W+x;d[i]=Math.min(d[i],d[i-1]+1,d[i-W]+1,d[i-W-1]+s,d[i-W+1]+s)}
 for(let y=H-2;y>=0;y--)for(let x=W-2;x>0;x--){const i=y*W+x;d[i]=Math.min(d[i],d[i+1]+1,d[i+W]+1,d[i+W+1]+s,d[i+W-1]+s)}
 return d;
}

// ---- 順番 ----
export const ORDERS={ltr:'左→右',rtl:'右→左',ttb:'上→下',btt:'下→上',center:'中心から',edges:'外側から',diag:'ななめ',spiral:'うず巻き',check:'市松',snake:'折り返し',large:'大きい順',random:'ランダム'};
export const rnd=(n,seed=0)=>{let h=Math.imul((n*7919|0)+1,374761393)^Math.imul((seed|0)+17,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296};
// それぞれの領域の順番（0〜1）。originは「中心から」「外側から」「うず巻き」の基準点
export function orderKeys(items,order,wall,seed=0,origin=null){
 const w=wall.x1-wall.x0,h=wall.y1-wall.y0,ox=origin?origin[0]:wall.x0+w/2,oy=origin?origin[1]:wall.y0+h/2;
 const near=(v,step)=>{const s=[...new Set(v.map(x=>Math.round(x/step)))].sort((a,b)=>a-b);return v.map(x=>s.indexOf(Math.round(x/step)))};
 const rows=near(items.map(r=>r.cy),h*.06),cols=near(items.map(r=>r.cx),w*.012);
 const v=items.map((r,i)=>{
  const dx=r.cx-ox,dy=r.cy-oy;
  switch(order){case 'ltr':return r.cx;case 'rtl':return -r.cx;case 'ttb':return r.cy;case 'btt':return -r.cy;case 'center':return Math.hypot(dx,dy);case 'edges':return -Math.hypot(dx,dy);case 'diag':return r.cx-wall.x0+(r.cy-wall.y0);case 'spiral':return Math.floor(Math.hypot(dx,dy)/h*4)+(Math.atan2(dy,dx)+Math.PI)/(2*Math.PI);case 'check':return (rows[i]+cols[i])%2;case 'snake':return rows[i]*w*2+(rows[i]%2?-r.cx:r.cx);case 'large':return -(r.n||(r.x1-r.x0)*(r.y1-r.y0));default:return rnd(i+1,seed)}
 });
 if(order==='random'||order==='snake'||order==='large'){const s=v.map((x,i)=>[x,i]).sort((a,b)=>a[0]-b[0]),o=[];s.forEach(([,i],k)=>o[i]=v.length>1?k/(v.length-1):0);return o}
 const lo=Math.min(...v),hi=Math.max(...v);return v.map(x=>hi-lo>1e-6?(x-lo)/(hi-lo):0);
}
