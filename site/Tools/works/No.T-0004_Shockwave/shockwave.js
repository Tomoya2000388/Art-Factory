// No.T-0004 Shockwave：衝撃波の描画エンジン（WebGL2・外部ライブラリなし）
// 絵は「設定」と「時刻」だけで決まる。同じ設定なら何度録画しても同じ動きになり、本番とマットなどの複数素材が必ずそろう。
//
// 座標系：画面の高さの半分を1とする。衝撃波は1枚の平面の上を広がり、tiltで平面を奥へ倒す。
//   平面座標 (x, y, h) … h は平面からの高さ
export const WIDTH=1920,HEIGHT=1080,FPS=30,MAX_WAVES=6,MAX_SPARKS=1200;
const MAX_COLORS=6,BLOOM_LEVELS=5;
export const FORMS=['ring','sphere','dome'];
export const OUTPUTS=['normal','matte','map'];

// 1周の長さ（フレーム数）。すべての波が消えてから次の周に入るので、つなぎ目は必ず一致する
export const cycleFrames=s=>Math.max(1,Math.round((s.life+(s.waves-1)*s.delay+s.gap)*FPS));

const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
#define TAU 6.2831853
const float CAM=3.;
uniform float uTime,uLife,uPower,uSize,uDelay,uTilt,uRoll,uSeed;
uniform int uWaves,uForm;
uniform vec2 uCenter;
uniform vec3 uColors[${MAX_COLORS}];uniform int uColorCount;
vec3 pal(float t){float p=clamp(t,0.,1.)*float(uColorCount-1);int i=min(int(p),max(uColorCount-2,0));return mix(uColors[i],uColors[min(i+1,uColorCount-1)],p-float(i));}
float hash(float n){return fract(sin(n*12.9898+uSeed*.137)*43758.5453);}
float hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031+uSeed*.0137);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float reach(float p){return uSize*(1.-pow(1.-p,uPower));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`;
const QUAD=`#version 300 es
out vec2 vUv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vUv=p*.5+.5;gl_Position=vec4(p,0,1);}`;

// ---------- 波の本体：発光・煙・ゆがみの3枚を同時に描く ----------
const WAVE=COMMON+`
in vec2 vUv;
layout(location=0) out vec4 oGlow;layout(location=1) out vec4 oSmoke;layout(location=2) out vec4 oShift;
uniform sampler3D uNoise;
uniform float uLine,uWidth,uBody,uContour,uRays,uFiber,uBeads,uArcs,uDust,uDustHeight,uFire,uFlash,uRough,uDistort;
uniform vec3 uSmokeColor,uCoreColor;
float n1(vec3 p){return texture(uNoise,p/8.).r;}
float fbm(vec3 p){return n1(p)*.55+n1(p*2.03+3.1)*.29+n1(p*4.11+7.7)*.16;}
float gauss(float x){return exp(-x*x);}

