// 分数レンズ：たてに分けた色ガラスと、横に分けた色ガラスを重ねる。2まいが重なった所（＝積の面積）にだけ、絵柄がうかび上がる
export default ({TAU,PI,clamp,mix,css,blend,glow,gcd,frac,smooth,num,fract})=>{
 const F=(a,b)=>`\\dfrac{${a}}{${b}}`;
 // op=mul：横 a/b、たて c/d の長方形。op=div：面積が a/b、たてが c/d になる横の長さ
 const size=p=>{const y=p.c/p.d;return p.op==='mul'?[p.a/p.b,y]:[p.a*p.d/(p.b*p.c),y]};
 const answer=p=>p.op==='mul'?[p.a*p.c,p.b*p.d]:[p.a*p.d,p.b*p.c];
 const splits=p=>p.op==='mul'?[p.b,p.d]:[p.b*p.c/gcd(p.b*p.c,p.d*p.a||1),p.d];
 return {
 hint:'丸をひっぱると、重なりの大きさが変わります',colors:['#ff4f8b','#33b8ff','#ffd166','#8a6bff','#3fe0b0'],glow:.6,still:5,
 params:[
  {k:'op',ja:'計算',type:'pick',opts:[['mul','かける'],['div','わる']],v:'mul',main:true},
  {k:'a',ja:'1つめの分子',min:1,max:15,v:4,main:true,nice:[1,8]},
  {k:'b',ja:'1つめの分母',min:1,max:10,v:5,main:true,nice:[2,8]},
  {k:'c',ja:'2つめの分子',min:1,max:15,v:3,main:true,nice:[1,8]},
  {k:'d',ja:'2つめの分母',min:1,max:10,v:4,main:true,nice:[2,8]},
  {k:'mirror',ja:'まわりにうつす',type:'toggle',v:true,main:true},
  {k:'art',ja:'絵柄',type:'pick',opts:[['flower','花'],['ray','光のすじ'],['scale','うろこ']],v:'flower',main:true},
  {k:'fine',ja:'絵柄の細かさ',min:4,max:24,v:12,nice:[8,20]},
  {k:'tint',ja:'ガラスの色',min:.1,max:1,step:.05,v:.5},
 ],
 fix(p){p.a=Math.min(p.a,p.b*3);p.c=Math.min(p.c,p.d*2);if(p.op==='div'){while(p.a*p.d>4*p.b*p.c&&p.c<p.d*2)p.c++;while(p.a*p.d>4*p.b*p.c&&p.a>1)p.a--}},
 presets:[
  {ja:'1をこえるガラス',p:{a:7,b:4,c:5,d:4,art:'ray',fine:18},colors:['#ff8a3c','#ff3d6e','#ffe08a','#7a5cff','#ff5fa2']},
  {ja:'小さなひとかけら',p:{a:1,b:2,c:2,d:3,art:'scale',fine:12},colors:['#2be0a8','#2b7bff','#b6f5ff','#0fd4ff','#5b5bff']},
  {ja:'わり算のまど',p:{op:'div',a:3,b:4,c:2,d:5,art:'flower',fine:16},colors:['#b48cff','#66e0ff','#ffffff','#ff8fd8','#7f8cff']},
  {ja:'一まいのガラス',p:{mirror:false,a:5,b:6,c:3,d:5,fine:20},colors:['#ffd773','#e08b3a','#fff1c9','#ff7a5c','#8fb7c9']},
  {ja:'細かい格子',p:{a:9,b:10,c:7,d:8,art:'ray',fine:10},colors:['#4be38a','#5aa9ff','#f6e58d','#23c4a7','#b7f06a']}],
 create(a){let X=0,Y=0,U=0;const taps=[];
  const unit=()=>{const [x,y]=size(a.p),m=a.p.mirror?1:2,cx=Math.ceil(x-1e-9),cy=Math.ceil(y-1e-9);return Math.min(a.w*.96*m/Math.max(cx,1),a.h*.96*m/Math.max(cy,1))};
  const org=()=>{if(a.p.mirror)return[0,0];const [x,y]=size(a.p);return[-U*Math.ceil(x-1e-9)/2,U*Math.ceil(y-1e-9)/2]};
  // 1目もり分の絵柄（中心が単位の正方形のまん中）
  const motif=(g,t,k,al)=>{const n=a.small?Math.min(10,a.p.fine):a.p.fine,W=[255,255,255];if(a.p.art==='flower'){for(let l=0;l<3;l++){const r=[.5,.36,.2][l],c=a.k(k+l*2+2);g.beginPath();for(let i=0;i<n;i++){const q=i/n*TAU+t*.06*(l%2?-1:1);g.moveTo(Math.cos(q)*r+Math.cos(q)*r*.4,Math.sin(q)*r+Math.sin(q)*r*.4);g.ellipse(Math.cos(q)*r*.7,Math.sin(q)*r*.7,r*.7,r*.24,q,0,TAU)}g.strokeStyle=css(blend(c,W,.3),al);g.stroke()}}
    else if(a.p.art==='ray'){for(let l=0;l<2;l++){g.beginPath();for(let i=0;i<n*3;i++){const q=(i+l*.5)/n/3*TAU+t*.04*(l?-1:1),r0=.12+.1*(i%3);g.moveTo(Math.cos(q)*r0,Math.sin(q)*r0);g.lineTo(Math.cos(q+.5)*.72,Math.sin(q+.5)*.72*(1))}g.strokeStyle=css(blend(a.k(k+l*2+2),W,.25),al*.9);g.stroke()}g.beginPath();for(let i=1;i<6;i++){g.moveTo(i*.12,0);g.arc(0,0,i*.12,0,TAU)}g.strokeStyle=css(a.k(4),al*.7);g.stroke()}
    else{const m=Math.max(3,Math.round(n/2)),r=1/m;for(let l=0;l<2;l++){g.beginPath();for(let j=0;j<=m;j++)for(let i=0;i<=m;i++){if((i+j)%2!==l)continue;const x=(i+(j%2)*.5)/m-.5,y=j/m-.5;for(const z of[1,.66,.33]){g.moveTo(x+r*z*.62,y);g.arc(x,y,r*z*.62,0,TAU)}}g.strokeStyle=css(blend(a.k(k+l*2+2),W,.25),al*.8);g.stroke()}}};
  const first=()=>{if(!U){[X,Y]=size(a.p);U=unit()}};
  const quads=()=>a.p.mirror?[[1,-1],[-1,-1],[-1,1],[1,1]]:[[1,-1]];
  return {
  step(dt){const [x,y]=size(a.p),u=unit(),k=U?1-Math.exp(-(a.real||dt)*6):1;X+=(x-X)*k;Y+=(y-Y)*k;U+=(u-U)*k},
  down(x,y){taps.push([x,y,a.t]);if(taps.length>4)taps.shift()},
  handles(){first();const p=a.p,[ox,oy]=org(),f=X;return[{id:'x',x:ox+f*U,y:oy-Y*U/2,move:x=>{const v=(x-ox)/U;a.set('a',clamp(Math.round(p.op==='mul'?v*p.b:v*Y*p.b),1,15))}},{id:'y',x:ox+f*U/2,y:oy-Y*U,move:(x,y)=>a.set('c',clamp(Math.round((oy-y)/U*p.d),1,15))}]},
  draw(g,t){first();const p=a.p,[ox,oy]=org(),W=[255,255,255],A=a.k(0),B=a.k(1),z=a.e.tint,[sx,sy]=splits(p);while(taps.length&&t-taps[0][2]>5)taps.shift();g.globalCompositeOperation='lighter';const cx=Math.ceil(Math.max(X,.001)-1e-3),cy=Math.ceil(Math.max(Y,.001)-1e-3),fx=p.mirror?Math.ceil(a.w/U):cx,fy=p.mirror?Math.ceil(a.h/U):cy;
   quads().forEach(([qx,qy],q)=>{g.save();g.translate(ox,oy);g.scale(qx*U,qy*U);g.lineWidth=a.l/U;
    // 絵柄はガラス全体に、うっすら下書きされている
    const all=al=>{for(let j=0;j<fy;j++)for(let i=0;i<fx;i++){if((i-.3)*U>a.w-ox*0+Math.abs(ox)||(j-.3)*U>a.h+Math.abs(oy))continue;g.save();g.translate(i+.5,j+.5);motif(g,t*(qx*qy),i+j,al);g.restore()}};
    if(!a.small||q===0||p.mirror)all(.07);
    // 色ガラス：たて分けは左右、横分けは上下に続く
    const end=[p.mirror?a.w/U:cx,p.mirror?a.h/U:cy],GA=g.createLinearGradient(0,0,0,end[1]);GA.addColorStop(0,css(A,.32*z));GA.addColorStop(clamp(Y/end[1]),css(A,.3*z));GA.addColorStop(1,css(A,.06*z));g.fillStyle=GA;g.fillRect(0,0,X,end[1]);
    const GB=g.createLinearGradient(0,0,end[0],0);GB.addColorStop(0,css(B,.32*z));GB.addColorStop(clamp(X/end[0]),css(B,.3*z));GB.addColorStop(1,css(B,.06*z));g.fillStyle=GB;g.fillRect(0,0,end[0],Y);
    // 分け目
    const nx=Math.round(X*sx),ny=Math.round(Y*sy);g.lineCap='butt';if(sx*U>.0&&nx<200){g.beginPath();for(let i=0;i<=nx;i++){g.moveTo(Math.min(i/sx,X),0);g.lineTo(Math.min(i/sx,X),end[1])}g.strokeStyle=css(blend(A,W,.3),.5*Math.min(1,20/Math.max(nx,1)));g.stroke()}
    g.beginPath();for(let j=0;j<=ny;j++){g.moveTo(0,Math.min(j/sy,Y));g.lineTo(end[0],Math.min(j/sy,Y))}g.strokeStyle=css(blend(B,W,.3),.5);g.stroke();
    // 重なり：ここだけ絵柄が光る
    g.save();g.beginPath();g.rect(0,0,X,Y);g.clip();for(let j=0;j<Math.round(Y*sy);j++)for(let i=0;i<Math.min(nx,60);i++){const b=.5+.5*Math.sin((i/sx+j/sy)*2.6-t*.9);g.fillStyle=css(a.k(2+(i+j)%3),.03+.12*b);g.fillRect(i/sx,j/sy,1/sx,1/sy)}all(.62);g.lineWidth=2.5*a.l/U;g.globalAlpha=.5;all(.22);g.globalAlpha=1;for(const [x,y,T] of taps){const v=(t-T)*.7/U,u=[(x-ox)/U*qx,(y-oy)/U*qy];g.beginPath();g.arc(...u,v,0,TAU);g.strokeStyle=css(W,.8*Math.exp(-(t-T)*.8));g.lineWidth=.03/U;g.stroke()}g.restore();
    g.lineCap='round';g.strokeStyle=css(W,.9);g.lineWidth=a.l*1.6/U;g.strokeRect(0,0,X,Y);g.restore()});
   if(p.mirror)glow(W)(g,0,0,.1,.7)},
  guide(g,label){const p=a.p,[ox,oy]=org(),cx=Math.max(1,Math.ceil(X-1e-3)),cy=Math.max(1,Math.ceil(Y-1e-3));g.fillStyle='rgba(0,0,0,.68)';g.beginPath();g.rect(-a.w,-a.h,2*a.w,2*a.h);g.rect(ox,oy-cy*U,cx*U,cy*U);g.fill('evenodd');g.strokeStyle='#fff';g.lineWidth=2*a.g;for(let i=0;i<cx;i++)for(let j=0;j<cy;j++)g.strokeRect(ox+i*U,oy-(j+1)*U,U,U);label('o',ox,oy+.06,'0',{size:.8});label('u',ox+U,oy+.06,'1',{size:.8});label('v',ox-.05,oy-U+.02,'1',{size:.8});
   label('x',ox+X*U/2,oy-Y*U-.0+(oy-Y*U<-a.h+.16?.17:-.16),p.op==='mul'?F(p.a,p.b):'\\text{横の長さ ?}',{size:1,color:'#ffd6e4'});label('y',ox+X*U+(ox+X*U>a.w-.15?-.13:.13),oy-Y*U/2,F(p.c,p.d),{size:1,color:'#cfeeff'});if(p.op==='div')label('s',ox+X*U/2,oy-Y*U/2,`\\text{面積 }${F(p.a,p.b)}`,{size:1})}
 }},
 learn:{
  about:'白いわくの正方形が「1」です。ガラスが2まい重なった所の{面積|めんせき}が、かけ算の{答|こた}えです。',
  tex(p){const [n,m]=answer(p);if(p.op==='mul')return[{note:`1を ${p.b}×${p.d}=${p.b*p.d}こに分けたうちの、${p.a}×${p.c}=${n}こ分`,tex:`${F(p.a,p.b)}\\times ${F(p.c,p.d)}=${F(`${p.a}\\times ${p.c}`,`${p.b}\\times ${p.d}`)}=${gcd(n,m)>1?F(n,m)+'=':''}${frac(n,m)}`},{note:p.c<p.d?'1より小さい分数をかけると、{積|せき}はもとの数より小さくなります':p.c>p.d?'1より大きい分数をかけると、{積|せき}はもとの数より大きくなります':'1をかけても、大きさは同じです'}];
   return[{note:`{面積|めんせき}が $${F(p.a,p.b)}$、たてが $${F(p.c,p.d)}$ の長方形の、横の長さ`,tex:`${F(p.a,p.b)}\\div ${F(p.c,p.d)}=${F(p.a,p.b)}\\times ${F(p.d,p.c)}=${gcd(n,m)>1?F(n,m)+'=':''}${frac(n,m)}`},{note:'わる数の{逆数|ぎゃくすう}',tex:`${F(p.c,p.d)}\\times ${F(p.d,p.c)}=1`},{note:'たしかめ',tex:`${frac(n,m)}\\times ${F(p.c,p.d)}=${frac(p.a,p.b)}`}]},
  table(p){const l=[1,2,3,4].map(k=>[k,2]);return{head:[p.op==='mul'?'かける数':'わる数',...l.map(([x,y])=>`$${frac(x,y)}$`)],rows:[['{答|こた}え',...l.map(([x,y])=>`$${p.op==='mul'?frac(p.a*x,p.b*y):frac(p.a*y,p.b*x)}$`)]]}},
  ask:['かける{順番|じゅんばん}を入れかえると、重なりの{面積|めんせき}は{変|か}わりますか。','{積|せき}がちょうど1になる2つの分数を見つけましょう。','1より小さい分数でわると、{答|こた}えがもとの数より大きくなるのはなぜですか。']
 },
 check(){let ok=true;for(let a=1;a<9;a++)for(let b=1;b<9;b++)for(let c=1;c<9;c++)for(let d=1;d<9;d++)for(const op of['mul','div']){const p={a,b,c,d,op},[x,y]=size(p),[n,m]=answer(p),area=op==='mul'?n/m:a/b;ok&&=Math.abs(x*y-area)<1e-9&&(op==='mul'||Math.abs(x-n/m)<1e-9);const s=splits(p)[0];ok&&=Math.abs(x*s-Math.round(x*s))<1e-6}return[['重なりの面積と答え',ok]]}
}};
