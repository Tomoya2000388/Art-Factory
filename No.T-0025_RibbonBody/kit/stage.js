// 描画の共通部分: レンダラー、カメラ（Blenderのカメラ再現つき）、影、光のにじみ、合成用の出力
import * as THREE from './vendor/three.module.min.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {OCT} from './model.js?v=20261231-12';
export {THREE};

const V3=THREE.Vector3;
const FS=`precision highp float;`;
// ---------- どの作品のシェーダーからも使う関数 ----------
export const COMMON=OCT+`
uniform mat4 uM;uniform int uMode;uniform vec2 uDepthR;uniform float uTime;uniform vec2 uRes;
uniform vec3 uPal[6];uniform int uPalN;uniform vec3 uAccent;uniform int uColorBy;
#define PI 3.14159265
#define TAU 6.2831853
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
vec3 h31(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float h31s(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31s(i),h31s(i+vec3(1,0,0)),f.x),mix(h31s(i+vec3(0,1,0)),h31s(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31s(i+vec3(0,0,1)),h31s(i+vec3(1,0,1)),f.x),mix(h31s(i+vec3(0,1,1)),h31s(i+vec3(1,1,1)),f.x),f.y),f.z);}
// 発散のない流れ（なめらかな三角関数を重ねたカールノイズ）。tは角度で、2πで元に戻る
vec3 flow(vec3 p,float t){vec3 a=p,r=vec3(0);float s=1.;for(int i=0;i<3;i++){float k=float(i)*2.4;
  r+=s*vec3(cos(a.y*1.7+t+k)*1.7-sin(a.z*1.3-t+k*1.7)*1.3,cos(a.z*1.9-t+k*.6)*1.9-sin(a.x*1.5+t+k)*1.5,cos(a.x*1.6+t+k*1.3)*1.6-sin(a.y*1.4-t+k*.4)*1.4);a=a.zxy*1.9+3.1;s*=.5;}return r*.35;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 rotAx(vec3 p,vec3 k,float a){float c=cos(a),s=sin(a);return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);}
vec3 pal(float t){if(uPalN<2)return uPal[0];t=clamp(t,0.,1.)*float(uPalN-1);int i=min(int(t),uPalN-2);return mix(uPal[i],uPal[i+1],t-float(i));}
// 色の付け方: 0=元の色 1=高さ 2=ばらばら 3=部位 4=面の向き 5=流れる縞
vec3 colorize(vec3 base,vec3 p,vec3 n,float r,float part){
 if(uColorBy==1)return pal(p.y*.23+.5);if(uColorBy==2)return pal(r);if(uColorBy==3)return pal(fract(part*.381966+.1));
 if(uColorBy==4)return pal(n.x*.35+n.y*.3+.5);if(uColorBy==5)return pal(.5+.5*sin(p.y*2.2+p.x*.9+vn(p*.9)*4.-uTime));return base;}
`;
// 合成用の出力。a=不透明度
export const EMIT=`
uniform float uAdd;out vec4 oC;
void emit(vec3 c,float a){float z=1./gl_FragCoord.w;
 if(uMode==2){if(uAdd>.5&&a<.25)discard;oC=vec4(vec3(1.-clamp((z-uDepthR.x)/(uDepthR.y-uDepthR.x),0.,1.)),1.);return;}
 if(uMode==3){oC=vec4(1);return;}
 if(uAdd>.5){vec3 q=c*a;oC=vec4(q,clamp(max(q.r,max(q.g,q.b)),0.,1.));}else oC=vec4(c*a,a);}
`;
// 立体の質感と影
export const LIGHT=`
uniform highp sampler2D uShT;uniform mat4 uShM;uniform float uShK;uniform vec3 uL;uniform int uFinish;uniform float uBright;
float shadowAt(vec3 P,vec3 N){if(uShK<=0.||uMode==3)return 1.;vec3 c=(uShM*vec4(P+N*.035,1.)).xyz*.5+.5;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;
 float s=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*1.3/2048.;s+=step(c.z-.0022,texture(uShT,c.xy+o).r);}return mix(1.,s/9.,uShK);}
vec3 envM(vec3 r){float y=r.y*.5+.5;vec3 c=mix(vec3(.035,.04,.06),vec3(.42,.46,.55),smoothstep(.25,1.,y));
 c+=vec3(1.7)*smoothstep(.62,.8,dot(r,uL));c+=vec3(.75,.85,1.)*smoothstep(.16,.04,abs(r.y-.12))*smoothstep(.35,.75,-r.x);c+=vec3(1.,.9,.8)*.55*smoothstep(.09,.02,abs(r.x-.72))*smoothstep(-.3,.3,r.y+.2);return c;}
// 0=標準 1=金属 2=陶器 3=発光 4=ガラス 5=アニメ 6=ホログラム
vec4 surf(vec3 b,vec3 N,vec3 P,float glow){
 vec3 V=normalize(cameraPosition-P);if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),0.),f=pow(1.-nv,3.),sh=shadowAt(P,N),d=max(dot(N,uL),0.)*sh;vec3 H=normalize(uL+V),R=reflect(-V,N);float a=1.;vec3 c;
 vec3 amb=mix(vec3(.10,.11,.15),vec3(.34,.37,.44),N.y*.5+.5)*(.55+.45*sh);
 if(uFinish==1){vec3 e=envM(R)*(.35+.65*sh);c=b*e*1.25+mix(b,vec3(1),.5)*e*f*.9+b*.05;}
 else if(uFinish==2){c=b*(amb+d*.95)+envM(R)*(.05+.75*f)*(.4+.6*sh)+pow(max(dot(N,H),0.),90.)*sh*.9;}
 else if(uFinish==3){c=b*(.75+1.1*f);}
 else if(uFinish==4){c=b*(.18+.35*d)+envM(R)*(.12+.9*f)+b*f*.8;a=clamp(.22+f*1.1+dot(envM(R),vec3(.12)),0.,1.);}
 else if(uFinish==5){float t=max(dot(N,uL),0.)*mix(1.,sh,1.);c=b*(t>.55?1.08:t>.15?.74:.46);if(nv<.26)c=b*.12;}
 else if(uFinish==6){float l=.55+.45*sin(P.y*70.-uTime*3.);c=b*(.18+1.7*f)*(.55+.6*l);a=clamp(.12+f*1.2,0.,1.)*(.55+.45*l);}
 else{c=b*(amb+d*1.02)+pow(max(dot(N,H),0.),28.)*sh*.22+vec3(.55,.65,.9)*f*.32*(.4+.6*sh);}
 return vec4(c*uBright+glow*uAccent,a);}
`;
export const FINISHES={0:'標準',1:'金属',2:'陶器',3:'発光',4:'ガラス',5:'アニメ',6:'ホログラム'};
export const COLOR_BY={0:'元の色',1:'高さ',2:'ばらばら',3:'部位',4:'面の向き',5:'流れる縞'};

