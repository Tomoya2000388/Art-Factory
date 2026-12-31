// トンネルの形と質感。断面の多角形を奥へ並べ、曲げ・ねじれ・流れはシェーダーで付ける
import {THREE} from './base/kit.js?v=20261231-12';
const V=THREE.Vector2;
// 断面の点を等間隔に増やし、角では枠の太さがそろう向きに内側へのずれを持たせる
export function resample(poly,step){
 let area=0;poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length];area+=p[0]*q[1]-q[0]*p[1]});if(area<0)poly=poly.slice().reverse();
 const n=poly.length,dir=poly.map((p,i)=>{const q=poly[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return [(q[0]-p[0])/l,(q[1]-p[1])/l,l]}),nor=dir.map(d=>[-d[1],d[0]]);
 const miter=i=>{const a=nor[(i-1+n)%n],b=nor[i],x=a[0]+b[0],y=a[1]+b[1],l=x*x+y*y,k=l<.3?1:Math.min(2.5,2/l);return [x*k,y*k]};
 const segs=[];let at=0;for(let i=0;i<n;i++){const p=poly[i],q=poly[(i+1)%n],[dx,dy,l]=dir[i],m=Math.max(1,Math.round(l/step)),a=miter(i),b=miter((i+1)%n);
  for(let k=0;k<m;k++){const u=k/m,v=(k+1)/m;segs.push({a:[p[0]+dx*l*u,p[1]+dy*l*u],b:[p[0]+dx*l*v,p[1]+dy*l*v],oa:k?nor[i]:a,ob:k===m-1?b:nor[i],ua:l*u,ub:l*v,l,ga:at+l*u,gb:at+l*v,up:dy})}at+=l}
 return {segs,length:at,area:Math.abs(area/2)};
}
export function buildTunnel(openings,{frame,frameD,cells,step}){
 const P=[],O=[],Cn=[],A=[],B=[],idx=[];
 const FACES=[[0,0,0,1,0],[0,1,frameD,1,1],[frameD,1,frameD,0,2],[frameD,0,1,0,3]]; // [奥行きa, 内側a, 奥行きb, 内側b, 部位]
 openings.forEach((op,oi)=>{
  const r=resample(op.poly,step*op.size),faces=frame>0?FACES:[[0,0,1,0,3]];
  for(const [d0,i0,d1,i1,part] of faces)for(const s of r.segs){
   const base=P.length/2;for(const [pt,of,u,g] of [[s.a,s.oa,s.ua,s.ga],[s.b,s.ob,s.ub,s.gb]])for(const [d,i] of [[d0,i0],[d1,i1]]){P.push(...pt);O.push(...of);Cn.push(op.cx,op.cy,op.size,oi);A.push(d,i,part,part===3?(d-(frame>0?frameD:0))/(1-(frame>0?frameD:0)):(d===d0&&i===i0?0:1));B.push(u,s.l,g/r.length,s.up)}
   idx.push(base,base+1,base+2,base+2,base+1,base+3);
  }
 });
 const g=new THREE.InstancedBufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(a),k));f('position',P.flatMap((v,i)=>i%2?[v,0]:[v]),3);f('aOff',O,2);f('aCen',Cn,4);f('aA',A,4);f('aB',B,4);g.setIndex(idx);g.setAttribute('aCell',new THREE.InstancedBufferAttribute(Float32Array.from({length:cells},(_,i)=>i-1),1));g.instanceCount=cells;return g;
}
const COMMON=`uniform float uL,uScroll,uTwist,uStep,uFrame,uPhase,uFreq,uTaper;uniform vec2 uBend;
vec2 path(float d){float q=d*uFreq;return uBend*vec2(sin(q+uPhase)-sin(uPhase),cos(q*.83+uPhase)-cos(uPhase))*d/(1.+d*.6);}`;
export const STYLES={neon:0,stone:1,sf:2,grid:3,facade:4,warp:5,kaleido:6,checker:7};
export function tunnelMaterial(){
 return new THREE.ShaderMaterial({side:THREE.DoubleSide,stencilWrite:true,stencilFunc:THREE.EqualStencilFunc,stencilRef:1,
  uniforms:Object.fromEntries(Object.entries({uL:1,uScroll:0,uTwist:0,uStep:0,uFrame:.1,uPhase:0,uFreq:1,uTaper:0,uBend:new V,uStyle:0,uN:1,uTime:0,uFog:.05,uLamp:1,uAmb:.1,uPulse:1,uPulseN:3,uLine:1,uDens:1,uPal:Array.from({length:8},()=>new THREE.Color),uPalN:1,uColStep:.1,uHue:0,uMap:null,uEm:null,uBase:new THREE.Color,uWin:new THREE.Color,uBox:new THREE.Vector4}).map(([k,v])=>[k,{value:v}])),
  vertexShader:`attribute vec2 aOff;attribute vec4 aCen,aA,aB;attribute float aCell;varying vec4 vA,vB,vC;varying vec3 vP;varying float vD,vCell;
${COMMON}
void main(){float s=aCen.z,k=aCell+fract(uScroll);float d=aCell+aA.x-fract(uScroll);vD=d;vCell=aCell+floor(uScroll);vA=aA;vB=vec4(aB.xy/s,aB.z,aB.w);vC=aCen;
 vec2 p=position.xy+aOff*aA.y*uFrame*s-aCen.xy;float e=max(d,0.);p*=1.+uTaper*e/(1.+abs(uTaper)*e*.5);float a=uTwist*e+uStep*max(aCell-fract(uScroll),0.);p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
 p+=aCen.xy+path(e)*s;vP=vec3(p,-d*uL*s);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
  fragmentShader:`varying vec4 vA,vB,vC;varying vec3 vP;varying float vD,vCell;
#define CELL floor(vCell+.5)
uniform int uStyle;uniform float uN,uTime,uFog,uLamp,uAmb,uPulse,uPulseN,uLine,uPalN,uColStep,uHue,uDens;uniform vec3 uPal[8],uBase,uWin;uniform sampler2D uMap,uEm;uniform vec4 uBox;
${COMMON}
float h1(float n){return fract(sin(n*127.1+11.3)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 pal(float t){t=fract(t)*uPalN;float i=floor(t);int a=int(i),b=int(mod(i+1.,uPalN));return mix(uPal[a],uPal[b],smoothstep(0.,1.,t-i));}
float ln(float x,float w){float a=fwidth(x)*1.2;return 1.-smoothstep(w,w+a,abs(x));}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
void main(){
 if(vD<0.)discard;float s=vC.z,id=mod(CELL,uN),r=h1(id+vC.w*17.),part=floor(vA.z+.5),v=vA.w,u=vB.x,el=vB.y;
 vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(N,cameraPosition-vP)<0.)N=-N;
 vec3 col=pal(id*uColStep+uHue+vC.w*.13),base=vec3(.5),em=vec3(0);float fog=exp(-vD*uFog),wave=pow(max(0.,cos((CELL/uN*uPulseN*2.-uTime*uPulseN)*3.14159265)),6.);wave=mix(1.,.18+1.6*wave,uPulse);
 float corner=min(u,el-u),dep=v*uL,wl=uL;vec2 q=vec2(u-el*.5,dep);
 if(uStyle==0){ // ネオン枠
  base=vec3(.035);if(part==1.){em=col*3.2*(1.-smoothstep(.0,.5,abs(v-.5)-.18));}else if(part==3.){em=col*(exp(-v*7.)+exp(-(1.-v)*7.))*.42;float g=ln(corner-.03,.006);em+=col*g*uLine*.8;float seg=fract(u*2.*uDens),pl=ln(seg-.5,.012);em+=col*pl*uLine*.22;base=vec3(.05);}else base=vec3(.08);
  em*=wave;
 }else if(uStyle==1){ // 石の回廊
  vec2 b=vec2(u*2.6*uDens,dep*5.);float row=floor(b.x);b.y+=mod(row,2.)*.5;vec2 c=floor(b),fr=fract(b);float m=min(min(fr.x,1.-fr.x),min(fr.y,1.-fr.y)*.55);float t=h2(c+id*3.);
  base=uBase*(.55+.45*t)*(.5+.5*smoothstep(.0,.05,m));base*=.9+.2*h2(floor(vP.xy*40.)+floor(vP.z*40.)*7.);if(part!=3.)base=uBase*(.85+.1*h1(floor(u*4.)+id));if(part==1.)base*=.75+.25*smoothstep(.0,.12,min(v,1.-v));
  float la=length(vec2((q.x)/.05,(dep-wl*.5)/.09));if(part==3.&&el>.25)em=uWin*0.+col*3.5*(1.-smoothstep(.8,1.1,la))*wave;
 }else if(uStyle==2){ // SFの通路
  vec2 g=vec2(u*2.4*uDens,v*3.);vec2 c=floor(g),fr=fract(g);float k=h2(c+id*7.3);if(k>.55){g=vec2(g.x*2.,g.y*2.);c=floor(g)+31.;fr=fract(g);k=h2(c+id*5.1);}float e=box(fr-.5,vec2(.42,.42));
  base=mix(vec3(.05),vec3(.34,.37,.42)*(.55+.6*k),1.-smoothstep(-.02,.02,e));base*=1.-.35*step(.5,fract(fr.y*6.))*step(.8,k);
  if(k<.13)em+=col*2.6*(1.-smoothstep(-.02,.02,box(fr-.5,vec2(.3,.07))))*wave;if(k>.93)em+=pal(id*.37+.5)*1.7*step(.55,h2(floor(fr*vec2(9.,5.))+c))*(1.-smoothstep(-.02,.02,box(fr-.5,vec2(.34,.3))));
  em+=col*3.*ln(corner-.07,.012)*uLine*wave;if(part==1.){base=vec3(.3);em+=col*2.8*(1.-smoothstep(.1,.16,abs(v-.5)))*wave;}else if(part<3.)base=vec3(.42,.45,.5)*(.8+.3*step(.5,fract(u*5.)));
 }else if(uStyle==3){ // 格子
  base=vec3(.02);float gx=u*4.*uDens,gy=v*4.;float a=max(ln(fract(gx+.5)-.5,.02),ln(fract(gy+.5)-.5,.02));em=col*a*1.5*wave+col*.03;if(part<3.)em=col*1.7*wave;
 }else if(uStyle==4){ // 建物の壁が続く谷
  float a=vB.w>=0.?u/el:1.-u/el,w=mod(CELL,2.)<1.?v:1.-v;float span=.25,o=floor(h1(floor(id/2.)*3.1+vC.w)*3.99)*span;vec2 t=vec2(mix(uBox.x,uBox.z,o+w*span),mix(uBox.y,uBox.w,a));base=texture2D(uMap,t).rgb*uBase;em=texture2D(uEm,t).rgb*uWin*2.2*wave;if(part!=3.){base=uBase*.55;em=vec3(0);if(part==1.)em=col*2.*(1.-smoothstep(.12,.2,abs(v-.5)))*uLine*wave;}
 }else if(uStyle==5){ // ワープ
  float n=floor(26.*uDens),lane=floor(vB.z*n*4.),k=h1(lane+vC.w*9.),x=fract(vB.z*n*4.)-.5,sp=floor(1.+k*3.),y=fract((CELL+vA.x)/uN*(2.+floor(k*4.))*2.+uTime*sp*2.+k*7.);
  float st=exp(-x*x*30.)*pow(y,6.)*step(.45,k);base=vec3(0);em=pal(k*3.+uHue)*st*5.+col*.05+col*.3*exp(-fract(v)*5.)*uLine*wave;if(part<3.)em=col*.6*wave;
 }else if(uStyle==6){ // 万華鏡
  vec2 p=vec2(abs(fract(u*1.5*uDens)-.5),abs(v-.5)*uL*1.5);float a=0.;for(int i=0;i<4;i++){p=abs(p*1.55-.32);p=mat2(.8,.6,-.6,.8)*p;a+=exp(-7.*abs(length(p)-.42-.13*sin(uTime*6.2831853+float(i))));}
  base=vec3(.04);em=pal(a*.33+id*uColStep+uHue)*pow(a*.62,3.)*.62*wave;if(part<3.)em=col*1.5*wave;
 }else{ // 市松の錯視
  float c=mod(floor(vB.z*floor(16.*uDens)*2.)+CELL*1.,2.);base=mix(vec3(.015),vec3(.95),c);if(part<3.)base=mix(vec3(.95),vec3(.015),c);em=col*.0;
 }
 // 明かり。各マスの中央に吊り下げた灯りで照らす
 vec3 lit=vec3(uAmb);if(uLamp>0.){for(int i=-1;i<=1;i++){float dc=max(floor(vD+fract(uScroll))-fract(uScroll)+float(i)+.5,.02);vec3 L=vec3(vC.xy+path(dc)*s,-dc*uL*s)-vP;float l=length(L)/s;float w=uPulse>0.?mix(1.,.18+1.6*pow(max(0.,cos(((floor(vD+uScroll)+float(i))/uN*uPulseN*2.-uTime*uPulseN)*3.14159265)),6.),uPulse):1.;lit+=(uStyle==7?vec3(1.):mix(vec3(1.),col,.55))*max(dot(N,L)/(l*s),0.)*uLamp*w/(.25+l*l*2.2);}}
 float ao=part==3.?(.45+.55*smoothstep(0.,.12,corner))*(.5+.5*smoothstep(0.,.16,min(v,1.-v)*uL)):1.;
 vec3 c=base*lit*ao+em;gl_FragColor=vec4(c*fog,1.);}`});
}
