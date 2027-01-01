// 位相の曼荼羅：円周の点 θ と、m 倍の速さで回る点 mθ+ずれ を糸で結ぶ。同じレースを角 α、α+β だけ回して重ねる
export default ({TAU,PI,rad,deg,clamp,mix,mod,num,css,blend,glow})=>{
 const sc=(x,d=3)=>num(x,d),turn=([x,y],q)=>[x*Math.cos(q)-y*Math.sin(q),x*Math.sin(q)+y*Math.cos(q)];
 return {
 hint:'なぞると、重なる角度が変わります（横＝α、縦＝β）',colors:['#ff6fb5','#8a6bff','#3aa0ff','#2de2c5','#ffd28a'],glow:.55,still:6,
 params:[
  {k:'al',ja:'1つめの角',tex:'\\alpha',unit:'°',min:0,max:360,v:40,main:true},
  {k:'be',ja:'2つめの角',tex:'\\beta',unit:'°',min:0,max:360,v:40,main:true},
  {k:'m',ja:'何倍角にするか',tex:'m',min:2,max:12,v:4,main:true,nice:[2,9]},
  {k:'n',ja:'円の分割数',tex:'n',min:12,max:360,v:180,main:true,nice:[72,300]},
  {k:'ph',ja:'位相のずれ',tex:'\\varphi',unit:'°',min:0,max:360,v:0,main:true},
  {k:'look',ja:'形',type:'pick',opts:[['lace','糸のレース'],['petal','花びら'],['both','両方']],v:'both',main:true},
  {k:'rr',ja:'内側の円の大きさ',min:.1,max:1,step:.01,v:.62,main:true,nice:[.35,1]},
  {k:'go',ja:'回る速さ',min:-2,max:2,step:.1,v:.6},
  {k:'bead',ja:'走る光',min:0,max:60,v:24},
 ],
 presets:[
  {ja:'心臓の形（2倍角）',p:{m:2,rr:1,look:'lace',al:120,be:120,n:240},colors:['#ff4d3d','#ff5fa2','#ffc861','#ff8a3c','#7a5cff']},
  {ja:'白いレース',p:{m:7,rr:.5,look:'lace',al:20,be:20,n:300},colors:['#ffffff','#cfe4f2','#8fb7ff','#e6d4ff','#7cc8ff']},
  {ja:'重なる花',p:{m:5,look:'petal',al:24,be:24,n:160},colors:['#ffd773','#ff9a76','#ff5d8f','#c79bff','#7cc8ff']},
  {ja:'深海の羅針盤',p:{m:9,rr:.8,look:'both',al:15,be:75,n:120},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']}],
 create(a){let run=0,from=null;const R=()=>Math.min(a.w,a.h,1.15)*.93;
  return {
  step(dt){run+=dt*a.p.go*.22},
  down(x,y,id){from??={id,x,y}},move(x,y,id){if(from?.id!==id)return;a.set('al',mod(a.p.al+(x-from.x)*70,360));a.set('be',mod(a.p.be-(y-from.y)*70,360));if(Math.abs(x-from.x)>.008)from.x=x;if(Math.abs(y-from.y)>.008)from.y=y},up(){from=null},
  draw(g,t){const p=a.p,e=a.e,W=[255,255,255],r=R(),m=p.m,n=p.n,A=rad(e.al),B=rad(e.be),ph=rad(e.ph)+run*2;g.globalCompositeOperation='lighter';
   const L=[0,A,A+B],lace=p.look!=='petal',petal=p.look!=='lace';
   L.forEach((rot,j)=>{const cs=Math.cos(rot+run*.15),sn=Math.sin(rot+run*.15),at=(x,y)=>[(x*cs-y*sn)*r,-(x*sn+y*cs)*r];
    if(lace)for(let i=0;i<n;i++){const q=i/n*TAU,P=at(Math.cos(q),Math.sin(q)),Q=at(Math.cos(m*q+ph)*e.rr,Math.sin(m*q+ph)*e.rr),w=.5+.5*Math.sin(q*3-t*1.2+j*2),c=blend(a.k(j),a.k(j+2),.5+.5*Math.sin(q*m));g.strokeStyle=css(c,(.16+.4*w*w)*clamp(170/n,.4,1.5));g.lineWidth=a.l*(.8+.5*w);g.beginPath();g.moveTo(...P);g.lineTo(...Q);g.stroke()}
    if(petal)for(let k=0;k<5;k++){const N=a.small?180:360,am=1-.13*k,s=ph*.5+k*.16;g.beginPath();for(let i=0;i<=N;i++){const q=i/N*TAU,v=(e.rr+(1-e.rr)*(.5+.5*Math.cos(m*q+s)))*am,[x,y]=at(Math.cos(q)*v,Math.sin(q)*v);i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();if(!k){g.fillStyle=css(a.k(j),.055);g.fill()}g.strokeStyle=css(blend(a.k(j),W,k?.05:.35),.85-.14*k);g.lineWidth=a.l*(k?1:2.2);g.stroke()}
    for(let i=0;i<p.bead;i++){const q=i/p.bead*TAU+t*.12*(j%2?-1:1),[x,y]=at(Math.cos(q),Math.sin(q)),[u,v]=at(Math.cos(m*q+ph)*e.rr,Math.sin(m*q+ph)*e.rr),f=.5+.5*Math.sin(t*.7+i*1.9+j);glow(a.k(j))(g,x,y,.032,.9);if(lace)glow(blend(a.k(j),W,.4))(g,mix(x,u,f),mix(y,v,f),.026,.9)}});
   g.strokeStyle=css(W,.55);g.lineWidth=a.l*1.4;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()},
  guide(g,label){const p=a.p,r=R(),A=rad(p.al),B=rad(p.be),P=q=>[Math.cos(q)*r,-Math.sin(q)*r];g.fillStyle='rgba(0,0,0,.68)';g.beginPath();g.arc(0,0,r*1.02,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=1.6*a.g;g.beginPath();g.arc(0,0,r,0,TAU);g.moveTo(-r,0);g.lineTo(r,0);g.moveTo(0,-r);g.lineTo(0,r);g.stroke();
   const ray=(q,col,w)=>{g.strokeStyle=col;g.lineWidth=w*a.g;g.beginPath();g.moveTo(0,0);g.lineTo(...P(q));g.stroke()};ray(A,'#ff9acb',2.4);ray(A+B,'#ffd27a',3);g.strokeStyle='#ff9acb';g.beginPath();g.arc(0,0,r*.2,0,-A,true);g.stroke();g.strokeStyle='#8fe8ff';g.beginPath();g.arc(0,0,r*.27,-A,-A-B,true);g.stroke();const z=(q,k)=>[Math.cos(q)*r*k,-Math.sin(q)*r*k];label('a',...z(A/2,.3),'\\alpha',{color:'#ff9acb',size:1.2});label('b',...z(A+B/2,.38),'\\beta',{color:'#8fe8ff',size:1.2});
   // sin(α+β) を2つの成分に分ける
   const [x]=P(A+B),h1=Math.sin(A)*Math.cos(B)*r,h2=Math.cos(A)*Math.sin(B)*r;g.lineWidth=6*a.g;g.strokeStyle='#ff9acb';g.beginPath();g.moveTo(x-4*a.g,0);g.lineTo(x-4*a.g,-h1);g.stroke();g.strokeStyle='#8fe8ff';g.beginPath();g.moveTo(x+4*a.g,-h1);g.lineTo(x+4*a.g,-h1-h2);g.stroke();label('P',...z(A+B,1.09),'\\alpha+\\beta',{color:'#ffd27a'})}
 }},
 learn:{
  about:'金色の線が角 $\\alpha+\\beta$ です。その先の点の高さ $\\sin(\\alpha+\\beta)$ は、桃色と水色の2本をつないだ長さ（下向きは負）になります。',
  tex(p){const A=rad(p.al),B=rad(p.be),s=Math.sin,c=Math.cos,q=x=>x<0?`(${sc(x)})`:sc(x);return[{note:'加法定理（sin）',tex:`\\begin{aligned}\\sin(\\alpha+\\beta)&=\\sin\\alpha\\cos\\beta+\\cos\\alpha\\sin\\beta\\\\&\\fallingdotseq ${q(s(A)*c(B))}+${q(c(A)*s(B))}\\\\&\\fallingdotseq ${sc(s(A+B))}\\end{aligned}`},{note:'加法定理（cos）',tex:`\\begin{aligned}\\cos(\\alpha+\\beta)&=\\cos\\alpha\\cos\\beta-\\sin\\alpha\\sin\\beta\\\\&\\fallingdotseq ${sc(c(A+B))}\\end{aligned}`},p.al===p.be?{note:'α = β なので、2倍角の公式になります',tex:`\\sin 2\\alpha=2\\sin\\alpha\\cos\\alpha\\fallingdotseq ${sc(s(2*A))},\\quad \\cos 2\\alpha=\\cos^2\\alpha-\\sin^2\\alpha\\fallingdotseq ${sc(c(2*A))}`}:{note:'α と β を同じにすると、2倍角の公式になります',tex:'\\sin 2\\alpha=2\\sin\\alpha\\cos\\alpha'},{note:'糸で結ぶ2点（t は動きの分のずれ）',tex:`(\\cos\\theta,\\ \\sin\\theta)\\ \\text{と}\\ ${p.rr===1?'':num(p.rr)}(\\cos(${p.m}\\theta+\\varphi+t),\\ \\sin(${p.m}\\theta+\\varphi+t))`}]},
  ask:['$\\alpha=\\beta$ にして角を2倍にすると、sin の値も2倍になりますか。','$m$ 倍角のレースには、くびれがいくつできますか。$m$ を変えて数えましょう。','3つのレースがぴったり重なるのは、$\\alpha$ と $\\beta$ がどんな時ですか。']
 },
 check(){let ok=true;for(let a=0;a<7;a+=.9)for(let b=0;b<7;b+=.7){const p=turn(turn([1,0],a),b);ok&&=Math.abs(p[1]-(Math.sin(a)*Math.cos(b)+Math.cos(a)*Math.sin(b)))<1e-9&&Math.abs(p[0]-Math.cos(a+b))<1e-9}return[['2回まわすと角の和',ok],['2倍角',Math.abs(Math.sin(1.4)-2*Math.sin(.7)*Math.cos(.7))<1e-12]]}
}};
