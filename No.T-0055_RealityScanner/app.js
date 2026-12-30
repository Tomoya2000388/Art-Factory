// No.T-0055 Reality Scanner: 点群→線→面→素材→完成と、スキャンの面が通るたびに物体が組み上がる
import {createApp,fmt} from './kit/ui.js?v=20261231-10';
import {vatUniforms,setVat,vatGLSL,layerTexture,samplePoints} from './kit/model.js?v=20261231-10';
import {pickSamples} from './kit/samples.js?v=20261231-10';

const themes=[['計測の青',['#1E6BFF','#4FD8FF','#D8F6FF'],'#7FF3FF',0],['緑の端末',['#0E7A4A','#3BFF9C','#E6FFD9'],'#B7FFCB'],['琥珀',['#B5651D','#FFB347','#FFF0C4'],'#FFD98A'],['赤いレーザー',['#8A1020','#FF3B4E','#FFC2C2'],'#FF5A5A'],['紫と水色',['#6A3DFF','#C04DFF','#6EF3FF'],'#F2A6FF'],['白',['#AEB7C6','#FFFFFF'],'#FFFFFF'],['虹',['#FF4D4D','#FFC24D','#5BE37A','#4DB8FF','#A24DFF'],'#FFFFFF']];
const th=i=>({colors:themes[i][1],accent:themes[i][2]});
const looks={
 build:['建物が立ち上がる',{model:'building',...th(0),axis:'up',finish:0,wireMode:'edge',cam:[4.6,2.2,17]}],
 body:['踊る人をスキャン',{model:'human',pointN:70000,pointA:.3,...th(4),axis:'up',gap:.4,sweep:1.6,finish:2,skin:'palette',cam:[1.6,.5,15]}],
 chase:['5つの段が追いかける',{model:'fox',clip:1,...th(2),axis:'right',gap:-2.2,sweep:3.2,finish:0,plane:.5}],
 hud:['ロボットの設計図',{model:'robot',...th(1),axis:'down',alternate:true,keepWire:.35,box:.7,wireW:1.2,cam:[3.4,1.4,16.4]}],
 laser:['赤いレーザー計測',{model:'building',...th(3),axis:'right',stPoly:false,stMat:false,plane:1,pointN:160000,pointSize:.011,burst:.1,exit:'wipe',cam:[3,1.6,16.6]}],
 spot:['まだらに実体化',{model:'heart',...th(6),axis:'noise',burst:.8,facet:1,finish:1,skin:'palette',plane:0,cam:[1.5,.6,15.4]}],
 core:['中心から広がる',{model:'knot',...th(4),axis:'center',finish:1,skin:'model',facet:.8,plane:0,edge:1.6}],
 wire:['線だけで描く',{model:'human',clip:2,...th(5),stPoly:false,stMat:false,stFinal:false,wireMode:'all',wireW:.8,pointN:50000,pointA:.25,pointSize:.01,colorBy:0,glow:.7,cam:[1.6,.5,15]}]
};
const AXIS={up:0,down:1,right:2,left:3,front:4,center:5,noise:6},ST=['stPoint','stWire','stPoly','stMat','stFinal'];
const U={...vatUniforms(),uTex:{value:null},uW:{value:[0,0,0,0,0]},uX:{value:0},uSoft:{value:.1},uAxis:{value:[0,0,0,0,0]},uExt:{value:null},uEdge:{value:null},uKeep:{value:null},uWire:{value:null},uFacet:{value:1},uSkin:{value:0},uPt:{value:null},uClay:{value:null},uPart:{value:0},uPl:{value:null},uPlA:{value:0},uGrid:{value:1}};
// 段の進み具合。e[k]=k段目に届いたか（0〜1）、hot=スキャンの面に近いほど1
const STAGE=`uniform float uW[5];uniform int uAxis[5];uniform float uX,uSoft;uniform vec3 uExt,uEdge;
float coord(int a,vec3 p){vec3 q=p/uExt;return a==0?q.y*.5+.5:a==1?.5-q.y*.5:a==2?q.x*.5+.5:a==3?.5-q.x*.5:a==4?.5-q.z*.5:a==5?length(p)/length(uExt):clamp(vn(p*1.15+7.)*1.5-.25,0.,1.);}
void stages(vec3 p,out float e[5],out float hot){hot=0.;for(int k=0;k<5;k++){float c=coord(uAxis[k],p),f=uW[k]*(1.+uSoft+.02)-.01;e[k]=smoothstep(0.,1.,clamp((f-c)/uSoft,0.,1.));if(uW[k]>0.&&uW[k]<1.)hot=max(hot,exp(-abs(f-c)/uEdge.y));}
 if(uX>0.){float c=coord(uAxis[0],p),f=uX*(1.+uSoft+.02)-.01,g=1.-smoothstep(0.,1.,clamp((f-c)/uSoft,0.,1.));for(int k=0;k<5;k++)e[k]*=g;if(uX<1.)hot=max(hot,exp(-abs(f-c)/uEdge.y));}}
`;
const VS=vatGLSL()+STAGE+`
in vec3 aTri;in vec2 aUv;in vec3 aCol,aE;in float aLay,aPart;uniform float uFacet;
out vec3 vP,vN,vC,vB,vL;out vec2 vUv;flat out float vLay,vPart,vR;flat out vec3 vE,vG;
void main(){
 vec3 p0,p1,p2,n0,n1,n2;vat(int(aTri.x+.5),uFr,p0,n0);vat(int(aTri.y+.5),uFr,p1,n1);vat(int(aTri.z+.5),uFr,p2,n2);
 int c=gl_VertexID%3;vec3 p=c==0?p0:c==1?p1:p2,n=c==0?n0:c==1?n1:n2,m=(p0+p1+p2)/3.,g=normalize(cross(p1-p0,p2-p0)+1e-9);vB=vec3(c==0,c==1,c==2);
 float e[5],hot;stages(m,e,hot);float id=float(gl_VertexID/3),r=h11(id*.73+1.);
 // 面は1枚ずつ、少し浮いた所から飛んできてはまる
 float a=1.-e[2],k=uFacet*a*step(.001,e[2]);vec3 q=m+(p-m)*mix(1.,.0,clamp(k*1.2,0.,1.))+g*k*(.35+.6*r);if(e[2]>.001&&k>.0){q=m+rotAx(q-m,normalize(h31(id+3.)-.5),k*3.);}
 vL=p;vec4 w=uM*vec4(q,1.);vP=w.xyz;mat3 M=mat3(uM);vN=M*n;vG=M*g;vC=aCol;vUv=aUv;vLay=aLay;vPart=aPart;vE=aE;vR=r;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=`precision highp sampler2DArray;in vec3 vP,vN,vC,vB,vL;in vec2 vUv;flat in float vLay,vPart,vR;flat in vec3 vE,vG;`+STAGE+`uniform sampler2DArray uTex;uniform vec4 uWire;uniform vec2 uKeep;uniform vec3 uClay;uniform int uSkin;uniform float uPart;
