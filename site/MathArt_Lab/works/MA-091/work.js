// 凹凸の舞踊：曲線から生える毛。生える側と長さは2階の導関数 f''、色は1階の導関数 f' で決まる。変曲点では毛の長さが0になる
export default ({TAU,PI,clamp,mix,num,coef,css,glow,smooth,blend})=>{
 // [f, f', f'']
 const F=(p,x)=>{const {a,b,A}=p,s=x+p.c;if(p.f==='mul'){const S=Math.sin(a*s),C=Math.cos(a*s),s2=Math.sin(b*s),c2=Math.cos(b*s);return[A*S*c2,A*(a*C*c2-b*S*s2),A*(-(a*a+b*b)*S*c2-2*a*b*C*s2)]}
  if(p.f==='quo'){const N=Math.sin(a*s),N1=a*Math.cos(a*s),N2=-a*a*N,D=1+b*x*x/4,D1=b*x/2,D2=b/2,q=N1*D-N*D1;return[A*N/D,A*q/D**2,A*((N2*D-N*D2)/D**2-2*D1*q/D**3)]}
  const h=a*s+b*Math.sin(s),h1=a+b*Math.cos(s),h2=-b*Math.sin(s);return[A*Math.sin(h),A*Math.cos(h)*h1,A*(-Math.sin(h)*h1*h1+Math.cos(h)*h2)]};
 // 符号が変わる所を二分法で求める
 const roots=(p,k,L)=>{const o=[],n=400;let x0=-L,v0=F(p,x0)[k];for(let i=1;i<=n;i++){const x=-L+2*L*i/n,v=F(p,x)[k];if(v0*v<0){let l=x0,r=x;for(let j=0;j<40;j++){const m=(l+r)/2;F(p,m)[k]*v0>0?l=m:r=m}o.push([(l+r)/2,v0<0?1:-1])}x0=x;v0=v}return o};
 return {
 hint:'なぞると、毛並みがなびいて波が動きます',colors:['#3aa0ff','#2de2c5','#ffe2a0','#ff9a5a','#ff5fa2'],glow:.7,still:6,
 params:[
  {k:'f',ja:'関数の組み合わせ',type:'pick',opts:[['mul','積'],['quo','商'],['cmp','合成']],v:'cmp',main:true},
  {k:'a',ja:'波の細かさ',tex:'a',min:.5,max:4,step:.1,v:1.3,main:true,nice:[.8,2.4]},
  {k:'b',ja:'もう一つの係数',tex:'b',min:0,max:3,step:.1,v:1.2,main:true,nice:[.4,2]},
  {k:'A',ja:'高さ',tex:'A',min:.2,max:2,step:.05,v:1,main:true,nice:[.7,1.5]},
  {k:'c',ja:'横へのずれ',tex:'c',min:-3.14,max:3.14,step:.02,v:.4,main:true},
  {k:'L',ja:'見る範囲',tex:'|x|\\leqq L',min:1,max:7,step:.1,v:3.6,learn:true,nice:[2.6,5.5]},
  {k:'len',ja:'毛の長さ',min:.1,max:1.5,step:.05,v:.7,main:true,nice:[.4,1.1]},
  {k:'n',ja:'毛の数',unit:'本',min:80,max:900,step:10,v:460,nice:[300,700]},
  {k:'lay',ja:'重ねる曲線の数',min:1,max:7,v:4,main:true,nice:[2,6]},
  {k:'wind',ja:'風',min:0,max:1,step:.05,v:.45},
 ],
 presets:[
  {ja:'孔雀',p:{f:'mul',a:1.6,b:.7,len:1.1,lay:3,n:640,A:1.2},colors:['#2b7bff','#0fd4ff','#2be0a8','#b7f06a','#ffd773']},
  {ja:'静かな山',p:{f:'quo',a:1.5,b:1.4,A:1.7,len:.9,lay:5,c:1.56,L:4.4},colors:['#5b3dff','#8a6bff','#ff8fd8','#ffb3a0','#ffe2a8']},
  {ja:'一すじの羽',p:{f:'cmp',a:1,b:.6,lay:1,len:1.4,n:900,A:1.3,L:3.2},colors:['#ffffff','#cfe4f2','#7cc8ff','#b48cff','#ff8fd8']},
  {ja:'炎の行進',p:{f:'cmp',a:2,b:1.6,lay:6,len:.5,L:3.2},colors:['#7a2bff','#ff3d6e','#ff6a2a','#ffc861','#fff1c9']}],
 create(a){let hand=null,push=0,vx=0;const W=()=>a.w*1.02,YS=.42;
  const now=()=>({...a.p,...a.e,f:a.p.f});
  const layer=(p,j)=>{const M=p.lay,c0=Math.floor(M/2),u=(j-c0)/Math.max(1,c0);return{q:{...p,A:p.A*(1-.28*Math.abs(u)),c:p.c+u*.55},off:u*.34*Math.min(1,(M-1)/3)*a.h}};
  return {
  step(dt){push*=Math.exp(-dt*1.5);vx*=Math.exp(-dt*3)},
  hover(x,y){vx=clamp(vx+(hand?x-hand[0]:0)*2,-1,1);hand=[x,y];push=Math.min(1,push+.08)},
  down(x,y,id){this.d??={id,x,y};hand=[x,y];push=1},
  move(x,y,id){if(this.d?.id!==id)return;const L=a.p.L;let c=a.p.c-(x-this.d.x)*L/a.w;c=c>3.14?c-6.28:c<-3.14?c+6.28:c;a.set('c',c);a.e.c=c;a.set('A',clamp(a.p.A-(y-this.d.y)*.8,.2,2));vx=clamp(vx+(x-this.d.x)*3,-1,1);this.d.x=x;this.d.y=y;hand=[x,y];push=1},up(){this.d=null},
  draw(g,t){const p=now(),L=p.L,w=W(),X=x=>x/L*w,N=Math.round(p.n*(a.small?.6:1)),B=22;g.globalCompositeOperation='lighter';g.lineCap='round';
   for(let j=0;j<a.p.lay;j++){const {q,off}=layer({...p,lay:a.p.lay},j),near=j===Math.floor(a.p.lay/2)||a.p.lay===1?1:.62,big=q.A*Math.max(1,q.a*q.a)*.8,b1=q.A*Math.max(.6,q.a)*.8,paths=Array.from({length:B*2},()=>[]);
    for(let i=0;i<N;i++){const x=-L+2*L*(i+.5)/N,[y,d,e]=F(q,x),m=d*YS*L/w,h=Math.hypot(1,m),z=Math.tanh(e/big),l=z*a.e.len*.62*(1+.16*Math.sin(i*2.4)),px=X(x),py=off-y*YS;
     // f''>0 なら上、f''<0 なら下へのばす。根もとだけ、わずかに接線と反対へ傾ける
     let ux=-m/h*.22,uy=-1,sw=a.e.wind*(.35*Math.sin(t*1.25-x*1.4+j)+.12*Math.sin(t*2.3+i*.3))+vx*.4;if(hand&&push>.02){const r=Math.hypot(px-hand[0],py-hand[1]);sw+=push*1.5*Math.exp(-r*r*9)*Math.sign(px-hand[0]||1)}
     const k=(.5+.5*Math.tanh(d/b1)),lit=Math.abs(z)*.7+.3>.62+.3*Math.sin(i*1.7)?1:0,bi=Math.min(B-1,Math.floor(k*B))+lit*B,tx=px+ux*l,ty=py+uy*l;paths[bi].push(px,py,px+ux*l*.55,py+uy*l*.55,tx+sw*Math.abs(l)*.9,ty+Math.abs(sw)*l*.18)}
    paths.forEach((s,i)=>{if(!s.length)return;g.strokeStyle=css(a.line((i%B)/(B-1)),(i>=B?.62:.34)*near*mix(1.25,.8,clamp(N/800)));g.lineWidth=a.l*(i>=B?1.25:.95);g.beginPath();for(let k=0;k<s.length;k+=6){g.moveTo(s[k],s[k+1]);g.quadraticCurveTo(s[k+2],s[k+3],s[k+4],s[k+5])}g.stroke()});
    // 曲線そのもの。色は f' で変わる
    g.lineWidth=a.l*(near===1?2.2:1.3);for(let c=0;c<48;c++){const x0=-L+2*L*c/48;g.strokeStyle=css(blend(a.line(.5+.5*Math.tanh(F(q,x0+L/48)[1]/b1)),[255,255,255],.35),.85*near);g.beginPath();for(let i=0;i<=5;i++){const x=x0+2*L*i/240;i?g.lineTo(X(x),off-F(q,x)[0]*YS):g.moveTo(X(x),off-F(q,x)[0]*YS)}g.stroke()}
    for(let i=0;i<2;i++){const u=(t*.05+i/2+j*.13)%1,x=-L+2*L*u;glow([255,255,255])(g,X(x),off-F(q,x)[0]*YS,.04,near*Math.sin(PI*u))}}},
  guide(g,label){const p=a.p,L=p.L,w=W(),X=x=>x/L*w,j=Math.floor(p.lay/2),{q,off}=layer(p,j),P=x=>[X(x),off-F(q,x)[0]*YS];g.strokeStyle='#fff';const R=roots(q,1,L),I=roots(q,2,L),big=R.length+I.length>9;R.forEach(([x,s],i)=>{const [u,v]=P(x);g.fillStyle='#fff';g.beginPath();g.arc(u,v,5*a.g,0,TAU);g.fill();if(!big||i%2===0)label('r'+i,u,v+(s>0?20:-20)*a.g,s>0?'\\text{極小}':'\\text{極大}')});I.forEach(([x],i)=>{const [u,v]=P(x),r=6*a.g;g.fillStyle='#000';g.beginPath();g.moveTo(u,v-r);g.lineTo(u+r,v);g.lineTo(u,v+r);g.lineTo(u-r,v);g.closePath();g.fill();g.stroke();if(!big)label('i'+i,u+30*a.g,v-14*a.g,'\\text{変曲点}',{color:'#ffe2a0',size:.85})});
   const x=L*.8*Math.sin(a.t*.25),[u,v]=P(x),m=F(q,x)[1]*YS*L/w,h=Math.hypot(1,m)/.3;g.beginPath();g.moveTo(u-1/h,v+m/h);g.lineTo(u+1/h,v-m/h);g.lineWidth=2.5*a.g;g.stroke()},
  facts(){const p=a.p,{q}=layer(p,Math.floor(p.lay/2)),x=p.L*.8*Math.sin(a.t*.25);return{x,v:F(q,x),q}}
 }},
 learn:{live:true,
  about:'毛は、曲線が曲がっていく側（$f\'\'(x)>0$ なら上、$f\'\'(x)<0$ なら下）に生え、曲がりが強いほど長くなります。色は $f\'(x)$ で決まり、減少から増加へ、最初の色から最後の色に変わります。補助線と下の値は、まん中の曲線のものです。',
  tex(p,f){const q=f.q||p,A=coef(q.A),c=num(q.c),X=Math.abs(q.c)<.005?'x':`(x${q.c<0?'-':'+'}${num(Math.abs(q.c))})`,a=coef(q.a),b=coef(q.b),t=X==='x'?'x':'t',sub=X==='x'?'':`\\quad (t=${X.slice(1,-1)})`,o=[];
   if(p.f==='mul')o.push({note:'2つの関数の積',tex:`f(x)=${A}\\sin ${a}${t}\\cos ${q.b?b+t:'0'}${sub}`},{note:'積の微分',tex:'(uv)\'=u\'v+uv\''},{note:'導関数',tex:`f'(x)=${A}(${a}\\cos ${a}${t}\\cos ${q.b?b+t:'0'}${q.b?`-${b}\\sin ${a}${t}\\sin ${b}${t}`:''})`});
   else if(p.f==='quo')o.push({note:'2つの関数の商',tex:`f(x)=\\dfrac{${A}\\sin ${a}${t}}{1+${num(q.b/4,3)}x^2}${sub}`},{note:'商の微分',tex:'\\left(\\dfrac{u}{v}\\right)\'=\\dfrac{u\'v-uv\'}{v^2}'},{note:'導関数',tex:`f'(x)=\\dfrac{${A}\\{${a}\\cos ${a}${t}\\,(1+${num(q.b/4,3)}x^2)-${num(q.b/2,3)}x\\sin ${a}${t}\\}}{(1+${num(q.b/4,3)}x^2)^2}`});
   else o.push({note:'合成関数',tex:`f(x)=${A}\\sin(${a}${t}${q.b?`+${b}\\sin ${t}`:''})${sub}`},{note:'合成関数の微分',tex:'\\dfrac{dy}{dx}=\\dfrac{dy}{du}\\cdot\\dfrac{du}{dx}'},{note:'導関数',tex:`f'(x)=${A}\\cos(${a}${t}${q.b?`+${b}\\sin ${t}`:''})\\cdot(${num(q.a)}${q.b?`+${b}\\cos ${t}`:''})`});
   if(f.v)o.push({note:`接線のある点 x ≒ ${num(f.x)}：${f.v[1]>0?'増加':'減少'}、${f.v[2]>0?'下に凸':'上に凸'}`,tex:`f'(x)\\fallingdotseq ${num(f.v[1])},\\quad f''(x)\\fallingdotseq ${num(f.v[2])}`});return o},
  table:()=>({head:['','$f\'\'(x)>0$','$f\'\'(x)<0$'],rows:[['$f\'(x)>0$','増加・下に凸','増加・上に凸'],['$f\'(x)<0$','減少・下に凸','減少・上に凸']]}),
  ask:['毛の長さが 0 になる点では、曲線の曲がり方はどう変わりますか。','極大の点では、毛は上と下のどちらに生えていますか。','$b=0$ にすると、どの組み合わせも同じ形になります。なぜですか。'],
 },
 check(){const o=[];for(const f of['mul','quo','cmp']){const p={f,a:1.3,b:.9,A:1.1,c:.3},h=1e-4;o.push([`${f} の導関数`,[-2,-.4,.7,1.9].every(x=>Math.abs((F(p,x+h)[0]-F(p,x-h)[0])/2/h-F(p,x)[1])<1e-6)],[`${f} の2階の導関数`,[-2,-.4,.7,1.9].every(x=>Math.abs((F(p,x+h)[1]-F(p,x-h)[1])/2/h-F(p,x)[2])<1e-6)])}return o}
}};
