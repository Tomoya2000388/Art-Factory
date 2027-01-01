// 作品の画面。作品の定義（works/No.MA-番号_名前/work.js）を読み、操作を組み立てる。作品ごとの画面は作らない。
import {works,asId} from '../catalog.js?v=8';
import {ready} from '../ready.js?v=8';
import {stage,still,load,defaults,tidy} from './stage.js?v=8';
import {tex,rich,loadTex} from './tex.js?v=8';
import {PALETTES} from './base.js?v=8';
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search),still_=matchMedia('(prefers-reduced-motion:reduce)').matches;
const h=(t,p={},...kids)=>{const e=document.createElement(t);for(const [k,v] of Object.entries(p)){if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='style')Object.assign(e.style,v);else if(k in e)e[k]=v;else if(v!==false&&v!=null)e.setAttribute(k,v)}e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e};
const icon=(d,label,onclick,p={})=>{const b=h('button',{type:'button',className:'btn icon','aria-label':label,title:label,onclick,...p});draw(b,d);return b};
const draw=(b,d)=>{b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>';b.querySelector('path').setAttribute('d',d)};
const D={play:'M7 5v14l12-7z',pause:'M8 5v14M16 5v14',undo:'M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2',redo:'m15 7 5 5-5 5M20 12H9a5 5 0 0 0 0 10h2',full:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',save:'M12 4v11M7 11l5 5 5-5M4 20h16',dice:'M4 7h3l10 10h3M4 17h3L17 7h3M17 4l3 3-3 3M17 14l3 3-3 3',reset:'M5 5v5h5M5.5 10a7.5 7.5 0 1 1-1 4'};
let timer;const toast=t=>{const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('on'),2600)};
const w=works.find(x=>x.id===asId(q.get('w'))&&ready[x.id]!==undefined&&(ready[x.id]||q.has('test')));
if(!w){$('busy').textContent='この作品はまだありません。';$('bar').append(h('a',{className:'home',href:'./'},'MathArt Lab へ戻る'));throw Error('no work')}
document.title=`${w.no} ${w.en} ${w.ja}｜MathArt Lab`;

// ───── 状態：値・色・速さ・光・乱数の種。元に戻す、URLでの共有
const enc=s=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
let W;try{W=await load(w.id,w.dim)}catch(e){console.error(e);$('busy').textContent='作品を開けませんでした。ページを読み込み直してください。';throw e}
let start=defaults(W);try{const m=/[#&]s=([\w-]+)/.exec(location.hash);if(m)start=tidy(W,dec(m[1]))}catch{toast('URLの設定を読めなかったので、はじめの状態で開きました')}
if(still_)start.speed=Math.min(start.speed,.35);
let past=[],future=[],saved=JSON.stringify(tidy(W,start)),tab='art',S,second=null,look=location.hash?-1:0,exporting=false;
const commit=()=>{const n=JSON.stringify(S.state);if(n===saved)return;past.push(saved);if(past.length>200)past.shift();future=[];saved=n;marks()};
const travel=(from,to)=>{if(!from.length||exporting)return;to.push(saved);saved=from.pop();S.put(JSON.parse(saved));look=-1;sync()};
const undo=()=>{commit();travel(past,future)},redo=()=>travel(future,past);
const apply=s=>{S.put(s);commit();sync()};
S=stage($('view'),W,{state:start,onfirst:()=>$('hint').classList.add('done'),onset(k,done){look=-1;if(k)later();if(done)commit()}});
$('busy').hidden=true;S.start();S.ontick=()=>{if(W.learn.live&&tab==='learn'&&!S.paused&&performance.now()-lastLearn>160)learnNow()};
if(W.hint){$('hint').textContent=W.hint;$('hint').hidden=false;setTimeout(()=>$('hint').classList.add('done'),9000)}
let wait=0;const later=()=>{wait||=requestAnimationFrame(()=>{wait=0;sync()})};

// ───── 上の帯
const bPlay=icon(D.pause,'一時停止',()=>pause()),bUndo=icon(D.undo,'元に戻す',undo),bRedo=icon(D.redo,'やり直す',redo,{id:'redo'});
const pause=(v=!S.paused)=>{S.paused=v;if(second)second.paused=v;draw(bPlay,v?D.play:D.pause);bPlay.title=v?'再生':'一時停止';bPlay.setAttribute('aria-label',bPlay.title)};
$('bar').append(h('a',{className:'home',href:'./','aria-label':'MathArt Lab の作品一覧へ戻る'},h('picture',{},h('source',{media:'(max-width:900px)',srcset:'../Shared/logo/mark.svg',width:164,height:164}),h('img',{src:'../Shared/logo/horizontal.svg',width:965,height:164,alt:'Art Factory'}))),
 h('div',{className:'name'},h('h1',{},w.en),h('span',{className:'ja'},`${w.no}　${w.ja}`)),bUndo,bRedo,bPlay,icon(D.full,'作品だけを表示',()=>bare(true)),icon(D.save,'保存',()=>saveDialog()));
const marks=()=>{bUndo.disabled=!past.length&&JSON.stringify(S.state)===saved;bRedo.disabled=!future.length};

// ───── 部品
const rows=[]; // 今出ている操作。値が外から変わったら sync() でまとめて合わせる
function control(p){
 const set=(v,done)=>{S.a.set(p.k,v,done);if(!done)look=-1};let el,update;
 const name=h('span',{className:'label'},p.ja);if(p.tex&&tab!=='art')name.append(tex(h('span'),p.tex));
 if(p.type==='range'){const id='p-'+p.k,r=h('input',{type:'range',id,min:p.min,max:p.max,step:p.step,oninput:()=>set(+r.value),onchange:()=>set(+r.value,true)}),n=h('input',{type:'number',min:p.min,max:p.max,step:p.step,inputMode:p.min<0?'text':'decimal','aria-label':p.ja,onchange:()=>{set(n.value===''?p.v:+n.value,true);sync()},onkeydown:e=>{if(e.key==='Enter')n.blur()}});
  el=h('div',{className:'param'},h('label',{className:'label',htmlFor:id},...name.childNodes),h('span',{},n,p.unit&&h('span',{className:'unit'},p.unit)),r);update=v=>{r.value=v;if(document.activeElement!==n)n.value=v;r.style.setProperty('--at',(v-p.min)/(p.max-p.min)*100+'%')}}
 else if(p.type==='pick'){const bs=p.opts.map(([v,t])=>rich(h('button',{type:'button',className:'btn',role:'radio',onclick:()=>{set(v,true);sync()}}),t));el=h('div',{className:'param',role:'radiogroup','aria-label':p.ja},name,h('div',{className:'picks'},bs));update=v=>bs.forEach((b,i)=>b.setAttribute('aria-checked',String(p.opts[i][0]===v)))}
 else if(p.type==='toggle'){const c=h('input',{type:'checkbox',role:'switch',onchange:()=>{set(c.checked,true);sync()}});el=h('div',{className:'param'},h('label',{className:'toggle'},name,c));update=v=>{c.checked=v}}
 else if(p.type==='action'){el=h('div',{className:'param'},h('button',{type:'button',className:'btn',style:{gridColumn:'1/-1'},onclick:()=>{p.run(S.a);commit();sync()}},p.ja));update=()=>{}}
 else return null;
 rows.push({p,el,update});return el;
}
const common=(k,ja,min,max,step)=>{const r=h('input',{type:'range',min,max,step,id:'c-'+k,oninput:()=>{S.put({...S.state,[k]:+r.value});marks();paint()},onchange:commit}),paint=()=>{const v=S.state[k];r.value=v;o.textContent=v.toFixed(2);r.style.setProperty('--at',(v-min)/(max-min)*100+'%')},o=h('span',{className:'soft'});rows.push({el:null,update:paint});return h('div',{className:'param'},h('label',{className:'label',htmlFor:'c-'+k},ja),o,r)};
const list=(title,ps,...more)=>{const c=ps.map(control).filter(Boolean);return c.length||more.length?h('section',{},title&&h('h2',{},title),h('div',{className:'params',style:document.body.classList.contains('tall')?{}:{display:'grid',gap:'12px'}},c,more)):null};
const presetState=i=>{const d=defaults(W),p=W.presets[i];return i<0||!p?d:tidy(W,{...d,...(p.colors?{colors:p.colors}:{}),...(p.glow!=null?{glow:p.glow}:{}),...(p.speed!=null?{speed:p.speed}:{}),p:{...d.p,...p.p}})};
const pics=new Map;let drawing=0;async function thumbs(els){const me=++drawing;for(const [i,e] of els){if(!pics.has(i)){await new Promise(r=>window.requestIdleCallback?requestIdleCallback(r,{timeout:500}):setTimeout(r,60));if(me!==drawing)return;try{pics.set(i,still(W,presetState(i),304,171))}catch(x){console.warn(x);continue}}e.replaceChildren(pics.get(i))}}
function looks(){const ps=[{ja:'はじめの作品'},...W.presets],els=[];const box=h('div',{className:'looks'},ps.map((p,i)=>{const pic=h('span');els.push([i-1,pic]);const b=h('button',{type:'button',className:'look',onclick:()=>{S.put(presetState(i-1));S.I.replay?.();commit();look=i;sync()}},pic,p.ja);rows.push({el:null,update:()=>b.setAttribute('aria-pressed',String(look===i))});return b}));setTimeout(()=>thumbs(els),200);return h('section',{},h('div',{className:'head'},h('h2',{},'見本')),box,h('div',{className:'row'},h('button',{type:'button',className:'btn',onclick:shuffle},'おまかせ'),h('button',{type:'button',className:'btn',onclick:()=>{S.put(presetState(-1));S.I.replay?.();commit();look=0;sync()}},'最初に戻す')))}
function colorBox(){const box=h('div',{className:'schemes'},PALETTES.map(([n,...c])=>{const cs=S.state.colors.map((_,i)=>c[i%c.length]),b=h('button',{type:'button',className:'scheme',title:n,'aria-label':n,style:{background:`linear-gradient(90deg,${c.join()})`},onclick:()=>apply({...S.state,colors:cs})});rows.push({el:null,update:()=>b.setAttribute('aria-pressed',String(S.state.colors.join()===cs.join()))});return b}));
 const own=h('div',{className:'colors'},W.colors.map((_,i)=>{const c=h('input',{type:'color','aria-label':`色${i+1}`,oninput:()=>{const s=S.state;s.colors[i]=c.value;S.put(s);l.style.background=c.value;marks()},onchange:()=>{commit();sync()}}),l=h('label',{},c);rows.push({el:null,update:()=>{c.value=S.state.colors[i];l.style.background=c.value}});return l}));
 return h('section',{},h('h2',{},'色'),box,own)}
// おまかせ：見た目の設定をばらばらに選ぶ。作品が random(値, 乱数) を持っていれば、それで整える
function shuffle(){const r=Math.random,s=S.state;for(const p of W.params){if(p.type==='data'||p.type==='action'||p.fixed)continue;if(p.type==='range'){const [a,b]=p.nice||[p.min,p.max];s.p[p.k]=a+(b-a)*r()}else if(p.type==='pick')s.p[p.k]=p.opts[Math.floor(r()*p.opts.length)][0];else s.p[p.k]=r()<.5}
 const c=PALETTES[Math.floor(r()*PALETTES.length)].slice(1);s.colors=s.colors.map((_,i)=>c[i%c.length]);s.seed=1+Math.floor(r()*99999);W.shuffle?.(s.p,r);S.put(s);commit();look=-1;sync()}

// ───── まなび
let lastLearn=0,learnBox=null;
function learnNow(){lastLearn=performance.now();if(!learnBox)return;const p=S.a.p,L=W.learn,live=S.I.facts?.()||{};
 const forms=(L.tex?.(p,live)||[]),more=(L.more?.(p,live)||[]);const put=(box,items)=>{while(box.children.length>items.length)box.lastChild.remove();items.forEach((f,i)=>{let e=box.children[i];if(!e){e=h('div',{className:'formula'},h('span',{className:'note'}),h('div',{className:'tex'}));box.append(e)}rich(e.firstChild,f.note||'');e.firstChild.hidden=!f.note;const x=e.lastChild;x.hidden=!f.tex;if(f.tex)tex(x,f.tex,true)})};
 put(learnBox.forms,forms);if(learnBox.more)put(learnBox.more,more);
 if(learnBox.table){const t=L.table(p,live),key=JSON.stringify(t);if(learnBox.key!==key){learnBox.key=key;const cell=(tag,c)=>rich(h(tag),String(c));learnBox.table.replaceChildren(h('thead',{},h('tr',{},t.head.map(c=>cell('th',c)))),h('tbody',{},t.rows.map((r,i)=>h('tr',{className:t.on===i?'on':''},r.map(c=>cell('td',c))))))}}}
function learn(){const L=W.learn;learnBox={forms:h('div',{style:{display:'grid',gap:'12px'}}),table:L.table?h('table'):null,more:L.more?h('div',{style:{display:'grid',gap:'12px'}}):null};
 return [h('section',{className:'learn'},h('div',{},h('span',{className:'grade'},`${w.grade}　${w.domain}`)),h('p',{className:'soft'},w.topic),L.about&&rich(h('p'),L.about),learnBox.forms),
  L.table&&h('section',{className:'learn'},h('h2',{},'表'),h('div',{className:'scroll'},learnBox.table)),
  L.ask&&h('section',{className:'learn'},h('h2',{},'ためしてみよう'),h('ol',{},L.ask.map(t=>rich(h('li'),t)))),
  L.more&&h('section',{className:'learn'},h('h2',{},L.moreTitle||'発展'),learnBox.more)]}

// ───── くらべる：今の状態を左に置き、右で続けて変える
function compare(on){if(second){second.destroy();second=null}$('second').hidden=!on;$('stage').classList.toggle('split',on);if(on){second=stage($('second'),W,{state:S.state,interactive:false,max:1.3e6});second.a.t=S.a.t;second.a.guide=S.a.guide;second.paused=S.paused;second.start()}build()}

// ───── 右（下）の操作
const phoneTabs=[['art','あそぶ'],['looks','見本'],['color','色'],['learn','まなび'],['lab','ラボ']],wideTabs=[['art','アート'],['learn','まなび'],['lab','ラボ']];
function build(){
 const tall=document.body.classList.contains('tall'),tabs=tall?phoneTabs:wideTabs;if(!tabs.some(t=>t[0]===tab))tab='art';rows.length=0;learnBox=null;drawing++;
 $('tabs').replaceChildren(...tabs.map(([k,t])=>h('button',{type:'button',role:'tab','aria-selected':String(k===tab),onclick:()=>{tab=k;build();$('panel').scrollTop=0}},t)));
 document.body.style.setProperty('--sheet',tall?(tab==='learn'||tab==='lab'?'46dvh':tab==='art'?'34dvh':'auto'):'');
 S.a.guide=tab==='learn';if(second)second.a.guide=S.a.guide;
 const main=W.params.filter(p=>p.main),study=W.params.filter(p=>p.main||p.learn),out=[];
 if(tab==='art')out.push(...(tall?[list('',main)]:[looks(),list('',main),colorBox()]));
 if(tab==='looks')out.push(looks());if(tab==='color')out.push(colorBox());
 if(tab==='learn')out.push(...(tall?[...learn(),list('変えてみる',study)]:[learn()[0],list('変えてみる',study),...learn().slice(1)]));
 if(tab==='lab')out.push(list('すべての設定',W.params),list('動きと光',[],common('speed','速さ',0,3,.05),common('glow','光のにじみ',0,1.5,.05)),
  h('section',{},h('h2',{},'くらべる・同じ作品をもう一度'),h('p',{className:'soft'},'今の状態を左に残して、右だけを変えられます。'),h('div',{className:'row'},h('button',{type:'button',className:'btn','aria-pressed':String(!!second),onclick:()=>compare(!second)},second?'くらべるのをやめる':'並べてくらべる'),h('button',{type:'button',className:'btn',onclick:share},'この状態のURLをコピー')),
   h('div',{className:'param'},h('label',{className:'label',htmlFor:'seed'},'乱数の番号（同じ番号なら同じ形）'),(()=>{const n=h('input',{type:'number',id:'seed',min:1,max:999999,inputMode:'numeric',onchange:()=>apply({...S.state,seed:+n.value||1})});rows.push({el:null,update:()=>{if(document.activeElement!==n)n.value=S.state.seed}});return n})())));
 $('panel').replaceChildren(...out.flat().filter(Boolean));sync();
}
function sync(){const s=S.a.p;for(const r of rows){if(r.p){if(r.p.if)r.el.hidden=!r.p.if(s);r.update(s[r.p.k])}else r.update()}if(tab==='learn')learnNow();marks()}
async function share(){const u=`${location.origin}${location.pathname}?w=${w.id}#s=${enc(S.state)}`;history.replaceState(null,'',u);try{await navigator.clipboard.writeText(u);toast('URLをコピーしました')}catch{toast('コピーできませんでした。アドレス欄のURLを使ってください')}}

// ───── 保存
async function deliver(blob,name){const f=new File([blob],name,{type:blob.type});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){$('dlg').replaceChildren(h('h2',{},'できました'),h('div',{className:'row'},h('button',{type:'button',className:'btn',onclick:async()=>{try{await navigator.share({files:[f]});$('dlg').close()}catch(e){if(e.name!=='AbortError'){download(blob,name);$('dlg').close()}}}},'写真に保存・共有'),h('button',{type:'button',className:'btn',onclick:()=>{download(blob,name);$('dlg').close()}},'ファイルに保存')));if(!$('dlg').open)$('dlg').showModal();return}download(blob,name);$('dlg').close();toast('保存しました')}
const download=(blob,name)=>{const a=h('a',{href:URL.createObjectURL(blob),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
const choice=(title,opts,v,on)=>{const bs=opts.map(([k,t])=>h('button',{type:'button',className:'btn',role:'radio','aria-checked':String(k===v),onclick:()=>{on(k);bs.forEach((b,i)=>b.setAttribute('aria-checked',String(opts[i][0]===k)))}},t));return h('div',{role:'radiogroup','aria-label':title},h('h3',{},title),h('div',{className:'row'},bs))};
const want={size:'1920x1080',back:'black',sec:10};
async function saveDialog(){const X=await import('./export.js?v=8'),d=$('dlg');let stop=null;const bar=h('progress',{max:1,value:0,hidden:true}),note=h('p',{className:'soft'},X.canVideo()?'動画は1コマずつ作るので、少し時間がかかります。背景は黒です。':'このブラウザでは動画を作れません。画像は保存できます。');
 const run=async f=>{if(exporting)return;exporting=true;bs.forEach(b=>b.disabled=true);bar.hidden=false;try{const [W2,H2]=want.size.split('x').map(Number);await f(W2,H2)}catch(e){if(e.name!=='AbortError'){note.textContent=e.message||'書き出せませんでした。小さいサイズで試してください。';console.error(e)}}finally{exporting=false;bar.hidden=true;bs.forEach(b=>b.disabled=false);stop=null}};
 const name=e=>`MathArt_${w.no}_${w.en.replace(/[^A-Za-z0-9]+/g,'')}.${e}`,bs=[h('button',{type:'button',className:'btn',onclick:()=>run(async(W2,H2)=>deliver(await X.image(S,{w:W2,h:H2,clear:want.back==='clear'}),name('png')))},'画像を保存'),h('button',{type:'button',className:'btn',disabled:!X.canVideo(),onclick:()=>run(async(W2,H2)=>{stop=new AbortController;await deliver(await X.video(S,{w:W2,h:H2,seconds:want.sec,signal:stop.signal,progress:v=>{bar.value=v}}),name('mp4'))})},'動画を保存')];
 d.replaceChildren(h('h2',{},'保存'),choice('大きさ',[['1920x1080','1920×1080'],['3840x2160','3840×2160'],['3840x1080','3840×1080'],['1080x1920','縦 1080×1920'],['2048x2048','正方形']],want.size,v=>want.size=v),choice('画像の背景',[['black','黒'],['clear','透明']],want.back,v=>want.back=v),choice('動画の長さ',[[5,'5秒'],[10,'10秒'],[20,'20秒']],want.sec,v=>want.sec=v),note,bar,h('div',{className:'row'},bs,h('button',{type:'button',className:'btn',onclick:()=>{if(stop)stop.abort();else d.close()}},'やめる')));
 d.oncancel=()=>stop?.abort();if(!d.open)d.showModal()}

// ───── 数学のコラム。開いている間は、作品に補助線を重ねる
$('bang').hidden=false;$('bang').onclick=async()=>{const m=await import('./column.js?v=8'),d=$('column'),box=h('div',{className:'mathcol'}),use=h('p',{className:'use'},m.tags(w.id));m.column(box,w.id);
 d.replaceChildren(h('div',{className:'top'},h('h2',{},'使っている数学'),h('button',{type:'button',className:'btn',onclick:()=>d.close()},'閉じる')),use,box,h('div',{className:'row'},h('button',{type:'button',className:'btn',onclick:()=>{d.close();tab='learn';build()}},'「まなび」で式と表を見る')));
 $('hint').classList.add('done');S.a.guide=true;d.onclose=()=>{S.a.guide=tab==='learn'};d.onclick=e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()};if(!d.open)d.showModal();d.scrollTop=0;m.fits(box)};

// ───── 作品だけを表示。iPhoneは全画面にできないので、操作を消すだけにする
let idle;const wake=()=>{if(!document.body.classList.contains('bare'))return;$('back').classList.remove('off');document.body.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>{$('back').classList.add('off');document.body.classList.add('idle')},2200)};
function bare(on){document.body.classList.toggle('bare',on);$('back').hidden=!on;$('hint').classList.add('done');if(on){document.documentElement.requestFullscreen?.().catch(()=>{});S.a.guide=false;wake()}else{document.body.classList.remove('idle');if(document.fullscreenElement)document.exitFullscreen();S.a.guide=tab==='learn'}}
$('back').onclick=()=>bare(false);for(const n of['pointermove','pointerdown'])addEventListener(n,wake,{passive:true});document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('bare'))bare(false)});

