// 速さの光跡：たくさんの光が同時に出発する。同じ時間でも、速さがちがえば進む道のりがちがい、先頭をつなぐと花になる
export default ({TAU,PI,clamp,mix,css,blend,glow,num,noise,smooth,fract,mod})=>{
 const go=(v,s)=>v*s;
 // となり合う光の速さは、A と B の間を行ったり来たりする
 const speed=(p,u)=>mix(p.va,p.vb,.5-.5*Math.cos(u*TAU*p.rep));
 return {
 hint:'押すと、もう一度スタートします',colors:['#4be3ff','#5b7bff','#c06bff','#ff6f9f','#ffd28a'],glow:.75,still:5.6,
 params:[
  {k:'mode',ja:'くらべるもの',type:'pick',opts:[['speed','速さ'],['crowd','こみぐあい'],['rate','割合']],v:'speed',main:true},
  {k:'va',ja:'1つめの速さ',min:1,max:20,v:16,unit:'m/秒',main:true,nice:[3,20],if:p=>p.mode==='speed'},
  {k:'vb',ja:'2つめの速さ',min:1,max:20,v:7,unit:'m/秒',main:true,nice:[3,20],if:p=>p.mode==='speed'},
  {k:'T',ja:'走る時間',min:1,max:10,v:5,unit:'秒',main:true,nice:[3,7],if:p=>p.mode==='speed'},
  {k:'rep',ja:'花びらの数',min:1,max:16,v:6,main:true,nice:[2,12],if:p=>p.mode==='speed'},
  {k:'form',ja:'道の形',type:'pick',opts:[['round','まん中から'],['straight','まっすぐ']],v:'round',main:true,if:p=>p.mode==='speed'},
  {k:'na',ja:'左の光の数',min:1,max:120,v:60,unit:'こ',main:true,nice:[20,110],if:p=>p.mode==='crowd'},
  {k:'sa',ja:'左の面積',min:1,max:30,v:12,unit:'m²',main:true,nice:[4,30],if:p=>p.mode==='crowd'},
  {k:'nb',ja:'右の光の数',min:1,max:120,v:72,unit:'こ',main:true,nice:[20,110],if:p=>p.mode==='crowd'},
  {k:'sb',ja:'右の面積',min:1,max:30,v:24,unit:'m²',main:true,nice:[4,30],if:p=>p.mode==='crowd'},
  {k:'pct',ja:'百分率',min:0,max:100,v:35,unit:'%',main:true,nice:[10,90],if:p=>p.mode==='rate'},
  {k:'base',ja:'もとにする量',min:10,max:500,step:10,v:200,unit:'人',main:true,if:p=>p.mode==='rate'},
  {k:'lanes',ja:'光のすじの数',min:40,max:360,step:20,v:220,nice:[140,320],if:p=>p.mode==='speed'},
  {k:'bend',ja:'道のうねり',min:0,max:1,step:.05,v:.35},
 ],
 presets:[
  {ja:'十二まいの光',p:{va:20,vb:12,T:4,rep:12,lanes:300,bend:.1},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'かたむくゴール',p:{form:'straight',va:18,vb:6,rep:1,lanes:160,T:6},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'同じ速さ',p:{va:12,vb:12,T:6,lanes:200,bend:.9},colors:['#2be0a8','#0fd4ff','#2b7bff','#5b5bff','#b6f5ff']},
  {ja:'ほたるの部屋',p:{mode:'crowd',na:110,sa:20,nb:36,sb:9},colors:['#b7f06a','#4be38a','#23c4a7','#f6e58d','#ffe9a8']},
  {ja:'百本の光',p:{mode:'rate',pct:62},colors:['#ffd773','#ffb347','#ff7a5c','#ff5d8f','#fff1c9']}],
 create(a){let T0=0;
  const clock=t=>{const p=a.p,all=p.T+2.4,q=mod(t-T0,all);return{s:Math.min(q,p.T),fade:1-smooth(p.T+1.5,all,q),q}};
  const room=()=>{const p=a.p,L=a.w>=a.h,k=Math.min(L?a.w*.86:a.w*1.5,(L?1.5:.82*a.h))/Math.sqrt(Math.max(p.sa,p.sb));return[[a.e.sa,p.na,0],[a.e.sb,p.nb,3]].map(([s,n,c],i)=>{const e=Math.sqrt(s)*k,o=i?1:-1;return{x:L?o*a.w*.48:0,y:L?0:o*a.h*.48,e,n,c,k}})};
  return {
  replay(){T0=a.t},down(){T0=a.t},facts(){return{s:clock(a.t).s}},
  draw(g,t){const p=a.p,W=[255,255,255];g.globalCompositeOperation='lighter';
   if(p.mode==='speed'){const {s,fade}=clock(t),n=a.small?Math.min(p.lanes,160):p.lanes,far=Math.max(p.va,p.vb)*p.T,round=p.form==='round',P={va:a.e.va,vb:a.e.vb,rep:p.rep},R=round?Math.min(a.w,a.h)*(a.w>a.h?1.12:1)*.93:a.w*1.86,k=R/far,al=clamp(130/n,.45,1),head=glow(W);
    // i番目のすじの上で、道のり d だけ進んだ所
    const at=(i,d)=>{const f=d*k;if(round){const q=(i+.5)/n*TAU-PI/2+a.e.bend*1.1*Math.sin(f*2.6);return[Math.cos(q)*f*(a.w>a.h?1:1),Math.sin(q)*f]}return[-a.w*.93+f,((i+.5)/n*2-1)*a.h*.93+a.e.bend*.09*Math.sin(f*3+i/n*5)*Math.min(1,f*2)]};
    const secs=[];for(let i=0;i<n;i++){const u=(i+.5)/n,v=speed(P,u),d=go(v,s),c=a.line(p.va===p.vb?u:(v-Math.min(p.va,p.vb))/(Math.abs(p.va-p.vb)||1)),m=a.small?8:14,E=at(i,d);const G=g.createLinearGradient(...at(i,0),E[0]+1e-4,E[1]);G.addColorStop(0,css(c,.05*al*fade));G.addColorStop(.7,css(c,.42*al*fade));G.addColorStop(1,css(blend(c,W,.5),.95*al*fade));g.beginPath();for(let j=0;j<=m;j++){const q=at(i,d*j/m);j?g.lineTo(...q):g.moveTo(...q)}g.strokeStyle=G;g.lineWidth=a.l*1.15;g.stroke();glow(c)(g,...E,.034,.8*fade);if(i%2===0)head(g,...E,.014,fade);
     // 同じ道の上を、同じ速さで追いかける小さな光
     const f=fract(t*.35+i*.618)*d;if(i%3===0)glow(c)(g,...at(i,f),.016,.8*fade);for(let j=1;j<s;j++)(secs[j]||=[]).push(at(i,go(v,j)))}
    // 1秒ごとの場所
    secs.forEach((l,j)=>{if(!l)return;g.beginPath();l.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));if(round)g.closePath();g.strokeStyle=css(W,.32*fade);g.lineWidth=a.l;g.stroke()})}
   else if(p.mode==='crowd'){for(const r of room()){const h=r.e/2,c=a.k(r.c),m=Math.round(Math.sqrt(1));g.strokeStyle=css(blend(c,W,.3),.8);g.lineWidth=a.l*1.5;g.strokeRect(r.x-h,r.y-h,r.e,r.e);const F=g.createRadialGradient(r.x,r.y,0,r.x,r.y,h*1.4);F.addColorStop(0,css(c,.16));F.addColorStop(1,css(c,.03));g.fillStyle=F;g.fillRect(r.x-h,r.y-h,r.e,r.e);
      const S=glow(blend(c,a.k(4),.35)),pos=(i,T)=>{const b=(o)=>{const q=noise(i*3.7+o,T*.16+i,o)*1.25+.62*noise(i*9.1+o*5,3.3,i)*1.2;return(Math.abs(mod(q*1.6,4)-2)-1)*(h-.03)};return[r.x+b(0),r.y+b(7)]};
      for(let i=0;i<r.n;i++){g.beginPath();for(let j=0;j<10;j++){const q=pos(i,t-j*.16*(1+a.e.bend*2));j?g.lineTo(...q):g.moveTo(...q)}g.strokeStyle=css(c,.4);g.lineWidth=a.l*1.2;g.stroke();const q=pos(i,t);S(g,...q,.055,.95);glow(W)(g,...q,.02,1)}}}
   else{const R=Math.min(a.w,a.h)*.93,lit=a.e.pct;for(let i=0;i<100;i++){const on=clamp(lit-i),q0=i/100*TAU-PI/2,c=a.line(i/99),pt=f=>{const q=q0+a.e.bend*.9*Math.sin(f*2.8+t*.12);return[Math.cos(q)*R*f,Math.sin(q)*R*f]};g.beginPath();for(let j=0;j<=16;j++){const v=pt(.14+.8*j/16*(on?1:.72));j?g.lineTo(...v):g.moveTo(...v)}g.strokeStyle=css(on?c:a.k(1),on?.3+.55*on:.13);g.lineWidth=a.l*(on?2.2:1);g.stroke();const E=pt(on?.94:.716);if(on){glow(c)(g,...E,.07,on);for(let j=0;j<3;j++)glow(blend(c,W,.4))(g,...pt(.14+.8*fract(t*.16+j/3+i*.377)),.035,.9*on)}else{g.strokeStyle=css(a.k(1),.4);g.beginPath();g.arc(...E,.007,0,TAU);g.stroke()}}glow(a.k(0))(g,0,0,.3,.6)}},
  guide(g,label){const p=a.p;if(p.mode==='speed'){const {s}=clock(a.t),R=Math.min(a.w,a.h)*(a.w>a.h?1.12:1)*.93;label('t',p.form==='round'?0:-a.w*.75,p.form==='round'?0:-a.h*.9,`${num(s,1)}\\,\\text{秒}`,{size:1.1})}
   else if(p.mode==='crowd')room().forEach((r,i)=>{label('s'+i,r.x,r.y-r.e/2-.06>-a.h+.05?r.y-r.e/2-.06:r.y-r.e/2+.07,`${i?p.sb:p.sa}\\,\\mathrm{m^2}`);g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=a.g;g.strokeRect(r.x-r.k/2,r.y-r.k/2,r.k,r.k);if(r.k>.12)label('one'+i,r.x,r.y,'1\\,\\mathrm{m^2}',{size:.7})});
   else label('p',0,0,`${p.pct}\\%`,{size:1.3})}
 }},
 learn:{live:true,
  about:'同じ時間や、同じ{広|ひろ}さにそろえると、くらべられます。',
  tex(p,f){if(p.mode==='speed'){const s=f?.s??p.T;return[{note:'道のり＝速さ×時間',tex:`\\begin{aligned}${p.va}\\times ${p.T}&=${go(p.va,p.T)}\\ (\\mathrm{m})\\\\${p.vb}\\times ${p.T}&=${go(p.vb,p.T)}\\ (\\mathrm{m})\\end{aligned}`},{note:'今、光が進んだ道のり（{約|やく}）',tex:`${num(s,1)}\\text{秒で }${num(p.va*s,0)}\\,\\mathrm{m}\\text{ と }${num(p.vb*s,0)}\\,\\mathrm{m}`},{note:'1つめの速さを、分速と時速で表すと',tex:`\\text{分速}${p.va*60}\\,\\mathrm{m},\\quad \\text{時速}${num(p.va*3.6,1)}\\,\\mathrm{km}`}]}
   if(p.mode==='crowd'){const x=p.na/p.sa,y=p.nb/p.sb,e=v=>Math.abs(v-+v.toFixed(2))<1e-9?'=':'\\fallingdotseq ';return[{note:'1m²あたりの{数|かず}（左）',tex:`${p.na}\\div ${p.sa}${e(x)}${num(x)}\\ (\\text{こ})`},{note:'1m²あたりの{数|かず}（右）',tex:`${p.nb}\\div ${p.sb}${e(y)}${num(y)}\\ (\\text{こ})`},{note:Math.abs(x-y)<1e-9?'こみぐあいは同じです':x>y?'左の方がこんでいます':'右の方がこんでいます'}]}
   return[{note:'{百分率|ひゃくぶんりつ}を小数で表すと',tex:`${p.pct}\\%=${num(p.pct/100)}`},{note:`${p.base}人の ${p.pct}% は`,tex:`${p.base}\\times ${num(p.pct/100)}=${num(p.base*p.pct/100,1)}\\ (\\text{人${p.base*p.pct%100?'分':''}})`}]},
  table(p){if(p.mode==='speed'){const s=[1,2,3,4,5,6];return{head:['時間(秒)',...s],rows:[['1つめ(m)',...s.map(v=>p.va*v)],['2つめ(m)',...s.map(v=>p.vb*v)]]}}if(p.mode==='crowd')return{head:['','左','右'],rows:[['光の{数|かず}',p.na,p.nb],['{面積|めんせき}(m²)',p.sa,p.sb],['1m²あたり(こ)',num(p.na/p.sa),num(p.nb/p.sb)]]};return{head:['{割合|わりあい}','10%','25%','50%','75%','100%'],rows:[['人{数|ずう}',...[10,25,50,75,100].map(v=>num(p.base*v/100,1))]]}},
  ask:['時間を2倍にすると、道のりは何倍になりますか。','左と右のこみぐあいを同じにするには、どうすればよいですか。','200人の35%と、350人の20%は、どちらが多いですか。']
 },
 check(){let ok=true;for(let v=1;v<=20;v++)for(let s=1;s<10;s++)ok&&=go(v,2*s)===2*go(v,s)&&go(v,s)/s===v;const p={va:16,vb:7,rep:6};return[['道のりは時間に比例',ok],['花びらの先とくぼみが2つの速さ',speed(p,0)===16&&Math.abs(speed(p,1/12)-7)<1e-9]]}
}};
