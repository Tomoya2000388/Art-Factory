// 建物の画像（Black・Line・Nothing・Compare）の読み込み欄。建物の画像を使う全作品で、同じ並び・同じ操作にする。
//   createBuildingImages(suite,{…})  「素材・プロジェクト」に「建物の画像」の欄を作る
//   readPicture(file)                PNG・JPEG・WebP・SVGを読む
//   sortPictures(files,slot,now)     ファイル名（なければ黒い部分の量）から、どの画像かを見分ける
//   combine(pics)                    BlackとNothingの黒い所を、1枚にまとめる
//   isBuildingDrop(files)            ドロップされた画像が、建物の画像らしいか
export const SLOTS={black:['Black','窓などを塗った画像'],line:['Line','窓の細かい線'],nothing:['Nothing','外枠だけ']};
const make=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};

export async function readPicture(file,max=8192){
 let src;
 if(/\.svg$/i.test(file.name)||file.type==='image/svg+xml'){
  const doc=new DOMParser().parseFromString(await file.text(),'image/svg+xml'),s=doc.documentElement;if(s.nodeName!=='svg')throw Error('SVGではありません');
  const vb=(s.getAttribute('viewBox')||'').split(/[\s,]+/).map(Number),num=a=>/%/.test(s.getAttribute(a)||'')?0:parseFloat(s.getAttribute(a))||0,w=num('width')||vb[2]||1920,h=num('height')||vb[3]||1080,k=Math.max(1,1920/w);
  if(!s.getAttribute('viewBox'))s.setAttribute('viewBox',`0 0 ${w} ${h}`);s.setAttribute('width',Math.round(w*k));s.setAttribute('height',Math.round(h*k));
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)],{type:'image/svg+xml'}));src=new Image;
  try{await new Promise((ok,no)=>{src.onload=ok;src.onerror=()=>no(Error('SVGを読めません'));src.src=url})}finally{URL.revokeObjectURL(url)}
 }else src=await createImageBitmap(file);
 const k=Math.min(1,max/Math.max(src.width,src.height)),c=make(src.width*k,src.height*k);c.getContext('2d').drawImage(src,0,0,c.width,c.height);src.close?.();c.name=file.name;return c;
}
// 黒く塗られた所の割合
function ink(p){
 const w=320,h=Math.max(1,Math.round(320*p.height/p.width)),c=make(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(p,0,0,w,h);const d=g.getImageData(0,0,w,h).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i+3]*(765-d[i]-d[i+1]-d[i+2]);return s;
}
// 返す値 {pics:{black,line,nothing}, photo}。見分けられない時は、理由を例外で返す
export async function sortPictures(files,slot='',now={},read=readPicture){
 files=[...files].filter(f=>f.type.startsWith('image/')||/\.svg$/i.test(f.name));if(!files.length)throw Error('画像ファイルを選んでください');
 const pics={...now},left=[],named=new Set;let photo=null;
 for(const f of files){
  const n=f.name.toLowerCase(),k=files.length===1&&slot?slot:Object.keys(SLOTS).find(s=>n.includes(s))||(n.includes('compare')?'compare':'');
  let p;try{p=await read(f)}catch(e){throw Error(e?.jp||'読み込めない画像がありました')}
  if(k==='compare')photo=p;else if(k){pics[k]=p;named.add(k)}else left.push(p);
 }
 if(left.length===1&&files.length===1)pics.black=left[0]; // 名前で分からない1枚は、Blackとみなす
 else if(left.length){ // 黒い部分の少ない順に Nothing・Line・Black とみなす
  const free=['nothing','line','black'].filter(k=>!named.has(k));if(left.length!==free.length)throw Error('どの画像か分かりませんでした。下の枠を押して1枚ずつ選んでください');
  left.map(p=>[ink(p),p]).sort((a,b)=>a[0]-b[0]).forEach(([,p],i)=>{pics[free[i]]=p});
 }
 for(const k in pics)if(!pics[k])delete pics[k];
 return {pics,photo,warn:mixed(pics)?'縦横比の違う画像があります。同じ大きさで書き出した画像を使ってください':''};
}
const mixed=p=>{const r=Object.values(p).map(c=>c.width/c.height);return r.length>1&&Math.max(...r)/Math.min(...r)>1.01};
export function combine({black,line,nothing}){
 const a=black||nothing||line;if(!a)return null;const c=make(a.width,a.height),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(a,0,0);if(black&&nothing){g.globalCompositeOperation='multiply';g.drawImage(nothing,0,0,c.width,c.height)}c.name=a.name;return c;
}
export const isBuildingDrop=files=>{const l=[...files].filter(f=>f.type.startsWith('image/')||/\.svg$/i.test(f.name));return l.length>1||l.some(f=>/(^|[^a-z])(black|line|nothing|compare)([^a-z]|$)/i.test(f.name))};

