// 左のパネルとエフェクトコントロールの並び順。全作品で同じ場所に同じ項目が来るよう、ここ1か所で決める。
// 作品は好きな順に書いてよい。共通の項目だけが、作品固有の設定の下に、決まった順で並ぶ
//   作品固有の設定 → 配色・背景 → 壁の絵柄 → カメラ・視点 → 光と影 → 仕上げ → 建物マスク → 音・テンポ連動 → 手で加えた動き → 時間・再生 → 計算の細かさ → 出力・シード
export const SECTIONS=['配色・背景','壁の絵柄','カメラ・視点','光と影','仕上げ','建物マスク','音・テンポ連動','手で加えた動き','時間・再生','計算の細かさ','出力・シード'];
const [COLOR,WALL,CAMERA,LIGHT,FINISH,MASK,SOUND,HAND,TIME,CALC,OUT]=SECTIONS;
// 見出しの言い方の違いをそろえる。ここに無い見出しは、その作品だけの設定とみなす
const HEADS=new Map(Object.entries({
 '配色':COLOR,'配色・背景':COLOR,'背景・緑よけ':COLOR,'壁の絵柄':WALL,
 'カメラ':CAMERA,'視点':CAMERA,'視点（立体に見える位置）':CAMERA,'光と影':LIGHT,
 '仕上げ':FINISH,'仕上げ・背景':FINISH,'仕上げ・出力':FINISH,'光・仕上げ':FINISH,
 '建物マスク':MASK,'建物の画像（Black・Nothing）':MASK,
 '音・テンポ連動':SOUND,'音楽連動':SOUND,'自動変化・音楽連動':SOUND,'手で加えた動き':HAND,
 '時間':TIME,'再生':TIME,'再生のしかた':TIME,'1本の長さ':TIME,'シームレスループ':TIME,'時間・出力':TIME,'再生・出力':TIME,'長さ・出力':TIME,
 '画質':CALC,'計算の細かさ':CALC,'出力':OUT,'シード':OUT,'出力・シード':OUT,'合成・生成':OUT
}));
// 見出しとは別の場所に置く項目
const PLACE={background:COLOR,backMode:COLOR,bg:COLOR,output:OUT,outSize:OUT,frameSize:OUT,seed:OUT,lite:OUT,sec:TIME};
const onlyIn={ // 同じIDでも作品によって意味が違うので、元の見出しも見る
 '出力':{size:OUT},'仕上げ':{quality:OUT,winCut:MASK,clip:MASK},'仕上げ・出力':{windows:MASK},'配色・背景':{photoLight:COLOR},
 '光・仕上げ':{lightA:LIGHT,lightE:LIGHT,shadow:LIGHT},'立体感・視点':{persp:CAMERA,eyeX:CAMERA,eyeY:CAMERA,light:LIGHT,shadow:LIGHT},'線の取り出し・出力サイズ':{fit:OUT}
};
const RENAME={'立体感・視点':'立体感','線の取り出し・出力サイズ':'線の取り出し'};
// 見出しの中の順。書いていない項目は、元の順のまま間に入る
const FIRST={[FINISH]:['gain','bright','expo','exposure','contrast','sat','glow','bloom','bloomGlow','glowKey','glowSize','glowWide','bloomSize','ca','blur'],[TIME]:['play','timeBy','sec','dur','loopSec'],[OUT]:['size','frameSize','outSize','fit','output','quality','lite'],[CAMERA]:['camMode','cameraMode']};
const LAST={[COLOR]:['backMode','background','bg','photoLight'],[FINISH]:['mirror','kaleido'],[OUT]:['matte','seed']};
// 同じ働きの項目の名前をそろえる
const LABELS={glow:{'にじみ（グロー）':'グロー（光のにじみ）'},expo:{'全体の明るさ':'明るさ'},size:{'サイズ':'出力サイズ'},autoCam:{'自動の動き':'自動カメラ'},yaw:{'横の角度':'回転（横）'},pitch:{'縦の角度':'回転（縦）'},panX:{'横の移動':'移動（横）'},panY:{'縦の移動':'移動（縦）'},background:{'背景色':'背景色 (Background)'},bg:{'背景色（3Dのない部分）':'背景色 (Background)'}};

// groups: [{id,label,items:[{id,…}|{el,…}],open,extra}]
export function arrangeGroups(groups){
 const own=[],common=new Map;
 const into=(name,g)=>{let c=common.get(name);if(!c)common.set(name,c={id:name,label:name,items:[],open:name===COLOR,extra:null});if(g.extra&&HEADS.get(g.label)===name){c.items.push({el:g.extra});g={...g,extra:null}}return c};
 for(const g of groups.filter(Boolean)){
  const items=g.items.filter(Boolean),settings=items.filter(i=>!i.el);
  // 色1つだけの見出し（「花の色」など）は、項目の名前がそのまま残るので「配色・背景」へ入れる
  const home=HEADS.get(g.label)||(settings.length===1&&settings[0].id==='colors'?COLOR:null),rest=[];
  if(home)into(home,g);
  for(const p of items){
   if(!p.el&&LABELS[p.id]?.[p.label]){p.label=LABELS[p.id][p.label]}
   const to=p.el?home:onlyIn[g.label]?.[p.id]||(PLACE[p.id]!==undefined&&(home||['background','output','seed'].includes(p.id))?PLACE[p.id]:home);
   if(to)into(to,g).items.push(p);else rest.push(p);
  }
  if(!home&&(rest.length||g.extra||!items.length))own.push({...g,label:RENAME[g.label]||g.label,items:rest});
 }
 const sorted=SECTIONS.filter(n=>common.get(n)?.items.length).map(n=>{
  const c=common.get(n),a=FIRST[n]||[],z=LAST[n]||[],rank=p=>p.el?500:a.includes(p.id)?a.indexOf(p.id):z.includes(p.id)?1000+z.indexOf(p.id):500;
  // 説明やボタンは、元の位置のすぐ近くに残す
  let last=-1;const keyed=c.items.map((p,i)=>{const r=p.el?last:rank(p);last=r;return [r,i,p]});
  c.items=keyed.sort((x,y)=>x[0]-y[0]||x[1]-y[1]).map(q=>q[2]);return c});
 return [...own,...sorted];
}

// ---------- 左のパネル ----------
const PROJECT=[/使い方/,/書き出す（|^1\. /,/^配色：/,/^(建物の画像|建物)$/,/^読み取り方/,/^出力サイズ/,/^建物の登録/,/^(目印|線の編集|残す領域|発生点|折り目)/,/^(壁|石|背景)|映像|動画/,/.*/,/^(曲|音楽|音声)/,/^位置合わせ/,/^After Effectsへ/,/^プロジェクトファイル/];
const PRESETS=[/^(?!配色|生成|お気に入り)/,/^配色/,/^生成/,/^お気に入り/];
const rankOf=(list,title,other)=>{const i=list.findIndex((r,n)=>n!==other&&r.test(title));return i<0?other:i};
export function placeBlock(pane,block,tab){
 const title=b=>b.querySelector(':scope>h3')?.textContent.trim()||'',rank=b=>{const t=title(b);if(tab==='project')return t?rankOf(PROJECT,t,9):b.querySelector('details')?0:99;return t?rankOf(PRESETS,t,0):.5},r=rank(block);
 const next=[...pane.children].find(b=>b!==block&&rank(b)>r);next?next.before(block):pane.append(block);
}
export function arrangePane(pane,tab){for(const b of [...pane.children])placeBlock(pane,b,tab)}
