// 壁の絵柄。読み込んだ建物の窓とLineに合わせて、色・凹凸・窓明かりの3枚を描く
import * as THREE from './vendor/three.r170.module.min.js';
export const WALLS={stone:'石積み',brick:'れんが',concrete:'コンクリート',metal:'金属板',plain:'無地',photo:'建物の写真',media:'画像・映像'};
const rnd=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v)};
const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]};
export function paintWall(kind,b){
 if(kind==='photo'&&!b.photo)kind='stone';
 const k=Math.min(1,2560/b.W),W=Math.round(b.W*k),H=Math.round(b.H*k),{wall}=b,h=(wall.y1-wall.y0)*k,ox=wall.x0*k,oy=wall.y0*k,[color,c]=make(W,H),[bump,d]=make(W,H),[lamp,e]=make(W,H);
 const gray=v=>`rgb(${v},${v},${v})`;c.fillStyle='#d9d9d9';c.fillRect(0,0,W,H);d.fillStyle=gray(190);d.fillRect(0,0,W,H);e.fillStyle='#000';e.fillRect(0,0,W,H);
 // 升目の材料（石・れんが・板）
 const tiles=(rows,ratio,gap,vary,shift,extra)=>{const s=h/rows,w=s*ratio;c.fillStyle=gray(138);c.fillRect(0,0,W,H);d.fillStyle=gray(96);d.fillRect(0,0,W,H);for(let r=-1-Math.ceil(oy/s);r*s<H;r++)for(let q=-2-Math.ceil(ox/w);q*w<W;q++){const x=ox+q*w+(((r%2)+2)%2)*shift*w,y=oy+r*s,v=rnd(r*91.7+q*7.3);c.fillStyle=gray(Math.round(215-vary*v));c.fillRect(x+gap,y+gap,w-gap*2,s-gap*2);d.fillStyle=gray(Math.round(200-26*rnd(r*13+q*5)));d.fillRect(x+gap,y+gap,w-gap*2,s-gap*2);extra?.(x,y,w,s,v)}};
 if(kind==='stone')tiles(11,2.1,Math.max(1,h/420),46,.5);
 if(kind==='brick')tiles(34,2.5,Math.max(1,h/600),92,.5);
 if(kind==='concrete')tiles(4,1.9,Math.max(1,h/700),16,0,(x,y,w,s)=>{for(const [i,j] of [[.14,.2],[.86,.2],[.14,.8],[.86,.8]])for(const [g,v] of [[c,120],[d,70]]){g.fillStyle=gray(v);g.beginPath();g.arc(x+w*i,y+s*j,s*.028,0,7);g.fill()}});
 if(kind==='metal')tiles(7,1.6,Math.max(1,h/500),40,0,(x,y,w,s)=>{for(let i=0;i<5;i++)for(const v of [.07,.93])for(const [g,t] of [[c,240],[d,255]]){g.fillStyle=gray(t);g.beginPath();g.arc(x+w*(.06+.22*i),y+s*v,s*.022,0,7);g.fill()}});
 // しみと、ざらつき
 if(kind!=='plain'){
  c.globalCompositeOperation='multiply';for(let i=0;i<90;i++){const x=rnd(i)*W,y=oy+rnd(i+.5)*h,r=h*(.05+.22*rnd(i+.2)),g=c.createRadialGradient(x,y,0,x,y,r),v=Math.round(255-40*rnd(i+.7));g.addColorStop(0,gray(v));g.addColorStop(1,'#fff');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
  for(const q of b.windows){const x=q.x0*k,w=(q.x1-q.x0)*k,y=q.y1*k,n=Math.max(2,Math.round(w/(h*.05)));for(let i=0;i<=n;i++){const l=h*(.03+.1*rnd(i+x)),g=c.createLinearGradient(0,y,0,y+l);g.addColorStop(0,'rgba(120,116,108,.5)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x+w*i/n-h*.004,y,h*.008*(1+rnd(i)),l)}}
  c.globalCompositeOperation='source-over';
  const grain=(g,a)=>{const [n,x]=make(256,256),m=x.createImageData(256,256);for(let i=0;i<65536;i++){const v=rnd(i)*255;m.data[i*4]=m.data[i*4+1]=m.data[i*4+2]=v;m.data[i*4+3]=a}x.putImageData(m,0,0);g.fillStyle=g.createPattern(n,'repeat');g.fillRect(0,0,W,H)};grain(c,16);grain(d,20);
 }
 // 柱・梁などの部材は、少し明るく、ふちを付ける
 const path=(g,loops)=>{g.beginPath();for(const l of loops){l.forEach((p,i)=>i?g.lineTo(p[0]*k,p[1]*k):g.moveTo(p[0]*k,p[1]*k));g.closePath()}};
 for(const r of b.regions){if(r.type==='wall'||r.type==='window'||r.type==='door')continue;path(c,r.loops);c.fillStyle=r.type==='roof'?'rgba(60,50,48,.28)':'rgba(255,255,255,.22)';c.fill('evenodd');c.strokeStyle='rgba(50,44,38,.5)';c.lineWidth=Math.max(1,h/500);c.stroke();path(d,r.loops);d.fillStyle='rgba(255,255,255,.45)';d.fill('evenodd')}
 // 窓。額縁、暗いガラス、奥まり（読み取った形のまま描く）
 for(const [i,q] of b.windows.entries()){
  const x=q.x0*k,y=q.y0*k,w=(q.x1-q.x0)*k,t=(q.y1-q.y0)*k,f=h*.012;path(c,q.loops);c.lineJoin='round';c.strokeStyle=gray(232);c.lineWidth=f*2;c.stroke();path(d,q.loops);d.strokeStyle=gray(245);d.lineWidth=f*2;d.stroke();
  const g=c.createLinearGradient(0,y,0,y+t);g.addColorStop(0,'#10151d');g.addColorStop(1,'#34404f');c.fillStyle=g;path(c,q.loops);c.fill('evenodd');d.fillStyle=gray(60);path(d,q.loops);d.fill('evenodd');
  e.save();path(e,q.loops);e.clip('evenodd');const cut=[q.x0,...(b.panes[i]||[]),q.x1];for(let n=0;n<cut.length-1;n++){const a=cut[n]*k,z=cut[n+1]*k,m=Math.min((z-a)*.08,t*.05)+1,L=.45+.55*rnd(i*17+n*3.1),v=Math.round(255*L),gl=e.createLinearGradient(0,y,0,y+t);gl.addColorStop(0,gray(Math.round(v*.7)));gl.addColorStop(.5,gray(v));gl.addColorStop(1,gray(Math.round(v*.55)));e.fillStyle=gl;e.fillRect(a+m,y+m,z-a-m*2,t-m*2)}e.restore();
 }
 // Lineの線は溝として重ねる
 if(b.masks.line){const [n,x]=make(b.W,b.H),m=x.createImageData(b.W,b.H),{line,outside}=b.masks;for(let i=0;i<line.length;i++)if(outside[i]<20)m.data[i*4+3]=Math.round(line[i]*.75);x.putImageData(m,0,0);c.drawImage(n,0,0,W,H);d.globalAlpha=.7;d.drawImage(n,0,0,W,H);d.globalAlpha=1}
 const tex=(cv,s)=>{const t=new THREE.CanvasTexture(cv);if(s)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 if(kind==='photo'){c.globalAlpha=1;c.drawImage(b.photo,0,0,W,H)}
 return {color,photo:kind==='photo',maps:{map:tex(color,true),bumpMap:tex(bump),emissiveMap:tex(lamp)}};
}
// 黒い部分の形をたどって、多角形にする（画素の座標）
export function traceShapes(on,W,H,{min=.0005,tolerance=2}={}){
 const seen=new Uint8Array(W*H),out=[],D=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],at=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&on[y*W+x];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=y*W+x;if(!on[i]||seen[i])continue;const stack=[i];seen[i]=1;let n=0;while(stack.length){const p=stack.pop(),X=p%W,Y=(p/W)|0;n++;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(at(X+a,Y+b)&&!seen[(Y+b)*W+X+a]){seen[(Y+b)*W+X+a]=1;stack.push((Y+b)*W+X+a)}}
  if(n<W*H*min)continue;
  const P=[];let cx=x,cy=y,dir=0,guard=0;do{P.push([cx+.5,cy+.5]);let k=(dir+6)%8,j=0;for(;j<8;j++,k=(k+1)%8)if(at(cx+D[k][0],cy+D[k][1]))break;if(j===8)break;cx+=D[k][0];cy+=D[k][1];dir=k}while((cx!==x||cy!==y)&&++guard<W*H);
  const poly=simplify(P,tolerance);if(poly.length>2)out.push({poly,n});
 }
 return out.sort((a,b)=>b.n-a.n);
}
function simplify(P,e){
 let far=0,m=0;P.forEach((p,i)=>{const d=Math.hypot(p[0]-P[0][0],p[1]-P[0][1]);if(d>m){m=d;far=i}});
 const rdp=a=>{if(a.length<3)return a;const [p,q]=[a[0],a.at(-1)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;let k=0,b=0;for(let i=1;i<a.length-1;i++){const d=Math.abs((q[0]-p[0])*(p[1]-a[i][1])-(p[0]-a[i][0])*(q[1]-p[1]))/l;if(d>b){b=d;k=i}}return b>e?[...rdp(a.slice(0,k+1)).slice(0,-1),...rdp(a.slice(k))]:[p,q]};
 return [...rdp(P.slice(0,far+1)).slice(0,-1),...rdp([...P.slice(far),P[0]]).slice(0,-1)];
}
