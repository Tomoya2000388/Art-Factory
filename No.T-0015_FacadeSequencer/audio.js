// 音声の解析。先に1コマごとの周波数を計算しておくので、録画でも音とずれない。音声は外部に送信しない
const BANDS=24,FPS=30;
function fft(re,im){
 const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=l){let r=1,m=0;for(let k=0;k<l/2;k++){const p=i+k,q=p+l/2,x=re[q]*r-im[q]*m,y=re[q]*m+im[q]*r;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y;const t=r*wr-m*wi;m=r*wi+m*wr;r=t}}}
}
const spectrum=(x,at,N,win,re,im)=>{for(let i=0;i<N;i++){const s=at+i;re[i]=(s>=0&&s<x.length?x[s]:0)*win[i];im[i]=0}fft(re,im)};
const hann=N=>Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N));
export async function analyzeAudio(file,progress=()=>{}){
 const ctx=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,44100),buf=await ctx.decodeAudioData(await file.arrayBuffer()),sr=buf.sampleRate,len=Math.min(buf.length,sr*600),x=new Float32Array(len);
 for(let c=0;c<buf.numberOfChannels;c++){const d=buf.getChannelData(c);for(let i=0;i<len;i++)x[i]+=d[i]/buf.numberOfChannels}
 const N=2048,win=hann(N),re=new Float32Array(N),im=new Float32Array(N),frames=Math.ceil(len/sr*FPS),data=new Float32Array(frames*BANDS),edge=Array.from({length:BANDS+1},(_,i)=>Math.max(1,Math.round(40*Math.pow(12000/40,i/BANDS)/sr*N)));
 for(let f=0;f<frames;f++){
  spectrum(x,Math.round(f/FPS*sr)-N/2,N,win,re,im);
  for(let b=0;b<BANDS;b++){let s=0,m=0;for(let k=edge[b];k<=Math.max(edge[b],edge[b+1]-1);k++){s+=Math.hypot(re[k],im[k]);m++}data[f*BANDS+b]=Math.log1p(s/m*.5)}
  if(f%300===299){progress(f/frames);await new Promise(r=>setTimeout(r))}
 }
 for(let b=0;b<BANDS;b++){ // 帯域ごとに、静かな所を0、大きい所を1にそろえ、下がるときはゆっくりにする
  const v=[];for(let f=0;f<frames;f++)v.push(data[f*BANDS+b]);const s=v.slice().sort((a,c)=>a-c),lo=s[Math.floor(frames*.1)],hi=Math.max(lo+.05,s[Math.floor(frames*.97)]);let p=0;
  for(let f=0;f<frames;f++){const q=Math.min(1,Math.max(0,(v[f]-lo)/(hi-lo)));p=Math.max(q,p-.09);data[f*BANDS+b]=p}
 }
 return {data,frames,duration:buf.duration,...tempo(x.subarray(0,sr*90),sr)};
}
// 音の立ち上がりの間隔からBPMを、低い音の立ち上がりから最初の拍の位置を見積もる
function tempo(x,sr){
 const N=1024,hop=Math.round(sr/100),win=hann(N),re=new Float32Array(N),im=new Float32Array(N),n=Math.floor((x.length-N)/hop);if(n<400)return {bpm:0,offset:0};
 const old=new Float32Array(N/2),on=new Float32Array(n),low=new Float32Array(n);let was=0;for(let f=0;f<n;f++){spectrum(x,f*hop,N,win,re,im);let s=0;for(let k=1;k<N/2;k++){const m=Math.log1p(Math.hypot(re[k],im[k]));if(m>old[k])s+=(m-old[k])*(k<12?3:1);old[k]=m}on[f]=f?s:0;let l=0;for(let k=1;k<6;k++)l+=Math.hypot(re[k],im[k]);low[f]=f?Math.max(0,l-was):0;was=l}
 const mean=on.reduce((a,v)=>a+v,0)/n;for(let i=0;i<n;i++)on[i]=Math.max(0,on[i]-mean);const at=(t,a=on)=>{const i=Math.floor(t),g=t-i;return i+1<n?a[i]*(1-g)+a[i+1]*g:0},rate=sr/hop;
 let best=[0,0];for(let bpm=70;bpm<180;bpm+=.25){const L=rate*60/bpm;let s=0;for(const m of [1,2,4]){let q=0,c=0;for(let i=0;i+L*m<n;i+=2){q+=on[i]*at(i+L*m);c++}s+=q/c}s*=Math.exp(-(Math.log2(bpm/122)**2)*.6);if(s>best[1])best=[bpm,s]}
 let bpm=best[0];if(Math.abs(bpm-Math.round(bpm))<=.26)bpm=Math.round(bpm);const L=rate*60/bpm;let top=[0,-1];for(let o=0;o<L;o++){let s=0;for(let t=o;t<n;t+=L)s+=at(t,low);if(s>top[1])top=[o,s]}
 return {bpm,offset:+((top[0]*hop+N/2)/sr%(60/bpm)).toFixed(3)};
}
// 拍を渡すと音の強さを返す。音声がないときは、拍に合わせた仮の音を使う
export function soundOf(track,s){
 const rnd=n=>{const v=Math.sin(n*91.7+s.seed)*43758.5453;return v-Math.floor(v)},fr=v=>v-Math.floor(v);
 const real=(b,beat)=>{const f=Math.round((beat*60/s.bpm+s.audioStart)*FPS);return f>=0&&f<track.frames?track.data[f*BANDS+b]:0};
 const fake=(x,beat)=>{const low=Math.exp(-4*fr(beat)),mid=Math.exp(-3*fr(beat*2))*(.45+.55*rnd(Math.floor(beat*2)+Math.floor(x*9)*7)),high=Math.exp(-3*fr(beat*4))*(.2+.8*rnd(Math.floor(beat*4)+Math.floor(x*16)*13));const v=x<.33?low*(1-x)+mid*x:x<.7?mid:high*.85;return Math.min(1,v*.85+.12+.1*Math.sin(beat*1.3+x*9))};
 const band=(x,beat)=>{const v=Math.min(.999,Math.max(0,x));return track?real(Math.floor(v*BANDS),beat):fake(v,beat)};
 const range={low:[0,.25],mid:[.25,.65],high:[.65,1],all:[0,1]};
 return {band,level(kind,beat){const [a,z]=range[kind];let v=0;for(let i=0;i<4;i++)v+=band(a+(z-a)*(i+.5)/4,beat);return Math.min(1,v/4*1.15)}};
}
