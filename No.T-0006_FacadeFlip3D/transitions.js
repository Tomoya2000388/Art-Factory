// 39種類の3Dトランジション。壁を「板」や「箱」に分け、1枚ずつの剛体の動きとして定義する。
// 同じ定義から、画面の描画とAfter Effects用スクリプトの両方を作る。
//   始まり（u=0）で映像Aの面が、終わり（u=1）で映像Bの面が、必ず壁の元の位置にぴったり戻る
import {ID,mul,apply,inv,move,chain,spin,about,basis} from './rigid.js?v=20261228-5';
import {demolish} from './demolish.js?v=20261231-11';

const PI=Math.PI,TAU=PI*2,clamp=v=>Math.min(1,Math.max(0,v)),seg=(u,a,b)=>clamp((u-a)/(b-a)),smooth=v=>v*v*(3-2*v);
const bounce=x=>{const n=7.5625,d=2.75;return x<1/d?n*x*x:x<2/d?n*(x-=1.5/d)*x+.75:x<2.5/d?n*(x-=2.25/d)*x+.9375:n*(x-=2.625/d)*x+.984375};
export const EASES={
 normal:['標準',x=>x<.5?4*x*x*x:1-Math.pow(2-2*x,3)/2],soft:['ゆっくり',x=>.5-Math.cos(PI*x)/2],
 sharp:['キレよく',x=>x<.5?16*x**5:1-Math.pow(2-2*x,5)/2],over:['行きすぎて戻る',x=>x>=1?1:1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2)],
 bounce:['バウンド',x=>x<=0?0:x>=1?1:bounce(x)],linear:['一定',x=>x]
};
export const ORDERS={ltr:'左→右',rtl:'右→左',ttb:'上→下',btt:'下→上',center:'中心から',edges:'外側から',diag:'ななめ',spiral:'うず巻き',check:'市松',random:'ランダム'};
export const DIVS={auto:'おすすめ',bay:'窓ごとの区画',part:'窓と壁を分ける',tile:'細かいタイル',row:'階ごと',col:'縦の列ごと'};
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const box=p=>{const x=p.map(q=>q[0]),y=p.map(q=>q[1]);return {x0:Math.min(...x),x1:Math.max(...x),y0:Math.min(...y),y1:Math.max(...y)}};
const mid=p=>{const b=box(p);return [(b.x0+b.x1)/2,(b.y0+b.y1)/2]};
const steps=(a,b,n)=>Array.from({length:n+1},(_,i)=>i===n?b:Math.round(a+(b-a)*i/n));

