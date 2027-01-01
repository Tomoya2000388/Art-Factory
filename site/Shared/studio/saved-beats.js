// Beat Analyzer（No.P-0002）で調べた曲のタイミングに、作品の設定のキーフレームを打つ部品。
// touch-boot.js が、PC版とタブレット版で読み込む（スマホ版では読み込まない）。欄を出すのは、音やテンポに連動できる作品だけ（beat-works.js）。作品側に書くことは何もない。
//   ・同じブラウザのBeat Analyzerに保存されている曲を読むだけ（曲の音そのものは使わない）
//   ・URLに ?beats=ID があれば、その曲を選んで欄を開いておく
// 1回が1つの編集になり、元に戻すで戻せる。打った後は、ふつうのキーとしてタイムラインで直せる。
const SAVED='artfactory:p0002:state:v1',SENSE={high:1.5,normal:2.5,low:4.5},KIND={low:1,clap:2,hat:4};
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))k==='text'?e.textContent=v:k.startsWith('on')?e.addEventListener(k.slice(2),v):e.setAttribute(k,v);e.append(...kids);return e};
const saved=()=>{try{const d=JSON.parse(localStorage.getItem(SAVED));return d.v===1?d.songs.filter(s=>s.schemaVersion===1&&s.source.durationSeconds>0):[]}catch{return []}};

// ---------- 曲からタイミングを取り出す（単位は秒） ----------
export function timings(s){
 const {bpm,anchorSeconds:a,beatsPerBar:m,sensitivity,manualMarkers}=s.edit,len=s.source.durationSeconds,T=60/bpm,out=[];
 const every=n=>{const t=[];for(let i=n>2||n===m?0:Math.ceil(-a/T/n-1e-9);;i++){const v=a+i*n*T;if(v>=len)return t;t.push(Math.max(0,v))}};
 if(bpm&&a!=null)out.push(['beat','拍',every(1)],['two','2拍ごと',every(2)],['bar','小節の頭',every(m)],...[2,4,8].map(k=>['bar'+k,k+'小節ごと',every(m*k)]));
 if(manualMarkers.length)out.push(['mark','自分の印',manualMarkers.map(k=>k.timeSeconds)]);
 for(const [id,label] of [['low','ドン（低い音）'],['clap','パン（手拍子・スネア）'],['hat','チッ（高い音）']])out.push([id,label,s.analysis.onsets.filter(o=>o[2]>=SENSE[sensitivity]&&o[3]&KIND[id]).map(o=>o[0])]);
 return out.filter(x=>x[2].length).map(([id,label,times])=>({id,label,times}));
}
// ---------- キーの並びを作る ----------
// flash＝その瞬間に hit になり、back フレームでふだんの値に戻る ／ swap＝鳴るたびに、ふだんの値と hit を入れ替える
export function makeKeys(times,{start=0,fps=30,length,base,hit,move='flash',back=8}){
 const at=[...new Set(times.map(t=>Math.round((t-start)*fps)))].filter(f=>f>=0&&f<length).sort((a,b)=>a-b),keys=[];let now=base;
 const put=(frame,value,ease='linear')=>{if(frame>=0&&frame<length&&!(keys.length&&keys.at(-1).frame>=frame))keys.push({frame,value,ease})};
 at.forEach((f,i)=>{
  put(f-1,now);
  if(move==='swap'){now=now===base?hit:base;put(f,now);return}
  put(f,hit,'out');const end=f+back;if(!(end>=at[i+1]-1))put(end,base);
 });
 return {keys,count:at.length};
}

