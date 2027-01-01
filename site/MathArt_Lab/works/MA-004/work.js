// かげのパレード：箱・ボール・つつを積んだ行進に、3色の光を当てる。かげは光から物を通ってかべに届く線で計算する
export default ({THREE,space,TAU,PI,clamp,mix,mod,css,blend,glow,noise})=>{
 const WALL=-1.15,D={box:[.44,.5,.26],ball:[.5,.5,.5],tube:[.36,.5,.36],cone:[.46,.5,.46]};
 const ring=(r,y,n=22)=>Array.from({length:n},(_,i)=>[Math.cos(i/n*TAU)*r,y,Math.sin(i/n*TAU)*r]);
 const pts={box:[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>[x*.22,y*.25,z*.13]))),tube:[...ring(.18,.25),...ring(.18,-.25)],cone:[...ring(.23,-.25),[0,.25,0]]};
 // 光 L から見て、球（中心 c・半径 r）のふちになる円
 const rim=(L,c,r,n=30)=>{const v=[c[0]-L[0],c[1]-L[1],c[2]-L[2]],d=Math.hypot(...v),u=v.map(x=>x/d),h=r*r/d,R=Math.sqrt(Math.max(0,r*r-h*h)),e=Math.abs(u[1])<.9?[0,1,0]:[1,0,0],p=[u[1]*e[2]-u[2]*e[1],u[2]*e[0]-u[0]*e[2],u[0]*e[1]-u[1]*e[0]],m=Math.hypot(...p),s=p.map(x=>x/m),q=[u[1]*s[2]-u[2]*s[1],u[2]*s[0]-u[0]*s[2],u[0]*s[1]-u[1]*s[0]];return Array.from({length:n},(_,i)=>{const a=i/n*TAU;return[0,1,2].map(k=>c[k]-u[k]*h+R*(s[k]*Math.cos(a)+q[k]*Math.sin(a)))})};
 // 光 L から点 P を通る線が、かべ（z=WALL）に当たる所
 const cast=(L,P)=>{const k=(WALL-L[2])/(P[2]-L[2]);return[L[0]+(P[0]-L[0])*k,L[1]+(P[1]-L[1])*k]};
 const hull=l=>{l=l.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const f=l=>{const o=[];for(const p of l){while(o.length>1&&(o[o.length-1][0]-o[o.length-2][0])*(p[1]-o[o.length-2][1])-(o[o.length-1][1]-o[o.length-2][1])*(p[0]-o[o.length-2][0])<=0)o.pop();o.push(p)}o.pop();return o};return[...f(l),...f(l.reverse())]};
 const opts=[['mix','いろいろ'],['box','はこ'],['ball','ボール'],['tube','つつ'],['cone','とんがり']],see={box:['しかく','しかく','しかく'],ball:['まる','まる','まる'],tube:['しかく','しかく','まる'],cone:['さんかく','さんかく','まる']};
 return {
 hint:'ゆびで うごかすと パレードが うごき、ひかりの まるを ひっぱると かげが かわります',colors:['#ff4f7a','#2fd6a0','#4a6bff'],glow:.3,still:5,
 params:[
  {k:'n',ja:'あるく なかま',min:1,max:9,v:5,unit:'にん',main:true,nice:[3,8]},
  {k:'head',ja:'あたまの かたち',type:'pick',opts,v:'mix',main:true},
  {k:'body',ja:'からだの かたち',type:'pick',opts,v:'mix',main:true},
  {k:'face',ja:'かたちの むき',type:'pick',opts:[['spin','くるくる'],['front','まえ'],['side','よこ'],['top','うえ']],v:'spin',main:true},
  {k:'x',ja:'左と 右',min:-1.5,max:1.5,step:.01,v:0,main:true,nice:[-.2,.2]},
  {k:'y',ja:'上と 下',min:-.6,max:.6,step:.01,v:0,main:true,nice:[-.15,.15]},
  {k:'lx',ja:'ひかりの 左右',min:-1.6,max:1.6,step:.01,v:-.25,main:true,nice:[-1,1]},
  {k:'ly',ja:'ひかりの 上下',min:-1,max:1.2,step:.01,v:-.25,main:true,nice:[-.6,.7]},
  {k:'wide',ja:'3つの ひかりの あいだ',min:0,max:1.2,step:.01,v:.62,nice:[.15,.8]},
  {k:'near',ja:'ひかりの ちかさ',min:0,max:1,step:.01,v:.35,nice:[.1,.6]},
  {k:'walk',ja:'あるく はやさ',min:-2,max:2,step:.1,v:.7,nice:[.4,1.4]},
  {k:'solid',ja:'ほんものの かたちも 見せる',type:'toggle',v:true},
 ],
 presets:[
  {ja:'まるい なかま',p:{head:'ball',body:'ball',n:6,wide:.6},colors:['#ffb02e','#ff4fa0','#3a8bff']},
  {ja:'つつの たい',p:{head:'tube',body:'tube',n:8,face:'top',wide:.3,solid:false},colors:['#23e0d0','#7a5cff','#ff7a5c']},
  {ja:'大きな かげ',p:{n:3,near:.8,ly:-.7,wide:.8},colors:['#ff3d5a','#2fe08a','#3f6bff']},
  {ja:'夕やけの まち',p:{head:'cone',body:'box',n:7,wide:.2,lx:-1},colors:['#ff5a3c','#ffb347','#7a3cff']},
  {ja:'かげだけの ぶたい',p:{n:6,solid:false,wide:.95,near:.5},colors:['#8a6bff','#2de2c5','#ff6fb5']}],
 create(a){const pill=(g,x,y,w,h=13)=>{g.fillStyle='rgba(0,0,0,.72)';g.beginPath();g.roundRect(x-w*a.g,y-h*a.g,2*w*a.g,2*h*a.g,h*a.g);g.fill()};let sp=null,walk=0,turn=0,M=[],held=null;const cv=document.createElement('canvas'),c=cv.getContext('2d'),v=new THREE.Vector3,kinds=['ball','box','tube','cone'];
  const G={box:new THREE.BoxGeometry(...D.box),ball:new THREE.SphereGeometry(.25,28,18),tube:new THREE.CylinderGeometry(.18,.18,.5,28),cone:new THREE.ConeGeometry(.23,.5,28)},bulbs=[];
  const init=()=>{sp=space(a,{fov:36,distance:4.2,orbit:false});sp.scene.add(new THREE.AmbientLight(0xffffff,.12));for(let i=0;i<3;i++){const l=new THREE.PointLight(0xffffff,2.6,0,1.2);sp.scene.add(l);bulbs.push(l)}for(let i=0;i<36;i++){const m=new THREE.Mesh(G.box,new THREE.MeshStandardMaterial({color:0xf4f0ff,roughness:.55}));sp.scene.add(m);M.push(m)}};
  const lights=()=>{const e=a.e,z=mix(3,1.05,e.near);return[0,1,2].map(i=>{const q=i/3*TAU-PI/2;return[e.lx+Math.cos(q)*e.wide*.6,-e.ly+Math.sin(q+PI)*e.wide*.34,z]})};
  const view=()=>{const half=Math.tan(18*PI/180)*4.2;return[half*(a.w>=1?a.w/a.h:1),half*(a.w>=1?1:a.h/a.w)]};
  // 行進する人たちの部品：[形, 中心, 大きさ, 回転]
  const troupe=t=>{const p=a.p,o=[],[W]=view(),span=2*W+1.2,H=1;for(let i=0;i<p.n;i++){const x=mod(i*span/p.n+walk*.32+span/2,span)-span/2+a.e.x,s=1+.16*Math.sin(i*2.7),st=walk*4+i*1.9,b=Math.abs(Math.sin(st))*.035,Y=-a.e.y-.42+b,face=p.face,r=face==='spin'?[0,turn+i*1.1,0]:face==='side'?[0,PI/2,0]:face==='top'?[PI/2,0,0]:[0,0,0],kb=p.body==='mix'?kinds[(i*3+1)%4]:p.body,kh=p.head==='mix'?kinds[(i*3)%4]:p.head;
    for(const q of[-1,1])o.push(['tube',[x+q*.11*s,Y-.2*s+Math.max(0,Math.sin(st+q*PI/2))*.05,Math.cos(st+q*PI/2)*.07],.42*s,[0,0,0],i]);
    const bh=1.15*s,hh=.86*s,by=Y-.1*s+.25*bh;o.push([kb,[x,by,0],bh,r,i]);const top=by+.25*bh*(face==='top'&&kb!=='ball'?{box:.52,tube:.72,cone:.92}[kb]:1);o.push([kh,[x,top+.25*hh*(face==='top'&&kh!=='ball'?{box:.52,tube:.72,cone:.92}[kh]:1),0],hh,face==='spin'?[0,-turn*1.3+i,.12*Math.sin(st)]:r,i])}return o};
  const E=new THREE.Euler,xy=(x,y)=>{const q=sp.at(x,y,WALL);return[q[0],q[1]]};
  return {
  step(dt){walk+=dt*a.p.walk;turn+=dt*.6},
  handles(){const [W,H]=view(),k=a.h/H,z=1;return[{id:'l',x:a.e.lx*k*.8,y:a.e.ly*k*.8,move(x,y){a.set('lx',x/k/.8);a.set('ly',y/k/.8)}}]},
  down(x,y){held=[x,y]},move(x,y){if(!held)return;const k=view()[1]/a.h;const dx=(x-held[0])*k,dy=(y-held[1])*k;held=[x,y];a.set('x',a.p.x+dx);a.set('y',a.p.y+dy)},up(){held=null},
  draw(g,t){if(!sp)init();sp.place();sp.camera.updateMatrixWorld();const T=troupe(t),L=lights(),f=.6,W=Math.max(2,Math.round(a.px[0]*f)),H=Math.max(2,Math.round(a.px[1]*f));if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const s=W/(2*a.w);
   g.globalCompositeOperation='lighter';
   L.forEach((l,i)=>{const col=a.k(i);c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='copy';c.fillStyle='rgba(0,0,0,0)';c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';c.setTransform(s,0,0,s,W/2,H/2);const o=xy(l[0],l[1]),R=2.1,gr=c.createRadialGradient(...o,0,...o,R);gr.addColorStop(0,css(blend(col,[255,255,255],.1),.5));gr.addColorStop(.22,css(col,.44));gr.addColorStop(.55,css(col,.24));gr.addColorStop(1,css(col,.02));c.fillStyle=gr;c.fillRect(-a.w,-a.h,2*a.w,2*a.h);
    c.globalCompositeOperation='destination-out';c.fillStyle='#000';for(const j of[-1,0,1]){const q=[l[0]+j*.022,l[1]+j*.012,l[2]];c.globalAlpha=j?.42:.6;c.beginPath();for(const [k,m,z,r] of T){let P;if(k==='ball')P=rim(q,m,.25*z);else{E.set(...r);P=pts[k].map(u=>{v.set(...u).multiplyScalar(z).applyEuler(E);return[v.x+m[0],v.y+m[1],v.z+m[2]]})}const h=hull(P.map(u=>cast(q,u)));h.forEach((u,n)=>{const e=xy(...u);n?c.lineTo(...e):c.moveTo(...e)});c.closePath()}c.fill()}c.globalAlpha=1;c.globalCompositeOperation='source-over';g.drawImage(cv,-a.w,-a.h,2*a.w,2*a.h)});
   // 幕のひだ
   g.globalCompositeOperation='source-over';for(let x=-a.w-.05;x<a.w;x+=.11){const b=.13+.07*Math.sin(x*9+.4*Math.sin(t*.4+x*2)),G2=g.createLinearGradient(x,0,x+.11,0);G2.addColorStop(0,`rgba(0,0,0,${b})`);G2.addColorStop(.5,'rgba(0,0,0,0)');G2.addColorStop(1,`rgba(0,0,0,${b})`);g.fillStyle=G2;g.fillRect(x,-a.h,.11,2*a.h)}
   if(a.p.solid){bulbs.forEach((b,i)=>{b.position.set(...L[i]);const q=a.k(i);b.color.setRGB(q[0]/255,q[1]/255,q[2]/255,THREE.SRGBColorSpace)});M.forEach((m,i)=>{const q=T[i];m.visible=!!q;if(!q)return;m.geometry=G[q[0]];m.position.set(...q[1]);m.scale.setScalar(q[2]);m.rotation.set(...q[3])});sp.render(g)}
   g.globalCompositeOperation='lighter';},
  guide(g,label){if(!sp)return;const T=troupe(a.t),L=lights()[0];g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=a.g;for(const [k,m,z,,i] of T.filter((_,j)=>j%4===3)){if(Math.abs(m[0])>view()[0]*.95)continue;const A=sp.at(...m),B=xy(...cast(L,m));g.setLineDash([5*a.g,5*a.g]);g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(...B);g.stroke();g.setLineDash([]);const n=opts.find(o=>o[0]===k)[1];pill(g,A[0],A[1]-.02,n.length*7+6);label('h'+i,A[0],A[1]-.02,`\\text{${n}}`,{size:.85});if(Math.abs(B[0])<a.w)pill(g,B[0],B[1]-.16,20),label('s'+i,B[0],B[1]-.16,'\\text{かげ}',{size:.75,color:'#ffd27a'})}},
  dispose(){sp?.dispose();Object.values(G).forEach(x=>x.dispose())}
 }},
 learn:{
  about:'おなじ かたちでも、見る むきを かえると、かげの かたちが かわります。',
  tex(p){const n={spin:'くるくる',front:'まえ',side:'よこ',top:'うえ'}[p.face],i={spin:0,front:0,side:1,top:2}[p.face];return p.face==='spin'?[{note:'「かたちの むき」を まえ・よこ・うえに して、かげを くらべよう。'}]:[{note:`${n}から ひかりを あてた とき`,tex:['box','ball','tube','cone'].map(k=>`\\text{${opts.find(o=>o[0]===k)[1]}}\\to\\text{${see[k][i]}}`).reduce((o,s,j)=>o+(j%2?'\\quad ':j?'\\\\':'')+s,'\\begin{gathered}')+'\\end{gathered}'}]},
  table:()=>({head:['かたち','まえから','よこから','うえから'],rows:['box','ball','tube','cone'].map(k=>[opts.find(o=>o[0]===k)[1],...see[k]])}),
  ask:['どこから 見ても まるい かげに なる かたちは どれ？','つつの かげを まるに するには、どの むきに すれば いい？','ひかりを 左に うごかすと、かげは 左と 右の どちらへ うごく？']
 },
 check(){const L=[.3,-.2,2.4],w=cast(L,[.1,.2,0]),k=(WALL-L[2])/(0-L[2]);const R=rim(L,[.4,.1,0],.3);return[['光・物・かげは一直線',Math.abs((w[0]-L[0])/(.1-L[0])-k)<1e-9&&Math.abs((w[1]-L[1])/(.2-L[1])-k)<1e-9],['球のふちは半径の上にあり、光の線に接する',R.every(q=>Math.abs(Math.hypot(q[0]-.4,q[1]-.1,q[2])-.3)<1e-9&&Math.abs((q[0]-.4)*(q[0]-L[0])+(q[1]-.1)*(q[1]-L[1])+q[2]*(q[2]-L[2]))<1e-9)],['つつを上から見るとまる',hull(pts.tube.map(q=>[q[0],q[2]])).every(q=>Math.abs(Math.hypot(...q)-.18)<1e-9)]]}
}};
