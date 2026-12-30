// 振動の形（固有モード）と、その固有周波数。周波数を与えると、近いモードほど強く揺れる共鳴の計算をする。
export const NMAX=14,SLOTS=24,SETS=16;
// ベッセル関数 J_n(x)。漸化式を大きい次数から下ろす（Millerの方法）
export function besselJ(n,x){
 if(x<1e-9)return n?0:1;const top=2*Math.ceil((Math.max(n,x)+20+Math.sqrt(40*Math.max(n,x)))/2);let a=0,b=1e-30,sum=0,out=0;
 for(let k=top;k>0;k--){const c=2*k/x*b-a;a=b;b=c;if(Math.abs(b)>1e100){a*=1e-100;b*=1e-100;sum*=1e-100;out*=1e-100}if(k-1===n)out=b;if((k-1)%2===0)sum+=(k-1?2:1)*b}
 return out/sum;
}
const dJ=(n,x)=>n?(besselJ(n-1,x)-besselJ(n+1,x))/2:-besselJ(1,x);
// 円の半径方向の番号ごとの、ふちが止まる／自由に動く条件の解
export const RN=13,RM=9;
function roots(f,count,from){const r=[];let x=from,a=f(x);while(r.length<count){const y=x+.1,b=f(y);if(a*b<0){let l=x,h=y,fl=a;for(let i=0;i<50;i++){const m=(l+h)/2,v=f(m);if(fl*v<=0)h=m;else{l=m;fl=v}}r.push((l+h)/2)}x=y;a=b}return r}
let cache=null;
export function circle(){
 if(cache)return cache;const fixed=[],free=[];for(let n=0;n<RN;n++){fixed.push(roots(x=>besselJ(n,x),RM,.5+n*.5));free.push(roots(x=>dJ(n,x),RM,.5+n*.3))}
 return cache={fixed,free};
}
// 半径方向の形の表。1行に1モード、横が中心（0）から外（1.5倍）まで
export const PW=256;
export function profiles(free){
 const k=circle()[free?'free':'fixed'],d=new Float32Array(PW*RN*RM*2);
 for(let n=0;n<RN;n++)for(let m=0;m<RM;m++){let top=0;const row=(n*RM+m)*PW*2;for(let i=0;i<PW;i++){const r=i/(PW-1)*1.5,v=besselJ(n,k[n][m]*r);d[row+i*2]=v;d[row+i*2+1]=dJ(n,k[n][m]*r)*k[n][m];if(r<=1)top=Math.max(top,Math.abs(v))}for(let i=0;i<PW*2;i++)d[row+i]/=top}
 return d;
}
export const BODIES={plate:'四角い板（クラドニ図形）',rect:'四角い膜',drum:'円い膜（太鼓）',disc:'円い板',water:'水面（多角の波）'};
// 使えるモードの一覧：n・m・符号・固有周波数(Hz)
const lists={};
export function modesOf(body,ratio=1){
 const key=body+ratio.toFixed(2);if(lists[key])return lists[key];const out=[];
 if(body==='plate')for(let n=0;n<=NMAX;n++)for(let m=0;m<=n;m++){if(!n)continue;const hz=9*(n*n+m*m);out.push([n,m,1,hz]);if(n!==m)out.push([n,m,-1,hz*1.012])}
 else if(body==='rect')for(let n=1;n<=NMAX+2;n++)for(let m=1;m<=NMAX;m++)out.push([n,m,1,85*Math.hypot(n/ratio,m)]);
 else if(body==='water')for(let i=0;i<40;i++)out.push([i,0,1,60*Math.pow(1.095,i)]);
 else{const k=circle()[body==='drum'?'fixed':'free'];for(let n=0;n<RN;n++)for(let m=0;m<RM;m++)out.push([n,m,1,body==='drum'?52*k[n][m]:4.2*k[n][m]**2])}
 return lists[key]=out.sort((a,b)=>a[3]-b[3]);
}
// たたく点での大きさ。そこが節のモードは揺れない
export function shapeAt(body,md,x,y,k){
 const [n,m,s]=md,C=(a,v)=>Math.cos(a*Math.PI*(v+1)/2),S=(a,v)=>Math.sin(a*Math.PI*(v+1)/2);
 if(body==='plate')return (C(n,x)*C(m,y)+s*C(m,x)*C(n,y))*.7;if(body==='rect')return S(n,x)*S(m,y);if(body==='water')return 1;
 const r=Math.hypot(x,y),a=Math.atan2(y,x);return besselJ(n,k[n][m]*r)*Math.cos(n*a)*(n?2:1);
}
export const DRIVE={center:['中心',0,0],edge:['ふち',.96,0],corner:['角',.93,.93],off:['ずれた所',.37,.21],all:['全部のモード',0,0]};
// 周波数の強さ spec(hz) から、よく揺れるモードを選んで重みを決める
export function excite(body,ratio,drive,spec,limit=SLOTS){
 const list=modesOf(body,ratio),k=body==='drum'||body==='disc'?circle()[body==='drum'?'fixed':'free']:null,[,x,y]=DRIVE[drive],out=[];
 for(const md of list){const a=drive==='all'?1:shapeAt(body,md,x,y,k),w=spec(md[3])*a;if(Math.abs(w)>1e-3)out.push([md[0],md[1],md[2],w])}
 return out.sort((a,b)=>Math.abs(b[3])-Math.abs(a[3])).slice(0,limit);
}
// 強制振動の共鳴：固有周波数に近いほど大きく、越えると向きが反対になる
export const resonance=(hz,width)=>f=>{const r=(f*f-hz*hz)/(f*hz),g=width;return r===0?1:g*(r<0?-1:1)/Math.hypot(r,g)*(Math.abs(r)<g?Math.max(.6,Math.abs(r)/g):1)};
const slot=(...m)=>Object.fromEntries(m.flatMap(([n,k,a=1],i)=>[['n'+(i+1),n],['m'+(i+1),k],['a'+(i+1),a]]));
export const slots=slot;
export const LOOKS={
 sand:['砂が描くクラドニ図形',{body:'plate',source:'freq',freq:620,area:'square',view:'sand',grain:'light',colors:['#6B4312','#E0A63A','#FFF3CC']}],
 climb:['音が上がると形が変わる',{body:'plate',source:'freq',freq:180,area:'square',view:'sand',sweep:'step',sweepSec:3,sweepTo:1500,colors:['#2FA8E0','#E8FBFF']}],
 drum:['太鼓の膜',{body:'drum',source:'modes',modes:2,...slot([3,3],[6,2,.6]),area:'circle',view:'relief',vib:1,colors:['#0E5E6F','#071018','#FF7A6B'],cam:{yaw:.3,pitch:.8,dist:3}}],
 water:['水面の万華鏡',{body:'water',source:'freq',freq:520,fold:7,area:'full',view:'liquid',vib:.7,colors:['#02060F','#0B3C6F','#2FA8E0','#E8FBFF']}],
 lines:['光の節線',{body:'plate',source:'freq',freq:900,width:.12,area:'full',view:'lines',contours:3,sweep:'back',sweepTo:1500,sweepSec:24,colors:['#5B1AFF','#FF2E9A','#6CF6FF'],bloom:.9}],
 windows:['窓ごとに違う音',{body:'plate',source:'freq',freq:420,area:'tile',tiles:5,spread:1,view:'lines',contours:1,sweep:'step',sweepTo:1300,sweepSec:2,colors:['#FF5A1F','#FFE9A8'],bloom:.8}],
 sheet:['立体の振動面',{body:'rect',source:'modes',modes:3,...slot([3,2],[5,4,.6],[8,3,.4]),area:'full',view:'surface',vib:.6,colors:['#0A7D78','#52F2A0','#C78BFF'],cam:{yaw:.5,pitch:.6,dist:3.3},autoCam:'sway',camSec:30}],
 dance:['跳ねる砂（立体）',{body:'plate',source:'freq',freq:560,area:'square',view:'sand',space:true,hop:1,count:200000,size:1.2,cam:{yaw:.6,pitch:.6,dist:2.5},autoCam:'turn',camSec:50,colors:['#7A1206','#FF5A1F','#FFE9A8']}],
 dots:['光の粒の波',{body:'disc',source:'freq',freq:700,area:'full',view:'dots',vib:.8,cam:{yaw:0,pitch:.7,dist:2.8},colors:['#3C1D7A','#A66BFF','#F6E8FF']}],
 mandala:['円い板の曼荼羅',{body:'disc',source:'modes',modes:3,...slot([8,2],[0,5,.8],[4,3,.7]),area:'circle',view:'sand',colors:['#FF9EBB','#FFF4F6']}],
 beat:['拍で組み替わる模様',{body:'plate',source:'freq',freq:300,sweep:'beat',sweepTo:1700,sweepBeats:2,area:'square',view:'color',vib:0,colors:['#050A18','#17408B','#E8E4D8','#E0452F']}],
 voice:['曲・声が描く図形',{body:'plate',source:'music',area:'square',view:'sand',agility:2,colors:['#52F2A0','#C78BFF','#FFFFFF']}]
};