/* o: {load(files,slot), locked()→true なら受け付けない, samples:{id:名前}, sample(id), clear?() 外せる作品だけ, compare:Compareを単独で選べるか, use:この作品での使い方の説明, before:[], after:[] 欄に足す要素}
   返す値の update(pics,{sample,photo,size}) で、枠の絵と名前を直す。found は読み取り結果の文 */
export function createBuildingImages(suite,o){
 const {h}=suite,slots={},ok=()=>!o.locked?.(),found=h('p',{class:'v2-help'});let slot='';
 const file=h('input',{type:'file',accept:'image/*,.svg',multiple:true,hidden:true,'data-building':'',onchange(){const l=[...file.files];file.value='';if(l.length&&ok())void o.load(l,slot)}}),pick=(k,many=false)=>{if(!ok())return;slot=k;file.multiple=many;file.click()};
 const box=h('div',{class:'v2-slots'},...Object.entries(SLOTS).map(([k,[name,title]])=>{const c=h('canvas',{width:180,height:51}),l=h('small',{text:'未読み込み'});slots[k]={canvas:c,label:l};return h('button',{type:'button',title:`${name}：${title}`,onclick:()=>pick(k)},c,name,l)}));
 const photo=o.compare?h('button',{type:'button',style:'width:100%;margin-top:4px',text:'Compare（写真）を読み込む…',onclick:()=>pick('compare')}):null;
 const samples=Object.entries(o.samples||{}).map(([id,label])=>{const b=h('button',{type:'button',text:label,'aria-pressed':'false',onclick:()=>{if(ok())void o.sample(id)}});b.dataset.value=id;return b}),off=o.clear?h('button',{type:'button',text:'外す',disabled:true,onclick:()=>{if(ok())o.clear()}}):null;
 const help=h('p',{class:'v2-help',text:`${o.use||'Black＝窓の位置、Line＝窓枠の線、Nothing＝書き出す形。'}${o.compare?'Compare（写真）も一緒に選べます。':'Compare（写真）は使いません。'}ドラッグ＆ドロップでも読み込めます。画像は外部に送信されません。`});
 suite.block('project','建物の画像',h('button',{type:'button',text:'Black・Line・Nothingをまとめて読み込む…',style:'width:100%',onclick:()=>pick('',true)}),file,box,photo,h('p',{class:'v2-sub',text:'見本の建物'}),h('div',{class:'v2-grid',style:`--cols:${Math.min(3,samples.length+(off?1:0))}`},...samples,off),...(o.before||[]),found,...(o.after||[]),help);
 return {found,slots,update(pics={},{sample='',photo:compare='',ratio=0}={}){
  const main=pics.nothing||pics.black||pics.line,r=ratio||(main?main.height/main.width:.28);
  for(const k in slots){const p=pics[k],{canvas:c,label:l}=slots[k];c.width=180;c.height=Math.max(20,Math.round(180*r));if(p)c.getContext('2d').drawImage(p,0,0,c.width,c.height);l.textContent=l.title=p?p.name||'見本':'未読み込み'}
  if(photo)photo.textContent=compare?`Compare：${compare}`:'Compare（写真）を読み込む…';
  for(const b of samples)b.setAttribute('aria-pressed',String(b.dataset.value===sample));if(off)off.disabled=!main&&!compare&&!sample;
 }};
}
