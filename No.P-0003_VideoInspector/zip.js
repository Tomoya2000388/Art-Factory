// ZIPを安全に読む。まず一覧だけを読み、中身は1件ずつ取り出す。全体をメモリに広げたり、ディスクに書いたりしない
export const LIMIT={archive:20*2**30,total:20*2**30,entries:1000,files:500,one:256*2**20,ratio:100};
export class ZipError extends Error{constructor(code,text){super(text||code);this.code=code}}
const view=async(f,a,b)=>new DataView(await f.slice(a,b).arrayBuffer()),big=(v,o)=>{const n=v.getBigUint64(o,true);if(n>BigInt(Number.MAX_SAFE_INTEGER))throw new ZipError('ZIP_BROKEN','ZIPの大きさの情報が正しくありません');return Number(n)};
const strict=(e,b)=>{try{return new TextDecoder(e,{fatal:true}).decode(b)}catch{return null}};
// 日本語の名前：UTF-8（Mac・新しいWindows）→ Shift_JIS（以前のWindows）の順に試す
const nameOf=(b,utf8)=>(strict('utf-8',b)??(utf8?null:strict('shift_jis',b))??new TextDecoder('latin1').decode(b)).normalize('NFC');
export const isZip=async f=>{if(f.size<22)return false;const v=await view(f,0,4),s=v.getUint32(0,true);return s===0x04034b50||s===0x06054b50||s===0x08074b50};
export async function directory(f){
 if(f.size>LIMIT.archive)throw new ZipError('ZIP_LIMIT','ZIPが20GBを超えています');
 const back=Math.min(f.size,65557),v=await view(f,f.size-back,f.size);let e=-1;for(let i=back-22;i>=0;i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)<=back){e=i;break}
 if(e<0)throw new ZipError('ZIP_BROKEN','ZIPの終わりが見つかりません。途中で切れている可能性があります');
 let disk=v.getUint16(e+4,true),count=v.getUint16(e+10,true),size=v.getUint32(e+12,true),at=v.getUint32(e+16,true),end=f.size-back+e;
 if(e>=20&&v.getUint32(e-20,true)===0x07064b50){const p=big(v,e-12);if(p+56>f.size)throw new ZipError('ZIP_BROKEN','ZIPの情報が正しくありません');const z=await view(f,p,p+56);if(z.getUint32(0,true)!==0x06064b50)throw new ZipError('ZIP_BROKEN','ZIPの情報が正しくありません');disk=z.getUint32(16,true);count=big(z,32);size=big(z,40);at=big(z,48);end=p}
 if(disk)throw new ZipError('ZIP_BROKEN','分割されたZIPです。1つにまとめるか、解凍したフォルダを入れてください');
 if(count>LIMIT.entries)throw new ZipError('ZIP_LIMIT',`ZIPの中が${count.toLocaleString()}件あります。${LIMIT.entries.toLocaleString()}件までにしてください`);
 if(at+size>end||size>64*2**20)throw new ZipError('ZIP_BROKEN','ZIPの情報が正しくありません');
 const d=await view(f,at,at+size),b=new Uint8Array(d.buffer),out=[],names=new Set;let p=0,total=0;
 for(let i=0;i<count;i++){
  if(p+46>size||d.getUint32(p,true)!==0x02014b50)throw new ZipError('ZIP_BROKEN','ZIPの一覧が途中で壊れています');
  const host=d.getUint8(p+5),flag=d.getUint16(p+8,true),n=d.getUint16(p+28,true),x=d.getUint16(p+30,true),c=d.getUint16(p+32,true),mode=d.getUint32(p+38,true)>>>16;
  const o={method:d.getUint16(p+10,true),crc:d.getUint32(p+16,true),packed:d.getUint32(p+20,true),size:d.getUint32(p+24,true),at:d.getUint32(p+42,true),trouble:null};
  if(p+46+n+x+c>size)throw new ZipError('ZIP_BROKEN','ZIPの一覧が途中で壊れています');
  const raw=b.subarray(p+46,p+46+n);o.name=nameOf(raw,!!(flag&2048)).replace(/\\/g,'/');
  for(let q=p+46+n,z=q+x;q+4<=z;){const id=d.getUint16(q,true),l=d.getUint16(q+2,true),stop=q+4+l;if(stop>z)break;if(id===1){let k=q+4;for(const [key,full] of [['size',0xffffffff],['packed',0xffffffff],['at',0xffffffff]])if(o[key]===full&&k+8<=stop){o[key]=big(d,k);k+=8}}q=stop}
  p+=46+n+x+c;total+=o.size;o.dir=o.name.endsWith('/');
  if(/^\/|^[a-zA-Z]:|(^|\/)\.\.(\/|$)|[\x00-\x1f\x7f]/.test(o.name)||(host===3&&(mode&0xf000)===0xa000)||(!o.dir&&names.has(o.name)))o.trouble='ZIP_UNSAFE';
  else if(flag&1||flag&64)o.trouble='ZIP_ENCRYPTED';else if(o.method!==0&&o.method!==8)o.trouble='ZIP_METHOD';else if(/\.(zip|7z|rar|lzh|tar|gz|tgz)$/i.test(o.name))o.trouble='ZIP_NESTED';
  else if(o.method===8&&(o.size>LIMIT.one||o.size>o.packed*LIMIT.ratio+1024))o.trouble='ZIP_LIMIT';
  names.add(o.name);out.push(o);
 }
 if(total>LIMIT.total)throw new ZipError('ZIP_LIMIT','ZIPの中身の合計が20GBを超えています');
 // 中身の場所が重なっていないか。次の中身の始まりを、読んでよい終わりにする
 const s=[...out].sort((a,b)=>a.at-b.at);s.forEach((o,i)=>{o.stop=s[i+1]?.at??at;if(o.at+30+o.packed>o.stop&&!o.dir)o.trouble??='ZIP_BROKEN'});
 return out;
}
async function locate(f,o){
 const v=await view(f,o.at,o.at+30);if(v.byteLength<30||v.getUint32(0,true)!==0x04034b50||v.getUint16(8,true)!==o.method)throw new ZipError('ZIP_BROKEN');
 const a=o.at+30+v.getUint16(26,true)+v.getUint16(28,true);if(a+o.packed>o.stop)throw new ZipError('ZIP_BROKEN');
 if(!(v.getUint16(6,true)&8)&&v.getUint32(14,true)!==o.crc)throw new ZipError('ZIP_BROKEN');return a;
}
// 圧縮せずに入っている中身は、広げずにそのままの場所を指せる
export async function stored(f,o,type=''){if(o.method!==0||o.trouble||o.packed!==o.size)return null;const a=await locate(f,o);return f.slice(a,a+o.size,type)}
const T=(()=>{const t=Array.from({length:8},()=>new Uint32Array(256));for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?c>>>1^0xEDB88320:c>>>1;t[0][i]=c>>>0}for(let i=0;i<256;i++)for(let k=1;k<8;k++)t[k][i]=t[k-1][i]>>>8^t[0][t[k-1][i]&255];return t})();
export function crc32(b,c=0){c=~c;let i=0;const n=b.length-7,[t0,t1,t2,t3,t4,t5,t6,t7]=T;for(;i<n;i+=8){c^=b[i]|b[i+1]<<8|b[i+2]<<16|b[i+3]<<24;c=t7[c&255]^t6[c>>>8&255]^t5[c>>>16&255]^t4[c>>>24]^t3[b[i+4]]^t2[b[i+5]]^t1[b[i+6]]^t0[b[i+7]]}for(;i<b.length;i++)c=c>>>8^t0[(c^b[i])&255];return ~c>>>0}
// 1件を取り出して Blob にする。書いてある大きさは信用せず、実際に出てきた量を数えながら止める。壊れていないかも確かめる
export async function extract(f,o,tick=()=>{}){
 if(o.trouble)throw new ZipError(o.trouble);let crc=0,n=0;
 if(o.method===0){const b=await stored(f,o);if(!b)throw new ZipError('ZIP_BROKEN');for(let p=0;p<b.size;p+=4*2**20){crc=crc32(new Uint8Array(await b.slice(p,p+4*2**20).arrayBuffer()),crc);tick()}if(crc!==o.crc)throw new ZipError('ZIP_CRC_ERROR');return b}
 const a=await locate(f,o),keep=[],rd=f.slice(a,a+o.packed).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
 try{for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>LIMIT.one||n>o.packed*LIMIT.ratio+1024){rd.cancel().catch(()=>{});throw new ZipError('ZIP_LIMIT')}if(n>o.size){rd.cancel().catch(()=>{});throw new ZipError('ZIP_BROKEN')}crc=crc32(value,crc);keep.push(value);tick()}}
 catch(e){if(e instanceof ZipError)throw e;throw new ZipError('ZIP_CRC_ERROR')}
 if(n!==o.size)throw new ZipError('ZIP_BROKEN');if(crc!==o.crc)throw new ZipError('ZIP_CRC_ERROR');return new Blob(keep);
}
