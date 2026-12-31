// 差分成長：曲線の点が、離れすぎず近づきすぎずを保ちながら増えていく計算（描画とは分離）
import {random} from '../No.0000_Home/studio/workbench.js?v=20261231-14';
const TAU=Math.PI*2;
// 建物画像の黒い部分を障害物にする。距離の地図と、輪郭の線を作る
export function readMask(canvas,width,height){
 const w=480,h=Math.max(2,Math.round(480*height/width)),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(canvas,0,0,w,h);const d=g.getImageData(0,0,w,h).data;
 let clear=false;for(let i=3;i<d.length;i+=4)if(d[i]<128){clear=true;break}
 const black=(x,y)=>{if(x<0||y<0||x>=w||y>=h)return true;const i=(y*w+x)*4;return clear?d[i+3]>127:d[i]+d[i+1]+d[i+2]<230};
 const solid=new Uint8Array(w*h),far=1e6,out=new Float32Array(w*h),inn=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const b=black(x,y),i=y*w+x;solid[i]=b?1:0;out[i]=b?0:far;inn[i]=b?far:0}
 const chamfer=a=>{const q=Math.SQRT2,at=(x,y)=>x<0||y<0||x>=w||y>=h?far:a[y*w+x];for(let y=0;y<h;y++)for(let x=0;x<w;x++)a[y*w+x]=Math.min(a[y*w+x],at(x-1,y)+1,at(x,y-1)+1,at(x-1,y-1)+q,at(x+1,y-1)+q);for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--)a[y*w+x]=Math.min(a[y*w+x],at(x+1,y)+1,at(x,y+1)+1,at(x+1,y+1)+q,at(x-1,y+1)+q)};
 chamfer(out);chamfer(inn);const k=width/w,sd=new Float32Array(w*h);for(let i=0;i<sd.length;i++)sd[i]=(out[i]-inn[i])*k;
 // 輪郭（外側の黒は除き、窓などの島だけ）を時計回りにたどる
 const label=new Int32Array(w*h),loops=[];let id=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  if(!solid[y*w+x]||label[y*w+x])continue;id++;const q=[y*w+x];label[y*w+x]=id;let edge=false;
  for(let i=0;i<q.length;i++){const p=q[i],px=p%w,py=p/w|0;if(!px||!py||px===w-1||py===h-1)edge=true;for(const n of [px?p-1:-1,px<w-1?p+1:-1,p-w,p+w])if(n>=0&&n<w*h&&solid[n]&&!label[n]){label[n]=id;q.push(n)}}
  if(edge||q.length<12)continue;
  const dirs=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],inside=(a,b)=>a>=0&&b>=0&&a<w&&b<h&&label[b*w+a]===id;let cx=x,cy=y,dir=0,loop=[];
  for(let n=0;n<4000;n++){loop.push([(cx+.5)*k,(cy+.5)*k]);let ok=false;for(let t=0;t<8;t++){const e=(dir+6+t)%8;if(inside(cx+dirs[e][0],cy+dirs[e][1])){cx+=dirs[e][0];cy+=dirs[e][1];dir=e;ok=true;break}}if(!ok||cx===x&&cy===y)break}
  if(loop.length>8)loops.push(loop);
 }
 return {loops,at(x,y){const X=Math.min(w-1.001,Math.max(0,x/k-.5)),Y=Math.min(h-1.001,Math.max(0,y/k-.5)),i=X|0,j=Y|0,f=X-i,e=Y-j,o=j*w+i,r=i+1<w?1:0,u=j+1<h?w:0;return (sd[o]*(1-f)+sd[o+r]*f)*(1-e)+(sd[o+u]*(1-f)+sd[o+u+r]*f)*e}};
}
export function createGrowth(){
 const CAP=40000,X=new Float32Array(CAP),Y=new Float32Array(CAP),Z=new Float32Array(CAP),FX=new Float32Array(CAP),FY=new Float32Array(CAP),FZ=new Float32Array(CAP),next=new Int32Array(CAP),prev=new Int32Array(CAP),born=new Float32Array(CAP),cell=new Int32Array(CAP),sorted=new Int32Array(CAP);
 let n=0,starts=[],rnd=random(1),count=new Int32Array(1),W=1920,H=1080,time=0,mask=null;
 const add=(x,y,z=0)=>{X[n]=x;Y[n]=y;Z[n]=z;born[n]=time;next[n]=prev[n]=-1;return n++};
 function curve(points,closed){const a=n;for(const p of points)if(n<CAP-1)add(...p);const b=n-1;if(b<=a)return;for(let i=a;i<b;i++){next[i]=i+1;prev[i+1]=i}if(closed){next[b]=a;prev[a]=b}starts.push(a)}
 function reset(s,w,h,m){
  n=0;starts=[];time=0;rnd=random(s.seed);W=w;H=h;mask=m;const e=s.spacing*.35,ring=(x,y,r,k=0,z=0)=>{const c=Math.max(8,Math.round(TAU*r/e)),o=rnd()*TAU;curve(Array.from({length:c},(_,i)=>{const a=i/c*TAU,q=r*(1+k*Math.cos(a*5+o))+(rnd()-.5)*e*.3;return [x+Math.cos(a)*q,y+Math.sin(a)*q,z+(s.space==='ball'?(rnd()-.5)*r*.8:0)]}),true)};
  const cx=w*(.5+s.posX/100),cy=h*(.5+s.posY/100),R=s.startSize/100*h*.5;
  if(s.space==='sphere'||s.space==='ball'){const r=Math.min(400*.95,Math.max(R,20));if(s.space==='sphere')curve(Array.from({length:Math.round(TAU*r/e)},(_,i,c=Math.round(TAU*r/e))=>{const a=i/c*TAU;return [Math.cos(a)*r,Math.sin(a)*r+(rnd()-.5)*e*.4,Math.sqrt(Math.max(0,160000-r*r))]}),true);else ring(0,0,r);return}
  if(s.start==='windows'&&m?.loops.length){for(const l of m.loops){let len=0;const p=[];l.forEach((a,i)=>{const b=l[(i+1)%l.length];len+=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len>=e){p.push([a[0],a[1]]);len=0}});curve(p,true)}return}
  if(s.start==='many'){const put=[];for(let i=0;i<s.startCount;i++){let best=null,far=-1;for(let k=0;k<14;k++){const c=[w*(.08+.84*rnd()),h*(.1+.8*rnd())],d=put.length?Math.min(...put.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1]))):0;if(d>far&&(!m||m.at(...c)>R*.5)||!best){far=d;best=c}}put.push(best);ring(...best,R*.4)}}
  else if(s.start==='line'){const c=Math.round(w*1.02/e);curve(Array.from({length:c},(_,i)=>[i/(c-1)*w*1.02-w*.01,cy+(rnd()-.5)*e*.5]),false)}
  else if(s.start==='spiral'){const p=[];for(let a=0,r=R*.1;r<R;){p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);const d=e/Math.max(r,e);a+=d;r+=d*s.spacing*.9/TAU*2}curve(p,false)}
  else if(s.start==='star')ring(cx,cy,R,.35);else if(s.start==='double'){ring(cx,cy,R);ring(cx,cy,R*.5)}else ring(cx,cy,R);
 }
 function insert(a){const b=next[a];if(b<0||n>=CAP-1)return;const i=add((X[a]+X[b])/2,(Y[a]+Y[b])/2,(Z[a]+Z[b])/2);next[a]=i;prev[i]=a;next[i]=b;prev[b]=i}
 function step(s,grow){
  time++;const R=s.spacing,R2=R*R,edge=R*.42,flat=s.space==='flat',ox=flat?-R:-420,oy=ox,oz=flat?0:-420,gw=Math.max(1,Math.ceil((flat?W+2*R:840)/R)),gh=Math.max(1,Math.ceil((flat?H+2*R:840)/R)),gd=flat?1:Math.ceil(840/R),cells=gw*gh*gd;
  if(count.length<cells+1)count=new Int32Array(cells+1);else count.fill(0,0,cells+1);
  const cl=(v,m)=>v<0?0:v>=m?m-1:v;
  for(let i=0;i<n;i++){const c=(flat?0:cl((Z[i]-oz)/R|0,gd))*gw*gh+cl((Y[i]-oy)/R|0,gh)*gw+cl((X[i]-ox)/R|0,gw);cell[i]=c;count[c+1]++}
  for(let c=0;c<cells;c++)count[c+1]+=count[c];const fill=count.slice(0,cells);for(let i=0;i<n;i++)sorted[fill[cell[i]]++]=i;
  const rep=s.repel,smooth=s.smooth,jitter=s.jitter*R*.04,mx=R*.16;
  for(let i=0;i<n;i++){
   const x=X[i],y=Y[i],z=Z[i],c=cell[i],cx=c%gw,cy=(c/gw|0)%gh,cz=c/(gw*gh)|0;let fx=0,fy=0,fz=0;
   for(let k=flat?0:Math.max(0,cz-1),ke=flat?0:Math.min(gd-1,cz+1);k<=ke;k++)for(let j=Math.max(0,cy-1),je=Math.min(gh-1,cy+1);j<=je;j++){const row=(k*gh+j)*gw,a=count[row+Math.max(0,cx-1)],b=count[row+Math.min(gw-1,cx+1)+1];
    for(let q=a;q<b;q++){const o=sorted[q];if(o===i)continue;const dx=x-X[o],dy=y-Y[o],dz=z-Z[o],d2=dx*dx+dy*dy+dz*dz;if(d2>=R2||d2<1e-9)continue;const d=Math.sqrt(d2),f=(1-d/R)/d;fx+=dx*f;fy+=dy*f;fz+=dz*f}}
   fx*=rep*R*.09;fy*=rep*R*.09;fz*=rep*R*.09;
   const p=prev[i],q=next[i];if(p>=0&&q>=0){fx+=((X[p]+X[q])/2-x)*smooth;fy+=((Y[p]+Y[q])/2-y)*smooth;fz+=((Z[p]+Z[q])/2-z)*smooth}
   for(const o of [p,q])if(o>=0){const dx=X[o]-x,dy=Y[o]-y,dz=Z[o]-z,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>edge*.6){const f=.25*(d-edge*.6)/d;fx+=dx*f;fy+=dy*f;fz+=dz*f}}
   fx+=(rnd()-.5)*jitter+s.windX*R*.02;fy+=(rnd()-.5)*jitter-s.windY*R*.02;if(!flat)fz+=(rnd()-.5)*jitter;
   if(flat){
    if(mask&&s.obstacle){const d=mask.at(x,y);if(d<R*.7){const h=5,gx=mask.at(x+h,y)-mask.at(x-h,y),gy=mask.at(x,y+h)-mask.at(x,y-h),l=Math.hypot(gx,gy)||1,f=Math.min(R*.3,(R*.7-d)*.35);fx+=gx/l*f;fy+=gy/l*f}}
    if(s.bound==='circle'){const dx=x-W/2,dy=y-H/2,d=Math.hypot(dx,dy),lim=H*.47;if(d>lim){fx-=dx/d*(d-lim)*.5;fy-=dy/d*(d-lim)*.5}}
    else if(s.bound==='frame'){const e=R*.5;if(x<e)fx+=(e-x)*.5;if(x>W-e)fx-=(x-W+e)*.5;if(y<e)fy+=(e-y)*.5;if(y>H-e)fy-=(y-H+e)*.5}
   }
   const l=Math.sqrt(fx*fx+fy*fy+fz*fz);if(l>mx){const k=mx/l;fx*=k;fy*=k;fz*=k}FX[i]=fx;FY[i]=fy;FZ[i]=fz;
  }
  for(let i=0;i<n;i++){
   if(prev[i]<0||next[i]<0){if(flat&&s.start==='line')continue}
   X[i]+=FX[i];Y[i]+=FY[i];if(!flat){Z[i]+=FZ[i];const l=Math.hypot(X[i],Y[i],Z[i])||1;if(s.space==='sphere'||l>400){const k=400/l;X[i]*=k;Y[i]*=k;Z[i]*=k}}
   else{X[i]=Math.min(W+R*3,Math.max(-R*3,X[i]));Y[i]=Math.min(H+R*3,Math.max(-R*3,Y[i]))}
  }
  // 曲線を伸ばす：長くなった辺を分け、成長する場所へ点を足す
  const limit=Math.min(CAP-1,s.maxNodes),m=n;
  for(let i=0;i<m&&n<limit;i++){
   const q=next[i];if(q<0)continue;if(flat&&(X[i]<-R*2||X[i]>W+R*2||Y[i]<-R*2||Y[i]>H+R*2))continue;
   const d=Math.hypot(X[q]-X[i],Y[q]-Y[i],Z[q]-Z[i]);if(d>edge){insert(i);continue}
   if(!grow||d<edge*.25)continue;let g=s.rate*.012;const p=prev[i];
   if(s.where==='curve'&&p>=0){const ax=X[i]-X[p],ay=Y[i]-Y[p],az=Z[i]-Z[p],bx=X[q]-X[i],by=Y[q]-Y[i],bz=Z[q]-Z[i],c=(ax*bx+ay*by+az*bz)/((Math.hypot(ax,ay,az)*Math.hypot(bx,by,bz))||1);g*=.15+Math.min(4,(1-c)*14)}
   else if(s.where==='tip'){const e=flat?Math.hypot(X[i]-W/2,Y[i]-H/2)/(H*.5):.5+Z[i]/800;g*=Math.max(.05,e*e*1.8)}
   else if(s.where==='patch')g*=Math.max(0,Math.sin(X[i]*.009+s.seed)*Math.sin(Y[i]*.011+s.seed*2)*4);
   if(rnd()<g)insert(i);
  }
 }
 // 描画用に、線ごとに順番に並べた点の列を取り出す
 function snapshot(){const lines=[];let total=0;for(const a of starts){const idx=[];let i=a;do{idx.push(i);i=next[i]}while(i>=0&&i!==a);const p=new Float32Array(idx.length*4);idx.forEach((j,k)=>{p[k*4]=X[j];p[k*4+1]=Y[j];p[k*4+2]=Z[j];p[k*4+3]=born[j]});total+=idx.length;lines.push({p,closed:i===a,ids:Int32Array.from(idx)})}return {lines,total,time}}
 return {reset,step,snapshot,get count(){return n},get time(){return time}};
}
