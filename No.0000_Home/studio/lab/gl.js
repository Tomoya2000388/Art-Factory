// WebGL2の薄い道具箱。描画先（ターゲット）、シェーダー、仕上げ（グロー・万華鏡・マスク・合成）、カメラをまとめる。
export const FULL=`#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
export const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
// 乱数・ノイズ・配色。シェーダーの先頭に差し込んで使う
export const LIB=`
#define PI 3.14159265359
#define TAU 6.28318530718
uniform vec3 uPal[6];uniform int uPalN;
vec3 pal(float t){if(uPalN<2)return uPal[0];t=clamp(t,0.,1.)*float(uPalN-1);int i=min(int(t),uPalN-2);return mix(uPal[i],uPal[i+1],t-float(i));}
vec3 palLoop(float t){if(uPalN<2)return uPal[0];t=fract(t)*float(uPalN);int i=int(t);i=min(i,uPalN-1);return mix(uPal[i],uPal[(i+1)%uPalN],t-float(i));}
uint uh(uint x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
float h11(float n){return float(uh(floatBitsToUint(n+.5)))/4294967295.;}
float hi(int a,int b){return float(uh(uint(a)*1597334677U^uh(uint(b)+3812015801U)))/4294967295.;}
vec3 hi3(int a,int b){return vec3(hi(a,b),hi(a,b+7919),hi(a,b+104729));}
float h31(vec3 p){uvec3 q=uvec3(ivec3(p)+32768);return float(uh(q.x^uh(q.y^uh(q.z))))/4294967295.;}
float vnoise(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z)*2.-1.;}
float fbm(vec3 p){return vnoise(p)*.55+vnoise(p*2.03+7.1)*.28+vnoise(p*4.1+3.7)*.17;}
vec3 pot(vec3 p){return vec3(vnoise(p),vnoise(p+vec3(31.4,17.2,5.9)),vnoise(p+vec3(-11.7,47.3,23.1)));}
vec3 curl3(vec3 p){const float e=.12;vec3 dx=pot(p+vec3(e,0,0))-pot(p-vec3(e,0,0)),dy=pot(p+vec3(0,e,0))-pot(p-vec3(0,e,0)),dz=pot(p+vec3(0,0,e))-pot(p-vec3(0,0,e));
 return vec3(dy.z-dz.y,dz.x-dx.z,dx.y-dy.x)/(2.*e);}
