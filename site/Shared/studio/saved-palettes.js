// Color Palette Manager（No.P-0001）の配色を、作品の中で呼び出す部品。
// touch-boot.js が、PC版とタブレット版の全作品で読み込む（スマホ版では読み込まない）。作品側に書くことは何もない。
//   ・書き出したPNGを読み込む（読み込んだ配色は、このブラウザに8個まで覚える）
//   ・同じブラウザのColor Palette Managerに保存されている配色も並べる（読むだけ）
//   ・URLに ?palette=ID があれば、開いた時にその配色にする
// 選ぶと1回の編集になり、元に戻すで戻せる。背景・壁・窓など、素材そのものの色は変えない。
import {readPaletteImage} from './palette-image.js?v=1';
const SAVED='artfactory:p0001:state:v1',LOADED='artfactory:loaded-palettes:v1',HEX=/^#[0-9A-F]{6}$/,MAX=8;
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))k==='text'?e.textContent=v:k.startsWith('on')?e.addEventListener(k.slice(2),v):e.setAttribute(k,v);e.append(...kids);return e};

// ---------- 配色を読む ----------
// {id,name,items:[{hex,role}]} にそろえる。正しい色だけを残す
const tidy=(id,name,items)=>({id:String(id),name:String(name).slice(0,200),items:items.filter(x=>HEX.test(x.hex)).map(x=>({hex:x.hex,role:String(x.role)}))});
function fromDoc(d){
 if(d?.format!=='artfactory.color-palette'||d.schemaVersion!==1||!Array.isArray(d.palettes))return [];
 return d.palettes.map(p=>{const hex=new Map(p.colors.map(c=>[c.id,c.hex]));return {...tidy(p.id,p.name,p.defaultSet.map(s=>({hex:hex.get(s.colorId),role:s.role}))),at:String(p.updatedAt)}}).filter(p=>p.items.length);
}
const read=(key,f)=>{try{return f(JSON.parse(localStorage.getItem(key)))}catch{return []}};
const saved=()=>read(SAVED,d=>fromDoc(d).sort((a,b)=>a.at<b.at?1:-1));
const loaded=()=>read(LOADED,l=>l.map(p=>tidy(p.id,p.name,p.items)).filter(p=>p.items.length).slice(0,MAX));
const same=p=>p.name+p.items.map(x=>x.hex+x.role);

// ---------- 作品の設定に割り当てる ----------
const ACCENT=new Set(['accent','core','coreC','coreCol','pulse','pulseColor','dustC','stamenC']),LINE=new Set(['line','lineColor','edgeColor','rimColor']);
const KEEP=new Set(['faces','lights']);// 壁の色・宝石の照明
// 色を使うのに、ほかの設定も要る作品（鯉の模様を「自分の色」に、照明を「色の照明」に、など）。nowは今の値
const ALSO={'T-0002':()=>({paletteMode:'custom'}),'T-0023':()=>({env:'color'}),'T-0029':()=>({env:'color'}),'T-0052':()=>({colorMode:'palette'}),'T-0053':now=>now('mapAmt')?{}:{mapAmt:1}};
export function changeFor(params,{items},no='',now=()=>null){
 const front=items.filter(x=>x.role!=='background'),list=[...new Set((front.length?front:items).map(x=>x.hex))],role=r=>items.find(x=>x.role===r)?.hex,out={};let n=0;
 for(const p of params){
  if(p.type==='colors'&&!KEEP.has(p.id)){const k=n++%list.length;out[p.id]=[...list.slice(k),...list.slice(0,k)].slice(0,p.max||6)}// 2つ目からは、1色ずつずらす
  else if(p.type==='color'&&ACCENT.has(p.id))out[p.id]=role('accent')||list[0];
  else if(p.type==='color'&&LINE.has(p.id)&&role('line'))out[p.id]=role('line');
  else if(p.type==='color'&&p.id==='backCol')out[p.id]=list.at(-1);// 布の裏
 }
 return {...out,...ALSO[no]?.(now)};
}

