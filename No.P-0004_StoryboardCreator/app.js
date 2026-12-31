// 画面と操作。台紙の設計は layout.js、見出しと漢字の検査は words.js、画像は line.js、描くのは paper.js（画面・印刷）と pdf.js。
import {h,fill,btn,icon,svg,X_MARK,LEFT,RIGHT,toast,dialog,whenReleased,typing,shortcuts,narrow,storage,fileName,deliver} from '../No.0000_Home/support/kit/ui.js?v=2';
import {mansion} from '../No.0000_Home/studio/mansion.js?v=20261231-14';
import * as W from './words.js?v=1';
import * as L from './layout.js?v=1';
import * as I from './line.js?v=1';
import {draw,fontOf,measurer} from './paper.js?v=1';
import {makePdf} from './pdf.js?v=1';
const $=id=>document.getElementById(id),touch=matchMedia('(pointer:coarse)');
const phone=narrow(()=>render()),mid=matchMedia('(max-width:1180px)');mid.addEventListener('change',()=>render());

/* ---------- 状態 ---------- */
const FIELDS=[['project',80],['work',80],['person',60],['date',30]];
const KEEP=['layout','cuts','num','start','density','memo','grade']; // 次に開いた時も残す設定。画像と文字は残さない
const fresh=()=>({layout:'w2',cuts:6,num:true,start:1,density:50,memo:true,grade:'free',invert:false,hollow:false,img:null,seen:false,info:{project:'',work:'',person:'',date:''},alt:{project:'',work:'',person:'',date:''}});
let s=fresh(),page=0,zoom=false,tab='line',undo=[],redo=[],last='',imgs=new Map,print=null,url='',busy=0,making=null;
const store=storage('artfactory:p0004:settings:v1');
{const {text}=store.load();try{const d=JSON.parse(text||'{}');for(const k of KEEP)if(k in d)s[k]=d[k];tidy()}catch{s=fresh()}}
function tidy(){const n=(v,a,b,d)=>Number.isFinite(+v)?Math.max(a,Math.min(b,Math.round(+v))):d;if(!Object.hasOwn(L.LAYOUTS,s.layout))s.layout='w2';s.cuts=n(s.cuts,1,L.MAX_CUTS,6);s.start=n(s.start,1,L.MAX_START,1);s.density=n(s.density,25,100,50);s.num=!!s.num;s.memo=!!s.memo;if(!W.LEVELS.some(([v])=>v===s.grade))s.grade='free'}
last=JSON.stringify(s);
const pic=()=>imgs.get(s.img)||null;
function commit(){tidy();const now=JSON.stringify(s);if(now!==last){undo.push(last);if(undo.length>100)undo.shift();redo=[];last=now;keep();sweep()}refresh()}
function restore(t){last=t;s=JSON.parse(t);keep();refresh()}
const doUndo=()=>{if(undo.length){redo.push(last);restore(undo.pop())}},doRedo=()=>{if(redo.length){undo.push(last);restore(redo.pop())}};
const keep=()=>store.save(JSON.stringify(Object.fromEntries(KEEP.map(k=>[k,s[k]]))),true);
// もう戻れない画像は手放す
function sweep(){const live=new Set([last,...undo,...redo].map(t=>JSON.parse(t).img));for(const k of imgs.keys())if(!live.has(k))imgs.delete(k)}
function refresh(){render();void ready()}

