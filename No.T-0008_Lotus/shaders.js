// 花・葉・演出・合成のシェーダー。色はすべて「画面に出る値」のまま計算する（元のツールと同じ）
// 出力は乗算済みアルファ。背景は最後の合成で敷くので、輪郭に背景色がにじまない
const GUARD=`
uniform float guard;uniform int remap,keyBlue;
// 元のツールの緑よけ。緑が赤・青より強い分を削り、選んだ色に置きかえる。青背景のときは青を削る
vec3 keyGuard(vec3 c){
 if(guard<=0.)return c;
 if(keyBlue==1){
  float th=max(c.r,c.g)*.88;
  if(c.b>th){float e=(c.b-th)*guard;c.b-=e;c.r=min(1.,c.r+e*.9);c.g=min(1.,c.g+e*.45);}
  return c;
 }
 float th=max(c.r,c.b)*.88;
 if(c.g>th){
  float e=(c.g-th)*guard;c.g-=e;
  if(remap==0){c.r=min(1.,c.r+e*.95);c.g=min(th,c.g+e*.28);}
  else if(remap==1){c.r=min(1.,c.r+e*.85);c.b=min(1.,c.b+e*.85);}
  else if(remap==2){c.b=min(1.,c.b+e);}
  else{c.r=min(1.,c.r+e*.92);c.b=min(1.,c.b+e*.92);}
 }
 return c;
}`;

export const partVertex=`
attribute vec2 info;               // x:色相のずれ y:明るさ
uniform float mirrorPass,wob;
varying vec2 vUv;varying vec3 vN,vP,vO;varying vec2 vInfo;
void main(){
 vUv=uv;vO=position;vInfo=info;
 mat3 m=mat3(instanceMatrix);
 vec3 n=m*(normal/max(vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])),vec3(1e-8)));
 vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
 if(mirrorPass>.5)w.x+=sin(w.y*2.6+wob)*.09*min(1.,-w.y);
 vec4 p=viewMatrix*w;
 vP=-p.xyz;vN=normalMatrix*n;
 gl_Position=projectionMatrix*p;
}`;