// 先端がほどけてできる粒と、内側へ伸びる繊維。円周を等分したマスに1つずつ置く
vec2 fibers(float ang,float r,float R,float w,float count,float id,float p,float px){
 float u=ang/TAU*count,cell=floor(u);vec2 sum=vec2(0);
 for(int k=-1;k<=1;k++){
  float c=mod(cell+float(k),count),h=hash2(vec2(c,id)),h2=hash2(vec2(c,id+17.));
  float side=(u-cell-float(k)-.5-(h-.5)*.8)*TAU/count*r;
  float tip=R-w*(.1+2.2*h2*h2)*p;
  float thick=max(TAU*R/count*.2,px),back=r-tip;
  float dot_=gauss(length(vec2(side,back))/max(thick*1.5,px));
  float tail=back<0.?exp(back/(w*(.8+2.2*h)))*gauss(side/(thick*.7)):0.;
  sum+=vec2(dot_*(.5+h),tail*(.3+.7*h2));
 }
 return sum;
}
// 稲妻：短い時間ごとに形が切り替わる
float arcs(vec2 dir,float ang,float r,float R,float p,float id,float px){
 float tick=floor(uTime*18.),v=0.;
 for(int j=0;j<3;j++){
  float s=tick*1.37+float(j)*5.3+id*9.1;
  float rr=R*(1.+.26*(fbm(vec3(dir*2.8,s))-.5)+.09*(n1(vec3(dir*13.,s))-.5));
  float gate=smoothstep(.42,.6,n1(vec3(dir*1.7,s+2.)));
  v+=gate*gauss((r-rr)/.09)*(px*1.5+.0016)/(abs(r-rr)+px*.6+.0008);
 }
 float cnt=17.,u=ang/TAU*cnt;
 float bend=(fbm(vec3(r*5.,floor(u)*3.7,tick*1.9+id))-.5)*1.5;
 float c=floor(u),f=u-c-.5+bend*.8,on=step(.35,hash2(vec2(c+id*31.,tick)));
 float len=mix(.35,.95,hash2(vec2(c,tick+5.)));
 v+=on*smoothstep(R*(1.-len),R,r)*smoothstep(R*1.03,R*.98,r)*(px*1.8+.0018)/(abs(f)*TAU/cnt*r+px*.6+.0008)*gauss(f*TAU/cnt*r/.09);
 return min(v,9.)*smoothstep(R*1.6+.1,R*1.15,r);
}

