// 建物データの本体。Black・Line・Nothingから領域を読み取り、手で直した内容をまとめて「建物」にする
// モデル（保存する形）＝領域の多角形と種類・奥行き・対・階など。建物（使う形）＝モデルを画素に塗って、面積・となり・見えている形まで求めたもの
// 画像だけでは本当の奥行きや部材の意味は分からない。種類と奥行きは、あくまで仮の値として手で直せるようにしている
export const FORMAT='artfactory-building',VERSION=1;
export const TYPES={window:'窓',door:'入口',column:'柱',wall:'壁',beam:'梁・庇',roof:'屋根',ornament:'装飾'};
export const PROFILES={flat:'平ら',round:'丸み',bevel:'角を落とす',pyramid:'角すい'};
const PAINT=['wall','roof','beam','column','ornament','window','door'],LETTER={window:'w',door:'d',column:'c',wall:'a',beam:'b',roof:'r',ornament:'o'};
export const DEPTH={window:-.07,door:-.09,column:.05,wall:0,beam:.065,roof:.03,ornament:.04};
export const isOpening=t=>t==='window'||t==='door';
export const newId=(model,type)=>{let n=1;const k=LETTER[type]||'x',ids=new Set(model.regions.map(r=>r.id));while(ids.has(k+n))n++;return k+n};
const box=l=>{let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;for(const q of l)for(const [x,y] of q){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return {x0,y0,x1,y1}};
export const rectLoop=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const canvasOf=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d',{willReadFrequently:true})]};
const trace=(g,loops,dx=0,dy=0)=>{g.beginPath();for(const l of loops){l.forEach(([x,y],i)=>i?g.lineTo(x-dx,y-dy):g.moveTo(x-dx,y-dy));g.closePath()}};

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
export function islands(on,W,H,label,eight=true){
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

// ---------- 画像から読み取る ----------
function outsideOf({black,line,nothing},W,H,outline){
 const N=W*H;if(nothing)return inkOf(nothing,W,H);
 if(outline?.length){const [,g]=canvasOf(W,H),out=new Uint8Array(N);trace(g,outline);g.fill('evenodd');const d=g.getImageData(0,0,W,H).data;for(let i=0;i<N;i++)out[i]=255-d[i*4+3];return out}
 const out=new Uint8Array(N),pic=black||line,src=pic&&inkOf(pic,W,H);if(!src)return out; // Nothingがないときは、画面の端につながる黒を「外側」とみなす
 const st=[],push=i=>{if(src[i]>127&&!out[i]){out[i]=255;st.push(i)}};for(let x=0;x<W;x++){push(x);push(N-1-x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}
 while(st.length){const i=st.pop(),x=i%W;if(x)push(i-1);if(x<W-1)push(i+1);if(i>=W)push(i-W);if(i<N-W)push(i+W)}return out;
}
function wallOf(out,W,H){
 let x0=W,y0=H,x1=0,y1=0;for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++)if(out[i]<128){if(x<x0)x0=x;if(x>=x1)x1=x+1;if(y<y0)y0=y;y1=y+1}
 if(x1-x0<W*.05||y1-y0<H*.05){out.fill(0);return {x0:0,y0:0,x1:W,y1:H}}return {x0,y0,x1,y1};
}
// 窓の中心の高さを束ねて、階の境目（画素、上から順）を決める
function floorCuts(windows,wall,h){
 const s=windows.filter(r=>r.x1-r.x0<(wall.x1-wall.x0)*.7).map(r=>({c:(r.y0+r.y1)/2,a:r.y0,b:r.y1})).sort((p,q)=>p.c-q.c);if(!s.length)return [];
 const hs=s.map(r=>r.b-r.a).sort((p,q)=>p-q),mid=hs[hs.length>>1],out=[];
 for(const r of s){const g=out.at(-1);if(g&&r.c-g.c/g.n<Math.max(mid*.75,h*.05)){g.c+=r.c;g.n++;g.a+=r.a;g.b+=r.b}else out.push({c:r.c,a:r.a,b:r.b,n:1})}
 const main=out.filter(g=>g.n>=Math.max(1,s.length*.04)||out.length<4);
 return main.slice(1).map((g,i)=>{const p=main[i],a=p.b/p.n,b=g.a/g.n;return Math.round(b>a?(a+b)/2:(p.c/p.n+g.c/g.n)/2)});
}
// Lineの長い直線の組を、梁（横）や付け柱（縦）の候補にする
function bands(line,out,black,W,H,wall,across){
 const h=wall.y1-wall.y0,[a0,a1,b0,b1]=across?[wall.y0,wall.y1,wall.x0,wall.x1]:[wall.x0,wall.x1,wall.y0,wall.y1],runs=[],gap=Math.max(6,Math.round(h*.02)),long=across?(b1-b0)*.22:(b1-b0)*.4;
 for(let a=a0+2;a<a1-2;a++){let s=-1,miss=0;const end=b=>{if(s>=0&&b-miss-s>long)runs.push({a,s,e:b-miss});s=-1;miss=0};for(let b=b0;b<b1;b++){const i=across?a*W+b:b*W+a,ink=out[i]<40&&line[i]>90;if(ink){if(s<0)s=b;miss=0}else if(s>=0&&++miss>gap){end(b);}}end(b1)}
 const ls=[];for(const r of runs){const g=ls.find(q=>r.a-q.z<=3&&Math.min(q.e,r.e)-Math.max(q.s,r.s)>Math.min(q.e-q.s,r.e-r.s)*.6);if(g){g.z=r.a;g.s=Math.min(g.s,r.s);g.e=Math.max(g.e,r.e)}else ls.push({a:r.a,z:r.a,s:r.s,e:r.e})}
 const res=[],used=new Set;ls.forEach((p,i)=>{if(used.has(i))return;const j=ls.findIndex((q,k)=>k>i&&!used.has(k)&&q.a-p.z>=h*.006&&q.z-p.a<h*(across?.06:.09)&&Math.min(q.e,p.e)-Math.max(q.s,p.s)>.75*Math.max(q.e-q.s,p.e-p.s));if(j<0)return;const q=ls[j];
  let hit=0,n=0;const m=(p.a+q.z)>>1;for(let b=p.s;b<p.e;b+=4){n++;if(black[across?m*W+b:b*W+m]>127)hit++}if(hit>n*.08)return;used.add(i).add(j);const s=Math.min(p.s,q.s),e=Math.max(p.e,q.e)+1;res.push(across?{x0:s,x1:e,y0:p.a,y1:q.z+1}:{x0:p.a,x1:q.z+1,y0:s,y1:e})});
 return res;
}
// hints: 部材の位置が分かっている見本だけが渡す [{type,loops}]
export function detect(pics,W,H,{source='auto',name='',hints=null}={}){
 const N=W*H,out=outsideOf(pics,W,H),wall=wallOf(out,W,H),{x0,y0,x1,y1}=wall,w=x1-x0,h=y1-y0,area=w*h,on=new Uint8Array(N),l=pics.line&&inkOf(pics.line,W,H);let b=pics.black?inkOf(pics.black,W,H):null;
 if(source==='enclosed'||(source==='auto'&&!b&&l)){ // 線で囲まれた面。いちばん大きい面は壁とみなす
  const ink=l||b;for(let i=0;i<N;i++)on[i]=ink&&ink[i]<=100&&out[i]<128?1:0;
  const tmp=new Uint16Array(N),keep=new Set(islands(on,W,H,tmp,false).filter(r=>r.n>area*.0002&&r.n<area*.2).map(r=>r.label));
  b=new Uint8Array(N);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(keep.has(tmp[i])||keep.has(tmp[i-1])||keep.has(tmp[i+1])||keep.has(tmp[i-W])||keep.has(tmp[i+W]))b[i]=255}
 }
 if(!b)b=new Uint8Array(N);for(let i=0;i<N;i++)on[i]=b[i]>127&&out[i]<128?1:0;
 const label=new Uint16Array(N),windows=islands(on,W,H,label).filter(r=>r.x1-r.x0>h*.012&&r.y1-r.y0>h*.012&&r.n>area*.00012&&r.n<area*.7),model={format:FORMAT,version:VERSION,name,width:W,height:H,regions:[],floors:[],axis:null,links:{add:[],cut:[]},pairTolerance:.05};
 const add=(type,loops,more={})=>{const r={id:newId(model,type),type,on:true,depth:DEPTH[type],profile:type==='column'?'round':'bevel',loops,data:{},...more};model.regions.push(r);return r};
 for(const r of windows){
  const vw=r.x1-r.x0+6,vh=r.y1-r.y0+6,v=new Uint8Array(vw*vh);for(let y=0;y<vh;y++)for(let x=0;x<vw;x++){const X=x+r.x0-3,Y=y+r.y0-3;if(X>=0&&Y>=0&&X<W&&Y<H){const i=Y*W+X;if(label[i]===r.label||(!label[i]&&out[i]<128))v[y*vw+x]=b[i]}}
  r.loops=contours(v,vw,vh,undefined,.6).filter(q=>q.closed).map(q=>q.pts.map(p=>[p[0]+r.x0-3,p[1]+r.y0-3]));if(!r.loops.length)r.loops=[rectLoop(r.x0,r.y0,r.x1,r.y1)];
  const rw=r.x1-r.x0,rh=r.y1-r.y0;r.type=rh/rw>7&&rh>h*.45?'column':rw/rh>12&&rw>w*.4?'beam':r.y1>y1-h*.035&&rh>rw*.9&&rh>h*.1?'door':'window';
 }
 const open=windows.filter(r=>isOpening(r.type));model.floors=floorCuts(open,wall,h);
 const Y=[y0,...model.floors,y1];for(let i=Y.length-2;i>=0;i--)add('wall',[rectLoop(x0,Y[i],x1,Y[i+1])]);
 // 屋根：建物の幅が、下のほうの幅まで広がりきるまでの部分
 {const wide=y=>{let n=0;for(let x=x0;x<x1;x+=2)if(out[y*W+x]<128)n++;return n*2},ws=[];for(let y=Math.round(y0+h*.4);y<y1-h*.1;y+=4)ws.push(wide(y));ws.sort((p,q)=>p-q);const full=(ws[ws.length>>1]||w)*.93;let y=y0;while(y<y1&&wide(y)<full)y+=2;const top=Math.min(...open.map(r=>r.y0),y1);if(y-y0>h*.04&&y<y0+h*.6&&!hints)add('roof',[rectLoop(x0,y0,x1,Math.max(y0+h*.03,Math.min(y,Math.max(top-h*.01,y0+h*.03))))])}
 if(hints)for(const q of hints)add(q.type,q.loops,q.more);
 else{
  const cut=l?bands(l,out,b,W,H,wall,false):[],flat=l?bands(l,out,b,W,H,wall,true):[];
  for(const r of flat)add('beam',[rectLoop(r.x0,r.y0,r.x1,r.y1)]);for(const r of cut)add('column',[rectLoop(r.x0,r.y0,r.x1,r.y1)]);
  if(!cut.length&&open.length>2){ // 付け柱が読めない建物は、窓の列と列の間を柱とみなす
   const cols=groups(open,'x0','x1',w*.003);if(cols.length>2)for(let i=1;i<cols.length;i++){const a=cols[i-1].b,z=cols[i].a,g=(z-a)*.18;if(z-a>w*.004&&z-a<h*.3)add('column',[rectLoop(Math.round(a+g),y0,Math.round(z-g),y1)])}
  }
 }
 for(const r of windows)add(r.type,r.loops);
 return model;
}

// ---------- モデルを建物にする ----------
const groupBy=(items,lo,hi)=>groups(items,lo,hi);
export function compile(model,pics){
 const {width:W,height:H}=model,N=W*H,out=outsideOf(pics,W,H,model.outline),wall=wallOf(out,W,H),{x0,y0,x1,y1}=wall,w=x1-x0,h=y1-y0,line=pics.line?inkOf(pics.line,W,H):new Uint8Array(N),black=new Uint8Array(N),label=new Uint16Array(N);
 const live=model.regions.filter(r=>r.on!==false&&r.loops.length).sort((a,b)=>PAINT.indexOf(a.type)-PAINT.indexOf(b.type)),regions=live.map((r,index)=>({...r,index,src:r}));
 const paint=(r,v)=>{const q=box(r.loops),X=Math.max(0,Math.floor(q.x0)-1),Y=Math.max(0,Math.floor(q.y0)-1),X1=Math.min(W,Math.ceil(q.x1)+1),Y1=Math.min(H,Math.ceil(q.y1)+1),bw=X1-X,bh=Y1-Y;if(bw<1||bh<1)return;
  const [,g]=canvasOf(bw,bh);trace(g,r.loops,X,Y);g.fill('evenodd');const d=g.getImageData(0,0,bw,bh).data,open=isOpening(r.type);
  for(let y=0,k=3;y<bh;y++)for(let x=0,i=(Y+y)*W+X;x<bw;x++,i++,k+=4){const a=d[k];if(!a||out[i]>127)continue;if(a>127)label[i]=v;if(open&&a>black[i])black[i]=a}};
 regions.forEach((r,i)=>paint(r,i+1));
 // どの領域にも入っていない所は、残りの壁としてまとめる
 let rest=0;for(let i=0;i<N;i++)if(!label[i]&&out[i]<128)rest++;
 if(rest>w*h*.001||(!regions.length&&rest)){const v=regions.length+1;for(let i=0;i<N;i++)if(!label[i]&&out[i]<128)label[i]=v;regions.push({id:'base',type:'wall',name:'残りの壁',on:true,depth:0,profile:'flat',loops:[rectLoop(x0,y0,x1,y1)],data:{},index:v-1,src:null})}
 else if(rest)for(let i=1;i<N;i++)if(!label[i]&&out[i]<128)label[i]=label[i-1]||(i>=W?label[i-W]:0)||0;
 // 見えている範囲・面積・となり
 const K=regions.length+1,st=Array.from({length:K},()=>({x0:W,y0:H,x1:0,y1:0,n:0,sx:0,sy:0})),touch=new Map,meet=(a,b)=>{if(a&&b&&a!==b){const k=a<b?a*65536+b:b*65536+a;touch.set(k,(touch.get(k)||0)+1)}};
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const v=label[i];if(!v)continue;const s=st[v];s.n++;s.sx+=x;s.sy+=y;if(x<s.x0)s.x0=x;if(x>=s.x1)s.x1=x+1;if(y<s.y0)s.y0=y;s.y1=y+1;if(x<W-1&&label[i+1]!==v)meet(v,label[i+1]);if(y<H-1&&label[i+W]!==v)meet(v,label[i+W])}
 const Y=[y0,...(model.floors||[]).filter(v=>v>y0&&v<y1).sort((a,b)=>a-b),y1],floors=Y.slice(1).map((v,i)=>({y0:Y[i],y1:v})).reverse();
 regions.forEach((r,i)=>{const s=st[i+1],q=s.n?s:{...box(r.loops),n:0};Object.assign(r,{x0:q.x0,y0:q.y0,x1:q.x1,y1:q.y1,n:s.n,visible:s.n>0,cx:(q.x0+q.x1)/2,cy:(q.y0+q.y1)/2,mx:s.n?s.sx/s.n+.5:0,my:s.n?s.sy/s.n+.5:0});
  r.floor=r.src?.floor||Math.max(1,floors.findIndex(f=>r.cy>=f.y0&&r.cy<f.y1)+1)});
 const byId=new Map(regions.map(r=>[r.id,r])),links=[];
 for(const r of regions){r.neighbors=[];let shape;Object.defineProperty(r,'shape',{get(){return shape||(shape=visibleShape(r,label,W,H))}})}
 const cut=new Set((model.links?.cut||[]).map(l=>[...l].sort().join())),link=(a,b,k)=>{if(a===b||!a||!b||cut.has([a.id,b.id].sort().join())||a.neighbors.includes(b.id))return;a.neighbors.push(b.id);b.neighbors.push(a.id);links.push([a.id,b.id,k])};
 for(const [k,n] of touch)if(n>=Math.max(4,h*.006))link(regions[Math.floor(k/65536)-1],regions[k%65536-1],'touch');
 // 同じ種類どうしの、右どなりと下どなり
 for(const kind of [r=>isOpening(r.type),r=>r.type==='column'||r.type==='ornament']){const l=regions.filter(r=>kind(r)&&r.visible);for(const a of l)for(const [p,q,u,v] of [['x0','x1','y0','y1'],['y0','y1','x0','x1']]){let best=null;for(const b of l){if(b===a||b[p]<a[q]-2)continue;const over=Math.min(a[v],b[v])-Math.max(a[u],b[u]);if(over>.4*Math.min(a[v]-a[u],b[v]-b[u])&&(!best||b[p]<best[p]))best=b}if(best)link(a,best,'next')}}
 for(const [a,b] of model.links?.add||[])link(byId.get(a),byId.get(b),'next');
 // 対称軸と左右の対
 const auto=findAxis(regions,wall),axis={x:model.axis?model.axis.x:auto.x,auto:!model.axis,score:auto.score},tol=(model.pairTolerance??.05)*h,cand=[];
 for(const r of regions)r.pair=null;
 const free=regions.filter(r=>r.visible&&r.src&&r.src.pair===undefined);
 for(const r of regions){const p=r.src?.pair;if(p&&byId.has(p)){r.pair=p;byId.get(p).pair=r.id}}
 for(let i=0;i<free.length;i++)for(let j=i;j<free.length;j++){const a=free[i],b=free[j];if(a.pair||b.pair||a.type!==b.type)continue;const m=Math.hypot(2*axis.x-a.cx-b.cx,a.cy-b.cy),s=Math.abs(a.x1-a.x0-b.x1+b.x0)+Math.abs(a.y1-a.y0-b.y1+b.y0);if(i===j&&!(a.x0<axis.x&&a.x1>axis.x))continue;const c=m+s*.7;if(c<tol)cand.push([c,a,b])}
 for(const [,a,b] of cand.sort((p,q)=>p[0]-q[0]))if(!a.pair&&!b.pair){a.pair=b.id;b.pair=a.id}
 const inv=new Uint8Array((W+2)*(H+2));for(let y=0;y<H;y++)for(let x=0;x<W;x++)inv[(y+1)*(W+2)+x+1]=255-out[y*W+x];
 const outline=contours(inv,W+2,H+2).filter(q=>q.closed).map(q=>q.pts.map(p=>[p[0]-1,p[1]-1])).filter(q=>{const b=box([q]);return (b.x1-b.x0)*(b.y1-b.y0)>w*h*.0003});
 const windows=regions.filter(r=>isOpening(r.type)&&r.visible).map(r=>({x0:r.x0,y0:r.y0,x1:r.x1,y1:r.y1,n:r.n,cx:r.cx,cy:r.cy,id:r.id,loops:r.loops}));
 let far;return {W,H,wall,w,h,model,regions,byId,label,floors,axis,links,outline,windows,masks:{outside:out,black,line},...layout(windows,{black,line,outside:out},wall,W,H),get distance(){return far||(far=edgeField(label,W,H))}};
}
// 塗り重ねた後に見えている形（穴を含む）。窓は元の多角形のまま使う
function visibleShape(r,label,W,H){
 if(!r.visible)return [];if(isOpening(r.type)||r.type==='ornament')return r.loops;
 const vw=r.x1-r.x0+4,vh=r.y1-r.y0+4,v=new Uint8Array(vw*vh),k=r.index+1;for(let y=r.y0;y<r.y1;y++)for(let x=r.x0;x<r.x1;x++)if(label[y*W+x]===k)v[(y-r.y0+2)*vw+x-r.x0+2]=255;
 return contours(v,vw,vh,undefined,1).filter(l=>l.closed).map(l=>l.pts.map(p=>[p[0]+r.x0-2,p[1]+r.y0-2])).filter(l=>{let a=0;l.forEach((p,i)=>{const q=l[(i+1)%l.length];a+=p[0]*q[1]-q[0]*p[1]});return Math.abs(a)>40});
}
function findAxis(regions,wall){
 const w=wall.x1-wall.x0,mid=(wall.x0+wall.x1)/2,l=regions.filter(r=>r.visible&&!['wall','roof'].includes(r.type)&&r.x1-r.x0<w*.6),bin=w*.004,hist=new Map;let all=0;
 for(let i=0;i<l.length;i++){all+=Math.sqrt(l[i].n);for(let j=i;j<l.length;j++){const a=l[i],b=l[j];if(a.type!==b.type||Math.abs(a.cy-b.cy)>w*.006||Math.abs((a.x1-a.x0)-(b.x1-b.x0))>w*.008||Math.abs((a.y1-a.y0)-(b.y1-b.y0))>w*.008)continue;const x=(a.cx+b.cx)/2,k=Math.round(x/bin),s=Math.sqrt(a.n)*(i===j?1:2);for(let d=-1;d<2;d++){const e=hist.get(k+d)||{s:0,x:0,m:0},f=s*(d?.5:1);e.s+=f;e.x+=x*f;e.m+=d?0:s;hist.set(k+d,e)}}}
 let best=null;for(const e of hist.values()){const x=e.x/e.s,v=e.s*(1-Math.abs(x-mid)/w);if(!best||v>best.v)best={v,x,m:e.m}}
 return best&&best.m>all*.3?{x:Math.round(best.x*2)/2,score:Math.min(1,best.m/all)}:{x:mid,score:0};
}
// 領域の境目までの距離（画素）
function edgeField(label,W,H){
 const N=W*H,d=new Float32Array(N).fill(1e6),s=1.41421;
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){const v=label[i];if(x===W-1||y===H-1||!x||!y)d[i]=Math.min(d[i],.5);if(x<W-1&&label[i+1]!==v)d[i]=d[i+1]=.5;if(y<H-1&&label[i+W]!==v)d[i]=d[i+W]=.5}
 for(let y=1;y<H;y++)for(let x=1;x<W-1;x++){const i=y*W+x;d[i]=Math.min(d[i],d[i-1]+1,d[i-W]+1,d[i-W-1]+s,d[i-W+1]+s)}
 for(let y=H-2;y>=0;y--)for(let x=W-2;x>0;x--){const i=y*W+x;d[i]=Math.min(d[i],d[i+1]+1,d[i+W]+1,d[i+W+1]+s,d[i+W-1]+s)}
 return d;
}
// 窓ごとの区画と、窓枠の縦の線（既存の作品と同じ項目）
const hit=(a,b)=>a.x0<b.x1&&b.x0<a.x1&&a.y0<b.y1&&b.y0<a.y1;
function layout(windows,{line,outside:out},{x0,y0,x1,y1},W,H){
 const w=x1-x0,h=y1-y0,N=W*H,units=windows.map(r=>({...r})),panes=windows.map(()=>[]),on=new Uint8Array(N);let ink=0;for(let i=0;i<N;i++)if(line[i]>60&&out[i]<40){on[i]=1;ink++}
 if(ink){
  for(const s of islands(on,W,H,new Uint16Array(N))){if((s.x1-s.x0)*(s.y1-s.y0)>w*h*.5)continue;const own=windows.map((r,i)=>hit(r,s)?i:-1).filter(i=>i>=0);if(own.length===1){const u=units[own[0]];u.x0=Math.min(u.x0,s.x0);u.y0=Math.min(u.y0,s.y0);u.x1=Math.max(u.x1,s.x1);u.y1=Math.max(u.y1,s.y1)}}
  windows.forEach((r,k)=>{const rw=r.x1-r.x0,rh=r.y1-r.y0,found=[],near=Math.max(12,rh*.12);for(let x=r.x0+6;x<r.x1-6;x++){let n=0,m=0;for(let y=r.y0+4;y<r.y1-4;y+=2){m++;const i=y*W+x;if(on[i]||on[i-1]||on[i+1]||on[i-2]||on[i+2])n++}if(n>m*.6)found.push(x)}
   let run=[];const flush=()=>{if(run.length){const c=Math.round((run[0]+run.at(-1))/2);if(c-r.x0>near&&r.x1-c>near)panes[k].push(c)}run=[]};for(const x of found){if(run.length&&x-run.at(-1)>near)flush();run.push(x)}flush();if(rw<near*2)panes[k]=[]});
 }
 let rowCuts,colCuts,bays=[];const even=(a,b,n)=>Array.from({length:n+1},(_,i)=>Math.round(a+(b-a)*i/n));
 if(windows.length>1){const items=windows.map((r,i)=>({...r,i})),rg=groupBy(items,'y0','y1'),cg=groupBy(items,'x0','x1');rowCuts=cuts(rg,y0,y1);colCuts=cuts(cg,x0,x1);
  rg.forEach((g,row)=>{const gs=groupBy(g.items,'x0','x1'),c=gs.length===cg.length?colCuts:cuts(gs,x0,x1);gs.forEach((q,col)=>bays.push({x0:c[col],x1:c[col+1],y0:rowCuts[row],y1:rowCuts[row+1],win:q.items.map(v=>v.i)}))})}
 if(bays.length<2){rowCuts=even(y0,y1,Math.max(1,Math.round(h/Math.min(w,h)*3)));colCuts=even(x0,x1,Math.max(2,Math.round(w/h*3)));bays=[];for(let r=0;r<rowCuts.length-1;r++)for(let c=0;c<colCuts.length-1;c++)bays.push({x0:colCuts[c],x1:colCuts[c+1],y0:rowCuts[r],y1:rowCuts[r+1],win:[]})}
 if(colCuts.length<4)colCuts=even(x0,x1,Math.max(3,Math.round(w/h*3)));if(rowCuts.length<3)rowCuts=even(y0,y1,3);
 return {units,panes,bays,rowCuts,colCuts};
}

