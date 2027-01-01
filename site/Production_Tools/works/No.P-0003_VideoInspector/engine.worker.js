// 1件ずつ検査する係。動画の全体は読まず、情報が書かれた所だけを読む。通信はしない
import mediaInfoFactory from './vendor/mediainfo.js';
import wasm from './vendor/mediainfo-wasm.js';
import {toMeta,sniff} from './model.js?v=1';
import {extract} from './zip.js?v=1';
const MAX_READ=256*2**20;
// 同梱の部品をそのまま渡す（fetch は通信せず、手元のバイトを返すだけにする）
const bytes=Uint8Array.from(atob(wasm),c=>c.charCodeAt(0));self.fetch=async()=>new Response(bytes,{headers:{'Content-Type':'application/wasm'}});
const ready=mediaInfoFactory({format:'object',full:true,locateFile:()=>'mediainfo.wasm'});
self.onmessage=async({data:{id,file,entry}})=>{
 let last=0;const tick=()=>{const n=performance.now();if(n-last>500){last=n;postMessage({id,tick:true})}};
 try{
  const mi=await ready;tick();const b=entry?await extract(file,entry,tick):file;
  if(!b.size){postMessage({id,trouble:'EMPTY_FILE'});return}
  let read=0;const result=await mi.analyzeData(b.size,async(n,at)=>{read+=n;if(read>MAX_READ){const e=new Error('IO_LIMIT');e.code='IO_LIMIT';throw e}const a=new Uint8Array(await b.slice(at,at+n).arrayBuffer());tick();return a});
  const meta=toMeta(result);
  if(meta.kind==='none'){const what=sniff(new Uint8Array(await b.slice(0,4096).arrayBuffer()));if(what){meta.kind='other';meta.what=what}}
  postMessage({id,meta});
 }catch(e){postMessage({id,trouble:e?.code&&typeof e.code==='string'?e.code:/IO_LIMIT/.test(e?.message)?'IO_LIMIT':['NotReadableError','NotFoundError','SecurityError'].includes(e?.name)?'READ_ERROR':'ENGINE_ERROR'})}
};
