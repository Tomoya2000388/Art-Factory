// 画像と動画の書き出し。動画は1コマずつ描いて H.264 の MP4 にする（制作ツールと同じ studio/mp4.js を使う）。
import {makeMp4} from '../../No.0000_Home/studio/mp4.js';
export async function image(s,{w,h,clear}){return s.as(w,h,async art=>{s.draw();const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');if(!clear){g.fillStyle='#000';g.fillRect(0,0,w,h)}g.drawImage(art,0,0);const b=await new Promise(r=>c.toBlob(r,'image/png'));if(!b)throw Error('画像を作れませんでした。小さいサイズで試してください。');return b})}
export const canVideo=()=>typeof VideoEncoder!=='undefined'&&typeof VideoFrame!=='undefined';
export async function video(s,{w,h,seconds,fps=30,progress,signal}){
 const config={codec:w*h>1920*1088?'avc1.420033':'avc1.420028',width:w,height:h,bitrate:Math.round(w*h*8),framerate:fps,avc:{format:'avc'}};
 if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('このサイズの動画は、この端末では作れません。小さいサイズで試してください。');
 return s.as(w,h,async art=>{const samples=[];let description,bad=null;const enc=new VideoEncoder({output(c,m){const data=new Uint8Array(c.byteLength);c.copyTo(data);samples.push({data,key:c.type==='key',timestamp:c.timestamp});const d=m?.decoderConfig?.description;if(d)description=new Uint8Array(ArrayBuffer.isView(d)?d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength):d)},error(e){bad=e}});enc.configure(config);
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{alpha:false}),n=Math.round(seconds*fps);
  try{for(let i=0;i<n;i++){if(signal?.aborted)throw new DOMException('','AbortError');if(bad)throw bad;s.step(1/fps);s.draw();g.fillRect(0,0,w,h);g.drawImage(art,0,0);const f=new VideoFrame(c,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});enc.encode(f,{keyFrame:i%fps===0});f.close();progress?.((i+1)/n);
    do await new Promise(r=>setTimeout(r));while(enc.encodeQueueSize>4)}
   await enc.flush();if(bad)throw bad;return makeMp4({width:w,height:h,fps,samples,description})}finally{if(enc.state!=='closed')enc.close()}})}
