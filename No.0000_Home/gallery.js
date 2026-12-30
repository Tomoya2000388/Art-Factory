// 端末ごとの作品一覧。作品は catalog.js、端末への対応は devices.js を読む。
import {works,clips} from './catalog.js?v=3';
import * as devices from './devices.js?v=8';
const $=id=>document.getElementById(id),touch=document.body.classList.contains('touch'),device=['phone','tablet'].find(d=>document.body.classList.contains(d)),short=device==='phone'?'スマホ':'タブレット',still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))k in e&&k!=='list'?e[k]=v:e.setAttribute(k,v);e.append(...kids.filter(x=>x!=null&&x!==false));return e};
const norm=s=>String(s||'').normalize('NFKC').toLowerCase();
const q=new URLSearchParams(location.search);
const state={q:q.get('q')||'',cat:q.get('cat')||'',tag:q.get('tag')||'',pm:q.get('pm')==='1',sort:q.get('sort')||''};
const order=['建築物特化系','建築錯視・空間変形系','数理・パーティクル系','幾何学・空間構造系','物理シミュレーション系','光学・マテリアル系','人体・生命・生物表現系','映像変換・トランジション系','特殊演出・インタラクティブ系','実験的表現・数理アート系'];
const tally=f=>{const m=new Map();works.forEach(w=>f(w).forEach(x=>m.set(x,(m.get(x)||0)+1)));return m};
const cats=tally(w=>[w.category]),tags=tally(w=>w.tags),catList=[...order.filter(c=>cats.has(c)),...[...cats.keys()].filter(c=>!order.includes(c))];

const fit=w=>device?devices[device][w.no]||'wait':'ok'; // ok / warn / wait / no
const root='../../',thumb=no=>`../thumbs/${no}`;
function shot(w){
 const im=h('img',{src:thumb(w.no)+'.webp',alt:'',loading:'lazy',decoding:'async',width:640,height:360});
 im.onerror=()=>im.replaceWith(h('span',{className:'blank'},w.name));return im;
}
function play(box,no){
 if(still||!clips.has(no)||box.querySelector('video'))return;
 const v=h('video',{muted:true,loop:true,playsInline:true,src:thumb(no)+'.mp4'});v.setAttribute('playsinline','');v.onplaying=()=>v.classList.add('on');box.append(v);v.play().catch(()=>{});
}
function halt(box){const v=box.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load();v.remove()}}
// 専用画面がある作品は、端末の種類をURLに付けて開く
const link=(l,cls,text,ui)=>{const a=h('a',{href:root+l.href+(ui?(l.href.includes('?')?'&':'?')+'ui='+ui:''),className:cls},text||l.label);if(l.download)a.download=l.download;return a};
const head=(w,id)=>h('div',{className:'head'},h('small',{},'No.'+w.no),h('h2',id?{id}:{},w.name,!!w.ja&&h('span',{},w.ja)));