const shape=()=>{const tall=innerWidth<=760&&innerWidth<innerHeight||innerHeight>innerWidth;document.body.classList.toggle('tall',tall);document.body.classList.toggle('wide',!tall)};shape();
let was=document.body.className;addEventListener('resize',()=>{shape();const c=document.body.classList.contains('tall')?'tall':'wide';if(!was.includes(c)){was=c;build()}});
addEventListener('keydown',e=>{if($('dlg').open||$('column').open||e.isComposing)return;const typing=e.target.matches?.('input[type=number]');if(e.ctrlKey||e.metaKey){const k=e.key.toLowerCase();if(k==='z'||k==='y'){e.preventDefault();e.target.blur?.();k==='y'||e.shiftKey?redo():undo()}return}if(typing||e.altKey)return;
 if(e.code==='Space'&&!e.target.matches?.('button,input')){e.preventDefault();pause()}else if(e.key==='f'||e.key==='F')bare(!document.body.classList.contains('bare'));else if(e.key==='Escape'&&document.body.classList.contains('bare'))bare(false);else if(e.key==='r'||e.key==='R')shuffle()});
document.addEventListener('visibilitychange',()=>{if(exporting)return;for(const s of[S,second])if(s)document.hidden?s.stop():s.start()});
build();setTimeout(loadTex,1200);
window.__play={S,W,w,build,tab:t=>{tab=t;build()},still,presetState};
