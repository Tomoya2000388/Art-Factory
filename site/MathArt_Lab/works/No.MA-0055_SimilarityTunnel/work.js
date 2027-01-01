// 相似のトンネル：同じ形を一定の比で縮めながら奥へ並べる。1点（相似の中心）に向かって縮むので、どこまで進んでも同じ景色になる
export default ({THREE,space,TAU,PI,rad,clamp,mod,num,css,mix,smooth,blend})=>{
 const outline=(n,star)=>{const o=[],m=star?n*2:n;for(let i=0;i<m;i++){const r=star&&i%2?.55:1,q=PI/2+i/m*TAU+(n===4&&!star?PI/4:0);o.push([Math.cos(q)*r,Math.sin(q)*r])}return o};
 return {
 hint:'なぞると、のぞく向きが変わります',colors:['#ffd28a','#ff6fb5','#8a6bff','#3aa0ff','#2de2c5'],glow:.8,still:3,
 params:[
  {k:'k',ja:'相似比（1つ奥の大きさ）',tex:'k',min:.5,max:.96,step:.01,v:.86,main:true,nice:[.78,.93]},
  {k:'n',ja:'段数',min:3,max:70,v:36,main:true,nice:[20,60]},
  {k:'side',ja:'角の数',min:3,max:12,v:6,main:true,nice:[3,8]},
  {k:'star',ja:'星の形にする',type:'toggle',v:false,main:true},
  {k:'twist',ja:'1段ごとの回転',unit:'°',min:-30,max:30,step:.5,v:5,main:true,nice:[-14,14]},
  {k:'view',ja:'見え方',type:'pick',opts:[['3d','立体'],['2d','平面']],v:'3d',main:true},
  {k:'fly',ja:'進む速さ',min:-3,max:3,step:.1,v:1,nice:[.4,2]},
  {k:'thick',ja:'枠の太さ',min:.02,max:.3,step:.01,v:.09,nice:[.04,.18]},
  {k:'gloss',ja:'面の明るさ',min:0,max:1,step:.05,v:.5},
 ],
 presets:[
  {ja:'鳥居の道',p:{side:4,k:.9,twist:0,n:44,thick:.08},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'星の渦',p:{side:5,star:true,k:.88,twist:9,n:50,thick:.07},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'三角の回廊',p:{side:3,k:.84,twist:-12,n:34,thick:.12},colors:['#2be0a8','#0fd4ff','#2b7bff','#5b5bff','#b6f5ff']},
  {ja:'平面のうず',p:{view:'2d',side:4,k:.92,twist:7,n:60,thick:.05},colors:['#ffd773','#fff1c9','#e08b3a','#ff9a76','#ff5d8f']},
  {ja:'輪の井戸',p:{side:12,k:.89,twist:3,n:46,thick:.05},colors:['#c79bff','#8a6bff','#3aa0ff','#2de2c5','#e6d4ff']}],
 create(a){let sp=null,meshes=[],key='',phase=0;const L=1.55,V=-1.7;
  const build=()=>{const p=a.p,k=[p.side,p.star,a.e.thick.toFixed(3),p.n].join();if(k===key)return;key=k;sp??=space(a,{fov:62,distance:2,orbit:true,limit:.5,min:1.75,max:3.2});for(const m of meshes)sp.scene.remove(m);if(meshes[0])meshes[0].children[0].geometry.dispose();if(meshes[0]){meshes[0].geometry.dispose();meshes.forEach(m=>m.material.dispose())}
   const o=outline(p.side,p.star),q=1-a.e.thick,s=new THREE.Shape(o.map(v=>new THREE.Vector2(...v)));s.holes.push(new THREE.Path(o.map(v=>new THREE.Vector2(v[0]*q,v[1]*q))));const G=new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false}),N=G.attributes.normal,c=new Float32Array(N.count*3);for(let i=0;i<N.count;i++){const z=Math.abs(N.getZ(i)),v=z>.5?1:.3+.35*(.5+.5*N.getY(i));c[i*3]=c[i*3+1]=c[i*3+2]=v}G.setAttribute('color',new THREE.BufferAttribute(c,3));
   const E=new THREE.EdgesGeometry(G,20);meshes=Array.from({length:p.n+2},()=>{const m=new THREE.Mesh(G,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:true,side:THREE.DoubleSide}));m.add(new THREE.LineSegments(E,new THREE.LineBasicMaterial({transparent:true})));sp.scene.add(m);return m})};
  return {
  down:(...v)=>sp?.down(...v),move:(...v)=>sp?.move(...v),up:(...v)=>sp?.up(...v),wheel:d=>sp?.wheel(d),
  step(dt){phase+=dt*a.p.fly*.55;sp?.step(a.real||dt)},
  draw(g,t){const p=a.p,k=a.e.k,f=mod(phase,1),wrap=Math.floor(phase),tw=rad(a.e.twist);
   if(p.view==='2d'){const o=outline(p.side,p.star),R=Math.max(a.w,a.h)*1.25;g.globalCompositeOperation='lighter';for(let i=p.n;i>=-1;i--){const e=i-f,z=R*Math.pow(k,e),q=e*tw,C=a.c((i+wrap)*.055),w=clamp((p.n-e)/4)*clamp(1.6+e);if(w<=0)continue;for(const m of[1,1-a.e.thick,1-a.e.thick*.5]){g.beginPath();o.forEach(([x,y],j)=>{const X=(x*Math.cos(q)-y*Math.sin(q))*z*m,Y=-(x*Math.sin(q)+y*Math.cos(q))*z*m;j?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();g.strokeStyle=css(C,w*(m===1?.9:.45));g.lineWidth=a.l*(m===1?1.5:.8);g.stroke()}
      g.beginPath();o.forEach(([x,y],j)=>{const X=(x*Math.cos(q)-y*Math.sin(q))*z,Y=-(x*Math.sin(q)+y*Math.cos(q))*z;j?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();[...o].reverse().forEach(([x,y],j)=>{const m=1-a.e.thick,X=(x*Math.cos(q)-y*Math.sin(q))*z*m,Y=-(x*Math.sin(q)+y*Math.cos(q))*z*m;j?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();g.fillStyle=css(C,w*.35*a.e.gloss);g.fill()}return}
   build();const breathe=.05*Math.sin(t*.23);sp.view.yaw+=0;
   meshes.forEach((m,j)=>{const i=j-1,e=i-f,z=Math.pow(k,e);m.scale.setScalar(z*L);m.position.set(0,0,V+(3.05)*z);m.rotation.z=e*tw+breathe;const C=a.c((i+wrap)*.055).map(v=>v/255),pul=.55+.45*Math.sin(e*.55+t*.9),w=clamp((p.n-e)/4)*clamp(e+1),b=(.12+.88*a.e.gloss)*(.3+.7*pul)*(.35+.65*Math.pow(z,.25));m.material.color.setRGB(C[0]*b,C[1]*b,C[2]*b,THREE.SRGBColorSpace);const l=m.children[0].material,h=(.55+.45*pul)*(.3+.7*Math.pow(clamp(z),.3));l.color.setRGB(...C.map(v=>(v*.6+.4)*h),THREE.SRGBColorSpace);l.opacity=w;m.material.opacity=w;m.visible=w>.01});
   sp.render(g)},
  guide(g,label){if(a.p.view==='2d'){const R=Math.max(a.w,a.h)*1.25,k=a.p.k,f=mod(phase,1);for(let i=0;i<9;i++){const z=R*Math.pow(k,i-f)*(1-a.p.thick)*.72;if(z<a.w*.95&&z>.12)label('l'+i,z,0,i===0?'1':i===1?'k':`k^{${i}}`)}return}if(!sp)return;const f=mod(phase,1);for(let i=1;i<10;i++){const z=Math.pow(a.p.k,i-f),[x,y,ok]=sp.at(z*L*.8,0,V+3.05*z);if(ok&&Math.abs(x)<a.w*.93&&x>.1)label('l'+i,x,y,i===1?'k':`k^{${i}}`,{size:clamp(z+.35,.6,1.1)})}},
  dispose(){sp?.dispose()}
 }},
 learn:{
  about:'となり合う枠は、いつも同じ比で縮んでいます。数字は、いちばん手前を 1 とした時の大きさです。',
  tex(p){const k=p.k;return[{note:'長さの比（相似比）',tex:`1:k=1:${num(k)}`},{note:'面積の比は2乗',tex:`1:k^2=1:${num(k*k,4)}`},{note:'体積の比は3乗',tex:`1:k^3=1:${num(k**3,4)}${Math.abs(k**3-Number((k**3).toFixed(4)))>1e-9?'\\ (\\text{約})':''}`}]},
  table:p=>({head:['段','長さ','面積','体積'],rows:[0,1,2,3,4,5,10,20].filter(i=>i<p.n).map(i=>[i,...[1,2,3].map(m=>num(p.k**(i*m),4))])}),
  ask:['長さが半分（$\\dfrac{1}{2}$）になるのは、何段めですか。その時、面積はいくつですか。','相似比を 0.5 にすると、2段めの面積はもとの何倍ですか。','角の数を変えても、面積比は変わりません。なぜですか。']
 },
 check(){const area=(k,n)=>{const o=outline(n,false).map(v=>v.map(x=>x*k));let s=0;o.forEach((v,i)=>{const w=o[(i+1)%o.length];s+=v[0]*w[1]-v[1]*w[0]});return Math.abs(s/2)};return[['面積比はkの2乗',Math.abs(area(.7,5)/area(1,5)-.49)<1e-9],['頂点はどれも中心から1',outline(7,false).every(v=>Math.abs(Math.hypot(...v)-1)<1e-9)]]}
}};
