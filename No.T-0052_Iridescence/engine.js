// 虹色の薄膜。膜の厚さのむらを流し、見る角度と合わせて色を決める
import {lin,rng} from './gl.js?v=20261231-12';
import {filmLUT,LW,LH,TMAX} from './film.js?v=20261231-12';
const TAU=Math.PI*2;
// formとmodeは定数として埋めこみ、形ごとに別のプログラムにする。1本にまとめると、Windows（Direct3D）では変換が100秒以上終わらない
const FS=`in vec2 uv;out vec4 o;
uniform vec3 eye,fwd,right,up,baseCol,envCol,cols[6];uniform vec2 lens,view,flowV;uniform float phase,thick,vary,grad,scale,evo,swirl,bump,bumpS,strength,vivid,rough,base,edge,shapeD,cover,ground,angleK,grating,seed,crease,beat,spin,blobK,rim;
const int form=FORM,mode=MODE;uniform int nc,pal,env,nb,flowN,bands;uniform vec4 bub[32];uniform sampler2D lut,shape,wall;uniform float hasWall;
const float TAU=6.2831853;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 g3(vec3 i){float a=TAU*h3(i),z=2.*h3(i+71.7)-1.;return vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);}
float n3(vec3 p){vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float r[8];for(int k=0;k<8;k++){vec3 e=vec3(k&1,(k>>1)&1,k>>2);r[k]=dot(g3(i+e),f-e);}return 1.5*mix(mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y),mix(mix(r[4],r[5],u.x),mix(r[6],r[7],u.x),u.y),u.z);}
float fb(vec3 p){float s=0.,a=.6;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+vec3(3.1,1.7,5.3);a*=.45;}return s;}
vec3 orb(float k){float a=TAU*phase*evo;return vec3(cos(a+k),sin(a+k*1.7),sin(a+k*2.3))*.45;}
float field(vec3 p){p=p*scale+seed;vec3 w=vec3(n3(p*.7+orb(0.)),n3(p*.7+orb(2.)+9.),n3(p*.7+orb(4.)+21.));return fb(p+w*swirl*1.6+orb(1.)*.6);}
// 流れ：2枚を半周ずらして入れかえ続けるので、始まりと終わりがつながる
float tex(vec3 p){float a=fract(phase*float(flowN)),b=fract(a+.5),w=abs(a*2.-1.),r0=0.,r1=0.;vec3 v=vec3(flowV,0.);int J=flowN==0?1:2;for(int j=0;j<J;j++){vec3 q=flowN==0?p:j==0?p-v*(a-.5):p-v*(b-.5)+vec3(0,0,3.7);float f=field(q);if(j==0)r0=f;else r1=f;}return flowN==0?r0:mix(r0,r1,w)/sqrt(w*w+(1.-w)*(1.-w))*.85;}
vec3 ramp(float t){t=fract(t)*float(nc);int i=int(t);return nc==1?cols[0]:mix(cols[i%nc],cols[(i+1)%nc],smoothstep(0.,1.,fract(t)));}
vec3 film(float t,float c){c=clamp(c,.02,1.);c=mix(1.,c,angleK);if(bands>0)t=(floor(t/${TMAX}.*float(bands))+.5)/float(bands)*${TMAX}.;
 vec3 r;if(pal==1){float k=t*sqrt(max(0.,1.-(1.-c*c)/1.77))/480.;r=ramp(k)*(.12+.5*pow(1.-c,3.))*smoothstep(0.,90.,t);}else r=texture(lut,vec2(t/${TMAX}.*(1.-1./${LW}.)+.5/${LW}.,c*(1.-1./${LH}.)+.5/${LH}.)).rgb;
 float m=dot(r,vec3(.3333));return max(mix(vec3(m),r,vivid),0.);}
float sb(vec3 d,vec3 c,vec2 s,float e){c=normalize(c);vec3 u=normalize(cross(vec3(0,1,0),c)),v=cross(c,u);float z=dot(d,c);if(z<=0.)return 0.;vec2 q=abs(vec2(dot(d,u),dot(d,v))/z);vec2 a=smoothstep(s+e,s-e*.5,q);return a.x*a.y;}
vec3 sky(vec3 d,float r){float e=.03+r*.8;vec3 c;
 if(env==0){c=vec3(.10,.11,.13)+vec3(.35)*smoothstep(-.2,1.,d.y);c+=3.2*sb(d,vec3(-.7,.8,.75),vec2(.42,.6),e)+1.5*sb(d,vec3(.95,.25,.5),vec2(.16,.8),e)+.8*sb(d,vec3(.1,-.9,.5),vec2(.8,.2),e);}
 else if(env==1){c=mix(vec3(.25,.27,.32),vec3(.75,.85,1.1),smoothstep(-.05-e,.05+e,d.y));c+=vec3(2.2,2.,1.7)*smoothstep(.9-e,1.,dot(d,normalize(vec3(-.5,.7,.6))))*1.6+.5*n3(d*3.+4.)*step(0.,d.y);}
 else if(env==2){float a=acos(clamp(d.z,-1.,1.));c=vec3(.08)+2.6*smoothstep(.2+e,.2-e*.5,abs(a-1.05))+.8*smoothstep(.5,0.,a);}
 else c=vec3(1.05);return c*envCol;}
vec3 surface(vec3 n,vec3 v,float t,float kEnv,float r){float c=abs(dot(n,v));vec3 f=film(t,c);vec3 q=reflect(-v,n);vec3 col=f*sky(q,r)*strength*4.;if(grating>0.){vec2 g=normalize(n.xy+1e-4);float a=dot(q.xy-v.xy,vec2(cos(atan(n.y,n.x)*2.),sin(atan(n.y,n.x)*2.)))*2.6+t/420.;vec3 h=clamp(abs(fract(a+vec3(0,.6667,.3333))*6.-3.)-1.,0.,1.);col+=h*h*grating*(.25+.75*pow(abs(dot(n,normalize(v+vec3(-.4,.7,.6)))),3.));}return col*kEnv;}
float thickness(vec3 p){return max(0.,(thick*(1.+beat*.5)-grad*p.y*300.+tex(p)*vary*520.));}
vec3 bumpN(vec3 p,vec3 n,float k){if(k<=0.)return n;vec3 q=p*bumpS*2.+orb(3.)*.5;float e=.03,a=n3(q);vec3 g=vec3(n3(q+vec3(e,0,0))-a,n3(q+vec3(0,e,0))-a,n3(q+vec3(0,0,e))-a)/e;return normalize(n-(g-n*dot(g,n))*k*.35);}
float hgt(vec2 p){float d;if(form==4){vec2 q=p/vec2(1.774,.998)*.5+.5;q=clamp(q,.004,.996);d=min(-texture(shape,q).r/512.*3.548,min(min(q.x,1.-q.x),min(q.y,1.-q.y))*4.-.03);}else d=-texture(wall,uv+(p-(uv*2.-1.)*view)/view*.5).r*.01;return d;}
float blob(vec3 p){float a=TAU*phase*spin;p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;vec3 q=p*2.1+orb(0.);float d=blobK*.16*(sin(q.x*1.3+sin(q.y*1.7))*sin(q.y*1.1+q.z)+.6*sin(q.z*2.3+q.x*1.9+TAU*phase));if(form==7){vec2 r=vec2(length(p.xz)-.68,p.y);return (length(r)-.29+d*.7)*.6;}return (length(p)-.82+d)*.62;}
void main(){
 vec2 q=uv*2.-1.,p=q*view;vec3 rd=normalize(fwd+right*q.x*lens.x+up*q.y*lens.y),V=vec3(0,0,1),c=vec3(0);float a=1.,A=1.;
 if(form==0){vec3 P=vec3(p,0.),n=bumpN(P,V,bump);if(crease>0.){vec3 w=P*bumpS*1.6;float f=0.;vec2 g=vec2(0);for(int i=0;i<5;i++){float h=TAU*h3(vec3(i,seed,3.));vec2 d=vec2(cos(h),sin(h));float s=dot(w.xy,d)*(1.+float(i)*.45)+n3(w*.6+float(i)*7.)*1.4+orb(float(i)).x*.4;float z=fract(s)-.5;g+=d*sign(z)*(.35+.65*abs(z));}n=normalize(n+vec3(g,0.)*crease*.28);}
  vec3 v=normalize(vec3(-p*.32,1.));c=surface(n,v,thickness(P),1.,rough)+baseCol*base*(.3+.7*n.z);}
 else if(form==1||form==2){ // シャボン玉
  A=0.;a=0.;for(int i=0;i<nb;i++){vec4 b=bub[i];vec3 oc=eye-b.xyz;float B=dot(oc,rd),C=dot(oc,oc)-b.w*b.w,h=B*B-C,pxw=b.w*.004;if(h<-pxw)continue;float cov=clamp(h/(b.w*b.w*.012),0.,1.);h=sqrt(max(h,0.));vec3 s=vec3(0);
   for(int k=0;k<2;k++){vec3 P=eye+rd*(-B+(k==0?h:-h)),n=normalize(P-b.xyz);float t=thickness((P-b.xyz)/b.w*.95+vec3(0,0,float(i)*3.7));vec3 m=bumpN(n+float(i),n,bump*.5);if(k==0)m=-m;s=s*(k==0?0.:.85)+surface(m,-rd,t,1.,rough)*(k==0?.55:1.);}
   float f=pow(1.-min(1.,h/b.w),3.);s+=envCol*film(thick,.3)*rim*f*2.;float l=clamp(max(s.r,max(s.g,s.b))*.9+f*.25,0.,1.)*cov;c=c*(1.-l*.6)+s*cov;a=a+(1.-a)*l;A=max(A,cov);}
  }
 else if(form==3){ // 油膜。ぬれた地面の上のまだら
  vec3 P=vec3(p,0.);float f=field(P*.55+11.),m=smoothstep(-.12,.02,f+cover-.5);float t=thickness(P)*smoothstep(-.12,.55,f+cover-.5)*1.5;float gr=fb(P*vec3(22,22,1))*.6+fb(P*7.)*.4;vec3 n=normalize(vec3(-vec2(n3(P*34.),n3(P*34.+9.))*ground*.35*(1.-m*.75),1.));n=bumpN(P,n,bump);vec3 v=normalize(vec3(-p*.32+vec2(0,-.35),1.));c=baseCol*base*(.5+gr*ground)*(1.-m*.5)+surface(n,v,max(t,2.),mix(.12,1.,m),rough)+sky(reflect(-v,n),.4)*.02;}
 else if(form==4||form==5){ // 文字・建物。縁を丸めた板
  float e=form==4?.013:.006,d=hgt(p);vec2 g=vec2(hgt(p+vec2(e,0))-hgt(p-vec2(e,0)),hgt(p+vec2(0,e))-hgt(p-vec2(0,e)))/(2.*e);float x=clamp(d/edge,0.,1.);float s=(1.-x)/max(sqrt(1.-(1.-x)*(1.-x)),.12)*shapeD;vec3 P=vec3(p,0.),n=normalize(vec3(-g*s,1.));n=bumpN(P,n,bump);vec3 v=normalize(vec3(-p*.32,1.));float w=.0035;a=smoothstep(-w*.5,w*.5,d-.0);A=a;c=(surface(n,v,thickness(P)+(1.-x)*140.*shapeD,1.,rough)+baseCol*base*(.25+.75*max(dot(n,normalize(vec3(-.4,.7,.6))),0.)))*a;}
 else{ // かたまり・輪
  float t=0.,d=1.;int i=0;float tb=dot(-eye,rd);t=max(0.,tb-1.6);float mn=9.;for(;i<90;i++){d=blob(eye+rd*t);mn=min(mn,d);if(d<.0008||t>tb+1.6)break;t+=d;}
  if(d<.004){vec3 P=eye+rd*t;vec2 e=vec2(.002,0);vec3 n=normalize(vec3(blob(P+e.xyy)-blob(P-e.xyy),blob(P+e.yxy)-blob(P-e.yxy),blob(P+e.yyx)-blob(P-e.yyx)));vec3 m=bumpN(P,n,bump);c=surface(m,-rd,thickness(P),1.,rough)+baseCol*base*(.2+.8*max(dot(m,normalize(vec3(-.4,.7,.6))),0.))+envCol*rim*film(thick,.3)*pow(1.-abs(dot(n,rd)),3.)*2.;float ed=smoothstep(.0,.16,abs(dot(n,rd)));a=mix(.6,1.,ed);A=1.;c*=a;}else{a=0.;A=0.;}
 }
 if(mode==1){o=vec4(A);return;}if(mode==2){vec3 P=form==0||form==3||form==4||form==5?vec3(p,0.):vec3(p,0.);float t=thickness(P)/1200.;o=vec4(vec3(t)*A,A);return;}
 o=vec4(c,a);}`;
