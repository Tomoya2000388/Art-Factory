// No.T-0031 Voxel Transformation: 3Dモデルや画像をボクセルにして、分離・落下・浮遊・再集合させる
import {createApp,fmt} from './kit/ui.js?v=20261231-11';
import {samplePoints,pointAt,vatUniforms,setVat,vatGLSL,rng} from './kit/model.js?v=20261231-11';
import {pickSamples} from './kit/samples.js?v=20261231-11';

const themes=[['元の色',['#4FD8FF','#7A5CFF','#FF4FB0'],'#9FF3FF',0],['青いガラス',['#0B3A8C','#2F8CFF','#BFF0FF'],'#8FE9FF'],['金',['#8A5A14','#E0A93B','#FFF0B8'],'#FFD98A'],['炎',['#7A1010','#FF4A1F','#FFC24D'],'#FF9A3D'],['桜',['#FF6FA8','#FFB7D2','#FFFFFF'],'#FF9CC6'],['苔と石',['#3E4A42','#7C8C6A','#D9D4BF'],'#B7FF7A'],['夜の街',['#141A3A','#3A2A8C','#E0457B','#FFB347'],'#FFD27A'],['白',['#FFFFFF','#D7DCE6'],'#7FE9FF'],['虹',['#FF4D4D','#FFC24D','#5BE37A','#4DB8FF','#A24DFF'],'#FFFFFF']];
const th=i=>({colors:themes[i][1],accent:themes[i][2]});
const looks={
 dance:['踊るボクセル',{move:'none',res:44,resLow:14,resMode:'pulse',resSec:4,...th(1),colorBy:1,finish:2,edge:.25}],
 fall:['建物が崩れて戻る',{model:'building',move:'fall',order:'up',res:46,cycle:7,colorBy:0,cam:[3.9,1.7,17.4],...th(0)}],
 tornado:['竜巻に巻かれる',{model:'building',move:'tornado',order:'up',spread:.8,res:38,cycle:8,amount:.6,...th(6),colorBy:1,edge:.4,cam:[2.8,1.8,18]}],
 float:['ほどけて浮かぶ',{move:'float',order:'noise',res:36,cycle:6,...th(2),finish:1,colorBy:2}],
 burst:['弾け飛ぶ',{model:'heart',move:'burst',order:'center',spread:.35,res:34,cycle:5,amount:.5,cam:[2.7,1.1,17],...th(3),colorBy:1,edge:.5,glow:.7}],
 slide:['面がずれて組み変わる',{model:'cube',move:'slide',order:'random',res:14,cycle:6,...th(7),colorBy:2,gap:.06,edge:.4,bright:.8,mRotY:32,mRotX:18,mScale:.62}],
 neon:['光る枠のロボット',{model:'robot',move:'wave',res:26,mScale:.95,...th(8),colorBy:1,style:'frame',cycle:4,shadow:0,glow:.8}],
 lego:['ブロックの狐',{model:'fox',clip:1,move:'none',res:34,resMode:'none',shape:'stud',colorBy:0,finish:2,gap:.03,edge:0,...th(0)}]
};
const MOVE={none:0,fall:1,float:2,burst:3,tornado:4,slide:5,wave:6,rain:7},ORDER={same:0,left:1,up:2,down:3,center:4,random:5,noise:6};
const U={...vatUniforms(),uR:{value:null},uShape:{value:0},uMove:{value:0},uAm:{value:null},uOrder:{value:0},uPh:{value:0},uSpread:{value:.5},uAmt:{value:1},uRotK:{value:1},uGap:{value:.05},uEdge:{value:.2},uFrame:{value:0},uIO:{value:null},uPulse:{value:null},uFloor:{value:-2},uLit:{value:null},uSnapOn:{value:1}};
const VS=vatGLSL()+`
in vec3 aPos;in vec3 aNor;in vec3 aTri;in vec2 aBary;in vec3 aCol;in float aPart;in float aI;
uniform vec4 uR,uAm,uIO,uPulse,uLit;uniform int uMove,uOrder,uShape;uniform float uPh,uSpread,uAmt,uRotK,uGap,uFloor,uSnapOn;
out vec3 vP,vN,vC,vQ,vF;out float vG;
vec3 snap(vec3 p,float c){return (floor(p/c)+.5)*c;}
void main(){
 vec3 r=h31(aI+1.),r2=h31(aI*1.73+19.),p,n;vatTri(aTri,aBary,uFr,p,n);
 // 解像度の移り変わり: 細かいマスと粗いマスの間を、位置と大きさの両方でつなぐ
 vec3 a=mix(p,snap(p,uR.x),uSnapOn),b=mix(p,snap(p,uR.y),uSnapOn);float wave=clamp(uR.z*(1.+.6)-.6*(uR.w>.5?p.y*.22+.5:r.x),0.,1.);wave=wave*wave*(3.-2.*wave);vec3 c=mix(a,b,wave);float s=mix(uR.x,uR.y,wave);
 // 動き出す順番
 vec3 q=c*.25;float d=0.;if(uOrder==1)d=q.x*.62+.5;else if(uOrder==2)d=q.y+.5;else if(uOrder==3)d=.5-q.y;else if(uOrder==4)d=length(q)*1.3;else if(uOrder==5)d=r.x;else if(uOrder==6)d=vn(c*1.2+5.)*1.4-.2;d=clamp(d+(r.z-.5)*.08,0.,1.);if(uMove==1||uMove==4)d=clamp(uOrder==2?1.-d:d,0.,1.);
 float sp=uSpread*.8,g=clamp((uAm.x-d*sp)/(1.-sp),0.,1.),k=clamp((uAm.y-d*sp)/(1.-sp),0.,1.),u=min(g,1.-k); // g=行き k=戻り
 if(uIO.x<1.)u=max(u,1.-clamp((uIO.x-d*.6)/.4,0.,1.));if(uIO.y>0.)u=max(u,clamp((uIO.y-d*.6)/.4,0.,1.));
 float e=u*u*(3.-2.*u),A=uAmt;vec3 P=c;float turns=0.;
 if(uMove==1){ // 落下と跳ね返り。着地点は低い山になる
  vec2 land=c.xz+(r.xz-.5)*(2.2+1.4*r.y)*A+normalize(c.xz+.01)*.3;float top=uFloor+s*.5+max(0.,1.-length(land*vec2(.36,.6)))*1.1*r2.x,h=max(c.y-top,0.),t=u*(.55+sqrt(h/4.)*1.15)*1.9,tf=sqrt(h/4.9)+1e-4,y;
  if(t<tf)y=h-4.9*t*t;else{float v=9.8*tf*.42,w=t-tf;y=0.;for(int i=0;i<3;i++){float T=2.*v/9.8;if(w<T){y=v*w-4.9*w*w;break;}w-=T;v*=.42;}}
  P=vec3(mix(c.xz,land,min(1.,t/(tf*1.7))),top+max(y,0.)).xzy;if(h<=0.)P.y=c.y;turns=min(1.,t/(tf*1.5));}
 else if(uMove==2){P+=normalize(vec3(c.x,c.y*.4+.35,c.z)+(r-.5)*1.1)*e*A*(.35+1.4*r.y);P+=flow(c*.5+r*.4,uTime)*e*A*.35;P.y+=sin(uTime+r.x*TAU)*.12*e;turns=e;}
 else if(uMove==3){float x=1.-pow(1.-u,3.);vec3 v=normalize(c*vec3(1.,.9,1.2)+(r-.5)*1.3);P+=v*x*A*(1.6+3.2*r.y*r.y);P.y-=u*u*1.4*A*r.z;turns=x*2.;}
 else if(uMove==4){float R=mix(length(c.xz),.5+1.9*(.5+.5*(c.y*.25+u))*(.6+.8*r.x),e),an=atan(c.z,c.x)+e*(3.+3.*r.y)*A*2.;P=vec3(cos(an)*R,c.y+e*(2.4*r.z-.2)*A+sin(uTime*2.+r.x*TAU)*.08*e,sin(an)*R);turns=e*3.;}
 else if(uMove==5){float ax=floor(r2.x*3.),L=(floor(r2.y*5.)-2.)*.5*A;float lay=ax<.5?c.y:ax<1.5?c.x:c.z;float w=h11(floor(lay/.5)*3.1+ax*7.);vec3 dir=ax<.5?vec3(w>.5?1:-1,0,0):ax<1.5?vec3(0,0,w>.5?1:-1):vec3(0,w>.5?1:-1,0);P+=dir*e*(w*1.8+.3)*A;}
 else if(uMove==6){float w=sin(c.x*1.5+c.y*.9-uTime*1.)*.5+.5;P+=n*pow(w,3.)*.55*A;u=pow(w,4.);turns=0.;}
 else if(uMove==7){P.y+=u*u*(4.+3.*r.y)*A;P.xz+=(r.xz-.5)*u*A;turns=u;}
 float sc=s*(1.-uGap)*(1.-.02*fract(aI*.618034))*(1.+(uMove==2||uMove==4||uMove==3?-.35*e*r2.z:0.));float pw=0.;if(uPulse.x>0.){pw=pow(.5+.5*sin(c.y*uPulse.y+c.x*uPulse.y*.35-uPulse.z*TAU),6.);sc*=1.+pw*uPulse.x*.6;}
 if(uIO.x<1.||uIO.y>0.){float f=uIO.x<1.?1.-clamp((uIO.x-d*.6)/.4,0.,1.):clamp((uIO.y-d*.6)/.4,0.,1.);sc*=1.-smoothstep(uMove==1?.82:.45,1.,f);if(uMove==0||uMove==6)sc*=1.-f;}
 // 回転は90°の倍数で止める（着地や整列で、面がそろう）
 vec3 l=aPos*sc,N=aNor,ax=r2.y<.34?vec3(1,0,0):r2.y<.67?vec3(0,1,0):vec3(0,0,1);float ang=turns*PI*.5*floor(1.+r2.x*3.)*uRotK*(r.x<.5?1.:-1.);if(uMove==2||uMove==4){ax=normalize(r2-.5);ang=turns*uRotK*(3.*r.x+2.);}
 if(ang!=0.){l=rotAx(l,ax,ang);N=rotAx(N,ax,ang);}
 vec4 w=uM*vec4(P+l,1.);vP=w.xyz;vN=normalize(mat3(uM)*N);vQ=aPos*2.;vF=aNor;
 vC=colorize(aCol,c,n,r.z,aPart)*(.9+.2*r2.z);float lit=step(1.-uLit.x,h11(aI*.37+floor(uLit.y+r.x*8.)*1.7));vG=pw*uPulse.x*.6+lit*1.3;
 gl_Position=projectionMatrix*viewMatrix*w;if(sc<.0015)gl_Position=vec4(9,9,9,1);}`;
