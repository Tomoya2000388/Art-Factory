// 見本モデル。人・狐・ロボットは models/ のファイル（ライセンスは models/LICENSE.txt）、ほかは計算で作る。
import * as THREE from './vendor/three.module.min.js';
import {mansionModel} from '../../No.0000_Home/studio/mansion-model.js?v=20261231-14';
import {loadUrl} from './model.js?v=20261231-14';
const file=n=>()=>loadUrl(new URL('./models/'+n,import.meta.url).href,n);
const mat=c=>new THREE.MeshStandardMaterial({color:new THREE.Color(c)});
// 正面を向いたモデルを、形が分かりやすい向きに回しておく
const turned=(n,a)=>async()=>{const m=await file(n)(),g=new THREE.Group;g.rotation.y=a;g.add(m.root);m.root=g;return m};
const wrap=(o,clips=[])=>async()=>({root:o(),clips,name:'sample',missing:[]});
const single=(geo,c)=>async()=>{const root=new THREE.Group;root.add(new THREE.Mesh(geo(),mat(c)));return {root,clips:[],name:'sample',missing:[]}};

function smooth(g){g.computeVertexNormals();return g}
function heart(){
 const g=new THREE.SphereGeometry(1,96,64),p=g.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const t=Math.atan2(x,y),r=Math.hypot(x,y),X=16*Math.sin(t)**3/16,Y=(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16;p.setXYZ(i,X*r,Y*r,z*.52*(1-.15*r))}
 return smooth(g);
}
function diamond(){
 const r=[[0,.62],[.62,.62],[1,.3],[0,-1]].map(([x,y])=>new THREE.Vector2(x,y)),g=new THREE.LatheGeometry(r,10).toNonIndexed();g.deleteAttribute('normal');g.computeVertexNormals();return g;
}
// 建物は、全作品共通の洋館（No.0000_Home/studio/mansion.js）を立体にしたもの
export const buildingGroup=()=>mansionModel(THREE);
// 羽ばたき・泳ぎの動きを、物体の回転のキーフレームで付ける
function swing(names,dur,axis,fn,n=24){
 const t=[],tracks=[];for(let i=0;i<=n;i++)t.push(i/n*dur);
 for(const [name,k] of names){const v=[];for(const x of t){const q=new THREE.Quaternion().setFromAxisAngle(axis(k),fn(x/dur*Math.PI*2,k));v.push(q.x,q.y,q.z,q.w)}tracks.push(new THREE.QuaternionKeyframeTrack(name+'.quaternion',t,v))}return tracks;
}
function plate(pts,z=.02,seg=1){const s=new THREE.Shape;s.moveTo(...pts[0]);for(const p of pts.slice(1))p.length>2?s.bezierCurveTo(...p):s.lineTo(...p);const g=new THREE.ExtrudeGeometry(s,{depth:z,bevelEnabled:false,curveSegments:5*seg});g.translate(0,0,-z/2);return g}
const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
function bird(){ // 進む向き=+Z
 const G=new THREE.Group,m=mat('#dfe6ee'),d=mat('#5d6c80'),b=new THREE.Mesh(new THREE.SphereGeometry(1,12,8).scale(.24,.22,.85),m);G.add(b);
 const h=new THREE.Mesh(new THREE.SphereGeometry(.21,10,7),m);h.position.set(0,.1,.82);G.add(h);const k=new THREE.Mesh(new THREE.ConeGeometry(.07,.28,6).rotateX(Math.PI/2),mat('#f0a63a'));k.position.set(0,.08,1.08);G.add(k);
 const tail=new THREE.Mesh(plate([[0,0],[.32,-.75],[-.32,-.75]]).rotateX(Math.PI/2),d);tail.position.set(0,.02,-.65);G.add(tail);
 for(const s of [1,-1]){const a=new THREE.Group;a.name='wing'+(s>0?'L':'R');a.position.set(s*.12,.06,.15);const w=new THREE.Mesh(plate([[0,.35],[1.05,.3],[1,-.22],[0,-.4]],.05).rotateX(Math.PI/2).scale(s,1,1),m);if(s<0)w.geometry.index?.array.reverse();a.add(w);
  const o=new THREE.Group;o.name='tip'+(s>0?'L':'R');o.position.x=s*1.02;const w2=new THREE.Mesh(plate([[0,.3],[.75,.02],[1.15,-.45],[0,-.22]],.035).rotateX(Math.PI/2).scale(s,1,1),d);o.add(w2);a.add(o);G.add(a)}
 const T=[...swing([['wingL',1],['wingR',-1]],.8,()=>Z,(p,k)=>k*(Math.sin(p)*.62+.12)),...swing([['tipL',1],['tipR',-1]],.8,()=>Z,(p,k)=>k*(Math.sin(p-1.1)*.6-.1))];
 return {root:G,clips:[new THREE.AnimationClip('Fly',.8,T)]};
}
function butterfly(){
 const G=new THREE.Group,m=mat('#4aa3ff'),e=mat('#ff9d4a'),b=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.8,3,8).rotateX(Math.PI/2),mat('#2b2230'));G.add(b);
 for(const s of [1,-1]){const a=new THREE.Group;a.name='wing'+(s>0?'L':'R');
  const u=new THREE.Mesh(plate([[0,.05],[.2,.9,1.1,1.25,1.35,.85],[1.4,.45,.7,.05,0,-.05]],.02,1).rotateX(-Math.PI/2).scale(s,1,-1),m),l=new THREE.Mesh(plate([[0,0],[.6,.0,1.05,-.2,.95,-.6],[.8,-1.05,.2,-.7,0,-.1]],.02,1).rotateX(-Math.PI/2).scale(s,1,-1),e);l.position.y=-.012;a.add(u,l);G.add(a)}
 return {root:G,clips:[new THREE.AnimationClip('Fly',.7,swing([['wingL',1],['wingR',-1]],.7,()=>Z,(p,k)=>k*(Math.sin(p)*.78+.42)))]};
}
function fish(){
 const G=new THREE.Group,c=mat('#ff7a3c'),w=mat('#fff0dd'),seg=[];let parent=G;const n=6;
 const prof=[.02,.3,.42,.4,.27,.13,.06];
 for(let i=0;i<n;i++){const s=new THREE.Group;s.name='seg'+i;s.position.z=i?-.34:.95;const g=new THREE.CylinderGeometry(prof[i],prof[i+1],.34,12,1,i>0&&i<n-1).rotateX(Math.PI/2).translate(0,0,-.17).scale(.55,1,1);s.add(new THREE.Mesh(g,i%2?w:c));parent.add(s);seg.push(['seg'+i,i]);parent=s}
 const t=new THREE.Mesh(plate([[0,0],[.2,.1,.5,.5,.75,.62],[.62,.2,.62,-.2,.75,-.62],[.5,-.5,.2,-.1,0,0]],.03).rotateY(Math.PI/2),c);t.position.z=-.3;parent.add(t);
 const f=new THREE.Mesh(plate([[-.35,0],[-.15,.45,.2,.3,.45,0]],.03).rotateY(Math.PI/2),c);f.position.set(0,.34,-.1);G.getObjectByName('seg2').add(f);
 return {root:G,clips:[new THREE.AnimationClip('Swim',1,swing(seg,1,()=>Y,(p,k)=>Math.sin(p-k*.75)*(.05+.055*k)))]};
}
const posed=(f,x,y)=>async()=>{const m=f(),g=new THREE.Group;g.rotation.set(x,y,0,'YXZ');g.add(m.root);return {root:g,clips:m.clips,name:'sample',missing:[]}};
const made=f=>async()=>({...f(),name:'sample',missing:[]});
export const SAMPLES={
 human:{label:'人',load:file('human.glb')},
 crowdHuman:{label:'人',load:file('crowd-human.glb')},
 fox:{label:'狐',load:turned('fox.glb',-1.05),credit:'狐の動き: tomkranis（CC BY 4.0）'},
 crowdFox:{label:'狐',load:file('fox.glb'),credit:'狐の動き: tomkranis（CC BY 4.0）'},
 robot:{label:'ロボット',load:file('robot.glb')},
 building:{label:'洋館',load:wrap(buildingGroup)},
 heart:{label:'ハート',load:single(heart,'#ff3d6e')},
 sphere:{label:'球',load:single(()=>new THREE.IcosahedronGeometry(1,24),'#d8dee8')},
 knot:{label:'結び目',load:single(()=>new THREE.TorusKnotGeometry(1,.32,260,28),'#d8b45a')},
 diamond:{label:'宝石',load:single(diamond,'#bfe9ff')},
 cube:{label:'箱',load:single(()=>new THREE.BoxGeometry(1,1,1,12,12,12),'#c9ced8')},
 bird:{label:'鳥',load:posed(bird,.55,.7)},butterfly:{label:'蝶',load:posed(butterfly,.95,.35)},fish:{label:'魚',load:posed(fish,.1,1.25)},
 crowdBird:{label:'鳥',load:made(bird)},crowdButterfly:{label:'蝶',load:made(butterfly)},crowdFish:{label:'魚',load:made(fish)}
};
export const pickSamples=(...ids)=>Object.fromEntries(ids.map(i=>[i,SAMPLES[i]]));
