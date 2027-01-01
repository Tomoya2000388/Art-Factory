// 設計図（layout.js）を、画面と印刷用のSVGにする。
const NS='http://www.w3.org/2000/svg';
const SANS='"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP","Noto Sans CJK JP",Meiryo,sans-serif';
// 小学生向けは、学校の教科書に近い字の形があれば使う（Windows・Macに入っているもの）
const KIDS='"UD Digi Kyokasho NP-R","UD デジタル 教科書体 NP-R",YuKyokasho,"YuKyokasho Yoko","Klee One",Klee,'+SANS;
export const fontOf=grade=>grade==='free'?SANS:KIDS;
const pen=document.createElement('canvas').getContext('2d'),memo=new Map;
export const measurer=font=>(text,size,bold=false)=>{const k=font.length+(bold?'b':'n')+text;let w=memo.get(k);if(w==null){pen.font=`${bold?700:400} 100px ${font}`;w=pen.measureText(text).width/100;if(memo.size>4000)memo.clear();memo.set(k,w)}return w*size};
const el=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e},ink=g=>`rgb(${g},${g},${g})`;
export function draw(ops,{w,h},{font,url}){
 const svg=el('svg',{viewBox:`0 0 ${w} ${h}`,xmlns:NS});svg.append(el('rect',{width:w,height:h,fill:'#fff'}));
 for(const o of ops){
  if(o.t==='text'){const e=el('text',{x:o.x,y:o.y,'font-size':o.s,'font-weight':o.b?700:400,'font-family':font,'text-anchor':o.a,fill:ink(o.g)});e.textContent=o.v;svg.append(e)}
  else if(o.t==='line')svg.append(el('line',{x1:o.x,y1:o.y,x2:o.x2,y2:o.y2,stroke:ink(o.g),'stroke-width':o.k,...o.d&&{'stroke-dasharray':`${o.d} 1 .4 1`}}));
  else if(o.t==='fill')svg.append(el('rect',{x:o.x,y:o.y,width:o.w,height:o.h,fill:ink(o.g)}));
  else if(o.t==='rect')svg.append(el('rect',{x:o.x,y:o.y,width:o.w,height:o.h,fill:'none',stroke:ink(o.g),'stroke-width':o.k}));
  else if(url)svg.append(el('image',{href:url,x:o.x,y:o.y,width:o.w,height:o.h,preserveAspectRatio:'none'}));
 }
 return svg;
}