const FS=`in vec3 vP,vN,vC,vQ,vF;in float vG;uniform float uEdge,uFrame;uniform int uShape;
void main(){vec3 N=normalize(vN);float ed=0.;
 if(uShape!=1&&uShape!=2){vec3 a=abs(vQ)*(1.-abs(vF));float m=max(a.x,max(a.y,a.z));ed=smoothstep(.8,.97,m);if(abs(vQ.y)>1.01)ed=0.;}
 if(uFrame>.5&&ed<.4)discard;
 vec4 s=surf(vC,N,vP,vG+ed*uEdge*1.2);if(uFrame<.5&&uEdge<=0.)s.rgb*=1.-ed*.28;emit(s.rgb,s.a);}`;

function shapeGeometry(THREE,id){
 let g=new THREE.BoxGeometry(1,1,1);if(id==='ball')g=new THREE.IcosahedronGeometry(.56,1);if(id==='gem')g=new THREE.OctahedronGeometry(.7);
 if(id==='ball'){const p=g.attributes.position,n=p.clone();for(let i=0;i<p.count;i++){const l=Math.hypot(p.getX(i),p.getY(i),p.getZ(i));n.setXYZ(i,p.getX(i)/l,p.getY(i)/l,p.getZ(i)/l)}g.setAttribute('normal',n)}
 g=g.index?g.toNonIndexed():g;let P=[...g.attributes.position.array],N=[...g.attributes.normal.array];
 if(id==='stud'){const c=new THREE.CylinderGeometry(.3,.3,.2,12).translate(0,.6,0).toNonIndexed();P.push(...c.attributes.position.array);N.push(...c.attributes.normal.array)}
 return [new Float32Array(P),new Float32Array(N)];
}
function create({stage,state,app,THREE}){
 const scene=new THREE.Scene;for(const k of ['uR','uAm','uIO','uPulse','uLit'])U[k].value=new THREE.Vector4;
 const m=stage.material({vertex:VS,fragment:FS,uniforms:U}),mesh=new THREE.Mesh(new THREE.InstancedBufferGeometry,m);mesh.frustumCulled=false;scene.add(mesh);
 let baked=null,vat=null;const info=()=>{const e=document.getElementById('vx-count');if(e)e.textContent=mesh.geometry.instanceCount>0&&Number.isFinite(mesh.geometry.instanceCount)?mesh.geometry.instanceCount.toLocaleString()+' 個':''};
 // いちばん細かいマスで1マスに1個になるよう、表面の点を間引く
 function pickCells(){
  const c=4/state.res;if(baked.points)return baked.points;
  const probe=samplePoints(baked,64,1),moving=baked.F>1,cell=c*(moving?.6:1),want=Math.min(500000,Math.max(3000,Math.round(probe.area/(cell*cell)*(moving?3:9)))),s=samplePoints(baked,want,state.seed),seen=new Set,keep=[],p=[0,0,0];
  for(let i=0;i<want&&keep.length<60000;i++){pointAt(baked,s,i,0,p);const k=Math.floor(p[0]/cell+500)*1e6+Math.floor(p[1]/cell+500)*1e3+Math.floor(p[2]/cell+500);if(seen.has(k))continue;seen.add(k);keep.push(i)}
  const n=keep.length,f=(a,k)=>{const o=new Float32Array(n*k);keep.forEach((i,j)=>{for(let x=0;x<k;x++)o[j*k+x]=a[i*k+x]});return o};return {n,tri:f(s.tri,3),bary:f(s.bary,2),color:f(s.color,3),part:f(s.part,1)};
 }
 function build(){
  if(!baked)return;const s=pickCells(),g=new THREE.InstancedBufferGeometry,[P,N]=shapeGeometry(THREE,state.shape),I=(a,k)=>new THREE.InstancedBufferAttribute(a,k);
  g.setAttribute('aPos',new THREE.BufferAttribute(P,3));g.setAttribute('aNor',new THREE.BufferAttribute(N,3));g.setAttribute('aTri',I(s.tri,3));g.setAttribute('aBary',I(s.bary,2));g.setAttribute('aCol',I(s.color,3));g.setAttribute('aPart',I(s.part,1));g.setAttribute('aI',I(Float32Array.from({length:s.n},(_,i)=>i),1));
  g.setDrawRange(0,P.length/3);g.instanceCount=s.n;g.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e6);mesh.geometry.dispose();mesh.geometry=g;info();
 }
 return {
  setModel(b,v){baked=b;vat=v;build()},change(k){if(k.some(x=>['res','shape','seed'].includes(x)))build()},
  frame(T){
   const s=state,fr=x=>x-Math.floor(x);setVat(U,vat);U.uFr.value=app.modelFrame(T);const c=baked.cell||4/s.res,low=baked.cell?c*Math.max(1,Math.round(s.res/s.resLow)):4/Math.min(s.res,s.resLow);
   let k=0;if(s.resMode==='pulse'){const p=fr(T.cycle(1/s.resSec,'res'));k=Math.min(1,Math.max(0,(.5-.5*Math.cos(p*Math.PI*2))*1.5-.25))}else if(s.resMode==='hold')k=s.resK;U.uR.value.set(c,low,k,s.resDir==='up'?1:0);
   const p=T.loop||s.play==='endless'?fr(T.cycle(1/s.cycle,'cycle')):0,x=(a,b)=>Math.min(1,Math.max(0,(p-a)/(b-a)));const once=s.play==='once';U.uAm.value.set(once?0:x(.14,.5),once?0:x(.58,.94),0,0);
   U.uMove.value=MOVE[s.move];U.uOrder.value=ORDER[s.order];U.uSpread.value=s.order==='same'?0:s.spread;U.uAmt.value=s.amount;U.uRotK.value=s.tumble;U.uGap.value=s.gap;U.uEdge.value=s.edge;U.uFrame.value=s.style==='frame'?1:0;U.uShape.value={cube:0,ball:1,gem:2,stud:3}[s.shape];
   U.uIO.value.set(T.in,T.out,0,0);U.uFloor.value=-baked.dim[1]/2;U.uPulse.value.set(s.pulse,s.pulseN,fr(T.cycle(s.pulseSpeed*.5,'pulse')),0);U.uLit.value.set(s.lit*.5,T.cycle(1,'lit')*8/(T.loop?1:1),0,0);if(T.loop)U.uLit.value.y=fr(T.p)*8*Math.max(1,Math.round(T.L));
   return scene;
  },renderOpts:()=>({range:4.5})};
}
// 画像 → 画素の明るさで厚みを付けた板
async function onFiles(list,app){
 if(list.some(f=>/\.(glb|gltf|fbx|obj|blend)$/i.test(f.name)))return false;const f=list.find(f=>/^image\//.test(f.type)||/\.svg$/i.test(f.name));if(!f)return false;
 try{
  const img=new Image,url=URL.createObjectURL(f);img.src=url;await img.decode();const a=(img.naturalWidth||1)/(img.naturalHeight||1),H=Math.max(8,Math.round(a>1.65?app.state.res*1.65/a:app.state.res)),W=Math.max(8,Math.min(240,Math.round(H*a))),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(img,0,0,W,H);URL.revokeObjectURL(url);
  const d=x.getImageData(0,0,W,H).data,cell=Math.min(4/H,6.6/W),P=[],C=[],depth=app.state.relief;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const o=(j*W+i)*4;if(d[o+3]<110)continue;const l=(d[o]*.3+d[o+1]*.59+d[o+2]*.11)/255,n=1+Math.round(l*depth);for(let z=0;z<n;z++){P.push((i-W/2+.5)*cell,(H/2-j-.5)*cell,(z-depth/2+.5)*cell);C.push(d[o]/255,d[o+1]/255,d[o+2]/255)}if(P.length>180000)break}
  const n=P.length/3;if(!n)throw Error('画像に見える部分がありません。');const pos=new Float32Array(P),normal=new Float32Array(P.length),tri=new Float32Array(n*3),part=new Float32Array(n);for(let i=0;i<n;i++){normal[i*3+2]=1;tri.fill(i,i*3,i*3+3);part[i]=i%7}
  // マスの境目に点が来ないよう、格子に合わせる
  for(let i=0;i<pos.length;i++)pos[i]=(Math.floor(pos[i]/cell+1e-4)+.5)*cell;
  await app.useCustom({name:f.name,V:n,F:1,dur:0,camDur:0,tris:n,pos,normal,tri:new Uint32Array,part:new Uint8Array(n),dim:[W*cell,H*cell,depth*cell],radius:3,clipNames:[],missing:[],camera:null,cell,points:{n,tri,bary:new Float32Array(n*2).fill(1/3),color:new Float32Array(C),part}},f.name);app.set({colorBy:0});app.toast('画像をボクセルにしました');
 }catch(e){app.toast(e.message||String(e))}
 return true;
}
createApp({no:'T-0031',title:'Voxel Transformation',rates:{resSec:'period',cycle:'period',pulseSpeed:'rate'},slug:'VoxelTransformation',looks,themes,models:pickSamples('human','fox','robot','building','heart','cube','sphere','knot','diamond'),create,onFiles,modelTitle:'3Dモデル・画像',
 defaults:{model:'human',cam:[2.7,1.1,15.4],res:44,resLow:14,resMode:'none',resSec:4,resK:.5,resDir:'random',relief:6,shape:'cube',style:'solid',gap:.05,edge:.2,move:'float',order:'up',spread:.6,cycle:6,amount:1,tumble:1,pulse:0,pulseN:3,pulseSpeed:1,lit:0,finish:0,colorBy:1,glow:.35,glowKey:.6,shadow:.8,lightA:-38,lightE:48},
 sections:[
  {title:'ボクセル',items:[{custom:d=>{const p=document.createElement('p');p.id='vx-count';p.className='v2-help';d.append(p)}},{range:'res',label:'細かさ（高さのマス数）',min:6,max:110,step:1,fixed:true,note:'画像を読み込んだときの細かさにも使います（読み込み直すと反映）。'},{choice:'shape',label:'形',options:{cube:'立方体',ball:'玉',gem:'結晶',stud:'ブロック'},cols:4},{choice:'style',label:'見せ方',options:{solid:'中まで描く',frame:'枠だけ'},cols:2,show:s=>s.shape==='cube'},{range:'gap',label:'すき間',min:0,max:.7,step:.01,fmt:fmt.or0(fmt.pct)},{range:'edge',label:'縁の光',min:0,max:2,step:.05,fmt:fmt.or0(fmt.f2)},{choice:'finish',label:'質感',options:{0:'標準',1:'金属',2:'陶器',3:'発光',4:'ガラス',5:'アニメ',6:'ホログラム'},cols:4},{range:'relief',label:'画像の厚み（明るいほど手前）',min:0,max:24,step:1,fmt:v=>v+' 段',fixed:true}]},
  {title:'解像度の変化',items:[{choice:'resMode',label:'粗さ',options:{none:'変えない',pulse:'行き来する',hold:'途中で止める'}},{range:'resLow',label:'粗いときのマス数',min:3,max:60,step:1,show:s=>s.resMode!=='none'},{range:'resSec',label:'行き来する時間',min:1,max:20,step:.5,fmt:fmt.sec,show:s=>s.resMode==='pulse'},{range:'resK',label:'粗さの割合',min:0,max:1,step:.01,fmt:fmt.pct,show:s=>s.resMode==='hold'},{choice:'resDir',label:'変わる順番',options:{random:'ばらばら',up:'下から'},cols:2,show:s=>s.resMode!=='none'}]},
  {title:'分離・再集合',items:[{choice:'move',label:'動き',options:{none:'なし',fall:'崩れ落ちる',float:'浮かぶ',burst:'弾ける',tornado:'竜巻',slide:'ずれる',rain:'降って積む',wave:'波打つ'},cols:4,notes:{fall:'床に落ちて跳ね、山になり、巻き戻るように元へ戻ります。',rain:'上から降ってきて形になります。'}},{choice:'order',label:'動き出す順番',options:{same:'同時',left:'左から',up:'下から',down:'上から',center:'中心から',noise:'まだら',random:'ばらばら'},cols:4,show:s=>!['none','wave'].includes(s.move)},{range:'spread',label:'順番の差',min:0,max:1,step:.05,fmt:fmt.pct,show:s=>s.order!=='same'&&!['none','wave'].includes(s.move)},{range:'cycle',label:'分かれて戻るまでの時間',min:1.5,max:20,step:.5,fmt:fmt.sec,show:s=>!['none','wave'].includes(s.move)&&s.play!=='once'},{range:'amount',label:'動く量',min:.1,max:3,step:.05,fmt:fmt.x,show:s=>s.move!=='none'},{range:'tumble',label:'転がり（回転）',min:0,max:3,step:.5,fmt:fmt.or0(fmt.x),show:s=>!['none','wave','slide'].includes(s.move)}]},
  {title:'光の演出',items:[{range:'pulse',label:'大きさと光の波',min:0,max:2,step:.05,fmt:fmt.or0(fmt.f2)},{range:'pulseN',label:'波の細かさ',min:.5,max:10,step:.5,show:s=>s.pulse>0},{range:'pulseSpeed',label:'波の速さ',min:-4,max:4,step:.1,fmt:fmt.f2,show:s=>s.pulse>0},{range:'lit',label:'ちらちら光るマス',min:0,max:1,step:.02,fmt:fmt.or0(fmt.pct)}]}],
 playNotes:{endless:'好きな長さで録画できます。',loop:'最後と最初がつながります。速さは1周の長さに合わせて自動でそろえます。',once:'選んだ「動き」を逆再生して集まり、最後に同じ動きで消えます。'}
});