void main(){
 vec2 screen=(vUv*2.-1.)*vec2(${WIDTH}./${HEIGHT}.,1.)-uCenter;
 vec2 s=rot(-uRoll)*screen;
 float ct=cos(uTilt),st=sin(uTilt);
 vec3 ro=vec3(0.,-CAM*st,CAM*ct),rd=vec3(s.x,s.y*ct+CAM*st,s.y*st-CAM*ct);
 float b=length(s),px=2./${HEIGHT}.;
 bool hit=rd.z<-1e-4;
 float th=hit?-ro.z/rd.z:1e3;
 vec2 g=(ro+rd*th).xy;
 float r=max(length(g),1e-4),ang=atan(g.y,g.x);vec2 dir=g/r;
 float pxr=min(px*th*(1.+st/max(-rd.z,.05)*st*2.),.2);
 vec3 E=vec3(0);vec2 shift=vec2(0);
 // 画面上で「波の外側」を向く方向
 vec2 out2=normalize(vec2(dFdx(r),dFdy(r))+1e-7);
 if(uForm==1){out2=screen/max(length(screen),1e-4);}

 for(int i=0;i<uWaves;i++){
  float id=float(i),a=uTime-id*uDelay;if(a<=0.||a>=uLife)continue;
  float p=a/uLife,R=reach(p),amp=pow(1.-p,1.25)*smoothstep(0.,.02,p)*(1.-.1*id);
  float w=uWidth*(.35+.9*p);

  vec3 W=vec3(0);
  if(uForm!=1&&hit){
   float wob=(fbm(vec3(dir*2.3,id*3.+p*.8))-.5)*1.1+(n1(vec3(dir*9.,id*5.+p*2.))-.5)*.35;
   wob*=uRough;wob+=uBeads*.035*p*(n1(vec3(dir*17.,id*3.+1.))+n1(vec3(dir*41.,id*3.+4.))-1.);
   float rr=r-R*wob,d=rr-R,din=min(d,0.),inside=1.-smoothstep(-pxr,pxr,d);
   float rn=clamp(rr/max(R,1e-3),0.,1.2),depth=clamp(-d/(w*6.),0.,1.);
   vec3 col=pal(depth);
   float broken=uBeads*smoothstep(.22,.62,p);
   // 先端の線：外側は鋭く、内側はなだらかに落ちる
   float lw=max(w*.42,pxr);
   float line=d>0.?gauss(d/max(w*.16,pxr*1.2)):exp(din/lw);
   line*=.75+.5*n1(vec3(dir*6.,id+p*3.));
   W+=pal(depth*.6)*line*uLine*2.6*(1.-broken*.92);
   // 帯：先端のすぐ内側を満たす光
   float body=inside*exp(din/(w*2.6))*(1.-.55*p)*(.6+.6*fbm(vec3(dir*4.,rn*3.-p*2.)));
   W+=col*body*uBody*1.1*(1.-broken*.7);
   // 等高線：年輪のような線を乱流でゆがめる
   if(uContour>0.){
    float warp=fbm(vec3(g/(R+.12)*4.2,id*2.+p*1.5));
    float k=rn*(12.+6.*R)+(warp-.5)*11.,ln=abs(fract(k)-.5)*2.;
    float gate=smoothstep(.4,.66,fbm(vec3(g/(R+.12)*5.+5.,id+p)));
    float in0=mix(.22,.72,sqrt(p));float zone=smoothstep(in0,in0+.22,rn)*smoothstep(1.02,.86,rn);
    W+=pal(.35+depth*.6)*pow(ln,8.)*gate*zone*uContour*2.6;
   }
   if(uRays>0.){
    float ry=pow(n1(vec3(dir*21.,id*4.+.5)),4.)*7.+pow(n1(vec3(dir*47.,id*4.+2.5)),5.)*8.;
    W+=col*ry*inside*pow(rn,2.2)*exp(din/(w*3.+R*.3))*uRays*1.1;
   }
   if(uFiber+uBeads>0.&&abs(d)<w*18.){
    vec2 f=fibers(ang,rr,R,w,floor(130.+90.*uSize),id,p,pxr)+.7*fibers(ang,rr,R-w*.9*p,w,floor(200.+70.*uSize),id+7.,p,pxr);
    W+=pal(.05)*f.x*uBeads*smoothstep(.12,.5,p)*2.2+pal(.25+depth*.5)*f.y*uFiber*smoothstep(.05,.4,p)*1.3;
   }
   if(uArcs>0.)W+=pal(depth*.7)*arcs(dir,ang,r,R,p,id,pxr)*uArcs*.55;
     shift+=out2*gauss(d/(w*1.6+.05))*pow(1.-p,.8)*smoothstep(0.,.04,p);
  }

  // 球・ドーム：視線と球の交点を、手前と奥の2回描く
  if(uForm!=0){
   vec3 c=vec3(0);float A=dot(rd,rd),B=dot(ro,rd),C=dot(ro,ro)-R*R,D=B*B-A*C;
   if(D>0.){
    for(int k=0;k<2;k++){
     float t=(-B+(k==0?-1.:1.)*sqrt(D))/A;vec3 q=ro+rd*t;
     float show=uForm==2?smoothstep(-.01,.01,q.z):1.;if(t<0.||show<=0.)continue;
     vec3 n=q/R;float fres=1.-abs(dot(n,rd)/sqrt(A));
     float veins=1.-abs(2.*fbm(n*2.6+vec3(id*3.,p*1.3,0.))-1.);
     float skin=pow(veins,9.)*(uContour+uBody*.35)*1.3;
     float ln=pow(clamp(abs(fract((fbm(n*1.7+id)+n.z*.2)*9.)-.5)*2.,0.,1.),10.)*uContour*.8;
     float rim=pow(fres,2.4)*uLine*1.9+pow(fres,1.1)*uBody*.28;
     c+=(pal(1.-fres)*(rim+skin*.6+ln*.6))*show*(k==0?1.:.55);
     if(uArcs>0.){float tk=floor(uTime*18.);float v=abs(fbm(n*2.2+tk*1.7+id)-.5);c+=pal(.2)*show*uArcs*min(.006/(v+.0015),3.)*.6*smoothstep(.45,.6,n1(n*1.5+tk));}
    }
    c*=smoothstep(0.,1.,(1.-length(cross(ro,rd))/sqrt(A)/R)*R/px*.7);
   }
   W+=c;
   if(uForm==1)shift+=out2*gauss((length(cross(ro,rd))/sqrt(A)-R)/(w*1.6+.05))*pow(1.-p,.8)*smoothstep(0.,.04,p);
  }

  E+=W*amp;

  // 中心の閃光と、十字に伸びる光
  if(uFlash>0.){
   float f=exp(-p*8.)*smoothstep(0.,.015,p)*uFlash*(1.-.4*min(id,1.)),sz=.035+uSize*.05*(1.-exp(-p*9.));
   vec2 hd=s/max(b,1e-4);
   float spikes=pow(n1(vec3(hd*7.,id*2.+uTime*1.5)),5.)*7.*exp(-b/(sz*2.2));
   float core=gauss(b/sz)*5.+exp(-b/(sz*1.3))*1.2+spikes*.7;
   core+=exp(-abs(s.x)/(sz*3.))*gauss(s.y/(sz*.12))*1.6;
   E+=mix(uCoreColor,vec3(1),gauss(b/(sz*.8))*.8)*core*f;
  }
 }

 // 煙と炎：平面の上に厚みのある層を置き、視線に沿って積み重ねる
 vec4 S=vec4(0);
 if(uDust+uFire>0.){
  float top=uDustHeight*.55*uSize;
  float t0,t1;float ta=(top-ro.z)/rd.z,tb=(0.-ro.z)/rd.z;
  if(abs(rd.z)<1e-4){t0=0.;t1=2.4;}else{t0=min(ta,tb);t1=max(ta,tb);}
  if(ro.z<top&&ro.z>0.)t0=0.;
  float maxR=uSize*1.25;float A=dot(rd.xy,rd.xy),B=dot(ro.xy,rd.xy),C=dot(ro.xy,ro.xy)-maxR*maxR,D=B*B-A*C;
  if(D>0.&&A>1e-6){t0=max(t0,(-B-sqrt(D))/A);t1=min(t1,(-B+sqrt(D))/A);}else if(C>0.)t1=-1.;
  t0=max(t0,.12);t1=min(t1,2.6);
  if(t1>t0){
   const int STEPS=30;float dt=(t1-t0)/float(STEPS),len=dt*length(rd);
   float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   float T=1.;vec3 C2=vec3(0),F=vec3(0);
   for(int k=0;k<STEPS;k++){
    vec3 q=ro+rd*(t0+dt*(float(k)+jit));float qr=length(q.xy);
    for(int i=0;i<uWaves;i++){
     float id=float(i),a=uTime-id*uDelay;if(a<=0.||a>=uLife)continue;
     float p=a/uLife,R=reach(p)*.95,wd=uWidth*1.5+uSize*(.05+.2*p),dd=qr-R+wd*.3;
     float env=dd>0.?gauss(dd/(wd*.55)):gauss(dd/(wd*(1.1+1.5*p)));
     float H=top*(.3+.7*sqrt(p));env*=smoothstep(1.,.15,q.z/H);
     if(env<.02)continue;
     vec3 nq=vec3(q.xy/(R+.35)*(4.2+uSize*1.6),q.z/(H+.1)*2.-p*1.6+id*3.);
     float n=fbm(nq),den=smoothstep(.38,.66,n+(env-.6)*.4)*env;
     if(den<.004)continue;
     float fade=pow(1.-p,1.1)*smoothstep(0.,.04,p);
     float lit=clamp(.62+(n-fbm(nq+vec3(.12,.2,.22)))*3.4+q.z/H*.3,.18,1.25);
     float al=1.-exp(-den*len*fade*uDust*26./(.4+uSize*.6));
     vec3 sc=uSmokeColor*lit+pal(0.)*exp(-p*5.)*uFlash*.35;
     C2+=T*sc*al;
     float heat=clamp(den*.75+(n-.5)*3.2+.12-p*.85,0.,1.);
     F+=T*pal(1.-heat)*heat*heat*len*uFire*fade*13./(.4+uSize*.6);
     T*=1.-al;
    }
    if(T<.02)break;
   }
   S=vec4(C2,1.-T);E=E*mix(1.,T,.65)+F;
  }
 }
 oGlow=vec4(E,1);oSmoke=S;oShift=vec4(shift*uDistort,0,1);
}`;

// ---------- 飛び散る粒子：位置は時刻から直接求める ----------
const SPARK_VS=COMMON+`
uniform float uSparkSize,uSparkTrail,uSparkSpeed,uGravity,uSparkSpread;uniform int uSparkCount;
out vec2 vP;out vec3 vC;flat out float vLen;
vec3 place(float a,vec3 v,float drag){return v*(1.-exp(-drag*a))/drag;}
vec3 view(vec3 q){float c=cos(uTilt),s=sin(uTilt);return vec3(q.x,q.y*c+q.z*s,-q.y*s+q.z*c);}
void main(){
 int n=gl_InstanceID%uSparkCount,wave=gl_InstanceID/uSparkCount;float k=float(n)+float(wave)*1301.;
 float a=uTime-float(wave)*uDelay,h1=hash(k+.1),h2=hash(k+.37),h3=hash(k+.73),h4=hash(k+.91),h5=hash(k+1.21);
 float life=uLife*mix(.45,1.,h4);gl_Position=vec4(2,2,2,1);vP=vec2(0);vC=vec3(0);vLen=0.;
 if(a<=0.||a>=life)return;
 float an=h1*TAU,z;vec3 d;
 if(uForm==0){z=(h2-.5)*1.3*uSparkSpread;d=normalize(vec3(cos(an),sin(an),z));}
 else{z=uForm==1?h2*2.-1.:h2;float q=sqrt(max(0.,1.-z*z));d=vec3(cos(an)*q,sin(an)*q,z);}
 float drag=2.2/uLife,speed=uSize*uSparkSpeed*mix(.25,1.7,h3*h3)*drag*1.15;
 float back=max(0.,a-uLife*.16*uSparkTrail);
 vec3 fall=vec3(0,-uGravity*uSize*1.4/(uLife*uLife),0);
 vec3 A=view(place(a,d*speed,drag))+fall*a*a,B=view(place(back,d*speed,drag))+fall*back*back;
 if(A.z>CAM*.9||B.z>CAM*.9)return;
 mat2 ro=rot(uRoll);
 vec2 sa=ro*(A.xy*CAM/(CAM-A.z)),sb=ro*(B.xy*CAM/(CAM-B.z));
 float rad=uSparkSize*.0065*mix(.35,1.6,h5*h5)*CAM/(CAM-A.z),soft=max(rad,1.1/${HEIGHT}.);
 vec2 ax=sa-sb;float len=length(ax);ax=len>1e-5?ax/len:vec2(1,0);
 vec2 e=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID&2)==0?-1.:1.)*3.*soft;
 vec2 base=e.x<0.?sb:sa,pos=base+ax*e.x+vec2(-ax.y,ax.x)*e.y+uCenter;
 vP=vec2(e.x<0.?-len+e.x:e.x,e.y)/soft;vLen=len/soft;
 float left=1.-a/life;
 vC=mix(pal(h5),vec3(1),.25*left)*pow(left,.7)*smoothstep(0.,.02,a/uLife)*3.2*min(1.,rad/soft*1.4);
 gl_Position=vec4(pos.x*${HEIGHT}./${WIDTH}.,pos.y,0,1);
}`;
const SPARK_FS=`#version 300 es
precision highp float;in vec2 vP;in vec3 vC;flat in float vLen;
layout(location=0) out vec4 o;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
void main(){float head=exp(-dot(vP,vP)*1.1),tail=0.;
 if(vP.x<0.&&vLen>.5){float f=1.+vP.x/vLen;tail=f>0.?f*f*.35*exp(-vP.y*vP.y*3.):0.;}
 o=vec4(vC*(head+tail),0);o1=vec4(0);o2=vec4(0);}`;

const BLUR=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uStep;
void main(){vec3 c=texture(uTex,vUv).rgb*.227027;
 c+=(texture(uTex,vUv+uStep*1.384615).rgb+texture(uTex,vUv-uStep*1.384615).rgb)*.316216;
 c+=(texture(uTex,vUv+uStep*3.230769).rgb+texture(uTex,vUv-uStep*3.230769).rgb)*.070270;
 o=vec4(min(c,vec3(60)),1);}`;

