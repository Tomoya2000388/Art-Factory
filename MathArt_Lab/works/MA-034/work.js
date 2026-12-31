// 円柱の光彫刻：円を細い三角形のような形（おうぎ形）に分け、たがいちがいにならべて長方形に近い形へ。それを積んで立体にする
export default ({THREE,space,TAU,PI,clamp,mix,ease,smooth,css,blend,num,fract})=>{
 const PI3=3.14,round=p=>p.kind==='cyl';
 // 底面の1切れ：中心角 q、半径 r。角柱の時は弧がまっすぐ
 const parts=p=>round(p)?p.n:p.k,slice=p=>{const q=TAU/parts(p),r=p.r;return round(p)?{q,area:r*r*q/2,edge:r*q,tall:r}:{q,area:r*r*Math.sin(q)/2,edge:2*r*Math.sin(q/2),tall:r*Math.cos(q/2)}};
 // 1cm の方眼：円の中に全部入るますと、ふちにかかるます
 const grid=(r,s=1)=>{let full=0,part=0;const m=Math.ceil(r/s-1e-9);for(let i=-m;i<m;i++)for(let j=-m;j<m;j++){const c=[[i,j],[i+1,j],[i,j+1],[i+1,j+1]].map(v=>Math.hypot(...v)*s),x=i<0?i+1:i,y=j<0?j+1:j;if(Math.max(...c)<=r+1e-9)full++;else if(Math.hypot(x,y)*s<r-1e-9)part++}return{full,part}};
 return {
 hint:'なぞると回ります。押すと、開いたりとじたりします',colors:['#ff8f6b','#ff5fa8','#9b74ff','#46b4ff','#58ecd0'],glow:.7,still:5.2,
 params:[
  {k:'kind',ja:'立体',type:'pick',opts:[['cyl','円柱'],['pri','角柱']],v:'cyl',main:true},
  {k:'r',ja:'底面の半径',min:1,max:8,v:4,unit:'cm',main:true,nice:[3,7]},
  {k:'h',ja:'高さ',min:1,max:14,v:8,unit:'cm',main:true,nice:[4,12]},
  {k:'n',ja:'分ける数',min:4,max:64,step:2,v:24,main:true,nice:[12,48],if:round},
  {k:'k',ja:'底面の角の数',min:3,max:12,v:6,main:true,if:p=>!round(p)},
  {k:'auto',ja:'ゆっくり開く',type:'toggle',v:true,main:true},
  {k:'open',ja:'開く',min:0,max:100,v:35,unit:'%',main:true,if:p=>!p.auto},
  {k:'layers',ja:'重ねるだん',min:1,max:14,v:8,main:true,nice:[4,12]},
  {k:'gap',ja:'だんのすきま',min:0,max:1,step:.05,v:.3},
  {k:'twist',ja:'ねじり',min:-90,max:90,step:5,v:35,unit:'°',nice:[-60,60]},
  {k:'est',ja:'方眼で見積もる',type:'toggle',v:false,learn:true,fixed:true,if:round},
  {k:'turn',ja:'回る速さ',min:-2,max:2,step:.1,v:.6,nice:[-1.2,1.2]},
 ],
 presets:[
  {ja:'光のケーキ',p:{r:7,h:3,n:16,layers:3,twist:0,gap:.5},colors:['#ffd773','#ff9a76','#ff5d8f','#ffe9b8','#c79bff']},
  {ja:'ねじれたとう',p:{r:3,h:14,n:12,layers:14,twist:90,gap:.2},colors:['#0fd4ff','#2b7bff','#5b5bff','#b6f5ff','#2be0a8']},
  {ja:'開いた円',p:{auto:false,open:100,r:6,h:3,n:40,layers:3,twist:0,gap:.6},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'六角の結晶',p:{kind:'pri',k:6,r:5,h:9,layers:9,twist:0},colors:['#e6d4ff','#66e0ff','#7f8cff','#b48cff','#ff8fd8']},
  {ja:'三角のはしら',p:{kind:'pri',k:3,r:5,h:12,layers:12,twist:60,gap:.4},colors:['#b7f06a','#4be38a','#23c4a7','#5aa9ff','#f6e58d']}],
 create(a){let sp,mesh,lines,key='',u=0,clock=0,hold=0,press=null,man=null;
  const init=()=>{sp=space(a,{fov:34,distance:5.2,yaw:.5,pitch:.5,limit:1.5,min:2,max:10});mesh=new THREE.Mesh(new THREE.BufferGeometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.8,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:1}));lines=new THREE.LineSegments(new THREE.BufferGeometry,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));mesh.frustumCulled=lines.frustumCulled=false;sp.scene.add(mesh,lines)};
  const target=()=>{if(man!==null)return man;return a.p.auto?smooth(.18,.45,fract(clock*.07))*(1-smooth(.68,.95,fract(clock*.07))):a.p.open/100};
  const build=t=>{const p=a.p,N=parts(p),L=p.layers,S=slice({...p,r:a.e.r}),q=S.q,seg=round(p)?Math.max(1,Math.ceil(q/.14)):1,r=a.e.r,h=a.e.h,k=[N,L,seg].join(),nt=N*L*(seg*2+4+seg*2),nl=N*L*(seg*2+4+3);
   if(k!==key){key=k;for(const [m,n] of[[mesh,nt*3],[lines,nl*2]]){m.geometry.dispose();m.geometry=new THREE.BufferGeometry;for(const w of['position','color'])m.geometry.setAttribute(w,new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage))}}
   const P=mesh.geometry.attributes.position.array,C=mesh.geometry.attributes.color.array,Q=lines.geometry.attributes.position.array,D=lines.geometry.attributes.color.array;let i3=0,j3=0;const wide=N*S.edge/2+S.edge/2,K=2/Math.max(mix(2*r,wide,u)*.66,h*(1+a.e.gap*.35)*.95,3.5),cell=h/L,th=cell*(1-a.e.gap*.55),pts=Array.from({length:seg+1},()=>[0,0]);
   const tri=(A,ya,B,yb,E,ye,c)=>{for(const [v,y] of[[A,ya],[B,yb],[E,ye]]){P[i3]=v[0]*K;P[i3+1]=y*K;P[i3+2]=v[1]*K;C[i3]=c[0];C[i3+1]=c[1];C[i3+2]=c[2];i3+=3}},ln=(A,ya,B,yb,c)=>{for(const [v,y] of[[A,ya],[B,yb]]){Q[j3]=v[0]*K;Q[j3+1]=y*K;Q[j3+2]=v[1]*K;D[j3]=c[0];D[j3+1]=c[1];D[j3+2]=c[2];j3+=3}};
   const dim=1,line=clamp(30/N,.45,1),W=[255,255,255];
   for(let l=0;l<L;l++){const f=ease(clamp(u*1.35-.35*l/L)),y0=-h/2+l*cell+(cell-th)/2,y1=y0+th,tw=a.e.twist*PI/180*(l/Math.max(1,L-1)-.5)*(1-f);for(let i=0;i<N;i++){const mid=(i+.5)*q+tw,up=i%2,tx=(i-(N-1)/2)*S.edge/2,ax=mix(0,tx,f),az=mix(0,up?-S.tall/2:S.tall/2,f);let d=(up?PI/2:-PI/2)-mid;d-=Math.round(d/TAU)*TAU;const an=mid+d*f,A=[ax,az];for(let j=0;j<=seg;j++){const z=an+(j/seg-.5)*q;pts[j][0]=ax+Math.cos(z)*r;pts[j][1]=az+Math.sin(z)*r}
     const b=.5+.4*Math.sin(l*.75-t*1.2+i/N*TAU*2),c0=blend(a.c(i/N*.9+l*.03),W,.06),sc=(m)=>c0.map(v=>Math.pow(v/255,2.2)*m*dim),top=sc(.07+.34*b),wall=sc(.03+.17*b),e=c0.map(v=>Math.pow(mix(v,255,.25)/255,2.2)*(.4+.75*b)*line);
     for(let j=0;j<seg;j++){tri(A,y1,pts[j],y1,pts[j+1],y1,top);tri(A,y0,pts[j],y0,pts[j+1],y0,wall);tri(pts[j],y0,pts[j+1],y0,pts[j+1],y1,wall);tri(pts[j],y0,pts[j+1],y1,pts[j],y1,wall);ln(pts[j],y1,pts[j+1],y1,e);ln(pts[j],y0,pts[j+1],y0,e)}
     for(const v of[pts[0],pts[seg]]){tri(A,y0,v,y0,v,y1,wall);tri(A,y0,v,y1,A,y1,wall);ln(A,y1,v,y1,e);ln(v,y0,v,y1,e);ln(A,y0,v,y0,e)}ln(A,y0,A,y1,e)}}
   for(const m of[mesh,lines])for(const w of['position','color'])m.geometry.attributes[w].needsUpdate=true;return K};
  let K=1;
  return {
  replay(){clock=0;man=null},down(x,y,i){sp?.down(x,y,i);press=[x,y]},move(x,y,i){sp?.move(x,y,i);if(press&&Math.hypot(x-press[0],y-press[1])>.05)press=null},up(x,y,i){sp?.up(i);if(press)man=u>.5?0:1;press=null},changed(){man=null},wheel:d=>sp?.wheel(d),
  step(dt){const r=a.real||dt;if(man!==null&&(hold+=r)>7){man=null;hold=0;clock=u>.5?8:0}else if(man===null){hold=0;clock+=dt}const w=target();u+=(w-u)*(a.t<=dt*1.5?1:1-Math.exp(-r*3.5));if(!sp)return;sp.turn(dt*a.p.turn*.14);sp.step(r)},
  draw(g,t){if(!sp)init();K=build(t);if(a.p.est&&round(a.p)){g.globalAlpha=1}sp.render(g)},
  guide(g,label){if(!sp)return;const p=a.p,h=a.e.h*K/2,r=a.e.r*K,S=slice(p),ln=(A,B,w=2)=>{const x=sp.at(...A),y=sp.at(...B);g.lineWidth=w*a.g;g.beginPath();g.moveTo(x[0],x[1]);g.lineTo(y[0],y[1]);g.stroke();return[(x[0]+y[0])/2,(x[1]+y[1])/2]};g.strokeStyle='#fff';
   if(u<.15){let m=ln([0,h,0],[r,h,0]);label('r',m[0],m[1]-.07,`${p.r}\\,\\mathrm{cm}`,{size:.9});const s=[Math.cos(sp.view.yaw)*r,-Math.sin(sp.view.yaw)*r];m=ln([s[0],-h,s[1]],[s[0],h,s[1]]);label('h',m[0]+.12,m[1],`${p.h}\\,\\mathrm{cm}`,{size:.9});if(p.est&&round(p)){g.strokeStyle='rgba(255,255,255,.5)';for(let i=-p.r;i<=p.r;i++){ln([i*K,h,-r],[i*K,h,r],1);ln([-r,h,i*K],[r,h,i*K],1)}}}
   else if(u>.85){const w=parts(p)*S.edge/4*K,z=S.tall*K/2;let m=ln([-w,h,z],[w,h,z]);label('w',m[0],m[1]+.08,round(p)?'\\text{円周の半分}':'\\text{まわりの半分}',{size:.85});m=ln([w,h,-z],[w,h,z]);label('r',m[0]+.09,m[1],round(p)?'\\text{半径}':'\\text{三角形の高さ}',{size:.85})}},
  dispose(){mesh?.geometry.dispose();sp?.dispose()}
 }},
 learn:{
  about:'{円|えん}を細かく分けてならべかえると、長方形に近づきます。分ける{数|かず}を{増|ふ}やしてみましょう。',
  tex(p){const r=p.r,h=p.h;if(!round(p)){const S=slice(p),A=S.area*p.k;return[{note:`{底面|ていめん}は、同じ三角形 ${p.k}こ分（{底辺|ていへん} {約|やく}${num(S.edge)}cm、高さ {約|やく}${num(S.tall)}cm）`,tex:`\\text{底面積}\\fallingdotseq ${num(A,1)}\\ (\\mathrm{cm^2})`},{note:'{角柱|かくちゅう}の{体積|たいせき}＝{底面積|ていめんせき}×高さ',tex:`${num(A,1)}\\times ${h}\\fallingdotseq ${num(+A.toFixed(1)*h,0)}\\ (\\mathrm{cm^3})`}]}
   const A=r*r*PI3,o=[{note:'{円|えん}の{面積|めんせき}＝{半径|はんけい}×{半径|はんけい}×3.14',tex:`${r}\\times ${r}\\times 3.14=${num(A)}\\ (\\mathrm{cm^2})`},{note:'{円柱|えんちゅう}の{体積|たいせき}＝{底面積|ていめんせき}×高さ',tex:`${num(A)}\\times ${h}=${num(A*h)}\\ (\\mathrm{cm^3})`}];if(p.est){const G=grid(r);o.push({note:`1cmの{方眼|ほうがん}で{見積|みつ}もる：中に入る ${G.full}こと、ふちにかかる ${G.part}この半分`,tex:`${G.full}+${G.part}\\div 2=${num(G.full+G.part/2)}\\ (\\mathrm{cm^2})`})}return o},
  table(p){const l=[1,2,3].map(k=>p.r*k);return round(p)?{head:['{半径|はんけい}(cm)','{底面積|ていめんせき}(cm²)',`高さ${p.h}cmの{体積|たいせき}(cm³)`],rows:l.map(r=>[r,num(r*r*PI3),num(r*r*PI3*p.h)])}:{head:['高さ(cm)','{底面積|ていめんせき}(cm²)','{体積|たいせき}(cm³)'],rows:[1,2,3].map(k=>{const A=+(slice(p).area*p.k).toFixed(1);return[p.h*k,num(A,1),num(A*p.h*k,0)]})}},
  ask:['{半径|はんけい}を2倍にすると、{底面積|ていめんせき}と{体積|たいせき}は何倍になりますか。','ならべかえた形の横の長さは、{円周|えんしゅう}のどれだけにあたりますか。','{方眼|ほうがん}の{見積|みつ}もりと、計算した{面積|めんせき}はどのくらいちがいますか。']
 },
 check(){let ok=true,g=true;for(let r=1;r<9;r++){for(let n=4;n<65;n+=2){const p={kind:'cyl',n,r};ok&&=Math.abs(slice(p).area*n-PI*r*r)<1e-9&&Math.abs(slice(p).edge*n/2-PI*r)<1e-9}const G=grid(r);g&&=G.full<PI*r*r&&G.full+G.part>PI*r*r}const c=slice({kind:'pri',k:4,r:2});return[['切れの合計＝円の面積、横の長さ＝円周の半分',ok],['方眼の数で面積をはさめる',g],['正方形の底面',Math.abs(c.area*4-8)<1e-9]]}
}};
