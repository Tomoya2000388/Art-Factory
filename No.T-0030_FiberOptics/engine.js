// 光ファイバー。1本を3次ベジェ曲線で表し、束・ねじれ・ゆれ・光の伝わりをGPUで計算して加算で重ねる
import {rng,distanceField,lin} from './gl.js?v=20261231-12';
const TAU=Math.PI*2,STRIDE=26;
const CURVE=`in vec3 p0,p1,p2,p3,pb,tint;in vec4 rnd;in vec2 off;in vec2 bun;
uniform mat4 vp;uniform float phase,twist,spin,bundle,tipK,sway,swayF,gather,reveal,turbN,curl,stagger;uniform vec2 res;
uniform float freq,flow,tail,base,pulseK,hue,beat;uniform int nc,colorBy;uniform vec3 cols[6];
const float TAU=6.2831853;
vec3 ramp(float t){t=clamp(t,0.,.9999)*float(nc-1);int i=int(t);return nc==1?cols[0]:mix(cols[i],cols[i+1],fract(t));}
vec3 ease(float g){return vec3(g*g*(3.-2.*g));}
vec3 curve(float t){
 float g=clamp(gather*(1.+stagger)-rnd.w*stagger,0.,1.);g=g*g*(3.-2.*g);vec3 e=mix(pb,p3,g),c2=mix(mix(p2,pb+(p2-p3)*.6,.6),p2,g);
 float s=1.-t;vec3 q=s*s*s*p0+3.*s*s*t*p1+3.*s*t*t*c2+t*t*t*e,d=normalize(3.*s*s*(p1-p0)+6.*s*t*(c2-p1)+3.*t*t*(e-c2)+vec3(1e-5));
 vec3 x=normalize(cross(d,abs(d.y)<.94?vec3(0,1,0):vec3(0,0,1))),y=cross(d,x);
 float a=twist*t*TAU+spin*phase*TAU+bun.y*TAU,r=bundle*mix(1.,tipK,smoothstep(.0,1.,t));vec2 o=mat2(cos(a),sin(a),-sin(a),cos(a))*off*r;q+=x*o.x+y*o.y;
 float w=sway*pow(t,1.4)*mix(1.,.25,g*step(tipK,.01));vec3 k=q*swayF;float P=phase*TAU;
 q+=w*vec3(sin(k.y*1.7+k.z+P+rnd.x*2.)+.5*sin(k.x*2.3-P*2.+rnd.y*3.),.6*sin(k.x*1.9+P*1.+rnd.y*2.)+.3*sin(k.z*2.9+P*2.),sin(k.y*1.3-k.x+P*1.+2.+rnd.z*2.)+.4*sin(k.x*2.1+P*3.));
 float b=turbN*sin(t*3.14159);q+=b*(vec3(rnd.x,rnd.y,rnd.z)-.5)*vec3(1,1,.8);
 return q;}
vec3 lightOf(float t,float w){
 float f=max(freq,.0),x=0.;if(flow!=0.){float z=fract(t*f-phase*flow-rnd.x*1.-bun.x*.37);z=flow>0.?z:1.-z;x=pow(z,1./max(tail,.02))+smoothstep(.06,0.,1.-z)*1.5;x*=smoothstep(0.,.02,1.-z);}
 float v=colorBy==0?t:colorBy==1?rnd.y:colorBy==2?bun.x:fract(t*.6-phase*max(1.,abs(flow))*sign(flow+.001)+rnd.x*.15);
 vec3 c=colorBy==4?tint:ramp(colorBy==3?abs(v*2.-1.):v);return c*(base*(.5+.5*rnd.z)+x*pulseK*(1.+beat*2.))*w;}`;
