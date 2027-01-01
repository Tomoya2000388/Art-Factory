// 画面と操作。検査は engine.worker.js（別の場所で動く）、判定とCSVは model.js、ZIPは zip.js、小さな枠の並びは wall.js。
// ファイル名・場所・結果は、この画面のメモリにだけ置く。ブラウザに残すのは「動画の決まり」だけ
import {h,fill,btn,icon,svg,X_MARK,LEFT,RIGHT,toast,banner,dialog,whenReleased,typing,shortcuts,narrow,storage,deliver} from '../../../Shared/support-kit/ui.js?v=2';
import * as M from './model.js?v=1';
import {take,dropped,picked,makeItem,resetNumbers} from './intake.js?v=1';
import {stored} from './zip.js?v=1';
import {makePool} from './pool.js?v=1';
import {makeWall} from './wall.js?v=2';
import {OFFLINE} from './spawn.js?v=1';
const $=id=>document.getElementById(id),OFFLINE_FILE='VideoInspector_Offline.html';
const MARK={ok:'m5 12 5 5L20 6',ng:'M5 5l14 14M19 5 5 19',unknown:'M8 8.5a4 4 0 1 1 5.6 3.7c-1.1.6-1.6 1.2-1.6 2.8M12 19.5v.5',wait:'M5 9V5h4M15 5h4v4M19 15v4h-4M9 19H5v-4'};
const touch=matchMedia('(pointer:coarse)').matches,IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),FOLDER='webkitdirectory' in HTMLInputElement.prototype,BACK=touch?'上の矢印で戻せます':'Ctrl+Z で戻せます';
const badge=s=>h('span',{className:'st '+s},svg(MARK[s]),h('em',{style:{fontStyle:'normal'}},M.STATUS[s]));

/* ---------- 状態 ---------- */
let items=[],sources=[],rules=M.cleanRules(null),version=1,expect=null,sel=null,tab='all',find='',why='',sort={key:'no',up:true},page='',reading='',spent=0,began=0,saved=true;
const store=storage('artfactory:p0003:rules:v1');try{const d=JSON.parse(store.load().text);if(d)rules=M.cleanRules(d)}catch{}
const judged=i=>i.v===version&&i.j?i.j:(i.v=version,i.j=M.judge(i,rules)),statusOf=i=>i.state==='done'?judged(i).status:'wait',cur=()=>items.find(i=>i.id===sel)||null,sourceOf=i=>sources.find(s=>s.id===i.source);
let undo=[],redo=[],last={items,sources,rules,expect};
const snap=()=>({items,sources,rules,expect});
function commit(){undo.push(last);if(undo.length>60)undo.shift();redo=[];last=snap();render()}
function restore(s){const r=s.rules!==rules;last=s;({items,sources,rules,expect}=s);if(r){version++;keepRules()}if(!cur())sel=null;render()}
const doUndo=()=>{if(undo.length){redo.push(last);restore(undo.pop())}},doRedo=()=>{if(redo.length){undo.push(last);restore(redo.pop())}};
const keepRules=()=>{store.save(JSON.stringify(rules),true)};
function setRules(p){const next={...rules,...p};if(JSON.stringify(next)===JSON.stringify(rules))return;rules=next;version++;keepRules();commit()}

/* ---------- 検査 ---------- */
const pool=makePool({size:matchMedia('(pointer:coarse)').matches?1:2,
 next(noDeflate,peek){const i=items.find(i=>i.state==='wait'&&!(noDeflate&&i.entry?.method===8));if(i&&!peek)i.state='busy';return i||null},
 done(i,r){i.meta=r.meta||null;i.trouble=r.trouble||null;i.j=null;i.state='done';saved=false;soon()},
 idle(){clock();const n=tally();render();toast(`検査が終わりました。合格 ${n.ok} ・ 規格外 ${n.ng} ・ 判定不能 ${n.unknown}`)}});
function clock(){if(began)spent+=performance.now()-began;began=0}
function run(){if(!items.some(i=>i.state==='wait'))return;if(!pool.on){if(items.every(i=>i.state==='wait'))spent=0;began=performance.now();pool.start()}render()}
function stop(){for(const i of pool.stop())i.state='wait';clock();render()}
const tally=(l=items)=>{const n={all:l.length,ok:0,ng:0,unknown:0,wait:0};for(const i of l)n[statusOf(i)]++;return n};
let late=0;const soon=()=>{late||=setTimeout(()=>{late=0;render()},120)};