function kit(b,S,def){
 const {wall}=b,w=wall.x1-wall.x0,h=wall.y1-wall.y0,cx=(wall.x0+wall.x1)/2,cy=(wall.y0+wall.y1)/2,E=EASES[S.ease][1],sgn=S.rev?-1:1,Z=S.depth*h,th=S.thick*h,wide=w>h*1.5;
 const rnd=n=>{const v=Math.sin(n*127.1+S.seed*3.17)*43758.5453;return v-Math.floor(v)};
 const parts=[],axis=d=>S.axis==='auto'?d:S.axis,full=PI+TAU*S.turns,bell=(u,a=.35,z=.65)=>E(seg(u,0,a))*(1-E(seg(u,z,1)));
 const add=(p)=>{parts.push(p);return p};
 // ---- 面を作る部品 ----
 // 側面は同じ深さの表面より後ろに回し、分割線のすき間から色が見えないようにする
 const face=(src,poly,pre=ID,o={})=>({src,poly,pre,tex:true,bias:src==='side'?-2:0,...o});
 // 板の厚み。polyは時計回り。edgesで側面を付ける辺を選べる
 const sides=(poly,d,pre=ID,edges=null,src='side',from=0)=>d<1?[]:poly.map((a,i)=>{
  if(edges&&!edges.includes(i))return null;
  const n=poly[(i+1)%poly.length],l=Math.hypot(a[0]-n[0],a[1]-n[1]);if(l<1)return null;
  const ex=[(a[0]-n[0])/l,(a[1]-n[1])/l,0];
  return face(src,rect(0,0,l,d),mul(pre,basis(ex,[0,0,1],[ex[1],-ex[0],0],[n[0],n[1],from])),{tex:false});
 }).filter(Boolean);
 const backOf=(poly,d,src='side')=>face(src,poly.map(q=>[-q[0],q[1]]).reverse(),{r:[-1,0,0,0,1,0,0,0,-1],p:[0,0,d]},{tex:false});
 // 表がA、裏がB（または単色）の板
 const slab=(poly,m,{d=th,back='B',front='A',edges=null,...o}={})=>{
  const faces=[face(front,poly),...sides(poly,d,ID,edges)];
  if(back==='B'){const e=m(1);faces.push(face('B',poly.map(q=>apply(e,q[0],q[1]).slice(0,2)).reverse(),inv(e)))}else if(back)faces.push(backOf(poly,d,back));
  return add({pos:mid(poly),faces,m,...o});
 };
 // n角柱。面0=A、面end=B
 const prism=(r,{ax,n=4,srcs=['A','B','A','B'],end=1,dir=sgn,extra=null,ang=u=>E(u),...o})=>{
  const {x0,y0,x1,y1}=r,L=ax==='y'?x1-x0:y1-y0,a=L/(2*Math.tan(PI/n)),c=[(x0+x1)/2,(y0+y1)/2,a],total=dir*TAU*(end/n+S.turns),poly=rect(x0,y0,x1,y1),m=u=>{const q=about(c,ax,total*ang(u));return extra?mul(extra(u),q):q};
  const faces=srcs.slice(0,n).map((s,k)=>face(s,poly,about(c,ax,-dir*TAU*k/n)));
  const ring=Array.from({length:n},(_,k)=>{const t=TAU*k/n,q=L/2,z=-a;return [q*Math.cos(t)-z*Math.sin(t),q*Math.sin(t)+z*Math.cos(t)]});
  const cap=(ex,ey,ez,p,flip)=>faces.push(face('side',ring.map(q=>[q[0],flip?-q[1]:q[1]]),basis(ex,ey,ez,p),{tex:false}));
  if(ax==='y'){cap([1,0,0],[0,0,-1],[0,1,0],[c[0],y0,a],true);cap([1,0,0],[0,0,1],[0,-1,0],[c[0],y1,a],false)}
  else{cap([0,1,0],[0,0,1],[1,0,0],[x0,c[1],a],false);cap([0,1,0],[0,0,-1],[-1,0,0],[x1,c[1],a],true)}
  return add({pos:[c[0],c[1]],faces,m,...o});
 };
 // 動かない面（動く板の後ろに敷く）
 const still=(src,poly,pos,o={})=>add({pos:pos||mid(poly),faces:[face(src,poly,ID,{bias:-1})],m:()=>ID,vis:src==='A'?u=>u<1:u=>u>0,still:true,...o});
 const flip=(p,ax,o={})=>{const c=mid(p),d=o.d??th,a=o.ang??full;return slab(p,u=>{const q=about([c[0],c[1],d/2],ax,sgn*a*E(u));return o.extra?mul(o.extra(u),q):q},o)};
 // 奥へ沈んで暗くなり、Bになって戻る
 const dive=(p,z,o={})=>add({pos:mid(p),m:u=>move(0,0,z*Math.sin(PI*E(u))),dim:u=>smooth(Math.abs(1-2*E(u))),faces:[face('A',p,ID,{on:u=>E(u)<.5}),face('B',p,ID,{on:u=>E(u)>=.5}),...sides(p,th)],...o});
 // ---- 壁の分け方 ----
 const splitRect=(r,s)=>{const nx=Math.max(1,Math.round((r.x1-r.x0)/s)),ny=Math.max(1,Math.round((r.y1-r.y0)/s)),X=steps(r.x0,r.x1,nx),Y=steps(r.y0,r.y1,ny),o=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)o.push(rect(X[i],Y[j],X[i+1],Y[j+1]));return o};
 const bayRect=q=>rect(q.x0,q.y0,q.x1,q.y1),one=q=>q.win.length===1;
 const inner=(q,list)=>{const r=list[q.win[0]];return {x0:Math.max(q.x0+2,r.x0),y0:Math.max(q.y0+2,r.y0),x1:Math.min(q.x1-2,r.x1),y1:Math.min(q.y1-2,r.y1)}};
 const around=(q,r)=>[rect(q.x0,q.y0,q.x1,r.y0),rect(r.x1,r.y0,q.x1,r.y1),rect(q.x0,r.y1,q.x1,q.y1),rect(q.x0,r.y0,r.x0,r.y1)];
 const unit=h/6/S.density;
 const slats=(v,base)=>{const cutsAt=v?b.colCuts:b.rowCuts,o=[];for(let i=1;i<cutsAt.length;i++){const n=Math.max(1,Math.round((cutsAt[i]-cutsAt[i-1])/(base/S.density))),q=steps(cutsAt[i-1],cutsAt[i],n);for(let k=0;k<n;k++)o.push(v?rect(q[k],wall.y0,q[k+1],wall.y1):rect(wall.x0,q[k],wall.x1,q[k+1]))}return o};
 const DIV={
  bay:()=>b.bays.map(bayRect),
  part:()=>b.bays.flatMap(q=>{if(!one(q))return [bayRect(q)];const r=inner(q,b.windows);return [bayRect(r),...around(q,r)]}),
  tile:()=>b.bays.flatMap(q=>splitRect(q,unit)),
  row:()=>b.rowCuts.slice(1).map((y,i)=>rect(wall.x0,b.rowCuts[i],wall.x1,y)),
  col:()=>b.colCuts.slice(1).map((x,i)=>rect(b.colCuts[i],wall.y0,x,wall.y1))
 };
 const div=d=>DIV[def.div&&S.div!=='auto'?S.div:d]();
 // 窓を、Lineの縦線で区切った窓枠に分ける
 const panes=i=>{const r=b.windows[i],x=[r.x0,...b.panes[i],r.x1];return x.slice(1).map((v,k)=>rect(x[k],r.y0,v,r.y1))};
 // 中心に向かって小さくなる四角い枠
 const rings=()=>{
  const n=Math.max(3,Math.min(12,Math.round(5*S.density))),R=i=>{const X=Math.round(w/2*i/n),Y=Math.round(h/2*i/n);return {x0:wall.x0+X,x1:wall.x1-X,y0:wall.y0+Y,y1:wall.y1-Y}};
  return Array.from({length:n},(_,i)=>{const o=R(i),q=R(i+1);return i===n-1?[bayRect(o)]:[[[o.x0,o.y0],[o.x1,o.y0],[q.x1,q.y0],[q.x0,q.y0]],[[o.x1,o.y0],[o.x1,o.y1],[q.x1,q.y1],[q.x1,q.y0]],[[o.x1,o.y1],[o.x0,o.y1],[q.x0,q.y1],[q.x1,q.y1]],[[o.x0,o.y1],[o.x0,o.y0],[q.x0,q.y0],[q.x0,q.y1]]]});
 };
 const ringKey=(i,n)=>S.order==='edges'?i/(n-1):1-i/(n-1);
 return {b,S,wall,w,h,cx,cy,E,sgn,Z,th,wide,rnd,parts,axis,full,bell,add,face,sides,slab,prism,still,flip,dive,splitRect,bayRect,one,inner,around,unit,slats,div,panes,rings,ringKey};
}
// ---- 破壊 ----
// 点の集まりから、壁を不規則な破片（ボロノイ図）に割る。点の置き方はシードで決まる
function shards(k,sites){
 const {wall}=k,out=[];
 sites=sites.filter(q=>q.x>wall.x0&&q.x<wall.x1&&q.y>wall.y0&&q.y<wall.y1);
 sites=sites.filter((a,i)=>!sites.some((q,j)=>j<i&&Math.abs(q.x-a.x)<3&&Math.abs(q.y-a.y)<3)); // ほぼ同じ場所の点は1つにする
 for(const a of sites){
  let P=rect(wall.x0,wall.y0,wall.x1,wall.y1);
  const near=sites.filter(q=>q!==a).map(q=>[(q.x-a.x)**2+(q.y-a.y)**2,q]).sort((p,q)=>p[0]-q[0]);
  for(const [d2,q] of near){
   if(d2>4*Math.max(...P.map(v=>(v[0]-a.x)**2+(v[1]-a.y)**2)))break;
   const nx=q.x-a.x,ny=q.y-a.y,c=(nx*(q.x+a.x)+ny*(q.y+a.y))/2,side=v=>v[0]*nx+v[1]*ny-c,N=[];
   P.forEach((v,i)=>{const w=P[(i+1)%P.length],s=side(v),t=side(w);if(s<=0)N.push(v);if((s<0&&t>0)||(s>0&&t<0)){const f=s/(s-t);N.push([v[0]+(w[0]-v[0])*f,v[1]+(w[1]-v[1])*f])}});P=N;
  }
  // 隣の破片と頂点をそろえ、すき間をなくす
  P=P.map(v=>v.map(x=>Math.round(x*16)/16)).filter((v,i,l)=>{const w=l[(i+1)%l.length];return v[0]!==w[0]||v[1]!==w[1]});
  if(P.length>2)out.push({poly:P,site:a});
 }
 return out;
}
// ひびが光り、割れ始めるまでの小さなずれ
const crack=(k,i,u)=>{const s=smooth(seg(u,0,.12))*(1-seg(u,.3,.5));return [(k.rnd(i+.11)-.5)*.05*s,(k.rnd(i+.13)-.5)*.05*s,-k.h*.012*k.rnd(i+.17)*s]};
const flash=u=>smooth(seg(u,0,.05))*(1-.85*smooth(seg(u,.2,.75)));
// 破片を1枚動かす。後ろのBは1枚の面で済ませる
function shard(k,poly,m,d,o){
 // 傾いた破片が後ろのBにめり込まないよう、いちばん奥の角が壁より手前に来るまで押し出す
 const free=u=>{const q=m(u);if(u<=0)return q;const z=Math.max(...poly.map(v=>apply(q,v[0],v[1])[2]))+d*Math.abs(q.r[8])*smooth(seg(u,.2,.5));return z>0?mul(move(0,0,-z),q):q};
 k.slab(poly,free,{d,back:'side',vis:u=>u<1,glow:flash,...o});
}
// 衝撃の起きる点。自分で置いた点があればそれを使い、なければ横長の建物では数か所に分ける
function impacts(k,n,snap){
 if(k.S.points?.length)return k.S.points.map((p,i)=>({x:p.x*k.b.W,y:p.y*k.b.H,at:i,i}));
 return Array.from({length:n},(_,i)=>{
  let x=k.wall.x0+k.w*(i+.2+.6*k.rnd(i+900))/n,y=k.wall.y0+k.h*(.25+.5*k.rnd(i+920));
  if(snap&&k.b.windows.length){const c=k.b.windows.map(r=>[(r.x0+r.x1)/2,(r.y0+r.y1)/2]).filter(c=>c[0]>=k.wall.x0+k.w*i/n&&c[0]<=k.wall.x0+k.w*(i+1)/n);if(c.length)[x,y]=c[Math.floor(k.rnd(i+940)*c.length)]}
  return {x,y,at:k.rnd(i+960)};
 }).sort((a,b)=>a.at-b.at).map((p,i)=>({...p,i}));
}
const nearest=(list,x,y)=>list.reduce((a,p)=>{const d=Math.hypot(p.x-x,p.y-y);return d<a.d?{p,d}:a},{d:Infinity});
// 「中心から」「外側から」は、画面の中心ではなく衝撃の点を基準にする
const shock=(k,hit,wait)=>{const v=hit.d+hit.p.i*wait;return k.S.order==='center'?{raw:v}:k.S.order==='edges'?{raw:-v}:{}};
// 衝撃点の周りほど細かく、放射状に割る点の置き方
function radial(k,pts,fine){
 const sites=[];
 pts.forEach((p,j)=>{
  let q=k.h*.045/fine;const grow=1+.42/fine;
  for(let ring=0;q<k.w*1.2&&ring<60;ring++,q*=grow){const n=Math.round((9+Math.min(ring,5)*2.2)*fine),o=k.rnd(j*31+ring+700)*TAU;for(let i=0;i<n;i++){const id=j*5000+ring*97+i+1000,a=o+TAU*(i+(k.rnd(id)-.5)*.75)/n,d=q*(1+(k.rnd(id+.5)-.5)*.34),x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;if(nearest(pts,x,y).p===p)sites.push({x,y})}}
 });
 return sites;
}
const longAxis=p=>{const b=box(p);return b.x1-b.x0>b.y1-b.y0?'x':'y'};
const wild=(k,i)=>{const a=k.rnd(i)*TAU,z=k.rnd(i+.37)*2-1,q=Math.sqrt(1-z*z);return [q*Math.cos(a),q*Math.sin(a),z]};
// 観音開き。扉が奥へ開き、Bが奥からせり出して面になる
function doors(k,r,ax,o={}){
 const {E,face}=k,v=ax==='y',half=(v?r.x1-r.x0:r.y1-r.y0)/2,cut=Math.round(v?r.x0+half:r.y0+half),pos=[(r.x0+r.x1)/2,(r.y0+r.y1)/2],far=Math.max(k.Z,half*1.15);
 const open=u=>PI/2*E(seg(u,0,.6)),leaves=v?[[rect(r.x0,r.y0,cut,r.y1),[r.x0,0,0],-1],[rect(cut,r.y0,r.x1,r.y1),[r.x1,0,0],1]]:[[rect(r.x0,r.y0,r.x1,cut),[0,r.y0,0],1],[rect(r.x0,cut,r.x1,r.y1),[0,r.y1,0],-1]];
 for(const [p,c,s] of leaves)k.slab(p,u=>about(c,ax,s*open(u)),{back:'side',d:Math.min(k.th,half*.2),vis:u=>u<1,...o,pos});
 k.add({pos,faces:[face('B',rect(r.x0,r.y0,r.x1,r.y1),ID,{bias:1})],m:u=>move(0,0,far*(1-E(seg(u,.3,1)))),dim:u=>smooth(seg(u,.15,.75)),vis:u=>u>.1,...o});
}

