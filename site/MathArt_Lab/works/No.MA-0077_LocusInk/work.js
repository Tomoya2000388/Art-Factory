// 軌跡のインク：2点 A・B からの距離の条件を満たす所へ、インクの粒が集まる。＝なら線（軌跡）、不等号なら面（領域）になる
export default ({TAU,PI,clamp,num,signed,frac,css,blend,glow,noise,mod})=>{
 const pt=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)?v.map(x=>+clamp(x,-6,6).toFixed(1)):undefined;
 // F(P)=0 が境界。ratio：n・PA − m・PB、sum：PA²+PB²−K、diff：PA²−PB²−K
 const F=(p,x,y)=>{const a=(x-p.A[0])**2+(y-p.A[1])**2,b=(x-p.B[0])**2+(y-p.B[1])**2;return p.form==='ratio'?p.n*p.n*a-p.m*p.m*b:p.form==='sum'?a+b-p.K:a-b-p.K};
 // 境界の図形：円 {c,r} または 直線 {n:[a,b],c}（ax+by=c）
 const shape=p=>{const [a,b]=p.A,[c,d]=p.B;let k,X,Y,C;if(p.form==='ratio'){const M=p.m**2,N=p.n**2;k=N-M;X=N*a-M*c;Y=N*b-M*d;C=N*(a*a+b*b)-M*(c*c+d*d)}else if(p.form==='sum'){k=2;X=a+c;Y=b+d;C=a*a+b*b+c*c+d*d-p.K}else{k=0;X=a-c;Y=b-d;C=a*a+b*b-c*c-d*d-p.K}
  if(!k)return X||Y?{line:[2*X,2*Y,C]}:{none:true};const x=X/k,y=Y/k,r2=x*x+y*y-C/k;return r2<-1e-9?{none:true}:{c:[x,y],r:Math.sqrt(Math.max(0,r2)),r2:Math.max(0,r2)}};
 const OK={eq:f=>Math.abs(f)<1e-6,lt:f=>f<0,le:f=>f<=0,gt:f=>f>0,ge:f=>f>=0},SG={eq:'=',lt:'<',le:'\\leqq ',gt:'>',ge:'\\geqq '};
 return {
 hint:'点 A と B をひっぱると、インクが集まり直します',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.5,still:7,
 params:[
  {k:'form',ja:'条件',type:'pick',opts:[['ratio','距離の比'],['sum','2乗の和'],['diff','2乗の差']],v:'ratio',main:true},
  {k:'m',ja:'比 PA : PB の PA',tex:'m',min:1,max:5,v:2,main:true,if:p=>p.form==='ratio'},
  {k:'n',ja:'比 PA : PB の PB',tex:'n',min:1,max:5,v:1,main:true,if:p=>p.form==='ratio'},
  {k:'K',ja:'2乗の和・差の値',tex:'k',min:-30,max:80,v:40,main:true,if:p=>p.form!=='ratio',nice:[10,60]},
  {k:'op',ja:'等号・不等号',type:'pick',opts:[['eq','＝'],['lt','＜'],['le','≦'],['gt','＞'],['ge','≧']],v:'eq',main:true},
  {k:'num',ja:'インクの粒の数',min:200,max:2600,step:100,v:1500,main:true,nice:[900,2400]},
  {k:'swirl',ja:'うずの強さ',min:0,max:2,step:.05,v:.8,nice:[.4,1.5]},
  {k:'stay',ja:'インクの残り方',min:0,max:1,step:.05,v:.6},
  {k:'edge',ja:'境界線の明るさ',min:0,max:1,step:.05,v:.6},
  {k:'A',ja:'点 A',type:'data',v:[-2,0],clean:pt},{k:'B',ja:'点 B',type:'data',v:[1,0],clean:pt},
 ],
 presets:[
  {ja:'満ちる円',p:{op:'ge',m:2,n:1,num:2600,A:[-1.6,.6],B:[.9,-.4]},colors:['#0fd4ff','#2b7bff','#5b5bff','#2be0a8','#b6f5ff']},
  {ja:'まっすぐな川',p:{m:1,n:1,A:[-2,1],B:[2,-1],num:2000},colors:['#ffd773','#ffb347','#ff9a76','#fff1c9','#ff5d8f']},
  {ja:'外の海',p:{form:'sum',K:26,op:'gt',num:2600,A:[-1.5,0],B:[1.5,0]},colors:['#ff5d8f','#c79bff','#7cc8ff','#ff9a76','#ffd98a']},
  {ja:'にじむ輪',p:{form:'sum',K:44,op:'eq',num:2200,swirl:1.6,stay:.8,A:[-2,.5],B:[2,-.5]},colors:['#ffffff','#cfe4f2','#8fb7ff','#b48cff','#ff8fd8']}],
 create(a){let P=[],cv=null,c=null,T=0;const U=()=>Math.min(a.w/5,a.h/4.2);
  const spawn=(q,R)=>{q.x=R.range(-1,1)*a.w*1.1/U();q.y=R.range(-1,1)*a.h*1.1/U();q.px=q.x;q.py=q.y;q.age=0;q.life=5+R()*9};let R=null;
  const grad=(p,x,y)=>{const e=.01;return[(F(p,x+e,y)-F(p,x-e,y))/2/e,(F(p,x,y+e)-F(p,x,y-e))/2/e]};
  return {
  resize(){cv=null},
  step(dt){const p=a.p,u=U(),r=dt*1;T+=dt;R||=a.random('ink');while(P.length<p.num){const q={z:R(),x:0};spawn(q,R);q.age=R()*q.life*.5;P.push(q)}P.length=p.num;
   const res=a.small?230:430,w=Math.round(a.w*res),h=Math.round(a.h*res);if(!cv){cv=document.createElement('canvas');cv.width=w;cv.height=h;c=cv.getContext('2d')}
   c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-out';c.fillStyle=`rgba(0,0,0,${(.05+.16*(1-p.stay)).toFixed(3)})`;c.fillRect(0,0,cv.width,cv.height);c.setTransform(res*u/2,0,0,-res*u/2,cv.width/2,cv.height/2);c.globalCompositeOperation='lighter';c.lineCap='round';
   const line=p.op==='eq',sgn=p.op[0]==='g'?-1:1,B=[0,1,2,3,4].map(()=>[]);
   for(const q of P){q.age+=r;const f=F(p,q.x,q.y),g=grad(p,q.x,q.y),m=Math.hypot(...g)||1e-6,dist=f/m;let vx=0,vy=0;const X=q.x*.6,Y=q.y*.6,n0=noise(X,Y,T*.12),n1=(noise(X,Y+.1,T*.12)-n0)*6,n2=(n0-noise(X+.1,Y,T*.12))*6,want=line?dist:Math.max(0,dist*sgn+.05)*sgn,pull=clamp(Math.abs(want)*3,0,2.6)*Math.sign(want);
    vx=-g[0]/m*pull;vy=-g[1]/m*pull;const near=line?clamp(dist*dist*1.6+.015):clamp(-dist*sgn*1.6+.03),sw=p.swirl*(line?near:pull?.25:near);vx+=n1*sw*1.6;vy+=n2*sw*1.6;const run=(line?.55:.18)*p.swirl*(q.z>.5?1:-1)*(1-near*.5);vx+=-g[1]/m*run;vy+=g[0]/m*run;
    q.px=q.x;q.py=q.y;const st=Math.min(r,.05);q.x+=vx*st;q.y+=vy*st;if(q.age>q.life||Math.abs(q.x)*u>a.w*1.2||Math.abs(q.y)*u>a.h*1.2)spawn(q,R);else B[Math.floor(q.z*4.999)].push(q)}
   B.forEach((l,i)=>{c.strokeStyle=css(a.k(i),.42);c.lineWidth=.016+.014*(i%3);c.beginPath();for(const q of l){c.moveTo(q.px,q.py);c.lineTo(q.x+1e-3,q.y)}c.stroke()})},
  handles(){const u=U();return['A','B'].map(k=>({id:k,x:a.p[k][0]*u,y:-a.p[k][1]*u,move:(x,y)=>a.set(k,[clamp(x,-a.w*.95,a.w*.95)/u,clamp(-y,-a.h*.95,a.h*.95)/u])}))},
  down(x,y,id){const u=U();for(const q of P){const d=Math.hypot(q.x*u-x,q.y*u+y);if(d<.5){const k=(.5-d)*2.4/(d+.05);q.x+=(q.x*u-x)*k;q.y+=(q.y*u+y)*k}}},move(x,y,id){const u=U();for(const q of P){const d=Math.hypot(q.x*u-x,q.y*u+y);if(d<.2){q.x+=(q.x*u-x)*.8/u;q.y+=(q.y*u+y)*.8/u}}},
  draw(g,t){const p=a.p,u=U(),W=[255,255,255];g.globalCompositeOperation='lighter';if(cv){g.imageSmoothingQuality='high';g.drawImage(cv,-a.w,-a.h,2*a.w,2*a.h);g.globalAlpha=.3;g.drawImage(cv,-a.w,-a.h,2*a.w,2*a.h);g.globalAlpha=1}
   for(const q of P)if(q.z%.1<.018)glow(a.k(Math.floor(q.z*4.999)))(g,q.x*u,-q.y*u,.03,clamp(q.age)*.9);
   const s=shape(p);if(p.edge>0&&!s.none){g.strokeStyle=css(W,p.edge);g.lineWidth=a.l*1.7;if(p.op==='lt'||p.op==='gt')g.setLineDash([.03,.03]);g.beginPath();if(s.c)g.arc(s.c[0]*u,-s.c[1]*u,s.r*u,0,TAU);else{const [A,B,C]=s.line,m=A*A+B*B,x=A*C/m,y=B*C/m,L=30/Math.sqrt(m);g.moveTo((x-B*L)*u,-(y+A*L)*u);g.lineTo((x+B*L)*u,-(y-A*L)*u)}g.stroke();g.setLineDash([])}
   ['A','B'].forEach((k,i)=>{const [x,y]=p[k];glow(a.k(i?3:4))(g,x*u,-y*u,.15+.012*Math.sin(t*2+i),1);glow(W)(g,x*u,-y*u,.05,1)})},
  guide(g,label){const p=a.p,u=U(),s=shape(p);g.strokeStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(-a.w,0);g.lineTo(a.w,0);g.moveTo(0,-a.h);g.lineTo(0,a.h);g.stroke();let Q=null;if(s.c){const q=a.t*.25+.9;Q=[s.c[0]+Math.cos(q)*s.r,s.c[1]+Math.sin(q)*s.r];label('c',s.c[0]*u,-s.c[1]*u+.09,'C');g.fillStyle='#fff';g.beginPath();g.arc(s.c[0]*u,-s.c[1]*u,3*a.g,0,TAU);g.fill()}else if(s.line){const [A,B,C]=s.line,m=A*A+B*B,L=Math.sin(a.t*.4)*2/Math.sqrt(m);Q=[A*C/m+B*L,B*C/m-A*L]}
    if(Q){g.lineWidth=2.4*a.g;g.strokeStyle='#ffd27a';g.beginPath();g.moveTo(p.A[0]*u,-p.A[1]*u);g.lineTo(Q[0]*u,-Q[1]*u);g.stroke();g.strokeStyle='#ff9acb';g.beginPath();g.moveTo(p.B[0]*u,-p.B[1]*u);g.lineTo(Q[0]*u,-Q[1]*u);g.stroke();label('P',Q[0]*u+.06,-Q[1]*u-.07,'P',{size:1.2})}label('A',p.A[0]*u-.09,-p.A[1]*u-.08,'A',{size:1.2});label('B',p.B[0]*u+.09,-p.B[1]*u-.08,'B',{size:1.2})}
 }},
 learn:{
  about:'$P$ は条件にちょうど合う点です。粒は、条件に合う所をさがして流れていきます。境界の線が点線の時は、線の上の点をふくみません。',
  tex(p){const s=shape(p),S=SG[p.op],o=[{note:'2点',tex:`A(${num(p.A[0])},\\,${num(p.A[1])}),\\quad B(${num(p.B[0])},\\,${num(p.B[1])})`}],r=p.m===p.n;o.push({note:'P の条件',tex:p.form==='ratio'?(p.op==='eq'?`PA:PB=${p.m}:${p.n}\\iff ${p.n===1?'':p.n}PA=${p.m===1?'':p.m}PB`:`${p.n===1?'':p.n}PA${S}${p.m===1?'':p.m}PB`):`PA^2${p.form==='sum'?'+':'-'}PB^2${S}${p.K}`});
   if(s.none){o.push({note:'境界になる図形はありません。',tex:'\\text{条件の数や点の位置を変えてみましょう}'});return o}
   const flip=p.form==='ratio'&&p.n<p.m,T=flip?{eq:'=',lt:'>',le:'\\geqq ',gt:'<',ge:'\\leqq '}[p.op]:S,sq=(v,x)=>Math.abs(x)<5e-4?`${v}^2`:`(${v}${signed(-x,3)})^2`;if(s.c)o.push({note:`座標で表すと（${p.op==='eq'?'円':T[0]==='<'||T.startsWith('\\leq')?'円の内側':'円の外側'}）`,tex:`${sq('x',s.c[0])}+${sq('y',s.c[1])}${T}${num(s.r2,3)}`},{note:'中心と半径',tex:`C(${num(s.c[0],3)},\\,${num(s.c[1],3)}),\\quad r\\fallingdotseq ${num(s.r,3)}`});
   else{const [A,B,C]=s.line,x=A?`${num(A)==='1'?'':num(A)==='-1'?'-':num(A)}x`:'',y=B?`${B<0?'-':A?'+':''}${num(Math.abs(B))==='1'?'':num(Math.abs(B))}y`:'';const G=p.form==='diff'||p.form==='ratio'?{eq:'=',lt:'>',le:'\\geqq ',gt:'<',ge:'\\leqq '}[p.op]:S;o.push({note:p.op==='eq'?'座標で表すと（直線）':'座標で表すと（直線の片側）',tex:`${x}${y}${G}${num(C)}`});if(r&&p.form==='ratio')o.push({note:'比が 1:1 の時の軌跡は、線分 AB の垂直二等分線です。'})}return o},
  ask:['比を 1:1 に近づけると、円はどう変わりますか。ちょうど 1:1 では何になりますか。','「＝」と「≦」では、インクの集まり方がどう違いますか。軌跡と領域の違いを、自分の言葉で説明しましょう。','「＜」と「≦」の違いは、絵のどこに表れていますか。']
 },
 check(){const v=[];for(const p of[{form:'ratio',m:2,n:1,A:[-2,0],B:[1,0]},{form:'ratio',m:2,n:3,A:[-1,2],B:[1.5,-1]},{form:'sum',K:30,A:[-1,1],B:[2,0]}]){const s=shape(p);v.push([`境界の円の上で条件に合う ${p.form}${p.m||''}`,[0,1,2,3,4].every(q=>Math.abs(F(p,s.c[0]+Math.cos(q)*s.r,s.c[1]+Math.sin(q)*s.r))<1e-8)])}for(const p of[{form:'ratio',m:1,n:1,A:[-2,1],B:[2,-1]},{form:'diff',K:5,A:[0,1],B:[3,-1]}]){const [A,B,C]=shape(p).line,m=A*A+B*B;v.push([`境界の直線 ${p.form}`,[-1,0,2].every(k=>Math.abs(F(p,A*C/m-B*k,B*C/m+A*k))<1e-8)])}const q={form:'ratio',m:2,n:1,A:[-2,0],B:[1,0]},s=shape(q);v.push(['内側では PA > 2PB',F(q,...s.c)>0]);return v}
}};
