// ベクトルの流れ：2つのベクトルを何倍かして足した向きへ、光の粒が流れる。色は流れる向きを表す
export default ({TAU,PI,clamp,mix,num,coef,signed,eq,css,glow,mod,deg,blend})=>{
 const add=(p)=>[p.s*p.a[0]+p.t*p.b[0],p.s*p.a[1]+p.t*p.b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],len=v=>Math.hypot(...v),rot=([x,y],q)=>[x*Math.cos(q)-y*Math.sin(q),x*Math.sin(q)+y*Math.cos(q)];
 const angle=(a,b)=>Math.acos(clamp(dot(a,b)/(len(a)*len(b)),-1,1));
 // 点 (x,y) での流れの向き。「まっすぐ」以外は、b だけを場所によって回す
 const field=(p,x,y)=>{const q=p.f==='flat'?0:p.f==='wave'?p.bend*2.2*Math.sin(x*.62+.4*y)*Math.cos(y*.8-.3*x):p.bend*Math.atan2(y,x);const b=q?rot(p.b,q):p.b;return[p.s*p.a[0]+p.t*b[0],p.s*p.a[1]+p.t*b[1]]};
 const clean=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&Math.hypot(...v)>.05?v.map(n=>+clamp(n,-6,6).toFixed(1)):undefined,U=.17;
 return {
 hint:'矢印の先をひっぱると、流れが変わります',colors:['#ff5d8f','#ffb14a','#2de2c5','#3a8bff','#a45cff'],glow:.6,still:6,
 params:[
  {k:'s',ja:'a にかける数',tex:'s',min:-2,max:2,step:.1,v:1,main:true,nice:[.5,1.6]},
  {k:'t',ja:'b にかける数',tex:'t',min:-2,max:2,step:.1,v:1,main:true,nice:[.5,1.6]},
  {k:'f',ja:'流れ方',type:'pick',opts:[['flat','まっすぐ'],['wave','波うつ'],['spin','うず']],v:'wave',main:true},
  {k:'bend',ja:'曲がり方',min:0,max:2,step:.05,v:1.15,main:true,if:p=>p.f!=='flat',nice:[.4,1.4]},
  {k:'n',ja:'光の粒の数',min:100,max:1800,step:20,v:1000,main:true,nice:[700,1500]},
  {k:'tail',ja:'尾の長さ',min:4,max:30,v:18,nice:[10,26]},
  {k:'size',ja:'線の太さ',min:.4,max:3,step:.1,v:1.1,nice:[.8,2]},
  {k:'arrow',ja:'矢印を見せる',type:'toggle',v:true,main:true,fixed:true},
  {k:'a',ja:'ベクトルa',type:'data',v:[3,1],clean},{k:'b',ja:'ベクトルb',type:'data',v:[-1,2.4],clean},
  {k:'right',ja:'b を a に垂直にする',type:'action',learn:true,run:a=>{const {a:u,b:v}=a.p,s=u[0]*v[1]-u[1]*v[0]<0?-1:1,l=len(v)/len(u);a.set('b',[-u[1]*l*s,u[0]*l*s],true)}},
 ],
 presets:[
  {ja:'大うず',p:{f:'spin',bend:1,a:[.6,.2],b:[.6,3],n:1400,tail:24},colors:['#0fd4ff','#2b7bff','#8a6bff','#2be0a8','#b6f5ff']},
  {ja:'追い風',p:{f:'flat',a:[4,.6],b:[1,1.6],n:900,tail:28,size:1.8},colors:['#ffd773','#ff8a3c','#ff4d3d','#ff5fa2','#fff1c9']},
  {ja:'絹',p:{f:'wave',bend:1.7,a:[3.4,0],b:[0,2.2],n:1800,tail:22,size:.8},colors:['#ffffff','#ff8fd8','#b48cff','#7cc8ff','#ffe2f2']},
  {ja:'吸いこまれる星',p:{f:'spin',bend:1,a:[.4,.1],b:[-2.6,1.6],n:1500,tail:20},colors:['#ff4fa0','#7a2bff','#3a8bff','#ffe2a0','#2de2c5']}],
 create(a){let P=[],tick=0,R=a.random('flow');
  const born=(m={},first)=>{const X=a.w/U*1.12,Y=a.h/U*1.12;m.x=R.range(-X,X);m.y=R.range(-Y,Y);m.life=R.range(2.4,6);m.age=first?R.range(0,m.life):0;m.h=[];return m};
  const move=dt=>{const p=a.p,X=a.w/U*1.3,Y=a.h/U*1.3;for(const m of P){const [u,v]=field(p,m.x,m.y),l=Math.hypot(u,v),k=l>7?7/l:1;m.x+=u*k*dt*.62;m.y+=v*k*dt*.62;m.age+=dt;if(m.age>m.life||Math.abs(m.x)>X||Math.abs(m.y)>Y)born(m)}},rec=()=>{const T=a.p.tail*2;for(const m of P){m.h.unshift(m.x,m.y);if(m.h.length>T)m.h.length=T}};
  const fill=()=>{const n=a.small?Math.round(a.p.n*.7):a.p.n;const fresh=!P.length;while(P.length<n)P.push(born({},true));if(P.length>n)P.length=n;if(fresh)for(let i=0;i<a.p.tail;i++){move(.04);rec()}};
  const S=v=>[v[0]*U,-v[1]*U],fitK=()=>Math.min(1,...[a.p.a,a.p.b,add(a.p)].map(v=>Math.min(a.w*.92/Math.max(.01,Math.abs(v[0]*U)),a.h*.9/Math.max(.01,Math.abs(v[1]*U)))));
  const arrow=(g,A,B,c,w,al=1)=>{const d=Math.atan2(B[1]-A[1],B[0]-A[0]),l=Math.hypot(B[0]-A[0],B[1]-A[1]),h=Math.min(.075,l*.5);for(const [m,q] of[[4,.12],[1,.95]]){g.strokeStyle=css(c,q*al);g.lineWidth=w*m;g.beginPath();g.moveTo(...A);g.lineTo(...B);if(l>.01)for(const s of[-1,1]){g.moveTo(...B);g.lineTo(B[0]-Math.cos(d+s*.42)*h,B[1]-Math.sin(d+s*.42)*h)}g.stroke()}};
  return {
  step(dt){fill();move(dt);if((tick+=dt)>.036){tick=0;rec()}},
  handles(){const k=fitK();return['a','b'].map(n=>({id:n,x:a.p[n][0]*U*k,y:-a.p[n][1]*U*k,move:(x,y)=>{const v=clean([x/U/k,-y/U/k]);if(v)a.set(n,v)}}))},
  draw(g,t){fill();const B=24,L=[1,.55,.22],buf=Array.from({length:B*3},()=>[]);for(const m of P){const h=m.h,n=h.length/2;if(n<3)continue;const f=Math.sin(PI*clamp(m.age/m.life)),q=mod(Math.atan2(h[1]-h[5>=h.length?3:5],h[0]-h[4>=h.length?2:4])/TAU,1),b=Math.min(B-1,Math.floor(q*B));for(let s=0;s<3;s++){const i0=Math.floor(s*(n-1)/3),i1=Math.floor((s+1)*(n-1)/3);if(f<.35&&s===0)buf[b*3+1].push(h,i0,i1);else if(f>.12)buf[b*3+s].push(h,i0,i1)}}
   g.globalCompositeOperation='lighter';g.lineCap='butt';const dim=clamp(1.15-a.p.n/3600,.6,1);buf.forEach((s,i)=>{if(!s.length)return;g.strokeStyle=css(a.c((Math.floor(i/3)+.5)/B),L[i%3]*dim);g.lineWidth=a.l*a.e.size*[1.7,1.3,.9][i%3];g.beginPath();for(let k=0;k<s.length;k+=3){const h=s[k];g.moveTo(h[s[k+1]*2]*U,-h[s[k+1]*2+1]*U);for(let j=s[k+1]+1;j<=s[k+2];j++)g.lineTo(h[j*2]*U,-h[j*2+1]*U)}g.stroke()});
   if(a.p.arrow){const p=a.p,k=fitK(),z=v=>S(v).map(n=>n*k),O=[0,0],sa=[p.s*p.a[0],p.s*p.a[1]],sb=[p.t*p.b[0],p.t*p.b[1]],V=add(p);g.globalCompositeOperation='source-over';g.lineCap='round';const G=g.createRadialGradient(0,0,0,0,0,.75);G.addColorStop(0,'rgba(0,0,0,.6)');G.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=G;g.fillRect(-.75,-.75,1.5,1.5);g.globalCompositeOperation='lighter';g.setLineDash([.016,.02]);g.lineWidth=a.l;g.strokeStyle=css([255,255,255],.6);g.beginPath();g.moveTo(...z(sa));g.lineTo(...z(V));g.lineTo(...z(sb));g.stroke();g.setLineDash([]);arrow(g,O,z(p.a),a.k(0),a.l*2.2);arrow(g,O,z(p.b),a.k(3),a.l*2.2);if(p.s!==1)arrow(g,O,z(sa),a.k(0),a.l*1.2,.6);if(p.t!==1)arrow(g,O,z(sb),a.k(3),a.l*1.2,.6);if(len(V)>.02)arrow(g,O,z(V),[255,255,255],a.l*3);glow([255,255,255])(g,0,0,.05,1)}},
  guide(g,label){const p=a.p,k=fitK(),z=v=>S(v).map(n=>n*k),V=add(p),lab=(n,v,s,c)=>{const [x,y]=z(v),l=Math.hypot(x,y)||1;label(n,x+x/l*22*a.g,y+y/l*22*a.g,s,{color:c,size:1.1})};lab('a',p.a,'\\vec a',css(blend(a.k(0),[255,255,255],.4)));lab('b',p.b,'\\vec b',css(blend(a.k(3),[255,255,255],.4)));if(len(V)>.3)lab('s',V,`${coef(p.s)}\\vec a${p.t<0?'-':'+'}${coef(Math.abs(p.t))}\\vec b`,'#fff');
   const q0=Math.atan2(-p.a[1],p.a[0]);let d=Math.atan2(-p.b[1],p.b[0])-q0;d-=Math.round(d/TAU)*TAU;g.strokeStyle='#fff';g.beginPath();g.arc(0,0,26*a.g,q0,q0+d,d<0);g.stroke();label('q',Math.cos(q0+d/2)*46*a.g,Math.sin(q0+d/2)*46*a.g,'\\theta');
   // b から直線 a へ下ろした垂線（内積の図形的な意味）
   const c=dot(p.a,p.b)/dot(p.a,p.a),F=z([p.a[0]*c,p.a[1]*c]);g.setLineDash([4*a.g,4*a.g]);g.beginPath();g.moveTo(...z(p.b));g.lineTo(...F);g.lineTo(0,0);g.stroke();g.setLineDash([])}
 }},
 learn:{
  about:'白い矢印が、2つのベクトルを何倍かして足したものです。点線は平行四辺形と、$\\vec b$ の先から $\\vec a$ の直線へ下ろした垂線です。',
  tex(p){const v=x=>`(${num(x[0],1)},\\,${num(x[1],1)})`,D=dot(p.a,p.b),q=angle(p.a,p.b);return[{note:'成分',tex:`\\vec a=${v(p.a)},\\quad \\vec b=${v(p.b)}`},{note:'実数倍と和',tex:`${coef(p.s)}\\vec a${p.t<0?'-':'+'}${coef(Math.abs(p.t))}\\vec b=(${num(add(p)[0])},\\,${num(add(p)[1])})`},{note:'内積',tex:`\\begin{aligned}\\vec a\\cdot\\vec b&=${num(p.a[0],1)}\\times${p.b[0]<0?`(${num(p.b[0],1)})`:num(p.b[0],1)}${p.a[1]<0?'-':'+'}${num(Math.abs(p.a[1]),1)}\\times${p.b[1]<0?`(${num(p.b[1],1)})`:num(p.b[1],1)}\\\\&=${num(D)}\\end{aligned}`},{note:'大きさ',tex:`|\\vec a|${eq(len(p.a))},\\quad |\\vec b|${eq(len(p.b))}`},{note:Math.abs(D)<.005?'内積が 0 なので、2つのベクトルは垂直':D>0?'内積が正なので、なす角は鋭角（または 0°）':'内積が負なので、なす角は鈍角（または 180°）',tex:`\\cos\\theta=\\dfrac{\\vec a\\cdot\\vec b}{|\\vec a||\\vec b|}${eq(Math.cos(q),3)},\\quad \\theta${eq(deg(q),1)}^\\circ`}]},
  ask:['「b を a に垂直にする」を押すと、内積はいくつになりますか。','$s$ と $t$ を変えて、白い矢印を真上に向けられますか。','「まっすぐ」の時、流れの色が1色だけなのはなぜですか。'],
  more:p=>p.f==='flat'?[{note:'「波うつ」「うず」では、場所ごとに違うベクトルを決めています。これを「ベクトル場」といい、高校の範囲の先の内容です。'}]:[{note:'場所ごとに違うベクトルを決めたものを「ベクトル場」といいます（高校の範囲の先）。ここでは $\\vec b$ だけを、場所によって決まる角 $\\varphi$ だけ回しています。',tex:p.f==='wave'?`\\varphi=${num(p.bend*2.2)}\\sin(0.62x+0.4y)\\cos(0.8y-0.3x)`:`\\varphi=${coef(p.bend)}\\times(\\text{点}(x,y)\\text{ の偏角})`}],
 },
 check(){const p={s:1.5,t:-2,a:[3,1],b:[-1,2],f:'flat',bend:1},V=add(p);return[['成分の和',V[0]===6.5&&V[1]===-2.5],['まっすぐの流れは和と同じ',field(p,3,-2).every((v,i)=>v===V[i])],['垂直なら内積0',Math.abs(dot([3,1],rot([3,1],PI/2)))<1e-9],['内積と角',Math.abs(dot(p.a,p.b)-len(p.a)*len(p.b)*Math.cos(angle(p.a,p.b)))<1e-9],['うずは回しても同じ形',(()=>{const z={...p,s:0,f:'spin'},u=field(z,1,.4),w=field(z,...rot([1,.4],.7));return Math.hypot(...rot(u,.7).map((v,i)=>v-w[i]))<1e-9})()]]}
}};
