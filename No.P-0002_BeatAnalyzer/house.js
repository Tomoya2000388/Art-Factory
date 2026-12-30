// 見本の「洋館」を、使うタイミングに合わせて光らせる。絵は時刻だけで決まるので、止めても戻しても同じになる。
//   拍＝窓が端から中央へ ／ 小節の頭＝全部の窓 ／ ドン＝屋根の三角 ／ パン＝柱 ／ チッ＝壁の帯 ／ その他の音＝柱の一部 ／ 自分の印＝建物全体
import {MANSION as M,mansion,path} from '../No.0000_Home/studio/mansion.js?v=20261231-11';
const BLUE=[31,107,255],TEAL=[23,229,196],VIOLET=[122,60,255],GOLD=[255,193,69],ICE=[190,235,255],rgb=(c,k)=>`rgb(${c.map(v=>Math.round(v*k))})`;
const win=(g,{x,y,w,h,arch})=>{g.beginPath();if(arch){g.moveTo(x,y+h);g.lineTo(x,y+w/2);g.arc(x+w/2,y+w/2,w/2,Math.PI,0);g.lineTo(x+w,y+h);g.closePath()}else g.rect(x,y,w,h)};
const xs=[...new Set(M.windows.map(q=>q.x))].sort((a,b)=>a-b),col=x=>{const i=xs.indexOf(x);return Math.min(i,xs.length-1-i)};
const pil=[...M.pil,...M.mid].sort((a,b)=>a-b);let line;
// t から2秒前までの出来事だけで決まる、部品ごとの明るさ
function light(ev,t){
 let i=0,j=ev.length;while(i<j){const m=(i+j)>>1;ev[m].t<=t+1e-6?i=m+1:j=m}
 const col4=[0,0,0,0],P=new Float32Array(pil.length);let centre=0,low=0,hat=0,all=0,label='';
 for(let k=i-1;k>=0&&t-ev[k].t<2;k--){const e=ev[k],age=t-e.t,v=Math.exp(-age*4.2);
  if(e.type==='beat'){if(e.down){for(let c=0;c<4;c++)col4[c]=Math.max(col4[c],v);centre=Math.max(centre,v)}else{const c=((e.beat??e.n+100)-1)%4;col4[c]=Math.max(col4[c],v*.9);if(c===3)centre=Math.max(centre,v*.35)}}
  else if(e.type==='onset'){const q=Math.exp(-age*8);if(!(e.k&5)||e.k&2)for(let n=0;n<P.length/2;n++)if(e.k&2||(n*7+Math.round(e.t*97))%4===0){P[n]=Math.max(P[n],q);P[P.length-1-n]=Math.max(P[P.length-1-n],q)}if(e.k&1)low=Math.max(low,q);if(e.k&4)hat=Math.max(hat,Math.exp(-age*12))}
  else{all=Math.max(all,Math.exp(-age*2.4));if(!label&&age<1.6)label=e.label}}
 return {col4,P,centre,low,hat,all,label};
}
const name=(g,label,K)=>{if(!label)return;g.setTransform(K,0,0,K,0,0);g.font='700 84px Archivo,"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';g.textAlign='left';g.textBaseline='top';g.fillStyle='#ffd27a';g.fillText(label,40,20,1250)};
/* 3D（house3d.js）は最初に使う時に読み込む。描けない環境では、下の平らな洋館を使う */
let deep=null,flat=false,wait=null,ID,last=null;
function load(){wait??=import('./house3d.js?v=1').then(m=>{ID=m.ID;const d=m.make(pil,col);d.draw(64,20,0);if(d.broken)throw Error('3Dの準備に失敗しました');d.canvas.addEventListener('webglcontextlost',()=>{deep=null;flat=true;again()});deep=d}).catch(e=>{console.warn(e);flat=true}).then(again)}
function again(){if(last?.[0].isConnected)drawHouse(...last)}
const lin=c=>c.map(v=>(v/255)**2.2),L={blue:lin(BLUE),teal:lin(TEAL),violet:lin(VIOLET),gold:lin(GOLD),ice:lin(ICE)};
let scale=1,slow=16,count=0,before=0;
export function drawHouse(canvas,ev,t){
 last=[canvas,ev,t];if(flat)return drawFlat(canvas,ev,t);
 const box=canvas.getBoundingClientRect();if(!box.width)return;
 // 遅い機種では、描く細かさを下げてなめらかさを保つ
 const now=performance.now(),ms=now-before;before=now;if(ms>4&&ms<200){slow=slow*.95+ms*.05;if(++count>60&&slow>25&&scale>.45){scale*=.8;count=0;slow=16}}else count=0;
 const W=Math.max(2,Math.round(Math.min(1920,box.width*Math.min(devicePixelRatio||1,2))*scale)),H=Math.round(W/3.2),g=canvas.getContext('2d');
 if(!deep){load();g.fillStyle='#000';g.fillRect(0,0,canvas.width,canvas.height);return}
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const s=light(ev,t),G=deep.glow,set=(n,c,k)=>G[n].set(c[0]*k,c[1]*k,c[2]*k);
 for(let c=0;c<4;c++)set(ID.win+c,L.blue,.035+1.1*s.col4[c]);set(ID.centre,L.teal,.02+.75*s.centre);set(ID.medal,L.teal,.03+.8*s.centre);
 set(ID.roof,L.violet,1.1*s.low);set(ID.band,L.ice,.6*s.hat);pil.forEach((x,n)=>set(ID.pil+n,L.violet,1.0*s.P[n]));
 const w=s.col4.reduce((a,b)=>a+b,0)/4;deep.spill.set(...L.blue.map((v,i)=>v*w*.42+L.teal[i]*s.centre*.4));deep.roof.set(...L.violet.map(v=>v*s.low*1.));deep.whole.set(...L.gold.map(v=>v*s.all));
 deep.draw(W,H,t);g.setTransform(1,0,0,1,0,0);g.drawImage(deep.canvas,0,0);name(g,s.label,W/M.W);
}
function drawFlat(canvas,ev,t,small=canvas._small??=document.createElement('canvas')){
 if(canvas.width!==1920)canvas.width=1920;const K=canvas.width/M.W,W=canvas.width,H=canvas.height=Math.round((M.H+10)*K),g=canvas.getContext('2d');
 const {col4,P,centre,low,hat,all,label}=light(ev,t);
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
 name(g,label,K);
}
