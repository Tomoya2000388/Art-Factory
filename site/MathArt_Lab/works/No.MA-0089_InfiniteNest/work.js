// 無限の入れ子：項の大きさを直径とする図形を、直径の上にすき間なく並べる。和が収束すると、全部がちょうど1つの輪に収まる
export default ({TAU,PI,clamp,mix,num,coef,paren,css,glow,rad,easeOut})=>{
 const part=(p,n)=>Math.abs(p.r-1)<1e-9?p.a*n:p.a*(1-Math.pow(p.r,n))/(1-p.r);
 const limit=p=>Math.abs(p.r)<1?p.a/(1-p.r):NaN;
 // k番目（0から）の図形は、部分和 S_k から S_{k+1} まで
 const chain=(p,n)=>{const o=[];let s=0,c=p.a;for(let k=0;k<n;k++){o.push([s+c/2,Math.abs(c)/2]);s+=c;c*=p.r}return o};
 // 全体が入る範囲。収束する時は、無限に足した時の範囲
 const bound=p=>{if(Math.abs(p.r)<1)return p.r>=0?[0,p.a/(1-p.r)]:[0,p.a];let lo=0,hi=0;for(let n=1;n<=p.n;n++){const s=part(p,n);lo=Math.min(lo,s);hi=Math.max(hi,s)}return[lo,hi]};
 return {
 hint:'横になぞると、公比が変わります',colors:['#ff6fb5','#8a6bff','#3aa0ff','#2de2c5','#ffe2a0'],glow:.75,still:8,
 params:[
  {k:'r',ja:'公比',tex:'r',min:-1.2,max:1.2,step:.01,v:.62,main:true,nice:[.4,.86]},
  {k:'a',ja:'初項（はじめの直径）',tex:'a',min:.2,max:3,step:.05,v:1,main:true,nice:[.8,1.6]},
  {k:'n',ja:'項数（描く段数）',tex:'n',min:1,max:40,v:16,main:true,nice:[8,24]},
  {k:'m',ja:'回して重ねる数',min:1,max:16,v:8,main:true,nice:[3,12]},
  {k:'depth',ja:'図形の中にも同じ列を入れる',type:'pick',opts:[['1','なし'],['2','1回'],['3','2回']],v:'2',main:true},
  {k:'side',ja:'図形',type:'pick',opts:[['0','円'],['4','四角'],['6','六角']],v:'0',main:true},
  {k:'twist',ja:'1段ごとのねじれ',unit:'°',min:-45,max:45,v:0,main:true,nice:[-24,24]},
  {k:'turn',ja:'回る速さ',min:0,max:3,step:.1,v:1,nice:[.4,1.6]},
  {k:'fill',ja:'中のあかり',min:0,max:1,step:.05,v:.5},
 ],
 presets:[
  {ja:'行ったり来たり',p:{r:-.82,n:30,m:6,depth:'1',twist:0},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#fff1c9']},
  {ja:'ねじれる貝',p:{r:.8,n:30,m:3,depth:'1',twist:14},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#ffffff']},
  {ja:'六角の窓',p:{side:'6',r:.5,m:6,depth:'3',n:8},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#8fb7c9']},
  {ja:'収まらない輪',p:{r:1.1,n:16,m:5,depth:'1'},colors:['#b48cff','#7f8cff','#ff8fd8','#66e0ff','#ffffff']},
  {ja:'こまかな泡',p:{r:.78,n:18,m:4,depth:'2'},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#ffffff']}],
 create(a){let grow=1,spin=0,from=null;const view=()=>{const q={a:a.e.a,r:a.p.r,n:a.p.n},B=bound(q),c=(B[0]+B[1])/2,h=(B[1]-B[0])/2;return{q,B,c,z:.93/Math.max(h,.5)}};
  return {
  replay(){grow=0},step(dt){grow+=dt*4;spin+=dt*.06*a.p.turn},
  down(x,y,id){from??={id,x}},move(x,y,id){if(from?.id!==id)return;a.set('r',clamp(a.p.r+(x-from.x)*.35,-1.2,1.2));from.x=x},up(){from=null},
  draw(g,t){const p=a.p,{q,c,z}=view(),deep=q.r>0&&q.r<1?+p.depth:1,tw=rad(a.e.twist),conv=Math.abs(q.r)<1;g.globalCompositeOperation='lighter';let left=a.small?900:2600;const S=+p.side,density=clamp(5/p.m,.35,1)*(q.r<0?mix(.6,.16,-Math.max(q.r,-1)):1);
   const path=(x,y,r,q)=>{g.beginPath();if(!S)g.arc(x,y,r,0,TAU);else{for(let i=0;i<S;i++){const u=q+i/S*TAU;i?g.lineTo(x+Math.cos(u)*r,y+Math.sin(u)*r):g.moveTo(x+Math.cos(u)*r,y+Math.sin(u)*r)}g.closePath()}};
   // 1列ぶん。中心(x,y)・大きさ s の輪の中に、向き dir で並べる
   const row=(x,y,s,dir,lev,hue)=>{const L=chain(q,p.n);for(let k=0;k<L.length;k++){if(left--<0)return;const on=lev===1?clamp(grow-k):1;if(on<=0)return;const [u,h]=L[k],R=h*s*on;if(R<.0035)return;const d=dir+tw*k*(lev===1?1:.5),X=x+Math.cos(d)*(u-c)*s,Y=y+Math.sin(d)*(u-c)*s,f=k/Math.max(6,p.n*.6),C=a.c(hue+f*.55),w=.5+.5*Math.sin(t*1.1-k*.7+lev);
     path(X,Y,R,d);if(a.e.fill>.01&&R>.012){const G=g.createRadialGradient(X,Y,R*.25,X,Y,R);G.addColorStop(0,css(C,0));G.addColorStop(1,css(C,(.1+.24*w)*a.e.fill*density/lev));g.fillStyle=G;g.fill()}
     g.strokeStyle=css(C,(.5+.4*w)*(lev===1?1:.62)*mix(1,density,q.r<0?.9:.5));g.lineWidth=a.l*(lev===1?1.7:1)*(R<.02?.6:1);g.stroke();if(lev===1&&R<.03)glow(a.k(4))(g,X,Y,.014+R*.5,.5*w*density);
     if(lev<deep&&R>.02)row(X,Y,R/((bound(q)[1]-bound(q)[0])/2),S?d:d+(lev%2?1:-1)*(spin*2+PI/2),lev+1,hue+f*.55+.2)}};
   for(let j=0;j<p.m;j++)row(0,0,z,j/p.m*TAU+spin,1,j/p.m*.25+t*.012);
   // 収束する時だけ現れる、有限の境界
   if(conv){const h=(bound(q)[1]-bound(q)[0])/2*z,b=.6+.25*Math.sin(t*.8);for(const [m,al] of[[6,.1],[2.6,.25],[1.1,.9]]){path(0,0,S?h:h,spin);g.lineWidth=a.l*m;g.strokeStyle=css(a.k(4),al*b);g.stroke()}
    if(q.r!==0){const e=(limit(q)-c)*z;for(let j=0;j<p.m;j++){const d=j/p.m*TAU+spin;if(!p.twist||p.m===1)glow([255,255,255])(g,Math.cos(d)*e,Math.sin(d)*e,.035,.8)}}}},
  guide(g,label){const {q,c,z}=view(),p=a.p,x=v=>(v-c)*z,y=.0;g.strokeStyle='rgba(255,255,255,.75)';const Y=-.0;g.beginPath();const B=bound(q);g.moveTo(x(B[0]),Y);g.lineTo(x(B[1]),Y);g.stroke();for(let k=0;k<=Math.min(p.n,30);k++){const X=x(part(q,k));g.beginPath();g.moveTo(X,Y-6*a.g);g.lineTo(X,Y+6*a.g);g.stroke()}
   label('0',x(0),Y+18*a.g,'0');let last=x(0);for(let k=1;k<=Math.min(p.n,4);k++){const X=x(part(q,k));if(Math.abs(X-last)*a.u<36)break;label('s'+k,X,Y+(k%2?18:-18)*a.g,`S_${k}`);last=X}
   if(Math.abs(q.r)<1)label('S',x(limit(q)),Y-38*a.g,'S',{color:'#ffe2a0',size:1.2})}
 }},
 learn:{
  about:'はしからはしまでの線の上に、直径が $a,\\ ar,\\ ar^2,\\ \\cdots$（負の項は逆向き）の図形を順に置いています。画面に描けるのは有限の段数だけです。外の輪は、無限に足した時の範囲です。',
  tex(p){const ok=Math.abs(p.r)<1,o=[{note:'第n項までの部分和',tex:Math.abs(p.r-1)<1e-9?`S_n=${num(p.a)}\\,n`:`S_n=\\dfrac{${coef(p.a)}\\left\\{1-${p.r<0?`(${num(p.r)})`:num(p.r)}^{\\,n}\\right\\}}{1-${paren(p.r)}}`},{note:`いま描いている ${p.n} 項の和`,tex:`S_{${p.n}}\\fallingdotseq ${num(part(p,p.n),4)}`}];
   if(ok)o.push({note:'−1 < r < 1 なので収束する',tex:`\\lim_{n\\to\\infty}S_n=\\dfrac{a}{1-r}=\\dfrac{${num(p.a)}}{1-${paren(p.r)}}\\fallingdotseq ${num(limit(p),4)}`},{note:'まだ足りない分',tex:`S-S_{${p.n}}\\fallingdotseq ${num(limit(p)-part(p,p.n),5)}`});
   else o.push({note:p.r>=1?'r ≧ 1 なので、正の無限大に発散する':p.r===-1?'r = −1 なので、a と 0 をくり返す（振動）':'r < −1 なので、振動しながら広がる',tex:p.r>=1?'\\lim_{n\\to\\infty}S_n=\\infty':'\\lim_{n\\to\\infty}S_n\\ \\text{は存在しない}'});return o},
  table:p=>({head:['$n$','$ar^{n-1}$','$S_n$'],rows:[1,2,3,4,5,10,20,40].map(n=>[n,num(p.a*Math.pow(p.r,n-1),4),num(part(p,n),4)])}),
  ask:['公比を 0.5 から 0.9 へ近づけると、外の輪と初項の大きさの比はどう変わりますか。','公比を負にすると、となり合う図形はどんな位置関係になりますか。','公比を 1 以上にすると外の輪が消えます。なぜですか。'],
 },
 check(){const p={a:1.5,r:.7,n:40},L=chain(p,60);return[['直径の和が部分和',Math.abs(L.reduce((s,v)=>s+2*v[1],0)-part(p,60))<1e-9],['すき間なく並ぶ',L.slice(1).every((v,i)=>Math.abs(v[0]-v[1]-L[i][0]-L[i][1])<1e-9)],['境界に収まる',L.every(v=>v[0]+v[1]<=bound(p)[1]+1e-9)],['負の公比でも収まる',chain({a:1,r:-.9},50).every(v=>v[0]-v[1]>=-1e-9&&v[0]+v[1]<=1+1e-9)],['極限',Math.abs(part(p,200)-limit(p))<1e-9]]}
}};
