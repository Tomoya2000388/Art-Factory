// 倍で咲く木：木の高さと花の数が、きまりにしたがって変わる庭。花1つ分の広さはどの木も同じ
export default ({TAU,PI,GOLD,clamp,mix,css,blend,glow,noise,num})=>{
 const total=p=>p.b*p.k,high=(p,i)=>p.rule==='prop'?p.b*i:i;
 const many=(p,i)=>p.rule==='times'?p.b*p.k**(i-1):p.rule==='prop'?high(p,i)*p.k:p.rule==='diff'?i+p.b:Math.max(0,total(p)-i);
 const list=p=>Array.from({length:p.T},(_,i)=>i+1),sum=p=>list(p).reduce((s,i)=>s+many(p,i),0);
 return {
 hint:'木を押すと花がさきなおします。上下になぞると、もとの数が変わります',colors:['#ffd28a','#ff8fb8','#c79bff','#6fc8ff','#4be3b0'],glow:.6,still:7,
 params:[
  {k:'rule',ja:'花がふえるきまり',type:'pick',opts:[['times','前の木の何倍'],['prop','高さの何倍'],['diff','高さより多い'],['sum','たすと同じ数']],v:'times',main:true},
  {k:'b',ja:'もとの数',min:1,max:12,v:3,main:true,nice:[2,8]},
  {k:'k',ja:'何倍',min:2,max:6,v:2,unit:'倍',main:true,if:p=>p.rule!=='diff'},
  {k:'T',ja:'木の数',min:2,max:9,v:7,unit:'本',main:true,nice:[5,9]},
  {k:'form',ja:'花の形',type:'pick',opts:[['petal','花びら'],['star','星'],['light','光の玉']],v:'petal',main:true},
  {k:'pick',ja:'くらべる木',min:1,max:9,v:4,unit:'本め',learn:true,fixed:true},
  {k:'branch',ja:'えだの明るさ',min:0,max:1,step:.05,v:.55},
  {k:'wind',ja:'風',min:0,max:1,step:.05,v:.45},
 ],
 fix(p){while(p.T>2&&sum(p)>760)p.T--;if(p.rule==='sum')p.T=Math.min(p.T,Math.max(2,total(p)));p.pick=Math.min(p.pick,p.T)},
 presets:[
  {ja:'3倍ずつの庭',p:{b:1,k:3,T:6,form:'light'},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'高さの2倍',p:{rule:'prop',b:2,k:4,T:7},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'いつも10多い',p:{rule:'diff',b:10,T:9,form:'star'},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#8fb7c9']},
  {ja:'へっていく花',p:{rule:'sum',b:10,k:2,T:9},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#e6d4ff']},
  {ja:'5倍の大木',p:{b:4,k:5,T:4,form:'petal'},colors:['#b7f06a','#f6e58d','#4be38a','#23c4a7','#5aa9ff']}],
 create(a){let ts=[],drag=null,hot=[-1,0];
  const plan=()=>{const p=a.p,I=list(p),q=I.map(i=>Math.sqrt(many(p,i))),W=1.9*a.w,ground=a.h*.76,gap=Math.min(.09,W*.02),big=Math.max(...q),c=Math.min((W-gap*(p.T-1))/(2*q.reduce((s,v)=>s+Math.max(v,.6),0)),Math.min(.62,a.h*.5)/big);
   let x=0;const free=W-2*c*q.reduce((s,v)=>s+Math.max(v,.6),0),g2=free/p.T;const hm=high(p,p.T);const u=Math.min(...I.map((i,j)=>(ground+a.h*.93-c*q[j]*2)/high(p,i)),a.h*1.25/hm);
   return{ground,c,u,trees:I.map((i,j)=>{const r=c*q[j],w=2*c*Math.max(q[j],.6)+g2,X=-W/2+x+w/2;x+=w;return{x:X,r,H:high(p,i)*u,n:many(p,i),h:high(p,i)}})}};
  return {
  replay(){ts.forEach(q=>q.n=0)},
  step(dt){const P=plan(),d=a.real||dt,k=a.t<=dt*1.5?1:1-Math.exp(-d*4.5);P.trees.forEach((o,i)=>{const s=ts[i]||(ts[i]={...o,r:o.r,n:0,H:0});for(const v of['x','r','H'])s[v]+=(o[v]-s[v])*k;s.c=(s.c||P.c)+(P.c-(s.c||P.c))*k;s.n=s.n<o.n?Math.min(o.n,s.n+dt*Math.max(2.5,o.n*.45)):Math.max(o.n,s.n-dt*(4+s.n))});ts.length=P.trees.length;hot[1]*=Math.exp(-d*1.2)},
  down(x,y){let b=0,m=9;ts.forEach((s,i)=>{const d=Math.abs(s.x-x);if(d<m){m=d;b=i}});a.set('pick',b+1);ts[b].n=Math.min(ts[b].n,0);hot=[b,1];drag=[y,a.p.b]},
  move(x,y){if(drag&&Math.abs(y-drag[0])>.07)a.set('b',clamp(drag[1]-Math.round((y-drag[0])/.1),1,12))},up(){drag=null},
  draw(g,t){const ground=a.h*.76,W=[255,255,255];g.globalCompositeOperation='lighter';
   for(let i=0;i<7;i++){const y=ground+i*i*.006*a.h+.004;g.beginPath();for(let j=0;j<=50;j++){const x=(j/25-1)*a.w,v=y+.004*Math.sin(x*6+i*1.7+t*.6);j?g.lineTo(x,v):g.moveTo(x,v)}g.strokeStyle=css(a.k(3),.34-.045*i);g.lineWidth=a.l;g.stroke()}
   ts.forEach((s,i)=>{const col=a.line(ts.length<2?0:i/(ts.length-1)),n=Math.ceil(s.n),sway=x=>a.e.wind*x*x*(.05*Math.sin(t*.8+i*1.1)+.025*Math.sin(t*1.7+i*2.3)),top=ground-s.H,cy=top-s.r*.82,cx=s.x+sway(1),lit=i===hot[0]?hot[1]:0,sel=a.guide&&i===a.p.pick-1;
    glow(col)(g,cx,cy,s.r*1.7+.05,.22+.25*lit);glow(col)(g,s.x,ground,s.r*.8+.05,.18);
    // みき：1目もりごとに節の光
    const TX=f=>s.x+sway(f*(s.H/(s.H+s.r)))+.012*Math.sin(f*5+i*2),h=Math.max(1,Math.round(s.h||high(a.p,i+1)));for(let j=-1;j<=1;j++){g.beginPath();for(let q=0;q<=16;q++){const f=q/16,x=TX(f)+j*.014*(1.25-f),y=ground-s.H*f;q?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=css(blend(col,W,.3),j?.45:.8);g.lineWidth=a.l*(j?1:1.6);g.stroke()}
    const N=glow(blend(col,W,.6));if(h<=60)for(let j=1;j<=h;j++)N(g,TX(j/h),ground-s.H*j/h,.02,.9);
    // 花
    const all=Math.max(many(a.p,i+1),1),fl=[];for(let j=0;j<n;j++){const z=clamp(s.n-j),r=s.r*Math.sqrt((j+.5)/Math.max(all,n))*.93,q=j*GOLD+i,w=a.e.wind*.02*noise(j*.7,t*.5,i);fl.push([cx+Math.cos(q)*r+w,cy+Math.sin(q)*r*.96+w*.6,z,j])}
    if(a.e.branch>.01){const st=Math.ceil(n/80);g.beginPath();for(let j=0;j<n;j+=st){const [x,y,z]=fl[j];g.moveTo(TX(.82),ground-s.H*.82);g.quadraticCurveTo(mix(TX(1),x,.15),mix(top,y,.35),mix(TX(1),x,z),mix(top,y,z))}g.strokeStyle=css(col,a.e.branch*.6);g.lineWidth=a.l*.9;g.stroke()}
    const e=s.c*.8,G=glow(col),H=glow(blend(col,W,.7)),tiny=e<.012||a.p.form==='light';
    for(const [x,y,z,j] of fl){const tw=.65+.3*Math.sin(t*1.1+j*1.9+i),R=e*z*(1+lit*.15);if(tiny){G(g,x,y,R*1.9,tw);H(g,x,y,R*.8,tw);continue}
     const c=blend(col,a.c(.13*(j%3)+i*.09),.35),m=5,q0=j*1.3+t*.08;g.beginPath();if(a.p.form==='petal')for(let v=0;v<m;v++){const q=q0+v/m*TAU,X=x+Math.cos(q)*R*.52,Y=y+Math.sin(q)*R*.52;g.moveTo(X+Math.cos(q)*R*.5,Y+Math.sin(q)*R*.5);g.ellipse(X,Y,R*.5,R*.33,q,0,TAU)}else{for(let v=0;v<=10;v++){const q=q0+v/10*TAU,o=v%2?R*.42:R;v?g.lineTo(x+Math.cos(q)*o,y+Math.sin(q)*o):g.moveTo(x+Math.cos(q)*o,y+Math.sin(q)*o)}}
     g.fillStyle=css(c,.2+.3*tw);g.fill();if(e>.02){g.strokeStyle=css(blend(c,W,.4),.35+.4*tw);g.lineWidth=a.l*.9;g.stroke()}H(g,x,y,R*.5,tw)}
    if(sel){g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=a.l;g.beginPath();g.arc(cx,cy,s.r+.03,0,TAU);g.stroke()}})},
  guide(g,label){const ground=a.h*.76;ts.forEach((s,i)=>{const n=many(a.p,i+1);label('n'+i,s.x,Math.max(-a.h+.08,ground-s.H-s.r*1.82-.07),String(n),{size:1.05,color:i===a.p.pick-1?'#ffe2a6':'#fff'});label('h'+i,s.x,ground+.09,String(high(a.p,i+1)),{size:.85,color:'#9fd8ff'})})}
 }},
 learn:{
  about:'下の青い数が木の高さ（ふしの{数|かず}）、上の数が花の{数|かず}です。高さが{変|か}わると、花の{数|かず}も{変|か}わります。',
  tex(p){const i=p.pick,n=many(p,i),h=high(p,i),o=[];if(p.rule==='times'){o.push({note:`${i}本めの木の花`,tex:i===1?`${p.b}`:`${many(p,i-1)}\\times ${p.k}=${n}`});if(i>1)o.push({note:`1本めの何倍ですか`,tex:`${n}\\div ${p.b}=${n/p.b}\\ (\\text{倍})`})}
   else if(p.rule==='prop')o.push({note:'高さの何倍かが、いつも同じです',tex:`${h}\\times ${p.k}=${n}`},{note:'1本めの木とくらべると',tex:`\\begin{aligned}\\text{高さ}&\\ ${h}\\div ${high(p,1)}=${i}\\ (\\text{倍})\\\\ \\text{花}&\\ ${n}\\div ${many(p,1)}=${i}\\ (\\text{倍})\\end{aligned}`});
   else if(p.rule==='diff')o.push({note:'高さと花の{数|かず}のちがいが、いつも同じです',tex:`${h}+${p.b}=${n}`});else o.push({note:'高さと花の{数|かず}をたすと、いつも同じです',tex:`${h}+${n}=${total(p)}`});
   if(p.rule!=='sum'){const s={times:null,prop:`□\\times ${p.k}=○`,diff:`□+${p.b}=○`}[p.rule];if(s)o.push({note:'高さを□、花の{数|かず}を○とすると',tex:s})}else o.push({note:'高さを□、花の{数|かず}を○とすると',tex:`□+○=${total(p)}`});return o},
  table:p=>({head:['何本め',...list(p)],rows:[['高さ',...list(p).map(i=>high(p,i))],['花の{数|かず}',...list(p).map(i=>many(p,i))]]}),
  ask:['高さが2倍になった時、花の{数|かず}も2倍になるのは、どのきまりですか。','「前の木の2倍」では、4本めは1本めの何倍ですか。','「たすと同じ数」で、花の{数|かず}がへっていくのはなぜですか。']
 },
 check(){let ok=true;for(let b=1;b<13;b++)for(let k=2;k<7;k++)for(let i=1;i<9;i++){const q=r=>({rule:r,b,k});ok&&=many(q('times'),i+1)===many(q('times'),i)*k&&many(q('prop'),i)===high(q('prop'),i)*k&&many(q('diff'),i)-high(q('diff'),i)===b&&(i>b*k||many(q('sum'),i)+high(q('sum'),i)===b*k)}return[['4つのきまり',ok]]}
}};
