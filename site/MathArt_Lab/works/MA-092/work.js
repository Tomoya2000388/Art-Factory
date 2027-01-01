// 速度の彫刻：点の動いた跡を管にする。太さは速さ、色は加速度の大きさ
export default ({THREE,space,TAU,PI,clamp,mix,num,coef,css,glow,smooth})=>{
 // 時刻 t の位置・速度・加速度（すべて式で計算する）
 const R=(p,t)=>{const {a,b,A,c}=p,C=Math.cos(a*t),S=Math.sin(a*t);if(p.f==='trig')return[[A*C,.9*Math.sin(b*t),A*S],[-A*a*S,.9*b*Math.cos(b*t),A*a*C],[-A*a*a*C,-.9*b*b*Math.sin(b*t),-A*a*a*S]];
  if(p.f==='exp'){const e=Math.exp(-c*t),k=A*1.4*e;return[[k*C,1-2*e,k*S],[k*(-c*C-a*S),2*c*e,k*(-c*S+a*C)],[k*((c*c-a*a)*C+2*a*c*S),-2*c*c*e,k*((c*c-a*a)*S-2*a*c*C)]]}
  const u=1+c*t,g=A*.6*Math.log(u),g1=A*.6*c/u,g2=-A*.6*c*c/u/u,y=2.2/p.T;return[[g*C,y*t-1.1,g*S],[g1*C-a*g*S,y,g1*S+a*g*C],[(g2-a*a*g)*C-2*a*g1*S,0,(g2-a*a*g)*S+2*a*g1*C]]};
 const len=v=>Math.hypot(...v);
 return {
 hint:'なぞると回ります。2本の指で近づきます',colors:['#2b7bff','#2de2c5','#ffe2a0','#ff7a5c','#ff4fa0'],glow:.7,still:7,
 params:[
  {k:'f',ja:'動き方',type:'pick',opts:[['trig','三角関数'],['exp','指数関数'],['log','対数関数']],v:'trig',main:true},
  {k:'a',ja:'回る速さ',tex:'a',min:.5,max:6,step:.1,v:2,main:true,nice:[1,4]},
  {k:'b',ja:'上下の速さ',tex:'b',min:.5,max:8,step:.1,v:3,main:true,if:p=>p.f==='trig',nice:[1,6]},
  {k:'c',ja:'変わり方の速さ',tex:'c',min:.05,max:1.5,step:.05,v:.25,main:true,if:p=>p.f!=='trig',nice:[.12,.6]},
  {k:'A',ja:'広がり',tex:'A',min:.3,max:1.5,step:.05,v:1,main:true,nice:[.7,1.3]},
  {k:'T',ja:'動く時間',tex:'T',unit:'秒',min:1,max:20,step:.1,v:6.3,main:true,nice:[5,12]},
  {k:'m',ja:'回して重ねる数',min:1,max:8,v:2,main:true,nice:[1,6]},
  {k:'show',ja:'矢印',type:'pick',opts:[['none','なし'],['v','速度'],['a','加速度'],['both','両方']],v:'none',main:true,fixed:true},
  {k:'thick',ja:'管の太さ',min:.2,max:3,step:.05,v:1,main:true,nice:[.6,1.8]},
  {k:'shape',ja:'太さで表すもの',type:'pick',opts:[['speed','速さ'],['same','一定']],v:'speed',learn:true,fixed:true},
  {k:'spin',ja:'ゆっくり回す',type:'toggle',v:true},
 ],
 presets:[
  {ja:'しずむうず',p:{f:'exp',a:4,c:.2,T:14,m:2,thick:.9},colors:['#5b3dff','#3aa0ff','#2be0a8','#b6f5ff','#ffffff']},
  {ja:'ひらく貝がら',p:{f:'log',a:3.2,c:.6,T:14,m:2,A:1,thick:.9},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#fff1c9']},
  {ja:'結び目',p:{a:2,b:5,T:6.3,m:3,thick:.7},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'ひとつの輪',p:{a:1,b:2,T:6.3,m:1,thick:2.6,A:1.2},colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a']}],
 create(a){let sp=null,mesh=[],geo=null,mat=null,key='',scale=1,vmax=1,amax=1,spin=0;
  const V=`attribute float s;attribute vec3 tint;varying vec3 n,e,k;varying float u;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-q.xyz);k=tint;u=s;gl_Position=projectionMatrix*q;}`;
  const Fs=`precision highp float;varying vec3 n,e,k;varying float u;uniform float head;void main(){float d=abs(dot(normalize(n),normalize(e)));float rim=pow(1.-d,2.2);float l=.5+.5*dot(normalize(n),normalize(vec3(.4,.8,.5)));float r=fract(head-u);float comet=exp(-r*9.);vec3 k2=k*k;vec3 c=k2*(.1+.5*l*l)+mix(k2,vec3(1.),.12)*rim*.7;c+=mix(k,vec3(1.),.35)*(comet*.32+pow(d,30.)*.14);gl_FragColor=vec4(c,1.);}`;
  const build=()=>{const p={...a.p,...a.e,f:a.p.f,m:a.p.m},k=JSON.stringify([p.f,p.a,p.b,p.c,p.A,p.T,p.thick,p.shape,p.m,[0,1,2,3,4].map(i=>a.k(i).join())]);if(k===key)return;key=k;sp??=space(a,{fov:38,distance:4.3,yaw:.5,pitch:.42,min:2,max:9});
   const N=a.small?260:520,Q=10,pt=[],P=[];let r=0;vmax=amax=1e-6;for(let i=0;i<=N;i++){const t=p.T*i/N,q=R(p,t);pt.push(q);vmax=Math.max(vmax,len(q[1]));amax=Math.max(amax,len(q[2]));r=Math.max(r,len(q[0]))}scale=Math.min(1,1.2/r);
   const pos=new Float32Array((N+1)*(Q+1)*3),nor=new Float32Array(pos.length),tint=new Float32Array(pos.length),s=new Float32Array((N+1)*(Q+1)),ix=[];const T=new THREE.Vector3,U=new THREE.Vector3(0,1,0),W=new THREE.Vector3;
   pt.forEach(([x,v,ac],i)=>{T.set(...v).normalize();U.addScaledVector(T,-U.dot(T));if(U.lengthSq()<1e-6)U.set(1,.3,.2).addScaledVector(T,-U.dot(T));U.normalize();W.crossVectors(T,U);const f=p.shape==='speed'?len(v)/vmax:.6,w=.1*p.thick*(.12+.88*f)*Math.sqrt(smooth(0,.02,Math.min(i,N-i)/N)+.0001),C=a.line(len(ac)/amax);for(let j=0;j<=Q;j++){const q=j/Q*TAU,c=Math.cos(q),d=Math.sin(q),o=(i*(Q+1)+j)*3;for(const [m,h] of[[0,'x'],[1,'y'],[2,'z']]){const n=U[h]*c+W[h]*d;nor[o+m]=n;pos[o+m]=(x[m]+n*w)*scale;tint[o+m]=C[m]/255}s[o/3]=i/N;if(i<N&&j<Q){const z=o/3;ix.push(z,z+Q+1,z+1,z+1,z+Q+1,z+Q+2)}}});
   for(const m of mesh)sp.scene.remove(m);geo?.dispose();geo=new THREE.BufferGeometry;geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('tint',new THREE.BufferAttribute(tint,3));geo.setAttribute('s',new THREE.BufferAttribute(s,1));geo.setIndex(ix);mat??=new THREE.ShaderMaterial({vertexShader:V,fragmentShader:Fs,uniforms:{head:{value:0}},side:THREE.DoubleSide});mesh=Array.from({length:p.m},(_,i)=>{const m=new THREE.Mesh(geo,mat);m.userData.q=i/p.m*TAU;sp.scene.add(m);return m});
   // 回した時に元の曲線とぴったり重なる分は、二重に描かない
   const cv=pt.map(q=>q[0]);for(const m of mesh.slice(1)){const c=Math.cos(m.userData.q),d=Math.sin(m.userData.q);m.visible=![.1,.3,.55,.8].every(f=>{const [x,y,z]=cv[Math.round(f*N)],X=x*c+z*d,Z=z*c-x*d;return cv.some(q=>Math.hypot(q[0]-X,q[1]-y,q[2]-Z)<.045)})}};
  const head=()=>(a.t/a.p.T*.6)%1,where=(i,v)=>{const q=(mesh[i]?.rotation.y)||0,c=Math.cos(q),s=Math.sin(q);return sp.at((v[0]*c+v[2]*s)*scale,v[1]*scale,(-v[0]*s+v[2]*c)*scale)};
  const arrow=(g,A,B,c,w)=>{const d=Math.atan2(B[1]-A[1],B[0]-A[0]),l=Math.hypot(B[0]-A[0],B[1]-A[1]);g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);if(l>.02)for(const s of[-1,1]){g.moveTo(B[0],B[1]);g.lineTo(B[0]-Math.cos(d+s*.45)*Math.min(.06,l*.4),B[1]-Math.sin(d+s*.45)*Math.min(.06,l*.4))}g.stroke()};
  const tips=()=>{const p=a.p,t=head()*p.T,[x,v,c]=R(p,t);return{t,x,v,c,V:x.map((n,i)=>n+v[i]/vmax*.75/scale),C:x.map((n,i)=>n+c[i]/amax*.75/scale)}};
  return {
  down:(...v)=>sp?.down(...v),move:(...v)=>sp?.move(...v),up:(x,y,id)=>sp?.up(id),wheel:d=>sp?.wheel(d),
  step(dt){if(a.p.spin)spin+=dt*.16;sp?.step(a.real||dt)},
  draw(g,t){build();mat.uniforms.head.value=head();for(const m of mesh)m.rotation.y=m.userData.q+spin;sp.render(g);g.globalCompositeOperation='lighter';const q=tips();for(let i=0;i<mesh.length;i++){if(!mesh[i].visible)continue;const P=where(i,q.x);glow([255,255,255])(g,P[0],P[1],.09,.95);const s=a.p.show;if(s==='v'||s==='both')arrow(g,P,where(i,q.V),css([255,255,255],.95),a.l*2.6);if(s==='a'||s==='both')arrow(g,P,where(i,q.C),css(a.k(3),1),a.l*2.6)}},
  guide(g,label){if(!mesh.length)return;const q=tips(),P=where(0,q.x),V=where(0,q.V),C=where(0,q.C);arrow(g,P,V,'#fff',2.4*a.g);g.setLineDash([5*a.g,4*a.g]);arrow(g,P,C,css(a.k(3)),2.4*a.g);g.setLineDash([]);const o=(A,B)=>{const l=Math.hypot(B[0]-A[0],B[1]-A[1])||1;return[B[0]+(B[0]-A[0])/l*14*a.g,B[1]+(B[1]-A[1])/l*14*a.g]};label('v',...o(P,V),'\\vec v');label('a',...o(P,C),'\\vec\\alpha',{color:css(a.k(3))});label('P',P[0]-14*a.g,P[1]+14*a.g,'P')},
  facts(){const t=head()*a.p.T;return{t,q:R(a.p,t)}},
  dispose(){sp?.dispose();mat?.dispose()}
 }},
 learn:{live:true,
  about:'点 P の座標 $(x,y,z)$ が、時刻 $t$ の関数です。$y$ が上下です。管の太さは速さ $|\\vec v|$、色は加速度の大きさ $|\\vec\\alpha|$（小さい方が最初の色）を表します。実線の矢印が速度、破線の矢印が加速度です。',
  tex(p,f){const A=coef(p.A),a=coef(p.a),b=coef(p.b),c=coef(p.c),o=[];if(p.f==='trig')o.push({note:'位置',tex:`\\begin{cases}x=${A}\\cos ${a}t\\\\y=0.9\\sin ${b}t\\\\z=${A}\\sin ${a}t\\end{cases}`},{note:'位置を t で微分すると、速度',tex:`\\begin{cases}x'=-${num(p.A*p.a)}\\sin ${a}t\\\\y'=${num(.9*p.b)}\\cos ${b}t\\\\z'=${num(p.A*p.a)}\\cos ${a}t\\end{cases}`},{note:'速度を t で微分すると、加速度',tex:`\\begin{cases}x''=-${num(p.A*p.a*p.a)}\\cos ${a}t\\\\y''=-${num(.9*p.b*p.b)}\\sin ${b}t\\\\z''=-${num(p.A*p.a*p.a)}\\sin ${a}t\\end{cases}`});
   else if(p.f==='exp'){const k=coef(p.A*1.4);o.push({note:'位置',tex:`\\begin{cases}x=${k}e^{-${c}t}\\cos ${a}t\\\\y=1-2e^{-${c}t}\\\\z=${k}e^{-${c}t}\\sin ${a}t\\end{cases}`},{note:'速度（x は積の微分、y は合成関数の微分）',tex:`\\begin{cases}x'=-${k}e^{-${c}t}(${c}\\cos ${a}t+${a}\\sin ${a}t)\\\\y'=${coef(2*p.c)}e^{-${c}t}\\end{cases}`},{note:'y の加速度',tex:`y''=-${coef(2*p.c*p.c,3)}e^{-${c}t}`})}
   else{const k=coef(p.A*.6);o.push({note:'位置',tex:`\\begin{cases}x=${k}\\log(1+${c}t)\\cos ${a}t\\\\y=${num(2.2/p.T,3)}\\,t-1.1\\\\z=${k}\\log(1+${c}t)\\sin ${a}t\\end{cases}`},{note:'軸からの距離と、その変化の速さ',tex:`r=${k}\\log(1+${c}t),\\quad r'=\\dfrac{${num(p.A*.6*p.c,3)}}{1+${c}t}`},{note:'y の速度と加速度',tex:`y'=${num(2.2/p.T,3)},\\quad y''=0`})}
   if(f.q){const v=x=>`(${x.map(n=>num(n)).join(',\\,')})`;o.push({note:`いま t ≒ ${num(f.t)} の値`,tex:`\\begin{aligned}\\vec v&\\fallingdotseq ${v(f.q[1])}\\\\|\\vec v|&\\fallingdotseq ${num(len(f.q[1]))}\\\\\\vec\\alpha&\\fallingdotseq ${v(f.q[2])}\\\\|\\vec\\alpha|&\\fallingdotseq ${num(len(f.q[2]))}\\end{aligned}`})}return o},
  table:p=>({head:['$t$','速さ $|\\vec v|$','$|\\vec\\alpha|$'],rows:[0,1,2,3,4,5].map(i=>{const t=p.T*i/5,q=R(p,t);return[num(t),num(len(q[1])),num(len(q[2]))]})}),
  ask:['「指数関数」では、時間がたつと管が細くなります。式のどの部分のためですか。','$a$ を2倍にすると、横の動きの速度と加速度はそれぞれ何倍になりますか。','円の動きだけにすると（$b$ を小さく）、速度と加速度の矢印はどんな角度になりますか。'],
 },
 check(){const o=[],h=1e-5;for(const f of['trig','exp','log']){const p={f,a:2.1,b:3,c:.4,A:1.1,T:8};let v=true,w=true;for(const t of[.3,1.7,4.4])for(let i=0;i<3;i++){v&&=Math.abs((R(p,t+h)[0][i]-R(p,t-h)[0][i])/2/h-R(p,t)[1][i])<1e-6;w&&=Math.abs((R(p,t+h)[1][i]-R(p,t-h)[1][i])/2/h-R(p,t)[2][i])<1e-5}o.push([f+' 速度は位置の微分',v],[f+' 加速度は速度の微分',w])}return o}
}};