function open(w){
 const box=h('div',{className:'shot'},shot(w)),main=w.links.filter(l=>l.main),rest=w.links.filter(l=>!l.main),wait=fit(w)==='wait';
 // 重い作品は、開く前に警告画面をはさむ
 const warn=fit(w)==='warn',ask=l=>{halt(box);$('sheet').replaceChildren(h('div',{className:'info alert'},h('small',{},`No.${w.no} ${w.name}`),h('h2',{id:'sheet-name'},'動作しない可能性があります'),h('p',{className:'text'},`この作品は処理が重く、${short}では動きがかなり遅くなったり、途中で止まったりすることがあります。確実に使いたい時はPC版をおすすめします。`),h('div',{className:'big'},link(l,'main','それでも開く',device),h('button',{type:'button',onclick:()=>$('sheet').close()},'やめる'))));$('sheet').scrollTop=0};
 $('sheet').replaceChildren(box,h('div',{className:'info'},head(w,'sheet-name'),h('p',{className:'kind'},w.category),h('p',{className:'text'},w.text),!!w.tags.length&&h('p',{className:'tags'},w.tags.join('、')),
  wait&&h('p',{className:'wait'},`${short}用の操作画面は準備中です。今はPC用の画面で開きます。`),
  warn&&h('p',{className:'warn'},`${short}では動作しない可能性があります。`),
  h('div',{className:'big'},...main.map(l=>warn?h('button',{type:'button',className:'main',onclick:()=>ask(l)},l.label):link(l,'main',wait&&main.length===1?'PC用の画面で開く':l.label,wait?'':device)),...rest.map(l=>link(l,'')),h('button',{type:'button',onclick:()=>$('sheet').close()},'閉じる'))));
 $('sheet').showModal();$('sheet').scrollTop=0;play(box,w.no);
}
const cards=works.map(w=>{
 const kind=h('p',{className:'kind'},w.category);let li,box;
 if(touch){box=h('span',{className:'shot'},shot(w));const no=fit(w)==='no';li=h('li',{className:no?'off':''},h('button',{className:'card',type:'button',disabled:no,onclick:()=>open(w)},box,head(w)),no?h('p',{className:'stop'},`${short}版では動作しません`):fit(w)==='warn'?h('p',{className:'warn'},'動作しない可能性があります'):kind)}
 else{box=h('a',{className:'shot',href:root+w.links.find(l=>l.main).href,tabIndex:-1},shot(w));box.setAttribute('aria-hidden','true');
  li=h('li',{},box,head(w),kind,h('p',{className:'text',title:w.text},w.text),!!w.tags.length&&h('p',{className:'tags'},w.tags.join('、')),h('div',{className:'go'},...w.links.map(l=>link(l,l.main?'main':''))));
  let wait;const on=()=>{clearTimeout(wait);wait=setTimeout(()=>play(box,w.no),120)},off=()=>{clearTimeout(wait);halt(box)};li.addEventListener('pointerenter',on);li.addEventListener('pointerleave',off);li.addEventListener('focusin',on);li.addEventListener('focusout',off)}
 return {w,li,text:norm([w.no,'no.'+w.no,w.name,w.ja,w.category,w.text,w.meta,w.pm,w.search,...w.tags].join(' '))};
});
const fill=(el,all,m,list)=>el.append(new Option(all,''),...list.map(x=>new Option(`${x}（${m.get(x)}）`,x)));
fill($('tag'),'すべてのタグ',tags,[...tags.keys()].filter(t=>t!=='PM特化').sort((a,b)=>tags.get(b)-tags.get(a)));
if($('cat'))fill($('cat'),'すべてのカテゴリー',cats,catList);
const chips=['',...catList].map(c=>{const b=h('button',{type:'button',onclick:()=>{state.cat=c;show()}},c||'すべて',h('span',{},String(c?cats.get(c):works.length)));$('cats').append(b);return [c,b]});
$('pm').textContent=`PM特化（${tags.get('PM特化')||0}）`;

function show(first){
 const terms=norm(state.q).trim().split(/\s+/).filter(Boolean);
 let list=cards.filter(({w,text})=>(!state.cat||w.category===state.cat)&&(!state.tag||w.tags.includes(state.tag))&&(!state.pm||w.tags.includes('PM特化'))&&terms.every(t=>text.includes(t)));
 const n=list.length;if(state.sort==='new')list=[...list].reverse();
 $('grid').replaceChildren(...list.map(c=>c.li));$('count').textContent=n;$('none').hidden=n>0;
 chips.forEach(([c,b])=>b.setAttribute('aria-pressed',String(c===state.cat)));$('pm').setAttribute('aria-pressed',String(state.pm));
 $('tag').value=state.tag;$('sort').value=state.sort;if($('cat'))$('cat').value=state.cat;if($('search').value!==state.q)$('search').value=state.q;
 if(!first){const u=new URLSearchParams;for(const [k,v] of Object.entries(state))if(v)u.set(k,v===true?'1':v);history.replaceState(null,'',u.size?'?'+u:location.pathname)}
}
$('search').addEventListener('input',e=>{state.q=e.target.value;show()});
for(const k of ['tag','sort','cat'])$(k)?.addEventListener('change',e=>{state[k]=e.target.value;show()});
$('pm').onclick=()=>{state.pm=!state.pm;show()};
$('reset').onclick=()=>{Object.assign(state,{q:'',cat:'',tag:'',pm:false});show()};
$('sheet')?.addEventListener('close',()=>{const b=$('sheet').querySelector('.shot');if(b)halt(b)});
$('sheet')?.addEventListener('click',e=>{if(e.target===$('sheet'))$('sheet').close()});
addEventListener('pagehide',()=>document.querySelectorAll('.shot video').forEach(v=>v.pause()));
show(true);
