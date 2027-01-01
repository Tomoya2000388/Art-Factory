// 弦の光彫刻：1点 P を通る弦を何本も張る。どの弦でも PA・PB（方べき）は同じ値になる。球では、その立体版
export default ({TAU,PI,GOLD,clamp,num,rad,css,blend,glow,space,mod})=>{
 const R=5; // 円・球の半径
 // P=(d,0,0) から向き u へ引いた直線と、半径 R の球の交点までの符号付き距離（2つ）
 const hit=(d,u)=>{const b=d*u[0],D=b*b-(d*d-R*R);return D<-1e-9?null:[-b-Math.sqrt(Math.max(D,0)),-b+Math.sqrt(Math.max(D,0))]};
 const dirs=(p,d)=>{const n=p.n,out=d>R,al=out?Math.asin(R/d):0,o=[];if(p.mode==='disk'){for(let i=0;i<n;i++){const q=out?PI-al+2*al*(n>1?i/(n-1):.5):i/n*PI+.2;o.push([Math.cos(q),Math.sin(q),0])}}
  else for(let i=0;i<n;i++){const q=i*GOLD,c=out?1-(1-Math.cos(al))*(i+.5)/n:(i+.5)/n,s=Math.sqrt(1-c*c);o.push([-c,s*Math.cos(q),s*Math.sin(q)])}return o};
 return {
 hint:'なぞると回り、P の点をひっぱると弦が変わります',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.42,still:5,
 params:[
  {k:'mode',ja:'形',type:'pick',opts:[['ball','球と弦'],['disk','円と弦'],['cut','球と平面']],v:'ball',main:true},
  {k:'d',ja:'中心から点 P までの距離',tex:'OP',min:0,max:10,step:.1,v:2.6,main:true,if:p=>p.mode!=='cut',nice:[0,9]},
  {k:'n',ja:'弦の本数',min:3,max:260,v:130,main:true,if:p=>p.mode!=='cut',nice:[40,220]},
  {k:'h',ja:'中心から平面までの距離',tex:'OH',min:0,max:4.9,step:.1,v:2.4,main:true,if:p=>p.mode==='cut'},
  {k:'m',ja:'平行な平面の数',min:1,max:60,v:34,main:true,if:p=>p.mode==='cut',nice:[14,50]},
  {k:'tilt',ja:'もう1組の平面とのなす角',unit:'°',min:0,max:90,v:60,main:true,if:p=>p.mode==='cut'},
  {k:'net',ja:'球の網目',min:0,max:1,step:.05,v:.35},
  {k:'pluck',ja:'弦のふるえ',min:0,max:1,step:.05,v:.35},
  {k:'spin',ja:'回る速さ',min:-2,max:2,step:.1,v:.5},
 ],
 presets:[
  {ja:'外から照らす',p:{d:9,n:220},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'平らな竪琴',p:{mode:'disk',d:3.4,n:72,spin:.2},colors:['#ffffff','#cfe4f2','#7cc8ff','#8a6bff','#ffd28a']},
  {ja:'二本の接線',p:{mode:'disk',d:8.4,n:60,spin:.2},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'光の輪切り',p:{mode:'cut',h:2,m:44,tilt:72},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#ffd98a']},
  {ja:'中心を通る弦',p:{d:0,n:260},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#e6d4ff']}],
 create(a){let turn=0,hit0=1,from=null;const sp=space(a,{distance:4.6,yaw:.5,pitch:.34,min:2.6,max:9,limit:1.4});const K=.155;
  // 3D の点を画面へ。返り値 [x,y,近さ]
  const pr=(x,y,z)=>{x*=K;y*=K;z*=K;const flat=a.p.mode==='disk',Y=sp.view.yaw+(flat?Math.sin(turn)*.35-.5:turn),P=sp.view.pitch-(flat?.2:0),c=Math.cos(Y),s=Math.sin(Y),X=x*c-z*s,Z=x*s+z*c,C=Math.cos(P),S=Math.sin(P),y2=y*C-Z*S,z2=y*S+Z*C,D=sp.view.distance,f=4.6/(D-z2)*1.02;return[X*f,-y2*f,clamp(.5+z2*.62)]};
  const shift=()=>a.p.mode==='cut'?0:Math.max(0,a.e.d-R)*.5;const Q=v=>pr(v[0]-shift(),v[1],v[2]);
  const lineTo3=(g,l)=>{g.beginPath();l.forEach((v,i)=>{const q=Q(v);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])})};
  const circle=(c,u,v,r,N=64)=>Array.from({length:N+1},(_,i)=>{const q=i/N*TAU,x=Math.cos(q)*r,y=Math.sin(q)*r;return[c[0]+u[0]*x+v[0]*y,c[1]+u[1]*x+v[1]*y,c[2]+u[2]*x+v[2]*y]});
  const arc=(g,l,c,al,w)=>{for(let i=0;i<l.length-1;i+=4){const s=l.slice(i,i+5),z=Q(s[0])[2];g.strokeStyle=css(c,al*(.25+.95*z));g.lineWidth=w;lineTo3(g,s);g.stroke()}};
  return {
  step(dt){turn+=dt*a.p.spin*.3;hit0=Math.max(a.p.pluck*.35,hit0*Math.exp(-dt*1.2));sp.step(a.real||dt)},
  handles(){if(a.p.mode==='cut'){const q=Q([0,a.p.h,0]);return[{id:'h',x:q[0],y:q[1],move:(x,y)=>{const o=Q([0,0,0]),e=Q([0,1,0]),dx=e[0]-o[0],dy=e[1]-o[1];a.set('h',clamp(((x-o[0])*dx+(y-o[1])*dy)/(dx*dx+dy*dy+1e-6),0,4.9))}}]}
   const q=Q([a.p.d,0,0]);return[{id:'P',x:q[0],y:q[1],move:(x,y)=>{const o=Q([0,0,0]),e=Q([1,0,0]),dx=e[0]-o[0],dy=e[1]-o[1],m=dx*dx+dy*dy;if(m<.0012)return;a.set('d',clamp(((x-o[0])*dx+(y-o[1])*dy)/m,0,10))}}]},
  down(x,y,id){sp.down(x,y,id);hit0=1},move(x,y,id){sp.move(x,y,id)},up(x,y,id){sp.up(id)},wheel:d=>sp.wheel(d),
  draw(g,t){const p=a.p,d=a.e.d,W=[255,255,255];g.globalCompositeOperation='lighter';
   // 球（円）の輪郭
   if(p.mode==='disk'){arc(g,circle([0,0,0],[1,0,0],[0,1,0],R,96),blend(a.k(1),W,.5),.95,a.l*2.4);for(let i=1;i<6;i++)arc(g,circle([0,0,-i*.28],[1,0,0],[0,1,0],R,64),a.k(1),.28*(1-i/6),a.l)}
   else if(p.net>0){for(let i=1;i<12;i++){const y=R*Math.cos(i/12*PI);arc(g,circle([0,y,0],[1,0,0],[0,0,1],Math.sqrt(R*R-y*y)),a.k(2),p.net*.32,a.l*.8)}for(let i=0;i<8;i++){const q=i/8*PI;arc(g,circle([0,0,0],[Math.cos(q),0,Math.sin(q)],[0,1,0],R),a.k(2),p.net*.26,a.l*.8)}}
   if(p.mode==='cut'){const th=rad(a.e.tilt),sets=[[[0,1,0],[1,0,0],[0,0,1],0],[[Math.sin(th),Math.cos(th),0],[Math.cos(th),-Math.sin(th),0],[0,0,1],3]];sets.forEach(([n,u,v,k],j)=>{for(let i=0;i<p.m;i++){const h=R*(2*(i+.5)/p.m-1),r=Math.sqrt(R*R-h*h),b=.45+.55*Math.sin(i*.45-t*1.3+j);arc(g,circle(n.map(x=>x*h),u,v,r,48),blend(a.line(i/p.m),a.k(k),.35),(j?.3:.5)*(.5+.6*b),a.l*(1+b))}});
     const h=a.e.h,r=Math.sqrt(R*R-h*h),C=circle([0,h,0],[1,0,0],[0,0,1],r,64);g.fillStyle=css(a.k(4),.16);lineTo3(g,C);g.fill();arc(g,C,blend(a.k(4),W,.5),1,a.l*3.2);const s=R*1.05,pl=[[-s,h,-s],[s,h,-s],[s,h,s],[-s,h,s],[-s,h,-s]];g.strokeStyle=css(a.k(4),.45);g.lineWidth=a.l;lineTo3(g,pl);g.stroke();g.fillStyle=css(a.k(4),.035);g.fill();
     g.strokeStyle=css(W,.85);g.lineWidth=a.l*1.6;lineTo3(g,[[0,0,0],[0,h,0],[r,h,0],[0,0,0]]);g.stroke();for(const v of[[0,0,0],[0,h,0],[r,h,0]]){const q=Q(v);glow(a.k(4))(g,q[0],q[1],.09,.9)}return}
   const U=dirs(p,d),n=U.length,thin=clamp(1.1-n/260,.3,1.1),P=[d,0,0];
   U.forEach((u,i)=>{const h=hit(d,u);if(!h)return;const A=P.map((v,k)=>v+u[k]*h[0]),B=P.map((v,k)=>v+u[k]*h[1]),S=d>R?P:A,E=d>R?(Math.abs(h[1])>Math.abs(h[0])?B:A):B,c=a.line(n>1?i/(n-1):.5),b=.4+.6*Math.pow(.5+.5*Math.sin(i*.37-t*1.7),2),am=hit0*p.pluck*.16*Math.sin(t*(17+i%7)+i),N=am>.004||am<-.004?14:1,q0=Q(S),q1=Q(E),nx=-(q1[1]-q0[1]),ny=q1[0]-q0[0],m=Math.hypot(nx,ny)||1;
    g.strokeStyle=css(blend(c,W,.2*b),(.2+.55*b)*thin*(.45+.7*(q0[2]+q1[2])/2));g.lineWidth=a.l*(.9+1.1*b);g.beginPath();g.moveTo(q0[0],q0[1]);for(let k=1;k<=N;k++){const f=k/N,w=Math.sin(f*PI)*am*.22;g.lineTo(q0[0]+(q1[0]-q0[0])*f+nx/m*w,q0[1]+(q1[1]-q0[1])*f+ny/m*w)}g.stroke();
    for(const v of[A,B]){const q=Q(v);glow(blend(c,W,.3))(g,q[0],q[1],.026+.022*q[2],(.35+.6*b)*(.4+.7*q[2]))}});
   if(d>R&&p.mode==='ball'){const x=R*R/d,r=Math.sqrt(R*R-x*x);arc(g,circle([x,0,0],[0,1,0],[0,0,1],r),blend(a.k(4),W,.5),.95,a.l*2.6)}
   if(d>=R&&p.mode==='disk'){const x=R*R/d,y=Math.sqrt(Math.max(0,R*R-x*x));for(const s of[1,-1]){g.strokeStyle=css(blend(a.k(4),W,.5),1);g.lineWidth=a.l*2.6;lineTo3(g,[P,[x,s*y,0]]);g.stroke();const q=Q([x,s*y,0]);glow(a.k(4))(g,q[0],q[1],.12,1)}}
   const q=Q(P);glow(a.k(4))(g,q[0],q[1],.15,1);glow(W)(g,q[0],q[1],.045,1)},
  guide(g,label){const p=a.p,at=(k,v,s,dx=.07,dy=-.06)=>{const q=Q(v);label(k,q[0]+dx,q[1]+dy,s,{size:1.15})};g.strokeStyle='#fff';g.lineWidth=2.2*a.g;if(p.mode==='cut'){const r=Math.sqrt(R*R-p.h*p.h);at('O',[0,0,0],'O');at('H',[0,p.h,0],'H',-.08);at('A',[r,p.h,0],'A');return}
   const d=p.d;at('O',[0,0,0],'O',-.07);at('P',[d,0,0],'P',.02,.1);const U=dirs(p,d),pick=[Math.floor(U.length*.18),Math.floor(U.length*.74)];pick.forEach((i,j)=>{const u=U[i],h=u&&hit(d,u);if(!h)return;const A=[d+u[0]*h[0],u[1]*h[0],u[2]*h[0]],B=[d+u[0]*h[1],u[1]*h[1],u[2]*h[1]];g.strokeStyle=j?'#8fe8ff':'#ffd27a';lineTo3(g,d>R?[[d,0,0],Math.abs(h[1])>Math.abs(h[0])?B:A]:[A,B]);g.stroke();at('a'+j,A,'AC'[j]);at('b'+j,B,'BD'[j],-.07)});if(d>R){const x=R*R/d;at('T',[x,Math.sqrt(R*R-x*x),0],'T',.02,-.1)}}
 ,dispose(){sp.dispose()}}},
 learn:{
  about:'円や球の半径を 5 とします。金色の弦 $AB$ と水色の弦 $CD$ は、どちらも点 $P$ を通ります。',
  tex(p){const d=p.d;if(p.mode==='cut'){const r2=R*R-p.h*p.h;return[{note:'球を平面で切った切り口は円。中心 O から平面に下ろした垂線の足 H が、円の中心です',tex:'OH\\perp HA'},{note:'三平方の定理',tex:`HA=\\sqrt{OA^2-OH^2}=\\sqrt{25-${num(p.h*p.h,2)}}${Math.abs(Math.sqrt(r2)-+Math.sqrt(r2).toFixed(2))<1e-9?'=':'\\fallingdotseq '}${num(Math.sqrt(r2),2)}`},{note:'2組の平面のなす角（法線どうしの角と同じ）',tex:`${num(p.tilt)}^\\circ`}]}
   const w=Math.abs(d*d-R*R),U=dirs(p,d),two=[.18,.74].map(f=>hit(d,U[Math.floor(U.length*f)])||[0,0]).map(h=>h.map(Math.abs)),o=[{note:'方べきの定理',tex:'PA\\cdot PB=PC\\cdot PD'},{note:'2本の弦の長さでたしかめる',tex:two.map((h,i)=>`${i?'PC\\cdot PD':'PA\\cdot PB'}&\\fallingdotseq ${num(h[0],3)}\\times ${num(h[1],3)}\\fallingdotseq ${num(h[0]*h[1],2)}`).join('\\\\').replace(/^/,'\\begin{aligned}')+'\\end{aligned}'},{note:'中心からの距離で書くと',tex:`|OP^2-r^2|=|${num(d*d,2)}-25|=${num(w,2)}`}];
   if(d>R)o.push({note:'P が外にある時は、接線の長さの2乗とも等しい',tex:`PT^2=PA\\cdot PB,\\quad PT\\fallingdotseq ${num(Math.sqrt(w),2)}`});return o},
  ask:['点 P を中心に近づけると、2本の弦の積は大きくなりますか、小さくなりますか。','P を円の外へ出して、2つの交点を近づけていくと、割線はどんな線になりますか。','球でも方べきの定理が成り立つのはなぜですか。P と弦をふくむ平面で切って考えましょう。']
 },
 check(){const ok=d=>dirs({mode:'ball',n:80},d).every(u=>{const h=hit(d,u);return h&&Math.abs(Math.abs(h[0]*h[1])-Math.abs(d*d-25))<1e-6});const h=hit(3,[0,1,0]),e=dirs({mode:'disk',n:9},8),t=hit(8,e[0]);return[['方べきが一定（中）',ok(2.6)],['方べきが一定（外）',ok(9)],['交点は球の上',Math.abs(9+h[1]**2-25)<1e-9],['はしは接線',Math.abs(t[0]-t[1])<1e-3]]}
}};
