// Art Factory Studio V2：After Effectsに近い操作の編集画面。
// メニュー・ダイアログ・値の入力・エフェクトコントロール・タイムラインを提供する。データはkeyframes.js、再生はtransport.jsが持つ。
import {EASES,isHold,parseTime,timecode} from './keyframes.js?v=20261231-14';
import {normalizeHex} from './palette.js?v=20261228-3';

export function h(tag,props={},...children){
 const e=document.createElement(tag);
 for(const [k,v] of Object.entries(props)){
  if(v===undefined||v===null)continue;
  if(k.startsWith('on'))e.addEventListener(k.slice(2),v);
  else if(k==='class')e.className=v;
  else if(k==='text')e.textContent=v;
  else if(k in e&&k!=='list')e[k]=v;else e.setAttribute(k,v);
 }
 if(tag==='button'&&!props.type)e.type='button';
 e.append(...children.filter(c=>c!==null&&c!==undefined));return e;
}

// ---------- メニュー ----------
// items: {label,run,disabled,checked,hint} または '-'（区切り）
let opened=null;
export function closeMenu(){opened?.el.remove();opened?.owner?.setAttribute('aria-expanded','false');opened=null}
export function openMenu(items,x,y,owner=null){
 closeMenu();
 const el=h('div',{class:'v2-menu',role:'menu'});
 for(const it of items){
  if(it==='-'){el.append(h('hr'));continue}
  if(!it)continue;
  if(!it.run){el.append(h('div',{class:'v2-menu-title',text:it.label}));continue}
  el.append(h('button',{role:'menuitem',disabled:!!it.disabled,onclick(){closeMenu();it.run()}},h('i',{text:it.checked?'✓':''}),h('span',{text:it.label}),h('small',{text:it.hint||''})));
 }
 (document.fullscreenElement||document.body).append(el);
 const r=el.getBoundingClientRect();
 el.style.left=Math.max(4,Math.min(x,innerWidth-r.width-4))+'px';
 el.style.top=Math.max(4,y+r.height>innerHeight-4?Math.max(4,owner?innerHeight-r.height-4:y-r.height):y)+'px';
 owner?.setAttribute('aria-expanded','true');opened={el,owner};
}
addEventListener('pointerdown',e=>{if(opened&&!opened.el.contains(e.target)&&!opened.owner?.contains(e.target))closeMenu()},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&opened)closeMenu()});
addEventListener('blur',closeMenu);
// menus: [名前, ()=>items][]
export function createMenuBar(root,menus){
 for(const [label,items] of menus){
  const show=b=>{const r=b.getBoundingClientRect();openMenu(items(),r.left,r.bottom,b)};
  root.append(h('button',{class:'v2-menubar-item','aria-haspopup':'menu','aria-expanded':'false',text:label,
   onclick(){opened?.owner===this?closeMenu():show(this)},
   onpointerenter(e){if(e.pointerType==='mouse'&&opened?.owner?.parentElement===root&&opened.owner!==this)show(this)}}));
 }
}

// ---------- ダイアログ ----------
export function dialog(title,body,buttons){
 return new Promise(resolve=>{
  const d=h('dialog',{class:'v2-dialog'}),form=h('form',{method:'dialog'},h('h2',{text:title}),...body);
  const row=h('div',{class:'v2-dialog-buttons'});let done=false;
  const finish=v=>{if(done)return;done=true;d.close();d.remove();resolve(v)};
  for(const [label,value,cls] of buttons)row.append(h('button',{type:value===true?'submit':'button',class:cls||'',text:label,onclick:value===true?undefined:()=>finish(value)}));
  form.append(row);form.addEventListener('submit',e=>{e.preventDefault();if(form.reportValidity())finish(true)});
  d.addEventListener('keydown',e=>e.stopPropagation());// 作品や録画のショートカットを動かさない
  d.addEventListener('cancel',e=>{e.preventDefault();finish(false)});
  d.append(form);document.body.append(d);d.showModal();
 });
}
export const ask=(title,text,ok='OK')=>dialog(title,[h('p',{text})],[['キャンセル',false],[ok,true,'main']]);

