// 三角形の光核：頂点がゆれると、重心・外心・内心・垂心がそれぞれの道をえがく。少し前の形も重ねて、光のレースにする
export default ({TAU,PI,clamp,num,deg,css,blend,glow})=>{
 const len=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),add=(...l)=>l.reduce((s,[p,k])=>[s[0]+p[0]*k,s[1]+p[1]*k],[0,0]);
 const foot=(P,A,B)=>{const d=[B[0]-A[0],B[1]-A[1]],k=((P[0]-A[0])*d[0]+(P[1]-A[1])*d[1])/(d[0]**2+d[1]**2);return[A[0]+d[0]*k,A[1]+d[1]*k]};
 const centers=([A,B,C])=>{const a=len(B,C),b=len(C,A),c=len(A,B),s=a+b+c,cr=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]),S=Math.abs(cr)/2,D=2*cr||1e-9,q=v=>v[0]**2+v[1]**2;
  const G=[(A[0]+B[0]+C[0])/3,(A[1]+B[1]+C[1])/3],u=[B[0]-A[0],B[1]-A[1]],v=[C[0]-A[0],C[1]-A[1]],O=[A[0]+(v[1]*q(u)-u[1]*q(v))/D,A[1]+(u[0]*q(v)-v[0]*q(u))/D],I=add([A,a/s],[B,b/s],[C,c/s]),H=[3*G[0]-2*O[0],3*G[1]-2*O[1]];
  const ex=[[-a,b,c],[a,-b,c],[a,b,-c]].map(([x,y,z])=>{const w=x+y+z;return{p:add([A,x/w],[B,y/w],[C,z/w]),r:2*S/w}}),an=(x,y,z)=>Math.acos(clamp((y*y+z*z-x*x)/(2*y*z),-1,1));
  return{a,b,c,S,G,O,I,H,ex,R:len(O,A),r:2*S/s,ang:[an(a,b,c),an(b,c,a),an(c,a,b)]}};
 const tri=v=>Array.isArray(v)&&v.length===3&&v.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))&&centers(v).S>.03?v.map(q=>q.map(n=>+clamp(n,-1.7,1.7).toFixed(3))):undefined;
 const NAME=[['G','重心'],['O','外心'],['I','内心'],['H','垂心']];
 return {
 hint:'3つの頂点をひっぱると、光の核が動きます',colors:['#ffd28a','#3aa0ff','#ff6fb5','#2de2c5','#8a6bff'],glow:.5,still:7,
 params:[
  {k:'G',ja:'重心',tex:'G',type:'toggle',v:true,main:true},{k:'O',ja:'外心と外接円',tex:'O',type:'toggle',v:true,main:true},{k:'I',ja:'内心と内接円',tex:'I',type:'toggle',v:true,main:true},{k:'H',ja:'垂心',tex:'H',type:'toggle',v:true,main:true},
  {k:'E',ja:'傍心と傍接円',type:'toggle',v:false},
  {k:'draw',ja:'作図の線',type:'toggle',v:true,main:true},
  {k:'echo',ja:'重ねる残像の数',min:0,max:80,v:30,main:true,nice:[16,46]},
  {k:'span',ja:'残像の間かく',min:.05,max:1.5,step:.05,v:.5,nice:[.3,.9]},
  {k:'sway',ja:'頂点のゆれ',min:0,max:.5,step:.01,v:.26,main:true,nice:[.12,.4]},
  {k:'tri',ja:'三角形',type:'data',v:[[-.72,.42],[.8,.36],[-.12,-.56]],clean:tri},
 ],
 presets:[
  {ja:'鋭角のレース',p:{tri:[[-.62,.45],[.62,.45],[.05,-.62]],echo:44,sway:.2,span:.4,H:true}},
  {ja:'鈍角の彗星',p:{tri:[[-.75,.1],[.72,.2],[.1,-.18]],echo:34,sway:.14,span:.5},colors:['#ff8a3c','#ff4d3d','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'五つの円',p:{E:true,echo:18,sway:.1,span:.6,draw:false,tri:[[-.26,.2],[.28,.16],[.02,-.26]]},colors:['#ffffff','#7cc8ff','#ff8fd8','#8fb7ff','#ffd98a']},
  {ja:'四つの道',p:{draw:false,echo:60,sway:.42,span:.35,O:true,I:true},colors:['#ffd773','#5aa9ff','#ff9a76','#4be38a','#b48cff']}],
 create(a){let T=0;const off=(i,t)=>{const s=a.e.sway;return[s*Math.sin(t*(.31+i*.11)+i*2.1),s*.8*Math.cos(t*(.27+i*.07)+i*1.3)]};
  const at=t=>{const k=Math.min(1,a.w/1.02),v=a.p.tri.map((p,i)=>{const o=off(i,t);return[(p[0]+o[0])*k,(p[1]+o[1])*k]});return v};
  const ray=(g,p,q,L=6)=>{const d=len(p,q)||1,x=(q[0]-p[0])/d,y=(q[1]-p[1])/d;g.moveTo(p[0]-x*L,p[1]-y*L);g.lineTo(p[0]+x*L,p[1]+y*L)};
  return {
  step(dt){T+=dt},facts(){return{c:centers(at(T)),t:at(T)}},
  handles(){const k=Math.min(1,a.w/1.02);return at(T).map(([x,y],i)=>({id:i,x,y,move:(X,Y)=>{const o=off(i,T),t=a.p.tri.map(v=>[...v]);t[i]=[clamp(X,-a.w*.97,a.w*.97)/k-o[0],clamp(Y,-a.h*.95,a.h*.95)/k-o[1]];if(centers(t).S>.04)a.set('tri',t)}}))},
  draw(g,t){const p=a.p,W=[255,255,255],n=p.echo;g.globalCompositeOperation='lighter';const on=NAME.map(([k])=>p[k]);
   const circ=(c,r,col,al,w)=>{if(r>9||al<.004)return;g.strokeStyle=css(col,al);g.lineWidth=w;g.beginPath();g.arc(c[0],c[1],r,0,TAU);g.stroke()};
   let old=null;for(let j=n;j>=0;j--){const V=at(T-j*a.e.span),c=centers(V),s=1-j/(n+1),al=j?.1+.42*s*s:0;
    if(j){if(p.O)circ(c.O,c.R,a.k(1),al*.75,a.l);if(p.I)circ(c.I,c.r,a.k(2),al*1.2,a.l);if(p.E)c.ex.forEach(e=>circ(e.p,e.r,a.k(4),al*.7,a.l));g.strokeStyle=css(a.k(4),al*.8);g.lineWidth=a.l*.9;g.beginPath();V.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.stroke()}
    NAME.forEach(([k],i)=>{if(!on[i])return;if(old){g.strokeStyle=css(blend(a.k(i),W,.3),.9*s*s+.05);g.lineWidth=a.l*(1+2*s);g.beginPath();g.moveTo(...old[k]);g.lineTo(...c[k]);g.stroke()}if(j%4===0&&j)glow(a.k(i))(g,...c[k],.018+.014*s,s*.7)});old=c}
   const V=at(T),c=old,[A,B,C]=V;
   if(p.draw){const E=[[A,B,C],[B,C,A],[C,A,B]];g.lineWidth=a.l*.9;const set=(i,al)=>{g.strokeStyle=css(a.k(i),al);g.beginPath()};
    if(p.G){set(0,.6);for(const [x,y,z] of E){g.moveTo(...x);g.lineTo((y[0]+z[0])/2,(y[1]+z[1])/2)}g.stroke()}
    if(p.I){set(2,.6);for(const [x] of E){g.moveTo(...x);g.lineTo(...c.I)}g.stroke()}
    if(p.H){set(3,.55);g.setLineDash([.02,.02]);for(const [x,y,z] of E){const f=foot(x,y,z);g.moveTo(...x);g.lineTo(...f);g.moveTo(...x);g.lineTo(...c.H);g.moveTo(...y);g.lineTo(...f)}g.stroke();g.setLineDash([])}
    if(p.O){set(1,.5);for(const [,y,z] of E){const m=[(y[0]+z[0])/2,(y[1]+z[1])/2];if(len(m,c.O)>.01)ray(g,m,c.O,3)}g.stroke()}}
   if(p.O)circ(c.O,c.R,blend(a.k(1),W,.3),.9,a.l*2);if(p.I)circ(c.I,c.r,blend(a.k(2),W,.3),.95,a.l*2);if(p.E)c.ex.forEach(e=>circ(e.p,e.r,blend(a.k(4),W,.3),.7,a.l*1.6));
   g.fillStyle=css(a.k(4),.1);g.strokeStyle=css(W,.95);g.lineWidth=a.l*2.4;g.beginPath();V.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.fill();g.stroke();V.forEach(v=>glow(W)(g,...v,.07,.9));
   NAME.forEach(([k],i)=>{if(on[i]){glow(a.k(i))(g,...c[k],.12+.01*Math.sin(t*2+i),.9);glow(W)(g,...c[k],.032,1)}})},
  guide(g,label){const V=at(T),c=centers(V),p=a.p;['A','B','C'].forEach((n,i)=>{const v=V[i],d=len(v,c.G)||1;label(n,v[0]+(v[0]-c.G[0])/d*.1,v[1]+(v[1]-c.G[1])/d*.1,n,{size:1.2})});NAME.forEach(([k],i)=>{if(p[k]&&Math.abs(c[k][0])<a.w&&Math.abs(c[k][1])<a.h)label('c'+k,c[k][0]+.07*(i%2?1:-1),c[k][1]-.07*(i>1?1:-1),k,{color:css(blend(a.k(i),[255,255,255],.45)),size:1.2})})}
 }},
 learn:{live:true,
  about:'頂点はゆっくりゆれています（「頂点のゆれ」を 0 にすると止まります）。うすい線は、少し前の三角形と円です。',
  tex(p,f){const o=[];if(f?.c){const c=f.c,d=c.ang.map(x=>num(deg(x),1)),m=Math.max(...c.ang)*180/PI;o.push({note:`いまの三角形${Math.abs(m-90)<.5?'（ほぼ直角三角形）':m>90?'（鈍角三角形）':'（鋭角三角形）'}`,tex:`A\\fallingdotseq ${d[0]}^\\circ,\\ B\\fallingdotseq ${d[1]}^\\circ,\\ C\\fallingdotseq ${d[2]}^\\circ`})}
   if(p.G)o.push({note:'重心 G：3本の中線の交点。中線を 2:1 に分けます',tex:'AG:GM=2:1'});if(p.O)o.push({note:'外心 O：3辺の垂直二等分線の交点',tex:'OA=OB=OC=R'});if(p.I)o.push({note:'内心 I：3つの角の二等分線の交点。3辺までの距離が等しい',tex:'S=\\dfrac12 r(a+b+c)'});if(p.H)o.push({note:'垂心 H：3つの頂点から向かいの辺へ下ろした垂線の交点',tex:'AH\\perp BC,\\ BH\\perp CA,\\ CH\\perp AB'});if(p.E)o.push({note:'傍心：1つの内角と、ほかの2つの外角の二等分線の交点',tex:'S=\\dfrac12 r_A(b+c-a)'});
   if(!o.length)o.push({note:'見たい中心を選んでください。'});return o},
  ask:['三角形を鈍角にすると、外へ出る中心はどれですか。いつも中に残る中心はどれですか。','直角三角形にすると、外心と垂心はどこへ行きますか。','4つの中心が1点に集まるのは、どんな三角形ですか。'],
  more:()=>[{note:'正三角形でない時、O・G・H は一直線にならびます（オイラー線）',tex:'OG:GH=1:2'}]
 },
 check(){const t=[[-.7,.4],[.9,.3],[-.1,-.6]],c=centers(t),d=(p,i)=>len(p,foot(p,t[i],t[(i+1)%3])),e=c.ex[0];const dot=(c.H[0]-t[0][0])*(t[2][0]-t[1][0])+(c.H[1]-t[0][1])*(t[2][1]-t[1][1]);return[['外心は3頂点から等距離',t.every(v=>Math.abs(len(v,c.O)-c.R)<1e-9)],['内心は3辺から等距離',[0,1,2].every(i=>Math.abs(d(c.I,i)-c.r)<1e-9)],['垂心は垂線の上',Math.abs(dot)<1e-9],['傍心は3辺から等距離',[0,1,2].every(i=>Math.abs(d(e.p,i)-e.r)<1e-9)]]}
}};
