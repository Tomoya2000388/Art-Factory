// 線と面を描くWebGL2エンジン。絵は「設定・線・時刻」だけで決まり、同じ時刻なら必ず同じ絵になる
import {tracePaths} from './graph.js?v=20261228-2';
export const FPS=30;
export const IN_MODES=['draw','center','fade','flicker','fly','dots'],DIRS=['up','down','right','left','out','in'],ORDERS=[...DIRS,'random','large'];
const FACE_MODES=['fade','rise','wipe','flicker'],MOTIONS=['none','twinkle','eq'],COLOR_BY=['order','random','height','along','across'],OUTPUTS=['normal','line','face','matte','mask'];
// 経路をたどる動き（トレーサー）の時間。拍で数える
export const tracing=s=>s.tracer!=='off';
const beatSec=s=>60/s.bpm;
export function timing(s){
 if(tracing(s)){
  if(s.traceRun==='loop'){const p=s.waveBeats*beatSec(s),total=p*Math.max(1,Math.round(8/s.waveBeats));return {out:total+1,off:total+1,total}}
  const T=s.traceBeats*beatSec(s),out=T+Math.max(0,s.hold);return {out,off:out+s.outTime,total:out+s.outTime+s.gap};
 }
 // 「見せる時間」がマイナスなら、出終わる前から消え始める
 const start=Math.max(s.inTime,s.face>0?s.faceStart+s.faceTime:0),out=Math.max(0,start+s.hold),off=Math.max(start,out+s.outTime);return {out,off,total:Math.max(1/FPS,off+s.gap)}}
export const cycleFrames=s=>Math.max(1,Math.round(timing(s).total*FPS));

