// 互除法の織物：a×b の長方形から、入る中でいちばん大きい正方形を切り取ることをくり返す。最後の正方形の1辺が最大公約数
export default ({TAU,PI,clamp,ease,mod,num,gcd,css,blend,glow})=>{
 // 切り取った正方形の一覧と、割り算の記録。turn＝切り取る側を毎回変えて、うずまきにする
 const cut=(a,b,turn)=>{const sq=[],st=[];let x=0,y=0,w=a,h=b,k=0,side=0;while(w>0&&h>0){const wide=w>=h,s=wide?h:w,q=Math.floor((wide?w:h)/s),r=(wide?w:h)-q*s;st.push([wide?w:h,s,q,r]);const far=turn&&side>1;for(let i=0;i<q;i++){if(wide){sq.push([far?x+w-s:x,y,s,k,side%4]);if(!far)x+=s;w-=s}else{sq.push([x,far?y+h-s:y,s,k,side%4]);if(!far)y+=s;h-=s}}k++;side=(side+1)%4}return{sq,st}};
 return {
 hint:'右下の角をひっぱると、布の大きさが変わります',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ff9a76','#ffd28a'],glow:.6,still:7,
 params:[
  {k:'a',ja:'横の長さ',tex:'a',min:1,max:240,v:144,main:true,nice:[60,240]},
  {k:'b',ja:'縦の長さ',tex:'b',min:1,max:240,v:89,main:true,nice:[40,160]},
  {k:'art',ja:'布の模様',type:'pick',opts:[['arc','弧'],['nest','重ね四角'],['leaf','葉'],['star','星']],v:'arc',main:true},
  {k:'turn',ja:'うずまき順に切る',type:'toggle',v:true,main:true},
  {k:'tone',ja:'色の決め方',type:'pick',opts:[['step','割り算の回'],['size','大きさ'],['each','1まいずつ']],v:'step',main:true},
  {k:'rep',ja:'くり返して布にする',type:'pick',opts:[['1','1まい'],['2','2×2'],['4','4×4']],v:'1',main:true},
  {k:'line',ja:'糸の本数',min:1,max:32,v:20,nice:[8,26]},
  {k:'pace',ja:'切る速さ',min:.2,max:4,step:.1,v:1},
 ],
 presets:[
  {ja:'割り切れる市松',p:{a:160,b:100,art:'star',tone:'each'},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f','#c79bff']},
  {ja:'鏡のキルト',p:{a:97,b:60,rep:'2',art:'leaf',line:14},colors:['#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff','#2de2c5']},
  {ja:'貝の布',p:{a:89,b:55,rep:'4',art:'arc',line:12},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff','#8a6bff']},
  {ja:'互いに素',p:{a:121,b:75,art:'nest',line:16},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#a05cff','#7a5cff']}],
 create(a){let key='',D=null,born=0;
  const build=()=>{const k=[a.p.a,a.p.b,a.p.turn].join();if(k!==key){const first=!key;key=k;D=cut(a.p.a,a.p.b,a.p.turn);if(!first)born=Math.min(born,.0)+(hold?9:0)}return D};let hold=false;
  const fit=()=>{const r=+a.p.rep,U=Math.min(a.w*1.84/a.p.a,a.h*1.76/a.p.b);return{r,U:U/r}};
  const motif=(g,s,side,c,al,flow)=>{const p=a.p,W=[255,255,255],n=Math.max(1,Math.min(p.line,Math.floor(s/(a.l*2.6))));g.lineWidth=a.l*1.5;const col=i=>css(blend(c,W,.05+.55*(.5+.5*Math.sin(flow-i*.7))),al*(.3+.7*(.5+.5*Math.sin(flow-i*.7))));
   if(p.art==='arc'){g.save();g.translate(s/2,s/2);g.rotate(side*PI/2);g.translate(-s/2,-s/2);for(let i=1;i<=n;i++){g.strokeStyle=col(i);g.beginPath();g.arc(s,s,s*i/n,PI,PI*1.5);g.stroke()}g.restore()}
   else if(p.art==='nest'){for(let i=1;i<=n;i++){const z=s*(1-(i-.35)/n)/2;if(z<=0)continue;g.strokeStyle=col(i);g.save();g.translate(s/2,s/2);if(i%2)g.rotate(PI/4);const e=i%2?z*.74:z;g.strokeRect(-e,-e,2*e,2*e);g.restore()}}
   else if(p.art==='leaf'){for(let i=0;i<=n;i++){const f=i/n;g.strokeStyle=col(i);g.beginPath();if(side%2){g.moveTo(s,0);g.quadraticCurveTo(s*f*f,s*f*f,0,s)}else{g.moveTo(0,0);g.quadraticCurveTo(s*(1-f*f)+0,s*f*f,s,s)}g.stroke();g.beginPath();if(side%2){g.moveTo(s,0);g.quadraticCurveTo(s-s*f*f*.0,s*(1-f*f)*0+s*(1-f)*1,0,s)}else{g.moveTo(0,0);g.quadraticCurveTo(s*f*f*.5,s*(1-f*f*.5),s,s)}g.stroke()}}
   else for(let i=0;i<n*4;i++){const q=i/(n*4)*TAU,m=1/Math.max(Math.abs(Math.cos(q)),Math.abs(Math.sin(q)));g.strokeStyle=col(i%n);g.beginPath();g.moveTo(s/2,s/2);g.lineTo(s/2+Math.cos(q)*m*s*.46,s/2+Math.sin(q)*m*s*.46);g.stroke()}};
  return {
  step(dt){build();born+=dt*a.p.pace},replay(){born=0},
  handles(){if(a.p.rep!=='1')return[];const {U}=fit();return[{id:'c',x:a.p.a*U/2,y:a.p.b*U/2,move:(x,y)=>{hold=true;const w=Math.max(.04,x),h=Math.max(.04,y),k=Math.min(a.w*.92/w,a.h*.88/h),m=Math.max(a.p.a,a.p.b),z=m/Math.max(w,h);a.set('a',clamp(Math.round(w*z),1,240));a.set('b',clamp(Math.round(h*z),1,240));build();hold=false}}]},
  down(x,y){born=0},
  draw(g,t){const {sq,st}=build(),p=a.p,{r,U}=fit(),n=sq.length,last=st.length-1,rate=Math.max(2.2,n/5),W=[255,255,255],wd=p.a*U,ht=p.b*U;g.globalCompositeOperation='lighter';
   for(let J=0;J<r;J++)for(let I=0;I<r;I++){g.save();g.translate((I-(r-1)/2)*wd,(J-(r-1)/2)*ht);g.scale(I%2?-1:1,J%2?-1:1);g.translate(-wd/2,-ht/2);
    sq.forEach(([x,y,s,k,side],i)=>{const on=ease(clamp(born*rate-i));if(on<=0)return;const S=s*U,X=x*U,Y=y*U,c=p.tone==='step'?a.k(k):p.tone==='size'?a.line(clamp(Math.log(s/st[last][1])/Math.log(Math.max(1.01,st[0][1]/st[last][1])))):a.c(i*.137),fl=t*1.1-(X+Y)*2.2,pu=.5+.5*Math.sin(fl*.7+k);
     g.save();g.translate(X+S/2,Y+S/2);g.scale(.6+.4*on,.6+.4*on);g.translate(-S/2,-S/2);const d=Math.min(S*.04,a.l*2.4);const G=g.createLinearGradient(0,0,S,S);G.addColorStop(0,css(c,on*(.3+.22*pu)));G.addColorStop(1,css(c,on*.05));g.fillStyle=G;g.fillRect(d,d,S-2*d,S-2*d);g.strokeStyle=css(blend(c,W,.4),on*.75);g.lineWidth=a.l*1.1;g.strokeRect(d,d,S-2*d,S-2*d);if(S>a.l*6){g.beginPath();g.rect(d,d,S-2*d,S-2*d);g.clip();motif(g,S,side,c,on,fl)}g.restore();
     const f=1-Math.abs(born*rate-i-.6)*1.2;if(f>0&&n<120)glow(blend(c,W,.5))(g,X+S/2,Y+S/2,S*.7,f*.6)});
    g.restore()}
   if(r===1){g.strokeStyle=css(W,.6);g.lineWidth=a.l*1.4;g.strokeRect(-wd/2,-ht/2,wd,ht)}},
  guide(g,label){const {sq}=build(),{r,U}=fit();if(r>1)return;const x0=-a.p.a*U/2,y0=-a.p.b*U/2;label('a',0,y0-.05,`${a.p.a}`);label('b',x0-.06,0,`${a.p.b}`);const seen=new Set;sq.forEach(([x,y,s,k])=>{if(seen.has(k)||s*U<.09)return;seen.add(k);const X=x0+(x+s/2)*U,Y=y0+(y+s/2)*U;g.fillStyle='rgba(0,0,0,.7)';g.beginPath();g.arc(X,Y,Math.min(17*a.g,s*U*.45),0,TAU);g.fill();label('s'+k,X,Y,`${s}`,{size:clamp(s*U*4,.6,1.3)})})}
 }},
 learn:{
  about:'数字は、正方形の1辺の長さです。「何まい切り取れるか」が割り算の商、「残りの幅」が余りです。',
  tex(p){const {st}=cut(p.a,p.b,false),g=gcd(p.a,p.b),big=Math.max(p.a,p.b),sm=Math.min(p.a,p.b);return[{note:'ユークリッドの互除法',tex:`\\begin{aligned}${st.map(([x,y,q,r])=>`${x}&=${y}\\times ${q}+${r}`).join('\\\\')}\\end{aligned}`},{note:'余りが 0 になった時の割る数が、最大公約数',tex:`\\gcd(${big},\\,${sm})=${g}`},{note:g===1?'互いに素：いちばん小さい正方形は 1×1':'もとの長方形は、この大きさの正方形でぴったり敷きつめられます',tex:`${p.a}\\div ${g}=${p.a/g},\\quad ${p.b}\\div ${g}=${p.b/g}`}]},
  table:p=>{const {st}=cut(p.a,p.b,false);return{head:['回','割られる数','割る数','まい数（商）','余り'],rows:st.map((s,i)=>[i+1,...s])}},
  ask:['144 と 89 のような、となり合うフィボナッチ数では、1回に何まいずつ切れますか。','最大公約数が大きい2つの数を選ぶと、布の模様はどう変わりますか。','タイルや布のくり返しで、最大公約数が役に立つのはどんな時でしょう。']
 },
 check(){const v=[];for(const [a,b] of[[144,89],[160,100],[7,7],[240,1],[60,97]]){const d=cut(a,b,true),area=d.sq.reduce((s,q)=>s+q[2]**2,0),l=d.st.at(-1);v.push([`最大公約数 ${a},${b}`,l[1]===gcd(a,b)&&l[3]===0],[`面積の合計 ${a},${b}`,area===a*b],[`はみ出さない ${a},${b}`,d.sq.every(([x,y,s])=>x>=0&&y>=0&&x+s<=a&&y+s<=b)])}const o=cut(144,89,true).sq;let hit=false;o.forEach((p,i)=>o.slice(i+1).forEach(q=>{if(p[0]<q[0]+q[2]&&q[0]<p[0]+p[2]&&p[1]<q[1]+q[2]&&q[1]<p[1]+p[2])hit=true}));v.push(['重ならない',!hit]);return v}
}};