/* ---------- 入れる・外す ---------- */
const choose=(o,f)=>{const i=h('input',{type:'file',...o});if(o.folder)i.webkitdirectory=true;i.hidden=true;i.onchange=()=>{i.remove();if(i.files.length)f(i.files)};i.oncancel=()=>i.remove();document.body.append(i);i.click()};
const askFiles=()=>choose({multiple:true},f=>add([['file','選んだファイル',picked(f)]])),askFolder=()=>choose({multiple:true,folder:true},f=>{const l=picked(f);add([['folder',l[0][1].split('/')[0]||'フォルダ',l]])});
async function add(groups){
 if(reading)return;reading='ファイルを数えています';render();const say=t=>{reading=t;render()},ns=[],ni=[];
 try{for(const [k,n,l] of groups){const r=await take(k,n,l,say);ns.push(...r.sources);ni.push(...r.items)}}catch(e){console.warn(e);banner('ファイルを読み込めませんでした。もう一度入れてください。',['閉じる',()=>$('banner').hidden=true])}
 reading='';closeList();if(!ns.length){render();return}
 sources=[...sources,...ns];items=[...items,...ni];commit();const bad=ns.filter(s=>s.error).length,out=ns.reduce((a,s)=>a+s.skipped.length,0);
 toast(bad?`開けないZIPが ${bad} 個あります`:`${ni.length} 本を入れました`+(out?`（管理用ファイル ${out} 件は数えません）`:''));
}
function removeItem(i=cur()){if(!i)return;const l=shown(),k=l.indexOf(i);if(i.state==='busy'){toast('検査中です。停止してから外してください');return}items=items.filter(x=>x!==i);const n=l.filter(x=>x!==i);sel=n[Math.min(k,n.length-1)]?.id??null;commit();toast(`一覧から外しました。${BACK}（元のファイルは消えません）`)}
function removeSource(s){if(items.some(i=>i.source===s.id&&i.state==='busy')){toast('検査中です。停止してから外してください');return}items=items.filter(i=>i.source!==s.id);sources=sources.filter(x=>x!==s);if(!cur())sel=null;commit();toast('一覧から外しました。'+BACK)}
function clearAll(){dialog('全部消しますか？',h('p',{},'一覧と検査の結果を、この画面から消します。元に戻せません。元の動画と、書き出したCSVは消えません。'),h('div',{className:'row'},btn('全部消す',()=>{pool.close();items=[];sources=[];sel=null;expect=null;undo=[];redo=[];last=snap();spent=began=0;saved=true;resetNumbers();find=why='';tab='all';$('dlg').close();render()},{className:'btn solid'}),btn('やめる',()=>$('dlg').close())))}
function again(i){if(i.state==='busy')return;const n={...i,meta:null,trouble:i.entry?.trouble||null,state:i.entry?.trouble?'done':'wait',j:null};items=items.map(x=>x===i?n:x);commit();run()}
function swap(i){choose({},([f])=>{const n={...makeItem(i.source,f,f.name),no:i.no};items=items.map(x=>x===i?n:x);sel=n.id;commit();run()})}
addEventListener('beforeunload',e=>{if(!saved&&items.length)e.preventDefault()});
let depth=0;const hasFiles=e=>[...e.dataTransfer?.types||[]].includes('Files');
addEventListener('dragenter',e=>{if(hasFiles(e)){depth++;document.body.classList.add('over')}});addEventListener('dragleave',e=>{if(hasFiles(e)&&--depth<=0){depth=0;document.body.classList.remove('over')}});
addEventListener('dragover',e=>{if(hasFiles(e))e.preventDefault()});
addEventListener('drop',async e=>{if(!hasFiles(e))return;e.preventDefault();depth=0;document.body.classList.remove('over');if(reading)return;const d=await dropped(e.dataTransfer),g=[];if(d.loose.length)g.push(['file','選んだファイル',d.loose]);for(const f of d.folders)g.push(['folder',f.name,f.list]);if(g.length)await add(g);if(d.folders.some(f=>f.bad))banner('フォルダの一部を読めませんでした。「フォルダを選ぶ」から入れ直してください。',['閉じる',()=>$('banner').hidden=true])});

