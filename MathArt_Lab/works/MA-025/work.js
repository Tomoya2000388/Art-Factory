// 倍数モザイク：1から順に数を並べ、2つの数の倍数に別々の色と形を重ねる
export default ({TAU,PI,clamp,mod,gcd,lcm,css,glow,smooth,rad})=>({
 hint:'ますを押すと、その数の倍数が光ります',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.5,still:7,
 params:[
  {k:'m',ja:'1つめの数',min:2,max:20,v:3,main:true,nice:[2,9]},
  {k:'n',ja:'2つめの数',min:2,max:20,v:4,main:true,nice:[2,13]},
  {k:'cols',ja:'1列にならべる数',min:5,max:48,v:33,main:true,nice:[14,40]},
  {k:'form',ja:'ならべ方',type:'pick',opts:[['grid','織物'],['ring','円'],['spiral','うずまき']],v:'grid',main:true},
  {k:'shape',ja:'もようの形',type:'pick',opts:[['cross','十字の糸'],['round','まる'],['dia','ひし形']],v:'cross',main:true},
  {k:'size',ja:'もようの大きさ',min:.4,max:2.4,step:.05,v:1.3,nice:[.9,2]},
  {k:'rest',ja:'倍数ではない数も見せる',type:'toggle',v:true},
 ],
 presets:[
  {ja:'円の窓',p:{form:'ring',m:4,n:6,cols:40,shape:'round',size:1.3},colors:['#ff5d8f','#ff9a76','#c79bff','#7cc8ff','#ffe9b8']},
  {ja:'倍数のうず',p:{form:'spiral',m:3,n:5,cols:22,shape:'dia',size:1.7},colors:['#0fd4ff','#2be0a8','#2b7bff','#5b5bff','#ffffff']},
  {ja:'ななめの布',p:{m:5,n:3,cols:31,shape:'dia',size:1.6},colors:['#ff4d3d','#ff8a3c','#ff5fa2','#7a5cff','#ffe08a']},
  {ja:'光の柱',p:{m:4,n:6,cols:24,shape:'round',size:1.5},colors:['#ffd773','#ffb347','#e08b3a','#8fb7c9','#fff1c9']},
  {ja:'細かい網',p:{m:2,n:11,cols:45,shape:'cross',size:1.1},colors:['#4be38a','#23c4a7','#5aa9ff','#b7f06a','#f6e58d']}],
 create(a){let hit=0,when=-9;
  const layout=()=>{const p=a.p,c=p.cols;if(p.form==='grid'){const s=2*a.w/c,rows=Math.max(1,Math.floor(2*a.h/s+.02)),N=Math.min(1500,c*rows),y0=-rows*s/2;return{s,N,at:i=>[-a.w+(i%c+.5)*s,y0+(Math.floor(i/c)+.5)*s,0]}}
   const R=Math.min(a.w,a.h)*.96;if(p.form==='ring'){const rows=clamp(Math.round(c/3.4),4,16),r0=.16*R,s=(R-r0)/rows;return{s:Math.min(s,TAU*R*.66/c),N:c*rows,at:i=>{const r=r0+(Math.floor(i/c)+.5)*s,q=(i%c)/c*TAU-PI/2;return[Math.cos(q)*r,Math.sin(q)*r,q]},scale:i=>.45+.75*(Math.floor(i/c)+.5)/rows}}
   const N=Math.min(1000,c*20),s=R/Math.sqrt(N)*1.75;return{s,N,at:i=>{const r=R*Math.sqrt((i+1)/N),q=(i%c)/c*TAU+i/c*.35-PI/2;return[Math.cos(q)*r,Math.sin(q)*r,q]},scale:i=>.5+.6*Math.sqrt(i/N)}};
  return {
  down(x,y){const L=layout();let b=9,k=-1;for(let i=0;i<L.N;i++){const [u,v]=L.at(i),d=Math.hypot(u-x,v-y);if(d<b){b=d;k=i}}if(b<L.s*1.2){hit=k+1;when=a.t}},
  facts(){return{hit}},
  draw(g,t){const p=a.p,L=layout(),{s,N}=L,sz=a.e.size,both=lcm(p.m,p.n),sweep=mod(t*N/9,N*1.35),A=a.k(0),B=a.k(3),C=a.k(4),D=a.k(1),sA=glow(A),sB=glow(B),sC=glow(C),white=glow([255,255,255]);g.globalCompositeOperation='lighter';
   const mark=(x,y,q,r,c,on,first)=>{const z=r*s*.5;if(p.shape==='round'){g.beginPath();g.arc(x,y,z*(first?1:.62),0,TAU);g.fillStyle=css(c,on*.3);g.fill();g.strokeStyle=css(c,on*.9);g.lineWidth=a.l*1.2;g.stroke()}
     else if(p.shape==='dia'){const u=first?z*1.35:z*.6,v=first?z*.6:z*1.35,k=Math.cos(q),l=Math.sin(q);g.beginPath();g.moveTo(x+k*u,y+l*u);g.lineTo(x-l*v,y+k*v);g.lineTo(x-k*u,y-l*u);g.lineTo(x+l*v,y-k*v);g.closePath();g.fillStyle=css(c,on*.36);g.fill();g.strokeStyle=css(c,on*.8);g.lineWidth=a.l;g.stroke()}
     else{const k=Math.cos(q+(first?0:PI/2)),l=Math.sin(q+(first?0:PI/2)),u=z*1.5;for(let j=-2;j<=2;j++){const o=j*s*.13;g.beginPath();g.moveTo(x-k*u-l*o,y-l*u+k*o);g.lineTo(x+k*u-l*o,y+l*u+k*o);g.strokeStyle=css(c,on*(.95-Math.abs(j)*.27));g.lineWidth=a.l*1.5;g.stroke()}}};
   for(let i=0;i<N;i++){const v=i+1,[x,y,q]=L.at(i),k=(L.scale?.(i)||1),near=Math.exp(-Math.max(0,sweep-i)/(N*.1))*(i<=sweep?1:0),br=.5+.16*Math.sin(x*2.4+y*1.7-t*.8),on=clamp(br+near*.75),m=v%p.m===0,n=v%p.n===0;
    if(m)mark(x,y,q,sz*k,A,on,true);if(n)mark(x,y,q,sz*k,B,on,false);
    if(m&&n){sC(g,x,y,s*sz*k*1.15,.34+.4*near);white(g,x,y,s*sz*k*.42,.5+.3*near)}else if(!m&&!n&&p.rest){g.fillStyle=css(D,.16+.6*near);g.beginPath();g.arc(x,y,s*.06*k,0,TAU);g.fill()}
    if(hit&&v%hit===0){const d=t-when-(v/hit)*.045;if(d>0){const f=Math.exp(-d*.75);if(f>.02)white(g,x,y,s*(1+1.6*(1-f))*k,f)}}}},
  guide(g){const p=a.p,L=layout(),both=lcm(p.m,p.n),px=L.s/a.g;for(let i=0;i<L.N;i++){const v=i+1,[x,y]=L.at(i),k=v%both===0,on=v%p.m===0||v%p.n===0;if(px*(L.scale?.(i)||1)<17&&!k)continue;const z=Math.min(L.s*.42,16*a.g);if(px<10&&v%(both*Math.ceil(12/px)))continue;
     g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.arc(x,y,Math.max(z,7*a.g),0,TAU);g.fill();a.text(g,String(v),x,y,Math.max(z,10*a.g),k?css(a.k(4)):on?'#fff':'rgba(255,255,255,.55)','center',k?700:400)}
   if(hit&&hit<=L.N){const [x,y]=L.at(hit-1);g.strokeStyle='#fff';g.beginPath();g.arc(x,y,L.s*.6,0,TAU);g.stroke()}}
 }},
 learn:{live:true,
  about:'1から{順|じゅん}に数がならんでいます。明るく光る所は、両方の{倍数|ばいすう}（{公倍数|こうばいすう}）です。',
  tex(p,f){const L=lcm(p.m,p.n),G=gcd(p.m,p.n),o=[{note:`${p.m} と ${p.n} の{公倍数|こうばいすう}`,tex:`${[1,2,3,4].map(k=>L*k).join(',\\ ')},\\ \\cdots`},{note:'{最小公倍数|さいしょうこうばいすう}と{最大公約数|さいだいこうやくすう}',tex:`\\text{最小公倍数}=${L},\\quad \\text{最大公約数}=${G}`}];if(f.hit){const d=[];for(let i=1;i<=f.hit;i++)if(f.hit%i===0)d.push(i);o.push({note:`えらんだ数 ${f.hit} の{約数|やくすう}（${f.hit%2?'{奇数|きすう}':'{偶数|ぐうすう}'}）`,tex:d.join(',\\ ')})}return o},
  table:p=>({head:['倍','1','2','3','4','5','6'],rows:[p.m,p.n].map(v=>[v+' の倍数',...[1,2,3,4,5,6].map(k=>v*k)])}),
  ask:['1列にならべる数を、えらんだ数の{倍数|ばいすう}にすると、もようはどうなりますか。','2つの数の{最小公倍数|さいしょうこうばいすう}が、2つの数をかけた数になるのはどんな時ですか。','{偶数|ぐうすう}だけが光るようにするには、どうしますか。'],
  moreTitle:'たしかめ',more:p=>[{note:'2つの数の{積|せき}と、{最大公約数|さいだいこうやくすう}×{最小公倍数|さいしょうこうばいすう}は同じになります',tex:`${p.m}\\times ${p.n}=${p.m*p.n},\\quad ${gcd(p.m,p.n)}\\times ${lcm(p.m,p.n)}=${gcd(p.m,p.n)*lcm(p.m,p.n)}`}]
 },
 check(){let ok=true;for(let m=2;m<21;m++)for(let n=2;n<21;n++){let k=1;while(k%m||k%n)k++;ok&&=k===lcm(m,n)&&gcd(m,n)*k===m*n}return[['最小公倍数・最大公約数',ok]]}
});
