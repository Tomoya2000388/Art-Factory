// 順列のデザイン工房：n種類の部品から r 個を選び、内側から順に重ねて紋章にする。並べ方の数だけ作品ができる
export default ({TAU,PI,clamp,ease,num,css,blend,glow,mix})=>{
 const fact=n=>n<2?1:n*fact(n-1),nPr=(n,r)=>{let v=1;for(let i=0;i<r;i++)v*=n-i;return v},nCr=(n,r)=>nPr(n,r)/fact(r);
 const total=p=>p.order==='perm'?(p.again?p.n**p.r:nPr(p.n,p.r)):p.again?nCr(p.n+p.r-1,p.r):nCr(p.n,p.r);
 // すべての選び方を、書き出す順に作る
 const list=p=>{const o=[],go=s=>{if(s.length===p.r){o.push(s);return}const from=p.order==='comb'&&s.length?s[s.length-1]+(p.again?0:1):0;for(let i=from;i<p.n;i++)if(p.again||!s.includes(i))go([...s,i])};go([]);return o};
 const L='abcdefgh';
 return {
 hint:'小さな紋章を押すと、まん中に大きく現れます',colors:['#ff5d8f','#ffb347','#ffe08a','#2de2c5','#3aa0ff','#8a6bff','#ff8fd8','#b7f06a'],glow:.5,still:5,
 params:[
  {k:'n',ja:'部品の種類',tex:'n',min:2,max:8,v:5,main:true,nice:[3,7]},
  {k:'r',ja:'選ぶ数',tex:'r',min:1,max:5,v:3,main:true,nice:[2,4]},
  {k:'order',ja:'数え方',type:'pick',opts:[['perm','順番を区別'],['comb','順番を区別しない']],v:'perm',main:true},
  {k:'again',ja:'同じ部品を何度も使う',type:'toggle',v:false,main:true},
  {k:'fold',ja:'紋章の対称の数',min:3,max:16,v:8,main:true,nice:[5,12]},
  {k:'m',ja:'壁に並べる数の上限',min:20,max:300,step:10,v:160},
  {k:'pick',ja:'選んだ作品の番号',min:1,max:32768,v:1,fixed:true},
  {k:'auto',ja:'自動で次の作品へ',type:'toggle',v:true},
 ],
 fix(p){if(!p.again)p.r=Math.min(p.r,p.n);p.pick=Math.min(p.pick,total(p))},
 presets:[
  {ja:'重ね着の紋',p:{n:4,r:4,fold:12}},
  {ja:'組合せだけ',p:{n:8,r:3,order:'comb',fold:10},colors:['#ffd773','#ffb347','#ff9a76','#fff1c9','#e08b3a','#ff5d8f','#c79bff','#8fb7c9']},
  {ja:'くり返しの衣',p:{n:3,r:4,again:true,fold:6},colors:['#0fd4ff','#5b5bff','#b6f5ff','#2be0a8','#2b7bff','#8a6bff','#66e0ff','#e6d4ff']},
  {ja:'五つ重ね',p:{n:6,r:5,fold:9,m:260},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff','#ffd98a','#ff7ac0','#b48cff']}],
 create(a){let key='',S=[],show=[],atlas=null,cols=1,C=128,born=0,was=null,swap=1,wait=0;
  // 部品：半径 r の輪に置く模様。k＝種類（形と色が決まっている）
  const part=(g,k,r,w,f,al,t,lw)=>{const c=a.k(k),W=[255,255,255],q=TAU/f;g.strokeStyle=css(blend(c,W,.35),al);g.fillStyle=css(c,al*.42);g.lineWidth=lw;
   for(let i=0;i<f;i++){g.save();g.rotate(i*q+t);const s=Math.min(w*.95,r*Math.sin(q/2)*1.05);g.beginPath();
    if(k===0){g.moveTo(r-w*.5,0);g.quadraticCurveTo(r,s,r+w*.55,0);g.quadraticCurveTo(r,-s,r-w*.5,0)}            // 花びら
    else if(k===1){g.arc(r,0,Math.min(w*.4,s*.8),0,TAU)}                                                          // 玉
    else if(k===2){g.moveTo(r+w*.5,0);g.lineTo(r-w*.4,s*.85);g.lineTo(r-w*.4,-s*.85);g.closePath()}                // 三角
    else if(k===3){g.moveTo(Math.cos(-q/2)*(r-w*.3),Math.sin(-q/2)*(r-w*.3));g.quadraticCurveTo(r+w*1.05,0,Math.cos(q/2)*(r-w*.3),Math.sin(q/2)*(r-w*.3));g.quadraticCurveTo(r+w*.2,0,Math.cos(-q/2)*(r-w*.3),Math.sin(-q/2)*(r-w*.3))} // 波
    else if(k===4){g.moveTo(r-w*.45,0);g.lineTo(r,s*.6);g.lineTo(r+w*.45,0);g.lineTo(r,-s*.6);g.closePath()}      // ひし形
    else if(k===5){const u=w*.36;g.moveTo(r-u,-u*.3);g.lineTo(r-u*.3,-u*.3);g.lineTo(r-u*.3,-u);g.lineTo(r+u*.3,-u);g.lineTo(r+u*.3,-u*.3);g.lineTo(r+u,-u*.3);g.lineTo(r+u,u*.3);g.lineTo(r+u*.3,u*.3);g.lineTo(r+u*.3,u);g.lineTo(r-u*.3,u);g.lineTo(r-u*.3,u*.3);g.lineTo(r-u,u*.3);g.closePath()} // 十字
    else if(k===6){g.moveTo(r-w*.4,-s*.2);g.lineTo(r+w*.4,-s*.55);g.lineTo(r+w*.4,s*.55);g.lineTo(r-w*.4,s*.2);g.closePath()} // 扇
    else{g.arc(r,0,Math.min(w*.4,s*.8),.7,TAU-.7);g.arc(r+w*.12,0,Math.min(w*.27,s*.55),TAU-.9,.9,true);g.closePath()}   // 月
    g.fill();g.stroke();g.restore()}
   g.strokeStyle=css(c,al*.5);g.lineWidth=lw*.7;g.beginPath();g.arc(0,0,Math.max(0,r-w*.5),0,TAU);g.stroke()};
  const emblem=(g,s,R,lw,t=0,al=1,open=1)=>{const n=s.length,w=R*.84/n;g.save();g.globalCompositeOperation='lighter';for(let j=0;j<n;j++){const o=clamp(open*n-j);if(o<=0)continue;part(g,s[j],(R*.16+w*(j+.5))*(.7+.3*ease(o)),w,Math.max(3,Math.round(a.p.fold*(j===0&&n>2?.75:1))),al*o,t*(j%2?-1:1),lw)}g.restore()};
  const build=()=>{const p=a.p,sig=[p.n,p.r,p.order,p.again,p.fold,p.m,a.small,...p.n?Array.from({length:p.n},(_,i)=>a.k(i).join()):[]].join('|');if(sig===key)return;const k0=key.split('|').slice(0,4).join(),k1=sig.split('|').slice(0,4).join();key=sig;if(k0!==k1){S=list(p);born=0;was=null;swap=1}const M=Math.min(p.m,S.length);show=Array.from({length:M},(_,i)=>Math.floor(i*S.length/M));
   C=a.small?80:M>120?112:160;cols=Math.ceil(Math.sqrt(M));atlas||=document.createElement('canvas');atlas.width=cols*C;atlas.height=Math.ceil(M/cols)*C;const g=atlas.getContext('2d');show.forEach((s,i)=>{g.save();g.translate((i%cols+.5)*C,(Math.floor(i/cols)+.5)*C);emblem(g,S[s],C*.45,C*.011,0,.95);g.restore()})};
  const now=()=>clamp(a.p.pick-1,0,S.length-1);
  const place=()=>{const m=show.length,big=Math.min(a.w,a.h)*.52;let s=Math.sqrt(4*a.w*a.h/(m+2)),o;for(;;){o=[];const v=s*.88,r=Math.floor((2*a.h-s*.1)/v)+0;for(let j=0;j<r;j++){const odd=j%2,c=Math.floor(2*a.w/s-(odd?.5:0));for(let i=0;i<c;i++){const x=(i-(c-1)/2)*s,y=(j-(r-1)/2)*v;if(Math.hypot(x,y)>big+s*.42)o.push([x,y])}}if(o.length>=m)break;s*=.97}o.sort((u,v)=>Math.hypot(...u)-Math.hypot(...v));return{s,big,o:o.slice(0,m)}};
  const choose=i=>{was=S[now()];swap=0;wait=0;a.set('pick',i+1)};
  return {
  facts(){build();return{s:S[now()],i:now()+1,all:S.length}},replay(){born=0},
  step(dt){build();born+=dt;swap=Math.min(1,swap+dt*.9);wait+=dt;if(a.p.auto&&wait>3.2&&S.length>1){const i=now(),m=show.length,j=show.findIndex(v=>v>i);const v=show[j<0?0:j%m];was=S[i];swap=0;wait=0;a.p.pick=v+1}},
  down(x,y){const L=place();let b=-1,d=L.s*.6;L.o.forEach(([u,v],i)=>{const k=Math.hypot(u-x,v-y);if(k<d){d=k;b=i}});if(b>=0)choose(show[b]);else if(Math.hypot(x,y)<L.big)choose((now()+1)%S.length)},
  draw(g,t){build();const L=place(),cur=S[now()],same=[...cur].sort().join();g.globalCompositeOperation='lighter';g.imageSmoothingQuality='high';
   L.o.forEach(([x,y],i)=>{const q=S[show[i]],kin=[...q].sort().join()===same,me=show[i]===now(),on=ease(clamp(born*1.5-Math.hypot(x,y)*.8)),b=.5+.5*Math.sin(t*.8-Math.hypot(x,y)*3.2+i*.05),s=L.s*(me?1.12:.98)*(.7+.3*on);if(on<.01)return;if(kin){glow([255,255,255])(g,x,y,s*.75,(me?.4:.2)*on);g.strokeStyle=css([255,255,255],(me?.95:.5)*on);g.lineWidth=a.l*(me?2:1.1);g.beginPath();g.arc(x,y,s*.49,0,TAU);g.stroke()}
    g.globalAlpha=on*(kin?1:.34+.3*b);g.save();g.translate(x,y);g.rotate(Math.sin(t*.2+i)*.12);g.drawImage(atlas,(i%cols)*C,Math.floor(i/cols)*C,C,C,-s/2,-s/2,s,s);g.restore();g.globalAlpha=1});
   const R=L.big*.96;if(was&&swap<1)emblem(g,was,R*(1+.12*swap),a.l*1.4,t*.06,.9*(1-ease(swap*1.8)));emblem(g,cur,R,a.l*1.6,t*.06,.95,was?ease(clamp(swap*1.25-.1)):clamp(born*.8));glow(a.k(cur[0]))(g,0,0,R*.2,.8)},
  guide(g,label){const L=place(),s=S[now()],w=L.big*.96*.84/s.length;g.fillStyle='rgba(0,0,0,.7)';s.forEach((k,j)=>{const r=L.big*.96*.16+w*(j+.5);g.beginPath();g.arc(0,-r,14*a.g,0,TAU);g.fill();label('p'+j,0,-r,L_(k),{color:css(blend(a.k(k),[255,255,255],.4)),size:1.2})})}
 };function L_(k){return L[k]}},
 learn:{live:true,
  about:'部品は種類ごとに形と色が決まっています。内側から順に重ねます。白い輪は、まん中の紋章と同じ部品でできた作品です。',
  tex(p,f){const {n,r}=p,T=total(p),mul=Array.from({length:r},(_,i)=>n-i).join('\\times '),o=[];if(f?.s)o.push({note:`${f.i} 番目の作品（全部で ${f.all} 作品）`,tex:p.order==='perm'?`(${[...f.s].map(k=>L[k]).join(',\\,')})`:`\\{${[...f.s].map(k=>L[k]).join(',\\,')}\\}`});
   if(p.order==='perm')o.push(p.again?{note:'重複順列：1か所ごとに n 通り',tex:`n^r=${n}^{${r}}=${T}`}:{note:'順列',tex:`{}_{${n}}\\mathrm{P}_{${r}}=${mul}${r>1?`=${T}`:''}`});
   else o.push(p.again?{note:'重複組合せ',tex:`{}_{${n}}\\mathrm{H}_{${r}}={}_{${n+r-1}}\\mathrm{C}_{${r}}=${T}`}:{note:'組合せ',tex:`{}_{${n}}\\mathrm{C}_{${r}}=\\dfrac{{}_{${n}}\\mathrm{P}_{${r}}}{${r}!}=\\dfrac{${nPr(n,r)}}{${fact(r)}}=${T}`});
   if(f?.s&&p.order==='perm'){const c={};for(const k of f.s)c[k]=(c[k]||0)+1;const d=Object.values(c).filter(v=>v>1),w=fact(r)/d.reduce((s,v)=>s*fact(v),1);o.push({note:'この作品と同じ部品でできる並べ方',tex:d.length?`\\dfrac{${r}!}{${d.map(v=>`${v}!`).join('\\,')}}=${w}`:`${r}!=${w}`})}return o},
  ask:['「順番を区別しない」に変えると、作品の数は何分の1になりますか。それはなぜですか。','同じ部品を何度も使えるようにすると、式のどこが変わりますか。','同じ部品でも重ねる順番を変えると、印象はどう変わりますか。気に入った並べ方をさがしましょう。']
 },
 check(){const v=[];for(const order of['perm','comb'])for(const again of[false,true])for(const [n,r] of[[5,3],[4,4],[6,2]]){const p={n,r,order,again},l=list(p);v.push([`数え上げと式 ${order} ${again} ${n},${r}`,l.length===total(p)&&new Set(l.map(String)).size===l.length])}return v}
}};
