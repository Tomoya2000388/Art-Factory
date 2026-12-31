// No.T-0026 Point Cloud Performer: 動く3Dモデルを点群にする。放出・残像・分解・スキャン
import {createApp,fmt} from './kit/ui.js?v=20261231-14';
import {samplePoints,vatUniforms,setVat,vatGLSL,meshGeometry} from './kit/model.js?v=20261231-14';
import {pickSamples} from './kit/samples.js?v=20261231-14';

const themes=[['シアンと白',['#1E6BFF','#38D9FF','#E8FBFF'],'#FFFFFF'],['紫と桃',['#5B3BFF','#C04DFF','#FF7AC8'],'#FFE3F6'],['炎',['#FF2E1F','#FF8A1F','#FFE08A'],'#FFF0C0'],['緑の端末',['#0A7A3C','#2BFF88','#D8FFE6'],'#E8FFF0'],['金',['#8A5A14','#E0A93B','#FFF0B8'],'#FFF6D8'],['桜',['#FF6FA8','#FFB7D2','#FFFFFF'],'#FFFFFF'],['夕焼け',['#3A2A8C','#E0457B','#FFB347'],'#FFE0B0'],['白',['#FFFFFF'],'#7FE9FF'],['虹',['#FF4D4D','#FFC24D','#5BE37A','#4DB8FF','#A24DFF'],'#FFFFFF']];
const th=i=>({colors:themes[i][1],accent:themes[i][2]});
const looks={
 aura:['粒子を放つダンサー',{emit:.6,life:1.6,inherit:.7,rise:.35,emitFlow:.8,...th(0)}],
 lidar:['レーザー計測の点群',{snap:'level',snapN:64,emit:0,scan:'glow',scanSec:4,size:.013,count:160000,hideBack:1,relief:.8,...th(3)}],
 trail:['光の軌跡',{streak:.9,streakGap:1.6,emit:0,size:.011,alpha:.45,count:90000,clip:1,...th(1),colorBy:3}],
 ghost:['連続写真の残像',{ghost:7,ghostGap:4,ghostMove:.55,count:60000,clip:3,mRotY:-90,mX:-1.6,emit:0,...th(6),colorBy:1,cam:[0,.2,15.6]}],
 split:['部位ごとに分かれる',{split:1.1,splitWave:1,splitSec:4,emit:.1,...th(8),colorBy:3,size:.014}],
 glitch:['乱れる信号',{glitch:1,snap:'level',snapN:90,noise:.05,emit:.08,scan:'none',shape:'square',size:.012,...th(7),colorBy:5,ca:.4,colors:['#FFFFFF','#38D9FF','#FF3B8A']}],
 sand:['砂になって崩れる',{emit:.85,life:2.6,rise:-1.5,windX:1.1,inherit:.35,emitFlow:.5,shape:'ball',size:.022,count:90000,...th(4),colorBy:2,glow:.15}],
 reveal:['スキャンで現れる狐',{model:'fox',clip:1,scan:'reveal',scanAxis:'x',scanSec:5,emit:.12,snap:'none',size:.015,...th(2)}]
};
const SHAPE_ID={glow:0,dot:1,ball:2,star:3,square:4};
const U={...vatUniforms(),uSize:{value:.02},uShape:{value:0},uAlpha:{value:.8},uRel:{value:.6},uHide:{value:.5},uEm:{value:null},uEm2:{value:null},uWind:{value:null},uSnap:{value:null},uSplit:{value:0},uPiv:{value:new Float32Array(24)},uNoise:{value:null},uGl:{value:0},uScan:{value:null},uAx:{value:null},uSW:{value:.12},uGh:{value:null},uIO:{value:null},uInT:{value:0},uTw:{value:.3},uSt:{value:null}};
const CORE=vatGLSL()+`
uniform float uSize,uAlpha,uRel,uHide,uSplit,uGl,uSW,uTw,uPiv[24];uniform vec4 uEm,uEm2,uSnap,uNoise,uScan,uGh,uIO,uSt;uniform vec3 uWind,uAx,uL;uniform int uInT,uShape;
in vec3 aTri;in vec2 aBary;in vec3 aCol;in float aPart;in float aI;
// 体の上の点。部位の分解・段ぞろえ・乱れまでを含む
void body(float fr,vec3 r,out vec3 p,out vec3 n){vatTri(aTri,aBary,fr,p,n);
 if(uSplit!=0.){vec3 c,m;int k=int(uPiv[int(mod(aPart+.5,24.))]+.5);vat(k,fr,c,m);vec3 d=c*vec3(.75,.6,.9)+(h31(aPart+3.)-.5)*.5;p+=d*uSplit;}
 if(uSnap.x>.5){float N=uSnap.y/4.;float q=uSnap.x<1.5?p.y:p.x;q=(floor(q*N)+.5)/N;if(uSnap.x<1.5)p.y=mix(p.y,q,uSnap.z);else if(uSnap.x<2.5)p.x=mix(p.x,q,uSnap.z);else p=mix(p,(floor(p*N)+.5)/N,uSnap.z);}
 if(uNoise.x>0.)p+=flow(p*uNoise.y,uTime*2.)*uNoise.x;
 if(uGl>0.){float b=floor(p.y*7.),t=floor(uNoise.z);float g=h11(b*7.3+t*3.1);if(g>.72)p.x+=(h11(b+t*1.7)-.5)*uGl*1.6;if(h11(t*.77+floor(p.y*2.))>.8)p.x+=sin(p.y*60.)*uGl*.12;}}
// 走査面との関係。x=面の光, y=通り過ぎたか(0/1)
vec2 scan(vec3 p){if(uScan.x<.5)return vec2(0,1);float d=dot(p,uAx)-uScan.y;return vec2(exp(-d*d/(uSW*uSW))+.35*smoothstep(uSW*6.,0.,-d)*step(d,0.),smoothstep(uSW*.6,-uSW*.2,d));}
`;
const VS=CORE+`out vec4 vC;
void main(){vec3 r=h31(aI+1.),r2=h31(aI*1.71+51.),p,n;float g=float(gl_InstanceID),a=uAlpha,sz=1.,ex=0.;
 float fr=uFr-g*uGh.x;bool em=r2.z<uEm.x;
 if(em){ // 体から離れて流れていく点。生まれた瞬間の姿勢から出発する
  float ph=fract(uEm.w+r.x),age=ph*uEm.y;body(fr-ph*uEm.z,r,p,n);vec3 p1,n1;vatTri(aTri,aBary,fr-ph*uEm.z-1.5,p1,n1);vec3 v=(p-p1)*20.*uEm2.x;v*=min(1.,5./max(length(v),.01))*(.35+r2.x);
  float d=(1.-exp(-age*1.3))/1.3;p+=v*d+n*.25*d*(r.y+.3)+uWind*age*(.6+.8*r.z)+vec3(0,uEm2.y*age*(uEm2.y<0.?age*.5+.15:1.)*(.5+r.y),0);p+=flow(p*.9+r*.3,uTime+r.z)*uEm2.z*d;
  a*=1.5*smoothstep(0.,.06,ph)*pow(1.-ph,1.1);sz=mix(1.15,.45,ph);ex=1.-ph;}
 else body(fr,r,p,n);
 vec2 sc=scan(p);if(uScan.x>1.5){a*=em?sc.y:sc.y;if(sc.x>.4)p+=(r-.5)*.25*sc.x;}
 // 登場・退場
 float k=clamp(uIO.x*1.7-(uInT==1?(p.y*.25+.5):r.x)*.7,0.,1.),o=clamp(uIO.y*1.7-(uInT==1?(.5-p.y*.25):r.x)*.7,0.,1.);k=1.-k;
 float z=max(k*k,o*o);if(z>0.){if(uInT==0)p+=(flow(p*.6+r,uTime)*1.2+(r-.5)*5.)*z;else if(uInT==1){p.y+=z*(k>o?2.4:-1.6)*(1.+r.y);p.xz+=(r.xz-.5)*z*1.2;}else {p=mix(p,vec3((r.x-.5)*7.,-2.05,(r.z-.5)*4.),smoothstep(0.,1.,z));}a*=1.-z*.9;if(max(k,o)>=1.)a=0.;}
 vec4 w=uM*vec4(p,1.);w.x+=g*uGh.z;vec3 N=normalize(mat3(uM)*n),V=normalize(cameraPosition-w.xyz);
 vec3 c=colorize(aCol,p,n,r.z,aPart);float lit=.3+.85*max(dot(N,uL),0.)+.5*pow(1.-abs(dot(N,V)),3.);c*=mix(1.,lit,em?0.:uRel);a*=mix(1.,smoothstep(-.05,.3,dot(N,V)),em?0.:uHide);
 c+=uAccent*(sc.x*uScan.z*1.6+ex*.18);a=min(1.,a+a*sc.x*uScan.z);c*=1.+uTw*(sin(uTime*6.+r.x*50.)*r.y*.8-.2);
 float gf=1.-g/max(uGh.y,1.);a*=gf*gf;vC=vec4(c,a);
 vec4 v=viewMatrix*w;gl_Position=projectionMatrix*v;gl_PointSize=clamp(uSize*sz*(.6+.8*r2.y*r2.y)*(1.+sc.x*uScan.z*.5)*projectionMatrix[1][1]*uRes.y*.5/max(-v.z,.01),1.,180.);if(a<.004)gl_Position=vec4(9,9,9,1);}`;
