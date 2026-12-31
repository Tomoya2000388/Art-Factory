// 1コマずつ描いて動画にする（音なし）。MP4（H.264）を優先し、作れない環境では WebM。速さは機種で変わっても、長さとコマ数は変わらない。
import {makeMp4} from '../No.0000_Home/studio/mp4.js?v=20261228-3';
import {makeWebm} from './webm.js?v=1';
const bytes=b=>ArrayBuffer.isView(b)?new Uint8Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)):new Uint8Array(b.slice(0));
export const bitrate=(w,h,fps)=>Math.round(Math.min(80e6,20e6*Math.max(.5,w*h/(1920*1080))**.8*(fps>30?1.4:1)));
// H.264の規格：1コマの大きさと1秒の量から、必要なレベルを選ぶ
function level(w,h,fps){const mb=Math.ceil(w/16)*Math.ceil(h/16);for(const [l,f,s] of [['28',8192,245760],['2A',8704,522240],['33',36864,983040],['34',36864,2073600]])if(mb<=f&&mb*fps<=s)return l;return null}
export async function options(w,h,fps){
 if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined')return [];
 const base={width:w,height:h,bitrate:bitrate(w,h,fps),framerate:fps},l=level(w,h,fps),list=[];
 if(l&&w%2===0&&h%2===0){for(const [p,latencyMode] of [['6400','quality'],['4D00','quality'],['42E0','realtime']])list.push({ext:'mp4',config:{...base,codec:`avc1.${p}${l}`,latencyMode,avc:{format:'avc'}}})}
 list.push({ext:'webm',config:{...base,codec:'vp09.00.51.08'}},{ext:'webm',config:{...base,codec:'vp8'}});
 const ok=await Promise.all(list.map(o=>Promise.race([VideoEncoder.isConfigSupported(o.config).then(r=>r.supported,()=>false),new Promise(r=>setTimeout(r,2500,false))])));
 const good=list.filter((o,i)=>ok[i]);return good.some(o=>o.ext==='mp4')?good.filter(o=>o.ext==='mp4'):good;
}
export class Cancelled extends Error{}
// 画面を固めないための、ひと休み（別のタブを見ている間も遅くならない）
const breathe=()=>new Promise(r=>{const c=new MessageChannel;c.port1.onmessage=()=>{c.port1.close();r()};c.port2.postMessage(0)});
async function encode({ext,config},canvas,draw,N,fps,job){
 const samples=[];let description=null,failed=null;const enc=new VideoEncoder({error:e=>{failed=e},output:(c,meta)=>{const b=meta?.decoderConfig?.description;if(b&&!description)description=bytes(b);const data=new Uint8Array(c.byteLength);c.copyTo(data);samples.push({data,key:c.type==='key',timestamp:c.timestamp})}});
 const check=()=>{if(job.stop)throw new Cancelled;if(failed)throw failed};
 try{
  enc.configure(config);const at=k=>Math.round(k*1e6/fps);
  for(let k=0;k<N;k++){
   while(enc.encodeQueueSize>=4){check();await new Promise(r=>{const t=setTimeout(r,20);enc.addEventListener('dequeue',()=>{clearTimeout(t);r()},{once:true})})}
   check();draw(k);const f=new VideoFrame(canvas,{timestamp:at(k),duration:at(k+1)-at(k),alpha:'discard'});try{enc.encode(f,{keyFrame:k%fps===0})}finally{f.close()}
   if(k%2===0)await breathe();job.progress?.(k+1,N);
  }
  await enc.flush();check();if(samples.length!==N)throw Error(`コマ数が合いません（${samples.length}／${N}）`);
  return ext==='mp4'?makeMp4({width:config.width,height:config.height,fps,samples,description}):makeWebm({width:config.width,height:config.height,fps,samples,codec:config.codec});
 }finally{if(enc.state!=='closed')enc.close()}
}
// できたファイルを開き直して、大きさと長さを確かめる
function verify(blob,w,h,sec){return new Promise((ok,no)=>{const v=document.createElement('video'),url=URL.createObjectURL(blob),end=(f,x)=>{clearTimeout(t);v.removeAttribute('src');v.load();URL.revokeObjectURL(url);f(x)},t=setTimeout(()=>end(ok),5000);v.muted=true;v.preload='metadata';
 v.onloadedmetadata=()=>v.videoWidth!==w||v.videoHeight!==h?end(no,Error(`大きさが合いません（${v.videoWidth}×${v.videoHeight}）`)):Number.isFinite(v.duration)&&Math.abs(v.duration-sec)>.1?end(no,Error(`長さが合いません（${v.duration.toFixed(2)}秒）`)):end(ok);v.onerror=()=>end(no,Error('できた動画を開けませんでした'));v.src=url})}
// 使える方式を順に試す。途中で失敗したものは、できあがりとして渡さない
export async function makeVideo({canvas,draw,N,fps,list,job}){
 let why=Error('このブラウザでは動画を作れません');
 for(const o of list){try{const blob=await encode(o,canvas,draw,N,fps,job);if(job.stop)throw new Cancelled;await verify(blob,canvas.width,canvas.height,N/fps);return {blob,ext:o.ext}}catch(e){if(e instanceof Cancelled||job.stop)throw new Cancelled;console.warn(o.config.codec,e);why=e}}
 throw why;
}
