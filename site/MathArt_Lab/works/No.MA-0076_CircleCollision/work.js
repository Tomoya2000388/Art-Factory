// 円と直線の交響：直線の群れが円を横切る。円の中心との距離が半径より小さいと2つ、等しいと1つの光がともる
export default ({TAU,PI,clamp,mix,mod,num,coef,signed,css,blend,glow})=>{
 // 円の中心から直線 y=mx+k までの距離と、共有点
 const meet=p=>{const d=Math.abs(p.m*p.x-p.y+p.k)/Math.sqrt(p.m**2+1),A=1+p.m**2,B=2*(p.m*(p.k-p.y)-p.x),C=p.x**2+(p.k-p.y)**2-p.r**2;let D=B*B-4*A*C;if(Math.abs(D)<1e-7)D=0;const s=Math.sqrt(Math.max(0,D)),x=D<0?[]:D?[(-B-s)/2/A,(-B+s)/2/A]:[-B/2/A];return{d,A,B,C,D,pt:x.map(v=>[v,p.m*v+p.k])}};
 return {
 hint:'円や直線をひっぱると、交点の光が動きます',colors:['#3aa0ff','#8a6bff','#ff6fb5','#ffd28a','#2de2c5'],glow:.6,still:5,
 params:[
  {k:'x',ja:'円の中心の x',tex:'p',min:-4,max:4,step:.1,v:0,main:true,nice:[-1.5,1.5]},
  {k:'y',ja:'円の中心の y',tex:'q',min:-4,max:4,step:.1,v:0,main:true,nice:[-1,1]},
  {k:'r',ja:'半径',tex:'r',min:.5,max:4.5,step:.1,v:3.2,main:true,nice:[2.2,4]},
  {k:'m',ja:'直線の傾き',tex:'m',min:-4,max:4,step:.05,v:.5,main:true,nice:[-1.5,1.5]},
  {k:'k',ja:'直線の切片',tex:'k',min:-6,max:6,step:.1,v:1.2,main:true,nice:[-2,2]},
  {k:'fam',ja:'直線の群れ',type:'pick',opts:[['par','平行にずらす'],['rot','1点で回す'],['net','2方向']],v:'par',main:true},
  {k:'n',ja:'群れの本数',min:0,max:120,v:56,main:true,nice:[30,100]},
  {k:'ring',ja:'重なる円の数',min:1,max:12,v:5,main:true,nice:[2,9]},
  {k:'go',ja:'群れの動き',min:-2,max:2,step:.1,v:.5},
 ],
 presets:[
  {ja:'一点から放つ',p:{fam:'rot',n:110,ring:4,m:.8,k:-4.4,r:2.8},colors:['#ffd773','#ffb347','#ff5d8f','#fff1c9','#ff9a76']},
  {ja:'格子の波紋',p:{fam:'net',n:72,ring:10,r:4.2,m:1,k:0},colors:['#0fd4ff','#5b5bff','#2be0a8','#b6f5ff','#2b7bff']},
  {ja:'接する瞬間',p:{m:0,k:3,r:3,n:40,ring:1},colors:['#ffffff','#7cc8ff','#8a6bff','#ffd98a','#ff8fd8']},
  {ja:'細い雨',p:{m:-4,k:2,n:120,ring:7,r:3.8},colors:['#ff8fd8','#b48cff','#66e0ff','#ffe0f4','#7f8cff']}],
 create(a){let run=0,grab=null;const U=()=>Math.min(a.w/5,a.h/3.75);
  const lines=()=>{const p={...a.e},u=U(),n=a.p.n,o=[],S=(Math.hypot(a.w,a.h)/u)*Math.sqrt(1+p.m*p.m);if(a.p.fam==='rot'){const X=a.p.x<0?a.w/u*.0:0,P=[X,p.m*X+p.k];for(let i=0;i<n;i++){const q=(i/n)*PI+run*.12;o.push([P[0],P[1],Math.cos(q),Math.sin(q),i/n])}}
   else for(let i=0;i<n;i++){const two=a.p.fam==='net'&&i%2,h=1/Math.sqrt(1+p.m*p.m),c=[h,p.m*h],f=mod(i/n+run*.018*(two?-1:1),1),w=(f*2-1)*S*h,q=two?[-c[1],c[0]]:c;o.push([-q[1]*w,q[0]*w,...q,f])}return o};
  return {
  step(dt){run+=dt*a.p.go},
  handles(){const u=U(),p=a.p,X=clamp(a.w/u*.62,0,3.4);const lx=Math.abs(p.m*X+p.k)*u<a.h*.93?X:0;return[{id:'c',x:p.x*u,y:-p.y*u,move:(x,y)=>{a.set('x',clamp(x/u,-4,4));a.set('y',clamp(-y/u,-4,4))}},{id:'r',x:(p.x+p.r*.7071)*u,y:-(p.y-p.r*.7071)*u,move:(x,y)=>a.set('r',clamp(Math.hypot(x/u-p.x,-y/u-p.y),.5,4.5))},{id:'k',x:lx*u,y:-(p.m*lx+p.k)*u,move:(x,y)=>a.set('k',clamp(-y/u-p.m*lx,-6,6))}]},
  down(x,y,id){const u=U(),p=a.p,X=x/u,Y=-y/u,on=Math.abs(p.m*X-Y+p.k)/Math.sqrt(1+p.m**2)<.35;grab={id,on,dk:p.k-(Y-p.m*X),dx:p.x-X,dy:p.y-Y,x:X,y:Y}},
  move(x,y,id){if(grab?.id!==id)return;const u=U(),p=a.p,X=x/u,Y=-y/u;if(grab.on)a.set('k',clamp(Y-p.m*X+grab.dk,-6,6));else if(Math.hypot(grab.x-p.x+0,grab.y-p.y)<99){a.set('x',clamp(X+grab.dx,-4,4));a.set('y',clamp(Y+grab.dy,-4,4))}},up(){grab=null},
  draw(g,t){const e={...a.e},p=a.p,u=U(),W=[255,255,255],cx=e.x*u,cy=-e.y*u,far=6;g.globalCompositeOperation='lighter';
   const G=g.createRadialGradient(cx,cy,0,cx,cy,e.r*u);G.addColorStop(0,css(a.k(1),.2));G.addColorStop(.8,css(a.k(0),.07));G.addColorStop(1,css(a.k(0),.2));g.fillStyle=G;g.beginPath();g.arc(cx,cy,e.r*u,0,TAU);g.fill();
   const L=lines(),R=Array.from({length:p.ring},(_,i)=>e.r*(1-i/p.ring));
   L.forEach(([x,y,c,s,f],i)=>{const b=(e.x-x)*c+(e.y-y)*s,h=Math.abs((e.x-x)*s-(e.y-y)*c),col=a.c(f*.999),pu=.5+.5*Math.sin(t*1.1+f*19);
    g.strokeStyle=css(col,.3);g.lineWidth=a.l*.9;g.beginPath();g.moveTo((x-c*far*3)*u,-(y-s*far*3)*u);g.lineTo((x+c*far*3)*u,-(y+s*far*3)*u);g.stroke();
    if(h<e.r){const w=Math.sqrt(e.r*e.r-h*h);g.strokeStyle=css(blend(col,W,.2),.3+.45*pu);g.lineWidth=a.l*(1+.8*pu);g.beginPath();g.moveTo((x+c*(b-w))*u,-(y+s*(b-w))*u);g.lineTo((x+c*(b+w))*u,-(y+s*(b+w))*u);g.stroke()}
    for(const r of R)if(h<r){const w=Math.sqrt(r*r-h*h),k=clamp(1-w/r*3.2),z=.02+.05*k*k;for(const q of[b-w,b+w])glow(blend(col,W,.2))(g,(x+c*q)*u,-(y+s*q)*u,z*(r===e.r?1.25:.9),r===e.r?.95:.55)}});
   R.forEach((r,i)=>{g.strokeStyle=css(blend(a.line(i/Math.max(1,p.ring)),W,i?.1:.6),i?.5:.95);g.lineWidth=a.l*(i?1.1:2.6);g.beginPath();g.arc(cx,cy,r*u,0,TAU);g.stroke()});
   // 主役の直線と交点
   const X=a.w/u*1.05,M=meet(e);g.strokeStyle=css(W,.95);g.lineWidth=a.l*2.8;g.beginPath();g.moveTo(-X*u,-(-e.m*X+e.k)*u);g.lineTo(X*u,-(e.m*X+e.k)*u);g.stroke();const near=clamp(1-Math.abs(M.d-e.r)*2.2);if(near>0){const f=(e.m*e.x-e.y+e.k)/(e.m**2+1),q=[e.x-e.m*f,e.y+f];glow(a.k(3))(g,q[0]*u,-q[1]*u,.5*near,.75*near)}
   for(const q of M.pt){glow(a.k(3))(g,q[0]*u,-q[1]*u,.26+.02*Math.sin(t*2),1);glow(W)(g,q[0]*u,-q[1]*u,.07,1)}},
  guide(g,label){const p=a.p,u=U(),M=meet(p),f=(p.m*p.x-p.y+p.k)/(p.m**2+1),H=[p.x-p.m*f,p.y+f];g.strokeStyle='rgba(255,255,255,.4)';g.beginPath();g.moveTo(-a.w,0);g.lineTo(a.w,0);g.moveTo(0,-a.h);g.lineTo(0,a.h);g.stroke();label('x',a.w*.95,.06,'x');label('y',.06,-a.h*.92,'y');g.strokeStyle='#ffd27a';g.lineWidth=2.6*a.g;g.beginPath();g.moveTo(p.x*u,-p.y*u);g.lineTo(H[0]*u,-H[1]*u);g.stroke();g.strokeStyle='#8fe8ff';g.beginPath();g.moveTo(p.x*u,-p.y*u);g.lineTo((p.x+p.r*.7071)*u,-(p.y-p.r*.7071)*u);g.stroke();label('d',(p.x+H[0])/2*u+.07,-(p.y+H[1])/2*u,'d',{color:'#ffd27a',size:1.3});label('r',(p.x+p.r*.35)*u+.07,-(p.y-p.r*.35)*u-.03,'r',{color:'#8fe8ff',size:1.3});M.pt.forEach((q,i)=>label('p'+i,q[0]*u,-q[1]*u-.12,`(${num(q[0],1)},${num(q[1],1)})`))}
 }},
 learn:{
  about:'白く太い直線が、いま式で調べている直線です。細い直線は、それを平行にずらしたり回したりした群れです。',
  tex(p){const M=meet(p),sq=(v,x)=>x===0?`${v}^2`:`(${v}${signed(-x)})^2`,rel=Math.abs(M.D)<1e-9?'=':M.d<p.r?'<':'>',ln=p.m===0?`y=${num(p.k)}`:`y=${coef(p.m)}x${p.k?signed(p.k):''}`,v3=(v,s)=>s+(v===1&&s?'':num(v,3));
   const eq=`${M.A===1?'':num(M.A,4)}x^2${M.B?(M.B<0?'-':'+')+coef(Math.abs(M.B),3)+'x':''}${M.C?signed(M.C,3):''}=0`;return[{note:'円と直線',tex:`${sq('x',p.x)}+${sq('y',p.y)}=${num(p.r**2)},\\quad ${ln}`},{note:'中心から直線までの距離と半径',tex:`d=\\dfrac{|mp-q+k|}{\\sqrt{m^2+1}}\\fallingdotseq ${num(M.d,3)}\\ ${rel}\\ r=${num(p.r)}`},{note:'y を消した二次方程式（係数は丸めた値）',tex:eq},{note:'判別式と共有点の数',tex:`D\\fallingdotseq ${num(M.D,2)}\\quad ${M.pt.length===2?'D>0\\text{：2個（交わる）}':M.pt.length===1?'D=0\\text{：1個（接する）}':'D<0\\text{：0個（はなれている）}'}`},...(M.pt.length?[{note:'共有点',tex:M.pt.map(q=>`(${num(q[0],2)},\\,${num(q[1],2)})`).join(',\\quad ')}]:[])]},
  ask:['直線を少しずつずらして、共有点がちょうど1個になる所をさがしましょう。その時の $d$ と $r$ は？','接する時、中心と接点を結ぶ線と直線は、どんな角度になりますか。','群れの中で、いちばん長く円を横切る直線はどこを通りますか。']
 },
 check(){const p={x:1,y:-.5,r:2.5,m:.7,k:.4},M=meet(p),t=meet({x:0,y:0,r:3,m:0,k:3});return[['共有点は円の上',M.pt.length===2&&M.pt.every(q=>Math.abs(Math.hypot(q[0]-1,q[1]+.5)-2.5)<1e-9)],['接する',t.pt.length===1&&t.d===3],['弦の長さ',Math.abs(Math.hypot(M.pt[0][0]-M.pt[1][0],M.pt[0][1]-M.pt[1][1])-2*Math.sqrt(2.5**2-M.d**2))<1e-9]]}
}};
