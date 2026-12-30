// 画面と操作。データの計算は model.js、保存は storage.js、書き出しは exports.js。
import * as C from './colors.js?v=6';
import * as M from './model.js?v=6';
import * as S from './storage.js?v=6';
import * as X from './extract.js?v=6';
import * as E from './exports.js?v=6';
import {readPaletteImage} from '../No.0000_Home/studio/palette-image.js?v=1';
import {drawBuilding,drawMarks} from './preview.js?v=6';
const $=id=>document.getElementById(id);
// 文字は必ずテキストとして入れる（HTMLとしては扱わない）
function h(tag,props={},...kids){
 const e=document.createElement(tag);
 for(const [k,v] of Object.entries(props)){
  if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='style')Object.assign(e.style,v);
  else if(k in e&&k!=='list')e[k]=v;else if(v!==false&&v!=null)e.setAttribute(k,v);
 }
 e.append(...kids.flat().filter(k=>k!=null&&k!==false));return e;
}
const fill=(e,...kids)=>e.replaceChildren(...kids.flat().filter(k=>k!=null&&k!==false));
const btn=(text,onclick,props={})=>h('button',{type:'button',className:'btn',onclick,...props},text);
const icon=(d,label,onclick,props={})=>{const b=h('button',{type:'button',className:'btn icon','aria-label':label,title:label,onclick,...props});const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox','0 0 24 24');p.setAttribute('d',d);s.append(p);b.append(s);return b};
const X_MARK='M6 6l12 12M18 6 6 18',LEFT='m14 6-6 6 6 6',RIGHT='m10 6 6 6-6 6';
// 小窓が開いている時は小窓の中に出す（外だと後ろに隠れる）
const tip=$('toast'),toast=t=>{const at=$('dlg').open?$('dlg'):document.body;if(tip.parentNode!==at)at.append(tip);tip.textContent=t;tip.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>tip.classList.remove('on'),2400)};

// スマホ用の新しい画面（試作中）。?ui=next を付けて、幅の狭い画面で開いた時だけ使う
const phone=new URLSearchParams(location.search).get('ui')==='next'&&matchMedia('(max-width:600px)').matches;
document.body.classList.toggle('phone',phone);

/* ---------- 状態 ---------- */
let palettes=[],cur,sel=null,tab=phone?'color':'building',bg='#000000',size=8,ref=null,menu=null,blocked=false;
const p=()=>palettes.find(q=>q.id===cur);
const autoName=()=>{let n=1;while(palettes.some(q=>q.name===`パレット ${n}`))n++;return `パレット ${n}`};
let undo=[],redo=[],last='';
const snap=()=>JSON.stringify({palettes,cur});
function restore(text){
 const was=cur,had=new Set(p().colors.map(c=>c.id));({palettes,cur}=JSON.parse(text));last=text;if(!M.colorOf(p(),sel))sel=null;
 const back=was===cur?p().colors.filter(c=>!had.has(c.id)):[];if(back.length===1&&(phone||!phoneSheet()))sel=back[0].id; // 消した色が戻ったら、選んだ状態にする
 queue();render();
}
function commit(){ // 変更を1回分として確定する
 p().updatedAt=new Date().toISOString();undo.push(last);if(undo.length>100)undo.shift();redo=[];last=snap();queue();render();
}
const doUndo=()=>{if(undo.length){redo.push(last);restore(undo.pop())}},doRedo=()=>{if(redo.length){undo.push(last);restore(redo.pop())}};

/* ---------- 保存 ---------- */
let timer=0;
const state=t=>{$('state').textContent=t;$('state').className=t==='未保存'?'warn':''};
function queue(){if(blocked){state('未保存');return}state('保存中');clearTimeout(timer);timer=setTimeout(flush,300)}
function flush(force){
 clearTimeout(timer);timer=0;const r=S.save(palettes,force===true);
 if(r==='saved'){blocked=false;state('保存済み');$('banner').hidden=true}else if(r==='conflict')conflict();else{state('未保存');banner('このブラウザに保存できませんでした。ファイルに残してください。',['全パレットをファイルに保存',backup],['もう一度保存する',()=>flush()])}
}
function banner(text,...acts){fill($('banner'),h('span',{},text),...acts.map(([t,f])=>btn(t,f)));$('banner').hidden=false}
function conflict(){
 blocked=true;clearTimeout(timer);state('未保存');
 banner('別のタブで変更されました。どちらを残しますか？',['別のタブの内容を読み込む',()=>location.reload()],['この画面の内容で保存する',()=>flush(true)],['この画面の内容をファイルに保存',backup]);
}
const json=list=>new Blob([JSON.stringify(M.wrap(list),null,1)],{type:'application/json'});
const send=async(blob,name)=>{if(await E.deliver(blob,name)==='downloaded')toast(name+' を保存しました')};
const backup=()=>send(json(palettes),E.fileName('ColorPalettes_'+new Date().toLocaleDateString('sv'),'json'));

/* ---------- 操作 ---------- */
async function copy(text,label=text){
 try{await navigator.clipboard.writeText(text);toast(label+' をコピーしました')}
 catch{dialog('コピーできませんでした',h('p',{},'下の文字を選んでコピーしてください。'),h('input',{value:text,readOnly:true,onfocus:e=>e.target.select()}))}
}
const phoneSheet=()=>matchMedia('(max-width:900px)').matches;
function select(id){sel=id;if(phone)tab='color';render();if(id&&!phone&&phoneSheet())document.querySelector('.strip.on')?.scrollIntoView({block:'nearest'})}
// 複数の色を入れる。すでにある色は増やさない
function addColors(list,adopt=true){
 let added=0,dup=0,first=null;
 for(const {hex,name=''} of list){
  const old=p().colors.find(c=>c.hex===hex);
  if(old){dup++;if(adopt&&!p().defaultSet.some(s=>s.colorId===old.id)){M.adopt(p(),old.id);added++}first??=old.id;continue}
  const c=M.addColor(p(),hex,{name,adopt});first??=c.id;added++;
 }
 if(added)commit();
 toast(!added?'すでに入っている色です':`${added}色を${adopt?'追加':'控えに追加'}しました${dup&&added<list.length?`（${list.length-added}色はすでにあります）`:''}`);
 return first;
}
function newColor(){ // まず置いて、すぐ右側で直す。そのままコードを打ち始めればHEX欄に入り、Deleteなら消える
 const have=new Set(p().colors.map(c=>c.hex)),base=C.hexToHsv(M.used(p()).at(-1)?.color.hex||'#FF3B30');let hex,i=0;
 do hex=C.hsvToHex([(base[0]+47*++i)%360,Math.max(70,base[1]),Math.max(85,base[2])]);while(have.has(hex)&&i<300);
 sel=M.addColor(p(),hex).id;if(phone)tab='color';commit();
}
const eye=async f=>{try{f((await new EyeDropper().open()).sRGBHex)}catch{}};
const eyeBtn=(text,f)=>'EyeDropper' in window&&btn(text,()=>eye(v=>f(C.normalizeHex(v)||C.rgbToHex(v.match(/\d+/g).slice(0,3).map(Number)))));
function open(id){cur=id;sel=null;menu=null;ref=null;last=snap();$('list').classList.remove('open');render()}
function create(){const q=M.newPalette(autoName());palettes.unshift(q);cur=q.id;sel=null;menu=null;tab=tab==='image'?tab:phone?'color':'building';commit();closeList()}
const closeList=()=>{$('list').classList.remove('open');render()};

