// ホモロジーの灯：点のまわりに光の円を広げ、ヴィートリス・リップス複体を作る。つながりの数 b0 と穴の数 b1 を、境界作用素の行列（係数は F_2）から求める
export default ({TAU,PI,clamp,num,css,blend,glow,mod,noise,random})=>{
 const MAX=34,clean=v=>Array.isArray(v)&&v.length>=1&&v.length<=MAX&&v.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))?v.map(q=>q.map(x=>+clamp(x,-2.5,2.5).toFixed(3))):undefined;
 const R0=random('灯'),jit=(x,y,s=.05)=>[+(x+(R0()-.5)*s*2).toFixed(3),+(y+(R0()-.5)*s*2).toFixed(3)];
 const ring=(x,y,r,n,s=.04)=>Array.from({length:n},(_,i)=>jit(x+Math.cos(i/n*TAU)*r,y+Math.sin(i/n*TAU)*r,s));
 const SETS={one:ring(0,0,.62,18,.06),eight:[...ring(-.48,0,.42,13),...ring(.48,0,.42,13)],three:[...ring(0,-.38,.3,10,.02),...ring(-.42,.34,.3,10,.02),...ring(.42,.34,.3,10,.02)],cluster:[[-.65,-.3],[.6,-.35],[0,.45]].flatMap(([x,y])=>Array.from({length:9},()=>jit(x,y,.2))),grid:Array.from({length:30},(_,i)=>jit((i%6-2.5)*.27,(Math.floor(i/6)-2)*.3,.03))};
 // 全部の半径についてのホモロジーを一度に求める（パーシステントホモロジー）。辺・三角形は、距離が 2r 以下になった時に加わる
 const persist=P=>{const n=P.length,E=[],id=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)E.push([Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1])/2,i,j]);E.sort((a,b)=>a[0]-b[0]);E.forEach((e,k)=>{(id[e[1]]||=[])[e[2]]=k});
  // H0：つながりを調べる（行列の階数を求めるのと同じ）
  const up=[...Array(n).keys()],find=x=>up[x]===x?x:up[x]=find(up[x]),b0=[],cyc=new Set;E.forEach((e,k)=>{const a=find(e[1]),b=find(e[2]);if(a===b)cyc.add(k);else{up[a]=b;b0.push([0,e[0]])}});b0.push([0,Infinity]);
  const T=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++){const a=id[i][j],b=id[i][k],c=id[j][k];T.push([Math.max(a,b,c),a,b,c,i,j,k])}T.sort((a,b)=>a[0]-b[0]);
  // H1：三角形の境界を列とする行列を、左から順に掃き出す
  const W=Math.ceil(E.length/32)||1,low=new Map,b1=[];for(const t of T){const c=new Uint32Array(W);for(const e of[t[1],t[2],t[3]])c[e>>5]^=1<<(e&31);let l=t[0];for(;;){const q=low.get(l);if(!q)break;let h=-1;for(let w=0;w<W;w++){c[w]^=q[w];if(c[w])h=w}if(h<0){l=-1;break}l=h*32+31-Math.clz32(c[h])}if(l>=0){low.set(l,c);if(E[t[0]][0]-E[l][0]>1e-9)b1.push([E[l][0],E[t[0]][0]]);if(low.size===cyc.size)break}}
  b1.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));return{E,T,b0:b0.sort((a,b)=>b[1]-a[1]),b1}};
 const at=(B,r)=>B.filter(b=>b[0]<=r&&r<b[1]).length;
 // 点検用：F_2 の上の行列の階数から、直接ベッチ数を求める
 const rank=M=>{M=M.map(r=>[...r]);let k=0;const w=M[0]?.length||0;for(let c=0;c<w&&k<M.length;c++){const p=M.findIndex((r,i)=>i>=k&&r[c]);if(p<0)continue;[M[k],M[p]]=[M[p],M[k]];for(let i=0;i<M.length;i++)if(i!==k&&M[i][c])M[i]=M[i].map((x,j)=>x^M[k][j]);k++}return k};
 const count=(D,r)=>({e:D.E.filter(e=>e[0]<=r).length,t:D.T.filter(t=>D.E[t[0]][0]<=r).length});
 const memo=new Map,data=P=>{const k=JSON.stringify(P);if(!memo.has(k)){if(memo.size>8)memo.clear();memo.set(k,persist(P))}return memo.get(k)};
 return {
 hint:'何もない所をおすと点がふえ、点はつまんで動かせます',colors:['#ff8a3c','#ffd27a','#2de2c5','#3aa0ff','#8a6bff'],glow:.65,still:4,
 params:[
  {k:'r',ja:'光の半径',tex:'r',min:0,max:.6,step:.002,v:.17,main:true,nice:[.1,.28]},
  {k:'breath',ja:'ひとりでに広がる',type:'toggle',v:true,main:true},
  {k:'pace',ja:'広がる速さ',min:.1,max:2,step:.05,v:.5,if:p=>p.breath,nice:[.3,.9]},
  {k:'bars',ja:'バーコード',min:0,max:1,step:.05,v:.8,main:true},
  {k:'face',ja:'三角形の光',min:0,max:1,step:.05,v:.5},
  {k:'disc',ja:'円の光',min:0,max:1,step:.05,v:.6},
  {k:'pts',ja:'点',type:'data',v:SETS.eight,clean},
  {k:'a1',ja:'1つの輪',type:'action',main:true,run:a=>a.set('pts',SETS.one,true)},{k:'a2',ja:'8の字',type:'action',main:true,run:a=>a.set('pts',SETS.eight,true)},{k:'a3',ja:'3つの群れ',type:'action',main:true,run:a=>a.set('pts',SETS.cluster,true)},
  {k:'mix',ja:'ばらばらに置く',type:'action',main:true,run:a=>{const P=a.p.pts,h=Math.abs(Math.round(P[0][0]*1e3+P[0][1]*7e3))+P.length,R=random(h);a.set('pts',Array.from({length:26},()=>[+((R()-.5)*1.7).toFixed(3),+((R()-.5)*1.4).toFixed(3)]),true)}},
  {k:'del',ja:'1つ減らす',type:'action',run:a=>{if(a.p.pts.length>1)a.set('pts',a.p.pts.slice(0,-1),true)}},
 ],
 presets:[
  {ja:'一つの輪',p:{pts:SETS.one,r:.2},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'三つの輪の部屋',p:{pts:SETS.three,r:.13},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'三つの群れ',p:{pts:SETS.cluster,r:.12},colors:['#4be38a','#b7f06a','#f6e58d','#23c4a7','#5aa9ff']},
  {ja:'あみ目',p:{pts:SETS.grid,r:.16,breath:false},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']}],
 create(a){let ph=0,hold=0,cur=0;const fit=()=>Math.min(1,a.w/1.02,a.h/1.02);
  const rad_=()=>a.p.breath?a.e.r*(1+.42*Math.sin(ph-.6)):a.e.r;
  return{
  step(dt){ph+=dt*a.p.pace},
  handles(){const k=fit();return a.p.pts.map((q,i)=>({id:i,x:q[0]*k,y:q[1]*k-.06,move(x,y){const P=a.p.pts.map(v=>[...v]);P[i]=[clamp(x/k,-a.w/k*.96,a.w/k*.96),clamp((y+.06)/k,-a.h/k*.94,a.h/k*.94)];a.set('pts',P)}}))},
  down(x,y){const k=fit();if(a.p.pts.length<MAX)a.set('pts',[...a.p.pts,[x/k,(y+.06)/k]],true)},
  draw(g,t){const k=fit(),P=a.p.pts,D=data(P),r=cur=rad_();g.save();g.translate(0,-.06);g.scale(k,k);g.globalCompositeOperation='lighter';
   // つながりごとの色
   const up=[...P.keys()],find=x=>up[x]===x?x:up[x]=find(up[x]);for(const e of D.E){if(e[0]>r)break;up[Math.max(find(e[1]),find(e[2]))]=Math.min(find(e[1]),find(e[2]))}const col=i=>a.c(find(i)*.37+.02*i);
   if(a.e.disc>.01&&r>.002)for(let i=0;i<P.length;i++){const [x,y]=P[i],c=col(i),G=g.createRadialGradient(x,y,0,x,y,r);G.addColorStop(0,css(c,.16*a.e.disc));G.addColorStop(.8,css(c,.1*a.e.disc));G.addColorStop(1,css(c,.3*a.e.disc));g.fillStyle=G;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.strokeStyle=css(blend(c,[255,255,255],.3),.3*a.e.disc);g.lineWidth=a.l;g.stroke()}
   let m=0;for(const q of D.T){if(D.E[q[0]][0]>r)break;m++}const al=a.e.face*clamp(1.9/Math.sqrt(m+14),.03,.4);if(a.e.face>.01)for(let i=0;i<m;i++){const q=D.T[i],age=clamp((r-D.E[q[0]][0])*40),A=P[q[4]],B=P[q[5]],C=P[q[6]];g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...C);g.closePath();g.fillStyle=css(blend(col(q[4]),[255,255,255],(1-age)*.4),al*(.5+.6*(1-age))*(.8+.2*Math.sin(t*1.3+q[4])));g.fill()}
   for(const e of D.E){if(e[0]>r)break;const f=clamp((r-e[0])*30),A=P[e[1]],B=P[e[2]];g.strokeStyle=css(blend(col(e[1]),[255,255,255],.35+.5*(1-f)),clamp(.75-e[0]*1.3,.14,.8)*.8);g.lineWidth=a.l*(1+1.8*(1-f));g.beginPath();g.moveTo(...A);g.lineTo(...B);g.stroke()}
   P.forEach((q,i)=>glow(col(i))(g,q[0],q[1],.07,1));g.restore();
   // バーコード：上が b0、下が b1。横軸が半径
   if(a.e.bars>.01){g.globalCompositeOperation='lighter';const W=Math.min(a.w*.9,1.5),y0=a.h-.045,top=.62,X=v=>-W+2*W*clamp(v/top),B1=D.b1.filter(b=>b[1]-b[0]>.008).slice(0,7),B0=D.b0.slice(0,7);let y=y0;const bar=(b,c,on)=>{const x0=X(b[0]),x1=Number.isFinite(b[1])?X(b[1]):W;g.strokeStyle=css(c,a.e.bars*(on?1:.28));g.lineWidth=a.l*(on?4:2.2);g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();if(on)glow(c)(g,X(Math.min(r,b[1])),y,.04,a.e.bars);y-=.02};B1.slice().reverse().forEach(b=>bar(b,a.k(4),b[0]<=r&&r<b[1]));y-=.014;B0.slice().reverse().forEach(b=>bar(b,a.k(1),r<b[1]));g.strokeStyle=css([255,255,255],a.e.bars*.7);g.lineWidth=a.l*1.2;g.beginPath();g.moveTo(X(r),y0+.02);g.lineTo(X(r),y);g.stroke()}},
  facts:()=>({r:cur}),
  guide(g,label){const D=data(a.p.pts),r=rad_();label('b',0,-a.h+.1,`b_0=${at(D.b0,r)},\\quad b_1=${at(D.b1,r)}`,{color:'#ffd27a',size:1.2});if(a.p.bars>.01){const W=Math.min(a.w*.9,1.5);label('r',-W+2*W*clamp(r/.62),a.h-.025+.0,'r',{size:.8});const n1=Math.min(7,D.b1.filter(b=>b[1]-b[0]>.008).length);if(n1)label('h1',-W-.0,a.h-.045-n1*.01,'H_1',{size:.8});label('h0',-W,a.h-.07-n1*.02-Math.min(7,D.b0.length)*.01,'H_0',{size:.8})}}
 }},
 learn:{live:true,
  about:'点のまわりに半径 $r$ の円を広げ、2つの円がふれたら辺でつなぎ、3点がたがいにつながったら三角形をはります（ヴィートリス・リップス複体）。下のバーコードは、つながり（$H_0$）と穴（$H_1$）が、どの半径で生まれて、どの半径で消えるかです。長く残るバーほど、形の本当の特徴と考えます。',
  tex(p,f){const D=data(p.pts),r=f.r??p.r,c=count(D,r),n=p.pts.length,b0=at(D.b0,r),b1=at(D.b1,r);return[{note:`今の複体（$r\\fallingdotseq ${num(r,3)}$）`,tex:`\\#\\text{頂点}=${n},\\quad\\#\\text{辺}=${c.e},\\quad\\#\\text{三角形}=${c.t}`},{note:'境界作用素（三角形 → 辺 → 頂点。2回かけると0）',tex:'C_2\\xrightarrow{\\ \\partial_2\\ }C_1\\xrightarrow{\\ \\partial_1\\ }C_0,\\quad\\partial_1\\partial_2=0'},{note:'ホモロジー群（輪になる辺の集まりを、三角形でふさがる分で割る）',tex:'H_1=\\operatorname{Ker}\\partial_1/\\operatorname{Im}\\partial_2,\\quad H_0=C_0/\\operatorname{Im}\\partial_1'},{note:'つながりの数',tex:`b_0=\\dim H_0=${n}-\\operatorname{rank}\\partial_1=${n}-${n-b0}=${b0}`},{note:'穴の数',tex:`b_1=\\dim H_1=${c.e}-\\operatorname{rank}\\partial_1-\\operatorname{rank}\\partial_2=${c.e}-${n-b0}-${c.e-(n-b0)-b1}=${b1}`}]},
  ask:['8の字の点では、長いバーが $H_1$ に2本出ます。点を1つ動かして輪を切ると、どのバーが短くなりますか。','辺が1本ふえると、$b_0$ が1減るか、$b_1$ が1増えるかのどちらかです。なぜですか。','$\\partial_1\\partial_2=0$ は、三角形の周りを1周すると元に戻ることを表します。3つの頂点で確かめてください。'],
 },
 check(){const T=[[SETS.eight,.17],[SETS.one,.2],[SETS.cluster,.12],[SETS.three,.11]].map(([P0,r])=>{const P=P0.slice(0,20),D=persist(P),E=D.E.filter(e=>e[0]<=r),F=D.T.filter(t=>D.E[t[0]][0]<=r),d1=P.map((_,i)=>E.map(e=>+(e[1]===i||e[2]===i))),d2=E.map((_,i)=>F.map(t=>+(t[1]===i||t[2]===i||t[3]===i))),r1=rank(d1),r2=F.length?rank(d2):0;return at(D.b0,r)===P.length-r1&&at(D.b1,r)===E.length-r1-r2});const big=(P,n)=>{const D=persist(P);return D.b1.filter(b=>b[1]-b[0]>.12).length===n};return[['行列の階数で求めたベッチ数と一致',T.every(Boolean)],['輪は穴1つ',big(SETS.one,1)],['8の字は穴2つ',big(SETS.eight,2)],['3つの群れは、つながり3つ',persist(SETS.cluster).b0.filter(b=>b[1]>.15).length===3]]}
}};
