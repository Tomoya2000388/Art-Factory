import { makeMp4 } from './mp4.js?v=20261228-3';
export const OUTPUT=Object.freeze({width:1920,height:1080,fps:30});
const $=id=>document.getElementById(id);
const editable=e=>e.target?.matches?.('input:not([type=range]),textarea,select,[contenteditable=true]');
export const isShortcut=e=>!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&!editable(e);
const LIMIT_BYTES=256*1024*1024, LIMIT_FRAMES=OUTPUT.fps*600;
function bytes(value){return value instanceof ArrayBuffer?new Uint8Array(value.slice(0)):new Uint8Array(value.buffer,value.byteOffset,value.byteLength).slice()}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function stamp(){return new Date().toISOString().replace(/[:.]/g,'-')}
async function supported(size,quality){
 if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined'||typeof VideoEncoder.isConfigSupported!=='function')return null;
 // 1920×1080を超える大きさには、上位レベル（5.1）が必要
 const area=size.width*size.height/(OUTPUT.width*OUTPUT.height);
 for(const codec of area>1||size.width>OUTPUT.width?['avc1.42E033','avc1.420033','avc1.4D0033','avc1.640033']:['avc1.42E028','avc1.420028','avc1.420029']){
  const config={codec,width:size.width,height:size.height,bitrate:Math.round(8_000_000*Math.max(1,area)*quality),framerate:OUTPUT.fps,latencyMode:'realtime',avc:{format:'avc'}};
  let timer;
  try{
   const result=await Promise.race([VideoEncoder.isConfigSupported(config),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),1500)})]);
   if(result&&result.supported)return config;
  }catch{}finally{clearTimeout(timer)}
 }
 return null;
}
export function createStudio({canvas,filename,canRecord=()=>true,beforeFrame=()=>{},frameLimit=()=>Infinity,size=()=>OUTPUT,prepareFrame=null,quality=1,onSave=null}){
 const consoleEl=$('af-console'),button=$('af-record'),elapsed=$('af-time'),badge=$('af-state'),codec=$('af-codec'),status=$('af-status'),stage=$('af-stage');
 let config=null,checking=true,state='idle',encoder=null,timer=0,frames=0,startTime=0,samples=[],description=null,total=0,encoderError=null,delayed=false,limit=LIMIT_FRAMES,probe=0;
 const setStatus=s=>{status.textContent=s};
 const active=()=>state==='recording'||state==='saving';
 const showTime=()=>{elapsed.textContent=(frames/OUTPUT.fps).toFixed(2).padStart(5,'0')};
 function refresh(){
  const ready=!!canRecord();
  consoleEl.dataset.state=state;
  badge.textContent=checking?'CHECKING':state==='recording'?'REC':state==='saving'?'SAVING':!config?'UNSUPPORTED':ready?'STANDBY':'SETUP';
  codec.textContent=checking?'MP4 · 確認中':config?'WEBCODECS MP4':'MP4 非対応';
  button.disabled=checking||!config||state==='saving'||(state==='idle'&&!ready);
  button.textContent=state==='recording'?'■ 録画停止 (SPACE)':state==='saving'?'保存中…':'● 録画開始 (SPACE)';
 }
 async function stop(note=''){
  if(state!=='recording')return;
  state='saving';clearInterval(timer);refresh();
  const current=encoder;
  try{
   if(encoderError)throw encoderError;
   await current.flush();
   if(encoderError)throw encoderError;
   if(samples.length!==frames)throw Error('録画フレームの一部が欠落しました。');
   const blob=makeMp4({width:config.width,height:config.height,fps:OUTPUT.fps,samples,description});
   if(onSave)await onSave(blob,filename+'-'+stamp()+'.mp4',{frames,complete:!note,download});else download(blob,filename+'-'+stamp()+'.mp4');
   setStatus((note?note+' ':'')+frames+'フレーム / '+(frames/OUTPUT.fps).toFixed(2)+'秒のMP4を保存しました。'+(delayed?'処理負荷により実時間より短い場合があります。':''));
  }catch(e){setStatus('MP4保存に失敗しました：'+(e.message||e))}
  finally{try{current.close()}catch{}encoder=null;samples=[];description=null;state='idle';refresh()}
 }
 function sample(){
  const t=Math.round(frames*1e6/OUTPUT.fps);
  const d=Math.round((frames+1)*1e6/OUTPUT.fps)-t;
  let frame;
  try{beforeFrame();frame=new VideoFrame(canvas,{timestamp:t,duration:d});encoder.encode(frame,{keyFrame:frames%(OUTPUT.fps*2)===0});frames++}
  finally{frame?.close()}
 }
 function step(){
  if(state!=='recording')return;
  if(encoderError){void stop();return}
  // 作品側が枚数を指定した録画は、ちょうどその枚数で保存する
  if(limit<LIMIT_FRAMES&&frames>=limit){void stop();return}
  if(frames>=LIMIT_FRAMES||total>=LIMIT_BYTES){void stop('メモリ保護の上限に達したため、録画を停止しました。');return}
  if(document.hidden){void stop('ページが非表示になったため、録画を停止しました。');return}
  const now=performance.now();
  let need=Math.max(1,Math.floor((now-startTime)*OUTPUT.fps/1000)+1)-frames;
  // Keep the queue bounded; catch up gradually instead of terminating on a transient stall.
  // If more than a second is missed, re-anchor the clock instead of encoding a burst of duplicates.
  if(need>30){
   startTime=now-frames*1000/OUTPUT.fps;
   need=1;
   if(limit===LIMIT_FRAMES)delayed=true;
   if(delayed)setStatus('処理負荷によりフレームの取得間隔が伸びています。出力は30fpsですが、実時間より短くなる場合があります。');
  }
  const room=Math.max(0,8-encoder.encodeQueueSize);
  try{
   for(let i=0;i<Math.min(need,room,3)&&frames<limit;i++)sample();
   showTime();
  }catch(e){encoderError=e;void stop()}
 }
 // prepareFrameを渡した作品は、1コマずつ準備を待って書き出す（実時間に合わせない。コマ落ちしない）
 async function pump(){
  while(state==='recording'){
   if(encoderError||frames>=limit){void stop();return}
   if(frames>=LIMIT_FRAMES||total>=LIMIT_BYTES){void stop('メモリ保護の上限に達したため、録画を停止しました。');return}
   if(document.hidden){void stop('ページが非表示になったため、録画を停止しました。');return}
   try{
    await prepareFrame(frames);if(state!=='recording')return;
    while(encoder.encodeQueueSize>4&&!encoderError){await new Promise(r=>setTimeout(r,4));if(state!=='recording')return}
    if(!encoderError){sample();showTime()}
   }catch(e){encoderError=e;void stop();return}
   await new Promise(r=>setTimeout(r));
  }
 }
 function start(){
  if(!config||state!=='idle'||!canRecord())return;
  if(canvas.width!==config.width||canvas.height!==config.height){setStatus('録画用canvasのサイズが'+config.width+'×'+config.height+'ではありません。');return}
  limit=Math.max(1,Math.min(LIMIT_FRAMES,frameLimit()));
  frames=0;total=0;samples=[];description=null;encoderError=null;delayed=false;showTime();setStatus('');
  try{
   encoder=new VideoEncoder({output:(chunk,meta)=>{
    if(meta?.decoderConfig?.description&&!description)description=bytes(meta.decoderConfig.description);
    const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);total+=data.length;
    samples.push({data,key:chunk.type==='key',timestamp:chunk.timestamp});
   },error:e=>{encoderError=e;if(state==='recording')void stop()}});
   encoder.configure(config);
   startTime=performance.now();state='recording';refresh();if(prepareFrame){void pump();return}step();
   if(state==='recording')timer=setInterval(step,1000/OUTPUT.fps/2);
  }catch(e){try{encoder?.close()}catch{}encoder=null;state='idle';setStatus('録画開始に失敗しました：'+(e.message||e));refresh()}
 }
 function toggle(){if(state==='recording')void stop();else if(state==='idle')start()}
 async function full(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.webkitFullscreenElement&&document.webkitExitFullscreen)document.webkitExitFullscreen();else if(stage.requestFullscreen)await stage.requestFullscreen();else if(stage.webkitRequestFullscreen)stage.webkitRequestFullscreen();else setStatus('このブラウザは全画面に対応していません。')}
  catch{setStatus('全画面への切り替えに失敗しました。')}
 }
 function png(){if(!canRecord()){setStatus('作品の準備完了後に保存してください。');return}canvas.toBlob(blob=>{if(blob){download(blob,filename+'-'+stamp()+'.png');setStatus('現在のフレームをPNGとして保存しました。')}else setStatus('PNGを生成できませんでした。')},'image/png')}
 button.addEventListener('click',toggle);
 $('af-full').addEventListener('click',full);
 $('af-png')?.addEventListener('click',png);
 window.addEventListener('keydown',e=>{if(!isShortcut(e))return;if(e.code==='Space'){e.preventDefault();toggle()}else if(e.code==='KeyF'){e.preventDefault();void full()}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='recording')void stop('ページが非表示になったため、録画を停止しました。')});
 window.addEventListener('beforeunload',e=>{if(active()){e.preventDefault();e.returnValue=''}});
 // sizeの値を変えた作品は、resize()で録画できるかを調べ直す（録画中は呼ばない）
 function resize(){
  const id=++probe,now=size();config=null;checking=true;refresh();
  supported({width:now.width,height:now.height},quality).catch(()=>null).then(c=>{if(id!==probe)return;config=c;checking=false;if(!config)setStatus(now.width*now.height>OUTPUT.width*OUTPUT.height?'この環境では'+now.width+'×'+now.height+'のMP4録画を利用できません。出力サイズを1920×1080にするか、別のブラウザ（Chrome等）でお試しください。':'この環境ではH.264 MP4録画を利用できません。作品の操作・PNG保存は利用できます。録画は対応ブラウザ（Chrome等）でお試しください。');else if(id>1)setStatus('');refresh()});
 }
 resize();
 refresh();return {active,refresh,resize,start,stop,full,png,setStatus};
}
export function bindRange(id,callback,format=v=>String(v)){
 const input=$(id),out=$(id+'-value');
 function update(){const v=Number(input.value);if(out)out.textContent=format(v);callback(v)}
 input.addEventListener('input',update);update();
}

export {bindPalette,bindColor,normalizeHex,hexToRgb,samplePalette,applyGradient} from './palette.js?v=20261228-3';
