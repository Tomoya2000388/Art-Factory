// Black・Line・Nothingの3枚から、壁・窓・区画・窓枠を読み取る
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

// つながった画素のまとまり。外接矩形と画素数を返す
function islands(on,W,H){
 const seen=new Uint8Array(W*H),list=[],stack=[];
 for(let i=0;i<W*H;i++){
  if(!on[i]||seen[i])continue;
  let x0=W,y0=H,x1=0,y1=0,n=0,edge=false;seen[i]=1;stack.push(i);
  while(stack.length){
   const p=stack.pop(),x=p%W,y=(p/W)|0;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(!x||!y||x===W-1||y===H-1)edge=true;
   for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const X=x+dx,Y=y+dy,q=Y*W+X;if(X>=0&&Y>=0&&X<W&&Y<H&&on[q]&&!seen[q]){seen[q]=1;stack.push(q)}}
  }
  list.push({x0,y0,x1:x1+1,y1:y1+1,n,edge});
 }
 return list;
}
const hit=(a,b)=>a.x0<b.x1&&b.x0<a.x1&&a.y0<b.y1&&b.y0<a.y1;
// 1方向に投影して、重なるものをまとめる
function groups(items,lo,hi){
 const out=[];for(const it of items.slice().sort((a,b)=>a[lo]-b[lo])){const g=out.at(-1);if(g&&it[lo]<g.b){g.b=Math.max(g.b,it[hi]);g.items.push(it)}else out.push({a:it[lo],b:it[hi],items:[it]})}
 return out;
}
const cuts=(gs,from,to)=>[from,...gs.slice(1).map((g,i)=>Math.round((gs[i].b+g.a)/2)),to];

export function analyze({black,line,nothing},W,H){
 const N=W*H,b=black&&inkOf(black,W,H),l=line&&inkOf(line,W,H);let out=nothing&&inkOf(nothing,W,H);
 if(!out){ // Nothingがないときは、画面の端につながる黒を「外側」とみなす
  const src=b||l;out=new Uint8Array(N);
  if(src){const st=[];const push=i=>{if(src[i]>127&&!out[i]){out[i]=255;st.push(i)}};for(let x=0;x<W;x++){push(x);push(N-1-x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}while(st.length){const i=st.pop(),x=i%W;if(x)push(i-1);if(x<W-1)push(i+1);if(i>=W)push(i-W);if(i<N-W)push(i+W)}}
 }
 let x0=W,y0=H,x1=0,y1=0;for(let i=0;i<N;i++)if(out[i]<128){const x=i%W,y=(i/W)|0;if(x<x0)x0=x;if(x>=x1)x1=x+1;if(y<y0)y0=y;y1=y+1}
 if(x1-x0<W*.05||y1-y0<H*.05){x0=y0=0;x1=W;y1=H;out.fill(0)}
 const wall={x0,y0,x1,y1},w=x1-x0,h=y1-y0,area=w*h;
 let windows=[];
 if(b){
  const on=new Uint8Array(N);for(let i=0;i<N;i++)on[i]=b[i]>127&&out[i]<128?1:0;
  windows=islands(on,W,H).filter(r=>r.x1-r.x0>h*.02&&r.y1-r.y0>h*.02&&r.n>area*.0002&&r.n<area*.6&&r.n>(r.x1-r.x0)*(r.y1-r.y0)*.25);
 }
 const units=windows.map(r=>({...r})),panes=windows.map(()=>[]);
 if(l){
  const on=new Uint8Array(N);for(let i=0;i<N;i++)on[i]=l[i]>60&&out[i]<40?1:0;
  // 窓に重なる線のまとまり（庇を含む）を、窓ユニットの大きさにする
  for(const s of islands(on,W,H)){if((s.x1-s.x0)*(s.y1-s.y0)>area*.5)continue;const own=windows.map((r,i)=>hit(r,s)?i:-1).filter(i=>i>=0);if(own.length===1){const u=units[own[0]];u.x0=Math.min(u.x0,s.x0);u.y0=Math.min(u.y0,s.y0);u.x1=Math.max(u.x1,s.x1);u.y1=Math.max(u.y1,s.y1)}}
  windows.forEach((r,k)=>{
   const rw=r.x1-r.x0,rh=r.y1-r.y0,found=[];
   for(let x=r.x0+6;x<r.x1-6;x++){let n=0,m=0;for(let y=r.y0+4;y<r.y1-4;y+=2){m++;const i=y*W+x;if(on[i]||on[i-1]||on[i+1]||on[i-2]||on[i+2])n++}if(n>m*.6)found.push(x)}
   const near=Math.max(12,rh*.12);let run=[];const flush=()=>{if(run.length){const c=Math.round((run[0]+run.at(-1))/2);if(c-r.x0>near&&r.x1-c>near)panes[k].push(c)}run=[]};
   for(const x of found){if(run.length&&x-run.at(-1)>near)flush();run.push(x)}flush();
   if(rw<near*2)panes[k]=[];
  });
 }
 // 窓を1つずつ含む区画（ベイ）に分ける。窓がなければ均等に分ける
 let rowCuts,colCuts,bays=[];
 const even=(a,b,n)=>Array.from({length:n+1},(_,i)=>Math.round(a+(b-a)*i/n));
 if(windows.length>1){
  const items=windows.map((r,i)=>({...r,i})),rg=groups(items,'y0','y1'),cg=groups(items,'x0','x1');
  rowCuts=cuts(rg,y0,y1);colCuts=cuts(cg,x0,x1);
  rg.forEach((g,row)=>{const gs=groups(g.items,'x0','x1'),c=gs.length===cg.length?colCuts:cuts(gs,x0,x1);gs.forEach((q,col)=>bays.push({x0:c[col],x1:c[col+1],y0:rowCuts[row],y1:rowCuts[row+1],win:q.items.map(v=>v.i)}))});
 }
 if(bays.length<2){
  rowCuts=even(y0,y1,Math.max(1,Math.round(h/Math.min(w,h)*3)));colCuts=even(x0,x1,Math.max(2,Math.round(w/h*3)));bays=[];
  for(let r=0;r<rowCuts.length-1;r++)for(let c=0;c<colCuts.length-1;c++)bays.push({x0:colCuts[c],x1:colCuts[c+1],y0:rowCuts[r],y1:rowCuts[r+1],win:[]});
  // 窓が1つだけなら、その窓を含む区画だけを広げずに使う
 }
 if(colCuts.length<4)colCuts=even(x0,x1,Math.max(3,Math.round(w/h*3)));
 if(rowCuts.length<3)rowCuts=even(y0,y1,3);
 return {W,H,wall,windows,units,panes,bays,rowCuts,colCuts,masks:{outside:out,black:b,line:l}};
}
