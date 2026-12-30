// 拍で光る洋館の3D。house.js から、部品ごとの光の色と時刻を受け取って1枚描く。絵はその2つだけで決まる
import * as THREE from '../No.0000_Home/support/vendor/three.r170.module.min.js';
import {mansionModel} from '../No.0000_Home/studio/mansion-model.js?v=20261231-11';
import {MANSION as M} from '../No.0000_Home/studio/mansion.js?v=20261231-11';
const U=255,COUNT=30,near=(a,b)=>Math.abs(a-b)<.012;
/* 部品の番号：0 壁 ／ 1 飾り ／ 2〜5 左右の窓（端から中央へ） ／ 6 中央の窓 ／ 7 円飾り ／ 8 屋根の三角 ／ 9 壁の帯 ／ 10〜 柱 */
export const ID={wall:0,trim:1,win:2,centre:6,medal:7,roof:8,band:9,pil:10};
export function make(pil,col){
 const canvas=document.createElement('canvas'),r=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'}),gl=r.getContext();
 if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')){r.dispose();throw Error('この環境では3Dを描けません')}
 let broken=false;r.debug.onShaderError=(g,p,v,f)=>{broken=true;console.warn(g.getProgramInfoLog(p),g.getShaderInfoLog(f))};
 r.setClearColor(0,1);r.outputColorSpace=THREE.LinearSRGBColorSpace;
 // 部品に番号を付けて、1つの形にまとめる
 const pos=[],nor=[],id=[],size=new THREE.Vector3,mid=new THREE.Vector3;
 mansionModel(THREE,{wall:'#010000',trim:'#020000',glass:'#030000',roof:'#040000'}).traverse(o=>{
  if(!o.isMesh)return;o.updateMatrix();const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry;q.applyMatrix4(o.matrix);q.computeBoundingBox();q.boundingBox.getSize(size);q.boundingBox.getCenter(mid);
  const kind=o.material.color.getHexString(),x=mid.x*U+1920;let n=kind==='010000'?ID.wall:ID.trim;
  if(kind==='030000'){const s=M.windows.reduce((a,b)=>Math.abs(b.x+b.w/2-x)<Math.abs(a.x+a.w/2-x)?b:a);n=s.x>1400&&s.x<2440?ID.centre:ID.win+Math.min(3,col(s.x))}
  else if(kind==='020000'){
   const p=pil.findIndex(v=>near(v/U,x/U));
   if(p>=0&&size.y>2.5&&size.x<.3)n=ID.pil+p;else if(size.x>4&&size.y<.07)n=ID.band;else if(near(x/U,1920/U)&&near(size.x,M.medallion[2]*2/U)&&near(size.y,size.x))n=ID.medal;else if(size.x>3&&size.z<.1&&near(x/U,1920/U))n=ID.roof;
  }
  const c=q.attributes.position.count;for(const [to,k] of [[pos,'position'],[nor,'normal']]){const a=q.attributes[k].array;for(let i=0;i<a.length;i++)to.push(a[i])}for(let i=0;i<c;i++)id.push(n);
 });
 // 屋根の三角の内側の面（ドンで光る所）
 const tri=M.pediment.map(([x,y])=>[(1920+(x-1920)*.93-1920)/U,(1030-(147+(y-147)*.74))/U]).sort((a,b)=>a[0]-b[0]);
 for(const [x,y] of [tri[0],tri[2],tri[1]]){pos.push(x,y,.262);nor.push(0,0,1);id.push(ID.roof)}
 const geo=new THREE.BufferGeometry;geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('pid',new THREE.Float32BufferAttribute(id,1));
 const T={value:0},glow={value:Array.from({length:COUNT},()=>new THREE.Vector3)},spill={value:new THREE.Vector3},roofLit={value:new THREE.Vector3},whole={value:new THREE.Vector3};
 const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{glow,spill,roofLit,whole},vertexShader:`attribute float pid;uniform vec3 glow[${COUNT}];varying vec3 p,n,e;varying float k;void main(){k=pid;e=glow[int(pid+.5)];p=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`precision highp float;varying vec3 p,n,e;varying float k;uniform vec3 spill,roofLit,whole;
 void main(){bool under=p.y<0.;vec3 q=vec3(p.x,abs(p.y),p.z),N=normalize(n)*(gl_FrontFacing?1.:-1.);if(under)N.y=-N.y;
  // 月明かりのような弱い光で、止まっている時も形と凹凸が分かるようにする
  float key=max(0.,dot(N,normalize(vec3(-.75,.8,.45)))),front=max(0.,N.z),up=max(0.,N.y);
  vec3 base=vec3(.010,.020,.046)*(.10+.42*front+1.5*key*key)+vec3(.03,.06,.13)*up*.4+vec3(.012,.026,.06)*max(0.,-N.x)*(1.-front);
  if(k>.5)base*=1.9;
  base*=1.35;vec3 col=base+base*spill*11.+roofLit*(.05+.25*max(0.,-N.y))*smoothstep(2.6,4.,q.y)*.8;
  col+=whole*(.02+.26*front+.5*key*key)*(k<.5?.6:k>1.5&&k<6.5?.35:1.25);
  col+=e*(k>9.5||(k>7.5&&k<9.5)?.30+.95*front:1.);
  if(under)col*=.9*exp(-q.y*.22);
  gl_FragColor=vec4(col,1.);}`});
 const S=new THREE.Scene,A=new THREE.Mesh(geo,mat),B=new THREE.Mesh(geo,mat);B.scale.y=-1;S.add(A,B);A.frustumCulled=B.frustumCulled=false;
 const cam=new THREE.PerspectiveCamera(20,3.2,.1,200);
 const rt=(depth=false)=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:depth,samples:depth?4:0}),main=rt(true),b1=rt(),b2=rt(),b3=rt(),b4=rt();
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),QS=new THREE.Scene,qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;QS.add(quad);
 const pass=(fs,uniforms)=>new THREE.ShaderMaterial({depthTest:false,uniforms,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:'precision highp float;varying vec2 v;'+fs}),go=(m,t)=>{quad.material=m;r.setRenderTarget(t);r.render(QS,qc)};
 const cut=pass(`uniform sampler2D a;void main(){vec3 c=min(texture2D(a,v).rgb,6.);gl_FragColor=vec4(c*smoothstep(.12,.9,max(c.r,max(c.g,c.b))),1.);}`,{a:{value:main.texture}});
 const blur=pass(`uniform sampler2D a;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-10;i<=10;i++){float k=exp(-float(i*i)/38.);s+=texture2D(a,v+d*float(i)).rgb*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,{a:{value:null},d:{value:new THREE.Vector2}});
 const fin=pass(`uniform sampler2D a,b,c;uniform float T;uniform mat4 inv;uniform vec3 eye;
 float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
 void main(){vec4 q=inv*vec4(v*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-eye),s=vec3(0.);bool wet=false;
  if(d.y<0.){vec3 h=eye-d*eye.y/d.y;float side=eye.x+d.x*(.42-eye.z)/d.z;float e=(-7.05-eye.x)/d.x,ez=eye.z+d.z*e;bool wall=ez<.42&&ez>-2.65&&eye.y+d.y*e>0.;if(h.z>.42||(abs(side)>7.05&&!wall)){wet=true;
   float n=vn(h.xz*vec2(2.,3.4)+T*.25)*.6+vn(h.xz*vec2(5.,9.)-T*.4)*.4-.5;vec2 u=v+vec2(n*.010,0.);
   for(int i=0;i<14;i++){float k=(float(i)-6.5)/7.;s+=texture2D(a,u+vec2(n*k*.004,k*.035)).rgb;}s=s/14.*.8;}}
  if(!wet)s=texture2D(a,v).rgb;
  s+=texture2D(b,v).rgb*.16+texture2D(c,v).rgb*.13;
  s=s*(2.51*s+.03)/(s*(2.43*s+.59)+.14);s=pow(clamp(s,0.,1.),vec3(1./2.2));s+=(h2(v*vec2(917.,533.))-.5)*.012;gl_FragColor=vec4(s,1.);}`,{a:{value:main.texture},b:{value:b1.texture},c:{value:b3.texture},T,inv:{value:new THREE.Matrix4},eye:{value:cam.position}});
 let w=0,h=0;
 const api={canvas,get broken(){return broken},glow:glow.value,spill:spill.value,roof:roofLit.value,whole:whole.value,
  draw(W,H,t){
   if(W!==w||H!==h){w=W;h=H;r.setSize(w,h,false);main.setSize(w,h);for(const [x,k] of [[b1,2],[b2,2],[b3,8],[b4,8]])x.setSize(Ceil(w/k),Ceil(h/k));cam.aspect=w/h}
   // 見る位置は曲の時刻でゆっくり動く。止めれば止まる
   T.value=t%600;cam.position.set(-12+Math.sin(t*.22)*1.6,1.15+Math.sin(t*.17+1)*.18,21.5);cam.lookAt(-.75,1.66,0);cam.fov=2*Math.atan(Math.tan(36*Math.PI/360)/cam.aspect)*180/Math.PI;cam.updateProjectionMatrix();cam.updateMatrixWorld();fin.uniforms.inv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
   r.setRenderTarget(main);r.clear();r.render(S,cam);go(cut,b1);
   const one=(x,y,dx,dy)=>{blur.uniforms.a.value=x.texture;blur.uniforms.d.value.set(dx,dy);go(blur,y)},soft=(x,y,k)=>{one(x,y,k/1280,0);one(y,x,0,k/1280*w/h)};
   soft(b1,b2,1.2);one(b1,b3,0,0);soft(b3,b4,6);go(fin,null);
  }};
 const Ceil=Math.ceil;return api;
}
