// 入口。背景の案（looks/）を1つだけ動かし、離れる時に片付ける。
const names=['projection','plaster','orbit','works','factory','room','matter','blueprint','beam'];
const q=new URLSearchParams(location.search),look=names.includes(q.get('look'))?q.get('look'):'blueprint';
document.body.dataset.look=look;
if(['plaster','room','matter'].includes(look))document.body.classList.add('relief'); // 題字は背景の絵（静止画にも）に入っている
document.querySelectorAll('.looks a').forEach(a=>{if(a.dataset.to===look)a.setAttribute('aria-current','page')});
const touch=matchMedia('(pointer:coarse)').matches,still=matchMedia('(prefers-reduced-motion:reduce)');
// おすすめを示すだけで、どの入口も選べる。指で使う端末は、短い辺が600px未満ならスマホ
const device=!touch?'desktop':Math.min(screen.width,screen.height)<600?'phone':'tablet';
document.querySelector(`#door-${device} em`).hidden=false;document.getElementById('door-'+device).classList.add('mine');
for(const id of ['phone','tablet','desktop'])document.getElementById('door-'+id).href=`./${id}/?look=${look}`;

const canvas=document.getElementById('stage'),note=document.getElementById('note');
const poster=`url(./posters/${look}${innerHeight>innerWidth?'-tall':''}.webp)`;document.body.style.backgroundImage=poster;
const pointer={x:.5,y:.5,down:false,seen:false,tap:null,dx:0,dy:0};
let art=null,sized=null,raf=0,last=0,clock=0,scale=1,slow=0,count=0;
const say=t=>{if(note.textContent!==t)note.textContent=t};

function resize(){
 const dpr=Math.min(devicePixelRatio||1,2),w=innerWidth,h=innerHeight,max=art?.pixels||1.6e6,s=Math.min(dpr,Math.sqrt(max/(w*h)))*scale;
 const cw=Math.max(2,Math.round(w*s)),ch=Math.max(2,Math.round(h*s));if(canvas.width===cw&&canvas.height===ch&&sized===art)return;sized=art;
 // canvasの大きさを変えると中身が消える。消えたまま画面に出ないよう、必ず同じコマの中で描き直す
 canvas.width=cw;canvas.height=ch;art?.resize?.(cw,ch,s);draw(0);
}
function draw(dt){if(!art)return;clock+=dt;art.frame(clock,dt,pointer);pointer.tap=null;pointer.dx=pointer.dy=0}
function loop(now){
 raf=requestAnimationFrame(loop);const ms=now-last;last=now;if(ms<=0)return;
 draw(Math.min(ms/1000,.05));
 // 重い端末では、描く解像度を段階的に下げる
 if(!art.fixed&&++count>20){slow=slow*.95+ms*.05;if(slow>26&&scale>.45&&count>60){scale*=.8;count=0;slow=16;resize()}}
}
function run(){cancelAnimationFrame(raf);if(!art||document.hidden)return;if(still.matches){draw(0);return}last=performance.now();raf=requestAnimationFrame(loop)}
function fail(e){document.body.style.backgroundImage=poster;cancelAnimationFrame(raf);console.warn(e);canvas.classList.remove('on');art=null}

addEventListener('pointermove',e=>{const x=e.clientX/innerWidth,y=e.clientY/innerHeight;pointer.dx+=x-pointer.x;pointer.dy+=y-pointer.y;pointer.x=x;pointer.y=y;pointer.seen=true;if(still.matches&&art)draw(0)},{passive:true});
canvas.addEventListener('pointerdown',e=>{pointer.x=e.clientX/innerWidth;pointer.y=e.clientY/innerHeight;pointer.down=pointer.seen=true;pointer.tap={x:pointer.x,y:pointer.y};canvas.setPointerCapture?.(e.pointerId)});
for(const n of ['pointerup','pointercancel'])addEventListener(n,()=>{pointer.down=false});
addEventListener('resize',resize);
// ←→と1〜9で案を切り替える
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const i=names.indexOf(look),n=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:/^[1-9]$/.test(e.key)?+e.key-1:-9;if(n>-9&&n!==i)location.search='?look='+names[(n+names.length)%names.length]});
document.addEventListener('visibilitychange',run);still.addEventListener('change',run);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('描画が中断されました')});
addEventListener('pagehide',()=>{cancelAnimationFrame(raf);art?.destroy?.();art=null});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

try{
 const mod=await import(`./looks/${look}.js?v=8`);
 await document.fonts.load('800 100px Archivo').catch(()=>{});
 art=await mod.start(canvas,{touch,say,still:still.matches});
 resize();draw(0);canvas.classList.add('on');run();
 // 描き始めたら、下に敷いた静止画は外す（透けて見えるとちらつくため）
 canvas.addEventListener('transitionend',()=>{document.body.style.backgroundImage='none'},{once:true});
}catch(e){fail(e)}
if(q.has('test'))window.__home={draw:(t)=>{cancelAnimationFrame(raf);clock=t;draw(0)},pointer,get art(){return art},size(w,h){cancelAnimationFrame(raf);canvas.width=w;canvas.height=h;art.resize(w,h,w/innerWidth)}};
