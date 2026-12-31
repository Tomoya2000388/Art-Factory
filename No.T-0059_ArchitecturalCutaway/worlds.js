// 窓の奥の世界。部屋 r = {x0,x1,y0,y1,w,h,cx,cy,D,q,rand,air,ref,pal,group,mat(o),add(geo,mat),every(秒)}
// 1本の映像の終わりで動きが元に戻るよう、周期は every() で整数回にそろえる
import {THREE,TAU,clamp,lerp} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-13';
import {Solid,NOISE,stencil} from './solid.js?v=20261231-13';
const V3=THREE.Vector3,C=(h,k=1)=>new THREE.Color(h).multiplyScalar(k),pick=(r,a)=>a[Math.floor(r.rand()*a.length)%a.length];
const M=new THREE.Matrix4,P=new V3,S=new V3,Q=new THREE.Quaternion,E=new THREE.Euler;
const at=(mesh,i,x,y,z,s,rx=0,ry=0,rz=0)=>{Array.isArray(s)?S.set(...s):S.set(s,s,s);mesh.setMatrixAt(i,M.compose(P.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S))};
function air(r,{lp,lc='#ffffff',lk=2.4,lr=1.6,top='#30343c',bot='#1a1512',fog='#000',fd=0,ao=1,dir,dv}){
 const a=r.air;a.uLp.value.set(...lp);r.lc=C(lc,lk);a.uLr.value=lr*r.q;a.uAt.value.set(top);a.uAb.value.set(bot);a.uFog.value.set(fog);a.uFd.value=fd/r.q;a.uAo.value=ao;a.uB0.value.set(r.x0,r.y0,-r.D);a.uB1.value.set(r.x1,r.y1,0);a.uQ.value=r.q;if(dir)r.dir=C(...dir);if(dv)a.uDv.value.set(...dv).normalize();
}
// いちばん奥の景色
function backdrop(r,frag,z=-r.D,uni={}){
 const W=r.w*1.5+Math.abs(z)*4+r.q*4,H=r.h*1.5+Math.abs(z)*3+r.q*4,m=stencil(new THREE.ShaderMaterial({uniforms:{...r.air,...uni},vertexShader:'varying vec2 p;uniform float uQ;void main(){vec4 w=modelMatrix*vec4(position,1.);p=position.xy/uQ;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`varying vec2 p;uniform float uT,uE,uOpen;uniform vec3 uC0,uC1,uFog;${NOISE}\nvoid main(){vec3 c=vec3(0.);${frag}\ngl_FragColor=vec4(c*min(uOpen,1.5),1.);}`}),r.ref),o=new THREE.Mesh(new THREE.PlaneGeometry(W,H),m);o.position.set(r.cx,r.cy,z);o.renderOrder=-3;r.group.add(o);return o;
}
// 光の粒・もや。位置と大きさを毎コマ決める、手前を向いた板
function sprites(r,n,frag,{add=true,order=5}={}){
 const g=new THREE.InstancedBufferGeometry,b=new THREE.PlaneGeometry(1,1);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv);const A=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4),B=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);g.setAttribute('a',A);g.setAttribute('b',B);g.instanceCount=n;
 const m=stencil(new THREE.ShaderMaterial({uniforms:{...r.air,uCut:{value:1}},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,vertexShader:'attribute vec4 a,b;varying vec2 u;varying vec4 k;varying float vW;void main(){u=uv*2.-1.;k=b;vec4 w=modelMatrix*vec4(a.xyz,1.);w.xy+=position.xy*a.w*vec2(max(1.,b.w),1.);vW=w.z;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`varying vec2 u;varying vec4 k;varying float vW;uniform float uT,uE,uOpen,uCut;uniform vec3 uC0,uC1;${NOISE}\nvoid main(){if(uCut>.5&&vW>0.)discard;float d=length(u),a=0.;vec3 c=k.rgb;${frag}\ngl_FragColor=vec4(c*a*uOpen,a);}`}),r.ref),o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;r.group.add(o);
 return {o,set(i,x,y,z,s,c,w=0){A.setXYZW(i,x,y,z,s);B.setXYZW(i,c.r,c.g,c.b,w)},flush(){A.needsUpdate=B.needsUpdate=true}};
}
const GLOW='a=pow(max(0.,1.-d),2.5);';
const motes=(r,n,size,color,k=1)=>{const s=sprites(r,n,GLOW),L=Array.from({length:n},()=>[r.rand(),r.rand(),r.rand(),r.rand(),r.rand()]),c=C(color,k),v=new THREE.Color;return t=>{const e=r.every(16,t);L.forEach((l,i)=>{const a=(l[3]+t.p*e)*TAU,f=Math.max(.15,Math.sin(a*2+l[4]*9)*.5+.5);s.set(i,r.x0+r.w*l[0]+Math.sin(a+l[1]*6)*r.q*.12,r.y0+r.h*l[1]+Math.cos(a+l[0]*6)*r.q*.1,-r.D*(.05+.9*l[2]),size*r.q*(.5+l[4]),v.copy(c).multiplyScalar(f))});s.flush()}};
const inst=(r,geo,n,o={})=>{const m=new THREE.InstancedMesh(geo,r.mat(o),n);m.frustumCulled=false;r.group.add(m);return m};
const bays=(r,k)=>{const n=Math.max(1,Math.round(r.w/(r.q*k))),w=r.w/n;return Array.from({length:n},(_,i)=>({x:r.x0+w*(i+.5),w,i,n}))};

// ---------- 洋室 ----------
function parlor(r){
 const {q,D}=r,o=new Solid,th=pick(r,[['#3d6b63','#7a4a26','#d9b36a'],['#7c2f35','#6a3d20','#e0b870'],['#34527a','#80532e','#e6c27c'],['#6b5a86','#5d3a24','#d8b27a'],['#b98a4a','#5a3520','#f0d9a0']]),y=r.y0;
 o.room(r.x0,y,-D,r.x1,r.y1,0,{floor:'#8a5a33',ceil:'#cdbfa8',back:th[0],side:th[0],pf:'wood',pb:'paper',ps:'paper'});
 // 腰壁・回り縁
 for(const z of [-D+q*.015])o.box(r.cx,y+q*.13,z,r.w,q*.26,q*.03,'#e2d5bd'),o.box(r.cx,y+q*.265,z+q*.012,r.w,q*.02,q*.05,'#efe4cf'),o.box(r.cx,r.y1-q*.025,z+q*.01,r.w,q*.05,q*.05,'#efe4cf');
 for(const x of [r.x0+q*.012,r.x1-q*.012])o.box(x,y+q*.13,-D/2,q*.025,q*.26,D,'#e2d5bd'),o.box(x,r.y1-q*.025,-D/2,q*.04,q*.05,D,'#efe4cf');
 const lamps=[];
 for(const b of bays(r,1.5)){
  const x=b.x,z=-D+q*.02,k=(b.i+Math.floor(r.rand()*3))%3;
  if(k===0){ // 暖炉
   o.box(x,y+q*.2,z+q*.06,q*.62,q*.4,q*.14,'#d8d0c2').box(x,y+q*.41,z+q*.09,q*.72,q*.035,q*.2,'#ece5d8').box(x,y+q*.16,z+q*.135,q*.34,q*.28,q*.01,'#120b08');
   for(let i=0;i<7;i++)o.ball(x+(i-3)*q*.04,y+q*(.07+.02*(i%2)),z+q*.15,q*.03,'#ff7a22',{e:2.6,s:.1+i*.13,sy:1.6+(i%3)*.6,n:8});o.box(x,y+q*.68,z+q*.02,q*.44,q*.36,q*.025,th[2],{g:.7}).box(x,y+q*.68,z+q*.034,q*.37,q*.29,q*.01,'#8fa6b5',{g:1});
  }else if(k===1){ // 扉
   o.box(x,y+q*.36,z+q*.01,q*.44,q*.74,q*.05,'#efe4cf').box(x,y+q*.35,z+q*.03,q*.36,q*.68,q*.03,th[1],{p:'wood'});for(const [a,c,h] of [[-1,.52,.24],[1,.52,.24],[-1,.2,.28],[1,.2,.28]])o.box(x+a*q*.08,y+q*c,z+q*.05,q*.11,q*h,q*.012,'#a3683a');o.ball(x+q*.145,y+q*.34,z+q*.06,q*.014,th[2],{g:1});
  }else{ // 本棚
   o.box(x,y+q*.37,z+q*.07,q*.6,q*.74,q*.16,th[1],{p:'wood'});for(let j=0;j<4;j++){o.box(x,y+q*(.12+.17*j),z+q*.1,q*.54,q*.14,q*.11,'#2a170c');let bx=-q*.255;while(bx<q*.235){const w=q*(.014+.018*r.rand()),h=q*(.085+.045*r.rand());o.box(x+bx+w/2,y+q*(.052+.17*j)+h/2,z+q*.16,w*.9,h,q*.07,pick(r,['#8e2b2b','#2d5a7a','#c79a45','#3c6b46','#6b3f77','#d8cbb0']));bx+=w}}
  }
  // ソファと机、敷物
  const fx=x+(r.rand()-.5)*b.w*.2,fz=-D*.52,cs=pick(r,['#a8443c','#3f7f86','#c98f3c','#5b6aa0']);o.box(fx,y+q*.006,fz+q*.1,q*.95,q*.012,q*.62,cs).box(fx,y+q*.008,fz+q*.1,q*.86,q*.014,q*.53,'#e6d6b4');
  o.box(fx,y+q*.12,fz-q*.1,q*.62,q*.12,q*.26,cs).box(fx,y+q*.24,fz-q*.21,q*.62,q*.24,q*.08,cs);for(const a of [-1,1])o.box(fx+a*q*.31,y+q*.16,fz-q*.1,q*.07,q*.2,q*.28,cs).ball(fx+a*q*.13,y+q*.23,fz-q*.13,q*.075,'#f0dfb8',{sz:.5,n:10});
  o.cyl(fx,y+q*.15,fz+q*.24,q*.15,q*.02,th[1],{g:.6,n:24}).cyl(fx,y+q*.07,fz+q*.24,q*.02,q*.14,'#3c2413').ball(fx,y+q*.19,fz+q*.24,q*.032,th[2],{g:.8}).ball(fx,y+q*.245,fz+q*.24,q*.045,'#5f9b55',{n:7});
  o.rod([x,r.y1,-D*.5],[x,r.y1-q*.17,-D*.5],q*.006,'#5a4520').cyl(x,r.y1-q*.2,-D*.5,q*.12,q*.09,'#ffe0a0',{top:.55,e:1.5,n:20});lamps.push(x);
 }
 air(r,{lp:[lamps[lamps.length>>1],r.y1-q*.32,-D*.5],lc:'#ffd9a0',lk:2.6,lr:Math.max(1.2,r.w/q*.75),top:'#4a3c30',bot:'#4a3526'});r.solid(o);
 return ()=>{};
}
// ---------- 図書館 ----------
function library(r){
 const {q}=r,D=r.D*1.6,o=new Solid,y=r.y0,n=Math.max(2,Math.round(D/(q*.55))),d=D/n;r.D=D;
 o.room(r.x0,y,-D,r.x1,r.y1,0,{floor:'#6d3f22',ceil:'#2c1c12',back:'#241209',side:'#2a170d',pf:'wood'});
 const shelf=(x,z,w,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),put=(a,b,e,sw,sh,sd,col,o2)=>o.box(x+a*c+e*s,y+b,z-a*s+e*c,sw,sh,sd,col,{r:[0,ry,0],...o2}),rows=Math.max(4,Math.round(r.h/(q*.17))),h=r.h/rows;
  for(const a of [-1,1])put(a*w/2,r.h/2,q*.05,q*.035,r.h,q*.13,'#7a4825',{p:'wood'});
  for(let j=0;j<rows;j++){put(0,h*j+q*.008,q*.05,w,q*.018,q*.12,'#8a552e');let b=-w/2+q*.03;while(b<w/2-q*.03){const bw=q*(.014+.02*r.rand()),bh=h*(.55+.32*r.rand());if(r.rand()<.94)put(b+bw/2,h*j+q*.018+bh/2,q*.05,bw*.92,bh,q*.09,pick(r,['#8c2a24','#254d6e','#b98a35','#2f5d3c','#5c3568','#c9b98f','#7d3f1c','#1f3a3a']),{g:.3});b+=bw}}};
 for(let i=0;i<n;i++){shelf(r.x0+q*.01,-d*(i+.5),d,Math.PI/2);shelf(r.x1-q*.01,-d*(i+.5),d,-Math.PI/2)}for(const b of bays(r,.75))shelf(b.x,-D+q*.01,b.w,0);
 const L=[];for(const b of bays(r,1.6))for(let i=0;i<n;i+=2)L.push([b.x,-d*(i+1)]);for(const [x,z] of L)o.rod([x,r.y1,z],[x,r.y1-q*.2,z],q*.005,'#c79a45').ball(x,r.y1-q*.24,z,q*.045,'#ffd48a',{e:1.9,n:12}).ring(x,r.y1-q*.24,z,q*.06,q*.006,'#c79a45',{r:[Math.PI/2,0,0],g:1});
 o.rod([r.x0+q*.12,y+r.h*.9,-d*1.2],[r.x0+q*.3,y,-d*1.2],q*.012,'#c58a4a').rod([r.x0+q*.12,y+r.h*.9,-d*1.6],[r.x0+q*.3,y,-d*1.6],q*.012,'#c58a4a');for(let i=1;i<9;i++){const k=i/9,x=r.x0+q*lerp(.3,.12,k),h=y+r.h*.9*k;o.rod([x,h,-d*1.2],[x,h,-d*1.6],q*.009,'#c58a4a')}
 air(r,{lp:[r.cx,r.y1-q*.3,-D*.4],lc:'#ffc77a',lk:2.6,lr:Math.max(1.7,r.w/q*.7),top:'#3a2a1c',bot:'#3a2415',fog:'#1a0d06',fd:.12});r.solid(o);
 // 宙を漂う本
 const bk=new Solid;for(const a of [-1,1])bk.box(a*.21,.06,0,.44,.05,.62,'#8c2a24',{r:[0,0,a*.5]}).box(a*.2,.1,0,.4,.05,.56,'#efe3c6',{r:[0,0,a*.5]});const N=Math.min(24,Math.round(4*r.w/q+3)),m=inst(r,bk.build(),N),K=Array.from({length:N},()=>[r.rand(),r.rand(),r.rand(),r.rand()]),dust=motes(r,Math.min(60,Math.round(18*r.w/q)),.02,'#ffcf8a',1.3);
 return t=>{const e=r.every(14,t);K.forEach((k,i)=>{const a=(k[3]+t.p*e)*TAU;at(m,i,r.x0+r.w*(.2+.6*k[0])+Math.sin(a)*q*.12,r.y0+r.h*(.3+.4*k[1])+Math.cos(a*2)*q*.03,-D*(.12+.6*k[2]),q*.13*(1+.12*Math.sin(a*6)),.5+Math.sin(a)*.3,a,.2*Math.cos(a))});m.instanceMatrix.needsUpdate=true;dust(t)};
}
// ---------- 宇宙 ----------
function space(r){
 const {q}=r;r.D*=3;const D=r.D;
 backdrop(r,`vec2 v=p*.42;float a=fbm(vec3(v,1.+.0*uT)),b=fbm(vec3(v*1.7+a*2.,4.));c=vec3(.004,.006,.02)+mix(uC0,uC1,smoothstep(.3,.65,b))*pow(smoothstep(.36,.85,a),1.6)*1.15;c+=vec3(1.,.9,.8)*pow(b,6.)*1.4;
 for(int i=0;i<3;i++){float s=3.5+float(i)*4.;vec2 g=p*s,id=floor(g),f=fract(g)-.5;float h=h1(vec3(id,float(i)));vec2 o=vec2(h1(vec3(id,9.)),h1(vec3(id,5.)))-.5;float d=length(f-o*.7);c+=vec3(.85,.92,1.)*step(.55,h)*pow(max(0.,1.-d*(7.-float(i))),4.)*(1.2+1.6*h)*(.7+.3*sin(uT*6.2832*3.+h*50.));}`);
 air(r,{lp:[r.x0-q,r.y1+q,-D*.1],lc:'#fff0dc',lk:0,lr:4,top:'#0c1220',bot:'#05060c',ao:0,dir:['#fff0dc',2.3],dv:[-.75,.5,.45]});
 // 惑星（模様は頂点の色）
 const o=new Solid,pc=pick(r,[['#c98a55','#f0d6a8','#8d4a2e'],['#3f7fc4','#dfeefa','#2d5a46'],['#8a5fc0','#f0b8d8','#4a2f7a'],['#4fb0a0','#e6f2c8','#246a78']]),R=q*.62,px=r.cx+(r.w>q*2?(r.rand()-.5)*r.w*.5:q*.18),py=r.cy+q*.08,pz=-D*.62,g=new THREE.SphereGeometry(1,64,40).toNonIndexed(),ps=new Solid,sd=r.rand()*9,cc=new THREE.Color,a=C(pc[0]),b=C(pc[1]),d=C(pc[2]);
 ps.raw({p:g.attributes.position.array,n:g.attributes.normal.array},new THREE.Matrix4().makeScale(R,R,R),'#fff',{tint:v=>{const w=Math.sin(v.y*9+sd+Math.sin(v.x*3+v.z*2+sd)*.7+Math.sin(v.z*7)*.2)*.5+.5,e=Math.sin(v.y*23+Math.sin(v.x*5+sd)*.8)*.5+.5;return cc.copy(a).lerp(b,w*.8).lerp(d,e*.45)}});g.dispose();
 const planet=new THREE.Mesh(ps.build(),r.mat());planet.position.set(px,py,pz);r.group.add(planet);const tilt=new THREE.Group;tilt.position.copy(planet.position);tilt.rotation.set(1.25,.35,0);r.group.add(tilt);
 const rg=new Solid;for(let i=0;i<7;i++)rg.ring(0,0,0,R*(1.35+i*.09),R*.036,i%2?pc[1]:pc[0],{sz:.05,n:72});const ring=new THREE.Mesh(rg.build(),r.mat());ring.scale.z=.12;tilt.add(ring);
 const rim=sprites(r,2,'float e=smoothstep(.74,.8,d);a=e*pow(max(0.,1.-(d-.76)/.24),3.)*.7;');
 const rock=new Solid;{const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=new V3().fromBufferAttribute(p,i),k=.75+.35*Math.sin(v.x*3.1+1)*Math.cos(v.y*2.7)+.18*Math.sin(v.z*6+v.x*4);p.setXYZ(i,v.x*k*1.2,v.y*k*.85,v.z*k)}g.computeVertexNormals();const n=g.index?g.toNonIndexed():g;rock.raw({p:n.attributes.position.array,n:n.attributes.normal.array},new THREE.Matrix4,'#8d8279',{p:'rock'})}
 const N=Math.min(90,Math.round(16*r.w/q+10)),m=inst(r,rock.build(),N),K=Array.from({length:N},()=>[r.rand(),r.rand(),r.rand(),r.rand(),r.rand()]);
 return t=>{const e=r.every(40,t),f=r.every(9,t);planet.rotation.y=t.p*TAU*e;rim.set(0,px,py,pz,R*2.6,C(pc[1],.9));rim.set(1,px,py,pz,0,C('#000'));rim.flush();K.forEach((k,i)=>{const x=((k[0]+t.p*e*(.0+1))%1)*1.6-.3,z=-D*(.06+.72*k[2]);at(m,i,r.x0+(x-.0)*r.w*1+(x-.5)*q*2,r.y0+r.h*(k[1]*1.5-.25),z,q*(.02+.085*k[4]**3),k[3]*6+t.p*TAU*f,k[0]*9+t.p*TAU*f,k[1]*5)});m.instanceMatrix.needsUpdate=true};
}
// ---------- 海 ----------
export function fishGeo(a='#ff8a3c',b='#fff2dc'){const o=new Solid;o.ball(0,0,0,.5,a,{sx:.42,sy:.62,sz:1,n:14});for(const z of [.22,-.08])o.ball(0,0,z,.36,b,{sx:.6,sy:.88-Math.abs(z)*.3,sz:.16,n:12});const t=new THREE.ConeGeometry(.34,.42,4).toNonIndexed();o.raw({p:t.attributes.position.array,n:t.attributes.normal.array},new THREE.Matrix4().makeRotationX(Math.PI/2).premultiply(new THREE.Matrix4().makeScale(.18,1,1)).premultiply(new THREE.Matrix4().makeTranslation(0,0,-.6)),a);o.raw({p:t.attributes.position.array,n:t.attributes.normal.array},new THREE.Matrix4().makeScale(.12,.6,.9).premultiply(new THREE.Matrix4().makeTranslation(0,.33,-.04)),a);for(const x of [-1,1])o.ball(x*.17,.08,.3,.06,'#101418',{n:8,g:1});return o.build()}
export const SWIM='wv.x+=sin(uT*6.2832*24.+position.z*3.+instanceMatrix[3].x*3.+instanceMatrix[3].y*5.)*(.5-position.z)*.16*length(instanceMatrix[0].xyz);';
function ocean(r){
 const {q}=r;r.D*=2;const D=r.D,y=r.y0-q*.1;
 backdrop(r,`float v=clamp(p.y*.32+.5,0.,1.);c=mix(vec3(.002,.02,.06),vec3(.03,.32,.46),v*v);float w=p.x*.8+p.y*.35;float s=0.;for(int i=0;i<3;i++){float f=float(i);s+=pow(max(0.,sin(w*(1.7+f*1.3)+f*2.+sin(uT*6.2832+f)*.5)),7.);}c+=vec3(.12,.5,.55)*s*v*v*.7;`);
 const o=new Solid,sand=new THREE.PlaneGeometry(r.w+D*2,D*1.1,60,30).rotateX(-Math.PI/2).toNonIndexed(),p=sand.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/q,z=p.getZ(i)/q;p.setY(i,(Math.sin(x*2.1+Math.sin(z*3))*.035+Math.sin(z*5+x)*.02+Math.max(0,-z-D/q*.2)*.12)*q)}sand.computeVertexNormals();o.raw({p:p.array,n:sand.attributes.normal.array},new THREE.Matrix4().makeTranslation(r.cx,y+q*.02,-D*.55),'#a8976a',{p:'grass'});sand.dispose();
 for(const b of bays(r,.55)){const n=2+Math.floor(r.rand()*3);for(let i=0;i<n;i++){const x=b.x+(r.rand()-.5)*b.w,z=-D*(.15+.5*r.rand()),s=q*(.05+.09*r.rand()),k=pick(r,['#e0507a','#ff8f4a','#b05ad0','#e8c24a','#5ad0b0']);if(r.rand()<.5){for(let j=0;j<9;j++){const a=r.rand()*TAU,e=.5+r.rand()*.8;o.rod([x,y,z],[x+Math.cos(a)*s*e,y+s*(1.2+r.rand()),z+Math.sin(a)*s*e],s*.13,k,{top:.6}).ball(x+Math.cos(a)*s*e,y+s*(1.2+.5),z+Math.sin(a)*s*e,s*.16,k,{n:7})}}else o.ball(x,y+s*.3,z,s*1.1,'#5d6a70',{p:'rock',sy:.7}).ball(x+s*.6,y+s*.5,z+s*.4,s*.5,k,{n:9,sy:.8})}}
 r.solid(o);air(r,{lp:[r.cx,r.y1+q*.6,-D*.3],lc:'#c8f4ff',lk:1.2,lr:3+r.w/q*.4,top:'#1b6a86',bot:'#062434',fog:'#04304a',fd:.34,ao:.3,dir:['#d8f6ff',.9],dv:[0,1,.45]});r.air.uCaus.value=1.2;
 // 海藻
 const kg=new THREE.PlaneGeometry(.12,1,1,12).translate(0,.5,0),ks=new Solid,kn=kg.toNonIndexed();ks.raw({p:kn.attributes.position.array,n:kn.attributes.normal.array},new THREE.Matrix4,'#3f9a4a');const kN=Math.min(120,Math.round(16*r.w/q+8)),kelp=inst(r,ks.build(),kN,{side:THREE.DoubleSide,warp:'{float h=position.y;wv.x+=sin(uT*6.2832*3.+h*5.+instanceMatrix[3].x*4.)*h*.11*uQ;}'});for(let i=0;i<kN;i++)at(kelp,i,r.x0+r.w*(r.rand()*1.3-.15),y,-D*(.12+.6*r.rand()),[q*.5,q*(.25+.5*r.rand()),q],0,(r.rand()-.5)*1.6,0);
 const cols=['#ff8a3c','#ffd23c','#ff5c7a','#8fd8ff'],N=Math.min(120,Math.round(22*r.w/q+10)),F=inst(r,fishGeo(pick(r,cols)),N,{warp:SWIM}),K=Array.from({length:N},()=>[r.rand(),r.rand(),r.rand(),r.rand(),Math.floor(r.rand()*3)]),bub=sprites(r,40,'a=smoothstep(.6,.95,d)*smoothstep(1.,.95,d)*.8+pow(max(0.,1.-length(u-vec2(-.35,.4))*3.),2.);'),bc=C('#bff4ff',.8);
 return t=>{const e=r.every(11,t);K.forEach((k,i)=>{const dir=k[4]===2?-1:1,u=((k[0]+t.p*e*(k[4]?1:2)*.5*2)%1+1)%1,x=lerp(r.x0-q,r.x1+q,dir>0?u:1-u),a=u*TAU+k[1]*7;at(F,i,x,r.y0+r.h*(.2+.72*k[1])+Math.sin(a*2)*q*.05,-D*(.05+.5*k[2]),q*(.07+.08*k[3]),-Math.cos(a*2)*.25,dir*Math.PI/2+Math.sin(a)*.2,0)});F.instanceMatrix.needsUpdate=true;for(let i=0;i<40;i++){const u=(i*.618+t.p*r.every(7,t))%1,x=r.x0+r.w*((i*.377)%1);bub.set(i,x+Math.sin(u*20+i)*q*.02,r.y0+r.h*u*1.1,-D*(.05+.35*((i*.71)%1)),q*.03*(.4+u),bc)}bub.flush()};
}
// ---------- 地下の結晶洞 ----------
function cave(r){
 const {q}=r;r.D*=2;const D=r.D,o=new Solid,ex=Math.max(r.w,r.h*.9)/2,seg=[Math.max(40,Math.round(24*r.w/q)),34],g=new THREE.CylinderGeometry(1,1,1,seg[0],seg[1],true).rotateX(Math.PI/2).toNonIndexed(),p=g.attributes.position,s=r.rand()*50;
 for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),z=(p.getZ(i)-.5)*D,a=Math.atan2(Y,X),n=Math.sin(a*5+z/q*2+s)*.1+Math.sin(a*11-z/q*3.1+s)*.06+Math.sin(z/q*4+a*3)*.08+Math.sin(a*23+z/q*9)*.025,c=Math.max(.12,1.12+n-(-z/D)**2*.55),sx=Math.sign(X)*Math.abs(X)**.7,sy=Math.sign(Y)*Math.abs(Y)**.7;p.setXYZ(i,r.cx+sx*c*r.w*.56,Math.max(r.y0+q*.06*(1+n*3),r.cy+sy*c*r.h*.56),z)}
 g.computeVertexNormals();o.raw({p:p.array,n:g.attributes.normal.array.map(v=>-v)},new THREE.Matrix4,'#6b5648',{p:'rock'});g.dispose();
 const cs=[r.palC(0),r.palC(.5),r.palC(1)],spots=[];for(let i=0;i<Math.round(8*r.w/q+8);i++){const top=r.rand()<.3,x=r.x0+r.w*(.04+.92*r.rand()),z=-D*(.08+.72*r.rand()),y=top?r.y1-q*.02:r.y0+q*.03,k=q*(.1+.24*r.rand()),c=pick(r,cs);spots.push([x,y,z,k,c]);for(let j=0;j<6;j++){const a=(r.rand()-.5)*1.5,b=(r.rand()-.5)*1.5,L=k*(.5+r.rand()),dy=top?-1:1,B=[x+Math.sin(a)*L,y+dy*Math.cos(a)*L,z+Math.sin(b)*L*.6],w=k*(.07+.08*r.rand()),e=[x+(B[0]-x)*.78,y+(B[1]-y)*.78,z+(B[2]-z)*.78];o.rod([x,y,z],e,w,c,{n:6,e:.42+.3*r.rand(),g:1,s:r.rand()}).rod(e,B,w,c,{n:6,top:.02,e:.7,g:1,s:r.rand()})}}
 for(let i=0;i<Math.round(7*r.w/q+4);i++){const x=r.x0+r.w*r.rand(),z=-D*(.05+.6*r.rand()),L=q*(.08+.22*r.rand()),t=r.rand()<.65;t?o.rod([x,r.y1+q*.05,z],[x,r.y1-L,z],q*.035,'#7a6454',{top:.05,p:'rock',n:8}):o.rod([x,r.y0,z],[x,r.y0+L*.8,z],q*.045,'#7a6454',{top:.05,p:'rock',n:8})}
 r.solid(o,{side:THREE.DoubleSide});backdrop(r,'float n=fbm(vec3(p*1.3,2.));c=mix(uC0,uC1,n)*(.06+.5*pow(n,3.)*2.);',-D*1.05);
 air(r,{lp:[r.cx,r.y0+q*.4,-D*.35],lc:'#'+cs[1].getHexString(),lk:3.4,lr:Math.max(2.4,r.w/q*.9),top:'#3a3248',bot:'#3c3038',fog:'#1a0f24',fd:.05,ao:.3,dir:['#cfd8ff',.7],dv:[-.3,.8,.6]});
 const h=sprites(r,spots.length,GLOW),dust=motes(r,Math.min(80,Math.round(20*r.w/q+8)),.018,'#ffffff',1.2);
 return t=>{const e=r.every(4,t);spots.forEach((k,i)=>h.set(i,k[0],k[1],k[2]+q*.1,k[3]*3.4,k[4].clone().multiplyScalar(.2*(.7+.3*Math.sin(t.p*TAU*e+i*2.4)))));h.flush();dust(t)};
}
// ---------- 雲の上 ----------
function sky(r){
 const {q}=r;r.D*=3;const D=r.D,dusk=r.rand()<.4,top=dusk?'vec3(.10,.10,.42)':'vec3(.05,.22,.66)',low=dusk?'vec3(1.25,.5,.28)':'vec3(.62,.82,1.05)';
 backdrop(r,`float v=clamp(p.y*.22+.42,0.,1.);c=mix(${low},${top},smoothstep(0.,.9,v));float d=length(p-vec2(1.1,.55));c+=vec3(1.3,1.,.7)*(exp(-d*2.2)*.9+smoothstep(.27,.24,d)*2.5);float n=fbm(vec3(p*vec2(.7,1.5)+vec2(uT*0.,0.),3.));c=mix(c,vec3(1.1),smoothstep(.55,.85,n)*.7);`);
 const lc=dusk?'#ffc090':'#fff4dd';air(r,{lp:[r.x1+q,r.y1+q,-D*.3],lc,lk:0,lr:4,top:dusk?'#8078b0':'#9cc0ee',bot:dusk?'#a0604a':'#8898a8',fog:dusk?'#d88a68':'#a8cfee',fd:.045,ao:0,dir:[lc,1.7],dv:[.6,.7,.35]});
 const o=new Solid,I=[];for(let i=0;i<Math.max(2,Math.round(1.6*r.w/q+1.4));i++){const x=r.x0+r.w*(r.rand()*1.1-.05),y=r.y0+r.h*(.18+.5*r.rand()),z=-D*(.2+.5*r.rand()),s=q*(.2+.25*r.rand());I.push([x,y,z,s]);
  o.cyl(x,y,z,s,s*.16,'#6fae4a',{p:'grass',n:18,top:1.04}).cyl(x,y-s*.55,z,s*.98,-s*.95,'#8a6a50',{p:'rock',n:12,top:.12});for(let j=0;j<5;j++){const a=r.rand()*TAU,d=s*.7*Math.sqrt(r.rand()),X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d,h=s*(.25+.25*r.rand());o.rod([X,y+s*.05,Z],[X,y+h,Z],s*.035,'#7a5232').ball(X,y+h*1.25,Z,h*.5,pick(r,['#4f9a4a','#78b84f','#e88aa8']),{n:9})}
  if(i%2===0){const k=s*.42;o.box(x,y+k*.6,z,k,k*1.2,k,'#efe6d6',{p:'window'}).cyl(x,y+k*1.55,z,k*.85,k*.8,'#b84a3a',{n:4,top:.01,r:[0,.785,0]});for(const a of [-1,1])o.cyl(x+a*k*.75,y+k*.85,z+k*.2,k*.24,k*1.6,'#e6dccb',{n:12}).cyl(x+a*k*.75,y+k*2,z+k*.2,k*.34,k*.7,'#3f6fa8',{n:12,top:.01})}
  for(const a of [.3,-.5])o.box(x+s*a,y-s*.5,z+s*.92,s*.06,s*1.1,s*.02,'#dff4ff',{e:.9})}
 r.solid(o);const N=Math.min(160,Math.round(34*r.w/q+20)),cl=sprites(r,N,'float n=fbm(vec3(u*1.6+k.w*9.,k.w*20.));a=smoothstep(.95,.1,d+(.5-n)*1.1);a*=.55;c=k.rgb*(.72+.45*smoothstep(-.7,.6,u.y+n*.5));a*=1.;',{add:false}),K=Array.from({length:N},()=>[r.rand(),r.rand(),r.rand(),r.rand()]).sort((a,b)=>b[2]-a[2]),cc=C(dusk?'#ffc2a8':'#f4f9ff',1.05);
 const bg=new Solid;for(const a of [-1,1])bg.raw({p:[0,0,.12,a*.5,0,-.02,0,0,-.12],n:[0,1,0,0,1,0,0,1,0]},new THREE.Matrix4,'#f6f8fb');bg.ball(0,0,0,.09,'#ffffff',{sz:2.6,n:7});const bn=Math.min(24,Math.round(4*r.w/q+4)),bird=inst(r,bg.build(),bn,{side:THREE.DoubleSide,warp:'wv.y+=abs(position.x)*sin(uT*6.2832*30.+instanceMatrix[3].y*9.)*.9*length(instanceMatrix[0].xyz);'});
 return t=>{const e=r.every(60,t),f=r.every(13,t);K.forEach((k,i)=>{const u=(k[0]+t.p*e)%1,z=-D*(.03+.85*k[2]),sp=r.w+q*3+Math.abs(z)*1.2;cl.set(i,r.cx+(u-.5)*sp,r.y0-q*.05+(k[1]**2)*q*.55+(i%5===0?r.h*.8*k[3]:0)-Math.abs(z)*.06,z,q*(.45+.6*k[3]),cc,0)});cl.flush();for(let i=0;i<bn;i++){const u=(i*.041+t.p*f+(i>>2)*.31)%1;at(bird,i,lerp(r.x0-q*.6,r.x1+q*.6,u),r.y0+r.h*(.5+.08*(i%4))+Math.sin(u*9+i)*q*.06,-D*(.08+.03*(i%5)),q*.13,0,Math.PI/2,0)}bird.instanceMatrix.needsUpdate=true};
}
// ---------- 光る森 ----------
function forest(r){
 const {q}=r;r.D*=2.2;const D=r.D,o=new Solid,y=r.y0-q*.12;
 backdrop(r,`float v=p.y*.35+.45;c=mix(vec3(.01,.05,.06),vec3(.09,.32,.34),smoothstep(0.,1.,v))+mix(uC0,uC1,.5)*.35*exp(-dot(p-vec2(.2,.3),p-vec2(.2,.3))*.9);for(int i=0;i<3;i++){float f=float(i),x=p.x*(1.6+f*.9)+f*4.,id=floor(x),h=h1(vec3(id,f,2.));float w=abs(fract(x)-.5-(h-.5)*.5);c=mix(c,vec3(.015,.06,.07)*(1.+f),smoothstep(.09+.05*h,.07+.05*h,w)*.75);}`);
 const gr=new THREE.PlaneGeometry(r.w+D*1.6,D*1.05,50,26).rotateX(-Math.PI/2).toNonIndexed(),p=gr.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/q,z=p.getZ(i)/q;p.setY(i,(Math.sin(x*1.7+z)*.05+Math.sin(z*3.3+x*2)*.03)*q)}gr.computeVertexNormals();o.raw({p:p.array,n:gr.attributes.normal.array},new THREE.Matrix4().makeTranslation(r.cx,y+q*.03,-D*.52),'#3f6b3a',{p:'grass'});gr.dispose();
 for(let i=0;i<Math.round(9*r.w/q+7);i++){const z=-D*(.1+.85*((i*.618)%1)),x=r.cx+(r.rand()-.5)*(r.w+D*.7),w=q*(.05+.075*r.rand()),l=(r.rand()-.5)*q*.3,H=r.y1+q*(.5+D/q*.2);o.tube([[x,y-q*.05,z],[x+l*.2,y+(H-y)*.3,z],[x+l*.7,y+(H-y)*.65,z],[x+l,H,z]],w,'#4a3a30',{p:'rock',n:9,seg:10}).cyl(x,y+q*.05,z,w*2.1,q*.14,'#4a3a30',{p:'rock',top:.45});for(let j=0;j<3;j++){const h=y+r.h*(.45+.5*r.rand()),a=r.rand()*TAU;o.tube([[x+l*.4,h,z],[x+Math.cos(a)*q*.2,h+q*.12,z+Math.sin(a)*q*.15],[x+Math.cos(a)*q*.42,h+q*.14,z+Math.sin(a)*q*.25]],w*.22,'#4a3a30',{n:6,seg:6});for(let k=0;k<4;k++)o.ball(x+Math.cos(a)*q*(.2+.08*k),h+q*(.13+.05*r.rand()),z+Math.sin(a)*q*.2+q*.08*(r.rand()-.5),q*(.06+.05*r.rand()),pick(r,['#2f6e4a','#3f8a50','#2a5c50']),{n:7})}}
 for(let i=0;i<Math.round(11*r.w/q+6);i++){const x=r.x0+r.w*(r.rand()*1.1-.05),z=-D*(.06+.45*r.rand()),h=q*(.05+.17*r.rand()**2),c=r.palC(r.rand());o.rod([x,y,z],[x+h*.1,y+h,z],h*.12,'#e8f0dc',{e:.25}).ball(x+h*.1,y+h,z,h*.5,c,{sy:.62,e:.85,s:r.rand()+.01,n:14});for(let j=0;j<4;j++)o.ball(x+h*.1+Math.cos(j*1.7)*h*.3,y+h*1.17,z+h*.3*Math.abs(Math.sin(j*2)),h*.07,'#ffffff',{e:1,n:6})}
 for(let i=0;i<Math.round(26*r.w/q);i++){const x=r.x0+r.w*(r.rand()*1.1-.05),z=-D*(.03+.4*r.rand()),a=r.rand()*3;for(let j=0;j<4;j++)o.rod([x,y,z],[x+Math.cos(a+j*1.6)*q*.07,y+q*(.07+.07*r.rand()),z+Math.sin(a+j*1.6)*q*.05],q*.008,'#5fa050',{top:.1,n:4})}
 r.solid(o);air(r,{lp:[r.cx,y+q*.35,-D*.25],lc:'#'+r.palC(.3).getHexString(),lk:1.5,lr:Math.max(2,r.w/q*.8),top:'#2c5a58',bot:'#0c1a14',fog:'#0b2a30',fd:.13,ao:.2,dir:['#b8f0ff',.75],dv:[-.4,.8,.35]});
 const sh=sprites(r,5,'float x=u.x+u.y*.28;a=pow(max(0.,1.-abs(x)*2.6),2.)*smoothstep(1.,.2,abs(u.y))*.5;'),fire=motes(r,Math.min(110,Math.round(26*r.w/q+10)),.05,'#'+r.palC(.8).getHexString(),2.4);
 return t=>{for(let i=0;i<5;i++)sh.set(i,r.x0+r.w*((i+.5)/5),r.cy+q*.2,-D*(.2+.1*i),q*1.7,C('#8fe8e0',.16+.08*Math.sin(t.p*TAU*r.every(8,t)+i*2)));sh.flush();fire(t)};
}
// ---------- 機械 ----------
export function gearSolid(n,c='#b98a45',{hub='#3a3f46',e=0}={}){
 const s=new THREE.Shape,k=n*4;for(let i=0;i<k;i++){const a=(i/k+.5/k*(i%2?.35:-.35))*TAU,R=i%4===1||i%4===2?1.06:.9;s[i?'lineTo':'moveTo'](Math.cos(a)*R,Math.sin(a)*R)}s.closePath();const m=n>16?6:n>10?5:4;for(let i=0;i<m;i++){const h=new THREE.Path,a0=(i+.14)/m*TAU,a1=(i+.86)/m*TAU;h.absarc(0,0,.72,a0,a1,false);h.absarc(0,0,.3,a1-.12,a0+.12,true);h.closePath();s.holes.push(h)}
 const g=new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1,curveSegments:5}).translate(0,0,-.08).rotateZ(-1.5/k*TAU),o=new Solid,j=g.index?g.toNonIndexed():g;o.raw({p:j.attributes.position.array,n:j.attributes.normal.array},new THREE.Matrix4,c,{g:.9,e});g.dispose();o.cyl(0,0,0,.2,.34,hub,{r:[Math.PI/2,0,0],g:.9,n:18}).cyl(0,0,.17,.1,.06,c,{r:[Math.PI/2,0,0],g:1,n:6});return o;
}
function machine(r){
 const {q,D}=r,o=new Solid,y=r.y0;o.room(r.x0,y,-D,r.x1,r.y1,0,{floor:'#4a4e54',ceil:'#2c2f35',back:'#3d4148',side:'#3d4148',pf:'metal',pb:'metal',ps:'metal',pc:'metal'});const gears=[],G=[12,18,24].map(n=>[n,gearSolid(n,pick(r,['#d8a850','#b06a38','#b9bcc0','#8d97a3'])).build()]);
 // かみ合う歯車の列。隣との距離と歯の位置を合わせる
 const m0=q*.0165,chain=(x,yy,z,a,dir0)=>{let px=x,py=yy,dir=dir0,ph=0,pn=0;for(let i=0;i<Math.round(3.4*r.w/q+3);i++){const [n,g]=pick(r,G),R=n*m0*.98;if(i){const ang=a+(i%2?.75:-.75)*(.6+.4*r.rand()),d=(pn+n)*m0*.965,nx=px+Math.cos(ang)*d;let ny=py+Math.sin(ang)*d;if(ny>r.y1-q*.1||ny<y+q*.1)ny=2*py-ny;const th=Math.atan2(ny-py,nx-px);const q0=(th-gears.at(-1).ph)/TAU*pn;ph=th+Math.PI-((.5-q0)%1)*TAU/n;px=nx;py=ny;dir=-dir}const mesh=new THREE.Mesh(g,r.mat());mesh.position.set(px,py,z);mesh.scale.set(R,R,q*.4);r.group.add(mesh);gears.push({mesh,n,dir,ph});pn=n;if(px>r.x1+q*.2)break}};
 chain(r.x0+q*.12,r.cy-q*.05,-D*.82,0,1);chain(r.x0-q*.02,r.cy+q*.16,-D*.5,0,-1);
 for(const b of bays(r,1.1)){o.tube([[b.x-b.w*.4,r.y1,-D*.6],[b.x-b.w*.4,r.cy+q*.28,-D*.6],[b.x-b.w*.1,r.cy+q*.24,-D*.62],[b.x+b.w*.1,r.y1,-D*.62]],q*.035,'#a85c38',{g:.9});o.cyl(b.x+b.w*.3,y+q*.2,-D*.75,q*.15,q*.4,'#5c6670',{p:'metal',g:.8,n:22}).ball(b.x+b.w*.3,y+q*.4,-D*.75,q*.15,'#5c6670',{sy:.5,g:.9}).cyl(b.x+b.w*.3,y+q*.22,-D*.75+q*.13,q*.06,q*.05,'#ff8a2a',{r:[Math.PI/2,0,0],e:2.2,s:.2,n:16}).ring(b.x+b.w*.3,y+q*.22,-D*.75+q*.15,q*.065,q*.012,'#c8954a',{g:1})}
 r.solid(o);air(r,{lp:[r.cx,r.cy+r.h*.2,-D*.08],lc:'#fff0dc',lk:1.15,lr:Math.max(1.5,r.w/q*.8),top:'#4a5a70',bot:'#33241c',dir:['#9fc4ff',.5],dv:[-.6,.6,.5]});
 const pis=bays(r,.8).map(b=>{const a=new Solid;a.cyl(0,.2,0,.07,.4,'#c9ced4',{g:1}).cyl(0,.0,0,.13,.1,'#9a5a34',{g:.8});const m=new THREE.Mesh(a.build(),r.mat());m.scale.setScalar(q);r.group.add(m);return [m,b.x-b.w*.05,b.i]}),steam=sprites(r,16,'float n=fbm(vec3(u*1.5+k.w,k.w*7.));a=smoothstep(.9,0.,d+(.5-n)*.8)*.16;');
 return t=>{const turns=r.every(9,t);for(const g of gears)g.mesh.rotation.z=g.ph+g.dir*t.p*TAU*Math.round(turns*2)*12/g.n*(1);for(const [m,x,i] of pis)m.position.set(x,y+q*(.02+.12*(.5+.5*Math.sin(t.p*TAU*turns*4+i*2))),-D*.34);for(let i=0;i<16;i++){const u=(i/16+t.p*r.every(5,t))%1;steam.set(i,r.x0+r.w*((i*.618)%1)+u*q*.1,y+r.h*(.1+u*.9),-D*.4,q*(.2+.5*u),C('#ffd2a8',.9*Math.sin(u*Math.PI)),i)}steam.flush()};
}
// ---------- 夜の街 ----------
function city(r){
 const {q}=r;r.D*=3.2;const D=r.D,o=new Solid,y=r.y0-q*.12;
 backdrop(r,`float v=p.y*.25+.45;c=mix(mix(uC0,uC1,.35)*.75,vec3(.01,.012,.05),smoothstep(.05,.85,v));vec2 g=p*8.,gi=floor(g);c+=step(.7,h1(vec3(gi,1.)))*pow(max(0.,1.-length(fract(g)-.5)*5.),3.)*smoothstep(.3,.9,v);float mo=length(p-vec2(.35,1.25));c+=vec3(1.,.95,.85)*(smoothstep(.36,.34,mo)*(1.1-.35*fbm(vec3(p*5.,1.)))+.25*exp(-mo*2.));for(int i=0;i<3;i++){float f=float(i),x=p.x*(2.2+f)+f*7.,id=floor(x),h=h1(vec3(id,f,5.))*.9-.15-f*.18;if(p.y<h)c=mix(c,mix(uC0,uC1,h1(vec3(id,1.,f)))*.12*(1.+f),.8);}`);
 o.box(r.cx,y,-D/2,r.w+D*2,q*.02,D*1.1,'#14161f',{g:1.2});const n=Math.round(D/(q*.62)),X=[];const cols=Math.ceil((r.w/2+D*.5)/(q*.62));
 for(let j=0;j<n;j++)for(let i=-cols;i<=cols;i++){if(i%3===0)continue;const x=r.cx+i*q*.62+(r.rand()-.5)*q*.08,z=-q*.5-j*q*.62;if(Math.abs(x-r.cx)>r.w/2-z*.6+q*.4)continue;const h=Math.max(q,r.h*.6)*(.35+1.5*r.rand()**1.7),w=q*(.34+.14*r.rand());o.box(x,y+h/2,z,w,h,w,pick(r,['#20263a','#2a2440','#1b2c3c','#30283a']),{p:'window',s:r.rand(),g:.5}).box(x,y+h+q*.012,z,w*1.04,q*.025,w*1.04,r.palC(r.rand()),{e:1.5});if(r.rand()<.4)o.rod([x,y+h,z],[x,y+h+q*.25,z],q*.008,'#888888').ball(x,y+h+q*.26,z,q*.016,'#ff3a3a',{e:3,s:r.rand()+.01,n:6});if(r.rand()<.45)o.box(x+(i<0?1:-1)*w*.55,y+h*.6,z+w*.2,q*.02,h*.4,q*.14,r.palC(r.rand()),{e:1.6,s:r.rand()<.3?r.rand():0})}
 r.solid(o);air(r,{lp:[r.cx,r.y0+q*.1,-q*1.2],lc:'#'+r.palC(.5).getHexString(),lk:1.5,lr:Math.max(3,r.w/q),top:'#1c2038',bot:'#30203c',fog:'#'+r.palC(.35).multiplyScalar(.13).getHexString(),fd:.11,ao:0,dir:['#8098ff',.35],dv:[.5,.6,.6]});
 const N=Math.min(140,Math.round(26*r.w/q+20)),car=sprites(r,N,'a=pow(max(0.,1.-d),2.)*1.2+smoothstep(.35,.15,d);'),K=Array.from({length:N},()=>[Math.floor(r.rand()*(cols*2/3+1))-Math.floor(cols/3),r.rand(),r.rand(),r.rand()]),wh=C('#fff2d8',1.6),rd=C('#ff3a2a',1.6);
 return t=>{const e=r.every(9,t);K.forEach((k,i)=>{const d=i%2?1:-1,u=(k[1]+t.p*e)%1,z=d>0?-D+D*u:-D*u;car.set(i,r.cx+k[0]*3*q*.62+d*q*.09,y+q*(.04+(k[3]<.6?0:.35+.5*k[2])),z,q*.05,d>0?wh:rd)});car.flush()};
}
// ---------- 光の回廊 ----------
function tunnel(r){
 const {q}=r;r.D*=3.6;const D=r.D,n=14,d=D/n,o=new Solid,b=q*.025,B=new Solid;
 o.room(r.x0,r.y0,-D,r.x1,r.y1,0,{floor:'#2a2c38',ceil:'#181a24',back:'#000000',side:'#22242f',pf:'tile',pc:'metal',ps:'metal',gf:1});r.solid(o);
 const f=[],fr=(sol,z,c,e)=>{sol.box(r.cx,r.y0+b,z,r.w,b*2,b*2,c,{e}).box(r.cx,r.y1-b,z,r.w,b*2,b*2,c,{e}).box(r.x0+b,r.cy,z,b*2,r.h,b*2,c,{e}).box(r.x1-b,r.cy,z,b*2,r.h,b*2,c,{e})};
 for(let i=0;i<n+1;i++){const s=new Solid;fr(s,0,r.palC(i/(n/2)%1),2.1);const m=new THREE.Mesh(s.build(),r.mat());r.group.add(m);f.push(m)}
 backdrop(r,'c=mix(uC0,uC1,.5)*(1.1*exp(-dot(p,p)*3.)+.06);',-D+.01);air(r,{lp:[r.cx,r.cy,-D*.2],lc:'#'+r.palC(.5).getHexString(),lk:2.2,lr:Math.max(3,r.w/q),top:'#20203a',bot:'#181830',ao:.6});
 const lp=r.air.uLp.value;return t=>{const e=r.every(1.1,t),u=(t.p*e*(1/7))%1;f.forEach((m,i)=>{const k=((i/7+u)%2)*7;m.position.z=-D+k*d;m.visible=m.position.z<-b*2});lp.z=-D*(.5-.5*Math.cos(t.p*TAU*r.every(5,t)))*.6-q*.3};
}
// ---------- 星空の砂漠・氷 は足さず、雪の村 ----------
function snow(r){
 const {q}=r;r.D*=2.4;const D=r.D,o=new Solid,y=r.y0-q*.14;
 backdrop(r,`float v=p.y*.3+.45;c=mix(vec3(.10,.14,.34),vec3(.01,.015,.07),smoothstep(0.,1.,v));for(int i=0;i<3;i++){float f=float(i);float a=sin(p.x*(.7+f*.3)+f*2.+sin(uT*6.2832+f)*.6+fbm(vec3(p.x*.8,f,1.))*2.);float d=p.y-.55-f*.25-a*.22;c+=mix(vec3(.1,1.,.5),uC1,.25+f*.25)*smoothstep(-.02,.05,d)*exp(-max(0.,d)*3.4)*.42*(.55+.45*sin(p.x*17.+a*9.));}vec2 g=p*9.,id=floor(g);float h=h1(vec3(id,1.));c+=step(.72,h)*pow(max(0.,1.-length(fract(g)-.5)*5.),3.)*1.4;float m=.18+.35*n3(vec3(p.x*.9,2.,1.))+.1*n3(vec3(p.x*4.,1.,1.));c=mix(c,vec3(.12,.17,.33)+.25*smoothstep(m-.25,m,p.y+.1*n3(vec3(p*9.,1.))),smoothstep(m+.004,m,p.y+.25));`);
 const gr=new THREE.PlaneGeometry(r.w+D*1.6,D*1.05,60,30).rotateX(-Math.PI/2).toNonIndexed(),p=gr.attributes.position,hy=(x,z)=>(Math.sin(x*1.3+z*.7)*.06+Math.sin(z*1.9+x)*.05+Math.max(0,-z-.6)*.1);for(let i=0;i<p.count;i++){const x=(p.getX(i)+r.cx)/q,z=(p.getZ(i)-D*.52)/q;p.setY(i,hy(x,z)*q)}gr.computeVertexNormals();o.raw({p:p.array,n:gr.attributes.normal.array},new THREE.Matrix4().makeTranslation(r.cx,y+q*.04,-D*.52),'#dfe9ff',{g:.4});gr.dispose();
 const G=(x,z)=>y+q*.04+hy(x/q,z/q)*q;for(let i=0;i<Math.round(4*r.w/q+4);i++){const x=r.cx+(r.rand()-.5)*(r.w+D*.5),z=-D*(.18+.7*r.rand()),h=q*(.3+.4*r.rand()),g=G(x,z);o.cyl(x,g+h*.08,z,h*.05,h*.2,'#5a3a28');for(let j=0;j<4;j++)o.cyl(x,g+h*(.24+.2*j),z,h*(.26-.052*j),h*.3,'#2c5a4c',{top:.12,n:12}).cyl(x,g+h*(.29+.2*j),z,h*(.2-.045*j),h*.22,'#f2f7ff',{top:.1,n:12})}
 const wins=[];for(let i=0;i<Math.max(1,Math.round(1.3*r.w/q));i++){const x=r.x0+r.w*((i+.3+.4*r.rand())/Math.max(1,Math.round(1.3*r.w/q))),z=-D*(.22+.25*r.rand()),g=G(x,z),s=q*.2;o.box(x,g+s*.45,z,s*1.5,s,s*1.1,'#8a5638',{p:'wood'});for(const a of [-1,1])o.box(x+a*s*.45,g+s*1.24,z,s*1.2,s*.12,s*1.35,'#f4f8ff',{r:[0,0,-a*.7]});o.box(x,g+s*1.05,z,s*.9,s*.5,s*1.08,'#8a5638').box(x+s*.5,g+s*1.5,z,s*.18,s*.5,s*.18,'#7a4a40',{p:'brick'});for(const a of [-1,1])o.box(x+a*s*.42,g+s*.55,z+s*.56,s*.3,s*.34,s*.02,'#ffc35a',{e:2.2}),wins.push([x+a*s*.42,g+s*.5,z+s*.7]);o.box(x,g+s*.32,z+s*.56,s*.26,s*.62,s*.03,'#5a3018')}
 r.solid(o);air(r,{lp:wins.length?[wins[0][0]+q*.05,wins[0][1],wins[0][2]+q*.25]:[r.cx,r.cy,-q],lc:'#ffb45a',lk:1.6,lr:.7,top:'#4a5c90',bot:'#28304c',fog:'#182448',fd:.07,ao:0,dir:['#9fb8ff',.7],dv:[-.5,.7,.5]});
 const N=Math.min(260,Math.round(70*r.w/q+30)),fl=sprites(r,N,'a=smoothstep(1.,.2,d)*.9;'),K=Array.from({length:N},()=>[r.rand(),r.rand(),r.rand(),r.rand()]),w=C('#f4f8ff',.9),h=sprites(r,wins.length||1,GLOW);
 return t=>{const e=r.every(8,t);K.forEach((k,i)=>{const u=(k[1]+t.p*e)%1;fl.set(i,r.x0-q*.2+(r.w+q*.4)*k[0]+Math.sin(u*9+k[3]*9)*q*.05,r.y1+q*.1-(r.h+q*.2)*u,-D*.5*k[2]**1.4,q*(.01+.014*k[3]),w)});fl.flush();wins.forEach((v,i)=>h.set(i,...v,q*.35,C('#ffb040',.35)));h.flush()};
}
export const WORLDS={parlor:['洋室',parlor],library:['図書館',library],space:['宇宙',space],ocean:['海の中',ocean],cave:['結晶の洞窟',cave],sky:['雲の上',sky],forest:['光る森',forest],machine:['機械室',machine],city:['夜の街',city],tunnel:['光の回廊',tunnel],snow:['雪の村',snow]};
export {sprites,backdrop,air,inst,at,motes,GLOW};
