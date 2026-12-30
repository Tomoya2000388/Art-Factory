// 作品選択（試作）。カテゴリーごとに1画面へ収め、作品をはっきり並べる。スクロールの代わりに画面を切り替える。
import {works} from '../catalog.js?v=3';
import * as devices from '../devices.js?v=8';
import {flow} from './flow.js?v=5';
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search),coarse=matchMedia('(pointer:coarse)').matches,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const auto=!coarse?'desktop':Math.min(screen.width,screen.height)<600?'phone':'tablet',device=['phone','tablet','desktop'].includes(q.get('device'))?q.get('device'):auto,short=device==='phone'?'スマホ':'タブレット';
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))k in e?e[k]=v:e.setAttribute(k,v);e.append(...kids.filter(x=>x!=null&&x!==false));return e};
const norm=s=>String(s||'').normalize('NFKC').toLowerCase(),fit=w=>device==='desktop'?'ok':devices[device][w.no]||'wait'; // ok / warn / wait / no
const ALL='all',order=['建築物特化系','建築錯視・空間変形系','数理・パーティクル系','幾何学・空間構造系','物理シミュレーション系','光学・マテリアル系','人体・生命・生物表現系','映像変換・トランジション系','特殊演出・インタラクティブ系','実験的表現・数理アート系'];
const areas=[ALL,...order.filter(c=>works.some(w=>w.category===c)),...new Set(works.map(w=>w.category).filter(c=>!order.includes(c)))],HOME=areas[1];
const state={area:areas.includes(q.get('area'))?q.get('area'):HOME,q:q.get('q')||'',pm:q.get('pm')==='1'};
const text=new Map(works.map(w=>[w,norm([w.no,'no.'+w.no,w.name,w.ja,w.category,w.text,w.meta,w.pm,w.search,...w.tags].join(' '))]));
const LIFT={'0001':2.4}; // 線が細く暗い作品だけ、見本を明るくする
const root='../../',MAX=device==='desktop'?12:device==='tablet'?11:8;

// ───── 見本の動画：見えているものだけ動かす
const boxes=new Set;let back=null,busy=0;
const seen=new IntersectionObserver(es=>{for(const e of es){e.target.vis=e.isIntersecting?e.intersectionRatio:0}later()},{root:$('main'),threshold:[0,.5,1]});
function play(box){if(still||box.v||box.bad)return;const v=h('video',{muted:true,loop:true,playsInline:true,preload:'auto',src:`../clips/${box.no}.mp4?v=2`});v.setAttribute('playsinline','');v.setAttribute('muted','');if(LIFT[box.no])v.style.filter=`brightness(${LIFT[box.no]})`;v.onloadedmetadata=()=>{v.currentTime=v.duration*.4};v.onplaying=()=>v.classList.add('on');v.onerror=()=>{if(box.v===v){box.bad=true;halt(box)}};box.v=v;box.append(v);v.play().catch(()=>{})}
function halt(box){const v=box.v;if(!v)return;box.v=null;v.onerror=null;v.pause();v.removeAttribute('src');v.load();v.remove()}
function tend(){if(busy)return;const on=document.hidden||$('work').open?[]:[...boxes].filter(b=>b.vis>.3).slice(0,MAX);for(const b of boxes)if(!on.includes(b)&&!b.hot)halt(b);on.forEach(play)}
// スクロール中は動画の付け外しも背景の計算もせず、止まってからまとめて行う
let wait=0;const later=(ms=60)=>{clearTimeout(wait);wait=setTimeout(tend,ms)};$('main').addEventListener('scroll',()=>{back?.rest();later(140)},{passive:true});
const shot=w=>{const b=h('span',{className:'shot'},h('img',{src:`../thumbs/${w.no}.webp`,alt:'',decoding:'async',width:640,height:360}));b.no=w.no;return b};
document.addEventListener('visibilitychange',tend);