// KIND 0:花びら 1:がく・花托の裏 2:葉 3:芯・宝珠 4:しべ・茎 5:光の輪 6:波紋 7:はちす（花托）
export const partFragment=`
uniform vec3 pal[6];uniform int palN;
uniform vec3 sepA,sepB,stamenC,coreC,leafC;
uniform float glow,lineW,near,far,hueTime,mirrorPass;
uniform int fin,depthOut;
varying vec2 vUv;varying vec3 vN,vP,vO;varying vec2 vInfo;
${GUARD}
vec3 ramp(float t){
 vec3 c=pal[0];float x=clamp(t,0.,1.)*float(palN-1);
 for(int i=1;i<6;i++){if(i<palN)c=mix(c,pal[i],clamp(x-float(i-1),0.,1.));}
 return c;
}
vec3 hue(vec3 c,float a){
 if(a==0.)return c;
 vec3 k=vec3(.57735);float s=sin(a),q=cos(a);
 return clamp(c*q+cross(k,c)*s+k*dot(k,c)*(1.-q),0.,1.);
}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
 vec3 V=normalize(vP);float ndv=abs(dot(N,V)),v=vUv.y,H=vInfo.x+hueTime;
 float centre=abs(vUv.x-.5)*2.;
 vec3 c,tip,core=coreC;      // 地の色、縁や光の色
 float px;                   // 輪郭線からの距離（画素）
#if KIND==0
 c=ramp(smoothstep(0.,.95,v));tip=ramp(1.);
#elif KIND==1
 c=mix(sepA,sepB,smoothstep(0.,1.,v));tip=sepB;
#elif KIND==2
 c=leafC*(.55+.6*v);tip=min(vec3(1.),leafC*1.7+.08);
#elif KIND==3
 c=coreC;tip=coreC;
#elif KIND==4
 c=stamenC;tip=stamenC;
#elif KIND==7
 c=mix(stamenC,coreC,.35);tip=coreC;
#else
 c=ramp(1.);tip=c;
#endif
 c=hue(c,H);tip=hue(tip,H);
#if KIND==5
 // 光の輪（元のツールと同じ不透明度）
 if(depthOut==1)discard;
 gl_FragColor=vec4(keyGuard(c),1.)*.48*vInfo.y;
#elif KIND==6
 // 水面の波紋。infoのyが広がり具合
 if(depthOut==1)discard;
 float r=length(vUv-.5)*2.,q=vInfo.y;
 float a=exp(-pow((r-q)*22.,2.))+.55*exp(-pow((r-q*.68)*22.,2.));a*=(1.-q)*.7*step(r,1.);
 gl_FragColor=vec4(keyGuard(c),1.)*a;
#else
 #if KIND<=1
  vec2 fw=max(fwidth(vUv),vec2(1e-5));
  px=min(min(vUv.x,1.-vUv.x)/fw.x,(1.-v)/fw.y);
  if(v<.86)px=min(px,abs(vUv.x-.5)/fw.x+lineW*.35);
 #elif KIND==2
  float ang=vUv.x*13.,fa=max(fwidth(ang),1e-5);
  px=min((1.-v)/max(fwidth(v),1e-5),abs(fract(ang)-.5)/fa+lineW*.3);
 #else
  px=max(0.,(ndv-.38)*30.);
 #endif
 float L=1.-smoothstep(lineW*.5,lineW*.5+1.,px);
 if(depthOut==1){
  if(fin==3&&L<.5){gl_FragColor=vec4(0.);return;}
  gl_FragColor=vec4(vec3(mix(1.,.08,clamp((vP.z-near)/(far-near),0.,1.))),1.);return;
 }
 float rim=pow(1.-ndv,2.1);
 float dk=max(dot(N,normalize(vec3(.35,.8,.55))),0.),df=max(dot(N,normalize(vec3(-.4,-.75,.45))),0.);
 vec3 o;float a=1.;
 #if KIND==7
  // 上面に実の穴を並べる
  float d=length(vO.xz),hole=0.;
  if(vO.y>.2){float an=atan(vO.z,vO.x);
   float r1=length(vec2(d-.23,(fract(an/6.28318*6.)-.5)*.23)),r2=length(vec2(d-.42,(fract(an/6.28318*13.)-.5)*.2));
   hole=1.-smoothstep(.045,.07,min(min(d,r1),r2));}
  c=mix(c,sepA*.6,hole*.85);
 #endif
 if(fin==0){                                   // 標準（元のツールの質感）
  #if KIND==0
   vec3 p=c;
   p+=tip*((sin(vUv.x*44.)*.5+.5)*.055*(1.-centre)+exp(-centre*6.5)*.24);
   p=p*(gl_FrontFacing?1.:.88)+core*exp(-v*4.2)*(gl_FrontFacing?.68:.35);
   o=p*(.58+dk*.42+df*.28)*glow+tip*(rim*.58+smoothstep(.74,1.,centre)*.36)*glow;
  #elif KIND==1
   vec3 p=c+tip*pow(sin(vUv.x*31.4159)*.5+.5,3.)*.25;
   o=(p*(max(dot(N,normalize(vec3(.2,-.8,.6))),0.)*.45+.65)+tip*pow(1.-ndv,2.)*.5)*glow;
  #elif KIND==2
   float vein=exp(-abs(fract(vUv.x*13.)-.5)*16./(.25+v));
   o=(c*(.6+dk*.55+df*.2)+tip*(vein*.28+rim*.3+smoothstep(.95,1.,v)*.35))*mix(1.,glow,.5);
  #elif KIND==3
   o=c;
  #else
   o=c*(.95+.5*dk)+c*c*.35;
  #endif
 }else if(fin==1){                             // 金属
  vec3 R=reflect(-V,N);float up=R.y*.5+.5;
  float band=smoothstep(.35,.75,sin(R.x*3.2+R.y*5.4+1.))*.95+smoothstep(.86,.98,up)*1.4;
  o=c*(.16+.8*up*up+band)*mix(.75,1.15,glow*.5)+tip*rim*.55+vec3(1.,.97,.9)*smoothstep(.93,1.,up)*.35;
 }else if(fin==2){                             // ガラス（重なるほど明るい）
  float s=pow(max(dot(reflect(-V,N),normalize(vec3(.3,.7,.6))),0.),24.);
  o=(c*.055+tip*(rim*.34+(1.-smoothstep(0.,lineW*2.+2.,px))*.24)+vec3(s)*.4)*glow;
  a=clamp(max(o.r,max(o.g,o.b)),0.,1.);
 }else if(fin==3){                             // 線画（面は透明のまま、後ろの線だけ隠す）
  o=min(tip*glow,vec3(1.))*L;a=L;
 }else if(fin==4){                             // ネオン
  o=c*.07+tip*exp(-px/(lineW*5.+4.))*.55*glow+mix(tip,vec3(1.),.35)*L*glow;
 }else if(fin==5){                             // オーロラ
  vec3 ir=.5+.5*cos(6.28318*(vec3(0.,.33,.67)+ndv*1.15+v*.45+vInfo.x)+hueTime);
  o=(c*(.3+.45*dk+.2*df)+ir*.55*(.4+.6*max(max(tip.r,tip.g),tip.b))+vec3(rim*.45))*mix(.7,1.,glow*.6);
 }else if(fin==6){                             // 灯籠（内側からの明かり）
  float fib=h21(floor(vec2(vUv.x*90.,v*26.)))*.09+h21(floor(vec2(vUv.x*22.,v*130.)))*.07;
  #if KIND==3
   o=min(vec3(1.),c*1.3+.15);
  #else
   o=(c*(.42+1.05*exp(-v*1.9))+core*exp(-v*2.6)*.55)*(.92-fib)*glow*.85*(gl_FrontFacing?1.:.86);
  #endif
 }else{                                        // アニメ塗り
  float l=dk*.75+df*.3+.35;l=l>.78?1.12:l>.5?.9:.66;
  o=(c*l+core*step(v,.16)*.25)*mix(.75,1.15,glow*.5);
  o=mix(o,c*.22,L);
 }
 o=keyGuard(min(o*vInfo.y,vec3(1.)));
 if(fin==3)o=min(o,vec3(a));
 vec4 f=vec4(o,a);
 if(mirrorPass>.5)f*=.42;
 gl_FragColor=f;
#endif
}`;

