// 光をさえぎる人や動物の影絵。壁の手前に立つ「切り絵」として1枚に描き、影の計算に渡す
import {THREE,TAU,clamp,rng} from '../No.0000_Home/studio/architecture/kit.js?v=20261229-1';
export const FIGURES={none:'なし',walk:'歩く人',run:'走る人',dance:'踊る人',turn:'ゆっくり舞う人',crowd:'行き交う人々',birds:'鳥の群れ',butterfly:'蝶',beast:'鹿',cat:'猫',fish:'泳ぐ魚',leaves:'木の枝と葉',media:'読み込んだ画像・映像'};
const SHEET={walk:[24,1.1,1.42],run:[16,.73,2.6],dance:[80,6.63,0],turn:[64,5.7,0]},CELL=192,sheets={};
export const loadSheets=()=>Promise.all(Object.keys(SHEET).map(async k=>{const i=new Image;i.src=new URL(`./figures/${k}.png`,import.meta.url).href;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);const d=g.getImageData(0,0,c.width,c.height);for(let n=0;n<d.data.length;n+=4){d.data[n+3]=d.data[n];d.data[n]=d.data[n+1]=d.data[n+2]=255}g.putImageData(d,0,0);sheets[k]=c}));
// 関節つきの線（太さが変わる）
function limb(g,p,w){for(let i=0;i<p.length-1;i++){const [a,b]=[p[i],p[i+1]],r=w[i],s=w[i+1],t=Math.atan2(b[1]-a[1],b[0]-a[0]),n=[Math.sin(t),-Math.cos(t)];g.beginPath();g.moveTo(a[0]+n[0]*r,a[1]+n[1]*r);g.lineTo(b[0]+n[0]*s,b[1]+n[1]*s);g.lineTo(b[0]-n[0]*s,b[1]-n[1]*s);g.lineTo(a[0]-n[0]*r,a[1]-n[1]*r);g.closePath();g.fill();g.beginPath();g.arc(a[0],a[1],r,0,TAU);g.arc(b[0],b[1],s,0,TAU);g.fill()}}
const two=(a,l1,l2,x,y,s)=>{const d=clamp(Math.hypot(x-a[0],y-a[1]),.01,(l1+l2)*.999),b=Math.atan2(y-a[1],x-a[0]),k=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1))*s;return [a[0]+Math.cos(b+k)*l1,a[1]+Math.sin(b+k)*l1]};
const curve=(g,p)=>{g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length-1;i++){const m=[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2];g.quadraticCurveTo(...p[i],...m)}g.lineTo(...p.at(-1));g.closePath();g.fill()};
// 体の高さ1、足元が原点、右向き、上がマイナス
function beast(g,ph,cat){
 const bob=Math.sin(ph*TAU*2)*.012,hip=[-.36,-.56+bob],sh=[.3,-.58-bob],L=cat?[.27,.28]:[.29,.31];
 const leg=(root,k,front,w)=>{const u=((ph+k)%1+1)%1,st=cat?.24:.27,s=u<.6?[st-2*st*u/.6,0]:[-st+2*st*(u-.6)/.4,-.13*Math.sin((u-.6)/.4*Math.PI)],foot=[root[0]+s[0],s[1]-.025],kn=two(root,L[0],L[1],foot[0],foot[1],front?-1:1);limb(g,[root,kn,foot,[foot[0]+.05,foot[1]+.012]],[w*1.7,w*.75,w*.5,w*.45])};
 leg([hip[0]-.02,hip[1]],.5,false,.045);leg([sh[0]+.02,sh[1]],.0,true,.036);
 if(cat){limb(g,[hip,[-.05,-.6],sh],[.135,.13,.13]);const s=Math.sin(ph*TAU);limb(g,[[-.46,-.62],[-.66,-.7+.04*s],[-.8,-.92+.08*s],[-.72,-1.1+.05*s]],[.045,.035,.03,.024]);limb(g,[sh,[.46,-.76+bob]],[.12,.085]);g.beginPath();g.ellipse(.53,-.82+bob,.125,.108,0,0,TAU);g.fill();for(const x of [.46,.57]){g.beginPath();g.moveTo(x-.045,-.88+bob);g.lineTo(x+.005,-1.02+bob);g.lineTo(x+.055,-.89+bob);g.fill()}limb(g,[[.6,-.79+bob],[.645,-.78+bob]],[.05,.034])}
 else{limb(g,[hip,[-.05,-.61],sh],[.155,.14,.165]);limb(g,[[-.5,-.66],[-.56,-.56]],[.045,.02]);limb(g,[sh,[.42,-.82+bob],[.5,-1.02+bob]],[.14,.085,.062]);limb(g,[[.5,-1.04+bob],[.61,-1.02+bob],[.72,-.965+bob]],[.075,.062,.036]);limb(g,[[.47,-1.07+bob],[.36,-1.13+bob]],[.035,.012]);
  for(const [k,x] of [[0,.52],[.05,.47]]){const y=-1.09+bob;limb(g,[[x,y],[x-.06+k,y-.17],[x+.03+k,y-.36],[x+.0+k,y-.5]],[.021,.018,.014,.006]);limb(g,[[x-.03+k*.6,y-.11],[x+.09+k,y-.2]],[.014,.005]);limb(g,[[x-.02+k,y-.24],[x-.13+k,y-.36]],[.014,.005]);limb(g,[[x+.03+k,y-.34],[x+.14+k,y-.42]],[.011,.004])}}
 leg(hip,0,false,.052);leg(sh,.5,true,.042);
}
function bird(g,ph,glide){const w=glide?Math.sin(ph*TAU)*.25+.1:Math.sin(ph*TAU),v=Math.sin(ph*TAU-.9);limb(g,[[-.34,.01],[-.05,0],[.2,-.01],[.34,-.035]],[.03,.075,.07,.04]);g.beginPath();g.moveTo(.36,-.055);g.lineTo(.47,-.03);g.lineTo(.36,-.005);g.fill();g.beginPath();g.moveTo(-.28,-.03);g.lineTo(-.56,-.08);g.lineTo(-.6,.01);g.lineTo(-.54,.07);g.lineTo(-.28,.035);g.fill();
 for(const s of [1,.72]){const y1=-w*.42*s,x1=.02+.05*s,y2=y1-v*.36*s-.03;curve(g,[[.17,-.02],[x1+.13,y1*.7],[x1+.06,y1],[-.05*s-.05,y2],[-.22*s,y2+.03],[-.13,y1*.75+.06],[-.17,.02]])}}
