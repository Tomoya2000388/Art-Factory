// Minimal ISO BMFF writer for a single constant-frame-rate AVC (H.264) video track.
// WebCodecs is configured for baseline AVC, so decode and presentation order are identical.
// No audio, edit lists or external muxing dependency. 32-bit boxes: recordings must stay < 4 GB.
const ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
const u8=(...n)=>Uint8Array.from(n);
const n16=n=>u8(n>>>8,n);
const n32=n=>u8(n>>>24,n>>>16,n>>>8,n);
const z=n=>new Uint8Array(n);
function cat(...parts){const out=new Uint8Array(parts.reduce((a,b)=>a+b.byteLength,0));let at=0;for(const p of parts){out.set(p,at);at+=p.byteLength}return out}
function box(type,...parts){const data=cat(...parts);return cat(n32(data.length+8),ascii(type),data)}
function full(type,flags,...parts){return box(type,n32(flags),...parts)}
const matrix=()=>cat(n32(0x10000),n32(0),n32(0),n32(0),n32(0x10000),n32(0),n32(0),n32(0),n32(0x40000000));
export function makeMp4({width,height,fps,samples,description}){
 if(!samples.length||!description?.byteLength)throw Error('H.264の映像データを取得できませんでした。');
 if(!samples[0].key)throw Error('最初のキーフレームがありません。');
 for(let i=1;i<samples.length;i++)if(samples[i].timestamp<=samples[i-1].timestamp)throw Error('フレーム順序が想定と異なります。');
 const timescale=fps*1000,delta=1000,duration=samples.length*delta;
 const ftyp=box('ftyp',ascii('isom'),n32(512),ascii('isomiso2avc1mp41'));
 const total=samples.reduce((a,s)=>a+s.data.byteLength,0);
 if(total+8>0xffffffff)throw Error('録画サイズ上限を超えました。');
 const mdatHeader=cat(n32(total+8),ascii('mdat'));
 const mvhd=full('mvhd',0,n32(0),n32(0),n32(timescale),n32(duration),n32(0x10000),n16(0x100),z(10),matrix(),z(24),n32(2));
 const tkhd=full('tkhd',7,n32(0),n32(0),n32(1),n32(0),n32(duration),z(8),n16(0),n16(0),n16(0),n16(0),matrix(),n32(width*65536),n32(height*65536));
 const mdhd=full('mdhd',0,n32(0),n32(0),n32(timescale),n32(duration),n16(0x55c4),n16(0));
 const hdlr=full('hdlr',0,n32(0),ascii('vide'),z(12),ascii('Art Factory Video\0'));
 const avcC=box('avcC',description);
 const avc1=box('avc1',z(6),n16(1),z(16),n16(width),n16(height),n32(0x480000),n32(0x480000),n32(0),n16(1),z(32),n16(24),n16(0xffff),avcC);
 const stsd=full('stsd',0,n32(1),avc1);
 const stts=full('stts',0,n32(1),n32(samples.length),n32(delta));
 const stsc=full('stsc',0,n32(1),n32(1),n32(samples.length),n32(1));
 const sizes=new Uint8Array(samples.length*4),keys=[];
 const sizeView=new DataView(sizes.buffer);
 samples.forEach((s,i)=>{sizeView.setUint32(i*4,s.data.byteLength);if(s.key)keys.push(i+1)});
 const stsz=full('stsz',0,n32(0),n32(samples.length),sizes);
 const stco=full('stco',0,n32(1),n32(ftyp.byteLength+8));
 const stss=full('stss',0,n32(keys.length),cat(...keys.map(n32)));
 const stbl=box('stbl',stsd,stts,stsc,stsz,stco,stss);
 const vmhd=full('vmhd',1,z(8));
 const dinf=box('dinf',full('dref',0,n32(1),full('url ',1)));
 const moov=box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,box('minf',vmhd,dinf,stbl))));
 return new Blob([ftyp,mdatHeader,...samples.map(s=>s.data),moov],{type:'video/mp4'});
}
