// 組合せの光タイル：2つのさいころの目36組を1枚ずつの花タイルにする。外の花びらの数＝大のさいころ、内の花びらの数＝小のさいころ
export default ({TAU,PI,clamp,mix,mod,num,frac,ease,css,blend,glow,line,dot,ring})=>{
 const RULE={sum:['目の和が K',(a,b,k)=>a+b===k],le:['目の和が K 以下',(a,b,k)=>a+b<=k],diff:['目の差が K',(a,b,k)=>Math.abs(a-b)===k],prod:['目の積が K の倍数',(a,b,k)=>a*b%k===0],max:['大きい方の目が K',(a,b,k)=>Math.max(a,b)===k],same:['同じ目',(a,b)=>a===b],less:['大の目が小の目より大きい',(a,b)=>a>b]};
 const RANGE={sum:[2,12],le:[2,12],diff:[0,5],prod:[2,6],max:[1,6],same:[1,12],less:[1,12]};
 const hit=(p,a,b)=>RULE[p.rule][1](a,b,p.k),all=()=>Array.from({length:36},(_,i)=>[Math.floor(i/6)+1,i%6+1]),name=p=>RULE[p.rule][0].replace('K',p.k);
 return {
 hint:'タイルを押すと、同じ仲間のタイルが光ります',colors:['#ffcf7a','#ff7fa8','#8a7bff','#43c8ff','#3fe0b0'],glow:.6,still:5,
 params:[
  {k:'rule',ja:'光らせる条件',type:'pick',opts:Object.entries({sum:'和が K',le:'和が K 以下',diff:'差が K',prod:'積が K の倍数',max:'大きい方が K',same:'同じ目',less:'大＞小'}),v:'sum',main:true},
  {k:'k',ja:'K の数',tex:'K',min:0,max:12,v:7,main:true,if:p=>p.rule!=='same'&&p.rule!=='less'},
  {k:'lay',ja:'ならべ方',type:'pick',opts:[['rhomb','ひし形（和が同じ目が横にならぶ）'],['grid','表のように'],['ring','輪にする']],v:'rhomb',main:true},
  {k:'auto',ja:'K を順に変えていく',type:'toggle',v:false,main:true,fixed:true},
  {k:'dim',ja:'光らないタイルの明るさ',min:0,max:.6,step:.02,v:.2,main:true,nice:[.08,.35]},
  {k:'roll',ja:'さいころをふる速さ',unit:'回/秒',min:0,max:8,step:.5,v:2,main:true},
  {k:'round',ja:'花びらの丸さ',min:.2,max:1,step:.05,v:.65},
 ],
 fix(p){const [a,b]=RANGE[p.rule];p.k=clamp(p.k,a,b)},
 presets:[
  {ja:'階段の夜明け',p:{rule:'le',k:6},colors:['#ff8a3c','#ff5fa2','#ffc861','#7a5cff','#ff4d3d']},
  {ja:'市松の庭',p:{rule:'prod',k:2,lay:'grid',dim:.12},colors:['#4be38a','#23c4a7','#b7f06a','#5aa9ff','#f6e58d']},
  {ja:'六つのぞろ目',p:{rule:'same',lay:'ring'},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#ff7a5c']},
  {ja:'二本の光',p:{rule:'diff',k:2,lay:'rhomb'},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#66e0ff']}],
 create(a){const lit=Array(36).fill(0);let time=0,rolls=0,last=[],good=0,step=0;
  const lay=(x,y)=>{const m=a.p.lay,W=Math.min(a.w*.96,1.7),H=Math.min(a.h*.95,1.7);if(m==='grid'){const s=Math.min(W/3,H/3);return{x:(y-3.5)*s,y:(x-3.5)*s,r:s*.47,sx:1,sy:1}}
   if(m==='ring'){const f=TAU*((y-1)/6+(x-1)/36*0)+ (x-1)*.17-PI/2,R=mix(.2,.88,(x-1)/5)*Math.min(W,H,1.05);return{x:Math.cos(f)*R*(W>1.3?1.25:1),y:Math.sin(f)*R,r:mix(.085,.16,(x-1)/5)*Math.min(1,W*1.02),sx:1,sy:1}}
   const u=W/6,v=H/6;return{x:(y-x)*u,y:(x+y-7)*v,r:1,sx:u,sy:v,rh:true}};
  return {
  changed(){},replay(){rolls=good=0;last=[]},
  step(dt){time+=dt;all().forEach(([x,y],i)=>lit[i]+=((hit(a.p,x,y)?1:0)-lit[i])*(1-Math.exp(-dt*6)));if(a.p.auto){step+=dt;if(step>2.2){step=0;const [lo,hi]=RANGE[a.p.rule];a.set('k',a.p.k>=hi?lo:a.p.k+1)}}},
  down(x,y){let b=null,d=.3;all().forEach(([p,q])=>{const L=lay(p,q),k=Math.hypot(L.x-x,L.y-y);if(k<d){d=k;b=[p,q]}});if(!b)return;const r=a.p.rule,[p,q]=b;if(r==='same'||r==='less'){a.set('rule','sum');a.set('k',p+q,true);return}a.set('k',r==='sum'||r==='le'?p+q:r==='diff'?Math.abs(p-q):r==='max'?Math.max(p,q):[6,5,4,3,2].find(k=>p*q%k===0)||2,true)},
  draw(g,t){g.globalCompositeOperation='lighter';const rate=a.p.roll,now=t*rate,cur=Math.floor(now),show=[];if(rate)for(let j=0;j<4;j++){const s=cur-j;if(s>=0){const h=Math.imul(s+1+a.seed*31,2654435761)>>>0;show.push([h>>>8&65535,(now-s)/3.2])}}const flash=Array(36).fill(0);show.forEach(([h,f])=>{const i=h%36;flash[i]=Math.max(flash[i],Math.max(0,1-f))});
   all().forEach(([x,y],i)=>{const L=lay(x,y),on=lit[i],s=(x+y-2)/10,c=a.line(s),c2=a.line(1-s),br=mix(a.e.dim,1,on)*(1-.1*on+.1*on*Math.sin(t*1.6-(x+y)*.6)),hi=blend(c,[255,255,255],.45),fl=flash[i];g.save();g.translate(L.x,L.y);const R=L.rh?Math.min(L.sx,L.sy)*.93:L.r;
     // タイル
     const shape=k=>{g.beginPath();if(L.rh){g.moveTo(0,-L.sy*k);g.lineTo(L.sx*k,0);g.lineTo(0,L.sy*k);g.lineTo(-L.sx*k,0);g.closePath()}else if(a.p.lay==='grid')g.rect(-R*k,-R*k,2*R*k,2*R*k);else g.arc(0,0,R*k,0,TAU)};
     shape(.95);const G=g.createRadialGradient(0,0,0,0,0,L.rh?L.sx:R*1.3);G.addColorStop(0,css(c,br*.5+fl*.25));G.addColorStop(.6,css(c,br*.2+fl*.1));G.addColorStop(1,css(c2,br*.12));g.fillStyle=G;g.fill();g.strokeStyle=css(hi,br*.85+fl*.4);g.lineWidth=a.l*(1+on);g.stroke();for(let k=1;k<4;k++){shape(.95-k*.075);g.strokeStyle=css(c,br*(.42-k*.09));g.lineWidth=a.l*.8;g.stroke()}
     const petals=(n,r,w,cc,turn)=>{for(let q=0;q<n;q++){g.save();g.rotate(TAU*q/n+turn);g.beginPath();g.moveTo(r*.1,0);g.bezierCurveTo(r*.35,-w,r*.8,-w*a.e.round*1.2,r,0);g.bezierCurveTo(r*.8,w*a.e.round*1.2,r*.35,w,r*.1,0);const P=g.createLinearGradient(0,0,r,0);P.addColorStop(0,css(blend(cc,[255,255,255],.6),br*.75));P.addColorStop(1,css(cc,br*.22));g.fillStyle=P;g.fill();g.strokeStyle=css(blend(cc,[255,255,255],.35),Math.min(1,br*1.1+fl*.3));g.lineWidth=a.l*1.1;g.stroke();g.restore()}};
     const z=-PI/2+on*Math.sin(t*.5+i)*.12;petals(x,R*.72,R*.72*Math.min(.42,1.35/Math.max(x,2.6)),c,z);petals(y,R*.36,R*.36*Math.min(.45,1.5/Math.max(y,2.6)),c2,z+PI/7);
     if(on>.02)glow(hi)(g,0,0,R*.3,on*.8);if(fl>0){g.strokeStyle=css([255,255,255],fl*.9);g.lineWidth=a.l*2;shape(.95+.12*(1-fl));g.stroke()}g.restore()})},
  guide(g,label){const s=a.p.lay==='rhomb'?.8:.85;all().forEach(([x,y],i)=>{const L=lay(x,y),d=L.rh?L.sy*.62:L.r*.72;if(L.r*a.u<30&&!L.rh)return;label('t'+i,L.x,L.y+d,`(${x},${y})`,{size:clamp((L.rh?L.sx*a.u:L.r*a.u)/75,.5,.9)*s,color:lit[i]>.5?'#ffd27a':'#b9c3cc'})})}
 }},
 learn:{
  about:'大小2つのさいころを1回ずつふります。タイルの外の花びらが大、内の花びらが小の目です。36組のどれが出ることも、同様に確からしいとします。',
  tex(p){const L=all().filter(([a,b])=>hit(p,a,b)),n=L.length;return[{note:`${name(p)}になる組`,tex:n?`\\begin{gathered}${Array.from({length:Math.ceil(n/4)},(_,i)=>L.slice(i*4,i*4+4).map(v=>`(${v})`).join('\\ ')).slice(0,5).join('\\\\')}${n>20?'\\\\ \\cdots':''}\\end{gathered}`:'\\text{なし}'},{note:'確率',tex:`\\dfrac{\\text{条件に合う場合の数}}{\\text{すべての場合の数}}=\\dfrac{${n}}{36}${n&&n<36&&frac(n,36)!==`\\dfrac{${n}}{36}`?'='+frac(n,36):n===36?'=1':n?'':'=0'}`},{note:'起こらない確率',tex:`1-\\dfrac{${n}}{36}=\\dfrac{${36-n}}{36}`}]},
  table(p){if(p.rule==='same'||p.rule==='less')return{head:['条件','組の数','確率'],rows:['same','less'].map(r=>{const n=all().filter(([a,b])=>hit({...p,rule:r},a,b)).length;return[RULE[r][0],n,`$${frac(n,36)}$`]}),on:p.rule==='same'?0:1};const [lo,hi]=RANGE[p.rule],K=Array.from({length:hi-lo+1},(_,i)=>lo+i);return{head:['$K$','組の数','確率'],rows:K.map(k=>{const n=all().filter(([a,b])=>hit({...p,k},a,b)).length;return[k,n,`$${frac(n,36)||0}$`]}),on:p.k-lo}},
  ask:['和がいくつになる組が、いちばん多いですか。ひし形のならびを見て、理由も説明しましょう。','$(2,5)$ と $(5,2)$ を別の場合として数えるのは、なぜですか。','「和が $6$ 以下」と「和が $7$ 以上」の確率をたすと、いくつになりますか。']
 },
 check(){const c=p=>all().filter(([a,b])=>hit(p,a,b)).length;return[['全部で36組',new Set(all().map(String)).size===36],['和が7は6通り',c({rule:'sum',k:7})===6],['和の合計は36通り',Array.from({length:11},(_,i)=>c({rule:'sum',k:i+2})).reduce((s,v)=>s+v,0)===36],['同じ目は6通り、大＞小は15通り',c({rule:'same'})===6&&c({rule:'less'})===15]]}
}};
