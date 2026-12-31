// ガラスとプリズムの屈折。色ごとに曲がり方を変えて元の映像を何度も読み、重ねて虹のにじみを作る
import {lin,camera,distanceField} from './gl.js?v=20261231-13';
import {shards,STRIDE} from './shards.js?v=20261231-13';
const TAU=Math.PI*2,CAM={yaw:0,pitch:0,dist:3.0777,fov:36};
const SRC=`in vec2 uv;out vec4 o;uniform sampler2D img,shape;uniform vec2 view,fit,mv;uniform float phase,dens,zoom,spd;uniform int kind,nc;uniform vec3 cols[6];const float TAU=6.2831853;
vec3 ramp(float t){t=fract(t)*float(nc);int i=int(t);return nc==1?cols[0]:mix(cols[i%nc],cols[(i+1)%nc],smoothstep(0.,1.,fract(t)));}
void main(){vec2 p=(uv*2.-1.)*view/zoom;float a=1.;vec3 c=vec3(0);float P=phase*spd;
 if(kind==0){vec2 q=(p/view/fit)*.5+.5+mv*vec2(sin(TAU*phase),cos(TAU*phase))*.03;vec4 t=texture(img,q);a=t.a*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);c=t.rgb*a;}
 else if(kind==1){vec2 q=p;for(int i=1;i<4;i++){float f=float(i);q+=.55/f*vec2(sin(f*q.y*1.6+TAU*P+f),cos(f*q.x*1.4-TAU*P+f*2.));}c=ramp(.5*q.x*dens*.35+.25*q.y*dens*.35);c*=.55+.6*smoothstep(-1.,1.,sin(q.x*2.+q.y));}
 else if(kind==2){float x=p.x*dens*1.5-P,k=floor(x),f=fract(x);c=cols[int(mod(k,float(nc)))]*smoothstep(0.,.03,f)*smoothstep(.62,.59,f);}
 else if(kind==3){float d=1e3;float w=.0035;float s=0.;vec2 g=abs(fract(p*dens*1.5+vec2(-P,0))-.5)/(dens*1.5);s=max(smoothstep(w*1.6,w*.6,g.x),smoothstep(w*1.6,w*.6,g.y));c=ramp(p.x*.15+p.y*.2)*s*1.6;}
 else if(kind==4){float t=TAU*phase*floor(spd);float s=0.;for(int i=0;i<3;i++){float f=float(i);float an=.35*sin(t+f*2.1)+f*.5-.5;float d=abs(dot(p-vec2((f-1.)*.55*view.x+.15*sin(t+f),0.),vec2(cos(an),sin(an))));s+=smoothstep(.022*dens*.5+.006,.012*dens*.5,d)*1.6+.05/(1.+d*d*900.);}c=mix(vec3(1),cols[0],.0)*s;}
 else{vec2 q=p/vec2(2.2/1.24,1.2375/1.24)*.5+.5;float d=texture(shape,clamp(q,.002,.998)).r;float m=smoothstep(.6,-.6,d);c=ramp(p.x*.22*dens*.3-P)*m*1.2;a=m;}
 o=vec4(c,a);}`;
