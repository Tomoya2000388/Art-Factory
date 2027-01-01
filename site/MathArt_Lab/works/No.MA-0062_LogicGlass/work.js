// 論理のステンドグラス：ガラスの1枚1枚を全体集合 U の要素とし、条件 A・B に合うかどうかで光らせる
export default ({TAU,PI,GOLD,clamp,mix,num,signed,css,blend,glow,random,noise})=>{
 const OPS={and:(a,b)=>a&&b,or:(a,b)=>a||b,na:(a,b)=>!a,xor:(a,b)=>a!==b,imp:(a,b)=>!a||b,nor:(a,b)=>!(a||b)};
 const TEX={and:'A\\cap B',or:'A\\cup B',na:'\\overline{A}',xor:'(A\\cap\\overline{B})\\cup(\\overline{A}\\cap B)',imp:'\\overline{A}\\cup B',nor:'\\overline{A\\cup B}'};
 const inC=(c,x,y)=>Math.hypot(x-c[0],y-c[1])<=c[2],cir=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&v[2]>0?[clamp(v[0],-2,2),clamp(v[1],-2,2),clamp(v[2],.12,1.6)].map(n=>+n.toFixed(3)):undefined;
 const cmp=(s,x,c)=>s==='ge'?x>=c:x<=c,sg={ge:'\\geqq',le:'\\leqq'};
 // 母点からガラスの形を作る（ボロノイ分割：いちばん近い母点ごとに区切る）
 const panes=(S,w,h)=>S.map(([x,y],i)=>{let P=[[-w,-h],[w,-h],[w,h],[-w,h]];const near=S.map(([u,v],j)=>[(u-x)**2+(v-y)**2,u,v,j]).filter(q=>q[3]!==i&&q[0]>1e-9).sort((p,q)=>p[0]-q[0]).slice(0,26);
  for(const [d,u,v] of near){const nx=u-x,ny=v-y,c=(u*u+v*v-x*x-y*y)/2,o=[];for(let k=0;k<P.length;k++){const A=P[k],B=P[(k+1)%P.length],fa=A[0]*nx+A[1]*ny-c,fb=B[0]*nx+B[1]*ny-c;if(fa<=0)o.push(A);if(fa*fb<0){const t=fa/(fa-fb);o.push([mix(A[0],B[0],t),mix(A[1],B[1],t)])}}P=o;if(!P.length)break}return P});
 // 一次不等式の時の x：画面の左右が -10 〜 10
 return {
 hint:'2つの輪や境目をひっぱると、光る所が変わります',colors:['#ff4f7b','#2f9bff','#ffd36b','#3fd6a8'],glow:.4,still:5,
 params:[
  {k:'cond',ja:'条件',type:'pick',opts:[['set','2つの集合'],['ineq','一次不等式']],v:'set',main:true},
  {k:'op',ja:'光らせる所',type:'pick',opts:[['and','A かつ B'],['or','A または B'],['na','A でない'],['xor','片方だけ'],['nor','どちらでもない'],['imp','A ならば B']],v:'or',main:true},
  {k:'glass',ja:'ガラスの割り方',type:'pick',opts:[['rose','ばら窓'],['shard','かけら'],['hex','六角']],v:'rose',main:true},
  {k:'n',ja:'ガラスの枚数',min:60,max:700,step:10,v:380,main:true,nice:[200,620]},
  {k:'a',ja:'A の境目',tex:'a',min:-9,max:9,step:.5,v:-3,main:true,if:p=>p.cond==='ineq'},
  {k:'as',ja:'A の向き',type:'pick',opts:[['ge','以上'],['le','以下']],v:'ge',main:true,if:p=>p.cond==='ineq'},
  {k:'b',ja:'B の境目',tex:'b',min:-9,max:9,step:.5,v:4,main:true,if:p=>p.cond==='ineq'},
  {k:'bs',ja:'B の向き',type:'pick',opts:[['ge','以上'],['le','以下']],v:'le',main:true,if:p=>p.cond==='ineq'},
  {k:'A',ja:'A の輪',type:'data',v:[-.36,.02,.64],clean:cir},{k:'B',ja:'B の輪',type:'data',v:[.36,.02,.64],clean:cir},
  {k:'dark',ja:'光らないガラスの明るさ',min:0,max:.5,step:.02,v:.12},
  {k:'sun',ja:'光のゆらぎ',min:0,max:1,step:.05,v:.6},
 ],
 presets:[
  {ja:'重なる光',p:{op:'and',A:[-.28,0,.78],B:[.28,0,.78],n:520}},
  {ja:'三日月',p:{op:'xor',glass:'shard',A:[-.12,.05,.8],B:[.22,-.1,.62],n:560},colors:['#ffd773','#ffb347','#ff5d8f','#8a6bff']},
  {ja:'反例をさがす',p:{op:'imp',A:[-.1,0,.42],B:[.22,0,.72],n:480},colors:['#ff8fd8','#66e0ff','#b48cff','#7f8cff']},
  {ja:'光の帯',p:{cond:'ineq',op:'and',glass:'hex',a:-4,b:5,n:600},colors:['#2be0a8','#0fd4ff','#b6f5ff','#5b5bff']},
  {ja:'夜の外がわ',p:{op:'nor',glass:'shard',A:[-.5,.25,.5],B:[.5,-.25,.5],n:640},colors:['#ff4d3d','#ff8a3c','#ffc861','#7a5cff']}],
 create(a){let key='',C=[],T=0;
  const build=()=>{const p=a.p,k=[p.glass,p.n,a.w.toFixed(3),a.h.toFixed(3),a.seed].join();if(k===key)return;key=k;const w=a.w*1.02,h=a.h*1.02,n=Math.round(a.small?p.n*.8:p.n),S=[],R=a.random('glass');
   if(p.glass==='rose'){const far=Math.hypot(w,h),dr=Math.sqrt(4*w*h/n)*1.02;S.push([0,0]);for(let i=1,r=dr;r<far+dr;i++,r+=dr){const m=Math.max(6,Math.round(TAU*r/dr/6)*6);for(let j=0;j<m;j++){const q=(j+(i%2)/2)/m*TAU,x=Math.cos(q)*r,y=Math.sin(q)*r;if(Math.abs(x)<w&&Math.abs(y)<h)S.push([x,y])}}}
   else if(p.glass==='hex'){const s=Math.sqrt(4*w*h/n/.866),v=s*.866;for(let j=0,y=-h+v/2;y<h;y+=v,j++)for(let x=-w+(j%2?s:s/2);x<w;x+=s)S.push([x,y])}
   else{const dr=Math.sqrt(4*w*h/n);for(let i=0;i<n;i++){let b=null,d=-1;for(let k=0;k<9;k++){const q=[R.range(-w,w),R.range(-h,h)];let m=9;for(const s of S)m=Math.min(m,Math.hypot(s[0]-q[0],s[1]-q[1]));if(m>d){d=m;b=q}}S.push(b)}}
   const P=panes(S,w,h),old=C;C=S.map(([x,y],i)=>{const q=P[i];let cx=0,cy=0;for(const v of q){cx+=v[0]/q.length;cy+=v[1]/q.length}const e=q.map(v=>[mix(v[0],cx,.075),mix(v[1],cy,.075)]);return{x,y,cx,cy,P:e,z:R(),v:0,A:0,B:0}}).filter(c=>c.P.length>2)};
  const X=c=>c.x/a.w*10,test=c=>a.p.cond==='set'?[inC(a.p.A,c.x,c.y),inC(a.p.B,c.x,c.y)]:[cmp(a.p.as,X(c),a.p.a),cmp(a.p.bs,X(c),a.p.b)];
  const count=()=>{build();let A=0,B=0,AB=0,L=0;for(const c of C){const [x,y]=test(c);A+=x;B+=y;AB+=x&&y;L+=OPS[a.p.op](x,y)}return{U:C.length,A,B,AB,L}};
  const ringMove=(k,x,y)=>{const v=a.p[k];a.set(k,[clamp(x,-a.w,a.w),clamp(y,-a.h,a.h),v[2]])};let from=null;
  return {
  facts:count,
  step(dt){build();T+=dt;const f=1-Math.exp(-(a.real||dt)*5);for(const c of C){const [x,y]=test(c);c.v+=(OPS[a.p.op](x,y)-c.v)*f;c.A+=(x-c.A)*f;c.B+=(y-c.B)*f}},
  handles(){const p=a.p;if(p.cond==='ineq')return['a','b'].map((k,i)=>({id:k,x:p[k]/10*a.w,y:i?.35:-.35,move:x=>a.set(k,clamp(x/a.w*10,-9,9))}));
   return['A','B'].flatMap((k,i)=>{const [x,y,r]=p[k],s=i?1:-1;return[{id:k,x,y,move:(u,v)=>ringMove(k,u,v)},{id:k+'r',x:x+s*r*.8,y:y-r*.6,move:(u,v)=>a.set(k,[x,y,clamp(Math.hypot(u-x,v-y),.12,1.6)])}]})},
  down(x,y,id){if(a.p.cond!=='set')return;const k=inC(a.p.B,x,y)&&!(inC(a.p.A,x,y)&&Math.hypot(x-a.p.A[0],y-a.p.A[1])<Math.hypot(x-a.p.B[0],y-a.p.B[1]))?'B':inC(a.p.A,x,y)?'A':null;if(k)from={id,k,dx:a.p[k][0]-x,dy:a.p[k][1]-y}},
  move(x,y,id){if(from?.id===id)ringMove(from.k,x+from.dx,y+from.dy)},up(){from=null},
  draw(g,t){build();const p=a.p,W=[255,255,255];
   for(const c of C){const sh=.5+.5*noise(c.x*1.3+t*.16,c.y*1.3-t*.1,c.z*.6),q=(1-p.sun)*.6+p.sun*sh*sh*1.25;let col=blend(blend(a.k(3),a.k(0),c.A),blend(a.k(1),a.k(2),c.A),c.B);col=blend(col,a.k(Math.floor(c.z*4)),.1);
    const b=mix(p.dark*(.5+c.z*.7),(.3+.62*q)*(.72+.3*c.z),c.v);g.beginPath();c.P.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.fillStyle=css(blend(col,[0,0,0],1-Math.min(1,b*1.05)));g.fill();
    // 1枚の中のかすかな面の違い
    if(c.v>.04&&!a.small)for(let i=0;i<c.P.length;i+=2){const u=c.P[i],v=c.P[(i+1)%c.P.length];g.fillStyle=css(W,c.v*(.02+.16*((c.z*7+i*.37)%1)*q));g.beginPath();g.moveTo(c.cx,c.cy);g.lineTo(...u);g.lineTo(...v);g.fill()}
    if(c.v>.05){g.strokeStyle=css(blend(col,W,.5),c.v*(.15+.5*q));g.lineWidth=a.l*.8;g.beginPath();c.P.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.stroke()}
    // 「A ならば B」の反例
    const no=p.op==='imp'?c.A*(1-c.B):0;if(no>.1){const s=.018+.006*Math.sin(t*2+c.z*9);g.strokeStyle=css(W,no);g.lineWidth=a.l*2;g.beginPath();g.moveTo(c.cx-s,c.cy-s);g.lineTo(c.cx+s,c.cy+s);g.moveTo(c.cx+s,c.cy-s);g.lineTo(c.cx-s,c.cy+s);g.stroke()}}
   g.globalCompositeOperation='lighter';g.lineWidth=a.l*2.4;if(p.cond==='set')['A','B'].forEach((k,i)=>{const [x,y,r]=p[k];g.strokeStyle=css(blend(a.k(i),W,.55),.9);g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();const q=t*.3*(i?-1:1)+i*PI;glow(blend(a.k(i),W,.4))(g,x+Math.cos(q)*r,y+Math.sin(q)*r,.07,1)});
   else['a','b'].forEach((k,i)=>{const x=a.e[k]/10*a.w;g.strokeStyle=css(blend(a.k(i),W,.55),.9);g.beginPath();g.moveTo(x,-a.h);g.lineTo(x,a.h);g.stroke();glow(blend(a.k(i),W,.4))(g,x,Math.sin(t*.4+i*2)*a.h*.9,.08,1)})},
  guide(g,label){const p=a.p;if(p.cond==='set'){const [A,B]=[p.A,p.B];g.fillStyle='rgba(0,0,0,.6)';for(const [x,y] of[[A[0]-A[2]*.6,A[1]+A[2]*.5],[B[0]+B[2]*.6,B[1]+B[2]*.5]]){g.beginPath();g.arc(x,y,17*a.g,0,TAU);g.fill()}label('A',A[0]-A[2]*.6,A[1]+A[2]*.5,'A',{size:1.3});label('B',B[0]+B[2]*.6,B[1]+B[2]*.5,'B',{size:1.3});label('U',-a.w*.93,-a.h*.86,'U',{size:1.3})}
   else{const y=a.h*.72;g.fillStyle='rgba(0,0,0,.72)';g.fillRect(-a.w,y-.17,2*a.w,.34);g.strokeStyle='#fff';g.beginPath();g.moveTo(-a.w,y);g.lineTo(a.w,y);g.stroke();for(let i=-8;i<=8;i+=4){const x=i/10*a.w;g.beginPath();g.moveTo(x,y-.02);g.lineTo(x,y+.02);g.stroke();label('x'+i,x,y+.09,`${i}`)}
    ['a','b'].forEach((k,i)=>{const x=p[k]/10*a.w,s=p[k+'s']==='ge'?1:-1,h=y-.05-i*.05;g.strokeStyle=css(a.k(i));g.lineWidth=3*a.g;g.beginPath();g.moveTo(x,y);g.lineTo(x,h);g.lineTo(s*a.w,h);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(x,y,4.5*a.g,0,TAU);g.fill();label('L'+k,x+s*.1,h-.06,i?'B':'A')})}}
 }},
 learn:{live:true,
  about:'ガラスの1枚1枚が、全体集合 $U$ の要素です。$n(A)$ は、$A$ の条件に合うガラスの枚数です。',
  tex(p,f){const o=[],full=f?.U!==undefined;if(p.cond==='ineq'){const l=(k,s)=>({tex:`2x${num(-2*p[k])[0]==='-'?'':'+'}${num(-2*p[k])}${sg[p[s]]}0\\iff x${sg[p[s]]}${num(p[k])}`});const lin=(k,s)=>p[k]===0?`2x${sg[p[s]]}0\\iff x${sg[p[s]]}0`:l(k,s).tex;o.push({note:'条件 A',tex:lin('a','as')},{note:'条件 B',tex:lin('b','bs')});
     let r;const {a:u,b:v}=p;if(p.as!==p.bs){const lo=p.as==='ge'?u:v,hi=p.as==='ge'?v:u;r=lo<hi?`${num(lo)}\\leqq x\\leqq ${num(hi)}`:lo===hi?`x=${num(lo)}`:'\\text{解なし}'}else r=`x${sg[p.as]}${num(p.as==='ge'?Math.max(u,v):Math.min(u,v))}`;o.push({note:'A かつ B（連立不等式の解）',tex:r})}
   o.push({note:'光っている所',tex:TEX[p.op]+(full?`\\quad n=${f.L}`:'')});if(!full)return o;
   o.push({note:'和集合の要素の個数',tex:`\\begin{aligned}n(A\\cup B)&=n(A)+n(B)-n(A\\cap B)\\\\&=${f.A}+${f.B}-${f.AB}=${f.A+f.B-f.AB}\\end{aligned}`});
   const ab=f.AB===f.A,ba=f.AB===f.B;o.push({note:'このガラス全体で見ると',tex:`A\\Rightarrow B\\text{ は${ab?'真':`偽（反例 ${f.A-f.AB} 枚）`}},\\quad B\\Rightarrow A\\text{ は${ba?'真':`偽（反例 ${f.B-f.AB} 枚）`}}`},{note:'A は B であるための',tex:`\\text{${ab&&ba?'必要十分条件':ab?'十分条件（必要条件ではない）':ba?'必要条件（十分条件ではない）':'必要条件でも十分条件でもない'}}`});return o},
  ask:['「A または B」の光らない所と、「A でない、かつ B でない」所をくらべてみましょう（ド・モルガンの法則）。','A の輪を B の中にすっぽり入れると、「A ならば B」の反例はどうなりますか。','「A ならば B」では、A でないガラスはなぜ光るのでしょう。'],
  more:()=>[{note:'ド・モルガンの法則',tex:'\\overline{A\\cup B}=\\overline{A}\\cap\\overline{B},\\quad \\overline{A\\cap B}=\\overline{A}\\cup\\overline{B}'},{note:'対偶（元の命題と真偽が一致する）',tex:'(A\\Rightarrow B)\\iff(\\overline{B}\\Rightarrow\\overline{A})'}]
 },
 check(){const R=random('c'),S=Array.from({length:60},()=>[R.range(-1,1),R.range(-1,1)]),P=panes(S,1,1),area=q=>Math.abs(q.reduce((s,v,i)=>{const w=q[(i+1)%q.length];return s+v[0]*w[1]-v[1]*w[0]},0)/2);const T=[0,1].flatMap(x=>[0,1].map(y=>[!!x,!!y]));return[['ガラスがすきまなく並ぶ',Math.abs(P.reduce((s,q)=>s+area(q),0)-4)<1e-6],['ド・モルガン',T.every(([x,y])=>OPS.nor(x,y)===(!x&&!y))],['ならば',T.every(([x,y])=>OPS.imp(x,y)===!(x&&!y))]]}
}};