export const CAMS={front:['正面',[0,0,1]],q:['斜め',[.62,.22,.75]],side:['横',[1,.03,.05]],top:['見下ろし',[.25,.75,.65]],low:['見上げ',[.2,-.42,.88]],back:['背面',[-.3,.12,-.95]]};
const OUT={normal:0,matte:1,depth:2};

export function createStage({canvas,stencil=false,onCamera=()=>{},onLost=()=>{}}){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 const gl=renderer.getContext();
 if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw Error('この環境では描画に必要な機能（浮動小数点の描画先）を使えません。');
 renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.autoClear=false;renderer.setClearColor(0,0);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost()});
 const camera=new THREE.PerspectiveCamera(32,16/9,.05,400),controls=new OrbitControls(camera,canvas);
 camera.position.set(0,0,9);controls.enableDamping=false;controls.minDistance=.6;controls.maxDistance=80;controls.addEventListener('change',()=>{if(!quiet){free.pos.copy(camera.position);free.target.copy(controls.target);onCamera()}});
 let quiet=false;const free={pos:new V3(0,0,15.4),target:new V3};
 const u={uM:{value:new THREE.Matrix4},uMode:{value:0},uDepthR:{value:new THREE.Vector2(4,14)},uTime:{value:0},uRes:{value:new THREE.Vector2(1920,1080)},
  uPal:{value:Array.from({length:6},()=>new V3(1,1,1))},uPalN:{value:1},uAccent:{value:new V3(1,1,1)},uColorBy:{value:0},
  uShT:{value:null},uShM:{value:new THREE.Matrix4},uShK:{value:0},uL:{value:new V3(.4,.7,.6).normalize()},uFinish:{value:0},uBright:{value:1}};
 // ---- 描画先
 let W=0,H=0,main=null;const small=[];
 const rt=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,...o});
 const shadowRT=new THREE.WebGLRenderTarget(2048,2048,{depthBuffer:true,stencilBuffer:stencil,depthTexture:stencil?new THREE.DepthTexture(2048,2048,THREE.UnsignedInt248Type,undefined,undefined,undefined,undefined,undefined,undefined,THREE.DepthStencilFormat):new THREE.DepthTexture(2048,2048,THREE.UnsignedIntType),minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
 shadowRT.depthTexture.minFilter=shadowRT.depthTexture.magFilter=THREE.NearestFilter;u.uShT.value=shadowRT.depthTexture;
 const sun=new THREE.OrthographicCamera(-5,5,5,-5,.1,24);
 function resize(w,h){
  if(w===W&&h===H)return;W=w;H=h;renderer.setSize(w,h,false);main?.dispose();small.splice(0).forEach(t=>t.dispose());
  main=rt(w,h,{depthBuffer:true,stencilBuffer:stencil,samples:Math.min(renderer.capabilities.maxSamples,w*h>4.3e6?2:4)});
  for(const s of [4,8,16,32])small.push(rt(Math.ceil(w/s),Math.ceil(h/s)),rt(Math.ceil(w/s),Math.ceil(h/s)));
  u.uRes.value.set(w,h);
 }
 // ---- 画面全体にかける処理
 const quad=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)));quad.frustumCulled=false;
 const qs=new THREE.Scene;qs.add(quad);const qc=new THREE.Camera;
 const pass=(frag,uniforms)=>new THREE.RawShaderMaterial({vertexShader:`in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:FS+'in vec2 vUv;out vec4 o;'+frag,uniforms,depthTest:false,depthWrite:false,blending:THREE.NoBlending,glslVersion:THREE.GLSL3});
 const S=()=>({value:null}),down=pass(`uniform sampler2D t;uniform vec2 px;uniform float key;void main(){vec4 s=vec4(0);for(int i=0;i<4;i++)s+=max(texture(t,vUv+px*(vec2(i%2,i/2)-.5)),0.)*.25;
 float m=max(s.r,max(s.g,s.b));o=min(s*(key>0.?smoothstep(key*.45,key*1.4,m):1.),vec4(12));}`,{t:S(),px:{value:new THREE.Vector2},key:{value:0}});
 const blur=pass(`uniform sampler2D t;uniform vec2 d;void main(){vec4 s=texture(t,vUv)*.2042;s+=(texture(t,vUv+d*1.3846)+texture(t,vUv-d*1.3846))*.2966;s+=(texture(t,vUv+d*3.2308)+texture(t,vUv-d*3.2308))*.1013;o=s;}`,{t:S(),d:{value:new THREE.Vector2}});
 const comp=pass(`uniform sampler2D t,b0,b1,b2,b3;uniform float glow,wide,aIn,ca;uniform vec3 bg;uniform int mode;
 vec3 sh(vec3 c){return mix(c,.75+.25*(1.-exp(-(c-.75)*4.)),step(.75,c));}
 void main(){vec4 s=texture(t,vUv);if(ca>0.){vec2 q=(vUv-.5)*ca;s.r=texture(t,vUv+q).r;s.b=texture(t,vUv-q).b;}
 vec4 w=mix(vec4(.5,.32,.14,.04),vec4(.12,.22,.33,.33),wide);vec3 g=(texture(b0,vUv)*w.x+texture(b1,vUv)*w.y+texture(b2,vUv)*w.z+texture(b3,vUv)*w.w).rgb*glow;
 float a=clamp(s.a,0.,1.);if(aIn>.5)g*=a;vec3 c=sh(max(s.rgb+g,0.));float m=max(g.r,max(g.g,g.b));float A=aIn>.5?a:clamp(a+(1.-a)*min(m,1.),0.,1.);
 if(mode==1)o=vec4(vec3(A),1.);else if(mode==2)o=vec4(s.rgb,1.);else if(mode==3)o=vec4(min(c,vec3(A)),A);else o=vec4(bg*(1.-A)+c,1.);}`,
  {t:S(),b0:S(),b1:S(),b2:S(),b3:S(),glow:{value:0},wide:{value:.5},aIn:{value:0},ca:{value:0},bg:{value:new V3},mode:{value:0}});
 function run(mat,target){quad.material=mat;renderer.setRenderTarget(target);renderer.render(qs,qc)}
 // ---- 色
 const hex=(h,v)=>v.set(parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255);
 function apply(s){
  s.colors.slice(0,6).forEach((c,i)=>hex(c,u.uPal.value[i]));u.uPalN.value=Math.min(6,s.colors.length);hex(s.accent||'#FFFFFF',u.uAccent.value);
  u.uColorBy.value=+s.colorBy||0;u.uFinish.value=+s.finish||0;u.uBright.value=s.bright??1;u.uShK.value=s.shadow||0;
  const a=(s.lightA??35)*Math.PI/180,e=(s.lightE??45)*Math.PI/180;u.uL.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).normalize();
 }
 // ---- カメラ。長い辺の画角を基準に、レンズシフトも含めて投影行列を作る
 function project(tanX,sx,sy){
  const a=W/H,n=.05,f=400,ty=tanX/a,m=camera.projectionMatrix;
  // Blenderのシフトは長い辺の長さが単位
  const kx=2*sx*(a>=1?1:1/a),ky=2*sy*(a>=1?a:1);
  m.set(1/tanX,0,kx,0, 0,1/ty,ky,0, 0,0,-(f+n)/(f-n),-2*f*n/(f-n), 0,0,-1,0);camera.projectionMatrixInverse.copy(m).invert();
 }
 const qa=new THREE.Quaternion,qb=new THREE.Quaternion;
 // s=設定, T=時間, cam=ファイルのカメラ, ct=カメラの時刻（コマ）
 function placeCamera(s,T,cam,ct){
  const a=W/H;
  if(s.camMode==='file'&&cam){
   const x=Math.min(cam.n-1,Math.max(0,ct)),i=Math.min(cam.n-1,Math.floor(x)),j=Math.min(cam.n-1,i+1),k=x-i;
   camera.position.fromArray(cam.pos,i*3).lerp(new V3().fromArray(cam.pos,j*3),k);qa.fromArray(cam.quat,i*4);qb.fromArray(cam.quat,j*4);camera.quaternion.copy(qa.slerp(qb,k));
   // 書き出しサイズの比がファイルと違うときは、長い辺の画角を守る
   const tanX=cam.aspect>=1?(a>=1?cam.tanX:cam.tanX*a):(a>=1?cam.tanX/cam.aspect:cam.tanX/cam.aspect*a);
   camera.updateMatrixWorld();project(tanX,cam.shift[0]+s.shiftX,cam.shift[1]+s.shiftY);return;
  }
  const off=new V3().subVectors(free.pos,free.target),ph=T.cycle(1/s.camPeriod)*Math.PI*2;
  if(s.autoCam==='turn')off.applyAxisAngle(new V3(0,1,0),ph);
  if(s.autoCam==='sway')off.applyAxisAngle(new V3(0,1,0),Math.sin(ph)*s.camAmt*.9);
  if(s.autoCam==='push')off.multiplyScalar(1-(.5-.5*Math.cos(ph))*s.camAmt*.8);
  if(s.autoCam==='orbit'){const r=off.length();off.applyAxisAngle(new V3(0,1,0),ph);off.y+=Math.sin(ph)*r*s.camAmt*.5;off.setLength(r)}
  camera.position.copy(free.target).add(off);camera.up.set(0,1,0);camera.lookAt(free.target);camera.updateMatrixWorld();
  const t=Math.tan(s.fov*Math.PI/360);project(a>=1?t:t*a,s.shiftX,s.shiftY);
 }
 function setCamera(pos,target){quiet=true;free.pos.fromArray(pos);free.target.fromArray(target||[0,0,0]);camera.position.copy(free.pos);controls.target.copy(free.target);camera.up.set(0,1,0);controls.update();quiet=false;onCamera()}
 // 操作の基準を、自動カメラで動いた後の位置ではなく、設定した位置に戻してから反映する
 function syncControls(on){controls.enabled=on;if(on){quiet=true;camera.position.copy(free.pos);controls.target.copy(free.target);camera.lookAt(free.target);controls.update();quiet=false}}
 // ---- 1コマ描く。mode: normal / matte / depth / alpha
 function render(scene,s,mode='normal',opt={}){
  const key=keyColor(s.background)&&mode!=='alpha',m=OUT[mode]||0,range=opt.range||4.2,dist=camera.position.length();
  u.uDepthR.value.set(Math.max(.1,dist-range),dist+range);
  if(u.uShK.value>0&&m!==2&&!opt.noShadow){
   const L=u.uL.value,r=opt.shadowR||5.4;sun.left=sun.bottom=-r;sun.right=sun.top=r;sun.position.copy(L).multiplyScalar(12);sun.up.set(0,Math.abs(L.y)>.98?0:1,Math.abs(L.y)>.98?1:0);sun.lookAt(0,0,0);sun.updateProjectionMatrix();sun.updateMatrixWorld();
   u.uShM.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse.copy(sun.matrixWorld).invert());u.uMode.value=3;
   const hold=u.uShT.value;u.uShT.value=null;renderer.setRenderTarget(shadowRT);renderer.clear();renderer.render(scene,sun);u.uShT.value=hold;
  }
  u.uMode.value=m===2?2:0;renderer.setRenderTarget(main);renderer.clear();renderer.render(scene,camera);
  const c=comp.uniforms,g=m===2?0:s.glow||0;
  if(g>0){
   let src=main;for(let i=0;i<4;i++){const A=small[i*2],B=small[i*2+1];down.uniforms.t.value=src.texture;down.uniforms.px.value.set(1.4/src.width,1.4/src.height).multiplyScalar(i?1:2);down.uniforms.key.value=i?0:s.glowKey??.35;run(down,A);
    for(let j=0;j<(i>1?2:1);j++){blur.uniforms.t.value=A.texture;blur.uniforms.d.value.set((1+j)/A.width,0);run(blur,B);blur.uniforms.t.value=B.texture;blur.uniforms.d.value.set(0,(1+j)/A.height);run(blur,A)}src=A;c['b'+i].value=A.texture}
  }else for(let i=0;i<4;i++)c['b'+i].value=small[i*2].texture;
  c.t.value=main.texture;c.glow.value=g*1.5;c.wide.value=s.glowWide??.5;c.aIn.value=key?1:0;c.ca.value=m===0?(s.ca||0)*.02:0;hex(s.background,c.bg.value);c.mode.value=mode==='alpha'?3:m;
  renderer.setRenderTarget(null);renderer.clear();run(comp,null);
 }
 // 共通のユニフォームを共有するマテリアル。add=加算合成
 function material({vertex,fragment,uniforms={},add=false,side=THREE.DoubleSide,depthWrite=!add,depthTest=true,transparent=true,defines={}}){
  const D=Object.entries(defines).map(([k,v])=>`#define ${k} ${v}\n`).join('');
  const m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,
   vertexShader:'precision highp float;precision highp int;precision highp sampler2D;\n'+D+'uniform mat4 projectionMatrix,viewMatrix;uniform vec3 cameraPosition;\n'+COMMON+vertex,
   fragmentShader:'precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;\n'+D+'uniform vec3 cameraPosition;uniform mat4 projectionMatrix,viewMatrix;\n'+COMMON+EMIT+LIGHT+fragment,
   uniforms:{...u,uAdd:{value:add?1:0},...uniforms},side,depthWrite,depthTest,transparent,
   blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor});
  return m;
 }
 return {THREE,renderer,camera,controls,u,resize,apply,placeCamera,setCamera,syncControls,render,material,free,get width(){return W},get height(){return H}};
}
export function keyColor(h){const r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);return g>90&&g>r*1.4&&g>b*1.4?'green':b>90&&b>r*1.4&&b>g*1.4?'blue':''}
