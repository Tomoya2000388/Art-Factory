// 折り紙の計算。面は「平らなときの多角形」と「折り線まわりの回転」で表すため、紙は伸び縮みしない
import {THREE,TAU,clamp,lerp,rng} from './base/kit.js?v=20261231-10';
const M4=THREE.Matrix4,V3=THREE.Vector3;
export const hinge=(p,q,a,out=new M4)=>{const d=new V3(q[0]-p[0],q[1]-p[1],0).normalize();out.makeRotationAxis(d,a);const e=out.elements,x=p[0],y=p[1];e[12]=x-(e[0]*x+e[4]*y);e[13]=y-(e[1]*x+e[5]*y);e[14]=-(e[2]*x+e[6]*y);return out};
// 直線の左側（side=1）・右側（-1）を切り出す
const clip=(poly,p,q,side)=>{const f=v=>((q[0]-p[0])*(v[1]-p[1])-(q[1]-p[1])*(v[0]-p[0]))*side,out=[];poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],s=f(a),t=f(b);if(s>=0)out.push(a);if(s*t<0){const k=s/(s-t);out.push([lerp(a[0],b[0],k),lerp(a[1],b[1],k)])}});return out};
const area=P=>Math.abs(P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2);
const at=(m,[x,y],z=0)=>{const e=m.elements;return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]};
const inv2=(m,[x,y])=>{const e=m.elements,X=x-e[12],Y=y-e[13],d=e[0]*e[5]-e[4]*e[1];return [(X*e[5]-Y*e[4])/d,(Y*e[0]-X*e[1])/d]};
// 順に折る紙。folds: {p,q,side,angle,up,step} 同じstepは同時に折る
export function sequence(rect,folds){
 let faces=[{poly:rect,m:new M4,rec:[],layers:[0]}];const min=area(rect)*1e-6;
 folds.forEach((f,k)=>{
  const next=[],moving=[];for(const a of faces){const flat=a.poly.map(v=>{const w=at(a.m,v);return [w[0],w[1]]});for(const s of [f.side,-f.side]){const c=clip(flat,f.p,f.q,s);if(c.length<3||area(c)<min)continue;const o={poly:c.map(v=>inv2(a.m,v)),m:a.m.clone(),rec:a.rec.slice(),layers:a.layers.slice()};next.push(o);if(s===f.side)moving.push(o)}}
  const L=next.map(o=>o.layers.at(-1)),hi=Math.max(...L),lo=Math.min(...L),full=Math.abs(f.angle)>3;
  // 180°折ると、動く側の重なり順が裏返る
  for(const o of next){const l=o.layers.at(-1);if(moving.includes(o)){o.rec.push(k);o.m.premultiply(hinge(f.p,f.q,f.angle*f.side*f.up));o.layers.push(full?(f.up>0?hi+1+(hi-l):lo-1-(l-lo)):l)}else o.layers.push(l)}
  faces=next;
 });
 const steps=[...new Set(folds.map(f=>f.step))],n=steps.length,R=folds.map(()=>new M4),I=new M4;
 return {faces,steps:n,pose(q,ease,eps,extra){
  const prog=folds.map(f=>ease(clamp(q*n-steps.indexOf(f.step))));folds.forEach((f,k)=>hinge(f.p,f.q,f.angle*f.side*f.up*prog[k],R[k]));
  return faces.map(a=>{const m=new M4;for(const k of a.rec)m.premultiply(R[k]);let z=a.layers[0];prog.forEach((p,k)=>{z=lerp(z,a.layers[k+1],p)});m.premultiply(I.makeTranslation(0,0,z*eps));if(extra)m.premultiply(extra);return {poly:a.poly,m}})}};
}
export const box=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
// 区画を、隣の区画に親子でつなぐ。中心から外へ1枚ずつ開く
export function tree(bays,cx,cy){
 const near=(a,b)=>Math.abs(a-b)<.05,done=new Map,root=bays.reduce((s,b,i)=>Math.hypot(b.cx-cx,b.cy-cy)<Math.hypot(bays[s].cx-cx,bays[s].cy-cy)?i:s,0),order=[root];done.set(root,{parent:-1,depth:0});
 for(let k=0;k<order.length;k++){const a=bays[order[k]];bays.forEach((b,i)=>{if(done.has(i))return;const ov=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),oh=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0);let h=null;
  if(near(a.x1,b.x0)&&oh>.1)h=[[b.x0,b.y0],[b.x0,b.y1],-1];else if(near(a.x0,b.x1)&&oh>.1)h=[[b.x1,b.y0],[b.x1,b.y1],1];else if(near(a.y1,b.y0)&&ov>.1)h=[[b.x0,b.y0],[b.x1,b.y0],1];else if(near(a.y0,b.y1)&&ov>.1)h=[[b.x0,b.y1],[b.x1,b.y1],-1];
  if(h){done.set(i,{parent:order[k],depth:done.get(order[k]).depth+1,h});order.push(i)}})}
 bays.forEach((b,i)=>{if(!done.has(i)){done.set(i,{parent:-1,depth:0});order.push(i)}});return order.map(i=>({i,...done.get(i)}));
}
// 折り鶴。正方形の13点が、鶴の形の点へ動く
const r2=.70711;
export const CRANE={flat:[[0,0],[1,1],[-1,-1],[-1,1],[1,-1],[0,1],[-1,0],[0,-1],[1,0],[.8,.8],[.75,1],[1,.75],[-.8,-.8]],
 // O, A頭, C尾, B左翼, D右翼, AB, BC, CD, DA, 首, 頭の端2つ, 尾の付け根
 bird:[[0,0,.34],[0,1.16,.56],[0,-1.22,.62],[-1.32,.04,.26],[1.32,.04,.26],[-.05,.34,-.2],[-.05,-.34,-.2],[.05,-.34,-.2],[.05,.34,-.2],[0,.86,.86],[-.03,.84,.76],[.03,.84,.76],[0,-.95,.5]],
 tris:[[0,9,10],[0,10,5],[9,1,10],[0,8,11],[0,11,9],[9,11,1],[0,5,3],[0,3,6],[0,6,12],[6,2,12],[0,12,7],[12,2,7],[0,7,4],[0,4,8]]};
export {at,area};
