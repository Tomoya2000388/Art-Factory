// 作品に渡す道具（K）。作品はこれを import せず、export default K=>({...}) の K として受け取る（版の管理を1か所にするため）。
// DOMに触らないので、Node（tools/check.mjs）でもそのまま動く。
export const TAU=Math.PI*2,PI=Math.PI,GOLD=PI*(3-Math.sqrt(5));
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,fract=x=>x-Math.floor(x),mod=(a,n)=>((a%n)+n)%n;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const ease=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2},easeOut=t=>1-Math.pow(1-clamp(t),3);
export const rad=d=>d*PI/180,deg=r=>r*180/PI;
export const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b)[a,b]=[b,a%b];return a},lcm=(a,b)=>a&&b?Math.abs(a*b)/gcd(a,b):0;
// 乱数は必ず種から作る。同じ種なら、いつでも同じ作品になる
export const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
export const random=seed=>{let a=typeof seed==='number'?seed>>>0:hash(seed);const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 f.range=(x,y)=>x+(y-x)*f();f.int=(x,y)=>Math.floor(x+(y-x+1)*f());f.pick=l=>l[Math.floor(f()*l.length)];f.normal=()=>Math.sqrt(-2*Math.log(1-f()))*Math.cos(TAU*f());return f};
// なめらかな揺れ（-1〜1）
const h3=(x,y,z)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1103515245)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/2147483648-1};
export const noise=(x,y=0,z=0)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),s=t=>t*t*(3-2*t),u=s(x-X),v=s(y-Y),w=s(z-Z),m=(k)=>mix(mix(h3(X,Y,k),h3(X+1,Y,k),u),mix(h3(X,Y+1,k),h3(X+1,Y+1,k),u),v);return mix(m(Z),m(Z+1),w)};
// ───── 色
export const rgb=x=>{const n=parseInt(x.slice(1),16);return[n>>16,n>>8&255,n&255]};
export const css=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a<0?0:a>1?1:+a.toFixed(4)})`;
export const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export const PALETTES=[['極光','#2de2c5','#3aa0ff','#8a6bff','#ff6fb5','#ffd28a'],['花あかり','#ff5d8f','#ff9a76','#ffd98a','#c79bff','#7cc8ff'],['深海','#0fd4ff','#2b7bff','#2be0a8','#b6f5ff','#5b5bff'],['残照','#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff'],['森','#4be38a','#b7f06a','#23c4a7','#f6e58d','#5aa9ff'],['藤','#b48cff','#7f8cff','#ff8fd8','#e6d4ff','#66e0ff'],['金箔','#ffd773','#ffb347','#fff1c9','#e08b3a','#8fb7c9'],['白光','#ffffff','#cfe4f2','#9db9cc','#f3e9dc','#7f98aa']];
// ───── 数の書き方（LaTeX用）
// 小数は d 桁まで。余分な0は付けない
export const num=(x,d=2)=>{if(!Number.isFinite(x))return x>0?'\\infty':x<0?'-\\infty':'\\text{なし}';const s=x.toFixed(d).replace(/\.?0+$/,m=>m.includes('.')?'':m);return s==='-0'?'0':s};
// ちょうどなら = 、丸めたなら ≒ （日本の教科書の書き方）
export const eq=(x,d=2)=>(Math.abs(x-Number(x.toFixed(d)))<1e-9?'= ':'\\fallingdotseq ')+num(x,d);
export const signed=(x,d=2)=>(x<0?'- ':'+ ')+num(Math.abs(x),d); // 式の途中に書く数
// 文字や関数の前に付ける数。1は書かず、-1は - だけにする
export const coef=(x,d=2)=>{const s=num(x,d);return s==='1'?'':s==='-1'?'-':s};
export const paren=(x,d=2)=>x<0?`(${num(x,d)})`:num(x,d);
export const frac=(a,b)=>{if(!b)return'\\text{なし}';const g=gcd(a,b)||1,s=a*b<0?'-':'';a=Math.abs(a/g);b=Math.abs(b/g);return b===1?s+a:`${s}\\dfrac{${a}}{${b}}`};
// ───── 形（gはCanvasの描画先）
export const poly=(g,pts,close)=>{g.beginPath();for(let i=0;i<pts.length;i++)i?g.lineTo(pts[i][0],pts[i][1]):g.moveTo(pts[i][0],pts[i][1]);if(close)g.closePath()};
export const line=(g,x1,y1,x2,y2)=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
export const dot=(g,x,y,r)=>{g.beginPath();g.arc(x,y,Math.max(r,0),0,TAU);g.fill()};
export const ring=(g,x,y,r)=>{g.beginPath();g.arc(x,y,Math.max(r,0),0,TAU);g.stroke()};
// 光の玉の絵を作り置きして、たくさんの粒を軽く描く：const s=glow([r,g,b]); s(g,x,y,半径,明るさ)
const cache=new Map;
export const glow=c=>{const key=c.map(v=>v&~3).join();let im=cache.get(key);if(!im){im=document.createElement('canvas');im.width=im.height=64;const g=im.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32),w=blend(c,[255,255,255],.75);r.addColorStop(0,css(w));r.addColorStop(.12,css(w,.85));r.addColorStop(.28,css(c,.42));r.addColorStop(.6,css(c,.09));r.addColorStop(1,css(c,0));g.fillStyle=r;g.fillRect(0,0,64,64);if(cache.size>400)cache.clear();cache.set(key,im)}
 return(g,x,y,r,a=1)=>{if(a<=.004||r<=0)return;g.globalAlpha=a>1?1:a;g.drawImage(im,x-r,y-r,r*2,r*2);g.globalAlpha=1}};
