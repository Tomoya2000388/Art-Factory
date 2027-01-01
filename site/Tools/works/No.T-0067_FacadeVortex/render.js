import {THREE,rng} from '../../../Shared/studio/architecture/kit.js?v=20261231-14';
import {MOTION} from './motion.js?v=5';
import {fracture,area,centroid} from './fracture.js?v=5';
const V2=THREE.Vector2,V3=THREE.Vector3,V4=THREE.Vector4,ADD={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor};
export const uniforms=()=>{const o={};for(const k of 'uT,uH,uFloor,uGrav,uPush,uBlast,uBnc,uPile,uFloat,uSpin,uSpread,uTurns,uAcc,uDiff,uRad,uWide,uSqz,uShake,uLead,uMelt,uSmall,uBack,uL,uSlide,uOrd,uCrack,uCore,uEdge,uVH,uPs,uPw,uTint,uTwk,uLag,uScat,uDust,uFade,uFlat,uKeep,uInv,uVoid'.split(','))o[k]={value:0};
 Object.assign(o,{uNc:{value:1},uP:{value:new V4},uBox:{value:new V4},uCs:{value:Array.from({length:5},()=>new V2)},uTilt:{value:new THREE.Matrix3},uIn:{value:new THREE.Color},uC0:{value:new THREE.Color},uC1:{value:new THREE.Color},uC2:{value:new THREE.Color},uMap:{value:null},uMx:{value:new THREE.Matrix3},uWall:{value:new THREE.Color}});return o};