/* ---------- 描画 ---------- */
// 入力欄から直接ボタンを押した時、押している途中で画面を作り直すとボタンが効かないので、離すまで待つ
let down=false,late=false;
for(const t of ['pointerdown','mousedown'])addEventListener(t,()=>{down=true},true);
for(const t of ['pointerup','pointercancel','mouseup'])addEventListener(t,()=>{down=false;if(late)setTimeout(()=>{if(late&&!down)render()})},true);
function render(){
 if(down){late=true;return}late=false;
 const q=p();if(document.activeElement!==$('name'))$('name').value=q.name;
 if(phone){document.body.dataset.tab=tab;$('b-pal').firstChild.textContent=q.name;if(tab==='color'&&!M.colorOf(q,sel))sel=M.used(q)[0]?.color.id??M.reserve(q)[0]?.id??null;$('peek').hidden=tab!=='color'||!q.defaultSet.length}
 $('b-undo').disabled=!undo.length;$('b-redo').disabled=!redo.length;$('b-export').disabled=!q.colors.length;
 document.body.classList.toggle('editing',!!sel);$('edit').classList.toggle('open',!!sel);$('shade').hidden=!$('list').classList.contains('open');
 list();strips();info();tabs();view();edit();
}
function list(){
 fill($('list'),btn('新しいパレット',create),
  ...[...palettes].sort((a,b)=>a.updatedAt<b.updatedAt?1:-1).map(q=>h('div',{className:'pal'+(q.id===cur?' on':'')},
   h('button',{type:'button',className:'open',onclick:()=>open(q.id),'aria-current':q.id===cur?'true':null},h('div',{className:'mini'},M.used(q).map(s=>h('i',{style:{background:s.color.hex}}))),h('span',{},q.name||'名前なし')),
   h('button',{type:'button',className:'more','aria-label':`${q.name}の操作`,'aria-expanded':String(menu===q.id),onclick:()=>{menu=menu===q.id?null:q.id;list()}},'…'),
   menu===q.id&&h('div',{className:'menu'},
    h('button',{type:'button',onclick:()=>{if(q.id!==cur)open(q.id);menu=null;closeList();meta()}},'名前'),
    h('button',{type:'button',onclick:()=>{const c=M.clone(q,q.name+' のコピー');palettes.unshift(c);cur=c.id;sel=null;menu=null;commit();toast('複製しました')}},'複製'),
    h('button',{type:'button',onclick:()=>{palettes=palettes.filter(c=>c!==q);if(!palettes.length)palettes=[M.newPalette(autoName())];if(q.id===cur){cur=palettes[0].id;sel=null}menu=null;undo.push(last);redo=[];last=snap();queue();render();toast(`「${q.name}」を削除しました（元に戻すで戻せます）`)}},'削除')))),
  h('div',{className:'foot'},h('button',{type:'button',className:'text',onclick:backup},'全部をファイルに保存'),h('button',{type:'button',className:'text',onclick:importFile},'ファイルから読み込む')));
}
function strips(){
 const q=p(),all=M.used(q),box=$('strips');box.className=all.length>7?'many':'';
 if(!all.length){
  const input=h('input',{placeholder:'#00E5FF',maxLength:2000,'aria-label':'カラーコード',autocomplete:'off',spellcheck:false});
  fill(box,h('div',{className:'empty'},h('h2',{},'最初の色を入れてください'),
   h('form',{onsubmit:e=>{e.preventDefault();const f=C.findHexes(input.value).concat(C.normalizeHex(input.value)||[]);if(!f.length){input.setAttribute('aria-invalid','true');toast('カラーコードを読み取れませんでした');return}addColors([...new Set(f)].map(hex=>({hex})))}},input,h('button',{className:'btn solid'},'追加')),
   h('p',{className:'soft'},'カラーコードは、まとめて貼り付けることもできます。'),
   h('div',{className:'row'},btn('色をつくる',newColor),btn('画像から取り出す',()=>{tab='image';render()}),eyeBtn('画面から拾う',hex=>addColors([{hex}])))));return;
 }
 fill(box,...all.map(({color:c,role},i)=>{
  const s=h('div',{className:'strip'+(c.id===sel?' on':''),style:{background:c.hex,color:C.ink(c.hex)}},
   h('button',{type:'button',className:'hit','aria-label':`${c.name||c.hex}（${M.ROLES[role]}）を編集`,'aria-pressed':String(c.id===sel),onclick:()=>{if(!s.moved)select(c.id===sel&&!phone?null:c.id)},onpointerdown:e=>dragStrip(e,s,i)}),
   h('small',{},c.name||M.ROLES[role]),
   h('button',{type:'button',className:'code',title:'クリックでコピー','aria-label':c.hex+' をコピー',onclick:()=>copy(c.hex)},h('span',{},c.hex)));return s;
 }),h('button',{type:'button',className:'add',onclick:newColor},h('b',{},'+'),'追加'));
 if(phone){const on=box.querySelector('.strip.on');if(on){const a=on.offsetLeft-box.offsetLeft;if(a<strips.x||a+on.offsetWidth>strips.x+box.clientWidth-60)strips.x=Math.max(0,a-box.clientWidth/2+on.offsetWidth/2)}box.scrollLeft=strips.x;box.onscroll=()=>{strips.x=box.scrollLeft}}
}
strips.x=0;
function dragStrip(e,s,from){ // マウスで左右に並べ替え（触る端末は編集欄の矢印）
 if(e.pointerType!=='mouse'||e.button)return;const x0=e.clientX,all=[...$('strips').querySelectorAll('.strip')];let to=from;s.moved=false;
 const mv=v=>{if(!s.moved&&Math.abs(v.clientX-x0)<8)return;s.moved=true;s.classList.add('drag');to=all.findIndex(n=>v.clientX<n.getBoundingClientRect().right);if(to<0)to=all.length-1;all.forEach((n,i)=>n.classList.toggle('drop',i===to&&i!==from))};
 const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(!s.moved)return;setTimeout(()=>{if(M.move(p().defaultSet,from,to))commit();else render()})};
 addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
}
function info(){
 const q=p(),c=M.check(q),spare=M.reserve(q),w=M.warnings(q);
 fill($('info'),
  h('span',{className:w.length?'warn':''},`${w.length?'⚠ ':''}${c.count}色${c.max?` / 上限${c.max}色`:''}${w.length?'　'+w.join('、'):''}`),
  btn('色数のルール',rules),btn('名前とメモ',meta),
  spare.length>0&&h('div',{className:'spare'},h('span',{className:'soft'},'控え'),spare.map(s=>h('button',{type:'button',className:'chip'+(s.id===sel?' on':''),style:{background:s.hex},title:s.name||s.hex,'aria-label':`控えの色 ${s.name||s.hex}`,onclick:()=>select(s.id===sel?null:s.id)}))),
  h('div',{className:'row right'},btn('まとめて追加',addMany),q.defaultSet.length>0&&btn('HEXを全部コピー',()=>copy(M.used(q).map(s=>s.color.hex).join(', '),'全部のHEX'))),
  q.note.trim()&&h('p',{className:'note'},q.note.trim()));
}
const TABS=phone?{color:'色',look:'見え方',image:'画像から',gradient:'グラデ',menu:'メニュー'}:{building:'建物で見る',marks:'面・線・点で見る',image:'画像から取り出す',gradient:'グラデーション'};
function tabs(){$('tabs').replaceChildren(...Object.entries(TABS).map(([k,t])=>h('button',{type:'button',role:'tab','aria-selected':String(tab===k),onclick:()=>{tab=k;render()}},t)))}
function view(){
 if(tab==='image')return imageView();if(tab==='gradient')return gradientView();
 if(tab==='color'){fill($('view'));paint();return}if(tab==='menu')return menuView();
 const canvas=h('canvas',{width:1920,height:10}),bgs={'#000000':'黒','#808080':'グレー','#FFFFFF':'白'};canvas.setAttribute('role','img');canvas.setAttribute('aria-label','配色のプレビュー');
 const range=h('input',{type:'range',min:2,max:30,value:size,oninput:e=>{size=+e.target.value;paint()}});
 fill($('view'),h('div',{className:'bar'},
   h('div',{className:'row'},'まわりの色',h('div',{className:'seg'},Object.entries(bgs).map(([v,t])=>btn(t,()=>{bg=v;view()},{'aria-pressed':String(bg===v)})))),
   (tab==='marks'||tab==='look')&&h('label',{},'線と点の太さ',range)),canvas,tab==='look'&&h('canvas',{width:1200,height:10,className:'marks'}),
  h('p',{className:'soft'},!p().defaultSet.length?'色を入れると、ここに表示されます。':tab!=='marks'?'用途で塗り分けています。メイン＝窓、アクセント＝中央の窓、ライン＝建物の線、背景＝壁、その他＝柱。':'画面での目安です。投影すると、明るさや壁の色で見え方が変わります。'));
 paint();
}
function menuView(){
 const q=p(),c=M.check(q),item=(t,sub,f,off=false)=>h('button',{type:'button',className:'item',onclick:f,disabled:off},h('b',{},t),h('span',{},sub));
 fill($('view'),h('div',{className:'items'},
  item('まとめて追加','カラーコードの貼り付け、ほかのパレットから',addMany),
  item('HEXを全部コピー',`${q.defaultSet.length}色`,()=>copy(M.used(q).map(s=>s.color.hex).join(', '),'全部のHEX'),!q.defaultSet.length),
  item('名前とメモ',q.note.trim().split('\n')[0]||'パレットの名前、雰囲気や決めた理由',meta),
  item('色数のルール',c.max?`${c.count}色 / 上限${c.max}色`:`${c.count}色（上限なし）`,rules),
  item('パレット一覧',`${palettes.length}個`,()=>$('b-list').click()),
  item('ファイルから読み込む','このツールで書き出したPNGなど',importFile),
  item('全部をファイルに保存','すべてのパレットの控え',backup)));
}
function paint(){
 if(phone&&tab==='color'){if(!$('peek').hidden)drawBuilding($('peek').firstChild,p(),'#000000');return}
 if(tab==='look'){const [a,b]=$('view').querySelectorAll('canvas');drawBuilding(a,p(),bg);drawMarks(b,p(),bg,size);return}
 const c=$('view').querySelector('canvas');if(!c)return;if(tab==='building')drawBuilding(c,p(),bg);else if(tab==='marks')drawMarks(c,p(),bg,size)}

