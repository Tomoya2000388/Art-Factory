// 建物の内部全体に広がる構造。階の高さと窓の位置に沿って、幹→横の管→窓ごとの枝の順に伸ばす
// r.rows = [{y0,y1,y,wins:[{cx,cy,w,h}]}]（下から）、r.q = 1階ぶんの高さ
import {THREE,TAU,clamp,lerp} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-12';
import {Solid} from './solid.js?v=20261231-12';
import {sprites,air,GLOW,motes,gearSolid} from './worlds.js?v=20261231-12';
const V3=THREE.Vector3,C=(h,k=1)=>new THREE.Color(h).multiplyScalar(k),SWELL='if(dat.y>9.5){float f=fract(dat.w-uFlow);wv+=normal*(exp(-(1.-f)*7.)+exp(-f*30.))*uSwell;}';
const ease=(r,t)=>Math.max(2,Math.round(t.dur*r.beatRate));
// 枝分かれの網。style: {gap 拍の間隔, w 太さ, wig うねり, dz 奥行き, fan 窓の先の枝の数}
function net(r,o,root,color,{w=.06,gap=2.2,wig=.12,z=-.3,off=0,fan=4,curl=1,tips=null,n=8}){
 const {q,D}=r,J=(k=1)=>(r.rand()-.5)*2*wig*q*k,Z=z*D,g=gap*q;
 for(const row of r.rows){
  const y=row.y+off*q,d0=Math.abs(y-root[1]),dir=y>root[1]?1:-1;if(!row.wins.length)continue;
  // 幹
  if(d0>q*.2){const P=[[root[0]+off*q*.8,root[1]+dir*q*.12,Z]];const m=Math.max(2,Math.round(d0/q*2));for(let i=1;i<m;i++)P.push([root[0]+off*q*.8+J(.6)+row.i*q*.03,lerp(root[1],y,i/m),Z+J(.5)]);P.push([root[0]+off*q*.8,y,Z]);o.vein(P,q*w*1.5,q*w*1.1,color,{gap:g,n:n+2})}
  for(const side of [-1,1]){
   const W=row.wins.filter(v=>(v.cx-root[0])*side>=(side>0?0:1e-6)).sort((a,b)=>Math.abs(a.cx-root[0])-Math.abs(b.cx-root[0]));if(!W.length)continue;
   const end=W.at(-1),L=Math.abs(end.cx-root[0]),m=Math.max(2,Math.round(L/(q*.45))),P=[[root[0]+off*q*.8,y,Z]],Y=x=>y+Math.sin(x*1.7/q+off*20)*wig*q*.8;for(let i=1;i<=m;i++){const x=root[0]+side*L*i/m;P.push([x,Y(x),Z+J(.7)])}o.vein(P,q*w*1.1,q*w*.35,color,{d0,gap:g,n,seg:m*4});
   for(const v of W){const x0=v.cx-side*v.w*.35,d=d0+Math.abs(x0-root[0]),k=1-.5*Math.abs(x0-root[0])/(L+q);
    for(let j=0;j<fan;j++){const a=(j/fan)*TAU+.5+J(1.5),ex=v.cx+Math.cos(a)*v.w*(.46+.1*r.rand()),ey=v.cy+Math.sin(a)*v.h*(.46+.1*r.rand()),mx=lerp(x0,ex,.45)-Math.sin(a)*q*.12*curl,my=lerp(Y(x0),ey,.45)+Math.cos(a)*q*.12*curl,R=q*w*.42*k,Q=[ex,ey,Z*.45+J(.4)];const l=o.vein([[x0,Y(x0),Z],[mx,my,Z*.75],Q],R,R*.45,color,{d0:d,gap:g,n:n-2,seg:9});tips?.push([...Q,d+l,a]);
     for(let e=0;e<2;e++){const b=a+(e?1:-1)*(.7+.5*r.rand()),f=q*(.1+.12*r.rand());o.vein([Q,[Q[0]+Math.cos(b)*f*.6,Q[1]+Math.sin(b)*f*.6+J(.2),Q[2]],[Q[0]+Math.cos(b+.5)*f,Q[1]+Math.sin(b+.5)*f,Q[2]+J(.2)]],R*.42,R*.12,color,{d0:d+l,gap:g,n:5,seg:6})}}}
  }
 }
}
const shell=(r,o,back,side,p,floor=back)=>o.room(r.x0-r.q*.02,r.y0,-r.D,r.x1+r.q*.02,r.y1+r.q*.1,0,{floor,ceil:side,back,side,pf:p,pb:p,ps:p,pc:p,gf:.3});
export function vessels(r){
 const {q,D}=r,o=new Solid,tips=[],mid=r.rows[Math.floor((r.rows.length-1)/2)]||r.rows[0],H=[r.cx,mid.y,-D*.4],a='#'+r.palC(0).getHexString(),b='#'+r.palC(1).getHexString();
 // 肉の壁
 const g=new THREE.PlaneGeometry(r.w+D*3,r.h+D*2,Math.min(160,Math.round(r.w/q*18)),Math.min(80,Math.round(r.h/q*18))),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/q,y=p.getY(i)/q;p.setZ(i,(Math.sin(x*3+Math.sin(y*2.3))*.07+Math.sin(y*5+x*2)*.05+Math.sin(x*9)*Math.sin(y*8)*.03)*q)}g.computeVertexNormals();const k=g.toNonIndexed();o.raw({p:k.attributes.position.array,n:k.attributes.normal.array},new THREE.Matrix4().makeTranslation(r.cx,r.cy,-D),'#7a2630',{g:.5});
 net(r,o,H,a,{w:.055,z:-.5,off:.07,fan:4,tips,wig:.1});net(r,o,H,b,{w:.05,z:-.66,off:-.09,fan:3,wig:.13,curl:-1});
 const m=new THREE.Mesh(o.build(),r.mat({warp:SWELL,side:THREE.DoubleSide}));m.frustumCulled=false;r.group.add(m);
 // 心臓
 const h=new Solid,hc='#e0404a';h.ball(-.2,.12,0,.42,hc,{sy:1.05,g:.9,n:26}).ball(.2,.12,0,.42,'#cc3440',{sy:1.05,g:.9,n:26}).ball(0,-.18,.03,.46,hc,{sy:1.15,sx:.86,g:.9,n:26}).ball(.03,-.5,.05,.24,hc,{sy:1.3,g:.9,n:20});h.tube([[-.05,.35,0],[-.1,.75,0],[.18,.95,0],[.42,.7,-.05]],.13,a,{g:.8,n:14,seg:24}).tube([[.2,.4,.05],[.24,.7,.1],[.1,.9,.05]],.1,b,{g:.8,n:12}).tube([[-.38,.3,0],[-.46,.75,-.05],[-.44,1.05,-.05]],.1,b,{g:.8,n:12});for(let i=0;i<7;i++){const t=i/7*2.4-1.2;h.tube([[t*.2,.25,.42],[t*.3+.05,-.05,.47-Math.abs(t)*.07],[t*.16,-.38,.36]],.018,i%2?a:'#e8a040',{n:6,g:.7})}
 const heart=new THREE.Mesh(h.build(),r.mat());r.group.add(heart);const S=Math.min(q*.86,r.h*.5);
 air(r,{lp:[r.cx,r.cy+q*.2,-D*.05],lc:'#ffd8cc',lk:1.7,lr:Math.max(2.4,r.w/q*.6),top:'#6a3038',bot:'#4a1820',ao:0,dir:['#ffc8c0',.8],dv:[-.5,.6,.6]});const cells=sprites(r,60,GLOW);
 r.air.uPulse.value=.9;
 return t=>{const n=ease(r,t),f=(t.p*n)%1;r.air.uFlow.value=t.p*n;r.air.uSwell.value=q*.018;const e=Math.exp(-f*7)+.55*Math.exp(-(((f+.78)%1))*9),s=S*(1+.13*e);heart.position.set(...H);heart.scale.set(s,s*(1-.03*e),s*.9);heart.rotation.set(0,.12*Math.sin(t.p*TAU),-.25);r.air.uGainHeart=e;for(let i=0;i<60;i++){const v=tips[(i*7)%Math.max(1,tips.length)]||[0,0,0,0,0],k=Math.exp(-(((t.p*n-v[3]/(2.2*q))%1+1)%1)*4);cells.set(i,v[0],v[1],v[2],q*.3*k,C(a,.7*k))}cells.flush()};
}
export function nerves(r){
 const {q,D}=r,o=new Solid,tips=[],top=r.rows.filter(v=>v.real&&r.fits(r.cx,v.y+q*.45)&&r.fits(r.cx-q*.45,v.y+q*.2)&&r.fits(r.cx+q*.45,v.y+q*.2)).at(-1)||r.rows[0],H=[r.cx,top.y+q*.05,-D*.52],a='#6d7fa8',c0='#'+r.palC(0).getHexString();
 shell(r,o,'#141a30','#10142a','rock');net(r,o,H,a,{w:.03,z:-.7,off:.02,fan:6,tips,wig:.16,gap:1.6});net(r,o,H,'#8a6d9a',{w:.022,z:-.8,off:-.14,fan:4,wig:.2,gap:1.6,curl:-1});
 // 窓ごとの神経細胞
 const cellsAt=[];for(const row of r.rows)for(const v of row.wins){const x=v.cx+(r.rand()-.5)*v.w*.3,y=v.cy+(r.rand()-.5)*v.h*.3,z=-D*(.2+.2*r.rand()),R=q*.055;cellsAt.push([x,y,z]);o.ball(x,y,z,R,'#a8b4e0',{g:.6,n:14});for(let i=0;i<9;i++){const b=i/9*TAU+r.rand()*.5,L=q*(.14+.14*r.rand()),c=(r.rand()-.5)*.8;o.vein([[x,y,z],[x+Math.cos(b)*L*.5,y+Math.sin(b)*L*.5,z+c*L*.4],[x+Math.cos(b+.4)*L,y+Math.sin(b+.4)*L,z+c*L]],R*.5,R*.08,'#a8b4e0',{d0:Math.hypot(x-H[0],y-H[1]),gap:1.6*q,n:5,seg:7})}}
 const m=new THREE.Mesh(o.build(),r.mat({warp:SWELL,side:THREE.DoubleSide}));m.frustumCulled=false;r.group.add(m);
 // 脳。溝は点の移動で作る
 const g=new THREE.SphereGeometry(1,72,48),p=g.attributes.position,v=new V3;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const w=Math.sin(v.x*9+Math.sin(v.y*7+v.z*5)*1.6)*Math.sin(v.y*8+Math.sin(v.z*8+v.x*4)*1.4),gap=Math.exp(-((v.x/.07)**2)),k=1+.075*Math.abs(w)**.45-.16*gap;p.setXYZ(i,v.x*k*.86,v.y*k*(v.y<0?.62:.78),v.z*k)}g.computeVertexNormals();const bs=new Solid;const bj=g.toNonIndexed();bs.raw({p:bj.attributes.position.array,n:bj.attributes.normal.array},new THREE.Matrix4,'#ffa0b4',{g:.7}).cyl(0,-.75,-.15,.16,.7,'#c87a90',{top:1.3,g:.6});const brain=new THREE.Mesh(bs.build(),r.mat());r.group.add(brain);const S=Math.min(q*.5,r.h*.42);
 air(r,{lp:[r.cx-q*.3,H[1]+q*.3,q*.5],lc:'#dfe6ff',lk:1.6,lr:Math.max(2.4,r.w/q*.5),top:'#4a5488',bot:'#5a3a58',ao:0,dir:['#c8d4ff',.7],dv:[-.4,.7,.6]});r.air.uPulse.value=2.4;
 const N=Math.min(260,tips.length+cellsAt.length),s=sprites(r,N+1,GLOW),all=[...cellsAt.map(v=>[...v,Math.hypot(v[0]-H[0],v[1]-H[1]),0]),...tips].slice(0,N);
 return t=>{const n=ease(r,t);r.air.uFlow.value=t.p*n;brain.position.set(...H);brain.scale.setScalar(S);brain.rotation.set(.1,.5+.35*Math.sin(t.p*TAU),0);all.forEach((v,i)=>{const k=Math.exp(-(((t.p*n-v[3]/(1.6*q))%1+1)%1)*5);s.set(i,v[0],v[1],v[2]+q*.05,q*(.12+.4*k),C(i%2?c0:'#ffffff',.15+1.3*k))});const e=Math.exp(-((t.p*n)%1)*4);s.set(N,H[0],H[1],H[2]+S,S*3.2,C(c0,.06+.2*e));s.flush()};
}
export function pipes(r){
 const {q,D}=r,o=new Solid;shell(r,o,'#5a4238','#4a382f','brick','#6a6660');const metal=['#b8693a','#8f9aa2','#5f7f78','#c79a45','#a34a3a'],steam=[],wheels=[];
 const elbow=(pts,R,c,flow)=>{ // 角を丸めた管。継ぎ目に輪を付ける
  const P=[pts[0]];for(let i=1;i<pts.length-1;i++){const [a,b,d]=[pts[i-1],pts[i],pts[i+1]].map(v=>new V3(...v)),k=R*2.4,u=a.clone().sub(b),w=d.clone().sub(b),ku=Math.min(k,u.length()*.45),kw=Math.min(k,w.length()*.45);u.setLength(ku);w.setLength(kw);const A=b.clone().add(u),B=b.clone().add(w);P.push(A.toArray(),b.clone().multiplyScalar(.5).addScaledVector(A,.25).addScaledVector(B,.25).toArray(),B.toArray())}P.push(pts.at(-1));
  let L=0;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(flow)o.vein([a,b],R,R,c,{d0:L,gap:1.5*q,n:14,seg:2,e:.18,g:1});else o.rod(a,b,R,c,{n:14,g:.9});o.ball(...b,R,c,{n:12,g:.9});if(l>q*.18)for(const u of [.06,.94]){const x=[0,1,2].map(j=>lerp(a[j],b[j],u)),d=[0,1,2].map(j=>(b[j]-a[j])/l*R*.35);o.rod(x.map((v,j)=>v-d[j]),x.map((v,j)=>v+d[j]),R*1.35,'#3c3f44',{n:14,g:.8})}L+=l}};
 const flowC=()=>'#'+r.palC(r.rand()).getHexString();
 r.rows.forEach((row,i)=>{const h=row.y1-row.y0,W=row.wins,lo=W.length?Math.min(...W.map(v=>v.cy-v.h/2)):row.y;
  // 各階の天井と床に沿う横の管
  for(let j=0;j<3;j++){const y=j<2?row.y1-h*(.1+.1*j):row.y0+h*.1,R=q*(j===0?.05:.032),z=-D*(.75-.17*j);let x=r.x0-q*.2;while(x<r.x1){const L=q*(1.2+1.8*r.rand()),e=Math.min(r.x1+q*.2,x+L),glow=r.rand()<.4,dy=r.rand()<.5?0:h*.09*(r.rand()<.5?1:-1);elbow([[x,y,z],[lerp(x,e,.5),y,z],[lerp(x,e,.5)+(dy?.001:q*.05),y+dy,z],[e,y+dy,z]],R,glow?flowC():metal[(i+j)%5],glow);if(dy)elbow([[e,y+dy,z],[e,y,z],[e+q*.06,y,z]],R,metal[(i+j)%5],false);x=e+(dy?q*.06:0)}}
  // 窓ごとの縦管・バルブ・計器
  W.forEach((v,k)=>{const x=v.cx-v.w*.62,z=-D*.32,c=metal[(k+i)%5],glow=k%3===1;elbow([[x,row.y1+q*.05,z],[x,v.cy+v.h*.1,z],[v.cx+v.w*.25,v.cy+v.h*.1,z],[v.cx+v.w*.25,row.y0-q*.05,z]],q*.042,glow?flowC():c,glow);
   if(k%2===0){const vx=v.cx-v.w*.15;wheels.push([vx,v.cy+v.h*.1,z+q*.1,r.rand()]);o.cyl(vx,v.cy+v.h*.1,z+q*.05,q*.03,q*.08,'#3c3f44',{r:[Math.PI/2,0,0]})}else{const g=[v.cx-v.w*.1,v.cy+v.h*.26,z];o.rod([g[0],v.cy+v.h*.1,z],g,q*.012,'#c79a45',{g:1}).cyl(...g,q*.075,q*.04,'#c79a45',{r:[Math.PI/2,0,0],g:1,n:22}).cyl(g[0],g[1],g[2]+q*.022,q*.062,q*.01,'#f4f0e0',{r:[Math.PI/2,0,0],e:.5,n:22}).rod([g[0],g[1],g[2]+q*.03],[g[0]+q*.035,g[1]+q*.035,g[2]+q*.03],q*.005,'#c0281c')}
   if(k%3===0)steam.push([v.cx+v.w*.25,v.cy-v.h*.05,z+q*.06,r.rand()])});
  if(i===0)for(let k=0,n=Math.max(1,Math.round(r.w/(q*2.6)));k<n;k++){const x=r.x0+r.w*(k+.5)/n,y=row.y0+h*.32;o.cyl(x,y,-D*.6,q*.3,q*.66,'#7a4a34',{r:[0,0,Math.PI/2],n:28,p:'metal',g:.8}).ball(x+q*.33,y,-D*.6,q*.3,'#7a4a34',{sx:.4,n:22,g:.8}).ball(x-q*.33,y,-D*.6,q*.3,'#7a4a34',{sx:.4,n:22,g:.8}).cyl(x,y-q*.02,-D*.6+q*.29,q*.11,q*.05,'#ff8a2a',{r:[Math.PI/2,0,0],e:2,s:.3,n:20}).ring(x,y-q*.02,-D*.6+q*.31,q*.12,q*.02,'#3c3f44',{g:1})}
 });
 const w=new Solid;w.ring(0,0,0,1,.16,'#d8342a',{g:.9,n:26}).ball(0,0,0,.2,'#d8342a',{n:10});for(let i=0;i<5;i++)w.rod([0,0,0],[Math.cos(i/5*TAU),Math.sin(i/5*TAU),0],.09,'#d8342a');const wg=w.build(),wm=wheels.map(v=>{const m=new THREE.Mesh(wg,r.mat());m.position.set(v[0],v[1],v[2]);m.scale.setScalar(q*.085);r.group.add(m);return m});
 r.solid(o);air(r,{lp:[r.cx,r.cy,-D*.05],lc:'#ffe0b8',lk:1.7,lr:Math.max(2.4,r.w/q*.6),top:'#5a5048',bot:'#40302a',ao:.6,dir:['#ffe8cc',.75],dv:[-.55,.65,.5]});r.air.uPulse.value=1.1;
 const N=Math.min(160,steam.length*8),st=sprites(r,N,'float n=fbm(vec3(u*1.6+k.w,k.w*7.));a=smoothstep(.95,0.,d+(.5-n)*.9)*.3;');
 return t=>{const n=ease(r,t);r.air.uFlow.value=t.p*n;wm.forEach((m,i)=>m.rotation.z=TAU*Math.sin(t.p*TAU*r.every(8,t)+wheels[i][3]*9)*.6);for(let i=0;i<N;i++){const s=steam[i%steam.length],u=((i/steam.length|0)/8+t.p*r.every(3,t)+s[3])%1,on=Math.max(0,Math.sin((t.p*r.every(6,t)+s[3])*TAU));st.set(i,s[0]+u*q*.35,s[1]+u*u*q*.3,s[2]+q*.1*u,q*(.05+.35*u),C('#fff4e8',.9*on*Math.sin(u*Math.PI)),i%9)}st.flush()};
}
export function works(r){
 const {q,D}=r,o=new Solid;shell(r,o,'#3f444c','#33373e','metal','#4c5058');const M=['#d8a850','#b4663a','#b9bcc0','#8d97a3','#7a5a3a'],cache={},gears=[],m0=q*.036;
 // 建物の幅いっぱいに、歯がかみ合う大歯車の列を2段（奥・手前）で並べる
 const train=(z,yA,yB,sizes,flip)=>{let x=r.x0+sizes[0]*m0*.5,y=yA,dir=flip,ph=0,pn=0,up=1;for(let i=0;i<60&&x<r.x1+q*.6;i++){const n=sizes[Math.floor(r.rand()*sizes.length)];if(i){const d=(pn+n)*m0*.965,ty=up>0?yB:yA,dy=clamp(ty-y,-d*.75,d*.75)*(.75+.25*r.rand()),dx=Math.sqrt(d*d-dy*dy),th=Math.atan2(dy,dx),q0=(th-ph)/TAU*pn;ph=th+Math.PI-((.5-q0)%1)*TAU/n;x+=dx;y+=dy;dir=-dir;up=-up}const k=n+'_'+(i%5);cache[k]??=gearSolid(n,M[(i+(flip>0?0:2))%5]).build();const R=n*m0*.98,g=new THREE.Mesh(cache[k],r.mat());g.position.set(x,y,z);g.scale.set(R,R,q*.7);r.group.add(g);gears.push({g,n,dir,ph});o.rod([x,y,-D],[x,y,z],q*.05,'#2c3036',{g:.9,n:14});pn=n}};
 train(-D*.72,r.y0+r.h*.36,r.y0+r.h*.72,[24,30,36],1);train(-D*.34,r.y0+q*.32,r.y0+Math.min(r.h*.55,q*1.1),[12,15,18],-1);if(r.h>q*1.6)train(-D*.42,r.y1-q*.5,r.y1-q*1.05,[12,15,18],1);
 // 各階のコンベヤーと、上下するピストン
 const belts=[],pist=[];r.rows.forEach((row,i)=>{if(i%2)row.wins.forEach((v,k)=>{if(k%2)return;const s=new Solid;s.cyl(0,.32,0,.055,.64,'#d4d9de',{g:1,n:16}).cyl(0,0,0,.13,.14,'#a8502e',{g:.9,n:20});const m=new THREE.Mesh(s.build(),r.mat());m.scale.setScalar(q);r.group.add(m);pist.push([m,v.cx,row.y0+q*.12,k]);o.cyl(v.cx,row.y0+q*.1,-D*.2,q*.17,q*.2,'#4c535c',{p:'metal',g:.8,n:22})});else{const y=row.y0+q*.13;o.box(r.cx,y,-D*.17,r.w,q*.03,q*.18,'#22262c');for(let x=r.x0+q*.1;x<r.x1;x+=q*.24)o.cyl(x,y-q*.045,-D*.17,q*.035,q*.17,'#8d97a3',{r:[Math.PI/2,0,0],g:1,n:12});belts.push(y+q*.015)}});
 const N=belts.length*Math.round(r.w/(q*.6)),it=new Solid;it.box(0,.5,0,1,1,1,'#ffffff',{p:'wood'}).box(0,.5,0,1.03,.2,1.03,'#ffcf5a',{e:.3});const items=new THREE.InstancedMesh(it.build(),r.mat(),Math.max(1,N));items.frustumCulled=false;r.group.add(items);const c=new THREE.Color;for(let i=0;i<N;i++)items.setColorAt(i,c.copy(r.palC((i*.37)%1)).lerp(C('#ffffff'),.25));
 r.solid(o);air(r,{lp:[r.cx,r.cy+q*.3,-D*.04],lc:'#ffe8cc',lk:1.4,lr:Math.max(2.4,r.w/q*.6),top:'#4a5a70',bot:'#33241c',ao:.5,dir:['#bcd4ff',.75],dv:[-.6,.6,.5]});
 const X=new THREE.Matrix4,sp=motes(r,Math.round(18*r.w/q),.04,'#ffb050',1.8);
 return t=>{const n=r.every(9,t)*2,T=60*r.every(12,t);for(const v of gears)v.g.rotation.z=v.ph+v.dir*t.p*TAU*T/v.n;for(const [m,x,y,i] of pist)m.position.set(x,y+q*(.1+.16*Math.sin(t.p*TAU*n*2+i)),-D*.2);const per=N/Math.max(1,belts.length);for(let i=0;i<N;i++){const b=i/per|0,u=((i%per)/per+t.p*r.every(12,t)*(b%2?-1:1)+9)%1,s=q*(.1+.05*((i*.618)%1));items.setMatrixAt(i,X.makeScale(s,s,s).setPosition(lerp(r.x0-q*.1,r.x1+q*.1,u),belts[b]||0,-D*.17))}items.instanceMatrix.needsUpdate=true;sp(t)};
}
export const ORGANS={works:['巨大な機械',works],pipes:['配管とボイラー',pipes],vessels:['心臓と血管',vessels],nerves:['脳と神経',nerves]};