const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform vec2 res;uniform float t,total,outAt,outTime,offAt,stagger,seed;uniform vec4 bounds;uniform vec3 pal[6];uniform int palN;
float hash(float n){return fract(sin(mod(n*12.9898+seed*.731,6283.185))*43758.5453);}
vec3 color(float v){float p=clamp(v,0.,1.)*float(palN-1);int i=int(min(floor(p),float(max(palN-2,0))));return mix(pal[i],pal[min(i+1,palN-1)],clamp(p-float(i),0.,1.));}
// 順番key(0-1)の要素が、全体time秒の動きの中でどこまで進んだか
float progress(float now,float time,float key){if(now<0.)return 0.;if(time<=0.)return 1.;float span=mix(1.,.1,stagger);return clamp((now/time-key*(1.-span))/span,0.,1.);}
float ease(float q){return q*q*(3.-2.*q);}
float flicker(float q,float r){if(q<=0.)return 0.;if(q>=1.)return 1.;return step(hash(floor(t*18.)+r*517.),q*.9+.05)*(.35+.65*q);}
float field(vec2 p,int d){vec2 u=clamp((p-bounds.xy)/bounds.zw,0.,1.);if(d==0)return 1.-u.y;if(d==1)return u.y;if(d==2)return u.x;if(d==3)return 1.-u.x;float r=length(p-bounds.xy-bounds.zw*.5)/(length(bounds.zw)*.5);return d==4?r:1.-r;}
uniform int scanDir,scanFree,beatFree,pulseFree;uniform float scanWidth,scanTime; // …Free：キーで速さが変わる時は、回数を整数にそろえない
float scanAt(vec2 p){float n=scanFree==1?total/scanTime:max(1.,round(total/scanTime)),c=fract(t/total*n)*(1.+scanWidth*2.2)-scanWidth*.1,d=c-field(p,scanDir);return d<0.?exp(-d*d*4e3/(1.+scanWidth*20.)):exp(-d/scanWidth*3.)*smoothstep(scanWidth*2.,scanWidth,d);}
`;
const LINE_VS=COMMON+`
layout(location=0) in vec2 corner;layout(location=1) in vec4 seg;layout(location=2) in vec3 info;
uniform sampler2D data;uniform float width,inTime;uniform int inMode,outMode;
out vec2 vP;flat out vec4 vSeg;flat out vec2 vS;flat out vec4 vA,vB;flat out float vIn,vOut;
void main(){
 int id=int(info.z);vA=texelFetch(data,ivec2(id%1024,id/1024*2),0);vB=texelFetch(data,ivec2(id%1024,id/1024*2+1),0);
 vIn=progress(t,inTime,vA.x);vOut=t>=offAt&&offAt<total?1.:t<outAt||outTime<=0.?0.:progress(t-outAt,outTime,vA.x);
 vSeg=seg;vS=info.xy;
 vec2 d=seg.zw-seg.xy;float l=length(d);d=l>0.?d/l:vec2(1,0);vec2 n=vec2(-d.y,d.x);float r=width*.5+1.5;
 vec2 p=mix(seg.xy-d*r,seg.zw+d*r,corner.x)+n*r*corner.y;vP=p;
 float away=max(inMode==4?1.-ease(vIn):0.,outMode==4?vOut*vOut:0.);
 if(away>0.){ // 線ごとに回りながら飛んでくる／散っていく
  float a=hash(vA.y*91.+3.)*6.2832,w=(hash(vA.y*57.+9.)-.5)*5.*away;vec2 q=p-vB.zw;
  p=vB.zw+mat2(cos(w),sin(w),-sin(w),cos(w))*q+vec2(cos(a),sin(a))*(300.+900.*vA.y)*away*away;
 }
 gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0,1);
}`;
const LINE_FS=COMMON+`
in vec2 vP;flat in vec4 vSeg;flat in vec2 vS;flat in vec4 vA,vB;flat in float vIn,vOut;
uniform float width,line,head,headLen,pulse,pulseLen,pulseGap,pulseSpeed,scan;uniform int inMode,outMode,colorBy;out vec4 o;
float shown(int m,float q,float s,float L){
 if(m==0){float e=ease(q)*L;return q>=1.?1.:q<=0.?0.:clamp(e-s,0.,1.);}
 if(m==1){float e=ease(q)*.5*L;return q>=1.?1.:q<=0.?0.:clamp(e-abs(s-L*.5),0.,1.);}
 if(m==2)return q;if(m==3)return flicker(q,vA.y);if(m==4)return smoothstep(0.,.35,q);
 return q>=1.?1.:step(hash(floor(s/14.)+vA.y*331.)+1e-4,q);
}
void main(){
 vec2 d=vSeg.zw-vSeg.xy;float h=clamp(dot(vP-vSeg.xy,d)/max(dot(d,d),1e-6),0.,1.),dist=length(vP-vSeg.xy-d*h);
 float cover=clamp(width*.5+.5-dist,0.,1.)*min(1.,width);if(cover<=0.)discard;
 // vA=(順番, 乱数, 長さ, 閉じているか) vB=(始点の位置, 向き, 重心xy)
 float L=max(vA.z,1.),s=mix(vS.x,vS.y,h);if(vA.w>.5)s=mod(s-vB.x+L,L);if(vB.y<0.)s=L-s;
 float a=shown(inMode,vIn,s,L),z=outMode<2||outMode==5?1.-shown(outMode,vOut,s,L):shown(outMode,1.-vOut,s,L);
 float vis=vOut>0.?a*z:a,hot=0.;
 if(head>0.){
  if(vIn>0.&&vIn<1.&&inMode<2){float e=ease(vIn)*L*(inMode==0?1.:.5)-(inMode==0?s:abs(s-L*.5));if(e>=0.)hot=exp(-e/headLen);}
  if(vOut>0.&&vOut<1.&&outMode<2){float e=(outMode==0?s:abs(s-L*.5))-ease(vOut)*L*(outMode==0?1.:.5);if(e>=0.)hot=max(hot,exp(-e/headLen));}
  hot*=head;
 }
 float run=0.;
 if(pulse>0.){ // 周期の整数回だけ進めるので、継ぎ目なくくり返せる
  float n=max(1.,round(L/pulseGap)),gap=L/n,k=pulseFree==1?pulseSpeed*total/gap:max(1.,round(pulseSpeed*total/gap)),b=fract(k*t/total+vA.y*7.-s/gap)*gap;
  run=pulse*exp(-b/min(pulseLen,gap*.4)*1.6)*(1.-smoothstep(gap*.75,gap,b));
 }
 float light=vis*(line+run+(scan>0.?scan*scanAt(vP):0.))+hot*min(1.,vis);
 float c=colorBy==0?vA.x:colorBy==1?fract(vA.y*13.7):colorBy==2?1.-(vP.y-bounds.y)/bounds.w:colorBy==3?s/L:(vP.x-bounds.x)/bounds.z;
 vec3 rgb=color(c)*light+vec3(.55)*max(0.,light-1.)*light;
 o=vec4(rgb*cover,1);
}`;
// 経路をたどる光。光の先端が道のりdに届いてからの時間で、明るさを決める
const TRACE_VS=COMMON+`
layout(location=0) in vec2 corner;layout(location=1) in vec4 seg;layout(location=2) in vec4 info;uniform float width;
out vec2 vP;flat out vec4 vSeg,vI;
void main(){vSeg=seg;vI=info;vec2 d=seg.zw-seg.xy;float l=length(d);d=l>0.?d/l:vec2(1,0);vec2 n=vec2(-d.y,d.x);float r=width*.5+1.5;vP=mix(seg.xy-d*r,seg.zw+d*r,corner.x)+n*r*corner.y;gl_Position=vec4(vP.x/res.x*2.-1.,1.-vP.y/res.y*2.,0,1);}`;
const TRACE_FS=COMMON+`
in vec2 vP;flat in vec4 vSeg,vI;uniform float width,line,head,headLen,far,speed,beatTime,wave,after,keep,under;uniform int colorBy,step_,loop_,erase;out vec4 o;
void main(){
 vec2 e=vSeg.zw-vSeg.xy;float h=clamp(dot(vP-vSeg.xy,e)/max(dot(e,e),1e-6),0.,1.),dist=length(vP-vSeg.xy-e*h),cover=clamp(width*.5+.5-dist,0.,1.)*min(1.,width);if(cover<=0.)discard;
 float d=mix(vI.x,vI.y,h),now=t;if(step_==1){float b=t/beatTime;now=(floor(b)+smoothstep(0.,.45,fract(b)))*beatTime;}
 float light,hot=0.,out_=t>=offAt&&offAt<=total?1.:t<outAt||outTime<=0.?0.:clamp((t-outAt)/outTime,0.,1.);
 if(vI.w>1.5)light=under*(1.-out_);
 else{
  float age=now-d/speed,front=1.;if(loop_==1)age=mod(age,wave);else front=clamp(age*speed+.5,0.,1.);
  if(front<=0.)discard;age=max(age,0.);
  light=(keep+(1.-keep)*exp(-age/max(after,.01)))*line*front;hot=head*exp(-age*speed/headLen)*front;
  float z=erase==1?smoothstep(0.,.02,d/far*.98+.02-out_):1.-out_;if(out_>0.){light*=z;hot*=z;}
  if(vI.w>.5)light*=.7*step(.45,fract(d/16.)),hot*=.7;
  light+=hot;
 }
 float c=colorBy==1?vI.z:colorBy==2?1.-(vP.y-bounds.y)/bounds.w:colorBy==4?(vP.x-bounds.x)/bounds.z:vI.w>1.5?.5:d/far;
 o=vec4((color(c)*light+vec3(.55)*max(0.,light-1.)*light)*cover,1);
}`;
const FULL_VS=`#version 300 es
layout(location=0) in vec2 corner;out vec2 uv;void main(){vec2 p=vec2(corner.x*2.-1.,corner.y);uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const FACE_FS=COMMON+`
in vec2 uv;uniform sampler2D map,data;uniform float face,faceStart,faceTime,beat,shade,scanFace;uniform int faceMode,motion;out vec4 o;
void main(){
 ivec2 px=ivec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec4 m=texelFetch(map,px,0);int id=int(m.r*255.+.5)+int(m.g*255.+.5)*256;if(id==0)discard;
 vec4 A=texelFetch(data,ivec2(id%1024,id/1024*2),0),B=texelFetch(data,ivec2(id%1024,id/1024*2+1),0);if(A.x<0.)discard;
 vec2 p=vec2(px)+.5,u=(p-B.xy)/B.zw;
 float q=faceStart+faceTime<=0.?1.:progress(t-faceStart,faceTime,A.x),v;
 if(faceMode==0)v=ease(q);else if(faceMode==1)v=q>=1.?1.:smoothstep(0.,.04,ease(q)*1.04-(1.-u.y));else if(faceMode==2)v=q>=1.?1.:smoothstep(0.,.04,ease(q)*1.04-u.x);else v=flicker(q,A.y);
 float z=t>=offAt&&offAt<total?1.:t<outAt||outTime<=0.?0.:progress(t-outAt,outTime,A.x);v*=1.-ease(z);
 float n=beatFree==1?1e4:max(2.,round(total/beat)),k=beatFree==1?t/beat:t/total*n,i=floor(k),f=fract(k);
 if(motion==1){float a=hash(A.y*733.+mod(i,n)*3.1),b=hash(A.y*733.+mod(i+1.,n)*3.1);v*=mix(step(.5,a),step(.5,b),smoothstep(.6,1.,f))*.93+.07;}
 if(motion==2){ // 横の位置ごとに棒の高さを決め、拍に合わせて跳ねさせる
  float col=floor(clamp((A.z-bounds.x)/bounds.z,0.,.999)*14.),top=1.-(A.w-bounds.y)/bounds.w,a=hash(col*17.+mod(i,n)*5.3),b=hash(col*17.+mod(i+1.,n)*5.3);
  float level=mix(a*(1.-.45*f),b,smoothstep(.85,1.,f))*1.05;v*=smoothstep(-.03,.03,level-top)*.95+.05;
 }
 float light=face*v+scanFace*scanAt(p);
 light*=1.-shade*(.75-.75*u.y);
 float c=motion==2?1.-(A.w-bounds.y)/bounds.w:A.x;
 o=vec4(color(c)*light*m.b,1);
}`;
const BLUR_FS=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D tex;uniform vec2 dir;out vec4 o;
void main(){vec3 c=texture(tex,uv).rgb*.227027;c+=(texture(tex,uv+dir*1.3846).rgb+texture(tex,uv-dir*1.3846).rgb)*.316216;c+=(texture(tex,uv+dir*3.2308).rgb+texture(tex,uv-dir*3.2308).rgb)*.07027;o=vec4(c,1);}`;
const FINAL_FS=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 uv;uniform sampler2D scene,b0,b1,b2,b3,map,data,photo;uniform vec2 res;uniform float glow,photoLight;uniform int mode,usePhoto,alphaOut,guard;uniform vec3 back;out vec4 o;
void main(){
 if(mode==4){vec4 m=texelFetch(map,ivec2(gl_FragCoord.x,res.y-gl_FragCoord.y),0);int id=int(m.r*255.+.5)+int(m.g*255.+.5)*256;
  if(id==0||texelFetch(data,ivec2(id%1024,id/1024*2),0).x<0.){o=vec4(0,0,0,1);return;}
  float h=fract(float(id)*.61803),v=mod(float(id),3.)*.2+.6;o=vec4(v*clamp(abs(fract(h+vec3(0,2./3.,1./3.))*6.-3.)-1.,0.,1.)*.85+v*.15,1);return;}
 // にじみは元の明るさを超えた分だけ足す。広い面の色が白く飛ばない
 vec3 c=texture(scene,uv).rgb,b=glow*(texture(b0,uv).rgb*.5+texture(b1,uv).rgb*.4+texture(b2,uv).rgb*.32+texture(b3,uv).rgb*.25);c+=max(vec3(0),b-c);
 float over=max(0.,max(c.r,max(c.g,c.b))-1.);c=min(c+over*.3,1.);if(guard==1)c*=texelFetch(map,ivec2(gl_FragCoord.x,res.y-gl_FragCoord.y),0).a;float a=max(c.r,max(c.g,c.b));
 if(alphaOut==1){o=vec4(a>0.?c/a:vec3(0),a);return;}
 if(mode==3){o=vec4(vec3(a),1);return;}
 vec3 bg=usePhoto==1?texture(photo,vec2(uv.x,1.-uv.y)).rgb*photoLight:back;
 o=vec4(bg*(1.-a)+c,1);
}`;

export function createEngine({canvas,state,keyed:hasKey=()=>false,onLost}){
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true});
 if(!gl)throw Error('このブラウザではWebGL2を利用できません。');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost?.()});
 const half=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');
 function program(vs,fs){
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),name=a.name.replace('[0]','');u[name]=[gl.getUniformLocation(p,a.name),a.type]}
  return {p,u};
 }
 // 型を見てuniformを設定する。シェーダーで使われないものは無視する
 function set(prog,values){
  for(const [k,v] of Object.entries(values)){
   const e=prog.u[k];if(!e)continue;const [l,type]=e;
   if(type===gl.FLOAT)gl.uniform1f(l,v);else if(type===gl.INT||type===gl.SAMPLER_2D)gl.uniform1i(l,v);
   else if(type===gl.FLOAT_VEC2)gl.uniform2fv(l,v);else if(type===gl.FLOAT_VEC3)gl.uniform3fv(l,v);else gl.uniform4fv(l,v);
  }
 }
 const P={line:program(LINE_VS,LINE_FS),trace:program(TRACE_VS,TRACE_FS),face:program(FULL_VS,FACE_FS),blur:program(FULL_VS,BLUR_FS),final:program(FULL_VS,FINAL_FS)};
 const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,-1,1,-1,0,1,1,1]),gl.STATIC_DRAW);
 const segments=gl.createBuffer(),full=gl.createVertexArray(),lines=gl.createVertexArray();
 for(const v of [full,lines]){gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)}
 gl.bindBuffer(gl.ARRAY_BUFFER,segments);
 for(const [i,n,o] of [[1,4,0],[2,3,16]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o);gl.vertexAttribDivisor(i,1)}
 const routes=gl.createBuffer(),tracks=gl.createVertexArray();gl.bindVertexArray(tracks);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,routes);
 for(const [i,o] of [[1,0],[2,16]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,o);gl.vertexAttribDivisor(i,1)}
 function texture(filter){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filter);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t}
 function target(w,h){
  const tex=texture(gl.LINEAR),fb=gl.createFramebuffer();
  gl.texImage2D(gl.TEXTURE_2D,0,half?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,half?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);return {tex,fb,w,h};
 }
 let WIDTH=0,HEIGHT=0,scene=null,bloom=[];
 function resize(w,h){
  if(w===WIDTH&&h===HEIGHT)return;
  for(const t of [scene,...bloom.flat()])if(t){gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fb)}
  WIDTH=canvas.width=w;HEIGHT=canvas.height=h;const make=d=>target(Math.ceil(w/d),Math.ceil(h/d));
  scene=make(1);bloom=[2,4,8,16].map(d=>[make(d),make(d)]);
 }
 resize(canvas.width,canvas.height);
 const mapTex=texture(gl.NEAREST),lineTex=texture(gl.NEAREST),faceTex=texture(gl.NEAREST),photoTex=texture(gl.LINEAR);
 for(const t of [mapTex,photoTex]){gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))}
 let art={paths:[],faces:[]},count=0,bounds=[0,0,WIDTH,HEIGHT],keyed='',route=null,routeKey='';

 function setArt(paths,faces,map,w,h){
  resize(w,h);
  art={paths,faces};keyed=routeKey='';count=0;let x0=WIDTH,y0=HEIGHT,x1=0,y1=0;
  const n=paths.reduce((a,p)=>a+p.pts.length/2-1,0),data=new Float32Array(n*7);let o=0;
  paths.forEach((p,id)=>{
   let s=0,cx=0,cy=0;
   for(let i=0;i<p.pts.length-2;i+=2){
    const [ax,ay,bx,by]=[p.pts[i],p.pts[i+1],p.pts[i+2],p.pts[i+3]],l=Math.hypot(bx-ax,by-ay);
    data.set([ax,ay,bx,by,s,s+l,id],o);o+=7;s+=l;cx+=(ax+bx)/2*l;cy+=(ay+by)/2*l;
    x0=Math.min(x0,ax,bx);x1=Math.max(x1,ax,bx);y0=Math.min(y0,ay,by);y1=Math.max(y1,ay,by);
   }
   p.cx=cx/(s||1);p.cy=cy/(s||1);p.size=s;
  });
  count=n;bounds=n?[x0,y0,Math.max(1,x1-x0),Math.max(1,y1-y0)]:[0,0,WIDTH,HEIGHT];
  gl.bindBuffer(gl.ARRAY_BUFFER,segments);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,mapTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,WIDTH,HEIGHT,0,gl.RGBA,gl.UNSIGNED_BYTE,map);
 }
 const setPhoto=c=>{gl.bindTexture(gl.TEXTURE_2D,photoTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)};
 function rand(i){let h=Math.imul(i+1,374761393)^Math.imul(state.seed|0,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296}
 function field(x,y,o){
  const u=(x-bounds[0])/bounds[2],v=(y-bounds[1])/bounds[3];
  switch(o){case 'up':return 1-v;case 'down':return v;case 'right':return u;case 'left':return 1-u}
  const r=Math.hypot(x-bounds[0]-bounds[2]/2,y-bounds[1]-bounds[3]/2);return o==='in'?-r:r;
 }
 // 順番の値を0-1にそろえる
 function keys(items,value){const v=items.map(value),lo=Math.min(...v),hi=Math.max(...v);return v.map(x=>hi>lo?(x-lo)/(hi-lo):0)}
 const rank=v=>{const r=[];v.map((x,i)=>[x,i]).sort((a,b)=>a[0]-b[0]).forEach(([,i],k)=>r[i]=v.length>1?k/(v.length-1):0);return r};
 function store(tex,n,fill){const h=(Math.floor(n/1024)+1)*2,d=new Float32Array(1024*h*4);fill((id,a,b)=>{const c=id%1024,r=Math.floor(id/1024)*2;d.set(a,(r*1024+c)*4);d.set(b,((r+1)*1024+c)*4)});gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,1024,h,0,gl.RGBA,gl.FLOAT,d)}
 const active=()=>art.faces.map((f,i)=>({...f,id:i+1})).filter(f=>f.use&&!f.off&&f.area*100/(WIDTH*HEIGHT)>=state.faceMin&&f.area*100/(WIDTH*HEIGHT)<=state.faceMax);
 // 経路は、線か設定が変わったときだけ求め直す
 function updateRoute(){
  const s=state,key=[s.tracer,s.snap,s.bridge,s.origin,s.originN,s.branch,s.routes,s.detour,s.pens,s.seed,s.points.map(p=>p.x+','+p.y)].join('|');if(key===routeKey)return route;routeKey=key;keyed='';
  route=tracePaths(art.paths,s,WIDTH,HEIGHT,bounds);gl.bindBuffer(gl.ARRAY_BUFFER,routes);gl.bufferData(gl.ARRAY_BUFFER,route.data,gl.STATIC_DRAW);return route;
 }
 // 面は、光がその面のそばに届いた順に灯す
 function arrival(faces){const best=faces.map(()=>Infinity),d=route.data;for(let i=0;i<d.length;i+=8){if(d[i+7]>1.5)continue;const x=(d[i]+d[i+2])/2,y=(d[i+1]+d[i+3])/2,v=Math.min(d[i+4],d[i+5])/route.length;faces.forEach((f,k)=>{if(v<best[k]&&x>f.x0-14&&x<f.x1+14&&y>f.y0-14&&y<f.y1+14)best[k]=v})}return best.map(v=>Number.isFinite(v)?v:1)}
 function updateKeys(){
  const o=state.order,on=tracing(state),sig=[on,o,state.seed,state.faceMin,state.faceMax].join();if(sig===keyed)return;keyed=sig;
  const by=(items,cx,cy,size)=>o==='random'?rank(items.map((_,i)=>rand(i))):o==='large'?rank(items.map(i=>-size(i))):keys(items,i=>field(cx(i),cy(i),o));
  const dir=o==='random'||o==='large'?'up':o,k=by(art.paths,p=>p.cx,p=>p.cy,p=>p.size);
  store(lineTex,art.paths.length,put=>art.paths.forEach((p,i)=>{
   // 開いた線は順番の早い側から、閉じた線はいちばん早い点から描き始める
   let start=0,flip=1;const q=p.pts,n=q.length;
   if(p.closed){let best=Infinity,s=0;for(let j=0;j<n-2;j+=2){const f=field(q[j],q[j+1],dir);if(f<best-1e-6){best=f;start=s}s+=Math.hypot(q[j+2]-q[j],q[j+3]-q[j+1])}if(rand(i+7e4)<.5)flip=-1}
   else if(field(q[0],q[1],dir)>field(q[n-2],q[n-1],dir)+1e-6)flip=-1;
   put(i,[k[i],rand(i),p.size,p.closed?1:0],[start,flip,p.cx,p.cy]);
  }));
  const faces=active(),fk=on?arrival(faces):by(faces,f=>f.cx,f=>f.cy,f=>f.area);
  store(faceTex,art.faces.length+1,put=>{for(let i=0;i<=art.faces.length;i++)put(i,[-1,0,0,0],[0,0,1,1]);faces.forEach((f,i)=>put(f.id,[fk[i],rand(f.id+4e4),f.cx,f.cy],[f.x0,f.y0,f.x1-f.x0,f.y1-f.y0]))});
 }
 const cache=new Map,rgb=c=>{if(!cache.has(c))cache.set(c,[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255));return cache.get(c)};
 function palette(colors){const a=new Float32Array(18);for(let i=0;i<6;i++)a.set(rgb(colors[Math.min(i,colors.length-1)]),i*3);return a}
 function bind(...tex){tex.forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});gl.activeTexture(gl.TEXTURE0)}
 function pass(to,prog,values){gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.fb:null);gl.viewport(0,0,to?to.w:WIDTH,to?to.h:HEIGHT);gl.useProgram(prog.p);set(prog,values);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}

 function render(frame,alphaOut=0){
  const follow=tracing(state);if(follow)updateRoute();updateKeys();
  // 面の点灯は、線をたどる速さに合わせる
  const T=state.traceBeats*beatSec(state),s=follow?{...state,faceStart:0,faceTime:state.traceRun==='loop'?0:T*1.1,stagger:1,scan:0,scanFace:0}:state,tm=timing(s),total=cycleFrames(s)/FPS,mode=OUTPUTS.indexOf(s.output);
  const shared={res:[WIDTH,HEIGHT],t:Math.min(frame/FPS,total),total,outAt:tm.out,outTime:s.outTime,offAt:s.gap>0||s.outTime>0?tm.off:total+1,stagger:s.stagger,seed:s.seed%1000,bounds,scanDir:DIRS.indexOf(s.scanDir),scanWidth:s.scanWidth,scanTime:s.scanTime,scanFree:hasKey('scanTime')?1:0,beatFree:hasKey('beat')?1:0,pulseFree:hasKey('pulseSpeed')?1:0};
  gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fb);gl.viewport(0,0,WIDTH,HEIGHT);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
  if(s.output!=='line'&&(s.face>0||s.scanFace>0)){
   gl.bindVertexArray(full);bind(mapTex,faceTex);
   pass(scene,P.face,{...shared,map:0,data:1,pal:palette(s.faceColors),palN:s.faceColors.length,face:s.face,faceStart:s.faceStart,faceTime:s.faceTime,beat:s.beat,shade:s.shade,scanFace:s.scanFace,faceMode:FACE_MODES.indexOf(s.faceMode),motion:MOTIONS.indexOf(s.faceMotion)});
  }
  if(s.output!=='face'&&follow){
   gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fb);gl.bindVertexArray(tracks);gl.useProgram(P.trace.p);const loop=s.traceRun==='loop',rounds=Math.max(1,Math.round(8/s.waveBeats));
   set(P.trace,{...shared,pal:palette(s.colors),palN:s.colors.length,width:s.width,line:s.line,head:s.head,headLen:s.headLen,far:route.length,speed:route.length/T,beatTime:loop?total/Math.max(1,Math.round(rounds*s.waveBeats)):beatSec(s),wave:total/rounds,after:s.after,keep:loop?0:s.keep,under:s.under,colorBy:COLOR_BY.indexOf(s.colorBy),step_:s.traceStep==='beat'?1:0,loop_:loop?1:0,erase:s.outMode==='draw'?1:0});
   if(route.count){gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,route.count);gl.disable(gl.BLEND)}
  }else if(s.output!=='face'&&count){
   gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fb);gl.bindVertexArray(lines);bind(lineTex);gl.useProgram(P.line.p);
   set(P.line,{...shared,data:0,pal:palette(s.colors),palN:s.colors.length,inTime:s.inTime,inMode:IN_MODES.indexOf(s.inMode),outMode:IN_MODES.indexOf(s.outMode),width:s.width,line:s.line,head:s.head,headLen:s.headLen,pulse:s.pulse,pulseLen:s.pulseLen,pulseGap:s.pulseGap,pulseSpeed:s.pulseSpeed,scan:s.scan,colorBy:COLOR_BY.indexOf(s.colorBy)});
   // 重なりや継ぎ目が明るくならないよう、足さずに明るい方を採る
   gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);gl.disable(gl.BLEND);
  }
  gl.bindVertexArray(full);
  if(s.glow>0){let src=scene;for(const [a,b] of bloom){bind(src.tex);pass(a,P.blur,{tex:0,dir:[1/src.w,0]});bind(a.tex);pass(b,P.blur,{tex:0,dir:[0,1/a.h]});bind(b.tex);pass(a,P.blur,{tex:0,dir:[1.6/a.w,0]});bind(a.tex);pass(b,P.blur,{tex:0,dir:[0,1.6/a.h]});src=b}}
  bind(scene.tex,...bloom.map(b=>b[1].tex),mapTex,faceTex,photoTex);
  pass(null,P.final,{res:[WIDTH,HEIGHT],guard:s.guard==='on'&&!s.face&&!s.scanFace?1:0,scene:0,b0:1,b1:2,b2:3,b3:4,map:5,data:6,photo:7,glow:s.glow,photoLight:s.photoLight,mode,usePhoto:s.backMode==='image'?1:0,alphaOut,back:rgb(s.background)});
 }
 function transparentImage(frame){
  render(frame,1);const raw=new Uint8Array(WIDTH*HEIGHT*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,WIDTH,HEIGHT,gl.RGBA,gl.UNSIGNED_BYTE,raw);render(frame);
  const out=new Uint8ClampedArray(raw.length),row=WIDTH*4;for(let y=0;y<HEIGHT;y++)out.set(raw.subarray(y*row,(y+1)*row),(HEIGHT-1-y)*row);return new ImageData(out,WIDTH,HEIGHT);
 }
 return {render,setArt,setPhoto,transparentImage,activeFaces:active,route:()=>tracing(state)&&art.paths.length?updateRoute():null};
}