// ---------- 保存と読み込み ----------
// 大きさを変える。枠の中の位置を保ったまま、点・階・軸を移す
export function moveModel(m,k,dx,dy,W,H){
 const X=x=>+(x*k+dx).toFixed(2),Y=y=>+(y*k+dy).toFixed(2),lp=l=>l.map(q=>q.map(([x,y])=>[X(x),Y(y)]));m.regions.forEach(r=>{r.loops=lp(r.loops)});m.floors=m.floors.map(Y);if(m.axis)m.axis.x=X(m.axis.x);if(m.outline)m.outline=lp(m.outline);m.width=W;m.height=H;return m;
}
const num=(v,a,b,d)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
// 壊れた・古いファイルでも、使える値だけを取り出す
export function readModel(v){
 if(!v||v.format!==FORMAT)throw Error('建物データのファイルではないようです');if(!(v.version<=VERSION))throw Error('新しい形式の建物データです。ページを再読み込みしてから試してください');
 const W=num(v.width,64,4096,0),H=num(v.height,64,2304,0);if(!W||!H)throw Error('建物データの大きさが読めません');
 const loops=l=>(Array.isArray(l)?l:[]).map(q=>(Array.isArray(q)?q:[]).filter(p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])).map(p=>[p[0],p[1]])).filter(q=>q.length>2),seen=new Set,regions=[];
 for(const r of Array.isArray(v.regions)?v.regions:[]){const id=String(r?.id??'').slice(0,24),l=loops(r?.loops);if(!/^[\w-]+$/.test(id)||seen.has(id)||!Object.hasOwn(TYPES,r.type)||!l.length||id==='base')continue;seen.add(id);const o={id,type:r.type,on:r.on!==false,depth:num(r.depth,-.5,.5,DEPTH[r.type]),profile:Object.hasOwn(PROFILES,r.profile)?r.profile:'bevel',loops:l,data:r.data&&typeof r.data==='object'&&!Array.isArray(r.data)?structuredClone(r.data):{}};if(r.name)o.name=String(r.name).slice(0,40);if(Number.isInteger(r.floor)&&r.floor>0)o.floor=r.floor;if(r.pair===null||typeof r.pair==='string')o.pair=r.pair;regions.push(o)}
 for(const r of regions)if(r.pair&&!seen.has(r.pair))delete r.pair;
 const pairs=l=>(Array.isArray(l)?l:[]).filter(p=>Array.isArray(p)&&seen.has(p[0])&&seen.has(p[1])).map(p=>[p[0],p[1]]),m={format:FORMAT,version:VERSION,name:String(v.name||'').slice(0,60),width:Math.round(W),height:Math.round(H),regions,floors:(Array.isArray(v.floors)?v.floors:[]).filter(Number.isFinite),axis:Number.isFinite(v.axis?.x)?{x:v.axis.x}:null,links:{add:pairs(v.links?.add),cut:pairs(v.links?.cut)},pairTolerance:num(v.pairTolerance,0,.3,.05)};
 const o=loops(v.outline);if(o.length)m.outline=o;return m;
}
const round=l=>l.map(q=>q.map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)]));
export function writeModel(model,b,pictures){return {format:FORMAT,version:VERSION,name:model.name,width:model.width,height:model.height,outline:round(b.outline),axis:model.axis,floors:model.floors,links:model.links,pairTolerance:model.pairTolerance,regions:model.regions.map(r=>({...r,loops:round(r.loops)})),...(pictures?{pictures}:{})}}
