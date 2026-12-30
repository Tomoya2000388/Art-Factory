// 手を、計算（距離の関数）から作る。素材ファイルは使わない
import {THREE,clamp} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-11';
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
