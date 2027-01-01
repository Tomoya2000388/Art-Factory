// 二次関数の建築：y=a(x-p)²+q のグラフを定義域で切り取り、奥へくり返して光の回廊を建てる
export default ({TAU,clamp,mix,mod,num,coef,signed,css,blend,glow,smooth})=>{
 const F=(e,x)=>e.a*(x-e.p)**2+e.q;
 const ends=p=>[Math.min(p.s,p.t),Math.max(p.s,p.t)];
 // 定義域 s≦x≦t での最大・最小
 const peak=p=>{const [s,t]=ends(p),c=[[s,F(p,s)],[t,F(p,t)]];if(p.p>s&&p.p<t)c.push([p.p,p.q]);const hi=Math.max(...c.map(v=>v[1])),lo=Math.min(...c.map(v=>v[1])),at=y=>[...new Set(c.filter(v=>Math.abs(v[1]-y)<1e-9).map(v=>v[0]))];return{hi,lo,xh:at(hi),xl:at(lo)}};
 return {
 hint:'てっぺんの点をひっぱると、建物の形が変わります',colors:['#ffd28a','#ff8a9a','#b48cff','#3aa0ff','#2de2c5'],glow:.6,still:5,
 params:[
  {k:'a',ja:'ひらき方',tex:'a',min:-2,max:2,step:.05,v:-.5,main:true,nice:[-1.2,-.2]},
  {k:'p',ja:'頂点の x 座標',tex:'p',min:-3,max:3,step:.1,v:0,main:true,nice:[-1.2,1.2]},
  {k:'q',ja:'頂点の y 座標',tex:'q',min:0,max:8,step:.1,v:6,main:true,nice:[4,7.5]},
  {k:'s',ja:'定義域の左はし',min:-5,max:0,step:.1,v:-3,main:true,nice:[-4,-2]},
  {k:'t',ja:'定義域の右はし',min:.2,max:5,step:.1,v:3,main:true,nice:[2,4]},
  {k:'n',ja:'アーチの数',min:2,max:40,v:22,main:true,nice:[12,34]},
  {k:'side',ja:'横に並べる数',type:'pick',opts:[['0','1列'],['1','3列'],['2','5列']],v:'1',main:true},
  {k:'gap',ja:'奥ゆきの間隔',min:.05,max:.6,step:.01,v:.2,nice:[.12,.36]},
  {k:'skin',ja:'面の明るさ',min:0,max:1,step:.05,v:.5},
  {k:'rib',ja:'たての線',min:0,max:24,v:10,nice:[4,20]},
  {k:'go',ja:'進む速さ',min:-2,max:2,step:.1,v:.6,nice:[.2,1.2]},
 ],
 presets:[
  {ja:'高い聖堂',p:{a:-1.4,q:8,s:-2.2,t:2.2,n:30,gap:.16,side:'1'},colors:['#ffffff','#cfe4f2','#7cc8ff','#5b8bff','#8a6bff']},
  {ja:'かたむく回廊',p:{a:-.45,p:1.4,q:6.4,s:-2.6,t:3.4,n:26,side:'1'},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'空へひらく',p:{a:.5,p:0,q:.8,s:-3.6,t:3.6,n:30,side:'0',gap:.14},colors:['#2be0a8','#0fd4ff','#5b5bff','#b6f5ff','#2b7bff']},
  {ja:'細い水道橋',p:{a:-1.8,q:5,s:-1.5,t:1.5,n:14,side:'2',gap:.42,skin:.25},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#ff9a76']},
  {ja:'絹の天井',p:{a:-.15,q:4.2,s:-5,t:5,n:40,side:'0',gap:.1,rib:24},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#e6d4ff']}],
 create(a){let run=0,from=null,vx=0,tx=0;
  const U=()=>Math.min(.185,a.w/5.2,a.h*1.42/8),floor=()=>Math.min(a.h*.74,.98),eye=()=>floor()-U()*2.6;
  const at=(x,y,z)=>{const k=1/(1+z),u=U();return[vx*(1-k)+x*u*k,eye()+(floor()-y*u-eye())*k]};
  return {
  step(dt){run+=dt*a.p.go*.9;vx+=(tx+Math.sin(a.t*.17)*.12-vx)*(1-Math.exp(-(a.real||dt)*4))},
  handles(){const p=a.p,u=U(),f=floor(),[s,t]=ends(p),y=x=>f-clamp(F(p,x),-1,(f+a.h)/u-.3)*u;return[{id:'v',x:p.p*u,y:y(p.p),move:(x,v)=>{a.set('p',clamp(x/u,-3,3));a.set('q',clamp((f-v)/u,0,8))}},{id:'s',x:s*u,y:y(s),move:x=>a.set('s',clamp(x/u,-5,0))},{id:'t',x:t*u,y:y(t),move:x=>a.set('t',clamp(x/u,.2,5))}]},
  down(x,y,id){from??={id,x}},move(x,y,id){if(from?.id===id){tx=clamp(tx+(x-from.x)*.7,-a.w*.8,a.w*.8);from.x=x}},up(){from=null},
  draw(g,t){const e={...a.e},p=a.p,[s,q]=[e.s,e.t],n=p.n,gap=e.gap,side=+p.side,D=q-s,f=mod(run,1),wrap=Math.floor(run),N=a.small?18:28,m=peak(p),W=[255,255,255];g.globalCompositeOperation='lighter';
   const arch=(i,o)=>{const z=Math.max((i-f)*gap,-.32),k=[];for(let j=0;j<=N;j++){const x=mix(s,q,j/N);k.push(at(x+o,F(e,x),z))}return{z,k,l:at(s+o,0,z),r:at(q+o,0,z)}};
   // 地平のもや
   const G=g.createRadialGradient(vx,eye(),0,vx,eye(),.9);G.addColorStop(0,css(a.line(1),.34));G.addColorStop(1,css(a.line(1),0));g.fillStyle=G;g.fillRect(-a.w,-a.h,2*a.w,2*a.h);
   for(let o=-side;o<=side;o++){let old=null;for(let i=n;i>=0;i--){const c0=(i-f)/n,A=arch(i,o*D),fade=clamp((n-i+f)/3)*clamp(1+(i-f))*(o?.62:1),deep=.16+.84/(1+Math.max(0,A.z)*1.5),c=blend(a.line(clamp(c0)),W,.08),pulse=.45+.55*Math.pow(.5+.5*Math.sin((i+wrap)*.9-t*1.6),2);
     if(old&&p.skin>.01){for(let j=0;j<N;j++){const u=j/N,sh=.35+.65*Math.abs(Math.cos(u*3.1+.5+o));g.fillStyle=css(c,fade*p.skin*(.16+.62*sh*pulse)*(.35+.65*deep));g.beginPath();g.moveTo(...A.k[j]);g.lineTo(...A.k[j+1]);g.lineTo(...old.k[j+1]);g.lineTo(...old.k[j]);g.fill()}
      if(p.rib){g.strokeStyle=css(c,fade*.5*deep);g.lineWidth=a.l*.8;g.beginPath();for(let r=0;r<=p.rib;r++){const j=Math.round(r/p.rib*N);g.moveTo(...A.k[j]);g.lineTo(...old.k[j])}g.stroke()}}
     const th=a.l*(.6+3/(1+A.z*2));g.strokeStyle=css(blend(c,W,.3*deep),fade*deep*(.55+.45*pulse));g.lineWidth=th;g.beginPath();A.k.forEach((v,j)=>j?g.lineTo(...v):g.moveTo(...v));g.stroke();
     // 柱：はしの点から床まで
     g.strokeStyle=css(c,fade*deep*(.4+.4*pulse));g.beginPath();g.moveTo(...A.k[0]);g.lineTo(...A.l);g.moveTo(...A.k[N]);g.lineTo(...A.r);g.stroke();
     // 床へのうつりこみ
     g.strokeStyle=css(c,fade*deep*.24*(.5+pulse));g.lineWidth=th*1.6;g.beginPath();const fy=A.l[1];A.k.forEach((v,j)=>{const y=2*fy-v[1];j?g.lineTo(v[0],y):g.moveTo(v[0],y)});g.stroke();
     if(!o&&!(i%2)){for(const x of m.xh){const v=at(x,F(e,x),A.z);glow(blend(c,W,.4))(g,v[0],v[1],.07/(1+A.z),fade*.9)}for(const x of m.xl){const v=at(x,F(e,x),A.z);glow(a.k(4))(g,v[0],v[1],.045/(1+A.z),fade*.8)}}
     old=A}}},
  guide(g,label){const p=a.p,u=U(),f=floor(),[s,t]=ends(p),pt=(x,y)=>[x*u,f-y*u],m=peak(p);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);g.strokeStyle='rgba(255,255,255,.7)';g.beginPath();g.moveTo(-a.w,f);g.lineTo(a.w,f);g.moveTo(0,-a.h);g.lineTo(0,a.h);g.stroke();label('x',a.w*.95,f-.07,'x');label('y',.06,-a.h*.86,'y');label('O',-.05,f+.06,'O');
   const run=(x0,x1)=>{g.beginPath();for(let i=0;i<=80;i++){const x=mix(x0,x1,i/80);i?g.lineTo(...pt(x,F(p,x))):g.moveTo(...pt(x,F(p,x)))}g.stroke()};g.setLineDash([5*a.g,5*a.g]);run(-8,8);g.strokeStyle=css(a.k(4));g.beginPath();g.moveTo(p.p*u,-a.h);g.lineTo(p.p*u,a.h);g.stroke();g.setLineDash([]);g.strokeStyle='#fff';g.lineWidth=3*a.g;run(s,t);
   const [vx2,vy]=pt(p.p,p.q);label('v',vx2,Math.max(-a.h*.9,vy-.1),`(${num(p.p)},\\,${num(p.q)})`);label('ax',p.p*u+.14,f+.15,`x=${num(p.p)}`,{color:css(a.k(4))});label('s',s*u,f+.07,num(s));label('t',t*u,f+.07,num(t));for(const x of m.xh)if(Math.abs(x-p.p)>.3){const v=pt(x,F(p,x));label('M'+x,v[0],v[1]-.09,'\\text{最大}',{color:'#ffd27a'})}for(const x of m.xl)if(Math.abs(x-p.p)>.3){const v=pt(x,F(p,x));label('m'+x,v[0]+(x<0?-.13:.13),v[1]-.02,'\\text{最小}',{color:'#8fe8ff'})}}
 }},
 learn:{
  about:'いちばん手前のアーチを正面から見たグラフです。床が $x$ 軸です。太い所が定義域で、点線はその外側です。',
  tex(p){const m=peak(p),[s,t]=ends(p),sq=p.p===0?'x^2':`(x${signed(-p.p)})^2`;if(!p.a)return[{note:'a = 0 の時は二次関数ではなく、まっすぐな線になります',tex:`y=${num(p.q)}`}];const b=-2*p.a*p.p,c=p.a*p.p*p.p+p.q;
   return[{note:'グラフの式（標準形）',tex:`y=${coef(p.a)}${sq}${p.q?signed(p.q):''}`},{note:'展開した形',tex:`y=${coef(p.a)}x^2${Math.abs(b)<1e-9?'':` ${b<0?'-':'+'} ${coef(Math.abs(b),3)}x`}${Math.abs(c)<1e-9?'':' '+signed(c,3)}`},{note:'頂点と軸',tex:`\\text{頂点 }(${num(p.p)},\\,${num(p.q)}),\\quad \\text{軸 }x=${num(p.p)}`},{note:`定義域 $${num(s)}\\leqq x\\leqq ${num(t)}$ での最大値と最小値`,tex:`\\begin{aligned}\\text{最大値 }&${num(m.hi,3)}\\ (x=${m.xh.map(x=>num(x)).join(',\\ ')})\\\\\\text{最小値 }&${num(m.lo,3)}\\ (x=${m.xl.map(x=>num(x)).join(',\\ ')})\\end{aligned}`}]},
  ask:['軸が定義域の外に出ると、最大や最小になる場所はどこへ移りますか。','$a$ の符号を変えると、頂点は最大と最小のどちらになりますか。','最小になる所を2か所にするには、軸をどこに置けばよいですか。']
 },
 check(){const p={a:-.7,p:.8,q:5,s:-2,t:3},m=peak(p);let hi=-9e9,lo=9e9;for(let i=0;i<=5000;i++){const y=F(p,-2+i/1000);hi=Math.max(hi,y);lo=Math.min(lo,y)}const o=peak({a:1,p:0,q:1,s:-2,t:2});return[['最大',Math.abs(hi-m.hi)<1e-5],['最小',Math.abs(lo-m.lo)<1e-5],['両はしで最大',o.xh.length===2&&o.lo===1]]}
}};