/* 画像から取り出す */
async function useImage(file){
 if(!file)return;
 const kept=await fromImage(file).catch(()=>null);if(kept?.length){confirmImport(kept);return} // 配色表のPNGなら、色を推測せずそのまま読み込む
 try{const canvas=await X.open(file);ref={canvas,n:ref?.n||5,off:new Set(),extra:[]};ref.found=X.colorsOf(canvas,ref.n);tab='image';render()}catch(e){toast(e.message)}
}
const chooseImage=()=>{const i=h('input',{type:'file',accept:'image/png,image/jpeg,image/webp',onchange:()=>useImage(i.files[0])});i.click()};
function imageView(){
 if(!ref){
  fill($('view'),h('div',{className:'dropzone'},h('h2',{},'参考画像から色を取り出す'),h('p',{className:'soft'},(phone?'写真やスクリーンショットを選んでください。':'ここに画像をドロップするか、選んでください。貼り付け（Ctrl+V）もできます。')+'画像は外部に送られず、保存もされません。'),btn('画像を選ぶ',chooseImage,{className:'btn solid'})));return;
 }
 const {canvas}=ref,all=[...ref.extra.map(hex=>({hex})),...ref.found.filter(f=>!ref.extra.includes(f.hex))],on=all.filter(f=>!ref.off.has(f.hex));
 canvas.onclick=e=>{const r=canvas.getBoundingClientRect(),hex=X.pick(canvas,Math.min(canvas.width-1,Math.floor((e.clientX-r.left)/r.width*canvas.width)),Math.min(canvas.height-1,Math.floor((e.clientY-r.top)/r.height*canvas.height)));if(!hex){toast('そこは透明です');return}ref.off.delete(hex);if(!ref.extra.includes(hex))ref.extra.push(hex);imageView()};
 const put=adopt=>{addColors(on.map(f=>({hex:f.hex})),adopt)};
 fill($('view'),h('div',{className:'ref'},h('div',{},canvas),h('div',{},
  h('div',{className:'bar'},h('label',{},`取り出す色数 ${ref.n}`,h('input',{type:'range',min:2,max:12,value:ref.n,onchange:e=>{ref.n=+e.target.value;ref.found=X.colorsOf(canvas,ref.n);ref.off.clear();imageView()}})),btn('別の画像',chooseImage)),
  h('p',{className:'soft',style:{marginTop:'8px'}},'画像の好きな場所を押すと、その色も加わります。いらない色は押して外せます。'),
  h('div',{className:'cands'},all.map(f=>{const yes=!ref.off.has(f.hex);return h('button',{type:'button',className:'cand','aria-pressed':String(yes),onclick:()=>{yes?ref.off.add(f.hex):ref.off.delete(f.hex);imageView()}},h('i',{style:{background:f.hex}}),h('span',{},f.hex,h('b',{},yes?'✓':'')))})),
  h('div',{className:'row'},btn(`${on.length}色を配色に追加`,()=>put(true),{className:'btn solid',disabled:!on.length}),btn('控えに追加',()=>put(false),{disabled:!on.length})))));
}

