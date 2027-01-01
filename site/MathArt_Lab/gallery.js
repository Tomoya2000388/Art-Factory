// 作品一覧。できあがった作品（ready.js が1以上）だけを並べる。絵が動くのは、上の大きな1つと、カーソルを合わせた1つだけ。
import {works as all,asId} from './catalog.js?v=8';
import {ready} from './ready.js?v=8';
import {stage,load,defaults} from './kit/stage.js?v=8';
import {tex,fit} from './kit/tex.js?v=8';
import {columns} from './columns.js?v=8';
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search),works=all.filter(w=>ready[w.id]),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const h=(t,p={},...kids)=>{const e=document.createElement(t);for(const [k,v] of Object.entries(p))k in e?e[k]=v:e.setAttribute(k,v);e.append(...kids.filter(Boolean));return e};
// 3つめは、区分を表す記号（LaTeX）
const STAGE=[['','すべて','\\forall'],['e','小学校','1+1'],['j','中学校','x^2'],['h','高校','\\int'],['u','大学数学','\\varepsilon\\text{-}\\delta']],THEME=[['number','数と式','\\sqrt{x}'],['shape','図形','\\triangle'],['change','変化と関数','f(x)'],['data','データと確率','\\sigma']];
const GRADE={e:[1,2,3,4,5,6].map(n=>['e'+n,n+'年']),j:[1,2,3].map(n=>['j'+n,n+'年']),h:['I','A','II','B','III','C'].map(n=>['h'+n,'数学'+n]),
 u:[['uLin','線形代数'],['uCal','微分積分学'],['uAlg','代数学'],['uAna','解析学'],['uGeo','幾何学'],['uDif','微分幾何学'],['uTop','位相幾何学'],['uPro','確率論'],['uMea','測度論']].filter(([k])=>works.some(w=>w.key===k))};
const S={stage:q.get('stage')||'',grade:q.get('grade')||'',theme:q.get('theme')||'',dim:q.get('dim')||'',q:q.get('q')||''};if(!GRADE[S.stage])S.stage='';
const norm=s=>s.normalize('NFKC').toLowerCase(),text=new Map(works.map(w=>[w,norm([w.id,w.no,w.en,w.ja,w.grade,w.domain,w.topic,w.see,w.play,w.dim].join(' '))]));
const url=w=>`./play.html?w=${w.id}`,about=w=>`?about=${w.id}`;

const dlg=$('about');
// ───── 上の大きな作品。そのまま触れる
const run=()=>{for(const [s,on] of[[hero,heroSeen&&!dlg.open],[pic,dlg.open]])on&&!document.hidden?s?.start():s?.stop()}; // 動かすのは、いま見えている1つだけ
let hero=null,pic=null,order=[...works].sort(()=>Math.random()-.5),turn=0,heroSeen=true;
async function feature(){const w=order[turn%order.length];if(!w)return;$('n-en').textContent=w.en;$('n-ja').textContent=`${w.no}　${w.ja}`;tex($('n-tex'),columns[w.id]?.tex||'',true);fit($('n-tex'));$('n-open').href=url(w);$('live').classList.add('off');
 try{const W=await load(w.id,w.dim);if(order[turn%order.length]!==w)return;await new Promise(r=>setTimeout(r,hero?450:0));if(order[turn%order.length]!==w)return;hero?.destroy();const s=defaults(W);if(still)s.speed=.35;hero=stage($('live'),W,{state:s,max:1.8e6});hero.a.guide=true;run();$('live').classList.remove('off')}catch(e){console.warn(e);if(order.length>1&&turn<order.length){turn++;feature()}}}
$('n-next').onclick=()=>{turn++;feature()};
new IntersectionObserver(([e])=>{heroSeen=e.isIntersecting;run()}).observe($('hero'));
document.addEventListener('visibilitychange',()=>run());

