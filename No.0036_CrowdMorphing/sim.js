// 群れの動き。1/30秒ごとに計算して記録し、再生はその記録を読むだけにする（同じ設定なら必ず同じ動きになる）
const DT=1/30,TAU=Math.PI*2;
export const STEP=2,K=7; // 2コマに1回記録。x,y,z,向き,上下の向き,止まり具合,歩いた距離
const wrap=a=>a-TAU*Math.round(a/TAU),sm=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
export function random(seed){let a=seed*2654435761>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// 今の位置と行き先を、近い所どうしで結ぶ（両方を同じ割合で半分に分けることをくり返す）
export function match(P,S,n){
 const out=new Int32Array(n),a=Array.from({length:n},(_,i)=>i),b=a.slice();
 (function go(a,b){
  if(a.length===1){out[a[0]]=b[0];return}if(!a.length)return;
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const i of b)for(let k=0;k<3;k++){const v=S[i*3+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v}
  let k=0;for(let j=1;j<3;j++)if(hi[j]-lo[j]>hi[k]-lo[k])k=j;a.sort((x,y)=>P[x*3+k]-P[y*3+k]||x-y);b.sort((x,y)=>S[x*3+k]-S[y*3+k]||x-y);const m=a.length>>1;go(a.slice(0,m),b.slice(0,m));go(a.slice(m),b.slice(m));
 })(a,b);return out;
}
// o.at(コマ)→{speed,align,…}：途中で変わる設定（キーフレーム）
// o: n, ground, foot(1体の直径), segs[{type:'hold'|'roam'|'gather'|'leave',dur,slots}], start, speed, align, cohere, avoid, wander, path, groups, R, face, seed, loop
export async function simulate(o,alive=()=>true){
 const {n,foot,segs,ground}=o,rnd=random(o.seed+11),P=new Float32Array(o.start),V=new Float32Array(n*3),yaw=new Float32Array(n),pit=new Float32Array(n),stay=new Float32Array(n).fill(o.once?0:1),dist=new Float32Array(n);
 const total=Math.round(segs.reduce((a,s)=>a+s.dur,0)*30),frames=Math.ceil(total/STEP)+1,D=new Float32Array(frames*n*K),R3=Float32Array.from({length:n*3},()=>rnd()*2-1);
 const face=(i,S)=>{const x=S[i*3],z=ground?S[i*3+2]:S[i*3+1];switch(o.face){case 'side':return [Math.PI/2,0];case 'up':return ground?[Math.PI,0]:[Math.PI,Math.PI/2];case 'out':return ground?[Math.atan2(x,z),0]:[x<0?-Math.PI/2:Math.PI/2,Math.atan2(z,Math.abs(x)+.01)*.8];case 'in':return ground?[Math.atan2(-x,-z),0]:[x<0?Math.PI/2:-Math.PI/2,-Math.atan2(z,Math.abs(x)+.01)*.8];case 'random':return [R3[i*3]*Math.PI,0];default:return [0,0]}};
 if(!o.once)for(let i=0;i<n;i++){const f=face(i,P);yaw[i]=f[0];pit[i]=f[1]}
 // 近くの相手を探すための升目
 const cell=Math.max(.04,foot*2.1),H=1<<15,head=new Int32Array(H),next=new Int32Array(n),hash=(x,y,z)=>((x*73856093^y*19349663^z*83492791)>>>0)&(H-1);
 const cx=new Int32Array(n),cy=new Int32Array(n),cz=new Int32Array(n),F=new Float32Array(n*3),near=new Float32Array(n);
 let sp=o.speed;const g=[0,0,0],off=Array.from({length:n},(_,i)=>i),G=Math.max(1,o.groups);
 const e2=ground?[0,0,1]:[0,.42,.9],e3=ground?[0,1,0]:[0,.9,-.42],R=o.R;
 // うろつく間に進みたい向き
 function roam(i,t,T){
  const x=P[i*3],y=P[i*3+1],z=P[i*3+2],u=x,v=y*e2[1]+z*e2[2],w=y*e3[1]+z*e3[2],rx=R3[i*3],ry=R3[i*3+1],rz=R3[i*3+2],dir=o.dir||1;let a=0,b=0;
  const chase=(lx,lz,spread)=>{const dx=lx+rx*spread-u,dz=lz+ry*spread-v,d=Math.hypot(dx,dz)||1,k=Math.min(1.5,d*1.3);a=dx/d*k;b=dz/d*k},q=t/T;
  if(o.path==='circle'||o.path==='vortex'){const r=Math.hypot(u,v)||.01,vx=o.path==='vortex',want=vx?R*(.25+.9*Math.abs(rx))*(.55+.6*Math.sin(q*Math.PI)):R*(.68+.42*rx),e=Math.max(-1,Math.min(1,(want-r)*1.4));a=(-v/r*dir+u/r*e);b=(u/r*dir+v/r*e)}
  else if(o.path==='eight'){const h=q*TAU*Math.max(1,Math.round(T*sp/(R*6)));chase(Math.sin(h)*R,Math.sin(2*h)*R*.45,R*.24)}
  else if(o.path==='sweep'){const h=q*TAU*Math.max(1,Math.round(T*sp/(R*4.4)));chase(Math.sin(h)*R*1.05,0,R*.3)}
  else if(o.path==='split'){const k=i%G,h=k/G*TAU+q*1.2*dir+.3;chase(Math.cos(h)*R*.95,Math.sin(h)*R*(ground?.62:.6),R*.16)}
  else{const s=1.1/R*2,h=q*TAU;a=Math.sin(v*s+h+rx)+Math.cos(w*s*1.3-h)*.4-u*.16;b=Math.cos(u*s*1.2-h+ry)-v*.2}
  const c=ground?0:(rz*R*.28-w)*.9;
  g[0]=a*sp;g[1]=(b*e2[1]+c*e3[1])*sp;g[2]=(b*e2[2]+c*e3[2])*sp;
 }
 let f=0,clock=performance.now();
 const put=()=>{const q=(f/STEP)*n*K;for(let i=0;i<n;i++){const j=q+i*K;D[j]=P[i*3];D[j+1]=P[i*3+1];D[j+2]=P[i*3+2];D[j+3]=yaw[i];D[j+4]=pit[i];D[j+5]=stay[i];D[j+6]=dist[i]}};put();
 let done=0;
 for(const s of segs){
  const N=Math.round((done+s.dur)*30)-Math.round(done*30);done+=s.dur;
  let S=null;if(s.slots){const m=s.same?null:match(P,s.slots,n);s.map=m||Int32Array.from({length:n},(_,i)=>i);S=new Float32Array(n*3);for(let i=0;i<n;i++)S.set(s.slots.subarray(s.map[i]*3,s.map[i]*3+3),i*3);s.at=S}else if(s.type==='hold')S=new Float32Array(P);
  for(let k=0;k<N;k++){
   const t=k/30,T=N/30;if(o.at){Object.assign(o,o.at(f));o.dir=o.reverse?-1:1;sp=o.speed}
   if(s.type!=='hold'){
    head.fill(-1);for(let i=0;i<n;i++){cx[i]=Math.floor(P[i*3]/cell);cy[i]=ground?0:Math.floor(P[i*3+1]/cell);cz[i]=Math.floor(P[i*3+2]/cell);const h=hash(cx[i],cy[i],cz[i]);next[i]=head[h];head[h]=i}
    for(let i=0;i<n;i++){
     let dx=0,dy=0,dz=0,sx=0,sy=0,sz=0,ax=0,ay=0,az=0,mx=0,my=0,mz=0,c=0,calm=1;const x=P[i*3],y=P[i*3+1],z=P[i*3+2];
     if(s.type==='roam'){const e=sm(t/.6+.25-.4*Math.abs(R3[i*3+1]));roam(i,t,T);dx=g[0]*e;dy=g[1]*e;dz=g[2]*e}
     else{const lag=s.type==='leave'?0:.12*Math.abs(R3[i*3+2])*T;dx=S[i*3]-x;dy=S[i*3+1]-y;dz=S[i*3+2]-z;const d=Math.hypot(dx,dy,dz)||1e-6,left=Math.max(.2,T-t-.35-lag),m=Math.min(Math.max(sp*(1+.25*R3[i*3]),d/left*1.35),d*4.5);dx*=m/d;dy*=m/d;dz*=m/d;calm=s.type==='leave'?1:Math.min(1,Math.max(0,(d-foot*.5)/(foot*2.5)));
      // まっすぐ集まらず、少し回り込む
      const w=o.wander*.9*calm*Math.min(1,d/2);dx+=-(S[i*3+2]-z+ (ground?0:S[i*3+1]-y))/d*m*w*(R3[i*3+1]>0?1:-1)*.5;if(ground)dz+=(S[i*3]-x)/d*m*w*(R3[i*3+1]>0?1:-1)*.5;else dy+=(S[i*3]-x)/d*m*w*(R3[i*3+1]>0?1:-1)*.5}
     if(s.type==='gather')calm*=1-.85*sm((t/T-.3)/.35); // 集まる終わりには、押し合いで遅れないよう譲り合う
     near[i]=calm;
     for(let gx=-1;gx<2;gx++)for(let gy=ground?0:-1;gy<(ground?1:2);gy++)for(let gz=-1;gz<2;gz++){let j=head[hash(cx[i]+gx,cy[i]+gy,cz[i]+gz)],cnt=0;while(j>=0&&cnt++<24){if(j!==i){const px=x-P[j*3],py=y-P[j*3+1],pz=z-P[j*3+2],d2=px*px+py*py+pz*pz;if(d2<cell*cell){const d=Math.sqrt(d2)+1e-5,r=Math.max(0,1-d/(foot*1.35));sx+=px/d*r;sy+=py/d*r;sz+=pz/d*r;ax+=V[j*3];ay+=V[j*3+1];az+=V[j*3+2];mx-=px;my-=py;mz-=pz;c++}}j=next[j]}}
     if(c){const A=s.type==='roam'?o.align:.15*calm*o.align,C=(s.type==='roam'?o.cohere:0)/c*sp/cell,W=o.avoid*sp*2.4*calm;dx+=(ax/c-V[i*3])*A+mx*C+sx*W;dy+=(ay/c-V[i*3+1])*A+my*C+sy*W;dz+=(az/c-V[i*3+2])*A+mz*C+sz*W}
     if(s.type==='roam'&&o.wander){const q=t*1.3+R3[i*3+2]*9;dx+=Math.sin(q+R3[i*3]*7)*sp*.35*o.wander;dz+=Math.cos(q*1.1+R3[i*3+1]*7)*sp*.35*o.wander;if(!ground)dy+=Math.sin(q*.9+R3[i*3+1]*5)*sp*.25*o.wander}
     F[i*3]=dx;F[i*3+1]=ground?0:dy;F[i*3+2]=dz;
    }
    const acc=sp*5*DT;
    for(let i=0;i<n;i++){
     let ax=F[i*3]-V[i*3],ay=F[i*3+1]-V[i*3+1],az=F[i*3+2]-V[i*3+2];const l=Math.hypot(ax,ay,az),m=s.type==='roam'?acc:acc*(1.5+3*(k/N)),q=l>m?m/l:1;V[i*3]+=ax*q;V[i*3+1]+=ay*q;V[i*3+2]+=az*q;
     P[i*3]+=V[i*3]*DT;P[i*3+1]+=V[i*3+1]*DT;P[i*3+2]+=V[i*3+2]*DT;
    }
    // 重なった相手を押し離す
    if(o.avoid>0)for(let pass=0;pass<2;pass++)for(let i=0;i<n;i++)for(let gx=-1;gx<2;gx++)for(let gy=ground?0:-1;gy<(ground?1:2);gy++)for(let gz=-1;gz<2;gz++){let j=head[hash(cx[i]+gx,cy[i]+gy,cz[i]+gz)],cnt=0;while(j>=0&&cnt++<24){if(j>i){const px=P[i*3]-P[j*3],py=P[i*3+1]-P[j*3+1],pz=P[i*3+2]-P[j*3+2],d=Math.hypot(px,py,pz)+1e-5,r=foot*.85;if(d<r){const q=(r-d)/d*.45*Math.min(1,o.avoid),a=near[i],b=near[j];P[i*3]+=px*q*a;P[i*3+2]+=pz*q*a;P[j*3]-=px*q*b;P[j*3+2]-=pz*q*b;if(!ground){P[i*3+1]+=py*q*a;P[j*3+1]-=py*q*b}}}j=next[j]}}
    if(s.type==='gather'){const e=sm((k-(N-Math.min(30,N>>1)))/(Math.min(30,N>>1)-1))**1.5;if(e>0)for(let i=0;i<n*3;i++){P[i]+=(S[i]-P[i])*e;V[i]*=1-e}}
   }else for(let i=0;i<n*3;i++){P[i]=S[i];V[i]=0}
   const slow=s.type==='hold';
   for(let i=0;i<n;i++){
    const vx=V[i*3],vy=V[i*3+1],vz=V[i*3+2],v=Math.hypot(vx,vy,vz),go=v>sp*.22&&!slow;dist[i]+=v*DT;
    let a,b;if(go){a=Math.atan2(vx,vz);b=ground?0:Math.max(-.9,Math.min(.9,Math.asin(vy/v)))}else{const q=face(i,S||P);a=q[0];b=q[1];if(s.type==='roam'){a=yaw[i];b=pit[i]}}
    const r=go?.22:.16;yaw[i]+=wrap(a-yaw[i])*r;pit[i]+=(b-pit[i])*r;stay[i]+=((go?0:1)-stay[i])*(go?.25:.12);
   }
   f++;if(f%STEP===0)put();
   if(performance.now()-clock>24){await new Promise(r=>setTimeout(r));clock=performance.now();if(!alive())return null}
  }
 }
 if(f%STEP){f=(frames-1)*STEP;put()}
 // ループの最後の数コマを、最初の状態へなめらかにつなぐ
 if(o.loop){const w=Math.min(12,frames-2);for(let k=0;k<=w;k++){const e=sm(k/w),q=(frames-1-w+k)*n*K;for(let i=0;i<n;i++){const a=q+i*K,b=i*K;for(let c=0;c<6;c++)D[a+c]+=(c===3?wrap(D[b+c]-D[a+c]):D[b+c]-D[a+c])*e}}}
 return {D,frames,total,n};
}
