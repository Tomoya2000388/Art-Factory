// 画像を確かめて開く。元のファイルは変えない。向きの情報（EXIF）がある写真は、見た目の向きで扱う。
import {LIMIT} from './engine.js?v=1';
const at=(b,i,s)=>[...s].every((c,k)=>b[i+k]===c.charCodeAt(0));
// 拡張子ではなく中身で見分ける。動く画像は使えない
export function sniff(b){
 if(b[0]===0x89&&at(b,1,'PNG')){const v=new DataView(b.buffer,b.byteOffset,b.byteLength);for(let i=8;i+8<b.length;){const n=v.getUint32(i);if(at(b,i+4,'acTL'))return 'moving';if(at(b,i+4,'IDAT'))break;i+=12+n}return 'PNG'}
 if(b[0]===0xFF&&b[1]===0xD8&&b[2]===0xFF)return 'JPEG';
 if(at(b,0,'RIFF')&&at(b,8,'WEBP'))return at(b,12,'VP8X')&&b[20]&2?'moving':'WebP';
 return null;
}
export async function open(file){
 if(file.size>60*1024*1024)throw Error('ファイルが大きすぎます。60MBまでの画像を選んでください。');
 const data=new Uint8Array(await file.arrayBuffer()),type=sniff(data);
 if(type==='moving')throw Error('動く画像は使えません。静止画のPNG・WebP・JPEGを選んでください。');
 if(!type)throw Error('この形式は使えません。PNG・WebP・JPEGの画像を選んでください。');
 const blob=new Blob([data],{type:'image/'+type.toLowerCase()});let bmp;try{bmp=await createImageBitmap(blob)}catch{throw Error('画像が壊れているようで、開けませんでした。別の書き出しで試してください。')}
 const {width:w,height:h}=bmp;bmp.close();
 if(Math.max(w,h)>LIMIT.side||w*h>LIMIT.pixels)throw Error(`画像が大きすぎます（${w}×${h}）。長い辺は${LIMIT.side}px、全体は3840×2160くらいまでです。座標がずれないように、自動では縮小しません。`);
 if(Math.min(w,h)<16)throw Error(`画像が小さすぎます（${w}×${h}）。`);
 return {blob,type,name:file.name,w,h};
}
export async function pixels({blob,w,h}){const bmp=await createImageBitmap(blob),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(bmp,0,0);bmp.close();const d=g.getImageData(0,0,w,h).data.buffer;c.width=0;return d}
