// かたちの動物園：まる・さんかく・しかくの色紙だけで生き物を作る。1まいずつ動かしたり回したりできる
export default ({TAU,PI,rad,clamp,mix,mod,css,blend,glow,noise,ease})=>{
 // [形, x, y, よこ, たて, 回転°, 色, ゆれ]　o=まる t=さんかく（上がとがる） s=しかく　色 -1 は黒
 const Z={
  fox:[['t',.62,.3,.34,.8,62,1,1],['s',-.16,.68,.12,.34,0,1,0],['s',.2,.68,.12,.34,0,1,0],['t',.02,.3,.72,.86,0,0,0],['t',-.33,-.62,.26,.34,-14,1,.5],['t',.17,-.62,.26,.34,14,1,.5],['t',-.08,-.2,.84,.66,180,0,.3],['o',-.22,-.32,.1,.1,0,-1,.3],['o',.06,-.32,.1,.1,0,-1,.3],['o',-.08,.08,.12,.12,0,4,.3]],
  fish:[['t',.68,0,.72,.5,-90,1,1],['t',.04,-.52,.5,.36,14,2,.5],['t',.08,.52,.36,.3,170,2,.5],['o',-.08,0,1.02,1.02,0,0,0],['s',.16,0,.1,.7,0,3,0],['s',.32,0,.07,.5,0,3,0],['t',.02,.12,.34,.36,100,1,1],['o',-.34,-.12,.24,.24,0,4,0],['o',-.36,-.12,.12,.12,0,-1,0],['o',-.8,-.34,.12,.12,0,4,.8],['o',-.9,-.58,.17,.17,0,4,.8]],
  cat:[['s',.52,.3,.1,.7,24,1,1],['t',0,.36,.86,.92,0,0,0],['o',-.2,.8,.2,.2,0,3,0],['o',.2,.8,.2,.2,0,3,0],['t',-.24,-.7,.3,.34,-16,1,.4],['t',.24,-.7,.3,.34,16,1,.4],['o',0,-.34,.8,.8,0,0,.2],['o',-.17,-.38,.18,.18,0,4,.2],['o',.17,-.38,.18,.18,0,4,.2],['o',-.17,-.38,.09,.09,0,-1,.2],['o',.17,-.38,.09,.09,0,-1,.2],['t',0,-.2,.13,.09,180,3,.2]],
  bird:[['s',-.02,.72,.05,.34,0,3,0],['s',.16,.72,.05,.34,0,3,0],['t',.68,.22,.36,.62,68,2,.6],['o',.08,.2,.86,.86,0,0,0],['o',-.32,-.34,.56,.56,0,1,.3],['t',-.72,-.32,.22,.3,-90,3,.3],['t',-.24,-.72,.18,.24,8,2,.6],['t',.2,.16,.46,.66,122,2,1],['o',-.38,-.4,.13,.13,0,4,.3],['o',-.39,-.4,.07,.07,0,-1,.3]],
  elephant:[['s',.62,.56,.18,.5,0,1,0],['s',.36,.56,.18,.5,0,0,0],['s',-.02,.56,.18,.5,0,1,0],['t',.86,.1,.1,.4,150,2,1],['s',.28,.04,1.02,.72,0,0,0],['s',-.72,.2,.15,.68,8,1,.8],['o',-.42,-.18,.68,.68,0,1,.2],['t',-.52,.22,.12,.26,200,4,.2],['t',-.08,-.18,.56,.5,90,2,.7],['o',-.56,-.24,.11,.11,0,-1,.2],['s',.36,-.38,.44,.14,0,3,0]],
  owl:[['t',-.3,-.72,.3,.36,-22,1,.3],['t',.3,-.72,.3,.36,22,1,.3],['t',-.58,.24,.42,.84,14,2,.8],['t',.58,.24,.42,.84,-14,2,.8],['o',0,.14,1.16,1.16,0,0,0],['t',-.18,.8,.22,.2,0,3,0],['t',.18,.8,.22,.2,0,3,0],['o',-.24,-.24,.46,.46,0,4,.2],['o',.24,-.24,.46,.46,0,4,.2],['o',-.22,-.24,.2,.2,0,-1,.2],['o',.22,-.24,.2,.2,0,-1,.2],['t',0,-.02,.16,.22,180,3,.2],['s',-.18,.36,.16,.16,45,1,0],['s',.18,.36,.16,.16,45,1,0],['s',0,.54,.16,.16,45,1,0]],
  butterfly:[['s',-.14,-.6,.03,.42,-22,3,.3],['s',.14,-.6,.03,.42,22,3,.3],['t',-.5,-.24,.86,.92,118,0,1],['t',.5,-.24,.86,.92,-118,0,1],['t',-.36,.42,.6,.68,58,1,1],['t',.36,.42,.6,.68,-58,1,1],['o',-.56,-.3,.26,.26,0,2,1],['o',.56,-.3,.26,.26,0,2,1],['o',-.42,.46,.18,.18,0,4,1],['o',.42,.46,.18,.18,0,4,1],['s',0,.12,.12,.84,0,3,0],['o',0,-.38,.22,.22,0,4,0]],
  turtle:[['o',0,-.68,.38,.38,0,1,.4],['s',-.48,-.42,.2,.44,-46,1,.8],['s',.48,-.42,.2,.44,46,1,.8],['s',-.46,.46,.2,.38,226,1,.8],['s',.46,.46,.2,.38,-226,1,.8],['t',0,.68,.16,.28,180,1,.9],['o',0,0,1.12,1.12,0,0,0],['s',0,0,.4,.4,45,2,0],['t',0,-.38,.3,.2,0,3,0],['t',.38,0,.3,.2,90,3,0],['t',0,.38,.3,.2,180,3,0],['t',-.38,0,.3,.2,-90,3,0],['o',-.08,-.72,.06,.06,0,-1,.4],['o',.08,-.72,.06,.06,0,-1,.4]]};
 // ふしぎな生き物：左右おなじに、形をえらんでならべる
 const odd=R=>{const o=[],k=['o','t','s'];const pair=(s,x,y,w,h,r,c,m)=>{o.push([s,-x,y,w,h,-r,c,m],[s,x,y,w,h,r,c,m])};const b=R.pick(k),w=R.range(.7,1),h=b==='o'?w:R.range(.6,.95);for(let i=0,n=R.int(1,3);i<n;i++){const s=R.pick(k),z=R.range(.24,.5);pair(s,w*.5+.05,R.range(-.1,.5),z,s==='o'?z:z*1.4,R.range(40,130),R.int(1,3),1)}{const s=R.pick(k);pair(s,.2,.62,.18,s==='o'?.18:.34,s==='t'?180:0,3,0)}o.push([b,0,.2,w,h,0,0,0]);const e=R.pick(k),H=R.range(.5,.72);pair(R.pick(['t','s','o']),H*.36,-.72,.16,.34,R.range(-10,35),2,.6);o.push([e==='t'?'o':e,0,-.38,H,H,0,1,.2]);const q=R.pick(['two','one','three']),y=-.42,z=q==='one'?.3:.17;if(q!=='two')o.push(['o',0,y,z,z,0,4,.2],['o',0,y,z/2,z/2,0,-1,.2]);if(q!=='one')pair('o',.18,y,.16,.16,0,4,.2),pair('o',.18,y,.08,.08,0,-1,.2);o.push([R.pick(['t','s']),0,-.18,.16,.09,180,3,.2]);for(let i=0,n=R.int(2,4);i<n;i++){const s=R.pick(k);o.push([s,(i-(n-1)/2)*.17,.26,.12,.12,s==='s'?45:0,2,0])}return o};
 const names=[['fox','きつね'],['fish','さかな'],['cat','ねこ'],['bird','とり'],['elephant','ぞう'],['owl','ふくろう'],['butterfly','ちょう'],['turtle','かめ'],['odd','ふしぎ']];
 const count=l=>['o','t','s'].map(k=>l.filter(q=>q[0]===k).length),odds=new Map;
 const parts=(p,seed)=>{if(p.animal!=='odd')return Z[p.animal];const k=seed+':'+p.kind;return odds.get(k)};
 return {
 hint:'かたちを つかんで うごかしたり、おして まわしたり できます',colors:['#ff8a5c','#ffc861','#3fd0c9','#8a7bff','#fff4dc'],glow:.45,still:5,
 params:[
  {k:'animal',ja:'生きもの',type:'pick',opts:names,v:'fox',main:true},
  {k:'kind',ja:'ふしぎな 生きものの ばんごう',min:1,max:99,v:7,main:true,if:p=>p.animal==='odd'},
  {k:'apart',ja:'ばらばらに する',min:0,max:1,step:.01,v:0,main:true,nice:[0,.25]},
  {k:'back',ja:'かたちを もとに もどす',type:'action',main:true,run:a=>a.set('own',{a:'',m:[]},true)},
  {k:'cut',ja:'かみの もよう',type:'pick',opts:[['ring','かさなるせん'],['stripe','しましま'],['dots','てんてん']],v:'ring',main:true},
  {k:'herd',ja:'うしろの なかま',min:0,max:14,v:8,unit:'ひき',main:true,nice:[3,14]},
  {k:'sway',ja:'うごき',min:0,max:1,step:.05,v:.5},
  {k:'own',ja:'うごかした かたち',type:'data',v:{a:'',m:[]},clean:v=>v&&typeof v.a==='string'&&v.a.length<20&&Array.isArray(v.m)&&v.m.length<=40&&v.m.every(q=>Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))?{a:v.a,m:v.m.map(q=>[clamp(q[0],-3,3),clamp(q[1],-3,3),mod(q[2],360)])}:undefined},
 ],
 presets:[
  {ja:'うみの なかま',p:{animal:'fish',cut:'stripe',herd:12},colors:['#3aa0ff','#2de2c5','#8a6bff','#ffd98a','#eaffff']},
  {ja:'夜の ふくろう',p:{animal:'owl',herd:6},colors:['#7a5cff','#c79bff','#3a5cff','#ffc861','#fff3c4']},
  {ja:'ちょうの 森',p:{animal:'butterfly',cut:'dots',herd:14},colors:['#ff5d9f','#ffb35c','#5bd6ff','#b7f06a','#fff0f6']},
  {ja:'ぞうの さんぽ',p:{animal:'elephant',herd:5},colors:['#5aa9ff','#8fd0ff','#ff8fb8','#ffd773','#ffffff']},
  {ja:'かめと なみ',p:{animal:'turtle',cut:'ring',herd:9},colors:['#23c48a','#a8e86a','#ffd773','#1f9ac0','#ffffff']},
  {ja:'ふしぎな 生きもの',p:{animal:'odd',kind:7,cut:'stripe',herd:10},colors:['#ff5fa2','#ffd04d','#2de2c5','#7a6bff','#ffffff']},
  {ja:'かたちの 雨',p:{animal:'cat',apart:.8,herd:0},colors:['#ff9a76','#ff5d8f','#ffd98a','#7cc8ff','#ffffff']}],
 create(a){const pill=(g,x,y,w,h=13)=>{g.fillStyle='rgba(0,0,0,.72)';g.beginPath();g.roundRect(x-w*a.g,y-h*a.g,2*w*a.g,2*h*a.g,h*a.g);g.fill()};let P=[],drag=null,key='';
  const list=()=>{const p=a.p;if(p.animal==='odd'){const k=a.seed+':'+p.kind;if(!odds.has(k)){if(odds.size>60)odds.clear();odds.set(k,odd(a.random('odd'+p.kind)))}}return parts(p,a.seed)};
  const id=()=>a.p.animal+(a.p.animal==='odd'?a.p.kind+'_'+a.seed:''),moved=()=>{const o=a.p.own;return o.a===id()?o.m:[]};
  const S=()=>Math.min(a.w*.86,a.h*.9),cy=()=>-.0;
  const goal=(q,i,n,m,t)=>{const o=m[i]||[0,0,0],e=a.e.apart,s=S(),k=i*2.39996+t*.05,r=Math.sqrt((i+.6)/n),X=Math.cos(k)*r*a.w*.82,Y=Math.sin(k)*r*a.h*.8,w=q[7]*a.e.sway;return[mix((q[1]+o[0])*s+w*.02*Math.sin(t*1.3+q[2]*3),X,ease(e)),mix((q[2]+o[1])*s+cy()+w*.02*Math.sin(t*1.7+q[1]*2)+.012*a.e.sway*Math.sin(t*1.2),Y,ease(e)),rad(q[5]+o[2])+w*.09*Math.sin(t*1.6+(q[1]>0?PI:0))+e*Math.sin(t*.3+i)*.8]};
  const path=(g,s,w,h)=>{g.beginPath();if(s==='o')g.arc(0,0,w/2,0,TAU);else if(s==='s')g.rect(-w/2,-h/2,w,h);else{g.moveTo(0,-h/2);g.lineTo(w/2,h/2);g.lineTo(-w/2,h/2);g.closePath()}};
  const paper=(g,q,s,al,t,i,rich)=>{const [k,,,w0,h0]=q,w=w0*s,h=h0*s,dark=q[6]<0,c=dark?[6,8,16]:a.k(q[6]);path(g,k,w,h);g.globalCompositeOperation='source-over';if(!rich){g.fillStyle=css(c,al);g.fill();return}
   const G=g.createLinearGradient(-w/2,-h/2,w/2,h/2);G.addColorStop(0,css(blend(c,[255,255,255],.12)));G.addColorStop(1,css(blend(c,[0,0,20],.48)));g.fillStyle=G;g.globalAlpha=al*.93;g.fill();g.globalAlpha=1;
   const L=css(blend(c,[255,255,255],.45),dark?.25:.42);g.save();g.clip();g.globalCompositeOperation='lighter';g.strokeStyle=L;g.fillStyle=L;g.lineWidth=a.l;const m=Math.max(w,h);
   if(a.p.cut==='ring'){const n=Math.max(2,Math.round(m/.065));for(let j=0;j<n;j++){const z=mod(j/n-t*.03,1);path(g,k,w*z,h*z);if(k==='t'){g.save();g.translate(0,h*(1-z)/6);path(g,k,w*z,h*z);g.stroke();g.restore()}else g.stroke()}}
   else if(a.p.cut==='stripe'){g.beginPath();const d=.036;for(let x=-m-mod(t*.02,d);x<m;x+=d){g.moveTo(x-m*.3,-m/2);g.lineTo(x+m*.3,m/2)}g.stroke()}
   else{g.beginPath();const d=.055;for(let y=-m/2,r=0;y<m/2;y+=d*.86,r++)for(let x=-m/2+(r%2)*d/2;x<m/2;x+=d){const z=d*(.16+.1*Math.sin(t*1.3+x*9+y*7));g.moveTo(x+z,y);g.arc(x,y,z,0,TAU)}g.fill()}
   g.restore();path(g,k,w,h);g.globalCompositeOperation='lighter';g.strokeStyle=css(blend(c,[255,255,255],.5),dark?.3:.85);g.lineWidth=a.l*1.4;g.stroke()};
  const hit=(x,y)=>{const L=list(),s=S();for(let i=P.length-1;i>=0;i--){const q=L[i],b=P[i];if(!q||!b)continue;const X=x-b.x,Y=y-b.y,u=X*Math.cos(b.r)+Y*Math.sin(b.r),v=-X*Math.sin(b.r)+Y*Math.cos(b.r),w=q[3]*s/2,h=q[4]*s/2,m=.02;if(q[0]==='o'?Math.hypot(u,v)<w+m:Math.abs(v)<h+m&&Math.abs(u)<(q[0]==='s'?w:w*(v+h)/(2*h))+m)return i}return-1};
  const save=(i,f)=>{const L=list(),m=L.map((_,j)=>[...(moved()[j]||[0,0,0])]);f(m[i]);a.set('own',{a:id(),m})};
  return {
  step(dt,t){const L=list(),m=moved(),k=1-Math.exp(-dt*5);const now=id();if(now!==key){key=now;P=P.slice(0,L.length);while(P.length<L.length){const q=P.length*2.4;P.push({x:Math.cos(q)*a.w*1.2,y:Math.sin(q)*a.h*1.2,r:q,s:0})}}
   L.forEach((q,i)=>{const o=P[i],[x,y,r]=goal(q,i,L.length,m,t);if(drag?.i===i&&drag.on){o.x+=(x-o.x)*(1-Math.exp(-dt*30));o.y+=(y-o.y)*(1-Math.exp(-dt*30))}else{o.x+=(x-o.x)*k;o.y+=(y-o.y)*k}let d=r-o.r;d-=Math.round(d/TAU)*TAU;o.r+=d*k;o.s+=(1-o.s)*k})},
  down(x,y){const i=hit(x,y);drag=i<0?null:{i,x,y,d:0,on:false}},
  move(x,y){if(!drag)return;const dx=x-drag.x,dy=y-drag.y;drag.d+=Math.hypot(dx,dy);if(!drag.on&&drag.d<.03)return;drag.on=true;drag.x=x;drag.y=y;if(a.p.apart>.01)return;save(drag.i,m=>{m[0]+=dx/S();m[1]+=dy/S()})},
  up(){if(drag&&!drag.on)save(drag.i,m=>{m[2]=mod(m[2]+45,360)});drag=null},
  draw(g,t){const p=a.p,L=list(),n=p.herd,small=S();
   // うしろを歩くなかま
   for(let i=0;i<n;i++){const z=.13+.1*((i*7)%5)/4,span=a.w*2+.8,x=mod(i*span*.618+t*.05*(1+z*3),span)-span/2,y=a.h*(-.78+1.6*(((i*5+2)%14)/14))+.02*Math.sin(t*1.4+i),al=.2+z;g.save();g.translate(x,y);if(['fox','bird','fish','elephant'].includes(p.animal))g.scale(-1,1);for(const q of L){g.save();g.translate(q[1]*z*1.6,q[2]*z*1.6);g.rotate(rad(q[5])+q[7]*.1*Math.sin(t*2+i));paper(g,q,z*1.6,al,t,0,false);g.restore()}g.restore()}
   const halo=glow(a.k(3));g.globalCompositeOperation='lighter';halo(g,0,cy(),small*1.5,.35*(1-a.e.apart));
   L.forEach((q,i)=>{const o=P[i];if(!o)return;g.save();g.translate(o.x,o.y);g.rotate(o.r);paper(g,q,small*o.s*(drag?.i===i?1.06:1),1,t,i,true);g.restore()})},
  guide(g,label){const L=list();L.forEach((q,i)=>{const o=P[i];if(!o)return;const w=q[3]*S(),h=q[4]*S();g.save();g.translate(o.x,o.y);g.rotate(o.r);path(g,q[0],w,h);g.strokeStyle='#fff';g.lineWidth=a.g*2;if(q[0]==='t')g.setLineDash([7*a.g,5*a.g]);if(q[0]==='s')g.setLineDash([2*a.g,5*a.g]);g.stroke();g.restore();if(Math.min(w,h)>.16)pill(g,o.x,o.y,11),label('n'+i,o.x,o.y,String(i+1),{size:.8})})}
 }},
 learn:{
  about:'生きものは、まる・さんかく・しかくの かみだけで できて います。',
  tex(p){const c=p.animal==='odd'?null:count(Z[p.animal]);if(!c)return[{note:'ふしぎな 生きものは、左と 右が おなじ かたちに なって います。まる・さんかく・しかくを さがそう。'}];return[{note:'つかった かみの {数|かず}（まる・さんかく・しかく）',tex:`${c.join('+')}=${c[0]+c[1]+c[2]}`},{note:'{白|しろ}い せんの かたち：まるは つながった せん、さんかくは ながい てんせん、しかくは みじかい てんせん'}]},
  table:p=>{const l=p.animal==='odd'?names.filter(n=>n[0]!=='odd'):names.filter(n=>n[0]===p.animal);return{head:['生きもの','まる','さんかく','しかく'],rows:l.map(([k,n])=>[n,...count(Z[k])])}},
  ask:['いちばん 上に ある かたちは なに？　いちばん 下は？','さんかくだけを うごかして、べつの 生きものに してみよう。','「ばらばらに する」を 1に して、まるが いくつ あるか かぞえよう。']
 },
 check(){return[['どの生き物にも3つの形がある',Object.values(Z).every(l=>count(l).every(n=>n>0))],['まるは、たてとよこが同じ',Object.values(Z).flat().every(q=>q[0]!=='o'||q[3]===q[4])]]}
}};
