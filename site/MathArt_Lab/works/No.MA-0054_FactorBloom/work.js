// 因数分解の花：x²・x・1 の面積片を、長方形（因数分解）・ばらばら（展開）・正方形（平方完成）・花にならべかえる
export default ({TAU,PI,GOLD,clamp,mix,mod,num,signed,coef,frac,ease,css,blend,glow,ring,line})=>{
 const ab=Math.abs,sg=v=>v<0?-1:1;
 const poly=p=>[p.k,p.k*p.q+p.p,p.p*p.q];
 const fac=(k,c)=>c?`(${coef(k)}x ${signed(c)})`:k===1?'x':`(${coef(k)}x)`;
 const std=(A,B,C)=>`${coef(A)}x^2${B?' '+signed(B).replace(/ 1$/,' ')+'x':''}${C?' '+signed(C):''}`;
 // 面積片：X＝x²、S＝xの棒を半分に切ったもの（2つで1本）、U＝1。s＝符号
 const pieces=p=>{const o=[];for(let i=0;i<p.k;i++)o.push({t:'X',i,s:1});for(let i=0;i<ab(p.p);i++)for(let h=0;h<2;h++)o.push({t:'S',e:'p',i,h,s:sg(p.p)});for(let j=0;j<p.k;j++)for(let i=0;i<ab(p.q);i++)for(let h=0;h<2;h++)o.push({t:'S',e:'q',i,j,h,s:sg(p.q)});for(let i=0;i<ab(p.p);i++)for(let j=0;j<ab(p.q);j++)o.push({t:'U',i,j,s:sg(p.p)*sg(p.q)});return o};
 const dim=(o,x)=>o.t==='X'?[x,x]:o.t==='S'?[x,.5]:[1,1];
 // それぞれのならべ方：[中心x, 中心y, 回転, 横のび, 縦のび]。R＝全体の半径
 const layout=(kind,p,x)=>{const L=pieces(p),P=ab(p.p),Q=ab(p.q),o=[];
  if(kind==='square'&&(p.k!==1||p.p<0||p.q<0))kind='rect';
  if(kind==='rect'){const W=p.k*x+P,H=x+Q,cx=-W/2,cy=-H/2;for(const v of L)o.push(v.t==='X'?[cx+(v.i+.5)*x,cy+x/2,0,1,1]:v.t==='U'?[cx+p.k*x+v.i+.5,cy+x+v.j+.5,0,1,1]:v.e==='p'?[cx+p.k*x+v.i+.25+v.h*.5,cy+x/2,PI/2,1,1]:[cx+(v.j+.5)*x,cy+x+v.i+.25+v.h*.5,0,1,1]);return{o,R:Math.hypot(W,H)/2,w:W/2,h:H/2}}
  if(kind==='square'){const b=P+Q,z=b/2,S=x+z,cx=-S/2,cols=Math.max(1,Math.ceil(z)),cw=z/cols||1,ch=1/cw;let s=0,u=0;for(const v of L){if(v.t==='X')o.push([cx+x/2,cx+x/2,0,1,1]);else if(v.t==='S'){const m=s++,half=Math.floor(m/2);o.push(m%2?[cx+x/2,cx+x+half*.5+.25,0,1,1]:[cx+x+half*.5+.25,cx+x/2,PI/2,1,1])}else{const m=u++;o.push([cx+x+(m%cols+.5)*cw,cx+x+(Math.floor(m/cols)+.5)*ch,0,cw,ch])}}return{o,R:S*.71,w:S/2,h:S/2,S,z}}
  if(kind==='apart'){const nS=L.filter(v=>v.t==='S').length/2,nU=P*Q,rows=Math.max(x,nS*1.25),uc=Math.max(1,Math.ceil(Math.sqrt(nU))),W1=p.k*(x*1.12),g=x*.35+1,W=W1+(nS?g+x:0)+(nU?g+uc*1.2:0);let s=0,u=0;for(const v of L){if(v.t==='X')o.push([-W/2+(v.i+.5)*x*1.12,0,0,1,1]);else if(v.t==='S'){const m=Math.floor(s/2),h=s%2;s++;o.push([-W/2+W1+g+x/2-.1*x,(m-(nS-1)/2)*1.25+(h-.5)*.5,0,1,1])}else{const m=u++;o.push([W/2-uc*1.2+(m%uc+.5)*1.2,(Math.floor(m/uc)-(Math.ceil(nU/uc)-1)/2)*1.2,0,1,1])}}return{o,R:Math.hypot(W,rows)/2,w:W/2,h:Math.max(rows,Math.ceil(nU/uc)*1.2)/2}}
  // 花：まん中に x²、花びらに x、外の輪に 1
  const nS=L.filter(v=>v.t==='S').length,nU=P*Q,r0=x*.56+(nS?.25:0),rs=Math.max(r0,nS*.62/TAU),r1=nS?rs+x+.35:x*.8;let s=0;const slots=[];const rr=[],cap=r=>Math.floor(TAU*r/1.22);for(let r=r1+.6,sum=0;sum<nU;r+=1.18){rr.push(r);sum+=cap(r)}const all=rr.reduce((s,r)=>s+cap(r),0);let left=nU;rr.forEach((r,m)=>{const c=m===rr.length-1?left:Math.min(left,Math.round(nU*cap(r)/all));for(let i=0;i<c;i++)slots.push([r,TAU*(i+(m%2)*.5)/c]);left-=c});const RR=(slots.length?slots.at(-1)[0]+.7:r1);let u=0;for(const v of L){if(v.t==='X')o.push([0,0,PI/2*v.i/p.k+PI/4,1,1]);else if(v.t==='S'){const q=TAU*s++/nS-PI/2;o.push([Math.cos(q)*(rs+x/2),Math.sin(q)*(rs+x/2),q,1,1])}else{const [r,q]=slots[u++];o.push([Math.cos(q)*r,Math.sin(q)*r,q,1,1])}}return{o,R:RR,w:RR,h:RR}};
 const ORDER=['flower','rect','apart','square'],CYC=[[7,0,1],[13.5,1,2],[18.5,2,3],[25,3,0]],LEN=28;
 return {
 hint:'横になぞると p、縦になぞると q が変わります',colors:['#ff7fb0','#ffc46f','#6fe0d0','#8f7bff'],glow:.55,still:4,
 params:[
  {k:'p',ja:'1つめの因数の定数',tex:'p',min:-9,max:9,v:5,main:true,nice:[2,9]},
  {k:'q',ja:'2つめの因数の定数',tex:'q',min:-9,max:9,v:6,main:true,nice:[2,9]},
  {k:'k',ja:'1つめの x の係数',tex:'k',min:1,max:3,v:1,main:true},
  {k:'form',ja:'ならべ方',type:'pick',opts:[['auto','くり返す'],['flower','花'],['rect','因数分解'],['apart','展開'],['square','平方完成']],v:'auto',main:true,fixed:true},
  {k:'x',ja:'x の長さ',tex:'x',min:2,max:9,step:.1,v:4.6,main:true,learn:true,nice:[3,7]},
  {k:'round',ja:'花びらの丸さ',min:0,max:1,step:.05,v:1},
  {k:'turn',ja:'花の回る速さ',min:-2,max:2,step:.1,v:.5},
 ],
 presets:[
  {ja:'大輪',p:{p:9,q:8,x:7},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff']},
  {ja:'三重の芯',p:{k:3,p:4,q:4,x:4},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff']},
  {ja:'正方形になる式',p:{p:6,q:6,form:'square',x:6},colors:['#ffd773','#ffb347','#ff7a5c','#fff1c9']},
  {ja:'長方形のステンドグラス',p:{k:2,p:7,q:5,form:'rect',x:5},colors:['#b48cff','#ff8fd8','#66e0ff','#7f8cff']}],
 create(a){let time=0,spin=0,from=null,key='',F={};
  const get=k=>{const p=a.p,s=[p.p,p.q,p.k,a.e.x.toFixed(3)].join();if(s!==key){key=s;F={}}return F[k]||=layout(k,p,a.e.x)};
  const now=()=>{if(a.p.form!=='auto')return[a.p.form,a.p.form,0];const c=mod(time,LEN);for(const [s,A,B] of CYC)if(c>=s&&c<s+2.6)return[ORDER[A],ORDER[B],(c-s)/2.6];const i=c<7?0:c<13.5?1:c<18.5?2:c<25?3:0;return[ORDER[i],ORDER[i],0]};
  const fit=f=>Math.min(Math.min(a.w,1.75)*.92/f.w,a.h*(a.guide?.72:.93)/f.h);
  return {
  replay(){time=0},step(dt){time+=dt;spin+=dt*a.p.turn*.1},
  down(x,y,id){from??={id,x,y,p:a.p.p,q:a.p.q}},move(x,y,id){if(from?.id!==id)return;a.set('p',from.p+(x-from.x)*9);a.set('q',from.q+(y-from.y)*9)},up(){from=null},
  facts:()=>({form:now()[1]}),
  draw(g,t){const [A,B,q]=now(),FA=get(A),FB=get(B),L=pieces(a.p),n=L.length,x=a.e.x,sa=fit(FA),sb=fit(FB),bloom=(A==='flower'?1-q:0)+(B==='flower'?q:0);g.globalCompositeOperation='lighter';
   const fl=A==='flower'&&B==='flower'?1:bloom,s0=mix(sa,sb,ease(q));if(fl>.01){for(let i=0;i<5;i++){g.strokeStyle=css(a.k(i),.16*fl);g.lineWidth=a.l;ring(g,0,0,(FA.R||1)*sa*(.35+i*.17)*(1+.02*Math.sin(t+i)))}}
   L.forEach((o,i)=>{const e=ease(clamp(q*1.5-.5*i/n)),P=FA.o[i],Q=FB.o[i],ra=P[2]+(A==='flower'?spin*(o.t==='S'?1:o.t==='U'?-.7:.5):0),rb=Q[2]+(B==='flower'?spin*(o.t==='S'?1:o.t==='U'?-.7:.5):0),rot=(k,v)=>{const w=k==='flower'?spin*(o.t==='S'?1:o.t==='U'?-.7:0):0;return[v[0]*Math.cos(w)-v[1]*Math.sin(w),v[0]*Math.sin(w)+v[1]*Math.cos(w)]},pa=rot(A,P),pb=rot(B,Q),sym=o.t==='S'?PI:PI/2;let dr=mod(rb-ra+sym/2,sym)-sym/2;const S=mix(sa,sb,e),X=mix(pa[0]*sa,pb[0]*sb,e),Y=mix(pa[1]*sa,pb[1]*sb,e),[w,h]=dim(o,x),W=w*mix(P[3],Q[3],e)*S,H=h*mix(P[4],Q[4],e)*S,f=(A==='flower'?1:0)*(1-e)+(B==='flower'?1:0)*e,c=o.t==='X'?a.k(0):o.t==='S'?blend(a.k(1),a.k(0),f*.35*(i%2)):blend(a.k(2),a.k(3),(o.i+o.j)%2*.8),hi=blend(c,[255,255,255],.5),b=.5+.5*Math.sin(t*1.5-Math.hypot(X,Y)*6),z=o.t==='X'?.96:o.t==='S'?.97:.9;
    g.save();g.translate(X,Y);g.rotate(ra+dr*e);const m=Math.min(W,H)*.5*mix(.12,o.t==='X'?.35:1,f*a.e.round),ww=W*z,hh=H*(o.t==='S'?mix(.96,1.5,f):z);const G=o.t==='S'?g.createLinearGradient(-ww/2,0,ww/2,0):g.createLinearGradient(-ww/2,-hh/2,ww/2,hh/2);const al=(o.s<0?.12:1)*(o.t==='X'?mix(1,1.1/a.p.k,f):1);G.addColorStop(0,css(hi,al*(.3+.25*b)));G.addColorStop(.5,css(c,al*.4));G.addColorStop(1,css(c,al*(.16+.12*b)));g.fillStyle=G;g.beginPath();if(o.t==='S'&&f>.02){const k=f*a.e.round,y0=hh/2*(1-k),y1=hh/2;g.moveTo(-ww/2,-y0);g.bezierCurveTo(-ww*.2,-y1*(1+.3*k),ww*.3,-y1*(1+.5*k),ww/2,-y0);g.lineTo(ww/2,y0);g.bezierCurveTo(ww*.3,y1*(1+.5*k),-ww*.2,y1*(1+.3*k),-ww/2,y0);g.closePath()}else if(g.roundRect)g.roundRect(-ww/2,-hh/2,ww,hh,Math.max(0,Math.min(m,ww/2,hh/2)));else g.rect(-ww/2,-hh/2,ww,hh);g.fill();if(o.s<0)g.setLineDash([a.l*4,a.l*4]);g.strokeStyle=css(hi,(.55+.35*b)*(o.t==='X'?mix(1,1/Math.sqrt(a.p.k),f):1));g.lineWidth=a.l*(o.t==='X'?1.6:1);g.stroke();g.setLineDash([]);
    g.strokeStyle=css(hi,.3);g.lineWidth=a.l*.8;if(o.t==='S')line(g,-ww*.42,0,ww*.42,0);else if(o.t==='X')for(let k=1;k<6;k++){const r=1-k*.16;g.strokeRect(-ww/2*r,-hh/2*r,ww*r,hh*r)}g.restore();if(o.t==='U'&&f>.5)glow(c)(g,X,Y,S*.8,(f-.5)*(.4+.5*b))});
   if(fl>.01)glow(a.k(1))(g,0,0,sa*x*.32,.5*fl);
   if((B==='square'&&A===B)&&FB.S){const s=sb,h=FB.S/2*s;g.setLineDash([a.l*6,a.l*5]);g.strokeStyle='#fff';g.lineWidth=a.l*1.6;g.strokeRect(-h,-h,2*h,2*h);g.setLineDash([])}},
  guide(g,label){const [A,B,q]=now();if(q)return;const p=a.p,f=get(A),s=fit(f),x=a.e.x;if(A==='rect'){const W=f.w*s,H=f.h*s;g.strokeStyle='#ffd27a';g.lineWidth=2*a.g;line(g,-W,-H-.04,W,-H-.04);line(g,-W-.04,-H,-W-.04,H);label('w',0,-H-.12,fac(p.k,p.p).replace(/^\(|\)$/g,''),{color:'#ffd27a',size:1.15});label('h',Math.max(-W-.16,-a.w+.16),0,fac(1,p.q).replace(/^\(|\)$/g,''),{color:'#ffd27a',size:1.15})}
   if(A==='apart')label('e',0,-Math.min(a.h*.86,f.h*s+.12),std(...poly(p)),{color:'#ffd27a',size:1.2});if(A==='square'&&f.S){const H=f.h*s;label('s',0,-H-.12,`x+${num(f.z)}`,{color:'#ffd27a',size:1.15});if(p.p!==p.q)label('m',H-.02,H+.1,`\\text{足りない面積 }${num(((p.p-p.q)/2)**2)}`,{size:.95})}}
 }},
 learn:{live:true,
  about:'大きい正方形が $x^2$、細長い片は2枚で $x$、小さい片が $1$ です。ならべ方を変えても、面積の合計は変わりません。長方形で考えられるのは、$p,\\ q$ がどちらも $0$ 以上のときです（負の片は点線で表します）。',
  tex(p,f){const [A,B,C]=poly(p),E=std(A,B,C),o=[{note:'因数分解した形と、展開した形',tex:`${p.k===1&&p.p===p.q&&p.p?`(x ${signed(p.p)})^2`:fac(p.k,p.p)+fac(1,p.q)}=${E}`}];if(p.k===1)o.push({note:'和が $x$ の係数、積が定数になる2つの数',tex:`p+q=${B},\\quad pq=${C}`});
   const c=C-B*B/(4*A),h=B/(2*A),inner=h?`\\left(x ${h<0?'-':'+'} ${frac(ab(B),2*A)}\\right)^2`:'x^2';o.push({note:'平方完成した形',tex:`${coef(A)}${inner}${c?` - ${frac(B*B-4*A*C,4*A)}`:''}`});
   const r1=frac(-p.p,p.k),r2=num(-p.q);o.push({note:`二次方程式 $${E}=0$ の解`,tex:-p.p/p.k===-p.q?`x=${r2}\\ (\\text{重なった解})`:`x=${r1},\\quad x=${r2}`});return o},
  table(p){const [A,B,C]=poly(p);return{head:['$x$','因数の積で計算','展開した式で計算'],rows:[0,1,2,3,5,10].map(x=>[x,(p.k*x+p.p)*(x+p.q),A*x*x+B*x+C])}},
  ask:['展開した式が $x^2+7x+12$ になる $p$ と $q$ を見つけましょう。','$p$ と $q$ を等しくすると、「因数分解」の形はどんな図形になりますか。','「平方完成」で足りない面積は、$p$ と $q$ の差とどんな関係がありますか。'],
  moreTitle:'高校への発展',more:()=>[{note:'係数が $1$ でない二次式の平方完成は、数学Ⅰでくわしく学びます',tex:'ax^2+bx+c=a\\left(x+\\dfrac{b}{2a}\\right)^2-\\dfrac{b^2-4ac}{4a}'}]
 },
 check(){let ok=true,ar=true;for(let k=1;k<4;k++)for(let P=0;P<8;P++)for(let q=0;q<8;q++){const p={k,p:P,q},x=3.7,[A,B,C]=poly(p),L=pieces(p),s=L.reduce((s,o)=>s+dim(o,x).reduce((a,b)=>a*b),0);ok&&=Math.abs(s-(A*x*x+B*x+C))<1e-9&&Math.abs(s-(k*x+P)*(x+q))<1e-9;for(const f of['rect','square'])ar&&=layout(f,p,x).o.every(v=>Math.abs(v[3]*v[4]-1)<1e-9)}const S=layout('square',{k:1,p:5,q:3},4);return[['面積片の合計が式の値と等しい',ok],['ならべかえても片の面積は同じ',ar],['正方形の1辺は x+(p+q)/2',Math.abs(S.S-8)<1e-9]]}
}};
