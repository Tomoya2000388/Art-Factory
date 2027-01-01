// 有限体の薔薇：有限体の0でない元を、原始元 g の累乗の順に円周へ並べ、写像 x→f(x) で結ぶ
export default ({TAU,PI,clamp,num,css,blend,glow,mod,gcd,ease})=>{
 // 元は p 進法の数（多項式の係数）として 0〜q-1 の番号で表す
 const digits=(x,p,n)=>Array.from({length:n},()=>{const d=x%p;x=(x-d)/p;return d}),undig=(d,p)=>d.reduceRight((s,x)=>s*p+x,0);
 const memo=new Map,field=q=>{if(memo.has(q))return memo.get(q);let p=2;while(q%p)p++;let n=0;for(let x=q;x>1;x/=p)n++;
  const add=(x,y)=>{const a=digits(x,p,n),b=digits(y,p,n);return undig(a.map((v,i)=>(v+b[i])%p),p)};
  // g をかけた時に全部の元をまわる規則（原始多項式）を探す
  for(let c=1;c<q;c++){const P=digits(c,p,n);/* g^n = Σ P_i g^i */if(n===1){let x=1,k=0;do{x=x*c%p;k++}while(x!==1);if(k<p-1||(p>2&&c===1))continue;const exp=[1];for(let i=1;i<q-1;i++)exp.push(exp[i-1]*c%p);return done(exp,c)}
   let d=[1,...Array(n-1).fill(0)],exp=[];do{exp.push(undig(d,p));const t=d[n-1];d=d.map((_,i)=>((i?d[i-1]:0)+t*P[i])%p)}while(exp.length<q&&undig(d,p)!==1&&undig(d,p)!==0);if(exp.length===q-1&&undig(d,p)===1)return done(exp,P)}
  function done(exp,g){const log=Array(q).fill(-1);exp.forEach((x,i)=>log[x]=i);const mul=(x,y)=>x&&y?exp[(log[x]+log[y])%(q-1)]:0,pow=(x,k)=>x?exp[log[x]*k%(q-1)]:k?0:1;const o={p,n,q,exp,log,add,mul,pow,g};memo.set(q,o);return o}};
 const Q=[7,8,9,11,13,16,25,27,31,32,49,64,81,101,121,125,128,169,211,243,256];
 const f=(F,p,x,c)=>{switch(p.map){case'add':return F.add(x,F.exp[c%(F.q-1)]);case'pow':return F.pow(x,p.k);case'frob':return F.pow(x,F.p);case'quad':return F.add(F.mul(x,x),F.exp[c%(F.q-1)]);default:return F.add(F.mul(x,F.exp[p.k%(F.q-1)]),F.exp[c%(F.q-1)])}};
 const gpoly=F=>{if(F.n===1)return`g=${F.g}`;const t=F.g.map((c,i)=>c?`${c===1&&i?'':c}${i?i===1?'g':`g^{${i}}`:''}`:'').filter(Boolean).reverse().join('+');return`g^{${F.n}}=${t}`};
 return {
 hint:'横になぞると、結び方が変わります',colors:['#ff2f6e','#ff7a3c','#ffc24a','#9a5cff','#2f9bff'],glow:.6,still:6,
 params:[
  {k:'qi',ja:'体の大きさ（何番目か）',min:0,max:Q.length-1,v:17,main:true,nice:[6,18]},
  {k:'map',ja:'結び方',type:'pick',opts:[['add','$x+c$'],['pow','$x^k$'],['frob','$x^p$'],['quad','$x^2+c$'],['aff','$g^kx+c$']],v:'pow',main:true},
  {k:'c',ja:'足す数 c（原始元の何乗か）',min:0,max:60,v:0,main:true,nice:[0,30],if:p=>p.map!=='pow'&&p.map!=='frob'},
  {k:'k',ja:'何乗するか',tex:'k',min:2,max:40,v:7,main:true,nice:[2,16],if:p=>p.map==='pow'||p.map==='aff'},
  {k:'m',ja:'重ねる枚数',min:1,max:12,v:4,main:true,nice:[2,8],if:p=>p.map!=='pow'&&p.map!=='frob'},
  {k:'bend',ja:'糸のたわみ',min:-.5,max:1.5,step:.05,v:.6,main:true,nice:[.2,1.2]},
  {k:'spin',ja:'g をかけて回す速さ',min:-2,max:2,step:.1,v:.5,nice:[-1,1]},
  {k:'dots',ja:'元の光',min:0,max:1.5,step:.05,v:.8},
  {k:'thick',ja:'糸の太さ',min:.4,max:3,step:.1,v:1},
 ],
 presets:[
  {ja:'3乗の花 F₁₆₉',p:{qi:17,map:'pow',k:3,bend:.9},colors:['#00d9b0','#2a86ff','#7a4cff','#ff4fa0','#ffb84a']},
  {ja:'フロベニウス F₂₅₆',p:{qi:20,map:'frob',bend:.8},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#ff5d8f']},
  {ja:'二次の織り F₂₁₁',p:{qi:18,map:'quad',m:3,bend:1,thick:.8},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'小さな体 F₁₆',p:{qi:5,map:'add',m:8,bend:.5,thick:1.8},glow:.4,colors:['#5b8cff','#8a5cff','#cfe4f2','#ff6fc8','#4fd8ff']},
  {ja:'素体のレース F₁₀₁',p:{qi:13,map:'aff',k:5,m:6,bend:1.2}}],
 create(a){let ph=0,mix_=1,old=null,cur='',from=null,pulse=0;
  const target=(F,p)=>{const o=[],M=p.map==='pow'||p.map==='frob'?1:p.m;for(let j=0;j<M;j++)for(let i=0;i<F.q-1;i++)o.push(f(F,p,F.exp[i],p.c+j));return o};let T=[];
  const refresh=()=>{const p=a.p,k=[p.qi,p.map,p.c,p.k,p.m].join();if(k===cur)return;const F=field(Q[p.qi]),n=target(F,p);old=T.length===n.length&&+cur.split(',')[0]===p.qi?T:null;T=n;cur=k;mix_=old?0:1};
  const XY=(F,x,R)=>{if(!x)return[0,0];const q=F.log[x]/(F.q-1)*TAU-PI/2+ph;return[Math.cos(q)*R,Math.sin(q)*R]};
  return{
  step(dt){ph+=dt*a.p.spin*.12;mix_=Math.min(1,mix_+dt*1.6);pulse+=dt},
  down(x,y,id){from??={id,x,acc:0}},move(x,y,id){if(from?.id!==id)return;from.acc+=(x-from.x)*16;from.x=x;const s=Math.trunc(from.acc);if(s){from.acc-=s;const k=a.p.map==='pow'||a.p.map==='frob'?'k':'c';if(a.p.map==='frob')a.set('map','pow');const r=k==='k'?[2,40]:[0,60];a.set(k,r[0]+mod(a.p[k]+s-r[0],r[1]-r[0]+1))}},up(){from=null},
  draw(g,t){refresh();const F=field(Q[a.p.qi]),n=F.q-1,R=Math.min(a.w,a.h,1)*.92,e=ease(mix_),dim=clamp(Math.sqrt(260/T.length),.28,1),b=a.e.bend;g.globalCompositeOperation='lighter';g.lineCap='butt';
   T.forEach((y,i)=>{const x=F.exp[i%n],j=Math.floor(i/n),A=XY(F,x,R);let B=XY(F,y,R);if(old&&e<1){const C=XY(F,old[i],R);B=[C[0]+(B[0]-C[0])*e,C[1]+(B[1]-C[1])*e]}
    const c=a.c(F.log[x]/n+j*.13),w=.5+.5*Math.sin(t*1.2-F.log[x]/n*TAU*2+j*.9),q=1-b*.5;const d=Math.hypot(A[0]-B[0],A[1]-B[1]);
    if(d<1e-4){g.strokeStyle=css(c,.6*dim);g.lineWidth=a.l*a.e.thick;g.beginPath();g.arc(A[0]*1.03,A[1]*1.03,.03*R,0,TAU);g.stroke();return}
    g.beginPath();g.moveTo(A[0],A[1]);g.bezierCurveTo(A[0]*(1-b*.6),A[1]*(1-b*.6),B[0]*(1-b*.6),B[1]*(1-b*.6),B[0],B[1]);g.strokeStyle=css(blend(c,[255,255,255],w*.12),(.14+.5*w)*dim);g.lineWidth=a.l*a.e.thick*(.8+.5*w);g.stroke()});
   if(a.e.dots>.01){const r=clamp(2.2/n,.01,.07)*R*1.6;for(let i=0;i<n;i++){const [x,y]=XY(F,F.exp[i],R);glow(a.c(i/n))(g,x,y,r*1.6,a.e.dots*(.6+.4*Math.sin(t*1.5-i/n*TAU*3)))}glow([255,255,255])(g,0,0,.07*R,a.e.dots*.8);
    // 部分体の元を白く光らせる
    for(let d=1;d<F.n;d++)if(F.n%d===0){const s=n/(F.p**d-1);for(let i=0;i<n;i+=s){const [x,y]=XY(F,F.exp[i],R);glow([255,255,255])(g,x,y,r*2.1,a.e.dots*.8)}}}},
  guide(g,label){const F=field(Q[a.p.qi]),R=Math.min(a.w,a.h,1)*.92,n=F.q-1;g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=a.g;g.beginPath();g.arc(0,0,R,0,TAU);g.stroke();const s=Math.max(1,Math.round(n/12));for(let i=0;i<n;i+=s){if(n-i<s*.7&&i)break;const [x,y]=XY(F,F.exp[i],R*.9);label('g'+i/s,x,y,i===0?'1':i===1?'g':`g^{${i}}`,{size:.8})}label('o',0,.07,'0')}
 }},
 learn:{
  about:'足し算・引き算・かけ算・割り算が自由にできる、有限個の数の世界（有限体）です。0は中心に、0でない元は $1,g,g^2,\\dots$ の順に円周へ並びます。かけ算は「回転」に見え、足し算はこの並びでは複雑な糸模様になります。',
  tex(p){const F=field(Q[p.qi]),q=F.q,n=q-1,C=`g^{${p.c%n}}`,o=[{note:'えらんだ体',tex:F.n===1?`\\mathbb F_{${q}}=\\mathbb Z/${q}\\mathbb Z`:`\\mathbb F_{${q}}=\\mathbb F_{${F.p}^{${F.n}}}\\cong\\mathbb F_{${F.p}}[X]/(\\text{${F.n}次の既約多項式})`},{note:'原始元 $g$ がみたす式',tex:gpoly(F)},{note:'0でない元の群は巡回群',tex:`\\mathbb F_{${q}}^{\\times}=\\langle g\\rangle\\cong\\mathbb Z/${n}\\mathbb Z`}];
   if(p.map==='add'||p.map==='aff'||p.map==='quad')o.push({note:'描いている写像',tex:p.map==='add'?`x\\mapsto x+${C}\\quad(\\text{${F.p}回で元に戻る})`:p.map==='quad'?`x\\mapsto x^2+${C}`:`x\\mapsto g^{${p.k%n}}x+${C}`});
   else if(p.map==='pow'){const d=gcd(p.k,n);o.push({note:'描いている写像',tex:`x\\mapsto x^{${p.k}}`},{note:d===1?'最大公約数が1なので、全単射（並べかえ）になる':`${d}本の糸が1点に集まる`,tex:`\\gcd(${p.k},${n})=${d}`})}else o.push({note:'フロベニウス写像（体の自己同型。ガロア群を生成する）',tex:`\\sigma(x)=x^{${F.p}},\\quad\\operatorname{Gal}(\\mathbb F_{${q}}/\\mathbb F_{${F.p}})=\\langle\\sigma\\rangle\\cong\\mathbb Z/${F.n}\\mathbb Z`});return o},
  table(p){const F=field(Q[p.qi]),n=F.q-1;return{head:['$x$','$x+1$'],rows:Array.from({length:Math.min(8,n)},(_,i)=>{const y=F.add(F.exp[i],1);return[i?i===1?'$g$':`$g^{${i}}$`:'$1$',y?F.log[y]===0?'$1$':`$g^{${F.log[y]}}$`:'$0$']})}},
  ask:['6個の元からなる体はありません。この作品で選べる大きさに共通するきまりは何ですか。','$x^k$ で、どの点にも糸がちょうど1本ずつ着くのは、$k$ がどんな時ですか。','白く光る点は、中に入っている小さな体（部分体）です。$\\mathbb F_{64}$ の中にはどんな大きさの体がありますか。'],
 },
 check(){let ok=true,d=true,fr=true;for(const q of Q){const F=field(q);if(!F||new Set(F.exp).size!==q-1){ok=false;continue}for(let i=0;i<60;i++){const x=(i*7+3)%q,y=(i*13+5)%q,z=(i*29+1)%q;if(F.mul(x,F.add(y,z))!==F.add(F.mul(x,y),F.mul(x,z)))d=false;if(F.pow(F.add(x,y),F.p)!==F.add(F.pow(x,F.p),F.pow(y,F.p)))fr=false}}return[['原始元の累乗が全部の元をまわる',ok],['分配法則',d],['(x+y)^p=x^p+y^p',fr]]}
}};
