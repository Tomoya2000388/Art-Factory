// 二次曲線の宇宙：1つの円錐を平面で切ると、角度だけで楕円・放物線・双曲線に変わる。平行な切り口が光の輪になって漂う
export default ({THREE,space,TAU,PI,clamp,mix,num,css,blend,glow,rad,eq,mod})=>{
 const H=1.3; // 描く円錐の高さ
 // 頂点は原点、軸は y。半頂角 α、水平面から β だけ傾けた平面 −x sinβ + y cosβ = d との交わり
 const point=(al,be,d,f)=>{const T=Math.tan(al),s=d/(Math.cos(be)-Math.sin(be)*T*Math.cos(f));return[s*T*Math.cos(f),s,s*T*Math.sin(f)]};
 const ecc=(al,be)=>Math.sin(be)/Math.cos(al);
 const kind=p=>{const e=ecc(rad(p.al),rad(p.be));if(Math.abs(p.d)<.005)return e<.999?'point':e<1.001?'line':'two';return p.be===0?'circle':Math.abs(p.al+p.be-90)<.01?'para':e<1?'ellipse':'hyper'};
 // 円錐と平面の両方に接する球。平面に接する点が焦点になる
 const balls=(al,be,d)=>[-1,1].map(s=>{const q=Math.cos(be)+s*Math.sin(al);if(Math.abs(q)<1e-3||Math.abs(d)<1e-6)return null;const c=d/q,k=c*Math.cos(be)-d;return{c,r:Math.abs(c)*Math.sin(al),F:[Math.sin(be)*k,c-Math.cos(be)*k,0]}});
 const NAME={point:'1つの点',line:'1本の直線',two:'交わる2直線',circle:'円',para:'放物線',ellipse:'楕円',hyper:'双曲線'};
 return {
 hint:'光る面のはしをつまむと、切り口が変わります',colors:['#ffe2a0','#ff6fb5','#8a6bff','#3aa0ff','#2de2c5'],glow:.85,still:5,
 params:[
  {k:'be',ja:'切る面のかたむき',tex:'\\beta',unit:'°',min:0,max:90,v:34,main:true,nice:[10,80]},
  {k:'al',ja:'円錐の開き（半頂角）',tex:'\\alpha',unit:'°',min:12,max:65,v:38,main:true,nice:[25,50]},
  {k:'d',ja:'頂点からのへだたり',tex:'d',min:-1,max:1,step:.01,v:.42,main:true,nice:[.2,.6]},
  {k:'n',ja:'漂う輪の数',min:0,max:60,v:32,main:true,nice:[18,48]},
  {k:'cone',ja:'円錐の糸',min:0,max:1,step:.05,v:.45,main:true},
  {k:'plane',ja:'切る面を見せる',type:'toggle',v:true,main:true},
  {k:'ball',ja:'焦点を決める球',type:'toggle',v:false,learn:true,fixed:true},
  {k:'drift',ja:'漂う速さ',min:0,max:3,step:.1,v:1,nice:[.4,1.8]},
  {k:'turn',ja:'見る向きをゆっくり回す',type:'toggle',v:true,fixed:true},
 ],
 presets:[
  {ja:'放物線の滝',p:{al:35,be:55,d:.25,n:44},colors:['#ffffff','#7cc8ff','#3a7bff','#5b3dff','#b6f5ff']},
  {ja:'双曲線の翼',p:{al:32,be:82,d:.3,n:50,plane:false},colors:['#ffd773','#ff8a3c','#ff4d3d','#ff5fa2','#fff1c9']},
  {ja:'土星',p:{al:58,be:16,d:.3,n:26,cone:.1,plane:false},colors:['#fff1c9','#e08b3a','#ffb347','#8fb7c9','#ffd773']},
  {ja:'焦点をさがす',p:{al:25,be:30,d:.4,n:0,ball:true,cone:.35},colors:['#ffffff','#2be0a8','#0fd4ff','#2b7bff','#ffe2a0']}],
 create(a){let sp=null,flow=0;const M=new THREE.Matrix4,ready=()=>{sp??=space(a,{fov:36,distance:5.1,yaw:.5,pitch:.28,min:2,max:9})};
  const cam=()=>{sp.place();sp.camera.updateMatrixWorld();M.multiplyMatrices(sp.camera.projectionMatrix,sp.camera.matrixWorldInverse)},proj=([x,y,z])=>{const e=M.elements,w=e[3]*x+e[7]*y+e[11]*z+e[15];return[(e[0]*x+e[4]*y+e[8]*z+e[12])/w*a.w,-(e[1]*x+e[5]*y+e[9]*z+e[13])/w*a.h,w]};
  const mid=(be,d)=>[-Math.sin(be)*d,Math.cos(be)*d,0],edge=(be,d,u,v)=>{const m=mid(be,d);return[m[0]+Math.cos(be)*u,m[1]+Math.sin(be)*u,v]};
  // 切り口を、描く高さに収まる部分ごとの折れ線にする
  const curve=(g,al,be,d,N)=>{let pen=false,last=0;g.beginPath();for(let i=0;i<=N;i++){const v=point(al,be,d,i/N*TAU+.003),ok=Math.abs(v[1])<=H&&(!pen||Math.sign(v[1])===last);if(ok){const q=proj(v);pen?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}last=Math.sign(v[1]);pen=ok||(Math.abs(v[1])<=H&&(g.moveTo(...proj(v).slice(0,2)),true))}g.stroke()};
  const seek=(x,y,lo,hi,f)=>{let b=lo,m=1e9;for(let i=0;i<=120;i++){const v=lo+(hi-lo)*i/120,q=proj(f(v)),d=Math.hypot(q[0]-x,q[1]-y);if(d<m){m=d;b=v}}return b};
  return {
  step(dt){ready();flow+=dt*.035*a.p.drift;if(a.p.turn)sp.turn(dt*.12);sp.step(a.real||dt)},
  down:(...v)=>sp?.down(...v),move:(...v)=>sp?.move(...v),up:(x,y,id)=>sp?.up(id),wheel:d=>sp?.wheel(d),
  handles(){ready();cam();const p=a.p,be=rad(p.be),e=proj(edge(be,p.d,1.05,0)),c=proj(mid(be,p.d));return[{id:'b',x:e[0],y:e[1],move:(x,y)=>a.set('be',Math.round(seek(x,y,0,90,v=>edge(rad(v),a.p.d,1.05,0))))},{id:'d',x:c[0],y:c[1],move:(x,y)=>a.set('d',seek(x,y,-1,1,v=>mid(rad(a.p.be),v)))}]},
  draw(g,t){ready();cam();const p=a.p,al=rad(a.e.al),be=rad(a.e.be),d=a.e.d,T=Math.tan(al),N=a.small?90:180;g.globalCompositeOperation='lighter';
   if(a.e.cone>.01){for(let i=0;i<56;i++){const f=i/56*TAU,A=proj([H*T*Math.cos(f),H,H*T*Math.sin(f)]),B=proj([-H*T*Math.cos(f),-H,-H*T*Math.sin(f)]),G=g.createLinearGradient(A[0],A[1],B[0],B[1]),near=clamp(1.2-(A[2]-sp.view.distance)*.45,.4,1.5);G.addColorStop(0,css(a.k(3),.32*a.e.cone*near));G.addColorStop(.5,css(a.k(2),.75*a.e.cone));G.addColorStop(1,css(a.k(3),.32*a.e.cone));g.strokeStyle=G;g.lineWidth=a.l*.8;g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke()}
    for(const h of[-H,H]){g.strokeStyle=css(a.k(3),.6*a.e.cone);g.lineWidth=a.l;curve(g,al,0,h,90)}}
   // 平行な面で切った輪。ゆっくり同じ向きへ移っていく
   const S=1.25;for(let i=0;i<p.n;i++){const u=mod(i/p.n+flow,1),D=(u*2-1)*S;if(Math.abs(D)<.004)continue;const w=Math.sin(PI*u),pu=.55+.45*Math.sin(u*14-t*.8),c=a.c(u*.9+.1);g.strokeStyle=css(c,(.25+.6*pu)*Math.sqrt(w)*clamp(38/p.n,.55,1));g.lineWidth=a.l*(1+.8*pu);curve(g,al,be,D,N)}
   if(p.plane){const L=1.05,q=[[-L,-L],[L,-L],[L,L],[-L,L]].map(v=>proj(edge(be,d,...v))),G=g.createLinearGradient(q[0][0],q[0][1],q[2][0],q[2][1]);G.addColorStop(0,css(a.k(4),.03));G.addColorStop(1,css(a.k(4),.17));g.fillStyle=G;g.beginPath();q.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath();g.fill();g.strokeStyle=css(a.k(4),.6);g.lineWidth=a.l;g.stroke()}
   if(p.ball)for(const b of balls(al,be,d)){if(!b||Math.abs(b.c)>4)continue;for(let i=1;i<9;i++){const h=Math.cos(i/9*PI),r=b.r*Math.sqrt(1-h*h);g.strokeStyle=css(a.k(1),.75);g.lineWidth=a.l*1.1;g.beginPath();for(let j=0;j<=40;j++){const f=j/40*TAU,q=proj([Math.cos(f)*r,b.c+h*b.r,Math.sin(f)*r]);j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}g.stroke()}const f=proj(b.F);glow([255,255,255])(g,f[0],f[1],.07,1)}
   if(Math.abs(d)>.004)for(const [m,o] of[[9,.1],[4,.25],[1.6,1]]){g.strokeStyle=css(blend(a.k(0),[255,255,255],m<2?.55:0),o);g.lineWidth=a.l*m;curve(g,al,be,d,N*2)}
   if(Math.abs(d)>.004)for(let i=0;i<3;i++){const v=point(al,be,d,t*.5+i*TAU/3);if(Math.abs(v[1])<=H){const q=proj(v);glow([255,255,255])(g,q[0],q[1],.06,.9)}}glow(a.k(2))(g,...proj([0,0,0]).slice(0,2),.09,.8)},
  guide(g,label){ready();cam();const p=a.p,al=rad(p.al),be=rad(p.be),A=proj([0,-H*1.05,0]),B=proj([0,H*1.05,0]);g.strokeStyle='rgba(255,255,255,.7)';g.setLineDash([6*a.g,5*a.g]);g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke();g.setLineDash([]);const O=proj([0,0,0]);label('V',O[0]-16*a.g,O[1],'O');if(Math.abs(p.d)>.004){let i=1;for(const b of p.be===0?[balls(al,be,p.d)[0]]:balls(al,be,p.d)){if(!b||Math.abs(b.F[1])>H*1.1)continue;const q=proj(b.F);g.fillStyle='#ffe2a0';g.beginPath();g.arc(q[0],q[1],4*a.g,0,TAU);g.fill();label('F'+i,q[0]+14*a.g,q[1]+14*a.g,p.be===0?'\\text{中心}':`F_${i}`,{color:'#ffe2a0'});i++}}const e=proj(edge(be,p.d,1.05,0));label('b',e[0]+24*a.g,e[1],'\\beta')},
  dispose(){sp?.dispose()}
 }},
 learn:{
  about:'いちばん明るい輪が、光る面での切り口です。まわりの輪は、同じかたむきの面で切ったものです。黄色い点が焦点です。',
  tex(p){const al=rad(p.al),be=rad(p.be),e=ecc(al,be),k=kind(p),o=[{note:'切り口の種類',tex:`\\text{${NAME[k]}}`}];if(['point','line','two'].includes(k))return[...o,{note:'切る面が頂点 O を通るので、二次曲線にはなりません（退化した場合）。',tex:'d=0'}];
   o.push({note:'離心率（円錐の開きと面のかたむきだけで決まる）',tex:`e=\\dfrac{\\sin\\beta}{\\cos\\alpha}=\\dfrac{\\sin ${p.be}^\\circ}{\\cos ${p.al}^\\circ}${k==='para'?'=1':eq(e,3)}`});if(k==='circle')return[...o,{note:'円の半径',tex:`r=|d|\\tan\\alpha\\fallingdotseq ${num(Math.abs(p.d)*Math.tan(al),3)}`}];
   if(k==='para')return[...o,{note:'焦点からの距離と、準線からの距離が等しい',tex:'y^2=4px\\quad(e=1)'}];const [u,v]=balls(al,be,p.d),c=Math.hypot(u.F[0]-v.F[0],u.F[1]-v.F[1])/2,A=c/e,B=Math.sqrt(Math.abs(A*A-c*c));return[...o,{note:'切る面の上で、中心を原点にした式',tex:`\\dfrac{x^2}{a^2}${e<1?'+':'-'}\\dfrac{y^2}{b^2}=1`},{note:'a と b',tex:`a\\fallingdotseq ${num(A,3)},\\quad b\\fallingdotseq ${num(B,3)}`},{note:'焦点',tex:`(\\pm c,\\,0),\\quad c=\\sqrt{a^2${e<1?'-':'+'}b^2}=ae\\fallingdotseq ${num(c,3)}`},{note:e<1?'2つの焦点からの距離の和が一定':'2つの焦点からの距離の差が一定',tex:e<1?`PF_1+PF_2=2a\\fallingdotseq ${num(2*A,3)}`:`|PF_1-PF_2|=2a\\fallingdotseq ${num(2*A,3)}`}]},
  table:p=>({head:['面のかたむき','離心率','切り口'],on:p.be===0?0:p.be<90-p.al?1:p.be===90-p.al?2:3,rows:[['$\\beta=0^\\circ$','$e=0$','円'],[`$\\beta<${90-p.al}^\\circ$`,'$0<e<1$','楕円'],[`$\\beta=${90-p.al}^\\circ$`,'$e=1$','放物線'],[`$\\beta>${90-p.al}^\\circ$`,'$e>1$','双曲線']]}),
  ask:['面を少しずつかたむけて、輪が閉じなくなる角度をさがしましょう。円錐の開きとどんな関係がありますか。','「焦点を決める球」を出すと、球と面はどこで接していますか。','$d=0$ にすると、切り口は何になりますか。かたむきによって変わりますか。'],
 },
 check(){const o=[];for(const [al,be,n] of[[35,20,'楕円'],[30,80,'双曲線']]){const A=rad(al),B=rad(be),d=.5,[u,v]=balls(A,B,d),D=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),e=ecc(A,B),c=D(u.F,v.F)/2,val=[.2,1.1,2.4].map(f=>{const P=point(A,B,d,f),x=D(P,u.F),y=D(P,v.F);return e<1?x+y:Math.abs(x-y)});o.push([n+'の焦点の性質',val.every(x=>Math.abs(x-2*c/e)<1e-9)]);const P=point(A,B,d,.7);o.push([n+'は円錐と面の上',Math.abs(Math.hypot(P[0],P[2])-Math.abs(P[1])*Math.tan(A))<1e-9&&Math.abs(-P[0]*Math.sin(B)+P[1]*Math.cos(B)-d)<1e-9])}return[...o,['放物線の離心率',Math.abs(ecc(rad(35),rad(55))-1)<1e-9],['円の判定',kind({al:30,be:0,d:.4})==='circle'],['退化',kind({al:30,be:80,d:0})==='two']]}
}};
