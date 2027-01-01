// 四分位の森：データの値を木の高さにする。値の小さい方から25%と75%の間（中央の50%）だけが光の帯に入る
export default ({TAU,PI,clamp,mix,mod,num,ease,css,blend,glow,line,random})=>{
 const med=v=>{const n=v.length,m=n>>1;return n%2?v[m]:(v[m-1]+v[m])/2};
 // 中学校の教科書の求め方：中央値で前半と後半に分け、それぞれの中央値をとる（個数が奇数なら中央の値は入れない）
 const quart=D=>{const v=[...D].sort((x,y)=>x-y),n=v.length,h=n>>1;return{min:v[0],q1:med(v.slice(0,h)),q2:med(v),q3:med(v.slice(n-h)),max:v[n-1]}};
 const MID=[52,42,60],SD=[1,.55,1.45];
 const make=(p,g,rd)=>Array.from({length:p.n},()=>Math.round(clamp(MID[g]+(p.mid-50)+rd.normal()*p.sd*SD[g],5,100)));
 return {
 hint:'木をつまんで上下に動かすと、値が変わります',colors:['#5ff0c0','#4aa8ff','#b07cff','#ff8fc8','#ffe2a0'],glow:.65,still:6,
 params:[
  {k:'g',ja:'森（データ）の数',min:1,max:3,v:3,main:true},
  {k:'n',ja:'1つの森の木の数',unit:'本',min:5,max:31,v:19,main:true,nice:[11,27]},
  {k:'mid',ja:'高さのめやす',min:30,max:65,v:50,main:true},
  {k:'sd',ja:'ちらばり',min:2,max:24,v:12,main:true,nice:[6,18]},
  {k:'sort',ja:'高さの順にならべる',type:'toggle',v:false,main:true},
  {k:'box',ja:'箱ひげ図を重ねる',type:'toggle',v:false,main:true,learn:true},
  {k:'leaf',ja:'枝の細かさ',min:2,max:7,v:6,nice:[4,7],main:true},
  {k:'wind',ja:'風',min:0,max:2,step:.05,v:.7,main:true},
  {k:'back',ja:'動かした木をもどす',type:'action',main:true,run:a=>a.set('edit',[],true)},
  {k:'edit',ja:'動かした値',type:'data',v:[],clean:v=>Array.isArray(v)&&v.length<100&&v.every(q=>Array.isArray(q)&&q.length===3&&Number.isInteger(q[0])&&q[0]>=0&&q[0]<3&&Number.isInteger(q[1])&&q[1]>=0&&q[1]<31&&q[2]>=0&&q[2]<=100)?v:undefined},
 ],
 presets:[
  {ja:'一つの大きな森',p:{g:1,n:31,sd:16},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#ffe0b0']},
  {ja:'ならんだ背くらべ',p:{sort:true,n:25,box:true},colors:['#ffd773','#ffb347','#ff7a5c','#ff5fa2','#fff1c9']},
  {ja:'秋の夜',p:{g:2,n:22,sd:9,leaf:7},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#fff1c9']},
  {ja:'飛びぬけた一本',p:{g:1,n:15,sd:5,mid:35,edit:[[0,7,100]],box:true},colors:['#0fd4ff','#2be0a8','#2b7bff','#b6f5ff','#ffffff']}],
 create(a){let key='',D=[],pos=[],hgt=[],held=null;
  const data=()=>{const p=a.p,k=[p.g,p.n,p.mid,p.sd,a.seed].join();if(k!==key){key=k;D=Array.from({length:p.g},(_,g)=>make(p,g,a.random('forest'+g)))}const E=D.map(v=>[...v]);for(const [g,i,v] of p.edit)if(g<p.g&&i<p.n)E[g][i]=v;return E};
  const geo=()=>{const W=Math.min(a.w*.95,1.72),y=Math.min(a.h*.68,1.25),H=Math.min(a.h*1.5,2.2);return{W,y,H}};
  const home=(g,s)=>{const p=a.p,{W}=geo(),gw=2*W/p.g,x0=-W+g*gw+gw*.05,w=gw*(p.box?.78:.9);return x0+(s+.5)/p.n*w};
  const rank=E=>E.map(v=>{const o=v.map((x,i)=>[x,i]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]),r=[];o.forEach(([,i],j)=>r[i]=j);return r});
  const near=(x,y)=>{let b=null,d=.12;pos.forEach((v,g)=>v?.forEach((X,i)=>{const k=Math.abs(X-x);if(k<d){d=k;b=[g,i]}}));return b};
  const change=y=>{const {y:Y,H}=geo(),v=Math.round(clamp((Y-y)/H*100,0,100)),e=a.p.edit.filter(q=>q[0]!==held.g||q[1]!==held.i);a.set('edit',[...e,[held.g,held.i,v]])};
  return {
  step(dt){const E=data(),R=rank(E),k=1-Math.exp(-dt*5);E.forEach((v,g)=>{pos[g]||=[];hgt[g]||=[];v.forEach((x,i)=>{const X=home(g,a.p.sort?R[g][i]:i);pos[g][i]=pos[g][i]==null?X:mix(pos[g][i],X,k);hgt[g][i]=hgt[g][i]==null?0:mix(hgt[g][i],x,k)});pos[g].length=hgt[g].length=v.length});pos.length=hgt.length=E.length},
  resize(){pos=[]},
  down(x,y,id){const b=near(x,y);if(b){held={id,g:b[0],i:b[1]};change(y)}},move(x,y,id){if(held?.id===id)change(y)},up(){held=null},
  facts:()=>({E:data()}),
  draw(g,t){if(!pos.length||pos.some((v,i)=>v.length!==a.p.n)||pos.length!==a.p.g)this.step(.001,t);const E=data(),{W,y,H}=geo(),p=a.p,gw=2*W/p.g;g.globalCompositeOperation='lighter';
   const Y=v=>y-v/100*H;
   E.forEach((v,gi)=>{const q=quart(v),c=a.k(gi*1+0),x0=-W+gi*gw+gw*.01,x1=x0+gw*.98,ya=Y(q.q3),yb=Y(q.q1);const G=g.createLinearGradient(0,ya-.05,0,yb+.05);G.addColorStop(0,css(a.k(4),0));G.addColorStop(.12,css(a.k(4),.26));G.addColorStop(.5,css(c,.12));G.addColorStop(.88,css(a.k(4),.26));G.addColorStop(1,css(a.k(4),0));g.fillStyle=G;g.fillRect(x0,ya-.05,x1-x0,yb-ya+.1);
    for(const [Q,al] of[[ya,.95],[yb,.95],[Y(q.q2),.7]]){g.strokeStyle=css(a.k(4),al);g.lineWidth=a.l*(Q===Y(q.q2)?1:1.6);if(Q===Y(q.q2))g.setLineDash([a.l*4,a.l*5]);line(g,x0,Q,x1,Q);g.setLineDash([]);const f=mod(t*.12+gi*.3+al,1);glow(a.k(4))(g,mix(x0,x1,f),Q,.05,Math.sin(f*PI)*.9)}
    v.forEach((val,i)=>{const x=pos[gi][i],h=Math.max(.5,hgt[gi][i])/100*H,on=val>=q.q1&&val<=q.q3,rd=random(gi*97+i*13+5),dim=on?1:.5,tip=blend(c,a.k(4),on?.35:0),D2=a.small?Math.min(4,p.leaf):p.leaf,sw=Math.min(.32,gw/p.n*2);
     // 幹のてっぺんが、ちょうどデータの値の高さ
     const lean=(s)=>Math.sin(t*.9+x*2.2+s*1.3)*.035*a.e.wind*h*s*s;g.strokeStyle=css(c,.85*dim);g.lineWidth=a.l*2;g.beginPath();g.moveTo(x,y);for(let s=1;s<=6;s++)g.lineTo(x+lean(s/6),y-h*s/6);g.stroke();
     const B=Array.from({length:D2+1},()=>[]),tips=[],grow=(X,Z,an,l,d)=>{const x2=X+Math.sin(an)*l,z2=Math.min(Z,Math.max(y-h,Z-Math.cos(an)*l));B[d].push(X,Z,x2,z2);if(d>=D2||l<.008){tips.push(x2,z2);return}const w=.12*a.e.wind*Math.sin(t*1.3+X*5+d)*.6;grow(x2,z2,an-rd.range(.25,.62)+w*.5,l*rd.range(.62,.8),d+1);grow(x2,z2,an+rd.range(.25,.62)+w*.5,l*rd.range(.62,.8),d+1)};
     const lv=D2+1;for(let k=0;k<lv;k++){const u=k/lv,s=.34+.6*u,l=Math.min(h*.2,sw*.8)*(1-.72*u)*(.75+.25*Math.sin(u*PI));for(const z of[-1,1])grow(x+lean(s),y-h*s,z*rd.range(.5,.95),l,Math.max(1,D2-(k<2?4:3)))}
     B.forEach((q2,d)=>{if(!q2.length)return;g.strokeStyle=css(blend(c,tip,d/D2),(.75-.45*d/D2)*dim);g.lineWidth=a.l*Math.max(.6,1.5-d*.2);g.beginPath();for(let k=0;k<q2.length;k+=4){g.moveTo(q2[k],q2[k+1]);g.lineTo(q2[k+2],q2[k+3])}g.stroke()});
     const S=glow(tip);for(let k=0;k<tips.length;k+=2)if(!((k/2)%(a.small?3:2)))S(g,tips[k],tips[k+1],.016+.006*Math.sin(t*2+k),(.6+.4*Math.sin(t*1.4+k+i))*dim);S(g,x+lean(1),y-h,.04,dim);
     g.strokeStyle=css(c,.2*dim);g.lineWidth=a.l*1.5;line(g,x,y,x+lean(1)*.3,y+Math.min(h*.3,a.h-y))});
    if(p.box){const X=x0+gw*(p.box?.89:.93),w=gw*.035;g.strokeStyle='#fff';g.lineWidth=a.l*2;line(g,X,Y(q.min),X,yb);line(g,X,ya,X,Y(q.max));for(const z of[q.min,q.max])line(g,X-w*.6,Y(z),X+w*.6,Y(z));g.fillStyle=css(a.k(4),.3);g.fillRect(X-w,ya,2*w,yb-ya);g.strokeRect(X-w,ya,2*w,yb-ya);g.lineWidth=a.l*3;line(g,X-w,Y(q.q2),X+w,Y(q.q2))}});
   g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=a.l;line(g,-a.w,y,a.w,y)},
  guide(g,label){const E=data(),{W,H,y}=geo(),gw=2*W/a.p.g;E.forEach((v,i)=>{const q=quart(v),x=-W+i*gw+gw*(a.p.box?.8:.1),Y=z=>y-z/100*H,gap=.085;let ys=[Y(q.q3)-.04,Y(q.q2),Y(q.q1)+.04];if(ys[1]-ys[0]<gap)ys[0]=ys[1]-gap;if(ys[2]-ys[1]<gap)ys[2]=ys[1]+gap;['q3','q2','q1'].forEach((k,j)=>label(k+i,x,ys[j],`${k==='q2'?'':''}Q_${k[1]}=${num(q[k],1)}`,{color:'#ffe2a0',size:.85}))})}
 }},
 learn:{live:true,
  about:'木の高さがデータの値です。光の帯の下が第1四分位数 $Q_1$、上が第3四分位数 $Q_3$、点線が中央値 $Q_2$ です。帯の中に、全体のおよそ半分が入ります。',
  tex(p,f){const E=f?.E||[[1,2,3,4,5]],o=[];E.forEach((v,i)=>{const q=quart(v);o.push({note:`${['左','中','右'][E.length===1?1:E.length===2?i*2:i]}の森`,tex:`Q_1=${num(q.q1)},\\ Q_2=${num(q.q2)},\\ Q_3=${num(q.q3)}`},{note:'',tex:`\\text{四分位範囲}=${num(q.q3)}-${num(q.q1)}=${num(q.q3-q.q1)}`})});return o},
  table(p,f){const E=f?.E||[[1,2,3,4,5]];return{head:['森','最小','$Q_1$','中央値','$Q_3$','最大','四分位範囲','範囲','平均'],rows:E.map((v,i)=>{const q=quart(v);return[i+1,q.min,num(q.q1),num(q.q2),num(q.q3),q.max,num(q.q3-q.q1),q.max-q.min,num(v.reduce((s,x)=>s+x,0)/v.length,1)]})}},
  ask:['いちばん高い木をもっと高くすると、範囲・四分位範囲・平均のうち、変わらないのはどれですか。','「高さの順にならべる」と、帯に入る木はどこに集まりますか。','2つの森で中央値が同じでも、ちがう分布といえるのはどんなときですか。']
 },
 check(){const a=quart([1,2,3,4,5,6,7,8,9]),b=quart([3,1,2,4,6,5,8,7]);return[['奇数個の四分位数',a.q1===2.5&&a.q2===5&&a.q3===7.5],['偶数個の四分位数',b.q1===2.5&&b.q2===4.5&&b.q3===6.5],['外れた値で四分位範囲は変わらない',quart([1,2,3,4,5,6,7,8,99]).q3===7.5]]}
}};