// ---------- 仕上げ：にじみを足し、背景に重ねる ----------
const FINAL=`#version 300 es
precision highp float;in vec2 vUv;out vec4 o;
uniform sampler2D uGlowTex,uSmokeTex,uShiftTex,uBack;
uniform sampler2D uB0,uB1,uB2,uB3,uB4;
uniform vec3 uBg;uniform float uGlow,uCore,uChroma,uShiftMax,uExposure;uniform int uOut,uBackMode;uniform vec2 uCover;
vec3 back(vec2 uv){
 if(uBackMode==0)return uBg;
 if(uBackMode==1)return texture(uBack,(uv-.5)*uCover+.5).rgb;
 vec2 g=uv*vec2(32,18),f=abs(fract(g)-.5);float l=smoothstep(.46,.49,max(f.x,f.y));
 float ck=mod(floor(g.x)+floor(g.y),2.);return mix(mix(vec3(.17,.19,.23),vec3(.23,.26,.31),ck),vec3(.62,.68,.76),l);
}
void main(){
 vec2 sh=texture(uShiftTex,vUv).xy;
 if(uOut==2){o=vec4(.5+.5*clamp(vec2(sh.x,-sh.y)/max(uShiftMax,.001),-1.,1.),.5,1);return;}
 vec3 E=texture(uGlowTex,vUv).rgb;
 vec3 B=texture(uB0,vUv).rgb*.34+texture(uB1,vUv).rgb*.26+texture(uB2,vUv).rgb*.2+texture(uB3,vUv).rgb*.13+texture(uB4,vUv).rgb*.07;
 E=(E+B*uGlow*1.5)*uExposure;
 float l=max(E.r,max(E.g,E.b));E+=vec3(l*l*.22*uCore);
 vec3 c=pow(1.-exp(-E),vec3(1./2.2));
 float ae=max(c.r,max(c.g,c.b));float cut=max(0.,ae-.02)/.98;c*=ae>0.?cut/ae:0.;ae=cut;
 vec4 S=clamp(texture(uSmokeTex,vUv),0.,1.);
 float al=1.-(1.-S.a)*(1.-ae);vec3 col=c+S.rgb*(1.-ae);
 float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 float dither=al>.004&&al<.996?n/255.:0.;
 if(uOut==1){o=vec4(vec3(al+dither),1);return;}
 if(uOut==3){o=vec4(al>0.?col/al:vec3(0),al);return;}
 // 内容が sh の向きへ動いて見えるよう、逆側の画素を読む
 vec2 uv=sh/vec2(${WIDTH},${HEIGHT}),k=uv*uChroma*.35;vec3 bg;
 if(uBackMode==0)bg=uBg;else bg=vec3(back(vUv-uv-k).r,back(vUv-uv).g,back(vUv-uv+k).b);
 o=vec4(bg*(1.-al)+col+dither,1);
}`;

