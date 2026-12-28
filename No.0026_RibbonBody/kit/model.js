// 3Dモデルを読み込み、動きを頂点アニメーションテクスチャ（VAT）用の配列に焼き込む。
// 対応: GLB / glTF / FBX / OBJ（+MTL・テクスチャ）。ファイルは外部に送信しない。
import * as THREE from './vendor/three.module.min.js';

export const FPS=30;
const ext=n=>n.split('?')[0].split('.').pop().toLowerCase();
const base=n=>decodeURIComponent(n).replace(/\\/g,'/').split('/').pop().toLowerCase();

// ---------- 読み込み ----------
export async function loadFiles(files){
 files=[...files];
 const main=['glb','gltf','fbx','obj'].map(e=>files.find(f=>ext(f.name)===e)).find(Boolean);
 if(!main){
  if(files.some(f=>ext(f.name)==='blend'))throw Error('.blendは直接読めません。Blenderの「ファイル → エクスポート → glTF 2.0 (.glb)」で書き出してください。');
  throw Error('GLB・glTF・FBX・OBJのどれかを選んでください。');
 }
 const urls=new Map(files.map(f=>[base(f.name),URL.createObjectURL(f)])),missing=new Set;
 const manager=new THREE.LoadingManager;
 manager.setURLModifier(u=>{if(/^(blob:|data:)/.test(u)&&!urls.has(base(u)))return u;const hit=urls.get(base(u));if(!hit){missing.add(base(u));return 'data:,'}return hit});
 try{const m=await parse(ext(main.name),urls.get(base(main.name)),manager,files,urls);m.name=main.name;m.missing=[...missing];return m}
 finally{setTimeout(()=>urls.forEach(u=>URL.revokeObjectURL(u)),60000)}
}
export async function loadUrl(url,name=url){const m=await parse(ext(url),url,new THREE.LoadingManager);m.name=name;m.missing=[];return m}
// テクスチャの読み込み終了を待つ（足りない画像があっても止めない）
function settled(manager,run){
 return new Promise((resolve,reject)=>{
  let result,done=false,idle=true;const finish=()=>{if(done&&idle)resolve(result)};
  manager.onStart=()=>{idle=false};manager.onLoad=()=>{idle=true;setTimeout(finish)};
  run().then(r=>{result=r;done=true;setTimeout(finish,30)},reject);setTimeout(()=>{if(done)resolve(result)},20000);
 });
}
async function parse(kind,url,manager,files=[],urls=new Map){
 const get=async()=>{const r=await fetch(url);if(!r.ok)throw Error('モデルを読み込めませんでした（'+r.status+'）。');return r};
 if(kind==='glb'||kind==='gltf'){
  const {GLTFLoader}=await import('./vendor/GLTFLoader.js');
  const g=await settled(manager,()=>new GLTFLoader(manager).loadAsync(url)).catch(e=>{
   if(/DRACO|meshopt|KTX2/i.test(e.message))throw Error('圧縮されたGLBは読めません。書き出し設定の「圧縮」（Draco）をオフにしてください。');throw e});
  return {root:g.scene,clips:g.animations,kind:'gltf'};
 }
 if(kind==='fbx'){
  const {FBXLoader}=await import('./vendor/FBXLoader.js');const buf=await(await get()).arrayBuffer();
  const root=await settled(manager,async()=>new FBXLoader(manager).parse(buf,''));return {root,clips:root.animations||[],kind:'fbx'};
 }
 const {OBJLoader}=await import('./vendor/OBJLoader.js');const text=await(await get()).text(),loader=new OBJLoader(manager);
 const mtl=files.find(f=>ext(f.name)==='mtl');
 const root=await settled(manager,async()=>{
  if(mtl){const {MTLLoader}=await import('./vendor/MTLLoader.js');const m=new MTLLoader(manager).parse(await mtl.text(),'');m.preload();loader.setMaterials(m)}
  return loader.parse(text);
 });
 return {root,clips:[],kind:'obj'};
}

