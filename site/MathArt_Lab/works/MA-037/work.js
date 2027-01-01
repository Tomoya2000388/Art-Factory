// 正負のエネルギー：＋1と−1を光の粒にし、2種類の電気のような力の線でつなぐ。＋と−が1つずつ重なると0になって消える
export default ({TAU,GOLD,clamp,mix,mod,smooth,ease,num,paren,frac,css,blend,glow,ring,line})=>{
 const calc=p=>p.op==='add'?p.a+p.b:p.op==='sub'?p.a-p.b:p.op==='mul'?p.a*p.b:p.a/p.b;
 // 計算を粒で表す。s＝符号、g＝まとまりの番号
 const units=p=>{const o=[],put=(n,s,g)=>{for(let i=0;i<n;i++)o.push({s,g,i,n})},A=Math.abs(p.a),B=Math.abs(p.b),sg=Math.sign;
  if(p.op==='add'||p.op==='sub'){put(A,sg(p.a),0);put(B,sg(p.b)*(p.op==='sub'?-1:1),1)}
  else if(p.op==='mul')for(let k=0;k<B;k++)put(A,sg(p.a*p.b),k);
  else for(let k=0;k<B;k++)put(Math.floor((A+B-1-k)/B),sg(p.a*p.b),k);return o};
 const LIFE=11; // 1組が消えて、また0から生まれるまでの秒数
 return {
 hint:'右を押すと＋1、左を押すと−1が加わります',colors:['#ff5a4d','#2f8bff','#ffd9a0'],glow:.75,still:5.6,
 params:[
  {k:'a',ja:'はじめの数',tex:'a',min:-9,max:9,v:7,main:true,nice:[2,9]},
  {k:'op',ja:'計算',type:'pick',opts:[['add','たす'],['sub','ひく'],['mul','かける'],['div','わる']],v:'add',main:true},
  {k:'b',ja:'次の数',tex:'b',min:-9,max:9,v:-5,main:true,nice:[-9,-2]},
  {k:'neg',ja:'次の数の符号を反対にする',type:'action',main:true,run:a=>a.set('b',-a.p.b,true)},
  {k:'pair',ja:'＋と−が出会うと',type:'pick',opts:[['loop','消えて、また生まれる'],['gone','消えたまま'],['keep','消えない']],v:'loop',main:true},
  {k:'lines',ja:'力の線の数',min:0,max:420,step:10,v:260,main:true,nice:[160,380]},
  {k:'size',ja:'粒の大きさ',min:.4,max:2,step:.05,v:1,nice:[.7,1.5]},
  {k:'swing',ja:'ゆれの大きさ',min:0,max:2,step:.05,v:1},
 ],
 fix(p){if(p.op==='div'&&p.b===0)p.b=1}, // 0でわることはできない
 presets:[
  {ja:'ちょうど0になる',p:{a:6,b:-6},colors:['#ff8a3c','#3aa0ff','#fff1c9']},
  {ja:'負の数をひく',p:{a:-4,op:'sub',b:-7,lines:320},colors:['#ff6fb5','#2de2c5','#ffd28a']},
  {ja:'負×負の花',p:{a:-6,op:'mul',b:-6,lines:400,size:.8},colors:['#ffb347','#5b8bff','#fff1c9']},
  {ja:'青の群れ',p:{a:5,op:'mul',b:-7,lines:400,size:.8},colors:['#ff5d8f','#0fd4ff','#b6f5ff']},
  {ja:'三つに分ける',p:{a:9,op:'div',b:3,lines:300,size:1.3},colors:['#ffc861','#7a5cff','#ffffff']}],
 create(a){let clock=0,push=[],press=null;const shift=[];
  const homes=()=>{const p=a.p,U=units(p),G=U.length?Math.max(...U.map(u=>u.g))+1:1,two=p.op==='add'||p.op==='sub',tall=a.h>a.w,W=Math.min(a.w,1.75),H=Math.min(a.h,1.5);
   return U.map(u=>{let cx,cy,r;if(two){const s=u.g?1:-1;cx=tall?s*.18:s*W*.5;cy=tall?s*H*.45:s*.1;r=.125*Math.sqrt(u.i+.35)}else{const q=u.g/G*TAU-TAU/4,R=G===1?0:.63;cx=Math.cos(q)*R*W*(tall?.95:.82);cy=Math.sin(q)*R*H*(tall?.85:1);r=Math.min(.12,.5/Math.sqrt(u.n*G+1))*Math.sqrt(u.i+.3)}
    const f=u.i*GOLD+u.g*1.7;return[cx+Math.cos(f)*r,cy+Math.sin(f)*r]})};
  // その時刻の粒の位置と強さ w（0＝消えている）
  const now=t=>{const p=a.p,U=units(p),H=homes(),A=U.filter(u=>u.g===0).length,B=U.length-A,can=(p.op==='add'||p.op==='sub')&&A&&B&&U[0].s!==U[A].s,m=can&&p.pair!=='keep'?Math.min(A,B):0,o=[],fl=[];
   U.forEach((u,i)=>{const k=.022*a.e.swing,x=H[i][0]+Math.cos(t*.7+i*2.4)*k*2,y=H[i][1]+Math.sin(t*.9+i*1.7)*k*2,d=shift[i]||[0,0];let X=x+d[0],Y=y+d[1],w=1;
    if(u.i<m){const j=u.g?u.i:A+u.i,q=clock-u.i*.62,c=p.pair==='gone'?Math.min(Math.max(q,0),7):q<0?0:mod(q,LIFE),e=c<8.6?ease((c-2.8)/3):1-ease((c-8.6)/2.2),mx=(H[i][0]+H[j][0])/2+Math.sin(u.i*2.1)*.18,my=(H[i][1]+H[j][1])/2+Math.cos(u.i*2.7)*.3,spin=Math.sin(e*Math.PI)*.22*(u.g?1:-1);X=mix(X,mx,e)+spin*(H[j][1]-H[i][1]);Y=mix(Y,my,e)-spin*(H[j][0]-H[i][0])*.8;w=c<8.6?1-smooth(5.5,5.85,c):smooth(8.6,9,c);if(!u.g&&c>5.5&&c<8)fl.push([mx,my,(c-5.5)/2.5]);if(!u.g&&c>8.5&&c<9.6)fl.push([mx,my,(c-8.5)/1.1*.5])}
    o.push({x:X,y:Y,s:u.s,w,i})});return{o,fl,m}};
  return {
  replay(){clock=0},
  step(dt){clock+=dt;const k=Math.exp(-dt*1.4);for(const s of shift)if(s){s[0]*=k;s[1]*=k}},
  down(x,y,id){press={id,x,y,far:0}},
  move(x,y,id){if(press?.id!==id)return;const dx=x-press.x,dy=y-press.y;press.far+=Math.hypot(dx,dy);now(a.t).o.forEach(q=>{const d=(q.x-x)**2+(q.y-y)**2,f=Math.exp(-d/.09),s=shift[q.i]||=[0,0];s[0]=clamp(s[0]+dx*f,-1,1);s[1]=clamp(s[1]+dy*f,-1,1)});press.x=x;press.y=y},
  up(x,y,id){if(press?.id===id&&press.far<.04){const n=a.p.b+(x>=0?1:-1);if(Math.abs(n)<=9)a.set('b',n,true)}press=null},
  draw(g,t){const {o,fl}=now(t),Q=o.filter(q=>q.w>.02),P=a.k(0),M=a.k(1),Z=a.k(2),n=Q.length,W=a.w*1.25,H=a.h*1.25;g.globalCompositeOperation='lighter';
   const total=a.small?Math.min(a.e.lines,170):a.e.lines,per=n?clamp(Math.round(total/n),0,26):0,ds=.034;let id=0;
   for(const q of Q)for(let l=0;l<per;l++){id++;let x=q.x,y=q.y;const f=(l+.5)/per*TAU+q.i*1.3+t*.05;x+=Math.cos(f)*.03;y+=Math.sin(f)*.03;const pts=[[x,y,q.s]];let end=false;
    for(let s=0;s<56&&!end;s++){let ex=0,ey=0,pot=0;for(const c of Q){const dx=x-c.x,dy=y-c.y,d=dx*dx+dy*dy+1e-4,k=c.s*c.w/d;ex+=dx*k;ey+=dy*k;pot+=c.s*c.w/(d+.02);if(d<.0007&&c.s!==q.s)end=true}const m=Math.hypot(ex,ey)||1;x+=ex/m*ds*q.s;y+=ey/m*ds*q.s;pts.push([x,y,Math.tanh(pot*.09)]);if(Math.abs(x)>W||Math.abs(y)>H)end=true}
    const N=pts.length,al=(n>30?.34:.48)*q.w*(.6+.4*Math.sin(id*1.7+t));for(let s=0;s<N-1;s+=7){const e=Math.min(N-1,s+7),c=blend(M,P,.5+.5*pts[s][2]),fade=1-s/62;g.strokeStyle=css(c,al*fade*1.35);g.lineWidth=a.l;g.beginPath();g.moveTo(pts[s][0],pts[s][1]);for(let i=s+1;i<=e;i++)g.lineTo(pts[i][0],pts[i][1]);g.stroke()}
    const f1=mod((q.s>0?1:-1)*t*.16+id*.618,1),pt=pts[Math.floor(f1*(N-1))];glow(blend(M,P,.5+.5*pt[2]))(g,pt[0],pt[1],.022,.75*q.w*(1-f1*.6))}
   for(const [x,y,f] of fl){const k=1-f;for(let i=0;i<4;i++){g.strokeStyle=css(blend(Z,i%2?P:M,.35),k*k*.55);g.lineWidth=a.l*(1+3*k);ring(g,x,y,(.03+.42*Math.pow(f,.6))*(1-i*.17))}glow(Z)(g,x,y,.26*k*k+.02,k*k*.75)}
   for(const q of Q){const c=q.s>0?P:M,z=a.e.size*(o.length>40?.036:o.length>18?.046:.056),b=1+.08*Math.sin(t*2+q.i);glow(c)(g,q.x,q.y,z*3.6*b,q.w);glow(c)(g,q.x,q.y,z*1.5*b,q.w)}
   g.globalCompositeOperation='source-over';for(const q of Q){const z=a.e.size*(o.length>40?.036:o.length>18?.046:.056)*.42;g.strokeStyle=`rgba(20,8,20,${.8*q.w})`;g.lineWidth=z*.42;line(g,q.x-z,q.y,q.x+z,q.y);if(q.s>0)line(g,q.x,q.y-z,q.x,q.y+z)}},
  guide(g,label){const p=a.p,r=calc(p),two=p.op==='add'||p.op==='sub',b2=p.op==='sub'?-p.b:p.b,big=Math.max(5,Math.abs(p.a),Math.abs(p.b),Math.abs(r)),u=a.w*.88/big,y=a.h*.72,tick=big>40?10:big>18?5:1;
   g.fillStyle='rgba(0,0,0,.55)';g.fillRect(-a.w,y-.24,2*a.w,.4);g.strokeStyle='#fff';g.lineWidth=1.5*a.g;line(g,-a.w*.94,y,a.w*.94,y);for(let i=-Math.floor(big);i<=big;i++)if(i%tick===0)line(g,i*u,y-(i?.015:.035),i*u,y+(i?.015:.035));label('0',0,y+.08,'0');
   const arrow=(x1,x2,yy,c)=>{if(x1===x2)return;const s=Math.sign(x2-x1),h=Math.min(.035,Math.abs(x2-x1)*u*.5);g.strokeStyle=css(c);g.lineWidth=4*a.g;line(g,x1*u,yy,x2*u,yy);line(g,x2*u,yy,x2*u-s*h,yy-h*.8);line(g,x2*u,yy,x2*u-s*h,yy+h*.8)};
   arrow(0,p.a,y-.06,p.a>0?a.k(0):a.k(1));if(two)arrow(p.a,r,y-.13,b2>0?a.k(0):a.k(1));else arrow(0,r,y-.13,r>0?a.k(0):a.k(1));
   g.fillStyle='#fff';g.beginPath();g.arc(r*u,y,6*a.g,0,7);g.fill();if(r)label('r',r*u,y+.09,Number.isInteger(r)?String(r):frac(p.a,p.b),{color:'#ffd27a',size:1.1})}
 }},
 learn:{
  about:'赤い粒は $+1$、青い粒は $-1$ です。1つずつ重なると $(+1)+(-1)=0$ なので消えます。何もない所から1組が生まれる時も $0$ のままなので、全体の値は変わりません。',
  tex(p){const {a,b}=p,r=calc(p),s=n=>n>0?`(+${n})`:n<0?`(${n})`:'0',same=a*b>0;
   if(p.op==='add')return[{note:'たし算',tex:`${s(a)}+${s(b)}=${num(r)}`},{note:!a||!b?'0をたしても、値は変わりません':same?'符号が同じなので、絶対値の和に共通の符号をつけます':'符号がちがうので、絶対値の差に、絶対値の大きい方の符号をつけます',tex:same?`${a<0?'-':'+'}(${Math.abs(a)}+${Math.abs(b)})=${num(r)}`:`|${a}|=${Math.abs(a)},\\quad |${b}|=${Math.abs(b)}`}];
   if(p.op==='sub')return[{note:'ひき算は、符号を変えてたすことと同じです',tex:`${s(a)}-${s(b)}=${s(a)}+${s(-b||0)}=${num(r)}`}];
   if(p.op==='mul')return[{note:'かけ算',tex:`${s(a)}\\times${s(b)}=${num(r||0)}`},{note:!r?'0をかけると、答えは0です':same?'符号が同じ2つの数の積は正です':'符号がちがう2つの数の積は負です',tex:`|${a}|\\times|${b}|=${Math.abs(r)}`}];
   return[{note:'わり算',tex:`${s(a)}\\div${s(b)}=${frac(a,b)||0}`},{note:'わる数の逆数をかけることと同じです。$0$ でわることはできません',tex:`${s(a)}\\times\\left(${frac(1,b).replace(/^-?/,m=>m||'+')}\\right)=${frac(a,b)}`}]},
  table:p=>({head:['$b$','$a+b$','$a-b$','$a\\times b$','$a\\div b$'],rows:[-3,-2,-1,0,1,2,3].map(b=>[b,p.a+b,p.a-b,(p.a*b)||0,b?`$${p.a?frac(p.a,b):0}$`:'なし'])}),
  ask:['「ひく」にして次の数を負にすると、粒の数は増えますか、減りますか。','「かける」で、次の数の符号を反対にすると何が変わりますか。変わらないものは何ですか。','「ちょうど0になる」組を、ほかにも見つけましょう。']
 },
 check(){let ok=true,di=true;for(let a=-9;a<=9;a++)for(let b=-9;b<=9;b++){for(const op of['add','sub','mul'])ok&&=units({a,b,op}).reduce((s,u)=>s+u.s,0)===calc({a,b,op});if(b)di&&=units({a,b,op:'div'}).reduce((s,u)=>s+u.s,0)===(a*b?Math.abs(a)*Math.sign(a*b):0)}return[['粒の合計が計算の答えと等しい',ok],['わり算の粒の数はわられる数の絶対値',di]]}
}};
