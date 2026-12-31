// No.T-0016 Particle Morphing: 3Dモデル・画像・SVG・文字の間を、粒子が連続して変形する
import {createApp,fmt} from './kit/ui.js?v=20261231-12';
import {samplePoints,pointAt,makeVat,vatUniforms,setVat,vatGLSL,bake,loadFiles,octPack,rng} from './kit/model.js?v=20261231-12';
import {pickSamples} from './kit/samples.js?v=20261231-12';

const MODELS=pickSamples('human','fox','robot','building','heart','sphere','knot','diamond','bird','butterfly');
const CLIP_OF={human:[['human','人：ダンス',0],['human:1','人：ターン',1],['human:2','人：歩く',2],['human:3','人：走る',3]]};
const SHAPES={};for(const [id,m] of Object.entries(MODELS))for(const [k,l,c] of CLIP_OF[id]||[[id,m.label,0]])SHAPES[k]={label:l,model:id,clip:c};
SHAPES.text={label:'文字'};SHAPES.text2={label:'文字2'};
const MAX_SHAPES=6,files=new Map; // 読み込んだファイル: id→{label,baked|image}

const themes=[['シアンと紫',['#35D6FF','#5B7CFF','#C04DFF'],'#BFF4FF'],['炎',['#FF3B1F','#FF8A1F','#FFE08A'],'#FFF0C0'],['金',['#8A5A14','#E0A93B','#FFF0B8'],'#FFF6D8'],['氷',['#2F6BFF','#8FE3FF','#FFFFFF'],'#FFFFFF'],['桜',['#FF6FA8','#FFB7D2','#FFFFFF'],'#FFE3EE'],['新緑',['#0FA36B','#7BE36A','#F2FFB0'],'#F0FFD0'],['夕焼け',['#3A2A8C','#E0457B','#FFB347'],'#FFE0B0'],['白',['#FFFFFF'],'#FFFFFF'],['虹',['#FF4D4D','#FFC24D','#5BE37A','#4DB8FF','#A24DFF'],'#FFFFFF'],['藍と朱',['#1B3A8C','#E8482C'],'#FFD9C9']];
const looks={
 body:['人 → 狐 → 建物',{shapes:['human','fox','building'],colors:themes[0][1],accent:themes[0][2],colorBy:1}],
 logo:['文字 → 人 → ハート',{shapes:['text','human:1','heart'],match:'height',delay:'up',swirl:.5,turb:1.1,burst:.9,boost:.6,colors:themes[2][1],accent:themes[2][2],colorBy:1}],
 vortex:['渦を巻いて変わる',{shapes:['sphere','knot','diamond'],swirl:1.6,turb:.35,delay:'up',spread:.6,colors:themes[4][1],accent:themes[4][2],colorBy:5,spin:4}],
 burst:['弾けて集まる',{shapes:['human:3','butterfly','bird'],burst:2.2,turb:1.2,delay:'random',spread:.35,morphSec:2.4,colors:themes[1][1],accent:themes[1][2],colorBy:1,shape:'glow',size:.022}],
 gold:['金の砂（立体の粒）',{shapes:['human','building','robot'],shape:'ball',size:.034,count:60000,colors:themes[2][1],accent:'#FFE9B0',lift:-.6,turb:.6,delay:'up',spread:.75,colorBy:2,glow:.2,relief:1,hideBack:1}],
 smoke:['煙のように溶ける',{shapes:['human:1','fox','human'],turb:2.4,flowScale:.7,delay:'noise',spread:.7,holdSec2:1.2,morphSec:4,colors:themes[3][1],accent:'#FFFFFF',colorBy:1,size:.013,count:200000,alpha:.35}],
 facade:['建物が人になる',{shapes:['building','human:2'],delay:'left',spread:.8,arc:1.1,turb:.4,colors:themes[6][1],accent:themes[6][2],colorBy:1,count:180000,size:.016,alpha:1,relief:.5}],
 real:['元の色のまま',{shapes:['robot','fox','building'],colorBy:0,shape:'dot',blend:'normal',alpha:1,size:.022,glow:.25,relief:1,hideBack:1,turb:.7,delay:'center'}]
};
const uni=(A,B)=>({...vatUniforms('A'),...vatUniforms('B'),uDA:{value:null},uDB:{value:null},uK:{value:0},uSp:{value:.5},uDelay:{value:0},uEase:{value:1},uP:{value:null},uFlow:{value:null},uSize:{value:.02},uShape:{value:0},uRel:{value:.6},uHide:{value:0},uAlpha:{value:.8},uIdle:{value:.02},uTw:{value:.3},uIO:{value:null},uBoost:{value:1}});
const VS=vatGLSL('A')+vatGLSL('B')+`
in float aI;uniform highp sampler2D uDA,uDB;uniform float uK,uSp,uEase,uSize,uRel,uHide,uAlpha,uIdle,uTw,uBoost;uniform int uDelay,uShape;uniform vec4 uP,uIO;uniform vec2 uFlow;uniform vec3 uL;
out vec4 vC;out float vG;
vec3 unpk(float f){return vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.;}
void get(bool b,int i,out vec3 p,out vec3 n,out vec3 c,out float part){ivec2 q=ivec2((i%1024)*2,i/1024);vec4 a,d;
 if(b){a=texelFetch(uDB,q,0);d=texelFetch(uDB,q+ivec2(1,0),0);vatTriB(a.xyz,vec2(a.w,d.y),uFrB,p,n);}else{a=texelFetch(uDA,q,0);d=texelFetch(uDA,q+ivec2(1,0),0);vatTriA(a.xyz,vec2(a.w,d.y),uFrA,p,n);}c=unpk(d.x);part=d.z;}
void main(){
 int i=int(aI+.5);vec3 r=h31(aI+1.),r2=h31(aI*1.37+77.),A,B,nA,nB,cA,cB;float pA,pB;get(false,i,A,nA,cA,pA);get(true,i,B,nB,cB,pB);
 float d=0.;vec3 q=A*.25;
 if(uDelay==1)d=q.x*.6+.5;else if(uDelay==2)d=q.y+.5;else if(uDelay==3)d=length(q.xy)*1.2;else if(uDelay==4)d=r.x;else if(uDelay==5)d=vn(A*1.3+7.)*1.3-.15;else if(uDelay==6)d=.5-q.y;
 d=clamp(d+(r.y-.5)*.12,0.,1.);
 float k=clamp((uK-d*uSp)/(1.-uSp),0.,1.),e=mix(k,k*k*k*(k*(k*6.-15.)+10.),uEase),m=sin(PI*k);m*=m;
 vec3 p=mix(A,B,e),n=normalize(mix(nA,nB,e)+1e-4);
 // 途中だけに効く動き。両端では必ず0になるので、形は正確に合う
 vec3 o=normalize(vec3(p.x,p.y*.7,p.z)+(r-.5)*1.2+1e-4);p+=o*uP.x*m*(.35+r.z);
 float a=uP.y*PI*m*(1.25-.5*length(p.xz)*.4);p.xz=rot(a)*p.xz;
 p.y+=uP.z*m*(.6+.8*r.x);p.z+=uP.w*m*(.7+.6*r.y);
 p+=flow(p*uFlow.x+3.,uTime*2.+aI*0.)*uFlow.y*m*(.3+r2.x*1.2);
 p+=flow(p*1.6+r*.4,uTime*2.)*uIdle;
 // 登場・退場
 float io=clamp(uIO.x*1.5-r.x*.5,0.,1.),z=(1.-io)*(1.-io);if(z>0.){p+=flow(p*.5+r*.8,uTime*2.)*z*1.8+vec3((r.x-.5)*5.,(r.y-.3)*3.,(r.z-.5)*5.)*z*uIO.y;p.xz=rot(z*2.*uIO.z)*p.xz;}
 vec3 base=mix(cA,cB,e),c=colorize(base,p,n,r.z,mix(pA,pB,step(.5,e)));
 vec4 w=uM*vec4(p,1.);vec3 N=normalize(mat3(uM)*n);vec3 V=normalize(cameraPosition-w.xyz);
 float lit=.28+.85*max(dot(N,uL),0.)+.5*pow(1.-abs(dot(N,V)),3.);c*=mix(1.,lit,uRel*(1.-m*.7));
 float vis=mix(1.,smoothstep(-.05,.3,dot(N,V)),uHide*(1.-m));
 c+=uAccent*m*.26*uBoost;c*=1.+uTw*(sin(uTime*6.+r.x*50.)*.5+.5)*r.y*1.6-uTw*.4;
 vC=vec4(c,uAlpha*vis*smoothstep(0.,.25,io));vG=m;
 vec4 v=viewMatrix*w;gl_Position=projectionMatrix*v;gl_PointSize=clamp(uSize*(.55+.9*r2.y*r2.y)*(1.+m*.25)*projectionMatrix[1][1]*uRes.y*.5/max(-v.z,.01),1.,180.);
 if(vC.a<.004)gl_Position=vec4(9,9,9,1);
}`;
const FS=`in vec4 vC;in float vG;uniform int uShape;uniform float uBr;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),a;vec3 c=vC.rgb;
 if(uShape==0){a=exp(-r*r*4.)*smoothstep(1.,.7,r);}
 else if(uShape==1){a=smoothstep(1.,.75,r);}
 else if(uShape==2){if(r>1.)discard;vec3 n=vec3(q.x,-q.y,sqrt(1.-r*r));a=vC.a>.3?1.:0.;if(a<.5)discard;c*=.35+.8*max(dot(n,normalize(vec3(.4,.6,.7))),0.);c+=pow(max(dot(n,normalize(vec3(.35,.5,.8))),0.),24.)*.6;}
 else if(uShape==3){a=max(0.,1.-abs(q.x*q.y)*16.-r*.9);a+=exp(-r*r*14.);}
 else {a=step(max(abs(q.x),abs(q.y)),.86);}
 emit(c*uBright,uShape==2?1.:clamp(a,0.,1.)*vC.a);}`;