// ---------- 画面 ----------
const wait=()=>new Promise((ok,no)=>{const t0=Date.now(),t=setInterval(()=>{if(window.__studio?.kf&&window.__studio.edit){clearInterval(t);ok(window.__studio)}else if(Date.now()-t0>60000){clearInterval(t);no(Error('timeout'))}},50)});
function bind(S){
 // PC版は「素材・プロジェクト」の一番上。タブレット版は「色」に入れるため、touch.js が拾うプリセット側に置く
 const tablet=new URLSearchParams(location.search).get('ui')==='tablet',pane=document.querySelector(`[data-pane="${tablet?'presets':'project'}"]`);if(!pane)return;
 const no=/No\.(T-\d{4})_/.exec(decodeURIComponent(location.pathname))?.[1],toast=t=>{if(S.toast)return S.toast(t);const e=document.getElementById('toast');if(e){e.textContent=t;e.style.opacity=1;clearTimeout(toast.t);toast.t=setTimeout(()=>{e.style.opacity=0},3500)}};
 const file=h('input',{type:'file',accept:'image/png,image/jpeg,image/webp',hidden:'',onchange:()=>{const f=file.files[0];file.value='';if(f)void load(f)}});
 const list=h('div',{class:'v2-stack',style:'max-height:118px;overflow:auto;margin-top:4px'});
 const block=h('div',{class:'v2-block'},h('h3',{text:'配色：パレット'}),h('button',{type:'button',text:'パレットのPNGを読み込む…',style:'width:100%',onclick:()=>file.click()}),file,list,
  h('a',{class:'af-link',href:new URL('../../Production_Tools/works/No.P-0001_ColorPaletteManager/',import.meta.url).href,target:'_blank',rel:'noopener',text:'パレットを作る（Color Palette Manager）'}));
 const blocks=[...pane.children],themes=blocks.find(b=>b.querySelector('.v2-themes,#themes')),make=blocks.find(b=>b.querySelector('h3')?.textContent.startsWith('生成'));
 if(!tablet)pane.prepend(block);else themes?themes.after(block):make?make.before(block):pane.append(block);
 // last＝最後に選んだ配色と、選ぶ前の色。その配色を消した時に、元の色へ戻すために覚えておく
 let last=null;const now=id=>structuredClone(S.kf.value(id,S.transport.frame)),is=v=>Object.entries(v).every(([k,x])=>JSON.stringify(now(k))===JSON.stringify(x));
 const apply=p=>{
  const next=changeFor(S.params||S.kf.params,p,no,now),chain=last&&is(last.next),before={...Object.fromEntries(Object.keys(next).map(k=>[k,now(k)])),...(chain?last.before:{})};
  if(S.edit(next)!==false){last={key:same(p),next:Object.fromEntries(Object.keys(next).map(k=>[k,now(k)])),before};toast(`「${p.name}」の配色にしました`)}
 };
 // 読み込んだ配色を一覧から消す。今その配色を使っていれば、選ぶ前の色に戻す
 function remove(p){
  try{localStorage.setItem(LOADED,JSON.stringify(loaded().filter(q=>same(q)!==same(p))))}catch{}
  const back=last?.key===same(p)&&is(last.next)&&!Object.keys(last.before).some(k=>S.kf.isAnimated?.(k)),stays=saved().some(q=>same(q)===same(p));
  if(back&&S.edit(last.before)!==false)last=null;refresh();
  toast(stays?`読み込んだ「${p.name}」を外しました。Color Palette Managerに保存されている配色なので、一覧には残ります`:back?`「${p.name}」を消して、元の色に戻しました`:`「${p.name}」を一覧から消しました`);
 }
 async function load(f){
  const r=await readPaletteImage(f);let p=null;
  if(r?.json)try{p=fromDoc(JSON.parse(r.json))[0]}catch{}else if(r)p=tidy('png-'+Date.now(),r.name,r.colors);
  if(!p?.items.length){toast('配色データが見つかりません。Color Palette Managerで書き出した画像を、切り取らずに選んでください');return}
  try{localStorage.setItem(LOADED,JSON.stringify([{id:p.id,name:p.name,items:p.items},...loaded().filter(q=>same(q)!==same(p))].slice(0,MAX)))}catch{}
  refresh();apply(p);
 }
 let shown=null;
 function refresh(){
  const seen=new Set,all=[...loaded(),...saved()].filter(p=>!seen.has(same(p))&&seen.add(same(p))),mine=new Set(loaded().map(same)),key=JSON.stringify([all,[...mine]]);if(key===shown)return;shown=key;list.hidden=!all.length;
  list.replaceChildren(...all.map(p=>h('div',{style:'display:flex;gap:4px'},h('button',{type:'button',class:'v2-look',style:'flex:1;min-width:0',title:p.items.map(x=>x.hex).join(' '),onclick:()=>apply(p)},
   h('span',{style:'display:flex;width:64px;height:14px;flex:none;border:1px solid #fff5'},...p.items.map(x=>h('i',{style:'flex:1;background:'+x.hex}))),h('span',{text:p.name,style:'min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'})),...(mine.has(same(p))?[h('button',{type:'button',title:`「${p.name}」を消す`,'aria-label':`「${p.name}」を消す`,style:'flex:none;width:28px',text:'×',onclick:()=>remove(p)})]:[]))));
 }
 refresh();addEventListener('storage',refresh);addEventListener('focus',refresh);
 const id=new URLSearchParams(location.search).get('palette'),first=id&&saved().find(p=>p.id===id);if(first)apply(first);
}
export const ready=wait().then(bind).catch(e=>console.warn('パレットの読み込み欄を出せませんでした',e));
