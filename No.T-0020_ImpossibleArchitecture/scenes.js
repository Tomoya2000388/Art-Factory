// だまし絵の立体。平行投影では「視線の向きにずらしても見た目が変わらない」ことを使い、
// 本当は離れている端どうしを、決まった向きからだけつながって見せる
import {THREE,TAU,clamp,lerp,smooth,EASE,rng} from './base/kit.js?v=20261231-11';
const V3=THREE.Vector3,M4=THREE.Matrix4;
export const TONES={dusk:['夕暮れ','#FFD9A0','#E8765A','#8C3B5E','#1F1433','#E58A66'],moon:['月夜','#E9ECF8','#8A93C8','#424A86','#0B0E2B','#343A7C'],sea:['深海','#C9F5E8','#3FA7A0','#1C4A66','#071826','#1D5A72'],stone:['石','#EFE5D0','#B5A68C','#665A47','#0F0D0A','#463B2C'],peach:['桃色','#FFF1E6','#F5A3B4','#B0568A','#2C1A45','#EFA59B'],mono:['白黒','#FFFFFF','#8C8C8C','#1A1A1A','#000000','#2A2A2A']};
// 面の向きだけで3色に塗り分ける質感。平行投影の錯視では、影や遠近の手がかりを出さない
export function toon(c,s,opt={}){
 const u={top:{value:new THREE.Color},front:{value:new THREE.Color},side:{value:new THREE.Color},far:{value:new THREE.Color},glow:{value:new THREE.Color},pulse:{value:0},pulseN:{value:1},pw:{value:14},fade:{value:new THREE.Vector2(0,1)},fogK:{value:0},win:{value:opt.windows||0},winC:{value:new THREE.Color},grid:{value:opt.grid||1},eyeW:{value:new V3},amb:{value:0},isoFade:{value:opt.isoFade?1:0},zf:{value:0},far0:{value:0},stepN:{value:0}};
 const m=new THREE.ShaderMaterial({uniforms:u,side:opt.side??THREE.FrontSide,vertexShader:`attribute float aT;varying vec3 vN,vP,vL,vW;varying float vT,vR;
void main(){vN=normal;vL=position;vT=aT;vec4 p=vec4(position,1.);vR=0.;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;vR=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9,78.2,37.7)))*43758.5);vL=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
#endif
 vP=p.xyz;vec4 w=modelMatrix*p;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec3 vN,vP,vL,vW;varying float vT,vR;uniform vec3 top,front,side,far,glow,winC,eyeW;uniform float pulse,pulseN,pw,fogK,win,grid,amb,isoFade,zf,stepN;uniform vec2 fade;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 n=normalize(vN),a=abs(n);vec3 t=n.y>0.?top:side*.55,z=n.z>0.?front:mix(front,side,.6),x=n.x>0.?side:mix(side,front,.45);a*=a;vec3 c=t*a.y+z*a.z+x*a.x;
 if(win>0.&&a.y<.5){vec2 q=vec2(a.z>.5?vL.x:vL.z,vL.y)*grid,i=floor(q),f=fract(q)-.5;float k=h(i+floor(vR*91.)+a.z*7.),d=max(abs(f.x)-.22,abs(f.y)-.3);float m=1.-smoothstep(-.02,.03,d);c=mix(c,k>.45?winC*(.5+k):c*.35,m*win);}
 if(stepN>0.&&n.y>.5)c*=.86+.14*mod(floor(vT*stepN+.5),2.);
 if(zf>0.)c=mix(c,far*.35,clamp(1.-exp(vW.z*zf),0.,.93));
 float fd=smoothstep(fade.x,fade.y,isoFade>.5?vL.y:vW.y);c=mix(far,c,fd);if(fogK>0.)c=mix(far,c,exp(-distance(eyeW,vW)*fogK));
 if(vT>=0.&&pulse>=0.){float k=fract(vT-pulse*pulseN/max(pulseN,1.)+0.);k=fract((vT-pulse)*pulseN);c+=glow*exp(-(1.-k)*pw)*fd;}
 gl_FragColor=vec4(c,1.);}`});
 m.userData.sync=t=>{const [,a,b,d,e,f0]=TONES[s.tone];u.top.value.set(a);u.front.value.set(b);u.side.value.set(d);u.far.value.set(e).lerp(new THREE.Color(f0),u.far0.value?0:.85);u.glow.value.copy(c.palette(t.p)).multiplyScalar(s.lineGlow*2.4);u.winC.value.set(s.winColor).multiplyScalar(s.winGlow*1.5);u.eyeW.value.copy(c.eye)};
 return m;
}
// いちばん奥に敷く空。どのカメラでも画面いっぱいに出る
export function sky(c,s){
 const m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{a:{value:new THREE.Color},b:{value:new THREE.Color},l:{value:new THREE.Color},asp:{value:c.w/10},moon:{value:0},star:{value:0},t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy*2.,1.,1.);}',fragmentShader:`varying vec2 u;uniform vec3 a,b,l;uniform float asp,moon,star,t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 c=mix(b,a,smoothstep(0.,1.,u.y));vec2 q=vec2(u.x*asp,u.y);float d=length(q-vec2(asp*.5,.6))-.27;c=mix(c,l,(1.-smoothstep(0.,.004,d))*.85*moon)+l*.12*moon*exp(-max(d,0.)*5.);vec2 g=q*38.,i=floor(g);float k=h(i);c+=star*step(.93,k)*exp(-dot(fract(g)-.5,fract(g)-.5)*60.)*(.5+.5*sin(t*6.283*floor(1.+k*40.)/8.*8.+k*90.))*vec3(.9);gl_FragColor=vec4(c,1.);}`});
 const o=new THREE.Mesh(new THREE.PlaneGeometry(1,1),m);o.frustumCulled=false;o.renderOrder=-100;c.scene.add(o);
 return t=>{const v=TONES[s.tone];m.uniforms.a.value.set(v[4]);m.uniforms.b.value.set(v[5]);m.uniforms.l.value.set(v[1]);m.uniforms.moon.value=s.disc;m.uniforms.star.value=s.stars;m.uniforms.t.value=t.p};
}
export const place=(m,x,y,z,sx,sy,sz)=>m.compose(new V3(x,y,z),new THREE.Quaternion,new V3(sx,sy,sz));
// 平行投影のカメラ。壁の中央に、画面の大きさをそろえて置く
export function iso(c,az=45,el=35.2644,zoom=1){
 const k=new THREE.OrthographicCamera(-c.w/2/zoom,c.w/2/zoom,5/zoom,-5/zoom,.1,800),a=az*Math.PI/180,e=el*Math.PI/180,d=new V3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));k.position.copy(d).multiplyScalar(300);k.lookAt(0,0,0);k.updateMatrixWorld();
 const R=new V3().setFromMatrixColumn(k.matrixWorld,0),U=new V3().setFromMatrixColumn(k.matrixWorld,1);return {cam:k,dir:d,R,U,at:(x,y,z=0)=>new V3().addScaledVector(R,x).addScaledVector(U,y).addScaledVector(d,z)};
}
export function merge(list){ // [geometry, 光の位置] の並びを1つにまとめる
 const P=[],N=[],T=[];for(const [g0,t] of list){const g=g0.index?g0.toNonIndexed():g0;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);const n=g.attributes.position.count;for(let i=0;i<n;i++)T.push(typeof t==='function'?t(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i)):t);g0.dispose();if(g!==g0)g.dispose()}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));o.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));o.setAttribute('aT',new THREE.BufferAttribute(new Float32Array(T),1));return o;
}
export const cube=(x,y,z,sx,sy,sz)=>new THREE.BoxGeometry(sx,sy,sz).translate(x,y,z);
const flat=(g,v=-1)=>{g.setAttribute('aT',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v),1));return g};
// 歩く人。すそ広がりの服と丸い頭だけの形
export function people(c,n,size=1){
 const body=merge([[new THREE.CylinderGeometry(.05,.17,.46,14).translate(0,.23,0),-1],[new THREE.SphereGeometry(.115,16,12).translate(0,.55,0),-1],[new THREE.ConeGeometry(.12,.2,14).translate(0,.7,0),-1]]),m=new THREE.InstancedMesh(body,new THREE.ShaderMaterial({uniforms:{},vertexShader:'varying vec3 n,k;void main(){n=mat3(modelMatrix)*mat3(instanceMatrix)*normal;k=instanceColor;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 n,k;void main(){vec3 q=normalize(n);gl_FragColor=vec4(k*(.72+.38*q.y+.22*q.z),1.);}'}),n);
 m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);m.frustumCulled=false;const t=new M4,q=new THREE.Quaternion,up=new V3(0,1,0);
 return {mesh:m,set(i,p,yaw=0,k=1,tilt=null){q.setFromAxisAngle(up,yaw);if(tilt)q.premultiply(tilt);m.setMatrixAt(i,t.compose(p,q,new V3(size*k,size*k,size*k)))},paint(){for(let i=0;i<n;i++)m.setColorAt(i,new THREE.Color('#ffffff').lerp(c.palette(i*.37),.55));m.instanceColor.needsUpdate=true},done(){m.instanceMatrix.needsUpdate=true}};
}
export {flat};
// 種明かしの回転量。0のとき錯視が成立する
export const swing=(t,s)=>{if(!s.reveal)return 0;const h=.42,p=t.p;if(p<h)return 0;const q=(p-h)/(1-h);return Math.sin(q*Math.PI*2)*Math.sin(q*Math.PI)**.6*s.reveal};

