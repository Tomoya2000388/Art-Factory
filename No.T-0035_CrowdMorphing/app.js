// No.T-0035 Crowd Morphing: たくさんの人や生き物が、群れになって動き、文字や形に集まる
import {createApp,fmt} from './kit/ui.js?v=20261231-13';
import {loadFiles,bake,makeVat,vatUniforms,setVat,vatGLSL,meshGeometry,layerTexture,samplePoints,pointAt} from './kit/model.js?v=20261231-13';
import {SAMPLES} from './kit/samples.js?v=20261231-13';
import {simulate,random,STEP,K} from './sim.js?v=20261231-13';

const themes=[['白い群衆',['#F4F1EA','#C9D2E0','#8FA3BF'],'#FF5A36',0],['夕焼け',['#FF6A3D','#FFB347','#FFE9B0'],'#FFD27A'],['海',['#0E5CBF','#29B6F6','#D9F8FF'],'#7FF3FF'],['花畑',['#FF5C93','#FFC2DA','#FFF1A8','#8EE3C8'],'#FFFFFF'],['金',['#8A5A14','#E0A93B','#FFF0B8'],'#FFE0A0'],['夜',['#3B2BFF','#A24DFF','#FF4FB0'],'#6EF3FF'],['虹',['#FF4D4D','#FFC24D','#5BE37A','#4DB8FF','#A24DFF'],'#FFFFFF'],['赤と黒',['#E0201B','#2A2E36','#F2F2F2'],'#FF4A2B']];
const th=i=>({colors:themes[i][1],accent:themes[i][2]});
const TOP=[0,9.2,10.6],AIR=[0,.4,13.6];
const looks={
 heart:['人がハートに集まる',{shapes:['heart','text'],text:'LOVE',...th(7),colorBy:2,spA:'human',cam:TOP}],
 birds:['鳥の群れが文字に',{place:'air',spA:'bird',shapes:['text','ring'],text:'FLY',face:'side',path:'circle',count:800,body:1.7,...th(2),colorBy:1,cam:AIR,align:1.6,cohere:1}],
 fish:['魚の渦から大きな魚へ',{place:'air',spA:'fish',shapes:['fishshape','sphere'],face:'side',path:'vortex',count:700,body:1.25,...th(1),colorBy:0,cam:AIR,align:2}],
 butter:['蝶が花になる',{place:'air',spA:'butterfly',shapes:['flower','heart'],lightE:15,bright:1,face:'up',path:'free',roamR:1.5,cohere:0,count:320,body:1.15,...th(3),colorBy:2,cam:AIR,align:.3}],
 march:['行列が円になる',{shapes:['grid','ring','spiral'],path:'sweep',wide:.93,stayMove:'stand',face:'front',...th(0),colorBy:1,count:500,cam:TOP}],
 zoo:['人と狐とロボット',{spA:'human',spB:'fox',wide:.92,spC:'robot',mixB:.25,mixC:.2,count:260,shapes:['star','text'],text:'2029',...th(6),colorBy:0,cam:TOP}],
 split:['分裂して合体する',{shapes:['disc','heart'],path:'split',groups:4,colorMode:'group',colorBy:2,...th(5),count:520,speed:2.6,cam:TOP}],
 wave:['広場のダンス',{shapes:['grid'],holdT:7,ripple:1.2,randomK:0,count:420,...th(5),colorBy:1,floor:.35,cam:[0,4.2,11.5],body:.95}]
};
// 種類: foot=高さ4の模型が地面で占める幅、stride=1周期で進む距離（高さ4の模型で）
const SPECIES={
 human:{label:'人',src:'crowdHuman',move:0,run:1,dance:2,foot:1.75,stride:3.4,runStride:6},
 robot:{label:'ロボット',src:'robot',move:10,run:6,dance:0,stand:2,foot:2.7,stride:2.6,runStride:4.5},
 fox:{label:'狐',src:'crowdFox',move:1,run:2,dance:0,stand:0,foot:3.4,stride:5,runStride:9},
 bird:{label:'鳥',src:'crowdBird',fly:true,foot:4},butterfly:{label:'蝶',src:'crowdButterfly',fly:true,foot:4.6},fish:{label:'魚',src:'crowdFish',fly:true,foot:4.6},
 file:{label:'読み込んだモデル',move:0,dance:0}
};
const SHAPES={text:'文字',text2:'文字2',heart:'ハート',disc:'円',ring:'輪',star:'星',flower:'花',grid:'四角い隊列',triangle:'三角',arrow:'矢印',spiral:'渦巻き',fishshape:'魚の形',sphere:'球（空中は立体）',building:'建物（空中は立体）'},MAX=5,files=new Map;

