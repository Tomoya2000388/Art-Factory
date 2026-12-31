// 石を1つの形にまとめ、石ごとの位置・向き・素材をテクスチャで渡して描く
import {THREE,rng} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-12';
import {layout,inset,polyArea} from './masonry.js?v=20261231-12';
const COLS=4,PER=64,TW=COLS*PER,cache=new Map;
// 素材。c=色 v=色むら r=粗さ m=金属 g=ざらつき e=発光 l=筋
export const MATS={stone:['石灰岩',{c:'#CFC3AE',v:.32,r:.9,m:0,g:.9,e:0,l:.15}],brick:['れんが',{c:'#A9492F',v:.55,r:.92,m:0,g:.7,e:0,l:0}],dark:['黒い石',{c:'#2C2F36',v:.35,r:.5,m:.1,g:.5,e:0,l:.2}],marble:['大理石',{c:'#ECEAE6',v:.1,r:.22,m:0,g:.1,e:0,l:1}],wood:['木',{c:'#8A5A34',v:.45,r:.75,m:0,g:.35,e:0,l:.8}],gold:['金',{c:'#E9B44C',v:.12,r:.26,m:1,g:.18,e:0,l:0}],steel:['鋼',{c:'#AEB8C4',v:.2,r:.32,m:1,g:.2,e:0,l:.1}],glass:['青いガラス',{c:'#2C7FB8',v:.4,r:.06,m:.35,g:0,e:.12,l:0}],lava:['溶岩',{c:'#241815',v:.3,r:.9,m:0,g:1,e:.9,l:0}],light:['光る石',{c:'#9FB6C8',v:.3,r:.6,m:0,g:.1,e:.42,l:0}],media:['読み込んだ映像',{c:'#FFFFFF',v:.06,r:.85,m:0,g:.25,e:0,l:0}]};
// 割り付けは重いので、同じ条件なら使い回す
export function plan(c,s){
 const b=c.b,gw=Math.round(Math.min(b.W,c.thumb?760:b.W/b.H>2.4?1900:1500)),k=gw/b.W,gh=Math.round(b.H*k),key=[gw,gh,s.rule,s.size,s.fit,s.ratio,s.rings,s.ringH,s.corner,s.drums,s.seed,s.rule==='mandala'?[s.px,s.py]:0,s.minStone].join('|');
 let m=cache.get(b);if(!m||m.regions!==c.regions){cache.clear();cache.set(b,m={regions:c.regions})}if(m[key])return m[key];
 const kinds=[0,...c.regions.map(r=>r.on===false?1:r.type==='window'||r.type==='door'?2:r.type==='column'?3:1)],kind=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)kind[y*gw+x]=kinds[b.label[Math.min(b.H-1,((y+.5)/k)|0)*b.W+Math.min(b.W-1,((x+.5)/k)|0)]];
 const px=L=>L.map(P=>P.map(([x,y])=>[x*k,y*k])),open=c.regions.filter(r=>r.on!==false&&(r.type==='window'||r.type==='door')),cols=c.regions.filter(r=>r.on!==false&&r.type==='column').map((r,i)=>({i,x0:r.px.x0*k,x1:r.px.x1*k,y0:r.px.y0*k,y1:r.px.y1*k})),w=b.wall,box={x0:w.x0*k,x1:w.x1*k,y0:w.y0*k,y1:w.y1*k};
 // 窓の間が狭い建物では、壁に2段は入る大きさまで石を小さくする
 let h=s.size*(box.y1-box.y0);if(s.fit&&open.length>1){const g=open.map(a=>Math.min(...open.map(b=>{if(a===b)return 1e9;const dx=Math.max(a.px.x0-b.px.x1,b.px.x0-a.px.x1),dy=Math.max(a.px.y0-b.px.y1,b.px.y0-a.px.y1),d=Math.max(dx,dy)*k;return d>1?d:1e9}))).sort((a,b)=>a-b),m=g[g.length>>1];if(m<1e8)h=Math.min(h,Math.max(h*.35,m/2.05))}
 const r=layout({gw,gh,kind,loops:open.map(r=>px(r.px.loops)),box,keys:[...new Set(open.flatMap(r=>[Math.round(r.px.y0*k),Math.round(r.px.y1*k)]))],columns:cols},{...s,size:Math.max(3.5,h)});r.size=Math.max(3.5,h)*10/gh;
 r.k=10/gh;r.gw=gw;r.gh=gh;const far=Math.max(1,...r.stones.map(v=>v.dist=r.near?r.near.D[Math.min(gh-1,v.y|0)*gw+Math.min(gw-1,v.x|0)]:v.y));for(const v of r.stones)v.far=v.dist/far;delete r.near;delete r.comp;
 const keysOf=Object.keys(m);if(keysOf.length>6)delete m[keysOf.find(q=>q!=='regions')];return m[key]=r;
}
export function createStones(c,s){
 const L=plan(c,s),{k,gw}=L,H=c.wall.h,Sz=L.size,joint=s.joint*Sz*.5,bev=s.bevel*Sz,D=s.deep*H,R=rng(s.seed+5),P=[],Nn=[],I=[],K=[],V2=(a)=>new THREE.Vector2(a[0],a[1]);
 const stones=L.stones.map((q,id)=>{
  const X=q.x*k-gw*k/2,Y=5-q.y*k,loc=q.poly.map(([x,y])=>[x*k-gw*k/2-X,5-y*k-Y]),A0=Math.abs(polyArea(loc)),fit=(p,d)=>{const r=inset(p,d),a=polyArea(r);return a*polyArea(p)>0&&Math.abs(a)>Math.abs(polyArea(p))*.3?r:p.map(([x,y])=>[x*.8,y*.8])},out=fit(loc,joint),top=bev>0?fit(out,Math.min(bev,Math.sqrt(A0)*.18)):out,zt=0,zb=bev>0?-Math.min(bev,D*.4)*.8:0,n=out.length,cw=polyArea(out)>0?1:-1,push=(a,nn,kd)=>{P.push(...a);Nn.push(...nn);I.push(id);K.push(kd)};
  for(const t of THREE.ShapeUtils.triangulateShape(top.map(V2),[])){const [a,b,d]=t.map(i=>top[i]),f=(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])>0;for(const v of f?[a,b,d]:[a,d,b])push([v[0],v[1],zt],[0,0,1],0)}
  for(let i=0;i<n;i++){const j=(i+1)%n,a=out[i],b=out[j],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l*cw,ny=-(b[0]-a[0])/l*cw,q4=(p,r,u,v,nn,kd)=>{const T=cw>0?[p,u,r,p,v,u]:[p,r,u,p,u,v];for(const t of T)push(t,nn,kd)};
   // p=上の始点 r=下の始点 u=下の終点 v=上の終点
   if(bev>0)q4([...top[i],zt],[...top[j],zt],[...b,zb],[...a,zb],[nx*.7,ny*.7,.714],1);q4([...a,zb],[...b,zb],[...b,-D],[...a,-D],[nx,ny,0],2)}
  return {id,X,Y,ring:q.ring,far:q.far,drum:q.drum,corner:q.corner,arch:q.arch,owner:q.owner,size:Math.sqrt(A0),r:[R(),R(),R(),R(),R()]}});
 const n=stones.length,rows=Math.max(1,Math.ceil(n/PER)),tex=new THREE.DataTexture(new Float32Array(TW*rows*4),TW,rows,THREE.RGBAFormat,THREE.FloatType),ctr=new Float32Array(I.length*2);I.forEach((v,i)=>{ctr[i*2]=stones[v].X;ctr[i*2+1]=stones[v].Y});
 const g=new THREE.BufferGeometry(),at=(k,a,z)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),z));at('position',P,3);at('normal',Nn,3);at('aId',I,1);at('aKind',K,1);at('aC',ctr,2);
 const v4=()=>({value:new THREE.Vector4}),U={parts:{value:tex},cw:{value:c.w},ca:{value:new THREE.Color},cb:{value:new THREE.Color},a1:v4(),a2:v4(),b1:v4(),b2:v4(),lc:{value:new THREE.Color},ld:{value:new THREE.Color},edge:{value:0},film:{value:null},rep:{value:new THREE.Vector4(1,1,0,0)},gs:{value:1/Sz},sec:{value:0}};
 const head=`attribute float aId,aKind;attribute vec2 aC;uniform highp sampler2D parts;varying vec2 vR;varying vec4 vQ;varying float vK;vec4 pt(int k){int i=int(aId+.5);return texelFetch(parts,ivec2((i%${PER})*${COLS}+k,i/${PER}),0);}\n`,body='vec4 m0=pt(0),m1=pt(1),m2=pt(2);';
 const mk=shadow=>{const m=shadow?new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}):new THREE.MeshStandardMaterial({roughness:.9});
  m.onBeforeCompile=o=>{Object.assign(o.uniforms,U);o.vertexShader=head+o.vertexShader.replace('#include <begin_vertex>',`${shadow?body:''}vec4 lp=vec4(position,1.);vec3 transformed=vec3(dot(m0,lp),dot(m1,lp),dot(m2,lp));vR=aC+position.xy+normal.xy*(-position.z)*step(1.5,aKind);vQ=pt(3);vK=aKind;`);
   if(shadow)return;o.vertexShader=o.vertexShader.replace('#include <beginnormal_vertex>',`${body}vec3 objectNormal=normalize(vec3(dot(m0.xyz,normal),dot(m1.xyz,normal),dot(m2.xyz,normal))+vec3(0.,0.,1e-6));`);
   o.fragmentShader=o.fragmentShader.replace('#include <common>',`#include <common>
uniform float cw,edge,gs,sec;uniform vec3 ca,cb,lc,ld;uniform vec4 a1,a2,b1,b2,rep;uniform sampler2D film;varying vec2 vR;varying vec4 vQ;varying float vK;
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*8.7)*.08;}
// a1: むら・ざらつき・筋・映像  a2: 粗さ・金属・発光
vec3 skin(vec3 col,vec4 p,vec2 q,float r,out float hgt,out float em){float n=fb(q*3.+r*37.),k=1.-p.x*r;float vein=pow(1.-abs(sin((q.x*1.1+q.y*.6+n*4.2+r*9.)*1.7)),6.)*p.z;vec3 c=col*k*(1.-p.y*.45*(n-.35))*(1.-vein*.5);if(p.w>.5)c*=texture2D(film,(vR/vec2(cw,10.)+.5)*rep.xy+rep.zw).rgb;hgt=n*p.y;em=pow(1.-abs(2.*fb(q*1.1+r*11.)-1.),9.)*1.5;return c;}
float gH,gE,gM;vec4 gP;`).replace('#include <map_fragment>',`#include <map_fragment>
{vec2 q=vR*gs;float ha,hb,ea,eb;vec3 A=skin(ca,a1,q,vQ.z,ha,ea),B=skin(cb,b1,q+5.,vQ.z,hb,eb);gM=vQ.y;diffuseColor.rgb=mix(A,B,gM);if(vK>1.5)diffuseColor.rgb*=.62;gH=mix(ha,hb,gM);gP=mix(a2,b2,gM);gE=mix(a2.w>.5?1.:ea,b2.w>.5?1.:eb,gM);}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gP.x+gH*.12,.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gP.y;')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dh=vec2(dFdx(gH),dFdy(gH))*.11/gs;vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2);normal=normalize(abs(dt)*normal-gr);}`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float pulse=.75+.25*sin(sec*1.6+vQ.z*30.);totalEmissiveRadiance+=mix(ld,lc,vQ.z)*gP.z*gE*pulse*1.5*(vK>1.5?.4:1.);float eg=vK>.5&&vK<1.5?1.:0.;totalEmissiveRadiance+=mix(lc,ld,vQ.z*.6)*(vQ.x*(eg*1.8+.16)+edge*eg*1.6);}`)};
  m.customProgramCacheKey=()=>'stone'+(shadow?1:0);return m};
 const mesh=new THREE.Mesh(g,mk(false));mesh.customDepthMaterial=mk(true);mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;c.scene.add(mesh);
 const M=new THREE.Matrix4,Q=new THREE.Quaternion,E=new THREE.Euler,Z=new THREE.Vector3,Sc=new THREE.Vector3;
 const look=(k,name,color)=>{const p=MATS[name][1];U['c'+k].value.set(color);const film=name==='media'&&U.film.value?1:0;U[k+'1'].value.set(p.v,p.g,p.l,film);U[k+'2'].value.set(p.r,p.m,p.e,name==='light'||name==='glass'?1:0)};
 return {stones,U,size:Sz,look,mesh,put(q,x,y,z,rx,ry,rz,sc,glow,mix){const T=tex.image.data,o=((q.id/PER|0)*TW+(q.id%PER)*COLS)*4;M.compose(Z.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),Sc.set(sc,sc,sc));const e=M.elements;for(let r=0;r<3;r++){T[o+r*4]=e[r];T[o+r*4+1]=e[4+r];T[o+r*4+2]=e[8+r];T[o+r*4+3]=e[12+r]}T[o+12]=glow;T[o+13]=mix;T[o+14]=q.r[0];T[o+15]=q.ring},flush(){tex.needsUpdate=true},dispose(){tex.dispose();mesh.customDepthMaterial.dispose()}};
}