/* グラデーション */
function gradientView(){
 const q=p(),ids=[...q.defaultSet.map(s=>s.colorId),...M.reserve(q).map(c=>c.id)];
 const add=()=>{q.gradients.push({id:M.uid(),name:`グラデーション ${q.gradients.length+1}`,type:'linear',angle:90,stops:[{colorId:ids[0],position:0},{colorId:ids[1],position:1}]});commit()};
 fill($('view'),h('div',{className:'bar'},btn('グラデーションを作る',add,{disabled:ids.length<2}),h('span',{className:'soft'},ids.length<2?'色が2つ以上あると作れます。':q.gradients.length&&q.constraints.maxColors?'指定した色だけを数えています。途中の混ざった色も1色とみなす大会では注意してください。':'')),
  ...q.gradients.map(g=>gradientCard(q,g,ids)));
}
function gradientCard(q,g,ids){
 const ramp=h('div',{className:'ramp'}),show=()=>{ramp.style.background=M.css(q,g)},r=v=>Math.round(v*1000)/1000;
 const clamp=(i,v)=>Math.max(r(g.stops[i-1].position+.01),Math.min(r(g.stops[i+1].position-.01),r(v)));
 g.stops.forEach((s,i)=>{
  const end=i===0||i===g.stops.length-1,k=h('button',{type:'button',className:'knob'+(end?' end':''),style:{left:s.position*100+'%',background:M.colorOf(q,s.colorId).hex},'aria-label':`${i+1}番目の色の位置 ${Math.round(s.position*100)}%`,tabIndex:end?-1:0});
  if(!end){
   k.onpointerdown=e=>{k.setPointerCapture(e.pointerId);const from=s.position;k.onpointermove=v=>{const b=ramp.getBoundingClientRect();s.position=clamp(i,(v.clientX-b.left)/b.width);k.style.left=s.position*100+'%';show()};k.onpointerup=k.onpointercancel=()=>{k.onpointermove=k.onpointerup=k.onpointercancel=null;if(s.position!==from)commit()}};
   k.onkeydown=e=>{const d={ArrowLeft:-.01,ArrowRight:.01}[e.key];if(d){e.preventDefault();s.position=clamp(i,s.position+d);commit()}};
  }
  ramp.append(k);
 });show();
 const num=h('input',{type:'number',min:0,max:359,value:g.angle,'aria-label':'角度',onchange:()=>{const v=+num.value;if(num.value!==''&&Number.isInteger(v)&&v>=0&&v<360){g.angle=v;commit()}else{num.value=g.angle;toast('角度は0〜359の整数で入れてください')}}});
 const slide=h('input',{type:'range',min:0,max:359,value:g.angle,'aria-label':'角度',oninput:()=>{g.angle=+slide.value;num.value=g.angle;show()},onchange:commit});
 return h('div',{className:'grad'},
  h('div',{className:'head'},h('input',{value:g.name,maxLength:100,'aria-label':'グラデーションの名前',onchange:e=>{g.name=e.target.value.trim()||'グラデーション';commit()}}),btn('CSSをコピー',()=>copy(M.css(q,g),'CSS')),
   btn('複製',()=>{q.gradients.splice(q.gradients.indexOf(g)+1,0,{...structuredClone(g),id:M.uid(),name:g.name+' のコピー'});commit()}),btn('削除',()=>{q.gradients=q.gradients.filter(x=>x!==g);commit()})),
  ramp,
  h('div',{className:'stops'},g.stops.map((s,i)=>{const end=i===0||i===g.stops.length-1;return h('div',{className:'stop'},h('i',{style:{background:M.colorOf(q,s.colorId).hex}}),
   h('select',{'aria-label':`${i+1}番目の色`,onchange:e=>{s.colorId=e.target.value;commit()}},ids.map(id=>{const c=M.colorOf(q,id);return h('option',{value:id,selected:id===s.colorId},c.name||c.hex)})),
   h('input',{type:'number',min:0,max:100,step:.1,value:+(s.position*100).toFixed(1),disabled:end,'aria-label':`${i+1}番目の位置（%）`,onchange:e=>{if(e.target.value!=='')s.position=clamp(i,+e.target.value/100);commit()}}),'%',
   end?h('span'):icon(X_MARK,'この色を外す',()=>{g.stops.splice(i,1);commit()}))})),
  h('div',{className:'row'},btn('途中の色を増やす',()=>{let at=1;g.stops.forEach((s,i)=>{if(i&&s.position-g.stops[i-1].position>g.stops[at].position-g.stops[at-1].position)at=i});
    if(g.stops[at].position-g.stops[at-1].position<.021){toast('これ以上入れるすき間がありません');return}
    const free=ids.find(id=>!g.stops.some(s=>s.colorId===id))||ids[0];g.stops.splice(at,0,{colorId:free,position:r((g.stops[at].position+g.stops[at-1].position)/2)});commit()},{disabled:g.stops.length>=16}),
   btn('色の順を逆にする',()=>{g.stops=g.stops.map(s=>({...s,position:r(1-s.position)})).reverse();commit()})),
  h('div',{className:'angle'},'角度',slide,num));
}