// ---------- 値の入力 ----------
let gestures=0;
const digitsOf=p=>p.digits??(p.type==='int'||p.type==='seed'?0:Math.max(0,Math.ceil(-Math.log10(p.step||.01)-1e-9)));
export const format=(p,v)=>{
 switch(p.type){
  case 'text':return v||'（なし）';
  case 'points':return v.length+'点';
  case 'data':return p.format?p.format(v):'';
  case 'bool':return p.labels?p.labels[+v]:v?'オン':'オフ';
  case 'enum':return p.options.find(o=>o[0]===v)?.[1]??String(v);
  case 'vec':return v.map(x=>x.toFixed(digitsOf(p))).join(', ');
  case 'colors':return v.join(' ');
  case 'color':return v;
  default:return p.format?p.format(v):v.toFixed(digitsOf(p))+(p.unit||'');
 }
};
// 数値の最小の刻み（画面に出る桁）と、1px動かした時に変わる量。
// どの設定も、およそ200pxで端から端まで届き、少し動かしただけで必ず数字が変わる速さにそろえる（%と角度はAfter Effectsと同じ1pxで約1）
const unitOf=p=>p.percent||p.type==='int'||p.type==='seed'?1:10**-digitsOf(p);
const rateOf=p=>{
 const u=unitOf(p),[a,b]=p.soft||[p.min,p.max],span=(b-a)*(p.percent?100:1);
 if(p.type==='vec')return Math.max(u,p.scrub||0);
 if(p.type==='seed'||!(span>0&&span<Infinity)||p.type==='number'&&u===1&&span>=1000)return u; // シードと、画面の座標（px）は1pxで1
 const fast=Math.max(u,span/200);return p.type==='int'?Math.min(fast,Math.max(.2,span/40)):Math.min(fast,u*10,span/40);
};
// つまみの刻み。粗いと、つまみが飛び飛びに動いて遅れて見える
const slideOf=p=>p.type==='int'?p.step:Math.min(p.step||1,p.percent?.01:unitOf(p));
// 青い数値：左右ドラッグで増減（Shiftで10倍、Ctrl/⌘で1/10）、クリックで直接入力
export function hotNumber({label,show,get,set,step=1,rate=step,parse=t=>{const v=Number(String(t).normalize('NFKC').replace(/[^\d.+-]/g,''));return Number.isFinite(v)&&/\d/.test(t)?v:null},scrub=true,cls=''}){
 const el=h('span',{class:'v2-hot '+cls,tabIndex:0,role:'spinbutton','aria-label':label,title:label+'：ドラッグで増減、クリックで直接入力'});
 let input=null,down=null;
 function open(){
  if(input)return;
  const old=String(get());
  input=h('input',{class:'v2-hot-input '+cls,type:'text',value:old,'aria-label':label,autocomplete:'off'});
  let closed=false;
  const end=(save,refocus)=>{
   if(closed)return;
   const v=save&&input.value!==old?parse(input.value):undefined;
   if(v===null&&refocus){input.setAttribute('aria-invalid','true');input.select();return}
   closed=true;const box=input;input=null;box.replaceWith(el);if(refocus)el.focus();
   if(v!==undefined&&v!==null)set(v,`${label}#${++gestures}`);
  };
  input.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();if(!e.isComposing)end(true,true)}else if(e.key==='Escape'){e.preventDefault();end(false,true)}});
  input.addEventListener('blur',()=>end(true,false));
  el.replaceWith(input);input.focus();input.select();
 }
 // 動きと離した合図はwindowで受ける。描画が重くて処理が遅れても、途中で表示が作り直されても、ドラッグが切れない
 el.addEventListener('pointerdown',e=>{
  if(e.button||down)return;e.stopPropagation();down={id:e.pointerId,x:e.clientX,y:e.clientY,v:Number(get()),moved:false,tag:`${label}#${++gestures}`,sum:0,last:e.clientX};
  try{el.setPointerCapture(e.pointerId)}catch{}
  addEventListener('pointermove',move,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
 });
 const move=e=>{
  if(!down||e.pointerId!==down.id||!scrub)return;
  if(e.pointerType==='mouse'&&!(e.buttons&1)){up(e);return} // 離した合図が届かなかった時
  if(!down.moved&&Math.abs(e.clientX-down.x)<2)return;
  if(!down.moved){down.moved=true;document.body.classList.add('v2-scrubbing')}
  down.sum+=(e.clientX-down.last)*(e.shiftKey?10:e.ctrlKey||e.metaKey?.1:1);down.last=e.clientX;
  const v=Number((down.v+Math.round(down.sum*rate/step)*step).toFixed(6));if(v!==down.now){down.now=v;set(v,down.tag)}
 };
 const up=e=>{if(!down||e.pointerId!==down.id)return;removeEventListener('pointermove',move,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',up,true);const click=!down.moved&&e.type==='pointerup';down=null;document.body.classList.remove('v2-scrubbing');if(click)open()};
 el.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();open()}
  else if(scrub&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();set(Number((Number(get())+(e.key==='ArrowUp'?1:-1)*step*(e.shiftKey?10:1)).toFixed(6)),`${label}#key`)}
 });
 return {el,update(){const t=show();if(el.textContent!==t)el.textContent=t}};
}
// 1つの設定の値。型に合った入力欄を作る。edit(値,まとめて元に戻すための印)
export function valueField(p,{get,edit}){
 const box=h('span',{class:'v2-value v2-value-'+p.type});
 if(p.type==='data')return {el:box,update(v){const t=format(p,v);if(box.textContent!==t)box.textContent=t}};
 if(p.type==='text'){
  const input=h('input',{class:'v2-text',type:'text',maxLength:p.max||200,spellcheck:false,autocomplete:'off','aria-label':p.label,onkeydown(e){e.stopPropagation();if(e.key==='Enter'&&!e.isComposing)input.blur()},oninput(){const bad=p.invalid?.(input.value);input.setAttribute('aria-invalid',String(!!bad));input.title=bad||'';if(!bad)edit(input.value,p.id+'#text')}});
  box.append(input);return {el:box,update(v){if(document.activeElement!==input&&input.value!==v){input.value=v;input.setAttribute('aria-invalid','false')}}};
 }
 if(p.type==='points'){
  let n=-1,fields=[];
  return {el:box,update(v){
   if(n!==v.length){n=v.length;fields=v.flatMap((q,i)=>q.map((_,j)=>hotNumber({label:`${p.label} ${i+1} ${p.axes?.[j]||'XYZ'[j]}`,step:p.step||1,show:()=>(get()[i]?.[j]??0).toFixed(p.digits||0),get:()=>+(get()[i]?.[j]??0).toFixed(p.digits||0),set(x,t){const now=get().map(q=>[...q]);if(now[i]){now[i][j]=x;edit(now,t)}}})));const size=p.size||2;box.replaceChildren(...fields.flatMap((f,i)=>i%size?[',',f.el]:[h('small',{text:(i?' ':'')+(i/size+1)+':'}),f.el]))}
   for(const f of fields)f.update()}};
 }
 if(p.type==='bool'&&!p.labels){
  const c=h('input',{type:'checkbox','aria-label':p.label,onchange(){edit(c.checked)}}),t=h('span');
  box.append(h('label',{},c,t));
  return {el:box,update(v){c.checked=v;t.textContent=v?'オン':'オフ'}};
 }
 if(p.type==='bool'||p.type==='enum'){
  const options=p.type==='bool'?[[false,p.labels[0]],[true,p.labels[1]]]:p.options;
  const s=h('select',{'aria-label':p.label,onchange(){const v=options[s.selectedIndex][0];s.blur();if(edit(v)===false)update(get())}},...options.map(o=>h('option',{text:o[1]})));
  const update=v=>{const i=options.findIndex(o=>o[0]===v);if(s.selectedIndex!==i)s.selectedIndex=i};
  box.append(s);return {el:box,update};
 }
 if(p.type==='color'||p.type==='colors'){
  const single=p.type==='color';let list=null,cells=[];
  const change=(i,c,tag)=>{const now=single?[get()]:get().slice();now[i]=c;edit(single?c:now,tag)};
  function build(n){
   cells=[];box.replaceChildren();
   for(let i=0;i<n;i++){
    const name=p.label+(single?'':' '+(i+1));let tag='';
    const pick=h('input',{type:'color',class:'v2-swatch','aria-label':name+' カラーピッカー',onpointerdown(){tag=`${p.id}#${++gestures}`},oninput(){change(i,normalizeHex(pick.value),tag||p.id+'#pick')}});
    let hex=null;
    if(single)hex=hotNumber({label:name+' カラーコード',cls:'v2-hex',scrub:false,show:()=>get(),get,set:(v,t)=>edit(v,t),parse:normalizeHex});
    cells.push({pick,hex});box.append(pick);if(hex)box.append(hex.el);
   }
   list=n;
  }
  return {el:box,update(v){
   const now=single?[v]:v;if(list!==now.length)build(now.length);
   now.forEach((c,i)=>{const k=c.toLowerCase();if(cells[i].pick.value!==k)cells[i].pick.value=k;cells[i].hex?.update()});
  }};
 }
 const count=p.type==='vec'?p.labels.length:1,digits=digitsOf(p);
 const fields=Array.from({length:count},(_,i)=>{
  const one=()=>p.type==='vec'?get()[i]:get();
  const f=hotNumber({label:p.label+(p.type==='vec'?' '+p.labels[i]:''),step:unitOf(p),rate:rateOf(p),
   show:()=>p.type==='vec'?one().toFixed(digits):format(p,one()),
   get:()=>p.percent?+(one()*100).toFixed(2):+one().toFixed(Math.max(digits,p.type==='vec'?3:digits)),
   set(v,t){if(p.type==='vec'){const now=get().slice();now[i]=v;edit(now,t)}else edit(p.percent?v/100:v,t)}});
  box.append(f.el);if(i<count-1)box.append(',');
  return f;
 });
 return {el:box,update(){for(const f of fields)f.update()}};
}

