// 参照画像から色を取り出す。画像は外へ送らず、保存もしない。
import {rgbToHex} from './colors.js?v=6';
export const LIMIT_BYTES=20*1024*1024,LIMIT_EDGE=16384;
// 画像 → 表示とスポイト用のcanvas（長辺1600まで）
export async function open(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('PNG・JPEG・WebPの画像を選んでください');
 if(file.size>LIMIT_BYTES)throw new Error('画像が大きすぎます（20MBまで）');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;
  try{await img.decode()}catch{throw new Error('画像を開けませんでした。壊れているか、大きすぎる可能性があります')}
  const w=img.naturalWidth,h=img.naturalHeight;
  if(!w||!h)throw new Error('画像を開けませんでした');
  if(Math.max(w,h)>LIMIT_EDGE)throw new Error('画像が大きすぎます（長辺16384ピクセルまで）');
  return fit(img,w,h,1600);
 }finally{URL.revokeObjectURL(url)}
}
function fit(src,w,h,edge){
 const k=Math.min(1,edge/Math.max(w,h)),c=document.createElement('canvas');
 c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
 const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);return c;
}
export function colorsOf(canvas,n){
 const c=fit(canvas,canvas.width,canvas.height,256);
 return medianCut(c.getContext('2d').getImageData(0,0,c.width,c.height).data,n);
}
export function pick(canvas,x,y){
 const d=canvas.getContext('2d').getImageData(x,y,1,1).data;return d[3]<128?null:rgbToHex([d[0],d[1],d[2]]);
}
// RGB各5bitのヒストグラムを、重み付きの中央値で分けていく。同じ画像・同じ色数なら必ず同じ結果
export function medianCut(data,n){
 const bins=new Map();
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]<128)continue;
  const r=data[i],g=data[i+1],b=data[i+2],k=(r>>3)<<10|(g>>3)<<5|b>>3;let q=bins.get(k);
  if(!q)bins.set(k,q={k,at:[r>>3,g>>3,b>>3],sum:[0,0,0],n:0});
  q.sum[0]+=r;q.sum[1]+=g;q.sum[2]+=b;q.n++;
 }
 if(!bins.size)throw new Error('色を取り出せる部分がありません（すべて透明です）');
 const box=list=>{
  const range=[0,1,2].map(a=>{let lo=31,hi=0;for(const q of list){lo=Math.min(lo,q.at[a]);hi=Math.max(hi,q.at[a])}return hi-lo});
  const axis=range.indexOf(Math.max(...range));return {list,axis,range:range[axis],n:list.reduce((s,q)=>s+q.n,0)};
 };
 const boxes=[box([...bins.values()].sort((a,b)=>a.k-b.k))];
 while(boxes.length<n){
  let best=-1;boxes.forEach((b,i)=>{if(b.range&&(best<0||b.range*b.n>boxes[best].range*boxes[best].n))best=i});
  if(best<0)break;
  const {list,axis,n:total}=boxes[best],s=[...list].sort((a,b)=>a.at[axis]-b.at[axis]||a.k-b.k);
  let cut=0,acc=0;while(cut<s.length-1&&acc<total/2)acc+=s[cut++].n;
  // 同じ値の途中では分けない
  let a=cut;while(a<s.length&&s[a].at[axis]===s[a-1].at[axis])a++;
  if(a===s.length){a=cut;while(a>0&&s[a-1].at[axis]===s[a]?.at[axis])a--;if(!a||a===s.length){a=s.findIndex(q=>q.at[axis]!==s[0].at[axis])}}
  boxes.splice(best,1,box(s.slice(0,a)),box(s.slice(a)));
 }
 const out=new Map();
 for(const b of boxes){const hex=rgbToHex([0,1,2].map(i=>b.list.reduce((s,q)=>s+q.sum[i],0)/b.n));out.set(hex,(out.get(hex)||0)+b.n)}
 const all=[...out.values()].reduce((a,b)=>a+b,0);
 return [...out].map(([hex,c])=>({hex,share:c/all})).sort((a,b)=>b.share-a.share||(a.hex<b.hex?-1:1));
}
