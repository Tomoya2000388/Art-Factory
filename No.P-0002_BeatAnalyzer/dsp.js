// 音の解析（画面とは無関係の計算だけ）。入力は 22,050Hz・モノラルの波形。
//   音が鳴った瞬間（オンセット）：音の成分が急に増えた所。
//   拍：曲全体が一定の速さだと仮定した時の、等間隔の目盛り。オンセットとは別のもの。
export const RATE=22050,N=1024,HOP=256,FPS=RATE/HOP,ALGORITHM='1.1';
export const SENSE={high:1.5,normal:2.5,low:4.5}; // 音の拾いやすさ。値が大きいほど、はっきりした音だけを拾う
const BPM_LO=60,BPM_HI=200;
const median=a=>{if(!a.length)return 0;const b=Float64Array.from(a).sort(),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};

// 実数の波形 N 点の FFT。表と作業用の配列は使い回す
function makeFFT(n){
 const rev=new Uint16Array(n),cos=new Float32Array(n/2),sin=new Float32Array(n/2),re=new Float32Array(n),im=new Float32Array(n),bits=Math.log2(n);
 for(let i=0;i<n;i++){let r=0;for(let b=0;b<bits;b++)r|=((i>>b)&1)<<(bits-1-b);rev[i]=r}
 for(let i=0;i<n/2;i++){cos[i]=Math.cos(2*Math.PI*i/n);sin[i]=-Math.sin(2*Math.PI*i/n)}
 return {re,im,run(x){
  for(let i=0;i<n;i++){re[rev[i]]=x[i];im[i]=0}
  for(let s=2;s<=n;s*=2){const h=s/2,q=n/s;for(let i=0;i<n;i+=s)for(let j=0;j<h;j++){const a=i+j,b=a+h,c=cos[j*q],d=sin[j*q],tr=re[b]*c-im[b]*d,ti=re[b]*d+im[b]*c;re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti}}
 }};
}

// 1. 音の増え方（全体と低音）を、約11.6msごとに求める
function flux(pcm,progress){
 const frames=Math.max(1,Math.ceil(pcm.length/HOP)),all=new Float32Array(frames),low=new Float32Array(frames),kick=new Float32Array(frames),thump=new Float32Array(frames),lin=new Float32Array(frames),mid=new Float32Array(frames),wide=new Float32Array(frames),air=new Float32Array(frames),high=new Float32Array(frames),fft=makeFFT(N),x=new Float32Array(N),win=new Float32Array(N),hz=RATE/N;
 for(let i=0;i<N;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/N);
 const k0=Math.max(1,Math.ceil(30/hz)),k1=Math.min(N/2-1,Math.floor(10000/hz)),kl=Math.floor(160/hz),kc=Math.floor(1200/hz),kd=Math.floor(5000/hz),kh=Math.floor(7500/hz);let prev=new Float32Array(N/2),now=new Float32Array(N/2),bass=0;const raw=new Float32Array(N/2);
 let mean=0;for(const v of pcm)mean+=v;mean/=pcm.length||1;
 for(let f=0;f<frames;f++){
  const at=f*HOP-N/2;for(let i=0;i<N;i++){const j=at+i;x[i]=j>=0&&j<pcm.length?(pcm[j]-mean)*win[i]:0}
  fft.run(x);let a=0,l=0,e=0,th=0,li=0,mi=0,wi=0,ai=0,hi=0;for(let k=1;k<=3;k++)e+=Math.hypot(fft.re[k],fft.im[k]);if(f)kick[f]=Math.max(0,e-bass);bass=e;
  for(let k=k0;k<=k1;k++){const v=Math.hypot(fft.re[k],fft.im[k]),m=now[k]=Math.log1p(4*v),d=m-prev[k];if(f&&d>0){if(k<=kl)l+=d;a+=d*(k<=kl?4:1)}const q=v-raw[k];raw[k]=v;if(f&&q>0){li+=q;if(k<=kl)th+=q;else if(k>=kc&&k<kd)mi+=q;else if(k>=kh)hi+=q}if(f&&d>.12){if(k>=kc&&k<kd)wi++;else if(k>=kh)ai++}}
  all[f]=a;low[f]=l;thump[f]=th;lin[f]=li;mid[f]=mi;high[f]=hi;wide[f]=wi/(kd-kc);air[f]=ai/(k1-kh+1);[prev,now]=[now,prev];if(progress&&f%2000===0)progress(f/frames);
 }
 return {all,low,kick,thump,lin,mid,wide,air,high};
}
// 前後 half 個での中央値と、ばらつき（MAD）。4個おきに求めて間は同じ値を使う
function level(x,half){
 const med=new Float32Array(x.length),mad=new Float32Array(x.length);
 for(let i=0;i<x.length;i+=4){const w=x.subarray(Math.max(0,i-half),Math.min(x.length,i+half+1)),m=median(w),d=median(w.map(v=>Math.abs(v-m)));for(let j=i;j<i+4&&j<x.length;j++){med[j]=m;mad[j]=d}}
 return {med,mad};
}
const top=(x,q)=>{const s=Float32Array.from(x).sort();return s[Math.min(s.length-1,Math.floor(s.length*q))]||0};

