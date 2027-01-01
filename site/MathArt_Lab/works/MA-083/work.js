// 積分の風景：上の曲線 f と下の曲線 g のあいだを、細い色の帯で積み上げる。帯をふやすほど、面積の正確な値に近づく
export default ({TAU,clamp,mix,ease,mod,num,coef,signed,css,blend,glow,noise,smooth})=>{
 const f=(p,x)=>((p.a*x+p.b)*x+p.c)*x+p.d,g0=(p,x)=>p.low==='axis'?0:p.u*x+p.v,D=(p,x)=>f(p,x)-g0(p,x),ends=p=>[Math.min(p.s,p.t),Math.max(p.s,p.t)];
 const dc=p=>[p.a,p.b,p.c-(p.low==='axis'?0:p.u),p.d-(p.low==='axis'?0:p.v)],prim=(c,x)=>(((c[0]/4*x+c[1]/3)*x+c[2]/2)*x+c[3])*x;
 const exact=(p,s,t)=>prim(dc(p),t)-prim(dc(p),s);
 // 符号が変わる所で分けて、面積（必ず正）を求める
 const cuts=p=>{const [s,t]=ends(p),o=[],N=800;let x0=s,y0=D(p,s);for(let i=1;i<=N;i++){const x1=s+(t-s)*i/N,y1=D(p,x1);if(y0*y1<0){let l=x0,h=x1;for(let k=0;k<50;k++){const m=(l+h)/2;D(p,l)*D(p,m)<=0?h=m:l=m}o.push((l+h)/2)}else if(y1===0&&i<N)o.push(x1);x0=x1;y0=y1}return o};
 const area=p=>{const [s,t]=ends(p),c=[s,...cuts(p),t];let v=0;for(let i=1;i<c.length;i++)v+=Math.abs(exact(p,c[i-1],c[i]));return v};
 const pick={left:0,mid:.5,right:1},bar=(p,i)=>{const [s,t]=ends(p),w=(t-s)/p.n,x=s+i*w;return{x,w,h:p.rule==='trap'?(D(p,x)+D(p,x+w))/2:D(p,x+w*pick[p.rule])}},riemann=p=>{let v=0;for(let i=0;i<p.n;i++){const b=bar(p,i);v+=b.h*b.w}return v};
 const poly=l=>{let o='';l.forEach((v,i)=>{const n=l.length-1-i,x=n>1?`x^{${n}}`:n?'x':'';if(Math.abs(v)<1e-9)return;o+=(o?(v<0?'-':'+'):v<0?'-':'')+(n?coef(Math.abs(v)):num(Math.abs(v)))+x});return o||'0'};
 return {
 hint:'両はしの点をひっぱると、積み上げる区間が変わります',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.5,still:6,
 params:[
  {k:'a',ja:'x³ の係数',tex:'a',min:-1,max:1,step:.05,v:.15,main:true,nice:[-.3,.3]},
  {k:'b',ja:'x² の係数',tex:'b',min:-2,max:2,step:.05,v:-.2,main:true,nice:[-.4,.4]},
  {k:'c',ja:'x の係数',tex:'c',min:-3,max:3,step:.05,v:-.9,main:true,nice:[-1.5,1.5]},
  {k:'d',ja:'定数項',tex:'d',min:-3,max:3,step:.05,v:.9,main:true,nice:[-1,2]},
  {k:'low',ja:'下の線',type:'pick',opts:[['axis','x 軸'],['line','直線 g(x)']],v:'axis',main:true},
  {k:'u',ja:'直線の傾き',tex:'m',min:-2,max:2,step:.05,v:.4,main:true,if:p=>p.low==='line'},{k:'v',ja:'直線の切片',tex:'k',min:-3,max:3,step:.05,v:-.6,main:true,if:p=>p.low==='line'},
  {k:'s',ja:'区間の左はし',min:-3.5,max:3.5,step:.05,v:-2.7,main:true,nice:[-3.2,-1]},{k:'t',ja:'区間の右はし',min:-3.5,max:3.5,step:.05,v:2.9,main:true,nice:[1,3.2]},
  {k:'n',ja:'分割数',tex:'n',min:1,max:240,v:56,main:true,nice:[16,160]},
  {k:'rule',ja:'帯の高さの決め方',type:'pick',opts:[['left','左はし'],['mid','まん中'],['right','右はし'],['trap','台形']],v:'mid',learn:true},
  {k:'ridge',ja:'山並みの重なり',min:0,max:24,v:14,main:true,nice:[6,20]},
  {k:'weave',ja:'織り目',min:0,max:1,step:.05,v:.6},
 ],
 fix(p){if(Math.abs(p.t-p.s)<.1)p.t=p.s>=3.4?p.s-.1:p.s+.1},
 presets:[
  {ja:'夕焼けの山',p:{a:0,b:-.35,c:.1,d:2.2,s:-2.5,t:2.7,n:90,ridge:22},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'はさまれた帯',p:{a:.3,b:0,c:-1.4,d:.4,low:'line',u:.6,v:.4,s:-2.6,t:2.6,n:120},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#e6d4ff']},
  {ja:'粗い階段',p:{a:-.1,b:.1,c:.9,d:.6,s:-3,t:3,n:14,ridge:6,weave:1},colors:['#ffd773','#ffb347','#ff9a76','#fff1c9','#ff5d8f']},
  {ja:'波のあいだ',p:{a:-.25,b:.05,c:1.7,d:0,s:-2.9,t:2.9,n:200,ridge:18},colors:['#0fd4ff','#2b7bff','#5b5bff','#2be0a8','#b6f5ff']}],
 create(a){let born=0,from=null;const U=()=>Math.min(a.w/3.75,a.h/2.5)*(a.w>1.4?1.05:1);
  return {
  replay(){born=0},step(dt){born+=dt},
  handles(){const u=U();return['s','t'].map(k=>({id:k,x:a.p[k]*u,y:clamp(-f(a.p,a.p[k])*u,-a.h*.94,a.h*.94),move:x=>a.set(k,clamp(x/u,-3.5,3.5))}))},
  down(x,y,id){from??={id,y,d:a.p.d,x,n:a.p.n}},move(x,y,id){if(from?.id!==id)return;a.set('d',clamp(from.d-(y-from.y)/U(),-3,3));if(Math.abs(x-from.x)>.08)a.set('n',clamp(Math.round(from.n*Math.exp((x-from.x)*1.3)),1,240))},up(){from=null},
  draw(g,t){const p={...a.p};for(const k of['a','b','c','d','u','v','s','t'])p[k]=a.e[k];const u=U(),W=[255,255,255],R=a.w/u*1.05,[s,q]=ends(p),n=p.n;g.globalCompositeOperation='lighter';
   // 奥の山並み：f を少しずつ低く、ゆらしながら重ねる
   for(let j=p.ridge;j>=1;j--){const z=j/(p.ridge+1),k=1-z*.72,N=a.small?70:130;g.beginPath();for(let i=0;i<=N;i++){const x=(i/N*2-1)*R,y=mix(g0(p,x),f(p,x+z*.9),k)+z*1.1+noise(x*.9+j*3.1,t*.09,j)*.34*z+z*.25;i?g.lineTo(x*u,clamp(-y*u,-3,3)):g.moveTo(x*u,clamp(-y*u,-3,3))}
    g.strokeStyle=css(a.line(1-z),.2+.4*(1-z));g.lineWidth=a.l*(1+.6*(1-z));g.stroke();g.lineTo(R*u,3);g.lineTo(-R*u,3);g.closePath();g.globalCompositeOperation='source-over';g.fillStyle='rgba(0,0,4,.5)';g.fill();g.globalCompositeOperation='lighter';const G=g.createLinearGradient(0,-a.h,0,a.h);G.addColorStop(0,css(a.line(1-z),.085));G.addColorStop(1,css(a.line(1-z),0));g.fillStyle=G;g.fill()}
   // 積み上がる帯
   for(let i=0;i<n;i++){const b=bar(p,i),xm=b.x+b.w/2,lo=g0(p,xm),up=ease(clamp(born*1.1-i/n*1.2)),h=b.h*up,pos=b.h>=0,c=pos?blend(a.line(.1+.55*i/n),a.k(4),.08+.12*Math.sin(i*.8)):blend(a.k(3),a.k(4),i/n*.35),w=.5+.5*Math.sin(i/n*9-t*1.3),X=b.x*u,wd=b.w*u,gap=Math.min(wd*.12,a.l*1.2),lv=x=>-(p.low==='axis'?0:g0(p,x))*u,x1=X+gap/2,x2=X+wd-gap/2;let y1,y2;if(p.rule==='trap'){y1=-(g0(p,b.x)+D(p,b.x)*up)*u;y2=-(g0(p,b.x+b.w)+D(p,b.x+b.w)*up)*u}else{y1=lv(b.x)-h*u;y2=lv(b.x+b.w)-h*u}
    const yT=(y1+y2)/2,yB=-lo*u,L=g.createLinearGradient(0,yT,0,yB+(Math.abs(yT-yB)<1e-4?.001:0));L.addColorStop(0,css(blend(c,W,.35),.62+.3*w));L.addColorStop(.25,css(c,.42+.22*w));L.addColorStop(1,css(c,.13));g.globalCompositeOperation='source-over';g.fillStyle='rgba(0,0,6,.75)';const path=()=>{g.beginPath();g.moveTo(x1,lv(b.x));g.lineTo(x1,y1);g.lineTo(x2,y2);g.lineTo(x2,lv(b.x+b.w));g.closePath()};path();g.fill();g.globalCompositeOperation='lighter';g.fillStyle=L;path();g.fill();
    g.strokeStyle=css(blend(c,W,.6),.9);g.lineWidth=a.l*1.4;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
    // 織り目：負の部分は斜め、正の部分は横糸
    if(p.weave>0&&wd>a.l*2){const H=yB-yT,st=.045,m=Math.min(60,Math.floor(Math.abs(H)/st));g.strokeStyle=css(blend(c,W,.35),p.weave*.4);g.lineWidth=a.l*.9;g.beginPath();for(let k=1;k<=m;k++){if((k+i)%2)continue;const y=yB-Math.sign(H)*k*st;if(pos){g.moveTo(x1,y);g.lineTo(x2,y)}else{g.moveTo(x1,y);g.lineTo(x2,y-Math.min(st,Math.abs(H)*.2))}}g.stroke()}}
   const curve=(F,c,w,al)=>{g.strokeStyle=css(c,al);g.lineWidth=w;g.beginPath();for(let i=0;i<=160;i++){const x=(i/80-1)*R,y=clamp(-F(p,x)*u,-3,3);i?g.lineTo(x*u,y):g.moveTo(x*u,y)}g.stroke()};curve(f,blend(a.k(0),W,.7),a.l*2.4,.95);curve(g0,W,a.l*1.3,.55);
   for(const x of[s,q]){const y=-f(p,x)*u;g.strokeStyle=css(W,.6);g.lineWidth=a.l*1.2;g.beginPath();g.moveTo(x*u,y);g.lineTo(x*u,-g0(p,x)*u);g.stroke();glow(a.k(4))(g,x*u,y,.1,.9)}
   for(let i=0;i<14;i++){const x=(mod(i/14+t*.035,1)*2-1)*R;glow(blend(a.k(0),W,.4))(g,x*u,-f(p,x)*u,.035,.9)}},
  guide(g,label){const p=a.p,u=U(),[s,t]=ends(p);label('s',s*u,.08-g0(p,s)*u,num(s));label('t',t*u,.08-g0(p,t)*u,num(t));const c=[s,...cuts(p),t];for(let i=1;i<c.length;i++){const m=(c[i-1]+c[i])/2,v=D(p,m);if((c[i]-c[i-1])*u<.16)continue;g.fillStyle='rgba(0,0,0,.7)';const y=-(g0(p,m)+v*.45)*u;g.beginPath();g.arc(m*u,y,15*a.g,0,TAU);g.fill();label('z'+i,m*u,y,v>0?'+':'-',{size:1.5,color:v>0?'#8fffe4':'#ff9acb'})}const x=a.w*.72;label('f',x,clamp(-f(p,x/u)*u-.1,-a.h*.9,a.h*.8),'y=f(x)');if(p.low==='line')label('g',-x,clamp(-g0(p,-x/u)*u+.1,-a.h*.9,a.h*.8),'y=g(x)')}
 }},
 learn:{
  about:'$+$ の場所は上の曲線 $f$ が下の線より上にあり、$-$ の場所は下にあります。定積分は $-$ の場所を引き、面積は全部を足します。',
  tex(p){const [s,t]=ends(p),line=p.low==='line',I=exact(p,s,t),A=area(p),S=riemann(p),body=poly(dc(p)),c=dc(p),F=[c[0]/4,c[1]/3,c[2]/2,c[3],0];return[{note:'曲線',tex:`f(x)=${poly([p.a,p.b,p.c,p.d])}${line?`,\\quad g(x)=${poly([p.u,p.v])}`:''}`},{note:'原始関数の1つ（係数は丸めた値）',tex:`F(x)=${F.map((v,i)=>{const n=4-i;return Math.abs(v)<5e-4||!n?'':(v<0?'-':'+')+coef(Math.abs(v),3)+(n>1?`x^{${n}}`:'x')}).join('').replace(/^\+/,'')||'0'}`},{note:`正確な定積分${line?'（f − g）':''}`,tex:`\\int_{${num(s)}}^{${num(t)}}\\left(${body}\\right)dx=F(${num(t)})-F(${num(s)})\\fallingdotseq ${num(I,4)}`},{note:`${p.n} 本の帯で近似した値`,tex:`\\fallingdotseq ${num(S,4)}\\quad(\\text{ずれ }${num(S-I,4)})`},{note:`${line?'2つの線にはさまれた':'曲線と x 軸のあいだの'}面積`,tex:`\\int_{${num(s)}}^{${num(t)}}|${line?'f(x)-g(x)':'f(x)'}|\\,dx\\fallingdotseq ${num(A,4)}`}]},
  table:p=>({head:['分割数','近似した値','ずれ'],rows:[4,10,50,200].map(n=>{const q={...p,n},[s,t]=ends(p),S=riemann(q);return[n,num(S,4),num(S-exact(p,s,t),4)]})}),
  ask:['定積分が 0 なのに、面積が 0 でない区間を作れますか。','分割数を同じにして「左はし」「まん中」「台形」をくらべると、どれがいちばん正確ですか。','下の線を直線に変えて、2つの線にはさまれた面積を動かしてみましょう。']
 },
 check(){const p={a:.2,b:-.3,c:-1,d:.5,low:'line',u:.3,v:-.2,s:-2,t:2.5,n:4000,rule:'mid'},[s,t]=ends(p);let A=0;for(let i=0;i<4000;i++){const b=bar(p,i);A+=Math.abs(b.h)*b.w}const q={a:0,b:1,c:0,d:0,low:'axis',s:0,t:3,n:3,rule:'trap'};return[['近似が正確値に近づく',Math.abs(riemann(p)-exact(p,s,t))<1e-5],['面積',Math.abs(A-area(p))<1e-4],['x² を0から3まで',Math.abs(exact(q,0,3)-9)<1e-12&&Math.abs(riemann(q)-9.5)<1e-12],['面積は定積分の大きさ以上',area(p)>=Math.abs(exact(p,s,t))]]}
}};
