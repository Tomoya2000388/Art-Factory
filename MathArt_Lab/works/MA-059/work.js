// 二次関数のこだま：x を等間隔で打つと、y=ax² の高さに光の輪が生まれる。輪の間かくは、進むほど広がっていく
export default ({TAU,PI,clamp,mix,mod,num,coef,paren,signed,css,blend,glow,line})=>{
 const f=(a,x)=>a*x*x,rate=(a,x1,x2)=>(f(a,x2)-f(a,x1))/(x2-x1);
 return {
 hint:'なぞると、見る角度と開き方が変わります',colors:['#ffe6b0','#ff9a7a','#ff6fb8','#8d74ff','#3fd0ff'],glow:.65,still:6.5,
 params:[
  {k:'a',ja:'比例定数',tex:'a',min:-3,max:3,step:.05,v:.7,main:true,nice:[-1.6,1.6]},
  {k:'h',ja:'打つ間かく',tex:'h',min:.1,max:1,step:.05,v:.2,main:true,nice:[.1,.35]},
  {k:'x1',ja:'区間のはじめ',tex:'x_1',min:-5,max:4.5,step:.5,v:1,main:true,learn:true,fixed:true},
  {k:'x2',ja:'区間のおわり',tex:'x_2',min:-4.5,max:5,step:.5,v:3,main:true,learn:true,fixed:true},
  {k:'form',ja:'こだまの形',type:'pick',opts:[['ring','輪'],['square','四角'],['star','星']],v:'ring',main:true},
  {k:'comp',ja:'一次関数とくらべる',type:'toggle',v:false,main:true},
  {k:'tilt',ja:'見る角度',min:.05,max:.9,step:.01,v:.3,main:true,nice:[.15,.6]},
  {k:'speed',ja:'こだまの速さ',min:0,max:2,step:.05,v:.7},
  {k:'rib',ja:'縦の糸の数',min:0,max:48,v:24,nice:[8,40]},
  {k:'twist',ja:'輪のねじれ',unit:'°',min:-40,max:40,v:0},
 ],
 fix(p){if(Math.abs(p.a)<.04)p.a=.05;if(p.x2<=p.x1){p.x2=p.x1+.5;if(p.x2>5){p.x2=5;p.x1=4.5}}},
 presets:[
  {ja:'逆さの鐘',p:{a:-1.1,h:.15,rib:36,tilt:.22},colors:['#fff1c9','#ffd773','#ffb347','#e08b3a','#ff7a5c']},
  {ja:'ねじれた四角い塔',p:{form:'square',a:.5,h:.15,twist:14,rib:8,tilt:.45},colors:['#b6f5ff','#0fd4ff','#2b7bff','#5b5bff','#2be0a8']},
  {ja:'星の井戸',p:{form:'star',a:.8,h:.2,tilt:.4,twist:6,rib:10},colors:['#ffffff','#ff8fd8','#b48cff','#7f8cff','#66e0ff']},
  {ja:'二つのこだま',p:{comp:true,a:.6,h:.25,rib:12},colors:['#f6e58d','#b7f06a','#4be38a','#23c4a7','#5aa9ff']}],
 create(a){let from=null;const X=5;
  const geo=()=>{const c=a.p.comp,cx=c?(a.w>a.h?a.w*.46:0):0,S=c&&a.w>a.h?Math.min(a.w*.46,.9)/X:Math.min(a.w*.93,1.25)/X,H=a.h*(c&&a.w<=a.h?.8:1.42),Sy=H/Math.max(8,Math.abs(a.e.a)*X*X);const base=a.e.a>0?H/2:-H/2;return{S,Sy,cx,base,off:c&&a.w<=a.h?a.h*.5:0}};
  const shape=(r,q)=>{if(a.p.form==='ring')return[Math.cos(q)*r,Math.sin(q)*r];const n=a.p.form==='square'?4:5,z=mod(q,TAU/n)-PI/n;if(n===4){const k=r*Math.cos(PI/4)/Math.cos(z);return[Math.cos(q)*k,Math.sin(q)*k]}const k=r*(.62+.38*Math.pow(Math.abs(z)/(PI/n),1.15));return[Math.cos(q)*k,Math.sin(q)*k]};
  const turned=(r,q,w)=>{const [x,z]=shape(r,q),c=Math.cos(w),s=Math.sin(w);return[x*c-z*s,x*s+z*c]}; // 形ごと回す（角の位置がずれない）
  return {
  down(x,y,id){from??={id,x,y,a:a.p.a,t:a.p.tilt}},move(x,y,id){if(from?.id!==id)return;a.set('tilt',from.t+(y-from.y)*.6);a.set('a',from.a+(x-from.x)*1.4)},up(){from=null},
  handles(){const {S,Sy,cx,base,off}=geo();return['x1','x2'].map(k=>({id:k,x:-cx+a.p[k]*S,y:-off+base-f(a.p.a,a.p[k])*Sy,move:x=>{const v=Math.round((x+cx)/S*2)/2;if(k==='x1'?v<a.p.x2:v>a.p.x1)a.set(k,v)}}))},
  draw(g,t){const p=a.p,{S,Sy,cx,base,off}=geo(),h=a.e.h,n=Math.floor(X/h+1e-6),K=40,tw=p.twist*PI/180,wave=mod(t*a.e.speed*1.5,X+2.5);g.globalCompositeOperation='lighter';
   const bowl=(ox,oy,fn,main)=>{const at=(x,q)=>{const [X2,Z]=turned(x*S,q,x*tw);return[ox+X2,oy+base-fn(x)*Sy+Z*a.e.tilt]};
     // 縦の糸
     for(let j=0;j<p.rib;j++){const q=TAU*j/p.rib,back=Math.sin(q)<0?.55:1,G=g.createLinearGradient(0,oy+base,0,oy+base-fn(X)*Sy);G.addColorStop(0,css(a.k(0),.45*back));G.addColorStop(1,css(a.line(.9),.16*back));g.strokeStyle=G;g.lineWidth=a.l*.9;g.beginPath();for(let i=0;i<=26;i++){const P=at(i/26*X,q);i?g.lineTo(...P):g.moveTo(...P)}g.stroke()}
     // 等間隔に打ったこだま
     for(let i=1;i<=n;i++){const x=i*h,c=a.line(x/X),age=wave-x,e=age>0?Math.exp(-age*1.1):Math.exp(age*7),b=.42+.58*e,hi=blend(c,[255,255,255],.5*e);g.beginPath();for(let k=0;k<=K;k++){const P=at(x,k/K*TAU+(p.form==='square'?PI/4:-PI/2));k?g.lineTo(...P):g.moveTo(...P)}g.closePath();g.fillStyle=css(c,clamp(.55/n,.006,.05)+.035*e);g.fill();g.strokeStyle=css(hi,b);g.lineWidth=a.l*(1+1.6*e);g.stroke();
      if(age>0&&age<1.6){const z=age/1.6;g.beginPath();for(let k=0;k<=K;k++){const [X2,Z]=turned(x*S*(1+z*.35),k/K*TAU+(p.form==='square'?PI/4:-PI/2),x*tw);const y=oy+base-fn(x)*Sy+Z*a.e.tilt;k?g.lineTo(ox+X2,y):g.moveTo(ox+X2,y)}g.strokeStyle=css(c,(1-z)*.35);g.lineWidth=a.l;g.stroke()}
      for(const s of[-1,1])glow(c)(g,ox+s*x*S,oy+base-fn(x)*Sy,.022+.03*e,.45+.55*e)}
     // 横から見た形（グラフ）
     g.strokeStyle=css([255,255,255],.85);g.lineWidth=a.l*1.7;g.beginPath();for(let i=-40;i<=40;i++){const x=i/40*X,y=oy+base-fn(x)*Sy;i>-40?g.lineTo(ox+x*S,y):g.moveTo(ox+x*S,y)}g.stroke();if(wave<X)for(const s of[-1,1])glow(a.k(0))(g,ox+s*wave*S,oy+base-fn(wave)*Sy,.1,1);glow(a.k(0))(g,ox,oy+base,.12,.8);
     const y1=oy+base-fn(p.x1)*Sy,y2=oy+base-fn(p.x2)*Sy,A=ox+a.e.x1*S,B=ox+a.e.x2*S;g.strokeStyle=css(a.k(0),.95);g.lineWidth=a.l*2;line(g,A,y1,B,y2)};
   bowl(-cx,-off,x=>f(a.e.a,x),true);if(p.comp)bowl(cx,off,x=>a.e.a*3*Math.abs(x),false)},
  guide(g,label){const p=a.p,{S,Sy,cx,base,off}=geo(),P=k=>[-cx+p[k]*S,-off+base-f(p.a,p[k])*Sy],A=P('x1'),B=P('x2');g.strokeStyle='#fff';g.lineWidth=1.5*a.g;line(g,-cx-X*S,-off+base,-cx+X*S,-off+base);line(g,-cx,-off-a.h*.75,-cx,-off+a.h*.75);g.strokeStyle='#7ff0ff';g.lineWidth=2*a.g;line(g,...A,B[0],A[1]);line(g,B[0],A[1],...B);g.strokeStyle='#ffd27a';g.lineWidth=3*a.g;line(g,...A,...B);const up=p.a>0?1:-1;label('dx',(A[0]+B[0])/2,A[1]+.07*(B[1]<A[1]?1:-1),num(p.x2-p.x1),{color:'#7ff0ff'});if(Math.abs(B[1]-A[1])>.05)label('dy',Math.min(B[0]+.13,a.w-.1),(A[1]+B[1])/2,num(f(p.a,p.x2)-f(p.a,p.x1)),{color:'#7ff0ff'});label('O',-cx-.05,-off+base+.06*up,'O')}
 }},
 learn:{
  about:'黄色い線は、区間の両はしを結んだ直線です。その傾きが、その区間の変化の割合です。二次関数では、区間が変わると変化の割合も変わります。',
  tex(p){const {a,x1,x2}=p,y1=f(a,x1),y2=f(a,x2);return[{note:'式',tex:`y=${coef(a)}x^2`},{note:`$x$ が $${num(x1)}$ から $${num(x2)}$ まで増えるときの変化の割合`,tex:`\\dfrac{${num(y2,3)}-${paren(y1,3)}}{${num(x2)}-${paren(x1)}}=\\dfrac{${num(y2-y1,3)}}{${num(x2-x1)}}${Math.abs(rate(a,x1,x2)-+rate(a,x1,x2).toFixed(3))<1e-9?'=':'\\fallingdotseq '}${num(rate(a,x1,x2),3)}`},{note:'一次関数なら、どの区間でも変化の割合は同じです',tex:`y=${coef(3*a)}x\\ \\text{なら、いつも }${num(3*a)}`}]},
  table:p=>({head:['$x$ の区間','$y$ の増加量','二次関数の変化の割合',`一次関数 $y=${coef(3*p.a)}x$`],rows:[0,1,2,3,4].map(x=>[`${x} → ${x+1}`,num(f(p.a,x+1)-f(p.a,x)),num(rate(p.a,x,x+1)),num(3*p.a)])}),
  ask:['区間を右へずらすと、変化の割合はどう変わりますか。','$x_1=-2,\\ x_2=2$ にすると、変化の割合はいくつですか。なぜですか。','表の「$y$ の増加量」は、いくつずつ増えていますか。'],
  more:p=>[{note:'変化の割合は、式を整理すると $a(x_1+x_2)$ になります',tex:`\\dfrac{a{x_2}^2-a{x_1}^2}{x_2-x_1}=\\dfrac{a(x_2+x_1)(x_2-x_1)}{x_2-x_1}=a(x_1+x_2)=${num(p.a*(p.x1+p.x2),3)}`}]
 },
 check:()=>[['変化の割合は a(x1+x2)',[[1,3],[-2,4],[-5,-1.5]].every(([x,y])=>Math.abs(rate(.7,x,y)-.7*(x+y))<1e-9)],['左右対称な区間では0',Math.abs(rate(1.3,-2,2))<1e-9]]
}};