// WindowsのChrome・Edge（Direct3D）での変換の失敗を避けるため、ループの回数は定数にして途中で抜け、ループの中の読み取りはtextureLodにする
const GLASS=`uniform sampler2D src;uniform vec2 view;uniform float ior,disp,depth,frost,refl,tintK,clear;uniform vec3 tint;uniform int ns;uniform vec3 cw[24];
float hsh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 look(vec2 p){return textureLod(src,p/view*.5+.5,0.);}
float sb(vec3 d,vec3 c,vec2 s,float e){c=normalize(c);vec3 u=normalize(cross(vec3(0,1,0),c)),v=cross(c,u);float z=dot(d,c);if(z<=0.)return 0.;vec2 q=abs(vec2(dot(d,u),dot(d,v))/z);vec2 a=smoothstep(s+e,s-e,q);return a.x*a.y;}
vec3 env(vec3 d){return vec3(.05,.06,.08)+vec3(.25,.3,.38)*smoothstep(0.,1.,d.y)+3.*sb(d,vec3(-.7,.8,.75),vec2(.35,.6),.05)+1.8*sb(d,vec3(.95,.2,.5),vec2(.14,.9),.05)+.9*sb(d,vec3(.2,-.9,.6),vec2(.7,.12),.04);}
// n1：手前の面、n2：奥の面。2つの面で曲げた先の映像を色ごとに読む
vec4 glass(vec2 p,vec3 n1,vec3 n2,float th,float amt,float a0){vec3 V=vec3(0,0,-1),c=vec3(0);float al=0.,j=hsh(gl_FragCoord.xy+.5)-.5;vec2 fr=(vec2(hsh(gl_FragCoord.xy*1.3+7.),hsh(gl_FragCoord.yx*1.7+3.))-.5)*frost*.16;
 for(int i=0;i<24;i++){if(i>=ns)break;float s=ns==1?0.:(float(i)+.5+j*.9)/float(ns)-.5,k=ior+disp*s*.4;vec3 r=refract(V,n1,1./k);vec2 q=r.xy/max(-r.z,.2)*th;vec3 r2=refract(r,n2,k);if(dot(r2,r2)<.01)r2=reflect(r,-n2);q+=r2.xy/max(abs(r2.z),.25)*depth;q+=fr*(.4+float(i%3)*.5);vec4 t=look(p+q*amt);c+=t.rgb*cw[i];al+=t.a;}
 al/=float(ns);float F=.04+.96*pow(1.-clamp(n1.z,0.,1.),5.);vec3 e=env(reflect(V,n1))*F*refl*2.2*amt;c=c*mix(vec3(1),tint,tintK*amt)+e;return vec4(c,clamp(max(al,max(e.r,e.b))*1.,0.,1.));}`;
