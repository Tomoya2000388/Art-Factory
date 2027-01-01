// εの光輪：複素数の数列が極限へ近づくようすと、ε の輪、そして N を描く
export default ({TAU,PI,clamp,num,css,blend,glow,mod})=>{
 const LIM=40000;
 // 各数列について「a_n − α」を返す関数を作る（α は極限）。発散する数列は α を 0 とする
 const SEQ={
  spiral:p=>n=>{const r=p.r**n,q=n*p.th;return[r*Math.cos(q),r*Math.sin(q)]},
  power:p=>n=>{const r=n**-p.s,q=n*p.th;return[r*Math.cos(q),r*Math.sin(q)]},
  euler:p=>n=>{const t=p.th,m=Math.pow(1+t*t/(n*n),n/2),q=n*Math.atan(t/n);return[m*Math.cos(q)-Math.cos(t),m*Math.sin(q)-Math.sin(t)]},
  none:p=>n=>[Math.cos(n*p.th),Math.sin(n*p.th)]};
 const memo=new Map;
 // 先頭から M 項までの a_n−α と、その大きさ
 const list=(p,M)=>{const k=[p.seq,p.th.toFixed(4),p.r.toFixed(4),p.s.toFixed(3),M].join();if(memo.has(k))return memo.get(k);if(memo.size>30)memo.clear();let o;if(p.seq==='series'){const z=[1-Math.cos(p.th),-Math.sin(p.th)],L=[-Math.log(Math.hypot(...z)),-Math.atan2(z[1],z[0])];let x=-L[0],y=-L[1];o=[];for(let n=1;n<=M;n++){x+=Math.cos(n*p.th)/n;y+=Math.sin(n*p.th)/n;o.push([x,y])}}else{const f=SEQ[p.seq](p);o=Array.from({length:M},(_,i)=>f(i+1))}memo.set(k,o);return o};
 const par=p=>({seq:p.seq,th:p.deg*PI/180,r:p.r,s:p.s});
 // n≧N なら必ず |a_n−α|<ε となる、いちばん小さい N。見つからなければ null
 const needN=(p,e)=>{if(p.seq==='none')return null;if(p.seq==='spiral'){const n=Math.floor(Math.log(e)/Math.log(p.r)+1e-9)+1;return Math.max(1,n)}if(p.seq==='power'){const v=Math.pow(e,-1/p.s);return v>1e9?null:Math.max(1,Math.floor(v+1e-9)+1)}const A=list(p,LIM);let N=0;for(let i=LIM-1;i>=0;i--)if(Math.hypot(...A[i])>=e){N=i+1;break}return N>=LIM*.5?null:N+1};
 const tex={spiral:p=>`a_n=${num(p.r,3)}^{\\,n}\\,e^{i n\\theta}`,power:p=>`a_n=\\dfrac{e^{i n\\theta}}{n^{${num(p.s)}}}`,euler:()=>'a_n=\\left(1+\\dfrac{i\\theta}{n}\\right)^{\\!n}',series:()=>'a_n=\\sum_{k=1}^{n}\\dfrac{e^{ik\\theta}}{k}',none:()=>'a_n=e^{in\\theta}'},lim={spiral:'0',power:'0',euler:'e^{i\\theta}',series:'-\\log(1-e^{i\\theta})'};
 return {
 hint:'光の輪をひっぱると、ε が変わります',colors:['#ff6fb5','#8a6bff','#3aa0ff','#2de2c5','#ffd28a'],glow:.75,still:5,
 params:[
  {k:'seq',ja:'数列',type:'pick',opts:[['spiral','$r^ne^{in\\theta}$'],['power','$n^{-s}e^{in\\theta}$'],['euler','$(1+\\frac{i\\theta}{n})^n$'],['series','$\\sum\\frac{e^{ik\\theta}}{k}$'],['none','$e^{in\\theta}$（発散）']],v:'spiral',main:true},
  {k:'eps',ja:'輪の半径',tex:'\\varepsilon',min:.01,max:1,step:.005,v:.35,main:true,nice:[.15,.6]},
  {k:'deg',ja:'1つごとの回転',tex:'\\theta',unit:'°',min:2,max:180,step:.5,v:47,main:true,nice:[12,150]},
  {k:'r',ja:'公比の大きさ',tex:'r',min:.8,max:.998,step:.001,v:.975,main:true,nice:[.95,.99],if:p=>p.seq==='spiral'},
  {k:'s',ja:'べきの強さ',tex:'s',min:.2,max:2,step:.05,v:.5,main:true,nice:[.3,.9],if:p=>p.seq==='power'},
  {k:'n',ja:'見せる項の数',min:20,max:900,step:10,v:320,main:true,nice:[160,600]},
  {k:'sym',ja:'回転コピー',min:1,max:12,v:5,main:true,nice:[3,9]},
  {k:'halo',ja:'小さくしていく輪の数',min:1,max:7,v:4,nice:[2,6]},
  {k:'thread',ja:'となりの項を結ぶ糸',min:0,max:1,step:.05,v:.5},
  {k:'web',ja:'同じ番号の項を結ぶ輪',min:0,max:1,step:.05,v:.6,main:true,nice:[.3,.9],if:p=>p.sym>2},
  {k:'size',ja:'点の大きさ',min:.4,max:2.5,step:.05,v:1,nice:[.7,1.6]},
 ],
 presets:[
  {ja:'ゆっくり収束',p:{seq:'power',s:.35,deg:137.5,n:420,sym:7,eps:.3,thread:0,size:1.3,web:.5},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'e の道すじ',p:{seq:'euler',deg:150,n:200,sym:8,eps:.2,thread:1,web:1},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'巻きながら止まる級数',p:{seq:'series',deg:20,n:400,sym:9,eps:.25,thread:1,size:.8,web:.7},colors:['#2b7bff','#0fd4ff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'どこにも止まらない',p:{seq:'none',deg:77,n:300,sym:1,eps:.5,thread:.7,halo:2},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'星の井戸',p:{seq:'spiral',deg:72.5,r:.988,n:500,sym:1,eps:.45,thread:.8}}],
 create(a){let t0=0;const P=()=>({seq:a.p.seq,th:a.e.deg*PI/180,r:a.e.r,s:a.e.s}),scale=A=>Math.min(1,a.w,a.h)*.9/Math.max(1,...A.slice(0,60).map(q=>Math.hypot(...q)));let K=1;
  return{
  replay(){t0=0},step(dt){t0+=dt},
  handles(){const q=-PI/4;return[{id:'e',x:Math.cos(q)*a.p.eps*K,y:Math.sin(q)*a.p.eps*K,move(x,y){a.set('eps',clamp(Math.hypot(x,y)/K,.01,1))}}]},
  down(x,y){a.set('eps',clamp(Math.hypot(x,y)/K,.01,1))},move(x,y){a.set('eps',clamp(Math.hypot(x,y)/K,.01,1))},
  draw(g,t){const p=P(),n=Math.round(a.e.n),A=list(p,n),e=a.e.eps,m=a.p.sym,show=Math.min(n,t0*n/3.5+4);K=scale(A);g.globalCompositeOperation='lighter';
   // ε, ε/2, ε/4, … の輪
   const H=Math.round(a.e.halo);for(let h=H-1;h>=0;h--){const r=e*K/2**h,c=a.line(1-h/Math.max(1,H)*.6),w=.7+.3*Math.sin(t*1.4-h);const G=g.createRadialGradient(0,0,r*.55,0,0,r);G.addColorStop(0,css(c,0));G.addColorStop(1,css(c,(h?.1:.2)*w));g.fillStyle=G;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.strokeStyle=css(blend(c,[255,255,255],h?.2:.5),(h?.35:.95)*w);g.lineWidth=a.l*(h?1:2.2);g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()}
   const dim=clamp(1.25-m*.05,.55,1),head=mod(t*26,n*1.3);
   if(m>2&&a.e.web>.01)for(let i=0;i<show;i++){const d=Math.hypot(...A[i]),f=Math.exp(-Math.abs(head-i)*.12),q0=Math.atan2(A[i][1],A[i][0]),R=d*K,inn=d<e,col=inn?a.line(.75+.25*(1-d/e)):a.line(.6*clamp(1-(d-e)/Math.max(.05,1-e)));if(R<.01)break;g.beginPath();for(let c=0;c<m;c++){const q=q0-c/m*TAU-t*.02;c?g.lineTo(Math.cos(q)*R,-Math.sin(q)*R):g.moveTo(Math.cos(q)*R,-Math.sin(q)*R)}g.closePath();g.strokeStyle=css(col,a.e.web*(.05+.42*Math.min(1,d*1.6)+.5*f));g.lineWidth=a.l;g.stroke()}
   for(let c=0;c<m;c++){const q=c/m*TAU+t*.02,C=Math.cos(q),S=Math.sin(q);let o=null;for(let i=0;i<show;i++){const d=Math.hypot(...A[i]),x=(A[i][0]*C+A[i][1]*S)*K,y=-(A[i][1]*C-A[i][0]*S)*K,inn=d<e,f=Math.exp(-Math.abs(head-i)*.12),col=inn?a.line(.75+.25*(1-d/e)):a.line(.6*clamp(1-(d-e)/Math.max(.05,1-e)));
     if(o&&a.e.thread>.01){g.strokeStyle=css(col,a.e.thread*(.22+.5*f)*dim);g.lineWidth=a.l*.9;g.beginPath();g.moveTo(o[0],o[1]);g.lineTo(x,y);g.stroke()}
     glow(col)(g,x,y,(.016+.03*Math.sqrt(Math.min(1,d)))*a.e.size*(1+f*.9),(inn?.75:.9)*dim*clamp(.06+d*1.7)+f*.6);o=[x,y]}}},
  guide(g,label){const p=par(a.p),A=list(p,a.p.n),N=needN(p,a.p.eps);label('a',0,.06,p.seq==='none'?'0':'\\alpha',{color:'#ffd27a',size:1.1});const e=a.p.eps*K;g.strokeStyle='#ffd27a';g.lineWidth=1.6*a.g;g.beginPath();g.moveTo(0,0);g.lineTo(e*.5,e*.866);g.stroke();label('e',e*.25+.05,e*.44,'\\varepsilon',{color:'#ffd27a'});[1,2,3].forEach(i=>label('n'+i,A[i-1][0]*K,-A[i-1][1]*K-.06,`a_${i}`,{size:.85}));if(N&&N<=A.length)label('N',A[N-1][0]*K,-A[N-1][1]*K-.06,`a_{${N}}`,{color:'#9dffcf'})}
 }},
 learn:{
  about:'まん中が極限 $\\alpha$ です。点は数列の項（見やすいように、回転した写しを重ねています。「回転コピー」を1にすると、もとの数列だけになります）。輪の外にある項が有限個しかなければ、ある番号 $N$ から先は全部が輪の中です。',
  tex(q){const p=par(q),N=needN(p,q.eps),none=p.seq==='none',o=[{note:`数列（$\\theta=${num(q.deg)}^\\circ$）`,tex:tex[p.seq](p)},{note:'収束の定義',tex:'\\forall\\varepsilon>0,\\ \\exists N\\in\\mathbb N,\\ \\forall n\\ge N:\\ |a_n-\\alpha|<\\varepsilon'}];
   if(none)o.push({note:'どんな点を α にえらんでも、小さい ε の輪の外に無限個の項が残る',tex:'|a_{n+1}-a_n|=|e^{i\\theta}-1|=2\\sin\\tfrac{\\theta}{2}\\ne0'});else o.push({note:'極限',tex:`\\alpha=${lim[p.seq]}`},{note:'今の輪に必要な N（いちばん小さいもの）',tex:N?`\\varepsilon=${num(q.eps,3)}\\ \\Rightarrow\\ N=${N}`:`\\varepsilon=${num(q.eps,3)}\\ \\Rightarrow\\ N\\ \\text{は非常に大きい}`});
   if(p.seq==='spiral')o.push({note:'N の作り方',tex:`|a_n|=r^n<\\varepsilon\\iff n>\\dfrac{\\log\\varepsilon}{\\log r}\\fallingdotseq ${num(Math.max(0,Math.log(q.eps)/Math.log(p.r)),2)}`});if(p.seq==='power')o.push({note:'N の作り方（アルキメデスの原理）',tex:`n^{-s}<\\varepsilon\\iff n>\\varepsilon^{-1/s}`});if(p.seq==='series')o.push({note:'絶対収束しないが、ディリクレの判定法で収束する',tex:'\\sum\\tfrac1k=\\infty,\\quad\\Bigl|\\sum_{k=1}^{n}e^{ik\\theta}\\Bigr|\\le\\frac{1}{\\sin(\\theta/2)}'});return o},
  table(q){const p=par(q);return{head:['$\\varepsilon$','$N$'],rows:[.5,.2,.1,.05,.02,.01].map(e=>{const N=needN(p,e);return[e,p.seq==='none'?'ない':N||'20000より大きい']})}},
  ask:['ε を半分にすると、N はどう変わりますか。$r^ne^{in\\theta}$ と $n^{-s}e^{in\\theta}$ で、増え方を比べてください。','$e^{in\\theta}$ の数列から、収束する部分列を取り出せますか（ボルツァーノ・ワイエルシュトラスの定理）。','「ある N から先の全部」を「無限個の項」に置きかえると、どの数列まで収束することになってしまいますか。'],
 },
 check(){const S=[{seq:'spiral',th:.8,r:.97,s:1},{seq:'power',th:2,r:.9,s:.5},{seq:'euler',th:2.4,r:.9,s:1},{seq:'series',th:1.1,r:.9,s:1}];return[...S.map(p=>[p.seq+'：N から先は輪の中、N−1 は外',[.3,.1,.03].every(e=>{const N=needN(p,e);if(!N)return false;const A=list(p,Math.max(N+2000,LIM));return A.slice(N-1,N+2000).every(q=>Math.hypot(...q)<e)&&(N===1||Math.hypot(...A[N-2])>=e-1e-12)})]),['発散する数列に N はない',needN({seq:'none',th:1,r:.9,s:1},.1)===null]]}
}};