/* ---------- 一覧にするもの ---------- */
const TABS=[['all','すべて'],['fix','要対応'],['ok','合格'],['wait','未検査']],KEYS={no:i=>i.no,status:i=>['ng','unknown','wait','ok'].indexOf(statusOf(i)),name:i=>i.path,format:i=>i.meta?.format||'',px:i=>(i.meta?.w||0)*(i.meta?.h||0),sec:i=>i.meta?.sec??-1,fps:i=>i.meta?.fps??-1};
const inTab=(i,t=tab)=>{const s=statusOf(i);return t==='all'||(t==='fix'?s==='ng'||s==='unknown':s===t)},norm=s=>s.normalize('NFKC').toLowerCase();
const shown=()=>{const q=norm(find.trim()),l=items.filter(i=>inTab(i)&&(!q||norm(i.path).includes(q))&&(!why||judged(i).reasons.some(c=>c.code===why))),k=KEYS[sort.key],s=sort.up?1:-1;return sort.key==='no'&&sort.up?l:l.sort((a,b)=>{const x=k(a),y=k(b);return (typeof x==='string'?x.localeCompare(y,'ja',{numeric:true}):x-y)*s||a.no-b.no})};
const pxText=i=>i.meta?.w?`${i.meta.w}×${i.meta.h}`:i.meta?.codedW?`${i.meta.codedW}×${i.meta.codedH}`:'—';

/* ---------- 画面 ---------- */
const phone=narrow(()=>{page='';$('list').classList.remove('open');$('shade').hidden=true;render()});
const wall=makeWall($('wall'),{pick:id=>pick(id),hover:id=>{const i=items.find(i=>i.id===id);$('tip').textContent=i?`${i.path}　${M.STATUS[statusOf(i)]}　${pxText(i)}`:'1つの枠が1本の動画です。実際の縦横の形で並びます'}});
$('tip').textContent='1つの枠が1本の動画です。実際の縦横の形で並びます';
function pick(id,scroll=true){sel=id===sel&&!phone()?null:id;page=sel&&phone()?'detail':'';render();if(scroll&&sel)reveal()}
const openList=()=>{if(phone()){page=page==='list'?'':'list';sel=null;render();return}$('list').classList.add('open');$('shade').hidden=false},closeList=()=>{if(page==='list')page='';$('list').classList.remove('open');$('shade').hidden=true};
$('b-list').onclick=$('b-title').onclick=openList;$('shade').onclick=closeList;$('b-undo').onclick=doUndo;$('b-redo').onclick=doRedo;$('b-export').onclick=exportBox;
if(OFFLINE){const a=document.querySelector('.home');a.removeAttribute('href')}
const folderBtn=o=>FOLDER?btn('フォルダを選ぶ',askFolder,o):null,iosNote=()=>IOS?h('p',{className:'soft'},'「ファイルを選択」から選んでください。「写真」から選ぶと、選ぶ時に動画が変換されて、元と違う結果になることがあります。'):null;
fill($('empty'),h('h2',{},'集まった動画が、決まりどおりか一度に確かめる'),h('p',{},`動画${FOLDER?'・フォルダ':''}・ZIPを${touch?'選んで':'ここに入れて'}ください。形式・解像度・長さなどを読み取り、直してもらう動画を一覧にします。`),
 h('div',{className:'row'},btn('ファイル・ZIPを選ぶ',askFiles,{className:'btn solid'}),folderBtn({})),iosNote(),h('p',{className:'soft'},'動画も名前も結果も、この端末の外には送りません。閉じるとすべて消えます。'),h('p',{className:'soft'},'確かめるのは記録されている情報です。最後まで正しく再生できるかは、確かめません。'));
