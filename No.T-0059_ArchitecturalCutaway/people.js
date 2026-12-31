// 部屋の住人。棒と球だけで体を組み、関節の角度からポーズを作る（部屋ごとに2回の描画で済む）
import {THREE,TAU,lerp} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-14';
import {Solid} from './solid.js?v=20261231-14';
import {inst} from './worlds.js?v=20261231-14';
const V3=THREE.Vector3,M=new THREE.Matrix4,Q=new THREE.Quaternion,UP=new V3(0,1,0),I=new THREE.Quaternion,A=new V3,B=new V3,D=new V3,S=new V3,s=Math.sin,PI=Math.PI;
let rod,ball;const geos=()=>{const g=new THREE.CapsuleGeometry(1,1,3,10).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setY(i,y>.5?.5+(y-.5)*.12:y<-.5?-.5+(y+.5)*.12:y)}const a=new Solid,m=new THREE.Matrix4;a.raw({p:p.array,n:g.attributes.normal.array},m,'#ffffff');g.dispose();const b=new Solid;b.ball(0,0,0,1,'#ffffff',{n:14});return [a.build(),b.build()]};
const SKIN=['#f0c8a0','#c98d62','#8a5a3c','#ffdcc0'],TOP=['#d9533c','#3f7fc4','#e8b840','#5aa86a','#8a5fc0','#f0eee6','#e07a9a'],LEG=['#2c3a55','#4a4038','#6a7480','#30303a'],HAIR=['#2a1c14','#6a3c1c','#c9964a','#8a8a90','#141218'];
const PARTS=11,BALLS=6;
// 角度: lean 前傾, hip 高さ, L/R=[もも前,ひざ], a/b=[腕前,腕横,ひじ], head 首, bob
const POSE={
 stand:(t)=>({lean:0,L:[.03,0],R:[-.03,0],a:[.05,.12,.15],b:[.05,.12,.15],bob:s(t*TAU)*.006,turn:s(t*TAU)*.25}),
 walk:t=>{const k=s(t*TAU*8);return {lean:.06,L:[k*.5,Math.max(0,-Math.cos(t*TAU*8))*.8],R:[-k*.5,Math.max(0,Math.cos(t*TAU*8))*.8],a:[-k*.5,.08,.4],b:[k*.5,.08,.4],bob:Math.abs(Math.cos(t*TAU*8))*.015-.012}},
 climb:t=>POSE.walk(t),
 sit:t=>({seat:1,lean:-.06+.05*s(t*TAU),L:[1.5,1.45],R:[1.5,1.45],a:[.6+.25*Math.max(0,s(t*TAU*2)),.15,1.1],b:[.55,.15,.8],turn:s(t*TAU)*.3}),
 type:t=>({seat:1,lean:.1,L:[1.5,1.5],R:[1.5,1.5],a:[.75+.05*s(t*TAU*24),.1,1],b:[.75+.05*s(t*TAU*20+1),.1,1],turn:s(t*TAU)*.12}),
 cook:t=>({lean:.12,L:[.02,0],R:[-.02,0],a:[.8+.12*s(t*TAU*10),.1+.12*Math.cos(t*TAU*10),1],b:[.6,.15,1.1],bob:0,turn:s(t*TAU)*.2}),
 wave:t=>({lean:-.03,L:[.05,0],R:[-.05,0],a:[.1,.15,.2],b:[.2,2.5+.35*s(t*TAU*8),.4],turn:.1*s(t*TAU*2)}),
 dance:t=>{const k=t*TAU*8;return {lean:.08*s(k),L:[.35*Math.max(0,s(k)),.7*Math.max(0,s(k))],R:[.35*Math.max(0,-s(k)),.7*Math.max(0,-s(k))],a:[.9+.9*s(k*.5),.35+.3*s(k*.5+1),1.2+.6*s(k)],b:[.9-.9*s(k*.5),.35+.3*Math.cos(k*.5),1.2-.6*s(k)],bob:-.035*Math.abs(s(k)),turn:.3*s(k*.5),side:.05*s(k)}},
 dj:t=>{const k=t*TAU*8;return {lean:.12+.05*s(k),L:[.1,.1],R:[-.05,.1],a:[.9+.2*s(k*2),.2,.7],b:[.5,2.3+.3*s(k),.3],bob:-.02*Math.abs(s(k)),turn:.2*s(k*.5)}},
 bath:t=>({seat:1,lean:-.5,L:[1.35,.5],R:[1.35,.5],a:[.9,.5,.5],b:[1.2+.15*s(t*TAU*3),.4,.6],turn:s(t*TAU)*.2}),
 sleep:t=>({flat:1,breath:s(t*TAU*3)*.004})
};
export function crowd(r,list,size=1){
 if(!list.length)return ()=>{};[rod,ball]=rod?[rod,ball]:geos();const n=list.length,R=inst(r,rod.clone(),n*PARTS),H=inst(r,ball.clone(),n*BALLS),q=r.q,c=new THREE.Color;
 list.forEach((p,i)=>{const k=a=>a[Math.floor(r.rand()*a.length)],skin=k(SKIN),top=p.coat||k(TOP),leg=k(LEG),hair=k(HAIR);p.h=q*(.5+.05*r.rand())*size;p.ph=r.rand();p.sp=.9+.2*r.rand();[top,top,leg,leg,leg,leg,top,skin,top,skin,skin].forEach((v,j)=>R.setColorAt(i*PARTS+j,c.set(v)));[skin,hair,'#2a2422','#2a2422',skin,skin].forEach((v,j)=>H.setColorAt(i*BALLS+j,c.set(v)))});
 const set=(m,i,a,b,w,d=w)=>{D.copy(b).sub(a);const L=D.length()||1e-6;Q.setFromUnitVectors(UP,D.divideScalar(L));m.setMatrixAt(i,M.compose(A.copy(a).add(b).multiplyScalar(.5),Q,S.set(w,L,d)))},put=(i,v,w,h=w)=>H.setMatrixAt(i,M.compose(v,I,S.set(w,h,w)));
 const F=new V3,X=new V3,Y=new V3,v=Array.from({length:14},()=>new V3);
 return t=>{list.forEach((p,i)=>{
  const h=p.h,n0=Math.max(1,Math.round(t.dur/8)),u=((t.p*n0+p.ph)%1+1)%1,P=POSE[p.pose](p.pose==='dance'||p.pose==='dj'?u-p.ph+(p.ph>.5?.0625:0):u);let x=p.x,y=p.y,z=p.z,yaw=p.yaw;
  if(p.x1!==undefined){const w=(t.p*n0+p.ph)%1,k=w<.5?w*2:2-w*2;x=lerp(p.x,p.x1,k);yaw=((w<.5)===(p.x1>p.x))?PI/2:-PI/2;if(p.h1)y+=p.h1*Math.min(1,k*1.03)}
  if(P.flat){ // 横になる
   const f=p.len||1;v[0].set(x,y,z);v[1].set(x+f*h*.32,y+P.breath*h,z);set(R,i*PARTS,v[0],v[1],h*.075,h*.11);for(let j=1;j<PARTS;j++)R.setMatrixAt(i*PARTS+j,M.makeScale(0,0,0));put(i*BALLS,v[2].set(x-f*h*.1,y+h*.03,z),h*.075,h*.085);put(i*BALLS+1,v[3].set(x-f*h*.135,y+h*.035,z),h*.08);for(let j=2;j<BALLS;j++)H.setMatrixAt(i*BALLS+j,M.makeScale(0,0,0));return}
  F.set(s(yaw),0,Math.cos(yaw));X.set(Math.cos(yaw),0,-s(yaw)); // 前と右
  const hip=v[0].set(x,y+(P.seat?(p.seat??.12)*q+h*.05:h*.48)+(P.bob||0)*h,z).addScaledVector(X,(P.side||0)*h),dir=(o,f,side,sd)=>o.copy(UP).multiplyScalar(-Math.cos(f)*Math.cos(side)).addScaledVector(F,s(f)*Math.cos(side)).addScaledVector(X,sd*s(side));
  Y.copy(UP).multiplyScalar(Math.cos(P.lean||0)).addScaledVector(F,s(P.lean||0));const chest=v[1].copy(hip).addScaledVector(Y,h*.33),neck=v[2].copy(hip).addScaledVector(Y,h*.4),k=i*PARTS;
  set(R,k,hip,chest,h*.085,h*.06);v[3].copy(chest).addScaledVector(X,-h*.09);v[4].copy(chest).addScaledVector(X,h*.09);set(R,k+1,v[3],v[4],h*.05,h*.05);
  [[P.L,-1,2],[P.R,1,4]].forEach(([l,sd,j])=>{const a=v[5].copy(hip).addScaledVector(X,sd*h*.05),b=dir(v[6],l[0],.03,sd).multiplyScalar(h*.24).add(a),e=dir(v[7],l[0]-l[1],.02,sd).multiplyScalar(h*.235).add(b);set(R,k+j,a,b,h*.042);set(R,k+j+1,b,e,h*.033);put(i*BALLS+(sd<0?2:3),v[8].copy(e).addScaledVector(F,h*.025),h*.04,h*.026)});
  [[P.a,-1,6],[P.b,1,8]].forEach(([l,sd,j])=>{const a=v[5].copy(chest).addScaledVector(X,sd*h*.115),b=dir(v[6],l[0],l[1],sd).multiplyScalar(h*.165).add(a),e=dir(v[7],l[0]+l[2],l[1]*(l[1]>1.6?1.05:.6),sd).multiplyScalar(h*.16).add(b);set(R,k+j,a,b,h*.029);set(R,k+j+1,b,e,h*.023);put(i*BALLS+(sd<0?4:5),e,h*.028)});
  set(R,k+10,chest,neck,h*.028);const tn=yaw+(P.turn||0),hd=v[8].copy(neck).addScaledVector(Y,h*.075);put(i*BALLS,hd,h*.072,h*.088);put(i*BALLS+1,v[9].copy(hd).add(v[10].set(-s(tn)*h*.018,h*.026,-Math.cos(tn)*h*.018)),h*.076,h*.08);
 });R.instanceMatrix.needsUpdate=H.instanceMatrix.needsUpdate=true};
}
