// ガラスの割れ方。割れる点のまわりほど細かい破片になるように点をまき、近い点どうしで区切る
import {rng} from './gl.js?v=20261229-1VER';
export const STRIDE=16;
export function shards(a,impacts,count,focus,style,thick,seed){
 const r=rng(seed),P=[],M=1.02,W=a*M,H=M,im=impacts.length?impacts:[[0,0]];
 for(let i=0;i<count;i++){let x,y;const c=im[i%im.length];
  if(r()<focus){const R=2.3*Math.pow(r(),style==='radial'?1.9:1.5),t=style==='radial'?(Math.floor(r()*13)+.5+(r()-.5)*.35)/13*Math.PI*2:r()*Math.PI*2;x=c[0]+Math.cos(t)*R;y=c[1]+Math.sin(t)*R}else{x=(r()*2-1)*W;y=(r()*2-1)*H}
  if(style==='blocks'){x=Math.round(x*5)/5+(r()-.5)*.03;y=Math.round(y*5)/5+(r()-.5)*.03}
  if(style==='long')y=y*.35+(r()-.5)*.02;
  if(Math.abs(x)<W&&Math.abs(y)<(style==='long'?H*.36:H))P.push([x,y])}
 const sy=style==='long'?1/.35:1,out=[],Q=P.map(p=>[p[0],p[1]]);
 Q.forEach((p,i)=>{
  let poly=[[-W,-H/sy],[W,-H/sy],[W,H/sy],[-W,H/sy]];
  const o=Q.map((q,j)=>[(q[0]-p[0])**2+(q[1]-p[1])**2,j]).sort((u,v)=>u[0]-v[0]);
  for(const [d,j] of o){if(j===i||d<1e-9)continue;let far=0;for(const v of poly)far=Math.max(far,(v[0]-p[0])**2+(v[1]-p[1])**2);if(d>4*far)break;
   const q=Q[j],nx=q[0]-p[0],ny=q[1]-p[1],c=(q[0]**2+q[1]**2-p[0]**2-p[1]**2)/2,n=[];
   for(let k=0;k<poly.length;k++){const A=poly[k],B=poly[(k+1)%poly.length],da=A[0]*nx+A[1]*ny-c,db=B[0]*nx+B[1]*ny-c;if(da<=0)n.push(A);if(da<0&&db>0||da>0&&db<0){const t=da/(da-db);n.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t])}}
   poly=n;if(poly.length<3)break}
  if(poly.length<3)return;poly=poly.map(v=>[v[0],v[1]*sy]);
  let cx=0,cy=0;for(const v of poly){cx+=v[0];cy+=v[1]}cx/=poly.length;cy/=poly.length;let di=9,near=im[0];for(const c of im){const d=Math.hypot(cx-c[0],cy-c[1]);if(d<di){di=d;near=c}}
  const rd=[r(),r(),r(),r()],size=Math.sqrt(Math.max(...poly.map(v=>(v[0]-cx)**2+(v[1]-cy)**2))),h=thick/2;
  const put=(x,y,z,nx,ny,nz,e)=>out.push(x-cx,y-cy,z,nx,ny,nz,cx,cy,near[0],near[1],...rd,e,size);
  for(let k=0;k<poly.length;k++){const A=poly[k],B=poly[(k+1)%poly.length],ex=B[0]-A[0],ey=B[1]-A[1],l=Math.hypot(ex,ey)||1,nx=ey/l,ny=-ex/l;
   put(cx,cy,h,0,0,1,1);put(A[0],A[1],h,0,0,1,0);put(B[0],B[1],h,0,0,1,0);
   put(cx,cy,-h,0,0,-1,1);put(B[0],B[1],-h,0,0,-1,0);put(A[0],A[1],-h,0,0,-1,0);
   for(const [v,z] of [[A,h],[A,-h],[B,h],[B,h],[A,-h],[B,-h]])put(v[0],v[1],z,nx,ny,0,-1)}
 });
 return new Float32Array(out);
}
