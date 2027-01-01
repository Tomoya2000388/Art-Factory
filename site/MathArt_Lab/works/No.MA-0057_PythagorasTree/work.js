// 三平方の光樹：直角三角形の3辺に正方形をつけ、できた2つの正方形の上に、また同じ形の三角形をのせていく
export default ({TAU,PI,clamp,mix,mod,rad,num,css,blend,glow,line})=>{
 const sides=p=>({a:p.c*Math.sin(rad(p.A)),b:p.c*Math.cos(rad(p.A)),c:p.c}); // c＝斜辺。角Aの向かいの辺が a
 // 正方形を段ごとに [左下x, 左下y, 向き, 1辺] で並べる。th(d)＝d段目の三角形の左の角
 const tree=(depth,th)=>{const L=[[[-.5,0,0,1]]];for(let d=0;d<depth;d++){const A=th(d),C=Math.cos(A),S=Math.sin(A),o=[];for(const [x,y,q,s] of L[d]){const ux=Math.cos(q),uy=Math.sin(q),X=x+uy*s,Y=y-ux*s,l=s*C,r=s*S,q1=q-A,PX=X+Math.cos(q1)*l,PY=Y+Math.sin(q1)*l;o.push([X,Y,q1,l],[PX,PY,q1+PI/2,r])}L.push(o)}return L};
 const corners=([x,y,q,s])=>{const u=Math.cos(q)*s,v=Math.sin(q)*s;return[[x,y],[x+u,y+v],[x+u+v,y+v-u],[x+v,y-u]]};
 return {
 hint:'三角形の頂点をひっぱると、枝の分かれ方が変わります',colors:['#8a6bff','#4a8bff','#2de2c5','#ffd28a','#ff7fb5'],glow:.6,still:6,
 params:[
  {k:'A',ja:'角 A',tex:'\\angle A',unit:'°',min:12,max:78,step:.5,v:52,main:true,nice:[30,62]},
  {k:'depth',ja:'くり返しの段数',min:1,max:12,v:10,main:true,nice:[8,12]},
  {k:'c',ja:'いちばん下の辺 c',tex:'c',unit:'cm',min:2,max:20,step:.5,v:10,learn:true,fixed:true},
  {k:'swap',ja:'1段ごとに左右を入れかえる',type:'toggle',v:false,main:true},
  {k:'look',ja:'正方形の光',type:'pick',opts:[['glass','ガラス'],['line','線だけ'],['leaf','葉のかがやき']],v:'glass',main:true},
  {k:'wind',ja:'風',min:0,max:2,step:.05,v:.7,main:true},
  {k:'tri',ja:'三角形も光らせる',type:'toggle',v:true},
  {k:'fall',ja:'舞う光',min:0,max:120,v:46},
 ],
 presets:[
  {ja:'左右対称の樹冠',p:{A:45,depth:11},colors:['#ff5fa2','#ff7a5c','#ffb347','#ffd773','#fff1c9']},
  {ja:'シダの巻き',p:{A:26,depth:12,look:'line'},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#5aa9ff']},
  {ja:'三対四対五',p:{A:36.5,depth:9,look:'glass',swap:true},colors:['#0fd4ff','#2b7bff','#5b5bff','#b48cff','#ff8fd8']},
  {ja:'しげる冬木',p:{A:58,depth:12,swap:true,look:'leaf'},colors:['#7f98aa','#9db9cc','#cfe4f2','#ffffff','#b48cff']}],
 create(a){let grow=0,box=null,key='';const rd=a.random('fall'),M=Array.from({length:120},()=>[rd(),rd(),rd(),rd()]);
  const th=t=>d=>rad(a.p.swap&&d%2?90-a.e.A:a.e.A)+(t==null?0:a.e.wind*.022*Math.sin(t*.8+d*.65)*Math.min(1,d*.4+.2));
  const fit=()=>{const k=[a.e.A.toFixed(2),a.p.depth,a.p.swap,a.w.toFixed(2),a.h].join();if(k!==key){key=k;let x0=9,x1=-9,y0=9,y1=-9;for(const l of tree(Math.min(a.p.depth,8),th()))for(const s of l)for(const [x,y] of corners(s)){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}const s=Math.min(a.w*1.86/(x1-x0),a.h*1.8/(y1-y0));const n={s,x:-(x0+x1)/2*s,y:-(y0+y1)/2*s};box=box&&!a.small?{s:mix(box.s,n.s,.3),x:mix(box.x,n.x,.3),y:mix(box.y,n.y,.3)}:n;if(Math.abs(box.s-n.s)>.001)key=''}return box};
  return {
  replay(){grow=0},step(dt){grow+=dt},resize(){box=null;key=''},
  handles(){const f=fit(),A=rad(a.p.A),x=-.5+Math.cos(A)**2,y=-1-Math.cos(A)*Math.sin(A);return[{id:'C',x:x*f.s+f.x,y:y*f.s+f.y,move:(X,Y)=>{const u=(X-f.x)/f.s,v=-1-(Y-f.y)/f.s;a.set('A',clamp(Math.atan2(Math.max(v,.02),u+.5)*180/PI,12,78))}}]},
  draw(g,t){const p=a.p,f=fit(),D=a.small?Math.min(p.depth,10):p.depth,L=tree(D,th(t)),show=grow*3.2;g.globalCompositeOperation='lighter';
   const gr=g.createRadialGradient(f.x,f.y,0,f.x,f.y,.9);gr.addColorStop(0,css(a.k(0),.3));gr.addColorStop(1,css(a.k(0),0));g.fillStyle=gr;g.fillRect(-a.w,-a.h,2*a.w,2*a.h);
   g.save();g.translate(f.x,f.y);g.scale(f.s,f.s);const w=1/f.s;
   L.forEach((l,d)=>{const k=clamp(show-d);if(k<=0)return;const c=a.line(d/Math.max(1,D)),hi=blend(c,[255,255,255],.45),b=.5+.5*Math.sin(d*.9-t*1.8),path=z=>{g.beginPath();for(const s of l){const q=corners(s),m=[(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2];q.forEach((v,i)=>{const X=mix(m[0],v[0],z),Y=mix(m[1],v[1],z);i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath()}};
    if(p.look!=='line'){path(.96*k);g.fillStyle=css(c,(p.look==='leaf'?.1:.17)*(d>7?.6:1)+.08*b);g.fill()}
    path(.96*k);g.strokeStyle=css(blend(hi,c,clamp((d-4)/3)),((d>8?.42:d>6?.55:.75)+.15*b));g.lineWidth=a.l*w*(d>8?.8:1.2);g.stroke();
    if(d<8)for(let i=1;i<(d<4?5:3);i++){path((1-i*.2)*k);g.strokeStyle=css(c,.42-.06*i);g.lineWidth=a.l*w*.8;g.stroke()}
    if(p.tri&&d<L.length-1&&show>d+1){g.beginPath();const A=th(t)(d);for(const s of l){const q=corners(s),n=s[3],q1=s[2]-A;g.moveTo(...q[3]);g.lineTo(q[3][0]+Math.cos(q1)*n*Math.cos(A),q[3][1]+Math.sin(q1)*n*Math.cos(A));g.lineTo(...q[2]);g.closePath()}g.fillStyle=css(a.k(3),.2+.16*b);g.fill()}});g.restore();
   // 枝先の光
   const last=L.at(-1);if(show>D){const n=last.length,st=Math.max(1,Math.floor(n/(p.look==='leaf'?640:220))),q=clamp(show-D);for(let i=0;i<n;i+=st){const s=last[i],m=corners(s),x=(m[0][0]+m[2][0])/2*f.s+f.x,y=(m[0][1]+m[2][1])/2*f.s+f.y,b=.5+.5*Math.sin(t*2+i*1.7);glow(i%3?a.k(4):a.k(3))(g,x,y,clamp(s[3]*f.s*1.3,.014,.05)*(p.look==='leaf'?1.5:1),q*(.16+.4*b)*(p.look==='leaf'?1:.8))}}
   for(let i=0;i<p.fall;i++){const [u,v,s,z]=M[i],k=mod(v+t*(.02+.03*s),1),x=(u*2-1)*a.w+Math.sin(t*.6+z*9)*.08,y=-a.h+k*2*a.h;glow(a.k(z<.5?4:3))(g,x,y,.008+.014*z,Math.sin(k*PI)*.65)}},
  guide(g,label){const f=fit(),at=(x,y)=>[x*f.s+f.x,y*f.s+f.y],A=rad(a.p.A),P=at(-.5,-1),Q=at(.5,-1),R=at(-.5+Math.cos(A)**2,-1-Math.cos(A)*Math.sin(A)),S=sides(a.p),T=tree(1,th()),mid=s=>{const c=corners(s);return at((c[0][0]+c[2][0])/2,(c[0][1]+c[2][1])/2)};g.strokeStyle='#ffd27a';g.lineWidth=2.5*a.g;g.fillStyle='rgba(0,0,0,.5)';for(const s of[T[0][0],...T[1]]){g.beginPath();corners(s).forEach((v,i)=>i?g.lineTo(...at(...v)):g.moveTo(...at(...v)));g.closePath();g.fill();g.stroke()}g.beginPath();g.moveTo(...P);g.lineTo(...Q);g.lineTo(...R);g.closePath();g.stroke();label('c',...mid(T[0][0]),`c^2=${num(S.c**2)}`,{color:'#ffd27a',size:1.05});label('b',...mid(T[1][0]),'b^2',{color:'#ffd27a',size:1.05});label('a',...mid(T[1][1]),'a^2',{color:'#ffd27a',size:1.05});label('A',P[0]-.06,P[1]-.02,'A')}
 }},
 learn:{
  about:'下の正方形の面積は、上の2つの正方形の面積の和と等しくなります。これを1段ごとにくり返しているので、どの段でも、正方形の面積の合計は同じです。',
  tex(p){const S=sides(p),e=x=>num(x,2);return[{note:'三平方の定理（$c$ が斜辺）',tex:'a^2+b^2=c^2'},{note:'今の三角形の辺（cm、およその値）',tex:`a\\fallingdotseq ${e(S.a)},\\quad b\\fallingdotseq ${e(S.b)},\\quad c=${e(S.c)}`},{note:'正方形の面積（およその値）',tex:`${num(S.a**2,1)}+${num(S.b**2,1)}\\fallingdotseq ${num(S.c**2,1)}`}]},
  table(p){const S=sides(p);return{head:['段','正方形の数','面積の合計（cm²）','いちばん小さい1辺（cm）'],rows:Array.from({length:Math.min(p.depth,8)+1},(_,d)=>[d,2**d,num(S.c**2),num(S.c*Math.pow(Math.min(S.a,S.b)/S.c,d),3)])}},
  ask:['角 A を $45^\\circ$ にすると、左右の正方形の面積はどうなりますか。','角 A を変えても、2つの正方形の面積の和が変わらないことを確かめましょう。','辺の比が $3:4:5$ の三角形で、$a^2+b^2=c^2$ を計算しましょう。'],
  more:()=>[{note:'同じ形をくり返してできる図形を、フラクタルといいます。実際の木では重なる所が出るので、見えている面積の合計とはちがいます',tex:'c^2=a^2+b^2=(a_1^2+b_1^2)+(a_2^2+b_2^2)=\\cdots'}]
 },
 check(){const L=tree(6,()=>rad(37)),A=L.map(l=>l.reduce((s,v)=>s+v[3]**2,0));const [p,q]=tree(1,()=>rad(37))[1],c=corners(tree(0,()=>0)[0][0]),r=corners(q);return[['どの段でも面積の合計は同じ',A.every(v=>Math.abs(v-1)<1e-9)],['正方形が三角形の辺にぴったりつく',Math.abs(r[1][0]-c[2][0])<1e-9&&Math.abs(r[1][1]-c[2][1])<1e-9&&Math.abs(corners(p)[1][0]-r[0][0])<1e-9]]}
}};
