// 無圧縮のZIPを作る（PNGはすでに圧縮済みのため。中身はBlobのまま持ち、メモリを節約する）
const TABLE=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const crc=d=>{let c=0xffffffff;for(let i=0;i<d.length;i++)c=TABLE[(c^d[i])&255]^(c>>>8);return (c^0xffffffff)>>>0};
export async function makeZip(files){ // [[名前, Blob|文字列], ...]
 const out=[],dir=[];let at=0;const now=new Date,time=now.getHours()<<11|now.getMinutes()<<5|now.getSeconds()>>1,date=(now.getFullYear()-1980)<<9|(now.getMonth()+1)<<5|now.getDate();
 const head=(sig,list)=>{const b=new Uint8Array(4+list.reduce((s,[n])=>s+n,0)),v=new DataView(b.buffer);v.setUint32(0,sig,true);let o=4;for(const [n,x] of list){n===2?v.setUint16(o,x,true):v.setUint32(o,x,true);o+=n}return b};
 for(const [name,body] of files){
  const file=new Blob([body]),bytes=new Uint8Array(await file.arrayBuffer()),id=new TextEncoder().encode(name),c=crc(bytes),common=[[2,20],[2,0x800],[2,0],[2,time],[2,date],[4,c],[4,bytes.length],[4,bytes.length],[2,id.length],[2,0]];
  out.push(head(0x04034b50,common),id,file);dir.push(head(0x02014b50,[[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,at]]),id);at+=30+id.length+file.size;
 }
 const size=dir.reduce((s,d)=>s+d.length,0);
 return new Blob([...out,...dir,head(0x06054b50,[[2,0],[2,0],[2,files.length],[2,files.length],[4,size],[4,at],[2,0]])],{type:'application/zip'});
}