/* ---------- 印刷用の画像：反転などを変えた時だけ作り直す ---------- */
const want=()=>s.img?[s.img,s.invert,s.hollow].join():'';
async function ready(){
 const key=want();if((print?.key||'')===key&&!busy)return;const id=++busy,p=pic();
 if(!p){if(print)print.canvas.width=0;print=null;if(url)URL.revokeObjectURL(url);url='';busy=0;render();return}
 state('画像を準備中');render();
 try{const r=await I.prepare(p,s);if(id!==busy){r.canvas.width=0;return}if(print)print.canvas.width=0;if(url)URL.revokeObjectURL(url);print={...r,key};url=URL.createObjectURL(r.blob);busy=0}
 catch(e){if(id!==busy)return;busy=0;print={key,canvas:document.createElement('canvas'),failed:true};dialog('画像を準備できませんでした',h('p',{},e.message))}
 render();
}
async function take(files){
 files=[...files];if(!files.length)return;if(files.length>1){dialog('画像は1枚だけです',h('p',{},'Lineの画像を1枚だけ選んでください。同じ絵が全部のコマに入ります。'));return}
 state('画像を確認中');try{const p=await I.open(files[0]);add(p)}catch(e){render();dialog('この画像は使えません',h('p',{},e.message||'別の画像で試してください。'),s.img&&h('p',{className:'soft'},'今の画像と設定はそのまま残っています。'))}
}
function add(p){const id=Math.random().toString(36).slice(2);imgs.set(id,p);s.img=id;s.seen=false;s.invert=false;s.hollow=p.look.solid&&!p.look.black;commit();if(phone())$('view').scrollTop=0;if(s.hollow)toast('広い黒があるので、ふちの線だけにしました')}
const choose=()=>{const i=h('input',{type:'file',accept:'image/png,image/jpeg,image/webp',onchange:()=>take(i.files)});i.click()};
async function sample(){const c=mansion().line,b=await new Promise(ok=>c.toBlob(ok));take([new File([b],'見本の洋館_Line.png',{type:'image/png'})])}
const drop=()=>{s.img=null;s.seen=false;commit();toast('Line画像を外しました（元に戻すで戻せます）')};

/* ---------- 印字する文字 ---------- */
const kid=()=>W.school(s.grade);
// 紙に印字する値。小学生向けで直した書き方があれば、そちらを使う（もとの文字は変えない）
const value=k=>kid()&&s.alt[k]?s.alt[k]==='\0'?'':s.alt[k]:s.info[k].trim();
const bad=k=>W.check(value(k),s.grade);
function plan(){const m=measurer(fontOf(s.grade)),p=print&&!print.failed?print:null;return L.sheet({...s,info:Object.fromEntries(FIELDS.map(([k])=>[k,value(k)]))},m,p?p.w/p.h:0)}
const look=()=>({font:fontOf(s.grade),url,density:s.density/100});
// 出力できない理由。[文, 直す場所]
function trouble(){
 if(!s.img)return ['Lineの画像を入れると保存できます','line'];if(busy||!print)return ['画像を準備しています','line'];if(print.failed)return ['画像を選び直してください','line'];
 for(const [k] of FIELDS)if(bad(k).length)return ['習っていない漢字があります','text'];
 if(kid()&&!s.seen)return ['画像の中の漢字を確かめてください','kanji'];
 // 最後の関所：実際に印字する全ページの文字を、もう一度調べる
 const p=plan();for(let i=0;i<p.pages;i++){const q=p.page(i);if(q.over)return ['上に印字する文字が長すぎます','text'];if(q.some(o=>o.t==='text'&&W.check(o.v,s.grade).length))return ['習っていない漢字があります','text']}
 return null;
}

