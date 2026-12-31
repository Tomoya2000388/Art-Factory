// 3Dの作品の道具。K.space(a,{fov,distance,yaw,pitch}) で場面を1つ作る。描いた絵は2Dの画面へ写すので、光のにじみ・画像保存・動画は2Dの作品と同じに働く。
// WebGLの画面は全部で1つを使い回す（ギャラリーや見本の小さな絵で増えすぎないように）。
import * as THREE from '../../No.0000_Home/support/vendor/three.r170.module.min.js';
export {THREE};
let gl;const shared=()=>{if(!gl){gl=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});gl.setPixelRatio(1);gl.outputColorSpace=THREE.SRGBColorSpace;gl.setClearColor(0,0)}return gl};
export function space(a,{fov=40,distance=4,yaw=0,pitch=0,min=.3,max=20,orbit=true,limit=1.45}={}){
 const scene=new THREE.Scene,camera=new THREE.PerspectiveCamera(fov,1,.01,200),view={yaw,pitch,distance,target:new THREE.Vector3};let to={yaw,pitch,distance},last=null;const ids=new Map;let pinch=0;
 const o={THREE,scene,camera,view,
  // 指でなぞると回る。2本の指でつまむと近づく。作品の down / move / up からそのまま呼ぶ
  down(x,y,id=0){ids.set(id,[x,y]);last=ids.size===1?[x,y]:null;pinch=0},
  move(x,y,id=0){if(!ids.has(id)||!orbit)return;ids.set(id,[x,y]);if(ids.size===2){const [p,q]=[...ids.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pinch)to.distance=Math.min(max,Math.max(min,to.distance*pinch/d));pinch=d;return}
   if(last){to.yaw-=(x-last[0])*1.6;to.pitch=Math.min(limit,Math.max(-limit,to.pitch+(y-last[1])*1.3))}last=[x,y]},
  up(id=0){ids.delete(id);last=null;pinch=0},
  wheel(d){to.distance=Math.min(max,Math.max(min,to.distance*Math.exp(d*.001)))},
  turn(y,p=0){to.yaw+=y;to.pitch+=p},set(n){Object.assign(to,n);Object.assign(view,n)},
  step(dt){const k=1-Math.exp(-dt*8);for(const n of['yaw','pitch','distance'])view[n]+=(to[n]-view[n])*k},
  // 短い辺に合わせて画角を決めるので、縦長の画面でも形がはみ出さない
  place(){const asp=a.w/a.h;camera.aspect=asp;camera.fov=asp>=1?fov:THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(fov/2))/asp));camera.updateProjectionMatrix();
   const {yaw:y,pitch:p,distance:d,target:t}=view;camera.position.set(t.x+d*Math.sin(y)*Math.cos(p),t.y+d*Math.sin(p),t.z+d*Math.cos(y)*Math.cos(p));camera.lookAt(t)},
  render(g){const r=shared(),w=a.px[0],h=a.px[1],s=r.getSize(new THREE.Vector2);if(s.x!==w||s.y!==h)r.setSize(w,h,false);o.place();r.render(scene,camera);g.drawImage(r.domElement,-a.w,-a.h,a.w*2,a.h*2)},
  // 3Dの点が画面のどこに見えるか（補助の文字を置く時に使う）
  at(x,y,z){const v=new THREE.Vector3(x,y,z).project(camera);return[v.x*a.w,-v.y*a.h,v.z<1]},
  dispose(){scene.traverse(m=>{m.geometry?.dispose();for(const x of[].concat(m.material||[]))x.dispose()})}};
 o.place();return o;
}
