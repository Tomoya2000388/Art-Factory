// 配色データ入りのPNG。Color Palette Manager（No.P-0001）が書き、作品とColor Palette Managerが読む。
// 同じ画像に、2つの方法で配色を入れる。色の見た目から推測するのではないので、色数が多くても正確に戻る。
//   1. PNGの文字欄（iTXt）に、編集データのJSONを全部入れる
//   2. 画像の一番下に、白黒のマス目で「名前・色・用途」を入れる。LINEなどで縮小・JPEG化されて1が消えても読める
// 画像として開いて数値を読むだけで、中身をプログラムとして動かすことはない。
const WORD='artfactory-palette',COLS=120,ROLES=['main','accent','line','background','neutral','other'],MAGIC=0xAF50,HEAD=8;
export const MAX_BAND_COLORS=255;
const TABLE=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0});
const crc=b=>{let c=~0;for(const x of b)c=TABLE[(c^x)&255]^c>>>8;return ~c>>>0};
const u32=(b,i)=>(b[i]<<24|b[i+1]<<16|b[i+2]<<8|b[i+3])>>>0,put32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
const te=new TextEncoder,utf8=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);

// ---------- 2. マス目 ----------
// 下の行から順に読む。先頭8バイト＝目印2・長さ2・確認用の数字4
function pack(name,colors){
 let n=[];for(const ch of name){const b=te.encode(ch);if(n.length+b.length>90)break;n.push(...b)}
 const body=[1,n.length,...n,colors.length];
 for(const {hex,role} of colors)body.push(parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16),Math.max(0,ROLES.indexOf(role)));
 return Uint8Array.from([MAGIC>>8,MAGIC&255,body.length>>8,body.length&255,...put32(crc(body)),...body]);
}
function unpack(b){
 const n=b[1],name=utf8(b.subarray(2,2+n)),count=b[2+n],colors=[];
 if(b[0]!==1||b.length!==3+n+count*4)return null;
 for(let i=0;i<count;i++){const o=3+n+i*4;colors.push({hex:'#'+[...b.subarray(o,o+3)].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase(),role:ROLES[b[o+3]]||'other'})}
 return {name,colors};
}
export const bandHeight=(width,name,colors)=>colors.length>MAX_BAND_COLORS?0:Math.ceil(pack(name,colors).length*8/COLS)*width/COLS;
export function drawBand(canvas,name,colors){ // canvasの下端に描く。幅は120の倍数であること
 if(colors.length>MAX_BAND_COLORS)return;
 const g=canvas.getContext('2d'),b=pack(name,colors),s=canvas.width/COLS,rows=Math.ceil(b.length*8/COLS);
 g.fillStyle='#000';g.fillRect(0,canvas.height-rows*s,canvas.width,rows*s);g.fillStyle='#fff';
 for(let i=0;i<b.length*8;i++)if(b[i>>3]>>7-(i&7)&1)g.fillRect(i%COLS*s,canvas.height-(Math.floor(i/COLS)+1)*s,s,s);
}
export function readBand({data,width:w,height:h}){
 const s=w/COLS,most=Math.floor(h/s)*COLS;if(s<2)return null;
 const bit=i=>{ // マスの中央だけを平均する
  const cx=(i%COLS+.5)*s,cy=h-(Math.floor(i/COLS)+.5)*s,r=Math.max(0,s*.22);let sum=0,n=0;
  for(let y=Math.round(cy-r-.5);y<=cy+r-.5||!n;y++)for(let x=Math.round(cx-r-.5),k=0;x<=cx+r-.5||!k;x++,k++){const o=(Math.min(h-1,Math.max(0,y))*w+Math.min(w-1,x))*4;sum+=data[o]+data[o+1]+data[o+2];n++}
  return sum/n>382?1:0;
 };
 const bytes=(from,n)=>Uint8Array.from({length:n},(_,i)=>{let v=0;for(let k=0;k<8;k++)v=v<<1|bit((from+i)*8+k);return v});
 if(most<HEAD*8)return null;const head=bytes(0,HEAD),len=head[2]<<8|head[3];
 if((head[0]<<8|head[1])!==MAGIC||!len||(HEAD+len)*8>most)return null;
 const body=bytes(HEAD,len);if(crc(body)!==u32(head,4))return null;
 try{return unpack(body)}catch{return null}
}
// ---------- 1. PNGの文字欄 ----------
const SIG=[137,80,78,71,13,10,26,10];
export async function writeJson(blob,json){
 const b=new Uint8Array(await blob.arrayBuffer()),d=te.encode(json),key=te.encode(WORD),type=te.encode('iTXt');
 const body=new Uint8Array(4+key.length+5+d.length);body.set(type);body.set(key,4);body.set(d,4+key.length+5);// 区切り・無圧縮・言語なし
 const end=b.length-12;return new Blob([b.subarray(0,end),Uint8Array.from(put32(body.length-4)),body,Uint8Array.from(put32(crc(body))),b.subarray(end)],{type:'image/png'});
}
export function readJson(b){
 if(SIG.some((v,i)=>b[i]!==v))return null;
 for(let i=8;i+12<=b.length;){
  const n=u32(b,i),end=i+12+n;if(end>b.length)return null;
  if(String.fromCharCode(...b.subarray(i+4,i+8))==='iTXt'){const d=b.subarray(i+8,i+8+n),k=WORD.length;if(n>k+5&&WORD===String.fromCharCode(...d.subarray(0,k))&&!d[k]&&!d[k+1]&&crc(b.subarray(i+4,i+8+n))===u32(b,i+8+n))try{return utf8(d.subarray(k+5))}catch{return null}}
  i=end;
 }
 return null;
}
// ファイル → {json:文字列} か {name,colors:[{hex,role}]}。配色データがなければ null
export async function readPaletteImage(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024)return null;
 const json=readJson(new Uint8Array(await file.arrayBuffer()));if(json)return {json};
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h||Math.max(w,h)>16384)return null;
  // 下の部分だけを読む（255色でも幅の0.6倍に収まる）
  const part=Math.min(h,Math.ceil(w*.65)),c=document.createElement('canvas');c.width=w;c.height=part;const g=c.getContext('2d');g.drawImage(img,0,part-h);return readBand(g.getImageData(0,0,w,part));
 }catch{return null}finally{URL.revokeObjectURL(url)}
}
