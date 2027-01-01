// 音楽ファイルを先に解析して、コマごとの強さにする。録画しても毎回同じ動きになる
const BANDS=16;
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=l){let r=1,m=0;for(let k=0;k<l/2;k++){const p=i+k,q=p+l/2,x=re[q]*r-im[q]*m,y=re[q]*m+im[q]*r;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y;const t=r*wr-m*wi;m=r*wi+m*wr;r=t}}}}
export async function analyzeSound(file){
 const A=window.AudioContext||window.webkitAudioContext,ac=new A;let buf;try{buf=await ac.decodeAudioData(await file.arrayBuffer())}finally{ac.close?.()}
 const sr=buf.sampleRate,L=buf.length,ch=[...Array(buf.numberOfChannels)].map((_,i)=>buf.getChannelData(i)),N=2048,FPS=60,n=Math.min(FPS*600,Math.floor(L/sr*FPS)),bands=Array.from({length:BANDS},()=>new Float32Array(n)),re=new Float32Array(N),im=new Float32Array(N),edge=[...Array(BANDS+1)].map((_,i)=>40*(12000/40)**(i/BANDS)*N/sr);
 for(let f=0;f<n;f++){const s=Math.floor(f/FPS*sr)-N/2;for(let i=0;i<N;i++){let v=0;for(const c of ch)v+=c[s+i]||0;re[i]=v/ch.length*(.5-.5*Math.cos(2*Math.PI*i/N));im[i]=0}fft(re,im);for(let b=0;b<BANDS;b++){let e=0,k=0;for(let j=Math.max(1,Math.floor(edge[b]));j<=Math.max(edge[b],edge[b+1]);j++){e+=Math.hypot(re[j],im[j]);k++}bands[b][f]=Math.log1p(e/Math.max(1,k)*.6)}if(f%400===399)await new Promise(r=>setTimeout(r))}
 for(const b of bands){const q=[...b].sort((x,y)=>x-y),lo=q[Math.floor(n*.1)],hi=Math.max(q[Math.floor(n*.98)],lo+.05);for(let i=0;i<n;i++)b[i]=Math.max(0,Math.min(1.2,(b[i]-lo)/(hi-lo)))}
 return {bands,fps:FPS,frames:n,duration:L/sr,name:file.name};
}
