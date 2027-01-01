// WebGL2の小さな道具箱。プログラム・テクスチャ・描画先・仕上げ（グローと合成）をまとめる
export const VS_QUAD=`#version 300 es
out vec2 uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;\n';
export const lin=hex=>[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
export const srgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
export function rng(seed){let a=(seed*2654435761)>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function createGL(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 if(!gl)throw Error('このブラウザではWebGL2を利用できません。');
 const full=!!gl.getExtension('EXT_color_buffer_float');
 if(!full&&!gl.getExtension('EXT_color_buffer_half_float'))throw Error('このグラフィックス環境では、明るさの計算に必要な機能を利用できません。');
 const linear32=!!gl.getExtension('OES_texture_float_linear');gl.getExtension('EXT_float_blend');
 const empty=gl.createVertexArray();
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost()){const log=gl.getShaderInfoLog(s);console.error(log+'\n'+src.split('\n').map((l,i)=>i+1+': '+l).join('\n'));throw Error('描画プログラムを準備できませんでした。'+log)}
  return s;
 }
 // vsを省略すると全面に1枚描くプログラムになる
 function program(fs,vs=VS_QUAD){
  const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vs.startsWith('#')?vs:HEAD+vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,HEAD+fs));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error('描画プログラムを準備できませんでした。'+gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;let unit=0;gl.useProgram(p);
  for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),name=a.name.replace(/\[0\]$/,''),loc=gl.getUniformLocation(p,a.name),e={loc,type:a.type};if(a.type===gl.SAMPLER_2D||a.type===gl.SAMPLER_3D){e.unit=unit++;gl.uniform1i(loc,e.unit)}u[name]=e}
  return {p,u};
 }
 function use(prog,values={}){
  gl.useProgram(prog.p);
  for(const k in values){
   const e=prog.u[k];if(!e)continue;const v=values[k],l=e.loc;
   switch(e.type){
    case gl.FLOAT:typeof v==='number'?gl.uniform1f(l,v):gl.uniform1fv(l,v);break;
    case gl.FLOAT_VEC2:gl.uniform2fv(l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(l,v);break;
    case gl.INT:case gl.BOOL:gl.uniform1i(l,v);break;case gl.INT_VEC2:gl.uniform2iv(l,v);break;case gl.INT_VEC3:gl.uniform3iv(l,v);break;
    case gl.FLOAT_MAT3:gl.uniformMatrix3fv(l,false,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(l,false,v);break;
    case gl.SAMPLER_2D:gl.activeTexture(gl.TEXTURE0+e.unit);gl.bindTexture(gl.TEXTURE_2D,v.tex||v);break;
    case gl.SAMPLER_3D:gl.activeTexture(gl.TEXTURE0+e.unit);gl.bindTexture(gl.TEXTURE_3D,v.tex||v);break;
   }
  }
 }
 const FMT={rgba8:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],rgba16f:[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT],rgba32f:[gl.RGBA32F,gl.RGBA,gl.FLOAT],r8:[gl.R8,gl.RED,gl.UNSIGNED_BYTE],r32f:[gl.R32F,gl.RED,gl.FLOAT],r16f:[gl.R16F,gl.RED,gl.HALF_FLOAT]};
 function texture(w,h,{fmt='rgba16f',data=null,filter='linear',wrap='clamp',mip=false}={}){
  const tex=gl.createTexture(),[i,f,t]=FMT[fmt],fl=filter==='linear'&&(!fmt.endsWith('32f')||linear32)?gl.LINEAR:gl.NEAREST,wr=wrap==='repeat'?gl.REPEAT:wrap==='mirror'?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  if(data&&!ArrayBuffer.isView(data)){gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,i,f,t,data);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)}
  else gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,data);
  if(mip)gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:fl);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,fl);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr);
  return {tex,w,h};
 }
 function volume(n,data,{fmt='r8',wrap='repeat',d=n,h=n}={}){
  const tex=gl.createTexture(),[i,f,t]=FMT[fmt],wr=wrap==='repeat'?gl.REPEAT:gl.CLAMP_TO_EDGE;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,i,n,h,d,0,f,t,data);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,wr],[gl.TEXTURE_WRAP_T,wr],[gl.TEXTURE_WRAP_R,wr]])gl.texParameteri(gl.TEXTURE_3D,k,v);
  return {tex,w:n,h,d};
 }
 // 描画先。countを増やすと複数枚へ同時に書く
 function target(w,h,{count=1,depth=false,...opt}={}){
  w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
  const fb=gl.createFramebuffer(),texs=[];for(let i=0;i<count;i++)texs.push(texture(w,h,opt));
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);texs.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t.tex,0));
  let rb=null;if(depth){rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)}
  gl.drawBuffers(texs.map((_,i)=>gl.COLOR_ATTACHMENT0+i));
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE&&!gl.isContextLost())throw Error('このグラフィックス環境では、計算用の画面を作れませんでした。');
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  return {fb,texs,tex:texs[0].tex,w,h,free(){gl.deleteFramebuffer(fb);if(rb)gl.deleteRenderbuffer(rb);texs.forEach(t=>gl.deleteTexture(t.tex))}};
 }
 const pair=(w,h,opt)=>{let a=target(w,h,opt),b=target(w,h,opt);return {get read(){return a},get write(){return b},swap(){[a,b]=[b,a]},free(){a.free();b.free()}}};
 // 半透明の輪郭をなめらかにする描画先（多重サンプル）。resolve()で通常の描画先へ移す
 function msaa(w,h,want=4){
  const samples=Math.min(want,gl.getParameter(gl.MAX_SAMPLES),(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)||[0])[0]||0),fb=gl.createFramebuffer(),c=gl.createRenderbuffer(),d=gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA16F,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);
  gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
  return {fb,w,h,resolve(to){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,to.fb);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);bind(to)},free(){gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(c);gl.deleteRenderbuffer(d)}};
 }
 function bind(t){if(t){gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);gl.viewport(0,0,t.w,t.h)}else{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height)}}
 function clear(t,c=[0,0,0,0]){bind(t);gl.depthMask(true);gl.clearColor(...c);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
 function pass(prog,to,values){bind(to);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindVertexArray(empty);use(prog,values);gl.drawArrays(gl.TRIANGLES,0,3)}
 // blend: off | add | over（乗算済みアルファ）
 function blend(mode){if(mode==='off'){gl.disable(gl.BLEND);return}gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,mode==='add'?gl.ONE:gl.ONE_MINUS_SRC_ALPHA)}
 return {gl,canvas,full,linear32,empty,program,use,texture,volume,target,pair,msaa,bind,clear,pass,blend};
}
// ---- 行列 ----
export function camera({yaw=0,pitch=0,dist=5,fov=35,panX=0,panY=0},aspect){
 const r=Math.PI/180,cy=Math.cos(yaw*r),sy=Math.sin(yaw*r),cp=Math.cos(pitch*r),sp=Math.sin(pitch*r);
 const f=[-sy*cp,-sp,-cy*cp],right=[cy,0,-sy],up=[-sy*sp,cp,-cy*sp];
 const eye=[0,1,2].map(i=>-f[i]*dist+right[i]*panX+up[i]*panY),k=1/Math.tan(fov*r/2),n=.05,z=200;
 const d=v=>-(v[0]*eye[0]+v[1]*eye[1]+v[2]*eye[2]),a=(z+n)/(n-z),b=2*z*n/(n-z),kx=k/aspect;
 const vp=[];for(let i=0;i<3;i++)vp.push(right[i]*kx,up[i]*k,-f[i]*a,f[i]);
 vp.push(d(right)*kx,d(up)*k,-d(f)*a+b,d(f)); // d(f)=-(f・eye)=奥行きの原点
 return {eye,right,up,fwd:f,k,aspect,vp};
}
// ---- 距離場 ----
function edt1(f,n,d,v,z){let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=1;q<n;q++){let s;do{const r=v[k];s=(f[q]+q*q-f[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=1e20}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const r=v[k];d[q]=(q-r)*(q-r)+f[r]}}
function edt(g,w,h){const m=Math.max(w,h),f=new Float64Array(m),d=new Float64Array(m),v=new Int32Array(m),z=new Float64Array(m+1);for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=g[y*w+x];edt1(f,h,d,v,z);for(let y=0;y<h;y++)g[y*w+x]=d[y]}for(let y=0;y<h;y++){for(let x=0;x<w;x++)f[x]=g[y*w+x];edt1(f,w,d,v,z);for(let x=0;x<w;x++)g[y*w+x]=d[x]}return g}
// inside(0〜1)の内側がマイナスになる距離（画素単位）
export function distanceField(a,w,h){
 const o=new Float64Array(w*h),i=new Float64Array(w*h),out=new Float32Array(w*h);
 for(let k=0;k<w*h;k++){const v=a[k];o[k]=v>=1?0:v<=0?1e12:Math.max(0,.5-v)**2;i[k]=v>=1?1e12:v<=0?0:Math.max(0,v-.5)**2}
 edt(o,w,h);edt(i,w,h);for(let k=0;k<w*h;k++)out[k]=Math.sqrt(o[k])-Math.sqrt(i[k]);return out;
}
// ---- 仕上げ ----
const DOWN=`in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 px;uniform float first;
void main(){vec3 c=texture(src,uv).rgb*4.;c+=texture(src,uv+px*vec2(1,1)).rgb+texture(src,uv+px*vec2(-1,1)).rgb+texture(src,uv+px*vec2(1,-1)).rgb+texture(src,uv+px*vec2(-1,-1)).rgb;c/=8.;
if(first>.5){float m=max(c.r,max(c.g,c.b));c*=smoothstep(.25,1.1,m)/max(1.,m/6.);}o=vec4(c,1);}`;
const UP=`in vec2 uv;out vec4 o;uniform sampler2D src,low;uniform vec2 px;uniform float spread;
void main(){vec3 c=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.);c+=w*texture(low,uv+px*vec2(x,y)).rgb;}o=vec4(texture(src,uv).rgb+c/16.*spread,1);}`;
const FINAL=`in vec2 uv;out vec4 o;
uniform sampler2D src,glowT,wall,photo;uniform float exposure,glow,sat,contrast,photoK;uniform vec3 back;uniform int mode,clip,raw,hasWall;uniform vec2 size;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){
 vec4 s=texture(src,uv);vec3 c;float a;
 if(raw==1){c=clamp(s.rgb,0.,1.);a=clamp(s.a,0.,1.);}
 else{
  c=max(s.rgb,0.)+texture(glowT,uv).rgb*glow;c=min(c*exposure,vec3(40));
  float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);
  float m=max(c.r,max(c.g,c.b));c+=max(m-1.,0.)*.12;
  c=mix(c,.7+.3*tanh((c-.7)/.3),step(.7,c));c=enc(c);
  if(contrast!=1.)c=clamp((c-.5*s.a)*contrast+.5*s.a,0.,1.);
  a=clamp(max(s.a,max(c.r,max(c.g,c.b))),0.,1.);
  if(a>.002)c+=(hash(gl_FragCoord.xy)-.5)/255.*a;c=clamp(c,0.,a);
 }
 if(clip>0&&hasWall==1){vec3 w=texture(wall,uv).rgb;float k=clip==1?w.g:clip==2?w.r:w.b;c*=k;a*=k;}
 if(mode==2){o=vec4(c,a);return;}
 if(mode==1){o=vec4(vec3(a),1);return;}
 vec3 b=back;if(photoK>0.){vec4 ph=texture(photo,uv);b=mix(b,ph.rgb*photoK,ph.a);}
 o=vec4(raw==1?c+back*(1.-a):c+b*(1.-a),1);
}`;
export function createPost(G){
 const {gl}=G,down=G.program(DOWN),up=G.program(UP),fin=G.program(FINAL),blank=G.texture(1,1,{fmt:'rgba8',data:new Uint8Array(4)});let chain=[],key='';
 function setup(w,h){if(key===w+'x'+h)return;key=w+'x'+h;chain.flat().forEach(t=>t.free());chain=[];let a=w,b=h;for(let i=0;i<7;i++){a=Math.max(2,a/2);b=Math.max(2,b/2);chain.push([G.target(a,b),G.target(a,b)])}}
 // mode: 0=通常 1=白黒マット 2=透過
 return function post(src,{mode=0,raw=false,clip=0,wall=null,photo=null,photoK=0,back=[0,0,0],exposure=1,glow=0,glowSize=1,sat=1,contrast=1}){
  gl.disable(gl.BLEND);const on=glow>0&&!raw;
  if(on){
   setup(src.w,src.h);let from=src;
   chain.forEach(([d],i)=>{G.pass(down,d,{src:from,px:[1/from.w,1/from.h],first:i?0:1});from=d});
   let low=from;for(let i=chain.length-2;i>=0;i--){G.pass(up,chain[i][1],{src:chain[i][0],low,px:[1/low.w,1/low.h],spread:glowSize});low=chain[i][1]}
  }
  G.pass(fin,null,{src,glowT:on?chain[0][1]:blank,wall:wall||blank,photo:photo||blank,photoK:photo?photoK:0,hasWall:wall?1:0,exposure,glow:on?glow*.45/(1+glowSize*1.6):0,sat,contrast,back,mode,clip,raw:raw?1:0,size:[G.canvas.width,G.canvas.height]});
 };
}
