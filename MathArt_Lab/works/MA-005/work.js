// ひかりのリボン時計：12本のリボンの長さを、同じ大きさのブロックで測る。真ん中の時計の針がさす所のリボンが光る
export default ({TAU,PI,clamp,mix,mod,css,blend,glow,noise,line})=>{
 const R0=.36,U=.066,MAX=9; // リボンの始まりの半径／ブロック1こ分の長さ／いちばん長いリボン
 const len=v=>v*U,ang=i=>i/12*TAU-PI/2;
 const minute=p=>p.half==='half'?30:0,hourAng=(h,m)=>((h%12)+m/60)/12*TAU-PI/2,minAng=m=>m/60*TAU-PI/2;
 const clean=v=>Array.isArray(v)&&v.length===12&&v.every(Number.isFinite)?v.map(n=>clamp(Math.round(n),1,MAX)):undefined;
 const say=(h,m)=>`${h}じ${m?'はん':''}`;
 return {
 hint:'リボンの 先を ひっぱると のびます',colors:['#ff6f9f','#ffb457','#ffe58a','#3fd8c0','#4aa3ff','#9a7bff'],glow:.65,still:6,
 params:[
  {k:'h',ja:'なんじ',min:1,max:12,v:10,unit:'じ',main:true,if:p=>!p.run},
  {k:'half',ja:'ちょうど・はん',type:'pick',opts:[['just','ちょうど'],['half','はん']],v:'just',main:true,if:p=>!p.run},
  {k:'run',ja:'とけいを すすめる',type:'toggle',v:false,main:true,fixed:true},
  {k:'block',ja:'ブロックで はかる',type:'toggle',v:false,main:true},
  {k:'form',ja:'リボンの かたち',type:'pick',opts:[['silk','きぬ'],['petal','花びら'],['bead','ひかりの つぶ']],v:'silk',main:true},
  {k:'wide',ja:'リボンの はば',min:.3,max:1.6,step:.05,v:1,main:true,nice:[.6,1.5]},
  {k:'wave',ja:'ゆれ',min:0,max:1,step:.05,v:.5,nice:[.2,.9]},
  {k:'same',ja:'ながさを そろえる',type:'action',main:true,run:a=>a.set('len',Array(12).fill(6),true)},
  {k:'steps',ja:'だんだん ながく',type:'action',main:true,run:a=>a.set('len',[1,2,3,3,4,5,5,6,7,8,8,9],true)},
  {k:'len',ja:'リボンの ながさ',type:'data',v:[9,6,8,5,7,4,8,6,9,5,7,8],clean},
 ],
 presets:[
  {ja:'三じの 花',p:{h:3,form:'petal',wide:1.4,len:[8,5,8,5,8,5,8,5,8,5,8,5]},colors:['#ff8fb8','#ffd3e4','#ff5d8f','#ffb0d0','#c79bff','#ffe3ef']},
  {ja:'ぐるぐる かいだん',p:{h:12,half:'just',block:true,len:[1,2,3,3,4,5,5,6,7,8,8,9],wide:1.3},colors:['#2de2c5','#3aa0ff','#5b6bff','#8a6bff','#c79bff','#ff8fd8']},
  {ja:'九じの 花火',p:{h:9,half:'half',form:'bead',wide:1.6,len:[9,7,9,7,9,7,9,7,9,7,9,7]},colors:['#ffd773','#ff9a4d','#ff5d5d','#ffb347','#fff1c9','#ff7ac0']},
  {ja:'よるの とけい',p:{h:7,half:'half',wide:.6,wave:1,len:[9,8,7,8,9,8,7,8,9,8,7,8]},colors:['#2b7bff','#0fd4ff','#5b5bff','#b6f5ff','#2be0a8','#8a6bff']}],
 create(a){let L=[],clock=0,H=null,M=null;const now=()=>a.p.run?(()=>{const n=Math.floor(clock)%24;return{h:Math.floor(n/2)||12,m:n%2*30}})():{h:a.p.h,m:minute(a.p)};
  const near=(x,y)=>x-Math.round((x-y)/TAU)*TAU;
  const ribbon=(i,s,off,t)=>{const l=L[i],w=.074*a.e.wide*(a.p.form==='petal'?Math.sin(PI*clamp(s*.92+.08))**.8*1.7:.6+.4*Math.sin(PI*clamp(s*1.05))),q=ang(i),bend=a.e.wave*(.05*Math.sin(s*3.2-t*.9+i*1.7)+.02*Math.sin(s*8-t*1.6+i))*s,d=R0+l*s,z=off*w*(1+.35*a.e.wave*Math.sin(s*5-t*1.1+i*2+off))+bend*l;return[Math.cos(q)*d-Math.sin(q)*z,Math.sin(q)*d+Math.cos(q)*z]};
  return {
  facts:()=>now(),
  step(dt){if(!L.length)L=Array(12).fill(0);const k=1-Math.exp(-dt*4);a.p.len.forEach((v,i)=>L[i]+=(len(v)-L[i])*k);if(a.p.run)clock+=dt*.4;else clock=(a.p.h%12)*2+(a.p.half==='half'?1:0);
   const {h,m}=now(),q=hourAng(h,m),z=minAng(m),j=1-Math.exp(-dt*3.5);H=H==null?q-1.5:H+(q-near(H,q))*j+near(H,q)-H;M=M==null?z-2.5:M+(z-near(M,z))*j+near(M,z)-M},
  handles(){const {h,m}=now(),o=a.p.len.map((v,i)=>({id:'r'+i,x:Math.cos(ang(i))*(R0+len(v)),y:Math.sin(ang(i))*(R0+len(v)),move(x,y){const n=clamp(Math.round((x*Math.cos(ang(i))+y*Math.sin(ang(i))-R0)/U),1,MAX);if(n!==a.p.len[i])a.set('len',a.p.len.map((w,j)=>j===i?n:w))}}));if(!a.p.run){const q=hourAng(h,m),z=minAng(m);
    o.push({id:'h',x:Math.cos(q)*.17,y:Math.sin(q)*.17,move(x,y){const n=mod(Math.round((Math.atan2(y,x)+PI/2)/TAU*24),24);a.set('h',Math.floor(n/2)||12);a.set('half',n%2?'half':'just')}},{id:'m',x:Math.cos(z)*.285,y:Math.sin(z)*.285,move(x,y){a.set('half',y>0?'half':'just')}})}return o},
  down(x,y){const d=Math.hypot(x,y);if(d<R0||d>1.1)return;const i=mod(Math.round((Math.atan2(y,x)+PI/2)/TAU*12),12),n=clamp(Math.round((d-R0)/U),1,MAX);a.set('len',a.p.len.map((w,j)=>j===i?n:w))},
  draw(g,t){if(!L.length)return;const {h,m}=now(),wh=[255,255,255];g.globalCompositeOperation='lighter';
   // 広がる光の輪（ブロックの長さごと）
   const far=Math.hypot(a.w,a.h);for(let i=0;R0+i*U<far;i++){const r=R0+i*U,b=.17+.13*Math.sin(i*.55-t*.8);g.beginPath();for(let j=0;j<=72;j++){const q=j/72*TAU,z=r+.018*a.e.wave*Math.sin(q*6+t*.4+i*.35)*Math.min(3,.6+i*.12);j?g.lineTo(Math.cos(q)*z,Math.sin(q)*z):g.moveTo(Math.cos(q)*z,Math.sin(q)*z)}g.strokeStyle=css(a.c(i*.06),b*(i<=MAX?1:.7));g.lineWidth=a.l;g.stroke()}
   for(let i=0;i<12;i++){let d=Math.abs(near(H,ang(i))-ang(i))/(TAU/12);const on=clamp(1.15-d),c=a.k(i),v=a.p.len[i],b=.5+.5*on+.12*Math.sin(t*.9+i),n=28;
    if(a.p.form==='bead'){for(let k=0;k<v*3;k++){const s=(k+.5)/(v*3),r=(.012+.016*Math.sin(PI*s))*a.e.wide*2;for(const o of[-.7,.7]){const [x,y]=ribbon(i,s,o,t);glow(c)(g,x,y,r*1.3,.55*b*(.55+.45*Math.sin(t*2-k*.5+i)))}const [x,y]=ribbon(i,s,0,t);glow(c)(g,x,y,r*1.5,.5*b)}}
    else{g.beginPath();for(let k=0;k<=n;k++){const q=ribbon(i,k/n,-1,t);k?g.lineTo(...q):g.moveTo(...q)}for(let k=n;k>=0;k--)g.lineTo(...ribbon(i,k/n,1,t));g.closePath();const G=g.createRadialGradient(0,0,R0,0,0,R0+Math.max(.01,L[i]));G.addColorStop(0,css(c,.08*b));G.addColorStop(.75,css(c,.42*b));G.addColorStop(1,css(blend(c,wh,.25),.75*b));g.fillStyle=G;g.fill();
     g.beginPath();for(let o=0;o<=8;o++)for(let k=0;k<=n;k++){const q=ribbon(i,k/n,o/4-1,t);k?g.lineTo(...q):g.moveTo(...q)}g.strokeStyle=css(blend(c,wh,.35),.42*b);g.lineWidth=a.l;g.stroke()}
    if(a.p.block){g.beginPath();for(let k=0;k<=v;k++){const p=ribbon(i,k/v,-1.15,t),q=ribbon(i,k/v,1.15,t);g.moveTo(...p);g.lineTo(...q)}g.strokeStyle=css(wh,.85);g.lineWidth=a.l*1.6;g.stroke()}
    const e=ribbon(i,1,0,t);glow(c)(g,...e,.07+.05*on,.8);if(on>0)for(let k=0;k<4;k++){const q=ribbon(i,mod(t*.35+k/4,1),0,t);glow(blend(c,wh,.5))(g,...q,.04,on)}}
   // 時計
   g.strokeStyle=css(wh,.5);g.lineWidth=a.l*1.3;for(const r of[R0-.02,R0-.035]){g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()}for(let i=0;i<12;i++){const q=ang(i);a.text(g,String(i||12),Math.cos(q)*(R0-.075),Math.sin(q)*(R0-.075),.046,css(blend(a.k(i),wh,.55),.95))}
   for(const [q,l,w,c] of[[H,.175,.02,a.k(((h%12)))],[M,.26,.011,wh]]){const x=Math.cos(q),y=Math.sin(q),G=g.createLinearGradient(0,0,x*l,y*l);G.addColorStop(0,css(c,.35));G.addColorStop(1,css(blend(c,wh,.5),1));g.fillStyle=G;g.beginPath();g.moveTo(-y*w*.5-x*.03,x*w*.5-y*.03);g.lineTo(-y*w+x*l*.72,x*w+y*l*.72);g.lineTo(x*l,y*l);g.lineTo(y*w+x*l*.72,-x*w+y*l*.72);g.lineTo(y*w*.5-x*.03,-x*w*.5-y*.03);g.closePath();g.fill();glow(c)(g,x*l,y*l,.05,.8)}glow(wh)(g,0,0,.05,1)},
  guide(g,label){g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=a.g;for(let i=0;i<=MAX;i++){g.beginPath();g.arc(0,0,R0+i*U,0,TAU);g.stroke()}a.p.len.forEach((v,i)=>{const d=R0+len(v)+.055;label('r'+i,Math.cos(ang(i))*d,Math.sin(ang(i))*Math.min(d,a.h-.04),String(v),{size:1.05})})}
 }},
 learn:{live:true,
  about:'リボンの ながさは、おなじ ブロック なんこぶんかで くらべます。{本当|ほんとう}の cm では ありません。',
  tex(p,f){const h=f.h||p.h,m=f.m??minute(p),l=p.len,i=h%12,x=Math.max(...l),n=Math.min(...l),name=v=>l.map((q,j)=>q===v?j||12:0).filter(Boolean);return[{note:'いまの {時計|とけい}は',tex:`\\text{${say(h,m)}}`},{note:`${h}の ところの リボンは ブロック ${l[i]}こぶん`,tex:String(l[i])},{note:x===n?'どの リボンも おなじ ながさ':`いちばん ながい（${name(x).join('、')}の ところ）と、いちばん みじかい（${name(n).join('、')}の ところ）の ちがい`,tex:`${x}-${n}=${x-n}`}]},
  table:p=>({head:['リボンの ばしょ',...Array.from({length:12},(_,i)=>i+1)],rows:[['ブロックの {数|かず}',...Array.from({length:12},(_,i)=>p.len[(i+1)%12])]]}),
  ask:['おなじ ながさの リボンを 見つけよう。','ながい はりが 6を さすと、なんじはん？','ブロック 3こぶんだけ ながい リボンを つくってみよう。']
 },
 check(){return[['3時の針は右、6時の針は下',Math.abs(hourAng(3,0))<1e-9&&Math.abs(hourAng(6,0)-PI/2)<1e-9],['「はん」では短い針が数字の間、長い針が6',Math.abs(hourAng(3,30)-(hourAng(3,0)+hourAng(4,0))/2)<1e-9&&Math.abs(minAng(30)-PI/2)<1e-9],['いちばん長いリボンも画面に入る',R0+len(MAX)<1]]}
}};
