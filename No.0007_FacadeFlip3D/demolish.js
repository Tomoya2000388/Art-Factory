// 破壊の物理。壁を破片に割り、衝撃・重力・風・床と破片どうしの衝突を先に計算しておく。
// 動きは時刻tau（0=壊れる前、1=散りきったあと）だけで決まるため、逆にたどれば元の壁に戻る
import {ID,move,chain,about,mul,apply} from './rigid.js?v=20261228-5';

const PI=Math.PI,TAU=PI*2,STEPS=150,clamp=v=>Math.min(1,Math.max(0,v)),seg=(u,a,b)=>clamp((u-a)/(b-a)),smooth=v=>v*v*(3-2*v),lerp=(a,b,t)=>a+(b-a)*t;
export const FRAGS={glass:'ガラス（放射状）',rock:'がれき',brick:'レンガ',splinter:'縦割れ',poly:'三角形',window:'窓の形を残す'};
export const MODES={break:'壊れてBになる',both:'壊れてからBに組み直る',build:'逆再生でBが組み上がる'};
export const POINT_MAX=12;
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0))/2;

// 割り方。どれも壁をすき間なく埋める多角形の一覧を返す
function pieces(k,hits,{shards,rect,mid,radial}){
 const {wall,w,h,rnd,S}=k,fine=S.density,grid=(sx,sy,keep=0,jit=.95)=>{
  const nx=Math.max(1,Math.ceil(w/sx)),ny=Math.max(1,Math.ceil(h/sy)),out=[];
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const id=y*nx+x+6000;if(rnd(id+.7)<keep)continue;out.push({x:wall.x0+(x+.5+(rnd(id)-.5)*jit)*w/nx,y:wall.y0+(y+.5+(rnd(id+.5)-.5)*jit)*h/ny})}
  return out;
 };
 const cut=()=>k.div('part').flatMap(p=>{const x=p.map(q=>q[0]),y=p.map(q=>q[1]);return k.splitRect({x0:Math.min(...x),x1:Math.max(...x),y0:Math.min(...y),y1:Math.max(...y)},h/4.5/fine)}).filter(p=>area(p)>4);
 switch(S.frag){
  case 'glass':return shards(k,radial(k,hits,Math.min(1.6,fine))).map(q=>q.poly);
  case 'brick':{
   const n=Math.max(3,Math.round(8*fine)),H=h/n,m=Math.max(2,Math.round(w/(H*2.3))),W=w/m,out=[];
   for(let j=0;j<n;j++){const y0=wall.y0+Math.round(H*j),y1=wall.y0+Math.round(H*(j+1)),X=[wall.x0];for(let i=j%2?.5:1;i<m;i++)X.push(Math.round(wall.x0+W*i));X.push(wall.x1);for(let i=1;i<X.length;i++)out.push(rect(X[i-1],y0,X[i],y1))}
   return out;
  }
  case 'splinter':{ // 横に引き伸ばした座標で割ってから戻すと、縦に長い破片になる
   const z=6,flat={...k,wall:{...wall,x0:wall.x0*z,x1:wall.x1*z}};return shards(flat,grid(h/11/fine,h/2.2/Math.sqrt(fine)).map(q=>({x:q.x*z,y:q.y}))).map(q=>q.poly.map(v=>[v[0]/z,v[1]]));
  }
  case 'poly':return cut().flatMap(p=>{const [a,,c]=p,t=[lerp(a[0],c[0],.3+.4*rnd(a[0]+a[1]*.7)),lerp(a[1],c[1],.3+.4*rnd(a[1]+a[0]*.3))];return p.map((q,i)=>[q,p[(i+1)%4],t])});
  case 'window':return cut();
  default:{ // 大小の混ざったがれき。衝撃点の近くは細かい
   const s=h/6/fine,near=q=>hits.some(p=>Math.hypot(p.x-q.x,p.y-q.y)<h*.28),out=[];
   grid(s,s).forEach((q,i)=>{const c=near(q);if(!c&&rnd(i+.7)<.3)return;out.push(q);if(c)for(let e=0;e<2;e++)out.push({x:q.x+(rnd(i+.1+e*.03)-.5)*s*1.1,y:q.y+(rnd(i+.2+e*.03)-.5)*s*1.1})});
   return shards(k,out).map(q=>q.poly);
  }
 }
}

