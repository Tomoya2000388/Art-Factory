// Art Factory Studio V2：キーフレームのデータと補間。画面（DOM）には触れないので、どの作品からでも使える。
// 時刻はすべて整数フレーム。設定は安定したIDで管理する。
import {normalizeHex} from './palette.js?v=20261228-3';

// 4種類の固定プリセット。u=区間の正規化時間（0〜1）
export const EASES=Object.freeze({
 linear:{label:'リニア',at:u=>u},
 inout:{label:'イージーイーズ',at:u=>u*u*(3-2*u)},
 in:{label:'イージーイーズイン',at:u=>u*u},
 out:{label:'イージーイーズアウト',at:u=>1-(1-u)*(1-u)}
});
// 次のキーに届いた時に切り替わる型。補間は選べない
const HOLD=new Set(['bool','enum','seed']);
export const isHold=p=>HOLD.has(p.type);
export const MAX_FRAMES=18000;

const same=(a,b)=>a===b||(Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]));
const channels=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mixColor=(a,b,e)=>{const p=channels(a),q=channels(b);return '#'+p.map((v,i)=>Math.round(v+(q[i]-v)*e).toString(16).padStart(2,'0')).join('').toUpperCase()};
const clamp=(v,p)=>Math.min(p.max??Infinity,Math.max(p.min??-Infinity,v));

export function interpolate(param,a,b,ease,u){
 if(isHold(param))return u>=1?b:a;
 const e=(EASES[ease]||EASES.linear).at(u);
 switch(param.type){
  case 'int':return clamp(Math.round(a+(b-a)*e),param);
  case 'color':return mixColor(a,b,e);
  case 'colors':return a.length===b.length?a.map((c,i)=>mixColor(c,b[i],e)):u>=1?b:a;
  case 'vec':return a.map((v,i)=>v+(b[i]-v)*e);
  default:return a+(b-a)*e;
 }
}
// 値を正しい型・範囲にそろえる。使えない値はundefined
export function sanitize(param,v){
 switch(param.type){
  case 'number':return typeof v==='number'&&Number.isFinite(v)?clamp(v,param):undefined;
  case 'int':case 'seed':return typeof v==='number'&&Number.isFinite(v)?clamp(Math.round(v),param):undefined;
  case 'bool':return typeof v==='boolean'?v:undefined;
  case 'enum':return param.options.some(o=>o[0]===v)?v:undefined;
  case 'color':return typeof v==='string'?normalizeHex(v)||undefined:undefined;
  case 'colors':{if(!Array.isArray(v)||!v.length||v.length>(param.max||6))return;const c=v.map(x=>typeof x==='string'?normalizeHex(x):null);return c.every(Boolean)?c:undefined}
  case 'vec':return Array.isArray(v)&&v.length===param.labels.length&&v.every(Number.isFinite)?v.map(x=>clamp(x,param)):undefined;
 }
}

// ---------- 時刻の表記 ----------
export function timecode(frame,fps=30){
 const n=Math.max(0,Math.round(frame)),s=Math.floor(n/fps),p=v=>String(v).padStart(2,'0');
 return [p(Math.floor(s/3600)),p(Math.floor(s/60)%60),p(s%60),p(n%fps)].join(':');
}
// 「105f」「3.5s」「00:00:03:15」のどれでも読む。単位のない数字はunitの単位とみなす。読めなければnull
export function parseTime(text,unit='f',fps=30){
 const t=String(text).normalize('NFKC').trim().toLowerCase();
 if(/^\d+([:;]\d+){1,3}$/.test(t)){
  const p=t.split(/[:;]/).map(Number);while(p.length<4)p.unshift(0);
  return ((p[0]*60+p[1])*60+p[2])*fps+p[3];
 }
 const m=/^(\d+\.?\d*|\.\d+)\s*(f|フレーム|s|sec|秒)?$/.exec(t);
 if(!m)return null;
 const u=m[2]?(m[2]==='f'||m[2]==='フレーム'?'f':'s'):unit;
 return Math.round(Number(m[1])*(u==='s'?fps:1));
}

