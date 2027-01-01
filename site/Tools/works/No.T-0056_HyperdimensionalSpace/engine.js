// 高次元の図形を回し、3次元へ射影（または切断）して描く
import {createGL,rgb} from '../../../Shared/studio/glkit.js?v=20261231-14';
import {createStage,sphere,cylinder,put,between,mul,move,scale} from '../../../Shared/studio/stage3d.js?v=20261229-3';
import {make,parts} from './polytopes.js?v=20261231-14';
const TAU=Math.PI*2,RAD=Math.PI/180,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*(3-2*t);
export const PLANES=[['XY',0,1],['XZ',0,2],['YZ',1,2],['XW',0,3],['YW',1,3],['ZW',2,3]],STEREO=['cell5','cell8','cell16','cell24','cell120','cell600','duo'];
export function createEngine(api){
 let cutTube=null,cutBall=null;const kit=createGL(),stage=createStage(kit),ball=stage.mesh(sphere(1,18,12)),tube=stage.mesh(cylinder(10)),one=new Float32Array(20),empty=()=>({pos:new Float32Array(9),nor:new Float32Array(9),col:new Float32Array(12),idx:new Uint32Array(3)}),skin=stage.mesh(empty());
 put(one,0,[1,0,0,0,0,1,0,0,0,0,1,0],[1,1,1]);let g=null,own=null,key='',info='',order=null,hopf=null;
 function load(s){
  const id=[s.shape,s.dim,s.sideP,s.sideQ].join();if(id===key)return;key=id;g=make(s.shape,s.dim,s.sideP,s.sideQ);own=g.C.length?parts(g):null;
  const low=g.V.map(v=>v[g.n-1]*.5+.5+v[0]*.0001);order={v:low,e:g.E.map(([a,b])=>Math.min(low[a],low[b])),f:g.F.map(f=>Math.min(...f.map(i=>low[i]))),c:g.C.map(c=>c.reduce((a,i)=>a+low[i],0)/c.length)};
  // ホップ束：4次元の球面の点を、ふつうの球面の1点へ対応させる。同じ円の上の点は同じ色になる
  hopf=g.V.map(([x,y,z,w=0])=>{const a=2*(x*z+y*w),b=2*(y*z-x*w),c=x*x+y*y-z*z-w*w;return (Math.atan2(b,a)/TAU+.5+c*.15+1)%1});
  info=`頂点 ${g.V.length}　辺 ${g.E.length}　面 ${g.F.length}`+(g.C.length?`　胞 ${g.C.length}`:'');
 }
 return {canvas:kit.canvas,get info(){return info},resize(w,h){kit.resize(w,h);stage.resize(w,h)},
 render(s,m){
  load(s);const n=g.n,cols=s.colors.map(rgb),loopPal=t=>{const x=((t%1)+1)%1*cols.length,i=x|0,f=x-i;return cols[i%cols.length].map((v,k)=>v+(cols[(i+1)%cols.length][k]-v)*f)},pal=t=>{if(cols.length===1)return cols[0];const x=clamp(t)*(cols.length-1),i=Math.min(cols.length-2,x|0),f=x-i;return cols[i].map((v,k)=>v+(cols[i+1][k]-v)*f)};
  // ---- 回転（n次元の回転は、2本の軸がつくる平面の中で起きる）----
  const rise=ease(m.enter)*(1-ease(m.exit)),R=[];for(let i=0;i<n;i++)R.push(Array.from({length:n},(_,k)=>+(i===k)));
  const spin=(a,b,t)=>{const c=Math.cos(t),q=Math.sin(t);for(let k=0;k<n;k++){const x=R[a][k],y=R[b][k];R[a][k]=c*x-q*y;R[b][k]=q*x+c*y}};
  if(s.tilt){spin(0,3%n,.42);spin(1,2,.35);if(n>3)spin(2,3,.27);for(let d=4;d<n;d++)spin(d%4,d,.5+.13*d)}
  PLANES.forEach(([name,a,b])=>{if(b<n)spin(a,b,s['a'+name]*RAD+m.phase(name,s['s'+name]*.5))});for(let d=4;d<n;d++)spin((d*2+1)%4,d,m.phase('hi'+d,s.high*(d%2?1:-1)*.5));
  const flat=s.enterStyle==='dims'&&(m.enter<1||m.exit>0)?Array.from({length:n},(_,k)=>ease(clamp(m.enter*n-k))*(1-ease(clamp(m.exit*n-(n-1-k))))):null;
  const P4=g.V.map(v=>{const o=new Float64Array(n);for(let i=0;i<n;i++){let t=0;for(let k=0;k<n;k++)t+=R[i][k]*v[k]*(flat?flat[k]:1);o[i]=t}return o});
  // ---- 射影 ----
  const D=s.eye,norm=Math.sqrt(D*D-1),stereo=s.proj==='stereo'&&n===4&&!flat,S=s.whole*1.9*(stereo?.42:1);
  const down=p=>{let q=p,z=1;for(let k=n-1;k>=3;k--){const w=q[k],c=s.proj==='ortho'?1:stereo?1/Math.max(.03,1-w):norm/(D-w);z*=c;q=k===3?[q[0]*c,q[1]*c,q[2]*c]:Array.from({length:k},(_,i)=>q[i]*c)}const L=Math.hypot(q[0],q[1],q[2]),lim=stereo?14:99;const f=L>lim?lim/L:1;return [q[0]*S*f,q[1]*S*f,q[2]*S*f,z]};
  const pt=P4.map(down),items=[],size=s.edge*.02*s.whole,thick=z=>s.thickBy?clamp(z,.25,stereo?5:3):1;
  const shade=(w,i,h)=>s.colorBy==='depth'?pal(w*.5+.5):s.colorBy==='hopf'?loopPal(h):s.colorBy==='order'?pal(i):loopPal(i*7.618);
  const vcol=P4.map((p,i)=>shade(n>3?p[3]:p[2],order.v[i],hopf[i])),grow=o=>s.enterStyle==='grow'?ease(clamp(rise*1.7-o*.7)):s.enterStyle==='fade'?rise:1,glow=s.neon+s.pulse*Math.pow(.5+.5*Math.cos(m.phase('pulse',2)),3);
  const mixv=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t),sectionOn=s.section&&n===4,frame=!sectionOn||s.ghost;
  const joint=(a,b,r)=>{if(!r)return [a,b];const d=[0,1,2].map(k=>b[k]-a[k]),l=Math.hypot(...d)||1;return [a.slice(0,3).map((x,k)=>x-d[k]/l*r),b.slice(0,3).map((x,k)=>x+d[k]/l*r)]};
  // ---- 辺 ----
  const dim=sectionOn?.35:1;
  if(s.edge>0&&frame){
   const seg=stereo?(g.E.length>1000?6:g.E.length>300?10:18):1,buf=new Float32Array(g.E.length*seg*20);let c=0;
   g.E.forEach(([a,b],k)=>{const gr=grow(order.e[k]);if(gr<=0)return;const ang=stereo?Math.acos(clamp(P4[a].reduce((t,x,i)=>t+x*P4[b][i],0),-1,1)):0;let prev=pt[a],cp=vcol[a];
    for(let i=1;i<=seg;i++){const t=i/seg*gr;let q;if(stereo){const u=Math.sin((1-t)*ang)/Math.sin(ang),v=Math.sin(t*ang)/Math.sin(ang);q=down(P4[a].map((x,j)=>x*u+P4[b][j]*v))}else q=mixv(pt[a],pt[b],t);const cc=mixv(vcol[a],vcol[b],t);
     if(!stereo||Math.max(Math.hypot(q[0],q[1],q[2]),Math.hypot(prev[0],prev[1],prev[2]))<s.reach*S)put(buf,c++,between(...joint(prev,q,stereo?size*.25*thick(q[3]):0),size*thick((prev[3]+q[3])/2)*(sectionOn?.5:1)),mixv(cp,cc,.5).map(v=>v*dim),glow*dim,1);prev=q;cp=cc}});
   if(c){tube.place(buf,c);items.push(tube)}
   if(s.vertex===0){const b2=new Float32Array(g.V.length*20);let e=0;pt.forEach((p,i)=>{const gr=grow(order.v[i]);if(gr>0&&(!stereo||Math.hypot(p[0],p[1],p[2])<s.reach*S))put(b2,e++,mul(move(p[0],p[1],p[2]),scale(size*thick(p[3])*(sectionOn?.5:1)*Math.min(1,gr*3))),vcol[i].map(v=>v*dim),glow*dim,1)});if(e){ball.place(b2,e);items.push(ball)}}}
  if(s.vertex>0&&frame){const buf=new Float32Array(g.V.length*20);let c=0;pt.forEach((p,i)=>{const gr=grow(order.v[i]);if(gr>0&&(!stereo||Math.hypot(p[0],p[1],p[2])<s.reach*S))put(buf,c++,mul(move(p[0],p[1],p[2]),scale(Math.max(s.vertex,s.edge)*.02*s.whole*thick(p[3])*Math.min(1,gr*2)*(sectionOn?.6:1))),vcol[i].map(v=>v*dim),glow*dim,1)});if(c){ball.place(buf,c);items.push(ball)}}
  // ---- 面・胞・断面 ----
  const tris=[],far=stereo?(s.reach*S)**2:1e9,out=p=>p[0]*p[0]+p[1]*p[1]+p[2]*p[2]>far,push=(a,b,c,x,y,z)=>{if(!out(a)&&!out(b)&&!out(c))tris.push([a,b,c,x,y,z])};let finish=Number(s.faceFinish);
  if(sectionOn){
   // 4次元の図形を、w＝一定の3次元空間で切る。胞の1つひとつが、切り口の多角形1枚になる
   const w0=clamp(s.cut+s.cutMove*Math.sin(m.phase('cut',s.cutSpeed*.8)),-.999,.999)+1e-7,lines=[];const cutAt=([a,b])=>{const u=P4[a][3]-w0,v=P4[b][3]-w0;if(u*v>=0)return null;const t=u/(u-v),q=[0,1,2].map(k=>(P4[a][k]+(P4[b][k]-P4[a][k])*t)*S);return q};
   const hit=g.E.map(cutAt);own.edges.forEach((es,ci)=>{const q=es.flatMap(e=>hit[e]?[hit[e]]:[]);if(q.length<3)return;const c=[0,1,2].map(k=>q.reduce((t,p)=>t+p[k],0)/q.length),u0=q[0].map((x,k)=>x-c[k]),L=Math.hypot(...u0);if(L<1e-6)return;const u=u0.map(x=>x/L);let v=null,far=1e-9;for(const p of q){const d=p.map((x,k)=>x-c[k]),t=d[0]*u[0]+d[1]*u[1]+d[2]*u[2],r=d.map((x,k)=>x-t*u[k]),l=Math.hypot(...r);if(l>far){far=l;v=r.map(x=>x/l)}}if(!v)return;
    const o=q.map(p=>{const d=p.map((x,k)=>x-c[k]);return [Math.atan2(d[0]*v[0]+d[1]*v[1]+d[2]*v[2],d[0]*u[0]+d[1]*u[1]+d[2]*u[2]),p]}).sort((a,b)=>a[0]-b[0]).map(a=>a[1]),col=s.colorBy==='depth'?pal(.5+.5*Math.hypot(...c)/S*(c[1]>0?1:-1)):shade(0,order.c[ci],hopf[g.C[ci][0]]),K=1-s.shrink,f=o.map(p=>p.map((x,k)=>(c[k]+(x-c[k])*K)*rise));for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length];push(c.map(x=>x*rise),a,b,col,col,col);lines.push([a,b,col])}});
   if(s.cutEdge>0&&lines.length){const buf=new Float32Array(lines.length*20),bb=new Float32Array(lines.length*20);const r=s.cutEdge*.02*s.whole;lines.forEach(([a,b,c],i)=>{const k=c.map(v=>v+(1-v)*.5);put(buf,i,between(a,b,r),k,glow+.2);put(bb,i,mul(move(...a),scale(r)),k,glow+.2)});const t=cutTube??=stage.mesh(cylinder(8)),b=cutBall??=stage.mesh(sphere(1,12,8));t.place(buf);b.place(bb);items.push(t,b)}
  }else if(s.faces==='cells'&&own){
   own.faces.forEach((fs,ci)=>{const gr=grow(order.c[ci]);if(gr<=0||order.c[ci]>s.peel+1e-6)return;const c=[0,1,2,3].map(k=>g.C[ci].reduce((t,i)=>t+P4[i][k],0)/g.C[ci].length),K=(1-s.shrink)*gr,q={};for(const i of g.C[ci]){let p=P4[i].map((x,k)=>c[k]+(x-c[k])*K);if(stereo){const l=Math.hypot(...p);p=p.map(x=>x/l)}q[i]=down(p)}
    const cl=Math.hypot(...c)||1,col=shade(c[3]/cl,order.c[ci],hopf[g.C[ci][0]]);for(const f of fs){const F=g.F[f],mid=[0,1,2].map(k=>F.reduce((t,i)=>t+q[i][k],0)/F.length);if(F.length===3)push(q[F[0]],q[F[1]],q[F[2]],col,col,col);else for(let i=0;i<F.length;i++)push(mid,q[F[i]],q[F[(i+1)%F.length]],col,col,col)}})
  }else if(s.faces!=='none'&&!(s.faces==='cells')){
   const N=stereo?(g.F.length>500?2:5):1,K=1-s.shrink;g.F.forEach((F,k)=>{const gr=grow(order.f[k]);if(gr<=0||s.shape==='duo'&&!s.caps&&k>=s.sideP*s.sideQ)return;const c4=Array.from({length:n},(_,j)=>F.reduce((t,i)=>t+P4[i][j],0)/F.length),cc=[0,1,2].map(j=>F.reduce((t,i)=>t+vcol[i][j],0)/F.length),kk=K*gr;
    const pts=F.map(i=>P4[i].map((x,j)=>c4[j]+(x-c4[j])*kk)),on=p=>{if(!stereo)return down(p);const l=Math.hypot(...p);return down(p.map(x=>x/l))};
    const tri=(a,b,c,ca,cb,cd)=>{if(N===1){push(on(a),on(b),on(c),ca,cb,cd);return}const at=(i,j)=>on(a.map((x,q)=>x+(b[q]-x)*i/N+(c[q]-x)*j/N));for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){push(at(i,j),at(i+1,j),at(i,j+1),ca,ca,ca);if(i+j<N-1)push(at(i+1,j),at(i+1,j+1),at(i,j+1),ca,ca,ca)}};
    if(F.length===3)tri(pts[0],pts[1],pts[2],vcol[F[0]],vcol[F[1]],vcol[F[2]]);else for(let i=0;i<F.length;i++){const j=(i+1)%F.length;tri(c4,pts[i],pts[j],cc,vcol[F[i]],vcol[F[j]])}})}
  const view=m.view();
  if(tris.length){
   const clear=finish===3||finish===7,E=view.eye;if(clear){for(const t of tris){const x=(t[0][0]+t[1][0]+t[2][0])/3-E[0],y=(t[0][1]+t[1][1]+t[2][1])/3-E[1],z=(t[0][2]+t[1][2]+t[2][2])/3-E[2];t.d=x*x+y*y+z*z}tris.sort((a,b)=>b.d-a.d)}
   const M=tris.length,pos=new Float32Array(M*9),nor=new Float32Array(M*9),col=new Float32Array(M*12),idx=new Uint32Array(M*3);
   tris.forEach((t,i)=>{const [a,b,c]=t,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;for(let k=0;k<3;k++){const p=t[k],q=t[3+k],o=i*9+k*3;pos[o]=p[0];pos[o+1]=p[1];pos[o+2]=p[2];nor[o]=x;nor[o+1]=y;nor[o+2]=z;col.set([q[0],q[1],q[2],1],i*12+k*4);idx[i*3+k]=i*3+k}});
   skin.update({pos,nor,col,idx});one[15]=glow*.6;one[16]=clear?s.alpha:1;skin.place(one);skin.finish=finish;items.push(skin)}
  if(!items.length){put(one,0,scale(1e-5),[0,0,0],0,0);ball.place(one);items.push(ball)}
  stage.render(items,{view,finish:Number(s.finish),lightYaw:s.lightYaw,lightPitch:s.lightPitch,rough:s.rough,shadow:s.shadow,radius:3.2*Math.max(1,s.whole),depthMap:m.output==='depth'});return kit.canvas;
 }};
}