// ───── 一覧
let mini=null;const rest=()=>{if(!mini)return;const m=mini;mini=null;m.gone=true;m.s?.destroy();m.box.remove()};
async function wake(w,shot){if(still||mini?.w===w)return;rest();const box=h('span',{className:'mini'});const m=mini={w,box};shot.append(box);try{const W=await load(w.id,w.dim);if(m.gone)return;m.s=stage(box,W,{state:defaults(W),small:true,max:4e5});m.s.to(2);m.s.start();box.classList.add('on')}catch{rest()}}
// カードの数式。画面に近づいたら組み、幅に収まらない時は縮める
const seen=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const f=e.target;seen.unobserve(f);tex(f,f.dataset.tex);fit(f,.5)}},{rootMargin:'400px'});
const form=w=>{const t=columns[w.id]?.tex;if(!t)return null;const f=h('span',{className:'tex','data-tex':t.replace(/\\begin\{aligned\}|\\end\{aligned\}|&/g,'').replace(/\\\\(?!\w)/g,',\\ ')});seen.observe(f);return f};
const cards=new Map(works.map(w=>{const shot=h('span',{className:'shot'},h('img',{src:`./works/${w.folder}/thumb.webp?v=${ready[w.id]}`,alt:'',loading:'lazy',decoding:'async',width:640,height:360})),a=h('a',{href:about(w)},shot,h('span',{className:'label'},form(w),h('b',{},w.en),h('span',{className:'ja'},w.ja),h('small',{},`${w.no}　${w.grade}`)));
 let t;a.onpointerenter=e=>{if(e.pointerType==='mouse')t=setTimeout(()=>wake(w,shot),120)};a.onpointerleave=()=>{clearTimeout(t);if(mini?.w===w)rest()};a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();clearTimeout(t);enter(w)};return[w,h('li',{},a)]}));
function show(first){
 const terms=norm(S.q).trim().split(/\s+/).filter(Boolean),list=works.filter(w=>(!S.stage||w.stage===S.stage)&&(!S.grade||w.key===S.grade)&&(!S.theme||w.theme===S.theme)&&(!S.dim||w.dim===S.dim)&&terms.every(t=>text.get(w).includes(t)));rest();
 $('grid').replaceChildren(...list.map(w=>cards.get(w)));$('none').hidden=list.length>0;$('grid').hidden=!list.length;$('count').textContent='作品数';$('total').setAttribute('aria-label',`${list.length}作品`);
 for(const b of $('stages').children)b.setAttribute('aria-pressed',String(b.dataset.k===S.stage));
 $('grades').replaceChildren(...(GRADE[S.stage]||[]).map(([k,t])=>h('button',{type:'button','aria-pressed':String(k===S.grade),onclick:()=>{S.grade=S.grade===k?'':k;show()}},t)));for(const b of $('themes').children)b.setAttribute('aria-pressed',String(b.dataset.k===S.theme));tex($('n'),`n=${list.length}`);$('dim').value=S.dim;
 if(!first){if(!still)list.slice(0,24).forEach((w,i)=>cards.get(w).animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:500,delay:i*25,easing:'ease-out',fill:'backwards'}));const u=new URLSearchParams;for(const k in S)if(S[k])u.set(k,S[k]);history.replaceState(null,'',u.size?'?'+u:location.pathname);
  if(scrollY>$('hero').offsetHeight)scrollTo(0,$('hero').offsetHeight)}}
for(const [k,t,m] of STAGE)if(!k||works.some(w=>w.stage===k))$('stages').append(h('button',{type:'button','data-k':k,onclick:()=>{S.stage=k;S.grade='';show()}},tex(h('i',{'aria-hidden':'true'}),m),t));
for(const [k,t,m] of THEME)$('themes').append(h('button',{type:'button','data-k':k,onclick:()=>{S.theme=S.theme===k?'':k;show()}},tex(h('i',{'aria-hidden':'true'}),m),t));
$('dim').append(...['','2D','3D'].map(k=>h('option',{value:k},k||'2D・3D')));
$('dim').onchange=e=>{S.dim=e.target.value;show()};$('search').value=S.q;$('search').oninput=e=>{S.q=e.target.value;show()};
tex($('fx'),'\\mathrm{Art}=f(\\mathrm{Math})');show(true);feature();

