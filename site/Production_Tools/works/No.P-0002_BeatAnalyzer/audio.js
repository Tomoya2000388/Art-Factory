// 音の読み込みと再生。再生・解析・確認音のすべてが、デコードした同じ波形と同じ時計を使うので、互いにずれない。
import {RATE} from './dsp.js?v=2';
export const MAX_BYTES=100*1024*1024,MAX_SEC=600;
let ctx;export const context=()=>ctx??=new (window.AudioContext||window.webkitAudioContext)();
export async function decode(file){
 if(!file.size)throw new Error('ファイルが空です。');if(file.size>MAX_BYTES)throw new Error('ファイルが大きすぎます（100MBまで）。MP3にするか、曲を分けてください。');
 const sec=await length(file);if(sec>MAX_SEC+1)throw new Error('曲が長すぎます（10分まで）。');
 let raw,b;try{raw=await file.arrayBuffer()}catch{throw new Error('ファイルを読み込めませんでした。')}
 try{b=await context().decodeAudioData(raw)}catch{throw new Error('この音声は開けませんでした。MP3かWAVのファイルを選んでください。')}
 if(b.duration>MAX_SEC+1)throw new Error('曲が長すぎます（10分まで）。');return b;
}
// 開く前に長さだけを調べる（分からない時は 0）
function length(file){return new Promise(ok=>{const a=new Audio(),u=URL.createObjectURL(file),end=v=>{clearTimeout(t);a.onloadedmetadata=a.onerror=null;a.removeAttribute('src');URL.revokeObjectURL(u);ok(Number.isFinite(v)?v:0)},t=setTimeout(()=>end(0),4000);a.preload='metadata';a.onloadedmetadata=()=>end(a.duration);a.onerror=()=>end(0);a.src=u})}
// 解析用に、22,050Hzのモノラルにする。左右が打ち消し合う音源では、片方だけを使う
export async function toMono(buffer){
 const run=async one=>{const o=new OfflineAudioContext(1,Math.max(1,Math.ceil(buffer.duration*RATE)),RATE),s=o.createBufferSource();s.buffer=buffer;
  if(one&&buffer.numberOfChannels>1){const c=o.createChannelSplitter(buffer.numberOfChannels);s.connect(c);c.connect(o.destination,0)}else s.connect(o.destination);
  s.start();return (await o.startRendering()).getChannelData(0)};
 const rms=x=>{let s=0;for(let i=0;i<x.length;i+=7)s+=x[i]*x[i];return Math.sqrt(s/(x.length/7||1))};
 const mid=await run(false);if(buffer.numberOfChannels<2)return mid;const side=rms(buffer.getChannelData(0));return side>1e-4&&rms(mid)<side*.05?run(true):mid;
}
export class Player{
 constructor(){this.buffer=null;this.playing=false;this.at=0;this.volume=.9;this.click=false;this.loop=null;this.clicks=()=>[];this.onend=()=>{}}
 set(buffer){this.pause();this.buffer=buffer;this.at=0}
 get duration(){return this.buffer?.duration||0}
 // 今、耳に聞こえている位置（スピーカーまでの遅れを引く）
 get time(){if(!this.playing)return this.at;const c=context(),late=c.outputLatency||c.baseLatency||0,u=Math.max(this.from,this.from+c.currentTime-this.t0-late),l=this.on;return l&&u>=l.b?l.a+(u-l.a)%(l.b-l.a):Math.min(this.duration,u)}
 async play(){
  if(!this.buffer||this.playing)return;const c=context(),turn=this.turn=(this.turn||0)+1;
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{} // iPhoneの消音スイッチが入っていても鳴らす
  await c.resume();if(turn!==this.turn||this.playing)return;
  const l=this.on=this.loop&&this.loop.b-this.loop.a>.05?{...this.loop}:null;if(l&&(this.at<l.a-.001||this.at>=l.b-.001))this.at=l.a;
  if(this.at>=this.duration-.01)this.at=0;
  this.bus=c.createGain();this.bus.gain.value=this.volume;this.bus.connect(c.destination);this.src=c.createBufferSource();this.src.buffer=this.buffer;this.src.connect(this.bus);if(l){this.src.loop=true;this.src.loopStart=l.a;this.src.loopEnd=l.b}
  this.from=this.at;this.t0=c.currentTime+.04;this.src.start(this.t0,this.from);this.playing=true;this.sent=this.from-1e-4;
  this.src.onended=()=>{if(turn!==this.turn||!this.playing)return;this.stop();this.at=this.duration;this.onend()};
  this.timer=setInterval(()=>this.tick(),30);this.tick();
 }
 stop(){clearInterval(this.timer);this.playing=false;if(this.src){this.src.onended=null;try{this.src.stop()}catch{}this.src.disconnect();this.src=null}this.bus?.disconnect();this.bus=null}
 pause(){this.turn=(this.turn||0)+1;if(!this.playing)return;const t=this.time;this.stop();this.at=t}
 seek(t){const on=this.playing;if(on)this.stop();this.at=Math.max(0,Math.min(this.duration,t));if(on)this.play()}
 setLoop(l){this.loop=l;if(this.playing)this.seek(this.time)}
 // 再生位置を動かしている間、その場所の音を短く鳴らす（Premiereのスクラブと同じ）
 scrub(t){
  if(!this.buffer||this.playing)return;const c=context();if(c.state!=='running')void c.resume();const now=c.currentTime;if(now<(this.next||0))return;this.next=now+.05;
  const s=c.createBufferSource(),g=c.createGain(),n=.1,at=Math.max(0,Math.min(this.duration-n,t));s.buffer=this.buffer;g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(this.volume,now+.008);g.gain.setValueAtTime(this.volume,now+n-.03);g.gain.linearRampToValueAtTime(0,now+n);s.connect(g);g.connect(c.destination);s.start(now,at,n);s.onended=()=>g.disconnect();
 }
 setVolume(v){this.volume=v;if(this.bus)this.bus.gain.value=v}
 // 通しの時刻 u0〜u1 に鳴るもの。くり返し中は、何周目かを足した時刻にする
 ahead(u0,u1){
  const l=this.on;if(!l)return this.clicks(u0,u1);const L=l.b-l.a,out=[];
  for(let k=Math.max(0,Math.floor((u0-l.a)/L));k<=Math.floor((u1-l.a)/L);k++){const s=Math.max(u0-k*L,l.a),e=Math.min(u1-k*L,l.b);if(e>s)for(const q of this.clicks(s,e))out.push({...q,t:q.t+k*L})}
  return out;
 }
 // 確認音：少し先の拍までを、曲と同じ時計に予約する
 tick(){
  const c=context(),now=this.from+c.currentTime-this.t0,to=now+.15;
  if(this.click)for(const e of this.ahead(Math.max(this.sent,now-.01),to)){
   const o=c.createOscillator(),g=c.createGain(),t=Math.max(c.currentTime,this.t0+e.t-this.from);o.type=e.type==='beat'?'square':'triangle';o.frequency.value=e.type==='manual'?2600:e.type==='onset'?(e.k&4?3400:e.k&2?1500:e.k&1?420:700):e.down?1760:1100;
   g.gain.setValueAtTime(e.type==='onset'?.25:.32,t);g.gain.exponentialRampToValueAtTime(.001,t+.045);o.connect(g);g.connect(this.bus);o.start(t);o.stop(t+.06);
  }
  this.sent=to;
 }
}
