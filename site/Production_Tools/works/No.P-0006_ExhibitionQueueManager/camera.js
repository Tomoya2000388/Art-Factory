// QRコードを読むカメラ。ブラウザに読み取り機能（BarcodeDetector）があればそれを使い、なければ jsQR を使う（iPad・iPhone）
let worker=null,seq=0;const wait=new Map;
async function reader(){
 if('BarcodeDetector'in self){try{if((await BarcodeDetector.getSupportedFormats()).includes('qr_code')){const d=new BarcodeDetector({formats:['qr_code']});return async v=>(await d.detect(v))[0]?.rawValue||null}}catch{}}
 if(!worker){worker=new Worker(new URL('./scan-worker.js',import.meta.url));worker.onmessage=({data})=>{wait.get(data.id)?.(data.text);wait.delete(data.id)}}
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
 return v=>{const s=Math.min(v.videoWidth,v.videoHeight),n=Math.min(560,s);c.width=c.height=n;g.drawImage(v,(v.videoWidth-s)/2,(v.videoHeight-s)/2,s,s,0,0,n,n);const d=g.getImageData(0,0,n,n),id=++seq;return new Promise(r=>{wait.set(id,r);worker.postMessage({id,pixels:d.data.buffer,w:n,h:n},[d.data.buffer])})};
}
// camera(置く場所のvideo, 読めた時に呼ぶ関数)。同じ券を続けて読まないように、写らなくなるまで2回目は知らせない
export function camera(video,found){
 let stream=null,on=false,paused=false,last='',seen=0,side='environment',run=0;
 const api={
  async start(){const my=++run;on=true;stream?.getTracks().forEach(t=>t.stop());
   if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(Error('camera'),{name:'NotFoundError'});
   const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:side,width:{ideal:1280},height:{ideal:960}}});if(my!==run||!on){s.getTracks().forEach(t=>t.stop());return}
   stream=s;video.srcObject=s;video.style.transform=side==='user'?'scaleX(-1)':'';await video.play();const read=await reader();
   (async()=>{while(on&&my===run){if(!paused&&!document.hidden&&video.videoWidth){const at=performance.now();let t=null;try{t=await read(video)}catch{}if(!on||my!==run)return;if(t){if(t!==last||at-seen>2500){last=t;seen=at;if(!paused)found(t)}else seen=at}}await new Promise(r=>setTimeout(r,90))}})();
  },
  pause(v){paused=v},forget(){last=''},
  flip(){side=side==='user'?'environment':'user';return api.start()},
  stop(){on=false;run++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null}
 };return api;
}
