// ピクセル行進曲：1ます＝1ぴき。行進しても、ならんで絵になっても、グラフになっても、色ごとの数は同じ
export default ({TAU,PI,clamp,mix,mod,css,blend,glow,noise,ease})=>{
 const N=12,art={
  heart:['............','..11....11..','.1331..1111.','.1331111111.','.131111111 2.'.replace(' ',''),'.1111111112.','..11111112..','...111112...','....1112....','.....12.....','............','............'],
  cat:['.1........1.','.11......11.','.141....141.','.1111111111.','111111111111','112211112211','112511112511','111113311111','.1444334441.','.1144444411.','..11111111..','...22..22...'],
  flower:['....111.....','...11111....','..1.111.1...','.111333111..','.1113331111.','.111333111..','..1.111.1...','...11111....','....121.....','..2..2..2...','...2.2.2....','....222.....'],
  fish:['............','.....22.....','....1111..2.','..11111112.2'.slice(0,12),'.11311313122','.15113113112','111131131122','.1111311312.','..111111.12.','....222...2.','............','4..4...4..4.'],
  bird:['....1111....','...111111...','..11511111..','331111111...','.33111441...','...114444111','..1114444411','..111144411.','...1111111..','....11111...','.....3.3....','....33.33...'],
  rainbow:['............','....1111....','..11222211..','.1223333221.','.1233443321.','12334554332 1'.replace(' ',''),'12345..54321','12345..54321','1234....4321','1234....4321','.55......55.','555 5..5555.'.replace(' ','')]};
 const parse=k=>art[k].flatMap(r=>[...r.padEnd(N,'.').slice(0,N)].map(c=>c==='.'?0:+c));
 const count=l=>[1,2,3,4,5].map(c=>l.filter(v=>v===c).length);
 const clean=v=>Array.isArray(v)&&v.length===N*N&&v.every(c=>Number.isInteger(c)&&c>=0&&c<=5)&&v.some(c=>c)?[...v]:undefined;
 const opts=[['heart','ハート'],['cat','ねこ'],['flower','花'],['fish','魚'],['bird','鳥'],['rainbow','にじ']];
 const pix=p=>p.own.a===p.pic&&p.own.l||parse(p.pic);
 return {
 hint:'絵をおすと、1ぴきの色がかわります',colors:['#ff6f8f','#ffb14d','#ffe36b','#4fd8b0','#6aa8ff'],glow:.4,still:12.5,
 params:[
  {k:'mode',ja:'ならび方',type:'pick',opts:[['auto','じゅんばんに'],['walk','こうしん'],['pic','絵'],['graph','グラフ']],v:'auto',main:true},
  {k:'pic',ja:'絵',type:'pick',opts,v:'cat',main:true},
  {k:'back',ja:'絵を はじめにもどす',type:'action',main:true,run:a=>a.set('own',{a:'',l:null},true)},
  {k:'brush',ja:'おした時の色',type:'pick',opts:[[-1,'つぎの色'],[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5'],[0,'けす']],v:-1,main:true,fixed:true},
  {k:'form',ja:'すがた',type:'pick',opts:[['cube','しかく'],['ball','まる'],['ghost','ふわふわ']],v:'cube',main:true},
  {k:'fast',ja:'こうしんのはやさ',min:.2,max:3,step:.1,v:1,main:true,nice:[.6,1.8]},
  {k:'jump',ja:'はずむ高さ',min:0,max:1,step:.05,v:.5},
  {k:'path',ja:'こうしんの道',type:'pick',opts:[['rows','まっすぐ'],['wave','なみ'],['spiral','うずまき']],v:'wave'},
  {k:'own',ja:'ぬりかえた絵',type:'data',v:{a:'',l:null},clean:v=>{if(v?.l==null)return{a:'',l:null};const l=clean(v.l);return l&&art[v.a]?{a:v.a,l}:undefined}},
 ],
 presets:[
  {ja:'にじのこうしん',p:{pic:'rainbow',mode:'walk',path:'spiral'},colors:['#ff5d5d','#ffb347','#ffe66b','#4fd89a','#6a8bff']},
  {ja:'ハートの絵',p:{pic:'heart',mode:'pic',form:'ball'},colors:['#ff4f7f','#b8327a','#ffd0dc','#ffffff','#8a6bff']},
  {ja:'鳥のグラフ',p:{pic:'bird',mode:'graph'},colors:['#3aa0ff','#8a6bff','#ffc14d','#b6f0ff','#ffffff']},
  {ja:'魚のパレード',p:{pic:'fish',mode:'walk',form:'ghost',path:'wave'},colors:['#ff8a4c','#ffc861','#fff4d6','#2de2c5','#4a7bff']},
  {ja:'花の絵',p:{pic:'flower',mode:'pic',form:'ghost'},colors:['#ff8fc8','#4be38a','#ffe06b','#b48cff','#7cc8ff']}],
 create(a){const pill=(g,x,y,w,h=13)=>{g.fillStyle='rgba(0,0,0,.72)';g.beginPath();g.roundRect(x-w*a.g,y-h*a.g,2*w*a.g,2*h*a.g,h*a.g);g.fill()};let P=[],T=0,W=0,mode='pic',down=null;
  const now=()=>a.p.mode!=='auto'?a.p.mode:['walk','pic','graph'][Math.floor(T/7)%3];
  const unit=()=>Math.min(a.w*1.84,a.h*1.84)/N;
  const pic=i=>{const s=unit();return[(i%N-(N-1)/2)*s,(Math.floor(i/N)-(N-1)/2)*s,s]};
  const graph=()=>{const c=count(pix(a.p)),mx=Math.max(...c);let best=null;for(let w=1;w<=8;w++){const r=Math.ceil(mx/w),s=Math.min(a.w*1.84/(5*w+4*.7),a.h*1.7/r,.2);if(!best||s>best.s)best={w,r,s}}return best};
  const slot=(c,j,G)=>{const {w,s}=G,gw=w*s,gap=Math.min(s*.7,(a.w*1.9-5*gw)/4),x=(c-3)*(gw+gap)+(j%w-(w-1)/2)*s,y=a.h*.84-(Math.floor(j/w)+.5)*s;return[x,y,s]};
  const walk=(k,n)=>{const p=a.p,W2=a.w,H=a.h;if(p.path==='spiral'){const s=Math.min(.15,.95*Math.min(1.2,Math.sqrt(W2*H))/Math.sqrt(n)*1.05),L=mod(k*s*1.02+W*.12,n*s*1.02),b=s*1.12/TAU,q=Math.sqrt(2*L/b+4),r=b*q+.02;return[Math.cos(q)*r*Math.min(1.45,Math.max(1,W2*.85)),Math.sin(q)*r*Math.max(1,Math.min(1.4,H*.9)),s*.95,q+PI/2]}
   const rows=clamp(Math.round(Math.sqrt(n*H/W2)*.92),3,16),per=Math.ceil(n/rows),r=k%rows,c=Math.floor(k/rows),sp=2*W2/per*1.12,s=Math.min(sp*.86,1.8*H/rows*.84),dir=r%2?-1:1,span=per*sp,x=mod(c*sp+dir*W*.16+(r*.37)*sp,span)-span/2,y=((r+.5)/rows*2-1)*H*.9+(p.path==='wave'?.05*Math.sin(x*3+r+W*.5):0);return[x,y,s,dir>0?0:PI]};
  const face=(g,x,y,s,c,ci,st,dir,al)=>{const wh=[255,255,255],r=s*.42,f=a.p.form,hop=Math.abs(Math.sin(st))*s*.22*a.e.jump,sq=1+.08*Math.cos(st*2)*a.e.jump,Y=y-hop;
   g.globalCompositeOperation='lighter';
   // 足
   g.strokeStyle=css(blend(c,wh,.2),al);g.lineWidth=s*.09;g.beginPath();if(f!=='ghost')for(const q of[-1,1]){const l=Math.max(0,Math.sin(st+q*PI/2))*s*.1;g.moveTo(x+q*r*.42,Y+r*.8);g.lineTo(x+q*r*.42+dir*l*.5,y+s*.47-l)}g.stroke();
   g.globalCompositeOperation='source-over';g.beginPath();const w=r*sq,h=r/sq;if(f==='ball')g.ellipse(x,Y,w,h,0,0,TAU);else if(f==='ghost'){g.moveTo(x-w,Y+h);g.lineTo(x-w,Y);g.bezierCurveTo(x-w,Y-h*1.35,x+w,Y-h*1.35,x+w,Y);g.lineTo(x+w,Y+h);for(let i=0;i<3;i++){const X=x+w-(i+.5)*w*2/3;g.quadraticCurveTo(X+w/3*.5,Y+h*(1.35+.12*Math.sin(st*2+i)),X,Y+h*.86);g.quadraticCurveTo(X-w/3*.5,Y+h*.7,X-w/3,Y+h)}}else g.roundRect(x-w,Y-h,w*2,h*2,r*.36);
   const G=g.createLinearGradient(x,Y-h,x,Y+h);G.addColorStop(0,css(blend(c,wh,.28),al));G.addColorStop(1,css(blend(c,[10,0,40],.3),al));g.fillStyle=G;g.fill();g.strokeStyle=css(blend(c,wh,.55),al*.9);g.lineWidth=a.l;g.stroke();
   // 色ごとに、頭のかざりがちがう
   g.strokeStyle=g.fillStyle=css(blend(c,wh,.4),al);g.lineWidth=s*.05;g.beginPath();const t=Y-h;if(ci===1)for(const q of[-1,1]){g.moveTo(x+q*w*.8,t+h*.3);g.lineTo(x+q*w*.75,t-h*.35);g.lineTo(x+q*w*.25,t+h*.06)}else if(ci===2){g.moveTo(x,t);g.lineTo(x,t-h*.3);g.arc(x,t-h*.38,s*.05,0,TAU)}else if(ci===3)for(const q of[-1,0,1]){g.moveTo(x+q*w*.5-w*.18,t+h*.08);g.lineTo(x+q*w*.5,t-h*.36);g.lineTo(x+q*w*.5+w*.18,t+h*.08)}else if(ci===4){g.ellipse(x-w*.25,t-h*.14,w*.3,h*.16,.5,0,TAU);g.ellipse(x+w*.25,t-h*.14,w*.3,h*.16,-.5,0,TAU)}else{g.rect(x-w*.5,t-h*.3,w,h*.28)}g.fill();if(ci===2)g.stroke();
   if(s>.05){const ex=dir*r*.14,bl=Math.sin(st*.23+x*7)>.985?.12:1;g.fillStyle='#fff';for(const q of[-1,1]){g.beginPath();g.ellipse(x+ex+q*r*.36,Y-r*.08,r*.23,r*.27*bl,0,0,TAU);g.fill()}g.fillStyle='#101428';for(const q of[-1,1]){g.beginPath();g.ellipse(x+ex*1.7+q*r*.36,Y-r*.05,r*.11,r*.15*bl,0,0,TAU);g.fill()}}};
  return {
  facts:()=>({mode}),
  step(dt){T+=dt;const p=a.p;W+=dt*p.fast;mode=now();const L=[];pix(p).forEach((c,i)=>c&&L.push([c,i]));const n=L.length,G=graph(),seen=[0,0,0,0,0,0];const pool=new Map;for(const o of P){const k=o.i;pool.set(k,o)}const next=[];
   L.forEach(([c,i],k)=>{let o=pool.get(i);if(!o){const q=pic(i);o={i,x:q[0],y:q[1],s:0,c}}o.c=c;const j=seen[c]++,g=mode==='pic'?pic(i):mode==='graph'?slot(c,j,G):walk(k,n);const jump=mode==='walk'&&o.m==='walk'&&Math.hypot(g[0]-o.x,g[1]-o.y)>.5;const e=1-Math.exp(-dt*(mode==='walk'?(o.w=Math.min(9,(o.w||1)+dt*2)):(o.w=2.6+.9*Math.sin(i*7))));if(jump){o.x=g[0];o.y=g[1]}else{const dx=(g[0]-o.x)*e;o.dir=Math.abs(dx)>.0006?Math.sign(dx):mode==='walk'?o.dir:0;o.x+=dx;o.y+=(g[1]-o.y)*e}if(mode!=='walk')o.w=1;o.m=mode;o.s+=(g[2]-o.s)*(1-Math.exp(-dt*4));next.push(o)});P=next},
  down(x,y){down=new Set;this.paint(x,y)},move(x,y){if(down&&a.p.brush>=0)this.paint(x,y)},up(){down=null},
  paint(x,y){const p=a.p,l=[...pix(p)];let i=-1;if(mode==='pic'){const s=unit(),u=Math.floor(x/s+N/2),v=Math.floor(y/s+N/2);if(u<0||v<0||u>=N||v>=N)return;i=v*N+u}else{let b=.12;for(const o of P){const d=Math.hypot(o.x-x,o.y-y);if(d<b){b=d;i=o.i}}}if(i<0||down.has(i))return;down.add(i);l[i]=p.brush<0?(l[i]%5)+1:p.brush;if(l.some(c=>c))a.set('own',{a:p.pic,l})},
  draw(g,t){g.globalCompositeOperation='lighter';const s=unit();
   // 床の光るます
   const q=2*Math.min(a.w,a.h)/N;for(let v=-Math.ceil(a.h/q);v<a.h/q;v++)for(let u=-Math.ceil(a.w/q);u<a.w/q;u++){const b=noise(u*.35,v*.35,t*.25);if(b<.08)continue;g.fillStyle=css(a.c(u*.03+v*.05+t*.02),b*.16);g.fillRect(u*q+q*.06,v*q+q*.06,q*.88,q*.88)}
   const o=[...P].sort((x,y)=>x.y-y.y);for(const c of o)glow(a.k(c.c-1))(g,c.x,c.y,c.s*1.15,.3);for(const c of o){const move=mode==='walk'?1:.35;face(g,c.x,c.y,c.s,a.k(c.c-1),c.c,t*(mode==='walk'?7*a.p.fast:2.4)+c.i*(mode==='walk'?1.3:.5),c.dir||0,1)}},
  guide(g,label){const n=count(pix(a.p));if(mode==='graph'){const G=graph();n.forEach((v,c)=>{if(!v)return;const [x,y]=slot(c+1,v-1,G),[x0]=slot(c+1,0,G);label('g'+c,x0+(G.w-1)/2*G.s,y-G.s*.5-.075,String(v),{size:1.3,color:v===Math.max(...n)?'#ffd27a':'#fff'})})}else{const seen=[0,0,0,0,0,0];for(const o of P){const j=++seen[o.c];if(j===n[o.c-1])pill(g,o.x,o.y-o.s*.1,15,12),label('n'+o.c,o.x,o.y-o.s*.1,String(j),{size:1.2,color:'#ffd27a'})}}}
 }},
 learn:{live:true,
  about:'こうしんしても、絵になっても、グラフになっても、色ごとの数は かわりません。',
  tex(p){const n=count(pix(p)),k=n.reduce((x,y)=>x+y,0),x=Math.max(...n);return[{note:'ぜんぶの数',tex:`${n.join('+')}=${k}`},{note:`いちばん多いのは ${n.map((v,i)=>v===x?`${i+1}の色`:0).filter(Boolean).join('、')}で、${x}ひき`}]},
  table:p=>{const n=count(pix(p));return{head:['色','1','2','3','4','5','合計'],rows:[['数',...n,n.reduce((x,y)=>x+y,0)]]}},
  ask:['「絵」と「グラフ」では、どちらが 数をくらべやすいですか。','絵をおして色をかえると、グラフと表の どこがかわりますか。','ぜんぶの色が 同じ数になる絵を 作ってみましょう。']
 },
 check(){return[['どの絵も12×12で、色の番号が正しい',opts.every(([k])=>parse(k).length===N*N&&parse(k).every(c=>c>=0&&c<=5))],['色ごとの数の和＝ぬったますの数',opts.every(([k])=>{const l=parse(k);return count(l).reduce((x,y)=>x+y,0)===l.filter(c=>c).length})]]}
}};
