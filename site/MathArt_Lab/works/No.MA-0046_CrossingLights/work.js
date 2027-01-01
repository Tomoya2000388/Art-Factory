// 交差する光：2つの方程式を2本の光の帯にする。両方の式を満たす所だけで、光が重なって花になる
export default ({TAU,PI,clamp,mix,mod,ease,num,frac,coef,css,blend,glow,line,ring})=>{
 const lin=(a,b,c)=>{const t=(k,s,first)=>k?(first?(k<0?'-':''):(k<0?'-':'+'))+(Math.abs(k)===1?'':num(Math.abs(k)))+s:'';return(t(a,'x',true)+t(b,'y',!a)||'0')+`=${num(c)}`};
 const solve=p=>{const D=p.a1*p.b2-p.a2*p.b1;if(D)return{t:'one',D,x:(p.c1*p.b2-p.c2*p.b1)/D,y:(p.a1*p.c2-p.a2*p.c1)/D,X:frac(p.c1*p.b2-p.c2*p.b1,D),Y:frac(p.a1*p.c2-p.a2*p.c1,D)};return{t:p.a1*p.c2===p.a2*p.c1&&p.b1*p.c2===p.b2*p.c1?'same':'none',D}};
 return {
 hint:'なぞった所の近くで、2つの光が交わります',colors:['#ff5d8f','#ffb067','#2fd6ff','#6f6bff','#fff0cf'],glow:.75,still:4,
 params:[
  {k:'a1',ja:'1つめの x の係数',tex:'a',min:-6,max:6,v:1,main:true},{k:'b1',ja:'1つめの y の係数',tex:'b',min:-6,max:6,v:2,main:true},{k:'c1',ja:'1つめの右辺',tex:'c',min:-20,max:20,v:3,main:true,nice:[-8,8]},
  {k:'a2',ja:'2つめの x の係数',tex:"a'",min:-6,max:6,v:3,main:true},{k:'b2',ja:'2つめの y の係数',tex:"b'",min:-6,max:6,v:-2,main:true},{k:'c2',ja:'2つめの右辺',tex:"c'",min:-20,max:20,v:1,main:true,nice:[-8,8]},
  {k:'way',ja:'解き方を再生',type:'pick',opts:[['no','なし'],['y','y を消す'],['x','x を消す']],v:'no',main:true,learn:true},
  {k:'n',ja:'帯の糸の数',min:3,max:90,v:44,main:true,nice:[24,80]},
  {k:'wide',ja:'帯の幅',min:.05,max:1.2,step:.01,v:.46,main:true,nice:[.25,.9]},
  {k:'pencil',ja:'同じ点を通る光の数',min:0,max:60,v:26,main:true,nice:[0,50]},
  {k:'wave',ja:'ゆらぎ',min:0,max:1,step:.05,v:.4},
 ],
 fix(p){if(!p.a1&&!p.b1)p.a1=1;if(!p.a2&&!p.b2)p.b2=1},
 presets:[
  {ja:'するどい交差',p:{a1:1,b1:3,c1:0,a2:-1,b2:4,c2:0,n:70,wide:.7,pencil:0},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#ffffff']},
  {ja:'十字の星',p:{a1:1,b1:1,c1:0,a2:1,b2:-1,c2:0,n:30,wide:.3,pencil:60},colors:['#ffd773','#ffb347','#ff7a5c','#ff5fa2','#fff1c9']},
  {ja:'出会わない平行線',p:{a1:1,b1:2,c1:6,a2:1,b2:2,c2:-6,n:60,wide:.7,wave:.8},colors:['#ff5d8f','#c79bff','#7cc8ff','#8a6bff','#ffffff']},
  {ja:'重なる一本',p:{a1:1,b1:-2,c1:2,a2:2,b2:-4,c2:4,n:50,wide:.8,wave:.6},colors:['#4be38a','#b7f06a','#23c4a7','#5aa9ff','#f6e58d']}],
 create(a){let press=null;const S=.17;
  const aim=(x,y)=>{const X=x/S,Y=-y/S,p=a.p;a.set('c1',p.a1*X+p.b1*Y);a.set('c2',a.p.a2*X+a.p.b2*Y)};
  // ax+by=c の直線の、画面上の両端。shift は直線に垂直なずれ
  const ends=(A,B,C,shift=0)=>{const m=Math.hypot(A,B),nx=A/m,ny=-B/m,d=C/m*S+shift,R=Math.hypot(a.w,a.h)*1.15;return[nx*d-ny*R,ny*d+nx*R,nx*d+ny*R,ny*d-nx*R,nx,ny]};
  return {
  down(x,y,id){press=id;aim(x,y)},move(x,y,id){if(press===id)aim(x,y)},up(){press=null},
  draw(g,t){const e=a.e,p=a.p,s=solve(p);g.globalCompositeOperation='lighter';g.lineCap='butt';
   let a1=e.a1,b1=e.b1,a2=e.a2,b2=e.b2;if(Math.hypot(a1,b1)<.05)a1=.05;if(Math.hypot(a2,b2)<.05)b2=.05;const D=a1*b2-a2*b1,ok=Math.abs(D)>.05,X=ok?(e.c1*b2-e.c2*b1)/D*S:0,Y=ok?-(a1*e.c2-a2*e.c1)/D*S:0;
   const band=(A,B,C,c1,c2,ph)=>{const n=p.n;for(let i=0;i<n;i++){const q=n>1?i/(n-1):.5,z=q*2-1,sh=z*e.wide/2+Math.sin(t*.7+i*.4+ph)*.012*e.wave,E=ends(A,B,C,sh),k=Math.exp(-z*z*2.2),b=.5+.5*Math.sin(i*.9-t*1.4+ph),c=blend(c1,c2,q);g.strokeStyle=css(c,k*(.25+.55*b)*clamp(46/n,.5,1));g.lineWidth=a.l*(1+k);line(g,E[0],E[1],E[2],E[3])}
     const m=ends(A,B,C);g.strokeStyle=css(blend(c1,c2,.5),.1);g.lineWidth=e.wide*.9;line(g,...m.slice(0,4));g.strokeStyle=css(blend(c1,a.k(4),.7),.95);g.lineWidth=a.l*2.4;line(g,...m.slice(0,4));for(let i=0;i<4;i++){const f=mod(t*.09+i/4+ph*.1,1);glow(blend(c1,c2,f))(g,mix(m[0],m[2],f),mix(m[1],m[3],f),.09,.9)}};
   band(a1,b1,e.c1,a.k(0),a.k(1),0);band(a2,b2,e.c2,a.k(2),a.k(3),2);
   if(ok&&s.t==='one'){ // 2つの式を何倍かしてたした式も、同じ点を通る
    const N=p.pencil;for(let i=0;i<N;i++){const f=PI*(i+.5)/N+t*.03,L=.5+.42*Math.sin(i*2.4+t*.8),R=.28+1.1*L,G=g.createLinearGradient(X-Math.cos(f)*R,Y-Math.sin(f)*R,X+Math.cos(f)*R,Y+Math.sin(f)*R),c=a.k(i%4);G.addColorStop(0,css(c,0));G.addColorStop(.5,css(a.k(4),.75));G.addColorStop(1,css(c,0));g.strokeStyle=G;g.lineWidth=a.l*1.2;line(g,X-Math.cos(f)*R,Y-Math.sin(f)*R,X+Math.cos(f)*R,Y+Math.sin(f)*R)}
    for(let i=0;i<7;i++){const f=mod(i/7+t*.09,1);g.strokeStyle=css(blend(a.k(0),a.k(2),f),(1-f)*.7*Math.min(1,f*6));g.lineWidth=a.l*1.4;ring(g,X,Y,f*.62)}
    // 花：2つの色が半分ずつ
    for(let i=0;i<12;i++){const f=TAU*i/12+t*.06,r=.2+.02*Math.sin(t*1.5+i);g.save();g.translate(X,Y);g.rotate(f);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(r*.35,-r*.32,r*.8,-r*.2,r,0);g.bezierCurveTo(r*.8,r*.2,r*.35,r*.32,0,0);g.fillStyle=css(i%2?a.k(0):a.k(2),.28);g.fill();g.strokeStyle=css(i%2?a.k(1):a.k(3),.8);g.lineWidth=a.l;g.stroke();g.restore()}
    glow(a.k(4))(g,X,Y,.13,1);
    if(p.way!=='no'){const u=ease(clamp((mod(t,6)-1)/2.6)),k=p.way==='y'?[b2,-b1]:[a2,-a1];const w=Math.abs(k[0])<1e-3?[0,1]:[1,u*k[1]/k[0]],A=w[0]*a1+w[1]*a2,B=w[0]*b1+w[1]*b2,C=w[0]*e.c1+w[1]*e.c2;if(Math.hypot(A,B)>.02){const E=ends(A,B,C);for(const [z,o] of[[.05,.14],[.02,.3],[a.l*2.5,1]]){g.strokeStyle=css(a.k(4),o);g.lineWidth=z;line(g,...E.slice(0,4))}}}}},
  guide(g,label){const p=a.p,s=solve(p);g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=a.g;for(let i=-Math.floor(a.w/S);i<=a.w/S;i++)line(g,i*S,-a.h,i*S,a.h);for(let i=-Math.floor(a.h/S);i<=a.h/S;i++)line(g,-a.w,i*S,a.w,i*S);g.strokeStyle='#fff';g.lineWidth=1.5*a.g;line(g,-a.w,0,a.w,0);line(g,0,-a.h,0,a.h);label('O',-.05,.06,'O');label('x',a.w-.07,.07,'x');label('y',.06,-a.h+.09,'y');
   const x=a.w>1.2?a.w*.62:a.w*.42;label('e1',-x,-a.h+.12,lin(p.a1,p.b1,p.c1),{color:css(a.k(0)),size:1.1});label('e2',x,-a.h+.12,lin(p.a2,p.b2,p.c2),{color:css(a.k(2)),size:1.1});if(s.t==='one'&&Math.abs(s.x*S)<a.w&&Math.abs(s.y*S)<a.h)label('P',s.x*S+.02,-s.y*S+.26,`\\left(${num(s.x)},\\ ${num(s.y)}\\right)`)}
 }},
 learn:{
  about:'1本の光の上の点は、どれもその方程式の解です。2つの光が交わる点だけが、両方の方程式を満たします。',
  tex(p){const s=solve(p),o=[{note:'連立方程式',tex:`\\begin{cases}${lin(p.a1,p.b1,p.c1)}\\\\${lin(p.a2,p.b2,p.c2)}\\end{cases}`}];if(s.t==='none')return[...o,{note:'2つの直線は平行で、交わりません。解はありません',tex:'\\text{解なし}'}];if(s.t==='same')return[...o,{note:'2つの直線はぴったり重なります。直線の上の点は、すべて解です',tex:'\\text{解は無数にある}'}];
   if(p.b1&&p.b2)o.push({note:`加減法：1つめを $${num(p.b2)}$ 倍、2つめを $${num(p.b1)}$ 倍してひくと、$y$ が消えます`,tex:`${num(s.D)==='1'?'':num(s.D)==='-1'?'-':num(s.D)}x=${num(p.c1*p.b2-p.c2*p.b1)}`});
   if(p.b1){o.push({note:'代入法：1つめを $y$ について解き、2つめに代入します',tex:`y=${p.a1?`\\dfrac{${num(p.c1)}${p.a1<0?'+':'-'}${coef(Math.abs(p.a1))}x}{${num(p.b1)}}`:frac(p.c1,p.b1)}`})}else o.push({note:'1つめから、$x$ がすぐに求められます',tex:`x=${frac(p.c1,p.a1)}`});
   o.push({note:'解（交点の座標）',tex:`x=${s.X},\\quad y=${s.Y}`});return o},
  ask:['2つの光を平行にするには、係数をどんな関係にすればよいですか。','「$y$ を消す」を再生しましょう。直線はどの点を通ったまま回りますか。','解が $(2,\\ 1)$ になる連立方程式を作りましょう。'],
  more:()=>[{note:'2つの方程式を何倍かしてたした式も、同じ解を通る直線です。まわりに広がる光は、その直線の向きを表しています',tex:"m(ax+by)+n(a'x+b'y)=mc+nc'"}]
 },
 check(){const p={a1:1,b1:2,c1:3,a2:3,b2:-2,c2:1},s=solve(p);let ok=true;for(let i=1;i<40;i++){const q={a1:i%7-3||1,b1:i%5-2,c1:i%11-5,a2:i%4+1,b2:i%3-3,c2:i%9-4},r=solve(q);if(r.t==='one')ok&&=Math.abs(q.a1*r.x+q.b1*r.y-q.c1)<1e-9&&Math.abs(q.a2*r.x+q.b2*r.y-q.c2)<1e-9}return[['交点は (1,1)',s.x===1&&s.y===1],['どちらの式も満たす',ok],['平行と一致',solve({a1:1,b1:2,c1:3,a2:2,b2:4,c2:7}).t==='none'&&solve({a1:1,b1:2,c1:3,a2:2,b2:4,c2:6}).t==='same'],['式の書き方',lin(0,-1,2)==='-y=2'&&lin(1,2,3)==='x+2y=3']]}
}};
