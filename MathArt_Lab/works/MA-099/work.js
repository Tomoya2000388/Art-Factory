// 複素数の万華鏡：小さな円を m 乗して花びらにし、w を何度もかけて拡大・回転させ、1のn乗根をかけて n 回対称にならべる
export default ({TAU,PI,clamp,mix,num,coef,signed,css,blend,glow,rad,deg,mod,gcd})=>{
 const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],pol=(r,q)=>[r*Math.cos(q),r*Math.sin(q)];
 const pow=(z,n)=>{const r=Math.hypot(...z),q=Math.atan2(z[1],z[0]);return pol(Math.pow(r,n),q*n)}; // ド・モアブルの定理
 const cx=(z,d=2)=>{const [x,y]=z.map(v=>Number(v.toFixed(d)));return y===0?num(x,d):x===0?`${coef(y,d)}i`:`${num(x,d)}${y<0?'-':'+'}${coef(Math.abs(y),d)}i`};
 return {
 hint:'点 w をつまむと、模様がうずを巻きます',colors:['#ff4fa0','#ffb14a','#2de2c5','#3a7bff','#a45cff'],glow:.7,still:5,
 params:[
  {k:'r',ja:'w の絶対値',tex:'|w|',min:.7,max:1.3,step:.005,v:.8,main:true,nice:[.74,.92]},
  {k:'q',ja:'w の偏角',tex:'\\arg w',unit:'°',min:-180,max:180,step:.5,v:18,main:true,nice:[-40,40]},
  {k:'n',ja:'n乗根の数（何回対称か）',tex:'n',min:1,max:16,v:10,main:true,nice:[5,14]},
  {k:'K',ja:'w をかける回数',tex:'k',min:0,max:60,v:18,main:true,nice:[10,36]},
  {k:'m',ja:'もとの円を何乗するか',tex:'m',min:1,max:8,v:2,main:true,nice:[1,4]},
  {k:'rho',ja:'もとの円の半径',tex:'\\rho',min:.03,max:.95,step:.01,v:.3,main:true,nice:[.12,.45]},
  {k:'look',ja:'描き方',type:'pick',opts:[['petal','花びら'],['web','根を結ぶ'],['dot','光の点']],v:'petal',main:true},
  {k:'skip',ja:'いくつ先の根と結ぶか',min:1,max:7,v:3,main:true,if:p=>p.look==='web',nice:[1,5]},
  {k:'fill',ja:'ガラスの色',min:0,max:1,step:.05,v:.45},
  {k:'turn',ja:'全体を回す速さ',min:-3,max:3,step:.1,v:1,nice:[-1.5,1.5]},
 ],
 presets:[
  {ja:'レースのうず',p:{look:'web',n:12,skip:5,r:.86,q:15,K:24},colors:['#ffffff','#ffe2f2','#ff8fd8','#b48cff','#7cc8ff']},
  {ja:'バラ窓',p:{n:12,q:15,r:.74,K:14,m:3,rho:.24,fill:.35},colors:['#ff3d5a','#ffb347','#2b7bff','#7a2bff','#2be0a8']},
  {ja:'銀河の種',p:{look:'dot',n:9,r:.9,q:-23,K:40,rho:.12,m:2},colors:['#ffd773','#fff1c9','#8fb7ff','#5b5bff','#ff9a76']},
  {ja:'大きな三つ葉',p:{n:3,r:.86,q:20,K:26,m:4,rho:.36,fill:.3},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#5aa9ff']}],
 create(a){let spin=0,from=null;const Z=.46;
  return {
  step(dt){spin+=dt*.08*a.p.turn},
  handles(){const w=pol(a.p.r,rad(a.p.q));return[{id:'w',x:w[0]*Z,y:-w[1]*Z,move:(x,y)=>{a.set('r',clamp(Math.hypot(x,y)/Z,.7,1.3));a.set('q',deg(Math.atan2(-y,x)))}}]},
  down(x,y,id){from??={id,x}},move(x,y,id){if(from?.id!==id)return;a.set('rho',clamp(a.p.rho+(x-from.x)*.4,.03,.95));from.x=x},up(){from=null},
  draw(g,t){const p=a.p,r=a.e.r,q=rad(p.q),K=p.K,rho=a.e.rho,N=p.n,big=Math.max(1,Math.pow(r,K))*Math.pow(1+rho,p.m),S=.93/big*(p.look==='petal'?1:Math.pow(1+rho,p.m)),lim=.004,seg=clamp(Math.round((a.small?700:2200)/(N*Math.min(K+1,40))*8),18,64);g.globalCompositeOperation='lighter';
   const base=[];if(p.look!=='web')for(let i=0;i<=seg;i++)base.push(pow([1+rho*Math.cos(i/seg*TAU),rho*Math.sin(i/seg*TAU)],p.m));const turn=pol(1,spin),layers=Math.min(K+1,1/Math.max(.02,Math.abs(Math.log(r)))*(p.look==='web'?.9:p.m*Math.log((1+rho)/Math.max(.05,1-rho)))),cover=Math.max(1,layers*Math.max(1,p.look==='web'?N/3:N*Math.asin(rho)*p.m/PI)),crowd=clamp(2.3/Math.pow(cover,.62),.08,1);
   for(let k=K;k>=0;k--){const w=pow(pol(r,q),k),R=Math.pow(r,k)*S;if(R<lim||R>40)continue;const c=a.c(k*.1-t*.03),lit=.5+.5*Math.sin(k*.55-t*1.3);
    if(p.look==='web'){const V=Array.from({length:N},(_,j)=>mul(mul(w,pol(1,j/N*TAU)),turn));g.strokeStyle=css(c,(.3+.6*lit)*mix(1,crowd,.85));g.lineWidth=a.l*(1+.7*lit);g.beginPath();for(let j=0;j<N;j++){const A=V[j],B=V[(j+p.skip)%N];g.moveTo(A[0]*S,-A[1]*S);g.lineTo(B[0]*S,-B[1]*S)}g.stroke();if(a.e.fill>.01){g.fillStyle=css(c,.05*a.e.fill);g.beginPath();V.forEach((v,j)=>j?g.lineTo(v[0]*S,-v[1]*S):g.moveTo(v[0]*S,-v[1]*S));g.fill()}for(const v of V)glow(c)(g,v[0]*S,-v[1]*S,.012+.03*R,(.5+.5*lit)*mix(1,crowd,.7));continue}
    for(let j=0;j<N;j++){const u=mul(mul(w,pol(1,j/N*TAU)),turn);if(p.look==='dot'){for(let i=0;i<seg;i+=Math.max(1,Math.floor(seg/14))){const z=mul(base[i],u);glow(a.c(k*.045+i/seg*.3-t*.03))(g,z[0]*S*.6,-z[1]*S*.6,.006+.034*R,(.35+.6*lit)*mix(1,crowd,.8))}continue}
     g.beginPath();for(let i=0;i<=seg;i++){const z=mul(base[i],u);i?g.lineTo(z[0]*S,-z[1]*S):g.moveTo(z[0]*S,-z[1]*S)}if(a.e.fill>.01){g.fillStyle=css(c,(.12+.3*lit)*a.e.fill*crowd);g.fill()}g.strokeStyle=css(c,(.35+.6*lit)*mix(1,crowd,.9));g.lineWidth=a.l*(.9+.7*lit)*clamp(R*3,.55,1);g.stroke()}}},
  guide(g,label){const p=a.p,w=pol(p.r,rad(p.q)),P=z=>[z[0]*Z,-z[1]*Z];g.fillStyle='rgba(0,0,0,.55)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);g.strokeStyle='rgba(255,255,255,.6)';g.beginPath();g.moveTo(-a.w,0);g.lineTo(a.w,0);g.moveTo(0,-a.h);g.lineTo(0,a.h);g.stroke();g.beginPath();g.arc(0,0,Z,0,TAU);g.stroke();label('re',a.w-22*a.g,14*a.g,'\\text{実軸}',{size:.8});label('im',26*a.g,-a.h+16*a.g,'\\text{虚軸}',{size:.8});label('one',Z+10*a.g,14*a.g,'1');
   g.fillStyle='#ffe2a0';for(let j=0;j<p.n;j++){const [x,y]=P(pol(1,j/p.n*TAU));g.beginPath();g.rect(x-4*a.g,y-4*a.g,8*a.g,8*a.g);g.fill()}if(p.n>1&&p.n<13)label('z1',Math.cos(TAU/p.n)*Z*1.17,-Math.sin(TAU/p.n)*Z*1.17,'\\zeta',{color:'#ffe2a0'});
   g.strokeStyle='#fff';g.lineWidth=1.8*a.g;g.beginPath();for(let k=0;k<=Math.min(p.K,14);k++){const q=P(pow(w,k));k?g.lineTo(...q):g.moveTo(...q)}g.stroke();g.fillStyle='#fff';for(let k=0;k<=Math.min(p.K,14);k++){const q=P(pow(w,k));g.beginPath();g.arc(...q,3.4*a.g,0,TAU);g.fill()}for(const k of[1,2,3]){const z=pow(w,k),q=P(z),l=Math.hypot(...q)||1;if(k<=p.K&&(k===1||Math.abs(Math.sin(rad(p.q)/2))*2*Z*a.u>26))label('w'+k,q[0]+q[0]/l*22*a.g,q[1]+q[1]/l*22*a.g,k===1?'w':`w^${k}`)}}
 }},
 learn:{
  about:'補助線は複素数平面です。白い点が $1,\\ w,\\ w^2,\\ \\cdots$、四角い点が 1 の $n$ 乗根です。模様は、これらを全部かけ合わせた形です（全体は、見やすいようにゆっくり回しています）。',
  tex(p){const w=pol(p.r,rad(p.q)),k=Math.min(p.K,5)||2,z=pol(1,TAU/p.n);return[{note:'w の極形式',tex:`w=${num(p.r,3)}(\\cos ${num(p.q,1)}^\\circ+i\\sin ${num(p.q,1)}^\\circ)\\fallingdotseq ${cx(w)}`},{note:'かけると、絶対値は積、偏角は和になる',tex:`|zw|=|z||w|,\\quad \\arg zw=\\arg z+\\arg w`},{note:'ド・モアブルの定理',tex:`\\begin{aligned}w^{${k}}&=${num(p.r,3)}^{${k}}\\{\\cos(${k}\\times ${p.q<0?`(${num(p.q,1)}^\\circ)`:`${num(p.q,1)}^\\circ`})+i\\sin(${k}\\times ${p.q<0?`(${num(p.q,1)}^\\circ)`:`${num(p.q,1)}^\\circ`})\\}\\\\&\\fallingdotseq ${cx(pow(w,k))}\\end{aligned}`},{note:`1 の ${p.n} 乗根（z^n = 1 の解）`,tex:p.n===1?'z=1':`z_j=\\cos\\dfrac{360^\\circ\\times j}{${p.n}}+i\\sin\\dfrac{360^\\circ\\times j}{${p.n}}\\ (j=0,1,\\cdots,${p.n-1})`},...(p.n>1?[{note:'となりの根',tex:`\\zeta=z_1\\fallingdotseq ${cx(z)}`}]:[]),{note:'花びらの式（s は 0° から 360°）',tex:`z=w^k z_j\\{1+${num(p.rho)}(\\cos s+i\\sin s)\\}^{${p.m}}`}]},
  table(p){const w=pol(p.r,rad(p.q));return{head:['$k$','$|w^k|$','$\\arg w^k$','$w^k$'],rows:[0,1,2,3,4,5,10].map(k=>[k,num(Math.pow(p.r,k),3),num(p.q*k,1)+'°','$'+cx(pow(w,k))+'$'])}},
  ask:['$|w|$ を 1 にすると、点 $w^k$ はどんな図形の上に並びますか。','偏角を $360^\\circ\\div n$ にすると、うずが消えて見えるのはなぜですか。','$n$ 乗根を全部足すと、いくつになりますか。$n$ を変えて考えましょう。'],
 },
 check(){const w=pol(1.1,.7);let z=[1,0];for(let i=0;i<7;i++)z=mul(z,w);const P=pow(w,7),n=9,R=Array.from({length:n},(_,j)=>pol(1,j/n*TAU)),s=R.reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],[0,0]);return[['ド・モアブルの定理',Math.hypot(z[0]-P[0],z[1]-P[1])<1e-9],['根はn乗すると1',R.every(r=>{const q=pow(r,n);return Math.hypot(q[0]-1,q[1])<1e-9})],['根の和は0',Math.hypot(...s)<1e-9],['絶対値の積',Math.abs(Math.hypot(...mul([1,2],[3,-1]))-Math.sqrt(50))<1e-9]]}
}};
