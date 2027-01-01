// 固有ベクトルの風：平面のすべてのベクトル v を行列 A で動かし、v から Av へ糸を張る（または dx/dt=Ax の流れを描く）。向きの変わらない固有ベクトルの方向だけが、まっすぐな光の筋として残る
export default ({TAU,PI,clamp,num,paren,signed,css,blend,glow,smooth})=>{
 const mul=(A,x,y)=>[A[0]*x+A[1]*y,A[2]*x+A[3]*y];
 // 固有値と固有ベクトル（長さ1）。複素数の時は re・im を返す
 const eigen=([a,b,c,d])=>{const m=(a+d)/2,q=((a-d)/2)**2+b*c;if(q<-1e-9)return{real:false,re:m,im:Math.sqrt(-q),l:[],v:[]};const s=Math.sqrt(Math.max(q,0)),l=s<1e-5?[m]:[m+s,m-s],scalar=Math.abs(b)+Math.abs(c)<1e-9&&Math.abs(a-d)<1e-9;
  return{real:true,scalar,l,v:scalar?[]:l.map(k=>{let x=b,y=k-a;if(Math.hypot(x,y)<1e-6){x=k-d;y=c}if(Math.hypot(x,y)<1e-6){x=Math.abs(k-a)<Math.abs(k-d)?1:0;y=1-x}const z=Math.hypot(x,y);return[x/z,y/z]})}};
 // e^{tA}（2×2の閉じた式）
 const expm=([a,b,c,d],t)=>{const m=(a+d)/2,q=((a-d)/2)**2+b*c,s=Math.sqrt(Math.abs(q)),e=Math.exp(m*t),C=q>=0?Math.cosh(s*t):Math.cos(s*t),S=s<1e-6?t:(q>=0?Math.sinh(s*t):Math.sin(s*t))/s;return[e*(C+S*(a-m)),e*S*b,e*S*c,e*(C+S*(d-m))]};
 const mat=p=>[p.a,p.b,p.c,p.d],M=p=>`\\begin{pmatrix}${num(p.a)}&${num(p.b)}\\\\${num(p.c)}&${num(p.d)}\\end{pmatrix}`;
 const range=(k,ja,v)=>({k,ja,tex:k,min:-2,max:2,step:.05,v,main:true,nice:[-1.4,1.4]});
 return {
 hint:'2つの白い点をひっぱると、行列が変わります',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.7,still:5,
 params:[
  {k:'view',ja:'描き方',type:'pick',opts:[['thread','糸 $v\\to Av$'],['flow','流れ $\\dot x=Ax$']],v:'thread',main:true},
  range('a','1行1列',1.3),range('b','1行2列',.6),range('c','2行1列',.6),range('d','2行2列',-.5),
  {k:'n',ja:'糸の本数',min:30,max:240,step:2,v:150,main:true,nice:[90,200]},
  {k:'rings',ja:'輪の数',min:1,max:6,v:4,nice:[2,5],if:p=>p.view==='thread'},
  {k:'bend',ja:'糸のたわみ',min:-1,max:1,step:.05,v:.35,if:p=>p.view==='thread'},
  {k:'span',ja:'流す時間',min:.5,max:4,step:.1,v:2.2,nice:[1.4,3],if:p=>p.view==='flow'},
  {k:'axis',ja:'固有ベクトルの光',min:0,max:1,step:.05,v:.7},
  {k:'turn',ja:'ゆっくり回す',type:'toggle',v:true},
 ],
 presets:[
  {ja:'鞍点の風',p:{view:'flow',a:1,b:.4,c:.4,d:-1,n:170,span:2.4}},
  {ja:'回転しながら縮む',p:{view:'flow',a:-.25,b:-1.5,c:1.5,d:-.25,n:110,span:3.4},colors:['#0fd4ff','#2b7bff','#5b5bff','#b6f5ff','#2be0a8']},
  {ja:'ずらし（固有ベクトルが1本）',p:{view:'thread',a:1,b:1.5,c:0,d:1,n:180,rings:5,bend:0},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'鏡に映す',p:{view:'thread',a:.6,b:.8,c:.8,d:-.6,n:200,rings:4,bend:.6},colors:['#ffffff','#cfe4f2','#8fb7ff','#b48cff','#ff8fd8']},
  {ja:'九十度の花',p:{view:'thread',a:0,b:-1.2,c:1.2,d:0,n:160,rings:5,bend:.2},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']}],
 create(a){let spin=0,probe=[.55,.3],seen=0;const E=()=>[a.e.a,a.e.b,a.e.c,a.e.d],K=()=>Math.min(1,a.w/1.25,a.h/1)*.56; // K：数学の長さ1の、画面での長さ
  return {
  step(dt){if(a.p.turn)spin+=dt*.05;seen=Math.max(0,seen-dt*.12)},
  handles(){const k=K(),A=mat(a.p);return[{id:'e1',x:A[0]*k,y:-A[2]*k,move(x,y){a.set('a',x/k);a.set('c',-y/k)}},{id:'e2',x:A[1]*k,y:-A[3]*k,move(x,y){a.set('b',x/k);a.set('d',-y/k)}}]},
  down(x,y){probe=[x/K(),-y/K()];seen=1},move(x,y){probe=[x/K(),-y/K()];seen=1},
  draw(g,t){const k=K(),A=E(),ev=eigen(A),n=Math.round(a.e.n),far=Math.hypot(a.w,a.h)*1.05;g.globalCompositeOperation='lighter';
   if(a.p.view==='thread'){const R=Math.round(a.e.rings),D=Math.min(1,160/n);for(let j=R;j>=1;j--){const r=(.35+1.25*j/R);for(let i=0;i<n;i++){const q=i/n*TAU+spin*(j%2?1:-1),x=Math.cos(q)*r,y=Math.sin(q)*r,[X,Y]=mul(A,x,y),mx=(x+X)/2-(Y-y)*a.e.bend*.5,my=(y+Y)/2+(X-x)*a.e.bend*.5;
      // 色は「向きがどれだけ変わったか」。固有ベクトルに近いほど明るい
      const L=Math.hypot(X,Y)||1e-6,cr=Math.abs(x*Y-y*X)/(r*L),c=a.line(Math.asin(clamp(cr))/(PI/2)),w=.5+.5*Math.sin(t*1.1-j*1.1+q*2),al=(.1+.3*w+.5*Math.exp(-cr*14))*D;
      g.beginPath();g.moveTo(x*k,-y*k);g.quadraticCurveTo(mx*k,-my*k,X*k,-Y*k);g.strokeStyle=css(c,al);g.lineWidth=a.l*(.9+.8*Math.exp(-cr*14));g.stroke();glow(c)(g,X*k,-Y*k,.016+.014*w,.75*D)}}}
   else{const T=a.e.span,N=46;for(let i=0;i<n;i++){const q=(i+.5)/n*TAU+spin*.6,r0=.25+.95*((i*.618)%1),x0=Math.cos(q)*r0,y0=Math.sin(q)*r0,c=a.c(q/TAU+.05*Math.sin(t*.1)),ph=(i*.618)%1;let prev=null;for(let s=0;s<=N;s++){const u=(s/N*2-1)*T,Q=expm(A,u),[X,Y]=mul(Q,x0,y0),P=[X*k,-Y*k];if(prev&&Math.hypot(...prev)<far&&Math.hypot(...P)<far*2.5){const z=(s/N-t*.16-ph)%1,f=Math.pow(1-((z%1)+1)%1,5);g.beginPath();g.moveTo(...prev);g.lineTo(...P);g.strokeStyle=css(blend(c,[255,255,255],f*.45),(.13+.8*f)*clamp(.15+Math.hypot(...P)*1.6));g.lineWidth=a.l*(.7+1.8*f);g.stroke()}prev=P}}}
   if(ev.real&&a.e.axis>.01)ev.v.forEach(([x,y],i)=>{const G=g.createLinearGradient(-x*far,y*far,x*far,-y*far),c=blend(a.k(i?0:4),[255,255,255],.6),p=.75+.25*Math.sin(t*1.3+i*2);G.addColorStop(0,css(c,0));G.addColorStop(.5,css(c,a.e.axis*p));G.addColorStop(1,css(c,0));g.strokeStyle=G;g.lineWidth=a.l*2.2;g.beginPath();g.moveTo(-x*far,y*far);g.lineTo(x*far,-y*far);g.stroke()});
   // 触れたベクトルを何度も A で動かした道
   if(seen>.01){let [x,y]=probe;const c=[255,255,255];for(let i=0;i<14;i++){glow(a.line(i/13))(g,x*k,-y*k,.09-.003*i,seen);const [X,Y]=mul(A,x,y);if(Math.hypot(X,Y)*k>far*2)break;g.strokeStyle=css(c,seen*.8*(1-i/16));g.lineWidth=a.l*1.4;g.beginPath();g.moveTo(x*k,-y*k);g.lineTo(X*k,-Y*k);g.stroke();x=X;y=Y}}
  },
  guide(g,label){const k=K(),A=mat(a.p),ev=eigen(A),arrow=(x,y,c)=>{g.strokeStyle=g.fillStyle=c;g.lineWidth=2.4*a.g;g.beginPath();g.moveTo(0,0);g.lineTo(x,y);g.stroke();const q=Math.atan2(y,x),z=10*a.g;g.beginPath();g.moveTo(x,y);g.lineTo(x-z*Math.cos(q-.4),y-z*Math.sin(q-.4));g.lineTo(x-z*Math.cos(q+.4),y-z*Math.sin(q+.4));g.fill()};
   g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.moveTo(0,0);g.lineTo(A[0]*k,-A[2]*k);g.lineTo((A[0]+A[1])*k,-(A[2]+A[3])*k);g.lineTo(A[1]*k,-A[3]*k);g.fill();arrow(A[0]*k,-A[2]*k,'#fff');arrow(A[1]*k,-A[3]*k,'#fff');label('e1',A[0]*k+.1,-A[2]*k-.07,'A\\boldsymbol e_1');label('e2',A[1]*k+.1,-A[3]*k-.07,'A\\boldsymbol e_2');label('det',(A[0]+A[1])*k/2,-(A[2]+A[3])*k/2,'|\\det A|',{size:.85});
   ev.v.forEach(([x,y],i)=>{const s=y<0?-1:1;label('v'+i,x*s*.86,-y*s*.86,`\\lambda_${i+1}=${num(ev.l[i])}`,{color:'#ffd27a'})})}
 }},
 learn:{
  about:'平面のベクトル $v$ から、行列をかけた $Av$ へ糸を張っています。色は「向きがどれだけ変わったか」です。向きが変わらない方向が固有ベクトルで、白い光の筋になります。',
  tex(p){const A=mat(p),e=eigen(A),tr=p.a+p.d,det=p.a*p.d-p.b*p.c,o=[{note:'行列',tex:`A=${M(p)}`},{note:'固有多項式（ハミルトン・ケーリーの定理より $A$ 自身も根になる）',tex:`\\det(\\lambda I-A)=\\lambda^2${signed(-tr)}\\lambda${signed(det,3)}`},{note:'跡と行列式（固有値の和と積）',tex:`\\operatorname{tr}A=${num(tr)},\\quad\\det A=${num(det,3)}`}];
   if(!e.real)o.push({note:'固有値（虚数。平面の中に向きの変わらない方向がない）',tex:`\\lambda=${num(e.re,3)}\\pm ${num(e.im,3)}\\,i`});else if(e.scalar)o.push({note:'スカラー行列（すべての方向が固有ベクトル）',tex:`A=${num(p.a)}\\,I`});
   else{e.l.forEach((l,i)=>o.push({note:e.l.length===1?'重解。固有ベクトルの方向が1つだけで、対角化できない':`固有値と固有ベクトル ${i+1}`,tex:`\\lambda${e.l.length>1?'_'+(i+1):''}\\fallingdotseq ${num(l,3)},\\quad v\\fallingdotseq\\begin{pmatrix}${num(e.v[i][0],3)}\\\\${num(e.v[i][1],3)}\\end{pmatrix}`}));if(e.l.length===2)o.push({note:'対角化',tex:`P^{-1}AP=\\begin{pmatrix}${num(e.l[0],3)}&0\\\\0&${num(e.l[1],3)}\\end{pmatrix},\\quad A^n=P\\begin{pmatrix}\\lambda_1^n&0\\\\0&\\lambda_2^n\\end{pmatrix}P^{-1}`})}
   if(p.view==='flow')o.push({note:'流れの式の解',tex:`\\dot x=Ax\\ \\Rightarrow\\ x(t)=e^{tA}x(0),\\quad e^{tA}=\\sum_{n=0}^{\\infty}\\frac{(tA)^n}{n!}`});return o},
  ask:['$b=c$（対称行列）にすると、2本の光の筋はいつも直交します。$\\langle Av,w\\rangle=\\langle v,Aw\\rangle$ を使って示せますか。','光の筋が消えるのは、跡と行列式がどんな関係になった時ですか。','画面を1回おして、$v,Av,A^2v,\\dots$ の道を見てください。多くの道が同じ筋に近づくのはなぜですか。'],
 },
 check(){const A=[1.3,.6,.6,-.5],e=eigen(A),B=[.3,-1.2,.9,.4],f=eigen([1,1.5,0,1]),Q=expm(B,.7);let S=[1,0,0,1],T=[1,0,0,1];for(let n=1;n<30;n++){T=[T[0]*B[0]+T[1]*B[2],T[0]*B[1]+T[1]*B[3],T[2]*B[0]+T[3]*B[2],T[2]*B[1]+T[3]*B[3]].map(x=>x*.7/n);S=S.map((x,i)=>x+T[i])}
  return[['Av=λv',e.v.every((v,i)=>{const w=mul(A,...v);return Math.hypot(w[0]-e.l[i]*v[0],w[1]-e.l[i]*v[1])<1e-9})],['対称なら直交',Math.abs(e.v[0][0]*e.v[1][0]+e.v[0][1]*e.v[1][1])<1e-9],['ずらしの固有ベクトルは1本',f.v.length===1&&Math.abs(f.v[0][1])<1e-9],['複素数の固有値',!eigen([0,-1,1,0]).real],['e^{tA} は級数と同じ',S.every((x,i)=>Math.abs(x-Q[i])<1e-9)]]}
}};
