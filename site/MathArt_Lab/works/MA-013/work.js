// 星のわけっこ：星を同じ数ずつ星座に配る。配りきれない星は流れ星になる
export default ({TAU,PI,clamp,mix,mod,css,blend,glow,noise,easeOut,gcd})=>{
 // やり方：'each'＝いくつかの星座に同じ数ずつ（1つ分はいくつ？）／'pack'＝1つの星座に何こずつ（いくつ分できる？）
 const share=p=>{const q=Math.floor(p.n/p.d),r=p.n%p.d;return p.way==='each'?{groups:p.d,size:q,r}:{groups:q,size:p.d,r}};
 // i番目の星の行き先。each は1こずつ順に配り、pack は1組ずつまとめて取る
 const seat=(p,i)=>{const {groups:g,size:s,r}=share(p);if(i>=p.n-r)return[-1,i-(p.n-r)];return p.way==='each'?[i%g,Math.floor(i/g)]:[Math.floor(i/s),i%s]};
 return {
 hint:'おすと星が1こふえ、くばりなおします',colors:['#ffe08a','#7fd0ff','#ff8fc0','#a78bff','#7df0c0'],glow:.75,still:9,
 params:[
  {k:'n',ja:'星の数',min:1,max:81,v:38,unit:'こ',main:true,nice:[16,72]},
  {k:'d',ja:'分ける数',min:1,max:9,v:6,main:true,nice:[3,9]},
  {k:'way',ja:'配り方',type:'pick',opts:[['each','星座の数をきめる'],['pack','1つ分の数をきめる']],v:'each',main:true},
  {k:'form',ja:'星座の形',type:'pick',opts:[['star','星の形'],['ring','輪'],['spiral','うず'],['fan','花']],v:'star',main:true},
  {k:'again',ja:'もう一度 配る',type:'action',main:true,run:a=>a.set('go',a.p.go+1)},
  {k:'fast',ja:'配る速さ',min:.3,max:3,step:.1,v:1},
  {k:'line',ja:'星座の線',min:0,max:1,step:.05,v:.7},
  {k:'turn',ja:'星座の回転',min:-1,max:1,step:.05,v:.3,nice:[-.6,.6]},
  {k:'go',ja:'配りなおし',type:'data',v:0,clean:v=>Number.isFinite(v)?Math.round(v)%1000:undefined},
 ],
 presets:[
  {ja:'八つの大星座',p:{n:80,d:8,way:'each',form:'star'},colors:['#ffffff','#9fd8ff','#c7a8ff','#ffb0d8','#ffe6a8']},
  {ja:'三つずつ',p:{n:50,d:3,way:'pack',form:'ring'},colors:['#ffc861','#ff8a5c','#ff5fa2','#a05cff','#5ab0ff']},
  {ja:'花の星座',p:{n:59,d:9,way:'pack',form:'fan'},colors:['#ff6fb5','#ffd28a','#8a6bff','#3aa0ff','#2de2c5']},
  {ja:'ふたごの銀河',p:{n:81,d:2,way:'each',form:'spiral',turn:.6},colors:['#7cc8ff','#ff9ac8','#ffffff','#8a7bff','#7df0c0']},
  {ja:'流れ星の夜',p:{n:44,d:9,way:'each',form:'star'},colors:['#2de2c5','#b6f5ff','#5aa9ff','#d8ff9a','#ffffff']}],
 create(a){const R=a.random('dust'),dust=Array.from({length:240},()=>[R()*2-1,R()*2-1,R(),R()*9]);let S=[],T=0,go=null,sig='',from=null,clock=0;
  const slots=m=>{const W=a.w*.98,H=a.h*.94;let best=null;for(let c=1;c<=m;c++){const r=Math.ceil(m/c),s=Math.min(2*W/c,2*H/r);if(!best||s>best.s+1e-6)best={c,r,s}}if(!best)return[];const {c,r,s}=best;return Array.from({length:m},(_,i)=>{const y=Math.floor(i/c),k=y===r-1?m-c*(r-1):c;return[(i%c-(k-1)/2)*Math.min(2*W/c,s*1.35),(y-(r-1)/2)*Math.min(2*H/r,s*1.2),s]})};
  const spot=(g,j,size,L)=>{const [x,y,s]=L[g],r=s*.36,q=j/Math.max(1,size)*TAU-PI/2+T*.25*a.p.turn*(g%2?-1:1)+g*.4,f=a.p.form;let k=r;if(size===1)k=0;else if(f==='spiral'){const u=(j+.6)/size;return[x+Math.cos(q*0+j*2.1/Math.sqrt(size)*2.2+T*.25*a.p.turn+(g%2)*PI)*r*Math.sqrt(u)*1.15,y+Math.sin(j*2.1/Math.sqrt(size)*2.2+T*.25*a.p.turn+(g%2)*PI)*r*Math.sqrt(u)*1.15]}else if(f==='fan')k=r*(size>4&&j%2?.55:1.05);return[x+Math.cos(q)*k,y+Math.sin(q)*k]};
  const skip=n=>{for(let s=Math.floor((n-1)/2);s>1;s--)if(gcd(s,n)===1)return s;return 1};
  return {
  replay(){S=[]},
  step(dt){const p=a.p,k=[p.n,p.d,p.way,p.go].join();T+=dt;if(k!==sig||go!==p.go){sig=k;go=p.go;clock=0;const old=S;S=Array.from({length:p.n},(_,i)=>{const o=old[i],q=i*2.39996,r=.32*Math.sqrt((i+.5)/p.n);return{x:o?o.x:from?from[0]:Math.cos(q)*r,y:o?o.y:from?from[1]:Math.sin(q)*r,sx:0,sy:0,f:0,go:false,b:o?.9:0,tr:[]}});from=null}
   clock+=dt*p.fast;const {groups,size,r}=share(p),L=slots(groups),gap=Math.min(.12,3.8/p.n);S.forEach((o,i)=>{const [g,j]=seat(p,i),order=i,start=.5+order*gap;o.b+=(1-o.b)*(1-Math.exp(-dt*3));if(clock<start){const q=i*2.39996+T*.3,z=.3*Math.sqrt((i+.5)/p.n),e=1-Math.exp(-dt*5);o.x+=(Math.cos(q)*z-o.x)*e;o.y+=(Math.sin(q)*z-o.y)*e;return}
    if(!o.go){o.go=true;o.sx=o.x;o.sy=o.y;o.f=0}o.f=Math.min(1,o.f+dt*p.fast/1.1);o.g=g;if(g<0){const c=4.6,u=mod(clock-start+j*1.37,c)/c,X=mix(a.w*1.25,-a.w*1.3,u)+j*.21,Y=-a.h*.95+(j%4)*a.h*.34+u*a.h*.95,e=easeOut(o.f);o.x=mix(o.sx,X,e);o.y=mix(o.sy,Y,e);o.u=u}else{const [X,Y]=spot(g,j,size,L),e=easeOut(o.f);o.x=mix(o.sx,X,e)+Math.sin(e*PI)*.1*Math.sin(i);o.y=mix(o.sy,Y,e)-Math.sin(e*PI)*.1}
   })},
  down(x,y){from=[x,y];a.set('n',Math.min(81,a.p.n+1))},
  draw(g,t){const p=a.p,{groups,size}=share(p),wh=[255,255,255],L=slots(groups);g.globalCompositeOperation='lighter';
   for(const [x,y,b,s] of dust){g.fillStyle=css(blend(a.c(b),wh,.5),.14+.22*b*(.6+.4*Math.sin(t*.8+s)));const z=a.l*(.5+b*.9);g.fillRect(x*a.w,y*a.h,z,z)}
   // 星座の線：配り終わった星だけをつなぐ
   const G=Array.from({length:groups},()=>[]);S.forEach((o,i)=>{const [q,j]=seat(p,i);if(q>=0&&o.f>=1)G[q][j]=o});
   G.forEach((l,q)=>{const C=a.k(q),m=l.filter(Boolean),n=m.length,s=L[q]?.[2]||1;if(!n)return;const e=a.e.line;{const [X,Y]=L[q],H=g.createRadialGradient(X,Y,0,X,Y,s*.5);H.addColorStop(0,css(C,.16));H.addColorStop(1,css(C,0));g.fillStyle=H;g.fillRect(X-s*.5,Y-s*.5,s,s)}if(n<2||e<=0)return;const done=n===size;
    const web=(k,al,lw)=>{g.beginPath();for(let i=0;i<n;i++){const u=m[i],v=m[(i+k)%n];g.moveTo(u.x,u.y);g.lineTo(v.x,v.y)}g.strokeStyle=css(C,al*e);g.lineWidth=a.l*lw;g.stroke()};
    if(!done||p.form==='spiral'){g.beginPath();m.forEach((o,i)=>i?g.lineTo(o.x,o.y):g.moveTo(o.x,o.y));g.strokeStyle=css(C,.75*e);g.lineWidth=a.l*1.3;g.stroke();return}
    if(p.form==='star'&&n>3){const b=n===4||n===6?2:skip(n);web(b,.9,1.4);web(1,.4,1);for(let k=2;k<=n/2;k++)if(k!==b)web(k,.2,1)}else web(1,.85,1.4);
    if(p.form==='fan'||p.form==='ring'){const [cx,cy]=L[q];g.beginPath();for(const o of m){const dx=o.x-cx,dy=o.y-cy;for(let k=-3;k<=3;k++){g.moveTo(cx,cy);g.quadraticCurveTo(cx+dx*.55-dy*k*.12,cy+dy*.55+dx*k*.12,o.x,o.y)}}g.strokeStyle=css(C,.24*e);g.lineWidth=a.l;g.stroke()}});
   S.forEach((o,i)=>{const [q]=seat(p,i),C=q<0?wh:o.go?blend(a.k(q),wh,.15):blend(a.c(i*.02),wh,.3),tw=.85+.15*Math.sin(t*2+i*1.9),big=clamp(.05+.18/Math.sqrt(p.n),.05,.11);
    if(q<0&&o.f>.4){const l=.75*(.4+.6*Math.sin(o.u*PI)),dx=a.w*2.55,dy=-a.h*.95,m=Math.hypot(dx,dy),G2=g.createLinearGradient(o.x,o.y,o.x+dx/m*l,o.y+dy/m*l);G2.addColorStop(0,css(wh,.95));G2.addColorStop(.25,css(a.k(i),.55));G2.addColorStop(1,css(a.k(i),0));g.fillStyle=G2;g.beginPath();g.moveTo(o.x-dy/m*.009,o.y+dx/m*.009);g.lineTo(o.x+dx/m*l,o.y+dy/m*l);g.lineTo(o.x+dy/m*.009,o.y-dx/m*.009);g.closePath();g.fill()}
    glow(C)(g,o.x,o.y,big*1.25*tw,o.b);g.strokeStyle=css(blend(C,wh,.6),.8*tw*o.b);g.lineWidth=a.l;const z=big*.7*tw;g.beginPath();g.moveTo(o.x-z,o.y);g.lineTo(o.x+z,o.y);g.moveTo(o.x,o.y-z);g.lineTo(o.x,o.y+z);g.stroke()})},
  guide(g,label){const p=a.p,{groups,size,r}=share(p),L=slots(groups);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=a.g*1.3;L.forEach(([x,y,s],i)=>{g.beginPath();g.arc(x,y,s*.45,0,TAU);g.stroke();label('g'+i,x,y,String(size),{size:clamp(s*1.9,.8,1.7)});label('i'+i,x-s*.36,y-s*.36,`\\text{${i+1}}`,{size:.7,color:'#ffd27a'})});S.forEach((o,i)=>{if(seat(p,i)[0]<0&&o.f>.9)label('r'+i,o.x,o.y+.09,'\\text{あまり}',{size:.75,color:'#ffd27a'})})}
 }},
 learn:{
  about:'同じ数ずつ分ける計算が わり算です。流れ星は「あまり」です。',
  tex(p){const {groups:g,size:s,r}=share(p),q=Math.floor(p.n/p.d),o=[{note:p.way==='each'?`${p.n}この星を ${p.d}つの{星座|せいざ}に同じ数ずつ分けると、1つ分は ${q}こ`:`${p.n}この星を ${p.d}こずつ分けると、{星座|せいざ}は ${q}つできる`,tex:`${p.n}\\div ${p.d}=${q}${r?`\\ \\text{あまり}\\ ${r}`:''}`},{note:'たしかめ：かけ算でもとの数にもどる',tex:`${p.d}\\times ${q}${r?`+${r}`:''}=${p.n}`}];if(r)o.push({note:'あまりは、わる数より小さい',tex:`${r}<${p.d}`});return o},
  table:p=>({head:['わる数',1,2,3,4,5,6,7,8,9],on:0,rows:[['答え',...[1,2,3,4,5,6,7,8,9].map(d=>Math.floor(p.n/d))],['あまり',...[1,2,3,4,5,6,7,8,9].map(d=>p.n%d)]]}),
  ask:['「配り方」を切りかえると、同じ式でも 何がかわりますか。','流れ星が1つも出ない「分ける数」を、表でさがしましょう。','星を1こずつふやすと、あまりはどのようにかわりますか。']
 },
 check(){let ok=true,fair=true;for(let n=1;n<=81;n++)for(let d=1;d<=9;d++)for(const way of['each','pack']){const p={n,d,way},{groups,size,r}=share(p),c=Array(groups).fill(0);let rest=0;for(let i=0;i<n;i++){const [g]=seat(p,i);g<0?rest++:c[g]++}ok&&=groups*size+r===n&&rest===r&&r<d;fair&&=c.every(v=>v===size)}return[['わる数×答え＋あまり＝もとの数',ok],['どの星座も同じ数',fair]]}
}};
