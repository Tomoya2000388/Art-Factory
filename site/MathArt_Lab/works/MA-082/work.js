// 接線の舞踊：曲線の上を進む光のダンサーが、その場所の接線の向きへ光の帯をのばす。割線の幅 h を 0 に近づけると接線になる
export default ({TAU,clamp,mix,mod,num,coef,signed,paren,css,blend,glow,smooth})=>{
 const f=(p,x)=>((p.a*x+p.b)*x+p.c)*x+p.d,df=(p,x)=>(3*p.a*x+2*p.b)*x+p.c,sec=(p,x,h)=>h?(f(p,x+h)-f(p,x))/h:df(p,x);
 // f'(x)=0 で符号が変わる所（極値）
 const ext=p=>{const A=3*p.a,B=2*p.b,C=p.c;if(!A)return B?[[-C/B,B>0?'min':'max']]:[];const D=B*B-4*A*C;if(D<=1e-12)return[];const s=Math.sqrt(D),x=[(-B-s)/2/A,(-B+s)/2/A].sort((u,v)=>u-v);return[[x[0],A>0?'max':'min'],[x[1],A>0?'min':'max']]};
 const poly=l=>{let o='';l.forEach((v,i)=>{const n=l.length-1-i,x=n>1?`x^{${n}}`:n?'x':'';if(Math.abs(v)<1e-9)return;o+=(o?(v<0?'-':'+'):v<0?'-':'')+(n?coef(Math.abs(v)):num(Math.abs(v)))+x});return o||'0'};
 return {
 hint:'なぞると、大きな光が曲線の上を動きます',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.6,still:6,
 params:[
  {k:'a',ja:'x³ の係数',tex:'a',min:-1,max:1,step:.05,v:.2,main:true,nice:[-.6,.6]},
  {k:'b',ja:'x² の係数',tex:'b',min:-2,max:2,step:.05,v:0,main:true,nice:[-.6,.6]},
  {k:'c',ja:'x の係数',tex:'c',min:-3,max:3,step:.05,v:-1.2,main:true,nice:[-2.2,1]},
  {k:'d',ja:'定数項',tex:'d',min:-2,max:2,step:.05,v:0},
  {k:'x',ja:'観測する点',tex:'x',min:-3.5,max:3.5,step:.05,v:-.5,main:true,nice:[-2,2]},
  {k:'h',ja:'割線の間かく',tex:'h',min:0,max:3,step:.05,v:1.6,main:true,nice:[.3,2.4]},
  {k:'n',ja:'ダンサーの数',min:4,max:160,v:104,main:true,nice:[40,130]},
  {k:'len',ja:'光の帯の長さ',min:.2,max:6,step:.1,v:2.6,main:true,nice:[1.2,5]},
  {k:'go',ja:'進む速さ',min:-2,max:2,step:.1,v:.5},
  {k:'veil',ja:'光の幕',min:0,max:1,step:.05,v:.5},
 ],
 presets:[
  {ja:'放物線の羽',p:{a:0,b:.6,c:0,d:-1.2,len:6,n:130,x:-1},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'二つの山谷',p:{a:.5,b:0,c:-2.6,len:4.2,n:150,h:.6,x:.6},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'一息の流れ',p:{a:-.2,b:.1,c:-.5,len:3.4,n:110,h:2.2,x:-1.6},colors:['#4be38a','#23c4a7','#5aa9ff','#b7f06a','#f6e58d']},
  {ja:'静かなゆるみ',p:{a:.1,b:-.5,c:0,d:1,len:1.6,n:70,h:1},colors:['#ffd773','#ffb347','#ff9a76','#fff1c9','#ff5d8f']}],
 create(a){let run=0,from=null;const U=()=>Math.min(a.w/3.9,a.h/2.5)*(a.w>1.4?1.05:1),X=()=>a.w/U();
  return {
  step(dt){run+=dt*a.p.go*.16},
  handles(){const u=U(),p=a.p,o=[{id:'x',x:p.x*u,y:clamp(-f(p,p.x)*u,-a.h*.95,a.h*.95),move:x=>a.set('x',clamp(x/u,-3.5,3.5))}];if(p.h>.12)o.push({id:'h',x:(p.x+p.h)*u,y:clamp(-f(p,p.x+p.h)*u,-a.h*.95,a.h*.95),move:x=>a.set('h',clamp(x/u-a.p.x,0,3))});return o},
  down(x,y,id){from=id;a.set('x',clamp(x/U(),-3.5,3.5))},move(x,y,id){if(from===id)a.set('x',clamp(x/U(),-3.5,3.5))},up(){from=null},
  draw(g,t){const e={...a.e},p=a.p,u=U(),W=[255,255,255],R=X()*1.15,n=p.n;g.globalCompositeOperation='lighter';
   const col=m=>m>=0?blend(a.k(0),a.k(4),clamp(m/5)):blend(a.k(2),a.k(3),clamp(-m/5));
   for(let i=0;i<n;i++){const x=(mod(i/n+run,1)*2-1)*R,m=df(e,x),q=1/Math.hypot(1,m),L=e.len*(.75+.25*Math.sin(t*1.3+i*.7)),y=f(e,x);if(Math.abs(y)*u>a.h*2.4)continue;const c=col(m),b=.45+.55*Math.pow(.5+.5*Math.sin(x*2.2-t*1.4),2),dx=q*L,dy=m*q*L,x0=(x-dx)*u,y0=-(y-dy)*u,x1=(x+dx)*u,y1=-(y+dy)*u;
    const G=g.createLinearGradient(x0,y0,x1,y1);G.addColorStop(0,css(c,0));G.addColorStop(.5,css(blend(c,W,.25),.3+.55*b));G.addColorStop(1,css(c,0));g.strokeStyle=G;g.lineWidth=a.l*(1+1.2*b);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
    // 進む向きに広がる、うすい幕
    if(p.veil>0){const k=.1*L;g.fillStyle=css(c,p.veil*.07*b);g.beginPath();g.moveTo(x*u,-y*u);g.lineTo((x+dx*.8-m*q*k)*u,-(y+dy*.8+q*k)*u);g.lineTo((x+dx*.8+m*q*k)*u,-(y+dy*.8-q*k)*u);g.fill()}
    glow(blend(c,W,.25))(g,x*u,-y*u,.026+.016*b,.95)}
   g.strokeStyle=css(W,.85);g.lineWidth=a.l*2.2;g.beginPath();for(let i=0;i<=160;i++){const x=(i/80-1)*R,y=clamp(-f(e,x)*u,-3,3);i?g.lineTo(x*u,y):g.moveTo(x*u,y)}g.stroke();
   for(const [x] of ext(e)){const y=-f(e,x)*u;if(Math.abs(x)<R){glow(a.k(4))(g,x*u,y,.19+.02*Math.sin(t*2),1);g.strokeStyle=css(a.k(4),.6);g.lineWidth=a.l*1.4;g.beginPath();g.moveTo(x*u-.3,y);g.lineTo(x*u+.3,y);g.stroke()}}
   // 割線が接線へ近づくようす
   const long=(x,y,m,c,al,w)=>{const q=1/Math.hypot(1,m)*9;g.strokeStyle=css(c,al);g.lineWidth=w;g.beginPath();g.moveTo((x-q)*u,-(y-m*q)*u);g.lineTo((x+q)*u,-(y+m*q)*u);g.stroke()},y=f(e,e.x),N=7;
   if(e.h>.02)for(let j=N;j>=1;j--){const h=e.h*j/N,m=sec(e,e.x,h);long(e.x,y,m,j===N?blend(a.k(1),W,.4):a.k(1),j===N?.85:.16+.05*(N-j),a.l*(j===N?1.8:1));glow(a.k(1))(g,(e.x+h)*u,-f(e,e.x+h)*u,j===N?.12:.035,j===N?1:.7)}
   long(e.x,y,df(e,e.x),W,.95,a.l*2.6);glow(blend(col(df(e,e.x)),W,.3))(g,e.x*u,-y*u,.24,1);glow(W)(g,e.x*u,-y*u,.07,1)},
  guide(g,label){const p=a.p,u=U(),y=f(p,p.x);g.strokeStyle='rgba(255,255,255,.4)';g.beginPath();g.moveTo(-a.w,0);g.lineTo(a.w,0);g.moveTo(0,-a.h);g.lineTo(0,a.h);g.stroke();label('X',a.w*.95,.06,'x');if(p.h>.05){const y2=f(p,p.x+p.h);g.strokeStyle='#ffd27a';g.lineWidth=2.4*a.g;g.setLineDash([6*a.g,5*a.g]);g.beginPath();g.moveTo(p.x*u,-y*u);g.lineTo((p.x+p.h)*u,-y*u);g.lineTo((p.x+p.h)*u,-y2*u);g.stroke();g.setLineDash([]);label('h',(p.x+p.h/2)*u,-y*u+(y2>y?.08:-.08),'h',{color:'#ffd27a',size:1.2});label('Q',(p.x+p.h)*u+.07,-y2*u-.08,'Q')}label('P',p.x*u-.08,-y*u-.09,'P',{size:1.2});for(const [x,k] of ext(p))if(Math.abs(x*u)<a.w*.95)label(k,x*u,-f(p,x)*u+(k==='max'?-.16:.16),k==='max'?'\\text{極大}':'\\text{極小}',{color:'#ffd27a'})}
 }},
 learn:{
  about:'白い直線が点 $P$ での接線、水色の直線が $P$ と $Q$ を通る割線です。金色の光は、接線が水平になる極大・極小の点です。',
  tex(p){const y=f(p,p.x),m=df(p,p.x),E=ext(p),z=-m*p.x+y,o=[{note:'関数と導関数',tex:`\\begin{aligned}f(x)&=${poly([p.a,p.b,p.c,p.d])}\\\\f'(x)&=${poly([3*p.a,2*p.b,p.c])}\\end{aligned}`}];o.push(p.h>0?{note:'割線の傾き（平均変化率）',tex:`\\dfrac{f(x+h)-f(x)}{h}\\fallingdotseq ${num(sec(p,p.x,p.h),4)}\\quad(x=${num(p.x)},\\ h=${num(p.h)})`}:{note:'h = 0 では分母が 0 になるので、割線は引けません。h を 0 に近づけた時の行き先（極限）が微分係数です。'},{note:'接線の傾き（微分係数）',tex:`f'(${num(p.x)})=\\lim_{h\\to 0}\\dfrac{f(${num(p.x)}+h)-f(${num(p.x)})}{h}\\fallingdotseq ${num(m,4)}`},{note:'接線の式（係数は丸めた値）',tex:Math.abs(m)<5e-4?`y=${num(z,3)}`:`y=${coef(m,3)}x${Math.abs(z)<5e-4?'':signed(z,3)}`},{note:Math.abs(m)<1e-9?"f'(x) = 0：接線は水平":m>0?"f'(x) > 0：この場所では増加":"f'(x) < 0：この場所では減少"});
   if(E.length)o.push({note:'極値',tex:E.map(([x,k])=>`\\text{極${k==='max'?'大':'小'}値 }${num(f(p,x),3)}\\ (x\\fallingdotseq ${num(x,3)})`).join('\\\\').replace(/^/,'\\begin{array}{l}')+'\\end{array}'});else o.push({note:'この関数には極値がありません。'});return o},
  table:p=>({head:['$h$','割線の傾き','接線とのずれ'],rows:[1,.5,.1,.01,.001].map(h=>[num(h,3),num(sec(p,p.x,h),4),num(sec(p,p.x,h)-df(p,p.x),4)])}),
  ask:['$h$ を小さくしていくと、水色の線は何に近づきますか。','接線が水平になる場所の左右で、光の色（傾きの符号）はどう変わりますか。','$x$ の係数を大きくしていくと、極大と極小が消えます。導関数で言うと、何が起きていますか。']
 },
 check(){const p={a:.4,b:-.3,c:-1.5,d:.2};return[['導関数',[-2,.3,1.7].every(x=>Math.abs((f(p,x+1e-5)-f(p,x-1e-5))/2e-5-df(p,x))<1e-6)],['極値で傾き0',ext(p).length===2&&ext(p).every(([x])=>Math.abs(df(p,x))<1e-9)],['極大のほうが高い',f(p,ext(p)[0][0])>f(p,ext(p)[1][0])],['x³ に極値はない',ext({a:1,b:0,c:0,d:0}).length===0]]}
}};