/* 名前とメモ：PCでは色を選んでいない時の右側、それ以外では小窓に出す */
function metaFields(q){
 const name=h('input',{id:'m-name',value:q.name,maxLength:100,autocomplete:'off',onchange:()=>{const v=name.value.trim();if(!v){name.value=q.name;toast('名前を入れてください');return}if(v!==q.name){q.name=v;commit()}}});
 const before=q.note,note=h('textarea',{id:'m-note',value:q.note,maxLength:5000,rows:6,placeholder:'作品の雰囲気、使う場所、決めた理由など',oninput:()=>{q.note=note.value},onchange:()=>{if(q.note!==before)commit()}});
 return [h('label',{className:'stack'},'パレットの名前',name),h('label',{className:'stack'},'メモ',note)];
}
function meta(){
 const q=p(),f=metaFields(q),d=dialog('名前とメモ',...f,btn('OK',()=>d.close(),{className:'btn solid'}));f[0].querySelector('input').select();
}
/* 色の編集 */
let hsv=[0,0,0],shown=null;
function edit(){
 const q=p(),c=M.colorOf(q,sel),box=$('edit');
 if(!c&&phone){shown=null;fill(box);return}
 if(!c){const keep=document.activeElement?.closest?.('#edit')&&document.activeElement.id;shown=null;fill(box,h('h2',{},'名前とメモ'),metaFields(q),h('p',{className:'soft'},'色を選ぶと、ここで編集できます。'),h('p',{className:'soft'},'コードを押すとコピー、色をドラッグすると並べ替えです。'));if(keep&&$(keep))$(keep).focus();return}
 // 同じ見た目の色なら、つまみの色相を保つ（黒やグレーでも色相が0に戻らない）
 if(shown!==c.id||C.hsvToHex(hsv)!==c.hex)hsv=C.hexToHsv(c.hex);shown=c.id;
 const at=q.defaultSet.findIndex(s=>s.colorId===c.id),slot=q.defaultSet[at],keep=document.activeElement?.closest?.('#edit')&&document.activeElement.id;
 const sv=h('div',{className:'sv',tabIndex:0,role:'group','aria-label':'鮮やかさと明るさ（矢印キーで調整）'},h('b')),hue=h('input',{id:'f-hue',type:'range',className:'hue',min:0,max:359,'aria-label':'色相'});
 const nums=(ids,max,labels)=>ids.map((id,i)=>h('input',{id,type:'number',min:0,max:max[i],'aria-label':labels[i],inputMode:'numeric'}));
 const hex=h('input',{id:'f-hex',maxLength:7,'aria-label':'HEX',autocomplete:'off',spellcheck:false}),rgb=nums(['f-r','f-g','f-b'],[255,255,255],['赤','緑','青']),hs=nums(['f-h','f-s','f-v'],[359,100,100],['色相','彩度','明度']);
 const before=c.hex;
 const sync=()=>{ // 途中経過を、作り直さずに反映する
  sv.style.background=`linear-gradient(0deg,#000,transparent),linear-gradient(90deg,#fff,hsl(${hsv[0]} 100% 50%))`;sv.firstChild.style.left=hsv[1]+'%';sv.firstChild.style.top=100-hsv[2]+'%';hue.value=Math.round(hsv[0]);
  if(document.activeElement!==hex)hex.value=c.hex;C.hexToRgb(c.hex).forEach((v,i)=>rgb[i].value=v);const [,s,v]=C.roundHsv(hsv);[Math.round(hsv[0])%360,s,v].forEach((n,i)=>hs[i].value=n);
 };
 const live=v=>{hsv=v;c.hex=C.hsvToHex(v);sync();strips();info();if(tab!=='image')tab==='gradient'?gradientView():paint()};
 const done=()=>{if(c.hex!==before)commit()};
 sv.onpointerdown=e=>{sv.setPointerCapture(e.pointerId);const f=v=>{const r=sv.getBoundingClientRect(),k=n=>Math.max(0,Math.min(100,n));live([hsv[0],k((v.clientX-r.left)/r.width*100),k(100-(v.clientY-r.top)/r.height*100)])};f(e);sv.onpointermove=f;sv.onpointerup=sv.onpointercancel=()=>{sv.onpointermove=sv.onpointerup=sv.onpointercancel=null;done()}};
 sv.id='f-sv';sv.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!d)return;e.preventDefault();const k=e.shiftKey?10:1,b=n=>Math.max(0,Math.min(100,n));live([hsv[0],b(hsv[1]+d[0]*k),b(hsv[2]+d[1]*k)])};sv.onkeyup=done;
 hue.oninput=()=>live([+hue.value,hsv[1],hsv[2]]);hue.onchange=done;
 const setHex=v=>{c.hex=v;hsv=C.hexToHsv(v);if(v!==before)commit();else sync()};
 hex.onkeydown=e=>{if(e.key==='Enter')hex.blur()};
 hex.onchange=()=>{const v=C.normalizeHex(hex.value);if(v)setHex(v);else{toast('カラーコードは #00E5FF の形で入れてください');hex.value=c.hex}};hex.onblur=()=>{hex.value=c.hex};
 const numbers=(list,max,f,name)=>list.forEach(n=>n.onchange=()=>{const v=list.map(x=>x.value===''?NaN:+x.value);if(v.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=max[i]))f(v);else{toast(`${name}は ${max.map(m=>'0〜'+m).join('、')} の整数で入れてください`);sync()}});
 numbers(rgb,[255,255,255],v=>setHex(C.rgbToHex(v)),'RGB');numbers(hs,[359,100,100],v=>{hsv=v;c.hex=C.hsvToHex(v);if(c.hex!==before)commit();else sync()},'HSV');
 const twin=q.colors.find(o=>o!==c&&o.hex===c.hex),ban=q.constraints.bannedColors.find(b=>b.hex===c.hex);
 if(phone){
  const act=(t,f,off)=>btn(t,f,{disabled:!!off}),more=h('details',{open:edit.more,ontoggle:()=>{edit.more=more.open}},h('summary',{},'数値・名前・メモ'),
   h('div',{className:'f'},'RGB',h('div',{className:'three'},rgb),btn('コピー',()=>copy(C.rgbText(c.hex)))),
   h('div',{className:'f'},'HSV',h('div',{className:'three'},hs),btn('コピー',()=>copy(C.hsvText(c.hex)))),
   h('label',{className:'stack'},'色の名前',h('input',{id:'f-name',value:c.name,maxLength:100,placeholder:'なくてもOK',onchange:e=>{c.name=e.target.value.trim();commit()}})),
   h('label',{className:'stack'},'この色のメモ',h('input',{id:'f-note',value:c.note,maxLength:500,placeholder:'なくてもOK',onchange:e=>{c.note=e.target.value.trim();commit()}})));
  const spare=M.reserve(q),y=box.scrollTop;
  fill(box,h('div',{className:'hexrow'},hex,btn('コピー',()=>copy(c.hex))),
   (ban||twin)&&h('p',{className:ban?'warn':'soft'},ban?`⚠ 禁止色です${ban.reason?`（${ban.reason}）`:''}`:'同じ色がもう1つあります'),sv,hue,
   slot?h('div',{className:'roles',role:'group','aria-label':'用途'},Object.entries(M.ROLES).map(([k,t])=>btn(t,()=>{slot.role=k;commit()},{'aria-pressed':String(k===slot.role)}))):h('p',{className:'soft'},'控えの色です。色数には数えません。'),
   h('div',{className:'acts'},slot&&icon(LEFT,'前へ',()=>{M.move(q.defaultSet,at,at-1);commit()},{disabled:at===0}),slot&&icon(RIGHT,'後ろへ',()=>{M.move(q.defaultSet,at,at+1);commit()},{disabled:at===q.defaultSet.length-1}),
    act('複製',()=>{const n=M.addColor(q,c.hex,{name:c.name,adopt:false});if(slot)q.defaultSet.splice(at+1,0,{colorId:n.id,role:slot.role});sel=n.id;commit()}),
    slot?act('控えへ',()=>{M.release(q,c.id);sel=M.used(q)[Math.min(at,q.defaultSet.length-1)]?.color.id??c.id;commit();toast('控えにしました。色数には数えません')}):act('配色に入れる',()=>{M.adopt(q,c.id);commit()}),act('削除',removeSelected)),
   spare.length>0&&h('div',{className:'spare'},h('span',{className:'soft'},'控え'),spare.map(s=>h('button',{type:'button',className:'chip'+(s.id===sel?' on':''),style:{background:s.hex},'aria-label':`控えの色 ${s.name||s.hex}`,onclick:()=>select(s.id)}))),more);
  sync();box.scrollTop=y;if(keep&&$(keep))$(keep).focus({preventScroll:true});return;
 }
 fill(box,
  h('div',{className:'head'},h('h2',{},slot?`${at+1}番目の色`:'控えの色'),h('div',{className:'row'},slot&&icon(LEFT,'前へ',()=>{M.move(q.defaultSet,at,at-1);commit()},{disabled:at===0}),slot&&icon(RIGHT,'後ろへ',()=>{M.move(q.defaultSet,at,at+1);commit()},{disabled:at===q.defaultSet.length-1}),icon(X_MARK,'閉じる',()=>select(null)))),
  sv,hue,
  h('div',{className:'f'},'HEX',hex,btn('コピー',()=>copy(c.hex))),
  h('div',{className:'f'},'RGB',h('div',{className:'three'},rgb),btn('コピー',()=>copy(C.rgbText(c.hex)))),
  h('div',{className:'f'},'HSV',h('div',{className:'three'},hs),btn('コピー',()=>copy(C.hsvText(c.hex)))),
  ban&&h('p',{className:'warn'},`⚠ 禁止色です${ban.reason?`（${ban.reason}）`:''}`),twin&&h('p',{className:'soft'},'同じ色がこのパレットにもう1つあります。色数は1色として数えます。'),
  h('div',{className:'g2'},h('label',{},'色の名前',h('input',{id:'f-name',value:c.name,maxLength:100,placeholder:'なくてもOK',onchange:e=>{c.name=e.target.value.trim();commit()}})),
   slot&&h('label',{},'用途',h('select',{id:'f-role',onchange:e=>{slot.role=e.target.value;commit()}},Object.entries(M.ROLES).map(([k,t])=>h('option',{value:k,selected:k===slot.role},t))))),
  h('label',{className:'stack'},'この色のメモ',h('input',{id:'f-note',value:c.note,maxLength:500,placeholder:'なくてもOK',onchange:e=>{c.note=e.target.value.trim();commit()}})),
  h('div',{className:'row'},eyeBtn('画面から拾う',setHex),
   btn('複製',()=>{const n=M.addColor(q,c.hex,{name:c.name,adopt:false});if(slot)q.defaultSet.splice(at+1,0,{colorId:n.id,role:slot.role});sel=n.id;commit()}),
   slot?btn('控えにする',()=>{M.release(q,c.id);commit();toast('控えにしました。色数には数えません')}):btn('配色に入れる',()=>{M.adopt(q,c.id);commit()}),
   btn('削除',removeSelected,{title:'Delete・BackSpaceキーでも消せます'})));
 sync();if(keep&&$(keep))$(keep).focus();
}

