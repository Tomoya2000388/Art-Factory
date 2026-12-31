// Space Colonization：栄養源に引かれて枝が伸び、届いた栄養源は消える。長さの単位は画面の高さ＝4
import {random} from '../No.0000_Home/studio/workbench.js?v=20261231-14';
const TAU=Math.PI*2;
export function buildNetwork(s,aspect,mask,bright){
 const rnd=random(s.seed),hw=2*aspect,flat=s.space==='flat',U=1080/4,toMask=(x,y)=>mask.at((x+hw)*U,(2-y)*U),free=(x,y)=>!mask||!s.obstacle||toMask(x,y)>.02*U;
 const N=s.nutrients,A=[],gauss=()=>Math.sqrt(-2*Math.log(1-rnd()))*Math.cos(rnd()*TAU);
 const blobs=Array.from({length:6},()=>[(rnd()-.5)*hw*1.7,(rnd()-.5)*3.2,(rnd()-.5)*2]);
 for(let tries=0;A.length<N&&tries<N*40;tries++){
  let x,y,z=0;
  if(flat){
   if(s.food==='ring'){const a=rnd()*TAU,k=Math.floor(rnd()*3),r=(.75+k*.5)+gauss()*.03;x=Math.cos(a)*r;y=Math.sin(a)*r}
   else if(s.food==='blobs'){const b=blobs[rnd()*6|0];x=b[0]+gauss()*.42;y=b[1]+gauss()*.42}
   else if(s.food==='crown'){const a=rnd()*TAU,r=Math.sqrt(rnd());x=Math.cos(a)*r*Math.min(hw*.8,2.5);y=.55+Math.sin(a)*r*1.35;if(y<-.4&&Math.abs(x)>1.2)continue}
   else{x=(rnd()*2-1)*hw*.98;y=(rnd()*2-1)*1.96}
   if(bright&&rnd()>bright(x/hw*.5+.5,.5-y/4))continue;if(!free(x,y)||Math.abs(x)>hw||Math.abs(y)>2)continue;
  }else{
   let r;const a=rnd()*TAU,c=rnd()*2-1,q=Math.sqrt(1-c*c);r=s.space==='shell'?1.55+rnd()*.12:Math.cbrt(rnd())*1.65;x=Math.cos(a)*q*r;y=c*r;z=Math.sin(a)*q*r;
   if(s.space==='tree'){y=y*.75+.6;if(y<-.35)continue}
  }
  A.push(x,y,z);
 }
 const n=A.length/3,cap=s.maxNodes,X=[],Y=[],Z=[],parent=[],birth=[],root=[],kids=[],step=s.step/100,add=(x,y,z,p,t)=>{X.push(x);Y.push(y);Z.push(z);parent.push(p);birth.push(t);kids.push(0);root.push(p<0?X.length-1:root[p]);return X.length-1};
 // 出発点
 const S=s.seeds,start=[];
 if(!flat){if(s.space==='tree')start.push([0,-1.9,0]);else if(s.from==='center')start.push([0,0,0]);else for(let i=0;i<S;i++){const c=1-2*(i+.5)/S,a=i*2.39996,q=Math.sqrt(1-c*c);start.push([Math.cos(a)*q*1.6,c*1.6,Math.sin(a)*q*1.6])}}
 else if(s.from==='windows'&&mask?.islands.length){for(const w of mask.islands){const m=Math.max(1,Math.round(S/mask.islands.length)),o=rnd()*w.loop.length;for(let i=0;i<m;i++){const p=w.loop[Math.floor(o+i*w.loop.length/m)%w.loop.length];start.push([p[0]/U-hw,2-p[1]/U,0])}}}
 else for(let i=0;i<S;i++){const f=(i+.5)/S+(rnd()-.5)*.35/S;let p=[0,0,0];
  if(s.from==='center'){const a=f*TAU;p=S===1?[0,0,0]:[Math.cos(a)*.18,Math.sin(a)*.18,0]}else if(s.from==='bottom')p=[(f*2-1)*hw*.96,-2,0];else if(s.from==='top')p=[(f*2-1)*hw*.96,2,0];else if(s.from==='sides')p=[i%2?hw:-hw,(f*2-1)*1.9,0];else if(s.from==='edges'){const a=f*TAU;p=[Math.cos(a)*hw*1.05,Math.sin(a)*2.1,0]}
  else for(let k=0;k<30;k++){p=[(rnd()*2-1)*hw*.85,(rnd()*2-1)*1.7,0];if(free(p[0],p[1]))break}
  start.push(p)}
 for(const p of start)add(...p,-1,0);
 const near=new Int32Array(n).fill(-1),dist=new Float32Array(n).fill(1e9),alive=new Uint8Array(n).fill(1),eaten=new Float32Array(n).fill(1e9),stuck=new Uint8Array(n);let from=0,t=0;
 const inf=s.reach/100,kill=Math.max(step*1.05,s.kill/100),jit=s.wander,ang=s.angle*Math.PI/180;
 for(;t<900&&X.length<cap;){
  t++;const end=X.length;
  for(let a=0;a<n;a++){if(!alive[a])continue;const ax=A[a*3],ay=A[a*3+1],az=A[a*3+2];for(let i=from;i<end;i++){const dx=ax-X[i],dy=ay-Y[i],dz=az-Z[i],d=dx*dx+dy*dy+dz*dz;if(d<dist[a]){dist[a]=d;near[a]=i;stuck[a]=0}}if(dist[a]<kill*kill){alive[a]=0;eaten[a]=t}}
  from=end;const pull=new Map;let best=-1,bd=1e9;
  for(let a=0;a<n;a++){if(!alive[a]||near[a]<0)continue;if(dist[a]<bd){bd=dist[a];best=a}if(dist[a]>inf*inf)continue;const i=near[a],d=Math.sqrt(dist[a])||1;let v=pull.get(i);if(!v)pull.set(i,v=[0,0,0,[]]);v[0]+=(A[a*3]-X[i])/d;v[1]+=(A[a*3+1]-Y[i])/d;v[2]+=(A[a*3+2]-Z[i])/d;v[3].push(a)}
  if(!pull.size){if(best<0)break;const i=near[best],d=Math.sqrt(bd);pull.set(i,[(A[best*3]-X[i])/d,(A[best*3+1]-Y[i])/d,(A[best*3+2]-Z[i])/d,[best]])}
  let grew=0;
  for(const [i,v] of pull){
   if(X.length>=cap)break;let l=Math.hypot(v[0],v[1],v[2])||1,x=v[0]/l,y=v[1]/l,z=v[2]/l;const p=parent[i];
   if(p>=0){const hx=X[i]-X[p],hy=Y[i]-Y[p],hz=Z[i]-Z[p],hl=Math.hypot(hx,hy,hz)||1,k=kids[i]?0:s.stiff;x+=hx/hl*k;y+=hy/hl*k;z+=hz/hl*k;
    // 枝分かれするときは、指定の角度だけ横へ開く
    if(kids[i]&&ang>0){const side=((x*hy-y*hx)>0?-1:1),c=Math.cos(ang*side),q=Math.sin(ang*side),bx=hx/hl*c-hy/hl*q,by=hx/hl*q+hy/hl*c;x=x*.5+bx*.8;y=y*.5+by*.8}}
   const J=jit*.45/(1+2*kids[i]);x+=gauss()*J;y+=gauss()*J-s.gravity*.25;if(!flat)z+=gauss()*J;l=Math.hypot(x,y,z)||1;x=X[i]+x/l*step;y=Y[i]+y/l*step;z=flat?0:Z[i]+z/l*step;
   if(s.space==='shell'){const r=Math.hypot(x,y,z)||1,k=1.6/r;x*=k;y*=k;z*=k}
   if(flat&&!free(x,y)&&!(s.from==='windows'&&t<6)){for(const a of v[3])if(++stuck[a]>4)alive[a]=0;continue}
   if(kids[i]>=4){for(const a of v[3])if(++stuck[a]>3)alive[a]=0;grew++;continue}
   if(kids[i]&&v[3].every(a=>++stuck[a]>6))for(const a of v[3])alive[a]=0;
   add(x,y,z,i,t);kids[i]++;grew++;
  }
  if(!grew&&!alive.some(v=>v))break;
 }
 const M=X.length,T=t+1,radius=new Float32Array(M),depth=new Float32Array(M),leaf=[];for(let i=0;i<M;i++)if(!kids[i])leaf.push(i);
 // マレーの法則：親の太さ^k＝子の太さ^kの合計
 const k=s.murray,sum=new Float64Array(M);for(let i=M-1;i>=0;i--){if(!kids[i])sum[i]=1;radius[i]=Math.pow(sum[i],1/k);if(parent[i]>=0)sum[parent[i]]+=sum[i]}
 let mx=0;for(let i=0;i<M;i++)mx=Math.max(mx,radius[i]);
 let dm=0;for(let i=0;i<M;i++){const p=parent[i];depth[i]=p<0?0:depth[p]+step;dm=Math.max(dm,depth[i])}
 const seg=[],push=(a,b,ta,tb,ra,rb)=>seg.push(X[a],Y[a],Z[a],ra,X[b],Y[b],Z[b],rb,ta/T,tb/T,depth[a],depth[b],(root[b]*.618)%1,parent[a]<0?1:0,kids[b]?0:1,0),R=i=>radius[i]/mx;
 for(let i=0;i<M;i++){const p=parent[i];if(p<0)continue;push(p,i,birth[p],birth[i],parent[p]<0?R(p):R(p)*.5+R(i)*.5,R(i))}
 // 枝先どうしをつないで、網目にする（菌糸の融合・葉脈・毛細血管）
 if(s.join>0){const lim=(step*2+s.join/100)**2;for(const i of leaf){let b=-1,bd=lim;const up=new Set;for(let j=i,q=0;j>=0&&q<12;j=parent[j],q++)up.add(j);for(let j=0;j<M;j++){if(up.has(j)||up.has(parent[j]))continue;const d=(X[i]-X[j])**2+(Y[i]-Y[j])**2+(Z[i]-Z[j])**2;if(d<bd){bd=d;b=j}}if(b>=0&&(!mask||free((X[i]+X[b])/2,(Y[i]+Y[b])/2))){const t=Math.min(T-1,Math.max(birth[i],birth[b]));push(i,b,t,Math.min(T,t+2),R(i),R(i))}}}
 const dots=[];for(let a=0;a<n;a++)dots.push(A[a*3],A[a*3+1],A[a*3+2],Math.min(1.1,eaten[a]/T));
 for(let i=0;i<M;i++)if(parent[i]<0)dots.push(X[i],Y[i],Z[i],-1);
 return {seg:new Float32Array(seg),dots:new Float32Array(dots),nodes:M,maxDepth:dm};
}
