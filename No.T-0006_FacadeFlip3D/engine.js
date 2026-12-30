// 3D描画エンジン（WebGL2）。面の頂点はCPUで動かし、影・光・にじみ・切り抜きをGPUで付ける。
// 視点は壁の正面 z=-D。z=0 の面は、視点をどこに動かしても必ず元の画素の位置に写る
import {apply} from './rigid.js?v=20261228-5';
import {evaluate} from './transitions.js?v=20261231-11';
// 視点［x, y, 壁からの距離］。After Effectsのカメラと画素単位でそろうよう整数にする
export const viewOf=(S,W,H)=>[S.eyeX*W,S.eyeY*H,S.persp*W].map(Math.round);
export const OUTPUTS=['normal','shade','light','matteB','matteA'];
const STRIDE=22,LIGHT=(v=>{const l=Math.hypot(...v);return v.map(x=>x/l)})([-.42,-.62,-1]);
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);

const VS=`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aUv;layout(location=3) in vec4 aE0;layout(location=4) in vec4 aE1;layout(location=5) in vec4 aM;layout(location=6) in vec2 aX;
uniform vec4 uView;uniform vec2 uSize;out vec3 vP;out vec3 vN;out vec2 vUv;out vec4 vE0,vE1;flat out vec4 vM;flat out vec2 vX;
void main(){vP=aP;vN=aN;vUv=aUv;vE0=aE0;vE1=aE1;vM=aM;vX=aX;float D=uView.z,d=D+aP.z,w=d/D,n=D*.03,f=D*9.;
 vec2 q=2.*(uView.xy*w+aP.xy-uView.xy)/uSize;gl_Position=vec4(q.x-w,w-q.y,((f+n)*d-2.*f*n)/(f-n)/D-aX.x*2e-5*w,w);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vP;in vec3 vN;in vec2 vUv;in vec4 vE0,vE1;flat in vec4 vM;flat in vec2 vX;
layout(location=0) out vec4 oBase;layout(location=1) out vec4 oLight;
uniform sampler2D uA,uB,uLine;uniform sampler2DShadow uShadow;uniform vec4 uFitA,uFitB,uView,uAmount,uEdge;uniform vec2 uSize;uniform vec3 uSun,uSide,uCol[6];uniform int uCols,uMode;uniform float uFog,uZr,uTexel,uFront,uCrack;uniform vec3 uHits[12];uniform int uHitN;
float ragged(vec2 p){vec2 q=p/uSize.y;return (sin(q.x*41.+sin(q.y*23.)*2.)+sin(q.y*57.+q.x*19.)+sin((q.x-q.y)*97.))*uSize.y*.018;}
vec3 ramp(float t){float p=clamp(t,0.,1.)*float(uCols-1);int i=int(min(floor(p),float(max(uCols-2,0))));return mix(uCol[i],uCol[min(i+1,uCols-1)],p-float(i));}
void main(){
 int src=int(vM.x+.5);float dim=vM.y,glow=vM.z;vec3 N=normalize(vN),V=normalize(vec3(uView.xy,-uView.z)-vP);
 vec4 e=min(vE0,vE1);float ed=min(min(e.x,e.y),min(e.z,e.w));vec2 px=vUv*uSize;
 bool tex=vX.y>.5;vec3 tint=ramp(vM.w);
 float open=1.,tip=0.; // 亀裂がここまで届いたか
 if(uHitN>0&&tex){float d=1e6;for(int i=0;i<uHitN;i++)d=min(d,distance(px,uHits[i].xy)+uHits[i].z);d=max(1.,d+ragged(px));tint=ramp(d/length(uSize));open=1.-smoothstep(uFront-uSize.y*.03,uFront,d);tip=open*smoothstep(uFront-uSize.y*.22,uFront,d);}
 float aa=max(fwidth(ed),.7),rim=1.-smoothstep(uEdge.y-aa,uEdge.y+aa,ed),art=tex?texture(uLine,vUv).r:0.;if(uHitN>0){art*=open;rim*=open;}
 if(src==4){oBase=vec4(0);float v=max(rim,art);oLight=uMode>2?vec4(0):vec4(tint*v*glow*uEdge.w*exp(-max(vP.z,0.)*uFog*.5),1);return;}
 if(uMode>2){oBase=vec4(vec3((src==1&&uMode==3)||(src==0&&uMode==4)?1.:0.),1);oLight=vec4(0);return;}
 vec3 c=uSide;
 if(src==0)c=texture(uA,(px-uFitA.xy)/uFitA.zw).rgb;else if(src==1)c=texture(uB,(px-uFitB.xy)/uFitB.zw).rgb;
 if(uMode==1)c=vec3(1);
 if(uHitN>0&&tex&&glow>0.)c*=1.-uCrack*open*(1.-smoothstep(uEdge.y*.3,uEdge.y*.9,ed)); // 亀裂の黒い線
 float ndl=dot(N,uSun),sh=1.;
 if(uAmount.y>0.&&ndl>0.){
  vec2 s=vP.xy-uSun.xy*vP.z/uSun.z;s=(s/uSize+.15)/1.3;float slope=sqrt(max(0.,1.-ndl*ndl))/max(ndl,.12),z=(vP.z-3.-uTexel*2.2*slope)/uZr*.5+.5;sh=0.;
  vec2 t=1.6/vec2(textureSize(uShadow,0));for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)sh+=texture(uShadow,vec3(s+vec2(i,j)*t,z));sh/=9.;
  if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)sh=1.;sh=mix(1.,sh,uAmount.y);
 }
 float lam=max(ndl,0.)/-uSun.z,lit=mix(1.,min(1.,.2+.8*lam*sh),uAmount.x);
 lit*=exp(-max(vP.z,0.)*uFog)*dim;
 float turn=smoothstep(.0,.12,1.-abs(N.z)),spec=pow(max(dot(N,normalize(uSun+V)),0.),36.)*turn*sh*uAmount.z;
 vec3 l=(tint*(rim*uEdge.x*(1.+tip*1.6)+art*uEdge.z)*glow+vec3(spec)*.8)*exp(-max(vP.z,0.)*uFog)*mix(1.,dim,.85);
 oBase=vec4(c*lit,1);oLight=vec4(l,1);
}`;
const SHADOW_VS=`#version 300 es
layout(location=0) in vec3 aP;uniform vec2 uSize;uniform vec3 uSun;uniform float uZr;
void main(){vec2 s=((aP.xy-uSun.xy*aP.z/uSun.z)/uSize+.15)/1.3;gl_Position=vec4(s*2.-1.,clamp(aP.z/uZr,-.999,.999),1);}`;
const QUAD=`#version 300 es
out vec2 vUv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;vUv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const BLUR=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uT;uniform vec2 uStep;
void main(){vec3 c=vec3(0);float s=0.;for(int i=-8;i<=8;i++){float w=exp(-float(i*i)/26.);c+=texture(uT,vUv+uStep*float(i)).rgb*w;s+=w;}o=vec4(c/s,1);}`;
const FINAL=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uBase,uLight,uGlow1,uGlow2,uMask;uniform float uBloom,uWeight;uniform bool uWin;uniform int uMode;
void main(){vec3 l=texture(uLight,vUv).rgb+(texture(uGlow1,vUv).rgb+texture(uGlow2,vUv).rgb*.9)*uBloom,b=texture(uBase,vUv).rgb;
 vec3 c=uMode==0?b+l:uMode==2?l:b;vec2 m=texture(uMask,vec2(vUv.x,1.-vUv.y)).rg;c=min(c,1.)*m.r;if(uWin)c*=1.-m.g;o=vec4(c,1)*uWeight;}`;
const COPY=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uT;void main(){o=vec4(texture(uT,vUv).rgb,1);}`;

