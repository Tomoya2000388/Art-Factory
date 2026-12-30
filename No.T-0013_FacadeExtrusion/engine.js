// 押し出しの描画エンジン（WebGL2）。窓と壁の区画を1つずつ「柱」にして、影・回り込みの陰・漏れる光を付ける
// 座標はAfter Effectsと同じく x右・y下・z奥。壁は z=0 で、押し出すと手前（zがマイナス）へ動く
// 視点は壁の正面 z=-D。押し出していない面は、視点を動かしても必ず元の画素の位置に写る
import {edgeDistance,orderKeys,rnd} from './building.js?v=20261231-11';
import {amount} from './motion.js?v=20261231-11';
export const OUTPUTS=['normal','shade','light','depth','ids','windows'];
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),TAU=Math.PI*2;
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
`;
const PLACE=`layout(location=0) in vec3 aP;layout(location=1) in vec2 aN;layout(location=2) in vec2 aI;
uniform sampler2D uData;uniform float uDeep;uniform vec2 uSize;
flat out vec4 vA,vB,vR;flat out int vT;out vec3 vP,vN;out vec2 vU;
vec3 place(){int id=int(aI.x);vT=int(aI.y);vA=texelFetch(uData,ivec2(0,id),0);vB=texelFetch(uData,ivec2(1,id),0);vR=texelFetch(uData,ivec2(2,id),0);vU=aP.xy;
 bool cap=vT<2;vec3 n=cap?vec3(0,0,-1):vec3(aN,0),p=vec3(aP.xy,aP.z*uDeep);
 if(vT<5){float a=vA.y,b=vA.z;mat3 X=mat3(1,0,0,0,cos(a),sin(a),0,-sin(a),cos(a)),Y=mat3(cos(b),0,-sin(b),0,1,0,sin(b),0,cos(b));mat3 M=Y*X;vec3 c=vec3(vB.xy,0);p=M*(p-c)+c;n=M*n;p.z-=vA.x;}
 vP=p;vN=n;return p;}
