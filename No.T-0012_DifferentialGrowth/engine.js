import {createGL,rgb} from '../No.0000_Home/studio/glkit.js?v=20261231-13';
import {createStage,identity,put} from '../No.0000_Home/studio/stage3d.js?v=20261229-3';
import {createGrowth,readMask} from './growth.js?v=20261231-13';
export function createEngine(api){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d'),kit=createGL(),stage=createStage(kit),sim=createGrowth();
 let W=0,H=0,w=1920,hist=[],mask=null,maskKey='',sheets=[],tube=null,settled=0;
 const worldW=()=>1080*W/H,is3d=s=>s.space!=='flat'||['tube','layers'].includes(s.style);
 const place=new Float32Array(20);
 function getMask(s){const b=api.sources.building;if(!b||s.space!=='flat')return null;const key=b.version+'|'+W+'x'+H;if(key!==maskKey){maskKey=key;mask=readMask(b.el,worldW(),1080)}return mask}
 function reset(s){hist=[];settled=0;for(const m of sheets)m.free();sheets=[];sim.reset(s,worldW(),1080,getMask(s));hist.push(sim.snapshot())}
 const growFrames=s=>s.play==='once'?Math.round(s.inSec*30):Infinity;
 function step(s,m){
  if(m.frame>growFrames(s))return; // 保持と巻き戻しは、記録した形を使う
  const loops=Math.max(1,Math.round(s.speed));for(let i=0;i<loops;i++)sim.step(s,sim.count<s.maxNodes);
  hist.push(sim.snapshot());
  // ずっと育てるときは、年輪に使うコマだけを残す
  if(s.play!=='once'){const gap=Math.max(1,s.ringGap),keep=gap*61;if(hist.length>keep)hist.splice(0,hist.length-keep)}
 }
 const colors=s=>s.colors.map(rgb);
 const mix=(c,t)=>{if(c.length===1)return c[0];const x=Math.min(1,Math.max(0,t))*(c.length-1),i=Math.min(c.length-2,x|0),f=x-i;return c[i].map((v,k)=>v+(c[i+1][k]-v)*f)};
 const css=c=>`rgb(${c.map(v=>Math.round(v*255)).join(',')})`;
 function trace(line){const {p,closed}=line,n=p.length/4;if(n<3)return;const X=i=>p[i*4],Y=i=>p[i*4+1];if(closed){g.moveTo((X(n-1)+X(0))/2,(Y(n-1)+Y(0))/2);for(let i=0;i<n;i++){const j=(i+1)%n;g.quadraticCurveTo(X(i),Y(i),(X(i)+X(j))/2,(Y(i)+Y(j))/2)}g.closePath()}else{g.moveTo(X(0),Y(0));for(let i=1;i<n-1;i++)g.quadraticCurveTo(X(i),Y(i),(X(i)+X(i+1))/2,(Y(i)+Y(i+1))/2);g.lineTo(X(n-1),Y(n-1))}}
 // 色の決め方：線に沿って／点が生まれた時／曲がり具合
 function tone(s,l,i,n,now,phase){if(s.colorBy==='age')return Math.min(1,(now-l.p[i*4+3])/140);if(s.colorBy==='curve'){const a=(i+n-2)%n,b=(i+2)%n,x=l.p[a*4]+l.p[b*4]-2*l.p[i*4],y=l.p[a*4+1]+l.p[b*4+1]-2*l.p[i*4+1],z=l.p[a*4+2]+l.p[b*4+2]-2*l.p[i*4+2];return Math.min(1,Math.hypot(x,y,z)/(s.spacing*.35))}const t=i/n*s.colorRepeat+phase;return 1-Math.abs((((t%1)+1)%1)*2-1)}
 function draw2d(s,snap,at,phase){
  g.setTransform(H/1080,0,0,H/1080,0,0);g.clearRect(0,0,worldW(),1080);g.lineJoin=g.lineCap='round';const c=colors(s),lw=s.spacing*s.thick;
  if(s.style==='rings'){
   const gap=Math.max(1,s.ringGap),list=[];for(let k=0;k<s.ringCount;k++){const i=at-(at%gap)-k*gap;if(i<0)break;list.push([hist[i],k])}
   list.unshift([snap,-1]);
   // 外側（新しい形）から内側へ重ねて塗る
   for(const [h,k] of list){if(!h)continue;g.beginPath();for(const l of h.lines)trace(l);const q=k<0?0:(k+1+Math.floor(at/gap)*0)/s.ringCount,col=css(mix(c,q));if(s.start==='line'||s.start==='spiral'){g.strokeStyle=col;g.lineWidth=lw;g.stroke()}else{g.fillStyle=col;g.fill('evenodd');if(s.edge>0){g.strokeStyle=css(mix(c,1-q));g.lineWidth=s.edge;g.stroke()}}}
   return;
  }
  if(s.style==='fill'){g.beginPath();for(const l of snap.lines)trace(l);const gr=g.createLinearGradient(0,0,worldW()*.6,1080);c.forEach((v,i)=>gr.addColorStop(c.length>1?i/(c.length-1):0,css(v)));g.fillStyle=gr;g.fill('evenodd');if(s.edge>0){g.strokeStyle='#fff';g.globalAlpha=.85;g.lineWidth=s.edge;g.stroke();g.globalAlpha=1}return}
  const K=20,paths=Array.from({length:K+1},()=>new Path2D);
  for(const l of snap.lines){const {p,closed}=l,n=p.length/4;for(let i=0;i<n;i++){if(!closed&&(i===0||i===n-1))continue;const a=(i+n-1)%n,b=(i+1)%n,t=Math.round(tone(s,l,i,n,snap.time,phase)*K);
   if(s.style==='dots'){if(i%2)continue;const r=lw*(.35+.5*t/K);paths[t].moveTo(p[i*4]+r,p[i*4+1]);paths[t].arc(p[i*4],p[i*4+1],r,0,6.2832);continue}
   paths[t].moveTo((p[a*4]+p[i*4])/2,(p[a*4+1]+p[i*4+1])/2);paths[t].quadraticCurveTo(p[i*4],p[i*4+1],(p[i*4]+p[b*4])/2,(p[i*4+1]+p[b*4+1])/2)}}
  paths.forEach((q,t)=>{const col=css(mix(c,t/K));if(s.style==='dots'){g.fillStyle=col;g.fill(q)}else{g.strokeStyle=col;g.lineWidth=s.style==='ink'?lw*(.35+1.1*t/K):lw;g.stroke(q)}});
 }
 const S=1/270; // 計算の単位（高さ1080）→ 3Dの単位（高さ4）
 function drawTube(s,snap,phase,view,opt){
  const c=colors(s),sides=7,flat=s.space==='flat',r=s.spacing*s.thick*.5*S,ox=flat?worldW()/2:0,oy=flat?540:0;let V=0,I=0;for(const l of snap.lines){const n=l.p.length/4;V+=(n+1)*sides;I+=n*sides*6}
  const pos=new Float32Array(V*3),nor=new Float32Array(V*3),col=new Float32Array(V*4),idx=new Uint32Array(I);let v=0,k=0;
  for(const l of snap.lines){
   const {p,closed}=l,n=p.length/4,rows=closed?n+1:n;let ux=0,uy=0,uz=1;const base=v;
   for(let i=0;i<rows;i++){const j=i%n,a=closed?(j+n-1)%n:Math.max(0,j-1),b=closed?(j+1)%n:Math.min(n-1,j+1);
    const x=((p[a*4]+2*p[j*4]+p[b*4])/4-ox)*S,y=-((p[a*4+1]+2*p[j*4+1]+p[b*4+1])/4-oy)*S,z=(p[a*4+2]+2*p[j*4+2]+p[b*4+2])/4*S;
    let tx=p[b*4]-p[a*4],ty=-(p[b*4+1]-p[a*4+1]),tz=p[b*4+2]-p[a*4+2],L=Math.hypot(tx,ty,tz)||1;tx/=L;ty/=L;tz/=L;
    if(s.space==='sphere'){ux=x;uy=y;uz=z}else if(flat){ux=0;uy=0;uz=1}
    let d=ux*tx+uy*ty+uz*tz;ux-=d*tx;uy-=d*ty;uz-=d*tz;L=Math.hypot(ux,uy,uz);if(L<1e-4){ux=ty;uy=-tx;uz=0;L=Math.hypot(ux,uy)||1}ux/=L;uy/=L;uz/=L;
    const wx=ty*uz-tz*uy,wy=tz*ux-tx*uz,wz=tx*uy-ty*ux,q=mix(c,tone(s,l,j,n,snap.time,phase)),born=Math.min(1,(snap.time-p[j*4+3]+3)/12);
    for(let e=0;e<sides;e++){const A=e/sides*6.2832,C=Math.cos(A),D=Math.sin(A),nx=ux*C+wx*D,ny=uy*C+wy*D,nz=uz*C+wz*D,o=v*3;pos[o]=x+nx*r*born;pos[o+1]=y+ny*r*born;pos[o+2]=z+nz*r*born;nor[o]=nx;nor[o+1]=ny;nor[o+2]=nz;col[v*4]=q[0];col[v*4+1]=q[1];col[v*4+2]=q[2];col[v*4+3]=1;v++}
    if(i){const A=base+(i-1)*sides,B=base+i*sides;for(let e=0;e<sides;e++){const f=(e+1)%sides;idx[k++]=A+e;idx[k++]=A+f;idx[k++]=B+e;idx[k++]=B+e;idx[k++]=A+f;idx[k++]=B+f}}
   }}
  const data={pos,nor,col,idx:idx.subarray(0,k)};if(tube)tube.update(data);else tube=stage.mesh(data);put(place,0,identity,[1,1,1],s.neon,1);tube.place(place);stage.render([tube],opt);
 }
 // 積層：成長の途中の形を高さ方向に重ね、ひと続きの面にする
 function sheet(s,a,b,za,zb,ta,tb){
  const old=new Map;for(const l of a.lines)l.ids.forEach((id,i)=>old.set(id,i*4));const c=colors(s),ca=mix(c,ta),cb=mix(c,tb);let V=0;for(const l of b.lines)V+=l.ids.length;const pos=new Float32Array(V*6),nor=new Float32Array(V*6),col=new Float32Array(V*8),idx=new Uint32Array(V*6),ox=worldW()/2;let v=0,k=0;
  b.lines.forEach((l,li)=>{const n=l.ids.length,base=v,q=a.lines[li].p,p=l.p,A=[];
   // 新しく生まれた点は、前の段では隣り合う古い点の間に置く
   for(let i=0;i<n;i++){const o=old.get(l.ids[i]);A.push(o===undefined?null:[q[o],q[o+1]])}
   for(let i=0;i<n;i++)if(!A[i]){let x=i,y=i,d=0,e=0;do{x=(x+n-1)%n;d++}while(!A[x]||A[x].f);do{y=(y+1)%n;e++}while(!A[y]||A[y].f);const f=d/(d+e),z=[A[x][0]*(1-f)+A[y][0]*f,A[x][1]*(1-f)+A[y][1]*f];z.f=true;A[i]=z}
   for(let i=0;i<n;i++){const x=(i+n-1)%n,y=(i+1)%n;for(let e=0;e<2;e++){const o=v*3,P=e?[p[i*4],p[i*4+1]]:A[i],tx=p[y*4]-p[x*4],ty=-(p[y*4+1]-p[x*4+1]),h=(p[i*4]-A[i][0])*-ty+-(p[i*4+1]-A[i][1])*tx,L=Math.hypot(tx,ty)||1,sl=h/L*S/Math.max(.001,zb-za);pos[o]=(P[0]-ox)*S;pos[o+1]=-(P[1]-540)*S;pos[o+2]=e?zb:za;const nx=-ty/L,ny=tx/L,nl=Math.hypot(1,sl);nor[o]=nx/nl;nor[o+1]=ny/nl;nor[o+2]=-sl/nl;const cc=e?cb:ca;col[v*4]=cc[0];col[v*4+1]=cc[1];col[v*4+2]=cc[2];col[v*4+3]=1;v++}
    if(i<n-1||l.closed){const u=base+i*2,t=base+((i+1)%n)*2;idx[k++]=u;idx[k++]=t;idx[k++]=u+1;idx[k++]=u+1;idx[k++]=t;idx[k++]=t+1}}
  });return {pos,nor,col,idx:idx.subarray(0,k)};
 }
 let layerKey='';
 function drawLayers(s,at,opt){
  const gap=Math.max(1,s.ringGap),n=Math.floor(at/gap),h=s.layerHeight,key=[gap,h,s.colors,s.ringCount,hist.length?hist[0].time:0].join();if(key!==layerKey){layerKey=key;for(const m of sheets)m.free();sheets=[]}
  const total=Math.max(s.ringCount,1),z=k=>(k/total-.5)*h*2,max=Math.min(n,total);
  while(sheets.length<max){const k=sheets.length,m=stage.mesh(sheet(s,hist[k*gap],hist[(k+1)*gap],z(k),z(k+1),k/total,(k+1)/total));put(place,0,identity,[1,1,1],s.neon,1);m.place(place);sheets.push(m)}
  stage.render(sheets.slice(0,Math.max(1,max)),opt);
 }
 return {canvas:kit.canvas,resize(a,b){W=a;H=b;maskKey='';canvas.width=a;canvas.height=b;kit.resize(a,b);stage.resize(a,b);if(hist.length)reset(api.state)},reset,step,sim,
  source(){maskKey='';if(hist.length)api.restart()},
  changed(s,keys){if(keys.some(k=>['space','start','startSize','startCount','posX','posY','spacing','obstacle'].includes(k)))api.restart()},
  render(s,m){
   let at=hist.length-1;const gf=growFrames(s);if(s.play==='once'){at=Math.min(gf,m.frame,hist.length-1);if(m.exit>0)at=Math.round((1-m.exit*m.exit*(3-2*m.exit))*Math.min(gf,hist.length-1))}
   const snap=hist[Math.max(0,at)],phase=m.phase('flow',s.flow*.6)/6.2832;
   if(!is3d(s)&&m.output!=='depth'){draw2d(s,snap,at,phase);return canvas}
   const view=m.view(),opt={view,finish:Number(s.finish),lightYaw:s.lightYaw,lightPitch:s.lightPitch,rough:s.rough,shadow:.75,radius:s.space==='flat'?Math.max(2.4,worldW()*S*.55):1.9,depthMap:m.output==='depth'};
   if(s.style==='layers'&&s.space==='flat'&&s.play!=='endless')drawLayers(s,at,opt);else drawTube(s,snap,phase,view,opt);return kit.canvas;
  }};
}
