// 立体の変奏：柱・錐・球を、切り口・影・展開図に変えながら照らす
export default ({THREE,space,TAU,PI,clamp,mix,mod,rad,num,css,blend,smooth,glow})=>{
 const N=p=>p.base==='round'?48:p.side;
 const baseArea=p=>p.base==='round'||p.kind==='ball'?PI*p.r*p.r:p.side/2*p.r*p.r*Math.sin(TAU/p.side);
 const rim=p=>p.base==='round'?TAU*p.r:2*p.side*p.r*Math.sin(PI/p.side);
 const slant=p=>p.base==='round'?Math.hypot(p.r,p.h):Math.hypot(p.r*Math.cos(PI/p.side),p.h); // 母線、または側面の三角形の高さ
 const measure=p=>{if(p.kind==='ball')return{V:4/3*PI*p.r**3,S:4*PI*p.r**2};const B=baseArea(p),R=rim(p);return p.kind==='prism'?{B,V:B*p.h,side:R*p.h,S:2*B+R*p.h}:{B,V:B*p.h/3,side:R*slant(p)/2,S:B+R*slant(p)/2}};
 // 底面から割合 q（0〜1）の高さの切り口の大きさ（底面を1とした長さの比）
 const cutScale=(p,q)=>p.kind==='prism'?1:p.kind==='cone'?1-q:Math.sqrt(Math.max(0,1-(2*q-1)**2));
 const rot=(v,o,ax,q)=>{const x=v[0]-o[0],y=v[1]-o[1],z=v[2]-o[2],[a,b,c]=ax,C=Math.cos(q),S=Math.sin(q),d=(a*x+b*y+c*z)*(1-C);return[o[0]+x*C+(b*z-c*y)*S+a*d,o[1]+y*C+(c*x-a*z)*S+b*d,o[2]+z*C+(a*y-b*x)*S+c*d]};
 const unit=(p,q)=>{const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l]};
 // 面の一覧。u＝ひらいた割合（0＝立体、1＝展開図）。どの u でも、面の大きさと形は変わらない
 const faces=(p,u)=>{const n=N(p),R=p.r,h=p.h,f=[];
  if(p.kind==='ball'){const m=22,k=40,P=(i,j)=>{const a=PI*i/m,b=TAU*j/k;return[R*Math.sin(a)*Math.cos(b),R*Math.cos(a),R*Math.sin(a)*Math.sin(b)]};for(let i=0;i<m;i++)for(let j=0;j<k;j++)f.push({t:'side',i:j/k,v:[P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j)]});return f}
  const w=2*R*Math.sin(PI/n),A=TAU/n,ap=R*Math.cos(PI/n);
  if(p.kind==='prism'){ // 側面を1枚の帯としてひろげる。まん中の面は動かない
   const pts=Array(n+1),mid=Math.floor(n/2);pts[mid]=[-w/2,ap];pts[mid+1]=[w/2,ap];const B=A*(1-u);let q=0;for(let i=mid+1;i<n;i++){q+=B;pts[i+1]=[pts[i][0]+w*Math.cos(q),pts[i][1]-w*Math.sin(q)]}q=0;for(let i=mid;i>0;i--){q+=B;pts[i-1]=[pts[i][0]-w*Math.cos(q),pts[i][1]-w*Math.sin(q)]}
   for(let i=0;i<n;i++)f.push({t:'side',i:i/n,v:[[pts[i][0],h/2,pts[i][1]],[pts[i+1][0],h/2,pts[i+1][1]],[pts[i+1][0],-h/2,pts[i+1][1]],[pts[i][0],-h/2,pts[i][1]]]});
   const poly=Array.from({length:n},(_,i)=>{const a=PI/2-PI/n-A*i;return[R*Math.cos(a),R*Math.sin(a)]});for(const s of[1,-1])f.push({t:s>0?'top':'base',v:poly.map(([x,z])=>rot([x,s*h/2,z],[0,s*h/2,ap],[1,0,0],s*u*PI/2))});return f}
  const P=Array.from({length:n},(_,i)=>{const a=PI/2+PI/n-A*(i+.5)+A/2-PI/n;return[R*Math.cos(a),-h/2,R*Math.sin(a)]});
  if(p.base==='round'){ // 円錐：側面はおうぎ形になる
   const l=Math.hypot(R,h),al=Math.asin(R/l),be=mix(al,PI/2,u),full=TAU*Math.sin(al),apex=h/2,tilt=u*PI/2,top=[0,apex,0],lay=v=>rot(v,top,[1,0,0],-(tilt-0)),pt=(s,j)=>{const ph=(j/n-.5)*full/Math.sin(be);return lay([s*Math.sin(be)*Math.sin(ph),apex-s*Math.cos(be),s*Math.sin(be)*Math.cos(ph)])};
   for(let j=0;j<n;j++)f.push({t:'side',i:j/n,v:[top,pt(l,j),pt(l,j+1)]});
   const c=pt(l,n/2),d=unit(top,c),e=[0,-d[2],d[1]],F=(1-u)*(PI/2+al),D=[0,1,2].map(i=>d[i]*Math.cos(F)+e[i]*Math.sin(F)); // 底面は、側面のまん中の下につく
   f.push({t:'base',v:Array.from({length:n},(_,i)=>{const a=TAU*i/n,X=R*Math.sin(a),Y=R-R*Math.cos(a);return[c[0]+X+D[0]*Y,c[1]+D[1]*Y,c[2]+D[2]*Y]})});return f}
  // 角錐：底面のまわりに、側面の三角形をたおす
  const T=[0,h/2,0],full=PI-Math.atan2(h,ap);f.push({t:'base',v:P});for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];f.push({t:'side',i:i/n,v:[rot(T,a,unit(a,b),u*full),a,b]})}return f};
 const clip=(v,y,keep)=>{const o=[];v.forEach((p,i)=>{const q=v[(i+1)%v.length],a=(p[1]-y)*keep,b=(q[1]-y)*keep;if(a>=0)o.push(p);if(a*b<0){const k=a/(a-b);o.push([mix(p[0],q[0],k),y,mix(p[2],q[2],k)])}});return o};
 return {
 hint:'なぞると回り、2本の指やホイールで近づきます',colors:['#2de2c5','#3a8bff','#b45cff','#ff6fa8','#ffd28a'],glow:.7,still:7,
 params:[
  {k:'kind',ja:'立体',type:'pick',opts:[['prism','柱'],['cone','錐'],['ball','球']],v:'cone',main:true},
  {k:'base',ja:'底面',type:'pick',opts:[['many','正多角形'],['round','円']],v:'many',main:true,if:p=>p.kind!=='ball'},
  {k:'side',ja:'底面の角の数',min:3,max:12,v:6,main:true,if:p=>p.kind!=='ball'&&p.base==='many',nice:[3,9]},
  {k:'r',ja:'底面の半径',tex:'r',unit:'cm',min:1,max:5,step:.1,v:3,main:true,nice:[2,4]},
  {k:'h',ja:'高さ',tex:'h',unit:'cm',min:1,max:8,step:.1,v:6,main:true,if:p=>p.kind!=='ball',nice:[3,8]},
  {k:'view',ja:'見せ方',type:'pick',opts:[['cut','切り口'],['shadow','影（投影図）'],['net','展開図']],v:'cut',main:true},
  {k:'cut',ja:'切る高さ（下から）',unit:'%',min:0,max:100,v:46,main:true,if:p=>p.view==='cut'},
  {k:'sweep',ja:'切り口を上下に動かす',type:'toggle',v:true,main:true,if:p=>p.view==='cut'},
  {k:'open',ja:'ひらく割合',unit:'%',min:0,max:100,v:62,main:true,if:p=>p.view==='net'&&p.kind!=='ball',nice:[30,100]},
  {k:'twin',ja:'底面と高さが同じ柱を重ねる',type:'toggle',v:true,learn:true,if:p=>p.kind==='cone'&&p.view!=='net'},
  {k:'rings',ja:'等高線の数',min:0,max:40,v:18},
  {k:'turn',ja:'回る速さ',min:-2,max:2,step:.1,v:.5},
 ],
 presets:[
  {ja:'球をよぎる光',p:{kind:'ball',r:3.6,view:'cut',rings:26},colors:['#0fd4ff','#2b7bff','#7a5cff','#2be0a8','#b6f5ff']},
  {ja:'ほどける円柱',p:{kind:'prism',base:'round',r:1.8,h:5,view:'net',open:55,rings:0},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'星になる角錐',p:{kind:'cone',side:7,r:2.2,h:5,view:'net',open:78},colors:['#ffd773','#ffb347','#ff7a5c','#ff5fa2','#fff1c9']},
  {ja:'三つの影',p:{kind:'prism',side:3,r:2.8,h:5,view:'shadow'},colors:['#ff8fd8','#8a6bff','#3aa0ff','#66e0ff','#ffe0b0']},
  {ja:'円錐のおうぎ',p:{kind:'cone',base:'round',r:2,h:5,view:'net',open:88},colors:['#4be38a','#23c4a7','#5aa9ff','#b7f06a','#f6e58d']}],
 create(a){let was='',sp=null,mesh,ghost,lines,thin,floor,cutAt=.46;const K=.17,geo=()=>new THREE.BufferGeometry;
  const init=()=>{if(sp)return;sp=space(a,{fov:40,distance:3.35,yaw:.55,pitch:.32,min:1.8,max:7});const M=(o={})=>new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,...o});
   mesh=new THREE.Mesh(geo(),M({opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}));ghost=new THREE.Mesh(geo(),M({opacity:.13,depthWrite:false,blending:THREE.AdditiveBlending}));floor=new THREE.Mesh(geo(),M({opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));lines=new THREE.LineSegments(geo(),new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending}));thin=new THREE.LineSegments(geo(),new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}));sp.scene.add(floor,mesh,ghost,lines,thin);for(const m of sp.scene.children)m.frustumCulled=false};
  const area=w=>{let x=0,y=0,z=0;for(let i=1;i<w.length-1;i++){const a=[0,1,2].map(k=>w[i][k]-w[0][k]),b=[0,1,2].map(k=>w[i+1][k]-w[0][k]);x+=a[1]*b[2]-a[2]*b[1];y+=a[2]*b[0]-a[0]*b[2];z+=a[0]*b[1]-a[1]*b[0]}return Math.hypot(x,y,z)/2};
  const lin=c=>c.map(v=>Math.pow(clamp(v/255),2.2));
  const fill=(m,P,C)=>{const G=m.geometry;G.dispose();const n=m.geometry=new THREE.BufferGeometry;n.setAttribute('position',new THREE.Float32BufferAttribute(P,3));n.setAttribute('color',new THREE.Float32BufferAttribute(C,3));m.visible=P.length>0};
  return {
  down:(...v)=>sp?.down(...v),move:(...v)=>sp?.move(...v),up:(x,y,id)=>sp?.up(id),wheel:d=>sp?.wheel(d),
  step(dt,t){init();const net=a.p.view==='net'&&a.p.kind!=='ball',k=net?a.p.kind+a.p.base:'';if(sp&&k!==was){was=k;sp.set(net?{yaw:.3,pitch:k==='conemany'?.95:.14}:{yaw:.55,pitch:.32})}if(sp&&a.p.turn)sp.turn(net?Math.cos(t*.5)*dt*.12*a.p.turn:dt*a.p.turn*.3);sp?.step(a.real||dt)},
  facts(){return{q:cutAt}},
  draw(g,t){init();const p={...a.p,r:a.e.r,h:a.p.kind==='ball'?2*a.e.r:a.e.h},net=p.view==='net'&&p.kind!=='ball',u=net?clamp(a.e.open/100+.0*t):0,F=faces(p,u),cut=p.view==='cut';cutAt=cut?p.sweep?clamp(.5+.46*Math.sin(t*.45+Math.asin(clamp((a.e.cut/100-.5)/.46,-1,1))-.0)):a.e.cut/100:1;const H=p.h,yc=-H/2+H*cutAt,rock=net?u:0;
   // ひらいた時は、展開図の全体が画面に入るように縮める
   let box=0,cy=0;const vs=F.flatMap(f=>f.v);let lo=1e9,hi=-1e9,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const v of vs){lo=Math.min(lo,v[1]);hi=Math.max(hi,v[1]);x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);z0=Math.min(z0,v[2]);z1=Math.max(z1,v[2])}const c=net?[(x0+x1)/2,(lo+hi)/2,(z0+z1)/2]:[0,0,0];box=Math.max(...vs.map(v=>Math.hypot(v[0]-c[0],v[1]-c[1],v[2]-c[2])));const s=1.12/box*(a.w>a.h?1:.95),T=v=>[(v[0]-c[0])*s,(v[1]-c[1])*s,(v[2]-c[2])*s];
   const P=[],C=[],GP=[],GC=[],LP=[],LC=[],TP=[],TC=[],FP=[],FC=[],LG=[[.6,.75,.5],[-.8,.1,.45],[.1,-.5,-.85]].map(v=>unit([0,0,0],v)),pal=[a.k(0),a.k(2),a.k(3)].map(lin),own=[a.k(1),a.k(3),a.k(4)].map(lin);
   const push=(v,al,PP,CC,tone)=>{if(v.length<3)return;const w=v.map(T),n0=(()=>{for(let i=1;i<w.length-1;i++){const a1=[0,1,2].map(k=>w[i][k]-w[0][k]),b1=[0,1,2].map(k=>w[i+1][k]-w[0][k]),x=[a1[1]*b1[2]-a1[2]*b1[1],a1[2]*b1[0]-a1[0]*b1[2],a1[0]*b1[1]-a1[1]*b1[0]],l=Math.hypot(...x);if(l>1e-9)return x.map(q=>q/l)}return[0,1,0]})(),m=w.reduce((s,q)=>[s[0]+q[0]/w.length,s[1]+q[1]/w.length,s[2]+q[2]/w.length],[0,0,0]);let n=n0;if(!net&&n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<0)n=n.map(q=>-q);
     const colr=q=>{const k=[0,0,0];LG.forEach((l,i)=>{const d=net?Math.abs(n[0]*l[0]+n[1]*l[1]+n[2]*l[2]):Math.max(0,n[0]*l[0]+n[1]*l[1]+n[2]*l[2]),e=(net?.035:.012)+Math.pow(d,1.6)*(net?.42:p.kind==='ball'?.2:p.view==='shadow'?.1:.2)*(.72+.35*q[1]);for(let j=0;j<3;j++)k[j]+=pal[i][j]*Math.max(0,e)});return k.map((x,j)=>x*al+tone[j]*al*.05)};const big=p.kind!=='ball'&&(v.length>8||area(w)>.02);if(!big){for(let i=1;i<w.length-1;i++)for(const q of[w[0],w[i],w[i+1]]){PP.push(...q);CC.push(...colr(q).map(x=>x*.55))}return}for(let i=0;i<w.length;i++){const A=w[i],B=w[(i+1)%w.length],i1=A.map((x,k)=>mix(x,m[k],.3)),i2=B.map((x,k)=>mix(x,m[k],.3)),ca=colr(A),cb=colr(B),da=ca.map(x=>x*.36),db=cb.map(x=>x*.36),dm=colr(m).map(x=>x*.13);PP.push(...A,...B,...i2,...A,...i2,...i1,...i1,...i2,...m);CC.push(...ca,...cb,...db,...ca,...db,...da,...da,...db,...dm)}};
   const seg=(A,B,col,al,PP=LP,CC=LC)=>{PP.push(...T(A),...T(B));for(let i=0;i<2;i++)CC.push(...col.map(x=>x*al))};
   const wt=lin(blend(a.k(4),[255,255,255],.35));
   for(const f of F){const tone=f.t==='side'?own[0]:f.t==='top'?own[1]:own[2];if(cut){push(clip(f.v,yc,-1),.85,P,C,tone);push(clip(f.v,yc,1),1,GP,GC,tone)}else push(f.v,p.view==='shadow'?.75:.85,P,C,tone);
     const smoothSide=p.base==='round'||p.kind==='ball';if(p.kind!=='ball')f.v.forEach((v,i)=>{const w=f.v[(i+1)%f.v.length],vertical=smoothSide&&f.t==='side'&&!(p.kind==='prism'?i%2===0:i===1);if(vertical){const e=f.i===0&&i===(p.kind==='prism'?3:0)||f.i>1-1.5/N(p)&&i===(p.kind==='prism'?1:2);if(!(net&&e))return}const up=cut&&(v[1]+w[1])/2>yc;seg(v,w,wt,up?.22:p.view==='shadow'?.5:.6)})}
   // 等高線と切り口
   const shape=q=>{const y=-H/2+H*q,k=cutScale(p,q),n=p.kind==='ball'?64:N(p),off=p.kind==='ball'||p.base==='round'?0:PI/2-PI/n;return Array.from({length:n},(_,i)=>[p.r*k*Math.cos(off+TAU*i/n),y,p.r*k*Math.sin(off+TAU*i/n)])};
   if(!net){for(let i=1;i<=p.rings;i++){const q=i/(p.rings+1),v=shape(q),b=.5+.5*Math.sin(q*14-t*1.6),cc=lin(a.line(q));v.forEach((x,j)=>seg(x,v[(j+1)%v.length],cc,(cut&&q>cutAt?.3:1)*(.15+.75*b*b),TP,TC))}
    if(cut){const v=shape(cutAt),cc=lin(a.k(4));push(v,0,P,C,[0,0,0]);const m=T([0,yc,0]);for(let j=0;j<v.length;j++){const w=T(v[j]),z=T(v[(j+1)%v.length]);P.push(...m.map((x,i)=>i===1?x+.002:x),...w.map((x,i)=>i===1?x+.002:x),...z.map((x,i)=>i===1?x+.002:x));C.push(...cc.map(x=>x*.05),...cc.map(x=>x*.24),...cc.map(x=>x*.24));seg(v[j],v[(j+1)%v.length],[1,1,1],1);for(let k=1;k<5;k++){const e=1+k*.16;seg([v[j][0]*e,yc,v[j][2]*e],[v[(j+1)%v.length][0]*e,yc,v[(j+1)%v.length][2]*e],cc,.42*(1-k/5.5)*(.6+.4*Math.sin(t*2-k)),TP,TC)}}}
    if(p.kind==='cone'&&p.twin){const n=N(p),b=shape(0),ap=b.map(v=>[v[0],H/2,v[2]]),st=n>12?4:1;b.forEach((v,i)=>{seg(ap[i],ap[(i+1)%n],lin(a.k(1)),.6,TP,TC);if(i%st===0)seg(v,ap[i],lin(a.k(1)),.5,TP,TC)})}
    if(p.view==='shadow'){ // 真上・正面・真横から見た形を、床と2つの壁に置く
     const d=box*1.32,all=F.map(f=>f.v),put=(m,col)=>{for(const v of all){const w=v.map(m).map(T);for(let i=1;i<w.length-1;i++)for(const q of[w[0],w[i],w[i+1]]){FP.push(...q);FC.push(...col.map(x=>x*(p.kind==='ball'?.05:.2)))}if(p.kind!=='ball')v.forEach((x,i)=>seg(m(x),m(v[(i+1)%v.length]),col,p.base==='round'?.12:.7))}};put(v=>[v[0],-d,v[2]],lin(a.k(0)));put(v=>[v[0],v[1],-d],lin(a.k(2)));put(v=>[-d,v[1],v[2]],lin(a.k(3)));
     const key=p.kind==='ball'?[]:[...new Map(F.flatMap(f=>f.v).map(v=>[v.map(x=>x.toFixed(2)).join(),v])).values()].filter((_,i)=>N(p)<13||i%6===0);for(const v of key){seg(v,[v[0],-d,v[2]],lin(a.k(0)),.3,TP,TC);seg(v,[v[0],v[1],-d],lin(a.k(2)),.3,TP,TC);seg(v,[-d,v[1],v[2]],lin(a.k(3)),.3,TP,TC)}
     const g0=lin(a.k(1));for(let i=-4;i<=4;i++){const e=d*i/4;seg([e,-d,-d],[e,-d,d],g0,.16,TP,TC);seg([-d,-d,e],[d,-d,e],g0,.16,TP,TC);seg([e,-d,-d],[e,d,-d],g0,.12,TP,TC);seg([-d,e,-d],[d,e,-d],g0,.12,TP,TC);seg([-d,-d,e],[-d,d,e],g0,.12,TP,TC);seg([-d,e,-d],[-d,e,d],g0,.12,TP,TC)}}}
   fill(mesh,P,C);fill(ghost,GP,GC);fill(lines,LP,LC);fill(thin,TP,TC);fill(floor,FP,FC);mesh.material.opacity=1;ghost.material.opacity=.16;
   const near=p.view==='shadow'?1.4:1;sp.view.distance*=near;sp.render(g);sp.view.distance/=near;
   g.globalCompositeOperation='destination-over';const G=g.createRadialGradient(0,.1,0,0,.1,1.5);G.addColorStop(0,css(a.k(2),.2));G.addColorStop(.5,css(a.k(1),.07));G.addColorStop(1,css(a.k(1),0));g.fillStyle=G;g.fillRect(-a.w,-a.h,2*a.w,2*a.h);g.globalCompositeOperation='source-over'},
  guide(g,label){if(!sp||a.p.view==='net')return;const p=a.p,H=p.kind==='ball'?2*p.r:p.h,box=p.kind==='ball'?p.r:p.kind==='prism'?Math.hypot(p.r,H/2):Math.hypot(p.r,H/2),s=1.12/box*(a.w>a.h?1:.95);if(p.view==='shadow')return;const L=(k,v,x)=>{const q=sp.at(...v.map(n=>n*s));label(k,q[0],q[1],x)},ln=(A,B)=>{const u=sp.at(...A.map(n=>n*s)),v=sp.at(...B.map(n=>n*s));g.beginPath();g.moveTo(u[0],u[1]);g.lineTo(v[0],v[1]);g.stroke()};g.strokeStyle='#ffd27a';g.lineWidth=2*a.g;if(p.kind==='ball'){ln([0,0,0],[p.r,0,0]);L('r',[p.r/2,.25,0],`r=${num(p.r)}`)}else{ln([0,-H/2,0],[0,H/2,0]);ln([0,-H/2,0],[p.r,-H/2,0]);L('h',[0,H*.15,0],`h=${num(p.h)}`);L('r',[p.r/2,-H/2-.35,0],`r=${num(p.r)}`)}},
  dispose(){sp?.dispose()}
 }},
 learn:{live:true,
  about:'同じ底面と高さの柱と錐を重ねると、錐の体積は柱の $\\dfrac13$ です。正多角形の「半径」は、中心から角までの長さです。',
  tex(p,f){const m=measure(p),r=num(p.r),h=num(p.h),A=(x,d=1)=>num(x,d),sq=n=>n<0?`(${n})`:n,o=[];
   if(p.kind==='ball')o.push({note:'球の体積',tex:`V=\\dfrac43\\pi r^3=\\dfrac43\\pi\\times ${r}^3\\fallingdotseq ${A(m.V)}\\ \\mathrm{cm^3}`},{note:'球の表面積（球は、平らな展開図にはできません）',tex:`S=4\\pi r^2=4\\pi\\times ${r}^2\\fallingdotseq ${A(m.S)}\\ \\mathrm{cm^2}`});
   else{o.push({note:'底面積',tex:p.base==='round'?`B=\\pi r^2=\\pi\\times ${r}^2\\fallingdotseq ${A(m.B)}\\ \\mathrm{cm^2}`:`B\\fallingdotseq ${A(m.B)}\\ \\mathrm{cm^2}`},{note:p.kind==='prism'?'柱の体積':'錐の体積',tex:`V=${p.kind==='prism'?'':'\\dfrac13'}Bh\\fallingdotseq ${A(m.V)}\\ \\mathrm{cm^3}`},{note:'表面積（底面と側面の和）',tex:`${p.kind==='prism'?'2B':'B'}+(\\text{側面積})\\fallingdotseq ${p.kind==='prism'?A(2*m.B):A(m.B)}+${A(m.side)}\\fallingdotseq ${A(m.S)}\\ \\mathrm{cm^2}`});
    if(p.kind==='cone'&&p.base==='round')o.push({note:'側面のおうぎ形の中心角',tex:`360^\\circ\\times\\dfrac{r}{\\text{母線}}\\fallingdotseq ${num(360*p.r/slant(p),1)}^\\circ`})}
   if(p.view==='cut'&&f?.q!=null){const k=cutScale(p,f.q);o.push({note:`今の切り口（下から ${num(f.q*100,0)}% の高さ）の面積`,tex:`\\text{約 }${num(baseArea(p)*k*k,1)}\\ \\mathrm{cm^2}`})}return o},
  table(p){const q={...p,kind:p.kind==='ball'?'ball':p.kind};if(p.kind==='ball')return{head:['半径','体積','表面積'],rows:[1,2,3,4,5].map(r=>[r,num(measure({...q,r}).V,1),num(measure({...q,r}).S,1)])};return{head:['高さ','柱の体積','錐の体積'],rows:[1,2,4,6,8].map(h=>[h,num(measure({...p,h,kind:'prism'}).V,1),num(measure({...p,h,kind:'cone'}).V,1)])}},
  ask:['「影」にすると、柱・錐・球はそれぞれどんな形に見えますか。上からと横からで比べましょう。','底面と平行に切った切り口は、柱と錐でどうちがいますか。','半径を2倍にすると、球の体積は何倍になりますか。']
 },
 check(){const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);let same=true,vol=true;for(const kind of['prism','cone'])for(const base of['many','round'])for(const u of[.35,1]){const p={kind,base,side:5,r:2,h:3},A=faces(p,0),B=faces(p,u);A.forEach((f,i)=>f.v.forEach((v,j)=>{const k=(j+1)%f.v.length;if(kind==='cone'&&base==='round'&&f.t==='side'&&j===1)return;same&&=Math.abs(len(v,f.v[k])-len(B[i].v[j],B[i].v[k]))<1e-6}))}
  for(const kind of['prism','cone','ball']){const p={kind,base:'round',side:5,r:2,h:3},H=kind==='ball'?4:3;let s=0;for(let i=0;i<4000;i++)s+=PI*4*cutScale(p,(i+.5)/4000)**2*H/4000;vol&&=Math.abs(s-measure(p).V)<1e-3}return[['ひらいても辺の長さが変わらない',same],['切り口を積み重ねると体積になる',vol],['展開図は平ら',[['prism','many'],['cone','many'],['cone','round'],['prism','round']].every(([kind,base])=>{const v=faces({kind,base,side:5,r:2,h:3},1).flatMap(f=>f.v),sp=i=>Math.max(...v.map(x=>x[i]))-Math.min(...v.map(x=>x[i]));return Math.min(sp(0),sp(1),sp(2))<1e-6})]]}
}};
