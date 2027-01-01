// 天気のリボン：時こくごとの気温が、オーロラの下のふちになる。季節（4つ）× 場所（2つ）の8本
export default ({clamp,mix,css,blend,glow,noise,num,TAU})=>{
 const S=['春','夏','秋','冬'],P=['海','山'],H=13,lo=-8,hi=40;
 const make=()=>S.flatMap((_,s)=>P.map((_,l)=>Array.from({length:H},(_,i)=>Math.round([15,28,17,5][s]+(l?-6:0)+(l?6.5:3.6)*Math.sin((i*2-9)/24*TAU)+[0,1,-1,0][s]*Math.cos(i*1.7+l)))));
 const clean=v=>Array.isArray(v)&&v.length===8&&v.every(r=>Array.isArray(r)&&r.length===H&&r.every(Number.isFinite))?v.map(r=>r.map(x=>clamp(Math.round(x),lo,hi))):undefined;
 const shown=p=>p.view==='all'?[0,1,2,3,4,5,6,7]:p.view==='season'?[0,1,2,3].map(s=>s*2+p.place):[p.season*2,p.season*2+1];
 const count=(r,b)=>r.filter(v=>v>=b).length,name=i=>S[i>>1]+'・'+P[i%2];
 // 点と点の間をなめらかにつなぐ。点の上ではちょうどその気温になる
 const at=(r,x)=>{const q=clamp(x,0,H-1),i=Math.min(H-2,Math.floor(q)),f=q-i;return mix(r[i],r[i+1],f*f*(3-2*f))};
 const steep=r=>{let b=1;for(let i=1;i<H;i++)if(Math.abs(r[i]-r[i-1])>Math.abs(r[b]-r[b-1]))b=i;return b};
 const preset=(base,amp,ph)=>Array.from({length:8},(_,k)=>Array.from({length:H},(_,i)=>clamp(Math.round(base[k>>1]+(k%2?-5:0)+amp*Math.sin(i/ph+k)),lo,hi)));
 return {
 hint:'リボンを上下になぞると、気温が変わります',colors:['#4b7bff','#2fd6ff','#4be3a0','#ffd166','#ff5d7a'],glow:.7,still:5,
 params:[
  {k:'view',ja:'くらべ方',type:'pick',opts:[['all','ぜんぶ'],['season','季節をくらべる'],['place','場所をくらべる']],v:'season',main:true},
  {k:'place',ja:'場所',type:'pick',opts:[[0,'海'],[1,'山']],v:0,main:true,if:p=>p.view==='season'},
  {k:'season',ja:'季節',type:'pick',opts:S.map((s,i)=>[i,s]),v:1,main:true,if:p=>p.view==='place'},
  {k:'color',ja:'色のきまり',type:'pick',opts:[['temp','気温'],['season','季節']],v:'temp',main:true},
  {k:'border',ja:'何度から上を数える',min:-5,max:35,v:20,unit:'℃',learn:true,fixed:true},
  {k:'tall',ja:'リボンの高さ',min:.1,max:1.2,step:.05,v:.6,main:true,nice:[.35,1]},
  {k:'wave',ja:'ゆれ',min:0,max:1,step:.05,v:.6},
  {k:'thread',ja:'光のすじ',min:0,max:1,step:.05,v:.6},
  {k:'data',ja:'気温',type:'data',v:make(),clean},
  {k:'reset',ja:'気温をもとにもどす',type:'action',main:true,run:a=>a.set('data',make(),true)},
 ],
 presets:[
  {ja:'八本のオーロラ',p:{view:'all',tall:.45,color:'season'},colors:['#ff8fc0','#ffd166','#ff8a4c','#66d9ff','#b48cff']},
  {ja:'山の四季',p:{place:1,tall:.9},colors:['#5b5bff','#0fd4ff','#2be0a8','#b6f5ff','#ffffff']},
  {ja:'波うつ気温',p:{view:'season',tall:.8,data:preset([30,20,8,0],6,1.1)},colors:['#7a5cff','#ff5fa2','#ff8a3c','#ffc861','#ff4d3d']},
  {ja:'海と山の夏',p:{view:'place',season:1,tall:1.1},colors:['#23c4a7','#4be38a','#b7f06a','#f6e58d','#ff9a76']},
  {ja:'交わる季節',glow:.35,p:{view:'all',tall:.4,data:preset([16,22,10,16],11,1.9)},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#e6d4ff']}],
 create(a){let ease=null,held=-1,lastI=-1,near=-1;
  const X=i=>mix(-a.w*.97,a.w*.97,i/(H-1)),Y=v=>mix(a.h*.8,-a.h*.5,(v-lo)/(hi-lo)),col=(k,v)=>a.p.color==='temp'?a.line((v-0)/32):a.k(k>>1);
  const paint=(x,y)=>{const i=clamp(Math.round((x/a.w/.97+1)/2*(H-1)),0,H-1),v=clamp(Math.round(mix(lo,hi,(y-a.h*.8)/(-a.h*1.3))),lo,hi),d=a.p.data.map(r=>[...r]);d[held][i]=v;if(lastI>=0&&Math.abs(i-lastI)>1){const s=Math.sign(i-lastI);for(let j=lastI+s;j!==i;j+=s)d[held][j]=Math.round(mix(d[held][lastI],v,(j-lastI)/(i-lastI)))}lastI=i;a.set('data',d)};
  return {
  step(dt){const k=1-Math.exp(-(a.real||dt)*9),D=a.p.data;ease=ease?ease.map((r,i)=>r.map((v,j)=>v+(D[i][j]-v)*k)):D.map(r=>[...r]);},
  down(x,y){const q=(x/a.w/.97+1)/2*(H-1);let b=9;for(const k of shown(a.p)){const d=Math.abs(Y(at(a.p.data[k],q))-y);if(d<b){b=d;held=k}}near=held;lastI=-1;paint(x,y)},
  move(x,y){if(held>=0)paint(x,y)},up(){held=-1},facts(){return{near}},
  draw(g,t){const D=ease||a.p.data,L=shown(a.p),N=a.small?70:130,W=[255,255,255],n=L.length,dim=Math.pow(3/n,.4);g.globalCompositeOperation='lighter';
   L.forEach((k,o)=>{const r=D[k],pts=[];for(let j=0;j<=N;j++){const q=j/N*(H-1),x=j===0?-a.w*1.02:j===N?a.w*1.02:X(q),base=Y(at(r,q)),z=noise(x*1.6+k*7,t*.22*a.e.wave+k)*.5+.5,z2=noise(x*6+k*3,t*.5*a.e.wave+k*2);pts.push([x,base,a.e.tall*(.25+.75*z)*(1+.18*z2),noise(x*2.2+k,t*.3*a.e.wave+9)*.06*a.e.wave])}
    const G=al=>{const q=g.createLinearGradient(X(0),0,X(H-1),0);for(let i=0;i<H;i++)q.addColorStop(i/(H-1),css(col(k,r[i]),al));return q},K=a.small?9:14;
    // 下のふち（気温）から上へ、うすくなっていく幕
    for(let m=0;m<K;m++){const f0=0,f1=Math.pow((m+1)/K,1.35);g.beginPath();pts.forEach(([x,y,h,dx],j)=>j?g.lineTo(x,y):g.moveTo(x,y));for(let j=N;j>=0;j--){const [x,y,h,dx]=pts[j];g.lineTo(x+dx*f1,y-h*f1)}g.closePath();g.fillStyle=G(.085*dim*(1.25-m/K));g.fill()}
    if(a.e.thread>.01){const M=a.small?90:220;for(const pass of[0,1]){g.beginPath();for(let j=pass;j<M;j+=2){const f=j/M*N,i=Math.min(N-1,Math.floor(f)),u=f-i,x=mix(pts[i][0],pts[i+1][0],u),y=mix(pts[i][1],pts[i+1][1],u),h=mix(pts[i][2],pts[i+1][2],u)*(.35+.65*Math.abs(noise(j*.37+k*5,t*.35*a.e.wave)));g.moveTo(x,y);g.lineTo(x+pts[i][3]*.6,y-h)}g.strokeStyle=G((pass?.12:.22)*a.e.thread*dim);g.lineWidth=a.l*(pass?2.4:1);g.stroke()}}
    g.beginPath();pts.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=G(.35);g.lineWidth=a.l*5;g.stroke();g.strokeStyle=css(blend(col(k,r[6]),W,.7),.95);g.lineWidth=a.l*1.4;if(k%2&&a.p.view!=='season')g.setLineDash([.03,.018]);g.stroke();g.setLineDash([]);
    const sp=glow(W);for(let j=0;j<5;j++){const q=((t*.035+j*.2+k*.07)%1)*(H-1);sp(g,X(q),Y(at(r,q)),.035,.9)}
    if(k===near&&held>=0)r.forEach((v,i)=>glow(W)(g,X(i),Y(v),.05,1))})},
  guide(g,label){const D=a.p.data;g.fillStyle='rgba(0,0,0,.5)';g.fillRect(-a.w,-a.h,2*a.w,2*a.h);g.lineWidth=a.g;for(let v=0;v<=40;v+=10){g.strokeStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(-a.w,Y(v));g.lineTo(a.w,Y(v));g.stroke();a.text(g,v+'℃',-a.w+.02,Y(v)-9*a.g,11*a.g,'rgba(255,255,255,.75)','left')}
   for(let i=0;i<H;i+=2)a.text(g,i*2+'時',clamp(X(i),-a.w+16*a.g,a.w-16*a.g),a.h*.88,11*a.g,'rgba(255,255,255,.75)');
   g.setLineDash([6*a.g,5*a.g]);g.strokeStyle='#ffe2a6';g.beginPath();g.moveTo(-a.w,Y(a.p.border));g.lineTo(a.w,Y(a.p.border));g.stroke();g.setLineDash([]);
   shown(a.p).forEach(k=>{const r=D[k],c=css(blend(a.k(k>>1),[255,255,255],.25));g.strokeStyle=g.fillStyle=c;g.lineWidth=2*a.g;if(k%2)g.setLineDash([7*a.g,4*a.g]);g.beginPath();r.forEach((v,i)=>i?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v)));g.stroke();g.setLineDash([]);r.forEach((v,i)=>{g.beginPath();if(k%2)g.rect(X(i)-3*a.g,Y(v)-3*a.g,6*a.g,6*a.g);else g.arc(X(i),Y(v),3.4*a.g,0,TAU);g.fill()});a.text(g,name(k),X(H-1)-26*a.g,Y(r[H-2])-14*a.g,12*a.g,c)})}
 }},
 learn:{live:true,
  about:'リボンの下のふちが、時こくごとの{気温|きおん}です（作りもののデータ）。{点線|てんせん}は、{数|かぞ}えるさかいの{温度|おんど}です。',
  tex(p,f){const L=shown(p),k=L.includes(f?.near)?f.near:L[0],r=p.data[k],i=steep(r),mx=Math.max(...r),mn=Math.min(...r);return[{note:`${name(k)}のいちばん高い{気温|きおん}と、いちばんひくい{気温|きおん}`,tex:`${mx}^\\circ\\mathrm{C},\\ ${mn<0?`\\text{0度より${-mn}度ひくい}`:`${mn}^\\circ\\mathrm{C}`}`},{note:`${name(k)}で、{変|か}わり方がいちばん大きい時こく（線のかたむきがいちばん急）`,tex:`${(i-1)*2}\\text{時から}${i*2}\\text{時：}${Math.abs(r[i]-r[i-1])}\\text{度${r[i]>=r[i-1]?'上がる':'下がる'}}`}]},
  table(p){const c=p.data.map(r=>count(r,p.border));return{head:[`${p.border}℃より高いか同じ回数`,...S,'合計'],rows:[...P.map((l,j)=>[l,...S.map((_,s)=>c[s*2+j]),S.reduce((x,_,s)=>x+c[s*2+j],0)]),['合計',...S.map((_,s)=>c[s*2]+c[s*2+1]),c.reduce((x,y)=>x+y,0)]]}},
  ask:['{気温|きおん}の上がり方がいちばん急なのは、何時から何時の間ですか。','海と山では、1日の{気温|きおん}の{変|か}わり方にどんなちがいがありますか。','表の「合計」は、たてにたしても横にたしても同じになりますか。']
 },
 check(){const D=make(),c=D.map(r=>count(r,20)),row=P.map((_,j)=>S.reduce((x,_,s)=>x+c[s*2+j],0)),colm=S.map((_,s)=>c[s*2]+c[s*2+1]);return[['リボンは、時こくの上でちょうどその気温',D.every(r=>r.every((v,i)=>Math.abs(at(r,i)-v)<1e-9))],['表の合計がたてと横で同じ',row[0]+row[1]===colm.reduce((x,y)=>x+y,0)],['直したデータの点検',clean([1])===undefined]]}
}};