vec2 curl2(vec3 p){const float e=.08;return vec2(vnoise(p+vec3(0,e,0))-vnoise(p-vec3(0,e,0)),-(vnoise(p+vec3(e,0,0))-vnoise(p-vec3(e,0,0))))/(2.*e);}
`;
export function createKit(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL2を利用できません。');
 if(!gl.getExtension('EXT_color_buffer_float'))throw Error('この端末は、計算に必要な浮動小数テクスチャに対応していません。');
 const floatLinear=!!gl.getExtension('OES_texture_float_linear');gl.getExtension('EXT_float_blend');
 const FORMATS={r8:[gl.R8,gl.RED,gl.UNSIGNED_BYTE],rgba8:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],r16f:[gl.R16F,gl.RED,gl.HALF_FLOAT],rg16f:[gl.RG16F,gl.RG,gl.HALF_FLOAT],rgba16f:[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT],r32f:[gl.R32F,gl.RED,gl.FLOAT],rg32f:[gl.RG32F,gl.RG,gl.FLOAT],rgba32f:[gl.RGBA32F,gl.RGBA,gl.FLOAT]};
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 function texture(w,h,format='rgba16f',{linear=false,repeat=false,data=null}={}){
  const t=gl.createTexture(),[i,f,ty]=FORMATS[format];gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,ty,data);
  const lin=linear&&(floatLinear||!format.includes('32'))?gl.LINEAR:gl.NEAREST,wrap=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
  for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,lin],[gl.TEXTURE_MAG_FILTER,lin],[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  return t;
 }
 // 描画先を作る。countで複数枚（MRT）、depthで奥行き、samplesでアンチエイリアス
 function target(w,h,format='rgba16f',{count=1,depth=false,samples=0,...opt}={}){
  const tex=[],fbo=gl.createFramebuffer();let msaa=null;const rbs=[];
  for(let i=0;i<count;i++){tex.push(texture(w,h,format,opt));gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,tex[i],0)}
  if(count>1)gl.drawBuffers(tex.map((_,i)=>gl.COLOR_ATTACHMENT0+i));
  const n=samples?Math.min(samples,gl.getInternalformatParameter(gl.RENDERBUFFER,FORMATS[format][0],gl.SAMPLES)[0]||0):0;
  const rb=(fmt,at,s)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);if(s)gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,fmt,w,h);else gl.renderbufferStorage(gl.RENDERBUFFER,fmt,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,r);rbs.push(r)};
  if(n){msaa=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,msaa);rb(FORMATS[format][0],gl.COLOR_ATTACHMENT0,n)}
  if(depth)rb(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT,n);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('描画先を作れませんでした（'+format+'）。');
  return {w,h,tex:tex[0],texs:tex,draw:msaa||fbo,fbo,depth,
   resolve(){if(!msaa)return;gl.bindFramebuffer(gl.READ_FRAMEBUFFER,msaa);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fbo);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST)},
   free(){tex.forEach(t=>gl.deleteTexture(t));rbs.forEach(r=>gl.deleteRenderbuffer(r));gl.deleteFramebuffer(fbo);if(msaa)gl.deleteFramebuffer(msaa)}};
 }
 // 読み書きを入れ替えながら使う2枚組
 function pair(w,h,format,opt){let a=target(w,h,format,opt),b=target(w,h,format,opt);return {w,h,get read(){return a},get write(){return b},swap(){[a,b]=[b,a]},free(){a.free();b.free()}}}
 const cache=new Map;
 function program(fs,vs=FULL){
  const key=vs+'\0'+fs;if(cache.has(key)){const v=cache.get(key);cache.delete(key);cache.set(key,v);return v}
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost()){const log=gl.getShaderInfoLog(s);console.error(log+'\n'+src.split('\n').map((l,i)=>i+1+': '+l).join('\n'));throw Error('シェーダーを作れませんでした：'+log)}
   gl.attachShader(p,s);gl.deleteShader(s);
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error('シェーダーを結合できませんでした：'+gl.getProgramInfoLog(p));
  const u=[];for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i),name=a.name.replace(/\[0\]$/,'');u.push({name,type:a.type,array:a.size>1,loc:gl.getUniformLocation(p,a.name)})}
  const out={p,u};cache.set(key,out);if(cache.size>90){const [k,v]=cache.entries().next().value;gl.deleteProgram(v.p);cache.delete(k)}return out;
 }
 const SET={[gl.FLOAT]:(l,v,a)=>a||v.length?gl.uniform1fv(l,v):gl.uniform1f(l,v),[gl.FLOAT_VEC2]:(l,v)=>gl.uniform2fv(l,v),[gl.FLOAT_VEC3]:(l,v)=>gl.uniform3fv(l,v),[gl.FLOAT_VEC4]:(l,v)=>gl.uniform4fv(l,v),[gl.INT]:(l,v,a)=>a?gl.uniform1iv(l,v):gl.uniform1i(l,v),[gl.BOOL]:(l,v)=>gl.uniform1i(l,v?1:0),[gl.INT_VEC2]:(l,v)=>gl.uniform2iv(l,v),[gl.INT_VEC3]:(l,v)=>gl.uniform3iv(l,v),[gl.INT_VEC4]:(l,v)=>gl.uniform4iv(l,v),[gl.UNSIGNED_INT]:(l,v)=>gl.uniform1ui(l,v),[gl.FLOAT_MAT3]:(l,v)=>gl.uniformMatrix3fv(l,false,v),[gl.FLOAT_MAT4]:(l,v)=>gl.uniformMatrix4fv(l,false,v)};
 const BLEND={none:null,add:[gl.ONE,gl.ONE],over:[gl.ONE,gl.ONE_MINUS_SRC_ALPHA],max:'max'};
 // 1回描く。targetを省くと画面へ。instances・count・modeで粒や帯も描ける
 function draw(prog,uniforms,to=null,{blend='none',mode='tri',count=3,instances=0,clear=null,view=null,depth=false,write=true}={}){
  gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.draw:null);const v=view||[0,0,to?to.w:canvas.width,to?to.h:canvas.height];gl.viewport(...v);
  gl.depthMask(true);if(clear){gl.clearColor(...clear);gl.clear(gl.COLOR_BUFFER_BIT|(to?.depth?gl.DEPTH_BUFFER_BIT:0))}
  if(depth){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(write)}else gl.disable(gl.DEPTH_TEST);
  const b=BLEND[blend];if(!b)gl.disable(gl.BLEND);else{gl.enable(gl.BLEND);if(b==='max'){gl.blendEquation(gl.MAX);gl.blendFunc(gl.ONE,gl.ONE)}else{gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(...b)}}
  gl.useProgram(prog.p);let unit=0;
  for(const {name,type,array,loc} of prog.u){
   const val=uniforms[name];
   if(type===gl.SAMPLER_2D){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,val||blank);gl.uniform1i(loc,unit++)}
   else if(val!==undefined&&val!==null)SET[type]?.(loc,val,array);
  }
  const m={tri:gl.TRIANGLES,strip:gl.TRIANGLE_STRIP,points:gl.POINTS,lines:gl.LINES}[mode];
  if(instances)gl.drawArraysInstanced(m,0,count,instances);else gl.drawArrays(m,0,count);
  gl.depthMask(true);
 }
 const blank=texture(1,1,'rgba8',{data:new Uint8Array(4)});
 // canvasや画像からテクスチャを作る（上下はWebGLの向きに合わせる）
 function fromImage(src,{linear=true,repeat=false}={}){const t=texture(1,1,'rgba8',{linear,repeat});gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);return t}
 // テクスチャ全体の平均。総量の確認や秩序変数の計算に使う
 const reduce=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D t;uniform ivec2 src,dst;void main(){ivec2 c=ivec2(gl_FragCoord.xy);ivec2 a=c*src/dst,b=(c+1)*src/dst;vec4 s=vec4(0);float n=0.;for(int y=a.y;y<b.y;y++)for(int x=a.x;x<b.x;x++){s+=texelFetch(t,ivec2(x,y),0);n+=1.;}o=s/n*(float((b.x-a.x)*(b.y-a.y))*float(dst.x*dst.y)/float(src.x*src.y));}`;
 const pyramids=new Map,px=new Float32Array(4);
 function mean(tex,w,h){
  const key=w+'x'+h;let list=pyramids.get(key);
  if(!list){list=[];let a=w,b=h;while(a>1||b>1){a=Math.max(1,Math.ceil(a/8));b=Math.max(1,Math.ceil(b/8));list.push(target(a,b,'rgba32f'))}pyramids.set(key,list)}
  let from=tex,sw=w,sh=h;const p=program(reduce);
  for(const t of list){draw(p,{t:from,src:[sw,sh],dst:[t.w,t.h]},t);from=t.tex;sw=t.w;sh=t.h}
  gl.bindFramebuffer(gl.FRAMEBUFFER,list.at(-1).fbo);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);return [...px];
 }
 return {gl,canvas,floatLinear,maxTex:gl.getParameter(gl.MAX_TEXTURE_SIZE),texture,target,pair,program,draw,fromImage,mean,blank};
}

