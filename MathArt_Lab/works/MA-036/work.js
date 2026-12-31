// データの万華鏡：中心からのきょりが測定値、輪が階級、輪の中の宝石の数が度数。色の順を入れかえると、別の作品になる
export default ({TAU,PI,clamp,mix,css,blend,glow,num,mod})=>{
 const MAX=50,BASE=[8,12,14,17,18,21,22,22,23,26,27,27,28,29,31,31,31,34,36,38,41,44];
 const clean=v=>Array.isArray(v)&&v.length>=3&&v.length<=60&&v.every(Number.isFinite)?v.map(x=>clamp(Math.round(x),0,MAX-1)):undefined;
 const sorted=v=>[...v].sort((x,y)=>x-y),mean=v=>v.reduce((s,x)=>s+x,0)/v.length,median=v=>{const s=sorted(v),n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2};
 const modes=v=>{const c={};for(const x of v)c[x]=(c[x]||0)+1;const m=Math.max(...Object.values(c));return m<2?[]:Object.keys(c).filter(k=>c[k]===m).map(Number)};
 const freq=(v,w)=>{const o=Array(Math.ceil(MAX/w)).fill(0);for(const x of v)o[Math.floor(x/w)]++;return o};
 const perms=n=>{const o=[],f=(h,r)=>r.length?r.forEach((x,i)=>f([...h,x],[...r.slice(0,i),...r.slice(i+1)])):o.push(h);f([],Array.from({length:n},(_,i)=>i));return o},P={2:perms(2),3:perms(3),4:perms(4)};
 const N=['あ','い','う','え'];
 return {
 hint:'押した所の輪に、データが1つ入ります',colors:['#ff5f8f','#ffd166','#3fd0ff','#8f7bff'],glow:.6,still:5,
 params:[
  {k:'fold',ja:'鏡の数',min:3,max:14,v:6,main:true,nice:[4,12]},
  {k:'wide',ja:'階級のはば',type:'pick',opts:[[5,'5cm'],[10,'10cm'],[2,'2cm']],v:5,main:true},
  {k:'cols',ja:'使う色の数',type:'pick',opts:[[2,'2色'],[3,'3色'],[4,'4色']],v:4,main:true},
  {k:'order',ja:'色のならべ方',min:1,max:24,v:1,unit:'番',main:true},
  {k:'all',ja:'ならべ方をぜんぶ見る',type:'toggle',v:false,main:true,learn:true,fixed:true},
  {k:'gem',ja:'宝石の形',type:'pick',opts:[['dia','ひし形'],['petal','花びら'],['bead','玉']],v:'dia',main:true},
  {k:'size',ja:'宝石の大きさ',min:.4,max:1.6,step:.05,v:1},
  {k:'spin',ja:'回る速さ',min:-2,max:2,step:.1,v:.6,nice:[-1.2,1.2]},
  {k:'data',ja:'データ',type:'data',v:BASE,clean},
  {k:'new',ja:'データを作りかえる',type:'action',main:true,run:a=>{const R=a.random('d'+a.p.data.reduce((s,x)=>s*31+x|0,7)),c=R.range(12,38),s=R.range(3,13);a.set('data',Array.from({length:R.int(14,30)},()=>clamp(Math.round(c+R.normal()*s),0,MAX-1)),true)}},
  {k:'reset',ja:'データをもとにもどす',type:'action',run:a=>a.set('data',[...BASE],true)},
 ],
 fix(p){p.order=Math.min(p.order,P[p.cols].length)},
 presets:[
  {ja:'十二の鏡',p:{fold:12,wide:10,gem:'petal',order:9},colors:['#2be0a8','#2b7bff','#b6f5ff','#7a5cff']},
  {ja:'24通りの色',p:{all:true,fold:5,gem:'petal'},colors:['#ff4d6d','#ffc861','#3fb8ff','#a878ff']},
  {ja:'細かい輪',p:{fold:8,wide:2,gem:'bead',size:1.3},colors:['#ffd773','#ff8a3c','#fff1c9','#8fb7c9']},
  {ja:'三色の宝石',p:{fold:7,cols:3,order:4,gem:'dia',size:1.3},colors:['#ff8fd8','#66e0ff','#ffffff','#b48cff']},
  {ja:'かたよったデータ',p:{fold:9,wide:5,gem:'petal',order:16,data:[2,3,6,7,7,8,11,12,12,13,13,14,17,18,18,19,23,24,28,33,42,47]},colors:['#4be38a','#f6e58d','#5aa9ff','#23c4a7']}],
 create(a){let spin=0,lit=[-1,0],F=null;
  const lay=()=>{const p=a.p,l=p.all?P[p.cols]:[P[p.cols][p.order-1]],n=l.length;let c=1;if(n>1){let b=0;for(let q=1;q<=n;q++){const s=Math.min(2*a.w/q,2*a.h/Math.ceil(n/q));if(s>b+1e-6){b=s;c=q}}}const r=Math.ceil(n/c),s=n>1?Math.min(2*a.w/c,2*a.h/r):2*Math.min(a.w,a.h);return l.map((o,i)=>{const row=Math.floor(i/c),m=row===r-1?n-c*(r-1):c;return{o,R:s*.475,x:n>1?((i%c)-(m-1)/2)*Math.min(2*a.w/c,s*1.25):0,y:n>1?(row-(r-1)/2)*Math.min(2*a.h/r,s*1.25):0,i}})};
  const rad=(v,R)=>R*(.1+.9*v/MAX);
  return {
  step(dt){spin+=dt*a.p.spin*.1;const f=freq(a.p.data,a.p.wide),k=a.t<=dt*1.5?1:1-Math.exp(-(a.real||dt)*6);if(!F||F.length!==f.length)F=[...f];else f.forEach((v,i)=>F[i]+=(v-F[i])*k);lit[1]*=Math.exp(-(a.real||dt)*1.4)},
  down(x,y){const L=lay();let b=L[0],d=9;for(const l of L){const q=Math.hypot(x-l.x,y-l.y);if(q<d){d=q;b=l}}if(a.p.all){a.set('order',b.i+1);a.set('all',false);return}const v=Math.floor((d/b.R-.1)/.9*MAX);if(v<0||v>=MAX)return;const D=[...a.p.data,v];if(D.length>60)D.shift();a.set('data',D);lit=[Math.floor(v/a.p.wide),1]},
  draw(g,t){const p=a.p,W=[255,255,255],K=p.fold,f=F||freq(p.data,p.wide),n=f.length,top=Math.max(...f,1);g.globalCompositeOperation='lighter';
   for(const {o,R,x:cx,y:cy} of lay()){const tiny=R<.45;glow(a.k(o[0]))(g,cx,cy,R*.3,.6);for(let j=0;j<n;j++){const v=f[j],r0=rad(j*p.wide,R),r1=rad((j+1)*p.wide,R),rm=(r0+r1)/2,c=a.k(o[j%p.cols]),wave=.5+.5*Math.sin(j*1.1-t*1.3),b=clamp(.4+.45*wave+(lit[0]===j?lit[1]:0)),turn=spin*(j%2?-1:1)*(1-.4*j/n),half=PI/K;
      if(!tiny||p.wide>4){g.strokeStyle=css(c,.2);g.lineWidth=a.l*.8;g.beginPath();g.arc(cx,cy,r1,0,TAU);g.stroke()}
      const m=Math.ceil(v-.02);if(m<1)continue;
      // 輪の1/K の区画に、度数と同じ数の宝石。中心線で左右対称
      const gap=2*half/m,w=Math.min(rm*gap*.5,(r1-r0)*.8)*a.e.size,h=(r1-r0)*.56*Math.min(1.25,a.e.size);
      const path=al=>{g.beginPath();for(let k=0;k<K;k++)for(let i=0;i<m;i++){const q=k*2*half+turn+((i+.5)/m*2-1)*half,s=clamp(v-i),X=cx+Math.cos(q)*rm,Y=cy+Math.sin(q)*rm,ux=Math.cos(q),uy=Math.sin(q),H=h*s*al,V=w*s*al;if(p.gem==='bead'){const z=Math.min(H,V);g.moveTo(X+z,Y);g.arc(X,Y,z,0,TAU)}else if(p.gem==='dia'){g.moveTo(X+ux*H,Y+uy*H);g.lineTo(X-uy*V,Y+ux*V);g.lineTo(X-ux*H,Y-uy*H);g.lineTo(X+uy*V,Y-ux*V);g.closePath()}else{g.moveTo(X-ux*H,Y-uy*H);g.quadraticCurveTo(X-uy*V*1.9,Y+ux*V*1.9,X+ux*H,Y+uy*H);g.quadraticCurveTo(X+uy*V*1.9,Y-ux*V*1.9,X-ux*H,Y-uy*H)}}};
      path(1);g.fillStyle=css(c,.14+.4*b);g.fill();g.strokeStyle=css(blend(c,W,.45),.4+.55*b);g.lineWidth=a.l*(tiny?.8:1.2);g.stroke();if(!tiny){path(.55);g.fillStyle=css(blend(c,W,.25),.12+.3*b);g.fill();g.strokeStyle=css(blend(c,W,.2),.5*b);g.lineWidth=a.l*.8;g.stroke();const S=glow(blend(c,W,.5));if(K*m<220)for(let k=0;k<K;k++)for(let i=0;i<m;i++){const q=k*2*half+turn+((i+.5)/m*2-1)*half;S(g,cx+Math.cos(q)*rm,cy+Math.sin(q)*rm,Math.min(h,w)*.9,.25+.55*b)}}}
    if(!tiny){g.beginPath();for(let k=0;k<K*2;k++){const q=k*PI/K+spin*.3;g.moveTo(cx+Math.cos(q)*R*.1,cy+Math.sin(q)*R*.1);g.lineTo(cx+Math.cos(q)*R,cy+Math.sin(q)*R)}g.strokeStyle=css(W,.09);g.lineWidth=a.l;g.stroke()}}},
  guide(g,label){const p=a.p,L=lay();if(p.all){L.forEach(l=>{if(l.R/a.g<24)return;a.text(g,l.o.map(i=>N[i]).join(''),l.x,l.y,Math.max(9*a.g,l.R*.24),'#fff','center',700)});return}const {R}=L[0],v=p.data,f=freq(v,p.wide);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);
   const mark=(x,key,s,c,d,q)=>{const r=rad(x,R);g.strokeStyle=c;g.lineWidth=2.2*a.g;g.setLineDash(d.map(z=>z*a.g));g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();g.setLineDash([]);label(key,Math.cos(q)*r,Math.sin(q)*r,`\\colorbox{black}{$\\text{${s} }${num(x,1)}$}`,{size:.8,color:c})};mark(mean(v),'mean','平均','#ffffff',[],-.75);mark(median(v),'med','中央','#ffe2a6',[9,6],.75);modes(v).slice(0,2).forEach((x,i)=>mark(x,'mode'+i,'最頻','#9fe8ff',[2,5],PI-.75+i*1.5));
   if(p.wide>2)f.forEach((n,j)=>{if(n)label('f'+j,0,-rad((j+.5)*p.wide,R),String(n),{size:.85})})}
 }},
 learn:{
  about:'中心からの長さが、作りものの「{記録|きろく}」（cm）です。{輪|わ}が{階級|かいきゅう}、{鏡|かがみ}1まい分に入る{宝石|ほうせき}の{数|かず}が{度数|どすう}です。',
  tex(p){const v=p.data,m=mean(v),d=modes(v),c=p.cols,all=P[c].length,o=P[c][p.order-1];return[{note:`{平均値|へいきんち}（合計 ÷ ${v.length}こ）`,tex:`${v.reduce((s,x)=>s+x,0)}\\div ${v.length}${Math.abs(m-+m.toFixed(1))<1e-9?'=':'\\fallingdotseq '}${num(m,1)}\\ (\\mathrm{cm})`},{note:'{中央値|ちゅうおうち}（大きさの{順|じゅん}にならべたまん中）',tex:`${num(median(v),1)}\\ \\mathrm{cm}`},{note:'{最頻値|さいひんち}（いちばん多く出てくる{値|あたい}）',tex:d.length?d.slice(0,4).map(x=>x+'\\ \\mathrm{cm}').join(',\\ ')+(d.length>4?'\\ \\text{など}':''):'\\text{なし（どの値も1回ずつ）}'},{note:`${c}色のならべ方は、ぜんぶで`,tex:`${Array.from({length:c},(_,i)=>c-i).join('\\times ')}=${all}\\ (\\text{通り})`},{note:`今のならべ方（中心から、${p.order}番）`,tex:`\\text{${o.map(i=>N[i]).join('→')}}`}]},
  table(p){const f=freq(p.data,p.wide),r=f.map((n,i)=>[`${i*p.wide}以上 〜 ${(i+1)*p.wide}{未満|みまん}`,n]);let s=0,e=r.length;while(s<e-1&&!r[s][1])s++;while(e>s+1&&!r[e-1][1])e--;return{head:['{階級|かいきゅう}(cm)','{度数|どすう}(こ)'],rows:[...r.slice(s,e),['合計',p.data.length]]}},
  ask:['とても大きい{記録|きろく}を1つ入れると、{平均値|へいきんち}と{中央値|ちゅうおうち}のどちらが大きく{変|か}わりますか。','{階級|かいきゅう}のはばを{変|か}えると、もようの見え方はどう{変|か}わりますか。','3色のならべ方を、落ちや重なりがないように書き出しましょう。']
 },
 check(){let ok=true;for(const w of[2,5,10])ok&&=freq(BASE,w).reduce((s,x)=>s+x,0)===BASE.length;const u=[2,3,4].every(n=>P[n].length===[2,6,24][n-2]&&new Set(P[n].map(String)).size===P[n].length);return[['度数の合計はデータの個数',ok],['色のならべ方に落ちも重なりもない',u],['中央値',median([1,9,2,4])===3&&median([5,1,3])===3],['最頻値',String(modes([1,2,2,3,3]))==='2,3'&&modes([1,2,3]).length===0]]}
}};
