// 対称な動きと、その壊れ方の計算。画面には触らない
// nodes: [{id,x,y,pair,side}] side:-1=左 +1=右 0=軸の上・相手なし。links: [[i,j],…]（番号）
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/Math.max(1e-6,b-a));return t*t*(3-2*t)};
const rng=seed=>{let a=(seed*2654435761)>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}};
const gauss=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(TAU*r());
export const STEPS=240;
// 1本の中で、対称がどれだけ壊れているか（0=対称、1=壊れている）。始まりと終わりは必ずつながる
export function drive(s,p){
 if(s.story==='sym')return 0;if(s.story==='broken')return smooth(0,.05,p)*(1-smooth(.95,1,p));
 if(s.story==='sync')return smooth(0,.06,p)*(1-smooth(s.t0,Math.max(s.t0+.05,s.t1),p));
 return smooth(s.t0,s.t0+s.fade,p)*(1-smooth(Math.max(s.t0+s.fade,s.t1-s.fade),s.t1,p));
}
// ほころびの出発点からの、つながりの上での距離（0〜1）
export function spread(nodes,links,start){
 const near=nodes.map(()=>[]);for(const [a,b] of links){near[a].push(b);near[b].push(a)}
 const d=nodes.map(()=>Infinity),q=[start];d[start]=0;while(q.length){const a=q.shift();for(const b of near[a])if(d[b]===Infinity){d[b]=d[a]+1;q.push(b)}}
 // つながっていない所は、画面の上の距離で続ける
 const m=Math.max(1,...d.filter(Number.isFinite)),o=nodes[start];return d.map((v,i)=>Number.isFinite(v)?v/m:clamp(Math.hypot(nodes[i].x-o.x,nodes[i].y-o.y)));
}
export function simulate(nodes,links,s){
 const n=nodes.length,r=rng(s.seed*7+3),idx=new Map(nodes.map((q,i)=>[q.id,i])),pair=nodes.map(q=>q.pair&&idx.has(q.pair)?idx.get(q.pair):-1),near=nodes.map(()=>[]);for(const [a,b] of links){near[a].push(b);near[b].push(a)}
 const open=nodes.map((_,i)=>i).filter(i=>nodes[i].open),pool=open.length?open:nodes.map((_,i)=>i),start=n?pool[Math.floor(r()*pool.length)]:0,far=n?spread(nodes,links,start):[];
 const om=nodes.map(()=>gauss(r)),ph=nodes.map((q,i)=>s.story==='sync'?(r()*2-1)*Math.PI*s.drift:0),lean=nodes.map(()=>0),sg=nodes.map(()=>0);
 // 対ごとの傾く向き。対の左右で必ず反対になる。相手がいない所は傾けない
 for(let i=0;i<n;i++){const j=pair[i];if(j>i){sg[i]=r()<.5?-1:1;sg[j]=-sg[i]}else if(j<0&&s.lone==='own')sg[i]=r()<.5?-1:1}
 for(let i=0;i<n;i++)lean[i]=.02*sg[i];
 const P=new Float32Array((STEPS+1)*n),D=new Float32Array((STEPS+1)*n),SUB=4,dt=1/(STEPS*SUB),sleep=nodes.map((q,i)=>pair[i]<0&&s.lone==='still'),same=nodes.map((q,i)=>pair[i]===i||(pair[i]<0&&s.lone!=='own'));
 for(let k=0;k<=STEPS;k++){
  for(let i=0;i<n;i++){P[k*n+i]=ph[i];D[k*n+i]=lean[i]}
  for(let u=0;u<SUB;u++){const p=(k+u/SUB)/STEPS,np=new Float64Array(n),nl=new Float64Array(n);
   for(let i=0;i<n;i++){const g=s.wake>0?drive(s,p)*smooth(0,.12,p-s.t0-far[i]*s.wake+(s.story==='broken'?s.t0:0)):drive(s,p),sync=s.story==='sync';let a=0,b=0;for(const j of near[i]){a+=Math.sin(ph[j]-ph[i]);b+=lean[j]-lean[i]}const m=Math.max(1,near[i].length),j=pair[i];
    const K=s.couple*(sync?smooth(0,.35,p)*1.6:1);let w=(same[i]?0:om[i]*s.drift*7*(sync?1-smooth(0,.4,p):g))+K*22*a/m;if(j>=0&&j!==i)w+=s.bind*22*Math.sin(ph[j]-ph[i]);if(sync)w-=ph[i]*26*smooth(s.t0*.4,s.t1,p)*Math.max(.15,s.couple);
    np[i]=ph[i]+w*dt;const mu=g>.02?s.mu*g:-.8;nl[i]=clamp(lean[i]+(26*(mu*lean[i]-lean[i]**3+.02*sg[i]*g)+(s.flow*12*b/m))*dt,-1.5,1.5)}
   for(let i=0;i<n;i++){ph[i]=np[i];lean[i]=nl[i]}}
 }
 return {P,D,far,start,n,pair,same,sleep,at(a,i,p){const q=clamp(p)*STEPS,k=Math.min(STEPS-1,Math.floor(q)),t=q-k;return a[k*n+i]*(1-t)+a[(k+1)*n+i]*t}};
}
export const WAVES={sine:x=>Math.sin(x),pulse:x=>2*Math.pow(.5+.5*Math.cos(x-Math.PI/2),6)-1,step:x=>clamp(Math.sin(x)*4,-1,1),saw:x=>{const u=((x/TAU)%1+1)%1;return u<.12?-1+2*u/.12:1-2*(u-.12)/.88},bounce:x=>1-2*Math.abs(Math.cos(x/2+Math.PI/4))};
// 領域iの、今の値。v:-1〜1（動き）、d:左右の差（0〜1）
export function value(S,nodes,i,p,s,rank){
 const q=nodes[i],w=WAVES[s.wave]||WAVES.sine,right=q.side>0?1:0;if(S.sleep[i])return {v:s.wave==='pulse'?-1:0,d:0};
 // 終わりに近づくと、ずれを対称な動きへ引き戻す
 const end=s.story==='broken'?1:s.t1,back=s.story==='sym'?0:1-smooth(end-Math.max(.1,s.fade),end,p),raw=S.at(S.P,i,p),home=Math.round(raw/TAU)*TAU,dp=(home+(raw-home)*back)*(s.story==='sync'?smooth(0,.05,p):1),dl=S.at(S.D,i,p)*back*smooth(0,.03,p);
 const th=TAU*(s.cycles*p-rank*s.lag)-right*s.delay*TAU;let v=w(th+dp);
 if(s.trade>0&&q.side){const a=.5+.5*Math.cos(TAU*p*s.tradeN+(right?Math.PI:0));v=v*(1-s.trade+s.trade*Math.sqrt(a))-(s.wave==='sine'?0:s.trade*(1-Math.sqrt(a)))}
 const m=clamp(Math.abs(dl)/Math.sqrt(Math.max(.05,s.mu)));v=v*(1-.75*m)+Math.sign(dl)*m*s.leanAmt;
 return {v:clamp(v,-1.25,1.25),d:clamp(Math.max(m,Math.abs(Math.sin(dp/2))*1.2,q.side&&Math.min(s.delay,1-s.delay)>.01?1:0,s.trade*Math.abs(Math.cos(TAU*p*s.tradeN))*(q.side?1:0)))};
}
