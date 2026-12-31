// Line画像から、線で囲まれた場所（領域）を見つけて塗り分ける計算。画面には触らない（Worker・画面・テストで同じものを使う）。
//   座標は元の画像のまま。1画素も動かさず、切り抜きも縮小もしない
export const LIMIT={side:4096,pixels:4096*2160,regions:60000};
export const KINDS=[['alpha','透過'],['dark','黒い線'],['light','白い線']],REPAIR=3,OUT=0,NONE=65535;
// となり合う場所が見分けやすい、明るい色。最初の1色は、いちばん多くの場所と接する所（たいてい壁）に使う
export const PALETTE=['#2F6BFF','#FFD400','#FF3B30','#16D45C','#FF43C0','#00D9FF','#FF8A00','#A35CFF'];
const luma=(d,i)=>d[i]*.299+d[i+1]*.587+d[i+2]*.114;

/* ---------- 線の種類と、線らしさ（0〜255） ---------- */
// 透明な所が十分あれば透過、なければ、いちばん広い明るさを地の色とみて、黒い線か白い線かを決める
export function guess(d){
 const n=d.length/4,his=new Uint32Array(256);let clear=0,dark=0,light=0,mid=0,solid=0,color=0;
 for(let i=0;i<d.length;i+=4){const a=d[i+3];if(a<8){clear++;continue}if(a<248)continue;const l=luma(d,i);solid++;his[l|0]++;if(l<64)dark++;else if(l>192)light++;else mid++;if(Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])>60)color++}
 const photo=solid>n*.05&&(mid>solid*.25||color>solid*.25);let kind;
 if(clear>n*.02&&!(dark>solid*.02&&light>solid*.02))kind='alpha';
 else{let top=0;for(let i=0;i<256;i++)if(his[i]>his[top])top=i;kind=(clear>n*.02?light>dark:top>127)?'dark':'light'}
 return {kind,photo,clear:clear/n};
}
export function confidence(d,kind){
 const n=d.length/4,c=new Uint8Array(n);
 if(kind==='alpha'){for(let i=0;i<n;i++){const a=d[i*4+3];c[i]=a<12?0:a}return c}
 // 透明な所は、地の色（黒い線なら白、白い線なら黒）とみなす。地から最も離れた明るさを255にそろえる
 const his=new Uint32Array(256),sign=kind==='dark'?-1:1,base=kind==='dark'?255:0,v=new Uint8Array(n);
 for(let i=0;i<n;i++){const a=d[i*4+3]/255;his[v[i]=Math.round(luma(d,i*4)*a+base*(1-a))]++}
 let bg=kind==='dark'?128:0,far=0,sum=0;for(let i=bg;i<bg+128;i++)if(his[i]>his[bg])bg=i;
 for(let k=0;k<256&&sum<n*.0002;k++){far=kind==='dark'?k:255-k;sum+=his[far]}
 const range=Math.max(24,(far-bg)*sign);for(let i=0;i<n;i++){const q=(v[i]-bg)*sign/range*255;c[i]=q<12?0:q>255?255:q}
 return c;
}

/* ---------- 太らせる・細らせる（正方形、縦横に分けて） ---------- */
export function dilate(a,w,h,r){
 const b=new Uint8Array(w*h),o=new Uint8Array(w*h);
 for(let y=0;y<h;y++){const p=y*w;let last=-1e9;for(let x=0;x<w+r;x++){if(x<w&&a[p+x])last=x;if(x>=r&&last>=x-2*r)b[p+x-r]=1}}
 const last=new Int32Array(w).fill(-1e9);for(let y=0;y<h+r;y++){const p=y*w,q=(y-r)*w;for(let x=0;x<w;x++){if(y<h&&b[p+x])last[x]=y;if(y>=r&&last[x]>=y-2*r)o[q+x]=1}}
 return o;
}
const not=a=>{const b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a[i]?0:1;return b};
export const erode=(a,w,h,r)=>not(dilate(not(a),w,h,r));
export const maskOf=(conf,th)=>{const m=new Uint8Array(conf.length);for(let i=0;i<m.length;i++)m[i]=conf[i]>=th?1:0;return m};
// 短い切れ目をつなぐ：太らせてから同じだけ細らせる。もとの線は必ず残す
export function repair(m,w,h,r){if(!r)return m;const c=erode(dilate(m,w,h,r),w,h,r);for(let i=0;i<c.length;i++)c[i]|=m[i];return c}

