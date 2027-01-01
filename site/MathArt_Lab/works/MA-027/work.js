// 正多角形の祭典：合同な正多角形の花火／三角形に分けてならべかえる面積／平行四辺形のしきつめ／円と円周
export default ({TAU,PI,clamp,mix,ease,css,blend,glow,num,poly,rad,mod,smooth})=>{
 const inr=(n,s)=>s/2/Math.tan(PI/n),out=(n,s)=>s/2/Math.sin(PI/n),area=(n,s)=>n*s*inr(n,s)/2;
 const ngon=(n,R,x=0,y=0,q=0)=>Array.from({length:n},(_,i)=>{const t=q+i/n*TAU;return[x+Math.cos(t)*R,y+Math.sin(t)*R]});
 // 円にぴったり入る正n角形の、まわりの長さ ÷ 直径
 const ratio=n=>n*Math.sin(PI/n);
 const K={3:'正三角形',4:'正方形',5:'正五角形',6:'正六角形',8:'正八角形',10:'正十角形',12:'正十二角形'},nm=n=>K[n]||`正${n}角形`;
 return {
 hint:'押した所から光が広がります',colors:['#fff0c4','#ffb84d','#ff5f8f','#9a6bff','#3fb8ff'],glow:.65,still:4.4,
 params:[
  {k:'mode',ja:'見せ方',type:'pick',opts:[['fire','合同の花火'],['area','三角形に分ける'],['quad','平行四辺形'],['pi','円に近づく']],v:'fire',main:true},
  {k:'n',ja:'ちょう点の数',min:3,max:24,v:8,main:true,nice:[3,12],if:p=>p.mode!=='quad'},
  {k:'s',ja:'1辺の長さ',min:1,max:10,step:.5,v:4,unit:'cm',main:true,nice:[2.5,7],if:p=>p.mode==='fire'||p.mode==='area'},
  {k:'rings',ja:'花火の広がり',min:1,max:7,v:4,main:true,nice:[2,6],if:p=>p.mode==='fire'},
  {k:'w',ja:'底辺',min:2,max:10,step:.5,v:6,unit:'cm',main:true,if:p=>p.mode==='quad'},
  {k:'h',ja:'高さ',min:2,max:10,step:.5,v:5,unit:'cm',main:true,if:p=>p.mode==='quad'},
  {k:'lean',ja:'かたむき',min:-6,max:6,step:.5,v:3,unit:'cm',main:true,if:p=>p.mode==='quad'},
  {k:'auto',ja:'ゆっくり動かす',type:'toggle',v:true,main:true,if:p=>p.mode==='area'||p.mode==='quad'},
  {k:'move',ja:'ならべかえ',min:0,max:100,v:0,unit:'%',main:true,if:p=>(p.mode==='area'||p.mode==='quad')&&!p.auto},
  {k:'copy',ja:'中の線',min:1,max:8,v:4,nice:[2,7]},
  {k:'spin',ja:'回る速さ',min:-2,max:2,step:.1,v:.4,nice:[-1,1],if:p=>p.mode==='fire'},
 ],
 fix(p){p.lean=clamp(p.lean,-p.w,p.w)},
 presets:[
  {ja:'六角のしきつめ',p:{n:6,s:3,rings:7,copy:3,spin:.2},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'三角の花火',p:{n:3,s:6,rings:6,copy:6},colors:['#ffd773','#ff8a3c','#ff4d3d','#ff5fa2','#7a5cff']},
  {ja:'開く十二角形',p:{mode:'area',n:12,s:3},colors:['#2be0a8','#0fd4ff','#2b7bff','#5b5bff','#b6f5ff']},
  {ja:'ずれる平行四辺形',p:{mode:'quad',w:5,h:4,lean:3},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#e6d4ff']},
  {ja:'円に近づく形',p:{mode:'pi',n:24},colors:['#ffd98a','#ff9a76','#ff5d8f','#c79bff','#7cc8ff']}],
 create(a){let spin=0;const taps=[];
  const cycle=t=>a.p.auto?smooth(.12,.45,mod(t*.09,1))*(1-smooth(.62,.95,mod(t*.09,1))):a.e.move/100;
  const pulse=(x,y,t)=>{let b=0;for(const [X,Y,T] of taps){const d=Math.hypot(x-X,y-Y)-(t-T)*.85;b+=Math.exp(-d*d*40)*Math.exp(-(t-T)*.5)}return b};
  // 多角形1つ：うす塗り、ふち、中の同じ形の線、中心からの線
  const shape=(g,V,c,b,al=1)=>{const W=[255,255,255],m=[0,1].map(k=>V.reduce((s,v)=>s+v[k],0)/V.length);poly(g,V,true);g.fillStyle=css(c,(.05+.3*b)*al);g.fill();g.strokeStyle=css(blend(c,W,.4),(.35+.6*b)*al);g.lineWidth=a.l*1.2;g.stroke();const k=a.small?Math.min(3,a.p.copy):a.p.copy;g.beginPath();for(let j=1;j<k;j++){const f=1-j/k;V.forEach((v,i)=>{const x=m[0]+(v[0]-m[0])*f,y=m[1]+(v[1]-m[1])*f;i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath()}for(const v of V){g.moveTo(...m);g.lineTo(...v)}g.strokeStyle=css(c,(.1+.38*b)*al);g.lineWidth=a.l*.8;g.stroke()};
  const piGeo=()=>{const land=a.w>a.h,r=land?Math.min(.52,a.w*.92/PI):Math.min(.62,a.w*.94/PI*1);return{r:Math.min(r,a.w*.96/PI),cy:-a.h+Math.min(r,a.w*.96/PI)+.08+(land?0:.12*a.h)}};
  const areaScale=()=>{const n=a.p.n,s=a.e.s,w=(n+1)/2*s;return Math.min(.14,1.86*a.w/w,.82*a.h/inr(n,s),.62*Math.min(a.w,a.h)/out(n,s))};
  return {
  step(dt){spin+=dt*a.p.spin*.12},down(x,y){taps.push([x,y,a.t]);if(taps.length>6)taps.shift()},
  draw(g,t){while(taps.length&&t-taps[0][2]>7)taps.shift();const p=a.p,W=[255,255,255];g.globalCompositeOperation='lighter';
   if(p.mode==='fire'){const n=p.n,k=.036,s=a.e.s*k,r=inr(n,s),R=out(n,s),J=p.rings,list=[[0,0,0,0]];for(let j=1;j<=J;j++)for(let i=0;i<n;i++)for(let m=0;m<(n>8?1:j);m++){const q0=(i+.5)/n*TAU,q1=(i+1.5)/n*TAU,f=m/j,d=2*r*j;list.push([mix(Math.cos(q0),Math.cos(q1),f)*d,mix(Math.sin(q0),Math.sin(q1),f)*d,j,i])}
    const z=clamp(Math.min(a.w,a.h)*.0+Math.max(a.w,a.h)*1.05/(2*r*J+R),.6,2.2),kz=Math.cos(spin)*z,ks=Math.sin(spin)*z;glow(a.k(0))(g,0,0,.5,.5);
    for(const [x0,y0,j,i] of list){const x=x0*kz-y0*ks,y=x0*ks+y0*kz;if(Math.abs(x)>a.w+R*z||Math.abs(y)>a.h+R*z)continue;const w=.5+.5*Math.sin(j*1.15-t*1.25),b=clamp(.14+.66*w*w+pulse(x,y,t)),c=a.line(j/Math.max(1,J));shape(g,ngon(n,R*z,x,y,spin+(j%2?PI/n*(n%2?1:0):0)+PI/n*0),c,b,n>8?.75:1);if(b>.5)for(const v of ngon(n,R*z,x,y,spin+(j%2&&n%2?PI/n:0)))glow(c)(g,...v,.03,(b-.5)*1.5)}}
   else if(p.mode==='area'){const n=p.n,k=areaScale(),s=a.e.s*k,r=inr(n,s),u=cycle(t);glow(a.k(2))(g,0,0,.9,.2);
    // 上は元の形のまま、下は動く三角形。u=0 で多角形、1 で横ならび
    for(let i=0;i<n;i++){const q=(i+.5)/n*TAU-PI/2,up=i%2,tx=(i-(n-1)/2)*s/2,f=ease(clamp(u*1.6-i/n*.6)),ax=mix(0,tx,f),ay=mix(0,up?r/2:-r/2,f);let q1=up?-PI/2:PI/2,d=q1-q;d-=Math.round(d/TAU)*TAU;const an=q+d*f,C=[ax,ay],c=Math.cos(an),e=Math.sin(an),V=[C,[C[0]+c*r-e*s/2,C[1]+e*r+c*s/2],[C[0]+c*r+e*s/2,C[1]+e*r-c*s/2]],m=[0,1].map(j=>(V[0][j]+V[1][j]+V[2][j])/3),b=clamp(.4+.3*Math.sin(i*.8-t*1.3)+pulse(...m,t));shape(g,V,a.c(i/n),b);glow(a.c(i/n))(g,...C,.05,.6)}
    g.setLineDash([.02,.02]);poly(g,ngon(n,out(n,s),0,0,-PI/2),true);g.strokeStyle=css(a.k(4),.4*u);g.lineWidth=a.l;g.stroke();g.setLineDash([])}
   else if(p.mode==='quad'){const k=.062,w=a.e.w*k,h=a.e.h*k,l=a.e.lean*k,u=cycle(t),nx=Math.ceil((a.w+Math.abs(l))/w)+2,ny=Math.ceil(a.h/h)+1;for(let j=-ny;j<=ny;j++)for(let i=-nx-2;i<=nx+2;i++){const off=l*j,x=i*w+mod(off,w),y=-j*h;if(Math.abs(x)>a.w+w*2)continue;const X=x-w/2-l/2,b=clamp(.35+.3*Math.sin(i*.9+j*1.3-t*1.1)+pulse(x,y,t)),c=a.k(mod(i+Math.floor(off/w)+j*2,3)),B=y+h/2,T=y-h/2,al=.9;
      // 切った直角三角形が底辺の分だけ横へずれると、長方形になる
      if(Math.abs(l)<1e-3)shape(g,[[X,B],[X+w,B],[X+w,T],[X,T]],c,b,al);else if(l>0){shape(g,[[X+l,B],[X+w,B],[X+w+l,T],[X+l,T]],c,b,al);const D=w*u;shape(g,[[X+D,B],[X+l+D,B],[X+l+D,T]],a.k(3),b,al)}else{shape(g,[[X,B],[X+w+l,B],[X+w+l,T],[X+l,T]],c,b,al);const D=-w*u;shape(g,[[X+w+l+D,B],[X+w+D,B],[X+w+l+D,T]],a.k(3),b,al)}}}
   else{const {r,cy}=piGeo(),n=p.n;glow(a.k(0))(g,0,cy,r*.5,.35);const rot=t*.05;for(let m=3;m<=n;m++){const c=a.line((m-3)/Math.max(1,n-3)),b=.45+.35*Math.sin(m*.7-t*1.2);poly(g,ngon(m,r,0,cy,-PI/2+rot*(m%2?1:-1)),true);g.strokeStyle=css(blend(c,W,.2),m===n?1:b);g.lineWidth=a.l*(m===n?2:1);g.stroke()}
    g.beginPath();g.arc(0,cy,r,0,TAU);g.strokeStyle=css(W,.8);g.lineWidth=a.l*1.4;g.stroke();
    // まわりの長さを、まっすぐにのばした線
    const y0=cy+r+.12,y1=a.h*.94,N=n-2,dy=(y1-y0)/(N+1);for(let m=3;m<=n;m++){const c=a.line((m-3)/Math.max(1,n-3)),L=ratio(m)*r,y=y0+(m-3)*dy,b=.55+.35*Math.sin(m*.7-t*1.2)+pulse(0,y,t);g.strokeStyle=css(c,b);g.lineWidth=Math.min(dy*.5,.02);g.lineCap='butt';g.beginPath();for(let i=0;i<m;i++){const x=-L+2*L*i/m,e=Math.min(.006,L/m*.2);g.moveTo(x+e,y);g.lineTo(x+2*L/m-e,y)}g.stroke();g.lineCap='round'}
    g.strokeStyle=css(W,.95);g.lineWidth=Math.min(dy*.5,.02);g.beginPath();g.moveTo(-PI*r,y1);g.lineTo(PI*r,y1);g.stroke()}},
  guide(g,label){const p=a.p;g.strokeStyle='#fff';g.lineWidth=2*a.g;if(p.mode==='area'){const n=p.n,k=areaScale(),s=a.e.s*k,r=inr(n,s);g.beginPath();g.moveTo(0,0);if(cycle(a.t)<.02){const q=.5/n*TAU-PI/2;g.lineTo(Math.cos(q)*r,Math.sin(q)*r);g.stroke();label('r',Math.cos(q)*r*.5,Math.sin(q)*r*.5,num(inr(n,p.s)),{size:.95})}else{label('w',0,r*.5+.12,`${num(p.s)}\\times ${n}\\div 2=${num(p.s*n/2)}`);label('h',-Math.min(a.w*.9,(n+1)/4*s+.1),0,num(inr(n,p.s)))}}
   else if(p.mode==='quad'){const k=.062,w=a.e.w*k,h=a.e.h*k,l=a.e.lean*k,X=-w/2-l/2;g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.rect(-a.w,-a.h,2*a.w,2*a.h);g.moveTo(X,h/2);g.lineTo(X+l,-h/2);g.lineTo(X+w+l,-h/2);g.lineTo(X+w,h/2);g.closePath();g.fill('evenodd');poly(g,[[X,h/2],[X+w,h/2],[X+w+l,-h/2],[X+l,-h/2]],true);g.stroke();g.setLineDash([5*a.g,4*a.g]);g.beginPath();g.moveTo(X+Math.max(l,0),h/2);g.lineTo(X+Math.max(l,0),-h/2);g.stroke();g.setLineDash([]);label('w',X+w/2,h/2+.07,num(p.w));label('h',X+Math.max(l,0)+.07,0,num(p.h))}
   else if(p.mode==='pi'){const {r,cy}=piGeo();g.beginPath();g.moveTo(-r,cy);g.lineTo(r,cy);g.stroke();label('d',0,cy-.07,'\\text{直径}')}
   else{const s=a.e.s*.036;label('n',0,0,`\\text{${nm(p.n)}}`,{size:.8})}}
 }},
 learn:{
  about:'光る形は、どれもぴったり重ねられる{合同|ごうどう}な形です。',
  tex(p){const n=p.n;if(p.mode==='quad')return[{note:'切った三角形を動かすと、長方形になります',tex:`\\text{平行四辺形の面積}=\\text{底辺}\\times\\text{高さ}`},{note:'今の形の{面積|めんせき}',tex:`${num(p.w)}\\times ${num(p.h)}=${num(p.w*p.h)}\\ (\\mathrm{cm^2})`},{note:'同じ{底辺|ていへん}と高さの三角形は、その半分',tex:`${num(p.w)}\\times ${num(p.h)}\\div 2=${num(p.w*p.h/2,3)}\\ (\\mathrm{cm^2})`}];
   if(p.mode==='pi')return[{note:`円にぴったり入る${nm(n)}のまわりの長さは、{直径|ちょっけい}の`,tex:`${num(ratio(n),3)}\\ \\text{倍（約）}`},{note:'{円周率|えんしゅうりつ}＝{円周|えんしゅう}÷{直径|ちょっけい}',tex:'3.14159\\cdots\\ (\\text{ふつう }3.14)'},{note:'{円周|えんしゅう}の長さ',tex:'\\text{円周}=\\text{直径}\\times 3.14'}];
   const h=inr(n,p.s),o=[{note:`${nm(n)}の1つの角`,tex:`180^\\circ-360^\\circ\\div ${n}${360%n&&(360*100)%n?'\\fallingdotseq':'='}${num(180-360/n)}^\\circ`},{note:'まわりの長さ',tex:`${num(p.s)}\\times ${n}=${num(p.s*n)}\\ (\\mathrm{cm})`}];if(p.mode==='area')o.push({note:`{合同|ごうどう}な三角形 ${n}つ分の{面積|めんせき}（三角形の高さは{約|やく}${num(h)}cm）`,tex:`${num(p.s)}\\times ${num(h)}\\div 2\\times ${n}\\fallingdotseq ${num(p.s*+num(h)/2*n,1)}\\ (\\mathrm{cm^2})`});return o},
  table(p){if(p.mode==='pi')return{head:['角の{数|かず}','まわり÷{直径|ちょっけい}'],rows:[3,4,6,8,12,24].filter(m=>m<=Math.max(6,p.n)).map(m=>[m,num(ratio(m),3)])};if(p.mode==='quad')return{head:['{底辺|ていへん}(cm)','高さ(cm)','{平行四辺形|へいこうしへんけい}(cm²)','三角形(cm²)'],rows:[1,2,3].map(k=>[num(p.w*k),num(p.h),num(p.w*k*p.h),num(p.w*k*p.h/2,3)])};return{head:['角の{数|かず}','1つの角'],rows:[3,4,5,6,8,9,10,12].map(m=>[m,num(180-360/m)+'°'])}},
  ask:['すきまなくしきつめられる正多角形は、どれですか。','{平行四辺形|へいこうしへんけい}のかたむきを{変|か}えても、{面積|めんせき}が{変|か}わらないのはなぜですか。','角の{数|かず}をふやすと、まわりの長さは{直径|ちょっけい}の何倍に近づきますか。']
 },
 check(){let ok=true;for(let n=3;n<25;n++){const V=ngon(n,out(n,2));let s=0,l=true;V.forEach((v,i)=>{const w=V[(i+1)%n];s+=v[0]*w[1]-v[1]*w[0];l&&=Math.abs(Math.hypot(v[0]-w[0],v[1]-w[1])-2)<1e-9});ok&&=l&&Math.abs(s/2-area(n,2))<1e-9}return[['辺の長さと面積',ok],['角がふえるほど円周率に近づく',ratio(24)>ratio(12)&&ratio(24)<PI&&Math.abs(ratio(6)-3)<1e-9]]}
}};
