// 相関星雲：1つ1つの星がデータ (x,y)。散らばりと傾向が、星雲の広がりと向きになる
export default ({TAU,PI,clamp,mix,num,css,blend,glow,noise,random,rad})=>{
 const stat=D=>{const n=D.length;if(!n)return{n:0,mx:0,my:0,vx:0,vy:0,cxy:0,sx:0,sy:0,r:NaN};let mx=0,my=0;for(const d of D){mx+=d[0]/n;my+=d[1]/n}let vx=0,vy=0,c=0;for(const d of D){vx+=(d[0]-mx)**2/n;vy+=(d[1]-my)**2/n;c+=(d[0]-mx)*(d[1]-my)/n}const sx=Math.sqrt(vx),sy=Math.sqrt(vy);return{n,mx,my,vx,vy,cxy:c,sx,sy,r:sx*sy>1e-9?clamp(c/sx/sy,-1,1):NaN}};
 // 平均0・標準偏差1・互いに相関0の2組の数を、きっちり作る
 const pair=(R,n)=>{let u=Array.from({length:n},()=>R.normal()),v=Array.from({length:n},()=>R.normal());const std=a=>{const m=a.reduce((s,x)=>s+x,0)/n;a=a.map(x=>x-m);const d=Math.sqrt(a.reduce((s,x)=>s+x*x,0)/n)||1;return a.map(x=>x/d)};u=std(u);v=std(v);const k=u.reduce((s,x,i)=>s+x*v[i],0)/n;v=std(v.map((x,i)=>x-k*u[i]));return[u,v]};
 // 群ごとのデータ。b＝相関係数、sx, sy＝標準偏差
 const cloud=(base,p,m,i)=>{const q=rad(p.dir),o=(i-(m-1)/2)*p.apart,k=Math.sqrt(1-p.r*p.r);return base[0].map((u,j)=>[Math.cos(q)*o+p.sx*u,Math.sin(q)*o+p.sy*(p.r*u+k*base[1][j])])};
 const outs=v=>Array.isArray(v)&&v.length<=60&&v.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))?v.map(q=>q.map(x=>+clamp(x,-10,10).toFixed(2))):undefined;
 return {
 hint:'空いた所を押すと、星（データ）が増えます',colors:['#3aa0ff','#ff6fb5','#ffd28a','#8a6bff','#2de2c5'],glow:.5,still:5,
 params:[
  {k:'r',ja:'相関係数（群の中）',tex:'r',min:-1,max:1,step:.01,v:.72,main:true,nice:[-.95,.95]},
  {k:'sx',ja:'横の散らばり',tex:'s_x',min:.2,max:4,step:.05,v:2.6,main:true,nice:[1,3]},
  {k:'sy',ja:'縦の散らばり',tex:'s_y',min:.2,max:3,step:.05,v:1.7,main:true,nice:[.8,2.2]},
  {k:'n',ja:'1つの群の星の数',min:3,max:400,v:260,main:true,nice:[120,380]},
  {k:'m',ja:'群の数',type:'pick',opts:[['1','1つ'],['2','2つ'],['3','3つ']],v:'1',main:true},
  {k:'apart',ja:'群のはなれ方',min:0,max:6,step:.1,v:3,main:true,if:p=>p.m!=='1',nice:[1.5,4]},
  {k:'dir',ja:'群のならぶ向き',unit:'°',min:-90,max:90,v:40,main:true,if:p=>p.m!=='1'},
  {k:'out',ja:'足した星',type:'data',v:[],clean:outs},
  {k:'gas',ja:'星雲のもや',min:0,max:1,step:.05,v:.6,nice:[.4,.9]},
  {k:'ring',ja:'広がりの輪',type:'toggle',v:true},
  {k:'clear',ja:'足した星を消す',type:'action',main:true,run:a=>a.set('out',[],true)},
 ],
 presets:[
  {ja:'細い流れ',p:{r:-.96,sx:3,sy:1.8,n:380},colors:['#ff8a3c','#ff4d3d','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'まるい銀河',p:{r:0,sx:2,sy:2,n:400},colors:['#cfe4f2','#ffffff','#8fb7ff','#b48cff','#ff8fd8']},
  {ja:'三つの群れ',p:{m:'3',r:-.7,sx:1,sy:1,apart:2.7,dir:38,n:170},colors:['#2de2c5','#ff6fb5','#ffd28a','#8a6bff','#3aa0ff']},
  {ja:'はずれ星',p:{r:.1,sx:.9,sy:.9,n:120,out:[[7.2,-3.6],[7.6,-4],[6.8,-3.9]]},colors:['#0fd4ff','#2b7bff','#ffd98a','#5b5bff','#2be0a8']}],
 create(a){let key='',B=[],hold=null;const U=()=>Math.min(a.w/8.2,a.h/4.9);
  const base=()=>{const p=a.p,k=[p.n,a.seed].join();if(k!==key){key=k;B=[0,1,2].map(i=>pair(a.random('stars'+i),p.n));B.z=Array.from({length:p.n*3},(_,i)=>random(a.seed+'z'+i)())}return B};
  const sets=q=>{const b=base(),m=+a.p.m;return Array.from({length:m},(_,i)=>cloud(b[i],q,m,i))};
  const all=()=>[...sets(a.p).flat(),...a.p.out];
  return {
  facts(){return{all:stat(all()),group:stat(sets(a.p)[0])}},
  handles(){const u=U();return a.p.out.slice(-8).map((q,i,l)=>{const j=a.p.out.length-l.length+i;return{id:'o'+j,x:q[0]*u,y:-q[1]*u,move:(x,y)=>{const o=a.p.out.map(v=>[...v]);if(o[j]){o[j]=[clamp(x,-a.w,a.w)/u,clamp(-y,-a.h,a.h)/u];a.set('out',o)}}}})},
  down(x,y,id){if(a.p.out.length>=60)return;const u=U();hold={id,x,y};a.set('out',[...a.p.out,[x/u,-y/u]])},
  move(x,y,id){if(hold?.id!==id||Math.hypot(x-hold.x,y-hold.y)<.09||a.p.out.length>=60)return;const u=U();hold={id,x,y};a.set('out',[...a.p.out,[x/u,-y/u]])},up(){hold=null},
  draw(g,t){const p=a.p,e={...a.e},u=U(),S=sets({...e,r:clamp(e.r,-1,1)}),z=B.z,W=[255,255,255];g.globalCompositeOperation='lighter';
   S.forEach((D,i)=>{const n=D.length,every=Math.max(1,Math.floor(n/70)),R=.34*Math.min(1,Math.sqrt(e.sx*e.sy)/1.6);
    if(p.gas>0)for(let j=0;j<n;j+=every){const [x,y]=D[j],w=.5+.5*noise(x*.4+t*.09,y*.4,i*3),d=.12*(1-z[j]);glow(blend(a.k(i),a.k(3+(j%2)),w))(g,x*u+Math.sin(t*.17+j)*d,-y*u+Math.cos(t*.13+j*1.7)*d,R*(.7+z[j]*.9),p.gas*(.07+.12*w)*Math.min(1.4,Math.sqrt(e.sx*e.sy)/1.5))}
    D.forEach(([x,y],j)=>{const q=z[i*n+j],tw=.55+.45*Math.sin(t*(.6+q*1.6)+q*40),big=q>.93,c=blend(a.k(i),W,big?.6:.15+.3*q);glow(c)(g,x*u,-y*u,(big?.055:.014+.02*q),.4+.55*tw);if(big&&!a.small){const l=.05*tw;g.strokeStyle=css(W,.5*tw);g.lineWidth=a.l*.7;g.beginPath();g.moveTo(x*u-l,-y*u);g.lineTo(x*u+l,-y*u);g.moveTo(x*u,-y*u-l);g.lineTo(x*u,-y*u+l);g.stroke()}})});
   p.out.forEach(([x,y],j)=>{const w=.8+.2*Math.sin(t*2+j);glow(a.k(2))(g,x*u,-y*u,.13,w);g.strokeStyle=css(blend(a.k(2),W,.5),.8);g.lineWidth=a.l;g.beginPath();g.arc(x*u,-y*u,.035,0,TAU);g.stroke()});
   if(p.ring){const T=[...S.flat(),...p.out],s=stat(T);if(s.r===s.r)for(let k=1;k<=2;k++){const L=70;g.beginPath();for(let i=0;i<=L;i++){const q=i/L*TAU,X=Math.cos(q),Y=s.r*X+Math.sqrt(1-s.r*s.r)*Math.sin(q);const x=(s.mx+s.sx*X*k)*u,y=-(s.my+s.sy*Y*k)*u;i?g.lineTo(x,y):g.moveTo(x,y)}g.setLineDash([.002,.022*k]);g.lineDashOffset=-t*.02*k;g.strokeStyle=css(W,.75/k);g.lineWidth=a.l*2;g.stroke();g.setLineDash([])}}},
  guide(g,label){const u=U(),s=stat(all()),x=s.mx*u,y=-s.my*u;g.strokeStyle='rgba(255,255,255,.7)';g.setLineDash([5*a.g,5*a.g]);g.beginPath();g.moveTo(x,-a.h);g.lineTo(x,a.h);g.moveTo(-a.w,y);g.lineTo(a.w,y);g.stroke();g.setLineDash([]);label('mx',x+.09,a.h*.9,'\\overline{x}');label('my',-a.w*.94,y-.08,'\\overline{y}');g.strokeStyle='#ffd27a';g.lineWidth=3*a.g;g.beginPath();g.moveTo(x,y);g.lineTo(x+s.sx*u,y);g.moveTo(x,y);g.lineTo(x,y-s.sy*u);g.stroke();label('sx',x+s.sx*u+.08,y+.08,'s_x',{color:'#ffd27a'});label('sy',x-.09,y-s.sy*u-.06,'s_y',{color:'#ffd27a'});if(s.r===s.r)label('r',a.w*.74,-a.h*.86,`r\\fallingdotseq ${num(s.r)}`,{size:1.3});for(const [k,X,Y] of[['1',1,1],['2',-1,1],['3',-1,-1],['4',1,-1]]){const lx=clamp(x+X*a.w*.45,-a.w*.9,a.w*.9),ly=clamp(y-Y*a.h*.5,-a.h*.7,a.h*.8);label('q'+k,lx,ly,X*Y>0?'+':'-',{size:2,color:'rgba(255,255,255,.6)'})}}
 }},
 learn:{live:true,
  about:'星1つが、2つの値 $(x,y)$ の組です。$+$ の場所の星は相関係数を大きくし、$-$ の場所の星は小さくします。',
  tex(p,f){const o=[{note:'相関係数',tex:'r=\\dfrac{s_{xy}}{s_x\\,s_y}'}],s=f?.all;if(!s||!s.n)return o;const v=x=>num(x,2);o.push({note:`データの大きさ（足した星もふくむ）`,tex:`n=${s.n}`},{note:'分散と標準偏差',tex:`\\begin{aligned}s_x^2&\\fallingdotseq ${v(s.vx)}&s_x&\\fallingdotseq ${v(s.sx)}\\\\s_y^2&\\fallingdotseq ${v(s.vy)}&s_y&\\fallingdotseq ${v(s.sy)}\\end{aligned}`},{note:'全体の相関係数',tex:s.r===s.r?`r\\fallingdotseq \\dfrac{${v(s.cxy)}}{${v(s.sx)}\\times ${v(s.sy)}}\\fallingdotseq ${v(s.r)}`:'\\text{求められない}'});if(p.m!=='1')o.push({note:'1つの群の中だけで見た相関係数',tex:`r\\fallingdotseq ${v(f.group.r)}`});return o},
  ask:['はなれた所に星を3つ足すと、相関係数はどれだけ変わりますか。','見本「三つの群れ」では、群の中と全体で $r$ の符号が違います。なぜでしょう。','アイスの売り上げと水の事故の数には、正の相関があります。片方がもう片方の原因だと言えますか。'],
  more:()=>[{note:'相関があっても、因果関係（原因と結果）があるとは限りません。気温のように、両方に影響する別の理由が隠れていることがあります。'}]
 },
 check(){const b=pair(random('t'),50),p={r:-.6,sx:2,sy:1.5,dir:0,apart:0},s=stat(cloud(b,p,1,0));return[['指定した相関係数になる',Math.abs(s.r+.6)<1e-9],['指定した標準偏差になる',Math.abs(s.sx-2)<1e-9&&Math.abs(s.sy-1.5)<1e-9],['一直線なら r=1',Math.abs(stat([[0,0],[1,2],[2,4]]).r-1)<1e-9]]}
}};