/* ---------- 小窓 ---------- */
function dialog(title,...body){
 const d=$('dlg');fill(d,h('div',{className:'head'},h('h2',{},title),icon(X_MARK,'閉じる',()=>d.close())),...body);if(!d.open)d.showModal();return d;
}
$('dlg').addEventListener('close',()=>{if(snap()!==last)commit()});
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg')){const r=$('dlg').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('dlg').close()}});
function rules(){
 const q=p(),k=q.constraints,again=()=>{commit();rules()};
 const max=h('input',{type:'number',min:1,value:k.maxColors??'',placeholder:'なし','aria-label':'色数の上限',style:{width:'90px'},onchange:()=>{const v=+max.value;if(max.value==='')k.maxColors=null;else if(Number.isInteger(v)&&v>0)k.maxColors=v;else toast('上限は1以上の整数で入れてください');again()}});
 const hex=h('input',{placeholder:'#FF0000',maxLength:7,'aria-label':'禁止色のコード',style:{width:'110px'}}),why=h('input',{placeholder:'理由（なくてもOK）',maxLength:200,'aria-label':'禁止の理由',style:{flex:1,minWidth:'140px',width:'auto'}});
 dialog('色数のルール',h('p',{className:'soft'},'大会などで使える色が決まっている時に設定します。超えると知らせますが、作業や書き出しは止めません。'),
  h('div',{className:'row'},h('b',{},'使える色数の上限'),max,'色'),
  h('label',{className:'check'},h('input',{type:'checkbox',checked:k.includeBlack,onchange:e=>{k.includeBlack=e.target.checked;again()}}),'黒（#000000）も1色と数える'),h('hr'),
  h('h3',{},'使ってはいけない色'),...k.bannedColors.map(b=>h('div',{className:'ban'},h('i',{style:{background:b.hex}}),b.hex,h('span',{className:'soft'},b.reason),icon(X_MARK,b.hex+' を外す',()=>{k.bannedColors=k.bannedColors.filter(x=>x!==b);again()}))),
  h('form',{className:'row',onsubmit:e=>{e.preventDefault();const v=C.normalizeHex(hex.value);if(!v){toast('カラーコードは #FF0000 の形で入れてください');return}if(k.bannedColors.some(b=>b.hex===v)){toast('すでに登録されています');return}k.bannedColors.push({id:M.uid(),hex:v,reason:why.value.trim()});again()}},hex,why,h('button',{className:'btn'},'追加')),h('hr'),
  h('p',{className:'soft'},'数えるのは、配色とグラデーションに指定した色です。控えの色は数えません。完成した映像の中の色数を調べるものではないので、大会の規定は別に確認してください。'));
}
function removeSelected(){
 const c=M.colorOf(p(),sel);if(!c)return;const at=p().defaultSet.findIndex(s=>s.colorId===c.id);const g=M.gradientsWith(p(),c.id);
 if(!M.removeColor(p(),c.id)){toast(`「${g[0].name}」で使っているので削除できません`);return}
 sel=phone&&at>=0?p().defaultSet[Math.min(at,p().defaultSet.length-1)]?.colorId??null:null;commit();toast(`${c.name||c.hex} を削除しました（${matchMedia('(pointer:coarse)').matches?'元に戻すボタン':/Mac/.test(navigator.platform)?'⌘+Z':'Ctrl+Z'}で戻せます）`);
}
function addMany(){
 const area=h('input',{placeholder:'#FF0000, #00E5FF, FFD27A …',maxLength:5000,'aria-label':'カラーコード',autocomplete:'off'}),others=palettes.filter(q=>q.id!==cur&&q.colors.length),picked=new Map(),go=btn('選んだ色を追加',()=>{$('dlg').close();addColors([...picked.values()])},{className:'btn solid',disabled:true});
 dialog('まとめて追加',h('form',{className:'stack',onsubmit:e=>{e.preventDefault();const f=C.findHexes(area.value);if(!f.length){toast('カラーコードを読み取れませんでした');return}$('dlg').close();addColors(f.map(hex=>({hex})))}},h('h3',{},'カラーコードを貼り付ける'),h('div',{className:'row',style:{flexWrap:'nowrap'}},area,h('button',{className:'btn'},'追加'))),
  others.length>0&&h('hr'),others.length>0&&h('h3',{},'ほかのパレットから選ぶ'),
  ...others.map(q=>h('div',{className:'stack'},h('span',{},q.name),h('div',{className:'from'},q.colors.map(c=>{const b=h('button',{type:'button',className:'chip',style:{background:c.hex},title:c.name||c.hex,'aria-label':c.name||c.hex,'aria-pressed':'false',onclick:()=>{picked.has(c.id)?picked.delete(c.id):picked.set(c.id,{hex:c.hex,name:c.name});b.setAttribute('aria-pressed',String(picked.has(c.id)));go.disabled=!picked.size}});return b})))),others.length>0&&go);
}
let png={kind:'sheet',bg:'#000000',gradients:true};
function exporter(){
 const q=p(),pv=h('div',{className:'pv'}),note=h('p',{className:'warn'}),how=h('p',{className:'soft'}),draw=()=>{pv.replaceChildren(E.drawPng(q,png));const w=M.warnings(q);note.textContent=png.kind==='chips'&&w.length?'⚠ '+w.join('、'):'';note.hidden=!note.textContent;how.textContent=png.kind==='chips'?'作品やメンバーに渡す時は「名前とコード付き」がおすすめです。LINEなどで画質が落ちると、色だけの画像からは読み込めなくなります。':'この1枚に配色のデータも入っています。作品やこのツールで読み込むと、同じ配色を呼び出せます。下の白黒のマス目は切り取らないでください。'};
 const seg=(key,opts)=>{const box=h('div',{className:'seg'}),up=()=>fill(box,...opts.map(([v,t])=>btn(t,()=>{png[key]=v;up();draw()},{'aria-pressed':String(png[key]===v)})));up();return box};
 dialog('書き出し',h('h3',{},'色見本の画像（PNG）'),pv,note,
  h('div',{className:'row'},seg('kind',[['sheet','名前とコード付き'],['chips','色だけ（スポイト用）']]),seg('bg',[['#000000','黒'],['#FFFFFF','白']])),
  q.gradients.length>0&&h('label',{className:'check'},h('input',{type:'checkbox',checked:png.gradients,onchange:e=>{png.gradients=e.target.checked;draw()}}),'グラデーションも入れる'),
  btn('PNGを保存',async()=>{const b=await E.pngBlob(q,pv.firstChild);b?send(b,E.fileName(q.name+(png.kind==='chips'?'_色見本':'_配色表'),'png')):toast('画像を作れませんでした')},{className:'btn solid'}),how,
  q.defaultSet.length>0&&!phoneUI()&&h('hr'),q.defaultSet.length>0&&!phoneUI()&&workPicker(q));
 draw();
}
// 作品を1つ選んで、この配色で開く（作品が増えても1行のまま）
const phoneUI=()=>matchMedia('(pointer:coarse) and (max-width:600px)').matches;
let work='No.T-0004_Shockwave/';
function workPicker(q){
 const box=h('div',{className:'pick'},h('span',{},'この配色で作品を開く'));
 import('../No.0000_Home/catalog.js').then(({works})=>{
  const groups=new Map;for(const w of works)if(w.id.startsWith('T-')){const to=w.links.find(l=>l.main).href;if(!groups.has(w.category))groups.set(w.category,[]);groups.get(w.category).push([to,`${w.no} ${w.name} ${w.ja}`])}
  const choose=h('select',{'aria-label':'作品',onchange:()=>{work=choose.value}},[...groups].map(([label,l])=>h('optgroup',{label},l.map(([to,t])=>h('option',{value:to,selected:to===work},t)))));
  box.append(choose,btn('開く',()=>{if(timer)flush();window.open(`../${work}?palette=${encodeURIComponent(q.id)}${matchMedia('(pointer:coarse)').matches?'&ui=tablet':''}`,'_blank','noopener')}));
 }).catch(()=>box.append(h('span',{className:'soft'},'作品の一覧を読み込めませんでした')));
 return box;
}
// PNGに入っている配色を、パレットの形にする。なければ null
async function fromImage(file){
 const r=await readPaletteImage(file);if(!r)return null;if(r.json)return M.parse(r.json);
 const q=M.newPalette(r.name||'読み込んだ配色');for(const {hex,role} of r.colors){M.addColor(q,hex);q.defaultSet.at(-1).role=role}return [q];
}
function importFile(){
 const i=h('input',{type:'file',accept:'image/png,image/jpeg,image/webp,.json,application/json',onchange:()=>void readFile(i.files[0])});i.click();
}
async function readFile(f){
 if(!f)return;let got;
 try{
  if(f.type.startsWith('image/')){got=await fromImage(f);if(!got)throw new Error('この画像には配色データがありません。このツールで書き出した画像を、切り取らずに選んでください。写真から色を取り出す時は「画像から取り出す」を使ってください。')}
  else{if(f.size>M.MAX_BYTES)throw new Error('ファイルが大きすぎます（10MBまで）');got=M.parse(await f.text())}
  if(!got.length)throw new Error('パレットが入っていません');
 }catch(e){dialog('読み込めませんでした',h('p',{},e.message),h('p',{className:'soft'},'今あるパレットは変わっていません。'));return}
 confirmImport(got);
}
function confirmImport(got){
 closeList();dialog('読み込む内容',h('p',{className:'soft'},'今あるパレットは残したまま、新しいパレットとして追加します。'),...got.map(q=>h('div',{className:'pal'},h('div',{className:'mini'},M.used(q).map(s=>h('i',{style:{background:s.color.hex}}))),h('p',{style:{padding:'6px 10px'}},`${q.name}（${q.colors.length}色）`))),
  btn(`${got.length}個のパレットを追加`,()=>{const names=new Set(palettes.map(q=>q.name)),made=got.map(q=>M.clone(q,names.has(q.name)?q.name+'（読み込み）':q.name));palettes.unshift(...made);cur=made[0].id;sel=null;commit();$('dlg').close();toast('読み込みました')},{className:'btn solid'}));
}