// Direct3DではsignがintになるためWindowsでvec2(0,sign(x))が変換エラーになる。並べる数は0.のように小数で書く
const FS=`in vec2 uv;out vec4 o;${GLASS}
uniform sampler2D shape,wall;uniform float phase,scale,tilt,round_,turn,edge,amount,angle,seed,wob,lineK,sweep,mixK;uniform int form,np,inv;uniform vec4 pts[12];const float TAU=6.2831853;
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec2 dirOf(vec2 r){float a=TAU*(r.x+phase*floor(turn+.5)*(r.y>.5?1.:-1.));return vec2(cos(a),sin(a))*(.35+.65*r.y);}
float hgt(vec2 p){if(form==7){vec2 q=clamp(p/vec2(2.2/1.24,1.2375/1.24)*.5+.5,.004,.996);return min(-texture(shape,q).r/512.*3.548,min(min(q.x,1.-q.x),min(q.y,1.-q.y))*4.-.03);}float d=texture(wall,p/view*.5+.5).r;return inv==1?-d:d;}
// 面の傾き（xy）と、縁の線（z）、ガラスがある所（w）
vec4 field(vec2 p,float layer){vec2 g=vec2(0);float ln=0.,in_=1.;p=rot(angle+layer*.9)*p;float S=scale*(1.+layer*.37);vec2 sd=vec2(seed+layer*31.);
 if(form==0){vec2 q=p*S*1.6,i=floor(q),c0,id;float d=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 e=i+vec2(x,y),r=h22(e+sd),c=e+.5+.44*sin(TAU*(r+wob*.0+phase*floor(wob+.5)*(step(.5,r.yx)*2.-1.)));float l=length(q-c);if(l<d){d=l;c0=c;id=e;}}float b=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 e=i+vec2(x,y),r=h22(e+sd),c=e+.5+.44*sin(TAU*(r+phase*floor(wob+.5)*(step(.5,r.yx)*2.-1.)));if(length(c-c0)>1e-3)b=min(b,dot((c+c0)*.5-q,normalize(c-c0)));}g=dirOf(h22(id+sd*1.3+5.))+(q-c0)*round_*1.4;ln=smoothstep(.035,.0,b);}
 else if(form==1){float x=p.x*S*3.-phase*floor(wob+.5),f=fract(x)*2.-1.;g.x=mix(sign(f)*.75,f*1.25,round_);ln=smoothstep(.93,1.,abs(f))+(1.-round_)*smoothstep(.06,0.,abs(f))*.6;}
 else if(form==2){vec2 q=p*S*2.2-vec2(phase*floor(wob+.5),0),f=fract(q)*2.-1.;vec2 py=abs(f.x)>abs(f.y)?vec2(sign(f.x),0.):vec2(0.,sign(f.y));g=mix(py*.8,f*1.2,round_);ln=max(smoothstep(.94,1.,max(abs(f.x),abs(f.y))),(1.-round_)*.5*smoothstep(.05,0.,abs(abs(f.x)-abs(f.y))));}
 else if(form==3){vec2 q=p*S*2.4-vec2(phase*floor(wob+.5),0),s=vec2(1,1.7320508),a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5,f=dot(a,a)<dot(b,b)?a:b;float k=atan(f.y,f.x),z=floor((k+TAU/12.)/(TAU/6.))*TAU/6.;vec2 u=vec2(cos(z),sin(z));float e=dot(f,u);g=mix(u*.8,f*2.4,round_);ln=max(smoothstep(.47,.5,e),(1.-round_)*.4*smoothstep(.03,0.,abs(abs(fract((k+TAU/12.)/(TAU/6.))-.5)-.5)*e));}
 else if(form==4){float r=length(p)*S,k=atan(p.y,p.x)+TAU*phase*floor(turn+.5)/8.,N=8.;float ring=r<.35?0.:r<.85?1.:2.;float z=(floor(k/TAU*N+ring*.5)+.5-ring*.5)/N*TAU-TAU*phase*floor(turn+.5)/8.;vec2 u=vec2(cos(z),sin(z));float f=dot(p*S,u);g=ring==0.?vec2(0):u*(ring==1.?.45:.95);in_=smoothstep(1.42,1.40,f);float w=fract(k/TAU*N+ring*.5);ln=ring==0.?0.:smoothstep(.02,0.,min(w,1.-w)*r);ln=max(ln,max(smoothstep(.02,0.,abs(r-.35)),smoothstep(.02,0.,abs(r-.85))));}
 else if(form==5){in_=0.;for(int i=0;i<12;i++){if(i>=np)break;vec4 c=pts[i];vec2 q=p-c.xy;float R=c.z/scale;float l=length(q)/R;if(l<1.){in_=smoothstep(1.,.985,l);float z=sqrt(max(1.-l*l,.02));g=q/R/z*mix(.5,1.,round_);ln=smoothstep(.93,1.,l)*.6;}}}
 else if(form==6){vec2 q=p*S;float t=TAU*phase*floor(wob+.5);for(int i=1;i<5;i++){float f=float(i);vec2 d=vec2(cos(f*2.4+seed),sin(f*2.4+seed));g+=d*cos(dot(q,d)*f*2.1+t+f*3.+1.5*sin(dot(q,d.yx)*f*1.1-t))*.42;}}
 else{float e=.007,d=hgt(p);vec2 q=vec2(hgt(p+vec2(e,0))-hgt(p-vec2(e,0)),hgt(p+vec2(0,e))-hgt(p-vec2(0,e)))/(2.*e);float E=edge*.12,x=clamp(d/E,0.,1.);g=-q*mix(step(x,.999)*.9,(1.-x)/max(sqrt(1.-(1.-x)*(1.-x)),.25)*.8,round_);in_=smoothstep(-.002,.002,d);ln=smoothstep(.006,0.,abs(d))*.7;return vec4(g*.0+g,ln,in_);}
 return vec4(rot(-(angle+layer*.9))*g,ln,in_);}
void main(){vec2 p=(uv*2.-1.)*view;vec4 f=field(p,0.);float A=amount;if(sweep>0.){float s=p.x*.8+p.y*.6;A*=smoothstep(-.12,.12,sin(TAU*phase-s*1.1)*1.3);}
 vec4 b=mixK>0.&&form!=7&&form!=8&&form!=5&&form!=4?field(p*1.0,1.):vec4(-f.xy*(form==5||form==4?1.:0.),0,1);
 vec3 n1=normalize(vec3(f.xy*tilt*A,1.)),n2=normalize(vec3(b.xy*tilt*(form==5||form==4?1.:mixK)*A,1.));float in_=f.w;vec4 c=vec4(0);
 if(in_>0.)c=glass(p,n1,n2,depth*.6,1.,1.);float l=f.z+b.z*.5*mixK;c.rgb+=(vec3(.55)+env(vec3(f.xy,.5)))*l*lineK*A*.7;c.a=clamp(c.a+l*lineK*A*.7,0.,1.);
 vec4 raw=look(p)*clear;o=mix(raw,c,in_);}`;
