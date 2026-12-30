// 制作支援ツールの画面：大画面は選んだ1つだけ。残りは下に小さく並べ、選ぶと大画面が切り替わる。
import {TOOLS,GROUPS} from './tools.js?v=2';
const $=s=>document.querySelector(s),sky=$('#stage'),box=$('.shot'),tiles=$('#tiles'),tabs=$('#groups');
const list=TOOLS;
const no=t=>'No.'+t.id.slice(2),src=t=>`./images/${t.id}.webp`,make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
let now=null,stop=null,group='',turn=0;

// 画像だけのツール：なぞった所だけが、プロジェクターで照らしたように明るくなる
function photo(t){
 const a=make('img'),b=make('img','beam');a.src=b.src=src(t);a.alt=b.alt='';box.append(a,b);
 const move=e=>{const r=box.getBoundingClientRect();b.style.setProperty('--x',e.clientX-r.left+'px');b.style.setProperty('--y',e.clientY-r.top+'px');box.classList.add('lit')},out=()=>box.classList.remove('lit');
 const up=e=>{if(e.pointerType!=='mouse')out()};
 const on={pointermove:move,pointerdown:move,pointerleave:out,pointercancel:out,pointerup:up};for(const n in on)box.addEventListener(n,on[n]);
 return ()=>{out();for(const n in on)box.removeEventListener(n,on[n])};
}
async function show(t){
 if(t===now)return;now=t;const mine=++turn;stop?.();stop=null;box.replaceChildren();
 sky.light=(t.light||['#f0f7ff','#f0f7ff','#f0f7ff']).map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
 $('#no').textContent=no(t);$('#state').textContent=t.state||'';$('#name').textContent=t.name;$('#ja').textContent=t.ja;$('#text').textContent=t.text;$('#open').href=t.href;
 for(const b of tiles.children)b.setAttribute('aria-current',b.dataset.id===t.id);
 stop=photo(t);
 if(t.play)try{const m=await import(t.play);if(mine!==turn)return;stop();box.replaceChildren();stop=m.start(box,sky)}catch(e){console.warn(e);if(mine===turn){box.replaceChildren();stop=photo(t)}}
}
function fill(){
 for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.group===group);
 tiles.replaceChildren(...list.filter(t=>!group||t.group===group).map(t=>{
  const b=make('button');b.type='button';b.dataset.id=t.id;b.setAttribute('aria-current',t===now);
  const i=make('img');i.src=src(t);i.alt='';i.loading='lazy';i.width=1600;i.height=678;const s=make('span');s.append(i);
  b.append(s,make('small','',no(t)+(t.state?'　'+t.state:'')),make('b','',t.name),make('i','',t.ja));
  b.onclick=()=>{history.replaceState(null,'',location.pathname+location.search+'#'+t.id);show(t);$('.tool').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'nearest'})};return b}));
}
const used=GROUPS.filter(g=>list.some(t=>t.group===g));
if(list.length>1){
 if(used.length>1)for(const g of ['',...used]){const b=make('button','',(g||'すべて')+' '+list.filter(t=>!g||t.group===g).length);b.type='button';b.dataset.group=g;b.onclick=()=>{group=g;fill()};tabs.append(b)}
 fill();$('#more').hidden=false;
}
const pick=()=>show(list.find(t=>'#'+t.id===location.hash)||list[0]);
addEventListener('hashchange',pick);pick();