// 破片の動きを細かい時間刻みで計算し、各時刻の［x, y, z, 角度］を記録する
function simulate(k,list){
 const {S,h,wall,rnd}=k,dt=1/STEPS,now=(id,t)=>S.live?S.live(id,t):S[id];let G,wind,floor,drag,drift,bounce;
 const cell=Math.max(8,...list.map(q=>q.r*2)),solid=S.hit==='on'&&list.length<1600;
 for(const q of list){q.track=new Float32Array((STEPS+1)*4);q.x=q.y=q.z=q.a=0;q.v=null}
 for(let i=0;i<=STEPS;i++){
  const t=i*dt,live=[],ground=now('floor',t);
  // 重力や風は、飛んでいる途中のキーにも従う
  G=h*4*now('gravity',t);wind=h*2.5*now('wind',t);floor=ground>0?wall.y1-h*ground:Infinity;drag=Math.exp(-now('air',t)*5*dt);drift=now('drift',t);bounce=now('bounce',t);
  for(const q of list){
   if(q.v)live.push(q);
   else if(t>=q.free){const [dx,dy,near]=q.push,P=S.power,j=n=>rnd(q.i+n)-.5;q.v=[h*P*(dx*2.6*near+j(.51)*.5),h*P*(dy*2*near+j(.53)*.4),-k.Z*P*(.35+3.4*near+j(.57)*.5)];q.w=(q.i%2?1:-1)*TAU*S.spin*(.35+1.6*near+rnd(q.i+.59)*.9);live.push(q)}
  }
  for(const q of live){
   const [cx,cy]=q.c,n=drift*h*9,f=TAU/h*1.1;
   q.v[0]+=(wind+n*Math.sin((cy+q.y)*f+t*5+q.i*.4))*dt;q.v[1]+=(G+n*.8*Math.sin((cx+q.x)*f*.8+t*4+q.i*.7))*dt;q.v[2]+=n*.5*Math.sin((cx+cy)*f*.6+t*6+q.i)*dt;
   for(let e=0;e<3;e++)q.v[e]*=drag;q.w*=1-(1-drag)*.4;
   q.x+=q.v[0]*dt;q.y+=q.v[1]*dt;q.z+=q.v[2]*dt;q.a+=q.w*dt;
  }
  if(solid&&live.length>1){ // 近くの破片だけを調べ、重なりを押し戻して、はね返す
   const map=new Map,key=(a,b,c)=>a*73856093^b*19349663^c*83492791,at=q=>[Math.floor((q.c[0]+q.x)/cell),Math.floor((q.c[1]+q.y)/cell),Math.floor(q.z/cell)];
   for(const q of live){const g=at(q);
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++)for(const p of map.get(key(g[0]+a,g[1]+b,g[2]+c))||[]){
     const d=[q.c[0]+q.x-p.c[0]-p.x,q.c[1]+q.y-p.c[1]-p.y,q.z-p.z],l=Math.hypot(...d),gap=q.r+p.r-l;if(gap<=0||l<1e-3)continue;
     const n=d.map(v=>v/l),mq=q.r**3,mp=p.r**3,sq=mp/(mq+mp),sp=1-sq,push=gap*.35;
     q.x+=n[0]*push*sq;q.y+=n[1]*push*sq;q.z+=n[2]*push*sq;p.x-=n[0]*push*sp;p.y-=n[1]*push*sp;p.z-=n[2]*push*sp;
     const s=n.reduce((o,v,e)=>o+v*(q.v[e]-p.v[e]),0);if(s<0){const J=-(1+bounce*.6)*s;for(let e=0;e<3;e++){q.v[e]+=J*sq*n[e];p.v[e]-=J*sp*n[e]}const w=(q.w-p.w)*.15;q.w-=w;p.w+=w}
    }
    const m=key(...g);if(map.has(m))map.get(m).push(q);else map.set(m,[q]);
   }
  }
  for(const q of live){
   const lim=Math.max(0,floor-q.r-q.c[1]);
   if(q.y>lim){q.y=lim;if(q.v[1]>0)q.v[1]*=-bounce;if(Math.abs(q.v[1])<G*dt*3)q.v[1]=Math.min(0,q.v[1])*.5;q.v[0]*=.86;q.v[2]*=.86;q.w*=.8}
   if(q.z>0){q.z=0;q.v[2]*=-.3} // 壁の後ろへは行かない
  }
  for(const q of list)q.track.set([q.x,q.y,q.z,q.a],i*4);
 }
}
const wild=(k,i)=>{const a=k.rnd(i)*TAU,z=k.rnd(i+.37)*2-1,q=Math.sqrt(1-z*z);return [q*Math.cos(a),q*Math.sin(a),z]};

