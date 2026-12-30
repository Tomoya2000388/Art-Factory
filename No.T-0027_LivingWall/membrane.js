// 壁の膜。モデルを正面から見た奥行きを「障害物」にして、膜がそれに触れて張った形をGPUで解く。
// 前のコマに頼らないので、どのコマから描いても同じ形になる
import {THREE} from './base/kit.js?v=20261231-11';
const pass=(fs,u)=>new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;precision highp sampler2D;\n'+fs,uniforms:Object.fromEntries(Object.entries(u).map(([k,v])=>[k,{value:v}])),depthTest:false,depthWrite:false,blending:THREE.NoBlending});
export const NOISE=`float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}`;
export class Membrane{
 constructor(renderer,w,W){
  this.r=renderer;this.w=w;this.W=W;this.H=Math.round(W*10/w);const mk=(x,y,type=THREE.FloatType,format=THREE.RedFormat,filter=THREE.NearestFilter,depth=false)=>new THREE.WebGLRenderTarget(x,y,{type,format,minFilter:filter,magFilter:filter,depthBuffer:depth,generateMipmaps:false});
  this.raw=mk(W,this.H,THREE.FloatType,THREE.RedFormat,THREE.NearestFilter,true);this.lv=[];for(let x=W,y=this.H,i=0;i<7&&y>=8;i++,x=Math.ceil(x/2),y=Math.ceil(y/2))this.lv.push({w:x,h:y,o:mk(x,y),a:mk(x,y),b:mk(x,y)});
  this.out=mk(W,this.H,THREE.HalfFloatType,THREE.RGBAFormat,THREE.LinearFilter);this.probe=mk(192,Math.round(1920/w),THREE.FloatType,THREE.RGBAFormat,THREE.NearestFilter,true);
  this.cam=new THREE.OrthographicCamera(-w/2,w/2,5,-5,.1,200);this.cam.position.z=60;this.cam.layers.set(1);this.cam.updateMatrixWorld();
  this.depth=new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:'#include <common>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\nvarying float z;void main(){\n#include <morphinstance_vertex>\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>\nvec4 q=modelMatrix*vec4(transformed,1.);z=q.z;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'varying float z;void main(){gl_FragColor=vec4(max(z,0.),0.,0.,1.);}'});
  this.qs=new THREE.Scene();this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.qs.add(this.q);this.qc=new THREE.Camera();
  // うねり（なめらかな波）と、文字・ロゴの浮き出しを足す
  this.combine=pass(NOISE+`uniform sampler2D t,img;uniform vec2 px,wh;uniform vec4 sw;uniform vec3 im;uniform float cyc;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float h=texelFetch(t,p,0).r;vec2 uv=gl_FragCoord.xy*px,x=(uv-.5)*wh;
 if(sw.x>0.){vec2 c=vec2(cos(cyc),sin(cyc))*sw.z;float a=n3(vec3(x*sw.y+c,c.y*1.3+7.)),b=n3(vec3(x*sw.y*2.1-c.yx,c.x+3.));h=max(h,sw.x*smoothstep(.38,.95,a*.72+b*.28)*1.5);}
 if(im.x>0.){float a=texture2D(img,uv).r,e=smoothstep(0.,.25,im.y*1.5-uv.x*im.z-(1.-im.z)*.25);h=max(h,a*im.x*e);}
 gl_FragColor=vec4(h,0.,0.,1.);}`,{t:null,img:null,px:new THREE.Vector2(1/W,1/this.H),wh:new THREE.Vector2(w,10),sw:new THREE.Vector4,im:new THREE.Vector3,cyc:0});
  this.down=pass('uniform sampler2D t;void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2,m=textureSize(t,0)-1;float h=0.;for(int i=0;i<4;i++)h=max(h,texelFetch(t,min(p+ivec2(i&1,i>>1),m),0).r);gl_FragColor=vec4(h,0.,0.,1.);}',{t:null});
  this.up=pass('uniform sampler2D t,o;void main(){vec2 p=gl_FragCoord.xy*.5-.5;ivec2 i=ivec2(floor(p)),m=textureSize(t,0)-1;vec2 f=p-vec2(i);\n#define S(a,b) texelFetch(t,clamp(i+ivec2(a,b),ivec2(0),m),0).r\nfloat h=mix(mix(S(0,0),S(1,0),f.x),mix(S(0,1),S(1,1),f.x),f.y);gl_FragColor=vec4(max(h,texelFetch(o,ivec2(gl_FragCoord.xy),0).r),0.,0.,1.);}',{t:null,o:null});
  // 膜の釣り合い。周りの平均へ寄り、障害物より下には行けない
  this.relax=pass('uniform sampler2D t,o;uniform float k;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(t,0)-1;\n#define S(a,b) texelFetch(t,clamp(p+ivec2(a,b),ivec2(0),m),0).r\nfloat h=(S(1,0)+S(-1,0)+S(0,1)+S(0,-1))*.2+(S(1,1)+S(-1,1)+S(1,-1)+S(-1,-1))*.05;gl_FragColor=vec4(max(h*k,texelFetch(o,p,0).r),0.,0.,1.);}',{t:null,o:null,k:1});
  this.soft=pass('uniform sampler2D t;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(t,0)-1;\n#define S(a,b) texelFetch(t,clamp(p+ivec2(a,b),ivec2(0),m),0).r\ngl_FragColor=vec4(S(0,0)*.25+(S(1,0)+S(-1,0)+S(0,1)+S(0,-1))*.125+(S(1,1)+S(-1,1)+S(1,-1)+S(-1,-1))*.0625,0.,0.,1.);}',{t:null});
  this.fin=pass('uniform sampler2D t,o;uniform float dx;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(t,0)-1;\n#define S(a,b) texelFetch(t,clamp(p+ivec2(a,b),ivec2(0),m),0).r\nfloat h=S(0,0),q=texelFetch(o,p,0).r;gl_FragColor=vec4((S(1,0)-S(-1,0))/dx*.5,(S(0,1)-S(0,-1))/dx*.5,h,smoothstep(.16,.02,h-q)*smoothstep(.02,.12,q));}',{t:null,o:null,dx:w/W});
 }
 run(m,to,u){for(const k in u)m.uniforms[k].value=u[k];this.q.material=m;this.r.setRenderTarget(to);this.r.render(this.qs,this.qc)}
 depthTo(scene,to){const r=this.r,a=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;scene.overrideMaterial=this.depth;r.setRenderTarget(to);r.setClearColor(0,0);r.clear(true,true,false);r.render(scene,this.cam);scene.overrideMaterial=null;r.shadowMap.autoUpdate=a}
 // L: 張りの広がり（長さ）、soft: 壁の厚み（なめらかさ）
 solve(scene,L,soft,thumb){
  const v=this.lv;this.depthTo(scene,this.raw);this.run(this.combine,v[0].o,{t:this.raw.texture});for(let i=1;i<v.length;i++)this.run(this.down,v[i].o,{t:v[i-1].o.texture});
  let h=v.at(-1).o;for(let i=v.length-1;i>=0;i--){const q=v[i],dx=this.w/q.w,k=1/(1+dx*dx*.3/(L*L));if(i<v.length-1){this.run(this.up,q.a,{t:h.texture,o:q.o.texture});h=q.a}for(let n=i?16:thumb?12:22;n--;){const to=h===q.a?q.b:q.a;this.run(this.relax,to,{t:h.texture,o:q.o.texture,k});h=to}}
  const q=v[0];for(let n=soft;n--;){const to=h===q.a?q.b:q.a;this.run(this.soft,to,{t:h.texture});h=to}this.run(this.fin,this.out,{t:h.texture,o:q.o.texture});
 }
 dispose(){for(const t of [this.raw,this.out,this.probe,...this.lv.flatMap(q=>[q.o,q.a,q.b])])t.dispose();for(const m of [this.depth,this.combine,this.down,this.up,this.relax,this.soft,this.fin])m.dispose();this.q.geometry.dispose()}
}