// 読み込んだ絵を、光を当てずに元の色で見せる。uInv は、仕上げで明るい色が抑えられる分を先に打ち消す量（1で元の画像と同じ色になる）
const FLAT=`uniform float uFlat,uKeep,uInv;vec3 gFlat;
vec3 flatOut(vec3 c){float p=max(c.r,max(c.g,c.b));if(p<=.75)return c;float q=min(1.6,.75-.25*log(max(1e-4,1.-(p-.75)/.25)));return c*mix(1.,q/p,uInv);}
`;
// 読み込んだ絵で、ほとんど真っ黒なかけら（何も映っていない所）を見分ける
function voidTest(c,s){
 const im=s.wall==='media'&&s.dark==='skip'&&c.clips.A?.image,t=im&&c.clipTexture('A');if(!t)return null;c.fitClip(t,'A');t.updateMatrix();
 const W=640,h=Math.max(1,Math.round(W*im.height/im.width)),k=document.createElement('canvas');k.width=W;k.height=h;const g=k.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,W,h);g.imageSmoothingQuality='high';g.drawImage(im,0,0,W,h);const d=g.getImageData(0,0,W,h).data,p=new V2;
 const lit=(x,y)=>{p.set(x/c.w+.5,y/10+.5).applyMatrix3(t.matrix);const X=Math.floor(p.x*W),Y=Math.floor((1-p.y)*h);if(X<0||Y<0||X>=W||Y>=h)return false;const i=(Y*W+X)*4;return Math.max(d[i],d[i+1],d[i+2])>9};
 return (poly,m)=>{if(lit(...m))return false;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(c.wall.h*.03)));for(let j=0;j<n;j++)for(const q of [.3,.6,.9])if(lit(m[0]+(a[0]+(b[0]-a[0])*j/n-m[0])*q,m[1]+(a[1]+(b[1]-a[1])*j/n-m[1])*q))return false}return true};
}
// ---------- かけら ----------
export function createShards(c,s,U){
 const H=c.wall.h,R=rng(s.seed+11),cells=fracture({cut:s.cut,size:s.size*H,vary:s.vary,rnd:R,wall:c.wall,outline:c.outline,center:[c.wall.cx,c.wall.cy],max:c.thumb?700:2600,bays:c.bays,windows:c.windows}),empty=voidTest(c,s);
 const A={position:[],normal:[],uv:[],aC:[],aR:[],aS:[],aK:[],aE:[]},list=[];
 const tri=(a,b,d,C,r,z,k,e,uv)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;[a,b,d].forEach((p,i)=>{A.position.push(p[0],p[1],p[2]);A.normal.push(nx,ny,nz);const q=uv||p;A.uv.push((C[0]+q[0])/c.w+.5,(C[1]+q[1])/10+.5);A.aC.push(C[0],C[1],C[2]);A.aR.push(...r);A.aS.push(z);A.aK.push(k);A.aE.push(e?e[i]:9)})};
 for(const {poly,convex} of cells){const m=centroid(poly);if(empty?.(poly,m))continue;const z=Math.sqrt(Math.abs(area(poly))),d=z*s.thick*(.55+.7*R()),C=[m[0],m[1],-d/2],r=[R(),R(),R(),R()],n=poly.length,top=poly.map(p=>[p[0]-m[0],p[1]-m[1],d/2]),low=top.map(p=>{const k=1-s.rough*(.08+.55*R());return [p[0]*k,p[1]*k,d/2-d*(1-s.rough*.55*R())]}),end=[0,0,-d/2*(1+.25*s.rough)];list.push({C,r,z,d,poly:top});
  if(convex)for(let i=0;i<n;i++){const a=top[i],b=top[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,h=Math.abs(a[0]*b[1]-a[1]*b[0])/l;tri(a,b,[0,0,d/2],C,r,z,0,[0,0,h])}
  else for(const t of THREE.ShapeUtils.triangulateShape(top.map(p=>new V2(p[0],p[1])),[])){let [a,b,e]=t.map(i=>top[i]);if((b[0]-a[0])*(e[1]-a[1])-(b[1]-a[1])*(e[0]-a[0])<0)[b,e]=[e,b];tri(a,b,e,C,r,z,0)}
  for(let i=0;i<n;i++){const j=(i+1)%n;tri(top[i],low[i],low[j],C,r,z,1);tri(top[i],low[j],top[j],C,r,z,1);if(convex||n<7)tri(low[j],low[i],end,C,r,z,1)}
  if(!convex&&n>=7)for(const t of THREE.ShapeUtils.triangulateShape(low.map(p=>new V2(p[0],p[1])),[])){let [a,b,e]=t.map(i=>low[i]);if((b[0]-a[0])*(e[1]-a[1])-(b[1]-a[1])*(e[0]-a[0])>0)[b,e]=[e,b];tri(a,b,e,C,r,z,1)}
 }
 // 割れた時に出る小石。かけらと同じ式で動く
 const sum=[];let S=0;for(const q of list){S+=q.z*q.z;sum.push(S)}const pick=()=>{const v=R()*S;let a=0,b=sum.length-1;while(a<b){const m=a+b>>1;sum[m]<v?a=m+1:b=m}return list[a]};
 const on=q=>{const n=q.poly.length,i=Math.floor(R()*n),a=q.poly[i],b=q.poly[(i+1)%n],k=R(),u=Math.sqrt(R());return [(a[0]+(b[0]-a[0])*k)*u,(a[1]+(b[1]-a[1])*k)*u]};
 const nc=list.length?Math.round(s.crumb*(c.thumb?.35:1)):0;for(let i=0;i<nc;i++){const q=pick(),o=on(q),z=H*(.004+.016*R()**3)*(.6+s.size*6),C=[q.C[0]+o[0],q.C[1]+o[1],-z-q.d*R()*.8],r=[R(),R(),R(),R()],P=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(p=>p.map(v=>v*z*(.45+.7*R())));for(const [a,b,d] of [[0,1,2],[0,3,1],[0,2,3],[1,3,2]])tri(P[a],P[b],P[d],C,r,z,2,null,[0,0])}
 const g=new THREE.BufferGeometry;for(const [k,n] of [['position',3],['normal',3],['uv',2],['aC',3],['aR',4],['aS',1],['aK',1],['aE',1]])g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(A[k]),n));
 const glsl=`attribute vec3 aC;attribute vec4 aR;attribute float aS,aK,aE;varying vec3 vL,vWp,vO;varying vec4 vF;varying float vK,vEd;\n`+MOTION,
  calc='vec3 ctr=path(aC,aR,aS,uT);mat3 rm=turn(aR,uT);float scl=mix(1.,uSmall,gW)*(1.-smoothstep(.55,1.,gE));if(aK>1.5)scl*=smoothstep(0.,.06,uT-gTi);';
 const hook=(m,shadow)=>{m.onBeforeCompile=o=>{Object.assign(o.uniforms,U);o.vertexShader=glsl+o.vertexShader.replace('#include <begin_vertex>',`${shadow?calc:''}vec3 transformed=ctr+rm*(position*scl);vL=position+aR.xyz*7.;vWp=transformed;vO=gO;vK=aK;vEd=aE;vF=vec4(gE,uT-gTi,gW,aR.x);`);
   if(shadow)return;o.vertexShader=o.vertexShader.replace('#include <beginnormal_vertex>',calc+'vec3 objectNormal=rm*normal;');
   o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\n'+FLAT+`
uniform float uVoid,uH,uCrack,uLead,uCore,uRad,uEdge,uPw;uniform vec3 uIn,uC0,uC1,uC2;varying vec3 vL,vWp,vO;varying vec4 vF;varying float vK,vEd;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gN,gHot;vec3 gAdd;`).replace('#include <map_fragment>',`#include <map_fragment>
gFlat=diffuseColor.rgb;if(uVoid>.5&&max(gFlat.r,max(gFlat.g,gFlat.b))<.0014)discard;
{vec3 q=vL/uH;gN=n3(q*26.)*.55+n3(q*60.)*.3+n3(q*130.)*.15;gHot=0.;if(vF.x>0.){float e=vF.x*1.15-.05;float k=gN*1.25-.12-e;if(k<0.)discard;gHot=(1.-smoothstep(0.,.13,k))*smoothstep(0.,.08,vF.x);}
if(vK>.5&&vK<1.5)diffuseColor.rgb=uIn*(.45+.95*gN);else if(vK>1.5)diffuseColor.rgb=mix(diffuseColor.rgb,uIn,.5)*(.6+.7*vF.w);}`)
    .replace('#include <emissivemap_fragment>',`if(vK<.5){
#include <emissivemap_fragment>
}else totalEmissiveRadiance=vec3(0.);
if(uFlat>.5)totalEmissiveRadiance=vec3(0.);gAdd=totalEmissiveRadiance;
{vec3 to=vO-vWp;float d=length(to)/uRad;vec3 nn=normalize(cross(dFdx(vWp),dFdy(vWp)));if(nn.z<0.)nn=-nn;float l=.25+.75*abs(dot(nn,normalize(to)));totalEmissiveRadiance+=diffuseColor.rgb*mix(uC0,uC1,clamp(d*.7,0.,1.))*uCore*l*vF.z*1.6/(.25+d*d);
float pre=smoothstep(-uLead,-uLead*.25,vF.y);if(uCrack>0.&&vK<.5){float wd=uH*.0006+fwidth(vEd)*.6;float ln=(1.-smoothstep(wd,wd*2.2,vEd))+.12*(1.-smoothstep(0.,uH*.02,vEd));totalEmissiveRadiance+=uC0*ln*pre*uCrack*2.2*(1.-smoothstep(0.,.7,vF.y));}
if(uCrack>0.&&vK>.5&&vK<1.5)totalEmissiveRadiance+=uC1*uCrack*.5*pre*(1.-smoothstep(0.,1.3,vF.y));
totalEmissiveRadiance+=mix(uC1,uC0,gHot)*gHot*gHot*uEdge*2.1;}gAdd=totalEmissiveRadiance-gAdd;`)
    .replace('#include <opaque_fragment>',`if(uFlat>.5&&vK<.5)outgoingLight=mix(outgoingLight-gAdd,flatOut(gFlat),max(uKeep,1.-smoothstep(0.,.7,vF.y)))+gAdd;
#include <opaque_fragment>`)};m.defines={...m.defines,FORM:0};m.customProgramCacheKey=()=>'vortex'+(shadow?1:0);return m};
 const mat=hook(c.wallMaterial(),false);if(s.skin==='glass'){mat.roughness=.08;mat.metalness=.55;mat.envMapIntensity=2}else if(s.skin==='metal'){mat.roughness=.28;mat.metalness=.95;mat.envMapIntensity=2}
 mat.side=THREE.DoubleSide;const mesh=new THREE.Mesh(g,mat);mesh.customDepthMaterial=hook(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),true);mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;c.scene.add(mesh);
 // 割れ始める前は、つなぎ目のない1枚の壁を見せる
 const whole=new THREE.Mesh(c.uv(new THREE.ShapeGeometry(c.outline?.length?c.outline.map(p=>new THREE.Shape(p.map(v=>new V2(...v)))):[new THREE.Shape([[c.wall.x0,c.wall.y0],[c.wall.x1,c.wall.y0],[c.wall.x1,c.wall.y1],[c.wall.x0,c.wall.y1]].map(v=>new V2(...v)))])),c.wallMaterial());if(s.skin!=='wall'){whole.material.roughness=mat.roughness;whole.material.metalness=mat.metalness;whole.material.envMapIntensity=2}c.scene.add(whole);
 whole.material.onBeforeCompile=o=>{Object.assign(o.uniforms,{uFlat:U.uFlat,uKeep:U.uKeep,uInv:U.uInv});o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\n'+FLAT).replace('#include <map_fragment>','#include <map_fragment>\ngFlat=diffuseColor.rgb;').replace('#include <opaque_fragment>','if(uFlat>.5)outgoingLight=flatOut(gFlat);\n#include <opaque_fragment>')};whole.material.customProgramCacheKey=()=>'vortex-whole';
 // 読み込んだ絵のときは、ふちがにじまないよう、少し広い1枚にする（形は仕上げの切り抜きで決まる）
 const full=new THREE.Mesh(c.sheet(-c.w/2,-5,c.w/2,5),whole.material);full.visible=false;c.scene.add(full);
 return {mesh,whole,full,mat,mats:[mat,mesh.customDepthMaterial],list,pick,on,R,dispose(){mesh.customDepthMaterial.dispose()}};
}

// ---------- 窓と外形の線（光の線と、粒の行き先） ----------
export function linesOf(c){
 const L=[],use=l=>{for(let i=0;i<l.length;i++)L.push([l[i],l[(i+1)%l.length]])};for(const p of c.outline||[])use(p);for(const r of c.regions)if(r.type==='window'||r.type==='door'||r.type==='column')for(const p of r.loops)use(p);
 // 下の辺（地面）は光らせない
 return L.filter(([a,b])=>!(a[1]<c.wall.y0+.05&&b[1]<c.wall.y0+.05)&&Math.hypot(a[0]-b[0],a[1]-b[1])>1e-3);
}
export function createLines(c,U,lines){
 const P=[],E=[],w=c.wall.h*.012;for(const [a,b] of lines){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/l,y=(b[1]-a[1])/l,q=(p,sx,sy)=>{P.push(p[0]+(x*sx-y*sy)*w,p[1]+(y*sx+x*sy)*w,.01);E.push(sx,sy)};q(a,-.5,-1);q(b,.5,-1);q(b,.5,1);q(a,-.5,-1);q(b,.5,1);q(a,-.5,1)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('aQ',new THREE.BufferAttribute(new Float32Array(E),2));const u={k:{value:0},uC0:U.uC0,uC1:U.uC1,uH:U.uH,uT:U.uT};
 const m=new THREE.ShaderMaterial({uniforms:u,...ADD,side:THREE.DoubleSide,vertexShader:'attribute vec2 aQ;varying vec2 q,w;void main(){q=aQ;w=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 q,w;uniform float k,uH,uT;uniform vec3 uC0,uC1;void main(){float d=abs(q.y),n=.5+.5*sin(w.x/uH*19.+sin(w.y/uH*23.+uT*.9)*2.+uT*1.3),m=.35+.65*smoothstep(.15,.8,n);float a=(exp(-d*d*60.)+.28*pow(1.-d,3.))*k*m;gl_FragColor=vec4(mix(uC1,uC0,exp(-d*9.))*a,min(1.,a));}`});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;c.scene.add(o);return {o,u};
}

// ---------- 粒 ----------
export function createPoints(c,s,U,sh,lines){
 const n=sh.list.length?Math.round(s.count*(c.thumb?.3:1)):0,R=sh.R,at={aC:new Float32Array(n*3),aR:new Float32Array(n*4),aS:new Float32Array(n),position:new Float32Array(n*3),aQ:new Float32Array(n*4),aT:new Float32Array(n*3)},ln=[];let S=0;for(const [a,b] of lines)ln.push(S+=Math.hypot(b[0]-a[0],b[1]-a[1]));const H=c.wall.h;
 for(let i=0;i<n;i++){const q=sh.pick(),o=sh.on(q);at.aC.set(q.C,i*3);at.aR.set(q.r,i*4);at.aS[i]=q.z;at.position.set([o[0],o[1],q.d*(.5-R()*.9)],i*3);at.aQ.set([R(),R(),R(),R()],i*4);
  if(ln.length){const v=R()*S;let a=0,b=ln.length-1;while(a<b){const m=a+b>>1;ln[m]<v?a=m+1:b=m}const [p,e]=lines[a],k=R(),j=()=>(R()+R()-1)*H*.006;at.aT.set([p[0]+(e[0]-p[0])*k+j(),p[1]+(e[1]-p[1])*k+j(),j()],i*3)}}
 const g=new THREE.BufferGeometry;for(const [k,a] of Object.entries(at))g.setAttribute(k,new THREE.BufferAttribute(a,a.length/Math.max(1,n)||3));
 const m=new THREE.ShaderMaterial({uniforms:U,defines:{FORM:0,END:0},...ADD,vertexShader:`attribute vec3 aC,aT;attribute vec4 aR,aQ;attribute float aS;varying vec4 vC;
uniform float uVH,uPs,uPw,uTint,uTwk,uLag,uScat,uDust,uFade;uniform vec3 uC0,uC1,uC2,uWall;uniform sampler2D uMap;uniform mat3 uMx;uniform float uCw,uDen;
`+MOTION+`
void main(){
 float sz=.35+2.4*pow(aQ.x,5.),al=0.,q0;vec3 p,col;vec2 uv=(uMx*vec3((aC.xy+position.xy)/vec2(uBox.z*0.+uCw,10.)+.5,1.)).xy;vec3 wc=texture2D(uMap,uv).rgb*uWall;
 if(aQ.w<.22){ // 割れた時の土ぼこり
  path(aC,aR,aS,uT);float a=uT-gTi-aQ.y*.5,life=.9+2.2*aQ.z;vec3 v=vec3(aQ.x-.5,aQ.y-.4,aQ.z*(.4+uPush))*uH*.5;float D=(1.-exp(-2.2*max(a,0.)))/2.2;
  p=aC+position+v*D;p.y-=uGrav*.12*max(a,0.)*max(a,0.);p+=wob(p*.9,uT)*uH*.03*D;p.y=max(p.y,uFloor+uH*.005*aQ.x);
  al=smoothstep(0.,.08,a)*(1.-smoothstep(life*.4,life,a))*uDust*.55;al*=1.-gW;col=mix(wc*1.3+.05,uC0,.25);sz*=.8;
 }else{
  path(aC,aR,aS,uT);float ds=max(uP.w-uP.z,.05),td=uP.z+ds*(mix(-.1,.62,uMelt)+.28*aR.z),tr=td+aQ.y*(.40*ds+.05),age=max(0.,uT-tr);
  float early=step(aQ.w,.36);tr=mix(tr,uP.y+(uP.z-uP.y)*(.2+aQ.y*1.2),early);age=max(0.,uT-tr);
  float sa=1.-exp(-age*1.1),lag=uLag*sa*mix(aQ.x*aQ.x*.35,aQ.x*.22,early)*ds;p=path(aC,aR,aS,uT-lag);mat3 rm=turn(aR,uT);
  float open=1.+(aQ.z-.35)*uScat*.9*sa;vec3 o=p-gO;o*=mix(1.,open,gW);p=gO+o+rm*position*mix(1.,uSmall,gW)*(1.+sa*1.5*uScat);p+=wob(p*1.4+aQ.xyz*6.,uT*1.2)*uH*.045*uScat*sa;
  al=smoothstep(0.,.12,age);float x=clamp((uT-uP.w)/max(uL-uP.w,.05),0.,1.),e=qease(x*1.5),out1=1.-smoothstep(.35+.5*aQ.y,.5+.5*aQ.y,x);
#if END==0
  {vec3 q=vec3(uBox.xy+(aQ.yz-.5)*uBox.zw,(aQ.x-.35)*uH*.35);q.xy+=vec2(sin(uT*.3+aQ.x*9.),cos(uT*.25+aQ.z*9.))*uH*.02;p=mix(p,q,1.-pow(1.-min(1.,x*1.7),3.));al*=mix(1.,.8,e)*(1.-smoothstep(.5+.3*aQ.w,.66+.3*aQ.w,x));}
#elif END==1
  {p+=wob(p*.8+aQ.xyz*3.,uT*.7)*uH*.22*e;p.y-=uH*.12*x*x*(.4+aQ.x);al*=out1;}
#elif END==2
  {float b=1.-exp(-5.*x);p=gO+(p-gO)*(1.+b*(1.2+6.*aQ.y*aQ.z)*uFade);p.y-=uGrav*.06*x*x;al*=1.-smoothstep(.2+.6*aQ.z,.4+.6*aQ.z,x);}
#elif END==3
  {float b=qease(x*(1.15+.5*aQ.y));float an=b*5.;vec2 d=(p-gO).xy;p=gO+(p-gO)*(1.-b);p.xy+=vec2(-d.y,d.x)*b*(1.-b)*.9;al*=1.-smoothstep(.9,1.,b);}
#elif END==4
  {p.y+=uH*(1.5*x*x+.25*x)*(.35+aQ.y);p.xz=gO.xz+(p.xz-gO.xz)*(1.+x*1.1);p+=wob(p*.9,uT)*uH*.06*x;al*=out1;}
#elif END==5
  {float b=qease((x*1.9-aQ.y*.45));p=mix(p,aT+wob(aT+uT*.2,uT)*uH*.002,b);al*=mix(1.,.55,b)*(1.-smoothstep(.74+.2*aQ.z,.8+.2*aQ.z,x));sz=mix(sz,min(sz,.9),b);}
#elif END==6
  {float g=(p.x-uBox.x)/uBox.z+.5,b=max(0.,x*1.55-g*.4-aQ.y*.25);p.x-=uBox.z*b*b*(.5+1.1*aQ.x);p.y+=uH*.16*b*sin(b*7.+aQ.z*6.)*(.4+aQ.y);p+=wob(p*.7+aQ.xyz*2.,uT*1.4)*uH*.09*min(b*3.,1.);al*=1.-smoothstep(.55,1.,b);}
#elif END==7
  {float b=max(0.,x*1.5-aQ.y*.6),d=uH*3.4*b*b,y=p.y-d;float s0=max(0.,uFloor-y)/uH;p.x+=(p.x-gO.x)*b*.35+sin(aQ.z*60.)*uH*.1*b;p.x+=(aQ.z-.5)*s0*uH*1.3;p.z+=s0*uH*.35*aQ.x;p.y=max(y,uFloor+uH*.02+abs(sin(min(s0*2.6,3.14)))*uH*.1*aQ.x);al*=1.-smoothstep(.15,1.1,s0);al*=1.-smoothstep(.9,1.,x);}
#elif END==8
  {float k=floor(aQ.y*3.),b=clamp(x*1.3-k*.21,0.,1.),g=(aQ.z+aR.y)*6.28318+k;q0=uRad*.3+uBox.z*.62*(1.-exp(-1.25*b))*1.35;p=mix(p,gO+vec3(cos(g)*q0,sin(g)*q0,0.)+vec3(aQ.x-.5,fract(aQ.x*17.)-.5,fract(aQ.x*31.)-.5)*uH*(.03+.12*b),qease(b*5.));al*=(1.-smoothstep(.6,1.,b))*(1.-smoothstep(.9,1.,x));}
#else
  {float k=floor(aQ.y*8.),b=x*1.25-k*.07;vec3 cc=vec3(uBox.xy+vec2((mod(k*3.,8.)+.5)/8.-.5+(h1(k+3.)-.5)*.08,-.1+.3*h1(k+9.))*uBox.zw,(h1(k)-.3)*uH*.4);if(b>0.){float up=clamp(b/.22,0.,1.),e=max(0.,b-.22),y=fract(aQ.y*8.)*2.-1.,g=aQ.z*6.28318,k2=sqrt(max(0.,1.-y*y));p=mix(p,cc+vec3(sin(aQ.x*40.),sin(aQ.x*70.),0.)*uH*.01,1.-pow(1.-up,3.));p+=vec3(cos(g)*k2,y,sin(g)*k2)*uH*.36*(1.-exp(-6.*e))*(.75+.35*aQ.x)-vec3(0.,uH*.55*e*e,0.);al*=mix(.5,1.6,step(.001,e))*(1.-smoothstep(.22+.2*aQ.x,.4+.25*aQ.x,e));}al*=1.-smoothstep(.93,1.,x);}
#endif
  float mixv=clamp(length(p-gO)/(uRad*1.5)+(aQ.z-.5)*.5,0.,1.);
#if END==9
  mixv=mix(mixv,fract(floor(aQ.y*8.)*.382+.1),smoothstep(0.,.1,x));
#endif
  col=mixv<.5?mix(uC0,uC1,mixv*2.):mix(uC1,uC2,mixv*2.-1.);col=mix(col,wc*1.5+.04,uTint);
 }
 al*=uDen*(aQ.w<.22?1.:mix(aQ.w<.36?.6:.24,1.,qease((uT-uP.w)/max(uL-uP.w,.05)*1.8)));
 al*=mix(1.,.35+1.3*pow(.5+.5*sin(uT*(3.+7.*aQ.y)+aQ.z*50.),3.),uTwk);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);float px=uH*.0042*uPs*sz*projectionMatrix[1][1]*.5*uVH/gl_Position.w,q=max(px,1.4);al*=min(1.,px*px/(q*q)*1.6);gl_PointSize=min(q*1.9,60.);
 if(al<.003||gl_Position.w<.5){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;}vC=vec4(col*uPw,al);}`,
 fragmentShader:'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.,a=exp(-d*d*4.5)*(1.-smoothstep(.8,1.,d))*vC.a;gl_FragColor=vec4(vC.rgb*a*2.4,min(1.,a));}'});
 m.uniforms={...U,uCw:{value:c.w},uDen:{value:Math.min(1.6,Math.sqrt(60000/Math.max(1,c.thumb?n*2:n)))}};const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=4;c.scene.add(o);return {o,n,m};
}

// ---------- 中心の光・ブラックホール ----------
export function createCore(c,U){
 const L=[];for(let i=0;i<5;i++){const u={k:{value:0},hole:{value:0},r:{value:.2},uC0:U.uC0,uC1:U.uC1,uT:U.uT},m=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;uniform float k,hole,r,uT;uniform vec3 uC0,uC1;void main(){float d=length(q),f=1.-smoothstep(.6,1.,d);vec3 c=(uC0*exp(-d*d*300.)*1.7+mix(uC1,uC0,exp(-d*9.))*(exp(-d*9.)*.8+exp(-d*3.6)*.13))*f*f*k;float a=min(.9,dot(c,vec3(.33)));
  if(hole>0.){float an=atan(q.y,q.x),w=fwidth(d)*1.5,ring=exp(-pow((d-r*1.09)/(r*.075),2.))*(1.2+.8*sin(an+uT*2.));float ins=1.-smoothstep(r-w,r+w,d);c=c*.45*(1.-ins)+mix(uC1,uC0,.7)*ring*k*3.*hole;a=max(a*(1.-ins),ins*hole);}
  gl_FragColor=vec4(c,a);}`}),o=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);o.visible=false;o.renderOrder=3;c.scene.add(o);L.push({o,u})}return L;
}
// ---------- 縦横に走る光の筋 ----------
export function createStreaks(c,U){
 const u={v:{value:0},h:{value:0},sd:{value:0},uT:U.uT,uC0:U.uC0,uC1:U.uC1,uBox:U.uBox},m=new THREE.ShaderMaterial({uniforms:u,...ADD,vertexShader:'varying vec2 w;void main(){w=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 w;uniform float v,h,sd,uT;uniform vec3 uC0,uC1;uniform vec4 uBox;
float r1(float n){return fract(sin(n*12.9898+sd)*43758.5453);}
float bars(float a,float b,float n,float t,float th){float i=floor(a*n),f=abs(fract(a*n)-.5),k=r1(i),s=(.25+.9*r1(i+7.))*(r1(i+3.)<.5?-1.:1.),q=fract(b*.6+t*s*.35+r1(i+9.)),l=.12+.5*r1(i+5.),w=fwidth(a*n);float on=step(.55,r1(i+floor(t*1.3+k*5.)*17.));return on*(1.-smoothstep(th,th+w,f))*smoothstep(0.,.02,q)*(1.-smoothstep(l*.2,l,q))*(.3+.7*k);}
void main(){vec2 p=(w-uBox.xy)/uBox.w+vec2(uBox.z/uBox.w,1.)*.5;float a=0.;if(v>0.)a+=(bars(p.x,p.y,34.,uT,.045)+.6*bars(p.x+.37,p.y,71.,uT,.06))*v;if(h>0.)a+=(bars(p.y,p.x*.5,46.,uT*1.6,.09)+.6*bars(p.y+.21,p.x*.8,90.,uT*2.,.14))*h;gl_FragColor=vec4(mix(uC1,uC0,.6)*a*1.3,min(1.,a));}`}),o=new THREE.Mesh(new THREE.PlaneGeometry(c.wall.w,c.wall.h).translate(c.wall.cx,c.wall.cy,.015),m);o.renderOrder=2;o.frustumCulled=false;c.scene.add(o);return {o,u};
}
// ---------- 後ろに見せる映像 ----------
export function createBehind(c,fit){
 const m=new THREE.MeshBasicMaterial(),o=new THREE.Mesh(c.sheet(c.wall.x0-.1,c.wall.y0-.1,c.wall.x1+.1,c.wall.y1+.1),m);o.position.z=-c.wall.h*.02;o.visible=false;c.scene.add(o);return {o,m};
}
