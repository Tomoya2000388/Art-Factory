// 双曲の窓：双曲平面を、正 p 角形が1点に q 枚ずつ集まるタイルでうめる。画面の点を鏡映でくり返し折りたたんで色を決める
export default ({THREE,space,TAU,PI,clamp,num,css,blend,glow,mod})=>{
 const ok=(p,q)=>(p-2)*(q-2)>4;
 // 中心のタイルの辺をふくむ円（単位円と直交）：中心 (c,0)、半径 r
 const circle=(p,q)=>{const C=Math.cos(PI/q),S=Math.sin(PI/p),d=Math.sqrt(C*C-S*S);return{c:C/d,r:S/d}};
 const cm=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
 // 等長変換 z→(αz+β)/(β̄z+ᾱ)。[α,β] で持つ
 const comp=([a,b],[c,d])=>{const j=z=>[z[0],-z[1]],s=(x,y)=>[x[0]+y[0],x[1]+y[1]];let A=s(cm(a,c),cm(b,j(d))),B=s(cm(a,d),cm(b,j(c)));const n=Math.sqrt(Math.max(1e-9,A[0]**2+A[1]**2-B[0]**2-B[1]**2));return[A.map(x=>x/n),B.map(x=>x/n)]};
 const apply=([a,b],z)=>{const n=cm(a,z),d=cm([b[0],-b[1]],z),N=[n[0]+b[0],n[1]+b[1]],D=[d[0]+a[0],d[1]-a[1]],m=D[0]**2+D[1]**2;return[(N[0]*D[0]+N[1]*D[1])/m,(N[1]*D[0]-N[0]*D[1])/m]};
 const shift=w=>{const k=1/Math.sqrt(1-w[0]**2-w[1]**2);return[[k,0],[w[0]*k,w[1]*k]]};
 const dist=(z,w)=>{const n=Math.hypot(z[0]-w[0],z[1]-w[1]),d=Math.hypot(1-z[0]*w[0]-z[1]*w[1],z[0]*w[1]-z[1]*w[0]);return 2*Math.atanh(Math.min(.9999999,n/d))};
 return {
 hint:'なぞると、双曲平面の上を歩けます',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.55,still:4,
 params:[
  {k:'p',ja:'タイルの角の数',tex:'p',min:3,max:10,v:5,main:true,nice:[3,8]},
  {k:'q',ja:'1つの角に集まる枚数',tex:'q',min:3,max:10,v:4,main:true,nice:[3,7]},
  {k:'model',ja:'地図のえがき方',type:'pick',opts:[['0','ポアンカレ円板'],['1','クライン円板'],['2','上半平面']],v:'0',main:true},
  {k:'art',ja:'タイルの模様',min:0,max:1,step:.05,v:.7,main:true,nice:[.4,1]},
  {k:'edge',ja:'鉛の線の太さ',min:0,max:.3,step:.01,v:.07,main:true,nice:[.03,.15]},
  {k:'tri',ja:'鏡で分けた三角形を見せる',type:'toggle',v:false,main:true},
  {k:'walk',ja:'ひとりでに歩く速さ',min:0,max:1,step:.05,v:.3,nice:[.1,.6]},
  {k:'wave',ja:'広がる光の輪',min:0,max:1,step:.05,v:.6},
  {k:'turn',ja:'回る速さ',min:-1,max:1,step:.05,v:.15,nice:[-.4,.4]},
 ],
 fix(p){while(!ok(p.p,p.q))p.q++},
 presets:[
  {ja:'七角形の海',p:{p:7,q:3,edge:.09},colors:['#0fd4ff','#2b7bff','#5b5bff','#2be0a8','#b6f5ff']},
  {ja:'天使の三角形',p:{p:3,q:7,tri:true,art:.3,edge:.04},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'上半平面のカーテン',p:{p:4,q:5,model:'2',edge:.1},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'まっすぐな世界（クライン）',p:{p:6,q:4,model:'1',edge:.08,art:.9},colors:['#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff']},
  {ja:'薔薇窓',p:{p:8,q:8,edge:.12,art:1,walk:0,turn:.4},colors:['#b48cff','#7f8cff','#ff8fd8','#ffd28a','#66e0ff']}],
 create(a){let sp=null,m=null,M=[[1,0],[0,0]],rot=0,from=null,tm=0;const R=()=>Math.min(a.w,a.h)*.96;
  // 画面の点 → ポアンカレ円板の点
  const disk=(x,y)=>{const z=[x/R(),-y/R()];if(a.p.model==='2'){const w=[x/a.h*1.2,(a.h-y)/(2*a.h)*2.4+1e-4],n=[w[0],w[1]-1],d=[w[0],w[1]+1],k=d[0]**2+d[1]**2;return[(n[0]*d[0]+n[1]*d[1])/k,(n[1]*d[0]-n[0]*d[1])/k]}const r=Math.hypot(...z);if(r>.985)z.forEach((_,i)=>z[i]*=.985/r);if(a.p.model==='1'){const k=1/(1+Math.sqrt(Math.max(0,1-z[0]**2-z[1]**2)));return[z[0]*k,z[1]*k]}return z};
  const go=w=>{const n=comp(M,shift(w)),c=apply(n,[0,0]);if(Math.hypot(...c)<.995||Math.hypot(...c)<Math.hypot(...apply(M,[0,0])))M=n};
  const init=()=>{sp=space(a,{orbit:false});m=new THREE.ShaderMaterial({depthTest:false,transparent:true,uniforms:{A:{value:new THREE.Vector4},half:{value:new THREE.Vector2},C:{value:Array.from({length:5},()=>new THREE.Vector3)},k:{value:new THREE.Vector4},o:{value:new THREE.Vector4},o2:{value:new THREE.Vector4}},
   vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`precision highp float;varying vec2 v;uniform vec4 A;uniform vec2 hw;uniform vec3 C[5];uniform vec4 k;uniform vec4 o;uniform vec4 o2;
   vec2 cm(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}vec2 cd(vec2 a,vec2 b){return vec2(dot(a,b),a.y*b.x-a.x*b.y)/max(dot(b,b),1e-12);}
   vec3 ramp(float x){x=fract(x)*5.;vec3 c=vec3(0.);for(int i=0;i<5;i++){float d=abs(x-float(i));c+=C[i]*max(0.,1.-min(d,5.-d));}return c;}
   void main(){vec2 s=v*hw;vec2 z=s;float in_=1.;float mo=o2.x;
    if(mo>1.5){vec2 w=vec2(v.x*hw.x/hw.y*1.2,(v.y+1.)*1.2+1e-4);z=cd(w-vec2(0.,1.),w+vec2(0.,1.));}
    else{float r=length(s);in_=1.-smoothstep(1.-o2.w*1.5,1.,r);if(r>=1.){gl_FragColor=vec4(0.);return;}if(mo>.5)z=s/(1.+sqrt(max(0.,1.-r*r)));}
    float r0=length(z);z=cd(cm(A.xy,z)+A.zw,cm(vec2(A.z,-A.w),z)+vec2(A.x,-A.y));float home=2.*log((1.+r0)/max(1.-r0,1e-6))*.5;
    float pi=3.14159265,wd=pi/k.x,lay=0.,par=0.;vec2 c=vec2(k.z,0.);float r2=k.w*k.w;
    for(int i=0;i<48;i++){float a=atan(z.y,z.x),n=floor((a+wd)/(2.*wd));a-=n*2.*wd;par+=(a<0.?1.:0.);z=length(z)*vec2(cos(a),abs(sin(a)));vec2 d=z-c;float e=dot(d,d);if(e>=r2)break;z=c+d*r2/e;lay+=1.;par+=1.;}
    float q=1.-dot(z,z),f=2./max(q,1e-6);/* 双曲計量の倍率 */
    float dE=abs(length(z-c)-k.w)*f,dC=2.*log((1.+length(z))/(1.-length(z)))*.5*2.,dB=abs(z.y*cos(wd)-z.x*sin(wd))*f,dA=abs(z.y)*f;
    float fade=exp(-home*.16);vec3 base=ramp(lay*.17+o2.y*.03+.08*atan(z.y,z.x));
    float a=atan(z.y,z.x)/wd;/* 0〜1 */
    float pet=dC-(1.1+.55*cos(a*pi))*o2.z;float leaf=exp(-abs(pet)*9.)+.6*exp(-abs(pet+.35)*12.)+.5*exp(-abs(dE-.34+.14*cos(a*pi*2.))*14.);
    float pulse=.45+.55*pow(.5+.5*sin(home*2.1-o2.y*1.3),2.);pulse=mix(1.,pulse,o.w);
    vec3 col=base*(.09+.27*exp(-dC*.55)+.13*mod(par,2.))*pulse;
    col+=mix(base,ramp(lay*.17+.35),.6)*leaf*o.x*.75*pulse;
    float ew=o.y;if(ew>.001){float l=1.-smoothstep(ew*.55,ew,dE);col=mix(col,vec3(.0),l);col+=mix(base,vec3(1.),.65)*exp(-abs(dE-ew)*34./(.35+ew*4.))*.7*(.35+.65*pulse);}
    if(o.z>.5)col+=vec3(.9)*(exp(-dA*34.)+exp(-dB*34.))*.22;
    gl_FragColor=vec4(col*(.35+.65*fade)*in_*1.25,1.);}`});m.uniforms.hw=m.uniforms.half;delete m.uniforms.half;const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;sp.scene.add(q)};
  return{
  step(dt){tm+=dt;if(!from&&a.p.walk>0)go([Math.cos(tm*.17)*dt*a.p.walk*.25,Math.sin(tm*.17)*dt*a.p.walk*.25]);rot=dt*a.p.turn*.5;if(rot&&!from)M=comp(M,[[Math.cos(rot/2),Math.sin(rot/2)],[0,0]])},
  down(x,y,id){from??={id,z:disk(x,y)}},
  move(x,y,id){if(from?.id!==id)return;const w=disk(x,y),z=from.z;/* z にあった点が w に来るように動く */const n=comp(shift(z),shift([-w[0],-w[1]])),c=comp(M,n);if(Math.hypot(...apply(c,[0,0]))<.995)M=c;from.z=w},up(){from=null},
  draw(g,t){if(!sp)init();const U=m.uniforms,K=circle(a.p.p,a.p.q),r=R();U.A.value.set(M[0][0],M[0][1],M[1][0],M[1][1]);U.hw.value.set(a.w/r,a.h/r);for(let i=0;i<5;i++){const c=a.k(i);U.C.value[i].set(c[0]/255,c[1]/255,c[2]/255)}U.k.value.set(a.p.p,a.p.q,K.c,K.r);const e=2*Math.atanh(K.c-K.r);U.o.value.set(a.e.art,a.e.edge*Math.min(1.6,e),a.p.tri?1:0,a.e.wave);U.o2.value.set(+a.p.model,t,e*.72,2*a.w/r/a.px[0]);sp.render(g);
   if(a.p.model!=='2'){g.globalCompositeOperation='lighter';g.strokeStyle=css(blend(a.k(0),[255,255,255],.6),.7);g.lineWidth=a.l*1.4;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()}},
  guide(g,label){if(a.p.model==='2'){label('i',0,a.h-.05,'y=0\\ (\\text{無限に遠い})',{size:.85});return}const r=R(),show=z=>{const k=a.p.model==='1'?2/(1+z[0]**2+z[1]**2):1;return[z[0]*k*r,-z[1]*k*r]},P=[[-.55,-.35],[.1,.72],[.68,-.2]];/* 双曲三角形：3点を測地線で結ぶ */g.strokeStyle='#ffd27a';g.lineWidth=2.2*a.g;for(let i=0;i<3;i++){const z=P[i],w=apply(shift([-z[0],-z[1]]),P[(i+1)%3]),l=Math.hypot(...w);g.beginPath();for(let s=0;s<=40;s++){const e=Math.tanh(Math.atanh(l)*s/40)/l,q=show(apply(shift(z),[w[0]*e,w[1]*e]));s?g.lineTo(...q):g.moveTo(...q)}g.stroke();const q=show(z);label('ABC'[i],q[0]*1.12,q[1]*1.12,'ABC'[i],{color:'#ffd27a'})}label('sum',0,.06,'A+B+C<180^\\circ',{color:'#ffd27a',size:.95})},
  dispose(){sp?.dispose()}
 }},
 learn:{
  about:'曲がり方（曲率）がどこでも $-1$ の平面を、円の中に縮めた地図です。タイルは全部同じ形・同じ大きさで、ふちに近いほど小さく描かれているだけです。地図のえがき方を変えても、世界そのものは変わりません。',
  tex(p){const a=(1-2/p.p-2/p.q)*p.p*PI,K=circle(p.p,p.q);return[{note:'このタイル張りの記号',tex:`\\{p,q\\}=\\{${p.p},${p.q}\\}`},{note:'双曲平面に張れる条件',tex:`(p-2)(q-2)>4:\\quad (${p.p}-2)(${p.q}-2)=${(p.p-2)*(p.q-2)}`},{note:'長さのはかり方（ポアンカレ計量）',tex:'ds^2=\\dfrac{4(dx^2+dy^2)}{(1-x^2-y^2)^2}'},{note:'タイル1枚の面積（ガウス・ボンネの定理より、角度だけで決まる）',tex:`S=(p-2)\\pi-p\\cdot\\dfrac{2\\pi}{q}\\fallingdotseq ${num(a,3)}`},{note:'歩く動き（向きを保つ等長変換）',tex:'z\\mapsto\\dfrac{\\alpha z+\\beta}{\\bar\\beta z+\\bar\\alpha},\\quad|\\alpha|^2-|\\beta|^2=1'}]},
  table:()=>({head:['$(p-2)(q-2)$','世界','例'],rows:[['4より小さい','球面','$\\{5,3\\}$ 正十二面体'],['ちょうど4','ふつうの平面','$\\{3,6\\},\\{4,4\\},\\{6,3\\}$'],['4より大きい','双曲平面','$\\{7,3\\},\\{5,4\\},\\dots$']]}),
  ask:['まなびの黄色い三角形は、3辺とも「まっすぐ」です。角の和が $180^\\circ$ より小さいのはなぜでしょう。','中心のタイルをふちまで動かしてみてください。歩いている人から見て、ふちまでは何歩ありますか。','1つの直線の外の点を通り、その直線と交わらない直線は何本引けますか。ユークリッドの第5公準と比べてください。'],
 },
 check(){const K=circle(7,3),A=shift([.3,-.4]),z=[.2,.5],w=[-.6,.1];return[['円は単位円と直交',Math.abs(K.c**2-K.r**2-1)<1e-12],['辺どうしの角は 2π/q',Math.abs(Math.acos(K.c*Math.sin(PI/7)/K.r)-PI/3)<1e-12],['等長変換は距離を保つ',Math.abs(dist(apply(A,z),apply(A,w))-dist(z,w))<1e-9],['合成',(()=>{const B=comp(A,shift([-.1,.7])),u=apply(B,z),v=apply(A,apply(shift([-.1,.7]),z));return Math.hypot(u[0]-v[0],u[1]-v[1])<1e-9})()],['面積はガウス・ボンネと同じ',Math.abs(7*(PI-PI/2-PI/7-PI/3)*2-((7-2)*PI-7*2*PI/3))<1e-9]]}
}};
