// 検査する係（Worker）を並べて動かす。返事が30秒なければ、その係を作り直して次へ進む
import {spawn} from './spawn.js?v=1';
const QUIET=30000;
export function makePool({next,done,idle,size}){
 let on=false;const slots=Array.from({length:size},()=>({w:null,it:null,timer:0}));
 const drop=s=>{clearTimeout(s.timer);s.w?.terminate();s.w=null;s.it=null};
 const watch=s=>{clearTimeout(s.timer);s.timer=setTimeout(()=>{const it=s.it;drop(s);if(it)done(it,{trouble:'TIMEOUT'});pump()},QUIET)};
 function finish(s,r){clearTimeout(s.timer);const it=s.it;s.it=null;if(it)done(it,r);pump()}
 function make(s){const w=s.w=spawn();w.onmessage=({data:d})=>{if(s.w!==w||!s.it||d.id!==s.it.id)return;d.tick?watch(s):finish(s,d)};w.onerror=e=>{e.preventDefault?.();if(s.w!==w)return;const it=s.it;drop(s);if(it)done(it,{trouble:'ENGINE_ERROR'});pump()}}
 function give(s,it){
  s.it=it;if(!s.w)make(s);watch(s);s.w.postMessage({id:it.id,file:it.file,entry:it.entry||null});
 }
 // 圧縮されたZIPの中身を広げるのは、同時に1件まで（メモリを使うため）
 function pump(){if(!on)return;for(const s of slots){if(s.it)continue;const busy=slots.some(x=>x.it?.entry?.method===8),it=next(busy);if(!it)break;give(s,it)}if(slots.every(s=>!s.it)&&!next(false,true)){on=false;idle()}}
 for(const s of slots)make(s); // 部品の読み込みは、画面を開いた時に済ませておく
 return {start(){on=true;pump()},stop(){on=false;const back=slots.map(s=>s.it).filter(Boolean);for(const s of slots)if(s.it)drop(s);return back},close(){on=false;slots.forEach(drop)},get on(){return on}};
}
