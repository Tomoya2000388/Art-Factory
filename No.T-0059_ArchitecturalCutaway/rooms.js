// 断面で見える部屋。家具はすべて部屋の高さ q に合わせて作り、人が立つ場所を r.spots に入れる
import {THREE,TAU,lerp} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-13';
import {Solid} from './solid.js?v=20261231-13';
import {WORLDS,sprites,backdrop,air,inst,at,motes,GLOW} from './worlds.js?v=20261231-13';
const pick=(r,a)=>a[Math.floor(r.rand()*a.length)%a.length],C=(h,k=1)=>new THREE.Color(h).multiplyScalar(k);
const bays=(r,k)=>{const n=Math.max(1,Math.round(r.w/(r.q*k))),w=r.w/n;return Array.from({length:n},(_,i)=>({x:r.x0+w*(i+.5),w,i,n}))};
const spot=(r,x,z,pose,yaw=0,o={})=>r.spots.push({x,y:r.y0,z,pose,yaw,...o});
// 床・壁・天井と幅木
function base(r,o,{floor='#8a5a33',ceil='#d8cfc0',wall='#7f8f8a',pf='wood',pw='paper',trim='#efe4cf',dado}={}){
 const {q,D}=r,y=r.y0;o.room(r.x0,y,-D,r.x1,r.y1,0,{floor,ceil,back:wall,side:wall,pf,pb:pw,ps:pw});
 if(trim){o.box(r.cx,y+q*.03,-D+q*.01,r.w,q*.06,q*.02,trim).box(r.cx,r.y1-q*.02,-D+q*.012,r.w,q*.04,q*.03,trim);for(const x of [r.x0+q*.006,r.x1-q*.006])o.box(x,y+q*.03,-D/2,q*.015,q*.06,D,trim)}
 if(dado){o.box(r.cx,y+q*.16,-D+q*.006,r.w,q*.32,q*.012,dado,{p:'tile',g:.8});for(const x of [r.x0+q*.004,r.x1-q*.004])o.box(x,y+q*.16,-D/2,q*.01,q*.32,D,dado,{p:'tile',g:.8})}
}
const lampOn=(r,o,x,z,c='#ffe0a0',L=.14)=>{const {q}=r;o.rod([x,r.y1,z],[x,r.y1-q*L,z],q*.005,'#4a3c28').cyl(x,r.y1-q*(L+.03),z,q*.1,q*.07,c,{top:.5,e:1.6,n:18})};
const night=(r,o,x,y,w,h)=>{const {q,D}=r,z=-D+q*.012;o.box(x,y,z,w+q*.05,h+q*.05,q*.02,'#efe8da').box(x,y,z+q*.012,w,h,q*.006,'#2a4a8a',{e:.7}).box(x,y,z+q*.02,q*.012,h,q*.01,'#efe8da').box(x,y,z+q*.02,w,q*.012,q*.01,'#efe8da')};
const warm=(r,x,k=1,o={})=>air(r,{lp:[x,r.y1-r.q*.3,-r.D*.42],lc:'#ffdcaa',lk:2.5*k,lr:Math.max(1.15,r.w/r.q*.75),top:'#4c4038',bot:'#46382c',...o});
const books=(r,o,x,y,z,w,h,d)=>{const {q}=r;let b=-w/2;while(b<w/2-q*.012){const a=q*(.012+.018*r.rand());if(r.rand()<.92)o.box(x+b+a/2,y+h*(.4+.05*r.rand()),z,a*.9,h*(.75+.2*r.rand()),d,pick(r,['#8e2b2b','#2d5a7a','#c79a45','#3c6b46','#6b3f77','#d8cbb0']));b+=a}};