const LINEVS=CURVE+`uniform float width,segs,px;out vec3 col;out float ed;out float hw;
void main(){float i=float(gl_VertexID/2),side=float(gl_VertexID&1)*2.-1.,t=i/segs,R=clamp(reveal*(1.+stagger)-rnd.w*stagger,0.,1.);t*=R;
 vec4 a=vp*vec4(curve(t),1),b=vp*vec4(curve(t+.006),1);if(a.w<.05||b.w<.05||R<=0.){gl_Position=vec4(5);return;}
 vec2 d=(b.xy/b.w-a.xy/a.w)*res;float l=length(d);d=l>1e-6?d/l:vec2(1,0);float w=width*(.6+.8*rnd.z)*px/a.w,W=max(w,1.),k=min(w,1.);hw=W+1.;ed=side*(W+1.);
 gl_Position=vec4(a.xy+vec2(-d.y,d.x)*side*(W+1.)/res*a.w,a.zw);col=lightOf(t,k)*smoothstep(0.,.03,t+.03)*(1.+3.*smoothstep(.97,1.,t/R)*step(R,.999));}`;
const LINEFS=`in vec3 col;in float ed,hw;out vec4 o;uniform int mode;void main(){float a=clamp(hw-abs(ed),0.,1.);if(mode==1){o=vec4(vec3(a),a);return;}o=vec4(col*a*(1.-.35*pow(abs(ed)/hw,2.)),0.);}`;
const TIPVS=CURVE+`uniform float tip,px,tipB,twinkle;out vec3 col;out float sz;
void main(){float R=clamp(reveal*(1.+stagger)-rnd.w*stagger,0.,1.);vec4 a=vp*vec4(curve(1.),1);if(R<.999||a.w<.05){gl_Position=vec4(5);gl_PointSize=1.;return;}
 float s=tip*(.6+.8*rnd.z)*px/a.w*2.;sz=max(s,1.5);gl_PointSize=sz*2.;gl_Position=a;
 float tw=mix(1.,pow(.5+.5*sin((phase*floor(1.+rnd.y*4.)+rnd.x)*TAU),3.)*1.6,twinkle);float ar=flow==0.?1.:fract(freq-phase*flow-rnd.x-bun.x*.37);if(flow!=0.)ar=.45+1.5*pow(ar,4.);
 float v=colorBy==0?1.:colorBy==1?rnd.y:colorBy==2?bun.x:fract(.6-phase*max(1.,abs(flow))+rnd.x*.15);col=(colorBy==4?tint:ramp(colorBy==3?abs(v*2.-1.):v))*tipB*tw*ar*min(1.,s/1.5)*(1.+beat*2.);col=mix(col,vec3(dot(col,vec3(.4))),.25);}`;
