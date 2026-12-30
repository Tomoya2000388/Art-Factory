// モデルの読み込み（GLB / glTF / FBX / OBJ）。ファイルは外部に送信しない。高さを1、中心を原点にそろえる
import {THREE} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-11';
const ext=n=>n.split('.').pop().toLowerCase(),base=n=>decodeURIComponent(n).replace(/\\/g,'/').split('/').pop().toLowerCase();
export const isModel=f=>/\.(glb|gltf|fbx|obj|blend)$/i.test(f.name);
export async function loadModel(files){
 files=[...files];const main=['glb','gltf','fbx','obj'].map(e=>files.find(f=>ext(f.name)===e)).find(Boolean);if(!main)throw Error(files.some(f=>ext(f.name)==='blend')?'.blendは直接読めません。BlenderでglTF（.glb）に書き出してください':'GLB・FBX・OBJのどれかを選んでください');
 const urls=new Map(files.map(f=>[base(f.name),URL.createObjectURL(f)])),m=new THREE.LoadingManager;m.setURLModifier(u=>urls.get(base(u))||u);const o=await loadUrl(urls.get(base(main.name)),ext(main.name),m);setTimeout(()=>urls.forEach(u=>URL.revokeObjectURL(u)),30000);o.name=main.name;return o;
}
export async function loadUrl(url,kind='glb',manager=new THREE.LoadingManager){
 let root,clips;if(kind==='fbx'){const {FBXLoader}=await import('../No.0000_Home/studio/architecture/vendor/FBXLoader.js');root=await new FBXLoader(manager).loadAsync(url);clips=root.animations||[]}else if(kind==='obj'){const {OBJLoader}=await import('../No.0000_Home/studio/architecture/vendor/OBJLoader.js');root=await new OBJLoader(manager).loadAsync(url);clips=[]}
 else{const {GLTFLoader}=await import('../No.0000_Home/studio/architecture/vendor/GLTFLoader.js');const g=await new GLTFLoader(manager).loadAsync(url).catch(e=>{throw /DRACO|meshopt|KTX2/i.test(e.message)?Error('圧縮されたGLBは読めません。書き出し設定の「圧縮」をオフにしてください'):e});root=g.scene;clips=g.animations}
 clips=clips.filter(c=>c.duration>.05);const mx=clips[0]&&new THREE.AnimationMixer(root);if(mx){mx.clipAction(clips[0]).play();mx.setTime(0)}root.updateMatrixWorld(true);const box=new THREE.Box3,v=new THREE.Vector3;let n=0;root.traverse(o=>{if(!o.isMesh)return;n++;const p=o.geometry.attributes.position,k=Math.max(1,Math.floor(p.count/4000));for(let i=0;i<p.count;i+=k){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);box.expandByPoint(v)}});mx?.stopAllAction();
 if(!n)throw Error('このファイルには形（メッシュ）が入っていません');const s=box.getSize(new THREE.Vector3),c=box.getCenter(new THREE.Vector3),k=1/Math.max(s.y,s.x*.5,1e-6);return {root,clips,scale:k,center:c,zf:s.z*k/2,xf:Math.min(s.x*k/2,.2),name:''};
}
