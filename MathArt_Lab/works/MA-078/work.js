// 指数の都市：左から右へ時間が進み、同じ時間がたつごとにビルの高さが同じ倍率で変わる。y = C・a^x
export default ({TAU,clamp,mix,ease,num,css,blend,glow,random,smooth})=>{
 const f=(p,x)=>p.C*Math.pow(p.a,x),fmt=x=>x>=1e6||x>0&&x<.001?`${num(x/10**Math.floor(Math.log10(x)),2)}\\times 10^{${Math.floor(Math.log10(x))}}`:num(x,3);
 return {
 hint:'横になぞると底 a が、縦になぞると高さが変わります',colors:['#3aa0ff','#8a6bff','#ff6fb5','#ffd28a','#2de2c5'],glow:.7,still:6,
 params:[
  {k:'a',ja:'底（1たつごとの倍率）',tex:'a',min:.2,max:3,step:.01,v:1.32,main:true,nice:[.7,1.6]},
  {k:'C',ja:'はじめの高さ',tex:'C',min:.5,max:60,step:.5,v:5,main:true,nice:[2,20]},
  {k:'T',ja:'見る時間の長さ',min:2,max:16,v:10,main:true,nice:[6,14]},
  {k:'cap',ja:'表示する高さの上限',min:5,max:300,step:5,v:70,main:true,nice:[40,160]},
  {k:'n',ja:'1列のビルの数',min:6,max:70,v:28,main:true,nice:[18,60]},
  {k:'rows',ja:'街の奥ゆき',min:1,max:7,v:4,main:true,nice:[2,6]},
  {k:'pair',ja:'逆数の底の街を重ねる',type:'toggle',v:false,main:true},
  {k:'win',ja:'窓のあかり',min:0,max:1,step:.05,v:.65},
  {k:'water',ja:'水面のうつりこみ',min:0,max:1,step:.05,v:.5},
 ],
 fix(p){if(Math.abs(p.a-1)<.005)p.a=1.01},
 presets:[
  {ja:'消えていく街',p:{a:.78,C:60,T:14,cap:70,n:50},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'交差する未来',p:{a:1.35,C:14,T:8,cap:150,pair:true,n:30,rows:2},colors:['#0fd4ff','#2b7bff','#b6f5ff','#ffd773','#ff8a3c']},
  {ja:'天をつく',p:{a:2,C:1,T:9,cap:300,n:26,rows:5},colors:['#ffd773','#ffb347','#ff9a76','#fff1c9','#e08b3a']},
  {ja:'静かな成長',p:{a:1.08,C:22,T:16,cap:90,n:64,rows:6},colors:['#4be38a','#23c4a7','#5aa9ff','#b7f06a','#f6e58d']}],
 create(a){let born=0,T=0,from=null;const G0=()=>a.h*.5,H=()=>a.h*1.34;
  const lay=(j,m)=>{const d=j/Math.max(m,1);return{k:1-.3*d,y:G0()-.36*d*Math.min(1,a.h),al:1-.72*d}};
  return {
  replay(){born=0},step(dt){born+=dt;T+=dt},facts(){const x=(T*.09%1)*a.p.T;return{x}},
  down(x,y,id){from??={id,x,y}},move(x,y,id){if(from?.id!==id)return;a.set('a',clamp(a.p.a+(x-from.x)*.35,.2,3));a.set('C',clamp(a.p.C*Math.exp(-(y-from.y)*1.4),.5,60));if(Math.abs(x-from.x)>.012)from.x=x;if(Math.abs(y-from.y)>.03||a.p.C===60)from.y=y},up(){from=null},
  draw(g,t){const p={...a.p,a:a.e.a,C:a.e.C,T:a.e.T,cap:a.e.cap},W=[255,255,255],n=p.n,R=a.small?Math.min(p.rows,4):p.rows,cur=(T*.09%1);
   // 空
   const S=g.createLinearGradient(0,-a.h,0,G0());S.addColorStop(0,css(a.k(1),0));S.addColorStop(1,css(a.k(1),.2));g.fillStyle=S;g.fillRect(-a.w,-a.h,2*a.w,a.h+G0());
   const city=(q,j,m,sh,front)=>{const L=lay(j,m),wd=2*a.w*1.04*L.k/n,x0=-a.w*1.04*L.k,y0=L.y;
    for(let i=0;i<n;i++){const x=(i+.5)/n*p.T,v=f(q,x),h=Math.min(v/p.cap,1.02)*H()*L.k,over=v>p.cap,up=ease(clamp(born*1.3-i/n*1.1-j*.12)),hh=h*up,X=x0+i*wd,z=a.random?((Math.imul(i+1,7919)^Math.imul(j+3,104729))>>>0)%1000/1000:0,bw=wd*(.58+.3*z),near=Math.max(0,1-Math.abs(cur-(i+.5)/n)*n*.45),c=blend(front?a.k(3):a.line(i/n*.75),a.k(4),z*.18+(front?.2:0)),al=L.al;if(hh<.0006)continue;const y=y0-hh;
     // 手前のビルが奥を隠す
     g.globalCompositeOperation='source-over';g.fillStyle=css(blend([3,5,14],c,.05),1);g.fillRect(X,y,bw,hh);g.globalCompositeOperation='lighter';
     const B=g.createLinearGradient(0,y,0,y0);B.addColorStop(0,css(blend(c,W,.1),al*(.5+.45*near)));B.addColorStop(Math.min(.5,.06/Math.max(hh,.06)),css(c,al*(.24+.3*near)));B.addColorStop(1,css(c,al*.05));g.fillStyle=B;g.fillRect(X,y,bw,hh);
     // 窓
     if(p.win>0&&bw>a.l*3.2){const cols=clamp(Math.floor(bw/(a.l*4.2)),1,5),cw=bw/cols,rh=Math.max(a.l*5.5,cw*1.15),rn=Math.min(70,Math.floor(hh/rh));g.fillStyle=css(blend(c,W,.6),al*p.win*(.8+.2*near));g.beginPath();for(let r=0;r<rn;r++)for(let k=0;k<cols;k++){const s=((Math.imul(i*131+r*17+k*7+j*977,2654435761))>>>0)/4294967296;if(s+.12*Math.sin(t*(.3+s)+s*50)>.62)g.rect(X+(k+.24)*cw,y+(r+.4)*rh,cw*.52,rh*.42)}g.fill()}
     g.strokeStyle=css(blend(c,W,.5),al*(.75+.25*near));g.lineWidth=a.l*1.3;g.beginPath();g.moveTo(X,y);g.lineTo(X+bw,y);g.stroke();
     if(over&&up>.98){const F=g.createLinearGradient(0,y,0,y-.34);F.addColorStop(0,css(c,.5*al));F.addColorStop(1,css(c,0));g.fillStyle=F;g.fillRect(X+bw*.2,y-.34,bw*.6,.34)}
     if(near>.3&&!j)glow(blend(c,W,.3))(g,X+bw/2,y,.13*near,.9*near);
     if(!j&&p.water>0){const w=Math.min(hh*.6,a.h-y0),D=g.createLinearGradient(0,y0,0,y0+w+.01);D.addColorStop(0,css(c,p.water*.5));D.addColorStop(1,css(c,0));g.fillStyle=D;for(let r=0;r<9;r++){const yy=y0+.012+w*r/9,s=Math.sin(t*1.4+r*1.7+i*.6)*wd*.12*(r/5);g.fillRect(X+s,yy,bw,w/9*.62)}}}};
   for(let j=R-1;j>=0;j--)city({a:p.a,C:p.C},j,R,0,false);
   if(p.pair)city({a:1/p.a,C:p.C},0,1,0,true);
   g.strokeStyle=css(W,.4);g.lineWidth=a.l;g.beginPath();g.moveTo(-a.w,G0());g.lineTo(a.w,G0());g.stroke();
   // 曲線
   g.strokeStyle=css(blend(a.k(3),W,.5),.75);g.lineWidth=a.l*1.6;g.beginPath();for(let i=0;i<=90;i++){const x=i/90*p.T,y=G0()-Math.min(f(p,x)/p.cap,1.6)*H(),X=(-1+2*i/90)*a.w*1.04;i?g.lineTo(X,y):g.moveTo(X,y)}g.stroke()},
  guide(g,label){const p=a.p,W=a.w*1.04,X=x=>(-1+2*x/p.T)*W,st=p.T>8?2:1;for(let i=0;i*st<=p.T;i++){const x=i*st,v=f(p,x),y=G0()-v/p.cap*H();label('x'+i,clamp(X(x),-a.w*.94,a.w*.94),G0()+.08,`${x}`);if(y>-a.h*.96&&a.w>1.1||y>-a.h*.96&&i%2===0){label('v'+i,clamp(X(x),-a.w*.9,a.w*.9),Math.min(y-.08,G0()-.06),fmt(v),{color:'#ffd27a'})}}label('t',a.w*.95,G0()+.16,'x')}
 }},
 learn:{
  about:'横が時間 $x$、ビルの高さが $y$ です。上限より高いビルは、そこで切って上に光を出しています（値は計算し続けています）。奥の列は、同じ街をくり返したものです。',
  tex(p){const T=p.T;return[{note:'指数関数',tex:`y=${num(p.C)}\\times ${num(p.a)}^{x}`},{note:p.a>1?'a > 1 なので、時間とともに増え続けます':'0 < a < 1 なので、減り続けます（0 にはなりません）',tex:p.a>1?'x_1<x_2\\ \\Rightarrow\\ a^{x_1}<a^{x_2}':'x_1<x_2\\ \\Rightarrow\\ a^{x_1}>a^{x_2}'},{note:'時間が 1 進むごとの倍率は、どこでも同じ',tex:`\\dfrac{a^{x+1}}{a^x}=a=${num(p.a)},\\quad \\dfrac{a^{x+2}}{a^x}=a^2=${num(p.a**2,4)}`},{note:`x = ${T} の時`,tex:`y\\fallingdotseq ${fmt(f(p,T))}`},{note:p.a>1?'2倍になるまでの時間':'半分になるまでの時間',tex:`${p.a>1?'\\log_{a}2':'\\log_{a}\\dfrac12'}\\fallingdotseq ${num(Math.abs(Math.log(2)/Math.log(p.a)),2)}`},...(p.pair?[{note:'重ねた街の底は a の逆数',tex:`y=${num(p.C)}\\times\\left(\\dfrac{1}{${num(p.a)}}\\right)^{x}=${num(p.C)}\\times ${num(p.a)}^{-x}`}]:[])]},
  table:p=>({head:['$x$','$y$','1つ前の何倍'],rows:Array.from({length:Math.min(p.T,10)+1},(_,x)=>[x,`$${fmt(f(p,x))}$`,x?num(p.a):'—'])}),
  ask:['$a=1.5$ の街と $a=0.67$ の街を重ねると、どんな関係に見えますか。','はじめの高さを2倍にすると、2倍になるまでの時間は変わりますか。','$a=1$ だと何が起こりますか。指数関数で $a=1$ をのぞくのはなぜでしょう。'],
  more:()=>[{note:'指数は分数や負の数にも広げられます',tex:'a^{0}=1,\\quad a^{-n}=\\dfrac{1}{a^{n}},\\quad a^{\\frac{m}{n}}=\\sqrt[n]{a^{m}}'}]
 },
 check(){const p={a:1.7,C:3};return[['同じ時間幅で同じ倍率',[0,1.3,4].every(x=>Math.abs(f(p,x+2)/f(p,x)-1.7**2)<1e-9)],['逆数の底は左右の反転',Math.abs(f({a:1/1.7,C:3},2)-f(p,-2))<1e-12],['はじめの高さ',f(p,0)===3]]}
}};
