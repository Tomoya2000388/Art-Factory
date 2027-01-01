// フーリエの一筆：閉じた曲線を、いろいろな速さで回る円の和に分ける。項を増やすほど、もとの形に近づく
export default ({TAU,PI,clamp,num,css,blend,glow,mod,gcd})=>{
 const N=256;
 // 等しい道のりで N 個の点にする
 const even=(P,n=N)=>{const Q=[...P,P[0]],L=[0];for(let i=1;i<Q.length;i++)L.push(L[i-1]+Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]));const T=L.at(-1)||1,o=[];let j=0;for(let i=0;i<n;i++){const s=i/n*T;while(j<L.length-2&&L[j+1]<s)j++;const u=(s-L[j])/((L[j+1]-L[j])||1);o.push([Q[j][0]+(Q[j+1][0]-Q[j][0])*u,Q[j][1]+(Q[j+1][1]-Q[j][1])*u])}return o};
 const ngon=(n,star=1,q0=-PI/2)=>Array.from({length:star<1?n*2:n},(_,i)=>{const r=star<1&&i%2?star:1,q=q0+i/(star<1?2*n:n)*TAU;return[Math.cos(q)*r*.9,Math.sin(q)*r*.9]});
 const koch=()=>{let P=ngon(3);for(let d=0;d<3;d++)P=P.flatMap((p,i)=>{const q=P[(i+1)%P.length],dx=(q[0]-p[0])/3,dy=(q[1]-p[1])/3,c=.5,s=-Math.sqrt(3)/2;return[p,[p[0]+dx,p[1]+dy],[p[0]+dx+dx*c-dy*s,p[1]+dy+dx*s+dy*c],[p[0]+2*dx,p[1]+2*dy]]});return P};
 const shapes={star:()=>ngon(5,.42),heart:()=>Array.from({length:200},(_,i)=>{const t=i/200*TAU;return[.055*16*Math.sin(t)**3,-.055*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))]}),square:()=>ngon(4,1,-PI/4),koch,
  pi:()=>[[-.85,-.72],[.85,-.72],[.85,-.42],[.45,-.42],[.45,.45],[.55,.55],[.75,.5],[.72,.78],[.4,.82],[.15,.6],[.15,-.42],[-.2,-.42],[-.25,.3],[-.42,.8],[-.7,.72],[-.52,.25],[-.48,-.42],[-.85,-.42]],
  note:()=>[...Array.from({length:30},(_,i)=>{const q=.3-i/30*5.6;return[-.35+.33*Math.cos(q),.6-.24*Math.sin(-q)]}),[-.02,-.8],[.35,-.62],[.62,-.25],[.5,.15],[.42,-.15],[.1,-.35],[.1,.6]]};
 const clean=v=>Array.isArray(v)&&v.length>=8&&v.length<=400&&v.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))?v.map(q=>q.map(x=>+clamp(x,-3,3).toFixed(3))):undefined;
 // 離散フーリエ変換。c_k を、大きい順ではなく 0,1,-1,2,-2,… の順に返す
 const dft=z=>{const n=z.length,o=[];for(let m=0;m<=n/2-1;m++)for(const k of m?[m,-m]:[0]){let x=0,y=0;for(let j=0;j<n;j++){const q=-TAU*k*j/n,c=Math.cos(q),s=Math.sin(q);x+=z[j][0]*c-z[j][1]*s;y+=z[j][0]*s+z[j][1]*c}o.push({k,x:x/n,y:y/n,r:Math.hypot(x,y)/n})}return o};
 const at=(C,m,t)=>{let x=0,y=0;for(const c of C){if(Math.abs(c.k)>m)continue;const q=TAU*c.k*t,a=Math.cos(q),b=Math.sin(q);x+=c.x*a-c.y*b;y+=c.x*b+c.y*a}return[x,y]};
 const memo=new Map,coefs=p=>{const key=p.shape==='draw'?JSON.stringify(p.path):p.shape;if(!memo.has(key)){if(memo.size>20)memo.clear();const P=even(p.shape==='draw'?p.path:shapes[p.shape]());memo.set(key,{P,C:dft(P)})}return memo.get(key)};
 const energy=(C,m)=>{let s=0,t=0;for(const c of C)if(c.k){t+=c.r**2;if(Math.abs(c.k)<=m)s+=c.r**2}return t?s/t:1};
 return {
 hint:'好きな形を一筆で描いてみてください',colors:['#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.75,still:7,
 params:[
  {k:'shape',ja:'もとの形',type:'pick',opts:[['star','星'],['heart','ハート'],['square','正方形'],['koch','雪片'],['pi','円周率'],['note','音符'],['draw','自分で描いた線']],v:'star',main:true},
  {k:'m',ja:'使う円の数（±m まで）',tex:'m',min:1,max:100,v:24,main:true,nice:[6,60]},
  {k:'copies',ja:'回転コピー',min:1,max:12,v:1,main:true,nice:[1,8]},
  {k:'layers',ja:'途中の和を重ねる',min:0,max:40,v:26,main:true,nice:[14,34]},
  {k:'deep',ja:'重ねる時の奥行き',min:0,max:1,step:.05,v:.8,main:true,nice:[.3,1]},
  {k:'arm',ja:'回る円',min:0,max:1,step:.05,v:.8},
  {k:'pace',ja:'描く速さ',min:.02,max:.4,step:.01,v:.1,nice:[.06,.2]},
  {k:'size',ja:'大きさ',min:.4,max:1.5,step:.05,v:1.1,nice:[.9,1.15]},
  {k:'path',ja:'描いた線',type:'data',v:ngon(7,.6),clean},
 ],
 presets:[
  {ja:'雪片の曼荼羅',p:{shape:'koch',m:60,copies:2,layers:34,arm:.3},colors:['#0fd4ff','#2b7bff','#b6f5ff','#ffffff']},
  {ja:'ハートの輪舞',p:{shape:'heart',m:9,copies:8,layers:10,size:.8,arm:.15,deep:.6},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff']},
  {ja:'角は最後までとがらない',p:{shape:'square',m:12,copies:1,layers:20,arm:1,deep:1},colors:['#2be0a8','#0fd4ff','#5b5bff','#ffffff']},
  {ja:'円周率',p:{shape:'pi',m:45,copies:1,layers:24,arm:.8,deep:.5},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2']},
  {ja:'音符の花',p:{shape:'note',m:30,copies:6,layers:8,size:1,arm:.1,deep:.5}}],
 create(a){let u=0,ink=null;const K=()=>a.e.size*Math.min(1,a.w)*.9;return{
  step(dt){u+=dt*a.p.pace},
  down(x,y,id){ink??={id,p:[[x/K(),y/K()]]}},
  move(x,y,id){if(ink?.id!==id)return;const q=[x/K(),y/K()],l=ink.p.at(-1);if(Math.hypot(q[0]-l[0],q[1]-l[1])>.015)ink.p.push(q)},
  up(x,y,id){if(ink?.id!==id)return;let P=ink.p;ink=null;if(P.length<8)return;if(P.length>380){const s=P.length/380;P=Array.from({length:380},(_,i)=>P[Math.floor(i*s)])}a.set('path',P);a.set('shape','draw',true);u=0},
  draw(g,t){const k=K(),{P,C}=coefs(a.p),m=Math.round(a.e.m),cp=a.p.copies,L=Math.round(a.e.layers);g.globalCompositeOperation='lighter';
   if(ink){g.strokeStyle='#fff';g.lineWidth=a.l*3;g.beginPath();ink.p.forEach((q,i)=>i?g.lineTo(q[0]*k,q[1]*k):g.moveTo(q[0]*k,q[1]*k));g.stroke();g.globalAlpha=.3}
   const n=a.small||cp>4?160:300,curve=(M)=>{const o=[];for(let i=0;i<n;i++)o.push(at(C,M,i/n));return o};
   // 途中の和：1,2,… と m まで
   const Ms=[];for(let i=0;i<L;i++)Ms.push(Math.max(1,Math.round(1+(m-1)*Math.pow(i/Math.max(1,L),2))));const list=Ms,main=curve(m),seenM=new Map,base=list.map(M=>{if(!seenM.has(M))seenM.set(M,curve(M));return seenM.get(M)});
   for(let c=0;c<cp;c++){g.save();g.rotate(c/cp*TAU+(cp>1?t*.03:0));
    base.forEach((Q,i)=>{const s=list.length>1?i/(list.length-1):0,w=.5+.5*Math.sin(t*1.2-i*.7);const z=k*(1-a.e.deep*.86*(1-Math.pow(list.length>1?i/list.length:0,.8)));g.beginPath();Q.forEach((q,j)=>j?g.lineTo(q[0]*z,q[1]*z):g.moveTo(q[0]*z,q[1]*z));g.closePath();g.strokeStyle=css(a.line(s*.8),(.2+.45*w)/Math.sqrt(cp));g.lineWidth=a.l*.9;g.stroke()});
    g.beginPath();main.forEach((q,j)=>j?g.lineTo(q[0]*k,q[1]*k):g.moveTo(q[0]*k,q[1]*k));g.closePath();g.strokeStyle=css(a.line(1),.35);g.lineWidth=a.l*1.3;g.stroke();
    // 明るい筆先
    const h=mod(u,1);for(let i=0;i<70;i++){const s=h-i*.006,f=1-i/70,q=at(C,m,s),r=at(C,m,s-.0066);g.strokeStyle=css(blend(a.line(1),[255,255,255],f*.6),f);g.lineWidth=a.l*(1+3*f);g.beginPath();g.moveTo(q[0]*k,q[1]*k);g.lineTo(r[0]*k,r[1]*k);g.stroke()}
    if(a.e.arm>.01&&(c===0||cp<4)){let x=0,y=0;const D=C.filter(c=>Math.abs(c.k)<=m&&c.r>.0008).sort((p,q)=>(p.k===0?-1:q.k===0?1:q.r-p.r));D.forEach((c,i)=>{const q=TAU*c.k*h,X=x+c.x*Math.cos(q)-c.y*Math.sin(q),Y=y+c.x*Math.sin(q)+c.y*Math.cos(q);if(c.k){const col=a.line(i/D.length);g.strokeStyle=css(col,a.e.arm*.55);g.lineWidth=a.l;g.beginPath();g.arc(x*k,y*k,c.r*k,0,TAU);g.stroke();g.strokeStyle=css([255,255,255],a.e.arm*.8);g.beginPath();g.moveTo(x*k,y*k);g.lineTo(X*k,Y*k);g.stroke()}x=X;y=Y});glow([255,255,255])(g,x*k,y*k,.09,1)}
    g.restore()}g.globalAlpha=1},
  guide(g,label){const k=K(),{P,C}=coefs(a.p);g.strokeStyle='rgba(255,255,255,.65)';g.setLineDash([a.g*3,a.g*5]);g.lineWidth=1.4*a.g;g.beginPath();P.forEach((q,i)=>i?g.lineTo(q[0]*k,q[1]*k):g.moveTo(q[0]*k,q[1]*k));g.closePath();g.stroke();g.setLineDash([]);const D=C.filter(c=>c.k&&Math.abs(c.k)<=a.p.m).sort((p,q)=>q.r-p.r).slice(0,3),h=mod(u,1);let x=C[0].x,y=C[0].y;D.forEach((c,i)=>{const q=TAU*c.k*h,X=x+c.x*Math.cos(q)-c.y*Math.sin(q),Y=y+c.x*Math.sin(q)+c.y*Math.cos(q);if(c.r*k>.07)label('c'+i,(x+X)/2*k,(y+Y)/2*k-.05,`c_{${c.k}}`,{color:'#ffd27a'});x=X;y=Y})}
 }},
 learn:{
  about:'閉じた曲線を、複素数の値をとる周期関数 $f(t)$ と見ます。$k$ 番目の円は1周の間に $k$ 回まわり、その半径が $|c_k|$ です。うすい線は途中までの和 $S_1,S_2,\\dots$ で、見やすいように内側から順に並べています。点線はもとの形です。',
  tex(p){const {C}=coefs(p),m=p.m,D=C.filter(c=>c.k).sort((a,b)=>b.r-a.r).slice(0,3);return[{note:'部分和',tex:`S_{${m}}(t)=\\sum_{k=-${m}}^{${m}}c_k\\,e^{2\\pi i kt}`},{note:'係数（直交性から、内積で取り出せる）',tex:`c_k=\\langle f,e_k\\rangle=\\int_0^1 f(t)\\,e^{-2\\pi i kt}\\,dt`},{note:'大きい円の上位3つ',tex:D.map(c=>`|c_{${c.k}}|\\fallingdotseq ${num(c.r,3)}`).join(',\\ ')},{note:'パーセバルの等式（$c_0$ を除いた割合。1に近いほど形が再現できている）',tex:`\\dfrac{\\sum_{0<|k|\\le ${m}}|c_k|^2}{\\sum_{k\\ne0}|c_k|^2}\\fallingdotseq ${num(energy(C,m),6)}`}]},
  table(p){const {C}=coefs(p);return{head:['$m$','形を再現できている割合'],rows:[1,2,3,5,10,20,50,100].map(m=>[m,num(energy(C,m)*100,4)+' %'])}},
  ask:['星は5回対称です。0 でない $c_k$ の番号には、どんな決まりがありますか。','ハートは少ない円でほぼ完成しますが、角のある形は多くの円が要ります。$c_k$ の小さくなる速さと、なめらかさの関係を予想してください。','$c_k$ の式は、なぜ内積で求められるのですか。$\\int_0^1 e^{2\\pi i(k-l)t}dt$ を計算してみましょう。'],
 },
 check(){const {P,C}=coefs({shape:'star'}),q=at(C,N,.25),z=P.reduce((s,v)=>s+v[0]**2+v[1]**2,0)/N,w=C.reduce((s,c)=>s+c.r**2,0);return[['全部たすと、もとの点へ戻る',Math.hypot(q[0]-P[64][0],q[1]-P[64][1])<2e-3],['パーセバルの等式',Math.abs(z-w)<1e-4],['五回対称なら k≡1 (mod 5) だけ',C.every(c=>mod(c.k,5)===1||c.r<2e-3)],['円は c_1 だけ',dft(even(ngon(N))).every(c=>c.k===1||c.r<1e-6)]]}
}};
