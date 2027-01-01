// データの街並み：集めた色と形の数を、ビルの高さにする。1つのデータ＝ビルの1かい分
export default ({TAU,PI,clamp,mix,css,blend,glow,noise,ease,easeOut})=>{
 const K=4,shape=['丸','三角','四角','星'],MAX=9;
 const sum=(d,by)=>Array.from({length:K},(_,i)=>Array.from({length:K},(_,j)=>by==='color'?d[i][j]:d[j][i]).reduce((x,y)=>x+y,0));
 const clean=v=>Array.isArray(v)&&v.length===K&&v.every(r=>Array.isArray(r)&&r.length===K&&r.every(Number.isFinite))?v.map(r=>r.map(n=>clamp(Math.round(n),0,MAX))):undefined;
 const first=[[5,3,4,2],[6,4,2,5],[2,5,3,1],[4,2,6,8]]; // 行＝色、列＝形
 return {
 hint:'ビルをおすとデータが1つふえ、下へはらうと1つへります',colors:['#ff5f8f','#ffc14d','#3fe0c0','#5a8bff'],glow:.7,still:6,
 params:[
  {k:'by',ja:'分け方',type:'pick',opts:[['color','色で'],['shape','形で']],v:'color',main:true},
  {k:'step',ja:'ぼうの目もり',type:'pick',opts:[[1,'1'],[2,'2'],[5,'5'],[10,'10']],v:5,main:true},
  {k:'other',ja:'ふやすデータ',type:'pick',opts:[[0,'1（丸）'],[1,'2（三角）'],[2,'3（四角）'],[3,'4（星）']],v:3,main:true,fixed:true},
  {k:'order',ja:'ならべ方',type:'pick',opts:[['fix','そのまま'],['big','多いじゅん']],v:'fix',main:true},
  {k:'wide',ja:'ビルのはば',min:.4,max:1,step:.05,v:.75,main:true,nice:[.55,.95]},
  {k:'neon',ja:'ネオン',min:.2,max:1.4,step:.05,v:.9,main:true,nice:[.6,1.2]},
  {k:'water',ja:'水にうつる',min:0,max:1,step:.05,v:.7},
  {k:'beam',ja:'サーチライト',min:0,max:1,step:.05,v:.45},
  {k:'d',ja:'データ',type:'data',v:first,clean},
 ],
 presets:[
  {ja:'むらさきの夜',p:{by:'shape',step:2,wide:.9},colors:['#c77bff','#ff6fd0','#6f8bff','#66e0ff']},
  {ja:'高いビルから',p:{order:'big',wide:.95,d:[[9,8,7,9],[3,4,2,3],[6,5,5,4],[7,6,8,3]]},colors:['#ffd773','#ff8a5c','#ff5f8f','#a06bff']},
  {ja:'みどりの電気',p:{by:'shape',step:1,wide:.55,beam:.9,d:[[2,3,1,2],[1,4,2,3],[3,2,2,1],[2,1,4,2]]},colors:['#3fe08a','#b7f06a','#2de2c5','#e8ffb0']},
  {ja:'夕やけの街',p:{step:10,wide:1,beam:.2,d:[[9,7,6,8],[8,9,9,7],[5,6,9,9],[7,8,6,9]]},colors:['#ff5a3c','#ff9a4d','#ffd98a','#b04fd8']}],
 create(a){const it=[],R=a.random('sky'),star=Array.from({length:150},()=>[R()*2-1,R(),R()*9,R()]),far=Array.from({length:46},()=>[R(),R()]);let T=0,hold=null,h=[0,0,0,0],pops=[],scale=0;
  const ground=()=>a.h*.6,rank=v=>{const o=[0,1,2,3];if(a.p.order==='big')o.sort((x,y)=>v[y]-v[x]||x-y);return o};
  const geo=()=>{const v=sum(a.p.d,a.p.by),mx=Math.max(1,...v),W=Math.min(a.w*1.84,3),cw=W/K,H=ground()+a.h*.86;return{v,mx,cw,bw:cw*a.e.wide,u:Math.min(H/Math.max(mx,8),.16),x:s=>(s-(K-1)/2)*cw}};
  const icon=(g,s,x,y,r)=>{g.beginPath();if(s===0)g.arc(x,y,r*.85,0,TAU);else if(s===2)g.rect(x-r*.78,y-r*.78,r*1.56,r*1.56);else{const n=s===1?3:10;for(let i=0;i<n;i++){const q=i/n*TAU-PI/2,z=s===1?r*1.05:i%2?r*.45:r*1.08,X=x+Math.cos(q)*z,Y=y+Math.sin(q)*z+(s===1?r*.15:0);i?g.lineTo(X,Y):g.moveTo(X,Y)}g.closePath()}};
  const at=x=>{const G=geo(),o=rank(G.v),s=clamp(Math.round(x/G.cw+(K-1)/2),0,K-1);return[o[s],s]};
  const change=(c,k)=>{const p=a.p,d=p.d.map(r=>[...r]);let i=p.by==='color'?[c,p.other]:[p.other,c];if(k<0&&!d[i[0]][i[1]]){const f=[3,2,1,0].find(j=>p.by==='color'?d[c][j]:d[j][c]);if(f==null)return;i=p.by==='color'?[c,f]:[f,c]}d[i[0]][i[1]]+=k;a.set('d',d)};
  return {
  replay(){it.length=0},
  step(dt){T+=dt;const p=a.p,G=geo(),o=rank(G.v),slot=o.reduce((m,c,s)=>(m[c]=s,m),[]);scale+=(G.u-scale)*(scale?1-Math.exp(-dt*4):1);const lvl=[0,0,0,0],want=new Map;for(let j=0;j<K;j++)for(let c=0;c<K;c++){const [q,s]=p.by==='color'?[c,j]:[j,c];for(let n=0;n<p.d[q][s];n++)want.set(q*100+s*10+n,[c,lvl[c]++,q,s])}
   for(let i=it.length-1;i>=0;i--)if(!want.has(it[i].id))it.splice(i,1);const have=new Map(it.map(b=>[b.id,b]));let fresh=0;for(const [id,[c,l,q,s]] of want){let b=have.get(id);if(!b){const lone=have.size>0;b={id,q,s,x:G.x(slot[c]),l:lone?l+5:l-3,b:0,d:lone?0:l*.05+slot[c]*.12};it.push(b);if(lone)pops.push([slot[c],l,0,c])}b.c=c;b.to=[G.x(slot[c]),l]}
   for(const b of it){if((b.d-=dt)>0)continue;const k=1-Math.exp(-dt*(3+1.2*Math.sin(b.id)));b.x+=(b.to[0]-b.x)*k;b.l+=(b.to[1]-b.l)*k;b.b+=(1-b.b)*k}pops=pops.filter(q=>(q[2]+=dt)<1.2)},
  down(x,y){hold={x,y,x0:x,y0:y}},move(x,y){if(hold){hold.x=x;hold.y=y}},up(x,y){if(!hold)return;const dy=y-hold.y0;if(dy>.13)change(at(hold.x0)[0],-1);else if(Math.hypot(x-hold.x0,dy)<.08)change(at(x)[0],1);hold=null},
  draw(g,t){const p=a.p,G=geo(),y0=ground(),u=scale||G.u,wh=[255,255,255],bw=G.bw,ne=a.e.neon;g.globalCompositeOperation='lighter';
   for(const [x,y,s,b] of star){const z=a.l*(.5+b);g.fillStyle=css(blend(a.c(b),wh,.6),.25+.35*b*(.6+.4*Math.sin(t+s)));g.fillRect(x*a.w,-a.h+y*(y0+a.h)*.9,z,z)}
   const sky=g.createLinearGradient(0,-a.h*.2,0,y0);sky.addColorStop(0,css(a.k(3),0));sky.addColorStop(1,css(blend(a.k(3),a.k(0),.5),.26));g.fillStyle=sky;g.fillRect(-a.w,-a.h*.2,2*a.w,y0+a.h*.2);
   // 遠くの街（データではないので、線だけで低く）
   g.beginPath();far.forEach(([w,z],i)=>{const x=(i/45*2-1)*a.w*1.03,H=.05+.13*z,W=a.w/46*(.6+.8*w);g.rect(x-W,y0-H,W*2,H)});g.strokeStyle=css(blend(a.k(3),wh,.2),.17);g.lineWidth=a.l;g.stroke();
   if(a.e.beam>0)for(let i=0;i<5;i++){const x=(i/4*2-1)*a.w*.8,q=-PI/2+.55*Math.sin(t*.22+i*1.9),L=2.4,F=g.createRadialGradient(x,y0,0,x,y0,L);F.addColorStop(0,css(a.k(i),.3*a.e.beam));F.addColorStop(1,css(a.k(i),0));g.fillStyle=F;g.beginPath();g.moveTo(x,y0);g.arc(x,y0,L,q-.055,q+.055);g.closePath();g.fill()}
   // 目もり
   for(let n=0;n*u<y0+a.h*.93;n+=p.step){const y=y0-n*u,b=n?.24:.8;g.strokeStyle=css(wh,b);g.lineWidth=a.l*(n?1:1.6);g.beginPath();g.moveTo(-a.w*.98,y);g.lineTo(a.w*.98,y);g.stroke()}
   const top=[0,0,0,0].map(()=>-1),cx=[0,0,0,0];
   const floor=(b,m)=>{const c=a.k(p.by==='color'?b.q:b.q),x=b.x,h=u*.9,y=m>0?y0-(b.l+1)*u+u*.05:y0+(b.l+.05)*u*.62,H=m>0?h:h*.62,al=b.b*(m>0?1:a.e.water*.45*Math.max(0,1-b.l*.62*u/(a.h-y0)));if(al<=.01)return;const wv=m>0?0:.012*Math.sin(b.l*2.1+t*1.6),X=x-bw/2+wv;
    const F=g.createLinearGradient(X,0,X+bw,0);F.addColorStop(0,css(c,.5*al*ne));F.addColorStop(.5,css(c,.16*al*ne));F.addColorStop(1,css(c,.5*al*ne));g.fillStyle=F;g.fillRect(X,y,bw,H);if(m<0){g.fillStyle=css(blend(c,wh,.3),.35*al);g.fillRect(X+bw*.35,y+H*.3,bw*.3,H*.4);return}
    g.strokeStyle=css(blend(c,wh,.4),.85*al*Math.min(1,ne));g.lineWidth=a.l*1.2;g.strokeRect(X,y,bw,H);
    // 窓あかり
    const n=Math.max(1,Math.floor((bw*.5-u*.5)/Math.max(.03,u*.5))),q=(bw*.5-u*.55)/n;if(q>0)for(const s of[-1,1])for(let i=0;i<n;i++){const l=.25+.55*(noise(b.id*1.3+i*3.1,s*5,t*.12)>-.1?1:.15);g.fillStyle=css(blend(c,[255,240,200],.55),l*al*.7*ne);const wx=x+s*(u*.55+(i+.5)*q);g.fillRect(wx-q*.32,y+H*.24,q*.64,H*.52)}
    icon(g,b.s,x,y+H/2,Math.min(u*.36,bw*.24));g.fillStyle=css(blend(c,wh,.72),al);g.fill();glow(c)(g,x,y+H/2,u*.6,.2*al*ne)};
   for(const b of it)if(b.d<=0){if(a.e.water>0)floor(b,-1);floor(b,1);if(b.l>top[b.c]){top[b.c]=b.l;cx[b.c]=b.x}}
   // 屋上のあかり
   for(let c=0;c<K;c++)if(top[c]>=0){const x=cx[c],y=y0-(top[c]+1)*u,col=p.by==='color'?a.k(c):blend(a.k(c),wh,.4),r=Math.min(.1,u);g.strokeStyle=css(blend(col,wh,.5),.9);g.lineWidth=a.l*1.3;g.beginPath();g.moveTo(x-bw*.3,y);g.lineTo(x-bw*.2,y-r*.4);g.lineTo(x+bw*.2,y-r*.4);g.lineTo(x+bw*.3,y);g.moveTo(x,y-r*.4);g.lineTo(x,y-r*1.3);g.stroke();glow(col)(g,x,y-r*1.3,.06,.55+.35*Math.sin(t*1.2+c))}
   for(const [s,l,q] of pops){const e=easeOut(q/1.2);g.strokeStyle=css(wh,.7*(1-e));g.lineWidth=a.l*1.5;const x=G.x(s),y=y0-(l+.5)*u,w=bw*(.5+.3*e);g.strokeRect(x-w,y-u*(.5+.6*e),w*2,u*(1+1.2*e))}
   for(let i=0;i<14;i++){const f=i/13,y=y0+.012+(a.h-y0)*f**1.4;g.beginPath();for(let j=0;j<=60;j++){const x=(j/30-1)*a.w,Y=y+(.003+.01*f)*Math.sin(x*(11-6*f)+i*2+t);j?g.lineTo(x,Y):g.moveTo(x,Y)}g.strokeStyle=css(blend(a.k(3),wh,.2),.2*(1-f*.6)*a.e.water);g.lineWidth=a.l;g.stroke()}},
  guide(g,label){const p=a.p,G=geo(),o=rank(G.v),y0=ground(),u=scale||G.u;let last=9;for(let n=0;n*u<y0+a.h*.93;n+=p.step){const y=y0-n*u;if(last-y<.075)continue;last=y;label('s'+n,-a.w+.06,y,String(n),{size:.85,color:'#ffd27a'})}o.forEach((c,s)=>{label('v'+c,G.x(s),y0-G.v[c]*u-Math.min(.1,u)*1.3-.08,String(G.v[c]),{size:1.25});label('n'+c,G.x(s),y0+.08,p.by==='color'?`\\text{色${c+1}}`:`\\text{${shape[c]}}`,{size:.95})})}
 }},
 learn:{
  about:'ビルの1かい分が、データ1つです。{窓|まど}の形と色を見てみましょう。',
  tex(p){const v=sum(p.d,p.by),t=v.reduce((x,y)=>x+y,0),x=Math.max(...v),n=i=>p.by==='color'?`色${i+1}`:shape[i],s=p.step,q=Math.floor(v[0]/s),r=v[0]%s;return[{note:'データはぜんぶで',tex:`${v.join('+')}=${t}`},{note:`いちばん多いのは ${v.map((y,i)=>y===x?n(i):0).filter(Boolean).join('、')}`,tex:String(x)},{note:`1目もりが ${s} の時、「${n(0)}」のぼうは ${q}目もり${r?`と、あと${r}`:''}`,tex:`${s}\\times ${q}${r?`+${r}`:''}=${v[0]}`}]},
  table(p){const c=sum(p.d,'color'),s=sum(p.d,'shape');return{head:['',...shape,'合計'],rows:[...p.d.map((r,i)=>[`色${i+1}`,...r,c[i]]),['合計',...s,c.reduce((x,y)=>x+y,0)]]}},
  ask:['「色で」と「形で」を切りかえても、かわらない数は どれですか。','目もりを 2や5にすると、ぼうの高さは どう読めばよいですか。','表の数を1つえらんで、それがビルのどこにあるか さがしましょう。']
 },
 check(){const a1=sum(first,'color'),b=sum(first,'shape'),t=l=>l.reduce((x,y)=>x+y,0);return[['分け方をかえても合計は同じ',t(a1)===t(b)&&t(a1)===t(first.flat())],['色の合計は、表の横の和',a1[0]===14&&b[0]===17]]}
}};
