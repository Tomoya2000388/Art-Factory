// 対数レンズ：1 から a^D まで、けた違いにはなれた星を見る。ふつうの目もりでは中心につぶれ、対数の目もりでは全部が見える
export default ({TAU,PI,GOLD,clamp,mix,ease,mod,num,css,blend,glow,smooth})=>{
 const lg=(b,x)=>Math.log(x)/Math.log(b);
 // 距離 r（1〜b^D）を画面の 0〜1 へ。k=0 でふつうの目もり、k=1 で対数の目もり
 const lin=(r,b,D)=>r/b**D,lgs=(r,b,D)=>lg(b,r)/D,big=x=>x>=1e6?`${num(x/10**Math.floor(Math.log10(x)),1)==='1'?'':num(x/10**Math.floor(Math.log10(x)),1)+'\\times '}10^{${Math.floor(Math.log10(x))}}`:num(x,2);
 return {
 hint:'横になぞると、ふつうの目もりと対数の目もりが入れかわります',colors:['#ffd28a','#ff6fb5','#8a6bff','#3aa0ff','#2de2c5'],glow:.6,still:6,
 params:[
  {k:'mix',ja:'ふつう ↔ 対数',min:0,max:1,step:.01,v:1,main:true,nice:[.6,1]},
  {k:'lens',ja:'指の所だけ対数にする',type:'toggle',v:false,main:true},
  {k:'b',ja:'対数の底',tex:'a',min:2,max:10,step:1,v:10,main:true},
  {k:'D',ja:'範囲（1 から a の何乗まで）',min:1,max:12,v:6,main:true,nice:[3,10]},
  {k:'n',ja:'星の数',min:100,max:1400,step:20,v:760,main:true,nice:[400,1200]},
  {k:'arm',ja:'腕の数',min:1,max:12,v:5,main:true,nice:[2,8]},
  {k:'twist',ja:'腕の巻き方',min:-3,max:3,step:.05,v:1.1,main:true,nice:[-2,2]},
  {k:'dim',ja:'明るさも対数で見る',type:'toggle',v:true},
  {k:'ring',ja:'目もりの輪',min:0,max:1,step:.05,v:.5},
  {k:'M',ja:'数 M',tex:'M',min:1,max:1000,v:20,learn:true},{k:'N',ja:'数 N',tex:'N',min:1,max:1000,v:50,learn:true},
 ],
 presets:[
  {ja:'つぶれた宇宙',p:{mix:0,D:3,b:3,n:1000}},
  {ja:'のぞき窓',p:{mix:.0,lens:true,D:4,b:4,n:1200,arm:7},colors:['#0fd4ff','#2b7bff','#5b5bff','#2be0a8','#b6f5ff']},
  {ja:'十二けたの花',p:{D:12,b:10,arm:12,twist:.5,n:1400},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'二の階段',p:{b:2,D:8,arm:3,twist:-2.2,n:900},colors:['#ffffff','#cfe4f2','#7cc8ff','#8a6bff','#ff8fd8']}],
 create(a){let S=null,from=null,L=[.45,-.1],run=0;const R=()=>Math.min(a.w,a.h)*.95+Math.max(0,Math.max(a.w,a.h)-1)*.18;
  const stars=()=>{if(!S){const r=a.random('sky');S=Array.from({length:1400},(_,i)=>({u:r(),j:r.normal()*.13,z:r(),m:r()}))}return S};
  // u＝対数の位置（0〜1）。実際の距離は b^(uD)
  const scr=(u,k,b,D)=>mix(Math.pow(b,(u-1)*D),u,k);
  return {
  resize(){},step(dt){run+=dt;stars();if(a.p.lens&&!from){L=[Math.cos(run*.33)*a.w*.32,Math.sin(run*.41)*a.h*.32]}},
  down(x,y,id){from??={id,x,m:a.p.mix};if(a.p.lens)L=[x,y]},move(x,y,id){if(from?.id!==id)return;if(a.p.lens)L=[x,y];else a.set('mix',clamp(from.m+Math.abs(x-from.x)*(from.m>.5?-1:1)*.9))},up(){from=null},
  draw(g,t){const p=a.p,e=a.e,W=[255,255,255],T=R(),b=e.b,D=e.D,k=e.mix,spin=t*.025,lensR=Math.min(a.w,a.h)*.42;g.globalCompositeOperation='lighter';
   const at=(u,q,kk)=>{const r=scr(u,kk,b,D)*T;return[Math.cos(q)*r,Math.sin(q)*r]};
   const sky=(kk,al,cx=0,cy=0,sc=1)=>{const dec=Math.floor(D);
    // 目もりの輪：1, a, a², …
    if(p.ring>0)for(let i=0;i<=D;i++){const r=scr(i/D,kk,b,D)*T;g.strokeStyle=css(a.line(i/D),p.ring*.75*al);g.lineWidth=a.l*1.1;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();if(i<D)for(let m=2;m<b;m++){const rr=scr((i+lg(b,m))/D,kk,b,D)*T;if(rr>.006){g.strokeStyle=css(a.line(i/D),p.ring*.22*al);g.lineWidth=a.l*.7;g.beginPath();g.arc(0,0,rr,0,TAU);g.stroke()}}}
    // 腕を結ぶ線
    for(let j=0;j<p.arm;j++){g.strokeStyle=css(a.line(j/Math.max(1,p.arm-1)),.28*al);g.lineWidth=a.l;g.beginPath();for(let i=0;i<=120;i++){const u=i/120,q=j/p.arm*TAU+u*p.twist*TAU+spin,[x,y]=at(u,q,kk);i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
    const n=a.small?Math.round(p.n*.6):p.n;for(let i=0;i<n;i++){const s=S[i],u=s.u,q=(i%p.arm)/p.arm*TAU+u*e.twist*TAU+s.j*(.5+1.6*(1-u))+spin,[x,y]=at(u,q,kk);if(Math.abs(x)>a.w*1.1||Math.abs(y)>a.h*1.1)continue;
     // 実際の明るさも、けた違い：b^(mD)。ふつうの目もりでは、いちばん明るい星しか見えない
     const w=p.dim?.25+.75*s.m:Math.max(.02,Math.pow(b,(s.m-1)*D)),wave=.55+.45*Math.sin(u*D*TAU*.5-t*1.3+s.z*2),c=blend(a.line(u),W,.1+.35*s.m*s.z);glow(c)(g,x,y,(.014+.036*w*(.4+.6*s.z))*(kk<.5?.8+.2*sc:1),al*(p.dim?.35+.6*wave:.1+.9*w))}
    // 外へ走る光の輪（対数の目もりでは、同じ速さに見える）
    for(let i=0;i<3;i++){const u=mod(t*.07+i/3,1),r=scr(u,kk,b,D)*T;g.strokeStyle=css(blend(a.line(u),W,.4),al*.6*Math.sin(u*PI));g.lineWidth=a.l*2;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()}
    glow(a.k(0))(g,0,0,.14,al)};
   if(!stars())return;if(!p.lens)sky(k,1);
   else{g.save();g.beginPath();g.rect(-a.w,-a.h,2*a.w,2*a.h);g.arc(L[0],L[1],lensR,0,TAU,true);g.clip('evenodd');sky(k,.75);g.restore();g.save();g.beginPath();g.arc(L[0],L[1],lensR,0,TAU);g.clip();sky(1,1);g.restore();g.strokeStyle=css(W,.9);g.lineWidth=a.l*2.4;g.beginPath();g.arc(L[0],L[1],lensR,0,TAU);g.stroke();g.strokeStyle=css(a.k(3),.5);g.lineWidth=a.l*7;g.beginPath();g.arc(L[0],L[1],lensR*1.02,0,TAU);g.stroke()}},
  guide(g,label){const p=a.p,T=R(),{b,D}=p,X=i=>scr(i/D,p.lens?0:p.mix,b,D)*T;if(p.lens)return;g.fillStyle='rgba(0,0,0,.7)';g.fillRect(0,-.075,a.w,.15);g.strokeStyle='#fff';g.beginPath();g.moveTo(0,0);g.lineTo(a.w,0);g.stroke();let last=-1;for(let i=0;i<=D;i++){const x=X(i);if(x>a.w*.97||x-last<.1)continue;last=x;g.beginPath();g.moveTo(x,-.03);g.lineTo(x,.03);g.stroke();label('t'+i,x,-.12,i===0?'1':i===1?`${b}`:`${b}^{${i}}`)}
   const seg=(y,u0,u1,col,k,s)=>{const x0=scr(u0,1,b,D)*T,x1=Math.min(a.w,scr(u1,1,b,D)*T);g.strokeStyle=col;g.lineWidth=5*a.g;g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();if(x1-x0>.07)label(k,Math.min((x0+x1)/2,a.w*.9),y+.085,s,{color:col,size:.9})};if(p.mix>.98){const m=lg(b,p.M)/D,n=lg(b,p.N)/D;seg(.16,0,m,'#ffd27a','M','\\log M');seg(.16,m,m+n,'#8fe8ff','N','\\log N');seg(.36,0,m+n,'#fff','MN','\\log MN')}}
 }},
 learn:{
  about:'中心から輪までの長さが目もりです。対数の目もりでは、「$a$ 倍」がいつも同じ長さになります。0 や負の数の対数は考えないので、目もりは 1 から始めています。',
  tex(p){const {b,M,N}=p,l=x=>lg(b,x),v=x=>{const y=l(x);return`${Math.abs(y-Math.round(y))<1e-9?'=':'\\fallingdotseq '}${num(y,3)}`};return[{note:'対数の意味（指数の逆）',tex:`y=\\log_{${b}}x\\iff x=${b}^{\\,y}\\quad(x>0)`},{note:'いま見ている範囲',tex:`1\\leqq x\\leqq ${b}^{${p.D}}=${big(b**p.D)}\\ \\longrightarrow\\ 0\\leqq y\\leqq ${p.D}`},{note:'M と N の対数',tex:`\\log_{${b}}${M}${v(M)},\\quad \\log_{${b}}${N}${v(N)}`},{note:'かけ算が、たし算になる',tex:`\\begin{aligned}\\log_{${b}}(${M}\\times ${N})&=\\log_{${b}}${M}+\\log_{${b}}${N}\\\\&${v(M*N)}\\end{aligned}`}]},
  ask:['ふつうの目もりにすると、内側の星はどこへ行きますか。','$M$ を10倍すると、対数の目もりでは長さがどれだけのびますか。底を10にして確かめましょう。','地震の大きさや音の大きさに、対数の目もりが使われるのはなぜでしょう。'],
  more:p=>[{note:'底の変換公式',tex:`\\log_{${p.b}}x=\\dfrac{\\log_{10}x}{\\log_{10}${p.b}}`}]
 },
 check(){let ok=true;for(const [m,n] of[[20,50],[3,7],[1,999]])for(const b of[2,3,10])ok&&=Math.abs(lg(b,m*n)-lg(b,m)-lg(b,n))<1e-9;return[['積の対数は和',ok],['指数と逆の関係',Math.abs(7**lg(7,123)-123)<1e-9],['a倍は同じ長さ',Math.abs((lgs(300,10,4)-lgs(30,10,4))-(lgs(50,10,4)-lgs(5,10,4)))<1e-12],['ふつうの目もり',lin(10,10,2)===.1]]}
}};
