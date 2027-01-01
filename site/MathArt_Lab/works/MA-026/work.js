// 分数の織り機：3本1組の横のおび（1つめ・2つめ・答え）を、通分した目もりのたて糸でとめて布にする。横の長さはどのおびも同じものさし
export default ({TAU,PI,clamp,mix,css,blend,glow,noise,gcd,lcm,frac,num,mod})=>{
 const F=(a,b)=>`\\dfrac{${a}}{${b}}`,isF=p=>p.mode==='add'||p.mode==='sub';
 // おび1本 = [[始まり,終わり,色,消した印,区切り]…]（1を単位とした長さ）
 const rows=p=>{if(isF(p)){const A=p.a/p.b,C=p.c/p.d;return[[[0,A,0,0,1/p.b]],[[0,C,1,0,1/p.d]],p.mode==='add'?[[0,A,0,0,1/lcm(p.b,p.d)],[A,A+C,1,0,1/lcm(p.b,p.d)]]:[[0,A-C,2,0,1/lcm(p.b,p.d)],[A-C,A,1,1,1/lcm(p.b,p.d)]]]}
  const x=p.x,y=p.y;if(p.mode==='mul')return[[[0,1,3,0,.1]],[[0,x,0,0,x/10]],[[0,x*y,2,0,x/10]]];
  const q=x/y,cut=[];for(let i=0;i<q-1e-9;i++)cut.push([i*y,Math.min(x,(i+1)*y),i%2?2:0,0,y]);return[[[0,y,1,0,y/10]],cut,[[0,q,3,0,1]]]};
 const longest=p=>Math.max(1,...rows(p).flat().map(s=>s[1]));
 return {
 hint:'布をなぞるとゆれます。丸をひっぱると、分数が変わります',colors:['#ff7a8c','#4fc3ff','#ffd28a','#a98bff','#3fe0b8'],glow:.5,still:5,
 params:[
  {k:'mode',ja:'計算',type:'pick',opts:[['add','分数のたし算'],['sub','分数のひき算'],['mul','小数のかけ算'],['div','小数のわり算']],v:'add',main:true},
  {k:'a',ja:'1つめの分子',min:0,max:12,v:2,main:true,nice:[1,7],if:isF},
  {k:'b',ja:'1つめの分母',min:1,max:12,v:3,main:true,nice:[2,8],if:isF},
  {k:'c',ja:'2つめの分子',min:0,max:12,v:3,main:true,nice:[1,7],if:isF},
  {k:'d',ja:'2つめの分母',min:1,max:12,v:4,main:true,nice:[2,9],if:isF},
  {k:'x',ja:'もとの数',min:.1,max:4,step:.1,v:2.4,main:true,nice:[.6,3.6],if:p=>!isF(p)},
  {k:'y',ja:'かける数・わる数',min:.1,max:3,step:.1,v:.6,main:true,nice:[.3,1.9],if:p=>!isF(p)},
  {k:'rep',ja:'横のくり返し',min:1,max:4,v:1,main:true,nice:[1,3]},
  {k:'group',ja:'たてのくり返し',min:1,max:7,v:3,main:true,nice:[2,5]},
  {k:'warp',ja:'たて糸',min:0,max:1,step:.05,v:.6},
  {k:'soft',ja:'布のゆれ',min:0,max:1,step:.05,v:.5},
 ],
 fix(p){if(isF(p)){p.a=Math.min(p.a,p.b);p.c=Math.min(p.c,p.d);if(p.mode==='sub'&&p.c/p.d>p.a/p.b){p.c=Math.floor(p.a/p.b*p.d+1e-9)}}else{if(p.mode==='div')p.y=Math.max(p.y,Math.ceil(p.x/6*10-1e-9)/10);p.rep=Math.min(p.rep,2)}},
 presets:[
  {ja:'細かいしま',p:{a:5,b:6,c:3,d:8,rep:2,group:6},colors:['#ffd773','#e08b3a','#fff1c9','#8fb7c9','#ffb347']},
  {ja:'ひき算の布',p:{mode:'sub',a:4,b:5,c:1,d:3,rep:2,group:4},colors:['#ff8fd8','#7f8cff','#66e0ff','#b48cff','#e6d4ff']},
  {ja:'小数でのびる',p:{mode:'mul',x:2.4,y:1.5,group:4},colors:['#2be0a8','#0fd4ff','#b6f5ff','#2b7bff','#5b5bff']},
  {ja:'何本分とれるか',p:{mode:'div',x:3.6,y:.6,group:3},colors:['#ff4d3d','#ffc861','#ff8a3c','#ff5fa2','#7a5cff']},
  {ja:'ぴったり1の布',p:{a:1,b:2,c:3,d:6,rep:4,group:5},colors:['#4be38a','#b7f06a','#23c4a7','#5aa9ff','#f6e58d']}],
 create(a){const waves=[];let last=-9,Pe=0;const mid=(n,kind,k)=>{let r=Math.floor((n/3-1)/2)*3;while(kind(r)!==k)r++;return r};
  const span=()=>Math.ceil(longest(a.p)-1e-9),geo=()=>{const U=a.w*.98/(Pe*a.p.rep),n=a.p.group*3,rh=2*a.h*.97/n;return{U,n,rh,x0:0,y0:-a.h*.97,kind:r=>Math.floor(r/3)%2===a.p.group%2?2-r%3:r%3}};
  const lift=(x,y,t)=>{let d=a.e.soft*(.016*Math.sin(x*3.1+t*.9+y*2)+.02*noise(x*1.4,y*1.7,t*.35));for(const [X,Y,T] of waves){const q=Math.hypot(x-X,y-Y),f=q-(t-T)*.8;d+=.05*Math.exp(-f*f*45)*Math.exp(-(t-T)*.8)}return d};
  return {
  step(dt){const s=span();Pe=Pe?Pe+(s-Pe)*(1-Math.exp(-(a.real||dt)*6)):s;if(Math.abs(Pe-s)<.002)Pe=s},
  down(x,y){waves.push([x,y,a.t]);last=a.t;if(waves.length>6)waves.shift()},move(x,y){if(a.t-last>.16)this.down(x,y)},
  handles(){Pe||=span();const p=a.p,{U,n,rh,x0,y0,kind}=geo(),y=k=>y0+(mid(n,kind,k)+.5)*rh;if(isF(p))return[{id:'a',x:x0+p.a/p.b*U,y:y(0),move:x=>a.set('a',clamp(Math.round((x-x0)/U*p.b),0,p.b))},{id:'c',x:x0+p.c/p.d*U,y:y(1),move:x=>a.set('c',clamp(Math.round((x-x0)/U*p.d),0,p.d))}];return[{id:'x',x:x0+p.x*U,y:y(1),move:x=>a.set('x',clamp((x-x0)/U,.1,4))}]},
  draw(g,t){Pe||=span();while(waves.length&&t-waves[0][2]>4)waves.shift();const p=a.p,{U,n,rh,x0,y0,kind}=geo(),R=rows(p),W=[255,255,255],P=Math.max(1,span()),reps=p.rep+(Pe>P?0:0),ck=isF(p)?1/lcm(p.b,p.d):.1,N=Math.round(P/ck),dens=clamp(22/(N*reps),.22,1);g.globalCompositeOperation='lighter';
   // 横の1区間を、ゆれる帯として塗る
   const strip=(xa,xb,y,h,fill,line,la)=>{const m=Math.max(2,Math.ceil((xb-xa)/.07)),top=[],bot=[];for(let i=0;i<=m;i++){const x=mix(xa,xb,i/m);top.push([x,y-h+lift(x,y,t)]);bot.push([x,y+h+lift(x,y+.1,t)])}g.beginPath();top.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));for(let i=m;i>=0;i--)g.lineTo(...bot[i]);g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=a.l*la;g.stroke()}return[top,bot,m]};
   for(let r=0;r<n;r++){const y=y0+(r+.5)*rh,k=kind(r),h=rh*(k===2?.5:.6);for(let u=0;u<reps;u++)for(const sg of[1,-1]){const X=x0+sg*u*P*U;
     strip(Math.min(X,X+sg*P*U),Math.max(X,X+sg*P*U),y,rh*.46,css(a.k(3),.035),css(a.k(3),.16),.8);
     for(const [s,e,c,gone,cut] of R[k]){if(e-s<1e-9)continue;const C=a.k(c),xa=X+sg*(sg>0?s:e)*U,xb=X+sg*(sg>0?e:s)*U,b=.5+.2*Math.sin(t*.7+r*.9+u);if(gone){g.setLineDash([.02,.02]);strip(xa,xb,y,h,css(C,.05),css(C,.8),1);g.setLineDash([]);continue}
      const G=g.createLinearGradient(sg>0?xa:xb,0,sg>0?xb:xa,0);G.addColorStop(0,css(C,.24+.3*b));G.addColorStop(.5,css(blend(C,W,.12),.18+.2*b));G.addColorStop(1,css(C,.3+.36*b));const [top,bot,m]=strip(xa,xb,y,h,G,css(blend(C,W,.45),.8),1.1);
      // おびの中の細い糸
      g.beginPath();const L=a.small?3:6;for(let j=1;j<L;j++){const f=j/L;for(let i=0;i<=m;i++){const v=mix(top[i][1],bot[i][1],f);i?g.lineTo(top[i][0],v):g.moveTo(top[i][0],v)}}g.strokeStyle=css(blend(C,W,.3),.26);g.lineWidth=a.l*.8;g.stroke();
      // 区切り
      const q=Math.round((e-s)/cut);if(q>1&&q<140){g.beginPath();for(let i=1;i<q;i++){const x=X+sg*(s+i*cut)*U,z=lift(x,y,t);g.moveTo(x,y-h+z);g.lineTo(x,y+h+z)}g.strokeStyle=css(W,.5*Math.min(1,18/q));g.lineWidth=a.l*1.2;g.stroke()}}}}
   // たて糸：通分した目もりの1つずつ。1本おきに、おびの上と下を通る
   if(a.e.warp>.01){const C=a.k(4);for(const over of[0,1]){g.beginPath();for(let u=0;u<reps;u++)for(let i=0;i<=N;i++){if(i===N&&u<reps-1)continue;for(const sg of i+u?[1,-1]:[1]){const x=x0+sg*(u*P+i*ck)*U;for(let r=0;r<n;r++){const y=y0+(r+.5)*rh;if((i+r)%2===over){const z=lift(x,y,t);g.moveTo(x,y-rh*(over?.5:.62)+z);g.lineTo(x,y+rh*(over?.5:.62)+z)}}}}g.strokeStyle=css(over?C:blend(C,W,.5),a.e.warp*(over?.22:.75)*dens);g.lineWidth=a.l*(over?1:1.8);g.stroke()}
    const kn=glow(blend(C,W,.5));if(N*reps*n<900)for(let u=0;u<reps;u++)for(let i=0;i<=N;i++)for(let r=0;r<=n;r++)for(const sg of i+u?[1,-1]:[1]){const x=x0+sg*(u*P+i*ck)*U,y=y0+r*rh;if((i+r)%2===0)kn(g,x,y+lift(x,y,t),.018,a.e.warp*dens*(.6+.4*Math.sin(t+i+r*2)))}}},
  guide(g,label){const p=a.p,{U,n,rh,x0,y0,kind}=geo(),k0=Math.floor((n/3-1)/2)*3,Yk=k=>y0+(mid(n,kind,k)+.5)*rh,Y=i=>y0+(k0+i+.5)*rh;g.fillStyle='rgba(0,0,0,.66)';g.beginPath();g.rect(-a.w,-a.h,2*a.w,2*a.h);g.rect(x0,Y(0)-rh/2,span()*U,rh*3);g.fill('evenodd');g.strokeStyle='#fff';g.lineWidth=1.5*a.g;for(let i=0;i<=span();i++){const x=x0+i*U;g.beginPath();g.moveTo(x,Y(0)-rh*.5);g.lineTo(x,Y(2)+rh*.5);g.stroke();label('u'+i,clamp(x,-a.w+.06,a.w-.06),Math.min(a.h-.05,Y(2)+rh*.5+.06),String(i),{size:.9})}
   const size=clamp(rh*2.4,.7,.95),S=isF(p)?[F(p.a,p.b),F(p.c,p.d),F(...answer(p))]:p.mode==='mul'?['1',num(p.x),num(p.x*p.y)]:[num(p.y),num(p.x),num(p.x/p.y)];S.forEach((s,i)=>{const e=Math.max(...rows(p)[i].map(v=>v[1]));label('r'+i,x0+U*Math.max(.12,(i===2&&p.mode==='sub'?rows(p)[2][0][1]:e)/2),Yk(i),`\\colorbox{black}{$${s.replaceAll('dfrac','frac')}$}`,{size:1})})}
 }},
 learn:{
  about:'白い{線|せん}の{間|あいだ}が「1」です。右も左も同じもようです。長さをくらべられるように、おびのはしをまん中でそろえています。',
  tex(p){if(isF(p)){const L=lcm(p.b,p.d),x=p.a*L/p.b,y=p.c*L/p.d,[n,m]=answer(p),s=p.mode==='add'?'+':'-',w=Math.floor(n/m);const o=[{note:`{通分|つうぶん}すると、どちらも $\\frac{1}{${L}}$ のいくつ分かで表せます`,tex:`${F(p.a,p.b)}=${F(x,L)},\\quad ${F(p.c,p.d)}=${F(y,L)}`},{note:'{計算|けいさん}',tex:`${F(p.a,p.b)}${s}${F(p.c,p.d)}=${F(x,L)}${s}${F(y,L)}=${F(n,m)}${gcd(n,m)>1&&n?`=${frac(n,m)}`:''}`}];if(n>m&&n%m)o.push({note:'{帯分数|たいぶんすう}で表すと',tex:`${w}${frac(n%m,m)}`});return o}
   if(p.mode==='mul')return[{note:`もとの数を「1」と見た時の ${num(p.y)} にあたる長さ`,tex:`${num(p.x)}\\times ${num(p.y)}=${num(p.x*p.y)}`},{note:p.y<1?'1より小さい数をかけると、{積|せき}はもとの数より小さくなります':p.y>1?'1より大きい数をかけると、{積|せき}はもとの数より大きくなります':'1をかけても、数は{変|か}わりません'}];
   const X=Math.round(p.x*10),Y=Math.round(p.y*10),q=p.x/p.y,ok=Math.abs(q-+q.toFixed(2))<1e-9;return[{note:`${num(p.x)} の中に ${num(p.y)} がいくつ分あるか`,tex:`${num(p.x)}\\div ${num(p.y)}${ok?'=':'\\fallingdotseq '}${num(q)}`},{note:'わられる数とわる数の両方を10倍しても、{商|しょう}は同じ',tex:`${X}\\div ${Y}${ok?'=':'\\fallingdotseq '}${num(q)}`}]},
  table(p){if(isF(p))return{head:['もとの分数','2倍','3倍','4倍'],rows:[[p.a,p.b],[p.c,p.d]].map(([n,m])=>[1,2,3,4].map(k=>`$\\frac{${n*k}}{${m*k}}$`))};return{head:['数',...[.5,.8,1,1.2,2].map(v=>(p.mode==='mul'?'× ':'÷ ')+v)],rows:[[num(p.x),...[.5,.8,1,1.2,2].map(v=>num(p.mode==='mul'?p.x*v:p.x/v))]]}},
  ask:['大きさが同じで、{分母|ぶんぼ}がちがう分数を見つけましょう。','たして、ぴったり1になる組をいくつ作れますか。','小数のかけ算で、{答|こた}えがもとの数より小さくなるのはどんな時ですか。']
 },
 check(){let ok=true;for(let b=1;b<13;b++)for(let d=1;d<13;d++)for(let x=0;x<=b;x++)for(let y=0;y<=d;y++){const p={mode:'add',a:x,b,c:y,d},[n,m]=answer(p),r=rows(p);ok&&=Math.abs(n/m-x/b-y/d)<1e-9&&Math.abs(r[2][1][1]-n/m)<1e-9}const q=rows({mode:'div',x:2.4,y:.6});return[['通分した答えとおびの長さ',ok],['2.4の中に0.6が4つ',q[1].length===4]]}
};
function answer(p){const L=lcm(p.b,p.d);return[p.a*L/p.b+(p.mode==='sub'?-1:1)*p.c*L/p.d,L]}
};
