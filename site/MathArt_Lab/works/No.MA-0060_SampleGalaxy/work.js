// 標本の銀河：色のちがう星の集まり（母集団）から一部だけを拾い、輪に色の割合をならべて、全体の割合を推定する
export default ({TAU,PI,clamp,mix,mod,num,ease,easeOut,css,blend,glow,line,random})=>{
 const NAMES=['1つめ','2つめ','3つめ','4つめ'];
 // 割合の重みから、各色の星の数を決める（合計はちょうど N）
 const split=(N,w)=>{const s=w.reduce((a,b)=>a+b,0)||1,o=w.map(v=>Math.floor(N*v/s)),r=w.map((v,i)=>[N*v/s-o[i],i]).sort((a,b)=>b[0]-a[0]);let left=N-o.reduce((a,b)=>a+b,0);for(let i=0;left>0;i++,left--)o[r[i%w.length][1]]++;return o};
 const stars=(p,rd)=>{const c=split(p.N,[p.w1,p.w2,p.w3,p.w4]),cols=c.flatMap((n,i)=>Array(n).fill(i)),L=[];for(let i=0;i<p.N;i++){const arm=i%p.arm,u=Math.pow((i+.5)/p.N,.62),q=arm/p.arm*TAU+u*p.wind*TAU+rd.normal()*(.34-.12*u),r=u*(1+rd.normal()*.05);L.push([Math.cos(q)*r,Math.sin(q)*r,rd(),r])}
  // 色のかたまり方：0ならまぜこぜ、1なら中心から順に色が分かれる
  const key=L.map((s,i)=>[mix(rd(),s[3],p.clump),i]).sort((x,y)=>x[0]-y[0]);key.forEach(([,i],j)=>L[i].push(cols[j]));return L};
 const sample=(p,L,rd)=>{const n=Math.min(p.n,L.length);if(p.way==='all'){const I=L.map((_,i)=>i);for(let i=0;i<n;i++){const j=i+Math.floor(rd()*(I.length-i));[I[i],I[j]]=[I[j],I[i]]}return I.slice(0,n)}const x=p.at[0]+(rd()-.5)*.16,y=p.at[1]+(rd()-.5)*.16;return L.map((s,i)=>[(s[0]-x)**2+(s[1]-y)**2,i]).sort((a,b)=>a[0]-b[0]).slice(0,n).map(v=>v[1])};
 const tally=(L,I)=>{const c=[0,0,0,0];for(const i of I)c[L[i][4]]++;return c};
 return {
 hint:'銀河を押すと、そのまわりだけから標本をとります',colors:['#ffd07a','#ff6f9c','#7f7bff','#3fd8f0'],glow:.7,still:5,
 params:[
  {k:'way',ja:'標本のとり方',type:'pick',opts:[['all','全体から無作為に'],['near','1か所のまわりだけ']],v:'all',main:true},
  {k:'n',ja:'標本の大きさ',tex:'n',min:5,max:400,step:5,v:80,unit:'個',main:true,nice:[30,300]},
  {k:'again',ja:'もう一度とる',type:'action',main:true,run:a=>a.set('set',a.p.set%999+1,true)},
  {k:'N',ja:'母集団の星の数',tex:'N',min:400,max:3000,step:100,v:2000,unit:'個',main:true,nice:[1200,3000]},
  {k:'clump',ja:'色のかたまり方',min:0,max:1,step:.05,v:.7,main:true,nice:[.2,.95]},
  {k:'w1',ja:'1つめの色の割合',min:0,max:10,v:4,main:true},{k:'w2',ja:'2つめの色の割合',min:0,max:10,v:3,main:true},{k:'w3',ja:'3つめの色の割合',min:0,max:10,v:2,main:true},{k:'w4',ja:'4つめの色の割合',min:0,max:10,v:1,main:true},
  {k:'arm',ja:'うでの数',min:1,max:6,v:3,main:true},
  {k:'wind',ja:'巻きの強さ',min:0,max:2,step:.05,v:.7},
  {k:'spin',ja:'回る速さ',min:-2,max:2,step:.1,v:.5},
  {k:'link',ja:'拾った星をつなぐ光',min:0,max:1,step:.05,v:.5},
  {k:'past',ja:'前の標本もならべる',type:'toggle',v:true,main:true},
  {k:'set',ja:'何度めの標本',min:1,max:999,v:9,fixed:true},
  {k:'at',ja:'とる場所',type:'data',v:[.25,.1],clean:v=>Array.isArray(v)&&v.length===2&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1.5)?v:undefined},
 ],
 fix(p){if(!(p.w1+p.w2+p.w3+p.w4))p.w1=1},
 presets:[
  {ja:'かたよった一すくい',p:{way:'near',at:[.55,.25],n:120,clump:.95,arm:2,wind:.9},colors:['#ffe2a0','#ff8a5c','#c86bff','#4a8bff']},
  {ja:'大きな標本',p:{n:400,arm:5,wind:.45,clump:.4,N:3000},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8']},
  {ja:'たった十個',p:{n:10,arm:2,wind:1.2,clump:.8,link:1},colors:['#4be38a','#f6e58d','#23c4a7','#5aa9ff']},
  {ja:'一本うでの渦',p:{arm:1,wind:1.8,clump:1,w1:1,w2:2,w3:3,w4:4,n:150},colors:['#fff1c9','#ffb347','#ff5fa2','#7a5cff']}],
 create(a){let key='',L=[],skey='',I=[],cnt=[0,0,0,0],old=[],age=9,rot=0,held=null;
  const build=()=>{const p=a.p,k=[p.N,p.w1,p.w2,p.w3,p.w4,p.clump,p.arm,p.wind,a.seed].join();if(k!==key){key=k;L=stars(p,a.random('galaxy'))}const s=[k,p.way,p.n,p.set,p.way==='near'?p.at:''].join();if(s!==skey){skey=s;I=sample(p,L,a.random('sample'+p.set));cnt=tally(L,I);age=a.small?9:0;old=[];for(let i=1;i<=8;i++)if(p.set-i>0)old.push(tally(L,sample(p,L,a.random('sample'+(p.set-i)))))}};
  const donut=(g,x,y,r,w,c,al,from=-PI/2,k=1)=>{const n=c.reduce((s,v)=>s+v,0)||1;let q=from;c.forEach((v,i)=>{const d=v/n*TAU*k;if(d>.0001){g.strokeStyle=css(a.k(i),al);g.lineWidth=w;g.beginPath();g.arc(x,y,r,q+Math.min(.012,d*.2),q+d-Math.min(.012,d*.2));g.stroke()}q+=d})};
  const R=()=>Math.min(a.w,a.h)*.7,wide=()=>a.w/a.h>1.25;
  const pick=(x,y)=>{const r=R(),c=Math.cos(-rot),s=Math.sin(-rot),X=(x*c-y*s)/r,Y=(x*s+y*c)/r;if(Math.hypot(X,Y)>1.15)return;a.set('way','near');a.set('at',[+X.toFixed(3),+Y.toFixed(3)])};
  return {
  step(dt){build();age+=dt;rot+=dt*a.p.spin*.1},replay(){age=0},
  down(x,y,id){held=id;pick(x,y)},move(x,y,id){if(held===id)pick(x,y)},up(){held=null},
  facts(){build();return{c:cnt,pop:split(a.p.N,[a.p.w1,a.p.w2,a.p.w3,a.p.w4])}},
  draw(g,t){build();const p=a.p,r=R(),q=easeOut(age/1.6);g.globalCompositeOperation='lighter';g.lineCap='butt';const cs=Math.cos(rot),sn=Math.sin(rot),pos=s=>[(s[0]*cs-s[1]*sn)*r,(s[0]*sn+s[1]*cs)*r];
   // 中心のかがやき
   const G=g.createRadialGradient(0,0,0,0,0,r);G.addColorStop(0,css(blend(a.k(0),[255,255,255],.5),.5));G.addColorStop(.18,css(a.k(0),.2));G.addColorStop(.6,css(a.k(2),.07));G.addColorStop(1,css(a.k(2),0));g.fillStyle=G;g.fillRect(-r,-r,2*r,2*r);
   const chosen=new Uint8Array(L.length);for(const i of I)chosen[i]=1;
   for(let c=0;c<4;c++)for(let b=0;b<3;b++){g.fillStyle=css(blend(a.k(c),[255,255,255],b*.2),[.4,.65,.95][b]);const z=r*[.0045,.0065,.0095][b]*(p.N<1200?1.4:1);g.beginPath();for(let i=0;i<L.length;i++){const s=L[i];if(s[4]!==c||Math.floor(s[2]*3)!==b||chosen[i])continue;const [x,y]=pos(s);g.moveTo(x+z,y);g.arc(x,y,z,0,TAU)}g.fill()}
   for(let i=0;i<Math.min(90,L.length);i++){const s=L[(i*37)%L.length],[x,y]=pos(s);glow(a.k(s[4]))(g,x,y,.03+.025*s[2],.35+.35*Math.sin(t*1.7+i*2))}
   // 拾った星と、輪の上の行き先
   const n=I.length,start=cnt.map((_,i)=>cnt.slice(0,i).reduce((s,v)=>s+v,0)),seen=[0,0,0,0],R1=r*1.2;I.forEach((i,j)=>{const s=L[i],c=s[4],[x,y]=pos(s),f=((start[c]+seen[c]+++.5)/n)*TAU-PI/2,X=Math.cos(f)*R1,Y=Math.sin(f)*R1,C=a.k(c),e=clamp(q*1.5-.5*j/n);if(a.e.link>.01){g.strokeStyle=css(C,a.e.link*clamp(9/Math.sqrt(n)*.35,.1,.6)*e);g.lineWidth=a.l*.9;const mx=(x+X)/2-(Y-y)*.18,my=(y+Y)/2+(X-x)*.18;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx,my,mix(x,X,e),mix(y,Y,e));g.stroke();const w=mod(t*.2+j*.618,1);if(j<140&&e>=1){const v=1-w;glow(C)(g,v*v*x+2*v*w*mx+w*w*X,v*v*y+2*v*w*my+w*w*Y,.022,Math.sin(w*PI)*.8)}}glow(C)(g,x,y,clamp(.4/Math.sqrt(n),.02,.055),clamp(10/Math.sqrt(n),.55,1));g.fillStyle='#fff';g.beginPath();g.arc(x,y,r*.009,0,TAU);g.fill();if(e>=.99){g.fillStyle=css(blend(C,[255,255,255],.35),.95);g.beginPath();g.arc(X,Y,Math.min(r*.018,r*3.2/n),0,TAU);g.fill()}});
   // 太い輪＝標本の割合、外の細い輪＝母集団の割合
   donut(g,0,0,r*1.285,r*.085,cnt,.62,-PI/2,q);donut(g,0,0,r*1.285,r*.02,cnt,.95,-PI/2,q);donut(g,0,0,r*1.37,r*.022,split(p.N,[p.w1,p.w2,p.w3,p.w4]),.95);
   if(p.way==='near'){const s=[p.at[0],p.at[1]],[x,y]=pos(s);g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=a.l*1.4;g.setLineDash([a.l*6,a.l*5]);const far=Math.max(.06,...I.map(i=>Math.hypot(L[i][0]-s[0],L[i][1]-s[1])));g.beginPath();g.arc(x,y,far*r,0,TAU);g.stroke();g.setLineDash([])}
   // 前にとった標本
   if(p.past)old.forEach((c,i)=>{let x,y,z;if(wide()){const side=i%2?1:-1,row=Math.floor(i/2);z=.105;x=side*mix(r*1.42,a.w,.5);y=(row-1.5)*.42}else{z=Math.min(.09,(a.h-r*1.4)*.4);if(z<.03)return;x=((i%4)-1.5)*a.w*.46;y=(i<4?-1:1)*mix(r*1.42,a.h,.5)}const al=1-i*.09;donut(g,x,y,z,z*.42,c,.55*al);donut(g,x,y,z*1.3,z*.1,c,.9*al);donut(g,x,y,z*1.5,z*.05,split(p.N,[p.w1,p.w2,p.w3,p.w4]),.6*al)})},
  guide(g,label){const n=I.length||1;let s=0;cnt.forEach((v,i)=>{if(v/n>.03){const q=(s+v/2)/n*TAU-PI/2,r=R()*1.285;label('c'+i,Math.cos(q)*r,Math.sin(q)*r,`${num(v/n*100,0)}\\%`,{size:1.05})}s+=v})}
 }},
 learn:{live:true,
  about:'銀河の星全体が母集団、輪に集めた星が標本です。太い輪が標本の割合、外の細い輪が母集団の本当の割合です。小さな輪は、前にとった標本です。',
  tex(p,f){const c=f?.c||[p.n,0,0,0],n=c.reduce((s,v)=>s+v,0),pop=f?.pop||split(p.N,[p.w1,p.w2,p.w3,p.w4]);return[{note:'標本の中の、1つめの色の割合',tex:`\\dfrac{${c[0]}}{${n}}${Math.abs(c[0]/n-+(c[0]/n).toFixed(3))<1e-9?'=':'\\fallingdotseq '}${num(c[0]/n,3)}`},{note:'母集団の中の数を推定する',tex:`${p.N}\\times\\dfrac{${c[0]}}{${n}}${Number.isInteger(p.N*c[0]/n)?'=':'\\fallingdotseq '}${num(p.N*c[0]/n,0)}\\ \\text{個}`},{note:'本当の数（実際の調査では分かりません）',tex:`${pop[0]}\\ \\text{個}`}]},
  table(p,f){const c=f?.c||[p.n,0,0,0],n=c.reduce((s,v)=>s+v,0),pop=f?.pop||split(p.N,[p.w1,p.w2,p.w3,p.w4]);return{head:['色','標本の割合','母集団の割合','差'],rows:c.map((v,i)=>[NAMES[i],num(v/n*100,1)+'%',num(pop[i]/p.N*100,1)+'%',num((v/n-pop[i]/p.N)*100,1)])}},
  ask:['「もう一度とる」を何回か押しましょう。標本の割合は、毎回同じですか。','標本の大きさを $10$ と $400$ にして、くり返した時のばらつきをくらべましょう。','「1か所のまわりだけ」から標本をとると、大きくしても本当の割合に近づかないことがあります。なぜですか。']
 },
 check(){const p={N:2000,w1:4,w2:3,w3:2,w4:1,clump:.9,arm:3,wind:.7,n:400,way:'all',at:[.5,.2]},L=stars(p,random('g')),T=tally(L,L.map((_,i)=>i));let m=0;for(let i=0;i<60;i++)m+=tally(L,sample(p,L,random('s'+i)))[0]/400/60;const I=sample(p,L,random('z'));return[['色の数が決めた割合どおり',T.join()==='800,600,400,200'],['無作為抽出の平均は母集団の割合に近い',Math.abs(m-.4)<.01],['同じ星を2回とらない',new Set(I).size===400],['端数があっても合計は同じ',split(1000,[1,1,1,0]).reduce((a,b)=>a+b)===1000]]}
}};
