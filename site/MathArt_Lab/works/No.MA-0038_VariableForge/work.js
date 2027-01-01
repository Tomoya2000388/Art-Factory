// 文字式の鍛造：等式の左辺と右辺が、光の門の左半分と右半分を作る。値が等しい時だけ、門が1つにつながる
export default ({TAU,PI,clamp,mix,mod,smooth,num,signed,coef,paren,frac,gcd,css,blend,glow,line,noise})=>{
 const side=(k,c)=>k?c?`${coef(k)}x ${signed(c)}`:`${coef(k)}x`:num(c);
 // 両辺に同じ操作をした後の係数 [a,b,c,d]
 const forms=p=>{const {a,b,c,d}=p,o=[[a,b,c,d]];o.push([a,0,c,d-b]);o.push([a-c,0,0,d-b]);o.push(a!==c?[1,0,0,(d-b)/(a-c)]:o[2]);return o};
 const kind=p=>p.a!==p.c?'one':p.b===p.d?'all':'none';
 return {
 hint:'横になぞると x が変わり、門がくずれたり、つながったりします',colors:['#ffb45e','#ff5f8a','#6f7bff','#35d6e8','#fff0cf'],glow:.8,still:6,
 params:[
  {k:'x',ja:'x の値',tex:'x',min:-12,max:12,step:.1,v:4,main:true,nice:[-8,8]},
  {k:'a',ja:'左の x の係数',tex:'a',min:-6,max:6,v:3,main:true},
  {k:'b',ja:'左の定数',tex:'b',min:-12,max:12,v:-2,main:true},
  {k:'c',ja:'右の x の係数',tex:'c',min:-6,max:6,v:1,main:true},
  {k:'d',ja:'右の定数',tex:'d',min:-12,max:12,v:6,main:true},
  {k:'solve',ja:'つり合う x にする',type:'action',main:true,run:a=>{const p=a.p;if(p.a!==p.c)a.set('x',(p.d-p.b)/(p.a-p.c),true)}},
  {k:'step',ja:'両辺に同じ操作をする',type:'pick',opts:[[0,'もとの式'],[1,'定数をひく'],[2,'x の項をひく'],[3,'係数でわる']],v:0,learn:true,main:true,fixed:true},
  {k:'n',ja:'光の柱の数',min:6,max:70,v:38,nice:[20,60],main:true},
  {k:'form',ja:'門の形',type:'pick',opts:[['arch','丸い門'],['point','とがった門'],['shrine','まっすぐな門']],v:'arch',main:true},
  {k:'spark',ja:'火の粉',min:0,max:160,step:5,v:80},
 ],
 shuffle(p,r){if(p.a!==p.c&&r()<.7)p.x=(p.d-p.b)/(p.a-p.c)},
 presets:[
  {ja:'くずれた門',p:{x:7.5,a:2,b:3,c:-1,d:6,n:46}},
  {ja:'青い尖塔',p:{x:-3,a:2,b:1,c:-1,d:-8,form:'point',n:56},colors:['#7cc8ff','#3f6bff','#8a6bff','#2de2c5','#ffffff']},
  {ja:'朱の門',p:{x:5,a:4,b:-5,c:2,d:5,form:'shrine',n:30},colors:['#ff4d3d','#ff8a3c','#ff5fa2','#ffc861','#fff1c9']},
  {ja:'いつでもつり合う',p:{x:2,a:3,b:4,c:3,d:4,n:64,form:'arch'},colors:['#4be38a','#23c4a7','#5aa9ff','#b7f06a','#f6e58d']}],
 create(a){let from=null;
  const rd=a.random('spark'),S=Array.from({length:160},()=>[rd(),rd(),rd(),rd()]);
  const state=()=>{const e=a.e,L=e.a*e.x+e.b,R=e.c*e.x+e.d,d=L-R,real=(a.p.a*a.p.x+a.p.b)-(a.p.c*a.p.x+a.p.d);return{L,R,gap:Math.tanh(d/9),fit:Math.exp(-d*d*3)*(Math.abs(real)<.051?1:.35)}};
  return {
  down(x,y,id){from??={id,x,v:a.p.x,s:a.p.x}},
  move(x,y,id){if(from?.id!==id)return;const p=a.p,raw=from.v+(x-from.x)*7;let v=raw;if(p.a!==p.c){const s=(p.d-p.b)/(p.a-p.c);if(Math.abs(raw-s)<.35)v=s}a.set('x',v)},up(){from=null},
  draw(g,t){const p=a.p,n=p.n,{gap,fit}=state(),tall=a.h>a.w,W=Math.min(a.w*.94,1.55),floor=Math.min(a.h*.74,1.05),top=floor+Math.min(a.h*.8,1.25);g.globalCompositeOperation='lighter';
   const F=forms(p)[p.step],cL=[Math.abs(F[0]),Math.abs(F[1])],cR=[Math.abs(F[2]),Math.abs(F[3])];
   // 門の奥の光
   if(fit>.01){for(let i=0;i<44;i++){const q=-PI*(i+.5)/44,b=.5+.5*noise(i*.7,t*.35),r=mix(.5,1.9,b);const G=g.createLinearGradient(0,floor-.35,Math.cos(q)*r,floor-.35+Math.sin(q)*r);G.addColorStop(0,css(a.k(4),.2*fit));G.addColorStop(1,css(a.k(i%4),0));g.fillStyle=G;const h=.018+.02*b;g.beginPath();g.moveTo(0,floor-.35);g.lineTo(Math.cos(q-h)*r,floor-.35+Math.sin(q-h)*r);g.lineTo(Math.cos(q+h)*r,floor-.35+Math.sin(q+h)*r);g.fill()}glow(a.k(4))(g,0,floor-.4,.62*fit,.5*fit)}
   // 光の柱。左右それぞれ、値の差だけ高さがずれる
   for(const s of[-1,1]){const lift=-s*gap,mixc=s<0?cL:cR,tot=mixc[0]+mixc[1]||1;for(let i=0;i<n;i++){const f=(i+.5)/n,r=mix(.17,1,f)*W,hh=mix(.5,1,f)*(top-0)*.62*(1+.42*lift)+.0,q=f*tot,isX=q<mixc[0],C=isX?blend(a.k(0),a.k(1),q/(mixc[0]||1)):blend(a.k(2),a.k(3),(q-mixc[0])/(mixc[1]||1)),b=.5+.5*Math.sin(i*.8-t*1.5),w=gap*.02*Math.sin(t*1.1+i*.35)*(1-fit);
     g.beginPath();const y0=floor,ys=floor-hh,rise=r*.62;g.moveTo(s*r,y0);const N=14;
     if(p.form==='shrine'){g.lineTo(s*r+w,ys-rise*.55);g.lineTo(s*Math.abs(gap)*.12,ys-rise*.55-f*.04)}else{g.lineTo(s*r+w*.5,ys);for(let k=1;k<=N;k++){const u=k/N,z=p.form==='arch'?[Math.cos(u*PI/2),Math.sin(u*PI/2)]:[1-u*u*.55-u*.45,Math.pow(u,.72)];g.lineTo(s*(z[0]*r+Math.abs(gap)*.12*u)+w,ys-z[1]*rise)}}
     g.strokeStyle=css(C,(n>40?.4:.55)+.35*b);g.lineWidth=a.l*(1+1.2*b);g.stroke();
     // 柱を上る光
     const k=mod(i*.618+t*(.16+.05*(i%3)),1);glow(C)(g,s*r,floor-hh*k,.045,.9*Math.sin(k*PI));
     // 床への映りこみ
     const G=g.createLinearGradient(0,floor,0,floor+hh*.35);G.addColorStop(0,css(C,.28));G.addColorStop(1,css(C,0));g.strokeStyle=G;g.lineWidth=a.l;line(g,s*r,floor,s*(r*1.05),floor+hh*.35)}
    // 足もとの玉：大きい玉＝x、小さい玉＝1。中が空いた玉は負
    const neg=s<0?[F[0]<0,F[1]<0]:[F[2]<0,F[3]<0],cnt=[Math.round(mixc[0]),Math.min(24,Math.round(mixc[1]))],m=cnt[0]+cnt[1];let at=0;for(let j=0;j<m;j++){const X=j<cnt[0],z=X?.034:.017,c=X?a.k(0):a.k(3),x=s*mix(.17,1,(j+.5)/m)*W,y=floor+.1;if(X?neg[0]:neg[1]){g.strokeStyle=css(c,.95);g.lineWidth=a.l*1.6;g.beginPath();g.arc(x,y,z*.8,0,TAU);g.stroke()}else glow(c)(g,x,y,z*2.2,1);at++}}
   if(fit>.01){g.strokeStyle=css(a.k(4),fit*.8);g.lineWidth=a.l*1.5;line(g,0,floor-.02,0,floor-top*.62*.5);}
   for(let i=0;i<a.e.spark;i++){const [u,v,w,z]=S[i],k=mod(v+t*(.05+.09*w),1),x=(u*2-1)*W*1.05+.09*Math.sin(t*.8+z*9),y=floor-k*(top+.2);glow(z<.5?a.k(0):a.k(4))(g,x,y,.012+.016*z,Math.sin(k*PI)*(.35+.65*w))}},
  guide(g,label){const F=forms(a.p)[a.p.step],{L,R}=state(),W=Math.min(a.w*.94,1.55),y=-a.h*.78,x=Math.min(W*.6,.8),v=(k,c)=>k*a.p.x+c,l=v(F[0],F[1]),r=v(F[2],F[3]);label('L',-x,y,side(F[0],F[1]),{size:1.25});label('R',x,y,side(F[2],F[3]),{size:1.25});label('m',0,y,Math.abs(l-r)<.006?'=':l>r?'>':'<',{color:'#ffd27a',size:1.6});label('l',-x,y+.13,num(l),{color:'#ffd27a'});label('r',x,y+.13,num(r),{color:'#ffd27a'})}
 }},
 learn:{
  about:'左の柱は左辺、右の柱は右辺です。足もとの大きい玉が $x$、小さい玉が $1$ で、中が空いた玉は負です。両辺に同じ操作をしても、つり合う $x$ は変わりません。',
  tex(p){const F=forms(p),k=kind(p),o=[{note:'もとの等式',tex:`${side(F[0][0],F[0][1])}=${side(F[0][2],F[0][3])}`}];if(p.step>0)o.push({note:'両辺から左の定数をひく',tex:`${side(F[1][0],0)}=${side(F[1][2],F[1][3])}`});if(p.step>1)o.push({note:'両辺から右の $x$ の項をひく',tex:`${side(F[2][0],0)}=${num(F[2][3])}`});if(p.step>2&&k==='one')o.push({note:'両辺を $x$ の係数でわる',tex:`x=${frac(p.d-p.b,p.a-p.c)}`});
   o.push(k==='one'?{note:'この方程式の解',tex:`x=${frac(p.d-p.b,p.a-p.c)}`}:k==='all'?{note:'左辺と右辺が同じ式なので、どんな $x$ でも成り立ちます',tex:`0=0`}:{note:'$x$ の係数が同じで定数がちがうので、成り立つ $x$ はありません',tex:`0=${num(p.d-p.b)}`});
   o.push({note:'今の $x$ を代入した値',tex:`\\text{左辺}=${num(p.a*p.x+p.b)},\\quad \\text{右辺}=${num(p.c*p.x+p.d)}`});return o},
  table:p=>{const s=p.a!==p.c?Math.round((p.d-p.b)/(p.a-p.c)):0;return{head:['$x$','左辺','右辺'],rows:[-3,-2,-1,0,1,2,3].map(i=>[s+i,num(p.a*(s+i)+p.b),num(p.c*(s+i)+p.d)]),on:Math.abs(p.x-s)<.01?3:-1}},
  ask:['「両辺に同じ操作をする」を順に進めましょう。門の形が変わらないのは、なぜですか。','左右の $x$ の係数を同じにすると、門はどうなりますか。','解が $x=-2$ になる方程式を、いくつか作りましょう。'],
  moreTitle:'文字式と比例式',more:p=>[{note:'同じ文字の項は、係数をまとめられます（分配法則）',tex:`${side(p.a,0)} ${p.c<0?'-':'+'} ${side(Math.abs(p.c),0)}=(${p.a} ${signed(p.c)})x=${side(p.a+p.c,0)}`},{note:'比例式は、内側どうしと外側どうしの積が等しくなります',tex:`x:${Math.abs(p.a)+1}=${Math.abs(p.d)+1}:2\\ \\Rightarrow\\ 2x=${(Math.abs(p.a)+1)*(Math.abs(p.d)+1)}\\ \\Rightarrow\\ x=${frac((Math.abs(p.a)+1)*(Math.abs(p.d)+1),2)}`}]
 },
 check(){let ok=true;for(const [a,b,c,d] of[[3,-2,1,6],[2,1,-1,-8],[-5,7,2,3]]){const x=(d-b)/(a-c);ok&&=forms({a,b,c,d}).every(f=>Math.abs(f[0]*x+f[1]-f[2]*x-f[3])<1e-9)}return[['どの変形でも解が同じ',ok],['解が1つ・全部・なしの区別',kind({a:1,c:2,b:0,d:0})==='one'&&kind({a:1,c:1,b:2,d:2})==='all'&&kind({a:1,c:1,b:2,d:3})==='none']]}
}};