/* ---------- 画面 ---------- */
const TABS=[['line','Line'],['sheet','台紙'],['text','文字'],['kanji','漢字']];
const state=t=>{$('state').textContent=t};
const render=whenReleased(()=>{
 const focus=document.activeElement?.id,small=phone(),one=small||mid.matches,p=pic();
 $('b-undo').disabled=!undo.length;$('b-redo').disabled=!redo.length;document.body.classList.toggle('one',one);document.body.classList.toggle('blank',!p);
 state(busy?'画像を準備中':making?'PDFを作成中':'');
 const S={line:secLine,sheet:()=>[...secLayout(),h('hr'),...secCount()],text:secText,kanji:secKanji},tabs=()=>TABS.map(([k,t])=>h('button',{type:'button',role:'tab','aria-selected':String(tab===k),onclick:()=>{tab=k;render();$('edit').scrollTop=0}},t,mark(k)&&h('i',{className:'dot','aria-label':'要確認'})));
 $('tabs').hidden=!small;fill($('tabs'),small?tabs():[]);
 if(one){fill($('list'));fill($('edit'),!small&&h('nav',{className:'side',role:'tablist'},tabs()),h('div',{className:'sec'},S[tab]()))}
 else{fill($('list'),secLine(),h('hr'),secLayout());fill($('edit'),secCount(),h('hr'),secKanji(),h('hr'),secText())}
 paper();if(focus&&$(focus)&&document.activeElement!==$(focus))$(focus).focus({preventScroll:true});
});
const mark=k=>k==='text'?FIELDS.some(([f])=>bad(f).length):k==='kanji'?kid()&&!!s.img&&!s.seen:k==='line'&&!s.img;
const check=(id,label,on,set)=>h('label',{className:'check'},h('input',{id,type:'checkbox',checked:on,onchange:e=>{set(e.target.checked);commit()}}),label);
function secLine(){
 const p=pic();if(!p)return [h('h2',{},'Line画像'),h('p',{className:'soft'},'建物の線の画像を1枚。同じ絵が、全部のコマに入ります。'),btn('Lineを選ぶ',choose,{className:'btn solid wide'}),btn('見本の洋館で試す',sample,{className:'btn wide'}),h('p',{className:'soft small'},'PNG・JPEG・WebP（20MBまで）。画像も文字も、この端末の外へは送りません。')];
 const look=p.look,hint=!s.invert&&(look.black?'黒地に白い線の画像のようです。反転すると、白い紙で見やすくなります。':look.faint?'紙に置くと線がほとんど見えません。白い線の画像なら、反転してください。':'');
 return [h('h2',{},'Line画像'),h('div',{className:'pic'},url?h('img',{src:url,alt:'印刷される線',style:{opacity:s.density/100}}):h('span',{},'準備中')),
  h('div',{className:'item'},h('div',{className:'file'},h('b',{title:p.name},p.name),h('small',{},`${p.type}　${p.w}×${p.h}`)),h('div',{className:'seg'},btn('差し替え',choose),icon(X_MARK,'画像を外す（Delete）',drop))),
  hint&&h('p',{className:'warn'},hint),
  h('label',{className:'stack'},h('span',{className:'head'},'線の濃さ',h('b',{id:'d-val'},s.density+'%')),h('input',{id:'density',type:'range',min:25,max:100,step:5,value:s.density,oninput:e=>{s.density=+e.target.value;$('d-val').textContent=s.density+'%';const i=document.querySelector('.pic img');if(i)i.style.opacity=s.density/100;for(const e of document.querySelectorAll('#view image,#strip image'))e.setAttribute('opacity',s.density/100)},onchange:commit})),
  h('div',{},check('invert','白と黒を反転する',s.invert,v=>{s.invert=v}),check('hollow','黒い塗りは、ふちの線だけにする',s.hollow,v=>{s.hollow=v}))];
}
// 形の見取り図
function mini(k){const a=L.LAYOUTS[k],e=document.createElementNS('http://www.w3.org/2000/svg','svg'),n={w1:[[2,4,24,9.5,0],[2,15,24,3,1]],w2:[[2,4,15,6.5,0],[18,4,8,6.5,1],[2,11.5,15,6.5,0],[18,11.5,8,6.5,1]],w4:[0,1,2,3].flatMap(i=>[[2+i%2*12.5,4+(i>>1)*7.5,11.5,4,0],[2+i%2*12.5,8.6+(i>>1)*7.5,11.5,1.9,1]]),t4:[0,1,2,3].flatMap(i=>[[2,4+i*5.6,10.5,4.8,0],[13.2,4+i*5.6,4.8,4.8,1]])}[k];
 e.setAttribute('viewBox',a.w>a.h?'0 0 28 20':'0 0 20 28');e.setAttribute('class',a.w>a.h?'wide':'tall');for(const [x,y,w,q,m] of n){const r=document.createElementNS(e.namespaceURI,'rect');for(const [i,v] of Object.entries({x,y,width:w,height:q}))r.setAttribute(i,v);if(m)r.setAttribute('class','m');e.append(r)}return e}
