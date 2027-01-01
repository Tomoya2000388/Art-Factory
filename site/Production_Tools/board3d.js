// No.P-0004 の「触ってみる」。洋館の線を写した絵コンテの紙が並び、紙に描いた絵が、そのまま建物の映像になる景色。音は出さない
//   紹介映像：右から来る白い紙に、建物の線が引かれ、色が塗られ、まん中に来た時に絵が建物へ飛んで広がる
//   触ってみる：紙は紹介映像と同じに右から左へ流れ、まん中に来た順に絵が飛ぶ。紙を押すとその紙がすぐに、ほかの所を押すと新しい紙が出て、絵が描かれ、建物へ飛んで広がる（押した後しばらくは、順番の絵は飛ばさない）
//   start(置き場所, 背景のcanvas, 映像の再生位置, 押した所) 返り値を呼ぶと片付ける。紹介の画像と映像も、この絵を1コマずつ書き出したもの（?test の __board3d.frame）
import * as THREE from './vendor/three.r170.module.min.js';
import {parts} from './house3d.js?v=2';
import {mansion,MANSION} from '../Shared/studio/mansion.js?v=20261231-14';
const FRAMES=580,LOOP=FRAMES/30,ASPECT=1600/678,KINDS=10,PACE=KINDS/LOOP,RINGS=4,ROW=9,FREE=5,N=ROW+FREE,GHOSTS=6,BACK=-4,STEP=2.5,ZR=7.2,PY=1.02,HX=1.125,HY=.795,TAU=Math.PI*2,EYE=new THREE.Vector3(-2.2,5.1,20.2),AIM=new THREE.Vector3(-.05,1.32,0),FOV=26;
const seedling=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},mix=(a,b,k)=>a+(b-a)*k,clamp=v=>Math.max(0,Math.min(1,v)),soft=v=>{v=clamp(v);return v*v*(3-2*v)};
// 洋館の線・建物の形・窓（明かりがつく窓は明るく）を、1枚の画像の赤・緑・青に入れる。紙に写す線と、建物の線は、同じこの画像から描く
let plate;function facade(){
 if(plate)return plate;const {line,nothing}=mansion(),w=2048,h=570,x0=130,y0=34,sw=3580,sh=996,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true}),read=im=>{g.clearRect(0,0,w,h);g.drawImage(im,x0,y0,sw,sh,0,0,w,h);return g.getImageData(0,0,w,h).data};
 const l=read(line),n=read(nothing);g.setTransform(w/sw,0,0,h/sh,-x0*w/sw,-y0*h/sh);g.fillStyle='#000';g.fillRect(0,0,4000,1200);MANSION.windows.forEach((q,i)=>{const v=(i*7)%10<6?235:110;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();if(q.arch){g.moveTo(q.x,q.y+q.h);g.arc(q.x+q.w/2,q.y+q.w/2,q.w/2,Math.PI,0);g.lineTo(q.x+q.w,q.y+q.h)}else g.rect(q.x,q.y,q.w,q.h);g.fill()});const b=g.getImageData(0,0,w,h).data,o=new Uint8Array(w*h*4);for(let i=0;i<w*h*4;i+=4){const j=(h-1-Math.floor(i/4/w))*w*4+i%(w*4),f=255-n[i+3];o[j]=Math.max(0,l[i+3]-n[i+3]);o[j+1]=f;o[j+2]=b[i];o[j+3]=255}
 return plate={data:o,w,h};
}
// 10種類の絵（火の輪・波・花・窓明かり・三角・花火・魚・ステンドグラス・オーロラ・風船）。u は建物の中の位置（横0〜1、縦0〜1）、返す色は光の強さ
const ART=`uniform sampler2D fac;uniform float T;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
vec3 art(float k,vec2 u){float a=6.2831853*T;vec2 p=(u-vec2(.5,.42))*vec2(3.6,1.);float wb=texture2D(fac,u).b,win=smoothstep(.2,.4,wb);
 if(k<.5){float r=length(p*vec2(1.,1.15)),w=r*7.-a*2./6.2831853;float s=smoothstep(.12,.0,abs(fract(w)-.5)-.22);vec3 c=mix(vec3(1.,.13,.03),vec3(1.,.62,.10),h1(floor(w-T*0.)+3.));c=mix(vec3(1.,.10,.04),vec3(1.,.66,.12),.5+.5*sin(r*9.));return c*(.16+s*.9);}
 if(k<1.5){float y=u.y*5.+sin(u.x*9.+a)*.55+sin(u.x*21.-a)*.2,f=fract(y),i=floor(y);vec3 c=mix(vec3(.01,.16,.95),vec3(.02,.85,.95),fract(i*.37+.1));return c*(.22+.85*smoothstep(0.,.12,f)*smoothstep(1.,.55,f));}
 if(k<2.5){vec3 c=vec3(.10,.01,.09);for(int i=0;i<9;i++){float n=float(i);vec2 q=p-vec2((n-4.)*.43+.1*sin(n*4.),.30*sin(n*2.4)+.04*sin(a+n));float r=length(q),t=atan(q.y,q.x)+.35*sin(a+n),R=(.17+.09*h1(n+2.))*(.62+.38*abs(cos(t*2.5)));vec3 e=mix(vec3(1.,.10,.38),vec3(1.,.42,.62),h1(n*3.+1.));c=mix(c,e*(.55+.75*r/R),smoothstep(R,R-.02,r));c=mix(c,vec3(1.,.72,.12),smoothstep(.045,.03,r));}return c;}
 if(k<3.5){vec2 g=floor(u*vec2(14.,3.));float on=smoothstep(.55,.8,wb);vec3 c=vec3(.13,.03,.42)*(.55+.6*u.y);c+=vec3(.25,.06,.6)*smoothstep(.02,.0,abs(fract(u.x*7.+.0)-.5)-.47);return mix(c,mix(vec3(.2,.08,.5),vec3(1.,.70,.20)*(1.05+.2*sin(a+g.x*2.+g.y)),on),win);}
 if(k<4.5){vec2 q=vec2(u.x*12.,u.y*3.4);vec2 i=floor(q),f=fract(q);float up=step(f.x,f.y),e=h2(i+up*17.);vec3 c=mix(vec3(.01,.42,.22),vec3(.55,.95,.12),e);c=mix(c,vec3(.0,.62,.62),step(.72,h2(i*3.+up)));return c*(.45+.55*sin(a+e*12.566)*.5+.35);}
 if(k<5.5){vec3 c=mix(vec3(.02,.02,.20),vec3(.10,.02,.26),u.y);for(int i=0;i<9;i++){float n=float(i),g=fract(T+h1(n+4.)),R=(.26+.16*h1(n+9.))*(1.-pow(1.-g,3.));vec2 q=p-vec2((n-4.)*.42+.12*sin(n*5.),.12+.26*sin(n*2.1));float r=length(q),t=atan(q.y,q.x),y=pow(abs(cos(t*7.+n)),5.);vec3 e=hue(h1(n*7.+1.))*.8+.2;c+=e*(y*smoothstep(R,R-.03,r)*smoothstep(R*.25,R,r)*1.5+exp(-r*r*90.)*.9)*(1.-g*g*g);}return c;}
 if(k<6.5){float cs=sin(p.x*9.+sin(p.y*13.+a)*1.3)*sin(p.y*17.+sin(p.x*7.-a)*1.2);vec3 c=mix(vec3(.0,.16,.30),vec3(.0,.42,.46),u.y)+vec3(.05,.35,.32)*smoothstep(.55,1.,cs);for(int i=0;i<10;i++){float n=float(i),s=1.+.5*h1(n+6.);vec2 q=(p-vec2(2.2-fract(n*.1+.03*sin(n*9.)+T)*4.4,-.30+.78*fract(n*.382)+.03*sin(a+n)))/s;q.y+=.018*sin(q.x*16.+a*3.+n);float b=length(q*vec2(1.,2.1))-.15,tl=max(abs(q.y)-(q.x-.10)*.75,abs(q.x-.19)-.075),d=min(b,tl);vec3 e=mix(vec3(1.,.20,.02),vec3(1.,.85,.70),step(.5,vn(q*17.+n*8.)));e=mix(e,vec3(.02),smoothstep(.016,.010,length(q-vec2(-.095,.015))));c=mix(c,e,smoothstep(.012,0.,d));}return c;}
 if(k<7.5){vec2 q=vec2(u.x*15.,u.y*4.2),i=floor(q),id=i;float m1=9.,m2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(float(x),float(y)),o=g+.5+.38*sin(a+6.2831853*vec2(h2(g),h2(g+7.)))-q;float d=length(o);if(d<m1){m2=m1;m1=d;id=g;}else m2=min(m2,d);}float e=h2(id+3.);return (hue(e)*.85+vec3(.10,.05,.10))*(.55+.6*h2(id+11.))*(.75+.25*vn(q*5.))*smoothstep(.03,.10,m2-m1)+.01;}
 if(k<8.5){vec3 c=mix(vec3(.02,.05,.20),vec3(.01,.01,.10),u.y);c+=vec3(.9,.95,1.)*step(.985,h2(floor(u*vec2(150.,42.))))*.8;for(int i=0;i<4;i++){float n=float(i),b=.16+n*.13+.10*sin(u.x*(7.+n*2.)+a*(mod(n,2.)*2.-1.)+n*2.)+.04*sin(u.x*23.+a+n),d=u.y-b,ry=.6+.4*vn(vec2(u.x*70.+n*9.,n));c+=mix(vec3(.02,1.,.42),vec3(.62,.10,1.),clamp(d*2.2+n*.12,0.,1.))*smoothstep(-.02,.02,d)*exp(-max(d,0.)*4.6)*ry*.75;}return c;}
 vec3 c=mix(vec3(.45,.78,1.),vec3(.05,.34,.95),u.y)*.62;c=mix(c,vec3(.85,.9,.95),smoothstep(.52,.75,vn(vec2(p.x*2.6,p.y*6.))*.7+vn(p*vec2(7.,15.))*.3)*.75);for(int i=0;i<14;i++){float n=float(i),s=.10+.05*h1(n+2.);vec2 q=p-vec2((n-6.5)*.27+.03*sin(a+n),-.72+1.65*fract(n*.382+T));float r=length(q*vec2(1.,.86));vec3 e=hue(n*.283)*.92+.05;c=mix(c,vec3(.12),smoothstep(.006,.002,abs(q.x-.012*sin(q.y*28.)))*step(q.y,-s)*step(-s-.22,q.y)*.8);c=mix(c,e*(.70+.35*q.y/s)+.8*exp(-dot(q-vec2(-.35,.4)*s,q-vec2(-.35,.4)*s)/(s*s*.03)),smoothstep(s,s-.012,r));}return c;}`;
