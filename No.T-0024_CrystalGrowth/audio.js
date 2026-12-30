// 曲を1/30秒ごとの低音・中音・高音の強さに変換する。録画は描画の速さに関係なく、この表を1コマずつ読む
export const RATE=30;
const BANDS=[['lowpass',150],['bandpass',1200],['highpass',4500]];
export async function analyze(file){
 const sr=22050;let source;
 try{source=await new OfflineAudioContext(1,1,sr).decodeAudioData(await file.arrayBuffer())}catch{throw Error('音声を読み込めませんでした。mp3・wav・m4aなどを選んでください。')}
 const levels=await Promise.all(BANDS.map(async([type,frequency])=>{
  const ctx=new OfflineAudioContext(1,source.length,sr),node=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
  filter.type=type;filter.frequency.value=frequency;filter.Q.value=.7;
  node.buffer=source;node.connect(filter).connect(ctx.destination);node.start();
  const data=(await ctx.startRendering()).getChannelData(0),hop=sr/RATE,out=new Float32Array(Math.ceil(data.length/hop));
  for(let i=0;i<out.length;i++){
   const a=Math.floor(i*hop),b=Math.min(data.length,Math.floor((i+1)*hop));
   let sum=0;for(let k=a;k<b;k++)sum+=data[k]*data[k];
   out[i]=Math.sqrt(sum/Math.max(1,b-a));
  }
  // 曲の大きい所を1、静かな所を0にそろえ、余韻を付けてちらつきを抑える
  const sorted=Float32Array.from(out).sort(),low=sorted[Math.floor(out.length*.2)],high=Math.max(low+.003,sorted[Math.floor(out.length*.97)]);
  let hold=0;
  for(let i=0;i<out.length;i++){const v=Math.max(0,Math.min(1,(out[i]-low)/(high-low)))**1.5;out[i]=hold=Math.max(v,hold*.82)}
  return out;
 }));
 return {source,duration:source.duration,at(time){
  const p=Math.max(0,time)*RATE,i=Math.floor(p),f=p-i;
  return levels.map(l=>i+1<l.length?l[i]+(l[i+1]-l[i])*f:0);
 }};
}
export function createPlayer(){
 let ctx=null,node=null,origin=0;
 function stop(){try{node?.stop()}catch{}node=null}
 return {stop,playing:()=>!!node,time:()=>node?ctx.currentTime-origin:0,
  play(track,from){
   stop();ctx??=new AudioContext();void ctx.resume();
   const n=node=ctx.createBufferSource();n.buffer=track.source;n.connect(ctx.destination);n.onended=()=>{if(node===n)node=null};
   origin=ctx.currentTime-from;n.start(0,from);
  }};
}