// ---------- 画面 ----------
const wait=()=>new Promise((ok,no)=>{const t0=Date.now(),t=setInterval(()=>{if(window.__studio?.kf&&window.__studio.edit){clearInterval(t);ok(window.__studio)}else if(Date.now()-t0>60000){clearInterval(t);no(Error('timeout'))}},50)});
const clock=s=>`${Math.floor(s/60)}:${(s%60).toFixed(1).padStart(4,'0')}`;
function bind(S){
 const pane=document.querySelector('[data-pane="project"]'),{kf}=S;if(!pane)return;
 const toast=t=>{if(S.toast)return S.toast(t);const e=document.getElementById('toast');if(e){e.textContent=t;e.style.opacity=1;clearTimeout(toast.t);toast.t=setTimeout(()=>{e.style.opacity=0},3500)}};
 const usable=(S.params||kf.params).filter(p=>(p.type==='number'||p.type==='int')&&!p.static&&Number.isFinite(p.min)&&Number.isFinite(p.max)&&p.max>p.min),groups=[];
 const left=new Set(usable.map(p=>p.id));// 設定パネルと同じ見出しで分ける。「X」「大きさ」など同じ名前の設定を見分けるため
 for(const g of document.querySelectorAll('#controls .v2-group')){const l=[...g.nextElementSibling?.querySelectorAll('[data-param]')||[]].map(e=>e.dataset.param).filter(id=>left.delete(id));if(l.length)groups.push([g.textContent.trim(),l])}
 if(left.size)groups.push(['その他',[...left]]);if(!usable.length)return;
 const sel=(...kids)=>h('select',{class:'v2-full'},...kids),opt=(value,text)=>h('option',{value,text}),num=()=>h('input',{type:'text',inputmode:'decimal',class:'v2-text',style:'user-select:text;min-width:0'});
 const song=sel(),when=sel(),what=sel(...groups.map(([label,l])=>h('optgroup',{label},...l.map(id=>opt(id,kf.map.get(id).label))))),move=sel(opt('flash','ピカッと戻る'),opt('swap','交互に切り替え')),base=num(),hit=num(),back=num(),start=num();back.value='8';
 const row=(label,...f)=>h('label',{style:'display:grid;grid-template-columns:92px minmax(0,1fr);gap:6px;align-items:center;font-size:12px'},h('span',{text:label}),...f);
 const backRow=row('戻るまで（f）',back),note=h('p',{class:'v2-help'}),go=h('button',{type:'button',class:'v2-full',text:'キーを打つ',onclick:run});
 const form=h('div',{class:'v2-stack',style:'display:grid;gap:5px;margin-top:6px'},row('曲',song),row('タイミング',when),row('動かす設定',what),row('動き',move),row('ふだんの値',base),row('鳴った時の値',hit),backRow,row('曲の何秒から',start),go,note);
 const none=h('p',{class:'v2-help',text:'Beat Analyzerで曲を調べると、ここに並びます。'}),box=h('details',{},h('summary',{text:'曲に合わせてキーを打つ',style:'cursor:pointer;font-size:12px;padding:4px 0'}),form,none);
 const block=h('div',{class:'v2-block'},h('h3',{text:'拍でキーフレーム'}),box,h('a',{class:'af-link',href:new URL('../../Production_Tools/works/No.P-0002_BeatAnalyzer/',import.meta.url).href,target:'_blank',rel:'noopener',text:'曲を調べる（Beat Analyzer）'}));
 const palette=[...pane.children].find(b=>b.querySelector('h3')?.textContent==='配色：パレット');palette?palette.after(block):pane.prepend(block);
 let songs=[],list=[],shown=null;
 const pick=()=>songs.find(s=>s.id===song.value),tidy=(p,v)=>{const s=p.step||(p.type==='int'?1:(p.max-p.min)/200),x=Math.min(p.max,Math.max(p.min,v));return p.type==='int'?Math.round(x):+(p.min+Math.round((x-p.min)/s)*s).toFixed(4)};
 function setSong(){const s=pick();if(!s)return;const was=when.value;list=timings(s);when.replaceChildren(...list.map(t=>opt(t.id,`${t.label}（${t.times.length}個）`)));if(list.some(t=>t.id===was))when.value=was;start.value=String(+(s.view.inSeconds||0).toFixed(3));count()}
 // 値の案：ふだん＝今の値、鳴った時＝動ける幅の35%だけ上（上に余りがなければ下）
 function setWhat(){const p=kf.map.get(what.value),v=kf.value(p.id,S.transport.frame),d=(p.max-p.min)*.35;base.value=String(+v.toFixed(4));hit.value=String(tidy(p,v+d<=p.max||p.max-v>=v-p.min?v+d:v-d));for(const e of [base,hit])e.title=`${p.min}〜${p.max}`;count()}
 const read=e=>{const t=e.value.normalize('NFKC').trim(),v=t===''?NaN:Number(t);e.setAttribute('aria-invalid',String(!Number.isFinite(v)));return v};
 function plan(){
  const p=kf.map.get(what.value),t=list.find(t=>t.id===when.value);if(!p||!t)return null;const fit=v=>p.type==='int'?Math.round(Math.min(p.max,Math.max(p.min,v))):Math.min(p.max,Math.max(p.min,v));
  const o={base:fit(read(base)),hit:fit(read(hit)),start:read(start),back:Math.round(read(back)),move:move.value,fps:kf.fps,length:kf.duration};
  if(![o.base,o.hit,o.start,o.back].every(Number.isFinite)||o.back<1||o.start<0)return null;return {p,t,o,...makeKeys(t.times,o)};
 }
 function count(){
  backRow.hidden=move.value!=='flash';backRow.style.display=backRow.hidden?'none':'grid';const r=plan(),sec=kf.duration/kf.fps;go.disabled=!r?.count;
  note.textContent=!r?'数字を入れてください。':!r.count?`この作品の長さ（${clock(sec)}）の中に、鳴る瞬間がありません。`:`作品の長さ（${clock(sec)}）の中で${r.count}回動きます。${kf.isAnimated(r.p.id)?'この設定に今あるキーは置き換わります。':''}`;
 }
 function run(){
  const r=plan();if(!r?.count)return;if(kf.locked){toast('書き出し中は変えられません');return}
  S.transport.stop?.();if(kf.update(d=>({tracks:{...d.tracks,[r.p.id]:r.keys}}))!==false)toast(`「${r.p.label}」に、${r.t.label}で${r.count}回分のキーを打ちました`);count();
 }
 function refresh(){
  const text=localStorage.getItem(SAVED);if(text!==shown){shown=text;const was=song.value;songs=saved();form.style.display=songs.length?'grid':'none';none.hidden=!!songs.length;song.replaceChildren(...songs.map(s=>opt(s.id,s.name)));if(songs.some(s=>s.id===was))song.value=was;setSong()}
  count();
 }
 song.onchange=setSong;what.onchange=setWhat;when.onchange=move.onchange=count;for(const e of [base,hit,back,start]){e.oninput=count;e.onkeydown=x=>{x.stopPropagation();if(x.key==='Enter')e.blur()}}
 const bright=usable.find(p=>/明るさ/.test(p.label))||usable.find(p=>/グロー|光/.test(p.label));if(bright)what.value=bright.id;
 refresh();setWhat();addEventListener('storage',refresh);addEventListener('focus',refresh);kf.on(()=>{if(box.open)count()});box.addEventListener('toggle',()=>{if(box.open){refresh();setWhat()}});
 const id=new URLSearchParams(location.search).get('beats');
 if(id&&songs.some(s=>s.id===id)){song.value=id;setSong();box.open=true;document.querySelector('[data-tab="project"]')?.click();
  // タブレット版は、touch.js が後から「素材」のタブを作るので、できてから開く
  if(new URLSearchParams(location.search).get('ui')==='tablet'){let n=0;const t=setInterval(()=>{const b=document.querySelector('#tc .tc-tabs [aria-selected="true"]')&&document.querySelector('#tc .tc-tabs [data-tab="files"]');if(b||++n>200){clearInterval(t);if(b){b.click();block.scrollIntoView({block:'start'})}}},100)}
 }
}
const no=/No\.(T-\d{4})_/.exec(decodeURIComponent(location.pathname))?.[1];
export const ready=import('./beat-works.js?v=1').then(({beatWorks})=>beatWorks.some(w=>w.id===no)&&wait().then(bind)).catch(e=>console.warn('「拍でキーフレーム」の欄を出せませんでした',e));
