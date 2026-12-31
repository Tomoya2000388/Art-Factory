// 積分の折り紙：面積を細い紙に分け、置換積分なら x の図から u の図へ、部分積分なら長方形の2つの部分へ、同じ面積のまま折り返す
export default ({TAU,PI,clamp,mix,num,eq,css,blend,glow,smooth,ease,rad})=>{
 const H=PI/2;
 // 置換積分：∫ f(g(x)) g'(x) dx = ∫ f(u) du （g は区間で増加、f は 0 以上）
 const S={
  sq:{ja:'$2x\\,e^{-x^2}$',r:[0,2],g:x=>x*x,g1:x=>2*x,f:u=>Math.exp(-u),I:'2x\\,e^{-x^2}',u:'x^2',du:'2x\\,dx',J:'e^{-u}',P:'-e^{-u}',Q:u=>-Math.exp(-u)},
  inv:{ja:'$\\frac{2x}{1+x^2}$',r:[0,2],g:x=>1+x*x,g1:x=>2*x,f:u=>1/u,I:'\\dfrac{2x}{1+x^2}',u:'1+x^2',du:'2x\\,dx',J:'\\dfrac1u',P:'\\log u',Q:Math.log},
  sin:{ja:'$\\sin^2 x\\cos x$',r:[0,H],g:Math.sin,g1:Math.cos,f:u=>u*u,I:'\\sin^2 x\\cos x',u:'\\sin x',du:'\\cos x\\,dx',J:'u^2',P:'\\dfrac{u^3}{3}',Q:u=>u**3/3}};
 // 部分積分：∫ u dv = [uv] − ∫ v du （u も v も増加で 0 以上）
 const B={
  xe:{ja:'$x\\,e^x$',r:[0,1.4],u:x=>x,v:Math.exp,u1:()=>1,v1:Math.exp,I:'x\\,e^x',U:'x',V:'e^x',K:'e^x',Q:x=>(x-1)*Math.exp(x)},
  xc:{ja:'$x\\cos x$',r:[0,H],u:x=>x,v:Math.sin,u1:()=>1,v1:Math.cos,I:'x\\cos x',U:'x',V:'\\sin x',K:'\\sin x',Q:x=>x*Math.sin(x)+Math.cos(x)},
  lg:{ja:'$\\log x$',r:[1,4],u:Math.log,v:x=>x,u1:x=>1/x,v1:()=>1,I:'\\log x',U:'\\log x',V:'x',K:'x\\cdot\\dfrac1x',Q:x=>x*Math.log(x)-x}};
 const range=p=>{const [a,b]=(p.way==='sub'?S[p.s]:B[p.b]).r;return[a+(b-a)*p.t0,a+(b-a)*p.t1]};
 const quad=(f,a,b,n=400)=>{let s=0;const h=(b-a)/n;for(let i=0;i<n;i++)s+=h/6*(f(a+i*h)+4*f(a+(i+.5)*h)+f(a+(i+1)*h));return s};
 // 紙の一覧：[はじめの4点, 折り返したあとの4点, 色の位置, 種類]
 const sheets=(p,n)=>{const [a,b]=range(p),o=[];for(let i=0;i<n;i++){const x=a+(b-a)*i/n,y=a+(b-a)*(i+1)/n,c=n>1?i/(n-1):0;if(p.way==='sub'){const e=S[p.s],h=x=>e.f(e.g(x))*e.g1(x),u=e.g(x),w=e.g(y);o.push([[[x,0],[y,0],[y,h(y)],[x,h(x)]],[[u,0],[w,0],[w,e.f(w)],[u,e.f(u)]],c,0])}
   else{const e=B[p.b],u0=e.u(x),u1=e.u(y),v0=e.v(x),v1=e.v(y),q=[[v0,0],[v1,0],[v1,u1],[v0,u0]],r=[[0,u0],[v0,u0],[v1,u1],[0,u1]];o.push([q,q,c,0],[r,r.map(([v,u])=>[u,-v]),c,1])}}return o};
 const area=q=>{let s=0;q.forEach((v,i)=>{const w=q[(i+1)%q.length];s+=v[0]*w[1]-v[1]*w[0]});return Math.abs(s/2)};
 const box=L=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const s of L)for(const q of[s[0],s[1]])for(const [x,y] of q){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}return[a,b,c,d]};
 return {
 hint:'横になぞると、折り紙の広がりが変わります',colors:['#ff3d7f','#ff7a3c','#ffc04a','#a45cff','#2b9bff'],glow:.45,still:5.2,
 params:[
  {k:'way',ja:'折り方',type:'pick',opts:[['sub','置換積分'],['part','部分積分']],v:'sub',main:true},
  {k:'s',ja:'関数',type:'pick',opts:Object.entries(S).map(([k,v])=>[k,v.ja]),v:'sin',main:true,if:p=>p.way==='sub'},
  {k:'b',ja:'関数',type:'pick',opts:Object.entries(B).map(([k,v])=>[k,v.ja]),v:'xc',main:true,if:p=>p.way==='part'},
  {k:'n',ja:'分ける数',tex:'n',min:3,max:40,v:16,main:true,nice:[8,26]},
  {k:'t0',ja:'区間のはじまり',min:0,max:.9,step:.01,v:0,main:true,nice:[0,.25]},
  {k:'t1',ja:'区間のおわり',min:.1,max:1,step:.01,v:1,main:true,nice:[.75,1]},
  {k:'m',ja:'回して重ねる数',min:1,max:12,v:7,main:true,nice:[4,10]},
  {k:'lay',ja:'内側に重ねる花',min:1,max:5,v:3,main:true,if:p=>p.m>1,nice:[2,4]},
  {k:'auto',ja:'自動で折る',type:'toggle',v:true,main:true,fixed:true},
  {k:'fold',ja:'折りぐあい',min:0,max:1,step:.01,v:.5,main:true,if:p=>!p.auto,fixed:true},
  {k:'paper',ja:'紙のこさ',min:.1,max:1,step:.05,v:.75,nice:[.5,.95]},
  {k:'wave',ja:'順番に折るずれ',min:0,max:1,step:.05,v:.6},
 ],
 fix(p){if(p.t1<p.t0+.1){p.t1=Math.min(1,p.t0+.1);p.t0=Math.min(p.t0,p.t1-.1)}},
 presets:[
  {ja:'部分積分の風車',p:{way:'part',b:'xc',m:4,n:18},colors:['#ffd773','#ffb347','#ff5d8f','#8a6bff','#3aa0ff']},
  {ja:'薄紙の花',p:{s:'sq',m:10,n:14,paper:.4,lay:4},colors:['#b48cff','#ff8fd8','#ffe2f2','#66e0ff','#7f8cff']},
  {ja:'波の扇',p:{s:'inv',m:8,n:20,paper:.8,lay:4},colors:['#0a5cff','#0fd4ff','#b6f5ff','#2be0a8','#ffffff']},
  {ja:'一枚の折り目',p:{way:'part',b:'lg',m:1,n:22,paper:.9},colors:['#ff4d3d','#ff8a3c','#ffc861','#2de2c5','#2b7bff']}],
 create(a){let ph=0,spin=0,from=null;const amount=()=>a.p.auto?smooth(.12,.88,.5-.5*Math.cos(ph)):a.e.fold;
  const real=()=>({...a.p,t0:a.e.t0,t1:a.e.t1});
  // 花にする時は、図の左はしを中心に寄せ、縦と横の目もりを変えて広げる（どの紙も同じ割合なので、面積の等しさは変わらない）
  const petal=(L,p,full)=>{if(p.way==='sub'){const [x0,,,]=box(L.map(s=>[s[0],s[0]])),[u0,,,]=box(L.map(s=>[s[1],s[1]])),w=Math.max(...full.flatMap(s=>[s[0][1][0]-full[0][0][0][0],s[1][1][0]-full[0][1][0][0]])),h=Math.max(...full.flatMap(s=>[...s[0],...s[1]]).map(v=>v[1])),X=.92/w,Y=.52/h;return L.map(s=>[s[0].map(v=>[(v[0]-x0)*X+.02,v[1]*Y]),s[1].map(v=>[(v[0]-u0)*X+.02,v[1]*Y]),s[2],s[3]])}
   const V=Math.max(...full.map(s=>s[0][2][0])),U=Math.max(...full.map(s=>s[0][2][1])),z=.96/Math.hypot(1,.72),x=z/V,y=z*.72/U;return L.map(s=>[s[0].map(v=>[v[0]*x,v[1]*y]),s[1].map(v=>s[3]?[v[0]*y,v[1]*x]:[v[0]*x,v[1]*y]),s[2],s[3]])};
  const fitTo=(L,one)=>{const [x0,x1,y0,y1]=box(L);if(one){const z=Math.min(a.w*1.6/(x1-x0),a.h*1.5/(y1-y0));return{z,x:-(x0+x1)/2*z,y:(y0+y1)/2*z}}};
  return {
  step(dt){ph+=dt*.6;spin+=dt*.05},
  down(x,y,id){from??={id,x}},move(x,y,id){if(from?.id!==id)return;a.set('t1',clamp(a.p.t1+(x-from.x)*.4,a.p.t0+.1,1));from.x=x},up(){from=null},
  draw(g,t){const p=real(),one=a.guide||p.m===1,M=one?1:p.m,full=sheets({...p,t0:0,t1:1},12),L0=sheets(p,p.n),L=one?L0:petal(L0,p,full),F=one?fitTo(full,true):{z:1,x:0,y:0},A=amount(),W=a.e.wave;g.lineJoin='round';
   const flat=(s,i)=>{const f=ease(clamp(A*(1+W)-W*s[2])),c=Math.cos(PI*f),k=Math.abs(c)*.96+.04,o=s[0].map((q,j)=>[mix(q[0],s[1][j][0],f),mix(q[1],s[1][j][1],f)]);if(p.way==='part'&&s[3]===0)return{o,back:false,f:0};
    // 折り返しの途中では、紙を横から見るので細くなる
    const m=[(o[0][0]+o[1][0]+o[2][0]+o[3][0])/4,(o[0][1]+o[1][1]+o[2][1]+o[3][1])/4];if(p.way==='sub')for(const q of o){q[0]=m[0]+(q[0]-m[0])*k;q[1]+=Math.sin(PI*f)*.12}else for(const q of o){q[0]=m[0]+(q[0]-m[0])*k;q[1]=m[1]+(q[1]-m[1])*mix(1,k,.3)}return{o,back:c<0,f}};
   for(let r=0;r<(one?1:p.lay);r++)for(let j=0;j<M;j++){const Zr=Math.pow(.66,r),q=one?0:(j+r*.5)/M*TAU+spin*(r%2?-1.4:1),cs=Math.cos(q),sn=Math.sin(q),P=([x,y])=>{const X=(x*F.z+F.x)*Zr,Y=(-y*F.z+F.y)*Zr;return[X*cs-Y*sn,X*sn+Y*cs]};
    L.forEach((s,i)=>{const {o,back,f}=flat(s,i),v=o.map(P),light=.62+.38*Math.sin(q*1+i*.5+t*.7),C=blend(a.line(clamp((s[3]?1-s[2]*.42:s[2]*.72)+r*.13)),[255,255,255],back?.1:.0),e=1-Math.abs(Math.cos(PI*f));
     // 1枚の紙を対角線で2つの面に分け、明るさを変えて折り目に見せる
     for(const [t3,b] of[[[0,1,2],.95],[[0,2,3],.6]]){g.globalCompositeOperation='source-over';g.beginPath();t3.forEach((n,k)=>k?g.lineTo(...v[n]):g.moveTo(...v[n]));g.closePath();const l=b*(.55+.45*light)+e*.25;g.fillStyle=css(C.map(n=>Math.min(255,n*l)),a.e.paper);g.fill()}
     g.globalCompositeOperation='lighter';g.strokeStyle=css(blend(C,[255,255,255],.45),.16+.2*light);g.lineWidth=a.l*(p.n>28?.7:1);g.beginPath();v.forEach((n,k)=>k?g.lineTo(...n):g.moveTo(...n));g.closePath();g.moveTo(...v[0]);g.lineTo(...v[2]);g.stroke()})}
   if(!one)glow([255,255,255])(g,0,0,.06,.4)},
  guide(g,label){const p=a.p,full=sheets({...p,t0:0,t1:1},12),F=fitTo(full,true),P=(x,y)=>[x*F.z+F.x,-y*F.z+F.y],[A,B_]=range(p),f=amount();g.strokeStyle='#fff';const ln=(q,r)=>{g.beginPath();g.moveTo(...q);g.lineTo(...r);g.stroke()},[x0,x1]=box(full);ln(P(Math.min(0,x0),0),P(x1,0));
   if(p.way==='sub'){const e=S[p.s],u=f>.5,l=u?e.g(A):A,r=u?e.g(B_):B_,s=18*a.g;for(const [k,v] of[['a',l],['b',r]]){const [X,Y]=P(v,0);label(k,X,Y+s,num(v),{size:.95})}const [X,Y]=P((l+r)/2,0);label('n',X,Y+s*1.9,u?'u':'x',{color:'#ffe2a0',size:1.15})}
   else{const e=B[p.b],u=e.u(B_),v=e.v(B_);g.setLineDash([5*a.g,4*a.g]);ln(P(0,u),P(v,u));ln(P(v,0),P(v,u));g.setLineDash([]);const X=P(v*.62,u*.3);label('A',...X,'\\int u\\,dv');const m=f>.5?P(u*.5,-v*.3):P(v*.25,u*.8);label('B',...m,'\\int v\\,du',{color:'#bff'});label('v',P(v,0)[0]+12*a.g,P(v,0)[1]+4*a.g,'v');label('u',P(0,u)[0]-12*a.g,P(0,u)[1],'u')}}
 }},
 learn:{
  about:'細い紙1枚が、区間を分けた1つの部分です。折り返す前とあとで、対応する紙の面積は等しくなります（紙のふちはまっすぐなので、分ける数を増やすほど正確になります）。',
  tex(p){const [x0,x1]=range(p),a=num(x0),b=num(x1);if(p.way==='sub'){const e=S[p.s],u0=e.g(x0),u1=e.g(x1),V=e.Q(u1)-e.Q(u0);return[{note:'もとの積分',tex:`\\int_{${a}}^{${b}} ${e.I}\\,dx`},{note:'置きかえと、微分の対応',tex:`u=${e.u},\\quad du=${e.du}`},{note:'区間の対応',tex:`\\begin{array}{c|ccc}x&${a}&\\to&${b}\\\\\\hline u&${num(u0)}&\\to&${num(u1)}\\end{array}`},{note:'置きかえた積分',tex:`\\int_{${num(u0)}}^{${num(u1)}} ${e.J}\\,du=\\left[${e.P}\\right]_{${num(u0)}}^{${num(u1)}}\\fallingdotseq ${num(V,4)}`}]}
   const e=B[p.b],w=e.u(x1)*e.v(x1)-e.u(x0)*e.v(x0),J=quad(x=>e.v(x)*e.u1(x),x0,x1);return[{note:'もとの積分',tex:`\\int_{${a}}^{${b}} ${e.I}\\,dx`},{note:'分け方',tex:`u=${e.U},\\quad v=${e.V}`},{note:'部分積分',tex:'\\int_a^b u\\,v\'\\,dx=\\Bigl[uv\\Bigr]_a^b-\\int_a^b u\'\\,v\\,dx'},{note:'境界の項（大きい長方形 − 小さい長方形）',tex:`\\Bigl[${e.U==='x'&&e.V==='x'?'x^2':`${e.U==='\\log x'?`x${e.U}`:`${e.U}${e.V}`}`}\\Bigr]_{${a}}^{${b}}\\fallingdotseq ${num(w,4)}`},{note:'もう一方の積分',tex:`\\int_{${a}}^{${b}} ${e.K}\\,dx\\fallingdotseq ${num(J,4)}`},{note:'答え',tex:`${num(w,4)}-${num(J,4)}\\fallingdotseq ${num(w-J,4)}`}]},
  table(p){const L=sheets({...p,n:5},5),k=p.way==='sub';return{head:k?['紙','x の図の面積','u の図の面積']:['紙','$u\\,dv$ の面積','$v\\,du$ の面積'],rows:k?L.map((s,i)=>[i+1,num(area(s[0]),3),num(area(s[1]),3)]):Array.from({length:5},(_,i)=>[i+1,num(area(L[i*2][0]),3),num(area(L[i*2+1][0]),3)])}},
  ask:['置換積分で、紙の横幅が広くなった所では、高さはどうなっていますか。','部分積分の2つの図を合わせると、どんな形になりますか。','区間のおわりを変えた時、$u$ の区間も変わります。対応を式で確かめましょう。'],
  more:p=>p.way==='sub'?[{note:'表は区間を 5 つに分けた時の値です。まっすぐなふちで近似しているため、左右で少しずれます。'}]:[{note:'この図のように面積で考えられるのは、u と v がどちらも増加し、0 以上の時です。式そのものは、そうでない時も成り立ちます。'}],moreTitle:'図の見方',
 },
 check(){const o=[];for(const [k,e] of Object.entries(S)){const [a,b]=e.r,x=quad(t=>e.f(e.g(t))*e.g1(t),a,b),u=quad(e.f,e.g(a),e.g(b));o.push([`置換 ${k}`,Math.abs(x-u)<1e-6&&Math.abs(x-(e.Q(e.g(b))-e.Q(e.g(a))))<1e-6]);const L=sheets({way:'sub',s:k,t0:0,t1:1},200);o.push([`紙の面積 ${k}`,L.slice(20,-20).every(s=>Math.abs(area(s[0])-area(s[1]))<area(s[0])*.02+1e-6)])}
  for(const [k,e] of Object.entries(B)){const [a,b]=e.r,x=quad(t=>e.u(t)*e.v1(t),a,b),y=quad(t=>e.v(t)*e.u1(t),a,b),w=e.u(b)*e.v(b)-e.u(a)*e.v(a);o.push([`部分積分 ${k}`,Math.abs(x+y-w)<1e-6&&Math.abs(x-(e.Q(b)-e.Q(a)))<1e-6]);const L=sheets({way:'part',b:k,t0:0,t1:1},20);o.push([`長方形になる ${k}`,Math.abs(L.reduce((s,q)=>s+area(q[0]),0)-w)<1e-9])}return o}
}};
