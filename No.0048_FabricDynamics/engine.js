// 布の描画。影・織り目・つや・透けを計算する
import {createCloth,FLOOR} from './cloth.js?v=20261229-1VER';
import {lin} from './gl.js?v=20261229-1VER';
const VS=`layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float e;out float ed;uniform mat4 vp;uniform ivec2 grid;out vec3 P,N;out vec2 uv;
void main(){P=p;N=n;ed=e;uv=vec2(gl_VertexID%grid.x,gl_VertexID/grid.x)/vec2(grid-1);gl_Position=vp*vec4(p,1);}`;
const FRAY=`float fray(float e,vec2 uv){vec2 q=uv*900.;return e<=0.?0.:e-.42-.3*sin(q.x*.37+sin(q.y*.23)*2.)*sin(q.y*.41+1.7)-.22*sin(q.x*1.7)*sin(q.y*1.9);}`;
const DEPTH=`in vec3 P,N;in vec2 uv;in float ed;out vec4 o;${FRAY}void main(){if(fray(ed,uv)>0.)discard;o=vec4(gl_FragCoord.z,0,0,1);}`;
const SHADOW=`uniform sampler2D shadow;uniform mat4 lvp;
float shade(vec3 p,float r){vec4 q=lvp*vec4(p,1);vec3 c=q.xyz*.5+.5;if(any(lessThan(c.xy,vec2(0)))||any(greaterThan(c.xy,vec2(1))))return 1.;float s=0.;float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
 for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,t=float(i)*2.39996;vec2 e=R*vec2(cos(t),sin(t))*sqrt(k)*r;s+=step(c.z-.0025-r*.35,textureLod(shadow,c.xy+e,0.).r);}return s/14.;}`;
const FS=`in vec3 P,N;in vec2 uv;in float ed;out vec4 o;${SHADOW}${FRAY}
uniform vec3 eye,light,lightCol,back,cols[6];uniform float amb,gloss,aniso,sheen,trans,weave,threads,wrinkle,shadowK,metal,sheer,repeat,imgOn,rim,aspect,fade;uniform int nc,pattern,mode;uniform sampler2D img;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*abs(ns(p)*2.-1.);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 ramp(float t){t=clamp(t,0.,.9999)*float(nc-1);int i=int(t);return nc==1?cols[0]:mix(cols[i],cols[i+1],fract(t));}
vec3 pick(float t){return cols[int(mod(floor(t),float(nc)))];}
vec3 env(vec3 d,float r){float y=d.y;vec3 c=mix(vec3(.03),vec3(.35),smoothstep(-.6,1.,y));float k=.08+r*.6;c+=1.6*smoothstep(.22+k,.22-k,abs(d.x-.45+d.y*.2))*smoothstep(-.3-k,.2+k,y);c+=.9*smoothstep(.12+k,.12-k,abs(d.x+.75))*smoothstep(-.7,.4,y);return c*lightCol;}
void main(){
 if(fray(ed,uv)>0.)discard;
 vec3 V=normalize(eye-P),G=normalize(cross(dFdx(P),dFdy(P))),n=normalize(N);bool front=dot(n,V)>0.;if(!front)n=-n;if(dot(G,n)<0.)G=-G;G=normalize(mix(G,n,.8));
 // 布の糸の向き
 vec3 dx=dFdx(P),dy=dFdy(P);vec2 ux=dFdx(uv),uy=dFdy(uv);float dt=ux.x*uy.y-uy.x*ux.y;vec3 T=(dx*uy.y-dy*ux.y)*sign(dt),B;T=normalize(T-n*dot(n,T)+1e-6);B=cross(n,T);
 vec2 w=vec2(uv.x*aspect,uv.y)*threads;float vis=smoothstep(.9,.25,max(length(dFdx(w)),length(dFdy(w))));
 if(wrinkle>0.){vec2 q=vec2(uv.x*aspect,uv.y)*5.;float e=.02,a=fb(q);n=normalize(n-(T*(fb(q+vec2(e,0))-a)+B*(fb(q+vec2(0,e))-a))/e*wrinkle*.12);}
 float wv=sin(w.x*6.2832)*sin(w.y*6.2832);n=normalize(n+(T*cos(w.x*6.2832)*sin(w.y*3.1416)+B*cos(w.y*6.2832)*sin(w.x*3.1416))*weave*.35*vis);
 vec3 a;vec2 p=uv;if(pattern==0)a=ramp(p.y);else if(pattern==1)a=ramp(p.x);else if(pattern==2)a=pick(p.x*repeat);else if(pattern==3)a=pick(p.y*repeat);else if(pattern==4)a=pick(floor(p.x*repeat)+floor(p.y*repeat/aspect));else a=ramp(pow(1.-abs(dot(n,V)),.8));
 float al=1.;if(imgOn>0.){vec4 t=texture(img,vec2(uv.x,1.-uv.y));a=mix(a,t.rgb/max(t.a,.001),t.a*imgOn);}
 if(!front)a=mix(a*.8,back,.85);
 a*=1.+wv*weave*.25*vis;
 float nv=abs(dot(n,V)),nl=dot(n,light),gl=dot(G,light),sh=mix(1.,shade(P+G*.02,.0035),shadowK);sh*=smoothstep(-.02,.2,gl);
 vec3 H=normalize(light+V);float wrap=max(nl*.85+.15,0.);
 float rx=mix(.5,.09,gloss),ry=mix(rx,min(1.,rx*4.5),aniso);float nh=max(dot(n,H),1e-3),ht=dot(H,T)/ry,hb=dot(H,B)/rx,sp=exp(-(ht*ht+hb*hb)/(nh*nh))/(12.566*rx*ry*max(sqrt(max(nl,.03)*max(nv,.05)),.12));
 float F=.05+.95*pow(1.-max(dot(H,V),0.),5.);vec3 hu=a/max(max(a.r,max(a.g,a.b)),.02),sc=mix(mix(vec3(1),hu,.72),a,metal*.95);
 vec3 c=a*(1.-metal*.85)*(lightCol*wrap*sh*.95+amb*(.55+.45*n.y)*vec3(.9,.95,1.)*(.6+.4*sh));
 c+=sc*lightCol*sp*mix(F*2.5,1.,metal*.8+gloss*.12)*max(nl,0.)*sh*gloss;
 c+=sc*env(reflect(-V,n),1.-gloss)*gloss*mix(.05+.6*pow(1.-nv,4.),.8,metal)*(.35+.65*sh);
 c+=(a*.7+.3*lightCol*dot(a,vec3(.33)))*sheen*pow(1.-nv,2.6)*(.3+1.4*max(nl*.6+.4,0.)*sh);
 float bk=max(-nl,0.);c+=a*a*lightCol*trans*(bk*1.1+.12);
 c+=lightCol*rim*pow(1.-nv,4.)*.8;
 if(sheer>0.){float d=mix(4.,.28,sheer)/max(nv,.12)*mix(1.,.6+.8*step(0.,wv),vis*weave);o=vec4(c*d,d);if(mode==1)o=vec4(d);return;}
 if(mode==1){o=vec4(1);return;}o=vec4(c,1);}`;