vec3 clay(vec3 b,vec3 N){vec3 V=normalize(cameraPosition-vP);if(dot(N,V)<0.)N=-N;float d=max(dot(N,uL),0.)*shadowAt(vP,N);return b*(mix(.16,.42,N.y*.5+.5)+d*.95)+pow(1.-max(dot(N,V),0.),3.)*.16;}
void main(){
 float e[5],hot;stages(vL,e,hot);float wi=e[1]-e[2],wp=e[2]-e[3],wm=e[3]-e[4],wf=e[4],su=wp+wm+wf;if(uMode==3){if(su<.5)discard;oC=vec4(1);return;}
 if(uPart>.5){if(e[0]<.5)discard;oC=vec4(0);return;} // 奥の線や点を隠すための下描き
 vec3 d=fwidth(vB),l=vB/max(d,1e-5);if(uWire.y>.5)l+=(1.-vE)*1e4;float m=min(l.x,min(l.y,l.z)),line=1.-smoothstep(uWire.x-.6,uWire.x+.6,m);
 vec3 tex=vLay<-.5?vec3(1):texture(uTex,vec3(vUv,vLay)).rgb;vec3 N=normalize(vN),G=normalize(vG),L=normalize(vL+1e-5);
 vec3 lc=uColorBy==0?uAccent:colorize(vC,vL,L,vR,vPart),body=uSkin==1?pal(clamp(vL.y*.23+.5,0.,1.)):vC;
 float sm=su>0.?(wm+wf)/max(su,1e-4):0.;vec3 c=vec3(0);float a=0.;
 if(su>.002){vec3 M=normalize(mix(G*sign(dot(G,N)+1e-6),N,smoothstep(0.,1.,sm))+1e-5);vec3 A=clay(uClay*(.88+.24*vR),M),B=clay(body,N);vec4 F=surf(body*(uSkin==1?mix(vec3(1),tex,.5):tex),N,vP,0.);
  c=(A*wp+B*wm+F.rgb*wf)/su;a=su*mix(1.,F.a,wf/su);}
 float w=line*clamp(wi+su*uKeep.y,0.,1.)*uWire.z;c=mix(c,lc,clamp(w,0.,1.));a=max(a,w);
 float h=hot*uEdge.x*step(.001,e[1]+su)*(su>.05?1.:max(line,.12));c=c*max(a,.0001)+uAccent*h;a=max(a,min(1.,h));if(a<.004)discard;emit(c/max(a,.0001),a);}`;
const PVS=vatGLSL()+STAGE+`
in vec3 aTri;in vec2 aBary;in vec3 aCol;in float aPart,aI;uniform vec4 uPt;uniform vec2 uKeep;out vec3 vC;out float vA;
void main(){vec3 p,n;vatTri(aTri,aBary,uFr,p,n);vec3 r=h31(aI+1.);float e[5],hot;stages(p,e,hot);
 float k=1.-e[0];p+=((r-.5)*2.*vec3(1.4,.9,1.4)+n*.8)*k*k*uPt.y+n*.006;vec4 w=uM*vec4(p,1.),v=viewMatrix*w;gl_Position=projectionMatrix*v;
 float vis=clamp((e[0]-e[1])+(e[1])*uKeep.x*(1.-.7*e[4]),0.,1.)*smoothstep(0.,.25,e[0]),f=dot(normalize(mat3(uM)*n),normalize(cameraPosition-w.xyz));
 vA=vis*(.35+.65*r.y)*mix(1.,smoothstep(-.1,.3,f),uPt.w)+hot*uEdge.x*.5*step(.01,e[0])*step(r.x,.5);vC=mix(uColorBy==0?aCol*1.2:colorize(aCol,p,n,r.z,aPart),uAccent*1.3,min(1.,hot*uEdge.x));
 gl_PointSize=clamp(uPt.x*(1.+hot)*projectionMatrix[1][1]*uRes.y*.5/-v.z,1.2,40.);if(vA<.004||uMode==3)gl_Position=vec4(9,9,9,1);}`;
const PFS=`in vec3 vC;in float vA;uniform vec4 uPt;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;emit(vC*(.55+.9*exp(-d*3.)),vA*(1.-d*d)*uPt.z);}`;
// スキャンの面。5段ぶんを1枚ずつ描く
const LVS=`in vec3 position;uniform vec4 uPl[6];uniform mat4 uPlM[6];out vec2 vU;flat out float vK;void main(){int i=gl_InstanceID;vK=uPl[i].x;vU=position.xy;vec4 w=uM*uPlM[i]*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*w;if(vK<=0.||uMode==3)gl_Position=vec4(9,9,9,1);}`;
const LFS=`in vec2 vU;flat in float vK;uniform float uPlA;uniform float uGrid;void main(){vec2 g=abs(fract(vU*uGrid)-.5)/fwidth(vU*uGrid);float l=1.-clamp(min(g.x,g.y)-.4,0.,1.);vec2 b=1.-abs(vU);float ed=min(b.x,b.y),r=max(abs(vU.x),abs(vU.y));float a=(.05+.3*l*smoothstep(1.,.2,length(vU))+.9*(1.-smoothstep(0.,.012,ed)))*vK*uPlA;emit(uAccent*1.2,a);}`;

function create({stage,state,app,THREE}){
 const V=(a,b,c)=>new THREE.Vector3(a,b,c),scene=new THREE.Scene;U.uExt.value=V(1,1,1);U.uEdge.value=V(0,1,0);U.uKeep.value=new THREE.Vector2;U.uWire.value=new THREE.Vector4;U.uPt.value=new THREE.Vector4;U.uClay.value=V(.6,.63,.68);U.uPl.value=Array.from({length:6},()=>new THREE.Vector4);U.uPlM={value:Array.from({length:6},()=>new THREE.Matrix4)};
 const Uh={...U,uPart:{value:1}},hideM=stage.material({vertex:VS,fragment:FS,uniforms:Uh});hideM.colorWrite=false;hideM.polygonOffset=true;hideM.polygonOffsetFactor=1.2;hideM.polygonOffsetUnits=2;
 const hide=new THREE.Mesh(new THREE.BufferGeometry,hideM),mesh=new THREE.Mesh(new THREE.BufferGeometry,stage.material({vertex:VS,fragment:FS,uniforms:U})),pts=new THREE.Points(new THREE.BufferGeometry,stage.material({vertex:PVS,fragment:PFS,uniforms:U,add:true}));
 const pg=new THREE.InstancedBufferGeometry;pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]),3));pg.instanceCount=6;const plane=new THREE.Mesh(pg,stage.material({vertex:LVS,fragment:LFS,uniforms:U,add:true}));
 const boxU={uBox:{value:0}},box=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2,2,2)),stage.material({vertex:`in vec3 position;uniform vec3 uExt;out vec3 vQ;void main(){vQ=position;gl_Position=projectionMatrix*viewMatrix*uM*vec4(position*uExt*1.06,1.);if(uMode==3)gl_Position=vec4(9,9,9,1);}`,fragment:`in vec3 vQ;uniform float uBox;void main(){vec3 a=abs(vQ);float m=min(a.x,min(a.y,a.z));emit(uAccent,uBox*(m>.78?1.:.16));}`,uniforms:{...U,...boxU},add:true}));
 [hide,mesh,pts,plane,box].forEach((o,i)=>{o.frustumCulled=false;o.renderOrder=i;scene.add(o)});
 let baked=null,vat=null;const S=()=>new THREE.Sphere(V(0,0,0),1e6);
 function buildMesh(){
  const b=baked,n=b.index.length,g=new THREE.BufferGeometry,T=new Float32Array(n*3),uv=new Float32Array(n*2),C=new Float32Array(n*3),L=new Float32Array(n),P=new Float32Array(n),E=new Float32Array(n*3).fill(1);
  for(let i=0;i<n;i++){const t=i-i%3,c=b.index[i];for(let j=0;j<3;j++)T[i*3+j]=b.tri[t+j];uv[i*2]=b.uv[c*2];uv[i*2+1]=b.uv[c*2+1];C.set(b.color.subarray(c*3,c*3+3),i*3);L[i]=b.layer[c];P[i]=b.part[b.vat[c]]}
  // 角の辺だけを描けるよう、となりの面との角度を調べる
  if(n<1.2e6){const key=new Map,id=new Uint32Array(b.V);for(let v=0;v<b.V;v++){const k=[0,1,2].map(a=>Math.round(b.pos[v*3+a]*2000)).join();let q=key.get(k);if(q===undefined)key.set(k,q=v);id[v]=q}
   const nor=t=>{const [p,q,r]=[0,1,2].map(j=>V(0,0,0).fromArray(b.pos,b.tri[t*3+j]*3));return q.sub(p).cross(r.sub(p)).normalize()},N=[],ed=new Map;
   for(let t=0;t<n/3;t++){N[t]=nor(t);for(let j=0;j<3;j++){const x=id[b.tri[t*3+j]],y=id[b.tri[t*3+(j+1)%3]],k=Math.min(x,y)*b.V+Math.max(x,y),o=ed.get(k),opp=(j+2)%3;if(o===undefined)ed.set(k,[t,opp]);else if(N[o[0]].dot(N[t])>.9){for(let c=0;c<3;c++){E[(t*3+c)*3+opp]=0;E[(o[0]*3+c)*3+o[1]]=0}}}}}
  const A=(k,a,m)=>g.setAttribute(k,new THREE.BufferAttribute(a,m));A('aTri',T,3);A('aUv',uv,2);A('aCol',C,3);A('aLay',L,1);A('aPart',P,1);A('aE',E,3);g.setDrawRange(0,n);g.boundingSphere=S();mesh.geometry.dispose();mesh.geometry=hide.geometry=g;U.uTex.value?.dispose();U.uTex.value=layerTexture(b);
 }
 function buildPoints(){
  const n=state.pointN,s=samplePoints(baked,n,state.seed),g=new THREE.BufferGeometry,A=(k,a,m)=>g.setAttribute(k,new THREE.BufferAttribute(a,m));A('aTri',s.tri,3);A('aBary',s.bary,2);A('aCol',s.color,3);A('aPart',s.part,1);A('aI',Float32Array.from({length:n},(_,i)=>i),1);g.setDrawRange(0,n);g.boundingSphere=S();pts.geometry.dispose();pts.geometry=g;
 }
 // 段の予定表
 function plan(s){
  const on=ST.map((k,i)=>s[k]?i:-1).filter(i=>i>=0);if(!on.length)on.push(4);const step=Math.max(s.sweep*.06,s.sweep+s.gap);let c=.15;const at={};on.forEach(i=>{at[i]=c;c+=step});c=c-step+s.sweep+s.hold;const m=on.length,exit=s.play==='once'&&s.exit==='stay'?'stay':s.exit==='stay'?'wipe':s.exit,back=s.sweep*s.exitK,st2=step*s.exitK,out={};
  if(exit==='reverse'){on.slice().reverse().forEach((i,j)=>{out[i]=c+j*st2});c+=(m-1)*st2+back}else if(exit==='wipe'){out.x=c;c+=back}c+=exit==='stay'?0:.25;return {on,at,out,exit,back,P:c};
 }
 const clamp=v=>Math.min(1,Math.max(0,v)),len=s=>Math.max(2,Math.round(plan(s).P*30)),q=new THREE.Quaternion,M=new THREE.Matrix4;
 return {
  total:s=>s.play==='endless'?Infinity:len(s),
  setModel(b,v){baked=b;vat=v;let e=[.05,.05,.05];const st=Math.max(1,Math.floor(b.V*b.F/60000));for(let i=0;i<b.V*b.F;i+=st)for(let a=0;a<3;a++)e[a]=Math.max(e[a],Math.abs(b.pos[i*3+a]));U.uExt.value.set(...e);buildMesh();buildPoints()},
  change(k){if(k.some(x=>['pointN','seed'].includes(x))&&baked)buildPoints()},
  frame(T){
   const s=state,p=plan(s),N=len(s),t=(T.f%N)/30;setVat(U,vat);U.uFr.value=app.modelFrame(T);const W=U.uW.value,ax=U.uAxis.value;W.fill(0);
   const flip={0:1,1:0,2:3,3:2};p.on.forEach((i,j)=>{let w=clamp((t-p.at[i])/s.sweep);if(p.exit==='reverse')w=Math.min(w,1-clamp((t-p.out[i])/p.back));W[i]=w;ax[i]=s.alternate&&j%2&&flip[AXIS[s.axis]]!==undefined?flip[AXIS[s.axis]]:AXIS[s.axis]});
   // 使わない段は、次の段と同時に通り過ぎたことにする
   for(let i=4,nx=-1;i>=0;i--){if(p.on.includes(i))nx=i;else if(nx>=0){W[i]=W[nx];ax[i]=ax[nx]}else W[i]=0}
   U.uX.value=p.exit==='wipe'?clamp((t-p.out.x)/p.back):0;U.uSoft.value=Math.max(.01,s.soft);U.uEdge.value.set(s.edge,s.edgeW,0);U.uKeep.value.set(s.keepPoint,s.keepWire);U.uWire.value.set(s.wireW,s.wireMode==='edge'?1:0,s.wireA,0);U.uFacet.value=s.facet;U.uSkin.value=s.skin==='palette'?1:0;U.uPt.value.set(s.pointSize*2,s.burst,s.pointA,s.hideBack?1:0);
   // スキャンの面の位置
   const E=U.uExt.value;for(let i=0;i<6;i++){const w=i<5?(p.on.includes(i)?W[i]:0):U.uX.value,a=ax[i<5?i:0],v=U.uPl.value[i];v.x=0;if(w<=0||w>=1||a>4)continue;const f=(w*(1+s.soft+.02)-.01)*2-1,g=1.18;v.x=Math.min(1,Math.min(w,1-w)*14);
    if(a<2){q.setFromAxisAngle(V(1,0,0),Math.PI/2);M.compose(V(0,(a?-f:f)*E.y,0),q,V(E.x*g,Math.max(E.z,E.x*.35)*g,1))}else if(a<4){q.setFromAxisAngle(V(0,1,0),Math.PI/2);M.compose(V((a===3?-f:f)*E.x,0,0),q,V(Math.max(E.z,E.y*.35)*g,E.y*g,1))}else{q.identity();M.compose(V(0,0,-f*E.z),q,V(E.x*g,E.y*g,1))}U.uPlM.value[i].copy(M)}
   U.uPlA.value=s.plane;U.uGrid.value=6;plane.visible=s.plane>0;hide.visible=s.hideBack;pts.visible=s.stPoint||s.keepPoint>0;box.visible=s.box>0;boxU.uBox.value=s.box;return scene;
  }};
}
let playInfo;
const len=s=>{const n=ST.filter(k=>s[k]).length||1,st=Math.max(s.sweep*.06,s.sweep+s.gap);return st*(n-1)+s.sweep+s.hold+(s.exit==='reverse'?st*s.exitK*(n-1)+s.sweep*s.exitK:s.exit==='wipe'||s.play!=='once'?s.sweep*s.exitK:0)+.4-(s.play==='once'&&s.exit==='stay'?.25:0)};
createApp({no:'T-0055',title:'Reality Scanner',fixedIds:['stPoint','stWire','stPoly','stMat','stFinal','sweep','gap','hold','exit','exitK'],slug:'RealityScanner',looks,themes,models:pickSamples('building','human','fox','robot','heart','knot','diamond','sphere'),create,
 defaults:{model:'building',cam:[2.6,1.1,16],stPoint:true,stWire:true,stPoly:true,stMat:true,stFinal:true,axis:'up',alternate:false,sweep:1.8,gap:.3,hold:2,exit:'reverse',exitK:.5,soft:.12,edge:1,edgeW:.02,plane:.7,box:0,pointN:110000,pointSize:.014,pointA:.8,burst:.5,wireW:1,wireA:.9,wireMode:'all',keepPoint:0,keepWire:0,hideBack:true,facet:.6,skin:'model',finish:0,colorBy:1,glow:.5,glowKey:.5,shadow:.8,lightA:-35,lightE:45},
 sections:[
  {title:'見せる段',items:[{toggle:'stPoint',label:'1. 点群'},{toggle:'stWire',label:'2. 線（ワイヤーフレーム）'},{toggle:'stPoly',label:'3. 面（ポリゴン）'},{toggle:'stMat',label:'4. 素材の色'},{toggle:'stFinal',label:'5. 完成（画像・質感）'}]},
  {title:'スキャン',items:[{choice:'axis',label:'進む向き',options:{up:'下から',down:'上から',right:'左から',left:'右から',front:'手前から',center:'中心から',noise:'まだら'},cols:4},{toggle:'alternate',label:'1段ごとに向きを逆にする',show:s=>['up','down','left','right'].includes(s.axis)},{range:'sweep',label:'1段にかける時間',min:.3,max:8,step:.1,fmt:fmt.sec},{range:'gap',label:'次の段までの間',min:-6,max:4,step:.1,fmt:fmt.f2,note:'マイナスにすると、前の段が終わる前に次の段が追いかけます。'},{range:'hold',label:'完成を見せる時間',min:0,max:12,step:.1,fmt:fmt.sec},{choice:'exit',label:'終わり方',options:{reverse:'逆に戻る',wipe:'一気に消える',stay:'完成のまま'},notes:{stay:'「登場→退場」のときだけ、完成したまま終わります。ほかの再生では一気に消えます。'}},{range:'exitK',label:'終わりの速さ（短いほど速い）',min:.1,max:2,step:.05,fmt:fmt.x},{range:'soft',label:'切り替わりのなめらかさ',min:.01,max:1,step:.01,fmt:fmt.pct},{range:'edge',label:'境目の光',min:0,max:4,step:.05,fmt:fmt.or0(fmt.f2)},{range:'edgeW',label:'境目の光の幅',min:.004,max:.15,step:.002,fmt:v=>v.toFixed(3),show:s=>s.edge>0},{range:'plane',label:'スキャンの面',min:0,max:2,step:.05,fmt:fmt.or0(fmt.f2),show:s=>!['center','noise'].includes(s.axis)},{range:'box',label:'囲みの枠',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)}]},
  {title:'点と線',items:[{range:'pointN',label:'点の数',min:5000,max:300000,step:5000,fmt:fmt.int,fixed:true},{range:'pointSize',label:'点の大きさ',min:.004,max:.06,step:.001,fmt:v=>v.toFixed(3)},{range:'pointA',label:'点の濃さ',min:.05,max:2,step:.05,fmt:fmt.f2},{range:'burst',label:'点が集まってくる距離',min:0,max:3,step:.05,fmt:fmt.or0(fmt.f2)},{choice:'wireMode',label:'線の種類',options:{all:'すべての辺',edge:'角だけ'},cols:2},{range:'wireW',label:'線の太さ',min:.4,max:5,step:.1,fmt:v=>v.toFixed(1)+' px'},{range:'wireA',label:'線の濃さ',min:.1,max:1,step:.05,fmt:fmt.pct},{range:'keepPoint',label:'後の段にも点を残す',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},{range:'keepWire',label:'後の段にも線を残す',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},{toggle:'hideBack',label:'裏側を隠す'}]},
  {title:'面と完成形',items:[{range:'facet',label:'面が飛んでくる量',min:0,max:3,step:.05,fmt:fmt.or0(fmt.f2)},{choice:'skin',label:'素材の色',options:{model:'モデルの色',palette:'配色を使う'},cols:2},{choice:'finish',label:'完成の質感',options:{0:'標準',1:'金属',2:'陶器',3:'発光',4:'ガラス',5:'アニメ',6:'ホログラム'},cols:4}]}],
 playItems:[{custom:(d,app)=>{const p=app.el('p','af-note');d.append(p);playInfo=()=>{p.textContent=`点群から完成、終わりまでで約${len(app.state).toFixed(1)}秒です。長さは「スキャン」の時間で変わります。`}},update:()=>playInfo?.()}],
 playNotes:{endless:'同じ流れをくり返します。好きな長さで録画できます。',loop:'点群から完成し、また何もない所へ戻るまでを、つながる1本にします。',once:'1回だけ完成させます。「完成のまま」を選ぶと、消えずに終わります。'}
});