const secLayout=()=>[h('h2',{},'台紙の形（A4）'),h('div',{className:'shapes'},Object.entries(L.LAYOUTS).map(([k,a])=>h('button',{type:'button',className:'btn shape','aria-pressed':String(s.layout===k),onclick:()=>{const first=page*L.LAYOUTS[s.layout].per;s.layout=k;page=Math.floor(first/a.per);commit()}},mini(k),h('b',{},a.name),h('small',{},a.note)))),check('memo','メモを書く欄を付ける',s.memo,v=>{s.memo=v})];
function count(id,label,value,max,set){const go=v=>{set(Math.max(1,Math.min(max,Math.round(v)||1)));commit()};return h('div',{className:'num'},h('label',{htmlFor:id},label),h('div',{className:'seg'},icon('M5 12h14','減らす',()=>go(value-1),{disabled:value<=1}),h('input',{id,type:'number',inputMode:'numeric',min:1,max,value,onchange:e=>go(+e.target.value),onkeydown:e=>{if(e.key==='Enter')e.target.blur()}}),icon('M5 12h14M12 5v14','増やす',()=>go(value+1),{disabled:value>=max})))}
function secCount(){const n=L.pagesOf(s.cuts,s.layout),per=L.LAYOUTS[s.layout].per,rest=s.cuts%per;return [h('h2',{},'コマの数'),count('cuts','必要なコマ',s.cuts,L.MAX_CUTS,v=>{s.cuts=v}),h('p',{className:'sum'},h('b',{},n+'枚'),h('span',{className:'soft'},rest?`最後の紙は${rest}コマだけ`:'A4の紙')),check('num','番号を自動で入れる',s.num,v=>{s.num=v}),s.num&&count('start','始まりの番号',s.start,L.MAX_START,v=>{s.start=v})]}
function secKanji(){
 return [h('h2',{},'配る相手（漢字）'),h('div',{className:'levels'},W.LEVELS.map(([v,t])=>btn(t,()=>{s.grade=v;s.seen=false;commit()},{'aria-pressed':String(s.grade===v)}))),
  h('p',{className:'soft small'},s.grade==='free'?'大人どうしで使う時は「通常」。小学生に配る時は、習った学年を選ぶと、見出しの漢字と言葉が変わります。':s.grade===0?'見出しを全部かなにします。':`小学${s.grade}年までに習う漢字だけで見出しを作ります。年度の途中に配るなら、1つ下の学年が安心です。`),
  kid()&&!!s.img&&h('div',{className:'ask'+(s.seen?'':' todo')},check('seen','画像の中に、習っていない漢字はない',s.seen,v=>{s.seen=v}),h('p',{className:'soft small'},'画像に描かれた文字は自動で調べられないので、見て確かめてください。'))];
}
function secText(){
 const T=W.words(s.grade,false);
 return [h('h2',{},'上に印字する文字'),h('p',{className:'soft small'},'空けておくと、紙に手で書く欄になります。'+(kid()?'名前と「くみ」は、空けておくのがおすすめです。':'')),
  ...FIELDS.map(([k,max])=>{const now=bad(k),own=W.check(s.info[k],s.grade),over=kid()&&own.length>0;
   return h('div',{className:'field'+(now.length?' ng':'')},h('label',{htmlFor:'f-'+k},T[k]),h('input',{id:'f-'+k,value:s.info[k],maxLength:max,autocomplete:'off','aria-invalid':over&&now.length?'true':null,placeholder:k==='date'?'例：1月20日':'',oninput:e=>{s.info[k]=e.target.value;s.alt[k]='';note(k);paper()},onchange:()=>commit(),onkeydown:e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()}}),h('p',{id:'n-'+k,className:'warn small'},now.map(b=>h('span',{},W.reason(b)))),
    over&&h('div',{className:'fix'},h('label',{htmlFor:'a-'+k},'紙に印字する書き方'),h('div',{className:'row'},h('input',{id:'a-'+k,value:s.alt[k]==='\0'?'':s.alt[k],maxLength:max,autocomplete:'off',placeholder:s.alt[k]==='\0'?'空欄で印刷します':'ひらがなに直して入力',oninput:e=>{s.alt[k]=e.target.value;note(k);paper()},onchange:()=>commit(),onkeydown:e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()}}),btn('空欄にする',()=>{s.alt[k]='\0';commit()},{'aria-pressed':String(s.alt[k]==='\0')})))) })];
}
function note(k){const b=bad(k),n=$('n-'+k);if(n)fill(n,b.map(b=>h('span',{},W.reason(b))))}