const TIPFS=`in vec3 col;in float sz;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float c=smoothstep(.55,.55-1.5/sz,r)*1.2+pow(1.-r,3.)*.6;o=vec4(col*c,0.);}`;
// 光が重なりすぎても色が残るように、明るさだけをなめらかに抑える
const COMP=`in vec2 uv;out vec4 o;uniform sampler2D src;void main(){vec4 s=texture(src,uv);vec3 c=max(s.rgb,0.);float m=max(c.r,max(c.g,c.b));if(m>1e-5){float k=log(1.+m*1.6)*.62;c*=k/m;c=mix(c,vec3(k),smoothstep(6.,60.,m)*.75);}o=vec4(c,0.);}`;
export function createEngine(G,api){
 const {gl}=G,line=G.program(LINEFS,LINEVS),tip=G.program(TIPFS,TIPVS),comp=G.program(COMP),buf=gl.createBuffer();let n=0,key='',hdr=null;
 const names=[['p0',3],['p1',3],['p2',3],['p3',3],['pb',3],['tint',3],['rnd',4],['off',2],['bun',2]];
 const mk=(p,div)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,buf);let o=0;for(const [k,z] of names){const l=gl.getAttribLocation(p.p,k);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,z,gl.FLOAT,false,STRIDE*4,o*4);if(div)gl.vertexAttribDivisor(l,1)}o+=z}gl.bindVertexArray(null);return v};
 const vaoL=mk(line,true),vaoT=mk(tip,false),A=()=>api.size[0]/api.size[1];
 // 近すぎる先端どうしを押し離す（曲線間の反発）
 function relax(P,k,r0,ok){
  const cell=r0,m=P.length;for(let it=0;it<k;it++){const g=new Map();P.forEach((p,i)=>{const h=Math.floor(p[0]/cell)*7919+Math.floor(p[1]/cell);g.get(h)?.push(i)??g.set(h,[i])});
   for(let i=0;i<m;i++){const p=P[i],X=Math.floor(p[0]/cell),Y=Math.floor(p[1]/cell);let dx=0,dy=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const j of g.get((X+a)*7919+Y+b)||[]){if(j===i)continue;const q=P[j],x=p[0]-q[0],y=p[1]-q[1],d=Math.hypot(x,y);if(d<r0&&d>1e-7){dx+=x/d*(r0-d);dy+=y/d*(r0-d)}}
    const nx=p[0]+dx*.4,ny=p[1]+dy*.4;if(ok(nx,ny)){p[0]=nx;p[1]=ny}}}
 }
 // 絵の白い所から点を選ぶ
 function sample(s,N,r){
  const a=A(),out=[];let f,W,H,ink=null;
  if(s.layout==='wall'){const b=api.building,w=480,h=Math.round(480/a),m=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!b){m[y*w+x]=x>30&&x<w-30&&y>24&&y<h-24?1:0;continue}const i=Math.floor((y+.5)/h*b.h)*b.w+Math.floor((x+.5)/w*b.w);m[y*w+x]=s.target==='window'?(b.out[i]?0:1-b.wall[i]):b.wall[i]}
   let d=null;if(s.target==='edge')d=distanceField(m,w,h);f=(x,y)=>{const i=Math.floor((x/a*.5+.5)*w),j=Math.floor((.5-y*.5)*h);if(i<0||j<0||i>=w||j>=h)return false;return d?d[j*w+i]<0&&d[j*w+i]>-3.2:m[j*w+i]>.5};W=a;H=1}
  else{const S=api.shape,k=S.w/4.4;W=2.2;H=S.h/k/2;f=(x,y)=>{const i=Math.round(x*k+S.w/2),j=Math.round(-y*k+S.h/2);return i>=0&&j>=0&&i<S.w&&j<S.h&&S.alpha[j*S.w+i]>.5};
   const img=api.images.logo;if(img&&s.shapeSrc==='logo'){const c=document.createElement('canvas');c.width=S.w;c.height=S.h;const g=c.getContext('2d'),q=Math.min(S.w*.86/img.width,S.h*.86/img.height);g.drawImage(img,(S.w-img.width*q)/2,(S.h-img.height*q)/2,img.width*q,img.height*q);const d=g.getImageData(0,0,S.w,S.h).data;ink=(x,y)=>{const i=(Math.min(S.h-1,Math.max(0,Math.round(-y*k+S.h/2)))*S.w+Math.min(S.w-1,Math.max(0,Math.round(x*k+S.w/2))))*4;return [d[i],d[i+1],d[i+2]].map(v=>(v/255)**2.2)}}}
  let hit=0,tr=0;while(out.length<N&&tr<N*60){tr++;const x=(r()*2-1)*W,y=(r()*2-1)*H;if(f(x,y)){hit++;out.push([x,y])}}
  if(!out.length)return [];const area=hit/tr*4*W*H;if(s.repel>0)relax(out,Math.round(s.repel*10),Math.sqrt(area/out.length)*1.05,f);
  return out.map(p=>[p[0],p[1],0,ink?ink(p[0],p[1]):null]);
 }
 function build(s){
  const k=[s.layout,s.target,s.count,s.seed,s.branches,s.fan,s.reach,s.repel,s.curl,JSON.stringify(s.points),api.shape?.version,api.building?.version,api.size,s.shapeSrc].join('|');if(k===key)return;key=k;
  const r=rng(s.seed),a=A(),N=s.count,f=new Float32Array(N*STRIDE),M=Math.max(1,s.branches),g=()=>Math.sqrt(-2*Math.log(1-r()*.999))*Math.cos(TAU*r());let i=0;
  const port=s.points.map(p=>[(p[0]/api.size[0]*2-1)*a,1-p[1]/api.size[1]*2]);
  const put=(p0,p1,p2,p3,pb,b,col,ord)=>{const j=i,q=Math.sqrt((j%997+.5)/997),an=j*2.399963;f.set([...p0,...p1,...p2,...p3,...pb,...(col||[1,1,1]),r(),r(),r(),ord??r(),Math.cos(an)*q,Math.sin(an)*q,b/M,(b*.618)%1],i++*STRIDE)};
  if(s.layout==='shape'||s.layout==='wall'){
   const T=sample(s,N,r),wall=s.layout==='wall';for(const t of T){
    let b=0,best=1e9;port.forEach((p,m)=>{const d=Math.hypot(p[0]-t[0],p[1]-t[1])*(.85+.3*r());if(d<best){best=d;b=m}});const o=port[b]||[0,-1.2],z=wall?.0:-.5;
    const v=[t[0]-o[0],t[1]-o[1]],L=Math.hypot(...v)||1,side=(r()-.5)*s.curl*.7;
    const p0=[o[0],o[1],z],p1=wall?[o[0]+v[0]*.3-v[1]*side,o[1]+v[1]*.3+v[0]*side,.02+r()*.12]:[o[0]+v[0]*.12,o[1]+Math.sign(v[1]||1)*.55*s.reach,z-.5*s.reach],p2=wall?[t[0]-v[0]*.25-v[1]*side*.6,t[1]-v[1]*.25+v[0]*side*.6,.02+r()*.16]:[t[0]*1.02+g()*.04,t[1]-.06,-.9*s.reach];
    const an=r()*TAU,e=.6+.9*r();put(p0,p1,p2,[t[0],t[1],0],[Math.cos(an)*e*a*.7*s.fan+o[0]*.4,Math.sin(an)*e*.8*s.fan,g()*.35],b,t[3],wall?Math.min(1,L/2.2):(t[0]/4.4+.5))}
  }else for(let j=0;j<N;j++){
   const b=Math.floor(r()*M),br=(b+.5)/M,an=r()*TAU;
   if(s.layout==='lamp'){const u=Math.sqrt(r()),ph=an,e=u*s.fan*1.1,L=s.reach*(1.25+.45*r()),dx=Math.sin(e),dy=Math.cos(e),c=[Math.cos(ph),Math.sin(ph)];const p3=[c[0]*dx*L*1.05,-.95+dy*L*1.1-e*e*.55*L,c[1]*dx*L*1.05];put([0,-1.05,0],[0,-1.05+.5*s.reach,0],[c[0]*dx*L*.62,-.95+dy*L*.75+.32*L,c[1]*dx*L*.62],p3,[p3[0]*.25,-.6+r()*1.8,p3[2]*.25],b,null,u)}
   else if(s.layout==='sphere'){const y=1-2*(j+.5)/N,q=Math.sqrt(1-y*y),h=j*2.39996,d=[Math.cos(h)*q,y,Math.sin(h)*q],R=s.reach*(.85+.2*r()),rot=(v,t)=>[v[0]*Math.cos(t)-v[2]*Math.sin(t),v[1],v[0]*Math.sin(t)+v[2]*Math.cos(t)],c=s.curl*1.6;put([0,0,0],rot(d,c).map(v=>v*R*.33),rot(d,c*.5).map(v=>v*R*.75),d.map(v=>v*R),d.map(v=>v*R*.15),b)}
   else if(s.layout==='cable'){const y0=((b*.618)%1-.5)*1.7*s.fan,y1=((b*.618+.41+.3*((b*.37)%1))%1-.5)*1.7*s.fan,z0=((b*.414)%1-.5)*1.2,x=a*1.35+.4;put([-x,y0,z0],[-x*.3,y0+((b*.73)%1-.5)*1.6*s.curl,z0+.5],[x*.3,y1+((b*.29)%1-.5)*1.6*s.curl,-z0],[x,y1,-z0*.6],[x,y1,-z0*.6],b,null,br)}
   else if(s.layout==='curtain'){const x=(r()*2-1)*a*1.15,z=g()*.12+Math.sin(x*4)*.12,L=s.reach*(1.5+.6*r());put([x,1.15,z],[x,1.15-L*.33,z],[x+g()*.03,1.15-L*.66,z],[x+g()*.05,1.15-L,z],[x,1.1,z],b,null,x/a*.43+.5)}
   else{ // 木：幹→枝→小枝と束が分かれる
    const lvl=(b+.5)/M*TAU+.4,e=.45+.55*((b*.618)%1),sub=Math.floor(r()*5),sa=lvl+(sub-2)*.42*s.fan,R=s.reach,c=[Math.cos(lvl)*e*.75*R*s.fan,-.15+.55*R*(.4+(b*.414)%1*.9),Math.sin(lvl)*e*.55*R*s.fan],t=[c[0]+Math.cos(sa)*.55*R*(.5+.5*r()),c[1]+(.18+.45*((sub*.618+b*.3)%1))*R,c[2]+Math.sin(sa)*.45*R*(.5+.5*r())];
    put([0,-1.15,0],[0,-.2,0],c,[t[0]+g()*.07*s.fan,t[1]+g()*.07*s.fan,t[2]+g()*.07*s.fan],[g()*.1,-.4+r()*.5,g()*.1],b,null,.3+.7*r())}
  }
  n=i;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);
 }
 const S=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 return {render(s,{phase,frame,target,w,h,output}){
  build(s);G.clear(target);if(!n)return;const cam=api.view(frame),c=s.colors.map(lin),d=new Float32Array(18);c.forEach((v,i)=>d.set(v,i*3));
  // 1周の中で「伸びる→保つ→戻る」。holdが100%なら常に伸びきった形
  const cyc=hold=>{if(hold>=1)return 1;const e=(1-hold)/2,x=Math.min(phase,1-phase);return Math.min(1,x/Math.max(e,.01))};
  const both=cyc(s.hold),dens=Math.sqrt(6000/s.count),exact=['shape','wall'].includes(s.layout);
  const u={vp:cam.vp,phase,twist:s.twist,spin:s.spin,bundle:s.bundle,tipK:exact?0:s.layout==='cable'?1:s.layout==='tree'?.25:.1,sway:s.sway*(s.layout==='wall'?.12:.18),swayF:s.swayF,gather:s.anim==='gather'?S(both):1,reveal:s.anim==='grow'?both:1,turbN:s.loose*.5,curl:s.curl,stagger:.8,res:[w,h],freq:s.freq,flow:s.flow,tail:s.tail,base:s.base*dens*.4,pulseK:s.pulseK*dens*.45,beat:api.pulse(frame),nc:c.length,colorBy:s.colorBy,cols:d,px:cam.k*h/2};
  if(!hdr||hdr.w!==w||hdr.h!==h){hdr?.free();hdr=G.target(w,h)}G.clear(hdr);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);G.blend('add');
  if(s.showLine||output==='matte'&&s.showLine){G.use(line,{...u,width:s.width*.002,segs:s.segs,mode:0});gl.bindVertexArray(vaoL);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(s.segs+1)*2,n)}
  if(s.tip>0){G.use(tip,{...u,tip:s.tip*.004,tipB:s.tipB*Math.max(.35,dens)*.8,twinkle:s.twinkle});gl.bindVertexArray(vaoT);gl.drawArrays(gl.POINTS,0,n)}
  gl.bindVertexArray(null);gl.disable(gl.BLEND);G.pass(comp,target,{src:hdr});
 }};
}
