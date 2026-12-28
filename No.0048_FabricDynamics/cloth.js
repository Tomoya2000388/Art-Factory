// 布の計算。格子状の質点を、細かい時間刻みの位置ベース法（XPBD）で解く
import {rng,distanceField} from './gl.js?v=20261229-1VER';
const S=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},hyp=Math.hypot;
export const FLOOR=-1;
export function createCloth(api){
 const C={nx:0,ny:0,pos:null,nor:null,alive:null,topo:0,floor:false,wall:false};
 let N,x,q,v,w,pin,anchor,reach,geo,rest,rx,ry,tough,pins,relief=null,reliefKey='',lraDirty,windT=0,r,cutDone=0,lraOn;
 const A=()=>api.size[0]/api.size[1];
 // 建物・文字を、押し出しの高さの地図にする
 function makeRelief(s){
  const key=[s.reliefSrc,api.building?.version,api.shape?.version,api.size].join('|');if(key===reliefKey)return;reliefKey=key;relief=null;if(s.reliefSrc==='none')return;
  const a=A(),W=512,H=Math.round(512/a),m=new Float32Array(W*H);
  if(s.reliefSrc==='shape'){const S=api.shape,k=S.w/4.4;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const X=((i+.5)/W*2-1)*a,Y=1-(j+.5)/H*2,u=Math.round(X*k*1.24+S.w/2),t=Math.round(-Y*k*1.24+S.h/2);m[j*W+i]=u>=0&&t>=0&&u<S.w&&t<S.h?S.alpha[t*S.w+u]:0}}
  else{const b=api.building;if(!b)return;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=Math.floor((j+.5)/H*b.h)*b.w+Math.floor((i+.5)/W*b.w);m[j*W+i]=b.wall[k]}}
  const d=distanceField(m,W,H),h=new Float32Array(W*H);for(let i=0;i<h.length;i++)h[i]=S(.5-d[i]/7);relief={h,W,H,a};
 }
 const hAt=(X,Y)=>{const g=relief;let i=(X/g.a*.5+.5)*g.W-.5,j=(.5-Y*.5)*g.H-.5;if(!(i>0&&j>0&&i<g.W-1&&j<g.H-1))return 0;const I=i|0,J=j|0;i-=I;j-=J;const k=J*g.W+I,h=g.h;return (h[k]*(1-i)+h[k+1]*i)*(1-j)+(h[k+g.W]*(1-i)+h[k+g.W+1]*i)*j};
 C.reset=s=>{
  r=rng(s.seed);const a=A(),L=s.layout;makeRelief(s);C.floor=L==='drape';C.wall=!C.floor&&L!=='flag';
  let W=2*a*s.sizeW,H=2*s.sizeH;if(L==='flag'){W=2.5*s.sizeW;H=1.55*s.sizeH}if(L==='drape'){W=2.9*s.sizeW;H=2.9*s.sizeH}
  const full=L==='curtain'?1+s.full:1+s.slack,RW=W*full,RH=H*(L==='curtain'||L==='flag'||L==='drape'?1:1+s.slack);
  const c=Math.max(RW,RH)/s.cells;C.nx=Math.max(8,Math.round(RW/c)+1);C.ny=Math.max(8,Math.round(RH/c)+1);const nx=C.nx,ny=C.ny;N=nx*ny;rx=RW/(nx-1);ry=RH/(ny-1);rest=(rx+ry)/2;C.cell=rest;
  x=new Float32Array(N*3);q=new Float32Array(N*3);v=new Float32Array(N*3);w=new Float32Array(N).fill(1);pin=new Int32Array(N).fill(-1);anchor=new Int32Array(N).fill(-1);reach=new Float32Array(N);geo=new Float32Array(N);
  C.pos=x;C.nor=new Float32Array(N*3);C.alive=new Uint8Array((nx-1)*(ny-1)).fill(1);tough=new Float32Array(C.alive.length);
  // 破れにくさのむら。なめらかな乱れ＋細かい乱れで、裂け目をぎざぎざにする
  const ph=[r()*9,r()*9,r()*9,r()*9];for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++)tough[j*(nx-1)+i]=.75+.2*Math.sin(i*.31+ph[0]+Math.sin(j*.17+ph[1])*2)*Math.sin(j*.27+ph[2])+.5*r();
  const pleats=Math.max(2,Math.round(s.pleats)),amp=L==='curtain'?Math.min(.32,W/(Math.PI*pleats)*Math.sqrt(Math.max(0,full*full-1))*.72):0,z0=s.reliefSrc!=='none'?s.relief+.05:.02;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const k=(j*nx+i)*3,u=i/(nx-1)-.5,t=j/(ny-1),n=(r()-.5)*rest*.12;
   if(L==='drape'){x[k]=u*W;x[k+1]=s.dropY+n;x[k+2]=(t-.5)*H;const ca=Math.cos(.5),sa=Math.sin(.5),X=x[k],Z=x[k+2];x[k]=X*ca-Z*sa;x[k+2]=X*sa+Z*ca}
   else if(L==='flag'){x[k]=(u+.5)*W-W/2;x[k+1]=H/2-t*H+.1;x[k+2]=Math.sin(u*9)*.04+n}
   else{x[k]=u*W;x[k+1]=1-(2-H)/2-t*H;x[k+2]=(L==='curtain'?Math.sin((u+.5)*Math.PI*2*pleats)*amp*(1+.15*Math.sin(i*.07+t*3)):Math.sin(u*11+t*3)*.02)+z0+n+amp;if(L==='curtain')x[k]+=Math.sin((u+.5)*Math.PI*4*pleats)*amp*.18}
  }
  // 留める点
  pins=[];const add=(i,j)=>{const k=j*nx+i;if(pin[k]>=0)return;pin[k]=pins.length;pins.push({k,b:[x[k*3],x[k*3+1],x[k*3+2]],f:null,u:i/(nx-1),v:j/(ny-1),on:true});w[k]=0};
  if(L==='curtain'||L==='wall'){const n=Math.round(s.hooks);if(n>=40)for(let i=0;i<nx;i++)add(i,0);else for(let i=0;i<n;i++)add(Math.round(i/(n-1)*(nx-1)),0)}
  if(L==='flag'){const n=Math.min(ny,Math.round(s.hooks));for(let i=0;i<n;i++)add(0,Math.round(i/Math.max(1,n-1)*(ny-1)))}
  if(L==='corners')for(const i of [0,nx-1])for(const j of [0,ny-1])add(i,j);
  if(L==='frame'){for(let i=0;i<nx;i++){add(i,0);add(i,ny-1)}for(let j=0;j<ny;j++){add(0,j);add(nx-1,j)}}
  if(L==='points')for(const p of s.points){const X=(p[0]/api.size[0]*2-1)*a,Y=1-p[1]/api.size[1]*2;add(Math.max(0,Math.min(nx-1,Math.round((X/W+.5)*(nx-1)))),Math.max(0,Math.min(ny-1,Math.round((.5-Y/H)*(ny-1)))))}
  lraDirty=true;lraOn=pins.length>0;cutDone=0;windT=0;C.topo++;C.t=0;
  q.set(x);if(s.settle&&L!=='drape'){for(let i=0;i<45;i++)advance(s,-1,1/30,2.2);v.fill(0)}
  normals();
 };
 // いちばん近い留め点までの、布に沿った長さ。布全体の伸びすぎを1回で直すのに使う
 function reachMap(){
  const nx=C.nx,ny=C.ny,al=C.alive,cx=nx-1,dg=hyp(rx,ry);geo.fill(1e9);anchor.fill(-1);for(const p of pins)if(p.on){geo[p.k]=0;anchor[p.k]=p.k}
  const q=(i,j)=>i>=0&&j>=0&&i<cx&&j<ny-1&&al[j*cx+i];
  const go=(k,i,j,di,dj)=>{const a=i+di,b=j+dj;if(a<0||b<0||a>=nx||b>=ny)return;const m=b*nx+a,l=di&&dj?dg:di?rx:ry;if(geo[m]+l>=geo[k])return;const i0=Math.min(i,a),j0=Math.min(j,b);if(di&&dj?!q(i0,j0):di?!(q(i0,j)||q(i0,j-1)):!(q(i,j0)||q(i-1,j0)))return;geo[k]=geo[m]+l;anchor[k]=anchor[m]};
  for(let t=0;t<(C.torn?6:1);t++){
   for(let j=0;j<ny;j++){for(let i=0;i<nx;i++){const k=j*nx+i;go(k,i,j,-1,0);go(k,i,j,0,-1);go(k,i,j,-1,-1);go(k,i,j,1,-1)}for(let i=nx-1;i>=0;i--)go(j*nx+i,i,j,1,0)}
   for(let j=ny-1;j>=0;j--){for(let i=nx-1;i>=0;i--){const k=j*nx+i;go(k,i,j,1,0);go(k,i,j,0,1);go(k,i,j,1,1);go(k,i,j,-1,1)}for(let i=0;i<nx;i++)go(j*nx+i,i,j,-1,0)}
  }
  for(let k=0;k<N;k++){const m=anchor[k];if(m<0)continue;const di=(k%nx-m%nx)*rx,dj=((k/nx|0)-(m/nx|0))*ry;reach[k]=C.torn?geo[k]*1.01:hyp(di,dj)*1.012}
  lraDirty=false;
 }
 function normals(){
  const nx=C.nx,ny=C.ny,n=C.nor,al=C.alive,cx=nx-1;n.fill(0);
  for(let j=0;j<ny-1;j++)for(let i=0;i<cx;i++){if(!al[j*cx+i])continue;const a=(j*nx+i)*3,b=a+3,c=a+nx*3,d=c+3;
   const ux=x[d]-x[a],uy=x[d+1]-x[a+1],uz=x[d+2]-x[a+2],vx=x[b]-x[c],vy=x[b+1]-x[c+1],vz=x[b+2]-x[c+2],X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx;
   n[a]+=X;n[a+1]+=Y;n[a+2]+=Z;n[b]+=X;n[b+1]+=Y;n[b+2]+=Z;n[c]+=X;n[c+1]+=Y;n[c+2]+=Z;n[d]+=X;n[d+1]+=Y;n[d+2]+=Z}
  for(let k=0;k<N*3;k+=3){const l=hyp(n[k],n[k+1],n[k+2])||1;n[k]/=l;n[k+1]/=l;n[k+2]/=l}
 }
 // 留め点の動き。frame<0は準備運動なので動かさない
 function movePins(s,e){
  const a=A();for(const p of pins){
   if(!p.on)continue;let [X,Y,Z]=p.b,g=0;const side=p.u<.5?-1:1;
   const order=s.order==='all'?0:s.order==='left'?p.u:s.order==='right'?1-p.u:s.order==='center'?Math.abs(p.u-.5)*2:((p.k*.6180339)%1);
   if(s.event==='drop'||s.event==='blow'){if(e>=order*.8+.001){p.on=false;w[p.k]=1;pin[p.k]=-1;lraDirty=true;continue}}
   if(s.event==='open')X=X+(side*(a+.12-(a-Math.min(a,Math.abs(X)))*.1)-X)*S(e);
   if(s.event==='slide')X=X+(a+.1-(a-X)*.06-X)*S(e);
   if(s.event==='up')Y+=S(e*1.0-order*.0)*2.7;
   p.f=[X,Y,Z];
  }}
 function cut(s,e){
  if(s.event!=='cut'||e<=0)return;const nx=C.nx,ny=C.ny,cx=nx-1,a=A(),n=[];const J=t=>(Math.sin(t*23+s.seed)*.5+Math.sin(t*61+s.seed*3)*.3)*2.2/cx,cross=(d,t)=>{const h=.5/(ny-1),p=J(t-h),q=J(t+h),W=.55/cx;return d>Math.min(p,q)-W&&d<Math.max(p,q)+W};const ends=s.points2.map(p=>[p[0]/api.size[0],p[1]/api.size[1]]);
  for(let j=0;j<ny-1;j++)for(let i=0;i<cx;i++){const k=j*cx+i;if(!C.alive[k])continue;const u=(i+.5)/cx,t=(j+.5)/(ny-1);let hit=false;
   if(s.cutType==='v')hit=cross(u-.5,t)&&t<e*1.02;
   else if(s.cutType==='h')hit=Math.abs(t-.5-(Math.sin(u*41+s.seed)*.4+Math.sin(u*97)*.25)*2/ny)<.62/(ny-1)&&u<e*1.02;
   else if(s.cutType==='strips'){const m=6,z=Math.round(u*m);hit=z>0&&z<m&&cross(u-z/m,t)&&1-t<e*1.02}
   else for(const p of ends){const dx=(u-p[0])*a,dy=t-p[1],d=hyp(dx,dy),g=Math.atan2(dy,dx),M=7,f=g/(Math.PI*2)*M+s.seed*.37,z=Math.abs(f-Math.round(f))/M*Math.PI*2*d;if(z<.62*a/cx&&d<e*.42*(.6+.5*Math.abs(Math.sin(Math.round(f)*2.4+s.seed)))||d<.02)hit=true}
   if(hit)n.push(k)}
  if(n.length){for(const k of n)C.alive[k]=0;C.torn=true;C.topo++;lraDirty=true}
 }
 function tear(s){
  const nx=C.nx,ny=C.ny,cx=nx-1,d0=hyp(rx,ry),lim=1+s.strength;let n=0;
  for(let j=0;j<ny-1;j++)for(let i=0;i<cx;i++){const k=j*cx+i;if(!C.alive[k])continue;const a=(j*nx+i)*3,b=a+3,c=a+nx*3,d=c+3,T=1+(lim-1)*tough[k];
   const l=(p,o)=>hyp(x[p]-x[o],x[p+1]-x[o+1],x[p+2]-x[o+2]);if(l(a,b)>rx*T||l(a,c)>ry*T||l(a,d)>d0*T||l(b,c)>d0*T){C.alive[k]=0;n++}}
  if(n){C.torn=true;C.topo++;lraDirty=true}
 }
 function advance(s,frame,dtF,damp){
  const nx=C.nx,ny=C.ny,cx=nx-1,al=C.alive,sub=Math.max(2,Math.round(s.quality)),dt=dtF*s.speed/sub,total=api.total(),t0=s.at*total,e=frame<0?0:Math.max(0,Math.min(1,(frame-t0)/Math.max(1,s.dur*30))),live=frame>=0;
  movePins(s,e);if(live)cut(s,e);if(lraDirty)reachMap();normals();
  const G=-4*s.gravity,wy=s.windYaw*Math.PI/180,beat=1+api.pulse(Math.max(0,frame))*3,blow=s.event==='blow'&&e>0?5*Math.exp(-e*1.5):0,wx=Math.sin(wy),wz=Math.cos(wy),wk=(live||s.layout==='flag'?1:.4)*s.wind*beat;
  const rise=s.reliefIn?e:1,hK=s.relief*(live||!s.reliefIn?rise*rise*(3-2*rise):0),str=(1-s.elastic)**2*.97+.03,ext=1+s.elastic*.8,shear=(.12+s.stiff*.6)*str,bend=s.stiff*s.stiff*.9+.004,press=s.press*4*(s.event==='none'||s.reliefIn?1:1-e),drag=Math.exp(-(s.drag+(damp||0))*dt),fric=Math.exp(-s.friction*30*dt),sph=[];
  if(s.layout==='drape')sph.push(s.obj);
  let ball=null;if(s.ball&&live){const T=(frame-t0)/30;ball=s.points2.map(p=>[(p[0]/api.size[0]*2-1)*A(),1-p[1]/api.size[1]*2,-2.2+T*s.ballV])}
  const f=new Float32Array(N*3),n=C.nor;
  for(let sb=0;sb<sub;sb++){
   windT+=dt;
   if(sb%3===0)for(let k=0;k<N;k++){ // 風は布の面を押す。向きと強さは場所ごとにゆらぐ
    const a=k*3,X=x[a],Y=x[a+1],Z=x[a+2],T=windT*(1+s.wind*.35),g=1+s.gust*(Math.sin(X*1.7*s.gustSize-T*3.1+Y*.8)+.6*Math.sin(Y*2.9*s.gustSize+T*2.3+Z)+.5*Math.sin((X*3.7+Y*2.1)*s.gustSize-T*5.3)),sw=s.gust*(Math.sin(Y*2.3*s.gustSize+T*1.9)+Math.sin(X*2.9*s.gustSize-T*2.7+1.3))*.35;
    const ux=(wx*g+wz*sw)*wk*2-v[a]+blow*wx,uy=sw*wk*.7-v[a+1]+blow*.35,uz=(wz*g-wx*sw)*wk*2-v[a+2]+blow*wz;
    const d=(ux*n[a]+uy*n[a+1]+uz*n[a+2])*s.air;f[a]=n[a]*d*1.1+ux*.03*s.air;f[a+1]=n[a+1]*d*1.1+uy*.03*s.air+G;f[a+2]=n[a+2]*d*1.1+uz*.03*s.air-(C.wall?press:0);
   }
   for(let k=0;k<N;k++){const a=k*3;q[a]=x[a];q[a+1]=x[a+1];q[a+2]=x[a+2];const m=pin[k];if(m>=0){const p=pins[m].f,z=1/(sub-sb);x[a]+=(p[0]-x[a])*z;x[a+1]+=(p[1]-x[a+1])*z;x[a+2]+=(p[2]-x[a+2])*z;continue}
    for(let c=0;c<3;c++){v[a+c]=(v[a+c]+f[a+c]*dt)*drag;x[a+c]+=v[a+c]*dt}}
   if(lraOn)for(let k=0;k<N;k++){const m=anchor[k];if(m<0||m===k)continue;const a=k*3,b=m*3,X=x[a]-x[b],Y=x[a+1]-x[b+1],Z=x[a+2]-x[b+2],l=hyp(X,Y,Z),R=reach[k]*ext;if(l>R){const c=R/l;x[a]=x[b]+X*c;x[a+1]=x[b+1]+Y*c;x[a+2]=x[b+2]+Z*c}}
   const fix=(i,j,L,K,only)=>{const a=i*3,b=j*3,ws=w[i]+w[j];if(!ws)return;const X=x[b]-x[a],Y=x[b+1]-x[a+1],Z=x[b+2]-x[a+2],l=Math.sqrt(X*X+Y*Y+Z*Z)||1e-6;const c=(l-L)/l/ws*K,p=c*w[i],o=c*w[j];x[a]+=X*p;x[a+1]+=Y*p;x[a+2]+=Z*p;x[b]-=X*o;x[b+1]-=Y*o;x[b+2]-=Z*o};
   const rev=sb&1,dg=hyp(rx,ry);
   for(let J=0;J<ny;J++){const j=rev?ny-1-J:J;for(let I=0;I<nx;I++){const i=rev?nx-1-I:I,k=j*nx+i,qa=j<ny-1&&i<cx&&al[j*cx+i],qu=j>0&&i<cx&&al[(j-1)*cx+i],ql=j<ny-1&&i>0&&al[j*cx+i-1];
    if(i<cx&&(qa||qu))fix(k,k+1,rx,str);if(j<ny-1&&(qa||ql))fix(k,k+nx,ry,str);
    if(qa){fix(k,k+nx+1,dg,shear);fix(k+1,k+nx,dg,shear)}
    if(i<cx-1&&(qa||qu)&&(j<ny-1&&al[j*cx+i+1]||j>0&&al[(j-1)*cx+i+1]))fix(k,k+2,rx*2,bend);
    if(j<ny-2&&(qa||ql)&&(i<cx&&al[(j+1)*cx+i]||i>0&&al[(j+1)*cx+i-1]))fix(k,k+nx*2,ry*2,bend)}}
   // 衝突
   const th=.012;
   for(let k=0;k<N;k++){if(!w[k])continue;const a=k*3;let hit=false;
    if(C.floor&&x[a+1]<FLOOR+th){x[a+1]=FLOOR+th;hit=true}
    if(C.wall){const h=relief?hAt(x[a],x[a+1])*hK+.004:s.press>0||s.reliefSrc!=='none'?0:-9;if(x[a+2]<h){x[a+2]=h;hit=true}}
    if(s.layout==='drape'){let X=x[a],Y=x[a+1]-(FLOOR+s.objSize),Z=x[a+2];const R=s.objSize+th*1.6;
     if(s.obj==='sphere'){const l=hyp(X,Y,Z);if(l<R){const c=R/l;x[a]=X*c;x[a+1]=Y*c+FLOOR+s.objSize;x[a+2]=Z*c;hit=true}}
     else if(s.obj==='cyl'){const l=hyp(X,Z);if(l<R&&Math.abs(Y)<R){const p=R-l,u=R-Math.abs(Y);if(u<p&&Y>0)x[a+1]+=u;else{const c=R/(l||1e-6);x[a]=X*c;x[a+2]=Z*c}hit=true}}
     else if(s.obj==='cone'){const h=s.objSize*2,l=hyp(X,Z),rr=(1-(Y+s.objSize)/h)*s.objSize+th*3;if(Y<s.objSize+th&&l<rr){const p=(rr-l)*.8;x[a]+=X/(l||1e-6)*p*.8;x[a+2]+=Z/(l||1e-6)*p*.8;x[a+1]+=p*.45;hit=true}}
     else if(s.obj==='box'){const ca=.8776,sa=.4794,bx=X*ca+Z*sa,bz=-X*sa+Z*ca,px=R-Math.abs(bx),py=R-Math.abs(Y),pz=R-Math.abs(bz);if(px>0&&py>0&&pz>0){let nx_=bx,nz_=bz;if(py<=px&&py<=pz&&Y>0)x[a+1]+=py;else{if(px<pz)nx_+=Math.sign(bx)*px;else nz_+=Math.sign(bz)*pz;x[a]=nx_*ca-nz_*sa;x[a+2]=nx_*sa+nz_*ca}hit=true}}}
    if(ball)for(const b of ball){const X=x[a]-b[0],Y=x[a+1]-b[1],Z=x[a+2]-b[2],l=hyp(X,Y,Z),R=s.ballR+th;if(l<R){const c=R/(l||1e-6);x[a]=b[0]+X*c;x[a+1]=b[1]+Y*c;x[a+2]=b[2]+Z*c}}
    if(hit){for(let c=0;c<3;c++)x[a+c]=q[a+c]+(x[a+c]-q[a+c])*1;const z=1-fric;x[a]+=(q[a]-x[a])*z;if(!C.floor||s.layout==='drape')x[a+2]+=(q[a+2]-x[a+2])*(C.wall?0:z);if(C.wall)x[a+1]+=(q[a+1]-x[a+1])*z}
   }
   const id=1/dt,vm=rest*.45*id;for(let k=0;k<N*3;k++){let d=(x[k]-q[k])*id;v[k]=d>vm?vm:d<-vm?-vm:d}
   if(live&&s.tear&&(sb===sub-1||ball&&sb%3===1))tear(s);
  }
 }
 // 裂け目に接した点。描くときに、ここを細かくほつれさせる
 C.edges=()=>{const nx=C.nx,ny=C.ny,cx=nx-1,o=new Float32Array(N);if(!C.torn)return o;for(let j=0;j<ny-1;j++)for(let i=0;i<cx;i++)if(!C.alive[j*cx+i]){const a=j*nx+i;o[a]=o[a+1]=o[a+nx]=o[a+nx+1]=1}return o};
 C.step=(s,frame)=>{advance(s,frame,1/30);normals();C.t=frame};
 const res=C.reset;C.reset=s=>{C.torn=false;res(s)};
 return C;
}
