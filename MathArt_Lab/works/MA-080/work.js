// 波の光織り：2つの正弦波を足した線を、少しずつずらして何本も重ねる
export default ({TAU,rad,deg,mod,clamp,num,coef,signed,css,glow})=>{
 const wave=(e,x,t,ph=0)=>e.A1*Math.sin(e.w1*x+rad(e.p1)+ph-t)+e.A2*Math.sin(e.w2*x+rad(e.p2)-ph*1.7+.6*t);
 const join=p=>{const x=p.A1*Math.cos(rad(p.p1))+p.A2*Math.cos(rad(p.p2)),y=p.A1*Math.sin(rad(p.p1))+p.A2*Math.sin(rad(p.p2));return{R:Math.hypot(x,y),f:Math.atan2(y,x)}};
 const ang=d=>d?` + ${num(d)}^\\circ`:'';
 return {
 hint:'なぞると波が動きます（横＝位相、縦＝振幅）',colors:['#1fe0d0','#3aa0ff','#7d6bff','#d66bff','#ff7ac0'],glow:.65,still:4.2,
 params:[
  {k:'A1',ja:'1つめの波の高さ',tex:'A_1',min:0,max:1,step:.01,v:.42,main:true,nice:[.15,.7]},
  {k:'w1',ja:'1つめの波の数',tex:'\\omega_1',min:1,max:12,v:2,main:true,nice:[1,5]},
  {k:'p1',ja:'1つめの波のずれ',tex:'\\varphi_1',unit:'°',min:0,max:360,v:0,learn:true},
  {k:'A2',ja:'2つめの波の高さ',tex:'A_2',min:0,max:1,step:.01,v:.26,main:true,nice:[.05,.5]},
  {k:'w2',ja:'2つめの波の数',tex:'\\omega_2',min:1,max:12,v:3,main:true,nice:[1,9]},
  {k:'p2',ja:'2つめの波のずれ',tex:'\\varphi_2',unit:'°',min:0,max:360,v:60,learn:true},
  {k:'n',ja:'線の本数',min:1,max:120,v:64,main:true,nice:[30,110]},
  {k:'slip',ja:'線ごとのずれ',unit:'°',min:0,max:360,v:150,main:true,nice:[40,320]},
  {k:'open',ja:'布の幅',min:0,max:1.6,step:.02,v:.7,nice:[.2,1.2]},
  {k:'form',ja:'織り方',type:'pick',opts:[['cloth','布'],['ring','輪']],v:'cloth',main:true},
 ],
 presets:[
  {ja:'絹の輪',p:{form:'ring',A1:.35,w1:3,A2:.22,w2:5,n:90,slip:200,open:.5},colors:['#ff6fb5','#ffb0d8','#c79bff','#7d6bff','#3aa0ff']},
  {ja:'オーロラ',p:{A1:.5,w1:1,A2:.3,w2:4,n:110,slip:300,open:.36},colors:['#2be0a8','#4be38a','#2de2c5','#3aa0ff','#8a6bff']},
  {ja:'金の糸',p:{A1:.3,w1:5,A2:.3,w2:6,n:46,slip:90,open:1},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#ffc861']},
  {ja:'うなり',p:{A1:.4,w1:9,A2:.4,w2:10,n:26,slip:60,open:1.1},colors:['#ffffff','#cfe4f2','#7cc8ff','#5b8bff','#8a6bff']},
  {ja:'同じ数の波',p:{A1:.5,w1:2,A2:.35,w2:2,p2:90,n:70,slip:120,open:.8},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#a05cff']}],
 create(a){let from=null;return {
  down(x,y,id){from??={id,x,y}},move(x,y,id){if(from?.id!==id)return;a.set('p1',mod(a.p.p1-(x-from.x)*120,360));a.set('A1',clamp(a.p.A1-(y-from.y)*.7));from.x=x;from.y=y},up(){from=null},
  draw(g,t){const e=a.e,n=Math.round(e.n),N=a.small?110:Math.min(320,Math.round(120+Math.max(e.w1,e.w2)*22)),ring=a.p.form==='ring',amp=Math.min(a.h,1.1);g.globalCompositeOperation='lighter';
   for(let j=0;j<n;j++){const s=n>1?j/(n-1):.5,ph=rad(e.slip)*(s-.5),off=(s-.5)*e.open;g.beginPath();
    for(let i=0;i<=N;i++){const f=i/N,x=f*TAU,v=wave(e,x,t,ph);let X,Y;if(ring){const r=Math.min(a.w,a.h)*(.56+off*.45+v*.42);X=Math.cos(x)*r;Y=Math.sin(x)*r}else{X=(f*2-1)*a.w*1.02;Y=(off-v)*amp}i?g.lineTo(X,Y):g.moveTo(X,Y)}
    const c=a.line(s),b=.5+.5*Math.sin(s*11-t*.9);
    g.strokeStyle=css(c,(n>60?.34:.5)+.4*b*b);g.lineWidth=a.l*(.9+.9*b);g.stroke()}
   // 糸の上を走る光
   for(let j=0;j<Math.min(n,26);j++){const s=n>1?((j*7)%n)/(n-1):.5,ph=rad(e.slip)*(s-.5),off=(s-.5)*e.open,f=mod(j*.383+t*(.03+.02*(j%4)),1),x=f*TAU,v=wave(e,x,t,ph);let X,Y;if(ring){const r=Math.min(a.w,a.h)*(.56+off*.45+v*.42);X=Math.cos(x)*r;Y=Math.sin(x)*r}else{X=(f*2-1)*a.w*1.02;Y=(off-v)*amp}glow(a.line(s))(g,X,Y,.035,Math.sin(f*Math.PI)*.9)}},
  guide(g,label){const p=a.p,t=a.t,H=Math.min(a.h,1.1),one={...p,A2:0},two={...p,A1:0};if(p.form==='ring')return;const run=(q,col,w,d)=>{g.strokeStyle=col;g.lineWidth=w*a.g;g.setLineDash(d.map(v=>v*a.g));g.beginPath();for(let i=0;i<=300;i++){const f=i/300,Y=-wave(q,f*TAU,t)*H,X=(f*2-1)*a.w*1.02;i?g.lineTo(X,Y):g.moveTo(X,Y)}g.stroke()};
   run(one,css(a.k(0)),1.5,[6,5]);run(two,css(a.k(4)),1.5,[2,5]);run(p,'#fff',2.5,[]);g.setLineDash([]);const at=(q,f)=>[(f*2-1)*a.w*1.02,-wave(q,f*TAU,t)*H-.07];label('1',...at(one,.16),'y_1',{color:css(a.k(0))});label('2',...at(two,.5),'y_2',{color:css(a.k(4))});label('3',...at(p,.82),'y_1+y_2')}
 }},
 learn:{
  about:'まん中の線は、2つの波をそのまま足した形です（まわりの線は、少しずつ位相をずらしたもの）。$x$ は画面の左端が $0^\\circ$、右端が $360^\\circ$ です。',
  tex(p){const o=[{note:'波の式（t は時間）',tex:`\\begin{aligned}y_1&=${coef(p.A1)}\\sin(${coef(p.w1)}x${ang(p.p1)}-t)\\\\ y_2&=${coef(p.A2)}\\sin(${coef(p.w2)}x${ang(p.p2)}+0.6t)\\end{aligned}`},{note:'それぞれの周期',tex:`\\dfrac{360^\\circ}{${p.w1}}\\fallingdotseq ${num(360/p.w1,1)}^\\circ,\\quad \\dfrac{360^\\circ}{${p.w2}}\\fallingdotseq ${num(360/p.w2,1)}^\\circ`}];
   if(p.w1===p.w2){const q=join(p);o.push({note:'波の数が同じなので、t = 0 では1つの波にまとまります（三角関数の合成）',tex:`y_1+y_2 \\fallingdotseq ${coef(q.R)}\\sin(${coef(p.w1)}x ${signed(deg(q.f),1)}^\\circ)`})}else o.push({note:'波の数が違うので、1つの sin にはまとまりません。',tex:'\\omega_1 \\neq \\omega_2'});return o},
  ask:['2つの波の数を同じにして、位相の差を 180° にするとどうなりますか。','波の数を 9 と 10 のように近づけると、ふくらみはいくつできますか。','振幅と位相、どちらを変えると波の山の「位置」が変わりますか。'],
  more:()=>[{note:'加法定理。合成はこの式を逆に使っています',tex:'\\sin(\\alpha+\\beta)=\\sin\\alpha\\cos\\beta+\\cos\\alpha\\sin\\beta'}]
 },
 check(){const p={A1:.5,w1:3,p1:20,A2:.3,w2:3,p2:130},q=join(p);let ok=true;for(let x=0;x<6;x+=.37)ok&&=Math.abs(wave(p,x,0)-q.R*Math.sin(3*x+q.f))<1e-9;const z=join({A1:.4,p1:0,A2:.4,p2:180});return[['合成',ok],['逆位相で消える',z.R<1e-9]]}
}};
