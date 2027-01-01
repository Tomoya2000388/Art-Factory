// 二進法の紋章：1行が1つの二進数。1の所だけランプがともる。輪にならべると、数が紋章になる
export default ({TAU,PI,clamp,mod,mix,num,css,blend,glow})=>{
 const bit=(v,i)=>v>>i&1,bin=(v,n)=>v.toString(2).padStart(n,'0'),KEYS=['r1','r2','r3','r4','r5','r6','r7','r8'];
 const V=[165,90,60,219,36,126,195,129];
 return {
 hint:'ランプを押すと、0 と 1 が入れかわります',colors:['#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],glow:.6,still:5,
 params:[
  {k:'form',ja:'ならべ方',type:'pick',opts:[['ring','輪の紋章'],['mirror','左右対称'],['grid','ランプの列']],v:'ring',main:true},
  {k:'bits',ja:'けた数（ビット）',min:3,max:8,v:8,main:true,nice:[5,8]},
  {k:'rows',ja:'段の数',min:1,max:8,v:7,main:true,nice:[4,8]},
  {k:'fold',ja:'輪のくり返し',min:2,max:12,v:6,main:true,if:p=>p.form==='ring',nice:[3,10]},
  ...KEYS.map((k,i)=>({k,ja:`${i+1}段めの数`,min:0,max:255,v:V[i],main:i<8,if:p=>p.rows>i,nice:[1,255]})),
  {k:'count',ja:'1ずつ数える',type:'toggle',v:false,main:true},
  {k:'pace',ja:'数える速さ',min:.5,max:12,step:.5,v:3,if:p=>p.count},
  {k:'wire',ja:'となりの1をつなぐ',type:'toggle',v:true},
  {k:'size',ja:'ランプの大きさ',min:.4,max:1.6,step:.05,v:1},
 ],
 fix(p){const m=2**p.bits-1;for(const k of KEYS)p[k]=Math.min(p[k],m)},
 presets:[
  {ja:'雪の結晶',p:{fold:6,rows:8,r1:255,r2:129,r3:66,r4:36,r5:153,r6:66,r7:36,r8:24},colors:['#ffffff','#cfe4f2','#7cc8ff','#8fb7ff','#b48cff']},
  {ja:'顔のあるランプ',p:{form:'grid',bits:8,rows:8,r1:60,r2:66,r3:165,r4:129,r5:165,r6:153,r7:66,r8:60},colors:['#ffd773','#ffb347','#fff1c9','#ff9a76','#ff5d8f']},
  {ja:'数える輪',p:{count:true,fold:10,bits:6,rows:6,pace:4,r1:1,r2:9,r3:17,r4:25,r5:33,r6:41},colors:['#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff']},
  {ja:'左右対称の盾',p:{form:'mirror',bits:6,rows:8,r1:63,r2:33,r3:45,r4:45,r5:33,r6:51,r7:18,r8:12},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff']}],
 create(a){let lit=Array(64).fill(0),n=0,paint=null;const val=j=>a.p[KEYS[j]];
  // ランプの場所。返り値：[x,y,段,けた,大きさ,つながり先の番号...]
  const lamps=()=>{const p=a.p,b=p.bits,r=p.rows,o=[],M=Math.min(a.w,a.h)*.93;if(p.form==='ring'){const f=p.fold,N=b*f,r0=M*(r>1?.24:.6),dr=r>1?(M-r0)/(r-.5):0;for(let j=0;j<r;j++)for(let s=0;s<f;s++)for(let i=0;i<b;i++){const k=s%2&&f%2===0?b-1-i:i,q=(s*b+i+.5)/N*TAU-PI/2,R=r0+dr*j,z=Math.min(TAU*R/N*.46,(dr||.3)*.42);o.push({x:Math.cos(q)*R,y:Math.sin(q)*R,j,i:b-1-k,z,q,R,n:s*b+i})}return{o,w:N,ring:true}}
   const w=p.form==='mirror'?b*2:b,s=Math.min(a.w*1.8/w,a.h*1.7/r,.34);for(let j=0;j<r;j++)for(let c=0;c<w;c++){const k=p.form==='mirror'?(c<b?c:2*b-1-c):c;o.push({x:(c-(w-1)/2)*s,y:(j-(r-1)/2)*s,j,i:b-1-k,z:s*.4,q:0,n:c})}return{o,w,s}};
  const at=(x,y)=>{let b=null,d=9;for(const l of lamps().o){const k=Math.hypot(l.x-x,l.y-y);if(k<Math.max(l.z*1.4,.05)&&k<d){d=k;b=l}}return b};
  const flip=(l,v)=>{const k=KEYS[l.j],now=a.p[k],w=v?now|1<<l.i:now&~(1<<l.i);if(w!==now)a.set(k,w)};
  return {
  step(dt){const s=1-Math.exp(-(a.real||dt)*9);for(let j=0;j<8;j++)for(let i=0;i<8;i++){const k=j*8+i;lit[k]+=(bit(val(j),i)-lit[k])*s}if(a.p.count){n+=dt*a.p.pace;while(n>=1){n--;const m=2**a.p.bits;for(let j=0;j<a.p.rows;j++)a.p[KEYS[j]]=(val(j)+1)%m}}},
  down(x,y,id){const l=at(x,y);if(!l)return;const v=!bit(val(l.j),l.i);paint={id,v};flip(l,v)},move(x,y,id){if(paint?.id!==id)return;const l=at(x,y);if(l)flip(l,paint.v)},up(){paint=null},
  draw(g,t){const p=a.p,{o,w,ring}=lamps(),W=[255,255,255],on=l=>lit[l.j*8+l.i],col=l=>blend(a.line(p.rows>1?l.j/(p.rows-1):.5),a.k(l.i),.28);g.globalCompositeOperation='lighter';
   if(p.wire)for(let k=0;k<o.length;k++){const l=o[k],v=on(l);if(v<.03)continue;const nx=l.n+1<w?o[k+1]:ring?o[k+1-w]:null,dn=o[k+w];for(const m of[nx,dn]){if(!m)continue;const u=v*on(m);if(u<.03)continue;const wave=.5+.5*Math.sin(t*1.6-l.j*.8+l.n*.3);g.strokeStyle=css(blend(col(l),W,.25),u*(.4+.5*wave));g.lineWidth=l.z*.24*p.size;g.beginPath();if(ring&&m===nx){g.arc(0,0,l.R,l.q,l.n+1<w?m.q:m.q+TAU)}else{g.moveTo(l.x,l.y);g.lineTo(m.x,m.y)}g.stroke()}}
   for(const l of o){const v=on(l),c=col(l),tw=.8+.2*Math.sin(t*1.4+l.j*1.3-l.n*.5),z=l.z*p.size;g.strokeStyle=css(c,.32+.3*v);g.lineWidth=a.l;g.beginPath();g.arc(l.x,l.y,z*.62,0,TAU);g.stroke();if(v>.02){glow(c)(g,l.x,l.y,z*2.1,v*tw);g.fillStyle=css(blend(c,W,.55),v*.9);g.beginPath();g.arc(l.x,l.y,z*.46*(.5+.5*v),0,TAU);g.fill()}else{g.fillStyle=css(c,.25);g.beginPath();g.arc(l.x,l.y,z*.12,0,TAU);g.fill()}}},
  guide(g,label){const p=a.p,{o,w,ring,s}=lamps();if(ring){const f=o.filter(l=>l.j===p.rows-1&&l.n<p.bits);for(const l of f){g.fillStyle='rgba(0,0,0,.7)';g.beginPath();g.arc(l.x,l.y,12*a.g,0,TAU);g.fill();label('w'+l.i,l.x,l.y,`2^{${l.i}}`,{size:.85})}g.strokeStyle='rgba(255,255,255,.6)';const q=TAU/p.fold-PI/2;g.beginPath();g.moveTo(0,0);g.lineTo(0,-Math.min(a.w,a.h));g.moveTo(0,0);g.lineTo(Math.cos(q)*2,Math.sin(q)*2);g.stroke()}
   else{const top=o[0].y-s*.62;for(let c=0;c<p.bits;c++)label('w'+c,o[c].x,Math.max(-a.h*.95,top),`2^{${o[c].i}}`,{color:'#ffd27a'});for(let j=0;j<p.rows;j++){const l=o[j*w+w-1];label('v'+j,Math.min(a.w*.94,l.x+s*.85),l.y,`${val(j)}`)}}}
 }},
 learn:{live:true,
  about:'1段が1つの数です。ランプがついている所が 1、消えている所が 0 です。スライダーで十進数を変えると、ランプも変わります。',
  tex(p){const b=p.bits,v=p.r1,on=[];for(let i=b-1;i>=0;i--)if(bit(v,i))on.push(i);return[{note:'1段めの数を読む',tex:`${bin(v,b)}_{(2)}=${on.length?on.map(i=>`2^{${i}}`).join('+'):'0'}`},{note:'十進数にする',tex:on.length>1?`${on.map(i=>2**i).join('+')}=${v}`:`${v}`},{note:`${b} けたで表せる数`,tex:`0\\ \\text{から}\\ 2^{${b}}-1=${2**b-1}\\ \\text{までの }${2**b}\\text{ 個}`},{note:`${p.rows} 段の紋章の種類`,tex:`2^{${b}\\times ${p.rows}}=2^{${b*p.rows}}\\ \\text{通り}`}]},
  table:p=>({head:['段','二進法','十進法'],rows:KEYS.slice(0,p.rows).map((k,i)=>[i+1,`$${bin(p[k],p.bits)}_{(2)}$`,p[k]])}),
  ask:['いちばん左のランプだけをつけた数と、それより右を全部つけた数は、どちらがいくつ大きいですか。','「1ずつ数える」をつけると、右はしのランプは何回ごとに変わりますか。左はしではどうですか。','8段の数を書きとめて友だちに伝えると、同じ紋章を作れます。画像の情報はどのように送られているのでしょう。'],
  more:()=>[{note:'二進法で1けた左へずらすと、数は2倍になります',tex:'101_{(2)}=5,\\quad 1010_{(2)}=10'}]
 },
 check(){let ok=true;for(let v=0;v<256;v++){let s=0;for(let i=0;i<8;i++)s+=bit(v,i)*2**i;ok&&=s===v&&parseInt(bin(v,8),2)===v}return[['二進数と十進数の行き来',ok],['1が8つで255',parseInt('11111111',2)===255]]}
}};
