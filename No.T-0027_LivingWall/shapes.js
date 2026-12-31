// 手・動物・どくろ・蛇を、計算（距離の関数）から作る。素材ファイルは使わない
import {THREE,TAU,clamp,lerp,smooth} from './base/kit.js?v=20261231-14';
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
// 動物とどくろ。顔が手前を向く。eyes は光る目の位置（右側。左は対称）
const chain=(p,P,k)=>{let d=9;for(let i=0;i<P.length-1;i++){const [a,b]=[P[i],P[i+1]];d=smin(d,cone(p,a,b,a[3],b[3]),k)}return d};
const tuft=(p,n,a)=>{const t=Math.atan2(p[1],p[0]);return a*(Math.abs(((t*n/TAU*1)%1+1)%1-.5)*2-.5)};
const BEASTS={
 wolf:{eyes:[.105,.085,.262,.026],zf:.6,f:p=>{let d=egg(p,0,.08,-.08,.27,.26,.31);const fur=Math.sin(p[1]*46+p[0]*22)*.012;d=smin(d,egg(p,.17,-.1,-.08,.2,.27,.17)+fur,.06);d=smin(d,cone(p,[0,-.2,-.15],[0,-.62,-.2],.25,.3)+fur,.08);
   d=smin(d,chain(p,[[0,.04,.2,.115],[0,-.03,.36,.088],[0,-.055,.5,.066]],.03),.06);d=smin(d,egg(p,.045,-.09,.46,.05,.05,.085),.03);d=smin(d,cone(p,[.03,.125,.235],[.17,.185,.11],.042,.035),.03);d=smax(d,-ball(p,.115,.08,.31,.045),.025);
   d=smin(d,egg(p,0,-.02,.56,.045,.034,.035),.012);let j=chain(p,[[0,-.19,.1,.1],[0,-.25,.28,.062],[0,-.265,.41,.042]],.02);d=smin(d,j,.03);d=smax(d,-egg(p,0,-.17,.36,.062,.042,.2),.015);
   d=Math.min(d,cone(p,[.047,-.115,.5],[.045,-.2,.505],.018,.003),cone(p,[.032,-.235,.42],[.035,-.165,.44],.014,.003));
   const e=cone(p,[.16,.24,-.1],[.23,.56,-.12],.105,.01);return smin(d,smax(e,-cone(p,[.165,.26,-.01],[.225,.5,-.06],.07,.004),.015),.03)}},
 bull:{eyes:[.2,.1,.155,.03],zf:.5,f:p=>{let d=chain(p,[[0,.16,-.04,.25],[0,-.08,.13,.19],[0,-.28,.27,.145]],.08);d=smin(d,egg(p,0,-.34,.31,.18,.12,.14),.05);d=smin(d,egg(p,0,.27,.08,.17,.1,.14)+Math.sin(p[0]*60)*Math.sin(p[1]*55+1)*.012,.05);d=smax(d,-egg(p,.085,-.31,.44,.034,.026,.05),.015);d=smax(d,-egg(p,0,-.405,.44,.13,.007,.1),.01);
   d=smin(d,cone(p,[.08,.17,.2],[.22,.16,.08],.045,.035),.04);d=smax(d,-ball(p,.215,.095,.2,.04),.02);d=smin(d,cone(p,[.2,.15,-.08],[.45,.08,-.1],.065,.02),.04);d=smin(d,cone(p,[0,0,-.2],[0,-.6,-.3],.3,.42),.12);
   d=smin(d,chain(p,[[.17,.3,-.04,.085],[.38,.33,0,.068],[.51,.46,.1,.045],[.5,.62,.22,.008]],.03),.03);
   const y=p[1]+.45,z=p[2]-.43;return Math.min(d,len(len(p[0],y)-.07,z)-.014)}},
 lion:{eyes:[.105,.1,.262,.027],zf:.52,f:p=>{const r=len(p[0],p[1]*.95),m=tuft([p[0],p[1]-.02],26,.05)*smooth(.2,.45,r)+Math.sin(r*34)*.01;let d=egg(p,0,0,-.2,.5,.55,.26)+m;d=smin(d,egg(p,0,.05,-.02,.29,.31,.28),.05);
   d=smin(d,chain(p,[[0,.13,.2,.085],[0,.02,.36,.08]],.03),.05);d=smin(d,egg(p,.075,-.075,.37,.095,.075,.1),.03);d=smin(d,egg(p,0,.025,.45,.065,.032,.035),.014);d=smin(d,cone(p,[.045,.15,.25],[.18,.18,.15],.04,.036),.03);d=smax(d,-ball(p,.115,.095,.315,.048),.022);
   d=smin(d,egg(p,0,-.3,.24,.12,.085,.13),.04);d=smax(d,-egg(p,0,-.185,.34,.1,.075,.2),.02);d=Math.min(d,cone(p,[.07,-.12,.415],[.066,-.235,.42],.022,.003),cone(p,[.06,-.26,.33],[.062,-.18,.345],.018,.003));for(let i=0;i<2;i++)d=Math.min(d,ball(p,.013+i*.024,-.135,.43,.012));
   return smin(d,smax(egg(p,.27,.33,.0,.095,.095,.06),-egg(p,.265,.325,.06,.06,.06,.05),.015),.03)}},
 eagle:{eyes:[.15,.115,.2,.036],zf:.54,f:p=>{const row=(p[1]*13%1+1)%1,f=.022*(row-.5)*smooth(.05,-.2,p[1])+.012*Math.sin(p[0]*50+Math.floor(p[1]*13)*1.6)*smooth(.05,-.2,p[1]);let d=egg(p,0,.12,-.05,.26,.25,.31);d=smin(d,cone(p,[0,-.02,-.1],[0,-.62,-.18],.24,.42)-f,.08);
   d=smin(d,chain(p,[[0,.09,.18,.125],[0,.075,.36,.085],[0,-.01,.465,.052],[0,-.15,.49,.007]],.03),.03);d=smin(d,cone(p,[0,-.025,.16],[0,-.055,.36],.075,.02),.012);d=smax(d,-chain(p,[[.16,-.0,.2,.012],[.05,.005,.4,.008]],.01),.012);d=smax(d,-ball(p,.15,.11,.255,.05),.02);
   return smin(d,cone(p,[.045,.185,.27],[.235,.205,.09],.036,.026),.02)}},
 skull:{eyes:[.135,.03,.2,.034],zf:.45,f:p=>{const x=p[0];let d=egg(p,0,.13,-.06,.35,.38,.4);d=smin(d,egg(p,0,-.14,.13,.2,.18,.2),.07);d=smin(d,cone(p,[.16,-.045,.27],[.31,.0,.0],.045,.035),.03);d=smin(d,cone(p,[.04,.115,.335],[.21,.11,.23],.034,.03),.03);d=smax(d,-egg(p,.135,.025,.34,.088,.078,.17),.02);d=smax(d,-cone(p,[.022,-.075,.36],[.012,-.0,.34],.036,.014),.012);d=smax(d,-egg(p,.3,-.12,.1,.09,.12,.14),.03);
   let j=chain(p,[[.235,-.1,.0,.04],[.2,-.36,.1,.045],[0,-.43,.26,.062]],.03);d=smin(d,j,.012);d=smin(d,egg(p,0,-.25,.05,.17,.16,.16),.03);d=smax(d,-egg(p,0,-.285,.33,.13,.036,.2),.012);
   for(const y of [-.232,-.34])for(let i=0;i<4;i++){const X=.02+i*.038;d=Math.min(d,egg(p,X,y,.33-X*X*3.2-(y<-.3?.02:0),.019,.036,.022))}return d}}
};
export const BEAST_IDS=Object.keys(BEASTS);
export function beast(id,step=.0165){const b=BEASTS[id];return {geo:mesh(p=>b.f([Math.abs(p[0]),p[1],p[2]]),id==='skull'?[-.44,-.56,-.5]:[-.62,-.72,-.52],id==='skull'?[.44,.56,.5]:[.62,.72,.64],step),zf:b.zf,eyes:b.eyes}}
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
