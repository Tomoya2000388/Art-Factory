// 色見本のPNGと、ファイルの保存。
import {used,colorOf,ROLES,warnings,wrap} from './model.js?v=5';
import {ink,rgbText,hsvText} from './colors.js?v=5';
import {bandHeight,drawBand,writeJson} from '../No.0000_Home/studio/palette-image.js?v=1';
const FONT='Archivo,"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';
// 幅に入りきらない文字は「…」で切る
const clip=(g,t,w)=>{if(g.measureText(t).width<=w)return t;while(t&&g.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'};
// 決まった幅で折り返す。maxLinesを超えたら最後の行を「…」で切る
function wrapText(g,text,w,maxLines){
 const out=[];for(const para of text.trim().split(/\r?\n/)){let line='';for(const ch of para){if(line&&g.measureText(line+ch).width>w){out.push(line);line=''}line+=ch}out.push(line)}
 return out.length>maxLines?[...out.slice(0,maxLines-1),clip(g,out[maxLines-1]+'…',w)]:out;
}
function fillGradient(g,p,q,x,y,w,h){ // CSSの linear-gradient と同じ角度の決め方
 const a=q.angle*Math.PI/180,s=Math.sin(a),c=-Math.cos(a),L=(Math.abs(w*s)+Math.abs(h*c))/2,X=x+w/2,Y=y+h/2,f=g.createLinearGradient(X-s*L,Y-c*L,X+s*L,Y+c*L);
 for(const t of q.stops)f.addColorStop(t.position,colorOf(p,t.colorId).hex);g.fillStyle=f;g.fillRect(x,y,w,h);
}
// kind: 'chips'（文字なし・スポイト用） / 'sheet'（文字あり・共有用）
export function drawPng(p,{kind,bg,gradients}){
 const W=1920,c=document.createElement('canvas'),g=c.getContext('2d'),list=used(p),grads=gradients?p.gradients:[];c.width=W;
 if(kind==='chips'){
  const n=Math.min(8,Math.max(1,list.length)),w=W/n,h=300,rows=Math.ceil(list.length/n);c.height=rows*h+grads.length*200||h;
  g.fillStyle=bg;g.fillRect(0,0,W,c.height);
  list.forEach(({color},i)=>{const x=Math.round(i%n*w);g.fillStyle=color.hex;g.fillRect(x,Math.floor(i/n)*h,Math.round((i%n+1)*w)-x,h)});
  grads.forEach((q,i)=>fillGradient(g,p,q,0,rows*h+i*200,W,200));
  return c;
 }
 const pad=80,gap=32,cols=4,w=(W-pad*2-gap*(cols-1))/cols,chip=250,cell=chip+190+(list.some(s=>s.color.note)?32:0),warn=warnings(p),rows=Math.ceil(list.length/cols),memo=(g.font=`400 26px ${FONT}`,p.note.trim()?wrapText(g,p.note,W-pad*2,8):[]),top=190+memo.length*40+warn.length*44;
 const data=list.map(s=>({hex:s.color.hex,role:s.role}));c.height=top+rows*cell+grads.length*240+40+bandHeight(W,p.name,data);
 g.fillStyle=bg;g.fillRect(0,0,W,c.height);const fg=ink(bg),soft=bg==='#000000'?'#B9BBBA':'#4A4C4C',edge=bg==='#000000'?'#4A4C4C':'#B9BBBA';
 const text=(t,x,y,px,color=fg,weight=400,max=W-pad*2)=>{g.font=`${weight} ${px}px ${FONT}`;g.fillStyle=color;g.fillText(clip(g,t,max),x,y)};
 text(p.name,pad,120,56,fg,700);
 memo.forEach((t,i)=>text(t,pad,176+i*40,26,soft));
 warn.forEach((t,i)=>text('⚠ '+t,pad,180+memo.length*40+i*44,28,bg==='#000000'?'#FFD27A':'#8A5200',700));
 list.forEach(({color,role},i)=>{
  const x=pad+i%cols*(w+gap),y=top+Math.floor(i/cols)*cell;
  g.fillStyle=color.hex;g.fillRect(x,y,w,chip);g.strokeStyle=edge;g.lineWidth=2;g.strokeRect(x+1,y+1,w-2,chip-2);
  text(color.hex,x,y+chip+42,34,fg,700,w);text([color.name,ROLES[role]].filter(Boolean).join('　'),x,y+chip+78,24,fg,400,w);
  text(rgbText(color.hex),x,y+chip+110,22,soft,400,w);text('HSV '+hsvText(color.hex),x,y+chip+138,22,soft,400,w);if(color.note)text(color.note,x,y+chip+170,22,soft,400,w);
 });
 drawBand(c,p.name,data); // 作品で読み込むための白黒のマス目
 grads.forEach((q,i)=>{const y=top+rows*cell+i*240;fillGradient(g,p,q,pad,y,W-pad*2,150);text(`${q.name}　${q.angle}°　${q.stops.map(s=>colorOf(p,s.colorId).hex).join(' → ')}`,pad,y+192,24)});
 return c;
}
// 編集データを入れたPNGにする
export const pngBlob=async(p,canvas)=>{const b=await new Promise(ok=>canvas.toBlob(ok,'image/png'));return b&&writeJson(b,JSON.stringify(wrap([p])))};
export const fileName=(s,ext)=>(s.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim().slice(0,80)||'palette')+'.'+ext;
// 触る端末では共有画面（写真に保存・LINEなど）、それ以外は普通のダウンロード
export async function deliver(blob,name){
 const file=new File([blob],name,{type:blob.type});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
  try{await navigator.share({files:[file]});return 'shared'}catch(e){if(e.name==='AbortError')return 'cancelled'}
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return 'downloaded';
}