const FS=`in vec4 vC;uniform int uShape;
void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),a;vec3 c=vC.rgb;
 if(uShape==0)a=exp(-r*r*4.)*smoothstep(1.,.7,r);else if(uShape==1)a=smoothstep(1.,.75,r);
 else if(uShape==2){if(r>1.||vC.a<.12)discard;vec3 n=vec3(q.x,-q.y,sqrt(1.-r*r));a=1.;c*=.35+.8*max(dot(n,normalize(vec3(.4,.6,.7))),0.);c+=pow(max(dot(n,normalize(vec3(.35,.5,.8))),0.),24.)*.5;}
 else if(uShape==3)a=max(0.,1.-abs(q.x*q.y)*16.-r*.9)+exp(-r*r*14.);else a=step(max(abs(q.x),abs(q.y)),.86);
 emit(c*uBright,uShape==2?1.:clamp(a,0.,1.)*vC.a);}`;
// 軌跡: 点ごとに、少し前の位置まで線を引く
const LVS=CORE+`in float aEnd;out vec4 vC;void main(){vec3 r=h31(aI+1.),p,n;float g=float(gl_InstanceID)+aEnd;body(uFr-g*uSt.y,r,p,n);vec2 sc=scan(p);vec4 w=uM*vec4(p,1.);float a=uSt.x*pow(1.-g/uSt.z,1.4)*step(r.y,uSt.w);if(uScan.x>1.5)a*=sc.y;a*=clamp(uIO.x*2.-1.,0.,1.)*(1.-uIO.y);vC=vec4(colorize(aCol,p,n,r.z,aPart),a);gl_Position=projectionMatrix*viewMatrix*w;if(a<.004)gl_Position=vec4(9,9,9,1);}`;
const LFS=`in vec4 vC;void main(){emit(vC.rgb*uBright,vC.a);}`;
const HVS=vatGLSL()+`in float aV;void main(){vec3 p,n;vat(int(aV+.5),uFr,p,n);gl_Position=projectionMatrix*viewMatrix*uM*vec4(p-n*.03,1.);}`;