// [名前, 分類, おすすめ設定, 作り方, 分け方を変えられるか, 説明]
const T=(name,group,look,make,note,div=false)=>({name,group,look,make,note,div});
const P=(name,look,note)=>({...T(name,'破壊（物理）',{order:'center',stagger:.6,...look},k=>demolish(k,{shards,rect,mid,radial,impacts,orderKey}),note),physics:true,points:true});
export const TRANSITIONS={
 // ---- 回す ----
 flip:T('パネル反転','回す',{order:'ltr',stagger:.6},k=>{for(const p of k.div('bay'))k.flip(p,k.axis('y'))},'窓ごとの区画が、厚みのある板として裏返ります。',true),
 cube:T('キューブ回転','回す',{order:'diag',stagger:.55},k=>{for(const p of k.div('bay'))k.prism(box(p),{ax:k.axis('y')})},'区画がひとつずつ立方体になって回り、隣の面にBが現れます。',true),
 trivision:T('三角柱（トライビジョン）','回す',{order:'ltr',stagger:.6},k=>{for(const p of k.slats(true,k.h/7))k.prism(box(p),{ax:'y',n:3,srcs:['A','B','A']})},'広告塔のように、縦の三角柱がいっせいに回ります。'),
 louver:T('ルーバー','回す',{order:'ttb',stagger:.5},k=>{for(const p of k.slats(false,k.h/12))k.flip(p,'x')},'横長の羽根板が、ブラインドのように回ります。'),
 ripple:T('波紋タイル','回す',{order:'center',stagger:.75},k=>{for(const p of k.div('tile'))k.flip(p,k.axis('y'),{extra:u=>move(0,0,-k.Z*.35*Math.sin(PI*u))})},'タイルが浮き上がりながら裏返り、波のように広がります。',true),
 diamond:T('ダイヤ反転','回す',{order:'diag',stagger:.7},k=>{
  for(const p of k.b.bays.flatMap(q=>k.splitRect(q,k.unit*1.5))){const r=box(p),c=mid(p);p.forEach((a,i)=>{const n=p[(i+1)%4];k.flip([a,n,c],i%2?'x':'y',{d:k.th*.5})})}
 },'三角形のかけらが、宝石のカットのように順に裏返ります。'),
 splitflap:T('反転フラップ（案内板）','回す',{order:'random',stagger:.7},k=>{
  for(const p of k.div('tile')){
   const r=box(p),y=Math.round((r.y0+r.y1)/2),up=rect(r.x0,r.y0,r.x1,y),low=rect(r.x0,y,r.x1,r.y1),pos=mid(p),[a,z]=k.sgn>0?[up,low]:[low,up];
   k.still('B',a,pos);k.still('A',z,pos);k.slab(a,u=>about([0,y,0],'x',k.sgn*PI*k.E(u)),{d:0,pos});
  }
 },'空港の案内板のように、上半分がパタンと倒れて絵が変わります。',true),
 floorRoll:T('フロア回転','回す',{order:'ttb',stagger:.45},k=>{k.div('row').forEach((p,i)=>k.prism(box(p),{ax:k.axis('x'),dir:i%2?-k.sgn:k.sgn}))},'階ごとに長い角柱になり、互い違いに回ります。',true),
 pillar:T('六角柱スピン','回す',{order:'center',stagger:.5},k=>{for(const p of k.slats(true,k.h/3))k.prism(box(p),{ax:'y',n:6,srcs:['A','B','A','B','A','B'],end:3})},'縦の六角柱が、面を見せながら半回転します。'),
 giant:T('建物まるごと回転','回す',{order:'ltr',stagger:0},k=>k.prism(k.wall,{ax:k.axis(k.wide?'x':'y')}),'壁全体が巨大な箱になって回り、次の面が現れます。'),
 gyro:T('多重フレーム回転','回す',{order:'center',stagger:.5},k=>{
  const all=k.rings();all.forEach((ps,i)=>{const ax=k.axis(k.wide?'x':i%2?'x':'y'),dir=(i%2?-1:1)*k.sgn,c=[k.cx,k.cy,k.th/2];for(const p of ps)k.slab(p,u=>about(c,ax,dir*k.full*k.E(u)),{edges:ps.length>1?[0,2]:null,raw:k.ringKey(i,all.length)})});
 },'入れ子になった四角い枠が、ジャイロのように逆向きに回ります。'),
 twistTower:T('ツイスト（横板）','回す',{order:'ttb',stagger:.6},k=>{for(const p of k.slats(false,k.h/14)){const y=mid(p)[1];k.slab(p,u=>chain(move(0,0,k.w*.22*Math.sin(PI*k.E(u))),about([k.cx,y,k.th/2],'y',k.sgn*k.full*k.E(u))))}},'横に切った壁が、建物の中心を軸にねじれながら回ります。'),
 twistRibbon:T('ツイスト（縦板）','回す',{order:'ltr',stagger:.75},k=>{for(const p of k.slats(true,k.h/9)){const x=mid(p)[0];k.slab(p,u=>about([x,k.cy,k.th/2],'x',k.sgn*k.full*k.E(u)))}},'縦に切った壁が、リボンのようにねじれて裏返ります。横長の建物向きです。'),
 skyline:T('スカイライン','回す',{order:'random',stagger:.5},k=>{k.div('tile').forEach((p,i)=>{const z=k.Z*(.25+k.rnd(i)*.85);k.prism(box(p),{ax:k.axis('y'),ang:u=>k.E(seg(u,.22,.78)),extra:u=>move(0,0,-z*k.bell(u,.4,.6))})})},'ブロックがビル群のように違う高さで飛び出し、回ってから戻ります。',true),
 // ---- 開く・奥行き ----
 doors:T('観音開き','開く・奥行き',{order:'center',stagger:.5},k=>{for(const p of k.div('bay'))doors(k,box(p),k.axis('y'))},'区画ごとの扉が奥へ開き、Bが奥からせり出します。',true),
 grandDoor:T('大扉','開く・奥行き',{order:'ltr',stagger:0,dur:4},k=>doors(k,k.wall,k.axis('y')),'建物全体が1組の扉になって開きます。'),
 accordion:T('じゃばら','開く・奥行き',{order:'ttb',stagger:.35},k=>{
  k.div('row').forEach((p,row)=>{
   const r=box(p),W=r.x1-r.x0,n=Math.max(4,Math.round(W/(k.h/4)*k.S.density/2)*2),X=steps(r.x0,r.x1,n),left=(row%2===0)===(k.sgn>0),pos=mid(p),th=u=>1.49*k.E(seg(u,0,.8));
   k.still('B',p,pos);
   for(let i=0;i<n;i++){
    const j=left?i:n-1-i,hinge=left?X[i]:X[i+1],d=left?1:-1,s=j%2?-1:1;
    k.slab(rect(X[i],r.y0,X[i+1],r.y1),u=>{
     const t=th(u),off=(W*Math.cos(t)+W/n)*k.E(seg(u,.45,1)),along=Math.abs(hinge-(left?r.x0:r.x1))*Math.cos(t),x=(left?r.x0+along-off:r.x1-along+off);
     return chain(move(x,0,j%2?-(X[i+1]-X[i])*Math.sin(t):0),spin('y',d*s*t),move(-hinge,0,0));
    },{d:0,back:'side',pos,vis:u=>u<1});
   }
  });
 },'壁がじゃばらに折りたたまれ、後ろからBが現れます。',true),
 sink:T('沈んで反転','開く・奥行き',{order:'check',stagger:.45},k=>{for(const p of k.div('bay')){const c=mid(p),ax=k.axis('x');k.slab(p,u=>chain(move(0,0,k.Z*1.4*k.bell(u)),about([c[0],c[1],k.th/2],ax,k.sgn*k.full*k.E(seg(u,.2,.8)))))}},'区画が壁の奥へ沈み、暗がりで裏返って戻ります。',true),
 popout:T('飛び出して反転','開く・奥行き',{order:'random',stagger:.6},k=>{for(const p of k.div('part')){const c=mid(p),ax=k.axis('y');k.slab(p,u=>{const z=k.bell(u);return chain(move(0,0,-k.Z*.8*z),about([c[0],c[1],0],'x',.35*z),about([c[0],c[1],k.th/2],ax,k.sgn*k.full*k.E(seg(u,.2,.8))))})}},'窓と壁が手前に飛び出し、傾きながら裏返って収まります。',true),
 tunnel:T('奥行きトンネル','開く・奥行き',{order:'center',stagger:.6},k=>{const all=k.rings();all.forEach((ps,i)=>{for(const p of ps)k.dive(p,k.Z*3,{raw:k.ringKey(i,all.length)})})},'壁が中心から階段状に沈んでトンネルになり、Bが奥から戻ります。'),
 elevator:T('柱スライド','開く・奥行き',{order:'ltr',stagger:.35},k=>{k.div('col').forEach((p,i)=>{const dir=(i%2?1:-1)*k.sgn,z=i%2?k.Z*.5:-k.Z*.3,pre=move(0,-dir*k.h,0);k.add({pos:mid(p),m:u=>move(0,dir*k.h*k.E(seg(u,.12,.88)),z*k.bell(u,.25,.75)),faces:[k.face('A',p),...k.sides(p,k.th*2),k.face('B',p,pre),...k.sides(p,k.th*2,pre)]})})},'縦の柱が前後にずれ、エレベーターのように上下へ入れ替わります。'),
 floorSlide:T('フロアスライド','開く・奥行き',{order:'ttb',stagger:.35},k=>{k.div('row').forEach((p,i)=>{const dir=(i%2?1:-1)*k.sgn,z=i%2?k.Z*.5:-k.Z*.3,pre=move(-dir*k.w,0,0);k.add({pos:mid(p),m:u=>move(dir*k.w*k.E(seg(u,.12,.88)),0,z*k.bell(u,.25,.75)),faces:[k.face('A',p),...k.sides(p,k.th*2),k.face('B',p,pre),...k.sides(p,k.th*2,pre)]})})},'階ごとに前後へずれ、引き出しのように左右へ入れ替わります。'),
 // ---- 崩す・組む ----
 collapse:T('壁の崩落','崩す・組む',{order:'random',stagger:.6,dur:3.5},k=>{
  k.div('tile').forEach((p,i)=>{const c=mid(p),ax=wild(k,i),a=(k.rnd(i+.5)-.5)*TAU*(1+k.S.turns);k.still('B',p);k.slab(p,u=>chain(move((k.rnd(i+.2)-.5)*k.h*.3*u,k.h*1.4*u*u,-k.Z*(.3+.7*k.rnd(i+.7))*Math.sin(u*PI/2)),about([c[0],c[1],k.th/2],[ax[0],ax[1]*.4,ax[2]*.4].map((v,_,q)=>v/Math.hypot(...q)),a*u*(.4+u))),{back:'side',vis:u=>u<1})});
 },'壁がはがれて崩れ落ち、下からBが現れます。',true),
 assemble:T('ブロック積み上げ','崩す・組む',{order:'btt',stagger:.75,dur:3.5},k=>{
  k.div('tile').forEach((p,i)=>{const c=mid(p),ax=wild(k,i),a=(k.rnd(i+.5)-.5)*TAU;k.still('A',p);k.add({pos:c,vis:u=>u>0,m:u=>{const v=1-u,f=1-bounce(u);return chain(move(0,-k.h*1.4*f,-k.Z*.4*v*v),about([c[0],c[1],k.th/2],ax,a*v*v*v))},faces:[k.face('B',p),...k.sides(p,k.th)]})});
 },'Bのブロックが上から降ってきて、下から積み上がります。',true),
 suction:T('吸い込み','崩す・組む',{order:'center',stagger:.6,dur:4},k=>{
  const go=(p,i,v)=>{const c=mid(p),q=v*v*v;return chain(move(0,0,k.w*1.6*q),about([k.cx,k.cy,0],'z',k.sgn*PI*(.9+k.S.turns)*q),move((k.cx-c[0])*.92*q,(k.cy-c[1])*.92*q,0),about([c[0],c[1],k.th/2],wild(k,i),PI*2*q))};
  k.div('tile').forEach((p,i)=>{
   k.slab(p,u=>go(p,i,u),{back:'side',span:[0,.62],g:'a',vis:u=>u<1,dim:u=>1-smooth(seg(u,.6,1))});
   k.add({pos:mid(p),g:'b',span:[.38,1],vis:u=>u>0,dim:u=>smooth(seg(u,0,.4)),m:u=>go(p,i+500,1-k.E(u)),faces:[k.face('B',p),...k.sides(p,k.th)]});
  });
 },'壁が渦を巻いて建物の奥へ吸い込まれ、Bが噴き出して組み上がります。',true),
 rebuild:T('空中分解リビルド','崩す・組む',{order:'center',stagger:.35,dur:4},k=>{
  k.div('part').forEach((p,i)=>{const c=mid(p),ax=wild(k,i),o=[(c[0]-k.cx)*.22+(k.rnd(i)-.5)*k.h*.25,(c[1]-k.cy)*.45+(k.rnd(i+.3)-.5)*k.h*.25,-k.Z*(.2+k.rnd(i+.6)*1.1)],a=(k.rnd(i+.9)-.5)*PI*1.3;k.slab(p,u=>{const z=k.bell(u,.38,.62);return chain(move(o[0]*z,o[1]*z,o[2]*z),about([c[0],c[1],k.th/2],ax,a*Math.sin(PI*u)),about([c[0],c[1],k.th/2],longAxis(p),k.sgn*k.full*k.E(seg(u,.2,.8))))})});
 },'窓と壁がばらばらに宙へ浮き、裏返りながらBとして組み直されます。',true),
 // ---- 破壊 ----
 shatter:T('ガラス粉砕','破壊',{order:'center',stagger:.4,dur:3.5},k=>{
  const pts=impacts(k,Math.max(1,Math.round(k.w/k.h/1.7))),sites=radial(k,pts,Math.min(1.6,k.S.density));
  k.still('B',k.bayRect(k.wall),null,{g:'back'});
  shards(k,sites).forEach(({poly,site},i)=>{
   const c=mid(poly),hit=nearest(pts,site.x,site.y),dx=(c[0]-hit.p.x)/(hit.d+k.h*.1),dy=(c[1]-hit.p.y)/(hit.d+k.h*.1),power=1/(1+hit.d/k.h*1.6),ax=wild(k,i+.21),a=(k.rnd(i+.23)-.5)*TAU*(1.1+power+k.S.turns),d=k.th*.35;
   shard(k,poly,u=>{const q=crack(k,i,u),v=seg(u,.2,1);return chain(move(dx*k.h*(.15+.6*power)*v,dy*k.h*(.1+.35*power)*v+k.h*1.75*v*v,q[2]-k.Z*(.35+1.5*power+.5*k.rnd(i+.29))*(1-(1-v)*(1-v))),about([c[0],c[1],d/2],'x',q[0]),about([c[0],c[1],d/2],'y',q[1]),about([c[0],c[1],d/2],ax,a*v))},d,shock(k,hit,k.h*.9));
  });
 },'衝撃点から放射状にひびが走り、壁がガラスのように砕けて飛び散ります。'),
 blast:T('爆破','破壊',{order:'center',stagger:.45,dur:3.5},k=>{
  // 窓のいくつかを爆発点にして、内側から吹き飛ばす
  const pts=impacts(k,Math.max(1,Math.round(k.w/k.h)),true),sites=[],s=k.h/6.2/k.S.density,nx=Math.ceil(k.w/s),ny=Math.ceil(k.h/s);
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const id=y*nx+x+2000,X=k.wall.x0+(x+.5+(k.rnd(id)-.5)*.95)*k.w/nx,Y=k.wall.y0+(y+.5+(k.rnd(id+.5)-.5)*.95)*k.h/ny,hit=nearest(pts,X,Y),close=hit.d<k.h*.3;
   if(!close&&k.rnd(id+.7)<.3)continue; // 遠いところは大きな塊を混ぜる
   sites.push({x:X,y:Y});if(close)for(let e=0;e<2;e++)sites.push({x:X+(k.rnd(id+.1+e*.03)-.5)*s*1.1,y:Y+(k.rnd(id+.2+e*.03)-.5)*s*1.1});
  }
  k.still('B',k.bayRect(k.wall),null,{g:'back'});
  shards(k,sites).forEach(({poly},i)=>{
   const c=mid(poly),hit=nearest(pts,c[0],c[1]),L=hit.d+k.h*.06,dx=(c[0]-hit.p.x)/L,dy=(c[1]-hit.p.y)/L,power=Math.exp(-hit.d/k.h*1.5)*(.7+.6*k.rnd(i+.31)),ax=wild(k,i+.33),a=(k.rnd(i+.37)-.5)*TAU*(1.6+2*power+k.S.turns),d=k.th*(.8+1.2*k.rnd(i+.39)),up=k.h*(.15+.75*power);
   shard(k,poly,u=>{const q=crack(k,i,u),v=seg(u,.1,1),out=1-(1-v)**2.6;return chain(move(dx*k.h*(.25+1.15*power)*out,dy*k.h*.55*power*out-up*v+(k.h*1.7+up)*v*v,q[2]-k.Z*(.3+2.1*power)*out),about([c[0],c[1],d/2],ax,a*(.35*out+.65*v)))},d,{...shock(k,hit,k.h*.55),glow:u=>smooth(seg(u,0,.04))*(1-smooth(seg(u,.12,.8)))});
  });
 },'窓の内側から次々に爆発し、分厚い破片が手前へ吹き飛びます。'),
 crumble:T('亀裂崩壊','破壊',{order:'btt',stagger:.6,dur:4.5},k=>{
  // 大きな塊に割れて傾き、落ちながらさらに細かく砕ける
  const s=k.h/6.5/k.S.density,nx=Math.ceil(k.w/s),ny=Math.ceil(k.h/s),sites=[],Nx=Math.max(3,Math.round(k.w/k.h*2.1)),Ny=3,big=[];
  for(let y=0;y<Ny;y++)for(let x=0;x<Nx;x++){const id=y*Nx+x+3000;big.push({x:k.wall.x0+(x+.5+(k.rnd(id)-.5)*.9)*k.w/Nx,y:k.wall.y0+(y+.5+(k.rnd(id+.5)-.5)*.9)*k.h/Ny,id})}
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const id=y*nx+x+4000;if(k.rnd(id+.7)<.12)continue;sites.push({x:k.wall.x0+(x+.5+(k.rnd(id)-.5)*.98)*k.w/nx,y:k.wall.y0+(y+.5+(k.rnd(id+.5)-.5)*.98)*k.h/ny})}
  k.still('B',k.bayRect(k.wall),null,{g:'back'});
  shards(k,sites).forEach(({poly,site},i)=>{
   const c=mid(poly),p=nearest(big,site.x,site.y).p,lean=(k.rnd(p.id+.2)-.5)*1.1,tip=.35+.7*k.rnd(p.id+.3),side=(k.rnd(p.id+.4)-.5)*k.h*.35,ax=wild(k,i+.41),a=(k.rnd(i+.43)-.5)*TAU*(1.2+k.S.turns),d=k.th*(1.4+.8*k.rnd(i+.47)),far=.25+.5*k.rnd(i+.49);
   // 同じ塊の破片は、割れるまで一緒に動く
   shard(k,poly,u=>{const q=crack(k,i,u),v=seg(u,.18,1),t=seg(u,.42,1);return chain(move(side*v*v+(c[0]-p.x)*far*t,k.h*(.05*smooth(seg(u,.1,.2))+1.75*v*v*(.55+.45*v)),q[2]*.6-k.Z*(.55*v+far*.7*t)),about([p.x,p.y,0],'z',lean*v*v),about([p.x,p.y,0],'x',tip*v*v),about([c[0],c[1],d/2],ax,a*t*t))},d,{pos:[p.x,p.y]});
  });
 },'壁に亀裂が走り、大きな塊が傾いて落ちながら、さらに細かく砕けます。'),
 // ---- 破壊（物理） ---- 動きの違いは設定だけで作る
 strike:P('衝撃で崩れ落ちる',{dur:4.5,frag:'rock',crack:.2,power:.7,gravity:1,floor:.04},'衝撃点から亀裂が広がり、壁が割れて落ち、床ではねます。'),
 blowout:P('爆風で飛び散る',{dur:4,stagger:.35,frag:'glass',crack:.1,power:1.5,gravity:.7,air:.35,spin:1.3,slow:.6},'衝撃点から破片が手前へ吹き飛び、途中でスローになります。'),
 rubble:P('レンガの山',{dur:5,stagger:.8,order:'ttb',frag:'brick',crack:.12,power:.25,gravity:1.2,bounce:.25,floor:.06,spin:.5},'レンガの壁が上から崩れ、ぶつかり合いながら下に積もります。'),
 weightless:P('無重力で漂って組み直る',{dur:6,stagger:.5,frag:'window',mode:'both',crack:.1,power:.35,gravity:0,air:.3,drift:.35,spin:.35},'窓と壁の破片がふわりと宙に浮き、裏返りながらBに組み直されます。'),
 ascend:P('空へ舞い上がる',{dur:5,stagger:.8,order:'btt',frag:'splinter',crack:.12,power:.3,gravity:-.7,drift:.5,air:.2,spin:.6},'縦に割れた破片が、風に揺れながら空へ昇ります。'),
 rewind:P('逆再生で組み上がる',{dur:5,stagger:.6,frag:'rock',mode:'build',crack:.18,power:1,gravity:1,floor:.04},'落ちていた破片が逆再生で舞い戻り、亀裂が閉じてBの壁になります。'),
 // ---- 窓と線 ----
 windowGate:T('窓から広がる','窓と線',{order:'center',stagger:.55,dur:4},k=>{
  const {b}=k;b.windows.forEach((r,i)=>{for(const p of k.panes(i)){const q=box(p),v=k.wall.y1-k.wall.y0;k.slab(p,u=>about([q.x0,0,0],'y',-PI/2*k.E(seg(u,0,.6))),{d:0,back:'side',pos:mid(p),span:[0,.55],g:'w',vis:u=>u<1});k.add({pos:mid(p),span:[0,.55],g:'w',faces:[k.face('B',p,ID,{bias:1})],m:u=>move(0,0,Math.max(v*.25,(q.x1-q.x0)*1.1)*(1-k.E(seg(u,.3,1)))),dim:u=>smooth(seg(u,.1,.6)),vis:u=>u>.05})}});
  const near=c=>Math.min(k.w,...b.windows.map(r=>Math.hypot(Math.max(r.x0-c[0],0,c[0]-r.x1),Math.max(r.y0-c[1],0,c[1]-r.y1))));
  // 区画に窓が複数あるときは、窓を避けて壁を作れないので区画ごと裏返す
  for(const q of b.bays){const list=k.one(q)?k.around(q,k.inner(q,b.windows)).flatMap(p=>k.splitRect(box(p),k.unit)):[k.bayRect(q)];for(const p of list)k.flip(p,k.axis(longAxis(p)),{span:b.windows.length?[.35,1]:[0,1],g:'t',raw:near(mid(p))})}
 },'窓枠が1枚ずつ開いて光が漏れ、窓の周りから壁へBが広がります。'),
 paneSpin:T('窓枠スピン','窓と線',{order:'ltr',stagger:.65,dur:3.5},k=>{
  const {b}=k;for(const q of b.bays){
   if(!k.one(q)){k.flip(k.bayRect(q),k.axis('y'));continue}
   const r=k.inner(q,b.windows),cutsX=[r.x0,...b.panes[q.win[0]].filter(x=>x>r.x0&&x<r.x1),r.x1];
   for(let i=1;i<cutsX.length;i++)k.flip(rect(cutsX[i-1],r.y0,cutsX[i],r.y1),k.axis('y'),{ang:k.full+TAU,span:[0,.8],g:'w'});
   for(const p of k.around(q,r))k.flip(p,longAxis(p),{span:[.3,1],g:'t',pos:mid(k.bayRect(q))});
  }
 },'Lineで区切った窓枠が1枚ずつくるくる回り、周りの壁が続きます。'),
 windowBox:T('窓ボックス','窓と線',{order:'diag',stagger:.55,dur:3.5},k=>{
  const {b}=k;for(const q of b.bays){
   if(!k.one(q)){k.prism(q,{ax:k.axis('x')});continue}
   const r=k.inner(q,b.units),pos=mid(k.bayRect(q)),z=k.Z*.75;
   k.prism(r,{ax:k.axis('x'),pos,extra:u=>move(0,0,-z*k.bell(u)),ang:u=>k.E(seg(u,.25,.75))});
   for(const p of k.around(q,r))k.dive(p,k.Z*1.2,{pos});
  }
 },'窓と庇が箱になって飛び出し、回って戻ります。壁は奥へ沈んで入れ替わります。'),
 wireframe:T('ワイヤーフレーム回転','窓と線',{order:'ltr',stagger:0,dur:5},k=>{
  const {b}=k,ax=k.axis(k.wide?'x':'y'),D=k.h*.45,c=[k.cx,k.cy,D/2],faces=[];
  for(const [i,q] of b.bays.entries()){
   const p=k.bayRect(q);faces.push(k.face('A',p,ID,{on:u=>u<.2}),k.face('B',p,ID,{on:u=>u>.8}));
   faces.push(k.face('wire',p),k.face('wire',p,move(0,0,D),{tex:false}),...k.sides(p,D,ID,null,'wire'));
   if(k.one(q)){const r=k.bayRect(k.inner(q,b.units)),z=D*(.3+.4*k.rnd(i));faces.push(...k.sides(r,z,ID,null,'wire'),k.face('wire',r,move(0,0,z)))}
  }
  k.add({pos:[k.cx,k.cy],faces,m:u=>about(c,ax,k.sgn*TAU*(1+k.S.turns)*k.E(seg(u,.1,.9))),dim:u=>u<.5?1-smooth(seg(u,.02,.2)):smooth(seg(u,.8,.98)),glow:u=>smooth(seg(u,0,.15))*(1-smooth(seg(u,.85,1)))});
 },'建物が光の線だけの立体になって1回転し、Bとして実体に戻ります。')
};

