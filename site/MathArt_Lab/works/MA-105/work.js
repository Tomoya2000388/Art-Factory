// ガウス素数の雪：複素数の整数 Z[i]（正方形の格子）と Z[ω]（三角形の格子）の素数を、平面に並べて光らせる
export default ({TAU,PI,clamp,num,mod,css,blend,glow,smooth})=>{
 const isP=n=>{if(n<2)return false;for(let i=2;i*i<=n;i++)if(n%i===0)return false;return true};
 // 環：norm＝ノルム、mul＝積、bar＝共役、xy＝平面での位置、kind＝ふつうの素数 p のふるまい
 const RING={
  i:{norm:(a,b)=>a*a+b*b,mul:(u,v)=>[u[0]*v[0]-u[1]*v[1],u[0]*v[1]+u[1]*v[0]],bar:u=>[u[0],-u[1]],xy:(a,b)=>[a,b],kind:p=>p===2?'r':p%4===1?'s':'i',m:4,one:'i',units:4},
  w:{norm:(a,b)=>a*a-a*b+b*b,mul:(u,v)=>[u[0]*v[0]-u[1]*v[1],u[0]*v[1]+u[1]*v[0]-u[1]*v[1]],bar:u=>[u[0]-u[1],-u[1]],xy:(a,b)=>[a-b/2,b*Math.sqrt(3)/2],kind:p=>p===3?'r':p%3===1?'s':'i',m:3,one:'\\omega',units:6}};
 const primeIn=(R,a,b)=>{const n=R.norm(a,b);if(isP(n))return true;const q=Math.round(Math.sqrt(n));return q*q===n&&isP(q)&&R.kind(q)==='i'};
 const div=(R,u,v)=>{const n=R.norm(...v),q=R.mul(u,R.bar(v));return q[0]%n===0&&q[1]%n===0?[q[0]/n,q[1]/n]:null};
 // ノルムが p の元を1つ探す
 const over=(R,p)=>{for(let a=1;a*a<=2*p;a++)for(let b=0;b<=a;b++)if(R.norm(a,b)===p)return[a,b];return[p,0]};
 const factor=(R,z)=>{let n=R.norm(...z),u=z,o=[];if(!n)return{unit:z,f:[]};for(let p=2;p<=n;p++){if(n%p)continue;while(n%p===0)n/=p;const k=R.kind(p),P=k==='i'?[[p,0]]:k==='r'?[over(R,p)]:[over(R,p),R.bar(over(R,p))];for(const q of P){let d;while(d=div(R,u,q)){o.push(q);u=d}}}return{unit:u,f:o}};
 const tex=(R,[a,b])=>{const w=R.one;return b===0?`${a}`:a===0?(b===1?w:b===-1?'-'+w:b+w):`${a}${b<0?'-':'+'}${Math.abs(b)===1?'':Math.abs(b)}${w}`};
 const clean=v=>Array.isArray(v)&&v.length===2&&v.every(x=>Number.isInteger(x)&&Math.abs(x)<=60)?v:undefined;
 const memo=new Map,field=(r,N)=>{const key=r+N;if(memo.has(key))return memo.get(key);if(memo.size>12)memo.clear();const R=RING[r],o=[];const B=Math.ceil(N*1.2);for(let a=-B;a<=B;a++)for(let b=-B;b<=B;b++){const n=R.norm(a,b);if(!n||n>N*N)continue;const [x,y]=R.xy(a,b);let m=n,w=0;for(let p=2;p*p<=m;p++)while(m%p===0){m/=p;w+=R.kind(p)==='i'?.5:1}if(m>1)w+=1;o.push({a,b,x,y,n,w:Math.round(w),p:primeIn(R,a,b),k:n===1?'u':primeIn(R,a,b)?R.kind(isP(n)?n:Math.round(Math.sqrt(n))):''})}memo.set(key,o);return o};
 return {
 hint:'点をおすと、その数が素因数に分かれます',colors:['#7cc8ff','#ffffff','#8a6bff','#ff8fd8','#ffd98a'],glow:.5,still:5,
 params:[
  {k:'ring',ja:'整数の世界',type:'pick',opts:[['i','$\\mathbb Z[i]$'],['w','$\\mathbb Z[\\omega]$']],v:'w',main:true},
  {k:'N',ja:'見わたす広さ',min:6,max:60,v:34,main:true,nice:[16,48]},
  {k:'color',ja:'色の意味',type:'pick',opts:[['norm','ノルム（中心からの距離）'],['kind','分かれ方'],['mod','えらんだ数で割った余り']],v:'norm',main:true},
  {k:'comp',ja:'素数でない数の光',min:0,max:1,step:.05,v:.25,main:true,nice:[0,.6]},
  {k:'size',ja:'粒の大きさ',min:.3,max:2,step:.05,v:1,nice:[.7,1.4]},
  {k:'ideal',ja:'えらんだ数の倍数を結ぶ',type:'toggle',v:false,main:true},
  {k:'wave',ja:'広がる光',min:0,max:1,step:.05,v:.6},
  {k:'turn',ja:'ゆっくり回す',type:'toggle',v:true},
  {k:'z',ja:'えらんだ数',type:'data',v:[4,1],clean},
 ],
 presets:[
  {ja:'四つの羽',p:{ring:'i',N:30,comp:.15},colors:['#ffd773','#fff1c9','#ffb347','#ff9a76','#ff5d8f']},
  {ja:'割れる素数・割れない素数',p:{ring:'i',N:18,color:'kind',comp:.1,size:1.3},colors:['#2be0a8','#ffffff','#5b5bff','#ff5fa2','#ffc861']},
  {ja:'余りの布',p:{ring:'w',N:22,color:'mod',comp:.6,z:[3,1],ideal:true,size:1.1},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'素因数の多い数ほど明るい',p:{ring:'w',N:28,comp:1,size:.9},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'遠い雪原',p:{ring:'w',N:58,comp:0,size:1.1}}],
 create(a){let spin=0,pick=0;const K=()=>Math.min(a.h,Math.max(a.w,.6)*1.02)*.97/a.e.N;
  const near=(x,y)=>{const c=Math.cos(-spin),s=Math.sin(-spin),k=K(),X=(x*c-y*s)/k,Y=-(x*s+y*c)/k;let b,d=9;const R=RING[a.p.ring];const B=Math.round(a.p.ring==='w'?Y/(Math.sqrt(3)/2):Y),A=Math.round(a.p.ring==='w'?X+B/2:X);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const [p,q]=R.xy(A+i,B+j),e=Math.hypot(p-X,q-Y);if(e<d){d=e;b=[A+i,B+j]}}return b};
  return{
  step(dt){if(a.p.turn)spin+=dt*.03;pick=Math.max(0,pick-dt*.1)},
  down(x,y){const z=near(x,y);if(RING[a.p.ring].norm(...z)<=a.p.N**2&&(z[0]||z[1])){a.set('z',z);pick=1}},move(x,y){const z=near(x,y);if(RING[a.p.ring].norm(...z)<=a.p.N**2&&(z[0]||z[1])&&z.join()!==a.p.z.join()){a.set('z',z);pick=1}},
  draw(g,t){const r=a.p.ring,R=RING[r],N=a.e.N,k=K(),F=field(r,Math.ceil(N)),z=a.p.z,nz=R.norm(...z)||1,sz=a.e.size*k,hex=r==='w'?6:4;g.rotate(spin);g.globalCompositeOperation='lighter';
   // (z) を法とする余りの番号。同じ余りなら同じ色になる
   const cls=(x,y)=>{const q=R.mul([x,y],R.bar(z)),u=mod(q[0],nz)/nz,v=mod(q[1],nz)/nz;return mod(u*.618+v*.382+u*v*.3,1)};
   const gem=(X,Y,s)=>{g.beginPath();for(let i=0;i<hex;i++){const q=(i+.5)/hex*TAU;i?g.lineTo(X+Math.cos(q)*s,Y+Math.sin(q)*s):g.moveTo(X+Math.cos(q)*s,Y+Math.sin(q)*s)}g.closePath()};
   for(const q of F){const d=Math.sqrt(q.n)/N;if(d>1)continue;const X=q.x*k,Y=-q.y*k,w=(1-a.e.wave)+a.e.wave*(.3+1.1*Math.pow(.5+.5*Math.sin(d*11-t*1.1),2));let c=a.p.color==='mod'?a.c(cls(q.a,q.b)):a.p.color==='kind'&&q.p?a.k(q.k==='s'?0:q.k==='i'?3:4):a.line(d);
    if(q.p){gem(X,Y,sz*.5);g.fillStyle=css(c,.5*w);g.fill();g.strokeStyle=css(blend(c,[255,255,255],.6),.95*w);g.lineWidth=a.l*.9;g.stroke();if(N<46)glow(c)(g,X,Y,sz*1.4,.3*w)}
    else if(a.e.comp>.01&&q.k!=='u'){gem(X,Y,sz*.13*Math.min(3.6,q.w+.4));g.fillStyle=css(c,a.e.comp*clamp(.2+.16*q.w)*w);g.fill()}
    else if(q.k==='u')glow([255,255,255])(g,X,Y,sz*.9,.8)}
   if(a.p.ideal){const [x,y]=R.xy(...z),[u,v]=R.xy(...R.mul(z,[0,1])),L=Math.hypot(x,y),n=Math.ceil(N/L)+2;g.strokeStyle=css([255,255,255],.5);g.lineWidth=a.l;g.save();g.beginPath();g.arc(0,0,N*k,0,TAU);g.clip();g.beginPath();for(let i=-n;i<=n;i++){g.moveTo((i*x-n*u)*k,-(i*y-n*v)*k);g.lineTo((i*x+n*u)*k,-(i*y+n*v)*k);g.moveTo((i*u-n*x)*k,-(i*v-n*y)*k);g.lineTo((i*u+n*x)*k,-(i*v+n*y)*k)}g.stroke();g.restore()}
   if(pick>.01){const {f,unit}=factor(R,z);let m=unit,pts=[R.xy(...m)];for(const q of [...f].sort((u,v)=>R.norm(...u)-R.norm(...v))){m=R.mul(m,q);pts.push(R.xy(...m))}g.strokeStyle=css([255,255,255],pick);g.lineWidth=a.l*2;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x*k,-y*k):g.moveTo(x*k,-y*k));g.stroke();pts.forEach(([x,y],i)=>glow(a.k(i))(g,x*k,-y*k,Math.max(.07,sz*2),pick))}},
  guide(g,label){const R=RING[a.p.ring],k=K(),at=u=>{const [x,y]=R.xy(...u),X=x*k,Y=-y*k;return[X*Math.cos(spin)-Y*Math.sin(spin),X*Math.sin(spin)+Y*Math.cos(spin)]},[x,y]=at(a.p.z);g.strokeStyle='#ffd27a';g.lineWidth=2*a.g;g.beginPath();g.arc(x,y,Math.max(10*a.g,k*.7),0,TAU);g.stroke();label('z',x,y-.09,tex(R,a.p.z),{color:'#ffd27a'});if(a.p.ring==='i'||true){const q=at([1,0]),w=at([0,1]);if(k>.03){label('1',q[0]*1.6,q[1]*1.6,'1',{size:.8});label('w',w[0]*1.6,w[1]*1.6,R.one,{size:.8})}}}
 }},
 learn:{
  about:'$a+bi$（または $a+b\\omega$）で $a,b$ が整数の数だけを、平面に並べています。大きい光は、その世界でもう割れない数（素元）です。$\\omega=\\dfrac{-1+\\sqrt{3}\\,i}{2}$ は1の3乗根です。',
  tex(p){const R=RING[p.ring],z=p.z,n=R.norm(...z),{unit,f}=factor(R,z),w=R.one,o=[{note:'ノルム（積がそのまま保たれる）',tex:p.ring==='i'?'N(a+bi)=a^2+b^2,\\quad N(zw)=N(z)N(w)':'N(a+b\\omega)=a^2-ab+b^2,\\quad N(zw)=N(z)N(w)'},{note:'えらんだ数',tex:`z=${tex(R,z)},\\quad N(z)=${n}`}];
   if(n>1)o.push(f.length===1?{note:'これは素元（もう割れない）',tex:`${tex(R,z)}\\ \\text{は}\\ \\mathbb Z[${w}]\\ \\text{の素元}`}:{note:'素因数分解（単数をのぞいて1通り）',tex:`${tex(R,z)}=${unit[0]===1&&unit[1]===0?'':`(${tex(R,unit)})`}${f.map(q=>`(${tex(R,q)})`).join('')}`});
   if(n>1&&n<3000)o.push({note:f.length===1?'割った余りの世界は体になる':'割った余りの世界（余りの個数はノルム）',tex:`\\mathbb Z[${w}]/(z)${f.length===1?`\\cong\\mathbb F_{${n}}`:`,\\quad \\#=${n}`}`});
   o.push({note:'ふつうの素数 p のふるまい',tex:p.ring==='i'?'\\begin{cases}p\\equiv1\\pmod 4&p=\\pi\\bar\\pi\\ (\\text{分解})\\\\p\\equiv3\\pmod 4&\\text{素元のまま}\\\\p=2&2=-i(1+i)^2\\end{cases}':'\\begin{cases}p\\equiv1\\pmod 3&p=\\pi\\bar\\pi\\ (\\text{分解})\\\\p\\equiv2\\pmod 3&\\text{素元のまま}\\\\p=3&3=-\\omega^2(1-\\omega)^2\\end{cases}'});return o},
  table(p){const R=RING[p.ring];return{head:['素数','余り','この世界では'],rows:[2,3,5,7,11,13,17,19,23,29,31,37].map(q=>[q,q%R.m,R.kind(q)==='i'?'素元のまま':`$(${tex(R,over(R,q))})$ などに分かれる`])}},
  ask:['「分かれ方」の色にして、横軸の上だけを見てください。素数のまま光る 3, 7, 11, 19 には、どんな決まりがありますか。','$5=(2+i)(2-i)$ から、5 は2つの平方数の和だとわかります。ほかの素数でも試してください。','模様が $\\mathbb Z[i]$ では4回、$\\mathbb Z[\\omega]$ では6回の対称をもつのは、どんな数をかけても素元が素元のままだからでしょうか。'],
 },
 check(){let ok=true,pr=true;for(const r of['i','w']){const R=RING[r];for(let a=-9;a<=9;a++)for(let b=-9;b<=9;b++){if(!a&&!b)continue;const {unit,f}=factor(R,[a,b]);let m=unit;for(const q of f){m=R.mul(m,q);if(!primeIn(R,...q))ok=false}if(m[0]!==a||m[1]!==b||R.norm(...unit)!==1)ok=false;if(primeIn(R,a,b)!==(f.length===1))pr=false}}const R=RING.w,u=[3,-5],v=[2,7],[x,y]=R.xy(...u);return[['素因数の積は元の数',ok],['素元の判定と分解が一致',pr],['ノルムは積を保つ',R.norm(...R.mul(u,v))===R.norm(...u)*R.norm(...v)],['ノルムは長さの2乗',Math.abs(x*x+y*y-R.norm(...u))<1e-9]]}
}};