`;
const VS=HEAD+PLACE+`uniform vec4 uView;
void main(){vec3 p=place();float D=uView.z,d=D+p.z,w=d/D,n=D*.02,f=D*6.;vec2 q=2.*(uView.xy*w+p.xy-uView.xy)/uSize;
 float bias=vT==1?8e-5:vT==0?6e-5:vT<5?-3e-4:0.;gl_Position=vec4(q.x-w,w-q.y,((f+n)*d-2.*f*n)/(f-n)/D-bias*w,w);}`;
const LIGHT=`uniform vec3 uLamp;uniform float uRange;
vec4 lampClip(vec3 p){float L=uLamp.z,w=(p.z+L)/L;vec2 q=uLamp.xy+(p.xy-uLamp.xy)/w,s=(q/uSize+.1)/1.2*2.-1.;float n=.03,f=(uRange+L)/L*1.1;return vec4(s*w,((f+n)*w-2.*f*n)/(f-n),w);}
`;
const SHADOW_VS=HEAD+PLACE+LIGHT+`void main(){gl_Position=lampClip(place());}`;
// 面の切り抜き。窓は黒い部分、壁は「窓でも外でもない所」。境目は画素より細かい割合で返す
const COVER=`uniform sampler2D uMask;
float cover(int t,vec2 u,out vec4 m){m=texture(uMask,u/uSize);float o=1.-m.r;if(t==1)return m.g*step(.02,o);if(t==0)return clamp((1.-m.g)*2.,0.,1.)*step(.02,o);if(t==3)return step(m.g,.5)*step(.5,o);return 1.;}
`;
const SHADOW_FS=HEAD+`uniform vec2 uSize;in vec2 vU;flat in int vT;`+COVER+`void main(){vec4 m;if(cover(vT,vU,m)<.5)discard;}`;
const HEIGHT_VS=HEAD+PLACE+`uniform float uTop;void main(){vec3 p=place();gl_Position=vec4(p.xy/uSize*2.-1.,p.z/uTop,1);}`;
const HEIGHT_FS=HEAD+`uniform vec2 uSize;uniform float uUp,uDown;uniform vec3 uCol[6];uniform int uCols;in vec2 vU;in vec3 vP;flat in int vT;flat in vec4 vA,vB;out vec4 o;`+COVER+`
vec3 ramp(float t){float p=clamp(t,0.,1.)*float(uCols-1);int i=int(min(floor(p),float(max(uCols-2,0))));return mix(uCol[i],uCol[min(i+1,uCols-1)],p-float(i));}
void main(){vec4 m;if(cover(vT,vU,m)<.5)discard;o=vec4(ramp(vB.z)*vA.w,clamp((uDown-vP.z)/(uUp+uDown),0.,1.));}`;
const FS=HEAD+`in vec3 vP,vN;in vec2 vU;flat in vec4 vA,vB,vR;flat in int vT;
layout(location=0) out vec4 oBase;layout(location=1) out vec4 oLight;
uniform vec2 uSize;uniform sampler2D uTex,uAo,uGlowMap;uniform sampler2DShadow uShadow;uniform vec4 uView,uFit,uK,uEdge,uWin;uniform vec3 uCol[6],uFace[6],uSide,uWindow,uLampCol,uBack;uniform int uCols,uFaces,uMode,uSkin,uWinSkin;uniform float uUp,uDown,uSoft,uFall,uAmb,uSeed;
`+COVER+LIGHT+`
vec3 ramp(float t){float p=clamp(t,0.,1.)*float(uCols-1);int i=int(min(floor(p),float(max(uCols-2,0))));return mix(uCol[i],uCol[min(i+1,uCols-1)],p-float(i));}
vec3 face(float t){float p=clamp(t,0.,1.)*float(uFaces-1);int i=int(min(floor(p),float(max(uFaces-2,0))));return mix(uFace[i],uFace[min(i+1,uFaces-1)],p-float(i));}
void main(){
 vec4 m;float a=cover(vT,vU,m);if(a<.004)discard;bool cap=vT<2,win=vT==1||vT==2;vec3 N=normalize(vN);
 if(!cap&&vT<6&&!gl_FrontFacing)discard;
 if(uMode==3){float g=clamp((uDown-vP.z)/(uUp+uDown),0.,1.);oBase=vec4(vec3(vT==6?0.:g),a);oLight=vec4(0);return;}
 if(uMode==4){float h=fract(vB.w*7.13+vB.z*.31);vec3 c=.35+.65*clamp(abs(fract(h+vec3(0,2./3.,1./3.))*6.-3.)-1.,0.,1.);oBase=vec4(vT>4?vec3(0):c*(win?1.:.55)*(cap?1.:.6),a);oLight=vec4(0);return;}
 if(uMode==5){oBase=vec4(vec3(win?1.:0.),a);oLight=vec4(0);return;}
 vec3 tint=ramp(vB.z),c=uSide;float line=m.b;
 if(vT==6)c=uBack;
 else if(cap){
  if(win&&uWinSkin==1)c=uWindow;
  else if(uSkin==0)c=face(0.);
  else if(uSkin==1){vec4 t=texture(uTex,(vU-uFit.xy)/uFit.zw);c=t.rgb;}
  else c=face(vB.z);
 }
 if(uMode==1)c=vec3(1);
 // 光：点光源からの向き・距離・影
 vec3 lp=vec3(uLamp.xy,-uLamp.z),tl=lp-vP;float ld=length(tl);vec3 l=tl/ld;float nd=max(dot(N,l),0.),sh=1.;
 if(uK.y>0.&&nd>0.){
  vec4 q=lampClip(vP+N*(3.+7.*(1.-nd))*uSize.y/1080.+vec3(0,0,-1.5));vec3 s=q.xyz/q.w*.5+.5;float r=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  if(s.x>0.&&s.y>0.&&s.x<1.&&s.y<1.){float v=0.;for(int i=0;i<22;i++){float f=float(i),k=sqrt((f+.5)/22.),t=f*2.39996+r;v+=texture(uShadow,vec3(s.xy+vec2(cos(t),sin(t))*k*uSoft,s.z-.0006-.0016*(1.-nd)));}sh=mix(1.,v/22.,uK.y);}
 }
 // まわりより低い所ほど暗くする（回り込みの陰）
 vec4 near=texture(uGlowMap,vP.xy/uSize),wide=texture(uAo,vP.xy/uSize);float own=clamp((uDown-vP.z)/(uUp+uDown),0.,1.),ao=1.-uK.z*clamp((near.a-own)*1.5+(wide.a-own)*1.1,0.,.92);
 float R0=length(uSize)*.42,fall=mix(1.,1.5/(1.+ld*ld/(R0*R0)*1.7),uFall),lit=uAmb*ao+(1.25-uAmb*.55)*nd*sh*fall*(.35+.65*ao);
 vec3 shade=mix(vec3(1),vec3(uAmb*ao)+uLampCol*(lit-uAmb*ao),uK.x);if(uMode==1)shade=vec3(lit);
 // 光るもの：領域のふち、Lineの線、窓明かり、すき間から漏れる光
 vec3 e=vec3(0);float g=vA.w;
 if(cap){
  float d=win?m.a*63.:min(m.a*63.,min(min(vU.x-vR.x,vR.z-vU.x),min(vU.y-vR.y,vR.w-vU.y)));
  e+=tint*(exp(-max(d-uEdge.y,0.)*1.1)*uEdge.x*(.25+.75*g)+line*uEdge.z*(.35+.65*g));
  if(win){vec2 r=(vU-vR.xy)/max(vR.zw-vR.xy,vec2(1));float room=.62+.38*r.y+.25*exp(-dot(r-vec2(.5,.85),r-vec2(.5,.85))*7.);e+=tint*uWin.x*mix(1.,g,uWin.y)*room*(1.-line*.8);}
  e+=near.rgb*uEdge.w*max(0.,near.a-own)*2.6;
 }else if(vT<5)e+=tint*uEdge.w*exp(-abs(vP.z)/(uUp+uDown+1.)*3.2)*(.2+.8*g)*(vT==4?1.2:1.);
 else if(vT==6)e+=near.rgb*uEdge.w*1.3;
 oBase=vec4(uMode==0?c*shade*.5:c*shade*.8,a);oLight=vec4(uMode==1?vec3(0):e*.5,a);
}`;
const QUAD=`#version 300 es
out vec2 vUv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;vUv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const BLUR=HEAD+`in vec2 vUv;out vec4 o;uniform sampler2D uT;uniform vec2 uStep;void main(){vec4 c=vec4(0);float s=0.;for(int i=-8;i<=8;i++){float w=exp(-float(i*i)/26.);c+=texture(uT,vUv+uStep*float(i))*w;s+=w;}o=c/s;}`;
const FINAL=HEAD+`in vec2 vUv;out vec4 o;uniform sampler2D uBase,uLight,uG1,uG2,uMask;uniform float uBloom,uGain;uniform int uMode;uniform bool uHide;
void main(){vec3 l=texture(uLight,vUv).rgb*2.+(texture(uG1,vUv).rgb*1.3+texture(uG2,vUv).rgb*1.5)*uBloom,b=texture(uBase,vUv).rgb*uGain*2.;vec4 m=texture(uMask,vec2(vUv.x,1.-vUv.y));
 b=mix(b,vec3(.72)+.28*(1.-exp(-(b-.72)/.28)),step(.72,b));vec3 c=uMode==0?b+l:uMode==2?l:texture(uBase,vUv).rgb;if(uMode==0||uMode==2){float k=max(c.r,max(c.g,c.b));c=c/max(1.,k)+vec3(max(0.,k-1.)*.22);}
 c=clamp(c,0.,1.)*(1.-m.r);if(uHide)c*=1.-m.g;float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;o=vec4(c+n/255.*step(.002,c),1);}`;