let listKey=null;
function renderList(){
 const now=[items,sources,expect,reading,phone(),innerWidth<=1180];if(listKey?.every((v,i)=>v===now[i]))return;listKey=now;
 const n=items.length,d=expect==null?0:n-expect;
 fill($('list'),h('div',{className:'head'},h('h2',{},'入れたもの'),!phone()&&innerWidth<=1180?icon(X_MARK,'閉じる',closeList):null),
  h('div',{className:'put'},btn('ファイル・ZIPを選ぶ',askFiles,{className:'btn wide'}),folderBtn({className:'btn wide'})),iosNote(),
  reading?h('p',{role:'status'},reading+'…'):null,
  ...sources.map(s=>{const own=items.filter(i=>i.source===s.id);return h('div',{className:'src'},h('b',{title:s.name},s.name),h('small',{},{file:'ファイル',folder:'フォルダ',zip:'ZIP'}[s.kind]+(s.error?'':`　${own.length}本`)),s.error?h('p',{className:'warn'},s.error+'（中の本数は分かりません）'):null,
   s.skipped.length?btn(`数えないファイル ${s.skipped.length}件`,()=>dialog('数えないファイル',h('p',{className:'soft'},'パソコンが自動で作るファイルなので、動画の本数に入れません。'),h('ul',{},s.skipped.map(([p,w])=>h('li',{},p,h('span',{className:'soft'},'　'+w))))),{className:'text'}):null,Object.assign(icon(X_MARK,s.name+' を外す',()=>removeSource(s)),{className:'btn icon del'}))}),
  h('label',{className:'expect'},'届くはずの本数',h('input',{id:'f-expect',type:'number',min:1,max:99999,inputMode:'numeric',placeholder:'例 120',value:expect??'',onchange:e=>{const v=Math.round(+e.target.value);expect=v>0?Math.min(v,99999):null;commit()}})),
  expect==null?null:h('p',{className:d?'warn':'soft'},d?d<0?`${-d}本 足りません（今 ${n}本）`:`${d}本 多くあります（今 ${n}本）`:`ちょうど ${n}本 あります`),
  h('div',{className:'foot'},items.length||sources.length?btn('全部消す',clearAll,{className:'text'}):null,OFFLINE?h('p',{className:'soft'},'オフライン版'):h('a',{className:'text',href:OFFLINE_FILE,download:OFFLINE_FILE,style:{color:'inherit'}},'ネットなしで使う版を保存')));
}
// 検査中は何度も書きかえるので、ボタンは作り直さず、文字だけを入れかえる（押している途中や、キーで選んでいる途中で消えないように）
const setTab=k=>{tab=k;page='';why='';render();$('scroll').scrollTo(0,0)},tabBtn=(k,f,...kids)=>{const b=h('button',{type:'button',role:'tab',onclick:f},...kids);b.dataset.f=k;return b};
const nums=[[],[]],[tabBtns,cutBtns]=[0,1].map(z=>TABS.map(([k,t],i)=>{const n=nums[z][i]=h('b');return tabBtn(k,()=>setTab(k),z?n:t,z?h('span',{},t):n)}));
const goPage=k=>{page=k;sel=null;render()},pageBtns=[['','結果'],['rules','決まり'],['list','入れたもの']].map(([k,t])=>tabBtn('page-'+k,()=>goPage(k),t));fill($('tabs'),tabBtns,pageBtns);fill($('cuts'),cutBtns);
const line=h('i',{id:'bar-line'}),mainBtn=btn('',()=>pool.on?stop():run()),doneNum=h('span'),doneOf=h('small'),sums=['ok','ng','unknown'].map(()=>h('b'));
fill($('info'),line,mainBtn,h('span',{className:'count'},doneNum,doneOf),h('span',{className:'sum right'},['合格 ','規格外 ','判定不能 '].map((t,i)=>h('span',{},t,sums[i]))));
function renderTop(n){
 $('state').textContent=OFFLINE?'オフライン版　この端末の中だけで検査':'この端末の中だけで検査';$('b-undo').disabled=!undo.length;$('b-redo').disabled=!redo.length;$('b-export').disabled=!items.length;
 const num={all:n.all,fix:n.ng+n.unknown,ok:n.ok,wait:n.wait};
 [tabBtns,cutBtns].forEach((l,z)=>TABS.forEach(([k],i)=>{nums[z][i].textContent=num[k];l[i].className=k==='fix'&&num.fix?'alert':'';l[i].setAttribute('aria-selected',tab===k)}));for(const b of tabBtns)b.hidden=phone();for(const b of pageBtns){b.hidden=!phone();b.setAttribute('aria-selected',b.dataset.f==='page-'+(page==='detail'?'':page))}
 $('b-title').firstChild.textContent=sources.length?sources[0].name+(sources.length>1?` ほか${sources.length-1}`:''):'Video Inspector';
 const done=n.all-n.wait,sec=(spent+(began?performance.now()-began:0))/1000,text=pool.on?'停止':done?`続きから検査（${n.wait}本）`:'検査を始める';
 mainBtn.hidden=!pool.on&&!n.wait;if(mainBtn.textContent!==text)mainBtn.textContent=text;mainBtn.classList.toggle('solid',!pool.on);document.body.classList.toggle('done',mainBtn.hidden);
 line.style.width=(n.all?done/n.all*100:0)+'%';doneNum.textContent=done;doneOf.textContent=` / ${n.all} 本${sec?`　${sec<60?sec.toFixed(1)+'秒':M.secText(Math.round(sec))}`:''}`;['ok','ng','unknown'].forEach((k,i)=>{sums[i].textContent=n[k];sums[i].className=i&&n[k]?'warn':''});
}
// 検索と理由。打っている途中で作り直さないように、最初に1回だけ作る
const search=h('input',{type:'search',placeholder:'ファイル名で探す','aria-label':'ファイル名で探す',oninput:e=>{find=e.target.value;renderTable()}}),reason=h('select',{'aria-label':'理由でしぼる',onchange:e=>{why=e.target.value;renderTable()}});fill($('find'),search,reason);
function renderFind(){const c=new Map;for(const i of items)if(i.state==='done')for(const k of new Set(judged(i).reasons.map(x=>x.code)))c.set(k,(c.get(k)||0)+1);if(why&&!c.has(why))why='';if(document.activeElement!==reason)fill(reason,h('option',{value:''},'理由：すべて'),[...c].sort((a,b)=>b[1]-a[1]).map(([k,n])=>h('option',{value:k},`${M.CODES[k]||k}（${n}）`)));reason.value=why;if(search.value!==find)search.value=find}
const COLS=[['status','判定'],['name','ファイル名'],['format','形式','fmt'],['px','解像度','px'],['sec','長さ','opt'],['fps','fps','opt'],['','理由']];
const th=h('div',{className:'tr th'}),pane=h('div',{style:{position:'relative'}}),box=h('div',{className:'scroll',id:'scroll'},pane);fill($('view'),th,box);let rows=[];
box.addEventListener('scroll',()=>paint(),{passive:true});new ResizeObserver(()=>paint()).observe(box);
const rowH=()=>parseFloat(getComputedStyle($('view')).getPropertyValue('--row'))||40;
function paint(){
 const H=rowH(),a=Math.max(0,Math.floor(box.scrollTop/H)-6),z=Math.min(rows.length,Math.ceil((box.scrollTop+box.clientHeight)/H)+6),focus=box.contains(document.activeElement)?document.activeElement.dataset.id:null;pane.style.height=rows.length*H+'px';
 if(!rows.length){pane.style.height='';fill(pane,h('p',{className:'nothing'},items.length?tab==='fix'&&!find&&!why?tally().wait?'今のところ、直してもらう動画はありません。':'直してもらう動画はありません。':'当てはまる動画がありません。':'ZIPを開けませんでした。左の欄を見てください。'));return}
 fill(pane,rows.slice(a,z).map((i,k)=>{const s=statusOf(i),j=judged(i),dir=i.path.slice(0,-i.name.length),e=h('button',{type:'button',className:'tr',style:{top:(a+k)*H+'px'},onclick:()=>pick(i.id,false)},i.state==='busy'?h('span',{className:'st wait'},svg(MARK.wait),h('em',{style:{fontStyle:'normal'}},'検査中')):badge(s),h('span',{title:i.path},dir?h('span',{className:'dir'},dir):null,i.name),h('span',{className:'fmt'},i.meta?.kind==='video'||i.meta?.kind==='broken'?i.meta.format||'—':'—'),h('span',{className:'px'},pxText(i)),h('span',{className:'opt'},M.secText(i.meta?.sec)),h('span',{className:'opt'},i.meta?.fps??'—'),h('span',{className:'why',title:j.reasons.map(c=>c.text).join('\n')},j.reasons.map(c=>c.text).join(' ／ ')));e.dataset.id=i.id;e.setAttribute('aria-current',i.id===sel);return e}));
 if(focus)pane.querySelector(`[data-id="${focus}"]`)?.focus({preventScroll:true});
}
function renderTable(){rows=shown();fill(th,COLS.map(([k,t,c=''])=>k?h('span',{className:c},(()=>{const b=h('button',{type:'button',onclick:()=>{sort=sort.key===k?sort.up?{key:k,up:false}:{key:'no',up:true}:{key:k,up:true};renderTable()}},t+(sort.key===k?sort.up?' ▲':' ▼':''));if(sort.key===k)b.setAttribute('aria-sort','true');return b})()):h('span',{},t)));paint()}
function reveal(){const k=rows.findIndex(i=>i.id===sel),H=rowH();if(k<0)return;if(k*H<box.scrollTop)box.scrollTop=k*H;else if((k+1)*H>box.scrollTop+box.clientHeight)box.scrollTop=(k+1)*H-box.clientHeight}

