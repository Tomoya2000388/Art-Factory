// 分布の結晶：データの粒が降って階級ごとに積もり、水晶の柱になる。柱の肩の高さが度数
export default ({TAU,PI,clamp,mix,mod,num,css,blend,glow,line,random,easeOut})=>{
 // 0以上100未満の値を作る
 const make=(p,rd)=>{const o=[];for(let i=0;i<p.n;i++){let v;do{const z=rd.normal();v=p.shape==='two'?(rd()<.5?p.mid-22:p.mid+22)+z*p.sd*.6:p.shape==='skew'?p.mid-22+Math.abs(z)*p.sd*1.7:p.shape==='flat'?rd()*100:p.mid+z*p.sd}while(!(v>=0&&v<100));o.push(v)}return o};
 const count=(D,w)=>{const c=Array(Math.ceil(100/w)).fill(0);for(const v of D)c[Math.min(c.length-1,Math.floor(v/w))]++;return c};
 const cum=c=>{let s=0;return c.map(v=>s+=v)};
 return {
 hint:'押した所に、データが1つ加わります',colors:['#7cf3e0','#4aa8ff','#8a6bff','#ff7ac4','#ffe2a8'],glow:.7,still:7.5,
 params:[
  {k:'n',ja:'データの数',min:20,max:600,step:10,v:260,unit:'個',main:true,nice:[120,500]},
  {k:'shape',ja:'データの作り方',type:'pick',opts:[['bell','山が1つ'],['two','山が2つ'],['skew','かたより'],['flat','まんべんなく']],v:'bell',main:true},
  {k:'w',ja:'階級の幅',type:'pick',opts:[[2,'2'],[4,'4'],[5,'5'],[10,'10'],[20,'20']],v:5,main:true},
  {k:'mid',ja:'中心のめやす',min:25,max:75,v:50,main:true},
  {k:'sd',ja:'ちらばり',min:3,max:25,v:14,main:true,nice:[7,20]},
  {k:'show',ja:'柱の高さ',type:'pick',opts:[['n','度数'],['rel','相対度数'],['cum','累積度数']],v:'n',main:true},
  {k:'clear',ja:'加えたデータを消す',type:'action',main:true,run:a=>a.set('more',[],true)},
  {k:'fall',ja:'降る速さ',min:.2,max:3,step:.1,v:1},
  {k:'ridge',ja:'てっぺんを結ぶ線（度数折れ線）',type:'toggle',v:true},
  {k:'more',ja:'加えたデータ',type:'data',v:[],clean:v=>Array.isArray(v)&&v.length<=200&&v.every(x=>typeof x==='number'&&x>=0&&x<100)?v:undefined},
 ],
 presets:[
  {ja:'ふたつの峰',p:{shape:'two',w:4,n:420,sd:13},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'細い水晶林',p:{w:2,n:600,sd:17},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'積もる階段',p:{show:'cum',w:5,n:300},colors:['#ffd773','#ffb347','#e08b3a','#ff7a5c','#fff1c9']},
  {ja:'大きな原石',p:{shape:'skew',w:10,n:200,sd:16},colors:['#b48cff','#7f8cff','#ff8fd8','#66e0ff','#e6d4ff']}],
 create(a){let time=0,key='',D=[],L=[];
  const data=()=>{const p=a.p,k=[p.n,p.shape,p.mid,p.sd,a.seed].join();if(k!==key){key=k;D=make(p,a.random('data'));L=D.map((_,i)=>i/D.length*4.4)}return D};
  const geo=()=>({W:Math.min(a.w*.93,1.7),y:Math.min(a.h*.6,1.15),H:Math.min(a.h*1.35,2.1)});
  let H=[];const fly=[];
  return {
  replay(){time=0},changed(){if(fly.length>a.p.more.length)fly.length=0},
  step(dt){time+=dt*a.p.fall},
  down(x){const {W}=geo(),v=clamp((x+W)/(2*W)*100,0,99.9);if(a.p.more.length<200){fly.push(time);a.set('more',[...a.p.more,+v.toFixed(1)],true)}},
  facts(){return{c:count([...data(),...a.p.more],a.p.w)}},
  draw(g,t){const p=a.p,B=data(),w=p.w,m=Math.ceil(100/w),{W,y,H:TOP}=geo(),bw=2*W/m,all=count([...B,...p.more],w),DROP=1.15,top=p.show==='cum'?B.length+p.more.length:Math.max(1,...all);
   const now=Array(m).fill(0),drops=[],add=(v,t0,i)=>{const b=Math.min(m-1,Math.floor(v/w)),q=(time-t0)/DROP;if(q>=1)now[b]++;else if(q>0)drops.push([v,b,q,i])};B.forEach((v,i)=>add(v,L[i],i));p.more.forEach((v,i)=>add(v,fly[i]??-9,i));
   const val=p.show==='cum'?cum(now):now,h=val.map(v=>v/top*TOP*.8);if(H.length!==m)H=h.slice();h.forEach((v,i)=>{H[i]+=(v-H[i])*.25;if(a.small)H[i]=v});g.globalCompositeOperation='lighter';
   const bg=g.createLinearGradient(0,y-TOP,0,y);bg.addColorStop(0,css(a.k(2),0));bg.addColorStop(1,css(a.k(2),.13));g.fillStyle=bg;g.fillRect(-a.w,y-TOP,2*a.w,TOP);
   const cr=(i,sg,al)=>{const v=H[i];if(v<.002)return;const x=-W+i*bw,g0=bw*.05,x0=x+g0,x1=x+bw-g0,c=a.line(m>1?i/(m-1):0),c2=blend(c,[255,255,255],.55),k1=mix(x0,x1,.3+.06*Math.sin(i*2.4)),k2=mix(x0,x1,.72+.07*Math.cos(i*1.7)),tip=Math.min(bw*.75,.16,v*.6+.01),tx=mix(x0,x1,.5+.13*Math.sin(i*3.1)),Y=q=>y-sg*q,b=.5+.5*Math.sin(t*1.1-i*.55);
     const face=(xa,xb,s)=>{const G=g.createLinearGradient(0,Y(0),0,Y(v));G.addColorStop(0,css(c,al*s*.12));G.addColorStop(.75,css(c,al*s*.5));G.addColorStop(1,css(c2,al*s*.85));g.fillStyle=G;g.beginPath();g.moveTo(xa,Y(0));g.lineTo(xa,Y(v));g.lineTo(tx,Y(v+tip));g.lineTo(xb,Y(v));g.lineTo(xb,Y(0));g.fill()};face(x0,k1,.45);face(k1,k2,.95);face(k2,x1,.6);
     g.strokeStyle=css(c2,al*(.45+.45*b));g.lineWidth=a.l;for(const q of[x0,k1,k2,x1]){g.beginPath();g.moveTo(q,Y(0));g.lineTo(q,Y(v));g.lineTo(tx,Y(v+tip));g.stroke()}g.beginPath();g.moveTo(x0,Y(v));g.lineTo(x1,Y(v));g.stroke();
     // 1つずつのデータの層
     const nn=val[i],st=Math.max(1,Math.ceil(nn/40));g.strokeStyle=css(c2,al*.16);for(let j=st;j<nn;j+=st)line(g,x0,Y(j/nn*v),x1,Y(j/nn*v));
     if(sg>0){const f=mod(t*.2+i*.37,1);glow(c2)(g,mix(k1,k2,.5),Y(v*f),bw*.7,.5*Math.sin(f*PI));glow(c2)(g,tx,Y(v+tip),.05+.02*b,.8)}};
   for(let i=0;i<m;i++)cr(i,1,1);g.save();for(let i=0;i<m;i++){g.globalAlpha=1;g.save();g.beginPath();g.rect(-a.w,y,2*a.w,a.h-y);g.clip();cr(i,-.4,.3);g.restore()}g.restore();
   g.strokeStyle=css([255,255,255],.35);g.lineWidth=a.l;line(g,-W,y,W,y);
   if(p.ridge){g.strokeStyle=css(a.k(4),.9);g.lineWidth=a.l*1.5;g.beginPath();for(let i=0;i<m;i++){const x=-W+(p.show==='cum'?i+1:i+.5)*bw;i?g.lineTo(x,y-H[i]):g.moveTo(x,y-H[i])}g.stroke()}
   for(const [v,b,q,i] of drops){const x=-W+v/100*2*W,y0=-a.h*1.05,y1=y-H[b],f=q*q,Y=mix(y0,y1,f),c=a.line(m>1?b/(m-1):0),l=.05+.2*q;const G=g.createLinearGradient(0,Y-l,0,Y);G.addColorStop(0,css(c,0));G.addColorStop(1,css(c,.8));g.strokeStyle=G;g.lineWidth=a.l*1.3;line(g,x,Y-l,x,Y);glow(c)(g,x,Y,.045,1)}
   for(let i=0;i<30;i++){const x=(mod(i*.618+t*.006,1)*2-1)*a.w,f=mod(i*.37+t*.02,1);glow(a.k(i))(g,x,y-f*TOP,.013,.5*Math.sin(f*PI))}},
  guide(g,label){const p=a.p,m=Math.ceil(100/p.w),{W,y,H:TOP}=geo(),bw=2*W/m,c=count([...data(),...p.more],p.w),val=p.show==='cum'?cum(c):c,tot=c.reduce((s,v)=>s+v,0),top=p.show==='cum'?tot:Math.max(1,...c),every=Math.ceil(m*.19/(2*W)*1.6)||1,e2=Math.max(1,Math.ceil(m*.1/(2*W)*2));for(let i=0;i<=m;i+=Math.max(1,Math.round(10/p.w)))label('x'+i,-W+i*bw,y+.07,String(i*p.w));for(let i=0;i<m;i+=e2)if(c[i])label('v'+i,-W+(i+.5)*bw,y-val[i]/top*TOP*.8+.06,p.show==='rel'?num(c[i]/tot,2):String(val[i]),{size:.85})}
 }},
 learn:{live:true,
  about:'柱の肩（とがった先の下）の高さが、その階級の度数です。「累積度数」にすると、左からの合計になります。',
  tex(p,f){const c=f?.c||[1],N=c.reduce((s,v)=>s+v,0),mx=Math.max(...c),i=c.indexOf(mx);return[{note:`度数がいちばん大きい階級（${i*p.w} 以上 ${(i+1)*p.w} 未満）の相対度数`,tex:`\\dfrac{\\text{階級の度数}}{\\text{度数の合計}}=\\dfrac{${mx}}{${N}}\\fallingdotseq ${num(mx/N,2)}`},{note:'その階級の階級値（この度数分布の最頻値）',tex:`\\dfrac{${i*p.w}+${(i+1)*p.w}}{2}=${num((i+.5)*p.w)}`}]},
  table(p,f){const c=f?.c||[1],N=c.reduce((s,v)=>s+v,0)||1,k=cum(c);return{head:['階級','度数','相対度数','累積度数','累積相対度数'],rows:c.map((v,i)=>[`${i*p.w}〜${(i+1)*p.w}`,v,num(v/N,2),k[i],num(k[i]/N,2)])}},
  ask:['階級の幅を変えると、同じデータでも山の見え方が変わります。どの幅が特ちょうをつかみやすいですか。','データの数がちがう2つの分布は、度数と相対度数のどちらで比べるとよいですか。','累積相対度数が $0.5$ をこえるのは、どの階級ですか。']
 },
 check(){const D=make({n:300,shape:'two',mid:50,sd:14},random('t'));return[['度数の合計はデータの数',[2,4,5,10,20].every(w=>count(D,w).reduce((s,v)=>s+v,0)===300)],['累積の最後は合計',cum(count(D,5)).at(-1)===300],['境目の値は右の階級に入る',count([10],10)[1]===1]]}
}};
