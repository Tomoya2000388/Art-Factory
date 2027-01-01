// 角度で描く花：1つの四角形を、同じ角度ずつ回して重ねる
export default ({TAU,PI,clamp,rad,deg,gcd,css,blend,glow,num,poly,mod,mix})=>{
 const P=(l,q)=>[Math.cos(q)*l,Math.sin(q)*l],add=(u,v)=>[u[0]+v[0],u[1]+v[1]],sub=(u,v)=>[u[0]-v[0],u[1]-v[1]],len=v=>Math.hypot(...v);
 // 頂点は 角の所→辺a→向かい→辺b の順。角の大きさは q（度）
 const quad=(s,q,A,B,top)=>{const an=s==='rect'||s==='square'?90:q,b=s==='rhomb'||s==='square'?A:B,u=P(A,-rad(an)/2),v=P(b,rad(an)/2);return[[0,0],u,s==='trap'?add(v,P(A*top,-rad(an)/2)):add(u,v),v]};
 const angles=Q=>Q.map((v,i)=>{const x=sub(Q[(i+3)%4],v),y=sub(Q[(i+1)%4],v);return deg(Math.acos(clamp((x[0]*y[0]+x[1]*y[1])/len(x)/len(y),-1,1)))});
 const par=(u,v)=>Math.abs(u[0]*v[1]-u[1]*v[0])<1e-6*len(u)*len(v);
 const names={rhomb:'ひし形',para:'平行四辺形',trap:'台形',rect:'長方形',square:'正方形'};
 const petals=turn=>360/gcd(360,turn);
 return {
 hint:'丸をひっぱると、花びらの角度と長さが変わります',colors:['#ffd28a','#ff7eb0','#a97bff','#4fa8ff','#38e0c8'],glow:.55,still:5,
 params:[
  {k:'shape',ja:'花びらの四角形',type:'pick',opts:Object.entries(names),v:'rhomb',main:true},
  {k:'q',ja:'角の大きさ',min:10,max:170,v:50,unit:'°',main:true,nice:[25,110],if:p=>p.shape!=='rect'&&p.shape!=='square'},
  {k:'turn',ja:'回す角度',min:5,max:180,step:5,v:15,unit:'°',main:true,nice:[10,60]},
  {k:'A',ja:'1つめの辺',min:2,max:10,step:.5,v:7,unit:'cm',main:true,nice:[4,9]},
  {k:'B',ja:'2つめの辺',min:2,max:10,step:.5,v:4,unit:'cm',main:true,nice:[2,8],if:p=>p.shape!=='rhomb'&&p.shape!=='square'},
  {k:'top',ja:'向かいの辺の長さ',min:.2,max:1.6,step:.1,v:.5,unit:'倍',if:p=>p.shape==='trap'},
  {k:'layers',ja:'花の重なり',min:1,max:6,v:3,main:true,nice:[2,5]},
  {k:'lines',ja:'中の線',min:0,max:9,v:4,nice:[1,7]},
  {k:'fill',ja:'色のこさ',min:0,max:1,step:.05,v:.5,nice:[.2,.8]},
  {k:'spin',ja:'花の回る速さ',min:-2,max:2,step:.1,v:.5,nice:[-1,1]},
 ],
 fix(p){if(p.shape==='trap'&&p.top===1)p.top=.9},
 presets:[
  {ja:'正方形の光',p:{shape:'square',A:6,turn:10,layers:4,lines:2,fill:.3},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'台形の歯車',p:{shape:'trap',q:70,A:8,B:4,top:.4,turn:30,layers:3,lines:6},colors:['#2be0a8','#0fd4ff','#2b7bff','#5b5bff','#b6f5ff']},
  {ja:'ひし形の星',p:{q:30,A:8,turn:30,layers:5,lines:7,fill:.7},colors:['#ffffff','#ffe9b8','#ffb347','#ff7a5c','#c79bff']},
  {ja:'風車',p:{shape:'para',q:110,A:8,B:5,turn:45,layers:4,lines:5,fill:.65},colors:['#66e0ff','#7f8cff','#b48cff','#ff8fd8','#e6d4ff']},
  {ja:'細いれんげ',p:{q:70,A:8,turn:20,layers:6,lines:0,fill:.35},colors:['#ffe3ef','#ffb7d2','#ff7fae','#d06bff','#8a6bff']}],
 create(a){let spin=0,sc=0;const tap=[];
  const now=()=>{const p=a.p;return quad(p.shape,a.e.q,a.e.A,a.e.B,a.e.top)},reach=()=>.94*Math.min(a.w,a.h)/Math.max(...now().map(len),6);
  const drag=(who,x,y)=>{const p=a.p,l=clamp(Math.round(Math.hypot(x,y)/sc*2)/2,2,10),an=clamp(Math.round(2*Math.abs(deg(Math.atan2(y,Math.abs(x)<1e-6?1e-6:x)))),10,170);a.set(who==='A'||p.shape==='rhomb'||p.shape==='square'?'A':'B',l);if(p.shape!=='rect'&&p.shape!=='square')a.set('q',an)};
  return {
  step(dt){spin+=dt*a.p.spin*.12;const w=reach();sc=sc?sc+(w-sc)*(1-Math.exp(-(a.real||dt)*4)):w},
  handles(){sc||=reach();const Q=now();return[{id:'A',x:Q[1][0]*sc,y:Q[1][1]*sc,move:(x,y)=>drag('A',x,y)},{id:'B',x:Q[3][0]*sc,y:Q[3][1]*sc,move:(x,y)=>drag('B',x,y)}]},
  down(x,y){tap.push([Math.hypot(x,y),a.t]);if(tap.length>4)tap.shift()},
  draw(g,t){sc||=reach();const p=a.p,Q=now().map(v=>[v[0]*sc,v[1]*sc]),n=petals(p.turn),C=[0,1].map(k=>Q.reduce((s,v)=>s+v[k],0)/4),W=[255,255,255];g.globalCompositeOperation='lighter';const L=p.layers,cover=n*(p.shape==='rect'||p.shape==='square'?90:p.q)/360,thin=clamp(2.6/(cover*Math.sqrt(L)),.12,1);
   glow(a.k(0))(g,0,0,.3,.25);
   for(let l=0;l<L;l++){const z=Math.pow(.74,l),rot=l?spin*(l%2?1:-1)*(1+l*.3)+rad(p.turn)/2*(l%2):0,c0=a.line(1-l/Math.max(1,L-1||1));
    for(let i=0;i<n;i++){const an=rad(i*p.turn)+rot,k=Math.cos(an)*z,s=Math.sin(an)*z,T=v=>[v[0]*k-v[1]*s,v[0]*s+v[1]*k],R=Q.map(T);let b=.5+.4*Math.sin(an*3-t*1.2+l*1.4);for(const [r,T0] of tap){const d=len(C)*z-r*0-(t-T0)*.7+.1;b+=.9*Math.exp(-d*d*50)*Math.exp(-(t-T0)*.4)}
     const c=blend(c0,a.c(i/n*1+.1*l),.3);
     const G=g.createLinearGradient(0,0,R[2][0],R[2][1]);G.addColorStop(0,css(c,0));G.addColorStop(.35,css(c,.05*thin));G.addColorStop(1,css(c,(.12+.5*b)*a.e.fill*thin*1.3));const edge=al=>{const E=g.createLinearGradient(0,0,R[2][0],R[2][1]),w=blend(c,W,.3);E.addColorStop(0,css(w,al*.06));E.addColorStop(.45,css(w,al*.4));E.addColorStop(1,css(w,al));return E};g.fillStyle=G;poly(g,R,true);g.fill();
     g.strokeStyle=edge(clamp((.35+.6*b)*mix(thin,1,.35)));g.lineWidth=a.l*(l?1:1.3);g.stroke();
     const m=Math.round(a.e.lines);if(m){g.beginPath();for(let j=1;j<=m;j++){const f=1-j/(m+1);Q.forEach((v,q)=>{const [x,y]=T([C[0]+(v[0]-C[0])*f,C[1]+(v[1]-C[1])*f]);q?g.lineTo(x,y):g.moveTo(x,y)});g.closePath()}g.strokeStyle=edge((.12+.35*b)*mix(thin,1,.15));g.lineWidth=a.l*.8;g.stroke()}
     if(L<5||l<4)glow(c)(g,R[2][0],R[2][1],.05*z+.01,.35+.5*b)}}},
  guide(g,label){const p=a.p,Q=now().map(v=>[v[0]*sc,v[1]*sc]),an=angles(Q),an2=(p.shape==='rect'||p.shape==='square'?90:p.q)/2;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);
   // 分度器
   const r=Math.min(.42,len(Q[1])*.75,len(Q[3])*.75);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=a.g;g.beginPath();g.arc(0,0,r,rad(-an2),rad(180-an2));g.stroke();g.beginPath();for(let d=0;d<=180;d+=5){const q=rad(d-an2),i=d%10?.93:.87;g.moveTo(Math.cos(q)*r,Math.sin(q)*r);g.lineTo(Math.cos(q)*r*i,Math.sin(q)*r*i)}g.stroke();
   g.fillStyle='rgba(255,210,138,.28)';g.beginPath();g.moveTo(0,0);g.arc(0,0,r,rad(-an2),rad(an2));g.closePath();g.fill();
   g.strokeStyle='#fff';g.lineWidth=2.5*a.g;poly(g,Q,true);g.stroke();
   // 平行な辺のしるし
   const mark=(u,v,k)=>{const M=[(u[0]+v[0])/2,(u[1]+v[1])/2],q=Math.atan2(v[1]-u[1],v[0]-u[0]);g.beginPath();for(let i=0;i<k;i++){const o=(i-(k-1)/2)*8*a.g,X=M[0]+Math.cos(q)*o,Y=M[1]+Math.sin(q)*o;for(const s of[2.6,-2.6]){g.moveTo(X,Y);g.lineTo(X+Math.cos(q+s)*10*a.g,Y+Math.sin(q+s)*10*a.g)}}g.stroke()};
   const e=[sub(Q[1],Q[0]),sub(Q[2],Q[1]),sub(Q[3],Q[2]),sub(Q[0],Q[3])];if(par(e[0],e[2])){mark(Q[0],Q[1],1);mark(Q[3],Q[2],1)}if(par(e[1],e[3])){mark(Q[1],Q[2],2);mark(Q[0],Q[3],2)}
   const M=[0,1].map(k=>Q.reduce((s,v)=>s+v[k],0)/4);Q.forEach((v,i)=>{const d=sub(M,v),l=len(d)||1,o=i===0?Math.min(r*1.18,l):Math.min(.13,l*.5);label('q'+i,v[0]+d[0]/l*o*(i===0?1:-1),v[1]+d[1]/l*o*(i===0?1:-1),`${num(an[i],0)}^\\circ`)})}
 }},
 learn:{
  about:'明るい四角形が、花びら1まいです。同じしるしの{辺|へん}は{平行|へいこう}です。',
  tex(p){const n=petals(p.turn),q=angles(quad(p.shape,p.q,p.A,p.B,p.top)).map(Math.round),turns=n*p.turn/360;return[{note:'花びらが、ちょうどもとの所へもどるまで',tex:`${p.turn}^\\circ\\times ${n}=${n*p.turn}^\\circ${turns>1?`=360^\\circ\\times ${turns}`:''}`},{note:names[p.shape]+'の4つの角',tex:q.map(v=>v+'^\\circ').join(',\\ ')},{note:'4つの角の大きさの{和|わ}',tex:q.join('+')+'=360^\\circ'.replace('360^','360^')}]},
  table(p){const Q=quad(p.shape,p.q,p.A,p.B,p.top),q=angles(Q),e=Q.map((v,i)=>sub(Q[(i+1)%4],v)),l=e.map(len),y=b=>b?'○':'―',n=(par(e[0],e[2])?1:0)+(par(e[1],e[3])?1:0);return{head:['たしかめること','今の花びら'],rows:[['平行な{辺|へん}の組',n+'組'],['4つの{辺|へん}の長さが同じ',y(l.every(v=>Math.abs(v-l[0])<1e-6))],['4つの角が直角',y(q.every(v=>Math.abs(v-90)<1e-4))],['となりの{辺|へん}が{垂直|すいちょく}',y(q.some(v=>Math.abs(v-90)<1e-4))]]}},
  ask:['角を90°にすると、ひし形はどんな四角形になりますか。','花びらが12まいになるのは、回す角度が何度の時ですか。','{平行四辺形|へいこうしへんけい}で、向かい合う角の大きさをくらべてみましょう。']
 },
 check(){let sum=true,p2=true,rh=true;for(let q=10;q<=170;q+=5)for(const s of Object.keys(names)){const Q=quad(s,q,7,4,.5),g=angles(Q);sum&&=Math.abs(g.reduce((x,y)=>x+y,0)-360)<1e-6;const e=Q.map((v,i)=>sub(Q[(i+1)%4],v));p2&&=par(e[0],e[2])&&(s==='trap'||par(e[1],e[3]));if(s==='rhomb')rh&&=e.every(v=>Math.abs(len(v)-7)<1e-9)}let back=true;for(let t=5;t<=180;t+=5)back&&=petals(t)*t%360===0;return[['4つの角の和は360°',sum],['平行な辺',p2],['ひし形の4つの辺は同じ長さ',rh],['花びらがもとにもどる',back]]}
}};