export const dustVertex=`
attribute vec2 info;uniform float unit;varying vec2 vInfo;
void main(){vInfo=info;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=info.x*unit/max(.1,-p.z);gl_Position=projectionMatrix*p;}`;
export const dustFragment=`
uniform vec3 dustC;uniform int shape;varying vec2 vInfo;
${GUARD}
void main(){
 vec2 p=gl_PointCoord*2.-1.;float a=.9,d=length(p);
 if(shape==1)a*=1.-smoothstep(.75,1.,d);
 else if(shape==2)a*=clamp(exp(-d*d*9.)+max(0.,1.-abs(p.x)*9.)*max(0.,1.-abs(p.y))+max(0.,1.-abs(p.y)*9.)*max(0.,1.-abs(p.x)),0.,1.);
 else if(shape==3)a*=pow(max(0.,1.-d),2.)*.75;
 a*=vInfo.y;gl_FragColor=vec4(keyGuard(dustC)*a,a);
}`;

// 花の後ろに置く後光
export const haloFragment=`
uniform vec3 coreC,dustC;uniform float power,turn,rays;varying vec2 vUv;
${GUARD}
void main(){
 vec2 p=vUv*2.-1.;float r=length(p),a=atan(p.y,p.x)+turn;
 float ray=pow(.5+.5*cos(a*rays),3.)*.8+pow(.5+.5*cos(a*rays*.5+.8),6.)*.5;
 float ring=exp(-pow((r-.62)*42.,2.))*.7+exp(-pow((r-.36)*42.,2.))*.4;
 float k=(ray*smoothstep(.12,.3,r)*pow(max(0.,1.-r),1.3)*1.5+exp(-r*r*9.)*.8+ring)*power;
 k=clamp(k,0.,1.)*(1.-smoothstep(.95,1.,r));
 vec3 c=keyGuard(mix(coreC,dustC,smoothstep(0.,.8,r)));gl_FragColor=vec4(c*k,k);
}`;

export const flatVertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const planeVertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export const blurFragment=`
uniform sampler2D map;uniform vec2 dir;varying vec2 vUv;
void main(){vec4 s=texture2D(map,vUv)*.1964;
 s+=(texture2D(map,vUv+dir*1.41)+texture2D(map,vUv-dir*1.41))*.2969;
 s+=(texture2D(map,vUv+dir*3.29)+texture2D(map,vUv-dir*3.29))*.0945;
 s+=(texture2D(map,vUv+dir*5.18)+texture2D(map,vUv-dir*5.18))*.0104;gl_FragColor=s;}`;
export const compositeFragment=`
uniform sampler2D map,blur;uniform vec3 back;uniform float chroma,bloom,aspect,fold,flip;uniform int mode; // 0:背景つき 1:透過 2:白黒マット 3:奥行き
varying vec2 vUv;
${GUARD}
void main(){
 vec2 uv=vUv;
 if(fold>1.){ // 万華鏡
  vec2 p=(uv-.5)*vec2(aspect,1.);float r=length(p),s=6.283185/fold,a=mod(atan(p.x,p.y)+s*.5,s)-s*.5;a=abs(a);
  p=r*vec2(sin(a),cos(a));uv=p/vec2(aspect,1.)+.5;uv=1.-abs(1.-mod(uv,2.));
 }
 if(flip>.5)uv.x=.5-abs(uv.x-.5);
 vec4 t=texture2D(map,uv);
 if(mode==3){gl_FragColor=vec4(t.rgb,1.);return;}
 vec3 c=t.a>.001?clamp(t.rgb/t.a,0.,1.):vec3(0.);
 c=keyGuard(c);
 float a=clamp(t.a,0.,1.);
 // クロマキー背景では半透明の縁を締めて、背景色の混ざりを防ぐ（元のツールと同じ）
 if(chroma>.5&&mode!=1)a=smoothstep(.12,.65,a);
 vec3 p=c*a;
 if(bloom>0.){
  vec3 g=texture2D(blur,uv).rgb*bloom;
  if(chroma>.5&&mode!=1)p=min(p+g*a*.6,vec3(a));
  else{p=1.-(1.-min(p,1.))*(1.-min(g,1.));a=max(a,max(p.r,max(p.g,p.b)));}
 }
 if(mode==1)gl_FragColor=vec4(p,a);
 else if(mode==2)gl_FragColor=vec4(vec3(a),1.);
 else gl_FragColor=vec4(back*(1.-a)+p,1.);
}`;
