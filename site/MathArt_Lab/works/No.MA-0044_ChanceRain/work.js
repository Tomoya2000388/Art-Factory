// 偶然の雨：光の粒が分かれ道のたびに左右へ落ちる。通った回数がそのまま道の明るさになる（長い露光の写真のように）
export default ({TAU,PI,clamp,mix,mod,num,css,blend,glow,line,random,smooth})=>{
 const drop=(rd,rows,p)=>{let k=0,b=0n;const o=[];for(let i=0;i<rows;i++){const r=rd()*100<p?1:0;o.push(r);k+=r}return{o,k}};
 const chance=(n,p)=>{let a=[1];for(let i=0;i<n;i++){const b=Array(a.length+1).fill(0);a.forEach((v,k)=>{b[k]+=v*(1-p);b[k+1]+=v*p});a=b}return a}; // 各受け皿に入る確率
 return {
 hint:'左右になぞると、分かれやすい向きが変わります',colors:['#38d6ff','#5a7bff','#a35cff','#ff6fb0','#ffe0a3'],glow:.75,still:8,
 params:[
  {k:'p',ja:'右へ進む確率',unit:'%',min:0,max:100,v:50,main:true,nice:[25,75]},
  {k:'rows',ja:'分かれ道の段数',min:3,max:30,v:18,unit:'段',main:true,nice:[10,26]},
  {k:'n',ja:'試行回数（落とす粒）',min:10,max:3000,step:10,v:900,unit:'回',main:true,nice:[300,2400]},
  {k:'again',ja:'同じ条件でもう1度ためす',type:'action',main:true,run:a=>a.set('set',a.p.set%999+1,true)},
  {k:'form',ja:'雨の形',type:'pick',opts:[['rain','上から下へ'],['bloom','中心から外へ']],v:'rain',main:true},
  {k:'expect',ja:'計算で求めた割合の線',type:'toggle',v:false,learn:true},
  {k:'soft',ja:'道のしなやかさ',min:0,max:1,step:.05,v:.75},
  {k:'live',ja:'落ちている粒の数',min:0,max:120,v:56},
  {k:'set',ja:'何度めの実験',min:1,max:999,v:1,fixed:true},
 ],
 presets:[
  {ja:'右へ流れる',p:{p:72,rows:24,n:2000},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'ひらく花火',p:{form:'bloom',rows:16,n:2400},colors:['#ffd773','#ffb347','#ff7a5c','#ff5fa2','#fff1c9']},
  {ja:'少ない雨',p:{n:40,rows:14,live:20},colors:['#ffffff','#cfe4f2','#7cc8ff','#8a6bff','#ff8fd8']},
  {ja:'深い滝',p:{rows:30,n:3000,soft:1},colors:['#2be0a8','#4be38a','#0fd4ff','#2b7bff','#b6f5ff']}],
 create(a){let time=0,key='',T=[],from=null,E=null,seen=-1,bins=[],right=0;
  const build=()=>{const p=a.p,k=[p.p,p.rows,p.n,p.set,a.seed].join();if(k===key)return;key=k;const rd=a.random('set'+p.set);T=Array.from({length:p.n},()=>drop(rd,p.rows,p.p));reset()};
  const reset=()=>{const r=a.p.rows;E=Array.from({length:r},(_,i)=>new Float64Array((i+1)*2));bins=Array(r+1).fill(0);seen=0;right=0};
  const see=n=>{if(n<seen)reset();for(;seen<n;seen++){let k=0;const o=T[seen].o;for(let i=0;i<o.length;i++){E[i][k*2+o[i]]++;k+=o[i]}bins[k]++;right+=k}};
  const FALL=2.6,shown=()=>Math.floor(a.p.n*clamp((time-.0)/6)**1.6)||Math.min(a.p.n,Math.floor(time*3)+1);
  // 段 r（小数でもよい）・右へ進んだ回数 k の場所
  const at=(r,k)=>{const n=a.p.rows;if(a.p.form==='rain'){const W=Math.min(a.w*.95,1.6),H=Math.min(a.h,1.6);return[(2*k-r)/n*W,-H*.9+r/n*H*1.42]}const q=r?(k/r-.5):0,R=Math.min(a.w,a.h)*.8*(r/n),f=-PI/2+q*TAU*.94;return[Math.cos(f)*R*(a.w>a.h?1.15:1),Math.sin(f)*R]};
  const step=(r,k,d)=>{const A=at(r,k),B=at(r+1,k+d),s=a.e.soft;if(a.p.form==='rain'){const m=(B[1]-A[1])*.55*s;return[A,[A[0],A[1]+m],[B[0],B[1]-m],B]}const m=.35*s;return[A,[A[0]*(1+m/(r+1)),A[1]*(1+m/(r+1))],[B[0]*(1-m/(r+1)),B[1]*(1-m/(r+1))],B]};
  const bez=(c,u)=>{const v=1-u;return[0,1].map(i=>v*v*v*c[0][i]+3*v*v*u*c[1][i]+3*v*u*u*c[2][i]+u*u*u*c[3][i])};
  return {
  replay(){time=0},step(dt){time+=dt},
  down(x,y,id){from??={id,x}},move(x,y,id){if(from?.id!==id)return;a.set('p',a.p.p+(x-from.x)*45);if(Math.abs(x-from.x)*45>=.5)from.x=x},up(){from=null},
  facts(){build();see(shown());return{n:seen,right,bins:[...bins]}},
  draw(g,t){build();see(shown());const p=a.p,R=p.rows,N=Math.max(1,seen);g.globalCompositeOperation='lighter';g.lineCap='butt';
   for(let r=0;r<R;r++)for(let k=0;k<=r;k++)for(let d=0;d<2;d++){const v=E[r][k*2+d];if(!v)continue;const s=v/N,z=Math.pow(s,.5),c=a.line(R>1?(k+d)/(r+1):.5),b=.8+.2*Math.sin(t*1.6-r*.5+k),q=step(r,k,d);g.beginPath();g.moveTo(...q[0]);g.bezierCurveTo(...q[1],...q[2],...q[3]);if(s>.02){g.strokeStyle=css(c,.1);g.lineWidth=.012+z*.075;g.stroke()}g.strokeStyle=css(blend(c,[255,255,255],z*.6),clamp(.14+z*1.35)*b);g.lineWidth=a.l*(.7+z*4.5);g.stroke()}
   // 落ちている粒
   const L=Math.min(p.live,p.n);for(let i=0;i<L;i++){const q=mod(t/FALL+i/L,1),lap=Math.floor(t/FALL+i/L),D=T[(i*37+lap*61)%p.n],pos=q*R;for(let j=0;j<4;j++){const x=pos-j*.13;if(x<0)continue;const r=Math.min(R-1,Math.floor(x));let k=0;for(let m=0;m<r;m++)k+=D.o[m];const P=bez(step(r,k,D.o[r]),x-r),c=a.line((k+D.o[r])/(r+1));glow(c)(g,P[0],P[1],.032-.005*j,(1-j*.24)*Math.min(1,q*12))}}
   // 受け皿：棒の長さ＝相対度数
   const C=chance(R,p.p/100),mx=Math.max(...C,...bins.map(v=>v/N)),len=p.form==='rain'?Math.min(a.h,1.6)*.36:Math.min(a.w,a.h)*.17,bar=(k,s)=>{const [x,y]=at(R,k),l=s/mx*len;if(p.form==='rain')return[x,y+.02,x,y+.02+l];const m=Math.hypot(x,y)||1;return[x*(1+.02/m),y*(1+.02/m),x*(1+(.02+l)/m),y*(1+(.02+l)/m)]};
   const bw=p.form==='rain'?Math.min(a.w*.95,1.6)*2/R*.62:.075*18/R;for(let k=0;k<=R;k++)if(bins[k]){const q=bar(k,bins[k]/N),c=a.line(k/R),G=g.createLinearGradient(...q);G.addColorStop(0,css(c,.85));G.addColorStop(1,css(c,.12));g.strokeStyle=G;g.lineWidth=bw;line(g,...q);g.strokeStyle=css(blend(c,[255,255,255],.6),.95);g.lineWidth=a.l*1.5;const dx=q[2]-q[0],dy=q[3]-q[1],m=Math.hypot(dx,dy)||1,o=bw/2;line(g,q[2]-dy/m*o,q[3]+dx/m*o,q[2]+dy/m*o,q[3]-dx/m*o)}
   if(p.expect||a.guide){g.strokeStyle=css([255,255,255],.9);g.setLineDash([a.l*5,a.l*4]);g.lineWidth=a.l*1.4;g.beginPath();C.forEach((v,k)=>{const q=bar(k,v);k?g.lineTo(q[2],q[3]):g.moveTo(q[2],q[3])});g.stroke();g.setLineDash([])}
   glow(a.k(4))(g,...at(0,0),.12,.9)},
  guide(g,label){const p=a.p,[x,y]=at(0,0);label('L',x-.3,y+.05,`${100-p.p}\\%`,{color:css(a.k(0))});label('R',x+.3,y+.05,`${p.p}\\%`,{color:css(a.k(4))})}
 }},
 learn:{live:true,
  about:'分かれ道を1回通ることを1回の試行と考え、「右へ進んだ」割合を調べます。点線は、確率から計算した受け皿ごとの割合です。',
  tex(p,f){const m=(f?.n||0)*p.rows,r=f?.right||0;return[{note:'右へ進んだ相対度数（粒の数×段数だけ、分かれ道を通りました）',tex:m?`\\dfrac{\\text{右へ進んだ回数}}{\\text{全体の回数}}=\\dfrac{${r}}{${m}}\\fallingdotseq ${num(r/m,3)}`:'\\dfrac{\\text{右へ進んだ回数}}{\\text{全体の回数}}'},{note:'回数がふえると、相対度数はこの確率に近づいていきます',tex:`p=${num(p.p/100,2)}`}]},
  table(p){const rd=random(`table${p.set}:${p.p}`),W=[10,50,100,500,1000,5000,10000];let c=0,i=0;return{head:['分かれ道の回数','右へ進んだ回数','相対度数'],rows:W.map(w=>{for(;i<w;i++)if(rd()*100<p.p)c++;return[w,c,num(c/w,3)]})}},
  ask:['「同じ条件でもう1度」を何回か押しましょう。粒が少ない時と多い時で、どちらの形が毎回にていますか。','確率を $50\\%$ にしても、右と左がちょうど同じ数にならないことがあります。なぜですか。','表の相対度数は、回数がふえるとどう変わりますか。'],
  moreTitle:'高校への発展',more:p=>[{note:'$n$ 段のうち $k$ 回だけ右へ進む確率（反復試行）',tex:`{}_{${p.rows}}\\mathrm{C}_{k}\\,p^{k}(1-p)^{${p.rows}-k}`}]
 },
 check(){const c=chance(18,.3),rd=random('x');let s=0;for(let i=0;i<4000;i++)s+=drop(rd,18,30).k;return[['確率の合計は1',Math.abs(c.reduce((a,b)=>a+b,0)-1)<1e-9],['平均は n×p',Math.abs(c.reduce((a,b,k)=>a+b*k,0)-5.4)<1e-9],['たくさん試すと確率に近づく',Math.abs(s/72000-.3)<.01],['0%と100%',drop(rd,9,0).k===0&&drop(rd,9,100).k===9]]}
}};
