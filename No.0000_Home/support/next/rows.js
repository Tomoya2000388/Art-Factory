// 制作支援ツールの一覧。../tools.js を読み、1つのツールを1段にして、映像と説明を左右交互に並べる。
//   media/id.webp（1600×678）と media/id.mp4（同じ構図の、つなぎ目のない短い映像）を使う。映像は画面に見えている間だけ動く
//   まん中の丸いボタン：play のあるツールは触れる仕掛けに切り替わり、SOUND のツールは映像の音が出る
import {TOOLS,GROUPS} from '../tools.js?v=4';
const SOUND=new Set(['P-0002']),$=s=>document.querySelector(s),sky=$('#stage'),rows=$('#rows'),tabs=$('#groups'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const icon=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');s.setAttribute('viewBox','0 0 20 20');s.setAttribute('aria-hidden','true');p.setAttribute('d',d);s.append(p);return s},PLAY='M4 1.5 18 10 4 18.5z',PAUSE='M4 2h4v16H4zM12 2h4v16h-4z';
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),seen=new Map;
document.documentElement.classList.add('js');

function row(t){
 const img=make('img',{src:`./media/${t.id}.webp`,alt:'',width:1600,height:678}),video=make('video',{muted:true,loop:true,playsInline:true,preload:'none',src:`./media/${t.id}.mp4`,tabIndex:-1});video.setAttribute('aria-hidden','true');
 video.addEventListener('playing',()=>video.classList.add('on'));
 const shot=make('div',{className:'shot'},img,video);
 if(t.play){
  const b=make('button',{type:'button',className:'act'},icon(PLAY),make('span',{textContent:'触ってみる'}));
  b.onclick=async()=>{b.disabled=true;try{const m=await import(new URL(t.play,new URL('../',import.meta.url)).href);video.pause();video.remove();shot.replaceChildren();m.start(shot,sky);shot.querySelector('.press')?.focus({preventScroll:true})}catch(e){console.warn(e);shot.replaceChildren(img,video,b);b.disabled=false}};shot.append(b);
 }else if(SOUND.has(t.id)){
  const word=make('span',{textContent:'音を出す'}),b=make('button',{type:'button',className:'act'},icon(PLAY),word);
  const set=on=>{video.muted=!on;b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'音を止める':'音を出す');b.firstChild.replaceWith(icon(on?PAUSE:PLAY))};set(false);
  b.onclick=()=>{const on=video.muted;set(on);if(on){video.currentTime=0;video.play().catch(()=>set(false))}else if(still)video.pause()};shot.quiet=()=>{if(!video.muted)set(false)};shot.append(b);
 }
 const go=make('a',{className:'go',href:new URL(t.href,new URL('../',import.meta.url)).href,textContent:'ツールを使う'});go.setAttribute('aria-label',`${t.name}を使う`);
 const el=make('section',{className:'row',id:t.id},shot,make('div',{className:'text'},make('small',{textContent:'No.'+t.id.slice(2)}),make('h2',{},make('span',{textContent:t.ja+' /'}),' ',make('span',{textContent:t.name})),make('p',{textContent:t.text}),go));
 el.tool=t;el.video=video;el.shot=shot;return el;
}
// 見えている段の映像だけを動かし、背景の光を、いちばん大きく見えている段の色に染める
const eye=new IntersectionObserver(list=>{
 for(const {target:e,intersectionRatio:r,isIntersecting:on} of list){seen.set(e,on?r:0);if(r>.25)e.classList.add('seen');if(e.video.isConnected){if(on&&!still)e.video.play().catch(()=>{});else if(!on){e.video.pause();e.shot.quiet?.()}}}
 const top=[...seen].filter(([e])=>e.isConnected).sort((a,b)=>b[1]-a[1])[0];if(top?.[1])sky.light=(top[0].tool.light||['#f0f7ff','#f0f7ff','#f0f7ff']).map(rgb);
},{threshold:[0,.1,.26,.5,.75,1]});
const all=TOOLS.map(row),used=GROUPS.filter(g=>TOOLS.some(t=>t.group===g));let group='';
function fill(){for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.group===group);rows.replaceChildren(...all.filter(e=>!group||e.tool.group===group))}
if(used.length>1)for(const g of ['',...used]){const b=make('button',{type:'button',textContent:(g||'すべて')+' '+TOOLS.filter(t=>!g||t.group===g).length});b.dataset.group=g;b.onclick=()=>{group=g;fill()};tabs.append(b)}
fill();for(const e of all)eye.observe(e);
if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({block:'center'});
