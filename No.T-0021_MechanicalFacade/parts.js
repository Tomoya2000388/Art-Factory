// 機械の部品。歯車は歯の大きさ（モジュール）をそろえ、歯数の比で回転が決まる
import {THREE,TAU} from './base/kit.js?v=20261231-12';
const V2=THREE.Vector2,V3=THREE.Vector3;
export const SPOKES={12:6,18:6,24:6,36:6,48:8};
export function merge(list){
 const P=[],N=[],U=[];for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count*3;i++){P.push(p.array[i]);N.push(n.array[i])}for(let i=0;i<p.count*2;i++)U.push(u?u.array[i]:0);g0.dispose();if(g!==g0)g.dispose()}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));o.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));o.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));return o;
}
export const cyl=(r,h,seg=32,x=0,y=0,z=0,r2=r)=>new THREE.CylinderGeometry(r2,r,h,seg).rotateX(Math.PI/2).translate(x,y,z);
export const box=(w,h,d,x=0,y=0,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
export function gearGeometry(n,m,t){
 const r=m*n/2,ro=r+m*.92,rr=r-m*1.15,p=TAU/n,pts=[],P=(a,q)=>pts.push(new V2(Math.cos(a)*q,Math.sin(a)*q));
 for(let i=0;i<n;i++){const a=i*p;P(a-.36*p,rr);P(a-.3*p,r-m*.5);P(a-.235*p,r);P(a-.12*p,ro);P(a+.12*p,ro);P(a+.235*p,r);P(a+.3*p,r-m*.5);P(a+.36*p,rr)}
 const s=new THREE.Shape(pts),k=SPOKES[n],hub=Math.max(m*1.9,r*.2),in0=hub+m*.7,out0=rr-m*1.35;
 if(out0-in0>m*1.2)for(let i=0;i<k;i++){const a=i*TAU/k,h=new THREE.Path,w=m*.62,a0=a+Math.asin(Math.min(.9,w/in0)),a1=a+TAU/k-Math.asin(Math.min(.9,w/in0)),b0=a+Math.asin(w/out0),b1=a+TAU/k-Math.asin(w/out0),q=[];for(let j=0;j<=10;j++)q.push([b0+(b1-b0)*j/10,out0]);if(a1>a0)for(let j=6;j>=0;j--)q.push([a0+(a1-a0)*j/6,in0]);else q.push([a+TAU/k/2,in0]);h.setFromPoints(q.map(([x,y])=>new V2(Math.cos(x)*y,Math.sin(x)*y)).reverse());s.holes.push(h)}
 else for(let i=0;i<k;i++){const a=(i+.5)*TAU/k,h=new THREE.Path;h.absarc(Math.cos(a)*(hub+rr)/2,Math.sin(a)*(hub+rr)/2,(rr-hub)*.28,0,TAU,true);s.holes.push(h)}
 const b=m*.11,g=new THREE.ExtrudeGeometry(s,{depth:t-b*2,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:1,curveSegments:10}).translate(0,0,-t/2+b),list=[g,cyl(hub,t*1.55,36,0,0,0,hub*.94),cyl(hub*.55,t*2,k)];
 // 外周の内側に、厚みの変化を付ける
 if(n>12)list.push(new THREE.TorusGeometry(rr-m*.7,m*.2,8,Math.max(36,n*2)).translate(0,0,t/2-m*.05));
 for(let i=0;i<k;i++){const a=(i+.5)*TAU/k;list.push(cyl(m*.24,t*1.75,6,Math.cos(a)*hub*.78,Math.sin(a)*hub*.78))}
 return merge(list);
}
// かみ合う相手の角度。歯の中心と、相手の谷の中心がそろう
export const meshed=(phi,nA,nB,th)=>th+Math.PI-Math.PI/nB+(th-phi)*nA/nB;
// ざらつきと細かい傷。金属の映り込みに変化を付ける
export function scratches(seed){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),r=seed;g.fillStyle='#999';g.fillRect(0,0,512,512);for(let i=0;i<260;i++){const x=r()*512,y=r()*512,q=8+r()*60,v=r()<.5?0:255,k=g.createRadialGradient(x,y,0,x,y,q);k.addColorStop(0,`rgba(${v},${v},${v},${.05+r()*.12})`);k.addColorStop(1,`rgba(${v},${v},${v},0)`);g.fillStyle=k;for(const [a,b] of [[0,0],[512,0],[0,512],[-512,0],[0,-512]]){g.setTransform(1,0,0,1,a,b);g.fillRect(x-q,y-q,q*2,q*2)}g.setTransform(1,0,0,1,0,0)}for(let i=0;i<500;i++){g.strokeStyle=`rgba(${r()<.5?'255,255,255':'0,0,0'},${.05+r()*.2})`;g.lineWidth=.5+r();const x=r()*512,y=r()*512,a=r()*TAU,l=5+r()*40;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.3,.3);t.anisotropy=8;return t;
}
// 鋲を打った鉄板
export function plate(w,h,color){
 let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const k=40,c=document.createElement('canvas');c.width=Math.min(2048,Math.round(w*k));c.height=Math.round(c.width*h/w);const g=c.getContext('2d'),q=c.width/w;g.fillStyle=color;g.fillRect(0,0,c.width,c.height);const s=2.4*q,W=c.width,H=c.height;for(let y=0;y<H;y+=s)for(let x=(Math.round(y/s)%2)*-s/2;x<W;x+=s*1.5){g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'0,0,0'},${Math.abs(Math.sin(x*3.1+y))*.09})`;g.fillRect(x,y,s*1.5,s);g.strokeStyle='rgba(0,0,0,.75)';g.lineWidth=q*.05;g.strokeRect(x,y,s*1.5,s);for(let i=0;i<7;i++)for(const v of [.08,.92]){const X=x+s*1.5*(.05+.15*i),Y=y+s*v;g.fillStyle='rgba(0,0,0,.6)';g.beginPath();g.arc(X+q*.02,Y+q*.03,q*.06,0,7);g.fill();g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.arc(X,Y,q*.045,0,7);g.fill()}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
// 角を丸めた管
export function pipe(points,r){
 const path=new THREE.CurvePath,q=points.map(p=>new V3(...p)),k=r*2.6;let a=q[0];for(let i=1;i<q.length-1;i++){const p=q[i],u=new V3().subVectors(p,q[i-1]).normalize(),v=new V3().subVectors(q[i+1],p).normalize(),s=p.clone().addScaledVector(u,-k),e=p.clone().addScaledVector(v,k);path.add(new THREE.LineCurve3(a,s));path.add(new THREE.QuadraticBezierCurve3(s,p,e));a=e}path.add(new THREE.LineCurve3(a,q.at(-1)));
 const list=[];for(const c of path.curves)list.push(new THREE.TubeGeometry(c,c.isLineCurve3?1:10,r,14));
 // 継ぎ手
 for(let i=0;i<q.length-1;i++){const d=new V3().subVectors(q[i+1],q[i]),l=d.length();d.normalize();for(let s=k*1.4;s<l-k*.6;s+=Math.max(2.2,l/4)){const g=new THREE.CylinderGeometry(r*1.38,r*1.38,r*.7,16),m=new THREE.Matrix4().compose(q[i].clone().addScaledVector(d,s),new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d),new V3(1,1,1));list.push(g.applyMatrix4(m))}}
 return merge(list);
}
// 2つの同じ大きさの滑車に掛けた帯。長さは歯の間隔の整数倍
export function belt(d,ang,r,w,th){
 const g=new THREE.BufferGeometry,P=[],N=[],U=[],pts=[],n=24;for(let i=0;i<=n;i++){const a=Math.PI/2+Math.PI*i/n;pts.push([Math.cos(a)*r,Math.sin(a)*r,Math.cos(a),Math.sin(a)])}for(let i=0;i<=n;i++){const a=-Math.PI/2+Math.PI*i/n;pts.push([d+Math.cos(a)*r,Math.sin(a)*r,Math.cos(a),Math.sin(a)])}pts.push(pts[0]);
 let L=0;const len=[0];for(let i=1;i<pts.length;i++)len.push(L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],u=len[i],v=len[i+1],o=(p,k,z)=>[p[0]+p[2]*k,p[1]+p[3]*k,z],quad=(q,ns,us)=>{for(const j of [0,1,2,0,2,3]){P.push(...q[j]);N.push(...ns[j]);U.push(...us[j])}};
  const na=[a[2],a[3],0],nb=[b[2],b[3],0];quad([o(a,th,-w/2),o(a,th,w/2),o(b,th,w/2),o(b,th,-w/2)].reverse(),[na,na,nb,nb].reverse(),[[u,0],[u,1],[v,1],[v,0]].reverse());const z=[0,0,1];quad([o(a,-th,w/2),o(b,-th,w/2),o(b,th,w/2),o(a,th,w/2)].reverse(),[z,z,z,z],[[u,.4],[v,.4],[v,.6],[u,.6]].reverse());quad([o(a,-th,-w/2),o(a,-th,w/2),o(b,-th,w/2),o(b,-th,-w/2)],[na,na,nb,nb].map(q=>q.map(e=>-e)),[[u,0],[u,1],[v,1],[v,0]])}
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));g.rotateZ(ang);g.userData.length=L;return g;
}
export function dial(kind,colors){
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.translate(512,512);g.textAlign='center';g.textBaseline='middle';
 if(kind==='clock'){g.fillStyle=colors.ink;const R=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];g.font='700 92px Georgia,"Times New Roman",serif';R.forEach((t,i)=>{g.save();g.rotate(i*TAU/12);g.fillText(t,0,-410);g.restore()});for(let i=0;i<60;i++){g.save();g.rotate(i*TAU/60);g.fillRect(-(i%5?3:7),-498,i%5?6:14,i%5?22:34);g.restore()}}
 else{g.fillStyle='#F2EAD6';g.beginPath();g.arc(0,0,512,0,7);g.fill();g.strokeStyle=g.fillStyle='#1b1510';for(let i=0;i<=40;i++){g.save();g.rotate(-2.3+4.6*i/40);g.fillRect(-(i%5?4:9),-450,i%5?8:18,i%5?40:80);g.restore()}g.fillStyle='#C8372D';g.save();g.beginPath();g.arc(0,0,425,-Math.PI/2+1.3,-Math.PI/2+2.3);g.arc(0,0,385,-Math.PI/2+2.3,-Math.PI/2+1.3,true);g.fill();g.restore();g.fillStyle='#1b1510';g.font='700 90px Georgia,serif';g.fillText('MPa',0,190)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
