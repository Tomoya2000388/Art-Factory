// 建物の透過PNG（黒い窓と外側）を、計算用の地図にする。長さの単位は、出力の高さを1080とした値
export function readMask(source,width,height,cells=480){
 const w=cells,h=Math.max(2,Math.round(cells*height/width)),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0,w,h);const d=g.getImageData(0,0,w,h).data;
 let clear=false;for(let i=3;i<d.length;i+=4)if(d[i]<128){clear=true;break}
 const solid=new Uint8Array(w*h),far=1e6,out=new Float32Array(w*h),inn=new Float32Array(w*h),k=width/w;
 for(let i=0;i<w*h;i++){solid[i]=(clear?d[i*4+3]>127:d[i*4]+d[i*4+1]+d[i*4+2]<230)?1:0;out[i]=solid[i]?0:far;inn[i]=solid[i]?far:0}
 const q=Math.SQRT2,spread=a=>{const at=(x,y)=>x<0||y<0||x>=w||y>=h?far:a[y*w+x];for(let y=0;y<h;y++)for(let x=0;x<w;x++)a[y*w+x]=Math.min(a[y*w+x],at(x-1,y)+1,at(x,y-1)+1,at(x-1,y-1)+q,at(x+1,y-1)+q);for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--)a[y*w+x]=Math.min(a[y*w+x],at(x+1,y)+1,at(x,y+1)+1,at(x+1,y+1)+q,at(x-1,y+1)+q)};
 spread(out);spread(inn);const sd=new Float32Array(w*h);for(let i=0;i<sd.length;i++)sd[i]=(out[i]-inn[i])*k;
 // 窓など、画像の端につながっていない黒い島と、その輪郭
 const label=new Int32Array(w*h),islands=[];let id=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  if(!solid[y*w+x]||label[y*w+x])continue;id++;const list=[y*w+x];label[y*w+x]=id;let edge=false,sx=0,sy=0,x0=w,x1=0,y0=h,y1=0;
  for(let i=0;i<list.length;i++){const p=list[i],px=p%w,py=p/w|0;sx+=px;sy+=py;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);if(!px||!py||px===w-1||py===h-1)edge=true;for(const n of [px?p-1:-1,px<w-1?p+1:-1,p-w,p+w])if(n>=0&&n<w*h&&solid[n]&&!label[n]){label[n]=id;list.push(n)}}
  if(edge||list.length<12)continue;
  const dirs=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],inside=(a,b)=>a>=0&&b>=0&&a<w&&b<h&&label[b*w+a]===id,loop=[];let cx=x,cy=y,dir=0;
  for(let n=0;n<4000;n++){loop.push([(cx+.5)*k,(cy+.5)*k]);let ok=false;for(let t=0;t<8;t++){const e=(dir+6+t)%8;if(inside(cx+dirs[e][0],cy+dirs[e][1])){cx+=dirs[e][0];cy+=dirs[e][1];dir=e;ok=true;break}}if(!ok||cx===x&&cy===y)break}
  islands.push({loop,x:(sx/list.length+.5)*k,y:(sy/list.length+.5)*k,x0:x0*k,x1:(x1+1)*k,y0:y0*k,y1:(y1+1)*k});
 }
 // 正の値＝壁の上（いちばん近い黒までの距離）、負の値＝黒の中
 return {w,h,k,solid,sd,islands,at(x,y){const X=Math.min(w-1.001,Math.max(0,x/k-.5)),Y=Math.min(h-1.001,Math.max(0,y/k-.5)),i=X|0,j=Y|0,f=X-i,e=Y-j,o=j*w+i,r=i+1<w?1:0,u=j+1<h?w:0;return (sd[o]*(1-f)+sd[o+r]*f)*(1-e)+(sd[o+u]*(1-f)+sd[o+u+r]*f)*e}};
}