const SVS=`layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 cen;layout(location=3) in vec4 rd;layout(location=4) in vec2 ex;
uniform mat4 vp;uniform float T,delay,burst,grav,spin,toward,drift,swell;uniform int kind;out vec3 N,W;out vec2 O;out float E,M;const float TAU=6.2831853;
mat3 ax(vec3 a,float t){float c=cos(t),s=sin(t);vec3 k=a*(1.-c);return mat3(k*a.x+vec3(c,a.z*s,-a.y*s),k*a.y+vec3(-a.z*s,c,a.x*s),k*a.z+vec3(a.y*s,-a.x*s,c));}
void main(){vec2 c=cen.xy,d=c-cen.zw;float l=length(d),t=max(0.,T-(l*.55+rd.x*.25)*delay);vec2 u=l>1e-4?d/l:vec2(0,1);float q=1./(.35+ex.y*2.2);
 vec3 mv=vec3(0);float an=0.;if(kind==0){mv=vec3(u*burst*(.25+.5*rd.y)*t,toward*(rd.z-.25)*t*.7);mv.y+=(rd.w-.3)*.3*burst*t-grav*t*t*1.6;an=spin*t*q*(.4+rd.y);}
 else if(kind==1){float k=1.-exp(-t*2.2);mv=vec3(u*burst*(.5+rd.y)*k*.9,toward*(rd.z*1.2-.2)*k*1.1);mv.y-=grav*t*t*.35;an=spin*(k*1.6+t*.25)*(.4+rd.y);}
 else{float k=1.-exp(-t*.9);mv=vec3(u*burst*.35*k+vec2(sin(t+rd.x*9.),cos(t*.8+rd.y*9.))*.05*k,toward*(rd.z-.4)*k*.8);mv.y-=grav*t*t*.03;an=spin*k*(rd.y-.5)*1.4;}
 float s=smoothstep(0.,.25,t);mat3 R=ax(normalize(vec3(rd.y-.5,rd.z-.5,(rd.w-.5)*.5)+1e-3),an);vec3 w=R*p+vec3(c,0.)+mv;N=R*n;O=c+p.xy;E=ex.x;M=s;W=w;gl_Position=E<-.5&&T<=0.?vec4(2,2,2,1):vp*vec4(w,1);}`;
