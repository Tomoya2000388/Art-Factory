// 見本の曲。このツールのために、その場で計算して作るオリジナル（音声ファイルは持たない）。124 BPM・32小節・1拍目は0.5秒。
import {context} from './audio.js?v=1';
export const DEMO={name:'見本の曲',bpm:124,start:.5};
export function synth(R=32000){
 const T=60/DEMO.bpm,S=DEMO.start,BARS=32,len=S+BARS*4*T+1.5,x=new Float32Array(Math.ceil(len*R));let q=7;const rnd=()=>(q=q*16807%2147483647)/1073741823-1;
 const voice=(t,sec,f)=>{const a=Math.round(t*R),n=Math.min(x.length-a,Math.round(sec*R));for(let i=0;i<n;i++)x[a+i]+=f(i/R,i)*Math.min(1,i/60)*Math.min(1,(n-i)/200)};
 const hiss=(t,a,dec,high)=>{let p=0,l=0;voice(t,dec*2,u=>{const n=rnd(),h=high?n-p:n-(l+=(n-l)*.12);p=n;return h*a*Math.exp(-u/dec*3)})};
 const kick=(t,a=.95,from=150,to=46,dec=.09)=>{let ph=0;voice(t,dec*4,u=>{ph+=(to+(from-to)*Math.exp(-u*32))/R;return Math.sin(2*Math.PI*ph)*a*Math.exp(-u/dec*1.1)})};
 // 倍音を足したノコギリ波。bright が大きいほど明るい音
 const saw=(t,f,a,sec,dec,bright)=>{const H=Math.min(bright,Math.floor(R/2/f));voice(t,sec,u=>{let s=0;for(let k=1;k<=H;k++)s+=Math.sin(2*Math.PI*f*k*u)/k;return s*a*Math.exp(-u/dec)})};
 const hz=n=>440*2**((n-69)/12),chords=[[57,60,64,67],[53,57,60,64],[48,55,60,64],[55,59,62,66]];
 for(let b=0;b<BARS;b++){
  const t=S+b*4*T,c=chords[(b>>1)%4],part=b>>3,quiet=part===2,full=part===1||part===3; // 静かな導入 → 全部 → 抜き → 全部
  for(const n of c)saw(t,hz(n),quiet?.06:.035,T*4,quiet?1.6:1,4);
  if(b%8===0){hiss(t,.32,1.8,true);kick(t,.6,110,32,.3)}
  for(let i=0;i<4;i++){
   const u=t+i*T;if(!quiet||i===0)kick(u);
   if(full&&i%2)hiss(u,.42,.2,false);
   if(part||b>=4)hiss(u+T/2,.17,.07,true);
   if(full)for(const s of [.25,.75])hiss(u+T*s,.08,.04,true);
   if(!quiet)for(const s of [.5,.75])saw(u+T*s,hz(c[0]-24),.2,T*.24,.12,6);
   if(full||quiet)for(const [s,n] of [[0,0],[.5,2],[.75,3]])saw(u+T*s,hz(c[(n+i)%4]+12),.07,.3,.1,5);
  }
  if(quiet&&b%8===7)for(let i=0;i<16;i++)hiss(t+i*T/4,.08+i*.02,.1,false); // 最後の盛り上がりの前のドラムロール
 }
 for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]*.95)*.85;return x;
}
export async function demoSong(){await new Promise(r=>setTimeout(r,30));const R=32000,x=synth(R),b=context().createBuffer(1,x.length,R);b.getChannelData(0).set(x);return b}
