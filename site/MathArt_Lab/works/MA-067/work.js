// 偶然のギャラリー：「当たる確率は p」という仮説のもとで n 回ためした結果を、1つの小さな作品にしてたくさん並べる
export default ({TAU,PI,GOLD,clamp,mix,ease,num,css,blend,glow,frac})=>{
 const pmf=(n,p)=>{const o=[];let l=0;for(let k=0;k<=n;k++){if(k)l+=Math.log((n-k+1)/k);o.push(p<=0?+(k===0):p>=1?+(k===n):Math.exp(l+k*Math.log(p)+(n-k)*Math.log(1-p)))}return o};
 const tail=(n,p,k,side)=>{const m=pmf(n,p);return side==='up'?m.slice(k).reduce((s,x)=>s+x,0):m.slice(0,k+1).reduce((s,x)=>s+x,0)};
 const rare=(x,k,side)=>side==='up'?x>=k:x<=k;
 return {
 hint:'押すと、同じ仕組みから新しい作品が生まれます',colors:['#3aa0ff','#8a6bff','#2de2c5','#ff6fb5','#ffc861'],glow:.55,still:5,
 params:[
  {k:'p',ja:'仮説：1回で光る確率',tex:'p',min:.05,max:.95,step:.01,v:.5,main:true,nice:[.2,.8]},
  {k:'n',ja:'1つの作品でためす回数',tex:'n',min:4,max:60,v:24,main:true,nice:[12,44]},
  {k:'k',ja:'観測された、光った回数',tex:'k',min:0,max:60,v:17,main:true},
  {k:'side',ja:'めずらしさの向き',type:'pick',opts:[['up','k 回以上'],['down','k 回以下']],v:'up',main:true},
  {k:'m',ja:'並べる作品の数',min:20,max:400,step:10,v:180,main:true,nice:[100,300]},
  {k:'view',ja:'並べ方',type:'pick',opts:[['wall','壁'],['hill','山']],v:'wall',main:true},
  {k:'dim',ja:'めずらしくない作品の明るさ',min:.1,max:1,step:.05,v:.8},
  {k:'gen',ja:'何回めの生成',min:1,max:999,v:1,fixed:true},
  {k:'again',ja:'作り直す',type:'action',main:true,run:a=>a.set('gen',a.p.gen%999+1,true)},
 ],
 fix(p){p.k=Math.min(p.k,p.n)},
 presets:[
  {ja:'偶然の山',p:{view:'hill',m:320,n:20,k:15}},
  {ja:'まれな金色',p:{p:.2,n:40,k:14,m:260,dim:.6},colors:['#5b5bff','#2b7bff','#0fd4ff','#b6f5ff','#ffd773']},
  {ja:'大きな花',p:{n:60,m:40,k:37,dim:.7},colors:['#ff5d8f','#ff9a76','#c79bff','#7cc8ff','#ffd98a']},
  {ja:'少なすぎる日',p:{side:'down',p:.6,n:30,k:11,m:220},colors:['#4be38a','#23c4a7','#5aa9ff','#b7f06a','#ff8a3c']}],
 create(a){let key='',X=[],atlas=null,cells=0,C=128,cols=1,born=0,shape=0;
  // m個の作品と、観測された作品を1枚の絵に描いておく（毎コマはその絵を並べるだけ）
  const build=()=>{const p=a.p,sig=[p.p,p.n,p.k,p.m,p.gen,a.seed,p.side,a.small,...[0,1,2,3,4].map(i=>a.k(i).join())].join('|');if(sig===key)return;const fresh=key.split('|').slice(0,6).join()!==sig.split('|').slice(0,6).join();key=sig;if(fresh)born=0;
   const m=p.m;X=Array.from({length:m},(_,i)=>{const R=a.random(`g${p.gen}:${i}`),h=Array.from({length:p.n},()=>R()<p.p);return{h,x:h.filter(Boolean).length,z:R(),q:R()*TAU}});
   const R=a.random('seen'),ord=Array.from({length:p.n},(_,i)=>i).sort((x,y)=>((x*7919+a.seed)%9973)-((y*7919+a.seed)%9973)),seen=Array(p.n).fill(false);ord.slice(0,p.k).forEach(i=>seen[i]=true);
   C=a.small?72:m>150?112:176;cols=Math.ceil(Math.sqrt(m));atlas||=document.createElement('canvas');atlas.width=cols*C;atlas.height=Math.ceil(m/cols)*C;const g=atlas.getContext('2d');X.forEach((w,i)=>one(g,(i%cols+.5)*C,(Math.floor(i/cols)+.5)*C,C*.46,w.h,w.q,rare(w.x,p.k,p.side),0,1,w.x/p.n));X.seen=seen};
  const one=(g,cx,cy,R,h,q0,hot,t=0,al=1,rate=.5)=>{const n=h.length,s=R/Math.sqrt(n),W=[255,255,255];g.save();g.globalCompositeOperation='lighter';let j=0;for(let i=0;i<n;i++){const r=R*.93*Math.sqrt((i+.5)/n),q=i*GOLD+q0,x=cx+Math.cos(q)*r,y=cy+Math.sin(q)*r,c=hot?blend(a.k(4),a.k(3),i/n*.5):blend(a.line(clamp((rate-a.p.p)*1.8+.34,0,.72)),a.k(i%3),.35*i/n);
    if(h[i]){glow(c)(g,x,y,s*2,al*(.85+.15*Math.sin(t*1.7+i)));g.strokeStyle=css(blend(c,W,.4),.6*al);g.lineWidth=R*.03;g.beginPath();g.moveTo(cx,cy);g.quadraticCurveTo(cx+Math.cos(q+.6)*r*.6,cy+Math.sin(q+.6)*r*.6,x,y);g.stroke();j++}
    else{g.strokeStyle=css(c,.55*al);g.lineWidth=R*.02;g.beginPath();g.arc(x,y,s*.3,0,TAU);g.stroke()}}g.restore()};
  // 作品の置き場所。壁：まん中に観測作品、まわりに並べる／山：光った回数ごとに積む
  const place=()=>{const p=a.p,m=X.length,big=Math.min(a.w,a.h)*.34;let s=Math.sqrt(4*a.w*a.h/(m+1))*1.0,wall=[];for(;;){wall=[];const c=Math.floor(2*a.w/s),r=Math.floor(2*a.h/s);for(let j=0;j<r;j++)for(let i=0;i<c;i++){const x=(i-(c-1)/2)*s,y=(j-(r-1)/2)*s;if(Math.hypot(x,y)>big+s*.62)wall.push([x,y])}if(wall.length>=m)break;s*=.97}
   wall.sort((u,v)=>Math.hypot(...u)-Math.hypot(...v));const num=Array(p.n+1).fill(0);for(const w of X)num[w.x]++;const top=Math.max(...num,1),lo=X.reduce((v,w)=>Math.min(v,w.x),p.k),hi=X.reduce((v,w)=>Math.max(v,w.x),p.k),dx=2*a.w*.92/(hi-lo+1),dy=Math.min(dx,a.h*1.5/top),fl=a.h*.8,at=Array(p.n+1).fill(0),cx=x=>(x-(lo+hi)/2)*dx;return{s,big,wall,dx,dy,fl,cx,hill:X.map(w=>[cx(w.x),fl-(at[w.x]+++.5)*dy]),hs:Math.min(dx*1.05,Math.max(dy,dx*.42)*1.25)}};
  return {
  facts(){build();const h=X.filter(w=>rare(w.x,a.p.k,a.p.side)).length;return{hit:h,m:X.length}},
  replay(){born=0},
  down(){a.set('gen',a.p.gen%999+1)},
  step(dt){build();born+=dt;shape+=((a.p.view==='hill'?1:0)-shape)*(1-Math.exp(-(a.real||dt)*3))},
  draw(g,t){build();const p=a.p,L=place(),e=ease(shape),m=X.length;g.globalCompositeOperation='lighter';g.imageSmoothingQuality='high';
   X.forEach((w,i)=>{const [x0,y0]=L.wall[i],[x1,y1]=L.hill[i],x=mix(x0,x1,e),y=mix(y0,y1,e),hot=rare(w.x,p.k,p.side),on=ease(clamp(born*1.6-Math.hypot(x0,y0)*.9)),pu=.5+.5*Math.sin(t*.9-Math.hypot(x0,y0)*3+w.z),s=mix(L.s*.97,L.hs,e)*(.6+.4*on)*(hot?1.06:1);if(on<.01)return;
    if(hot)glow(a.k(4))(g,x,y,s*(.95+.12*pu),.3*on);g.globalAlpha=on*(hot?1:p.dim*(.65+.35*pu));g.save();g.translate(x,y);g.rotate(t*.06*(i%2?1:-1)*(1-e));g.drawImage(atlas,(i%cols)*C,Math.floor(i/cols)*C,C,C,-s/2,-s/2,s,s);g.restore();g.globalAlpha=1});
   // 観測された作品
   const R=mix(L.big*.86,L.big*.5,e),x=mix(0,clamp(L.cx(p.k),-a.w+R,a.w-R),e),y=mix(0,-a.h*.93+R,e);glow(a.k(3))(g,x,y,R*1.7,.2);one(g,x,y,R*.92,X.seen,t*.05,true,t);g.strokeStyle=css(blend(a.k(4),[255,255,255],.5),.8);g.lineWidth=a.l*1.4;g.beginPath();g.arc(x,y,R,0,TAU);g.stroke();
   if(e>.3){const bx=L.cx(p.k)+(p.side==='up'?-.5:.5)*L.dx;g.strokeStyle=css([255,255,255],e*.5);g.setLineDash([.015,.02]);g.beginPath();g.moveTo(bx,-a.h*.6);g.lineTo(bx,L.fl);g.stroke();g.setLineDash([])}},
  guide(g,label){const p=a.p,L=place();if(a.p.view==='hill'){const q=pmf(p.n,p.p),m=X.length;g.strokeStyle='#fff';g.lineWidth=2*a.g;g.beginPath();let f=true;for(let k=0;k<=p.n;k++){const x=L.cx(k);if(Math.abs(x)>a.w)continue;const y=L.fl-q[k]*m*L.dy;f?g.moveTo(x,y):g.lineTo(x,y);f=false;if(L.dx>.09||k%5===0)label('k'+k,x,L.fl+.08,`${k}`,{color:k===p.k?'#ffd27a':'#fff'})}g.stroke()}
   else{g.fillStyle='rgba(0,0,0,.65)';g.beginPath();g.arc(0,L.big+.02,.15,0,TAU);g.fill();label('k',0,L.big+.02,`k=${p.k}`,{color:'#ffd27a',size:1.2})}}
 }},
 learn:{live:true,
  about:'大きな作品が、観測された結果です。まわりの小さな作品は「光る確率は $p$」という仮説が正しい時に、偶然できる結果です。金色は、観測された結果と同じか、もっとめずらしい作品です。',
  tex(p,f){const P=tail(p.n,p.p,p.k,p.side),s=p.side==='up'?'\\geqq':'\\leqq',o=[{note:'仮説',tex:`p=${num(p.p)},\\quad n=${p.n}`}];if(f?.m)o.push({note:'このギャラリーでの割合（相対度数）',tex:`\\dfrac{\\text{金色の作品}}{\\text{全部の作品}}=\\dfrac{${f.hit}}{${f.m}}\\fallingdotseq ${num(f.hit/f.m,3)}`});o.push({note:`仮説のもとで、光る回数が ${p.k} 回${p.side==='up'?'以上':'以下'}になる確率`,tex:`P(X${s}${p.k})\\fallingdotseq ${num(P,4)}`},{note:'基準を 0.05（5%）とすると',tex:P<=.05?`${num(P,4)}\\leqq 0.05\\quad\\text{めずらしい → 仮説を疑う}`:`${num(P,4)}>0.05\\quad\\text{偶然でも起こりうる}`});return o},
  ask:['「作り直す」を何度か押すと、割合はどのくらい変わりますか。','作品の数を増やすと、割合と計算した確率は近づきますか。','めずらしい結果が出た時、「仮説はまちがいだ」と必ず言い切れますか。'],
  more:()=>[{note:'めずらしくない結果が出ても、「仮説が正しい」と示せたわけではありません。疑う理由が足りない、というだけです。'}]
 },
 check(){const q=pmf(30,.3);return[['確率の合計は1',Math.abs(q.reduce((s,x)=>s+x,0)-1)<1e-9],['平均は np',Math.abs(q.reduce((s,x,k)=>s+k*x,0)-9)<1e-9],['コイン10回で9回以上',Math.abs(tail(10,.5,9,'up')-11/1024)<1e-12]]}
}};
