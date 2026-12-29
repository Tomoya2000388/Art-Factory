// 建物の領域を、高さのある面（レリーフ）として描く部品。壁の正面を画素のまま保ち、光・影・すみの陰・視点のずれを計算する
// 高さは「壁の高さに対する割合」。プラスが手前。画面の座標はkit.jsと同じ（画面の高さ=10、x右・y上・z手前）
import * as THREE from './vendor/three.r170.module.min.js';
const VS='out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const PROFILE={flat:0,bevel:1,round:2,pyramid:3},LAMP={point:0,sun:1,spot:2,barV:3,barH:4},MAXL=5;
const quad=(()=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),s=new THREE.Scene;m.frustumCulled=false;s.add(m);const cam=new THREE.Camera;return (r,mat,rt)=>{m.material=mat;r.setRenderTarget(rt);r.render(s,cam)}})();
export const fullscreen=quad;
export const shader=(fragmentShader,uniforms,extra={})=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:'precision highp float;precision highp int;in vec2 vUv;out vec4 o;\n'+fragmentShader,uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,v])=>[k,{value:v}])),depthTest:false,depthWrite:false,blending:THREE.NoBlending,...extra});
// 建物ごとに1回だけ作る画像：番号・境目までの距離・外/窓/線
const cache=new WeakMap;
function still(b){
 if(cache.has(b))return cache.get(b);const n=b.W*b.H,id=new Uint8Array(n*4),{outside,black,line}=b.masks;
 const tex=(a,f,t,filter)=>{const x=new THREE.DataTexture(a,b.W,b.H,f,t);x.minFilter=x.magFilter=filter;x.unpackAlignment=1;x.keep=true;x.needsUpdate=true;return x};
 const m=new Uint8Array(n*4),far=new Float32Array(b.regions.length+1);for(let i=0;i<n;i++){const v=b.label[i];id[i*4]=v&255;id[i*4+1]=v>>8;m[i*4]=outside[i];m[i*4+1]=black[i];m[i*4+2]=line[i];const d=b.distance[i];if(v&&d>far[v]&&d<1e5)far[v]=d}
 // となりの壁（出っ張りの根元になる面）
 const host=b.regions.map(r=>{const l=r.neighbors.map(i=>b.byId.get(i)).filter(q=>q.type==='wall'||q.type==='roof');if(r.type==='wall')return -1;let best=-1,v=-1;for(const q of l){const w=(q.type==='wall'?1:.5)-Math.abs(q.cy-r.cy)/b.H-(r.cy<q.y0||r.cy>q.y1?.5:0);if(w>v){v=w;best=q.index}}return best});
 const o={id:tex(id,THREE.RGBAFormat,THREE.UnsignedByteType,THREE.NearestFilter),dist:tex(b.distance,THREE.RedFormat,THREE.FloatType,THREE.NearestFilter),mask:tex(m,THREE.RGBAFormat,THREE.UnsignedByteType,THREE.LinearFilter),far,host};cache.set(b,o);return o;
}
const COMMON=`uniform sampler2D uIds,uDist,uMask,uReg;uniform vec2 uRes,uWorld;uniform float uUnit;
int idAt(vec2 uv){vec4 t=texelFetch(uIds,ivec2(clamp(vec2(uv.x,1.-uv.y)*uRes,vec2(0),uRes-1.)),0);return int(t.r*255.+.5)+int(t.g*255.+.5)*256;}
float distAt(vec2 uv){return texelFetch(uDist,ivec2(clamp(vec2(uv.x,1.-uv.y)*uRes,vec2(0),uRes-1.)),0).r;}
vec4 reg(int id,int row){return texelFetch(uReg,ivec2(id,row),0);}
`;
const HEIGHT=COMMON+`uniform float uLine;uniform float uTime;
void main(){int id=idAt(vUv);if(id==0){o=vec4(-.6,0,0,0);return;}
 vec4 a=reg(id,0),b=reg(id,1);float d=distAt(vUv),u=clamp(d/max(a.w,1.),0.,1.),p=1.;int k=int(a.y+.5);
 if(k==1)p=smoothstep(-.2,1.,d/max(a.z,.5));else if(k==2)p=sqrt(max(0.,1.-(1.-u)*(1.-u)));else if(k==3)p=u;
 // b.y：波（膨らみ）。b.z：端を細らせずに中央だけ持ち上げる量
 float h=mix(b.x,a.x,p)+b.y*u*(2.-u);
 h-=texture(uMask,vec2(vUv.x,1.-vUv.y)).b*uLine;o=vec4(h,u,b.w,1.);}`;
