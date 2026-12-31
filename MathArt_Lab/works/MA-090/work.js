// 極限の地平線：分数関数・無理関数の曲線の束が、漸近線という地平線へ近づいていく。逆関数は y=x を折り目にした鏡像になる
export default ({TAU,PI,clamp,mix,num,signed,coef,css,glow,mod,ease})=>{
 const frac_=(p,x,k=p.k)=>k/(x-p.p)+p.q,root=(p,x,k=p.k)=>{const v=k*(x-p.p);return v<0?NaN:Math.sqrt(v)+p.q};
 const base=(p,x,k)=>p.f==='frac'?frac_(p,x,k):root(p,x,k);
 // 合成：分数関数のあとに √、無理関数のあとに 1/x
 const comp=(p,x,k)=>{const y=base(p,x,k);return p.f==='frac'?(y<0?NaN:Math.sqrt(y)):(Math.abs(y)<1e-9?NaN:1/y)};
 const inverse=(p,y)=>p.f==='frac'?p.k/(y-p.q)+p.p:(y<p.q?NaN:(y-p.q)**2/p.k+p.p);
 const U=.27;
 return {
 hint:'中心の点をつまむと、地平線が動きます',colors:['#ff6fb5','#ff9a5a','#ffe2a0','#3aa0ff','#8a6bff'],glow:.85,still:5,
 params:[
  {k:'f',ja:'関数',type:'pick',opts:[['frac','分数関数'],['root','無理関数']],v:'frac',main:true},
  {k:'mode',ja:'見せ方',type:'pick',opts:[['f','もとの関数'],['inv','逆関数'],['both','両方'],['comp','合成関数']],v:'f',main:true},
  {k:'way',ja:'近づく向き',type:'pick',opts:[['right','右から'],['left','左から'],['inf','限りなく遠くへ']],v:'inf',main:true,if:p=>p.f==='frac'||p.mode!=='x'},
  {k:'k',ja:'曲がり方',tex:'k',min:-4,max:4,step:.1,v:2.2,main:true,nice:[.8,3.6]},
  {k:'p',ja:'たての漸近線の位置',tex:'p',min:-4,max:4,step:.1,v:0,main:true,nice:[-1,1]},
  {k:'q',ja:'よこの漸近線の位置',tex:'q',min:-3,max:3,step:.1,v:-.6,main:true,nice:[-1.2,.6]},
  {k:'n',ja:'曲線の本数',min:3,max:70,v:38,main:true,nice:[20,60]},
  {k:'dom',ja:'描く範囲（中心からの距離）',min:.5,max:12,step:.1,v:12,learn:true,fixed:true},
  {k:'anti',ja:'k の符号が逆の曲線も描く',type:'toggle',v:true,learn:true},
  {k:'warp',ja:'たて糸',min:0,max:1,step:.05,v:.5},
  {k:'dots',ja:'近づく光の数',min:0,max:40,v:22,nice:[10,34]},
 ],
 fix(p){if(Math.abs(p.k)<.05)p.k=.1;if(p.f==='root'&&p.way==='left'&&p.k>0)p.way='right';if(p.f==='root'&&p.way==='right'&&p.k<0)p.way='left'},
 presets:[
  {ja:'夜明け',p:{k:3.4,q:-1.4,n:60,warp:.8},colors:['#5b3dff','#c04dff','#ff5fa2','#ff9a5a','#ffe2a8']},
  {ja:'鏡のつばさ',p:{mode:'both',p:1.2,q:-1,k:2,n:36},colors:['#0fd4ff','#2be0a8','#b6f5ff','#2b7bff','#8a6bff']},
  {ja:'根の丘',p:{f:'root',p:-4,q:-2.4,k:3.6,n:60,warp:.9},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#5aa9ff']},
  {ja:'根と放物線',p:{f:'root',mode:'both',p:-1.2,q:-1.2,k:3.4,n:44},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'合わせた光',p:{mode:'comp',k:3,q:.4,n:50,p:-.4},colors:['#ffffff','#cfe4f2','#7cc8ff','#b48cff','#ff8fd8']}],
 create(a){let flip=0,both=0,com=0;const M=()=>{const m=a.p.mode;return[m==='inv'||m==='both'?1:0,m==='both'?1:0,m==='comp'?1:0]};[flip,both,com]=M();
  const put=(x,y,f)=>{const X=mix(x,y,f),Y=mix(y,x,f);return[X*U,-Y*U]}; // f=1 で y=x について折り返す
  const now=()=>({...a.p,k:a.e.k||.1,p:a.e.p,q:a.e.q});
  return {
  step(dt){const [f,b,c]=M(),e=1-Math.exp(-dt*3.2);flip+=(f-flip)*e;both+=(b-both)*e;com+=(c-com)*e},
  handles(){return a.p.mode==='inv'?[{id:'c',x:a.p.q*U,y:-a.p.p*U,move:(x,y)=>{a.set('q',clamp(x/U,-3,3));a.set('p',clamp(-y/U,-4,4))}}]:[{id:'c',x:a.p.p*U,y:-a.p.q*U,move:(x,y)=>{a.set('p',clamp(x/U,-4,4));a.set('q',clamp(-y/U,-3,3))}}]},
  down(x,y,id){this.d??={id,y}},move(x,y,id){if(this.d?.id!==id)return;a.set('k',clamp(a.p.k-(y-this.d.y)*2.5,-4,4));this.d.y=y},up(){this.d=null},
  draw(g,t){const p=now(),N=p.n,D=p.dom,ext=Math.max(a.w,a.h)/U+5,sides=p.f==='frac'||p.anti?[-1,1]:[Math.sign(p.k)],steps=a.small?46:84;g.globalCompositeOperation='lighter';g.lineCap='butt';
   const F=(x,k)=>{if(com<.01)return base(p,x,k);const u=base(p,x,k),v=comp(p,x,k);return com>.99?v:Number.isFinite(v)?mix(u,v,com):NaN};
   const dist=i=>.012*Math.pow(Math.min(D,ext)/.012,i/steps);
   const family=(fl,al,off)=>{for(const sg of p.anti?[1,-1]:[1])for(const s of sides)for(let j=0;j<=N;j++){if(!j&&sg<0)continue;const f=j/N,k=j?sg*p.k*f*f*7:p.k,C=a.line(clamp(off?1-f*.95:f*.95)),w=.5+.5*Math.sin(f*8-t*1.2+s*sg);g.strokeStyle=j?css(C,al*(sg>0?1:.42)*(.2+.45*w)*(N>45?.85:1)*mix(1,.6,f)):css([255,255,255],al*.9);g.lineWidth=a.l*(j?1+.6*w:2);g.beginPath();let pen=false;let xp=NaN;for(let i=0;i<=steps;i++){const x=p.p+s*dist(i),y=F(x,k);if(!Number.isFinite(y)||Math.abs(y)>40){if(pen&&!Number.isFinite(y)){let l=xp,r=x;for(let m=0;m<14;m++){const c=(l+r)/2;Number.isFinite(F(c,k))?l=c:r=c}g.lineTo(...put(l,F(l,k),fl))}pen=false;xp=x;continue}if(!pen&&i&&!Number.isFinite(F(xp,k))){let l=xp,r=x;for(let m=0;m<14;m++){const c=(l+r)/2;Number.isFinite(F(c,k))?r=c:l=c}g.moveTo(...put(r,F(r,k),fl));pen=true}xp=x;const q=put(x,y,fl);pen?g.lineTo(...q):g.moveTo(...q);pen=true}g.stroke()}
    if(a.e.warp>.01)for(const s of sides)for(let i=0;i<30;i++){const x=p.p+s*.05*Math.pow(Math.min(D,ext)/.05,((i+t*.12)%30)/30),y=F(x,p.k),y0=com>.5?0:p.q;if(!Number.isFinite(y))continue;const A=put(x,y0,fl),B=put(x,clamp(y,-30,30),fl),G=g.createLinearGradient(...A,...B),C=a.line(.8);G.addColorStop(0,css(a.k(2),.5*al*a.e.warp));G.addColorStop(1,css(C,.05*al*a.e.warp));g.strokeStyle=G;g.lineWidth=a.l*.9;g.beginPath();g.moveTo(...A);g.lineTo(...B);g.stroke()}
    // 近づく光。遠ざかる・近づく速さは、残りの距離に比例する
    const Q=p.f==='root'?Math.sign(p.k):p.way==='left'?-1:p.way==='right'?1:0;for(let i=0;i<p.dots;i++){const u=mod(i*.618034+t*.09,1),s=Q||(i%2?1:-1),d=p.way==='inf'?.08*Math.pow(ext/.08,u):Math.min(D,5)*Math.pow(.004,u);if(d>D)continue;const k=p.k*Math.pow(((i*7)%11+1)/11,1.4),x=p.p+s*d,y=F(x,k);if(!Number.isFinite(y))continue;const [X,Y]=put(x,y,fl);if(Math.abs(X)<a.w*1.1&&Math.abs(Y)<a.h*1.1)glow(a.k(2))(g,X,Y,.038,al*Math.sin(PI*u)*1.1)}};
   if(both>.01){family(0,1-.35*both,false);family(flip,both,true)}else family(flip,1,false);
   // 漸近線（地平線）
   const beam=(A,B,c,al)=>{for(const [m,q] of[[9,.07],[3.5,.18],[1.1,.8]]){g.lineWidth=a.l*m;g.strokeStyle=css(c,q*al);g.beginPath();g.moveTo(...A);g.lineTo(...B);g.stroke()}},b=.75+.2*Math.sin(t*.7),E=60;
   if(p.f==='frac'){for(const [fl,al] of both>.01?[[0,1],[flip,both]]:[[flip,1]]){beam(put(-E,p.q,fl),put(E,p.q,fl),a.k(2),b*al*(1-com));beam(put(p.p,-E,fl),put(p.p,E,fl),a.k(4),.55*b*al)}if(com>.01&&p.q>=0){const y=Math.sqrt(p.q);beam(put(-E,y,flip),put(E,y,flip),a.k(2),b*com)}}
   else{for(const [fl,al] of both>.01?[[0,1],[flip,both]]:[[flip,1]])glow(a.k(2))(g,...put(p.p,com>.5?(p.q?1/p.q:0):p.q,fl),.09,al*b);if(com>.01)beam([-E,0],[E,0],a.k(2),b*com)}
   if(both>.02){g.setLineDash([.02,.02]);g.strokeStyle=css([255,255,255],.5*both);g.lineWidth=a.l;g.beginPath();g.moveTo(-E,E);g.lineTo(E,-E);g.stroke();g.setLineDash([])}},
  guide(g,label){const p=a.p;g.strokeStyle='rgba(255,255,255,.45)';g.beginPath();g.moveTo(-a.w,0);g.lineTo(a.w,0);g.moveTo(0,-a.h);g.lineTo(0,a.h);g.stroke();label('x',a.w-14*a.g,12*a.g,'x');label('y',14*a.g,-a.h+16*a.g,'y');label('O',-10*a.g,12*a.g,'O');const X=a.w-46*a.g,c={color:'#ffe2a0'};
   if(p.f==='frac'){if(p.mode==='inv'){label('q',p.q*U+34*a.g,-a.h+44*a.g,`x=${num(p.q)}`,c);label('p',X,-p.p*U-14*a.g,`y=${num(p.p)}`,c)}else{if(p.mode!=='comp')label('q',X,-p.q*U-14*a.g,`y=${num(p.q)}`,c);else if(p.q>=0)label('q',X,-Math.sqrt(p.q)*U-14*a.g,`y=\\sqrt{${num(p.q)}}`,c);label('p',p.p*U+34*a.g,-a.h+44*a.g,`x=${num(p.p)}`,c)}}
   if(p.mode==='both')label('m',a.h*.72,-a.h*.72,'y=x')}
 }},
 learn:{
  about:'白い曲線が、下の式のグラフです。まわりの曲線は $k$ の値だけを変えたものです。目もりは、軸の1が画面の短い辺の約 7 分の 1 です。',
  tex(p){const {k}=p,X=p.p===0?'x':`x${signed(-p.p)}`,Q=p.q?signed(p.q):'',o=[];
   if(p.f==='frac'){o.push({note:'もとの関数と定義域',tex:`f(x)=\\dfrac{${num(k)}}{${X}}${Q}\\quad (x\\neq ${num(p.p)})`});
    if(p.mode==='inv'||p.mode==='both')o.push({note:'逆関数（定義域と値域が入れかわる）',tex:`f^{-1}(x)=\\dfrac{${num(k)}}{${p.q?`x${signed(-p.q)}`:'x'}}${p.p?signed(p.p):''}\\quad (x\\neq ${num(p.q)})`});
    if(p.mode==='comp')o.push({note:'g(x) = √x との合成関数。定義域は f(x) ≧ 0 となる x だけ',tex:`(g\\circ f)(x)=\\sqrt{\\dfrac{${num(k)}}{${X}}${Q}}`},...(p.q>=0?[{note:'限りなく遠くでは',tex:`\\lim_{x\\to\\infty}(g\\circ f)(x)=\\sqrt{${num(p.q)}}`}]:[]));
    o.push({note:'片側からの極限',tex:`\\lim_{x\\to ${num(p.p)}+0}f(x)=${k>0?'':'-'}\\infty,\\quad \\lim_{x\\to ${num(p.p)}-0}f(x)=${k>0?'-':''}\\infty`},{note:'限りなく遠くでの極限（漸近線 y = q）',tex:`\\lim_{x\\to\\pm\\infty}f(x)=${num(p.q)}`})}
   else{const R=Math.abs(k)===1?(k<0?`-(${X})`:X):p.p===0?`${num(k)}x`:`${num(k)}(${X})`,d=k>0?'\\geqq':'\\leqq';o.push({note:'もとの関数と定義域',tex:`f(x)=\\sqrt{${R}}${Q}\\quad (x${d} ${num(p.p)})`});
    if(p.mode==='inv'||p.mode==='both')o.push({note:'逆関数。定義域は、もとの関数の値域',tex:`f^{-1}(x)=\\dfrac{${p.q?`(x${signed(-p.q)})`:'x'}^2}{${num(k)}}${p.p?signed(p.p):''}\\quad (x\\geqq ${num(p.q)})`});
    if(p.mode==='comp')o.push({note:'g(x) = 1/x との合成関数。f(x) = 0 となる x は定義域から除く',tex:`(g\\circ f)(x)=\\dfrac{1}{\\sqrt{${R}}${Q}}`},{note:'限りなく遠くでは',tex:`\\lim_{x\\to ${k>0?'':'-'}\\infty}(g\\circ f)(x)=0`});
    o.push({note:'極限',tex:`\\lim_{x\\to ${num(p.p)}${k>0?'+':'-'}0}f(x)=${num(p.q)},\\quad \\lim_{x\\to ${k>0?'':'-'}\\infty}f(x)=\\infty`})}return o},
  table(p){const s=p.f==='root'?Math.sign(p.k):p.way==='left'?-1:1,ds=p.way==='inf'?[1,2,5,10,100,1000]:[1,.5,.1,.01,.001],G=p.mode==='comp'?comp:base,h=p.mode==='comp'?'$g(f(x))$':'$f(x)$';return{head:['$x$',h],rows:ds.map(d=>{const y=G(p,p.p+s*d,p.k);return[num(p.p+s*d,3),Number.isFinite(y)?num(y,3):'定義されない']})}},
  ask:['$k$ を負にすると、右から近づいた時の行き先はどう変わりますか。','「両方」にして、もとの曲線の点 $(a,b)$ が逆関数のどの点に移るか確かめましょう。','合成関数の曲線が途中で切れることがあります。その $x$ では何が起きていますか。'],
 },
 check(){const p={f:'frac',k:2.5,p:1,q:-.5},r={f:'root',k:3,p:-1,q:.5};return[['分数関数の逆関数',[2,3.3,-4].every(x=>Math.abs(inverse(p,base(p,x,p.k))-x)<1e-9)],['無理関数の逆関数',[0,2,5].every(x=>Math.abs(inverse(r,base(r,x,r.k))-x)<1e-9)],['漸近線に近づく',Math.abs(base(p,1e7,p.k)-p.q)<1e-6],['片側極限',base(p,1+1e-9,p.k)>1e8&&base(p,1-1e-9,p.k)<-1e8],['合成の定義域',Number.isNaN(comp(p,-1,p.k))&&Math.abs(comp(p,2,p.k)-Math.sqrt(2))<1e-9]]}
}};
