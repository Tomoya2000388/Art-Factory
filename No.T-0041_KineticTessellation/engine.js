// 敷き詰めたパネルに、波を伝えながら回転・開閉・分離させる。すべて時刻だけで決まる
import {createGL,rgb} from '../No.0000_Home/studio/glkit.js?v=20261231-13';
import {createStage,prism,put,mul,move,turn,scale} from '../No.0000_Home/studio/stage3d.js?v=20261229-3';
const TAU=Math.PI*2,S3=Math.sqrt(3),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*(3-2*t),reg=(n,r,o)=>Array.from({length:n},(_,i)=>{const a=o+i/n*TAU;return [Math.cos(a)*r,Math.sin(a)*r]});
// 並べ方：各タイルの中心・向き・互い違いの符号と、1枚の形（大きさ1）
export const TILES={
 tri:['三角形',reg(3,1/S3,-Math.PI/2+Math.PI/3*2*1),(hw,u)=>{const o=[],h=u*S3/2;for(let j=-Math.ceil(2/h)-1;j<=2/h+1;j++)for(let i=-Math.ceil(hw/u*2)-2;i<=hw/u*2+2;i++){const up=(i+j)%2===0;o.push([i*u/2,(j+.5)*h+(up?-1:1)*h/6,up?Math.PI/3:0,up?1:-1])}return o}],
 square:['四角形',reg(4,Math.SQRT1_2,-Math.PI*3/4),(hw,u)=>{const o=[],c=Math.ceil(hw/u-.5),r=Math.ceil(2/u-.5);for(let j=-r;j<=r;j++)for(let i=-c;i<=c;i++)o.push([i*u,j*u,0,(i+j)%2?1:-1]);return o}],
 hex:['六角形',reg(6,1/S3,-Math.PI/2),(hw,u)=>{const o=[],h=u*S3/2;for(let j=-Math.ceil(2/h)-1;j<=2/h+1;j++)for(let i=-Math.ceil(hw/u)-1;i<=hw/u+1;i++)o.push([(i+(j&1?.5:0))*u,j*h,0,((i-(j>>1)*1+j*2)%3+3)%3===0?1:((i-(j>>1)+j*2)%3+3)%3===1?-1:.5]);return o}],
 rhomb:['ひし形（立方体の錯視）',[[0,-.5],[S3/2,0],[0,.5],[-S3/2,0]].map(([x,y])=>[x*.6667,y*.6667]),(hw,u)=>{const o=[],k=u*.6667,w=k*S3,h=k*1.5;for(let j=-Math.ceil(2/h)-1;j<=2/h+1;j++)for(let i=-Math.ceil(hw/w)-1;i<=hw/w+1;i++){const cx=(i+(j&1?.5:0))*w,cy=j*h;for(let e=0;e<3;e++){const a=Math.PI/2+e*TAU/3;o.push([cx+Math.cos(a)*k/2,cy+Math.sin(a)*k/2,a-Math.PI/2,e-1,e])}}return o}]
};
export function createEngine(api){
 const kit=createGL(),stage=createStage(kit);let W=1920,H=1080,key='',parts=[],list=[],plate=null;const one=new Float32Array(20),pics={};
 function prepare(s){
  const hw=2*W/H,u=4/s.rows,k=[s.tile,s.split,s.rows,s.thick,s.bevel,s.gap,hw].join();if(k===key)return u;key=k;for(const p of parts){p.front.free();p.back.free()}parts=[];
  const poly=TILES[s.tile][1],n=poly.length,g=1-s.gap*.12,add=(pts,pivot,axis)=>{const loc=pts.map(p=>[(p[0]-pivot[0])*u,(p[1]-pivot[1])*u]),cx=loc.reduce((a,p)=>a+p[0],0)/loc.length,cy=loc.reduce((a,p)=>a+p[1],0)/loc.length,q=loc.map(p=>[cx+(p[0]-cx)*g,cy+(p[1]-cy)*g]),d=s.thick*u*.5,side=z=>{const m=prism(q,d,Math.min(s.bevel*u*.08,d*.45));for(let i=2;i<m.pos.length;i+=3)m.pos[i]+=z;return stage.mesh(m)};parts.push({front:side(d/2),back:side(-d/2),pivot:[pivot[0]*u,pivot[1]*u],axis,mid:[cx+pivot[0]*u,cy+pivot[1]*u]})},edge=i=>{const a=poly[i%n],b=poly[(i+1)%n];return [[(a[0]+b[0])/2,(a[1]+b[1])/2],Math.atan2(b[1]-a[1],b[0]-a[0])]};
  if(s.split==='whole')add(poly,[0,0],null);
  else if(s.split==='petal')for(let i=0;i<n;i++){const [m,a]=edge(i);add([poly[i],poly[(i+1)%n],[0,0]],m,a)}
  else if(s.split==='iris')for(let i=0;i<n;i++){const a=poly[i],b=poly[(i+1)%n];add([a,b,[0,0]],a,null)}
  else{const m=Math.floor(n/2),mid=n%2?[(poly[m][0]+poly[m+1][0])/2,(poly[m][1]+poly[m+1][1])/2]:poly[m],one=[...poly.slice(0,m+1),...(n%2?[mid]:[])],two=[mid,...poly.slice(m+(n%2?1:0)+(n%2?0:1)),poly[0]];
   for(const p of [one,two]){const c=[p.reduce((a,q)=>a+q[0],0)/p.length,p.reduce((a,q)=>a+q[1],0)/p.length];let best=0,far=-1;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),d=Math.abs((b[0]-a[0])*(a[1])-(b[1]-a[1])*(a[0]))/L;if(d>far+1e-6){far=d;best=i}}const a=p[best],b=p[(best+1)%p.length];add(p,[(a[0]+b[0])/2,(a[1]+b[1])/2],Math.atan2(b[1]-a[1],b[0]-a[0]))}}
  list=TILES[s.tile][2](hw,u);return u;
 }
 const pal=(c,t)=>{if(c.length===1)return c[0];const x=clamp(t)*(c.length-1),i=Math.min(c.length-2,x|0),f=x-i;return c[i].map((v,k)=>v+(c[i+1][k]-v)*f)};
 function picture(k){const src=api.sources[k];if(!src)return null;const c=pics[k]??={v:-1};if(c.v!==src.version){c.v=src.version;c.c??=document.createElement('canvas');c.c.width=256;c.c.height=144;c.g??=c.c.getContext('2d',{willReadFrequently:true});c.g.drawImage(src.el,0,0,256,144);c.d=c.g.getImageData(0,0,256,144).data}return (u,v)=>{const i=(Math.min(143,Math.max(0,v*144|0))*256+Math.min(255,Math.max(0,u*256|0)))*4;return [c.d[i]/255,c.d[i+1]/255,c.d[i+2]/255]}}
 return {canvas:kit.canvas,resize(w,h){W=w;H=h;key='';kit.resize(w,h);stage.resize(w,h)},get count(){return list.length*parts.length},
 render(s,m){
  const u=prepare(s),hw=2*W/H,D=Math.hypot(hw,2),view=m.view(),P=m.phase('wave',s.speed*1.2)/TAU,front=s.colors.map(rgb),back=s.backColors.map(rgb),A=picture('front'),B=picture('back'),cx=s.originX/50*hw,cy=-s.originY/50*2,ang=s.waveDir*Math.PI/180,n=list.length;
  const delay=(x,y,i)=>{const dx=x-cx,dy=y-cy,r=((Math.sin(i*127.1+s.seed*3.7)*43758.5)%1+1)%1;switch(s.wave){case'line':return ((x*Math.cos(ang)+y*Math.sin(ang))/D+1)/2;case'ring':return Math.hypot(dx,dy)/D;case'spiral':return Math.hypot(dx,dy)/D*.6+(Math.atan2(dy,dx)/TAU+.5);case'square':return Math.max(Math.abs(dx)/hw,Math.abs(dy)/2);case'cells':return .5+.25*(Math.sin(x*1.9+s.seed)*Math.cos(y*2.3-s.seed)+Math.sin(x*.8-y*1.1+s.seed*2));case'random':return r;default:return 0}};
  const wobble=v=>{const f=v-Math.floor(v);if(s.curve==='sine')return .5-.5*Math.cos(f*TAU);if(s.curve==='spin')return f;const q=.5*(1-s.hold*.9);return f<.5?ease(clamp(f/q)):1-ease(clamp((f-.5)/q))};
  const buf=parts.map(()=>[new Float32Array(n*20),new Float32Array(n*20)]),turns=s.angle*Math.PI/180;
  for(let i=0;i<n;i++){
   const [x,y,rot,sg,kind]=list[i],q=delay(x,y,i),e=wobble(P-q*s.spread),f=s.curve==='spin'?1:0,ord=clamp(s.enterOrder==='same'?0:q%1.0001),k=ease(clamp(m.enter*(1+s.stagger)-ord*s.stagger))*(1-ease(clamp(m.exit*(1+s.stagger)-ord*s.stagger)));
   const tone=s.colorBy==='tile'?(kind!==undefined?kind/2:sg>0?1:sg===.5?.5:0):s.colorBy==='wave'?e:s.colorBy==='position'?(y+2)/4:((i*.6180339)%1),px=x/hw*.5+.5,py=.5-y/4,cf=A?A(px,py):pal(front,tone),cb=B?B(px,py):pal(back,tone),sign=s.alternate?(sg>=0?1:-1):1;
   // オーセティック：角がつながったまま回り、すき間が開く
   const th=s.motion==='auxetic'?e*Math.min(turns,s.tile==='square'||s.tile==='rhomb'?Math.PI/4:Math.PI/3):0,sc=s.motion==='auxetic'?(s.tile==='square'||s.tile==='rhomb'?1/(Math.cos(th)+Math.sin(th)):s.tile==='tri'?.5/Math.cos(Math.PI/3-th):.866/Math.cos(Math.PI/6-Math.min(th,Math.PI/6))):1-s.shrink*e;
   let base=mul(move(x+(x-cx)*s.scatter*e*.5,y+(y-cy)*s.scatter*e*.5,s.lift*e*(s.alternate&&s.motion!=='open'?1:1)+(s.enterStyle==='fly'?(1-k)*6:0)),turn(0,0,1,rot+(s.motion==='auxetic'?th*sg:0)+s.twist*Math.PI/180*e*sign));if(s.enterStyle==='flip')base=mul(base,turn(1,0,0,(1-k)*Math.PI));const zoom=sc*(s.enterStyle==='fly'?Math.min(1,k*4):k);
   parts.forEach((p,j)=>{
    let mt=mul(base,scale(Math.max(1e-4,zoom)));const a=turns*(f?P-q*s.spread:e)*(f?TAU/Math.max(.01,turns):1),lag=s.partLag?clamp(e*(1+s.partLag)-j/parts.length*s.partLag):e;
    if(p.pivot[0]||p.pivot[1])mt=mul(mt,move(p.pivot[0],p.pivot[1],0));
    if(s.motion==='rotate'&&s.split==='whole'){const h=s.hinge==='center'?null:Number(s.hinge),poly=TILES[s.tile][1];if(h===null){const t=s.axis*Math.PI/180-rot;mt=mul(mt,turn(Math.cos(t),Math.sin(t),0,a*sign))}else{const v=poly[h%poly.length],w=poly[(h+1)%poly.length],mx=(v[0]+w[0])/2*u,my=(v[1]+w[1])/2*u;mt=mul(mt,mul(move(mx,my,0),mul(turn(w[0]-v[0],w[1]-v[1],0,-a),move(-mx,-my,0))))}}
    else if(s.motion==='rotate'||s.motion==='open'){if(p.axis===null&&s.split==='iris')mt=mul(mt,turn(0,0,1,-turns*lag*.5));else if(p.axis!==null)mt=mul(mt,turn(Math.cos(p.axis),Math.sin(p.axis),0,-turns*lag));else mt=mul(mt,move(0,0,0))}
    if(s.part>0&&parts.length>1){const L=Math.hypot(...p.mid)||1;mt=mul(move(0,0,0),mul(mt,move(p.mid[0]/L*s.part*u*e,p.mid[1]/L*s.part*u*e,0)))}
    const gl=s.neon+s.flash*Math.pow(e,3);put(buf[j][0],i,mt,cf,gl,1);put(buf[j][1],i,mt,cb,s.backGlow,1);
   });
  }
  const items=[];parts.forEach((p,j)=>{p.front.place(buf[j][0]);p.back.place(buf[j][1]);items.push(p.front,p.back)});
  if(s.plate&&m.output!=='depth'){plate??=stage.mesh(prism([[-1,-1],[1,-1],[1,1],[-1,1]],.01));const k=Math.min(1,m.enter*3)*(1-m.exit);put(one,0,mul(move(0,0,-u*(1+s.thick)),scale(hw*1.8,3.6,1)),rgb(s.plateColor).map(v=>v*k*Math.min(1,s.plateGlow)),Math.max(0,s.plateGlow-1)*.3,k);plate.place(one);plate.finish=6;items.unshift(plate)}
  stage.render(items,{view,finish:Number(s.finish),lightYaw:s.lightYaw,lightPitch:s.lightPitch,rough:s.rough,shadow:s.shadow,radius:D*1.12,depthMap:m.output==='depth'});return kit.canvas;
 }};
}
