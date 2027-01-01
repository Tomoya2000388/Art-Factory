// 4次元のガラス：4次元の正多胞体を直交行列で回し、3次元、そして画面へ射影する
export default ({TAU,PI,clamp,num,css,blend,glow,mod,smooth,rad})=>{
 const F=(1+Math.sqrt(5))/2,d2=(a,b)=>a.reduce((s,x,i)=>s+(x-b[i])**2,0),unit=v=>{const r=Math.hypot(...v);return v.map(x=>x/r)},signs=(v,i=0)=>i===v.length?[v]:v[i]===0?signs(v,i+1):[...signs(v,i+1),...signs(v.map((x,j)=>j===i?-x:x),i+1)];
 const perms=(l)=>l.length<2?[l]:l.flatMap((x,i)=>perms([...l.slice(0,i),...l.slice(i+1)]).map(r=>[x,...r]));
 const even=q=>{let s=0;for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(q[i]>q[j])s++;return s%2===0},uniq=l=>{const m=new Map;for(const v of l)m.set(v.map(x=>(Math.round(x*1e5)+0)).join(),v);return[...m.values()]};
 const verts={
  c5:()=>{const s=Math.sqrt(5);return[[1,1,1,-1/s],[1,-1,-1,-1/s],[-1,1,-1,-1/s],[-1,-1,1,-1/s],[0,0,0,4/s]]},
  c8:()=>signs([1,1,1,1]),c16:()=>[0,1,2,3].flatMap(i=>[1,-1].map(s=>[0,0,0,0].map((_,j)=>j===i?s:0))),
  c24:()=>uniq(perms([1,1,0,0]).flatMap(v=>signs(v))),
  c600:()=>uniq([...signs([.5,.5,.5,.5]),...[0,1,2,3].flatMap(i=>[1,-1].map(s=>[0,0,0,0].map((_,j)=>j===i?s:0))),...perms([0,1,2,3]).filter(even).flatMap(q=>signs([F/2,.5,1/(2*F),0]).map(v=>q.map(i=>v[i])))]),
 };
 const memo=new Map,shape=k=>{if(!memo.has(k)){const V=verts[k]().map(unit);let m=9;for(let i=1;i<V.length;i++)m=Math.min(m,d2(V[0],V[i]));const E=[];for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)if(d2(V[i],V[j])<m*1.001)E.push([i,j]);const S=new Set(E.map(e=>e.join())),on=(i,j)=>S.has(i<j?i+','+j:j+','+i),T=[];if(V.length<100)for(const [i,j] of E)for(let q=0;q<V.length;q++){if(k==='c8'){if(q!==j&&on(i,q)&&i<j&&j<q){const r=V.findIndex((_,z)=>z!==i&&on(z,j)&&on(z,q));if(r>=0)T.push([i,j,q,r])}}else if(q>j&&on(i,q)&&on(j,q))T.push([i,j,q])}
  // 正8胞体の面は、いちばん番号の小さい頂点から1回だけ数える
  const F2=k==='c8'?[...new Map(E.flatMap(([i,j])=>E.flatMap(([m,n])=>{if(m<=i||m===j||n===j)return[];if(on(i,m)&&on(j,n)&&!on(i,n))return[[i,j,m,n]];if(on(i,n)&&on(j,m)&&!on(i,m))return[[i,j,n,m]];return[]})).map(q=>[[...q].sort((x,y)=>x-y).join(),q])).values()]:T;memo.set(k,{V,E,F:F2})}return memo.get(k)};
 const info={c5:['正五胞体',5,10,10,5,'\\{3,3,3\\}'],c8:['正八胞体（4次元の立方体）',16,32,24,8,'\\{4,3,3\\}'],c16:['正十六胞体',8,24,32,16,'\\{3,3,4\\}'],c24:['正二十四胞体',24,96,96,24,'\\{3,4,3\\}'],c600:['正六百胞体',120,720,1200,600,'\\{3,3,5\\}']};
 // xw平面で α、yz平面で β だけ回す
 const turn=([x,y,z,w],al,be)=>{const c=Math.cos(al),s=Math.sin(al),C=Math.cos(be),S=Math.sin(be);return[c*x-s*w,C*y-S*z,S*y+C*z,s*x+c*w]};
 return {
 hint:'なぞると、3次元の中で向きが変わります',colors:['#3aa0ff','#2de2c5','#ffffff','#ff6fb5','#8a6bff'],glow:.8,still:4,
 params:[
  {k:'kind',ja:'4次元の図形',type:'pick',opts:[['c5','正5胞体'],['c8','正8胞体'],['c16','正16胞体'],['c24','正24胞体'],['c600','正600胞体']],v:'c8',main:true},
  {k:'proj',ja:'射影のしかた',type:'pick',opts:[['stereo','立体射影（泡）'],['persp','遠近（ガラスの骨組み）']],v:'stereo',main:true},
  {k:'al',ja:'xw平面の回転の速さ',tex:'\\dot\\alpha',min:-1,max:1,step:.01,v:.3,main:true,nice:[-.6,.6]},
  {k:'be',ja:'yz平面の回転の速さ',tex:'\\dot\\beta',min:-1,max:1,step:.01,v:.3,main:true,nice:[-.6,.6]},
  {k:'eye',ja:'4次元の視点の近さ',min:1.15,max:4,step:.05,v:1.6,main:true,nice:[1.3,2.4]},
  {k:'size',ja:'大きさ',min:.2,max:1.6,step:.01,v:.55,nice:[.35,.7]},
  {k:'thick',ja:'線の太さ',min:.3,max:3,step:.1,v:1.2,nice:[.8,2]},
  {k:'echo',ja:'残像の数',min:0,max:8,v:1,nice:[0,5]},
  {k:'mesh',ja:'面に張る糸',min:0,max:8,v:4,main:true,nice:[2,6],if:p=>p.kind!=='c600'},
  {k:'spark',ja:'頂点の光',min:0,max:1.5,step:.05,v:.7},
 ],
 presets:[
  {ja:'立方体の内と外',p:{kind:'c8',proj:'persp',al:.4,be:0,eye:1.6,echo:0,size:1.05,thick:2,mesh:7},colors:['#0fd4ff','#2b7bff','#b6f5ff','#2be0a8','#5b5bff']},
  {ja:'二十四の泡',p:{kind:'c24',al:.25,be:.25,echo:0,size:.42,mesh:2},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#ff5d8f']},
  {ja:'百二十の星',p:{kind:'c600',proj:'persp',al:.15,be:.15,eye:1.5,echo:0,size:1.25,thick:.7,spark:1}},
  {ja:'六百胞体の花',p:{kind:'c600',proj:'stereo',al:.12,be:.12,eye:1.5,echo:0,size:.42,thick:.6,spark:.5},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff']},
  {ja:'いちばん小さな四次元',p:{kind:'c5',proj:'stereo',al:.35,be:-.2,echo:5,size:.42,thick:1.4,mesh:8},colors:['#ffffff','#cfe4f2','#8fb7ff','#b48cff','#ff8fd8']}],
 create(a){let al=.5,be=.3,yaw=.5,pitch=.35,from=null,vy=0,vp=0;
  // 4次元の点（長さ1）→ 3次元 → 画面。戻り値は x,y,大きさ,w
  const put=v=>{const eye=a.e.eye,st=a.p.proj==='stereo',k=st?1/(Math.max(.03,1.02+ (eye-1.15)*.12-v[3])):eye/(eye-v[3]*.95)*.62;let [x,y,z]=[v[0]*k,v[1]*k,v[2]*k];const c=Math.cos(yaw),s=Math.sin(yaw),C=Math.cos(pitch),S=Math.sin(pitch),X=c*x+s*z,Z=-s*x+c*z,Y=C*y-S*Z,Q=S*y+C*Z,D=5,p=D/Math.max(.6,D-Q*.8);return[X*p*a.e.size*Math.min(1,a.w),-Y*p*a.e.size*Math.min(1,a.w),k*p,v[3]]};
  return {
  step(dt){al+=dt*a.p.al;be+=dt*a.p.be;if(!from){yaw+=vy*dt+dt*.05;pitch=clamp(pitch+vp*dt,-1.5,1.5);vy*=Math.exp(-dt*2);vp*=Math.exp(-dt*2)}},
  down(x,y,id){from??={id,x,y};vy=vp=0},move(x,y,id){if(from?.id!==id)return;const p=(x-from.x)*1.8,q=(y-from.y)*1.6;yaw+=p;pitch=clamp(pitch+q,-1.5,1.5);vy=p*8;vp=q*8;from.x=x;from.y=y},up(){from=null},
  draw(g,t){const {V,E,F}=shape(a.p.kind),st=a.p.proj==='stereo',n=E.length,echo=n>300?0:Math.round(a.e.echo),N=st?(n>300?9:24):1,far=Math.hypot(a.w,a.h)*3;g.globalCompositeOperation='lighter';g.lineCap=N>1?'butt':'round';
   const dim=n>300?.55:1;
   for(let h=echo;h>=0;h--){const P=V.map(v=>turn(v,al-h*.09*Math.sign(a.p.al||1),be-h*.09*Math.sign(a.p.be||1))),f=(h?.3*(1-h/(echo+1)):1)*dim;
    for(const [i,j] of E){let o=null;for(let s=0;s<=N;s++){const u=s/N;let v=P[i].map((x,m)=>x+(P[j][m]-x)*u);if(st)v=unit(v);const q=put(v);if(o&&Math.hypot(q[0],q[1])<far&&Math.hypot(o[0],o[1])<far){const w=(q[3]+o[3])/2,c=a.line((w+1)/2),z=clamp((q[2]+o[2])/2,.3,9),b=clamp(.32+.45*(w+1)/2)+.18*Math.sin(t*1.4+w*5);g.beginPath();g.moveTo(o[0],o[1]);g.lineTo(q[0],q[1]);g.strokeStyle=css(c,b*f);g.lineWidth=a.l*a.e.thick*(st?clamp(.5+z*.75,.6,9):.5+z*1.1);g.stroke()}o=q}}
    // 面の中に、向かい合う辺を結ぶ糸を張る
    const M=Math.round(a.e.mesh);if(!h&&M)for(const q of F)for(const [A,B,C,D] of q.length===4?[q,[q[0],q[2],q[1],q[3]]]:[[q[0],q[1],q[0],q[2]],[q[1],q[2],q[1],q[0]],[q[2],q[0],q[2],q[1]]])for(let i=1;i<=M;i++){const u=i/(M+1),m=(x,y)=>P[x].map((z,r)=>z+(P[y][r]-z)*u),X=m(A,B),Y=m(C,D),o=[],n=st?8:1;let w=0;for(let s=0;s<=n;s++){let v=X.map((z,r)=>z+(Y[r]-z)*s/n);if(st)v=unit(v);const z=put(v);o.push(z);w+=z[3]/(n+1)}if(o.some(z=>Math.hypot(z[0],z[1])>far))continue;g.beginPath();o.forEach((z,s)=>s?g.lineTo(z[0],z[1]):g.moveTo(z[0],z[1]));g.strokeStyle=css(a.line((w+1)/2),(.2+.24*(w+1)/2)*(1+.5*Math.sin(t*1.1+u*9+w*4))*(F.length>50?.6:1));g.lineWidth=a.l;g.stroke()}
    if(!h&&a.e.spark>.01)for(const v of P){const q=put(v),c=a.line((q[3]+1)/2);if(Math.hypot(q[0],q[1])<far)glow(c)(g,q[0],q[1],clamp(.035+.03*q[2],.02,.3)*(n>300?.6:1),a.e.spark*dim)}}
  },
  facts:()=>({al:mod(al,TAU),be:mod(be,TAU)}),
  guide(g,label){const o=put([0,0,0,0]),L=.9;['x','y','z','w'].forEach((n,i)=>{const e=[0,0,0,0];e[i]=L;const q=put(turn(e,al,be)),m=Math.hypot(q[0]-o[0],q[1]-o[1])||1,k=Math.min(1,.75/m),X=o[0]+(q[0]-o[0])*k,Y=o[1]+(q[1]-o[1])*k;g.strokeStyle=n==='w'?'#ffd27a':'#fff';g.lineWidth=2*a.g;g.beginPath();g.moveTo(o[0],o[1]);g.lineTo(X,Y);g.stroke();label(n,X*1.08,Y*1.08,n,{color:n==='w'?'#ffd27a':'#fff',size:1.15})})}
 }},
 learn:{live:true,
  about:'4つの座標 $(x,y,z,w)$ をもつ図形を、4次の直交行列で回して見ています。線の色と明るさは、目に見えない4つ目の座標 $w$ です。形がふくらんだり裏返ったりして見えても、辺の長さは1つも変わっていません。',
  tex(p,f){const al=f.al??.5,be=f.be??.3,i=info[p.kind],c=x=>num(Math.cos(x)),s=x=>num(Math.sin(x)),m=x=>num(-Math.sin(x));return[{note:'今の回転（直交行列 $R^{\\mathsf T}R=I,\\ \\det R=1$）',tex:`R=\\begin{pmatrix}${c(al)}&0&0&${m(al)}\\\\0&${c(be)}&${m(be)}&0\\\\0&${s(be)}&${c(be)}&0\\\\${s(al)}&0&0&${c(al)}\\end{pmatrix}`},
   {note:'固有値（2つの平面が、それぞれ回る）',tex:`e^{\\pm i\\alpha},\\ e^{\\pm i\\beta}\\quad(\\alpha\\fallingdotseq ${num(al)},\\ \\beta\\fallingdotseq ${num(be)})`},
   {note:p.proj==='stereo'?'立体射影（3次元球面 → 空間）':'4次元の遠近法',tex:p.proj==='stereo'?`(x,y,z,w)\\mapsto\\dfrac{(x,y,z)}{1-w}`:`(x,y,z,w)\\mapsto\\dfrac{e}{e-w}(x,y,z),\\quad e=${num(p.eye)}`},
   {note:`${i[0]}　シュレーフリ記号 $${i[5]}$`,tex:`V-E+F-C=${i[1]}-${i[2]}+${i[3]}-${i[4]}=0`}]},
  table:()=>({head:['図形','頂点','辺','面','胞'],rows:Object.values(info).map(i=>[i[0],...i.slice(1,5)])}),
  ask:['2つの回転の速さを同じにすると、止まったままの点はありますか。$R$ の固有値1の固有ベクトルを考えてみましょう。','$V-E+F-C$ がいつも 0 になるのを、表の5つで確かめてください。3次元の多面体の $V-E+F=2$ と何が違うでしょう。','一方の回転を止めると、4次元の中で動かない部分は何次元になりますか。'],
 },
 check(){const R=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]].map(v=>turn(v,.7,1.9)),dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0);return[...Object.entries(info).map(([k,i])=>[i[0]+'の頂点と辺',shape(k).V.length===i[1]&&shape(k).E.length===i[2]&&i[1]-i[2]+i[3]-i[4]===0&&(k==='c600'||shape(k).F.length===i[3])]),['直交行列',R.every((u,i)=>R.every((v,j)=>Math.abs(dot(u,v)-(i===j))<1e-12))]]}
}};