function butterfly(g,ph){const f=.25+.75*Math.abs(Math.cos(ph*Math.PI));limb(g,[[0,-.16],[0,.2]],[.028,.02]);for(const s of [-1,1]){curve(g,[[0,-.08],[s*.2*f,-.46],[s*.56*f,-.5],[s*.56*f,-.16],[s*.22*f,.04],[0,.03]]);curve(g,[[0,0],[s*.34*f,.02],[s*.44*f,.24],[s*.24*f,.48],[s*.08*f,.24],[0,.1]]);limb(g,[[0,-.16],[s*.09,-.34]],[.008,.004])}}
function fish(g,ph){const n=14,top=[],bot=[],c=i=>{const x=.5-i/n,a=Math.max(0,i/n-.15);return [x,Math.sin(ph*TAU-i*.42)*a*.13]};for(let i=0;i<=n;i++){const [x,y]=c(i),u=i/n,w=.15*Math.pow(Math.sin(Math.PI*Math.pow(u*.93+.03,.62)),.9);top.push([x,y-w]);bot.unshift([x,y+w])}curve(g,[...top,...bot]);const [x,y]=c(n),d=Math.sin(ph*TAU-n*.42-.6)*.1;curve(g,[[x+.06,y],[x-.12,y-.17+d],[x-.2,y-.2+d],[x-.12,y+d*.7],[x-.2,y+.2+d],[x-.12,y+.17+d],[x+.06,y]]);const [a,e]=c(5);curve(g,[[a+.1,e-.13],[a-.04,e-.25],[a-.14,e-.1]]);curve(g,[[a+.1,e+.1],[a-.08,e+.24],[a-.05,e+.08]])}
export function createFigures(c){
 const b=c.b,cv=document.createElement('canvas'),W=Math.min(3072,Math.max(1536,Math.round(b.W*.9))),H=Math.round(W*b.H/b.W);cv.width=c.thumb?W>>1:W;cv.height=c.thumb?H>>1:H;const g=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.flipY=true;let tree=null;
 const U=cv.height/20,X=x=>(x/(c.w*2)+.5)*cv.width,Y=y=>(.5-y/20)*cv.height; // 画面の2倍の広さを持つ
 // 足元(x,y)に、高さhで描く
 const put=(x,y,h,flip,fn)=>{g.save();g.translate(X(x),Y(y));g.scale((flip?-1:1)*h*U,h*U);fn();g.restore()},sheet=(k,t)=>{const [n,d]=SHEET[k],s=sheets[k];if(!s)return;const i=((Math.floor(t/d*n)%n)+n)%n,q=k==='dance'?1.22:1.04;g.drawImage(s,(i%8)*CELL+.5,Math.floor(i/8)*CELL+.5,CELL-1,CELL-1,-.5*q,-q,q,q)};
 function draw(t,s){
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#000';g.fillRect(0,0,cv.width,cv.height);g.fillStyle='#fff';const k=s.figure,w=c.wall,S=w.h,size=s.figSize*S,n=Math.round(s.figCount),R=rng(s.seed+5),base=w.y0+s.figY*S,dir=s.figDir==='rtl'?-1:1,span=w.w+size*2.4;
  // 1本でちょうどk周する位置（0〜1）
  const lap=(i,v=1)=>{const q=(i/n+t.p*Math.max(1,Math.round(s.figLaps*v)))%1;return dir>0?q:1-q},cyc=(d)=>Math.max(1,Math.round(t.dur*s.figSpeed/d))*t.p*d;
  if(k==='walk'||k==='run'||k==='beast'||k==='cat'){for(let i=0;i<n;i++){const h=size*(1-.16*(R()-.3)*s.figVary),o=R(),x=w.x0-size*1.2+lap(i)*span,d=SHEET[k]?.[1]||(k==='cat'?.95:1.15);put(x,base,h,dir<0,()=>SHEET[k]?sheet(k,cyc(d)+o*d):beast(g,cyc(d)/d+o,k==='cat'))}}
  else if(k==='dance'||k==='turn'){const d=SHEET[k][1];for(let i=0;i<n;i++){const o=s.figVary*R()*d,x=w.x0+w.w*(i+.5)/n;put(x,base,size,i%2===1,()=>sheet(k,cyc(d)+o))}}
  else if(k==='crowd'){for(let i=0;i<n*2;i++){const a=i%2?-1:1,h=size*(1-.35*R()*s.figVary),o=R(),v=1+Math.floor(R()*1.6),q=(R()+t.p*v*s.figLaps)%1,x=w.x0-size+(a>0?q:1-q)*(w.w+size*2);put(x,base,h,a<0,()=>sheet('walk',cyc(1.1)+o))}}
  else if(k==='birds'){for(let i=0;i<n*3;i++){const q=(i/(n*3)*.55+R()*.35+t.p*Math.max(1,Math.round(s.figLaps)))%1,h=size*(.55+.6*R()),y=w.y0+S*(.2+s.figY+.7*R())+Math.sin(q*TAU+R()*9)*S*.08,x=w.x0-size*2+(dir>0?q:1-q)*(w.w+size*4);put(x,y,h,dir<0,()=>{g.rotate(-Math.cos(q*TAU)*.1);bird(g,cyc(.6)/.6+R(),i%5===4)})}}
  else if(k==='butterfly'){for(let i=0;i<n*2;i++){const a=R()*TAU,m=1+Math.floor(R()*2),x=w.cx+(R()-.5)*w.w*.85+Math.sin(t.p*TAU*m+a)*S*.35,y=w.y0+S*(.25+.6*R())+Math.sin(t.p*TAU*(m+1)+a*2)*S*.16;put(x,y,size*(.4+.5*R()),false,()=>{g.rotate(Math.cos(t.p*TAU*m+a)*.7);butterfly(g,cyc(.5)/.5+R())})}}
  else if(k==='fish'){for(let i=0;i<n;i++){const q=lap(i),h=size*(.7+.6*R()),x=w.x0-size*1.5+q*(w.w+size*3),y=w.y0+S*(.18+s.figY+.62*R())+Math.sin(q*TAU*2+R()*9)*S*.05;put(x,y,h,dir<0,()=>fish(g,cyc(1.4)/1.4+R()))}}
  else if(k==='leaves')leaves(t,s);
  else if(k==='media'){const m=c.clips.B,p=m&&(m.video||m.image);if(p){const iw=p.videoWidth||p.width,ih=p.videoHeight||p.height;for(let i=0;i<n;i++){const x=s.figLaps<.5?w.x0+w.w*(i+.5)/n:w.x0-size+lap(i)*(w.w+size*2);g.save();g.translate(X(x),Y(base));g.scale(dir,1);g.drawImage(tint(p,iw,ih),-size*U*iw/ih/2,-size*U,size*U*iw/ih,size*U);g.restore()}}}
  tex.needsUpdate=true;return tex;
 }
 // 読み込んだ素材を影絵にする：透過があれば不透明な所、なければ暗い所
 let tmp=null,kind=null;function tint(p,iw,ih){const k=Math.min(1,720/Math.max(iw,ih)),w=Math.max(1,Math.round(iw*k)),h=Math.max(1,Math.round(ih*k));if(!tmp){tmp=document.createElement('canvas');kind=null}if(kind===p&&!p.videoWidth)return tmp;tmp.width=w;tmp.height=h;const x=tmp.getContext('2d',{willReadFrequently:true});x.drawImage(p,0,0,w,h);const d=x.getImageData(0,0,w,h),a=d.data;let clear=0;for(let i=3;i<a.length;i+=4)if(a[i]<128)clear++;const cut=clear>a.length/400;for(let i=0;i<a.length;i+=4){if(!cut)a[i+3]=clamp((150-(a[i]*.3+a[i+1]*.59+a[i+2]*.11))*4,0,255);a[i]=a[i+1]=a[i+2]=255}x.putImageData(d,0,0);kind=p;return tmp}
 // 枝は上の左右から伸び、1周でちょうど戻る風に揺れる
 function leaves(t,s){
  if(!tree){const R=rng(s.seed+77);tree=[];const w=c.wall,S=w.h;const grow=(x,y,a,l,d,ph)=>{const n={x,y,a,l,d,ph,kids:[]};if(d>0)for(let i=0;i<(d>2?3:2);i++)n.kids.push(grow(0,0,(i-.5-(d>2?.5:0))*.62+(R()-.5)*.5,l*(.62+.22*R()),d-1,R()*TAU));else n.leaf=1;return n};for(let i=0;i<Math.max(2,Math.round(w.w/S*1.1));i++){const side=i%2,x=w.x0+w.w*(i+.5*R())/(w.w/S*1.1);tree.push(grow(x,w.y1+S*(.25+.15*R()),-Math.PI/2+(R()-.5)*1.1+(side?.3:-.3),S*.3,5,R()*TAU))}}
  const k=s.figSpeed,lp=Math.max(1,Math.round(t.dur*k/4)),wind=(ph,d)=>(Math.sin(t.p*TAU*lp+ph*.3)*.05+Math.sin(t.p*TAU*lp*3+ph)*.022*(6-d)*.4),size=s.figSize/.8;g.strokeStyle='#fff';g.lineCap='round';
  const go=(n,x,y,a,d)=>{const q=a+n.a+wind(n.ph,n.d),X2=x+Math.cos(q)*n.l*size,Y2=y+Math.sin(q)*n.l*size;g.lineWidth=Math.max(1,U*.035*(n.d+.6)*size);g.beginPath();g.moveTo(X(x),Y(y));g.lineTo(X(X2),Y(Y2));g.stroke();if(n.d<4){for(let i=0;i<(n.d<2?3:2);i++){const f=(i+1)/3,lx=x+(X2-x)*f,ly=y+(Y2-y)*f,r=c.wall.h*.034*size,la=q+(i%2?.9:-.9)+wind(n.ph+i,0)*3;g.save();g.translate(X(lx),Y(ly));g.rotate(-la);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(r*U*.9,-r*U*.75,r*U*2.1,0);g.quadraticCurveTo(r*U*.9,r*U*.75,0,0);g.fill();g.restore()}}for(const m of n.kids)go(m,X2,Y2,q,d+1)};
  for(const n of tree)go(n,n.x,n.y,0,0);
 }
 return {draw,dispose(){tex.dispose()}};
}