// 2. 音が鳴った瞬間。z は「まわりよりどれだけ飛び出しているか」で、拾いやすさはこの値で決める
function onsets(pcm,{all,thump,lin,mid,wide,air,high}){
 // 細かな音の変化に、ドンという低い音の強さを足す（低い音は成分の数が少なく、そのままでは埋もれるため）
 const ka=1/(top(all,.99)||1),kt=top(thump,.99),bass=kt>top(lin,.99)*.03?1/kt:0,x=all.map((v,i)=>v*ka+Math.min(1.5,thump[i]*bass)*.9),L=level(x,Math.round(.75*FPS)),floor=top(x,.995)*.06+1e-6,km=1/(top(mid,.99)||1),out=[],peak=(a,i)=>Math.max(a[i-1],a[i],a[i+1]);
 for(let i=1;i<x.length-1;i++){
  if(x[i]<x[i-1]||x[i]<=x[i+1])continue;const z=(x[i]-L.med[i])/(L.mad[i]+floor);if(z<SENSE.high)continue;
  const o={t:sharpen(pcm,i*HOP/RATE),z,s:x[i]-L.med[i],k:kindOf(peak(thump,i)*bass,peak(mid,i)*km,peak(wide,i),peak(air,i),peak(mid,i)/(peak(high,i)+1e-6))},p=out.at(-1);
  if(p&&o.t-p.t<.08){if(o.s>p.s)out[out.length-1]=o;continue}out.push(o);
 }
 const max=top(out.map(o=>o.s),.98)||1;for(const o of out){o.s=+Math.min(1,o.s/max).toFixed(2);o.z=Math.floor(o.z*100)/100;o.t=+o.t.toFixed(4)} // 保存しても値が変わらない桁にそろえる
 return out;
}
// 音の種類（重なることもある）。低い音＝ドン、中くらいの高さに雑音が広く出る音＝パン、高い所だけに雑音が出る音＝チッ
export const LOW=1,CLAP=2,HAT=4;
const kindOf=(low,mid,wide,air,body)=>{const k=low>.3?LOW:0;return wide>.6&&mid>.3&&body>1.2?k|CLAP:air>.6?k|HAT:k};
// 時刻を、波形の音量が跳ね上がった所（約3ms刻み）に合わせ直す
function sharpen(pcm,t){
 const B=64,at=Math.round((t-.012)*RATE/B),e=k=>{let s=0;for(let i=Math.max(1,k*B);i<Math.min(pcm.length,(k+1)*B);i++){const d=pcm[i]-pcm[i-1];s+=d*d+pcm[i]*pcm[i]*.02}return s/B};
 const E=[];for(let k=at-10;k<=at+26;k++)E.push(e(k));const base=Math.max(...E)*.004+1e-12;let best=-1,b=10;
 for(let i=6;i<=E.length-4;i++){const a=(E[i]+E[i+1]+E[i+2])/3,c=(E[i-1]+E[i-2]+E[i-3]+E[i-4])/4,v=Math.log((a+base)/(c+base))-Math.abs(i-14)*.012;if(v>best){best=v;b=i}}
 return Math.max(0,(at-10+b)*B/RATE);
}

