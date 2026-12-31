// 信頼区間の星座：同じ母集団から何度も標本を取り、そのたびに作った信頼区間を1本の光線で描く
export default ({TAU,PI,clamp,mix,num,css,glow,blend,mod,easeOut})=>{
 const M=50,SD=10,Z={90:1.645,95:1.96,99:2.576};
 // 標本平均 x から作る母平均の信頼区間（母標準偏差は分かっているとする）
 const interval=(x,p)=>{const h=Z[p.level]*SD/Math.sqrt(p.n);return[x-h,x+h]};
 const has=(I,v)=>I[0]<=v&&v<=I[1];
 const reject=(x,p)=>Math.abs((x-p.h0)/(SD/Math.sqrt(p.n)))>Z[p.level];
 return {
 hint:'点線の輪をつまむと、仮説の値が変わります',colors:['#3fd0ff','#8a8bff','#ff5d73','#ffe2a0'],glow:.8,still:7,
 params:[
  {k:'n',ja:'標本の大きさ',tex:'n',unit:'こ',min:5,max:200,v:20,main:true,nice:[10,60]},
  {k:'level',ja:'信頼度',type:'pick',opts:[['90','90%'],['95','95%'],['99','99%']],v:'95',main:true},
  {k:'reps',ja:'くり返す回数',unit:'回',min:20,max:300,v:140,main:true,nice:[80,240]},
  {k:'h0',ja:'仮説の値（母平均）',tex:'m_0',min:35,max:65,step:.5,v:57,main:true,nice:[45,60]},
  {k:'form',ja:'ならべ方',type:'pick',opts:[['ring','円'],['row','横一列']],v:'ring',main:true},
  {k:'judge',ja:'色で分けること',type:'pick',opts:[['true','真の値をふくむか'],['test','仮説を捨てるか']],v:'true',main:true},
  {k:'fresh',ja:'取り直す速さ',unit:'回/秒',min:0,max:30,v:8,nice:[3,16]},
  {k:'ray',ja:'光線の太さ',min:.3,max:2.5,step:.1,v:1,nice:[.7,1.7]},
  {k:'link',ja:'星をつなぐ線',min:0,max:1,step:.05,v:.35},
 ],
 presets:[
  {ja:'大きな標本',p:{n:120,reps:240,ray:1.3},colors:['#2be0a8','#0fd4ff','#ff8a3c','#ffffff']},
  {ja:'オーロラの列',p:{form:'row',n:16,reps:200,ray:1.4},colors:['#4be38a','#23c4a7','#ff5fa2','#f6e58d']},
  {ja:'仮説を捨てる光',p:{judge:'test',h0:54,n:30,reps:180},colors:['#5b5bff','#b48cff','#ffb347','#ffffff']},
  {ja:'ひろい区間',p:{level:'99',n:7,reps:90,ray:1.8,link:.6},colors:['#ff8fd8','#b48cff','#ff4d3d','#ffd98a']}],
 create(a){let made=0,spin=0,key='',S=[],turn=[];
  // i番目の光線の、gen回目の標本。n個の測定値を実際に作って平均する
  const draw1=(i,gen)=>{const R=a.random('s'+i+':'+gen);let s=0;for(let k=0;k<a.p.n;k++)s+=M+SD*R.normal();return s/a.p.n};
  const sync=()=>{zoom();const p=a.p,k=[p.n,a.seed].join();if(k!==key){key=k;S=[];turn=[]}while(S.length<p.reps){turn.push(0);S.push({x:draw1(S.length,0),age:9})}if(S.length>p.reps){S.length=p.reps;turn.length=p.reps}};
  const R0=.62;let K=.0262;const zoom=()=>{const p=a.p;K=Math.min(.0262,.34/((Z[p.level]+2.4)*SD/Math.sqrt(p.n)))};let lo=[],span=1;
  const radius=v=>R0+(v-M)*K,rowY=v=>-(v-M)*K*1.25;
  const pos=(i,v)=>{if(a.p.form==='row'){const W=Math.min(a.w,1.8)*.95;return[(i+.5)/a.p.reps*2*W-W,rowY(v)]}const q=i/a.p.reps*TAU-PI/2+spin,r=Math.max(.02,radius(v));return[Math.cos(q)*r,Math.sin(q)*r]};
  const loop=(g,v)=>{g.beginPath();if(a.p.form==='row'){const W=Math.min(a.w,1.8)*.95;g.moveTo(-W,rowY(v));g.lineTo(W,rowY(v))}else g.arc(0,0,Math.max(.01,radius(v)),0,TAU);g.stroke()};
  return {
  step(dt){sync();spin+=dt*.025;for(const s of S)s.age+=dt;made+=dt*a.p.fresh;while(made>=1){made--;const i=lo.i=((lo.i??-1)+1)%S.length;turn[i]++;S[i]={x:draw1(i,turn[i]),age:0}}},
  handles(){const p=a.p;return[p.form==='row'?{id:'h',x:-Math.min(a.w,1.8)*.8,y:rowY(p.h0),move:(x,y)=>a.set('h0',clamp(M-y/K/1.25,35,65))}:{id:'h',x:-Math.max(.02,radius(p.h0))*Math.SQRT1_2,y:Math.max(.02,radius(p.h0))*Math.SQRT1_2,move:(x,y)=>a.set('h0',clamp((Math.hypot(x,y)-R0)/K+M,35,65))}]},
  facts(){sync();const p=a.p,I=S.map(s=>interval(s.x,p));return{hit:I.filter(v=>has(v,M)).length,rej:S.filter(s=>reject(s.x,p)).length,x:S[lo.i??0].x,N:S.length}},
  draw(g,t){sync();const p=a.p,N=S.length,row=p.form==='row',wid=clamp((row?2*Math.min(a.w,1.8):TAU*R0)/N*.42,a.l*1.2,.022)*a.e.ray;g.globalCompositeOperation='lighter';g.lineCap='round';
   if(a.e.link>.01){g.lineWidth=a.l*.8;for(let k=0;k<2;k++){g.strokeStyle=css(a.k(k),a.e.link*.8);g.beginPath();for(let i=0;i<=N;i++){if(row&&i===N)break;const q=pos(i%N,S[i%N].x);i?g.lineTo(...q):g.moveTo(...q)}g.stroke();if(row)break}
    // 7本おきにも結んで、星座のような網にする
    if(!row){g.strokeStyle=css(a.k(1),a.e.link*.5);g.beginPath();const J=Math.max(3,Math.round(N*.31));for(let i=0;i<N;i++){g.moveTo(...pos(i,S[i].x));g.lineTo(...pos((i+J)%N,S[(i+J)%N].x))}g.stroke()}}
   S.forEach((s,i)=>{const I=interval(s.x,p),ok=p.judge==='true'?has(I,M):!reject(s.x,p),born=easeOut(clamp(s.age/.9)),fl=Math.exp(-s.age*1.8),A=pos(i,mix(s.x,I[0],born)),B=pos(i,mix(s.x,I[1],born)),C=pos(i,s.x),w=.5+.5*Math.sin(i*.35-t*.8),c=ok?blend(a.k(0),a.k(1),w):a.k(2);
    // ふくまないものは、色だけでなく破線と大きな星でも分かるようにする
    if(!ok)g.setLineDash([wid*2.2,wid*2.4]);for(const [m,al] of[[2.4,.16],[1,.55]]){g.lineWidth=wid*m;const G=g.createLinearGradient(...A,...B);G.addColorStop(0,css(c,.1));G.addColorStop(.5,css(c,clamp(al*(ok?.75+.35*w:1.3)+fl*.2)));G.addColorStop(1,css(c,.1));g.strokeStyle=G;g.beginPath();g.moveTo(...A);g.lineTo(...B);g.stroke()}g.setLineDash([]);
    g.strokeStyle=css(c,.9);g.lineWidth=a.l;for(const E of[A,B]){const e=row?[1,0]:[-E[1],E[0]].map(v=>v/(Math.hypot(...E)||1)),u=wid*.9;g.beginPath();g.moveTo(E[0]-e[0]*u,E[1]-e[1]*u);g.lineTo(E[0]+e[0]*u,E[1]+e[1]*u);g.stroke()}
    glow(ok?a.k(3):c)(g,...C,(ok?.02:.042)+fl*.03,ok?.85:1)});
   g.strokeStyle=css(a.k(3),.85);g.lineWidth=a.l*1.7;loop(g,M);g.strokeStyle=css([255,255,255],.55);g.lineWidth=a.l*1.3;g.setLineDash([.018,.022]);loop(g,p.h0);g.setLineDash([])},
  guide(g,label){const p=a.p;if(p.form==='row'){const W=Math.min(a.w,1.8)*.88;label('m',W,rowY(M)-.06,'m=50');if(Math.abs(p.h0-M)>1.5)label('h',W,rowY(p.h0)-.06,`m_0=${num(p.h0)}`)}else{g.strokeStyle='#fff';g.lineWidth=1.4*a.g;g.beginPath();g.moveTo(0,.12);g.lineTo(0,radius(M));g.stroke();label('m',0,.06,'m=50');if(Math.abs(p.h0-M)>2)label('h',0,-Math.max(.05,radius(p.h0))-.05,`m_0=${num(p.h0)}`)}}
 }},
 learn:{live:true,
  about:'実線の輪が真の母平均 $m=50$、点線の輪が仮説の値 $m_0$ です。1本の光線が1回の標本調査で、中の星が標本平均、光線の両はしが信頼区間の両はしです。母標準偏差は $\\sigma=10$ と分かっているとします。',
  tex(p,f){const z=Z[p.level],h=z*SD/Math.sqrt(p.n),o=[{note:`母平均 m に対する信頼度 ${p.level}% の信頼区間`,tex:`\\bar X-${num(z,3)}\\cdot\\dfrac{\\sigma}{\\sqrt n}\\leqq m\\leqq \\bar X+${num(z,3)}\\cdot\\dfrac{\\sigma}{\\sqrt n}`},{note:'区間の幅',tex:`2\\times ${num(z,3)}\\times\\dfrac{10}{\\sqrt{${p.n}}}\\fallingdotseq ${num(2*h)}`}];
   if(f.N){const I=interval(f.x,p);o.push({note:'いちばん新しい標本の区間',tex:`${num(I[0])}\\leqq m\\leqq ${num(I[1])}`},{note:'いま画面にある区間のうち、m = 50 をふくむもの',tex:`\\dfrac{${f.hit}}{${f.N}}\\fallingdotseq ${num(f.hit/f.N*100,1)}\\%`},{note:`仮説「m = ${num(p.h0)}」を有意水準 ${100-p.level}% で両側検定し、棄却したもの`,tex:`\\dfrac{${f.rej}}{${f.N}}\\fallingdotseq ${num(f.rej/f.N*100,1)}\\%`})}
   o.push({note:'棄却する条件（区間が仮説の値をふくまないことと同じ）',tex:`\\left|\\dfrac{\\bar X-${num(p.h0)}}{10/\\sqrt{${p.n}}}\\right|>${num(z,3)}`});return o},
  table:p=>({head:['$n$','区間の幅'],rows:[5,10,20,50,100,200].map(n=>[n,num(2*Z[p.level]*SD/Math.sqrt(n))])}),
  ask:['標本の大きさを4倍にすると、区間の幅は何倍になりますか。','信頼度を上げると、幅とふくむ割合はそれぞれどうなりますか。','仮説の値を 50 にした時も、少しだけ棄却されます。その割合は何と関係がありますか。'],
  more:()=>[{note:'「信頼度95%」は、標本を何度も取り直して区間を作ると、そのうち約95%が m をふくむという意味です。できあがった1本の区間に m が入る確率が95%、という意味ではありません。'}],moreTitle:'まちがえやすい所',
 },
 check(){const p={n:25,level:'95',h0:53},I=interval(51,p);let same=true;for(let x=40;x<60;x+=.37)same&&=reject(x,p)===!has(interval(x,p),p.h0);return[['区間の幅',Math.abs(I[1]-I[0]-7.84)<1e-9],['棄却と区間が対応',same],['4倍で幅は半分',Math.abs((interval(0,{...p,n:100})[1])*2-interval(0,p)[1])<1e-9]]}
}};
