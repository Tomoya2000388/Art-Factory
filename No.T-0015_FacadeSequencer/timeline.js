// シーケンス。クリップを拍に合わせて置き、動かし、伸び縮みさせる（下のパネルの1つめのタブ）
import {ROWS} from './pattern.js?v=20261231-13';
import {nameOf} from './looks.js?v=20261231-13';
export function createSequence(h,{read,select,move,seek,locked,add,duplicate,remove}){
 const ruler=h('div',{class:'sq-ruler'}),rows=h('div',{class:'sq-rows'}),head=h('div',{class:'sq-head'}),body=h('div',{class:'sq-body'},ruler,rows,head),pos=h('output'),key=k=>h('span',{class:'af-key',text:k});
 const dup=h('button',{type:'button',onclick:duplicate},'複製 ',key('D')),del=h('button',{type:'button',onclick:remove},'消す ',key('Delete'));
 const el=h('div',{class:'sq-tl'},h('div',{class:'sq-bar'},h('button',{type:'button',onclick:add},'＋ クリップ ',key('B')),dup,del,pos,h('span',{class:'v2-help',text:'選んだクリップの設定は、右の「選んだクリップ」に出ます。キーフレームは「タイムライン」タブで打てます。'})),h('div',{class:'sq-scroll'},body));
 let drag=null,drawn='';
 const beatAt=e=>{const r=rows.getBoundingClientRect(),{beats}=read();return [(e.clientX-r.left)/r.width*beats,Math.min(ROWS-1,Math.max(0,Math.floor((e.clientY-r.top)/r.height*ROWS)))]};
 function render(){
  const {beats:n,clips,sel}=read();body.style.setProperty('--beats',n);body.style.minWidth=Math.max(0,n*13)+'px';
  if(drawn!==String(n)){drawn=String(n);const every=n>128?16:n>48?8:4;ruler.replaceChildren(...Array.from({length:Math.ceil(n/every)},(_,i)=>h('span',{text:i*every/4+1,style:`left:${i*every/n*100}%`})))}
  while(rows.children.length>clips.length)rows.lastChild.remove();
  clips.forEach((c,i)=>{
   const e=rows.children[i]||rows.appendChild(h('div',{class:'sq-clip'},h('b'),h('i')));e.dataset.i=i;e.setAttribute('aria-selected',i===sel);e.firstChild.textContent=nameOf(c)+(c.keys&&Object.keys(c.keys).length?' ◆':'');e.title=nameOf(c);
   Object.assign(e.style,{left:c.t/n*100+'%',width:c.d/n*100+'%',top:c.row/ROWS*100+'%',height:100/ROWS+'%'});e.style.setProperty('--c',c.colors[0]);e.style.setProperty('--e',c.colors.at(-1));
  });
  dup.disabled=del.disabled=sel<0;
 }
 rows.onpointerdown=e=>{
  if(e.button||locked())return;const t=e.target.closest('.sq-clip'),[beat]=beatAt(e);if(!t){select(-1);seek(beat);return}
  const i=Number(t.dataset.i);select(i);const {clips}=read(),c=clips[i];rows.setPointerCapture(e.pointerId);drag={i,beat,from:clips,t:c.t,d:c.d,size:e.target.tagName==='I',tag:'clip'+performance.now()};e.preventDefault();
 };
 rows.onpointermove=e=>{
  if(!drag)return;const [beat,row]=beatAt(e),{beats,snap:q}=read(),snap=v=>Math.round(v/q)*q,{t,d}=drag;
  if(drag.size)move(drag,{d:Math.min(beats-t,Math.max(q,snap(t+d+beat-drag.beat)-t))});else move(drag,{t:Math.min(beats-d,Math.max(0,snap(t+beat-drag.beat))),row});
 };
 rows.onpointerup=rows.onpointercancel=()=>{drag=null};
 let scrub=false;ruler.onpointerdown=e=>{if(e.button)return;scrub=true;ruler.setPointerCapture(e.pointerId);seek(beatAt(e)[0])};ruler.onpointermove=e=>{if(scrub)seek(beatAt(e)[0])};ruler.onpointerup=ruler.onpointercancel=()=>{scrub=false};
 return {el,render,head(beat){head.style.left=Math.min(100,beat/read().beats*100)+'%';pos.textContent=`${Math.floor(beat/4)+1}小節 ${Math.floor(beat%4)+1}拍`}};
}