// ---------- 無限階段 ----------
export function stairs(c,s){
 const I=iso(c),g=new THREE.Group,mat=toon(c,s,{windows:.9,grid:2.2,isoFade:true}),C=3,D=3,K=3,A=C+K,B=D+K,n=A+B+C+D,h=K/n,path=[],drop=16;let x=0,z=0;
 for(const [dx,dz,k] of [[1,0,A],[0,1,B],[-1,0,C],[0,-1,D]])for(let i=0;i<k;i++){path.push([x,z,dx,dz]);x+=dx;z+=dz}
 const list=path.map(([x,z],i)=>[cube(x,i*h-drop/2,z,1,drop,1),i/n]);
 // 段の縁取り
 path.forEach(([x,z],i)=>list.push([cube(x,i*h+.03,z,1.06,.06,1.06),i/n]));
 const geo=merge(list),N=s.count,size=Math.min(c.wall.w/N/10.2,c.wall.h/8.6)*s.size,pp=people(c,Math.max(1,s.people)*N,.95/size>1?1:1),objs=[];c.scene.add(g);
 for(let i=0;i<N;i++){const o=new THREE.Group,m=new THREE.Mesh(geo,mat);m.position.set(-(A+0)/2,0,-(B+0)/2);m.frustumCulled=false;o.add(m);const sx=c.wall.cx+(i-(N-1)/2)*c.wall.w/N,sy=c.wall.cy+c.wall.h*(.02+.09*((i%2)*2-1)*(N>1?1:0));o.position.copy(I.at(sx,sy+.4));o.scale.setScalar(size);g.add(o);objs.push(o)}
 pp.mesh.position.set(0,0,0);c.scene.add(pp.mesh);const w=new V3;mat.uniforms.fade.value.set(-drop/2-1.5,-drop/2+7.8);
 mat.uniforms.fade.value.set(-7.5,-1);mat.uniforms.stepN.value=n;
 return {camera:I.cam,mat:[mat],pp,update(t){
  const a=swing(t,s)*Math.PI/180;objs.forEach((o,i)=>{o.rotation.y=a*(i%2?-1:1);o.updateMatrixWorld()});mat.uniforms.pulse.value=t.p*s.laps*(s.down?-1:1);mat.uniforms.pulseN.value=Math.max(1,s.people);
  const P=Math.max(1,s.people);for(let k=0;k<N;k++)for(let j=0;j<P;j++){const id=k*P+j;let u=((j/P+t.p*s.laps*(s.down?-1:1)+k*.13)%1+1)%1*n;const i=Math.floor(u),r=u-i,q=smooth(.15,.85,r),[px,pz,dx,dz]=path[i],hop=Math.sin(q*Math.PI)*.2;w.set(px+dx*q-A/2,(i+q)*h+.06+hop,pz+dz*q-B/2);objs[k].localToWorld(w);pp.set(id,w,Math.atan2(dx,dz)*1,s.people?size*1.15:0)}
 }};
}
// ---------- 不可能な三角 ----------
export function tribar(c,s){
 const I=iso(c),mat=toon(c,s),n=6,seq=[];for(let i=0;i<=n;i++)seq.push([i,0,0]);for(let i=1;i<=n;i++)seq.push([n,i,0]);for(let i=1;i<=n;i++)seq.push([n,n,i]);
 // となり合う面は作らない。最後の1個は最初の1個と同じ場所に見えるため、最初の柱へ続く面も外す
 const at=(x,y,z)=>seq.some(p=>p[0]===x&&p[1]===y&&p[2]===z),list=[],face=(p,d,t)=>{const g=new THREE.PlaneGeometry(1,1);if(d===0)g.rotateY(Math.PI/2);if(d===1)g.rotateX(-Math.PI/2);if(d===3)g.rotateY(-Math.PI/2);if(d===4)g.rotateX(Math.PI/2);if(d===5)g.rotateY(Math.PI);const o=[[.5,0,0],[0,.5,0],[0,0,.5],[-.5,0,0],[0,-.5,0],[0,0,-.5]][d];g.translate(p[0]+o[0],p[1]+o[1],p[2]+o[2]);list.push([g,t])};
 seq.forEach((p,i)=>{for(let d=0;d<6;d++){const o=[[1,0,0],[0,1,0],[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]][d];if(at(p[0]+o[0],p[1]+o[1],p[2]+o[2]))continue;if(i===seq.length-1&&d===0)continue;face(p,d,i/(seq.length-1))}});
 const geo=merge(list);geo.computeBoundingBox();const N=s.count,size=Math.min(c.wall.w/N/7.2,c.wall.h/7.6)*s.size,objs=[];mat.uniforms.fade.value.set(-1e3,-999);
 for(let i=0;i<N;i++){const o=new THREE.Group,m=new THREE.Mesh(geo,mat);m.position.copy(geo.boundingBox.getCenter(new V3)).negate();m.frustumCulled=false;o.add(m);o.position.copy(I.at(c.wall.cx+(i-(N-1)/2)*c.wall.w/N,c.wall.cy-.1));o.scale.setScalar(size);o.userData.flip=i%2;c.scene.add(o);objs.push(o)}
 // 中心がそろうよう、画面上の外接範囲で位置を合わせる
 {const b=new THREE.Box2,v=new THREE.Vector3;objs[0].updateMatrixWorld(true);const p=geo.attributes.position,mw=objs[0].children[0].matrixWorld;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mw);b.expandByPoint(new THREE.Vector2(v.dot(I.R),v.dot(I.U)))}const q=b.getCenter(new THREE.Vector2);for(const o of objs)o.position.addScaledVector(I.R,c.wall.cx-(N-1)/2*c.wall.w/N-q.x).addScaledVector(I.U,c.wall.cy-q.y)}
 return {camera:I.cam,mat:[mat],update(t){const a=swing(t,s)*Math.PI/180;objs.forEach((o,i)=>{o.rotation.y=a*(i%2?-1:1)});mat.uniforms.pulse.value=t.p*s.laps;mat.uniforms.pulseN.value=Math.max(1,s.people)}};
}
// ---------- 不可能な列柱 ----------
export function columns(c,s){
 const I=iso(c,-13,24),mat=toon(c,s,{grid:1}),W=c.wall.w*1.35,F=s.floors,D=3.4*Math.min(1.2,3/F),e=24*Math.PI/180,list=[],Hs=c.wall.h*1.02/F,Hf=(Hs)/Math.cos(e),y0=-F/2*Hf,t=.34;mat.uniforms.fade.value.set(-1e3,-999);
 for(let k=0;k<=F;k++)list.push([cube(0,y0+k*Hf,0,W,t,D),x=>x/W+.5],[cube(0,y0+k*Hf+t*.62,D/2-.09,W,t*.3,.18),-1],[cube(0,y0+k*Hf+t*.62,-D/2+.09,W,t*.3,.18),-1]);
 const n=s.count*3,R=I.R,rad=Math.min(.24,W/n*.13),zf=D/2-.42;
 const rod=(A,B)=>{const d=new V3().subVectors(B,A),l=d.length(),q=new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.clone().normalize()),g=new THREE.CylinderGeometry(rad*.86,rad,l,20,1,true).applyMatrix4(new M4().compose(new V3().addVectors(A,B).multiplyScalar(.5),q,new V3(1,1,1)));const nor=g.attributes.normal;list.push([g,-1])},cap=(p,up)=>list.push([cube(p.x,p.y+(up?-1:1)*.09,p.z,rad*3,.18,rad*3),-1]);
 for(let k=0;k<F;k++)for(let i=0;i<=n;i++){
  const x=(i/n-.5)*W*.985,lo=y0+k*Hf+t/2,hi=y0+(k+1)*Hf-t/2,front=(i+k)%2===0,za=front?zf:-zf,zb=s.normal?za:-za;
  // 上端の x は、画面の横方向がそろう場所にする。すると、斜めの柱がまっすぐ立って見える
  const xb=x+(za-zb)*R.z/R.x,A=new V3(x,lo,za),B=new V3(xb,hi,zb);rod(A,B);cap(A,false);cap(B,true);
 }
 const o=new THREE.Group,m=new THREE.Mesh(merge(list),mat);m.frustumCulled=false;o.add(m);o.position.copy(I.at(c.wall.cx,c.wall.cy));c.scene.add(o);
 const P=Math.max(1,s.people*2)*F,pp=people(c,P,1);o.add(pp.mesh);const w=new V3;
 return {camera:I.cam,mat:[mat],pp,update(tt){o.rotation.y=swing(tt,s)*Math.PI/180*.55;mat.uniforms.pulse.value=tt.p*s.laps;mat.uniforms.pulseN.value=2;const per=P/F;for(let k=0;k<F;k++)for(let j=0;j<per;j++){const dir=(k+j)%2?-1:1,u=((j/per+tt.p*s.laps*dir*.5*2/2+k*.21)%1+1)%1;w.set((u-.5)*W,y0+k*Hf+t/2+Math.abs(Math.sin(u*W*3))*.07,((j*1.7)%3-1)*D*.16);pp.set(k*per+j,w,dir>0?Math.PI/2:-Math.PI/2,s.people?Math.min(1.9,Hf/2.2):0)}}};
}
// ---------- 反転する立方体 ----------
export function cubes(c,s){
 const I=iso(c),mat=toon(c,s,{grid:1}),u=c.wall.h/(3+s.count*1.6),g=flat(new THREE.BoxGeometry(1,1,1)),span=Math.ceil((c.w+c.h*2)/u*.75)+4,cells=[];mat.uniforms.fade.value.set(-1e3,-999);
 for(let a=-span;a<=span;a++)for(let b=-span;b<=span;b++){const sx=(a-b)*.7071*u,sy=-(a+b)*1.2247*u;if(Math.abs(sx)<c.w/2+u*3&&Math.abs(sy)<5+u*6)cells.push([a,b,sx,sy])}
 const m=new THREE.InstancedMesh(g,mat,cells.length);m.frustumCulled=false;c.scene.add(m);const M=new M4,r=c.rand,rnd=cells.map(()=>r());
 return {camera:I.cam,mat:[mat],update(t){cells.forEach(([a,b,sx,sy],i)=>{const x=sx/c.wall.w,y=sy/c.wall.h,p=t.p*Math.max(1,s.laps),w={wave:Math.sin((x*2.2+y*.6-p)*TAU),ring:Math.sin((Math.hypot(x*c.wall.w/c.wall.h,y)*1.5-p)*TAU),random:Math.sin((rnd[i]+p)*TAU)}[s.cubeMove],k=EASE.inout(clamp((w+.75)/1.5)),st=s.cubeStep;M.makeScale(u,u*4,u);M.setPosition(a*u,(k*st-(a+b)-1.5)*u,b*u);m.setMatrixAt(i,M)});m.instanceMatrix.needsUpdate=true;mat.uniforms.pulse.value=-1}};
}
