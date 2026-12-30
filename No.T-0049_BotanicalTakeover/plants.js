// 葉と花の形。どれも計算で作る
import {THREE,TAU,clamp,lerp} from './base/kit.js?v=20261231-11';
const G=(P,I,A)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(I);for(const [k,[a,n]] of Object.entries(A||{}))g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),n));g.computeVertexNormals();return g};
export const LEAVES={ivy:'蔦',oval:'丸い葉',maple:'もみじ',monstera:'モンステラ',long:'細長い葉',heart:'ハート形'};
// 葉は原点から+yへ伸び、長さはおよそ1。輪郭を中心線と結んで面にする
export function leaf(kind){
 const O=[];const half=(f,n=22)=>{for(let i=0;i<=n;i++){const t=i/n;O.push([Math.max(0,f(t)),t])}};
 if(kind==='oval')half(t=>.42*Math.sin(Math.PI*t**.8)**.85);if(kind==='long')half(t=>.13*Math.sin(Math.PI*t**.7));if(kind==='heart')half(t=>.52*Math.sin(Math.PI*Math.min(1,t*.93+.07)**.62)**.8*(1-t*.12));
 if(O.length){const P=[],I=[],U=[],n=O.length;for(const [x,t] of O)for(const k of [-1,-.5,0,.5,1]){const X=x*k;P.push(X,t-(kind==='heart'?.12*Math.abs(k)*(1-t)**3:0),-.28*Math.abs(X)**1.3*(k?1:0)+.16*Math.sin(t*Math.PI)-.12*t*t);U.push(k*.5+.5,t)}for(let i=0;i<n-1;i++)for(let j=0;j<4;j++){const a=i*5+j;I.push(a,a+1,a+6,a,a+6,a+5)}return G(P,I,{uv:[U,2]})}
 // 掌の形の葉。中心から放射状に
 const lobes={ivy:[[-2.15,.5],[-1.08,.72],[0,1],[1.08,.72],[2.15,.5]],maple:[[-2.3,.42],[-1.5,.74],[-.72,.95],[0,1.05],[.72,.95],[1.5,.74],[2.3,.42]],monstera:[]}[kind],P=[0,.28,.05],I=[],U=[.5,.28],n=kind==='monstera'?84:kind==='maple'?98:60,cy=.28;
 for(let ring=1;ring<=2;ring++)for(let i=0;i<=n;i++){const a=-Math.PI+TAU*i/n;let R;if(kind==='monstera'){R=.44+.24*Math.cos(a)+.08*Math.cos(2*a);const s=Math.abs(Math.sin(a*6.5));if(Math.abs(a)>.35&&Math.abs(a)<2.6)R*=.55+.45*Math.min(1,s*2.2);if(Math.abs(a)>2.8)R*=.65}else{R=.2;for(const [b,l] of lobes){const d=Math.abs(a-b),w=kind==='maple'?.44:.66;R=Math.max(R,l*.7*(1-clamp(d/w)**(kind==='maple'?1.05:1.5))+.17)}if(Math.abs(a)>2.75)R*=.6}R*=ring/2;const x=Math.sin(a)*R,y=cy+Math.cos(a)*R;P.push(x,y,.05-.22*R*R*(1+.5*Math.cos(a*2))-(ring===2?.03:0));U.push(x+.5,y)}
 for(let i=1;i<=n;i++){const b=n+1;I.push(0,i+1,i);I.push(i,i+1,b+i+1,i,b+i+1,b+i)}return G(P,I,{uv:[U,2]});
}
export const FLOWERS={sakura:'桜',daisy:'ひな菊',rose:'バラ',morning:'朝顔',cosmos:'コスモス',bell:'藤の小花'};
const F={sakura:[[5,.5,.46,.12,.25,1]],daisy:[[17,.5,.13,0,.15,0],[13,.42,.12,0,.35,0]],rose:[[6,.5,.62,-.1,.35,0],[5,.4,.55,-.1,.75,0],[4,.29,.45,-.1,1.05,0],[3,.19,.36,-.1,1.3,0]],cosmos:[[8,.5,.33,.05,.12,1]],bell:[[3,.5,.6,0,.55,0],[2,.36,.55,0,1,0]]};
// aP: 花びらの向き・開いたときの起き上がり・段
export function flower(kind){
 const P=[],I=[],U=[],A=[];
 if(kind==='morning'){const n=40,m=8;for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const t=i/m,a=j/n*TAU,R=.06+.44*t**1.7*(1+.035*Math.cos(a*5)*t);P.push(Math.cos(a)*R,Math.sin(a)*R,.4*t**.8-.13*t**7);U.push(.5+.03*Math.cos(a*5),t);A.push(0,0,2)}for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j;I.push(a,a+1,a+n+2,a,a+n+2,a+n+1)}}
 else for(const [L,[n,len,wd,bend,tilt,notch]] of (F[kind]||F.sakura).entries())for(let k=0;k<n;k++){const b=P.length/3,a=(k+(L%2)*.5)/n*TAU+L*.3,q=6,w=4;for(let i=0;i<=q;i++)for(let j=0;j<=w;j++){const t=i/q,u=j/w*2-1,W=wd*len*2*Math.sin(Math.PI*(.12+.76*t)**(kind==='daisy'?.75:1.25)),nt=notch&&i===q?-(1-Math.abs(u))*.1:0;P.push(u*W*.5,.03+len*t+nt*len-(u*u)*t*.1*len,.12*len*Math.sin(t*2.4)*(1-bend*3)+u*u*W*.16);U.push(j/w,t);A.push(a,tilt,L*.22)}for(let i=0;i<q;i++)for(let j=0;j<w;j++){const v=b+i*(w+1)+j;I.push(v,v+1,v+w+2,v,v+w+2,v+w+1)}}
 // しべ
 if(['sakura','daisy','cosmos'].includes(kind)){const R=kind==='daisy'?.15:kind==='cosmos'?.09:.055,b=P.length/3,q=5,n=14;for(let i=0;i<=q;i++)for(let j=0;j<=n;j++){const t=i/q*Math.PI*.55,a=j/n*TAU;P.push(Math.sin(t)*Math.cos(a)*R,Math.sin(t)*Math.sin(a)*R,Math.cos(t)*R*.75+.03);U.push(.5,-1);A.push(0,0,1)}for(let i=0;i<q;i++)for(let j=0;j<n;j++){const v=b+i*(n+1)+j;I.push(v,v+n+1,v+n+2,v,v+n+2,v+1)}}
 return G(P,I,{uv:[U,2],aP:[A,3]});
}
// 蔓の管。先端ほど細く、時刻つき
export function vineGeometry(vines,H,sides,r){
 const P=[],N=[],A=[],I=[];for(const v of vines){const n=v.P.length,ph=r()*9,rnd=r(),base=P.length/3,dir=i=>{const a=v.P[Math.max(0,i-1)],b=v.P[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l]};
  for(let i=0;i<n;i++){const [x,y,t,R]=v.P[i],[dx,dy]=dir(i),lift=v.thin?H*.02*Math.sin(i/n*2.5):H*.006*(1+Math.sin(ph+i*.35))*Math.min(1,i/6),z=R*.7+lift+(v.gen?.004*H:0);for(let j=0;j<sides;j++){const a=j/sides*TAU,cx=-dy*Math.cos(a),cy=dx*Math.cos(a),cz=Math.sin(a);P.push(x,y,z);N.push(cx,cy,cz);A.push(t,R,rnd,i*.35+ph)}}
  for(let i=0;i<n-1;i++)for(let j=0;j<sides;j++){const a=base+i*sides+j,b=base+i*sides+(j+1)%sides;I.push(a,b,b+sides,a,b+sides,a+sides)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));g.setAttribute('aV',new THREE.BufferAttribute(new Float32Array(A),4));g.setIndex(I);return g;
}
// 読み込んだ植物を1つの形にまとめ、付け根を原点、大きさを1にそろえる
export function assetGeometry(model){
 const P=[],U=[],C=[],v=new THREE.Vector3;let map=null;model.root.updateMatrixWorld(true);model.root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,u=o.geometry.attributes.uv,x=o.geometry.index,m=[].concat(o.material)[0],col=m?.color||new THREE.Color(1,1,1),n=x?x.count:p.count;if(m?.map&&!map)map=m.map;for(let i=0;i<n;i++){const k=x?x.getX(i):i;o.getVertexPosition(k,v).applyMatrix4(o.matrixWorld);P.push(v.x,v.y,v.z);U.push(u?u.getX(k):0,u?u.getY(k):0);C.push(col.r,col.g,col.b)}});
 if(P.length>3*60000)throw Error('植物のモデルが大きすぎます。2万面までに減らしてください');
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C),3));g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new THREE.Vector3),k=1/Math.max(s.x,s.y,s.z,1e-6);g.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);g.scale(k,k,k);g.computeVertexNormals();g.setAttribute('aP',new THREE.BufferAttribute(new Float32Array(P.length).fill(0).map((_,i)=>i%3===2?3:0),3));return {geo:g,map};
}