// ---------- カメラ ----------
// 画角は「長い辺の画角」で持つ（Blenderのセンサー幅「自動」と同じ考え方）。shiftはBlenderのレンズシフトと同じ単位。
function cameraInfo(c){
 const f=c.userData.fbx;
 if(f&&f.FilmWidth){
  const w=f.AspectWidth||16,h=f.AspectHeight||9,aspect=w/h;
  // Blenderの書き出しは、長い辺＝FieldOfView
  const long=(f.FieldOfView||45)*Math.PI/180,tanLong=Math.tan(long/2);
  const tanX=aspect>=1?tanLong:tanLong*aspect;
  return {tanX,aspect,shift:[(f.FilmOffsetX||0)/f.FilmWidth,(f.FilmOffsetY||0)/f.FilmWidth],fix:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-Math.PI/2)};
 }
 const t=Math.tan(c.fov*Math.PI/360);
 return {tanX:t*c.aspect,aspect:c.aspect,shift:[0,0],fix:null};
}

// ---------- 焼き込み ----------
const srgb=v=>v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055;
export function octPack(x,y,z){
 const s=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;x/=s;y/=s;z/=s;
 if(z<0){const a=(1-Math.abs(y))*(x<0?-1:1),b=(1-Math.abs(x))*(y<0?-1:1);x=a;y=b}
 return Math.round((x*.5+.5)*4095)*4096+Math.round((y*.5+.5)*4095);
}
const TEXELS=5.5e6,LAYER=1024;

