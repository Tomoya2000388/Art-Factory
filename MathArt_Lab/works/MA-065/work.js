// 二次不等式の窓：放物線と水平線をくらべ、不等式に合う x の所だけ光の幕がひらく
export default ({TAU,clamp,mix,num,coef,signed,css,blend,glow,noise,frac})=>{
 const f=(p,x)=>p.a*x*x+p.b*x+p.c,OP={gt:['>',(y,k)=>y>k],ge:['\\geqq',(y,k)=>y>=k],lt:['<',(y,k)=>y<k],le:['\\leqq',(y,k)=>y<=k]};
 const solve=p=>{const a=p.a,b=p.b,c=+(p.c-p.k).toFixed(6);let D=+(b*b-4*a*c).toFixed(6);if(!a)return{D:null,c,x:b?[-c/b]:[]};if(Math.abs(D)<1e-6)D=0;const s=Math.sqrt(Math.max(D,0));return{D,c,x:D<0?[]:D===0?[-b/2/a]:[(-b-s)/2/a,(-b+s)/2/a].sort((u,v)=>u-v)}};
 // 解を区間の並びで返す [左,右]（端がない時は ±Infinity）、point＝1点だけ、hole＝1点だけ除く
 const range=p=>{const {x}=solve(p),up=p.op[0]==='g',eq=p.op[1]==='e',I=Infinity,mid=(l,r)=>OP[p.op][1](f(p,l===-I?(r===I?0:r-1):r===I?l+1:(l+r)/2),p.k),cut=[-I,...x,I],o=[];
  if(p.a&&x.length===1){const s=(p.a>0)===up;return s?eq?{list:[[-I,I]]}:{list:[[-I,x[0]],[x[0],I]],hole:x[0]}:eq?{list:[],point:x[0]}:{list:[]}}
  if(!p.a&&!x.length)return{list:OP[p.op][1](p.c,p.k)?[[-I,I]]:[]};for(let i=0;i<cut.length-1;i++)if(mid(cut[i],cut[i+1]))o.push([cut[i],cut[i+1]]);return{list:o}};
 return {
 hint:'なぞると、放物線と水平線が動きます',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.75,still:5,
 params:[
  {k:'a',ja:'x² の係数',tex:'a',min:-2,max:2,step:.1,v:.3,main:true,nice:[-1,1]},
  {k:'b',ja:'x の係数',tex:'b',min:-4,max:4,step:.1,v:0,main:true,nice:[-2,2]},
  {k:'c',ja:'定数項',tex:'c',min:-5,max:5,step:.1,v:-3,main:true,nice:[-3,3]},
  {k:'k',ja:'水平線の高さ',tex:'k',min:-4,max:4,step:.1,v:1.6,main:true,nice:[-2,2]},
  {k:'op',ja:'不等号',type:'pick',opts:[['gt','より上'],['ge','以上'],['lt','より下'],['le','以下']],v:'lt',main:true},
  {k:'n',ja:'光の糸の数',min:20,max:300,step:5,v:170,main:true,nice:[90,260]},
  {k:'echo',ja:'放物線のこだま',min:0,max:24,v:12,nice:[4,20]},
  {k:'beam',ja:'窓の光',min:0,max:1,step:.05,v:.55},
  {k:'sway',ja:'ゆらぎ',min:0,max:1,step:.05,v:.5},
 ],
 presets:[
  {ja:'二つの窓',p:{a:.6,b:.4,c:-2,k:-.4,op:'gt',n:240},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'月の入り江',p:{a:-.4,b:0,c:2.6,k:-.6,op:'ge',n:220,echo:18},colors:['#ffffff','#cfe4f2','#7cc8ff','#5b8bff','#8a6bff']},
  {ja:'ちょうど接する',p:{a:.5,b:0,c:.5,k:.5,op:'gt',n:260},colors:['#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff']},
  {ja:'かたむいた幕',p:{a:.3,b:1.2,c:-1.6,k:1,op:'lt',n:300,echo:8},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#e6d4ff']}],
 create(a){const U=()=>Math.min(.2,a.w/5.4);let from=null;
  // 糸ごとの光り具合（条件に合うかどうかを、なめらかに追いかける）
  let lit=[];const X=(i,n)=>(((i+.5)/n)*2-1)*a.w/U();
  return {
  step(dt){const n=a.p.n;if(lit.length!==n)lit=Array(n).fill(0);const s=1-Math.exp(-(a.real||dt)*6);for(let i=0;i<n;i++)lit[i]+=(OP[a.p.op][1](f(a.p,X(i,n)),a.p.k)-lit[i])*s},
  handles(){const u=U();return[{id:'k',x:-a.w*.86,y:-a.p.k*u,move:(x,y)=>a.set('k',clamp(-y/u,-4,4))}]},
  down(x,y,id){from??={id,x,y,b:a.p.b,c:a.p.c}},move(x,y,id){if(from?.id!==id)return;const u=U(),d=(x-from.x)/u,A=a.p.a;a.set('b',clamp(from.b-2*A*d,-4,4));a.set('c',clamp(from.c+A*d*d-from.b*d-(y-from.y)/u,-5,5))},up(){from=null},
  draw(g,t){const p=a.p,e=a.e,u=U(),n=lit.length,W=[255,255,255],ky=-e.k*u;g.globalCompositeOperation='lighter';
   // 放物線のこだま
   const curve=(o,al,w,c)=>{g.beginPath();for(let i=0;i<=120;i++){const x=(i/60-1)*a.w/u,y=-(f(e,x)+o)*u;i?g.lineTo(x*u,clamp(y,-3,3)):g.moveTo(x*u,clamp(y,-3,3))}g.strokeStyle=css(c,al);g.lineWidth=w;g.stroke()};
   for(let j=1;j<=p.echo;j++){const s=j/(p.echo+1),d=j*.24+.12*Math.sin(t*.5+j*.5)*p.sway;curve(d*(p.a<0?-1:1)*-1,.75*(1-s),a.l*1.2,a.line(s))}
   // 光の糸：放物線と水平線のあいだ
   g.lineCap='butt';const dx=2*a.w/n;for(let i=0;i<n;i++){const x=X(i,n),v=lit[i],y=-f(e,x)*u,s=i/(n-1),c=a.line(s),z=noise(x*1.1+t*.25,t*.18)*p.sway,b=.55+.45*Math.sin(x*2.1-t*1.1+z*3);
    if(v>.01){const y1=clamp(y,-a.h*1.05,a.h*1.05),G=g.createLinearGradient(0,y1,0,ky+(y1===ky?.001:0));G.addColorStop(0,css(blend(c,W,.5),v*(.5+.45*b)));G.addColorStop(.35,css(c,v*(.36+.5*b)));G.addColorStop(1,css(c,v*.26));g.strokeStyle=G;g.lineWidth=dx*(.28+.3*b);g.beginPath();g.moveTo(x*u,y1);g.lineTo(x*u,ky);g.stroke();
     if(p.beam>0){const far=p.op[0]==='g'?-a.h*1.02:a.h*1.02,B=g.createLinearGradient(0,ky,0,far);B.addColorStop(0,css(c,v*p.beam*.6*b));B.addColorStop(1,css(c,0));g.strokeStyle=B;g.lineWidth=dx*1.02;g.beginPath();g.moveTo(x*u,ky);g.lineTo(x*u,far);g.stroke()}}
    else{g.strokeStyle=css(c,.09);g.lineWidth=a.l;g.beginPath();g.moveTo(x*u,clamp(y,-2.4,2.4));g.lineTo(x*u,ky);g.stroke()}}
   g.lineCap='round';curve(0,.95,a.l*2.6,blend(a.line(.5),W,.65));
   // 水平線
   g.strokeStyle=css(W,.45);g.lineWidth=a.l*1.2;g.beginPath();g.moveTo(-a.w,ky);g.lineTo(a.w,ky);g.stroke();const r=range(p);for(const [l,h] of r.list){g.strokeStyle=css(W,.95);g.lineWidth=a.l*3.4;g.beginPath();g.moveTo(Math.max(-a.w,l*u),ky);g.lineTo(Math.min(a.w,h*u),ky);g.stroke()}
   for(const x of solve(p).x){if(Math.abs(x*u)>a.w)continue;const on=p.op[1]==='e';glow(a.k(4))(g,x*u,ky,.2+.02*Math.sin(t*2),1);g.globalCompositeOperation='source-over';g.fillStyle=on?'#fff':'#000';g.beginPath();g.arc(x*u,ky,.022,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=a.l*2;g.stroke();g.globalCompositeOperation='lighter'}},
  guide(g,label){const p=a.p,u=U(),y=-p.k*u,s=solve(p);g.strokeStyle='rgba(255,255,255,.45)';g.beginPath();g.moveTo(0,-a.h);g.lineTo(0,a.h);g.stroke();g.setLineDash([5*a.g,5*a.g]);g.beginPath();g.moveTo(-a.w,0);g.lineTo(a.w,0);g.stroke();for(const x of s.x){g.beginPath();g.moveTo(x*u,y);g.lineTo(x*u,0);g.stroke()}g.setLineDash([]);label('k',a.w*.88,y-.08,`y=${num(p.k)}`);label('x',a.w*.95,.07,'x');s.x.forEach((x,i)=>label('r'+i,x*u+(s.x.length>1?(i?.1:-.1):0),y+.11,s.x.length>1?(i?'\\beta':'\\alpha'):'\\alpha',{color:'#ffd27a',size:1.2}));if(p.a){const v=-p.b/2/p.a;if(Math.abs(v*u)<a.w&&Math.abs(f(p,v)*u)<a.h)label('f',v*u,-f(p,v)*u+(p.a>0?.12:-.12),'y=f(x)')}}
 }},
 learn:{
  about:'放物線 $y=f(x)$ と水平線 $y=k$ をくらべます。白い丸の中が黒い時は、その点をふくみません。',
  tex(p){const s=solve(p),r=range(p),S=OP[p.op][0],bx=(b)=>b?`${b<0?'-':'+'}${coef(Math.abs(b))}x`:'',cc=c=>c?signed(c):'',poly=c=>(p.a?`${coef(p.a)}x^2`:'')+(p.a?bx(p.b):p.b?`${coef(p.b)}x`:'')+(p.a||p.b?cc(c):num(c)),o=[{note:'不等式',tex:`${poly(p.c)}${S}${num(p.k)}`},{note:'右辺を 0 にする',tex:`${poly(s.c)}${S}0`}];
   if(!p.a)o.push({note:'a = 0 なので、二次不等式ではありません。'});else o.push({note:'判別式と共有点の数',tex:`D=b^2-4a(c-k)${Math.abs(s.D-+s.D.toFixed(3))<1e-9?'=':'\\fallingdotseq '}${num(s.D,3)}\\quad(${s.D>0?'D>0\\text{：2個}':s.D===0?'D=0\\text{：1個}':'D<0\\text{：0個}'})`});
   if(s.x.length)o.push({note:'共有点の x 座標',tex:s.x.map((x,i)=>`${i?'\\beta':'\\alpha'}${Math.abs(x-+x.toFixed(3))<1e-9?'=':'\\fallingdotseq '}${num(x,3)}`).join(',\\quad ')});
   const e=p.op[1]==='e'?'\\leqq ':'<',I=Infinity,sy=x=>s.x.length>1&&x===s.x[1]?'\\beta':'\\alpha';o.push({note:'解',tex:r.point!==undefined?'x=\\alpha':r.hole!==undefined?'\\alpha\\text{ 以外のすべての実数}':!r.list.length?'\\text{解なし}':r.list.map(([l,h])=>l===-I&&h===I?'\\text{すべての実数}':l===-I?`x${e}${sy(h)}`:h===I?`${sy(l)}${e}x`:`${sy(l)}${e}x${e}${sy(h)}`).join(',\\quad ')});return o},
  ask:['水平線を動かして、共有点がちょうど1個になる所をさがしましょう。判別式はいくつですか。','共有点がない時、不等式の解は「解なし」と「すべての実数」のどちらになりますか。何で決まりますか。','「より上」と「以上」で、光る所はどう違いますか。接する時にくらべてみましょう。']
 },
 check(){const v=[];for(const op of['gt','ge','lt','le'])for(const p of[{a:1,b:-1,c:-2,k:0},{a:-1,b:0,c:3,k:-1},{a:.5,b:0,c:1,k:0},{a:0,b:2,c:1,k:3}]){const q={...p,op},r=range(q);let ok=true;for(let x=-6.03;x<6;x+=.1)ok&&=OP[op][1](f(q,x),q.k)===r.list.some(([l,h])=>x>l&&x<h);v.push([`解の区間 ${op} ${p.a}`,ok])}const t={a:1,b:-2,c:1,k:0};v.push(['重解',solve(t).D===0&&range({...t,op:'le'}).point===1&&!range({...t,op:'lt'}).list.length]);return v}
}};