/* ---------- 右：決まり／選んだ動画 ---------- */
const toggles=(all,key,extra)=>h('div',{className:'toggles'},all.map(v=>{const on=rules[key].includes(v),b=btn(v,()=>{const l=on?rules[key].filter(x=>x!==v):[...all.filter(x=>rules[key].includes(x)||x===v)];setRules({[key]:l,...extra?.(v,!on)})});b.setAttribute('aria-pressed',on);return b}));
const number=(id,v,f,o={})=>h('input',{id,type:'number',step:'any',min:0,inputMode:'decimal',value:v??'',onchange:e=>{const n=e.target.value===''?null:+e.target.value;f(n!=null&&n>0?n:null)},...o});
function renderRules(){
 const s=rules.size,any=s.mode==='any',fpsText=rules.fps.join(', ');
 const QUICK=[[1920,1080],[3840,2160],[1080,1920],[3840,1080]];
 return [h('div',{className:'head'},h('h2',{},'動画の決まり')),h('p',{className:'soft'},'変えると、検査した動画もすぐ判定し直します。初めの値は例なので、実際の決まりに直してください。'),
  h('h3',{},'中身の形式'),toggles(M.FORMATS,'format',(v,on)=>({ext:on?[...new Set([...rules.ext,M.EXTS[v][0]])]:rules.ext.filter(e=>!M.EXTS[v].includes(e))})),
  h('label',{className:'stack'},'拡張子（空なら、どれでもよい）',h('input',{id:'f-ext',value:rules.ext.join(', '),placeholder:'例 mp4, mov',autocapitalize:'off',spellcheck:false,onchange:e=>setRules({ext:[...new Set(e.target.value.normalize('NFKC').toLowerCase().split(/[\s,、.]+/).filter(x=>/^[^\s/\\]{1,12}$/.test(x)))]})})),
  h('hr'),h('h3',{},'解像度'),h('select',{id:'f-mode','aria-label':'解像度の比べ方',onchange:e=>setRules({size:{...s,mode:e.target.value}})},[['eq','ぴったり同じ'],['max','この大きさ以下'],['min','この大きさ以上'],['any','決めない']].map(([v,t])=>h('option',{value:v,selected:v===s.mode},t))),
  any?null:h('div',{className:'pair'},number('f-w',s.w,v=>setRules({size:{...s,w:Math.min(65536,Math.round(v||s.w))}}),{'aria-label':'幅'}),'×',number('f-h',s.h,v=>setRules({size:{...s,h:Math.min(65536,Math.round(v||s.h))}}),{'aria-label':'高さ'}),'px'),
  any?null:h('div',{className:'toggles four'},QUICK.map(([w,q])=>{const b=btn(`${w}×${q}`,()=>setRules({size:{...s,w,h:q}}));b.setAttribute('aria-pressed',s.w===w&&s.h===q);return b})),
  h('hr'),h('h3',{},'長さ（空なら、決めない）'),h('div',{className:'pair'},number('f-min',rules.sec.min,v=>setRules({sec:{...rules.sec,min:v}}),{'aria-label':'短くて何秒',placeholder:'最短'}),'〜',number('f-max',rules.sec.max,v=>setRules({sec:{...rules.sec,max:v}}),{'aria-label':'長くて何秒',placeholder:'最長'}),'秒'),
  h('label',{className:'stack'},h('h3',{},'フレームレート（空なら、決めない）'),h('input',{id:'f-fps',value:fpsText,placeholder:'例 30 または 29.97, 30',inputMode:'decimal',onchange:e=>setRules({fps:[...new Set(e.target.value.normalize('NFKC').split(/[\s,、]+/).map(Number).filter(n=>n>0&&n<=1000))]})})),
  h('label',{className:'check'},h('input',{type:'checkbox',id:'f-cfr',checked:rules.cfr,onchange:e=>setRules({cfr:e.target.checked})}),'fpsが途中で変わる動画は通さない'),
  h('h3',{},'コーデック（選ばなければ、決めない）'),toggles(M.CODECS,'codec'),
  h('h3',{},'音声'),h('div',{className:'seg'},[['any','決めない'],['yes','あり'],['no','なし']].map(([v,t])=>{const b=btn(t,()=>setRules({audio:v}));b.setAttribute('aria-pressed',rules.audio===v);return b})),
  h('label',{className:'stack'},h('h3',{},'ファイルの大きさ（MB以下。空なら、決めない）'),number('f-mb',rules.mb,v=>setRules({mb:v}),{placeholder:'例 500'})),
  h('hr'),btn('初めの決まりに戻す',()=>setRules(M.cleanRules(null)),{className:'text'})];
}
// 決まりの枠（点線）と、実際の形（実線）を同じ縮尺で重ねる
function shape(i,s){
 const m=i.meta;if(!m?.w)return null;const NS='http://www.w3.org/2000/svg',g=document.createElementNS(NS,'svg'),r=rules.size,W=300,H=130,mw=Math.max(m.w,r.mode==='any'?0:r.w),mh=Math.max(m.h,r.mode==='any'?0:r.h),k=Math.min((W-8)/mw,(H-8)/mh);g.setAttribute('viewBox',`0 0 ${W} ${H}`);g.setAttribute('class','shape');g.setAttribute('role','img');g.setAttribute('aria-label',`実際の形 ${m.w}×${m.h}`);
 const rect=(w,h,o)=>{const e=document.createElementNS(NS,'rect');for(const [a,v] of Object.entries({x:W/2-w*k/2,y:H/2-h*k/2,width:w*k,height:h*k,...o}))e.setAttribute(a,v);g.append(e)};
 const col=s==='ok'?'#f5f4f0':'#ffd27a';rect(m.w,m.h,{fill:s==='ok'?'rgba(245,244,240,.14)':'rgba(255,210,122,.16)',stroke:col,'stroke-width':1.6});if(r.mode!=='any'){rect(r.w,r.h,{fill:'none',stroke:'#b4b7b6','stroke-width':1,'stroke-dasharray':'4 4'})}return h('div',{className:'form'},g,h('p',{},h('span',{style:{color:col}},`実際 ${m.w}×${m.h}`),r.mode==='any'?null:h('span',{className:'soft'},`点線＝決まり ${M.sizeRule(r)}`)));
}
function renderDetail(i){
 const s=statusOf(i),j=judged(i),m=i.meta,src=sourceOf(i),same=items.filter(x=>x!==i&&x.name===i.name).length,video=m?.kind==='video';
 const facts=[['ファイルの大きさ',M.sizeText(i.size)],...(video?[['中身の形式',m.format||'不明'],['解像度',pxText(i)],...(m.rotation?[['記録された大きさ',`${m.codedW}×${m.codedH}（${m.rotation}°回して表示）`]]:[]),['長さ',M.secText(m.sec)],['フレームレート',m.fps==null?'不明':`${m.fps} fps${m.vfr?'（途中で変わる）':''}`],['コーデック',m.codec||'不明'],['音声',m.audio?'あり':'なし']]:[]),['入れ方',src?`${{file:'ファイル',folder:'フォルダ',zip:'ZIP'}[src.kind]}　${src.name}`:'—'],['場所',i.path],...(same?[['同じ名前',`ほかに ${same}本`]]:[])];
 const at=rows.indexOf(i),to=k=>{const n=rows[k];if(n){sel=n.id;render();reveal()}};
 return [phone()?h('div',{className:'steps'},btn('',()=>{sel=null;page='';render()},{className:'btn back'}),h('span',{role:'status'},at<0?'':`${at+1} / ${rows.length}`),icon(LEFT,'前の動画',()=>to(at-1),{disabled:at<=0}),icon(RIGHT,'次の動画',()=>to(at+1),{disabled:at<0||at>=rows.length-1})):btn('決まりを見る',()=>{sel=null;page='';render()},{className:'text',style:{textAlign:'left'}}),phone()?shape(i,s):null,h('h2',{},i.name),i.state==='busy'?h('p',{},'検査中'):badge(s),
  j.reasons.length?h('ul',{className:'reasons'},j.reasons.map(c=>h('li',{},c.text,M.TROUBLE[c.code]?h('small',{},M.TROUBLE[c.code][1]):null))):null,phone()?null:shape(i,s),
  j.checks.length?h('table',{className:'facts'},h('tr',{},h('th',{},''),h('th',{},'決まり'),h('th',{},'実際')),j.checks.map(c=>h('tr',{},h('td',{},c.label),h('td',{},c.want),h('td',{className:c.ok===true?'':'bad'},(c.ok===true?'✓ ':c.ok===false?'✕ ':'? ')+c.got)))):null,
  j.reasons.length?btn('直してもらう文をコピー',async()=>{const t=M.message(i,j,rules);try{await navigator.clipboard.writeText(t);toast('コピーしました')}catch{dialog('直してもらう文',h('textarea',{value:t,rows:10,readOnly:true}))}},{className:'btn solid'}):null,
  h('div',{className:'two'},btn('再生して見る',()=>watch(i),{disabled:!video}),btn('もう一度検査',()=>again(i),{disabled:i.state==='busy'}),btn('差し替える',()=>swap(i),{disabled:i.state==='busy'}),btn('一覧から外す',()=>removeItem(i))),
  h('hr'),h('table',{className:'facts'},facts.map(([a,b])=>h('tr',{},h('th',{},a),h('td',{},b))))];
}
async function watch(i){
 let b=i.file,url;try{if(i.entry){b=await stored(i.file,i.entry,'video/mp4');if(!b){dialog('再生できません',h('p',{},'圧縮されたZIPの中の動画は、ここでは再生できません。解凍してから見てください。'));return}}}catch{toast('ファイルを開けません');return}
 url=URL.createObjectURL(b);const note=h('p',{className:'soft'},'見て確かめるための再生です。検査の結果には関係しません。'),v=h('video',{controls:true,playsInline:true,autoplay:true,src:url});v.onerror=()=>{note.textContent='このブラウザでは再生できない形式です。検査の結果とは別の話なので、After Effectsなどで開いて確かめてください。';v.hidden=true};
 const d=dialog(i.name,v,note);d.addEventListener('close',()=>{v.removeAttribute('src');v.load();URL.revokeObjectURL(url)},{once:true});
}
let shownKey='';
function renderEdit(){
 const i=cur(),e=$('edit'),key=i?`${i.id} ${i.state} ${version} ${phone()} ${items.length} ${rows.indexOf(i)}/${rows.length}`:`rules ${version}`;if(key===shownKey)return;const top=shownKey.split(' ')[0]===key.split(' ')[0]?e.scrollTop:0,f=e.contains(document.activeElement)?document.activeElement.id:'';
 shownKey=key;fill(e,i?renderDetail(i):renderRules());const bk=e.querySelector('.back');if(bk)bk.append(svg(LEFT),'一覧');e.scrollTop=top;if(f)$(f)?.focus({preventScroll:true});
}
const render=whenReleased(()=>{
 const none=!items.length&&!sources.length,n=tally(),b=document.body.classList;if(!cur()){sel=null;if(page==='detail')page=''}
 b.toggle('none',none);b.toggle('rules',page==='rules');b.toggle('detail',page==='detail');b.toggle('in-list',page==='list');renderList();renderTop(n);if(!none){renderFind();renderTable();wall.set(items.map(i=>({id:i.id,status:statusOf(i),busy:i.state==='busy',w:i.meta?.w,h:i.meta?.h})),sel)}renderEdit();
});
setInterval(()=>{if(pool.on)renderTop(tally())},500);

