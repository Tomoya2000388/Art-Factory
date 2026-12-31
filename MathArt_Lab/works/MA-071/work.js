// 条件付きの花：1回の試行が1本の茎。円の角度がそのまま確率で、まず A か A でないか、次に B か B でないかに分かれて咲く
export default ({TAU,PI,clamp,mix,ease,mod,num,css,blend,glow})=>{
 const prob=p=>({A:p.a,B:p.a*p.b+(1-p.a)*p.c,AB:p.a*p.b,Ab:p.a*(1-p.b),aB:(1-p.a)*p.c,ab:(1-p.a)*(1-p.c)});
 const fits={none:()=>true,A:(x,y)=>x,nA:(x,y)=>!x,B:(x,y)=>y,nB:(x,y)=>!y},NAME={A:'A',nA:'\\overline{A}',B:'B',nB:'\\overline{B}'};
 // 円周の位置 u（0〜1）から結果を決める。並び：A∩B, A∩¬B, ¬A∩¬B, ¬A∩B
 const which=(p,u)=>{const q=prob(p);return u<q.AB?[1,1]:u<p.a?[1,0]:u<p.a+q.ab?[0,0]:[0,1]};
 const f3=x=>num(x,3),same=p=>Math.abs(p.b-p.c)<1e-9;
 return {
 hint:'輪の上の点をひっぱると、枝分かれの確率が変わります',colors:['#ff6fb5','#8a6bff','#3aa0ff','#2de2c5','#ffd28a'],glow:.55,still:6,
 params:[
  {k:'a',ja:'A が起こる確率',tex:'P(A)',min:.05,max:.95,step:.01,v:.55,main:true,nice:[.2,.8]},
  {k:'b',ja:'A の時に B が起こる確率',tex:'P_A(B)',min:0,max:1,step:.01,v:.7,main:true},
  {k:'c',ja:'A でない時に B が起こる確率',tex:'P_{\\overline{A}}(B)',min:0,max:1,step:.01,v:.35,main:true},
  {k:'cond',ja:'条件（わかっていること）',type:'pick',opts:[['none','なし'],['A','A'],['nA','A でない'],['B','B'],['nB','B でない']],v:'none',main:true},
  {k:'n',ja:'試行の回数',min:10,max:900,step:10,v:460,main:true,nice:[200,800]},
  {k:'v1',ja:'B の時の色の値',min:0,max:10,step:.5,v:9,learn:true},{k:'v0',ja:'B でない時の色の値',min:0,max:10,step:.5,v:2,learn:true},
  {k:'petal',ja:'花びらの大きさ',min:.3,max:2,step:.05,v:1},
  {k:'gen',ja:'何回めの生成',min:1,max:999,v:1,fixed:true},
  {k:'again',ja:'もう一度ためす',type:'action',main:true,run:a=>a.set('gen',a.p.gen%999+1,true)},
 ],
 presets:[
  {ja:'B とわかった時',p:{cond:'B',n:700}},
  {ja:'独立の花',p:{a:.5,b:.4,c:.4,n:600},colors:['#ffd773','#ff9a76','#c79bff','#7cc8ff','#fff1c9']},
  {ja:'まれな赤',p:{a:.12,b:.9,c:.08,n:900,petal:.8},colors:['#ff4d3d','#ff8a3c','#5b8bff','#ffc861','#ffffff']},
  {ja:'A の側だけ',p:{cond:'A',a:.68,b:.5,c:.8,n:640},colors:['#4be38a','#b7f06a','#23c4a7','#5aa9ff','#f6e58d']}],
 create(a){let key='',X=[],born=0;const R=()=>Math.min(a.w*.86,a.h*.86,1.05);
  const build=()=>{const k=[a.p.gen,a.seed].join();if(k!==key){key=k;born=0;const r=a.random('t'+a.p.gen);X=Array.from({length:900},()=>({u:r(),z:r(),h:r(),on:1}))}};
  const ang=u=>u*TAU-PI/2;const tally=()=>{build();const o={AB:0,Ab:0,aB:0,ab:0,n:a.p.n};for(let i=0;i<a.p.n;i++){const [x,y]=which(a.p,X[i].u);o[(x?'A':'a')+(y?'B':'b')]++}return o};
  const cuts=()=>{const p=a.p,q=prob(p);return[['b',q.AB,1.0],['a',p.a,1.0],['c',p.a+q.ab,1.0]]};
  return {
  facts:tally,replay(){born=0},down(){a.set('gen',a.p.gen%999+1)},
  step(dt){build();born+=dt;const s=1-Math.exp(-(a.real||dt)*5);for(let i=0;i<a.p.n;i++){const o=X[i],w=+fits[a.p.cond](...which(a.p,o.u));o.on+=(w-o.on)*s}},
  handles(){const r=R();return cuts().map(([k,u,s])=>({id:k,x:Math.cos(ang(u))*r*s,y:Math.sin(ang(u))*r*s,move:(x,y)=>{const v=mod((Math.atan2(y,x)+PI/2)/TAU,1),A=a.p.a;if(k==='a')a.set('a',clamp(v,.05,.95));else if(k==='b')a.set('b',clamp(v>.5+A/2?0:v/A));else a.set('c',clamp(1-(v<A/2?1:(v-A)/(1-A))))}}))},
  draw(g,t){build();const p=a.p,e=a.e,q=prob(e),r=R(),W=[255,255,255],n=p.n,mid={AB:q.AB/2,Ab:q.AB+q.Ab/2,ab:e.a+q.ab/2,aB:1-q.aB/2};g.globalCompositeOperation='lighter';
   const n1=[[ang(e.a/2),.2],[ang(e.a+(1-e.a)/2),.2]];
   for(let i=0;i<n;i++){const o=X[i],[x,y]=which(p,o.u),k=(x?'A':'a')+(y?'B':'b'),col=a.k({AB:0,Ab:1,ab:2,aB:3}[k]),go=ease(clamp(born*.9-i/n*1.6)),on=.07+.93*o.on;if(go<=0)continue;
    const th=ang(o.u)+Math.sin(t*.5+o.z*TAU)*.006,L=r*(.36+.59*Math.pow(o.h,.6))*mix(.2,1,go)*(.985+.015*Math.sin(t*.9+o.z*9)),m=n1[x?0:1],w=ang(mid[k]),P1=[Math.cos(m[0])*r*.2,Math.sin(m[0])*r*.2],P2=[Math.cos(w)*r*.36,Math.sin(w)*r*.36],E=[Math.cos(th)*L,Math.sin(th)*L],pu=.5+.5*Math.sin(t*1.2-o.h*5+o.z*2);
    g.strokeStyle=css(col,on*(.1+.13*pu)*clamp(300/n,.5,1.3));g.lineWidth=a.l*.9;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(...P1,...P2,E[0]*.9,E[1]*.9);g.lineTo(...E);g.stroke();
    const s=r*.034*p.petal*clamp(Math.sqrt(420/n),.7,2.2)*(.7+.6*o.z)*go,c=Math.cos(th),d=Math.sin(th),pt=(u,v)=>[E[0]+c*u-d*v,E[1]+d*u+c*v];g.fillStyle=css(blend(col,W,.12*pu),on*(.34+.4*pu));g.beginPath();g.moveTo(...pt(-s,0));g.quadraticCurveTo(...pt(s*.2,s*1.1),...pt(s*1.7,0));g.quadraticCurveTo(...pt(s*.2,-s*1.1),...pt(-s,0));g.fill();if(y){g.strokeStyle=css(blend(col,W,.6),on*.75);g.lineWidth=a.l*.8;g.stroke()}}
   // 輪：角度が確率（理論値）
   const seg=(u0,u1,c,on)=>{if(u1-u0<1e-4)return;g.strokeStyle=css(c,on);g.lineWidth=r*.018;g.lineCap='butt';g.beginPath();g.arc(0,0,r*1.0,ang(u0)+.006,ang(u1)-.006);g.stroke()},o=(x,y)=>fits[p.cond](x,y)?.95:.13;seg(0,q.AB,a.k(0),o(1,1));seg(q.AB,e.a,a.k(1),o(1,0));seg(e.a,e.a+q.ab,a.k(2),o(0,0));seg(e.a+q.ab,1,a.k(3),o(0,1));g.lineCap='round';
   // まん中：色の値の期待値
   const pB=p.cond==='B'?1:p.cond==='nB'?0:p.cond==='A'?e.b:p.cond==='nA'?e.c:q.B,ex=pB*e.v1+(1-pB)*e.v0,c=a.line(ex/10);glow(c)(g,0,0,r*.3,.95);glow(blend(c,W,.5))(g,0,0,r*.1,1)},
  guide(g,label){const p=a.p,q=prob(p),r=R()*.8,put=(k,u,w,s)=>{if(w<.035||!fits[p.cond](k[0]==='A',k[1]==='B'))return;const x=Math.cos(ang(u))*r,y=Math.sin(ang(u))*r;g.fillStyle='rgba(0,0,0,.7)';g.beginPath();g.ellipse(x,y,34*a.g,15*a.g,0,0,TAU);g.fill();label(k,x,y,s)};put('AB',q.AB/2,q.AB,'A\\cap B');put('Ab',q.AB+q.Ab/2,q.Ab,'A\\cap\\overline{B}');put('ab',p.a+q.ab/2,q.ab,'\\overline{A}\\cap\\overline{B}');put('aB',1-q.aB/2,q.aB,'\\overline{A}\\cap B')}
 }},
 learn:{live:true,
  about:'輪の長さが計算した確率、花びら1まいが試行1回です。条件を選ぶと、当てはまらない花は消えて、残った中での割合を考えます。',
  tex(p,f){const q=prob(p),o=[{note:'乗法定理',tex:`\\begin{aligned}P(A\\cap B)&=P(A)\\,P_A(B)\\\\&=${num(p.a)}\\times ${num(p.b)}=${num(q.AB,4)}\\end{aligned}`},{note:'B が起こる確率',tex:`P(B)=${num(q.AB,4)}+${num(1-p.a)}\\times ${num(p.c)}=${num(q.B,4)}`}];
   o.push({note:'B とわかった時に、A である確率',tex:q.B>0?`P_B(A)=\\dfrac{P(A\\cap B)}{P(B)}=\\dfrac{${num(q.AB,4)}}{${num(q.B,4)}}\\fallingdotseq ${f3(q.AB/q.B)}`:'P(B)=0\\text{ なので決められない}'});
   if(f?.n){const c=p.cond,N=c==='A'?f.AB+f.Ab:c==='nA'?f.aB+f.ab:c==='B'?f.AB+f.aB:c==='nB'?f.Ab+f.ab:f.n,ev=c==='B'||c==='nB'?'A':'B',hit=c==='A'?f.AB:c==='nA'?f.aB:c==='B'?f.AB:c==='nB'?f.Ab:f.AB+f.aB,th=c==='A'?p.b:c==='nA'?p.c:c==='B'?(q.B?q.AB/q.B:NaN):c==='nB'?(q.B<1?q.Ab/(1-q.B):NaN):q.B;const sym=c==='none'?'P(B)':`P_{${NAME[c]}}(${ev})`;o.push({note:`実際の花で数えた ${ev} の割合`,tex:N?`\\dfrac{${hit}}{${N}}\\fallingdotseq ${f3(hit/N)}\\quad(\\text{計算では }${sym}${th===th?`\\fallingdotseq ${f3(th)}`:'\\text{ なし}'})`:'\\text{当てはまる花がない}'})}
   o.push({note:'独立かどうか',tex:same(p)?`P_A(B)=P_{\\overline{A}}(B)\\ \\Rightarrow\\ A,B\\text{ は独立}`:`P_A(B)\\neq P_{\\overline{A}}(B)\\ \\Rightarrow\\ A,B\\text{ は独立でない}`},{note:'色の値 X の期待値（条件なし）',tex:`E(X)=${num(p.v1)}\\times ${num(q.B,4)}+${num(p.v0)}\\times ${num(1-q.B,4)}\\fallingdotseq ${f3(p.v1*q.B+p.v0*(1-q.B))}`});return o},
  ask:['$P_A(B)$ と $P_B(A)$ は同じですか。条件を A と B で切り替えて、残る花をくらべましょう。','2つの枝の B の確率を同じにすると、条件 A をつけても B の割合が変わりません。なぜですか。','試行の回数を増やすと、花の割合と輪の長さはどうなりますか。'],
  more:p=>[{note:'高校の教科書の $P_A(B)$ は、$P(B\\mid A)$ とも書きます。どちらも「A が起こった時に B が起こる確率」です。'}]
 },
 check(){const p={a:.3,b:.8,c:.25},q=prob(p);let n=0,m=0;for(let i=0;i<20000;i++){const [x,y]=which(p,(i+.5)/20000);if(y){m++;n+=x}}return[['4つの確率の和は1',Math.abs(q.AB+q.Ab+q.aB+q.ab-1)<1e-12],['輪の長さと条件付き確率',Math.abs(n/m-q.AB/q.B)<1e-3],['P(B)',Math.abs(m/20000-q.B)<1e-3]]}
}};
