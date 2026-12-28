// 煙・雲・炎・星雲。立体の濃さを視線に沿って足し合わせる（レイマーチング）
import {lin,distanceField} from './gl.js?v=20261229-1VER';
import {cloudNoise} from './noise.js?v=20261229-1VER';
const TAU=Math.PI*2;
const FS=`in vec2 uv;out vec4 o;
uniform highp sampler3D vol;uniform sampler2D shape,wall;uniform vec3 eye,fwd,right,up,light,lightCol,coreCol,flow,cols[6];uniform vec2 lens,view;
uniform float phase,scale,cover,soft,dens,thick,vR,vSpin,suck,turb,detail,absorb,emit,lit,amb,core,flowN,rise,taper,size,arms,armT,armN,morph,burst,beat,seed,stretchY,flick,aniso,stars,windK;uniform int form,np,steps,nc,colBy,ls,mode;uniform vec4 pts[8];
const float TAU=6.2831853;
float N(vec3 p){return textureLod(vol,p*.25,0.).r;}
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 ramp(float t){t=clamp(t,0.,.9999)*float(nc-1);int i=int(t);return nc==1?cols[0]:mix(cols[i],cols[i+1],fract(t));}
bool axial(){return form==1||form==2||form==3||form==4;}
// f（-0.5〜0.5）だけ流れにさかのぼった位置。渦と吸引もここで効く
vec3 back(vec3 p,float f){vec3 q=p-flow*f;
 if(axial()){float r=length(q.xz);float k=vSpin*(form==1?.22/(r+.16):form==2?.3/(r+.22):.5/(r+.45));q.xz=R(k*f*2.2)*q.xz;q.xz*=1.+suck*f*.8;if(form==3){vec2 c=vec2(length(p.xz)-.62*size,p.y);vec2 d=R(vSpin*f*2.)*c;float rr=length(q.xz);q.xz*=(d.x+.62*size)/max(rr,.05)*1.;q.y=d.y;}}
 else for(int i=0;i<np;i++){vec2 d=q.xy-pts[i].xy;float g=exp(-dot(d,d)/(vR*vR));d=R(pts[i].w*vSpin*f*3.2*g)*d*(1.+suck*f*g*1.2);q.xy=pts[i].xy+d;}
 return q;}
float fbm(vec3 p){vec3 s=vec3(1.,stretchY,1.);p=p*scale*s+seed;vec3 w=vec3(N(p*.6+vec3(0,phase*0.,3.1)),N(p.yzx*.6+7.7),N(p.zxy*.6+13.3))-.5;p+=w*turb;float a=N(p),b=N(p*2.7+w*1.3+5.1);return a+(b-.5)*detail;}
float noiseAt(vec3 p){if(flowN<.5)return fbm(p);float a=fract(phase*flowN),b=fract(a+.5),w=1.-abs(a*2.-1.);float x=fbm(back(p,a-.5)),y=fbm(back(p,b-.5)+vec3(0,0,5.3));return (mix(y,x,w)-.5)/sqrt(w*w+(1.-w)*(1.-w))+.5;}
// 形の外側ほど0になる包み
float envl(vec3 p,float e2){
 if(form==0)return smoothstep(thick,thick*.25,abs(p.z))*(.75+.25*e2);
 if(form==1){float y=clamp(p.y*.5+.5,0.,1.);float r=(.07+.5*pow(y,taper))*size;vec2 c=vec2(sin(TAU*phase+y*3.),cos(TAU*phase+y*2.4))*.09*(1.-y*.3);float d=length(p.xz-c)/r;return smoothstep(1.35,.5,d)*(.55+.45*smoothstep(.1,.7,d))*smoothstep(1.15,.9,abs(p.y))+.55*smoothstep(.8,0.,length(p.xz)/size)*smoothstep(-.75,-1.02,p.y)*step(-1.1,p.y);}
 if(form==2){float r=length(p.xz)/size,a=atan(p.z,p.x);float s=.5+.5*cos(arms*(a+armT*log(r+.08)-TAU*phase*armN/arms));float h=abs(p.y)/(thick*.35*(1.-.55*smoothstep(0.,1.2,r))+.03);float b=exp(-r*r*14.)*1.1*exp(-pow(p.y/(.2*size),2.));return max(b,(.25+.75*pow(s,1.6))*smoothstep(1.45,.35,r)*exp(-h*h)*1.05);}
 if(form==3){vec2 c=vec2(length(p.xz)-.62*size,p.y);return smoothstep(.36*size,.05,length(c));}
 if(form==4){return smoothstep(1.05*size,.25*size,length(p));}
 if(form==5){float m=0.;for(int i=0;i<np;i++){vec2 d=p.xy-pts[i].xy;float h=max(d.y,0.);float r=(.07+h*.32*taper)*size;float x=d.x-windK*h*h*.35;m=max(m,smoothstep(1.4,.2,length(vec2(x,p.z))/r)*smoothstep(-.12,.06,d.y)*smoothstep(rise,rise*.25,h));}return m;}
 return e2*exp(-pow(p.z/(thick*.45),2.));}
float gn=0.;
float density(vec3 p,float e2,bool full){float e=envl(p,e2);if(e<=.003)return 0.;float n=full?noiseAt(p):N(p*scale*vec3(1.,stretchY,1.)+seed-flow*0.);float v=e*cover*(1.+beat*.4)*1.12-(1.-n),d=smoothstep(0.,soft,v);if(full)gn=v;return d*min(1.,e*3.);}
// 文字・建物の形。1本の視線につき1回だけ調べる
float flat2(vec2 p){float a=0.;float k=burst*(1.-morph);vec2 j=(vec2(N(vec3(p*1.3,seed)),N(vec3(p.yx*1.3,seed+4.)))-.5)*k*2.;
 if(form==6){vec2 q=(p+j)/vec2(2.2/1.24,1.2375/1.24)*.5+.5;float d=texture(shape,clamp(q,.002,.998)).r/512.*3.548;a=smoothstep(.05+.35*(1.-morph)*burst,-.035,d)*mix(.25+.4*burst,1.,morph);a=mix(a,max(a,.6*smoothstep(1.5,.2,length(p/vec2(1.5,.8)))),(1.-morph)*step(.01,burst));}
 else{for(int i=0;i<40;i++){float h=float(i)/39.*rise,ws=rise*.03;vec2 q=(p-vec2(windK*h*h*.4,h)+j*.3*float(i)/39.-vec2((N(vec3(p*2.2-vec2(0,h),seed+9.))-.5)*h*.9,0.))/view*.5+.5;float d=texture(wall,clamp(q,.001,.999)).r;a=max(a,smoothstep(-.015-ws,.02+ws*.4,d-h*.09)*pow(1.-float(i)/40.,1.1));}if(form==8)a=smoothstep(-.05,.04,texture(wall,p/view*.5+.5).r);a*=mix(.0,1.,morph);}
 return a;}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 q=uv*2.-1.;vec3 rd=normalize(fwd+right*q.x*lens.x+up*q.y*lens.y);float zT=form==0?thick:form==5?.6*size+.3:form>=6?thick:0.;float t0,t1;
 if(form==0||form>=5){t0=(eye.z-zT)/max(-rd.z,1e-3);t1=(eye.z+zT)/max(-rd.z,1e-3);if(rd.z>-.05){t0=0.;t1=6.;}t0=max(t0,.02);}
 else{float rr=form==1?1.5:form==2?1.5*size:form==3?1.05*size:1.08*size;vec3 oc=eye;float b=dot(oc,rd),c=dot(oc,oc)-rr*rr,h=b*b-c;if(h<0.){t0=1.;t1=0.;}else{h=sqrt(h);t0=max(-b-h,.02);t1=-b+h;}}
 float T=1.;vec3 C=vec3(0);if(t1>t0){float e2=1.;if(form==0){float x=morph;e2=1.;}
  if(form>=6)e2=flat2((eye+rd*(eye.z/max(-rd.z,1e-3))).xy);
  float dt=(t1-t0)/float(steps),t=t0+dt*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float mu=dot(rd,light),ph=mix(1.,.55+.9*pow(.5+.5*mu,6.)*2.2+.25*pow(.5-.5*mu,2.),aniso);
  if(e2>.004)for(int i=0;i<steps;i++){vec3 p=eye+rd*t;float d=density(p,e2,true);if(form<6)d*=smoothstep(0.,.02,morph)*step(1.-morph,1.-(1.-morph)*.0);
   if(form<6&&morph<1.)d=max(0.,d-(1.-morph)*1.05);
   if(d>.003){float s=0.,raw=gn;if(lit>0.){float sd=.09;for(int k=1;k<=ls;k++){s+=density(p+light*sd*float(k)*.9,e2,k==1)*float(k==1?1:1);}s*=sd*dens*absorb*1.6;}
    float cl=0.;vec3 cc=vec3(0);if(core>0.){if(axial()){float r=length(p*vec3(1.,form==1?.35:1.,1.));cl=.012/(r*r+.02);}else for(int k=0;k<np;k++){vec3 v=p-vec3(pts[k].xy,0.);cl+=.012/(dot(v,v)+.02);}}
    float v=colBy==0?d:colBy==1?p.y*.5+.5:colBy==2?clamp(length(p.xz)/1.2/size,0.,1.):clamp((N(p*scale*.45+seed+20.)-.5)*1.8+.5,0.,1.);
    float hot=d;if(emit>0.){float y=form==5?0.:0.;for(int k=0;k<np&&form==5;k++)y=max(y,1.-max(p.y-pts[k].y,0.)/rise);hot=smoothstep(-.02,max(soft,.3)*1.25,raw)*(form==5?mix(.45,1.1,y):1.);}
    vec3 c=ramp(emit>0.&&colBy==0?hot:v);float pw=1.-exp(-d*3.);
    vec3 L=c*lit*(lightCol*exp(-s)*ph*(.35+.65*pw)*.62+amb*.55*(.55+.45*p.y)*vec3(.8,.9,1.1)*exp(-s*.25))+c*emit*hot*mix(.35,1.1,hot)*flick+coreCol*cl*core*(1.+beat*2.);
    float a=1.-exp(-d*dens*absorb*dt*9.),k=lit>0.||mode==1?a:1.-exp(-d*dens*dt*9.);C+=T*L*(absorb>.05?a/max(absorb,.05)*min(1.,absorb+.0):0.)*1.+(absorb<=.05?T*L*k:vec3(0));T*=1.-a;if(T<.01)break;}
   t+=dt;}}
 if(stars>0.){vec2 g=(uv*view/view.y)*70.;for(int l=0;l<2;l++){vec2 i=floor(g),f=fract(g)-.5;float r=h2(i+float(l)*37.+seed);if(r>1.-stars*.35){vec2 c=(vec2(h2(i+3.1),h2(i+9.7))-.5)*.7;float m=h2(i+5.5);float tw=.7+.3*sin(TAU*(phase*floor(1.+m*4.)+m));C+=T*mix(vec3(.7,.8,1.),vec3(1.,.85,.7),m)*exp(-dot(f-c,f-c)*mix(500.,120.,m*m))*tw*(.4+2.*m*m*m);}g=g*.53+17.;}}
 o=mode==1?vec4(1.-T):vec4(C,1.-T);}`;