export function createEngine(G,api){
 const {gl}=G,progs={},prog=(f,m)=>progs[f+"_"+m]??=G.program(FS.replace("FORM",f).replace("MODE",m)),zero=G.texture(1,1,{fmt:'rgba8',data:new Uint8Array(4)});let lut=null,lk='',sh=null,shv=-1;
 return {render(s,{phase,frame,target,w,h,output}){
  const cam=api.view(frame),a=api.size[0]/api.size[1],k=s.n1+'|'+s.n2;if(k!==lk){if(lut)gl.deleteTexture(lut.tex);lut=G.texture(LW,LH,{fmt:G.full?'rgba32f':'rgba16f',data:G.full?filmLUT(s.n1,s.n2):null});if(!G.full){gl.bindTexture(gl.TEXTURE_2D,lut.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,LW,LH,0,gl.RGBA,gl.FLOAT,filmLUT(s.n1,s.n2))}lk=k}
  if(api.shape&&shv!==api.shape.version){if(sh)gl.deleteTexture(sh.tex);const S=api.shape,f=new Float32Array(S.w*S.h);for(let y=0;y<S.h;y++)f.set(S.sdf.subarray(y*S.w,y*S.w+S.w),(S.h-1-y)*S.w);sh=G.texture(S.w,S.h,{fmt:'r32f',data:f});shv=S.version}
  const form={film:0,bubble:1,swarm:2,oil:3,shape:4,wall:5,blob:6,ring:7}[s.form],B=new Float32Array(128),r=rng(s.seed),nb=form===1?1:Math.round(s.count);
  if(form===1)B.set([0,0,0,.86*s.bubSize]);else if(form===2){const L=[];for(let i=0;i<nb;i++){const R=.07+.3*r()**2.2,x=(r()*2-1)*a*1.05,z=(r()*2-1)*.9,y0=r(),n=Math.max(1,Math.round(s.rise)),p=r()*TAU,c=(y0+phase*n)%1,m=1.35+R;L.push([x+Math.sin(TAU*phase*Math.ceil(r()*2)+p)*.12,s.rise?(c*2-1)*m:(y0*2-1)*.85+Math.sin(TAU*phase+p)*.08,z,R*s.bubSize])}L.sort((p,q)=>p[2]-q[2]).forEach((v,i)=>B.set(v,i*4))}
  const c=s.colors.map(lin),C=new Float32Array(18);c.forEach((v,i)=>C.set(v,i*3));const fa=s.flowDir*Math.PI/180,b=api.building;
  // 建物の輪郭からの距離は、画素単位の距離場を共通部品から受け取る
  const v={eye:cam.eye,fwd:cam.fwd,right:cam.right,up:cam.up,lens:[cam.aspect/cam.k,1/cam.k],view:[a,1],baseCol:lin(s.baseCol),envCol:lin(s.envCol),cols:C,nc:c.length,phase,thick:s.thick,vary:s.vary,grad:s.grad,scale:s.scale,evo:s.evo,swirl:s.swirl,flowN:s.flow>0?s.flowN:0,flowV:[Math.cos(fa)*s.flow,Math.sin(fa)*s.flow],bump:s.bump,bumpS:s.bumpS,strength:s.strength,vivid:s.vivid,rough:s.rough,base:s.base,edge:s.edge*.12,shapeD:s.shapeD,cover:s.cover,ground:s.ground,angleK:s.angleK,grating:s.grating,seed:(s.seed%211)*1.37,crease:s.crease,beat:api.pulse(frame),spin:s.spin,blobK:s.blobK,rim:s.rim,pal:s.colorMode==='palette'?1:0,env:{studio:0,sky:1,ring:2,flat:3}[s.env],bands:s.bands,nb,bub:B,lut,shape:sh||zero,wall:form===5?wallField(b):zero};
  G.pass(prog(form,output==='matte'?1:output==='thick'?2:0),target,v);
 }};
 function wallField(b){if(!b)return zero;if(wallField.v===b.version&&wallField.t)return wallField.t;if(wallField.t)gl.deleteTexture(wallField.t.tex);const w=768,h=Math.round(768*b.h/b.w),m=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)m[(h-1-j)*w+i]=b.wall[Math.floor((j+.5)/h*b.h)*b.w+Math.floor((i+.5)/w*b.w)];const d=field(m,w,h);const k=2*api.size[0]/api.size[1]/w*100;for(let i=0;i<d.length;i++)d[i]*=k;wallField.v=b.version;return wallField.t=G.texture(w,h,{fmt:'r32f',data:d})}
}
import {distanceField as field} from './gl.js?v=20261231-12';