/* ---------- 紙 ---------- */
let thumbs='',eye=null;
function paper(){
 const p=plan(); page=Math.max(0,Math.min(p.pages-1,page));const box=$('view'),sheet=h('button',{type:'button',className:'sheet'+(zoom?' zoom':''),title:zoom?'全体を見る':'大きく見る','aria-label':`${page+1}ページ目の見本。押すと${zoom?'全体を見る':'大きく見る'}`,onclick:e=>{if(swiped)return;big(e)}},draw(p.page(page),p,look()));sheet.style.setProperty('--r',p.w/p.h);
 const at=[box.scrollLeft,box.scrollTop];fill(box,sheet);box.classList.toggle('zoom',zoom);if(zoom)[box.scrollLeft,box.scrollTop]=at;
 const why=trouble(),go=d=>()=>{page+=d;paper()};
 $('b-export').classList.toggle('off',!!why);$('b-export').disabled=!!making;
 fill($('info'),h('div',{className:'row pages'},icon(LEFT,'前のページ',go(-1),{disabled:page<=0}),h('span',{},h('b',{},page+1),` / ${p.pages}`),icon(RIGHT,'次のページ',go(1),{disabled:page>=p.pages-1})),
  btn(zoom?'全体を見る':'大きく見る',()=>big()),why?h('button',{type:'button',className:'text why',onclick:()=>fixIt(why)},why[0]):h('span',{className:'soft ok'},`${L.LAYOUTS[s.layout].name}　${p.pages}枚`),
  !touch.matches&&btn('印刷',()=>printer(),{className:'btn right',disabled:!!why}));
 strip(p);
}
function strip(p){
 const box=$('strip');box.hidden=phone()||p.pages<2;if(box.hidden){fill(box);thumbs='';return}
 const key=JSON.stringify([s,url,p.pages,FIELDS.map(([k])=>value(k))]);
 if(key!==thumbs){thumbs=key;clearTimeout(strip.t);const first=box.children.length!==p.pages;const make=()=>{eye?.disconnect();eye=new IntersectionObserver(l=>{for(const {target:b,isIntersecting:on} of l)if(on&&!b.firstChild){b.append(draw(p.page(b.i),p,look()));eye.unobserve(b)}},{root:box,rootMargin:'0px 400px'});
   fill(box,Array.from({length:p.pages},(_,i)=>{const b=h('button',{type:'button','aria-label':`${i+1}ページ目`,onclick:()=>{page=i;paper()}});b.style.setProperty('--r',p.w/p.h);b.i=i;eye.observe(b);return b}));here()};first?make():strip.t=setTimeout(make,250)}
 here();
 function here(){for(const b of box.children){const on=b.i===page;if(on&&b.getAttribute('aria-current')!=='true'){const l=b.offsetLeft-box.offsetLeft;if(l<box.scrollLeft||l+b.offsetWidth>box.scrollLeft+box.clientWidth)box.scrollLeft=l-40}b.setAttribute('aria-current',String(on))}}
}
function big(e){const box=$('view'),q=e?.detail?box.querySelector('.sheet').getBoundingClientRect():null,x=q?(e.clientX-q.left)/q.width:.5,y=q?(e.clientY-q.top)/q.height:.3;zoom=!zoom;paper();if(zoom){const b=box.querySelector('.sheet');box.scrollLeft=b.offsetWidth*x-box.clientWidth/2;box.scrollTop=b.offsetHeight*y-box.clientHeight/2}}
function fixIt([,where]){tab=where;render();const id={text:FIELDS.map(([k])=>k).filter(k=>bad(k).length).map(k=>$('a-'+k)?'a-'+k:'f-'+k)[0],kanji:'seen'}[where];$(id)?.focus();$(id)?.scrollIntoView({block:'center'})}
// 指で左右になぞると、ページをめくる
let from=null,swiped=false;
$('view').addEventListener('pointerdown',e=>{swiped=false;from=zoom||e.pointerType==='mouse'?null:[e.clientX,e.clientY]});
$('view').addEventListener('touchend',e=>{if(!from||zoom)return;const t=e.changedTouches[0],dx=t.clientX-from[0],dy=t.clientY-from[1];from=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){swiped=true;page+=dx<0?1:-1;paper();setTimeout(()=>{swiped=false},400)}});

