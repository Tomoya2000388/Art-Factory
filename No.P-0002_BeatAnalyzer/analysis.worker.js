// 重い計算を画面と別の場所で行う。{jobId,pcm} を受け取り、途中経過と結果を返す。
import {analyze,peaks} from './dsp.js?v=1';
onmessage=({data:{jobId,pcm}})=>{
 try{
  const wave=peaks(pcm);postMessage({jobId,type:'wave',wave},[wave.lo.buffer,wave.hi.buffer,wave.bass.buffer]);
  let last=0;const result=analyze(pcm,p=>{const now=performance.now();if(now-last>100){last=now;postMessage({jobId,type:'progress',progress:p})}});
  postMessage({jobId,type:'result',result});
 }catch(e){postMessage({jobId,type:'error',error:String(e?.message||e)})}
};
