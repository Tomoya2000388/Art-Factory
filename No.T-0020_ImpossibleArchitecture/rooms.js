// 遠近法のだまし絵。部屋ごとの重力、消失点、巻き上がる街、入れ子の建物、破片の集合
import {THREE,TAU,clamp,lerp,smooth,EASE} from './base/kit.js?v=20261231-11';
import {TONES,toon,merge,cube,people,flat} from './scenes.js?v=20261231-11';
const V3=THREE.Vector3,M4=THREE.Matrix4;
// 四角い穴の開いた壁
export function wallWithHoles(c,rects,mat,depth=0){
 const {wall}=c,sh=new THREE.Shape([[-c.w/2,-5],[c.w/2,-5],[c.w/2,5],[-c.w/2,5]].map(p=>new THREE.Vector2(...p)));for(const r of rects)sh.holes.push(new THREE.Path([[r.x0,r.y0],[r.x0,r.y1],[r.x1,r.y1],[r.x1,r.y0]].map(p=>new THREE.Vector2(...p))));
 const g=c.uv(depth?new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false}).translate(0,0,-depth):new THREE.ShapeGeometry(sh)),m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;c.scene.add(m);return m;
}
const inset=(r,k)=>({...r,x0:r.x0+k,x1:r.x1-k,y0:r.y0+k,y1:r.y1-k,w:r.w-2*k,h:r.h-2*k});
export function openings(c,s){const {wall}=c;if(s.cut==='windows'&&c.windows.length)return c.windows.map(r=>inset(r,.02));if(s.cut==='grid'||c.bays.length<2){const n=s.count*2+2,m=Math.max(1,Math.round(wall.h/(wall.w/n)/1.05)),w=wall.w/n,h=wall.h/m,out=[];for(let j=0;j<m;j++)for(let i=0;i<n;i++){const x0=wall.x0+i*w,y0=wall.y0+j*h;out.push(inset({x0,y0,x1:x0+w,y1:y0+h,w,h,cx:x0+w/2,cy:y0+h/2},Math.min(w,h)*.05))}return out}return c.bays.map(r=>inset(r,Math.min(r.w,r.h)*.05))}
// ---------- 重力の違う部屋 ----------
export function gravity(c,s){
 // 横長の区画は、正方形に近い部屋に分ける
 const ops=openings(c,s).flatMap(o=>{const n=s.cut==='windows'?1:Math.max(1,Math.round(o.w/o.h/1.25)),w=o.w/n,g=Math.min(w,o.h)*.03;return Array.from({length:n},(_,i)=>{const x0=o.x0+i*w+(i?g:0),x1=o.x0+(i+1)*w-(i<n-1?g:0);return {x0,x1,y0:o.y0,y1:o.y1,w:x1-x0,h:o.h,cx:(x0+x1)/2,cy:o.cy}})});
 const keys=Object.keys(TONES),base=keys.indexOf(s.tone),mats=[0,1,4].map(k=>toon(c,{...s,get tone(){return keys[(keys.indexOf(s.tone)+k)%5]},get lineGlow(){return s.lineGlow},get winColor(){return s.winColor},get winGlow(){return s.winGlow}},{side:THREE.DoubleSide})),mat=mats[0],groups=[],r=c.rand;for(const m of mats)m.uniforms.fade.value.set(-1e3,-999);wallWithHoles(c,ops,c.wallMaterial(),.12);
 const pp=people(c,ops.length*Math.max(1,s.people),1),lamps=[];
 ops.forEach((o,i)=>{
  const g=s.gravity==='up'?0:Math.floor(r()*4),turn=g*Math.PI/2,W=g%2?o.h:o.w,H=g%2?o.w:o.h,D=Math.min(W,H)*1.15*s.depth,q=Math.min(W,H),list=[],flip=r()<.5?-1:1;
  // 床・天井・奥と左右の壁（内側を向く面）
  const P=(w,h,rx,ry,x,y,z)=>{const g=new THREE.PlaneGeometry(w,h);g.rotateX(rx);g.rotateY(ry);g.translate(x,y,z);list.push([g,-1])};P(W,D,-Math.PI/2,0,0,-H/2,-D/2);P(W,D,Math.PI/2,0,0,H/2,-D/2);P(W,H,0,0,0,0,-D);P(D,H,0,Math.PI/2,-W/2,0,-D/2);P(D,H,0,-Math.PI/2,W/2,0,-D/2);
  const n=6,sw=Math.min(W*.42,q*.75)/n,sh=q*.42/n,sx=flip*W*.5;for(let k=0;k<n;k++)list.push([cube(sx-flip*sw*(k+.5),-H/2+sh*(n-k)/2,-D+q*.2,sw,sh*(n-k),q*.36),k/n]);
  list.push([cube(sx-flip*q*.1,-H/2+sh*n+q*.2,-D+.03,q*.17,q*.4,.05),-1]);const door=cube(sx-flip*q*.1,-H/2+sh*n+q*.18,-D+.06,q*.13,q*.35,.04);
  list.push([cube(-sx*.35,H/2-q*.09,-D*.5,.03,q*.18,.03),-1]);if(W>H*1.5)list.push([cube(-sx*.55,-H/2+q*.12,-D+q*.12,q*.3,q*.24,q*.2),-1],[cube(-sx*.55,-H/2+q*.25,-D+q*.12,q*.36,q*.03,q*.24),-1]);
  const G=new THREE.Group,m=new THREE.Mesh(merge(list),mats[i%3]),glow=new THREE.MeshBasicMaterial(),lamp=new THREE.Mesh(new THREE.SphereGeometry(q*.055,16,12).translate(-sx*.35,H/2-q*.2,-D*.5),glow),dm=new THREE.Mesh(door,glow);
  // 灯りが壁に広がる様子は、奥の壁に重ねた光の円で表す
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(q*1.5,q*1.5).translate(-sx*.35,H/2-q*.2,-D+.02),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color},b:{value:new THREE.Vector2(W/2,H/2)}},vertexShader:'varying vec2 u,p;void main(){u=uv*2.-1.;p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u,p;uniform vec3 c;uniform vec2 b;void main(){if(abs(p.x)>b.x||abs(p.y)>b.y)discard;gl_FragColor=vec4(c*pow(max(0.,1.-length(u)),2.),0.);}'}));
  G.add(m,lamp,dm,halo);G.position.set(o.cx,o.cy,0);G.rotation.z=turn;c.scene.add(G);groups.push({G,W,H,D,q,flip,turn,seed:r(),tilt:new THREE.Quaternion().setFromAxisAngle(new V3(0,0,1),turn)});lamps.push([glow,halo.material.uniforms.c,r()]);
 });
 c.scene.add(pp.mesh);const w=new V3;
 return {mat:mats,pp,update(t){
  for(const m of mats){m.uniforms.pulse.value=t.p*s.laps;m.uniforms.pulseN.value=1;m.uniforms.zf.value=.11}for(const [g,h,k] of lamps){g.color.copy(c.palette(k)).multiplyScalar(s.lineGlow*2.2);h.value.copy(c.palette(k)).multiplyScalar(s.lineGlow*.6)}
  const P=Math.max(1,s.people);groups.forEach((o,i)=>{o.G.updateMatrixWorld();for(let j=0;j<P;j++){const u=(o.seed+j/P+t.p*s.laps)%1,tri=u<.5?u*2:2-u*2,x=(EASE.soft(tri)-.5)*o.W*.8;w.set(x,-o.H/2+Math.abs(Math.sin(u*40))*.03*o.q,-o.D*(.22+.18*((j*.6+o.seed)%1)));o.G.localToWorld(w);pp.set(i*P+j,w,u<.5?Math.PI/2:-Math.PI/2,s.people?o.q*.42:0,o.tilt)}})
 }};
}
// ---------- ばらばらの消失点 ----------
export function vanish(c,s){
 const ops=openings(c,s),mat=toon(c,s,{side:THREE.DoubleSide}),objs=[];mat.uniforms.fade.value.set(-1e3,-999);wallWithHoles(c,ops,c.wallMaterial(),.1);
 for(const o of ops){
  const q=Math.min(o.w,o.h),n=14,L=q*1.1*s.depth,list=[],a=q*.06;const P=(w,h,rx,ry,x,y,z,t)=>{const g=new THREE.PlaneGeometry(w,h);g.rotateX(rx);g.rotateY(ry);g.translate(x,y,z);list.push([g,t])};
  for(let k=0;k<n;k++){const z=-L*(k+.5),t=k/n;P(o.w,L,-Math.PI/2,0,0,-o.h/2,z,t);P(o.w,L,Math.PI/2,0,0,o.h/2,z,t);P(L,o.h,0,Math.PI/2,-o.w/2,0,z,t);P(L,o.h,0,-Math.PI/2,o.w/2,0,z,t);for(const [w,h,x,y] of [[o.w,a,0,-o.h/2+a/2],[o.w,a,0,o.h/2-a/2],[a,o.h,-o.w/2+a/2,0],[a,o.h,o.w/2-a/2,0]])list.push([cube(x,y,-L*(k+1),w,h,a*2),t])}
  const end=new THREE.Mesh(new THREE.PlaneGeometry(o.w,o.h).translate(0,0,-L*n),new THREE.MeshBasicMaterial()),m=new THREE.Mesh(merge(list),mat);m.frustumCulled=end.frustumCulled=false;const G=new THREE.Group;G.add(m,end);G.matrixAutoUpdate=false;c.scene.add(G);objs.push({G,o,end,a:c.rand()*TAU,b:c.rand()});
 }
 return {mat:[mat],update(t){mat.uniforms.zf.value=.1/s.depth;mat.uniforms.pulse.value=t.p*Math.max(1,s.laps);mat.uniforms.pulseN.value=2;mat.uniforms.pw.value=5;for(const v of objs){
  // 奥へ行くほど横にずらすと、その窓だけ別の消失点を持つ。視点側のずれも打ち消しておく
  const D=c.eye.z,b=[(c.eye.x-v.o.cx)/D,(c.eye.y-v.o.cy)/D],a=v.a+t.p*TAU*(v.b<.5?-1:1)*Math.max(1,Math.round(s.laps)),k=s.vpMove*.5,x=Math.cos(a)*k*v.o.w/D*1.2,y=Math.sin(a)*k*v.o.h/D*1.2;
  v.G.matrix.set(1,0,b[0]-x*1.6,v.o.cx,0,1,b[1]-y*1.6,v.o.cy,0,0,1,0,0,0,0,1);v.G.matrixWorldNeedsUpdate=true;v.end.material.color.copy(c.palette(v.b+t.p)).multiplyScalar(s.lineGlow*.9)}}};
}
// ---------- 巻き上がる街 ----------
export function city(c,s){
 const mat=toon(c,s,{windows:1,grid:2.4}),r=c.rand,R=c.wall.h*1.75,rows=32,per=8,W=c.w*2.4,cols=Math.round(W/2.3),plan=[];mat.uniforms.fade.value.set(-1e3,-999);mat.uniforms.fogK.value=.018;
 for(let j=0;j<per;j++)for(let i=0;i<cols;i++)plan.push({j,x:(i+.5)/cols*W-W/2,w:1.15+r()*.75,d:1.1+r()*.7,h:(.8+4.6*r()**2.2)*(j%4===3?.5:1),skip:j%4===0||i%7===3});
 const use=plan.filter(p=>!p.skip),n=use.length*rows/per,m=new THREE.InstancedMesh(flat(new THREE.BoxGeometry(1,1,1).translate(0,.5,0)),mat,n),G=new THREE.Group,M=new M4,S=new M4,Q=new M4;let k=0;
 for(let a=0;a<rows/per;a++)for(const p of use){M.makeRotationX((a*per+p.j)/rows*TAU).multiply(Q.makeTranslation(p.x,-R,0)).multiply(S.makeScale(p.w,p.h,p.d));m.setMatrixAt(k++,M)}
 // 地面と、道を走る光
 const ground=new THREE.Mesh(new THREE.CylinderGeometry(R,R,W,96,1,true).rotateZ(Math.PI/2),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:new THREE.Color},f:{value:new THREE.Color},l:{value:new THREE.Color},t:{value:0},rows:{value:rows},W:{value:W},eye:{value:new V3},cols:{value:cols}},vertexShader:'varying vec2 u;varying vec3 w;varying vec3 o;void main(){u=uv;o=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`varying vec2 u;varying vec3 w,o;uniform vec3 a,f,l,eye;uniform float t,rows,W,cols;float h(float p){return fract(sin(p*127.1)*43758.5);}