const UP=`in vec2 uv;out vec4 o;uniform sampler2D src;uniform float k;void main(){vec2 e=k/vec2(textureSize(src,0));o=texture(src,uv)*.28+(texture(src,uv+e)+texture(src,uv-e)+texture(src,uv+vec2(e.x,-e.y))+texture(src,uv+vec2(-e.x,e.y)))*.11+(texture(src,uv+vec2(e.x,0)*1.4)+texture(src,uv-vec2(e.x,0)*1.4)+texture(src,uv+vec2(0,e.y)*1.4)+texture(src,uv-vec2(0,e.y)*1.4))*.07;}`;
export function createEngine(G,api){
 const {gl}=G,pr=G.program(FS),upP=G.program(UP),zero=G.texture(1,1,{fmt:'rgba8',data:new Uint8Array(4)}),vol=G.volume(64,cloudNoise(64));let rt=null,sh=null,shv=-1,wt=null,wv='';
 const S=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 return {render(s,{phase,frame,target,w,h,output}){
  const a=api.size[0]/api.size[1],cam=api.view(frame),k=s.res/100,W=Math.max(160,Math.round(w*k)),H=Math.max(90,Math.round(h*k));if(!rt||rt.w!==W||rt.h!==H){rt?.free();rt=G.target(W,H)}
  if(api.shape&&shv!==api.shape.version){if(sh)gl.deleteTexture(sh.tex);const P=api.shape,f=new Float32Array(P.w*P.h);for(let y=0;y<P.h;y++)f.set(P.sdf.subarray(y*P.w,y*P.w+P.w),(P.h-1-y)*P.w);sh=G.texture(P.w,P.h,{fmt:'r32f',data:f});shv=P.version}
  const b=api.building,bk=(b?.version??-1)+s.form;if(b&&bk!==wv&&(s.form==='window'||s.form==='wall')){wv=bk;if(wt)gl.deleteTexture(wt.tex);const X=512,Y=Math.round(512*b.h/b.w),m=new Float32Array(X*Y);for(let j=0;j<Y;j++)for(let i=0;i<X;i++){const q=Math.floor((j+.5)/Y*b.h)*b.w+Math.floor((i+.5)/X*b.w);m[(Y-1-j)*X+i]=s.form==='window'?(b.out[q]?0:1-b.wall[q]):b.wall[q]}const d=distanceField(m,X,Y);for(let i=0;i<d.length;i++)d[i]=-(d[i]+(s.form==='window'?1.2:0))*2*a/X;wt=G.texture(X,Y,{fmt:'r32f',data:d})}
  const c=s.colors.map(lin),C=new Float32Array(18);c.forEach((v,i)=>C.set(v,i*3));const form={fill:0,tornado:1,galaxy:2,ring:3,ball:4,plume:5,shape:6,window:7,wall:8}[s.form];
  const pts=new Float32Array(32),sg={same:()=>1,alt:i=>i%2?-1:1}[s.vDir];s.points.forEach((p,i)=>pts.set([(p[0]/api.size[0]*2-1)*a+Math.cos(TAU*(phase+i*.37))*s.wander*.2,1-p[1]/api.size[1]*2+Math.sin(TAU*(phase+i*.37))*s.wander*.14,0,sg(i)],i*4));
  const e=(1-s.hold)/2,x=Math.min(phase,1-phase),mo=s.appear==='stay'?1:s.appear==='inout'?S(x/Math.max(e,.02)):s.appear==='in'?S(phase/Math.max(.05,1-s.hold)):1-S((phase-s.hold)/Math.max(.05,1-s.hold));
  const ly=s.lightYaw*Math.PI/180,lp=s.lightPitch*Math.PI/180,fd=s.flowDir*Math.PI/180,q=output==='matte'?1:0;
  G.pass(pr,rt,{vol,shape:sh||zero,wall:wt||zero,eye:cam.eye,fwd:cam.fwd,right:cam.right,up:cam.up,light:[Math.sin(ly)*Math.cos(lp),Math.sin(lp),Math.cos(ly)*Math.cos(lp)],lightCol:lin(s.lightCol).map(v=>v*s.light),coreCol:lin(s.coreCol),flow:[Math.cos(fd)*s.flow,Math.sin(fd)*s.flow,s.flowZ],cols:C,nc:c.length,lens:[cam.aspect/cam.k,1/cam.k],view:[a,1],phase,scale:s.scale,cover:s.cover,soft:s.soft,dens:s.dens,thick:s.thick,vR:s.vR,vSpin:s.vSpin,suck:s.suck,turb:s.turb,detail:s.detail,absorb:s.absorb,emit:s.emit,lit:s.lit,amb:s.amb,core:s.core*(s.emit>0?1:Math.max(0,1-s.flicker+s.flicker*3*Math.pow(Math.max(0,Math.sin(TAU*phase*5+1)*Math.sin(TAU*phase*13)),6))),flowN:s.flowN,rise:s.rise,taper:s.taper,size:s.size,arms:s.arms,armT:s.armT,armN:s.armN,morph:mo,burst:s.burst,beat:api.pulse(frame),seed:(s.seed%64)*.731,stretchY:s.stretch,flick:1+(s.emit>0?1:0)*s.flicker*(.5*Math.sin(TAU*phase*Math.round(s.sec*3))+.35*Math.sin(TAU*phase*Math.round(s.sec*7)+1)),aniso:s.aniso,stars:q?0:s.stars,windK:s.windK,form,np:s.points.length,steps:Math.round(s.steps),colBy:s.colBy,ls:Math.round(s.shadowN),mode:q,pts});
  G.pass(upP,target,{src:rt,k:.8});
 }};
}
