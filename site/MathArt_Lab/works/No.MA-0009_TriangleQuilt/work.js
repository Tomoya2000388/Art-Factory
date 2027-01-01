// 三角のパッチワーク：正方形・長方形・直角三角形の紙だけで、すき間なく布をつくる
export default ({TAU,PI,clamp,mix,mod,css,blend,noise,ease,glow})=>{
 // 1ますの紙の分け方。点は左上(0,0)〜右下(1,1)
 const A=[0,0],B=[1,0],C=[1,1],D=[0,1],M=[.5,.5],h=.5;
 const CUT=[[[A,B,C,D]],[[A,B,[1,h],[0,h]],[[0,h],[1,h],C,D]],[[A,[h,0],[h,1],D],[[h,0],B,C,[h,1]]],[[A,B,D],[B,C,D]],[[A,B,C],[A,C,D]],[[A,B,M],[B,C,M],[C,D,M],[D,A,M]],[[A,[h,0],[0,h]],[[h,0],B,[1,h]],[[1,h],C,[h,1]],[[h,1],D,[0,h]],[[h,0],[1,h],[h,1],[0,h]]]];
 const cutName=['正方形','よこの長方形','たての長方形','三角形／','三角形＼','三角形4まい','四すみの三角形'];
 const area=q=>{let s=0;q.forEach((p,i)=>{const n=q[(i+1)%q.length];s+=p[0]*n[1]-n[0]*p[1]});return Math.abs(s/2)};
 const right=q=>q.map((p,i)=>{const l=q[mod(i-1,q.length)],n=q[(i+1)%q.length];return Math.abs((l[0]-p[0])*(n[0]-p[0])+(l[1]-p[1])*(n[1]-p[1]))<1e-9});
 const kind=q=>q.length===3?'t':Math.abs(Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])-Math.hypot(q[1][0]-q[2][0],q[1][1]-q[2][1]))<1e-9?'s':'r';
 const sets={star:[[0,3,4,0],[3,5,5,4],[4,5,5,3],[0,4,3,0]],mill:[[3,4,3,4],[4,3,4,3],[3,4,3,4],[4,3,4,3]],mix:[[6,1,3,2],[2,5,0,4],[3,0,6,1],[1,4,2,5]],box:[[0,1,2,0],[2,6,6,1],[1,6,6,2],[0,2,1,0]],dia:[[3,4,3,4],[4,0,0,3],[3,0,0,4],[4,3,4,3]]};
 const flat=k=>sets[k].flat().map((t,i)=>[t,(i+(i>>2))%3]);
 const clean=v=>Array.isArray(v)&&v.length===16&&v.every(q=>Array.isArray(q)&&q.length===2&&Number.isInteger(q[0])&&q[0]>=0&&q[0]<CUT.length&&Number.isInteger(q[1])&&q[1]>=0&&q[1]<6)?v.map(q=>[...q]):undefined;
 const cells=p=>p.own.a===p.pat&&p.own.l||flat(p.pat);
 return {
 hint:'ますをおすと、紙の分け方がかわります',colors:['#ff6b6b','#ffd166','#2ec4b6','#5a6bff','#f7f1e3','#b26bff'],glow:.35,still:5,
 params:[
  {k:'pat',ja:'もよう',type:'pick',opts:[['star','星'],['mill','風車'],['dia','ひし形'],['mix','まぜこぜ'],['box','まど']],v:'star',main:true},
  {k:'back',ja:'もようを はじめにもどす',type:'action',main:true,run:a=>a.set('own',{a:'',l:null},true)},
  {k:'size',ja:'ぬののくり返し',min:1,max:5,v:3,main:true,nice:[2,4]},
  {k:'way',ja:'ならべ方',type:'pick',opts:[['same','そのまま'],['flip','うらがえし'],['turn','回す']],v:'same',main:true},
  {k:'tool',ja:'おした時',type:'pick',opts:[['cut','分け方をかえる'],['paint','色をぬる'],['turn','紙を回す']],v:'cut',main:true,fixed:true},
  {k:'brush',ja:'ぬる色',type:'pick',opts:[[0,'1'],[1,'2'],[2,'3'],[3,'4'],[4,'5'],[5,'6']],v:0,main:true,if:p=>p.tool==='paint'},
  {k:'fold',ja:'紙のめくれ',min:0,max:1,step:.05,v:.45,main:true,nice:[.2,.8]},
  {k:'cloth',ja:'ぬい目',min:0,max:1,step:.05,v:.6},
  {k:'drift',ja:'ぬのの動き',min:0,max:1,step:.05,v:.3},
  {k:'own',ja:'直した紙',type:'data',v:{a:'',l:null},clean:v=>{if(v?.l==null)return{a:'',l:null};const l=clean(v.l);return l&&sets[v.a]?{a:v.a,l}:undefined}},
 ],
 presets:[
  {ja:'風車のぬの',p:{pat:'mill',way:'same',size:3},colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a','#eafcff']},
  {ja:'ひし形の海',p:{pat:'dia',way:'flip',size:3},colors:['#0f7bff','#26c6da','#b2f0ff','#5b5bff','#ffffff','#2be0a8']},
  {ja:'まぜこぜコラージュ',p:{pat:'mix',way:'turn',size:2},colors:['#ff8a3c','#ffd98a','#ff5fa2','#7a5cff','#fff3e0','#35c9b0']},
  {ja:'光る窓',p:{pat:'box',way:'turn',size:3,fold:.8},colors:['#ffd773','#e08b3a','#6b4bd8','#2b3f9a','#fff1c9','#ff7a5c']},
  {ja:'大きな一まい',p:{pat:'star',size:1,fold:.3},colors:['#ff5d8f','#ffc2d4','#8a6bff','#3aa0ff','#fff6fa','#ffd166']}],
 create(a){const waves=[],flips=new Map;let off=0,down=null;
  const grid=()=>{const n=4*a.p.size,s=2*Math.min(a.w,a.h)/n*(a.p.size===1?.92:1);return{n,s,cx:Math.ceil(a.w/s)+1,cy:Math.ceil(a.h/s)+1}};
  // 画面のます (u,v) は、もとの4×4のどのますを、どう回した（うらがえした）ものか
  const from=(u,v)=>{const X=Math.floor(u/4),Y=Math.floor(v/4);let x=mod(u,4),y=mod(v,4);const w=a.p.way;if(w==='flip'){const fx=mod(X,2),fy=mod(Y,2);return{x:fx?3-x:x,y:fy?3-y:y,f:[fx,fy],r:0}}if(w==='turn'){const r=mod(X,2)+(mod(Y,2)?(mod(X,2)?1:3):0);const k=mod(r,4)===4?0:mod(r,4);for(let i=0;i<k;i++)[x,y]=[y,3-x];return{x,y,f:[0,0],r:k}}return{x,y,f:[0,0],r:0}};
  const put=(q,m)=>{let [x,y]=q;for(let i=0;i<m.r;i++)[x,y]=[1-y,x];return[m.f[0]?1-x:x,m.f[1]?1-y:y]};
  const alone=()=>a.p.size===1&&!0;
  const at=(x,y)=>{const {s}=grid(),u=Math.floor((x-off)/s+2),v=Math.floor(y/s+2);return from(u,v)};
  const act=(x,y,c)=>{const m=at(x,y),i=m.y*4+m.x,p=a.p;if(c.has(i))return;c.add(i);const l=cells(p).map(q=>[...q]);if(p.tool==='cut')l[i][0]=(l[i][0]+1)%CUT.length;else if(p.tool==='paint')l[i][1]=p.brush;else l[i][0]=[0,2,1,4,3,5,6][l[i][0]];flips.set(i,a.t);a.set('own',{a:p.pat,l});waves.push([x,y,a.t]);if(waves.length>5)waves.shift()};
  return {
  step(dt){const {s}=grid();if(!a.guide)off=mod(off+dt*.05*a.p.drift,s*4*(a.p.way==='same'?1:2));else off*=1-Math.min(1,dt*6)},
  down(x,y){down=new Set;act(x,y,down)},move(x,y){if(down)act(x,y,down)},up(){down=null},
  draw(g,t){const p=a.p,L=cells(p),{s,cx,cy}=grid(),wh=[255,255,255],only=p.size===1;g.lineJoin='round';
   const x0=Math.floor(-(a.w+off)/s+2)-1,x1=Math.ceil((a.w-off)/s+2)+1;
   for(let v=2-cy;v<2+cy;v++)for(let u=x0;u<x1;u++){const m=from(u,v),i=m.y*4+m.x,[k,c]=L[i],X=(u-2)*s+off,Y=(v-2)*s,mx=X+s/2,my=Y+s/2;
    CUT[k].forEach((q0,j)=>{const q=q0.map(z=>put(z,m)),cx0=q.reduce((z,w)=>z+w[0],0)/q.length,cy0=q.reduce((z,w)=>z+w[1],0)/q.length;
     // 光が布をわたる時、紙が少しめくれて明るさが変わる
     let f=a.e.fold*.5*Math.max(0,noise(mx*.8+j*.3,my*.8,t*.22)*1.6-.25);for(const [wx,wy,wt] of waves){const d=(t-wt)*1.1-Math.hypot(mx-wx,my-wy);if(d>0&&d<.6)f=Math.max(f,Math.sin(d/.6*PI)*.75*Math.exp(-(t-wt)*.7))}
     const fl=flips.get(i),e=fl==null?1:ease((t-fl)/.55),sq=e<1?Math.abs(Math.cos((1-e)*PI))*.98+.02:1,col=a.k(c+(kind(q0)==='t'?j*2+(k>4?j:0):j*3)),ax=(cx0-.5),ay=(cy0-.5),b=.62+.3*noise(mx*.7,my*.7+j*.4,t*.16)+f*.35;
     const pt=z=>{let zx=(z[0]-cx0)*sq,zy=z[1]-cy0;const g1=1-f*.42;zx=zx*g1+cx0+ax*f*.0;zy=zy*(1-f*.12)+cy0;return[X+zx*s,Y+zy*s]};const P=q.map(pt);
     g.beginPath();P.forEach((z,n)=>n?g.lineTo(...z):g.moveTo(...z));g.closePath();const G=g.createLinearGradient(X,Y,X+s,Y+s);G.addColorStop(0,css(blend([4,6,20],col,clamp(b+.14*(j%2?-1:1)))));G.addColorStop(1,css(blend([4,6,20],col,clamp(b*.68))));g.fillStyle=G;g.fill();
     g.strokeStyle=css([0,0,0],.55);g.lineWidth=s*.012;g.stroke();
     // 紙の光る線
     const lum=.16+.5*f;g.strokeStyle=css(blend(col,wh,.6),lum+.12);g.lineWidth=a.l;g.beginPath();for(const z of[.8,.6,.4,.2])if(s>.16||z!==.2){P.forEach((w,n)=>{const o=pt([cx0,cy0]),W=[o[0]+(w[0]-o[0])*z,o[1]+(w[1]-o[1])*z];n?g.lineTo(...W):g.moveTo(...W)});g.closePath()}g.stroke();
     if(a.e.cloth>0){g.setLineDash([s*.035,s*.035]);g.strokeStyle=css(wh,.55*a.e.cloth);g.lineWidth=a.l*1.1;g.beginPath();P.forEach((w,n)=>{const o=pt([cx0,cy0]),W=[o[0]+(w[0]-o[0])*.9,o[1]+(w[1]-o[1])*.9];n?g.lineTo(...W):g.moveTo(...W)});g.closePath();g.stroke();g.setLineDash([])}})}},
  guide(g,label){const {s}=grid(),p=a.p;const o=off;g.fillStyle='rgba(0,0,0,.7)';g.beginPath();g.rect(-a.w,-a.h,2*a.w,2*a.h);g.rect(o-2*s,-2*s,4*s,4*s);g.fill('evenodd');const w=a.g;for(let v=0;v<4;v++)for(let u=0;u<4;u++){const m=from(u,v),[k]=cells(p)[m.y*4+m.x];CUT[k].forEach(q0=>{const q=q0.map(z=>put(z,m)),P=q.map(z=>[o+(u-2+z[0])*s,(v-2+z[1])*s]),r=right(q);g.strokeStyle='#fff';g.lineWidth=w*1.6;g.beginPath();P.forEach((z,n)=>n?g.lineTo(...z):g.moveTo(...z));g.closePath();g.stroke();P.forEach((z,n)=>{if(!r[n])return;const l=P[mod(n-1,P.length)],e=P[(n+1)%P.length],d=s*.1,U=[(l[0]-z[0])/Math.hypot(l[0]-z[0],l[1]-z[1])*d,(l[1]-z[1])/Math.hypot(l[0]-z[0],l[1]-z[1])*d],V=[(e[0]-z[0])/Math.hypot(e[0]-z[0],e[1]-z[1])*d,(e[1]-z[1])/Math.hypot(e[0]-z[0],e[1]-z[1])*d];g.strokeStyle='#ffd27a';g.lineWidth=w*2;g.beginPath();g.moveTo(z[0]+U[0],z[1]+U[1]);g.lineTo(z[0]+U[0]+V[0],z[1]+U[1]+V[1]);g.lineTo(z[0]+V[0],z[1]+V[1]);g.stroke()});g.fillStyle='#fff';for(const z of P){g.beginPath();g.arc(z[0],z[1],w*3,0,TAU);g.fill()}})}}
 }},
 learn:{
  about:'光っている4×4のますを見ましょう。黄色いしるしが {直角|ちょっかく}、白い点が {頂点|ちょうてん}です。',
  tex(p){const n={s:0,r:0,t:0};cells(p).forEach(([k])=>CUT[k].forEach(q=>n[kind(q)]++));return[{note:'紙の数（正方形・長方形・{直角三角形|ちょっかくさんかくけい}）',tex:`${n.s}+${n.r}+${n.t}=${n.s+n.r+n.t}`},{note:'{直角三角形|ちょっかくさんかくけい}を2まい合わせると、正方形になります',tex:'\\triangle+\\triangle\\to\\square'}]},
  table:()=>({head:['形','{辺|へん}','{頂点|ちょうてん}','{直角|ちょっかく}','{辺|へん}の長さ'],rows:[['正方形',4,4,4,'みんな同じ'],['長方形',4,4,4,'むかい合う{辺|へん}が同じ'],['{直角三角形|ちょっかくさんかくけい}',3,3,1,'―']]}),
  ask:['4まいの三角形でできた、大きな三角形や四角形をさがしましょう。','{直角|ちょっかく}が 1つだけの形は どれですか。','「うらがえし」にすると、新しくどんな形が見えますか。']
 },
 check(){return[['どの分け方でも、すき間も重なりもない（面積の和が1）',CUT.every(c=>Math.abs(c.reduce((s,q)=>s+area(q),0)-1)<1e-9)],['三角形はどれも直角が1つ',CUT.flat().filter(q=>q.length===3).every(q=>right(q).filter(Boolean).length===1)],['長方形と正方形は直角が4つ',CUT.flat().filter(q=>q.length===4).every(q=>right(q).every(Boolean))]]}
}};
