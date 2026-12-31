// 登場するキャラクター。計算で作る人形（忍者・猫・猿など）と、読み込んだモデルを、同じ動きの名前で動かす
import {THREE,TAU,clamp,lerp,smooth} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-13';
import {Solid} from './solid.js?v=20261231-13';
import {clone} from '../No.0000_Home/studio/architecture/vendor/SkeletonUtils.js';
const V3=THREE.Vector3,s=Math.sin,cs=Math.cos,PI=Math.PI,M4=THREE.Matrix4;
// 壁の奥（z<0）にある部分は、いまいる窓の範囲だけに見せる
export function windowClip(m,u){m.onBeforeCompile=o=>{Object.assign(o.uniforms,u);o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>','#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;uniform vec4 uWin;uniform float uLit;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vWp.z<0.){vec3 e=cameraPosition;vec2 h=e.xy+(vWp.xy-e.xy)*(e.z/(e.z-vWp.z));if(h.x<uWin.x||h.x>uWin.y||h.y<uWin.z||h.y>uWin.w)discard;}').replace('#include <opaque_fragment>','if(vWp.z<0.)outgoingLight*=mix(1.,uLit,smoothstep(0.,.25,-vWp.z));\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'winClip';return m}
export const clipUniforms=()=>({uWin:{value:new THREE.Vector4(-1e6,1e6,-1e6,1e6)},uLit:{value:1}});

// ---------- 姿勢。[前傾,横の傾き,腰の高さ, 左もも,左ひざ,右もも,右ひざ, 左腕前,左腕横,左ひじ, 右腕前,右腕横,右ひじ, 頭の左右,頭の上下] ----------
// p=周期（1で1歩ぶんの往復）、k=この動作の進み 0〜1、b=拍
export const POSES={
 idle:(p,k)=>[0,0,-.004*s(p*TAU*.5),.04,.04,-.04,.04,.06,.12,.2,.06,.12,.2,.5*s(p*TAU*.25),0],
 walk:p=>{const a=p*TAU,q=s(a);return [.07,.03*q,-.02+.02*Math.abs(cs(a)),.55*q,.75*Math.max(0,cs(a))+.08,-.55*q,.75*Math.max(0,-cs(a))+.08,-.55*q,.1,.45,.55*q,.1,.45,0,0]},
 run:p=>{const a=p*TAU,q=s(a);return [.3,.04*q,-.03+.06*Math.abs(cs(a)),.95*q+.15,1.5*Math.max(0,cs(a+.4))+.2,-.95*q+.15,1.5*Math.max(0,-cs(a+.4))+.2,-1*q,.12,1.5,1*q,.12,1.5,0,-.1]},
 sneak:p=>{const a=p*TAU,q=s(a);return [.42,.05*q,-.085+.02*Math.abs(cs(a)),.75*q+.55,.9+.5*Math.max(0,cs(a)),-.75*q+.55,.9+.5*Math.max(0,-cs(a)),.9+.2*q,.25,1.3,.9-.2*q,.25,1.3,.35*s(a*.5),-.3]},
 naruto:p=>{const a=p*TAU,q=s(a);return [.55,0,-.05+.05*Math.abs(cs(a)),1*q+.3,1.6*Math.max(0,cs(a+.4))+.2,-1*q+.3,1.6*Math.max(0,-cs(a+.4))+.2,-1.1,.35,.05,-1.1,.35,.05,0,-.45]},
 climb:p=>{const a=p*TAU,q=s(a);return [.05,.08*q,0,1.25+.45*q,1.7+.35*q,1.25-.45*q,1.7-.35*q,2.55+.35*q,.3,.5-.35*q,2.55-.35*q,.3,.5+.35*q,.25*s(a*.5),-.5]},
 jump:(p,k)=>{const c=1-smooth(0,.16,k)+smooth(.86,.95,k)*(1-.8*smooth(.95,1,k)),u=1-c,e=s(k*PI);return [.45*c+.22*u,0,-.13*c,1.05*c+u*(1.15-.5*k),1.8*c+u*(1.3-.5*k),1.05*c+u*(-.45+1.1*k),1.8*c+u*(.5+.2*k),-.8*c+u*(2.3-1.2*k),.25+.35*e,.3,-.8*c+u*(1.9-.9*k),.35+.45*e,.3,0,-.1]},
 spin:(p,k)=>{const c=1-smooth(0,.16,k)+smooth(.86,.97,k),u=1-c;return [.5*c+.8*u,0,-.13*c+.05*u,1.05*c+2*u,1.8*c+2.2*u,1.05*c+2*u,1.8*c+2.2*u,-.8*c+1.4*u,.2,.3+1.4*u,-.8*c+1.4*u,.2,.3+1.4*u,0,.2]},
 vault:(p,k)=>{const e=s(k*PI);return [.25*e,.0,-.03*e,1.5*e,1.5*e,1.1*s(clamp(k*1.3-.3)*PI),1.4*s(clamp(k*1.3-.3)*PI),.7*e,.25,.3,.7*e,.25,.3,0,0]},
 peek:(p,k)=>[.16,.1*s(p*TAU*.5),0,.05,.1,-.05,.1,1.15,.35,1.25,1.15,.35,1.25,.75*s(p*TAU*.5),.05],
 wave:p=>[-.04,.06*s(p*TAU),0,.05,.05,-.05,.05,.15,.15,.3,.25,2.45+.4*s(p*TAU*2),.35,.15*s(p*TAU),-.05],
 cheer:p=>{const q=Math.abs(s(p*TAU));return [-.05,0,-.05+.09*q,.25*(1-q),.5*(1-q),.25*(1-q),.5*(1-q),.4,2.5+.25*q,.2,.4,2.5+.25*q,.2,0,-.15]},
 dance:p=>{const a=p*TAU,q=s(a);return [.1*q,.12*s(a*.5),-.045*Math.abs(q),.5*Math.max(0,q),.95*Math.max(0,q),.5*Math.max(0,-q),.95*Math.max(0,-q),1.1+.9*s(a*.5),.5+.4*s(a*.5+1),1.2+.6*q,1.1-.9*s(a*.5),.5+.4*cs(a*.5),1.2-.6*q,.4*s(a*.5),.15*q]},
 sit:p=>[-.02,.03*s(p*TAU*.25),0,1.52,1.45+.35*s(p*TAU*.5),1.52,1.45-.35*s(p*TAU*.5),.45,.25,.35,.45,.25,.35,.6*s(p*TAU*.25),0],
 hang:p=>{const q=s(p*TAU);return [.05,.12*q,0,.15+.25*q,.4,.15-.25*q,.4,2.95,.12,.1,2.95,.12,.1,.2*q,-.3]},
 wipe:p=>{const a=p*TAU;return [.1,.06*s(a),0,.35,.5,.2,.4,2.75,.15,.25,1.75+.55*s(a),.25+.5*cs(a),.35,.3*cs(a),-.15]},
 hide:()=>[.5,0,-.1,1.2,1.9,1.2,1.9,1.2,.2,1.5,1.2,.2,1.5,0,0],
 fly:p=>[.35,.12*s(p*TAU*.5),.03*s(p*TAU),-.2,.3,-.35,.4,1.2+.2*s(p*TAU),.4,.4,1.2-.2*s(p*TAU),.4,.4,.2*s(p*TAU*.5),-.2]
};
// ---------- 人形の部品（身長1、足元が原点） ----------
const L={hip:.36,thigh:.175,shin:.165,torso:.25,arm:.15,fore:.14};
const KINDS={
 ninja:{skin:'#e8b890',body:['#262a38','#3a2438','#1f3a3a'],leg:null,run:'naruto',jump:'spin',head(o,c){o.ball(0,.15,0,.15,c.body,{n:20}).ball(0,.165,.03,.133,c.skin,{sy:.42,n:18}).ring(0,.215,0,.146,.018,'#d8dce4',{r:[PI/2,0,0],g:1});eyes(o,.06,.17,.148,.022,1.25);o.ball(0,.235,-.14,.035,'#c8283a',{n:8})},torso(o,c){o.cyl(0,.03,0,.088,.035,'#c8283a',{n:14});o.rod([-.07,.24,.05],[.06,.05,.07],.014,'#c8283a')},scarf:'#d8283c'},
 kid:{skin:['#f3cda6','#c98d62','#8a5a3c','#ffdcc0'],body:['#e8574a','#3f8fd0','#f0b83a','#58b06a','#9a68d0','#f08ab0'],leg:['#2f4166','#5a4636','#7a8590'],head(o,c){o.ball(0,.15,0,.15,c.skin,{n:20});o.ball(0,.185,-.022,.153,c.hair,{n:18,sy:.92}).ball(-.06,.255,.075,.06,c.hair,{n:9}).ball(.04,.27,.075,.07,c.hair,{n:9});eyes(o,.055,.135,.14,.022);o.ball(0,.105,.15,.012,'#d88a78',{n:7});for(const a of [-1,1])o.ball(a*.095,.1,.115,.022,'#f09a90',{n:8,sz:.4})}},
 thief:{skin:'#f0c8a0',body:['#f4f2ea'],stripe:'#2a2c34',leg:['#30343f'],head(o,c){o.ball(0,.15,0,.15,c.skin,{n:20}).ball(0,.15,.018,.142,'#22242c',{sy:.32,n:18}).ball(0,.225,-.01,.15,'#30343f',{sy:.62,n:18}).cyl(0,.205,.09,.09,.018,'#30343f',{n:16});eyes(o,.055,.15,.148,.02,1,'#ffffff');for(let i=0;i<9;i++)o.ball((i-4)*.018,.072+.004*Math.abs(i-4),.128-.003*Math.abs(i-4),.012,'#6a5240',{n:5})},torso(o){o.ball(.02,.17,-.15,.135,'#c8a468',{sy:1.15,n:16}).ball(.02,.325,-.12,.035,'#a88448',{n:8}).ring(.02,.29,-.12,.035,.01,'#7a5a30',{r:[PI/2,0,0]})}},
 police:{skin:'#eebf98',body:['#2f56b0'],leg:['#22356a'],head(o,c){o.ball(0,.15,0,.15,c.skin,{n:20}).cyl(0,.26,0,.13,.085,'#22408a',{top:1.25,n:20}).cyl(0,.215,.05,.14,.018,'#16182a',{n:18}).ball(0,.265,.14,.024,'#f4cf4a',{n:8,g:1});eyes(o,.055,.14,.14,.021);o.ball(0,.092,.135,.045,'#4a3020',{sy:.35,n:10})},torso(o){o.cyl(0,.035,0,.092,.03,'#16182a',{n:14}).ball(-.045,.2,.085,.016,'#f4cf4a',{n:7,g:1})}},
 monkey:{skin:'#eab98a',body:['#7a4a2c','#8a5a38','#5c3a26'],leg:null,arm:1.35,tail:1,hand:'#eab98a',head(o,c){o.ball(0,.15,0,.145,c.body,{n:20}).ball(0,.165,.045,.11,c.skin,{n:16,sy:.8}).ball(0,.095,.075,.085,c.skin,{n:14,sy:.72});for(const a of [-1,1])o.ball(a*.15,.155,0,.052,c.body,{n:12,sz:.5}).ball(a*.152,.155,.018,.034,c.skin,{n:10,sz:.5});eyes(o,.042,.175,.142,.021);o.ball(0,.115,.155,.012,'#5a3020',{n:6}).ball(0,.075,.146,.04,'#7a2a28',{sy:.32,n:10,sz:.5})},torso(o,c){o.ball(0,.12,.045,.075,c.skin,{sy:1.35,n:14})}},
 nyan:{skin:'#fff4e4',body:['#f29a3c','#5a5f6c','#f4efe6','#30323c'],leg:null,tail:1,hand:'#fff4e4',head(o,c){o.ball(0,.15,0,.155,c.body,{n:20,sx:1.08}).ball(0,.1,.085,.075,c.skin,{n:14,sx:1.3,sy:.75});for(const a of [-1,1])o.rod([a*.09,.24,0],[a*.125,.35,0],.055,c.body,{top:.05,n:6}).rod([a*.092,.245,.02],[a*.122,.325,.018],.034,'#f5a0a8',{top:.05,n:6});eyes(o,.062,.17,.145,.03,1.25);o.ball(0,.125,.162,.014,'#e87a88',{n:7});for(const a of [-1,1])for(const e of [-.02,.012])o.rod([a*.06,.105+e*.3,.14],[a*.2,.11+e*1.8,.11],.003,'#ffffff',{n:4})},torso(o,c){o.ball(0,.12,.04,.075,c.skin,{sy:1.3,n:14})}}
};
function eyes(o,x,y,z,r,sy=1.3,white){for(const a of [-1,1]){if(white)o.ball(a*x,y,z-.004,r*1.3,white,{n:10,sz:.5});o.ball(a*x,y,z,r,'#15161c',{n:10,sy,sz:.55,g:1}).ball(a*x+r*.3,y+r*.5,z+r*.5,r*.32,'#ffffff',{n:6})}}
const cache=new Map;
function parts(kind,c){ // 部品ごとの形。色の組み合わせごとに使い回す
 const key=kind+JSON.stringify(c);if(cache.has(key))return cache.get(key);const K=KINDS[kind],P={},mk=(n,f)=>{const o=new Solid;f(o);const g=o.build();g.userData.keep=true;P[n]=g},pants=c.leg||c.body,hand=K.hand||c.skin,al=K.arm||1;
 mk('torso',o=>{o.rod([0,-.02,0],[0,L.torso*.62,0],.088,c.body,{n:16,top:.92}).ball(0,L.torso*.66,0,.086,c.body,{n:16,sx:1.1}).ball(0,-.015,0,.09,pants,{n:16,sy:.75}).rod([0,L.torso*.8,0],[0,L.torso+.03,0],.04,c.skin,{n:10});if(K.stripe)for(let i=0;i<4;i++)o.cyl(0,.03+i*.045,0,.0925-.002*i,.02,K.stripe,{n:18});K.torso?.(o,c)});
 mk('head',o=>K.head(o,c));
 mk('arm',o=>o.ball(0,0,0,.042,c.body,{n:10}).rod([0,0,0],[0,-L.arm*al,0],.038,c.body,{n:10,top:1.05}));mk('fore',o=>o.ball(0,0,0,.038,c.body,{n:10}).rod([0,0,0],[0,-L.fore*al*.8,0],.034,K.stripe||c.body,{n:10,top:1.1}).ball(0,-L.fore*al,0,.043,hand,{n:12}));
 mk('thigh',o=>o.ball(0,0,0,.055,pants,{n:10}).rod([0,0,0],[0,-L.thigh,0],.046,pants,{n:10,top:1.15}));mk('shin',o=>o.ball(0,0,0,.047,pants,{n:10}).rod([0,0,0],[0,-L.shin+.02,0],.038,pants,{n:10,top:1.15}).ball(0,-L.shin+.012,.028,.05,c.shoe,{n:12,sy:.6,sz:1.5}));
 if(K.tail)for(let i=0;i<5;i++)mk('tail'+i,o=>o.ball(0,0,0,.028-.002*i,c.body,{n:8}).rod([0,0,0],[0,0,-.085],.028-.002*i,c.body,{n:8,top:.95}).ball(0,0,-.085,.026-.002*i,c.body,{n:8}));
 if(K.scarf)for(let i=0;i<4;i++)mk('tail'+i,o=>{for(const a of [-1,1])o.box(a*.02,0,-.045,.03,.012,.1,K.scarf,{r:[0,a*.12,0]})});
 cache.set(key,P);return P;
}
export function puppet(kind,rnd,opt={}){
 const K=KINDS[kind],k=a=>Array.isArray(a)?a[Math.floor(rnd()*a.length)%a.length]:a,body=opt.color||k(K.body),c={skin:k(K.skin),body,leg:K.leg?k(K.leg):null,hair:k(['#2a1c14','#6a3c1c','#c9964a','#141218']),shoe:kind==='monkey'?'#eab98a':kind==='nyan'?'#fff4e4':k(['#30242a','#f4f0e8','#c8402f'])},P=parts(kind,c),u=clipUniforms(),mat=windowClip(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,envMapIntensity:.55}),u),root=new THREE.Group,G=()=>new THREE.Group,mesh=(g,p)=>{const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;p.add(m);return m},al=K.arm||1;
 const hip=G();root.add(hip);const spine=G();hip.add(spine);mesh(P.torso,spine);const head=G();head.position.y=L.torso;mesh(P.head,head);spine.add(head);
 const limb=(a,b,x,y,len,par)=>{const A=G(),B=G();A.position.set(x,y,0);B.position.y=-len;mesh(P[a],A);mesh(P[b],B);A.add(B);par.add(A);return [A,B]},la=limb('arm','fore',-.115,L.torso*.72,L.arm*al,spine),ra=limb('arm','fore',.115,L.torso*.72,L.arm*al,spine),ll=limb('thigh','shin',-.05,-.02,L.thigh,hip),rl=limb('thigh','shin',.05,-.02,L.thigh,hip),tail=[];
 {let par=K.tail?hip:K.scarf?spine:null,n=K.tail?5:4;if(par)for(let i=0;i<n;i++){const t=G();if(i)t.position.z=-.085;else t.position.set(0,K.scarf?L.torso*1.02:0,-.075);mesh(P['tail'+i],t);par.add(t);par=t;tail.push(t)}}
 return {root,u,kind,runAct:K.run||'run',jumpAct:K.jump||'jump',pose(A,t,o){ // A: 15個の角度
  hip.position.y=L.hip+A[2];hip.rotation.set(o.flip||0,0,A[1]*.5,'XYZ');spine.rotation.set(A[0],0,A[1]);head.rotation.set(A[14]-A[0]*.6,clamp(A[13],-1.2,1.2),-A[1]*.6,'YXZ');
  ll[0].rotation.x=-A[3];ll[1].rotation.x=A[4];rl[0].rotation.x=-A[5];rl[1].rotation.x=A[6];la[0].rotation.set(-A[7],0,-A[8],'ZXY');la[1].rotation.x=-A[9];ra[0].rotation.set(-A[10],0,A[11],'ZXY');ra[1].rotation.x=-A[12];
  tail.forEach((v,i)=>v.rotation.set(K.scarf?(i?0:-.9+Math.min(1.1,o.speed*.9))+.16*s(t*TAU*(o.speed>.2?2:.5)-i*.9)*(1+i*.4):(i?-.32:.75)+.1*s(t*TAU*.5-i),(K.scarf?.12:.3)*s(t*TAU*.5-i*.7),0));
 },sole:L.hip};
}
// ---------- 四つ足の猫 ----------
const QP={ // [体の上下,前後の傾き,前左もも,ひざ,前右,ひざ,後左,ひざ,後右,ひざ,頭の左右,頭の上下,しっぽ]
 walk:p=>{const a=p*TAU,l=o=>[.5*s(a+o),.55*Math.max(0,cs(a+o))];return [.01*Math.abs(cs(a)),0,...l(0),...l(PI),...l(PI*1.25),...l(PI*.25),0,0,.6]},
 run:p=>{const a=p*TAU,f=s(a),b=s(a+2.2);return [.05*cs(a),.16*cs(a+.6),1*f,.6*Math.max(0,cs(a)),1*f-.2,.6*Math.max(0,cs(a)),1*b,.7*Math.max(0,cs(a+2.2)),1*b-.2,.7*Math.max(0,cs(a+2.2)),0,-.1,.1]},
 idle:p=>[0,0,0,0,0,0,0,0,0,0,.7*s(p*TAU*.25),.1*s(p*TAU*.5),.9],
 sit:p=>[-.1,-.62,.55,0,.55,0,1.75,1.9,1.75,1.9,.8*s(p*TAU*.25),.45+.1*s(p*TAU*.5),.1],
 jump:(p,k)=>{const c=1-smooth(0,.18,k)+smooth(.86,.95,k)*(1-.8*smooth(.95,1,k)),u=1-c;return [-.08*c,u*(-.5+1*k),.5*c+u*(1.3-.5*k),.9*c,.5*c+u*(1.15-.5*k),.9*c,.8*c-u*1.1*(1-k),1.4*c,.8*c-u*.95*(1-k),1.4*c,0,-.1,.2]},
 climb:p=>{const a=p*TAU,q=s(a);return [0,-1.45,1.2+.4*q,.4,1.2-.4*q,.4,.9-.4*q,1.2,.9+.4*q,1.2,.3*s(a*.5),.6,1.2]}
};QP.sneak=QP.walk;QP.naruto=QP.run;QP.vault=QP.jump;QP.spin=QP.jump;QP.peek=QP.sit;QP.wave=QP.sit;QP.cheer=QP.sit;QP.dance=QP.sit;QP.hang=QP.climb;QP.wipe=QP.sit;QP.fly=QP.jump;QP.hide=QP.sit;
let quadGeo=new Map;
export function neko(rnd,opt={}){
 const col=opt.color||['#f0a04a','#5c6070','#f6f0e6','#23242c','#c9a884'][Math.floor(rnd()*5)],W='#fff6ea';if(!quadGeo.has(col)){const mk=f=>{const o=new Solid;f(o);const g=o.build();g.userData.keep=true;return g},st=new THREE.Color(col).multiplyScalar(.62);quadGeo.set(col,{body:mk(o=>{o.ball(0,0,.13,.115,col,{sy:1.02,sz:1.35,n:18}).ball(0,-.005,-.13,.12,col,{sz:1.4,n:18}).ball(0,.0,0,.112,col,{sz:1.6,n:18}).ball(0,-.05,.2,.075,W,{n:12});for(let i=0;i<5;i++)o.ring(0,.004,-.22+i*.085,.108,.012,'#'+st.getHexString(),{n:18})}),head:mk(o=>{o.ball(0,.02,.05,.118,col,{n:20,sx:1.12}).ball(0,-.02,.12,.055,W,{n:14,sx:1.35,sy:.8});for(const a of [-1,1])o.rod([a*.07,.09,.03],[a*.098,.185,.02],.045,col,{top:.05,n:6}).rod([a*.072,.095,.045],[a*.095,.165,.034],.027,'#f5a0a8',{top:.05,n:6});eyes(o,.05,.035,.142,.024,1.2);o.ball(0,-.003,.17,.011,'#e87a88',{n:7});for(const a of [-1,1])for(const e of [-.02,.012])o.rod([a*.05,-.015+e*.3,.15],[a*.17,-.01+e*1.8,.12],.0025,'#ffffff',{n:4})}),up:mk(o=>o.ball(0,0,0,.05,col,{n:10}).rod([0,0,0],[0,-.12,0],.04,col,{n:10,top:1.2})),lo:mk(o=>o.ball(0,0,0,.035,col,{n:9}).rod([0,0,0],[0,-.11,0],.03,col,{n:9}).ball(0,-.118,.014,.037,W,{n:10,sy:.7,sz:1.25})),tail:mk(o=>o.ball(0,0,0,.026,col,{n:8}).rod([0,0,0],[0,0,-.085],.025,col,{n:8}).ball(0,0,-.085,.025,col,{n:8}))})}
 const P=quadGeo.get(col),u=clipUniforms(),mat=windowClip(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,envMapIntensity:.5}),u),root=new THREE.Group,G=()=>new THREE.Group,mesh=(g,p)=>{const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;p.add(m)},b=G();root.add(b);mesh(P.body,b);const h=G();h.position.set(0,.09,.27);mesh(P.head,h);b.add(h);const legs=[[-.06,.19],[.06,.19],[-.06,-.21],[.06,-.21]].map(([x,z])=>{const A=G(),B=G();A.position.set(x,-.05,z);B.position.y=-.12;mesh(P.up,A);mesh(P.lo,B);A.add(B);b.add(A);return [A,B]}),tail=[];let par=b;for(let i=0;i<6;i++){const t=G();t.position.set(0,i?0:.05,i?-.082:-.27);mesh(P.tail,t);par.add(t);par=t;tail.push(t)}
 return {root,u,kind:'neko',quad:true,runAct:'run',jumpAct:'jump',poses:QP,pose(A,t){b.position.y=.3+A[0];b.rotation.x=A[1];legs.forEach((l,i)=>{l[0].rotation.x=-A[2+i*2]-A[1]*(Math.abs(A[1])<.8?1:0);l[1].rotation.x=(i<2?1:1)*A[3+i*2]});h.rotation.set(-A[11]-A[1]*(Math.abs(A[1])<1?.9:.4),A[10],0,'YXZ');tail.forEach((v,i)=>v.rotation.set((i?.28:A[12])+.1*s(t*TAU*.5-i*.8),.22*s(t*TAU*.5-i*.6),0))}};
}
// ---------- おばけ ----------
export function ghost(rnd,opt={}){
 const g=new THREE.SphereGeometry(.24,40,30),p=g.attributes.position,col=new THREE.Color(opt.color||'#f4f6ff');for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<0){const a=Math.atan2(z,x),q=-y/.24;const r=.24*(1+.28*q*q)+.028*s(a*7)*q;x=cs(a)*r;z=s(a)*r;y=-q*.52}p.setXYZ(i,x,y+.66,z)}g.computeVertexNormals();
 const u={...clipUniforms(),uW:{value:0}},mat=new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.22,roughness:.9,side:THREE.DoubleSide});windowClip(mat,u);const f=mat.onBeforeCompile;mat.onBeforeCompile=o=>{f(o);o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nuniform float uW;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat gw=smoothstep(.75,.1,position.y);transformed.x+=sin(uW+position.y*9.)*.05*gw;transformed.z+=cos(uW*1.+position.y*7.)*.04*gw-gw*.1;')};mat.customProgramCacheKey=()=>'ghost';
 const root=new THREE.Group,b=new THREE.Group,m=new THREE.Mesh(g,mat);m.castShadow=true;m.frustumCulled=false;b.add(m);const o=new Solid;o.ball(-.08,.74,.215,.034,'#14151d',{sy:1.5,sz:.5,n:12}).ball(.08,.74,.215,.034,'#14151d',{sy:1.5,sz:.5,n:12}).ball(0,.63,.235,.04,'#14151d',{sy:1.2,sz:.5,n:12});for(const a of [-1,1])o.ball(a*.23,.6,.1,.06,opt.color||'#f4f6ff',{n:12,sz:1.4});const e=new THREE.Mesh(o.build(),windowClip(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),u));e.frustumCulled=false;b.add(e);root.add(b);
 return {root,u,kind:'ghost',runAct:'fly',jumpAct:'fly',poses:{any:()=>[]},pose(A,t,o){u.uW.value=t*TAU;b.position.y=.05*s(t*TAU*.5);b.rotation.set(.12+o.speed*.12,0,.12*s(t*TAU*.5))}};
}
// ---------- 読み込んだモデル ----------
const MATCH={walk:[/walk/i,/run/i,/move|jog/i],run:[/run|jog|sprint/i,/walk/i],sneak:[/sneak|crouch.*walk|stealth/i,/walk/i],climb:[/climb|ladder/i,/walk/i],jump:[/^jump|jump|leap|hop/i,/run/i],vault:[/vault|climb over|jump/i,/walk/i],idle:[/idle|stand(?!ing$)|breath|wait/i,/turn|look/i],peek:[/peek|look|idle|breath/i,/turn/i],wave:[/wave|greet|hello|thumb/i,/dance|yes/i],cheer:[/cheer|thumb|victory|yes|wave/i,/dance/i],dance:[/dance|samba|hip/i,/wave/i],sit:[/^sit|sitting/i,/idle/i],hang:[/hang/i,/idle/i],wipe:[/wipe|wave|punch/i,/idle/i],fly:[/fly|swim|fall/i,/jump/i],hide:[/crouch|idle/i]};MATCH.naruto=MATCH.run;MATCH.spin=MATCH.jump;
export const clipFor=(clips,act,pick)=>{if(pick>0&&clips[pick-1])return clips[pick-1];for(const r of MATCH[act]||[]){const c=clips.find(c=>r.test(c.name));if(c)return c}return clips.find(c=>/idle|stand|breath/i.test(c.name))||clips[0]};
// 体ごと前へ進む動き（Mixamoなど）は、位置のずれを抜いて、その場の動きにする
export function inPlace(clip,root){const tr=clip.tracks.filter(t=>/\.position$/.test(t.name)&&t.times.length>1);const names=new Set;root.traverse(o=>{if(o.isBone&&!o.parent?.isBone)names.add(THREE.PropertyBinding.sanitizeNodeName(o.name))});for(const t of tr){const n=t.name.replace(/\.position$/,'').split('/').pop();if(!names.has(n)&&!/hips?$/i.test(n))continue;const v=t.values,N=v.length/3,T=t.times;for(let a=0;a<3;a++){const d=v[(N-1)*3+a]-v[a];for(let i=0;i<N;i++)v[i*3+a]-=d*(T[i]-T[0])/(T[N-1]-T[0]||1)}}return clip}
export function modelActor(src,picks={},opt={}){
 const root=new THREE.Group,turn=new THREE.Group,m=clone(src.root),u=clipUniforms(),mx=new THREE.AnimationMixer(m),acts=new Map;root.add(turn);turn.add(m);turn.rotation.y=(opt.turn||0)*PI/180;turn.scale.setScalar(src.scale);m.position.set(-src.center.x,-src.center.y+.5/src.scale,-src.center.z);
 m.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;o.castShadow=o.receiveShadow=true;const f=q=>{const x=q.clone();for(const v of Object.values(x))if(v?.isTexture)v.keep=true;x.envMapIntensity=.6;if(opt.color)x.color?.lerp(new THREE.Color(opt.color),.45);return windowClip(x,u)};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material);o.geometry=o.geometry.clone()});
 const get=act=>{const c=clipFor(src.clips,act,picks[act]||0);if(!c)return null;if(!acts.has(c)){const a=mx.clipAction(c);a.play();a.setEffectiveWeight(0);acts.set(c,a)}return [acts.get(c),c]};
 return {root,u,kind:'model',model:true,runAct:'run',jumpAct:'jump',play(list){ // [{act,w,p,k}]
  for(const a of acts.values())a.setEffectiveWeight(0);const sum=new Map;for(const q of list){const g=get(q.act);if(!g)continue;const [a,c]=g,one=/jump|leap|sit|punch|death|standing|vault/i.test(c.name),slow={walk:1,run:1,naruto:1,sneak:1,climb:1}[q.act],still=/walk|run|jog/i.test(c.name)&&!slow&&!['jump','spin','vault','fly'].includes(q.act);const w=(sum.get(a)||0)+q.w;sum.set(a,w);a.time=still?c.duration*.02:one?c.duration*(q.act==='sit'?.98:clamp(q.k,0,.98)):((q.p%1+1)%1)*c.duration*(slow?1:1);a.enabled=true;a.setEffectiveWeight(w)}mx.update(0);
 }};
}
export const POSE_OF=(a,act)=>a.poses?a.poses[act]||a.poses.any||a.poses.idle:POSES[act]||POSES.idle;
