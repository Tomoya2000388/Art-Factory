// 凸多面体の宝石：有限鏡映群で1点を写した点の凸包。面は「2枚の鏡が作る部分群」で動かした点のつくる多角形になる
export default ({TAU,PI,clamp,num,css,blend,glow,mod,smooth})=>{
 // 3Dの点を画面へ写す小さなカメラ。なぞると回り、2本の指やホイールで近づく
 const camera=(a,{yaw=.5,pitch=.35,auto=.08,far=5}={})=>{const ids=new Map;let vy=0,vp=0,zoom=1,pinch=0;const o={
  step(dt){if(!ids.size){yaw+=(vy+auto)*dt;pitch=clamp(pitch+vp*dt,-1.5,1.5);vy*=Math.exp(-dt*2.2);vp*=Math.exp(-dt*2.2)}},
  down(x,y,id){ids.set(id,[x,y]);vy=vp=0;pinch=0},
  move(x,y,id){const q=ids.get(id);if(!q)return;const p=(x-q[0])*1.7,r=(y-q[1])*1.5;ids.set(id,[x,y]);if(ids.size>1){const [u,v]=[...ids.values()],d=Math.hypot(u[0]-v[0],u[1]-v[1]);if(pinch)zoom=clamp(zoom*d/pinch,.4,4);pinch=d;return}yaw+=p;pitch=clamp(pitch+r,-1.5,1.5);vy=p*7;vp=r*7},
  up(id){ids.delete(id);pinch=0},wheel(d){zoom=clamp(zoom*Math.exp(-d*.001),.4,4)},
  // 戻り値：画面の x, y、遠近の倍率、手前ほど大きい奥行き
  put([x,y,z],size=1){const c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(pitch),S=Math.sin(pitch),X=c*x+s*z,Z=c*z-s*x,Y=C*y-S*Z,Q=S*y+C*Z,k=far/Math.max(.4,far-Q)*zoom*size*Math.min(1,a.w);return[X*k,-Y*k,k,Q]}};return o};
 const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const r=Math.hypot(...v);return v.map(x=>x/r)};
 const refl=n=>v=>{const d=2*dot(n,v);return[v[0]-d*n[0],v[1]-d*n[1],v[2]-d*n[2]]};
 // 3枚の鏡の法線。となり合う鏡の角は π/p, π/3
 const GR={A3:{p:3,n:24,name:'A_3\\cong S_4'},B3:{p:4,n:48,name:'B_3'},H3:{p:5,n:120,name:'H_3'}};
 const mirrors=p=>{const a=[1,0,0],c1=-Math.cos(PI/p),b=[c1,Math.sqrt(1-c1*c1),0],y=-.5/b[1];return[a,b,[0,y,Math.sqrt(1-y*y)]]};
 const memo=new Map,group=k=>{if(memo.has(k))return memo.get(k);const N=mirrors(GR[k].p),R=N.map(refl),E=[[1,0,0],[0,1,0],[0,0,1]],key=m=>m.flat().map(x=>Math.round(x*1e4)+0).join(),S=new Set([key(E)]),els=[E];for(let i=0;i<els.length;i++)for(const r of R){const m=els[i].map(r),q=key(m);if(!S.has(q)){S.add(q);els.push(m)}} // m[j]＝基本ベクトル e_j の行き先
  // 基本領域（三角錐）の3つの稜線：それぞれ1枚の鏡からだけ離れている
  const W=[0,1,2].map(i=>{let v=unit(cross(N[(i+1)%3],N[(i+2)%3]));return dot(v,N[i])<0?v.map(x=>-x):v});const o={N,R,els,W};memo.set(k,o);return o};
 const act=(m,v)=>[0,1,2].map(i=>m[0][i]*v[0]+m[1][i]*v[1]+m[2][i]*v[2]),kv=v=>v.map(x=>Math.round(x*1e3)+0).join();
 const build=(k,w)=>{const G=group(k),s=w.reduce((a,b)=>a+b,0)||1;let v=[0,1,2].map(i=>G.W.reduce((q,u,j)=>q+u[i]*w[j]/s,0));v=unit(v);const on=G.N.map(n=>dot(n,v)>.012);if(on.some(x=>!x)){ // 鏡の上にぴったり乗せる
   v=unit(G.W.reduce((q,u,j)=>on[j]?q.map((x,i)=>x+u[i]*w[j]):q,[0,0,0]))}
  const V=new Map;for(const m of G.els){const p=act(m,v);V.set(kv(p),p)}const ed=new Map;for(const m of G.els)for(let i=0;i<3;i++)if(on[i]){const p=act(m,v),q=act(m,G.R[i](v)),a=kv(p),b=kv(q);ed.set(a<b?a+'|'+b:b+'|'+a,[p,q])}
  const F=[];for(let c=0;c<3;c++){const i=(c+1)%3,j=(c+2)%3;/* 鏡 i,j の部分群での軌道 */let P=new Map([[kv(v),v]]),q=[v];for(let h=0;h<q.length;h++)for(const r of[G.R[i],G.R[j]]){const u=r(q[h]);if(!P.has(kv(u))){P.set(kv(u),u);q.push(u)}}if(q.length<3)continue;const ax=G.W[c],o=q.reduce((s,x)=>s.map((y,i)=>y+x[i]/q.length),[0,0,0]),e1=unit(q[0].map((x,i)=>x-o[i])),e2=cross(ax,e1);q.sort((a,b)=>Math.atan2(dot(a,e2),dot(a,e1))-Math.atan2(dot(b,e2),dot(b,e1)));const seen=new Set;for(const m of G.els){const n=act(m,ax),K=kv(n);if(seen.has(K))continue;seen.add(K);F.push({c,n,o:act(m,o),v:q.map(u=>act(m,u))})}}
  return{v,V:[...V.values()],E:[...ed.values()],F,on}};
 const names={A3:{'100':'正四面体','010':'正八面体','001':'正四面体','110':'切頂四面体','011':'切頂四面体','101':'立方八面体','111':'切頂八面体'},B3:{'100':'立方体','010':'立方八面体','001':'正八面体','110':'切頂立方体','011':'切頂八面体','101':'斜方立方八面体','111':'斜方切頂立方八面体'},H3:{'100':'正十二面体','010':'二十・十二面体','001':'正二十面体','110':'切頂十二面体','011':'切頂二十面体','101':'斜方二十・十二面体','111':'斜方切頂二十・十二面体'}};
 const wt=p=>{const w=[p.a,p.b,p.c];return w.every(x=>x<.02)?[1,0,0]:w.map(x=>x<.02?0:x)};
 return {
 hint:'左下の三角形の点を動かすと、宝石がカットされます',colors:['#3aa0ff','#ff6fb5','#ffd28a','#2de2c5'],glow:.65,still:3.5,
 params:[
  {k:'g',ja:'鏡の組（鏡映群）',type:'pick',opts:[['A3','四面体の $A_3$'],['B3','立方体の $B_3$'],['H3','二十面体の $H_3$']],v:'H3',main:true},
  {k:'a',ja:'1枚目の鏡からの近さ',tex:'w_1',min:0,max:1,step:.01,v:.3,main:true},
  {k:'b',ja:'2枚目の鏡からの近さ',tex:'w_2',min:0,max:1,step:.01,v:.25,main:true},
  {k:'c',ja:'3枚目の鏡からの近さ',tex:'w_3',min:0,max:1,step:.01,v:.45,main:true},
  {k:'open',ja:'面をひらく',min:0,max:1,step:.01,v:.08,main:true,nice:[0,.5]},
  {k:'nest',ja:'入れ子の数',min:1,max:6,v:3,main:true,nice:[1,5]},
  {k:'twist',ja:'入れ子のずれ',min:0,max:1,step:.05,v:.35},
  {k:'glass',ja:'面の光',min:0,max:1,step:.05,v:.55},
  {k:'dual',ja:'双対多面体を重ねる',type:'toggle',v:false,main:true},
  {k:'map',ja:'左下の三角形を見せる',type:'toggle',v:true},
 ],
 presets:[
  {ja:'サッカーボール',p:{g:'H3',a:0,b:.5,c:.5,nest:2,open:.12},colors:['#5aa9ff','#ff8fd8','#8a6bff','#ffd28a']},
  {ja:'正十二面体の入れ子',p:{g:'H3',a:1,b:0,c:0,nest:6,open:0,twist:.6},colors:['#ff9a2e','#ff6a3c','#ffd773','#ff5d8f']},
  {ja:'立方体と正八面体の双対',p:{g:'B3',a:1,b:0,c:0,nest:1,dual:true,open:0},colors:['#0fd4ff','#2be0a8','#b6f5ff','#ff8fd8']},
  {ja:'空間をうめる切頂八面体',p:{g:'A3',a:.4,b:.4,c:.4,nest:4,open:.05,twist:.2},colors:['#4be38a','#23c4a7','#f6e58d','#5aa9ff']},
  {ja:'開いた宝石',p:{g:'H3',a:.33,b:.33,c:.33,nest:2,open:.6,twist:.5},colors:['#ff4d3d','#ffc861','#ff5fa2','#7a5cff']}],
 create(a){const cam=camera(a,{yaw:.3,pitch:.35,auto:.2});let key='',B=null;
  const box=()=>{const s=a.w<1.1?.2:.24,x=-a.w+s*1.25,y=a.h-s*.95;return[[x-s,y+s*.55],[x+s,y+s*.55],[x,y-s*1.1]]};
  const get=()=>{const w=wt({a:a.e.a,b:a.e.b,c:a.e.c}),k=a.p.g+w.map(x=>x.toFixed(3)).join();if(k!==key){key=k;B=build(a.p.g,w)}return B};
  return{
  step(dt){cam.step(dt)},down:(x,y,id)=>cam.down(x,y,id),move:(x,y,id)=>cam.move(x,y,id),up:(x,y,id)=>cam.up(id),wheel:d=>cam.wheel(d),
  handles(){if(!a.p.map)return[];const T=box(),w=wt(a.p),s=w[0]+w[1]+w[2],x=T.reduce((q,v,i)=>q+v[0]*w[i]/s,0),y=T.reduce((q,v,i)=>q+v[1]*w[i]/s,0);return[{id:'w',x,y,move(X,Y){const [A,B,C]=T,D=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);let u=((X-A[0])*(C[1]-A[1])-(C[0]-A[0])*(Y-A[1]))/D,v=((B[0]-A[0])*(Y-A[1])-(X-A[0])*(B[1]-A[1]))/D,r=[1-u-v,u,v].map(x=>x<.05?0:x);const m=r.reduce((p,q)=>p+q,0);r=r.map(x=>+(x/m).toFixed(2));a.set('a',r[0]);a.set('b',r[1]);a.set('c',r[2])}}]},
  draw(g,t){const B=get(),L=Math.round(a.e.nest),op=a.e.open,all=[];
   for(let l=0;l<L;l++){const s=(a.p.dual?.7:.86)*Math.pow(.66,l)*(1-.18*op),q=l*a.e.twist*(1+.3*Math.sin(t*.25+l)),c=Math.cos(q),n=Math.sin(q),turn=([x,y,z])=>[c*x+n*z,y,c*z-n*x];for(const f of B.F){const d=op*(.5+.15*Math.sin(t*.8+f.c*2)),v=f.v.map(p=>cam.put(turn(p.map((x,i)=>(x+f.n[i]*d)*s)),1)),o=turn(f.n),m=cam.put(turn(f.o.map((x,i)=>(x+f.n[i]*d)*s)),1);all.push({v,z:m[3],c:f.c,l,o,m})}}
   all.sort((p,q)=>p.z-q.z);
   for(const f of all){const col=a.k(f.c),v=f.v,A=v.reduce((s,p,i)=>{const q=v[(i+1)%v.length];return s+p[0]*q[1]-p[1]*q[0]},0),front=f.z>0,nz=clamp(.5+f.z*.6),w=.5+.5*Math.sin(t*1.1+f.o[1]*3+f.c*2+f.l);
    g.beginPath();v.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();if(front){g.globalCompositeOperation='source-over';g.fillStyle=css([col[0]*.05,col[1]*.05,col[2]*.08],.28);g.fill()}g.globalCompositeOperation='lighter';
    const G=g.createLinearGradient(v[0][0],v[0][1],v[v.length>>1][0],v[v.length>>1][1]);G.addColorStop(0,css(blend(col,[255,255,255],.3),a.e.glass*(.12+.5*nz*w)));G.addColorStop(1,css(col,a.e.glass*(.04+.16*nz)));g.fillStyle=G;g.fill();g.strokeStyle=css(blend(col,[255,255,255],.55),.14+.8*nz*nz);g.lineWidth=a.l*(.7+1*nz);g.stroke()}
   g.globalCompositeOperation='lighter';
   if(B.V.length<130)for(const p of B.V){const q=cam.put(p.map(x=>x*(a.p.dual?.7:.86)*(1-.18*op)*(op>.02?0:1)),1);if(op<=.02)glow([255,255,255])(g,q[0],q[1],.03,clamp(.3+q[3]*.6))}
   // 双対：面1枚に頂点1つ、頂点1つに面1枚（極双対）。となり合う面の点どうしを結ぶ
   if(a.p.dual){const D=B.F.map(f=>{const h=dot(f.n,f.v[0]);const u=f.v[0],w=f.v[1],r2=((u[0]+w[0])**2+(u[1]+w[1])**2+(u[2]+w[2])**2)/4;return f.n.map(x=>x*r2/h*.7)}),K=B.F.map(f=>new Set(f.v.map(kv)));for(let i=0;i<D.length;i++)for(let j=0;j<i;j++){let n=0;for(const x of K[i])if(K[j].has(x))n++;if(n<2)continue;const p=cam.put(D[i],1),q=cam.put(D[j],1);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.strokeStyle=css(a.k(3),clamp(.45+.5*(p[3]+q[3])/2,.15,1));g.lineWidth=a.l*2.4;g.stroke()}for(const d of D){const q=cam.put(d,1);glow(a.k(3))(g,q[0],q[1],.07,.9)}}
   if(a.p.map&&!a.small){const T=box(),w=wt(a.p),s=w[0]+w[1]+w[2],x=T.reduce((q,v,i)=>q+v[0]*w[i]/s,0),y=T.reduce((q,v,i)=>q+v[1]*w[i]/s,0);for(let i=0;i<3;i++){const u=T[(i+1)%3],v=T[(i+2)%3];g.strokeStyle=css(blend(a.k(i),[255,255,255],.3),.9);g.lineWidth=a.l*1.6;g.beginPath();g.moveTo(...u);g.lineTo(...v);g.stroke()}glow([255,255,255])(g,x,y,.07,1)}},
  guide(g,label){if(!a.p.map)return;const T=box();['v_1','v_2','v_3'].forEach((n,i)=>label(n,T[i][0]+(i===0?-.05:i===1?.05:0),T[i][1]+(i===2?-.05:.05),n,{size:.9}));const B=get(),f=B.F.slice().sort((p,q)=>cam.put(q.n)[3]-cam.put(p.n)[3])[0];if(f&&a.p.nest){const q=cam.put(f.o,.86);label('f',q[0],q[1],`\\text{${f.v.length}角形}`,{color:'#ffd27a'})}}
 }},
 learn:{
  about:'原点を通る3枚の鏡で1つの点を何度も写し、できた点を全部つつむいちばん小さい凸な形（凸包）を描いています。左下の三角形は、3枚の鏡に囲まれた「基本領域」です。点が鏡の上にのると、写した点が重なって、形が簡単になります。',
  tex(p){const w=wt(p),B=build(p.g,w),G=GR[p.g],k=B.on.map(x=>+x).join(''),by={};for(const f of B.F)by[f.v.length]=(by[f.v.length]||0)+1;return[{note:'鏡映群（コクセター群）',tex:`W=${G.name}=\\langle r_1,r_2,r_3\\mid r_i^2=(r_1r_2)^{${G.p}}=(r_2r_3)^3=(r_1r_3)^2=e\\rangle`},{note:'元の数と、点の安定化群',tex:`|W|=${G.n},\\quad V=\\dfrac{|W|}{|\\operatorname{Stab}(v)|}=\\dfrac{${G.n}}{${G.n/B.V.length}}=${B.V.length}`},{note:'できた凸多面体',tex:`\\operatorname{conv}(W\\cdot v)\\ :\\ \\text{${names[p.g][k]}${Object.keys(by).length>1||k==='111'?'の仲間':''}}`},{note:'オイラーの多面体定理',tex:`V-E+F=${B.V.length}-${B.E.length}+${B.F.length}=${B.V.length-B.E.length+B.F.length}`},{note:'面の内わけ',tex:Object.entries(by).map(([n,c])=>`\\text{${n}角形}\\times ${c}`).join(',\\ ')}]},
  table:p=>({head:['点の場所','形','$V$','$E$','$F$'],rows:['100','010','001','110','011','101','111'].map(k=>{const B=build(p.g,[...k].map(Number));return[({1:'三角形の角',2:'三角形の辺',3:'三角形の中'})[[...k].filter(x=>x==='1').length],names[p.g][k],B.V.length,B.E.length,B.F.length]})}),
  ask:['点を三角形の角・辺・中に置いた時、頂点の数はどう変わりますか。安定化群の大きさと結びつけてください。','「双対」を重ねて、立方体の面の数と正八面体の頂点の数を比べてください。十二面体の相手は何ですか。','正多面体が5種類しかないことを、$\\dfrac1p+\\dfrac1q>\\dfrac12$ から示せますか。'],
 },
 check(){const T={'100':[20,30,12],'001':[12,30,20],'011':[60,90,32],'111':[120,180,62]};return[...Object.keys(GR).map(k=>[GR[k].name+' の位数',group(k).els.length===GR[k].n]),['どの形でも V-E+F=2',Object.keys(GR).every(g=>['100','010','001','110','011','101','111'].every(k=>{const B=build(g,[...k].map(Number));return B.V.length-B.E.length+B.F.length===2}))],['正十二面体・正二十面体など',Object.entries(T).every(([k,v])=>{const B=build('H3',[...k].map(Number));return[B.V.length,B.E.length,B.F.length].join()===v.join()})],['面は平らで、ほかの点はすべて内側',(()=>{const B=build('H3',[.3,.25,.45]);return B.F.every(f=>{const h=dot(f.n,f.v[0]);return f.v.every(u=>Math.abs(dot(f.n,u)-h)<1e-9)&&B.V.every(u=>dot(f.n,u)<h+1e-9)})})()]]}
}};
