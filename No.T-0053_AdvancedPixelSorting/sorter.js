// 画面の全画素を「線」に並べ、線の上の区間ごとに、明るさなどの順で本当に並べ替える。
// どの線の形でも、1つの画素は必ず1本の線にだけ入る（画素は増えも減りもしない）
const TAU=Math.PI*2,hash=(a,b)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x7f4a7c15|0,0xc2b2ae35);h^=h>>>13;h=Math.imul(h,0x27d4eb2f);return ((h^h>>>15)>>>0)/4294967296};
// group＝何本目の線か、along＝線の上の位置（どちらも整数）から、画素の並びを作る
function arrange(group,along,n){
 let g0=Infinity,g1=-Infinity,a0=Infinity,a1=-Infinity;for(let i=0;i<n;i++){const g=group[i],a=along[i];if(g<g0)g0=g;if(g>g1)g1=g;if(a<a0)a0=a;if(a>a1)a1=a}
 const c=new Uint32Array(a1-a0+2),t=new Uint32Array(n);for(let i=0;i<n;i++)c[along[i]-a0+1]++;for(let i=1;i<c.length;i++)c[i]+=c[i-1];for(let i=0;i<n;i++)t[c[along[i]-a0]++]=i;
 const start=new Uint32Array(g1-g0+2),order=new Uint32Array(n);for(let i=0;i<n;i++)start[group[i]-g0+1]++;for(let i=1;i<start.length;i++)start[i]+=start[i-1];const p=start.slice();for(let i=0;i<n;i++){const k=t[i];order[p[group[k]-g0]++]=k}
 return {order,start};
}
function vnoise(x,y,s){const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),h=(a,b)=>hash(a+s*31,b);return (h(X,Y)*(1-u)+h(X+1,Y)*u)*(1-v)+(h(X,Y+1)*(1-u)+h(X+1,Y+1)*u)*v}
export function makeLines(kind,w,h,o,luma){
 const n=w*h,group=new Int32Array(n),along=new Int32Array(n),cx=(o.cx+.5)*w,cy=(o.cy+.5)*h;
 if(kind==='linear'){const a=o.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const wob=o.wave?Math.sin((x*c+y*s)/h*o.waveFreq*TAU)*o.wave*h:0;group[i]=Math.round(-x*s+y*c+wob);along[i]=Math.round((x*c+y*s)*2)}return arrange(group,along,n)}
 if(kind==='circle'||kind==='spiral'||kind==='radial'){
  const cut=o.angle*Math.PI/180,rays=Math.round(TAU*Math.max(w,h)*.35),arms=Math.max(1,o.arms);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const dx=x+.5-cx,dy=y+.5-cy,r=Math.hypot(dx,dy);let t=(Math.atan2(dy,dx)-cut)/TAU;t-=Math.floor(t);
   if(kind==='circle'){group[i]=r;along[i]=t*32768}else if(kind==='radial'){group[i]=(t+o.twist*r/h*.25-Math.floor(t+o.twist*r/h*.25))*rays;along[i]=r*2}
   else{const pitch=h/arms*.5,k=r/pitch-t,m=Math.floor(k);group[i]=(k-m)*pitch;along[i]=(m+t+1)*8192}}
  return arrange(group,along,n)}
 if(kind==='path'){
  const q=o.path.map(p=>[p[0]*w,p[1]*h]),S=[];let L=0;for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-3)continue;S.push([a[0],a[1],(b[0]-a[0])/l,(b[1]-a[1])/l,l,L]);L+=l}
  if(!S.length)return makeLines('linear',w,h,{angle:0});
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){let bd=Infinity,bg=0,ba=0;for(let k=0;k<S.length;k++){const s=S[k],dx=x-s[0],dy=y-s[1],u=dx*s[2]+dy*s[3],v=dx*-s[3]+dy*s[2],lo=k===0?-Infinity:0,hi=k===S.length-1?Infinity:s[4],c=u<lo?lo:u>hi?hi:u,d=(u-c)*(u-c)+v*v;if(d<bd){bd=d;bg=Math.sign(v||1)*Math.sqrt(d);ba=s[5]+c}}group[i]=Math.round(bg);along[i]=Math.round(ba*2)}
  return arrange(group,along,n)}
 // ベクトル場：まだ通っていない画素から流れに沿って進み、通った画素を1本の線にする
 const G=8,gw=Math.ceil(w/G)+2,gh=Math.ceil(h/G)+2,vx=new Float32Array(gw*gh),vy=new Float32Array(gw*gh),f=o.fieldFreq/h,s=o.seed;
 const at=(x,y)=>luma[Math.min(h-1,Math.max(0,y|0))*w+Math.min(w-1,Math.max(0,x|0))];
 for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const x=i*G,y=j*G,k=j*gw+i;let a;
  if(o.field==='contour'){let gx=0,gy=0;for(let d=6;d<=30;d*=2.2){gx+=at(x+d,y)-at(x-d,y);gy+=at(x,y+d)-at(x,y-d)}const m=Math.hypot(gx,gy);const N=vnoise(x*f+5,y*f,s)*TAU;vx[k]=-gy+Math.cos(N)*8;vy[k]=gx+Math.sin(N)*8;const l=Math.hypot(vx[k],vy[k])||1;vx[k]/=l;vy[k]/=l;continue}
  if(o.field==='vortex'){let X=0,Y=0;for(let q=0;q<5;q++){const px=(hash(q+s*7,1)*1.2-.1)*w,py=(hash(q+s*7,2)*1.2-.1)*h,dx=x-px,dy=y-py,r=dx*dx+dy*dy+h*h*.004,sg=hash(q+s*7,3)>.5?1:-1;X+=-dy/r*sg;Y+=dx/r*sg}const l=Math.hypot(X,Y)||1;vx[k]=X/l;vy[k]=Y/l;continue}
  a=(vnoise(x*f,y*f,s)+vnoise(x*f*2.1+9,y*f*2.1,s)*.4)*o.fieldTurn*TAU+o.angle*Math.PI/180;vx[k]=Math.cos(a);vy[k]=Math.sin(a)}
 const vec=(x,y)=>{const i=x/G|0,j=y/G|0,u=x/G-i,v=y/G-j,k=j*gw+i,A=(1-u)*(1-v),B=u*(1-v),C=(1-u)*v,D=u*v;return [vx[k]*A+vx[k+1]*B+vx[k+gw]*C+vx[k+gw+1]*D,vy[k]*A+vy[k+1]*B+vy[k+gw]*C+vy[k+gw+1]*D]};
 const used=new Uint8Array(n),order=new Uint32Array(n),starts=[0];let c=0;const lim=w+h;
 // 入口はちらした順にする。端から順に取ると、線の切れ目が片側に寄るため
 const stride=(()=>{let k=Math.floor(n*.61803)|1;const gcd=(a,b)=>b?gcd(b,a%b):a;while(gcd(k,n)>1)k+=2;return k})(),back=new Uint32Array(lim),fwd=(p,dir,put)=>{let x=p%w+.5,y=(p/w|0)+.5,last=p;for(let q=0;q<lim*2;q++){const v=vec(x,y);x+=v[0]*dir*.8;y+=v[1]*dir*.8;if(x<0||y<0||x>=w||y>=h)return;const i=(y|0)*w+(x|0);if(i===last)continue;if(used[i])return;used[i]=1;last=i;if(!put(i))return}};
 for(let q=0,p=0;q<n;q++,p=(p+stride)%n){if(used[p])continue;used[p]=1;let m=0;fwd(p,-1,i=>{back[m++]=i;return m<lim});while(m)order[c++]=back[--m];order[c++]=p;fwd(p,1,i=>{order[c++]=i;return true});starts.push(c)}
 return {order,start:Uint32Array.from(starts)};
}
export function keyOf(kind,px,out){
 const n=out.length;
 if(kind==='luma')for(let i=0;i<n;i++){const c=px[i];out[i]=((c&255)*77+(c>>>8&255)*150+(c>>>16&255)*29)>>>8}
 else if(kind==='red'||kind==='green'||kind==='blue'){const s={red:0,green:8,blue:16}[kind];for(let i=0;i<n;i++)out[i]=px[i]>>>s&255}
 else for(let i=0;i<n;i++){const c=px[i],r=c&255,g=c>>>8&255,b=c>>>16&255,M=r>g?(r>b?r:b):g>b?g:b,m=r<g?(r<b?r:b):g<b?g:b,d=M-m;out[i]=kind==='sat'?(M?d*255/M:0):d?((M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4)*42.5):0}
 return out;
}
const count=new Uint32Array(257);let tmp=new Uint32Array(8192);
// lines上の区間を並べ替えて out に書く。gate=0の画素は動かさない。reach(i)=その画素から始まる区間の最大の長さ
export function sortLines({order,start},px,key,gate,out,{reach,split,edge,reverse,pingpong,seed,jitter}){
 out.set(px);const L=start.length-1;
 for(let l=0;l<L;l++){let a=start[l];const end=start[l+1];let piece=0;
  while(a<end){while(a<end&&!gate[order[a]])a++;if(a>=end)break;
   let max=reach(order[a]);piece++;if(jitter)max*=1-jitter*hash(l*911+piece,seed);max=Math.max(1,max|0);let b=a+1;const stop=Math.min(end,a+max);
   if(split)while(b<stop&&gate[order[b]]&&Math.abs(key[order[b]]-key[order[b-1]])<edge)b++;else while(b<stop&&gate[order[b]])b++;
   const n=b-a;if(n>1){if(n>tmp.length)tmp=new Uint32Array(n*2);count.fill(0);for(let i=a;i<b;i++)count[key[order[i]]+1]++;for(let i=1;i<257;i++)count[i]+=count[i-1];for(let i=a;i<b;i++){const p=order[i];tmp[count[key[p]]++]=px[p]}
    if(pingpong)for(let i=0;i<n;i++){const j=reverse?n-1-i:i;out[order[i&1?b-1-(i>>1):a+(i>>1)]]=tmp[j]}
    else if(reverse)for(let i=0;i<n;i++)out[order[a+i]]=tmp[n-1-i];else for(let i=0;i<n;i++)out[order[a+i]]=tmp[i]}
   a=b}}
 return out;
}
