// 平行線モザイク：直線どうしが作る角を、大きさで色分けした光の扇にする。平行なら同位角・錯角が等しいので、同じ色がそろう
export default ({TAU,PI,clamp,mix,mod,rad,deg,ease,num,css,blend,glow,line,dot})=>{
 // 2つの直線の向きから、交点のまわりの4つの角 [始まり,大きさ]
 const four=(u,v)=>{const d=mod(v-u,PI);return[[u,d],[u+d,PI-d],[u+PI,d],[u+PI+d,PI-d]]};
 const poly=(n,t,wob)=>Array.from({length:n},(_,i)=>{const q=TAU*i/n-PI/2+wob*.1*Math.sin(i*2.3+t*.4),r=.74*(1+wob*.16*Math.sin(i*1.9+t*.33+1));return[Math.cos(q)*r,Math.sin(q)*r]});
 const inner=P=>P.map((p,i)=>{const n=P.length,a=P[(i+n-1)%n],b=P[(i+1)%n],u=Math.atan2(b[1]-p[1],b[0]-p[0]),v=Math.atan2(a[1]-p[1],a[0]-p[0]);return[u,mod(v-u,TAU)]});
 return {
 hint:'横になぞると横切る線の角度が、縦になぞると線の本数が変わります',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.55,still:7,
 params:[
  {k:'form',ja:'図形',type:'pick',opts:[['one','平行線と1方向の線'],['two','2方向の線'],['poly','多角形の角']],v:'two',main:true},
  {k:'th',ja:'横切る線の角度',tex:'\\theta',unit:'°',min:20,max:160,v:38,main:true,if:p=>p.form!=='poly'},
  {k:'ph',ja:'もう1方向の角度',tex:'\\varphi',unit:'°',min:20,max:160,v:92,main:true,if:p=>p.form==='two'},
  {k:'m',ja:'平行線の本数',min:2,max:14,v:5,main:true,if:p=>p.form!=='poly',nice:[4,11]},
  {k:'slip',ja:'平行からのずれ',unit:'°',min:-15,max:15,step:.5,v:0,main:true,learn:true,if:p=>p.form!=='poly',nice:[-3,3]},
  {k:'n',ja:'角の数',tex:'n',min:3,max:12,v:6,main:true,if:p=>p.form==='poly'},
  {k:'gather',ja:'内角を集める',type:'pick',opts:[['auto','くり返す'],['off','頂点に置く'],['on','中心に集める']],v:'auto',main:true,if:p=>p.form==='poly'},
  {k:'arcs',ja:'光の輪の数',min:1,max:9,v:5,nice:[3,8],main:true},
  {k:'speed',ja:'線の流れる速さ',min:-2,max:2,step:.1,v:.6},
  {k:'wob',ja:'多角形のゆがみ',min:0,max:1,step:.05,v:.7,if:p=>p.form==='poly'},
 ],
 presets:[
  {ja:'深い海の格子',p:{form:'one',th:48,m:8,arcs:6},colors:['#0fd4ff','#2b7bff','#5b5bff','#2be0a8','#b6f5ff']},
  {ja:'正三角形の織り',p:{form:'two',th:60,ph:120,m:7,arcs:4},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'平行がくずれる',p:{form:'two',th:70,ph:130,m:6,slip:4},colors:['#ffffff','#cfe4f2','#7cc8ff','#8a6bff','#ff8fd8']},
  {ja:'七角形の内角',p:{form:'poly',n:7,arcs:7},colors:['#ffd773','#ffb347','#ff7a5c','#ff5fa2','#fff1c9']}],
 create(a){let run=0,from=null;
  const fan=(g,x,y,s,d,r,al,t,seed)=>{const c=a.line(clamp((d-.35)/1.6)),n=a.p.arcs;g.beginPath();g.moveTo(x,y);g.arc(x,y,r,s,s+d);g.closePath();const G=g.createRadialGradient(x,y,0,x,y,r);G.addColorStop(0,css(blend(c,[255,255,255],.5),al*.75));G.addColorStop(.35,css(c,al*.3));G.addColorStop(1,css(c,al*.12));g.fillStyle=G;g.fill();for(let i=0;i<n;i++){const f=(i+1)/n,b=.5+.5*Math.sin(f*7-t*2+seed);g.strokeStyle=css(blend(c,[255,255,255],b*.45),al*(.25+.7*b));g.lineWidth=a.l*(.9+b);g.beginPath();g.arc(x,y,r*f,s,s+d);g.stroke()}};
  const scene=()=>{const p=a.p,m=p.m,H=a.h*2.1,gap=H/m,L=Array.from({length:m},(_,i)=>({y:-H/2+(i+.5)*gap,q:rad(a.e.slip)*(i%2?1:-1)*(i%4>1?.6:1)}));const fam=[];const add=(th,s,k)=>{const q=-rad(th),st=Math.max(gap/Math.sin(rad(th))*.95,.3),sp=st/Math.max(.35,1),W=a.w+a.h/Math.abs(Math.tan(rad(th)))+.3,n=Math.ceil(2*W/sp)+1,off=mod(run*.06*s,1);for(let j=0;j<n;j++)fam.push({x:-W+(j+off)*sp,q,k,j,sp})};const cot=q=>1/Math.tan(rad(q)),lat=p.form==='two'&&Math.abs(a.e.slip)<.05?Math.abs(gap*(cot(a.e.th)-cot(a.e.ph))):0;if(lat>.2){ // 2方向の線と平行線が、いつも同じ点で交わるようにそろえる
    for(const [k,th] of[[0,a.e.th],[1,a.e.ph]]){const W=a.w+a.h*Math.abs(cot(th))+lat,n=Math.ceil(W/lat),off=mod(run*.05,1);for(let j=-n;j<=n;j++)fam.push({x:(j+off)*lat+(L[0].y*cot(th)),q:-rad(th),k,j,sp:lat})}return{L,fam,gap,lat}}
   add(a.e.th,1,0);if(p.form==='two')add(a.e.ph,-1,1);return{L,fam,gap}};
  // 平行線（点(0,y)・向きq）と横切る線（点(x,0)・向きr）の交点
  const cross=(l,f)=>{const c=Math.cos(l.q),s=Math.sin(l.q),C=Math.cos(f.q),S=Math.sin(f.q),D=c*S-s*C;if(Math.abs(D)<.05)return null;const u=(f.x*S+l.y*C)/D;return[u*c,l.y+u*s]};
  return {
  step(dt){run+=dt*a.p.speed},
  down(x,y,id){from??={id,x,y,m:a.p.form==='poly'?a.p.n:a.p.m}},move(x,y,id){if(from?.id!==id)return;if(a.p.form==='poly'){a.set('n',from.m+(x-from.x)*8);return}a.set('th',a.p.th+(x-from.x)*60);if(Math.abs(x-from.x)*60>=1)from.x=x;a.set('m',from.m-(y-from.y)*9)},up(){from=null},
  draw(g,t){const p=a.p;g.globalCompositeOperation='lighter';
   if(p.form==='poly'){const P=poly(p.n,t,a.e.wob),n=p.n,A=inner(P),k=clamp(a.w,.8,1.25)*.98/1.0*Math.min(1.2,a.h);const Q=P.map(v=>v.map(z=>z*k)),c=mod(t,13),e=p.gather==='on'?1:p.gather==='off'?0:c<2?0:c<5?ease((c-2)/3):c<10?1:1-ease((c-10)/3);
    for(let i=0;i<22;i++){const z=1+.085*i+.03*Math.sin(t*.5+i*.4),q=i*.045*Math.sin(t*.13+1),b=.5+.5*Math.sin(i*.8-t*1.4);g.save();g.rotate(q);g.strokeStyle=css(a.line(i/21),(.12+.5*b)*(1-i/26));g.lineWidth=a.l*(1+b*.6);g.beginPath();Q.forEach((v,j)=>j?g.lineTo(v[0]*z,v[1]*z):g.moveTo(v[0]*z,v[1]*z));g.closePath();g.stroke();g.restore()}
    g.strokeStyle=css([255,255,255],.35*(1-e*.6));g.lineWidth=a.l;for(let i=2;i<n-1;i++)line(g,...Q[0],...Q[i]);
    let acc=-PI/2;A.forEach(([s,d],i)=>{const turn=Math.floor((acc+PI/2+1e-6)/TAU),R=.23+.085*turn,to=acc;let dr=mod(to-s+PI,TAU)-PI;const z=ease(clamp(e*1.5-.5*i/n)),r=mix(.24*k,R*k,z);const x=mix(Q[i][0],0,z),y=mix(Q[i][1],0,z)-Math.sin(z*PI)*.05;fan(g,x,y,s+dr*z,d,r,.75,t,i);acc+=d});
    g.strokeStyle='#fff';g.lineWidth=a.l*1.6;g.beginPath();Q.forEach((v,j)=>j?g.lineTo(...v):g.moveTo(...v));g.closePath();g.stroke();return}
   const {L,fam,gap,lat}=scene(),R=Math.hypot(a.w,a.h)*1.6,two=p.form==='two';
   if(lat){const q=[0,-rad(a.e.th),-rad(a.e.ph)].map(v=>mod(v,PI)).sort((x,y)=>x-y),S=[...q,...q.map(v=>v+PI),TAU],r=Math.min(lat,gap/Math.sin(rad(a.e.th)),gap/Math.sin(rad(a.e.ph)))*.49;for(const l of L)for(const f of fam)if(!f.k){const c=cross(l,f);if(!c||Math.abs(c[0])>a.w+r||Math.abs(c[1])>a.h+r)continue;for(let i=0;i<6;i++)if(S[i+1]-S[i]>.01)fan(g,c[0],c[1],S[i],S[i+1]-S[i],r,.95,t,f.j*.9+c[1]*2)}}
   else for(const l of L)for(const f of fam){const c=cross(l,f);if(!c||Math.abs(c[0])>a.w+.4||Math.abs(c[1])>a.h+.4)continue;const rr=Math.min(gap*.49/Math.max(.55,Math.sin(Math.abs(f.q))),f.sp*(two?.36:.48));four(l.q,f.q).forEach(([s,d],i)=>fan(g,c[0],c[1],s,d,rr,two?.62:.8,t,f.j*.9+i+c[1]*2))}
   for(const f of fam){const c=Math.cos(f.q)*R,s=Math.sin(f.q)*R,col=a.k(f.k?3:1);g.strokeStyle=css(blend(col,[255,255,255],.5),.75);g.lineWidth=a.l*1.2;line(g,f.x-c,-s,f.x+c,s);const u=mod(t*.12+f.j*.37,1)*2-1;glow(col)(g,f.x+c*u*.6,s*u*.6,.05,.9)}
   for(const l of L){const c=Math.cos(l.q)*R,s=Math.sin(l.q)*R;g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=a.l*1.5;line(g,-c,l.y-s,c,l.y+s)}},
  guide(g,label){const p=a.p;if(p.form==='poly'){const P=poly(p.n,a.t,a.e.wob),k=clamp(a.w,.8,1.25)*.98*Math.min(1.2,a.h);inner(P).forEach(([s,d],i)=>label('v'+i,P[i][0]*k*1.17,P[i][1]*k*1.14,`${num(deg(d),0)}^\\circ`,{size:.9}));return}
   const {L,fam}=scene(),mid=Math.max(0,Math.floor(L.length/2)-1),two=[L[mid],L[mid+1]];let best=null;for(const f of fam)if(!f.k){const c=cross(two[0],f),d=cross(two[1],f);if(c&&d){const z=Math.abs(c[0]+d[0]);if(!best||z<best.z)best={z,f,c,d}}}if(!best)return;g.strokeStyle='#ffd27a';g.lineWidth=2.5*a.g;[best.c,best.d].forEach((c,i)=>{const F=four(two[i].q,best.f.q),up=F[3],r=.16;g.beginPath();g.arc(c[0],c[1],r,up[0],up[0]+up[1]);g.stroke();const q=up[0]+up[1]/2;label('u'+i,c[0]+Math.cos(q)*.3,c[1]+Math.sin(q)*.24,`${num(deg(up[1]),1)}^\\circ`,{color:'#ffd27a'});if(i===0){const dn=F[1];g.strokeStyle='#7ff0ff';g.beginPath();g.arc(c[0],c[1],r*.8,dn[0],dn[0]+dn[1]);g.stroke();const w=dn[0]+dn[1]/2;label('a',c[0]+Math.cos(w)*.28,c[1]+Math.sin(w)*.24,`${num(deg(dn[1]),1)}^\\circ`,{color:'#7ff0ff'});g.strokeStyle='#ffd27a'}})}
 }},
 learn:{
  about:'扇の色は、角の大きさで決まります。同じ色なら同じ大きさです。「平行からのずれ」を $0$ 以外にすると、同じ位置の角（同位角）の色がそろわなくなります。',
  tex(p){if(p.form==='poly')return[{note:`1つの頂点から対角線をひくと、三角形が $${p.n-2}$ 個できます`,tex:`180^\\circ\\times(n-2)=180^\\circ\\times ${p.n-2}=${180*(p.n-2)}^\\circ`},{note:'外角の和は、角の数によらず同じです',tex:'360^\\circ'},{note:`正${p.n}角形なら、1つの内角は`,tex:`\\dfrac{${180*(p.n-2)}^\\circ}{${p.n}}${Number.isInteger(+(180*(p.n-2)/p.n).toFixed(6))?'=':'\\fallingdotseq '}${num(180*(p.n-2)/p.n,1)}^\\circ`}];
   const o=p.slip?[{note:'2つの直線が平行でないので、同位角も錯角も等しくなりません（図の黄と水色の角）',tex:`\\ell\\not\\parallel m`}]:[{note:'2つの直線が平行なら、同位角は等しく、錯角も等しくなります',tex:`\\ell\\parallel m\\ \\Rightarrow\\ \\theta=${num(p.th)}^\\circ`},{note:'となり合う角との和は',tex:`${num(p.th)}^\\circ+${num(180-p.th)}^\\circ=180^\\circ`}];if(p.form==='two'&&p.th!==p.ph&&!p.slip){const A=Math.min(p.th,p.ph),B=180-Math.max(p.th,p.ph),C=180-A-B;o.push({note:'2方向の線と平行線でできる三角形の内角の和',tex:`${num(A)}^\\circ+${num(B)}^\\circ+${num(C)}^\\circ=180^\\circ`})}return o},
  table:p=>({head:['角の数','三角形の数','内角の和','外角の和'],rows:[3,4,5,6,7,8,10,12].map(n=>[n,n-2,180*(n-2)+'°','360°']),on:p.form==='poly'?[3,4,5,6,7,8,10,12].indexOf(p.n):-1}),
  ask:['「平行からのずれ」を $0$ にもどすと、同じ色の扇はどこにならびますか。','錯角が等しいことを、対頂角と同位角を使って説明しましょう。','「多角形の角」で中心に集まった扇は、何回転分になりますか。角の数との関係を見つけましょう。']
 },
 check(){let ok=true;for(let n=3;n<=12;n++)for(const t of[0,3,8])ok&&=Math.abs(inner(poly(n,t,1)).reduce((s,v)=>s+v[1],0)-PI*(n-2))<1e-9;const F=four(.1,1.2);return[['内角の和は180°×(n−2)',ok],['対頂角は等しい',F[0][1]===F[2][1]&&F[1][1]===F[3][1]],['4つの角で360°',Math.abs(F.reduce((s,v)=>s+v[1],0)-TAU)<1e-9]]}
}};