function compile(gl,vs,fs){
 const p=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error('シェーダーを準備できませんでした：'+gl.getShaderInfoLog(s));
  gl.attachShader(p,s);
 }
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error('シェーダーを準備できませんでした：'+gl.getProgramInfoLog(p));
 const loc={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const name=gl.getActiveUniform(p,i).name.replace('[0]','');loc[name]=gl.getUniformLocation(p,name)}
 return {p,loc};
}
// 8マス周期で継ぎ目なくつながる3Dパーリンノイズ
function noiseVolume(){
 const N=64,P=8,out=new Uint8Array(N*N*N);let s=20261228;
 const rnd=()=>{s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0;return ((s^s>>>13)>>>0)/4294967296};
 const grad=new Float32Array(P*P*P*3);
 for(let i=0;i<P*P*P;i++){const z=rnd()*2-1,a=rnd()*Math.PI*2,q=Math.sqrt(1-z*z);grad.set([Math.cos(a)*q,Math.sin(a)*q,z],i*3)}
 const fade=t=>t*t*t*(t*(t*6-15)+10),mix=(a,b,t)=>a+(b-a)*t;
 for(let z=0,o=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++,o++){
  const X=x*P/N,Y=y*P/N,Z=z*P/N,i=X|0,j=Y|0,k=Z|0,fx=X-i,fy=Y-j,fz=Z-k;
  const c=(a,b,d)=>{const q=(((k+d)%P)*P*P+((j+b)%P)*P+(i+a)%P)*3;return grad[q]*(fx-a)+grad[q+1]*(fy-b)+grad[q+2]*(fz-d)};
  const u=fade(fx),v=fade(fy),w=fade(fz);
  const n=mix(mix(mix(c(0,0,0),c(1,0,0),u),mix(c(0,1,0),c(1,1,0),u),v),mix(mix(c(0,0,1),c(1,0,1),u),mix(c(0,1,1),c(1,1,1),u),v),w);
  out[o]=Math.max(0,Math.min(255,Math.round((n*.75+.5)*255)));
 }
 return {N,out};
}
const linear=hex=>[1,3,5].map(i=>(parseInt(hex.slice(i,i+2),16)/255)**2.2);
const plain=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);

