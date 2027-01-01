// 数列の花：第n項（または和）を中心からの距離にして、一定の角度ずつ回しながら粒を置く
export default ({TAU,GOLD,clamp,rad,mod,num,signed,paren,smooth,easeOut,glow,css})=>{
 const term=(p,n)=>p.kind==='ap'?p.a+(n-1)*p.d:p.a*Math.pow(p.r,n-1);
 const sum=(p,n)=>p.kind==='ap'?n*(2*p.a+(n-1)*p.d)/2:Math.abs(p.r-1)<1e-9?p.a*n:p.a*(1-Math.pow(p.r,n))/(1-p.r);
 const dist=(p,n)=>p.rule==='sum'?Math.abs(sum(p,n)):p.rule==='area'?Math.sqrt(Math.abs(term(p,n))):Math.abs(term(p,n));
 return {
 hint:'横になぞると、花の巻き方が変わります',colors:['#2de2c5','#6fd3ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.42,still:9,
 params:[
  {k:'kind',ja:'数列',type:'pick',opts:[['ap','等差数列'],['gp','等比数列']],v:'ap',main:true},
  {k:'a',ja:'初項',tex:'a',min:1,max:20,v:1,main:true,nice:[1,6]},
  {k:'d',ja:'公差',tex:'d',min:-3,max:5,step:.5,v:1,main:true,if:p=>p.kind==='ap',nice:[.5,4]},
  {k:'r',ja:'公比',tex:'r',min:.9,max:1.1,step:.001,v:1.012,main:true,if:p=>p.kind==='gp',nice:[.985,1.03]},
  {k:'n',ja:'項数',tex:'n',min:5,max:800,v:420,main:true,nice:[160,640]},
  {k:'turn',ja:'1つごとに回す角度',tex:'\\theta',unit:'°',min:0,max:180,step:.1,v:137.5,main:true},
  {k:'rule',ja:'中心からの距離',type:'pick',opts:[['area','円の面積が項'],['term','項そのもの'],['sum','項の和']],v:'area',learn:true},
  {k:'look',ja:'粒の形',type:'pick',opts:[['petal','花びら'],['dot','光の粒'],['thread','糸']],v:'petal',main:true},
  {k:'size',ja:'粒の大きさ',min:.3,max:2.5,step:.05,v:1,nice:[.6,1.6]},
  {k:'wave',ja:'光の波',min:0,max:1,step:.05,v:.6},
 ],
 presets:[
  {ja:'ひまわり',p:{look:'dot',n:700,a:1,d:1}},
  {ja:'巻き貝',p:{kind:'gp',r:1.014,n:380,turn:137.5,rule:'term',size:1.4},colors:['#5b5bff','#2b7bff','#0fd4ff','#2be0a8','#b6f5ff']},
  {ja:'星の糸',p:{look:'thread',n:260,turn:144.4,rule:'term'},colors:['#ffffff','#cfe4f2','#8fb7ff','#b48cff','#ff8fd8']},
  {ja:'七つの腕',p:{look:'petal',n:320,turn:51.2,rule:'area',size:1.5},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'和でひらく',p:{rule:'sum',n:240,look:'petal',turn:137.5,size:1.6},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']}],
 create(a){let grow=0,from=null;return {
  replay(){grow=0},
  step(dt){grow+=dt},
  down(x,y,id){from??={id,x}},move(x,y,id){if(from?.id!==id)return;a.set('turn',mod(a.p.turn+(x-from.x)*14,180));from.x=x},up(){from=null},
  draw(g,t){
   const p={...a.p,a:a.e.a,d:a.e.d,r:a.e.r},n=Math.round(a.e.n),th=rad(a.e.turn),sz=a.e.size;let top=0;for(let i=1;i<=n;i++)top=Math.max(top,dist(p,i));top=top||1;
   const R=Math.min(a.w,a.h,1.25)*.93,show=n*easeOut(grow/5),sp=t*.05,cell=R/Math.sqrt(n);g.globalCompositeOperation='lighter';
   const pts=[];for(let i=1;i<=Math.min(n,Math.ceil(show));i++){const r=dist(p,i)/top*R,q=i*th+sp;pts.push([Math.cos(q)*r,Math.sin(q)*r,r/R,q,clamp(show-i+1)])}
   if(p.look==='thread'){g.lineWidth=a.l*1.1*sz;for(let i=1;i<pts.length;i++){const [x,y,s]=pts[i],o=pts[i-1],w=.5+.5*Math.sin(s*9-t*1.4+i*.02);g.strokeStyle=css(a.line(s),(.28+.5*w*p.wave)*pts[i][4]);g.beginPath();g.moveTo(o[0],o[1]);g.lineTo(x,y);g.stroke()}}
   pts.forEach(([x,y,s,q,on],j)=>{const c=a.line(s),w=(1-p.wave)+p.wave*(.35+.95*Math.pow(.5+.5*Math.sin(s*8-t*1.5+Math.sin(q*3)*.6),2)),z=cell*sz*(.55+.75*s)*on;
    if(p.look==='dot')glow(c)(g,x,y,z*2.1,w);
    else if(p.look==='thread')glow(c)(g,x,y,z*.9,w);
    else{g.globalCompositeOperation='source-over';const L=z*2,B=z*.8,cs=Math.cos(q),sn=Math.sin(q),P=(u,v)=>[x+cs*u-sn*v,y+sn*u+cs*v];const A=P(-L*.55,0),D=P(L,0),e=P(L*.15,B),f=P(L*.15,-B),e2=P(L*.7,B*.7),f2=P(L*.7,-B*.7);
     g.beginPath();g.moveTo(...A);g.bezierCurveTo(...e,...e2,...D);g.bezierCurveTo(...f2,...f,...A);g.fillStyle=css(c,.3+.42*w);g.fill();g.strokeStyle=css([c[0]*.6+102,c[1]*.6+102,c[2]*.6+102],.3+.5*w);g.lineWidth=a.l*.9;g.stroke()}});
  },
  guide(g,label){const p=a.p,n=a.p.n;let top=0;for(let i=1;i<=n;i++)top=Math.max(top,dist(p,i));const R=Math.min(a.w,a.h,1.25)*.93;g.strokeStyle='rgba(255,255,255,.5)';g.setLineDash([a.g*4,a.g*5]);
   [1,Math.max(2,Math.round(n/4)),n].forEach((i,j)=>{const r=dist(p,i)/(top||1)*R,q=i*rad(p.turn)+a.t*.05;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();label('n'+j,Math.cos(q)*r,Math.sin(q)*r-.05,p.rule==='sum'?`S_{${i}}`:`a_{${i}}`)});g.setLineDash([])}
 }},
 learn:{
  about:'1番目から順に、同じ角度ずつ回しながら粒を置いています。中心からの距離が数列です。',
  tex(p){const n=p.n;return p.kind==='ap'?[{note:'一般項',tex:`a_n = ${num(p.a)} + (n-1)\\times ${paren(p.d)}`},{note:'初項から第n項までの和',tex:`S_n = \\dfrac{n\\{2\\times ${num(p.a)}+(n-1)\\times ${paren(p.d)}\\}}{2}`},{note:`n = ${n} のとき`,tex:`a_{${n}} = ${num(term(p,n))},\\quad S_{${n}} = ${num(sum(p,n))}`}]
   :[{note:'一般項',tex:`a_n = ${num(p.a)}\\times ${num(p.r,3)}^{\\,n-1}`},{note:'初項から第n項までの和',tex:Math.abs(p.r-1)<1e-9?`S_n = ${num(p.a)}\\,n`:`S_n = \\dfrac{${num(p.a)}\\,(1-${num(p.r,3)}^{\\,n})}{1-${num(p.r,3)}}`},{note:`n = ${n} のとき`,tex:`a_{${n}} \\fallingdotseq ${num(term(p,n))},\\quad S_{${n}} \\fallingdotseq ${num(sum(p,n))}`}]},
  table:p=>({head:['$n$','$a_n$','$S_n$'],rows:[1,2,3,4,5,10,50,100].filter(n=>n<=p.n).map(n=>[n,num(term(p,n)),num(sum(p,n))])}),
  ask:['等差数列と等比数列で、花の外側の広がり方はどう違いますか。','公差を0、または公比を1にすると、どんな形になりますか。それはなぜですか。','角度を 90° や 120° にすると、腕は何本になりますか。'],
 },
 check(){const g={kind:'gp',a:3,r:1.05},q={kind:'ap',a:2,d:-1.5};let s=0,u=0;for(let i=1;i<=40;i++){s+=term(g,i);u+=term(q,i)}return[['等比の和',Math.abs(s-sum(g,40))<1e-6],['等差の和',Math.abs(u-sum(q,40))<1e-9],['公比1の和',sum({kind:'gp',a:3,r:1},7)===21]]}
}};
