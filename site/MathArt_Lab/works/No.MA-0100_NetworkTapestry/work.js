// ネットワークの織物：点と辺の図（グラフ）と隣接行列は、同じつながりの2つの表し方。糸の束が、図から行列の織物へ移り変わる
export default ({TAU,PI,GOLD,clamp,mix,num,css,blend,glow,random,noise,ease})=>{
 const MAX=20,f3=n=>+n.toFixed(3);
 const matrix=(net,w=true)=>{const n=net.nodes.length,M=Array.from({length:n},()=>Array(n).fill(0));for(const [i,j,k] of net.edges)M[i][j]=M[j][i]=w?k:1;return M};
 const times=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((s,v,k)=>s+v*B[k][j],0)));
 const clean=v=>{if(!v||!Array.isArray(v.nodes)||!Array.isArray(v.edges)||v.nodes.length<2||v.nodes.length>MAX)return;const N=v.nodes.length;if(!v.nodes.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)))return;const seen=new Set,E=[];for(const e of v.edges){if(!Array.isArray(e)||!e.every(Number.isInteger))return;const i=Math.min(e[0],e[1]),j=Math.max(e[0],e[1]),k=i*99+j;if(i<0||j>=N||i===j||seen.has(k))continue;seen.add(k);E.push([i,j,clamp(e[2]||1,1,5)])}return{nodes:v.nodes.map(q=>q.map(n=>f3(clamp(n,-1,1)))),edges:E}};
 const ringAt=(i,n,r=.92)=>[f3(Math.cos(i/n*TAU-PI/2)*r),f3(Math.sin(i/n*TAU-PI/2)*r)];
 const make=(kind,n,seed='a')=>{const R=random('net'+kind+n+seed),E=[];let P=Array.from({length:n},(_,i)=>ringAt(i,n));
  if(kind==='ring')for(let i=0;i<n;i++)for(const [s,w] of[[1,3],[Math.round(n*.38),2]])E.push([i,(i+s)%n,w]);
  if(kind==='full')for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)E.push([i,j,1]);
  if(kind==='two'){const h=n>>1;P=P.map((_,i)=>i<h?[-.8,f3((i/(h-1)-.5)*1.8)]:[.8,f3(((i-h)/(n-h-1)-.5)*1.8)]);for(let i=0;i<h;i++)for(let j=h;j<n;j++)if((i+j)%2||j-h===i)E.push([i,j,1+(i*j)%3])}
  if(kind==='tree'){P=[[0,0]];for(let i=1;i<n;i++){const pa=i<5?0:1+((i-5)%4),r=i<5?.48:.95,q=i<5?(i-1)/4*TAU:((pa-1)/4*TAU+((i-5)%8<4?-.36:.36)*((i-5)>>3?2:1));P.push([f3(Math.cos(q)*r),f3(Math.sin(q)*r)]);E.push([pa,i,i<5?4:2])}}
  if(kind==='wild'){P=P.map((_,i)=>{const q=i*GOLD,r=.95*Math.sqrt((i+.6)/n);return[f3(Math.cos(q)*r+R.range(-.05,.05)),f3(Math.sin(q)*r+R.range(-.05,.05))]});for(let i=0;i<n;i++){const o=P.map((q,j)=>[Math.hypot(q[0]-P[i][0],q[1]-P[i][1]),j]).sort((x,y)=>x[0]-y[0]);for(let k=1;k<=3+R.int(0,2);k++)E.push([i,o[k][1],R.int(1,4)]);if(R()<.4)E.push([i,R.int(0,n-1),1])}}
  return clean({nodes:P,edges:E})};
 return {
 hint:'点をひっぱると、織物の形が変わります',colors:['#ff4fa0','#ffb14a','#2de2c5','#3a8bff','#a45cff'],glow:.75,still:5,
 params:[
  {k:'view',ja:'表し方',type:'pick',opts:[['free','図'],['ring','円にならべる'],['mat','行列']],v:'free',main:true},
  {k:'touch',ja:'さわった時',type:'pick',opts:[['move','点を動かす'],['link','つなぐ・点を足す']],v:'move',main:true,fixed:true,if:p=>p.view!=='mat'},
  {k:'w',ja:'新しい辺の重み',min:1,max:5,v:3,main:true,fixed:true},
  {k:'weigh',ja:'重みを糸の数で表す',type:'toggle',v:true,main:true,fixed:true},
  {k:'thread',ja:'糸の多さ',min:1,max:8,v:5,nice:[3,6]},
  {k:'sag',ja:'糸のふくらみ',min:0,max:1.5,step:.05,v:.8,main:true,nice:[.4,1.1]},
  {k:'pull',ja:'まん中へ寄せる',min:-.5,max:1,step:.05,v:.25,main:true,nice:[0,.7]},
  {k:'net',ja:'つながり',type:'data',v:make('wild',18),clean},
  {k:'again',ja:'別のつながりにする',type:'action',main:true,run:a=>a.set('net',make('wild',18,JSON.stringify(a.p.net.edges)),true)},
  {k:'less',ja:'最後の点を消す',type:'action',main:true,run:a=>{const n=a.p.net;if(n.nodes.length>2)a.set('net',clean({nodes:n.nodes.slice(0,-1),edges:n.edges.filter(e=>e[1]<n.nodes.length-1)}),true)}},
 ],
 presets:[
  {ja:'輪の織物',p:{net:make('ring',16),pull:.1,sag:.9},colors:['#0fd4ff','#2b7bff','#8a6bff','#2be0a8','#b6f5ff']},
  {ja:'行列の織り布',p:{view:'mat',net:make('wild',16,'c')},colors:['#ffd773','#ff8a3c','#ff4d3d','#ff5fa2','#8a6bff']},
  {ja:'すべてつなぐ',p:{net:make('full',11),pull:.45,thread:6,sag:.5},colors:['#ffffff','#7cc8ff','#b48cff','#ff8fd8','#ffe2a0']},
  {ja:'二つの岸',p:{net:make('two',14),pull:0,sag:.7},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#5aa9ff']},
  {ja:'枝わかれ',p:{net:make('tree',13),pull:-.2,sag:1.2},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']}],
 create(a){let pos=[],m=a.p.view==='mat'?1:0,from=null,tip=null;const SX=()=>Math.min(a.w,1.55)*.84,SY=()=>Math.min(a.h,1.3)*.84;
  const goal=(i,n)=>{const v=a.p.view==='ring'?ringAt(i,n,1):a.p.net.nodes[i];return a.p.view==='ring'?[v[0]*Math.min(SX(),SY()),v[1]*Math.min(SX(),SY())]:[v[0]*SX(),v[1]*SY()]};
  const grid=n=>{const S=Math.min(a.w,a.h)*.86,c=2*S/(n+1);return{S,c,at:i=>-S+c*(i+1.5)-c*.5+c*.5*0}};
  const sync=()=>{const n=a.p.net.nodes.length;while(pos.length<n)pos.push(goal(pos.length,n));pos.length=n};
  const near=(x,y,r=.13)=>{let b=-1,d=r;pos.forEach((q,i)=>{const k=Math.hypot(q[0]-x,q[1]-y);if(k<d){d=k;b=i}});return b};
  const toggle=(i,j)=>{if(i===j||i<0||j<0)return;const n=a.p.net,A=Math.min(i,j),B=Math.max(i,j),has=n.edges.some(e=>e[0]===A&&e[1]===B);a.set('net',clean({nodes:n.nodes,edges:has?n.edges.filter(e=>e[0]!==A||e[1]!==B):[...n.edges,[A,B,a.p.w]]}))};
  return {
  step(dt){sync();const e=1-Math.exp(-dt*5),n=pos.length;pos.forEach((q,i)=>{const g=goal(i,n);q[0]+=(g[0]-q[0])*e;q[1]+=(g[1]-q[1])*e});const to=a.p.view==='mat'?1:0;m+=clamp(to-m,-dt*.7,dt*.7)},
  handles(){sync();if(a.p.view!=='free'||a.p.touch!=='move')return[];return pos.map((q,i)=>({id:i,x:goal(i,pos.length)[0],y:goal(i,pos.length)[1],move(x,y){const n=a.p.net,P=n.nodes.map(v=>[...v]);if(!P[i])return;P[i]=[x/SX(),y/SY()];const c=clean({nodes:P,edges:n.edges});if(c){a.set('net',c);pos[i]=goal(i,pos.length)}}}))},
  down(x,y,id){sync();if(a.p.view==='mat'){const n=pos.length,{S,c}=grid(n),j=Math.floor((x+S)/c-1),i=Math.floor((y+S)/c-1);if(i>=0&&j>=0&&i<n&&j<n)toggle(i,j);return}if(a.p.touch!=='link')return;const i=near(x,y);if(i>=0){from={id,i};tip=[x,y]}else if(a.p.view==='free'&&pos.length<MAX){const n=a.p.net,o=pos.map((q,k)=>[Math.hypot(q[0]-x,q[1]-y),k]).sort((u,v)=>u[0]-v[0]),c=clean({nodes:[...n.nodes,[x/SX(),y/SY()]],edges:[...n.edges,...o.slice(0,2).map(v=>[v[1],n.nodes.length,a.p.w])]});if(c)a.set('net',c)}},
  move(x,y,id){if(from?.id===id)tip=[x,y]},up(x,y,id){if(from?.id===id){toggle(from.i,near(x,y));from=null;tip=null}},
  draw(g,t){sync();const p=a.p,{edges}=p.net,n=pos.length,G=grid(n),M=ease(m),mid=k=>-G.S+G.c*(k+1.5),W=e=>p.weigh?e[2]:1,all=edges.reduce((s,e)=>s+W(e),0)*p.thread,dim=clamp(330/all,.35,1),K=a.small?14:22,D=Array(n).fill(0);g.globalCompositeOperation='lighter';g.lineCap='butt';for(const e of edges){D[e[0]]+=W(e);D[e[1]]+=W(e)}
   edges.forEach((e,ei)=>{const T=Math.max(1,Math.round(W(e)*p.thread/2));for(let s=0;s<2;s++){const [i,j]=s?[e[1],e[0]]:e,A=pos[i],B=pos[j],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,cx=(A[0]+B[0])/2*(1-a.e.pull),cy=(A[1]+B[1])/2*(1-a.e.pull),x=mid(j),y=mid(i),x0=-G.S+G.c*.5,y0=-G.S+G.c*.5,L1=x-x0,L=L1+y-y0,c=blend(a.c(i/n),a.c(j/n),.35),pu=.5+.5*Math.sin(t*1.2+ei*.7);g.beginPath();
     for(let h=0;h<T;h++){const o=(T>1?h/(T-1)-.5:0)+(s?.5/T:0),sw=o*a.e.sag*(.32+.12*Math.sin(t*.6+ei))+(s?1:-1)*0+noise(ei*3.3,h*.6,t*.25)*.05*a.e.sag;for(let k=0;k<=K;k++){const u=k/K,v=1-u;let X=v*v*A[0]+2*u*v*(cx+nx*sw)+u*u*B[0],Y=v*v*A[1]+2*u*v*(cy+ny*sw)+u*u*B[1];if(M>.001){const q=u*L,wv=o*G.c*.72,X2=q<L1?x0+q:x+wv,Y2=q<L1?y+wv:y-(q-L1),z=clamp(M*1.5-u*.5);X=mix(X,q<L1?Math.min(X2,x+wv):X2,z);Y=mix(Y,Y2,z)}k?g.lineTo(X,Y):g.moveTo(X,Y)}}
     g.strokeStyle=css(c,(.24+.38*pu)*mix(dim,dim*.8,M));g.lineWidth=a.l*1.05;g.stroke();
     // 行列の成分：つながりのある (i,j) だけが光る
     if(M>.3){const z=(M-.3)/.7,r=G.c*(p.weigh?.2+.056*e[2]:.4),q=g.createLinearGradient(x-r,y-r,x+r,y+r);q.addColorStop(0,css(a.c(i/n),.85*z));q.addColorStop(1,css(a.c(j/n),.55*z));g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.strokeStyle=css([255,255,255],.5*z);g.lineWidth=a.l*.8;g.strokeRect(x-r,y-r,2*r,2*r)}}
    if(M<.6){const u=(t*.16+ei*.37)%1,v=1-u,A=pos[e[0]],B=pos[e[1]],cx=(A[0]+B[0])/2*(1-a.e.pull),cy=(A[1]+B[1])/2*(1-a.e.pull);glow([255,255,255])(g,v*v*A[0]+2*u*v*cx+u*u*B[0],v*v*A[1]+2*u*v*cy+u*u*B[1],.022,(1-M/.6)*Math.sin(PI*u)*.8)}});
   if(M>.3){g.fillStyle=css([255,255,255],.16*(M-.3));for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.beginPath();g.arc(mid(j),mid(i),G.c*.05,0,TAU);g.fill()}}
   pos.forEach((q,i)=>{const c=a.c(i/n),r=.045+.011*Math.sqrt(D[i]),A=[mix(q[0],-G.S+G.c*.5,M),mix(q[1],mid(i),M)];glow(c)(g,...A,r*mix(1.9,1,M),1);glow([255,255,255])(g,...A,r*mix(.8,.45,M),1);if(M>.02){const B=[mix(q[0],mid(i),M),mix(q[1],-G.S+G.c*.5,M)];glow(c)(g,...B,r,1);glow([255,255,255])(g,...B,r*.45,1)}});
   if(from&&tip&&pos[from.i]){g.strokeStyle='#fff';g.lineWidth=a.l*2;g.setLineDash([.02,.02]);g.beginPath();g.moveTo(...pos[from.i]);g.lineTo(...tip);g.stroke();g.setLineDash([])}},
  guide(g,label){sync();const n=pos.length,G=grid(n),s=n>12?.75:.9;if(a.p.view==='mat'){for(let i=0;i<n;i++){const v=-G.S+G.c*(i+1.5);label('r'+i,-G.S+G.c*.5-16*a.g,v,String(i+1),{size:s});label('c'+i,v,-G.S+G.c*.5-14*a.g,String(i+1),{size:s})}}else pos.forEach((q,i)=>{const l=Math.hypot(...q)||1;label('r'+i,q[0]+q[0]/l*20*a.g,q[1]+q[1]/l*20*a.g,String(i+1),{size:s+.1})})}
 }},
 learn:{
  about:'点 $i$ と点 $j$ が辺で結ばれている時、行列の $(i,j)$ 成分を辺の重み（重みを使わない時は 1）、結ばれていない時は 0 とします。これを隣接行列といいます。「行列」の画面では、ますを押すと、つながりを切りかえられます。',
  tex(p){const A=matrix(p.net,p.weigh),n=A.length,s=n>8?8:n,T=A.slice(0,s).map(r=>r.slice(0,s).join('&')+(n>s?'&\\cdots':''));if(n>s)T.push(Array(s).fill('\\vdots').join('&')+'&\\ddots');return[{note:'点の数と辺の数',tex:`n=${n},\\quad m=${p.net.edges.length}`},{note:n>s?`隣接行列（左上の ${s} 行 ${s} 列）`:'隣接行列',tex:`A=\\left(\\begin{array}{${'c'.repeat(n>s?s+1:s)}}${T.join('\\\\')}\\end{array}\\right)`},{note:'向きのない図なので、対角線について対称になる',tex:'a_{ij}=a_{ji}'}]},
  table(p){const A=matrix(p.net,p.weigh);return{head:['点','つながる相手','次数'],rows:A.map((r,i)=>[i+1,r.map((v,j)=>v?j+1:0).filter(Boolean).join('、')||'なし',r.filter(Boolean).length])}},
  ask:['行列を見て、いちばん多くの点とつながる点をさがしましょう。図でさがすのと、どちらが早いですか。','点を動かしても、行列は変わりません。なぜですか。','遠回りの道すじをさがす時は、図と行列のどちらが分かりやすいですか。'],
  more(p){const A=matrix(p.net,false),B=times(A,A);let b=[0,1];for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++)if(B[i][j]>B[b[0]][b[1]])b=[i,j];return[{note:'重みを使わない隣接行列を2回かけると、$(i,j)$ 成分は「辺をちょうど2本通って点 $i$ から点 $j$ へ行く道すじの数」になります。',tex:`(A^2)_{${b[0]+1},${b[1]+1}}=${B[b[0]][b[1]]}`}]},
 },
 check(){const N=make('ring',7),A=matrix(N,false),B=times(A,A),n=7;let ok=true;for(let i=0;i<n;i++)for(let j=0;j<n;j++){let c=0;for(let k=0;k<n;k++)if(A[i][k]&&A[k][j])c++;ok&&=c===B[i][j]}return[['対称な行列',A.every((r,i)=>r.every((v,j)=>v===A[j][i]))],['成分の和は辺の数の2倍',A.flat().reduce((s,v)=>s+v,0)===2*N.edges.length],['2回の積は道すじの数',ok],['まちがったつながりは使わない',clean({nodes:[[0,0]],edges:[]})===undefined&&clean({nodes:[[0,0],[1,1]],edges:[[0,0,1],[1,0,2],[0,1,3]]}).edges.length===1]]}
}};