const SFS=`in vec3 N,W;in vec2 O;in float E,M;out vec4 o;${GLASS}
uniform float crack,lineK,tilt,bevel;uniform int stick;uniform vec4 imp[12];uniform int ni;
void main(){vec3 n=normalize(N);bool side=E<-.5;if(n.z<0.&&!side)n=-n;float e=max(E,0.),w=fwidth(e)+1e-5;float near=0.;for(int i=0;i<12;i++)if(i<ni)near=max(near,smoothstep(crack,crack-.25,length(O-imp[i].xy)));float on=max(M,near);
 vec2 g=vec2(dFdx(e),dFdy(e));g=length(g)>0.?normalize(g):g;float bv=side?0.:smoothstep(bevel*.25+w*2.,0.,e)*on;n=normalize(n+vec3(-g*bv*.55,0.));
 vec2 scr=W.xy*(3.0777/(3.0777-W.z)),base=stick==1?O:scr;vec4 c=glass(base,normalize(vec3(n.xy*tilt,max(n.z,.12))),vec3(0,0,1),depth*.5,side?1.:on,1.);
 if(side){c.rgb=c.rgb*tint*.8+env(reflect(vec3(0,0,-1),n))*.5+tint*.12;c.a=1.;}
 float ln=side?0.:smoothstep(w*2.2,w*.4,e)*on;c.rgb+=ln*lineK*(.35+env(vec3(g,.4))*.5);c.a=max(c.a,ln*lineK*.6);if(!side){float s=pow(max(dot(n,normalize(vec3(-.45,.6,.66))),0.),40.)*M;c.rgb+=s*refl*.8;}
 o=vec4(c.rgb,clamp(c.a,0.,1.));}`;
