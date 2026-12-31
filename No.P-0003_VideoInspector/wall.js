// 全部の動画を、実際の縦横の形のまま小さく並べて見せる。合格＝白い枠、規格外＝塗りつぶして×、判定不能＝点線に？、未検査＝角だけ
export function makeWall(canvas,{pick,hover}){
 const c=canvas.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches,INK='#f5f4f0',WARN='#ffd27a';let list=[],sel=null,over=-1,grid={n:1,cw:1,ch:1,x:0,y:0},raf=0,W=0,H=0;const seen=new Map;
 function layout(){const n=Math.max(1,list.length),R=1.62;let best=0;for(let k=1;k<=n;k++){const rows=Math.ceil(n/k),cw=Math.min(W/k,H/rows*R,112);if(cw>best){best=cw;grid={n:k,cw,ch:cw/R}}}const rows=Math.ceil(n/grid.n);grid.x=(W-Math.min(n,grid.n)*grid.cw)/2;grid.y=(H-rows*grid.ch)/2}
 function draw(t=performance.now()){
  raf=0;const d=Math.min(devicePixelRatio||1,2);c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);let moving=false;const {n,cw,ch,x:X,y:Y}=grid,g=Math.max(1.5,cw*.09),bw=cw-g*2,bh=ch-g*2,thin=cw<16;
  list.forEach((e,i)=>{
   const cx=X+(i%n+.5)*cw,cy=Y+((i/n|0)+.5)*ch,a=e.w&&e.h?Math.max(.18,Math.min(6,e.w/e.h)):16/9;let w=bw,h=w/a;if(h>bh){h=bh;w=h*a}const x=cx-w/2,y=cy-h/2,s=e.status;
   c.lineWidth=1;c.globalAlpha=1;
   if(e.busy){moving=true;const k=still?.5:(t/900+i*.13)%1;c.strokeStyle='rgba(245,244,240,.55)';c.strokeRect(x,y,w,h);c.fillStyle='rgba(245,244,240,.14)';c.fillRect(x,y,w*k,h);c.fillStyle=INK;c.fillRect(x+w*k-1,y-2,2,h+4)}
   else if(s==='wait'&&cw<34){c.strokeStyle='rgba(245,244,240,.26)';c.strokeRect(x,y,w,h)}
   else if(s==='wait'){const l=Math.min(w,h)*.28;c.strokeStyle='rgba(245,244,240,.42)';c.beginPath();for(const [px,py,sx,sy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){c.moveTo(px+l*sx,py);c.lineTo(px,py);c.lineTo(px,py+l*sy)}c.stroke()}
   else{
    const at=seen.get(e.id),age=still||at==null?1:Math.min(1,(t-at)/700);if(age<1)moving=true;const m=Math.min(w,h)*.2;
    if(s==='ok'){c.fillStyle=`rgba(245,244,240,${.13+.75*(1-age)**2})`;c.fillRect(x,y,w,h);c.strokeStyle=INK;c.strokeRect(x,y,w,h);if(!thin){c.lineWidth=1.6;c.beginPath();c.moveTo(cx-m,cy+m*.05);c.lineTo(cx-m*.25,cy+m*.75);c.lineTo(cx+m*1.05,cy-m*.7);c.stroke()}}
    else if(s==='ng'){c.fillStyle=WARN;c.fillRect(x,y,w,h);if(!thin){c.strokeStyle='#111';c.lineWidth=2;c.beginPath();c.moveTo(cx-m*.8,cy-m*.8);c.lineTo(cx+m*.8,cy+m*.8);c.moveTo(cx+m*.8,cy-m*.8);c.lineTo(cx-m*.8,cy+m*.8);c.stroke()}}
    else{c.strokeStyle=WARN;c.setLineDash([3,3]);c.strokeRect(x,y,w,h);c.setLineDash([]);if(!thin){c.fillStyle=WARN;c.font=`700 ${Math.max(9,m*2.4)}px Archivo,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('?',cx,cy+1)}}
   }
   if(e.id===sel||i===over){c.globalAlpha=e.id===sel?1:.5;c.strokeStyle='#00dcef';c.lineWidth=2;c.strokeRect(cx-cw/2+1,cy-ch/2+1,cw-2,ch-2)}
  });
  if(moving)queue();
 }
 const queue=()=>{raf||=requestAnimationFrame(draw)};
 const size=()=>{const b=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(!b.width)return;W=b.width;H=b.height;canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);layout();draw()};new ResizeObserver(size).observe(canvas);
 const at=e=>{const b=canvas.getBoundingClientRect(),i=Math.floor((e.clientX-b.left-grid.x)/grid.cw),j=Math.floor((e.clientY-b.top-grid.y)/grid.ch),k=j*grid.n+i;return i>=0&&i<grid.n&&j>=0&&k<list.length?k:-1};
 canvas.onpointermove=e=>{const k=at(e);if(k!==over){over=k;canvas.style.cursor=k<0?'':'pointer';hover(list[k]?.id??null);queue()}};canvas.onpointerleave=()=>{over=-1;hover(null);queue()};canvas.onclick=e=>pick(list[at(e)]?.id??null);
 return {set(next,selected){const now=performance.now(),old=new Map(list.map(e=>[e.id,e]));for(const e of next){const o=old.get(e.id);if(o&&(o.status==='wait'||o.busy)&&e.status!=='wait'&&!e.busy)seen.set(e.id,now)}const same=list.length===next.length;list=next;sel=selected;if(!same)layout();queue()}};
}
