// 皮の奥に置く3Dモデル（GLB・FBX・OBJ）。ファイルは外部へ送信しない
import {THREE} from '../../../Shared/studio/architecture/kit.js?v=20261231-14';
const V='../../../Shared/studio/architecture/vendor/';
export const isModel=f=>/\.(glb|gltf|fbx|obj)$/i.test(f.name);
export async function loadModel(file){
 const ext=file.name.split('.').pop().toLowerCase(),buf=await file.arrayBuffer();let root,clips=[];
 if(ext==='obj'){const {OBJLoader}=await import(V+'OBJLoader.js');root=new OBJLoader().parse(new TextDecoder().decode(buf))}
 else if(ext==='fbx'){const {FBXLoader}=await import(V+'FBXLoader.js');root=new FBXLoader().parse(buf,'');clips=root.animations||[]}
 else{const {GLTFLoader}=await import(V+'GLTFLoader.js'),g=await new Promise((a,b)=>new GLTFLoader().parse(buf,'',a,b));root=g.scene;clips=g.animations||[]}
 // カメラや光は使わず、高さ1・足もと中央にそろえる
 const drop=[];root.traverse(o=>{if(o.isLight||o.isCamera)drop.push(o);if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals()}});drop.forEach(o=>o.removeFromParent());
 const mixer=clips.length?new THREE.AnimationMixer(root):null,acts=clips.map(k=>mixer.clipAction(k));let now=-1;const use=i=>{if(!mixer||i===now)return;mixer.stopAllAction();acts[i].reset().play();now=i};use(0);mixer?.setTime(0);
 // 骨で動くモデルは、動いた後の頂点で大きさを測る
 root.updateMatrixWorld(true);root.traverse(o=>o.isSkinnedMesh&&o.skeleton.update());const b=new THREE.Box3().setFromObject(root,true),z=b.getSize(new THREE.Vector3),c=b.getCenter(new THREE.Vector3);if(!(z.y>0||z.x>0))throw Error('empty');
 const fit=new THREE.Group,k=1/Math.max(z.y,1e-6);root.position.sub(new THREE.Vector3(c.x,b.min.y,c.z));const inner=new THREE.Group;inner.add(root);inner.scale.setScalar(k);fit.add(inner);
 return {group:fit,rad:Math.hypot(z.x,z.z)/2*k,name:file.name,count:clips.length,length:clips[0]?.duration||0,pose(sec,i=0){if(!mixer)return;i=Math.min(clips.length-1,i);use(i);const d=clips[i].duration;mixer.setTime(d?sec%d:0)},dispose(){fit.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material||[])){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}})}};
}