/* ---------- 領域 ---------- */
// 線でない画素を、上下左右のつながりでまとめる。画像の外とつながる所は外側（0）。closed は、端を線とみなす辺 {t,r,b,l}
export function components(m,w,h,{min=16,closed={}}={}){
 let cap=1<<16,X0=new Int32Array(cap),X1=new Int32Array(cap),Y=new Int32Array(cap),up=new Int32Array(cap),n=1; // 0番は外側
 const grow=()=>{cap*=2;[X0,X1,Y,up]=[X0,X1,Y,up].map(a=>{const b=new Int32Array(cap);b.set(a);return b})};
 const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},join=(a,b)=>{a=root(a);b=root(b);if(a<b)up[b]=a;else up[a]=b};
 let prev=1,prevEnd=1;
 for(let y=0;y<h;y++){const p=y*w,from=n;let k=prev;
  for(let x=0;x<w;){if(m[p+x]){x++;continue}const s=x;while(x<w&&!m[p+x])x++;if(n===cap)grow();X0[n]=s;X1[n]=x-1;Y[n]=y;up[n]=n;
   while(k<prevEnd&&X1[k]<s)k++;for(let q=k;q<prevEnd&&X0[q]<x;q++)join(n,q);
   if((s===0&&!closed.l)||(x===w&&!closed.r)||(y===0&&!closed.t)||(y===h-1&&!closed.b))join(n,0);n++}
  prev=from;prevEnd=n}
 const area=new Uint32Array(n);for(let i=1;i<n;i++)area[root(i)]+=X1[i]-X0[i]+1;
 const id=new Int32Array(n),list=[];let noise=0;
 // 番号は、上から下、左から右に、最初に出会った順。同じ画像と設定なら必ず同じ番号になる
 for(let i=1;i<n;i++){const r=root(i);if(r===0)continue;if(!id[r]){if(area[r]<min){id[r]=-1;noise++}else{list.push({area:area[r],x0:w,y0:h,x1:0,y1:0,at:[0,0],run:0});id[r]=list.length}}
  if(id[r]>0){const o=list[id[r]-1],l=X1[i]-X0[i]+1;if(X0[i]<o.x0)o.x0=X0[i];if(X1[i]>o.x1)o.x1=X1[i];if(Y[i]<o.y0)o.y0=Y[i];o.y1=Y[i];if(l>o.run){o.run=l;o.at=[(X0[i]+X1[i])>>1,Y[i]]}}}
 const paint=()=>{const lab=new Uint16Array(w*h).fill(NONE);for(let i=1;i<n;i++){const r=root(i),v=r===0?OUT:id[r];if(v>=0)lab.fill(v,Y[i]*w+X0[i],Y[i]*w+X1[i]+1)}return lab};
 return {list,noise,paint};
}
// 線の下まで、近い領域を広げる（にじんだ線のふちの下にも色が入り、白い縁や黒いすき間が出ない）
function spread(lab,w,h,steps){
 let at=[];const near=i=>{const x=i%w;let v;return x>0&&(v=lab[i-1])!==NONE||i>=w&&(v=lab[i-w])!==NONE||x<w-1&&(v=lab[i+1])!==NONE||i<w*(h-1)&&(v=lab[i+w])!==NONE?v:NONE};
 for(let i=0;i<lab.length;i++)if(lab[i]===NONE&&near(i)!==NONE)at.push(i);
 for(let k=0;k<steps&&at.length;k++){const v=at.map(near);at.forEach((i,j)=>{if(lab[i]===NONE)lab[i]=v[j]});
  const next=[];for(const i of at){const x=i%w;if(x>0&&lab[i-1]===NONE)next.push(i-1);if(x<w-1&&lab[i+1]===NONE)next.push(i+1);if(i>=w&&lab[i-w]===NONE)next.push(i-w);if(i<w*(h-1)&&lab[i+w]===NONE)next.push(i+w)}at=[...new Set(next)]}
 for(let i=0;i<lab.length;i++)if(lab[i]===NONE)lab[i]=OUT;
}
// となり合う領域に同じ色を使わない。よく接する所から順に、まわりで使っていない色の中で、いちばん使われていない色を選ぶ
export function colorize(count,pairs){
 const by=Array.from({length:count+1},()=>[]);for(const [a,b] of pairs){by[a].push(b);by[b].push(a)}
 const c=new Uint8Array(count+1).fill(255),used=new Uint32Array(PALETTE.length);let hub=1;for(let i=1;i<=count;i++)if(by[i].length>by[hub]?.length)hub=i;
 if(count){c[hub]=0;used[0]=count}// 壁の色は、ほかではなるべく使わない
 for(let i=1;i<=count;i++){if(c[i]!==255)continue;const no=new Set(by[i].map(j=>c[j]));let best=-1;for(let k=0;k<PALETTE.length;k++)if(!no.has(k)&&(best<0||used[k]<used[best]))best=k;if(best<0){best=0;for(let k=1;k<PALETTE.length;k++)if(used[k]<used[best])best=k}c[i]=best;used[best]++}
 return c.map(v=>v===255?0:v);
}
// まとめ：線らしさ → 領域。返す lab は線の下まで広げた番号、solid は「線ではなく、広く塗りつぶされた所」（建物の外の黒など。いつも黒のまま）
export function analyze(conf,w,h,{th=64,fix=0,min=16,closed={}}={}){
 const raw=maskOf(conf,th),m=repair(raw,w,h,fix),got=components(m,w,h,{min,closed});
 if(got.list.length>LIMIT.regions)throw Error('囲まれた場所が多すぎます。写真ではなく、線だけの画像を選んでください。');
 // 切れ目の知らせ：補修した時としない時の数をくらべる
 const plain=fix?components(raw,w,h,{min,closed}).list.length:got.list.length,mended=fix?got.list.length:components(repair(raw,w,h,2),w,h,{min,closed}).list.length;
 const R=Math.max(4,Math.round(Math.max(w,h)/480)),solid=dilate(erode(raw,w,h,R),w,h,R+2),lab=got.paint();spread(lab,w,h,R+4);
 const seen=new Set;let last=-1;const pair=(a,b)=>{if(a===b||!a||!b)return;const k=a<b?a*65536+b:b*65536+a;if(k!==last)seen.add(last=k)};
 for(let y=0;y<h;y++)for(let x=0,p=y*w;x<w;x++,p++){if(x)pair(lab[p-1],lab[p]);if(y)pair(lab[p-w],lab[p])}
 const colors=colorize(got.list.length,[...seen].map(k=>[Math.floor(k/65536),k%65536]));
 return {list:got.list.map(({run,...o},i)=>({...o,color:colors[i+1]})),noise:got.noise,plain,mended,lab,solid};
}

/* ---------- 絵にする ---------- */
export const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
// 色分けの1枚。colors[番号] は [r,g,b]、使わない所は null（黒）。line は 'white'・'black'・'none'（none は、色どうしを線のまん中でつなげる）
export function paint(out,{conf,lab,solid},colors,line='white'){
 const n=lab.length,C=new Uint8Array((colors.length+1)*3);colors.forEach((c,i)=>c&&C.set(c,i*3));const v=line==='white'?255:0,none=line==='none';
 for(let i=0,o=0;i<n;i++,o+=4){const k=lab[i]*3,a=conf[i],s=solid[i],t=none&&!s?0:a,q=s?0:v,u=255-t;out[o]=(C[k]*u+q*t)/255;out[o+1]=(C[k+1]*u+q*t)/255;out[o+2]=(C[k+2]*u+q*t)/255;out[o+3]=255}
 return out;
}
// 使う領域だけを残す型抜き（黒で、使わない所ほど不透明）。領域どうしの間の線は切れ目にしない
export function stencil(out,{conf,lab,solid},on){for(let i=0,o=3;i<lab.length;i++,o+=4)out[o]=on[lab[i]]?solid[i]?conf[i]:0:255;return out}