const orderKey=(S,x,y,aspect)=>{ // x,yは壁の中の位置（0〜1）
 const dx=(x-.5)*aspect,dy=y-.5,r=Math.hypot(dx,dy);
 switch(S.order){case 'ltr':return x;case 'rtl':return 1-x;case 'ttb':return y;case 'btt':return 1-y+x*.02;case 'center':return r;case 'edges':return -r;case 'diag':return x*aspect+y;case 'spiral':return Math.floor(r*4)+(Math.atan2(dy,dx)+PI)/TAU;case 'check':return null;default:{const v=Math.sin(x*311.7+y*913.3+S.seed*1.13)*43758.5453;return v-Math.floor(v)}}
};
for(const id of ['shatter','blast'])TRANSITIONS[id].points=true; // 衝撃点を置けるタイプ
export function buildScene(id,b,S){
 const def=TRANSITIONS[id],k=kit(b,S,def);def.make(k);
 const xs=[...new Set(k.parts.map(p=>Math.round(p.pos[0]/8)))].sort((a,c)=>a-c),ys=[...new Set(k.parts.map(p=>Math.round(p.pos[1]/8)))].sort((a,c)=>a-c),range=new Map;
 for(const p of k.parts){
  p.key=p.raw??orderKey(S,(p.pos[0]-b.wall.x0)/k.w,(p.pos[1]-b.wall.y0)/k.h,k.w/k.h)??((xs.indexOf(Math.round(p.pos[0]/8))+ys.indexOf(Math.round(p.pos[1]/8)))%2);
  const g=p.g||'',r=range.get(g)||[Infinity,-Infinity];r[0]=Math.min(r[0],p.key);r[1]=Math.max(r[1],p.key);range.set(g,r);
 }
 for(const p of k.parts){const [a,z]=range.get(p.g||'');p.key=z-a>1e-6?(p.key-a)/(z-a):0}
 return {id,parts:k.parts,crack:k.crack};
}
// 進み具合T（0〜1）のときの、すべての面の位置
export function evaluate(scene,S,T,visit){
 const len=1-S.stagger*.85;
 for(const p of scene.parts){
  const [t0,t1]=p.span||[0,1],t=(T-t0)/(t1-t0),u=p.abs?clamp(T):clamp((t-p.key*(1-len))/len);
  if(p.vis&&!p.vis(u))continue;
  const m=p.m(u),dim=p.dim?p.dim(u):1,glow=p.still?0:p.glow?p.glow(u):Math.pow(Math.max(0,Math.sin(PI*u)),.7);
  // 動いていない板の側面は隣の板に隠れるので描かない
  const rest=p.rest?p.rest(u):u<=0||u>=1;
  for(const f of p.faces){if((rest&&f.src==='side')||(f.on&&!f.on(u)))continue;visit(f,f.pre===ID?m:mul(m,f.pre),dim,glow,p.key)}
 }
}