// ───── 作品紹介。一覧で押すと先にこれが出て、「作品を開く」で作品へ進む。ブラウザの「戻る」でも閉じる
let shown=null;
function fill(w){shown=w;const view=h('div',{className:'pic'},h('img',{src:`./works/${w.folder}/thumb.webp?v=${ready[w.id]}`,alt:`${w.ja}の絵`})),how=h('p',{className:'how'}),go=h('a',{href:url(w)},'作品を開く'),col=h('div',{className:'mathcol',id:'col',hidden:true}),use=h('p',{className:'use'}),
  more=h('button',{type:'button',className:'bang','aria-expanded':'false','aria-controls':'col',onclick:()=>{col.hidden=!col.hidden;more.setAttribute('aria-expanded',String(!col.hidden));if(pic)pic.a.guide=!col.hidden;if(!col.hidden){import('./kit/column.js?v=8').then(m=>m.fits(col));col.scrollIntoView({block:'nearest',behavior:still?'auto':'smooth'})}}},h('i',{'aria-hidden':'true'}),'数学のコラム');
 dlg.replaceChildren(view,h('div',{className:'info'},h('small',{},`${w.no}　${w.grade}　${w.domain}`),h('h2',{id:'about-name'},w.en,h('span',{},w.ja)),tex(h('div',{className:'tex'}),columns[w.id]?.tex||'',true),h('p',{},w.see),how,h('div',{className:'go'},go,h('button',{type:'button',onclick:leave},'戻る')),h('div',{className:'maths'},h('h3',{},'使っている数学'),use,more,col)));dlg.scrollTop=0;if(matchMedia('(min-width:901px) and (orientation:landscape)').matches){col.hidden=false;more.setAttribute('aria-expanded','true')}
 import('./kit/column.js?v=8').then(m=>{if(shown===w){use.append(...m.tags(w.id));m.column(col,w.id,false)}});
 load(w.id,w.dim).then(W=>{if(shown!==w||!dlg.open)return;how.textContent=W.hint;pic?.destroy();const s=defaults(W);if(still)s.speed=.35;const live=h('div',{className:'live'});view.append(live);pic=stage(live,W,{state:s,max:1.8e6});pic.a.guide=!col.hidden;run();requestAnimationFrame(()=>live.classList.add('on'))}).catch(e=>console.warn(e));return go}
const empty=()=>{shown=null;pic?.destroy();pic=null;dlg.close();dlg.replaceChildren();document.documentElement.classList.remove('locked');run()};
// 一覧の絵が、そのまま大きな絵になる
const morph=async(w,f,out)=>{const c=cards.get(w)?.querySelector('.shot');if(still||!document.startViewTransition||!c?.isConnected)return f();const at=out?()=>dlg.querySelector('.pic'):()=>c,to=out?()=>c:()=>dlg.querySelector('.pic');at().style.viewTransitionName='work';const v=document.startViewTransition(()=>{at()?.style.removeProperty('view-transition-name');f();to()?.style.setProperty('view-transition-name','work')});v.ready.catch(()=>{});try{await v.finished}catch{}to()?.style.removeProperty('view-transition-name')};
const put=w=>{rest();morph(w,()=>{document.documentElement.classList.add('locked');if(!dlg.open)dlg.showModal();fill(w).focus({preventScroll:true});run()})};
function enter(w){history.pushState({about:w.id},'',about(w));put(w)}
function leave(){if(history.state?.about)history.back();else{history.replaceState(null,'',location.pathname);const w=shown;if(w)morph(w,empty,true)}}
dlg.oncancel=e=>{e.preventDefault();leave()};
const asked=()=>works.find(w=>w.id===asId(new URLSearchParams(location.search).get('about')));
addEventListener('popstate',()=>{const w=asked();if(w){if(shown!==w)put(w)}else if(dlg.open){const o=shown;morph(o,empty,true).then(()=>cards.get(o)?.querySelector('a').focus({preventScroll:true}))}});
{const w=asked();if(w){document.documentElement.classList.add('locked');dlg.showModal();fill(w).focus({preventScroll:true});run()}}
