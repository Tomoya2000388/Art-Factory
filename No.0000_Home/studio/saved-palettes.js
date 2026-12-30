// Color Palette Manager（No.P-0001）で保存した配色を、作品の中で選べるようにする部品。
// 同じブラウザに保存されたパレットを読むだけで、書き込みはしない。
//   bindSavedPalettes(suite,{h,change})   suite.start() の後に呼ぶ
//   change({colors,roles})→設定の変更     colorsは背景を除いた色（パレットの順）、rolesは {main:[…],accent:[…],…}
// パレットを選ぶと1回の編集になるので、元に戻すで戻せる。URLに ?palette=ID があれば、開いた時にその配色にする。
const KEY='artfactory:p0001:state:v1',HEX=/^#[0-9A-F]{6}$/;
export function readPalettes(){
 try{
  const d=JSON.parse(localStorage.getItem(KEY));if(d?.format!=='artfactory.color-palette'||d.schemaVersion!==1)return [];
  return d.palettes.map(p=>{
   const hex=new Map(p.colors.map(c=>[c.id,c.hex])),roles={},all=[];
   for(const s of p.defaultSet){const c=hex.get(s.colorId);if(!HEX.test(c))continue;(roles[s.role]??=[]).push(c);all.push({c,role:s.role})}
   const front=all.filter(x=>x.role!=='background').map(x=>x.c);
   return {id:String(p.id),name:String(p.name),at:String(p.updatedAt),all:all.map(x=>x.c),colors:[...new Set(front.length?front:all.map(x=>x.c))],roles};
  }).filter(p=>p.colors.length).sort((a,b)=>a.at<b.at?1:-1);
 }catch{return []}
}
export function bindSavedPalettes(suite,{h,change}){
 const url=new URL('../../No.P-0001_ColorPaletteManager/',import.meta.url).href,list=h('div',{class:'v2-stack',style:'max-height:220px;overflow:auto'}),note=h('p',{class:'v2-help'});
 const link=h('a',{class:'af-link',href:url,target:'_blank',rel:'noopener',text:'Color Palette Managerを開く'});
 // 見出しが「配色」で始まると、タブレット・スマホでは「色」のタブに入る
 const block=h('div',{class:'v2-block'},h('h3',{text:'配色：保存したパレット'}),list,note,link);
 const pane=suite.pane('presets'),themes=pane.querySelector('.v2-themes')?.closest('.v2-block');themes?themes.after(block):pane.append(block);
 function apply(p){if(suite.edit(structuredClone(change(p)))!==false)suite.toast(`「${p.name}」の配色にしました`)}
 let shown=null;
 function refresh(){
  const all=readPalettes(),key=JSON.stringify(all);if(key===shown)return;shown=key;
  list.replaceChildren(...all.map(p=>{
   const strip=h('span',{style:'display:flex;width:64px;height:16px;flex:none;border:1px solid #fff5'},...p.all.map(c=>h('i',{style:`flex:1;background:${c}`})));
   return h('button',{type:'button',class:'v2-look',title:p.all.join(' '),onclick:()=>apply(p)},strip,h('span',{text:p.name,style:'overflow:hidden;text-overflow:ellipsis;white-space:nowrap'}));
  }));
  note.textContent=all.length?'押すと、作品の色がまとめて変わります。背景の色は変わりません。':'保存したパレットはまだありません。下のツールで配色を作ると、ここに並びます。';
 }
 refresh();addEventListener('storage',refresh);addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
 const id=new URLSearchParams(location.search).get('palette'),first=id&&readPalettes().find(p=>p.id===id);if(first)apply(first);
}
