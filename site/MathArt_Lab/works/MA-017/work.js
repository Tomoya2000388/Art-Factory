// 星のものさし：想ぞうの重さの星をはかりにのせ、小さな月が決まった道のりを決まった時間で回る
export default ({TAU,PI,clamp,mix,mod,css,blend,glow,noise,num})=>{
 const kg=g=>{const k=Math.floor(g/1000),r=g%1000;return k?`${k}\\,\\text{kg}${r?`\\ ${r}\\,\\text{g}`:''}`:`${r}\\,\\text{g}`},km=m=>{const k=Math.floor(m/1000),r=m%1000;return k?`${k}\\,\\text{km}${r?`\\ ${r}\\,\\text{m}`:''}`:`${r}\\,\\text{m}`},ms=s=>{const k=Math.floor(s/60),r=s%60;return k?`${k}\\,\\text{分}${r?`\\ ${r}\\,\\text{秒}`:''}`:`${r}\\,\\text{秒}`};
 const FAST=10,full=g=>g<=1000?1000:g<=2000?2000:g<=4000?4000:8000; // 時計は10倍の速さ／はかりのいちばん大きい目もり
 const lean=(l,r)=>.34*Math.tanh((r-l)/900); // てんびんのかたむき（右が重いと右が下がる）
 return {
 hint:'星を上下になぞると、重さがかわります',colors:['#ffb05c','#6fb8ff','#c79bff','#7df0d0','#ff7fa8'],glow:.7,still:9,
 params:[
  {k:'tool',ja:'はかる道具',type:'pick',opts:[['scale','てんびん'],['dial','はかり'],['watch','時計']],v:'scale',main:true},
  {k:'l',ja:'左の星の重さ',min:100,max:4000,step:100,v:1200,unit:'g',main:true,nice:[300,3500]},
  {k:'r',ja:'右の星の重さ',min:100,max:4000,step:100,v:800,unit:'g',main:true,nice:[300,3500]},
  {k:'d',ja:'月が回る道のり',min:100,max:5000,step:100,v:1500,unit:'m',main:true},
  {k:'s',ja:'1まわりの時間',min:10,max:180,step:5,v:90,unit:'秒',main:true,nice:[30,120]},
  {k:'tail',ja:'光のあとの長さ',min:.1,max:4,step:.1,v:1.6,nice:[.8,3.5]},
  {k:'belt',ja:'星の輪',min:0,max:1,step:.05,v:.6},
  {k:'dust',ja:'星くず',min:0,max:1,step:.05,v:.5},
 ],
 presets:[
  {ja:'つり合う星',p:{l:2000,r:2000,s:60,tail:3},colors:['#ff8fd8','#7cc8ff','#fff1c9','#c79bff','#66e0ff']},
  {ja:'大きな星をはかる',p:{tool:'dial',l:2400,r:900,tail:2.4},colors:['#ff9a4d','#ffd773','#ff6f8f','#8fd8ff','#fff1c9']},
  {ja:'星の時計',p:{tool:'watch',l:3000,r:500,s:120,d:3000,tail:3.5},colors:['#5ab8ff','#9a8bff','#2de2c5','#ffd98a','#ff8fb8']},
  {ja:'重い月、かるい星',p:{l:300,r:3600,s:40,d:800,tail:2},colors:['#7df0c0','#ff6f9f','#ffd28a','#8a6bff','#5aa9ff']}],
 create(a){const pill=(g,x,y,w,h=13)=>{g.fillStyle='rgba(0,0,0,.72)';g.beginPath();g.roundRect(x-w*a.g,y-h*a.g,2*w*a.g,2*h*a.g,h*a.g);g.fill()};let T=0,B=0,V=0,hold=null,R0=a.random('d'),dust=Array.from({length:200},()=>[R0()*2-1,R0()*2-1,R0(),R0()*9]);
  const rad=g=>.085+.15*Math.cbrt(g/4000),S=()=>Math.min(1,a.w*.72+.05),lap=()=>T*FAST/a.p.s;
  // 星と月の場所：[x, y, 半径, 重さ, 月の回る半径, 色]
  const layout=()=>{const p=a.p,s=S(),l=rad(a.e.l)*s,r=rad(a.e.r)*s;if(p.tool==='scale'){const arm=Math.min(a.w*.6,1.02),cx=Math.cos(B)*arm,sy=Math.sin(B)*arm,y=-a.h*.42+.62;return{arm,piv:[0,-a.h*.42],pans:[[-cx,-a.h*.42-sy+.62],[cx,-a.h*.42+sy+.62]],stars:[[-cx,y-sy-l-.03,l,p.l,l*1.55+.06,0],[cx,y+sy-r-.03,r,p.r,r*1.55+.06,1]]}}
   if(p.tool==='dial'){const y=-a.h*.12;return{y,stars:[[-l*.98-.01,y-l,l,p.l,l*1.5+.05,0],[r*.98+.01,y-r,r,p.r,r*1.5+.05,1]]}}
   return{stars:[[0,0,l*.95,p.l,.72,0],null]}};
  const planet=(g,x,y,r,c,d,t,s)=>{const wh=[255,255,255],G=g.createRadialGradient(x-r*.35,y-r*.4,r*.05,x,y,r);G.addColorStop(0,css(blend(c,wh,.6)));G.addColorStop(.45,css(c,.95));G.addColorStop(1,css(blend(c,[0,0,30],.72),1));glow(c)(g,x,y,r*2.1,.42);g.globalCompositeOperation='source-over';g.fillStyle=G;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.save();g.clip();g.globalCompositeOperation='lighter';for(let i=0;i<17;i++){const v=i/8-1;g.beginPath();for(let j=0;j<=20;j++){const u=j/10-1,X=x+u*r,Y=y+v*r+r*.1*noise(u*1.6+t*.18+s,v*2.2,s)+r*.12*(1-u*u);j?g.lineTo(X,Y):g.moveTo(X,Y)}g.strokeStyle=css(blend(i%3?d:c,wh,.35),.2+.16*Math.sin(i*2+s));g.lineWidth=a.l*(1+(i%3===0));g.stroke()}g.restore();g.globalCompositeOperation='lighter';g.strokeStyle=css(blend(c,wh,.5),.8);g.lineWidth=a.l*1.3;g.beginPath();g.arc(x,y,r,PI*.75,PI*1.75);g.stroke()};
  const orbit=(x,y,R,q,k,flat)=>{const tilt=.5*k+.12*Math.sin(T*.05+k),e=flat?1:.42,u=Math.cos(q)*R,v=Math.sin(q)*R*e;return flat?[x+u,y+v,1]:[x+u*Math.cos(tilt)-v*Math.sin(tilt),y+u*Math.sin(tilt)+v*Math.cos(tilt),Math.sin(q)]};
  // 月の通った道。front=星の手前だけ／うしろだけ
  const trail=(g,x,y,r,R,ci,k,front,flat)=>{const c=a.k(ci+2),wh=[255,255,255],q=lap()*TAU-PI/2+(flat?0:k*2),len=Math.min(5.9,a.e.tail*1.45),n=44;for(let b=0;b<7;b++){const z=R*(1+(b-3)*.028*(flat?.7:1.6));for(let i=0;i<n;i++){const s0=i/n,s1=(i+1)/n,A=orbit(x,y,z,q-len*s0,k,flat),D=orbit(x,y,z,q-len*s1,k,flat);if(!flat&&(A[2]>0)!==front)continue;g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(D[0],D[1]);g.strokeStyle=css(blend(c,a.k(ci+3),s0),(1-s0)**1.4*(b===3?.95:.42));g.lineWidth=a.l*(b===3?2:1);g.stroke()}}
   if(!flat){g.beginPath();let on=false;for(let i=0;i<=80;i++){const p=orbit(x,y,R,i/80*TAU,k,flat);if((p[2]>0)!==front){on=false;continue}on?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);on=true}g.strokeStyle=css(c,.25);g.lineWidth=a.l;g.stroke()}
   const m=orbit(x,y,R,q,k,flat);if(flat||(m[2]>0)===front){glow(c)(g,m[0],m[1],.1,1);glow(wh)(g,m[0],m[1],.05,1)}};
  const face=(g,x,y,R,n,big,c)=>{const wh=[255,255,255];for(const z of[1,.975])g.beginPath(),g.arc(x,y,R*z,0,TAU),g.strokeStyle=css(blend(c,wh,.4),.7),g.lineWidth=a.l*1.4,g.stroke();for(const o of[0,1]){g.beginPath();for(let i=0;i<n;i++){const b=i%big===0;if(b!==!!o)continue;const q=i/n*TAU-PI/2,l=b?.86:.92;g.moveTo(x+Math.cos(q)*R*.96,y+Math.sin(q)*R*.96);g.lineTo(x+Math.cos(q)*R*l,y+Math.sin(q)*R*l)}g.strokeStyle=css(wh,o?.95:.45);g.lineWidth=a.l*(o?1.8:1);g.stroke()}};
  const needle=(g,x,y,q,R,w,c)=>{const u=Math.cos(q),v=Math.sin(q),wh=[255,255,255],G=g.createLinearGradient(x,y,x+u*R,y+v*R);G.addColorStop(0,css(c,.5));G.addColorStop(1,css(blend(c,wh,.6),1));g.fillStyle=G;g.beginPath();g.moveTo(x-v*w-u*R*.12,y+u*w-v*R*.12);g.lineTo(x+u*R,y+v*R);g.lineTo(x+v*w-u*R*.12,y-u*w-v*R*.12);g.closePath();g.fill();glow(c)(g,x+u*R,y+v*R,.05,.9);glow(wh)(g,x,y,.05,.9)};
  let show=0;
  return {
  facts:()=>{const e=mod(lap(),1);return{sec:Math.floor(e*a.p.s),m:Math.round(e*a.p.d)}},
  step(dt){T+=dt;const w=lean(a.p.l,a.p.r);V+=((w-B)*16-V*1.7)*dt;B+=V*dt;show+=(((a.p.l+a.p.r)/full(a.p.l+a.p.r))-show)*(1-Math.exp(-dt*3))},
  down(x,y){const p=a.p,k=p.tool==='watch'||x<0?'l':'r';hold={k,y,v:p[k]}},move(x,y){if(hold)a.set(hold.k,hold.v+(hold.y-y)*3200)},up(){hold=null},
  draw(g,t){const p=a.p,L=layout(),wh=[255,255,255];g.globalCompositeOperation='lighter';
   for(const [x,y,b,s] of dust){const z=a.l*(.5+b);g.fillStyle=css(blend(a.c(b),wh,.5),a.e.dust*(.2+.5*b)*(.65+.35*Math.sin(t*.8+s)));g.fillRect(x*a.w,y*a.h,z,z)}
   if(a.e.dust>0)for(let i=0;i<20;i++){g.beginPath();for(let j=0;j<=60;j++){const x=(j/30-1)*a.w,y=(i/19-.5)*1.5+.4*x*.35+.16*noise(x*.7+i*.1,i*.17,t*.06);j?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=css(a.c(i*.04+.3),.09*a.e.dust*Math.sin((i+.5)/20*PI));g.lineWidth=a.l;g.stroke()}
   if(p.tool==='scale'){const [px,py]=L.piv,c=a.k(4),g0=a.h*.86;
    g.strokeStyle=css(blend(c,wh,.45),.6);g.lineWidth=a.l;for(let i=0;i<=8;i++){const u=i/4-1;g.beginPath();g.moveTo(px+u*.012,py);g.bezierCurveTo(px+u*.03,py+.5,px+u*.02,g0-.3,px+u*.3,g0);g.stroke()}for(let i=0;i<4;i++){g.beginPath();g.ellipse(px,g0+i*.012,.3+i*.03,.03+i*.006,0,0,TAU);g.stroke()}
    const e=[-1,1].map(d=>[px+d*Math.cos(B)*L.arm,py+d*Math.sin(B)*L.arm]);for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(...e[0]);g.quadraticCurveTo(px-Math.sin(B)*i*.028,py+i*.028*Math.cos(B)-.01,...e[1]);g.strokeStyle=css(blend(c,wh,.5),i===0?1:.5);g.lineWidth=a.l*(i===0?2.2:1);g.stroke()}needle(g,px,py,-PI/2+B*1.4,.2,.012,c);
    L.pans.forEach(([x,y],i)=>{const w=.24*S()+.06,col=a.k(i);g.strokeStyle=css(blend(col,wh,.5),.55);g.lineWidth=a.l;g.beginPath();for(const u of[-1,-.5,.5,1]){g.moveTo(...e[i]);g.lineTo(x+u*w,y)}g.stroke();for(let k=0;k<5;k++){g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x,y+.05+k*.028,x+w,y);g.strokeStyle=css(blend(col,wh,.3),.85-.14*k);g.lineWidth=a.l*(k?1:2);g.stroke()}g.beginPath();g.moveTo(x-w,y);g.lineTo(x+w,y);g.stroke()})}
   if(p.tool==='dial'){const R=Math.min(.46,a.h*.46),y=L.y+R+.1,f=full(p.l+p.r),n=f/100,m=f===1000?10:f===2000?20:f===4000?40:80;face(g,0,y,R,m,f===8000?10:f===4000?5:f===2000?5:1,a.k(4));g.strokeStyle=css(blend(a.k(4),wh,.5),.9);g.lineWidth=a.l*2;const w=Math.min(a.w*.8,.8);g.beginPath();g.moveTo(-w,L.y);g.lineTo(w,L.y);g.stroke();for(let k=1;k<6;k++){g.beginPath();g.moveTo(-w,L.y);g.quadraticCurveTo(0,L.y+k*.034,w,L.y);g.lineWidth=a.l;g.strokeStyle=css(a.k(4),.6-.09*k);g.stroke()}const s=show*TAU;for(let i=0;i<60;i++){const q=i/60*s-PI/2;g.beginPath();g.moveTo(Math.cos(q)*R*.3,y+Math.sin(q)*R*.3);g.lineTo(Math.cos(q)*R*.8,y+Math.sin(q)*R*.8);g.strokeStyle=css(a.line(i/60),.3);g.lineWidth=a.l;g.stroke()}needle(g,0,y,s-PI/2,R*.84,.014,a.k(4))}
   if(p.tool==='watch'){const R=.88*Math.min(1,a.w);face(g,0,0,R,60,5,a.k(4));const e=mod(lap(),1)*p.s;for(let i=0;i<Math.floor(e/60);i++){const q=(i+.5)/3*TAU-PI/2;glow(a.k(4))(g,Math.cos(q)*R*.6,Math.sin(q)*R*.6,.09,.9)}const n=Math.floor(e%60);g.beginPath();for(let i=0;i<=n;i++){const q=i/60*TAU-PI/2;g.moveTo(Math.cos(q)*R*.99,Math.sin(q)*R*.99);g.lineTo(Math.cos(q)*R*1.04,Math.sin(q)*R*1.04)}g.strokeStyle=css(a.k(4),1);g.lineWidth=a.l*2.5;g.stroke();needle(g,0,0,(e%60)/60*TAU-PI/2,R*.9,.01,a.k(4))}
   L.stars.forEach((s,i)=>{if(!s)return;const [x,y,r,,R,ci]=s,flat=p.tool==='watch',k=i?-1:1;if(!flat)trail(g,x,y,r,R,ci,k,false,false);if(a.e.belt>0&&!flat)0;planet(g,x,y,r,a.k(ci),a.k(ci+2),t,i*5);trail(g,x,y,r,R,ci,k,true,flat);
    if(a.e.belt>0){const q=.3*k;for(let b=0;b<8;b++){g.save();g.translate(x,y);g.rotate(q);g.beginPath();g.ellipse(0,0,r*(1.16+b*.03),r*(.2+b*.012),0,0,PI);g.strokeStyle=css(blend(a.k(ci+2),wh,.3),a.e.belt*(.55-.05*b));g.lineWidth=a.l;g.stroke();g.restore()}}})},
  guide(g,label){const p=a.p,L=layout();L.stars.forEach((s,i)=>s&&(pill(g,s[0],s[1],s[3]%1000&&s[3]>1000?40:26),label('w'+i,s[0],s[1],kg(s[3]),{size:.95})));const f=mod(lap(),1),x=p.tool==='watch'?0:0;label('t',x,p.tool==='watch'?.42:a.h*.93,`${ms(Math.floor(f*p.s))}`,{size:1,color:'#ffd27a'});if(p.tool==='dial'){const R=Math.min(.46,a.h*.46),y=L.y+R+.1,F=full(p.l+p.r);label('z',0,y-R*.66,'0');for(const i of[1,2,3]){const q=i/4*TAU-PI/2;label('k'+i,Math.cos(q)*R*.66,y+Math.sin(q)*R*.66,kg(F*i/4),{size:.75})}}}
 }},
 learn:{live:true,
  about:'重さ・道のり・時間は、画面の中だけの{想|そう}ぞうの数です。時計は10倍の速さで進みます。',
  tex(p,f){const d=Math.abs(p.l-p.r),t=p.l+p.r;return[{note:d?`${p.l>p.r?'左':'右'}の星が重い。ちがいは`:'左右の重さが同じなので、つり合います',tex:d?`${Math.max(p.l,p.r)}-${Math.min(p.l,p.r)}=${d}\\quad ${kg(d)}`:kg(p.l)},{note:'2つ合わせた重さ',tex:`${t}\\,\\text{g}${t>=1000?`=${kg(t)}`:''}`},{note:'月が1まわりする道のり',tex:`${p.d}\\,\\text{m}${p.d>=1000?`=${km(p.d)}`:''}`},{note:'1まわりの時間',tex:`${p.s}\\,\\text{秒}${p.s>=60?`=${ms(p.s)}`:''}`},...(f?.sec!=null?[{note:'今のまわりで、進んだ時間と道のり',tex:`${ms(f.sec)}\\qquad ${km(f.m)}`}]:[])]},
  table:()=>({head:['はかるもの','小さい{単位|たんい}','大きい{単位|たんい}'],rows:[['重さ','$1000\\,\\text{g}$','$1\\,\\text{kg}$'],['道のり','$1000\\,\\text{m}$','$1\\,\\text{km}$'],['時間','$60\\,\\text{秒}$','$1\\,\\text{分}$']]}),
  ask:['てんびんが、ぴったりつり合うように 右の星の重さをかえましょう。','2つ合わせて、ちょうど3kgになる組み合わせを見つけましょう。','学校の1しゅう、消しゴムの重さ、50m走の時間。それぞれ、どの{単位|たんい}が合いますか。']
 },
 check(){return[['重い方が下がる',lean(500,900)>0&&lean(900,500)<0&&lean(700,700)===0],['単位を直しても同じ',kg(2300)==='2\\,\\text{kg}\\ 300\\,\\text{g}'&&km(1000)==='1\\,\\text{km}'&&ms(90)==='1\\,\\text{分}\\ 30\\,\\text{秒}'],['はかりの目もりにおさまる',[100,1000,1100,4000,8000].every(g=>g<=full(g))]]}
}};
