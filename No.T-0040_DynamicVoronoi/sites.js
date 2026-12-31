// 母点（セルの中心）の並びと動き。長さの単位は、画面の高さ＝4。すべて位相だけで決まるので、ループにできる
import {random} from '../No.0000_Home/studio/workbench.js?v=20261231-14';
const TAU=Math.PI*2;
export function layout(s,hw,mask){
 const r=random(s.seed),n=s.count,p=[],area=hw*4.4*2;
 if(s.arrange==='grid'||s.arrange==='hex'||s.arrange==='brick'){const c=Math.max(1,Math.round(Math.sqrt(n*hw/2))),rows=Math.max(1,Math.round(n/c)),dx=hw*2/c,dy=4/rows;for(let j=-1;j<=rows;j++)for(let i=-1;i<=c;i++)p.push([-hw+(i+.5+(s.arrange!=='grid'&&j&1?.5:0))*dx,-2+(j+.5)*dy])}
 else if(s.arrange==='spiral'){const R=Math.hypot(hw,2)*1.05;for(let i=0;i<n*1.3;i++){const q=R*Math.sqrt((i+.5)/(n*1.3)),a=i*2.399963;p.push([Math.cos(a)*q,Math.sin(a)*q])}}
 else if(s.arrange==='rings'){const R=Math.hypot(hw,2)*1.05,k=Math.max(2,Math.round(Math.sqrt(n/3)));for(let j=0;j<k;j++){const m=Math.max(1,Math.round(TAU*j*1.05));for(let i=0;i<m;i++){const a=(i+(j%2)*.5)/m*TAU;p.push([Math.cos(a)*R*j/(k-1),Math.sin(a)*R*j/(k-1)])}}}
 else{
  if(s.windows&&mask)for(const w of mask.islands)p.push([w.x/270-hw,2-w.y/270,1]);
  const min=Math.sqrt(area/n)*.78;let tries=0;while(p.length<n&&tries++<n*60){const q=[(r()*2-1)*(hw+.1),(r()*2-1)*2.1],lim=min*(1-tries/(n*60));if(p.every(o=>(o[0]-q[0])**2+(o[1]-q[1])**2>lim*lim))p.push(q)}
 }
 return p.map((q,i)=>({x:q[0],y:q[1],fixed:!!q[2],a:r()*TAU,b:r()*TAU,k:1+Math.floor(r()*2),v:r(),u:r(),h:r(),rx:(r()-.5)*(hw*2),ry:(r()-.5)*4}));
}
export function moveSites(list,s,ph,hw,spacing){
 const amt=s.move*spacing*.9;
 return list.map(o=>{let {x,y}=o;if(o.fixed)return [x,y];const a=ph.move;
  if(s.motion==='drift'){x+=Math.sin(a*o.k+o.a)*amt;y+=Math.cos(a*o.k+o.b)*amt}
  else if(s.motion==='swirl'){const d=Math.hypot(x,y),t=Math.sin(a)*s.move*Math.exp(-d*.45)*1.6,c=Math.cos(t),q=Math.sin(t);[x,y]=[x*c-y*q,x*q+y*c]}
  else if(s.motion==='breath'){const d=Math.hypot(x,y),k=1+Math.sin(a-d*1.4)*.16*s.move;x*=k;y*=k}
  else if(s.motion==='wave'){y+=Math.sin(x*1.5-a)*amt*1.4;x+=Math.cos(y*1.3-a)*amt*.6}
  else if(s.motion==='chaos'){const t=(.5-.5*Math.cos(a))*Math.min(1,s.move);x+=(o.rx-x)*t;y+=(o.ry-y)*t}
  else if(s.motion==='flow'){const w=hw*2+.6,t=ph.flow/TAU;x=((x+hw+.3+t*w)%w+w)%w-hw-.3;y+=Math.sin(a*o.k+o.a)*amt*.6}
  return [x,y]});
}
// 点iのセルを、近い順に垂直二等分線で切り取って求める。gap(j)はその辺の内側へのずらし量
export function cells(P,W,box,gap){
 const n=P.length,size=Math.max(.05,Math.sqrt((box[2]-box[0])*(box[3]-box[1])/n)),gw=Math.ceil((box[2]-box[0])/size)+2,gh=Math.ceil((box[3]-box[1])/size)+2,grid=Array.from({length:gw*gh},()=>[]),gx=x=>Math.min(gw-1,Math.max(0,Math.floor((x-box[0])/size)+1)),gy=y=>Math.min(gh-1,Math.max(0,Math.floor((y-box[1])/size)+1));P.forEach((p,i)=>grid[gy(p[1])*gw+gx(p[0])].push(i));
 return P.map((p,i)=>{
  let poly=[[box[0],box[1]],[box[2],box[1]],[box[2],box[3]],[box[0],box[3]]],near=[];const cx=gx(p[0]),cy=gy(p[1]);
  for(let R=0;R<14;R++){
   near=[];for(let y=cy-R;y<=cy+R;y++)for(let x=cx-R;x<=cx+R;x++)if(Math.max(Math.abs(x-cx),Math.abs(y-cy))===R&&x>=0&&y>=0&&x<gw&&y<gh)near.push(...grid[y*gw+x]);near=near.filter(j=>j!==i).map(j=>[(P[j][0]-p[0])**2+(P[j][1]-p[1])**2,j]).sort((a,b)=>a[0]-b[0]);
   for(const [d2,j] of near){const d=Math.sqrt(d2)||1e-6,nx=(P[j][0]-p[0])/d,ny=(P[j][1]-p[1])/d,m=(d2+W[i]-W[j])/(2*d)-gap(i,j),out=[];
    for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length],u=(a[0]-p[0])*nx+(a[1]-p[1])*ny-m,v=(b[0]-p[0])*nx+(b[1]-p[1])*ny-m;if(u<=0)out.push(a);if((u<0&&v>0)||(u>0&&v<0)){const t=u/(u-v);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
    poly=out;if(poly.length<3)return null}
   let far=0;for(const q of poly)far=Math.max(far,(q[0]-p[0])**2+(q[1]-p[1])**2);if(R>0&&Math.sqrt(far)*2<(R)*size)break;
  }
  return poly;
 });
}
// 立体のボロノイ：立方体を、平面で順に切り取る
export function solids(P,gap,round){
 const face=[[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]];
 const cut=(faces,n,m)=>{const out=[],rim=[];for(const f of faces){const q=[];for(let k=0;k<f.length;k++){const a=f[k],b=f[(k+1)%f.length],u=a[0]*n[0]+a[1]*n[1]+a[2]*n[2]-m,v=b[0]*n[0]+b[1]*n[1]+b[2]*n[2]-m;if(u<=0)q.push(a);if((u<0&&v>0)||(u>0&&v<0)){const t=u/(u-v),c=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];q.push(c);rim.push(c)}}if(q.length>2)out.push(q)}
  if(rim.length>2){const c=[0,1,2].map(k=>rim.reduce((s,p)=>s+p[k],0)/rim.length),u=Math.abs(n[1])<.9?[n[2],0,-n[0]]:[0,-n[2],n[1]],l=Math.hypot(...u),x=u.map(v=>v/l),y=[n[1]*x[2]-n[2]*x[1],n[2]*x[0]-n[0]*x[2],n[0]*x[1]-n[1]*x[0]],ang=p=>Math.atan2((p[0]-c[0])*y[0]+(p[1]-c[1])*y[1]+(p[2]-c[2])*y[2],(p[0]-c[0])*x[0]+(p[1]-c[1])*x[1]+(p[2]-c[2])*x[2]),s=rim.map(p=>[ang(p),p]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]),q=s.filter((p,i)=>{const o=s[(i+1)%s.length];return Math.hypot(p[0]-o[0],p[1]-o[1],p[2]-o[2])>1e-5});if(q.length>2){q.rim=true;out.push(q)}}return out};
 let ball=face;if(round)for(let i=0;i<70;i++){const y=1-2*(i+.5)/70,q=Math.sqrt(1-y*y),a=i*2.399963;ball=cut(ball,[Math.cos(a)*q,y,Math.sin(a)*q],.98)}
 return P.map((p,i)=>{let f=ball;const near=P.map((o,j)=>[(o[0]-p[0])**2+(o[1]-p[1])**2+(o[2]-p[2])**2,j]).sort((a,b)=>a[0]-b[0]);for(const [d2,j] of near){if(j===i||d2<1e-9)continue;let far=0;for(const q of f)for(const v of q)far=Math.max(far,(v[0]-p[0])**2+(v[1]-p[1])**2+(v[2]-p[2])**2);if(d2>far*4.2)break;const d=Math.sqrt(d2),n=[(P[j][0]-p[0])/d,(P[j][1]-p[1])/d,(P[j][2]-p[2])/d];f=cut(f,n,n[0]*p[0]+n[1]*p[1]+n[2]*p[2]+d/2-gap);if(!f.length)break}return f});
}
