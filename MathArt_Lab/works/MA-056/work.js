// 円周角シャンデリア：弧ABの両はしから、円周の上の点へ光をのばす。頂点がどこへ動いても、見こむ角は変わらない
export default ({TAU,PI,clamp,mix,mod,rad,deg,num,css,blend,glow,line,dot})=>{
 const pt=q=>[Math.cos(rad(q)),Math.sin(rad(q))];
 const angle=(P,A,B)=>{const u=[A[0]-P[0],A[1]-P[1]],v=[B[0]-P[0],B[1]-P[1]];return Math.abs(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]))};
 // A から右回りに B までが弧AB。頂点は残りの円周の上を動く
 const span=p=>mod(p.b-p.a,360),apex=(p,u)=>p.b+(360-span(p))*u;
 return {
 hint:'A と B をひっぱると、弧の長さと光の角が変わります',colors:['#ffe2a0','#ff9f6b','#ff6fa8','#8f7bff','#4fd6ff'],glow:.6,still:5,
 params:[
  {k:'a',ja:'点 A の位置',tex:'A',unit:'°',min:0,max:360,v:236,learn:true,nice:[190,250]},
  {k:'b',ja:'点 B の位置',tex:'B',unit:'°',min:0,max:360,v:304,learn:true,nice:[290,350]},
  {k:'n',ja:'円周の上の頂点の数',min:1,max:90,v:40,main:true,nice:[20,80]},
  {k:'tier',ja:'下げる輪の数',min:1,max:4,v:3,main:true},
  {k:'row',ja:'横にならべる数',min:1,max:5,v:3,main:true},
  {k:'fold',ja:'向きを変えて重ねる数',min:1,max:8,v:1,main:true},
  {k:'u',ja:'頂点 P の位置',tex:'P',unit:'%',min:2,max:98,v:38,learn:true,fixed:true},
  {k:'mid',ja:'中心角の光',type:'toggle',v:true,main:true},
  {k:'fan',ja:'円周角の扇の大きさ',min:0,max:.5,step:.01,v:.2,main:true,nice:[.08,.35]},
  {k:'speed',ja:'頂点がめぐる速さ',min:-2,max:2,step:.05,v:.35,main:true},
 ],
 fix(p){const s=mod(p.b-p.a,360);if(s<8)p.b=mod(p.a+8,360);if(s>352)p.b=mod(p.a+352,360)},
 presets:[
  {ja:'六方の星',p:{fold:6,tier:1,row:1,n:22,a:240,b:300,fan:.12},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'半円の直角',p:{a:180,b:0,tier:1,row:1,n:56,fan:.16},colors:['#ffd773','#ffb347','#ff7a5c','#ff5fa2','#fff1c9']},
  {ja:'細いしずく',p:{a:256,b:284,n:70,tier:4,row:5,fan:.4},colors:['#0fd4ff','#2be0a8','#2b7bff','#5b5bff','#b6f5ff']},
  {ja:'向かい合う扇',p:{fold:2,tier:1,row:1,a:215,b:325,n:60},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']}],
 create(a){let run=0;
  const tiers=()=>{const n=a.p.tier,k=.62;let H=0;const o=[];for(let i=0;i<n;i++){const r=Math.pow(k,i);o.push({r,y:H+r});H+=2*r*(i<n-1?.93:1)}const s=Math.min(a.h*(n===1?.88:.95)*2/H,Math.min(a.w,1.5)*.9*2/2);return o.map(v=>({r:v.r*s,y:(v.y-H/2)*s}))};
  // 横にならべた時の、それぞれの場所と大きさ
  const count=()=>Math.max(1,Math.min(a.p.row,Math.floor(2*a.w/.55))),lamp=(li,T)=>{const rows=count(),off=li-(rows-1)/2,z0=rows===1?1:rows%2?1-.34*Math.abs(off)/((rows-1)/2):.86,slot=rows>1?a.w*2*.94/rows:9,K=rows===1?1:Math.min(z0,slot*(off===0?.62:.5)/T[0].r);return{K,lx:rows>1?off*slot*(1+.04*(rows-1-Math.abs(off)*2)):0,ly:rows===1||!off?0:(T[0].y-T[0].r)*(1-K)-.05*Math.abs(off)*Math.sin(a.t*.4+li)}};
  const first=()=>{const T=tiers(),l=lamp(Math.floor(count()/2),T);return{r:T[0].r*l.K,x:l.lx,y:l.ly+T[0].y*l.K}}; // つまめる輪
  const near=(q,p)=>{const s=span(p);return clamp(mod(q-p.b,360)/(360-s)*100,0,130)};
  return {
  step(dt){run+=dt*a.p.speed*.09},
  handles(){const T=first(),p=a.p,at=q=>{const [x,y]=pt(q);return[T.x+x*T.r,T.y+y*T.r]},A=at(p.a),B=at(p.b),P=at(apex(p,p.u/100)),q=(x,y)=>mod(deg(Math.atan2(y-T.y,x-T.x)),360);return[{id:'A',x:A[0],y:A[1],move:(x,y)=>{const v=q(x,y),s=mod(a.p.b-v,360);if(s>8&&s<352)a.set('a',v)}},{id:'B',x:B[0],y:B[1],move:(x,y)=>{const v=q(x,y),s=mod(v-a.p.a,360);if(s>8&&s<352)a.set('b',v)}},...(a.guide?[{id:'P',x:P[0],y:P[1],move:(x,y)=>{const v=near(q(x,y),a.p);if(v<=98&&v>=2)a.set('u',v)}}]:[])]},
  draw(g,t){const p=a.p,n=p.n,T=tiers(),A=pt(p.a),B=pt(p.b),th=rad(span(p))/2;g.globalCompositeOperation='lighter';
   const dim=clamp(5/Math.sqrt(n*p.fold),.1,.9),rows=count(),big=T[0].r,top=T[0].y-T[0].r;
   for(let li=0;li<rows;li++){const {K,lx,ly}=lamp(li,T);g.save();g.translate(lx,ly);g.scale(K,K);if(rows>1||p.tier>1){g.strokeStyle=css(a.k(0),.4);g.lineWidth=a.l/K;for(const x of[-.05,.05])line(g,x*big,top+.02,0,-a.h*2/K-ly)}
   T.forEach((R,ti)=>{const lw=a.l/K;g.save();g.translate(0,R.y);const base=ti*.18;
    if(ti<T.length-1){g.strokeStyle=css(a.k(0),.5);g.lineWidth=lw;for(const x of[-.06,0,.06])line(g,x*R.r,R.r*.9,x*.5*R.r,T[ti+1].y-R.y-T[ti+1].r)}
    for(let f=0;f<p.fold;f++){g.save();g.rotate(TAU*f/p.fold);g.scale(R.r,R.r);const w=1/R.r;
     for(let i=0;i<n;i++){const u=mod((i+.5)/n+run+ti*.05,1),P=pt(apex(p,u)),c=a.line(clamp(u*.8+base*.6)),e=Math.min(1,u*9,(1-u)*9),b=.5+.5*Math.sin(u*16-t*1.6+ti),hi=blend(c,[255,255,255],.4);
      g.fillStyle=css(c,e*clamp(.5/(n*p.fold),.004,.05));g.beginPath();g.moveTo(...A);g.lineTo(...P);g.lineTo(...B);g.fill();for(const [S,k] of[[A,0],[B,1]]){const G=g.createLinearGradient(...S,...P);G.addColorStop(0,css(a.k(0),dim*e*.1));G.addColorStop(1,css(hi,dim*e*(.3+.55*b)));g.strokeStyle=G;g.lineWidth=lw*w*(.8+.5*b);line(g,...S,...P)}
      if(a.e.fan>.005){const q1=Math.atan2(A[1]-P[1],A[0]-P[0]);let d=Math.atan2(B[1]-P[1],B[0]-P[0])-q1;d-=Math.round(d/TAU)*TAU;const r=a.e.fan;g.fillStyle=css(c,dim*e*.45);g.beginPath();g.moveTo(...P);g.arc(...P,r,q1,q1+d,d<0);g.fill();g.strokeStyle=css(hi,dim*e*.8);g.lineWidth=lw*w;for(const z of[1,.72])if(z===1||n<50){g.beginPath();g.arc(...P,r*z,q1,q1+d,d<0);g.stroke()}}
      glow(c)(g,...P,(.035+.02*b)*Math.sqrt(w),e*Math.min(1,dim*1.8))}
     if(p.mid){const q1=rad(p.a),G=g.createRadialGradient(0,0,0,0,0,1);G.addColorStop(0,css(a.k(0),.3/p.fold));G.addColorStop(1,css(a.k(1),.03));g.fillStyle=G;g.beginPath();g.moveTo(0,0);g.arc(0,0,1,q1,q1+th*2);g.fill();g.strokeStyle=css(a.k(0),.7);g.lineWidth=lw*w*1.3;line(g,0,0,...A);line(g,0,0,...B);for(let k=1;k<4;k++){g.beginPath();g.arc(0,0,.09*k+.02*Math.sin(t*1.4),q1,q1+th*2);g.stroke()}}
     g.strokeStyle=css(a.k(0),.95);g.lineWidth=lw*w*3;g.beginPath();g.arc(0,0,1,rad(p.a),rad(p.a)+th*2);g.stroke();for(const S of[A,B])glow(a.k(0))(g,...S,.1*Math.sqrt(w),.9);g.restore()}
    g.strokeStyle=css(blend(a.k(3),[255,255,255],.3),.55);g.lineWidth=lw;g.beginPath();g.arc(0,0,R.r,0,TAU);g.stroke();
    // 輪の下に下がるしずく
    if(T.length>1)for(let i=0;i<17;i++){const q=PI*(i+.5)/17,x=Math.cos(q)*R.r,y=Math.sin(q)*R.r,l=(.05+.035*Math.sin(i*2.1+ti))*R.r*1.6;g.strokeStyle=css(a.k(4),.4);line(g,x,y,x,y+l);glow(a.line(i/16))(g,x,y+l,.022,.6+.4*Math.sin(t*1.8+i))}g.restore()});g.restore()}},
  guide(g,label){const T=first(),p=a.p,at=q=>{const [x,y]=pt(q);return[T.x+x*T.r,T.y+y*T.r]},A=at(p.a),B=at(p.b),P=at(apex(p,p.u/100)),O=[T.x,T.y],s=span(p),out=(v,k)=>[T.x+(v[0]-T.x)*(1+k/T.r),T.y+(v[1]-T.y)*(1+k/T.r)];g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(T.x,T.y,T.r,0,TAU);g.fill();g.lineWidth=2.5*a.g;g.strokeStyle='#ffd27a';g.beginPath();g.moveTo(...A);g.lineTo(...P);g.lineTo(...B);g.stroke();g.strokeStyle='#7ff0ff';g.beginPath();g.moveTo(...A);g.lineTo(...O);g.lineTo(...B);g.stroke();label('A',...out(A,.09),'A',{size:1.15});label('B',...out(B,.09),'B',{size:1.15});label('P',...out(P,.09),'P',{size:1.15});const m=v=>[(A[0]+B[0])/2-v[0],(A[1]+B[1])/2-v[1]],w=m(P),l=Math.hypot(...w)||1,q=rad(p.a+s/2);label('p',P[0]+w[0]/l*.24,P[1]+w[1]/l*.24,`${num(s/2,1)}^\\circ`,{color:'#ffd27a',size:1.1});label('o',T.x+Math.cos(q)*.2,T.y+Math.sin(q)*.2,`${num(s,1)}^\\circ`,{color:'#7ff0ff',size:1.1})}
 }},
 learn:{
  about:'太い弧が、弧 $AB$ です。黄色い角が円周角、水色の角が中心角です。$P$ を動かしても、弧 $AB$ が同じなら円周角は変わりません。',
  tex(p){const s=span(p);return[{note:'円周角は、同じ弧に対する中心角の半分です',tex:`\\angle APB=\\dfrac12\\angle AOB`},{note:'今の角',tex:`${num(s/2,1)}^\\circ=\\dfrac12\\times ${num(s,1)}^\\circ`},...(Math.abs(s-180)<.01?[{note:'$AB$ が直径なので、円周角は直角です',tex:'\\angle APB=90^\\circ'}]:s>180?[{note:'弧 $AB$ が半円より長いので、円周角は $90^\\circ$ より大きくなります',tex:`${num(s/2,1)}^\\circ>90^\\circ`}]:[])]},
  table:p=>({head:['中心角','円周角'],rows:[60,90,120,180,240,300].map(v=>[v+'°',v/2+'°'])}),
  ask:['$P$ を $A$ の近くから $B$ の近くまで動かしましょう。変わるもの、変わらないものは何ですか。','円周角を $90^\\circ$ にするには、$A$ と $B$ をどこに置けばよいですか。','弧の長さを2倍にすると、円周角は何倍になりますか。']
 },
 check(){let ok=true;for(const [x,y] of[[236,304],[10,200],[300,40]]){const p={a:x,b:y};for(let i=1;i<20;i++)ok&&=Math.abs(angle(pt(apex(p,i/20)),pt(x),pt(y))-rad(span(p))/2)<1e-9}return[['どの頂点でも円周角は中心角の半分',ok],['直径なら直角',Math.abs(angle(pt(77),pt(180),pt(0))-PI/2)<1e-9]]}
}};
