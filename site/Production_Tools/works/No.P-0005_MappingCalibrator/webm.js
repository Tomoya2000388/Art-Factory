// 小さなWebMの書き出し（VP8・VP9の映像1本、音なし）。MP4を作れないブラウザ用。
const cat=a=>{const o=new Uint8Array(a.reduce((n,p)=>n+p.length,0));let i=0;for(const p of a){o.set(p,i);i+=p.length}return o},text=s=>new TextEncoder().encode(s);
const id=n=>{const b=[];for(;n;n=Math.floor(n/256))b.unshift(n%256);return b},uint=(n,len=0)=>{const b=n?id(n):[0];while(b.length<len)b.unshift(0);return Uint8Array.from(b)};
const size=n=>{const b=new Uint8Array(8);new DataView(b.buffer).setBigUint64(0,BigInt(n)|(1n<<56n));return b},el=(n,...p)=>{const d=cat(p);return cat([Uint8Array.from(id(n)),size(d.length),d])};
const f64=v=>{const b=new Uint8Array(8);new DataView(b.buffer).setFloat64(0,v);return b};
export function makeWebm({width,height,fps,samples,codec}){
 if(!samples[0]?.key)throw Error('最初のキーフレームがありません。');
 // 時刻の1目盛りを、ちょうど1コマにする
 const head=el(0x1A45DFA3,el(0x4286,uint(1)),el(0x42F7,uint(1)),el(0x42F2,uint(4)),el(0x42F3,uint(8)),el(0x4282,text('webm')),el(0x4287,uint(4)),el(0x4285,uint(2)));
 const info=el(0x1549A966,el(0x2AD7B1,uint(Math.round(1e9/fps))),el(0x4489,f64(samples.length)),el(0x4D80,text('Art Factory')),el(0x5741,text('Art Factory')));
 const tracks=el(0x1654AE6B,el(0xAE,el(0xD7,uint(1)),el(0x73C5,uint(1)),el(0x9C,uint(0)),el(0x83,uint(1)),el(0x86,text(codec==='vp8'?'V_VP8':'V_VP9')),el(0x23E383,uint(Math.round(1e9/fps))),el(0xE0,el(0xB0,uint(width)),el(0xBA,uint(height)))));
 const parts=[info,tracks],cues=[];let at=info.length+tracks.length;
 for(let i=0;i<samples.length;){let j=i+1;while(j<samples.length&&!samples[j].key)j++;
  const c=el(0x1F43B675,el(0xE7,uint(i)),...samples.slice(i,j).map((s,k)=>el(0xA3,Uint8Array.from([0x81,k>>8,k&255,s.key?0x80:0]),s.data)));cues.push(el(0xBB,el(0xB3,uint(i)),el(0xB7,el(0xF7,uint(1)),el(0xF1,uint(at)))));parts.push(c);at+=c.length;i=j}
 const q=el(0x1C53BB6B,...cues);parts.push(q);return new Blob([head,Uint8Array.from(id(0x18538067)),size(at+q.length),...parts],{type:'video/webm'});
}
