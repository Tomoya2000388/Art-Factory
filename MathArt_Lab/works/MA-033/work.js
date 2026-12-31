// 対称のキャンバス：描いた線を、折り返し（線対称）と半回転（点対称）で増やす
export default ({TAU,PI,rad,clamp,mod,num,eq,css,blend,glow})=>{
 // 図形の移し方を [角度, 裏返すか] で並べる
 const moves=p=>p.kind==='line'?[[0,0],[0,1]]:p.kind==='point'?[[0,0],[PI,0]]:Array.from({length:p.n*2},(_,i)=>[TAU*Math.floor(i/2)/p.n,i%2]);
 const go=(p,[q,m],x,y)=>{const c=rad(p.ang),X=x-p.cx,Y=y-p.cy;let u=X,v=Y;if(m){const k=Math.cos(2*c),l=Math.sin(2*c);[u,v]=[X*k+Y*l,X*l-Y*k]}return[p.cx+u*Math.cos(q)-v*Math.sin(q),p.cy+u*Math.sin(q)+v*Math.cos(q)]};
 const clean=v=>Array.isArray(v)?v.slice(-60).filter(Array.isArray).map(s=>s.slice(0,260).filter(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)).map(q=>q.map(n=>+clamp(n,-4,4).toFixed(3)))).filter(s=>s.length>1):undefined;
 const curve=f=>Array.from({length:48},(_,i)=>f(i/47).map(n=>+n.toFixed(3)));
 const first=[curve(s=>[.06+.78*s,-.1-.3*Math.sin(s*PI*1.5)-.16*s]),curve(s=>{const q=-.2-s*2.4,r=.2+.42*s;return[r*Math.cos(q)*.9+.12,r*Math.sin(q)*.9]}),curve(s=>[.5+.34*Math.cos(s*5.2-1),-.42+.2*Math.sin(s*5.2-1)*(1-.5*s)])];
 const wave=[0,1,2].map(k=>curve(s=>[.08+.85*s,.34-k*.34-.17*Math.sin(s*TAU*1.1+k*.7)]));
 const petal=[curve(s=>[.05+.6*s,-.02-.34*Math.sin(s*PI)]),curve(s=>[.62+.2*Math.cos(s*TAU),-.3+.2*Math.sin(s*TAU)])];
 return {
 hint:'指でなぞって、線を描いてみましょう',colors:['#2de2c5','#6fb7ff','#a08bff','#ff8fd0','#ffd28a'],glow:.65,still:5,
 params:[
  {k:'kind',ja:'ふえ方',type:'pick',opts:[['line','線対称'],['point','点対称'],['many','万華鏡']],v:'many',main:true},
  {k:'n',ja:'軸の数',min:1,max:12,v:4,unit:'本',main:true,if:p=>p.kind==='many',nice:[3,9]},
  {k:'ang',ja:'軸のかたむき',min:0,max:180,v:90,unit:'°',main:true,if:p=>p.kind!=='point'},
  {k:'k',ja:'縮める割合',min:.4,max:.95,step:.01,v:.8,main:true,nice:[.55,.9]},
  {k:'copy',ja:'縮めた図の数',min:0,max:8,v:2,unit:'こ',main:true,nice:[1,5]},
  {k:'thread',ja:'糸の本数',min:1,max:14,v:7,main:true,nice:[3,10]},
  {k:'wide',ja:'糸のひろがり',min:0,max:.4,step:.01,v:.12,nice:[.05,.25]},
  {k:'cx',ja:'中心（横）',min:-1,max:1,step:.01,v:0,fixed:true},{k:'cy',ja:'中心（縦）',min:-1,max:1,step:.01,v:0,fixed:true},
  {k:'ink',ja:'線',type:'data',v:first,clean},
  {k:'wipe',ja:'描いた線を消す',type:'action',main:true,run:a=>a.set('ink',[],true)},
 ],
 presets:[
  {ja:'鏡の波',p:{kind:'line',copy:0,thread:12,wide:.3,ink:wave,ang:90}},
  {ja:'半回転',p:{kind:'point',copy:4,k:.8,thread:9,ink:first},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#a05cff']},
  {ja:'宝石',p:{kind:'many',n:8,copy:4,k:.66,thread:5,ink:petal},colors:['#ffffff','#cfe4f2','#7cc8ff','#8a6bff','#ff8fd8']},
  {ja:'まっしろ',p:{ink:[],copy:0}}],
 create(a){let now=null,key='',paths=[];
  const build=()=>{const p=a.p,n=Math.round(p.thread),k=p.ink.length+':'+(p.ink.at(-1)?.length||0)+':'+n+':'+a.e.wide.toFixed(3)+':'+p.ink.reduce((s,q)=>s+q[0][0]*7+q.at(-1)[1],0);if(k===key)return;key=k;
   paths=Array.from({length:n},(_,j)=>{const P=new Path2D,o=n>1?(j/(n-1)-.5)*a.e.wide:0;for(const s of p.ink)s.forEach(([x,y],i)=>{const u=s[Math.max(0,i-2)],v=s[Math.min(s.length-1,i+2)],dx=v[0]-u[0],dy=v[1]-u[1],d=Math.hypot(dx,dy)||1,w=o*Math.sin(i/(s.length-1)*PI);const X=x-dy/d*w,Y=y+dx/d*w;i?P.lineTo(X,Y):P.moveTo(X,Y)});return P})};
  return {
  down(x,y,id){if(now)return;now={id,pts:[[x,y],[x+.001,y]]};a.set('ink',[...a.p.ink,now.pts])},
  move(x,y,id){if(now?.id!==id)return;const q=now.pts.at(-1);if(Math.hypot(x-q[0],y-q[1])<.012)return;if(now.pts.length>=258)return;now.pts.push([x,y]);a.set('ink',[...a.p.ink.slice(0,-1),now.pts])},
  up(){now=null},
  handles(){return[{id:'c',x:a.p.cx,y:a.p.cy,move(x,y){a.set('cx',x);a.set('cy',y)}},...(a.p.kind==='point'?[]:[{id:'x',x:a.p.cx+Math.cos(rad(a.p.ang))*.88,y:a.p.cy+Math.sin(rad(a.p.ang))*.88,move(x,y){a.set('ang',mod(Math.round(Math.atan2(y-a.p.cy,x-a.p.cx)*180/PI),180))}}])]},
  draw(g,t){build();const p={...a.p,ang:a.e.ang,cx:a.e.cx,cy:a.e.cy},M=moves(p),k=a.e.k,n=paths.length,dim=clamp(9/(M.length*(1+p.copy*.5)),.42,1.5);g.globalCompositeOperation='lighter';
   for(let c=p.copy;c>=0;c--){const z=Math.pow(k,c),f=Math.pow(.8,c);for(const [q,m] of M){g.save();g.translate(p.cx,p.cy);g.scale(z,z);g.rotate(q);if(m){const r=rad(p.ang);g.rotate(r);g.scale(1,-1);g.rotate(-r)}g.translate(-p.cx,-p.cy);
     paths.forEach((P,j)=>{const s=n>1?j/(n-1):.3,C=a.c(s*.8+c*.13+t*.015);g.lineWidth=a.l*1.15/z;g.setLineDash([]);g.strokeStyle=css(C,(.4+.2*Math.sin(t*1.1+j*.8+c))*f*dim);g.stroke(P);if(j%3===0&&c<2){g.setLineDash([.1,1.3]);g.lineDashOffset=-t*.32-j*.21;g.lineWidth=a.l*1.9/z;g.strokeStyle=css(blend(C,[255,255,255],.6),(.7-.06*Math.min(8,M.length))*f);g.stroke(P)}});g.restore()}}},
  facts(){const s=a.p.ink.at(-1);return{P:s?s[Math.floor(s.length*.6)]:null}},
  guide(g,label){const p=a.p,far=a.w+a.h,P=this.facts().P;g.setLineDash([6*a.g,5*a.g]);g.strokeStyle='rgba(255,255,255,.7)';if(p.kind!=='point')for(let i=0;i<(p.kind==='many'?p.n:1);i++){const q=rad(p.ang)+i*PI/p.n;g.beginPath();g.moveTo(p.cx-Math.cos(q)*far,p.cy-Math.sin(q)*far);g.lineTo(p.cx+Math.cos(q)*far,p.cy+Math.sin(q)*far);g.stroke()}g.setLineDash([]);if(!P)return;
   const Q=go(p,p.kind==='point'?[PI,0]:[0,1],...P);g.strokeStyle='#fff';g.beginPath();g.moveTo(...P);g.lineTo(...Q);g.stroke();for(const v of[P,Q]){g.fillStyle='#fff';g.beginPath();g.arc(...v,5*a.g,0,7);g.fill()}const H=p.kind==='point'?[p.cx,p.cy]:[(P[0]+Q[0])/2,(P[1]+Q[1])/2];g.fillStyle='#ffd27a';g.beginPath();g.arc(...H,4*a.g,0,7);g.fill();label('A',P[0],P[1]-.07,'A');label('B',Q[0],Q[1]-.07,"A'");label('H',H[0]+.05,H[1]+.07,p.kind==='point'?'O':'H',{color:'#ffd27a'})}
 }},
 learn:{live:true,
  about:'{点|てん} $A$ と、うつった先の{点|てん} $A\'$ を{線|せん}でむすんでいます。{長|なが}さは、画面の短い辺を 20 とした時の{値|あたい}です。',
  tex(p,f){const o=[];if(f.P){const m=p.kind==='point'?[PI,0]:[0,1],Q=go(p,m,...f.P),H=p.kind==='point'?[p.cx,p.cy]:[(f.P[0]+Q[0])/2,(f.P[1]+Q[1])/2],d=q=>Math.hypot(q[0]-H[0],q[1]-H[1])*10,L=p.kind==='point'?'O':'H';o.push({note:p.kind==='point'?'{対称|たいしょう}の{中心|ちゅうしん} O までの{長|なが}さは{等|ひと}しい':'{対称|たいしょう}の{軸|じく}までの{長|なが}さは{等|ひと}しく、{軸|じく}と{垂直|すいちょく}に{交|まじ}わる',tex:`A${L}=A'${L}\\fallingdotseq ${num(d(f.P),1)}`})}
   if(p.copy)o.push({note:'{縮|ちぢ}めた図の{長|なが}さは、もとの',tex:Array.from({length:Math.min(3,p.copy)},(_,i)=>num(Math.pow(p.k,i+1),2)).join(',\\ ')+'\\ \\text{倍}'});return o},
  ask:['線対称と点対称で、{矢印|やじるし}を描いた時の向きはどう{違|ちが}いますか。','対称の{軸|じく}の上に描いた線は、どうなりますか。','半回転（180°）しても、折り返しても、もとと重なる図を描いてみましょう。']
 },
 check(){const p={ang:33,cx:.2,cy:-.1},x=.7,y=.4,Q=go(p,[0,1],x,y),R=go(p,[0,1],...Q),S=go(p,[PI,0],x,y),c=Math.cos(rad(33)),s=Math.sin(rad(33));return[['2回折り返すと戻る',Math.hypot(R[0]-x,R[1]-y)<1e-9],['AA\'は軸と垂直',Math.abs((Q[0]-x)*c+(Q[1]-y)*s)<1e-9],['中点が軸の上',Math.abs(((Q[0]+x)/2-.2)*s-((Q[1]+y)/2+.1)*c)<1e-9],['点対称の中心は中点',Math.abs((S[0]+x)/2-.2)<1e-9]]}
}};
