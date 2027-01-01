// 二項定理の花：(a+b)^n を1回かけるごとに枝が2つに分かれる。枝の先には、そこへ来る道の数（二項係数）だけ花びらがひらく
export default ({TAU,PI,GOLD,clamp,mix,rad,ease,mod,num,coef,paren,css,blend,glow})=>{
 const C=(n,k)=>{if(k<0||k>n)return 0;let v=1;for(let i=1;i<=k;i++)v=v*(n-k+i)/i;return Math.round(v)};
 const term=(p,k)=>C(p.n,k)*p.a**(p.n-k)*p.b**k,sum=p=>{let s=0;for(let k=0;k<=p.n;k++)s+=term(p,k);return s};
 const pw=(x,k)=>k===0?'':k===1?x:`${x}^{${k}}`,mono=(c,n,k)=>`${c===1&&n?'':c}${pw('a',n-k)}${pw('b',k)}`;
 const spot=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isInteger)&&v[0]>=0&&v[0]<=10&&v[1]>=0&&v[1]<=v[0]?[...v]:undefined;
 return {
 hint:'花を押すと、そこへ続く道だけが光ります',colors:['#ff5d8f','#ffb347','#b48cff','#2de2c5','#3aa0ff'],glow:.55,still:7,
 params:[
  {k:'n',ja:'次数',tex:'n',min:1,max:10,v:7,main:true,nice:[4,9]},
  {k:'mode',ja:'見る式',type:'pick',opts:[['open','展開'],['frac','分数式'],['same','等式の確認']],v:'open',main:true},
  {k:'a',ja:'a の値',tex:'a',min:-3,max:3,step:1,v:1,main:true,nice:[1,3]},
  {k:'b',ja:'b の値',tex:'b',min:-3,max:3,step:1,v:1,main:true,nice:[1,3]},
  {k:'spread',ja:'枝のひろがり',unit:'°',min:60,max:340,v:172,main:true,nice:[120,340]},
  {k:'size',ja:'花の大きさ',min:.4,max:1.8,step:.05,v:1,nice:[.7,1.4]},
  {k:'inner',ja:'とちゅうの花',min:0,max:1,step:.05,v:.75},
  {k:'flow',ja:'道を走る光',min:0,max:120,v:60},
  {k:'sel',ja:'選んだ花',type:'data',v:[0,0],clean:spot},
  {k:'clear',ja:'全部の道を見る',type:'action',main:true,run:a=>a.set('sel',[0,0],true)},
 ],
 fix(p){if(p.sel&&p.sel[0]>p.n)p.sel=[0,0]},
 presets:[
  {ja:'円くひらく',p:{n:8,spread:336,size:1.1}},
  {ja:'夜の大樹',p:{n:10,spread:150,size:.8},colors:['#2be0a8','#b6f5ff','#5b5bff','#0fd4ff','#2b7bff']},
  {ja:'まん中への道',p:{n:8,spread:180,sel:[8,4]},colors:['#ffd773','#ff9a76','#fff1c9','#ffb347','#e08b3a']},
  {ja:'消えた中の項',p:{n:5,mode:'same',spread:220,size:1.4},colors:['#ff4d3d','#7a5cff','#ffc861','#ff8a3c','#ff5fa2']}],
 create(a){let born=0,seeds=null;
  const geo=()=>{const s=rad(a.e.spread),full=clamp((a.e.spread-170)/110),n=a.p.n,oy=mix(a.h*.84,0,full),R=mix(Math.min(a.h*1.5,a.w*.9/Math.max(.55,Math.sin(Math.min(s,PI)/2))),Math.min(a.w,a.h)*.84,full);return{s,oy,R,n}};
  const at=(k,j,G=geo())=>{const r=G.R*Math.pow(k/G.n,.94)*(k===G.n?1:.985),q=(j-k/2)/G.n*G.s-PI/2;return[Math.cos(q)*r,Math.sin(q)*r+G.oy,q]};
  const lit=(k,j)=>{const [K,J]=a.p.sel;if(!K)return 1;return k<=K&&C(k,j)&&J-j>=0&&J-j<=K-k?C(k,j)*C(K-k,J-j)/C(K,J):0};
  const use=j=>a.p.mode==='same'?(j===0||j===a.p.n?1:.1):a.p.mode==='frac'?(j===0?.08:1):1;
  const bend=(p,q,f)=>{const m=[(p[0]+q[0])/2,(p[1]+q[1])/2-.02],u=1-f;return[u*u*p[0]+2*u*f*m[0]+f*f*q[0],u*u*p[1]+2*u*f*m[1]+f*f*q[1]]};
  return {
  replay(){born=0},step(dt){born+=dt;seeds||=(R=>Array.from({length:120},()=>({z:R(),q:R(),p:Array.from({length:10},()=>R())})))(a.random('flow'))},
  down(x,y){const G=geo();let b=null,d=.16;for(let k=1;k<=G.n;k++)for(let j=0;j<=k;j++){const q=at(k,j,G),e=Math.hypot(q[0]-x,q[1]-y);if(e<d){d=e;b=[k,j]}}a.set('sel',b&&String(b)!==String(a.p.sel)?b:[0,0])},
  draw(g,t){const p=a.p,G=geo(),n=G.n,W=[255,255,255],col=(k,j)=>blend(a.k(0),a.k(1),k?j/k:.5),gr=born*2.1;g.globalCompositeOperation='lighter';
   const big=Math.max(...Array.from({length:n+1},(_,k)=>Math.abs(term(p,k))),1e-9);
   for(let k=0;k<n;k++)for(let j=0;j<=k;j++){const P=at(k,j,G),on=clamp(gr-k);if(on<=0)continue;for(const d of[0,1]){const Q=at(k+1,j+d,G),v=p.sel[0]?lit(k,j)*(lit(k+1,j+d)>0?C(p.sel[0]-k-1,p.sel[1]-j-d)/Math.max(1,C(p.sel[0]-k,p.sel[1]-j)):0):1/(1+k*.22),c=a.k(d),e=bend(P,Q,on),m=[(P[0]+Q[0])/2,(P[1]+Q[1])/2-.02];
     g.strokeStyle=css(blend(c,col(k+1,j+d),.4),p.sel[0]?.07+.88*Math.sqrt(v):.3+.45*v);g.lineWidth=a.l*(p.sel[0]?.8+7*v:.8+3.4*v);g.beginPath();g.moveTo(...P);g.quadraticCurveTo(...m.map((x,i)=>mix(P[i],x,on)),...e);g.stroke()}}
   // 道を走る光：左右どちらへ進むかで、着く花が決まる
   if(seeds)for(let i=0;i<p.flow;i++){const s=seeds[i],u=mod(t*(.09+.05*s.z)+s.q,1)*n,k=Math.min(n-1,Math.floor(u)),K=p.sel[0]||n;if(u>gr||k>=K)continue;let j=0,ok=true;if(p.sel[0]){let left=p.sel[1];for(let x=0;x<k;x++){const pr=left/(K-x);if(s.p[x]<pr){j++;left--}}const d=s.p[k]<left/(K-k)?1:0;const q=bend(at(k,j,G),at(k+1,j+d,G),u-k);glow(blend(a.k(d),W,.3))(g,...q,.035,.95)}else{for(let x=0;x<k;x++)j+=s.p[x]<.5?1:0;const d=s.p[k]<.5?1:0,q=bend(at(k,j,G),at(k+1,j+d,G),u-k);glow(blend(a.k(d),W,.3))(g,...q,.028,.85)}}
   // 花：花びらの枚数＝二項係数
   for(let k=1;k<=n;k++)for(let j=0;j<=k;j++){const last=k===n,m=C(k,j),[x,y,q0]=at(k,j,G),me=p.sel[0]===k&&p.sel[1]===j,on=ease(clamp(gr-k+.35)*1.2)*(last?1:p.inner)*(last?use(j):1)*(p.sel[0]?(me?1:lit(k,j)>0?.5:.16):1);if(on<.01)continue;
    const gap=G.R*Math.pow(k/n,.94)*G.s/n,w=last?.62+.38*Math.sqrt(Math.abs(term(p,j))/big):.8,R=Math.min(gap*(last?.72:.5),G.R/n*(last?1.3:.5),.34)*p.size*(.52+.48*Math.min(1,Math.log2(m+1)/6))*w*(me?1.25:1),c=col(k,j),L=m<=14?R*.95:R*1.5/Math.sqrt(m/3.2),tw=t*.12*(j%2?1:-1);
    if(m>1||!last)glow(c)(g,x,y,R*1.25,on*.35);const breathe=.94+.06*Math.sin(t*1.1+j+k);
    for(let i=0;i<m;i++){const r=m<=14?0:R*.86*Math.sqrt((i+.3)/m),q=(m<=14?i/m*TAU:i*GOLD)+tw+q0,l=L*breathe,wd=m<=14?Math.min(l*.36,l*Math.sin(PI/Math.max(m,3))*.8):l*.32,cs=Math.cos(q),sn=Math.sin(q),pt=(u,v)=>[x+cs*u-sn*v,y+sn*u+cs*v],cc=blend(c,a.k(2+(i%3)),m<=14?.12:.38*i/m);
     g.fillStyle=css(cc,on*(m<=14?.46:.46));g.beginPath();g.moveTo(...pt(r,0));g.quadraticCurveTo(...pt(r+l*.55,wd),...pt(r+l,0));g.quadraticCurveTo(...pt(r+l*.55,-wd),...pt(r,0));g.fill();if(R>.03){g.strokeStyle=css(blend(cc,W,.5),on*(m<=40?.8:.6));g.lineWidth=a.l*.7;g.stroke()}}
    glow(blend(c,W,.4))(g,x,y,R*.3+.008,on)}
   const r0=at(0,0,G);glow(blend(a.k(0),a.k(1),.5))(g,r0[0],r0[1],.1,.9)},
  guide(g,label){const G=geo(),n=G.n;for(let j=0;j<=n;j++){const [x,y,q]=at(n,j,G);if(n>7&&a.w<1.2&&j%2)continue;g.fillStyle='rgba(0,0,0,.72)';g.beginPath();g.arc(x,y,15*a.g,0,TAU);g.fill();label('c'+j,x,y,`${C(n,j)}`,{color:a.p.mode==='same'&&j&&j<n||a.p.mode==='frac'&&!j?'#888':'#fff'})}const m=at(1,0,G),k=at(1,1,G);label('a',m[0]*.55-.05,(m[1]+G.oy)/2,'a',{color:css(blend(a.k(0),[255,255,255],.4)),size:1.2});label('b',k[0]*.55+.05,(k[1]+G.oy)/2,'b',{color:css(blend(a.k(1),[255,255,255],.4)),size:1.2})}
 }},
 learn:{
  about:'左の枝が $a$、右の枝が $b$ をかけることを表します。花びらの枚数は、根もとからその花まで来る道の数です。いちばん外の花の大きさは、$a$、$b$ に数を入れた時の項の大きさも表します。',
  tex(p){const n=p.n,all=Array.from({length:n+1},(_,k)=>mono(C(n,k),n,k)),wrap=(l,h)=>{const o=[];for(let i=0;i<l.length;i+=4)o.push((i?'&\\quad+':'')+l.slice(i,i+4).join('+'));return`\\begin{aligned}${h}&=${o.join('\\\\')}\\end{aligned}`},L=(p.a+p.b)**n;
   if(p.mode==='frac'){const q=Array.from({length:n},(_,k)=>mono(C(n,k+1),n-1,k)),v=p.b?((p.a+p.b)**n-p.a**n)/p.b:null;return[{note:'a のn乗を引くと、残りの項は全部 b を約分できる（b ≠ 0）',tex:n>1?wrap(q,`\\dfrac{(a+b)^{${n}}-a^{${n}}}{b}`):'\\dfrac{(a+b)-a}{b}=1'},{note:'数を入れる',tex:v===null?'b=0\\text{ の時、左の分数式は考えられない}':`\\dfrac{${num(L)}-${paren(p.a**n)}}{${p.b}}=${num(v)}`}]}
   if(p.mode==='same'){const r=p.a**n+p.b**n;return[{note:'この等式は、いつも正しい？',tex:n===1?'a+b=a+b':`(a+b)^{${n}}\\overset{?}{=}a^{${n}}+b^{${n}}`},{note:`a = ${p.a}、b = ${p.b} を入れてみる`,tex:`\\text{左辺 }${num(L)},\\quad\\text{右辺 }${num(r)}\\quad(${L===r?'\\text{一致}':'\\text{一致しない}'})`},{note:n===1?'1次の時は、いつも成り立つ恒等式です。':L===r?'一致しても、証明にはなりません。ほかの数では、暗くなった花の分だけずれます。':'1つでも合わない例（反例）があれば、恒等式ではないと言い切れます。'}]}
   const o=[{note:'二項定理で展開',tex:wrap(all,n===1?'(a+b)':`(a+b)^{${n}}`)}];if(p.sel[0]){const [k,j]=p.sel;o.push({note:'選んだ花まで来る道の数',tex:`{}_{${k}}\\mathrm{C}_{${j}}=${C(k,j)}\\quad(${mono(C(k,j),k,j)}\\text{ の係数})`})}else o.push({note:'k 番目（0 から数える）の項',tex:`{}_{${n}}\\mathrm{C}_{k}\\,a^{${n}-k}b^{k}`});
   o.push({note:`a = ${p.a}、b = ${p.b} の時`,tex:`(${p.a}${p.b<0?'-':'+'}${Math.abs(p.b)})^{${n}}=${num(L)}`});return o},
  ask:['となり合う2つの花の枚数をたすと、1つ外の花の枚数になります。なぜでしょう。','$a=1,\\ b=1$ の時、外の花びらを全部たすといくつですか。','「等式の確認」で、左右が一致する $a,b$ をさがしましょう。1つ見つかれば、恒等式だと言えますか。']
 },
 check(){let ok=true;for(let n=1;n<=10;n++)for(let k=1;k<n;k++)ok&&=C(n,k)===C(n-1,k-1)+C(n-1,k);return[['パスカルの三角形',ok],['展開の合計',sum({n:7,a:2,b:-3})===(-1)**7&&sum({n:5,a:3,b:2})===3125],['道の数',C(10,5)===252]]}
}};
