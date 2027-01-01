// 設計図（layout.js）から、PDFを直接作る。線は線のまま、Line画像は全ページで1枚を使い回す。
// 文字は、端末のフォントで描いた小さな絵にして入れる（どの環境で開いても同じ見た目になる。同じ言葉は使い回す）
const PT=72/25.4,DOT=24; // DOT：文字の細かさ（1mmあたり。約600dpi）
const enc=new TextEncoder,num=v=>+v.toFixed(3);
async function pack(data){ // 縮められないブラウザでは、そのまま入れる
 if(typeof CompressionStream==='undefined')return [data,''];
 return [new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()),'/Filter/FlateDecode'];
}
export async function makePdf(sheet,{canvas,font,title,progress=()=>{},stop=()=>false}){
 const parts=[],offs=[];let size=0;const push=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);size+=b.length};
 const obj=(id,body,data)=>{offs[id]=size;push(`${id} 0 obj\n${body}`);if(data){push('\nstream\n');push(data);push('\nendstream')}push('\nendobj\n')};
 let next=4;const image=async(w,h,space,data,more='')=>{const id=next++,[d,f]=await pack(data);obj(id,`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/${space}/BitsPerComponent 8${f}${more}/Length ${d.length}>>`,d);return id};
 push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
 let pic=0;if(canvas){const {width:w,height:h}=canvas,d=canvas.getContext('2d').getImageData(0,0,w,h).data;let gray=true;for(let i=0;i<d.length&&gray;i+=4)gray=Math.abs(d[i]-d[i+1])<9&&Math.abs(d[i+1]-d[i+2])<9;
  const o=new Uint8Array(w*h*(gray?1:3));if(gray)for(let i=0;i<o.length;i++)o[i]=d[i*4+1];else for(let i=0,j=0;i<d.length;i+=4){o[j++]=d[i];o[j++]=d[i+1];o[j++]=d[i+2]}pic=await image(w,h,gray?'DeviceGray':'DeviceRGB',o)}
 const words=new Map,c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
 async function word(o){
  const key=[o.s.toFixed(2),o.b,o.g,o.v].join('|');if(words.has(key))return words.get(key);
  const f=`${o.b?700:400} ${o.s*DOT}px ${font}`,p=2;g.font=f;const m=g.measureText(o.v),w=Math.ceil(m.width+p*2+o.s*DOT*.1),up=Math.ceil(o.s*DOT*1.05),h=up+Math.ceil(o.s*DOT*.35);c.width=w;c.height=h;g.font=f;g.fillStyle='#000';g.fillText(o.v,p,up);
  const d=g.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4+3];
  const mask=await image(w,h,'DeviceGray',a),id=await image(1,1,'DeviceGray',new Uint8Array([o.g]),`/SMask ${mask} 0 R`),r={id,w:w/DOT,h:h/DOT,up:up/DOT,p:p/DOT,len:m.width/DOT};words.set(key,r);return r;
 }
 const kids=[],H=sheet.h;
 for(let i=0;i<sheet.pages;i++){
  if(stop())return null;const used=new Set,out=[];let img=false;
  const put=(id,x,y,w,h)=>`q ${num(w*PT)} 0 0 ${num(h*PT)} ${num(x*PT)} ${num((H-y-h)*PT)} cm /X${id} Do Q`;
  for(const o of sheet.page(i)){
   if(o.t==='text'){const r=await word(o);used.add(r.id);out.push(put(r.id,o.x-r.p-(o.a==='end'?r.len:o.a==='middle'?r.len/2:0),o.y-r.up,r.w,r.h))}
   else if(o.t==='line')out.push(`q ${o.d?`[${[o.d,1,.4,1].map(v=>num(v*PT)).join(' ')}] 0 d `:''}${num(o.g/255)} G ${num(o.k*PT)} w ${num(o.x*PT)} ${num((H-o.y)*PT)} m ${num(o.x2*PT)} ${num((H-o.y2)*PT)} l S Q`);
   else if(o.t==='fill')out.push(`${num(o.g/255)} g ${num(o.x*PT)} ${num((H-o.y-o.h)*PT)} ${num(o.w*PT)} ${num(o.h*PT)} re f`);
   else if(o.t==='rect')out.push(`${num(o.g/255)} G ${num(o.k*PT)} w ${num(o.x*PT)} ${num((H-o.y-o.h)*PT)} ${num(o.w*PT)} ${num(o.h*PT)} re S`);
   else if(pic){img=true;out.push(put(pic,o.x,o.y,o.w,o.h))}
  }
  const [d,f]=await pack(enc.encode(out.join('\n'))),s=next++,p=next++;obj(s,`<<${f}/Length ${d.length}>>`,d);if(img)used.add(pic);
  obj(p,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${num(sheet.w*PT)} ${num(H*PT)}]/Contents ${s} 0 R/Resources<</XObject<<${[...used].map(k=>`/X${k} ${k} 0 R`).join('')}>>>>>>`);kids.push(p);progress((i+1)/sheet.pages);
  if(i%4===3)await new Promise(r=>setTimeout(r));
 }
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${kids.length}/Kids[${kids.map(k=>k+' 0 R').join(' ')}]>>`);
 obj(3,`<</Producer(Art Factory Storyboard Creator)/Title<FEFF${[...Array(title.length).keys()].map(i=>title.charCodeAt(i).toString(16).padStart(4,'0')).join('').toUpperCase()}>>>`);
 const x=size;push(`xref\n0 ${next}\n0000000000 65535 f \n${Array.from({length:next-1},(_,i)=>String(offs[i+1]).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${next}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF\n`);
 return new Blob(parts,{type:'application/pdf'});
}
