// 反比例の絹：xy=a の曲線に接する糸を何本もはると、糸だけで双曲線の絹が見えてくる
export default ({TAU,PI,clamp,mix,mod,num,css,blend,glow,line})=>{
 const f=(a,x)=>a/x;
 const tangent=(a,x)=>[2*x,2*a/x]; // 点(x, a/x)での接線が、x軸・y軸と交わる所
 return {
 hint:'なぞった所を通るように、曲線が変わります',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffe0b0'],glow:.6,still:6,
 params:[
  {k:'a',ja:'比例定数（面積）',tex:'a',min:-24,max:24,step:.5,v:6,main:true,nice:[2,14]},
  {k:'look',ja:'織り方',type:'pick',opts:[['silk','接する糸'],['rect','同じ面積の長方形'],['wave','重なる曲線']],v:'silk',main:true},
  {k:'n',ja:'糸の本数',min:6,max:140,v:70,main:true,nice:[36,110]},
  {k:'both',ja:'a と −a を重ねる',type:'toggle',v:true,main:true},
  {k:'x',ja:'長方形の横の長さ',tex:'x',min:.5,max:12,step:.1,v:3,main:true,nice:[1,8]},
  {k:'flow',ja:'点が動く速さ',min:0,max:2,step:.05,v:.6},
  {k:'range',ja:'目もりの範囲',min:6,max:20,v:10,nice:[7,14]},
 ],
 fix(p){if(p.a===0)p.a=.5},
 presets:[
  {ja:'面積の階段',p:{look:'rect',a:8,n:40,both:true},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#8fb7c9']},
  {ja:'水の輪郭',p:{look:'wave',a:10,n:60,both:true},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'一対の羽',p:{look:'silk',a:4,n:120,both:false},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'ひろがる星',p:{look:'silk',a:1.5,n:90,both:true},colors:['#ffffff','#cfe4f2','#7cc8ff','#8a6bff','#ff8fd8']}],
 create(a){let press=null,run=0;
  const U=()=>Math.max(a.w,a.h)*1/a.e.range,xs=(A,i,n)=>{const u=U(),lo=Math.log(Math.abs(A)*u/(a.h*2.6)),hi=Math.log(a.w*1.3/u);return Math.exp(mix(Math.min(lo,hi-1),hi,(i+.5)/n))};
  const pull=(x,y)=>{const u=U(),v=-(x*y)/u/u;if(Math.abs(v)>=.25)a.set('a',v)};
  return {
  step(dt){run+=dt*a.e.flow},
  down(x,y,id){press=id;pull(x,y)},move(x,y,id){if(press===id)pull(x,y)},up(){press=null},
  handles(){const u=U(),x=a.p.x,y=f(a.p.a,x);return[{id:'p',x:x*u,y:-clamp(y*u,-a.h*.97,a.h*.97),move:X=>a.set('x',clamp(X/u,.5,12))}]},
  draw(g,t){const p=a.p,u=U(),n=p.n;g.globalCompositeOperation='lighter';
   const part=(A,dim,w0)=>{const sg=Math.sign(A);for(const s of[-1,1]){
     if(p.look==='silk')for(let i=0;i<n;i++){const x=xs(A,mod(i+run*.8,n),n),[X,Y]=tangent(A,x),q=mod(i+run*.8,n)/n,e=Math.min(1,q*8,(1-q)*8),b=.5+.5*Math.sin(q*13-t*1.2+w0),c=a.line(q);g.strokeStyle=css(c,dim*e*(.22+.5*b*b));g.lineWidth=a.l*(.9+.5*b);line(g,s*X*u,0,0,-s*Y*u)}
     else if(p.look==='rect')for(let i=0;i<n;i++){const q=mod(i+run*.5,n)/n,x=xs(A,q*n,n),y=f(A,x),e=Math.min(1,q*8,(1-q)*8),b=.5+.5*Math.sin(q*11-t*1.4+w0),c=a.line(q);g.beginPath();g.rect(0,0,s*x*u,-s*y*u);g.fillStyle=css(c,dim*e*clamp(.5/n,.004,.03));g.fill();g.strokeStyle=css(c,dim*e*(.14+.5*b*b));g.lineWidth=a.l*(.9+.6*b);g.stroke()}
     else for(let i=1;i<=n;i++){const q=i/n,k=A*Math.pow(q*1.9,1.5),b=.5+.5*Math.sin(q*15-t*1.3+w0),c=a.line(q);g.strokeStyle=css(c,dim*(.2+.6*b*b));g.lineWidth=a.l*(.9+.6*b);g.beginPath();for(let j=0;j<=60;j++){const x=xs(k,j-.5,60),y=f(k,x)*(1+.05*(1-Math.abs(q*1.9-1))*Math.sin(x*1.3+t+i*.3)*(Math.abs(q*1.9-1)>.05));j?g.lineTo(s*x*u,-s*y*u):g.moveTo(s*x*u,-s*y*u)}g.stroke()}
     // 曲線そのものと、その上を動く点
     g.strokeStyle=css(blend(a.k(4),[255,255,255],.4),dim*.95);g.lineWidth=a.l*1.7;g.beginPath();for(let j=0;j<=90;j++){const x=xs(A,j-.5,90),y=f(A,x);j?g.lineTo(s*x*u,-s*y*u):g.moveTo(s*x*u,-s*y*u)}g.stroke();
     for(let j=0;j<7;j++){const q=mod(run*.09+j/7+w0*.03,1),x=xs(A,q*60,60);for(let k=0;k<5;k++){const x2=xs(A,mod(q-k*.006,1)*60,60);glow(a.line(q))(g,s*x2*u,-s*f(A,x2)*u,.06-.009*k,Math.sin(q*PI)*(1-k*.2)*dim)}}}};
   part(a.e.a||.5,1,0);if(p.both)part(-a.e.a||-.5,.75,2);
   const x=a.e.x,y=f(a.e.a||.5,x),c=a.k(4);g.fillStyle=css(c,.1);g.strokeStyle=css(c,.75);g.lineWidth=a.l*1.4;for(const s of[1,-1]){g.beginPath();g.rect(0,0,s*x*u,-s*y*u);g.fill();g.stroke();glow(c)(g,s*x*u,-s*y*u,.09,1)}glow(a.k(1))(g,0,0,.1,.6)},
  guide(g,label){const p=a.p,u=U(),x=p.x,y=f(p.a,x),Y=clamp(-y*u,-a.h*.9,a.h*.9);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);g.strokeStyle='#fff';g.lineWidth=1.5*a.g;line(g,-a.w,0,a.w,0);line(g,0,-a.h,0,a.h);g.lineWidth=a.g;for(let i=-Math.floor(a.w/u);i<=a.w/u;i++)line(g,i*u,-.012,i*u,.012);for(let i=-Math.floor(a.h/u);i<=a.h/u;i++)line(g,-.012,i*u,.012,i*u);
   g.strokeStyle='#ffd27a';g.lineWidth=2.5*a.g;for(const s of[-1,1]){g.beginPath();for(let j=0;j<=90;j++){const X=xs(p.a,j-.5,90);j?g.lineTo(s*X*u,-s*f(p.a,X)*u):g.moveTo(s*X*u,-s*f(p.a,X)*u)}g.stroke()}g.fillStyle='rgba(255,210,122,.22)';g.fillRect(0,0,x*u,-y*u);label('O',-.05,p.a>0?.06:-.06,'O');label('x',Math.min(x*u/2,a.w-.1),p.a>0?.07:-.07,`x=${num(x)}`);label('y',-.17,Y/2,`y${Math.abs(y-+y.toFixed(2))<1e-9?'=':'\\fallingdotseq '}${num(y)}`);if(x*u>.3&&Math.abs(Y)>.12)label('s',x*u/2,Y/2,`xy=${num(p.a)}`,{color:'#ffd27a',size:1.15})}
 }},
 learn:{
  about:'明るい曲線が反比例のグラフです。角が曲線の上にある長方形は、どれも面積が同じになります。$x=0$ の時の $y$ はないので、曲線は $y$ 軸と交わりません。',
  tex:p=>[{note:'反比例の式',tex:`y=${p.a<0?'-':''}\\dfrac{${num(Math.abs(p.a))}}{x}\\qquad(x\\neq0)`},{note:'$x$ と $y$ の積は、いつも同じです',tex:`xy=${num(p.a)}`},{note:'今の長方形',tex:`${num(p.x)}\\times ${num(Math.abs(p.a)/p.x)}${Math.abs(Math.abs(p.a)/p.x-+(Math.abs(p.a)/p.x).toFixed(2))<1e-9?'=':'\\fallingdotseq '}${num(Math.abs(p.a))}`}],
  table:p=>({head:['$x$','反比例 $y=a\\div x$','比例 $y=ax$'],rows:[-4,-2,-1,0,1,2,4].map(x=>[x,x?num(f(p.a,x)):'なし',num(p.a*x)])}),
  ask:['$x$ を2倍、3倍にすると、$y$ は何倍になりますか。','比例定数を負にすると、曲線はどの部分に現れますか。','曲線は $x$ 軸に近づきますが、交わりません。なぜですか。'],
  more:()=>[{note:'糸は、曲線に1点だけでふれる直線（接線）です。糸と軸で囲まれた三角形の面積も、いつも同じです',tex:'\\dfrac12\\times 2x\\times\\dfrac{2a}{x}=2a'}]
 },
 check(){let ok=true;for(const x of[.5,1,2.7,9]){const [X,Y]=tangent(6,x);ok&&=Math.abs(x/X+f(6,x)/Y-1)<1e-9&&Math.abs(X*Y/2-12)<1e-9}return[['積が一定',[-3,.7,5].every(x=>Math.abs(x*f(6,x)-6)<1e-9)],['糸は曲線の点を通り、三角形の面積が一定',ok]]}
}};
