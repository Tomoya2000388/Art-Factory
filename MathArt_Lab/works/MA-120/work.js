// カントールのシャンデリア：区間のまん中を取り去る操作をくり返す。輪に巻いた帯（シャンデリア）、まっすぐな幕、悪魔の階段として見せる
export default ({TAU,PI,clamp,num,css,blend,glow,mod,ease})=>{
 // fat 型で、第 i 段に取り去る1本の長さ。合計が cut になる：Σ 2^{i-1} g_i = cut
 const fatG=(p,i)=>p.cut*2**-i*2**-(i-1);
 const memo=new Map,levels=(p,N)=>{const k=[p.kind,p.cut.toFixed(4),N].join();if(memo.has(k))return memo.get(k);if(memo.size>60)memo.clear();const o=[[[0,1]]];for(let n=1;n<=N;n++){const q=[];for(const [x,l] of o[n-1]){const g=p.kind==='fat'?fatG(p,n):l*p.cut,s=(l-g)/2;q.push([x,s],[x+s+g,s])}o.push(q)}memo.set(k,o);return o};
 const measure=(p,n)=>p.kind==='fat'?1-p.cut*(1-2**-n):(1-p.cut)**n,dim=p=>p.kind==='fat'?1:Math.log(2)/Math.log(2/(1-p.cut));
 // 悪魔の階段（カントール関数）
 const stair=(p,x,N=14)=>{let a=0,l=1,y=0;for(let n=1;n<=N;n++){const g=p.kind==='fat'?fatG(p,n):l*p.cut,s=(l-g)/2;if(x<a+s)l=s;else if(x>a+s+g){y+=2**-n;a+=s+g;l=s}else return y+2**-n}return y+2**-N*clamp((x-a)/l)};
 return {
 hint:'横になぞると、取り去る大きさが変わります',colors:['#ffd28a','#ff8a6b','#ff6fb5','#8a6bff','#3aa0ff'],glow:.8,still:5,
 params:[
  {k:'view',ja:'見え方',type:'pick',opts:[['ring','シャンデリア（輪）'],['drop','幕'],['stair','悪魔の階段']],v:'ring',main:true},
  {k:'kind',ja:'取り去り方',type:'pick',opts:[['same','いつも同じ割合'],['fat','だんだん小さく']],v:'same',main:true},
  {k:'cut',ja:'取り去る大きさ',min:.05,max:.9,step:.005,v:.335,main:true,nice:[.18,.6]},
  {k:'n',ja:'段の数',tex:'n',min:1,max:10,v:8,main:true,nice:[6,9]},
  {k:'sym',ja:'輪に並べる数',min:1,max:12,v:5,main:true,nice:[3,8],if:p=>p.view==='ring'},
  {k:'twist',ja:'段ごとのねじれ',min:-1,max:1,step:.02,v:.16,main:true,nice:[-.5,.5],if:p=>p.view==='ring'},
  {k:'zoom',ja:'近づき続ける速さ',min:0,max:1,step:.05,v:.35,main:true,if:p=>p.view==='drop'&&p.kind==='same'},
  {k:'sway',ja:'ゆれ',min:0,max:1,step:.05,v:.5,nice:[.2,.8]},
  {k:'thread',ja:'段をつなぐ糸',min:0,max:1,step:.05,v:.55},
  {k:'thick',ja:'帯の太さ',min:.1,max:1,step:.05,v:.45,nice:[.2,.7]},
  {k:'more',ja:'もう1段取り去る',type:'action',main:true,run:a=>a.set('n',a.p.n>=10?1:a.p.n+1,true)},
 ],
 presets:[
  {ja:'どこまでも同じ幕',p:{view:'drop',n:9,zoom:.5,cut:.335},colors:['#0fd4ff','#2b7bff','#b6f5ff','#2be0a8','#5b5bff']},
  {ja:'悪魔の階段',p:{view:'stair',n:9,cut:.335},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'長さが半分残るちり',p:{kind:'fat',cut:.5,n:9,sym:3,twist:.1},colors:['#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff']},
  {ja:'星の冠',p:{view:'ring',cut:.5,n:8,sym:9,twist:.5,thick:.3},colors:['#ffffff','#cfe4f2','#8fb7ff','#b48cff','#ff8fd8']},
  {ja:'細い光の林',p:{view:'drop',n:8,cut:.18,zoom:0,thick:.25},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']}],
 create(a){let grow=0,zp=0,from=null;const P=()=>({kind:a.p.kind,cut:a.e.cut});
  return{
  replay(){grow=0},step(dt){grow+=dt;if(a.p.view==='drop'&&a.p.kind==='same')zp+=dt*a.p.zoom*.35},
  down(x,y,id){from??={id,x}},move(x,y,id){if(from?.id!==id)return;a.set('cut',clamp(a.p.cut+(x-from.x)*.35,.05,.9));from.x=x},up(){from=null},
  draw(g,t){const p=P(),N=a.p.n,L=levels(p,N),f=grow*3.2;g.globalCompositeOperation='lighter';g.lineCap='butt';const on=n=>clamp(f-n*.8),tw=a.e.thread;
   if(a.p.view==='ring'){const R0=.17,R1=Math.min(1,a.w)*.95,S=a.p.sym,dr=(R1-R0)/(N+1),B=S>1?.965:1;const ang=(x,n,s)=>((x-.5)*B+s)/S*TAU-PI/2+n*a.e.twist*.35+a.e.sway*.12*Math.sin(t*.5-n*.45)+t*.04,rr=n=>R0+dr*(n+.5);
    for(let s=0;s<S;s++)for(let n=0;n<=N;n++){const q=on(n);if(!q)continue;const c=a.line(N?n/N:0),w=.6+.4*Math.sin(t*1.3-n*.8+s);
     for(let i=0;i<L[n].length;i++){const [x,l]=L[n][i],A=ang(x,n,s),Z=ang(x+l,n,s),r=rr(n),tl=clamp(l*r*TAU/S*12,.35,1);g.beginPath();g.arc(0,0,r,A,Math.max(Z,A+.0025));g.strokeStyle=css(c,.9*q*w*tl+.1);g.lineWidth=dr*a.e.thick;g.stroke();
      if(n<N&&tw>.01&&on(n+1)){const e=[L[n+1][i*2],L[n+1][i*2+1]],r2=rr(n+1)-dr*a.e.thick*.5,r1=r+dr*a.e.thick*.5,D=blend(c,a.line((n+1)/N),.5);for(const [v,z] of e){const A1=ang(v,n,s),A2=ang(v+z,n,s),B1=ang(v,n+1,s),B2=ang(v+z,n+1,s);g.beginPath();g.arc(0,0,r1,A1,A2);g.arc(0,0,r2,B2,B1,true);g.closePath();g.fillStyle=css(D,tw*.42*on(n+1)*w);g.fill()}for(const [u,v] of[[x,e[0][0]],[x+l,e[1][0]+e[1][1]],[x+e[0][1],e[0][0]+e[0][1]],[e[1][0],e[1][0]]]){const a1=ang(u,n,s),a2=ang(v,n+1,s);g.beginPath();g.moveTo(Math.cos(a1)*r1,Math.sin(a1)*r1);g.lineTo(Math.cos(a2)*r2,Math.sin(a2)*r2);g.strokeStyle=css(D,tw*.5*on(n+1)*clamp(.3+tl));g.lineWidth=a.l*.8;g.stroke()}}
      if(n===N){const m=ang(x+l/2,n,s);glow(c)(g,Math.cos(m)*(r+dr*.4),Math.sin(m)*(r+dr*.4),clamp(l*r*TAU/S*.9,.018,.07),q*(.5+.5*Math.sin(t*2+i*1.7+s)))}}}glow(a.k(0))(g,0,0,.2,.7)}
   else if(a.p.view==='drop'){const W=a.w*.94,top=-a.h*.9,H=a.h*1.8,k=(1-p.cut)/2,zoom=a.p.kind==='same',fz=zoom?mod(zp,1):0,sc=k**-fz,M=N+1,rows=zoom?N+.5:M,dy=H/rows;
    // 左はしに向かって近づく。1段ぶん近づくと、もとと同じ絵になる
    for(let n=0;n<=N;n++){const y=top+(n-fz+.3)*dy,ed=clamp((n-fz+1)*1.0)*clamp((N-n+fz+ (zoom?0:1))*1.0),q=on(n)*ed;if(q<=0)continue;const c=a.c((n+(zoom?Math.floor(zp):0))*.11),c2=a.c((n+1+(zoom?Math.floor(zp):0))*.11),sw=(x,Y)=>x+a.e.sway*.025*Math.sin(t*.9+Y*2.4+x*1.5),h=dy*a.e.thick;
     for(let i=0;i<L[n].length;i++){const [x,l]=L[n][i],X=-W+2*W*x*sc,w=2*W*l*sc;if(X>a.w*1.1)break;const X0=sw(X,y),X1=sw(X+w,y),u=.6+.4*Math.sin(t*1.2-n*.9+X*2),G=g.createLinearGradient(0,y,0,y+h);G.addColorStop(0,css(blend(c,[255,255,255],.35),q*u));G.addColorStop(1,css(c,q*u*.35));g.fillStyle=G;g.fillRect(X0,y,Math.max(X1-X0,a.l),h);
      if(n<N&&tw>.01){const e=[L[n+1][i*2],L[n+1][i*2+1]],Y=y+dy;for(const [v,z] of e){const A=-W+2*W*v*sc,Z=A+2*W*z*sc;g.beginPath();g.moveTo(sw(A,y),y+h);g.lineTo(sw(A,Y),Y);g.lineTo(sw(Z,Y),Y);g.lineTo(sw(Z,y),y+h);g.closePath();g.fillStyle=css(c2,tw*.42*q*u);g.fill()}}
      if(n===N)glow(c)(g,(X0+X1)/2,y+h,clamp(w*.8,.015,.08),q*(.5+.5*Math.sin(t*2+i)))}}}
   else{const W=Math.min(a.w*.92,1.55),H=.84*a.h,X=x=>-W+2*W*x,Y=y=>H-2*H*y;
    for(let n=1;n<=N;n++){const q=on(n);if(!q)continue;const c=a.line((n-1)/Math.max(1,N-1));g.strokeStyle=css(c,.16*q+.08*Math.sin(t-n)*q+.06);/* 第 n 近似の折れ線 */g.lineWidth=a.l*1.1;g.beginPath();L[n].forEach(([x,l],i)=>{const y0=i/2**n,y1=(i+1)/2**n;i?g.lineTo(X(x),Y(y0)):g.moveTo(X(x),Y(y0));g.lineTo(X(x+l),Y(y1))});g.stroke();
     // 取り去った区間の上では平ら。下へ光の幕をおろす
     for(let i=0;i<L[n].length;i+=2){const A=L[n][i],B=L[n][i+1],x0=A[0]+A[1],x1=B[0],y=(i+1)/2**n,w=.6+.4*Math.sin(t*1.1-n*.7+i),G=g.createLinearGradient(0,Y(y),0,H);G.addColorStop(0,css(c,.55*q*w));G.addColorStop(1,css(c,.03*q));g.fillStyle=G;g.fillRect(X(x0),Y(y),Math.max(X(x1)-X(x0),a.l*.6),H-Y(y));g.strokeStyle=css(blend(c,[255,255,255],.5),q);g.lineWidth=a.l*2;g.beginPath();g.moveTo(X(x0),Y(y));g.lineTo(X(x1),Y(y));g.stroke()}}
    const u=mod(t*.07,1),y=stair(p,u);glow([255,255,255])(g,X(u),Y(y),.1,1);g.fillStyle=css([255,255,255],.9);for(const [x,l] of L[N])g.fillRect(X(x),H+.03,Math.max(2*W*l,a.l*.8),.035)}},
  guide(g,label){const p={kind:a.p.kind,cut:a.p.cut},N=a.p.n,L=levels(p,N);if(a.p.view==='stair'){const W=Math.min(a.w*.92,1.55),H=.84*a.h;[[.5,'\\tfrac12'],[.25,'\\tfrac14'],[.75,'\\tfrac34']].forEach(([y,s])=>{const x=[.25,.5,.75].indexOf(y),q=x===1?.5:L[Math.min(2,N)]?(()=>{if(N<2)return null;const A=L[2];return x===0?(A[0][0]+A[0][1]+A[1][0])/2:(A[2][0]+A[2][1]+A[3][0])/2})():null;if(q!=null)label('y'+y,-W+2*W*q,H-2*H*y-.06,s)});label('o',-W,H+.0-.04,'0',{size:.8});label('e',W,-H-.05,'1',{size:.8})}
   else for(let n=0;n<=Math.min(N,5);n++){const v=measure(p,n);if(a.p.view==='ring'){const R1=Math.min(1,a.w)*.95,dr=(R1-.17)/(N+1),r=.17+dr*(n+.5);label('m'+n,0,-r,num(v,3),{size:.8})}else{const dy=a.h*1.8/(a.p.kind==='same'?N+.5:N+1);label('m'+n,a.w*.84,-a.h*.9+(n+.3)*dy+dy*.2,`|C_{${n}}|=${num(v,3)}`,{size:.8})}}}
 }},
 learn:{
  about:'長さ1の区間から、まん中を取り去ることをくり返します。シャンデリアでは、中心から外へ1段ずつ進み、同じ図を輪の形に並べています。全部の段で残る点の集まりがカントール集合です。',
  tex(p){const q=p,d=dim(q),o=[{note:`${p.n} 段めの集合 $C_{${p.n}}$`,tex:`2^{${p.n}}=${2**p.n}\\ \\text{本の区間},\\quad m(C_{${p.n}})${q.kind==='fat'?'':`=(1-${num(p.cut,3)})^{${p.n}}`}\\fallingdotseq ${num(measure(q,p.n),5)}`},{note:'カントール集合',tex:'C=\\bigcap_{n=0}^{\\infty}C_n'}];
   if(q.kind==='fat')o.push({note:'取り去る長さの合計と、残る長さ（ルベーグ測度）',tex:`\\sum_{n=1}^{\\infty}\\dfrac{${num(p.cut,3)}}{2^{n}}=${num(p.cut,3)},\\quad m(C)=1-${num(p.cut,3)}=${num(1-p.cut,3)}>0`},{note:'長さが正なのに、どんな小さな区間もふくまない。$1_C$ はリーマン積分できないが、ルベーグ積分はできる',tex:`\\int_0^1 1_C\\,dm=${num(1-p.cut,3)}`});
   else o.push({note:'残る長さ（測度の連続性）',tex:`m(C)=\\lim_{n\\to\\infty}(1-${num(p.cut,3)})^n=0`},{note:'それでも、点の数は実数全体と同じ',tex:'C\\cong\\{0,1\\}^{\\mathbb N},\\quad |C|=2^{\\aleph_0}'},{note:'ハウスドルフ次元（大きさ r の写し2つでできている）',tex:`2r^s=1,\\ r=${num((1-p.cut)/2,4)}\\ \\Rightarrow\\ s=\\dfrac{\\log2}{\\log(1/r)}\\fallingdotseq ${num(d,4)}`});
   if(p.view==='stair')o.push({note:q.kind==='fat'?'カントール関数（連続で、単調に増える）':'悪魔の階段（連続で、ほとんどいたる所で微分が0なのに、0から1へ登る）',tex:q.kind==='fat'?'c(0)=0,\\ c(1)=1':"c'(x)=0\\ \\text{a.e.},\\quad\\int_0^1c'\\,dm=0\\ne1=c(1)-c(0)"});return o},
  table:p=>({head:['段 $n$','区間の本数','残りの長さの合計'],rows:[0,1,2,3,5,8,10,20].map(n=>[n,2**n,num(measure(p,n),6)])}),
  ask:['取り去る割合をどんなに小さくしても、「いつも同じ割合」なら残りの長さは0になります。なぜですか。','$\\tfrac13$ を取り去る時、$\\tfrac14$ はカントール集合に入っています。3進法で $\\tfrac14=0.020202\\dots_{(3)}$ と書いて確かめてください。','悪魔の階段では、微分積分学の基本定理が成り立ちません。どの条件が足りないのでしょう。'],
 },
 check(){const p={kind:'same',cut:1/3},f={kind:'fat',cut:.5},s=L=>L.reduce((m,x)=>m+x[1],0);return[['残りの長さ',Math.abs(s(levels(p,8)[8])-(2/3)**8)<1e-12&&Math.abs(s(levels(f,8)[8])-measure(f,8))<1e-12],['次元は log2/log3',Math.abs(dim(p)-Math.log(2)/Math.log(3))<1e-12],['c(1/4)=1/3',Math.abs(stair(p,.25,40)-1/3)<1e-6],['階段は 1/2 で平ら',stair(p,.4)===.5&&stair(p,.6)===.5],['1/4 はどの段にも残る',levels({kind:'same',cut:1/3},8).every(L=>L.some(([x,l])=>x<=.25&&.25<=x+l))]]}
}};
