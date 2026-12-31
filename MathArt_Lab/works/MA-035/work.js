// 比の流れ：a:b の本数で流れる光の川／きまった割合でのびるリボン（比例）／面積を変えずに形が変わる長方形（反比例）
export default ({TAU,PI,clamp,mix,css,blend,glow,num,noise,gcd,frac,fract,mod,smooth})=>{
 const prop=(k,x)=>k*x,inv=(k,x)=>k/x;
 return {
 hint:'横になぞると、長さの組がのびちぢみします',colors:['#ff7a5c','#ffcf6b','#4fd6ff','#7a7bff','#e07bff'],glow:.65,still:5,
 params:[
  {k:'mode',ja:'関係',type:'pick',opts:[['ratio','比'],['prop','比例'],['inv','反比例']],v:'ratio',main:true},
  {k:'a',ja:'比の前の数',tex:'a',min:1,max:9,v:3,main:true,nice:[1,7],if:p=>p.mode==='ratio'},
  {k:'b',ja:'比の後ろの数',tex:'b',min:1,max:9,v:5,main:true,nice:[1,8],if:p=>p.mode==='ratio'},
  {k:'times',ja:'両方を何倍にするか',min:1,max:6,v:2,unit:'倍',main:true,nice:[1,4],if:p=>p.mode==='ratio'},
  {k:'k',ja:'きまった数（x が1の時の y）',min:.5,max:4,step:.5,v:1.5,main:true,if:p=>p.mode==='prop'},
  {k:'area',ja:'長方形の面積',min:6,max:48,step:6,v:24,unit:'cm²',main:true,if:p=>p.mode==='inv'},
  {k:'x',ja:'x の値',tex:'x',min:1,max:12,step:.5,v:4,main:true,if:p=>p.mode!=='ratio'},
  {k:'N',ja:'光の数',min:6,max:48,v:24,main:true,nice:[14,44],if:p=>p.mode!=='ratio'},
  {k:'wave',ja:'川のうねり',min:0,max:1,step:.05,v:.6},
  {k:'width',ja:'川のはば',min:.3,max:1.6,step:.05,v:1,if:p=>p.mode==='ratio'},
 ],
 presets:[
  {ja:'1対1の川',p:{a:1,b:1,times:6,wave:.9},colors:['#ff5fa2','#ffc861','#66e0ff','#7f8cff','#ffffff']},
  {ja:'2対7の流れ',p:{a:2,b:7,times:4,wave:.4,width:1.4},colors:['#ffd773','#fff1c9','#2b7bff','#0fd4ff','#8a6bff']},
  {ja:'比例のつばさ',p:{mode:'prop',k:2,N:44,x:6},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'反比例の星',p:{mode:'inv',area:12,N:36,x:3},colors:['#2be0a8','#0fd4ff','#b6f5ff','#2b7bff','#5b5bff']},
  {ja:'広い長方形',p:{mode:'inv',area:48,N:14,x:8},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']}],
 create(a){let drag=null,A=0,B=0;
  const S=()=>Math.min(a.w/1.0,a.h*1.0);
  const wing=()=>{const kx=a.w*.95/12,m=prop(a.e.k,12),ky=Math.min(kx*1.6,1.72*a.h/m);return{kx,ky,y0:a.h*.88}};
  const cross=()=>{const m=12.5,u=Math.min(a.w*.96/m,a.w*.96/m),v=a.h*.96/m;return{u,v}};
  return {
  step(dt){const p=a.p,k=a.t<=dt*1.5?1:1-Math.exp(-(a.real||dt)*4);A+=(p.a*p.times-A)*k;B+=(p.b*p.times-B)*k},
  down(x){drag=[x,a.p.mode==='ratio'?a.p.times:a.p.x];if(a.p.mode!=='ratio')this.move(x)},
  move(x){if(!drag)return;const p=a.p;if(p.mode==='ratio')a.set('times',clamp(drag[1]+Math.round((x-drag[0])/.22),1,6));else a.set('x',clamp(Math.abs(x)/(p.mode==='prop'?wing().kx:cross().u),1,12))},up(){drag=null},
  draw(g,t){const p=a.p,W=[255,255,255];g.globalCompositeOperation='lighter';
   if(p.mode==='ratio'){const n=Math.round(A+B),na=p.a*p.times,nT=(p.a+p.b)*p.times,tot=A+B,H=.72*a.h*a.e.width;
    // 川の中の位置 s（-1〜1）は、上から a の分、b の分にちょうど分かれる
    const at=(s,x)=>{const c=a.e.wave*(.34*Math.sin(x*1.5+t*.22)+.16*Math.sin(x*2.9-t*.17+1)),w=H*(.62+.38*Math.sin(x*1.15-t*.13+2)*a.e.wave),q=a.e.wave*.05*Math.sin(x*4+s*5+t*.5);return c*a.h+s*w+q};
    const M=a.small?36:64,X=j=>mix(-a.w*1.02,a.w*1.02,j/M),edge=s=>Array.from({length:M+1},(_,j)=>[X(j),at(s,X(j))]),area=(s0,s1,c,al)=>{const u=edge(s0),d=edge(s1).reverse();g.beginPath();[...u,...d].forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();const G=g.createLinearGradient(-a.w,0,a.w,0);for(let i=0;i<5;i++)G.addColorStop(i/4,css(blend(c[0],c[1],.5+.5*Math.sin(i*1.7+t*.3)),al));g.fillStyle=G;g.fill()};
    const cut=-1+2*A/tot,ca=[a.k(0),a.k(1)],cb=[a.k(2),a.k(3)];area(-1,cut,ca,.13);area(cut,1,cb,.13);
    for(let i=0;i<nT;i++){const isA=i<na,s0=-1+2*i/nT,s1=-1+2*(i+1)/nT,c=isA?ca:cb,z=(isA?i:i-na)%2,col=blend(c[0],c[1],z?.75:.1);area(s0+.12/nT,s1-.12/nT,c,.08+.1*z);const L=a.small?2:Math.max(2,Math.min(6,Math.round(60/nT)));for(let l=0;l<L;l++){const s=mix(s0,s1,(l+.5)/L);g.beginPath();for(let j=0;j<=M;j++){const x=X(j),y=at(s,x);j?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=css(col,.35);g.lineWidth=a.l;g.stroke()}
     // 1本に同じ数ずつ流れる光
     const G=glow(blend(col,W,.35)),m=a.small?7:12;for(let j=0;j<m;j++){const f=fract((j+i*.618%1+.25*Math.sin(j*5+i*3))/m+i*.381+t*(.035+.012*((i*7)%5)/5)),x=mix(-a.w*1.05,a.w*1.05,f),s=mix(s0,s1,.5+.32*Math.sin(j*2.1+i));for(let q=0;q<4;q++)G(g,x-q*.02,at(s,x-q*.02),clamp(.5/nT,.012,.05)*(1-q*.18)*1.6,.95-q*.22)}}
    g.beginPath();edge(cut).forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.strokeStyle=css(W,.85);g.lineWidth=a.l*1.6;g.stroke()}
   else if(p.mode==='prop'){const {kx,ky,y0}=wing(),k=a.e.k,n=p.N;for(const s of[-1,1]){for(let i=1;i<=n;i++){const x=12*i/n,y=prop(k,x),X=s*x*kx,Y=y0-y*ky,c=a.line(i/n),on=Math.exp(-Math.pow((x-a.e.x)/(9/n+.25),2)),w=a.e.wave*.07*Math.sin(t*.8+x*.6)*s;const G=g.createLinearGradient(0,y0,0,Y);G.addColorStop(0,css(c,.05));G.addColorStop(1,css(blend(c,W,.25*on),.6+.4*on));g.strokeStyle=G;const wd=kx*12/n;for(let q=0;q<4;q++){const u=X+(q/4-.375)*wd*.8;g.beginPath();g.moveTo(X*.5,y0);g.bezierCurveTo(X*.5,mix(y0,Y,.25)+w,u-w,mix(y0,Y,.6),u,Y);g.lineWidth=a.l*(1+on*1.4);g.stroke()}
      const gl=glow(blend(c,W,.3));gl(g,X,Y,.05+.05*on,.75+.25*on);for(let q=0;q<3;q++){const f=fract(t*.12+q/3+i*.27),b=1-f,u=X,px=b*b*b*X*.5+3*b*b*f*X*.5+3*b*f*f*(u-w)+f*f*f*u,py=b*b*b*y0+3*b*b*f*(mix(y0,Y,.25)+w)+3*b*f*f*mix(y0,Y,.6)+f*f*f*Y;gl(g,px,py,.02,.9)}}
     g.beginPath();g.moveTo(0,y0);g.lineTo(s*12*kx,y0-prop(k,12)*ky);g.strokeStyle=css(W,.55);g.lineWidth=a.l;g.stroke()}glow(a.k(0))(g,0,y0,.25,.6)}
   else{const {u,v}=cross(),K=a.e.area,n=p.N,lo=Math.max(1,K/12),rect=(x,c,al,fill)=>{const y=inv(K,x);g.beginPath();g.rect(-x*u,-y*v,2*x*u,2*y*v);if(fill){g.fillStyle=css(c,fill);g.fill()}g.strokeStyle=css(blend(c,W,.2),al);g.stroke();return y};g.lineWidth=a.l*1.1;const hi=12,l0=Math.min(lo,hi*.98);for(let i=0;i<n;i++){const f=i/(n-1),x=l0*Math.pow(hi/l0,f),c=a.line(f),b=.45+.4*Math.sin(f*7-t*1.1);rect(x,c,b,.02+.02*b);for(const sx of[-1,1])for(const sy of[-1,1])glow(c)(g,sx*x*u,sy*inv(K,x)*v,.035,b+.3)}
    for(const sx of[-1,1])for(const sy of[-1,1]){g.beginPath();for(let j=0;j<=60;j++){const x=.9*Math.pow(14/.9,j/60),X=sx*x*u,Y=sy*inv(K,x)*v;j?g.lineTo(X,Y):g.moveTo(X,Y)}g.strokeStyle=css(W,.5);g.stroke()}
    // えらんだ長方形：中の光は、形が変わってもいつも同じ数
    const x=a.e.x,y=inv(K,x);g.lineWidth=a.l*2.4;rect(x,blend(a.k(1),W,.4),1,.1);const m=p.area*2,q=glow(blend(a.k(1),W,.4));for(const sx of[-1,1])for(const sy of[-1,1])for(let i=0;i<m/ (a.small?2:1);i++){const fx=fract(i*.7548777+.02*Math.sin(t*.7+i)),fy=fract(i*.5698403+.02*Math.cos(t*.6+i*2));q(g,sx*fx*x*u,sy*fy*y*v,.026,.85)}}},
  guide(g,label){const p=a.p;if(p.mode==='ratio'){const x=-a.w*.0,H=.72*a.h*a.e.width,at=s=>{const c=a.e.wave*(.34*Math.sin(x*1.5+a.t*.22)+.16*Math.sin(x*2.9-a.t*.17+1)),w=H*(.62+.38*Math.sin(x*1.15-a.t*.13+2)*a.e.wave);return c*a.h+s*w},c=-1+2*A/(A+B);label('a',x,at((c-1)/2),`${p.a*p.times}\\text{本}`,{size:1.15});label('b',x,at((c+1)/2),`${p.b*p.times}\\text{本}`,{size:1.15})}
   else if(p.mode==='prop'){const {kx,ky,y0}=wing(),y=prop(p.k,p.x),X=p.x*kx,Y=y0-y*ky;g.strokeStyle='#ffe2a6';g.lineWidth=2*a.g;g.beginPath();g.moveTo(0,y0);g.lineTo(X,y0);g.lineTo(X,Y);g.stroke();label('x',X/2,y0+.06,`x=${num(p.x)}`);label('y',X+.13,(y0+Y)/2,`y=${num(y)}`)}
   else{const {u,v}=cross(),y=inv(p.area,p.x);g.strokeStyle='#ffe2a6';g.lineWidth=2.5*a.g;g.strokeRect(0,-y*v,p.x*u,y*v);label('x',p.x*u/2,.07,`x=${num(p.x)}`);label('y',Math.min(a.w-.14,p.x*u+.15),clamp(-y*v/2,-a.h+.08,0),`y${Math.abs(y-+y.toFixed(2))<1e-9?'=':'\\fallingdotseq '}${num(y)}`);if(p.x*u>.3)label('s',p.x*u/2,Math.max(-y*v/2,-a.h*.6),`${p.area}\\,\\mathrm{cm^2}`,{size:.85})}}
 }},
 learn:{
  about:'「{関係|かんけい}」を{切|き}りかえて、{比|ひ}・{比例|ひれい}・{反比例|はんぴれい}のちがいをくらべましょう。',
  tex(p){if(p.mode==='ratio'){const g=gcd(p.a,p.b),A=p.a*p.times,B=p.b*p.times;return[{note:'流れの本{数|すう}の{比|ひ}',tex:`${A}:${B}=${p.a/g}:${p.b/g}`},{note:'{比|ひ}の{値|あたい}',tex:`${A}\\div ${B}=${frac(p.a,p.b)}`},{note:'両方に同じ{数|かず}をかけても、{比|ひ}は等しい',tex:`${p.a}:${p.b}=(${p.a}\\times ${p.times}):(${p.b}\\times ${p.times})`}]}
   if(p.mode==='prop')return[{note:'{比例|ひれい}の式',tex:`y=${num(p.k)}\\times x`},{note:`$x=${num(p.x)}$ の時`,tex:`y=${num(p.k)}\\times ${num(p.x)}=${num(prop(p.k,p.x))}`}];const y=inv(p.area,p.x);return[{note:'{反比例|はんぴれい}の式',tex:`x\\times y=${p.area},\\quad y=${p.area}\\div x`},{note:`横が ${num(p.x)}cm の時のたて`,tex:`y=${p.area}\\div ${num(p.x)}${Math.abs(y-+y.toFixed(2))<1e-9?'=':'\\fallingdotseq '}${num(y)}`}]},
  table(p){if(p.mode==='ratio'){const l=[1,2,3,4,5,6];return{head:['何倍',...l],rows:[['前',...l.map(k=>p.a*k)],['後ろ',...l.map(k=>p.b*k)],['{比|ひ}の{値|あたい}',...l.map(()=>`$${frac(p.a,p.b)}$`)]]}}const l=[1,2,3,4,6,8,12];return{head:['$x$',...l],rows:p.mode==='prop'?[['$y$',...l.map(x=>num(prop(p.k,x)))],['$y\\div x$',...l.map(()=>num(p.k))]]:[['$y$',...l.map(x=>num(inv(p.area,x)))],['$x\\times y$',...l.map(()=>p.area)]]}},
  ask:['$x$ を2倍にした時、$y$ が2倍になるのはどれですか。$\\frac{1}{2}$ になるのはどれですか。','3:5 と{等|ひと}しい{比|ひ}を、3つ作りましょう。','面積が同じ長方形で、たてと横を{等|ひと}しくできるのはどんな時ですか。']
 },
 check(){let ok=true;for(let x=1;x<13;x++)for(let k=1;k<9;k++)ok&&=Math.abs(prop(k,2*x)-2*prop(k,x))<1e-9&&Math.abs(inv(k*6,2*x)*2-inv(k*6,x))<1e-9&&Math.abs(x*inv(k*6,x)-k*6)<1e-9;return[['比例は2倍で2倍、反比例は2倍で半分',ok],['比の値',frac(6,10)===frac(3,5)]]}
}};
