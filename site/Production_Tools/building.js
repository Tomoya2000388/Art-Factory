// No.P-0001 の大画面に出す、触れる洋館。start(置き場所, 背景のcanvas) で始め、返り値を呼ぶと片付ける。
//   なぞる＝その場所に光がともる ／ 押す＝次の配色が、押した所から波のように広がる ／ 色の帯に触れる＝その色の部分だけが光る
// 配色が変わると、背景の霧の光（looks/beam.js）も同じ色に染まる（#stage の light に色を渡す）。
import {MANSION as M,mansion,path} from '../Shared/studio/mansion.js?v=20261231-14';
// 順番は メイン（窓）・アクセント（中央の窓）・ライン・柱1・柱2
const PALETTES=[
 ['#FF4B2B','#FFC145','#FFF1D0','#B0124A','#5A1A6E'],
 ['#1F6BFF','#17E5C4','#E9FBFF','#6A2CFF','#0B3A8C'],
 ['#FF6FA8','#FFE6A3','#FFF4F7','#2FA66A','#8A2C7D'],
 ['#FF7A00','#FF2E63','#FFF0E0','#08B6CE','#1B4B8F'],
 ['#8CE04A','#F5F749','#F2FFE8','#0FA3B1','#14506B'],
 ['#C04CFF','#FF8AD8','#F7EDFF','#4A6BFF','#2A2F9E']
].map(p=>p.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))));
const ROLES=['メイン','アクセント','ライン','柱','柱のアクセント'],LINE=2,BASE=1030,TOP=34;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),rgb=c=>`rgb(${c.map(Math.round)})`,hex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();

let houseLine;
export function start(box,sky){
box.innerHTML='<button class="press" type="button" aria-label="洋館の配色を変える"><canvas></canvas><span class="hint">なぞると光がともり、押すと配色が変わります</span></button><div class="strip">'+'<button type="button"></button>'.repeat(5)+'</div>';
const press=box.querySelector('.press'),canvas=box.querySelector('canvas'),strip=box.querySelector('.strip'),hint=box.querySelector('.hint');
const g=canvas.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)');
const layer=()=>document.createElement('canvas'),white=layer(),tinted=layer(),small=layer(),tiny=layer();

// 光る部品。role は配色の何番目か
const parts=[];
const add=(role,cx,cy,draw)=>parts.push({role,cx,cy,draw,e:0,flash:0,pal:0,c:PALETTES[0][role].slice()});
[...M.pil].sort((a,b)=>a-b).forEach((x,i)=>{for(let k=0;k<4;k++)add(3+i%2,x,226+201*(k+.5),q=>q.fillRect(x-19,226+201*k,38,202))});
M.mid.forEach((x,i)=>{for(let k=0;k<4;k++)add(3+i%2,x,214+204*(k+.5),q=>q.fillRect(x-12,214+204*k,24,205))});
add(3,1920,130,q=>{path(q,M.pediment);q.fill()});
for(const w of M.windows)add(w.x>1400&&w.x<2440?1:0,w.x+w.w/2,w.y+w.h/2,q=>{const {x,y,w:W,h,arch}=w;q.beginPath();if(arch){q.moveTo(x,y+h);q.lineTo(x,y+W/2);q.arc(x+W/2,y+W/2,W/2,Math.PI,0);q.lineTo(x+W,y+h);q.closePath()}else q.rect(x,y,W,h);q.fill()});
add(1,M.medallion[0],M.medallion[1],q=>{q.beginPath();q.arc(...M.medallion,0,7);q.fill()});

let w=0,h=0,k=1,ox=0,oy=0,pal=0,t=0,last=0,raf=0,seen=true,lineC=PALETTES[0][LINE].slice(),lineE=.6,tintKey='';
const wave={on:false,x:0,y:0,r:0},ptr={x:0,y:0,on:false,a:0};let solo=-1,soloEnd=0,next=7;

