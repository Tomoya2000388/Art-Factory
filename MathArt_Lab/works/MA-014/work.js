// 光の分数プリズム：1本の光を同じ幅に分け、何こ分かを集めて、たし算・ひき算の帯をつくる
export default ({TAU,PI,clamp,mix,css,blend,glow,noise,num,smooth})=>{
 const den=p=>p.kind==='dec'?10:p.n,res=p=>p.op==='add'?p.a+p.b:p.a-p.b;
 const one=(p,k)=>p.kind==='dec'?num(k/10,1):k===0?'0':k===p.n?'1':`\\dfrac{${k}}{${p.n}}`;
 const full=(p,k)=>p.kind==='dec'?num(k/10,1):`\\dfrac{${k}}{${p.n}}`;
 return {
 hint:'まん中の光をなぞると、集める数がかわります',colors:['#ff4f6d','#ff9d42','#ffe45c','#3fe08f','#36b8ff','#9a6bff'],glow:.7,still:5,
 params:[
  {k:'kind',ja:'表し方',type:'pick',opts:[['frac','分数'],['dec','小数']],v:'frac',main:true},
  {k:'n',ja:'1を分ける数',min:2,max:12,v:8,unit:'等分',main:true,nice:[4,12],if:p=>p.kind==='frac'},
  {k:'op',ja:'計算',type:'pick',opts:[['add','たし算'],['sub','ひき算']],v:'add',main:true},
  {k:'a',ja:'はじめの光',min:0,max:12,v:3,unit:'こ分',main:true,nice:[2,7]},
  {k:'b',ja:'たす・ひく光',min:0,max:12,v:2,unit:'こ分',main:true,nice:[1,5]},
  {k:'gap',ja:'分けるはば',min:0,max:1,step:.05,v:.6,main:true,nice:[.2,1]},
  {k:'thread',ja:'光の糸の数',min:4,max:30,v:16,nice:[10,26]},
  {k:'bend',ja:'光のうねり',min:0,max:1,step:.05,v:.5},
 ],
 fix(p){const n=den(p);p.a=Math.min(p.a,n);p.b=Math.min(p.b,p.op==='add'?n-p.a:p.a)},
 presets:[
  {ja:'十等分のにじ',p:{kind:'dec',a:4,b:5,gap:.7},colors:['#ff3d5a','#ff9a3c','#ffe14d','#3fe08a','#3aa8ff','#a05cff']},
  {ja:'半分と半分',p:{n:2,a:1,b:1,gap:1,thread:30},colors:['#ff6fb5','#7cc8ff','#ffd98a','#c79bff','#7df0c0','#ff9a76']},
  {ja:'光をへらす',p:{n:12,op:'sub',a:10,b:4,gap:.4},colors:['#2de2c5','#3aa0ff','#8a6bff','#66e0ff','#b6f5ff','#5b5bff']},
  {ja:'金の三分の一',p:{n:3,a:1,b:1,gap:.9,thread:28},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#ffe9a8','#ff9a76']}],
 create(a){const pill=(g,x,y,w,h=13)=>{g.fillStyle='rgba(0,0,0,.72)';g.beginPath();g.roundRect(x-w*a.g,y-h*a.g,2*w*a.g,2*h*a.g,h*a.g);g.fill()};let lit=Array(12).fill(0),got=Array(12).fill(0),out=Array(12).fill(0),down=null;
  const geo=()=>{const hw=Math.min(a.w*.92,1.62),k=1+.34*a.e.gap,U=2*hw/k,n=den(a.p),w=U/n,g=n>1?(2*hw-U)/(n-1):0;return{hw,U,n,w,y0:-a.h*.8,y1:-a.h*.02,y2:a.h*.76,top:i=>-U/2+i*w,mid:i=>-hw+i*(w+g),H:Math.min(.13,a.h*.13)}};
  const pick=(x,y)=>{const G=geo(),p=a.p;let i=-1,d=9;for(let j=0;j<G.n;j++){const m=Math.abs(G.mid(j)+G.w/2-x);if(m<d){d=m;i=j}}if(down==='b'){a.set('b',p.op==='add'?clamp(i+1-p.a,0,G.n-p.a):clamp(p.a-i,0,p.a))}else a.set('a',i+1)};
  // 上の帯 → まん中 → 下の帯 をつなぐ光の糸
  const ribbon=(g,x0,x1,w,y0,y1,c,al,t,s)=>{const m=Math.round(a.e.thread),wv=a.e.bend*.09;g.beginPath();for(let j=0;j<=m;j++){const u=j/m,A=x0+u*w,B=x1+u*w,q=wv*Math.sin(t*.7+s*1.3+u*3),r=wv*Math.sin(t*.5+s*2.1+u*4+2);g.moveTo(A,y0);g.bezierCurveTo(A+q,mix(y0,y1,.42),B+r,mix(y0,y1,.58),B,y1)}const G=g.createLinearGradient(0,y0,0,y1);const wh=[255,255,255];G.addColorStop(0,css(blend(c[0],wh,.4),al));G.addColorStop(.5,css(blend(c[0],c[1],.5),al*.55));G.addColorStop(1,css(blend(c[1],wh,.2),al));g.strokeStyle=G;g.lineWidth=a.l;g.stroke()};
  const tile=(g,x,y,w,H,c,al,hatch)=>{const wh=[255,255,255],q=Math.min(w*.05,.012),G=g.createLinearGradient(0,y,0,y+H);G.addColorStop(0,css(blend(c,wh,.35),al*.95));G.addColorStop(.5,css(c,al*.6));G.addColorStop(1,css(blend(c,wh,.12),al*.85));g.fillStyle=G;g.beginPath();g.roundRect(x+q,y,w-2*q,H,Math.min(.018,w*.2));g.fill();g.strokeStyle=css(blend(c,wh,.6),Math.min(1,al*1.1));g.lineWidth=a.l*1.2;g.stroke();if(hatch){g.save();g.clip();g.beginPath();for(let k=-H;k<w;k+=.028){g.moveTo(x+k,y+H);g.lineTo(x+k+H,y)}g.strokeStyle=css(wh,.4*al);g.lineWidth=a.l;g.stroke();g.restore()}};
  return {
  step(dt){const p=a.p,n=den(p),k=1-Math.exp(-dt*5);for(let i=0;i<12;i++){const add=p.op==='add',on=i<p.a||add&&i<p.a+p.b,off=!add&&i>=p.a-p.b&&i<p.a;lit[i]+=((i<n&&on?1:0)-lit[i])*k;got[i]+=((i<n&&i<res(p)?1:0)-got[i])*k*.8;out[i]+=((off?1:0)-out[i])*k}},
  down(x,y){down=y>geo().H*1.4+geo().y1?'b':'a';pick(x,y)},move(x,y){if(down)pick(x,y)},up(){down=null},
  handles(){const G=geo(),p=a.p,r=res(p);return[{id:'b',x:G.top(p.op==='add'?r:p.a-p.b),y:G.y2+G.H+.07,move(x){const k=clamp(Math.round((x+G.U/2)/G.w),0,G.n);a.set('b',p.op==='add'?clamp(k-p.a,0,G.n-p.a):clamp(p.a-k,0,p.a))}}]},
  draw(g,t){const p=a.p,G=geo(),{n,w,H,y0,y1,y2,U}=G,wh=[255,255,255];g.globalCompositeOperation='lighter';const col=i=>a.line(n>1?i/(n-1):0);
   // 1本の光が入ってくる
   const B=g.createLinearGradient(-a.w,0,a.w,0);B.addColorStop(0,css(wh,0));B.addColorStop(.5,css(wh,.3));B.addColorStop(1,css(wh,0));g.fillStyle=B;g.fillRect(-a.w,y0+H*.42,2*a.w,H*.16);
   for(let i=0;i<n;i++){const c=col(i),l=lit[i],e=out[i],f=got[i],al=.24+.62*l*(.85+.15*Math.sin(t+i));ribbon(g,G.top(i),G.mid(i),w,y0+H,y1,[blend(c,wh,.45),c],al,t,i);
    if(f>.01)ribbon(g,G.mid(i),G.top(i),w,y1+H,y2,[c,i<p.a?c:blend(c,wh,.25)],.8*f,t,i+20);
    if(e>.02){ // ひかれた光は、ほどけて消えていく
     g.beginPath();for(let j=0;j<=12;j++){const x=G.mid(i)+j/12*w;g.moveTo(x,y1+H);g.bezierCurveTo(x+.05*Math.sin(t+j),y1+H+.12,x+.2*noise(j*.4,i,t*.3),y1+H+.25,x+.34*noise(i*2+j*.3,t*.25),y1+H+.42)}const Q=g.createLinearGradient(0,y1+H,0,y1+H+.42);Q.addColorStop(0,css(c,.5*e));Q.addColorStop(1,css(c,0));g.strokeStyle=Q;g.lineWidth=a.l;g.stroke()}
    tile(g,G.top(i),y0,w,H,blend(c,wh,.55),.8,false);tile(g,G.mid(i),y1-.02*l,w,H,c,.13+.85*l*(1-.6*e),p.op==='add'?i>=p.a&&i<p.a+p.b:e>.5);
    if(f>.01)tile(g,G.top(i),y2,w,H,c,.92*f,p.op==='add'&&i>=p.a);
    for(let k=0;k<2;k++){const s=(t*.22+k/2+i*.137)%1,u=.5+.3*Math.sin(i*3+k),x=mix(G.top(i),G.mid(i),smooth(.1,.9,s))+u*w,y=mix(y0+H,y1,s);glow(c)(g,x,y,.028,(.25+.75*l)*Math.sin(s*PI));if(f>.3){const s2=(s+.5)%1;glow(c)(g,mix(G.mid(i),G.top(i),smooth(.1,.9,s2))+u*w,mix(y1+H,y2,s2),.028,Math.sin(s2*PI)*f)}}}
   g.strokeStyle=css(wh,.4);g.lineWidth=a.l;g.strokeRect(-U/2,y2,U,H);g.beginPath();for(let i=1;i<n;i++){const x=G.top(i);g.moveTo(x,y2+H);g.lineTo(x,y2+H+.025)}g.stroke()},
  guide(g,label){const p=a.p,G=geo(),{n,w,H}=G;pill(g,0,G.y0+H/2,12,12);label('one',0,G.y0+H/2,'1',{size:1.2});for(let i=0;i<n;i++)if(n<=6||a.w>1.1||i%3===0)pill(g,G.mid(i)+w/2,G.y1+H/2-.01,n>8?9:12,p.kind==='dec'?10:17),label('u'+i,G.mid(i)+w/2,G.y1+H/2-.01,one(p,1),{size:n>8?.62:.75});const r=res(p);if(p.a)pill(g,G.mid(p.a-1)+w,G.y1-.1,13,p.kind==='dec'?11:19),label('a',G.mid(p.a-1)+w,G.y1-.1,full(p,p.a),{size:.95,color:'#ffd27a'});if(r)pill(g,G.top(r),G.y2-.1,13,p.kind==='dec'?11:19),label('r',G.top(r),G.y2-.1,full(p,r),{size:1,color:'#ffd27a'})}
 }},
 learn:{
  about:'いちばん上が1。まん中の1まいは、どれも同じ大きさです。',
  tex(p){const n=den(p),r=res(p),u=full(p,1),s=p.op==='add'?'+':'-';return[{note:`1を${n}等分した1こ分`,tex:p.kind==='dec'?'\\dfrac{1}{10}=0.1':u},{note:p.op==='add'?`${u.startsWith('0')?'0.1':'$'+u+'$'} が ${p.a}こと ${p.b}こで、${r}こ分`:`${u.startsWith('0')?'0.1':'$'+u+'$'} の ${p.a}こから ${p.b}こをとると、${r}こ分`,tex:`${full(p,p.a)}${s}${full(p,p.b)}=${full(p,r)}${r===n&&p.kind==='frac'?'=1':''}`}]},
  table:p=>{const n=den(p),k=Array.from({length:n+1},(_,i)=>i).slice(1);return{head:['何こ分',...k],rows:[['大きさ',...k.map(i=>`$${p.kind==='dec'?num(i/10,1):`\\frac{${i}}{${n}}`}$`)]]}},
  ask:['1を分ける数をふやすと、1こ分の大きさは どうなりますか。','たすと ちょうど1になる組み合わせを、3つ見つけましょう。','「小数」に切りかえて、$\\dfrac{3}{10}$ と同じ大きさをさがしましょう。']
 },
 check(){let ok=true;for(let n=2;n<=12;n++)for(let x=0;x<=n;x++)for(let y=0;y<=n;y++)for(const op of['add','sub']){const p={kind:'frac',n,a:x,b:y,op};p.b=Math.min(p.b,op==='add'?n-x:x);const r=res(p);ok&&=r>=0&&r<=n&&Math.abs((op==='add'?x/n+p.b/n:x/n-p.b/n)-r/n)<1e-9}return[['分子だけの計算と、大きさの計算が同じ',ok]]}
}};
