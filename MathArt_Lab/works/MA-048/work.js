// 合同のダンス：決めた条件だけで三角形をたくさん作る。条件が十分なら全部がぴたりと重なり、足りなければ別の形が混ざる
export default ({TAU,PI,GOLD,clamp,mix,mod,rad,deg,ease,num,css,blend,glow,line})=>{
 const len=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 // A を原点、AB を x軸に置いた三角形
 const from=(c,b,A)=>[[0,0],[c,0],[b*Math.cos(A),b*Math.sin(A)]];
 const size=T=>{const a=len(T[1],T[2]),b=len(T[2],T[0]),c=len(T[0],T[1]),g=(x,y,z)=>Math.acos(clamp((y*y+z*z-x*x)/(2*y*z),-1,1));return{a,b,c,A:g(a,b,c),B:g(b,c,a),C:g(c,a,b)}};
 // 条件だけから作り直した i 番目の三角形。k は「決まっていない部分」の選び方
 const build=(p,i)=>{const T=from(p.c,p.b,rad(p.A)),s=size(T);if(p.cond==='sss')return from(s.c,s.b,Math.acos(clamp((s.b**2+s.c**2-s.a**2)/(2*s.b*s.c),-1,1)));if(p.cond==='sas')return T;if(p.cond==='asa'){const b=s.c*Math.sin(s.B)/Math.sin(PI-s.A-s.B);return from(s.c,b,s.A)}
  if(p.cond==='aaa'){const k=[1,.62,1.28,.8,1.12][i%5];return from(s.c*k,s.b*k,s.A)}const m=s.c*Math.cos(s.A),h=Math.sqrt(Math.max(0,s.a**2-(s.c*Math.sin(s.A))**2)),b2=Math.abs(m+h-s.b)<1e-6?m-h:m+h;return i%2&&b2>.05?from(s.c,b2,s.A):T};
 const other=p=>{const T=build({...p,cond:'ssa'},1);return Math.abs(size(T).b-p.b)>1e-3?T:null};
 const CYC=18;
 return {
 hint:'なぞると、三角形の形が変わります',colors:['#ff7fb0','#ffc27a','#7ce8d0','#6fa0ff','#b07cff'],glow:.55,still:5,
 params:[
  {k:'cond',ja:'等しくする3つ',type:'pick',opts:[['sss','3つの辺'],['sas','2つの辺とその間の角'],['asa','1つの辺とその両はしの角'],['ssa','2つの辺と間にない角'],['aaa','3つの角']],v:'sas',main:true},
  {k:'c',ja:'辺 AB',tex:'AB',unit:'cm',min:2,max:8,step:.1,v:6.4,main:true,nice:[4,7.5]},
  {k:'b',ja:'辺 AC',tex:'AC',unit:'cm',min:2,max:8,step:.1,v:4.6,main:true,nice:[3,7]},
  {k:'A',ja:'角 A',tex:'\\angle A',unit:'°',min:15,max:150,v:38,main:true,nice:[20,80]},
  {k:'n',ja:'三角形の数',min:3,max:36,v:16,main:true,nice:[8,28]},
  {k:'flip',ja:'裏返したものも入れる',type:'toggle',v:true,main:true},
  {k:'stage',ja:'場面',type:'pick',opts:[['auto','くり返す'],[0,'花にならべる'],[1,'ばらばら'],[2,'重ねる']],v:'auto',main:true,fixed:true},
  {k:'hole',ja:'花の中心のあき',min:-4,max:5,step:.1,v:1.1,nice:[-1,3]},
  {k:'fill',ja:'面の明るさ',min:0,max:1,step:.05,v:.5},
 ],
 presets:[
  {ja:'星の結晶',p:{cond:'sss',c:7.4,b:7.4,A:24,n:15,hole:-1.2},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'二つの形がまじる',p:{cond:'ssa',c:6.6,b:7.6,A:36,n:20,flip:false},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'大きさのこだま',p:{cond:'aaa',c:5.6,b:4.8,A:52,n:25,flip:false},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'風車',p:{cond:'asa',c:6.2,b:5.2,A:62,n:12,flip:false,hole:.4},colors:['#ffd773','#ffb347','#ff7a5c','#ff5fa2','#fff1c9']}],
 create(a){let time=0,hold=null;const U=p=>{let R=1;p||={...a.p,c:a.e.c,b:a.e.b,A:a.e.A};for(let i=0;i<Math.min(p.n,10);i++)for(const v of build(p,i))R=Math.max(R,Math.hypot(v[0]+a.e.hole,v[1]));return .95/R};
  const place=(st,i,t,C)=>{const n=a.p.n,s=a.p.flip&&i%2?-1:1;if(st===0){const q=TAU*i/n+t*.07;return[Math.cos(q)*a.e.hole,Math.sin(q)*a.e.hole,q+(s<0?TAU/n*.0:0),s]}if(st===2)return[-C[0],-C[1],0,1];const f=i*GOLD+.6,r=Math.sqrt((i+.6)/n),W=Math.min(a.w,1.75)/U()*.8,H=Math.min(a.h,1.6)/U()*.72;return[Math.cos(f)*r*W+Math.sin(t*.5+i)*.4,Math.sin(f)*r*H+Math.cos(t*.43+i*2)*.4,i*1.7+t*(i%3-1||.6)*.35,s]};
  const now=()=>{if(a.p.stage!=='auto')return{A:a.p.stage,B:a.p.stage,q:0};const c=mod(time,CYC);for(const [k,A,B] of[[6,0,1],[10,1,2],[14,2,0]])if(c>=k&&c<k+2.4)return{A,B,q:(c-k)/2.4};return{A:c<6||c>16?0:c<10.1?1:2,B:c<6||c>16?0:c<10.1?1:2,q:0}};
  return {
  replay(){time=0},step(dt){time+=dt},
  down(x,y,id){hold??={id,x,y}},move(x,y,id){if(hold?.id!==id)return;const dx=x-hold.x,dy=y-hold.y;if(Math.abs(dx)*70>=1){a.set('A',a.p.A+dx*70);hold.x=x}if(Math.abs(dy)*5>=.1){a.set('b',a.p.b-dy*5);hold.y=y}},up(){hold=null},
  draw(g,t){const p={...a.p,c:a.e.c,b:a.e.b,A:a.e.A},S=now(),n=p.n,u=U(p),T0=build({...p,cond:'sas'},0),C=[0,1].map(k=>(T0[0][k]+T0[1][k]+T0[2][k])/3);g.globalCompositeOperation='lighter';const rosette=S.A===0&&S.B===0?1:S.B===0?S.q:S.A===0?1-S.q:0;
   for(let i=0;i<n;i++){const T=build(p,i),e=ease(clamp(S.q*1.5-.5*i/n)),P=place(S.A,i,t,C),Q=place(S.B,i,t,C);let dr=mod(Q[2]-P[2]+PI,TAU)-PI;const x=mix(P[0],Q[0],e)*u,y=mix(P[1],Q[1],e)*u,r=P[2]+dr*e,s=mix(P[3],Q[3],e),odd=p.cond==='aaa'?i%5:p.cond==='ssa'?i%2*2:0,c=odd?a.k(odd):a.line(n>1?i/(n-1):0),stack=S.A===2&&S.B===2?1:S.B===2?e:S.A===2?1-e:0,dim=mix(clamp(9/Math.sqrt(n)/3,.35,1),clamp(5/n,.14,.6),stack);
    g.save();g.translate(x,y);g.rotate(r);g.scale(u,u*(Math.abs(s)<.02?.02:s));const G=g.createLinearGradient(...T[0],(T[1][0]+T[2][0])/2,(T[1][1]+T[2][1])/2);G.addColorStop(0,css(blend(c,[255,255,255],.4),dim*a.e.fill*.75));G.addColorStop(1,css(c,dim*a.e.fill*.12));g.fillStyle=G;const tri=k=>{const m=[0,1].map(z=>(T[0][z]+T[1][z]+T[2][z])/3);g.beginPath();T.forEach((v,j)=>{const X=mix(m[0],v[0],k),Y=mix(m[1],v[1],k);j?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath()};tri(1);g.fill();
    for(let k=1;k<6;k++){const b=.5+.5*Math.sin(k*1.1-t*1.8+i*.5);g.strokeStyle=css(c,dim*(.12+.5*b));g.lineWidth=a.l/u;tri(1-k*.17);g.stroke()}
    g.strokeStyle=css(blend(c,[255,255,255],.45),dim*.95);g.lineWidth=a.l*1.5/u;tri(1);g.stroke();
    // 等しくした辺は太い線、角は扇
    const fixed={sss:[1,1,1,0,0,0],sas:[0,1,1,1,0,0],asa:[0,0,1,1,1,0],ssa:[1,0,1,1,0,0],aaa:[0,0,0,1,1,1]}[p.cond],E=[[1,2],[2,0],[0,1]];g.strokeStyle=css(blend(c,[255,255,255],.75),dim*.9);E.forEach(([j,k],q)=>{if(fixed[q]){g.lineWidth=a.l*3/u;line(g,...T[j],...T[k])}if(fixed[q+3]){const v=T[q],w=T[(q+1)%3],z=T[(q+2)%3],q1=Math.atan2(w[1]-v[1],w[0]-v[0]);let d=Math.atan2(z[1]-v[1],z[0]-v[0])-q1;d-=Math.round(d/TAU)*TAU;g.lineWidth=a.l*2/u;for(const rr of[.55,.72]){g.beginPath();g.arc(...v,rr,q1,q1+d,d<0);g.stroke()}}});g.restore();
    const cs=Math.cos(r),sn=Math.sin(r);for(const v of T)glow(c)(g,x+(v[0]*cs-v[1]*s*sn)*u,y+(v[0]*sn+v[1]*s*cs)*u,.034,dim*.9)}
   if(rosette>.01)glow(a.k(1))(g,0,0,.12,rosette)},
  guide(g,label){const S=now();if(S.A!==2&&S.B!==2)return;const p=a.p,u=U(),T=build({...p,cond:'sas'},0),C=[0,1].map(k=>(T[0][k]+T[1][k]+T[2][k])/3);['A','B','C'].forEach((n,i)=>{const x=(T[i][0]-C[0])*u,y=(T[i][1]-C[1])*u,l=Math.hypot(x,y)||1;label(n,x+x/l*.09,y+y/l*.09,n,{size:1.15})})}
 }},
 learn:{
  about:'太い線と扇が、等しくすると決めた辺と角です。ほかの部分は自由に選んで三角形を作っています。「重ねる」にして、全部がぴたりと重なるか調べましょう。',
  tex(p){const s=size(build({...p,cond:'sas'},0)),L=v=>num(v,1),d=v=>num(deg(v),1),o=[{note:'もとの三角形（およその値）',tex:`\\begin{aligned}AB&=${L(s.c)}&BC&\\fallingdotseq ${L(s.a)}&CA&=${L(s.b)}\\\\\\angle A&=${d(s.A)}^\\circ&\\angle B&\\fallingdotseq ${d(s.B)}^\\circ&\\angle C&\\fallingdotseq ${d(s.C)}^\\circ\\end{aligned}`}],y="\\triangle ABC\\equiv\\triangle A'B'C'";
   if(p.cond==='sss')o.push({note:'3組の辺がそれぞれ等しい → いつも合同です',tex:`${y}`});if(p.cond==='sas')o.push({note:'2組の辺とその間の角がそれぞれ等しい → いつも合同です',tex:y});if(p.cond==='asa')o.push({note:'1組の辺とその両端の角がそれぞれ等しい → いつも合同です',tex:y});
   if(p.cond==='aaa')o.push({note:'3組の角が等しいだけでは、大きさのちがう三角形ができます（反例）',tex:"\\angle A=\\angle A',\\ \\angle B=\\angle B',\\ \\angle C=\\angle C'\\ \\not\\Rightarrow\\ "+y});
   if(p.cond==='ssa'){const T=other(p);o.push(T?{note:`$AB,\\ BC,\\ \\angle A$ が等しくても、$CA$ がちがう三角形ができます（反例）`,tex:`CA=${L(s.b)}\\quad\\text{と}\\quad CA\\fallingdotseq ${L(size(T).b)}`}:{note:'この長さと角では、たまたま形が1つに決まります。しかし、いつもそうなるわけではないので、合同条件には使えません。辺 AC を長くするか、角 A を小さくしてみましょう',tex:"\\text{別の三角形：なし}"})}return o},
  ask:['5つの条件のうち、いつも1つの形に決まるのはどれですか。','「2つの辺と間にない角」で、2種類の三角形が出る形を見つけましょう。','裏返して重なる三角形も、合同といえますか。']
 },
 check(){const p={c:6.6,b:7.6,A:36},s=size(build({...p,cond:'sas'},0));let ok=true;for(const cond of['sss','sas','asa'])for(let i=0;i<5;i++){const q=size(build({...p,cond},i));ok&&=Math.abs(q.a-s.a)<1e-6&&Math.abs(q.b-s.b)<1e-6&&Math.abs(q.c-s.c)<1e-6}const w=size(other(p)),z=size(build({...p,cond:'aaa'},1));return[['3つの合同条件では全部同じ形',ok],['間にない角の反例は、決めた3つが等しい',Math.abs(w.a-s.a)<1e-6&&Math.abs(w.c-s.c)<1e-6&&Math.abs(w.A-s.A)<1e-6&&Math.abs(w.b-s.b)>.1],['3つの角の反例',Math.abs(z.B-s.B)<1e-6&&Math.abs(z.a-s.a)>.1]]}
}};
