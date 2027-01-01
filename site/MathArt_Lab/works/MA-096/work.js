// 空間ベクトルの織機：4点 A,B,C,D の辺を同じ比に内分し、向かい合う点どうしを糸で結ぶ。まっすぐな糸だけで曲がった面が織れる
export default ({THREE,space,TAU,PI,clamp,mix,num,css,blend,glow,deg,eq})=>{
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),plus=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a));
 const inner=(a,b,t)=>a.map((v,i)=>(1-t)*v+t*b[i]); // a,b を t:(1-t) に内分する点
 const at=(P,s,t)=>inner(inner(P[0],P[1],s),inner(P[3],P[2],s),t);
 const turn=(v,ax,q)=>{const i=ax==='x'?1:ax==='y'?2:0,j=(i+1)%3,o=[...v],c=Math.cos(q),s=Math.sin(q);o[i]=v[i]*c-v[j]*s;o[j]=v[i]*s+v[j]*c;return o};
 const square=P=>{const u=sub(P[1],P[0]),v=sub(P[3],P[0]),w=sub(v,mul(u,dot(u,v)/dot(u,u)));return len(w)<.05?P:[P[0],P[1],P[2],plus(P[0],w)]};
 const clean=v=>Array.isArray(v)&&v.length===4&&v.every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))&&len(sub(v[0],v[1]))>.05&&len(sub(v[0],v[3]))>.05?v.map(q=>q.map(n=>+clamp(n,-2,2).toFixed(2))):undefined;
 return {
 hint:'4つの点をひっぱると、織り目が変わります',colors:['#ff4fa0','#ff9a5a','#ffe2a0','#2de2c5','#3a8bff'],glow:.75,still:4,
 params:[
  {k:'n',ja:'糸の本数',min:3,max:44,v:9,main:true,nice:[14,34]},
  {k:'m',ja:'回して重ねる数',min:1,max:12,v:10,main:true,nice:[4,10]},
  {k:'axis',ja:'回す軸（基準の方向）',type:'pick',opts:[['x','$x$'],['y','$y$'],['z','$z$']],v:'y',main:true},
  {k:'s',ja:'辺 AB・DC を分ける所',tex:'s',min:0,max:1,step:.01,v:.35,main:true},
  {k:'t',ja:'その2点の間を分ける所',tex:'t',min:0,max:1,step:.01,v:.6,main:true},
  {k:'weave',ja:'糸の向き',type:'pick',opts:[['both','たてとよこ'],['one','たてだけ']],v:'both',main:true},
  {k:'show',ja:'内分点を光らせる',type:'toggle',v:true,learn:true,fixed:true},
  {k:'thick',ja:'糸の太さ',min:.4,max:3,step:.1,v:1,nice:[.7,1.8]},
  {k:'turn',ja:'見る向きをゆっくり回す',type:'toggle',v:true,fixed:true},
  {k:'pts',ja:'4つの点',type:'data',v:[[1.05,1,0],[-.36,-1,.99],[-.87,-1,.59],[.85,1,.62]],clean},
  {k:'sq',ja:'角 A を直角にする',type:'action',learn:true,run:a=>{const q=clean(square(a.p.pts));if(q)a.set('pts',q,true)}},
 ],
 presets:[
  {ja:'光のつぼみ',p:{m:5,n:22,pts:[[.1,1.15,0],[1.25,.35,.5],[.1,-1.15,0],[1.25,-.35,-.5]]}},
  {ja:'星の籠',p:{m:9,n:14,pts:[[.35,.9,0],[1.35,.3,.6],[.35,-.9,0],[1.35,-.3,-.6]]},colors:['#0fd4ff','#2b7bff','#b6f5ff','#2be0a8','#8a6bff']},
  {ja:'ひとひらの帆',p:{m:1,n:40,pts:[[-1,.9,.5],[1,.7,-.8],[.9,-.9,.7],[-.9,-.7,-.7]]},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'つばさの門',p:{m:4,n:26,axis:'y',pts:[[.1,1,.1],[1.45,.75,-.5],[.55,-1.05,.35],[.1,-.35,-.1]]},colors:['#ffd773','#ff8a3c','#ff4d3d','#ff5fa2','#fff1c9']},
  {ja:'ねじれた塔',p:{m:8,n:14,thick:1.1,pts:[[.75,1.05,0],[-.77,-1.05,.64],[-1,-1.05,-.09],[.53,1.05,.53]]},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#5aa9ff']}],
 create(a){let sp=null,P=null;const M=new THREE.Matrix4,ready=()=>{sp??=space(a,{fov:38,distance:4.9,yaw:.35,pitch:.3,min:2,max:9});P??=a.p.pts.map(v=>[...v])};
  const cam=()=>{sp.place();sp.camera.updateMatrixWorld();M.multiplyMatrices(sp.camera.projectionMatrix,sp.camera.matrixWorldInverse)};
  const proj=v=>{const e=M.elements,[x,y,z]=v,w=e[3]*x+e[7]*y+e[11]*z+e[15];return[(e[0]*x+e[4]*y+e[8]*z+e[12])/w*a.w,-(e[1]*x+e[5]*y+e[9]*z+e[13])/w*a.h,w]};
  return {
  step(dt){ready();const e=1-Math.exp(-dt*9);P.forEach((v,i)=>v.forEach((n,j)=>v[j]+=(a.p.pts[i][j]-n)*e));if(a.p.turn)sp.turn(dt*.14);sp.step(a.real||dt)},
  down:(...v)=>sp?.down(...v),move:(...v)=>sp?.move(...v),up:(x,y,id)=>sp?.up(id),wheel:d=>sp?.wheel(d),
  handles(){ready();cam();return a.p.pts.map((v,i)=>{const [x,y,w]=proj(v);return{id:i,x,y,move(X,Y){ // 画面と平行な面の中で動かす
    const c=sp.camera,k=w*Math.tan(c.fov*PI/360),dx=(X-x)/a.w*k*c.aspect,dy=-(Y-y)/a.h*k,e=c.matrixWorld.elements,q=a.p.pts.map(u=>[...u]);q[i]=v.map((n,j)=>n+e[j]*dx+e[4+j]*dy);const z=clean(q);if(z)a.set('pts',z)}}})},
  draw(g,t){ready();cam();const p=a.p,N=p.n,C=20,Lv=8,buf=Array.from({length:C*Lv},()=>[]),K=a.small?8:12;g.globalCompositeOperation='lighter';g.lineCap='butt';const d0=sp.view.distance;
   for(let m=0;m<p.m;m++){const Q=P.map(v=>turn(v,p.axis,m/p.m*TAU));for(let w=0;w<(p.weave==='both'?2:1);w++)for(let i=0;i<=N;i++){const f=i/N,A=w?at(Q,0,f):at(Q,f,0),B=w?at(Q,1,f):at(Q,f,1);let o=proj(A);for(let k=0;k<K;k++){const u=(k+1)/K,q=proj(inner(A,B,u)),um=(k+.5)/K,over=.5+.5*Math.cos((um*N+i+w)*PI),pulse=Math.pow(.5+.5*Math.sin(um*5+f*4-t*1.4+w*2+m*.7),4),near=clamp(1.25-(o[2]-d0+1.2)/2.6,.18,1),L=near*(.34+.18*over+.6*pulse),b=clamp(Math.floor(L*Lv/1.1),0,Lv-1),hue=clamp((w?.55:0)+f*.42+um*.08);buf[Math.min(C-1,Math.floor(hue*C))*Lv+b].push(o[0],o[1],q[0],q[1]);o=q}}}
   const dens=clamp(260/(p.m*N*(p.weave==='both'?2:1)),.4,1.1);buf.forEach((s,i)=>{if(!s.length)return;g.strokeStyle=css(blend(a.line((Math.floor(i/Lv)+.5)/C),[255,255,255],.22*((i%Lv)/(Lv-1))**2),mix(.14,.98,(i%Lv)/(Lv-1))*dens);g.lineWidth=a.l*a.e.thick*mix(.8,1.5,(i%Lv)/(Lv-1));g.beginPath();for(let k=0;k<s.length;k+=4){g.moveTo(s[k],s[k+1]);g.lineTo(s[k+2],s[k+3])}g.stroke()});
   g.lineCap='round';for(let m=0;m<p.m;m++){const Q=P.map(v=>turn(v,p.axis,m/p.m*TAU));Q.forEach((v,i)=>{const q=proj(v);glow(a.k(i))(g,q[0],q[1],.05,.8)});if(p.show&&(m===0||!a.guide)){const u=proj(at(Q,a.e.s,0)),v=proj(at(Q,a.e.s,1)),x=proj(at(Q,a.e.s,a.e.t)),y0=proj(at(Q,0,a.e.t)),y1=proj(at(Q,1,a.e.t));g.strokeStyle=css([255,255,255],m?.4:.9);g.lineWidth=a.l*1.7;g.beginPath();g.moveTo(u[0],u[1]);g.lineTo(v[0],v[1]);g.moveTo(y0[0],y0[1]);g.lineTo(y1[0],y1[1]);g.stroke();glow([255,255,255])(g,x[0],x[1],m?.05:.08,1)}}},
  guide(g,label){ready();cam();const p=a.p,Q=P,o=[0,0,0].map((_,j)=>(Q[0][j]+Q[1][j]+Q[2][j]+Q[3][j])/4),oc=proj(o);g.strokeStyle='#fff';g.lineWidth=1.6*a.g;g.beginPath();Q.forEach((v,i)=>{const q=proj(v);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath();g.stroke();const put=(n,v,s,c='#fff')=>{const q=proj(v),d=Math.hypot(q[0]-oc[0],q[1]-oc[1])||1;label(n,q[0]+(q[0]-oc[0])/d*20*a.g,q[1]+(q[1]-oc[1])/d*20*a.g,s,{color:c})};['A','B','C','D'].forEach((n,i)=>put(n,Q[i],n));put('P',at(Q,p.s,0),'P','#ffe2a0');put('Q',at(Q,p.s,1),'Q','#ffe2a0');const x=proj(at(Q,p.s,p.t));label('X',x[0]+14*a.g,x[1]-14*a.g,'X',{color:'#ffe2a0',size:1.15});
   const O=proj([0,0,0]);for(const [n,v] of[['x',[.5,0,0]],['y',[0,.5,0]],['z',[0,0,.5]]]){const q=proj(v);g.strokeStyle='rgba(255,255,255,.5)';g.beginPath();g.moveTo(O[0],O[1]);g.lineTo(q[0],q[1]);g.stroke();label('ax'+n,q[0],q[1],n,{size:.85,color:'#bbb'})}},
  dispose(){sp?.dispose()}
 }},
 learn:{
  about:'点 P は辺 AB を、点 Q は辺 DC を、どちらも $s:(1-s)$ に内分します。点 X は PQ を $t:(1-t)$ に内分します。まっすぐな糸だけでできていますが、4点が同じ平面にない時、面は曲がって見えます。',
  tex(p){const [A,B,C,D]=p.pts,v=x=>`(${x.map(n=>num(n)).join(',\\,')})`,u=sub(B,A),w=sub(D,A),I=dot(u,w),q=Math.acos(clamp(I/len(u)/len(w),-1,1)),zero=Math.abs(I)<.006;return[{note:'4つの点の座標',tex:`\\begin{aligned}A&${v(A)}&B&${v(B)}\\\\C&${v(C)}&D&${v(D)}\\end{aligned}`},{note:'辺を内分する点の位置ベクトル',tex:`\\begin{aligned}\\vec p&=${num(1-p.s)}\\vec a+${num(p.s)}\\vec b\\\\\\vec q&=${num(1-p.s)}\\vec d+${num(p.s)}\\vec c\\end{aligned}`},{note:'糸の上の点 X',tex:`\\vec x=${num(1-p.t)}\\vec p+${num(p.t)}\\vec q\\fallingdotseq ${v(at(p.pts,p.s,p.t))}`},{note:'空間の成分と大きさ',tex:`\\overrightarrow{AB}=${v(u)},\\quad |\\overrightarrow{AB}|${eq(len(u))}`},{note:zero?'内積がほぼ 0 なので、AB と AD は垂直':'内積となす角',tex:`\\overrightarrow{AB}\\cdot\\overrightarrow{AD}\\fallingdotseq ${num(I)},\\quad \\angle BAD\\fallingdotseq ${num(deg(q),1)}^\\circ`}]},
  ask:['$s$ を 0 から 1 まで動かすと、糸 PQ はどのように動きますか。','「角 A を直角にする」を押して、内積の値を確かめましょう。','4つの点を同じ平面に置くと、織った面はどう見えますか。'],
 },
 check(){const P=[[0,1,0],[1,.2,.5],[.3,-1,.2],[-.8,0,.4]],X=at(P,.3,.6),Y=inner(inner(P[0],P[3],.6),inner(P[1],P[2],.6),.3),S=square(P);return[['どちらの向きに内分しても同じ点',len(sub(X,Y))<1e-9],['内分の比',Math.abs(len(sub(inner(P[0],P[1],.3),P[0]))/len(sub(P[1],P[0]))-.3)<1e-9],['直角にすると内積0',Math.abs(dot(sub(S[1],S[0]),sub(S[3],S[0])))<1e-9],['回しても長さは同じ',['x','y','z'].every(k=>Math.abs(len(turn(P[1],k,1.1))-len(P[1]))<1e-9)]]}
}};