export function createEngine({canvas,onLost}){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 if(!gl)throw Error('このブラウザではWebGL2を利用できません。');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost?.()});
 const half=!!gl.getExtension('EXT_color_buffer_float'),aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const program=(vs,fs)=>{
  const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p));
  const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return {p,u};
 };
 const main=program(VS,FS),shadow=program(SHADOW_VS,`#version 300 es
precision mediump float;void main(){}`),blur=program(QUAD,BLUR),final=program(QUAD,FINAL),copy=program(QUAD,COPY);
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),empty=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
 [[3,0],[3,3],[2,6],[4,8],[4,12],[4,16],[2,20]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,STRIDE*4,o*4)});
 const texture=(w,h,fmt,filter=gl.LINEAR)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fmt,w,h);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filter);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t};
 const target=(...tex)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);tex.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));return f};
 let W=0,H=0,R=null,b=null,clips={},data=new Float32Array(STRIDE*6000),mask=null,line=null;
 // 影の解像度は固定
 const SW=2048,SH=1024,depth=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,depth);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SW,SH);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const shadowF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shadowF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);

 function resize(w,h){
  if(R){for(const t of R.tex)gl.deleteTexture(t);for(const f of R.fbo)gl.deleteFramebuffer(f);for(const r of R.rb)gl.deleteRenderbuffer(r)}
  W=canvas.width=w;H=canvas.height=h;const n=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)),rb=[gl.RGBA8,gl.RGBA8,gl.DEPTH_COMPONENT24].map(f=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,f,W,H);return r});
  const ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,ms);[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1,gl.DEPTH_ATTACHMENT].forEach((a,i)=>gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,rb[i]));
  const base=texture(W,H,gl.RGBA8),light=texture(W,H,gl.RGBA8),q=[4,16].map(k=>[Math.max(1,W/k|0),Math.max(1,H/k|0)]),g=q.flatMap(([x,y])=>[texture(x,y,gl.RGBA8),texture(x,y,gl.RGBA8)]),acc=half?texture(W,H,gl.RGBA16F,gl.NEAREST):null;
  R={rb,tex:[base,light,...g,acc].filter(Boolean),ms,base,light,q,g,acc,fb:target(base),fl:target(light),fg:g.map(t=>target(t)),fa:acc&&target(acc)};R.fbo=[ms,R.fb,R.fl,...R.fg,R.fa].filter(Boolean);
 }
 function setBuilding(next){
  b=next;resize(b.W,b.H);const n=W*H,{outside,black,line:l}=b.masks,m=new Uint8Array(n*2),d=new Uint8Array(n);
  for(let i=0;i<n;i++){m[i*2]=255-outside[i];m[i*2+1]=black&&outside[i]<128?black[i]:0}
  // 細い線は、遠くでも消えないように1画素太らせる
  if(l)for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(outside[i]<20)d[i]=Math.max(l[i],l[i-1],l[i+1],l[i-W],l[i+W])}
  gl.deleteTexture(mask);gl.deleteTexture(line);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  mask=texture(W,H,gl.RG8);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,H,gl.RG,gl.UNSIGNED_BYTE,m);
  line=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,line);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,W,H,0,gl.RED,gl.UNSIGNED_BYTE,d);mip();gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
 }
 function mip(){gl.generateMipmap(gl.TEXTURE_2D);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4)}
 // 映像の1コマを送る。fitは画面のどこに敷くか（画素）
 function setClip(id,source,w,h,area){
  const c=clips[id]||(clips[id]={tex:gl.createTexture()});gl.bindTexture(gl.TEXTURE_2D,c.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,source);mip();
  const k=Math.max(area.w/w,area.h/h);c.fit=[area.x+(area.w-w*k)/2,area.y+(area.h-h*k)/2,w*k,h*k];
 }
 const SRC={A:0,B:1,side:2,wire:4};
 function collect(scene,S,T,view){
  let n=0,wire=[];const solid=[];
  evaluate(scene,S,T,(f,m,dim,glow,key)=>{
   if(f.src==='wire'){wire.push([f,m,dim,glow,key]);return}
   const q=f.poly[0],p=apply(m,q[0],q[1]);if((view[0]-p[0])*m.r[2]+(view[1]-p[1])*m.r[5]+(-view[2]-p[2])*m.r[8]>=0)return;
   if(dim>.002)solid.push([f,m,dim,glow,key]);
  });
  const push=([f,m,dim,glow,key])=>{
   const P=f.poly,k=P.length,need=(n+(k-2)*3)*STRIDE;if(need>data.length){const d=new Float32Array(need*2);d.set(data);data=d}
   const E=f.edges||(f.edges=P.map((a,i)=>{const c=P[(i+1)%k],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;return [-(c[1]-a[1])/l,(c[0]-a[0])/l,((c[1]-a[1])*a[0]-(c[0]-a[0])*a[1])/l]})),sg=f.sg||(f.sg=(()=>{const x=P.reduce((s,q)=>s+q[0],0)/k,y=P.reduce((s,q)=>s+q[1],0)/k;return E[0][0]*x+E[0][1]*y+E[0][2]<0?-1:1})());
   const pts=P.map(q=>apply(m,q[0],q[1])),nx=-m.r[2],ny=-m.r[5],nz=-m.r[8];
   for(let t=1;t<k-1;t++)for(const i of [0,t,t+1]){
    let o=n++*STRIDE;const q=P[i],p=pts[i];data[o++]=p[0];data[o++]=p[1];data[o++]=p[2];data[o++]=nx;data[o++]=ny;data[o++]=nz;data[o++]=q[0]/W;data[o++]=q[1]/H;
    for(let e=0;e<8;e++)data[o++]=e<k?(E[e][0]*q[0]+E[e][1]*q[1]+E[e][2])*sg:1e5;
    data[o++]=SRC[f.src];data[o++]=dim;data[o++]=glow;data[o++]=key;data[o++]=f.bias||0;data[o++]=f.tex?1:0;
   }
  };
  solid.forEach(push);const s=n;wire.forEach(push);return [s,n-s];
 }
 const bind=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)};
 const quad=()=>gl.drawArrays(gl.TRIANGLES,0,3);
 function pass(scene,S,T,mode){ // 1回ぶんの3D描画
  const view=viewOf(S,W,H),[solid,wires]=collect(scene,S,T,view),wallH=b.wall.y1-b.wall.y0,zr=Math.max(W,H)*2;
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,(solid+wires)*STRIDE),gl.DYNAMIC_DRAW);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.depthMask(true);
  if(S.shadow>0&&S.light>0&&mode<3){gl.bindFramebuffer(gl.FRAMEBUFFER,shadowF);gl.viewport(0,0,SW,SH);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(shadow.p);gl.uniform2f(shadow.u.uSize,W,H);gl.uniform3fv(shadow.u.uSun,LIGHT);gl.uniform1f(shadow.u.uZr,zr);gl.drawArrays(gl.TRIANGLES,0,solid)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,R.ms);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const u=main.u;gl.useProgram(main.p);bind(0,clips.A.tex);bind(1,clips.B.tex);bind(2,line);bind(3,depth);gl.uniform1i(u.uA,0);gl.uniform1i(u.uB,1);gl.uniform1i(u.uLine,2);gl.uniform1i(u.uShadow,3);
  gl.uniform4fv(u.uFitA,clips.A.fit);gl.uniform4fv(u.uFitB,clips.B.fit);gl.uniform4f(u.uView,...view,0);gl.uniform2f(u.uSize,W,H);gl.uniform3fv(u.uSun,LIGHT);gl.uniform3fv(u.uSide,hex(S.side));
  gl.uniform4f(u.uAmount,S.light,S.shadow,S.spec,0);gl.uniform4f(u.uEdge,S.edge,S.edgeW,S.lineLight,Math.max(.7,S.edge));gl.uniform3fv(u.uCol,S.colors.flatMap(hex));gl.uniform1i(u.uCols,S.colors.length);gl.uniform1i(u.uMode,mode);gl.uniform1f(u.uFog,S.fog*1.4/wallH);gl.uniform1f(u.uZr,zr);gl.uniform1f(u.uTexel,W*1.3/SW);
  const c=scene.crack;gl.uniform1i(u.uHitN,c?c.hits.length:0);if(c){gl.uniform3fv(u.uHits,c.hits.flat());gl.uniform1f(u.uFront,c.front(T));gl.uniform1f(u.uCrack,S.dark)}
  if(solid)gl.drawArrays(gl.TRIANGLES,0,solid);
  if(wires){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,solid,wires);gl.disable(gl.BLEND)}
  gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.ms);[[gl.COLOR_ATTACHMENT0,R.fb],[gl.COLOR_ATTACHMENT1,R.fl]].forEach(([a,f])=>{gl.readBuffer(a);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST)});
  // にじみ。細かい光と大きな光の2段
  gl.bindVertexArray(empty);gl.useProgram(blur.p);gl.uniform1i(blur.u.uT,0);
  R.q.forEach(([x,y],i)=>{gl.viewport(0,0,x,y);let from=i?R.g[0]:R.light;for(const [k,sx,sy] of [[0,1,0],[1,0,1]]){gl.bindFramebuffer(gl.FRAMEBUFFER,R.fg[i*2+k]);bind(0,from);gl.uniform2f(blur.u.uStep,sx/x,sy/y);quad();from=R.g[i*2+k]}});
 }
 function finish(S,mode,to,weight){
  gl.bindFramebuffer(gl.FRAMEBUFFER,to);gl.viewport(0,0,W,H);const u=final.u;gl.useProgram(final.p);[R.base,R.light,R.g[1],R.g[3],mask].forEach((t,i)=>bind(i,t));
  gl.uniform1i(u.uBase,0);gl.uniform1i(u.uLight,1);gl.uniform1i(u.uGlow1,2);gl.uniform1i(u.uGlow2,3);gl.uniform1i(u.uMask,4);gl.uniform1f(u.uBloom,S.glow);gl.uniform1f(u.uWeight,weight);gl.uniform1i(u.uWin,S.windows==='black'?1:0);gl.uniform1i(u.uMode,mode);quad();
 }
 // times: 1つなら普通の描画、複数なら平均してモーションブラーにする
 function render(scene,S,times,output='normal'){
  if(!b||!clips.A||!clips.B||gl.isContextLost())return;
  const mode=OUTPUTS.indexOf(output);if(times.length>1&&(!half||times[0]===times.at(-1)))times=[times[0]];
  if(times.length===1){pass(scene,S,times[0],mode);finish(S,mode,null,1);return}
  gl.bindFramebuffer(gl.FRAMEBUFFER,R.fa);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  for(const T of times){pass(scene,S,T,mode);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);finish(S,mode,R.fa,1/times.length);gl.disable(gl.BLEND)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(copy.p);bind(0,R.acc);gl.uniform1i(copy.u.uT,0);quad();
 }
 return {setBuilding,setClip,render,canBlur:half};
}