// ───── 並べる：1画面に収まる中で、いちばん大きくなる列の数を選ぶ
let list=[];
function size(){
 const g=$('grid'),W=g.clientWidth,H=$('main').clientHeight-$('grid').offsetTop+$('main').offsetTop-20,n=list.length,phone=W<620,row=phone?10:16,gap=phone?12:20,label=46;if(!n)return;
 let cols=phone?2:3,w=0;const least=phone?150:n>12?230:200;
 if(phone||n>12||W>H*5){cols=phone?(n===1?1:2):Math.max(3,Math.floor((W+gap)/(270+gap)));w=(W-gap*(cols-1))/cols}
 else{for(let c=1;c<=6;c++){const r=Math.ceil(n/c),a=Math.min((W-gap*(c-1))/c,((H-row*(r-1))/r-label)*16/9,760);if(a>=w*.95){w=a;cols=c}}
  if(w<least){cols=Math.max(2,Math.floor((W+gap)/(260+gap)));w=(W-gap*(cols-1))/cols}}
 g.style.setProperty('--cols',cols);g.style.setProperty('--w',Math.floor(w)+'px');g.style.setProperty('--row',row+'px');
 // 作品が少なく列が離れすぎる時は、左に寄せる
 const slack=cols>1?(W-w*cols)/(cols-1):0;g.style.justifyContent=slack>150?'start':'space-between';g.style.columnGap=slack>150?'48px':'';
}
// タグを選ぶと、作品がいろんな所から飛んできて並ぶ。続けて出る作品は今の場所から動き、消える作品は散っていく
const onscreen=r=>r.bottom>0&&r.top<innerHeight;
function scatter(){const m=new Map;if(still)return m;for(const b of boxes){const r=b.getBoundingClientRect();if(onscreen(r))m.set(b.no,{r,b})}return m}
function gather(old){
 if(still)return;const W=innerWidth,H=innerHeight,D=Math.hypot(W,H),fly=$('main');let n=0;document.querySelectorAll('.gone').forEach(e=>e.remove());
 const now=new Set(list.map(w=>w.no));
 for(const [no,{r,b}] of old)if(!now.has(no)){const c=h('div',{className:'gone'},b.querySelector('img'));Object.assign(c.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});document.body.append(c);const a=Math.atan2(r.top+r.height/2-H/2,r.left+r.width/2-W/2)+(Math.random()-.5)*.9;
  c.animate([{opacity:1},{opacity:0,transform:`translate(${Math.cos(a)*D*.32}px,${Math.sin(a)*D*.32}px) scale(.55)`}],{duration:520,easing:'cubic-bezier(.4,0,.9,.6)',fill:'forwards'}).onfinish=()=>c.remove()}
 for(const box of boxes){const li=box.closest('li'),r=box.getBoundingClientRect();if(!onscreen(r))continue;const o=old.get(box.no)?.r;n++;
  if(o){li.animate([{transformOrigin:'0 0',transform:`translate(${o.left-r.left}px,${o.top-r.top}px) scale(${o.width/r.width})`},{transformOrigin:'0 0',transform:'none'}],{duration:800,easing:'cubic-bezier(.2,.75,.2,1)'});continue}
  const a=Math.random()*Math.PI*2,d=D*(.35+Math.random()*.4),s=.35+Math.random()*1.1;
  li.animate([{opacity:0,transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) scale(${s})`},{opacity:1,offset:.45},{opacity:1,transform:'none'}],{duration:950+Math.random()*350,delay:Math.random()*160,easing:'cubic-bezier(.16,.8,.2,1)',fill:'backwards'})}
 if(!n)return;fly.classList.add('fly');clearTimeout(busy);busy=setTimeout(()=>{busy=0;fly.classList.remove('fly');tend()},1300);
}
function show(first){
 const terms=norm(state.q).trim().split(/\s+/).filter(Boolean),find=terms.length>0;
 list=works.filter(w=>(find||state.area===ALL||w.category===state.area)&&(!state.pm||w.tags.includes('PM特化'))&&terms.every(t=>text.get(w).includes(t)));
 const old=scatter();for(const b of boxes){halt(b);seen.unobserve(b)}boxes.clear();
 $('name').textContent=find?'検索結果':state.area===ALL?'すべての作品':state.area;$('count').textContent=list.length+'作品';$('none').hidden=list.length>0;
 $('prev').parentNode.hidden=find;
 $('grid').replaceChildren(...list.map(w=>{const box=shot(w),k=fit(w);boxes.add(box);seen.observe(box);
  const b=h('button',{type:'button',onclick:()=>enter(w,box),disabled:k==='no'},box,h('span',{className:'label'},h('b',{},w.name),k==='no'||k==='warn'?h('i',{className:'alert'},k==='no'?`${short}版では動作しません`:'動作しない可能性があります'):h('i',{},'No.'+w.no+(w.ja?'　'+w.ja:''))));
  b.onpointerenter=e=>{if(e.pointerType==='mouse'){box.hot=true;play(box);tint(w,260)}};b.onpointerleave=()=>{box.hot=false;tint(null,500);if(!(box.vis>.3))halt(box)};return h('li',{className:k==='no'?'off':''},b)}));
 $('main').scrollTop=0;size();gather(old);
 for(const b of $('areas').children){const on=!find&&b.dataset.area===state.area;b.setAttribute('aria-pressed',String(on));if(on)$('areas').scrollTo({left:b.offsetLeft-($('areas').clientWidth-b.offsetWidth)/2,behavior:first||still?'auto':'smooth'})}
 $('pm').setAttribute('aria-pressed',String(state.pm));if($('search').value!==state.q)$('search').value=state.q;
 tint(null);if(!first)surge();
 if(!first){const u=new URLSearchParams;for(const k of ['device','test'])if(q.has(k))u.set(k,q.get(k));if(state.area!==HOME)u.set('area',state.area);if(state.q)u.set('q',state.q);if(state.pm)u.set('pm','1');history.replaceState(null,'',u.size?'?'+u:location.pathname)}
}
// 部屋の色：並んでいる作品の色で満たし、触れている作品があればその色に染まる
let dye=0;const tint=(w,ms=0)=>{clearTimeout(dye);dye=setTimeout(()=>back?.show(w?[w.no]:list.slice(0,9).map(x=>x.no)),ms)};
const surge=()=>{if(!still&&back)$('flow').animate([{opacity:.3},{opacity:.75,offset:.25},{opacity:.3}],{duration:1500,easing:'ease-out'})};
const go=area=>{state.area=area;state.q='';show()},turn=d=>{if(!state.q)go(areas[(areas.indexOf(state.area)+d+areas.length)%areas.length])};
for(const a of areas)$('areas').append(h('button',{type:'button','data-area':a,onclick:()=>go(a)},a===ALL?'すべて':a.replace(/系$/,'')));
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);$('pm').onclick=()=>{state.pm=!state.pm;show()};$('search').oninput=e=>{state.q=e.target.value;show()};
// 端まで来てさらに回すと、次のカテゴリーへ
let pull=0,rest=0;
$('main').addEventListener('wheel',e=>{if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;const m=$('main'),d=e.deltaY,end=d>0?m.scrollTop+m.clientHeight>=m.scrollHeight-2:m.scrollTop<=1,now=performance.now();
 if(now-rest<220){rest=now;pull=0;return}if(!end||state.area===ALL&&m.scrollHeight>m.clientHeight+4){pull=0;return}pull=pull*d<0?d:pull+d*(e.deltaMode===1?30:1);if(Math.abs(pull)>90){pull=0;rest=now;turn(Math.sign(d))}},{passive:true});
let from=null;$('main').addEventListener('touchstart',e=>{from=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
$('main').addEventListener('touchend',e=>{if(!from)return;const t=e.changedTouches[0],x=t.clientX-from[0],y=t.clientY-from[1];from=null;if(Math.abs(x)>60&&Math.abs(x)>Math.abs(y)*1.8)turn(x<0?1:-1)},{passive:true});
addEventListener('keydown',e=>{if($('work').open||e.target===$('search')||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='ArrowRight')turn(1);if(e.key==='ArrowLeft')turn(-1)});

// ───── 選んだ作品：小さな絵がそのまま広がり、まわりの空間がその作品の光に染まる
const morph=(from,to,f)=>{if(still||!document.startViewTransition){f();return}if(from)from.style.viewTransitionName='work';const t=document.startViewTransition(()=>{if(from)from.style.viewTransitionName='';f();const e=to();if(e)e.style.viewTransitionName='work'});t.ready.catch(()=>{});t.finished.finally(()=>{const e=to();if(e)e.style.viewTransitionName=''})};
let came=null;const enter=(w,box)=>{came=box;tint(w);morph(box,()=>$('work').box,()=>open(w))},leave=()=>{const b=$('work').box;morph(b,()=>came?.isConnected?came:null,()=>$('work').close())};
const light=h('canvas',{className:'light',width:32,height:18}),lc=light.getContext('2d');light.setAttribute('aria-hidden','true');let lit=0;
function glow(){clearInterval(lit);const b=$('work').box,im=b.querySelector('img');lc.globalAlpha=1;if(im.complete&&im.naturalWidth)lc.drawImage(im,0,0,32,18);lit=setInterval(()=>{if(!$('work').open){clearInterval(lit);return}const v=b.v;if(v&&v.readyState>1){lc.globalAlpha=.25;lc.drawImage(v,0,0,32,18)}},90)}
function open(w){
 const k=fit(w),box=shot(w),main=w.links.filter(l=>l.main),other=w.links.filter(l=>!l.main),info=h('div',{className:'info'}),close=leave;
 const ask=url=>{const a=h('a',{href:url,className:'main'},'それでも開く');info.replaceChildren(h('small',{},`No.${w.no} ${w.name}`),h('h2',{id:'work-name',className:'ask'},'動作しない可能性があります'),h('p',{},`この作品は処理が重く、${short}では動きが止まったり、画面が閉じたりすることがあります。`),h('div',{className:'go'},a,h('button',{type:'button',onclick:close},'やめる')));a.focus()};
 const link=(l,c)=>{const ui=(k==='ok'||k==='warn')&&device!=='desktop'?(l.href.includes('?')?'&':'?')+'ui='+device:'',a=h('a',{href:root+l.href+(c?ui:''),className:c},l.label);if(l.download)a.download=l.download;if(k==='warn'&&c)a.onclick=e=>{e.preventDefault();ask(a.href)};return a};
 info.append(...[h('small',{},'No.'+w.no),h('h2',{id:'work-name'},w.name,!!w.ja&&h('span',{},w.ja)),h('p',{},w.text),h('p',{className:'about'},[w.category,...w.tags].join('、')),k==='warn'&&h('p',{className:'about'},`${short}では動作しない可能性があります。`),k==='wait'&&h('p',{className:'about'},`${short}用の操作画面はありません。PC用の画面で開きます。`),
  h('div',{className:'go'},...main.map(l=>link(l,'main')),...other.map(l=>link(l,'')),h('button',{type:'button',onclick:close},'戻る'))].filter(Boolean));
 $('work').replaceChildren(light,box,info);$('work').box=box;$('work').showModal();$('work').scrollTop=0;tend();play(box);glow();
}
$('work').addEventListener('close',()=>{if($('work').box)halt($('work').box);clearInterval(lit);tint(null);tend()});
$('work').addEventListener('cancel',e=>{e.preventDefault();leave()});
$('work').addEventListener('click',e=>{if(e.target===$('work'))leave()});
addEventListener('resize',()=>{size();back?.resize()});
addEventListener('pagehide',()=>{for(const b of boxes)halt(b);if($('work').box)halt($('work').box)});
addEventListener('pageshow',e=>{if(e.persisted){tend();if($('work').open){play($('work').box);glow()}}});

try{back=flow($('flow'),{still,phone:device==='phone'})}catch(e){console.warn(e);$('flow').remove()}
show(true);
if(q.has('test'))window.__sel={state,areas,go,turn,open:no=>open(works.find(w=>w.no===no)),back,boxes};
