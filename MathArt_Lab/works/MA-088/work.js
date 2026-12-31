// 人流のキャンバス：架空の来場者が、入口から近い出口へ歩く。混みぐあいで歩く速さが変わり、出口は1人ずつしか通れない
export default ({TAU,PI,clamp,mix,num,signed,css,glow,mod,smooth,noise})=>{
 // 直線近似（最小二乗法）と相関係数
 const fit=q=>{const n=q.length;if(n<3)return null;let x=0,y=0,a=0,b=0,c=0;for(const [u,v] of q){x+=u;y+=v}x/=n;y/=n;for(const [u,v] of q){a+=(u-x)**2;b+=(u-x)*(v-y);c+=(v-y)**2}return a<1e-9?null:{k:b/a,m:y-b/a*x,r:c<1e-12?0:b/Math.sqrt(a*c),x,y}};
 const LEN=20,CAP=1.4; // 部屋の長さ20m、出口1つが通せる人数（人/秒）
 const clean=v=>Array.isArray(v)&&v.length<=8&&v.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))?v.map(q=>[+clamp(q[0],-.8,.8).toFixed(3),+clamp(q[1],-.95,.95).toFixed(3)]):undefined;
 return {
 hint:'柱をつまんで動かすと、人の流れが変わります',colors:['#3aa0ff','#2de2c5','#ffd28a','#ff6fb5','#8a6bff'],glow:.75,still:4,
 params:[
  {k:'rate',ja:'来場する人数',unit:'人/分',min:20,max:600,step:10,v:240,main:true,nice:[160,420]},
  {k:'gate',ja:'出口の数',min:1,max:6,v:3,main:true,nice:[2,5]},
  {k:'speed',ja:'歩く速さ',unit:'m/秒',min:.4,max:2,step:.1,v:1.2,main:true,nice:[.8,1.6]},
  {k:'choose',ja:'出口の選び方',type:'pick',opts:[['near','近い所'],['even','順番に分ける'],['short','すいている所']],v:'near',main:true},
  {k:'trail',ja:'光の尾の長さ',min:4,max:40,v:24,nice:[14,36]},
  {k:'size',ja:'人の光の大きさ',min:.5,max:2.5,step:.1,v:1,nice:[.7,1.6]},
  {k:'heat',ja:'混んでいる所を照らす',min:0,max:1,step:.05,v:.6},
  {k:'pil',ja:'柱',type:'data',v:[[-.25,-.34],[-.25,.34],[.22,0]],clean},
  {k:'add',ja:'柱をふやす',type:'action',main:true,run:a=>{const q=a.p.pil;if(q.length<8)a.set('pil',[...q,[-.45+.3*(q.length%4),(q.length%3-1)*.5]],true)}},
  {k:'clear',ja:'柱をなくす',type:'action',main:true,run:a=>a.set('pil',[],true)},
 ],
 presets:[
  {ja:'一つの出口',p:{gate:1,rate:300,trail:32},colors:['#ff8a3c','#ff4d3d','#ffc861','#ff5fa2','#fff1c9']},
  {ja:'六つの流れ',p:{gate:6,rate:460,choose:'even',trail:36,pil:[]},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'柱の庭',p:{gate:4,rate:360,pil:[[-.5,-.5],[-.5,.05],[-.5,.55],[0,-.28],[0,.3],[.45,-.55],[.45,0],[.45,.55]]},colors:['#b48cff','#ff8fd8','#66e0ff','#e6d4ff','#7f8cff']},
  {ja:'ゆっくり歩く夜',p:{speed:.6,gate:2,rate:200,trail:16,size:1.7},colors:['#ffd773','#8fb7c9','#ffb347','#fff1c9','#e08b3a']}],
 create(a){let P=[],due=0,id=0,open=[],R=a.random('people'),log=new Map,data=[],clock=0,cond='',ready=false;const MAX=360;
  // 部屋の座標：s は入口(-1)から出口(+1)、c は横（-1〜1）。縦長の画面では上から下へ流す
  const box=()=>{const v=a.h>a.w;return{v,L:(v?a.h:a.w)*.9,B:(v?a.w:a.h)*.84}},scr=(s,c)=>{const {v,L,B}=box();return v?[c*B,s*L]:[s*L,c*B]},inv=(x,y)=>{const {v,L,B}=box();return v?[y/L,x/B]:[x/L,y/B]};
  const gates=()=>Array.from({length:a.p.gate},(_,i)=>(i+.5)/a.p.gate*2-1);
  const enter=()=>{const G=gates(),c=clamp(R.normal()*.42,-.92,.92);let g=0;if(a.p.choose==='even')g=id%G.length;else{let best=1e9;G.forEach((q,i)=>{const w=Math.abs(q-c)+(a.p.choose==='short'?P.filter(m=>m.g===i).length*.09:0);if(w<best){best=w;g=i}})}
   P.push({s:-1,c,g,vs:0,vc:0,t0:clock,n0:P.length,h:[],i:id++,o:R.range(-.5,.5),k:R.range(.8,1.2),d:0})};
  const sim=dt=>{const p=a.p,asp=box().B/box().L,U=2/LEN,G=gates(),key=[p.rate,p.gate,p.speed,p.choose,JSON.stringify(p.pil)].join();if(key!==cond){cond=key;data=[]}clock+=dt;due+=dt*p.rate/60;while(due>=1){due--;if(P.length<MAX)enter()}open=G.map((_,i)=>Math.min(1,(open[i]??1)+dt*CAP));
   // 近くの人を探すための格子
   const S=.08,map=new Map,k=(x,y)=>Math.floor(x/S)*999+Math.floor(y/S);for(const m of P){m.y=m.c*asp;const q=k(m.s,m.y);map.has(q)?map.get(q).push(m):map.set(q,[m])}
   for(const m of P){const gy=(G[m.g]+(1-smooth(.2,.95,m.s))*(m.o*1.1+.35*noise(m.i*3.7,clock*.12)))*asp;let x=1.0-m.s,y=gy-m.y;const l=Math.hypot(x,y)||1;x/=l;y/=l;let n=0,rx=0,ry=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of map.get(k(m.s+i*S,m.y+j*S))||[]){if(o===m)continue;const dx=m.s-o.s,dy=m.y-o.y,d=Math.hypot(dx,dy)||1e-4;if(d<S){n++;const f=Math.max(0,1-d/.045);rx+=dx/d*f;ry+=dy/d*f}}
    for(const [ps,pc] of p.pil){const dx=m.s-ps,dy=m.y-pc*asp,d=Math.hypot(dx,dy)||1e-4,f=smooth(.15,.055,d);if(f>0){const side=dx*y-dy*x>0?1:-1;rx+=dx/d*f*.9;ry+=dy/d*f*.9;rx+=side*y*f*1.3;ry-=side*x*f*1.3}}
    m.d=mix(m.d,n,.1);const v=p.speed*U*m.k*Math.max(.12,1-n/16),e=1-Math.exp(-dt*6);m.vs+=((x+rx*1.3)*v-m.vs)*e;m.vc+=((y+ry*1.3)*v-m.vc)*e}
   for(const m of P){m.s+=m.vs*dt;m.y=clamp(m.y+m.vc*dt,-asp*.98,asp*.98);m.c=m.y/asp;if(m.s>.985){const near=Math.abs(m.c-G[m.g])<.1;if(near&&open[m.g]>=1){open[m.g]=0;m.out=1;const w=clock-m.t0;data.push([m.n0,w]);if(data.length>160)data.shift()}else{m.s=.985;m.vs=0}}if(m.g>=G.length)m.g=G.length-1}
   P=P.filter(m=>!m.out);if(data.length>=20){const me=data.slice(-60);log.set(p.gate,{w:me.reduce((s,q)=>s+q[1],0)/me.length,n:P.length,rate:p.rate,speed:p.speed})}};
  const keep=()=>{for(const m of P){m.h.unshift(m.s,m.c);if(m.h.length>a.p.trail*2+2)m.h.length=a.p.trail*2+2}};
  // はじめから人が流れているように、先に少し進めておく
  const warm=()=>{ready=true;for(let i=0;i<(a.small?150:260);i++){sim(.1);if(i%2===0)keep()}};let tick=0;
  return {
  step(dt){if(!ready)warm();const d=Math.min(dt,.1)*2.6;sim(d);if((tick+=dt)>.045){tick=0;keep()}},
  handles(){return a.p.pil.map(([s,c],i)=>{const [x,y]=scr(s,c);return{id:i,x,y,move(X,Y){const q=a.p.pil.map(v=>[...v]);if(!q[i])return;q[i]=inv(X,Y);a.set('pil',clean(q))}}})},
  down(x,y){const [s,c]=inv(x,y);if(Math.abs(s)<1&&Math.abs(c)<1)for(const m of P){const d=Math.hypot(m.s-s,m.c-c);if(d<.35){m.vs+=(m.s-s)/d*.5*(1-d/.35);m.vc+=(m.c-c)/d*.5*(1-d/.35)}}},
  facts(){return{n:P.length,mean:P.length?P.reduce((s,m)=>s+m.d,0)/P.length:0,fit:fit(data),count:data.length,log:[...log].sort((x,y)=>x[0]-y[0]),full:P.length>=MAX}},
  draw(g,t){if(!ready)warm();const G=gates(),p=a.p,{v,L,B}=box();g.globalCompositeOperation='lighter';
   // 床の光：出口からの等距離線
   G.forEach((c,i)=>{const [x,y]=scr(1,c),C=a.k(i);for(let j=1;j<9;j++){const r=j*.13+mod(-t*.04,.13);g.strokeStyle=css(C,.13*(1-r/1.25));g.lineWidth=a.l*.8;g.beginPath();const q=v?-PI/2:PI;g.arc(x,y,r,q-PI*.5,q+PI*.5);g.stroke()}glow(C)(g,x,y,.13+.02*Math.sin(t*2+i),.9)});
   if(a.e.heat>.01)for(const m of P)if(m.d>2.5){const [x,y]=scr(m.s,m.c);glow(a.k(3))(g,x,y,.05+.012*Math.min(m.d,9),a.e.heat*clamp((m.d-2.5)/9)*.16)}
   for(const m of P){const h=m.h,n=h.length/2,C=a.k(m.g);if(n<3)continue;const [x,y]=scr(m.s,m.c);for(let b=0;b<3;b++){const i0=Math.floor(b*n/3),i1=Math.min(n-1,Math.floor((b+1)*n/3));g.strokeStyle=css(C,[.62,.34,.13][b]);g.lineWidth=a.l*a.e.size*[2.1,1.5,1][b];g.beginPath();b?g.moveTo(...scr(h[i0*2],h[i0*2+1])):g.moveTo(x,y);for(let i=i0+(b?1:0);i<=i1;i++)g.lineTo(...scr(h[i*2],h[i*2+1]));g.stroke()}glow(C)(g,x,y,.021*a.e.size,1)}
   for(const [s,c] of p.pil){const [x,y]=scr(s,c),r=.052*L*.9;g.globalCompositeOperation='destination-out';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.globalCompositeOperation='lighter';for(let j=0;j<4;j++){g.strokeStyle=css(a.k(4),.75-j*.16);g.lineWidth=a.l*1.3;g.beginPath();g.arc(x,y,r*(1-j*.23),0,TAU);g.stroke()}}},
  guide(g,label){ // 散布図：入った時に中にいた人数 → 出るまでの時間
   const W=Math.min(.72,a.w*.7),H=.5,x0=-a.w+.16,y0=a.h-.16;g.fillStyle='rgba(0,0,0,.78)';g.fillRect(x0-.1,y0-H-.1,W+.2,H+.2);g.strokeStyle='#fff';g.lineWidth=1.4*a.g;g.beginPath();g.moveTo(x0,y0-H);g.lineTo(x0,y0);g.lineTo(x0+W,y0);g.stroke();label('x',x0+W-.05,y0+.05,'x\\text{ 人}');label('y',x0+.09,y0-H-.03,'y\\text{ 秒}');if(!data.length)return;const mx=Math.max(20,...data.map(q=>q[0]))*1.1,my=Math.max(10,...data.map(q=>q[1]))*1.1;g.fillStyle=css(a.k(1));for(const [u,w] of data){g.beginPath();g.arc(x0+u/mx*W,y0-w/my*H,2.4*a.g,0,TAU);g.fill()}
   const f=fit(data);if(f){const u0=Math.min(...data.map(q=>q[0])),u1=Math.max(...data.map(q=>q[0])),Y=u=>y0-clamp((f.k*u+f.m)/my,0,1)*H;g.strokeStyle=css(a.k(2));g.lineWidth=2.2*a.g;g.beginPath();g.moveTo(x0+u0/mx*W,Y(u0));g.lineTo(x0+u1/mx*W,Y(u1));g.stroke()}}
 }},
 learn:{live:true,
  about:'架空の会場です。入口から出口まで 20 m、画面の中では 2.6 倍の速さで進みます。まわりに人が多いほど歩く速さが落ち、出口1つを通れるのは1秒に 1.4 人まで、と決めたモデルです。左下は散布図で、$x$ は入った時に中にいた人数、$y$ は出るまでにかかった時間です。',
  tex(p,f){const c=p.gate*CAP*60,o=[{note:'1分間に出られる人数の上限',tex:`${p.gate}\\times 1.4\\times 60=${num(c)}\\ \\text{人}`},{note:p.rate>c?'来る人の方が多いので、列がのび続ける':'来る人数は上限より少ない',tex:`${p.rate}${p.rate>c?'>':'\\leqq'}${num(c)}`}];
   if(f.n!=null){o.push({note:'いま中にいる人数と、1人のまわりにいる人数の平均（混雑指標）',tex:`${f.n}\\ \\text{人},\\quad ${num(f.mean,1)}\\ \\text{人}`});if(f.fit)o.push({note:`散布図（新しい ${f.count} 人）の直線近似と相関係数`,tex:`y=${num(f.fit.k,3)}x${signed(f.fit.m,1)},\\quad r\\fallingdotseq ${num(f.fit.r)}`})}return o},
  table:(p,f)=>({head:['ためした出口の数','来場（人/分）','平均の時間（秒）','中の人数'],rows:f.log?.length?f.log.map(([k,v])=>[k,v.rate,num(v.w,1),v.n]):[['計算中','－','－','－']]}),
  ask:['出口を1つずつ増やして、表の「平均の時間」を比べましょう。増やした効果はいつも同じですか。','柱を出口の前に置くと、混雑指標はどう変わりますか。','直線で近似してよいのは、どんな範囲の時ですか。範囲の外でも同じ直線を使えますか。'],
  more:()=>[{note:'中に入れるのは 360 人までです。年れい、荷物、立ち止まる人、とっさの行動などは入っていません。本当の会場の安全の計算には使えません。'}],moreTitle:'このモデルの限界',
 },
 check(){const f=fit([[0,1],[1,3],[2,5],[3,7]]),h=fit([[0,0],[1,2],[2,1]]);return[['直線の上の点',Math.abs(f.k-2)<1e-9&&Math.abs(f.m-1)<1e-9&&Math.abs(f.r-1)<1e-9],['最小二乗',Math.abs(h.k-.5)<1e-9&&Math.abs(h.m-.5)<1e-9&&Math.abs(h.r-.5)<1e-9],['柱は8本まで',clean(Array(9).fill([0,0]))===undefined]]}
}};
