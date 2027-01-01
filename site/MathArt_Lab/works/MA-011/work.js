// 色水のストライプ：同じ量の色水を何回も注ぐ。1回分が1本のしまになり、器がいっぱいになると次の器へ進む
export default ({TAU,PI,clamp,mix,css,blend,glow,noise,num,easeOut})=>{
 const lit=n=>{const L=Math.floor(n/10),d=n%10;return L?`${L}\\,\\text{L}${d?`\\ ${d}\\,\\text{dL}`:''}`:`${d}\\,\\text{dL}`};
 const hour=m=>{const h=Math.floor(m/60),r=m%60;return h?`${h}\\,\\text{時間}${r?`\\ ${r}\\,\\text{分}`:''}`:`${r}\\,\\text{分}`};
 const meter=c=>{const m=Math.floor(c/100),r=c%100;return m?`${m}\\,\\text{m}${r?`\\ ${r}\\,\\text{cm}`:''}`:`${r}\\,\\text{cm}`};
 // 注いだ水を器に分ける。1つの器に cap dL まで。[器, 下, 上, 何回め]
 const layers=(dl,n,cap)=>{const o=[];for(let i=0;i<n;i++){let a=i*dl,b=a+dl;while(a<b){const k=Math.floor(a/cap),e=Math.min(b,(k+1)*cap);o.push([k,a-k*cap,e-k*cap,i]);a=e}}return o};
 const CM=2; // 1dL で水の高さが 2cm の、想ぞうの入れもの
 return {
 hint:'おすと、色水を1回そそぎます',colors:['#ff5d8f','#ffb347','#ffe66b','#3ddc97','#38b6ff','#8a6bff'],glow:.22,still:9,
 params:[
  {k:'dl',ja:'1回のりょう',min:1,max:10,v:3,unit:'dL',main:true,nice:[1,6]},
  {k:'n',ja:'そそぐ回数',min:1,max:24,v:16,unit:'回',main:true,nice:[8,24]},
  {k:'cap',ja:'入れものの大きさ',type:'pick',opts:[[5,'5dL'],[10,'1L'],[20,'2L']],v:10,main:true},
  {k:'min',ja:'1回にかかる時間',min:1,max:30,v:5,unit:'分',main:true},
  {k:'form',ja:'入れものの形',type:'pick',opts:[['tube','まっすぐ'],['wave','なみ'],['stair','ますがた']],v:'tube',main:true},
  {k:'again',ja:'はじめから そそぐ',type:'action',main:true,run:a=>a.set('go',a.p.go+1)},
  {k:'slosh',ja:'水のゆれ',min:0,max:1,step:.05,v:.5},
  {k:'mix',ja:'色のまざり',min:0,max:1,step:.05,v:.3,nice:[0,.7]},
  {k:'scale',ja:'目もり',type:'toggle',v:true},
  {k:'go',ja:'はじめから',type:'data',v:0,clean:v=>Number.isFinite(v)?Math.round(v)%1000:undefined},
 ],
 presets:[
  {ja:'にじの塔',p:{dl:2,n:24,cap:10,mix:.6},colors:['#ff4d5a','#ff9a3c','#ffe14d','#3fdc8a','#3aa8ff','#9a6bff']},
  {ja:'深い海',p:{dl:5,n:20,cap:20,form:'wave',slosh:.9},colors:['#0b5cff','#0fa8ff','#2de2d5','#5b5bff','#a8f0ff','#1f7ad8']},
  {ja:'夕やけソーダ',p:{dl:4,n:15,cap:10,form:'stair'},colors:['#ff5a3c','#ff8a5c','#ffc861','#ff6fa8','#a05cff','#ffe0b0']},
  {ja:'小さなびん',p:{dl:1,n:24,cap:5,mix:.1},colors:['#c79bff','#ffb0d8','#fff0b8','#a8f0d8','#9ad0ff','#ffd0b8']}],
 create(a){let vol=0,T=0,ripple=0,tilt=0,tv=0,last=null,go=null,shown=0;
  const place=()=>{const p=a.p,m=Math.max(1,Math.ceil(p.dl*p.n/p.cap));let best=null;const W=a.w*1.84,H=a.h*1.62;for(let c=1;c<=m;c++){const r=Math.ceil(m/c),h=Math.min(H/r-(r>1?.12:0),1.45),w=Math.min(W/c*.8,h*.62,.62),v=w*Math.min(h,w*3.6);if(!best||v>best.v)best={c,r,w,h:Math.min(h,w*3.6),v}}const {c,r,w,h}=best,gx=Math.min(W/c,w*1.45),gy=h+.14;return{m,w,h,at:k=>{const row=Math.floor(k/c),inrow=row===r-1?m-c*(r-1):c;return[(k%c-(inrow-1)/2)*gx,(row-(r-1)/2)*gy+h/2+.05]}}};
  const half=(w,s)=>a.p.form==='wave'?w/2*(.86+.14*Math.sin(s*TAU*1.5+1)):a.p.form==='stair'?w/2*(s<.34?.74:s<.67?.87:1):w/2;
  const glass=(g,x,y,w,h,s0,s1,wob,f)=>{const n=16;g.beginPath();for(let i=0;i<=n;i++){const s=mix(s0,s1,i/n),z=x-half(w,s)*f;i?g.lineTo(z,y-s*h):g.moveTo(z,y-s*h)}if(wob)for(let i=0;i<=14;i++){const u=i/7-1;g.lineTo(x+u*half(w,s1)*f,y-s1*h+wob(u))}for(let i=n;i>=0;i--){const s=mix(s0,s1,i/n);g.lineTo(x+half(w,s)*f,y-s*h)}g.closePath()};
  return {
  replay(){vol=0},facts:()=>({vol:Math.min(vol,a.p.dl*a.p.n)}),
  step(dt){T+=dt;const p=a.p,all=p.dl*p.n;if(go!==p.go){if(go!==null)vol=0;go=p.go}if(vol<all){const sp=Math.max(all/9,2.2);vol=Math.min(all,vol+dt*sp);ripple=Math.min(1,ripple+dt*3)}else{if(vol>all)vol=Math.max(all,vol-dt*Math.max(8,(vol-all)*3));ripple*=Math.exp(-dt*1.2)}tv+=(-tilt*26-tv*1.6)*dt;tilt+=tv*dt},
  down(x,y){last={x,d:0}},move(x,y){if(!last)return;tv+=(x-last.x)*2.2*a.p.slosh;last.d+=Math.abs(x-last.x);last.x=x},up(){if(last&&last.d<.05&&a.p.n<24)a.set('n',a.p.n+1);last=null},
  draw(g,t){const p=a.p,{m,w,h,at}=place(),L=layers(p.dl,p.n,p.cap),all=p.dl*p.n,wh=[255,255,255],sl=a.e.slosh;g.globalCompositeOperation='lighter';
   // うしろのゆらめき
   for(let i=0;i<22;i++){g.beginPath();for(let j=0;j<=50;j++){const x=(j/25-1)*a.w,y=(i/21*2-1)*a.h+.07*noise(x*1.1+i*.3,i*.25,t*.12);j?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=css(a.c(i/22+t*.01),.1);g.lineWidth=a.l;g.stroke()}
   for(let k=0;k<m;k++){const [x,y]=at(k),now=clamp(vol-k*p.cap,0,p.cap),wob=u=>sl*(.012*Math.sin(u*4+t*2+k)+.006*Math.sin(u*9-t*2.7))*(1+ripple*1.6)*Math.min(1,w*2)+tilt*u*w*.5;
    const G0=g.createLinearGradient(x-w/2,0,x+w/2,0);G0.addColorStop(0,css(wh,.1));G0.addColorStop(.2,css(wh,.015));G0.addColorStop(.8,css(wh,.015));G0.addColorStop(1,css(wh,.1));glass(g,x,y,w,h,0,1,null,1);g.fillStyle=G0;g.fill();
    g.globalCompositeOperation='source-over';for(const [q,a0,a1,i] of [...L].reverse()){if(q!==k)continue;const top=Math.min(a1,now);if(top<=a0)continue;const s0=a0/p.cap,s1=top/p.cap,C=a.k(i),N=a.k(i+1),P=a.k(i+a.k.length+5),surf=top>=now-1e-6;const G=g.createLinearGradient(0,y-s0*h,0,y-(a1/p.cap)*h),e=a.e.mix*.5;G.addColorStop(0,css(blend(C,i?a.k(i-1):C,e),.8));G.addColorStop(.12+e*.4,css(C,.72));G.addColorStop(1-.12-e*.4,css(C,.62));G.addColorStop(1,css(i<p.n-1?blend(C,N,e):C,.8));glass(g,x,y,w,h,Math.max(0,s0-.05),s1,wob,.955);g.fillStyle=G;g.fill();
     g.save();g.clip();g.globalCompositeOperation='lighter';g.beginPath();const lines=Math.max(2,Math.round((s1-s0)*h/.022));for(let j=0;j<lines;j++){const s=mix(s0,s1,(j+.5)/lines);for(let u=0;u<=18;u++){const U=u/9-1,X=x+U*w/2,Y=y-s*h+.018*noise(X*4+i*3,s*7+k,t*.3)+tilt*U*w*.5*s;u?g.lineTo(X,Y):g.moveTo(X,Y)}}g.strokeStyle=css(blend(C,wh,.35),.22);g.lineWidth=a.l;g.stroke();g.restore();
     g.globalCompositeOperation='lighter';g.beginPath();for(let u=0;u<=14;u++){const U=u/7-1,X=x+U*half(w,s1)*.955,Y=y-s1*h+wob(U);u?g.lineTo(X,Y):g.moveTo(X,Y)}g.strokeStyle=css(blend(C,wh,.65),surf?.95:.5);g.lineWidth=a.l*(surf?2.2:1.2);g.stroke();g.globalCompositeOperation='source-over'}
    g.globalCompositeOperation='lighter';
    // 注ぐ水
    if(vol<all&&now<p.cap&&vol>=k*p.cap&&vol<(k+1)*p.cap){const C=a.k(Math.floor(vol/p.dl)),y1=y-now/p.cap*h,y0=y-h-.4;for(let i=0;i<7;i++){const o=(i/6-.5)*w*.09;g.beginPath();for(let j=0;j<=16;j++){const s=j/16,X=x+o*(1-.5*s)+.006*Math.sin(s*14-t*13+i),Y=mix(y0,y1,s);j?g.lineTo(X,Y):g.moveTo(X,Y)}g.strokeStyle=css(blend(C,wh,.35),.75);g.lineWidth=a.l*2;g.stroke()}glow(C)(g,x,y1,w*.55,.8);for(let i=0;i<8;i++){const s=(t*1.7+i*.37)%1,q=(i-3.5)*w*.11;glow(C)(g,x+q*s*1.1,y1-.16*s*(1-s)*4*w*2,.014,1-s)}}
    // あわ
    for(let i=0;i<6;i++){const s=(t*.11+i*.171+k*.31)%1,v=s*now/p.cap;if(now>.4){g.beginPath();g.arc(x+noise(i*5+k,t*.3)*w*.36,y-v*h,.004+.006*((i*3)%4)/4,0,TAU);g.strokeStyle=css(wh,.5*Math.sin(s*PI));g.lineWidth=a.l;g.stroke()}}
    // ガラス
    glass(g,x,y,w,h,0,1,null,1);g.strokeStyle=css(wh,.62);g.lineWidth=a.l*1.5;g.stroke();g.beginPath();for(let i=0;i<=16;i++){const s=.06+i/16*.86,X=x-half(w,s)*.8;i?g.lineTo(X,y-s*h):g.moveTo(X,y-s*h)}g.strokeStyle=css(wh,.34);g.lineWidth=w*.03;g.stroke();g.beginPath();g.ellipse(x,y+.012,w*.5,.012,0,0,TAU);g.strokeStyle=css(a.k(k),.6);g.lineWidth=a.l*2;g.stroke();
    if(p.scale){g.beginPath();for(let i=1;i<p.cap;i++){const s=i/p.cap,big=i%5===0,X=x+half(w,s);g.moveTo(X,y-s*h);g.lineTo(X-w*(big?.22:.12),y-s*h)}g.strokeStyle=css(wh,.75);g.lineWidth=a.l*1.2;g.stroke()}}},
  guide(g,label){const p=a.p,{m,w,h,at}=place(),all=p.dl*p.n;for(let k=0;k<m;k++){const [x,y]=at(k),v=clamp(all-k*p.cap,0,p.cap);if(m<=12)label('g'+k,x,y-h-.055,lit(v),{size:Math.min(1,.55+w)});if(k===0&&w>.2)for(const i of p.cap===20?[5,10,15]:[Math.floor(p.cap/2)])label('m'+i,x-w*.24,y-i/p.cap*h,lit(i),{size:.8,color:'#ffd27a'})}}
 }},
 learn:{
  about:'1Lは10dLです。水の{量|りょう}や高さは、画面の中だけの{想|そう}ぞうの{数|かず}です。',
  tex(p){const v=p.dl*p.n,t=p.min*p.n,c=v*CM;return[{note:`${p.dl}dLを ${p.n}回 そそぐと`,tex:`${p.dl}\\times ${p.n}=${v}\\quad ${v}\\,\\text{dL}${v>=10?`=${lit(v)}`:''}`},{note:`1回 ${p.min}分で ${p.n}回。かかる時間は`,tex:`${t}\\,\\text{分}${t>=60?`=${hour(t)}`:''}`},{note:`まっすぐな1本の入れものなら、水の高さは（1dLで ${CM}cm）`,tex:`${c}\\,\\text{cm}${c>=100?`=${meter(c)}`:''}`}]},
  table:()=>({head:['はかるもの','小さい{単位|たんい}','大きい{単位|たんい}'],rows:[['かさ','$1000\\,\\text{mL}=10\\,\\text{dL}$','$1\\,\\text{L}$'],['長さ','$100\\,\\text{cm}$','$1\\,\\text{m}$'],['時間','$60\\,\\text{分}$','$1\\,\\text{時間}$']]}),
  ask:['1回5dLで、ちょうど2Lになるのは 何回めですか。','かかる時間が ちょうど1時間になる組み合わせを、2つ見つけましょう。','「入れものの形」をかえても、水のかさは同じですか。']
 },
 check(){let ok=true;for(let d=1;d<=10;d++)for(let n=1;n<=24;n++)for(const c of[5,10,20]){const L=layers(d,n,c);ok&&=L.reduce((s,q)=>s+q[2]-q[1],0)===d*n&&L.every(q=>q[2]<=c&&q[1]>=0)}return[['器に分けても水の量は変わらない',ok]]}
}};