const EMIT=COMMON+`uniform sampler2D uLamp;uniform float uPane;
void main(){int id=idAt(vUv);if(id==0){o=vec4(0);return;}vec4 e=reg(id,3);vec4 m=texture(uMask,vec2(vUv.x,1.-vUv.y));float k=mix(1.,texture(uLamp,vUv).r*1.5,uPane);o=vec4(e.rgb*k*(1.-m.b*.7),1.);}`;
const SHADE=COMMON+`#define ML ${MAXL}
uniform sampler2D uHeight,uAlbedo,uBump,uEmit,uOcc;uniform vec3 uEye;uniform vec2 uZ;uniform vec2 uTexel;
uniform int uLights,uMode,uSteps,uViewSteps,uKind[ML];uniform vec4 uPos[ML],uCol[ML],uAim[ML];uniform vec3 uAmbCol,uSideCol;uniform vec2 uShift;
uniform float uAmb,uAo,uSpec,uRough,uMetal,uTex,uBumpK,uFall,uShadow,uSpill,uOccZ,uOccOn,uInvert,uRim,uFrame;
uniform vec4 uPat;uniform vec3 uPatA,uPatB;uniform float uPatPhase;
float H(vec2 p){return textureLod(uHeight,p/uWorld+.5,0.).r;}
float HL(vec2 p,float l){return textureLod(uHeight,p/uWorld+.5,l).r;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// 影：光へ向かって進み、途中の高さにさえぎられる割合。遠いほどぼける
float shade(vec3 p,vec3 dir,float far,float soft,float j){
 if(dir.z<=.002)return 0.;float tm=min(far,(uZ.y-p.z)/dir.z);if(tm<=0.)return 1.;float r=1.;
 for(int i=0;i<uSteps;i++){float f=(float(i)+j)/float(uSteps),t=tm*mix(f*f,f,.6)+.012;vec3 q=p+dir*t;if(q.z>uZ.y)break;r=min(r,.5+.5*(q.z-HL(q.xy,min(3.,log2(1.6+t*soft*.45/uTexel.x)))+.004)/(soft*t+.012));if(r<=0.)return 0.;}
 r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
vec3 material(int id,vec2 uv){vec3 t=mix(vec3(1),texture(uAlbedo,uv).rgb,uTex);return t*reg(id,2).rgb;}
float occ(vec3 p,vec3 dir,float soft){float t=(uOccZ-p.z)/max(dir.z,.002);if(t<0.)return 1.;vec2 q=(p.xy+dir.xy*t)/(uWorld*2.)+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;return 1.-textureLod(uOcc,q,log2(1.+soft*t*60.)).r;}
void main(){
 vec2 p0=(vUv-.5)*uWorld;vec3 p=vec3(p0,0);bool side=false;float jit=ign(gl_FragCoord.xy+uFrame*5.588);
 vec2 slide=(uEye.xy-p0)/uEye.z;
 if(uViewSteps>0){ // 視点から面までたどる。壁の面（高さ0）は動かない
  float z=uZ.y,dz=(uZ.y-uZ.x)/float(uViewSteps),pz=z;bool got=false;for(int i=0;i<uViewSteps;i++){pz=z;z-=dz;float h=H(p0+slide*z);if(h>=z){got=true;break;}}
  if(got){float a=z,b=pz;for(int i=0;i<6;i++){float m=(a+b)*.5;if(H(p0+slide*m)>=m)a=m;else b=m;}z=a;}
  p=vec3(p0+slide*z,z);side=H(p.xy)-z>.03;
 }else p.z=H(p0);
 vec2 uv=p.xy/uWorld+.5;int id=idAt(uv);float inside=1.-texture(uMask,vec2(vUv.x,1.-vUv.y)).r;if(id==0&&uViewSteps>0&&p.z<-.5){o=vec4(0,0,0,inside);return;}
 vec2 e=uTexel*1.25;float hx=H(p.xy+vec2(e.x,0))-H(p.xy-vec2(e.x,0)),hy=H(p.xy+vec2(0,e.y))-H(p.xy-vec2(0,e.y));vec2 g=vec2(hx/e.x,hy/e.y)*.5;
 vec3 N=normalize(vec3(-g,1));vec3 al=id==0?vec3(0):material(id,uv);
 if(side){vec2 e2=uTexel*5.;vec2 w=vec2(HL(p.xy+vec2(e2.x,0),2.)-HL(p.xy-vec2(e2.x,0),2.),HL(p.xy+vec2(0,e2.y),2.)-HL(p.xy-vec2(0,e2.y),2.));N=normalize(vec3(-w/max(length(w),1e-4),.04));al*=uSideCol;}
 else if(uBumpK>0.){float c=texture(uBump,uv).r,bx=texture(uBump,uv+vec2(1.5/uRes.x,0)).r-c,by=texture(uBump,uv+vec2(0,1.5/uRes.y)).r-c;N=normalize(N-vec3(bx,by,0)*uBumpK*6.);}
 vec3 V=normalize(vec3(uEye.xy,uEye.z)-p);
 // 模様（縞・同心・格子）。領域の高さに沿って曲がる
 float ink=0.;if(uPat.x>0.&&!side){vec4 r2=reg(id,2);float u=texture(uHeight,uv).g,d=distAt(uv)*uUnit;float v=uPat.z<.5?d:uPat.z<1.5?p.y+p.z*2.2:uPat.z<2.5?p.x+p.z*2.2:max(fract((p.x+p.z)*uPat.y*.5)<.5?1.:0.,0.)*.5/uPat.y+p.y+p.z;float s=v*uPat.y+uPatPhase*(uPat.w>.5?reg(id,1).z:1.),w=fwidth(v*uPat.y)*.8;float tri=abs(fract(s)-.5)*2.;ink=smoothstep(.5-w,.5+w,tri);al=mix(al,mix(uPatA,uPatB,ink)*mix(vec3(1),r2.rgb,.0),uPat.x);}
 float ao=1.;if(uAo>0.){float k=0.;for(int i=2;i<8;i++)k+=max(0.,HL(p.xy,float(i))-p.z)*(i<4?1.6:1.);ao=1./(1.+k*uAo*2.6);}
 vec3 dif=vec3(0),spc=vec3(0);float lit=0.,full=0.;
 for(int i=0;i<uLights;i++){
  vec3 L=uPos[i].xyz,dir;float far=1e3,at=1.;int k=uKind[i];vec3 S=vec3(uShift,0);
  if(k==1)dir=normalize(L);else{if(k==3)L.y=clamp(p.y,L.y-uAim[i].x,L.y+uAim[i].x);if(k==4)L.x=clamp(p.x,L.x-uAim[i].x,L.x+uAim[i].x);vec3 d=L-p;far=length(d);dir=d/far;at=mix(1.,1./(.12+far*far/(uCol[i].w*uCol[i].w)),uFall);if(k==2){vec3 ax=normalize(vec3(uAim[i].xy,0)-L);float c=dot(-dir,ax);at*=smoothstep(uAim[i].z,mix(uAim[i].z,1.,.25+uPos[i].w*.5),c);}}
  dir=normalize(dir*vec3(uInvert,uInvert,1));float nl=max(dot(N,dir),0.),sh=1.;full+=max(dir.z,0.)*at;
  vec3 sd=k==1?normalize(L+S*.4):normalize(uPos[i].xyz*vec3(k==4?0.:1.,k==3?0.:1.,1.)+vec3(k==4?L.x:0.,k==3?L.y:0.,0.)+S-p);
  if(uShadow>0.&&nl*at>.0008){vec3 q=p+vec3(N.xy*.02,.006);sd=normalize(sd*vec3(uInvert,uInvert,1));sh=shade(q,sd,far,uPos[i].w*.5+.004,jit);if(uOccOn>.5)sh*=occ(p,sd,uPos[i].w*.35+.01);sh=mix(1.,sh,uShadow);}
  vec3 c=uCol[i].rgb*at*sh;dif+=c*nl;lit+=nl*sh*at;
  if(uSpec>0.&&nl>0.){vec3 h=normalize(dir+V);float a=max(.03,uRough*uRough),nh=max(dot(N,h),0.),dn=nh*nh*(a*a-1.)+1.,D=a*a/(3.14159*dn*dn),F=pow(1.-max(dot(V,h),0.),5.);spc+=c*nl*mix(vec3(.04+.96*F),al,uMetal)*D*.35/(.2+max(dot(N,V),0.));}
 }
 vec3 em=vec3(0);if(!side)em=textureLod(uEmit,uv,0.).rgb;vec3 sp=vec3(0);for(int i=3;i<7;i++){vec2 q=uTexel*exp2(float(i))/uWorld;vec3 c=textureLod(uEmit,uv,float(i)).rgb;float gx=dot(textureLod(uEmit,uv+vec2(q.x,0),float(i)).rgb-textureLod(uEmit,uv-vec2(q.x,0),float(i)).rgb,vec3(.33)),gy=dot(textureLod(uEmit,uv+vec2(0,q.y),float(i)).rgb-textureLod(uEmit,uv-vec2(0,q.y),float(i)).rgb,vec3(.33));sp+=c*clamp(.35+dot(N.xy,vec2(gx,gy))/(length(vec2(gx,gy))+.05)*.9,0.,1.6);}
 vec3 c;
 if(uMode==1)c=vec3(min(1.,uAmb*ao+lit/max(full,.001)*ao));
 else if(uMode==2)c=al*dif*(1.-uMetal*.75)+em+spc*uSpec+sp*uSpill*al*.4;
 else if(uMode==3)c=vec3(id==0?0.:clamp((p.z-uZ.x)/(uZ.y-uZ.x),0.,1.));
 else if(uMode==4)c=vec3(texture(uMask,vec2(vUv.x,1.-vUv.y)).g);
 else if(uMode==5)c=vec3(1.-clamp(lit/max(full,.001),0.,1.));
 else c=al*(uAmbCol*uAmb*ao*(.75+.25*N.y)+dif*mix(1.,ao,.55)*(1.-uMetal*.75))+spc*uSpec+em+sp*uSpill*al*.4;
 if(uMode==0&&uRim>0.){float w=smoothstep(uRim*1.6,uRim*.4,distAt(uv));c+=(uPatB)*w*(.25+lit)*step(.01,uRim);}
 o=vec4(max(c,vec3(0)),inside>.004?1.:0.);
}`;
export function createRelief(c,{thumb=false}={}){
 const b=c.b,st=still(b),n=b.regions.length,S=c.wall.h,data=new Float32Array((n+1)*4*4),reg=new THREE.DataTexture(data,n+1,4,THREE.RGBAFormat,THREE.FloatType);reg.minFilter=reg.magFilter=THREE.NearestFilter;
 const res=new THREE.Vector2(b.W,b.H),world=new THREE.Vector2(c.w,10),base={uIds:st.id,uDist:st.dist,uMask:st.mask,uReg:reg,uRes:res,uWorld:world,uUnit:c.U},white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;
 const hm=shader(HEIGHT,{...base,uLine:0,uTime:0}),em=shader(EMIT,{...base,uLamp:white,uPane:0}),V4=()=>Array.from({length:MAXL},()=>new THREE.Vector4);
 const sm=shader(SHADE,{...base,uHeight:null,uAlbedo:white,uBump:white,uEmit:null,uOcc:white,uEye:new THREE.Vector3(0,0,20),uZ:new THREE.Vector2,uTexel:new THREE.Vector2,uLights:0,uMode:0,uSteps:40,uViewSteps:0,uKind:new Array(MAXL).fill(0),uPos:V4(),uCol:V4(),uAim:V4(),uAmbCol:new THREE.Color(1,1,1),uSideCol:new THREE.Color(1,1,1),uShift:new THREE.Vector2,uAmb:.1,uAo:1,uSpec:0,uRough:.5,uMetal:0,uTex:1,uBumpK:1,uFall:1,uShadow:1,uSpill:0,uOccZ:1,uOccOn:0,uInvert:1,uRim:0,uFrame:0,uPat:new THREE.Vector4,uPatA:new THREE.Color(0,0,0),uPatB:new THREE.Color(1,1,1),uPatPhase:0});
 // 領域ごとの値。毎コマ書きかえてよい
 const regions=b.regions.map((r,i)=>({r,id:r.id,type:r.type,index:i,host:st.host[i],far:st.far[i+1],h:0,puff:0,phase:1,profile:PROFILE[r.profile]??1,bevel:4,color:new THREE.Color(1,1,1),emit:new THREE.Color(0,0,0),tag:0}));
 let H=null,E=null;const target=(w,h,type)=>{const t=new THREE.WebGLRenderTarget(w,h,{type,format:THREE.RGBAFormat,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,colorSpace:THREE.LinearSRGBColorSpace});return t};
 function pack(scale){let lo=0,hi=.02;for(const q of regions){const base=(q.base??(q.host>=0?regions[q.host].h:q.h))*S,h=q.h*S,o=(q.index+1)*4,w=(n+1)*4,p=q.puff*S;data.set([h,q.profile,q.bevel*scale,q.far],o);data.set([base,p,q.phase,q.tag],o+w);data.set([q.color.r,q.color.g,q.color.b,0],o+w*2);data.set([q.emit.r,q.emit.g,q.emit.b,0],o+w*3);lo=Math.min(lo,h,base,h+p);hi=Math.max(hi,h,base,h+p)}reg.needsUpdate=true;return [lo-.05,hi+.01]}
 return {regions,byId:id=>regions[b.byId.get(id)?.index],S,
  draw(rt,q={}){
   const R=c.renderer,w=rt.width,h=rt.height,u=sm.uniforms;if(!H||H.width!==w||H.height!==h){H?.dispose();E?.dispose();H=target(w,h,THREE.HalfFloatType);E=target(w>>1,h>>1,THREE.HalfFloatType);H.texture.keep=E.texture.keep=true}
   const [lo,hi]=pack(b.H/1080),line=(q.line||0)*S;hm.uniforms.uLine.value=line;quad(R,hm,H);em.uniforms.uLamp.value=q.lamp||white;em.uniforms.uPane.value=q.lamp?q.pane??1:0;quad(R,em,E);
   u.uHeight.value=H.texture;u.uEmit.value=E.texture;u.uTexel.value.set(c.w/w,10/h);u.uZ.value.set(Math.min(lo-line,-.02),hi+.01);
   const L=(q.lights||[]).slice(0,MAXL);u.uLights.value=L.length;L.forEach((l,i)=>{u.uKind.value[i]=LAMP[l.kind]??0;u.uPos.value[i].set(...l.pos,l.soft??.2);u.uCol.value[i].set(...l.color,l.range||10);u.uAim.value[i].set(...(l.aim||[0,0]),l.cone??.8,0)});
   const e=q.eye||[0,0,30];u.uEye.value.set(...e);const k=q.quality??1;u.uSteps.value=Math.round((thumb?26:72)*k);u.uViewSteps.value=q.parallax===false?0:Math.round((thumb?28:64)*k);
   u.uAmbCol.value.set(...(q.ambColor||[1,1,1]));u.uSideCol.value.set(...(q.side||[.8,.8,.8]));u.uShift.value.set(...(q.shift||[0,0]));u.uMode.value=q.mode||0;u.uAlbedo.value=q.albedo||white;u.uBump.value=q.bump||white;u.uTex.value=q.albedo?q.tex??1:0;u.uBumpK.value=q.bump?q.bumpK??1:0;
   for(const [a,v] of [['uAmb','amb'],['uAo','ao'],['uSpec','spec'],['uRough','rough'],['uMetal','metal'],['uFall','fall'],['uShadow','shadow'],['uSpill','spill'],['uInvert','invert'],['uRim','rim']])if(q[v]!==undefined)u[a].value=q[v];
   u.uOccOn.value=q.occluder?1:0;if(q.occluder){u.uOcc.value=q.occluder;u.uOccZ.value=q.occluderZ}u.uFrame.value=(q.frame||0)%64;
   const pt=q.pattern;u.uPat.value.set(pt?.amount||0,pt?.freq||2,{rings:0,rows:1,cols:2,grid:3}[pt?.kind]||0,pt?.own?1:0);u.uPatPhase.value=pt?.phase||0;if(pt?.a)u.uPatA.value.set(...pt.a);if(q.rimColor||pt?.b)u.uPatB.value.set(...(q.rimColor||pt.b));
   quad(R,sm,rt);
  },
  dispose(){H?.dispose();E?.dispose();reg.dispose();white.dispose();hm.dispose();em.dispose();sm.dispose()}};
}
// 色温度（K）を、光の色（linear）にする
export function kelvin(k){const t=k/100,c=v=>Math.min(1,Math.max(0,v/255)),r=t<=66?255:329.698727446*(t-60)**-.1332047592,g=t<=66?99.4708025861*Math.log(t)-161.1195681661:288.1221695283*(t-60)**-.0755148492,b=t>=66?255:t<=19?0:138.5177312231*Math.log(t-10)-305.0447927307;return [r,g,b].map(v=>c(v)**2.2)}
