// 案4 作品：全作品の映像を、縦（スマートフォンは横）の帯にして並べる。触れた帯が開く。
import {works} from '../catalog.js';
export async function start(canvas,{touch,say}){
 const c=canvas.getContext('2d',{alpha:false}),n=works.length,im=works.map(w=>{const i=new Image;i.decoding='async';i.src=`../thumbs/${w.no}.webp`;return i});
 await Promise.all(im.slice(0,24).map(i=>i.decode().catch(()=>{})));
 let at=n*.42,open=1,W=1,H=1,named=-1,idle=9;const size=new Float32Array(n);
 return {pixels:2.6e6,resize(w,h){W=w;H=h},
  frame(t,dt,ptr){
   const tall=H>W,len=tall?H:W,breadth=tall?W:H;idle=ptr.dx||ptr.dy||ptr.down?0:idle+dt;
   const target=ptr.seen&&idle<5?(tall?ptr.y:ptr.x)*n:n*(.5+.46*Math.sin(t*.16-.4));at+=(target-at)*(1-Math.exp(-dt*(idle<5?7:1.6)));
   // 触れた場所のまわりだけ帯を広げる。全体の長さは変えない
   let sum=0;for(let i=0;i<n;i++){const d=(i+.5-at);size[i]=1+(tall?13:15)*Math.exp(-d*d*.55)+1.6*Math.exp(-d*d*.02);sum+=size[i]}
   c.fillStyle='#0b0c0d';c.fillRect(0,0,W,H);let pos=0;const gap=Math.max(1,Math.round(len/1400)),hot=Math.max(0,Math.min(n-1,Math.floor(at)));
   for(let i=0;i<n;i++){const s=size[i]/sum*len,a=Math.round(pos),b=Math.round(pos+s)-gap;pos+=s;const g=im[i];if(b<=a||!g.complete||!g.naturalWidth)continue;
    const w=tall?W:b-a,h=tall?b-a:H,iw=g.naturalWidth,ih=g.naturalHeight,k=Math.max(w/iw,h/ih,breadth/(tall?iw:ih)),sw=w/k,sh=h/k,d=Math.abs(i+.5-at);
    c.globalAlpha=.42+.58*Math.exp(-d*d*.35);c.drawImage(g,(iw-sw)/2,(ih-sh)/2,sw,sh,tall?0:a,tall?a:0,w,h)}
   c.globalAlpha=1;if(hot!==named){named=hot;say(`No.${works[hot].no} ${works[hot].name}\n全${n}作品`)}},
  destroy(){im.forEach(i=>i.src='')}};
}
