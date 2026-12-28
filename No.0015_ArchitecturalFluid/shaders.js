// 流体の計算と描画のシェーダー。格子の行は上から下へ数える（画面と同じ向き）。速さの単位は「1秒あたりの格子数」
// 速度は格子の辺に置く（MAC格子）：xは左の辺、yは上の辺
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const LIB=`uniform vec2 uG;uniform sampler2D uV,uSolid;
float velX(vec2 p){return texture(uV,vec2(p.x+.5,p.y)/uG).x;}
float velY(vec2 p){return texture(uV,vec2(p.x,p.y+.5)/uG).y;}
vec2 vel(vec2 p){return vec2(velX(p),velY(p));}
float sdf(vec2 p){return texture(uSolid,p/uG).x;}
vec2 away(vec2 p){float e=.6;vec2 g=vec2(sdf(p+vec2(e,0))-sdf(p-vec2(e,0)),sdf(p+vec2(0,e))-sdf(p-vec2(0,e)));return g/max(length(g),1e-4);}
int kind(ivec2 c){ivec2 s=ivec2(uG);if(c.x<0||c.y<0||c.x>=s.x||c.y>=s.y)return 1;return int(texelFetch(uSolid,c*2+1,0).y+.5);}
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 curl(vec2 p,float t){float e=.05;return vec2(noise(vec3(p+vec2(0,e),t))-noise(vec3(p-vec2(0,e),t)),-noise(vec3(p+vec2(e,0),t))+noise(vec3(p-vec2(e,0),t)))/(2.*e);}
`;
const f=s=>HEAD+LIB+s;
export const QUAD=`#version 300 es
out vec2 uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;

// ---- 気体 ----
export const ADVECT=f(`uniform float uDt,uDrag,uT,uTurb,uScale,uCurl;uniform vec2 uGrav,uWind;uniform sampler2D uDye,uSrc;out vec4 o;
vec2 back(vec2 p){vec2 v=vel(p),m=p-v*uDt*.5;v=vel(m);return p-v*uDt;}
float w(vec2 p){return (velY(p+vec2(1,0))-velY(p-vec2(1,0))-velX(p+vec2(0,1))+velX(p-vec2(0,1)))*.5;}
vec2 force(vec2 p){vec4 d=texture(uDye,p/uG);vec2 g=uGrav*min(d.a,1.6)+uWind*(.12+min(d.a,1.));
 g+=curl(p*uScale,uT*.35)*uTurb*(.15+min(d.a,1.));
 float c=w(p);vec2 n=vec2(abs(w(p+vec2(1,0)))-abs(w(p-vec2(1,0))),abs(w(p+vec2(0,1)))-abs(w(p-vec2(0,1))));n/=max(length(n),1e-3);g+=vec2(n.y,-n.x)*c*uCurl;return g;}
