// 17の壁紙：1つの図柄に壁紙群の操作をすべてかけて、平面をうめつくす
export default ({TAU,PI,clamp,rad,num,mod,css,blend,glow})=>{
 const h=.5,T=(a,b,c,d,e=0,f=0)=>[a,b,c,d,e,f];
 const E=T(1,0,0,1),R2=T(-1,0,0,-1),mx=T(-1,0,0,1),my=T(1,0,0,-1),C=o=>[...o,...o.map(q=>[q[0],q[1],q[2],q[3],q[4]+h,q[5]+h])];
 const p4=[E,R2,T(0,-1,1,0),T(0,1,-1,0)],p3=[E,T(0,-1,1,-1),T(-1,1,-1,0)],m1=[T(0,-1,-1,0),T(-1,1,0,1),T(1,0,1,-1)],m2=[T(0,1,1,0),T(1,-1,0,-1),T(-1,0,-1,1)],p6=[...p3,R2,T(0,1,-1,1),T(1,-1,1,0)];
 // 各群の操作（格子の座標で、行列とずれ）。lat＝格子の形
 const G={p1:{l:'o',o:[E]},p2:{l:'o',o:[E,R2]},pm:{l:'r',o:[E,mx]},pg:{l:'r',o:[E,T(-1,0,0,1,0,h)]},cm:{l:'r',o:C([E,mx])},pmm:{l:'r',o:[E,R2,mx,my]},pmg:{l:'r',o:[E,R2,T(-1,0,0,1,h,0),T(1,0,0,-1,h,0)]},pgg:{l:'r',o:[E,R2,T(-1,0,0,1,h,h),T(1,0,0,-1,h,h)]},cmm:{l:'r',o:C([E,R2,mx,my])},
  p4:{l:'s',o:p4},p4m:{l:'s',o:[...p4,mx,my,T(0,1,1,0),T(0,-1,-1,0)]},p4g:{l:'s',o:[...p4,T(-1,0,0,1,h,h),T(1,0,0,-1,h,h),T(0,1,1,0,h,h),T(0,-1,-1,0,h,h)]},p3:{l:'h',o:p3},p3m1:{l:'h',o:[...p3,...m1]},p31m:{l:'h',o:[...p3,...m2]},p6:{l:'h',o:p6},p6m:{l:'h',o:[...p6,...m1,...m2]}};
 const basis=(p)=>{const l=G[p.group].l,s=p.cell;return l==='o'?[s,0,s*p.ratio*Math.cos(rad(p.skew)),s*p.ratio*Math.sin(rad(p.skew))]:l==='r'?[s,0,0,s*p.ratio]:l==='s'?[s,0,0,s]:[s,0,-s/2,s*Math.sqrt(3)/2]}; // 基本ベクトル u=(0,1), v=(2,3)
 const mulOp=(p,q)=>[p[0]*q[0]+p[1]*q[2],p[0]*q[1]+p[1]*q[3],p[2]*q[0]+p[3]*q[2],p[2]*q[1]+p[3]*q[3],p[0]*q[4]+p[1]*q[5]+p[4],p[2]*q[4]+p[3]*q[5]+p[5]];
 // 操作を、画面の平面での行列に直す（格子 B を使う）
 const world=(o,B)=>{const [a,c,b,d]=B,D=a*d-b*c,M=[a*o[0]+b*o[2],a*o[1]+b*o[3],c*o[0]+d*o[2],c*o[1]+d*o[3]];return[(M[0]*d-M[1]*c)/D,(-M[0]*b+M[1]*a)/D,(M[2]*d-M[3]*c)/D,(-M[2]*b+M[3]*a)/D,a*o[4]+b*o[5],c*o[4]+d*o[5]]};
 const order=o=>{let q=o,n=1;const id=m=>m.slice(0,4).every((x,i)=>Math.abs(x-[1,0,0,1][i])<1e-9);while(!id(q)&&n<13){q=mulOp(q,o);n++}return n};
 const clean=v=>Array.isArray(v)&&v.length<=12&&v.every(s=>Array.isArray(s)&&s.length>1&&s.length<=80&&s.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)))?v.map(s=>s.map(q=>q.map(x=>+clamp(x,-3,3).toFixed(4)))):undefined;
 // 図柄（1マスの大きさを1とした座標）
 const arc=(x,y,r,a,b,n=14)=>Array.from({length:n+1},(_,i)=>{const q=a+(b-a)*i/n;return[x+Math.cos(q)*r,y+Math.sin(q)*r]}),leaf=(x,y,q,l,w)=>[...Array.from({length:13},(_,i)=>{const s=i/12;return[x+Math.cos(q)*l*s-Math.sin(q)*w*Math.sin(PI*s),y+Math.sin(q)*l*s+Math.cos(q)*w*Math.sin(PI*s)]}),...Array.from({length:12},(_,i)=>{const s=1-(i+1)/12;return[x+Math.cos(q)*l*s+Math.sin(q)*w*Math.sin(PI*s),y+Math.sin(q)*l*s-Math.cos(q)*w*Math.sin(PI*s)]})];
 const motif={leaf:[leaf(.06,.05,.35,.42,.07),leaf(.12,.1,1.05,.3,.05),arc(.3,.2,.1,0,4.4)],ribbon:[Array.from({length:26},(_,i)=>{const s=i/25;return[.02+.5*s,.12+.13*Math.sin(s*6)+.1*s]}),Array.from({length:26},(_,i)=>{const s=i/25;return[.02+.5*s,.2+.1*Math.sin(s*6+1)+.05*s]}),arc(.42,.34,.06,0,TAU)],star:[[[.05,.03],[.44,.12],[.18,.3],[.05,.03]],[[.18,.3],[.3,.5],[.44,.12]],[[.1,.14],[.3,.22],[.3,.5]]]};
 return {
 hint:'好きな線を描くと、平面じゅうに広がります',colors:['#ffd28a','#ff6fb5','#8a6bff','#3aa0ff','#2de2c5'],glow:.6,still:4,
 params:[
  {k:'group',ja:'壁紙群',type:'pick',opts:Object.keys(G).map(k=>[k,k]),v:'p6m',main:true},
  {k:'motif',ja:'図柄',type:'pick',opts:[['leaf','葉'],['ribbon','リボン'],['star','かけら'],['own','自分の線']],v:'leaf',main:true},
  {k:'cell',ja:'1マスの大きさ',min:.3,max:1.6,step:.02,v:.78,main:true,nice:[.5,1.1]},
  {k:'zoom',ja:'図柄の大きさ',min:.5,max:2.5,step:.05,v:1,main:true,nice:[.8,1.8]},
  {k:'drift',ja:'図柄がただよう',min:0,max:1,step:.05,v:.55,main:true,nice:[.2,.9]},
  {k:'ratio',ja:'マスの縦と横の比',min:.5,max:2,step:.05,v:1,if:p=>'or'.includes(G[p.group].l),nice:[.7,1.5]},
  {k:'skew',ja:'マスのかたむき',unit:'°',min:45,max:135,v:75,if:p=>G[p.group].l==='o'},
  {k:'width',ja:'線の太さ',min:.4,max:4,step:.1,v:1.3,nice:[.8,2.4]},
  {k:'fill',ja:'面の光',min:0,max:1,step:.05,v:.45},
  {k:'grid',ja:'鏡の線と回転の中心を見せる',type:'toggle',v:false,main:true},
  {k:'ink',ja:'描いた線',type:'data',v:[],clean},
  {k:'wipe',ja:'描いた線を消す',type:'action',main:true,run:a=>a.set('ink',[],true)},
 ],
 presets:[
  {ja:'万華鏡 p4m',p:{group:'p4m',motif:'star',cell:.9},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'すべり鏡映だけ pgg',p:{group:'pgg',motif:'ribbon',cell:.7,fill:.25,width:1.8,zoom:1.7},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'風車 p4',p:{group:'p4',motif:'leaf',cell:.72,zoom:2},colors:['#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff']},
  {ja:'三つ巴 p3',p:{group:'p3',motif:'ribbon',cell:.62,width:1.6,zoom:1.8},colors:['#b48cff','#7f8cff','#ff8fd8','#e6d4ff','#66e0ff']},
  {ja:'設計図つき p31m',p:{group:'p31m',motif:'star',cell:1.1,grid:true,drift:.3}}],
 create(a){let ph=0,ink=null;
  const params=()=>({...a.p,cell:a.e.cell,ratio:a.e.ratio,skew:a.e.skew});
  // 図柄を自分の中心のまわりでゆっくり動かす。全部の写しが同じ操作で動くので、対称性はくずれない
  const strokes=()=>{const z=a.e.zoom,s=a.e.cell,src=a.p.motif==='own'?a.p.ink:motif[a.p.motif],d=a.e.drift,q=Math.sin(ph*.23)*d*.9,c=Math.cos(q),n=Math.sin(q),x0=.25,y0=.2,dx=Math.sin(ph*.31)*d*.13,dy=Math.cos(ph*.27)*d*.13;return src.map(S=>S.map(([x,y])=>{const X=x-x0,Y=y-y0;return[(x0+(X*c-Y*n)*z+dx)*s,(y0+(X*n+Y*c)*z+dy)*s]}))};
  const copies=(B,pad=.9)=>{const o=[],R=Math.hypot(a.w,a.h)+a.e.cell*pad,D=Math.abs(B[0]*B[3]-B[1]*B[2]),n=Math.ceil(R*Math.hypot(B[2],B[3])/D),m=Math.ceil(R*Math.hypot(B[0],B[1])/D);for(let i=-n;i<=n;i++)for(let j=-m;j<=m;j++){const x=i*B[0]+j*B[2],y=i*B[1]+j*B[3];if(Math.abs(x)<a.w+a.e.cell*pad&&Math.abs(y)<a.h+a.e.cell*pad)o.push([x,y])}return o};
  return{
  step(dt){ph+=dt},
  down(x,y,id){const s=a.e.cell;ink??={id,p:[[x/s,y/s]]}},
  move(x,y,id){if(ink?.id!==id)return;const s=a.e.cell,l=ink.p.at(-1);if(Math.hypot(x/s-l[0],y/s-l[1])>.025&&ink.p.length<80)ink.p.push([x/s,y/s])},
  up(x,y,id){if(ink?.id!==id)return;const P=ink.p;ink=null;if(P.length<3)return;
   // 描いた場所を、基準のマスへ平行移動して覚える（画面の上では同じ所に見える）
   const B=basis({...a.p,cell:1}),D=B[0]*B[3]-B[1]*B[2],cx=P.reduce((s,q)=>s+q[0],0)/P.length,cy=P.reduce((s,q)=>s+q[1],0)/P.length,i=Math.floor((cx*B[3]-cy*B[2])/D),j=Math.floor((cy*B[0]-cx*B[1])/D),S=P.map(q=>[q[0]-i*B[0]-j*B[2],q[1]-i*B[1]-j*B[3]]);a.set('ink',[...(a.p.motif==='own'?a.p.ink:[]),S].slice(-12));a.set('zoom',1);a.set('motif','own',true);ph=0},
  draw(g,t){const p=params(),B=basis(p),ops=G[p.group].o.map(o=>world(o,B)),cells=copies(B),S=strokes();if(ink&&ink.p.length>1)S.push(ink.p.map(q=>[q[0]*a.e.cell,q[1]*a.e.cell]));
   const paths=S.map(s=>{const P=new Path2D;s.forEach((q,i)=>{if(!i)P.moveTo(...q);else if(i<s.length-1){const n=s[i+1];P.quadraticCurveTo(q[0],q[1],(q[0]+n[0])/2,(q[1]+n[1])/2)}else P.lineTo(...q)});return P});
   g.globalCompositeOperation='lighter';g.lineWidth=a.l*a.e.width*1.25;const dim=clamp(1.5-S.length*.08,.5,1);
   // 位置で色と明るさが変わる波は、格子の周期に合わせない（模様そのものは周期的）
   for(const [x,y] of cells)for(let k=0;k<ops.length;k++){const o=ops[k],d=Math.hypot(x+o[4],y+o[5]);g.save();g.transform(o[0],o[2],o[1],o[3],o[4]+x,o[5]+y);const w=.55+.45*Math.sin(t*.9-d*3.2);for(let i=0;i<paths.length;i++){const c=a.c((o[0]*o[3]-o[1]*o[2]<0?.12:0)+i*.21+d*.16-t*.02);if(a.e.fill>.01){g.fillStyle=css(c,a.e.fill*.5*w*dim);g.fill(paths[i])}g.strokeStyle=css(blend(c,[255,255,255],.3*w),(.35+.6*w)*dim);g.stroke(paths[i])}g.restore()}
   if(a.p.grid)marks(g,a.l)},
  guide(g,label){marks(g,a.g);const p=a.p,B=basis(p);g.strokeStyle='#ffd27a';g.lineWidth=2*a.g;g.beginPath();g.moveTo(0,0);g.lineTo(B[0],B[1]);g.lineTo(B[0]+B[2],B[1]+B[3]);g.lineTo(B[2],B[3]);g.closePath();g.stroke();label('u',B[0]/2,B[1]/2-.05,'\\boldsymbol u',{color:'#ffd27a'});label('v',B[2]/2-.06,B[3]/2,'\\boldsymbol v',{color:'#ffd27a'})}
 };
  // 鏡の線（実線）、すべり鏡映の線（点線）、回転の中心（回数の多角形）
  function marks(g,u){const p=params(),B=basis(p),cells=copies(B,0).slice(0,400),seen=new Map;g.save();g.globalCompositeOperation='lighter';for(const o of G[p.group].o)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const q=[...o.slice(0,4),o[4]+i,o[5]+j],W=world(q,B),det=W[0]*W[3]-W[1]*W[2];if(det>0){if(Math.abs(W[0]-1)<1e-6)continue;const A=1-W[0],b=-W[1],c=-W[2],D=1-W[3],z=A*D-b*c,x=(W[4]*D-W[5]*b)/z,y=(A*W[5]-c*W[4])/z,n=order(o),k=x.toFixed(3)+y.toFixed(3);if(!seen.has(k)||seen.get(k)[2]<n)seen.set(k,[x,y,n])}
    else{const th=Math.atan2(W[2],W[0])/2,dx=Math.cos(th),dy=Math.sin(th),s=W[4]*dx+W[5]*dy,x=(W[4]-s*dx)/2,y=(W[5]-s*dy)/2,L=Math.hypot(a.w,a.h)*1.5,key=`${(x*-dy+y*dx).toFixed(3)},${th.toFixed(3)}`;
     // 平行移動と合わせると純粋な鏡映になる線は実線だけにする
     const l=seen.get('L'+key);if(!l||Math.abs(s)<Math.abs(l[4]))seen.set('L'+key,[x,y,dx,dy,s,L])}}
   g.lineWidth=u*1.2;for(const [k,v] of seen)if(k[0]==='L'){const [x,y,dx,dy,s,L]=v;g.setLineDash(Math.abs(s)<1e-6?[]:[u*5,u*5]);g.strokeStyle=css([255,255,255],Math.abs(s)<1e-6?.55:.4);g.beginPath();for(const [X,Y] of cells){g.moveTo(X+x-dx*L*.3,Y+y-dy*L*.3);g.lineTo(X+x+dx*L*.3,Y+y+dy*L*.3)}g.stroke()}g.setLineDash([]);
   for(const [k,v] of seen)if(k[0]!=='L'){const [x,y,n]=v,r=u*(5+n);g.fillStyle='rgba(255,255,255,.95)';g.beginPath();for(const [X,Y] of cells){for(let i=0;i<Math.max(n,2);i++){const q=i/n*TAU+PI/2;if(n===2){if(!i){g.moveTo(X+x+r,Y+y);g.ellipse(X+x,Y+y,r,r*.5,0,0,TAU)}}else i?g.lineTo(X+x+Math.cos(q)*r,Y+y+Math.sin(q)*r):g.moveTo(X+x+Math.cos(q)*r,Y+y+Math.sin(q)*r)}g.closePath()}g.fill()}g.restore()}
 },
 learn:{
  about:'1本の図柄に、えらんだ群のすべての操作をかけています。黄色の平行四辺形が1つのくり返しの単位です。実線は鏡、点線は「すべり鏡映」、多角形の印は回転の中心（角の数＝何回で元に戻るか）です。',
  tex(p){const g=G[p.group],o=g.o,c=p.group==='cm'||p.group==='cmm'?2:1,n=o.length/c,rot=Math.max(...o.filter(q=>q[0]*q[3]-q[1]*q[2]>0).map(order));return[{note:'群の元は「向きを変える動き」と「平行移動」の組',tex:'x\\mapsto Ax+\\boldsymbol t,\\quad A\\in O(2)'},{note:'平行移動の部分（格子）',tex:`L=\\{m\\boldsymbol u+n\\boldsymbol v\\mid m,n\\in\\mathbb Z\\}\\cong\\mathbb Z^2${c===2?',\\quad \\tfrac12(\\boldsymbol u+\\boldsymbol v)\\ \\text{も含む}':''}`},{note:`群 ${p.group} の点群（向きの動きだけを集めた群）`,tex:`|\\Gamma/L|=${n},\\quad\\text{回転の最大の位数}\\ ${rot}`},{note:'結晶学的制限（格子を保つ回転は5種類だけ）',tex:'\\operatorname{tr}A=2\\cos\\theta\\in\\mathbb Z\\ \\Rightarrow\\ \\text{位数}\\in\\{1,2,3,4,6\\}'}]},
  table:()=>({head:['群','回転の位数','鏡映','操作の数'],rows:Object.entries(G).map(([k,g])=>[k,Math.max(...g.o.filter(q=>q[0]*q[3]-q[1]*q[2]>0).map(order)),k.includes('m')?'あり':'なし',g.o.length/(k[0]==='c'?2:1)])}),
  ask:['p4m と p4g はどちらも4回回転と鏡をもちます。回転の中心が鏡の上にあるかどうかを比べてください。','5回回転の壁紙がないのはなぜですか。$2\\cos72^\\circ$ は整数でしょうか。','身のまわりの布やタイルの模様は、17種類のどれですか。まず、いちばん大きい回転の位数を見つけましょう。'],
 },
 check(){const key=o=>[...o.slice(0,4),mod(o[4]+1e-9,1).toFixed(3),mod(o[5]+1e-9,1).toFixed(3)].join();return[['17種類',Object.keys(G).length===17],['どの群も積で閉じている',Object.values(G).every(g=>{const S=new Set(g.o.map(key));return S.size===g.o.length&&g.o.every(p=>g.o.every(q=>S.has(key(mulOp(p,q)))))})],['操作は長さを変えない',Object.entries(G).every(([k,g])=>{const B=basis({group:k,cell:1,ratio:1.3,skew:70});return g.o.every(o=>{const W=world(o,B);return Math.abs(W[0]*W[0]+W[2]*W[2]-1)<1e-9&&Math.abs(W[0]*W[1]+W[2]*W[3])<1e-9})})]]}
}};
