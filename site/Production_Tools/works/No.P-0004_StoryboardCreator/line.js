// Line画像を確かめて開き、印刷用の画像を1枚だけ作る。元のファイルは変えない。
export const LIMIT={bytes:20*1024*1024,side:8192,pixels:32e6},PRINT_SIDE=4096;
const at=(b,i,s)=>[...s].every((c,k)=>b[i+k]===c.charCodeAt(0));
// 拡張子ではなく中身で見分ける。動く画像は使えない
export function sniff(b){
 if(b[0]===0x89&&at(b,1,'PNG')){const v=new DataView(b.buffer,b.byteOffset,b.byteLength);for(let i=8;i+8<b.length;){const n=v.getUint32(i);if(at(b,i+4,'acTL'))return 'moving';if(at(b,i+4,'IDAT'))break;i+=12+n}return 'PNG'}
 if(b[0]===0xFF&&b[1]===0xD8&&b[2]===0xFF)return 'JPEG';
 if(at(b,0,'RIFF')&&at(b,8,'WEBP'))return at(b,12,'VP8X')&&b[20]&2?'moving':'WebP';
 return null;
}
export async function open(file){
 if(file.size>LIMIT.bytes)throw Error('ファイルが大きすぎます。20MBまでの画像を選んでください。');
 const bytes=new Uint8Array(await file.arrayBuffer()),type=sniff(bytes);
 if(type==='moving')throw Error('動く画像は使えません。静止画のPNG・JPEG・WebPを選んでください。');
 if(!type)throw Error('この形式は使えません。PNG・JPEG・WebPの画像を選んでください。');
 let bmp;try{bmp=await createImageBitmap(new Blob([bytes],{type:'image/'+type.toLowerCase()}))}catch{throw Error('画像が壊れているようで、開けませんでした。別の書き出しで試してください。')}
 const {width:w,height:h}=bmp;
 if(Math.max(w,h)>LIMIT.side||w*h>LIMIT.pixels){bmp.close();throw Error(`画像が大きすぎます（${w}×${h}）。長い辺を${LIMIT.side}px以下、全体を3200万画素以下にしてください。`)}
 const look=analyze(bmp);bmp.close();return {blob:new Blob([bytes],{type:'image/'+type.toLowerCase()}),type,name:file.name,w,h,look};
}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
// 白い紙に置いた絵。反転は色だけを逆にし、透明はそのまま
function flatten(bmp,w,h,invert){
 let src=bmp;if(invert){src=canvas(w,h);const g=src.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(bmp,0,0,w,h);g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';g.drawImage(bmp,0,0,w,h)}
 const c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);if(src!==bmp)src.width=0;return c;
}
// 広い黒の塗りの「中」だけに印を付ける（線と、塗りのふちは残る）。画像の外は黒の続きとみなす
export function inside(d,w,h,r){
 const dark=new Uint8Array(w*h),row=new Uint8Array(w*h),out=new Uint8Array(w*h);let n=0;
 for(let i=0;i<dark.length;i++)dark[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11<128?1:0;
 const pass=(a,b,len,lanes,stepIn,stepLane)=>{for(let q=0;q<lanes;q++){let bad=-1e9,p=q*stepLane;for(let i=0;i<len+r;i++){if(i<len&&!a[p+i*stepIn])bad=i;const c=i-r;if(c>=0&&bad<c-r)b[p+c*stepIn]=1}}};
 pass(dark,row,w,h,1,w);pass(row,out,h,w,w,1);for(const v of out)n+=v;return {out,share:n/out.length};
}
// 広い塗りだけを取り出す（細い線と、細かい格子は含まない）。中の印を、角まで届くように太らせてから、暗い所だけを残す
export function fills(d,w,h,r){
 const a=inside(d,w,h,r).out,inv=new Uint8ClampedArray(w*h*4);for(let i=0;i<a.length;i++)inv[i*4]=inv[i*4+1]=inv[i*4+2]=a[i]?255:0;
 const b=inside(inv,w,h,r*2).out;for(let i=0;i<b.length;i++)b[i]=!b[i]&&d[i*4+1]<200?1:0;return b;
}
const radius=side=>Math.max(2,Math.round(side/640));
function analyze(bmp){
 const k=Math.min(1,1024/Math.max(bmp.width,bmp.height)),w=Math.max(1,Math.round(bmp.width*k)),h=Math.max(1,Math.round(bmp.height*k)),c=flatten(bmp,w,h,false),d=c.getContext('2d').getImageData(0,0,w,h).data;let dark=0,ink=0;
 for(let i=0;i<d.length;i+=4){const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;if(l<128)dark++;if(l<225)ink++}
 // 白い線だけの黒い画像か、黒の中に白い建物がある画像か：広い白があれば、反転はすすめない
 const n=w*h,neg=d.map(v=>255-v);return {black:dark/n>.55&&inside(neg,w,h,3).share<.05,faint:ink/n<.0004};
}
// 印刷用の1枚。細い線だけを、選んだ濃さ（25〜100%）まで薄くする。広い黒の塗りは黒のまま。dark は、画像のまわりがほぼ黒か
export async function prepare(item,{invert,hollow,trim,density=100}){
 const bmp=await createImageBitmap(item.blob),k=Math.min(1,PRINT_SIDE/Math.max(item.w,item.h)),w=Math.max(1,Math.round(item.w*k)),h=Math.max(1,Math.round(item.h*k)),c=flatten(bmp,w,h,invert);bmp.close();
 let c2=c;const g=c.getContext('2d'),m=g.getImageData(0,0,w,h),d=m.data,r=radius(Math.max(w,h));
 if(hollow){const {out}=inside(d,w,h,r);for(let i=0;i<out.length;i++)if(out[i])d[i*4]=d[i*4+1]=d[i*4+2]=255}
 const solid=hollow?null:fills(d,w,h,Math.max(3,Math.round(Math.max(w,h)/340))),k2=density/100;let rim=0;
 for(let i=0;i<w*h;i++)if(!solid?.[i])for(let q=0;q<3;q++)d[i*4+q]=255-(255-d[i*4+q])*k2;
 if(solid){for(let x=0;x<w;x++)rim+=solid[x]+solid[(h-1)*w+x];for(let y=0;y<h;y++)rim+=solid[y*w]+solid[y*w+w-1]}
 g.putImageData(m,0,0);
 // まわりの余白（黒い塗りか、白い所）を切って、建物を大きくする。ふちに少しだけ残す
 const dark=rim>(w+h)*2*.6;
 if(trim){let x0=w,x1=-1,y0=h,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(dark?!solid[i]:d[i*4+1]<235){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y}}
  if(x1>x0&&y1>y0){const e=Math.round(Math.max(w,h)*.015);x0=Math.max(0,x0-e);y0=Math.max(0,y0-e);x1=Math.min(w,x1+1+e);y1=Math.min(h,y1+1+e);if(x1-x0<w||y1-y0<h){c2=canvas(x1-x0,y1-y0);c2.getContext('2d',{willReadFrequently:true}).drawImage(c,-x0,-y0);c.width=0}}}
 const blob=await new Promise(ok=>c2.toBlob(ok,'image/png'));if(!blob){c2.width=0;throw Error('印刷用の画像を作れませんでした。小さい画像で試してください。')}
 return {canvas:c2,blob,w:c2.width,h:c2.height,dark};
}