// 3. 拍の速さ
const lerp=(a,x)=>{const i=Math.floor(x);return i<0||i+1>=a.length?0:a[i]+(a[i+1]-a[i])*(x-i)};
function pulse({all,low,kick}){ // 拍を探すための列：まわりとの差だけを残し、飛び抜けた音は抑える
 const half=Math.round(.5*FPS),one=x=>{const y=new Float32Array(x.length),s=new Float64Array(x.length+1);for(let i=0;i<x.length;i++)s[i+1]=s[i]+x[i];for(let i=0;i<x.length;i++){const a=Math.max(0,i-half),b=Math.min(x.length,i+half+1);y[i]=Math.max(0,x[i]-(s[b]-s[a])/(b-a))}const m=top(y,.98)||1;return y.map(v=>Math.sqrt(Math.min(1.5,v/m)))};
 const a=one(all),l=top(low,.98)>1e-4?one(low):a;const x=a.map((v,i)=>v*.6+l[i]*.6),k=top(kick,.99)||1;x.kick=kick.map(v=>Math.min(1.5,v/k));return x;
}
function acf(x,max){let m=0;for(const v of x)m+=v;m/=x.length;const r=new Float32Array(max+1);for(let l=0;l<=max;l++){let s=0;for(let i=0;i+l<x.length;i++)s+=(x[i]-m)*(x[i+l]-m);r[l]=s/(x.length-l)}const z=r[0]||1;return r.map(v=>v/z)}
// 曲全体を1つの速さで見た時の揃い具合。曲が長いほど、わずかな速さの差も見分けられる
function spin(x,bpm,a=0,b=x.length){let c=0,s=0,w=0;const k=2*Math.PI*bpm/60/FPS;for(let i=a;i<b;i++){c+=x[i]*Math.cos(k*i);s+=x[i]*Math.sin(k*i);w+=x[i]}return {r:w?Math.hypot(c,s)/w:0,phase:Math.atan2(s,c)/(2*Math.PI)}}
function polish(x,bpm,range){ // 近くで一番揃う速さを探す
 const sec=x.length/FPS;let step=Math.min(.25,12/sec),best=bpm,top=-1;
 const f=b=>spin(x,b).r+spin(x,b*2).r*.5;
 for(let b=bpm-range;b<=bpm+range;b+=step){const v=f(b);if(v>top){top=v;best=b}}
 for(;step>.002;step/=2)for(const b of [best-step/2,best+step/2]){const v=f(b);if(v>top){top=v;best=b}}
 return best;
}
const near=(t,a,T)=>{const n=Math.round((t-a)/T);return {n,d:t-a-n*T}};
// 拍の位置：1拍の長さで折りたたんで、音が一番集まる所
function phaseOf(x,bpm){
 const T=60/bpm*FPS,B=96,fold=x=>{const h=new Float64Array(B),q=new Float64Array(B);for(let i=0;i<x.length;i++){const p=(i%T)/T*B,k=Math.floor(p),f=p-k;h[k%B]+=x[i]*(1-f);h[(k+1)%B]+=x[i]*f}for(let i=0;i<B;i++)for(let j=-3;j<=3;j++)q[i]+=h[(i+j+B)%B]*(4-Math.abs(j));return q};
 const h=fold(x);let b=h.indexOf(Math.max(...h));
 // 裏拍のベースやハイハットの方が目立つ曲がある。ドンという低い音が半拍ずれた所に集まっていれば、そちらを拍にする
 if(x.kick){const k=fold(x.kick),near=i=>{let m=0;for(let j=-3;j<=10;j++)m=Math.max(m,k[(i+j+B)%B]);return m},o=(b+B/2)%B;if(near(o)>near(b)*1.25&&h[o]>h[b]*.35)b=o}
 return b/B*T/FPS;
}
// 4. 音の時刻に、等間隔の目盛りを当てはめて、速さと位置を仕上げる
function fit(list,bpm,a){
 let T=60/bpm;
 for(const tol of [.07,.05,.035,.025,.025]){
  let W=0,X=0,Y=0,XX=0,XY=0,c=0;for(const o of list){const {n,d}=near(o.t,a,T);if(Math.abs(d)>Math.min(tol,T*.2))continue;const w=o.s*(o.k&LOW?1.5:1);W+=w;X+=w*n;Y+=w*o.t;XX+=w*n*n;XY+=w*n*o.t;c++}
  const D=W*XX-X*X;if(c<4||D<=0)break;const t=(W*XY-X*Y)/D;if(Math.abs(t/T-1)>.02)break;T=t;a=(Y-T*X)/W;
 }
 return {bpm:60/T,a};
}
export function finish(list,x,bpm,range=Math.max(.6,bpm*.01)){
 const sec=x.length/FPS,first=polish(x,bpm,range);let {bpm:b,a}=fit(list,first,phaseOf(x,first));
 // 制作ソフトで作った曲は切りのよい速さが多い。曲の端から端まで20ms以内の差なら、切りのよい値にする
 for(const r of [Math.round(b),Math.round(b*2)/2,Math.round(b*10)/10])if(Math.abs(60/r-60/b)*sec*b/60<.02){let W=0,S=0;for(const o of list){const {d}=near(o.t,a+(60/r-60/b)*0,60/r);if(Math.abs(d)<.03){W+=o.s;S+=d*o.s}}if(W){a+=S/W;b=r}break}
 const T=60/b;a-=Math.floor(a/T+.02)*T;
 // 1拍目は「最初にはっきり鳴る拍」に仮置きする（小節の頭を聞き分けているわけではない）
 const hit=list.find(o=>o.s>.25&&Math.abs(near(o.t,a,T).d)<.05);if(hit)a+=near(hit.t,a,T).n*T;
 return {bpm:+b.toFixed(4),anchor:+Math.max(0,a).toFixed(5)};
}
function quality(list,x,g,active){
 const T=60/g.bpm,strong=list.filter(o=>o.z>=SENSE.normal),tol=Math.min(.05,T*.12);let hitW=0,W=0;const beats=new Set;
 for(const o of strong){const {n,d}=near(o.t,g.anchor,T);W+=o.s;if(Math.abs(d)<=tol){hitW+=o.s;beats.add(n)}}
 const P=Math.min(1,beats.size/Math.max(1,active/T)),R=W?hitW/W:0,F=P+R?2*P*R/(P+R):0;
 // 10秒ごとに区切っても、拍の位置がずれていかないか（速さが変わる曲はここで分かる）
 // 拍・半拍・1/4拍のうち、いちばんそろっている刻みを使って、全体の位置とくらべる
 const h=[1,2,4].map(k=>({k,...spin(x,g.bpm*k)})).sort((a,b)=>b.r-a.r)[0],w=Math.round(10*FPS);
 let ok=0,all=0;for(let i=0;i+w/2<x.length;i+=w){const s=spin(x,g.bpm*h.k,i,Math.min(x.length,i+w));if(s.r<.02)continue;all++;const d=s.phase-h.phase;if(s.r>.1&&Math.abs(d-Math.round(d))<.15)ok++}
 return {P,R,F,steady:all?ok/all:0};
}