/* ---------- 書き出し ---------- */
let scope='all',anon=false;
function exportBox(){
 const n=tally(),draw=()=>{const k={all:n.all,fix:n.ng+n.unknown,ng:n.ng};
  dialog('CSVに書き出す',h('p',{className:'soft'},'表計算ソフトで開ける一覧です。動画そのものは入りません。'),n.wait?h('p',{className:'warn'},`まだ ${n.wait}本 検査していません。途中の結果になります。`):null,
   h('div',{className:'seg'},[['all','全部'],['fix','要対応'],['ng','規格外だけ']].map(([v,t])=>{const b=btn(`${t} ${k[v]}`,()=>{scope=v;draw()});b.setAttribute('aria-pressed',scope===v);return b})),
   h('label',{className:'check'},h('input',{type:'checkbox',checked:anon,onchange:e=>{anon=e.target.checked}}),'ファイル名を入れず、番号だけにする'),h('p',{className:'soft'},'ファイル名やフォルダ名に人の名前が入っている時は、渡す相手に気をつけてください。'),
   btn('CSVを保存',saveCSV,{className:'btn solid',disabled:!k[scope]}))};draw();
}
async function saveCSV(){
 const l=items.filter(i=>{const s=statusOf(i);return scope==='all'||s==='ng'||(scope==='fix'&&s==='unknown')}).map(i=>({item:i,judged:i.state==='done'?judged(i):{status:'wait',reasons:[]},source:sourceOf(i)||{kind:'file',name:'',no:''}})),t=new Date,p=n=>String(n).padStart(2,'0');
 const r=await deliver(new Blob([M.toCSV(l,rules,version,{anon})],{type:'text/csv'}),`動画検査_${t.getFullYear()}${p(t.getMonth()+1)}${p(t.getDate())}_${p(t.getHours())}${p(t.getMinutes())}${{all:'',fix:'_要対応',ng:'_規格外'}[scope]}${tally().wait?'_途中':''}${anon?'_番号のみ':''}.csv`);
 if(r!=='cancelled'){if(scope==='all'&&!tally().wait)saved=true;$('dlg').close()}
}

/* ---------- キー操作 ---------- */
shortcuts({undo:doUndo,redo:doRedo,remove:()=>{if(!cur())return false;removeItem();return true},other(e){
 if(typing()||e.altKey)return;
 if(e.key==='Escape'&&sel){sel=null;page='';render()}
 else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&rows.length&&!document.activeElement?.matches('select,[type=range]')){e.preventDefault();const k=rows.findIndex(i=>i.id===sel),n=rows[Math.max(0,Math.min(rows.length-1,k<0?0:k+(e.key==='ArrowDown'?1:-1)))];if(n.id!==sel){sel=n.id;render();reveal()}}
 else if(e.key===' '&&!document.activeElement?.matches('button,select,[type=checkbox],a')){e.preventDefault();pool.on?stop():run()}
}});
if(typeof DecompressionStream==='undefined')banner('このブラウザは古いため、圧縮されたZIPを読めません。解凍したフォルダを入れてください。',['閉じる',()=>$('banner').hidden=true]);
render();
