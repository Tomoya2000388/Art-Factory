// 無理数モザイク：√m と √n を辺にもつ面積のかけらが、「ばらした形（展開）」と「組んだ形（因数分解）」を行き来する
export default ({TAU,PI,clamp,mix,ease,smooth,mod,num,css,blend,hash,gcd})=>{
 // √N を k√r の形にする
 const root=N=>{let k=1,r=N;for(let i=Math.floor(Math.sqrt(N));i>1;i--)if(N%(i*i)===0){k=i;r=N/i/i;break}return[k,r]};
 const surd=(N,c=1)=>{const [k,r]=root(N),q=k*c;return r===1?`${q}`:`${q===1?'':q}\\sqrt{${r}}`};
 // かけら：w,h＝辺、a＝ばらした時の中心と向き、b＝組んだ時の中心と向き、s＝符号
 const pieces=(q,tall)=>{const X=Math.sqrt(q.m),Y=Math.sqrt(q.n),o=[],gap=.32*Math.max(Y,.6);
  const row=l=>{let at=0;for(const e of l){const z=tall?e.h:e.w;e.a=tall?[0,at+z/2,0]:[at+z/2,0,0];at+=z+gap}return l};
  if(q.form==='sq'||q.form==='minus'){const S=X+Y,neg=q.form==='minus';
   return neg?row([{w:X,h:X,s:1,t:`${q.m}`,b:[X/2,X/2,0]},{w:Y,h:X,s:-1,t:surd(q.m*q.n),b:[X-Y/2,X/2,0]},{w:X,h:Y,s:-1,t:surd(q.m*q.n),b:[X/2,X-Y/2,0]},{w:Y,h:Y,s:1,t:`${q.n}`,b:[X-Y/2,X-Y/2,0]}])
    :row([{w:X,h:X,s:1,t:`${q.m}`,b:[X/2,X/2,0]},{w:Y,h:X,s:1,t:surd(q.m*q.n),b:[X+Y/2,X/2,0]},{w:X,h:Y,s:1,t:surd(q.m*q.n),b:[X/2,X+Y/2,0]},{w:Y,h:Y,s:1,t:`${q.n}`,b:[X+Y/2,X+Y/2,0]}])}
  if(q.form==='dif'){const D=X-Y;return[{w:X,h:D,s:1,t:'',a:[X/2,D/2,0],b:[X/2,D/2,0]},{w:D,h:Y,s:1,t:'',a:[D/2,D+Y/2,0],b:[X+Y/2,D/2,1]}]}
  const {p,q:r}=q,G=.16;let at=X+G*3; // x²＋(p+q)x＋pq
  o.push({w:X,h:X,s:1,t:`${q.m}`,a:[X/2,X/2,0],b:[X/2,X/2,0]});
  const put=(h,b,w=1)=>{o.push(tall?{w:w?1:X,h:w?X:1,s:1,t:surd(q.m),a:[X/2,at+.5,w?1:0],b}:{w:w?1:X,h:w?X:1,s:1,t:surd(q.m),a:[at+.5,X/2,w?0:1],b});at+=1+G};
  for(let i=0;i<p;i++)put(1,[X+i+.5,X/2,0],1);for(let j=0;j<r;j++)put(1,[X/2,X+j+.5,0],0);at+=G*2;
  for(let i=0;i<p;i++)for(let j=0;j<r;j++)o.push({w:1,h:1,s:1,t:'1',a:tall?[X/2+(i-(p-1)/2)*(1+G),at+.5+j*(1+G),0]:[at+.5+i*(1+G),X/2+(j-(r-1)/2)*(1+G),0],b:[X+i+.5,X+j+.5,0]});return o};
 const box=(l,k)=>{let x0=9e9,y0=9e9,x1=-9e9,y1=-9e9;for(const e of l){const [x,y,r]=e[k],w=(r?e.h:e.w)/2,h=(r?e.w:e.h)/2;x0=Math.min(x0,x-w);x1=Math.max(x1,x+w);y0=Math.min(y0,y-h);y1=Math.max(y1,y+h)}return{x:(x0+x1)/2,y:(y0+y1)/2,w:x1-x0,h:y1-y0}};
 const total=l=>l.reduce((s,e)=>s+e.s*e.w*e.h,0);
 return {
 hint:'横になぞると、かけらが組み変わります',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.5,still:7,
 params:[
  {k:'form',ja:'式の形',type:'pick',opts:[['sq','和の2乗'],['minus','差の2乗'],['dif','2乗の差'],['fac','因数分解']],v:'sq',main:true},
  {k:'m',ja:'1つめのルートの中',tex:'m',min:2,max:30,v:7,main:true,nice:[3,20]},
  {k:'n',ja:'2つめのルートの中',tex:'n',min:1,max:29,v:2,main:true,if:p=>p.form!=='fac',nice:[1,9]},
  {k:'p',ja:'足す数 p',tex:'p',min:1,max:5,v:2,main:true,if:p=>p.form==='fac'},
  {k:'q',ja:'足す数 q',tex:'q',min:1,max:5,v:3,main:true,if:p=>p.form==='fac'},
  {k:'auto',ja:'自動で組み変える',type:'toggle',v:true,main:true},
  {k:'mix',ja:'ばらす ↔ 組む',min:0,max:1,step:.01,v:1,if:p=>!p.auto,learn:true},
  {k:'depth',ja:'モザイクの細かさ',min:0,max:4,v:3,main:true,nice:[2,4]},
  {k:'drift',ja:'中の組みかえ',min:0,max:1,step:.05,v:.6},
  {k:'clear',ja:'透明さ',min:0,max:1,step:.05,v:.45,nice:[.2,.7]},
 ],
 fix(p){if((p.form==='dif'||p.form==='minus')&&p.n>=p.m)p.n=p.m-1},
 presets:[
  {ja:'黄金の板',p:{m:5,n:1,depth:4},colors:['#ffd773','#ffb347','#e08b3a','#fff1c9','#ff9a76']},
  {ja:'夜の鉱物',p:{form:'dif',m:13,n:3,depth:4,clear:.3},colors:['#5b5bff','#2b7bff','#0fd4ff','#b6f5ff','#8a6bff']},
  {ja:'かけらの庭',p:{form:'fac',m:11,p:3,q:4,depth:2},colors:['#4be38a','#23c4a7','#5aa9ff','#b7f06a','#f6e58d']},
  {ja:'引き算の影',p:{form:'minus',m:17,n:5,depth:3},colors:['#ff5d8f','#ff9a76','#c79bff','#7cc8ff','#ffd98a']},
  {ja:'大きな一枚',p:{m:3,n:2,depth:4,drift:1,clear:.15},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']}],
 create(a){let from=null,phase=0,now=0,flips=[];
  const want=()=>a.p.auto?ease(clamp(1.35-1.7*Math.abs(mod(phase/14,1)*2-1)*1)):a.e.mix;
  const frame=()=>{const p=a.p,l=pieces({...p,m:a.e.m,n:Math.min(a.e.n,p.form==='sq'||p.form==='fac'?99:a.e.m-.02)},a.h>a.w),A=box(l,'a'),B=box(l,'b'),fit=q=>Math.min(a.w*1.8/q.w,a.h*1.62/q.h),k=now,s=mix(fit(A),fit(B),k),cx=mix(A.x,B.x,k),cy=mix(A.y,B.y,k);
   return l.map((e,i)=>{const d=clamp(k*1.25-.25*(i/Math.max(1,l.length)),0,1);return{...e,X:(mix(e.a[0],e.b[0],d)-cx)*s,Y:(mix(e.a[1],e.b[1],d)-cy)*s,r:mix(e.a[2],e.b[2],d)*PI/2,W:e.w*s,H:e.h*s,k:d,S:s}})};
  return {
  step(dt){phase+=dt;now=want()},replay(){phase=0},
  down(x,y,id){from??={id,x,v:now,go:0};},
  move(x,y,id){if(from?.id!==id)return;if(Math.abs(x-from.x)>.03){if(a.p.auto){a.set('auto',false);a.e.mix=now}a.set('mix',clamp(from.v+(x-from.x)*.8))}},
  up(){from=null},
  draw(g,t){const L=frame(),p=a.p,X=Math.sqrt(a.e.m),Y=p.form==='fac'?1:Math.sqrt(a.e.n),f1=X/(X+Y),depth=Math.max(0,Math.min(Math.round(p.depth),Math.floor(Math.log(760/L.length)/Math.log(4)))),op=1-a.e.clear;
   const turn=(key,lv)=>{const h=hash(key),c=6+lv*2+(h%7),q=t*p.drift/c+(h%97)/97,v=mod(q,2),e=smooth(.86,1,mod(v,1));return v<1?e:1-e};
   const leaf=(x,y,w,h,kind,key,neg)=>{const z=hash(key)%1000/1000,sh=.5+.5*Math.sin(t*.7+z*TAU+x*2.4-y*1.7),c=blend(a.k(kind),a.k(kind+1),z*.55),W=[255,255,255],d=Math.min(w,h)*.035+a.l*.6,x1=x+d,y1=y+d,x2=x+w-d,y2=y+h-d;if(x2<=x1||y2<=y1)return;
    if(neg){g.fillStyle=css(c,.05+.05*sh);g.fillRect(x1,y1,x2-x1,y2-y1);g.strokeStyle=css(c,.5);g.lineWidth=a.l;const st=Math.max(.022,Math.min(w,h)*.2);g.beginPath();for(let u=st;u<(x2-x1)+(y2-y1);u+=st){const ax=Math.min(u,x2-x1),bx=Math.max(0,u-(y2-y1));g.moveTo(x1+ax,y1+u-ax);g.lineTo(x1+bx,y1+u-bx)}g.stroke();return}
    const b=(.3+.6*sh*sh)*(.35+.9*op),cx=x1+(x2-x1)*(.3+.4*z),cy=y1+(y2-y1)*(.35+.3*sh);
    const tri=(p1,p2,m,w2)=>{g.fillStyle=css(blend(c,W,w2),b*m);g.beginPath();g.moveTo(cx,cy);g.lineTo(...p1);g.lineTo(...p2);g.fill()};
    tri([x1,y1],[x2,y1],1.15,.28);tri([x2,y1],[x2,y2],.7,0);tri([x2,y2],[x1,y2],.45,0);tri([x1,y2],[x1,y1],.95,.1);
    g.strokeStyle=css(blend(c,W,.45),.35+.5*sh);g.lineWidth=a.l*.9;g.strokeRect(x1,y1,x2-x1,y2-y1)};
   const cut=(x,y,w,h,d,kind,key,neg)=>{if(!d||Math.min(w,h)<.02)return leaf(x,y,w,h,kind,key,neg);const u=turn(key+'x',d),v=turn(key+'y',d),w1=w*f1,w2=w-w1,h1=h*f1,h2=h-h1;
    cut(x+u*w2,y+v*h2,w1,h1,d-1,kind,key+0,neg);cut(x+(1-u)*w1,y+v*h2,w2,h1,d-1,kind+1,key+1,neg);cut(x+u*w2,y+(1-v)*h1,w1,h2,d-1,kind+2,key+2,neg);cut(x+(1-u)*w1,y+(1-v)*h1,w2,h2,d-1,kind+3,key+3,neg)};
   // 2乗の差：もとの大きな正方形と、取りのぞいた n の場所
   if(p.form==='dif'){const e=L[0],k=1-now,S=e.S;if(k>.02){g.strokeStyle=css(a.k(4),.7*k);g.lineWidth=a.l*1.5;g.setLineDash([.03,.03]);g.strokeRect(e.X+e.W/2-Y*S,e.Y+e.H/2,Y*S,Y*S);g.setLineDash([])}}
   L.forEach((e,i)=>{g.save();g.translate(e.X,e.Y);g.rotate(e.r);g.globalCompositeOperation=e.s<0?'source-over':'lighter';const kind=p.form==='fac'?(i===0?0:e.t==='1'?3:e.w<e.h?1:2):i;if(e.s<0){g.fillStyle=`rgba(0,0,0,${.75*e.k})`;g.fillRect(-e.W/2,-e.H/2,e.W,e.H)}else if(p.form==='minus'&&i===3){g.fillStyle='#000';g.fillRect(-e.W/2,-e.H/2,e.W,e.H)}cut(-e.W/2,-e.H/2,e.W,e.H,e.s<0?Math.min(1,depth):depth,kind,'p'+i,e.s<0);
    g.strokeStyle=css([255,255,255],.75);g.lineWidth=a.l*1.6;if(e.s<0)g.setLineDash([.03,.025]);g.strokeRect(-e.W/2,-e.H/2,e.W,e.H);g.restore()})},
  guide(g,label){const L=frame();L.forEach((e,i)=>{if(e.t==='1'&&i>14)return;if(Math.min(e.W,e.H)<.05)return;g.fillStyle='rgba(0,0,0,.6)';g.beginPath();g.arc(e.X,e.Y,17*a.g,0,TAU);g.fill();if(a.p.form==='dif'){label('p'+i,e.X,e.Y,i?'B':'A')}else label('p'+i,e.X,e.Y,(e.s<0?'-':'')+e.t)})}
 }},
 learn:{
  about:'辺の長さが $\\sqrt{m}$ や $\\sqrt{n}$ の長方形です。同じかけらを並べかえるだけなので、ばらしても組んでも面積の合計は変わりません。点線としまの部分は、引く面積（負の数）です。',
  tex(q){const {m,n,p,q:r}=q,X=surd(m),Y=surd(n),M=`\\sqrt{${m}}`,N=`\\sqrt{${n}}`;const c=root(m*n),mn=surd(m*n,2);
   if(q.form==='fac'){const w=root(m)[1]===1,v=Math.sqrt(m);return[{note:'x に √m を入れた形',tex:`x^2+${p+r}x+${p*r}=(x+${p})(x+${r}),\\quad x=${M}`},{note:'ばらした面積の和',tex:w?`${m}+${(p+r)*v}+${p*r}=${m+(p+r)*v+p*r}`:`${m}+${surd(m,p+r)}+${p*r}=${m+p*r}+${surd(m,p+r)}`},{note:'組んだ長方形の面積',tex:`(${X}+${p})(${X}+${r})${w?'=':'\\fallingdotseq '}${num((v+p)*(v+r),3)}`}]}
   if(q.form==='dif')return[{note:'2乗の差は、和と差の積',tex:`(${M})^2-(${N})^2=(${M}+${N})(${M}-${N})`},{note:'面積',tex:`${m}-${n}=${m-n}`},{note:'分母の有理化にも使えます',tex:`\\dfrac{1}{${M}+${N}}=\\dfrac{${M}-${N}}{${m-n}}`}];
   const s=q.form==='minus'?'-':'+',val=(Math.sqrt(m)+(s==='-'?-1:1)*Math.sqrt(n))**2,W=c[1]===1;return[{note:'公式',tex:`(a${s}b)^2=a^2${s}2ab+b^2`},{note:'a = √m、b = √n を入れる',tex:`(${M}${s}${N})^2=${m}${s}2\\sqrt{${m*n}}+${n}`},{note:'まとめる',tex:W?`=${m+n}${s}${mn}=${num(val)}`:`=${m+n}${s}${mn}\\fallingdotseq ${num(val,3)}`}]},
  ask:['$\\sqrt{m}+\\sqrt{n}$ と $\\sqrt{m+n}$ は同じですか。大きな正方形の辺の長さでくらべてみましょう。','$n$ をどう選ぶと、$\\sqrt{mn}$ が整数になりますか。','「差の2乗」で、最後に $n$ を足すのはなぜですか。重なっている所を見て考えましょう。']
 },
 check(){const v=[];for(const [f,e] of[['sq',(Math.sqrt(7)+Math.sqrt(3))**2],['minus',(Math.sqrt(7)-Math.sqrt(3))**2],['dif',4],['fac',(Math.sqrt(7)+2)*(Math.sqrt(7)+3)]]){const l=pieces({form:f,m:7,n:3,p:2,q:3},false);v.push(['面積の合計 '+f,Math.abs(total(l)-e)<1e-9]);if(f!=='minus'){const b=box(l,'b');v.push(['すきまなく組める '+f,Math.abs(b.w*b.h-e)<1e-9])}}v.push(['√72',surd(72)==='6\\sqrt{2}'],['√49',surd(49)==='7']);return v}
}};
