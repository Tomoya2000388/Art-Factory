// 壁の皮。めくれる向きに沿って細かく切った面を、円筒に巻き付けるように曲げる（紙と同じで、伸び縮みしない）
import {THREE,clamp,lerp,rng} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-10';
const COLS=3,ids=new WeakMap;
// 画素ごとの領域の番号。領域ごとにはがすとき・残すときに使う
export function idTexture(c){const b=c.b;if(ids.get(b)?.label===b.label)return ids.get(b).tex;ids.get(b)?.tex.dispose();const n=b.W*b.H,d=new Uint8Array(n*4);for(let i=0;i<n;i++){d[i*4]=b.label[i]&255;d[i*4+1]=b.label[i]>>8}const t=new THREE.DataTexture(d,b.W,b.H);t.minFilter=t.magFilter=THREE.NearestFilter;t.keep=true;t.needsUpdate=true;ids.set(b,{tex:t,label:b.label});return t}
const box=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
const half=(P,nx,ny,k)=>{const o=[],f=p=>p[0]*nx+p[1]*ny-k;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],s=f(a),t=f(b);if(s>=0)o.push(a);if(s*t<0){const u=s/(s-t);o.push([lerp(a[0],b[0],u),lerp(a[1],b[1],u)])}}return o};
// はがす単位に分ける
export function panels(c,s){
 const w=c.wall,out=[],R=rng(s.seed+11),wins=c.regions.filter(r=>r.on!==false&&(r.type==='window'||r.type==='door')),add=(P,o={})=>{if(P.length>2)out.push({P,reg:0,...o})};
 const mode=s.unit;
 if(mode==='whole')add(box(w.x0,w.y0,w.x1,w.y1));
 else if(mode==='half'){add(box(w.x0,w.y0,w.cx,w.y1),{dir:[-1,0]});add(box(w.cx,w.y0,w.x1,w.y1),{dir:[1,0]})}
 else if(mode==='region')c.regions.forEach((r,i)=>{if(r.on!==false&&!['window','door'].includes(r.type))add(box(r.x0,r.y0,r.x1,r.y1),{reg:i+1})});
 else if(mode==='floor')(c.floors||[]).forEach((f,i,a)=>add(box(w.x0,i?f.y0:w.y0,w.x1,i===a.length-1?w.y1:f.y1)));
 else if(mode==='vstrip'||mode==='hstrip'){const v=mode==='vstrip',n=s.count,L=v?w.w:w.h,cut=[0];for(let i=1;i<n;i++)cut.push((i+(R()-.5)*s.uneven)/n);cut.push(1);
  // 帯の切れ目は、窓や柱の縁にそろえる
  if(s.snap){const e=c.regions.filter(r=>r.on!==false&&r.type!=='wall').flatMap(r=>v?[r.x0,r.x1]:[r.y0,r.y1]).map(x=>(x-(v?w.x0:w.y0))/L);for(let i=1;i<n;i++){const b=e.reduce((m,x)=>Math.abs(x-cut[i])<Math.abs(m-cut[i])?x:m,9);if(Math.abs(b-cut[i])<.45/n&&b>cut[i-1]+.15/n)cut[i]=b}}
  for(let i=0;i<n;i++)add(v?box(w.x0+cut[i]*L,w.y0,w.x0+cut[i+1]*L,w.y1):box(w.x0,w.y0+cut[i]*L,w.x1,w.y0+cut[i+1]*L))}
 else if(mode==='scrap'){let L=[box(w.x0,w.y0,w.x1,w.y1)];const big=P=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}return Math.abs(a)};while(L.length<s.count*3){L.sort((a,b)=>big(b)-big(a));const P=L.shift(),m=P.reduce((a,p)=>[a[0]+p[0]/P.length,a[1]+p[1]/P.length],[0,0]),xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),wide=Math.max(...xs)-Math.min(...xs)>Math.max(...ys)-Math.min(...ys),a=(wide?0:Math.PI/2)+(R()-.5)*1.1,nx=Math.cos(a),ny=Math.sin(a),k=m[0]*nx+m[1]*ny+(R()-.5)*.2*Math.sqrt(big(P));const A=half(P,nx,ny,k),B=half(P,-nx,-ny,-k);if(A.length>2&&A.length<6&&B.length>2&&B.length<6)L.push(A,B);else L.push(P)&&(s.count=Math.min(s.count,L.length/3))}for(const P of L)if(P.length<5||true)add(P)}
 else for(const b of c.bays){const v=wins.find(r=>r.cx>b.x0&&r.cx<b.x1&&r.cy>b.y0&&r.cy<b.y1);if(mode==='bay'||!v){add(box(b.x0,b.y0,b.x1,b.y1));continue}
  // 窓の四辺から外へ開く4枚
  const x=v.cx,y=v.cy,k=Math.min(v.w,v.h)*.5,tall=v.h>v.w,p=tall?[x,v.y0+k]:[v.x0+k,y],q=tall?[x,v.y1-k]:[v.x1-k,y],bl=[b.x0,b.y0],br=[b.x1,b.y0],tr=[b.x1,b.y1],tl=[b.x0,b.y1];
  for(const [P,dir] of tall?[[[p,br,tr,q],[1,0]],[[q,tr,tl],[0,1]],[[q,tl,bl,p],[-1,0]],[[p,bl,br],[0,-1]]]:[[[q,br,tr],[1,0]],[[q,tr,tl,p],[0,1]],[[p,tl,bl],[-1,0]],[[p,bl,br,q],[0,-1]]])add(P,{dir})}
 // 進む向きと、はがれ始める位置
 const A=s.angle*Math.PI/180,at=c.b,wall=(x,y)=>{const i=Math.floor(x/c.U+at.W/2),j=Math.floor(at.H/2-y/c.U);if(i<0||j<0||i>=at.W||j>=at.H)return false;const l=at.label[j*at.W+i];if(!l)return false;const r=c.regions[l-1];return s.windows==='with'||!r||r.on===false||!(r.type==='window'||r.type==='door')};
 for(const p of out){const xs=p.P.map(v=>v[0]),ys=p.P.map(v=>v[1]);p.x0=Math.min(...xs);p.x1=Math.max(...xs);p.y0=Math.min(...ys);p.y1=Math.max(...ys);p.cx=(p.x0+p.x1)/2;p.cy=(p.y0+p.y1)/2;p.r=[R(),R(),R(),R()];
  let d=p.dir;if(!d||s.from!=='auto'){const f=s.from==='auto'?'corner':s.from;d=f==='top'?[0,-1]:f==='bottom'?[0,1]:f==='left'?[1,0]:f==='right'?[-1,0]:f==='angle'?[Math.cos(A),Math.sin(A)]:f==='random'?[Math.cos(p.r[0]*6.283),Math.sin(p.r[0]*6.283)]:f==='point'?[p.cx-lerp(w.x0,w.x1,s.px)+1e-3,p.cy-lerp(w.y0,w.y1,s.py)]:[p.r[1]<.5?.8:-.8,-.6]}
  const l=Math.hypot(...d);d=p.d=[d[0]/l,d[1]/l];let a=1e9,b=-1e9;const inP=(x,y)=>{let c0=false;for(let i=0,j=p.P.length-1;i<p.P.length;j=i++){const u=p.P[i],v=p.P[j];if((u[1]>y)!==(v[1]>y)&&x<(v[0]-u[0])*(y-u[1])/(v[1]-u[1])+u[0])c0=!c0}return c0};
  for(let j=0;j<=40;j++)for(let i=0;i<=40;i++){const x=lerp(p.x0,p.x1,(i+.02)/40.04),y=lerp(p.y0,p.y1,(j+.02)/40.04);if(!wall(x,y)||!inP(x,y))continue;const k=x*d[0]+y*d[1];if(k<a)a=k;if(k>b)b=k}
  if(a>b){p.empty=true;continue}const m=(b-a)*.03;p.a=a-m;p.L=b-a+m*2}
 const L=out.filter(p=>!p.empty);L.forEach((p,i)=>p.id=i);return L;
}
export function createSkin(c,s,list,{layers,maps,mask,idTex}){
 const P=[],I=[],E=[],step=c.wall.h/(c.thumb?26:64);
 for(const p of list){const [dx,dy]=p.d,ks=p.P.map(v=>v[0]*dx+v[1]*dy),cs=p.P.map(v=>-v[0]*dy+v[1]*dx),k0=Math.min(...ks),k1=Math.max(...ks),c0=Math.min(...cs),c1=Math.max(...cs),n=Math.min(260,Math.max(4,Math.ceil((k1-k0)/step))),m=Math.min(40,Math.max(1,Math.ceil((c1-c0)/step/5)));
  const ed=[];for(let i=0;i<4;i++){if(p.P.length>4&&i===3){ed.push(null);continue}const a=p.P[i%p.P.length],b=p.P[(i+1)%p.P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;let nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;if((p.cx-a[0])*nx+(p.cy-a[1])*ny<0){nx=-nx;ny=-ny}ed.push([nx,ny,-(a[0]*nx+a[1]*ny)])}
  for(let i=0;i<n;i++){let Q=half(p.P,dx,dy,lerp(k0,k1,i/n));Q=half(Q,-dx,-dy,-lerp(k0,k1,(i+1)/n));if(Q.length<3)continue;for(let j=0;j<m;j++){let q=m>1?half(half(Q,-dy,dx,lerp(c0,c1,j/m)),dy,-dx,-lerp(c0,c1,(j+1)/m)):Q;for(let t=1;t<q.length-1;t++)for(const v of [q[0],q[t],q[t+1]]){P.push(v[0],v[1],0);I.push(p.id);for(const e of ed)E.push(e?v[0]*e[0]+v[1]*e[1]+e[2]:99)}}}}
 // 面の向きを手前にそろえる
 for(let i=0;i<P.length;i+=9)if((P[i+3]-P[i])*(P[i+7]-P[i+1])-(P[i+4]-P[i+1])*(P[i+6]-P[i])<0)for(let k=0;k<3;k++){[P[i+3+k],P[i+6+k]]=[P[i+6+k],P[i+3+k]];if(true){}}
 for(let v=0;v<P.length/3;v++){const p=list[I[v]];let i=0;for(let e=0;e<4;e++){const a=p.P[e%p.P.length];if(p.P.length>4&&e===3){E[v*4+e]=99;continue}const b=p.P[(e+1)%p.P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;E[v*4+e]=Math.abs((b[0]-a[0])*(P[v*3+1]-a[1])-(b[1]-a[1])*(P[v*3]-a[0]))/l}}
 const g0=(shells)=>{const g=new THREE.InstancedBufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(P.length).map((_,i)=>i%3===2?1:0),3));g.setAttribute('aP',new THREE.BufferAttribute(new Float32Array(I),1));g.setAttribute('aE',new THREE.BufferAttribute(new Float32Array(E),4));g.setAttribute('aS',new THREE.InstancedBufferAttribute(Float32Array.from({length:shells},(_,i)=>shells>1?1-i/(shells-1):1),1));g.instanceCount=shells;c.uv(g);return g};
 const n=list.length,U={mask:{value:mask},idt:{value:idTex},cw:{value:c.w},rad:{value:1},ang:{value:2.5},roll:{value:0},thick:{value:.05},flut:{value:0},tm:{value:0},tear:{value:0},skew:{value:0},bc:{value:new THREE.Color},bk:{value:0},film:{value:null},rep:{value:new THREE.Vector4(1,1,0,0)},seam:{value:0},lc:{value:new THREE.Color},withWin:{value:s.windows==='with'?1:0},keepT:{value:null},ec:{value:new THREE.Color},fallK:{value:0}};
 const keep=new THREE.DataTexture(new Uint8Array(256*4*Math.ceil((c.regions.length+1)/256)),256,Math.ceil((c.regions.length+1)/256));keep.keep=false;U.keepT.value=keep;
 const VH=`attribute float aP,aS;attribute vec4 aE;uniform highp sampler2D pan;uniform float rad,ang,roll,thick,flut,tm,skew,zL,still,fallK;varying vec4 vE;varying vec2 vR;varying float vS,vU,vReg,vSd;
vec4 pt(int k){return texelFetch(pan,ivec2(int(aP+.5)*${COLS}+k,0),0);}
vec3 bend(vec2 p,vec4 a,vec4 b,vec4 q){float s=dot(p,a.xy)-a.z,cr=dot(p,vec2(-a.y,a.x));float F=b.x;if(F<=0.||still>.5)return vec3(p,0.);
 F+=skew*b.y*.12*sin(cr*1.7/max(1.,b.y*.2)+q.z*9.)*min(1.,F/b.y*3.)*(1.-smoothstep(.9,1.,F/b.y));float u=F-s;if(u<=0.)return vec3(p,0.);
 float al,z;if(roll>.5){float g=thick*1.6,R=sqrt(rad*rad+g*max(F,0.)/3.14159),x=u/R,ro=max(R-g*x/6.28318,rad*.35);al=-ro*sin(x);z=R-ro*cos(x);}
 else{float A=ang,h=min(u/rad,A),t=max(0.,u-rad*A);al=-rad*sin(h)-t*cos(A);z=rad*(1.-cos(h))+t*sin(A);}
 vec3 r=vec3(p+a.xy*(u+al),z);float lift=smoothstep(0.,2.5,u);r.z+=flut*lift*(sin(cr*1.9+tm+q.z*20.)*.28+sin(u*1.3-tm*2.+q.z*7.)*.22);r.xy+=a.xy*flut*lift*.12*sin(u*1.1-tm*2.);
 float T=b.z;if(T>0.){vec3 o=vec3(q.xy,rad);r-=o;float k=T*(1.+q.z)*1.4,cs=cos(k),sn=sin(k);r.yz=mat2(cs,sn,-sn,cs)*r.yz;float k2=T*(q.w-.5)*2.4;cs=cos(k2);sn=sin(k2);r.xy=mat2(cs,sn,-sn,cs)*r.xy;r+=o;r.y+=(fallK>0.?-1.:.45)*T*T*13.+T*sin(T*7.+q.z*6.)*.4;r.x+=(q.w-.5)*T*5.+sin(T*6.+q.w*9.)*.7*T;r.z+=T*3.;}
 return r;}\n`;
 const VB=`vec4 A=pt(0),B=pt(1),Q=pt(2);const float ee=.02;vec2 pp=position.xy;vec3 X0=bend(pp,A,B,Q),Xa=bend(pp+A.xy*ee,A,B,Q)-bend(pp-A.xy*ee,A,B,Q),Xb=bend(pp+vec2(-A.y,A.x)*ee,A,B,Q)-bend(pp-vec2(-A.y,A.x)*ee,A,B,Q);vec3 nn=normalize(cross(Xa,Xb));`;
 const VE=`vec3 transformed=X0-nn*thick*(1.-aS)+vec3(0.,0.,zL);vE=aE;vR=pp;vS=aS;vU=still>.5||B.x<=0.?-9.:B.x-(dot(pp,A.xy)-A.z);vReg=B.w;vSd=Q.z;`;
 const FH=`uniform sampler2D mask,idt,keepT;uniform float cw,tear,withWin,still,topL;varying vec4 vE;varying vec2 vR;varying float vS,vU,vReg,vSd;
float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float torn(){float e=min(min(vE.x,vE.y),min(vE.z,vE.w)),n=vv(vR*2.3)*.55+vv(vR*7.)*.3+vv(vR*21.)*.15;return e-tear*n*n*1.6;}
void cutSkin(){vec2 m=vec2(vR.x/cw+.5,.5-vR.y/10.);vec4 k=texture2D(mask,m);if(k.r<.5)discard;if(withWin<.5&&k.g>.5)discard;vec4 id=texture2D(idt,m);float r=floor(id.r*255.+.5)+floor(id.g*255.+.5)*256.;if(vReg>.5&&abs(r-vReg)>.5)discard;
 bool st=texelFetch(keepT,ivec2(int(r)%256,int(r)/256),0).r>.5||(tear>0.&&torn()<0.);if(topL<.5&&!(tear>0.&&torn()<0.))st=false;if(still>.5?!st:st)discard;}\n`;
 const patch=(m,own,shadow)=>{m.onBeforeCompile=o=>{Object.assign(o.uniforms,U,own);o.vertexShader=VH+o.vertexShader.replace('#include <begin_vertex>',(shadow?VB:'')+VE);if(!shadow)o.vertexShader=o.vertexShader.replace('#include <beginnormal_vertex>',VB+'vec3 objectNormal=nn;');
  o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\nuniform float seam,bk;uniform vec3 bc,lc,ec;uniform sampler2D film;uniform vec4 rep;\n'+FH).replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\ncutSkin();bool front=vS>.99&&gl_FrontFacing,edge=vS<.99&&vS>.01;');
  if(!shadow)o.fragmentShader=o.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
if(!front){if(edge)diffuseColor.rgb=ec;else{vec3 b=bc;float n=vv(vR*3.)*.6+vv(vR*11.)*.4;
 if(bk>5.5)b=texture2D(film,(vR/vec2(cw,10.)+.5)*rep.xy+rep.zw).rgb;
 else if(bk>4.5){vec2 g=abs(fract(vR*3.2)-.5);b*=.35+.65*smoothstep(.07,.03,min(g.x,g.y));}
 else if(bk>3.5){float v=pow(1.-abs(2.*vv(vR*1.4+n)-1.),7.);b=mix(b*(.7+.5*n),b*vec3(.45,.12,.16),v);}
 else if(bk>2.5)b*=.75+.25*step(.5,fract((vR.x+vR.y)*1.6));
 else if(bk>1.5)b*=.8+.3*n;
 else if(bk>.5)b*=.62+.5*n-.25*smoothstep(.55,.8,vv(vR*1.1+4.));
 diffuseColor.rgb=b;}}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(!front)totalEmissiveRadiance*=0.;{float a=exp(-abs(vU)*14.)*step(.001,vU+.12);totalEmissiveRadiance+=lc*seam*(a*1.6+(edge?.9*step(0.,vU):0.));}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
if(!front&&bk>1.5&&bk<2.5)roughnessFactor=.28;`).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
if(!front&&!edge&&bk>1.5&&bk<2.5)metalnessFactor=1.;`)};m.customProgramCacheKey=()=>'skin'+(shadow?1:0);return m};
 const out=[];
 const shells=k=>Math.max(2,Math.min(c.thumb?4:10,Math.ceil(k/c.U/1.4)+1));
 for(let l=0;l<layers;l++){
  const tex=new THREE.DataTexture(new Float32Array(n*COLS*4),n*COLS,1,THREE.RGBAFormat,THREE.FloatType),mk=(still,ng)=>{const own={pan:{value:tex},zL:{value:0},still:{value:still},topL:{value:l?0:1}},m=l?new THREE.MeshStandardMaterial({map:maps[l].map,bumpMap:maps[l].bumpMap,bumpScale:3,roughness:.88}):c.wallMaterial();m.side=THREE.DoubleSide;patch(m,own);const o=new THREE.Mesh(ng,m);o.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),own,true);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;c.scene.add(o);return {mesh:o,own}};
  const a=mk(0,g0(shells(s.thickness*c.wall.h))),b=l?null:mk(1,g0(1));out.push({tex,a,b});
 }
 return {U,layers:out,keep(set){c.regions.forEach((r,i)=>{keep.image.data[(i+1)*4]=set.includes(r.id)?255:0});keep.needsUpdate=true},
  put(l,p,F,T){const d=out[l].tex.image.data,o=p.id*COLS*4,e=lerp(0,1,1);d.set([p.d[0],p.d[1],p.a,0,F,p.L,T,p.reg,p.cx+p.d[0]*p.L*.5,p.cy+p.d[1]*p.L*.5,p.r[2],p.r[3]],o)},
  flush(z){out.forEach((v,l)=>{v.tex.needsUpdate=true;v.a.own.zL.value=-l*z;if(v.b)v.b.own.zL.value=0})},
  dispose(){keep.dispose();out.forEach(v=>{v.tex.dispose();for(const m of [v.a,v.b])m?.mesh.customDepthMaterial.dispose()})}};
}
