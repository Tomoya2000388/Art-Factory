// 軌跡の出会い：横を時間、縦を位置にして、一定の速さで動く光を描く。2つの光が出会った時刻と場所に花が咲く
export default ({TAU,PI,clamp,mix,mod,num,eq,coef,signed,frac,easeOut,css,blend,glow,line})=>{
 const END=10,at=(q,t)=>q.p+q.v*t,meet=(a,b)=>{const d=a.v-b.v;if(!d)return null;const t=(b.p-a.p)/d;return t>=0&&t<=END?{t,y:at(a,t)}:null};
 const eqn=q=>`y=${q.v?coef(q.v)+'t'+(q.p?' '+signed(q.p):''):num(q.p)}`;
 return {
 hint:'横になぞると、時間を進めたり巻き戻したりできます',colors:['#ffd28a','#ff6fb5','#b07cff','#4aa8ff','#2de2c5'],glow:.65,still:9.4,
 params:[
  {k:'p1',ja:'1つめのはじめの位置',tex:'y_1',unit:'m',min:-10,max:10,step:.5,v:-7,main:true},
  {k:'v1',ja:'1つめの速さと向き',unit:'m/秒',min:-3,max:3,step:.1,v:1.5,main:true},
  {k:'p2',ja:'2つめのはじめの位置',tex:'y_2',unit:'m',min:-10,max:10,step:.5,v:6,main:true},
  {k:'v2',ja:'2つめの速さと向き',unit:'m/秒',min:-3,max:3,step:.1,v:-1.1,main:true},
  {k:'n',ja:'光の数',min:2,max:16,v:9,main:true,nice:[5,14]},
  {k:'way',ja:'時間',type:'pick',opts:[['go','進める'],['back','巻き戻す'],['stop','止める']],v:'go',main:true,fixed:true},
  {k:'petal',ja:'花びらの数',min:4,max:16,v:8,main:true,nice:[5,13]},
  {k:'size',ja:'花の大きさ',min:.3,max:2,step:.05,v:1,main:true,nice:[.7,1.5]},
  {k:'trail',ja:'通った道の明るさ',min:0,max:1,step:.05,v:.6},
 ],
 presets:[
  {ja:'満開の交差点',p:{n:16,petal:12,size:.85},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'二人だけ',p:{n:2,p1:-8,v1:1.6,p2:8,v2:-1.6,petal:16,size:2},colors:['#0fd4ff','#2b7bff','#5b5bff','#2be0a8','#ff8fd8']},
  {ja:'追いつく光',p:{n:7,p1:-9,v1:1.8,p2:-4,v2:.6,petal:6,size:1.3},colors:['#ffd773','#ffb347','#ff7a5c','#ff5fa2','#fff1c9']},
  {ja:'星の交通',p:{n:13,petal:5,size:1.1,trail:.3},colors:['#ffffff','#cfe4f2','#7cc8ff','#8a6bff','#ff8fd8']}],
 create(a){let T=0,wait=0,from=null;const rd=a.random('friends'),more=Array.from({length:14},(_,i)=>{const side=i%2?1:-1,p=side*rd.range(1,9.8),to=rd.range(-9.5,9.5);return{p,v:(to-p)/END}});
  const list=(e=a.p)=>[{p:e.p1,v:e.v1},{p:e.p2,v:e.v2},...more].slice(0,a.p.n),X=t=>(t/END*2-1)*a.w*.9,Y=y=>-y/11*a.h*.94;
  return {
  replay(){T=0},step(dt){if(from)return;const w=a.p.way;if(w==='stop')return;if(wait>0){wait-=dt;if(wait<=0)T=w==='go'?0:END;return}T+=dt*(w==='go'?1.25:-1.25);if(T>=END||T<=0&&w==='back'){T=clamp(T,0,END);wait=3.5}},
  down(x,y,id){from??={id,x,T}},move(x,y,id){if(from?.id===id){T=clamp(from.T+(x-from.x)/(1.8*a.w)*END,0,END);wait=0}},up(){from=null},
  facts:()=>({T}),
  draw(g,t){const L=list(a.e),n=L.length;g.globalCompositeOperation='lighter';const col=i=>i===0?a.k(0):i===1?a.k(4):a.line((i*.618)%1);
   const bg=g.createLinearGradient(X(T)-.9*a.w,0,X(T),0);bg.addColorStop(0,css(a.k(2),0));bg.addColorStop(1,css(a.k(2),.16));g.fillStyle=bg;g.fillRect(X(T)-.9*a.w,-a.h,.9*a.w,2*a.h);g.strokeStyle=css([255,255,255],.35);g.lineWidth=a.l;line(g,X(T),-a.h,X(T),a.h);
   L.forEach((q,i)=>{const c=col(i),two=i<2;g.strokeStyle=css(c,two?.32:.16);g.lineWidth=a.l;g.setLineDash([a.l*2,a.l*7]);line(g,X(T),Y(at(q,T)),X(END),Y(at(q,END)));g.setLineDash([]);
    const G=g.createLinearGradient(X(0),0,X(Math.max(T,.01)),0);G.addColorStop(0,css(c,a.e.trail*(two?.5:.2)));G.addColorStop(1,css(blend(c,[255,255,255],.35),two?1:.8));g.strokeStyle=G;for(const [w,o] of two?[[2,0],[.9,.016],[.9,-.016],[.7,.032],[.7,-.032]]:[[1.2,0],[.7,.012]]){g.lineWidth=a.l*w;line(g,X(0),Y(q.p)+o,X(T),Y(at(q,T))+o)}});
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const m=meet(L[i],L[j]);if(!m)continue;const age=T-m.t;if(age<0)continue;const open=easeOut(age/1.6),x=X(m.t),y=Y(m.y),main=i===0&&j===1;if(Math.abs(y)>a.h+.2)continue;const dv=Math.abs(L[i].v-L[j].v),R=a.e.size*(main?.27:.075+.045*Math.min(3,dv))*Math.min(1.1,Math.sqrt(a.w))*(.94+.06*Math.sin(t*1.7+i+j)),k=a.p.petal,A=col(i),B=col(j),al=main?1:.8,z=t*(i%2?.12:-.12)+i;
     g.globalCompositeOperation='source-over';for(let l=0;l<(main?3:2);l++){const r=R*open*(1-l*.3),off=l*PI/k;for(let q=0;q<k;q++){const f=TAU*q/k+z+off,w=r*Math.min(.5,2.6/k);g.save();g.translate(x,y);g.rotate(f);const G=g.createLinearGradient(0,0,r,0);const c=(q+l)%2?A:B;G.addColorStop(0,css(blend(c,[255,255,255],.55),.75*al));G.addColorStop(.3,css(c.map(v=>v*.75),.62*al));G.addColorStop(1,css(c.map(v=>v*.45),.4*al));g.fillStyle=G;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(r*.3,-w,r*.85,-w*.9,r,0);g.bezierCurveTo(r*.85,w*.9,r*.3,w,0,0);g.fill();g.strokeStyle=css(blend(c,[255,255,255],.35),.8*al);g.lineWidth=a.l*(main?1.2:.9);g.stroke();if(main){g.strokeStyle=css(c,.35);line(g,r*.12,0,r*.8,0)}g.restore()}}
     g.globalCompositeOperation='lighter';glow(blend(A,B,.5))(g,x,y,R*.24*open,.9);if(age<1.4){const f=age/1.4;g.strokeStyle=css(blend(A,B,.5),(1-f)*.8);g.lineWidth=a.l*1.5;g.beginPath();g.arc(x,y,R*(.4+1.7*f),0,TAU);g.stroke()}
     for(let q=0;q<3;q++){const s=mod(age*.16+q/3,1);glow(q%2?A:B)(g,x+Math.sin(q*2.1+age)*.05+s*.06,y+R*.4+s*.4,.014,Math.sin(s*PI)*.7*open)}}
   L.forEach((q,i)=>{const c=col(i);glow(c)(g,X(T),Y(at(q,T)),i<2?.13:.075,1)})},
  guide(g,label){const [A,B]=list(),m=meet(A,B);g.strokeStyle='#fff';g.lineWidth=1.5*a.g;line(g,X(0),-a.h*.97,X(0),a.h*.97);line(g,X(0),0,X(END),0);for(let i=1;i<=END;i++)line(g,X(i),-.015,X(i),.015);label('t',X(END)-.02,.08,'t');label('y',X(0)+.06,-a.h*.92,'y');label('O',X(0)+.05,.07,'O');for(const [q,k] of[[A,0],[B,4]]){g.strokeStyle=css(a.k(k));g.lineWidth=2.5*a.g;line(g,X(0),Y(q.p),X(END),Y(at(q,END)))}if(m&&Math.abs(Y(m.y))<a.h){g.setLineDash([5*a.g,4*a.g]);g.strokeStyle='#fff';line(g,X(m.t),Y(m.y),X(m.t),0);g.setLineDash([]);label('m',X(m.t),Y(m.y)+(Y(m.y)<0?-.3:.3),`t${eq(m.t)},\\ y${eq(m.y)}`,{color:'#ffd27a'})}}
 }},
 learn:{live:true,
  about:'横が時間 $t$（$0$ から $10$ 秒）、縦が位置 $y$ です。速さが一定なので、光の道は直線になります。太く明るい2つの光が出会う時刻と場所を式で求めましょう。',
  tex(p,f){const A={p:p.p1,v:p.v1},B={p:p.p2,v:p.v2},m=meet(A,B),d=p.v1-p.v2,o=[{note:'2つの光の位置（$t$ 秒後）',tex:`\\begin{cases}${eqn(A)}\\\\${eqn(B)}\\end{cases}`}],T=(p.p2-p.p1)/d;if(!d&&p.p1===p.p2)o.push({note:'いつも同じ場所を、いっしょに動いています',tex:'\\text{ずっと重なる}'});else if(!d)o.push({note:'傾き（速さと向き）が同じなので、2つの直線は平行です',tex:'\\text{出会わない}'});else o.push({note:'位置が等しくなる時刻',tex:`t=\\dfrac{${num(p.p2-p.p1)}}{${num(d)}}${eq(T)}`},m?{note:'出会う場所',tex:`y${eq(m.y)}`}:{note:T<0?'$t$ が負なので、動き始めた後には出会いません':'10秒より後に出会います'});if(f?.T!=null)o.push({note:'今の時刻と位置',tex:`t\\fallingdotseq ${num(f.T,1)},\\ y_1\\fallingdotseq ${num(at(A,f.T),1)},\\ y_2\\fallingdotseq ${num(at(B,f.T),1)}`});return o},
  table:p=>({head:['$t$（秒）','1つめ（m）','2つめ（m）','差（m）'],rows:[0,1,2,3,4,5,6,8,10].map(t=>{const x=p.p1+p.v1*t,y=p.p2+p.v2*t;return[t,num(x),num(y),num(Math.abs(x-y))]})}),
  ask:['速さと向きを同じにすると、2つの直線はどうなりますか。','同じ向きに進む2つが出会うのは、どんなときですか。','$5$ 秒後に出会うように、はじめの位置と速さを決めましょう。']
 },
 check(){const m=meet({p:-7,v:1.5},{p:6,v:-1.1});return[['出会う時刻',Math.abs(m.t-5)<1e-9&&Math.abs(m.y-.5)<1e-9],['同じ速さなら出会わない',meet({p:0,v:1},{p:3,v:1})===null],['離れていくなら出会わない',meet({p:1,v:1},{p:0,v:-1})===null]]}
}};
