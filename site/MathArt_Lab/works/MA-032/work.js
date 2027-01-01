// 文字のアート工房：式の x に 1, 2, 3 … を入れ、その値の数だけ段や枝を作る。となりの作品とならべると、式のちがいが形のちがいになる
export default ({TAU,PI,clamp,mix,css,blend,glow,num,noise})=>{
 const f=(p,x)=>p.rule==='add'?p.a+x:p.rule==='mul'?p.a*x:p.rule==='lin'?p.a*x+p.b:p.rule==='sub'?Math.max(0,p.a*4-x):p.a*x*x;
 const expr=(p,x='x')=>({add:`${p.a}+${x}`,mul:`${p.a}\\times ${x}`,lin:`${p.a}\\times ${x}+${p.b}`,sub:`${p.a*4}-${x}`,sq:`${p.a}\\times ${x}\\times ${x}`})[p.rule];
 return {
 hint:'押した所の x の作品が光ります',colors:['#46e0ff','#6f86ff','#b678ff','#ff78b8','#ffcf8a'],glow:.65,still:6,
 params:[
  {k:'rule',ja:'式',type:'pick',opts:[['add','a + x'],['mul','a × x'],['lin','a × x + b'],['sub','4a − x'],['sq','a × x × x']],v:'lin',main:true},
  {k:'a',ja:'a の値',tex:'a',min:1,max:10,v:3,main:true,nice:[1,7]},
  {k:'b',ja:'b の値',tex:'b',min:0,max:20,v:4,main:true,nice:[0,14],if:p=>p.rule==='lin'},
  {k:'x',ja:'x の値',tex:'x',min:1,max:16,v:5,main:true,nice:[2,10]},
  {k:'M',ja:'ならべる数',min:3,max:16,v:10,main:true,nice:[7,14]},
  {k:'form',ja:'作品の形',type:'pick',opts:[['tower','とう'],['branch','光のえだ'],['shell','うずまき']],v:'tower',main:true},
  {k:'rep',ja:'えだのくり返し',min:1,max:8,v:3,main:true,nice:[2,6],if:p=>p.form!=='tower'},
  {k:'bend',ja:'まがり',min:-1.5,max:1.5,step:.05,v:.5,nice:[-1.1,1.1]},
  {k:'thick',ja:'光の太さ',min:.5,max:2,step:.05,v:1},
 ],
 fix(p){if(p.rule==='sq')p.M=Math.min(p.M,8);p.x=Math.min(p.x,p.M)},
 presets:[
  {ja:'三倍のえだ',p:{rule:'mul',a:3,form:'branch',M:12,rep:4,bend:.6},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'二乗のとう',p:{rule:'sq',a:1,M:8,form:'tower'},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'へっていく光',p:{rule:'sub',a:5,M:16,form:'tower'},colors:['#2be0a8','#0fd4ff','#2b7bff','#5b5bff','#b6f5ff']},
  {ja:'貝のうず',p:{rule:'lin',a:2,b:6,M:16,form:'shell',rep:3,bend:.9},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#8fb7c9']},
  {ja:'足し算の花',p:{rule:'add',a:9,M:7,form:'branch',rep:7,bend:-.5},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#e6d4ff']}],
 create(a){let ys=[],hot=0;
  const top=()=>Math.max(...Array.from({length:a.p.M},(_,i)=>f(a.p,i+1)),4);let T=0;
  const tow=()=>{const p=a.p,W=1.9*a.w,s=W/p.M,ground=a.h*.7;return{s,ground,r:Math.min(s*.43,.15),u:1.42*a.h/T,x:i=>-W/2+(i+.5)*s}};
  const ang=(i,q)=>{const n=a.p.M*a.p.rep;return(q*a.p.M+i)/n*TAU-PI/2};
  return {
  step(dt){const k=a.t<=dt*1.5?1:1-Math.exp(-(a.real||dt)*4.5),p=a.p;for(let i=0;i<p.M;i++){const v=f(p,i+1);ys[i]=(ys[i]??0)+(v-(ys[i]??0))*k}ys.length=p.M;T+=(top()-T)*k;hot*=Math.exp(-(a.real||dt)*1.5)},
  down(x,y){this.move(x,y);hot=1},
  move(x,y){const p=a.p;let i;if(p.form==='tower')i=Math.floor((x/(.95*a.w)+1)/2*p.M);else{const n=p.M*p.rep,r=Math.hypot(x,y)/(Math.min(a.w,a.h)*.95),b=p.form==='shell'?1.6:1;i=Math.round((Math.atan2(y,x)+PI/2-a.e.bend*b*r)/TAU*n);i=((i%p.M)+p.M)%p.M}i=clamp(i,0,p.M-1);if(i+1!==p.x){a.set('x',i+1);hot=1}},
  draw(g,t){const p=a.p,W=[255,255,255];g.globalCompositeOperation='lighter';
   if(p.form==='tower'){const {s,ground,r,u,x}=tow(),e=.26;for(let i=0;i<p.M;i++){const X=x(i),y=ys[i]||0,n=Math.ceil(y-.02),c=a.line(p.M<2?0:i/(p.M-1)),sel=i===p.x-1,b0=sel?1:.6,rr=r*(1+.0);glow(c)(g,X,ground,s*.9,.3+.25*(sel?1+hot:0));
     // うつりこみ
     const R=g.createLinearGradient(0,ground,0,ground+a.h*.26);R.addColorStop(0,css(c,.22*b0));R.addColorStop(1,css(c,0));g.fillStyle=R;g.fillRect(X-rr,ground+.01,2*rr,a.h*.26);
     const H=y*u,B=g.createLinearGradient(X-rr,0,X+rr,0);B.addColorStop(0,css(c,.34*b0));B.addColorStop(.35,css(c,.08*b0));B.addColorStop(1,css(c,.28*b0));g.fillStyle=B;g.fillRect(X-rr,ground-H,2*rr,H);
     const base=p.rule==='lin'?p.b:p.rule==='add'?p.a:0;for(let j=0;j<=n;j++){const v=Math.min(j,y),sw=a.e.bend*.05*Math.sin(j*.22+t*.7+i*.5)*(j/Math.max(8,T)),Y=ground-v*u,w=rr*(j===n?1:.96),b=clamp(.3+.35*Math.sin(j*.5-t*1.6+i*.7)+(sel?.35+hot*.3:0),.1,1),col=j<=base&&base?blend(c,a.k(4),.75):c;g.beginPath();g.ellipse(X+sw,Y,w,w*e,0,0,TAU);if(j===n){g.fillStyle=css(blend(col,W,.3),.35+.3*b);g.fill()}g.strokeStyle=css(blend(col,W,sel?.5:.2),b);g.lineWidth=a.l*(sel?1.7:1.1)*a.e.thick;g.stroke()}
     if(y>.3)glow(blend(c,W,.4))(g,X,ground-H,rr*1.1,sel?1:.5)}}
   else{const R=Math.min(a.w,a.h)*.95,shell=p.form==='shell',r0=.09;glow(a.k(0))(g,0,0,.35,.6);for(let q=0;q<p.rep;q++)for(let i=0;i<p.M;i++){const y=ys[i]||0,c=a.line(p.M<2?0:i/(p.M-1)),sel=i===p.x-1,an=ang(i,q),L=(R-r0)/T,pt=v=>{const d=r0+v*L,z=an+a.e.bend*(shell?1.6:1)*d/R+.03*Math.sin(t*.6+d*4+i);return[Math.cos(z)*d,Math.sin(z)*d]},n=Math.ceil(y-.02),m=Math.max(6,Math.min(26,n));g.beginPath();for(let j=0;j<=m;j++){const v=pt(y*j/m);j?g.lineTo(...v):g.moveTo(...v)}g.strokeStyle=css(blend(c,W,sel?.5:.1),sel?.9:.5);g.lineWidth=a.l*(sel?2.6:1.5)*a.e.thick;g.stroke();
     // 1つ分ごとの光：数えられる
     const step=1,big=shell?.03:.02,G=glow(blend(c,W,sel?.5:.15)),wing=Math.min(L*.9,.05);g.beginPath();for(let j=1;j<=n;j+=step){const v=pt(Math.min(j,y)),b=.55+.4*Math.sin(j*.45-t*1.7+i*.5);G(g,...v,(big+.0)*(sel?1.5:1)*a.e.thick*clamp(L*26,.6,1.3),b);const z=Math.atan2(v[1],v[0]),w=wing*(1+j/T*1.4)*(shell?1.7:1);for(const s of[1,-1]){g.moveTo(...v);g.lineTo(v[0]+Math.cos(z+s*.8)*w,v[1]+Math.sin(z+s*.8)*w)}}g.strokeStyle=css(c,sel?.8:.42);g.lineWidth=a.l*a.e.thick;g.stroke();if(y>0)glow(c)(g,...pt(y),sel?.11:.06,.8)}}},
  guide(g,label){const p=a.p;if(p.form==='tower'){const {ground,u,x,s}=tow();for(let i=0;i<p.M;i++){const on=i===p.x-1;if(!on&&s/a.g<24&&i%2)continue;label('x'+i,x(i),ground+.1,`${i+1}`,{size:on?1.1:.8,color:on?'#ffe2a6':'#fff'});label('y'+i,x(i),Math.max(-a.h+.06,ground-f(p,i+1)*u-.09),String(f(p,i+1)),{size:on?1.15:.8,color:on?'#ffe2a6':'#fff'})}label('xl',-a.w+.05,ground+.2,'x',{size:1})}
   else{const R=Math.min(a.w,a.h)*.95,y=f(p,p.x),d=.09+y*(R-.09)/T,z=ang(p.x-1,0)+a.e.bend*(p.form==='shell'?1.6:1)*d/R;label('y',Math.cos(z)*(d+.09),Math.sin(z)*(d+.09),`${y}`,{size:1.2,color:'#ffe2a6'});label('c',0,0,`x=${p.x}`,{size:.9})}}
 }},
 learn:{
  about:'文字 $x$ に数を入れて計算した{答|こた}えが、{段|だん}や光の{数|かず}になります。',
  tex(p){const o=[{note:'えらんだ式',tex:expr(p)},{note:`$x$ の{値|あたい}が ${p.x} の時`,tex:`${expr(p,p.x)}=${f(p,p.x)}`}];if(p.rule!=='sq')o.push({note:'{答|こた}えを $y$ とすると',tex:`${expr(p)}=y`});return o},
  table(p){const l=Array.from({length:p.M},(_,i)=>i+1);return{head:['$x$',...l],rows:[['$'+expr(p)+'$',...l.map(x=>f(p,x))]]}},
  ask:['$x$ が1ふえると、{答|こた}えはいくつずつ{変|か}わりますか。式ごとにくらべましょう。','「a × x」の $a$ を2倍にするのと、$x$ を2倍にするのとでは、{答|こた}えはちがいますか。','ノート $x$ さつと100円の消しゴム1この{代金|だいきん}は、どの式の形になりますか。']
 },
 check(){let ok=true;for(let a=1;a<11;a++)for(let x=1;x<16;x++)ok&&=f({rule:'lin',a,b:7},x)===a*x+7&&f({rule:'mul',a,b:0},x+1)-f({rule:'mul',a,b:0},x)===a&&f({rule:'sq',a},x)===a*x*x;return[['式の値',ok],['1ふえた時の変わり方',f({rule:'add',a:3},5)-f({rule:'add',a:3},4)===1]]}
}};