// ---------- 仕上げ ----------
const DOWN=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec4 s=texture(t,uv+px*vec2(-1,-1))+texture(t,uv+px*vec2(1,-1))+texture(t,uv+px*vec2(-1,1))+texture(t,uv+px);s*=.25;s=min(max(s,0.),vec4(8));float m=max(s.r,max(s.g,s.b));o=s*(th>0.?smoothstep(th*.5,th*1.5,m):1.);}`;
const UP=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec4 s=texture(t,uv)*4.;s+=(texture(t,uv+px*vec2(1,0))+texture(t,uv-px*vec2(1,0))+texture(t,uv+px*vec2(0,1))+texture(t,uv-px*vec2(0,1)))*2.;s+=texture(t,uv+px)+texture(t,uv-px)+texture(t,uv+px*vec2(1,-1))+texture(t,uv-px*vec2(1,-1));o=texture(b,uv)+s/16.*k;}`;
const FINISH=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D scene,glow,mask;uniform float bloom,fade,ratio,gain;uniform vec3 bg;uniform int kal,maskMode,outMode;uniform bool dark,clearBg;
vec2 fold(vec2 p){if(kal<=0)return p;vec2 q=(p-.5)*vec2(ratio,1);if(kal==1)return vec2(.5-abs(p.x-.5),p.y);
 float s=6.2831853/float(kal),a=mod(atan(q.x,q.y)+s*.5,s)-s*.5;a=abs(a);q=length(q)*vec2(sin(a),cos(a));q=q/vec2(ratio,1)+.5;return 1.-abs(1.-abs(q));}