const SHAPE_ID={glow:0,dot:1,ball:2,star:3,square:4},DELAY_ID={same:0,left:1,up:2,center:3,random:4,noise:5,down:6};

// 画像・文字 → 点の集まり（頂点だけのモデルとして扱う）
function pointsFromCanvas(c,depth){
 const x=c.getContext('2d',{willReadFrequently:true}),{width:w,height:h}=c,d=x.getImageData(0,0,w,h).data;let clear=0;for(let i=3;i<d.length;i+=4)if(d[i]<128)clear++;
 const cut=clear>w*h*.02,ids=[];for(let i=0;i<w*h;i++){const o=i*4;if(cut?d[o+3]>=128:Math.max(d[o],d[o+1],d[o+2])>20)ids.push(i)}
 if(!ids.length)throw Error('画像に見える部分がありません。');
 let x0=w,x1=0,y0=h,y1=0;for(const i of ids){const a=i%w,b=i/w|0;x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)}
 const s=Math.min(4/(y1-y0+1),6.6/(x1-x0+1));return {ids,w,d,cx:(x0+x1)/2,cy:(y0+y1)/2,s,depth};
}
function samplesFromPoints(P,n,seed){
 const R=rng(seed),V=n,pos=new Float32Array(V*3),normal=new Float32Array(V*3),color=new Float32Array(V*3),tri=new Float32Array(n*3),bary=new Float32Array(n*2).fill(1/3);
 for(let i=0;i<n;i++){const id=P.ids[Math.min(P.ids.length-1,Math.floor((i+R())/n*P.ids.length))],o=id*4,c=[P.d[o]/255,P.d[o+1]/255,P.d[o+2]/255],l=(c[0]+c[1]+c[2])/3;
  pos.set([(id%P.w-P.cx+R()-.5)*P.s,-((id/P.w|0)-P.cy+R()-.5)*P.s,(R()-.5)*P.depth+(l-.5)*P.depth*.6],i*3);normal[i*3+2]=1;color.set(c,i*3);tri.fill(i,i*3,i*3+3)}
 return {baked:{V,F:1,dur:0,pos,normal,part:new Uint8Array(V)},samples:{n,tri,bary,color,part:new Float32Array(n)}};
}
function textCanvas(t){const c=document.createElement('canvas'),x=c.getContext('2d'),font='900 300px "Hiragino Kaku Gothic StdN","Hiragino Sans","Noto Sans CJK JP","Noto Sans JP","Yu Gothic",system-ui,sans-serif',L=(t||' ').split(/\n|\\n/);x.font=font;c.width=Math.min(4096,Math.max(...L.map(l=>x.measureText(l).width))+80);c.height=L.length*340+60;x.font=font;x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';L.forEach((l,i)=>x.fillText(l,c.width/2,200+i*340));return c}

// 粒子の対応付け: 両方の形を同じ基準で並べ、同じ順番どうしを結ぶ
function spread3(v){v&=1023;v=(v|v<<16)&0x30000ff;v=(v|v<<8)&0x300f00f;v=(v|v<<4)&0x30c30c3;return (v|v<<2)&0x9249249}
function order(b,s,mode){
 const n=s.n,ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i;if(mode==='random')return ix;
 const key=new Float64Array(n),p=[0,0,0];
 for(let i=0;i<n;i++){pointAt(b,s,i,0,p);key[i]=mode==='height'?p[1]:mode==='radial'?Math.hypot(...p):mode==='side'?p[0]:
  (g=>spread3(g(p[0]))|spread3(g(p[1]))<<1|spread3(g(p[2]))<<2)(v=>Math.min(1023,Math.max(0,Math.floor((v+3.2)/6.4*1024))))>>>0}
 return ix.sort((a,c)=>key[a]-key[c]);
}

function create({stage,state,app,THREE}){
 const scene=new THREE.Scene,mats={};let geo=null,points=null,built=new Map,lastKey='',job=0,busy=true,note='';const bakedCache=new Map;
 const U=uni();U.uP.value=new THREE.Vector4;U.uFlow.value=new THREE.Vector2;U.uIO.value=new THREE.Vector4(1,1,1,0);
 for(const add of [true,false])mats[add]=stage.material({vertex:VS,fragment:FS,uniforms:U,add,depthWrite:!add});
 points=new THREE.Points(new THREE.BufferGeometry,mats.true);points.frustumCulled=false;scene.add(points);
 async function source(id,v){
  if(id==='text'||id==='text2')return {points:pointsFromCanvas(textCanvas(v[id]),v.depth)};
  if(files.has(id))return files.get(id);
  const s=SHAPES[id];if(!bakedCache.has(id)){const m=await MODELS[s.model].load();bakedCache.set(id,{baked:bake(m,{clip:s.clip,inPlace:true,frames:220})})}return bakedCache.get(id);
 }
 // 形ごとに「粒子番号→表面の点」の表を作る
 function build(src,n,v){
  let b=src.baked,s;if(src.points)({baked:b,samples:s}=samplesFromPoints(src.points,n,v.seed));else s=samplePoints(b,n,v.seed);
  const ix=order(b,s,v.match),W=2048,H=Math.ceil(n/1024),d=new Float32Array(W*H*4);
  for(let i=0;i<n;i++){const j=ix[i],o=i*8;d[o]=s.tri[j*3];d[o+1]=s.tri[j*3+1];d[o+2]=s.tri[j*3+2];d[o+3]=s.bary[j*2];const c=k=>Math.round(Math.min(1,s.color[j*3+k])*255);d[o+4]=c(0)*65536+c(1)*256+c(2);d[o+5]=s.bary[j*2+1];d[o+6]=s.part[j]}
  const t=new THREE.DataTexture(d,W,H,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;const q=src.vat&&!src.points?src.vat:makeVat(b);if(!src.points)src.vat=q;
  return {baked:b,vat:q,tex:t,dispose(){t.dispose();if(src.points)q.dispose()}};
 }
 const keyOf=(s,v)=>[s,v.count,v.match,v.seed,s.startsWith('text')?v[s]+v.depth:''].join('|');
 async function rebuild(v={...state}){
  const id=++job,n=v.count,list=[...new Set(v.shapes)];
  busy=true;try{
   const next=new Map;
   for(const s of list){const k=keyOf(s,v);if(built.has(k)){next.set(k,built.get(k));continue}const src=await source(s,v);if(id!==job){for(const [q,o] of next)if(!built.has(q))o.dispose();return}next.set(k,build(src,n,v));await new Promise(r=>setTimeout(r))}
   if(id!==job){for(const [q,o] of next)if(!built.has(q))o.dispose();return}
   for(const [k,o] of built)if(!next.has(k))o.dispose();built=next;api.slots=v.shapes.map(s=>next.get(keyOf(s,v)));
   if(geo?.n!==n){geo?.g.dispose();const g=new THREE.BufferGeometry,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=i;g.setAttribute('aI',new THREE.BufferAttribute(a,1));g.setDrawRange(0,n);g.boundingSphere=new THREE.Sphere(new THREE.Vector3,1e6);points.geometry=g;geo={g,n}}
  }catch(e){console.error(e);app.toast('形を準備できませんでした：'+(e.message||e))}
  finally{if(id===job){busy=false;app.refresh()}}
 }
 const len=()=>state.holdSec2+state.morphSec,fps=30;
 const api={slots:[],
  ready:()=>api.slots.length>0,rebuild,
  cameraModel:()=>api.slots.find(s=>s?.baked.camera)?.baked,
  // 文字やシードがキーで変わる時は、そのフレームの形ができるまで書き出しを待つ
  prepare(v){return !busy&&v.shapes.every((s,i)=>built.has(keyOf(s,v))&&api.slots[i]===built.get(keyOf(s,v)))?null:rebuild({...v})},
  change(keys){if(keys.some(k=>['shapes','count','match','seed','text','text2','depth'].includes(k)))void rebuild()},
  total(s){const n=s.shapes.length;if(s.play==='endless')return Infinity;if(s.play==='loop')return Math.max(1,Math.round(n*len()*fps));return Math.max(1,Math.round((s.inSec+n*s.holdSec2+(n-1)*s.morphSec+s.outSec)*fps))},
  frame(T){
   const n=api.slots.length,s=state;let t=T.t,io=1;
   if(s.play==='once'){const end=T.L-s.outSec;if(s.inSec)io=Math.min(1,t/s.inSec);if(s.outSec&&t>end)io=Math.max(0,1-(t-end)/(s.outSec-1/30||1));t=Math.max(0,Math.min(end-1e-4,t)-s.inSec)}
   let i=Math.floor(t/len()+1e-6),f=t-i*len(),k=s.morphSec?Math.min(1,Math.max(0,(f-s.holdSec2)/s.morphSec)):0;if(s.play==='once'&&i>=n-1){i=n-1;k=0}
   const A=api.slots[i%n],B=api.slots[(i+1)%n]||A;if(!A)return scene;
   setVat(U,A.vat,'A');setVat(U,B.vat,'B');U.uDA.value=A.tex;U.uDB.value=B.tex;U.uFrA.value=app.modelFrame(T,A.baked);U.uFrB.value=app.modelFrame(T,B.baked);
   U.uK.value=k;U.uSp.value=s.delay==='same'?0:s.spread*.8;U.uDelay.value=DELAY_ID[s.delay];U.uEase.value=s.ease;U.uP.value.set(s.burst,s.swirl,s.lift,s.arc);U.uFlow.value.set(s.flowScale,s.turb);U.uSize.value=s.size;U.uShape.value=SHAPE_ID[s.shape];U.uRel.value=s.relief;U.uHide.value=s.hideBack;U.uAlpha.value=s.alpha;U.uIdle.value=s.idle;U.uTw.value=s.twinkle;U.uBoost.value=s.boost;U.uIO.value.set(io,1,1,0);
   const add=['glow','star'].includes(s.shape)&&s.blend==='add'||s.blend==='add'&&s.shape!=='ball';points.material=mats[add];
   return scene;
  },
  renderOpts:()=>({noShadow:true})};
 api.isBusy=()=>busy;setTimeout(()=>void rebuild());return api;
}

// ---------- 形の並びの編集 ----------
function shapeEditor(d,app){
 const {el,state}=app,list=el('div','v2-stack'),row=el('div','v2-grid'),add=el('button','','＋ 形を追加'),open=el('button','','ファイルから追加'),f=el('input');
 d.append(el('p','v2-help','変わる形の順番'),list,row,f,el('p','v2-help','上から順に変形し、最後は1番目に戻ります。GLB・FBX・OBJ、透過PNG・SVG・写真を追加できます（画面へのドロップも可）。'));
 row.style.setProperty('--cols',2);row.append(add,open);add.type=open.type='button';add.id='shape-add';f.type='file';f.multiple=true;f.hidden=true;f.accept='.glb,.gltf,.bin,.fbx,.obj,.mtl,.svg,image/*';
 const put=a=>app.set({shapes:a});
 add.onclick=()=>{if(app.busy())return;if(state.shapes.length>=MAX_SHAPES)return app.toast(`形は${MAX_SHAPES}個までです`);const rest=Object.keys(SHAPES).filter(k=>!state.shapes.includes(k));put([...state.shapes,rest[0]||'human'])};
 open.onclick=()=>{if(!app.busy())f.click()};f.onchange=()=>{void app.openFiles([...f.files]);f.value=''};
 let shown='';shapeEditor.show=()=>{
  const key=[...state.shapes,files.size].join();if(key===shown)return;shown=key;list.replaceChildren(...state.shapes.map((s,i)=>{
   const r=el('div','v2-line'),sel=el('select'),b=(t,l,fn,dis)=>{const x=el('button','',t);x.type='button';x.ariaLabel=l;x.title=l;x.disabled=dis;x.onclick=()=>{if(!app.busy())fn()};return x};sel.ariaLabel=(i+1)+'番目の形';
   for(const [k,v] of [...Object.entries(SHAPES),...[...files].map(([k,v])=>[k,{label:v.label}])]){const o=el('option','',v.label);o.value=k;sel.append(o)}sel.value=s;
   sel.onchange=()=>{const a=[...state.shapes];a[i]=sel.value;put(a)};const mv=j=>{const a=[...state.shapes];[a[i],a[j]]=[a[j],a[i]];put(a)};
   r.append(sel,b('↑','上へ',()=>mv(i-1),i===0),b('↓','下へ',()=>mv(i+1),i===state.shapes.length-1),b('−','削除',()=>put(state.shapes.filter((_,j)=>j!==i)),state.shapes.length<=1));return r}));
 };
}
const textInput=(text,label)=>({text,label,max:40,show:s=>s.shapes.includes(text)});
let fileNo=0;
async function onFiles(list,app){
 const name=list[0].name,isModel=list.some(f=>/\.(glb|gltf|fbx|obj|blend)$/i.test(f.name)),items=[];
 app.toast('ファイルを読んでいます…');
 try{
  if(isModel){const m=await loadFiles(list),b=bake(m,{clip:0,frames:300}),main=m.name;items.push([main,{baked:b}])}
  else for(const f of list){if(!/^image\//.test(f.type)&&!/\.svg$/i.test(f.name))continue;const img=new Image,url=URL.createObjectURL(f);img.src=url;await img.decode();const w=img.naturalWidth||1000,h=img.naturalHeight||1000,k=Math.min(1,1400/Math.max(w,h))*(/svg/.test(f.type)?Math.max(1,1000/Math.max(w,h)):1),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);items.push([f.name,{points:pointsFromCanvas(c,.12)}])}
  if(!items.length)throw Error('GLB・FBX・OBJか、画像（PNG・SVG・JPG）を選んでください。');
  const ids=items.map(([n,v])=>{const id='file:'+(++fileNo);files.set(id,{...v,label:'📄 '+n});return id});
  const cam=items.some(([,v])=>v.baked?.camera),room=MAX_SHAPES-app.state.shapes.length;
  app.set({shapes:room>=ids.length?[...app.state.shapes,...ids]:[...app.state.shapes.slice(0,MAX_SHAPES-Math.min(MAX_SHAPES,ids.length)),...ids.slice(0,MAX_SHAPES)],...(cam?{camMode:'file',autoCam:'off'}:{})});
  app.toast(cam?'形とカメラを追加しました':'形を追加しました');
 }catch(e){console.error(e);app.toast(e.message||String(e))}
 return true;
}
createApp({no:'T-0016',title:'Particle Morphing',fixedIds:['shapes','count','match','depth','holdSec2','morphSec'],media:()=>[...files.values()].map(f=>f.label.slice(3)),slug:'ParticleMorph',looks,themes,models:null,create,onFiles,frameBox:[3.4,2.1],
 defaults:{shapes:['human','fox','building'],text:'ART',text2:'光',depth:.25,count:120000,match:'space',delay:'noise',spread:.5,ease:1,burst:.5,swirl:.3,lift:0,arc:0,turb:.9,flowScale:.8,idle:.015,shape:'glow',size:.017,relief:.7,hideBack:.6,alpha:.7,twinkle:.35,boost:1,blend:'add',holdSec2:1.6,morphSec:3,glow:.6,glowKey:.3,colorBy:1,cam:[1.6,.5,15.4]},
 hide:['shadow'],
 sections:[
  {title:'形',items:[{custom:shapeEditor,update:()=>shapeEditor.show()},textInput('text','文字'),textInput('text2','文字2'),{range:'depth',label:'文字の厚み',min:0,max:1.5,step:.05,fmt:fmt.f2,show:s=>s.shapes.some(x=>x.startsWith('text'))},{range:'animSpeed',label:'モデルの動きの速さ',min:0,max:3,step:.05,fmt:fmt.or0(fmt.x,'停止'),fixed:true},{range:'mScale',label:'全体の大きさ',min:.2,max:3,step:.01,fmt:fmt.x,fixed:true},{range:'mRotY',label:'向き（左右）',min:-180,max:180,step:1,fmt:fmt.deg,fixed:true},{range:'spin',label:'自転（1分あたりの回転数）',min:-30,max:30,step:1,fmt:fmt.or0(v=>v+' 回'),fixed:true}]},
  {title:'変わり方',items:[
   {range:'holdSec2',label:'形を見せる時間',min:0,max:10,step:.1,fmt:fmt.sec},{range:'morphSec',label:'変わる時間',min:.3,max:12,step:.1,fmt:fmt.sec},
   {choice:'match',label:'粒子の結び付け方',options:{space:'近い所どうし',height:'高さ順',side:'左右の順',radial:'中心から',random:'ばらばら'},notes:{space:'似た場所の粒子が移るので、流れがまとまります。',random:'粒子が大きく入り乱れます。'}},
   {choice:'delay',label:'動き出す順番',options:{same:'同時',left:'左から',up:'下から',down:'上から',center:'中心から',noise:'まだら',random:'ばらばら'},cols:4},{range:'spread',label:'順番の差',min:0,max:1,step:.05,fmt:fmt.pct,show:s=>s.delay!=='same'},{range:'ease',label:'加速・減速のなめらかさ',min:0,max:1,step:.05,fmt:fmt.pct}]},
  {title:'途中の軌道',items:[{range:'turb',label:'乱流',min:0,max:4,step:.05,fmt:fmt.or0(fmt.f2)},{range:'flowScale',label:'乱流の細かさ',min:.2,max:3,step:.05,fmt:fmt.f2,show:s=>s.turb>0},{range:'swirl',label:'渦（回転）',min:-4,max:4,step:.1,fmt:fmt.or0(v=>v.toFixed(1))},{range:'burst',label:'外へ弾ける',min:-1,max:5,step:.05,fmt:fmt.or0(fmt.f2)},{range:'lift',label:'浮き上がる ⇄ 落ちる',min:-3,max:3,step:.05,fmt:fmt.or0(fmt.sign)},{range:'arc',label:'手前へ膨らむ',min:-3,max:4,step:.05,fmt:fmt.or0(fmt.sign)},{range:'idle',label:'止まっている時のゆらぎ',min:0,max:.2,step:.005,fmt:fmt.or0(v=>v.toFixed(3))}]},
  {title:'粒子',items:[{range:'count',label:'粒子の数',min:5000,max:300000,step:5000,fmt:fmt.int,fixed:true},{range:'size',label:'粒子の大きさ',min:.004,max:.08,step:.001,fmt:v=>v.toFixed(3),fixed:true},{choice:'shape',label:'粒子の形',options:{glow:'光',dot:'丸',ball:'立体の玉',star:'きらめき',square:'四角'},cols:5},{choice:'blend',label:'重なり方',options:{add:'光を足す',normal:'重ねる'},cols:2,show:s=>s.shape!=='ball'},{range:'alpha',label:'濃さ',min:.05,max:1,step:.05,fmt:fmt.pct,show:s=>s.shape!=='ball'},{range:'relief',label:'立体感（光の当たり方）',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},{range:'hideBack',label:'裏側の粒子を隠す',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},{range:'twinkle',label:'またたき',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},{range:'boost',label:'移動中の光',min:0,max:3,step:.05,fmt:fmt.or0(fmt.f2)}]}],
 playLabels:{endless:'ずっと動く',loop:'ひとめぐり',once:'登場→退場'},playNotes:{endless:'形を順番に変え続けます。好きな長さで録画できます。',loop:'すべての形を1回ずつ通って、最初に戻るまでを1本にします。',once:'粒子が集まって現れ、順に変形し、最後に散って消えるまでを1本にします。'},
 playItems:[{range:'inSec',label:'集まる時間',min:0,max:10,step:.1,fmt:fmt.or0(fmt.sec),show:s=>s.play==='once'},{range:'outSec',label:'散る時間',min:0,max:10,step:.1,fmt:fmt.or0(fmt.sec,'消えない'),show:s=>s.play==='once'}],
 clean:(k,v)=>k==='shapes'?(Array.isArray(v)?(a=>a.length?a:undefined)(v.filter(x=>SHAPES[x]).slice(0,MAX_SHAPES)):undefined):k==='text'||k==='text2'?String(v).slice(0,40):undefined
});
