// ほたるの森：1ぴきのほたる＝1。10ぴき集まると、輪になって飛ぶ1つの光のまとまりになる
export default ({TAU,PI,clamp,mix,css,blend,glow,noise})=>{
 const size=f=>f==='five'?5:f==='two'?2:10;
 // i番目のほたるの入る所。まとまりの番号（ばらは -1）と、その中の順番
 const seat=(p,i)=>{if(p.form==='free')return{g:-1,j:i};if(p.form==='split')return i<p.left?{g:0,j:i,n:p.left}:{g:1,j:i-p.left,n:p.n-p.left};const s=size(p.form),q=Math.floor(p.n/s);return i<q*s?{g:Math.floor(i/s),j:i%s,n:s}:{g:-1,j:i-q*s}};
 // まとまりを画面にならべる
 const slots=(n,w,h)=>{if(!n)return[];let best=null;for(let c=1;c<=n;c++){const r=Math.ceil(n/c),s=Math.min(2*w/c,2*h/r);if(!best||s>best.s)best={c,r,s}}const {c,r,s}=best,dx=Math.min(2*w/c,s*1.45),dy=Math.min(2*h/r,s*1.25);return Array.from({length:n},(_,i)=>{const y=Math.floor(i/c),m=y===r-1?n-c*(r-1):c;return[(i%c-(m-1)/2)*dx,(y-(r-1)/2)*dy,s]})};
 return {
 hint:'おすと、ほたるが 1ぴき ふえます',colors:['#d8ff6a','#7dffb0','#2a8f8a','#ffd36b'],glow:.8,still:7,
 params:[
  {k:'n',ja:'ほたるの かず',min:1,max:100,v:47,unit:'ひき',main:true,nice:[12,90]},
  {k:'form',ja:'まとめかた',type:'pick',opts:[['ten','10ずつ'],['five','5ずつ'],['two','2ずつ'],['split','左と右'],['free','ばらばら']],v:'ten',main:true},
  {k:'left',ja:'左の かず',min:0,max:100,v:20,unit:'ひき',main:true,if:p=>p.form==='split'},
  {k:'trail',ja:'ひかりの おの ながさ',min:.1,max:2.5,step:.1,v:1.1,main:true,nice:[.5,2.2]},
  {k:'fast',ja:'とぶ はやさ',min:.2,max:2.5,step:.1,v:1,nice:[.6,1.6]},
  {k:'big',ja:'ひかりの 大きさ',min:.4,max:2,step:.1,v:1,nice:[.7,1.5]},
  {k:'wood',ja:'森の 見えかた',min:0,max:1,step:.05,v:.6},
 ],
 fix(p){p.left=Math.min(p.left,p.n)},
 presets:[
  {ja:'ひゃっぴきの夜',p:{n:100,form:'ten',trail:1.6},colors:['#ffe27a','#b7f06a','#23806a','#ff9a5c']},
  {ja:'ふたりずつ',p:{n:36,form:'two',trail:2,big:1.2},colors:['#7cc8ff','#c79bff','#2f5fa8','#ff8fd8']},
  {ja:'左と右',p:{n:30,form:'split',left:12,trail:1.5},colors:['#ffd28a','#ff6fb5','#5b3f9a','#2de2c5']},
  {ja:'ばらばらの森',p:{n:80,form:'free',trail:2.4,wood:.9},colors:['#d8ff6a','#fff1c9','#1f7a5c','#7dffb0']},
  {ja:'五ひきの花',p:{n:60,form:'five',trail:2.2},colors:['#ff8fb8','#ffd98a','#7a4a9a','#8fd8ff']}],
 create(a){const R=a.random('home'),home=Array.from({length:100},()=>[R()*2-1,R()*2-1,R()*100,R()]),wood=Array.from({length:30},()=>[R()*2-1,R(),R()*9,R()]),blades=Array.from({length:210},()=>[R()*2-1,.4+.6*R(),R()*9,R()*2-1]);
  let F=[],T=0,finger=null,flash=[],was=0,placed=null;
  const tens=()=>a.p.form!=='free'&&a.p.form!=='split',area=()=>[a.w*.9,a.h*(tens()?.68:.78)],oy=()=>-a.h*(tens()?.24:.08);
  const where=(i,s,L)=>{const p=a.p,h=home[i],f=T;
   if(s.g<0){const [w,H]=area();if(tens()){const r=Math.max(1,p.n%size(p.form));return[(s.j-(r-1)/2)*Math.min(.24,1.7*a.w/r)+.05*noise(h[2],f*.4),a.h*.62+.05*noise(f*.4,h[2]+5),1]}return[h[0]*w+.2*noise(h[2],f*.16),h[1]*H*.92+oy()+.2*noise(f*.16,h[2]+5),1]}
   if(p.form==='split'){const X=(s.g?1:-1)*a.w*.5,r=Math.min(a.w*.42,a.h*.72)*Math.sqrt((s.j+.5)/Math.max(12,s.n)),q=s.j*2.39996+f*.16*(s.g?-1:1);return[X+Math.cos(q)*r,oy()+Math.sin(q)*r+.02*noise(h[2],f*.7),1]}
   const [x,y,c]=L[s.g],r=Math.min(c*(s.n===2?.27:.36),.5),q=s.j/s.n*TAU+f*(.55+.1*(s.g%3)),tilt=s.g*1.9+.25*Math.sin(f*.3+s.g),e=.42+.2*Math.sin(f*.21+s.g*2),u=Math.cos(q)*r,v=Math.sin(q)*r*e;return[x+u*Math.cos(tilt)-v*Math.sin(tilt)+.03*noise(s.g*4,f*.25),oy()+y+u*Math.sin(tilt)+v*Math.cos(tilt)+.03*noise(f*.25,s.g*4),.8+.3*Math.sin(q)]};
  const groups=()=>{const p=a.p;if(p.form==='free'||p.form==='split')return[];return slots(Math.floor(p.n/size(p.form)),...area())};
  return {
  replay(){F=[]},
  step(dt){const p=a.p;T+=dt*p.fast;const L=groups();
   if(p.form!=='split'&&L.length===was+1&&F.length)flash.push([L[was][0],L[was][1]+oy(),0]);was=L.length;flash=flash.filter(f=>(f[2]+=dt)<1.6);
   while(F.length<p.n){const i=F.length,h=home[i],at=placed||[h[0]*a.w,h[1]*a.h];F.push({x:at[0],y:at[1],b:0,free:0,tr:[],slow:placed?0:1.4});placed=null}F.length=p.n;
   F.forEach((f,i)=>{const s=seat(p,i);if((f.free-=dt)>0)s.g=-1;let [x,y,z]=where(i,s,L),k=1-Math.exp(-dt*(s.g<0?1.6:3.2));if(f.slow>0){f.slow-=dt;k*=.6}
    if(finger&&finger.on){const d=Math.hypot(f.x-finger.x,f.y-finger.y);if(p.form==='free'&&d<.55){const q=i*2.4+T*1.4;x=finger.x+Math.cos(q)*.14;y=finger.y+Math.sin(q)*.14;k=1-Math.exp(-dt*5)}else if(p.form!=='free'&&p.form!=='split'&&d<.13)f.free=2.2}
    f.x+=(x-f.x)*k;f.y+=(y-f.y)*k;f.b+=(z-f.b)*k;f.g=s.g;f.tr.push(f.x,f.y);const m=Math.max(4,Math.round(p.trail/Math.max(dt,.008))*2);while(f.tr.length>m)f.tr.splice(0,2)})},
  down(x,y){finger={x,y,d:0,on:false,s:Math.sign(x)}},
  move(x,y){if(!finger)return;finger.d+=Math.hypot(x-finger.x,y-finger.y);finger.x=x;finger.y=y;if(finger.d>.06)finger.on=true;const p=a.p,s=Math.sign(x);if(p.form==='split'&&s&&s!==finger.s){finger.s=s;a.set('left',clamp(p.left-s,0,p.n))}},
  up(x,y){if(finger&&!finger.on&&a.p.n<100){const p=a.p;if(p.form==='split'&&x<0){const L=p.left;placed=null;a.set('n',p.n+1);a.set('left',L+1)}else{placed=[x,y];a.set('n',p.n+1)}}finger=null},
  draw(g,t){const p=a.p,w=a.w,h=a.h,c2=a.k(2),W=a.e.wood;g.globalCompositeOperation='lighter';
   const lit=(x,y,r)=>{let s=0;for(const f of F){const d=(f.x-x)**2+(f.y-y)**2;s+=Math.exp(-d/r)}return Math.min(1,s)};
   // 木：ほそい線のたば。近くのほたるで明るくなる
   for(const [X,z,s,b] of wood){const x=X*w*1.05,far=.25+.75*z,l=lit(x,-h*.1,.12),wd=.012+.045*z,C=css(blend(c2,a.k(1),l*.4),W*far*(.13+.3*l));g.strokeStyle=C;g.lineWidth=a.l;g.beginPath();const n=3+Math.round(z*5);for(let i=0;i<=n;i++){const u=i/n*2-1;g.moveTo(x+u*wd*1.9,h*1.02);g.bezierCurveTo(x+u*wd+.02*Math.sin(s),h*.4,x+u*wd*.8+.03*Math.sin(s*2),-h*.4,x+u*wd*.7+.05*Math.sin(s*3),-h*1.02)}
    for(let i=0;i<4;i++){const y=-h*(.1+.24*i),q=(i+Math.round(s))%2?1:-1,len=(.12+.22*b)*(1.1-.15*i);g.moveTo(x,y);g.quadraticCurveTo(x+q*len*.4,y-.03,x+q*len,y-.16-.02*Math.sin(t*.5+s+i))}g.stroke()}
   // 草
   for(const [X,l,s,q] of blades){const x=X*w*1.04,L=.34*l,k=lit(x,h*.8,.05),sw=.05*q+.03*Math.sin(t*.8+x*3+s);g.beginPath();g.moveTo(x,h*1.03);g.quadraticCurveTo(x+sw*.2,h*1.03-L*.6,x+sw,h*1.03-L);g.strokeStyle=css(blend(c2,a.k(1),.25+.5*k),(.2+.6*k)*(.35+.65*W));g.lineWidth=a.l*1.3;g.stroke()}
   // まとまりの光
   groups().forEach(([x,y,c],i)=>{const C=p.form==='ten'?a.k(3):a.k(1);const r=Math.min(c*.62,.8),H=g.createRadialGradient(x,oy()+y,0,x,oy()+y,r);H.addColorStop(0,css(C,p.form==='two'?.06:.17+.03*Math.sin(t+i)));H.addColorStop(1,css(C,0));g.fillStyle=H;g.fillRect(x-r,oy()+y-r,2*r,2*r)});
   for(const [x,y,q] of flash){const e=q/1.6;g.strokeStyle=css(a.k(3),.8*(1-e)**2);g.lineWidth=a.l*2;g.beginPath();g.arc(x,y,.1+.45*(1-(1-e)**3),0,TAU);g.stroke()}
   const z=a.e.big;F.forEach((f,i)=>{const C=f.g<0?a.k(0):p.form==='split'?a.k(f.g):blend(a.k(1),a.k(3),p.form==='ten'?.5+.5*Math.sin(f.g*2.1):.5+.5*Math.sin(f.g*1.3)),n=f.tr.length/2;
    for(const [from,al,l] of[[0,.2,1],[.45,.32,1.5],[.75,.5,2.2]]){const k=Math.floor(n*from);g.beginPath();for(let j=k;j<n;j++)j===k?g.moveTo(f.tr[j*2],f.tr[j*2+1]):g.lineTo(f.tr[j*2],f.tr[j*2+1]);g.strokeStyle=css(C,al*f.b);g.lineWidth=a.l*l*Math.min(1.5,z);g.stroke()}
    const b=f.b*(f.g<0?.72+.28*Math.sin(t*1.3+home[i][2]):1);glow(C)(g,f.x,f.y,.085*z,b);glow([255,255,235])(g,f.x,f.y,.03*z,b)})},
  guide(g,label){const p=a.p;if(p.form==='split'){g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=a.g*1.5;g.setLineDash([6*a.g,6*a.g]);g.beginPath();g.moveTo(0,-a.h);g.lineTo(0,a.h);g.stroke();g.setLineDash([]);label('l',-a.w*.5,-a.h*.86,String(p.left),{size:1.6});label('r',a.w*.5,-a.h*.86,String(p.n-p.left),{size:1.6});return}
   if(p.form==='free'){F.forEach((f,i)=>{if((i+1)%5===0||p.n<=20)label('f'+i,f.x,f.y-.07,String(i+1),{size:.8})});return}
   const s=size(p.form);g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=a.g*1.3;groups().forEach(([x,y,c],i)=>{const r=Math.min(c*.43,.58);g.beginPath();g.arc(x,y+oy(),r,0,TAU);g.stroke();label('g'+i,x,y+oy(),String(s),{size:clamp(c*2,.7,1.5)})});let k=0;F.forEach((f,i)=>{if(i>=Math.floor(p.n/s)*s)label('b'+k++,f.x,f.y-.08,String(k),{size:.9,color:'#ffd27a'})})}
 }},
 learn:{
  about:'ほたるの {数|かず}を かぞえて、まとめてみよう。',
  tex(p){const n=p.n;if(p.form==='split'){const l=p.left,r=n-l,d=Math.abs(l-r);return[{note:'左と 右を あわせると',tex:`${l}+${r}=${n}`},{note:d?`${l>r?'左':'右'}が ${d}ひき おおい`:'左と 右は おなじ {数|かず}'}]}
   if(p.form==='free')return[{note:'ぜんぶで',tex:`${n}`},{note:'「10ずつ」に すると、かぞえやすく なるよ。'}];
   const s=size(p.form),q=Math.floor(n/s),r=n%s,o=[{note:`${s}の まとまりが ${q}つ、ばらが ${r}`}],l=[...Array(q).fill(s),...(r?[r]:[])];if(l.length>1)o.push({tex:l.length<=6?`${l.join('+')}=${n}`:s===10?`${q*10}${r?'+'+r:''}=${n}`:`\\underbrace{${s}+${s}+\\cdots+${s}}_{${q}}${r?'+'+r:''}=${n}`});else o.push({tex:String(n)});return o},
  table:p=>({head:['まとめかた','まとまり','ばら','ぜんぶ'],rows:[10,5,2].map(s=>[`${s}ずつ`,Math.floor(p.n/s),p.n%s,p.n])}),
  ask:['ほたるを 40ぴきに すると、10の まとまりは いくつ？','ばらが 0に なる {数|かず}を、3つ 見つけよう。','「左と右」で、おなじ {数|かず}ずつに わけられるかな？']
 },
 check(){let ok=true;for(let n=1;n<=100;n++)for(const form of['ten','five','two','split','free']){const p={n,form,left:n>>1},m=new Map;let loose=0;for(let i=0;i<n;i++){const s=seat(p,i);s.g<0?loose++:m.set(s.g,(m.get(s.g)||0)+1)}const sum=[...m.values()].reduce((x,y)=>x+y,0)+loose;ok&&=sum===n;if(form!=='split'&&form!=='free')ok&&=loose===n%size(form)&&[...m.values()].every(v=>v===size(form))}return[['まとまりとばらを合わせると、もとの数',ok]]}
}};
