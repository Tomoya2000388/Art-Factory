// タイムライン。クリップを拍に合わせて置き、動かし、伸び縮みさせる
import {ROWS,TARGETS} from './pattern.js?v=20261228-2';
import {nameOf} from './looks.js?v=20261228-2';
export const markup=`<div id="tl" class="sq-tl"><div class="sq-bar"><button type="button" id="tl-add">＋ クリップ <span class="af-key">B</span></button><button type="button" id="tl-dup">複製 <span class="af-key">D</span></button><button type="button" id="tl-del">消す <span class="af-key">Delete</span></button><button type="button" id="tl-undo">元に戻す <span class="af-key">Ctrl+Z</span></button><output id="tl-pos"></output></div>
<div class="sq-scroll"><div id="tl-body" class="sq-body"><div id="tl-ruler" class="sq-ruler"></div><div id="tl-rows" class="sq-rows"></div><div id="tl-head" class="sq-head"></div></div></div></div>`;
export function createTimeline({state,select,commit,seek,locked}){
 const $=id=>document.getElementById(id),body=$('tl-body'),rows=$('tl-rows'),ruler=$('tl-ruler');let drag=null,drawn='';
 const snap=v=>{const q=Number(state.snap);return Math.round(v/q)*q},beatAt=e=>{const r=rows.getBoundingClientRect();return [(e.clientX-r.left)/r.width*state.beats,Math.min(ROWS-1,Math.max(0,Math.floor((e.clientY-r.top)/r.height*ROWS)))]};
 function render(sel){
  const n=state.beats;body.style.setProperty('--beats',n);body.style.minWidth=Math.max(0,n*13)+'px';
  if(drawn!==String(n)){drawn=String(n);ruler.replaceChildren();const every=n>128?16:n>48?8:4;for(let i=0;i<n;i+=every){const s=document.createElement('span');s.style.left=i/n*100+'%';s.textContent=i/4+1;ruler.append(s)}}
  rows.replaceChildren();
  state.clips.forEach((c,i)=>{
   const e=document.createElement('div'),h=document.createElement('i');e.className='sq-clip';e.dataset.i=i;e.tabIndex=-1;e.setAttribute('aria-selected',i===sel);e.title=nameOf(c);e.append(nameOf(c),h);
   Object.assign(e.style,{left:c.t/n*100+'%',width:c.d/n*100+'%',top:c.row/ROWS*100+'%',height:100/ROWS+'%'});e.style.setProperty('--c',c.colors[0]);e.style.setProperty('--e',c.colors.at(-1));rows.append(e);
  });
  $('tl-dup').disabled=$('tl-del').disabled=sel<0;
 }
 rows.onpointerdown=e=>{
  if(e.button||locked())return;const t=e.target.closest('.sq-clip'),[beat]=beatAt(e);if(!t){select(-1);seek(beat);return}
  const i=Number(t.dataset.i),c=state.clips[i];select(i);rows.setPointerCapture(e.pointerId);drag={i,beat,t:c.t,d:c.d,row:c.row,size:e.target.tagName==='I',before:JSON.stringify(state.clips)};e.preventDefault();
 };
 rows.onpointermove=e=>{
  if(!drag)return;const [beat,row]=beatAt(e),c=state.clips[drag.i],q=Number(state.snap);
  if(drag.size)c.d=Math.min(state.beats-c.t,Math.max(q,snap(drag.t+drag.d+beat-drag.beat)-c.t));else{c.t=Math.min(state.beats-c.d,Math.max(0,snap(drag.t+beat-drag.beat)));c.row=row}
  render(drag.i);
 };
 rows.onpointerup=rows.onpointercancel=()=>{if(!drag)return;const d=drag;drag=null;if(JSON.stringify(state.clips)!==d.before)commit(d.before,d.i)};
 let scrub=false;ruler.onpointerdown=e=>{if(e.button)return;scrub=true;ruler.setPointerCapture(e.pointerId);seek(beatAt(e)[0])};ruler.onpointermove=e=>{if(scrub)seek(beatAt(e)[0])};ruler.onpointerup=ruler.onpointercancel=()=>{scrub=false};
 return {render,head(beat){$('tl-head').style.left=beat/state.beats*100+'%';$('tl-pos').textContent=`${Math.floor(beat/4)+1}小節 ${Math.floor(beat%4)+1}拍`},get dragging(){return !!drag}};
}
