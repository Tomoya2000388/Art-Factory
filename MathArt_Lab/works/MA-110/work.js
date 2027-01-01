// グレブナーの階段：イデアルのグレブナー基底をブッフベルガーのアルゴリズムで求め、先頭の単項式が作る階段と、その下に残る単項式（商環の基底）を立方体で描く
export default ({TAU,PI,clamp,num,css,blend,glow,mod,easeOut})=>{
 // 3Dの点を画面へ写す小さなカメラ。なぞると回り、2本の指やホイールで近づく
 const camera=(a,{yaw=.5,pitch=.35,auto=.08,far=5}={})=>{const ids=new Map;let vy=0,vp=0,zoom=1,pinch=0;const o={
  step(dt){if(!ids.size){yaw+=(vy+auto)*dt;pitch=clamp(pitch+vp*dt,-1.5,1.5);vy*=Math.exp(-dt*2.2);vp*=Math.exp(-dt*2.2)}},
  down(x,y,id){ids.set(id,[x,y]);vy=vp=0;pinch=0},
  move(x,y,id){const q=ids.get(id);if(!q)return;const p=(x-q[0])*1.7,r=(y-q[1])*1.5;ids.set(id,[x,y]);if(ids.size>1){const [u,v]=[...ids.values()],d=Math.hypot(u[0]-v[0],u[1]-v[1]);if(pinch)zoom=clamp(zoom*d/pinch,.4,4);pinch=d;return}yaw+=p;pitch=clamp(pitch+r,-1.5,1.5);vy=p*7;vp=r*7},
  up(id){ids.delete(id);pinch=0},wheel(d){zoom=clamp(zoom*Math.exp(-d*.001),.4,4)},
  // 戻り値：画面の x, y、遠近の倍率、手前ほど大きい奥行き
  put([x,y,z],size=1){const c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(pitch),S=Math.sin(pitch),X=c*x+s*z,Z=c*z-s*x,Y=C*y-S*Z,Q=S*y+C*Z,k=far/Math.max(.4,far-Q)*zoom*size*Math.min(1,a.w);return[X*k,-Y*k,k,Q]}};return o};
 const P=32003,inv=a=>{let r=1,e=P-2;a%=P;while(e){if(e&1)r=r*a%P;a=a*a%P;e>>=1}return r};
 // 単項式の順序。正なら a>b
 const ORD={lex:(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2],grlex:(a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]||a[0]-b[0]||a[1]-b[1]||a[2]-b[2],grevlex:(a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]||b[2]-a[2]||b[1]-a[1]};
 const order=p=>p.ord==='w'?(a,b)=>p.w1*(a[0]-b[0])+p.w2*(a[1]-b[1])+p.w3*(a[2]-b[2])||ORD.lex(a,b):ORD[p.ord];
 // 多項式は [係数, [i,j,k]] を大きい順に並べたもの（係数は F_32003）
 const tidy=(f,o)=>{const m=new Map;for(const [c,e] of f){const k=e.join();m.set(k,[((m.get(k)?.[0]||0)+c)%P,e])}return[...m.values()].map(([c,e])=>[mod(c,P),e]).filter(x=>x[0]).sort((x,y)=>o(y[1],x[1]))};
 const times=(f,c,e)=>f.map(([a,b])=>[a*c%P,[b[0]+e[0],b[1]+e[1],b[2]+e[2]]]),monic=f=>{const c=inv(f[0][0]);return f.map(([a,e])=>[a*c%P,e])},divides=(a,b)=>a[0]<=b[0]&&a[1]<=b[1]&&a[2]<=b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const reduce=(f,G,o)=>{const r=[];f=tidy(f,o);while(f.length){const g=G.find(g=>divides(g[0][1],f[0][1]));if(g)f=tidy([...f,...times(g,P-f[0][0],sub(f[0][1],g[0][1]))],o);else r.push(f.shift())}return r};
 const spoly=(f,g,o)=>{const l=f[0][1].map((x,i)=>Math.max(x,g[0][1][i]));return tidy([...times(f,1,sub(l,f[0][1])),...times(g,P-1,sub(l,g[0][1]))],o)};
 const groebner=(F,o)=>{let G=F.map(f=>monic(tidy(f,o))),B=[],steps=0;for(let i=0;i<G.length;i++)for(let j=0;j<i;j++)B.push([j,i]);while(B.length&&steps<900){const deg=([i,j])=>G[i][0][1].reduce((s,x,k)=>s+Math.max(x,G[j][0][1][k]),0);let b=0;for(let k=1;k<B.length;k++)if(deg(B[k])<deg(B[b]))b=k;const [i,j]=B.splice(b,1)[0];if(G[i][0][1].every((x,k)=>!x||!G[j][0][1][k]))continue;steps++;const r=reduce(spoly(G[i],G[j],o),G,o);if(r.length){G.push(monic(r));for(let k=0;k<G.length-1;k++)B.push([k,G.length-1])}}
  G=G.filter((g,i)=>!G.some((h,j)=>j!==i&&divides(h[0][1],g[0][1])&&(h[0][1].join()!==g[0][1].join()||j<i)));return{G:G.map((g,i)=>[g[0],...reduce(g.slice(1),G.filter((_,j)=>j!==i),o)]).sort((a,b)=>o(a[0][1],b[0][1])),steps}};
 // 文字列 'x2+y+z-1' を多項式に
 const parse=s=>[...s.matchAll(/([+-]?)(\d*)((?:[xyz]\d*)*)/g)].filter(m=>m[0]).map(m=>{const e=[0,0,0];for(const v of m[3].matchAll(/([xyz])(\d*)/g))e['xyz'.indexOf(v[1])]+=+(v[2]||1);return[(m[1]==='-'?-1:1)*(m[2]?+m[2]:1),e]});
 const SYS={tri:['x2+y+z-1','x+y2+z-1','x+y+z2-1'],chain:['x3-y','y3-z','z3-x'],sym:['x+y+z','xy+yz+zx-1','xyz-1'],ball:['x2+y2+z2-4','x2+2y2-5','xz-1'],cube:['x3+y2-z','y3+z2-x','z3+x2-y-1'],mix:['x4-yz','y3-xz-1','z2-xy']};
 const mono=e=>['x','y','z'].map((v,i)=>e[i]?v+(e[i]>1?`^{${e[i]}}`:''):'').join('')||'1',show=s=>s.replace(/([xyz])(\d+)/g,'$1^{$2}')+'=0';
 const memo=new Map,solve=p=>{const k=[p.sys,p.ord,...(p.ord==='w'?[p.w1,p.w2,p.w3]:[])].join();if(memo.has(k))return memo.get(k);if(memo.size>80)memo.clear();const o=order(p),r=groebner(SYS[p.sys].map(parse),o),L=r.G.map(g=>g[0][1]),top=[0,1,2].map(i=>Math.min(...L.filter(e=>e.every((x,j)=>j===i||!x)).map(e=>e[i]))),S=[];if(top.every(Number.isFinite))for(let i=0;i<top[0];i++)for(let j=0;j<top[1];j++)for(let m=0;m<top[2];m++){const e=[i,j,m];if(!L.some(l=>divides(l,e)))S.push(e)}S.sort(o);const v={...r,L,S,top,o};memo.set(k,v);return v};
 return {
 hint:'画面をおすと、単項式の順序が変わります',colors:['#3aa0ff','#2de2c5','#ffd28a','#ff8a6b','#ff6fb5'],glow:.6,still:6,
 params:[
  {k:'sys',ja:'連立方程式',type:'pick',opts:[['cube','ねじれ3次'],['tri','2次の三つ組'],['chain','3乗の鎖'],['sym','対称式'],['ball','球と柱'],['mix','4・3・2次']],v:'cube',main:true},
  {k:'ord',ja:'単項式の順序',type:'pick',opts:[['grevlex','grevlex'],['grlex','grlex'],['lex','lex（辞書式）'],['w','重みで決める']],v:'grevlex',main:true},
  {k:'w1',ja:'x の重み',min:1,max:20,v:7,main:true,if:p=>p.ord==='w'},{k:'w2',ja:'y の重み',min:1,max:20,v:4,main:true,if:p=>p.ord==='w'},{k:'w3',ja:'z の重み',min:1,max:20,v:3,main:true,if:p=>p.ord==='w'},
  {k:'gap',ja:'立方体のすきま',min:0,max:.7,step:.02,v:.16,main:true,nice:[.06,.4]},
  {k:'glass',ja:'面の光',min:0,max:1,step:.05,v:.5},
  {k:'path',ja:'小さい順に結ぶ糸',type:'toggle',v:true,main:true},
  {k:'lead',ja:'先頭の単項式の光',min:0,max:1,step:.05,v:.9},
  {k:'pace',ja:'光がのぼる速さ',min:0,max:3,step:.1,v:1,nice:[.5,2]},
 ],
 presets:[
  {ja:'二十七の塔',p:{sys:'chain',ord:'lex',gap:.1},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'同じ解、立方体に',p:{sys:'chain',ord:'grevlex',gap:.3},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'2次の三つ組',p:{sys:'tri',ord:'grevlex',gap:.24},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'かたよった重み',p:{sys:'cube',ord:'w',w1:12,w2:5,w3:2,gap:.12},colors:['#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff']},
  {ja:'4・3・2次の段',p:{sys:'mix',ord:'grlex',gap:.06,glass:.8},colors:['#b48cff','#7f8cff','#ff8fd8','#e6d4ff','#66e0ff']}],
 create(a){const cam=camera(a,{yaw:-.25,pitch:.48,auto:.16,far:6});let roll=0,ly=null,grow=0,cur='',press=null,size=1;
  return{
  replay(){grow=0},step(dt){cam.step(dt);grow+=dt*Math.max(.15,a.p.pace)},
  down(x,y,id){ly=x+y;cam.down(x,y,id);press={x,y,t:0}},move(x,y,id){roll+=(x+y-ly)*1.5;ly=x+y;cam.move(x,y,id);if(press&&Math.hypot(x-press.x,y-press.y)>.03)press=null},
  up(x,y,id){cam.up(id);if(press){const l=['grevlex','grlex','lex','w'];a.set('ord',l[(l.indexOf(a.p.ord)+1)%4],true);press=null}},wheel:d=>cam.wheel(d),
  draw(g,t){const R=solve(a.p),k=[a.p.sys,a.p.ord,a.p.w1,a.p.w2,a.p.w3].join();if(k!==cur){cur=k;grow=Math.min(grow,0)}const S=R.S,n=S.length,M=Math.max(...R.top,1),tall=Math.max(...R.top)>2.5*[...R.top].sort((x,y)=>x-y)[1],sc=tall?1.72*Math.max(a.w,a.h)/M:1.34/Math.max(M,2.2),want=sc;size+=(want-size)*.15;if(grow<.05)size=want;
   // z を上に。中心をそろえる
   const c0=R.top.map(x=>x/2),at=([x,y,z])=>{const v=[(x-c0[0])*size,(z-c0[2])*size,(y-c0[1])*size];return tall?(R.top[2]===M?v:R.top[0]===M?[v[1],v[0],v[2]]:[v[0],v[2],v[1]]):v},put=e=>{const v=at(e);if(!tall)return cam.put(v,1);
    // 細長い塔は、長い方の画面のふちに合わせて寝かせ、軸のまわりに回す
    const q=t*.25+roll,c=Math.cos(q),s=Math.sin(q),X=v[0]*c-v[2]*s,Z=v[0]*s+v[2]*c,l=v[1],u=.12,A=l*Math.cos(u)-X*Math.sin(u)*.6,B=X+l*Math.sin(u)*.5,k=3/(3-Z-l*.35);return a.w>a.h?[A*k,-B*k,k,Z]:[B*k,-A*k,k,Z]};
   const gp=a.e.gap/2,cubes=S.map((e,i)=>({e,i,c:put(e.map(x=>x+.5)),on:easeOut(clamp(grow*6-i*Math.min(.25,5/n)))})).filter(q=>q.on>0).sort((p,q)=>p.c[3]-q.c[3]);
   const FC=[[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],[[0,0,0],[0,1,0],[0,1,1],[0,0,1]],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[0,1,0],[1,1,0],[1,1,1],[0,1,1]]];
   const head=mod(grow*2.2,n+6);
   for(const q of cubes){const s=.5-gp,z=s*q.on,col=a.line(n>1?q.i/(n-1):0),f=Math.exp(-Math.abs(head-q.i)*.9),fs=FC.map(F=>{const v=F.map(u=>put(q.e.map((x,j)=>x+.5+(u[j]*2-1)*z)));return{v,z:v.reduce((m,w)=>m+w[3],0)/4}}).sort((p,r)=>p.z-r.z);
    fs.forEach((F,j)=>{const back=j<3,v=F.v,A=Math.abs((v[1][0]-v[0][0])*(v[3][1]-v[0][1])-(v[1][1]-v[0][1])*(v[3][0]-v[0][0]))/((2*z*size)**2+1e-9);g.beginPath();v.forEach((w,i)=>i?g.lineTo(w[0],w[1]):g.moveTo(w[0],w[1]));g.closePath();if(!back){g.globalCompositeOperation='source-over';g.fillStyle=css([col[0]*.06,col[1]*.06,col[2]*.1],.5);g.fill()}g.globalCompositeOperation='lighter';g.fillStyle=css(col,(back?.06:.1+.42*A)*a.e.glass+f*.3);g.fill();g.strokeStyle=css(blend(col,[255,255,255],back?0:.45+.4*f),back?.16:.85);g.lineWidth=a.l*(back?.8:1.3);g.stroke()});
    glow(col)(g,q.c[0],q.c[1],size*.5*q.c[2],.1+.6*f)}
   g.globalCompositeOperation='lighter';
   if(a.p.path&&n>1){const V=S.map(e=>put(e.map(x=>x+.5)));for(let i=1;i<n;i++){if(grow*6-i*Math.min(.25,5/n)<0)break;const f=Math.exp(-Math.abs(head-i+.5)*.8);g.beginPath();g.moveTo(V[i-1][0],V[i-1][1]);g.lineTo(V[i][0],V[i][1]);g.strokeStyle=css([255,255,255],.28+.7*f);g.lineWidth=a.l*(1+2*f);g.stroke()}}
   if(a.e.lead>.01)for(const e of R.L){const c=put(e.map(x=>x+.5)),p=a.e.lead*(.7+.3*Math.sin(t*2+e[0]+e[1]*2));glow([255,255,255])(g,c[0],c[1],size*.55*c[2],p);// 先頭の単項式から、イデアルの中へのびる3本の光
    for(let j=0;j<3;j++){const u=e.map((x,i)=>x+.5+(i===j?1.1:0)),d=put(u),G=g.createLinearGradient(c[0],c[1],d[0],d[1]);G.addColorStop(0,css([255,255,255],p*.7));G.addColorStop(1,css([255,255,255],0));g.strokeStyle=G;g.lineWidth=a.l*1.4;g.beginPath();g.moveTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.stroke()}}
   a._put=put},
  guide(g,label){const R=solve(a.p),put=a._put;if(!put)return;R.L.forEach((e,i)=>{const c=put(e.map(x=>x+.5));label('l'+i,c[0],c[1]-.05,mono(e),{color:'#ffd27a',size:1.05})});if(R.S.length<=30)R.S.forEach((e,i)=>{const c=put(e.map(x=>x+.5));label('s'+i,c[0],c[1],mono(e),{size:.72})})}
 }},
 learn:{
  about:'立方体1個が単項式 $x^iy^jz^k$ 1つです。黄色の文字がグレブナー基底の先頭の単項式で、そこから先（割り切れる所）はイデアルの中なので立方体がありません。残った立方体は、商環の基底です。糸は、えらんだ順序で小さい順に結んでいます。係数の計算は $\\mathbb F_{32003}$ で行っています。',
  tex(p){const R=solve(p),s=SYS[p.sys],o=[{note:'連立方程式',tex:`\\begin{cases}${s.map(show).join('\\\\')}\\end{cases}`},{note:`グレブナー基底 $G$ の先頭の単項式（${R.G.length} 個）`,tex:`\\operatorname{in}_{<}(I)=\\langle ${R.L.map(mono).join(',\\ ')}\\rangle`},{note:'残った立方体の数＝複素数の解の数（重なりもこめて数える）',tex:`\\dim_K K[x,y,z]/I=${R.S.length}`},{note:'ベズーの定理による上限（次数の積）',tex:`${R.S.length}\\le ${s.map(f=>Math.max(...parse(f).map(m=>m[1][0]+m[1][1]+m[1][2]))).join('\\cdot')}=${s.map(f=>Math.max(...parse(f).map(m=>m[1][0]+m[1][1]+m[1][2]))).reduce((x,y)=>x*y,1)}`},{note:`ブッフベルガーのアルゴリズムが調べた S 多項式：${R.steps} 個`,tex:'S(f,g)=\\dfrac{L}{\\operatorname{in}(f)}f-\\dfrac{L}{\\operatorname{in}(g)}g,\\quad L=\\operatorname{lcm}(\\operatorname{in}f,\\operatorname{in}g)'}];if(p.ord==='lex')o.push({note:'辞書式順序では、いちばん小さい文字 z だけの方程式が現れる（消去法）',tex:`G\\cap K[z]\\ni z^{${R.top[2]}}+\\cdots`});return o},
  table(p){const o=['grevlex','grlex','lex'].map(k=>[k,solve({...p,ord:k})]);return{head:['順序','基底の個数','立方体の数','階段の大きさ'],rows:o.map(([k,R])=>[k,R.G.length,R.S.length,`$${R.top.join('\\times ')}$`])}},
  ask:['順序を変えても立方体の数が変わらないのはなぜですか。商環 $K[x,y,z]/I$ は順序によらないことを使ってください。','「3乗の鎖」を辞書式にすると、塔が1本になります。連立方程式が $z$ だけの27次方程式に変わったことを、代入で確かめてください。','重みを少しずつ変えると、あるところで階段が急に変わります。その時、どの2つの単項式の大きさが入れかわりましたか。'],
 },
 check(){const ks=Object.keys(SYS),dims=ks.map(s=>['lex','grlex','grevlex'].map(ord=>solve({sys:s,ord}).S.length));const ok=ks.every(s=>['lex','grevlex'].every(ord=>{const R=solve({sys:s,ord});return SYS[s].every(f=>!reduce(parse(f),R.G,R.o).length)&&R.G.every((f,i)=>R.G.every((g,j)=>j<=i||!reduce(spoly(f,g,R.o),R.G,R.o).length))}));
  const w=[[1,1,1],[20,1,1],[1,20,3],[9,2,17],[20,19,1]].every(([w1,w2,w3])=>ks.every(s=>solve({sys:s,ord:'w',w1,w2,w3}).S.length===dims[ks.indexOf(s)][0]));return[['立方体の数は順序によらない',dims.every(d=>d[0]>0&&d.every(x=>x===d[0]))],['S多項式の余りは0（グレブナー基底の判定）',ok],['3乗の鎖は27',dims[ks.indexOf('chain')][0]===27],['重みを変えても同じ数',w]]}
}};
