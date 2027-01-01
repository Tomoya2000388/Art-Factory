// 作図のロゼット：コンパスの円弧と直線だけの作図を、回転・反転・平行移動して紋様にする
export default ({TAU,PI,clamp,rad,deg,num,css,glow,blend,easeOut,mod})=>{
 const len=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 const cross2=(P,Q,r)=>{const d=len(P,Q);if(!d||r*2<d)return null;const h=Math.sqrt(r*r-d*d/4),m=[(P[0]+Q[0])/2,(P[1]+Q[1])/2],u=[(Q[0]-P[0])/d,(Q[1]-P[1])/d];return[[m[0]-u[1]*h,m[1]+u[0]*h],[m[0]+u[1]*h,m[1]-u[0]*h]]};
 // 作図の手順。c＝円 [x,y,r]、s＝線分 [x1,y1,x2,y2]。step は何番目の手順か
 function construct(p){const [A,B,C]=p.pts,o=[],pt={A,B};const rs=Array.from({length:p.rings},(_,i)=>i);
  if(p.kind==='bisect'){const d=len(A,B);o.push({t:'s',v:[...A,...B],step:1});for(const i of rs){const r=d*(p.r+i*.11);o.push({t:'c',v:[...A,r],step:2,i},{t:'c',v:[...B,r],step:2,i})}const X=cross2(A,B,d*(p.r+(p.rings-1)*.11)),Y=cross2(A,B,d*p.r);if(X)o.push({t:'s',v:[...X[0],...X[1]],step:3,hot:true});if(Y){pt.P=Y[0];pt.Q=Y[1]}}
  else if(p.kind==='angle'){pt.C=C;const a1=Math.atan2(B[1]-A[1],B[0]-A[0]),a2=Math.atan2(C[1]-A[1],C[0]-A[0]),s=Math.min(len(A,B),len(A,C))*.62,U=[A[0]+Math.cos(a1)*s,A[1]+Math.sin(a1)*s],V=[A[0]+Math.cos(a2)*s,A[1]+Math.sin(a2)*s];o.push({t:'s',v:[...A,...B],step:1},{t:'s',v:[...A,...C],step:1},{t:'c',v:[...A,s],step:2});const d=len(U,V);for(const i of rs){const r=Math.max(d*.52,s*p.r)+i*.045;o.push({t:'c',v:[...U,r],step:3,i},{t:'c',v:[...V,r],step:3,i})}const X=cross2(U,V,Math.max(d*.52,s*p.r)+(p.rings-1)*.045);if(X){const far=len(X[0],A)>len(X[1],A)?X[0]:X[1];o.push({t:'s',v:[...A,...far],step:4,hot:true});pt.R=far}pt.U=U;pt.V=V}
  else{const d=len(A,B);o.push({t:'s',v:[...A,...B],step:1});for(const i of rs){const r=d*(1+(i-(p.rings-1))*.09);o.push({t:'c',v:[...A,r],step:2,i},{t:'c',v:[...B,r],step:2,i})}const X=cross2(A,B,d);pt.P=X[0];o.push({t:'s',v:[...A,...X[0]],step:3,hot:true},{t:'s',v:[...B,...X[0]],step:3,hot:true})}
  return{o,pt}}
 const clean=v=>Array.isArray(v)&&v.length===3&&v.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))?v.map(q=>q.map(n=>+clamp(n,-1.6,1.6).toFixed(3))):undefined;
 return {
 hint:'点をひっぱると、作図といっしょに紋様が変わります',colors:['#ffe3a8','#ffb86b','#ff7fa8','#9d8bff','#62d6ff'],glow:.6,still:11,
 params:[
  {k:'kind',ja:'作図',type:'pick',opts:[['bisect','垂直二等分線'],['angle','角の二等分線'],['tri','正三角形']],v:'bisect',main:true},
  {k:'n',ja:'回転してならべる数',min:1,max:36,v:12,main:true,nice:[5,24]},
  {k:'flip',ja:'裏返しも重ねる',type:'toggle',v:true,main:true},
  {k:'move',ja:'平行移動の長さ',min:0,max:1,step:.01,v:0,main:true,nice:[0,.4]},
  {k:'r',ja:'コンパスの開き',min:.52,max:1.4,step:.01,v:.7,main:true,if:p=>p.kind!=='tri',nice:[.55,1.1]},
  {k:'rings',ja:'重ねる円の数',min:1,max:7,v:4,nice:[2,6],main:true},
  {k:'step',ja:'作図の手順',type:'pick',opts:[[0,'ぜんぶ'],[1,'1'],[2,'2まで'],[3,'3まで'],[4,'4まで']],v:0,learn:true,fixed:true},
  {k:'pts',ja:'点',type:'data',v:[[.16,-.2],[.56,.1],[.1,.5]],clean},
 ],
 presets:[
  {ja:'レースの窓',p:{kind:'tri',n:18,rings:3,pts:[[.1,0],[.5,.14],[.1,.5]]},colors:['#ffffff','#cfe4f2','#9fd0ff','#8a6bff','#ff8fd8']},
  {ja:'ひらく扇',p:{kind:'angle',n:16,rings:4,r:.8,flip:true,pts:[[.12,0],[.72,-.16],[.5,.42]]},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'六つの輪',p:{kind:'bisect',n:6,rings:6,r:.6,flip:true,pts:[[.1,.05],[.52,-.2],[.1,.5]]},colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a']},
  {ja:'うろこ',p:{kind:'bisect',n:24,rings:3,r:.55,flip:false,move:.22,pts:[[.1,-.1],[.4,.16],[.1,.5]]},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']}],
 create(a){let grow=0;const put=(i,x,y)=>{const v=a.p.pts.map(q=>[...q]);v[i]=[x,y];if(len(v[0],v[1])<.08||a.p.kind==='angle'&&(len(v[0],v[2])<.08||Math.abs(Math.sin(Math.atan2(v[1][1]-v[0][1],v[1][0]-v[0][0])-Math.atan2(v[2][1]-v[0][1],v[2][0]-v[0][0])))<.06))return;a.set('pts',v)};
  return {
  replay(){grow=0},step(dt){grow+=dt},
  handles(){return a.p.pts.slice(0,a.p.kind==='angle'?3:2).map(([x,y],i)=>({id:i,x,y,move:(X,Y)=>put(i,X,Y)}))},
  draw(g,t){const p={...a.p,r:a.e.r},{o}=construct(p),n=p.n,q=grow/7;g.globalCompositeOperation='lighter';const spin=0,tip=[];
   const cop=p.flip?2:1,dim=clamp(26/(n*cop*Math.sqrt(p.rings)),.24,1);
   for(let c=0;c<n;c++)for(let f=0;f<cop;f++){const th=TAU*c/n;g.save();g.rotate(th);if(f)g.scale(1,-1);g.translate(a.e.move*.8,0);const main=c===0&&!f;
    o.forEach((e,i)=>{if(p.step&&e.step>p.step)return;const k=easeOut(clamp(q*(o.length+3)*.55-i*.55-c*.05));if(k<=0)return;const C=a.line(e.hot?0:(e.t==='c'?.3+.6*((e.i||0)/(p.rings))+.1*f:.15)),w=.5+.5*Math.sin(t*1.3-i*.7+c*TAU/n*2);
     g.strokeStyle=css(C,dim*(e.hot?.95:e.t==='c'?.34+.4*w:.55));g.lineWidth=a.l*(e.hot?1.6:1);g.beginPath();if(e.t==='c'){const s=-PI/2+i;g.arc(e.v[0],e.v[1],e.v[2],s,s+TAU*k);g.stroke();const u=k<1?s+TAU*k:s+t*(.25+.06*(i%3))*(i%2?1:-1)+c;glow(C)(g,e.v[0]+Math.cos(u)*e.v[2],e.v[1]+Math.sin(u)*e.v[2],k<1?.05:.026,k<1?1:.8*Math.min(1,dim*2))}
     else{const [x,y,X,Y]=e.v;g.moveTo(x,y);g.lineTo(x+(X-x)*k,y+(Y-y)*k);g.stroke();if(k<1)glow(C)(g,x+(X-x)*k,y+(Y-y)*k,.05,1)}});g.restore()}},
  guide(g,label){const p=a.p,{o,pt}=construct({...p,rings:1});g.fillStyle='rgba(0,0,0,.45)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);for(const e of o){if(p.step&&e.step>p.step)continue;g.strokeStyle=e.hot?'#ffd27a':e.t==='c'?'rgba(255,255,255,.6)':'#fff';g.lineWidth=(e.hot?2.6:1.5)*a.g;g.beginPath();e.t==='c'?g.arc(e.v[0],e.v[1],e.v[2],0,TAU):(g.moveTo(e.v[0],e.v[1]),g.lineTo(e.v[2],e.v[3]));g.stroke()}
   for(const [k,v] of Object.entries(pt)){if(!'ABC'.includes(k)&&p.step&&p.step<3)continue;g.fillStyle='#fff';g.beginPath();g.arc(...v,3.5*a.g,0,7);g.fill();label(k,v[0]+.05,v[1]-.07,k)}}
 }},
 learn:{live:true,
  about:'黄色い線が、コンパスと定規だけで作った線です。点を動かしても、等しい長さは等しいままです。',
  tex(p){const {pt}=construct({...p,rings:1}),d=(a,b)=>num(len(a,b)*10,2);if(p.kind==='bisect')return[{note:'2点からの距離が等しい点を2つ結ぶと、垂直二等分線になります',tex:`AP=BP\\fallingdotseq ${d(pt.A,pt.P)},\\quad AQ=BQ\\fallingdotseq ${d(pt.A,pt.Q)}`},{note:'線分ABと直線PQの関係',tex:'AB\\perp PQ'}];
   if(p.kind==='angle'){const an=(x,y,z)=>{const u=Math.abs(Math.atan2(x[1]-y[1],x[0]-y[0])-Math.atan2(z[1]-y[1],z[0]-y[0]));return deg(u>PI?TAU-u:u)};return[{note:'等しい長さ',tex:`AU=AV\\fallingdotseq ${d(pt.A,pt.U)},\\quad UR=VR\\fallingdotseq ${d(pt.U,pt.R)}`},{note:'角が2等分されます',tex:`\\angle BAR=\\angle CAR\\fallingdotseq ${num(an(pt.B,pt.A,pt.R),1)}^\\circ`}]}
   return[{note:'同じ半径の円の交点を結ぶと、3つの辺が等しくなります',tex:`AB=BP=PA\\fallingdotseq ${d(pt.A,pt.B)}`}]},
  ask:['「作図の手順」を順に進めて、どの長さが等しいかを説明しましょう。','コンパスの開きを変えても、垂直二等分線は動きません。なぜですか。','回転、裏返し（対称移動）、平行移動で、図形の形や大きさは変わりますか。']
 },
 check(){const b=construct({kind:'bisect',pts:[[.1,.2],[.7,-.3],[0,0]],r:.8,rings:1}).pt,a=construct({kind:'angle',pts:[[0,0],[.7,-.1],[.2,.6]],r:.8,rings:1}).pt,t=construct({kind:'tri',pts:[[0,0],[.7,-.1],[0,0]],rings:3}).pt,an=v=>Math.atan2(v[1],v[0]);return[['PはA,Bから等距離',Math.abs(len(b.A,b.P)-len(b.B,b.P))<1e-9],['PQとABは垂直',Math.abs((b.P[0]-b.Q[0])*.6+(b.P[1]-b.Q[1])*-.5)<1e-9],['角の二等分',Math.abs((an(a.B)+an(a.C))/2-an(a.R))<1e-9],['正三角形',Math.abs(len(t.A,t.P)-len(t.A,t.B))<1e-9]]}
}};
