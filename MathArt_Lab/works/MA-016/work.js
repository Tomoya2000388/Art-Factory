// ふたごの翼：2つの辺の長さが同じ三角形（二等辺三角形）に糸をはり、左右の翼にする
export default ({TAU,PI,clamp,mix,mod,css,blend,glow,noise,deg,num})=>{
 // 同じ長さの辺 L、のこりの辺 c の二等辺三角形。てっぺんの角
 const top=(L,c)=>2*Math.asin(clamp(c/(2*L),0,1)),foot=(L,c)=>(PI-top(L,c))/2;
 // てっぺんを原点、まん中の向きを q にした3つの頂点
 const tri=(L,c,q)=>{const h=top(L,c)/2;return[[0,0],[Math.cos(q-h)*L,Math.sin(q-h)*L],[Math.cos(q+h)*L,Math.sin(q+h)*L]]};
 const U=.092,kind=(L,c)=>c===L?'正三角形':'二等辺三角形';
 return {
 hint:'はねの先をひっぱると、三角形の形がかわります',colors:['#5ad1ff','#a88bff','#ff8fc8','#ffd98a','#5cf0c0'],glow:.7,still:5.8,
 params:[
  {k:'form',ja:'生きもの',type:'pick',opts:[['fly','ちょう'],['bird','鳥'],['dragon','とんぼ'],['flower','花']],v:'fly',main:true},
  {k:'L',ja:'同じ長さの2つのへん',min:3,max:10,v:9,main:true,nice:[6,10]},
  {k:'c',ja:'のこりのへん',min:1,max:16,v:8,main:true,nice:[4,12]},
  {k:'equal',ja:'正三角形にする',type:'toggle',v:false,main:true},
  {k:'flap',ja:'はばたき',min:0,max:1,step:.05,v:.6,main:true,nice:[.3,.9]},
  {k:'line',ja:'糸の数',min:4,max:40,v:22,main:true,nice:[12,36]},
  {k:'herd',ja:'なかまの数',min:0,max:16,v:7,unit:'ひき',main:true,nice:[3,14]},
  {k:'fast',ja:'はばたく速さ',min:.2,max:3,step:.1,v:1},
  {k:'under',ja:'下のはねの大きさ',min:.3,max:1,step:.05,v:.7},
 ],
 fix(p){if(p.equal)p.c=p.L;else p.c=Math.min(p.c,2*p.L-2)},
 presets:[
  {ja:'白い鳥',p:{form:'bird',L:10,c:6,herd:9},colors:['#ffffff','#9fd8ff','#c7d8ff','#ffe8c0','#a8f0ff']},
  {ja:'正三角形の花',p:{form:'flower',L:9,c:9,equal:true,herd:4,line:30},colors:['#ff6fb5','#ffb0d8','#8a6bff','#ffd98a','#66e0ff']},
  {ja:'細いとんぼ',p:{form:'dragon',L:10,c:3,herd:10,line:14},colors:['#2de2c5','#7cffd0','#3aa0ff','#e8ff9a','#b6f5ff']},
  {ja:'大きく開く',p:{form:'fly',L:8,c:11,herd:5,under:.9,flap:.4},colors:['#ff8a3c','#ffc861','#ff5fa2','#7a5cff','#fff1c9']}],
 create(a){let T=0,F=0,open=0,hold=0;const fold=ph=>mix(1-a.e.flap*(.5+.5*Math.sin(F*3+ph))*.82,1,open);const drops=[];
  // 1ぴき分の翼：[長さL, 辺c, 向き, つけ根x, つけ根y, 色]
  const wings=()=>{const L=a.e.L*U,c=Math.min(a.e.c,2*a.e.L-.5)*U,h=top(L,c)/2,f=a.p.form,u=a.e.under;if(f==='bird')return[[L,c,Math.max(-.12-h*.25,-PI/2+h+.1),.035,-.02,0],[L*.62,c*.62,.55+Math.min(h*.3,PI/2-h-.6),.03,.03,1]];if(f==='dragon')return[[L,c,-.42,.02,-.16,0],[L*.94,c*.94,.3,.02,-.05,1]];if(f==='flower'){const n=Math.max(3,Math.min(9,Math.floor(TAU/(2*h)+1e-6)));return Array.from({length:n},(_,i)=>[L,c,-PI/2+i/n*TAU,0,0,i,true])}return[[L,c,Math.max(-.62,-PI/2+h+.1),.02,-.05,0],[L*u,c*u,Math.min(h*u+.25,PI/2-h-.08),.02,.04,1]]};
  const wing=(g,[L,c,q,bx,by,ci],sx,al,m,k,t)=>{const v=tri(L,c,q).map(([x,y])=>[(x+bx)*sx,y+by]),[A,B,C]=v,wh=[255,255,255],c0=a.k(ci),c1=a.k(ci+2),P=(p,q,s)=>[mix(p[0],q[0],s),mix(p[1],q[1],s)];
   const G=g.createLinearGradient(...A,(B[0]+C[0])/2,(B[1]+C[1])/2);G.addColorStop(0,css(c1,.05*al));G.addColorStop(1,css(c0,.34*al));g.fillStyle=G;g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...C);g.closePath();g.fill();
   // 同じ長さの2辺に、同じ間かくで糸をかける
   const S=g.createLinearGradient(...A,(B[0]+C[0])/2,(B[1]+C[1])/2);S.addColorStop(0,css(blend(c1,wh,.5),.55*al));S.addColorStop(1,css(c0,.6*al));g.strokeStyle=S;g.lineWidth=a.l*k;g.beginPath();for(let i=1;i<m;i++){const s=i/m;g.moveTo(...P(A,B,s));g.lineTo(...P(C,A,s))}g.stroke();
   g.strokeStyle=css(c1,.42*al);g.beginPath();for(let i=1;i<m;i++){const s=i/m;g.moveTo(...P(A,B,s));g.lineTo(...P(B,C,s));g.moveTo(...P(A,C,s));g.lineTo(...P(C,B,s))}g.stroke();
   g.strokeStyle=css(blend(c0,wh,.45),.95*al);g.lineWidth=a.l*1.7*k;g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...C);g.closePath();g.stroke();return v};
  const one=(g,s,al,m,ph,t,main)=>{const W=wings(),f=main?fold(ph):1-a.e.flap*(.5+.5*Math.sin(F*3+ph))*.82,k=1/s,wh=[255,255,255];
   for(const w of W){if(w[6]){const z=mix(1-.35*a.e.flap*(.5+.5*Math.sin(F*2+w[5]*1.1+ph)),1,main?open:0);g.save();g.scale(z,z);const v=wing(g,w,1,al,m,k/z,t);if(main)for(const p of v.slice(1))glow(a.k(w[5]))(g,...p,.07,al);g.restore()}else for(const d of[-1,1]){const v=wing(g,w,d*f,al,m,k,t);if(main)for(const p of v.slice(1))glow(a.k(w[5]))(g,...p,.07,al)}}
   const c=a.k(3),b=a.p.form;if(b==='flower'){glow(c)(g,0,0,.13,al);return}const l=b==='dragon'?.62:b==='bird'?.2:.26,y0=b==='bird'?-.2:-.2;g.strokeStyle=css(blend(c,wh,.4),al);g.lineWidth=(b==='dragon'?.018:.026);g.lineCap='round';g.beginPath();g.moveTo(0,y0+.04);g.lineTo(0,y0+l+.12);g.stroke();glow(c)(g,0,y0,b==='bird'?.09:.075,al);
   g.lineWidth=a.l*1.5*k;g.strokeStyle=css(blend(c,wh,.3),.85*al);g.beginPath();if(b==='bird'){const q=tri(.24,.16,PI/2).map(([x,y])=>[x,y+.06]);q.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();for(let i=1;i<5;i++){g.moveTo(...q[0]);g.lineTo(mix(q[1][0],q[2][0],i/5),q[1][1])}g.moveTo(-.018,y0-.03);g.lineTo(0,y0-.09);g.lineTo(.018,y0-.03)}else if(b==='fly')for(const d of[-1,1]){g.moveTo(0,y0);g.quadraticCurveTo(d*.05,y0-.16,d*.13,y0-.2)}g.stroke()};
  const scale=()=>{const p=a.p,L=a.e.L*U,x=L+.05;return p.form==='flower'?Math.min(.93/L,a.w*.95/L,1.25):Math.min(1.35,a.w*.96/x,a.h*.98/(L*.95+.1))};
  return {
  step(dt){T+=dt;F+=dt*a.p.fast;hold=Math.max(0,hold-dt);open+=((a.guide||hold>0?1:0)-open)*(1-Math.exp(-dt*7))},
  handles(){const p=a.p,s=scale(),w=wings()[0],h=top(w[0],w[1])/2,B=[(Math.cos(w[2]+(p.form==='flower'?h:-h))*w[0]+w[3])*s,(Math.sin(w[2]+(p.form==='flower'?h:-h))*w[0]+w[4])*s];const f=p.form==='flower'?1:fold(0);return[{id:'v',x:B[0]*f,y:B[1],move(x,y){hold=1.6;const X=x/s/Math.max(.3,f)-w[3],Y=y/s-w[4],L=clamp(Math.round(Math.hypot(X,Y)/U),3,10),d=Math.abs(Math.atan2(Y,X)-w[2]),q=Math.min(PI*.46,d>PI?TAU-d:d);a.set('L',L);if(!p.equal)a.set('c',Math.max(1,Math.round(2*L*Math.sin(q))))}}]},
  down(x,y){drops.push([x,y,a.t]);if(drops.length>5)drops.shift();F+=.6},move(x,y){this.last=[x,y]},
  draw(g,t){const p=a.p,n=p.herd;g.globalCompositeOperation='lighter';while(drops.length&&t-drops[0][2]>4)drops.shift();
   // 風の線
   for(let i=0;i<15;i++){g.beginPath();for(let j=0;j<=50;j++){const x=(j/25-1)*a.w,y=(i/14*2-1)*a.h*.95+.12*noise(x*.8+i*.12,i*.3,t*.13);j?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=css(a.c(i*.05+.1),.13);g.lineWidth=a.l;g.stroke()}
   for(let i=0;i<n;i++){const z=.13+.13*((i*5)%7)/6,d=i%2?1:-1,sp=2*a.w+.8;let x=mod(i*sp*.618+t*.07*(1+z*4),sp)-sp/2,y=a.h*(-.82+1.64*(((i*7+3)%16)/15))+.08*Math.sin(t*.5+i*2);for(const [X,Y,q] of drops){const e=Math.exp(-(t-q)*.8)*(1-Math.exp(-(t-q)*5)),m=Math.hypot(x-X,y-Y)+.1;x+=(X-x)/m*e*Math.min(.35,m*.6);y+=(Y-y)/m*e*Math.min(.35,m*.6)}g.save();g.translate(x,y);g.rotate((p.form==='flower'?t*.2+i:.5+.25*Math.sin(t*.4+i)));g.scale(z,z);one(g,z,.62,7,i*1.7,t*1.4,false);g.restore()}
   const s=scale();g.save();if(!a.guide)g.translate(0,.02*Math.sin(t*.9));g.scale(s,s);if(p.form==='flower'&&!a.guide)g.rotate(0);one(g,s,1,Math.round(a.e.line),0,t,true);g.restore()},
  guide(g,label){const p=a.p,s=scale(),w=wings()[0],v=tri(w[0],w[1],w[2]).map(([x,y])=>[(x+w[3])*s,(y+w[4])*s]),[A,B,C]=v,m=(p,q,k=.5)=>[mix(p[0],q[0],k),mix(p[1],q[1],k)],cen=[(A[0]+B[0]+C[0])/3,(A[1]+B[1]+C[1])/3];g.strokeStyle='#fff';g.lineWidth=a.g*2.4;g.beginPath();v.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.stroke();
   // 同じ長さの辺に、同じしるし
   const mark=(p,q)=>{const M=m(p,q,.4),d=Math.hypot(q[0]-p[0],q[1]-p[1]),n=[-(q[1]-p[1])/d*.025,(q[0]-p[0])/d*.025];g.strokeStyle='#ffd27a';g.lineWidth=a.g*2.4;g.beginPath();g.moveTo(M[0]-n[0],M[1]-n[1]);g.lineTo(M[0]+n[0],M[1]+n[1]);g.stroke()};mark(A,B);mark(A,C);if(p.c===p.L)mark(B,C);
   [[A,B,p.L],[A,C,p.L],[B,C,p.c]].forEach(([q,r,n],i)=>{const M=m(q,r,.58),o=Math.hypot(M[0]-cen[0],M[1]-cen[1])||1;label('e'+i,clamp(M[0]+(M[0]-cen[0])/o*.075,-a.w+.05,a.w-.05),clamp(M[1]+(M[1]-cen[1])/o*.075,-a.h+.05,a.h-.05),String(n),{size:1.05})});
   v.forEach((q,i)=>{const n=v[(i+1)%3],l=v[(i+2)%3],q1=Math.atan2(n[1]-q[1],n[0]-q[0]);let d=Math.atan2(l[1]-q[1],l[0]-q[0])-q1;d-=Math.round(d/TAU)*TAU;g.strokeStyle=i&&1?'#ffd27a':'rgba(255,255,255,.8)';if(p.c===p.L)g.strokeStyle='#ffd27a';g.lineWidth=a.g*2;g.beginPath();g.arc(...q,.075,q1,q1+d,d<0);g.stroke()})}
 }},
 learn:{
  about:'黄色い{印|しるし}がついた{辺|へん}は同じ長さ、黄色い角は同じ大きさです。',
  tex(p){return[{note:`3つの{辺|へん}の長さが ${p.L}、${p.L}、${p.c} の三角形`,tex:`\\text{${kind(p.L,p.c)}}`},{note:p.c===p.L?'3つの{辺|へん}がみんな同じ。3つの角もみんな同じ大きさ':'2つの{辺|へん}が同じ。2つの角も同じ大きさ'}]},
  table:p=>({head:['三角形','同じ長さの{辺|へん}','同じ大きさの角'],on:p.c===p.L?1:0,rows:[['{二等辺三角形|にとうへんさんかくけい}','2つ','2つ'],['正三角形','3つ','3つ']]}),
  ask:['「のこりのへん」を どの長さにすると、正三角形になりますか。','「のこりのへん」を長くすると、つけ根の角は どうかわりますか。','紙を2つにおって切り、{二等辺三角形|にとうへんさんかくけい}を作ってみましょう。なぜ2つの{辺|へん}が同じになるのでしょう。'],
  more:p=>[{note:'角の大きさを{分度器|ぶんどき}ではかると（4年生で学びます）',tex:`${num(deg(top(p.L,p.c)),0)}^\\circ,\\ ${num(deg(foot(p.L,p.c)),0)}^\\circ,\\ ${num(deg(foot(p.L,p.c)),0)}^\\circ${p.c===p.L?'':'\\ (\\text{およそ})'}`}]
 },
 check(){const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);let ok=true;for(let L=3;L<=10;L++)for(let c=1;c<=2*L-2;c++){const [A,B,C]=tri(L,c,.3);ok&&=Math.abs(d(A,B)-L)<1e-9&&Math.abs(d(A,C)-L)<1e-9&&Math.abs(d(B,C)-c)<1e-9}return[['3つの辺の長さが、表示どおり',ok],['3つの辺が同じなら、角も同じ',Math.abs(top(5,5)-foot(5,5))<1e-9]]}
}};
