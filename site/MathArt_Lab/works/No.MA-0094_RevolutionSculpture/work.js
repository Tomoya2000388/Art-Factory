// 回転する積分彫刻：曲線を軸のまわりに回してガラスの立体を作り、輪切りの円柱で体積をはかる
export default ({THREE,space,TAU,PI,clamp,mix,num,eq,css,glow,blend})=>{
 // f：関数、d：導関数、g：逆関数（y軸のまわりに回す時に使う）
 const E={
  root:{ja:'$\\sqrt{x}$',f:x=>Math.sqrt(x),d:x=>.5/Math.sqrt(Math.max(x,1e-12)),g:y=>y*y,t:'\\sqrt{x}',t2:'x',ti:'y^2',ti2:'y^4'},
  para:{ja:'$\\frac{x^2}{4}$',f:x=>x*x/4,d:x=>x/2,g:y=>2*Math.sqrt(Math.max(0,y)),t:'\\dfrac{x^2}{4}',t2:'\\dfrac{x^4}{16}',ti:'2\\sqrt y',ti2:'4y'},
  exp:{ja:'$2e^{-x/2}$',f:x=>2*Math.exp(-x/2),d:x=>-Math.exp(-x/2),g:y=>-2*Math.log(y/2),t:'2e^{-\\frac x2}',t2:'4e^{-x}',ti:'-2\\log\\dfrac y2',ti2:'4\\left(\\log\\dfrac y2\\right)^2'},
  wave:{ja:'$1.2+0.7\\sin 2x$',f:x=>1.2+.7*Math.sin(2*x),d:x=>1.4*Math.cos(2*x),t:'1.2+0.7\\sin 2x',t2:'(1.2+0.7\\sin 2x)^2'},
  half:{ja:'$\\sqrt{4-(x-2)^2}$',f:x=>Math.sqrt(Math.max(0,4-(x-2)**2)),d:x=>-(x-2)/Math.sqrt(Math.max(1e-9,4-(x-2)**2)),t:'\\sqrt{4-(x-2)^2}',t2:'\\{4-(x-2)^2\\}'}};
 const simp=(f,a,b,n=600)=>{const h=(b-a)/n;let s=0;for(let i=0;i<n;i++)s+=h/6*(f(a+i*h)+4*f(a+(i+.5)*h)+f(a+(i+1)*h));return s};
 const span=p=>{const e=E[p.f];if(p.axis==='x')return[p.a,p.b];const u=e.f(p.a),v=e.f(p.b);return[Math.min(u,v),Math.max(u,v)]};
 const radius=p=>p.axis==='x'?E[p.f].f:E[p.f].g;
 const volume=p=>{const [a,b]=span(p),r=radius(p);return PI*simp(t=>r(t)**2,a,b)};
 const discs=(p,n)=>{const [a,b]=span(p),r=radius(p),h=(b-a)/n;return Array.from({length:n},(_,i)=>({r:Math.max(0,r(a+(i+.5)*h)),y:a+i*h,h}))};
 const stack=(p,n)=>discs(p,n).reduce((s,d)=>s+PI*d.r*d.r*d.h,0);
 // 曲線の長さ：端で傾きが無限大になる式もあるので、細かい折れ線で求める
 const chord=(p,n)=>{const f=E[p.f].f;let s=0;for(let i=0;i<n;i++){const x=p.a+(p.b-p.a)*i/n,y=p.a+(p.b-p.a)*(i+1)/n;s+=Math.hypot(y-x,f(y)-f(x))}return s};
 return {
 hint:'なぞると回ります。2本の指で近づきます',colors:['#3aa0ff','#2de2c5','#ffe2a0','#ff6fb5','#8a6bff'],glow:.7,still:5,
 params:[
  {k:'f',ja:'関数',type:'pick',opts:Object.entries(E).map(([k,v])=>[k,v.ja]),v:'wave',main:true},
  {k:'axis',ja:'回転の軸',type:'pick',opts:[['x','x軸'],['y','y軸']],v:'x',main:true,if:p=>!!E[p.f].g},
  {k:'a',ja:'区間のはじまり',tex:'a',min:0,max:3.5,step:.1,v:0,main:true,nice:[0,1]},
  {k:'b',ja:'区間のおわり',tex:'b',min:.5,max:4,step:.1,v:4,main:true,nice:[3,4]},
  {k:'n',ja:'輪切りの数',tex:'n',min:2,max:80,v:26,main:true,nice:[14,50]},
  {k:'look',ja:'見え方',type:'pick',opts:[['glass','ガラス'],['disc','円柱の重なり'],['wire','光の糸']],v:'glass',main:true},
  {k:'mer',ja:'たての光の糸',min:0,max:60,v:24,nice:[12,40]},
  {k:'gap',ja:'輪切りを離す',min:0,max:1,step:.05,v:0,main:true,if:p=>p.look==='disc',nice:[0,.6]},
  {k:'glass',ja:'ガラスの明るさ',min:0,max:1.5,step:.05,v:.8,nice:[.5,1.1]},
  {k:'spin',ja:'回る速さ',min:0,max:3,step:.1,v:1,nice:[.5,1.6]},
 ],
 fix(p){if(!E[p.f].g)p.axis='x';if(p.b<p.a+.5)p.b=Math.min(4,p.a+.5);if(p.a>p.b-.5)p.a=p.b-.5},
 presets:[
  {ja:'光の杯',p:{f:'para',axis:'y',a:0,b:4,n:20,mer:36},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'輪切りの球',p:{f:'half',look:'disc',n:18,gap:.35,mer:0},colors:['#0a5cff','#0fd4ff','#b6f5ff','#2be0a8','#5b5bff']},
  {ja:'糸のらっぱ',p:{f:'exp',look:'wire',n:44,mer:60},colors:['#b48cff','#ff8fd8','#ffe2f2','#66e0ff','#7f8cff']},
  {ja:'花のうつわ',p:{f:'root',axis:'y',a:0,b:1.8,n:34,mer:40},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#5aa9ff']}],
 create(a){let sp=null,key='',items=[],mats=[],Z=1,mid=0,spin=0;
  const V='attribute float s;varying vec3 n,e;varying float u;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-q.xyz);u=s;gl_Position=projectionMatrix*q;}';
  const Fs='precision highp float;varying vec3 n,e;varying float u;uniform vec3 c0,c1,c2;uniform float t,power;void main(){float d=abs(dot(normalize(n),normalize(e)));float rim=pow(1.-d,2.4);vec3 c=u<.5?mix(c0,c1,u*2.):mix(c1,c2,u*2.-1.);float band=pow(.5+.5*sin(u*9.-t*1.1),6.);float spec=pow(max(0.,dot(normalize(n),normalize(vec3(.5,.7,.6)))),40.);vec3 o=c*(.07+rim*.85+band*.1)+vec3(1.)*(spec*.35+rim*rim*.18);gl_FragColor=vec4(o*power,1.);}';
  const LV='attribute vec3 tint;varying vec3 k;varying float y;void main(){k=tint;y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',LF='precision highp float;varying vec3 k;varying float y;uniform float t,power;void main(){gl_FragColor=vec4(k*power*(.55+.45*sin(y*5.-t*1.4)),1.);}';
  const add=o=>{sp.scene.add(o);items.push(o);return o};
  // 断面の輪郭 [半径, 高さ] を回して面にする
  const lathe=(pts,seg)=>{const G=new THREE.LatheGeometry(pts.map(v=>new THREE.Vector2(Math.max(0,v[0]),v[1])),seg),s=new Float32Array(G.attributes.position.count);for(let i=0;i<s.length;i++)s[i]=clamp((G.attributes.position.getY(i)+1.15)/2.3);G.setAttribute('s',new THREE.BufferAttribute(s,1));return G};
  const build=()=>{const p={...a.p,a:a.e.a,b:a.e.b},k=JSON.stringify([p.f,p.axis,p.a,p.b,p.n,p.look,p.mer,a.e.gap,[0,1,2,3,4].map(i=>a.k(i).join())]);if(k===key)return;key=k;sp??=space(a,{fov:36,distance:4.6,yaw:.4,pitch:.36,min:2,max:9});for(const o of items){sp.scene.remove(o);o.geometry.dispose()}items=[];
   const [u,v]=span(p),r=radius(p),N=a.small?50:90;let big=0;const pts=[];for(let i=0;i<=N;i++){const y=u+(v-u)*i/N,q=r(y);pts.push([q,y]);big=Math.max(big,q)}mid=(u+v)/2;Z=1.04/Math.max((v-u)/2*(1+a.e.gap*.35),big,1.05);const T=q=>[q[0]*Z,(q[1]-mid)*Z];
   if(!mats.length)mats=[new THREE.ShaderMaterial({vertexShader:V,fragmentShader:Fs,uniforms:{t:{value:0},power:{value:1},c0:{value:new THREE.Vector3},c1:{value:new THREE.Vector3},c2:{value:new THREE.Vector3}},side:THREE.DoubleSide,transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor}),new THREE.ShaderMaterial({vertexShader:LV,fragmentShader:LF,uniforms:{t:{value:0},power:{value:1}},transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor})];
   [0,1,3].forEach((i,j)=>mats[0].uniforms['c'+j].value.set(...a.k(i).map(v=>v/255)));
   const D=discs(p,p.n),sg=p.n>50?40:56;const lift=(i,y)=>y+(i-(p.n-1)/2)/p.n*(v-u)*a.e.gap*.35;
   if(p.look==='glass')add(new THREE.Mesh(lathe(pts.map(T),a.small?48:84),mats[0]));
   if(p.look==='disc')D.forEach((d,i)=>{const y=lift(i,d.y),q=[[0,y],[d.r,y],[d.r,y+d.h*.96],[0,y+d.h*.96]].map(T),o=[];for(let j=0;j<3;j++)o.push(q[j],q[j+1]);const G=lathe([q[1],q[2]],sg);add(new THREE.Mesh(G,mats[0]))});
   // 輪と、たての糸
   const P=[],C=[],put=(x,y,z,c,w)=>{P.push(x,y,z);C.push(c[0]/255*w,c[1]/255*w,c[2]/255*w)},ring=(R,y,w)=>{const [q,h]=T([R,y]),c=a.line(clamp((h+1.15)/2.3)*.75);for(let i=0;i<sg;i++)for(const j of[i,i+1])put(Math.cos(j/sg*TAU)*q,h,Math.sin(j/sg*TAU)*q,c,w)};
   const step=(v-u)/p.n;if(p.look==='disc')D.forEach((d,i)=>{const y=lift(i,d.y);ring(d.r,y,.55);ring(d.r,y+d.h*.96,.8)});else for(let i=0;i<=p.n;i++)ring(Math.max(0,r(u+step*i)),u+step*i,p.look==='wire'?.62:.42);
   if(p.look!=='disc')for(let j=0;j<p.mer;j++){const q=j/p.mer*TAU,tw=p.look==='wire'?.9:0;for(let i=0;i<N;i++)for(const k of[i,i+1]){const [R,h]=T(pts[k]),f=q+tw*k/N*2;put(Math.cos(f)*R,h,Math.sin(f)*R,a.line(k/N*.85),p.look==='wire'?.42:.26)}}
   const G=new THREE.BufferGeometry;G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('tint',new THREE.Float32BufferAttribute(C,3));add(new THREE.LineSegments(G,mats[1]))};
  const at=(r,y,q=0)=>sp.at(Math.cos(q+spin)*r*Z,(y-mid)*Z,-Math.sin(q+spin)*r*Z);
  return {
  down:(...v)=>sp?.down(...v),move:(...v)=>sp?.move(...v),up:(x,y,id)=>sp?.up(id),wheel:d=>sp?.wheel(d),
  step(dt){spin+=dt*.22*a.p.spin;sp?.step(a.real||dt)},
  draw(g,t){build();for(const m of mats){m.uniforms.t.value=t;m.uniforms.power.value=1}mats[0].uniforms.power.value=a.e.glass*(a.p.look==='disc'?.6:1);for(const o of items)o.rotation.y=spin;g.globalCompositeOperation='lighter';sp.render(g);
   // 回っている元の曲線
   const p=a.p,[u,v]=span(p),r=radius(p);g.lineWidth=a.l*2.4;g.strokeStyle=css(blend(a.k(2),[255,255,255],.5),.9);if(p.look!=='disc'){g.beginPath();for(let i=0;i<=70;i++){const y=u+(v-u)*i/70,q=at(r(y),y);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}g.stroke()}},
  guide(g,label){if(!sp)return;const p=a.p,[u,v]=span(p),r=radius(p),h=(v-u)*.12,A=at(0,u-h),B=at(0,v+h*1.6);g.strokeStyle='#fff';g.setLineDash([6*a.g,4*a.g]);g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke();g.setLineDash([]);label('ax',B[0]+14*a.g,B[1],p.axis);for(const [k,y] of[['a',u],['b',v]]){const q=at(0,y);g.beginPath();g.arc(q[0],q[1],3*a.g,0,TAU);g.fillStyle='#fff';g.fill();label(k,q[0]-24*a.g,q[1],num(y))}
   const y=u+(v-u)*(.5+.42*Math.sin(a.t*.4)),q=r(y),c=at(0,y),e=at(q,y);g.beginPath();for(let i=0;i<=60;i++){const s=at(q,y,i/60*TAU);i?g.lineTo(s[0],s[1]):g.moveTo(s[0],s[1])}g.closePath();g.fillStyle='rgba(255,255,255,.16)';g.fill();g.lineWidth=2*a.g;g.stroke();g.beginPath();g.moveTo(c[0],c[1]);g.lineTo(e[0],e[1]);g.stroke();label('r',(c[0]+e[0])/2,(c[1]+e[1])/2-14*a.g,p.axis==='x'?'f(x)':'g(y)')},
  dispose(){sp?.dispose();for(const m of mats)m.dispose()}
 }},
 learn:{
  about:'軸を縦に立てて見ています。軸に垂直な平面で切ると、切り口は円です。その面積を、軸にそって積分すると体積になります。',
  tex(p){const e=E[p.f],[u,v]=span(p),V=volume(p),W=stack(p,p.n),L=chord(p,8000),K=chord(p,p.n),r=p.axis==='x';return[{note:'回転させる曲線',tex:`y=${e.t}\\quad (${num(p.a)}\\leqq x\\leqq ${num(p.b)})`},{note:r?'切り口の円の面積':'x について解くと、切り口の円の面積',tex:r?`S(x)=\\pi\\{f(x)\\}^2=\\pi\\cdot ${e.t2}`:`x=${e.ti},\\quad S(y)=\\pi x^2=\\pi\\cdot ${e.ti2}`},{note:'体積',tex:`V=\\pi\\int_{${num(u)}}^{${num(v)}} ${r?e.t2:e.ti2}\\,d${r?'x':'y'}\\fallingdotseq ${num(V,3)}`},{note:`${p.n} 個の円柱の体積の和`,tex:`\\fallingdotseq ${num(W,3)}\\quad (\\text{差}\\ ${num(Math.abs(W-V),4)})`},{note:'曲線の長さ',tex:`\\int_{${num(p.a)}}^{${num(p.b)}}\\sqrt{1+\\{f'(x)\\}^2}\\,dx\\fallingdotseq ${num(L,3)}`},{note:`${p.n} 本の線分をつないだ長さ`,tex:`\\fallingdotseq ${num(K,3)}`}]},
  table:p=>({head:['$n$','円柱の和','線分の長さの和'],rows:[2,5,10,20,50,100].map(n=>[n,num(stack(p,n),4),num(chord(p,n),4)])}),
  ask:['輪切りの数を2倍にすると、体積の差はおよそ何分の1になりますか。','線分をつないだ長さは、いつも本当の長さ以下です。なぜですか。','$y=\\sqrt{4-(x-2)^2}$ を $0$ から $4$ まで回すと、球になります。体積を公式と比べましょう。'],
 },
 check(){const s={f:'half',axis:'x',a:0,b:4},r={f:'root',axis:'x',a:0,b:4},y={f:'para',axis:'y',a:0,b:4};return[['球の体積',Math.abs(volume(s)-32*PI/3)<1e-6],['√x の回転体',Math.abs(volume(r)-8*PI)<1e-6],['y軸のまわり',Math.abs(volume(y)-32*PI)<1e-4],['半円の長さ',Math.abs(chord(s,20000)-TAU)<1e-3],['円柱の和が近づく',Math.abs(stack(s,80)-volume(s))<Math.abs(stack(s,10)-volume(s))],['逆関数',['root','para','exp'].every(k=>Math.abs(E[k].g(E[k].f(1.7))-1.7)<1e-9)],['導関数',Object.values(E).every(e=>Math.abs((e.f(1.3+1e-5)-e.f(1.3-1e-5))/2e-5-e.d(1.3))<1e-6)]]}
}};