void main(){vec2 c=floor(gl_FragCoord.xy),pu=c+vec2(0,.5),pv=c+vec2(.5,0);float k=exp(-uDrag*uDt);
 vec2 v=vec2(velX(back(pu)),velY(back(pv)))*k;v.x+=force(pu).x*uDt;v.y+=force(pv).y*uDt;
 vec4 s=texelFetch(uSrc,ivec2(c),0);if(s.x>0.)v=mix(v,s.yz,min(1.,s.x*uDt*9.));v=clamp(v,-900.,900.);o=vec4(v,1,1);}`);
// 色と濃さ。往復して誤差を打ち消す（MacCormack法）ことで、輪郭をぼかさずに運ぶ
export const DYE=f(`uniform sampler2D uDye,uSrc,uCol;uniform float uDt,uFade,uSharp,uGain;in vec2 uv;out vec4 o;
void main(){vec2 p=uv*uG;if(sdf(p)<-.8){o=vec4(0);return;}vec2 v=vel(p),q=p-vel(p-v*uDt*.5)*uDt;if(sdf(q)<0.)q+=away(q)*(-sdf(q)+.2);
 vec4 a=texture(uDye,q/uG);vec2 r=q+vel(q)*uDt;vec4 b=texture(uDye,r/uG),c=texture(uDye,uv);
 vec2 e=1./vec2(textureSize(uDye,0));vec4 n1=texture(uDye,q/uG+e*vec2(.5,.5)),n2=texture(uDye,q/uG-e*vec2(.5,.5)),n3=texture(uDye,q/uG+e*vec2(.5,-.5)),n4=texture(uDye,q/uG-e*vec2(.5,-.5));
 vec4 x=clamp(a+(c-b)*.5*uSharp,min(min(n1,n2),min(n3,n4)),max(max(n1,n2),max(n3,n4)));
 x*=exp(-uFade*uDt);x=max(x-uFade*uDt*.006,0.);vec4 s=texture(uSrc,uv);if(s.x>.01){vec3 k=texture(uCol,uv).rgb;float g=s.x*uGain*uDt;x+=vec4(k*g,g);x*=min(1.,1.8/max(x.a,1e-4));}
 int z=kind(ivec2(p));if(z>1)x*=exp(-uDt*(z==3?25.:6.));o=x;}`);

// ---- 圧力（気体・液体で共通）。uWでくり返しを速く収束させる（チェビシェフ加速） ----
export const DIVERGE=f(`uniform sampler2D uCell;uniform bool uLiquid;uniform float uRest,uPack;out vec4 o;
void main(){ivec2 c=ivec2(gl_FragCoord.xy);if(kind(c)!=0||(uLiquid&&texelFetch(uCell,c,0).y<.5)){o=vec4(0);return;}
 float d=texelFetch(uV,c+ivec2(1,0),0).x-texelFetch(uV,c,0).x+texelFetch(uV,c+ivec2(0,1),0).y-texelFetch(uV,c,0).y;
 if(uLiquid)d-=uPack*clamp(texelFetch(uCell,c,0).x-uRest,0.,uRest*2.);o=vec4(d,0,0,1);}`);
export const PRESSURE=f(`uniform sampler2D uP,uPrev,uD,uCell;uniform bool uLiquid;uniform float uW;out vec4 o;
bool wet(ivec2 c){return kind(c)==0&&(!uLiquid||texelFetch(uCell,c,0).y>=.5);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);if(!wet(c)){o=vec4(0);return;}float s=0.,n=0.;
 ivec2 k[4]=ivec2[](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));for(int i=0;i<4;i++){ivec2 q=c+k[i];if(kind(q)==1)continue;n+=1.;if(wet(q))s+=texelFetch(uP,q,0).x;}
 float b=texelFetch(uPrev,c,0).x;o=vec4(n>0.?uW*((s-texelFetch(uD,c,0).x)/n-b)+b:0.,0,0,1);}`);
export const PROJECT=f(`uniform sampler2D uP,uCell;uniform bool uLiquid;out vec4 o;
bool wet(ivec2 c){return kind(c)==0&&(!uLiquid||texelFetch(uCell,c,0).y>=.5);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy),l=c-ivec2(1,0),t=c-ivec2(0,1);vec2 v=texelFetch(uV,c,0).xy;float p=texelFetch(uP,c,0).x;bool w=wet(c);vec2 ok=vec2(1);
 if(kind(c)==1||kind(l)==1)v.x=0.;else if(w||wet(l))v.x-=p-texelFetch(uP,l,0).x;else ok.x=0.;
 if(kind(c)==1||kind(t)==1)v.y=0.;else if(w||wet(t))v.y-=p-texelFetch(uP,t,0).x;else ok.y=0.;
 o=vec4(v,ok);}`);

// ---- 液体（粒子と格子を行き来するFLIP法） ----
const PART=`uniform sampler2D uPos,uAux;uniform int uCols;ivec2 slot(int i){return ivec2(i%uCols,i/uCols);}`;
export const P2G_VS=HEAD+PART+`uniform vec2 uG;flat out vec4 vP;flat out float vK;void main(){vP=texelFetch(uPos,slot(gl_VertexID),0);gl_PointSize=4.;gl_Position=vP.x<0.?vec4(9,9,9,1):vec4(vP.xy/uG*2.-1.,0,1);}`;
export const P2G_FS=HEAD+`flat in vec4 vP;layout(location=0) out vec4 o;layout(location=1) out vec4 c;
float w(vec2 d){d=max(vec2(0),1.-abs(d));return d.x*d.y;}
void main(){vec2 q=floor(gl_FragCoord.xy);float a=w(vP.xy-q-vec2(0,.5)),b=w(vP.xy-q-vec2(.5,0));vec2 d=abs(vP.xy-q-.5);o=vec4(vP.z*a,vP.w*b,a,b);c=vec4(w(vP.xy-q-.5),all(lessThan(d,vec2(.5)))?1.:0.,0,0);if(o.z+o.w+c.x<=0.)discard;}`;
export const NORMALIZE=HEAD+`uniform sampler2D uV;out vec4 o;void main(){vec4 v=texelFetch(uV,ivec2(gl_FragCoord.xy),0);o=vec4(v.z>1e-4?v.x/v.z:0.,v.w>1e-4?v.y/v.w:0.,step(1e-4,v.z),step(1e-4,v.w));}`;
export const FORCE=f(`uniform vec2 uGrav,uWind;uniform float uDt,uVisc,uT,uTurb,uScale;out vec4 o;
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec4 v=texelFetch(uV,c,0);
 if(uVisc>0.){vec4 s=vec4(0);ivec2 k[4]=ivec2[](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));for(int i=0;i<4;i++){vec4 q=texelFetch(uV,clamp(c+k[i],ivec2(0),ivec2(uG)-1),0);s+=vec4(q.xy*q.zw,q.zw);}v.xy=mix(v.xy,vec2(s.z>0.?s.x/s.z:v.x,s.w>0.?s.y/s.w:v.y),uVisc);}
 vec2 g=uGrav+uWind+curl(gl_FragCoord.xy*uScale,uT*.35)*uTurb;v.xy+=g*uDt;if(kind(c)==1||kind(c-ivec2(1,0))==1)v.x=0.;if(kind(c)==1||kind(c-ivec2(0,1))==1)v.y=0.;o=v;}`);
export const SPREAD=f(`out vec4 o;void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec4 v=texelFetch(uV,c,0);vec4 s=vec4(0);ivec2 k[4]=ivec2[](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));for(int i=0;i<4;i++){vec4 q=texelFetch(uV,clamp(c+k[i],ivec2(0),ivec2(uG)-1),0);s+=vec4(q.xy*q.zw,q.zw);}
 if(v.z<.5&&s.z>0.){v.x=s.x/s.z;v.z=1.;}if(v.w<.5&&s.w>0.){v.y=s.y/s.w;v.w=1.;}o=v;}`);
export const MOVE=f(PART+`uniform sampler2D uOld,uList,uCell;uniform float uDt,uFlip,uT,uSeed,uSlip,uSpeed,uJit,uTemp;uniform int uFrom,uNew,uTotal,uListN,uOuts,uInit;uniform vec3 uOut[8];uniform vec4 uKill;uniform vec3 uCol[6];uniform int uColN;
layout(location=0) out vec4 oP;layout(location=1) out vec4 oA;
vec2 old(vec2 p){return vec2(texture(uOld,vec2(p.x+.5,p.y)/uG).x,texture(uOld,vec2(p.x,p.y+.5)/uG).y);}
vec3 ramp(float t){float p=clamp(t,0.,1.)*float(uColN-1);int i=int(min(floor(p),float(max(uColN-2,0))));return mix(uCol[i],uCol[min(i+1,uColN-1)],p-float(i));}
void main(){ivec2 s=ivec2(gl_FragCoord.xy);int id=s.y*uCols+s.x;vec4 P=texelFetch(uPos,s,0),A=texelFetch(uAux,s,0);vec3 h=vec3(float(id%977),float(id/977),uSeed+uT*61.);
 if(P.x<0.){ // 空いている粒子は、順番が来たら流入点から出す
  int k=(id-uFrom+uTotal)%uTotal;if(k>=uNew||uListN==0){oP=P;oA=A;return;}
  int n=int(hash(h)*float(uListN))%uListN;vec4 e=texelFetch(uList,ivec2(n%256,n/256*2),0),e2=texelFetch(uList,ivec2(n%256,n/256*2+1),0);
  vec2 j=vec2(hash(h+7.1),hash(h+3.7))-.5;P=vec4(e.xy+j*e2.y,e.zw*(1.+uJit*(hash(h+1.9)-.5))+uJit*uSpeed*.35*(vec2(hash(h+5.3),hash(h+9.2))-.5));A=vec4(ramp(e2.x),0.);if(sdf(P.xy)<.2){oP=vec4(-1);oA=A;return;}
 }else{
  vec2 g=vel(P.xy),v=mix(g,P.zw+g-old(P.xy),uFlip);float air=texture(uCell,P.xy/uG).x;
  vec2 m=vel(P.xy+g*uDt*.5);vec2 d=air<.4?v*uDt:m*uDt;P.xy+=d;P.zw=v;A.a+=uDt;
 }
 float q=sdf(P.xy);if(q<.35){vec2 n=away(P.xy);P.xy+=n*(.35-q);float vn=dot(P.zw,n);if(vn<0.)P.zw-=n*vn*1.12;P.zw*=uSlip;}
 if(P.x<uKill.x||P.y<uKill.y||P.x>uKill.z||P.y>uKill.w)P=vec4(-1);
 for(int i=0;i<uOuts;i++)if(length(P.xy-uOut[i].xy)<uOut[i].z)P=vec4(-1);
 float L=length(P.zw);if(P.x>=0.&&L>900.)P.zw*=900./L;oP=P;oA=A;}`);

// ---- 光の粒（気体の流れに乗せる） ----
export const DRIFT=f(PART+`uniform float uDt,uT,uSeed,uLife;uniform vec4 uKill;uniform vec2 uWind;layout(location=0) out vec4 oP;layout(location=1) out vec4 oA;
void main(){ivec2 s=ivec2(gl_FragCoord.xy);int id=s.y*uCols+s.x;vec4 P=texelFetch(uPos,s,0),A=texelFetch(uAux,s,0);vec3 h=vec3(float(id%977),float(id/977),uSeed+floor(uT*30.)*.37);
 A.a+=uDt;if(P.x<0.||A.a>uLife*(.4+hash(h.xyx+2.))||sdf(P.xy)<0.){P=vec4(mix(uKill.xy,uKill.zw,vec2(hash(h),hash(h+4.7))),0,0);A=vec4(hash(h+8.),0,0,0);if(sdf(P.xy)<.3)P=vec4(-1);oP=P;oA=A;return;}
 vec2 v=vel(P.xy);v=vel(P.xy+v*uDt*.5);P.xy+=v*uDt;P.zw=v;float q=sdf(P.xy);if(q<.3)P.xy+=away(P.xy)*(.3-q);if(P.x<uKill.x||P.y<uKill.y||P.x>uKill.z||P.y>uKill.w)P=vec4(-1);oP=P;oA=A;}`);
export const DOT_VS=HEAD+PART+`uniform vec2 uG;uniform float uSize,uLife,uK;uniform int uEvery;out vec2 vV;out float vA,vL;
void main(){int i=gl_VertexID/2;vec4 P=texelFetch(uPos,slot(i*uEvery),0),A=texelFetch(uAux,slot(i*uEvery),0);vec2 v=P.zw;float L=length(v);vA=A.x;vL=smoothstep(0.,.3,A.a)*(1.-smoothstep(uLife*.7,uLife*1.2,A.a))*smoothstep(1.,uK,L);
 vec2 p=P.xy-v*(1./30.)*float(gl_VertexID&1)*1.15-vec2(0,(gl_VertexID&1)==1?.02:0.);vV=v;gl_Position=P.x<0.?vec4(9,9,9,1):vec4(p/uG*2.-1.,0,1);}`;
export const DOT_FS=HEAD+`in vec2 vV;in float vA,vL;uniform vec3 uCol[6];uniform int uColN;uniform float uK;out vec4 o;void main(){float t=vA;float p=clamp(t,0.,1.)*float(uColN-1);int i=int(min(floor(p),float(max(uColN-2,0))));o=vec4(mix(uCol[i],uCol[min(i+1,uColN-1)],p-float(i))*vL,vL);}`;
export const FADE=HEAD+`in vec2 uv;uniform sampler2D uA;uniform float uK;out vec4 o;void main(){o=texture(uA,uv)*uK-.0008;}`;

// ---- 描画 ----
export const SPLAT_VS=HEAD+PART+`uniform vec2 uG;uniform float uSize,uSpeed;flat out vec4 vC;flat out float vS;void main(){vec4 P=texelFetch(uPos,slot(gl_VertexID),0);vC=texelFetch(uAux,slot(gl_VertexID),0);vS=length(P.zw)/uSpeed;gl_PointSize=uSize;gl_Position=P.x<0.?vec4(9,9,9,1):vec4(P.xy/uG*2.-1.,0,1);}`;
export const SPLAT_FS=HEAD+`flat in vec4 vC;flat in float vS;layout(location=0) out vec4 o;layout(location=1) out vec4 c;void main(){vec2 d=gl_PointCoord*2.-1.;float w=max(0.,1.-dot(d,d));w=w*w;if(w<=0.)discard;o=vec4(w,w*min(vS,3.),w*min(vC.a,30.),0);c=vec4(vC.rgb*w,w);}`;
export const BLUR=HEAD+`in vec2 uv;uniform sampler2D uA,uB;uniform vec2 uStep;layout(location=0) out vec4 o;layout(location=1) out vec4 c;void main(){vec4 a=vec4(0),b=vec4(0);float s=0.;for(int i=-5;i<=5;i++){float w=exp(-float(i*i)/9.);a+=texture(uA,uv+uStep*float(i))*w;b+=texture(uB,uv+uStep*float(i))*w;s+=w;}o=a/s;c=b/s;}`;
export const GLOW=HEAD+`in vec2 uv;uniform sampler2D uA;uniform vec2 uStep;out vec4 o;void main(){vec4 a=vec4(0);float s=0.;for(int i=-8;i<=8;i++){float w=exp(-float(i*i)/26.);a+=texture(uA,uv+uStep*float(i))*w;s+=w;}o=a/s;}`;
// 結果は「光の色（黒背景で重ねた色）」と不透明度
export const SHADE=f(`in vec2 uv;uniform sampler2D uField,uTint,uDots,uPhoto,uMask;uniform vec2 uRes,uFdir;uniform vec4 uFit;uniform vec3 uCol[6],uFoamCol;uniform int uColN,uLook,uBy,uGuard;uniform bool uLiquid;uniform float uT,uRest,uShine,uFoam,uDeep,uSoft,uOpaque,uDotGain,uWaveK,uHeat,uSeed;uniform bool uBackOn;uniform float uBackLight;
layout(location=0) out vec4 o;layout(location=1) out vec4 e;
vec3 ramp(float t){float p=clamp(t,0.,1.)*float(uColN-1);int i=int(min(floor(p),float(max(uColN-2,0))));return mix(uCol[i],uCol[min(i+1,uColN-1)],p-float(i));}
float field(vec2 q){return texture(uField,q).x;}
vec3 photo(vec2 q){return texture(uPhoto,(q*uRes-uFit.xy)/uFit.zw).rgb;}
void main(){vec2 q=vec2(uv.x,1.-uv.y),px=q*uRes;vec4 m=texture(uMask,q);float a=0.;vec3 c=vec3(0),g=vec3(0);float streak=0.;
 if(uLiquid){
  vec4 F=texture(uField,q),C=texture(uTint,q);float D=F.x/uRest/(.5+.5*smoothstep(-.4,1.3,sdf(q*uG)));vec2 E=2.2/vec2(textureSize(uField,0));
  vec2 G=vec2(field(q+vec2(E.x,0))-field(q-vec2(E.x,0)),field(q+vec2(0,E.y))-field(q-vec2(0,E.y)))/uRest;
  float w=max(fwidth(D)*.8,.03);a=smoothstep(.34-w,.34+w,D);
  float body=smoothstep(.3,1.15,D),sp=F.y/max(F.x,1e-4),age=F.z/max(F.x,1e-4);vec3 tint=C.rgb/max(C.a,1e-4);
  // 面のうねり。中は平らにならし、ふちと流れの速い所だけ波立たせる
  vec2 gp=q*uG;vec2 wob=curl(gp*.16+vec2(0,-uT*1.5),uT*.9)*uWaveK*(.25+min(sp,1.5));
  vec3 N=normalize(vec3(-G*(1.7-body*1.5)+wob*.2,1.));
  vec3 L=normalize(vec3(-.45,-.7,.75)),H=normalize(L+vec3(0,0,1));float dif=.5+.5*dot(N,L),spec=pow(max(dot(N,H),0.),70.)*1.6+pow(max(dot(N,H),0.),14.)*.22,rim=pow(1.-N.z,1.6);
  float depth=clamp((gp.y-0.)/uG.y,0.,1.),t=uBy==0?body*.55+depth*.45:uBy==1?min(sp,1.):uBy==2?clamp(age/6.,0.,1.):0.;vec3 b=uBy==3?tint:ramp(t);
  if(uLook==1){ // 溶岩：古いほど冷えて、表面に黒い殻ができる
   float n=noise(vec3(gp*.10+uSeed,age*.12))*.7+noise(vec3(gp*.24,age*.2))*.3,cool=clamp(age/uHeat-.15,0.,1.),crust=smoothstep(.62-cool*.5,.75-cool*.42,n)*smoothstep(0.,.25,cool)*body;float heat=clamp(1.-cool*.75+min(sp,1.)*.35,0.,1.);
   vec3 hot=ramp(1.-heat);c=mix(hot*(.8+.3*dif+.4*rim),vec3(.05,.032,.03)*(.5+1.2*dif)+spec*.08,crust*.95);g=hot*(1.-crust*.95)*(.2+heat*.35);
  }else if(uLook==2){ // 不透明な液体（絵の具・液体の光）
   c=b*(.42+.7*dif)+vec3(spec)*uShine*.8+b*rim*.35;g=b*uHeat*.2;
  }else{ // 水
   vec3 bg=uBackOn?photo(q+N.xy*.018*vec2(uRes.y/uRes.x,1.))*uBackLight:vec3(0);float thick=1.-exp(-uDeep*(.35+body));
   c=mix(bg*mix(vec3(1),b*1.25,.55),b*(.18+.68*dif),mix(thick,1.,uOpaque));
   float sky=smoothstep(-.2,.9,-N.y);c+=b*rim*.9+vec3(.75,.9,1.)*(spec+rim*sky*.75)*uShine;
float fast=smoothstep(.12,.6,sp);
   float web=pow(1.-abs(noise(vec3(gp*.2+wob*3.,uT*1.1))*2.-1.),12.)*body*(1.-fast);c+=mix(b,vec3(1),.3)*web*.35*uShine;
   vec2 vd=texture(uV,q).xy;float side=vd.x*vd.x/max(dot(vd,vd),1e-3),sg=sign(vd.x);
   float st=mix(noise(vec3(gp.x*.95+wob.x,gp.y*.1-uT*7.,uT*.8))*.6+noise(vec3(gp.x*2.1,gp.y*.2-uT*15.,3.))*.4,noise(vec3(gp.x*.1-uT*7.*sg,gp.y*.95+wob.y,uT*.8))*.6+noise(vec3(gp.x*.2-uT*15.*sg,gp.y*2.1,3.))*.4,smoothstep(.3,.7,side));c*=mix(1.,.38+1.15*smoothstep(.2,.8,st),fast*.85);streak=smoothstep(.5,.85,st)*fast;
  }
  if(uLook!=1){float n=noise(vec3(gp*vec2(.8,.45)-vec2(0,uT*9.),uT*2.)),fo=uFoam*clamp(clamp(sp*.8-.35+(1.-body)*.35,0.,1.)*smoothstep(.4,.85,n+.2*sp)+streak*.55,0.,1.);c=mix(c,uFoamCol*(.78+.3*dif),clamp(fo,0.,.92));}
  g+=c*max(0.,max(c.r,max(c.g,c.b))-.82);
 }else{
  vec4 F=texture(uField,q);float D=F.a;vec2 st=vec2(-.5,-.85)*.013*vec2(uRes.y/uRes.x,1.);float sh=0.;for(int i=1;i<=9;i++)sh+=texture(uField,q+st*float(i)*(.7+.3*hash(vec3(gl_FragCoord.xy,3.)))).a;sh=exp(-sh*.24*uDeep);
  vec3 b=uBy==3?F.rgb/max(D,1e-4):ramp(uBy==1?min(length(vel(q*uG))/uG.y*1.1,1.):1.-exp(-D*1.5));
  if(uLook==3){ // 炎：濃さを温度とみなす
   float n=noise(vec3(q*uG*.22+vec2(0,uT*14.),uT*2.)),h=clamp(D*(.78+.5*n),0.,1.5);b=ramp(1.-smoothstep(.05,1.05,h));a=smoothstep(.03,.5,h);c=b*(.35+.75*smoothstep(.1,1.,h));g=c*(.2+.55*h);
  }else{a=1.-exp(-D*uSoft);if(uLook==4){c=b*(1.05+.4*(1.-exp(-D)));g=b*.35;}else{c=b*(.3+.95*sh);}}
 }
 a=clamp(a,0.,1.);vec4 dots=texture(uDots,q);c*=a;g*=a;vec3 dl=dots.rgb*uDotGain;c+=dl;g+=dl*.8;
 float keep=1.-m.r;if(uGuard==1)keep*=1.-m.g;else if(uGuard==2)keep*=m.g;
 a=max(a,clamp(max(dl.r,max(dl.g,dl.b)),0.,1.));o=vec4(c*keep,a*keep);e=vec4(g*keep,0);}`);
export const FINAL=HEAD+`in vec2 uv;uniform sampler2D uA,uG1,uG2,uMask,uPhoto,uVel;uniform float uBloom,uBackLight,uSpeed;uniform vec4 uFit;uniform vec2 uRes;uniform vec3 uBack,uWin;uniform bool uBackOn;uniform int uMode,uGuard;uniform float uAlpha;out vec4 o;
void main(){vec2 q=vec2(uv.x,1.-uv.y);vec4 s=texture(uA,uv),m=texture(uMask,q);vec3 g=(texture(uG1,uv).rgb*1.1+texture(uG2,uv).rgb*1.2)*uBloom;float keep=1.-m.r;if(uGuard==1)keep*=1.-m.g;else if(uGuard==2)keep*=m.g;
 vec3 c=s.rgb+g*keep;float k=max(c.r,max(c.g,c.b));c=c/max(1.,k)+vec3(max(0.,k-1.)*.3);c=min(c,1.);float a=clamp(max(s.a,max(c.r,max(c.g,c.b))*step(.5,uAlpha)),0.,1.);
 if(uMode==1){o=vec4(vec3(s.a),1);return;}
 if(uMode==2){vec2 v=texture(uVel,q).xy/uSpeed;o=vec4(mix(vec3(.5),vec3(.5+clamp(v,-1.,1.)*.5,.5),s.a),1);return;}
 if(uAlpha>.5){o=vec4(a>0.?min(c/a,1.):vec3(0),a);return;}
 vec3 bg=uBackOn?texture(uPhoto,(q*uRes-uFit.xy)/uFit.zw).rgb*uBackLight:uBack;bg=mix(bg,uWin,uGuard==1?m.g:0.)*(1.-m.r);
 c=bg*(1.-s.a)+c;float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;o=vec4(min(c,1.)+n/255.*step(.003,c),1);}`;