export function createEngine({canvas,onLost}){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(!gl)throw Error('このブラウザではWebGL2を利用できません。');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost?.()});
 gl.getExtension('EXT_color_buffer_float');const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const program=(vs,fs)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]=[gl.getUniformLocation(p,a.name),a.type,a.size]}return {p,u}};
 // 型を見てuniformを設定する。シェーダーで使われないものは無視する
 const use=(g,v)=>{gl.useProgram(g.p);for(const [k,x] of Object.entries(v)){const e=g.u[k];if(!e)continue;const [l,t]=e;if(t===gl.FLOAT)gl.uniform1f(l,x);else if(t===gl.FLOAT_VEC2)gl.uniform2fv(l,x);else if(t===gl.FLOAT_VEC3)gl.uniform3fv(l,x);else if(t===gl.FLOAT_VEC4)gl.uniform4fv(l,x);else gl.uniform1i(l,x)}};
 const main=program(VS,FS),shadow=program(SHADOW_VS,SHADOW_FS),height=program(HEIGHT_VS,HEIGHT_FS),blur=program(QUAD,BLUR),final=program(QUAD,FINAL);
 const vao=gl.createVertexArray(),empty=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);[[3,0],[2,12],[2,20]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o)});
 const texture=(w,h,f,filter=gl.LINEAR)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,w,h);wrap(filter);return t};
 const wrap=f=>{for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,f);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)};
 const target=t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f};
 const bind=(...t)=>t.forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});
 const SW=2048,SH=2048,depth=texture(SW,SH,gl.DEPTH_COMPONENT24);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
 const shadowF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shadowF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 const dataTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,dataTex);wrap(gl.NEAREST);
 let W=0,H=0,R=null,b=null,mask=null,media=null,mesh='',count=0,items=[],keyed='';
 function resize(w,h){
  if(R){R.tex.forEach(t=>gl.deleteTexture(t));R.fbo.forEach(f=>gl.deleteFramebuffer(f));R.rb.forEach(r=>gl.deleteRenderbuffer(r))}
  W=canvas.width=w;H=canvas.height=h;const n=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)),buf=(f,s,x,y)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,f,x,y);return r},ms=gl.createFramebuffer();
  const rb=[gl.RGBA8,gl.RGBA8,gl.DEPTH_COMPONENT24].map(f=>buf(f,n,W,H));gl.bindFramebuffer(gl.FRAMEBUFFER,ms);[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1,gl.DEPTH_ATTACHMENT].forEach((a,i)=>gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,rb[i]));
  const T=(k,f=gl.RGBA8)=>{const w=Math.max(1,W/k|0),h=Math.max(1,H/k|0),t=texture(w,h,f);return {t,f:target(t),w,h}};
  const base=T(1),light=T(1),g=[T(4),T(4),T(16),T(16)],hm=[T(4),T(4),T(4),T(16),T(16)],hd=buf(gl.DEPTH_COMPONENT24,0,hm[0].w,hm[0].h);gl.bindFramebuffer(gl.FRAMEBUFFER,hm[0].f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,hd);rb.push(hd);
  const all=[base,light,...g,...hm];R={ms,rb,base,light,g,hm,tex:all.map(x=>x.t),fbo:[ms,...all.map(x=>x.f)]};
 }
 function setBuilding(next){
  b=next;resize(b.W,b.H);const n=W*H,{outside,black,line}=b.masks,d=edgeDistance(b),m=new Uint8Array(n*4);
  for(let i=0;i<n;i++){m[i*4]=outside[i];m[i*4+1]=black[i];m[i*4+2]=outside[i]>20?0:line[i];m[i*4+3]=Math.min(255,d[i]/63*255)}
  gl.deleteTexture(mask);mask=texture(W,H,gl.RGBA8);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,m);mesh='';keyed='';if(!media)setMedia('tex',null,1,1);
 }
 function setMedia(_,source,w,h){
  if(!media){media={tex:gl.createTexture(),w:1,h:1}}gl.bindTexture(gl.TEXTURE_2D,media.tex);if(source)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,source);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([200,200,205,255]));
  media.w=w;media.h=h;gl.generateMipmap(gl.TEXTURE_2D);wrap(gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
 }
 // 番号0は動かない枠。1〜が窓、その後が壁の区画
 function build(S){
  const sig=[S.walls,S.tile].join();if(sig===mesh)return;mesh=sig;keyed='';
  const cells=b.cells(S.walls,b.h/S.tile),out=[];items=[...b.windows.map(r=>({...r,win:true})),...cells];
  const quad=(p,n,id,t,n2=n)=>{for(const i of [0,1,2,0,2,3])out.push(...p[i],...(i===1||i===2?n2:n),id,t)},side=(a,c,n,id,t,n2)=>quad([[a[0],a[1],0],[c[0],c[1],0],[c[0],c[1],1],[a[0],a[1],1]],n,id,t,n2);
  const nWin=b.windows.length,cellAt=(x,y)=>cells.findIndex(c=>x>=c.x0&&x<c.x1&&y>=c.y0&&y<c.y1);
  const xs=[...new Set(cells.flatMap(c=>[c.x0,c.x1]))],ys=[...new Set(cells.flatMap(c=>[c.y0,c.y1]))];
  items.forEach((r,i)=>{const g=r.win?1:.3;quad([[r.x0-g,r.y0-g,0],[r.x1+g,r.y0-g,0],[r.x1+g,r.y1+g,0],[r.x0-g,r.y1+g,0]],[0,0],i+1,r.win?1:0)});
  for(const r of b.windows)for(const l of r.loops){
   const N=l.map((p,i)=>{const q=l[(i+1)%l.length],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [(q[1]-p[1])/L,(p[0]-q[0])/L]}); // 進む向きの右側が窓なので、左が外
   // ゆるく曲がる所は、隣の面と向きをならして丸く見せる
   const soft=(a,c)=>{if(a[0]*c[0]+a[1]*c[1]<.75)return a;const x=a[0]+c[0],y=a[1]+c[1],L=Math.hypot(x,y);return [x/L,y/L]};
   l.forEach((p,i)=>{
   const q=l[(i+1)%l.length],dx=q[0]-p[0],dy=q[1]-p[1],n=N[i],na=soft(n,N[(i+l.length-1)%l.length]),nb=soft(n,N[(i+1)%l.length]);if(Math.hypot(dx,dy)<.01)return;
   side(p,q,na,r.id+1,2,nb);const mixN=f=>{const x=na[0]+(nb[0]-na[0])*f,y=na[1]+(nb[1]-na[1])*f,L=Math.hypot(x,y);return [-x/L,-y/L]};
   // 壁の側の穴のふち。区画の境目で切り、それぞれの区画の動きに付ける
   const t=[0,1];for(const x of xs)if((x-p[0])*(x-q[0])<0)t.push((x-p[0])/dx);for(const y of ys)if((y-p[1])*(y-q[1])<0)t.push((y-p[1])/dy);t.sort((a,c)=>a-c);
   for(let k=1;k<t.length;k++){const A=[p[0]+dx*t[k-1],p[1]+dy*t[k-1]],B=[p[0]+dx*t[k],p[1]+dy*t[k]],c=cellAt((A[0]+B[0])/2+n[0]*2.5,(A[1]+B[1])/2+n[1]*2.5);if(c>=0)side(B,A,mixN(t[k]),nWin+c+1,4,mixN(t[k-1]))}
  })}
  cells.forEach((c,i)=>{const p=[[c.x0,c.y0],[c.x1,c.y0],[c.x1,c.y1],[c.x0,c.y1]],n=[[0,-1],[1,0],[0,1],[-1,0]];for(let k=0;k<4;k++)side(p[k],p[(k+1)%4],n[k],nWin+i+1,3)});
  for(const l of b.outline)l.forEach((p,i)=>{const q=l[(i+1)%l.length],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy);if(L>.01)side(q,p,[-dy/L,dx/L],0,5)});
  quad([[0,0,1],[W,0,1],[W,H,1],[0,H,1]],[0,0],0,6);
  count=out.length/7;gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.STATIC_DRAW);
 }
 let keys=[],data=null;
 function render(frame,S,output='normal',total=1){
  if(!b||gl.isContextLost())return;build(S);
  const mode=OUTPUTS.indexOf(output),p=(frame/total)%1,origin=[b.wall.x0+S.originX*b.w,b.wall.y0+S.originY*b.h],sig=[S.order,S.seed,origin].join();
  if(sig!==keyed){keyed=sig;const w=items.filter(r=>r.win),c=items.filter(r=>!r.win);keys=[...orderKeys(w.length?w:[],S.order,b.wall,S.seed,origin),...orderKeys(c,S.order,b.wall,S.seed+7,origin)];data=new Float32Array((items.length+1)*16)}
  const h=b.h,up=Math.max(Math.abs(S.winOut),Math.abs(S.wallOut),.02)*h*1.12+Math.max(0,S.base)*h,down=up+.02*h,deep=(up+down)+8,D=Math.max(S.persp*W,up*1.6),env=S.once==='once'?Math.min(1,p/.12,(1-p)/.12):1,E=env*env*(3-2*env);
  data.fill(0);
  items.forEach((r,i)=>{
   const v=amount(S,keys[i],i,p)*E,amp=r.win?S.winOut:S.wallOut,z=v*amp*h+(r.win?S.base*h*E:0),o=(i+1)*16,g=S.motion==='still'?1:Math.min(1,Math.abs(v));
   // 傾き。大きな面ほど角度を抑え、めり込みを防ぐ
   const lim=Math.min(1,h*.35/Math.max(r.x1-r.x0,r.y1-r.y0)),t=v*S.tilt*Math.PI/180*lim*(r.win?1:S.wallTilt),dir=S.tiltDir==='mix'?(rnd(i+9,S.seed)<.5?'x':'y'):S.tiltDir,sg=S.tiltDir==='mix'&&rnd(i+77,S.seed)<.5?-1:1;
   data.set([z,dir==='x'?t*sg:0,dir==='y'?t*sg:0,g,(r.x0+r.x1)/2,(r.y0+r.y1)/2,keys[i],rnd(i+1,3),r.x0,r.y0,r.x1,r.y1],o);
  });
  gl.bindTexture(gl.TEXTURE_2D,dataTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,4,items.length+1,0,gl.RGBA,gl.FLOAT,data);
  const a=TAU*p*S.lampTurns,lx=S.lampX+(S.lampMove==='orbit'?Math.cos(a)*.55:S.lampMove==='sway'?Math.sin(a)*.6:0),ly=S.lampY+(S.lampMove==='orbit'?Math.sin(a)*.55:0),lamp=[b.wall.x0+lx*b.w,b.wall.y0+ly*b.h,Math.max(S.lampZ*h,up*1.25+10)];
  const view=[(S.eyeX+S.sway*.5*Math.sin(TAU*p))*W,(S.eyeY+S.sway*.25*Math.cos(TAU*p)-S.sway*.25)*H,D,0],cols=c=>c.concat(Array(6).fill(c.at(-1))).slice(0,6).flatMap(hex);
  const fit=(()=>{const k=S.fit==='wall'?{x:b.wall.x0,y:b.wall.y0,w:b.w,h:b.h}:{x:0,y:0,w:W,h:H},s=Math.max(k.w/media.w,k.h/media.h);return [k.x+(k.w-media.w*s)/2,k.y+(k.h-media.h*s)/2,media.w*s,media.h*s]})();
  const u={uData:0,uMask:1,uSize:[W,H],uDeep:deep,uView:view,uLamp:lamp,uRange:down+20,uUp:up,uDown:down,uTop:up+deep,uCol:cols(S.colors),uCols:S.colors.length,uFace:cols(S.faces),uFaces:S.faces.length,uTex:2,uAo:3,uGlowMap:4,uShadow:5,uFit:fit,uK:[S.light,S.shadow,S.ao,0],uEdge:[S.edge*.8,S.edgeW,S.lineLight*.8,S.leak],uWin:[S.winLight*.8,S.winBlink==='on'?1:0,0,0],uSide:hex(S.side),uWindow:hex(S.winColor),uLampCol:hex(S.lampColor),uBack:hex(S.back),uMode:mode,uSkin:['clay','photo','palette'].indexOf(S.skin),uWinSkin:S.winSkin==='color'?1:0,uSoft:.0006+S.soft*.012,uFall:S.fall,uAmb:S.ambient,uSeed:S.seed};
  gl.bindVertexArray(vao);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.depthMask(true);bind(dataTex,mask);
  if(mode<2){gl.bindFramebuffer(gl.FRAMEBUFFER,shadowF);gl.viewport(0,0,SW,SH);gl.clear(gl.DEPTH_BUFFER_BIT);if(S.shadow>0){use(shadow,u);gl.drawArrays(gl.TRIANGLES,0,count)}}
  const pass=(to,from,sx,sy)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,to.f);gl.viewport(0,0,to.w,to.h);bind(from.t);use(blur,{uT:0,uStep:[sx/to.w,sy/to.h]});gl.drawArrays(gl.TRIANGLES,0,3)};
  const [h0,h1,h2,h3,h4]=R.hm;gl.bindFramebuffer(gl.FRAMEBUFFER,h0.f);gl.viewport(0,0,h0.w,h0.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);use(height,u);gl.drawArrays(gl.TRIANGLES,0,items.length*6);
  gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(empty);const s=h/1080;pass(h1,h0,.7*s,0);pass(h2,h1,0,.7*s);pass(h3,h2,.8*s,0);pass(h4,h3,0,.8*s);
  gl.bindFramebuffer(gl.FRAMEBUFFER,R.ms);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.bindVertexArray(vao);use(main,u);bind(dataTex,mask,media.tex,h4.t,h2.t,depth);gl.drawArrays(gl.TRIANGLES,0,count);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.ms);[[gl.COLOR_ATTACHMENT0,R.base],[gl.COLOR_ATTACHMENT1,R.light]].forEach(([c,t])=>{gl.readBuffer(c);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,t.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST)});
  gl.bindVertexArray(empty);const [g0,g1,g2,g3]=R.g;pass(g0,R.light,1,0);pass(g1,g0,0,1);pass(g2,g1,1,0);pass(g3,g2,0,1);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);use(final,{uBase:0,uLight:1,uG1:2,uG2:3,uMask:4,uBloom:S.glow,uGain:S.gain,uMode:mode,uHide:S.winSkin==='black'});bind(R.base.t,R.light.t,g1.t,g3.t,mask);gl.drawArrays(gl.TRIANGLES,0,3);
 }
 return {render,setBuilding,setMedia};
}
