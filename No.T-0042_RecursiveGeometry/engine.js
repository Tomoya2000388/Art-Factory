// 1つの形を、同じ規則でくり返し分けたり複製したりする。子は必ず親の動きに乗る
import {createGL,rgb} from '../No.0000_Home/studio/glkit.js?v=20261231-14';
import {createStage,prism,box,sphere,put,mul,move,turn,scale} from '../No.0000_Home/studio/stage3d.js?v=20261229-3';
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*(3-2*t),H=(n,k)=>{const v=Math.sin(n*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)};
export const RULES={
 panel:['壁の分割','split',7],cube:['立方体を8分割','split',4],menger:['メンガーのスポンジ','split',3],tri:['三角形を4分割','split',6],tetra:['四面体','split',7],octa:['八面体','split',5],
 satellite:['表面に子を複製','copy',5],nest:['入れ子の枠','copy',40],tree:['枝分かれ','copy',9],pythagoras:['ピタゴラスの木','copy',11],ring:['輪に輪を並べる','copy',4]};
export const MAX=24000;
function solid(v,faces){const pos=[],nor=[],idx=[];for(const f of faces){const [a,b,c]=f.map(i=>v[i]),u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n)||1;n=n.map(x=>x/l);const flip=n[0]*a[0]+n[1]*a[1]+n[2]*a[2]<0;if(flip)n=n.map(x=>-x);const k=pos.length/3;for(const p of flip?[a,c,b]:[a,b,c]){pos.push(...p);nor.push(...n)}idx.push(k,k+1,k+2)}return {pos:new Float32Array(pos),nor:new Float32Array(nor),idx:new Uint32Array(idx)}}
const TET=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(p=>p.map(v=>v*.62)),OCT=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],T3=[0,1,2].map(i=>[Math.cos(Math.PI/2+i*TAU/3),Math.sin(Math.PI/2+i*TAU/3)]);
export function createEngine(api){
 const kit=createGL(),stage=createStage(kit);let W=1920,H0=1080,count=0,buf=new Float32Array(4096*20),pic={v:-1};const meshes={};
 const mesh=(k,s)=>{const id=k+'|'+s.bevel;return meshes[id]??=stage.mesh(k==='box'?box(1,1,1,s.bevel*.12):k==='tri'?prism(T3,1,s.bevel*.12):k==='tet'?solid(TET,[[0,1,2],[0,1,3],[0,2,3],[1,2,3]]):k==='oct'?solid(OCT,[[0,2,4],[0,2,5],[0,3,4],[0,3,5],[1,2,4],[1,2,5],[1,3,4],[1,3,5]].map(f=>f)):sphere(.5,24,14))};
 function picture(){const src=api.sources.image;if(!src)return null;if(pic.v!==src.version){pic.v=src.version;pic.c??=document.createElement('canvas');pic.c.width=256;pic.c.height=144;pic.g??=pic.c.getContext('2d',{willReadFrequently:true});pic.g.drawImage(src.el,0,0,256,144);pic.d=pic.g.getImageData(0,0,256,144).data}return (x,y)=>{const i=(Math.min(143,Math.max(0,(.5-y/4)*144|0))*256+Math.min(255,Math.max(0,(x/(4*W/H0)+.5)*256|0)))*4;return [pic.d[i]/255,pic.d[i+1]/255,pic.d[i+2]/255]}}
 return {canvas:kit.canvas,resize(w,h){W=w;H0=h;kit.resize(w,h);stage.resize(w,h)},get count(){return count},get full(){return count>=MAX},
 render(s,m){
  const cols=s.colors.map(rgb),A=picture(),depth=Math.min(s.depth,RULES[s.rule][2]),P=m.phase('open',s.speed)/TAU,spin=l=>m.phase('spin'+(s.counter&&l%2?1:0),s.spin*.35*(s.counter&&l%2?-1:1)),kind=s.rule,hw=2*W/H0;
  const pal=t=>{if(cols.length===1)return cols[0];const x=clamp(t)*(cols.length-1),i=Math.min(cols.length-2,x|0),f=x-i;return cols[i].map((v,k)=>v+(cols[i+1][k]-v)*f)};
  // 段ごとの開き具合。cascade=外の段から順に開き、逆順に戻る
  const enter=m.enter,exit=m.exit,D=Math.max(1,depth);
  const open=(l,id)=>{const j=s.uneven*H(id,s.seed+5)*.25;let e;if(s.anim==='still')e=1;else if(s.anim==='breathe'){e=.5-.5*Math.cos((P-l*.08-j)*TAU)}else{const f=((P-j)%1+1)%1,a=l/D*.33,w=.15;e=ease(clamp((f-a)/w))*(1-ease(clamp((f-(.8-a))/w)))}
   const g=ease(clamp(enter*(1+D*.6)-l*.6))*(1-ease(clamp(exit*(1+D*.6)-(D-1-l)*.6)));return (s.rest+(1-s.rest)*e)*g};
  let n=0;const show=s.enterStyle==='grow'?ease(clamp(enter*4))*(1-ease(clamp(exit*4-3))):1;
  const emit=(M,c,glow,id)=>{if(n>=MAX)return;if((n+1)*20>buf.length){const b=new Float32Array(buf.length*2);b.set(buf);buf=b}
   let q=M;if(s.gather>0&&s.enterStyle==='gather'){const k=ease(clamp(enter*1.8-H(id,2)*.8)),x=ease(clamp(exit*1.8-H(id,3)*.8)),e=k*(1-x),d=(1-e)*s.gather;q=mul(move((H(id,11)-.5)*8*d,(H(id,12)-.5)*6*d,(H(id,13)-.2)*8*d),mul(M,mul(turn(H(id,14)-.5,H(id,15)-.5,H(id,16)-.5,d*3),scale(Math.max(1e-4,e)))))}
   const col=A?A(M[3],M[7]):c;put(buf,n++,q,col.map(v=>v*show),(s.neon+glow*s.flash)*show,show)};
  const tint=(parent,l,id,x,y)=>{const t=s.colorBy==='level'?(l)/Math.max(1,depth):s.colorBy==='random'?H(id,s.seed+1):s.colorBy==='position'?(y+2)/4:H(id,s.seed+1)*.5+l/Math.max(1,depth)*.5;return pal(t)},mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const twist=(id,e)=>{const a=s.twist*Math.PI/180*e*(s.randomTwist?(H(id,31)>.5?1:-1):1);if(!a)return null;const k=s.axis==='random'?H(id,32)*3|0:'xyz'.indexOf(s.axis);return turn(k===0?1:0,k===1?1:0,k===2?1:0,a)};
  const splits=(id,l)=>l<depth&&(l<s.even||H(id,s.seed+9)<s.chance);
  const G=mul(move(0,0,0),scale(s.whole));let shape='box';
  if(kind==='panel'){
   // 長い辺を割り続ける。割れた2枚は蝶番のように起き上がる
   const rec=(M,x,y,w,h,z,l,id,c)=>{if(!splits(id,l>>0)){const d=s.thick*.4;emit(mul(M,mul(move(0,0,z),scale(w,h,d))),c,z,id);return}
    const e=open(l,id),t=.5+(H(id,s.seed+21)-.5)*s.ratio,v=w/h>1?1:0,gap=s.gap*.04*e;
    for(let k=0;k<2;k++){const f=k?1-t:t,cw=v?w*f:w,ch=v?h:h*f,px=v?(k?w/2-cw/2:-w/2+cw/2):0,py=v?0:(k?h/2-ch/2:-h/2+ch/2),cid=id*2+k+1,dz=(H(cid,s.seed+3)-.35)*s.lift*e*Math.pow(.75,l),r=twist(cid,e),ex=1+s.explode*e*.25;let q=mul(M,move(px*ex,py*ex,dz));if(r)q=mul(q,r);if(s.hinge&&!splits(cid,l+1))q=mul(q,mul(move(v?(k?cw/2:-cw/2):0,v?0:(k?ch/2:-ch/2),0),mul(turn(v?0:1,v?1:0,0,s.hinge*Math.PI/180*e*(k?1:-1)*(v?1:-1)),move(v?(k?-cw/2:cw/2):0,v?0:(k?-ch/2:ch/2),0))));rec(q,x,y,Math.max(1e-3,cw-gap),Math.max(1e-3,ch-gap),0,l+1,cid,mixc(c,tint(c,l+1,cid,q[3],q[7]),e))}};
   rec(G,0,0,hw*2,4,0,0,1,tint(null,0,1,0,0));
  }else if(['cube','menger','tri','tetra','octa'].includes(kind)){
   shape=kind==='tri'?'tri':kind==='tetra'?'tet':kind==='octa'?'oct':'box';
   const base=kind==='tri'?1.9:kind==='tetra'?1.9:kind==='octa'?1.6:2.1,ch=[];
   if(kind==='cube')for(let i=0;i<8;i++)ch.push([(i&1)-.5,(i>>1&1)-.5,(i>>2&1)-.5].map(v=>v*.5));
   if(kind==='menger')for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)if(!!x+!!y+!!z>1)ch.push([x/3,y/3,z/3]);
   if(kind==='tri'){for(const p of T3)ch.push([p[0]/2,p[1]/2,0]);ch.push([0,0,0,1])}
   if(kind==='tetra')for(const p of TET)ch.push(p.map(v=>v/2));if(kind==='octa')for(const p of OCT)ch.push(p.map(v=>v/2));
   const r0=kind==='menger'?1/3:.5,hid=kind==='menger'&&s.core;
   const rec=(M,l,id,c,sz)=>{if(!splits(id,l)){emit(kind==='tri'?mul(M,scale(1,1,s.thick*.8)):M,c,l/Math.max(1,depth),id);return}const e=open(l,id);
    for(let k=0;k<ch.length;k++){const p=ch[k],cid=(id*31+k+1)%1e9,ex=1+s.explode*e,r=twist(cid,e),z=kind==='tri'?(H(cid,s.seed+3)-.35)*s.lift*e:0;let q=mul(M,move(p[0]*ex,p[1]*ex,p[2]*ex+z));if(p[3])q=mul(q,turn(0,0,1,Math.PI));if(r)q=mul(q,r);q=mul(q,scale(r0*(1-s.gap*.12*e),r0*(1-s.gap*.12*e),kind==='tri'?1:r0*(1-s.gap*.12*e)));rec(q,l+1,cid,mixc(c,tint(c,l+1,cid,q[3],q[7]),e))}};
   rec(mul(G,mul(turn(0,1,0,spin(0)),scale(base,base,kind==='tri'?1:base))),0,1,tint(null,0,1,0,0));
  }else if(kind==='satellite'){
   shape=s.shape;const dirs=OCT,k=s.ratio2;
   const rec=(M,l,id,from,e0)=>{emit(M,tint(null,l,id,M[3],M[7]),(1-e0)+l/Math.max(1,depth)*.4,id);if(l>=depth)return;const e=open(l,id);if(e<.002)return;dirs.forEach((d,i)=>{if(l&&i===from)return;const cid=(id*7+i+1)%1e9;if(l>=s.even&&H(cid,s.seed+9)>s.chance)return;const o=(shape==='oct'?1:.5)*(1+k*e+s.explode*e*.4)-(1-e)*.3;let q=mul(M,move(d[0]*o,d[1]*o,d[2]*o));q=mul(q,turn(...d,spin(l+1)));const r=twist(cid,e);if(r)q=mul(q,r);rec(mul(q,scale(Math.max(1e-4,k*e))),l+1,cid,i^1,e)})};
   rec(mul(G,mul(turn(.2,1,0,spin(0)),scale(shape==='oct'?.62:1.15))),0,1,-1,1);
  }else if(kind==='nest'){
   // 1周で枠1つぶん拡大するので、終わりなく奥へ進む
   const k=clamp(s.ratio2,.5,.96),z=m.loop!==undefined&&s.zoom?((m.phase('zoom',s.zoom*.6)/TAU)%1+1)%1:0,sides=s.sides,tw=s.twist*Math.PI/180;
   for(let l=-1;l<depth;l++){const f=l-z+(1),e=open(Math.max(0,f)/depth*3,l+2),r=Math.pow(k,f)*3.1,c=pal(s.colorBy==='random'?H(((l%7)+7)%7,s.seed+1):.5-.5*Math.cos((l+1)/Math.max(1,s.colors.length*2)*TAU)),fade=clamp(f+1)*clamp((depth-f)/3),a=f*tw+spin(0),t=s.thick*.45*r;
    let M=mul(G,mul(move(0,0,-f*s.lift*.5),turn(0,0,1,a)));if(s.axis!=='z')M=mul(M,turn(s.axis==='x'?1:0,s.axis==='y'?1:0,0,f*tw+spin(1)));
    const R=r*e;if(R<1e-3)continue;for(let i=0;i<sides;i++){const b=(i+.5)/sides*TAU+(sides===4?0:Math.PI/2),ap=R*Math.cos(Math.PI/sides),len=2*R*Math.sin(Math.PI/sides);emit(mul(M,mul(turn(0,0,1,b),mul(move(ap,0,0),scale(t*.35+1e-4,len+t*.3*(sides===4?1:.5),t+1e-4)))),c.map(v=>v*fade),Math.pow(1-clamp(f/depth),2),l*17+i+99)}}
  }else if(kind==='tree'){
   const k=s.ratio2,b=s.branches,ang=s.spreadAngle*Math.PI/180;
   const rec=(M,l,id)=>{const e=l?open(l-1,id):1,L=1,q=mul(M,scale(1,Math.max(1e-4,e),1));emit(mul(q,mul(move(0,L/2,0),scale(s.thick*.55,L,s.thick*.55))),tint(null,l,id,M[3],M[7]),l/Math.max(1,depth),id);if(l>=depth||e<.01)return;const o=open(l,id+7);if(o<.002)return;
    for(let i=0;i<b;i++){const cid=(id*5+i+1)%1e9;if(l>=s.even&&H(cid,s.seed+9)>s.chance)continue;const flat=b<3,az=flat?0:i/b*TAU+l*.7+spin(l+1),side=flat?(b===1?1:i*2-1):1,wv=s.sway*.2*Math.sin(m.phase('sway',1)+l*.7);let c=mul(M,move(0,L*e*.98,0));c=mul(c,turn(0,1,0,az));c=mul(c,turn(0,0,1,-side*ang*o+wv));if(flat&&s.twist)c=mul(c,turn(0,1,0,s.twist*Math.PI/180*o));rec(mul(c,scale(k*(.85+.15*o))),l+1,cid)}};
   rec(mul(G,mul(move(0,-1.75,0),scale(1.05))),0,1);
  }else if(kind==='pythagoras'){
   const a=s.spreadAngle*Math.PI/180*.999;
   const rec=(M,l,id)=>{emit(mul(M,mul(move(.5,.5,0),scale(1,1,s.thick*1.2))),tint(null,l,id,M[3],M[7]),l/Math.max(1,depth),id);if(l>=depth)return;const e=open(l,id);if(e<.002)return;const A=clamp(a+(s.sway*.35*Math.sin(m.phase('sway',1)+l*.4)),.15,1.42),p=Math.cos(A),q=Math.sin(A);const r=twist(id,e);let L=mul(M,mul(move(0,1,0),turn(0,0,1,A))),R=mul(M,mul(move(p*p,1+p*q,0),turn(0,0,1,A-Math.PI/2)));if(r){L=mul(L,r);R=mul(R,r)}rec(mul(L,scale(p*e+1e-4)),l+1,id*2);rec(mul(R,scale(q*e+1e-4)),l+1,id*2+1)};
   rec(mul(G,mul(move(-.36,-1.85,0),scale(.72))),0,1);
  }else{
   shape=s.shape;const N=s.copies;
   const rec=(M,l,id)=>{if(l>=depth){emit(M,tint(null,l,id,M[3],M[7]),1,id);return}const e=open(l,id),r=.75*(l?1:1.25)*e*(1+s.explode*.3*e),k=clamp(Math.sin(Math.PI/N)*.98,.05,.6);let Q=mul(M,turn(0,0,1,spin(l)));const t=twist(id,e);if(t)Q=mul(Q,t);for(let i=0;i<N;i++){const a=i/N*TAU;rec(mul(Q,mul(mul(turn(0,0,1,a),move(r,0,0)),mul(turn(0,1,0,(l+1)*s.tiltRing*Math.PI/180),scale(k+(1-k)*(1-e)*.6)))),l+1,(id*N+i+1)%1e9)}};
   rec(mul(G,scale(1.7)),0,1);
  }
  count=n;const it=mesh(shape,s);it.place(buf.subarray(0,n*20));const items=[it];
  stage.render(items,{view:m.view(),finish:Number(s.finish),lightYaw:s.lightYaw,lightPitch:s.lightPitch,rough:s.rough,shadow:s.shadow,radius:(kind==='panel'?Math.hypot(hw,2)*1.1:3.4)*Math.max(1,s.whole),depthMap:m.output==='depth'});return kit.canvas;
 }};
}
