// 建物を「階 → 棟 → 区画 → 窓・柱・壁」のつながりとして持ち、配置を変えても隙間なく並べ直す計算。
// 部材の位置は幅の足し算で決まるため、隣どうしの接続は変形の途中でも切れない
import {clamp,lerp,rng} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-14';
const OPEN=['window','door'];
// 多角形を長方形で切る
function clipRect(P,x0,y0,x1,y1){
 for(const [ax,v,s] of [[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]]){const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],p=(a[ax]-v)*s,q=(b[ax]-v)*s;if(p>=0)o.push(a);if(p*q<0){const k=p/(p-q);o.push([lerp(a[0],b[0],k),lerp(a[1],b[1],k)])}}P=o;if(P.length<3)return []}
 return P;
}
export const insideLoops=(L,x,y)=>{let c=false;for(const P of L)for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};

export function buildStructure(c,{depth,reveal,relief,extra=0}){
 const w=c.wall,H=w.h,min=H*.012;
 // ---- 階の帯。窓のない上の余りは屋根の階にする ----
 let cuts=[w.y0,...(c.floors||[]).slice(0,-1).map(v=>v.y1).filter(y=>y>w.y0+H*.05&&y<w.y1-H*.05)];cuts=[...new Set(cuts)].sort((a,b)=>a-b);
 const topFloor=(c.floors||[]).at(-1);if(topFloor&&cuts.length>1&&topFloor.y1<w.y1-H*.07&&topFloor.y1>cuts.at(-1)+H*.05)cuts.push(topFloor.y1);
 if(cuts.length<3){const n=4;cuts=Array.from({length:n},(_,i)=>w.y0+H*i/n)}cuts.push(w.y1);
 const parts=c.regions.filter(r=>r.on!==false&&(OPEN.includes(r.type)||r.type==='column'));
 const segs=[],storeys=[];
 for(let i=0;i<cuts.length-1;i++){
  const y0=cuts[i],y1=cuts[i+1],h=y1-y0;
  // この階にかかる窓と柱を、横の区間にまとめる
  const cells=[];for(const r of parts.map(r=>{const lo=Math.max(r.y0,y0),hi=Math.min(r.y1,y1);return hi-lo>h*.12?{r,x0:Math.max(w.x0,r.x0-min*.6),x1:Math.min(w.x1,r.x1+min*.6)}:null}).filter(v=>v&&v.x1-v.x0>min*.5&&v.x1-v.x0<w.w*.7).sort((a,b)=>a.x0-b.x0)){const l=cells.at(-1);if(l&&r.x0<l.x1-min*1.3){l.x1=Math.max(l.x1,r.x1);l.parts.push(r.r)}else cells.push({x0:l?Math.max(r.x0,l.x1):r.x0,x1:r.x1,parts:[r.r]})}
  // 窓も柱もない階は、下の階にそろえて壁だけの区画に分ける
  const blank=!cells.length,rowOf=blank?(storeys.at(-1)?.bays.map(b=>[b.x0,b.x1])||Array.from({length:4},(_,k)=>[w.x0+w.w*k/4,w.x0+w.w*(k+1)/4])).filter(b=>b[1]-b[0]>min):null;
  const S={i,y0,y1,h,cy:(y0+y1)/2,bays:[],segs:[]};
  const push=(bay,part,g0,g1,w0,x0,more={})=>{const s={id:segs.length,st:i,bay,part,g0,g1,w0,x0,fill:part!=='cell',anchor:part==='L'||part==='eR'?-1:1,y0,y1,...more};segs.push(s);S.segs.push(s);return s};
  if(blank){rowOf.forEach(([a,b],k)=>{S.bays.push({x0:a,x1:b,cx:(a+b)/2,cell:null});push(k,k?'L':'eL',a,(a+b)/2,(b-a)/2,a);push(k,k===rowOf.length-1?'eR':'R',(a+b)/2,b,(b-a)/2,(a+b)/2)});for(const s of S.segs)s.blank=true;storeys.push(S);continue}
  const n=cells.length,edge=[cells[0].x0-w.x0,w.x1-cells.at(-1).x1],mid=k=>k<=0?w.x0+edge[0]/2:k>=n?w.x1-edge[1]/2:(cells[k-1].x1+cells[k].x0)/2;
  // 幅のない壁は、同じ階で最も広い壁の絵を借りる
  let wide=[w.x0,cells[0].x0];for(let k=0;k<=n;k++){const a=k?cells[k-1].x1:w.x0,b=k<n?cells[k].x0:w.x1;if(b-a>wide[1]-wide[0])wide=[a,b]}if(wide[1]-wide[0]<min)wide=[w.x0,w.x0+min*2];
  const wall=(bay,part,a,b,more)=>b-a>min*.2?push(bay,part,a,b,b-a,a,more):push(bay,part,wide[0],Math.min(wide[1],wide[0]+h*.4),Math.max(0,b-a),a,more);
  // 増える窓は、はじめは幅0で、壁の真ん中に隠しておく
  const order=[];for(let k=0;k<n;k++){order.push({cell:cells[k],k});const add=Math.floor((k+1)*extra/n)-Math.floor(k*extra/n);for(let e=0;e<add;e++)order.push({cell:cells[k],k,ghost:true})}
  wall(-1,'eL',w.x0,mid(0));
  order.forEach((o,b)=>{const q=o.cell,x=o.ghost?mid(o.k+1):q.x0;S.bays.push({x0:o.ghost?x:mid(o.k),x1:o.ghost?x:mid(o.k+1),cx:o.ghost?x:(q.x0+q.x1)/2,cell:q,ghost:o.ghost});
   if(o.ghost){for(const [part,g0,g1] of [['L',mid(o.k),q.x0],['cell',q.x0,q.x1],['R',q.x1,mid(o.k+1)]])(g1-g0>min*.2?push(b,part,g0,g1,0,x,{ghost:true,cell:part==='cell'?q:null}):push(b,part,wide[0],Math.min(wide[1],wide[0]+h*.4),0,x,{ghost:true}))}
   else{wall(b,'L',mid(o.k),q.x0);push(b,'cell',q.x0,q.x1,q.x1-q.x0,q.x0,{cell:q});wall(b,'R',q.x1,mid(o.k+1))}});
  wall(order.length,'eR',mid(n),w.x1);storeys.push(S);
 }
 // 手でつないだ窓どうしは離れない。手で切った窓どうしは、棟の切れ目に優先して使う
 // 間に柱があるときは、柱もいっしょにつなぐ（切る）
 const K=c.b.model?.links||{};for(const S of storeys)for(const b of S.bays)b.tied=b.cut=false;
 for(const [list,key] of [[K.add,'tied'],[K.cut,'cut']])for(const [p,q] of list||[])for(const S of storeys){
  const at=id=>S.bays.findIndex(b=>!b.ghost&&b.cell?.parts.some(r=>r.id===id)),a=at(p),z=at(q);if(a<0||z<0)continue;
  for(let k=Math.min(a,z);k<Math.max(a,z);k++)if(key==='cut'||!S.bays[k].ghost&&!S.bays[k+1].ghost)S.bays[k][key]=true;
 }
 return {segs,storeys,wall:w,depth,geometry:geometry(c,segs,{depth,reveal,relief})};
}
// kind: 0=正面の壁 1=切り口・側面 2=窓の奥 3=前に出た柱 4=裏
function geometry(c,segs,{depth,reveal,relief}){
 const P=[],N=[],I=[],K=[],out=c.outline?.length?c.outline:[[[c.wall.x0,c.wall.y0],[c.wall.x1,c.wall.y0],[c.wall.x1,c.wall.y1],[c.wall.x0,c.wall.y1]]];
 const quad=(s,k,a,b,d,e,n)=>{P.push(...a,...b,...d,...a,...d,...e);for(let i=0;i<6;i++){N.push(...n);I.push(s);K.push(k)}};
 const walls=(s,k,loops,zf,zb,flip)=>{for(const L of loops)for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<1e-4)continue;let nx=dy/l,ny=-dx/l;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,e=.004;if(insideLoops(loops,mx+nx*e,my+ny*e)){if(insideLoops(loops,mx-nx*e,my-ny*e))continue;nx=-nx;ny=-ny}if(flip){nx=-nx;ny=-ny}quad(s,k,[a[0],a[1],zf],[a[0],a[1],zb],[b[0],b[1],zb],[b[0],b[1],zf],[nx,ny,0])}};
 for(const s of segs){
  const {id,g0:x0,g1:x1,y0,y1}=s,cut=L=>L.map(p=>clipRect(p,x0,y0,x1,y1)).filter(p=>p.length>2),face=(k,a,b,d,e,z,nz=1)=>quad(id,k,[a,b,z],[d,b,z],[d,e,z],[a,e,z],[0,0,nz]);
  face(0,x0,y0,x1,y1,0);face(4,x0,y0,x1,y1,-depth,-1);walls(id,1,cut(out),0,-depth,false);
  if(s.part==='cell')for(const r of s.cell.parts){const L=cut(r.loops);if(!L.length)continue;
   if(r.type==='column'){const z=Math.max(0,r.depth||0)*c.wall.h*relief;if(z>.01){face(3,Math.max(x0,r.x0),Math.max(y0,r.y0),Math.min(x1,r.x1),Math.min(y1,r.y1),z);walls(id,1,L,z,0,false)}}
   else{const z=-Math.min(depth*.9,Math.max(.02,Math.abs(r.depth||.04)*c.wall.h*reveal)),m=.03;walls(id,1,L,0,z,true);face(2,Math.max(x0,r.x0-m),Math.max(y0,r.y0-m),Math.min(x1,r.x1+m),Math.min(y1,r.y1+m),z)}}
 }
 return {P:new Float32Array(P),N:new Float32Array(N),I:new Float32Array(I),K:new Float32Array(K)};
}
// ---------- 配置 ----------
// 形1つぶんの設定（p）から、階と棟（ブロック）の位置と、部材1つずつの幅と位置を決める
export const REST={slide:0,slideMode:'alt',ring:0,pull:0,pullMode:'alt',roll:0,twist:0,twistMode:'stack',lean:0,leanMode:'wave',spread:'rest',count:0,narrow:0,narrowMode:'step',rise:0,riseMode:'top',swap:'none',restack:'none',gap:0,towerRise:0,towerPull:0};
export const towersOf=(S,N)=>{ // 棟の切れ目は、区画の境目のうち等分の位置に最も近いもの
 const w=S.wall;return S.storeys.map(st=>{const cut=[];st.podium=N>1&&st.bays.length<N;if(st.podium)return ()=>0; // 窓の少ない階は分けず、塔を載せる土台にする
  for(let k=1;k<N;k++){const x=w.x0+w.w*k/N;let best=1,d=1e9;for(let b=1;b<st.bays.length;b++){const e=Math.abs(st.bays[b].x0-x)*(st.bays[b-1].cut?.25:1)+(st.bays[b-1].tied?1e6:0);if(e<d&&!cut.includes(b)){d=e;best=b}}if(st.bays.length>1)cut.push(best)}cut.sort((a,b)=>a-b);return b=>{let t=0;for(const v of cut)if(b>=v)t++;return Math.min(N-1,t)}});
};
const pattern=(mode,i,n,r)=>mode==='alt'?(i%2?-1:1):mode==='wave'?Math.sin(i*1.35+.6):mode==='stair'?(n>1?i/(n-1)*2-1:0):mode==='top'?(n>1?i/(n-1):1):mode==='all'?1:r*2-1;
export function pose(S,p,{N,tower,seed,hold=.5,minGap=.15}){
 const {storeys,wall:w,depth}=S,n=storeys.length,R=rng(seed+7),rs=storeys.map(()=>[R(),R(),R(),R()]),seg=[],blocks=[],ring=p.ring!==0,
  // 棟の幅は、窓のいちばん多い階に合わせてすべての階でそろえる（棟が離れない形と元の姿では、元の幅のまま）
  main=storeys.map((_,i)=>i).sort((a,b)=>storeys[b].bays.length-storeys[a].bays.length)[0],share=Array(N).fill(0);if(N>1&&!storeys[main].podium&&(p.gap||p.towerRise||p.towerPull||p.twist%1)){for(const s of storeys[main].segs)share[tower[main](clamp(s.bay,0,storeys[main].bays.length-1))]+=s.w0/w.w}
 // --- 階の高さと、積む順番 ---
 let hk=storeys.map((s,i)=>{const u=n>1?i/(n-1):0;if(!p.rise)return 1;const k=p.riseMode==='top'?lerp(1-p.rise*.75,1+p.rise*.75,u):p.riseMode==='bottom'?lerp(1+p.rise*.75,1-p.rise*.75,u):p.riseMode==='alt'?(i%2?1+p.rise*.7:1-p.rise*.7):p.riseMode==='flat'?1-p.rise*.97:lerp(1-p.rise*.8,1+p.rise*.8,rs[i][3]);return Math.max(.03,k)});
 const sum=storeys.reduce((a,s,i)=>a+s.h*hk[i],0),fit=p.riseMode==='flat'?1:w.h/sum;hk=hk.map(k=>k*fit);
 let rank=storeys.map((_,i)=>i);if(p.restack==='flip')rank=rank.reverse();else if(p.restack==='pairs')rank=rank.map(i=>{const j=i^1;return j<n?j:i});else if(p.restack==='cycle')rank=rank.map(i=>(i+1)%n);else if(p.restack==='random'){for(let i=n-1;i>0;i--){const j=Math.floor(rs[i][2]*(i+1));[rank[i],rank[j]]=[rank[j],rank[i]]}}
 const at=[];rank.forEach((r,i)=>{at[r]=i});const low=at.findIndex(i=>!storeys[i].podium); // at[k] = 下からk番目に来る階
 // --- 階の幅と横のずれ。上下の階は、必ず重なりを残す（支持の条件） ---
 const width=at.map((_,k)=>{const u=n>1?k/(n-1):0,m=p.narrowMode,a=p.narrow;if(!a)return w.w;const v=m==='step'?u:m==='inv'?1-u:m==='glass'?1-Math.abs(u*2-1):m==='barrel'?Math.abs(u*2-1):m==='zig'?k%2:rs[k][1];return w.w*(1-a*v)});
 const off=at.map((_,k)=>ring?0:p.slide*w.w*.5*pattern(p.slideMode,k,n,rs[k][0]));
 if(!ring)for(let t=0;t<40;t++)for(let k=0;k<n-1;k++){const lim=Math.max(0,(width[k]+width[k+1])/2-hold*Math.min(width[k],width[k+1])),d=off[k+1]-off[k],e=Math.abs(d)-lim;if(e>0){const m=Math.sign(d)*e/2;off[k]+=m;off[k+1]-=m}}
 // --- 傾きは、下の階から上の階へ受け継ぐ ---
 let bx=0,by=w.y0,ang=0;const base=[];
 at.forEach((i,k)=>{const h=storeys[i].h*hk[i];if(p.lean&&k)ang=p.lean*.38*pattern(p.leanMode,k,n,rs[k][2])*(p.leanMode==='top'?1.6:1);const s=Math.sin(ang),q=Math.cos(ang);base[i]={k,h,cx:w.cx+off[k]+bx-s*h/2,cy:by+q*h/2,rz:ang,w:width[k]};bx-=s*h;by+=q*h});
 // --- 階ごとに、部材を端から順に並べる ---
 storeys.forEach((st,i)=>{
  const B=base[i],k=B.k,tw=tower[i],groups=Array.from({length:N},()=>[]),nb=st.bays.length,T=b=>tw(clamp(b,0,nb-1));for(const s of st.segs)groups[T(s.bay)].push(s);
  const used=groups.filter(g=>g.length).length,W0=B.w,gapW=p.gap*w.w*.5,gaps=used-1,room=Math.max(w.w*.12,W0-(gapW?Math.min(gapW,W0*.8):0)),gw=gaps?(W0-room)/gaps:0;
  // 目標の幅
  const want=new Map,ghosts=st.bays.filter(b=>b.ghost).length,show=p.count>0?1:0,drop=p.count<0?-p.count:0,real=st.bays.length-ghosts;let seq=0;
  const dead=new Set;if(drop){const keep=Math.max(1,Math.round(real*(1-drop)));for(let b=0,j=0;b<nb;b++)if(!st.bays[b].ghost){if(Math.floor((j+1)*keep/real)===Math.floor(j*keep/real))dead.add(b);j++}}
  for(const s of st.segs){const b=st.bays[s.bay],u=b?(b.cx-w.cx)/(w.w/2):s.bay<0?-1:1,cell=s.part==='cell',free=['L','R','eL','eR'].includes(s.part),rest=s.ghost?s.g1-s.g0:s.w0;let v;
   if(s.ghost&&!show||dead.has(s.bay)&&cell)v=cell?0:0;
   else if(cell)v=(s.g1-s.g0);
   else if((b?.tied&&s.part==='R')||(s.part==='L'&&st.bays[s.bay-1]?.tied))v=null;
   else if(p.spread==='rest'&&!show)v=rest;
   else if(p.spread==='even'||(show&&p.spread==='rest'))v=s.part==='eL'||s.part==='eR'?.6:1;
   else if(p.spread==='center')v=.12+Math.abs(u)**2.2*3;
   else if(p.spread==='sides')v=.08+Math.max(0,1-Math.abs(u)*1.25)*2.4;
   else if(p.spread==='pairs')v=((s.bay%2)===(s.part==='L'?1:0))?.1:1.9;
   else if(p.spread==='left')v=.1+((u+1)/2)**2*3;else if(p.spread==='right')v=.1+((1-u)/2)**2*3;else v=.15+rng(seed+s.id*13)()*2;
   want.set(s,v)}
  const tied=st.segs.filter(s=>want.get(s)===null);let tiedW=0;for(const s of tied){tiedW+=s.w0;want.set(s,0)}
  const cellW=st.segs.filter(s=>!s.fill).reduce((a,s)=>a+want.get(s),0),freeV=st.segs.filter(s=>s.fill).reduce((a,s)=>a+want.get(s),0);
  // 壁の最小の幅を守る。足りないときは窓のほうを細くする
  // もともと壁の細い建物では、元の割合を超えて広げない（元の姿に戻れるように）
  const asIs=p.spread==='rest'&&!show&&!drop,wallK=asIs?Math.min(minGap,freeV/((cellW+tiedW+freeV)||1)):minGap,floorW=room*wallK,ck=st.segs.some(s=>s.blank)?1:Math.min(1,Math.max(0,room-floorW)/((cellW+tiedW)||1)),fk=(room-(cellW+tiedW)*ck)/(freeV||1),tie=new Set(tied),wOf=s=>tie.has(s)?s.w0*ck:want.get(s)*(s.fill?fk:ck);
  let X=B.cx-W0/2;const dirY=w.cy;
  let t0=0;groups.forEach((g,t)=>{if(!g.length)return;
   // 並び順。入れ替えは棟の中で行う
   let units=[];if(p.swap==='pier'){units=g.map(s=>[s]);for(let q=0;q<units.length-1;q++)if(units[q][0].part==='cell'){const a=units[q],e=[];let z=q+1;while(z<units.length&&units[z][0].fill&&units[z][0].part!=='eR')e.push(units[z++][0]);if(e.length){units.splice(q,z-q,e,a);q++}}}
   else if(p.swap==='none')units=g.map(s=>[s]);
   else{const by=new Map;for(const s of g){if(!by.has(s.bay))by.set(s.bay,[]);by.get(s.bay).push(s)}units=[...by.entries()].reduce((a,[b,v])=>{if(a.length&&st.bays[b-1]?.tied)a.at(-1).push(...v);else a.push([...v]);return a},[]);const e0=units[0][0].part==='eL'&&!units[0][0].blank?units.shift():null,e1=units.at(-1)?.[0].part==='eR'&&units.at(-1).length===1&&!units.at(-1)[0].blank?units.pop():null;
    if(p.swap==='mirror')units.reverse();if(p.swap==='neighbor')for(let q=(k%2);q+1<units.length;q+=2)[units[q],units[q+1]]=[units[q+1],units[q]];if(p.swap==='random'){const r=rng(seed+i*31+t*7);for(let q=units.length-1;q>0;q--){const j=Math.floor(r()*(q+1));[units[q],units[j]]=[units[j],units[q]]}}
    if(e0)units.unshift(e0);if(e1)units.push(e1)}
   const flat=units.flat(),own=flat.reduce((a,s)=>a+wOf(s),0),ww=N>1&&!st.podium&&share[t]&&used===N?room*share[t]:own,cells=flat.filter(s=>!s.fill||tie.has(s)).reduce((a,s)=>a+wOf(s),0),fills=own-cells,cz=Math.min(1,Math.max(0,ww-(fills>0?ww*(asIs?Math.min(minGap,fills/(own||1)):minGap):0))/(cells||1)),fz=fills>0?(ww-cells*cz)/fills:1,cf=fills>0?cz:ww/(cells||1),wAt=s=>wOf(s)*(!s.fill||tie.has(s)?cf:fz),cx=X+ww/2,tn=(t-(N-1)/2),id=i*N+t;let x=-ww/2;
   flat.forEach((s,o)=>{const v=wAt(s);seg[s.id]={x,w:v,o};x+=v});
   const cs=Math.cos(B.rz),sn=Math.sin(B.rz),dx=cx-B.cx,ts=N>1?(t%2?-1:1):1,u=n>1?k/(n-1):1;
   const solo=st.podium,tr=p.towerRise&&!solo?(t%2?-1:1)*p.towerRise*w.h*.35:0,pull=p.pull*w.h*.6*(pattern(p.pullMode,k,n,rs[k][1])*.5+(p.pullMode==='all'?.5:.5))+(p.towerPull&&!solo?p.towerPull*w.h*.5*(t%2?1:0):0);
   const foot=k===low&&tr>0?tr:0;
   // 高くなる棟は、いちばん下の階を伸ばして地面に着けたままにする
   blocks[id]={X:B.cx+dx*cs,Y:B.cy+dx*sn+tr-foot/2,Z:pull-depth/2,rx:p.roll*Math.PI*2*(p.pullMode==='alt'&&k%2?-1:1),ry:(solo?0:1)*p.twist*Math.PI*2*(p.twistMode==='stack'?u*ts:p.twistMode==='alt'?(k%2?-1:1):ts),rz:B.rz,sy:hk[i]+foot/st.h,k,ring:ring?p.ring*(p.slideMode==='all'?1:k%2?-1:1)*(p.slideMode==='stair'?1+k%3:1)*w.w:0,st:i,t};
   X+=ww+gw;t0++});
 });
 return {seg,blocks};
}
