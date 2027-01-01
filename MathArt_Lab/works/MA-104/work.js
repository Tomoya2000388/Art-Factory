// 勾配の川：2変数関数 f の山と谷を置き、等高線と、それに必ず直交する勾配の流れを描く
export default ({TAU,PI,clamp,num,signed,css,blend,glow,mod})=>{
 const val=(P,w,x,y)=>{let s=0;for(const [a,b,h] of P)s+=h*Math.exp(-((x-a)**2+(y-b)**2)/(w*w));return s};
 const grad=(P,w,x,y)=>{let u=0,v=0;for(const [a,b,h] of P){const e=h*Math.exp(-((x-a)**2+(y-b)**2)/(w*w))*-2/(w*w);u+=e*(x-a);v+=e*(y-b)}return[u,v]};
 const hess=(P,w,x,y)=>{let A=0,B=0,D=0;const k=2/(w*w);for(const [a,b,h] of P){const X=x-a,Y=y-b,e=h*Math.exp(-(X*X+Y*Y)/(w*w));A+=e*(k*k*X*X-k);B+=e*k*k*X*Y;D+=e*(k*k*Y*Y-k)}return[A,B,D]};
 // ニュートン法で ∇f=0 の点を集め、ヘッセ行列で見分ける
 const critical=(P,w,W,H)=>{const o=[];for(let i=0;i<=18;i++)for(let j=0;j<=14;j++){let x=(i/9-1)*W,y=(j/7-1)*H,ok=false;for(let n=0;n<14;n++){const [u,v]=grad(P,w,x,y),[A,B,D]=hess(P,w,x,y),d=A*D-B*B;if(Math.abs(d)<1e-7)break;let p=(D*u-B*v)/d,q=(A*v-B*u)/d;const s=Math.hypot(p,q);if(s>.25){p*=.25/s;q*=.25/s}x-=p;y-=q;if(Math.abs(x)>W*1.3||Math.abs(y)>H*1.3)break;if(s<1e-7){ok=true;break}}
  if(!ok||Math.abs(x)>W||Math.abs(y)>H||Math.abs(val(P,w,x,y))<.01&&Math.hypot(...hess(P,w,x,y))<.05||o.some(q=>Math.hypot(q.x-x,q.y-y)<.02))continue;const [A,B,D]=hess(P,w,x,y),d=A*D-B*B;o.push({x,y,d,tr:A+D,f:val(P,w,x,y),kind:d<0?'鞍点':A+D<0?'極大':'極小'})}return o};
 const clean=v=>Array.isArray(v)&&v.length>=1&&v.length<=9&&v.every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))?v.map(q=>[+clamp(q[0],-2.5,2.5).toFixed(3),+clamp(q[1],-2.5,2.5).toFixed(3),clamp(q[2],-1.5,1.5)||1]):undefined;
 const start=[[-.75,-.25,1],[.15,.35,.8],[.85,-.3,-.9],[-.15,-.7,-.6]];
 return {
 hint:'山や谷をひっぱると、川の流れが変わります',colors:['#2b4bff','#0fd4ff','#2de2c5','#ffd28a','#ff6fb5'],glow:.7,still:5,
 params:[
  {k:'w',ja:'山のすその広さ',min:.25,max:1,step:.01,v:.52,main:true,nice:[.36,.75]},
  {k:'lines',ja:'川の本数',min:40,max:420,step:10,v:240,main:true,nice:[140,340]},
  {k:'levels',ja:'等高線の数',min:0,max:30,v:14,main:true,nice:[6,22]},
  {k:'flow',ja:'流れる速さ',min:-1.5,max:1.5,step:.05,v:.5,main:true,nice:[.2,.9]},
  {k:'tie',ja:'しばりの円（条件つき極値）',type:'toggle',v:false,main:true},
  {k:'r',ja:'円の半径',tex:'r',min:.2,max:1.2,step:.01,v:.65,main:true,if:p=>p.tie},
  {k:'mark',ja:'停留点の光',min:0,max:1,step:.05,v:.8},
  {k:'pts',ja:'山と谷',type:'data',v:start,clean},
  {k:'up',ja:'山を足す',type:'action',main:true,run:a=>{if(a.p.pts.length<9)a.set('pts',[...a.p.pts,[(mod(a.p.pts.length*.618,1)-.5)*1.5,(mod(a.p.pts.length*.38,1)-.5)*1.2,1]],true)}},
  {k:'dn',ja:'谷を足す',type:'action',main:true,run:a=>{if(a.p.pts.length<9)a.set('pts',[...a.p.pts,[(mod(a.p.pts.length*.733,1)-.5)*1.5,(mod(a.p.pts.length*.27,1)-.5)*1.2,-1]],true)}},
  {k:'del',ja:'1つ減らす',type:'action',main:true,run:a=>{if(a.p.pts.length>1)a.set('pts',a.p.pts.slice(0,-1),true)}},
 ],
 presets:[
  {ja:'二つの峰と峠',p:{pts:[[-.6,0,1],[.6,0,1]],w:.5,lines:300,levels:18},colors:['#5b5bff','#2b7bff','#0fd4ff','#b6f5ff','#ffffff']},
  {ja:'五つの花',p:{pts:[0,1,2,3,4].map(i=>[+(Math.cos(i*TAU/5-PI/2)*.62).toFixed(3),+(Math.sin(i*TAU/5-PI/2)*.62).toFixed(3),1]),w:.36,lines:360,levels:16},colors:['#8a6bff','#ff6fb5','#ff9a76','#ffd98a','#fff1c9']},
  {ja:'磁石の地図',p:{pts:[[-.55,0,1],[.55,0,-1]],w:.7,lines:320,levels:20},colors:['#2b7bff','#66e0ff','#ffffff','#ff9a76','#ff4d3d']},
  {ja:'円の上の一番高い所',p:{pts:[[-.6,-.3,1],[.5,.5,.8],[.5,-.5,-.7]],w:.6,tie:true,r:.6,lines:220,levels:22},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#ffffff']}],
 create(a){let key='',S=null,ph=0;const G=()=>a.small?[64,40]:[112,Math.round(112*clamp(a.h/a.w,.5,2))];
  const fit=()=>Math.min(1,a.w/1.15);
  const build=()=>{const P=a.p.pts,w=a.e.w,W=a.w/fit(),H=a.h/fit(),k=[JSON.stringify(P),w.toFixed(3),a.p.lines,a.p.levels,W.toFixed(2),H.toFixed(2)].join();if(k===key)return S;key=k;
   const [nx,ny]=G(),F=[];let lo=9,hi=-9;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const v=val(P,w,(i/nx*2-1)*W,(j/ny*2-1)*H);F.push(v);lo=Math.min(lo,v);hi=Math.max(hi,v)}const at=v=>(v-lo)/((hi-lo)||1);
   // 等高線（格子の中を直線でつなぐ）
   const C=[];for(let l=1;l<=a.p.levels;l++){const s=l/(a.p.levels+1),c=lo+(hi-lo)*s,seg=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const v=[F[j*(nx+1)+i],F[j*(nx+1)+i+1],F[(j+1)*(nx+1)+i+1],F[(j+1)*(nx+1)+i]].map(x=>x-c),e=[];[[0,0,1,0],[1,0,1,1],[1,1,0,1],[0,1,0,0]].forEach((m,q)=>{const p=v[q],r=v[(q+1)%4];if(p<0!==r<0){const u=p/(p-r);e.push([((i+m[0]+(m[2]-m[0])*u)/nx*2-1)*W,((j+m[1]+(m[3]-m[1])*u)/ny*2-1)*H])}});for(let q=0;q+1<e.length;q+=2)seg.push([...e[q],...e[q+1]])}C.push([s,seg])}
   // 勾配の流れ（弧の長さで進む。山へ登る向き）
   const L=[],R=a.random('川');for(let i=0;i<a.p.lines;i++){let x=(R()*2-1)*W,y=(R()*2-1)*H;const go=d=>{const o=[];let X=x,Y=y;for(let n=0;n<46;n++){let [u,v]=grad(P,w,X,Y),m=Math.hypot(u,v);if(m<.02)break;const q=.011*d/m,mx=X+u*q,my=Y+v*q;[u,v]=grad(P,w,mx,my);m=Math.hypot(u,v)||1;X+=u/m*.022*d;Y+=v/m*.022*d;if(Math.abs(X)>W*1.05||Math.abs(Y)>H*1.05)break;o.push([X,Y,at(val(P,w,X,Y))])}return o};const A=go(-1).reverse(),B=go(1),Q=[...A,[x,y,at(val(P,w,x,y))],...B];if(Q.length>6)L.push([Q,R()])}
   return S={C,L,X:critical(P,w,W,H),at,W,H}};
  // しばりの円の上で、f の接線方向の微分が0になる点
  const tied=(P,w,r)=>{const o=[],D=q=>{const [u,v]=grad(P,w,r*Math.cos(q),r*Math.sin(q));return -u*Math.sin(q)+v*Math.cos(q)},n=240;for(let i=0;i<n;i++){let p=i/n*TAU,q=(i+1)/n*TAU,A=D(p),B=D(q);if(A<0===B<0)continue;for(let s=0;s<30;s++){const m=(p+q)/2,M=D(m);if(M<0===A<0)p=m;else q=m}const x=r*Math.cos(p),y=r*Math.sin(p),[u,v]=grad(P,w,x,y);o.push({x,y,max:A>0,lam:(u*x+v*y)/(2*r*r),u,v})}return o};
  return{
  step(dt){ph+=dt*a.p.flow},
  handles(){const k=fit();return a.p.pts.map((q,i)=>({id:i,x:q[0]*k,y:q[1]*k,move(x,y){const P=a.p.pts.map(v=>[...v]);P[i][0]=clamp(x/k,-a.w/k*.97,a.w/k*.97);P[i][1]=clamp(y/k,-a.h/k*.97,a.h/k*.97);a.set('pts',P)}}))},
  draw(g,t){const {C,L,X}=build(),P=a.p.pts;g.globalCompositeOperation='lighter';g.scale(fit(),fit());
   for(const [s,seg] of C){g.beginPath();for(const q of seg){g.moveTo(q[0],q[1]);g.lineTo(q[2],q[3])}g.strokeStyle=css(a.line(s),.3+.28*Math.sin(t*.8-s*9));g.lineWidth=a.l*1.2;g.stroke()}
   g.lineCap='butt';for(const [Q,q0] of L){const n=Q.length;for(let i=2;i<n;i+=2){const f=Math.pow(mod(i/46-ph*.8-q0*3,1),4),c=a.line(Q[i][2]),e=Math.min(1,i/6,(n-i)/6);g.beginPath();g.moveTo(Q[i-2][0],Q[i-2][1]);g.lineTo(Q[i-1][0],Q[i-1][1]);g.lineTo(Q[i][0],Q[i][1]);g.strokeStyle=css(blend(c,[255,255,255],f*.5),(.13+.85*f)*e);g.lineWidth=a.l*(.9+2.2*f);g.stroke()}}
   if(a.e.mark>.01)for(const q of X){const c=a.line(q.kind==='極大'?1:q.kind==='極小'?0:.5),b=a.e.mark*(.8+.2*Math.sin(t*2+q.x*5));glow(c)(g,q.x,q.y,.13,b);g.strokeStyle=css([255,255,255],b*.9);g.lineWidth=a.l*1.5;const z=.026;g.beginPath();if(q.kind==='鞍点'){g.moveTo(q.x-z,q.y-z);g.lineTo(q.x+z,q.y+z);g.moveTo(q.x+z,q.y-z);g.lineTo(q.x-z,q.y+z)}else{const s=q.kind==='極大'?-1:1;g.moveTo(q.x-z,q.y-s*z*.7);g.lineTo(q.x+z,q.y-s*z*.7);g.lineTo(q.x,q.y+s*z);g.closePath()}g.stroke()}
   if(a.p.tie){const r=a.e.r;g.strokeStyle=css([255,255,255],.85);g.lineWidth=a.l*2;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();for(const q of tied(P,a.e.w,r)){glow([255,255,255])(g,q.x,q.y,.12,1);glow(a.line(q.max?1:0))(g,q.x,q.y,.2,.9)}}},
  facts(){const s=build();return{X:s.X,T:a.p.tie?tied(a.p.pts,a.p.w,a.p.r):[]}},
  guide(g,label){const {X}=build(),k=fit();X.slice(0,10).forEach((q,i)=>label('x'+i,q.x*k,q.y*k-.085,q.kind==='鞍点'?'\\text{鞍点}':`\\text{${q.kind}}`,{size:.85}));if(a.p.tie)tied(a.p.pts,a.p.w,a.p.r).forEach((q,i)=>{const z=.16*k/(Math.hypot(q.u,q.v)||1);g.strokeStyle='#ffd27a';g.lineWidth=2*a.g;g.beginPath();g.moveTo(q.x*k,q.y*k);g.lineTo(q.x*k+q.u*z,q.y*k+q.v*z);g.stroke();g.strokeStyle='#fff';g.beginPath();g.moveTo(q.x*k,q.y*k);g.lineTo(q.x*k*1.25,q.y*k*1.25);g.stroke();label('l'+i,q.x*k*1.36,q.y*k*1.36,'\\nabla f=\\lambda\\nabla g',{size:.8,color:'#ffd27a'})})}
 }},
 learn:{live:true,
  about:'細い輪が等高線 $f(x,y)=c$、流れる光が勾配 $\\nabla f$ の道です。2つはどこでも直角に交わります。三角は山頂と谷底、×は鞍点（峠）です。',
  tex(p,f){const n=p.pts.length,c=k=>(f.X||[]).filter(q=>q.kind===k).length,o=[{note:`関数（今は ${n} 個の山と谷の和。高さ $h_i=\\pm1$ ほど）`,tex:`f(x,y)=\\sum_{i=1}^{${n}}h_i\\exp\\!\\left(-\\frac{(x-a_i)^2+(y-b_i)^2}{${num(p.w)}^2}\\right)`},{note:'勾配（いちばん急に増える向き）',tex:`\\nabla f=\\left(\\frac{\\partial f}{\\partial x},\\frac{\\partial f}{\\partial y}\\right)=0\\ \\text{となる点が停留点}`},{note:'ヘッセ行列で見分ける',tex:`H=\\begin{pmatrix}f_{xx}&f_{xy}\\\\f_{xy}&f_{yy}\\end{pmatrix}\\quad\\begin{cases}\\det H>0,\\ f_{xx}<0&\\text{極大}\\\\\\det H>0,\\ f_{xx}>0&\\text{極小}\\\\\\det H<0&\\text{鞍点}\\end{cases}`}];if(f.X)o.push({note:'画面の中の停留点',tex:`\\text{極大}\\ ${c('極大')},\\quad\\text{極小}\\ ${c('極小')},\\quad\\text{鞍点}\\ ${c('鞍点')}`});if(p.tie)o.push({note:`ラグランジュの未定乗数法（$g=x^2+y^2-${num(p.r)}^2=0$ の上の極値）`,tex:`\\nabla f=\\lambda\\nabla g${(f.T||[]).length?`,\\quad\\lambda\\fallingdotseq ${f.T.map(q=>num(q.lam,2)).join(',\\ ')}`:''}`});return o},
  ask:['等高線と流れが直角に交わるのはなぜですか。等高線に沿った曲線 $r(t)$ で $f(r(t))=c$ を微分してみましょう。','同じ高さの山を2つ近づけると、あるところで鞍点と2つの山頂が1つになります。その瞬間、$\\det H$ はいくつですか。','円の上の極値では、等高線と円はどんな位置関係ですか。'],
 },
 check(){const P=start,w=.52,h=1e-5,x=.2,y=-.1,G=grad(P,w,x,y),H=hess(P,w,x,y),two=critical([[-.6,0,1],[.6,0,1]],.5,1.5,1);return[['勾配は差分と同じ',Math.abs((val(P,w,x+h,y)-val(P,w,x-h,y))/(2*h)-G[0])<1e-6&&Math.abs((val(P,w,x,y+h)-val(P,w,x,y-h))/(2*h)-G[1])<1e-6],['ヘッセ行列は勾配の差分と同じ',Math.abs((grad(P,w,x+h,y)[1]-grad(P,w,x-h,y)[1])/(2*h)-H[1])<1e-5],['2つの峰：極大2・鞍点1',two.filter(q=>q.kind==='極大').length===2&&two.filter(q=>q.kind==='鞍点').length===1]]}
}};
