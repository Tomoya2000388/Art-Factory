// 一次関数の光織機：同じ傾きで切片がちがう帯をならべ、もう1つの傾きの帯と上下に組んで布にする
export default ({TAU,PI,clamp,mix,mod,num,coef,signed,paren,css,blend,glow,line})=>{
 const f=(a,b,x)=>a*x+b,eqn=(a,b)=>`y=${a?coef(a)+'x'+(b?' '+signed(b):''):num(b)}`;
 return {
 hint:'2つの点をひっぱると、布の傾きと切片が変わります',colors:['#ff7fa8','#ffb46b','#8a6bff','#3aa0ff','#2de2c5'],glow:.45,still:5,
 params:[
  {k:'a',ja:'傾き',tex:'a',min:-4,max:4,step:.05,v:.6,main:true,nice:[-1.6,1.6]},
  {k:'b',ja:'切片',tex:'b',min:-6,max:6,step:.1,v:1,main:true},
  {k:'n',ja:'光の帯の数',min:3,max:30,v:15,main:true,nice:[9,24]},
  {k:'gap',ja:'切片の間隔',min:.3,max:2,step:.05,v:.9,main:true,nice:[.6,1.3]},
  {k:'wide',ja:'帯の太さ',unit:'%',min:10,max:96,v:74,main:true,nice:[45,92]},
  {k:'form',ja:'組み方',type:'pick',opts:[['weave','布に織る'],['only','1方向だけ'],['turn','傾きを少しずつ変える']],v:'weave',main:true},
  {k:'a2',ja:'もう1方向の傾き',tex:"a'",min:-4,max:4,step:.05,v:-1.2,main:true,if:p=>p.form==='weave',nice:[-2.5,2.5]},
  {k:'over',ja:'何本おきに上下を入れかえる',min:1,max:4,v:1,main:true,if:p=>p.form==='weave'},
  {k:'flow',ja:'光が走る速さ',min:0,max:2,step:.05,v:.6},
  {k:'x1',ja:'表の x のはじめ',min:-8,max:4,v:-2,learn:true,fixed:true},
 ],
 presets:[
  {ja:'綾織りの夜',p:{a:1,a2:-1,over:2,n:24,gap:.6,wide:88},colors:['#0fd4ff','#2b7bff','#5b5bff','#2be0a8','#b6f5ff']},
  {ja:'めぐる傾き',p:{form:'turn',a:1.6,b:0,n:30,gap:.3,wide:40},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'金の細布',p:{a:.25,a2:-3,n:22,gap:.7,wide:60},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#ff7a5c']},
  {ja:'斜めのすだれ',p:{form:'only',a:-.8,n:20,gap:.8,wide:55},colors:['#4be38a','#23c4a7','#5aa9ff','#b7f06a','#f6e58d']}],
 create(a){const S=.165;
  // 直線 y=mx+k を、画面上の「法線・位置」にする
  const norm=(m,k)=>{const q=Math.hypot(m,1);return{nx:m/q,ny:1/q,d:-k*S/q,ux:1/q,uy:-m/q}}; // 画面は下がyの正
  const meet=(A,da,B,db)=>{const D=A.nx*B.ny-A.ny*B.nx;return[(da*B.ny-db*A.ny)/D,(A.nx*db-B.nx*da)/D]};
  const style=(g,L,c,c2,t,ph,al=1)=>{const R=Math.hypot(a.w,a.h)*1.05,cx=L.nx*L.d,cy=L.ny*L.d,G=g.createLinearGradient(cx-L.ux*R,cy-L.uy*R,cx+L.ux*R,cy+L.uy*R);for(let i=0;i<=8;i++){const q=i/8,b=.5+.5*Math.sin(q*10-t*1.5*a.e.flow*1.6+ph),k=.14+.6*b*b;G.addColorStop(q,css(blend(blend(c,c2,q),[255,255,255],b*b*.18).map(v=>v*k),al))}return G};
  const strip=(g,L,w,fill,edge)=>{const R=Math.hypot(a.w,a.h)*1.3,cx=L.nx*L.d,cy=L.ny*L.d,ax=L.ux*R,ay=L.uy*R,ox=L.nx*w,oy=L.ny*w;g.fillStyle=fill;g.beginPath();g.moveTo(cx-ax-ox,cy-ay-oy);g.lineTo(cx+ax-ox,cy+ay-oy);g.lineTo(cx+ax+ox,cy+ay+oy);g.lineTo(cx-ax+ox,cy-ay+oy);g.fill();for(const [o,al,l] of[[1,.9,1.2],[-1,.9,1.2],[.55,.28,.8],[0,.35,.8],[-.55,.28,.8]]){g.strokeStyle=css(edge,al);g.lineWidth=a.l*l;line(g,cx-ax+ox*o,cy-ay+oy*o,cx+ax+ox*o,cy+ay+oy*o)}};
  const main=()=>[-3,3].map(x=>{const y=f(a.p.a,a.p.b,x);return[x,y]});
  return {
  handles(){const lx=Math.min(3,a.w*.85/S);return[[-lx,'P'],[lx,'Q']].map(([x,id])=>({id,x:x*S,y:clamp(-f(a.p.a,a.p.b,x)*S,-a.h*.95,a.h*.95),move:(X,Y)=>{const o=-x,yo=f(a.p.a,a.p.b,o),x2=clamp(X/S,Math.min(x*.3,x*1.6),Math.max(x*.3,x*1.6)),m=clamp((-Y/S-yo)/(x2-o),-4,4);a.set('a',m);a.set('b',yo-m*o)}}))},
  down(x,y,id){this.h={id,y}},move(x,y,id){if(this.h?.id!==id)return;const d=-(y-this.h.y)/S;if(Math.abs(d)>=.1){a.set('b',a.p.b+d);this.h.y=y}},up(){this.h=null},
  draw(g,t){const e=a.e,p=a.p,n=p.n,mid=(n-1)/2,q1=Math.hypot(e.a,1),w1=e.gap*S/q1*e.wide/200;g.lineCap='butt';
   if(p.form==='turn'){g.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const z=n>1?i/(n-1):.5,m=e.a*Math.cos(z*PI*2),L=norm(m,e.b+(i-mid)*e.gap*.5);const c=a.line(z);strip(g,L,w1*.8,style(g,L,c,a.line(1-z),t,i*.5,.45),blend(c,[255,255,255],.3))}return}
   // 切片が b, b±間隔, … の帯。画面をうめるまで続ける
   const need=(m)=>Math.ceil((a.h/S+Math.abs(m)*a.w/S+6)/e.gap),A=[],B=[],N=Math.min(n,2*need(e.a)+1),off=(N-1)/2;for(let i=0;i<N;i++){const k=Math.round(i-off);A.push({k,L:norm(e.a,e.b+k*e.gap),c:a.line(clamp(.5+k/Math.max(N-1,1))*.5),c2:a.k(2)})}
   const weave=p.form==='weave';if(weave){const M=Math.min(Math.round(n*Math.max(1,a.w/a.h*Math.min(3,Math.abs(e.a2)+.3))),44),g2=e.gap*Math.hypot(e.a2,1)/q1;for(let j=0;j<M;j++){const k=j-(M>>1);B.push({k,L:norm(e.a2,e.b+k*g2),c:a.line(.55+.45*clamp(j/Math.max(M-1,1))),c2:a.k(4)})}}
   for(const b of B)b.f=style(g,b.L,b.c,b.c2,t,b.k*.7+2);for(const b of A)b.f=style(g,b.L,b.c,b.c2,t,b.k*.6);
   for(const b of B)strip(g,b.L,w1,b.f,blend(b.c,[255,255,255],.35));for(const b of A)strip(g,b.L,w1,b.f,blend(b.c,[255,255,255],.35));
   // 上下を入れかえる所だけ、もう1方向の帯をもう一度のせる
   const D=weave?Math.abs(A[0].L.nx*B[0].L.ny-A[0].L.ny*B[0].L.nx):0;if(D>.12)for(const u of A)for(const v of B){const up=mod(Math.floor((u.k+v.k)/p.over)+(p.over>1?u.k:0),2)===0,[x,y]=meet(u.L,u.L.d,v.L,v.L.d);if(Math.abs(x)>a.w+.2||Math.abs(y)>a.h+.2)continue;const T=up?v:u,O=up?u:v,ws=w1*1.02,cor=(s,z,k)=>meet(T.L,T.L.d+s*w1,O.L,O.L.d+z*ws*k),quad=k=>{const c=[cor(-1,-1,k),cor(1,-1,k),cor(1,1,k),cor(-1,1,k)];g.beginPath();c.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();return c};
     if(up){quad(1.04);g.fillStyle='#000';g.fill();const c=quad(1.04);g.fillStyle=T.f;g.fill();for(const [z,al,l] of[[0,.9,1.2],[1,.9,1.2],[.225,.28,.8],[.5,.35,.8],[.775,.28,.8]]){g.strokeStyle=css(blend(T.c,[255,255,255],.35),al);g.lineWidth=a.l*l;line(g,mix(c[0][0],c[1][0],z),mix(c[0][1],c[1][1],z),mix(c[3][0],c[2][0],z),mix(c[3][1],c[2][1],z))}}
     // 下になる帯に落ちる影
     for(const z of[-1,1]){const i1=cor(z,-1,1),i2=cor(z,1,1);const p1=meet(T.L,T.L.d+z*(w1*1.0),O.L,O.L.d-ws),p2=meet(T.L,T.L.d+z*(w1*1.0),O.L,O.L.d+ws),r1=meet(T.L,T.L.d+z*w1*1.45,O.L,O.L.d-ws),r2=meet(T.L,T.L.d+z*w1*1.45,O.L,O.L.d+ws);g.fillStyle='rgba(0,0,0,.42)';g.beginPath();g.moveTo(...p1);g.lineTo(...p2);g.lineTo(...r2);g.lineTo(...r1);g.fill()}}
   g.globalCompositeOperation='lighter';for(const b of A)if(b.k%2===0){const R=Math.hypot(a.w,a.h),u=mod(t*.1*e.flow*1.6+b.k*.217,1)*2-1;glow(b.c)(g,b.L.nx*b.L.d+b.L.ux*R*u,b.L.ny*b.L.d+b.L.uy*R*u,.08,.8)}
   const L=norm(e.a,e.b);strip(g,L,w1*.12,css([255,255,255],.35),a.k(0))},
  guide(g,label){const p=a.p;g.fillStyle='rgba(0,0,0,.5)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=a.g;for(let i=-Math.floor(a.w/S);i<=a.w/S;i++)line(g,i*S,-a.h,i*S,a.h);for(let i=-Math.floor(a.h/S);i<=a.h/S;i++)line(g,-a.w,i*S,a.w,i*S);g.strokeStyle='#fff';g.lineWidth=1.5*a.g;line(g,-a.w,0,a.w,0);line(g,0,-a.h,0,a.h);const X=a.w/S;g.strokeStyle='#ffd27a';g.lineWidth=2.5*a.g;line(g,-a.w,-f(p.a,p.b,-X)*S,a.w,-f(p.a,p.b,X)*S);label('O',-.05,.06,'O');label('b',-.12,-p.b*S-(p.b<0?-.07:.07),num(p.b),{color:'#ffd27a'});
   const x=1,y=f(p.a,p.b,x);g.strokeStyle='#7ff0ff';g.lineWidth=2*a.g;line(g,x*S,-y*S,(x+1)*S,-y*S);line(g,(x+1)*S,-y*S,(x+1)*S,-(y+p.a)*S);label('1',(x+.5)*S,-y*S+(p.a<0?-.07:.07),'1',{color:'#7ff0ff'});if(Math.abs(p.a)>.2)label('a',(x+1)*S+.13,-(y+p.a/2)*S,num(p.a),{color:'#7ff0ff'})}
 }},
 learn:{
  about:'黄色い直線が $y=ax+b$ です。$x$ が $1$ 増えると $y$ は $a$ だけ増えます。同じ向きにならぶ帯は、傾きが同じで切片だけがちがいます。',
  tex(p){const x1=p.x1,x2=x1+3,y1=f(p.a,p.b,x1),y2=f(p.a,p.b,x2);return[{note:'まん中の帯の式',tex:eqn(p.a,p.b)},{note:`$x$ が $${x1}$ から $${x2}$ まで増えるときの変化の割合`,tex:`\\dfrac{y\\text{ の増加量}}{x\\text{ の増加量}}=\\dfrac{${num(y2-y1)}}{${x2-x1}}=${num(p.a)}`},{note:'切片（$x=0$ のときの $y$）',tex:`b=${num(p.b)}`},{note:'となりの帯',tex:`${eqn(p.a,p.b+p.gap)}`}]},
  table:p=>({head:['$x$','$y$','$y$ の増え方'],rows:Array.from({length:7},(_,i)=>p.x1+i).map((x,i)=>[x,num(f(p.a,p.b,x)),i?num(p.a):'—'])}),
  ask:['「表の x のはじめ」を変えても、変化の割合は変わりますか。','傾きを同じにしたまま切片だけを変えると、帯はどう動きますか。','2方向の帯が直角に交わるのは、どんな傾きの組ですか。（$a\\times a\'$ を計算してみましょう）']
 },
 check:()=>[['変化の割合はどこでも傾きと同じ',[-5,0,2.5].every(x=>Math.abs((f(1.4,-2,x+3)-f(1.4,-2,x))/3-1.4)<1e-9)],['式の書き方',eqn(-1,2)==='y=-x + 2'&&eqn(0,3)==='y=3']]
}};
