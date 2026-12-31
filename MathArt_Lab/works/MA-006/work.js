// みんなの星空：1ぴょう＝1この星。色ごとの星をならべて、数のちがいを夜空の形にする
export default ({TAU,PI,clamp,mix,css,blend,glow,noise,easeOut})=>{
 const K=5,keys=['c0','c1','c2','c3','c4'],tips=[4,5,6,8,3],MAX=12; // 色ごとに、とんがりの数も変える
 const counts=p=>keys.map(k=>p[k]),total=p=>counts(p).reduce((x,y)=>x+y,0);
 const names=['4つの とんがり','5つの とんがり','6つの とんがり','8つの とんがり','3つの とんがり'];
 return {
 hint:'空を おすと、ねがいのほしが 1つ のぼります',colors:['#ffd36b','#ff7fb0','#7fd8ff','#a58bff','#7df0b4'],glow:.75,still:7,
 params:[
  {k:'pick',ja:'ねがいの いろ',type:'pick',opts:[[-1,'おした れつ'],[0,'1'],[1,'2'],[2,'3'],[3,'4'],[4,'5']],v:-1,main:true,fixed:true},
  {k:'form',ja:'ならべかた',type:'pick',opts:[['row','れつ'],['fan','おうぎ'],['swirl','うず'],['free','じゆう']],v:'row',main:true},
  ...keys.map((k,i)=>({k,ja:`${i+1}ばんめの いろ`,min:0,max:MAX,v:[7,10,5,8,3][i],unit:'こ',main:true,nice:[2,12]})),
  {k:'back',ja:'空を からに する',type:'action',main:true,run:a=>keys.forEach((k,i)=>a.set(k,0,i===K-1))},
  {k:'link',ja:'ほしを むすぶ せん',min:0,max:1,step:.05,v:.6},
  {k:'big',ja:'ほしの 大きさ',min:.5,max:1.8,step:.05,v:1,nice:[.8,1.4]},
  {k:'milk',ja:'天の川',min:0,max:1,step:.05,v:.6},
 ],
 presets:[
  {ja:'うずまく ねがい',p:{form:'swirl',c0:12,c1:10,c2:11,c3:9,c4:12,link:.8},colors:['#ffe9a8','#ff9a76','#ff5fa2','#8a6bff','#66d9ff']},
  {ja:'おうぎの 空',p:{form:'fan',c0:6,c1:9,c2:12,c3:9,c4:6},colors:['#2de2c5','#7cc8ff','#ffffff','#c79bff','#ff8fd8']},
  {ja:'おなじ {数}'.replace('{数}','かず'),p:{c0:8,c1:8,c2:8,c3:8,c4:8,big:1.3},colors:['#ff5d5d','#ffb347','#ffe66b','#5be08a','#5aa9ff']},
  {ja:'じゆうな 空',p:{form:'free',c0:10,c1:12,c2:9,c3:11,c4:8,milk:1,link:.35},colors:['#ffffff','#ffd98a','#9fd8ff','#c7b0ff','#ff9ac0']}],
 create(a){const R=a.random('sky'),dust=Array.from({length:520},()=>[R(),R.normal(),R(),R()*9]),spot=[];for(let i=0;i<K*MAX;i++){let b=null,d=-1;for(let k=0;k<14;k++){const q=[R(),R()],m=Math.min(9,...spot.map(s=>Math.hypot((s[0]-q[0])*1.6,s[1]-q[1])));if(m>d){d=m;b=q}}spot.push(b)}let S=[],T=0,from=null,wave=[],voter=0;
  const col=i=>(i-(K-1)/2);
  const goal=(c,j,n)=>{const p=a.p,w=a.w,h=a.h,s=c*MAX+j;
   if(p.form==='row'){const dx=Math.min(w*.36,.34),dy=Math.min(h*1.62/MAX,.2);return[col(c)*dx*(w>1.3?1.6:1)+.02*Math.sin(j*1.9+c),h*.74-(j+.5)*dy]}
   if(p.form==='fan'){const q=-PI/2+col(c)*Math.min(.52,.36*w),r=.34+(j+.5)*(1.52-.34)/MAX*Math.min(1,h);return[Math.cos(q)*r,h*.84+Math.sin(q)*r]}
   if(p.form==='swirl'){const q=c/K*TAU+j*.27+T*.05,r=.14+(j+.5)*.8/MAX;return[Math.cos(q)*r*Math.min(1.25,Math.max(1,w*.8)),Math.sin(q)*r]}
   const q=spot[s];return[(q[0]*2-1)*w*.9,(q[1]*2-1)*h*.72-h*.08]};
  const star=(g,x,y,r,n,rot)=>{g.beginPath();for(let i=0;i<n*2;i++){const q=rot+i/n*PI-PI/2,z=i%2?r*(n===3?.36:n===8?.55:.4):r;i?g.lineTo(x+Math.cos(q)*z,y+Math.sin(q)*z):g.moveTo(x+Math.cos(q)*z,y+Math.sin(q)*z)}g.closePath()};
  return {
  replay(){S=[]},
  step(dt){T+=dt;const p=a.p;for(let c=0;c<K;c++){const n=p[keys[c]],L=S[c]||(S[c]=[]);while(L.length<n){const j=L.length,s=from||[goal(c,j,n)[0]*.5,a.h*1.15];L.push({x:s[0],y:s[1],f:0,d:from?0:(j*.12+c*.05),sx:s[0],sy:s[1]});from=null}while(L.length>n)L.pop();
    L.forEach((q,j)=>{if((q.d-=dt)>0)return;const [x,y]=goal(c,j,n);if(q.f<1){q.f=Math.min(1,q.f+dt/1.7);const e=easeOut(q.f),b=Math.sin(e*PI)*.18*(j%2?1:-1);q.x=mix(q.sx,x,e)+b;q.y=mix(q.sy,y,e);if(q.f>=1)wave.push([x,y,0,c])}else{const k=1-Math.exp(-dt*3);q.x+=(x-q.x)*k;q.y+=(y-q.y)*k}})}wave=wave.filter(w=>(w[2]+=dt)<1.4)},
  down(x,y){const p=a.p;let c=p.pick;if(c<0){let b=9;S.forEach((L,i)=>{const n=p[keys[i]],top=goal(i,Math.min(n,MAX-1),n+1);for(let j=0;j<Math.max(1,n);j++){const q=n?goal(i,j,n):top,d=p.form==='row'?Math.abs(q[0]-x):Math.hypot(q[0]-x,q[1]-y);if(d<b){b=d;c=i}}})}if(c<0||p[keys[c]]>=MAX)return;from=[x,y];a.set(keys[c],p[keys[c]]+1)},
  draw(g,t){const p=a.p;g.globalCompositeOperation='lighter';
   // 天の川（数には入れない、とても小さい点）
   const m=a.e.milk;if(m>0){g.save();g.rotate(-Math.atan2(a.h*.55,a.w*1.05));for(const [wd,al] of[[.5,.1],[.3,.12],[.14,.12]]){const G=g.createLinearGradient(0,-wd-.08,0,wd-.08);G.addColorStop(0,css(a.k(3),0));G.addColorStop(.5,css(blend(a.k(3),a.k(2),.5),al*m));G.addColorStop(1,css(a.k(2),0));g.fillStyle=G;g.fillRect(-3,-wd-.08,6,wd*2)}g.restore();for(const [u,v,b,s] of dust){const X=(u*2-1),x=X*a.w*1.05,y=-X*a.h*.55-.1+v*.24*(1+.4*Math.sin(X*4));g.globalAlpha=m*(.15+.5*b)*(.7+.3*Math.sin(t*.7+s));g.fillStyle=css(blend(a.c(u),[255,255,255],.6));g.fillRect(x,y,a.l*(.8+1.3*b*b),a.l*(.8+1.3*b*b))}g.globalAlpha=1}
   // 山なみ
   for(let k=0;k<5;k++){g.beginPath();for(let i=0;i<=60;i++){const x=(i/30-1)*a.w,y=a.h*(.87+.03*k)-.09*(1-k*.13)*(noise(x*1.3+k*7,k)+.4*noise(x*3+k*3,9));i?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=css(a.c(.4+k*.07),.4-.05*k);g.lineWidth=a.l;g.stroke()}
   S.forEach((L,c)=>{const C=a.k(c),q=L.filter(s=>s.f>=1),big=(p.form==='row'?.068:.058)*a.e.big*Math.min(1,.55+a.w*.45);
    if(q.length>1&&a.e.link>0&&p.form!=='free'){for(const o of[0,1,2]){g.beginPath();q.forEach((s,i)=>{if(!i)return g.moveTo(s.x,s.y);const l=q[i-1],b=(o-1)*.03*Math.sin(t*.7+i+c);g.quadraticCurveTo((l.x+s.x)/2+b,(l.y+s.y)/2+b,s.x,s.y)});g.strokeStyle=css(C,a.e.link*(o===1?.75:.35));g.lineWidth=a.l;g.stroke()}}
    if(p.form==='free'&&a.e.link>0&&q.length>1){g.beginPath();const done=[q[0]],rest=q.slice(1);while(rest.length){let b=9,A,B;for(const s of done)for(const r of rest){const d=Math.hypot(s.x-r.x,s.y-r.y);if(d<b){b=d;A=s;B=r}}g.moveTo(A.x,A.y);g.lineTo(B.x,B.y);done.push(B);rest.splice(rest.indexOf(B),1)}g.strokeStyle=css(C,a.e.link*.6);g.lineWidth=a.l;g.stroke()}
    L.forEach((s,j)=>{if(s.d>0)return;const tw=.82+.18*Math.sin(t*1.5+j*1.3+c*2),r=big*(s.f<1?.7:1)*(.95+.08*tw);if(s.f<1){g.beginPath();g.moveTo(s.x,s.y);g.lineTo(s.x+(s.sx-s.x)*.3,s.y+(s.sy-s.y)*.3);g.strokeStyle=css(C,.5*(1-s.f));g.lineWidth=a.l*2;g.stroke()}
     glow(C)(g,s.x,s.y,r*2.5,.42*tw);star(g,s.x,s.y,r,tips[c],.12*Math.sin(t*.6+j+c));g.fillStyle=css(C,.5);g.fill();g.strokeStyle=css(blend(C,[255,255,255],.5),.95);g.lineWidth=a.l*1.2;g.stroke();star(g,s.x,s.y,r*.45,tips[c],0);g.fillStyle=css([255,255,255],.38*tw);g.fill()})});
   for(const [x,y,q,c] of wave){g.strokeStyle=css(a.k(c),.6*(1-q/1.4)**2);g.lineWidth=a.l;g.beginPath();g.arc(x,y,.04+.22*easeOut(q/1.4),0,TAU);g.stroke()}},
  guide(g,label){const p=a.p,n=counts(p),mx=Math.max(...n);S.forEach((L,c)=>{if(!L.length)return;const e=L[L.length-1];if(p.form==='free')L.forEach((s,j)=>label(`s${c}_${j}`,s.x+.06,s.y-.05,String(c+1),{size:.65}));else label('n'+c,e.x,e.y-.13,String(n[c]),{size:1.35,color:n[c]===mx?'#ffd27a':'#fff'});if(p.form==='row')label('b'+c,L[0].x,a.h*.8,`\\text{${c+1}ばん}`,{size:.8})});if(p.form==='row'){g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=a.g;for(let j=0;j<=mx;j+=5){const y=a.h*.74-j*Math.min(a.h*1.62/MAX,.2);g.beginPath();g.moveTo(-a.w*.9,y);g.lineTo(a.w*.9,y);g.stroke()}}}
 }},
 learn:{
  about:'ひとりが 1つだけ えらぶと、{星|ほし} 1こが ひとりぶんに なります。',
  tex(p){const n=counts(p),x=Math.max(...n),y=Math.min(...n),w=v=>n.map((q,i)=>q===v?`${i+1}ばん`:0).filter(Boolean).join('、');return[{note:'{星|ほし}は ぜんぶで',tex:`${n.join('+')}=${total(p)}`},x===y?{note:'どの いろも おなじ {数|かず}'}:{note:`いちばん おおいのは ${w(x)}、すくないのは ${w(y)}。ちがいは`,tex:`${x}-${y}=${x-y}`}]},
  table:p=>({head:['いろ','{星|ほし}の かたち','{星|ほし}の {数|かず}'],rows:counts(p).map((n,i)=>[`${i+1}ばん`,names[i],n])}),
  ask:['いちばん おおい いろは どれ？　「れつ」で たしかめよう。','「じゆう」に すると、くらべやすい？　くらべにくい？','みんなで すきな いろの {星|ほし}を 1つずつ あげてみよう。']
 },
 check(){const p={c0:3,c1:0,c2:12,c3:5,c4:1};return[['色ごとの星の合計',total(p)===21],['色ごとに星の形がちがう',new Set(tips).size===K]]}
}};
