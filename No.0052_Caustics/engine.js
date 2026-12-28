// 集光模様。光の網を波打つ面で曲げ、網の目が縮んだ所を明るくする
import {lin,rng,distanceField} from './gl.js?v=20261229-1VER';
import {transport} from './transport.js?v=20261229-1VER';
const TAU=Math.PI*2,M=1.35;
// 面の高さ（x）と、平らな結晶の面の傾き（yz）
const HEIGHT=`in vec2 uv;out vec4 o;uniform vec2 ext,off;uniform float phase,scale,choppy,rough,evo,facet,lens,ring,ringN,ringF,ringD,turn;uniform int kind,nw,np;uniform vec4 waves[28];uniform vec4 pts[12];uniform sampler2D shape;uniform float shapeK,seed;
const float TAU=6.2831853;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// 奥行き方向がperで一周するなめらかな乱れ
float ns(vec2 p,float z,float per,float s){vec2 i=floor(p),f=p-i;float k=floor(z),g=z-k;f=f*f*f*(f*(f*6.-15.)+10.);g=g*g*g*(g*(g*6.-15.)+10.);float r=0.;for(int c=0;c<2;c++){float zz=mod(k+float(c),per)+s;float v[4];for(int q=0;q<4;q++){vec2 e=vec2(q&1,q>>1);float an=TAU*h3(vec3(i+e,zz));v[q]=dot(vec2(cos(an),sin(an)),p-i-e);}r+=mix(mix(v[0],v[1],f.x),mix(v[2],v[3],f.x),f.y)*(c==0?1.-g:g);}return r*1.6;}
void main(){vec2 p=(uv*2.-1.)*ext+off;float h=0.;vec2 fg=vec2(0);
 if(kind==0){vec2 q=p*scale;q+=choppy*.22*vec2(sin(q.y*1.3+TAU*phase*evo),cos(q.x*1.1-TAU*phase*evo));for(int i=0;i<nw;i++){vec4 w=waves[i];h+=w.z*sin(dot(w.xy,q)+w.w-floor(length(w.xy)*evo*.55+1.)*TAU*phase);}h/=scale;}
 else if(kind==1||kind==3){float per=max(1.,floor(evo*3.)),a=1.,f=1.1*scale;float z=phase*per;for(int i=0;i<4;i++){h+=a*ns(p*f+float(i)*17.3+seed,z,per,float(i)*31.);a*=mix(.12,.45,rough);f*=1.93;p=mat2(.8,.6,-.6,.8)*p;}h*=.55/scale;if(kind==3){vec2 q=p*vec2(scale*3.,1.);h+=.35*sin(q.x*2.+h*4.)/scale;}}
 else{vec2 q=p*scale*1.5,i=floor(q);float d=9.,d2=9.;vec2 id=vec2(0),c0=vec2(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y),r=h22(g+seed),c=g+.5+.42*sin(TAU*(r+phase*floor(evo)*(step(.5,r.yx)*2.-1.)));float e=length(q-c);if(e<d){d2=d;d=e;id=g;c0=c;}else d2=min(d2,e);}
  vec2 r=h22(id+seed*1.7+3.);float an=TAU*(r.x+phase*floor(turn)*sign(r.y-.5));fg=vec2(cos(an),sin(an))*(.25+.9*r.y)*facet;fg-=(q-c0)*lens*1.4;fg+=smoothstep(.12,0.,d2-d)*vec2(sin(an*3.),cos(an*5.))*.5;}
 for(int i=0;i<np;i++){vec4 c=pts[i];float r=length(p-off-c.xy);if(ringN>0.){for(int k=0;k<3;k++){float t=fract(phase*ringN+c.w)+float(k);float R=t*ringF,w=.09+.05*t;h+=ring*.05*exp(-pow((r-R)/w,2.))*sin((r-R)*38.)*exp(-t*ringD);}}else h+=ring*.02*sin(r*22.-TAU*phase*floor(evo*2.+1.)+c.w)*exp(-r*ringD);}
 if(shapeK!=0.){vec2 q=(uv*2.-1.)*ext/vec2(2.2/1.24,1.2375/1.24)*.5+.5;float d=texture(shape,vec2(q.x,q.y)).r/512.*4.4;h+=shapeK*.12*smoothstep(0.,.16,-d);}
 o=vec4(h,fg,1);}`;