function resize(){
 const b=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);w=Math.max(2,Math.round(b.width*d));h=Math.max(2,Math.round(b.height*d));
 if(canvas.width===w&&canvas.height===h)return;canvas.width=w;canvas.height=h;
 // 幅か高さの、足りない方に合わせる。狭い画面では中央の棟が大きく見える
 k=Math.max(w/3150,h/1240);ox=w/2-1920*k;oy=h-(BASE+130)*k;
 const line=houseLine??=(()=>{const c=layer();c.width=M.W/2;c.height=M.H/2;const q=c.getContext('2d');q.imageSmoothingQuality='high';q.scale(.5,.5);q.beginPath();path(q,M.outline);q.save();q.clip();const l=mansion().line;for(const [x,y] of [[0,0],[1,0],[0,1]])q.drawImage(l,x,y);q.restore();q.lineWidth=5;path(q,M.outline);q.stroke();return c})();
 for(const c of [white,tinted]){c.width=w;c.height=h}
 const q=white.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(line,ox,oy,M.W*k,M.H*k);
 small.width=Math.ceil(w/8);small.height=Math.ceil(h/8);tiny.width=Math.ceil(w/40);tiny.height=Math.ceil(h/40);tintKey='';draw();
}
function step(dt){
 t+=dt;const now=PALETTES[pal],ease=1-Math.exp(-dt*7);
 if(wave.on){wave.r+=dt*2600;if(wave.r>4600)wave.on=false}
 ptr.a+=((ptr.on?1:0)-ptr.a)*(1-Math.exp(-dt*5));if(soloEnd&&t>soloEnd)setSolo(-1);
 for(const p of parts){
  if(p.pal!==pal&&(!wave.on||Math.hypot(p.cx-wave.x,p.cy-wave.y)<wave.r)){p.pal=pal;p.flash=1}
  p.c=mix(p.c,PALETTES[p.pal][p.role],ease);p.flash*=Math.exp(-dt*3.2);
  // ふだんは光がゆっくり横切る。触っている間は暗くなり、なぞった所だけがともる
  const roam=.62+.38*Math.sin(p.cx*.0021-t*1.1+Math.sin(p.cy*.004+t*.6));let to=roam+(.1-roam)*ptr.a;
  if(ptr.a>.01){const d=Math.hypot(p.cx-ptr.x,p.cy-ptr.y),near=Math.max(0,1-Math.max(0,d-110)/330);if(ptr.on)to=Math.max(to,near)}
  if(solo>=0)to=p.role===solo?1:.05;
  p.e+=(to-p.e)*(1-Math.exp(-dt*(to>p.e?14:1.5)));
 }
 lineC=mix(lineC,now[LINE],ease);const to=solo<0?.62-.2*ptr.a:solo===LINE?1:.12;lineE+=(to-lineE)*ease;
 sky.light=[now[0],now[1],now[3]].map((c,i)=>solo>=0?now[solo]:c);
 if(!still.matches&&!ptr.on&&solo<0&&t>next)change(500+Math.random()*2800,300+Math.random()*600,8);
}
const level=p=>Math.min(1,p.e+p.flash*.7);
function draw(){
 if(!w)return;
 // にじみ：小さく描いてから引きのばす
 const s=small.getContext('2d');s.setTransform(1,0,0,1,0,0);s.fillStyle='#000';s.fillRect(0,0,small.width,small.height);s.setTransform(k/8,0,0,k/8,ox/8,oy/8);for(const p of parts){s.fillStyle=rgb(p.c.map(v=>v*level(p)));p.draw(s)}
 const n=tiny.getContext('2d');n.imageSmoothingQuality='high';n.drawImage(small,0,0,tiny.width,tiny.height);
 g.setTransform(1,0,0,1,0,0);g.imageSmoothingQuality='high';g.globalAlpha=1;g.fillStyle='#020304';g.fillRect(0,0,w,h);
 g.globalCompositeOperation='lighter';g.globalAlpha=.62;g.drawImage(tiny,0,0,w,h);g.globalAlpha=.3;g.drawImage(small,0,0,w,h);
 // 床の映り込み
 const base=oy+BASE*k;g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='#020304';g.fillRect(0,base,w,h-base);
 g.save();g.beginPath();g.rect(0,base,w,h-base);g.clip();g.translate(0,base*2);g.scale(1,-1);g.globalAlpha=.42;g.drawImage(small,0,0,w,h);g.globalAlpha=.5;g.globalCompositeOperation='lighter';g.drawImage(tiny,0,0,w,h);g.restore();
 g.setTransform(k,0,0,k,ox,oy);
 for(const p of parts){const a=level(p);g.fillStyle=rgb(mix(p.c.map(v=>v*(.1+.9*a)),[255,255,255],p.flash*.45));p.draw(g)}
 // 手元の光と、広がる波
 g.save();path(g,M.outline);g.clip();g.globalCompositeOperation='lighter';
 if(ptr.a>.02){const c=PALETTES[pal][1],q=g.createRadialGradient(ptr.x,ptr.y,0,ptr.x,ptr.y,430);q.addColorStop(0,`rgba(${c},${.34*ptr.a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(ptr.x-430,ptr.y-430,860,860)}
 if(wave.on&&wave.r>60){const c=PALETTES[pal][0],a=Math.max(0,1-wave.r/3200)*.55,q=g.createRadialGradient(wave.x,wave.y,Math.max(0,wave.r-320),wave.x,wave.y,wave.r);q.addColorStop(0,`rgba(${c},0)`);q.addColorStop(.9,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(0,0,M.W,M.H)}
 g.restore();g.setTransform(1,0,0,1,0,0);
 const key=rgb(lineC);if(key!==tintKey){tintKey=key;const q=tinted.getContext('2d');q.globalCompositeOperation='copy';q.drawImage(white,0,0);q.globalCompositeOperation='source-in';q.fillStyle=key;q.fillRect(0,0,w,h)}
 g.globalAlpha=lineE;g.drawImage(tinted,0,0);g.globalAlpha=1;
}
function change(x,y,wait=20){
 pal=(pal+1)%PALETTES.length;next=t+wait;Object.assign(wave,{on:!still.matches,x,y,r:0});
 PALETTES[pal].forEach((c,i)=>{strip.children[i].style.background=rgb(c);strip.children[i].title=`${ROLES[i]} ${hex(c)}`;strip.children[i].setAttribute('aria-label',`${ROLES[i]} ${hex(c)} の部分だけ光らせる`)});
 if(still.matches)settle();
}
function setSolo(i,sec=0){solo=i;soloEnd=sec?t+sec:0;[...strip.children].forEach((b,j)=>b.classList.toggle('on',j===i));if(still.matches)settle()}
// 動きを減らす設定では、途中を見せずに結果だけを描く
function settle(){for(let i=0;i<60;i++)step(.05);draw()}
function loop(now){raf=requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.05);last=now;if(dt>0&&seen){step(dt);draw()}}
function run(){cancelAnimationFrame(raf);if(document.hidden)return;if(still.matches){settle();return}last=performance.now();raf=requestAnimationFrame(loop)}

const at=e=>{const b=canvas.getBoundingClientRect(),d=w/b.width;return [((e.clientX-b.left)*d-ox)/k,((e.clientY-b.top)*d-oy)/k]};
const move=e=>{[ptr.x,ptr.y]=at(e);ptr.on=true;hint.classList.add('done');if(still.matches)settle()},leave=()=>{ptr.on=false;next=Math.max(next,t+5);if(still.matches)settle()};
press.addEventListener('pointermove',move);press.addEventListener('pointerdown',move);press.addEventListener('pointerleave',leave);press.addEventListener('pointercancel',leave);
press.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()});
press.addEventListener('click',e=>{const key=e.detail===0;hint.classList.add('done');change(...(key?[1920,600]:at(e)))});
[...strip.children].forEach((b,i)=>{
 b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')setSolo(i)});b.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')setSolo(-1)});
 b.addEventListener('click',()=>{if(solo!==i||soloEnd)setSolo(i,3)});b.addEventListener('blur',()=>{if(!soloEnd)setSolo(-1)});
});
const sizes=new ResizeObserver(resize),sight=new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting});sizes.observe(canvas);sight.observe(canvas);
document.addEventListener('visibilitychange',run);still.addEventListener('change',run);
pal=PALETTES.length-1;for(const p of parts)p.pal=0;change(1920,600,7);wave.on=false;resize();run();
if(new URLSearchParams(location.search).has('test'))window.__building={parts,ptr,get pal(){return pal},get solo(){return solo},go(s){cancelAnimationFrame(raf);for(let i=0;i<s*30;i++)step(1/30);draw()}};
return ()=>{cancelAnimationFrame(raf);sizes.disconnect();sight.disconnect();document.removeEventListener('visibilitychange',run);still.removeEventListener('change',run)};
}
