// ホップの輪：球面 S² の1点ごとに、3次元球面 S³ の中の円（ファイバー）が1つ対応する。その円を空間へ立体射影する
export default ({TAU,PI,clamp,num,css,blend,glow,mod,rad})=>{
 // 3Dの点を画面へ写す小さなカメラ。なぞると回り、2本の指やホイールで近づく
 const camera=(a,{yaw=.5,pitch=.35,auto=.08,far=5}={})=>{const ids=new Map;let vy=0,vp=0,zoom=1,pinch=0;const o={
  step(dt){if(!ids.size){yaw+=(vy+auto)*dt;pitch=clamp(pitch+vp*dt,-1.5,1.5);vy*=Math.exp(-dt*2.2);vp*=Math.exp(-dt*2.2)}},
  down(x,y,id){ids.set(id,[x,y]);vy=vp=0;pinch=0},
  move(x,y,id){const q=ids.get(id);if(!q)return;const p=(x-q[0])*1.7,r=(y-q[1])*1.5;ids.set(id,[x,y]);if(ids.size>1){const [u,v]=[...ids.values()],d=Math.hypot(u[0]-v[0],u[1]-v[1]);if(pinch)zoom=clamp(zoom*d/pinch,.4,4);pinch=d;return}yaw+=p;pitch=clamp(pitch+r,-1.5,1.5);vy=p*7;vp=r*7},
  up(id){ids.delete(id);pinch=0},wheel(d){zoom=clamp(zoom*Math.exp(-d*.001),.4,4)},
  // 戻り値：画面の x, y、遠近の倍率、手前ほど大きい奥行き
  put([x,y,z],size=1){const c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(pitch),S=Math.sin(pitch),X=c*x+s*z,Z=c*z-s*x,Y=C*y-S*Z,Q=S*y+C*Z,k=far/Math.max(.4,far-Q)*zoom*size*Math.min(1,a.w);return[X*k,-Y*k,k,Q]}};return o};
 // S² の点（単位ベクトル、z が上）の上のファイバーの点。q はファイバーの上の角度
 const fiber=([x,y,z],q)=>{const c=Math.sqrt(Math.max(0,(1+z)/2)),s=Math.sqrt(Math.max(0,(1-z)/2)),f=Math.atan2(y,x);return[c*Math.cos(q+f),c*Math.sin(q+f),s*Math.cos(q),s*Math.sin(q)]}; // (z1,z2)
 const hopf=([a,b,c,d])=>[2*(a*c+b*d),2*(b*c-a*d),a*a+b*b-c*c-d*d];
 // z1 を α、z2 を β だけ回し、さらに (x,w) 平面で γ 回す
 const turn=([a,b,c,d],g)=>{const C=Math.cos(g),S=Math.sin(g);return[a,C*b-S*d,c,S*b+C*d]};
 const stereo=([a,b,c,d])=>{const k=1/Math.max(1e-4,1-d);return[a*k,c*k,b*k]};
 const pts=(p,n)=>{const o=[],t=rad(p.lat);if(p.base==='circle'){for(let j=0;j<p.rings;j++){const th=clamp(t+(j-(p.rings-1)/2)*rad(p.gap),.03,PI-.03);for(let i=0;i<n;i++){const f=(i/n)*p.arc*TAU+j*.3;o.push([Math.sin(th)*Math.cos(f),Math.sin(th)*Math.sin(f),Math.cos(th),j/Math.max(1,p.rings-1)*.35+i/n])}}}
  else if(p.base==='spiral'){const m=n*p.rings;for(let i=0;i<m;i++){const s=(i+.5)/m,z=1-2*s*.96-.02,f=s*TAU*(1+p.arc*5);const r=Math.sqrt(1-z*z);o.push([r*Math.cos(f),r*Math.sin(f),z,s])}}
  else{const m=n*p.rings;for(let i=0;i<m;i++){const f=i/m*TAU,w=Math.sin(f*Math.max(2,Math.round(p.arc*7)))*rad(p.gap)*1.6,th=clamp(t+w,.05,PI-.05);o.push([Math.sin(th)*Math.cos(f),Math.sin(th)*Math.sin(f),Math.cos(th),i/m])}}return o};
 // 3点を通る円（中心 o・半径 r・向き u,v）。立体射影は円を円へ写すので、ファイバーは必ずこの形になる
 const round=(A,B,C)=>{const d=(p,q)=>p.map((x,i)=>x-q[i]),dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],X=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],a=d(A,C),b=d(B,C),n=X(a,b),m=dot(n,n);if(m<1e-9)return null;const w=X(b.map((x,i)=>x*dot(a,a)-a[i]*dot(b,b)),n).map(x=>x/(2*m)),o=w.map((x,i)=>x+C[i]),r=Math.hypot(...w);if(r>60)return null;const u=d(A,o).map(x=>x/r),N=n.map(x=>x/Math.sqrt(m));return{o,r,u,v:X(N,u)}};
 // 2つの閉じた折れ線の絡み数（ガウスの積分）
 const link=(A,B)=>{let s=0;const n=A.length,m=B.length;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=A[i],b=A[(i+1)%n],c=B[j],d=B[(j+1)%m],u=b.map((x,k)=>x-a[k]),v=d.map((x,k)=>x-c[k]),r=a.map((x,k)=>(x+b[k]-c[k]-d[k])/2),L=Math.hypot(...r)**3;s+=(r[0]*(u[1]*v[2]-u[2]*v[1])+r[1]*(u[2]*v[0]-u[0]*v[2])+r[2]*(u[0]*v[1]-u[1]*v[0]))/L}return s/(4*PI)};
 return {
 hint:'なぞって回すと、からみ合う輪の奥が見えます',colors:['#ff6fb5','#ffb84a','#2de2c5','#3aa0ff','#8a6bff'],glow:.7,still:5,
 params:[
  {k:'base',ja:'球面の上の点の並べ方',type:'pick',opts:[['circle','輪'],['spiral','らせん'],['flower','花']],v:'circle',main:true},
  {k:'n',ja:'ファイバーの数（1列）',min:3,max:120,v:56,main:true,nice:[24,90]},
  {k:'rings',ja:'列の数',min:1,max:5,v:2,main:true,nice:[1,4]},
  {k:'lat',ja:'北極からの角度',unit:'°',min:5,max:175,v:82,main:true,nice:[50,120],if:p=>p.base!=='spiral'},
  {k:'gap',ja:'列の間・花びらの深さ',unit:'°',min:2,max:60,v:34,nice:[12,45],if:p=>p.base!=='spiral'},
  {k:'arc',ja:'まわる広さ・巻き数・花びらの数',min:.1,max:1,step:.01,v:.8,main:true,nice:[.4,1]},
  {k:'turn',ja:'4次元で回す速さ',min:-1,max:1,step:.05,v:.25,main:true,nice:[-.5,.5]},
  {k:'size',ja:'大きさ',min:.15,max:1,step:.01,v:.33,nice:[.26,.4]},
  {k:'thick',ja:'輪の太さ',min:.4,max:3,step:.1,v:1.2},
  {k:'map',ja:'左下の球面を見せる',type:'toggle',v:true},
 ],
 presets:[
  {ja:'一つのドーナツ',p:{base:'circle',n:90,rings:1,lat:90,arc:1,turn:.15,size:.38},colors:['#0fd4ff','#2b7bff','#5b5bff','#2be0a8','#b6f5ff']},
  {ja:'開いた三重の輪',p:{base:'circle',n:50,rings:3,lat:80,gap:36,arc:.6,turn:.2,size:.34},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'球面をめぐるらせん',p:{base:'spiral',n:60,rings:3,arc:.5,turn:.1,size:.34},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'波うつ花',p:{base:'flower',n:110,rings:2,lat:88,gap:22,arc:.7,turn:.1,size:.34},colors:['#b48cff','#7f8cff','#ff8fd8','#e6d4ff','#66e0ff']},
  {ja:'たった三つの輪',p:{base:'circle',n:3,rings:1,lat:90,arc:1,turn:.2,thick:3,size:.34}}],
 create(a){const cam=camera(a,{yaw:.4,pitch:.55,auto:.12,far:6});let ga=.3;const AM=.2;
  const box=()=>{const s=a.w<1.1?.17:.2;return{x:-a.w+s*1.3,y:a.h-s*1.3,R:s}};
  return{
  step(dt){cam.step(dt);ga+=dt*a.p.turn*.4},down:(x,y,id)=>cam.down(x,y,id),move:(x,y,id)=>cam.move(x,y,id),up:(x,y,id)=>cam.up(id),wheel:d=>cam.wheel(d),
  draw(g,t){const P=pts({...a.p,lat:a.e.lat,gap:a.e.gap,arc:a.e.arc},a.p.n),m=P.length,N=a.small?60:m>200?64:96,sz=a.e.size,far=Math.hypot(a.w,a.h)*3,dim=clamp(Math.sqrt(90/m),.4,1.3);g.globalCompositeOperation='lighter';g.lineCap='butt';const G=Math.sin(ga)*AM;
   P.forEach((b,i)=>{const c=a.c(b[3]),Q=[];const C=round(stereo(turn(fiber(b,0),G)),stereo(turn(fiber(b,2.1),G)),stereo(turn(fiber(b,4.2),G)));for(let s=0;s<=N;s++){const q=s/N*TAU,v=C?C.o.map((x,k)=>x+C.r*(C.u[k]*Math.cos(q)+C.v[k]*Math.sin(q))):stereo(turn(fiber(b,q),G));Q.push(cam.put(v.map(x=>x*sz)))}
    const w=.55+.45*Math.sin(t*.9+b[3]*TAU*2);for(let s=0;s<N;s+=4){const o=Q[s],z=Q[Math.min(N,s+2)][3];if(Math.hypot(o[0],o[1])>far)continue;const f=clamp(.5+z*.55,.1,1),l=Math.pow(.5+.5*Math.sin(s/N*TAU*2-t*1.6+i*.2),8);g.beginPath();g.moveTo(o[0],o[1]);for(let k=1;k<=4&&s+k<=N;k++)g.lineTo(Q[s+k][0],Q[s+k][1]);g.strokeStyle=css(blend(c,[255,255,255],l*.45),(.14+.56*f*f*w+.4*l*f)*dim);g.lineWidth=a.l*a.e.thick*(.5+1*f);g.stroke()}});
   if(a.p.map&&!a.small){const b=box();g.strokeStyle=css([255,255,255],.3);g.lineWidth=a.l;g.beginPath();g.arc(b.x,b.y,b.R,0,TAU);g.stroke();g.beginPath();g.ellipse(b.x,b.y,b.R,b.R*.3,0,0,TAU);g.stroke();for(const [x,y,z,u] of P){const Y=z*.954-y*.3,Z=y*.954+z*.3;glow(a.c(u))(g,b.x+x*b.R,b.y-Y*b.R,.018,Z<0?1:.35)}}},
  guide(g,label){const P=pts(a.p,a.p.n),G=Math.sin(ga)*AM,pick=[P[0],P[Math.floor(P.length/2)]],L=[];pick.forEach((b,i)=>{const c=i?'#ffd27a':'#ffffff';g.strokeStyle=c;g.lineWidth=2.6*a.g;g.beginPath();const A=[];for(let s=0;s<=120;s++){const v=stereo(turn(fiber(b,s/120*TAU),G)),q=cam.put(v.map(x=>x*a.p.size));if(s<120)A.push(v);s?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}g.stroke();L.push(A);const q=cam.put(A[20].map(x=>x*a.p.size));label('f'+i,q[0],q[1]-.05,`h^{-1}(${i?'q':'p'})`,{color:c});if(a.p.map){const m=box(),[x,y,z]=b;label('b'+i,m.x+x*m.R,m.y-(z*.954-y*.3)*m.R-.035,i?'q':'p',{color:c,size:.85})}})}
 }},
 learn:{
  about:'左下の球面 $S^2$ の点1つに、大きな絵の輪1つが対応しています。輪はどれも、4次元空間の中の3次元球面 $S^3$ にある「大円」で、私たちの空間へ立体射影しても円（または直線）のままです。どの2つの輪も、鎖のように1回だけからみ合っています。',
  tex(p){const P=pts(p,p.n),A=P[0],B=P[Math.floor(P.length/2)],F=b=>Array.from({length:160},(_,i)=>stereo(turn(fiber(b,i/160*TAU),.5))),l=P.length>1?Math.round(link(F(A),F(B))):0;return[{note:'3次元球面',tex:'S^3=\\{(z_1,z_2)\\in\\mathbb C^2\\mid |z_1|^2+|z_2|^2=1\\}'},{note:'ホップ写像',tex:'h(z_1,z_2)=\\bigl(2z_1\\bar z_2,\\ |z_1|^2-|z_2|^2\\bigr)\\in S^2'},{note:'1つの点の上にある全部（ファイバー）は円',tex:'h^{-1}(p)=\\{(e^{it}z_1,e^{it}z_2)\\mid t\\in\\mathbb R\\}\\cong S^1'},{note:`今えがいている輪は ${P.length} 個。まなびの白と黄の輪の絡み数（ガウスの積分で計算）`,tex:`\\operatorname{lk}=\\dfrac{1}{4\\pi}\\oint\\!\\oint\\dfrac{(\\boldsymbol r_1-\\boldsymbol r_2)\\cdot(d\\boldsymbol r_1\\times d\\boldsymbol r_2)}{|\\boldsymbol r_1-\\boldsymbol r_2|^3}=${l}`},{note:'ホップ不変量が1なので、この写像は1点に縮められない',tex:'\\pi_3(S^2)\\cong\\mathbb Z\\ni[h]'}]},
  ask:['球面の点を、北極からの角度が同じ輪に並べると、ファイバーはドーナツの形になります。なぜですか。','$S^3$ が $S^2\\times S^1$ と同じ形なら、2つのファイバーの絡み数はいくつになるはずでしょう。','「4次元で回す」で、1つの輪がまっすぐな線になる瞬間があります。その輪は、$S^3$ のどんな点を通っていますか。'],
 },
 check(){const P=pts({base:'spiral',rings:1,arc:.4,lat:80,gap:20},12),F=(b,g=.5)=>Array.from({length:300},(_,i)=>stereo(turn(fiber(b,i/300*TAU),g)));return[['ファイバーは円に写る',P.every(b=>{const Q=F(b,.3),C=round(Q[0],Q[100],Q[200]);return Q.every(q=>Math.abs(Math.hypot(...q.map((x,i)=>x-C.o[i]))-C.r)<1e-4*Math.max(1,C.r))})],['ファイバーの点はもとの点へ写る',P.every(b=>[0,1,2.5].every(q=>hopf(fiber(b,q)).every((x,i)=>Math.abs(x-b[i])<1e-9)))],['S³ の上にある',P.every(b=>Math.abs(Math.hypot(...turn(fiber(b,1.2),.7))-1)<1e-12)],['どの2つも絡み数1',[[0,5],[3,9],[1,11]].every(([i,j])=>Math.abs(Math.abs(link(F(P[i]),F(P[j])))-1)<.02)]]}
}};
