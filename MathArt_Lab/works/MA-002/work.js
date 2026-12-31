// 花びらの足し引き：2色の花びらを足し、風で取り去る。数えた枚数と式がいつも一致する
export default ({TAU,PI,clamp,mix,css,blend,glow,noise,easeOut})=>{
 // i番目の花びらの色。2色をなるべくまんべんなく混ぜて並べる
 const order=(a,b)=>{const o=[];let x=0,y=0;for(let i=0;i<a+b;i++)(x+1)*(b||1e-9)<=(y+1)*(a||1e-9)&&x<a||y>=b?(o.push(0),x++):(o.push(1),y++);return o};
 return {
 hint:'花の左右を押すと花びらがふえ、下へはらうと風で落ちます',colors:['#ff6f9f','#ffc46b','#7fd8ff'],glow:.55,still:6,
 params:[
  {k:'a',ja:'1つめの色',min:0,max:10,v:7,unit:'まい',main:true,nice:[3,10]},
  {k:'b',ja:'2つめの色',min:0,max:10,v:5,unit:'まい',main:true,nice:[2,10]},
  {k:'take',ja:'風でとる',min:0,max:20,v:3,unit:'まい',main:true,nice:[0,6]},
  {k:'form',ja:'花びらの形',type:'pick',opts:[['round','まるい'],['long','ほそい'],['tip','とがった']],v:'round',main:true},
  {k:'vein',ja:'すじの数',min:3,max:16,v:10},
  {k:'sway',ja:'ゆれ',min:0,max:1,step:.05,v:.5},
 ],
 fix(p){p.take=Math.min(p.take,p.a+p.b)},
 presets:[
  {ja:'さくら',p:{a:5,b:0,take:0,form:'round'},colors:['#ffb7d2','#ff7fae','#ffe3ef']},
  {ja:'十でひとつ',p:{a:6,b:4,take:0,form:'tip'},colors:['#8a6bff','#2de2c5','#6fd3ff']},
  {ja:'二十の花',p:{a:10,b:10,take:0,form:'long'},colors:['#ff8a3c','#ffd98a','#ff5fa2']},
  {ja:'散りぎわ',p:{a:8,b:6,take:9,form:'round'},colors:['#ff5d8f','#c79bff','#7cc8ff']},
  {ja:'青い花',p:{a:9,b:3,take:2,form:'tip'},colors:['#2b7bff','#b6f5ff','#2be0a8']}],
 create(a){let ps=[],drag=null;
  const cy=()=>-a.h*.16,R=()=>Math.min(a.w*.88,a.h*.8),water=()=>a.h*.8;
  const target=()=>{const {a:x,b:y,take}=a.p,o=order(x,y),n=o.length,big=n>10?Math.ceil(n*.6):n;return o.map((c,i)=>{const inner=i>=big,m=inner?n-big:big,k=inner?i-big:i;return{c,ang:(k+(inner?.5:0))/m*TAU-PI/2,len:inner?.6:1,wide:clamp(1.5/m*2.4,.3,.62),off:i>=n-take,slot:i-(n-take),take}})};
  return {
  replay(){ps=[]},
  step(dt,t){const T=target(),k=1-Math.exp(-dt*5);while(ps.length<T.length)ps.push({ang:T[ps.length].ang,len:0,wide:.3,fall:0,f:1,x:0,s:ps.length*1.7,wait:ps.length*.05});
   ps.length=T.length;ps.forEach((q,i)=>{const o=T[i];if((q.wait-=dt)>0)return;let d=o.ang-q.ang;d-=Math.round(d/TAU)*TAU;q.ang+=d*k;q.len+=(o.len-q.len)*k*.7;q.wide+=(o.wide-q.wide)*k;q.c=o.c;q.fall=clamp(q.fall+(o.off?dt*.42:-dt*1.1));const want=(o.slot+.5-o.take/2)*Math.min(.2,a.w*1.8/Math.max(1,o.take));q.x+=(want-q.x)*k})},
  down(x,y){drag={x,y,d:0,moved:false}},
  move(x,y){if(!drag)return;const d=Math.hypot(x-drag.x,y-drag.y);drag.x=x;drag.y=y;drag.d+=d;if(drag.d>.35){drag.d=0;drag.moved=true;if(a.p.take<a.p.a+a.p.b)a.set('take',a.p.take+1)}},
  up(x,y){if(drag&&!drag.moved&&drag.d<.05){const k=x<0?'a':'b';if(a.p[k]<10)a.set(k,a.p[k]+1)}drag=null},
  draw(g,t){const r=R(),Y=cy(),wy=water();g.globalCompositeOperation='lighter';
   // 水面
   for(let i=0;i<9;i++){const y=wy+(i-2)*.035*(1+i*.12);g.beginPath();for(let j=0;j<=60;j++){const x=(j/30-1)*a.w,v=y+.008*Math.sin(x*7+i*2.1+t*.8)+.006*Math.sin(x*13-t*1.1+i);j?g.lineTo(x,v):g.moveTo(x,v)}g.strokeStyle=css(a.k(2),.28-.026*i);g.lineWidth=a.l;g.stroke()}
   // 光の花粉（数には入らないので、小さくぼんやり）
   const dust=glow(a.k(2));for(let i=0;i<46;i++){const u=noise(i*3.7,1.3)*a.w*1.1+.08*noise(i,t*.2),v=noise(i*5.1,8.8)*a.h*.95+.08*noise(t*.2,i+4);dust(g,u,v,.012+.012*(i%3),.3+.25*Math.sin(t+i*2))}
   const petal=(q,i)=>{const f=q.fall,e=f*f*(3-2*f),sway=a.e.sway*(.05*Math.sin(t*.9+q.s)+.03*Math.sin(t*1.7+q.s*2)),L=r*q.len*(1-.5*e),B=L*q.wide*(1+.04*Math.sin(t*1.1+q.s)*a.e.sway);if(L<.01)return;
    const fx=Math.sin(f*7+q.s)*.28*Math.sin(f*PI),x=mix(Math.cos(q.ang)*r*.06,q.x-.0,e)+fx,y=mix(Y+Math.sin(q.ang)*r*.06,wy-.02+.008*Math.sin(t*1.3+q.s),e),an=mix(q.ang+sway,q.ang+(Math.round((q.ang)/TAU)*TAU-q.ang)-PI/2+.25*Math.sin(q.s),e)+Math.sin(f*9+q.s)*.7*Math.sin(f*PI),flat=mix(1,.62,e);
    g.save();g.translate(x,y);if(e>.5)g.scale(1,flat);g.rotate(an);const c=a.k(q.c||0),wh=[255,255,255],G=g.createLinearGradient(0,0,L,0);G.addColorStop(0,css(blend(c,wh,.5),.5));G.addColorStop(.35,css(c,.26));G.addColorStop(1,css(c,.5));
    const path=k=>{const w=B*k;g.beginPath();g.moveTo(0,0);if(a.p.form==='round')g.bezierCurveTo(L*.3,w*.9,L*.95,w*1.25,L*(1-.05*Math.abs(k)),w*.12),g.bezierCurveTo(L*.95,0,L*.95,0,L*.93,0);else if(a.p.form==='long')g.bezierCurveTo(L*.3,w*.75,L*.8,w*.75,L,0);else g.bezierCurveTo(L*.25,w*1.3,L*.6,w*.9,L,0)};
    g.beginPath();const side=s=>{const w=B*s;if(a.p.form==='round'){return[[L*.3,w*.9,L*.95,w*1.25,L*.96,w*.12],[L*.95,0,L*.95,0,L*.93,0]]}return a.p.form==='long'?[[L*.3,w*.75,L*.8,w*.75,L,0]]:[[L*.25,w*1.3,L*.6,w*.9,L,0]]};
    g.moveTo(0,0);for(const s of side(1))g.bezierCurveTo(...s);g.lineTo(0,0);g.moveTo(0,0);for(const s of side(-1))g.bezierCurveTo(...s);g.lineTo(0,0);g.fillStyle=G;g.fill();
    const n=Math.round(a.e.vein);for(let j=0;j<=n;j++){const k=j/n*2-1,edge=Math.abs(k)>.98;path(k);g.strokeStyle=css(blend(c,wh,.3),edge?.85:.2+.14*Math.sin(t*1.2+q.s+k*3));g.lineWidth=a.l*(edge?1.4:.8);g.stroke()}
    g.restore()};
   ps.forEach((q,i)=>{if(q.fall>=1){const w=(t*.35+q.s)%1;g.strokeStyle=css(a.k(2),.35*(1-w));g.lineWidth=a.l;g.beginPath();g.ellipse(q.x,wy,.05+w*.2,(.05+w*.2)*.28,0,0,TAU);g.stroke()}});ps.forEach(petal);
   // 花のまん中
   const m=a.k(1),gm=glow(blend(m,[255,255,255],.3));for(let i=0;i<34;i++){const d=r*.115*Math.sqrt(i/34),q=i*2.39996+t*.08;gm(g,Math.cos(q)*d,Y+Math.sin(q)*d,.022,.75+.25*Math.sin(t*2+i))}gm(g,0,Y,r*.26,.5)},
  guide(g,label){const p=a.p,r=R();const T=target();T.forEach((o,i)=>{const q=ps[i];if(!q||q.fall>.02)return;const d=r*q.len*.72;label('p'+i,Math.cos(q.ang)*d,cy()+Math.sin(q.ang)*d,String(i+1),{size:.95})});for(let i=0;i<p.take;i++){const q=ps[T.length-p.take+i];if(q?.fall>=1)label('t'+i,q.x,water()+.1,String(i+1),{size:.85})}}
 }},
 learn:{
  about:'花びらの{数|かず}を かぞえてみよう。',
  tex(p){const n=p.a+p.b,o=[{note:'あわせると',tex:`${p.a}+${p.b}=${n}`}];if(p.take)o.push({note:'風で とると',tex:`${n}-${p.take}=${n-p.take}`});return o},
  table:p=>{const o=order(p.a,p.b).slice(0,p.a+p.b-p.take),x=o.filter(c=>c===0).length;return{head:['','1つめの色','2つめの色','ぜんぶ'],rows:[['さいしょ',p.a,p.b,p.a+p.b],['のこり',x,o.length-x,o.length]]}},
  ask:['ぜんぶで 10まいになる花を、ちがう くみあわせで 作ってみよう。','10まいの花から 風で 3まい とると、のこりは なんまい？','のこりを 0まいにするには、なんまい とれば いいかな？']
 },
 check(){let ok=true;for(let x=0;x<=10;x++)for(let y=0;y<=10;y++){const o=order(x,y);ok&&=o.length===x+y&&o.filter(c=>c===0).length===x}return[['色ごとの枚数',ok]]}
}};
