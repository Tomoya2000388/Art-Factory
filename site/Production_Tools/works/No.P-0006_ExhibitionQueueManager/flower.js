// 券の花。券の番号ごとに違う花が、グループの人数だけ咲く。つぼみ＝抽選の結果待ち、満開＝入れる券、舞い上がる＝入場した、散る＝落選
//   garden(canvas, {colors}) → {set({seed,count,state}), colors(3色), stop()}   state: 'bloom' | 'bud' | 'fly' | 'fall' | 'rest'
const TAU=Math.PI*2,mix=(a,b,k)=>a+(b-a)*k,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=k=>1-(1-clamp(k))**3;
const seedOf=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
export const random=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),css=(c,a=1)=>`rgba(${c.map(v=>Math.round(clamp(v,0,255)))},${a})`,blend=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
// 暗くしながら、鮮やかにする（花の奥の色）
export const rich=(c,k)=>{const m=(c[0]+c[1]+c[2])/3;return c.map(v=>clamp((m+(v-m)*1.75)*k,0,255))};
// 花の種類：[外から内への輪ごとの枚数], 花びらの幅, 先の形（0丸い 1とがる -1切れこみ）, 内側ほど小さくなる割合
export const KINDS=[
 {rings:[8],w:.62,tip:-1,step:1,core:.17},            // コスモス
 {rings:[9,8,7,6,5],w:.86,tip:0,step:.83,core:.05},    // 牡丹
 {rings:[21,19,15,11],w:.25,tip:.55,step:.85,core:.1}, // ガーベラ
 {rings:[5,5],w:1.0,tip:0,step:.72,core:.13},          // 芥子
 {rings:[6,6],w:.5,tip:1,step:.84,core:.09},           // 百合
 {rings:[12,11,9,7],w:.44,tip:.8,step:.82,core:.08}    // 睡蓮
];
export const PW=150,PH=240;
// 花びら1枚の絵。下の中央が付け根
export function petal(rnd,kind,base,tip,deep){
 const c=document.createElement('canvas');c.width=PW;c.height=PH;const g=c.getContext('2d'),w=PW*.47*Math.min(1,kind.w*1.25+.12),x=PW/2,b=PH-3,t=6,lean=(rnd()-.5)*12;
 const path=new Path2D;path.moveTo(x-5,b);path.bezierCurveTo(x-w*.55,b-PH*.22,x-w*1.28,b-PH*.52,x-w*.86+lean,t+PH*.2);
 if(kind.tip<0){path.bezierCurveTo(x-w*.72,t+4,x-w*.4,t,x-w*.22+lean,t+5);path.quadraticCurveTo(x-w*.1,t+15,x+lean*.5,t+9);path.quadraticCurveTo(x+w*.14,t+18,x+w*.26+lean,t+6);path.bezierCurveTo(x+w*.5,t,x+w*.74,t+8,x+w*.86+lean,t+PH*.2)}
 else{const k=mix(.62,.05,kind.tip);path.bezierCurveTo(x-w*k,t+8*(1-kind.tip),x-w*k*.5,t,x+lean,t);path.bezierCurveTo(x+w*k*.5,t,x+w*k,t+8*(1-kind.tip),x+w*.86+lean,t+PH*.2)}
 path.bezierCurveTo(x+w*1.28,b-PH*.52,x+w*.55,b-PH*.22,x+5,b);path.closePath();
 const fill=g.createLinearGradient(0,b,0,t);fill.addColorStop(0,css(blend(deep,[0,0,0],.55)));fill.addColorStop(.2,css(deep));fill.addColorStop(.58,css(base));fill.addColorStop(1,css(tip));g.fillStyle=fill;g.fill(path);
 g.save();g.clip(path);
 const side=g.createLinearGradient(x-w,0,x+w,0);side.addColorStop(0,'rgba(0,0,0,.42)');side.addColorStop(.3,'rgba(0,0,0,0)');side.addColorStop(.62,'rgba(255,255,255,.10)');side.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=side;g.fillRect(0,0,PW,PH);
 for(let i=0;i<34;i++){const k=(i+rnd())/34*2-1,d=rnd();g.beginPath();g.moveTo(x+k*3,b);g.bezierCurveTo(x+k*w*.7,b-PH*.3,x+k*w*1.2,b-PH*.55,x+k*w*(.95-.2*Math.abs(k))+lean,t+PH*.12*Math.abs(k)+d*26);g.strokeStyle=d>.5?css(blend(tip,[255,255,255],.35),.20):css(deep,.34);g.lineWidth=.6+rnd()*.9;g.stroke()}
 g.restore();g.strokeStyle=css(blend(tip,[255,255,255],.5),.34);g.lineWidth=1.1;g.stroke(path);return c;
}
function leaf(rnd,tone){
 const c=document.createElement('canvas');c.width=PW;c.height=PH;const g=c.getContext('2d'),x=PW/2,b=PH-2,w=PW*(.2+rnd()*.12),p=new Path2D;p.moveTo(x,b);p.bezierCurveTo(x-w*1.5,b-PH*.3,x-w,b-PH*.7,x+6,4);p.bezierCurveTo(x+w,b-PH*.7,x+w*1.5,b-PH*.3,x,b);
 const f=g.createLinearGradient(x-w,b,x+w,0);f.addColorStop(0,css(blend(tone,[0,0,0],.82)));f.addColorStop(1,css(blend(tone,[0,0,0],.5)));g.fillStyle=f;g.fill(p);g.save();g.clip(p);g.strokeStyle=css(blend(tone,[255,255,255],.3),.26);g.lineWidth=1;g.beginPath();g.moveTo(x,b);g.quadraticCurveTo(x-4,PH/2,x+6,4);g.stroke();for(let i=1;i<12;i++){const y=b-i*PH/13;g.beginPath();g.moveTo(x,y);g.lineTo(x-w*1.3,y-26);g.moveTo(x,y);g.lineTo(x+w*1.3,y-26);g.stroke()}g.restore();return c;
}
export function garden(canvas,{colors=['#ff4f9a','#ff9a3d','#5b7bff'],height=.47,still=matchMedia('(prefers-reduced-motion:reduce)').matches}={}){
 const g=canvas.getContext('2d');let W=0,H=0,R=1,flowers=[],loose=[],leaves=[],now={seed:'',count:0,state:'rest'},raf=0,last=0,t=0,cols=colors.map(rgb),dead=false;
 const area=()=>H*height;
 const size=()=>{const r=Math.min(2,devicePixelRatio||1),b=canvas.getBoundingClientRect();if(!b.width)return;W=b.width;H=b.height;R=r;canvas.width=W*r;canvas.height=H*r;if(now.seed)plant(true);if(still)draw(0)};
 function flower(i,n,rnd,taken){
  const kind=KINDS[Math.floor(rnd()*KINDS.length)],main=cols[i%3],other=cols[(i+1)%3],hue=rnd(),base=blend(main,other,hue*.28),tip=blend(blend(main,[255,255,255],.34),other,hue*.2),deep=rich(blend(main,other,.12),.5),set=[0,1,2].map(()=>petal(rnd,kind,base,tip,deep));
  const S=Math.min(W,area()*1.3),big=S*mix(.43,.23,clamp((n-1)/9)),r=big*(i===0?1.12:.66+rnd()*.42);let best=null,far=-1;
  for(let k=0;k<26;k++){const x=mix(W*.04,W*.96,rnd()),y=mix(area()*.06,area()*.80,rnd()),d=taken.length?Math.min(...taken.map(o=>Math.hypot(o.x-x,o.y-y)-(o.r+r)*.62)):-Math.hypot(x-W*.56,y-area()*.40);if(!best||d>far){best=[x,y];far=d}}
  const f={x:best[0],y:best[1],r,kind,set,tilt:mix(.68,1,rnd()),axis:(rnd()-.5)*1.1,turn:rnd()*TAU,phase:rnd()*TAU,open:0,want:0,delay:i*.09+rnd()*.15,age:0,up:-Math.PI/2+(rnd()-.5)*.7,petals:[],core:blend([255,214,110],main,.25),seed:rnd()};
  kind.rings.forEach((m,q)=>{for(let j=0;j<m;j++)f.petals.push({q,a:j/m*TAU+q*.37+(rnd()-.5)*.13,l:kind.step**q*(.93+rnd()*.12),s:set[Math.floor(rnd()*3)],on:true,w:.95+rnd()*.12})});taken.push(f);return f;
 }
 function plant(keep){
  const rnd=random(seedOf(now.seed)),taken=[],old=flowers;flowers=[];for(let i=0;i<now.count;i++){const f=flower(i,now.count,random(seedOf(now.seed+'/'+i)),taken);const o=keep&&old[i];if(o){f.open=o.open;f.age=o.age;f.delay=o.delay;o.petals.forEach((p,j)=>{if(f.petals[j])f.petals[j].on=p.on})}flowers.push(f)}
  const green=blend([60,150,110],cols[2],.35);leaves=[];const art=[0,1,2].map(()=>leaf(rnd,green));for(const f of flowers)for(let k=0;k<4;k++)leaves.push({f,a:rnd()*TAU,l:f.r*(.95+rnd()*.5),s:art[k%3],p:rnd()*TAU});
  flowers.sort((a,b)=>a.r-b.r);aim();
 }
 const aim=()=>{for(const f of flowers)f.want=now.state==='bloom'?1:now.state==='bud'?.16:now.state==='rest'?.55:f.open};
 // 花びらを手放す
 function shed(f,p,kind){if(!p.on)return;p.on=false;const a=f.turn+p.a,l=f.r*p.l*.5,up=kind==='fly',go=Math.random();loose.push({x:f.x+Math.cos(a)*l,y:f.y+Math.sin(a)*l*f.tilt,vx:Math.cos(a)*(up?50:22)+(go-.5)*40,vy:up?-50-go*190:Math.sin(a)*20+10,r:a+Math.PI/2,vr:(go-.5)*2.4,f:go*TAU,vf:1.2+go*2.2,s:p.s,l:f.r*p.l,w:f.kind.w,up,life:0,max:up?4.5+go*3:5+go*5})}
 function step(d){
  t+=d;
  for(const f of flowers){f.age+=d;if(f.age>f.delay)f.open+=(f.want-f.open)*(1-Math.exp(-d*(now.state==='bloom'?1.9:1.3)));
   if(now.state==='fly'||now.state==='fall'){const rate=now.state==='fly'?1.5:.34;for(const p of f.petals)if(p.on&&Math.random()<d*rate*(1+(f.kind.rings.length-p.q)*.25)&&(now.state==='fly'||f.petals.reduce((n,x)=>n+x.on,0)>f.petals.length*.28))shed(f,p,now.state)}
   else if(now.state==='bloom'&&f.open>.9&&Math.random()<d*.035){const p=f.petals[Math.floor(Math.random()*f.petals.length)];if(p.on){shed(f,p,'fall');p.on=true;p.l*=1;p.grow=0}}
   for(const p of f.petals)if(p.grow!=null){p.grow+=d*.7;if(p.grow>=1)p.grow=null}}
  // 入場のあとも、ときどき下から花びらが舞う
  if(now.state==='fly'&&flowers.length&&loose.length<9+flowers.length*2&&Math.random()<d*2.2){const f=flowers[Math.floor(Math.random()*flowers.length)],go=Math.random();loose.push({x:Math.random()*W,y:H*.9,vx:(go-.5)*30,vy:-40-go*50,r:go*TAU,vr:(go-.5)*2,f:go*TAU,vf:1+go*2,s:f.set[0],l:f.r*(.3+go*.4),w:f.kind.w,up:true,life:0,max:14})}
  for(const p of loose){p.life+=d;p.vx+=Math.sin(t*1.3+p.f)*14*d;p.vy+=p.up?-10*d:14*d;if(!p.up)p.vy=Math.min(p.vy,46);p.x+=p.vx*d;p.y+=p.vy*d;p.r+=p.vr*d;p.f+=p.vf*d}
  loose=loose.filter(p=>p.life<p.max&&p.y<H+80&&p.y>-120);
 }
 const put=(s,x,y,a,w,l,sx=1)=>{const c=Math.cos(a),n=Math.sin(a);g.transform(c*sx,n*sx,-n,c,x,y);g.drawImage(s,-w/2,-l,w,l)};
 function draw(){
  g.setTransform(R,0,0,R,0,0);g.clearRect(0,0,W,H);
  for(const l of leaves){const k=ease(l.f.open*1.2);if(k<.02)continue;g.save();g.globalAlpha=now.state==='fall'?.35:.9;put(l.s,l.f.x,l.f.y,l.a+Math.sin(t*.5+l.p)*.05,l.l*.55*k,l.l*k);g.restore()}
  for(const f of flowers)drawFlower(f);
  for(const p of loose){g.save();g.globalAlpha=clamp(Math.min(p.life*3,(p.max-p.life)*.8))*(p.up?.95:.85);put(p.s,p.x,p.y,p.r,p.l*.62,p.l*.8,Math.cos(p.f)*.85+.1);g.restore()}
  // 下へ向かって黒に溶かし、文字を読みやすくする
  if(now.state!=='fly'){const a=area(),m=g.createLinearGradient(0,a*.56,0,a*1.06);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(1,'rgba(0,0,0,1)');g.globalCompositeOperation='destination-out';g.fillStyle=m;g.fillRect(0,a*.56,W,H);g.globalCompositeOperation='source-over'}
  else{const a=H*.5,m=g.createLinearGradient(0,a*.7,0,H);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(.5,'rgba(0,0,0,.62)');m.addColorStop(1,'rgba(0,0,0,.75)');g.globalCompositeOperation='destination-out';g.fillStyle=m;g.fillRect(0,a*.7,W,H);g.globalCompositeOperation='source-over'}
 }
 function drawFlower(f){
  const o=clamp(f.open),grow=ease(f.age>f.delay?(f.age-f.delay)*.8:0);if(grow<.01)return;const sway=Math.sin(t*.55+f.phase)*.05,breath=now.state==='bud'?Math.sin(t*1.5+f.phase)*.05:Math.sin(t*.8+f.phase)*.012,w=clamp(o+breath);
  g.save();g.translate(f.x,f.y);g.rotate(f.axis*w+sway);g.scale(1,mix(1,f.tilt,w));
  if(w<.6){g.save();g.rotate(-f.axis*w)}// つぼみの間は上を向く
  const q=f.kind.rings.length;
  let ring=0;
  for(const p of f.petals){
   if(p.q!==ring){ring=p.q;if(w>.3&&now.state!=='fly'){const r=f.r*f.kind.step**ring*1.02*w*grow,s=g.createRadialGradient(0,0,r*.2,0,0,r);s.addColorStop(0,'rgba(10,0,20,.42)');s.addColorStop(.75,'rgba(10,0,20,.26)');s.addColorStop(1,'rgba(10,0,20,0)');g.globalCompositeOperation='source-atop';g.fillStyle=s;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.globalCompositeOperation='source-over'}}
   if(!p.on)continue;const inner=p.q/q,k=clamp((w*1.25-inner*.25)),full=f.turn+p.a+sway*.6,rel=((full-f.up)%TAU+TAU*1.5)%TAU-Math.PI,a=f.up+rel*mix(.13,1,ease(k))+Math.PI/2,l=f.r*p.l*mix(.66,1,k)*grow*(p.grow==null?1:ease(p.grow));g.save();put(p.s,0,w<.6?f.r*.22*(1-w):0,a,l*(f.kind.w*.95+.06)*p.w*mix(.8,1,k)*(PW/(PW*.94*Math.min(1,f.kind.w*1.25+.12)))*.92,l);g.restore()}
  if(w<.6)g.restore();
  if(w>.45&&now.state!=='fly'){const k=(w-.45)/.55*grow,r=f.r*f.kind.core*1.5*k,n=46,rn=random(Math.floor(f.seed*1e9));const c=g.createRadialGradient(0,0,0,0,0,r*1.3);c.addColorStop(0,css(blend(f.core,[60,20,0],.55),.95));c.addColorStop(1,css(f.core,0));g.fillStyle=c;g.fillRect(-r*1.4,-r*1.4,r*2.8,r*2.8);for(let i=0;i<n;i++){const a=i*2.39996,d=r*Math.sqrt((i+.5)/n)*(1+.1*Math.sin(t+i)),z=Math.max(.7,f.r*.011)*(.7+rn()*.8);g.fillStyle=css(blend(f.core,[255,255,255],rn()*.5),.95);g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,z,0,TAU);g.fill()}}
  g.restore();
 }
 function loop(ms){raf=0;if(dead||document.hidden)return;if(ms-last>30){const d=Math.min(.06,(ms-last)/1000);last=ms;if(W){step(d);draw()}}raf=requestAnimationFrame(loop)}
 const run=()=>{if(!raf&&!dead&&!document.hidden){last=performance.now();if(still){settle(6);draw()}else raf=requestAnimationFrame(loop)}};
 const settle=s=>{for(let i=0;i<s*20;i++)step(.05)};
 const ob=new ResizeObserver(size);ob.observe(canvas);document.addEventListener('visibilitychange',run);
 return{
  set(v){const n={...now,...v};if(!W)size();const again=n.seed!==now.seed,more=n.count!==now.count;const was=now.state;now=n;if(again||more){plant(!again)}else if(was!==n.state){if((was==='fly'||was==='fall')&&(n.state==='bloom'||n.state==='bud'))plant(false);aim()}run()},
  colors(c){const s=c.join();if(s===cols.map(x=>x).join('|'))return;cols=c.map(rgb);if(now.seed){plant(true)}run()},
  tap(x,y){for(const f of flowers)if(Math.hypot(f.x-x,f.y-y)<f.r*.8){let n=0;for(const p of f.petals)if(p.on&&Math.random()<.3&&n++<8){shed(f,p,'fall');p.on=true;p.grow=0}return}},
  // 花を咲かせる高さ（画面に対する割合）。文字に重ならないように、画面ごとに変える
  place(k){if(Math.abs(k-height)<.03)return;height=k;if(now.seed&&W)plant(true)},
  settle(s=6){settle(s);draw()},stop(){dead=true;ob.disconnect();cancelAnimationFrame(raf)}
 };
}
