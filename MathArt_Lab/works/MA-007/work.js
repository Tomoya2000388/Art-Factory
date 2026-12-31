// 位取りランタン：小さな灯籠10こが合わさって、1つ上の位の大きな灯籠になる
export default ({TAU,PI,clamp,mix,css,blend,glow,noise,ease})=>{
 const keys=['c','x','i'],W=[100,10,1],name=['百','十','一'],SZ=[.29,.175,.1];
 const value=p=>p.c*100+p.x*10+p.i;
 // 10こ集まった位を、1つ上の位の1こに取りかえる
 const carry=p=>{for(let k=0;k<3;k++){if(p.i>=10&&p.x<19){p.i-=10;p.x++}if(p.x>=10&&p.c<9){p.x-=10;p.c++}}};
 return {
 hint:'ところをおすと、そのくらいのとうろうがふえます。上へはらうと、とんでいきます',colors:['#ff8a4c','#ffc65c','#ff6f9c','#5a7bd8'],glow:.7,still:7,
 params:[
  {k:'c',ja:'百のくらい',min:0,max:9,v:1,unit:'こ',main:true,nice:[0,5]},
  {k:'x',ja:'十のくらい',min:0,max:19,v:4,unit:'こ',main:true,nice:[1,9]},
  {k:'i',ja:'一のくらい',min:0,max:19,v:7,unit:'こ',main:true,nice:[1,9]},
  {k:'auto',ja:'10こ集まったら 1つにする',type:'toggle',v:true,main:true},
  {k:'down1',ja:'十を1つ、一の10こに分ける',type:'action',main:true,run:a=>{const p=a.p;if(p.x>0&&p.i<=9){a.set('auto',false);a.set('x',p.x-1);a.set('i',a.p.i+10,true)}}},
  {k:'down2',ja:'百を1つ、十の10こに分ける',type:'action',main:true,run:a=>{const p=a.p;if(p.c>0&&p.x<=9){a.set('auto',false);a.set('c',p.c-1);a.set('x',a.p.x+10,true)}}},
  {k:'form',ja:'とうろうの形',type:'pick',opts:[['box','四角'],['round','丸'],['long','長い']],v:'box',main:true},
  {k:'rise',ja:'うかぶ高さ',min:0,max:1,step:.05,v:.6},
  {k:'water',ja:'水にうつる光',min:0,max:1,step:.05,v:.7},
  {k:'wind',ja:'風',min:0,max:1,step:.05,v:.4},
 ],
 fix(p){if(p.auto)carry(p)},
 presets:[
  {ja:'九十九の夜',p:{c:0,x:9,i:9,form:'round'},colors:['#ff6fb5','#ffb0d8','#c79bff','#3f5fd0']},
  {ja:'ばらばらの147',p:{c:0,x:14,i:7,auto:false,form:'long'},colors:['#ffd773','#ffb347','#ff7a5c','#4a6bd8']},
  {ja:'青いまつり',p:{c:3,x:6,i:5,form:'round'},colors:['#3aa0ff','#2de2c5','#b6f5ff','#5b5bff']},
  {ja:'一から十へ',p:{c:0,x:3,i:19,auto:false,form:'box'},colors:['#ff8a3c','#ffd98a','#ff5fa2','#3a7bd8']}],
 create(a){const S=[[],[],[]];let dead=[],T=0,finger=null,flash=[],put=null;
  const box=k=>{const w=a.w*2/3;return{x:(k-1)*w,w,top:-a.h*.86,bot:a.h*.5}},horizon=()=>a.h*.6;
  const cap=k=>k===0?Math.max(4,a.p.c):Math.max(10,a.p[keys[k]]);
  const grid=k=>{const b=box(k),n=cap(k),s0=SZ[k]*(a.p.form==='long'?1.25:1.1),W2=b.w*.94,H=b.bot-b.top;let best=null;for(let c=1;c<=n;c++){const r=Math.ceil(n/c),u=Math.min(W2/c,H/r/1.18);if(!best||u>best.u)best={c,r,u}}return{...best,s:Math.min(SZ[k]*.92,best.u*.4)}};
  const goal=(k,j)=>{const b=box(k),q=grid(k),n=a.p[keys[k]],r=Math.floor(j/q.c),inrow=Math.min(q.c,n-r*q.c),dx=Math.min(q.u,q.s*3.2),dy=Math.min(q.u*1.18,q.s*3.6),rows=Math.ceil(n/q.c),mid=mix(b.bot-rows*dy/2,(b.top+b.bot)/2,a.e.rise);return[b.x+(j%q.c-(inrow-1)/2)*dx+q.s*.38*noise(j*3.7+k*9,T*.1*a.e.wind+j),mid+(r-(rows-1)/2)*dy+q.s*.45*noise(T*.12+j*5.1,j*2.3+k*7),q.s]};
  const lamp=(g,x,y,s,c,b,seed,rich)=>{const f=a.p.form,w=s*(f==='long'?.62:f==='round'?1:.8),h=s*(f==='long'?1.35:f==='round'?.95:1.05),wh=[255,255,255],tilt=a.e.wind*.16*Math.sin(T*.8+seed);glow(c)(g,x,y,s*2.9,.38*b);g.save();g.translate(x,y);g.rotate(tilt);
   const G=g.createRadialGradient(0,h*.35,0,0,h*.1,h*1.35);G.addColorStop(0,css(blend(c,wh,.45),.9*b));G.addColorStop(.35,css(c,.6*b));G.addColorStop(1,css(c,.2*b));g.fillStyle=G;const body=k=>{g.beginPath();if(f==='round'||f==='long'){const e=f==='long'?.55:.2;g.moveTo(-w*e*k,-h);g.bezierCurveTo(-w*1.25*k,-h*.7,-w*1.25*k,h*.7,-w*e*k,h);g.lineTo(w*e*k,h);g.bezierCurveTo(w*1.25*k,h*.7,w*1.25*k,-h*.7,w*e*k,-h);g.closePath()}else{g.moveTo(-w*.82*k,-h);g.quadraticCurveTo(-w*1.12*k,0,-w*k,h);g.lineTo(w*k,h);g.quadraticCurveTo(w*1.12*k,0,w*.82*k,-h);g.closePath()}};body(1);g.fill();
   if(rich){g.strokeStyle=css(blend(c,wh,.45),.5*b);g.lineWidth=a.l;for(const k of[1,.66,.33]){body(k);g.stroke()}const n=f==='box'?3:7;g.beginPath();for(let i=1;i<n;i++){const v=i/n*2-1,l=f==='box'?w*(.95+.03*v):w*Math.sqrt(Math.max(.05,1-v*v*.85))*(f==='long'?.98:.95);g.moveTo(-l,v*h);g.quadraticCurveTo(0,v*h+h*.05,l,v*h)}g.stroke()}
   g.strokeStyle=css(blend(c,wh,.6),.95*b);g.lineWidth=Math.max(a.l*1.3,s*.03);g.beginPath();const e=f==='box'?.82:f==='long'?.55:.2;g.moveTo(-w*e,-h);g.lineTo(w*e,-h);const d=f==='box'?1:e;g.moveTo(-w*d,h);g.lineTo(w*d,h);g.stroke();g.restore();glow(blend(c,wh,.6))(g,x,y+h*.35,s*.6,.5*b)};
  const add=(k,at)=>{const L=S[k],[x,y,s]=goal(k,L.length);L.push({x:at?at[0]:x,y:at?at[1]:horizon(),s:at?SZ[k]*.2:0,b:0,d:at?at[2]||0:L.length*.06})};
  return {
  replay(){S.forEach(l=>l.length=0);dead=[]},
  step(dt){T+=dt;const p=a.p,n=keys.map(k=>p[k]),d=n.map((v,k)=>v-S[k].length);
   for(let k=2;k>=1;k--)if(d[k]<=-8&&d[k-1]>=1&&S[k].length+(-d[k])>0){const m=Math.min(10,S[k].length),to=goal(k-1,n[k-1]-1);for(let i=0;i<m;i++)dead.push({...S[k].pop(),k,to,q:0,wait:i*.03});add(k-1,[to[0],to[1],1.1]);flash.push([to[0],to[1],-1.1,k-1]);d[k]+=m;d[k-1]--}
   else if(d[k]>=8&&d[k-1]<=-1&&S[k-1].length){const o=S[k-1].pop();flash.push([o.x,o.y,0,k-1]);for(let i=0;i<Math.min(10,d[k]);i++)add(k,[o.x,o.y,i*.04]);d[k-1]++;}
   for(let k=0;k<3;k++){while(S[k].length<n[k]){add(k,put);put=null}while(S[k].length>n[k])dead.push({...S[k].pop(),k,q:0,wait:0});
    S[k].forEach((o,j)=>{if((o.d-=dt)>0)return;const [x,y,s]=goal(k,j),e=1-Math.exp(-dt*2.6);o.x+=(x-o.x)*e;o.y+=(y-o.y)*e;o.s+=(s-o.s)*e;o.b+=(1-o.b)*e})}
   for(const o of dead){if((o.wait-=dt)>0)continue;if(o.to){o.q+=dt*.95;const e=1-Math.exp(-dt*4.5);o.x+=(o.to[0]-o.x)*e;o.y+=(o.to[1]-o.y)*e;o.s*=1-dt*.5}else{o.q+=dt*.5;o.y-=dt*(.25+o.q*.9);o.x+=dt*.1*Math.sin(T+o.s*50)}}dead=dead.filter(o=>o.q<1);flash=flash.filter(f=>(f[2]+=dt)<1.3)},
  down(x,y){finger={x,y,x0:x,y0:y}},move(x,y){if(finger){finger.x=x;finger.y=y}},
  up(x,y){if(!finger)return;const k=clamp(Math.floor((finger.x0/a.w+1)*1.5),0,2),dy=y-finger.y0,p=a.p,d=Math.hypot(x-finger.x0,dy);if(dy<-.15){if(p[keys[k]]>0)a.set(keys[k],p[keys[k]]-1)}else if(d<.08&&p[keys[k]]<(k?19:9)){put=[x,y,0];a.set(keys[k],p[keys[k]]+1)}finger=null},
  draw(g,t){const hz=horizon(),c3=a.k(3);g.globalCompositeOperation='lighter';
   for(let i=0;i<70;i++){const x=(noise(i*3.1,2.2))*a.w*1.25,y=-a.h+((noise(i*1.7,9)+1)/2)*a.h*1.5;g.fillStyle=css(blend(c3,[255,255,255],.6),.25+.2*Math.sin(t*.8+i));g.fillRect(x,y,a.l*.9,a.l*.9)}
   const all=[];S.forEach((L,k)=>L.forEach((o,j)=>o.d<=0&&all.push([o,k,j,o.b])));dead.forEach((o,j)=>all.push([o,o.k,j,o.b*(o.to?1:1-o.q)]));
   // 水面：灯籠の色がさざ波にうつる
   const wt=a.e.water;for(let i=0;i<26;i++){const q=(i+.5)/26,y=hz+(a.h*1.02-hz)*q**1.4;const G=g.createLinearGradient(-a.w,0,a.w,0),n=16;const b=Array(n+1).fill(0),col=Array.from({length:n+1},()=>[0,0,0]);for(const [o,k,,l] of all){const r=o.s*(2.2+q*3.2);for(let j=0;j<=n;j++){const x=(j/n*2-1)*a.w,e=l*Math.exp(-(((x-o.x-.05*Math.sin(t*1.1+i*1.7))/r)**2))*(k===0?1.1:.8);b[j]+=e;const c=a.k(k);for(let m=0;m<3;m++)col[j][m]+=c[m]*e}}
    for(let j=0;j<=n;j++){const e=b[j],f=Math.min(1,e);G.addColorStop(j/n,css(e>0.02?blend(c3,col[j].map(v=>v/e),f):c3,.13+wt*.75*f*(1-q*.45)))}g.strokeStyle=G;g.lineWidth=a.l*(1+q*2.5);g.beginPath();for(let j=0;j<=70;j++){const x=(j/35-1)*a.w,v=y+(.004+.012*q)*Math.sin(x*(9-q*5)+i*2.3+t*(.8+.02*i));j?g.lineTo(x,v):g.moveTo(x,v)}g.stroke()}
   for(const [o,k,j,b] of all)lamp(g,o.x,o.y,Math.max(0,o.s),a.k(k),b*(.9+.1*Math.sin(t*1.4+j*1.7+k)),j*1.9+k*5,k<2||all.length<26);
   for(const [x,y,q,k] of flash)if(q>0){const e=q/1.3;g.strokeStyle=css(a.k(k),.8*(1-e)**2);g.lineWidth=a.l*2;g.beginPath();g.arc(x,y,SZ[k]*(.6+2.6*(1-(1-e)**3)),0,TAU);g.stroke()}},
  guide(g,label){const p=a.p;g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=a.g*1.3;g.setLineDash([6*a.g,6*a.g]);g.beginPath();for(const s of[-1,1]){g.moveTo(s*a.w/3,-a.h);g.lineTo(s*a.w/3,a.h)}g.stroke();g.setLineDash([]);keys.forEach((k,i)=>{const b=box(i);label('n'+k,b.x,a.h*.74,`\\text{${name[i]}のくらい}`,{size:.95});label('v'+k,b.x,a.h*.87,`${W[i]}\\times ${p[k]}`,{size:1.1,color:p[k]>9?'#ffd27a':'#fff'})})}
 }},
 learn:{
  about:'小さいとうろう10こで、1つ上の{位|くらい}のとうろう1こになります。',
  tex(p){const n=value(p),o=[{note:`100が${p.c}こ、10が${p.x}こ、1が${p.i}こ`,tex:`${p.c*100}+${p.x*10}+${p.i}=${n}`}];if(p.i>9||p.x>9){const q={...p};carry(q);if(q.c!==p.c||q.x!==p.x||q.i!==p.i)o.push({note:'10こを 1つに まとめても、数は同じ（くり上がり）',tex:`${q.c*100}+${q.x*10}+${q.i}=${n}`})}else if(p.x>0)o.push({note:'十を1つ、一の10こに分けても、数は同じ（くり下がり）',tex:`${p.c*100}+${(p.x-1)*10}+${p.i+10}=${n}`});if(p.i<10&&p.i>0){const m=10-p.i;o.push({note:`一のとうろうを あと${m}こ ふやすと、10になって 十の{位|くらい}へ`,tex:`${n}+${m}=${n+m}`})}return o},
  table:p=>({head:['{百|ひゃく}の{位|くらい}','十の{位|くらい}','一の{位|くらい}','数'],rows:[[p.c,p.x,p.i,value(p)]]}),
  ask:['一の{位|くらい}を9こにして、もう1こ ふやすと どうなりますか。','同じ数を、ちがう ならべ方で 作れますか。（「10こ集まったら 1つにする」を切ってみましょう）','とうろうを1こだけ ふやして、数を100 大きくするには、どこをおしますか。']
 },
 check(){let ok=true;for(let c=0;c<=9;c++)for(let x=0;x<=19;x++)for(let i=0;i<=19;i++){const p={c,x,i},v=value(p);carry(p);ok&&=value(p)===v&&(p.i<10||p.c===9)&&(p.x<10||p.c===9)}return[['取りかえても数は変わらない',ok]]}
}};
