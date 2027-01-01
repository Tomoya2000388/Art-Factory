// ブラウンの幕：ランダムウォークを縦 1/√n・横 1/n に縮めて重ねる。歩数を増やすと、1歩の決め方によらずブラウン運動に近づく（ドンスカーの定理）
export default ({TAU,PI,clamp,num,css,blend,glow,mod,ease})=>{
 // 1歩の決め方。どれも平均0、分散1にそろえてある（cauchy だけは分散がない）
 const S3=Math.sqrt(3),STEP={coin:r=>r()<.5?-1:1,uni:r=>(r()*2-1)*S3,skew:r=>-Math.log(1-r())-1,rare:r=>{const u=r();return u<.02?-5:u>.98?5:0},cauchy:r=>Math.tan(PI*(r()-.5))*.35};
 const info={coin:['コイン投げ','P(X=\\pm1)=\\tfrac12'],uni:['一様','X\\sim U(-\\sqrt3,\\sqrt3)'],skew:['かたよった指数','X\\sim\\operatorname{Exp}(1)-1'],rare:['めったに動かない','P(X=\\pm5)=\\tfrac1{50},\\ P(X=0)=\\tfrac{48}{50}'],cauchy:['コーシー分布','f(x)=\\dfrac{c}{\\pi(x^2+c^2)}']};
 const walk=(f,r,n)=>{const o=new Float64Array(n+1),s=1/Math.sqrt(n);for(let i=1;i<=n;i++)o[i]=o[i-1]+f(r)*s;return o};
 const phi=x=>Math.exp(-x*x/2)/Math.sqrt(TAU),Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),d=phi(x)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>0?1-d:d};
 return {
 hint:'上へなぞると光る線が現れ、ふれた道が折り返します',colors:['#3aa0ff','#2de2c5','#ffd28a','#ff6fb5','#8a6bff'],glow:.6,still:5,
 params:[
  {k:'step',ja:'1歩の決め方',type:'pick',opts:Object.entries(info).map(([k,v])=>[k,v[0]]),v:'coin',main:true},
  {k:'n',ja:'歩数',tex:'n',min:2,max:400,step:2,v:240,main:true,nice:[60,380]},
  {k:'m',ja:'道の本数',min:10,max:420,step:10,v:260,main:true,nice:[140,380]},
  {k:'drift',ja:'流れ（かたより）',tex:'\\mu',min:-2,max:2,step:.05,v:0,main:true,nice:[-1,1]},
  {k:'two',ja:'まん中から両側へ',type:'toggle',v:true,main:true},
  {k:'wall',ja:'折り返しの線',type:'toggle',v:false,main:true},
  {k:'lev',ja:'折り返しの高さ',tex:'a',min:.1,max:2.5,step:.01,v:1,main:true,if:p=>p.wall},
  {k:'env',ja:'√t の輪郭',min:0,max:1,step:.05,v:.5},
  {k:'hist',ja:'端の分布',min:0,max:1,step:.05,v:.7},
  {k:'high',ja:'縦の大きさ',min:.15,max:.6,step:.01,v:.34,nice:[.28,.42]},
  {k:'pace',ja:'光が進む速さ',min:0,max:2,step:.05,v:.6,nice:[.3,1]},
 ],
 presets:[
  {ja:'片側へ流れる煙',p:{step:'uni',two:false,drift:.9,m:320,high:.3},colors:['#ffffff','#cfe4f2','#8fb7ff','#b48cff','#ff8fd8']},
  {ja:'折り返しの原理',p:{step:'coin',two:false,wall:true,lev:.9,m:200,high:.34},colors:['#ffd773','#ffb347','#ff9a76','#ff5d8f','#fff1c9']},
  {ja:'たった8歩の格子',p:{step:'coin',n:8,m:420,two:true,hist:1},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'めったに起こらない大きな一歩',p:{step:'rare',n:200,m:240},colors:['#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff']},
  {ja:'中心極限定理がきかない',p:{step:'cauchy',n:300,m:200,high:.2},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']}],
 create(a){let key='',L=[],grow=0,ph=0,from=[0,0];
  const build=()=>{const p=a.p,k=[p.step,p.n,p.m,a.seed].join();if(k===key)return;key=k;const r=a.random('道'+p.step);L=Array.from({length:p.m},()=>walk(STEP[p.step],r,p.n))};
  const ends=()=>{const p=a.p,d=p.step==='cauchy'?0:p.drift;return L.map(W=>W[p.n]+d)};
  return{
  replay(){grow=0},step(dt){grow+=dt;ph+=dt*a.p.pace},
  handles(){return a.p.wall?[{id:'w',x:a.w*.8,y:-a.p.lev*a.p.high,move(x,y){a.set('lev',clamp(-y/a.p.high,.1,2.5))}}]:[]},
  down(x,y){from=[x,y]},move(x,y){if(!a.p.wall){if(Math.hypot(x-from[0],y-from[1])<.04)return;a.set('wall',true)}a.set('lev',clamp(-y/a.p.high,.1,2.5))},
  draw(g,t){build();const p=a.p,n=p.n,H=a.e.high,mu=a.e.drift,two=p.two,x0=two?0:-a.w*.97,X=two?a.w*.93:a.w*1.78,wall=p.wall,lev=a.e.lev,f=ease(clamp(grow/2.2));g.globalCompositeOperation='lighter';g.lineJoin='bevel';const dim=clamp(Math.sqrt(110/L.length),.5,1.6),stride=Math.max(1,Math.round(n/(a.small?110:220)));
   // ふれる道が多いほど1本ずつを暗くして、白くつぶれないようにする
   const q=wall?1/(1+2.2*clamp(L.filter(W=>W.some((v,k)=>k&&v+mu*k/n>=lev)).length/L.length-.3)):1;
   L.forEach((W,i)=>{const sg=two&&i%2?-1:1,N=Math.max(1,Math.floor(n*f)),end=W[n]+mu,c=a.line(.5+.5*Math.tanh(end*.75)),w=.55+.45*Math.sin(t*.7+i*2.4);let hit=-1;if(wall)for(let k=1;k<=n;k++)if(W[k]+mu*k/n>=lev){hit=k;break}
    const at=k=>W[k]+mu*k/n,px=k=>x0+sg*X*k/n;
    g.beginPath();g.moveTo(px(0),0);for(let k=stride;k<=N;k+=stride)g.lineTo(px(k),-at(k)*H);g.strokeStyle=css(c,(wall?(hit>=0?.3*q:.13):.2+.2*w)*dim);g.lineWidth=a.l*.95;g.stroke();
    if(hit>=0&&N>hit){const h=at(hit);g.beginPath();g.moveTo(px(hit),-h*H);for(let k=hit+1;k<=N;k+=stride)g.lineTo(px(k),-(2*h-at(k))*H);g.strokeStyle=css(blend(a.k(3),[255,255,255],.2),.4*dim*q);g.lineWidth=a.l*1.1;g.stroke();glow([255,255,255])(g,px(hit),-h*H,.02,.6*q*q)}
    if(i%3===0){const hd=Math.floor(mod(ph*.22+i*.618,1)*n*f),T=Math.max(6,Math.round(n*.05));g.beginPath();let b=false;for(let k=Math.max(0,hd-T);k<=hd;k++){b?g.lineTo(px(k),-at(k)*H):g.moveTo(px(k),-at(k)*H);b=true}g.strokeStyle=css(blend(c,[255,255,255],.6),.8);g.lineWidth=a.l*1.6;g.stroke();glow(c)(g,px(hd),-at(hd)*H,.03,.9)}});
   if(a.e.env>.01&&p.step!=='cauchy')for(const s of two?[1,-1]:[1])for(const z of[1,2])for(const q of[1,-1]){g.beginPath();for(let k=0;k<=60;k++){const u=k/60*f,x=x0+s*X*u,y=-(q*z*Math.sqrt(u)+mu*u)*H;k?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=css([255,255,255],a.e.env*(z===1?.6:.35));g.lineWidth=a.l*1.3;g.stroke()}
   // 端の分布：点の数を棒に、正規分布を曲線に
   if(a.e.hist>.01&&f>.98){const B=p.step==='coin'?Math.max(.18,Math.ceil(.22/(2/Math.sqrt(n)))*2/Math.sqrt(n)):.22,C=new Map;for(const e of ends()){const b=Math.round((e-mu)/B);C.set(b,(C.get(b)||0)+1)}for(const s of two?[1,-1]:[1]){const xe=x0+s*X,Z=.55*(two?1:1.1);for(const [b,c] of C){const v=c/L.length/B,y=-(b*B+mu)*H;if(Math.abs(y)>a.h*1.1)continue;g.fillStyle=css(a.line(.5+.5*Math.tanh((b*B+mu)*.75)),a.e.hist*.42);g.fillRect(s>0?xe-v*Z:xe,y-B*H*.42,v*Z,B*H*.84)}if(p.step!=='cauchy'){g.beginPath();for(let k=0;k<=60;k++){const v=(k/60*2-1)*3.4,x=xe-s*phi(v)*Z,y=-(v+mu)*H;k?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=css([255,255,255],a.e.hist);g.lineWidth=a.l*2;g.stroke()}}}
   if(wall){const y=-lev*H;g.strokeStyle=css([255,255,255],.8);g.lineWidth=a.l*2;g.beginPath();g.moveTo(-a.w,y);g.lineTo(a.w,y);g.stroke()}glow([255,255,255])(g,x0,0,.12,1)},
  facts(){build();const E=ends(),m=E.length,av=E.reduce((s,x)=>s+x,0)/m,p=a.p,mu=p.step==='cauchy'?0:p.drift;let hit=0;for(const W of L)for(let k=1;k<=p.n;k++)if(W[k]+mu*k/p.n>=p.lev){hit++;break}return{av,va:E.reduce((s,x)=>s+(x-av)**2,0)/m,hit:hit/m,top:E.filter(e=>e>p.lev).length/m}},
  guide(g,label){const p=a.p,H=p.high,x0=p.two?0:-a.w*.97,X=p.two?a.w*.93:a.w*1.78;if(p.step!=='cauchy'){const u=.55,x=x0+X*u;label('s1',x,-(Math.sqrt(u)+p.drift*u)*H-.04,'+\\sqrt t',{size:.9});label('s2',x,-(-Math.sqrt(u)+p.drift*u)*H+.05,'-\\sqrt t',{size:.9});label('s3',x,-(2*Math.sqrt(u)+p.drift*u)*H-.04,'+2\\sqrt t',{size:.8})}if(p.wall)label('a',-a.w*.85,-p.lev*H-.05,`a=${num(p.lev)}`,{color:'#ffd27a'})}
 }},
 learn:{live:true,
  about:'1本の線が、でたらめな $n$ 歩を縮めた道です。1歩の決め方を変えても、平均が0で分散が1なら、全体の形は同じ幕に近づきます。白い線は $\\pm\\sqrt t$ と $\\pm2\\sqrt t$、端の棒は道の終わりの場所の割合、曲線は正規分布です。',
  tex(p,f){const ca=p.step==='cauchy',o=[{note:`1歩 $X_i$ の分布（${info[p.step][0]}）`,tex:info[p.step][1]}];if(ca)o.push({note:'平均も分散もないので、中心極限定理は使えない。$n$ で割っても同じ分布のまま',tex:'\\dfrac{X_1+\\cdots+X_n}{n}\\sim X_1'});else{o.push({note:'平均と分散',tex:'E[X_i]=0,\\quad V[X_i]=1'},{note:'縮めた道（流れ μ をたす）',tex:`W_n(t)=\\dfrac{1}{\\sqrt{n}}\\sum_{i\\le nt}X_i${p.drift?(p.drift<0?'':'+')+num(p.drift)+'t':''},\\quad n=${p.n}`},{note:'中心極限定理',tex:`W_n(1)\\xrightarrow{\\ d\\ }N(${num(p.drift)},1)`},{note:'ブラウン運動',tex:'W(0)=0,\\quad W(t)-W(s)\\sim N(0,t-s),\\quad\\text{増分は独立}'})}
   if(f.av!=null&&!ca)o.push({note:`画面の ${p.m} 本の道の終わり`,tex:`\\text{平均}\\fallingdotseq ${num(f.av)},\\quad\\text{分散}\\fallingdotseq ${num(f.va)}`});
   if(p.wall&&!ca&&!p.drift){o.push({note:'反射原理（流れがない時）',tex:`P\\Bigl(\\max_{0\\le t\\le1}W(t)\\ge a\\Bigr)=2P(W(1)\\ge a)=${num(2*(1-Phi(p.lev)),3)}`});if(f.hit!=null)o.push({note:'画面の道で、線にふれた割合',tex:num(f.hit,3)})}return o},
  ask:['歩数を2から400へ増やしていくと、端の棒はいつごろから釣鐘の形に見えますか。1歩の決め方で違いますか。','道の幅が $t$ ではなく $\\sqrt t$ で広がるのはなぜですか。独立な数の和の分散を考えてください。','折り返した道も、もとの道と同じくらい起こりやすいと言えるのはなぜですか。'],
 },
 check(){let s=7;const r=()=>{s=Math.imul(s^s>>>15,2246822519)+0x9E3779B9>>>0;let z=s;z=Math.imul(z^z>>>16,0x21f0aaad);z=Math.imul(z^z>>>15,0x735a2d97);return((z^z>>>15)>>>0)/4294967296};const o=['coin','uni','skew','rare'].map(k=>{let a=0,b=0;const N=200000;for(let i=0;i<N;i++){const x=STEP[k](r);a+=x/N;b+=x*x/N}return[info[k][0]+'：平均0・分散1',Math.abs(a)<.02&&Math.abs(b-1)<.05]});
  // 反射原理：コイン投げ12歩を全部数える。P(max≥h)=P(S≥h)+P(S>h)
  const n=12,h=4;let M=0,A=0,B=0;for(let b=0;b<1<<n;b++){let x=0,m=0;for(let i=0;i<n;i++){x+=b>>i&1?1:-1;m=Math.max(m,x)}if(m>=h)M++;if(x>=h)A++;if(x>h)B++}return[...o,['反射原理（12歩の全数調べ）',M===A+B],['正規分布の表',Math.abs(Phi(1.96)-.975)<1e-4]]}
}};
