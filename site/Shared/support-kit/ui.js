// 制作支援ツール（P-）の標準UIの部品。もとは No.P-0001 Color Palette Manager。使い方は docs/support-kit.md。
const $=id=>document.getElementById(id);
// 文字は必ずテキストとして入れる（HTMLとしては扱わない）
export function h(tag,props={},...kids){
 const e=document.createElement(tag);
 for(const [k,v] of Object.entries(props)){
  if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='style')Object.assign(e.style,v);
  else if(k in e&&k!=='list')e[k]=v;else if(v!==false&&v!=null)e.setAttribute(k,v);
 }
 e.append(...kids.flat().filter(k=>k!=null&&k!==false));return e;
}
export const fill=(e,...kids)=>e.replaceChildren(...kids.flat().filter(k=>k!=null&&k!==false));
export const btn=(text,onclick,props={})=>h('button',{type:'button',className:'btn',onclick,...props},text);
export const svg=(d,solid)=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox','0 0 24 24');p.setAttribute('d',d);if(solid)p.setAttribute('fill','currentColor');s.append(p);return s};
export const icon=(d,label,onclick,props={},solid=false)=>{const b=h('button',{type:'button',className:'btn icon','aria-label':label,title:label,onclick,...props});b.append(svg(d,solid));return b};
export const X_MARK='M6 6l12 12M18 6 6 18',LEFT='m14 6-6 6 6 6',RIGHT='m10 6 6 6-6 6';
// お知らせ。小窓が開いている時は小窓の中に出す（外だと後ろに隠れる）
let toastTimer;export function toast(text){const tip=$('toast'),at=$('dlg').open?$('dlg'):document.body;if(tip.parentNode!==at)at.append(tip);tip.textContent=text;tip.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>tip.classList.remove('on'),2600)}
export function banner(text,...acts){fill($('banner'),h('span',{},text),...acts.map(([t,f])=>btn(t,f)));$('banner').hidden=false}
export function dialog(title,...body){
 const d=$('dlg'),tip=$('toast');if(tip.parentNode===d)document.body.append(tip);
 fill(d,h('div',{className:'head'},h('h2',{},title),icon(X_MARK,'閉じる',()=>d.close())),...body);
 if(!d.dataset.ready){d.dataset.ready='1';d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()})}
 if(!d.open)d.showModal();return d;
}
// 入力欄から直接ボタンを押した時、押している途中で画面を作り直すとボタンが効かないので、離すまで待つ
export function whenReleased(render){
 let down=false,late=false;
 for(const t of ['pointerdown','mousedown'])addEventListener(t,()=>{down=true},true);
 for(const t of ['pointerup','pointercancel','mouseup'])addEventListener(t,()=>{down=false;if(late)setTimeout(()=>{if(late&&!down){late=false;render()}})},true);
 const run=()=>{if(down){late=true;return}late=false;render()};run.isDown=()=>down;return run;
}
// 幅900px以下（スマホ、縦に持ったタブレット）は縦1列の画面にする。body に phone を付け、変わった時に f を呼ぶ
export function narrow(f){const m=matchMedia('(max-width:900px)'),set=()=>document.body.classList.toggle('phone',m.matches);set();m.addEventListener('change',()=>{set();f(m.matches)});return ()=>m.matches}
export const typing=()=>!!document.activeElement?.matches('input:not([type=range],[type=checkbox]),textarea');
// Ctrl+Z・Ctrl+Shift+Z・Ctrl+Y と Delete・BackSpace は全ツール必須。書きかけの文字がある入力欄では、Ctrl+Zは文字の取り消しに使う
export function shortcuts({undo,redo,remove,other,busy=()=>false}){
 let field=null,start='';addEventListener('focusin',e=>{field=e.target;start=field.value});addEventListener('change',e=>{if(e.target===field)start=field.value});
 addEventListener('keydown',e=>{
  if($('dlg').open||e.isComposing)return;
  if(e.ctrlKey||e.metaKey){
   const k=e.key==='Process'?e.code.slice(-1).toLowerCase():e.key.toLowerCase(),back=k==='z'&&!e.shiftKey; // 日本語入力がオンの時は key が Process になる
   if(e.altKey||(k!=='z'&&k!=='y')||(typing()&&document.activeElement===field&&field.value!==start))return;
   e.preventDefault();if(!busy())back?undo():redo();return;
  }
  if((e.key==='Delete'||e.key==='Backspace')&&!typing()){if(remove?.(e))e.preventDefault();return}
  other?.(e);
 });
}
// ブラウザ内への保存。別のタブが書きかえていたら 'conflict'、書けなければ 'failed'
export function storage(KEY){
 let known=null;
 return {
  load(){try{known=localStorage.getItem(KEY);return {text:known}}catch{return {text:null,unavailable:true}}},
  save(text,force=false){try{if(!force&&localStorage.getItem(KEY)!==known)return 'conflict';localStorage.setItem(KEY,text);known=text;return 'saved'}catch{return 'failed'}},
  onOtherTab:f=>addEventListener('storage',e=>{if((e.key===KEY||e.key===null)&&localStorage.getItem(KEY)!==known)f()})
 };
}
export const fileName=(s,ext)=>(s.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim().slice(0,80)||'artfactory')+'.'+ext;
// 触る端末では共有画面、それ以外は普通のダウンロード
export async function deliver(blob,name){
 const file=new File([blob],name,{type:blob.type});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return 'shared'}catch(e){if(e.name==='AbortError')return 'cancelled'}
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);toast(name+' を保存しました');return 'downloaded';
}