export function analyze(pcm,progress=()=>{}){
 const sec=pcm.length/RATE;let sq=0;for(const v of pcm)sq+=v*v;const none=list=>({bpm:null,anchor:null,confidence:'unavailable',candidates:[],onsets:list,pulse:null,lift:new Float32Array(1)});
 if(!pcm.length||Math.sqrt(sq/pcm.length)<1e-5)return none([]);
 const F=flux(pcm,p=>progress(p*.75)),list=onsets(pcm,F),clear=list.filter(o=>o.z>=SENSE.normal);progress(.8);
 const up=lift(pcm,F);if(sec<5||clear.length<4)return {...none(list),lift:up};
 const x=pulse(F),r=acf(x,Math.ceil(FPS*60/BPM_LO*4)+2);progress(.88);
 // 1〜4拍先まで同じ形がくり返す速さほど高得点。人が拍と感じやすい120前後を少しだけ優先する
 const score=b=>{const T=60/b*FPS;let s=0;[1,.8,.6,.6].forEach((w,i)=>{s+=w*Math.max(lerp(r,T*(i+1)),lerp(r,T*(i+1)-.5),lerp(r,T*(i+1)+.5))});return Math.max(0,s/3)*Math.exp(-.5*(Math.log2(b/120)/.95)**2)};
 const tests=[];for(let b=BPM_LO-1;b<=BPM_HI+1;b*=1.004)tests.push([b,score(b)]);
 let peaks=tests.filter(([b,s],i)=>i&&i<tests.length-1&&b>=BPM_LO-.5&&b<=BPM_HI+.5&&s>0&&s>=tests[i-1][1]&&s>tests[i+1][1]).sort((a,b)=>b[1]-a[1]),kept=[];
 for(const q of peaks)if(kept.length<5&&!kept.some(k=>Math.abs(k[0]/q[0]-1)<.04))kept.push(q);
 if(!kept.length)return none(list);
 let c=kept.map(([b,s])=>{const g=finish(clear,x,b),q=quality(clear,x,g,sec),k=score(g.bpm);return {...g,...q,acf:lerp(r,60/g.bpm*FPS),score:(k||s)*(.5+.5*q.F)}}).sort((a,b)=>b.score-a.score);
 c=c.filter((q,i)=>!c.slice(0,i).some(k=>Math.abs(k.bpm/q.bpm-1)<.02));const best=c[0];
 // 半分・倍の速さは、取り違えやすいので必ず候補に出す
 for(const m of [.5,2]){const b=best.bpm*m;if(b<BPM_LO||b>BPM_HI)continue;const k=c.find(k=>Math.abs(k.bpm/b-1)<.02);if(k)k.bpm=b;else c.splice(1,0,{bpm:b,anchor:best.anchor,score:score(b)*.5})}
 c.splice(3);progress(1);
 const rival=c.slice(1).some(k=>k.score>best.score*.85);
 const confidence=best.acf>=.3&&best.F>=.6&&best.steady>=.75&&!rival?'high':best.steady>=.6&&best.F>=.35&&best.acf>=.12?'medium':'low';
 return {bpm:best.bpm,anchor:best.anchor,confidence,candidates:c.map(({bpm,anchor,score})=>({bpm,anchor,score:+score.toFixed(3)})),onsets:list,pulse:x,lift:up,debug:best};
}
// 盛り上がり：音の大きさと、音の動きの多さから、0〜1の線にする（1秒に4点、前後2秒でならす）。目で見るためのもの
export const LIFT=4;
export function lift(pcm,F){
 const n=Math.max(1,Math.ceil(pcm.length/RATE*LIFT)),loud=new Float32Array(n),move=new Float32Array(n),B=RATE/LIFT,f=FPS/LIFT;
 for(let i=0;i<n;i++){let s=0,c=0;for(let j=Math.round(i*B);j<Math.min(pcm.length,(i+1)*B);j++){s+=pcm[j]*pcm[j];c++}loud[i]=Math.sqrt(s/(c||1));let m=0,q=0;for(let j=Math.floor(i*f);j<Math.min(F.all.length,(i+1)*f);j++){m+=F.all[j];q++}move[i]=m/(q||1)}
 const smooth=x=>x.map((_,i)=>{let s=0,w=0;for(let j=-8;j<=8;j++)if(x[i+j]!==undefined){const k=.5+.5*Math.cos(Math.PI*j/9);s+=x[i+j]*k;w+=k}return s/w});
 const a=smooth(loud),b=smooth(move),A=Math.max(...a)||1,M=Math.max(...b)||1,out=a.map((v,i)=>Math.max(0,1+Math.log10(Math.max(1e-6,v/A))*20/24)*.7+b[i]/M*.3),lo=Math.min(top(out,.05),.55),hi=Math.max(...out);
 return hi>0?out.map(v=>Math.max(0,Math.min(1,(v-lo)/(hi-lo||1)))):out.fill(0);
}
// だいたいの速さ（タップなど）から、曲に合う正確な速さと位置を求める
export const refine=(list,x,bpm)=>finish(list.filter(o=>o.z>=SENSE.normal),x,bpm,bpm*.03);

// 波形の表示用：BLOCK 個ごとの最小・最大と、低音の大きさ
export const BLOCK=128;
export function peaks(pcm){
 const n=Math.ceil(pcm.length/BLOCK),lo=new Float32Array(n),hi=new Float32Array(n),bass=new Float32Array(n),k=1-Math.exp(-2*Math.PI*150/RATE);let a=0,b=0;
 for(let i=0;i<n;i++){let l=1,h=-1,m=0;for(let j=i*BLOCK;j<Math.min(pcm.length,(i+1)*BLOCK);j++){const v=pcm[j];if(v<l)l=v;if(v>h)h=v;a+=(v-a)*k;b+=(a-b)*k;const q=Math.abs(b);if(q>m)m=q}lo[i]=l;hi[i]=h;bass[i]=m}
 return {lo,hi,bass};
}