/* ---------- 画面全体の操作 ---------- */
$('b-pal').onclick=()=>$('b-list').click();$('b-list').onclick=()=>{$('list').classList.add('open');render()};$('shade').onclick=closeList;$('b-undo').onclick=doUndo;$('b-redo').onclick=doRedo;$('b-export').onclick=exporter;
$('name').onchange=()=>{const v=$('name').value.trim();if(v)p().name=v;$('name').value=p().name;commit()};$('name').onkeydown=e=>{if(e.key==='Enter')$('name').blur()};
const typing=()=>document.activeElement?.matches('input:not([type=range],[type=checkbox]),textarea');
// 書きかけの文字がある入力欄では、Ctrl+Zは文字の取り消しに使う。書きかけがなければ、配色の操作を元に戻す
let field=null,start='';addEventListener('focusin',e=>{field=e.target;start=field.value});addEventListener('change',e=>{if(e.target===field)start=field.value});
const halfway=()=>typing()&&document.activeElement===field&&field.value!==start;
addEventListener('keydown',e=>{
 if($('dlg').open)return;
 if(e.isComposing)return;const at=document.activeElement;
 if(e.ctrlKey||e.metaKey){
  const k=e.key==='Process'?e.code.slice(-1).toLowerCase():e.key.toLowerCase(),back=k==='z'&&!e.shiftKey; // 日本語入力がオンの時は key が Process になる
  if(e.altKey||(k!=='z'&&k!=='y')||halfway())return;e.preventDefault();if(down)return;
  back?doUndo():doRedo();if(at===$('name')){at.value=start=p().name}
 }
 else if((e.key==='Delete'||e.key==='Backspace')&&sel&&!typing()&&!at?.matches('.knob')){e.preventDefault();if(!e.repeat&&!down)removeSelected()}
 else if(sel&&!phoneSheet()&&!e.altKey&&/^[#0-9a-f]$/i.test(e.key)&&!typing()&&!at?.matches('select')){$('f-hex').focus();$('f-hex').select()}
 else if(e.key==='Escape'){if($('list').classList.contains('open'))closeList();else if(sel&&!typing())select(null)}
});
addEventListener('paste',e=>{
 if($('dlg').open)return;const file=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));if(file){e.preventDefault();useImage(file);return}
 if(typing())return;const f=C.findHexes(e.clipboardData.getData('text'));if(f.length)addColors(f.map(hex=>({hex})));
});
addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files')){e.preventDefault();$('view').querySelector('.dropzone')?.classList.add('over')}});
addEventListener('dragleave',e=>{if(!e.relatedTarget)$('view').querySelector('.dropzone')?.classList.remove('over')});
addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();useImage(e.dataTransfer.files[0])}});
addEventListener('pagehide',()=>{if(timer)flush()});
S.onOtherTab(()=>{if(timer||undo.length)conflict();else location.reload()});

const got=S.load();palettes=got.palettes;if(!palettes.length)palettes=[M.newPalette(autoName())];
cur=[...palettes].sort((a,b)=>a.updatedAt<b.updatedAt?1:-1)[0].id;last=snap();render();state(got.palettes.length?'保存済み':'');
if(got.unavailable)banner('このブラウザは保存を許可していません。作った配色はファイルに保存してください。');
if(got.broken){blocked=true;state('未保存');banner('保存されていたデータを読めませんでした。',['元のデータをファイルに残す',()=>send(new Blob([got.broken],{type:'application/json'}),'ColorPalettes_元のデータ.json')],['新しく始める',()=>flush(true)])}
