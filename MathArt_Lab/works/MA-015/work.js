// コンパスの庭：中心と半径だけで花をかく。どの線も、花の中心か円周の上に針を置いた円の一部。立体にすると同じ半径の球（露）がのる
export default ({THREE,space,TAU,PI,clamp,mix,css,blend,glow,noise,num,easeOut})=>{
 // 半径1の円の内がわに入る弧：針を円周の上（角 q）に置き、半径 s で引く
 const arc=(q,s)=>{const h=Math.acos(s/2);return[Math.cos(q),Math.sin(q),s,q+PI-h,q+PI+h]};
 const clean=v=>Array.isArray(v)&&v.length>0&&v.length<=10&&v.every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))?v.map(q=>[+clamp(q[0],-1,1).toFixed(3),+clamp(q[1],-1,1).toFixed(3),+clamp(q[2],.08,.95).toFixed(2)]):undefined;
 const start=[[-.02,-.05,.55],[-.62,.38,.32],[.63,.34,.38],[-.6,-.48,.26],[.56,-.55,.24],[.9,-.1,.16],[-.93,-.05,.15]];
 return {
 hint:'何もない所からなぞると、コンパスのように新しい花がかけます',colors:['#ff7fb0','#ffd28a','#7fd8ff','#a58bff','#6fe8b8'],glow:.5,still:6,
 params:[
  {k:'view',ja:'見え方',type:'pick',opts:[['2d','花（円）'],['3d','露（球）']],v:'2d',main:true},
  {k:'k',ja:'花びらの数',min:3,max:16,v:6,unit:'まい',main:true,nice:[5,12]},
  {k:'m',ja:'円の重なり',min:2,max:14,v:8,main:true,nice:[4,12]},
  {k:'zoom',ja:'半径をかえる',min:.4,max:1.5,step:.05,v:1,unit:'倍',main:true,nice:[.7,1.2]},
  {k:'pop',ja:'さいごの花をけす',type:'action',main:true,run:a=>{const l=a.p.at;if(l.length>1)a.set('at',l.slice(0,-1),true)}},
  {k:'spin',ja:'花の回転',min:-1,max:1,step:.05,v:.3},
  {k:'leaf',ja:'外の円',min:0,max:1,step:.05,v:.35},
  {k:'high',ja:'露のうかぶ高さ',min:0,max:1,step:.05,v:.25,if:p=>p.view==='3d'},
  {k:'at',ja:'花',type:'data',v:start,clean},
 ],
 presets:[
  {ja:'露の庭',p:{view:'3d',k:8,m:6},colors:['#7fd8ff','#a58bff','#6fe8b8','#ff9ac8','#fff1c9']},
  {ja:'大きな一りん',p:{at:[[0,0,.92]],k:12,m:13,leaf:.6},colors:['#ff5fa2','#ffc861','#8a6bff','#3aa0ff','#2de2c5']},
  {ja:'三まいの花',p:{k:3,m:12,at:[[-.5,-.1,.6],[.5,-.1,.6],[0,.35,.4],[0,-.62,.26]]},colors:['#6fe8b8','#d8ff8a','#ffe08a','#4ab8ff','#ffffff']},
  {ja:'金の露',p:{view:'3d',k:5,m:10,high:.8,at:[[0,0,.6],[-.75,.3,.35],[.75,.3,.35],[-.5,-.7,.28],[.5,-.7,.28]]},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#ff8a6a']},
  {ja:'重なる円',p:{k:6,m:5,leaf:1,at:[[0,0,.45],[-.45,0,.45],[.45,0,.45]]},colors:['#c79bff','#7cc8ff','#ff8fd8','#ffffff','#66e0ff']}],
 create(a){let grow=[],T=0,pen=null,sp=null,obj=[],key='';
  const pos=q=>[q[0]*a.w*.98,q[1]*a.h*.98,q[2]*a.e.zoom];
  const mat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color},d:{value:new THREE.Color},t:{value:0},k:{value:6}},vertexShader:'varying vec3 n,v,p;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:'uniform vec3 c,d;uniform float t,k;varying vec3 n,v,p;float ln(float x,float w){float f=abs(fract(x)-.5);return smoothstep(.5-w,.5,f);}void main(){float f=1.-abs(dot(normalize(n),normalize(v)));float r=pow(f,2.6);float a=atan(p.z,p.x)/6.2831853;float y=asin(clamp(p.y,-1.,1.))/3.1415927;float l=ln(a*k*2.+y*2.+t*.05,.05)*.5+ln(y*14.-t*.08,.06)*.4;vec3 h=normalize(vec3(-.45,.75,.5));float s=pow(max(dot(normalize(n),h),0.),60.);float s2=pow(max(dot(normalize(n),normalize(vec3(.5,-.6,.4))),0.),14.);vec3 o=mix(c,d,.5+.5*p.y)*(.06+r*.95+l*(.2+.5*r)+s2*.25)+vec3(1.)*s*.9;gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n}'});
  const build=()=>{const p=a.p,k=[p.k,p.m,p.at.length].join();if(!sp){sp=space(a,{fov:36,distance:4.3,yaw:.25,pitch:.5,min:2,max:8,limit:1.5});sp.ball=new THREE.SphereGeometry(1,40,28)}if(k===key)return;key=k;for(const o of obj){sp.scene.remove(o.g);o.line.geometry.dispose();o.line.material.dispose();o.ball.material.dispose()}const v=[],seg=(x,y,s,q0,q1,n)=>{for(let i=0;i<n;i++)for(const j of[i,i+1]){const q=mix(q0,q1,j/n);v.push(x+Math.cos(q)*s,0,y+Math.sin(q)*s)}};seg(0,0,1,0,TAU,72);for(let i=0;i<p.k;i++)for(let j=1;j<=p.m;j++)seg(...arc(i/p.k*TAU,j/p.m),18);
   obj=p.at.map(()=>{const g=new THREE.Group,G=new THREE.BufferGeometry;G.setAttribute('position',new THREE.Float32BufferAttribute(v,3));const line=new THREE.LineSegments(G,new THREE.LineBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})),ball=new THREE.Mesh(sp.ball,mat());g.add(line,ball);sp.scene.add(g);return{g,line,ball}})};
  return {
  step(dt){T+=dt;sp?.step(a.real||dt);while(grow.length<a.p.at.length)grow.push(pen?1:-grow.length*.16);grow.length=a.p.at.length;grow=grow.map(v=>Math.min(1,v+dt*.75))},
  handles(){if(a.p.view==='3d')return[];return a.p.at.flatMap((q,i)=>{const [x,y,r]=pos(q),s=x+r*.7071>a.w*.97?-1:1,put=n=>a.set('at',a.p.at.map((v,j)=>j===i?n:v));return[{id:'c'+i,x,y,move:(X,Y)=>put([X/a.w/.98,Y/a.h/.98,q[2]])},{id:'r'+i,x:x+s*r*.7071,y:y+r*.7071,move:(X,Y)=>put([q[0],q[1],Math.hypot(X-x,Y-y)/a.e.zoom])}]})},
  down(x,y,id){if(a.p.view==='3d')return sp?.down(x,y,id);if(a.p.at.length>=10)return;pen={x,y,i:a.p.at.length};a.set('at',[...a.p.at,[x/a.w/.98,y/a.h/.98,.12]])},
  move(x,y,id){if(a.p.view==='3d')return sp?.move(x,y,id);if(!pen)return;const l=a.p.at.map(q=>[...q]);if(!l[pen.i])return;l[pen.i][2]=Math.max(.08,Math.hypot(x-pen.x,y-pen.y)/a.p.zoom);pen.on=[x,y];a.set('at',l)},
  up(x,y,id){sp?.up(id);pen=null},wheel:d=>a.p.view==='3d'&&sp?.wheel(d),
  draw(g,t){const p=a.p,wh=[255,255,255];g.globalCompositeOperation='lighter';
   if(p.view==='3d'){build();const sx=Math.min(1.45,Math.max(.95,a.w*.85));obj.forEach((o,i)=>{const q=p.at[i],e=easeOut(clamp(grow[i]||0)),r=Math.max(.001,q[2]*a.e.zoom*e),c=a.k(i),d=a.k(i+1);o.g.position.set(q[0]*sx,-.35,q[1]*1.25);o.line.scale.setScalar(r);o.line.rotation.y=T*.25*p.spin*(i%2?1:-1);o.line.material.color.setRGB(...c.map(v=>v/255),THREE.SRGBColorSpace);o.line.material.opacity=.5;o.ball.scale.setScalar(r);o.ball.position.y=r+a.e.high*(.25+.12*Math.sin(t*.6+i*1.7));o.ball.rotation.y=t*.12+i;const u=o.ball.material.uniforms;u.c.value.setRGB(...c.map(v=>v/255),THREE.SRGBColorSpace);u.d.value.setRGB(...d.map(v=>v/255),THREE.SRGBColorSpace);u.t.value=t;u.k.value=p.k});sp.place();sp.render(g);return}
   p.at.forEach((q,i)=>{const e=clamp(grow[i]||0);if(e<=0)return;const [x,y,r]=pos(q),c=a.k(i),d=a.k(i+1),rot=T*.25*a.e.spin*(i%2?1:-1)+i*.4,k=p.k,m=p.m,br=1+.025*Math.sin(t*.8+i*2);g.save();g.translate(x,y);
    const G=g.createRadialGradient(0,0,0,0,0,r);G.addColorStop(0,css(d,.34*e));G.addColorStop(.6,css(c,.12*e));G.addColorStop(1,css(c,.02));g.fillStyle=G;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
    // 円周（コンパスでかかれていく）
    g.strokeStyle=css(blend(c,wh,.35),.95);g.lineWidth=a.l*1.6;g.beginPath();g.arc(0,0,r,rot-PI/2,rot-PI/2+TAU*e);g.stroke();if(e<1){const z=rot-PI/2+TAU*e;glow(wh)(g,Math.cos(z)*r,Math.sin(z)*r,.06,1)}
    if(a.e.leaf>0){g.beginPath();for(let j=1;j<=5;j++){const z=r*(1+j*.05*(1+.4*Math.sin(t*.7+j+i)));g.moveTo(z,0);g.arc(0,0,z,0,TAU)}g.strokeStyle=css(c,a.e.leaf*.28*e);g.lineWidth=a.l;g.stroke()}
    // 花びら：1まいは、となり合う大きな弧がつくる
    g.rotate(rot);g.scale(r,r);const E=easeOut(clamp(e*1.6-.5));if(E>0){for(let u=0;u<k;u++){const w=u/k*TAU,[X,Y,,q0,q1]=arc(w,1),F=g.createRadialGradient(0,0,.05,0,0,1);F.addColorStop(0,css(blend(d,wh,.15),Math.min(.2,.72/k)*E));F.addColorStop(1,css(c,Math.min(.1,.5/k)*E));g.fillStyle=F;g.beginPath();g.arc(X,Y,1,q0,q0+(q1-q0)*E);g.closePath();g.fill()}
     for(let j=1;j<=m;j++){const s=j/m*br;if(s>=1.99)continue;g.beginPath();for(let u=0;u<k;u++){const [X,Y,S,q0,q1]=arc(u/k*TAU,s),h=(q1-q0)/2*E,mid=(q0+q1)/2;g.moveTo(X+Math.cos(mid-h)*S,Y+Math.sin(mid-h)*S);g.arc(X,Y,S,mid-h,mid+h)}g.strokeStyle=css(blend(blend(c,d,1-j/m),wh,j===m?.45:.15),(j===m?.9:.3+.16*Math.sin(t*.9+j*.7+i))*E*Math.min(1,7/k));g.lineWidth=a.l*(j===m?1.4:1)/r;g.stroke()}}
    g.restore();glow(d)(g,x,y,r*.16,.6*e);for(let u=0;u<k;u++){const z=rot+u/k*TAU;glow(c)(g,x+Math.cos(z)*r,y+Math.sin(z)*r,.03+r*.03,.75*E)}});
   if(pen?.on){g.strokeStyle=css(wh,.8);g.lineWidth=a.l*1.5;g.beginPath();g.moveTo(pen.x,pen.y);g.lineTo(...pen.on);g.stroke()}},
  guide(g,label){const p=a.p;g.strokeStyle='#fff';g.lineWidth=a.g*1.6;if(p.view==='3d'){if(!sp)return;obj.forEach((o,i)=>{const b=o.ball.getWorldPosition(new THREE.Vector3),r=o.ball.scale.x,cam=new THREE.Vector3(1,0,0).applyQuaternion(sp.camera.quaternion),q=sp.at(b.x,b.y,b.z),e=sp.at(b.x+cam.x*r,b.y+cam.y*r,b.z+cam.z*r);g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(e[0],e[1]);g.stroke();label('r'+i,(q[0]+e[0])/2,q[1]-.05,num(p.at[i][2]*p.zoom*10,1),{size:.85})});return}
   p.at.forEach((q,i)=>{const [x,y,r]=pos(q);g.beginPath();g.moveTo(x-r,y);g.lineTo(x,y);g.strokeStyle='rgba(255,255,255,.55)';g.setLineDash([5*a.g,5*a.g]);g.stroke();g.setLineDash([]);g.beginPath();g.moveTo(x,y);g.lineTo(x+r,y);g.strokeStyle='#ffd27a';g.stroke();label('r'+i,x+r/2,y-.05,num(q[2]*p.zoom*10,1),{size:clamp(.6+r,.7,1.1),color:'#ffd27a'})})}
 }},
 learn:{
  about:'黄色い線が{半径|はんけい}です。中心から円のまわりまでの長さは、どこも同じです。数は画面の中だけの長さです。',
  tex(p){const q=p.at[0],r=+(q[2]*p.zoom*10).toFixed(1);return[{note:'{直径|ちょっけい}は、{半径|はんけい}の2つ分',tex:'\\text{直径}=\\text{半径}\\times 2'},{note:`1つめの${p.view==='3d'?'{球|きゅう}':'花'}では`,tex:`${num(r,1)}\\times 2=${num(r*2,1)}`}]},
  table:p=>({head:['花',...p.at.map((_,i)=>i+1)],rows:[['{半径|はんけい}',...p.at.map(q=>num(q[2]*p.zoom*10,1))],['{直径|ちょっけい}',...p.at.map(q=>num(+(q[2]*p.zoom*10).toFixed(1)*2,1))]]}),
  ask:['花びらを6まいにすると、コンパスのはばをかえずに花がかけます。紙でもためしてみましょう。','{直径|ちょっけい}が、となりの花の{半径|はんけい}と同じになる花を かいてみましょう。','「露（球）」を回してみましょう。どこから見ても円に見えますか。']
 },
 check(){const o=[[0,1],[1,.6],[2,.3]].map(([q,s])=>arc(q,s));return[['弧のはしは円周の上',o.every(([x,y,s,q0,q1])=>[q0,q1].every(q=>Math.abs(Math.hypot(x+Math.cos(q)*s,y+Math.sin(q)*s)-1)<1e-9))],['半径と同じはばの弧は、花の中心を通る',(()=>{const [x,y]=arc(.7,1);return Math.abs(Math.hypot(x,y)-1)<1e-9})()],['6まいの時、となりの針までの長さは半径と同じ',Math.abs(2*Math.sin(PI/6)-1)<1e-9]]}
}};