function bedroom(r){
 const {q,D}=r,o=new Solid,y=r.y0,col=pick(r,['#6d8fb5','#c98a9c','#8a9c6c','#c9a25a','#7a6aa8']);base(r,o,{wall:pick(r,['#55708f','#8a6a78','#6f7f5c','#9a7d58']),floor:'#8f6038'});
 const L=bays(r,1.7);for(const b of L){const f=b.i%2?-1:1,x=b.x-f*b.w*.08,z=-D*.5,w=q*.78,d=Math.min(D*.62,q*.5);
  o.box(x,y+q*.09,z,w,q*.12,d,'#7a4d2c',{p:'wood'}).box(x+f*q*.02,y+q*.18,z,w*.96,q*.09,d*.94,'#f3ede0').box(x+f*w*.13,y+q*.205,z,w*.7,q*.085,d*.98,col).box(x-f*w*.5,y+q*.23,z,q*.045,q*.42,d,'#7a4d2c',{p:'wood'}).box(x-f*w*.36,y+q*.25,z,q*.13,q*.06,d*.66,'#ffffff');
  const nx=x-f*(w*.5+q*.13);o.box(nx,y+q*.11,z-d*.2,q*.17,q*.22,q*.17,'#6a4226',{p:'wood'}).cyl(nx,y+q*.26,z-d*.2,q*.012,q*.08,'#caa05a').cyl(nx,y+q*.33,z-d*.2,q*.06,q*.08,'#ffd896',{top:.6,e:2,n:16});
  night(r,o,x+f*q*.1,y+q*.62,q*.3,q*.32);for(const a of [-1,1])o.box(x+f*q*.1+a*q*.2,y+q*.6,-D+q*.04,q*.09,q*.48,q*.03,col);
  o.box(x+f*(w*.5+q*.2),y+q*.36,-D+q*.1,q*.3,q*.72,q*.18,'#8a5a34',{p:'wood'}).box(x+f*(w*.5+q*.2),y+q*.36,-D+q*.195,q*.008,q*.66,q*.006,'#3a2414').ball(x+f*(w*.5+q*.17),y+q*.36,-D+q*.2,q*.011,'#e0b860',{n:7});
  o.box(x+f*q*.1,y+q*.006,z+d*.5,w*.9,q*.01,q*.3,'#e2d3b8');spot(r,x-f*w*.33,z,'sleep',f>0?Math.PI/2:-Math.PI/2,{y:y+q*.265,len:f});spot(r,x+f*w*.55,z+d*.4,'stand',-f*1.1)}
 warm(r,L[0].x-r.q*.4,.85);r.solid(o);return ()=>{};
}
function kitchen(r){
 const {q,D}=r,o=new Solid,y=r.y0,cab=pick(r,['#4f7f78','#c7694a','#d9c48a','#5a6f94']);base(r,o,{wall:'#e4dcc6',floor:'#e6e2d8',pf:'tile',pw:'none',dado:'#8fc0b8'});
 const L=bays(r,1.8);for(const b of L){const w=b.w*.86,z=-D+q*.14,n=Math.max(3,Math.round(w/(q*.24)));
  for(let i=0;i<n;i++){const x=b.x-w/2+w*(i+.5)/n,k=w/n;if(i===0){o.box(x,y+q*.4,z,k*.94,q*.8,q*.26,'#e8ecee',{g:.9}).box(x,y+q*.52,z+q*.132,k*.9,q*.008,q*.004,'#8a9296').box(x+k*.34,y+q*.62,z+q*.14,q*.012,q*.14,q*.012,'#9aa2a6',{g:1});continue}
   o.box(x,y+q*.16,z,k*.96,q*.3,q*.24,cab).box(x,y+q*.16,z+q*.124,k*.8,q*.24,q*.006,cab,{g:.4}).box(x,y+q*.25,z+q*.132,k*.3,q*.01,q*.01,'#e0c070',{g:1}).box(x,y+q*.325,z+q*.01,k,q*.025,q*.27,'#f1ede4',{g:.7});
   if(i%3===1){o.box(x,y+q*.16,z+q*.127,k*.7,q*.2,q*.006,'#20242a',{g:1}).box(x,y+q*.12,z+q*.13,k*.5,q*.05,q*.004,'#ff9a3a',{e:1.2});for(const a of [-1,1])o.cyl(x+a*k*.22,y+q*.343,z,q*.045,q*.012,'#22252a',{n:14});o.cyl(x-k*.22,y+q*.385,z,q*.05,q*.075,'#c8583a',{g:.9,n:16}).box(x,y+q*.7,z+q*.02,k*.9,q*.1,q*.2,'#c9d0d4',{g:1}).cyl(x,y+q*.85,z-q*.02,q*.06,q*.26,'#b8c0c6',{g:1});r.stove=[x-k*.22,y+q*.44,z]}
   else{o.box(x,y+q*.72,z-q*.03,k*.94,q*.26,q*.17,cab).box(x,y+q*.72,z+q*.06,k*.76,q*.2,q*.006,'#dfeef2',{g:1});if(r.rand()<.7)o.cyl(x-k*.15,y+q*.38,z,q*.03,q*.08,pick(r,['#d9533c','#e8c060','#5f9b55']),{n:10}).ball(x+k*.18,y+q*.365,z+q*.03,q*.03,'#e08a3a',{n:8})}}
  const tx=b.x+q*.05,tz=-D*.38;o.box(tx,y+q*.3,tz,q*.62,q*.03,q*.32,'#a06a3a',{p:'wood',g:.5});for(const a of [-1,1])for(const e of [-1,1])o.box(tx+a*q*.27,y+q*.15,tz+e*q*.12,q*.03,q*.3,q*.03,'#7a4a26');o.cyl(tx,y+q*.33,tz,q*.07,q*.03,'#f0eadc',{top:1.3,n:16}).ball(tx-q*.02,y+q*.36,tz,q*.03,'#d9432c',{n:8}).ball(tx+q*.03,y+q*.36,tz+q*.01,q*.03,'#e8b030',{n:8});
  for(const a of [-1,1]){const cx=tx+a*q*.42;o.box(cx,y+q*.18,tz,q*.18,q*.02,q*.18,'#7a4a26').box(cx+a*q*.085,y+q*.32,tz,q*.018,q*.28,q*.17,'#7a4a26');for(const m of [-1,1])o.box(cx+m*q*.07,y+q*.09,tz,q*.018,q*.18,q*.15,'#7a4a26');spot(r,cx,tz,'sit',-a*Math.PI/2,{seat:.19})}
  spot(r,b.x-w*.12,z+q*.24,'cook',Math.PI);lampOn(r,o,tx,tz,'#ffd896',.2)}
 warm(r,L[0].x,.95,{lc:'#ffe6c4'});r.solid(o);const st=sprites(r,8,'float n=fbm(vec3(u*1.5+k.w,k.w*7.));a=smoothstep(.9,0.,d+(.5-n)*.8)*.2;');
 return t=>{for(let i=0;i<8;i++){const u=(i/8+t.p*r.every(4,t))%1,p=r.stove||[r.cx,r.cy,-D];st.set(i,p[0]+Math.sin(u*7+i)*q*.02,p[1]+u*q*.22,p[2]+q*.05,q*(.06+.14*u),C('#ffffff',.8*Math.sin(u*Math.PI)),i)}st.flush()};
}
function bath(r){
 const {q,D}=r,o=new Solid,y=r.y0,k=pick(r,['#5fb4c0','#e08a9a','#6fb088','#d9b45a']);base(r,o,{wall:k,floor:'#f0f0ea',pf:'tile',pw:'tile',trim:'#ffffff',ceil:'#eef4f4'});
 const L=bays(r,1.6);for(const b of L){const x=b.x-q*.12,z=-D*.42;o.ball(x,y+q*.2,z,q*.36,'#fbfbf8',{sy:.48,sz:.55,g:1,n:22}).box(x,y+q*.34,z,q*.66,q*.012,q*.3,'#cfe8f0',{g:1,e:.12});for(const a of [-1,1])for(const e of [-1,1])o.ball(x+a*q*.2,y+q*.03,z+e*q*.12,q*.03,'#d8b050',{g:1,n:8});
  for(let i=0;i<16;i++)o.ball(x+q*(r.rand()-.5)*.56,y+q*(.36+.04*r.rand()),z+q*(r.rand()-.5)*.22,q*(.025+.03*r.rand()),'#ffffff',{e:.35,n:8});
  o.rod([x-q*.3,y+q*.3,z-q*.1],[x-q*.3,y+q*.85,z-q*.1],q*.01,'#d8b050',{g:1}).rod([x-q*.3,y+q*.85,z-q*.1],[x-q*.14,y+q*.85,z-q*.05],q*.01,'#d8b050',{g:1}).cyl(x-q*.14,y+q*.83,z-q*.05,q*.05,q*.025,'#d8b050',{g:1,n:14,top:.5});
  const sx=b.x+q*.42;o.cyl(sx,y+q*.15,-D+q*.14,q*.04,q*.3,'#ffffff',{g:1}).ball(sx,y+q*.33,-D+q*.14,q*.11,'#ffffff',{sy:.4,g:1,n:16}).box(sx,y+q*.66,-D+q*.015,q*.26,q*.34,q*.02,'#e8c060',{g:1}).box(sx,y+q*.66,-D+q*.028,q*.22,q*.3,q*.006,'#bcd8e8',{e:.45,g:1});
  spot(r,x+q*.08,z,'bath',-Math.PI/2,{y:y+q*.17});spot(r,sx,-D+q*.42,'stand',Math.PI)}
 warm(r,L[0].x,.95,{lc:'#f2f8ff',top:'#5a6a70',bot:'#4a5458'});r.solid(o);const s=sprites(r,20,'a=smoothstep(.55,.95,d)*smoothstep(1.,.95,d)*.7+pow(max(0.,1.-length(u-vec2(-.35,.4))*3.),2.);');
 return t=>{for(let i=0;i<20;i++){const u=(i*.618+t.p*r.every(7,t))%1,b=L[i%L.length];s.set(i,b.x-q*.12+q*.5*((i*.377%1)-.5)+Math.sin(u*9+i)*q*.04,y+q*(.38+u*.5),-D*.35,q*.05*(.4+.6*((i*.71)%1)),C('#d8f4ff',.8*Math.sin(u*Math.PI)))}s.flush()};
}
// 階段室。踊り場で折り返して、上の階までつながって見える
function stairs(r){
 const {q,D}=r,o=new Solid,y=r.y0,H=r.h,n=9,c=pick(r,['#a8623a','#8a8f98','#7a4a2c']);base(r,o,{wall:pick(r,['#c9b27a','#8aa0a8','#b88a78']),floor:'#cfc6b4',pf:'tile'});
 const W=Math.min(r.w*.9,q*1.3),x0=r.cx-W/2,dw=D*.4;for(let i=0;i<n;i++){const h=H*.5*(i+1)/n,x=x0+W*.78*(i+.5)/n;o.box(x,y+h/2,-D*.28,W*.78/n,h,dw,'#d9cfbd').box(x,y+h,-D*.28,W*.78/n*1.15,q*.018,dw*1.03,c,{p:'wood'}).rod([x,y+h,-D*.28+dw*.48],[x,y+h+q*.2,-D*.28+dw*.48],q*.007,'#2c2a2a');const x2=x0+W*(1-.78*(i+.5)/n)-W*.0,h2=H*.5+H*.5*(i+1)/n;o.box(x2-W*.22+0,y+h2-q*.03,-D*.74,W*.78/n*1.1,q*.05,dw,c,{p:'wood'})}
 o.box(x0+W*.89,y+H*.5-q*.02,-D*.5,W*.24,q*.05,D*.9,'#d9cfbd').rod([x0,y+H*.05+q*.2,-D*.28+dw*.48],[x0+W*.78,y+H*.5+q*.2,-D*.28+dw*.48],q*.014,c);
 lampOn(r,o,x0+W*.3,-D*.5,'#fff0c8',.1);spot(r,x0+W*.2,-D*.28,'climb',Math.PI/2,{x1:x0+W*.74,h1:H*.5});if(r.w>q*2)spot(r,r.x1-q*.3,-D*.4,'walk',0,{x1:r.x1-q*.6});
 warm(r,x0+W*.3,.95);r.solid(o);return ()=>{};
}
function office(r){
 const {q,D}=r,o=new Solid,y=r.y0;base(r,o,{wall:pick(r,['#b9c4cc','#c9c4b4','#a4b8b0']),floor:'#5c6874',pf:'none',pw:'none',ceil:'#e8ecee',trim:'#8a949c'});const L=bays(r,1);
 for(const b of L){const x=b.x,z=-D*.52;o.box(x,y+q*.3,z,q*.7,q*.025,q*.3,'#e9e2d4',{g:.5}).box(x+q*.26,y+q*.15,z,q*.14,q*.28,q*.27,'#7e8a94').box(x-q*.32,y+q*.15,z,q*.02,q*.3,q*.27,'#7e8a94').box(x+q*.02,y+q*.46,z-q*.07,q*.32,q*.2,q*.015,'#20242a',{g:1}).box(x+q*.02,y+q*.46,z-q*.078,q*.29,q*.17,q*.005,pick(r,['#59c8ff','#7affc0','#ffd070']),{e:1.4}).box(x+q*.02,y+q*.34,z-q*.07,q*.02,q*.08,q*.02,'#40464c').box(x+q*.02,y+q*.32,z+q*.06,q*.22,q*.012,q*.08,'#d8dcdf').cyl(x-q*.22,y+q*.35,z,q*.025,q*.06,'#d9533c',{n:10});
  o.cyl(x,y+q*.09,z+q*.26,q*.015,q*.18,'#30343a').box(x,y+q*.18,z+q*.26,q*.2,q*.035,q*.19,'#2f6f9a').cyl(x,y+q*.015,z+q*.26,q*.1,q*.02,'#30343a',{n:5});spot(r,x,z+q*.25,'type',Math.PI,{seat:.2});
  o.box(x,r.y1-q*.012,-D*.5,q*.5,q*.02,q*.14,'#ffffff',{e:1.7});if(b.i%2)o.box(x,y+q*.36,-D+q*.07,q*.55,q*.7,q*.14,'#d8d2c4'),[0,1,2,3].forEach(j=>books(r,o,x,y+q*(.05+.17*j),-D+q*.13,q*.48,q*.14,q*.04));else o.box(x,y+q*.66,-D+q*.012,q*.6,q*.34,q*.015,'#ffffff',{g:.6}),[0,1,2,3,4].forEach(j=>o.box(x-q*.2+j*q*.1,y+q*(.55+.04*r.rand()),-D+q*.022,q*.05,q*(.06+.16*r.rand()),q*.004,pick(r,['#3f8fd0','#e0703c','#58b070'])));}
 spot(r,r.x0+r.w*.15,-D*.18,'walk',0,{x1:r.x0+r.w*.85});air(r,{lp:[r.cx,r.y1-q*.15,-D*.35],lc:'#eaf4ff',lk:2.1,lr:Math.max(1.3,r.w/q*.8),top:'#58646c',bot:'#4a5056'});r.solid(o);return ()=>{};
}
function lab(r){
 const {q,D}=r,o=new Solid,y=r.y0,g=[r.palC(0),r.palC(.5),r.palC(1)].map(c=>'#'+c.getHexString());base(r,o,{wall:'#5c7480',floor:'#c4d0d4',pf:'tile',pw:'metal',ceil:'#3a464e',trim:'#2a343a'});const L=bays(r,1.1);
 for(const b of L){if(b.i%2===0){const x=b.x,z=-D*.6;o.cyl(x,y+q*.06,z,q*.2,q*.12,'#2c363c',{g:.9,n:24}).cyl(x,r.y1-q*.1,z,q*.2,q*.2,'#2c363c',{g:.9,n:24}).cyl(x,y+q*.44,z,q*.155,q*.66,g[b.i%3],{e:.55,g:1,n:24});for(let j=0;j<3;j++)o.ring(x,y+q*(.16+.28*j),z,q*.165,q*.012,'#a8b4ba',{r:[Math.PI/2,0,0],g:1});o.ball(x,y+q*.46,z+q*.15,q*.06,'#f4ffe8',{e:1.3,sy:1.5}).ball(x,y+q*.34,z+q*.15,q*.045,'#f4ffe8',{e:1.1,sy:1.8})}
  else{const x=b.x,z=-D*.5;o.box(x,y+q*.17,z,q*.7,q*.32,q*.28,'#dfe6e8').box(x,y+q*.34,z,q*.76,q*.025,q*.32,'#38444a',{g:.9});for(let j=0;j<5;j++){const c=g[j%3],X=x-q*.28+j*q*.14;o.cyl(X,y+q*.4,z,q*.035,q*.1,c,{e:1,top:.35,n:12}).cyl(X,y+q*.47,z,q*.012,q*.06,'#e0f0f0',{g:1})}o.box(x,y+q*.68,-D+q*.02,q*.66,q*.26,q*.03,'#10181c',{g:1}).box(x,y+q*.68,-D+q*.037,q*.6,q*.21,q*.005,'#58ffd0',{e:.8,p:'window',s:.3});spot(r,x,z+q*.28,'cook',Math.PI,{coat:'#f4f7f8'})}}
 air(r,{lp:[r.cx,r.y1-q*.25,-D*.4],lc:'#d4f4ff',lk:1.7,lr:Math.max(1.3,r.w/q*.8),top:'#40545e',bot:'#2e3c42'});r.solid(o);const m=motes(r,Math.round(14*r.w/q),.03,g[0],1.4);return t=>m(t);
}
function disco(r){
 const {q,D}=r,o=new Solid,y=r.y0,bl=r.x1-r.x0;o.room(r.x0,y,-D,r.x1,r.y1,0,{floor:'#2a2438',ceil:'#241f38',back:'#4a3f78',side:'#4a3f78',pb:'metal',ps:'metal',gf:1});
 const n=Math.max(4,Math.round(r.w/(q*.24))),m=4,tw=r.w/n,td=D/m,T=[];const tile=new Solid;tile.box(0,0,0,1,1,1,'#ffffff',{e:1});const F=inst(r,tile.build(),n*m);for(let i=0;i<n*m;i++){at(F,i,r.x0+tw*((i%n)+.5),y+q*.012,-td*((i/n|0)+.5),[tw*.9,q*.02,td*.9]);F.setColorAt(i,C('#000'))}
 for(const b of bays(r,1.5)){for(const a of [-1,1]){const x=b.x+a*b.w*.36;o.box(x,y+q*.3,-D+q*.13,q*.24,q*.58,q*.2,'#3a3648',{g:.6});for(const h of [.16,.4])o.ring(x,y+q*h,-D+q*.235,q*.08,q*.012,'#5c5870',{r:[0,0,0],g:1}).ball(x,y+q*h,-D+q*.23,q*.05,'#30303a',{sz:.4,g:1})}o.box(b.x,y+q*.18,-D+q*.17,q*.5,q*.34,q*.2,'#2a2440',{g:.7}).cyl(b.x-q*.12,y+q*.36,-D+q*.17,q*.07,q*.015,'#0a0a0a',{g:1,n:20}).cyl(b.x+q*.12,y+q*.36,-D+q*.17,q*.07,q*.015,'#0a0a0a',{g:1,n:20});spot(r,b.x,-D+q*.06,'dj',0)}
 for(let i=0,k=Math.max(2,Math.round(r.w/q*2));i<k;i++)spot(r,r.x0+r.w*(i+.5)/k,-D*(.25+.35*((i*.618)%1)),'dance',(r.rand()-.5)*1.6);
 const balls=bays(r,1.5).map(b=>{const s=new Solid,g=new THREE.SphereGeometry(1,16,10),p=g.toNonIndexed();p.computeVertexNormals();s.raw({p:p.attributes.position.array,n:p.attributes.normal.array},new THREE.Matrix4,'#e8ecff',{g:1,e:.35});const e=new THREE.Mesh(s.build(),r.mat());e.scale.setScalar(q*.09);e.position.set(b.x,r.y1-q*.16,-D*.45);r.group.add(e);o.rod([b.x,r.y1,-D*.45],[b.x,r.y1-q*.1,-D*.45],q*.005,'#888');return e});
 r.solid(o);air(r,{lp:[r.cx,r.y1-q*.2,-D*.4],lc:'#ffffff',lk:1.6,lr:Math.max(1.6,r.w/q*.9),top:'#6a5aa0',bot:'#4a3570',ao:.4,dir:['#d8c8ff',.35],dv:[-.3,.5,.8]});
 const beams=sprites(r,balls.length*4,'float x=u.x*2.2-u.y*0.;a=pow(max(0.,1.-abs(x)),2.)*smoothstep(1.,-.6,-u.y)*.4*smoothstep(-1.,-.4,u.y+.2);'),c=new THREE.Color;
 return t=>{const k=Math.max(1,Math.round(t.dur*2)),b=t.beats??t.p*k,step=Math.floor(b),f=1-(b-step);for(let i=0;i<n*m;i++){const h=Math.sin((i*12.9898+step*78.233))*43758.5453,v=h-Math.floor(h);F.setColorAt(i,c.copy(r.palC(v)).multiplyScalar(v>.45?.35+1.1*f:.06))}F.instanceColor.needsUpdate=true;r.lc.copy(r.palC((step*.37)%1)).multiplyScalar(1.6+2*f);balls.forEach((e,j)=>{e.rotation.y=t.p*TAU*r.every(6,t);for(let i=0;i<4;i++)beams.set(j*4+i,e.position.x+(i-1.5)*q*.28+Math.sin(t.p*TAU*r.every(5,t)+i*2)*q*.12,y+q*.45,-D*(.2+.12*i),q*.75,C('#'+r.palC((i*.33+step*.21)%1).getHexString(),.55+.5*f))});beams.flush()};
}
function greenhouse(r){
 const {q,D}=r,o=new Solid,y=r.y0;o.room(r.x0,y,-D,r.x1,r.y1,0,{floor:'#8a7458',ceil:'#dff0e8',back:'#a8d8e0',side:'#a8d0c8',pf:'brick'});for(let i=0,n=Math.max(3,Math.round(r.w/(q*.35)));i<=n;i++)o.box(r.x0+r.w*i/n,r.cy,-D+q*.01,q*.02,r.h,q*.03,'#f4f7f2');for(const h of [.35,.7])o.box(r.cx,y+r.h*h,-D+q*.01,r.w,q*.02,q*.03,'#f4f7f2');
 const leaf=(x,z,s,c)=>{for(let i=0;i<9;i++){const a=i/9*TAU+r.rand(),l=s*(.7+.5*r.rand());o.tube([[x,y+s*.25,z],[x+Math.cos(a)*l*.35,y+s*(.7+.3*r.rand()),z+Math.sin(a)*l*.3],[x+Math.cos(a)*l*.8,y+s*(.6+.3*r.rand()),z+Math.sin(a)*l*.5]],s*.035,c,{n:5,seg:6}).ball(x+Math.cos(a)*l*.6,y+s*.85,z+Math.sin(a)*l*.42,s*.17,c,{sy:.35,n:8}).ball(x+Math.cos(a)*l*.85,y+s*.68,z+Math.sin(a)*l*.55,s*.13,c,{sy:.4,n:8})}};
 for(let i=0,n=Math.round(5*r.w/q+3);i<n;i++){const x=r.x0+r.w*(i+.5)/n,z=-D*(.3+.55*((i*.618)%1)),s=q*(.32+.35*r.rand());o.cyl(x,y+s*.13,z,s*.17,s*.26,'#c46a40',{top:1.35,n:14});leaf(x,z,s,pick(r,['#3f8f4a','#5aa84a','#2f7a58','#7ab84a']));if(r.rand()<.5)for(let j=0;j<4;j++)o.ball(x+s*(r.rand()-.5)*.7,y+s*(.8+.3*r.rand()),z+s*.35,s*.07,pick(r,['#ff6f91','#ffd24a','#ff8f4a','#e8e0ff']),{e:.35,n:8})}
 for(const b of bays(r,.8)){for(let j=0;j<5;j++)o.tube([[b.x+(j-2)*q*.05,r.y1,-D*.5],[b.x+(j-2)*q*.09,r.y1-q*(.15+.1*r.rand()),-D*.45],[b.x+(j-2)*q*.08,r.y1-q*(.25+.2*r.rand()),-D*.45]],q*.012,'#4f9a4a',{n:5,seg:6})}
 spot(r,r.x0+r.w*.3,-D*.18,'cook',0);if(r.w>q*1.4)spot(r,r.x0+r.w*.2,-D*.14,'walk',0,{x1:r.x0+r.w*.85});
 air(r,{lp:[r.cx,r.y1-q*.1,-D*.3],lc:'#fff4d0',lk:1.7,lr:Math.max(1.4,r.w/q*.8),top:'#6f9088',bot:'#4a5a40',dir:['#fff0c0',.7],dv:[-.5,.8,.4]});r.solid(o);const m=motes(r,Math.round(12*r.w/q),.035,'#fff0a0',1.2);return t=>m(t);
}
function attic(r){
 const {q,D}=r,o=new Solid,y=r.y0;base(r,o,{wall:'#7a583a',floor:'#6a4528',pw:'wood',ceil:'#4a3220',trim:null});for(let i=0,n=Math.max(2,Math.round(r.w/(q*.7)));i<=n;i++){const x=r.x0+r.w*i/n;o.box(x,r.cy,-D+q*.03,q*.06,r.h,q*.06,'#4a2f1a',{p:'wood'}).box(x,r.y1-q*.05,-D/2,q*.06,q*.08,D,'#4a2f1a',{p:'wood'})}
 for(let i=0,n=Math.round(5*r.w/q+2);i<n;i++){const x=r.x0+r.w*(.04+.92*(i+.5)/n),z=-D*(.35+.45*((i*.618)%1)),s=q*(.13+.13*r.rand()),k=i%4;if(k===0)o.box(x,y+s*.45,z,s*1.5,s*.9,s,'#8a4f28',{p:'wood'}).cyl(x,y+s*.9,z,s*.5,s*1.5,'#9a5a30',{r:[0,0,Math.PI/2],n:16}).box(x,y+s*.75,z+s*.52,s*.2,s*.25,s*.04,'#e0b850',{g:1});else if(k===3)o.cyl(x,y+s*.05,z,s*.35,s*.1,'#5a3a20',{n:14}).rod([x,y,z],[x,y+s*1.6,z],s*.05,'#5a3a20').ball(x,y+s*1.4,z,s*.32,'#d8c0a0',{sy:1.5}).ball(x,y+s*2,z,s*.12,'#5a3a20');else{o.box(x,y+s*.5,z,s*1.2,s,s,'#b88a54').box(x,y+s*.5,z+s*.505,s*.16,s,s*.01,'#e2c890');if(r.rand()<.6)o.box(x+s*.1,y+s*1.35,z,s*.85,s*.7,s*.8,'#c89a60',{r:[0,.3,0]})}}
 lampOn(r,o,r.cx,-D*.45,'#ffc070',.2);night(r,o,r.cx,y+r.h*.6,q*.24,q*.24);spot(r,r.x0+r.w*.25,-D*.2,'stand',.6);warm(r,r.cx,.75,{lc:'#ffb868'});r.solid(o);const m=motes(r,Math.round(16*r.w/q),.016,'#ffd8a0',1.2);return t=>m(t);
}
function theatre(r){
 const {q,D}=r,o=new Solid,y=r.y0;base(r,o,{wall:'#4a1420',floor:'#7a4a2a',pw:'none',ceil:'#2a0c14',trim:'#d8a850'});o.box(r.cx,y+q*.05,-D*.5,r.w,q*.1,D*.9,'#8a5530',{p:'wood',g:.5});
 for(let i=0,n=Math.round(r.w/(q*.055));i<n;i++){const u=(i+.5)/n,x=r.x0+r.w*u,open=Math.abs(u-.5)<.36;o.cyl(x,open?r.y1-q*.1:r.cy+q*.05,-D*(open?.2:.2),r.w/n*.62,open?q*(.2+.05*Math.sin(u*40)):r.h*.9,i%2?'#c22a34':'#a81f2c',{n:8,g:.3})}o.box(r.cx,r.y1-q*.21,-D*.17,r.w*.74,q*.015,q*.02,'#e8c060',{g:1});
 for(let i=0,n=Math.max(3,Math.round(r.w/(q*.3)));i<n;i++)o.ball(r.x0+r.w*(i+.5)/n,y+q*.1,-D*.08,q*.03,'#ffe0a0',{e:2,n:10});for(let i=0,k=Math.max(1,Math.round(r.w/q*1.4));i<k;i++)spot(r,r.x0+r.w*(.22+.56*(i+.5)/k),-D*.5,i%2?'dance':'wave',0,{y:y+q*.1});
 air(r,{lp:[r.cx,r.y1-q*.3,-D*.3],lc:'#ffe8c8',lk:2.6,lr:Math.max(1.2,r.w/q*.55),top:'#401820',bot:'#402418'});r.solid(o);const b=sprites(r,2,'float x=u.x/(.35+.65*(.5-u.y*.5));a=pow(max(0.,1.-abs(x)),1.5)*smoothstep(-1.,-.7,u.y)*smoothstep(1.,.7,u.y)*.35;');return t=>{const a=Math.sin(t.p*TAU*r.every(6,t))*.15;b.set(0,r.cx+r.w*(a-.12),r.cy,-D*.3,r.h*.6,C('#fff0d0',.9));b.set(1,r.cx-r.w*(a-.12),r.cy,-D*.3,r.h*.6,C('#ffd0e0',.9));b.flush()};
}
// 0059と同じ世界にも、人の立つ場所を足す
const wrap=(k,f)=>r=>{const u=WORLDS[k][1](r);f(r);return u};
export const ROOMS={
 parlor:['居間',wrap('parlor',r=>bays(r,1.5).forEach(b=>{spot(r,b.x-r.q*.13,-r.D*.52-r.q*.04,'sit',0,{seat:.19});spot(r,b.x+b.w*.4,-r.D*.25,'walk',0,{x1:b.x-b.w*.3})}))],
 bedroom:['寝室',bedroom],kitchen:['台所',kitchen],bath:['浴室',bath],stairs:['階段室',stairs],
 library:['図書室',wrap('library',r=>bays(r,1.6).forEach(b=>spot(r,b.x-r.q*.1,-r.D*.12,'stand',Math.PI)))],
 office:['仕事部屋',office],lab:['研究室',lab],theatre:['小劇場',theatre],disco:['ダンスフロア',disco],greenhouse:['温室',greenhouse],attic:['屋根裏',attic],
 machine:['機械室',WORLDS.machine[1]],ocean:['水槽・海',WORLDS.ocean[1]],space:['宇宙',WORLDS.space[1]],cave:['結晶の洞窟',WORLDS.cave[1]],forest:['森',WORLDS.forest[1]],city:['夜の街',WORLDS.city[1]],snow:['雪の村',WORLDS.snow[1]],sky:['雲の上',WORLDS.sky[1]],tunnel:['光の回廊',WORLDS.tunnel[1]]
};
export const THEMES={
 house:['人の住む家',{low:['kitchen','parlor','stairs'],mid:['bedroom','bath','parlor','library','stairs'],top:['attic','bedroom','library']}],
 hotel:['ホテル',{low:['parlor','kitchen','theatre'],mid:['bedroom','bath','bedroom','parlor'],top:['bedroom','greenhouse']}],
 work:['はたらくビル',{low:['machine','office'],mid:['office','lab','office','stairs'],top:['lab','greenhouse']}],
 fun:['お楽しみビル',{low:['disco','kitchen'],mid:['theatre','disco','library','lab'],top:['greenhouse','disco']}],
 worlds:['階ごとに別世界',{one:['ocean','cave','forest','space','snow','machine','city','sky']}],
 all:['ごちゃ混ぜ',{low:['kitchen','machine','ocean','parlor'],mid:['bedroom','lab','forest','bath','cave','library','theatre','office'],top:['attic','greenhouse','space']}]
};