const PLANE=`in vec2 uv;out vec4 o;${SHADOW}uniform vec3 eye,fwd,right,up,light,lightCol,floorCol;uniform vec2 lens;uniform float k,dens,lit;uniform int isFloor,raw;
void main(){vec2 q=uv*2.-1.;vec3 d=normalize(fwd+right*q.x*lens.x+up*q.y*lens.y);float t=isFloor==1?(${FLOOR.toFixed(1)}-eye.y)/d.y:-eye.z/d.z;if(t<0.||isFloor==1&&d.y>-.001){o=vec4(0);return;}vec3 p=eye+d*t;float s=(1.-shade(p,.012))*dens;
 if(raw==1){o=vec4(s);return;}float a=0.;vec3 c=vec3(0);if(isFloor==1&&lit>0.){float r=length(p.xz);a=smoothstep(5.,1.2,r);c=floorCol*lightCol*(.12+light.y*1.1*(1.-s*k))*a*lit;}o=vec4(c,max(a*lit,s*k));}`;
const OIT=`in vec2 uv;out vec4 o;uniform sampler2D src;uniform int mode;void main(){vec4 s=texture(src,uv);float a=1.-exp(-s.a);o=mode==1?vec4(a):vec4(s.rgb/max(s.a,1e-4)*a,a);}`;
export function createEngine(G,api){
 const {gl}=G,C=createCloth(api),main=G.program(FS,VS),dep=G.program(DEPTH,VS),plane=G.program(PLANE),oit=G.program(OIT),copy=G.program('in vec2 uv;out vec4 o;uniform sampler2D src;uniform int mode;void main(){o=texture(src,uv);}');
 const vao=gl.createVertexArray(),pb=gl.createBuffer(),nb=gl.createBuffer(),eb=gl.createBuffer(),ib=gl.createBuffer();let sh=null,ms=null,flat=null,topo=-1,cnt=0,tex=null,texOf=null,white=G.texture(1,1,{fmt:'rgba8',data:new Uint8Array([255,255,255,255])});
 gl.bindVertexArray(vao);for(const [b,l] of [[pb,0],[nb,1]]){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0)}gl.bindBuffer(gl.ARRAY_BUFFER,eb);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bindVertexArray(null);
 function upload(){
  gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,C.pos,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,C.nor,gl.DYNAMIC_DRAW);
  if(topo!==C.topo){topo=C.topo;const nx=C.nx,cx=nx-1,ix=new Uint32Array(C.alive.length*6);cnt=0;for(let j=0;j<C.ny-1;j++)for(let i=0;i<cx;i++){if(!C.alive[j*cx+i])continue;const a=j*nx+i,c=a+nx;if((i+j)&1){ix.set([a,c,a+1,a+1,c,c+1],cnt)}else ix.set([a,c,c+1,a,c+1,a+1],cnt);cnt+=6}
   gl.bindBuffer(gl.ARRAY_BUFFER,eb);gl.bufferData(gl.ARRAY_BUFFER,C.edges(),gl.DYNAMIC_DRAW);gl.bindVertexArray(vao);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix.subarray(0,cnt),gl.DYNAMIC_DRAW);gl.bindVertexArray(null)}
 }
 const nrm=v=>{const l=Math.hypot(...v);return v.map(c=>c/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function lightView(L,a){const f=L.map(v=>-v),r=nrm(cross(f,Math.abs(L[1])>.95?[0,0,1]:[0,1,0])),u=cross(r,f),R=Math.max(1.9,a*1.12+.35),D=6,m=[];for(let i=0;i<3;i++)m.push(r[i]/R,u[i]/R,f[i]/D,0);m.push(0,0,0,1);return m}
 return {
  reset(s){C.reset(s)},step(s,f){C.step(s,f)},cloth:C,
  render(s,{frame,target,w,h,output}){
   upload();const cam=api.view(frame),a=api.size[0]/api.size[1],ly=s.lightYaw*Math.PI/180,lp=s.lightPitch*Math.PI/180,L=[Math.sin(ly)*Math.cos(lp),Math.sin(lp),Math.cos(ly)*Math.cos(lp)],lvp=lightView(L,a),c=s.colors.map(lin),cols=new Float32Array(18);c.forEach((v,i)=>cols.set(v,i*3));
   const S=1536;sh||=G.target(S,S,{fmt:G.full?'r32f':'rgba16f',filter:'nearest',depth:true});
   G.clear(sh,[1,1,1,1]);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.bindVertexArray(vao);G.use(dep,{vp:lvp,grid:[C.nx,C.ny]});if(cnt)gl.drawElements(gl.TRIANGLES,cnt,gl.UNSIGNED_INT,0);
   const lc=lin(s.lightCol).map(v=>v*s.light),pl={shadow:sh,lvp,eye:cam.eye,fwd:cam.fwd,right:cam.right,up:cam.up,lens:[cam.aspect/cam.k,1/cam.k],light:L,lightCol:lc,floorCol:lin(s.floorCol),k:s.floorShadow,dens:s.sheer>0?1-s.sheer*.75:1,lit:s.floorOn&&C.floor?1:0,isFloor:C.floor?1:0};
   if(output==='shadow'){G.pass(plane,target,{...pl,raw:1});return}
   if(!ms||ms.w!==w||ms.h!==h){ms?.free();flat?.free();ms=G.msaa(w,h);flat=G.target(w,h)}
   const im=api.images.cloth;if(im&&im!==texOf){if(tex)gl.deleteTexture(tex.tex);tex=G.texture(im.width,im.height,{fmt:'rgba8',data:im,mip:true});texOf=im}
   const sheer=s.sheer>0,mode=output==='matte'?1:0;
   G.clear(ms);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);if(sheer){gl.disable(gl.DEPTH_TEST);G.blend('add')}
   G.use(main,{vp:cam.vp,grid:[C.nx,C.ny],shadow:sh,lvp,eye:cam.eye,light:L,lightCol:lc,back:lin(s.backCol),cols,nc:c.length,amb:s.amb*s.light*.45,gloss:s.gloss,aniso:s.aniso,sheen:s.sheen,trans:s.trans,weave:s.weave,threads:s.threads,wrinkle:s.wrinkle,shadowK:s.shadowK,metal:s.metal,sheer:s.sheer,repeat:s.repeat,rim:s.rim,aspect:(C.nx-1)/(C.ny-1),pattern:{v:0,h:1,sv:2,sh:3,check:4,angle:5}[s.pattern],imgOn:im&&s.imgOn?1:0,img:im?tex:white,mode});
   gl.bindVertexArray(vao);if(cnt)gl.drawElements(gl.TRIANGLES,cnt,gl.UNSIGNED_INT,0);gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
   ms.resolve(flat);G.pass(plane,target,{...pl,raw:0,...(mode?{k:0,lit:0}:{})});gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   G.bind(target);G.use(sheer?oit:copy,{src:flat,mode});gl.bindVertexArray(G.empty);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
  }};
}
