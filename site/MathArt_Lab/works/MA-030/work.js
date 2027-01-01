// 割合の曼荼羅：5つの色の票を、円グラフ・帯グラフのステンドグラスにする。平均では、光の柱を同じ高さにならす
export default ({TAU,PI,clamp,mix,css,blend,glow,num,smooth,mod,fract})=>{
 const N='あいうえお',vals=p=>[p.v1,p.v2,p.v3,p.v4,p.v5],total=v=>v.reduce((x,y)=>x+y,0),share=v=>{const s=total(v)||1;return v.map(x=>x/s)},mean=v=>total(v)/v.length;
 return {
 hint:'色を押すと、その色の票が1ふえます',colors:['#ff5f7e','#ffc24b','#3fd8b0','#4b9bff','#a878ff'],glow:.5,still:5,
 params:[
  {k:'view',ja:'見せ方',type:'pick',opts:[['circle','円グラフ'],['band','帯グラフ'],['mean','平均']],v:'circle',main:true},
  ...[18,12,9,7,4].map((v,i)=>({k:'v'+(i+1),ja:N[i]+' の数',min:0,max:40,v,main:true,nice:[2,30]})),
  {k:'rep',ja:'くり返し',min:1,max:12,v:3,main:true,nice:[1,8],if:p=>p.view!=='mean'},
  {k:'rings',ja:'輪・だんの数',min:1,max:12,v:7,main:true,nice:[4,10],if:p=>p.view!=='mean'},
  {k:'twist',ja:'ずらし方',min:0,max:1,step:.02,v:.12,nice:[0,.5],if:p=>p.view!=='mean'},
  {k:'auto',ja:'ゆっくりならす',type:'toggle',v:true,main:true,if:p=>p.view==='mean'},
  {k:'level',ja:'ならす',min:0,max:100,v:0,unit:'%',main:true,if:p=>p.view==='mean'&&!p.auto},
  {k:'spin',ja:'回る速さ',min:-2,max:2,step:.1,v:.5,nice:[-1,1],if:p=>p.view==='circle'},
 ],
 fix(p){if(total(vals(p))===0)p.v1=1},
 presets:[
  {ja:'一つの大きな円',p:{rep:1,rings:9,twist:0},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#ffe9b8']},
  {ja:'万華のまど',p:{rep:8,rings:10,twist:.5,v1:10,v2:8,v3:12,v4:6,v5:14},colors:['#2be0a8','#0fd4ff','#2b7bff','#5b5bff','#ffd98a']},
  {ja:'光のおび',p:{view:'band',rep:2,rings:9,twist:.16},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'ならす光',p:{view:'mean',v1:30,v2:12,v3:22,v4:8,v5:18},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#8fb7c9']},
  {ja:'かたよった票',p:{rep:5,rings:8,twist:.3,v1:36,v2:3,v3:6,v4:2,v5:10},colors:['#4be38a','#f6e58d','#23c4a7','#5aa9ff','#b7f06a']}],
 create(a){let spin=0,lit=[-1,0];const E=()=>[1,2,3,4,5].map(i=>a.e['v'+i]);
  const R=()=>Math.min(a.w,a.h)*.95,turn=j=>-PI/2+spin*(j%2?-1:1)*(j?1:0)+j*a.e.twist*TAU/a.p.rep/2,rad=j=>{const n=a.p.rings;return R()*(.13+.87*Math.pow(j/n,.92))};
  const lev=t=>a.p.auto?smooth(.2,.5,fract(t*.11))*(1-smooth(.75,.98,fract(t*.11))):a.e.level/100;
  const bar=()=>{const m=Math.max(10,...E()),W=Math.min(a.w*1.9,3.2)/5;return{W,k:1.62*a.h/m,y:a.h*.86,x:i=>(i-2)*W}};
  const hit=(x,y)=>{const p=a.p,s=share(vals(p));let f;if(p.view==='circle'){const r=Math.hypot(x,y);let j=0;while(j<p.rings-1&&r>rad(j+1))j++;f=fract((Math.atan2(y,x)-turn(j))/TAU*p.rep)}else if(p.view==='band'){const j=clamp(Math.floor((y/a.h/.96+1)/2*p.rings),0,p.rings-1);f=fract((x/a.w/.97+1)/2*p.rep-j*p.twist)}else return clamp(Math.round(x/bar().W)+2,0,4);let i=0,z=0;while(i<4&&f>z+s[i])z+=s[i++];return i};
  return {
  step(dt){spin+=dt*a.p.spin*.07;lit[1]*=Math.exp(-(a.real||dt)*1.6)},
  down(x,y){const i=hit(x,y),k='v'+(i+1);if(a.p[k]<40)a.set(k,a.p[k]+1);lit=[i,1]},
  draw(g,t){const p=a.p,V=E(),s=share(V),W=[255,255,255];
   const glass=(c,b)=>{g.fillStyle=css(blend(c,W,.06+.12*b),.22+.62*b);g.fill()};
   if(p.view==='circle'){const n=p.rings,al=x=>clamp(x);glow(W)(g,0,0,rad(0)*2.2,.9);for(let j=0;j<n;j++){const r0=rad(j),r1=rad(j+1)-(r1gap(n)),q0=turn(j);let z=0;for(let u=0;u<p.rep;u++)for(let i=0;i<5;i++){if(s[i]<1e-4)continue;const w=s[i]*TAU/p.rep,A=q0+z,B=A+w;z+=w;const pad=Math.min(.007/r1*1.2,w*.2),mid=(A+B)/2,c=a.k(i),b=clamp(.42+.34*Math.sin(j*.95-t*1.1+i*1.7+u)+(lit[0]===i?lit[1]:0),.06,1);
      // 外がわのふちを花びらのように丸くする
      const bulge=Math.min((r1-r0)*.55,w*r1*.32);g.beginPath();g.arc(0,0,r0,B-pad,A+pad,true);const x0=Math.cos(A+pad),y0=Math.sin(A+pad),x1=Math.cos(B-pad),y1=Math.sin(B-pad),re=r1-bulge;g.lineTo(x0*re,y0*re);const m=Math.max(3,Math.ceil(w/.09));for(let q=1;q<=m;q++){const f=q/m,an=mix(A+pad,B-pad,f),rr=re+bulge*Math.sin(f*PI);g.lineTo(Math.cos(an)*rr,Math.sin(an)*rr)}g.closePath();const G=g.createRadialGradient(0,0,r0,0,0,r1);G.addColorStop(0,css(c,.18+.35*b));G.addColorStop(1,css(blend(c,W,.18*b),.3+.65*b));g.fillStyle=G;g.fill();g.strokeStyle=css(blend(c,W,.55),.35+.5*b);g.lineWidth=a.l;g.stroke();
      // 色だけでなく、中の線の本数でも見分けられる（あ＝0本、い＝1本…）
      if(!a.small||n<8){g.beginPath();for(let q=1;q<=i;q++){const an=mix(A,B,q/(i+1));g.moveTo(Math.cos(an)*(r0+(r1-r0)*.18),Math.sin(an)*(r0+(r1-r0)*.18));g.lineTo(Math.cos(an)*(r0+(r1-r0)*.72),Math.sin(an)*(r0+(r1-r0)*.72))}g.strokeStyle=css(W,.2+.35*b);g.lineWidth=a.l*.9;g.stroke()}}}}
   else if(p.view==='band'){const n=p.rings,H=2*a.h*.96/n,L=2*a.w*.97;for(let j=0;j<n;j++){const y=-a.h*.96+j*H,off=fract(j*a.e.twist);for(let u=-1;u<p.rep;u++){let z=(u+off)/p.rep;for(let i=0;i<5;i++){const w=s[i]/p.rep,x0=Math.max(0,z),x1=Math.min(1,z+w);z+=w;if(x1-x0<1e-4)continue;const X=-a.w*.97+x0*L,Y=-a.w*.97+x1*L,c=a.k(i),b=clamp(.45+.33*Math.sin(j*.9-t+i*1.9+u*2)+(lit[0]===i?lit[1]:0),.06,1),r=Math.min(.03,(Y-X)*.4);g.beginPath();g.roundRect(X+.004,y+.006,Math.max(.001,Y-X-.008),H-.012,r);const G=g.createLinearGradient(0,y,0,y+H);G.addColorStop(0,css(blend(c,W,.15),.3+.65*b));G.addColorStop(1,css(c,.16+.4*b));g.fillStyle=G;g.fill();g.strokeStyle=css(blend(c,W,.55),.35+.5*b);g.lineWidth=a.l;g.stroke();g.beginPath();for(let q=1;q<=i;q++){const x=mix(X,Y,q/(i+1));g.moveTo(x,y+H*.2);g.lineTo(x,y+H*.8)}g.strokeStyle=css(W,.2+.3*b);g.stroke()}}}}
   else{const {W:w,k,y,x}=bar(),M=mean(V),f=lev(t);g.globalCompositeOperation='lighter';V.forEach((v,i)=>{const h=mix(v,M,f),X=x(i),c=a.k(i),B=w*.36,b=.55+.2*Math.sin(t*1.1+i*1.3)+(lit[0]===i?lit[1]*.5:0);const G=g.createLinearGradient(0,y,0,y-h*k);G.addColorStop(0,css(c,.12));G.addColorStop(1,css(blend(c,W,.2),.3+.55*b));g.fillStyle=G;g.fillRect(X-B,y-h*k,2*B,h*k);
     g.beginPath();for(let j=0;j<=h;j++){g.moveTo(X-B,y-j*k);g.lineTo(X+B,y-j*k)}g.strokeStyle=css(blend(c,W,.4),.5);g.lineWidth=a.l;g.stroke();g.beginPath();for(let q=-i-1;q<=i+1;q+=2){const u=X+q/(i+2)*B;g.moveTo(u,y);g.lineTo(u,y-h*k)}g.strokeStyle=css(W,.22);g.stroke();
     g.strokeStyle=css(W,.95);g.lineWidth=a.l*2;g.beginPath();g.moveTo(X-B,y-h*k);g.lineTo(X+B,y-h*k);g.stroke();glow(c)(g,X,y-h*k,w*.75,.6*b);
     // もとの高さ
     g.setLineDash([.018,.016]);g.strokeStyle=css(c,.7*f);g.lineWidth=a.l;g.strokeRect(X-B,y-v*k,2*B,v*k);g.setLineDash([]);
     const R2=g.createLinearGradient(0,y,0,y+a.h*.14);R2.addColorStop(0,css(c,.3*b));R2.addColorStop(1,css(c,0));g.fillStyle=R2;g.fillRect(X-B,y+.008,2*B,a.h*.14)});
    g.strokeStyle=css(W,.3+.6*f);g.lineWidth=a.l*1.3;g.setLineDash([.03,.02]);g.beginPath();g.moveTo(-a.w*.97,y-M*k);g.lineTo(a.w*.97,y-M*k);g.stroke();g.setLineDash([])}
   function r1gap(n){return Math.min(.012,R()/n*.08)}},
  guide(g,label){const p=a.p,v=vals(p),s=share(v);if(p.view==='mean'){const {k,y,x}=bar();v.forEach((q,i)=>{label('v'+i,x(i),y-.07,String(q),{size:1.05});label('n'+i,x(i),Math.min(a.h-.05,y+.07),`\\text{${N[i]}}`,{size:.9})});label('m',a.w*.8,y-mean(v)*k-.07,num(mean(v)),{color:'#ffe2a6'});return}
   g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);let z=0;s.forEach((f,i)=>{const m=z+f/2;z+=f;if(f/p.rep<.022)return;const t=`\\text{${N[i]} }${num(f*100,0)}\\%`,o={size:clamp(1.25-p.rep*.07,.62,1)};if(p.view==='circle'){const j=p.rings-1,q=turn(j)+m*TAU/p.rep,r=(rad(j)+rad(j+1))/2;label('p'+i,Math.cos(q)*r,Math.sin(q)*r,t,o)}else label('p'+i,-a.w*.97+m/p.rep*2*a.w*.97,-a.h*.96+a.h*.96/p.rings,t,o)})}
 }},
 learn:{
  about:'5つの色の{数|かず}です（作りもののデータ）。同じ色の{広|ひろ}さの{割合|わりあい}は、どの{輪|わ}でも同じです。',
  tex(p){const v=vals(p),n=total(v);if(p.view==='mean')return[{note:'{平均|へいきん}＝合計÷こ{数|すう}',tex:`(${v.join('+')})\\div 5=${num(mean(v))}`},{note:'0の時も、こ{数|すう}に入れて計算します'}];const s=v[0]/n*100;return[{note:'ぜんぶの{数|かず}',tex:`${v.join('+')}=${n}`},{note:'「あ」の{割合|わりあい}',tex:`${v[0]}\\div ${n}${Math.abs(s-+s.toFixed(1))<1e-9?'=':'\\fallingdotseq '}${num(s/100,3)}\\rightarrow ${num(s,1)}\\%`}]},
  table(p){const v=vals(p),s=share(v);return{head:['',...N,'合計'],rows:[['{数|かず}',...v,total(v)],['{割合|わりあい}(%)',...s.map(x=>num(x*100,1)),100]]}},
  ask:['「あ」の{割合|わりあい}をちょうど50%にしてみましょう。','どの{数|かず}も2倍にすると、円グラフは{変|か}わりますか。','{平均|へいきん}より大きい{数|かず}は、いくつありますか。'],
  moreTitle:'ちゅうい',more:()=>[{note:'{割合|わりあい}を{四捨五入|ししゃごにゅう}すると、合計がちょうど100%にならないことがあります。'}]
 },
 check(){let ok=true;for(let i=1;i<200;i++){const v=[i%41,i*7%41,i*13%41,i*3%41,i*29%41];if(!total(v))continue;ok&&=Math.abs(total(share(v))-1)<1e-9&&Math.abs(v.reduce((s,x)=>s+x-mean(v),0))<1e-9}return[['割合の合計は1、ならすと過不足なし',ok]]}
}};
