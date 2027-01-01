// 配色の見え方。建物は全作品共通の見本「洋館」を使う（形はここでは描かない）。
import {MANSION,mansion,path} from '../../../Shared/studio/mansion.js';
import {used} from './model.js?v=7';
let line;
const win=(g,{x,y,w,h,arch})=>{g.beginPath();if(arch){g.moveTo(x,y+h);g.lineTo(x,y+w/2);g.arc(x+w/2,y+w/2,w/2,Math.PI,0);g.lineTo(x+w,y+h);g.closePath()}else g.rect(x,y,w,h)};
export function drawBuilding(canvas,p,bg){
 const {W,H,windows,outline,pil,mid,pediment,medallion}=MANSION,k=canvas.width/W;canvas.height=Math.round((H+20)*k);
 const g=canvas.getContext('2d'),all=used(p),by=(...r)=>all.filter(s=>r.includes(s.role)).map(s=>s.color.hex);
 g.fillStyle=bg;g.fillRect(0,0,canvas.width,canvas.height);if(!all.length)return;
 const back=by('background'),lines=by('line'),accent=by('accent'),rest=by('neutral','other');
 const main=by('main').length?by('main'):accent.length?accent:rest,centre=accent.length?accent:main;
 g.save();g.scale(k,k);g.save();path(g,outline);g.clip();
 back.forEach((c,i)=>{g.fillStyle=c;const h=(H-34)/back.length;g.fillRect(0,34+h*i,W,h+1)}); // 背景＝壁（複数なら上から）
 if(rest.length){ // その他＝柱と破風
  [...pil].sort((a,b)=>a-b).forEach((x,i)=>{g.fillStyle=rest[i%rest.length];g.fillRect(x-19,226,38,804)});
  mid.forEach((x,i)=>{g.fillStyle=rest[i%rest.length];g.fillRect(x-12,214,24,816)});
  g.fillStyle=rest[0];path(g,pediment);g.fill();
 }
 const xs=[...new Set(windows.map(q=>q.x))].sort((a,b)=>a-b);
 for(const q of windows){const c=q.x>1400&&q.x<2440?centre:main,i=xs.indexOf(q.x);if(!c.length)continue;g.fillStyle=c[i%c.length];win(g,q);g.fill()}
 if(accent.length){g.fillStyle=accent[0];g.beginPath();g.arc(...medallion,0,7);g.fill()}
 g.restore();
 if(lines.length){ // ライン＝建物の線（複数なら左から）
  const t=document.createElement('canvas');t.width=W;t.height=H;const q=t.getContext('2d');
  q.save();path(q,outline);q.clip();q.drawImage(line??=mansion().line,0,0);q.drawImage(line,1,0);q.drawImage(line,0,1);q.restore();
  q.strokeStyle='#000';q.lineWidth=5;path(q,outline);q.stroke();q.globalCompositeOperation='source-in';
  lines.forEach((c,i)=>{const w=W/lines.length;q.fillStyle=c;if(i){q.globalCompositeOperation='source-atop'}q.fillRect(i?w*i:0,0,i?w+1:W,H)});
  g.drawImage(t,0,0);
 }
 g.restore();
}
// 大きな見本：まわりを暗くし、投影の光がにじんで床に映った様子を足す。建物の上の色は、指定した色のまま変えない
const flat=document.createElement('canvas'),small=document.createElement('canvas'),tiny=document.createElement('canvas');
export function drawHero(canvas,p,bg){
 const b=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),W=Math.max(2,Math.round(b.width*d)),H=Math.max(2,Math.round(b.height*d)),g=canvas.getContext('2d');
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const w=Math.round(Math.min(W*.98,(H*.8)*MANSION.W/(MANSION.H+20)));flat.width=w;drawBuilding(flat,p,bg);
 const h=flat.height,x=Math.round((W-w)/2),y=Math.round((H-h)*.42),base=y+h*1030/(MANSION.H+20);
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.fillStyle=bg;g.fillRect(0,0,W,H);
 if(bg==='#000000'){
  const shrink=(c,src,k)=>{c.width=Math.ceil(W/k);c.height=Math.ceil(H/k);const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(src,...(src===flat?[x/k,y/k,w/k,h/k]:[0,0,c.width,c.height]))};shrink(small,flat,8);shrink(tiny,small,48);
  g.imageSmoothingQuality='high';g.globalAlpha=.5;g.drawImage(tiny,0,0,W,H);
  g.save();g.beginPath();g.rect(0,base,W,H-base);g.clip();g.translate(0,base*2);g.scale(1,-1);g.globalAlpha=.4;g.drawImage(small,0,0,W,H);g.restore();
  const f=g.createLinearGradient(0,base,0,Math.min(H,base+h*.45));f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(1,'#000');g.globalAlpha=1;g.fillStyle=f;g.fillRect(0,base,W,H-base);
  g.globalCompositeOperation='lighten';g.drawImage(flat,x,y);g.save();g.globalCompositeOperation='source-over';g.beginPath();MANSION.outline.forEach(([a,b])=>g.lineTo(x+a*w/MANSION.W,y+b*w/MANSION.W));g.clip();g.drawImage(flat,x,y);g.restore();g.globalCompositeOperation='source-over';
 }else g.drawImage(flat,x,y);
}
// 1色につき1行：面・線・点
export function drawMarks(canvas,p,bg,size){
 const all=used(p),W=canvas.width,row=Math.round(W*.085),pad=Math.round(W*.02),k=W/1920;canvas.height=Math.max(1,all.length)*row+pad;
 const g=canvas.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,W,canvas.height);
 all.forEach(({color},r)=>{
  const y=pad+r*row,h=row-pad;g.fillStyle=color.hex;
  g.fillRect(pad,y,W*.3-pad,h);
  for(let i=0;i<4;i++){const t=size*k*(i+1)*.75;g.fillRect(W*.33,y+h*(i+.5)/4-t/2,W*.31,t)}
  let s=r*97+7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<70;i++){const x=W*.67+rnd()*(W*.31-pad),yy=y+rnd()*h;g.beginPath();g.arc(x,yy,size*k*(.4+rnd()*1.2),0,7);g.fill()}
 });
}