export async function start(box,sky,from=0,press0=null){
const canvas=document.createElement('canvas'),still=matchMedia('(prefers-reduced-motion:reduce)'),r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}),gl=r.getContext();
if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')){r.dispose();throw Error('この環境では3Dを描けません')}
let broken=false;r.debug.onShaderError=(g,p,v,f)=>{broken=true;console.warn(g.getProgramInfoLog(p),g.getShaderInfoLog(v),g.getShaderInfoLog(f))};
r.setClearColor(0,1);r.outputColorSpace=THREE.LinearSRGBColorSpace;
const S=new THREE.Scene,cam=new THREE.PerspectiveCamera(FOV,ASPECT,.1,200),own=[],rnd=seedling(31);
const pl=facade(),tex=new THREE.DataTexture(pl.data,pl.w,pl.h);tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=8;tex.needsUpdate=true;own.push(tex);
// ---------- 建物：紙の絵と同じ絵を映す。押すたびに、次の絵が輪になって広がる ----------
const geo=parts(),bb=new THREE.Box3;for(const g of geo){g.computeBoundingBox();bb.union(g.boundingBox)}const MX=(bb.min.x+bb.max.x)/2,FW=7.02,FH=FW*2*996/3580;
const U={T:{value:0},fac:{value:tex},base:{value:0},rg:{value:Array.from({length:RINGS},()=>new THREE.Vector4(0,0,-1,0))},px:{value:1}};
const wall=part=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`varying vec3 p,n;varying float m;void main(){n=normal;p=(modelMatrix*vec4(position,1.)).xyz;m=step(p.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`precision highp float;varying vec3 p,n;varying float m;${ART}uniform float base;uniform vec4 rg[${RINGS}];void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float front=smoothstep(.2,.9,N.z);vec2 s=vec2(p.x,abs(p.y)),u=clamp(vec2(.5+s.x/${(FW*2).toFixed(3)},s.y/${FH.toFixed(4)}),.002,.998);
 float k=base,edge=0.;for(int i=0;i<${RINGS};i++){float R=rg[i].z;if(R>=0.){float d=distance(s,rg[i].xy)+(vn(s*2.4)-.5)*.5;if(d<R)k=rg[i].w;float e=(d-R)*2.6;edge+=exp(-e*e)*max(0.,1.-R*.075)*step(.001,R);}}
 vec3 a=art(k,u);float l=texture2D(fac,u).r;vec3 c=vec3(.012,.013,.02)*(.5+N.y+front)+a*front*${['.30','.44','.40'][part]}+a*.018;c+=(a*.35+vec3(.10))*l*front;c+=(a*.6+vec3(.55,.45,.35))*edge*(.10+front*.45);c*=.62+.38*smoothstep(0.,3.4,s.y);
 gl_FragColor=vec4(c*mix(1.,.22*exp(-abs(p.y)*.3),m),1.);}`});
const A=new THREE.Group,B=new THREE.Group;A.position.set(-MX,0,BACK);B.position.copy(A.position);B.scale.y=-1;geo.forEach((g,i)=>{const m=wall(i);own.push(m);A.add(new THREE.Mesh(g,m));B.add(new THREE.Mesh(g,m))});S.add(B,A);
const ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:U};
// ---------- 紙と、紙から建物へ飛ぶ絵 ----------
const make=(n,names)=>{const g=new THREE.InstancedBufferGeometry,q=new THREE.PlaneGeometry(2,2),arrs={};g.setIndex(q.index);g.setAttribute('position',q.attributes.position);g.instanceCount=n;for(const k of names){const a=new Float32Array(n*4),t=new THREE.InstancedBufferAttribute(a,4).setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,t);arrs[k]=t}own.push(g,q);return [g,arrs]};
const [pg,PA]=make(N,['iP','iQ','iS']),[gg,GA]=make(GHOSTS,['iP','iS']),TURN=`float c=cos(iQ.y),d=sin(iQ.y);v=vec3(v.x*c-v.y*d,v.x*d+v.y*c,0.);c=cos(iQ.x);d=sin(iQ.x);v=vec3(v.x*c,v.y,-v.x*d);`;
for(const mir of [-1,1]){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:U,vertexShader:`attribute vec4 iP,iQ,iS;varying vec2 q;flat varying vec4 a;flat varying vec2 b;void main(){q=position.xy*vec2(${HX},${HY});a=vec4(iQ.zw,iS.xy);b=iS.zw;vec3 v=vec3(q*iP.w,0.);${TURN}v+=iP.xyz;v.y*=${mir}.;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,
fragmentShader:`precision highp float;varying vec2 q;flat varying vec4 a;flat varying vec2 b;${ART}
float box(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return max(d.x,d.y);}
void main(){float w=max(fwidth(q.x),fwidth(q.y));vec3 c=vec3(.50,.485,.455)*(.80+.20*q.y/${HY})*(.985+.03*vn(q*60.));
 float ink=0.;vec2 fc=vec2(0.,.17),fh=vec2(1.035,.43);ink=max(ink,smoothstep(w*.9+.005,.004,abs(box(q,fc,fh)))*.8);
 // 見出しと、メモの罫線
 ink=max(ink,smoothstep(w,0.,box(q,vec2(-.90,.70),vec2(.135,.022)))*.75);ink=max(ink,smoothstep(w,0.,abs(q.y+.0-.682)-.002)*step(-.62,q.x)*step(q.x,1.035)*.45);
 for(int i=0;i<3;i++){float y=-.41-float(i)*.115;ink=max(ink,smoothstep(w,0.,abs(q.y-y)-.002)*step(abs(q.x),1.035)*step(.012,abs(q.x-.12))*.38);}
 // 建物の線（左から引かれる）と、色えんぴつの絵（斜めの線を重ねて塗る）
 vec2 u=(q-vec2(0.,-.095))/vec2(1.90,${(1.9*996/3580).toFixed(4)})+vec2(.5,0.);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 f=texture2D(fac,u,-1.2);f.r=min(1.,f.r*2.6);float lp=a.x*1.12,cp=a.y*1.35;
  float o=u.x+.10*(vn(u*vec2(9.,5.)+b.x*9.)-.5)+(1.-u.y)*.12,got=smoothstep(o,o+.10,cp);vec2 h=q+.006*vn(q*30.);float hatch=.5+.5*sin((h.x*.8+h.y)*150.),grain=vn(q*90.);float cov=got*f.g*clamp(.80+.25*hatch-.22*grain,0.,1.);
  vec3 pc=art(a.z,u);pc=pow(clamp(pc,0.,1.),vec3(.72))*.62;c=mix(c,pc,cov);float tip=exp(-pow((o-cp)*16.,2.))*step(.01,a.y)*step(a.y,.99)*f.g;c+=(pc*1.6+.12)*tip*.6;
  float lo=u.x+.03*(1.-u.y);ink=max(ink,f.r*step(lo,lp)*(.62+.2*(1.-got)));c+=vec3(1.,.85,.6)*exp(-pow((lo-lp)*40.,2.))*step(.01,a.x)*step(a.x,.99)*.5*f.g;}
 c=mix(c,vec3(.035,.035,.045),ink);float al=a.w*smoothstep(0.,w,min(${HX}-abs(q.x),${HY}-abs(q.y))+w*.5);gl_FragColor=vec4(c*al*${mir<0?'.10':'1.'},al*${mir<0?'0.':'1.'});}`,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}),o=new THREE.Mesh(pg,m);o.frustumCulled=false;o.renderOrder=mir<0?.5:4;S.add(o);own.push(m)}
{const m=new THREE.ShaderMaterial({...ADD,depthTest:false,vertexShader:`attribute vec4 iP,iS;varying vec2 u;flat varying vec4 s;void main(){u=position.xy*.5+.5;s=iS;vec3 v=iP.xyz+vec3(position.x*iP.w,(position.y*.5+.5)*iP.w*${(996*2/3580).toFixed(4)},0.);gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,fragmentShader:`precision highp float;varying vec2 u;flat varying vec4 s;${ART}void main(){vec4 f=texture2D(fac,u);float cut=step(s.z,vn(u*vec2(46.,13.))*.98+.01);gl_FragColor=vec4((art(s.x,u)*.30*f.g*cut+vec3(1.,.9,.75)*f.r*.45)*s.y,1.);}`}),o=new THREE.Mesh(gg,m);o.frustumCulled=false;o.renderOrder=6;S.add(o);own.push(m)}
// ---------- 床：細い升目と、紙の下の淡い光 ----------
{const g=new THREE.PlaneGeometry(44,34),m=new THREE.ShaderMaterial({...ADD,vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`precision highp float;varying vec3 p;float g(float v,float w){float f=abs(fract(v)-.5);return smoothstep(w,0.,.5-f);}void main(){vec2 w=fwidth(p.xz)*1.2;float l=max(g(p.x,w.x),g(p.z,w.y)),fade=exp(-dot(p.xz-vec2(0.,1.),p.xz-vec2(0.,1.))*.009);float d=p.z-${ZR.toFixed(1)};gl_FragColor=vec4(vec3(.30,.24,.20)*l*.05*fade+vec3(.30,.27,.24)*exp(-d*d*1.1)*.035*fade,1.);}`}),f=new THREE.Mesh(g,m);f.rotation.x=-Math.PI/2;f.position.z=3;f.renderOrder=1;S.add(f);own.push(g,m)}
// ---------- 宙に浮く小さな粒 ----------
{const p=[],d=[];for(let i=0;i<110;i++){p.push((rnd()-.5)*26,.3+rnd()**1.5*6.5,-10+rnd()*28);d.push(2+rnd()*4,rnd(),.1+rnd()*.3)}const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('d',new THREE.Float32BufferAttribute(d,3));
 const m=new THREE.ShaderMaterial({...ADD,vertexShader:'attribute vec3 d;uniform float T,px;varying float b;void main(){float a=6.2831853*(T+d.y);gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cos(a),sin(a),sin(a+1.))*d.z,1.);gl_PointSize=d.x*px;b=.10+.16*sin(a*2.)*sin(a*2.);}',fragmentShader:'varying float b;void main(){gl_FragColor=vec4(vec3(1.,.90,.78)*b*smoothstep(1.,0.,length(gl_PointCoord-.5)*2.),1.);}'}),o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=2;S.add(o);own.push(g,m)}
// ---------- 仕上げ：光のにじみは、ごく弱く ----------
const rt=(depth=false)=>{const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:depth,samples:depth?4:0});own.push(t);return t},main=rt(true),b1=rt(),b2=rt(),full=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),QS=new THREE.Scene,qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);full.frustumCulled=false;QS.add(full);own.push(full.geometry);
const pass=(fs,uniforms)=>{const m=new THREE.ShaderMaterial({depthTest:false,uniforms,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;varying vec2 v;'+fs});own.push(m);return m},go=(m,t)=>{full.material=m;r.setRenderTarget(t);r.render(QS,qc)};
const blur=pass('uniform sampler2D a;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/32.);s+=min(texture2D(a,v+d*float(i)).rgb,4.)*k;w+=k;}gl_FragColor=vec4(s/w,1.);}',{a:{value:null},d:{value:new THREE.Vector2}});
const fin=pass(`uniform sampler2D a,b;uniform float T;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 s=texture2D(a,v).rgb+texture2D(b,v).rgb*.16;s*=1.-.55*smoothstep(.45,1.15,length((v-.5)*vec2(1.25,1.1)));s=s*(2.51*s+.03)/(s*(2.43*s+.59)+.14);s=pow(clamp(s,0.,1.),vec3(1./2.2));s=mix(vec3(dot(s,vec3(.3,.6,.1))),s,1.1);s+=(h2(v*vec2(917.,533.)+fract(T*17.))-.5)*.014;gl_FragColor=vec4(s,1.);}`,{a:{value:main.texture},b:{value:b1.texture},T:U.T});


// ---------- 動き ----------
let w=0,h=0,scale=1,t=0,last=0,raf=0,seen=true,slow=16,count=0,clock=(from/LOOP)%1,sway=[0,0],turn=0;const ptr={x:.5,y:.5,on:false},ray=new THREE.Vector3;
const card=()=>({x:0,y:PY,z:ZR,s:1,yaw:0,tilt:0,lp:1,cp:0,k:0,a:1,seed:rnd(),t:-1,sent:true,free:false}),row=Array.from({length:ROW},card),free=Array.from({length:FREE},()=>({...card(),a:0,free:true})),cards=[...row,...free],ghosts=[],rings=[];let baseKind=0;
// 並んだ紙の位置。q は、まん中を0として右へ数えた番目
const place=(o,q)=>{o.x=q*STEP;o.z=ZR-.03*q*q;o.y=PY*.94;o.s=.92;o.yaw=-q*.04;o.tilt=0};
// 絵が飛ぶ道。g は 0→1
function fly(v,g){const e=g*g*(3-2*g);v.X=mix(v.x,0,e);v.Y=mix(v.y,0,e)+Math.sin(Math.PI*g)*.75;v.Z=mix(v.z+.05,BACK+.75,e);v.W=mix(.95*v.s,FW,e);v.A=soft(g/.12)*(1-soft((g-.86)/.14))}
const kin=j=>((j%KINDS)+KINDS)%KINDS;
function promo(){ // 紹介映像：時刻だけで決まる。1周で紙が10枚進み、絵も10種類なので、つなぎ目がない
 const p=clock*KINDS;row.forEach((o,i)=>{const j=Math.floor(p)-4+i,q=j-p;place(o,q);o.k=kin(j);o.lp=soft((3.1-q)/1.0);o.cp=clamp((2.05-q)/1.65);o.a=soft((4.4-q)/.8)*soft((q+4.4)/.6);o.seed=o.k*.093+.05});
 for(const o of free)o.a=0;ghosts.length=0;rings.length=0;const f=p%1,j=Math.floor(p),v={x:-f*0,y:PY-.095,z:ZR,s:.92,k:kin(j)};
 // 絵が着くと、建物のまん中から広がる
 const go=clamp(f/.62);if(go<1){fly(v,go);v.c=0;ghosts.push(v)}const land=.56;baseKind=kin(j-1);if(f>land)rings.push({x:0,y:1.7,R:(f-land)/PACE*11.5,k:kin(j)});else rings.push({x:0,y:1.7,R:(f+1-land)/PACE*11.5,k:kin(j-1)}),baseKind=kin(j-2);
}
// 触ってみる：1枚ずつの時間 0〜 紙が出る → 線 → 色 → 建物へ
// 流れる紙は j 番目の紙が j 番目の絵。flow が、まん中にある紙の番号
let kind=0,flow=0,hush=0;const PRINT=[.12,.6],COLOR=[.5,1.45],SEND=1.5,FLY=.95;
function begin(){promo();flow=clock*KINDS;row.forEach((o,i)=>{o.j=Math.floor(flow)-4+i;o.t=-1;o.sent=o.j<=flow});kind=kin(Math.floor(flow)+5);const top=rings[0];if(top.R>9){baseKind=top.k;rings.length=0}ghosts.length=0}
const send=o=>{o.sent=true;ghosts.push({x:o.x,y:o.y-.095*o.s,z:o.z,s:o.s,k:o.k,g:0,c:0});if(ghosts.length>GHOSTS)ghosts.shift()};
function live(dt){
 if(!still.matches)flow+=dt*PACE;hush-=dt;
 for(const o of row){if(o.j-flow<-4.45){o.j+=ROW;o.lp=o.cp=o.lift=0;o.t=-1;o.sent=false}
  const q=o.j-flow;place(o,q);o.k=kin(o.j);o.seed=o.k*.093+.05;o.a=soft((4.4-q)/.8)*soft((q+4.4)/.6);o.lp=Math.max(o.lp,soft((3.1-q)/1));o.cp=Math.max(o.cp,clamp((2.05-q)/1.65));
  if(o.t>=0){o.t+=dt;o.lp=Math.min(1,o.lp+dt*3);o.cp=Math.min(1,o.cp+dt/(COLOR[1]-COLOR[0]));if(!o.sent&&o.cp>=1){send(o);o.t=-1}}
  else if(!o.sent&&q<=0){if(hush<0)send(o);o.sent=true}
  o.lift=mix(o.lift||0,o.t>=0?.16:0,1-Math.exp(-dt*7));o.y+=o.lift}
 for(const o of free){if(o.t<0)continue;o.t+=dt;o.lp=soft((o.t-PRINT[0])/(PRINT[1]-PRINT[0]));o.s=mix(.6,1.05,1-Math.pow(1-clamp(o.t/.4),3));o.a=soft(o.t/.2)*(1-soft((o.t-2.7)/.8));o.y+=dt*.03;if(o.t>3.5){o.t=-1;o.a=0;continue}
  o.cp=clamp((o.t-COLOR[0])/(COLOR[1]-COLOR[0]));if(!o.sent&&o.t>SEND)send(o)}
 for(let i=ghosts.length;i--;){const v=ghosts[i],b=v.g;v.g+=dt/FLY;if(b<.9&&v.g>=.9){rings.push({x:0,y:1.7,R:.01,k:v.k});if(rings.length>RINGS)baseKind=rings.shift().k}if(v.g>=1){ghosts.splice(i,1);continue}fly(v,v.g)}
 for(const q of rings)q.R+=dt*11.5;while(rings.length&&rings[0].R>16){baseKind=rings.shift().k}
}
const order=cards.map((_,i)=>i);
function upload(){const {x,y,z}=cam.position;for(const o of cards)o.far=(o.x-x)**2+(o.y-y)**2+(o.z-z)**2;order.sort((a,b)=>cards[b].far-cards[a].far);order.forEach((k,i)=>{const o=cards[k];PA.iP.array.set([o.x,o.y,o.z,o.a>0?o.s:0],i*4);PA.iQ.array.set([o.yaw,o.tilt,o.lp,o.cp],i*4);PA.iS.array.set([o.k,o.a,o.seed,0],i*4)});
 for(let i=0;i<GHOSTS;i++){const v=ghosts[i];GA.iP.array.set(v?[v.X??0,v.Y??0,v.Z??0,v.W??0]:[0,0,0,0],i*4);GA.iS.array.set(v?[v.k,v.A??0,0,0]:[0,0,0,0],i*4)}for(const a of [...Object.values(PA),...Object.values(GA)])a.needsUpdate=true;
 U.base.value=baseKind;for(let i=0;i<RINGS;i++){const q=rings[i];U.rg.value[i].set(q?.x??0,q?.y??0,q?q.R:-1,q?.k??0)}}
function resize(){const b=box.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),fit=Math.min(d,Math.sqrt(1.8e6/Math.max(1,b.width*b.height)))*scale;view(Math.max(2,Math.round(b.width*fit)),Math.max(2,Math.round(b.height*fit)));if(canvas.isConnected)draw()}
function view(W,H){if(W===w&&H===h)return;w=W;h=H;r.setSize(w,h,false);main.setSize(w,h);for(const x of [b1,b2])x.setSize(Math.ceil(w/3),Math.ceil(h/3));
 // 紹介の映像（object-fit:cover）と同じ切り取り方
 const a=w/h;cam.aspect=a;cam.fov=2*Math.atan(Math.tan(FOV*Math.PI/360)*Math.min(1,ASPECT/a))*180/Math.PI;U.px.value=Math.max(h,w/ASPECT)*ASPECT/1600}
function aim(){const a=clock*TAU;cam.position.copy(EYE);cam.position.x+=Math.sin(a)*.22+sway[0];cam.position.y+=Math.sin(a+1)*.05+sway[1];cam.lookAt(AIM);cam.updateMatrixWorld();cam.updateProjectionMatrix()}
// 押した所：紙があればその紙、なければ、そこに新しい紙を出す
function tap(x,y){
 ray.set(x*2-1,1-y*2,.5).unproject(cam).sub(cam.position).normalize();let hit=null,near=1e9;const c=cam.position;
 for(const o of cards){if(o.a<.6)continue;const k=(o.z-c.z)/ray.z,px=c.x+ray.x*k,py=c.y+ray.y*k;if(k>0&&k<near&&Math.abs(px-o.x)<HX*o.s&&Math.abs(py-o.y)<HY*o.s){near=k;hit=o}}hush=4.5;
 let k=kind;if(hit){k=hit.k;if(hit.free){if(hit.sent)send(hit)}else if(hit.t<0){hit.t=0;hit.sent=false}}
 else{const o=free.find(o=>o.t<0)||free.reduce((a,b)=>a.t>b.t?a:b),k=(8.2-c.z)/ray.z;o.x=c.x+ray.x*k;o.y=Math.max(.9,c.y+ray.y*k);o.z=8.2+rnd()*.3;o.yaw=(rnd()-.5)*.25-o.x*.02;o.tilt=(rnd()-.5)*.12;o.s=.6;o.a=0;o.k=kind;kind=kin(kind+3);o.t=0;o.sent=false;o.cp=0}
 sky.light=LIGHT[k];
}
const LIGHT=[[[255,90,40],[255,190,70],[255,240,220]],[[30,90,255],[30,220,240],[230,245,255]],[[255,70,130],[255,150,190],[255,220,120]],[[110,60,255],[255,195,80],[90,40,190]],[[40,200,110],[190,240,70],[20,180,180]],[[255,90,160],[90,120,255],[255,210,90]],[[0,150,170],[255,110,40],[180,240,230]],[[255,80,80],[70,130,255],[255,210,60]],[[30,240,130],[150,60,255],[60,120,220]],[[70,160,255],[255,110,110],[240,245,255]]];
function step(dt){
 t+=dt;if(!still.matches)clock=(clock+dt/LOOP)%1;
 if(!still.matches){const s=1-Math.exp(-dt*2.5);sway[0]+=((ptr.on?(ptr.x-.5)*1.8:0)-sway[0])*s;sway[1]+=((ptr.on?(.5-ptr.y)*.5:0)-sway[1])*s}
 live(dt);aim();
}
function draw(){
 U.T.value=clock*3%1;upload();
 r.setRenderTarget(main);r.clear();r.render(S,cam);const one=(x,y,dx,dy)=>{blur.uniforms.a.value=x.texture;blur.uniforms.d.value.set(dx,dy);go(blur,y)};one(main,b2,2/1280,0);one(b2,b1,0,2/1280*w/h);go(fin,null);
}
function loop(n){raf=requestAnimationFrame(loop);const ms=n-last,dt=Math.min(ms/1000,.05);last=n;if(dt<=0||!seen)return;step(dt);draw();
 // 遅い機種では、描く細かさを下げてなめらかさを保つ
 if(ms<200&&++count>15){slow=slow*.95+ms*.05;if(slow>25&&count>50&&scale>.45){scale*=.8;count=0;slow=16;resize()}}}
// 動きを減らす設定では動かさず、押した後の絵を1枚だけ見せる
function run(){cancelAnimationFrame(raf);if(document.hidden)return;if(still.matches){step(0);draw();return}last=performance.now();count=0;raf=requestAnimationFrame(loop)}
const press=document.createElement('button');press.type='button';press.className='press';press.setAttribute('aria-label','紙に絵を描いて、建物に映す');press.innerHTML='<span class="hint">押すと、紙に絵が描かれて、建物に広がります</span>';press.prepend(canvas);const hint=press.lastChild;
begin();resize();step(1/60);draw();if(broken){r.dispose();throw Error('3Dの準備に失敗しました')}
const FIRST=[.3,.3],hit=(x,y)=>{tap(x,y);if(still.matches){for(let i=0;i<110;i++)live(1/30);draw()}};
box.replaceChildren(press);box.classList.add('deep');hit(...(press0||FIRST));
const at=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
press.addEventListener('pointermove',e=>{[ptr.x,ptr.y]=at(e);ptr.on=true});for(const n of ['pointerleave','pointercancel'])press.addEventListener(n,()=>ptr.on=false);press.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')ptr.on=false});
press.addEventListener('click',e=>{hint.classList.add('done');hit(...(e.detail===0?FIRST:at(e)))});
const sizes=new ResizeObserver(resize),sight=new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting});sizes.observe(box);sight.observe(box);document.addEventListener('visibilitychange',run);still.addEventListener('change',run);run();
const stop=()=>{cancelAnimationFrame(raf);sizes.disconnect();sight.disconnect();document.removeEventListener('visibilitychange',run);still.removeEventListener('change',run);box.classList.remove('deep');for(const x of own)x.dispose();r.dispose()};
if(new URLSearchParams(location.search).has('test'))window.__board3d={cards,rings,ghosts,go(s){cancelAnimationFrame(raf);for(let i=0;i<s*30;i++)step(1/30);draw()},hit,
 // 紹介の画像と映像の1コマ
 frame(f,W,H){cancelAnimationFrame(raf);sizes.disconnect();view(W,H);clock=f/FRAMES;sway=[0,0];aim();promo();draw();return canvas.toDataURL('image/png')}};
return stop;
}
