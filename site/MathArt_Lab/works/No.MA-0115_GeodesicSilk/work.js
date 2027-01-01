// 測地線の絹：曲面 F(x,y,z)=0 の上を、曲がらずに進む光（測地線）を、運動方程式を解いて描く。色は通った所のガウス曲率
export default ({TAU,PI,clamp,num,css,blend,glow,mod})=>{
 // 3Dの点を画面へ写す小さなカメラ。なぞると回り、2本の指やホイールで近づく
 const camera=(a,{yaw=.5,pitch=.35,auto=.08,far=5}={})=>{const ids=new Map;let vy=0,vp=0,zoom=1,pinch=0;const o={
  step(dt){if(!ids.size){yaw+=(vy+auto)*dt;pitch=clamp(pitch+vp*dt,-1.5,1.5);vy*=Math.exp(-dt*2.2);vp*=Math.exp(-dt*2.2)}},
  down(x,y,id){ids.set(id,[x,y]);vy=vp=0;pinch=0},
  move(x,y,id){const q=ids.get(id);if(!q)return;const p=(x-q[0])*1.7,r=(y-q[1])*1.5;ids.set(id,[x,y]);if(ids.size>1){const [u,v]=[...ids.values()],d=Math.hypot(u[0]-v[0],u[1]-v[1]);if(pinch)zoom=clamp(zoom*d/pinch,.4,4);pinch=d;return}yaw+=p;pitch=clamp(pitch+r,-1.5,1.5);vy=p*7;vp=r*7},
  up(id){ids.delete(id);pinch=0},wheel(d){zoom=clamp(zoom*Math.exp(-d*.001),.4,4)},
  // 戻り値：画面の x, y、遠近の倍率、手前ほど大きい奥行き
  put([x,y,z],size=1){const c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(pitch),S=Math.sin(pitch),X=c*x+s*z,Z=c*z-s*x,Y=C*y-S*Z,Q=S*y+C*Z,k=far/Math.max(.4,far-Q)*zoom*size*Math.min(1,a.w);return[X*k,-Y*k,k,Q]}};return o};
 const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const r=Math.hypot(...v)||1;return v.map(x=>x/r)};
 // 曲面：F・始点・外へ出たかの判定。y が上
 const SF={
  sphere:{f:(x,y,z)=>x*x+y*y+z*z-.64,s:[0,.25,.76],chi:2,tex:'x^2+y^2+z^2=R^2'},
  egg:{f:(x,y,z,k)=>x*x/.95+y*y/(.3+.5*k)+z*z/.45-.8,s:[.2,.2,.5],chi:2,tex:'\\dfrac{x^2}{a^2}+\\dfrac{y^2}{b^2}+\\dfrac{z^2}{c^2}=1'},
  torus:{f:(x,y,z,k)=>{const q=Math.sqrt(x*x+z*z+1e-12)-.68,r=.18+.24*k;return q*q+y*y-r*r},s:[0,0,1],chi:0,tex:'(\\sqrt{x^2+z^2}-R)^2+y^2=r^2'},
  hyper:{f:(x,y,z,k)=>x*x+z*z-y*y*(.6+k)-.12,s:[0,0,.35],cut:p=>Math.abs(p[1])>.95,tex:'x^2+z^2-c^2y^2=a^2'},
  saddle:{f:(x,y,z,k)=>y-(.35+.9*k)*(x*x-z*z),s:[0,0,0],cut:p=>Math.hypot(p[0],p[2])>1,tex:'y=c\\,(x^2-z^2)'},
  wave:{f:(x,y,z,k)=>y-(.06+.2*k)*Math.sin(4.2*x)*Math.sin(4.2*z),s:[0,0,0],cut:p=>Math.max(Math.abs(p[0]),Math.abs(p[2]))>1.1,tex:'y=A\\sin kx\\,\\sin kz'},
 };
 const grad=(F,p,k)=>{const h=1e-4;return[0,1,2].map(i=>{const a=[...p],b=[...p];a[i]+=h;b[i]-=h;return(F(...a,k)-F(...b,k))/(2*h)})};
 const hess=(F,p,k)=>{const h=1e-3,H=[[],[],[]],f0=F(...p,k);for(let i=0;i<3;i++)for(let j=i;j<3;j++){if(i===j){const a=[...p],b=[...p];a[i]+=h;b[i]-=h;H[i][i]=(F(...a,k)+F(...b,k)-2*f0)/(h*h)}else{const g=(s,t)=>{const a=[...p];a[i]+=s*h;a[j]+=t*h;return F(...a,k)};H[i][j]=H[j][i]=(g(1,1)-g(1,-1)-g(-1,1)+g(-1,-1))/(4*h*h)}}return H};
 // ガウス曲率：K = ∇Fᵀ adj(H) ∇F / |∇F|⁴
 const curv=(g,H)=>{const A=(i,j)=>{const r=[0,1,2].filter(x=>x!==i),c=[0,1,2].filter(x=>x!==j);return((i+j)%2?-1:1)*(H[r[0]][c[0]]*H[r[1]][c[1]]-H[r[0]][c[1]]*H[r[1]][c[0]])};let s=0;for(let i=0;i<3;i++)for(let j=0;j<3;j++)s+=g[i]*A(j,i)*g[j];return s/dot(g,g)**2};
 const snap=(F,p,k)=>{for(let i=0;i<8;i++){const g=grad(F,p,k),f=F(...p,k),n=dot(g,g)||1;if(Math.abs(f)<1e-12)break;p=p.map((x,j)=>x-f*g[j]/n)}return p};
 // 1本の測地線。加速度は曲面に垂直：x'' = -(vᵀHv)/|∇F|² ∇F
 const ray=(S,k,p,v,L,n)=>{const F=S.f,h=L/n,acc=(p,v)=>{const g=grad(F,p,k),H=hess(F,p,k),q=dot(v,H.map(r=>dot(r,v)))/(dot(g,g)||1);return[g.map(x=>-x*q),g,H]},o=[];for(let i=0;i<=n;i++){const [a,g,H]=acc(p,v);o.push([p[0],p[1],p[2],curv(g,H),...unit(g)]);if(S.cut?.(p))break;const pm=p.map((x,j)=>x+v[j]*h/2),vm=v.map((x,j)=>x+a[j]*h/2),[am]=acc(pm,vm);p=snap(F,p.map((x,j)=>x+vm[j]*h),k);v=v.map((x,j)=>x+am[j]*h);const G=unit(grad(F,p,k)),d=dot(v,G);v=unit(v.map((x,j)=>x-d*G[j]))}return o};
 const clean=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&Math.hypot(...v)<3?v.map(x=>+x.toFixed(4)):undefined;
 return {
 hint:'曲面をおすと、そこから光が走り出します',colors:['#2b7bff','#2de2c5','#ffffff','#ffb84a','#ff4f7a'],glow:.75,still:5,
 params:[
  {k:'surf',ja:'曲面',type:'pick',opts:[['torus','ドーナツ'],['sphere','球'],['egg','たまご'],['hyper','くびれ'],['saddle','鞍'],['wave','波']],v:'torus',main:true},
  {k:'k',ja:'曲がり具合',min:0,max:1,step:.01,v:.6,main:true,nice:[.2,.9],if:p=>p.surf!=='sphere'},
  {k:'mode',ja:'光の出し方',type:'pick',opts:[['fan','1点から扇に'],['beam','平行に']],v:'fan',main:true},
  {k:'n',ja:'光の本数',min:6,max:110,step:2,v:64,main:true,nice:[36,90]},
  {k:'dir',ja:'光の向き',unit:'°',min:0,max:360,v:30,main:true},
  {k:'open',ja:'扇の広さ・帯の幅',min:.02,max:1,step:.01,v:1,main:true,nice:[.1,1]},
  {k:'len',ja:'進む長さ',min:.5,max:14,step:.1,v:5,main:true,nice:[3,8]},
  {k:'pace',ja:'光が進む速さ',min:0,max:2,step:.05,v:.6,nice:[.3,1]},
  {k:'thick',ja:'線の太さ',min:.4,max:3,step:.1,v:1.1},
  {k:'from',ja:'始まりの点',type:'data',v:[0,0,0],clean},
 ],
 presets:[
  {ja:'球：反対側で、また1点に集まる',p:{surf:'sphere',mode:'fan',n:96,len:2.5,open:1},colors:['#8a6bff','#3aa0ff','#ffffff','#ffd28a','#ff6fb5']},
  {ja:'鞍の上では離れていく',p:{surf:'saddle',mode:'beam',n:90,open:.9,dir:45,len:3.4,k:.7},colors:['#0fd4ff','#2b7bff','#b6f5ff','#2be0a8','#5b5bff']},
  {ja:'波間のレンズ',p:{surf:'wave',mode:'fan',n:96,len:2.6,k:.7},colors:['#2be0a8','#0fd4ff','#ffffff','#ff8fd8','#8a6bff']},
  {ja:'ドーナツに巻く一本の糸',p:{surf:'torus',mode:'fan',n:6,open:.02,dir:33,len:14,k:.7,thick:1.8},colors:['#ffb347','#ffd773','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'たまごの網',p:{surf:'egg',mode:'fan',n:80,len:4.2,k:.4},colors:['#23c4a7','#4be38a','#ffffff','#f6e58d','#ffb347']}],
 create(a){const cam=camera(a,{yaw:.5,pitch:.5,auto:.14});let key='',L=[],hit=[],ph=0,press=null,T=null;
  const build=()=>{const p=a.p,k=a.e.k,key2=[p.surf,k.toFixed(3),p.mode,p.n,a.e.dir.toFixed(1),a.e.open.toFixed(3),a.e.len.toFixed(2),p.from.join()].join();if(key2===key)return;key=key2;const S=SF[p.surf],s=snap(S.f,Math.hypot(...p.from)<1e-6?[...S.s]:[...p.from],k),g=unit(grad(S.f,s,k)),e1=unit(cross(Math.abs(g[1])<.9?[0,1,0]:[1,0,0],g)),e2=cross(g,e1),q0=a.e.dir*PI/180,n=p.n,N=Math.round(clamp(a.e.len*26,24,a.small?150:220)),U=q=>e1.map((x,i)=>x*Math.cos(q)+e2[i]*Math.sin(q));T={s,g,u:U(q0)};L=[];
    for(let i=0;i<n;i++){if(p.mode==='fan'){const w=a.e.open,q=q0+(w>.995?i/n*TAU:((i+.5)/n-.5)*w*TAU);L.push(ray(S,k,s,U(q),a.e.len,N))}
     else{const d=((i+.5)/n-.5)*a.e.open*1.6,side=U(q0+PI/2*Math.sign(d||1)),w=ray(S,k,s,side,Math.abs(d)+1e-4,8),o=w.at(-1),b=w.at(-2)||o,P=o.slice(0,3),G=o.slice(4,7),t=unit(P.map((x,j)=>x-b[j])),v=cross(t,G).map(x=>x*Math.sign(d||1)),f=dot(v,U(q0))<0?-1:1;const V=v.map(x=>x*f);L.push(ray(S,k,P,V,a.e.len/2,N>>1).map(x=>x));L.push(ray(S,k,P,V.map(x=>-x),a.e.len/2,N>>1))}}};
  const sz=()=>({torus:.86,sphere:1.05,egg:.95,hyper:.85,saddle:1.05,wave:1})[a.p.surf];
  return{
  step(dt){cam.step(dt);ph+=dt*a.p.pace},
  down(x,y,id){cam.down(x,y,id);press=[x,y]},move(x,y,id){cam.move(x,y,id);if(press&&Math.hypot(x-press[0],y-press[1])>.03)press=null},
  up(x,y,id){cam.up(id);if(press){let b=null,d=.16;for(const q of hit){const e=Math.hypot(q[0]-press[0],q[1]-press[1])-q[2]*.02;if(e<d){d=e;b=q}}if(b)a.set('from',b[3].map(x=>+x.toFixed(4)),true);press=null}},wheel:d=>cam.wheel(d),
  draw(g,t){build();const Z=sz();hit=[];g.globalCompositeOperation='lighter';g.lineCap='butt';const many=clamp(Math.sqrt(64/L.length),.6,1.3);
   L.forEach((R,i)=>{let o=null;const hd=mod(ph*.35+(a.p.mode==='beam'?0:0),1.25);for(let s=0;s<R.length;s+=2){const P=R[s],q=cam.put(P,Z);if(o){const nz=cam.put([P[4],P[5],P[6]],1),z=clamp(.5+q[3]*.55),K=P[3],c=a.line(.5+.5*Math.tanh(K*.55)),u=s/Math.max(40,R.length),f=Math.exp(-Math.abs(hd-u)*16)+.35*Math.exp(-clamp(hd-u,0,9)*5)*(u<hd?1:0);g.beginPath();g.moveTo(o[0],o[1]);g.lineTo(q[0],q[1]);g.strokeStyle=css(blend(c,[255,255,255],clamp(f*.5)),((SF[a.p.surf].cut?.34:.14)+.8*z*z)*many+f*.5);g.lineWidth=a.l*a.e.thick*(.6+.9*z+f*.6);g.stroke()}o=q;if(s%8===0&&q[3]>-.1)hit.push([q[0],q[1],q[3],[P[0],P[1],P[2]]])}if(a.p.mode==='beam'||i%2===0){const s=Math.min(R.length-1,Math.floor(hd*Math.max(40,R.length)));if(hd<1&&s<R.length-1){const q=cam.put(R[s],Z);glow([255,255,255])(g,q[0],q[1],.03,clamp(.5+q[3]*.5))}}});
   if(T&&a.p.mode==='fan'){const q=cam.put(T.s,Z);glow([255,255,255])(g,q[0],q[1],.12,.9)}},
  facts(){build();const S=SF[a.p.surf],g=grad(S.f,T.s,a.p.k);return{K:curv(g,hess(S.f,T.s,a.p.k))}},
  guide(g,label){build();const Z=sz(),p=T.s,s=cam.put(p,Z),ar=(v,l,c,n)=>{const q=cam.put(p.map((x,i)=>x+v[i]*l),Z);g.strokeStyle=c;g.lineWidth=2.2*a.g;g.beginPath();g.moveTo(s[0],s[1]);g.lineTo(q[0],q[1]);g.stroke();label(n,q[0],q[1]-.05,n,{color:c})};ar(T.g,.4,'#ffd27a','\\boldsymbol n');ar(T.u,.4,'#ffffff','\\boldsymbol v')}
 }},
 learn:{live:true,
  about:'曲面の上だけを、右にも左にもハンドルを切らずに進む道が測地線です。色はその場所のガウス曲率 $K$ で、暖かい色は $K>0$（ふくらんだ所）、冷たい色は $K<0$（鞍のような所）、白は $K=0$ です。',
  tex(p,f){const S=SF[p.surf],o=[{note:'曲面',tex:S.tex},{note:'測地線の方程式（加速度が曲面に垂直、つまり曲面に沿った加速度が0）',tex:'\\nabla_{\\dot\\gamma}\\dot\\gamma=0\\iff\\ddot u^k+\\sum_{i,j}\\Gamma^k_{ij}\\dot u^i\\dot u^j=0'},{note:'ガウス曲率（2つの主曲率の積）',tex:`K=\\kappa_1\\kappa_2=\\dfrac{LN-M^2}{EG-F^2}${f.K!=null?`,\\quad K(\\text{始まりの点})\\fallingdotseq ${num(f.K)}`:''}`},{note:'となりの測地線とのへだたり $J$（ヤコビの方程式）',tex:"J''+KJ=0\\quad\\begin{cases}K>0&\\text{集まる}\\\\K<0&\\text{離れる}\\end{cases}"}];if(S.chi!=null)o.push({note:'ガウス・ボンネの定理（曲率の合計は、曲げ方によらない）',tex:`\\iint_S K\\,dA=2\\pi\\chi(S)=${S.chi?'4\\pi':'0'}`});return o},
  ask:['球の上の光は、どれも反対側の1点に集まります。集まるまでの長さは、半径の何倍ですか。','ドーナツの外側と内側では、光の集まり方がどう違いますか。$K$ の符号と見くらべてください。','紙を円柱に丸めても、まっすぐな線は測地線のままです。紙を球にぴったりはれないのは、どの定理から分かりますか。'],
 },
 check(){const S=SF.sphere,s=snap(S.f,[0,.25,.76],0),g=unit(grad(S.f,s,0)),e=unit(cross([0,1,0],g)),e2=cross(g,e),R=ray(S,0,s,e,.8*PI,400).at(-1),Q=ray(S,0,s,unit(e.map((x,i)=>x+e2[i])),.8*PI,400).at(-1),T=SF.torus,k=.6,r=.18+.24*k,K=curv(grad(T.f,[0,0,.68+r],k),hess(T.f,[0,0,.68+r],k)),K2=curv(grad(T.f,[0,0,.68-r],k),hess(T.f,[0,0,.68-r],k));
  // クレローの関係：回転面の測地線では r·sin(角) が一定
  const P=ray(T,k,[0,0,.68+r],unit([1,.5,0]),4,1200),cl=i=>{const a=P[i],b=P[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),m=[(a[0]+b[0])/2,0,(a[2]+b[2])/2];return(m[2]*(b[0]-a[0])-m[0]*(b[2]-a[2]))/d};
  return[['球の測地線は反対側の点に着く',Math.hypot(R[0]+s[0],R[1]+s[1],R[2]+s[2])<2e-3&&Math.hypot(Q[0]+s[0],Q[1]+s[1],Q[2]+s[2])<2e-3],['球の曲率は 1/R²',Math.abs(R[3]-1/.64)<1e-3],['トーラスの曲率',Math.abs(K-1/(r*(.68+r)))<1e-2&&Math.abs(K2+1/(r*(.68-r)))<1e-2],['クレローの関係',[300,600,1000].every(i=>Math.abs(cl(i)-cl(0))<5e-3)]]}
}};