/* ---------- 出力 ---------- */
const title=()=>`${value('work')||value('project')||W.words(s.grade).title+'の台紙'}`;
async function savePdf(){
 const why=trouble();if(why){toast(why[0]);fixIt(why);return}if(making)return;
 const p=plan(),name=fileName(`${title()}_A4${L.LAYOUTS[s.layout].name.replace('・','')}`,'pdf');making={};render();const mine=print;
 try{const blob=await makePdf(p,{canvas:mine.canvas,...look(),title:title(),progress:v=>state(`PDFを作成中 ${Math.round(v*100)}%`)});making=null;render();await deliver(blob,name)}
 catch(e){console.error(e);making=null;render();dialog('PDFを作れませんでした',h('p',{},'コマの数を減らすか、小さい画像で試してください。'),h('p',{className:'soft'},String(e.message||e)))}
}
// 印刷：見本と同じ絵を全ページ並べる。検査に通らない時は、台紙の代わりにお知らせだけを置く
function lay(){const box=$('print'),why=trouble();if(why){fill(box,h('p',{},'まだ印刷できません：'+why[0]));return false}const p=plan();turn(p.h>p.w);fill(box,Array.from({length:p.pages},(_,i)=>h('div',{className:'leaf'},draw(p.page(i),p,look()))));return true}
// 紙の向きは @page でしか決められないので、縦の時だけ規則を足す
let extra=null;function turn(up){document.body.classList.toggle('upright',up);const css=extra??=[...document.styleSheets].find(x=>x.href?.includes('/styles.css')),i=css.cssRules.length-1,had=css.cssRules[i].cssText.includes('portrait');if(up&&!had)css.insertRule('@page{size:A4 portrait;margin:0}',i+1);else if(!up&&had)css.deleteRule(i)}
async function printer(){
 const why=trouble();if(why){toast(why[0]);fixIt(why);return}
 lay();const i=new Image;i.src=url;try{await i.decode()}catch{}await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));window.print();
}
addEventListener('beforeprint',lay);addEventListener('afterprint',()=>fill($('print')));

/* ---------- 操作 ---------- */
$('b-undo').onclick=doUndo;$('b-redo').onclick=doRedo;$('b-export').onclick=savePdf;
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&(e.key.toLowerCase()==='p'||e.code==='KeyP'&&e.key==='Process')){e.preventDefault();if(!$('dlg').open)void printer()}},true);
shortcuts({undo:doUndo,redo:doRedo,busy:()=>!!making,remove:()=>{if(!s.img)return false;drop();return true},other:e=>{if(typing()||e.target.matches?.('input,select'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();page+=e.key==='ArrowLeft'?-1:1;paper()}else if(e.key==='Escape'&&zoom)big()}});
let over=0;const files=e=>[...e.dataTransfer?.types||[]].includes('Files');
addEventListener('dragenter',e=>{if(files(e)){e.preventDefault();over++;document.body.classList.add('over')}});addEventListener('dragover',e=>{if(files(e))e.preventDefault()});addEventListener('dragleave',e=>{if(files(e)&&--over<=0){over=0;document.body.classList.remove('over')}});
addEventListener('drop',e=>{if(!files(e))return;e.preventDefault();over=0;document.body.classList.remove('over');if(!$('dlg').open)take(e.dataTransfer.files)});
render();