const GRAD=`in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 cell;void main(){vec2 e=1./vec2(textureSize(src,0));vec3 c=texture(src,uv).xyz;float a=texture(src,uv+vec2(e.x,0)).x-texture(src,uv-vec2(e.x,0)).x,b=texture(src,uv+vec2(0,e.y)).x-texture(src,uv-vec2(0,e.y)).x;o=vec4(vec2(a,b)/(2.*cell)+c.yz,c.x,1);}`;
const VS=`uniform sampler2D grad,move;uniform ivec2 grid;uniform vec2 ext,view;uniform float depth,ior,disp,amount,gather,keep;uniform vec3 light;uniform int ns;uniform vec3 cols[24];out vec2 a;flat out vec3 w;out vec2 b;
void main(){int i=gl_VertexID%6;ivec2 q=ivec2((gl_VertexID/6)%grid.x,(gl_VertexID/6)/grid.x)+ivec2(i==1||i==2||i==4?1:0,i==2||i==4||i==5?1:0);
 vec2 u=vec2(q)/vec2(grid),p=(u*2.-1.)*ext;vec2 g=textureLod(grad,u,0.).xy*amount;float s=ns==1?0.:float(gl_InstanceID)/float(ns-1)-.5,n=ior+disp*s*.35;
 vec3 N=normalize(vec3(-g,1)),L=-normalize(light),r=refract(L,N,1./n),r0=refract(L,vec3(0,0,1),1./ior);vec2 d=depth*(r.xy/max(-r.z,.15)-r0.xy/-r0.z);
 vec2 uvv=p/view*.5+.5;float in_=step(0.,uvv.x)*step(uvv.x,1.)*step(0.,uvv.y)*step(uvv.y,1.);vec2 m=textureLod(move,clamp(uvv,0.,1.),0.).xy*in_;
 vec2 t=p+d*mix(1.,keep,gather)+m*gather*(1.+s*disp*.25*smoothstep(0.,.08,min(min(uvv.x,1.-uvv.x),min(uvv.y,1.-uvv.y))));a=p;b=t;w=cols[gl_InstanceID];gl_Position=vec4(t/view,0,1);}`;
const FS=`in vec2 a,b;flat in vec3 w;out vec4 o;uniform float peak;void main(){vec2 x=dFdx(a),y=dFdy(a),u=dFdx(b),v=dFdy(b);float r=abs(x.x*y.y-x.y*y.x)/max(abs(u.x*v.y-u.y*v.x),1e-9);if(!(r<1e7))r=0.;o=vec4(w*min(r,peak),1);}`;
const BLUR=`in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 dir;void main(){vec4 s=vec4(0);float t=0.;for(int i=-8;i<=8;i++){float x=float(i)/8.,w=exp(-x*x*3.);s+=texture(src,uv+dir*x)*w;t+=w;}o=s/t;}`;
const LOOK=`in vec2 uv;out vec4 o;uniform sampler2D src,wide,grad,floorT;uniform vec2 ext,view;uniform float cut,gain,sharp,base,rainbow,floorOn,refr,glint,streak;uniform vec3 cols[6];uniform int nc,mode;uniform vec3 deep;
vec3 ramp(float t){t=clamp(t,0.,.9999)*float(nc-1);int i=int(t);return nc==1?cols[0]:mix(cols[i],cols[i+1],fract(t));}
void main(){vec3 s=texture(src,uv).rgb,b=texture(wide,uv).rgb;s=s*.85+b*.35;float l=dot(s,vec3(.3333));vec3 e=pow(max(s-cut,0.),vec3(sharp))*gain;float m=dot(e,vec3(.3333));
 float k=log(1.+m*.55)*.85;e*=k/max(m,1e-4);m=k;vec3 c=mix(vec3(m),e,rainbow)*ramp(1.-exp(-m*1.3));c+=deep*base;
 vec2 q=uv*view/ext+(1.-view/ext)*.5;vec3 g=texture(grad,q).xyz;
 if(floorOn>0.){vec2 f=uv+g.xy*refr*vec2(view.y/view.x,1.)*.12;vec3 t=texture(floorT,vec2(f.x,1.-f.y)).rgb;c=t*(deep*base*2.+mix(vec3(m),e,rainbow)*ramp(1.)*1.1);}
 if(glint>0.){float k=exp(-dot(g.xy-vec2(.32,.26),g.xy-vec2(.32,.26))*160.);c+=ramp(1.)*k*glint*1.6;}
 o=mode==1?vec4(vec3(clamp(m,0.,1.)),0.):vec4(c,floorOn>0.?1.:0.);}`;
