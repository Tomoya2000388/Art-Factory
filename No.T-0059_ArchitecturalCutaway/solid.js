// 部屋の中の物を組み立てる道具。色・発光・模様・つやを頂点に持たせ、1つの部屋を少ない描画回数で描く
import {THREE,TAU,clamp} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-12';
const V3=THREE.Vector3,M4=THREE.Matrix4,E=new THREE.Euler,Q=new THREE.Quaternion,col=new THREE.Color;
export const PAT={none:0,wood:1,tile:2,brick:3,paper:4,rock:5,metal:6,grass:7,window:8,book:9,flow:10};
const cache=new Map,unit=(k,f)=>{if(!cache.has(k)){const g=f(),n=g.index?g.toNonIndexed():g;cache.set(k,{p:n.attributes.position.array,n:n.attributes.normal.array});g.dispose();if(n!==g)n.dispose()}return cache.get(k)};
// 形を足していく箱。o: {e:発光, p:模様, g:つや, r:[x,y,z]回転, s:発光の点滅のずれ}
export class Solid{
 constructor(){this.pos=[];this.nor=[];this.col=[];this.dat=[]}
 raw(src,m,color,{e=0,p='none',g=.15,s=0,tint}={}){
  const n=new THREE.Matrix3().getNormalMatrix(m),v=new V3,k=PAT[p];col.set(color);const flip=m.determinant()<0;
  for(let i=0;i<src.p.length;i+=9)for(const j of flip?[0,2,1]:[0,1,2]){const q=i+j*3;v.set(src.p[q],src.p[q+1],src.p[q+2]);const c=tint?tint(v):col;v.applyMatrix4(m);this.pos.push(v.x,v.y,v.z);v.set(src.n[q],src.n[q+1],src.n[q+2]).applyMatrix3(n).normalize();this.nor.push(v.x,v.y,v.z);this.col.push(c.r,c.g,c.b);this.dat.push(e,k,g,s)}
  return this;
 }
 put(src,x,y,z,sx,sy,sz,c,o={}){const r=o.r||[0,0,0];return this.raw(src,new M4().compose(new V3(x,y,z),Q.setFromEuler(E.set(...r)),new V3(sx,sy,sz)),c,o)}
 box(x,y,z,w,h,d,c,o){return this.put(unit('box',()=>new THREE.BoxGeometry(1,1,1)),x,y,z,w,h,d,c,o)}
 ball(x,y,z,r,c,o={}){const k=o.n||14;return this.put(unit('ball'+k,()=>new THREE.SphereGeometry(1,k,Math.max(5,k*.6|0))),x,y,z,r*(o.sx||1),r*(o.sy||1),r*(o.sz||1),c,o)}
 cyl(x,y,z,r,h,c,o={}){const k=o.n||14,t=o.top??1;return this.put(unit('cyl'+k+'_'+t,()=>new THREE.CylinderGeometry(t,1,1,k)),x,y,z,r,h,r,c,o)}
 ring(x,y,z,r,t,c,o={}){const k=(t/r).toFixed(2);return this.put(unit('ring'+k+(o.n||28),()=>new THREE.TorusGeometry(1,+k,8,o.n||28)),x,y,z,r,r,r,c,o)}
 geo(key,f,x,y,z,s,c,o){return this.put(unit(key,f),x,y,z,...(Array.isArray(s)?s:[s,s,s]),c,o)}
 // 2点を結ぶ丸棒
 rod(a,b,r,c,o={}){const A=new V3(...a),B=new V3(...b),d=B.clone().sub(A),L=d.length(),m=new M4().compose(A.add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d.normalize()),new V3(r,L,r)),t=o.top??1,k=o.n||10;return this.raw(unit('cyl'+k+'_'+t,()=>new THREE.CylinderGeometry(t,1,1,k)),m,c,o)}
 tube(pts,r,c,o={}){const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new V3(...p)),false,'centripetal'),o.seg||pts.length*8,r,o.n||8).toNonIndexed(),s={p:g.attributes.position.array,n:g.attributes.normal.array};g.dispose();return this.raw(s,new M4,c,o)}
 // 先が細くなる管。拍動や信号が流れる向きの距離を頂点に持たせる
 vein(pts,r0,r1,c,{d0=0,gap=1,seg,n=8,e=0,g=.6}={}){const cv=new THREE.CatmullRomCurve3(pts.map(p=>new V3(...p)),false,'centripetal'),L=cv.getLength(),k=seg||Math.max(3,pts.length*4),F=cv.computeFrenetFrames(k,false),P=[],col2=new THREE.Color(c),v=new V3;for(let i=0;i<=k;i++){const u=i/k,p=cv.getPointAt(u),R=r0+(r1-r0)*u,row=[];for(let j=0;j<n;j++){const a=j/n*TAU;v.copy(F.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i],Math.sin(a));row.push([p.x+v.x*R,p.y+v.y*R,p.z+v.z*R,v.x,v.y,v.z,(d0+L*u)/gap])}P.push(row)}
  const q=a=>{this.pos.push(a[0],a[1],a[2]);this.nor.push(a[3],a[4],a[5]);this.col.push(col2.r,col2.g,col2.b);this.dat.push(e,PAT.flow,g,a[6])};for(let i=0;i<k;i++)for(let j=0;j<n;j++){const a=P[i][j],b=P[i][(j+1)%n],d=P[i+1][j],f=P[i+1][(j+1)%n];q(a);q(d);q(b);q(b);q(d);q(f)}return L}
 // 内側を向いた箱（部屋の壁・床・天井）
 room(x0,y0,z0,x1,y1,z1,{floor,ceil,back,side,pf='none',pc='none',pb='none',ps='none',gf=.3}){
  const P=(a,b,c,d,n,color,p,g)=>{if(!color)return;const s={p:[...a,...b,...c,...a,...c,...d],n:Array(6).fill(n).flat()};this.raw(s,new M4,color,{p,g})};
  P([x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0],[0,1,0],floor,pf,gf);P([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],[0,-1,0],ceil,pc,.05);
  P([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[0,0,1],back,pb,.1);P([x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[1,0,0],side,ps,.1);P([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[-1,0,0],side,ps,.1);return this;
 }
 build(){const g=new THREE.BufferGeometry;for(const [k,a,n] of [['position',this.pos,3],['normal',this.nor,3],['color',this.col,3],['dat',this.dat,4]])g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),n));return g}
}
// 1つの部屋の中で共有する光と空気
export const makeAir=()=>({uT:{value:0},uSh:{value:new THREE.Vector2},uLp:{value:new V3},uLc:{value:new THREE.Color(1,1,1)},uLr:{value:3},uAt:{value:new THREE.Color(.3,.3,.35)},uAb:{value:new THREE.Color(.12,.1,.1)},uFog:{value:new THREE.Color(0,0,0)},uFd:{value:0},uB0:{value:new V3},uB1:{value:new V3},uQ:{value:1},uE:{value:1},uC0:{value:new THREE.Color},uC1:{value:new THREE.Color},uAo:{value:1},uOpen:{value:1},uDir:{value:new THREE.Color(0,0,0)},uDv:{value:new V3(-.4,.7,.6).normalize()},uCaus:{value:0},uFl:{value:1},uFlow:{value:0},uSwell:{value:0},uPulse:{value:1}});
const VERT=`attribute vec4 dat;uniform vec2 uSh;uniform float uClipZ;varying vec3 vL,vN,vC,vE,vO;varying vec4 vD;varying float vW;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;vO=position;vC=color;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
vC*=instanceColor;
#endif
#ifdef WARP
vec3 wv=p.xyz;WARP
#endif
vec4 w=modelMatrix*p;vN=normalize(mat3(modelMatrix)*n);vL=w.xyz;vL.xy-=uSh*w.z;vW=w.z;vE=cameraPosition-w.xyz;vD=dat;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const NOISE=`float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const FRAG=`uniform float uFlow,uPulse;uniform float uT,uLr,uFd,uQ,uE,uAo,uCaus,uFl,uCut,uGain;uniform vec3 uLp,uLc,uAt,uAb,uFog,uB0,uB1,uC0,uC1,uDir,uDv;varying vec3 vL,vN,vC,vE,vO;varying vec4 vD;varying float vW;
${NOISE}
float caus(vec2 p){float c=0.;for(int i=0;i<3;i++){float a=6.2832*uT+float(i)*2.1;vec2 q=p+vec2(cos(a),sin(a))*.35;q+=.45*sin(q.yx*2.1+a);c+=pow(1.-abs(sin(q.x*1.6)*cos(q.y*1.5+float(i))),6.);p=p*1.35+1.7;}return c*.6;}
void main(){
 if(uCut>.5&&vW>0.)discard; if(uCut<-.5&&vW<=0.)discard;
 vec3 N=normalize(vN),V=normalize(vE);if(dot(N,V)<0.)N=-N;vec3 an=abs(N);vec2 u=an.y>.6?vL.xz:an.x>.6?vL.zy:vL.xy;u/=uQ;vec3 c=vC;float gl=vD.z,k=vD.y,em=vD.x;
 if(k>.5&&k<1.5){vec2 q=an.y>.6?u.yx:u.yx;q*=vec2(1.,9.);float id=floor(q.y);q.x+=h1(vec3(id,1.,2.))*3.;float f=abs(fract(q.y)-.5),e=fwidth(q.y);c*=.72+.35*h1(vec3(id,floor(q.x*1.3),4.));c*=.88+.24*n3(vec3(q.x*3.,q.y*5.,id));c*=mix(.4,1.,smoothstep(.5,.5-max(.05,e),f));}
 else if(k<2.5&&k>1.5){vec2 q=u*4.,f=abs(fract(q)-.5),e=fwidth(q);c*=mod(floor(q.x)+floor(q.y),2.)<.5?1.:.42;c*=mix(.5,1.,smoothstep(.5,.5-max(.025,e.x),max(f.x,f.y)));gl+=.35;}
 else if(k<3.5&&k>2.5){vec2 q=u*vec2(5.,11.);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5),e=fwidth(q);float m=smoothstep(.5,.5-max(.05,e.x),f.x)*smoothstep(.5,.5-max(.09,e.y),f.y);c*=mix(.45,.72+.45*h1(vec3(floor(q),3.)),m);}
 else if(k<4.5&&k>3.5){vec2 q=u*7.;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;float d=abs(length(f*vec2(1.5,1.))-.3),s=smoothstep(.5,.5-fwidth(u.x*7.)*1.5,abs(fract(u.x*3.5)-.5)*2.-.5);c*=mix(1.,1.35,smoothstep(.09,.03,d))*(.92+.08*s);}
 else if(k<5.5&&k>4.5){float n=fbm(vL/uQ*4.);c*=.45+1.1*n;vec3 g=vec3(n3(vL/uQ*9.),n3(vL/uQ*9.+5.),n3(vL/uQ*9.+11.))-.5;N=normalize(N+g*.9);}
 else if(k<6.5&&k>5.5){vec2 q=u*vec2(3.,3.),f=abs(fract(q)-.5),e=fwidth(q);c*=.85+.2*h1(vec3(floor(q),1.));c*=mix(.35,1.,smoothstep(.5,.5-max(.02,e.x),max(f.x,f.y)));vec2 r=abs(f-.43);c*=1.+.6*smoothstep(.035,.02,length(r));gl+=.4;}
 else if(k<7.5&&k>6.5){c*=.55+.9*n3(vec3(u*22.,1.))*n3(vec3(u*5.,3.))+.2;}
 else if(k<8.5&&k>7.5){vec2 q=u*vec2(13.,16.),f=abs(fract(q)-.5);float on=step(.42,h1(vec3(floor(q),7.+vD.w)));em+=on*step(f.x,.3)*step(f.y,.32)*2.2*step(an.y,.6);c=mix(c,mix(mix(uC0,uC1,h1(vec3(floor(q),2.))),vec3(1.,.72,.38),step(.4,h1(vec3(floor(q),5.)))),on*step(f.x,.3)*step(f.y,.32)*step(an.y,.6));}
 vec3 L=uLp-vL;float d2=dot(L,L)/(uLr*uLr);L=normalize(L);float df=max(0.,dot(N,L)*.8+.2),att=1./(1.+d2*2.2);
 vec3 li=mix(uAb,uAt,N.y*.5+.5)+uLc*df*att*uFl+uDir*max(0.,dot(N,uDv));
 vec3 a0=(vL-uB0)/uQ,a1=(uB1-vL)/uQ;float ao=1.;ao*=mix(1.,.45+.55*smoothstep(0.,.32,a0.y),1.-smoothstep(.3,.9,N.y));ao*=mix(1.,.6+.4*smoothstep(0.,.25,a1.y),1.-smoothstep(.3,.9,-N.y));ao*=mix(1.,.55+.45*smoothstep(0.,.3,a0.x),1.-smoothstep(.3,.9,N.x));ao*=mix(1.,.55+.45*smoothstep(0.,.3,a1.x),1.-smoothstep(.3,.9,-N.x));ao*=mix(1.,.55+.45*smoothstep(0.,.3,a0.z),1.-smoothstep(.3,.9,N.z));li*=mix(1.,ao,uAo);
 vec3 H=normalize(L+V);float sp=pow(max(0.,dot(N,H)),mix(12.,90.,clamp(gl,0.,1.)))*gl;
 vec3 o=c*li+uLc*sp*att*uFl*1.4+pow(1.-max(0.,dot(N,V)),4.)*gl*uAt*.7;
 if(uCaus>0.)o+=uLc*caus(vL.xz/uQ*3.+vL.y/uQ*2.)*uCaus*max(0.,N.y)*.4;
 o=mix(o,c*uE*em*(vD.w>0.&&k<9.5?.55+.45*sin(uT*6.2832*4.+vD.w*37.):1.),clamp(em,0.,1.));
 if(k>9.5){float f=fract(vD.w-uFlow);o+=mix(c,uC1,.65)*(exp(-(1.-f)*7.)+exp(-f*30.))*uPulse;}
 o=mix(o,uFog,1.-exp(-max(0.,-vL.z)*uFd));gl_FragColor=vec4(o*uGain,1.);}`;
// 部屋の素材。ref=窓の番号（ステンシル）、cut: 0=窓の内側だけ、-1=壁より手前だけ（飛び出し用）
export function solidMaterial(air,{ref=0,cut=1,warp,side=THREE.FrontSide}={}){
 const m=new THREE.ShaderMaterial({vertexShader:VERT.replace(/WARP\n#endif/,()=>'WARP_CODE\n#endif'),fragmentShader:FRAG,uniforms:{...air,uCut:{value:cut},uGain:{value:1}},vertexColors:true,side});
 m.vertexShader=m.vertexShader.replace('#ifdef WARP','#if 1').replace('WARP_CODE',warp||'');if(warp){m.vertexShader='uniform float uT,uQ,uFlow,uSwell;\n'+m.vertexShader;m.vertexShader=m.vertexShader.replace('vec4 w=modelMatrix*p;','p.xyz=wv;vec4 w=modelMatrix*p;')}
 return stencil(m,ref);
}
export function stencil(m,ref){if(ref){m.stencilWrite=true;m.stencilFunc=THREE.EqualStencilFunc;m.stencilRef=ref;m.stencilZPass=m.stencilFail=m.stencilZFail=THREE.KeepStencilOp}return m}
