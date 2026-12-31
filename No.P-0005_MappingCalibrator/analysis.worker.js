// 重い解析を画面と別の場所で行う。画像は1度だけ受け取り、線の種類ごとの「線らしさ」を覚えておく。
import {guess,confidence,analyze} from './engine.js?v=1';
let pic=null;
onmessage=({data:q})=>{
 try{
  if(q.rgba){const d=new Uint8ClampedArray(q.rgba);pic={d,w:q.w,h:q.h,look:guess(d),conf:{}}}
  const kind=q.kind==='auto'?pic.look.kind:q.kind;for(const k in pic.conf)if(k!==kind)delete pic.conf[k];const c=pic.conf[kind]??=confidence(pic.d,kind);
  const r=analyze(c,pic.w,pic.h,q.opts),conf=c.slice();postMessage({id:q.id,kind,look:pic.look,conf,...r},[conf.buffer,r.lab.buffer,r.solid.buffer]);
 }catch(e){postMessage({id:q.id,error:String(e?.message||e)})}
};
