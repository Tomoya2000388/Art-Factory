// 桁の銀河：大きな数を位ごとの星のかたまりにする。千の集まりが3つ、百の集まりが8つ…と、銀河から数が読み取れる
export default ({TAU,PI,clamp,css,glow,blend,fract,ring})=>{
 const shift={man:0,oku:4,cho:8},big=['','\\text{万}','\\text{億}','\\text{兆}','\\text{京}'],bigJ=['','万','億','兆','京'],small=['一','十','百','千'];
 const whole=p=>p.lead*1e4+p.low;
 // 上から keep けたのがい数。m は整数のまま計算する
 const round=(m,keep,how)=>{const U=10**(String(m).length-keep);return(how==='half'?Math.floor((m+U/2)/U):how==='up'?Math.ceil(m/U):Math.floor(m/U))*U};
 // けたごとの かたまり：digit個 × 1つに each こ の光
 const bands=(m,fine)=>[...String(m)].slice(0,fine).map((d,b)=>({d:+d,each:10**(fine-1-b)}));
 const say=(m,e)=>{const s=String(m)+'0'.repeat(e);let o='',n=Math.ceil(s.length/4);for(let i=n-1;i>=0;i--){const v=+s.slice(Math.max(0,s.length-4*(i+1)),s.length-4*i);if(v)o+=v+big[i]}return o||'0'};
 const place=k=>small[k%4]+bigJ[Math.floor(k/4)];
 return {
 hint:'光のあつまりを押すと、その位の数が1ふえます',colors:['#ffd28a','#ff6fb5','#8a6bff','#3aa0ff','#2de2c5'],glow:.75,still:5,
 params:[
  {k:'lead',ja:'上の数',min:1,max:9999,v:3846,main:true,nice:[1200,7999]},
  {k:'low',ja:'下の4けた',min:0,max:9999,v:1250,main:true},
  {k:'unit',ja:'上の数の単位',type:'pick',opts:[['man','万'],['oku','億'],['cho','兆']],v:'man',main:true},
  {k:'fine',ja:'光で見せるけた',min:1,max:4,v:4,unit:'けた',main:true,fixed:true},
  {k:'keep',ja:'がい数にする',type:'pick',opts:[[0,'しない'],[1,'上から1けた'],[2,'上から2けた'],[3,'上から3けた']],v:0,main:true},
  {k:'how',ja:'がい数の作り方',type:'pick',opts:[['half','四捨五入'],['down','切り捨て'],['up','切り上げ']],v:'half',learn:true,if:p=>p.keep>0},
  {k:'ten',ja:'10倍する',type:'action',main:true,run:a=>move(a,10)},
  {k:'tenth',ja:'10でわる',type:'action',main:true,run:a=>move(a,.1)},
  {k:'twist',ja:'うずのまき',min:-2.5,max:2.5,step:.05,v:1.35,nice:[.5,2.2]},
  {k:'width',ja:'うでの広がり',min:.1,max:1,step:.05,v:.55,nice:[.35,.8]},
  {k:'star',ja:'光の大きさ',min:.5,max:2,step:.05,v:1},
 ],
 fix(p){if(p.keep>=p.fine)p.keep=Math.max(0,p.fine-1)},
 presets:[
  {ja:'七つのうで',p:{lead:7352,low:0,twist:2,width:.4},colors:['#ffffff','#7cc8ff','#8a6bff','#ff8fd8','#ffd98a']},
  {ja:'日本の人口くらい',p:{lead:1,low:2380,unit:'oku',twist:.8,width:.9},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']},
  {ja:'がい数の銀河',p:{lead:4683,low:0,unit:'cho',keep:1,twist:1.1},colors:['#2be0a8','#0fd4ff','#2b7bff','#5b5bff','#b6f5ff']},
  {ja:'二つの光の輪',p:{lead:2999,low:9999,unit:'oku',twist:-1.7,width:.5},colors:['#ffd773','#ffb347','#fff1c9','#e08b3a','#8fb7c9']},
  {ja:'9999の次へ',p:{lead:9999,low:0,twist:.4,width:.35},colors:['#c79bff','#ff8fd8','#66e0ff','#7f8cff','#e6d4ff']}],
 create(a){let spin=0,push=0,zoom=0,seen=null,last=null,moved=0;const show=[0,0,0,0];let flash=-1,fa=0;
  const axes=()=>a.w>a.h?[Math.min(a.w*.94,1.62),.93]:[.94,Math.min(a.h*.9,1.3)];
  // 位ごとの輪の内がわと外がわ（0〜1）
  const rings=()=>{const B=bands(whole(a.p),4),w=B.map((q,b)=>show[b]*(q.d?Math.pow(q.d*10**(3-b),.2)*(b===0?1.5:1):.45)),s=w.reduce((x,y)=>x+y,0)||1;let r=.05;return w.map(v=>{const o=[r,r+v/s*.95];r=o[1];return o})};
  const bandAt=(x,y)=>{const [X,Y]=axes(),r=Math.hypot(x/X,y/Y);return clamp(rings().findIndex(q=>r<q[1]),-1,3)};
  return {
  step(dt){const p=a.p,m=whole(p),key=String(m).length+shift[p.unit];if(seen!==null&&key!==seen)zoom+=key>seen?1:-1;seen=key;const real=a.real||dt;zoom*=Math.exp(-real*2.2);spin+=dt*.05+push*real;push*=Math.exp(-real*1.6);fa*=Math.exp(-real*2);
   for(let b=0;b<4;b++){const w=b<p.fine?1:0;show[b]+=(w-show[b])*(a.t<=dt*1.5?1:1-Math.exp(-real*4))}},
  down(x,y){last=[x,y];moved=0},
  move(x,y){if(!last)return;const [X,Y]=axes();let d=Math.atan2(y/Y,x/X)-Math.atan2(last[1]/Y,last[0]/X);d-=Math.round(d/TAU)*TAU;moved+=Math.hypot(x-last[0],y-last[1]);if(moved>.05){spin+=d;push=clamp(push*.6+d*6,-2.5,2.5)}last=[x,y]},
  up(x,y){if(last&&moved<=.05){let b=bandAt(x,y);if(b<0)b=0;const m=whole(a.p),n=m+10**(String(m).length-1-b);if(n<1e8){a.set('lead',Math.floor(n/1e4));a.set('low',n%1e4)}flash=b;fa=1}last=null},
  draw(g){const p=a.p,m=whole(p),R=rings(),[X,Y]=axes(),z=Math.exp(-zoom*.9),B=bands(m,4),r=p.keep?round(m,p.keep,p.how):m,up=r>m;g.globalCompositeOperation='lighter';
   glow(a.k(0))(g,0,0,.75*z,.35);glow(blend(a.k(0),[255,255,255],.5))(g,0,0,.2*z,.7);
   const skip=a.small?2:1;
   B.forEach((q,b)=>{const vis=show[b];if(vis<.02||(!q.d&&!(up&&b===p.keep-1)))return;const each=10**(3-b),cut=p.keep&&b>=p.keep,add=up&&b===p.keep-1?1:0,n=q.d+add,[r0,r1]=R[b],col=a.k(b),G=glow(col),W=glow(blend(col,[255,255,255],.6)),size=[.016,.026,.05,.1][b]*a.e.star*(cut?.8:1),turn=spin*(1.25-b*.22)*(b%2?-.55:1)+b*.7;
    const step=each>=1000?skip:1,f=b===flash?fa:0;
    for(let k=0;k<n;k++){const ghost=k>=q.d,base=k/n*TAU+turn;
     for(let j=0;j<each;j+=step){const u=each===1?.5:fract(.5+j*.7548777),v0=each===1?.5:fract(.5+j*.5698403),v=(v0-.5)*2,rr=r0+(r1-r0)*(.06+.88*(b?u:Math.pow(u,.8))),arm=each===10?1:.35+.65*Math.abs(v),q0=base+v*arm*Math.min(PI/n,1.25)*a.e.width*(each===10?1.1:1)+a.e.twist*(rr-r0)*(b?1.6:2.4),x=Math.cos(q0)*rr*X*z,y=Math.sin(q0)*rr*Y*z;
      if(Math.abs(x)>a.w+.1||Math.abs(y)>a.h+.1)continue;const tw=.62+.38*Math.sin(j*2.4+a.t*1.1+k*1.7);
      if(ghost){g.strokeStyle=css([255,255,255],.75*vis);g.lineWidth=a.l*.9;ring(g,x,y,size*.34)}
      else if(cut){g.strokeStyle=css(col,.5*vis);g.lineWidth=a.l*.8;ring(g,x,y,size*.3)}
      else{G(g,x,y,size*(1.15+f*.8),(.5+.5*tw)*vis);if(b===0&&j%5===0||b)W(g,x,y,size*.55,tw*vis*(.5+.5*f))}}}
    if(!cut&&b){g.lineWidth=a.l*.8;g.strokeStyle=css(col,.12*vis);g.beginPath();g.ellipse(0,0,r1*X*z,r1*Y*z,0,0,TAU);g.stroke()}})},
  guide(g,label){const p=a.p,m=whole(p),R=rings(),[X,Y]=axes(),L=String(m).length,e=shift[p.unit],B=bands(m,p.fine);B.forEach((q,b)=>{g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=a.g;g.beginPath();g.ellipse(0,0,R[b][1]*X,R[b][1]*Y,0,0,TAU);g.stroke();const an=-PI/2+.4+b*.8,rr=(R[b][0]+R[b][1])/2;label('b'+b,Math.cos(an)*rr*X,Math.sin(an)*rr*Y,`\\colorbox{black}{$\\text{${place(L-1-b+e)}の位 }${q.d}$}`,{size:.9})})}
 }},
 learn:{
  about:'丸い線でくぎられた所が、1つの{位|くらい}です。あつまりの{数|かず}が、その{位|くらい}の数字になっています。',
  tex(p){const m=whole(p),e=shift[p.unit],g=e+String(m).length-p.fine,o=[{note:'本当の数',tex:say(m,e)},{note:'いちばん小さい光1つが表す数',tex:say(1,g)}];
   if(p.keep){const r=round(m,p.keep,p.how),d=Math.abs(r-m);o.push({note:`{上|うえ}から${p.keep}けたのがい{数|すう}（${{half:'{四捨五入|ししゃごにゅう}',down:'切り{捨|す}て',up:'切り上げ'}[p.how]}）`,tex:'\\text{約 }'+say(r,e)},{note:'本当の数とのちがい',tex:d?say(d,e):'0'})}return o},
  table(p){const m=whole(p),e=shift[p.unit],s=String(m),n=Math.min(s.length,6),k=s.length-1+e,rows=[['本当の数',...s.slice(0,n)]];if(p.keep){const r=String(round(m,p.keep,p.how));if(r.length===s.length)rows.push(['がい数',...r.slice(0,n)])}return{head:['位',...Array.from({length:n},(_,i)=>place(k-i))],rows}},
  ask:['同じ所を何回も{押|お}すと、10こあつまった時に何が{起|お}こりますか。','「10倍する」で、数字のならび方と{位|くらい}はどう{変|か}わりますか。','{四捨五入|ししゃごにゅう}で{約|やく}4000万になる数を、いくつか作ってみましょう。']
 },
 check(){let ok=true,near=true;for(let i=1;i<3000;i++){const m=10000+i*33179%89999999,B=bands(m,4),s=String(m);ok&&=B.reduce((x,q)=>x+q.d*q.each,0)===Math.floor(m/10**(s.length-4));for(const k of[1,2,3]){const U=10**(s.length-k),r=round(m,k,'half');near&&=r%U===0&&Math.abs(r-m)<=U/2&&round(m,k,'down')<=m&&round(m,k,'up')>=m}}return[['光の数の合計が、上から4けたの数と同じ',ok],['がい数とのちがいは、丸めた位の半分以下',near],['5は切り上げ',round(25000,1,'half')===30000]]}
};
function move(a,k){const m=whole(a.p),n=k>1?m*10:Math.floor(m/10);if(n>=1e8||n<1e4)return;a.set('lead',Math.floor(n/1e4));a.set('low',n%1e4,true)}
};