export function createEngine(G,api){
 const {gl}=G,sp=G.program(SRC),fp=G.program(FS),mp=G.program(SFS,SVS),cp=G.program('in vec2 uv;out vec4 o;uniform sampler2D src;uniform float k;void main(){o=texture(src,uv)*k;}'),zero=G.texture(1,1,{fmt:'rgba8',data:new Uint8Array(4)});
 const vao=gl.createVertexArray(),vb=gl.createBuffer();let cnt=0,mk='',src=null,ms=null,flat=null,sh=null,shv=-1,wt=null,wv='',it=null,io=null,vt=null;
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);let of=0;[[0,3],[1,3],[2,4],[3,4],[4,2]].forEach(([l,n])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,STRIDE*4,of*4);of+=n});gl.bindVertexArray(null);
 function source(s){
  if(s.src!=='media')return [zero,[1,1],{flow:1,bars:2,grid:3,beam:4,text:5}[s.src]];const v=api.video,im=api.images.src,a=api.size[0]/api.size[1];let t=null,W,H;
  if(v&&v.readyState>=2){W=v.videoWidth;H=v.videoHeight;if(!vt)vt=G.texture(4,4,{fmt:'rgba8'});gl.bindTexture(gl.TEXTURE_2D,vt.tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,v);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);t=vt}
  else if(im){W=im.width;H=im.height;if(io!==im){if(it)gl.deleteTexture(it.tex);it=G.texture(4,4,{fmt:'rgba8'});gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);io=im}t=it}
  if(!t)return [zero,[1,1],1];const r=W/H/a,f=s.fit==='stretch'?[1,1]:(s.fit==='cover')===(r>1)?[r,1]:[1,1/r];return [t,f,0];
 }
 const S=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 return {render(s,{phase,frame,target,w,h,output}){
  const a=api.size[0]/api.size[1],view=[a,1];if(!src||src.w!==w||src.h!==h){src?.free();src=G.target(w,h,{wrap:'mirror'});ms?.free();flat?.free();ms=null}
  if(api.shape&&shv!==api.shape.version){if(sh)gl.deleteTexture(sh.tex);const P=api.shape,f=new Float32Array(P.w*P.h);for(let y=0;y<P.h;y++)f.set(P.sdf.subarray(y*P.w,y*P.w+P.w),(P.h-1-y)*P.w);sh=G.texture(P.w,P.h,{fmt:'r32f',data:f});shv=P.version}
  const b=api.building,bk=(b?.version??-1)+s.wallTo;if(b&&bk!==wv){wv=bk;if(wt)gl.deleteTexture(wt.tex);const W=768,H=Math.round(768*b.h/b.w),m=new Float32Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=Math.floor((j+.5)/H*b.h)*b.w+Math.floor((i+.5)/W*b.w);m[(H-1-j)*W+i]=s.wallTo==='window'?(b.out[k]?0:1-b.wall[k]):b.wall[k]}const d=distanceField(m,W,H);for(let i=0;i<d.length;i++)d[i]*=-2*a/W;wt=G.texture(W,H,{fmt:'r32f',data:d})}
  const c=s.colors.map(lin),C=new Float32Array(18);c.forEach((v,i)=>C.set(v,i*3));const [t,fit,kind]=source(s);
  G.pass(sp,src,{img:t,shape:sh||zero,view,fit,mv:[s.pan,s.pan],phase,dens:s.dens,zoom:s.zoom,spd:s.srcSpd,kind,nc:c.length,cols:C});
  const N=s.disp>0?s.spec:s.frost>0?6:1,W=new Float32Array(72),tt=[0,0,0];for(let i=0;i<N;i++){const x=(i+.5)/N,g=(m,q)=>Math.exp(-(((x-m)/q)**2)),v=s.disp>0?[g(.12,.26)+.16*g(1,.1),g(.48,.24),g(.88,.26)]:[1,1,1];v.forEach((z,j)=>{W[i*3+j]=z;tt[j]+=z})}for(let i=0;i<N*3;i++)W[i]/=tt[i%3];
  const beat=api.pulse(frame),x=1-Math.abs(2*phase-1),env=s.amtAnim==='inout'?S((x-.08)/.5):s.amtAnim==='breathe'?.55+.45*Math.sin(TAU*phase):1;
  const pts=new Float32Array(48),pl=s.points.map((p,i)=>[(p[0]/api.size[0]*2-1)*a+(s.form==='ball'?Math.cos(TAU*(phase+i*.37))*s.orbit*.3:0),1-p[1]/api.size[1]*2+(s.form==='ball'?Math.sin(TAU*(phase+i*.37))*s.orbit*.2:0)]);pl.forEach((p,i)=>pts.set([p[0],p[1],.42,0],i*4));
  const g={src,view,ior:s.ior,disp:s.disp*(1+beat*1.5),depth:s.depth*(1+beat*.6),frost:s.frost,refl:s.refl,tint:lin(s.tint),tintK:s.tintK,clear:s.behind?1:0,ns:N,cw:W};
  if(s.form!=='shatter'){const form={facet:0,rib:1,grid:2,hex:3,gem:4,ball:5,wave:6,shape:7,wall:8}[s.form];G.pass(fp,target,{...g,shape:sh||zero,wall:wt||zero,phase,scale:s.scale,tilt:s.tilt,round_:s.round,turn:s.turn,edge:s.edge,amount:env,angle:s.angle*Math.PI/180,seed:s.seed%89,wob:s.wob,lineK:s.lineK,sweep:s.amtAnim==='sweep'?1:0,mixK:s.double,form,np:pl.length,inv:0,pts});if(output==='matte')G.empty;return}
  const k=[s.seed,s.count,s.focus,s.crackType,s.glassT,JSON.stringify(s.points),api.size].join('|');if(k!==mk){mk=k;const d=shards(a,pl,s.count,s.focus,s.crackType,s.glassT,s.seed);cnt=d.length/STRIDE;gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW)}
  if(!ms){ms=G.msaa(w,h);flat=G.target(w,h)}
  const L=api.total()/30,ph=s.play==='build'?1-phase:s.play==='loop'?x:phase,T=(ph-s.at)*L*s.slow*(s.play==='loop'?.5:1),crack=s.crackT>0?S((T/s.slow+s.crackT)/s.crackT)*4.2-.0:T>0?9:0;
  G.clear(ms);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  G.use(mp,{...g,vp:camera(CAM,a).vp,T,delay:s.delay,burst:s.burst,grav:s.grav,spin:s.spinK,toward:s.toward,kind:{fall:0,burst:1,float:2}[s.fly],crack:crack>0?crack+.25:0,lineK:s.lineK,tilt:s.tilt,bevel:s.edge,stick:s.stick==='image'?1:0,imp:pts,ni:pl.length});
  gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,cnt);gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);ms.resolve(flat);
  G.pass(cp,target,{src,k:s.stick==='glass'&&s.behind?1:0});gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);G.bind(target);G.use(cp,{src:flat,k:1});gl.bindVertexArray(G.empty);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
 }};
}
