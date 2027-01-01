// 架空の生き物を、設定の数値だけから組み立てる（形・触手・器官・毛）。長さの単位は、体の半径＝1
import {random} from '../../../Shared/studio/workbench.js?v=20261231-14';
import {put} from '../../../Shared/studio/stage3d.js?v=20261229-3';
const TAU=Math.PI*2,mixc=(c,t)=>{if(c.length===1)return c[0];const x=Math.min(1,Math.max(0,t))*(c.length-1),i=Math.min(c.length-2,x|0),f=x-i;return c[i].map((v,k)=>v+(c[i+1][k]-v)*f)};
export const GENES={bell:[0,1],long:[.35,3],segments:[0,14],segDepth:[0,.35],lobes:[0,14],lobeDepth:[0,.5],twist:[-3,3],lump:[0,.5],arms:[0,60],armLen:[.2,5],armThick:[.01,.16],armCurl:[0,2],cilia:[0,1600],ciliaLen:[.03,.6],organs:[0,60],spots:[0,200]};
// 種（シード）ごとに、設定を中心として少しずつ違う個体を作る
export function mutate(s,seed,amount){const g={};const r=random(seed*7+3);for(const [k,[lo,hi]] of Object.entries(GENES)){const d=(r()-.5)*2*amount;g[k]=Math.min(hi,Math.max(lo,s[k]+(s[k]===0?(d>.45?(hi-lo)*.15*d:0):d*(hi-lo)*.28)));if(['lobes'].includes(k))g[k]=Math.round(g[k])}return g}
export const blend=(a,b,t)=>Object.fromEntries(Object.keys(a).map(k=>[k,k==='lobes'?(t<.5?a[k]:b[k]):a[k]+(b[k]-a[k])*t]));
// 2つに分かれていく体の断面：メタボールの等値線を、片方の中心から見た半径として求める
function profile(U,g,split,out){
 const h=split*1.25,R=1-.206*Math.min(1,split*1.2); // 分かれたあとの体積は半分
 for(let i=0;i<=U;i++){
  const a=i/U*Math.PI,sx=Math.sin(a),cy=Math.cos(a);let x=sx,y=cy;
  if(split>.001){let lo=0,hi=2.2;for(let k=0;k<18;k++){const m=(lo+hi)/2,px=sx*m,py=h+cy*m,f=R*R/(px*px+(py-h)**2+1e-6)+R*R/(px*px+(py+h)**2+1e-6);if(f>1+Math.max(0,1-split*1.6)&&py>0)lo=m;else hi=m}x=sx*lo;y=h+cy*lo}
  // 鐘形（クラゲ）：外側を下り、縁で折り返して内側へ戻る
  const o=i/U,out1=o<.52,q=out1?o/.52:(1-o)/.48,A=q*Math.PI*.56,k=out1?1:.86-.1*q,bx=Math.sin(A)*k,by=(Math.cos(A)*(out1?1:.8)-.15);
  out[i*2]=x+(bx-x)*g.bell;out[i*2+1]=y+(by-y)*g.bell;
 }
}
export function createCreature(){
 const prof=new Float32Array(400);let buf=null;
 // t=動きの位相。w={pulse,swim,arm,glow}（ラジアン）。dev=発生の進み具合0〜1
 function build({g,s,w,seed,split,sign,colors,dev,quality}){
  const r0=random(seed),U=Math.round(56*quality),V=Math.round(72*quality),n1=r0()*9,n2=r0()*9,D=Math.min(1,dev),form=D*D*(3-2*D),long=1+(g.long-1)*form,bell=g.bell*form,p={...g,bell};profile(U,p,split,prof);
  const ease=Math.sin(w.pulse)*.5+.5,beat=Math.pow(ease,2.2),breath=1+s.breath*.08*Math.sin(w.pulse*1+.6);
  // 体の中心線のうねり
  const spine=y=>{const k=y/Math.max(1,long);return [Math.sin(k*2.2-w.swim)*s.bend*.35*(1-y/long*.4),y,Math.cos(k*1.7-w.swim)*s.bend*.2*(1-y/long*.4)]};
  const surf=(u,v)=>{const f=u*U,i=Math.min(U-1,f|0),e=f-i;let r=prof[i*2]*(1-e)+prof[i*2+2]*e,y=(prof[i*2+1]*(1-e)+prof[i*2+3]*e);const down=(1-y)*.5,a=v*TAU,seg=g.segments>0?1+g.segDepth*form*Math.sin(u*Math.round(g.segments)*TAU-w.swim*.0):1;
   r*=seg*(1+g.lobeDepth*form*Math.cos(Math.round(g.lobes)*a+g.twist*y*2)*Math.sin(Math.min(1,u*1.2)*Math.PI*.8))*breath;
   const lump=g.lump*form*(Math.sin(a*2+n1+y*3)*Math.sin(y*4+n2+w.arm*.5)+.6*Math.sin(a*3-y*5+n2)*Math.sin(w.arm*.5+a+n1));r*=1+lump*.7;y+=lump*.12;
   r*=1-s.pulse*(bell>.4?.42*Math.pow(down,1.2)*Math.pow(Math.sin(w.pulse-down*1.3)*.5+.5,2):.1*(Math.sin(w.pulse-down*2.4)));
   if(bell>.4)y+=s.pulse*bell*.18*beat*(1-down*.6);
   y*=long*sign;const c=spine(y);return [c[0]+Math.cos(a)*r,c[1],c[2]+Math.sin(a)*r]};
  const nA=Math.round(g.arms*Math.min(1,form*1.6)),nB=Math.round(s.frill),S=Math.max(10,Math.round(26*Math.sqrt(quality))),sides=6,verts=(U+1)*(V+1)+nA*(S+1)*sides*(1+2*(s.branch>0?1:0)),RS=30,RW=5,fr=nB*(RS+1)*RW,tot=(U+1)*(V+1);
  const body={pos:new Float32Array(tot*3),nor:new Float32Array(tot*3),col:new Float32Array(tot*4),idx:new Uint16Array(U*V*6)};
  let k=0;for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){const q=surf(i/U,j/V);body.pos.set(q,k*3);k++}
  k=0;for(let i=0;i<U;i++)for(let j=0;j<V;j++){const a=i*(V+1)+j,b=a+V+1;body.idx.set(sign>0?[a,a+1,b,b,a+1,b+1]:[a,b,a+1,b,b+1,a+1],k);k+=6}
  const P=body.pos,N=body.nor;for(let q=0;q<body.idx.length;q+=3){const a=body.idx[q]*3,b=body.idx[q+1]*3,c=body.idx[q+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const o of [a,b,c]){N[o]+=x;N[o+1]+=y;N[o+2]+=z}}
  for(let i=0;i<=U;i++){const a=i*(V+1)*3,b=(i*(V+1)+V)*3;for(let e=0;e<3;e++){const t=N[a+e]+N[b+e];N[a+e]=N[b+e]=t}}
  const cb=colors.body;for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){const o=i*(V+1)+j,u=i/U,a=j/V*TAU,stripe=s.pattern==='stripe'?.5+.5*Math.cos(Math.max(4,Math.round(g.lobes)||8)*a):s.pattern==='band'?.5+.5*Math.cos(u*24):s.pattern==='patch'?Math.min(1,Math.max(0,.5+1.6*Math.sin(a*3+n1+u*5)*Math.sin(u*11+n2+Math.sin(a*2)))):0,c=mixc(cb,Math.min(1,u*(bell>.4?1.9:1))*.7+stripe*.45),light=1+s.biolum*1.6*Math.pow(Math.max(0,Math.sin(w.glow-u*7+(s.pattern==='none'?0:stripe))),6);body.col[o*4]=c[0]*light;body.col[o*4+1]=c[1]*light;body.col[o*4+2]=c[2]*light;body.col[o*4+3]=1}
  // 触手：付け根の向きから出て、流れに沿って波打つ
  const at=(n,place)=>Array.from({length:n},(_,i)=>{const r=random(seed*31+i);if(place==='rim')return [bell>.4?.5:.62,(i+.5)/n,r()*TAU];if(place==='bottom')return [bell>.4?.8+.15*r():.86+.1*r(),(i*.382)%1,r()*TAU];if(place==='head')return [.04+.1*Math.sqrt((i+.5)/n),(i*.618)%1,r()*TAU];const c=1-2*(i+.5)/n;return [bell>.4?Math.acos(c)/Math.PI*.5:Math.acos(c)/Math.PI,(i*.618)%1,r()*TAU]});
  const frame=(u,v)=>{const a=surf(u,v),b=surf(Math.min(1,u+.01),v),c=surf(u,v+.005),x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[y[1]*x[2]-y[2]*x[1],y[2]*x[0]-y[0]*x[2],y[0]*x[1]-y[1]*x[0]];const l=Math.hypot(...n)||1;n=n.map(q=>q/l*sign);const ce=spine(a[1]),rad=[a[0]-ce[0],0,a[2]-ce[2]];if(bell<.4&&n[0]*rad[0]+n[2]*rad[2]<-1e-6)n=n.map(q=>-q);return [a,n]};
  const tubes={pos:[],nor:[],col:[],idx:[]},trail=[0,-(s.armDrag),0],ca=colors.arms,dots=[];
  const tube=(start,dir,len,rad,phase,depth,tone)=>{
   let p=start.slice(),d=dir.slice();const base=tubes.pos.length/3,seg=depth?Math.round(S*.6):S,ds=len/seg;let side=Math.abs(d[1])<.9?[d[2],0,-d[0]]:[1,0,0];const forks=[];
   for(let i=0;i<=seg;i++){
    const q=i/seg,wave=Math.sin(q*5.5*(1+g.armCurl*.6)-w.arm+phase)*s.armWave*(.25+q)*1.2,curl=g.armCurl*q*2.2;let l=Math.hypot(...side)||1;side=side.map(v=>v/l);
    const up=[d[1]*side[2]-d[2]*side[1],d[2]*side[0]-d[0]*side[2],d[0]*side[1]-d[1]*side[0]];
    if(i){for(let e=0;e<3;e++)d[e]+=trail[e]*ds*1.1+(side[e]*(wave+curl*Math.sin(phase*3))+up[e]*(Math.cos(q*4.1-w.arm+phase*2)*s.armWave*q+curl*Math.cos(phase*3)))*ds;l=Math.hypot(...d)||1;d=d.map(v=>v/l);for(let e=0;e<3;e++)p[e]+=d[e]*ds;const m=side[0]*d[0]+side[1]*d[1]+side[2]*d[2];for(let e=0;e<3;e++)side[e]-=d[e]*m}
    const r=rad*(Math.pow(1-q,.8)*.95+.05)*(s.beads?1+.35*Math.sin(q*46):1),c=mixc(ca,q*.85+tone),light=1+s.biolum*2.2*Math.pow(Math.max(0,Math.sin(w.glow-3-q*6+tone)),8);
    for(let e=0;e<sides;e++){const a=e/sides*TAU,x=Math.cos(a),y=Math.sin(a);for(let f=0;f<3;f++){const nn=side[f]*x+up[f]*y;tubes.pos.push(p[f]+nn*r);tubes.nor.push(nn)}tubes.col.push(c[0]*light,c[1]*light,c[2]*light,1)}
    if(i)for(let e=0;e<sides;e++){const f=(e+1)%sides,A=base+(i-1)*sides,B=base+i*sides;tubes.idx.push(A+e,B+e,A+f,A+f,B+e,B+f)}
    if(!depth&&s.branch>0&&(i===Math.round(seg*.35)||i===Math.round(seg*.6)))forks.push([p.slice(),d.map((v,e)=>v*.6+side[e]*(i%2?1:-1)),len*(1-q)*s.branch,r*.8]);
   }
   if(s.tips>0)dots.push([p,s.tips*.1*(depth?.6:1),2]);
   for(const f of forks){const l=Math.hypot(...f[1]);tube(f[0],f[1].map(v=>v/l),f[2],f[3],phase+2,1,tone)}
  };
  at(nA,s.armPlace).forEach(([u,v,ph],i)=>{const [a,n]=frame(u,v);tube(a,n,g.armLen*form*(.75+.5*((i*.754)%1)),g.armThick*(.7+.6*((i*.317)%1)),ph,0,((i*.618)%1)*.15)});
  // 口腕（ひらひらした帯）
  const fr1={pos:[],nor:[],col:[],idx:[]};
  for(let b=0;b<nB;b++){const a=b/nB*TAU,base=fr1.pos.length/3,L=g.armLen*.75*form;for(let i=0;i<=RS;i++){const q=i/RS,y0=(bell>.4?.35:-.6)*long*sign,y=y0-q*L*sign*(sign>0?1:1),c=spine(Math.max(-long,y)),wob=Math.sin(q*6-w.arm+b)*.22*q*s.armWave*2;for(let j=0;j<RW;j++){const e=j/(RW-1)-.5,wd=(.32*(1-q*.75)+.04),ru=Math.sin(q*38-w.arm*2+b*2)*.16*Math.abs(e)*2*(1-q*.4),A=a+ru*2+q*1.5;fr1.pos.push(c[0]+Math.cos(a)*.14+Math.cos(A)*wd*e*2+wob,y+ru*.3,c[2]+Math.sin(a)*.14+Math.sin(A)*wd*e*2+wob*.6);fr1.nor.push(-Math.sin(A),ru,Math.cos(A));const k1=mixc(ca,q*.8+Math.abs(e)*.5);fr1.col.push(...k1,.75*(1-q*.7))}}
   for(let i=0;i<RS;i++)for(let j=0;j<RW-1;j++){const o=base+i*RW+j;fr1.idx.push(o,o+1,o+RW,o+RW,o+1,o+RW+1)}}
  // 器官：核・心臓・泡。体の中をゆっくり巡る
  const hue=colors.organs,cy=split>.001?split*1.25*long*sign:bell>.4?.35*long:0;
  if(s.nucleus>0){const hb=1+.16*Math.pow(Math.max(0,Math.sin(w.pulse*2)),3);dots.push([[...spine(cy)],s.nucleus*.42*hb*(split>.001?.85:1),0])}
  for(let i=0;i<Math.round(g.organs*form);i++){const r=random(seed*101+i),a=r()*TAU+Math.sin(w.arm+r()*9)*.5,q=.3+.42*Math.sqrt(r()),y=(r()*2-1)*.62,x=Math.sqrt(Math.max(.05,1-y*y))*q*(split>.001?.7:1)*(bell>.4?.8:1),yy=cy+(bell>.4?Math.abs(y)*.55*long:y*long*(split>.001?.7:1)),c=spine(yy);dots.push([[c[0]+Math.cos(a)*x,yy+Math.sin(w.arm+i)*.04,c[2]+Math.sin(a)*x],.035+.085*r()*r(),1])}
  // 斑点（発光器・目）
  for(let i=0;i<Math.round(g.spots*form);i++){const n=Math.max(1,Math.round(g.spots)),c=1-2*(i+.5)/n,[a]=frame(bell>.4?Math.acos(c)/Math.PI*.5:Math.acos(c)/Math.PI,(i*.618)%1);dots.push([a,.022+.03*((i*.754)%1),2])}
  const balls=new Float32Array(Math.max(1,dots.length)*20);dots.forEach(([p,r,kind],i)=>{const c=mixc(hue,kind===0?0:kind===1?.3+.5*((i*.618)%1):1);const gl=kind===2?s.biolum*(.6+.8*Math.pow(Math.max(0,Math.sin(w.glow-i*.35)),4))+.2:kind===0?.35:.1;put(balls,i,[r,0,0,p[0],0,r,0,p[1],0,0,r,p[2]],c,gl,1)});
  // 毛・トゲ：体の表面から生え、順に倒れて波になる
  const nC=Math.round(g.cilia*form*quality),hair=new Float32Array(Math.max(1,nC)*20);for(let i=0;i<nC;i++){const c=1-2*(i+.5)/nC,u=bell>.4?Math.acos(c)/Math.PI*.5:Math.acos(c)/Math.PI,[a,n]=frame(u,(i*.6180339)%1),L=g.ciliaLen*form*(.8+.4*((i*.754)%1)),b=Math.sin(w.arm*2-u*14)*.5*s.ciliaWave;let d=[n[0],n[1]+b,n[2]];const l=Math.hypot(...d)||1;d=d.map(v=>v/l);const q=Math.abs(d[1])<.9?[d[2],0,-d[0]]:[1,0,0],m=Math.hypot(...q),x=q.map(v=>v/m),y=[d[1]*x[2]-d[2]*x[1],d[2]*x[0]-d[0]*x[2],d[0]*x[1]-d[1]*x[0]],R=g.ciliaLen*s.ciliaThick*.12;put(hair,i,[x[0]*R,y[0]*R,d[0]*L,a[0],x[1]*R,y[1]*R,d[1]*L,a[1],x[2]*R,y[2]*R,d[2]*L,a[2]],mixc(ca,.3+.7*((i*.618)%1)),s.biolum*.5*Math.pow(Math.max(0,Math.sin(w.glow-u*7)),4),1)}
  const pack=o=>({pos:new Float32Array(o.pos),nor:new Float32Array(o.nor),col:new Float32Array(o.col),idx:new Uint32Array(o.idx)});
  return {body,arms:pack(tubes),frill:pack(fr1),balls,ballCount:dots.length,hair,hairCount:nC};
 }
 return {build};
}
