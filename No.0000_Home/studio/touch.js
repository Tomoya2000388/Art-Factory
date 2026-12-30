// Art Factory タッチ版：同じ作品を、タブレット（横持ち）とスマホ（縦持ち）用の画面で操作する。
// 作品のURLに ?ui=tablet か ?ui=phone を付けた時だけ読み込まれる。PC版の部品（suite.js など）は変更しない。
// PC版の画面を裏で動かしたまま、映像・見本・素材の部品をこちらの画面へ移し、設定の行は指用に組み直す。
import {EASES,isHold,h,ask,openMenu,timecode} from './timeline-touch-deps.js?v=20261231-11';
const ui=new URLSearchParams(location.search).get('ui')==='phone'?'phone':'tablet',phone=ui==='phone',FPS=30;
const alias={},$=id=>document.getElementById(alias[id]||id),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),sec=f=>(f/FPS).toFixed(1);
const icon=(d,label)=>{const b=h('span',{class:'tc-icon'});b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;return label?h('span',{class:'tc-iconed'},b,h('small',{text:label})):b};
const I={back:'M15 4 7 12l8 8',undo:'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3',redo:'m15 5 5 5-5 5M20 10H10a6 6 0 0 0 0 12h3',more:'M5 12h.01M12 12h.01M19 12h.01',play:'M7 4v16l13-8z',stop:'M6 5h4v14H6zM14 5h4v14h-4z',full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',zoom:'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6',close:'M5 5l14 14M19 5 5 19',turn:'M4 12a8 8 0 1 1 3 6.2M4 20v-4h4'};

// ---------- 保存 ----------
// PC版の保存は <a download> を押す方式。ここで受け取り、「共有」か「ファイルに保存」を選べるようにする
const blobs=new Map,makeURL=URL.createObjectURL;
URL.createObjectURL=function(b){const u=makeURL.call(URL,b);if(b instanceof Blob){blobs.set(u,b);if(blobs.size>40)blobs.delete(blobs.keys().next().value)}return u};
let onSaved=null;
addEventListener('click',e=>{const a=e.target.closest?.('a[download]');if(!a||a.dataset.direct||!onSaved)return;const b=blobs.get(a.href);if(!b)return;e.preventDefault();blobs.delete(a.href);onSaved(b,a.download)},true);

const wait=()=>new Promise((ok,no)=>{const t0=Date.now(),t=setInterval(()=>{if(window.__studio?.kf&&window.__studio.edit){clearInterval(t);ok(window.__studio)}else if(Date.now()-t0>60000){clearInterval(t);no(Error('作品を読み込めませんでした。'))}},50)});
wait().then(S=>build(adapt(S))).catch(e=>{document.documentElement.classList.remove('tc-wait');console.error(e);const m=$('v2-error-text');if(m)m.textContent=e.message});

// No.T-0003は画面を自前で組んでいるため、ほかの作品と同じ形にそろえる
function adapt(S){
 if(S.stage)return S;
 for(const [a,b] of [['v2-loop','loop-export'],['v2-png','png'],['v2-alpha','alpha-png'],['v2-toast','toast'],['v2-warning','warning'],['v2-error-text','error-text']])alias[a]=b;
 const {kf,transport,studio}=S;
 return Object.assign(S,{title:$('controls').querySelector('.v2-twirl span')?.textContent||'',stage:$('af-stage'),preview:$('af-preview'),canvas:$('canvas'),params:kf.params,width:1920,height:1080,
  pane:id=>document.querySelector(`[data-pane="${id}"]`),busy:()=>studio.active(),seek:f=>{transport.stop();return transport.seek(f)},
  restart(){transport.stop();void transport.seek(kf.range[0]).then(ok=>{if(ok)void transport.play()})},toast(t){const e=$('v2-toast');e.textContent=t;e.style.opacity=1;setTimeout(()=>{e.style.opacity=0},3500)}});
}
const soft=p=>p.soft||[p.min,p.max];

function build(S){
 const {kf,transport}=S,edit=(c,t)=>S.edit(c,t),busy=()=>S.busy();
 const main=(document.querySelector('meta[name=af-touch]')?.content||'').split(',').map(s=>s.trim()).filter(id=>kf.map.has(id));
 const keyed=()=>Object.keys(kf.doc.tracks);
 const btn=(label,run,cls='',...kids)=>h('button',{class:cls,'aria-label':label,title:label,onclick:run},...(kids.length?kids:[label]));
 document.body.classList.add('tc',`tc-${ui}`);

 // ---------- 骨組み ----------
 const undo=btn('元に戻す',()=>kf.undo(),'tc-tool',icon(I.undo,'元に戻す')),redo=btn('やり直す',()=>kf.redo(),'tc-tool',icon(I.redo,'やり直す'));
 const more=btn('メニュー',()=>{const r=more.getBoundingClientRect();openMenu(menu(),r.right-240,r.bottom+4,more)},'tc-tool',icon(I.more,phone?'':'メニュー'));
 const header=h('header',{class:'tc-head'},h('a',{class:'tc-tool',href:new URL(`../${ui}/`,import.meta.url).href,'aria-label':'作品一覧へ戻る'},icon(I.back)),h('b',{text:S.title}),undo,redo,more,phone?null:btn('書き出し',()=>openSave(),'tc-main'));
 const stage=S.stage,preview=S.preview,view=h('div',{class:'tc-view'},stage);
 const playBtn=btn('再生／停止',()=>transport.toggle(),'tc-play',icon(I.play)),clock=h('button',{class:'tc-clock',title:'長さと再生位置を秒で決める',onclick:()=>openTime()});
 const fill=h('i'),knob=h('b'),scrub=h('div',{class:'tc-scrub',role:'slider','aria-label':'再生位置'},h('div',{},fill,knob));
 const zoomBtn=btn('映像を拡大',()=>{zoom=zoom>1?1:zoomIn();pan=[0,0];layout()},'tc-tool',icon(I.zoom));
 const fullBtn=btn('全画面',()=>setFull(true),'tc-tool',icon(I.full));
 const moveBtn=phone?null:btn('動きをつける',()=>{strip.hidden=!strip.hidden;refresh();layout()},'tc-move',h('i'),'動きをつける');
 const bar=h('div',{class:'tc-bar'},playBtn,scrub,clock,moveBtn,zoomBtn,fullBtn),strip=h('section',{class:'tc-strip',hidden:true,'aria-label':'キーフレーム'});
 const tabs=h('nav',{class:'tc-tabs',role:'tablist'}),panes=h('div',{class:'tc-panes'}),panel=h('aside',{class:'tc-panel'});
 panel.append(...(phone?[panes,tabs]:[tabs,panes]));
 // 作品が下のパネルに足した独自の欄（No.T-0015のクリップの並びなど）は、映像の下に置く
 const own=phone?null:document.querySelector('#time>[data-pane]:not([data-pane=timeline]):not([data-pane=render])'),ownTab=own&&document.querySelector(`#time [data-tab="${own.dataset.pane}"]`);
 if(own){own.classList.add('tc-own');own.hidden=false;const b=btn(ownTab.textContent.split('：').pop(),()=>{own.hidden=!own.hidden;b.setAttribute('aria-pressed',String(!own.hidden));layout()},'tc-move');b.setAttribute('aria-pressed','true');moveBtn.before(b)}
 const root=h('div',{id:'tc'},header,h('div',{class:'tc-left'},view,bar,own,strip),panel);document.body.append(root);
 const pane={};
 const addTab=(id,label,...nodes)=>{pane[id]=h('div',{class:'tc-pane',hidden:true},...nodes);panes.append(pane[id]);tabs.append(h('button',{role:'tab',text:label,'data-tab':id,onclick:()=>go(id)}))};
 const go=id=>{for(const b of tabs.children)b.setAttribute('aria-selected',String(b.dataset.tab===id));for(const k in pane)pane[k].hidden=k!==id;refresh()};
 const warn=$('v2-warning');if(warn)panes.append(warn);

 // ---------- 建物 ----------
 // 建物の画像を使う作品だけ、読み込み欄と建物まわりの欄を「見本」の左のタブに出す
 const building=S.pane('project').querySelector('input[data-building]')?.closest('.v2-block');
 if(building)addTab('building','建物',building,...[...S.pane('project').children].filter(b=>b!==building&&/^(読み取り方|出力サイズ|建物の登録)/.test(b.querySelector('h3')?.textContent.trim()||'')));

 // ---------- 見本・色 ----------
 const presetBlocks=[...S.pane('presets').children],isTheme=b=>/^配色/.test(b.querySelector('h3')?.textContent||'');
 for(const b of S.pane('presets').querySelectorAll('button'))if(/^初期値に戻す/.test(b.textContent))b.hidden=true;// 誤って押さないよう、メニューの中へ
 addTab('looks','見本',...presetBlocks.filter(b=>!isTheme(b)));
 addTab('set',phone?'調整':'設定');
 addTab('color','色',...presetBlocks.filter(isTheme));
 if(phone)addTab('save','保存');else addTab('files','素材',S.pane('project'));
 if(!phone)S.pane('project').hidden=false;

 // ---------- 設定の行 ----------
 const rows=[],folds=[];let gesture=0;
 const whole=new Set;// キーのある項目で「全体」を選んでいるもの
 function commit(p,v,tag){
  v=clamp(+(soft(p)[0]+Math.round((v-soft(p)[0])/p.step)*p.step).toFixed(6),...soft(p));
  if(kf.isAnimated(p.id)&&whole.has(p.id)){
   const d=v-kf.value(p.id,transport.frame);if(!d||busy())return;
   if(transport.playing)transport.stop();
   kf.update(doc=>({tracks:{...doc.tracks,[p.id]:doc.tracks[p.id].map(k=>({...k,value:clamp(+(k.value+d).toFixed(6),p.min,p.max)}))}}),tag);
  }else edit({[p.id]:v},tag);
 }
 // つまみに触れた所からの移動量で変える。タップだけでは変わらず、縦に動かすとスクロールになる
 function slider(p){
  const f=h('i'),k=h('b'),el=h('div',{class:'tc-slider',role:'slider',tabIndex:0,'aria-label':p.label,'aria-valuemin':soft(p)[0],'aria-valuemax':soft(p)[1]},h('div',{},f,k));let d=null;
  el.addEventListener('pointerdown',e=>{if(e.button||locked(p.id))return;d={x:e.clientX,v:kf.value(p.id,transport.frame),w:el.firstChild.clientWidth,on:false,tag:`tc-${p.id}#${++gesture}`}});
  el.addEventListener('pointermove',e=>{if(!d)return;const dx=e.clientX-d.x;if(!d.on){if(Math.abs(dx)<6)return;d.on=true;d.x=e.clientX;el.setPointerCapture(e.pointerId);panel.classList.add('tc-drag');el.closest('.tc-row').classList.add('now');return}commit(p,d.v+dx/d.w*(soft(p)[1]-soft(p)[0]),d.tag)});
  const up=()=>{d=null;panel.classList.remove('tc-drag');el.closest('.tc-row')?.classList.remove('now')};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('keydown',e=>{const s={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(s&&!locked(p.id)){e.preventDefault();commit(p,kf.value(p.id,transport.frame)+s*p.step,`tc-${p.id}#key`)}});
  return {el,update(v){const x=clamp((v-soft(p)[0])/(soft(p)[1]-soft(p)[0]),0,1)*100;f.style.width=k.style.left=x+'%';el.setAttribute('aria-valuenow',v)}};
 }
 const locked=id=>phone&&kf.isAnimated(id);
 function makeRow(src){
  const p=kf.map.get(src.dataset.param),s=(p.type==='number'||p.type==='int')?slider(p):null;
  const key=p.static||phone?null:btn(`${p.label}のキー`,()=>{if(busy())return;transport.stop();S.editing.toggleKey(p.id);strip.hidden=false;layout()},'tc-key',h('i'));
  const seg=s&&key?h('div',{class:'tc-seg',hidden:true},h('button',{text:'ここだけ',onclick(){whole.delete(p.id);refresh()}}),h('button',{text:'全体を上げ下げ',onclick(){whole.add(p.id);refresh()}})):null;
  const lock=phone?h('small',{class:'tc-lock',text:'動きつき（PC・タブレットで変更）',hidden:true}):null;
  const el=h('div',{class:'tc-row tc-row-'+p.type},h('div',{class:'tc-line'},h('span',{class:'tc-name',text:p.label}),src.querySelector('.v2-value'),key),lock,s?.el,seg);
  const r={p,src,el,s,key,seg,lock,extra:p.extra||null};if(r.extra)el.append(r.extra);rows.push(r);return r;
 }
 const isColor=p=>p.type==='color'||p.type==='colors',colorBox=h('div',{class:'tc-colors'});pane.color.append(colorBox);
 const top=h('div'),rest=h('div');
 if(phone){pane.set.append(top);const b=h('button',{class:'tc-group','aria-expanded':'false',text:'くわしく（残りの設定）',onclick(){rest.hidden=!rest.hidden;b.setAttribute('aria-expanded',String(!rest.hidden))}});rest.hidden=true;pane.set.append(b,rest)}
 for(const head of document.querySelectorAll('#controls .v2-group')){
  const body=h('div',{class:'tc-group-body',hidden:true}),title=h('button',{class:'tc-group','aria-expanded':'false',text:head.textContent}),fold={title,body,head,items:[]};
  title.onclick=()=>{const open=body.hidden;if(!phone)for(const f of folds)set(f,false);set(fold,open);if(open&&!phone)title.scrollIntoView({block:'start'})};
  for(const c of [...head.nextElementSibling.children]){
   if(c.dataset.param){
    const p=kf.map.get(c.dataset.param),r=makeRow(c);
    if(isColor(p))colorBox.append(r.el);else if(phone&&main.includes(p.id))top.append(r.el);else{body.append(r.el);fold.items.push(r)}
   }else if(!rows.some(r=>r.extra===c)){body.append(c);fold.items.push({el:c,free:true})}
  }
  if(fold.items.length){(phone?rest:pane.set).append(title,body);folds.push(fold)}
 }
 function set(f,on){f.body.hidden=!on;f.title.setAttribute('aria-expanded',String(on))}
 if(phone)top.append(...main.map(id=>rows.find(r=>r.p.id===id)?.el).filter(Boolean));else if(folds[0])set(folds.find(f=>f.items.some(i=>i.p&&main.includes(i.p.id)))||folds[0],true);

 // ---------- キーフレームの帯（タブレット） ----------
 const lanes=new Map,playline=h('div',{class:'tc-playline'}),laneBox=h('div',{class:'tc-lanes'}),empty=h('p',{class:'tc-empty',text:'設定の右の ◇ を押すと、今の時刻にキーを打てます。時刻を動かして値を変えると、次のキーが付きます。'});
 strip.append(empty,laneBox);
 const pos=f=>f/Math.max(1,kf.duration-1);
 function lane(id){
  const track=h('div',{class:'tc-track'}),el=h('div',{class:'tc-lane'},h('button',{class:'tc-lane-name',text:kf.map.get(id).label,onclick:()=>reveal(id)}),track);let list=null,dur=0;
  function update(){
   if(list!==kf.keys(id)||dur!==kf.duration){list=kf.keys(id);dur=kf.duration;track.replaceChildren(...list.map(k=>dot(id,k,track)))}
   for(const [i,k] of list.entries())track.children[i]?.classList.toggle('on',k.frame===transport.frame);
  }
  return {el,update};
 }
 function dot(id,k,track){
  const b=h('button',{class:'tc-dot'+(k.ease==='linear'?'':' soft'),'aria-label':`${kf.map.get(id).label} ${sec(k.frame)}秒のキー`},h('i'));b.style.left=pos(k.frame)*100+'%';let d=null,dragged=-1e9;
  b.addEventListener('pointerdown',e=>{if(e.button||busy())return;b.setPointerCapture(e.pointerId);d={x:e.clientX,f:k.frame,on:false}});
  b.addEventListener('pointermove',e=>{
   if(!d)return;const dx=e.clientX-d.x;if(!d.on&&Math.abs(dx)<8)return;d.on=true;transport.stop();
   const w=track.clientWidth,near=8/w*(kf.duration-1);let f=k.frame+Math.round(dx/w*(kf.duration-1));if(Math.abs(f-transport.frame)<near)f=transport.frame;
   d.f=k.frame+kf.clampDelta([[id,k.frame]],f-k.frame);b.style.left=pos(d.f)*100+'%';b.dataset.time=sec(d.f)+'秒';
  });
  b.addEventListener('pointerup',()=>{const x=d;d=null;if(!x)return;delete b.dataset.time;if(x.on){if(x.f!==k.frame)kf.moveKeys([[id,k.frame]],x.f-k.frame);else b.style.left=pos(k.frame)*100+'%';dragged=performance.now()}});
  b.addEventListener('pointercancel',()=>{d=null;delete b.dataset.time;b.style.left=pos(k.frame)*100+'%'});
  // メニューは指を離した後のclickで開く。pointerupで開くと、同じタップが下に出た項目を押してしまう
  b.addEventListener('click',()=>{if(!busy()&&performance.now()-dragged>400)keyMenu(id,k.frame,b)});
  return b;
 }
 function keyMenu(id,f,b){
  transport.stop();void S.seek(f);const p=kf.map.get(id),r=b.getBoundingClientRect(),k=kf.keyAt(id,f),nudge=d=>()=>{const n=kf.moveKeys([[id,f]],d);if(n)void S.seek(f+n)};
  openMenu([{label:`${p.label}：${sec(f)}秒`},{label:'1コマ前へ',disabled:f<=0,run:nudge(-1)},{label:'1コマ後ろへ',disabled:f>=kf.duration-1,run:nudge(1)},...(isHold(p)?[]:['-',{label:'次のキーまでの変化'},...Object.entries(EASES).map(([e,x])=>({label:x.label,checked:k?.ease===e,run:()=>kf.setEase([[id,f]],e)}))]),'-',{label:'このキーを削除',run:()=>kf.removeKeys([[id,f]])},{label:'この項目の動きをすべて消す',run:()=>void S.editing.toggle(id)}],r.left-90,r.top,b);
 }
 function reveal(id){const r=rows.find(r=>r.p.id===id);if(!r)return;go(isColor(r.p)?'color':'set');const f=folds.find(f=>f.items.includes(r));if(f){for(const x of folds)set(x,x===f)}r.el.scrollIntoView({block:'center'});r.el.classList.add('flash');setTimeout(()=>r.el.classList.remove('flash'),900)}
 laneBox.append(playline);

 // ---------- 再生位置 ----------
 {let on=false;const at=e=>{const r=scrub.firstChild.getBoundingClientRect();void S.seek(Math.round(clamp((e.clientX-r.left)/r.width,0,1)*(kf.duration-1)))};
 scrub.addEventListener('pointerdown',e=>{if(busy())return;on=true;scrub.setPointerCapture(e.pointerId);at(e)});scrub.addEventListener('pointermove',e=>{if(on)at(e)});const up=()=>{on=false};scrub.addEventListener('pointerup',up);scrub.addEventListener('pointercancel',up)}

 // ---------- 映像の大きさ ----------
 // 拡大は見え方だけ。書き出す映像は変わらない
 let zoom=1,pan=[0,0],full=false,turn=false,drag=null;
 const ratio=()=>S.width/S.height||16/9;
 const fitted=()=>{const w=view.clientWidth,hh=view.clientHeight,r=ratio();return turn?[Math.min(hh,w*r),w,hh]:[Math.min(w,hh*r),w,hh]};
 function zoomIn(){const [fw,w,hh]=fitted(),r=ratio();return Math.max(2,turn?1:Math.min(4,hh/(fw/r)))}
 function layout(){
  const [fw,w,hh]=fitted(),r=ratio(),pw=fw*zoom,ph=pw/r,sx=turn?ph:pw,sy=turn?pw:ph,mx=Math.max(0,(sx-w)/2),my=Math.max(0,(sy-hh)/2);
  pan=[clamp(pan[0],-mx,mx),clamp(pan[1],-my,my)];preview.style.width=pw+'px';preview.style.transform=`translate(${pan[0]}px,${pan[1]}px)${turn?' rotate(90deg)':''}`;
  zoomBtn.setAttribute('aria-pressed',String(zoom>1));view.classList.toggle('zoomed',zoom>1||turn);
 }
 new ResizeObserver(layout).observe(view);
 const grab=()=>zoom>1||turn||full||phone&&keyed().length>0;
 stage.addEventListener('pointerdown',e=>{if(!grab()||e.target.closest('.tc-over'))return;e.stopPropagation();e.preventDefault();drag={x:e.clientX,y:e.clientY,p:[...pan],id:e.pointerId}},true);
 stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;e.stopPropagation();pan=[drag.p[0]+e.clientX-drag.x,drag.p[1]+e.clientY-drag.y];layout()},true);
 for(const t of ['pointerup','pointercancel'])stage.addEventListener(t,e=>{if(drag?.id===e.pointerId){e.stopPropagation();drag=null}},true);
 const over=h('div',{class:'tc-over'},btn('再生／停止',()=>transport.toggle(),'tc-play',icon(I.play)),btn('向きを変える',()=>{turn=!turn;pan=[0,0];layout()},'tc-tool',icon(I.turn,'向き')),btn('全画面を閉じる',()=>setFull(false),'tc-tool',icon(I.close,'閉じる')));view.append(over);
 let overTimer=0;const showOver=()=>{over.classList.add('on');clearTimeout(overTimer);overTimer=setTimeout(()=>over.classList.remove('on'),3000)};
 view.addEventListener('pointerdown',()=>{if(full)showOver()},true);
 // iPhoneは映像以外を全画面にできないため、操作部品を隠す表示で代用する
 async function setFull(on){
  full=on;turn=on&&innerHeight>innerWidth&&ratio()>1;zoom=1;pan=[0,0];document.body.classList.toggle('tc-full',on);if(on)showOver();
  try{if(on)await document.documentElement.requestFullscreen?.();else if(document.fullscreenElement)await document.exitFullscreen()}catch{}
  layout();
 }
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&full)void setFull(false)});

 // ---------- 保存・書き出し ----------
 // 1周の長さが決まっている作品では、長さが1周と違う時に知らせる
 const setLength=async n=>{await S.editing.setDuration(n);setTimeout(()=>{if(!$('v2-loop').hidden)S.toast(`この作品は${(loopFrames()/FPS).toFixed(1)}秒で1周します。${n>loopFrames()?'続きはくり返しになります':'途中までの長さになります'}`)},120)};
 const chipSets=[],makeChips=(list,done)=>{const c=h('div',{class:'tc-chips'},...list.map(s=>h('button',{text:s+'秒','data-sec':s,async onclick(){if(busy())return;await setLength(s*FPS);done?.()}})));chipSets.push(c);return c};
 const status=h('p',{class:'tc-note',role:'status'}),lengthNow=h('b'),chips=makeChips([3,5,10,15,30]);
 // 再生バーの秒数を押した時：全体の長さと、今の再生位置を数字で決める
 const field=(label,min,max,run)=>{
  const input=h('input',{type:'text',inputMode:'decimal',autocomplete:'off','aria-label':label}),note=h('p',{class:'tc-alert',role:'alert',hidden:true});
  const apply=async()=>{const t=input.value.normalize('NFKC').replace(/秒|s/gi,'').replace(',','.').trim(),v=Number(t);if(!t||!Number.isFinite(v)||v<min||v>max()){note.textContent=`${min}〜${+max().toFixed(1)}秒の数字を入れてください。`;note.hidden=false;return}note.hidden=true;input.blur();await run(Math.round(v*FPS))};
  const step=d=>()=>{const v=Number(input.value.normalize('NFKC').replace(/[^\d.]/g,''))||0;input.value=clamp(+(v+d).toFixed(2),min,max());note.hidden=true};
  input.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&!e.isComposing)void apply()});input.addEventListener('focus',()=>input.select());
  return {input,note,el:h('div',{},h('div',{class:'tc-time'},btn(label+'を0.5秒短く',step(-.5),'','−'),input,h('span',{text:'秒'}),btn(label+'を0.5秒長く',step(.5),'','＋'),btn(label+'を決定',apply,'tc-main','決定')),note)};
 };
 const lenField=field('長さ',.1,()=>600,async n=>{await setLength(n);if(kf.duration===n)closeSheet()}),posField=field('再生位置',0,()=>(kf.duration-1)/FPS,async n=>{await S.seek(Math.min(n,kf.duration-1));closeSheet()});
 const timeBox=h('div',{class:'tc-save'},h('h3',{text:'全体の長さ'}),makeChips([3,5,10,15,30],()=>closeSheet()),lenField.el,h('h3',{text:'再生位置へ移動'}),posField.el);
 function openTime(){if(busy())return;transport.stop();for(const [f,v] of [[lenField,kf.duration],[posField,transport.frame]]){f.input.value=+(v/FPS).toFixed(2);f.note.hidden=true}openSheet('秒数を決める',timeBox);refresh()}
 const go4=btn('動画（MP4）を書き出す',()=>record(false),'tc-main wide'),loop4=btn('1周ぶんを書き出す',()=>record(true),'wide');
 const saveBox=h('div',{class:'tc-save'},h('h3',{},'長さ ',lengthNow),chips,go4,loop4,h('p',{class:'tc-note',text:'1コマずつ計算して書き出すので、端末が遅くてもコマ落ちしません。終わるまで、画面を消したり別のアプリに切り替えたりしないでください。'}),status,
  h('h3',{text:'そのほか'}),h('div',{class:'tc-two'},btn('今の絵をPNGで保存',()=>$('v2-png').click()),btn('背景なしPNG',()=>$('v2-alpha').click())),
  btn('続きをPCで作る（設定ファイル）',()=>$('save-project').click(),'wide'),h('p',{class:'tc-note',text:'設定とキーフレームだけを保存します。読み込んだ画像・動画・モデルは入らないので、PCでもう一度選んでください。'}));
 const sheet=h('div',{class:'tc-sheet',hidden:true}),sheetBody=h('div',{class:'tc-sheet-body'}),sheetTitle=h('b');sheet.append(h('div',{class:'tc-sheet-card'},h('div',{class:'tc-sheet-head'},sheetTitle,btn('閉じる',()=>closeSheet(),'tc-tool',icon(I.close))),sheetBody));root.append(sheet);
 sheet.addEventListener('click',e=>{if(e.target===sheet&&!sheet.dataset.keep)closeSheet()});
 let onClose=null;
 function openSheet(title,node,{keep=false,close=null}={}){closeSheet();sheetTitle.textContent=title;sheetBody.replaceChildren(node);if(keep)sheet.dataset.keep='1';else delete sheet.dataset.keep;onClose=close;sheet.hidden=false}
 function closeSheet(){if(sheet.hidden)return;sheet.hidden=true;const f=onClose;onClose=null;f?.()}
 if(phone)pane.save.append(saveBox);
 const openSave=()=>{if(phone)go('save');else openSheet('書き出し',saveBox);refresh()};
 const project=S.pane('project'),openFiles=()=>{if(!phone){go('files');return}project.hidden=false;openSheet('素材・プロジェクト',project)};

 // 書き出し中の表示。残り時間は、実際に進んだ速さから出す
 const jobText=h('b'),jobRest=h('span'),jobFill=h('i'),job=h('div',{class:'tc-job',hidden:true},h('div',{class:'tc-job-card'},jobText,h('div',{class:'tc-meter'},jobFill),jobRest,h('p',{class:'tc-note',text:'この画面を開いたままお待ちください。'}),btn('止めて、ここまでを保存',()=>{stopped=true;$('af-record').click()},'wide')));root.append(job);
 let running=null,stopped=false,wake=null,lastJob='';
 async function record(loop){
  if(busy())return;if($('af-record').disabled){status.textContent=$('af-codec').textContent.includes('確認中')?'書き出しの準備中です。少し待ってからもう一度押してください。':'この端末のブラウザでは、この大きさのMP4を書き出せません。'+($('af-status').textContent||'');return}
  closeSheet();transport.stop();stopped=false;const total=loop?loopFrames():kf.range[1]-kf.range[0];
  (loop?$('v2-loop'):$('af-record')).click();if(!S.studio.active()){status.textContent=$('af-status').textContent||'書き出しを開始できませんでした。';return}
  running={total,t0:performance.now(),done:0,moved:performance.now()};job.hidden=false;try{wake=await navigator.wakeLock?.request('screen')}catch{}
  tickJob();
 }
 const loopFrames=()=>{const m=/([\d.]+)秒/.exec($('v2-loop').textContent);return m?Math.round(m[1]*FPS):kf.duration};
 function tickJob(){
  if(!running)return;const t=performance.now(),done=Math.round(parseFloat($('af-time').textContent)*FPS)||0,s=(t-running.t0)/1000;
  if(done!==running.done){running.done=done;running.moved=t}
  if(!S.studio.active()){lastJob=`${done}コマを${s.toFixed(1)}秒で書き出しました（1コマ ${(s/Math.max(1,done)).toFixed(2)}秒）`;job.hidden=true;running=null;wake?.release().catch(()=>{});wake=null;status.textContent=$('af-status').textContent||'';if(saved){const x=saved;saved=null;showSaved(...x)}return}
  jobText.textContent=`書き出し中　${done} / ${running.total}コマ`;jobFill.style.width=clamp(done/running.total*100,0,100)+'%';
  const left=done>5?(running.total-done)*s/done:0;jobRest.textContent=t-running.moved>20000?'20秒以上進んでいません。止まっている場合は、下のボタンで止めてください。':left?`残り およそ${left<60?Math.ceil(left)+'秒':Math.ceil(left/60)+'分'}`:'残り時間を計算しています…';
  setTimeout(tickJob,200);
 }
 let saved=null;
 onSaved=(b,name)=>{if(running)saved=[b,name];else showSaved(b,name)};
 function showSaved(blob,name){
  const video=/^video/.test(blob.type),image=/^image/.test(blob.type),file=new File([blob],name,{type:blob.type}),url=makeURL.call(URL,blob),share=(()=>{try{return !!navigator.canShare?.({files:[file]})}catch{return false}})(),note=h('p',{class:'tc-note',role:'status'});
  const a=h('a',{href:url,download:name,class:'tc-link'+(share?'':' tc-main'),'data-direct':'1',text:'ファイルに保存'});
  const box=h('div',{class:'tc-save'},video?h('video',{src:url,controls:true,playsInline:true,muted:true,loop:true}):image?h('img',{src:url,alt:'保存する画像'}):null,h('p',{text:`${(blob.size/1e6).toFixed(1)}MB${video&&lastJob?'　'+lastJob:''}`}),video&&stopped?h('p',{class:'tc-alert',text:'途中で止めたため、最後まで入っていません。'}):null,
   share?btn('写真に保存・共有',async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')note.textContent='共有できませんでした。「ファイルに保存」を使ってください。'}},'tc-main wide'):null,a,note);
  openSheet(video?'動画ができました':image?'画像ができました':'保存',box,{keep:true,close:()=>setTimeout(()=>URL.revokeObjectURL(url),30000)});
 }

 // ---------- メニュー ----------
 function menu(){return [
  ...(phone?[{label:'やり直す',disabled:!kf.canRedo(),run:()=>kf.redo()},{label:'素材・プロジェクトを開く',run:openFiles}]:[]),
  {label:'最初から再生',run:()=>S.restart()},{label:'くり返し再生',checked:transport.loop,run(){transport.loop=!transport.loop}},'-',
  {label:'初期値に戻す',run:()=>{const b=[...document.querySelectorAll('#tc .v2-block button,.v2-fx-head button')].find(b=>/^(初期値に戻す|リセット)/.test(b.textContent));b?.click()}},'-',
  {label:'この端末での動き',run:report},{label:phone?'タブレット用の画面で開く':'スマホ用の画面で開く',run:()=>swap(phone?'tablet':'phone')},{label:'PC用の画面で開く',run:()=>swap(null)}]}
 function swap(to){const u=new URL(location.href);to?u.searchParams.set('ui',to):u.searchParams.delete('ui');location.href=u.href}
 // 実機で試した時に、速さを読み取れるようにする
 let speed=null,meter=null;
 function measure(){if(!transport.playing){meter=null;return}const t=performance.now(),f=transport.frame;if(!meter||f<meter.f){meter={t,f};return}if(t-meter.t>1500){speed=(f-meter.f)/((t-meter.t)/1000*FPS);meter={t,f}}}
 setInterval(measure,250);
 function report(){openSheet('この端末での動き',h('div',{class:'tc-save'},h('p',{text:speed===null?'再生の速さ：まだ測っていません。3秒ほど再生してから開いてください。':`再生の速さ：本来の${Math.min(100,Math.round(speed*100))}%（100%なら、なめらかに再生できています）`}),h('p',{text:`MP4の書き出し：${$('af-codec').textContent}`}),h('p',{text:lastJob||'書き出しの時間：まだ書き出していません'}),h('p',{text:`映像の大きさ：${S.width}×${S.height}　画面：${innerWidth}×${innerHeight}`})))}

 // ---------- 全作品の速さの自動測定（studio/check/ から開かれた時だけ） ----------
 async function bench(B){
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),text=h('span');root.append(h('div',{class:'tc-resume'},text,btn('中断',()=>B.quit(),'tc-main')));
  const say=t=>{text.textContent=`${B.index+1} / ${B.total}　${t}`};say('準備中…');
  try{wake=await navigator.wakeLock?.request('screen')}catch{}
  await sleep(1500);
  for(let again=0;;again++){
   while(document.hidden)await sleep(300);
   if(S.failed)return B.finish({fail:'描画エラー'});
   say('測定中…');S.restart();
   for(let i=0;i<100&&!(transport.playing&&!transport.busy&&transport.frame>1);i++)await sleep(100);
   await sleep(800);
   // 先頭へ戻る時の計算し直しは数えず、進んだコマ数だけを実時間と比べる
   let f=transport.frame,t=performance.now(),frames=0,ms=0,hid=false;const parts=[];
   for(let i=0;i<50;i++){await sleep(100);const g=transport.frame,n=performance.now();if(document.hidden)hid=true;if(g>=f){frames+=g-f;ms+=n-t;if(ms-(parts.at(-1)?.ms||0)>1000)parts.push({ms,frames})}f=g;t=n}
   if(hid&&again<5)continue;
   if(S.failed)return B.finish({fail:'描画エラー'});
   if(!ms||!frames)return B.finish({fail:'再生が進まない'});
   const pct=x=>Math.min(100,Math.round(x*100)),avg=pct(frames/(ms/1000*FPS)),low=pct(Math.min(...parts.map((p,i)=>(p.frames-(parts[i-1]?.frames||0))/((p.ms-(parts[i-1]?.ms||0))/1000*FPS)),avg/100));
   return B.finish({avg,low});
  }
 }

 // ---------- 表示の更新 ----------
 let queued=false;const refresh=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;draw()})};
 let lastFrame=-1,lastPlay=null;
 function draw(){
  const f=transport.frame,v=kf.values(f),live=f!==lastFrame;lastFrame=f;
  undo.disabled=!kf.canUndo();redo.disabled=!kf.canRedo();redo.hidden=phone;
  const x=pos(f)*100+'%';fill.style.width=knob.style.left=x;clock.textContent=`${sec(f)} / ${sec(kf.duration)}秒`;clock.setAttribute('aria-label',`再生位置${sec(f)}秒、長さ${sec(kf.duration)}秒。押すと変更`);playline.style.setProperty('--at',pos(f));
  if(lastPlay!==transport.playing){lastPlay=transport.playing;for(const b of root.querySelectorAll('.tc-play path'))b.setAttribute('d',lastPlay?I.stop:I.play)}
  for(const r of rows){
   r.el.hidden=r.src.hidden;if(r.el.hidden)continue;const on=kf.isAnimated(r.p.id);r.s?.update(v[r.p.id]);
   r.key?.setAttribute('aria-pressed',String(!!kf.keyAt(r.p.id,f)));r.key?.classList.toggle('has',on);r.el.classList.toggle('off',r.src.classList.contains('off'));
   if(r.seg){r.seg.hidden=!on;r.seg.children[0].setAttribute('aria-pressed',String(!whole.has(r.p.id)));r.seg.children[1].setAttribute('aria-pressed',String(whole.has(r.p.id)))}
   if(r.lock){r.lock.hidden=!on;r.el.classList.toggle('locked',on)}
  }
  for(const g of folds)g.title.hidden=g.head.hidden||g.items.every(i=>i.el.hidden);
  if(!phone&&!strip.hidden){
   const ids=keyed().filter(id=>!kf.map.get(id).static);let changed=false;
   for(const [id,l] of lanes)if(!ids.includes(id)){l.el.remove();lanes.delete(id);changed=true}
   for(const id of ids)if(!lanes.has(id)){const l=lane(id);lanes.set(id,l);laneBox.append(l.el);changed=true}
   for(const l of lanes.values())l.update();empty.hidden=ids.length>0;playline.hidden=!ids.length;
  }
  if(moveBtn){moveBtn.setAttribute('aria-pressed',String(!strip.hidden));moveBtn.classList.toggle('has',keyed().length>0)}
  lengthNow.textContent=sec(kf.duration)+'秒';for(const c of chipSets.flatMap(x=>[...x.children]))c.setAttribute('aria-pressed',String(c.dataset.sec*FPS===kf.duration));
  loop4.hidden=$('v2-loop').hidden;loop4.textContent=$('v2-loop').textContent.replace('をMP4で書き出す','を書き出す');
 }
 kf.on(refresh);let seen='';
 (function loop(){const s=transport.frame+'|'+transport.playing+'|'+S.width+'x'+S.height;if(s!==seen){if(!seen.endsWith(S.width+'x'+S.height))layout();seen=s;draw()}requestAnimationFrame(loop)})();
 // 表示・非表示はPC版の行が決める。その更新のあとに合わせる
 new MutationObserver(refresh).observe($('controls'),{subtree:true,attributes:true,attributeFilter:['hidden','class']});

 // ---------- 開いた時 ----------
 const recover=!window.__bench&&[...S.pane('project').querySelectorAll('button')].find(b=>b.textContent==='前回の作業を復元');
 if(recover&&!recover.hidden){const n=h('div',{class:'tc-resume'},h('span',{text:'前回の続きがあります'}),btn('続きから',()=>{recover.click();n.remove()},'tc-main'),btn('閉じる',()=>n.remove(),'tc-tool',icon(I.close)));root.append(n);setTimeout(()=>n.remove(),12000)}
 if(window.__bench)void bench(window.__bench);
 go(phone?'looks':'set');layout();document.documentElement.classList.remove('tc-wait');
}
