// 建物の形（窓をあけた厚みのある壁）と、弾む変形
import {THREE} from './base/kit.js?v=20261231-14';
// 窓の辺に線をそろえた格子から、壁・窓の奥の面・側面を作る
export function buildingGeometry(c,{depth,reveal,inside}){
 const step=c.w/(c.thumb?110:300),lines=(a,b,extra)=>{const n=Math.round((b-a)/step),L=[];for(let i=0;i<=n;i++)L.push(a+(b-a)*i/n);for(const e of extra)if(e>a&&e<b)L.push(e);L.sort((p,q)=>p-q);const o=[L[0]];for(const v of L)if(v-o.at(-1)>step*.12)o.push(v);else if(extra.includes(v)&&!extra.includes(o.at(-1)))o[o.length-1]=v;return o};
 const w=c.wall,ox=[],oy=[];for(const p of c.shapes('outline'))for(const [x,y] of p){ox.push(x);oy.push(y)}
 const X=lines(w.x0,w.x1,[...c.windows.flatMap(q=>[q.x0,q.x1]),...ox]),Y=lines(w.y0,w.y1,[...c.windows.flatMap(q=>[q.y0,q.y1]),...oy]),nx=X.length-1,ny=Y.length-1,kind=new Uint8Array(nx*ny);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(inside((X[i]+X[i+1])/2,(Y[j]+Y[j+1])/2))kind[j*nx+i]=1;
 for(const q of c.windows){const a=X.findIndex((v,i)=>i<nx&&(v+X[i+1])/2>q.x0),b=Y.findIndex((v,i)=>i<ny&&(v+Y[i+1])/2>q.y0);if(a<0||b<0)continue;for(let j=b;j<ny&&(Y[j]+Y[j+1])/2<q.y1;j++)for(let i=a;i<nx&&(X[i]+X[i+1])/2<q.x1;i++)if(kind[j*nx+i])kind[j*nx+i]=2}
 const mk=()=>({P:[],N:[]}),F=mk(),S=mk(),O=mk(),quad=(o,a,b,d,e,n)=>{o.P.push(...a,...b,...d,...a,...d,...e);for(let i=0;i<6;i++)o.N.push(...n)},at=(i,j)=>i<0||j<0||i>=nx||j>=ny?0:kind[j*nx+i],zOf=k=>k===2?-reveal:k===1?0:-depth;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=at(i,j);if(!k)continue;const x0=X[i],x1=X[i+1],y0=Y[j],y1=Y[j+1],z=zOf(k);quad(F,[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[0,0,1]);
  for(const [di,dj,a,b,n] of [[1,0,[x1,y0],[x1,y1],[1,0,0]],[-1,0,[x0,y1],[x0,y0],[-1,0,0]],[0,1,[x1,y1],[x0,y1],[0,1,0]],[0,-1,[x0,y0],[x1,y0],[0,-1,0]]]){const nb=at(i+di,j+dj),zz=zOf(nb);if(zz<z-1e-6){const m=Math.max(1,Math.round((z-zz)/.35));for(let t=0;t<m;t++){const p=z+(zz-z)*t/m,q=z+(zz-z)*(t+1)/m;quad(nb?S:O,[...a,p],[...a,q],[...b,q],[...b,p],n)}}}}
 const geo=o=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(o.P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(o.N),3));c.uv(g);return g};// 裏側にも同じ壁を付ける。ねじれて裏返ったときに見える
 const B=mk();for(let i=0;i<F.P.length;i+=9){for(const k of [0,6,3])B.P.push(F.P[i+k],F.P[i+k+1],-depth-F.P[i+k+2]);for(let k=0;k<3;k++)B.N.push(0,0,-1)}
 // 建物の側面には、正面の絵柄を折り返して貼る
 const og=geo(O),u=og.attributes.uv,q=og.attributes.position,m=og.attributes.normal;for(let i=0;i<u.count;i++)u.setXY(i,(q.getX(i)+m.getX(i)*q.getZ(i))/c.w+.5,(q.getY(i)+m.getY(i)*q.getZ(i))/10+.5);
 return [geo(F),geo(S),geo(B),og];
}
// 変形。sig(遅れ) は合図の曲線（拍・音・伸びて戻る動き）を読む
export const DEFORM=`uniform sampler2D sigT,eqT;uniform float P,amt,lag,uTwist,uSquash,uSway,uWave,uRip,uPuff,uEq,uMelt,uShake,uDur;uniform vec4 box;uniform float rowY[12],colX[24];uniform vec4 pt[8];uniform vec3 pv[8];uniform int nPt;uniform float ripS;varying float vStr;varying vec3 vRest;
vec4 sig(float l){return texture2D(sigT,vec2(P-l*lag/uDur,.5));}
float hs(float n){return fract(sin(n*127.1)*43758.5);}float nz(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(i),hs(i+1.),f);}
vec3 rowOf(float y){for(int i=0;i<11;i++)if(y<rowY[i+1]||i==10)return vec3(rowY[i],rowY[i+1],float(i));return vec3(0.);}vec3 colOf(float x){for(int i=0;i<23;i++)if(x<colX[i+1]||i==22)return vec3(colX[i],colX[i+1],float(i));return vec3(0.);}
vec3 D(vec3 p){float W=box.z,H=box.w,u=(p.x-box.x)/W*2.,v=(p.y-box.y)/H;vec3 q=p;vec4 s=sig((abs(u)*.5+v*.5)*.5);
 if(uEq>0.){float e=texture2D(eqT,vec2(u*.5+.5,P)).r;q.y=box.y+(q.y-box.y)*(1.+e*uEq*.75);q.z+=e*uEq*H*.12*v;}
 if(uSquash!=0.){float a=s.x*uSquash*.42,k=1.+a;q.y=box.y+(q.y-box.y)*k;q.x=box.x+(q.x-box.x)*(1.-a*.18);float bul=-a*sin(3.14159*clamp(v,0.,1.));q.z+=bul*H*.5;q.x+=bul*u*H*.22;}
 if(uSway!=0.){vec4 t=sig(v*.55);float a=t.y*uSway*v*(.45+.55*v);q.x+=a*H*.42;q.y-=a*a*H*.1;q.z+=a*H*.1*sin(u*3.);}
 if(uWave!=0.){float f=6.28318*(P*max(1.,floor(uDur/2.5+.5))-u*.85);q.z+=sin(f)*uWave*H*.24*(.35+.65*abs(s.z));q.y+=sin(f+.9)*uWave*H*.07*v;q.x+=cos(f)*uWave*H*.06;}
 if(uPuff!=0.){vec3 A=colOf(p.x),B=rowOf(p.y);vec2 c=clamp(vec2((p.x-A.x)/(A.y-A.x),(p.y-B.x)/(B.y-B.x)),0.,1.);float d=pow(max(0.,16.*c.x*(1.-c.x)*c.y*(1.-c.y)),.55);float id=A.z+B.z*3.;float a=sig(hs(id)*.9).z;q.z+=d*a*uPuff*H*.3;}
 if(uMelt!=0.){float a=max(0.,sig(0.).z)*uMelt,n=nz(u*7.+3.)*.65+nz(u*19.)*.35;q.y-=a*H*(.12+.75*n*n)*(.25+.75*v)*smoothstep(-.1,1.,v);q.z+=a*H*.22*n*(1.-v)*smoothstep(0.,.3,1.-v);q.x+=a*H*.06*sin(u*9.+v*4.)*(1.-v);}
 if(uShake!=0.){float fl=rowOf(p.y).z*.31;vec4 t=sig(fl*.5);float w=6.28318*P*max(1.,floor(uDur*4.+.5));q.x+=t.w*uShake*H*(.09*sin(w+fl*7.)+.05*sin(w*2.+fl*13.));q.y+=t.w*uShake*H*.03*sin(w*2.+u*4.);q.z+=t.w*uShake*H*.08*sin(w+fl*19.);}
 for(int i=0;i<8;i++){if(i>=nPt)break;float r=length((p.xy-pt[i].xy)/pt[i].z);float g=exp(-r*r*1.6);q+=pv[i]*g*H;if(uRip>0.){float a=pt[i].w,x=length(p.xy-pt[i].xy)/H-a*1.7,e=exp(-x*x*16.)*exp(-a*1.5)*step(0.,a);q.z+=cos(x*13.)*e*uRip*H*.62*ripS;q.xy+=normalize(p.xy-pt[i].xy+1e-4)*sin(x*13.)*e*uRip*H*.07;}}
 if(uTwist!=0.){float a=s.z*uTwist*1.5708*sin(u*1.5708*uTurnN);vec2 k=vec2(q.y-box.y-H*.5,q.z);float cs=cos(a),sn=sin(a),pin=1.-.22*abs(sin(a));q.yz=vec2(k.x*cs-k.y*sn,k.x*sn+k.y*cs)*pin+vec2(box.y+H*.5,0.);}
 return mix(p,q,amt);}
`;
export function elasticMaterial(mt,U,depth){
 mt.onBeforeCompile=o=>{Object.assign(o.uniforms,U);o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nuniform float uTurnN;\n'+DEFORM);
  if(depth)o.vertexShader=o.vertexShader.replace('#include <begin_vertex>','vec3 transformed=D(position);');
  else{o.vertexShader=o.vertexShader.replace('#include <beginnormal_vertex>',`vRest=position;const float ee=.04;vec3 q0=D(position),jx=(D(position+vec3(ee,0,0))-q0)/ee,jy=(D(position+vec3(0,ee,0))-q0)/ee,jz=vec3(0,0,1);
 {vec3 n=normalize(cross(jx,jy));jz=n;}vec3 objectNormal=normalize(normal.x*cross(jy,jz)+normal.y*cross(jz,jx)+normal.z*cross(jx,jy));vStr=max(abs(length(jx)-1.),abs(length(jy)-1.));`).replace('#include <begin_vertex>','vec3 transformed=q0;');
   o.fragmentShader=o.fragmentShader.replace('#include <common>',`#include <common>
varying float vStr;varying vec3 vRest;uniform float stress,mesh,gridN;uniform vec3 k0,k1;uniform vec4 box;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float a=clamp(abs(vStr)*1.6,0.,1.);totalEmissiveRadiance+=mix(k0,k1,a)*stress*a*1.8;if(mesh>0.){vec2 g=(vRest.xy-box.xy)/box.w*gridN,fw=fwidth(g),l=abs(fract(g-.5)-.5)/max(fw,1e-5);if(fw.x<2e-4)l.x=9.;if(fw.y<2e-4)l.y=9.;float m=smoothstep(1.4,.3,min(l.x,l.y));diffuseColor.rgb*=1.-m*.5*min(1.,mesh);totalEmissiveRadiance+=mix(k0,k1,a)*m*mesh*1.5;}}`)}};
 mt.customProgramCacheKey=()=>'elastic'+(depth?1:0);return mt;
}