export function createShockwaveEngine({canvas,state,onLost=()=>{}}){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 if(!gl)throw Error('このブラウザではWebGL2を利用できません。');
 if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw Error('このGPUは高精度の描画（浮動小数点テクスチャ）に対応していません。');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost()});
 const wave=compile(gl,QUAD,WAVE),spark=compile(gl,SPARK_VS,SPARK_FS),blur=compile(gl,QUAD,BLUR),final=compile(gl,QUAD,FINAL);
 gl.bindVertexArray(gl.createVertexArray());
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);

 function texture(w,h,internal=gl.RGBA16F,format=gl.RGBA,type=gl.HALF_FLOAT){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,internal,w,h,0,format,type,null);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return t;
 }
 function target(w,h,textures){
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  textures.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));
  gl.drawBuffers(textures.map((_,i)=>gl.COLOR_ATTACHMENT0+i));
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE&&!gl.isContextLost())throw Error('描画用メモリを準備できませんでした。');
  return {f,w,h,t:textures};
 }
 const scene=target(WIDTH,HEIGHT,[texture(WIDTH,HEIGHT),texture(WIDTH,HEIGHT),texture(WIDTH,HEIGHT)]);
 const bloom=Array.from({length:BLOOM_LEVELS},(_,i)=>{const w=WIDTH>>i+1,h=HEIGHT>>i+1;return [0,1].map(()=>target(w,h,[texture(w,h)]))});
 const {N,out}=noiseVolume(),noise=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_3D,noise);gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,N,N,N,0,gl.RED,gl.UNSIGNED_BYTE,out);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_3D,k,v);
 const backTex=texture(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE);let backAspect=0,alphaTarget=null;

 const use=prog=>{gl.useProgram(prog.p);return (type,name,...v)=>{const l=prog.loc[name];if(l)gl['uniform'+type](l,...v)}};
 const bind=(u,unit,name,tex,kind=gl.TEXTURE_2D)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(kind,tex);u('1i',name,unit)};
 const into=t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.f:null);gl.viewport(0,0,t?t.w:WIDTH,t?t.h:HEIGHT)};
 const center=s=>[(s.posX-WIDTH/2)/(HEIGHT/2),(HEIGHT/2-s.posY)/(HEIGHT/2)];

 function shared(u,time){
  const s=state,flat=new Float32Array(MAX_COLORS*3);s.colors.slice(0,MAX_COLORS).forEach((c,i)=>flat.set(linear(c),i*3));
  for(const [n,v] of Object.entries({uTime:time,uLife:s.life,uPower:s.power,uSize:s.size,uDelay:s.delay,uTilt:s.tilt*Math.PI/180,uRoll:-s.roll*Math.PI/180,uSeed:s.seed%1000}))u('1f',n,v);
  u('1i','uWaves',s.waves);u('1i','uForm',FORMS.indexOf(s.form));u('2f','uCenter',...center(s));
  u('3fv','uColors',flat);u('1i','uColorCount',Math.min(MAX_COLORS,s.colors.length));
 }
 function draw(time,mode,dest){
  const s=state;
  into(scene);gl.disable(gl.BLEND);
  let u=use(wave);shared(u,time);bind(u,0,'uNoise',noise,gl.TEXTURE_3D);
  for(const [n,k] of Object.entries({uLine:'line',uWidth:'width',uBody:'body',uContour:'contour',uRays:'rays',uFiber:'fiber',uBeads:'beads',uArcs:'arcs',uDust:'dust',uDustHeight:'dustHeight',uFire:'fire',uFlash:'flash',uRough:'rough',uDistort:'distort'}))u('1f',n,s[k]);
  u('3f','uSmokeColor',...plain(s.smoke));u('3f','uCoreColor',...linear(s.core));
  gl.drawArrays(gl.TRIANGLES,0,3);
  if(s.sparks>0){
   u=use(spark);shared(u,time);u('1i','uSparkCount',s.sparks);
   for(const [n,k] of Object.entries({uSparkSize:'sparkSize',uSparkTrail:'sparkTrail',uSparkSpeed:'sparkSpeed',uGravity:'gravity',uSparkSpread:'sparkSpread'}))u('1f',n,s[k]);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,s.sparks*s.waves);gl.disable(gl.BLEND);
  }
  u=use(blur);let src=scene.t[0];
  for(const [a,b] of bloom){
   into(a);bind(u,0,'uTex',src);u('2f','uStep',1/a.w,0);gl.drawArrays(gl.TRIANGLES,0,3);
   into(b);bind(u,0,'uTex',a.t[0]);u('2f','uStep',0,1/a.h);gl.drawArrays(gl.TRIANGLES,0,3);src=b.t[0];
  }
  into(dest);u=use(final);
  bind(u,0,'uGlowTex',scene.t[0]);bind(u,1,'uSmokeTex',scene.t[1]);bind(u,2,'uShiftTex',scene.t[2]);bind(u,3,'uBack',backTex);
  bloom.forEach((l,i)=>bind(u,4+i,'uB'+i,l[1].t[0]));
  const cover=backAspect?backAspect>WIDTH/HEIGHT?[WIDTH/HEIGHT/backAspect,1]:[1,backAspect/(WIDTH/HEIGHT)]:[1,1];
  u('3f','uBg',...plain(s.background));u('1f','uGlow',s.glow);u('1f','uCore',s.white);u('1f','uChroma',s.chroma);u('1f','uShiftMax',s.distort);u('1f','uExposure',s.exposure);
  u('1i','uOut',mode);u('1i','uBackMode',s.backMode==='image'&&backAspect?1:s.backMode==='grid'?2:0);u('2f','uCover',...cover);
  gl.drawArrays(gl.TRIANGLES,0,3);
 }
 return {
  render(frame){draw(frame/FPS,OUTPUTS.indexOf(state.output),null)},
  setBackground(image){
   if(!image){backAspect=0;return} // 画像を外した
   gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,backTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);backAspect=image.width/image.height;
  },
  // 背景なしの画像（ストレートアルファ）
  transparentImage(frame){
   alphaTarget??=target(WIDTH,HEIGHT,[texture(WIDTH,HEIGHT,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE)]);
   draw(frame/FPS,3,alphaTarget);
   const raw=new Uint8Array(WIDTH*HEIGHT*4),img=new ImageData(WIDTH,HEIGHT),row=WIDTH*4;
   gl.readPixels(0,0,WIDTH,HEIGHT,gl.RGBA,gl.UNSIGNED_BYTE,raw);
   for(let y=0;y<HEIGHT;y++)img.data.set(raw.subarray((HEIGHT-1-y)*row,(HEIGHT-y)*row),y*row);
   return img;
  }
 };
}