void main(){vec2 p=fold(uv);vec4 c=texture(scene,p);vec3 g=texture(glow,p).rgb*bloom;c.rgb=max(c.rgb,0.)*gain;c.a=clamp(c.a,0.,1.);
 c.rgb+=dark?g:g*c.a;
 float m=max(c.r,max(c.g,c.b));if(m>1.){vec3 h=c.rgb/m;c.rgb=mix(h,vec3(1),1.-exp(-(m-1.)*.55));}
 if(dark)c.a=max(c.a,max(c.r,max(c.g,c.b)));
 float k=fade;if(maskMode>0){float w=texture(mask,uv).r;k*=maskMode==1?1.-w:w;}
 c*=k;
 if(outMode==1){o=vec4(vec3(c.a),1);return;}
 o=clearBg?c:vec4(c.rgb+bg*(1.-c.a),1);}`;
export function createPost(kit){
 let scene=null,chain=[],key='';
 return {
  // 作品の絵を描き込む先。色は不透明度を掛けた状態（プリマルチプライ）で描く
  scene(w,h,{depth=false,samples=0}={}){
   const k=[w,h,depth,samples].join();if(k===key)return scene;key=k;scene?.free();chain.forEach(t=>t.free());
   scene=kit.target(w,h,'rgba16f',{linear:true,depth,samples});chain=[];let a=w,b=h;
   for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);chain.push([kit.target(a,b,'rgba16f',{linear:true}),kit.target(a,b,'rgba16f',{linear:true})].map(t=>t))}
   chain=chain.flat();return scene;
  },
  finish(u,to=null){
   scene.resolve();let from=scene;const n=chain.length/2;
   if(u.bloom>0){
    for(let i=0;i<n;i++){const t=chain[i*2];kit.draw(kit.program(DOWN),{t:from.tex,px:[.5/from.w,.5/from.h],th:i?0:u.threshold||0},t);from=t}
    for(let i=n-2;i>=0;i--){const t=chain[i*2+1];kit.draw(kit.program(UP),{t:from.tex,b:chain[i*2].tex,px:[1/from.w,1/from.h],k:.55+.4*(u.spread??.6)},t);from=t}
   }
   kit.draw(kit.program(FINISH),{...u,scene:scene.tex,glow:u.bloom>0?from.tex:kit.blank,bloom:(u.bloom||0)*.35,ratio:scene.w/scene.h},to);
  }
 };
}

// ---------- 3Dカメラ ----------
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function mul4(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
export function cameraMatrices({yaw,pitch,dist,target=[0,0,0],fov=40},ratio){
 const cp=Math.cos(pitch),eye=[target[0]+dist*cp*Math.sin(yaw),target[1]+dist*Math.sin(pitch),target[2]+dist*cp*Math.cos(yaw)];
 const z=norm([eye[0]-target[0],eye[1]-target[1],eye[2]-target[2]]),x=norm(cross([0,1,0],z)),y=cross(z,x),f=1/Math.tan(fov*Math.PI/360),near=.05,far=100;
 const view=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
 const proj=new Float32Array([f/ratio,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
 return {eye,right:x,up:y,back:z,view,proj,vp:mul4(proj,view),focal:f};
}
