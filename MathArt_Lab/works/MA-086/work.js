// 分布の砂丘：1粒が1回の試行。粒を実際に確率どおりに落として積み、奥から手前へ試行の回数（または粒の数）を増やしていく
export default ({TAU,PI,clamp,mix,num,eq,css,glow,smooth,easeOut,noise})=>{
 const pmfs=(n,p)=>{const o=new Float64Array(n+1),lf=[0];for(let i=1;i<=n;i++)lf[i]=lf[i-1]+Math.log(i);for(let k=0;k<=n;k++)o[k]=Math.exp(lf[n]-lf[k]-lf[n-k]+k*Math.log(p)+(n-k)*Math.log(1-p));return o};
 const pdf=(x,m,s)=>Math.exp(-((x-m)**2)/(2*s*s))/(s*Math.sqrt(TAU));
 const sampler=q=>{const c=[];let s=0;for(const v of q)c.push(s+=v);return u=>{let a=0,b=c.length-1;while(a<b){const m=a+b>>1;c[m]>u*s?b=m:a=m+1}return a}};
 const nearly=p=>p.n*p.p>=5&&p.n*(1-p.p)>=5;
 return {
 hint:'横になぞると、砂丘が動きます',colors:['#5b3dff','#c04dff','#ff5fa2','#ff9a5a','#ffe2a8'],glow:.55,still:8,
 params:[
  {k:'kind',ja:'分布',type:'pick',opts:[['bin','二項分布'],['nor','正規分布']],v:'bin',main:true},
  {k:'n',ja:'試行の回数',tex:'n',unit:'回',min:2,max:100,v:36,main:true,if:p=>p.kind==='bin',nice:[14,70]},
  {k:'p',ja:'1回で起こる確率',tex:'p',min:.02,max:.98,step:.01,v:.5,main:true,if:p=>p.kind==='bin',nice:[.2,.8]},
  {k:'m',ja:'平均',tex:'m',min:20,max:80,v:50,main:true,if:p=>p.kind==='nor',nice:[35,65]},
  {k:'s',ja:'標準偏差',tex:'\\sigma',min:3,max:20,step:.5,v:9,main:true,if:p=>p.kind==='nor',nice:[5,15]},
  {k:'count',ja:'1列の粒の数',unit:'粒',min:50,max:1500,step:10,v:600,main:true,nice:[400,900]},
  {k:'view',ja:'横のものさし',type:'pick',opts:[['raw','起こった回数'],['std','標準化した値']],v:'raw',main:true,if:p=>p.kind==='bin'},
  {k:'rows',ja:'奥への列の数',min:3,max:34,v:22,nice:[14,28]},
  {k:'high',ja:'砂丘の高さ',min:.3,max:1.6,step:.05,v:1,nice:[.7,1.3]},
  {k:'curve',ja:'理論の分布（光の輪郭）',min:0,max:1,step:.05,v:.75},
  {k:'near',ja:'正規分布の曲線を重ねる',type:'toggle',v:false,learn:true,if:p=>p.kind==='bin'},
  {k:'again',ja:'もう一度、粒を落とす',type:'action',main:true,run:a=>a.drop?.()},
 ],
 presets:[
  {ja:'かたよった風',p:{n:60,p:.22,rows:26},colors:['#0a5cff','#0fd4ff','#2be0a8','#b6f5ff','#ffffff']},
  {ja:'つりがねの山',p:{kind:'nor',s:11,count:1200,rows:20},colors:['#7a2bff','#ff3d6e','#ff8a3c','#ffc861','#fff1c9']},
  {ja:'階段から曲線へ',p:{view:'std',n:50,p:.5,rows:26,near:true},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#ffffff']},
  {ja:'細い尾根',p:{kind:'nor',s:4,m:50,count:700,high:1.4,rows:30},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#ffffff']}],
 create(a){let time=0,fitU=1,key='',rows=[],from=null,round=0;a.drop=()=>{time=0;round++;key=''};
  // 1列ぶん：確率どおりに count 粒を引き、同じ値の粒を下から積む
  const build=()=>{const p=a.p,k=[p.kind,p.n,p.p,p.m,p.s,p.count,p.rows,a.seed,round].join();if(k===key)return;key=k;rows=Array.from({length:p.rows},(_,j)=>{const f=p.rows>1?mix(.14,1,j/(p.rows-1)):1,R=a.random('row'+j+':'+round);let n,q,lo,w,cnt,m,s;
    if(p.kind==='bin'){n=Math.max(1,Math.round(p.n*f));q=pmfs(n,p.p);lo=0;w=1;cnt=p.count;m=n*p.p;s=Math.sqrt(n*p.p*(1-p.p))}else{n=40;w=2.5;lo=1.25;m=p.m;s=p.s;cnt=Math.max(20,Math.round(p.count*f*f));q=Float64Array.from({length:40},(_,i)=>pdf(lo+i*w,m,s)*w)}
    const pick=sampler(q),h=new Float64Array(q.length),g=[];for(let i=0;i<cnt;i++){let b;if(p.kind==='bin')b=pick(R());else{b=Math.round((m+s*R.normal()-lo)/w);if(b<0||b>39)continue}g.push([b,h[b]++,R()-.5,R()])}return{n,q,h,g,cnt,m,s,lo,w}})};
  const X=(r,v)=>{const p=a.p,W=Math.min(a.w,1.8)*.9;if(p.kind==='nor')return(v-50)/50*W;return p.view==='std'?(v-r.m)/r.s/4.2*W:(v/p.n*2-1)*W};
  // 高さは「確率密度」。どの列も、砂の量（面積）が同じになる
  const unit=()=>{const p=a.p,W=Math.min(a.w,1.8)*.9,s=p.kind==='nor'?p.s/50*W:p.view==='std'?W/4.2:Math.max(.12,Math.sqrt(p.n*p.p*(1-p.p))/p.n*2*W);return .8*a.e.high*s*Math.sqrt(TAU)};
  return {
  replay(){a.drop()},step(dt){time+=dt},
  down(x,y,id){from??={id,x,y}},move(x,y,id){if(from?.id!==id)return;const p=a.p;if(p.kind==='bin'){a.set('p',clamp(p.p+(x-from.x)*.35,.02,.98))}else a.set('m',clamp(p.m+(x-from.x)*30,20,80));from.x=x;from.y=y},up(){from=null},
  draw(g,t){build();const p=a.p,N=rows.length;let U=unit();rows.forEach((r,j)=>{const f=N>1?j/(N-1):1,z=mix(.5,1,f),y0=mix(-a.h*.12,a.h*.8,Math.pow(f,1.25)),dx=Math.abs(X(r,r.lo+r.w)-X(r,r.lo));let m=0;for(const q of r.q)m=Math.max(m,q);U=Math.min(U,(y0+a.h)*.95/z*dx/m)});fitU=U;rows.forEach((r,j)=>{const f=N>1?j/(N-1):1,z=mix(.5,1,f),y0=mix(-a.h*.12,a.h*.8,Math.pow(f,1.25)),c=a.line(f),on=clamp(time*1.1-(1-f)*1.6+.4),dx=Math.abs(X(r,r.lo+r.w)-X(r,r.lo)),H=b=>U*b/dx,P=(x,y)=>[x*z,y0-y*z];
    // 手前の砂丘が、奥の光をかくす
    const pts=[];r.q.forEach((q,i)=>pts.push(P(X(r,r.lo+i*r.w),H(q))));
    g.globalCompositeOperation='destination-out';g.globalAlpha=.88;g.beginPath();g.moveTo(pts[0][0]-.3,y0);for(const q of pts)g.lineTo(...q);g.lineTo(pts.at(-1)[0]+.3,y0);g.lineTo(pts.at(-1)[0]+.3,y0+.12);g.lineTo(pts[0][0]-.3,y0+.12);g.fill();g.globalAlpha=1;g.globalCompositeOperation='lighter';{const Y=Math.min(...pts.map(q=>q[1])),G=g.createLinearGradient(0,Y,0,y0+.02);G.addColorStop(0,css(c,.3*on));G.addColorStop(1,css(c,.03));g.fillStyle=G;g.beginPath();g.moveTo(pts[0][0],y0);for(const q of pts)g.lineTo(...q);g.lineTo(pts.at(-1)[0],y0);g.fill()}
    const S=Math.max(a.l*1.5,Math.min(.0125,.3/Math.sqrt(r.cnt)))*z,half=S/2;for(let band=0;band<3;band++){g.fillStyle=css(band===2?c.map(v=>v*.45+140):c,([.34,.55,.85][band])*(.45+.55*f));for(let i=band;i<r.g.length;i+=3){const [b,k,u,v]=r.g[i],fall=clamp(on*1.6-v*.6);if(fall<=0)continue;const [x,y]=P(X(r,r.lo+(b+u*.92)*r.w),H((k+.5)/r.cnt)),e=fall*fall,sh=.004*Math.sin(t*1.1+v*40+x*7);g.fillRect(x-half+sh,y-(1-e)*.9-half,S,S)}}
    // 理論分布
    if(a.e.curve>.01){const w=.55+.45*Math.sin(t*.9-f*7);g.lineWidth=a.l*(f===1?2.1:1.1);g.strokeStyle=css(c.map(v=>v*.7+76),a.e.curve*(.25+.5*f+.25*w)*on);g.beginPath();pts.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()}
    if(p.near&&p.kind==='bin'){g.setLineDash([.012,.014]);g.strokeStyle=css([255,255,255],.25+.55*f);g.lineWidth=a.l*1.2;g.beginPath();for(let i=0;i<=80;i++){const v=r.m+r.s*(i/80*8-4),q=P(X(r,v),H(pdf(v,r.m,r.s)));i?g.lineTo(...q):g.moveTo(...q)}g.stroke();g.setLineDash([])}});
   // 降ってくる光の粒：一番手前の列に、いま落ちている所
   const r=rows.at(-1),R=26;for(let i=0;i<R;i++){const u=(t*.35+i*.381966)%1,k=Math.floor(t*.35+i*.381966),q=r.g[(i*97+k*31)%r.g.length];if(!q)continue;const x=X(r,r.lo+(q[0]+q[2]*.92)*r.w),y=a.h*.8-H1(r,q);glow(a.k(4))(g,x,mix(-a.h,y,u*u),.022,.75*Math.sin(PI*Math.min(1,u*1.02)))}
   function H1(r,q){const dx=Math.abs(X(r,r.lo+r.w)-X(r,r.lo));return fitU*(q[1]+1)/r.cnt/dx}},
  guide(g,label){build();const r=rows.at(-1),y=a.h*.8,m=X(r,r.m),s=X(r,r.m+r.s)-m;g.strokeStyle='#fff';g.setLineDash([5*a.g,4*a.g]);g.beginPath();g.moveTo(m,y);g.lineTo(m,y-1.05);for(const k of[-1,1]){g.moveTo(m+k*s,y);g.lineTo(m+k*s,y-.55)}g.stroke();g.setLineDash([]);label('m',m,y-1.12,a.p.kind==='bin'?'E(X)':'m');if(s*a.u>34){label('l',m-s,y-.62,a.p.kind==='bin'?'-\\sigma(X)':'m-\\sigma');label('r',m+s,y-.62,a.p.kind==='bin'?'+\\sigma(X)':'m+\\sigma')}},
  facts(){build();const r=rows.at(-1);let s=0,q=0,c=0;r.h.forEach((h,i)=>{const v=r.lo+i*r.w;s+=h*v;q+=h*v*v;c+=h});const m=s/c;return{m,v:q/c-m*m,c}}
 }},
 learn:{live:true,
  about:'いちばん手前の列が、いまの設定です。1粒が1回の実験の結果で、粒の数が多い所ほど、起こりやすい値です。奥の列ほど、二項分布では $n$ が小さく、正規分布では粒の数が少なくなっています。',
  tex(p,f){const got=f.c?[{note:`粒 ${f.c} 個から計算した平均と分散`,tex:`\\bar x\\fallingdotseq ${num(f.m)},\\quad s^2\\fallingdotseq ${num(f.v)}`}]:[];if(p.kind==='nor')return[{note:'確率変数 X が従う正規分布',tex:`N(${num(p.m)},\\ ${num(p.s)}^2)`},{note:'確率密度関数',tex:`f(x)=\\dfrac{1}{\\sqrt{2\\pi}\\,\\sigma}\\,e^{-\\frac{(x-m)^2}{2\\sigma^2}}`},{note:'平均と分散',tex:`E(X)=${num(p.m)},\\quad V(X)=${num(p.s*p.s)}`},...got,{note:'標準化すると N(0, 1) に従う',tex:`Z=\\dfrac{X-${num(p.m)}}{${num(p.s)}}`}];
   const q=1-p.p,v=p.n*p.p*q;return[{note:'確率変数 X が従う二項分布',tex:`B(${p.n},\\ ${num(p.p)}),\\quad P(X=k)={}_{${p.n}}\\mathrm{C}_k\\,${num(p.p)}^k\\,${num(q)}^{${p.n}-k}`},{note:'期待値',tex:`E(X)=np=${num(p.n*p.p)}`},{note:'分散と標準偏差',tex:`V(X)=np(1-p)${eq(v)},\\quad \\sigma(X)${eq(Math.sqrt(v))}`},...got,{note:nearly(p)?'n が大きいので、次の正規分布に近い':'np か n(1−p) が 5 より小さいので、正規分布とのずれが目立ちやすい',tex:`N(${num(p.n*p.p)},\\ ${num(v)})`}]},
  table(p){if(p.kind==='nor')return{head:['範囲','確率'],rows:[['$m\\pm\\sigma$','約 68.3%'],['$m\\pm 2\\sigma$','約 95.4%'],['$m\\pm 3\\sigma$','約 99.7%']]};const q=pmfs(p.n,p.p),m=p.n*p.p,s=Math.sqrt(m*(1-p.p)),c=Math.round(m),d=Math.max(1,Math.round(s/1.5));return{head:['$k$','二項分布','正規分布の値'],rows:[-3,-2,-1,0,1,2,3].map(i=>c+i*d).filter(k=>k>=0&&k<=p.n).map(k=>[k,num(q[k],4),num(pdf(k,m,s),4)])}},
  ask:['$p$ を 0.5 から離すと、砂丘の形はどう変わりますか。','$p=0.05$ のまま $n$ を増やすと、「正規分布の曲線」とのずれはどうなりますか。','粒の数を減らすと、理論の輪郭とのずれはどうなりますか。'],
 },
 check(){const q=pmfs(30,.3);let s=0,m=0,v=0;q.forEach((x,k)=>{s+=x;m+=k*x});q.forEach((x,k)=>v+=(k-m)**2*x);let A=0;for(let i=0;i<4000;i++)A+=pdf(-20+i*.01+.005,0,2)*.01;const f=sampler(q);return[['確率の和は1',Math.abs(s-1)<1e-9],['期待値np',Math.abs(m-9)<1e-9],['分散np(1-p)',Math.abs(v-6.3)<1e-9],['正規分布の面積',Math.abs(A-1)<1e-6],['抽選が確率どおり',Math.abs(Array.from({length:20000},(_,i)=>f((i+.5)/20000)).filter(k=>k===9).length/20000-q[9])<2e-4]]}
}};
