// 制作支援ツールの一覧。tools.js を読み、1つのツールを1段にして、映像と説明を左右交互に並べる。
//   media/id.webp（映像の最初の1コマ。1600×678）と media/id.mp4（つなぎ目のない短い映像）を使う。映像は画面に見えている間だけ動く
//   開いた瞬間から動いて見えるように、映像を最優先で読む。背景の光（entrance.js）は準備が重く、先に始めると映像が止まって見えるため、映像が動いてから始める
//   まん中の丸いボタン（画像のどこを押してもよい）で、その場で触れる3Dに切り替わる。音は出さない
import {TOOLS,GROUPS} from './tools.js?v=18';
import {dust} from './dust.js?v=1';
const $=s=>document.querySelector(s),sky=$('#stage'),rows=$('#rows'),tabs=$('#areas'),none=$('#none'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
dust($('#dust'));
const make=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const icon=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');s.setAttribute('viewBox','0 0 20 20');s.setAttribute('aria-hidden','true');p.setAttribute('d',d);s.append(p);return s},PLAY='M4 1.5 18 10 4 18.5z';
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),seen=new Map;
document.documentElement.classList.add('js');

// 背景の光は、見えている映像がすべて動き出してから。動き出せない時も、少し待って始める
let begun=false;const light=()=>{if(begun)return;begun=true;import('../Shared/entrance/entrance.js?v=20')};
const lit=()=>{if(all.every(e=>!e.near||e.video.classList.contains('on'))){light();for(const e of all)e.video.preload='auto'}};// 残りの映像も先に読んでおき、下へ送った時にもう動いているようにする

function row(t){
 const img=make('img',{src:`./media/${t.id}.webp?v=${t.v||3}`,alt:'',loading:'lazy',width:1600,height:678}),video=make('video',{muted:true,loop:true,playsInline:true,preload:'none',src:`./media/${t.id}.mp4?v=${t.v||2}`,tabIndex:-1});video.setAttribute('aria-hidden','true');
 video.addEventListener('playing',()=>{video.classList.add('on');lit()});
 const shot=make('div',{className:'shot'},img,video);
 if(t.play){
  const b=make('button',{type:'button',className:'act'},icon(PLAY),make('span',{textContent:'触ってみる'}));
  let spot=null;shot.addEventListener('click',e=>{if(b.isConnected&&!b.disabled&&e.target!==b&&!b.contains(e.target)){const r=shot.getBoundingClientRect();spot=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];b.click()}});
  b.onclick=async()=>{b.disabled=true;try{const m=await import(new URL(t.play,import.meta.url).href);await m.start(shot,sky,el.anim?(performance.now()-el.anim)/1000%(t.loop||232/30):video.currentTime,spot);video.pause();shot.querySelector('.press')?.focus({preventScroll:true})}catch(e){console.warn(e);shot.replaceChildren(img,video,b);b.disabled=false}};shot.append(b);
 }
 const go=make('a',{className:'go',href:t.href,textContent:'ツールを使う'});go.setAttribute('aria-label',`${t.name}を使う`);
 const el=make('section',{className:'row',id:t.id},shot,make('div',{className:'text'},make('h2',{},t.name,make('span',{textContent:t.ja})),make('p',{textContent:t.text}),go));
 el.tool=t;el.video=video;el.img=img;el.shot=shot;return el;
}
// 見えている段の映像だけを動かし、背景の光を、いちばん大きく見えている段の色に染める
const eye=new IntersectionObserver(list=>{
 for(const {target:e,intersectionRatio:r,isIntersecting:on} of list){seen.set(e,on?r:0);if(r>.25)e.classList.add('seen');}
 const top=[...seen].filter(([e])=>e.isConnected).sort((a,b)=>b[1]-a[1])[0];if(top?.[1])sky.light=(top[0].tool.light||['#f0f7ff','#f0f7ff','#f0f7ff']).map(rgb);
},{threshold:[0,.1,.26,.5,.75,1]});
// 映像は、画面に入る少し手前から動かしておく
// 自動再生を止められた時（Macの低電力モードのSafariなど）は、映像の代わりに、同じ絵の動く画像（media/id-anim.webp）を見せる
const swap=e=>{if(e.anim)return;e.anim=performance.now();const t=e.tool,a=make('img');a.onload=()=>{e.anim=performance.now();e.img.src=a.src;light()};a.onerror=()=>{e.anim=0};a.src=`./media/${t.id}-anim.webp?v=${t.v||3}`};
const roll=e=>{if(!still&&!e.anim&&e.near&&e.video.isConnected)e.video.play().catch(x=>{if(x.name==='NotAllowedError')swap(e)})};
// 端末の設定（Macの低電力モードや、Safariの自動再生の設定など）で自動再生を止められた時は、画面に戻った時や、どこかを押した時にもう一度動かす
const again=()=>{if(!document.hidden)for(const e of all)if(e.video.paused)roll(e)};
for(const n of ['pointerup','keydown'])addEventListener(n,again,{passive:true});for(const n of ['focus','pageshow'])addEventListener(n,again);document.addEventListener('visibilitychange',again);
const ahead=new IntersectionObserver(list=>{for(const {target:e,isIntersecting:on} of list){e.near=on;if(on)roll(e);else e.video.pause()}},{rootMargin:'40% 0px'});
const all=TOOLS.map(row),norm=s=>s.normalize('NFKC').toLowerCase();let group='',find='';
// 分類は、まだツールがないものも見せる（何が増えていくか分かるように）。言葉で探す時は、すべての分類から探す
function fill(){
 const words=norm(find).split(/\s+/).filter(Boolean),list=all.filter(({tool:t})=>words.length?words.every(w=>norm([t.name,t.ja,t.group,t.text,...t.tags||[]].join(' ')).includes(w)):!group||t.group===group);
 for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.group===(words.length?'':group));
 for(const e of all)if(!list.includes(e)){e.video.pause();seen.delete(e)}
 rows.replaceChildren(...list);none.hidden=!!list.length;none.textContent=words.length?'条件に合うツールがありません。':`「${group}」のツールは準備中です。`;
}
for(const g of ['',...GROUPS]){const b=make('button',{type:'button',textContent:g||'すべて'});b.dataset.group=g;b.onclick=()=>{group=g;find=$('#search').value='';fill();if(scrollY>rows.offsetTop)rows.scrollIntoView()};tabs.append(b)}
$('#search').oninput=e=>{find=e.target.value;fill()};
fill();if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
// 最初に見えている段は、見張り（IntersectionObserver）の知らせを待たずに動かす
for(const e of all){const b=e.getBoundingClientRect();e.near=b.top<innerHeight&&b.bottom>0;roll(e)}
for(const e of all){eye.observe(e);ahead.observe(e)}
if(still)light();else setTimeout(light,2500);
