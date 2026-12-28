// 手と顔を、計算（距離の関数）から作る。素材ファイルは使わない
import {THREE,TAU,clamp,lerp,smooth} from './base/kit.js';
const V3=THREE.Vector3,len=Math.hypot,smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return b+(a-b)*h-k*h*(1-h)},smax=(a,b,k)=>-smin(-a,-b,k);
const ball=(p,x,y,z,r)=>len(p[0]-x,p[1]-y,p[2]-z)-r,egg=(p,x,y,z,a,b,c)=>{const X=(p[0]-x),Y=(p[1]-y),Z=(p[2]-z),k=len(X/a,Y/b,Z/c),q=len(X/a/a,Y/b/b,Z/c/c);return q<1e-6?-Math.min(a,b,c):k*(k-1)/q};
const cone=(p,a,b,r1,r2)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],q=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],h=clamp((q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/(d[0]**2+d[1]**2+d[2]**2));return len(q[0]-d[0]*h,q[1]-d[1]*h,q[2]-d[2]*h)-(r1+(r2-r1)*h)};
// 距離の関数から面を張る（サーフェスネット）
export function mesh(sdf,lo,hi,step){
 const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/step)+1),[nx,ny,nz]=n,V=new Float32Array(nx*ny*nz),id=new Int32Array(nx*ny*nz).fill(-1),at=(x,y,z)=>x+nx*(y+ny*z),P=[],I=[];
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)V[at(x,y,z)]=sdf([lo[0]+x*step,lo[1]+y*step,lo[2]+z*step]);
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){let c=0,sx=0,sy=0,sz=0;const v=(a,b,d)=>V[at(x+a,y+b,z+d)],e=(a,b)=>{const p=v(...a),q=v(...b);if(p<0===q<0)return;const t=p/(p-q);sx+=a[0]+(b[0]-a[0])*t;sy+=a[1]+(b[1]-a[1])*t;sz+=a[2]+(b[2]-a[2])*t;c++};
  for(const i of [0,1])for(const j of [0,1]){e([0,i,j],[1,i,j]);e([i,0,j],[i,1,j]);e([i,j,0],[i,j,1])}if(c){id[at(x,y,z)]=P.length/3;P.push(lo[0]+(x+sx/c)*step,lo[1]+(y+sy/c)*step,lo[2]+(z+sz/c)*step)}}
 const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const a=V[at(x,y,z)]<0;if(a!==V[at(x+1,y,z)]<0)quad(id[at(x,y-1,z-1)],id[at(x,y,z-1)],id[at(x,y,z)],id[at(x,y-1,z)],a);if(a!==V[at(x,y+1,z)]<0)quad(id[at(x-1,y,z-1)],id[at(x-1,y,z)],id[at(x,y,z)],id[at(x,y,z-1)],a);if(a!==V[at(x,y,z+1)]<0)quad(id[at(x-1,y-1,z)],id[at(x,y-1,z)],id[at(x,y,z)],id[at(x-1,y,z)],a)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(I);g.computeVertexNormals();return g;
}
export function face(open){
 const s=p0=>{const p=[Math.abs(p0[0]),p0[1],p0[2]],m=-.205-open*.045;let d=egg(p,0,.1,-.05,.35,.42,.4);d=smin(d,egg(p,0,-.18-open*.05,.06,.235,.27+open*.03,.27),.12);d=smin(d,cone(p,[0,.1,.335],[.17,.115,.27],.036,.032),.05);d=smax(d,-ball(p,.14,.03,.405,.085),.05);d=smin(d,egg(p,.135,.03,.27,.078,.052,.062),.012);d=smax(d,-egg(p,.135,.028,.337,.052,.006,.02),.008);
  d=smin(d,cone(p,[0,.08,.335],[0,-.085,.425],.026,.043),.03);d=smin(d,ball(p,.045,-.095,.375,.034),.025);d=smax(d,-ball(p,.024,-.125,.405,.013),.012);d=smin(d,ball(p,.18,-.07,.225,.085),.09);d=smin(d,ball(p,0,-.37-open*.07,.265,.07),.09);
  if(open>0){d=smax(d,-egg(p,0,m,.36,.075,.085,.2),.025);
   // 開いた口の唇は、縦長の輪
   const a=Math.atan2(p[1]-m,p[0]),x=Math.cos(a)*.083,y=Math.sin(a)*.094,z=.322-.13*x*2-(y<0?-.25*y:0)*-.4;d=smin(d,len(p[0]-x,p[1]-m-y,p[2]-z)-.017,.035)}
  else{d=smin(d,cone(p,[0,m+.022,.362],[.08,m+.006,.325],.021,.012),.014);d=smin(d,cone(p,[0,m-.022,.355],[.075,m-.006,.322],.025,.012),.014)}
  d=smin(d,egg(p,.36,.0,-.03,.035,.1,.065),.03);return smin(d,cone(p,[0,-.3,-.06],[0,-1,-.16],.17,.19),.07)};
 return {geo:mesh(s,[-.44,-.8,-.5],[.44,.56,.5],.0165),zf:.46};
}
// 手。手のひらが手前を向く。指3節ずつに骨を入れる
const F=[[[-.15,.44,0],[-.08,1,0],.4,.049],[[-.05,.47,0],[-.015,1,0],.45,.051],[[.05,.455,0],[.05,1,0],.41,.048],[[.145,.41,0],[.13,1,0],.32,.042]],B=[];
B.push({a:[0,-.02,0],b:[0,-1.5,0],r:[.1,.15],parent:-1});
for(const [o,d,l,r] of F){const k=len(...d);let q=o;[.45,.3,.25].forEach((w,i)=>{const e=q.map((v,j)=>v+d[j]/k*l*w);B.push({a:q,b:e,r:[r*(1-i*.09),r*(1-(i+1)*.09)],parent:i?B.length-1:-1,axis:[1,0,0],finger:1});q=e})}
{let q=[-.13,.1,.03];for(const [d,l] of [[[-.62,.72,.25],.18],[[-.45,.88,.12],.145],[[-.25,.96,.05],.12]]){const k=len(...d),e=q.map((v,j)=>v+d[j]/k*l);B.push({a:q,b:e,r:[.056,.05],parent:B.length>13?B.length-1:-1,axis:[.75,.45,-.5],finger:2});q=e}}
export function hand(){
 const palm=p=>{let d=smin(smin(cone(p,[-.09,.1,0],[-.13,.42,0],.075,.056),cone(p,[.09,.1,0],[.125,.39,0],.07,.05),.05),cone(p,[0,.02,0],[0,.44,0],.085,.058),.07);d=smin(d,egg(p,-.1,.17,.045,.085,.14,.055),.04);return smin(d,egg(p,.105,.15,.04,.07,.14,.05),.04)},bone=(b,p)=>cone(p,b.a,b.b,...b.r);
 const g=mesh(p=>{let d=palm(p);d=smin(d,bone(B[0],p),.06);let e=9;for(let i=1;i<B.length;i+=3){let c=9;for(let j=0;j<3;j++)c=smin(c,bone(B[i+j],p),.012);d=smin(d,c,i===13?.045:.022)}return d},[-.42,-1.2,-.2],[.32,1.02,.22],.0145),P=g.attributes.position,si=new Uint16Array(P.count*4),sw=new Float32Array(P.count*4);
 for(let i=0;i<P.count;i++){const p=[P.getX(i),P.getY(i),P.getZ(i)],w=[[0,Math.exp(-(Math.max(palm(p),-.02)+.02)/.014)]];B.forEach((b,j)=>w.push([j+1,Math.exp(-(Math.max(bone(b,p),-.02)+.02)/.014)]));w.sort((a,b)=>b[1]-a[1]);const s=w[0][1]+w[1][1]+w[2][1]+w[3][1];for(let j=0;j<4;j++){si[i*4+j]=w[j][0];sw[i*4+j]=w[j][1]/s}}
 g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));return {geo:g,zf:.1,bones:B};
}
export function handObject(h,mat){
 const root=new THREE.Bone,list=[root],o=new THREE.SkinnedMesh(h.geo,mat);for(const b of h.bones){const n=new THREE.Bone,p=b.parent<0?null:h.bones[b.parent];n.position.set(...b.a.map((v,i)=>v-(p?p.a[i]:0)));(p?list[b.parent+1]:root).add(n);list.push(n)}o.add(root);o.updateMatrixWorld(true);o.bind(new THREE.Skeleton(list));
 const ax=h.bones.map(b=>b.axis&&new V3(...b.axis).normalize());
 // curl: 指の曲げ 0〜1、spread: 指の開き、arm: 腕を奥へ倒す角度
 o.userData.pose=(curl,arm,sp=0)=>{h.bones.forEach((b,i)=>{const n=list[i+1];if(!i){n.rotation.x=arm;return}const f=Math.floor((i-1)/3),j=(i-1)%3,c=typeof curl==='function'?curl(f):curl;n.quaternion.setFromAxisAngle(ax[i],b.finger===2?c*[.5,.7,.8][j]:c*[1.1,1.5,1][j]);if(!j&&b.finger===1)n.rotateZ(-(f-1.5)*sp)})};return o;
}
// 大蛇。通り道に沿って毎コマ形を作る
export function serpent(mat,seg=260,ring=18){
 const n=(seg+1)*(ring+1),g=new THREE.BufferGeometry,P=new Float32Array(n*3),N=new Float32Array(n*3),UV=new Float32Array(n*2),I=[];g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));for(let i=0;i<seg;i++)for(let j=0;j<ring;j++){const a=i*(ring+1)+j,b=a+ring+1;I.push(a,a+1,b,b,a+1,b+1)}g.setIndex(I);for(let i=0;i<=seg;i++)for(let j=0;j<=ring;j++){UV[(i*(ring+1)+j)*2]=i/seg*46;UV[(i*(ring+1)+j)*2+1]=j/ring*8}g.setAttribute('uv',new THREE.BufferAttribute(UV,2));const o=new THREE.Mesh(g,mat),eyes=[1,-1].map(()=>{const e=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshStandardMaterial({color:'#200800',emissive:'#FFB020',emissiveIntensity:2.5}));o.add(e);return e}),q=new V3,t=new V3,u=new V3,v=new V3,Z=new V3(0,0,1);
 // path(k): 頭から尾へ k=0〜1 の位置
 o.userData.shape=(path,R)=>{for(let i=0;i<=seg;i++){const k=i/seg;q.fromArray(path(k));t.fromArray(path(Math.min(1,k+.003))).sub(k>.996?u.fromArray(path(k-.003)):q);if(k>.996)t.negate().negate();t.normalize();u.crossVectors(Z,t).normalize();v.crossVectors(t,u);
   const h=k*15,head=h<.35?.62*Math.sqrt(Math.max(0,1-(1-h/.35)**2)):.62+.83*smooth(.3,1.15,h)-.6*smooth(1.3,2.4,h),r=R*(h<2.4?head:.85+.22*smooth(.16,.4,k))*(1-smooth(.45,1,k)*.95),fl=h<2.4?lerp(.62,1,smooth(1.2,2.4,h)):1;if(i===Math.round(.95/15*seg))eyes.forEach((e,j)=>{const a=j?1:-1;for(let m=0;m<3;m++)e.position.setComponent(m,q.getComponent(m)+(u.getComponent(m)*a*.62+v.getComponent(m)*.56)*r);e.scale.setScalar(R*.19)});
   for(let j=0;j<=ring;j++){const a=j/ring*TAU,c=Math.cos(a),s=Math.sin(a),z=(i*(ring+1)+j)*3,ridge=1+.07*Math.max(0,s)**8;for(let m=0;m<3;m++){const d=u.getComponent(m)*c+v.getComponent(m)*s*fl;P[z+m]=q.getComponent(m)+d*r*ridge;N[z+m]=u.getComponent(m)*c+v.getComponent(m)*s/fl}}}g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true};return o;
}

// 鱗。凹凸の絵として貼る
export function scales(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,128,128);for(const [x,y] of [[0,0],[128,0],[0,128],[128,128],[64,64]]){const k=g.createRadialGradient(x+14,y,4,x,y,66);k.addColorStop(0,'#fff');k.addColorStop(.75,'#999');k.addColorStop(1,'#000');g.fillStyle=k;g.beginPath();g.moveTo(x-64,y);g.lineTo(x,y-64);g.lineTo(x+64,y);g.lineTo(x,y+64);g.fill()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;
}
