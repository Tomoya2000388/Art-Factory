// 方程式の根の星座：係数を変えると、解が星になって動く。まわりの光は、方程式の値を小さくする向きへ流れて星に着く
export default ({TAU,PI,clamp,mix,num,coef,signed,css,blend,glow,mod})=>{
 const mul=(p,q)=>[p[0]*q[0]-p[1]*q[1],p[0]*q[1]+p[1]*q[0]],div=(p,q)=>{const d=q[0]**2+q[1]**2||1e-12;return[(p[0]*q[0]+p[1]*q[1])/d,(p[1]*q[0]-p[0]*q[1])/d]};
 const co=p=>p.deg==='2'?[p.a,p.b,p.c]:[p.a,p.b,p.c,p.d];
 const val=(c,z)=>{let v=[c[0],0],d=[0,0];for(let i=1;i<c.length;i++){d=mul(d,z);d=[d[0]+v[0],d[1]+v[1]];v=mul(v,z);v=[v[0]+c[i],v[1]]}return[v,d]};
 // 全部の解を同時に求める（デュラン・カーナー法）。実数解・共役な解にそろえて返す
 const roots=c=>{const n=c.length-1,m=c.map(x=>x/c[0]),R=1+Math.max(...m.slice(1).map(Math.abs));if(n===2){const [,b,d]=m,D=b*b-4*d;return D>=0?[[(-b-Math.sqrt(D))/2,0],[(-b+Math.sqrt(D))/2,0]]:[[-b/2,Math.sqrt(-D)/2],[-b/2,-Math.sqrt(-D)/2]]}
  let z=Array.from({length:n},(_,i)=>{const q=i/n*TAU+.4;return[Math.cos(q)*R*.6,Math.sin(q)*R*.6]});for(let k=0;k<70;k++){let e=0;z=z.map((x,i)=>{let q=[1,0];z.forEach((y,j)=>{if(j!==i)q=mul(q,[x[0]-y[0],x[1]-y[1]])});const d=div(val(m,x)[0],q);e+=Math.abs(d[0])+Math.abs(d[1]);return[x[0]-d[0],x[1]-d[1]]});if(e<1e-13)break}
  z.sort((x,y)=>Math.abs(x[1])-Math.abs(y[1]));const [r,s,u]=z;if(Math.abs(s[1])<1e-4)return z.map(x=>[x[0],0]).sort((x,y)=>x[0]-y[0]);const re=(s[0]+u[0])/2,im=(Math.abs(s[1])+Math.abs(u[1]))/2;return[[r[0],0],[re,im],[re,-im]]};
 const cplx=(z,d=2)=>Math.abs(z[1])<1e-9?num(z[0],d):`${num(z[0],d)}${z[1]<0?'-':'+'}${coef(Math.abs(z[1]),d)}i`;
 const poly=c=>c.map((v,i)=>{const n=c.length-1-i,x=n>1?`x^{${n}}`:n?'x':'';if(!v)return'';return(i?(v<0?'-':'+'):v<0?'-':'')+(n?coef(Math.abs(v)):num(Math.abs(v)))+x}).join('');
 const same=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<2e-3;
 return {
 hint:'光る星をひっぱると、方程式が変わります',colors:['#3aa0ff','#8a6bff','#ff6fb5','#ffd28a','#2de2c5'],glow:.6,still:6,
 params:[
  {k:'deg',ja:'次数',type:'pick',opts:[['2','2次'],['3','3次']],v:'3',main:true},
  {k:'a',ja:'いちばん高い次数の係数',tex:'a',min:.5,max:3,step:.5,v:1,learn:true},
  {k:'b',ja:'次の係数',tex:'b',min:-6,max:6,step:.05,v:-.4,main:true,nice:[-2,2]},
  {k:'c',ja:'その次の係数',tex:'c',min:-9,max:9,step:.05,v:1.2,main:true,nice:[-3,3]},
  {k:'d',ja:'定数項',tex:'d',min:-12,max:12,step:.05,v:2,main:true,if:p=>p.deg==='3',nice:[-3,3]},
  {k:'show',ja:'座標の線',type:'pick',opts:[['none','なし'],['re','実部'],['im','虚部'],['both','両方']],v:'none',main:true},
  {k:'n',ja:'流れの本数',min:0,max:420,step:10,v:280,main:true,nice:[160,400]},
  {k:'path',ja:'星の通り道',type:'pick',opts:[['off','なし'],['last','定数項を変えた時'],['mid','1つ前を変えた時']],v:'last',main:true},
  {k:'link',ja:'星座の線',type:'toggle',v:true},
 ],
 presets:[
  {ja:'正三角形の星',p:{b:0,c:0,d:-3.4,n:420,path:'off'},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'一直線の三つ星',p:{b:0,c:-3,d:.6,n:340},colors:['#ff8a3c','#ff4d3d','#ffc861','#fff1c9','#ff5fa2']},
  {ja:'双子の星',p:{deg:'2',b:-.6,c:2.4,n:360,show:'both'},colors:['#2be0a8','#0fd4ff','#5b5bff','#b6f5ff','#8a6bff']},
  {ja:'めぐる道',p:{b:-1.2,c:.4,d:1.6,n:120,path:'mid'},colors:['#ffd773','#ffb347','#ff9a76','#c79bff','#ff5d8f']}],
 create(a){let seeds=null;const U=()=>Math.min(a.w,a.h)/2.15,cur=()=>roots(a.p.deg==='2'?[a.e.a,a.e.b,a.e.c]:[a.e.a,a.e.b,a.e.c,a.e.d]);
  const put=z=>{const A=a.p.a;if(z.length===2){a.set('b',-A*(z[0][0]+z[1][0]));a.set('c',A*mul(z[0],z[1])[0])}else{const s=z[0][0]+z[1][0]+z[2][0],q=mul(z[0],z[1])[0]+mul(z[1],z[2])[0]+mul(z[2],z[0])[0],r=mul(mul(z[0],z[1]),z[2])[0];a.set('b',-A*s);a.set('c',A*q);a.set('d',-A*r)}};
  const drag=(i,x,y)=>{const u=U(),lim=2.05;x=clamp(x/u,-lim,lim);y=clamp(-y/u,-lim,lim);const z=roots(co(a.p)),real=z.filter(q=>!q[1]),off=Math.abs(y)>.13;if(z.length===2)return put(off?[[x,y],[x,-y]]:z[i][1]?[[x,0],[x+.02,0]]:z.map((q,j)=>j===i?[x,0]:q));
   if(z[i][1])return put(off?[z[0],[x,y],[x,-y]]:[z[0],[x,0],[x+.02,0]]);if(real.length===1||!off)return put(z.map((q,j)=>j===i?[x,0]:q));const o=[0,1,2].filter(j=>j!==i).sort((p,q)=>Math.abs(z[q][0]-z[i][0])-Math.abs(z[p][0]-z[i][0]));put([z[o[0]],[x,y],[x,-y]])};
  return {
  facts(){return{z:roots(co(a.p))}},step(){seeds||=(R=>Array.from({length:420},()=>[R.range(-1.05,1.05),R.range(-1.05,1.05),R(),R()]))(a.random('stars'))},
  handles(){const u=U();return cur().map(([x,y],i)=>({id:i,x:x*u,y:-y*u,move:(X,Y)=>drag(i,X,Y)}))},
  draw(g,t){const p=a.p,e=a.e,u=U(),W=[255,255,255],c=p.deg==='2'?[e.a,e.b,e.c]:[e.a,e.b,e.c,e.d],Z=roots(c);g.globalCompositeOperation='lighter';if(!seeds)return;
   // ニュートン法の流れ：z' = -f(z)/f'(z)。どの線も、いつかどれかの解に着く
   for(let i=0;i<p.n;i++){const s=seeds[i];let z=[s[0]*a.w*1.05/u,s[1]*a.h*1.05/u];const L=[z],M=a.small?22:34;for(let k=0;k<M;k++){const [f,d]=val(c,z),v=div(f,d),m=Math.hypot(...v),st=Math.min(.16,m*.22)/(m||1);z=[z[0]-v[0]*st,z[1]-v[1]*st];L.push(z);if(m<.02)break}
    let b=0,q=9;Z.forEach((r,j)=>{const h=Math.hypot(r[0]-z[0],r[1]-z[1]);if(h<q){q=h;b=j}});const col=blend(a.k(b),a.k(b+3),s[2]*.35),head=mod(t*(.12+.1*s[2])+s[3],1.35)*L.length;
    g.lineWidth=a.l*(.7+.6*s[2]);g.strokeStyle=css(col,.26);g.beginPath();L.forEach((v,k)=>k?g.lineTo(v[0]*u,-v[1]*u):g.moveTo(v[0]*u,-v[1]*u));g.stroke();
    const k0=Math.max(0,Math.floor(head)-9),k1=Math.min(L.length-1,Math.floor(head));if(k1>k0){g.strokeStyle=css(blend(col,W,.25),.6);g.beginPath();for(let k=k0;k<=k1;k++)k===k0?g.moveTo(L[k][0]*u,-L[k][1]*u):g.lineTo(L[k][0]*u,-L[k][1]*u);g.stroke();if(head<L.length)glow(col)(g,L[k1][0]*u,-L[k1][1]*u,.022,.9)}}
   // 係数を1つだけ変えた時に、解が通る道
   if(p.path!=='off'){const k=c.length-(p.path==='last'?1:2),N=a.small?50:110;for(let i=-N;i<=N;i++){const s=i/N,q=[...c];q[k]+=Math.sign(s)*s*s*9*c[0];for(const z of roots(q))glow(a.line(.5+s/2))(g,z[0]*u,-z[1]*u,.017,.75*(1-Math.abs(s)*.6))}}
   if(p.link&&Z.length>1){g.strokeStyle=css(W,.5);g.lineWidth=a.l*1.2;g.beginPath();Z.forEach((z,i)=>i?g.lineTo(z[0]*u,-z[1]*u):g.moveTo(z[0]*u,-z[1]*u));g.closePath();g.stroke()}
   if(p.show!=='none'){g.strokeStyle=css(W,.3);g.lineWidth=a.l;g.beginPath();g.moveTo(-a.w,0);g.lineTo(a.w,0);g.moveTo(0,-a.h);g.lineTo(0,a.h);g.stroke();g.setLineDash([.02,.02]);Z.forEach((z,i)=>{const x=z[0]*u,y=-z[1]*u;g.strokeStyle=css(a.k(i),.9);g.lineWidth=a.l*1.6;g.beginPath();if(p.show!=='im'){g.moveTo(x,y);g.lineTo(x,0)}if(p.show!=='re'){g.moveTo(x,y);g.lineTo(0,y)}g.stroke()});g.setLineDash([])}
   Z.forEach((z,i)=>{const x=z[0]*u,y=-z[1]*u,s=1+.12*Math.sin(t*1.8+i*2);glow(a.k(i))(g,x,y,.24*s,.9);glow(W)(g,x,y,.07,1);for(let k=0;k<4;k++){const q=k*PI/2+PI/4*0,l=.15*s;g.strokeStyle=css(blend(a.k(i),W,.6),.8);g.lineWidth=a.l*1.2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(q)*l,y+Math.sin(q)*l);g.stroke()}})},
  guide(g,label){const u=U(),Z=cur();g.strokeStyle='rgba(255,255,255,.55)';g.beginPath();g.moveTo(-a.w,0);g.lineTo(a.w,0);g.moveTo(0,-a.h);g.lineTo(0,a.h);g.stroke();label('re',a.w*.9,.07,'\\text{実部}');label('im',.11,-a.h*.92,'\\text{虚部}');for(const i of[-2,-1,1,2])if(Math.abs(i*u)<a.w*.95)label('x'+i,i*u,.06,`${i}`,{size:.85});Z.forEach((z,i)=>{const y=-z[1]*u;label('z'+i,clamp(z[0]*u+.02,-a.w*.8,a.w*.8),y+(z[1]<0?.14:-.14),cplx(z),{color:css(blend(a.k(i),[255,255,255],.5)),size:1.1})})}
 }},
 learn:{live:true,
  about:'横の位置が実部、縦の位置が虚部です。横の線の上にある星が実数の解です。複素数を平面の点で表す方法は、数学Cで学ぶ内容の先取りです。',
  tex(p,f){const c=co(p),z=f?.z||roots(c),o=[{note:'方程式',tex:`${poly(c)}=0`}],n=z.filter(q=>!q[1]).length;o.push({note:`解（実数の解 ${n} 個、虚数の解 ${z.length-n} 個。重なった解も数える）`,tex:`\\begin{aligned}${z.map((q,i)=>`x_${i+1}&\\fallingdotseq ${cplx(q,3)}`).join('\\\\')}\\end{aligned}`});
   const r=Math.max(...z.map(q=>Math.hypot(...val(c,q)[0])));o.push({note:'丸めていない解を左辺へ入れた時のずれ（残差）',tex:r<1e-6?'0.000001\\text{ より小さい}':`${num(r,6)}\\text{ 以下}`});const A=p.a;if(p.deg==='2'){const D=p.b**2-4*A*p.c;o.push({note:'判別式',tex:`D=b^2-4ac=${num(D,3)}${Math.abs(D)<1e-9?'':D>0?'>0':'<0'}`},{note:'解と係数の関係',tex:`x_1+x_2=${num(-p.b/A,3)},\\quad x_1x_2=${num(p.c/A,3)}`})}
   else o.push({note:'解と係数の関係',tex:`\\begin{aligned}x_1+x_2+x_3&=${num(-p.b/A,3)}\\\\x_1x_2+x_2x_3+x_3x_1&=${num(p.c/A,3)}\\\\x_1x_2x_3&=${num(-p.d/A,3)}\\end{aligned}`});return o},
  ask:['2つの実数解が近づいて重なると、次に星はどの向きへ動きますか。','係数が実数の時、虚数の解はいつも上下で組になります。なぜですか。','3次方程式で、実数の解を0個にすることはできますか。']
 },
 check(){const v=[];for(const c of[[1,-6,11,-6],[1,0,0,-1],[2,1,3,-4],[1,0,4],[1,-3,2]]){const z=roots(c);v.push([`残差 ${c}`,z.every(q=>Math.hypot(...val(c,q)[0])<1e-6)],[`解の和 ${c}`,Math.abs(z.reduce((s,q)=>s+q[0],0)+c[1]/c[0])<1e-7])}v.push(['1,2,3',roots([1,-6,11,-6]).every((q,i)=>same(q,[i+1,0]))]);return v}
}};
