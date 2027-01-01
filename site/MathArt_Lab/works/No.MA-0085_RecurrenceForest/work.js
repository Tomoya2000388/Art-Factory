// 漸化式の森：1つの世代から次の世代へ、枝が決まった規則で増える。第n世代の枝の本数が、ちょうど数列の第n項になる
export default ({clamp,rad,num,frac,glow,css,noise,mix})=>{
 // 第 g 世代の種類 type の枝1本から出る、次の世代の枝（種類の並び）。フィボナッチだけ「若い枝 0」と「育った枝 1」がある
 const kids=(p,g,type)=>p.rule==='fib'?(type?[1,0]:[1]):Array(p.rule==='fact'?g+1:p.p).fill(0);
 const term=(p,n)=>{let a=p.a,b=p.a;for(let i=1;i<n;i++){if(p.rule==='fib'){[a,b]=[b,a+b]}else a=p.rule==='fact'?a*(i+1):a*p.p+p.q}return a};
 const total=p=>{let s=0;for(let i=1;i<=p.n;i++)s+=term(p,i);return s};
 // 予想した一般項（漸化式を使わずに求める）
 const general=(p,n)=>p.rule==='fact'?p.a*Array.from({length:n},(_,i)=>i+1).reduce((x,y)=>x*y,1):p.p===1?p.a+(n-1)*p.q:(p.a+p.q/(p.p-1))*Math.pow(p.p,n-1)-p.q/(p.p-1);
 // 木の一覧。b は芽を出した世代。q は、毎世代あらたに地面から出る芽の数
 const roots=p=>{const o=Array.from({length:p.a},()=>({b:1}));if(p.rule==='lin')for(let b=2;b<=p.n;b++)for(let i=0;i<p.q;i++)o.push({b});return o};
 const count=(p,n)=>{const walk=(g,type)=>g===n?1:kids(p,g,type).reduce((s,k)=>s+walk(g+1,k),0);return roots(p).filter(r=>r.b<=n).reduce((s,r)=>s+walk(r.b,0),0)};
 return {
 hint:'なぞると、枝の開き方と長さが変わります',colors:['#6a5cff','#3aa0ff','#2de2c5','#ffd28a','#ff6fb5'],glow:.7,still:9,
 params:[
  {k:'rule',ja:'ふえ方の規則',type:'pick',opts:[['lin','p倍して q を足す'],['fib','前の2つを足す'],['fact','n+1 倍する']],v:'lin',main:true},
  {k:'a',ja:'初項（はじめの芽）',tex:'a_1',min:1,max:8,v:2,main:true,nice:[1,4]},
  {k:'p',ja:'1本から出る枝の数',tex:'p',min:1,max:4,v:2,main:true,if:p=>p.rule==='lin',nice:[2,3]},
  {k:'q',ja:'毎回あらたに出る芽',tex:'q',min:0,max:8,v:3,main:true,if:p=>p.rule==='lin',nice:[0,6]},
  {k:'n',ja:'世代の数',tex:'n',min:2,max:13,v:8,main:true,nice:[6,10]},
  {k:'open',ja:'枝の開き',unit:'°',min:4,max:90,v:27,main:true,nice:[14,48]},
  {k:'ratio',ja:'枝の長さの比',min:.55,max:.95,step:.01,v:.79,main:true,nice:[.7,.86]},
  {k:'wild',ja:'枝のふぞろい',min:0,max:1,step:.05,v:.45},
  {k:'wind',ja:'風',min:0,max:1,step:.05,v:.4},
  {k:'water',ja:'水面にうつす',type:'toggle',v:true},
  {k:'again',ja:'芽から育てる',type:'action',main:true,run:a=>a.set('n',a.p.n,true)},
 ],
 fix(p){while(p.n>2&&total(p)>2400)p.n--},
 presets:[
  {ja:'一本の大樹',p:{a:1,p:2,q:0,n:10,open:24,ratio:.8},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#ffd9ec']},
  {ja:'黄金の枝',p:{rule:'fib',a:3,n:13,open:22,ratio:.83,wild:.2},colors:['#e08b3a','#ffb347','#ffd773','#fff1c9','#ffffff']},
  {ja:'まっすぐな竹',p:{a:5,p:1,q:8,n:12,ratio:.93,open:6,wild:.6},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#5aa9ff']},
  {ja:'爆ぜる花火',p:{rule:'fact',a:2,n:6,open:78,ratio:.72,wild:.3},colors:['#5b5bff','#8a6bff','#ff8fd8','#ffd98a','#ffffff']},
  {ja:'三つまたの林',p:{a:3,p:3,q:6,n:6,open:36,ratio:.74},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#c79bff']}],
 create(a){let grown=2,gust=0,from=null,key='',trees=[];const plan=()=>{const p=a.p,k=[p.rule,p.a,p.p,p.q,p.n,a.seed].join();if(k===key)return;key=k;const R=a.random('trees');trees=roots(p).map((r,i)=>({...r,u:i<p.a?(p.a===1?0:(i/(p.a-1)-.5)*1.12+R.range(-.05,.05)):(((i-p.a)*.618034+.27)%1-.5)*1.9,y:R.range(0,.07),s:R.range(0,900),lean:i%2?-1:1}))};
  const base=()=>a.p.water?a.h*.52:a.h*.86;
  return {
  replay(){grown=1},changed(){},
  step(dt){grown=Math.min(a.p.n+1,grown+dt*1.15);gust*=Math.exp(-dt*1.6)},
  down(x,y,id){from??={id,x,y}},
  move(x,y,id){if(from?.id!==id)return;a.set('open',clamp(a.p.open+(x-from.x)*45,4,90));a.set('ratio',clamp(a.p.ratio-(y-from.y)*.25,.55,.95));gust=clamp(gust+(x-from.x)*1.2,-1,1);from.x=x;from.y=y},up(){from=null},
  draw(g,t){plan();const p=a.p,N=p.n,rt=a.e.ratio,op=rad(a.e.open),Y=base(),H=(Y+a.h)*.83,L0=H*(1-rt)/(1-Math.pow(rt,N)),segs=Array.from({length:N+1},()=>[]),tips=[];
   const walk=(x,y,dir,gen,type,id,sway,lean=1)=>{const f=clamp(grown-gen+1);if(f<=0)return;const L=L0*Math.pow(rt,gen-1)*(1+p.wild*.5*noise(id*1.7,gen*3.1))*f,q=dir+sway*gen*.02+gust*.03*gen+a.e.wind*.05*Math.sin(t*1.1+x*2.4+gen*.6),ex=x+Math.sin(q)*L,ey=y-Math.cos(q)*L;segs[gen].push(x,y,x+Math.sin(dir)*L*.5,y-Math.cos(dir)*L*.5,ex,ey);
    if(gen>=N||grown<gen+1){tips.push(ex,ey,L,gen,id);return}const ks=kids(p,gen,type),m=ks.length;ks.forEach((k,i)=>{const s=m===1?(p.rule==='fib'?-.45*lean:(id+gen)%2?.4:-.4):(i/(m-1)*2-1)*lean;walk(ex,ey,q+s*op+p.wild*.5*noise(id*.37+i*9.1,gen*7.7),gen+1,k,id*m%9973+i*31+7,sway,p.rule==='fib'?-lean:lean)})};
   const W=Math.min(a.w,1.75);for(const r of trees)if(r.b<=grown)walk(r.u*W,Y+r.y*(r.b>1?1:.2),(r.u*.12)+p.wild*.14*noise(r.s,3),r.b,0,r.s|0,a.e.wind*Math.sin(t*.7+r.u*2),r.lean);
   g.globalCompositeOperation='lighter';
   for(let n=1;n<=N;n++){const s=segs[n];if(!s.length)continue;const c=a.line((n-1)/(N-1)),w=.5+.5*Math.sin(t*1.5-n*.75);g.lineWidth=a.l*(1+1.05*Math.pow(N-n,1.15)*.8);g.strokeStyle=css(c,clamp((.62-.03*n)*(s.length>1800?.75:1)+.28*w));g.beginPath();for(let i=0;i<s.length;i+=6){g.moveTo(s[i],s[i+1]);g.quadraticCurveTo(s[i+2],s[i+3],s[i+4],s[i+5])}g.stroke()}
   const many=tips.length/5,z=mix(.03,.014,clamp(many/900));for(let i=0;i<tips.length;i+=5){const n=tips[i+3],w=.6+.4*Math.sin(t*1.7+tips[i+4]);glow(a.line((n-1)/(N-1)))(g,tips[i],tips[i+1],z*(1+.4*w),w*(many>700?.6:.9))}
   if(p.water){const s=a.px[0]/(2*a.w),y0=(Y+.035)*s+a.px[1]/2,h=Math.min(y0,(a.px[1]-y0)/.62);g.globalCompositeOperation='source-over';g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=.3;const B=18,sh=h/B;for(let i=0;i<B;i++){const d=Math.sin(t*1.3+i*.9)*s*.006*(i/B*2+.3);g.setTransform(1,0,0,-.62,d,y0+.62*y0);g.drawImage(g.canvas,0,y0-(i+1)*sh,a.px[0],sh,0,y0-(i+1)*sh,a.px[0],sh)}g.restore();g.globalAlpha=1}},
  guide(g,label){const p=a.p,Y=base(),show=Math.min(p.n,Math.max(1,Math.floor(grown))),H=(Y+a.h)*.83;const from_=p.n>7?p.n-6:1;for(let n=1;n<=show;n++){if(n<from_&&n>1)continue;const j=n===1?0:n-from_+(from_>1?1:0),y=Y-.05-H*j/7.4;label("n"+n,-a.w+62*a.g,y,`a_{${n}}=${term(p,n)}`,{color:css(a.line((n-1)/(p.n-1)).map(v=>v*.6+102)),size:n===show?1.15:.95})}}
 }},
 learn:{
  about:'色は世代を表します。第 $n$ 世代の枝の本数が、数列の第 $n$ 項 $a_n$ です。枝が多すぎる時は、世代の数を自動で減らします。',
  tex(p){const {a,q}=p,r=p.p,n=p.n;if(p.rule==='fib')return[{note:'漸化式（となり合う3つの項）',tex:`a_1=a_2=${a},\\quad a_{n+2}=a_{n+1}+a_n`},{note:'若い枝は次の世代で育ち、育った枝だけが新しい枝を出す',tex:`a_{${n}}=${term(p,n)}`}];
   if(p.rule==='fact')return[{note:'漸化式',tex:`a_1=${a},\\quad a_{n+1}=(n+1)\\,a_n`},{note:'予想した一般項',tex:`a_n=${a===1?'':a+'\\times '}n!`},{note:'[1] n = 1 のとき',tex:`${a===1?'':a+'\\times '}1!=${a}=a_1`},{note:'[2] n = k のとき成り立つと仮定すると',tex:`\\begin{aligned}a_{k+1}&=(k+1)\\,a_k\\\\&=(k+1)\\times ${a===1?'':a+'\\times '}k!\\\\&=${a===1?'':a+'\\times '}(k+1)!\\end{aligned}`},{note:`n = ${n} のとき`,tex:`a_{${n}}=${term(p,n)}`}];
   const rec=`${r===1?'':r}a_n${q?`+${q}`:''}`,C=frac(a*(r-1)+q,r-1||1),D=frac(q,r-1||1),one=C==='1',G=e=>r===1?`${a}${q?`+${q===1?'':q}(${e})`:''}`:`${one?'':C+'\\cdot '}${r}^{\\,${e}}${q?`-${D}`:''}`;
   return[{note:'初項と漸化式',tex:`a_1=${a},\\quad a_{n+1}=${rec}`},{note:'予想した一般項',tex:`a_n=${G('n-1')}`},{note:'[1] n = 1 のとき',tex:`${r===1?`${a}${q?`+${q===1?'':q}\\cdot 0`:''}`:`${one?'':C+'\\cdot '}${r}^{0}${q?`-${D}`:''}`}=${a}=a_1`},
    {note:'[2] n = k のとき成り立つと仮定すると',tex:`\\begin{aligned}a_{k+1}&=${r===1?'':r}a_k${q?`+${q}`:''}\\\\&=${r===1?`${G('k-1')}${q?`+${q}`:''}`:q?`${r}\\left(${G('k-1')}\\right)+${q}`:`${r}\\cdot ${G('k-1')}`}\\\\&=${r===1&&q?`${a}+${q===1?'':q}k`:G('k')}\\end{aligned}`},{note:'[1]、[2] から、すべての自然数 n で成り立つ。この森では',tex:`a_{${n}}=${term(p,n)}`}]},
  table:p=>({head:['$n$','$a_n$','増えた数'],rows:Array.from({length:p.n},(_,i)=>[i+1,term(p,i+1),i?term(p,i+1)-term(p,i):'－'])}),
  ask:['$p=1$ にすると、どんな数列になりますか。木の形はどう変わりますか。','$q=0$ にした森と、$q=3$ の森では、一般項のどこが変わりますか。','「前の2つを足す」では、となり合う項の比 $\\dfrac{a_{n+1}}{a_n}$ はどんな値に近づきますか。'],
 },
 check(){const o=[];for(const [r,q] of[[1,3],[2,3],[3,0],[4,5]]){const p={rule:'lin',a:2,p:r,q,n:5};o.push([`枝の本数が項と等しい p=${r}`,[1,2,3,4,5].every(n=>count(p,n)===term(p,n))],[`一般項 p=${r}`,[1,2,3,4,5,8].every(n=>Math.abs(general(p,n)-term(p,n))<1e-6)])}const f={rule:'fib',a:3,n:9},k={rule:'fact',a:2,n:5};return[...o,['フィボナッチの枝',count(f,9)===3*34&&term(f,9)===102],['階乗の枝',count(k,5)===240&&term(k,5)===general(k,5)]]}
}};