// ---------- 形 → 並ぶ位置 ----------
function drawShape(id,st){
 const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});c.width=c.height=600;x.fillStyle=x.strokeStyle='#fff';x.translate(300,300);x.beginPath();
 if(id.startsWith('text')){
  const f='900 260px "Hiragino Kaku Gothic StdN","Hiragino Sans","Noto Sans CJK JP","Noto Sans JP","Yu Gothic",system-ui,sans-serif',L=(st[id]||' ').split(/\\n/);x.font=f;const w=Math.max(...L.map(l=>x.measureText(l).width));c.width=Math.min(4096,w+60);c.height=L.length*290+30;x.font=f;x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';L.forEach((l,i)=>x.fillText(l,c.width/2,165+i*290));return c}
 if(id==='heart'){for(let i=0;i<=120;i++){const a=i/120*Math.PI*2;x.lineTo(16*Math.sin(a)**3*16.5,-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*16.5-30)}x.fill()}
 else if(id==='disc')x.arc(0,0,270,0,7),x.fill();
 else if(id==='ring'){x.lineWidth=80;x.arc(0,0,240,0,7);x.stroke()}
 else if(id==='star'){for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?125:290;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.fill()}
 else if(id==='flower'){for(let i=0;i<=300;i++){const a=i/300*Math.PI*2,r=150+130*Math.abs(Math.cos(a*2.5));x.lineTo(Math.sin(a)*r,-Math.cos(a)*r)}x.fill();x.globalCompositeOperation='destination-out';x.lineWidth=26;x.beginPath();x.arc(0,0,78,0,7);x.stroke()}
 else if(id==='grid')c.width=960,x.fillStyle='#fff',x.fillRect(0,0,960,600);
 else if(id==='triangle'){x.moveTo(0,-250);x.lineTo(290,240);x.lineTo(-290,240);x.fill()}
 else if(id==='arrow'){for(const [a,b] of [[-280,-70],[40,-70],[40,-200],[290,0],[40,200],[40,70],[-280,70]])x.lineTo(a,b);x.fill()}
 else if(id==='spiral'){x.lineWidth=52;for(let i=0;i<=400;i++){const a=i/400*Math.PI*5.2,r=20+i/400*245;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.stroke()}
 else if(id==='fishshape'){x.scale(-1,1);x.ellipse(-40,0,215,125,0,0,7);x.fill();x.beginPath();x.moveTo(130,0);x.lineTo(285,-135);x.lineTo(245,0);x.lineTo(285,135);x.fill();x.beginPath();x.moveTo(-60,-110);x.lineTo(40,-190);x.lineTo(80,-90);x.fill();x.globalCompositeOperation='destination-out';x.beginPath();x.arc(-165,-30,24,0,7);x.fill()}
 return c;
}
// 塗られた所に、ちょうどn個を等間隔で並べる
function maskSlots(c,n,W,H,rnd,jit){
 const x=c.getContext('2d',{willReadFrequently:true}),{width:w,height:h}=c,d=x.getImageData(0,0,w,h).data;let x0=w,x1=0,y0=h,y1=0,area=0;for(let y=0;y<h;y+=2)for(let i=0;i<w;i+=2)if(d[(y*w+i)*4+3]>128){area+=4;if(i<x0)x0=i;if(i>x1)x1=i;if(y<y0)y0=y;if(y>y1)y1=y}
 if(!area)throw Error('形に見える部分がありません。透過PNGか、白黒のはっきりした画像を使ってください。');
 const on=(a,b)=>a>=0&&b>=0&&a<w&&b<h&&d[((b|0)*w+(a|0))*4+3]>128,hex=s=>{const o=[];for(let j=0,y=y0+s*.4;y<=y1;j++,y=y0+s*.4+j*s*.866)for(let X=x0+(j%2?s*.75:s*.25);X<=x1;X+=s)if(on(X,y))o.push([X,y]);return o};
 let lo=.5,hi=Math.sqrt(area/n)*2.5+2,best=null;for(let i=0;i<18;i++){const m=(lo+hi)/2,p=hex(m);if(p.length>=n){lo=m;best=p}else hi=m}best||=hex(.5);
 // 余った分は、まばらに抜く
 while(best.length>n)best.splice(Math.floor(rnd()*best.length),1);while(best.length<n)best.push(best[Math.floor(rnd()*best.length)]);
 const k=Math.min(W/(x1-x0+1),H/(y1-y0+1)),P=new Float32Array(n*2),C=new Float32Array(n*3);
 best.forEach(([a,b],i)=>{P[i*2]=(a+(rnd()-.5)*lo*jit-(x0+x1)/2)*k;P[i*2+1]=(b+(rnd()-.5)*lo*jit-(y0+y1)/2)*k;const o=((b|0)*w+(a|0))*4;C.set([d[o]/255,d[o+1]/255,d[o+2]/255],i*3)});return {P,C,space:lo*k};
}
const baked3=new Map;
async function slotsOf(id,st,n){
 const rnd=random(st.seed*7+id.length*13),ground=st.place==='ground',W=6.9*st.wide,H=(ground?6:3.7)*st.wide,out=new Float32Array(n*3),f=files.get(id);let col=null,space;
 if(id==='building'||(id==='sphere'&&!ground)||f?.baked){
  let b=f?.baked||baked3.get(id);if(!b){b=bake(await SAMPLES[id].load(),{});baked3.set(id,b)}
  const m=Math.min(60000,n*10),s=samplePoints(b,m,st.seed),p=[0,0,0],q=new Float32Array(m*3),k=Math.min(W/b.dim[0],H/b.dim[1]);for(let i=0;i<m;i++){pointAt(b,s,i,0,p);q.set(ground?[p[0]*k,0,-p[1]*k*1]:p.map(v=>v*k),i*3)}
  let r=Math.sqrt(s.area*k*k/n)*1.05,pick=[];for(let t=0;t<30;t++,r*=.92){pick=[];const g=new Map,key=(a,b,c)=>a+','+b+','+c;for(let i=0;i<m&&pick.length<n;i++){const x=q[i*3],y=q[i*3+1],z=q[i*3+2],a=Math.floor(x/r),b=Math.floor(y/r),c=Math.floor(z/r);let ok=true;for(let u=-1;u<2&&ok;u++)for(let v=-1;v<2&&ok;v++)for(let w=-1;w<2&&ok;w++)for(const j of g.get(key(a+u,b+v,c+w))||[])if((q[j*3]-x)**2+(q[j*3+1]-y)**2+(q[j*3+2]-z)**2<r*r){ok=false;break}if(ok){const h=key(a,b,c);g.has(h)?g.get(h).push(i):g.set(h,[i]);pick.push(i)}}if(pick.length>=n)break}
  while(pick.length<n)pick.push(pick[Math.floor(rnd()*pick.length)]);col=new Float32Array(n*3);pick.forEach((i,j)=>{out.set(q.subarray(i*3,i*3+3),j*3);col.set(s.color.subarray(i*3,i*3+3),j*3)});space=r;
 }else{const s=maskSlots(f?.canvas||drawShape(id==='sphere'?'disc':id,st),n,W,H,rnd,st.jitter);for(let i=0;i<n;i++)out.set(ground?[s.P[i*2],0,s.P[i*2+1]]:[s.P[i*2],-s.P[i*2+1],(rnd()-.5)*st.depth],i*3);space=s.space;if(f)col=s.C}
 return {P:out,col,space};
}

// ---------- 描画 ----------
const VS=vatGLSL('A')+vatGLSL('B')+`
in float aV,aLay,aPart;in vec2 aUv;in vec3 aCol;in vec4 iPos,iRot,iTone;in vec2 iMisc;
uniform float uFeet,uSize,uClipB,uClipA,uFly,uRandom,uRipple,uIdle,uSizeVar,uFB;uniform int uGroupCol;uniform highp sampler2D uTurn;uniform float uAir;
out vec3 vP,vN,vC;out vec2 vUv;flat out float vLay;
// 動きの中での体の向き。違う向きの姿勢をそのまま混ぜると体がつぶれるので、向きをそろえてから混ぜる
float turnAt(float f,int row){int F=row==0?int(uVatIA.y):int(uVatIB.y);return texelFetch(uTurn,ivec2(int(mod(f,float(F))),row),0).r;}
vec3 ry(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,c*v.z-s*v.x);}
void main(){
 float seed=iMisc.x;vec3 r=h31(seed+1.);vec3 p,n,q,m;
 uFrDummy;
 float stay=iRot.z,ph=uRandom*r.x+uRipple*(iPos.x*.09+iPos.z*.06+iPos.y*.05);
 float fa=uFly>.5?(uClipA+ph)*uVatIA.y:(iRot.w+r.y)*uVatIA.y,fb=uFB>=0.?uFB:(uClipB+ph)*uVatIB.y;
 vatA(int(aV+.5),fa,p,n);if(uFly<.5&&stay>.001){vatB(int(aV+.5),fb,q,m);float a=turnAt(fa,0),b=turnAt(fb,1),d=b-a;d-=TAU*floor(d/TAU+.5);float g=a+d*stay;p=ry(mix(ry(p,-a),ry(q,-b),stay),g);n=normalize(ry(mix(ry(n,-a),ry(m,-b),stay),g)+1e-5);}
 float s=uSize*iPos.w*(1.+uSizeVar*(r.z-.5));p.y-=uFeet;p*=s;
 vec3 base=vec3(1);float yaw=iRot.x,pt=iRot.y;
 p.yz=mat2(cos(pt),-sin(pt),sin(pt),cos(pt))*p.yz;n.yz=mat2(cos(pt),-sin(pt),sin(pt),cos(pt))*n.yz;p.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*p.xz;n.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*n.xz;
 vec3 c=iPos.xyz;if(uAir>.5)c+=vec3(sin(uTime+r.x*TAU),sin(uTime*2.+r.y*TAU),cos(uTime+r.z*TAU))*uIdle*uSize;
 vec4 w=uM*vec4(p+c,1.);vP=w.xyz;vN=mat3(uM)*n;vUv=aUv;vLay=aLay;
 vec3 k=mix(aCol,iTone.rgb,iTone.a);float gr=uGroupCol==1?iMisc.y:r.y;vec3 pc=c;if(uAir<.5)pc=vec3(c.x,-c.z*.62,c.z);
 vC=iTone.a>0.&&uColorBy==0?k:uColorBy==0?aCol:colorize(k,pc,n,gr,uColorBy==3?seed*.0+iMisc.y*9.:aPart);
 if(uColorBy!=0)vC*=.45+.55*clamp(dot(aCol,vec3(.4,.5,.2))*1.25,0.,1.);
 gl_Position=projectionMatrix*viewMatrix*w;if(iPos.w<.002)gl_Position=vec4(9,9,9,1);}`.replace(' uFrDummy;\n','');
const FS=`precision highp sampler2DArray;in vec3 vP,vN,vC;in vec2 vUv;flat in float vLay;uniform sampler2DArray uTex;uniform float uTexK;
void main(){if(uMode==3){oC=vec4(1);return;}vec3 t=vLay<-.5?vec3(1):texture(uTex,vec3(vUv,vLay)).rgb;vec4 s=surf(vC*(uColorBy==0?t:mix(vec3(1),t,.6)),normalize(vN),vP,0.);emit(s.rgb,s.a);}`;
const FLOOR=[`in vec3 position;out vec3 vP;void main(){vec4 w=uM*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,`in vec3 vP;uniform float uFloorK;void main(){if(uMode==3)discard;float a=uFloorK*exp(-dot(vP.xz,vP.xz)*.035),s=shadowAt(vP,vec3(0,1,0));emit(mix(uAccent,vec3(.8),.55)*(.12+.88*s),a);}`];

function create({stage,state,app,THREE}){
 const scene=new THREE.Scene,groups=[],floorU={uFloorK:{value:0}},floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60).rotateX(-Math.PI/2),stage.material({vertex:FLOOR[0],fragment:FLOOR[1],uniforms:floorU}));floor.position.y=-.01;floor.renderOrder=-1;floor.frustumCulled=false;scene.add(floor);
 let sim=null,busy=true,job=0,cur='',kf=null;const first=()=>kf?kf.values(0):state;const models=new Map;
 // 種類ごとに「動くとき」「止まるとき」の動きを焼き込む
 async function species(id){
  const sp=id==='file'?files.get('species'):SPECIES[id];if(!sp)return null;const s0=first(),fast=s0.speed>=2.4&&sp.run!==undefined,stand=s0.stayMove==='stand',key=[id,sp.no||0,fast,stand].join();
  if(models.has(key))return models.get(key);
  const m=sp.model||await SAMPLES[sp.src].load(),A=bake(m,{clip:fast?sp.run:sp.move||0,inPlace:true,frames:90}),freeze=stand&&sp.stand===undefined&&!sp.fly;
  const B=sp.fly?A:freeze?A:bake(m,{clip:stand?sp.stand:Math.min(sp.dance,Math.max(0,m.clips.length-1)),inPlace:true,frames:260,fit:A.fit});
  let fb=-1;if(freeze){let best=1e9;for(let f=0;f<A.F;f++){let lo=1e9,hi=-1e9,l2=1e9,h2=-1e9;for(let i=0;i<A.V;i+=3){const x=A.pos[(f*A.V+i)*3],z=A.pos[(f*A.V+i)*3+2];lo=Math.min(lo,x);hi=Math.max(hi,x);l2=Math.min(l2,z);h2=Math.max(h2,z)}if(hi-lo+h2-l2<best){best=hi-lo+h2-l2;fb=f}}}
  let feet=1e9;for(let i=0;i<A.V;i++)feet=Math.min(feet,A.pos[i*3+1]);
  const foot=sp.foot||Math.max(1,Math.max(A.dim[0],A.dim[2])*.8),o={A,B,fb,feet:sp.fly&&!sp.flat?0:feet,foot,vA:makeVat(A),vB:A===B?null:makeVat(B),tex:layerTexture(A),stride:(fast?sp.runStride:sp.stride)||foot*1.4,fly:!!sp.fly||!A.dur};o.vB||=o.vA;
  const tw=Math.max(A.F,B.F),turn=new Float32Array(tw*2);[A,B].forEach((b,row)=>{for(let f=0;f<b.F;f++){let c=0,s=0;for(let i=0;i<A.V;i+=3){const x=A.pos[i*3],z=A.pos[i*3+2],j=(f*b.V+i)*3,X=b.pos[j],Z=b.pos[j+2];c+=x*X+z*Z;s+=z*X-x*Z}turn[row*tw+f]=Math.atan2(s,c)}});
  o.turn=new THREE.DataTexture(turn,tw,2,THREE.RedFormat,THREE.FloatType);o.turn.needsUpdate=true;models.set(key,o);return o;
 }
 const clearGroups=()=>{for(const g of groups.splice(0)){scene.remove(g.mesh);g.mesh.geometry.dispose();g.mesh.material.dispose()}};
 const timeline=(s=first())=>{ // 形の順番から、待つ・動く・集まるの並びを作る
  const L=s.shapes,once=s.play==='once',seg=[];L.forEach((id,i)=>{if(i||!once)seg.length&&seg.push({type:'roam',dur:s.roamT},{type:'gather',dur:s.gatherT,slot:i});else seg.push({type:'gather',dur:s.gatherT,slot:0});seg.push({type:'hold',dur:s.holdT,slot:i})});if(once)seg.push({type:'leave',dur:s.gatherT});else seg.push({type:'roam',dur:s.roamT},{type:'gather',dur:s.gatherT,slot:0,same:true});return seg};
 const length=s=>Math.max(2,Math.round(timeline(s).reduce((a,x)=>a+x.dur,0)*30));
 async function rebuild(){
  const s=first(),id=++job;busy=true;app.refresh();
  try{
   const list=[['spA',1],['spB',s.mixB],['spC',s.mixC]].filter(([k])=>s[k]!=='none'&&(s[k]!=='file'||files.has('species'))).map(([k,w])=>({id:s[k],w}));if(!list.length)list.push({id:'human',w:1});
   const ms=[];for(const x of list){const m=await species(x.id);if(id!==job)return;ms.push(m)}
   const wb=list.slice(1).reduce((a,x)=>a+x.w,0),share=list.map((x,i)=>i?x.w/Math.max(1,wb+.001):Math.max(0,1-wb)),tri=ms.reduce((a,m,i)=>a+m.A.tris*share[i],0),n=Math.max(8,Math.min(s.count,Math.floor(7e6/tri)));
   const slots=[];for(const x of s.shapes){slots.push(await slotsOf(x,s,n));if(id!==job)return}
   const space=Math.min(...slots.map(x=>x.space)),foot=space*s.body,seg=timeline();seg.forEach(x=>{if(x.slot!==undefined&&x.type!=='hold')x.slots=slots[x.slot].P;x.col=x.slot!==undefined?slots[x.slot].col:null});
   const once=s.play==='once',rnd=random(s.seed+3),out=new Float32Array(n*3),R=(s.place==='ground'?3:2.7)*s.wide*s.roamR;
   for(let i=0;i<n;i++){const a=rnd()*Math.PI*2,r=9.5+rnd()*3;out.set(s.place==='ground'?[Math.cos(a)*r,0,Math.sin(a)*r]:[(rnd()<.5?-1:1)*(8.5+rnd()*4),(rnd()-.5)*5,(rnd()-.5)*3],i*3)}
   seg.forEach(x=>{if(x.type==='leave')x.slots=out});
   if(id!==job)return;
   const r=await simulate({n,ground:s.place==='ground',foot,segs:seg,start:once?out:slots[0].P,once,loop:!once,speed:s.speed,align:s.align,cohere:s.cohere,avoid:s.avoid,wander:s.wander,path:s.path,groups:s.groups,R,dir:s.reverse?-1:1,face:s.face,seed:s.seed,...(kf&&LIVE.some(k=>kf.isAnimated(k))?{at:f=>{const v=kf.values(f);return Object.fromEntries(LIVE.map(k=>[k,v[k]]))}}:{})},()=>id===job);
   if(!r||id!==job)return;
   // 種類を割り当て、種類ごとに1回の描画にまとめる
   clearGroups();const kind=new Uint8Array(n),q=random(s.seed+29);for(let i=0;i<n;i++){let x=q(),k=0;for(let j=1;j<list.length;j++){if(x<share[j]){k=j;break}x-=share[j]}kind[i]=k}
   ms.forEach((m,k)=>{
    const ids=[];for(let i=0;i<n;i++)if(kind[i]===k)ids.push(i);if(!ids.length)return;
    const src=meshGeometry(m.A),g=new THREE.InstancedBufferGeometry;g.index=src.index;for(const a in src.attributes)g.setAttribute(a,src.attributes[a]);const I=(k,d)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(ids.length*k),k);if(d)a.setUsage(THREE.DynamicDrawUsage);return a};
    const a={iPos:I(4,true),iRot:I(4,true),iTone:I(4,true),iMisc:I(2)};ids.forEach((i,j)=>{a.iMisc.array[j*2]=i;a.iMisc.array[j*2+1]=s.colorMode==='group'?(i%Math.max(1,s.groups))/Math.max(1,s.groups-1):s.colorMode==='kind'?k/Math.max(1,ms.length-1):random(i+s.seed)()});for(const x in a)g.setAttribute(x,a[x]);g.instanceCount=ids.length;g.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e6);
    const U={...vatUniforms('A'),...vatUniforms('B'),uTex:{value:m.tex},uFeet:{value:m.feet},uSize:{value:foot/m.foot},uClipA:{value:0},uClipB:{value:0},uFly:{value:m.fly?1:0},uRandom:{value:0},uRipple:{value:0},uIdle:{value:0},uSizeVar:{value:0},uFB:{value:m.fb},uGroupCol:{value:0},uTurn:{value:m.turn},uAir:{value:s.place==='air'?1:0}};
    const mesh=new THREE.Mesh(g,stage.material({vertex:VS,fragment:FS,uniforms:U}));mesh.frustumCulled=false;scene.add(mesh);groups.push({mesh,U,m,ids,a});
   });
   sim={...r,seg,foot};cur='';const e=document.getElementById('cr-info');if(e)e.textContent=`${n.toLocaleString()}体・1体の幅 ${(foot).toFixed(2)}・${(r.total/30).toFixed(1)}秒`+(n<s.count?'（描く面が多いため、数を減らしています）':'');
  }catch(e){console.error(e);app.toast(e.message||String(e))}
  finally{if(id===job){busy=false;app.refresh()}}
 }
 function fill(f){ // 記録から、その時刻の全員の位置を取り出す
  const {D,n,total,seg}=sim,x=Math.min(sim.frames-1,f/STEP),a=Math.floor(x),b=Math.min(sim.frames-1,a+1),t=x-a,A=a*n*K,B=b*n*K;
  let u=0,at=null,from=null,mix=1,scale=1,time=f/30;for(const s of seg){if(time<u+s.dur+1e-6){at=s;break}u+=s.dur;if(s.slots)from=s}at||=seg[seg.length-1];if(!from){from=state.play==='once'?at:{col:seg[0].col,map:null}}
  const to=at.slots&&at.type==='gather'?at:from;mix=to===at?Math.min(1,Math.max(0,(time-u)/at.dur*1.4-.4)):1;const useCol=state.imageColor;
  if(state.play==='once'){if(at===seg[0])scale=Math.min(1,(time-u)/.5);if(at.type==='leave')scale=Math.min(1,Math.max(0,(at.dur-(time-u))/.6))}
  for(const g of groups){const p=g.a.iPos.array,r=g.a.iRot.array,c=g.a.iTone.array,cy=1/(g.m.stride*sim.foot/g.m.foot);
   g.ids.forEach((i,j)=>{
    const q=A+i*K,w=B+i*K,m=j*4;for(let k=0;k<3;k++)p[m+k]=D[q+k]+(D[w+k]-D[q+k])*t;p[m+3]=scale;
    let dy=D[w+3]-D[q+3];dy-=Math.PI*2*Math.round(dy/(Math.PI*2));r[m]=D[q+3]+dy*t;r[m+1]=D[q+4]+(D[w+4]-D[q+4])*t;r[m+2]=D[q+5]+(D[w+5]-D[q+5])*t;const e=D[w+6]<D[q+6]?0:D[w+6]-D[q+6];r[m+3]=(D[q+6]+e*t)*cy;
    if(useCol&&(from.col||to.col)){const h=(s,k)=>s.col?s.col[(s.map?s.map[i]:i)*3+k]:.8,ka=from.col?1:0,kb=to.col?1:0;for(let k=0;k<3;k++)c[m+k]=h(from,k)+(h(to,k)-h(from,k))*mix;c[m+3]=ka+(kb-ka)*mix}else c[m+3]=0;
   });for(const k of ['iPos','iRot','iTone'])g.a[k].needsUpdate=true}
 }
 const KEYS=['shapes','count','seed','text','text2','place','wide','jitter','depth','body','spA','spB','spC','mixB','mixC','stayMove','holdT','roamT','gatherT','speed','align','cohere','avoid','wander','path','groups','roamR','reverse','face','colorMode','play'],LIVE=['speed','align','cohere','avoid','wander','reverse','face'];
 let timer=0,sig='';const api={
  total:s=>s.play==='endless'?Infinity:length(s),isBusy:()=>busy,ready:()=>!!sim,
  // 群れの動きは全コマを先に計算しておく。計算に使う設定か、そのキーが変わった時だけ計算し直す
  edited(k){kf=k;const {base,tracks}=kf.doc,now=JSON.stringify(KEYS.map(x=>[base[x],tracks[x]]));if(now===sig)return;sig=now;clearTimeout(timer);job++;busy=true;timer=setTimeout(rebuild,sim?120:0)},
  prepare(){return busy?new Promise(ok=>{const t=setInterval(()=>{if(!busy){clearInterval(t);ok()}},20)}):null},rebuild,
  frame(T){
   const s=state,f=T.f%sim.total;fill(f);floorU.uFloorK.value=s.place==='ground'?s.floor:0;floor.visible=s.place==='ground'&&s.floor>0;
   for(const g of groups){const {U,m}=g;setVat(U,m.vA,'A');setVat(U,m.vB,'B');U.uClipA.value=m.A.dur?T.cycle(s.animSpeed/m.A.dur,'a'+m.A.dur):0;U.uClipB.value=m.B.dur?T.cycle(s.animSpeed/m.B.dur,'b'+m.B.dur):0;U.uRandom.value=s.randomK;U.uRipple.value=s.ripple;U.uIdle.value=s.idle*4;U.uSizeVar.value=s.sizeVar;U.uGroupCol.value=s.colorMode==='random'?0:1}
   return scene;
  },renderOpts:()=>({range:7,shadowR:6.6})};
 app.crowd=api;return api;
}

// ---------- 形の並びの編集 ----------
function shapeEditor(d,app){
 const {el,state}=app,list=el('div','v2-stack'),add=el('button','','＋ 形を追加'),open=el('button','','画像・モデルから追加'),f=el('input'),row=el('div','v2-grid');row.style.setProperty('--cols',2);add.type=open.type='button';add.id='shape-add';f.type='file';f.multiple=true;f.hidden=true;f.accept='.glb,.gltf,.bin,.fbx,.obj,.mtl,.svg,image/*';row.append(add,open);
 d.append(el('p','v2-help','集まる形の順番'),list,row,f,el('p','v2-help','上から順に集まり、最後は1番目に戻ります。透過PNG・SVGのロゴのほか、3Dモデルも形にできます。'));
 const put=a=>app.set({shapes:a});add.onclick=()=>{if(app.busy())return;if(state.shapes.length>=MAX)return app.toast(`形は${MAX}個までです`);put([...state.shapes,Object.keys(SHAPES).find(k=>!state.shapes.includes(k))||'heart'])};
 open.onclick=()=>{if(!app.busy())f.click()};f.onchange=()=>{wantSpecies=false;void app.openFiles([...f.files]);f.value=''};
 let shown='';shapeEditor.show=()=>{const key=[...state.shapes,files.size].join();if(key===shown)return;shown=key;list.replaceChildren(...state.shapes.map((s,i)=>{
  const r=el('div','v2-line'),sel=el('select'),b=(t,l,fn,dis)=>{const x=el('button','',t);x.type='button';x.ariaLabel=x.title=l;x.disabled=dis;x.onclick=()=>{if(!app.busy())fn()};return x};sel.ariaLabel=(i+1)+'番目の形';
  for(const [k,v] of [...Object.entries(SHAPES),...[...files].filter(([k])=>k!=='species').map(([k,v])=>[k,'📄 '+v.name])]){const o=el('option','',v);o.value=k;sel.append(o)}sel.value=s;sel.onchange=()=>{const a=[...state.shapes];a[i]=sel.value;put(a)};
  const mv=j=>{const a=[...state.shapes];[a[i],a[j]]=[a[j],a[i]];put(a)};r.append(sel,b('↑','上へ',()=>mv(i-1),i===0),b('↓','下へ',()=>mv(i+1),i===state.shapes.length-1),b('−','削除',()=>put(state.shapes.filter((_,j)=>j!==i)),state.shapes.length<=1));return r}))};
}
const textInput=(text,label)=>({text,label,max:40,show:s=>s.shapes.includes(text)});
let wantSpecies=true,fileNo=0,speciesOff=null,spBefore='human';
function speciesFile(d,app){
 const {el}=app,b=el('button','v2-full','自分のモデルを群れにする（GLB / FBX / OBJ）'),f=el('input');b.type='button';b.id='species-open';f.type='file';f.multiple=true;f.hidden=true;f.accept='.glb,.gltf,.bin,.fbx,.obj,.mtl,.blend,image/*';b.onclick=()=>{if(!app.busy())f.click()};f.onchange=()=>{wantSpecies=true;void app.openFiles([...f.files]);f.value=''};
 const i=el('p','v2-help');i.id='cr-info';speciesOff=el('button','v2-full','外す');speciesOff.type='button';speciesOff.id='species-off';speciesOff.hidden=true;speciesOff.style.marginTop='4px';
 speciesOff.onclick=()=>{if(app.busy())return;files.delete('species');speciesOff.hidden=true;const s=app.state,c={};if(s.spA==='file')c.spA=spBefore;for(const k of ['spB','spC'])if(s[k]==='file')c[k]='none';if(Object.keys(c).length)app.set(c);else void app.crowd.rebuild();app.toast('外しました')};
 d.append(b,f,speciesOff,i,el('p','v2-help','モデルは前（画面の手前側）を向けて書き出してください。動きが2つ以上あれば、1番目を移動、2番目を止まっているときに使います。1体1,000〜3,000面くらいが目安です。'));
}
async function onFiles(list,app){
 const model=list.some(f=>/\.(glb|gltf|fbx|obj|blend)$/i.test(f.name));
 try{
  if(model&&wantSpecies){const m=await loadFiles(list);if(!m.root)throw Error('モデルを読み込めませんでした。');const n=m.clips.length;files.set('species',{no:++fileNo,model:m,move:0,dance:Math.min(1,Math.max(0,n-1)),name:m.name,fly:n<2,flat:true});if(app.state.spA!=='file')spBefore=app.state.spA;if(speciesOff)speciesOff.hidden=false;app.toast('モデルを群れにしました');if(app.state.spA==='file')void app.crowd.rebuild();else app.set({spA:'file'})}
  else{
   const add=[];if(model){const m=await loadFiles(list),b=bake(m,{frames:2});add.push([m.name,{baked:b,name:m.name}])}
   else for(const f of list){if(!/^image\//.test(f.type)&&!/\.svg$/i.test(f.name))continue;const img=new Image,url=URL.createObjectURL(f);img.src=url;await img.decode();const w=img.naturalWidth||1000,h=img.naturalHeight||1000,k=1000/Math.max(w,h),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
    // 透明な所がない画像は、明るい背景を抜く
    const d=x.getImageData(0,0,c.width,c.height);let clear=0;for(let i=3;i<d.data.length;i+=4)if(d.data[i]<128)clear++;if(clear<d.data.length/4*.01){const e=[0,1,2].map(j=>d.data[j]);for(let i=0;i<d.data.length;i+=4)if(Math.abs(d.data[i]-e[0])+Math.abs(d.data[i+1]-e[1])+Math.abs(d.data[i+2]-e[2])<90)d.data[i+3]=0;
     // 背景と混ざった縁を2画素けずる
     for(let q=0;q<2;q++){const A=d.data.filter((_,i)=>i%4===3),W=c.width;for(let i=0;i<A.length;i++)if(!A[i-1]||!A[i+1]||!A[i-W]||!A[i+W])d.data[i*4+3]=0}x.putImageData(d,0,0)}
    add.push([f.name,{canvas:c,name:f.name}])}
   if(!add.length)throw Error('画像か3Dモデルを選んでください。');const ids=add.map(([,v])=>{const id='file:'+(++fileNo);files.set(id,v);SHAPES[id]&&delete SHAPES[id];return id}),cur=app.state.shapes;
   app.set({shapes:[...cur.slice(0,Math.max(0,MAX-ids.length)),...ids].slice(0,MAX),imageColor:!model,...(model?{}:{colorBy:0})});app.toast('形に追加しました');
  }
 }catch(e){app.toast(e.message||String(e));console.warn(e)}
 wantSpecies=!0;return true;
}
const sp=o=>({...Object.fromEntries(Object.entries(SPECIES).map(([k,v])=>[k,v.label])),...o});
createApp({no:'T-0035',title:'Crowd Morphing',fixedIds:['shapes','count','text','text2','place','wide','jitter','depth','body','spA','spB','spC','mixB','mixC','stayMove','holdT','roamT','gatherT','roamR','colorMode','groups','path'],media:()=>[...files.values()].map(f=>f.name),slug:'CrowdMorphing',looks,themes,models:null,create,onFiles,frameBox:[3.6,2.3],
 defaults:{place:'ground',spA:'human',spB:'none',spC:'none',mixB:.3,mixC:.2,count:420,body:1.05,shapes:['heart','text'],text:'ART',text2:'光',wide:1,jitter:.15,depth:.5,holdT:2.5,roamT:4,gatherT:3.5,stayMove:'dance',face:'front',path:'circle',groups:3,speed:2,align:1,cohere:.5,avoid:1,wander:.5,roamR:1,reverse:false,randomK:1,ripple:0,idle:.06,sizeVar:.15,colorMode:'random',imageColor:true,floor:0,cam:TOP,shadow:.75,lightA:-35,lightE:52,glow:.25,glowKey:.7,finish:0,colorBy:2,camPeriod:12},
 sections:[
  {title:'群れの種類',items:[{choice:'place',label:'動く場所',options:{ground:'地面を歩く',air:'空中・水中'},cols:2},{choice:'spA',label:'1種類目',options:sp(),cols:3},{choice:'spB',label:'2種類目',options:sp({none:'なし'}),cols:4},{range:'mixB',label:'2種類目の割合',min:.02,max:.9,step:.02,fmt:fmt.pct,show:s=>s.spB!=='none'},{choice:'spC',label:'3種類目',options:sp({none:'なし'}),cols:4,show:s=>s.spB!=='none'},{range:'mixC',label:'3種類目の割合',min:.02,max:.9,step:.02,fmt:fmt.pct,show:s=>s.spC!=='none'},{custom:speciesFile},{range:'count',label:'数',min:20,max:3000,step:20,fmt:fmt.int,fixed:true},{range:'body',label:'1体の大きさ（間隔に対して）',min:.3,max:2.5,step:.05,fmt:fmt.x},{range:'sizeVar',label:'大きさのばらつき',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)}]},
  {title:'集まる形',items:[{custom:shapeEditor,update:()=>shapeEditor.show()},textInput('text','文字'),textInput('text2','文字2'),{range:'wide',label:'形の大きさ',min:.3,max:2,step:.05,fmt:fmt.x,fixed:true},{range:'jitter',label:'並びの乱れ',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct,'整列')},{range:'depth',label:'奥行きの散らばり',min:0,max:3,step:.1,fmt:fmt.or0(fmt.f2),show:s=>s.place==='air'},{choice:'face',label:'集まったときの向き',options:{front:'正面',side:'横',up:'背中を見せる',out:'外向き',in:'中心向き',random:'ばらばら'}},{toggle:'imageColor',label:'画像の色を使う',show:s=>s.shapes.some(x=>x.startsWith('file:'))}]},
  {title:'群れの動き',items:[{range:'holdT',label:'形で止まる時間',min:.5,max:12,step:.5,fmt:fmt.sec},{range:'roamT',label:'散って動く時間',min:.5,max:12,step:.5,fmt:fmt.sec},{range:'gatherT',label:'集まる時間',min:1,max:10,step:.5,fmt:fmt.sec},{choice:'path',label:'移動のしかた',options:{circle:'円を回る',vortex:'渦',eight:'8の字',sweep:'左右へ流れる',split:'分裂する',free:'自由に歩く'}},{range:'groups',label:'分かれる数',min:2,max:8,step:1,show:s=>s.path==='split'||s.colorMode==='group'},{range:'roamR',label:'動く範囲',min:.3,max:2,step:.05,fmt:fmt.x},{toggle:'reverse',label:'逆回り',show:s=>['circle','vortex','split'].includes(s.path)},{range:'speed',label:'移動の速さ',min:.4,max:6,step:.1,fmt:fmt.f2,note:'人・狐・ロボットは、2.4以上で走ります。'},{range:'align',label:'向きをそろえる',min:0,max:3,step:.1,fmt:fmt.or0(fmt.f2)},{range:'cohere',label:'寄り集まる',min:0,max:3,step:.1,fmt:fmt.or0(fmt.f2)},{range:'avoid',label:'ぶつからないよう避ける',min:0,max:3,step:.1,fmt:fmt.or0(fmt.f2)},{range:'wander',label:'寄り道',min:0,max:2,step:.05,fmt:fmt.or0(fmt.f2)}]},
  {title:'1体ごとの動き',items:[{choice:'stayMove',label:'止まっているとき',options:{dance:'踊る・動く',stand:'静かに立つ'},cols:2,show:s=>s.place==='ground'},{range:'animSpeed',label:'動きの速さ',min:0,max:3,step:.05,fmt:fmt.or0(fmt.x,'停止')},{range:'randomK',label:'動きのずれ',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct,'全員同時')},{range:'ripple',label:'動きを波のように伝える',min:0,max:4,step:.1,fmt:fmt.or0(fmt.f2)},{range:'idle',label:'空中のゆらぎ',min:0,max:.5,step:.01,fmt:fmt.or0(fmt.f2),show:s=>s.place==='air'}]},
  {title:'色分け・床',items:[{choice:'colorMode',label:'「ばらばら」の配り方',options:{random:'1体ずつ',kind:'種類ごと',group:'グループごと'}},{range:'floor',label:'床の光（影が落ちる）',min:0,max:1,step:.02,fmt:fmt.or0(fmt.pct),show:s=>s.place==='ground'},{choice:'finish',label:'質感',options:{0:'標準',1:'金属',2:'陶器',3:'発光',4:'ガラス',5:'アニメ',6:'ホログラム'},cols:4}]}],
 playItems:[],playNotes:{endless:'すべての形を順にめぐり、くり返します。好きな長さで録画できます。',loop:'すべての形をめぐって最初に戻るまでを、つながる1本にします。長さは「止まる・動く・集まる」の時間で決まります。',once:'画面の外から集まり、すべての形になった後、外へ去ります。'},
 clean:(k,v)=>k==='shapes'?(Array.isArray(v)?(a=>a.length?a:undefined)(v.filter(x=>SHAPES[x]).slice(0,MAX)):undefined):k==='text'||k==='text2'?String(v).slice(0,30):undefined
});
