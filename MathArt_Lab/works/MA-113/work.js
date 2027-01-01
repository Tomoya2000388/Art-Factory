// 零点と極の海：有理関数 f(z)=Π(z−零点)/Π(z−極) の偏角を色に、大きさをさざ波にして、画面の1点ごとに計算する
export default ({THREE,space,TAU,PI,clamp,num,css,blend,glow,mod})=>{
 const MAX=12,clean=v=>Array.isArray(v)&&v.length<=MAX&&v.every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))?v.map(q=>[+clamp(q[0],-3,3).toFixed(3),+clamp(q[1],-3,3).toFixed(3),q[2]<0?-1:1]):undefined;
 const arg=(P,x,y)=>P.reduce((s,q)=>s+q[2]*Math.atan2(y-q[1],x-q[0]),0);
 // 輪を1周する間の偏角の増加 ÷ 2π
 const wind=(P,c,r,n=720)=>{let s=0,o=arg(P,c[0]+r,c[1]);for(let i=1;i<=n;i++){const q=i/n*TAU,v=arg(P,c[0]+r*Math.cos(q),c[1]+r*Math.sin(q));let d=v-o;d-=Math.round(d/TAU)*TAU;s+=d;o=v}return Math.round(s/TAU)};
 const cm=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],cd=(a,b)=>{const d=b[0]**2+b[1]**2;return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]};
 const residue=(P,i)=>{const z=P[i];let v=[1,0];P.forEach((q,j)=>{if(j===i)return;const d=[z[0]-q[0],z[1]-q[1]];v=q[2]>0?cm(v,d):cd(v,d)});return v};
 const cplx=(z,d=2)=>{const a=num(z[0],d),b=num(Math.abs(z[1]),d);return b==='0'?a:(a==='0'?(z[1]<0?'-':''):a+(z[1]<0?'-':'+'))+(b==='1'?'':b)+'i'};
 const start=[[-.7,.35,1],[.15,-.45,1],[.9,.3,1],[-.25,.05,-1],[.55,-.05,-1]];
 const ring=n=>Array.from({length:n},(_,i)=>[+(Math.cos(i/n*TAU)*.62).toFixed(3),+(Math.sin(i/n*TAU)*.62).toFixed(3),1]);
 return {
 hint:'○（零点）と ×（極）をひっぱると、海がねじれます',colors:['#1f6bff','#16d6c0','#ffd27a','#ff5f8f','#8a4dff'],glow:.55,still:4,
 params:[
  {k:'line',ja:'大きさのさざ波',min:0,max:1,step:.05,v:.65,main:true,nice:[.35,.9]},
  {k:'ray',ja:'偏角の線の数',min:0,max:24,v:12,main:true,nice:[6,20]},
  {k:'flow',ja:'色の流れ',min:-2,max:2,step:.05,v:.35,main:true,nice:[-.8,.8]},
  {k:'suck',ja:'波が吸いこまれる速さ',min:-2,max:2,step:.05,v:.35,nice:[-.8,.8]},
  {k:'dark',ja:'面の暗さ',min:0,max:1,step:.05,v:.6,main:true,nice:[.35,.85]},
  {k:'zoom',ja:'見わたす広さ',min:.5,max:4,step:.05,v:1.15,nice:[.9,1.8]},
  {k:'loop',ja:'輪で囲んで数える',type:'toggle',v:false,main:true},
  {k:'cx',ja:'輪の中心（実部）',min:-2,max:2,step:.01,v:0,if:p=>p.loop,fixed:true},{k:'cy',ja:'輪の中心（虚部）',min:-2,max:2,step:.01,v:0,if:p=>p.loop,fixed:true},
  {k:'r',ja:'輪の半径',min:.05,max:2,step:.01,v:.5,main:true,if:p=>p.loop},
  {k:'pts',ja:'零点と極',type:'data',v:start,clean},
  {k:'z1',ja:'零点を足す',type:'action',main:true,run:a=>{const P=a.p.pts;if(P.length<MAX)a.set('pts',[...P,[(mod(P.length*.618,1)-.5)*1.7,(mod(P.length*.381,1)-.5)*1.3,1]],true)}},
  {k:'p1',ja:'極を足す',type:'action',main:true,run:a=>{const P=a.p.pts;if(P.length<MAX)a.set('pts',[...P,[(mod(P.length*.733,1)-.5)*1.7,(mod(P.length*.27,1)-.5)*1.3,-1]],true)}},
  {k:'del',ja:'1つ減らす',type:'action',main:true,run:a=>{if(a.p.pts.length>1)a.set('pts',a.p.pts.slice(0,-1),true)}},
 ],
 presets:[
  {ja:'八つの零点',p:{pts:[...ring(8),[0,0,-1]],ray:16,line:.5},colors:['#ff2f6e','#ff8a3c','#ffd27a','#c23cff','#5b3cff']},
  {ja:'双極子',p:{pts:[[-.45,0,1],[.45,0,-1]],ray:24,line:.8,dark:.75},colors:['#0fd4ff','#2b7bff','#5b5bff','#2be0a8','#b6f5ff']},
  {ja:'三重の極',p:{pts:[[0,0,-1],[.002,0,-1],[0,.002,-1]],ray:12,line:.9,flow:.6},colors:['#ffd773','#ff8a3c','#ff4d3d','#ff5fa2','#7a5cff']},
  {ja:'輪の中を数える',p:{loop:true,r:.62,cx:-.3,cy:0,dark:.7}},
  {ja:'偏角だけの布',p:{line:0,ray:0,dark:.1,flow:.5,pts:[[-.8,.3,1],[.1,-.5,1],[.8,.4,1],[0,.3,1]]}}],
 create(a){let sp=null,m=null,ph=0,sk=0;const S=()=>Math.min(1,a.w)/a.e.zoom;
  const init=()=>{sp=space(a,{orbit:false});m=new THREE.ShaderMaterial({depthTest:false,uniforms:{P:{value:Array.from({length:MAX},()=>new THREE.Vector3)},n:{value:0},half:{value:new THREE.Vector2},C:{value:Array.from({length:5},()=>new THREE.Vector3)},o:{value:new THREE.Vector4},o2:{value:new THREE.Vector4}},
   vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`precision highp float;varying vec2 v;uniform vec3 P[${MAX}];uniform int n;uniform vec2 hw;uniform vec3 C[5];uniform vec4 o;uniform vec4 o2;
   vec3 ramp(float x){x=fract(x)*5.;vec3 c=C[0];for(int i=0;i<5;i++){float w=max(0.,1.-min(abs(x-float(i)),5.-abs(x-float(i))));c=i==0?C[0]*w:c+C[i]*w;}return c;}
   void main(){vec2 z=v*hw;float A=0.,L=0.;vec2 G=vec2(0.);
    for(int i=0;i<${MAX};i++){if(i>=n)break;vec2 d=z-P[i].xy;float r2=max(dot(d,d),1e-9);A+=P[i].z*atan(d.y,d.x);L+=P[i].z*.5*log(r2);G+=P[i].z*d/r2;}
    float px=o2.x*length(G)+1e-6;/* 1画素あたりの log f の変化 */
    float u=A/6.2831853;vec3 c=ramp(u+o.x);
    float l=L/.6931472*2.+o.y,fl=fract(l),pl=px/.6931472*2.;
    float shade=mix(1.,.45+.55*fl,o.z);
    float ln=(1.-smoothstep(.6,1.9,min(fl,1.-fl)/max(pl,1e-5)))*clamp(.9/pl-.15,0.,1.);
    float rr=0.;if(o.w>.5){float a=fract(u*o.w+o.x*o.w),pa=px/6.2831853*o.w;rr=(1.-smoothstep(.5,1.7,min(a,1.-a)/max(pa,1e-5)))*clamp(.9/pa-.15,0.,1.);}
    float core=exp(-abs(L)*.55);
    vec3 col=c*(1.-o2.y)*shade+c*o2.y*.1*shade+mix(c,vec3(1.),.45)*(ln*o.z*(.35+.65*core)+rr*.42);
    gl_FragColor=vec4(pow(col,vec3(.95)),1.);}`});
   m.uniforms.hw=m.uniforms.half;delete m.uniforms.half;const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;sp.scene.add(q)};
  return{
  step(dt){ph+=dt*a.p.flow*.18;sk+=dt*a.p.suck},
  handles(){const k=S(),H=a.p.pts.map((q,i)=>({id:i,x:q[0]*k,y:-q[1]*k,move(x,y){const P=a.p.pts.map(v=>[...v]);P[i][0]=clamp(x/k,-a.w/k*.97,a.w/k*.97);P[i][1]=clamp(-y/k,-a.h/k*.97,a.h/k*.97);a.set('pts',P)}}));if(a.p.loop)H.push({id:'c',x:a.p.cx*k,y:-a.p.cy*k,move(x,y){a.set('cx',clamp(x/k,-2,2));a.set('cy',clamp(-y/k,-2,2))}},{id:'r',x:(a.p.cx+a.p.r*.707)*k,y:-(a.p.cy+a.p.r*.707)*k,move(x,y){a.set('r',clamp(Math.hypot(x/k-a.p.cx,-y/k-a.p.cy),.05,2))}});return H},
  draw(g,t){if(!sp)init();const k=S(),U=m.uniforms,P=a.p.pts;P.forEach((q,i)=>U.P.value[i].set(q[0],q[1],q[2]));U.n.value=P.length;U.hw.value.set(a.w/k,a.h/k);for(let i=0;i<5;i++){const c=a.k(i);U.C.value[i].set(c[0]/255,c[1]/255,c[2]/255)}U.o.value.set(mod(ph,1),mod(sk,1000),a.e.line,Math.round(a.e.ray));U.o2.value.set(2*a.w/k/a.px[0],a.e.dark,0,0);sp.render(g);
   g.globalCompositeOperation='lighter';for(const q of P){const x=q[0]*k,y=-q[1]*k,z=.02;g.strokeStyle=css([255,255,255],.95);g.lineWidth=a.l*1.6;g.beginPath();if(q[2]>0)g.arc(x,y,z,0,TAU);else{g.moveTo(x-z,y-z);g.lineTo(x+z,y+z);g.moveTo(x+z,y-z);g.lineTo(x-z,y+z)}g.stroke();glow([255,255,255])(g,x,y,.07,.5)}
   if(a.p.loop){const r=a.e.r*k,x=a.e.cx*k,y=-a.e.cy*k;g.lineWidth=a.l*6;const n=120;g.lineCap='butt';for(let i=0;i<n;i++){const q=i/n*TAU,A=arg(P,a.e.cx+a.e.r*Math.cos(q),a.e.cy+a.e.r*Math.sin(q))/TAU+ph;g.strokeStyle=css(blend(a.c(A),[255,255,255],.25),1);g.beginPath();g.arc(x,y,r,-q-TAU/n-.004,-q);g.stroke()}const q=t*.9,X=x+Math.cos(q)*r,Y=y-Math.sin(q)*r,A=arg(P,a.e.cx+a.e.r*Math.cos(q),a.e.cy+a.e.r*Math.sin(q));glow([255,255,255])(g,X,Y,.12,1);g.strokeStyle='#fff';g.lineWidth=a.l*2;g.beginPath();g.moveTo(X,Y);g.lineTo(X+Math.cos(A)*.12,Y-Math.sin(A)*.12);g.stroke()}},
  guide(g,label){const k=S();a.p.pts.forEach((q,i)=>label('p'+i,q[0]*k,-q[1]*k-.07,q[2]>0?'\\text{零点}':'\\text{極}',{size:.85,color:q[2]>0?'#fff':'#ffd27a'}));if(a.p.loop)label('w',a.p.cx*k,-a.p.cy*k-a.p.r*k-.07,`\\text{まわる数}\\ ${wind(a.p.pts,[a.p.cx,a.p.cy],a.p.r)}`)},
  dispose(){sp?.dispose()}
 }},
 learn:{
  about:'画面の1点1点が複素数 $z$ です。色は $f(z)$ の向き（偏角）、さざ波は大きさ $|f(z)|$ の等高線で、1本ごとに $\\sqrt2$ 倍になります。○が零点（$f=0$）、×が極（$f=\\infty$）です。',
  tex(p){const P=p.pts,Z=P.filter(q=>q[2]>0),O=P.filter(q=>q[2]<0),pr=L=>L.length?L.slice(0,4).map(q=>`(z-(${cplx(q)}))`).join('')+(L.length>4?'\\cdots':''):'1',o=[{note:`零点 ${Z.length} 個、極 ${O.length} 個の有理関数`,tex:`f(z)=\\dfrac{\\prod_{j=1}^{${Z.length}}(z-a_j)}{\\prod_{k=1}^{${O.length}}(z-b_k)}`},{note:'正則な関数は、コーシー・リーマンの関係式をみたす',tex:'f=u+iv,\\quad u_x=v_y,\\ u_y=-v_x'},{note:'だから、さざ波と偏角の線はどこでも直角に交わる（等角性）',tex:'\\log f=\\log|f|+i\\arg f'}];
   if(p.loop){const inn=q=>Math.hypot(q[0]-p.cx,q[1]-p.cy)<p.r,a=Z.filter(inn).length,b=O.filter(inn).length;o.push({note:'偏角の原理',tex:`\\dfrac{1}{2\\pi i}\\oint_C\\dfrac{f'(z)}{f(z)}dz=\\#\\text{零点}-\\#\\text{極}=${a}-${b}=${wind(P,[p.cx,p.cy],p.r)}`});const L=P.map((q,i)=>i).filter(i=>P[i][2]<0&&inn(P[i])),uniq=L.every(i=>P.every((q,j)=>j===i||Math.hypot(q[0]-P[i][0],q[1]-P[i][1])>.02));if(L.length&&uniq){const s=L.reduce((s,i)=>{const r=residue(P,i);return[s[0]+r[0],s[1]+r[1]]},[0,0]);o.push({note:'留数定理（輪の中の極の留数の和）',tex:`\\dfrac{1}{2\\pi i}\\oint_C f(z)\\,dz=\\sum\\operatorname{Res}f\\fallingdotseq ${cplx(s,3)}`})}}
   else o.push({note:'遠くでのふるまい',tex:`f(z)\\sim z^{${Z.length-O.length}}\\quad(|z|\\to\\infty)`});return o},
  ask:['零点のまわりと極のまわりでは、色の並ぶ順が逆です。$f\\approx c(z-a)$ と $f\\approx c/(z-b)$ の偏角から説明できますか。','零点と極をぴったり重ねると、どうなりますか。','輪を動かした時、色が何周するかが急に変わるのは、いつですか。'],
 },
 check(){const P=start,z=[.3,.2],f=([x,y])=>P.reduce((v,q)=>{const d=[x-q[0],y-q[1]];return q[2]>0?cm(v,d):cd(v,d)},[1,0]),h=1e-5,X=f([z[0]+h,z[1]]),x=f([z[0]-h,z[1]]),Y=f([z[0],z[1]+h]),y=f([z[0],z[1]-h]);let I=[0,0];const c=P[3],n=4000;for(let i=0;i<n;i++){const q=i/n*TAU,e=[Math.cos(q)*.1,Math.sin(q)*.1],v=cm(f([c[0]+e[0],c[1]+e[1]]),e);I[0]+=v[0]/n;I[1]+=v[1]/n}const R=residue(P,3);return[['偏角の原理',wind(P,[0,0],1.5)===1&&wind(P,[-.7,.35],.1)===1&&wind(P,[-.25,.05],.1)===-1],['コーシー・リーマン',Math.abs((X[0]-x[0])-(Y[1]-y[1]))/(2*h)<1e-5&&Math.abs((Y[0]-y[0])+(X[1]-x[1]))/(2*h)<1e-5],['留数は輪の積分と同じ',Math.hypot(I[0]-R[0],I[1]-R[1])<1e-6]]}
}};
