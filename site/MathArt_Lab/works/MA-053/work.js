// 平方根の螺旋：直角三角形を次々につなぐ。斜辺の2乗は毎回同じ数ずつ増えるので、斜辺は √1, √2, √3, … になる
export default ({TAU,PI,clamp,mix,mod,num,easeOut,css,blend,glow,line})=>{
 const area=(p,k)=>p.s+k*p.d; // k番目の斜辺を1辺とする正方形の面積
 const spiral=p=>{const o=[];let q=0;for(let k=0;k<=p.n;k++){const r=Math.sqrt(area(p,k));o.push([r,q]);q+=Math.atan2(Math.sqrt(p.d),r)}return o};
 // √m を a√b の形にする
 const simple=m=>{let a=1;for(let i=2;i*i<=m;i++)while(m%(i*i)===0){m/=i*i;a*=i}return[a,m]},root=m=>{const [a,b]=simple(m);return b===1?String(a):`${a===1?'':a}\\sqrt{${b}}`};
 const digits=(m,d)=>{const r=Math.sqrt(m);return Number.isInteger(r)?'= '+r:'\\fallingdotseq '+r.toFixed(d)};
 return {
 hint:'横になぞると巻きがのび、三角形を押すと平方根が選べます',colors:['#fff0c9','#ffb56b','#ff6f9f','#8a6bff','#35c8ff'],glow:.6,still:6,
 params:[
  {k:'n',ja:'段数',min:3,max:140,v:46,unit:'段',main:true,nice:[16,110]},
  {k:'s',ja:'はじめの正方形の面積',min:1,max:20,v:1,main:true,nice:[1,6]},
  {k:'d',ja:'1段ごとに増える面積',min:1,max:9,v:1,main:true,nice:[1,4]},
  {k:'look',ja:'見せ方',type:'pick',opts:[['tri','三角形'],['square','正方形を重ねる'],['shell','貝がら']],v:'shell',main:true},
  {k:'arm',ja:'うでの数',min:1,max:6,v:1,main:true},
  {k:'pick',ja:'選んでいる段',min:0,max:140,v:4,learn:true,fixed:true},
  {k:'dig',ja:'小数点以下の表示',unit:'けた',min:1,max:8,v:3,learn:true,fixed:true},
  {k:'turn',ja:'回る速さ',min:-2,max:2,step:.1,v:.4},
  {k:'vein',ja:'三角形の中の線',min:0,max:12,v:6},
 ],
 fix(p){p.pick=Math.min(p.pick,p.n)},
 presets:[
  {ja:'最初の一回り',p:{n:16,look:'tri',vein:10,pick:15},colors:['#ffe9a8','#ff9a76','#ff5d8f','#c79bff','#7cc8ff']},
  {ja:'正方形の渦',p:{n:70,look:'square'},colors:['#0fd4ff','#2be0a8','#2b7bff','#5b5bff','#b6f5ff']},
  {ja:'三本うでの銀河',p:{n:60,arm:3,look:'shell',vein:3},colors:['#ffffff','#ff8fd8','#b48cff','#7f8cff','#66e0ff']},
  {ja:'大きな一歩',p:{s:1,d:6,n:90,look:'shell'},colors:['#ffd773','#ffb347','#ff7a5c','#ff5fa2','#fff1c9']}],
 create(a){let grow=0,rot=-.4,from=null;
  const view=()=>{const p=a.p,n=a.e.n,R=Math.sqrt(p.s+(n+1)*p.d),sq=p.look==='square'?1.38:1;return .95/R/sq};
  const list=()=>spiral(a.p);
  return {
  replay(){grow=0},step(dt){grow+=dt;rot+=dt*a.p.turn*.12},
  down(x,y,id){from??={id,x,n:a.p.n,X:x,Y:y,far:0}},move(x,y,id){if(from?.id!==id)return;from.far=Math.max(from.far,Math.abs(x-from.x));if(from.far>.05)a.set('n',from.n+(x-from.x)*60)},
  up(x,y,id){if(from?.id===id&&from.far<=.05){const u=view(),L=list(),q=mod(Math.atan2(y,x)-rot,TAU),r=Math.hypot(x,y)/u;let b=0,d=9;for(let k=0;k<L.length;k++){let z=mod(L[k][1]-q+PI,TAU)-PI,w=Math.abs(z)+Math.abs(L[k][0]-r)*.25+(L[k][0]<r-.6?1:0);if(w<d){d=w;b=k}}a.set('pick',b,true)}from=null},
  draw(g,t){const p=a.p,L=list(),u=view(),n=p.n,P=k=>[L[k][0]*u*Math.cos(L[k][1]),L[k][0]*u*Math.sin(L[k][1])],show=grow*Math.max(14,n/2.6);g.globalCompositeOperation='lighter';
   for(let m=0;m<p.arm;m++){g.save();g.rotate(rot+m/p.arm*TAU);
    for(let k=n-1;k>=0;k--){const f=easeOut(clamp(show-k));if(f<=0)continue;const A=P(k),B0=P(k+1),B=[mix(A[0],B0[0],f),mix(A[1],B0[1],f)],c=a.line(k/Math.max(1,n-1)),b=.5+.5*Math.sin(k*.42-t*1.7+m),hi=blend(c,[255,255,255],.5),dim=clamp(1.15/Math.sqrt(p.arm),.45,1),sel=k===p.pick&&!m;
     if(p.look!=='square'){const G=g.createRadialGradient(0,0,0,0,0,L[k+1][0]*u);const S=p.look==='shell';G.addColorStop(0,css(c,0));G.addColorStop(.5,css(c,dim*(S?.05:.16)));G.addColorStop(1,css(blend(c,hi,b*.5),dim*(S?.5+.28*b:.38+.2*b)));g.fillStyle=G;
      // 貝がら：内側の巻きと重ならないよう、外のふちだけを光らせる
      let inner=0;if(S){const j=L.findIndex(v=>v[1]>L[k][1]-TAU/p.arm);if(j>0||L[k][1]>TAU/p.arm)inner=clamp(L[Math.max(0,j)][0]/L[k][0])}g.beginPath();if(inner){g.moveTo(A[0]*inner,A[1]*inner);g.lineTo(...A);g.lineTo(...B);g.lineTo(B[0]*inner,B[1]*inner)}else{g.moveTo(0,0);g.lineTo(...A);g.lineTo(...B)}g.fill();
      for(let i=1;i<=p.vein;i++){const z=S&&inner?mix(inner,1,i/(p.vein+1)):i/(p.vein+1);g.strokeStyle=css(c,dim*(.14+.4*b)*(z*.7+.3));g.lineWidth=a.l*.8;line(g,A[0]*z,A[1]*z,B[0]*z,B[1]*z)}
      g.strokeStyle=css(hi,dim*(S?.32:.6));g.lineWidth=a.l;line(g,A[0]*inner,A[1]*inner,...A)}
     else{ // 斜辺を1辺とする正方形
      const r=L[k][0]*u,q=L[k][1],cx=Math.cos(q),sy=Math.sin(q);g.beginPath();g.moveTo(0,0);g.lineTo(cx*r,sy*r);g.lineTo(cx*r+sy*r,sy*r-cx*r);g.lineTo(sy*r,-cx*r);g.closePath();g.strokeStyle=css(c,dim*f*(.16+.55*b*b));g.lineWidth=a.l*(.8+.6*b);g.stroke();g.fillStyle=css(c,dim*f*.012);g.fill()}
     g.strokeStyle=css(hi,dim*.95);g.lineWidth=a.l*1.5;line(g,...A,...B);if(n<90||k%2===0)glow(c)(g,...A,.022+.016*b,dim*.8)}
    // 選んだ段：正方形と斜辺
    if(!m&&show>p.pick){const k=p.pick,r=L[k][0]*u,q=L[k][1],cx=Math.cos(q),sy=Math.sin(q);if(a.guide){g.beginPath();g.moveTo(0,0);g.lineTo(cx*r,sy*r);g.lineTo(cx*r+sy*r,sy*r-cx*r);g.lineTo(sy*r,-cx*r);g.closePath();g.fillStyle=css([255,255,255],.16);g.fill();g.strokeStyle='#fff';g.lineWidth=a.l*2;g.stroke()}glow([255,255,255])(g,cx*r,sy*r,.06,.9);g.strokeStyle=css([255,255,255],.75);g.lineWidth=a.l*1.8;line(g,0,0,cx*r,sy*r)}
    const f=mod(t*.11,1)*(n-1),i=Math.floor(f);if(show>i+1){const A=P(i),B=P(i+1),z=f-i;glow(a.k(0))(g,mix(A[0],B[0],z),mix(A[1],B[1],z),.09,1)}g.restore()}
   glow(a.k(0))(g,0,0,.12,.8)},
  guide(g,label){const p=a.p,L=list(),u=view(),at=(r,q)=>[r*Math.cos(q+rot),r*Math.sin(q+rot)],k=p.pick,m=area(p,k),r=L[k][0]*u,q=L[k][1],e=at(r*1,q),s=.09;label('r',e[0]*(1+s/r),e[1]*(1+s/r),root(m),{color:'#ffd27a',size:1.25});const cx=Math.cos(q+rot),sy=Math.sin(q+rot);if(r>.2)label('m',(cx+sy)*r/2,(sy-cx)*r/2,String(m),{size:1.2});if(p.n<=30)for(let i=0;i<=p.n;i++){if(i===k)continue;const v=at(L[i][0]*u+.05,L[i][1]);label('l'+i,...v,root(area(p,i)),{size:.75,color:'#c9d2db'})}}
 }},
 learn:{
  about:'白い正方形の面積が整数のとき、その1辺の長さが平方根です。となりの三角形へ進むと、斜辺を1辺とする正方形の面積が、同じ数ずつ増えていきます。',
  tex(p){const m=area(p,p.pick),[x,y]=simple(m),M=area(p,p.pick+1);return[{note:`面積が $${m}$ の正方形の1辺（正の平方根）`,tex:`\\sqrt{${m}}${x>1&&y>1?`=${root(m)}`:''}${digits(m,p.dig)}`},{note:`$x^2=${m}$ となる $x$ は、正と負の2つあります`,tex:`x=\\pm ${root(m)}`},{note:'次の斜辺（直角をはさむ2辺の2乗の和）',tex:`(\\sqrt{${m}})^2+(\\sqrt{${p.d}})^2=${M}\\ \\Rightarrow\\ \\sqrt{${M}}${digits(M,p.dig)}`}]},
  table(p){const from=clamp(p.pick-3,0,Math.max(0,p.n-6)),K=Array.from({length:Math.min(7,p.n+1)},(_,i)=>from+i);return{head:['段','面積','1辺','小数で表すと'],rows:K.map(k=>{const m=area(p,k);return[k,m,`$${root(m)}$`,`$${digits(m,p.dig)}$`]}),on:K.indexOf(p.pick)}},
  ask:['1辺がちょうど整数になるのは、面積がいくつの時ですか。','小数点以下のけたを増やしましょう。$\\sqrt2$ の数字のならびに、くり返しはありますか。','段が進むほど、となりの平方根との差はどうなりますか。'],
  more:()=>[{note:'三平方の定理。直角をはさむ2辺の2乗の和は、斜辺の2乗です',tex:'a^2+b^2=c^2'}]
 },
 check(){const p={s:2,d:3,n:40},L=spiral(p);let ok=true;for(let k=0;k<40;k++){const [r,q]=L[k],[R,Q]=L[k+1],dx=R*Math.cos(Q)-r*Math.cos(q),dy=R*Math.sin(Q)-r*Math.sin(q);ok&&=Math.abs(Math.hypot(dx,dy)-Math.sqrt(3))<1e-9&&Math.abs(dx*Math.cos(q)+dy*Math.sin(q))<1e-9}return[['外側の辺は√dで、斜辺と直角',ok],['√12=2√3',simple(12).join()==='2,3'&&root(9)==='3'&&root(5)==='\\sqrt{5}']]}
}};