export function demolish(k,tools){
 const {S,wall,h,w,b,E}=k,{rect,mid,impacts,orderKey}=tools,mode=S.mode,all=rect(wall.x0,wall.y0,wall.x1,wall.y1);
 const hits=impacts(k,Math.max(1,Math.round(w/h/1.6))),gap=h*1.1*S.gap;
 const reach=(x,y)=>{let best=Infinity,p=hits[0];hits.forEach((q,i)=>{const d=Math.hypot(q.x-x,q.y-y)+i*gap;if(d<best){best=d;p=q}});return [best,p]};
 const far=Math.max(...all.map(q=>reach(...q)[0]),...hits.map((_,i)=>i*gap),1)*1.02;
 // 亀裂が壁の端まで走ってから、順番に外れていく
 const T0=Math.max(.03,S.crack),spread=S.stagger*.4,own=S.order==='center'||S.order==='edges';
 const list=pieces(k,hits,tools).filter(p=>p.length>2).map((poly,i)=>{
  const c=mid(poly),[d,p]=reach(...c),dx=c[0]-p.x,dy=c[1]-p.y,l=Math.hypot(dx,dy)+h*.05;
  let n=own?d/far:orderKey(S,(c[0]-wall.x0)/w,(c[1]-wall.y0)/h,w/h);n??=(Math.floor((c[0]-wall.x0)/h*6)+Math.floor((c[1]-wall.y0)/h*6))&1;
  return {i,poly,c,n,front:d/far*T0,push:[dx/l,dy/l,Math.exp(-l/h*2.2)],r:Math.min(h*.12,Math.sqrt(area(poly))*.36),axis:wild(k,i+.41)};
 });
 const ns=list.map(q=>q.n),a=Math.min(...ns),z=Math.max(...ns);
 for(const q of list){const n=z-a>1e-6?(q.n-a)/(z-a):0;q.free=T0+spread*clamp((S.order==='edges'?1-n:n)*.9+k.rnd(q.i+.61)*.1)}
 simulate(k,list);
 // 時刻tauの決め方。スローは真ん中だけを遅くする
 const slow=t=>t+S.slow*.92*Math.sin(TAU*t)/TAU,tau=T=>mode==='build'?slow(1-T):mode==='both'?.8*slow(.5-.5*Math.cos(PI*Math.min(1,2*(T<.5?T:1-T)))):slow(T);
 const up=S.gravity<=.05,[ex,ey]=[S.eyeX*b.W,S.eyeY*b.H];
 // Aが壊れる・Bが組み上がるときは、うしろにもう一方の映像がある
 if(mode!=='both')k.still(mode==='break'?'B':'A',all,null,{abs:true,vis:mode==='break'?T=>T>0:T=>T<1});
 for(const q of list){
  const {c,poly,track}=q,d=k.th*(.45+.9*k.rnd(q.i+.47)),j=n=>k.rnd(q.i+n)-.5,R=Math.max(...poly.map(v=>Math.hypot(v[0]-c[0],v[1]-c[1])))+d,at=t=>{const f=clamp(t)*STEPS,i=Math.min(STEPS-1,Math.floor(f)),e=f-i;return [0,1,2,3].map(n=>lerp(track[i*4+n],track[i*4+4+n],e))};
  // 最後まで残った破片は、重力の向きへ抜けて画面の外に消える（上へ抜けるときは、壁に落ちる影のぶんも離す）
  const end=at(1),leave=up?Math.min(0,Math.min(wall.y0,ey)-R*1.3+Math.min(0,end[2])*.7-c[1]-end[1]):Math.max(0,Math.max(wall.y1,ey)+R*1.3-c[1]-end[1]),t0=.7+.12*k.rnd(q.i+.63);
  const pose=t=>{
   const [x,y,z,a]=at(t),o=mode==='both'?0:leave*seg(t,t0,.96)**2,s=smooth(seg(t,q.front,q.front+.04))*(1-seg(t,q.free,q.free+.1)); // ひびが届くと少しだけずれる
   const m=chain(move(x,y+o,z-h*.012*(k.rnd(q.i+.17)+.2)*s),about([c[0],c[1],d/2],'x',j(.11)*.05*s),about([c[0],c[1],d/2],'y',j(.13)*.05*s),about([c[0],c[1],d/2],q.axis,a));
   if(t<=0)return ID;
   // 傾いても、うしろの面にめり込まないところまで押し出す
   const deep=Math.max(...poly.map(v=>apply(m,v[0],v[1])[2]))+d*Math.abs(m.r[8])*smooth(seg(t,q.free,q.free+.08));return deep>0?mul(move(0,0,-deep),m):m;
  };
  const life={abs:true,rest:T=>tau(T)<=q.front,glow:T=>{const t=tau(T);return t<=0?0:lerp(1,.2,smooth(seg(t,q.free,q.free+.3)))}};
  if(mode==='both'){const ax=k.axis(q.i%2?'x':'y');k.slab(poly,T=>mul(pose(tau(T)),about([c[0],c[1],0],ax,k.sgn*k.full*E(seg(T,.28,.72)))),{d,...life})}
  else if(mode==='break')k.slab(poly,T=>pose(tau(T)),{d,back:'side',vis:T=>T<1,...life});
  else k.slab(poly,T=>pose(tau(T)),{d,front:'B',back:'side',vis:T=>T>0,...life});
 }
 // 亀裂の先端は、描画側で衝撃点からの距離として1画素ずつ進める
 k.crack={hits:hits.slice(0,POINT_MAX).map((q,i)=>[q.x,q.y,i*gap]),front:T=>clamp(tau(T)/T0)*far*1.08};
}
