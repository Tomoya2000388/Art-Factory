// データの形・色数の計算・検証（画面には触らない）。形は仕様書 08 の schemaVersion 1。
import {normalizeHex} from './colors.js?v=2';
export const FORMAT='artfactory.color-palette',VERSION=1,MAX_BYTES=10*1024*1024;
export const ROLES={main:'メイン',accent:'アクセント',line:'ライン',background:'背景',neutral:'ニュートラル',other:'その他'};
export const uid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const now=()=>new Date().toISOString();
export function newPalette(name){
 const t=now();
 return {id:uid(),kind:'standalone',name,note:'',tags:[],createdAt:t,updatedAt:t,colors:[],defaultSet:[],constraints:{maxColors:null,includeBlack:true,bannedColors:[]},gradients:[],chapters:[]};
}
export const colorOf=(p,id)=>p.colors.find(c=>c.id===id);
export const used=p=>p.defaultSet.map(s=>({...s,color:colorOf(p,s.colorId)}));
export const reserve=p=>p.colors.filter(c=>!p.defaultSet.some(s=>s.colorId===c.id));
export const gradientsWith=(p,id)=>p.gradients.filter(g=>g.stops.some(s=>s.colorId===id));
// 用途のはじめの割り当て：1色目メイン、2色目アクセント、3色目ライン、あとはその他
const nextRole=p=>['main','accent','line'].find(r=>!p.defaultSet.some(s=>s.role===r))||'other';
export function addColor(p,hex,{name='',adopt=true}={}){
 const c={id:uid(),name,hex,note:''};p.colors.push(c);
 if(adopt)p.defaultSet.push({colorId:c.id,role:nextRole(p)});
 return c;
}
export const adopt=(p,id)=>{if(!p.defaultSet.some(s=>s.colorId===id))p.defaultSet.push({colorId:id,role:nextRole(p)})};
export const release=(p,id)=>{p.defaultSet=p.defaultSet.filter(s=>s.colorId!==id)};
export function removeColor(p,id){ // グラデーションで使っている色は消せない
 if(gradientsWith(p,id).length)return false;
 release(p,id);p.colors=p.colors.filter(c=>c.id!==id);return true;
}
export function move(list,from,to){if(to<0||to>=list.length||from===to)return false;list.splice(to,0,list.splice(from,1)[0]);return true}
// 色数：配色＋グラデーションの指定色を、同じHEXは1色として数える。控えの色は数えない
export function check(p){
 const {maxColors,includeBlack,bannedColors}=p.constraints,set=new Set();
 for(const s of p.defaultSet)set.add(colorOf(p,s.colorId).hex);
 for(const g of p.gradients)for(const s of g.stops)set.add(colorOf(p,s.colorId).hex);
 const count=[...set].filter(h=>includeBlack||h!=='#000000').length;
 return {count,max:maxColors,over:maxColors?Math.max(0,count-maxColors):0,
  banned:bannedColors.filter(b=>set.has(b.hex)),
  bannedReserve:bannedColors.filter(b=>!set.has(b.hex)&&p.colors.some(c=>c.hex===b.hex))};
}
export function warnings(p){
 const c=check(p),out=[];
 if(c.over)out.push(`上限${c.max}色を${c.over}色超えています`);
 for(const b of c.banned)out.push(`禁止色 ${b.hex} を使っています${b.reason?`（${b.reason}）`:''}`);
 return out;
}
export const css=(p,g)=>`linear-gradient(${g.angle}deg, ${g.stops.map(s=>`${colorOf(p,s.colorId).hex} ${+(s.position*100).toFixed(1)}%`).join(', ')})`;
// 別の色IDにした完全な写し
export function clone(p,name=p.name){
 const q=structuredClone(p),map=new Map(),t=now();
 q.id=uid();q.name=name;q.createdAt=q.updatedAt=t;
 for(const c of q.colors){const id=uid();map.set(c.id,id);c.id=id}
 for(const s of q.defaultSet)s.colorId=map.get(s.colorId);
 for(const g of q.gradients){g.id=uid();for(const s of g.stops)s.colorId=map.get(s.colorId)}
 for(const b of q.constraints.bannedColors)b.id=uid();
 return q;
}
export const wrap=palettes=>({format:FORMAT,schemaVersion:VERSION,exportedAt:now(),palettes});
// 読み込みの検証。だめな時は理由を投げる。知らない項目は捨てて、決まった形だけを返す
export function validate(doc){
 const bad=m=>{throw new Error(m)},obj=(v,w)=>v&&typeof v==='object'&&!Array.isArray(v)?v:bad(w+'の形が正しくありません');
 const arr=(v,max,w)=>!Array.isArray(v)?bad(w+'の形が正しくありません'):v.length>max?bad(w+'が多すぎます'):v;
 const str=(v,max,w)=>typeof v!=='string'?bad(w+'が文字ではありません'):v.length>max?bad(w+'が長すぎます'):v;
 const ids=new Set(),id=v=>{str(v,64,'ID');if(!v||ids.has(v))bad('IDが空か、重複しています');ids.add(v);return v};
 const hex=v=>{const h=typeof v==='string'&&/^#/.test(v)&&normalizeHex(v);return h||bad('色コードが正しくありません：'+String(v).slice(0,20))};
 const date=v=>{str(v,40,'日時');return Number.isNaN(Date.parse(v))?bad('日時が正しくありません'):new Date(v).toISOString()};
 obj(doc,'ファイル');
 if(doc.format!==FORMAT)bad('Color Palette Managerのファイルではありません');
 if(doc.schemaVersion!==VERSION)bad('このツールが対応していない版のファイルです');
 return arr(doc.palettes,2000,'パレット').map(p=>{
  obj(p,'パレット');
  if(p.kind!=='standalone'||arr(p.chapters,500,'章').length)bad('章のあるプロジェクトは、試作版ではまだ読み込めません');
  const pid=id(p.id),colors=arr(p.colors,500,'色').map(c=>(obj(c,'色'),{id:id(c.id),name:str(c.name,200,'色名'),hex:hex(c.hex),note:str(c.note??'',5000,'メモ')}));
  const own=new Set(colors.map(c=>c.id)),ref=v=>own.has(v)?v:bad('存在しない色を参照しています'),seen=new Set();
  const defaultSet=arr(p.defaultSet,500,'配色').map(s=>{obj(s,'配色');if(seen.has(s.colorId))bad('配色に同じ色が2回入っています');seen.add(s.colorId);return {colorId:ref(s.colorId),role:Object.hasOwn(ROLES,s.role)?s.role:bad('用途が正しくありません')}});
  const k=obj(p.constraints,'色数のルール');
  if(k.maxColors!==null&&!(Number.isInteger(k.maxColors)&&k.maxColors>0))bad('色数の上限が正しくありません');
  if(typeof k.includeBlack!=='boolean')bad('黒の数え方が正しくありません');
  const bannedColors=arr(k.bannedColors,500,'禁止色').map(b=>(obj(b,'禁止色'),{id:id(b.id),hex:hex(b.hex),reason:str(b.reason??'',500,'理由')}));
  const gradients=arr(p.gradients,200,'グラデーション').map(g=>{
   obj(g,'グラデーション');if(g.type!=='linear'||!Number.isInteger(g.angle)||g.angle<0||g.angle>359)bad('グラデーションの種類か角度が正しくありません');
   const stops=arr(g.stops,16,'グラデーションの色').map(s=>(obj(s,'グラデーションの色'),{colorId:ref(s.colorId),position:s.position}));
   if(stops.length<2||stops[0].position!==0||stops.at(-1).position!==1||stops.some((s,i)=>typeof s.position!=='number'||!Number.isFinite(s.position)||i&&s.position<=stops[i-1].position))bad('グラデーションの位置が正しくありません');
   return {id:id(g.id),name:str(g.name,200,'グラデーション名'),type:'linear',angle:g.angle,stops};
  });
  return {id:pid,kind:'standalone',name:str(p.name,200,'名前'),note:str(p.note??'',5000,'メモ'),tags:arr(p.tags??[],50,'タグ').map(t=>str(t,100,'タグ')),createdAt:date(p.createdAt),updatedAt:date(p.updatedAt),colors,defaultSet,constraints:{maxColors:k.maxColors,includeBlack:k.includeBlack,bannedColors},gradients,chapters:[]};
 });
}
export function parse(text){
 if(text.length>MAX_BYTES)throw new Error('ファイルが大きすぎます（10MBまで）');
 let doc;try{doc=JSON.parse(text)}catch{throw new Error('JSONとして読めませんでした')}
 return validate(doc);
}
