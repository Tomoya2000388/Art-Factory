// 放物線の噴水：頂点から横へ等間隔で進む光が、y=ax² の高さをたどる。まわりにも同じ放物線をぐるりと回して噴水にする
export default ({TAU,PI,clamp,mix,mod,num,coef,paren,css,blend,glow,line})=>{
 const f=(a,x)=>a*x*x,XR=6,YR=18; // 画面の端が x=6、高さいっぱいが y=18
 return {
 hint:'なぞると噴水の開き方が変わります（上は正、下は負）',colors:['#fff3d0','#7ce8ff','#4a8bff','#a06bff','#ff7fc0'],glow:.7,still:7,
 params:[
  {k:'a',ja:'比例定数',tex:'a',min:-4,max:4,step:.05,v:-.8,main:true,nice:[-2,2]},
  {k:'range',ja:'x の範囲',tex:'|x|\\leqq',min:1,max:6,step:.1,v:5,main:true,nice:[3.5,6]},
  {k:'n',ja:'光の粒の数',min:20,max:1400,step:10,v:760,main:true,nice:[400,1200]},
  {k:'jet',ja:'まわりの噴き出し口の数',min:1,max:60,v:30,main:true,nice:[14,48]},
  {k:'both',ja:'a と −a をくらべる',type:'toggle',v:false,main:true},
  {k:'tier',ja:'段の数',min:1,max:3,v:2,main:true,if:p=>!p.both},
  {k:'deep',ja:'上から見る角度',min:0,max:.5,step:.01,v:.2,nice:[.08,.35]},
  {k:'speed',ja:'x が進む速さ',min:0,max:2,step:.05,v:.7},
  {k:'px',ja:'調べる x',tex:'x',min:-6,max:6,step:.5,v:2,learn:true,fixed:true},
 ],
 fix(p){if(Math.abs(p.a)<.04)p.a=.05},
 presets:[
  {ja:'光の杯',p:{a:.6,tier:1,jet:44,n:1000,range:5.4},colors:['#fff1c9','#ffd773','#ffb347','#ff7a5c','#ff5fa2']},
  {ja:'上と下の花',p:{a:1.1,both:true,jet:28,n:1200},colors:['#ffffff','#ff8fd8','#b48cff','#7f8cff','#66e0ff']},
  {ja:'高い水柱',p:{a:-3.2,tier:3,jet:20,n:900,range:3},colors:['#e8fffb','#2de2c5','#0fd4ff','#2b7bff','#5b5bff']},
  {ja:'広いアーチ',p:{a:-.45,tier:1,jet:60,n:700,range:6,deep:.08},colors:['#ffd98a','#ff9a76','#ff5d8f','#c79bff','#7cc8ff']}],
 create(a){let from=null;const rd=a.random('jet'),R=Array.from({length:1400},()=>[rd(),rd(),rd()]);
  const Sx=()=>Math.min(a.w,1.75)*.95/XR,Sy=()=>a.h*1.62/YR;
  const vertex=()=>a.p.both?0:a.e.a<0?-a.h*.74:a.h*.74;
  const set=(x,y)=>{const v=vertex(),X=x/Sx(),Y=(v-y)/Sy();if(Math.abs(X)>.35)a.set('a',clamp(Y/(X*X),-4,4))};
  return {
  // 縦になぞる：上へ行くほど a が大きくなる
  down(x,y,id){from??={id,y,a:a.p.a}},move(x,y,id){if(from?.id!==id)return;let v=from.a+(from.y-y)*2.4;a.set('a',v)},up(){from=null},
  handles(){const x=a.p.px,y=vertex()-f(a.p.a,x)*Sy();return a.guide&&Math.abs(x)>.4&&Math.abs(y)<a.h?[{id:'P',x:x*Sx(),y,move:set}]:[]},
  draw(g,t){const p=a.p,X=a.e.range,sx=Sx(),sy=Sy(),V=vertex();g.globalCompositeOperation='lighter';
   const fountain=(A,v,k,dim,seed,main)=>{const m=p.jet,end=Math.min(X,Math.sqrt(a.h*2.1/sy/Math.abs(A)));const at=(q,x)=>[Math.cos(q)*x*sx*k,v-f(A,x)*sy*k+Math.sin(q)*x*sx*k*a.e.deep];
     // 水面の光
     const yb=v-f(A,end)*sy*k,rx=end*sx*k;for(let i=0;i<4;i++){const r=mod(t*.18+i/4,1);g.strokeStyle=css(a.k(2),(1-r)*.45*dim);g.lineWidth=a.l;g.beginPath();g.ellipse(0,yb,rx*(.25+.95*r),rx*(.25+.95*r)*Math.max(.03,a.e.deep),0,0,TAU);g.stroke()}
     for(let j=0;j<m;j++){const q=(j+.5)/m*TAU+seed+t*.03,b=.5+.5*Math.sin(j*2.4+t*1.2),c=a.line(.2+.8*(.5+.5*Math.sin(q))),fr=.55+.45*Math.sin(q),G=g.createLinearGradient(0,v,0,yb);G.addColorStop(0,css(a.k(0),.85*dim*fr));G.addColorStop(.35,css(c,.8*dim*fr*(.5+.5*b)));G.addColorStop(1,css(c,.14*dim));g.strokeStyle=G;for(const z of[0,.018,-.018]){g.lineWidth=a.l*(z?.7:1.5);g.beginPath();for(let i=0;i<=30;i++){const P=at(q+z*3,i/30*end);i?g.lineTo(...P):g.moveTo(...P)}g.stroke()}}
     // 粒：x は一定の速さで進む。だから、縦の間かくは 1:3:5:7… と広がる
     const N=Math.round(p.n/(p.both?2:p.tier)),per=Math.max(1,Math.ceil(N/m));for(let i=0;i<N;i++){const j=i%m,q=(j+.5)/m*TAU+seed+t*.03,z=mod((Math.floor(i/m)+R[j][0])/per+t*.16*a.e.speed,1),x=z*end,[px,py]=at(q,x);if(Math.abs(py)>a.h+.1)continue;const c=a.line(clamp(.1+z*.9));glow(blend(a.k(0),c,z))(g,px,py,(.02+.022*R[i%1400][1])*(.8+.3*Math.sin(q)),(1-z*.45)*Math.min(1,z*12+.3)*dim);if(z>.93&&!a.small){const s=(z-.93)/.07;glow(a.k(1))(g,px+(R[i%1400][2]-.5)*.12*s,yb+Math.sin(q)*rx*a.e.deep-Math.sin(s*PI)*.07*R[i%1400][1],.014,(1-s)*.9*dim)}}
     if(main){g.strokeStyle=css(blend(a.k(0),[255,255,255],.4),.95*dim);g.lineWidth=a.l*2.2;g.beginPath();for(let i=-40;i<=40;i++){const x=i/40*end,y=v-f(A,x)*sy*k;i>-40?g.lineTo(x*sx*k,y):g.moveTo(x*sx*k,y)}g.stroke()}
     glow(a.k(0))(g,0,v,.2*k,.95*dim)};
   if(p.both){fountain(a.e.a,0,1,1,0,true);fountain(-a.e.a,0,1,.8,.3,false)}
   else for(let i=0;i<p.tier;i++){const k=[1,.62,.36][i];fountain(a.e.a,V+Math.sign(-a.e.a)*[0,.0,.0][i],k,i?.75:1,i*.4,!i)}},
  guide(g,label){const p=a.p,sx=Sx(),sy=Sy(),V=vertex(),X=p.range;g.fillStyle='rgba(0,0,0,.45)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);g.strokeStyle='#fff';g.lineWidth=1.5*a.g;line(g,-a.w,V,a.w,V);line(g,0,-a.h,0,a.h);g.strokeStyle='#ffd27a';g.lineWidth=2.5*a.g;for(const A of p.both?[p.a,-p.a]:[p.a]){g.beginPath();for(let i=-60;i<=60;i++){const x=i/60*X,y=V-f(A,x)*sy;i>-60?g.lineTo(x*sx,y):g.moveTo(x*sx,y)}g.stroke()}g.strokeStyle='#7ff0ff';g.lineWidth=1.5*a.g;for(let x=-Math.floor(X);x<=X;x++){if(!x)continue;const y=V-f(p.a,x)*sy;if(Math.abs(y)<a.h){line(g,x*sx,V,x*sx,y);g.fillStyle='#ffd27a';g.beginPath();g.arc(x*sx,y,3.5*a.g,0,7);g.fill();label('x'+x,x*sx,V+(p.a>0?.06:-.06),String(x),{size:.85})}}label('O',-.05,V+(p.a>0?.06:-.06),'O');const y=V-f(p.a,p.px)*sy;if(p.px&&Math.abs(y)<a.h*.97)label('P',p.px*sx+Math.sign(p.px)*.34,y,`(${num(p.px)},\\ ${num(f(p.a,p.px))})`,{color:'#ffd27a'})}
 }},
 learn:{
  about:'光は横へ一定の速さで進み、$x$ の2乗に比例して上下します。いちばん明るい線が $y=ax^2$ です。見やすくするため、縦の目もりは横よりちぢめています。',
  tex(p){const y=f(p.a,p.px);return[{note:'式',tex:`y=${coef(p.a)}x^2`},{note:'選んだ $x$ のときの $y$',tex:`y=${num(p.a)}\\times ${paren(p.px)}^2=${num(y)}`},{note:p.a>0?'$a>0$ なので、上に開きます。$x=0$ のとき $y$ は最小です':'$a<0$ なので、下に開きます。$x=0$ のとき $y$ は最大です',tex:`${p.a>0?'y\\geqq 0':'y\\leqq 0'}`}]},
  table(p){const X=[-3,-2,-1,0,1,2,3];return{head:['$x$','$x^2$','$y$',...(p.both?['$-a$ のときの $y$']:[])],rows:X.map(x=>[x,x*x,num(f(p.a,x)),...(p.both?[num(-f(p.a,x))]:[])]),on:X.indexOf(p.px)}},
  ask:['$x$ を2倍、3倍にすると、$y$ は何倍になりますか。','$a$ の絶対値を大きくすると、噴水の開き方はどうなりますか。','$a$ と $-a$ のグラフは、どんな位置関係になっていますか。'],
  more:()=>[{note:'横へ飛び出した水も、空気の抵抗を考えなければ同じ形をえがきます。横へは一定の速さ、下へは時間の2乗に比例して進むからです',tex:'x=vt,\\quad y=-\\dfrac12gt^2\\ \\Rightarrow\\ y=-\\dfrac{g}{2v^2}x^2'}]
 },
 check:()=>[['xを3倍するとyは9倍',Math.abs(f(-.8,6)-9*f(-.8,2))<1e-9],['左右対称',f(1.3,-2.5)===f(1.3,2.5)],['等間隔で進むと差は1:3:5',Math.abs((f(2,2)-f(2,1))/f(2,1)-3)<1e-9&&Math.abs((f(2,3)-f(2,2))/f(2,1)-5)<1e-9]]
}};
