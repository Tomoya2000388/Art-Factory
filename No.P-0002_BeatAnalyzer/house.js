// 見本の「洋館」を、使うタイミングに合わせて光らせる。絵は時刻だけで決まるので、止めても戻しても同じになる。
//   拍＝窓が端から中央へ ／ 小節の頭＝全部の窓 ／ ドン＝屋根の三角 ／ パン＝柱 ／ チッ＝壁の帯 ／ その他の音＝柱の一部 ／ 自分の印＝建物全体
import {MANSION as M,mansion,path} from '../No.0000_Home/studio/mansion.js';
const BLUE=[31,107,255],TEAL=[23,229,196],VIOLET=[122,60,255],GOLD=[255,193,69],ICE=[190,235,255],rgb=(c,k)=>`rgb(${c.map(v=>Math.round(v*k))})`;
const win=(g,{x,y,w,h,arch})=>{g.beginPath();if(arch){g.moveTo(x,y+h);g.lineTo(x,y+w/2);g.arc(x+w/2,y+w/2,w/2,Math.PI,0);g.lineTo(x+w,y+h);g.closePath()}else g.rect(x,y,w,h)};
const xs=[...new Set(M.windows.map(q=>q.x))].sort((a,b)=>a-b),col=x=>{const i=xs.indexOf(x);return Math.min(i,xs.length-1-i)};
const pil=[...M.pil,...M.mid].sort((a,b)=>a-b);let line;
export function drawHouse(canvas,ev,t,small=canvas._small??=document.createElement('canvas')){
 const K=canvas.width/M.W,W=canvas.width,H=canvas.height=Math.round((M.H+10)*K),g=canvas.getContext('2d');
 // t から2秒前までの出来事だけで決まる
 let i=0,j=ev.length;while(i<j){const m=(i+j)>>1;ev[m].t<=t+1e-6?i=m+1:j=m}
 const col4=[0,0,0,0],P=new Float32Array(pil.length);let centre=0,low=0,hat=0,all=0,label='';
 for(let k=i-1;k>=0&&t-ev[k].t<2;k--){const e=ev[k],age=t-e.t,v=Math.exp(-age*4.2);
  if(e.type==='beat'){if(e.down){for(let c=0;c<4;c++)col4[c]=Math.max(col4[c],v);centre=Math.max(centre,v)}else{const c=((e.beat??e.n+100)-1)%4;col4[c]=Math.max(col4[c],v*.9);if(c===3)centre=Math.max(centre,v*.35)}}
  else if(e.type==='onset'){const q=Math.exp(-age*8);if(!(e.k&5)||e.k&2)for(let n=0;n<P.length/2;n++)if(e.k&2||(n*7+Math.round(e.t*97))%4===0){P[n]=Math.max(P[n],q);P[P.length-1-n]=Math.max(P[P.length-1-n],q)}if(e.k&1)low=Math.max(low,q);if(e.k&4)hat=Math.max(hat,Math.exp(-age*12))}
  else{all=Math.max(all,Math.exp(-age*2.4));if(!label&&age<1.6)label=e.label}}
 const parts=q=>{
  if(all>.01){q.fillStyle=rgb(GOLD,all*.75);path(q,M.outline);q.fill()}
  pil.forEach((x,n)=>{const wide=M.pil.includes(x)?19:12;if(P[n]>.02){q.fillStyle=rgb(VIOLET,P[n]);q.fillRect(x-wide,226,wide*2,804)}});
  if(hat>.02){q.fillStyle=rgb(ICE,hat*.9);for(const y of M.bands){q.fillRect(130,y,1260,16);q.fillRect(2450,y,1260,16)}for(const y of M.midBands)q.fillRect(1390,y,1060,18)}
  if(low>.02){q.fillStyle=rgb(VIOLET,low);path(q,M.pediment);q.fill()}
  for(const s of M.windows){const mid=s.x>1400&&s.x<2440,c=mid?centre:col4[Math.min(3,col(s.x))];q.fillStyle=rgb(mid?TEAL:BLUE,.07+.93*c);win(q,s);q.fill()}
  q.fillStyle=rgb(TEAL,.1+.9*centre);q.beginPath();q.arc(...M.medallion,0,7);q.fill();
 };
 small.width=Math.ceil(W/12);small.height=Math.ceil(H/12);const s=small.getContext('2d');s.fillStyle='#000';s.fillRect(0,0,small.width,small.height);s.setTransform(K/12,0,0,K/12,0,0);parts(s);
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high';g.globalCompositeOperation='lighter';g.globalAlpha=.6;g.drawImage(small,0,0,W,H);g.globalCompositeOperation='source-over';g.globalAlpha=1;
 g.setTransform(K,0,0,K,0,0);parts(g);
 if(!line){line=document.createElement('canvas');line.width=M.W/2;line.height=M.H/2;const q=line.getContext('2d');q.scale(.5,.5);q.save();path(q,M.outline);q.clip();const l=mansion().line;for(const [x,y] of [[0,0],[1,0],[0,1]])q.drawImage(l,x,y);q.restore();q.lineWidth=5;path(q,M.outline);q.stroke();q.globalCompositeOperation='source-in';q.fillStyle='#E9FBFF';q.fillRect(0,0,M.W,M.H)}
 g.globalAlpha=.45+.55*Math.max(centre,all);g.drawImage(line,0,0,M.W,M.H);g.globalAlpha=1;
 if(label){g.font='700 84px Archivo,"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';g.textAlign='left';g.textBaseline='top';g.fillStyle='#ffd27a';g.fillText(label,40,20,1250)}
}
// 大きな見本：置き場所いっぱいに、光のにじみと床への映り込みを足して見せる
const flat=document.createElement('canvas'),soft=document.createElement('canvas'),haze=document.createElement('canvas');
export function drawStage(canvas,ev,t){
 const b=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),W=Math.round(b.width*d),H=Math.round(b.height*d);if(W<2||H<2)return;
 const g=canvas.getContext('2d');if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const w=Math.round(Math.min(W*.98,H*.84*M.W/(M.H+10)));if(flat.width!==w)flat.width=w;drawHouse(flat,ev,t);
 const h=flat.height,x=Math.round((W-w)/2),y=Math.round((H-h)*.4),base=y+h*1032/(M.H+10),shrink=(c,k)=>{c.width=Math.ceil(W/k);c.height=Math.ceil(H/k);const q=c.getContext('2d');q.imageSmoothingQuality='high';return q};
 shrink(soft,8).drawImage(flat,x/8,y/8,w/8,h/8);shrink(haze,48).drawImage(soft,0,0,W/48,H/48);
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high';g.drawImage(flat,x,y);
 g.save();g.beginPath();g.rect(0,base,W,H-base);g.clip();g.fillRect(0,base,W,H-base);g.translate(0,base*2);g.scale(1,-1);g.globalAlpha=.42;g.drawImage(soft,0,0,W,H);g.restore();
 const f=g.createLinearGradient(0,base,0,Math.min(H,base+h*.45));f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(1,'#000');g.fillStyle=f;g.fillRect(0,base,W,H-base);
 g.globalCompositeOperation='lighter';g.globalAlpha=.35;g.drawImage(haze,0,0,W,H);g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
