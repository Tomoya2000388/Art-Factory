// 流体のエンジン（WebGL2）。液体は粒子と格子を行き来するFLIP法、煙・インク・炎は格子だけで計算する
// 1コマごとの時間は固定。最初のコマから順に計算するので、同じ設定なら毎回同じ映像になる
import {orderKeys,rnd} from './building.js?v=20261228-1';
import * as S from './shaders.js?v=20261228-1';
export const FPS=30,CELLS={fast:42000,normal:95000,fine:190000};
export const LOOKS={water:0,lava:1,paint:2,fire:3,glow:4,smoke:5};
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),PPC=4,COLS=1024,TAU=Math.PI*2;

export function createEngine({canvas,onLost}){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL2を使えません。');if(!gl.getExtension('EXT_color_buffer_float'))throw Error('このパソコン・スマートフォンでは、流体の計算に必要な機能を使えません。');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost?.()});
 const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=(fs,vs=S.QUAD)=>{
  const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,vs));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const u={};let unit=0;for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i),name=a.name.replace('[0]','');u[name]={at:gl.getUniformLocation(p,a.name),type:a.type,unit:a.type===gl.SAMPLER_2D?unit++:0}}return {p,u};
 };
 const P={};for(const [k,fs,vs] of [['advect',S.ADVECT],['dye',S.DYE],['diverge',S.DIVERGE],['pressure',S.PRESSURE],['project',S.PROJECT],['p2g',S.P2G_FS,S.P2G_VS],['normalize',S.NORMALIZE],['force',S.FORCE],['spread',S.SPREAD],['move',S.MOVE],['drift',S.DRIFT],['dot',S.DOT_FS,S.DOT_VS],['fade',S.FADE],['splat',S.SPLAT_FS,S.SPLAT_VS],['blur',S.BLUR],['glow',S.GLOW],['shade',S.SHADE],['final',S.FINAL]])P[k]=program(fs,vs);
 gl.bindVertexArray(gl.createVertexArray());gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);

 // ---------- テクスチャと描き先 ----------
 const texture=(w,h,format,linear,data=null)=>{
  const t=gl.createTexture(),f=linear?gl.LINEAR:gl.NEAREST,[layout,type]={[gl.RGBA32F]:[gl.RGBA,gl.FLOAT],[gl.RGBA16F]:[gl.RGBA,gl.HALF_FLOAT],[gl.R32F]:[gl.RED,gl.FLOAT],[gl.RG16F]:[gl.RG,gl.FLOAT],[gl.RGBA8]:[gl.RGBA,gl.UNSIGNED_BYTE]}[format];
  gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,layout,type,data);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t;
 };
 const target=(w,h,...formats)=>{
  const t=formats.map(([f,l])=>texture(w,h,f,l)),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);t.forEach((x,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,x,0));gl.drawBuffers(t.map((_,i)=>gl.COLOR_ATTACHMENT0+i));
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('流体の計算用の画像を用意できませんでした。');gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return {w,h,f,t,a:t[0],b:t[1]};
 };
 const free=o=>{if(!o)return;for(const x of Array.isArray(o)?o:[o]){x.t.forEach(t=>gl.deleteTexture(t));gl.deleteFramebuffer(x.f)}};
 const clear=(o,v=0)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,o.f);gl.clearColor(v,v,v,v);gl.clear(gl.COLOR_BUFFER_BIT)};
 function use(name,set){
  const {p,u}=P[name];gl.useProgram(p);
  for(const [k,v] of Object.entries(set)){
   const q=u[k];if(!q)continue;
   switch(q.type){case gl.SAMPLER_2D:gl.activeTexture(gl.TEXTURE0+q.unit);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(q.at,q.unit);break;case gl.FLOAT:gl.uniform1f(q.at,v);break;case gl.INT:case gl.BOOL:gl.uniform1i(q.at,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(q.at,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(q.at,v);break;default:gl.uniform4fv(q.at,v)}
  }
 }
 const to=o=>{gl.bindFramebuffer(gl.FRAMEBUFFER,o?o.f:null);gl.viewport(0,0,o?o.w:canvas.width,o?o.h:canvas.height)};
 const pass=(name,out,set)=>{to(out);use(name,set);gl.drawArrays(gl.TRIANGLES,0,3)};
 const points=(name,out,set,n,mode=gl.POINTS)=>{to(out);use(name,set);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(mode,0,n);gl.disable(gl.BLEND)};

 // ---------- 建物を格子に写す ----------
 let b=null,photo=null,mask=null,G=null,grid=null,sim=null,frameBuf=null,made='',maskKey='',simFrame=-1,startKey='',srcKey='',emit=null,cursor=0,outKey='',buffers='',behind=false;
 function setMedia(_,src,w,h){if(photo)gl.deleteTexture(photo.t);const t=texture(1,1,gl.RGBA8,true,new Uint8Array([0,0,0,255]));if(src){gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src)}photo={t,w,h}}
 setMedia('tex',null,1,1);
 function setBuilding(next){b=next;made='';maskKey='';canvas.width=b.W;canvas.height=b.H}
 const piers=()=>b.cells('pier').filter(c=>c.kind==='柱');
 // 避ける所（絵の画素ごと）。窓・柱・窓以外から選ぶ
 function blockMask(kind){
  const {W,H,masks:{black,outside}}=b,m=new Uint8Array(W*H);if(kind==='windows'||kind==='inside')m.set(black);
  else if(kind==='piers')for(const c of piers())for(let y=c.y0;y<c.y1;y++)m.fill(255,y*W+c.x0,y*W+c.x1);
  for(let i=0;i<m.length;i++)if(outside[i]>127)m[i]=kind==='inside'?m[i]:0;return m;
 }
 function makeMask(kind){const {W,H,masks:{outside}}=b,m=blockMask(kind),d=new Uint8Array(W*H*4);for(let i=0;i<m.length;i++){d[i*4]=outside[i];d[i*4+1]=m[i]}if(mask)gl.deleteTexture(mask);mask=texture(W,H,gl.RGBA8,true,d);return m}
 // 2乗距離の変換（1行ぶん）
 function edt(f,n,d,v,z){let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=1;q<n;q++){let s;do{const r=v[k];s=(f[q]+q*q-f[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=1e20}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;d[q]=(q-v[k])**2+f[v[k]]}}
 function distance(on,w,h){const g=new Float64Array(w*h),n=Math.max(w,h),f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);for(let i=0;i<w*h;i++)g[i]=on[i]?0:1e10;for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=g[y*w+x];edt(f,h,d,v,z);for(let y=0;y<h;y++)g[y*w+x]=d[y]}for(let y=0;y<h;y++){for(let x=0;x<w;x++)f[x]=g[y*w+x];edt(f,w,d,v,z);for(let x=0;x<w;x++)g[y*w+x]=d[x]}return g}
 function build(s){
  const {W,H,masks:{outside}}=b,cell=Math.sqrt(W*H/CELLS[s.quality]),gx=Math.round(W/cell),gy=Math.round(H/cell),fx=gx*2,fy=gy*2,m=makeMask(s.block);maskKey=s.block;
  // 半分の大きさの升目で、壁・開いた所・流れる所に分ける
  const solid=new Uint8Array(fx*fy),open=new Uint8Array(fx*fy),out=new Uint8Array(fx*fy);
  for(let y=0;y<fy;y++)for(let x=0;x<fx;x++){
   let a=0,c=0,n=0;const X0=Math.floor(x*W/fx),X1=Math.max(X0+1,Math.floor((x+1)*W/fx)),Y0=Math.floor(y*H/fy),Y1=Math.max(Y0+1,Math.floor((y+1)*H/fy));for(let Y=Y0;Y<Y1;Y++)for(let X=X0;X<X1;X++){const i=Y*W+X;a+=outside[i]>127?1:0;c+=m[i]>127?1:0;n++}
   const i=y*fx+x;out[i]=a*2>n?1:0;solid[i]=!out[i]&&(s.block==='inside'?c*2<=n:c*2>n)?1:0;
  }
  for(let x=0;x<fx;x++){ // 建物の外。列ごとに、上・下・横のどこにあるかを見て、開けるか閉じるかを決める
   let a=0,z=fy-1;while(a<fy&&out[a*fx+x])a++;while(z>=0&&out[z*fx+x])z--;
   for(let y=0;y<fy;y++){const i=y*fx+x;if(!out[i])continue;const o=s.sides==='through'?1:a===fy?0:y<a?s.top==='open':y>z?s.floor==='open':0;if(o){if(s.sides!=='through')open[i]=1}else solid[i]=1}
  }
  const near=distance(solid,fx,fy),inner=distance(solid.map(v=>1-v),fx,fy),sides=s.sides==='through';
  G={x:gx,y:gy,cell:H/gy,w0:b.wall.x0*gx/W,w1:b.wall.x1*gx/W,h0:b.wall.y0*gy/H,h1:b.wall.y1*gy/H};
  const sd=new Float32Array(fx*fy),kind=new Uint8Array(gx*gy);
  for(let y=0;y<fy;y++)for(let x=0;x<fx;x++){const i=y*fx+x;let d=(solid[i]?-(Math.sqrt(inner[i])-.5):Math.sqrt(near[i])-.5)/2;if(s.floor!=='open')d=Math.min(d,(fy-y-.5)/2);if(!sides&&s.block!=='inside')d=Math.min(d,(x+.5)/2,(fx-x-.5)/2);sd[i]=Math.max(-20,Math.min(20,d))}
  for(let y=0;y<gy;y++)for(let x=0;x<gx;x++){
   let q=0,o=0;for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){const k=(y*2+j)*fx+x*2+i;q+=solid[k];o+=open[k]}
   let k=q>1?1:o>1?2:0;if(k!==1&&((y===0&&s.top==='open')||(y===gy-1&&s.floor==='open')||(sides&&(x===0||x===gx-1))))k=2;kind[y*gx+x]=k;
  }
  free(grid?.all);if(grid){gl.deleteTexture(grid.solid);gl.deleteTexture(grid.src);gl.deleteTexture(grid.col);gl.deleteTexture(grid.list)}
  const F=[gl.RGBA16F,true],R=[gl.R32F,false],v=()=>target(gx,gy,F),liquid=s.solver==='liquid',dk=s.quality==='fine'?2:2.6,dw=Math.min(2560,Math.round(gx*dk)),dh=Math.round(dw*gy/gx),rows=Math.ceil((liquid?Math.min(1.5e6,gx*gy*PPC*1.05):s.dots==='on'?70000:COLS)/COLS),part=()=>target(COLS,rows,[gl.RGBA32F,false],[gl.RGBA16F,false]);
  const old=target(gx,gy,F),press=[target(gx,gy,R),target(gx,gy,R),target(gx,gy,R)],div=target(gx,gy,R),vs=[v(),v()],sum=target(gx,gy,F,F),parts=[part(),part()],fw=Math.min(2560,gx*3),fh=Math.round(fw*gy/gx),field=liquid?[target(fw,fh,F,F),target(fw,fh,F,F)]:[target(dw,dh,F),target(dw,dh,F)],trail=[target(...(s.dots==='on'&&!liquid?[Math.min(1920,W),Math.round(Math.min(1920,W)*H/W)]:[4,4]),F),target(...(s.dots==='on'&&!liquid?[Math.min(1920,W),Math.round(Math.min(1920,W)*H/W)]:[4,4]),F)];
  grid={kind,sd,fx,fy,liquid,solid:texture(fx,fy,gl.RG16F,true),src:texture(gx,gy,gl.RGBA32F,false),col:texture(gx,gy,gl.RGBA8,true),list:null,old,press,div,vs,sum,parts,field,trail,total:COLS*rows,all:[old,...press,div,...vs,sum,...parts,...field,...trail]};
  outKey='';outlets(s);simFrame=-1;srcKey='';
 }
 function outlets(s){
  const key=JSON.stringify(s.outs);if(key===outKey)return;outKey=key;const {fx,fy,kind,sd}=grid,d=new Float32Array(fx*fy*2);
  for(let y=0;y<fy;y++)for(let x=0;x<fx;x++){const i=y*fx+x,cx=x>>1,cy=y>>1;let k=kind[cy*G.x+cx];if(k===0)for(const o of s.outs)if(Math.hypot(cx+.5-o.x*G.x,cy+.5-o.y*G.y)<o.r*G.y)k=3;d[i*2]=sd[i];d[i*2+1]=k}
  gl.bindTexture(gl.TEXTURE_2D,grid.solid);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,fx,fy,gl.RG,gl.FLOAT,d);
 }
 // ---------- 流入 ----------
 const free0=(x,y)=>x>=0&&y>=0&&x<G.x&&y<G.y&&grid.kind[(y|0)*G.x+(x|0)]===0;
 // それぞれの流入口：{cells:[[x,y]],v:[vx,vy],key:色と順番(0〜1),width}
 function inlets(s){
  const list=[],hc=G.h1-G.h0,wc=G.w1-G.w0,v0=s.speed*hc,thick=s.solver==='gas'?Math.max(2,Math.round(G.y/70)):2,down=Math.cos(s.gravDir*Math.PI/180)>=0;
  const strip=(n,len,at,dir,cellOf)=>{for(let k=0;k<n;k++){const c=[],w=len*s.inWidth/n,mid=len*Math.min(1-s.inWidth/2,Math.max(s.inWidth/2,s.inPos))-len*s.inWidth/2+w*(k+.5),half=w/2*(n>1?s.inFill:1);for(let q=Math.round(mid-half);q<Math.round(mid+half);q++)c.push(...cellOf(q));if(c.length)list.push({cells:c,v:dir,key:n>1?k/(n-1):.5,at:mid/len,width:c.length/thick})}};
  const inward=(x,y,dx,dy)=>{let i=0;while(i<G.y&&!free0(x,y)){x+=dx;y+=dy;i++;if(x<0||y<0||x>=G.x||y>=G.y)return []}const o=[];for(let k=0;k<thick;k++)if(free0(x+dx*(k+1),y+dy*(k+1)))o.push([x+dx*(k+1)+.5,y+dy*(k+1)+.5]);return o};
  const X=q=>Math.floor(G.w0+q),Y=q=>Math.floor(G.h0+q);
  if(s.inlet==='top')strip(s.inCount,wc,0,[0,v0],q=>inward(X(q),0,0,1));else if(s.inlet==='bottom')strip(s.inCount,wc,0,[0,-v0],q=>inward(X(q),G.y-1,0,-1));
  else if(s.inlet==='left')strip(s.inCount,hc,0,[v0,0],q=>inward(0,Y(q),1,0));else if(s.inlet==='right')strip(s.inCount,hc,0,[-v0,0],q=>inward(G.x-1,Y(q),-1,0));
  else if(s.inlet==='windows'){
   const keys=orderKeys(b.windows,s.order,b.wall,s.seed),inside=s.block==='inside';
   b.windows.forEach((r,i)=>{
    const x0=r.x0*G.x/b.W,x1=r.x1*G.x/b.W,y0=r.y0*G.y/b.H,y1=r.y1*G.y/b.H,m=(x1-x0)*(1-s.inFill)/2,c=[],edge=inside===down?-1:1,start=edge<0?y0:y1,step=down?1:-1;
    for(let x=Math.round(x0+m);x<Math.max(Math.round(x0+m)+1,x1-m);x++)for(let k=0,n=0;k<14&&n<thick;k++){const y=Math.round(start)+step*k-(step<0?1:0);if(free0(x,y)&&(s.block!=='none'||k>=0)){c.push([x+.5,y+.5]);n++}}
    if(c.length)list.push({cells:c,v:[0,v0*step],key:keys[i],at:keys[i],width:c.length/thick});
   });
  }
  s.points.forEach((p,i)=>{const r=Math.max(1,p.r*G.y),cx=p.x*G.x,cy=p.y*G.y,c=[];for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++)if(Math.hypot(x+.5-cx,y+.5-cy)<=r&&free0(x,y))c.push([x+.5,y+.5]);if(c.length)list.push({cells:c,v:[Math.cos(p.a)*v0,Math.sin(p.a)*v0],key:s.points.length>1?i/(s.points.length-1):.5,at:0,width:Math.min(c.length,r*2)})});
  return list;
 }
 const blend=(cols,t)=>{const p=Math.min(1,Math.max(0,t))*(cols.length-1),i=Math.min(Math.floor(p),Math.max(0,cols.length-2)),f=p-i,q=cols[Math.min(i+1,cols.length-1)];return cols[i].map((v,k)=>v+(q[k]-v)*f)};
 function sources(s,t){
  const real=t,on=(s.stop>=s.length||real<s.stop+s.pre)&&(s.pulse!=='beat'||(real*s.bpm/60)%1<.5);
  const base=JSON.stringify([s.inlet,s.inCount,s.inWidth,s.inPos,s.inFill,s.speed,s.order,s.seed,s.points,s.colors,s.gravDir>90&&s.gravDir<270]);if(emit?.base!==base||srcKey===''){emit={base,all:inlets(s)}}
  const live=emit.all.filter(e=>on&&real>=e.at*s.stagger),key=base+live.map(e=>e.at.toFixed(3)).join();if(key===srcKey)return;srcKey=key;const cols=s.colors.map(hex);
  if(grid.liquid){
   const c=live.flatMap(e=>e.cells.map(p=>[p,e]));emit.count=c.length;emit.width=live.reduce((a,e)=>a+e.width,0);
   const h=Math.max(1,Math.ceil(c.length/256))*2,d=new Float32Array(256*h*4);c.forEach(([p,e],n)=>{const i=((n>>8)*2*256+n%256)*4;d.set([p[0],p[1],e.v[0],e.v[1]],i);d.set([e.key,1,0,0],i+1024)});if(grid.list)gl.deleteTexture(grid.list);grid.list=texture(256,h,gl.RGBA32F,false,d);
  }else{
   const d=new Float32Array(G.x*G.y*4),q=new Uint8Array(G.x*G.y*4);for(let i=0;i<G.x*G.y;i++)q[i*4+3]=255;for(const e of live){const c=blend(cols,e.key).map(v=>v*255);for(const [x,y] of e.cells){const i=((y|0)*G.x+(x|0))*4;d.set([1,e.v[0],e.v[1],0],i);for(let j=-1;j<2;j++)for(let k=-1;k<2;k++)q.set(c,Math.min(G.x*G.y-1,Math.max(0,((y|0)+j)*G.x+(x|0)+k))*4)}}
   gl.bindTexture(gl.TEXTURE_2D,grid.src);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,G.x,G.y,gl.RGBA,gl.FLOAT,d);gl.bindTexture(gl.TEXTURE_2D,grid.col);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,G.x,G.y,gl.RGBA,gl.UNSIGNED_BYTE,q);
  }
 }
 // ---------- 最初の状態 ----------
 function reset(s){
  simFrame=0;cursor=0;srcKey='';for(const o of [...grid.vs,...grid.press,...grid.trail,grid.old,grid.sum,...(grid.liquid?[]:grid.field)])clear(o);
  const n=grid.total,pos=new Float32Array(n*4).fill(-1),aux=new Float32Array(n*4),cols=s.colors.map(hex);let k=0;
  if(grid.liquid&&s.start!=='empty'){
   const {sd,fx,fy}=grid,h=G.h1-G.h0,w=G.w1-G.w0,q=Math.sqrt(PPC),lim=s.level;
   for(let y=0;y<G.y*q&&k<n;y++)for(let x=0;x<G.x*q&&k<n;x++){
    const X=(x+.5+(rnd(k*2+1,7)-.5)*.8)/q,Y=(y+.5+(rnd(k*2+2,7)-.5)*.8)/q,u=(X-G.w0)/w,v=(Y-G.h0)/h;if(v<0||v>1||u<0||u>1)continue;
    if(!(s.start==='pool'?v>1-lim:s.start==='top'?v<lim:s.start==='left'?u<lim:Math.abs(u-.5)<lim/2&&v<.75))continue;
    if(sd[Math.min(fy-1,Y*2|0)*fx+Math.min(fx-1,X*2|0)]<.35||grid.kind[(Y|0)*G.x+(X|0)]!==0)continue;pos.set([X,Y,0,0],k*4);aux.set([...blend(cols,u),0],k*4);k++;
   }
  }
  for(const o of grid.parts){gl.bindTexture(gl.TEXTURE_2D,o.a);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,o.w,o.h,gl.RGBA,gl.FLOAT,pos);gl.bindTexture(gl.TEXTURE_2D,o.b);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,o.w,o.h,gl.RGBA,gl.FLOAT,aux)}
  cursor=k;
 }
 // ---------- 1コマ進める ----------
 const swap=a=>a.reverse();
 function solve(common,times,liquid){
  const {press,div}=grid;let w=1;const r2=.9955**2;
  for(let i=0;i<times;i++){w=i===0?1:i===1?1/(1-r2/2):1/(1-r2*w/4);pass('pressure',press[2],{...common,uP:press[0].a,uPrev:i?press[1].a:press[0].a,uD:div.a,uW:w,uLiquid:liquid});press.unshift(press.pop())}
 }
 function step(s){
  const t0=simFrame/FPS,liquid=grid.liquid,sub=liquid?Math.max(2,Math.min(6,Math.ceil(3*s.rate))):Math.max(1,Math.ceil(s.rate*(s.speed>1.2?2:1))),dt=s.rate/FPS/sub,hc=G.h1-G.h0;sources(s,t0);
  for(let i=0;i<sub;i++){
   const t=t0*s.rate+i*dt,rock=s.rock*Math.sin(t/s.rockSec*TAU),a=(s.gravDir+rock)*Math.PI/180,g=s.gravity*hc*(liquid?.65:.35),common={uG:[G.x,G.y],uSolid:grid.solid,uCell:grid.sum.b,uDt:dt,uT:t+s.seed%1000,uGrav:[Math.sin(a)*g,Math.cos(a)*g],uWind:[s.wind*hc*.4,0],uTurb:s.turb*hc*(liquid?.5:1.1),uScale:1/(G.y*(.03+.22*s.eddy))};
   const kill=[.3,.3,G.x-.3,G.y-.3];
   if(liquid){
    const {parts,vs,old,sum}=grid;clear(sum);points('p2g',sum,{uPos:parts[0].a,uAux:parts[0].b,uCols:COLS,uG:common.uG},grid.total);
    pass('normalize',old,{uV:sum.a});pass('force',vs[1],{...common,uV:old.a,uVisc:Math.min(1,s.visc*2)});swap(vs);
    for(let k=0,n=Math.round(s.visc*24);k<n;k++){pass('force',vs[1],{...common,uV:vs[0].a,uVisc:1,uGrav:[0,0],uWind:[0,0],uTurb:0});swap(vs)}
    pass('diverge',grid.div,{...common,uV:vs[0].a,uLiquid:true,uRest:PPC,uPack:3/PPC/(dt*FPS)*.35});solve(common,46,true);
    pass('project',vs[1],{...common,uV:vs[0].a,uP:grid.press[0].a,uLiquid:true});swap(vs);for(let k=0;k<4;k++){pass('spread',vs[1],{...common,uV:vs[0].a});swap(vs)}
    const fresh=emit.count?Math.min(grid.total>>3,Math.max(1,Math.round(emit.width*s.speed*hc*PPC*s.amount*dt+rnd(simFrame*7+i,s.seed)-.5))):0;
    const c=s.colors.map(hex).flat();pass('move',parts[1],{...common,uV:vs[0].a,uOld:old.a,uPos:parts[0].a,uAux:parts[0].b,uList:grid.list,uCols:COLS,uFlip:s.visc>.02?Math.max(0,.97-s.visc*2):.985,uSeed:s.seed%997,uSlip:1-s.visc*.5,uSpeed:s.speed*hc,uJit:s.spread,uFrom:cursor%grid.total,uNew:fresh,uTotal:grid.total,uListN:emit.count,uOuts:s.outs.length,uOut:s.outs.length?s.outs.flatMap(o=>[o.x*G.x,o.y*G.y,o.r*G.y]):[0,0,0],uKill:kill,uCol:c,uColN:s.colors.length});swap(parts);cursor+=fresh;
   }else{
    const {vs,field}=grid;pass('advect',vs[1],{...common,uV:vs[0].a,uDye:field[0].a,uSrc:grid.src,uDrag:s.drag,uCurl:s.curl*1.6});swap(vs);
    pass('diverge',grid.div,{...common,uV:vs[0].a,uLiquid:false,uRest:1,uPack:0});solve(common,40,false);pass('project',vs[1],{...common,uV:vs[0].a,uP:grid.press[0].a,uLiquid:false});swap(vs);
    pass('dye',field[1],{...common,uV:vs[0].a,uDye:field[0].a,uSrc:grid.src,uCol:grid.col,uFade:s.fade,uSharp:1,uGain:s.amount*14});swap(field);
    if(s.dots==='on'){pass('drift',grid.parts[1],{...common,uV:vs[0].a,uPos:grid.parts[0].a,uAux:grid.parts[0].b,uCols:COLS,uSeed:s.seed%997,uLife:s.dotLife,uKill:kill});swap(grid.parts)}
   }
  }
  if(!liquid&&s.dots==='on'){
   const {trail,parts}=grid;pass('fade',trail[1],{uA:trail[0].a,uK:Math.pow(.02,1/FPS/Math.max(.03,s.dotTail))});swap(trail);
   points('dot',trail[0],{uPos:parts[0].a,uAux:parts[0].b,uCols:COLS,uG:[G.x,G.y],uLife:s.dotLife,uK:hc*.12,uEvery:1,uCol:s.colors.map(hex).flat(),uColN:s.colors.length},Math.round(grid.total*s.dotCount)*2,gl.LINES);
  }
  simFrame++;
 }
 // ---------- 表示 ----------
 function draw(s,output,out,alpha){
  const {W,H}=b,liquid=grid.liquid,key=W+'x'+H,q=Math.min(1,960/W),bw=Math.round(W*q),bh=Math.round(H*q),cw=bw>>2,ch=bh>>2,F=[gl.RGBA16F,true];
  if(buffers!==key){free(frameBuf);frameBuf=[target(W,H,F,F),target(bw,bh,F),target(bw,bh,F),target(cw,ch,F),target(cw,ch,F)];buffers=key}
  const [full,g1,g2,h1,h2]=frameBuf,f=grid.field;
  if(liquid){
   const px=f[0].w/G.x,R=px*1.25*s.blob;clear(f[0]);points('splat',f[0],{uPos:grid.parts[0].a,uAux:grid.parts[0].b,uCols:COLS,uG:[G.x,G.y],uSize:R*2,uSpeed:(G.h1-G.h0)*1.1},grid.total);
   pass('blur',f[1],{uA:f[0].a,uB:f[0].b,uStep:[s.blob/f[0].w,0]});pass('blur',f[0],{uA:f[1].a,uB:f[1].b,uStep:[0,s.blob/f[0].h]});f.rest=PPC/px/px*Math.PI*R*R/3;
  }
  const m=photo.w>1?Math.max(W/photo.w,H/photo.h):1,fit=[(W-photo.w*m)/2,(H-photo.h*m)/2,photo.w*m,photo.h*m],cols=s.colors.map(hex).flat(),guard=s.block==='none'?0:s.block==='inside'?2:1,backOn=s.backdrop==='photo'&&photo.w>1&&!alpha;
  pass('shade',full,{uG:[G.x,G.y],uSolid:grid.solid,uV:grid.vs[0].a,uField:f[0].a,uTint:liquid?f[0].b:f[0].a,uDots:grid.trail[0].a,uPhoto:photo.t,uMask:mask,uRes:[W,H],uFit:fit,uCol:cols,uColN:s.colors.length,uFoamCol:hex(s.foamColor),uLook:LOOKS[s.skin],uBy:{amount:0,speed:1,age:2,source:3}[s.colorBy],uGuard:guard,uLiquid:liquid,uT:simFrame/FPS*s.rate,uRest:liquid?f.rest:1,uShine:s.shine,uFoam:s.foam,uDeep:s.deep,uSoft:s.dense,uOpaque:s.backdrop==='photo'?0:1,uDotGain:s.dots==='on'&&!liquid?s.dotLight:0,uWaveK:s.ripple,uHeat:s.heat,uSeed:s.seed%97,uBackOn:backOn,uBackLight:s.backLight});
  pass('glow',g1,{uA:full.b,uStep:[1.5/bw,0]});pass('glow',g2,{uA:g1.a,uStep:[0,1.5/bh]});pass('glow',h1,{uA:g2.a,uStep:[1.6/cw,0]});pass('glow',h2,{uA:h1.a,uStep:[0,1.6/ch]});
  pass('final',out,{uA:full.a,uG1:g2.a,uG2:h2.a,uMask:mask,uPhoto:photo.t,uVel:grid.vs[0].a,uBloom:s.glow,uBackLight:s.backLight,uSpeed:(G.h1-G.h0)*1.2,uFit:fit,uRes:[W,H],uBack:hex(s.back),uWin:hex(s.blockColor),uBackOn:backOn,uMode:output==='matte'?1:output==='flow'?2:0,uGuard:guard,uAlpha:alpha?1:0});
 }
 // コマ番号に合わせて計算を進める。前に戻るときは最初からやり直す
 function advance(frame,s,most=Infinity){
  if(!b)return false;const shape=[s.solver,s.quality,s.block,s.sides,s.top,s.floor,s.solver==='gas'?s.dots:''].join();if(shape!==made){build(s);made=shape}
  outlets(s);const want=frame+Math.round(s.pre*FPS),{output,...rest}=s,key=JSON.stringify(rest);
  if(simFrame<0||simFrame>want+1||(frame===0&&key!==startKey)){reset(s);startKey=key}
  for(let n=0;simFrame<want+1&&n<most;n++)step(s);behind=simFrame<want+1;return true;
 }
 // mostは1回に進めるコマ数の上限。再生中は、流しておく時間も少しずつ早送りで見せて画面を止めない
 function render(frame,s,output='normal',most=Infinity){if(advance(frame,s,most))draw(s,output,null,false)}
 function transparentImage(frame,s){
  advance(frame,s);const {W,H}=b,o=target(W,H,[gl.RGBA8,false]);draw(s,'normal',o,true);const d=new Uint8Array(W*H*4);gl.bindFramebuffer(gl.FRAMEBUFFER,o.f);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,d);free(o);
  const img=new ImageData(W,H);for(let y=0;y<H;y++)img.data.set(d.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);return img;
 }
 return {render,setBuilding,setMedia,transparentImage,get behind(){return behind}};
}