export function createEngine(G,api){
 const {gl}=G,hp=G.program(HEIGHT),gp=G.program(GRAD),ph=G.program(FS,VS),bl=G.program(BLUR),lk=G.program(LOOK),fmt=G.full?'rgba32f':'rgba16f',zero=G.texture(1,1,{fmt:'rgba8',data:new Uint8Array(4)});
 let H=null,D=null,acc=null,t1=null,t2=null,s1=null,s2=null,move=null,mkey='',wk='',waves,sh=null,shv=-1,ft=null,fo=null;
 const A=()=>api.size[0]/api.size[1];
 const ids=new WeakMap();let idn=0;const idOf=o=>{if(!o)return 0;if(!ids.has(o))ids.set(o,++idn);return ids.get(o)};
 // 光を集める先の絵
 function goal(s){
  const im=api.images.goal,k=[s.goal,api.shape?.version,api.building?.version,api.size,s.goalSoft,s.goalBack,s.goal==='image'?idOf(im):0].join('|');if(k===mkey)return;mkey=k;if(move){gl.deleteTexture(move.tex);move=null}if(s.goal==='none')return;
  const a=A(),w=320,h=Math.round(320/a/2)*2,m=new Float32Array(w*h);
  if(s.goal==='shape'){const S=api.shape,q=S.w/4.4;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=((i+.5)/w*2-1)*a,Y=1-(j+.5)/h*2;let t=0;for(let c=0;c<4;c++){const u=Math.round((X+(c&1?.25:-.25)*2*a/w)*q*1.24+S.w/2),v=Math.round(-(Y+(c&2?.25:-.25)*2/h)*q*1.24+S.h/2);t+=u>=0&&v>=0&&u<S.w&&v<S.h?S.alpha[v*S.w+u]:0}m[j*w+i]=t/4}}
  else if(s.goal==='image'){if(!im)return;const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),q=Math.min(w/im.width,h/im.height);g.fillRect(0,0,w,h);g.drawImage(im,(w-im.width*q)/2,(h-im.height*q)/2,im.width*q,im.height*q);const d=g.getImageData(0,0,w,h).data;for(let i=0;i<w*h;i++)m[i]=((d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255)**1.6}
  else{const b=api.building;if(!b)return;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=Math.floor((j+.5)/h*b.h)*b.w+Math.floor((i+.5)/w*b.w);m[j*w+i]=s.goal==='window'?(b.out[k]?0:1-b.wall[k]):b.wall[k]}if(s.goal==='edge'){const d=distanceField(m,w,h);for(let i=0;i<m.length;i++)m[i]=Math.exp(-((d[i]/1.3)**2))}}
  const r=Math.round(s.goalSoft);for(let it=0;it<2&&r>0;it++){const t=m.slice();for(let j=0;j<h;j++)for(let i=0;i<w;i++){let q=0,n=0;for(let c=-r;c<=r;c++){const u=i+c;if(u>=0&&u<w){q+=t[j*w+u];n++}}m[j*w+i]=q/n}const v=m.slice();for(let j=0;j<h;j++)for(let i=0;i<w;i++){let q=0,n=0;for(let c=-r;c<=r;c++){const u=j+c;if(u>=0&&u<h){q+=v[u*w+i];n++}}m[j*w+i]=q/n}}
  let sum=0;for(const v of m)sum+=v;if(sum/m.length<1e-4)return;move=G.texture(w,h,{fmt,data:G.full?transport(m,w,h,a,Math.max(.01,s.goalBack)*sum/m.length):null});
 }
 const S=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 return {render(s,{phase,frame,target,w,h,output}){
  const a=A(),view=[a,1],ext=[a*M+.12,M+.12],mw=Math.round(s.mesh),mh=Math.round(mw/ext[0]*ext[1]);goal(s);
  if(!H||H.w!==mw||H.h!==mh){H?.free();D?.free();H=G.target(mw,mh,{fmt});D=G.target(mw,mh,{fmt})}
  if(!acc||acc.w!==w||acc.h!==h){[acc,t1,t2,s1,s2].forEach(t=>t?.free());acc=G.target(w,h);t1=G.target(w,h);t2=G.target(w,h);s1=G.target(w/4,h/4);s2=G.target(w/4,h/4)}
  const k=[s.seed,s.waves,s.dir,s.spread,s.rough].join('|');if(k!==wk){wk=k;const r=rng(s.seed);waves=new Float32Array(28*4);let e=0;for(let i=0;i<s.waves;i++){const l=.8*Math.pow(1.17,i*(14+s.rough*9)/s.waves)*(.85+.3*r()),an=s.dir*Math.PI/180+(((i*.618034+.3)%1)*2-1+(r()-.5)*.25)*Math.PI*s.spread,am=Math.pow(l,-2.0+s.rough*.9);waves.set([Math.cos(an)*l*2.2,Math.sin(an)*l*2.2,am,r()*TAU],i*4);e+=(am*l*2.2)**2/2}const q=.5/Math.sqrt(e);for(let i=0;i<s.waves;i++)waves[i*4+2]*=q}
  if(api.shape&&shv!==api.shape.version){if(sh)gl.deleteTexture(sh.tex);const S=api.shape,f=new Float32Array(S.w*S.h);for(let y=0;y<S.h;y++)f.set(S.sdf.subarray(y*S.w,y*S.w+S.w),(S.h-1-y)*S.w);sh=G.texture(S.w,S.h,{fmt:'r32f',data:f});shv=S.version}
  const an=TAU*phase*s.lightTurn,lt=s.lightTilt*Math.PI/180,ly=s.lightYaw*Math.PI/180,lx=Math.sin(ly)*Math.sin(lt)+Math.cos(an)*s.lightMove*.45*(s.lightTurn?1:0),lz=Math.cos(ly)*Math.sin(lt)+Math.sin(an)*s.lightMove*.45*(s.lightTurn?1:0),L=[lx,lz,Math.max(.25,Math.cos(lt))];
  const pts=new Float32Array(48),n=s.ring>0?s.points.length:0;s.points.forEach((p,i)=>pts.set([(p[0]/api.size[0]*2-1)*a,1-p[1]/api.size[1]*2,0,(i*.618)%1],i*4));
  G.pass(hp,H,{ext,off:[0,0],phase,scale:s.scale,choppy:s.choppy,rough:s.rough,evo:s.evo,facet:s.facet,lens:s.lens,ring:s.ring,ringN:s.ringMode==='drop'?s.ringN:0,ringF:s.ringF,ringD:s.ringD,turn:s.turn,kind:{water:0,glass:1,crystal:2,pane:3}[s.surf],nw:s.waves,np:n,waves,pts,shape:sh||zero,shapeK:s.shapeK,seed:s.seed%97});
  G.pass(gp,D,{src:H,cell:[2*ext[0]/mw,2*ext[1]/mh]});
  // 色ごとに屈折率を変える。全部を足すと白になる重み
  const N=s.disp>0?s.spec:1,W=new Float32Array(72),t=[0,0,0];for(let i=0;i<N;i++){const x=N===1?.5:i/(N-1),g=(c,q)=>Math.exp(-(((x-c)/q)**2)),c=N===1?[1,1,1]:[g(.08,.3)+.18*g(1,.12),g(.48,.26),g(.92,.3)];c.forEach((v,j)=>{W[i*3+j]=v;t[j]+=v})}for(let i=0;i<N*3;i++)W[i]/=t[i%3];
  const e=(1-s.goalHold)/2,x=Math.min(phase,1-phase),gk=move?(s.goalAnim==='stay'?1:S(x/Math.max(e,.02)))*s.goalK:0;
  G.clear(acc);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);G.blend('add');const q=Math.min(1,mw/1100),gx=mw-1,gy=mh-1;
  G.use(ph,{grad:D,move:move||zero,grid:[gx,gy],ext,view,depth:s.depth,ior:s.ior,disp:s.disp,amount:s.amount*(1+api.pulse(frame)*1.2),gather:gk,keep:s.goalKeep,light:L,ns:N,cols:W,peak:s.peak});gl.bindVertexArray(G.empty);gl.drawArraysInstanced(gl.TRIANGLES,0,gx*gy*6,N);gl.disable(gl.BLEND);
  const r=Math.max(.0008,s.soft*.004);G.pass(bl,t1,{src:acc,dir:[r/a,0]});G.pass(bl,t2,{src:t1,dir:[0,r]});G.pass(bl,s1,{src:t2,dir:[.035/a,0]});G.pass(bl,s2,{src:s1,dir:[0,.035]});
  const im=api.images.floor;if(im&&im!==fo){if(ft)gl.deleteTexture(ft.tex);ft=G.texture(im.width,im.height,{fmt:'rgba8',data:im,mip:true});fo=im}
  const c=s.colors.map(lin),C=new Float32Array(18);c.forEach((v,i)=>C.set(v,i*3));
  G.pass(lk,target,{src:t2,wide:s2,grad:D,floorT:ft||zero,ext,view,cut:s.cut,gain:s.gain*(s.sharp>1?Math.pow(.6,s.sharp-1):1),sharp:s.sharp,base:s.base,rainbow:s.rainbow,floorOn:im&&s.floorOn?1:0,refr:s.refr,glint:s.glint,cols:C,nc:c.length,deep:lin(s.deepCol),mode:output==='matte'?1:0});
 }};
}
