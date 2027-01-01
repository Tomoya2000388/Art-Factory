// 曲の解析。30fpsの1コマごとに低音・中音・高音・音量と、いちばん強い周波数を先に計算しておくので、録画は毎回同じ動きになる。
const N=2048;
// 周波数ごとの強さは、40〜8000Hzを等比で48に分けて持つ
export const BANDS=48,bandOf=hz=>Math.floor(Math.log(hz/40)/Math.log(200)*BANDS),bandHz=i=>40*Math.pow(200,(i+.5)/BANDS);
function fft(re,im){
 for(let i=1,j=0;i<N;i++){let b=N>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let len=2;len<=N;len<<=1){const a=-2*Math.PI/len,h=len>>1;for(let k=0;k<h;k++){const c=Math.cos(a*k),s=Math.sin(a*k);for(let i=k;i<N;i+=len){const j=i+h,x=re[j]*c-im[j]*s,y=re[j]*s+im[j]*c;re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y}}}
}
export async function analyse(file,onProgress=()=>{}){
 const ctx=new (window.AudioContext||window.webkitAudioContext)();
 try{
  const buf=await ctx.decodeAudioData(await file.arrayBuffer()),rate=buf.sampleRate,a=buf.getChannelData(0),b=buf.numberOfChannels>1?buf.getChannelData(1):a;
  const total=Math.min(30*600,Math.ceil(buf.duration*30)),win=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N));
  const out={low:new Float32Array(total),mid:new Float32Array(total),high:new Float32Array(total),level:new Float32Array(total),pitch:new Float32Array(total),bands:new Float32Array(total*BANDS),frames:total,name:file.name};
  const re=new Float32Array(N),im=new Float32Array(N),hz=i=>i*rate/N;
  for(let f=0;f<total;f++){
   const at=Math.floor(f/30*rate)-N/2;for(let i=0;i<N;i++){re[i]=((a[at+i]||0)+(b[at+i]||0))*.5*win[i];im[i]=0}fft(re,im);
   let s=[0,0,0],best=0,peak=0;for(let i=1;i<N/2;i++){const h=hz(i),p=re[i]*re[i]+im[i]*im[i];if(h<200)s[0]+=p;else if(h<2000)s[1]+=p;else if(h<9000)s[2]+=p;if(h>50&&h<4000&&p>best){best=p;peak=h}const q=bandOf(h);if(q>=0&&q<BANDS)out.bands[f*BANDS+q]+=p}for(let q=0;q<BANDS;q++)out.bands[f*BANDS+q]=Math.sqrt(out.bands[f*BANDS+q]);
   out.low[f]=Math.sqrt(s[0]);out.mid[f]=Math.sqrt(s[1]);out.high[f]=Math.sqrt(s[2]);out.level[f]=Math.sqrt(s[0]+s[1]+s[2]);out.pitch[f]=peak||(f?out.pitch[f-1]:200);
   if(f%300===299){onProgress(f/total);await new Promise(r=>setTimeout(r))}
  }
  // 音量は曲の中の強い所（上位3%）が1になるようにそろえ、下がるときだけなめらかにする
  for(const k of ['low','mid','high','level']){const v=out[k],top=[...v].sort((x,y)=>x-y)[Math.floor(total*.97)]||1;let e=0;for(let i=0;i<total;i++){const x=Math.min(1.2,v[i]/top);e=Math.max(x,e*.82);v[i]=e}}
  {const v=out.bands,peaks=[];for(let i=0;i<total;i++){let m=0;for(let q=0;q<BANDS;q++)m=Math.max(m,v[i*BANDS+q]);peaks.push(m)}const top=peaks.sort((x,y)=>x-y)[Math.floor(total*.97)]||1;for(let i=0;i<v.length;i++)v[i]=Math.max(Math.min(1.2,v[i]/top),i<BANDS?0:v[i-BANDS]*.8)}
  let p=out.pitch[0];for(let i=0;i<total;i++){p+=(out.pitch[i]-p)*.25;out.pitch[i]=p}
  return out;
 }finally{ctx.close()}
}
