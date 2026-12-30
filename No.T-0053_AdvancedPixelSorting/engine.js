import {samplePicture,hexToRgb} from '../No.0000_Home/studio/workbench.js?v=20261231-10';
import {makeLines,keyOf,sortLines} from './sorter.js?v=20261231-10';
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*(3-2*t);
export function createEngine(api){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),small=document.createElement('canvas'),sg=small.getContext('2d',{willReadFrequently:true}),mk=document.createElement('canvas'),mg=mk.getContext('2d',{willReadFrequently:true}),demos={};
 let W=1920,H=1080,w=0,h=0,lines=null,lineKey='',key,luma,gate,out,img,maskKey='',mask=null,drawing=null,ms=0;
 function demo(s,m){
  if(s.demo!=='move')return demos[s.demo]??=samplePicture(Number(s.demo));
  const c=demos.move??=Object.assign(document.createElement('canvas'),{width:960,height:540}),g=c.getContext('2d');g.globalCompositeOperation='source-over';g.fillStyle='#070512';g.fillRect(0,0,960,540);g.globalCompositeOperation='lighter';
  ['#ff3d6e','#ffb347','#2fd0ff','#7c5cff','#33e08a','#ff6ad5'].forEach((k,i)=>{const p=m.phase('d'+i,.5+.13*(i%3)),x=480+Math.cos(p+i*1.3)*330*Math.sin(i+1.7),y=270+Math.sin(p*(i%2?1:2)+i)*190,r=130+40*Math.sin(p+i),q=g.createRadialGradient(x,y,0,x,y,r*1.5);q.addColorStop(0,k);q.addColorStop(.55,k+'88');q.addColorStop(1,k+'00');g.fillStyle=q;g.fillRect(0,0,960,540)});
  g.globalCompositeOperation='source-over';return c;
 }
 const place=(g,src,s)=>{const sw=src.videoWidth||src.width,sh=src.videoHeight||src.height,k=(s.fit==='contain'?Math.min(w/sw,h/sh):Math.max(w/sw,h/sh))*s.zoom;g.clearRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(src,(w-sw*k)/2+s.shiftX/100*w,(h-sh*k)/2+s.shiftY/100*h,sw*k,sh*k)};
 function prepare(s){
  const k=(s.fine==='half'?.5:1)*Math.min(1,1920/Math.max(W,H)*1.0001),nw=Math.round(W*k),nh=Math.round(H*k);if(nw!==w||nh!==h){w=nw;h=nh;for(const c of [canvas,small,mk]){c.width=w;c.height=h}const n=w*h;key=new Uint8Array(n);luma=new Uint8Array(n);gate=new Uint8Array(n);img=ctx.createImageData(w,h);out=new Uint32Array(img.data.buffer);lineKey=maskKey=''}
 }
 return {canvas,resize(a,b){W=a;H=b},get ms(){return ms},
 render(s,m){
  const t0=performance.now();prepare(s);const src=api.sources.picture;place(sg,src?src.el:demo(s,m),s);const px=new Uint32Array(sg.getImageData(0,0,w,h).data.buffer),n=w*h;
  keyOf('luma',px,luma);if(s.sortBy==='luma')key.set(luma);else keyOf(s.sortBy,px,key);
  const id=[s.lines,w,h,s.angle,s.wave,s.waveFreq,s.cx,s.cy,s.twist,s.arms,s.field,s.fieldFreq,s.fieldTurn,s.seed,s.lines==='path'&&!drawing?JSON.stringify(s.path):'',s.lines==='field'&&s.field==='contour'?(src?src.name+(src.video?'':src.version):s.demo)+s.zoom+s.fit+s.shiftX+s.shiftY:''].join();
  if(id!==lineKey&&!drawing){lineKey=id;lines=makeLines(s.lines,w,h,{angle:s.angle,wave:s.wave*.002,waveFreq:s.waveFreq,cx:s.cx/100,cy:s.cy/100,twist:s.twist,arms:s.arms,field:s.field,fieldFreq:s.fieldFreq,fieldTurn:s.fieldTurn,seed:s.seed%1000,path:s.path},luma)}
  // 動き：0＝元の絵、1＝いっぱいまで並べ替え
  const enter=1-ease(m.enter),leave=ease(m.exit),extra=Math.max(enter,leave),osc=.5-.5*Math.cos(m.phase('move',s.speed*1.2)),drift=m.phase('drift',s.speed*1.2),amt=s.move==='breathe'?1-s.moveDepth*(1-osc):1;
  let lo=s.low*255,hi=s.high*255;if(s.move==='sweep'){const wd=(hi-lo),c=(osc*(255+wd))-wd/2;lo=c-wd/2;hi=c+wd/2}lo-=extra*256;hi+=extra*256;
  const mr=api.sources.area,ma=s.areaInvert;if(mr){const q=mr.version+mr.name+[s.fit,s.zoom,s.shiftX,s.shiftY,w,h];if(q!==maskKey){maskKey=q;place(mg,mr.el,s);const d=mg.getImageData(0,0,w,h).data;mask=new Uint8Array(n);let clear=0;for(let i=3;i<d.length;i+=16)if(d[i]<128)clear++;const byAlpha=clear>n/400;for(let i=0;i<n;i++)mask[i]=byAlpha?(d[i*4+3]>127?1:0):(d[i*4]+d[i*4+1]+d[i*4+2]>382?1:0)}}else mask=null,maskKey='';
  const inv=s.gateInvert,g=s.gateBy==='key'?key:luma;for(let i=0;i<n;i++){const v=g[i],on=(v>=lo&&v<=hi)!==inv;gate[i]=(on||extra>.98)&&px[i]>>>24>8&&(!mask||(mask[i]===1)!==ma)?1:0}
  const base=(s.length*.01*w)*Math.max(amt,0),full=w*1.2,L=base+(full-base)*extra,wave=s.move==='wave',noise=s.move==='patch',a=s.moveAngle*Math.PI/180,ca=Math.cos(a)/w,sa=Math.sin(a)/w,R=s.moveSize,sd=s.seed;
  const reach=wave?i=>{const v=.5+.5*Math.cos(((i%w)*ca+(i/w|0)*sa)*TAU*R-drift);return L*(1-s.moveDepth+s.moveDepth*v*v)}:noise?i=>{const x=(i%w)/w*TAU*R,y=(i/w|0)/w*TAU*R,v=.5+.25*(Math.sin(x*1.1+Math.sin(y*.9+drift)+sd)+Math.sin(y*1.3+Math.cos(x*.7-drift)*1.2+sd*2));return L*(1-s.moveDepth+s.moveDepth*v*v*1.4)}:()=>L;
  if(lines)sortLines(lines,px,key,gate,out,{reach,split:s.cut==='edge'&&extra<.98,edge:s.edge*255,reverse:s.reverse,pingpong:s.pingpong,seed:s.seed,jitter:s.jitter});else out.set(px);
  if(s.mapAmt>0){const cols=s.colors.map(hexToRgb),lut=new Uint8Array(768);for(let i=0;i<256;i++){const x=i/255*(cols.length-1),j=Math.min(Math.max(0,cols.length-2),x|0),f=x-j,p=cols[j],q=cols[Math.min(cols.length-1,j+1)];for(let k=0;k<3;k++){const v=p[k]+(q[k]-p[k])*f;lut[i*3+k]=v<=1&&p.every(z=>z<=1)&&q.every(z=>z<=1)?v*255:v}}const M=s.mapAmt*256|0,I=256-M;for(let i=0;i<n;i++){const c=out[i],r=c&255,G=c>>>8&255,b=c>>>16&255,y=(r*77+G*150+b*29>>>8)*3;out[i]=(r*I+lut[y]*M>>>8)|(G*I+lut[y+1]*M>>>8)<<8|(b*I+lut[y+2]*M>>>8)<<16|c&0xff000000}}
  if(s.onlyMoved){for(let i=0;i<n;i++)if(!gate[i])out[i]=0}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.putImageData(img,0,0);const show=Math.min(1,m.enter*4)*(1-clamp(m.exit*4-3));if(show<1){ctx.globalCompositeOperation='destination-in';ctx.fillStyle=`rgba(0,0,0,${show})`;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over'}
  if(drawing&&!m.recording){ctx.strokeStyle='#fff';ctx.lineWidth=w/300;ctx.lineJoin=ctx.lineCap='round';ctx.beginPath();drawing.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](p[0]*w,p[1]*h));ctx.stroke()}
  ms=performance.now()-t0;return canvas;
 },
 // 円・螺旋・放射は中心を、パスは線を、プレビュー上のドラッグで決める
 pointer(type,x,y,s){
  if(['circle','spiral','radial'].includes(s.lines)){if(type!=='up')api.set({cx:Math.round((x-.5)*100),cy:Math.round((y-.5)*100)});return}
  if(s.lines!=='path')return;if(type==='down')drawing=[[x,y]];else if(drawing&&type==='move'){const p=drawing.at(-1);if(Math.hypot(x-p[0],y-p[1])>.012&&drawing.length<90)drawing.push([x,y])}else if(drawing){const p=drawing;drawing=null;if(p.length>2)api.set({path:p.map(q=>q.map(v=>+v.toFixed(4)))})}
 }};
}
