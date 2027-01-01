// ガロアの組みひも：方程式の係数 t を平面の輪にそって1周させ、解の動きを組みひもにする。1周で起こる解の入れかえ（モノドロミー）が、ガロア群の元になる
export default ({TAU,PI,clamp,num,css,blend,glow,mod})=>{
 // 3Dの点を画面へ写す小さなカメラ。なぞると回り、2本の指やホイールで近づく
 const camera=(a,{yaw=.5,pitch=.35,auto=.08,far=5}={})=>{const ids=new Map;let vy=0,vp=0,zoom=1,pinch=0;const o={
  step(dt){if(!ids.size){yaw+=(vy+auto)*dt;pitch=clamp(pitch+vp*dt,-1.5,1.5);vy*=Math.exp(-dt*2.2);vp*=Math.exp(-dt*2.2)}},
  down(x,y,id){ids.set(id,[x,y]);vy=vp=0;pinch=0},
  move(x,y,id){const q=ids.get(id);if(!q)return;const p=(x-q[0])*1.7,r=(y-q[1])*1.5;ids.set(id,[x,y]);if(ids.size>1){const [u,v]=[...ids.values()],d=Math.hypot(u[0]-v[0],u[1]-v[1]);if(pinch)zoom=clamp(zoom*d/pinch,.4,4);pinch=d;return}yaw+=p;pitch=clamp(pitch+r,-1.5,1.5);vy=p*7;vp=r*7},
  up(id){ids.delete(id);pinch=0},wheel(d){zoom=clamp(zoom*Math.exp(-d*.001),.4,4)},
  // 戻り値：画面の x, y、遠近の倍率、手前ほど大きい奥行き
  put([x,y,z],size=1){const c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(pitch),S=Math.sin(pitch),X=c*x+s*z,Z=c*z-s*x,Y=C*y-S*Z,Q=S*y+C*Z,k=far/Math.max(.4,far-Q)*zoom*size*Math.min(1,a.w);return[X*k,-Y*k,k,Q]}};return o};
 const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],div=(a,b)=>{const d=b[0]**2+b[1]**2||1e-30;return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]};
 const cheb=n=>{let a=[1],b=[0,1];for(let i=2;i<=n;i++){const c=Array(i+1).fill(0);b.forEach((v,j)=>c[j+1]+=2*v);a.forEach((v,j)=>c[j]-=v);a=b;b=c}return n?b:a};
 // 族：多項式 P(z) の係数（実数、低い次数から）、分岐点（重解になる t）、まわりの大きさ
 const FAM={s:n=>{const c=Array(n+1).fill(0);c[n]=1;c[1]=-1;const r=(1-1/n)*Math.pow(n,-1/(n-1));return{c,br:Array.from({length:n-1},(_,i)=>{const q=i/(n-1)*TAU;return[-r*Math.cos(q),-r*Math.sin(q)]}),sc:1}},c:n=>{const c=Array(n+1).fill(0);c[n]=1;return{c,br:[[0,0]],sc:1}},d:n=>({c:cheb(n),br:n===2?[[-1,0]]:[[1,0],[-1,0]],sc:1})};
 const ev=(c,z)=>{let s=[0,0];for(let i=c.length-1;i>=0;i--){s=mul(s,z);s[0]+=c[i]}return s};
 const solve=(c,t,z0)=>{const n=c.length-1,L=c[n],z=z0?z0.map(v=>[...v]):Array.from({length:n},(_,i)=>{const q=i/n*TAU+.4;return[1.2*Math.cos(q)+.01,1.2*Math.sin(q)]});for(let k=0;k<(z0?14:200);k++){let m=0;for(let i=0;i<n;i++){const v=ev(c,z[i]);let p=[v[0]-t[0],v[1]-t[1]];p=[p[0]/L,p[1]/L];let d=[1,0];for(let j=0;j<n;j++)if(j!==i)d=mul(d,[z[i][0]-z[j][0],z[i][1]-z[j][1]]);const s=div(p,d);z[i][0]-=s[0];z[i][1]-=s[1];m=Math.max(m,Math.hypot(...s))}if(m<1e-12)break}return z};
 // 輪を1周する間の解の道と、最後の入れかえ。解が速く動く所は細かく刻む
 const loop=(F,cx,cy,r,M=144)=>{const at=u=>[cx+r*Math.cos(u*TAU),cy+r*Math.sin(u*TAU)];let z=solve(F.c,at(0));const W=[z];for(let i=1;i<=M;i++){const sub=8;for(let s=1;s<=sub;s++){const nz=solve(F.c,at((i-1+s/sub)/M),z);
    // 番号が入れかわらないように、近い解どうしを結ぶ
    const used=new Set;z=z.map(p=>{let b=0,d=1e9;nz.forEach((q,j)=>{if(used.has(j))return;const e=Math.hypot(p[0]-q[0],p[1]-q[1]);if(e<d){d=e;b=j}});used.add(b);return nz[b]})}W.push(z)}
  const perm=z.map(p=>{let b=0,d=1e9;W[0].forEach((q,j)=>{const e=Math.hypot(p[0]-q[0],p[1]-q[1]);if(e<d){d=e;b=j}});return b});return{W,perm}};
 const cycles=p=>{const s=new Set,o=[];p.forEach((_,i)=>{if(s.has(i))return;const c=[];let j=i;while(!s.has(j)){s.add(j);c.push(j);j=p[j]}o.push(c)});return o};
 const spanned=G=>{const k=p=>p.join(),n=G[0].length,S=new Map([[k([...Array(n).keys()]),[...Array(n).keys()]]]),q=[...S.values()];for(let i=0;i<q.length&&q.length<6000;i++)for(const g of G){const r=q[i].map(x=>g[x]);if(!S.has(k(r))){S.set(k(r),r);q.push(r)}}return q.length};
 const fact=n=>n<2?1:n*fact(n-1),name={s:n=>[`S_{${n}}`,fact(n)],c:n=>[`C_{${n}}`,n],d:n=>[`D_{${n}}`,2*n]};
 const eqn=(f,n)=>f==='s'?`z^{${n}}-z=t`:f==='c'?`z^{${n}}=t`:`${cheb(n).map((c,i)=>[c,i]).filter(x=>x[0]).reverse().map(([c,i],j)=>`${c<0?'-':j?'+':''}${Math.abs(c)===1&&i?'':Math.abs(c)}${i?i===1?'z':`z^{${i}}`:''}`).join('')}=t`;
 const cyc=p=>cycles(p).filter(c=>c.length>1).map(c=>`(${c.map(x=>x+1).join('\\,')})`).join('')||'e';
 return {
 hint:'左下の輪をひっぱると、ひもの組み方が変わります',colors:['#ff6fb5','#ffd28a','#2de2c5','#3aa0ff','#8a6bff'],glow:.75,still:5,
 params:[
  {k:'fam',ja:'方程式の族',type:'pick',opts:[['s','$z^n-z=t$'],['c','$z^n=t$'],['d','$T_n(z)=t$']],v:'s',main:true},
  {k:'n',ja:'次数',tex:'n',min:2,max:7,v:5,main:true,nice:[3,6]},
  {k:'cx',ja:'輪の中心（実部）',min:-1.5,max:1.5,step:.01,v:.3,main:true,nice:[-.6,.6]},
  {k:'cy',ja:'輪の中心（虚部）',min:-1.5,max:1.5,step:.01,v:.25,main:true,nice:[-.6,.6]},
  {k:'r',ja:'輪の半径',min:.05,max:2,step:.01,v:.62,main:true,nice:[.25,1.1]},
  {k:'form',ja:'見え方',type:'pick',opts:[['ring','閉じたひも（輪）'],['pole','まっすぐなひも（柱）']],v:'ring',main:true},
  {k:'thread',ja:'1本の中の糸の数',min:1,max:12,v:9,nice:[6,11]},
  {k:'thick',ja:'ひもの太さ',min:.01,max:.16,step:.005,v:.09,nice:[.05,.12]},
  {k:'rib',ja:'解を結ぶ輪の数',min:0,max:72,step:4,v:36,main:true,nice:[16,60]},
  {k:'wide',ja:'解の広がり',min:.2,max:.7,step:.01,v:.4,nice:[.3,.5]},
  {k:'map',ja:'左下の地図を見せる',type:'toggle',v:true},
 ],
 presets:[
  {ja:'全部つながる一本の輪',p:{fam:'s',n:5,cx:0,cy:0,r:.9},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'二本だけが入れかわる',p:{fam:'s',n:6,cx:.58,cy:0,r:.3,form:'pole'},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#ffffff']},
  {ja:'トーラス結び目 z⁷=t',p:{fam:'c',n:7,cx:0,cy:0,r:1,wide:.42,thick:.05},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'正多角形の折り返し',p:{fam:'d',n:6,cx:1,cy:0,r:.8,wide:.5},colors:['#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff']},
  {ja:'二つの分岐点をまわる',p:{fam:'d',n:5,cx:0,cy:0,r:1.3,form:'pole',thread:10}}],
 create(a){const cam=camera(a,{pitch:.75,auto:.12});let turn=0,py=null,key='',L=null;
  const build=()=>{const p=a.p,k=[p.fam,p.n,p.cx,p.cy,p.r].join();if(k!==key){key=k;L=loop(FAM[p.fam](p.n),p.cx,p.cy,p.r);L.cyc=cycles(L.perm);L.of=[];L.cyc.forEach((c,i)=>c.forEach(x=>L.of[x]=i));L.max=Math.max(...L.W.flat().map(z=>Math.hypot(...z)),.3)}return L};
  // 地図：t の平面。1目もりの大きさと中心
  const box=()=>{const s=a.w<1.1?.2:.24;return{s:s/1.6,x:-a.w+s*1.15,y:a.h-s*1.15,R:s}};
  return{
  step(dt){cam.step(dt)},down:(x,y,id)=>{py=y;cam.down(x,y,id)},move:(x,y,id)=>{turn+=(y-py)*1.5;py=y;cam.move(x,y,id)},up:(x,y,id)=>cam.up(id),wheel:d=>cam.wheel(d),
  handles(){if(!a.p.map)return[];const b=box(),p=a.p;return[{id:'c',x:b.x+p.cx*b.s,y:b.y-p.cy*b.s,move(x,y){a.set('cx',clamp((x-b.x)/b.s,-1.5,1.5));a.set('cy',clamp(-(y-b.y)/b.s,-1.5,1.5))}},{id:'r',x:b.x+(p.cx+p.r)*b.s,y:b.y-p.cy*b.s,move(x,y){a.set('r',clamp(Math.hypot((x-b.x)/b.s-a.p.cx,-(y-b.y)/b.s-a.p.cy),.05,2))}}]},
  draw(g,t){const L=build(),n=a.p.n,M=L.W.length-1,ring=a.p.form==='ring',wd=a.e.wide/L.max,th=Math.round(a.e.thread),tk=a.e.thick,now=mod(t*.07,1);g.globalCompositeOperation='lighter';
   let roll=t*.16+turn,cr=Math.cos(roll),sr=Math.sin(roll),wideS=a.w>=a.h,len=Math.max(a.w,a.h)*1.08,laps=3;
   const put=P=>{if(ring)return cam.put(P,.84);const k=3/(3-P[2]);return wideS?[P[0]*k,-P[1]*k,k,P[2]]:[P[1]*k,P[0]*k,k,P[2]]};
   const at=(z,u,ox,oy)=>{const x=z[0]*wd+ox,y=z[1]*wd+oy;if(ring){const q=u*TAU,R=.72;return[Math.cos(q)*(R+x),y,Math.sin(q)*(R+x)]}const X=x*1.5,Y=y*1.5;return[(u*2-1)*len/laps,X*cr-Y*sr,X*sr+Y*cr]};
   const shift=k=>ring?0:(k-1)*2*len/laps,lapN=ring?[0]:[0,1,2],mv=(P,k)=>{P[0]+=shift(k);return P};
   // 同じ t での解を結ぶ輪
   const R=Math.round(a.e.rib);for(const l of lapN)for(let k=0;k<R;k++){const s=Math.round(k/R*M)%M,o=[...L.W[s].keys()].sort((i,j)=>Math.atan2(L.W[s][i][1],L.W[s][i][0])-Math.atan2(L.W[s][j][1],L.W[s][j][0])).map(i=>put(mv(at(L.W[s][i],s/M,0,0),l))),f=Math.exp(-mod(now-s/M,1)*7),z=o.reduce((q,v)=>q+v[3],0)/o.length;g.beginPath();o.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath();const c=a.c(s/M);g.fillStyle=css(c,(.04+.12*f)*clamp(.6+z*.5,.2,1));g.fill();g.strokeStyle=css(c,(.16+.6*f)*clamp(.6+z*.5,.2,1));g.lineWidth=a.l;g.stroke()}
   g.lineCap='butt';const st=2;
   const who=[[...Array(n).keys()]];for(let l=1;l<3;l++){who[l]=[];L.perm.forEach((j,i)=>who[l][j]=who[l-1][i])}
   for(const l of lapN)for(let i=0;i<n;i++){const id=who[l][i],c=a.c(L.of[i]/Math.max(1,L.cyc.length)+(L.cyc[L.of[i]].indexOf(id))*.5/n/Math.max(1,L.cyc.length));
    for(let h=0;h<th;h++){const base=h/th*TAU;let o=null,z0=0;for(let s=0;s<=M;s+=st){const u=s/M,q=base+u*TAU*3,rr=th>1?tk*.5:0,P=put(mv(at(L.W[s][i],u,Math.cos(q)*rr,Math.sin(q)*rr),l));if(o){const f=Math.pow(1-mod(now-u+L.cyc[L.of[i]].indexOf(i)*0,1),14),z=(P[3]+z0)/2,b=clamp(.34+.42*z,.06,.85);g.beginPath();g.moveTo(o[0],o[1]);g.lineTo(P[0],P[1]);g.strokeStyle=css(blend(c,[255,255,255],clamp(f*.8+.15*Math.cos(q))),b*(.75+.25*Math.cos(q*2))+f*.5);g.lineWidth=a.l*(1+.9*clamp(z+.5))*1.3;g.stroke()}o=P;z0=P[3]}}
    // 今の t での解
    const k=now*M,s=Math.min(M-1,Math.floor(k)),v=L.W[s][i].map((x,j)=>x+(L.W[s+1][i][j]-x)*(k-s)),P=put(mv(at(v,now,0,0),l));glow(c)(g,P[0],P[1],.1,1)}
   if(a.p.map&&!a.small){const b=box(),p=a.p,F=FAM[p.fam](p.n);g.strokeStyle=css([255,255,255],.25);g.lineWidth=a.l;g.beginPath();g.arc(b.x,b.y,b.R,0,TAU);g.stroke();for(const [x,y] of F.br){const inn=Math.hypot(x-p.cx,y-p.cy)<p.r;glow(inn?[255,210,122]:[150,170,200])(g,b.x+x*b.s,b.y-y*b.s,.05,1)}g.strokeStyle=css([255,255,255],.9);g.lineWidth=a.l*1.5;g.beginPath();g.arc(b.x+p.cx*b.s,b.y-p.cy*b.s,p.r*b.s,0,TAU);g.stroke();glow([255,255,255])(g,b.x+(p.cx+p.r*Math.cos(now*TAU))*b.s,b.y-(p.cy+p.r*Math.sin(now*TAU))*b.s,.05,1)}},
  facts(){const L=build(),F=FAM[a.p.fam](a.p.n);return{perm:L.perm,near:Math.min(...F.br.map(b=>Math.abs(Math.hypot(b[0]-a.p.cx,b[1]-a.p.cy)-a.p.r)))}},
  guide(g,label){const L=build(),M=L.W.length-1,wd=a.e.wide/L.max,ring=a.p.form==='ring';L.W[0].forEach((z,i)=>{if(!ring)return;const x=z[0]*wd,y=z[1]*wd,P=cam.put([.72+x,y,0],.84);label('z'+i,P[0],P[1]+.05,`z_${i+1}`,{size:.9})});if(a.p.map){const b=box();label('t',b.x,b.y-b.R-.05,'t\\text{ の平面}',{size:.8,color:'#ffd27a'})}}
 }},
 learn:{
  about:'方程式の右辺 $t$ を、左下の地図の輪にそって1周させます。$t$ は元の値に戻りますが、解は入れかわっていることがあります。ひもの色は、つながって1本になる組ごとに分けています。明るい点は、解が重なる $t$（分岐点）です。',
  tex(p,f){const n=p.n,G=n===2?['C_{2}',2]:name[p.fam](n),F=FAM[p.fam](n),inn=F.br.filter(b=>Math.hypot(b[0]-p.cx,b[1]-p.cy)<p.r).length,o=[{note:'方程式',tex:eqn(p.fam,n)},{note:'解が重なる所（判別式が0になる $t$）',tex:p.fam==='s'?`P'(z)=${n}z^{${n-1}}-1=0\\ \\Rightarrow\\ ${n-1}\\text{個の分岐点}`:p.fam==='c'?'t=0':`t=\\pm1\\quad(T_n(\\cos\\theta)=\\cos n\\theta)`},{note:'輪の中にある分岐点の数',tex:`${inn}`}];
   if(f.perm)o.push(f.near<.012?{note:'輪が分岐点に近すぎて、入れかえを決められません',tex:'\\text{—}'}:{note:'1周で起こる解の入れかえ（巡回置換の積）',tex:`\\sigma=${cyc(f.perm)}`});o.push({note:'すべての輪でできる入れかえを集めた群（$\\mathbb C(t)$ 上のガロア群）',tex:`\\operatorname{Gal}\\cong ${G[0]},\\quad |${G[0]}|=${G[1]}`});if(p.fam==='s'&&n>=5)o.push({note:`$S_{${n}}$ は可解群でない（$A_{${n}}$ が単純群）ので、解の公式（四則と累乗根だけの式）は作れない`,tex:`S_{${n}}\\triangleright A_{${n}}\\triangleright\\{e\\}`});else o.push({note:'可解群なので、累乗根で解ける',tex:p.fam==='c'?`z=\\sqrt[${n}]{t}`:p.fam==='d'?`z=\\tfrac12\\left(\\sqrt[${n}]{t+\\sqrt{t^2-1}}+\\sqrt[${n}]{t-\\sqrt{t^2-1}}\\right)`:`S_{${n}}\\ \\text{は可解}`});return o},
  ask:['輪の中の分岐点を1つだけにすると、何本のひもが入れかわりますか。0個ならどうなりますか。','$z^n=t$ では、輪が原点を囲むといつも全部のひもが1本につながります。$z=\\sqrt[n]{r}\\,e^{i\\theta/n}$ から説明してください。','$S_5$ の族では、輪を動かすだけで、どんな2本の入れかえも作れますか。作れれば、どんな並べかえも作れることになります。'],
 },
 check(){const gens=(f,n)=>{const F=FAM[f](n),o=[];for(const [i,b] of F.br.entries()){const d=F.br.length>1?Math.min(...F.br.filter((_,j)=>j!==i).map(c=>Math.hypot(c[0]-b[0],c[1]-b[1])))*.45:.5,th=Math.atan2(b[1],b[0]);
   // 原点から分岐点の手前まで行き、まわって戻る道で、同じ番号づけのまま入れかえを求める
   let z=solve(F.c,[0.013,0.007]);const z0=z,go=(A,B,N=300)=>{for(let k=1;k<=N;k++){const nz=solve(F.c,[A[0]+(B[0]-A[0])*k/N,A[1]+(B[1]-A[1])*k/N],z);z=z.map(p=>nz.reduce((m,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<Math.hypot(p[0]-m[0],p[1]-m[1])?q:m))}};if(f==='c'){for(let k=0;k<64;k++)go([.5*Math.cos(k/64*TAU),.5*Math.sin(k/64*TAU)],[.5*Math.cos((k+1)/64*TAU),.5*Math.sin((k+1)/64*TAU)],6);}
   const S=f==='c'?null:[b[0]-d*Math.cos(th),b[1]-d*Math.sin(th)];if(S){go([.013,.007],S);for(let k=0;k<64;k++)go([b[0]-d*Math.cos(th+k/64*TAU),b[1]-d*Math.sin(th+k/64*TAU)],[b[0]-d*Math.cos(th+(k+1)/64*TAU),b[1]-d*Math.sin(th+(k+1)/64*TAU)],6);go(S,[.013,.007]);o.push(z.map(p=>z0.findIndex(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<1e-6)))}}return o};
  const F=FAM.s(5),z=solve(F.c,[.3,.2]);return[['解は方程式をみたす',z.every(v=>{const e=ev(F.c,v);return Math.hypot(e[0]-.3,e[1]-.2)<1e-9})],['zⁿ−z=t の群は S_n',[3,4,5].every(n=>spanned(gens('s',n))===fact(n))],['チェビシェフの群は D_n',[3,4,5].every(n=>spanned(gens('d',n))===2*n)],['zⁿ=t は1周で全部つながる',[3,5,7].every(n=>cycles(loop(FAM.c(n),0,0,1,40).perm).length===1)],['囲まなければ入れかわらない',loop(FAM.s(5),0,0,.2,40).perm.every((x,i)=>x===i)]]}
}};