// params: [{id,label,type,min,max,step,value,…}]
export function createKeyframes({work,params,fps=30,durationFrames=300}){
 const map=new Map(params.map(p=>[p.id,p]));
 const defaults=()=>Object.fromEntries(params.map(p=>[p.id,structuredClone(p.value)]));
 // docは書き換えず、変更のたびに作り直す。元に戻す処理と差分の判定が軽くなる
 let doc={version:2,work,fps,durationFrames,range:[0,durationFrames],base:defaults(),tracks:{}};
 let past=[],future=[],tag=null,locked=false;
 const listeners=new Set();
 function commit(next,t=null){
  if(locked||next===doc)return false;
  const before=doc;
  if(!(t&&t===tag)){past.push(doc);if(past.length>200)past.shift()}
  tag=t;future=[];doc=next;
  for(const f of listeners)f(doc,before);
  return true;
 }
 function travel(from,to){
  if(locked||!from.length)return false;
  const before=doc;to.push(doc);doc=from.pop();tag=null;
  for(const f of listeners)f(doc,before);
  return true;
 }
 // frame以前で最後のキーの位置。無ければ-1
 function indexAt(keys,frame){let a=0,b=keys.length;while(a<b){const m=a+b>>1;if(keys[m].frame<=frame)a=m+1;else b=m}return a-1}
 function valueIn(d,id,frame){
  const keys=d.tracks[id];
  if(!keys)return d.base[id];
  const i=indexAt(keys,frame);
  if(i<0)return keys[0].value;
  const a=keys[i],b=keys[i+1];
  return !b||a.frame===frame?a.value:interpolate(map.get(id),a.value,b.value,a.ease,(frame-a.frame)/(b.frame-a.frame));
 }
 const value=(id,frame)=>valueIn(doc,id,frame);
 function values(frame){const out={...doc.base};for(const id in doc.tracks)out[id]=value(id,frame);return out}
 const put=(keys,key)=>{const i=indexAt(keys,key.frame),out=keys.slice();if(i>=0&&keys[i].frame===key.frame)out[i]=key;else out.splice(i+1,0,key);return out};
 const at=(keys,frame)=>{const i=keys?indexAt(keys,frame):-1;return i>=0&&keys[i].frame===frame?keys[i]:null};
 const inside=f=>Number.isInteger(f)&&f>=0&&f<doc.durationFrames;
 // 新しいキーの補間は、同じ場所にあったキーのものを引き継ぐ。初期値はリニア
 const makeKey=(id,frame,v,ease)=>({frame,value:v,ease:isHold(map.get(id))||!EASES[ease]?'linear':ease});
 // 空になったトラックはOFFにし、最後の値を固定値として残す
 function withTracks(changes){
  const tracks={...doc.tracks},base={...doc.base};
  for(const [id,keys] of Object.entries(changes))if(keys?.length)tracks[id]=keys;else{if(doc.tracks[id])base[id]=doc.tracks[id].at(-1).value;delete tracks[id]}
  return {...doc,tracks,base};
 }
 const byId=list=>{const m=new Map();for(const [id,f] of list){if(!m.has(id))m.set(id,new Set());m.get(id).add(f)}return m};

 const api={
  params,map,fps,
  get doc(){return doc},get locked(){return locked},set locked(v){locked=v},
  get duration(){return doc.durationFrames},get range(){return doc.range},
  value,values,isAnimated:id=>!!doc.tracks[id],keys:id=>doc.tracks[id]||[],keyAt:(id,f)=>at(doc.tracks[id],f),
  on(f){listeners.add(f);return()=>listeners.delete(f)},
  undo:()=>travel(past,future),redo:()=>travel(future,past),canUndo:()=>past.length>0,canRedo:()=>future.length>0,
  // 値の変更はすべてここを通る。ONの項目は今のフレームのキーを追加・更新し、OFFの項目は固定値を変える
  edit(changes,frame,t=null){
   const base={...doc.base},tracks={...doc.tracks};let changed=false;
   for(const [id,raw] of Object.entries(changes)){
    const p=map.get(id),v=p&&sanitize(p,raw);
    if(v===undefined)continue;
    if(tracks[id]){
     const old=at(tracks[id],frame);
     if(same(value(id,frame),v))continue;
     tracks[id]=put(tracks[id],makeKey(id,frame,v,old?.ease));changed=true;
    }else if(!same(base[id],v)){base[id]=v;changed=true}
   }
   return changed&&commit({...doc,base,tracks},t&&`${t}@${frame}`);
  },
  enable(ids,frame){
   const add={};for(const id of [ids].flat())if(map.has(id)&&!doc.tracks[id])add[id]=[makeKey(id,frame,doc.base[id])];
   return Object.keys(add).length>0&&commit(withTracks(add));
  },
  // OFF：キーを消し、今のフレームの値を固定値にする
  disable(id,frame){
   if(!doc.tracks[id])return false;
   const v=value(id,frame),next=withTracks({[id]:null});next.base[id]=v;return commit(next);
  },
  // 今の値のままキーを打つ。OFFの項目はONになる
  addKeys(ids,frame){
   const add={};
   for(const id of [ids].flat())if(map.has(id)&&!at(doc.tracks[id],frame))add[id]=put(doc.tracks[id]||[],makeKey(id,frame,value(id,frame)));
   return Object.keys(add).length>0&&commit(withTracks(add));
  },
  removeKeys(list){
   const out={};for(const [id,frames] of byId(list))if(doc.tracks[id])out[id]=doc.tracks[id].filter(k=>!frames.has(k.frame));
   return Object.keys(out).length>0&&commit(withTracks(out));
  },
  // 選んだキーをまとめて動かせる範囲（コンポジションの外に出さない）
  clampDelta(list,delta){
   if(!list.length)return 0;
   const frames=list.map(k=>k[1]);return Math.max(-Math.min(...frames),Math.min(doc.durationFrames-1-Math.max(...frames),Math.round(delta)));
  },
  // 移動先にすでにある、選んでいないキーの数
  collisions(list,delta){let n=0;for(const [id,frames] of byId(list))for(const f of frames)if(!frames.has(f+delta)&&at(doc.tracks[id],f+delta))n++;return n},
  moveKeys(list,delta){
   delta=api.clampDelta(list,delta);if(!delta)return 0;
   const out={};
   for(const [id,frames] of byId(list)){
    const keys=doc.tracks[id];if(!keys)continue;
    const moved=keys.filter(k=>frames.has(k.frame)).map(k=>({...k,frame:k.frame+delta})),taken=new Set(moved.map(k=>k.frame));
    out[id]=[...keys.filter(k=>!frames.has(k.frame)&&!taken.has(k.frame)),...moved].sort((a,b)=>a.frame-b.frame);
   }
   return commit(withTracks(out))?delta:0;
  },
  setEase(list,ease){
   if(!EASES[ease])return false;
   const out={};for(const [id,frames] of byId(list))if(doc.tracks[id]&&!isHold(map.get(id)))out[id]=doc.tracks[id].map(k=>frames.has(k.frame)?{...k,ease}:k);
   return Object.keys(out).length>0&&commit(withTracks(out));
  },
  // 1個のキーの時刻・値・補間をまとめて変える
  updateKey(id,frame,change){
   const keys=doc.tracks[id],old=at(keys,frame);if(!old)return false;
   const f=change.frame??frame,v=change.value===undefined?old.value:sanitize(map.get(id),change.value);
   if(!inside(f)||v===undefined)return false;
   return commit(withTracks({[id]:put(keys.filter(k=>k!==old),makeKey(id,f,v,change.ease??old.ease))}));
  },
  copy(list){
   const from=Math.min(...list.map(k=>k[1])),out=[];
   for(const [id,f] of list){const k=at(doc.tracks[id],f);if(k)out.push({id,offset:f-from,value:k.value,ease:k.ease})}
   return out;
  },
  // 先頭のキーをframeに合わせて貼る。貼ったキーの一覧を返す
  paste(clip,frame){
   const out={},list=[];
   for(const k of clip){
    const f=frame+k.offset;if(!map.has(k.id)||!inside(f))continue;
    out[k.id]=put(out[k.id]||doc.tracks[k.id]||[],makeKey(k.id,f,k.value,k.ease));list.push([k.id,f]);
   }
   if(list.length)commit(withTracks(out));
   return list;
  },
  keysBeyond:n=>Object.values(doc.tracks).reduce((s,keys)=>s+keys.filter(k=>k.frame>=n).length,0),
  setDuration(n){
   n=Math.max(1,Math.min(MAX_FRAMES,Math.round(n)));if(!Number.isFinite(n)||n===doc.durationFrames)return false;
   const cut={};for(const [id,keys] of Object.entries(doc.tracks))if(keys.at(-1).frame>=n){
    const left=keys.filter(k=>k.frame<n);cut[id]=left.length?left:[makeKey(id,0,keys[0].value)];
   }
   // 全体がワークエリアだった時は、新しい長さに合わせて伸ばす
   const [a,b]=doc.range,whole=a===0&&b===doc.durationFrames,start=whole?0:Math.min(a,n-1);
   return commit({...withTracks(cut),durationFrames:n,range:[start,whole?n:Math.max(start+1,Math.min(b,n))]});
  },
  setRange(a,b,t=null){
   a=Math.max(0,Math.min(doc.durationFrames-1,Math.round(a)));b=Math.max(a+1,Math.min(doc.durationFrames,Math.round(b)));
   return (a!==doc.range[0]||b!==doc.range[1])&&commit({...doc,range:[a,b]},t);
  },
  reset:()=>commit({...doc,base:defaults(),tracks:{}}),
  serialize:()=>structuredClone(doc),
  // 壊れた・古いデータでも、使える値だけを取り出す。作品が違う時は例外
  load(data){
   if(!data||typeof data!=='object'||data.version!==2)throw Error('このツールで保存した設定ファイルではありません。');
   if(data.work!==work)throw Error(`別の作品（No.${String(data.work).slice(0,8)}）の設定ファイルです。`);
   if(data.fps!==fps)throw Error(`${fps}fps以外の設定ファイルには対応していません。`);
   const n=Number.isInteger(data.durationFrames)?Math.max(1,Math.min(MAX_FRAMES,data.durationFrames)):durationFrames;
   const base=defaults(),tracks={};let skipped=0;
   for(const p of params){
    if(data.base&&Object.hasOwn(data.base,p.id)){const v=sanitize(p,data.base[p.id]);if(v===undefined)skipped++;else base[p.id]=v}
    const list=data.tracks&&Object.hasOwn(data.tracks,p.id)?data.tracks[p.id]:null;if(!Array.isArray(list))continue;
    let keys=[];
    for(const k of list){
     const v=k&&sanitize(p,k.value);
     if(v===undefined||!Number.isInteger(k.frame)||k.frame<0||k.frame>=n){skipped++;continue}
     keys=put(keys,makeKey(p.id,k.frame,v,k.ease));
    }
    if(keys.length)tracks[p.id]=keys;
   }
   const r=Array.isArray(data.range)&&data.range.every(Number.isInteger)?data.range:[0,n],a=Math.max(0,Math.min(n-1,r[0])),b=Math.max(a+1,Math.min(n,r[1]));
   commit({version:2,work,fps,durationFrames:n,range:[a,b],base,tracks});
   return skipped;
  },
  // 2つのデータで、idsの値が同じだと言える最後のフレーム。0フレーム目から違えば-1、全部同じならInfinity
  firstChange(a,b,ids){
   let first=Infinity;
   for(const id of ids){
    const p=a.tracks[id],q=b.tracks[id];
    if(p===q&&(p||same(a.base[id],b.base[id])))continue;
    if(!p||!q){first=-1;break}
    let i=0;while(i<p.length&&i<q.length&&p[i].frame===q[i].frame&&p[i].ease===q[i].ease&&same(p[i].value,q[i].value))i++;
    if(i===p.length&&i===q.length)continue;
    first=Math.min(first,i?p[i-1].frame:-1);
   }
   return first;
  }
 };
 return api;
}
