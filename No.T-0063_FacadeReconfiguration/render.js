// 部材を1つの形にまとめ、部材ごとの位置をテクスチャで渡して動かす
import {THREE} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-11';
const COLS=6,TW=COLS*64,masks=new WeakMap;
// 建物の範囲（R）・窓（G）・柱（B）の画素。元画像と同じ細かさで切り抜くために使う
export function maskTexture(c){
 const b=c.b;if(masks.get(b)?.regions===c.regions)return masks.get(b).tex;masks.get(b)?.tex.dispose();const n=b.W*b.H,d=new Uint8Array(n*4),L=b.label,kind=[0,...c.regions.map(r=>r.on===false?0:r.type==='window'||r.type==='door'?1:r.type==='column'?2:0)];
 for(let i=0;i<n;i++){const v=L[i];if(v){d[i*4]=255;const k=kind[v];if(k===1)d[i*4+1]=255;if(k===2)d[i*4+2]=255}d[i*4+3]=255}
 const t=new THREE.DataTexture(d,b.W,b.H);t.minFilter=t.magFilter=THREE.LinearFilter;t.keep=true;t.needsUpdate=true;masks.set(b,{tex:t,regions:c.regions});return t;
}
export function createParts(c,S,sideColor){
 const n=S.segs.length,rows=Math.ceil(n/64),mk=()=>{const t=new THREE.DataTexture(new Float32Array(TW*rows*4),TW,rows,THREE.RGBAFormat,THREE.FloatType);t.keep=false;return t},tex=[mk(),mk()];
 const g=new THREE.BufferGeometry(),G=S.geometry,at=(k,a,s)=>g.setAttribute(k,new THREE.BufferAttribute(a,s));at('position',G.P,3);at('normal',G.N,3);at('aSeg',G.I,1);at('aKind',G.K,1);at('uv',new Float32Array(G.I.length*2),2);
 const U={mask:{value:maskTexture(c)},cw:{value:c.w},line:{value:0},lineW:{value:.03},lc:{value:new THREE.Color},side:{value:new THREE.Color(sideColor)},tint:{value:0}};
 const head=`attribute float aSeg,aKind;uniform highp sampler2D parts;uniform float cw;varying vec3 vR;varying vec4 vF,vE,vG;varying float vK,vO;
vec4 pt(int k){int i=int(aSeg+.5);return texelFetch(parts,ivec2((i%64)*${COLS}+k,i/64),0);}\n`;
 const body=`vec4 m0=pt(0),m1=pt(1),m2=pt(2),q3=pt(3),q4=pt(4),q5=pt(5);`;
 const make=(tx,shadow)=>{
  const m=shadow?new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}):c.wallMaterial({side:THREE.DoubleSide});
  m.onBeforeCompile=o=>{Object.assign(o.uniforms,U,{parts:{value:tx}});
   o.vertexShader=head+o.vertexShader.replace('#include <begin_vertex>',`${shadow?body:''}vec4 lp=vec4(position,1.);vec3 transformed=vec3(dot(m0,lp),dot(m1,lp),dot(m2,lp));
vR=position;vK=aKind;vF=q3;float fx=(position.x-q3.x)/max(q3.y,1e-5);vE=vec4(fx*q3.z,(1.-fx)*q3.z,(position.y-q4.x)*q4.z,(q4.y-position.y)*q4.z);vG=vec4(q5.x,q5.y,q5.z,q4.w);vO=q5.w;
if(aKind>.5&&aKind<1.5){vR.x+=normal.x*position.z;vR.y+=normal.y*position.z;}`);
   if(!shadow)o.vertexShader=o.vertexShader.replace('#include <beginnormal_vertex>',`${body}vec3 c0=vec3(m0.x,m1.x,m2.x),c1=vec3(m0.y,m1.y,m2.y),c2=vec3(m0.z,m1.z,m2.z);vec3 objectNormal=normalize(c0*normal.x/max(dot(c0,c0),1e-6)+c1*normal.y/max(dot(c1,c1),1e-6)+c2*normal.z/max(dot(c2,c2),1e-6)+vec3(0.,0.,1e-6));`);
   const cut=`uniform sampler2D mask;uniform float cw,line,lineW,tint;uniform vec3 lc,side;varying vec3 vR;varying vec4 vF,vE,vG;varying float vK,vO;
void cutPart(){vec4 k=texture2D(mask,vec2(vR.x/cw+.5,.5-vR.y/10.));if(vF.z<1e-4)discard;if(vK>.5&&vK<1.5)return;if(vO>.5&&k.r<.5)discard;if(vK<.5&&k.g>.5)discard;if(vK>2.5&&vK<3.5&&k.b<.5)discard;}\n`;
   o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\n'+cut).replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\ncutPart();');
   if(!shadow)o.fragmentShader=o.fragmentShader.replace('#include <uv_pars_fragment>',`#include <uv_pars_fragment>
vec2 gUv;
#define vMapUv gUv
#define vBumpMapUv gUv
#define vEmissiveMapUv gUv`).replace('cutPart();',`cutPart();
{float x=vR.x;if(vG.w>.5&&(vK<.5||vK>3.5)){float w=max(vF.y,1e-4),l=vF.w>0.?vE.x:vE.y;l=w-abs(mod(l,2.*w)-w);x=vF.w>0.?vF.x+l:vF.x+w-l;}gUv=vec2(x/cw+.5,vR.y/10.+.5);}`)
    .replace('#include <map_fragment>',`#include <map_fragment>
bool isSide=vK>.5&&vK<1.5;if(isSide)diffuseColor.rgb=mix(diffuseColor.rgb,side,.75);diffuseColor.rgb=mix(diffuseColor.rgb,lc,tint*vG.x*(vK<.5||isSide?1.:0.));`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(isSide)totalEmissiveRadiance*=0.;
{float e=min(vE.z,vE.w);if(vG.y>.5)e=min(e,vE.x);if(vG.z>.5)e=min(e,vE.y);if(isSide)e=9.;float a=(1.-smoothstep(lineW*.5,lineW,e))+exp(-e/(lineW*4.))*.22;totalEmissiveRadiance+=lc*a*vG.x*line*2.2;}`)};
  m.customProgramCacheKey=()=>'reconf'+(shadow?1:0);return m};
 const meshes=tex.map(t=>{const o=new THREE.Mesh(g,make(t,false));o.customDepthMaterial=make(t,true);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;c.scene.add(o);return o});meshes[1].visible=false;
 const M=new THREE.Matrix4,Q=new THREE.Euler;
 return {U,meshes,n,
  // k: 0=本体 1=反対側から回り込む写し。中心(X,Y,Z)で回し、部材の横の位置と幅を掛ける
  put(k,s,b,x,w,zs,glow,le,re,shift,cut){
   const D=tex[k].image.data,row=s.id>>6,o=(row*TW+(s.id&63)*COLS)*4,g=Math.max(1e-5,s.g1-s.g0),sx=w/g,cy=(s.y0+s.y1)/2;M.makeRotationFromEuler(Q.set(b.rx,b.ry,b.rz,'ZYX'));const e=M.elements;
   for(let r=0;r<3;r++){const a=e[r],p=e[4+r],q=e[8+r];D[o+r*4]=a*sx;D[o+r*4+1]=p*b.sy;D[o+r*4+2]=q;D[o+r*4+3]=a*(x-s.g0*sx)-p*cy*b.sy+q*(S.depth/2+zs)+(r===0?b.X+shift:r===1?b.Y:b.Z)}
   D.set([s.g0,g,w,s.anchor,s.y0,s.y1,b.sy,s.fill?1:0,glow,le?1:0,re?1:0,cut?1:0],o+12);
  },
  flush(ring){tex[0].needsUpdate=true;meshes[1].visible=ring;if(ring)tex[1].needsUpdate=true},
  dispose(){tex.forEach(t=>t.dispose());meshes.forEach(m=>m.customDepthMaterial.dispose())}};
}
// 建物の後ろ。階と柱の骨組み、または光
export function createBack(c,rows,cols){
 const pad=(a,n)=>{const o=a.slice(0,n);while(o.length<n)o.push(1e3);return o},U={mode:{value:0},k0:{value:new THREE.Color},k1:{value:new THREE.Color},rows:{value:pad(rows,16)},cols:{value:pad(cols,32)},box:{value:new THREE.Vector4(c.wall.cx,c.wall.cy,c.wall.w,c.wall.h)},p:{value:0},map:{value:null},pow:{value:1},rep:{value:new THREE.Vector4(1,1,0,0)},cw:{value:c.w}};
 const m=new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 v;void main(){vec4 q=modelMatrix*vec4(position,1.);v=q.xy;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:`varying vec2 v;uniform float mode,p,pow,cw;uniform vec3 k0,k1;uniform float rows[16],cols[32];uniform vec4 box,rep;uniform sampler2D map;
void main(){vec2 u=(v-box.xy)/box.zw;vec3 c=vec3(0.);
if(mode>2.5)c=texture2D(map,vec2(v.x/cw+.5,v.y/10.+.5)*rep.xy+rep.zw).rgb;
else if(mode>1.5){float a=9.,b=9.;for(int i=0;i<16;i++)a=min(a,abs(v.y-rows[i]));for(int i=0;i<32;i++)b=min(b,abs(v.x-cols[i]));float t=box.w*.012;float f=smoothstep(t,t*.6,a),g=smoothstep(t*.6,t*.3,b);c=mix(k1,k0,u.y+.5)*(f*1.2+g*.8+exp(-a/(t*4.))*.25+.03);}
else if(mode>.5)c=mix(k1,k0,smoothstep(-.5,.5,u.y))*(.35+.65*exp(-dot(u,u)*2.5));
gl_FragColor=vec4(c*pow,1.);}`}),o=new THREE.Mesh(new THREE.PlaneGeometry(c.w*4,60),m);o.frustumCulled=false;c.scene.add(o);return {U,mesh:o};
}