void main(){float g=atan(o.z,-o.y)/6.2831853*rows,x=o.x;float j=floor(g+.5),e=g-j,k=mod(j,4.);vec3 c=a;if(k<.5){for(int i=0;i<2;i++){float s=i==0?1.:-1.;float d=abs(e-s*.2);float ph=fract(x*.09*s-t*3.+h(mod(j,8.)+float(i)));c+=l*exp(-d*22.)*(pow(ph,9.)*3.+.07);}}float q=(x/W+.5)*cols-3.5;q=abs(mod(q+3.5,7.)-3.5);c+=l*exp(-abs(q-.12)*16.)*(pow(fract(g*.125+t*2.),7.)*2.2+.05);gl_FragColor=vec4(mix(f,c,exp(-distance(eye,w)*.018)),1.);}`}));
 m.frustumCulled=ground.frustumCulled=false;G.add(m,ground);G.position.set(c.wall.cx,c.wall.cy,-R*.32);c.scene.add(G);const tilt=new THREE.Group;c.scene.add(tilt);tilt.add(G);
 return {mat:[mat],update(t){G.rotation.x=(s.down?1:-1)*t.p*Math.max(1,s.laps)*TAU*per/rows;const u=ground.material.uniforms;u.a.value.copy(mat.uniforms.side.value).multiplyScalar(.5);u.f.value.copy(mat.uniforms.far.value);u.l.value.copy(c.palette(t.p)).multiplyScalar(s.lineGlow*1.6);u.t.value=t.p;u.eye.value.copy(c.eye);mat.uniforms.pulse.value=-1}};
}
// ---------- 建物の中の建物 ----------
export function droste(c,s){
 const {wall}=c,k=s.nest,w=wall.w*k,h=wall.h*k,best=s.cut==='windows'&&c.windows.length?c.windows.reduce((a,b)=>Math.hypot(b.cx-wall.cx,b.cy-wall.cy)<Math.hypot(a.cx-wall.cx,a.cy-wall.cy)?b:a):wall,cx=wall.cx+(best.cx-wall.cx),cy=wall.cy+(best.cy-wall.cy),hole={x0:cx-w/2,x1:cx+w/2,y0:cy-h/2,y1:cy+h/2,w,h,cx,cy},mat=c.wallMaterial();
 const sh=new THREE.Shape([[wall.x0,wall.y0],[wall.x1,wall.y0],[wall.x1,wall.y1],[wall.x0,wall.y1]].map(p=>new THREE.Vector2(...p)));sh.holes.push(new THREE.Path([[hole.x0,hole.y0],[hole.x0,hole.y1],[hole.x1,hole.y1],[hole.x1,hole.y0]].map(p=>new THREE.Vector2(...p))));
 // 不動点を中心に、同じ壁を k 倍ずつ小さくして重ねる
 const fx=(cx-k*wall.cx)/(1-k),fy=(cy-k*wall.cy)/(1-k),g=c.uv(new THREE.ExtrudeGeometry(sh,{depth:wall.h*.02,bevelEnabled:false})).translate(-fx,-fy,0),fr=[],t=h*.07;for(const [x,y,a,b] of [[cx,hole.y1+t/2,w+t*2,t],[cx,hole.y0-t/2,w+t*2,t],[hole.x0-t/2,cy,t,h],[hole.x1+t/2,cy,t,h]])fr.push([cube(x-fx,y-fy,wall.h*.03,a,b,wall.h*.07),0]);
 const fg=merge(fr),fm=new THREE.MeshStandardMaterial({roughness:.4,metalness:.3}),n=Math.ceil(Math.log(.004)/Math.log(k))+3,L=[];for(let i=0;i<n;i++){const o=new THREE.Group,a=new THREE.Mesh(g,mat),b=new THREE.Mesh(fg,fm);a.castShadow=a.receiveShadow=b.castShadow=b.receiveShadow=true;o.add(a,b);c.scene.add(o);L.push(o)}
 return {mat:[],update(t){const z=(t.p*Math.max(1,s.laps)*(s.down?-1:1))%1,q=((z%1)+1)%1,near=2;fm.color.set(s.wallColor);fm.emissive.copy(c.palette(t.p)).multiplyScalar(s.lineGlow*.5);L.forEach((o,i)=>{const e=i-near-q+1-0,v=Math.pow(k,e);o.position.set(fx,fy,-(i-near-q+1)*wall.h*.05*s.depth);o.scale.set(v,v,Math.min(v,3));o.rotation.z=e*s.spin*Math.PI/180;o.visible=v<60})}};
}
// ---------- 破片の集合（決まった視点でだけ、建物に見える） ----------
export function shards(c,s){
 const {wall}=c,r=c.rand,list=[],mat=c.wallMaterial(),side=new THREE.MeshStandardMaterial({roughness:.8});const cut=(b,d)=>{const w=b[2]-b[0],h=b[3]-b[1],goal=wall.h/(1.6+s.count*.9);if(d>9||(w<goal&&h<goal)||(d>3&&r()<.06)){list.push(b);return}const k=.36+r()*.28;if(w>h*1.1){const x=b[0]+w*k;cut([b[0],b[1],x,b[3]],d+1);cut([x,b[1],b[2],b[3]],d+1)}else{const y=b[1]+h*k;cut([b[0],b[1],b[2],y],d+1);cut([b[0],y,b[2],b[3]],d+1)}};cut([wall.x0,wall.y0,wall.x1,wall.y1],0);
 const sx=s.eyeX*c.w/2,sy=s.eyeY*5,D=s.persp*c.w,E=new V3(sx,sy,D),objs=list.map(b=>{const g=new THREE.BoxGeometry(b[2]-b[0],b[3]-b[1],1).translate((b[0]+b[2])/2,(b[1]+b[3])/2,-.5),p=g.attributes.position;c.uv(g);
  // 奥の面は、基準の視点から見た視線に沿って広げる。そこからは側面が見えず、すき間のない壁に見える
  for(let i=0;i<p.count;i++){const k=p.getZ(i)<-.5?1+.35/D:1;p.setXYZ(i,(p.getX(i)-sx)*k,(p.getY(i)-sy)*k,-D*k)}g.computeVertexNormals();const o=new THREE.Mesh(g,[side,side,side,side,mat,side]);o.position.copy(E);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;c.scene.add(o);return {o,m:Math.exp((r()*2-1)*.75*s.depth)}});
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(c.w*6,60).translate(0,0,-D*1.6),new THREE.MeshBasicMaterial({color:'#000'}));c.scene.add(floor);
 return {mat:[],own:true,update(t){
  // 前半は建物のまま、後半に視点が動いて、奥行きのばらばらな破片だったと分かる
  const q=clamp((t.p-.22)/.78),amt=Math.sin(q*Math.PI)**.7,a=q*TAU,sw=s.reveal/40;c.setEye(sx+Math.sin(a)*amt*c.w*.62*sw,sy+(1-Math.cos(a))*.5*amt*c.h*.8*sw,D);c.sun.shadow.intensity=s.shadow*smooth(0,.25,amt);side.color.set(s.wallColor).multiplyScalar(.55);
  const e=smooth(0,.05,amt);for(const v of objs)v.o.scale.setScalar(v.m);side.emissive.copy(c.palette(t.p)).multiplyScalar(s.lineGlow*.35*e)}};
}
// ---------- 無限の梁 ----------
export function lattice(c,s){
 const mat=toon(c,s,{windows:0});mat.uniforms.far0.value=1;const u=c.wall.h*.85,b=u*.13,list=[],n=7;mat.uniforms.fade.value.set(-1e3,-999);mat.uniforms.fogK.value=.03/s.depth;list.push([cube(0,0,0,b*1.7,b*1.7,b*1.7),0],[cube(u/2,0,0,u,b,b),x=>x/u],[cube(0,u/2,0,b,u,b),(x,y)=>y/u],[cube(0,0,-u/2,b,b,u),(x,y,z)=>-z/u]);
 const nx=Math.ceil(c.w/u*1.6)+4,ny=9,nz=14,m=new THREE.InstancedMesh(merge(list),mat,nx*ny*nz),M=new M4;let k=0;for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)m.setMatrixAt(k++,M.makeTranslation((x-(nx-1)/2)*u,(y-(ny-1)/2)*u,-(z-1)*u));m.frustumCulled=false;const G=new THREE.Group;G.add(m);c.scene.add(G);
 return {mat:[mat],update(t){const q=t.p*Math.max(1,s.laps)*2,f=v=>(v%1+1)%1;m.position.set((f(-q*.5+.5)-.5)*u*(1),(f(q*.5+.5)-.5)*u,f(q*(s.down?-1:1))*u-u*.9);G.position.set(c.wall.cx,c.wall.cy,0);G.rotation.set(0,0,Math.sin(t.p*TAU)*.12*s.vpMove);mat.uniforms.pulse.value=t.p*Math.max(1,s.laps)*2;mat.uniforms.pulseN.value=1;mat.uniforms.pw.value=6}};
}
