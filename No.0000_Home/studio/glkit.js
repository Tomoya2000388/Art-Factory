// WebGL2の小さな道具箱（workbench.jsと組み合わせて使う）。外部ライブラリは使わない。
import {createPreviewScale} from './preview-scale.js?v=20261231-13';
export function createGL(canvas=document.createElement('canvas'),{antialias=false}={}){
 createPreviewScale(canvas);// 「プレビューの画質」に合わせて、画面と同じ大きさの描き込み先だけを小さくする
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 if(!gl)throw Error('このブラウザではWebGL2を利用できません。');
 const float=!!gl.getExtension('EXT_color_buffer_float'),half=float||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
 const vao=gl.createVertexArray();
 const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error('シェーダーのエラー：'+gl.getShaderInfoLog(s));return s};
 const QUAD='#version 300 es\nout vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}';
 const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n';
 function program(fs,vs){
  const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,vs?HEAD+vs:QUAD));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,HEAD+fs));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error('シェーダーのエラー：'+gl.getProgramInfoLog(p));
  const map={};let unit=0;for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const u=gl.getActiveUniform(p,i),name=u.name.replace(/\[0\]$/,''),sampler=[gl.SAMPLER_2D,gl.SAMPLER_2D_SHADOW].includes(u.type);map[name]={type:u.type,size:u.size,at:gl.getUniformLocation(p,u.name),unit:sampler?unit++:0}}
  return {p,use(values={}){
   gl.useProgram(p);
   for(const [k,v] of Object.entries(values)){const u=map[k];if(!u||v==null)continue;
    switch(u.type){
     case gl.FLOAT:u.size>1?gl.uniform1fv(u.at,v):gl.uniform1f(u.at,v);break;case gl.INT:case gl.BOOL:gl.uniform1i(u.at,v);break;
     case gl.FLOAT_VEC2:gl.uniform2fv(u.at,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(u.at,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(u.at,v);break;
     case gl.FLOAT_MAT3:gl.uniformMatrix3fv(u.at,false,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(u.at,false,v);break;
     default:gl.activeTexture(gl.TEXTURE0+u.unit);gl.bindTexture(gl.TEXTURE_2D,v.tex||v);gl.uniform1i(u.at,u.unit);
    }}
   return this}};
 }
 const FORMAT={rgba8:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE],rgba16f:[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT],rgba32f:[gl.RGBA32F,gl.RGBA,gl.FLOAT],r8:[gl.R8,gl.RED,gl.UNSIGNED_BYTE]};
 function texture(w,h,format='rgba8',{linear=true,repeat=false,data=null}={}){
  const tex=gl.createTexture(),[i,f,t]=FORMAT[format];gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,data);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,linear?gl.LINEAR:gl.NEAREST],[gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST],[gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return {tex,w,h,set(data){gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,f,t,data)},free(){gl.deleteTexture(tex)}};
 }
 function target(w,h,format='rgba8',opts){
  if(format!=='rgba8'&&!half)throw Error('この端末のGPUは、計算用の描画に対応していません。');if(format==='rgba32f'&&!float)format='rgba16f';
  const t=texture(w,h,format,opts),fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.tex,0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  return {...t,fbo,free(){gl.deleteFramebuffer(fbo);gl.deleteTexture(t.tex)}};
 }
 // 前のコマを読みながら次のコマを書く、2枚1組の絵
 function pair(w,h,format,opts){let a=target(w,h,format,opts),b=target(w,h,format,opts);return {w,h,get read(){return a},get write(){return b},swap(){[a,b]=[b,a]},free(){a.free();b.free()}}}
 // 画像・動画・canvasをテクスチャにする（上下は画面と同じ向き。上がv=0ではなくv=1）
 function image(){
  const tex=gl.createTexture();let w=0,h=0;gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  return {tex,get w(){return w},get h(){return h},set(src,{mipmap=false,repeat=false}={}){w=src.videoWidth||src.width;h=src.videoHeight||src.height;gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mipmap?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);if(mipmap)gl.generateMipmap(gl.TEXTURE_2D);return this}};
 }
 const bind=(to,w,h)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.fbo:null);gl.viewport(0,0,w||(to?to.w:canvas.width),h||(to?to.h:canvas.height))};
 // 画面いっぱいに1回描く
 function pass(prog,values,to=null){bind(to);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.bindVertexArray(vao);prog.use(values);gl.drawArrays(gl.TRIANGLES,0,3)}
 return {gl,canvas,program,texture,target,pair,image,pass,bind,half,float,resize(w,h){canvas.width=w;canvas.height=h}};
}
export const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+17.17));}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
`;
// 1〜6色の配色をシェーダーで読む。uniform: pal[6], palN
export const PALETTE=`uniform vec3 pal[6];uniform int palN;
vec3 palette(float t){if(palN==1)return pal[0];float x=clamp(t,0.,1.)*float(palN-1);int i=min(int(x),palN-2);return mix(pal[i],pal[i+1],x-float(i));}
vec3 paletteLoop(float t){if(palN==1)return pal[0];float x=fract(t)*float(palN);int i=int(x)%palN;return mix(pal[i],pal[(i+1)%palN],x-floor(x));}
`;
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
export const rgb=hex;
export function paletteUniform(colors){const a=new Float32Array(18);colors.slice(0,6).forEach((c,i)=>a.set(hex(c),i*3));return {pal:a,palN:Math.min(6,colors.length)}}
