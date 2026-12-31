// 代数タイルの変奏：同じ文字・同じ次数の項を同じ形のタイルで表し、集めて、打ち消して、残りを1つの紋様に並べる
export default ({TAU,PI,GOLD,clamp,mix,mod,ease,smooth,num,css,blend,glow,ring})=>{
 const NAME=['x^2','xy','y^2'],KEYS=[['a1','b1','c1'],['a2','b2','c2']];
 // 式を LaTeX にする。係数0の項は書かない
 const pol=c=>c.map((v,i)=>v?(v<0?'-':'+')+(Math.abs(v)===1?'':Math.abs(v))+NAME[i]:'').join('').replace(/^\+/,'')||'0';
 const mono=(k,s)=>(k===1?'':k===-1?'-':k)+s;
 const terms=p=>KEYS.map((K,s)=>K.map(k=>p[k]*(s&&p.op==='sub'?-1:1)));
 const total=p=>{const t=terms(p);return[0,1,2].map(i=>t[0][i]+t[1][i])};
 // タイル1枚ずつ：k＝種類、s＝符号、g＝どちらの式から来たか
 const tiles=p=>{const o=[];if(p.op==='mul'||p.op==='div'){const A=Math.abs(p.m),B=Math.abs(p.n),s=Math.sign(p.m*p.n);for(let i=0;i<A;i++)for(let j=0;j<B;j++)o.push({k:1,s,g:0,i,j});return o}terms(p).forEach((T,g)=>T.forEach((c,k)=>{for(let i=0;i<Math.abs(c);i++)o.push({k,s:Math.sign(c),g})}));return o};
 // ＋と−の組。extra は指で重ねた組（先に使う）
 const pairs=(L,extra=[])=>{const mate=L.map(()=>-1);for(const [i,j] of extra)if(L[i]&&L[j]&&L[i].k===L[j].k&&L[i].s!==L[j].s&&mate[i]<0&&mate[j]<0){mate[i]=j;mate[j]=i}L.forEach((t,i)=>{if(mate[i]>=0||t.s<0)return;const j=L.findIndex((u,j)=>mate[j]<0&&u.k===t.k&&u.s<0);if(j>=0){mate[i]=j;mate[j]=i}});return mate};
 const CYC=20;
 return {
 hint:'タイルをひっぱって、反対の符号の同じ形に重ねると消えます',colors:['#ff7fa8','#6f8dff','#4fe3c1','#ffe2a8'],glow:.55,still:12.2,
 params:[
  {k:'op',ja:'計算',type:'pick',opts:[['add','式のたし算'],['sub','式のひき算'],['mul','単項式の積'],['div','単項式の商']],v:'add',main:true},
  ...[['a1','1つめの x² の係数',5],['b1','1つめの xy の係数',6],['c1','1つめの y² の係数',4],['a2','2つめの x² の係数',1],['b2','2つめの xy の係数',-2],['c2','2つめの y² の係数',6]].map(([k,ja,v])=>({k,ja,min:-6,max:6,v,main:true,if:p=>p.op==='add'||p.op==='sub'})),
  {k:'m',ja:'x の係数',tex:'m',min:-6,max:6,v:4,main:true,if:p=>p.op==='mul'||p.op==='div'},
  {k:'n',ja:'y の係数',tex:'n',min:-6,max:6,v:5,main:true,if:p=>p.op==='mul'||p.op==='div'},
  {k:'stage',ja:'場面',type:'pick',opts:[['auto','くり返す'],[0,'もとの式'],[1,'同類項を集める'],[2,'打ち消す'],[3,'紋様にする']],v:'auto',main:true,fixed:true},
  {k:'x',ja:'x の長さ',tex:'x',min:1,max:3,step:.05,v:2,learn:true,nice:[1.6,2.4]},
  {k:'y',ja:'y の長さ',tex:'y',min:.5,max:2,step:.05,v:1.2,learn:true,nice:[.9,1.6]},
  {k:'spin',ja:'紋様の回る速さ',min:-2,max:2,step:.1,v:.6},
 ],
 fix(p){if(!p.m)p.m=1;if(!p.n)p.n=1},
 presets:[
  {ja:'消し合う青',p:{a1:6,b1:-6,c1:-6,a2:-3,b2:-2,c2:-4},colors:['#7cc8ff','#8a6bff','#2de2c5','#ffffff']},
  {ja:'金の歯車',p:{a1:6,b1:6,c1:6,a2:2,b2:6,c2:6},colors:['#ffb347','#ffd773','#ff7a5c','#fff1c9']},
  {ja:'積のステンドグラス',p:{op:'mul',m:6,n:-6},colors:['#ff5fa2','#ff8a3c','#ffc861','#7a5cff']},
  {ja:'ひいて増える',p:{op:'sub',a1:3,b1:4,c1:2,a2:-3,b2:-6,c2:-5},colors:['#4be38a','#23c4a7','#b7f06a','#f6e58d']}],
 create(a){let time=0,key='',L=[],mate=[],extra=[],held=null;const off=[];
  const build=()=>{const k=JSON.stringify([a.p.op,...KEYS.flat().map(k=>a.p[k]),a.p.m,a.p.n]);if(k!==key){key=k;L=tiles(a.p);extra=[];off.length=0;mate=pairs(L)}};
  const unit=()=>{const m=a.p.op==='mul'||a.p.op==='div'?Math.min(.155,.85*Math.min(a.w,a.h*1.2)/3.2/Math.max(1,Math.abs(a.p.m)*.55)):L.length>30?.086:.1;return m*(a.w<1.05?.86:1)};
  const size=(k,u)=>[[a.e.x*u,a.e.x*u],[a.e.x*u,a.e.y*u],[a.e.y*u,a.e.y*u]][k];
  // 4つの場面でのタイルの場所 [x,y,回転]
  const place=(st,t)=>{const u=unit(),W=Math.min(a.w,1.7),H=Math.min(a.h,1.5),tall=a.h>a.w,o=[],cnt={},prod=a.p.op==='mul'||a.p.op==='div';
   if(prod){const A=Math.abs(a.p.m),B=Math.abs(a.p.n),n=A*B;return L.map((q,i)=>{if(st===3){const r=(.3+.5*(q.j/Math.max(1,B-1)||0))*Math.min(W,H,1.05)*(B===1?1.6:1),f=TAU*(q.i+.5*(q.j%2))/A+t*.12*a.e.spin*(q.j%2?-1:1);return[Math.cos(f)*r,Math.sin(f)*r,f]}if(st===0){const f=i*GOLD,r=Math.sqrt((i+.5)/n);return[Math.cos(f)*r*W*.85,Math.sin(f)*r*H*.8,f*.3+t*.05]}const g=st===1?1.22:1.0;return[(q.i-(A-1)/2)*a.e.x*u*g*1.5,(q.j-(B-1)/2)*a.e.y*u*g*1.5,0]})}
   const left=L.map((_,i)=>mate[i]<0),nk=[0,1,2].map(k=>L.filter((q,i)=>q.k===k&&left[i]).length),group=st===0?q=>q.g:q=>q.k+(q.s<0?3:0);
   const tot={};L.forEach((q,i)=>{const g=group(q);tot[g]=(tot[g]||0)+1});
   L.forEach((q,i)=>{const g=group(q),j=cnt[g]=(cnt[g]??-1)+1,n=tot[g];
    if(st===0){const f=j*GOLD+g*2,r=Math.sqrt((j+.4)/n)*.62;o.push([(tall?0:(g?1:-1)*W*.5)+Math.cos(f)*r*W*(tall?1.3:.72),(tall?(g?1:-1)*H*.45:0)+Math.sin(f)*r*H*(tall?.62:1.25),Math.sin(f*3)*.4+Math.sin(t*.4+i)*.12]);return}
    if(st<3){const c=q.k-1,col=n>8?4:3,row=Math.floor(j/col),inr=Math.min(col,n-row*col),[w,h]=size(q.k,u),gap=1.12;o.push([c*W*.62+(j%col-(inr-1)/2)*w*gap,(q.s<0?1:-1)*(H*.1+(row+.5)*h*gap),0]);return}
    const nn=Math.max(1,nk[q.k]),idx=L.slice(0,i).filter((z,m)=>z.k===q.k&&left[m]).length,R=[.29,.61,.87][q.k]*Math.min(W,H,1.02)*(nk[0]?1:.92),f=TAU*idx/nn-PI/2+t*.1*a.e.spin*(q.k%2?-1:1);o.push([Math.cos(f)*R,Math.sin(f)*R,f+PI/2])});return o};
  const now=t=>{const s=a.p.stage;if(s!=='auto')return{A:s,B:s,q:0,gone:s>=2?1:0};const c=mod(time,CYC),at=[[2.4,0,1],[5.4,1,2],[8,2,3],[17,3,0]];for(const [k,A,B] of at)if(c>=k&&c<k+2)return{A,B,q:(c-k)/2,gone:A===1?smooth(.62,1,(c-k)/2):A>1&&B?1:A===3?1-smooth(.1,.5,(c-k)/2):0};const A=c<2.4?0:c<5.4?1:c<8?2:c<17?3:0;return{A,B:A,q:0,gone:A>=2?1:0}};
  const pose=t=>{build();const S=now(t),P=place(S.A,t),Q=S.B===S.A?P:place(S.B,t),n=L.length;return L.map((q,i)=>{const e=ease(clamp(S.q*1.35-.35*i/n)),d=off[i]||[0,0],byHand=extra.some(x=>x.includes(i));let dr=Q[i][2]-P[i][2];dr-=Math.round(dr/PI)*PI;let x=mix(P[i][0],Q[i][0],e),y=mix(P[i][1],Q[i][1],e),r=P[i][2]+dr*e,w=1;const m=mate[i];if(m>=0){const go=byHand?1:S.gone;if(go>0){const mx=(P[i][0]+P[m][0])/2,my=(P[i][1]+P[m][1])/2,k=S.A===1&&S.B===2||S.A===2||byHand?1:0;if(k){const z=S.A===1&&!byHand?ease(S.q*1.5):1;x=mix(P[i][0],mx,z);y=mix(P[i][1],my,z)}w=1-go}}return{x:x+d[0],y:y+d[1],r,w,q,i}})};
  const drawTile=(g,o,u,t,big)=>{const {q}=o,[w,h]=size(q.k,u),k=a.p.op==='mul'||a.p.op==='div'?1.42:mix(1,1.4,big),W=w*k,H=h*k,c=a.k(q.k),hi=blend(c,a.k(3),.55),al=o.w,b=.5+.5*Math.sin(t*1.3+o.i*.7+q.k);g.save();g.translate(o.x,o.y);g.rotate(o.r);const G=g.createLinearGradient(-W/2,-H/2,W/2,H/2);if(q.s>0){G.addColorStop(0,css(hi,al*(.62+.2*b)));G.addColorStop(.5,css(c,al*.42));G.addColorStop(1,css(c,al*.16))}else{G.addColorStop(0,css(c,al*.12));G.addColorStop(1,css(c,al*.04))}g.fillStyle=G;const rr=Math.min(W,H)*.16;g.beginPath();g.roundRect?g.roundRect(-W/2,-H/2,W,H,rr):g.rect(-W/2,-H/2,W,H);g.fill();g.lineWidth=a.l*1.5;g.strokeStyle=css(hi,al*(q.s>0?.95:.8));if(q.s<0)g.setLineDash([a.l*5,a.l*4]);g.stroke();g.setLineDash([]);g.lineWidth=a.l*.9;
    if(q.s>0){g.strokeStyle=css(hi,al*.45);for(let i=1;i<4;i++){const z=1-i*.24;g.beginPath();g.rect(-W/2*z,-H/2*z,W*z,H*z);g.stroke()}}else{g.beginPath();g.rect(-W/2,-H/2,W,H);g.clip();g.strokeStyle=css(c,al*.7);const s=.02;for(let x=-W-H;x<W+H;x+=s*1.1){g.beginPath();g.moveTo(x,-H/2);g.lineTo(x+H,H/2);g.stroke()}}g.restore()};
  return {
  replay(){time=0},step(dt){time+=dt;const k=Math.exp(-dt*3);off.forEach((d,i)=>{if(d&&held?.i!==i){d[0]*=k;d[1]*=k}})},
  down(x,y,id){const P=pose(a.t);let b=null,m=.2;for(const o of P){const d=Math.hypot(o.x-x,o.y-y);if(o.w>.3&&d<m){m=d;b=o}}if(b)held={i:b.i,id,x,y}},
  move(x,y,id){if(held?.id!==id)return;const d=off[held.i]||=[0,0];d[0]+=x-held.x;d[1]+=y-held.y;held.x=x;held.y=y},
  up(){if(!held)return;const P=pose(a.t),h=P[held.i];held=null;if(!h)return;const z=P.find(o=>o.i!==h.i&&o.w>.3&&o.q.k===h.q.k&&o.q.s!==h.q.s&&Math.hypot(o.x-h.x,o.y-h.y)<.15);if(z){extra.push([h.i,z.i]);mate=pairs(L,extra);off[h.i]=off[z.i]=[0,0]}},
  draw(g,t){const P=pose(t),u=unit(),S=now(t);g.globalCompositeOperation='lighter';const f3=S.A===3&&S.B===3?1:S.B===3?ease(S.q):S.A===3?1-ease(S.q):0;
   // 残ったタイルを結ぶ細い光（紋様の時だけ）
   if(f3>.02)for(const k of[0,1,2]){const Z=P.filter(o=>o.q.k===k&&mate[o.i]<0),n=Z.length;if(n<3)continue;for(let s=1;s<=Math.min(4,Math.floor(n/2));s++){g.strokeStyle=css(a.k(k),f3*.42/s);g.lineWidth=a.l;g.beginPath();Z.forEach((o,i)=>{const v=Z[(i+s)%n];g.moveTo(o.x,o.y);g.lineTo(v.x,v.y)});g.stroke()}g.strokeStyle=css(a.k(k),f3*.25);ring(g,0,0,Math.hypot(Z[0].x,Z[0].y));glow(a.k(3))(g,0,0,.16,f3*.6)}
   if(S.B===2&&S.A===1)for(const o of P)if(mate[o.i]>o.i){const q=S.q;if(q>.6){const f=(q-.6)/.4;glow(a.k(3))(g,o.x,o.y,.17*Math.sin(f*PI),Math.sin(f*PI)*.8);g.strokeStyle=css(a.k(o.q.k),(1-f)*.8);ring(g,o.x,o.y,.05+.2*f)}}
   for(const o of P)if(o.w>.01)drawTile(g,o,u,t,f3);
   for(let i=0;i<26;i++){const f=i*GOLD+t*.03,r=.3+mod(i*.137,1)*1.3;glow(a.k(i%4))(g,Math.cos(f)*r,Math.sin(f)*r,.011,.3+.3*Math.sin(t+i))}},
  guide(g,label){const p=a.p;if(p.op==='mul'||p.op==='div'){const S=now(a.t);if(S.A===1||S.A===2){const u=unit()*1.5*1.0,A=Math.abs(p.m)*a.e.x*u/2,B=Math.abs(p.n)*a.e.y*u/2;label('m',0,-B-.1,mono(Math.abs(p.m),'x'));label('n',-A-.12,0,mono(Math.abs(p.n),'y'))}return}const S=now(a.t),H=Math.min(a.h,1.5);if(S.A===0)KEYS.forEach((K,i)=>{const t=a.h>a.w;label('e'+i,t?0:(i?1:-1)*Math.min(a.w,1.7)*.5,t?(i?H*.86:-H*.86):-H*.88,(i?(p.op==='sub'?'-':'+')+'(':'(')+pol(K.map(k=>p[k]))+')')});else label('r',0,-H*.9,S.A===3||S.A===2?pol(total(p)):terms(p).flatMap((T,i)=>T.map((c,k)=>[k,c])).filter(x=>x[1]).sort((x,y)=>x[0]-y[0]).map(([k,c])=>pol([0,1,2].map(i=>i===k?c:0)).replace(/^(?!-)/,'+')).join('').replace(/^\+/,'')||'0',{size:1.1})}
 }},
 learn:{
  about:'大きい正方形が $x^2$、長方形が $xy$、小さい正方形が $y^2$ です。しま模様で点線のタイルは負の項です。文字の部分が同じ項（同類項）だけを、まとめることができます。',
  tex(p){const mn=p.m*p.n,A=mono(p.m,'x'),B=mono(p.n,'y');if(p.op==='mul')return[{note:'係数の積と、文字の積をかけます',tex:`${A}\\times ${p.n<0?`(${B})`:B}=${mono(mn,'xy')}`}];if(p.op==='div')return[{note:'わる式の逆数をかけて、約分します',tex:`${mono(mn,'xy')}\\div ${p.m<0?`(${A})`:A}=\\dfrac{${mono(mn,'xy')}}{${A}}=${B}`}];
   const v=c=>c[0]*p.x**2+c[1]*p.x*p.y+c[2]*p.y**2,T=terms(p),R=total(p),E=KEYS.map(K=>pol(K.map(k=>p[k])));return[{note:p.op==='add'?'式のたし算':'ひき算は、ひく式の各項の符号を変えてたします',tex:p.op==='add'?`(${E[0]})+(${E[1]})`:`\\begin{aligned}&(${E[0]})-(${E[1]})\\\\&=(${E[0]})+(${pol(T[1])})\\end{aligned}`},{note:'同類項をまとめると',tex:`=${pol(R)}`},{note:`$x=${num(p.x)},\\ y=${num(p.y)}$ を代入すると、まとめる前と後の値は同じです`,tex:`${num(v(T[0]),3)} ${v(T[1])<0?'-':'+'} ${num(Math.abs(v(T[1])),3)} \\;=\\; ${num(v(R),3)}`}]},
  ask:['「同類項を集める」にして、$x^2$ と $xy$ を1つにまとめられない理由を説明しましょう。','ひき算にすると、2つめの式のタイルはどう変わりますか。','すべてのタイルが消えて $0$ になる2つの式を作りましょう。']
 },
 check(){let ok=true;for(let i=0;i<60;i++){const q=n=>(i*n+3)%13-6,p={op:i%2?'add':'sub',a1:q(5),b1:q(7),c1:q(3),a2:q(11),b2:q(2),c2:q(9)},L=tiles(p),m=pairs(L),R=total(p);for(const k of[0,1,2]){ok&&=L.filter((t,j)=>t.k===k&&m[j]<0).reduce((s,t)=>s+t.s,0)===R[k]&&L.filter((t,j)=>t.k===k&&m[j]<0).length===Math.abs(R[k])}}return[['残ったタイルの数が答えの係数と等しい',ok],['積のタイルの数',tiles({op:'mul',m:-3,n:4}).length===12],['式の書き方',pol([1,-1,0])==='x^2-xy'&&pol([0,0,0])==='0']]}
}};
