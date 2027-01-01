// 三角比の灯台：三角形の3つの頂点に灯台を置き、柱の並ぶ建物を真上から見た平面図を照らす。柱の影がそのまま絵になる
export default ({TAU,PI,clamp,rad,deg,num,css,blend,glow,mod})=>{
 const len=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 const measure=t=>{const a=len(t[1],t[2]),b=len(t[2],t[0]),c=len(t[0],t[1]),ang=(x,y,z)=>Math.acos(clamp((y*y+z*z-x*x)/(2*y*z),-1,1));return{a,b,c,A:ang(a,b,c),B:ang(b,c,a),C:ang(c,a,b),S:Math.abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]))/2}};
 const clean=v=>Array.isArray(v)&&v.length===3&&v.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))&&measure(v).S>.015?v.map(q=>q.map(n=>+clamp(n,-2.2,2.2).toFixed(3))):undefined;
 // 光源 P から見て、半径 r の円柱に光が接する2点
 const touch=(P,q,r)=>{const d=len(P,q);if(d<=r*1.02)return null;const f=Math.atan2(q[1]-P[1],q[0]-P[0]),g=Math.asin(r/d),L=Math.sqrt(d*d-r*r);return[[P[0]+Math.cos(f-g)*L,P[1]+Math.sin(f-g)*L],[P[0]+Math.cos(f+g)*L,P[1]+Math.sin(f+g)*L]]};
 return {
 hint:'3つの灯台をひっぱると、光と影が変わります',colors:['#ff7a5c','#3fd0ff','#b48cff'],glow:.75,still:4.5,
 params:[
  {k:'form',ja:'柱のならべ方',type:'pick',opts:[['ring','円'],['grid','格子'],['spiral','らせん']],v:'ring',main:true},
  {k:'n',ja:'柱の数',min:6,max:90,v:40,main:true,nice:[20,70]},
  {k:'r',ja:'柱の太さ',min:.008,max:.07,step:.001,v:.024,main:true,nice:[.012,.04]},
  {k:'beam',ja:'光の幅',type:'pick',opts:[['tri','三角形の角'],['all','全方向'],['turn','回る光']],v:'all',main:true},
  {k:'hold',ja:'動かす時に保つもの',type:'pick',opts:[['free','なし'],['side','辺の長さ'],['angle','角の大きさ']],v:'free',main:true},
  {k:'reach',ja:'光のとどく距離',min:.6,max:4,step:.05,v:2.3,nice:[1.4,3.2]},
  {k:'edge',ja:'三角形の線',min:0,max:1,step:.05,v:.35},
  {k:'spin',ja:'柱をゆっくり回す',type:'toggle',v:true},
  {k:'tri',ja:'三角形',type:'data',v:[[-.95,.55],[.98,.42],[.12,-.78]],clean},
 ],
 presets:[
  {ja:'三色の格子',p:{form:'grid',n:77,r:.02,beam:'all',tri:[[-1.1,.7],[1.1,.7],[0,-.85]]},colors:['#ff3d5a','#2fe08a','#3f6bff']},
  {ja:'灯台の夜',p:{form:'ring',n:56,r:.016,beam:'turn',reach:3.4,tri:[[-.7,.45],[.75,.4],[0,-.6]]},colors:['#ffd98a','#ffb347','#fff1c9']},
  {ja:'直角の光',p:{form:'spiral',n:60,r:.024,beam:'tri',tri:[[-.8,.6],[.9,.6],[-.8,-.65]]},colors:['#0fd4ff','#2be0a8','#5b5bff']},
  {ja:'まん中の三つ星',glow:.35,p:{form:'ring',n:44,reach:1.5,r:.034,beam:'all',tri:[[-.13,.09],[.15,.07],[.01,-.16]]},colors:['#ff8fd8','#8a6bff','#66e0ff']}],
 create(a){const cv=document.createElement('canvas'),c=cv.getContext('2d');let spin=0;
  const pillars=()=>{const p=a.p,n=p.n,o=[],q0=spin;if(p.form==='ring'){const inner=Math.round(n*.36),mid=n-inner;for(let i=0;i<mid;i++){const q=i/mid*TAU+q0;o.push([Math.cos(q)*.62,Math.sin(q)*.62])}for(let i=0;i<inner;i++){const q=i/inner*TAU-q0*1.6;o.push([Math.cos(q)*.33,Math.sin(q)*.33])}}
   else if(p.form==='grid'){const asp=clamp(a.w/a.h,.6,1.7),cols=Math.max(2,Math.round(Math.sqrt(n*asp))),rows=Math.ceil(n/cols),s=Math.min(1.5*Math.min(a.w,1.7)/cols,1.5*Math.min(a.h,1.5)/rows),k=Math.cos(q0*.6),l=Math.sin(q0*.6);for(let i=0;i<n;i++){const x=(i%cols-(cols-1)/2)*s,y=(Math.floor(i/cols)-(rows-1)/2)*s;o.push([x*k-y*l,x*l+y*k])}}
   else for(let i=0;i<n;i++){const q=i*2.39996+q0,r=.12+.74*Math.sqrt(i/n);o.push([Math.cos(q)*r,Math.sin(q)*r])}return o};
  const drag=(i,x,y)=>{const p=a.p,t=p.tri.map(v=>[...v]);if(p.hold==='free')t[i]=[x,y];else{const G=[0,1].map(k=>(t[0][k]+t[1][k]+t[2][k])/3),u=[t[i][0]-G[0],t[i][1]-G[1]],v=[x-G[0],y-G[1]],turn=Math.atan2(v[1],v[0])-Math.atan2(u[1],u[0]),z=p.hold==='side'?1:clamp(Math.hypot(...v)/Math.hypot(...u),.2,5);t.forEach((q,j)=>{const X=q[0]-G[0],Y=q[1]-G[1];t[j]=[G[0]+(X*Math.cos(turn)-Y*Math.sin(turn))*z,G[1]+(X*Math.sin(turn)+Y*Math.cos(turn))*z]})}
   const lim=[Math.max(.4,a.w*.97),Math.max(.4,a.h*.96)];if(p.hold==='free')t[i]=[clamp(t[i][0],-lim[0],lim[0]),clamp(t[i][1],-lim[1],lim[1])];else if(t.some(q=>Math.abs(q[0])>2.2||Math.abs(q[1])>2.2))return;if(measure(t).S>.02)a.set('tri',t)};
  // 縦長の画面では、三角形ごと画面に入るように縮めて見せる
  const fitK=()=>{const t=a.p.tri;let k=1;for(const [x,y] of t)k=Math.min(k,a.w*.93/Math.max(.01,Math.abs(x)),a.h*.93/Math.max(.01,Math.abs(y)));return k};
  return {
  step(dt){if(a.p.spin)spin+=dt*.045},
  handles(){const k=fitK();return a.p.tri.map(([x,y],i)=>({id:i,x:x*k,y:y*k,move:(X,Y)=>drag(i,X/k,Y/k)}))},
  draw(g,t){const k=fitK(),T=a.p.tri.map(v=>v.map(n=>n*k)),Q=pillars(),r=a.e.r,m=measure(a.p.tri),half=.6,W=Math.max(2,Math.round(a.px[0]*half)),H=Math.max(2,Math.round(a.px[1]*half));if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const s=W/(2*a.w);g.globalCompositeOperation='lighter';
   T.forEach((P,i)=>{const col=a.k(i),R=a.e.reach;c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='copy';c.fillStyle='rgba(0,0,0,0)';c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over';c.setTransform(s,0,0,s,W/2,H/2);
    const G=c.createRadialGradient(...P,0,...P,R),w=blend(col,[255,255,255],.55);G.addColorStop(0,css(w,1));G.addColorStop(.05,css(col,.8));G.addColorStop(.3,css(col,.42));G.addColorStop(.65,css(col,.15));G.addColorStop(1,css(col,0));c.fillStyle=G;const cone=(q,h,al)=>{c.globalAlpha=al;c.beginPath();c.moveTo(...P);c.arc(...P,R,q-h,q+h);c.closePath();c.fill();c.globalAlpha=1};
    const u=T[(i+1)%3],v=T[(i+2)%3],mid=Math.atan2((u[1]-P[1])/len(u,P)+(v[1]-P[1])/len(v,P),(u[0]-P[0])/len(u,P)+(v[0]-P[0])/len(v,P)),an=[m.A,m.B,m.C][i];
    if(a.p.beam==='all'){c.globalAlpha=.62;c.fillRect(-a.w,-a.h,2*a.w,2*a.h);c.globalAlpha=1;cone(mid,an/2,.38)}else if(a.p.beam==='tri'){cone(mid,an/2,.95);c.globalAlpha=.08;c.fillRect(-a.w,-a.h,2*a.w,2*a.h);c.globalAlpha=1}
    else{c.globalAlpha=.16;c.fillRect(-a.w,-a.h,2*a.w,2*a.h);for(let j=0;j<6;j++)cone(t*(.35+.05*i)+i*2.1,an/2*(1-j/7),.2);for(let j=0;j<4;j++)cone(t*(.35+.05*i)+i*2.1+PI,an/2*(1-j/5),.14)}
    // 影：接点から先を、光が届かない所として消す
    c.globalCompositeOperation='destination-out';c.fillStyle='#000';c.beginPath();for(const q of Q){const e=touch(P,q,r);if(!e)continue;const far=v=>{const d=len(v,P)||1;return[P[0]+(v[0]-P[0])/d*9,P[1]+(v[1]-P[1])/d*9]};c.moveTo(...e[0]);c.lineTo(...far(e[0]));c.lineTo(...far(e[1]));c.lineTo(...e[1]);c.closePath()}c.globalAlpha=.93;c.fill();c.globalAlpha=1;c.globalCompositeOperation='source-over';
    g.drawImage(cv,-a.w,-a.h,2*a.w,2*a.h);
    // 照らされた側の柱のふち
    for(const q of Q){const d=len(q,P),f=Math.atan2(P[1]-q[1],P[0]-q[0]),b=clamp(1.15-d/R);if(b<=0)continue;g.beginPath();g.arc(...q,r,f-1.15,f+1.15);g.strokeStyle=css(w,b*.9);g.lineWidth=Math.max(a.l*1.3,r*.16);g.stroke()}});
   if(a.e.edge>.01){g.strokeStyle=css([255,255,255],a.e.edge*.8);g.lineWidth=a.l;g.beginPath();T.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.stroke()}
   T.forEach((P,i)=>{glow(a.k(i))(g,...P,.16+.012*Math.sin(t*2+i),1);glow([255,255,255])(g,...P,.05,1)})},
  guide(g,label){const k=fitK(),T=a.p.tri.map(v=>v.map(n=>n*k)),m=measure(a.p.tri),G=[0,1].map(i=>(T[0][i]+T[1][i]+T[2][i])/3);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();T.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.fill();g.strokeStyle='#fff';g.lineWidth=2*a.g;g.stroke();
   ['A','B','C'].forEach((n,i)=>{const P=T[i],u=T[(i+1)%3],v=T[(i+2)%3],q1=Math.atan2(u[1]-P[1],u[0]-P[0]);let d=Math.atan2(v[1]-P[1],v[0]-P[0])-q1;d-=Math.round(d/TAU)*TAU;const z=Math.min(.16,len(P,u)*.3,len(P,v)*.3);g.beginPath();g.arc(...P,z,q1,q1+d,d<0);g.stroke();const o=len(P,G)||1;label(n,P[0]+(P[0]-G[0])/o*.12,P[1]+(P[1]-G[1])/o*.12,n,{size:1.15});const q=q1+d/2;if(Math.min(len(P,u),len(P,v))>.45)label('t'+n,P[0]+Math.cos(q)*.28,P[1]+Math.sin(q)*.28,`${num(deg(m[n]),0)}^\\circ`);const M=[(u[0]+v[0])/2,(u[1]+v[1])/2],w=len(M,G)||1;label('s'+n,M[0]+(M[0]-G[0])/w*.08,M[1]+(M[1]-G[1])/w*.08,'abc'[i],{color:'#ffd27a'})})}
 }},
 learn:{
  about:'真上から見た図です。灯台が $A,B,C$、向かい合う辺が $a,b,c$ です。長さは、画面の短い辺を 20 とした値です。',
  tex(p){const m=measure(p.tri),L=v=>num(v*10,2),d=v=>num(deg(v),1),right=Math.abs(m.A-PI/2)<.004;return[{note:'辺と角',tex:`\\begin{aligned}a&\\fallingdotseq ${L(m.a)}&b&\\fallingdotseq ${L(m.b)}&c&\\fallingdotseq ${L(m.c)}\\\\A&\\fallingdotseq ${d(m.A)}^\\circ&B&\\fallingdotseq ${d(m.B)}^\\circ&C&\\fallingdotseq ${d(m.C)}^\\circ\\end{aligned}`},
   {note:'角 A の三角比',tex:`\\sin A\\fallingdotseq ${num(Math.sin(m.A),3)},\\ \\cos A\\fallingdotseq ${num(Math.cos(m.A),3)},\\ \\tan A${right?'\\text{ はとても大きい}':`\\fallingdotseq ${num(Math.tan(m.A),3)}`}`},
   {note:'正弦定理（R は外接円の半径）',tex:`\\dfrac{a}{\\sin A}=\\dfrac{b}{\\sin B}=\\dfrac{c}{\\sin C}=2R\\fallingdotseq ${L(m.a/Math.sin(m.A))}`},
   {note:'余弦定理で a を求める',tex:`\\begin{aligned}a^2&=b^2+c^2-2bc\\cos A\\\\&\\fallingdotseq ${num((m.b**2+m.c**2-2*m.b*m.c*Math.cos(m.A))*100,1)}\\end{aligned}`},{note:'面積',tex:`S=\\dfrac12 bc\\sin A\\fallingdotseq ${num(m.S*100,1)}`}]},
  ask:['「角の大きさ」を保って広げると、変わる値と変わらない値はどれですか。','角 A を 90° に近づけると、余弦定理の式はどんな式に近づきますか。','角 A が鈍角の時、$\\cos A$ の符号はどうなりますか。']
 },
 check(){const t=[[-.7,.5],[.8,.3],[.1,-.6]],m=measure(t),R=m.a/Math.sin(m.A),e=touch([0,0],[3,0],1);return[['内角の和',Math.abs(m.A+m.B+m.C-PI)<1e-9],['正弦定理',Math.abs(R-m.b/Math.sin(m.B))<1e-9&&Math.abs(R-m.c/Math.sin(m.C))<1e-9],['面積',Math.abs(m.S-m.b*m.c*Math.sin(m.A)/2)<1e-9],['影の境目は接線',Math.abs(e[0][0]*(e[0][0]-3)+e[0][1]*e[0][1])<1e-9],['つぶれた三角形は使わない',clean([[0,0],[1,1],[.5,.5]])===undefined]]}
}};