function create({stage,state,app,THREE}){
 const scene=new THREE.Scene;for(const k of ['uEm','uEm2','uSnap','uNoise','uScan','uGh','uIO','uSt'])U[k].value=new THREE.Vector4;U.uWind.value=new THREE.Vector3;U.uAx.value=new THREE.Vector3(0,1,0);
 const mats=[true,false].map(add=>stage.material({vertex:VS,fragment:FS,uniforms:U,add,depthWrite:!add})),lineM=stage.material({vertex:LVS,fragment:LFS,uniforms:U,add:true}),hideM=stage.material({vertex:HVS,fragment:'void main(){if(uMode==3)discard;emit(vec3(0),1.);}',uniforms:U});hideM.colorWrite=false;
 const points=new THREE.Points(new THREE.BufferGeometry,mats[0]),lines=new THREE.LineSegments(new THREE.BufferGeometry,lineM),body=new THREE.Mesh(new THREE.BufferGeometry,hideM);
 for(const o of [body,lines,points]){o.frustumCulled=false;scene.add(o)}body.renderOrder=-1;
 let baked=null,vat=null;
 function build(){
  if(!baked)return;const n=state.count,s=samplePoints(baked,n,state.seed),A=(a,k)=>new THREE.BufferAttribute(a,k),I=Float32Array.from({length:n},(_,i)=>i),sp=new THREE.Sphere(new THREE.Vector3,1e6);
  const put=(g,f)=>{g.setAttribute('aTri',A(f(s.tri,3),3));g.setAttribute('aBary',A(f(s.bary,2),2));g.setAttribute('aCol',A(f(s.color,3),3));g.setAttribute('aPart',A(f(s.part,1),1));g.setAttribute('aI',A(f(I,1),1));g.boundingSphere=sp;g.setDrawRange(0,g.attributes.aI.count);return g};
  points.geometry.dispose();points.geometry=put(new THREE.InstancedBufferGeometry,x=>x);
  const m=Math.min(n,60000);lines.geometry.dispose();lines.geometry=put(new THREE.InstancedBufferGeometry,(x,k)=>{const o=new Float32Array(m*2*k);for(let i=0;i<m;i++)for(let j=0;j<k;j++)o[(i*2)*k+j]=o[(i*2+1)*k+j]=x[i*k+j];return o});lines.geometry.setAttribute('aEnd',A(Float32Array.from({length:m*2},(_,i)=>i%2),1));
 }
 return {
  setModel(b,v){baked=b;vat=v;body.geometry.dispose();body.geometry=meshGeometry(b);
   // 部位の中心に一番近い頂点を、分解するときの基準にする
   const c=Array.from({length:24},()=>[0,0,0,0]);for(let i=0;i<b.V;i++){const q=c[b.part[i]%24];q[0]+=b.pos[i*3];q[1]+=b.pos[i*3+1];q[2]+=b.pos[i*3+2];q[3]++}
   const best=Array(24).fill(1e9),id=new Float32Array(24);for(let i=0;i<b.V;i++){const k=b.part[i]%24,q=c[k],d=Math.hypot(b.pos[i*3]-q[0]/q[3],b.pos[i*3+1]-q[1]/q[3],b.pos[i*3+2]-q[2]/q[3]);if(d<best[k]){best[k]=d;id[k]=i}}U.uPiv.value=id;build()},
  change(k){if(k.some(x=>['count','seed'].includes(x)))build()},
  frame(T){
   const s=state,fr=x=>x-Math.floor(x);setVat(U,vat);U.uFr.value=app.modelFrame(T);U.uSize.value=s.size;U.uShape.value=SHAPE_ID[s.shape];U.uAlpha.value=s.alpha;U.uRel.value=s.relief;U.uHide.value=s.hideBack;U.uTw.value=s.twinkle;
   const F=baked.dur?baked.F/baked.dur*s.animSpeed:0,lc=T.cycle(1/s.life,'life');U.uEm.value.set(s.emit,s.life,s.life*F,fr(lc));U.uEm2.value.set(s.inherit,s.rise,s.emitFlow,0);U.uWind.value.set(s.windX,0,s.windZ);
   U.uSnap.value.set({none:0,level:1,side:2,grid:3}[s.snap],s.snapN,s.snapK,0);const sw=.5-.5*Math.cos(T.cycle(1/s.splitSec,'split')*Math.PI*2);U.uSplit.value=s.split*(s.splitWave?sw*sw*(3-2*sw):1);
   const gt=T.loop?Math.floor(T.t*12):T.t*12;U.uNoise.value.set(s.noise,s.noiseScale,gt,0);U.uGl.value=s.glitch;
   const c=fr(T.cycle(1/s.scanSec,'scan')),r=s.scanAxis==='x'?Math.max(1.4,baked.dim[0]/2):s.scanAxis==='z'?Math.max(1,baked.dim[2]/2):2,tri=s.scanBack?1-Math.abs(c*2-1):c;U.uAx.value.set(+(s.scanAxis==='x'),+(s.scanAxis==='y'),+(s.scanAxis==='z'));U.uScan.value.set({none:0,glow:1,reveal:2}[s.scan],-r-.5+(2*r+1)*tri,s.scanK,0);U.uSW.value=s.scanW;
   U.uGh.value.set(s.ghostGap,s.ghost,s.ghostMove,0);U.uIO.value.set(T.in,T.out,0,0);U.uInT.value={scatter:0,rain:1,floor:2}[s.ioType];U.uSt.value.set(s.streak*.5,s.streakGap,s.streakN,s.streakD*s.streakD);
   points.geometry.instanceCount=s.ghost;points.material=mats[s.shape==='ball'||s.blend==='normal'?1:0];lines.visible=s.streak>0&&baked.F>1;lines.geometry.instanceCount=s.streakN;
   body.visible=s.occlude&&!s.split&&s.noise<.05&&T.in>=1&&T.out<=0&&s.scan!=='reveal'&&s.ghost<2;return scene;
  },renderOpts:()=>({noShadow:true})};
}
createApp({no:'T-0026',title:'Point Cloud Performer',rates:{life:'period',splitSec:'period',scanSec:'period'},slug:'PointCloudPerformer',looks,themes,models:pickSamples('human','fox','robot','building','bird','butterfly','fish','heart','knot'),create,hide:['shadow'],
 defaults:{model:'human',cam:[1.4,.3,13.4],count:120000,size:.014,shape:'glow',blend:'add',alpha:.7,relief:.7,hideBack:.7,occlude:true,twinkle:.3,emit:.3,life:2,inherit:.6,rise:.3,emitFlow:.6,windX:0,windZ:0,snap:'none',snapN:64,snapK:1,split:0,splitWave:true,splitSec:5,noise:0,noiseScale:1.2,glitch:0,scan:'none',scanAxis:'y',scanSec:4,scanBack:false,scanW:.1,scanK:1,ghost:1,ghostGap:4,ghostMove:0,streak:0,streakGap:1.5,streakN:10,streakD:.35,ioType:'scatter',colorBy:1,glow:.6,glowKey:.3},
 sections:[
  {title:'点群',items:[{range:'count',label:'点の数',min:5000,max:300000,step:5000,fmt:fmt.int,fixed:true},{range:'size',label:'点の大きさ',min:.004,max:.08,step:.001,fmt:v=>v.toFixed(3),fixed:true},{choice:'shape',label:'点の形',options:{glow:'光',dot:'丸',ball:'立体の玉',star:'きらめき',square:'四角'},cols:5},{choice:'blend',label:'重なり方',options:{add:'光を足す',normal:'重ねる'},cols:2,show:s=>s.shape!=='ball'},{range:'alpha',label:'濃さ',min:.05,max:1,step:.05,fmt:fmt.pct,show:s=>s.shape!=='ball',fixed:true},{choice:'snap',label:'点の並び',options:{none:'そのまま',level:'横の段',side:'縦の段',grid:'格子'},cols:4,notes:{level:'レーザー計測の点群のように、水平な線にそろえます。'}},{range:'snapN',label:'段の数',min:8,max:200,step:1,show:s=>s.snap!=='none'},{range:'snapK',label:'そろえる強さ',min:0,max:1,step:.05,fmt:fmt.pct,show:s=>s.snap!=='none'},{range:'relief',label:'立体感（光の当たり方）',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},{range:'hideBack',label:'裏向きの点を隠す',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},{toggle:'occlude',label:'体の奥にある点を隠す'},{range:'twinkle',label:'またたき',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)}]},
  {title:'粒子の放出',items:[{range:'emit',label:'離れていく点の割合',min:0,max:1,step:.05,fmt:fmt.or0(fmt.pct)},{range:'life',label:'消えるまでの時間',min:.3,max:8,step:.1,fmt:fmt.sec,show:s=>s.emit>0},{range:'inherit',label:'体の勢いを受ける',min:0,max:2,step:.05,fmt:fmt.or0(fmt.pct),show:s=>s.emit>0},{range:'rise',label:'落ちる ⇄ 昇る',min:-3,max:3,step:.05,fmt:fmt.or0(fmt.sign),show:s=>s.emit>0},{range:'emitFlow',label:'漂い',min:0,max:3,step:.05,fmt:fmt.or0(fmt.f2),show:s=>s.emit>0},{range:'windX',label:'風（左右）',min:-3,max:3,step:.1,fmt:fmt.or0(fmt.sign),show:s=>s.emit>0},{range:'windZ',label:'風（奥・手前）',min:-3,max:3,step:.1,fmt:fmt.or0(fmt.sign),show:s=>s.emit>0}]},
  {title:'残像・軌跡',items:[{range:'streak',label:'光の軌跡',min:0,max:1.5,step:.05,fmt:fmt.or0(fmt.f2),note:'体の動いた跡を細い線で残します。'},{range:'streakN',label:'軌跡の長さ',min:2,max:24,step:1,show:s=>s.streak>0},{range:'streakD',label:'軌跡の本数',min:.05,max:1,step:.05,fmt:fmt.pct,show:s=>s.streak>0},{range:'streakGap',label:'軌跡の間隔',min:.3,max:5,step:.1,fmt:v=>v+' コマ',show:s=>s.streak>0},{range:'ghost',label:'残像の数',min:1,max:12,step:1,fmt:v=>v>1?v+' 体':'なし',fixed:true},{range:'ghostGap',label:'残像の間隔',min:.5,max:20,step:.5,fmt:v=>v+' コマ',show:s=>s.ghost>1},{range:'ghostMove',label:'残像を横へずらす',min:-2,max:2,step:.02,fmt:fmt.or0(fmt.sign),show:s=>s.ghost>1}]},
  {title:'分解・乱れ',items:[{range:'split',label:'部位ごとに離す',min:0,max:3,step:.05,fmt:fmt.or0(fmt.f2)},{toggle:'splitWave',label:'離れて戻る',show:s=>s.split>0},{range:'splitSec',label:'離れて戻るまでの時間',min:1,max:20,step:.5,fmt:fmt.sec,show:s=>s.split>0&&s.splitWave},{range:'noise',label:'ゆがみ',min:0,max:1,step:.01,fmt:fmt.or0(fmt.f2)},{range:'noiseScale',label:'ゆがみの細かさ',min:.2,max:5,step:.1,fmt:fmt.f2,show:s=>s.noise>0},{range:'glitch',label:'信号の乱れ（グリッチ）',min:0,max:2,step:.05,fmt:fmt.or0(fmt.f2)}]},
  {title:'スキャン',items:[{choice:'scan',label:'スキャンの演出',options:{none:'なし',glow:'光が通る',reveal:'通った所が現れる'}},{choice:'scanAxis',label:'進む向き',options:{y:'上へ',x:'右へ',z:'手前へ'},show:s=>s.scan!=='none'},{range:'scanSec',label:'1回の時間',min:1,max:20,step:.5,fmt:fmt.sec,show:s=>s.scan!=='none'},{toggle:'scanBack',label:'往復する',show:s=>s.scan!=='none'},{range:'scanW',label:'光の幅',min:.02,max:.8,step:.01,fmt:fmt.f2,show:s=>s.scan!=='none'},{range:'scanK',label:'光の強さ',min:0,max:3,step:.05,fmt:fmt.f2,show:s=>s.scan!=='none'}]},
  {title:'登場と退場',items:[{choice:'ioType',label:'集まり方・散り方',options:{scatter:'宙に散る',rain:'降りそそぐ',floor:'床に広がる'},note:'「再生のしかた」を「登場→退場」にすると使えます。'}]}]
});