// ---------- 1回の操作のまとまり ----------
// 押してから離すまでと、続けて回したホイールを、After Effectsと同じく「元に戻す」1回分にする。
// スライダー・数値・プレビュー上のドラッグなど、どの作品の操作にも効く
function trackGestures(kf){
 const held=new Set;let timer=0,wheel=0,turned=0;
 const start=()=>{clearTimeout(timer);wheel=0;kf.gesture=++gestures},end=()=>{clearTimeout(timer);wheel=0;held.clear();kf.gesture=0};
 const on=(type,f)=>addEventListener(type,f,{capture:true,passive:true});
 on('pointerdown',e=>{if(e.isPrimary)held.clear();if(!held.size)start();held.add(e.pointerId)});
 // 離した時の処理で値を決める作品もあるので、それが済んでから区切る
 const up=e=>{if(held.delete(e.pointerId)&&!held.size){clearTimeout(timer);timer=setTimeout(end)}};
 on('pointerup',up);on('pointercancel',up);
 on('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons&&held.size)end()}); // 離した合図が届かなかった時
 // 描画が重くて処理が遅れても区切れないよう、実際に回した時刻の間隔で見る
 on('wheel',e=>{if(held.size)return;clearTimeout(timer);if(!wheel||e.timeStamp-turned>600){start();wheel=kf.gesture}kf.gesture=wheel;turned=e.timeStamp;timer=setTimeout(()=>{kf.gesture=0},600)});
 on('keydown',e=>{if(!['Shift','Control','Alt','Meta'].includes(e.key))end()});
 addEventListener('blur',end);
}

// ---------- 編集の共通処理（タイムラインとエフェクトコントロールの両方が使う） ----------
export function createEditing({kf,transport,toast=()=>{},guard=()=>true,companion=()=>({}),length=()=>0,remap=()=>null}){
 trackGestures(kf);
 const api={
  kf,transport,toast,
  // 値の変更。guardがfalseを返した変更は受け付けない。companionは同時に変えるべき設定を足す
  edit(changes,tag=null){
   if(kf.locked)return false;
   const all={...companion(changes),...changes};
   if(!guard(all))return false;
   if(transport.playing&&Object.keys(all).some(kf.isAnimated))transport.stop();
   return kf.edit(all,transport.frame,tag,length(all),remap(all));
  },
  async toggle(id){
   if(!kf.isAnimated(id)){kf.enable(id,transport.frame);return}
   const n=kf.keys(id).length;
   if(await ask('アニメーションをオフにしますか？',`「${kf.map.get(id).label}」のキーフレーム${n}個を削除し、今の値を固定値として残します。`,'オフにする'))kf.disable(id,transport.frame);
  },
  toggleKey(id){const f=transport.frame;if(kf.keyAt(id,f))kf.removeKeys([[id,f]]);else kf.addKeys(id,f)},
  jump(id,dir){
   const keys=kf.keys(id),f=transport.frame,k=dir>0?keys.find(k=>k.frame>f):keys.findLast(k=>k.frame<f);
   if(k){transport.stop();void transport.seek(k.frame)}
  },
  resetValue(id){api.edit({[id]:structuredClone(kf.map.get(id).value)})},
  async setDuration(n){
   if(!Number.isFinite(n))return;
   const lost=kf.keysBeyond(n);
   if(lost&&!await ask('尺を短くしますか？',`新しい尺の外にあるキーフレーム${lost}個を削除します。`,'短くする'))return;
   kf.setDuration(n);
  }
 };
 return api;
}
const watch=(id,on)=>{const b=h('button',{class:'v2-watch',title:'アニメーション（キーフレーム）のオン/オフ'});b.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="9" r="5.2"/><path d="M8 9V5.8M6.3 1.6h3.4M8 1.6v2.2M12.2 4.2l1 1"/></svg>';b.onclick=()=>on(id);return b};

// ---------- エフェクトコントロール ----------
// groups: {id,label,params:[id または {el,show(values)}],extra:追加の要素,open}
// hidden(id,values)がtrueの項目は、キーが無い限り出さない
export function createControls({root,editing,groups,title,buttons=[],inactive=()=>false,hidden=()=>false}){
 const {kf,transport}=editing,rows=[],extras=[],sections=[];
 root.classList.add('v2-controls');
 const inner=h('div',{class:'v2-fx-body'});
 const fold=(btn,body,open)=>{const set=v=>{btn.setAttribute('aria-expanded',String(v));body.hidden=!v};btn.onclick=()=>set(body.hidden);set(open)};
 const head=h('button',{class:'v2-twirl'},h('b',{class:'v2-fx',text:'fx'}),h('span',{text:title}));
 root.append(h('div',{class:'v2-fx-head'},head,...buttons),inner);fold(head,inner,true);
 for(const g of groups){
  const btn=h('button',{class:'v2-twirl v2-group'},h('span',{text:g.label})),body=h('div');
  inner.append(btn,body);fold(btn,body,g.open!==false);sections.push({g,btn,body,items:[]});
  for(const id of g.params){
   if(typeof id==='object'){body.append(id.el);extras.push(id);sections.at(-1).items.push(id);continue}
   const p=kf.map.get(id),get=()=>kf.value(id,transport.frame),edit=(v,t)=>editing.edit({[id]:v},t);
   const field=valueField(p,{get,edit}),w=p.static?h('span'):watch(id,editing.toggle),row=h('div',{class:'v2-row v2-row-'+p.type,'data-param':id,title:p.hint||''},w,h('span',{class:'v2-name',text:p.label}),field.el);
   let slider=null;
   if(p.type==='number'||p.type==='int'){
    const [a,b]=p.soft||[p.min,p.max];let tag='';
    slider=h('input',{type:'range',min:a,max:b,step:slideOf(p),'aria-label':p.label+' スライダー',onpointerdown(){tag=`${id}#${++gestures}`},oninput(){edit(Number(slider.value),tag||id+'#range')},onchange(){tag=''}});
    row.append(slider);
   }
   row.addEventListener('contextmenu',e=>{e.preventDefault();openMenu(paramMenu(editing,id),e.clientX,e.clientY)});
   body.append(row);if(p.extra)body.append(p.extra);
   rows.push({id,p,row,w,field,slider});sections.at(-1).items.push(rows.at(-1));
  }
  if(g.extra)body.append(g.extra);
 }
 function update(){
  const values=kf.values(transport.frame);
  for(const r of rows){
   const v=values[r.id],on=kf.isAnimated(r.id);
   r.off=!on&&!!hidden(r.id,values);r.row.hidden=r.off;if(r.p.extra)r.p.extra.hidden=r.off;if(r.off)continue;
   r.field.update(v);if(!r.p.static)r.w.setAttribute('aria-pressed',String(on));
   r.row.classList.toggle('on-key',on&&!!kf.keyAt(r.id,transport.frame));
   r.row.classList.toggle('off',!!inactive(r.id,values));
   if(r.slider&&r.slider.value!==String(v))r.slider.value=v;
  }
  for(const x of extras){x.off=!!x.show&&!x.show(values);x.el.hidden=x.off;x.update?.(values)}
  // 中身が全部隠れたカテゴリは、見出しごと隠す
  for(const s of sections){const none=!s.g.extra&&s.items.every(i=>i.off);s.btn.hidden=none;s.body.style.display=none?'none':''}
 }
 return {update};
}
const paramMenu=(editing,id)=>{
 const {kf,transport}=editing,f=transport.frame,on=kf.isAnimated(id);
 if(kf.map.get(id).static)return [{label:kf.map.get(id).label},{label:'値を初期値に戻す',run:()=>editing.resetValue(id)}];
 return [{label:kf.map.get(id).label},
  {label:kf.keyAt(id,f)?'このフレームのキーを削除':'このフレームにキーを追加',run:()=>editing.toggleKey(id)},
  {label:'前のキーへ',disabled:!kf.keys(id).some(k=>k.frame<f),run:()=>editing.jump(id,-1)},
  {label:'次のキーへ',disabled:!kf.keys(id).some(k=>k.frame>f),run:()=>editing.jump(id,1)},'-',
  {label:'アニメーション',checked:on,run:()=>void editing.toggle(id)},
  {label:'値を初期値に戻す',run:()=>editing.resetValue(id)}];
};

// ---------- タイムライン ----------
export function createTimeline({root,editing,groups:all,layer,inactive=()=>false,hidden=()=>false,onSelect=()=>{}}){
 const {kf,transport}=editing,groups=all.map(g=>({...g,params:g.params.filter(id=>typeof id==='string'&&!kf.map.get(id).static)})).filter(g=>g.params.length),PAD=9,FPS=kf.fps;
 const view={start:0,span:kf.duration};
 let selected=new Set(),onlyKeys=false,query='',away=new Set(),awayKey='',ghost=null,clip=null,laneW=600,fit=true;
 const key=(id,f)=>id+'@'+f,list=()=>[...selected].map(s=>{const i=s.lastIndexOf('@');return [s.slice(0,i),Number(s.slice(i+1))]});
 const px=()=>Math.max(1,laneW-PAD*2)/view.span,X=f=>PAD+(f-view.start)*px(),F=x=>view.start+(x-PAD)/px();

 // 骨組み
 const navBar=h('div',{class:'tl-nav-bar'},h('i'),h('i')),nav=h('div',{class:'tl-nav',title:'表示範囲：両端をドラッグで拡大・縮小、中央をドラッグで移動'},navBar);
 const ruler=h('div',{class:'tl-ruler',title:'クリック・ドラッグで時間を移動'}),work=h('div',{class:'tl-work',title:'ワークエリア：両端をドラッグで書き出し範囲を変更'}),workBar=h('div',{class:'tl-work-bar'},h('i'),h('i'));work.append(workBar);
 const headCol=h('div',{class:'tl-cols'},h('span',{text:'キー'}),h('span',{text:'プロパティ'}),h('span',{text:'値'}));
 const top=h('div',{class:'tl-top'},headCol,h('div',{class:'tl-times'},nav,ruler,work));
 const body=h('div',{class:'tl-body'}),head=h('div',{class:'tl-playhead'},h('b')),box=h('div',{class:'tl-box',hidden:true}),tip=h('div',{class:'tl-tip',hidden:true});
 const grip=h('div',{class:'tl-grip'});
 const main=h('div',{class:'tl-main'},top,body,head,box,tip,grip);
 root.append(main);

 // 行
 const rows=[],folded=new Set();
 const twirl=(id,label,cls)=>h('button',{class:'v2-twirl '+cls,'aria-expanded':'true',onclick(){folded.has(id)?folded.delete(id):folded.add(id);layout()}},label);
 const layerLane=h('div',{class:'tl-lane'}),layerBar=h('div',{class:'tl-layer'}),layerBtn=twirl('*',h('span',{class:'tl-layer-name',text:layer}),'');
 layerLane.append(layerBar);
 const layerRow=h('div',{class:'tl-row tl-layer-row'},h('div',{class:'tl-head'},h('small',{text:'1'}),h('i',{class:'tl-chip'}),layerBtn),layerLane);
 body.append(layerRow);
 for(const g of groups){
  const btn=twirl(g.id,h('span',{text:g.label}),'v2-group'),lane=h('div',{class:'tl-lane'}),row=h('div',{class:'tl-row tl-group'},h('div',{class:'tl-head'},btn),lane);
  body.append(row);const group={g,row,lane,btn,items:[]};rows.push(group);
  for(const id of g.params){
   const p=kf.map.get(id),lane=h('div',{class:'tl-lane','data-lane':id});
   const nb=(t,title,run)=>h('button',{class:'tl-kbtn',text:t,title,onclick:run});
   const prev=nb('‹','前のキーへ',()=>editing.jump(id,-1)),next=nb('›','次のキーへ',()=>editing.jump(id,1)),dot=h('button',{class:'tl-kbtn tl-dot',title:'このフレームのキーを追加・削除',onclick:()=>editing.toggleKey(id)},h('i'));
   const w=watch(id,editing.toggle),field=valueField(p,{get:()=>kf.value(id,transport.frame),edit:(v,t)=>editing.edit({[id]:v},t)});
   const name=h('button',{class:'v2-name',text:p.label,title:p.hint||p.label,onclick(e){const all=kf.keys(id).map(k=>key(id,k.frame));select(e.shiftKey?[...selected,...all]:all)}});
   const row=h('div',{class:'tl-row tl-param','data-param':id},h('div',{class:'tl-head'},h('span',{class:'tl-kbtns'},prev,dot,next),w,name,field.el),lane);
   row.addEventListener('contextmenu',e=>{if(e.target.closest('.tl-key'))return;e.preventDefault();openMenu([...paramMenu(editing,id),'-',{label:'貼り付け',disabled:!clip?.length,run:paste}],e.clientX,e.clientY)});
   body.append(row);group.items.push({id,p,row,lane,prev,next,dot,w,field});
  }
 }
 const empty=h('p',{class:'tl-empty',text:'キーフレームのある項目はありません。ストップウォッチを押すと、キーを打てるようになります。',hidden:true});body.append(empty);

 function layout(){
  const all=!folded.has('*');layerBtn.setAttribute('aria-expanded',String(all));let shown=0;
  for(const r of rows){
   let any=false;
   for(const i of r.items){
    const match=(!away.has(i.id)||kf.isAnimated(i.id))&&(!onlyKeys||kf.isAnimated(i.id))&&(!query||(i.p.label+i.id+r.g.label).toLowerCase().includes(query));
    any||=match;i.row.hidden=!match||!all||(folded.has(r.g.id)&&!query&&!onlyKeys);if(match)shown++;
   }
   r.row.hidden=!any||!all;r.btn.setAttribute('aria-expanded',String(!folded.has(r.g.id)||!!query||onlyKeys));
  }
  empty.hidden=shown>0||!all;empty.textContent=query?'一致する項目はありません。':'キーフレームのある項目はありません。ストップウォッチを押すと、キーを打てるようになります。';
  measure();
 }
 function measure(){
  const bar=body.offsetWidth-body.clientWidth;main.style.setProperty('--sb',bar+'px');
  laneW=Math.max(40,layerLane.clientWidth);drawTime();drawKeys();drawHead();
 }
 function clampView(){
  const n=kf.duration,min=Math.min(n,8);
  view.span=Math.max(min,Math.min(n,view.span));view.start=Math.max(0,Math.min(n-view.span,view.start));fit=view.span>=n;
 }
 function setView(start,span){view.start=start;view.span=span;clampView();drawTime();drawKeys();drawHead()}
 function zoom(k,center=transport.frame){
  const c=center>=view.start&&center<=view.start+view.span?center:view.start+view.span/2,span=Math.max(Math.min(8,kf.duration),Math.min(kf.duration,view.span/k)),t=(c-view.start)/view.span;
  setView(c-t*span,span);
 }
 const STEPS=[1,2,5,10,15,30,60,150,300,450,900,1800,3600,9000,18000];
 function drawTime(){
  const n=kf.duration,scale=px(),step=STEPS.find(s=>s*scale>=56)||18000,sub=step===1?1:step<=5?1:step===10||step===15?5:step===30?(scale*5>=6?5:15):step/5;
  const marks=[];
  for(let f=Math.floor(view.start/sub)*sub;f<=Math.min(n,view.start+view.span);f+=sub){
   if(f<0)continue;const big=f%step===0,x=X(f);if(x<0)continue;
   const m=h('i',{class:big?'big':''});m.style.left=x+'px';
   if(big)m.append(h('span',{text:f%FPS?`${String(Math.floor(f/FPS)).padStart(2,'0')}:${String(f%FPS).padStart(2,'0')}f`:f>=60*FPS?`${Math.floor(f/FPS/60)}:${String(f/FPS%60).padStart(2,'0')}`:String(f/FPS).padStart(2,'0')+'s'}));
   marks.push(m);
  }
  ruler.replaceChildren(...marks);
  const [a,b]=kf.range;workBar.style.left=X(a)+'px';workBar.style.width=Math.max(2,(b-a)*scale)+'px';
  navBar.style.left=view.start/n*100+'%';navBar.style.width=view.span/n*100+'%';
  layerBar.style.left=X(0)+'px';layerBar.style.width=n*scale+'px';
  body.style.setProperty('--wa',X(a)+'px');body.style.setProperty('--wb',X(b)+'px');
 }
 function keyNode(x,cls,frames,title){const k=h('span',{class:'tl-key '+cls,title},h('i'));k.style.left=x+'px';k.keys=frames;return k}
 function drawKeys(){
  const lo=view.start-view.span*.02-1,hi=view.start+view.span*1.02+1;
  for(const r of rows){
   if(!r.row.hidden){
    const at=new Map();
    for(const i of r.items)for(const k of kf.keys(i.id)){if(!at.has(k.frame))at.set(k.frame,[]);at.get(k.frame).push([i.id,k.frame])}
    const nodes=[];for(const [f,ks] of at){const on=ks.every(([id])=>selected.has(key(id,f))),x=f+(ghost&&on?ghost:0);if(x>=lo&&x<=hi)nodes.push(keyNode(X(x),'sum'+(on?' on':''),ks,timecode(f)))}
    r.lane.replaceChildren(...nodes);
   }
   for(const i of r.items){
    if(i.row.hidden)continue;
    const nodes=[],hold=isHold(i.p);
    for(const k of kf.keys(i.id)){
     const on=selected.has(key(i.id,k.frame)),x=k.frame+(ghost&&on?ghost:0);if(x<lo||x>hi)continue;
     nodes.push(keyNode(X(x),(hold?'hold':k.ease)+(on?' on':''),[[i.id,k.frame]],`${i.p.label} ${timecode(k.frame)}\n${format(i.p,k.value)}${hold?'':'\n'+EASES[k.ease].label}`));
    }
    i.lane.replaceChildren(...nodes);
   }
  }
 }
 function drawHead(){
  const x=X(transport.frame),out=x<-1||x>laneW+1;
  head.hidden=out;head.style.transform=`translateX(${x}px)`;
 }
 function update(){
  const f=transport.frame,values=kf.values(f);
  // 今の設定で使わない項目は出さない。変わった時だけ並べ直す
  const off=[];for(const r of rows)for(const i of r.items)if(hidden(i.id,values))off.push(i.id);
  const k=off.filter(id=>!kf.isAnimated(id)).join();if(k!==awayKey){awayKey=k;away=new Set(off);layout()}
  if(transport.playing&&!fit&&(f<view.start||f>view.start+view.span))setView(f,view.span);else drawHead();
  for(const r of rows)for(const i of r.items){
   if(i.row.hidden)continue;
   const keys=kf.keys(i.id),on=keys.length>0;
   i.field.update(values[i.id]);i.w.setAttribute('aria-pressed',String(on));
   i.row.classList.toggle('animated',on);i.row.classList.toggle('off',!!inactive(i.id,values));
   i.dot.setAttribute('aria-pressed',String(on&&!!kf.keyAt(i.id,f)));
   i.prev.disabled=!on||keys[0].frame>=f;i.next.disabled=!on||keys.at(-1).frame<=f;
  }
 }
 function select(ks){selected=new Set(ks);drawKeys();onSelect(selected.size)}

 // ---------- マウス・指の操作 ----------
 const lx=e=>e.clientX-layerLane.getBoundingClientRect().left;
 function drag(el,{down,move,up=()=>{}}){
  el.addEventListener('pointerdown',e=>{
   if(e.button||kf.locked)return;const s=down(e);if(!s)return;
   e.preventDefault();document.activeElement?.blur?.();el.setPointerCapture(e.pointerId);
   const m=ev=>move(ev,s),u=ev=>{el.removeEventListener('pointermove',m);el.removeEventListener('pointerup',u);el.removeEventListener('pointercancel',u);up(ev,s)};
   el.addEventListener('pointermove',m);el.addEventListener('pointerup',u);el.addEventListener('pointercancel',u);
  });
 }
 const scrubTo=e=>{transport.stop();void transport.seek(Math.max(0,Math.min(kf.duration-1,Math.round(F(lx(e))))))};
 drag(ruler,{down(e){scrubTo(e);return {}},move:scrubTo});
 drag(work,{
  down(e){
   const [a,b]=kf.range,x=lx(e),da=Math.abs(x-X(a)),db=Math.abs(x-X(b)),near=Math.min(da,db)<12;
   if(!near&&(x<X(a)||x>X(b)))return null;
   return {a,b,x,tag:'range#'+(++gestures),side:near?(da<db?'a':'b'):'all'};
  },
  move(e,s){
   const d=Math.round((lx(e)-s.x)/px());
   if(s.side==='a')kf.setRange(Math.min(s.a+d,s.b-1),s.b,s.tag);
   else if(s.side==='b')kf.setRange(s.a,Math.max(s.a+1,s.b+d),s.tag);
   else{const k=Math.max(-s.a,Math.min(kf.duration-s.b,d));kf.setRange(s.a+k,s.b+k,s.tag)}
   const [a,b]=kf.range;showTip(e,`${timecode(a)} – ${timecode(b)}（${((b-a)/FPS).toFixed(2)}秒）`);
  },up:()=>{tip.hidden=true}
 });
 drag(nav,{
  down(e){
   const r=nav.getBoundingClientRect(),b=navBar.getBoundingClientRect(),da=Math.abs(e.clientX-b.left),db=Math.abs(e.clientX-b.right);
   return {x:e.clientX,w:r.width,start:view.start,span:view.span,side:Math.min(da,db)<9?(da<db?'a':'b'):'all'};
  },
  move(e,s){
   const d=(e.clientX-s.x)/s.w*kf.duration;
   if(s.side==='all')setView(s.start+d,s.span);
   else if(s.side==='b')setView(s.start,Math.min(kf.duration-s.start,s.span+d));
   else{const a=Math.max(0,Math.min(s.start+s.span-8,s.start+d));setView(a,s.start+s.span-a)}
  }
 });
 function showTip(e,text){const r=main.getBoundingClientRect();tip.hidden=false;tip.textContent=text;tip.style.left=Math.min(r.width-tip.offsetWidth-6,e.clientX-r.left+12)+'px';tip.style.top=Math.max(0,e.clientY-r.top-30)+'px'}
 // キーの選択・移動、何もない所からの囲み選択
 drag(body,{
  down(e){
   const node=e.target.closest('.tl-key'),lane=e.target.closest('.tl-lane');
   if(node){
    const ks=node.keys.map(k=>key(...k)),on=ks.every(k=>selected.has(k));
    if(e.shiftKey||e.ctrlKey||e.metaKey){select(on?[...selected].filter(k=>!ks.includes(k)):[...selected,...ks]);if(on)return null}
    else if(!on)select(ks);
    return {x:e.clientX,frame:node.keys[0][1],only:on&&!e.shiftKey?ks:null,moved:false};
   }
   if(!lane||e.pointerType==='touch'){if(lane)select([]);return null}
   return {box:true,x:e.clientX,y:e.clientY,add:e.shiftKey?[...selected]:[]};
  },
  move(e,s){
   if(s.box){
    const r=main.getBoundingClientRect(),x0=Math.min(s.x,e.clientX),x1=Math.max(s.x,e.clientX),y0=Math.min(s.y,e.clientY),y1=Math.max(s.y,e.clientY);
    if(x1-x0+y1-y0<4&&box.hidden)return;
    Object.assign(box.style,{left:x0-r.left+'px',top:y0-r.top+'px',width:x1-x0+'px',height:y1-y0+'px'});box.hidden=false;
    const left=layerLane.getBoundingClientRect().left,fa=F(x0-left),fb=F(x1-left),hit=[...s.add];
    for(const g of rows)for(const i of g.items){
     if(i.row.hidden)continue;const b=i.row.getBoundingClientRect();if(b.bottom<y0||b.top>y1)continue;
     for(const k of kf.keys(i.id))if(k.frame>=fa&&k.frame<=fb)hit.push(key(i.id,k.frame));
    }
    select(hit);return;
   }
   if(!s.moved&&Math.abs(e.clientX-s.x)<3)return;
   s.moved=true;
   let d=Math.round((e.clientX-s.x)/px());
   // 再生ヘッドの近くでは吸い付く
   if(Math.abs(X(s.frame+d)-X(transport.frame))<6)d=transport.frame-s.frame;
   ghost=kf.clampDelta(list(),d);drawKeys();showTip(e,`${timecode(s.frame+ghost)}（${ghost>=0?'+':''}${ghost}f）`);
  },
  async up(e,s){
   if(s.box){if(box.hidden)select(s.add);box.hidden=true;return}
   tip.hidden=true;const d=ghost||0;
   if(!s.moved&&s.only){select(s.only);return}
   if(e.type==='pointercancel'||!d){ghost=null;drawKeys();return}
   await move(d);
  }
 });
 async function move(d){
  const ks=list(),n=kf.collisions(ks,d);
  const ok=!n||await ask('キーフレームを上書きしますか？',`移動先にすでにあるキーフレーム${n}個を上書きします。`,'上書きする');
  ghost=null;const moved=ok?kf.moveKeys(ks,d):0;
  select(ks.map(([id,f])=>key(id,f+moved)));
 }
 body.addEventListener('contextmenu',e=>{const node=e.target.closest('.tl-key');if(!node)return;e.preventDefault();const ks=node.keys.map(k=>key(...k));if(!ks.every(k=>selected.has(k)))select(ks);openMenu(keyMenu(),e.clientX,e.clientY)});
 main.addEventListener('wheel',e=>{
  if(!e.target.closest('.tl-lane,.tl-times'))return;
  if(e.altKey||e.ctrlKey||e.metaKey){e.preventDefault();zoom(Math.exp(-e.deltaY*.004),F(lx(e)))}
  else if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();setView(view.start+(e.deltaX||e.deltaY)/px(),view.span)}
 },{passive:false});
 drag(grip,{down:e=>({x:e.clientX,w:headCol.offsetWidth}),move(e,s){root.style.setProperty('--outline',Math.max(150,Math.min(root.clientWidth-120,s.w+e.clientX-s.x))+'px');measure()}});
 grip.addEventListener('dblclick',()=>{root.style.removeProperty('--outline');measure()});

 // ---------- 選んだキーへの操作 ----------
 const mac=/Mac|iPhone|iPad/.test(navigator.platform),EASE_KEYS={inout:'F9',in:mac?'⌘⇧F9':'Ctrl+Shift+F9',out:mac?'⇧F9':'Shift+F9'};
 // キーボード操作。処理したらtrue。文字の入力中・書き出し中は何もしない。キーの削除と補間は、タイムラインが見えている時だけ
 function shortcut(e){
  const del=e.key==='Delete'||e.key==='Backspace',cmd=e.ctrlKey||e.metaKey;
  if(e.altKey||kf.locked||e.target?.matches?.('textarea,select,[contenteditable=true],input:not([type=range],[type=checkbox],[type=color])'))return false;
  if(cmd&&e.key?.toLowerCase()==='z'){e.preventDefault();closeMenu();e.shiftKey?kf.redo():kf.undo();return true}
  // U：After Effectsと同じく、キーを打った項目だけを開いて見せる。もう一度押すと元の表示に戻る
  if(e.code==='KeyU'&&!cmd&&!e.shiftKey&&main.offsetParent){e.preventDefault();closeMenu();if(!e.repeat){showKeyed(!onlyKeys);onSelect(selected.size)}return true}
  if(!del&&e.key!=='F9'||!main.offsetParent)return false;
  if(del&&(cmd||e.shiftKey)||!del&&cmd&&!e.shiftKey)return false;
  e.preventDefault();closeMenu();
  if(e.repeat||!selected.size)return true;
  if(del)remove();
  else if(easable())kf.setEase(list(),e.shiftKey?(cmd?'in':'out'):'inout');
  else editing.toast('選んだ項目は、キーに届いた時に切り替わるため補間を選べません');
  return true;
 }
 function showKeyed(v){onlyKeys=v;if(v)folded.delete('*');layout();update();if(v)body.scrollTop=0}
 const easable=()=>list().some(([id])=>!isHold(kf.map.get(id)));
 function currentEase(){const e=new Set(list().filter(([id])=>!isHold(kf.map.get(id))).map(([id,f])=>kf.keyAt(id,f)?.ease));return e.size===1?[...e][0]:null}
 const easeItems=()=>Object.entries(EASES).map(([id,e])=>({label:e.label,hint:EASE_KEYS[id]||'',checked:currentEase()===id,disabled:!easable(),run:()=>kf.setEase(list(),id)}));
 function copy(){if(!selected.size)return;clip=kf.copy(list());editing.toast(`キーフレーム${clip.length}個をコピーしました`);onSelect(selected.size)}
 function paste(){
  if(!clip?.length)return;transport.stop();
  const done=kf.paste(clip,transport.frame);
  // 尺の外に出る分は貼らない
  if(done.length<clip.length)editing.toast(`尺の外に出る${clip.length-done.length}個は貼り付けませんでした`);
  if(done.length)select(done.map(k=>key(...k)));
 }
 function remove(){if(selected.size){const ks=list();select([]);kf.removeKeys(ks)}}
 function selectAll(){select(rows.flatMap(r=>r.items).filter(i=>!i.row.hidden).flatMap(i=>kf.keys(i.id).map(k=>key(i.id,k.frame))))}
 // 時刻・値・補間の編集。複数選んでいる時は、先頭のキーの時刻に合わせて全体を動かす
 async function editKeys(){
  const ks=list();if(!ks.length)return;
  const first=Math.min(...ks.map(k=>k[1])),single=ks.length===1,[id]=ks[0],p=kf.map.get(id),k=kf.keyAt(id,first);
  let frame=first,value=single?structuredClone(k.value):undefined,ease=currentEase();
  const times=[['タイムコード',()=>timecode(frame),'f'],['フレーム',()=>frame+'f','f'],['秒',()=>(frame/FPS).toFixed(3)+'s','s']].map(([label,show,unit])=>{
   const input=h('input',{type:'text',value:show(),autocomplete:'off',oninput(){const n=parseTime(input.value,unit,FPS),ok=n!==null&&n<kf.duration;input.setCustomValidity(ok?'':`0〜${kf.duration-1}フレームの範囲で入力してください`);if(ok){frame=n;for(const t of times)if(t.input!==input){t.input.value=t.show();t.input.setCustomValidity('')}}}});
   return {label,input,show};
  });
  const body=[h('p',{text:single?p.label:`${ks.length}個のキーフレーム（時刻は先頭のキーの位置）`}),h('div',{class:'v2-form'},...times.map(t=>h('label',{},h('span',{text:t.label}),t.input)))];
  if(single){const field=valueField(p,{get:()=>value,edit(v){value=v;if(p.min!==undefined&&typeof v==='number')value=Math.max(p.min,Math.min(p.max,p.type==='number'?v:Math.round(v)));field.update(value)}});field.update(value);body.at(-1).append(h('div',{class:'v2-form-row'},h('span',{text:'値'}),field.el))}
  if(easable()){const s=h('select',{onchange(){ease=s.value}},...(ease?[]:[h('option',{value:'',text:'（混在）'})]),...Object.entries(EASES).map(([id,e])=>h('option',{value:id,text:e.label,selected:id===ease})));body.at(-1).append(h('label',{},h('span',{text:'補間'}),s))}
  if(!await dialog('キーフレームを編集',body,[['キャンセル',false],['OK',true,'main']]))return;
  const d=frame-first;
  if(single){
   if(d&&kf.collisions(ks,d)&&!await ask('キーフレームを上書きしますか？','移動先にすでにあるキーフレームを上書きします。','上書きする'))return;
   if(kf.updateKey(id,first,{frame,value,ease:ease||undefined}))select([key(id,frame)]);
  }else{if(ease&&ease!==currentEase())kf.setEase(ks,ease);if(d)await move(kf.clampDelta(ks,d))}
 }
 const keyMenu=()=>[{label:`${selected.size}個のキーフレームを選択中`},
  {label:'時刻・値・補間を編集…',run:()=>void editKeys()},
  {label:'この時刻へ移動',run(){transport.stop();void transport.seek(Math.min(...list().map(k=>k[1])))}},'-',
  ...(easable()?[...easeItems(),'-']:[]),
  {label:'コピー',run:copy},{label:'貼り付け',disabled:!clip?.length,run:paste},{label:'削除',hint:'Delete',run:remove}];

 kf.on((doc,before)=>{
  if(doc.durationFrames!==before.durationFrames&&fit){view.start=0;view.span=doc.durationFrames}
  clampView();
  // キーの無い値だけの変更では、目盛りもキーも変わらない。値の表示は、作品側が次の画面更新でまとめて行う
  if(doc.tracks===before.tracks&&doc.range===before.range&&doc.durationFrames===before.durationFrames)return;
  selected=new Set([...selected].filter(s=>{const i=s.lastIndexOf('@');return !!kf.keyAt(s.slice(0,i),Number(s.slice(i+1)))}));
  onSelect(selected.size);
  if(!repaint)repaint=requestAnimationFrame(()=>{repaint=0;if(onlyKeys)layout();else{drawTime();drawKeys()}update()});
 });
 let repaint=0;
 new ResizeObserver(measure).observe(main);
 layout();update();
 return {
  update,head(){if(!fit&&(transport.frame<view.start||transport.frame>view.start+view.span))update();else drawHead()},zoom,fitAll(){setView(0,kf.duration)},copy,paste,remove,selectAll,editKeys,easeItems,shortcut,undoKeys:mac?['⌘Z','⌘⇧Z']:['Ctrl+Z','Ctrl+Shift+Z'],
  get canPaste(){return !!clip?.length},get count(){return selected.size},
  get onlyKeys(){return onlyKeys},set onlyKeys(v){showKeyed(v)},
  set query(v){query=v.trim().toLowerCase();layout();update()},
  foldAll(v){folded.clear();if(v)for(const g of groups)folded.add(g.id);layout();update()}
 };
}

// ---------- パネルの境界 ----------
// vars: {要素のid: [CSS変数, 'x'|'y', 向き(1|-1), 最小, 最大の割合]}
export function createSplitters(root,vars,storage){
 let saved={};try{saved=JSON.parse(localStorage.getItem(storage))||{}}catch{}
 const apply=()=>{for(const [name] of Object.values(vars))if(Number.isFinite(saved[name]))root.style.setProperty(name,saved[name]+'px');else root.style.removeProperty(name)};
 const store=()=>{try{localStorage.setItem(storage,JSON.stringify(saved))}catch{}};
 for(const [id,[name,axis,dir,min,share]] of Object.entries(vars)){
  const el=document.getElementById(id);
  el.addEventListener('pointerdown',e=>{
   if(e.button)return;e.preventDefault();el.setPointerCapture(e.pointerId);
   const from=axis==='x'?e.clientX:e.clientY,size=parseFloat(getComputedStyle(el).getPropertyValue('--size'))||el[dir>0?'previousElementSibling':'nextElementSibling'].getBoundingClientRect()[axis==='x'?'width':'height'];
   const move=ev=>{saved[name]=Math.round(Math.max(min,Math.min((axis==='x'?innerWidth:innerHeight)*share,size+((axis==='x'?ev.clientX:ev.clientY)-from)*dir)));apply()};
   const up=()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);store()};
   el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  });
  el.addEventListener('dblclick',()=>{delete saved[name];apply();store()});
 }
 apply();
 return {reset(){saved={};apply();store()}};
}
// data-tab（ボタン）と data-pane（中身）を切り替える
export function createTabs(root){
 const tabs=[...root.querySelectorAll('[data-tab]')],panes=[...root.querySelectorAll('[data-pane]')];
 const show=id=>{for(const t of tabs)t.setAttribute('aria-selected',String(t.dataset.tab===id));for(const p of panes)p.hidden=p.dataset.pane!==id};
 for(const t of tabs)t.addEventListener('click',()=>show(t.dataset.tab));
 show(tabs[0].dataset.tab);return show;
}
