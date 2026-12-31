// 比例の弦：原点を通る直線 y=ax と軸の間を、同じ割合で進む点どうしを結んだ弦で編む
export default ({TAU,PI,clamp,mix,mod,num,eq,coef,css,blend,glow,line})=>{
 const f=(a,x)=>a*x;
 const eqn=a=>a?`y=${coef(a)}x`:'y=0';
 return {
 hint:'なぞると、直線のかたむきが変わります',colors:['#ffd28a','#ff6fb5','#8a6bff','#3aa0ff','#2de2c5'],glow:.6,still:5,
 params:[
  {k:'a',ja:'比例定数',tex:'a',min:-6,max:6,step:.1,v:1.6,main:true,nice:[-4,4]},
  {k:'n',ja:'弦の本数',min:4,max:120,v:54,main:true,nice:[24,90]},
  {k:'form',ja:'重ね方',type:'pick',opts:[['pair','a と −a'],['one','1本だけ'],['flower','回して花に']],v:'pair',main:true},
  {k:'copy',ja:'花にする時の枚数',min:3,max:12,v:6,main:true,if:p=>p.form==='flower',nice:[4,9]},
  {k:'range',ja:'x の範囲',tex:'|x|\\leqq',min:2,max:10,v:5,main:true,nice:[3,8]},
  {k:'fan',ja:'原点からの弦',type:'toggle',v:true,main:true},
  {k:'pluck',ja:'弦のふるえ',min:0,max:1,step:.05,v:.45},
  {k:'px',ja:'座標点の x',tex:'x',min:-10,max:10,step:.5,v:3,learn:true,fixed:true},
 ],
 fix(p){p.px=clamp(p.px,-p.range,p.range)},
 presets:[
  {ja:'六つの弓',p:{form:'flower',copy:6,a:.6,n:46,fan:false},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'するどい翼',p:{a:4,n:90,form:'pair'},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'一本の竪琴',p:{a:.9,n:70,form:'one',pluck:.9},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#8fb7c9']},
  {ja:'ゆるやかな帯',p:{a:-.4,n:110,form:'pair',range:3},colors:['#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff']}],
 create(a){let hit=[],press=null;
  const R=()=>Math.min(a.w*.97,1.55),U=()=>R()/a.e.range;
  // 直線の端：xの範囲と画面の高さのどちらか短い方まで
  const reach=k=>{const u=U(),H=a.h*.95;return Math.min(a.e.range,H/(Math.abs(k)*u||1e-6))};
  return {
  step(dt){for(const h of hit)h.t+=dt;hit=hit.filter(h=>h.t<3)},
  handles(){const u=U(),x=a.p.px,y=f(a.p.a,x);return Math.abs(x)<.3||Math.abs(y*u)>a.h?[]:[{id:'p',x:x*u,y:-y*u,move:(X,Y)=>{if(Math.abs(X)>.06)a.set('a',clamp(-Y/X,-6,6))}}]},
  down(x,y,id){press=id;hit.push({x,y,t:0});if(Math.abs(x)>.08)a.set('a',clamp(-y/x,-6,6))},
  move(x,y,id){if(press!==id)return;if(Math.abs(x)>.08)a.set('a',clamp(-y/x,-6,6));if(!hit.length||hit.at(-1).t>.12)hit.push({x,y,t:0});if(hit.length>8)hit.shift()},up(){press=null},
  draw(g,t){const p=a.p,n=p.n,u=U(),k0=a.e.a;g.globalCompositeOperation='lighter';
   const shake=i=>{let s=a.e.pluck*.018*Math.sin(t*(5+i%5*.7)+i*1.9)*(.4+.6*Math.sin(t*.7+i*.31)**2);for(const h of hit)s+=.05*Math.exp(-h.t*2.2)*Math.sin(h.t*24+i*.5)*Math.max(a.e.pluck,.2);return s};
   const string=(x1,y1,x2,y2,i,c,al,w=1)=>{const s=shake(i),L=Math.hypot(x2-x1,y2-y1),mx=(x1+x2)/2-(y2-y1)*s,my=(y1+y2)/2+(x2-x1)*s;if(L<1e-4)return;g.strokeStyle=css(c,al);g.lineWidth=a.l*w;g.beginPath();g.moveTo(x1,y1);g.quadraticCurveTo(mx,my,x2,y2);g.stroke()};
   const weave=(k,off,dim)=>{const X=reach(k),Y=f(k,X);for(const s of[-1,1]){
     // 弦：直線の上を原点から進む点と、x軸の上を端からもどる点を結ぶ
     for(let i=0;i<=n;i++){const q=i/n,b=.5+.5*Math.sin(q*9-t*1.1+off*2+s),c=a.line(clamp(q));string(s*X*q*u,-s*Y*q*u,s*a.e.range*(1-q)*u,0,i,c,dim*(.28+.55*b*b),.9+.6*b)}
     // 原点からの弦：かたむきが a の 1/m, 2/m, … の直線
     if(p.fan){const m=Math.min(26,Math.ceil(n/3));for(let i=1;i<=m;i++){const k2=k*i/m,x=reach(k2);string(0,0,s*x*u,-s*f(k2,x)*u,i+7,a.line(1-i/m),dim*(.1+.16*(i/m)),.8)}}
     string(0,0,s*X*u,-s*Y*u,3,blend(a.line(0),[255,255,255],.6),Math.min(1,dim*1.3),2.2);
     for(let j=0;j<5;j++){const q=mod(t*.13+j/5+off*.1,1),x=X*q;glow(a.line(q))(g,s*x*u,-s*f(k,x)*u,.05,.9*Math.sin(q*PI)*dim)}}};
   if(p.form==='flower'){const m=p.copy;for(let i=0;i<m;i++){g.save();g.rotate(i/m*PI);weave(k0,i,clamp(1.5/Math.sqrt(m),.25,.8));g.restore()}}else{weave(k0,0,.95);if(p.form==='pair')weave(-k0,1.5,.8)}
   glow(a.k(0))(g,0,0,.16,.9)},
  guide(g,label){const p=a.p,u=U(),r=Math.floor(p.range);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=a.g;for(let i=-r;i<=r;i++)line(g,i*u,-a.h,i*u,a.h);for(let i=-Math.floor(a.h/u);i<=a.h/u;i++)line(g,-a.w,i*u,a.w,i*u);g.strokeStyle='#fff';g.lineWidth=1.5*a.g;line(g,-a.w,0,a.w,0);line(g,0,-a.h,0,a.h);const X=reach(p.a);g.strokeStyle='#ffd27a';g.lineWidth=2.5*a.g;line(g,-X*u,f(p.a,X)*u,X*u,-f(p.a,X)*u);
   for(let i=-r;i<=r;i++){const y=f(p.a,i)*u;if(i&&Math.abs(y)<a.h){g.fillStyle='#ffd27a';g.beginPath();g.arc(i*u,-y,3.5*a.g,0,7);g.fill()}}label('O',-.05,.06,'O');label('x',a.w-.07,.07,'x');label('y',.06,-a.h+.09,'y');const x=p.px,y=f(p.a,x);if(Math.abs(y*u)<a.h&&x){g.setLineDash([5*a.g,4*a.g]);g.strokeStyle='#fff';line(g,x*u,0,x*u,-y*u);line(g,0,-y*u,x*u,-y*u);g.setLineDash([]);label('P',x*u+(x>0?.16:-.16),-y*u-.07,`(${num(x)},\\ ${num(y)})`)}}
 }},
 learn:{
  about:'黄色い直線が $y=ax$ です。どの点でも、$x$ が2倍、3倍になると $y$ も2倍、3倍になります。弦は、直線の上と $x$ 軸の上を同じ割合で進む点を結んでいます。',
  tex:p=>[{note:'比例の式',tex:eqn(p.a)},{note:'選んだ点の座標',tex:`x=${num(p.px)}\\ \\text{のとき}\\ y=${num(p.a)}\\times ${p.px<0?`(${num(p.px)})`:num(p.px)}=${num(f(p.a,p.px))||0}`},{note:'$x$ が $0$ でないとき、$y$ を $x$ でわった値は、いつも比例定数です',tex:`\\dfrac{y}{x}=${num(p.a)}`}],
  table:p=>{const r=Math.min(5,Math.floor(p.range)),X=Array.from({length:2*r+1},(_,i)=>i-r);return{head:['$x$','$y$','$y\\div x$'],rows:X.map(x=>[x,num(f(p.a,x)),x?num(p.a):'なし']),on:X.indexOf(p.px)}},
  ask:['比例定数を正から負に変えると、直線はどの部分を通るようになりますか。','比例定数の絶対値を大きくすると、弦の形はどう変わりますか。','原点は、どんな比例定数でも直線の上にあります。なぜですか。']
 },
 check:()=>[['xを3倍するとyも3倍',Math.abs(f(1.7,6)-3*f(1.7,2))<1e-9],['原点を通る',f(-4.2,0)===0||Object.is(f(-4.2,0),-0)],['負の定数は左右反転と同じ',f(-2,3)===f(2,-3)]]
}};
