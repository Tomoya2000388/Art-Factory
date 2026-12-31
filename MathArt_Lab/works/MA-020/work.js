// 結晶を分ける：結晶を同じ数ずつ配ると、分ける数と同じ数のうでを持つ雪の結晶になる。のこりは外がわで光る
export default ({TAU,PI,clamp,mix,css,blend,glow,num,noise})=>{
 // 整数：n÷d。小数：0.1 を1つと数えて同じ計算をする
 const share=(n,d)=>({q:Math.floor(n/d),r:n%d});
 const F=(a,b)=>`\\dfrac{${a}}{${b}}`,dec=t=>num(t/10,1);
 const result=p=>p.op==='add'?p.fa+p.fb:p.fa-p.fb;
 return {
 hint:'押すと結晶がふえます。横になぞると、分ける数が変わります',colors:['#7fe3ff','#8a9bff','#d9b8ff','#ffd28a','#ff8fc8'],glow:.6,still:5,
 params:[
  {k:'mode',ja:'分けるもの',type:'pick',opts:[['int','整数'],['dec','小数'],['frac','分数']],v:'int',main:true},
  {k:'n',ja:'結しょうの数',min:1,max:150,v:76,unit:'こ',main:true,nice:[30,140],if:p=>p.mode==='int'},
  {k:'x',ja:'全体の大きさ',min:.1,max:15,step:.1,v:8.6,main:true,nice:[4,15],if:p=>p.mode==='dec'},
  {k:'d',ja:'分ける数',min:1,max:12,v:6,main:true,nice:[3,12],if:p=>p.mode!=='frac'},
  {k:'den',ja:'分母',min:2,max:16,v:9,main:true,nice:[5,14],if:p=>p.mode==='frac'},
  {k:'fa',ja:'1つめの分子',min:0,max:16,v:5,main:true,nice:[2,9],if:p=>p.mode==='frac'},
  {k:'fb',ja:'2つめの分子',min:0,max:16,v:7,main:true,nice:[2,9],if:p=>p.mode==='frac'},
  {k:'op',ja:'たす・ひく',type:'pick',opts:[['add','たす'],['sub','ひく']],v:'add',main:true,if:p=>p.mode==='frac'},
  {k:'form',ja:'ならべ方',type:'pick',opts:[['snow','雪のけっしょう'],['band','おび']],v:'snow',main:true},
  {k:'open',ja:'えだの開き',min:0,max:80,v:42,unit:'°',nice:[25,65]},
  {k:'thick',ja:'けっしょうの太さ',min:.4,max:1.6,step:.05,v:1},
 ],
 fix(p){p.fa=Math.min(p.fa,p.den);p.fb=Math.min(p.fb,p.den);if(p.op==='sub')p.fb=Math.min(p.fb,p.fa)},
 presets:[
  {ja:'十二のうで',p:{n:149,d:12,open:55,thick:1.2},colors:['#b6f5ff','#7cc8ff','#5b8bff','#ffffff','#ffd98a']},
  {ja:'三つに分ける',p:{n:46,d:3,open:48,thick:1.3},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#ffe9b8']},
  {ja:'小数の星',p:{mode:'dec',x:12.7,d:5,open:38},colors:['#2be0a8','#0fd4ff','#b6f5ff','#ffd28a','#5b5bff']},
  {ja:'分数の冠',p:{mode:'frac',den:14,fa:9,fb:12},colors:['#ff9a76','#ff5d8f','#ffd98a','#fff1c9','#c79bff']},
  {ja:'光のたな',p:{n:93,d:7,form:'band'},colors:['#ffd773','#ffb347','#fff1c9','#ff6f5c','#8fb7c9']}],
 create(a){let ps=[],drag=null;const waves=[];
  // 1つずつの置き場所。kind 0＝配られたもの 1＝のこり 2＝とりさったもの
  const target=()=>{const p=a.p,o=[],T=a.e.thick,R=Math.min(a.w,a.h)*.97;
   if(p.mode==='frac'){const c=p.den,n=result(p),all=p.op==='add'?n:p.fa;
    if(p.form==='snow'){for(let i=0;i<Math.max(all,c);i++){const lap=Math.floor(i/c),q=(i%c+.5)/c*TAU-PI/2,r0=lap?R*.64:R*.17,L=lap?R*.34:R*.44,w=Math.min(lap?.085:.13,TAU*(r0+L*.55)/c*.4)*T;o.push({x:Math.cos(q)*(r0+L/2),y:Math.sin(q)*(r0+L/2),q,L,w,c:i<p.fa?0:p.op==='add'&&i<n?4:1,kind:i>=all?3:p.op==='sub'&&i>=n?2:0})}}
    else{const W=Math.min(a.w*.94,1.6),wide=2*W/c/2,row=(k,from,to,col,kind,y)=>{for(let i=from;i<to;i++)o.push({x:-W+(i+.5)*wide,y,q:-PI/2,L:.42,w:Math.min(wide*.46,.16)*T,c:col,kind})};row(0,0,p.fa,0,0,-.6);row(1,0,p.fb,4,0,0);if(p.op==='add'){row(2,0,p.fa,0,0,.6);row(2,p.fa,n,4,0,.6)}else{row(2,0,n,0,0,.6);row(2,n,p.fa,1,2,.6)}}
    return o}
   const isD=p.mode==='dec',N=isD?Math.round(p.x*10):p.n,{q,r}=share(N,p.d),rem=(i,m)=>{const an=(i+.5)/m*TAU-PI/2+PI/p.d,rr=R*.93;return{x:Math.cos(an)*rr*(a.w>a.h?1.25:1),y:Math.sin(an)*rr*(a.h>a.w?1.15:1),q:an,L:.17,w:.034*T,c:3,kind:1}};
   if(p.form==='snow'){const open=a.e.open*PI/180;
    if(isD){const big=Math.floor(q/10),sm=q%10,unit=Math.min(.34,.8/Math.max(1,big+1));for(let i=0;i<p.d;i++){const an=i/p.d*TAU-PI/2,u=[Math.cos(an),Math.sin(an)];for(let k=0;k<big;k++){const rr=.1+unit*(k+.5);o.push({x:u[0]*rr*R,y:u[1]*rr*R,q:an,L:unit*R*.98,w:Math.min(.085,.5*(rr+.1)*R*TAU/p.d*.5)*T,c:k%3,kind:0,one:10})}
      for(let k=0;k<sm;k++){const rr=.12+unit*big+(.78-unit*big)*(k/Math.max(3,sm)),s=k%2?1:-1,b=an+s*open,L=.2*R*(1-k*.045);o.push({x:u[0]*rr*R+Math.cos(b)*L/2,y:u[1]*rr*R+Math.sin(b)*L/2,q:b,L,w:.026*T,c:(k>>1)%3,kind:0})}}}
    else for(let i=0;i<p.d;i++){const an=i/p.d*TAU-PI/2,u=[Math.cos(an),Math.sin(an)],pairs=Math.ceil(q/2);for(let k=0;k<q;k++){const j=k>>1,top=k===q-1&&q%2,s=k%2?1:-1,f=pairs>1?j/(pairs-1):.4,rr=(.13+.62*f)*R,b=top?an:an+s*open*(1-.25*f),L=R*(top?.3:mix(.16,.27,Math.sin(f*PI)*.8+.2)*(p.d>8?.8:1))*clamp(9/pairs,.55,1);o.push({x:u[0]*rr+Math.cos(b)*L/2,y:u[1]*rr+Math.sin(b)*L/2,q:b,L,w:Math.min(L*.17,.05)*T,c:j%3,kind:0})}}
    for(let i=0;i<r;i++)o.push(rem(i,r))}
   else{const cols=isD?Math.floor(q/10)+Math.min(1,q%10):q,H=1.72/(p.d+(r?1:0)),W=Math.min(a.w*.94,1.65);
    const row=(j,m,kind)=>{const y=-.86+(j+.5)*H,L=H*.84;if(!isD){const s=Math.min(2*W/Math.max(q,r,1),.3);for(let k=0;k<m;k++)o.push({x:(k-(m-1)/2)*s,y,q:-PI/2,L,w:Math.min(s*.46,H*.3)*T,c:kind?3:k%3,kind})}
     else{const s=2*W/Math.max(10,q,r);for(let k=0;k<m;k++)o.push({x:-W+(k+.5)*s,y,q:-PI/2,L,w:Math.min(s*.46,H*.4)*T,c:kind?3:Math.floor(k/10)%3,kind})}};
    if(isD){for(let j=0;j<p.d;j++)row(j,q,0);if(r)row(p.d,r,1)}else{for(let j=0;j<p.d;j++)row(j,q,0);if(r)row(p.d,r,1)}}
   return o};
  const shard=(g,s,b)=>{const {L,w,kind}=s,c=a.k(s.c),W=[255,255,255];g.save();g.translate(s.x,s.y);g.rotate(s.q);const h=L/2,e=Math.min(h*.55,w*1.7);
   const path=()=>{g.beginPath();g.moveTo(-h,0);g.lineTo(-h+e,-w);g.lineTo(h-e,-w);g.lineTo(h,0);g.lineTo(h-e,w);g.lineTo(-h+e,w);g.closePath()};
   if(kind>=2){path();g.strokeStyle=css(c,kind===3?.22:.75);g.lineWidth=a.l;if(kind===2)g.setLineDash([.02,.02]);g.stroke();g.setLineDash([]);g.restore();return}
   const hot=kind===1?.45:0;g.fillStyle=css(blend(c,W,hot),.16+.2*b+hot*.3);path();g.fill();
   g.fillStyle=css(blend(c,W,.25),.16+.4*b);g.beginPath();g.moveTo(-h,0);g.lineTo(-h+e,-w);g.lineTo(h-e,-w);g.lineTo(h,0);g.lineTo(h-e,-w*.28);g.lineTo(-h+e,-w*.28);g.closePath();g.fill();
   g.fillStyle=css(c,.1+.25*(1-b));g.beginPath();g.moveTo(-h,0);g.lineTo(-h+e,w*.45);g.lineTo(h-e,w*.45);g.lineTo(h,0);g.lineTo(h-e,w);g.lineTo(-h+e,w);g.closePath();g.fill();
   path();g.moveTo(-h,0);g.lineTo(-h+e,-w*.28);g.lineTo(h-e,-w*.28);g.lineTo(h,0);g.moveTo(-h,0);g.lineTo(-h+e,w*.45);g.lineTo(h-e,w*.45);g.lineTo(h,0);g.strokeStyle=css(blend(c,W,.5),.38+.5*b+hot*.4);g.lineWidth=a.l;g.stroke();
   if(s.one){for(let i=1;i<10;i++){const x=-h+L*i/10;g.moveTo(x,-w*.8);g.lineTo(x,w*.8)}g.globalAlpha=.5;g.stroke();g.globalAlpha=1}g.restore()};
  return {
  step(dt){const T=target(),k=a.t<=dt*1.5?1:1-Math.exp(-(a.real||dt)*5);T.forEach((o,i)=>{let s=ps[i];if(!s){ps[i]={...o,x:k===1?o.x:o.x*.1,y:k===1?o.y:o.y*.1,L:k===1?o.L:.01};return}let d=o.q-s.q;d-=Math.round(d/TAU)*TAU;s.q+=d*k;for(const n of['x','y','L','w'])s[n]+=(o[n]-s[n])*k;s.c=o.c;s.kind=o.kind;s.one=o.one});ps.length=T.length},
  down(x,y){drag={x,y,x0:x,m:0,d0:a.p.mode==='frac'?a.p.den:a.p.d};waves.push([x,y,a.t]);if(waves.length>5)waves.shift()},
  move(x,y){if(!drag)return;drag.m=Math.max(drag.m,Math.abs(x-drag.x0));if(drag.m>.06){const frac=a.p.mode==='frac';a.set(frac?'den':'d',clamp(drag.d0+Math.round((x-drag.x0)/.13),frac?2:1,frac?16:12))}},
  up(){if(drag&&drag.m<=.06){const p=a.p;if(p.mode==='int')a.set('n',p.n>=150?1:p.n+1);else if(p.mode==='dec')a.set('x',p.x>=15?.1:p.x+.1);else a.set('fa',p.fa>=p.den?0:p.fa+1)}drag=null},
  draw(g,t){while(waves.length&&t-waves[0][2]>4)waves.shift();g.globalCompositeOperation='lighter';const snow=a.p.form==='snow';
   if(snow){glow(a.k(0))(g,0,0,.5,.35);const p=a.p,n=p.mode==='frac'?p.den:p.d;g.strokeStyle=css(a.k(1),.35);g.lineWidth=a.l*1.2;if(p.mode!=='frac'){g.beginPath();for(let i=0;i<n;i++){const q=i/n*TAU-PI/2;g.moveTo(Math.cos(q)*.05,Math.sin(q)*.05);g.lineTo(Math.cos(q)*.76,Math.sin(q)*.76)}g.stroke()}}
   for(const s of ps){let b=.5+.38*Math.sin(Math.hypot(s.x,s.y)*5-t*1.1+noise(s.x*2,s.y*2)*2);for(const [x,y,T] of waves){const f=Math.hypot(s.x-x,s.y-y)-(t-T)*.9;b+=Math.exp(-f*f*60)*Math.exp(-(t-T)*.7)}if(s.kind===1){glow(a.k(3))(g,s.x,s.y,.2,.8)}shard(g,s,clamp(b,.05,1.2))}},
  guide(g,label){const p=a.p;if(p.mode==='frac'){if(p.form==='snow'){label('n',0,0,F(result(p),p.den),{size:.8})}else[[p.fa,-.6],[p.fb,0],[result(p),.6]].forEach(([v,y],i)=>label('r'+i,-Math.min(a.w*.94,1.6)*.0,y+.27,F(v,p.den),{size:.72}));return}
   const isD=p.mode==='dec',N=isD?Math.round(p.x*10):p.n,{q,r}=share(N,p.d);if(p.form==='snow')for(let i=0;i<p.d;i++){const an=i/p.d*TAU-PI/2+PI/p.d,rr=.5;g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=a.g;g.setLineDash([6*a.g,5*a.g]);g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(an)*.8,Math.sin(an)*.8);g.stroke();g.setLineDash([]);const b=i/p.d*TAU-PI/2;label('a'+i,Math.cos(b)*.62,Math.sin(b)*.62,`\\colorbox{black}{$${isD?dec(q):q}$}`,{size:.9})}
   else for(let i=0;i<p.d;i++)label('a'+i,-a.w*.95,-.86+(i+.5)*1.72/(p.d+(r?1:0)),isD?dec(q):String(q));
   ps.forEach((s,i)=>{if(s.kind===1&&i===ps.length-1)label('r',s.x*(p.form==='snow'?.86:1),p.form==='snow'?s.y*.86:s.y-.0,`\\text{あまり }${isD?dec(r):r}`,{color:'#ffe2a6'})})}
 }},
 learn:{
  about:'同じ大きさに分けています。外がわで明るく光るのは、分けきれなかった「あまり」です。',
  tex(p){if(p.mode==='frac'){const n=result(p),o=[{note:'{分母|ぶんぼ}が同じ時は、{分子|ぶんし}だけを計算します',tex:`${F(p.fa,p.den)}${p.op==='add'?'+':'-'}${F(p.fb,p.den)}=${F(n,p.den)}`}];if(n>=p.den){const w=Math.floor(n/p.den),r=n%p.den;o.push({note:'{整数|せいすう}や{帯分数|たいぶんすう}で表すと',tex:r?`${F(n,p.den)}=${w}${F(r,p.den)}`:`${F(n,p.den)}=${w}`})}return o}
   const isD=p.mode==='dec',N=isD?Math.round(p.x*10):p.n,{q,r}=share(N,p.d),f=v=>isD?dec(v):String(v);const o=[{note:isD?`0.1が ${N}こあると考えます`:`${p.d}つに分けると`,tex:`${f(N)}\\div ${p.d}=${f(q)}${r?`\\text{ あまり }${f(r)}`:''}`},{note:'たしかめ（わる数×{商|しょう}＋あまり＝わられる数）',tex:`${p.d}\\times ${f(q)}+${f(r)}=${f(N)}`}];return o},
  table(p){if(p.mode==='frac')return{head:['','1つめ','2つめ','{答|こた}え'],rows:[[`$\\frac{1}{${p.den}}$ が`,p.fa+'こ',p.fb+'こ',result(p)+'こ']]};const isD=p.mode==='dec',N=isD?Math.round(p.x*10):p.n,f=v=>isD?dec(v):v;return{head:['分ける数','1つ分','あまり'],rows:[2,3,4,5,6,7,8,9].map(d=>{const s=share(N,d);return[d,f(s.q),f(s.r)]})}},
  ask:['あまりが0になるのは、いくつに分けた時ですか。','あまりが、分ける数より大きくなることはありますか。','小数でも、0.1をもとにすると整数と同じように計算できるのはなぜですか。'],
 },
 check(){let ok=true;for(let n=1;n<=150;n++)for(let d=1;d<=12;d++){const s=share(n,d);ok&&=s.q*d+s.r===n&&s.r<d&&s.r>=0}return[['わる数×商＋あまり＝わられる数',ok],['小数の読みかえ',dec(share(86,6).q)==='1.4']]}
}};
