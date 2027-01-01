// ケイリーの庭：有限群の元を空間の点に、生成元をかけることを光の橋にして描く。群は回転の群として作り、元 g の場所を g·v とする
export default ({TAU,PI,clamp,num,css,blend,glow,mod,lcm})=>{
 // 3Dの点を画面へ写す小さなカメラ。なぞると回り、2本の指やホイールで近づく
 const camera=(a,{yaw=.5,pitch=.35,auto=.08,far=5}={})=>{const ids=new Map;let vy=0,vp=0,zoom=1,pinch=0;const o={
  step(dt){if(!ids.size){yaw+=(vy+auto)*dt;pitch=clamp(pitch+vp*dt,-1.5,1.5);vy*=Math.exp(-dt*2.2);vp*=Math.exp(-dt*2.2)}},
  down(x,y,id){ids.set(id,[x,y]);vy=vp=0;pinch=0},
  move(x,y,id){const q=ids.get(id);if(!q)return;const p=(x-q[0])*1.7,r=(y-q[1])*1.5;ids.set(id,[x,y]);if(ids.size>1){const [u,v]=[...ids.values()],d=Math.hypot(u[0]-v[0],u[1]-v[1]);if(pinch)zoom=clamp(zoom*d/pinch,.4,4);pinch=d;return}yaw+=p;pitch=clamp(pitch+r,-1.5,1.5);vy=p*7;vp=r*7},
  up(id){ids.delete(id);pinch=0},wheel(d){zoom=clamp(zoom*Math.exp(-d*.001),.4,4)},
  // 戻り値：画面の x, y、遠近の倍率、手前ほど大きい奥行き
  put([x,y,z],size=1){const c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(pitch),S=Math.sin(pitch),X=c*x+s*z,Z=c*z-s*x,Y=C*y-S*Z,Q=S*y+C*Z,k=far/Math.max(.4,far-Q)*zoom*size*Math.min(1,a.w);return[X*k,-Y*k,k,Q]}};return o};
 const F=(1+Math.sqrt(5))/2,rot=([x,y,z],q)=>{const r=Math.hypot(x,y,z);x/=r;y/=r;z/=r;const c=Math.cos(q),s=Math.sin(q),k=1-c;return[c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k]};
 const mul=(A,B)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o.push(A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j]);return o},ap=(A,v)=>[0,1,2].map(i=>A[i*3]*v[0]+A[i*3+1]*v[1]+A[i*3+2]*v[2]),key=A=>A.map(x=>Math.round(x*1e3)+0).join();
 const I=[1,0,0,0,1,0,0,0,1],Z=[0,0,1];
 // s・t は生成元、os・ot はその位数。torus は2つの巡回群の直積
 const GR={a4:{n:12,name:'A_4',s:rot(Z,PI),t:rot([1,1,1],TAU/3)},s4:{n:24,name:'S_4',s:rot(Z,PI/2),t:rot([1,1,1],TAU/3)},a5:{n:60,name:'A_5',s:rot(Z,PI),t:rot([0,1,F],TAU/5)},d:{n:24,name:'D_{12}',s:rot(Z,TAU/12),t:rot([1,0,0],PI)},c:{n:120,name:'C_{12}\\times C_{10}',torus:[12,10]}};
 const memo=new Map,group=k=>{if(memo.has(k))return memo.get(k);const d=GR[k];let o;if(d.torus){const [m,n]=d.torus,N=m*n;o={n:N,el:Array.from({length:N},(_,i)=>[i%m,Math.floor(i/m)]),S:Array.from({length:N},(_,i)=>Math.floor(i/m)*m+(i%m+1)%m),T:Array.from({length:N},(_,i)=>(Math.floor(i/m)+1)%n*m+i%m)}}
  else{const el=[I],ix=new Map([[key(I),0]]),S=[],T=[];for(let i=0;i<el.length;i++)for(const [g,to] of[[d.s,S],[d.t,T]]){const q=mul(el[i],g),s=key(q);if(!ix.has(s)){ix.set(s,el.length);el.push(q)}to[i]=ix.get(s)}o={n:el.length,el,S,T}}
  const inv=P=>{const q=[];P.forEach((x,i)=>q[x]=i);return q};o.Si=inv(o.S);o.Ti=inv(o.T);const ord=P=>{let i=P[0],n=1;while(i){i=P[i];n++}return n};o.os=ord(o.S);o.ot=ord(o.T);let st=0;{let i=o.T[o.S[0]];st=1;while(i){i=o.T[o.S[i]];st++}}o.ost=st;
  // 左剰余類 gH（右から h をかけ続けて回る組）
  const cos=step=>{const c=Array(o.n).fill(-1);let m=0;for(let i=0;i<o.n;i++)if(c[i]<0){let j=i;do{c[j]=m;j=step(j)}while(j!==i);m++}return{c,m}};o.cos={s:cos(i=>o.S[i]),t:cos(i=>o.T[i]),st:cos(i=>o.T[o.S[i]])};
  o.dist=from=>{const d=Array(o.n).fill(-1);d[from]=0;const q=[from];for(let h=0;h<q.length;h++)for(const P of[o.S,o.T,o.Si,o.Ti]){const j=P[q[h]];if(d[j]<0){d[j]=d[q[h]]+1;q.push(j)}}return d};memo.set(k,o);return o};
 return {
 hint:'星をおすと、そこから光が橋をわたって広がります',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.8,still:5,
 params:[
  {k:'g',ja:'群',type:'pick',opts:[['a4','$A_4$'],['s4','$S_4$'],['a5','$A_5$'],['d','$D_{12}$'],['c','$C_{12}\\times C_{10}$']],v:'a5',main:true},
  {k:'u',ja:'星の位置（まわり）',min:0,max:1,step:.01,v:.34,main:true,nice:[.1,.9]},
  {k:'w',ja:'星の位置（高さ）',min:0,max:1,step:.01,v:.42,main:true,nice:[.15,.85]},
  {k:'sub',ja:'色分けに使う部分群 H',type:'pick',opts:[['s','$\\langle s\\rangle$'],['t','$\\langle t\\rangle$'],['st','$\\langle st\\rangle$'],['d','なし（近さ）']],v:'t',main:true},
  {k:'bow',ja:'橋のふくらみ',min:-.8,max:1.2,step:.05,v:.35,main:true,nice:[-.3,.8]},
  {k:'face',ja:'剰余類の花びら',min:0,max:1,step:.05,v:.5,main:true},
  {k:'pace',ja:'光の広がる速さ',min:0,max:3,step:.1,v:1.2,nice:[.6,2]},
  {k:'thick',ja:'橋の太さ',min:.4,max:3,step:.1,v:1.3,nice:[.8,2]},
  {k:'thread',ja:'橋の糸の数',min:1,max:7,v:3,nice:[2,5]},
 ],
 presets:[
  {ja:'時計の輪 D₁₂',p:{g:'d',u:.2,w:.3,sub:'s',bow:.6,thread:5},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'立方体の回転 S₄',p:{g:'s4',u:.22,w:.62,sub:'t',bow:.2,thread:4,face:.9},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'二つの輪の積',p:{g:'c',sub:'s',bow:0,u:.5,w:.5,face:.3,thread:2},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'鋭い星 A₅',p:{g:'a5',u:.1,w:.8,sub:'st',bow:-.6,thread:3,face:.25},colors:['#ffffff','#cfe4f2','#8fb7ff','#b48cff','#ff8fd8']},
  {ja:'十二の灯 A₄',p:{g:'a4',u:.6,w:.35,sub:'t',bow:.9,thread:7,face:.7},colors:['#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff']}],
 create(a){const cam=camera(a,{pitch:.45,auto:.14});let wave=0,from=0,hit=[];
  const base=()=>{const q=a.e.u*PI*.5+.02,z=clamp(a.e.w*.96+.02),r=Math.sqrt(1-z*z);return[Math.cos(q)*r,Math.sin(q)*r,z]};
  const place=(G,v)=>GR[a.p.g].torus?G.el.map(([i,j])=>{const [m,n]=GR[a.p.g].torus,p=i/m*TAU+a.e.u*2,q=j/n*TAU+a.e.w*TAU,r=.36+.22*a.e.w;return[Math.cos(p)*(.78+r*Math.cos(q)),r*Math.sin(q),Math.sin(p)*(.78+r*Math.cos(q))]}):G.el.map(A=>ap(A,v));
  return{
  step(dt){cam.step(dt);wave+=dt*a.p.pace},changed(){},
  down(x,y,id){cam.down(x,y,id);let b=-1,d=.09;hit.forEach((q,i)=>{const e=Math.hypot(q[0]-x,q[1]-y)-(q[3]*.01);if(e<d){d=e;b=i}});if(b>=0){from=b;wave=0}},move:(x,y,id)=>cam.move(x,y,id),up:(x,y,id)=>cam.up(id),wheel:d=>cam.wheel(d),
  draw(g,t){const G=group(a.p.g);if(from>=G.n)from=0;const P=place(G,base()),sz=.84,D=G.dist(from),far=Math.max(...D),C=a.p.sub==='d'?{c:D,m:far+1}:G.cos[a.p.sub],col=i=>a.c(C.c[i]/C.m*(C.m>5?1:.999)),th=Math.round(a.e.thread)*(G.n<30?2:1),N=G.n<30?20:12;hit=P.map(p=>cam.put(p,sz));g.globalCompositeOperation='lighter';
   const cyc=far+2.5,lit=d=>{const x=mod(wave-d,cyc);return Math.exp(-x*1.5)};
   // 剰余類ごとに、元を結んだ花びら
   if(a.e.face>.01&&a.p.sub!=='d'){const seen=new Set,nx=a.p.sub==='s'?i=>G.S[i]:a.p.sub==='t'?i=>G.T[i]:i=>G.T[G.S[i]];for(let i=0;i<G.n;i++){if(seen.has(C.c[i]))continue;seen.add(C.c[i]);const L=[];let j=i;do{L.push(hit[j]);j=nx(j)}while(j!==i);if(L.length<3)continue;const z=L.reduce((s,q)=>s+q[3],0)/L.length;g.beginPath();L.forEach((q,k)=>k?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fillStyle=css(col(i),a.e.face*clamp(.16+.14*z,.03,.4)*(G.n<30?1.8:.8));g.fill()}}
   const bridge=(i,j,k)=>{const A=P[i],B=P[j],m=A.map((x,q)=>(x+B[q])/2),L=Math.hypot(...A.map((x,q)=>x-B[q])),r=Math.hypot(...m)||1,tor=!!GR[a.p.g].torus,c0=col(i),c1=col(j),f=lit(D[i]+.5*(D[j]-D[i]));
     const side=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],sl=Math.hypot(...side)||1;
     for(let h=0;h<th;h++){const o=th>1?h/(th-1)*2-1:0,up=tor?0:a.e.bow*L*(.75+.25*Math.abs(o)),M=m.map((x,q)=>x*(1+up/r)+side[q]/sl*o*L*.16);let z=0;g.beginPath();for(let s=0;s<=N;s++){const u=s/N,V=A.map((x,q)=>x*(1-u)**2+2*M[q]*u*(1-u)+B[q]*u*u),q=cam.put(V,sz);z+=q[3]/(N+1);s?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}const b=clamp(.34+.3*z,.07,.8);g.strokeStyle=css(blend(blend(c0,c1,.5),[255,255,255],f*.7),(b*(k?.75:1)+f*.8)*(th>3?.75:.85));g.lineWidth=a.l*a.e.thick*(.7+.35*(z+1))*(h===(th>>1)?1:.6);if(k)g.setLineDash([a.l*8,a.l*5]);g.stroke();g.setLineDash([])}
     // 橋をわたる光。生成元をかける向きへ進む
     const u=mod(t*.35+i*.137,1),V=A.map((x,q)=>x*(1-u)**2+2*(m[q]*(1+(tor?0:a.e.bow*L*.75)/r))*u*(1-u)+B[q]*u*u),q=cam.put(V,sz);glow(c1)(g,q[0],q[1],.022*q[2]/.84,.5+f*.5)};
   for(let i=0;i<G.n;i++){if(G.os>2||i<G.S[i])bridge(i,G.S[i],0);if(G.ot>2||i<G.T[i])bridge(i,G.T[i],1)}
   hit.forEach((q,i)=>{const f=lit(D[i]),b=clamp(.55+.35*q[3],.2,1);glow(col(i))(g,q[0],q[1],(.055+.05*f)*q[2]/.84,b+f);if(i===from)glow([255,255,255])(g,q[0],q[1],.13,.9)})},
  guide(g,label){const G=group(a.p.g);if(!hit.length||from>=G.n)return;const e=hit[from],s=hit[G.S[from]],t=hit[G.T[from]],r=hit[G.T[G.S[from]]];label('e',e[0],e[1]-.08,'e',{color:'#ffd27a',size:1.2});if(s)label('s',s[0],s[1]-.07,'s');if(t)label('t',t[0],t[1]+.07,'t');if(r)label('st',r[0],r[1]-.07,'st')}
 }},
 learn:{
  about:'星が群の元、実線の橋が「右から $s$ をかける」、点線の橋が「右から $t$ をかける」です。おした星を単位元 $e$ と見て、光は必要な橋の数が少ない順にとどきます。同じ色の星は、同じ剰余類 $gH$ に入っています。',
  tex(p){const G=group(p.g),d=GR[p.g],h={s:G.os,t:G.ot,st:G.ost}[p.sub],rel=d.torus?`\\langle s,t\\mid s^{12}=t^{10}=e,\\ st=ts\\rangle`:`\\langle s,t\\mid s^{${G.os}}=t^{${G.ot}}=(st)^{${G.ost}}=e\\rangle`,o=[{note:'群と、その表し方（生成元と関係式）',tex:`${d.name}=${rel}`},{note:'元の数',tex:`|G|=${G.n}`}];if(h)o.push({note:'ラグランジュの定理（剰余類はどれも同じ大きさ）',tex:`|G|=[G:H]\\cdot|H|,\\quad ${G.n}=${G.n/h}\\times ${h}`});o.push({note:'いちばん遠い元までの橋の数（直径）',tex:`\\operatorname{diam}=${Math.max(...G.dist(0))}`});if(p.g==='a5')o.push({note:'$A_5$ は単純群（自分と $\\{e\\}$ のほかに正規部分群がない）',tex:'N\\trianglelefteq A_5\\ \\Rightarrow\\ N=\\{e\\}\\ \\text{or}\\ A_5'});return o},
  table(p){const G=group(p.g),D=G.dist(0),m=Math.max(...D);return{head:['橋の数','とどく星の数'],rows:Array.from({length:m+1},(_,i)=>[i,D.filter(x=>x===i).length])}},
  ask:['$s$ と $t$ をかける順番を変えると、同じ星に着きますか。着く群はどれですか。','H を変えて、色の数と1色あたりの星の数をかけてください。いつも同じ数になるのはなぜですか。','どの星をえらんでも、光の広がり方が同じに見えます。「左からかける」動きがどの橋もこわさないことから説明できますか。'],
 },
 check(){const o=Object.keys(GR).map(k=>[GR[k].name+' の位数',group(k).n===GR[k].n]);const G=group('a5');return[...o,['A5 の関係式 (2,5,3)',G.os===2&&G.ot===5&&G.ost===3],['S4 の関係式',group('s4').os===4&&group('s4').ot===3],['ラグランジュ',Object.keys(GR).every(k=>{const H=group(k);return H.cos.s.m*H.os===H.n&&H.cos.t.m*H.ot===H.n&&H.cos.st.m*H.ost===H.n})]]}
}};
