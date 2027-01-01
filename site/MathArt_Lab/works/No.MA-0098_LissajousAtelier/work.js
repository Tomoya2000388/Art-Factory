// リサージュの工房：2つの往復運動（または極方程式）を、長い露光のように重ねる
export default ({TAU,PI,rad,mod,clamp,gcd,num,coef,css,glow,easeOut})=>{
 const at=(p,s,d)=>p.form==='xy'?[p.A*Math.sin(p.a*s+d),p.B*Math.sin(p.b*s)]:(()=>{const r=p.c+(1-p.c)*Math.cos(p.k*s+d*0);return[r*Math.cos(s+d*.25),r*Math.sin(s+d*.25)]})();
 return {
 hint:'横になぞると、曲線がねじれます',colors:['#3aa0ff','#8a6bff','#ff6fb5','#ffd28a','#2de2c5'],glow:.75,still:8,
 params:[
  {k:'form',ja:'描き方',type:'pick',opts:[['xy','たてとよこの波'],['polar','極座標の花']],v:'xy',main:true},
  {k:'a',ja:'よこの速さ',tex:'a',min:1,max:12,v:5,main:true,if:p=>p.form==='xy',nice:[1,7]},
  {k:'b',ja:'たての速さ',tex:'b',min:1,max:12,v:4,main:true,if:p=>p.form==='xy',nice:[1,7]},
  {k:'d',ja:'ずれ（位相）',tex:'\\delta',unit:'°',min:0,max:360,v:60,main:true},
  {k:'A',ja:'よこの幅',tex:'A',min:.1,max:1,step:.01,v:1,if:p=>p.form==='xy',learn:true,nice:[.7,1]},
  {k:'B',ja:'たての幅',tex:'B',min:.1,max:1,step:.01,v:1,if:p=>p.form==='xy',learn:true,nice:[.7,1]},
  {k:'k',ja:'花びらの数を決める数',tex:'k',min:1,max:12,v:5,main:true,if:p=>p.form==='polar',nice:[2,9]},
  {k:'c',ja:'花の中心の広さ',tex:'c',min:0,max:1,step:.01,v:.3,main:true,if:p=>p.form==='polar',nice:[0,.7]},
  {k:'n',ja:'重ねる本数',min:1,max:60,v:28,main:true,nice:[12,50]},
  {k:'gap',ja:'1本ごとのずれ',unit:'°',min:0,max:12,step:.1,v:1.5,main:true,nice:[.4,2.2]},
  {k:'time',ja:'描き上がるまでの時間',unit:'秒',min:1,max:30,v:6,fixed:true},
  {k:'drift',ja:'ゆっくりねじる',type:'toggle',v:true},
 ],
 presets:[
  {ja:'光のばら',p:{form:'polar',k:5,c:.25,n:40,gap:.8},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#ff6fb5']},
  {ja:'かご',p:{a:3,b:4,n:24,gap:1.2,d:90},colors:['#2de2c5','#3aa0ff','#b6f5ff','#5b8bff','#8a6bff']},
  {ja:'ひとすじ',p:{a:3,b:2,n:60,gap:1,d:30},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#ffd773']},
  {ja:'円の束',p:{a:1,b:1,n:44,gap:2.2,d:50},colors:['#ffffff','#cfe4f2','#7cc8ff','#8a6bff','#ff8fd8']},
  {ja:'海の星',p:{form:'polar',k:8,c:.55,n:46,gap:.5},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']}],
 create(a){let grow=0,twist=0,from=null;return {
  replay(){grow=0},step(dt){grow+=dt;if(a.p.drift)twist+=dt*.11},
  down(x,y,id){from??={id,x}},move(x,y,id){if(from?.id!==id)return;a.set('d',mod(a.p.d+(x-from.x)*90,360));from.x=x},up(){from=null},
  facts(){return{d:mod(a.p.d+twist*180/PI,360),s:mod(a.t*.35,TAU)}},
  draw(g,t){const p={...a.p,...a.e,form:a.p.form,a:a.p.a,b:a.p.b,k:a.p.k},n=Math.round(p.n),R=.93,sx=Math.min(a.w,1.45)*R,sy=Math.min(a.h,1.25)*R,X=p.form==='xy'?sx:Math.min(sx,sy),Y=p.form==='xy'?sy:X,q=clamp(grow/p.time),full=TAU*(q<1?q:1);
   const m=p.form==='xy'?Math.max(p.a,p.b)/gcd(p.a,p.b):p.k,N=a.small?160:Math.round(clamp(m*44,200,560)),C=a.small?16:32,g0=p.form==='xy'?gcd(p.a,p.b):1;g.globalCompositeOperation='lighter';g.lineCap='butt';const base=rad(p.d)+twist;
   for(let j=0;j<n;j++){const d=base+rad(p.gap)*(j-(n-1)/2)*(p.form==='xy'?1:2),fade=.35+.65*Math.pow(1-Math.abs(j/(n-1||1)*2-1),1.2);g.lineWidth=a.l*(.8+.7*fade);
    for(let c=0;c<C;c++){const i0=Math.floor(c*N/C),i1=Math.floor((c+1)*N/C),s0=i0/N;if(s0*TAU>full)break;g.beginPath();for(let i=i0;i<=i1;i++){const s=Math.min(i/N*TAU,full)/g0,[x,y]=at(p,s,d);i>i0?g.lineTo(x*X,-y*Y):g.moveTo(x*X,-y*Y)}
     const w=.5+.5*Math.sin(s0*TAU*2-t*1.1+j*.05);g.strokeStyle=css(a.c(s0+j*.004+t*.01),(n>30?.24:.36)*fade+.4*w*w*fade);g.stroke()}}
   for(let j=0;j<3;j++){const s=q<1?full/g0:mod(t*.35+j*TAU/3,TAU),[x,y]=at(p,s,base);for(let i=0;i<14;i++){const [u,v]=at(p,s-i*.012,base);glow(a.k(3))(g,u*X,-v*Y,.05*(1-i/16),.5*(1-i/14))}glow([255,255,255])(g,x*X,-y*Y,.055,1);if(q<1)break}},
  guide(g,label){const p=a.p,f=this.facts(),R=.93,xy=p.form==='xy',sx=Math.min(a.w,1.45)*R,sy=Math.min(a.h,1.25)*R,X=xy?sx:Math.min(sx,sy),Y=xy?sy:X,[x,y]=at(p,f.s,rad(p.d)+(p.drift?twist:twist)),u=x*X,v=-y*Y;g.strokeStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(-X,0);g.lineTo(X,0);g.moveTo(0,-Y);g.lineTo(0,Y);g.stroke();g.strokeStyle='#fff';g.setLineDash([5*a.g,4*a.g]);g.beginPath();if(xy){g.moveTo(u,0);g.lineTo(u,v);g.lineTo(0,v)}else{g.moveTo(0,0);g.lineTo(u,v)}g.stroke();g.setLineDash([]);g.fillStyle='#fff';g.beginPath();g.arc(u,v,5*a.g,0,7);g.fill();
   if(xy){label('x',u,v>0?-.06:.06,'x');label('y',u>0?-.06:.06,v,'y')}else label('r',u/2,v/2-.05,'r')}
 }},
 learn:{live:true,
  about:'白い点が、今の時刻の位置です。まん中の1本だけの式を書いています。',
  tex(p,f){const s=f.s||0,d=f.d??p.d;if(p.form==='xy'){const [x,y]=at(p,s,rad(d));return[{note:'媒介変数 t で表した曲線',tex:`\\begin{cases}x=${coef(p.A)}\\sin(${coef(p.a)}t+${num(d,0)}^\\circ)\\\\ y=${coef(p.B)}\\sin ${coef(p.b)}t\\end{cases}`},{note:'今の点',tex:`t\\fallingdotseq ${num(s*180/PI,0)}^\\circ,\\quad (x,\\,y)\\fallingdotseq(${num(x)},\\,${num(y)})`}]}
   const r=p.c+(1-p.c)*Math.cos(p.k*s),q=s+rad(d)*.25;return[{note:'極方程式（図全体は回転しています）',tex:`r=${num(p.c)}+${coef(1-p.c)}\\cos ${coef(p.k)}\\theta`},{note:'直交座標へ直すと',tex:'x=r\\cos\\theta,\\quad y=r\\sin\\theta'},{note:'今の点（回転の前）',tex:`\\theta\\fallingdotseq ${num(s*180/PI,0)}^\\circ,\\ r\\fallingdotseq ${num(r)},\\ (x,\\,y)\\fallingdotseq(${num(r*Math.cos(s))},\\,${num(r*Math.sin(s))})`}]},
  ask:['a と b を 1 : 2、2 : 3 のように変えると、上と右に触れる回数はどうなりますか。','a と b を 2 と 4 にした時と、1 と 2 にした時を比べましょう。','極座標で c を 0 にして、k が偶数の時と奇数の時の花びらの数を数えましょう。']
 },
 check(){const c=at({form:'xy',A:1,B:1,a:1,b:1},.7,PI/2);const p={form:'xy',A:1,B:.5,a:4,b:6},u=at(p,.3,.2),v=at(p,.3+PI,.2);return[['円になる',Math.abs(Math.hypot(...c)-1)<1e-9],['周期は2π÷最大公約数',Math.hypot(u[0]-v[0],u[1]-v[1])<1e-9],['極座標の距離',Math.abs(Math.hypot(...at({form:'polar',c:.3,k:5},.4,0))-Math.abs(.3+.7*Math.cos(2)))<1e-9]]}
}};