// opts: {clip:番号, inPlace, seam, frames:上限, size:高さ}
export function bake(model,opts={}){
 const {root,clips}=model,size=opts.size||4;
 const clip=clips[Math.min(opts.clip||0,clips.length-1)]||null;
 const mixer=clip?new THREE.AnimationMixer(root):null;if(mixer){mixer.clipAction(clip).play()}
 const pose=t=>{if(mixer)mixer.setTime(t);root.updateMatrixWorld(true)};
 pose(0);
 const meshes=[],cams=[];
 root.traverse(o=>{
  if(o.isMesh&&o.geometry?.attributes.position?.count&&visible(o))meshes.push(o);
  if(o.isPerspectiveCamera)cams.push(o);
 });
 if(!meshes.length)throw Error('このファイルには面（メッシュ）が入っていません。');
 // --- 頂点をまとめる
 const src=[],corner={vat:[],uv:[],col:[],lay:[]},index=[],mats=[],textures=[];let V=0,tris=0;
 const partOf=[],partKeys=new Map;
 for(const m of meshes){
  const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,C=g.attributes.color;
  const flatGltf=[m.material].flat().some(x=>x?.flatShading);
  g.computeBoundingBox();const bb=g.boundingBox,ext3=Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z)||1,q=1e5/ext3;
  const weld=new Map,remap=new Uint32Array(P.count),reps=[];
  const SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;
  for(let i=0;i<P.count;i++){
   let k=Math.round((P.getX(i)-bb.min.x)*q)+','+Math.round((P.getY(i)-bb.min.y)*q)+','+Math.round((P.getZ(i)-bb.min.z)*q);
   if(N&&!flatGltf)k+='|'+Math.round(N.getX(i)*16)+','+Math.round(N.getY(i)*16)+','+Math.round(N.getZ(i)*16);
   if(SI)k+='|'+SI.getX(i);
   let v=weld.get(k);if(v===undefined){v=reps.length;reps.push(i);weld.set(k,v)}remap[i]=v;
  }
  const at=V,ids=g.index,count=ids?ids.count:P.count,groups=Array.isArray(m.material)&&g.groups.length?g.groups:[{start:0,count,materialIndex:0}],list=[m.material].flat();
  for(const gr of groups){
   const mat=list[gr.materialIndex]||list[0];if(mat&&mat.visible===false)continue;
   const L=layerOf(mat,mats,textures),c0=mat?.color?[srgb(mat.color.r),srgb(mat.color.g),srgb(mat.color.b)]:[.8,.8,.8];
   const useC=C&&mat?.vertexColors,seen=new Map,rep=mat?.map?.repeat,off=mat?.map?.offset;
   const end=Math.min(count,gr.start+gr.count);
   for(let i=gr.start;i+2<end;i+=3){
    const a=[0,1,2].map(j=>ids?ids.getX(i+j):i+j);
    if(remap[a[0]]===remap[a[1]]||remap[a[1]]===remap[a[2]]||remap[a[0]]===remap[a[2]])continue;
    for(const o of a){
     let r=seen.get(o);
     if(r===undefined){
      r=corner.vat.length;seen.set(o,r);corner.vat.push(at+remap[o]);
      const u=U?U.getX(o):0,v=U?U.getY(o):0;corner.uv.push(rep?u*rep.x+off.x:u,rep?v*rep.y+off.y:v);corner.lay.push(L);
      corner.col.push(...(useC?[c0[0]*srgb(C.getX(o)),c0[1]*srgb(C.getY(o)),c0[2]*srgb(C.getZ(o))]:c0));
     }
     index.push(r);
    }
    tris++;
   }
  }
  // 部位: ボーンがあれば一番効いているボーン、なければオブジェクトごと
  for(const i of reps){
   let key=m.uuid;
   if(SI){let b=0,w=-1;for(let j=0;j<4;j++){const x=SW.getComponent(i,j);if(x>w){w=x;b=SI.getComponent(i,j)}}key=m.skeleton.bones[b]?.uuid}
   if(!partKeys.has(key))partKeys.set(key,partKeys.size);partOf.push(partKeys.get(key));
  }
  src.push({m,reps,at,SI,SW,P});V+=reps.length;
 }
 if(!tris)throw Error('このファイルには面（メッシュ）が入っていません。');
 if(V>2.5e6||tris>3e6)throw Error('モデルが大きすぎます（'+tris.toLocaleString()+'面）。Blenderの「デシメート」で面を減らしてください。');
 // --- 動き
 let dur=clip?clip.duration:0;if(dur<1/FPS)dur=0;
 let moving=!!dur;
 const maxF=Math.max(2,Math.min(opts.frames||900,Math.floor(TEXELS/V)));
 let F=moving?Math.max(2,Math.min(maxF,Math.round(dur*FPS))):1;
 const pos=new Float32Array(V*F*3);
 for(let f=0;f<F;f++){pose(f/F*dur);for(const s of src)skin(s,pos,(f*V+s.at)*3)}
 // カメラしか動かないモデルは、形を1コマだけ持つ
 if(moving){let d=0;const step=Math.max(1,Math.floor(F/8))*V*3;for(let o=step;o<pos.length;o+=step)for(let i=0;i<V*3;i+=3)d=Math.max(d,Math.abs(pos[o+i]-pos[i]),Math.abs(pos[o+i+1]-pos[i+1]),Math.abs(pos[o+i+2]-pos[i+2]));if(d<1e-6)F=1}
 const P3=F===1?pos.slice(0,V*3):pos;
 // --- 大きさをそろえる（カメラにも同じ変換をかけるので、見え方は変わらない）
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(let i=0;i<V*3;i++){const a=i%3,v=P3[i];if(v<lo[a])lo[a]=v;if(v>hi[a])hi[a]=v}
 for(let i=V*3+1;i<P3.length;i+=3){const v=P3[i];if(v<lo[1])lo[1]=v;if(v>hi[1])hi[1]=v} // 腕を上げたときに切れないよう、高さは全部のコマで測る
 const dim=[0,1,2].map(a=>hi[a]-lo[a]),c=opts.fit?.c||[0,1,2].map(a=>(lo[a]+hi[a])/2),k=opts.fit?.k||size/(Math.max(dim[1],dim[0]*.62,dim[2]*.62)||1); // fit: 同じモデルの別の動きを、同じ大きさと位置で焼き込むとき
 for(let i=0;i<P3.length;i++)P3[i]=(P3[i]-c[i%3])*k;
 // --- カメラを30fpsで記録
 let camera=null;
 if(cams.length){
  const cam=cams[0],info=cameraInfo(cam),n=dur?Math.round(dur*FPS)+1:1,cp=new Float32Array(n*3),cq=new Float32Array(n*4),p=new THREE.Vector3,q=new THREE.Quaternion,s=new THREE.Vector3;
  for(let f=0;f<n;f++){pose(Math.min(f/FPS,Math.max(0,dur-1e-5)));cam.matrixWorld.decompose(p,q,s);if(info.fix)q.multiply(info.fix);cp.set([(p.x-c[0])*k,(p.y-c[1])*k,(p.z-c[2])*k],f*3);cq.set([q.x,q.y,q.z,q.w],f*4)}
  camera={name:cam.name||'Camera',n,pos:cp,quat:cq,tanX:info.tanX,aspect:info.aspect,shift:info.shift,count:cams.length};
 }
 const ix=new Uint32Array(index),vat=new Uint32Array(corner.vat),tri=new Uint32Array(ix.length);for(let i=0;i<ix.length;i++)tri[i]=vat[ix[i]];
 // 骨の初期姿勢（リボンの巻き方など、形のつながりを調べるときに使う）
 const rest=restPose(src,V,root,P3,tri);
 if(F>1){
  if(opts.inPlace){
   const cx=f=>{let x=0,z=0;for(let i=0;i<V;i++){x+=P3[(f*V+i)*3];z+=P3[(f*V+i)*3+2]}return [x/V,z/V]},path=Array.from({length:F},(_,f)=>cx(f)),a=path[0];
   for(let f=0;f<F;f++){const w=Math.max(3,Math.round(F*.12));let x=0,z=0,n=0;for(let j=Math.max(0,f-w);j<=Math.min(F-1,f+w);j++){x+=path[j][0];z+=path[j][1];n++}x/=n;z/=n;for(let i=0;i<V;i++){P3[(f*V+i)*3]-=x;P3[(f*V+i)*3+2]-=z}}
  }
  if(opts.seam!==false){
   // 最後と最初の形が離れているときだけ、終わりの数コマを最初の形へ寄せる
   let e=0;const L=(F-1)*V*3,L2=(F-2)*V*3;let v=0;for(let i=0;i<V*3;i++){e+=Math.abs(P3[L+i]-P3[i]);v+=Math.abs(P3[L+i]-P3[L2+i])}
   if(e>v*2.5+V*.002){const K=Math.min(15,Math.floor(F/4));
    // 頂点を直線で混ぜると、体の向きが違うときに腕や脚が縮む。骨の角度で混ぜ、中心の位置だけをつなぐ
    const nodes=[];pose(0);root.traverse(o=>nodes.push([o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]));const mid=o=>{const m=[0,0,0];for(let i=0;i<V;i++)for(let a=0;a<3;a++)m[a]+=P3[o+i*3+a]/V;return m},m0=mid(0);
    for(let j=0;j<K;j++){let t=(j+1)/(K+1);t=t*t*(3-2*t);const o=(F-K+j)*V*3,m1=mid(o);mixer.setTime((F-K+j)/F*dur);for(const [n,p,q,c] of nodes){n.position.lerp(p,t);n.quaternion.slerp(q,t);n.scale.lerp(c,t)}root.updateMatrixWorld(true);
     for(const s of src)skin(s,P3,o+s.at*3);for(let i=0;i<V*3;i++)P3[o+i]=(P3[o+i]-c[i%3])*k;const m2=mid(o);for(let i=0;i<V*3;i++){const a=i%3;P3[o+i]+=m1[a]+(m0[a]-m1[a])*t-m2[a]}}}
  }
 }
 if(mixer){mixer.stopAllAction();mixer.uncacheRoot(root)}
 return {name:model.name,V,F,rest,dur:F>1?dur:0,camDur:dur,tris,pos:P3,normal:normals(P3,tri,V,F),tri,index:ix,vat,uv:new Float32Array(corner.uv),color:new Float32Array(corner.col),layer:new Float32Array(corner.lay),
  textures,part:partGroups(partOf,partKeys.size),camera,clipNames:clips.map(x=>x.name||'動き'),radius:Math.hypot(...dim)*k/2,dim:dim.map(x=>x*k),missing:model.missing||[],fit:{c,k}};
}
function restPose(src,V,root,P,tri){
 if(!src.every(s=>s.SI))return null;
 const bones=new Set(src.flatMap(s=>s.m.skeleton.bones)),keep=[...bones].map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]),out=new Float32Array(V*3);
 for(const sk of new Set(src.map(s=>s.m.skeleton)))sk.pose();root.updateMatrixWorld(true);for(const s of src)skin(s,out,s.at*3);
 for(const [b,p,q,c] of keep){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(c)}root.updateMatrixWorld(true);
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<V*3;i++){if(!Number.isFinite(out[i]))return null;lo[i%3]=Math.min(lo[i%3],out[i]);hi[i%3]=Math.max(hi[i%3],out[i])}
 for(let i=0;i<V*3;i++)out[i]-=(lo[i%3]+hi[i%3])/2;
 // 初期姿勢は、ファイルによって倍率や上向きの軸が違う。最初のコマに一番近い向き（90°単位の24通り）と大きさにそろえる
 let ea=0,eb=0;const len=(A,i,j)=>Math.hypot(A[i*3]-A[j*3],A[i*3+1]-A[j*3+1],A[i*3+2]-A[j*3+2]);for(let i=0;i<tri.length;i+=3){ea+=len(out,tri[i],tri[i+1]);eb+=len(P,tri[i],tri[i+1])}
 const k=eb/(ea||1),H=Array(9).fill(0),m=[0,0,0];for(let i=0;i<V*3;i++)m[i%3]+=P[i]/V;for(let i=0;i<V;i++)for(let a=0;a<3;a++)for(let b=0;b<3;b++)H[a*3+b]+=(P[i*3+a]-m[a])*out[i*3+b];
 let best=-Infinity,pick=null;for(const pr of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]])for(let s=0;s<8;s++){const g=[s&1?-1:1,s&2?-1:1,s&4?-1:1],odd=(pr[0]!==0)+(pr[1]!==1)+(pr[2]!==2)===2;if(g[0]*g[1]*g[2]!==(odd?-1:1))continue;const v=g.reduce((q,x,a)=>q+x*H[a*3+pr[a]],0);if(v>best){best=v;pick=[pr,g]}}
 for(let i=0;i<V;i++){const v=[out[i*3],out[i*3+1],out[i*3+2]];for(let a=0;a<3;a++)out[i*3+a]=v[pick[0][a]]*pick[1][a]*k}
 return out;
}
function visible(o){for(;o;o=o.parent)if(o.visible===false)return false;return true}
function partGroups(raw,n){
 // 細かすぎる部位（指など）は、数が多い部位へまとめて24個までにする
 const count=new Array(n).fill(0);raw.forEach(p=>count[p]++);
 const rank=count.map((c,i)=>[c,i]).sort((a,b)=>b[0]-a[0]),id=new Array(n);rank.forEach(([,i],r)=>{id[i]=r<24?r:r%24});
 return Uint8Array.from(raw,p=>id[p]);
}
function layerOf(mat,mats,textures){
 const img=mat?.map?.image;if(!img||!(img.width||img.naturalWidth))return -1;
 let i=mats.indexOf(mat.map.source.uuid+mat.map.flipY);if(i>=0)return i;if(mats.length>=12)return -1;
 const c=document.createElement('canvas');c.width=c.height=LAYER;const x=c.getContext('2d',{willReadFrequently:true});
 try{if(mat.map.flipY){x.translate(0,LAYER);x.scale(1,-1)}x.drawImage(img,0,0,LAYER,LAYER);textures.push(x.getImageData(0,0,LAYER,LAYER).data)}catch{return -1}
 mats.push(mat.map.source.uuid+mat.map.flipY);return mats.length-1;
}
function skin({m,reps,SI,SW,P},out,o){
 const mw=m.matrixWorld.elements,g=m.geometry,morph=g.morphAttributes.position,inf=m.morphTargetInfluences,rel=g.morphTargetsRelative,n=reps.length;
 let B=null;
 if(SI){
  m.skeleton.update();const S=m.skeleton.boneMatrices,pre=new THREE.Matrix4().multiplyMatrices(m.matrixWorld,m.bindMatrixInverse),t=new THREE.Matrix4;B=new Float32Array(m.skeleton.bones.length*16);
  for(let b=0;b<m.skeleton.bones.length;b++){t.fromArray(S,b*16).premultiply(pre).multiply(m.bindMatrix).toArray(B,b*16)}
 }
 for(let i=0;i<n;i++,o+=3){
  const v=reps[i];let x=P.getX(v),y=P.getY(v),z=P.getZ(v);
  if(morph&&inf){const a=x,b=y,c=z;for(let j=0;j<morph.length;j++){const w=inf[j];if(!w)continue;const M=morph[j];x+=w*(M.getX(v)-(rel?0:a));y+=w*(M.getY(v)-(rel?0:b));z+=w*(M.getZ(v)-(rel?0:c))}}
  if(B){
   let X=0,Y=0,Z=0,s=0;
   for(let j=0;j<4;j++){const w=SW.getComponent(v,j);if(!w)continue;const e=SI.getComponent(v,j)*16;s+=w;X+=w*(B[e]*x+B[e+4]*y+B[e+8]*z+B[e+12]);Y+=w*(B[e+1]*x+B[e+5]*y+B[e+9]*z+B[e+13]);Z+=w*(B[e+2]*x+B[e+6]*y+B[e+10]*z+B[e+14])}
   s=s||1;out[o]=X/s;out[o+1]=Y/s;out[o+2]=Z/s;
  }else{out[o]=mw[0]*x+mw[4]*y+mw[8]*z+mw[12];out[o+1]=mw[1]*x+mw[5]*y+mw[9]*z+mw[13];out[o+2]=mw[2]*x+mw[6]*y+mw[10]*z+mw[14]}
 }
}
// 面積で重みを付けた法線を、コマごとに求める
function normals(P,tri,V,F){
 const N=new Float32Array(P.length);
 for(let f=0;f<F;f++){
  const b=f*V*3;
  for(let i=0;i<tri.length;i+=3){
   const a=b+tri[i]*3,c=b+tri[i+1]*3,d=b+tri[i+2]*3,ux=P[c]-P[a],uy=P[c+1]-P[a+1],uz=P[c+2]-P[a+2],vx=P[d]-P[a],vy=P[d+1]-P[a+1],vz=P[d+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
   N[a]+=x;N[a+1]+=y;N[a+2]+=z;N[c]+=x;N[c+1]+=y;N[c+2]+=z;N[d]+=x;N[d+1]+=y;N[d+2]+=z;
  }
  for(let i=b;i<b+V*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}
 }
 return N;
}

// ---------- 表面から点を選ぶ ----------
export function rng(seed){let a=(seed*2654435761)>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function cornerColor(b,c,uvx,uvy){
 const L=b.layer[c],i=c*3;let r=b.color[i],g=b.color[i+1],l=b.color[i+2];
 if(L>=0){const t=b.textures[L],x=Math.min(LAYER-1,Math.floor((uvx-Math.floor(uvx))*LAYER)),y=Math.min(LAYER-1,Math.floor((uvy-Math.floor(uvy))*LAYER)),o=(y*LAYER+x)*4;r*=t[o]/255;g*=t[o+1]/255;l*=t[o+2]/255}
 return [r,g,l];
}
// 返り値: tri=頂点番号3つ, bary=重み(b0,b1), color, part。面積に比例してむらなく並べる
export function samplePoints(b,n,seed=1){
 const T=b.tri.length/3,cum=new Float64Array(T);let s=0;const P=b.pos;
 for(let t=0;t<T;t++){const [a,c,d]=[0,1,2].map(j=>b.tri[t*3+j]*3),ux=P[c]-P[a],uy=P[c+1]-P[a+1],uz=P[c+2]-P[a+2],vx=P[d]-P[a],vy=P[d+1]-P[a+1],vz=P[d+2]-P[a+2];s+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2;cum[t]=s}
 const R=rng(seed),tri=new Float32Array(n*3),bary=new Float32Array(n*2),color=new Float32Array(n*3),part=new Float32Array(n);let t=0;
 // 順番に意味が出ないよう、書き込み先をまぜる
 const order=new Uint32Array(n);for(let i=0;i<n;i++)order[i]=i;for(let i=n-1;i>0;i--){const j=Math.floor(R()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 for(let i=0;i<n;i++){
  const w=(i+R())/n*s;while(t<T-1&&cum[t]<w)t++;
  let u=R(),v=R();if(u+v>1){u=1-u;v=1-v}const w0=1-u-v,o=order[i],ci=[0,1,2].map(j=>b.index[t*3+j]);
  for(let j=0;j<3;j++)tri[o*3+j]=b.tri[t*3+j];bary[o*2]=w0;bary[o*2+1]=u;
  const U=b.uv,x=w0*U[ci[0]*2]+u*U[ci[1]*2]+v*U[ci[2]*2],y=w0*U[ci[0]*2+1]+u*U[ci[1]*2+1]+v*U[ci[2]*2+1],q=cornerColor(b,ci[0],x,y);
  color.set(q,o*3);part[o]=b.part[b.tri[t*3]];
 }
 return {n,tri,bary,color,part,area:s};
}
// 選んだ点の、あるコマでの位置
export function pointAt(b,s,i,f=0,out=[0,0,0]){
 const o=f*b.V*3,w=[s.bary[i*2],s.bary[i*2+1]];w.push(1-w[0]-w[1]);out[0]=out[1]=out[2]=0;
 for(let j=0;j<3;j++){const v=o+s.tri[i*3+j]*3;out[0]+=w[j]*b.pos[v];out[1]+=w[j]*b.pos[v+1];out[2]+=w[j]*b.pos[v+2]}
 return out;
}

// ---------- VATのテクスチャとGLSL ----------
export function makeVat(b){
 const n=b.V*b.F,W=Math.min(4096,Math.max(64,Math.ceil(Math.sqrt(n)))),H=Math.ceil(n/W),d=new Float32Array(W*H*4);
 for(let i=0;i<n;i++){d[i*4]=b.pos[i*3];d[i*4+1]=b.pos[i*3+1];d[i*4+2]=b.pos[i*3+2];d[i*4+3]=octPack(b.normal[i*3],b.normal[i*3+1],b.normal[i*3+2])}
 const t=new THREE.DataTexture(d,W,H,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;
 return {tex:t,W,V:b.V,F:b.F,dispose(){t.dispose()}};
}
export function vatUniforms(s=''){return {['uVat'+s]:{value:null},['uVatI'+s]:{value:new THREE.Vector3(1,1,1)},['uFr'+s]:{value:0}}}
export function setVat(u,v,s=''){u['uVat'+s].value=v.tex;u['uVatI'+s].value.set(v.V,v.F,v.W)}
export const OCT=`vec3 octN(float w){float a=floor(w/4096.),b=w-a*4096.;vec2 e=vec2(a,b)/4095.*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;return normalize(n);}
`;
export const vatGLSL=(s='')=>`
uniform highp sampler2D uVat${s};uniform vec3 uVatI${s};uniform float uFr${s};
vec4 vatT${s}(int v,int f){int i=f*int(uVatI${s}.x)+v,w=int(uVatI${s}.z);return texelFetch(uVat${s},ivec2(i%w,i/w),0);}
void vat${s}(int v,float fr,out vec3 p,out vec3 n){
 int F=int(uVatI${s}.y);if(F<2){vec4 a=vatT${s}(v,0);p=a.xyz;n=octN(a.w);return;}
 float x=mod(fr,float(F));int f0=min(int(x),F-1);float k=x-float(f0);vec4 a=vatT${s}(v,f0),b=vatT${s}(v,(f0+1)%F);p=mix(a.xyz,b.xyz,k);n=normalize(mix(octN(a.w),octN(b.w),k)+1e-5);}
void vatTri${s}(vec3 t,vec2 b,float fr,out vec3 p,out vec3 n){vec3 p0,p1,p2,n0,n1,n2;vat${s}(int(t.x+.5),fr,p0,n0);vat${s}(int(t.y+.5),fr,p1,n1);vat${s}(int(t.z+.5),fr,p2,n2);float c=1.-b.x-b.y;p=p0*b.x+p1*b.y+p2*c;n=normalize(n0*b.x+n1*b.y+n2*c+1e-5);}
`;
export function layerTexture(b){
 const n=Math.max(1,b.textures.length),d=new Uint8Array(LAYER*LAYER*4*n);if(!b.textures.length)d.fill(255);b.textures.forEach((t,i)=>d.set(t,i*LAYER*LAYER*4));
 const t=new THREE.DataArrayTexture(d,LAYER,LAYER,n);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
// 面をそのまま描くためのジオメトリ（aV=VATの頂点番号）
export function meshGeometry(b){
 const g=new THREE.BufferGeometry;
 g.setAttribute('aV',new THREE.BufferAttribute(Float32Array.from(b.vat),1));g.setAttribute('aUv',new THREE.BufferAttribute(b.uv,2));g.setAttribute('aCol',new THREE.BufferAttribute(b.color,3));g.setAttribute('aLay',new THREE.BufferAttribute(b.layer,1));
 g.setAttribute('aPart',new THREE.BufferAttribute(Float32Array.from(b.vat,v=>b.part[v]),1));
 g.setIndex(new THREE.BufferAttribute(b.index,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e6);return g;
}
