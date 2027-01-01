// No.P-0001 の「触ってみる」。紹介映像と同じ3Dの洋館を、その場で描いて触れるようにする。
//   start(置き場所, 背景のcanvas, 映像の再生位置) ：最初の1枚が描けてから映像と入れ替わるので、つなぎ目が見えない。返り値を呼ぶと片付ける
//   押す＝次の配色が、押した所から波のように広がる ／ なぞる＝その場所に光がともる ／ 色の帯に触れる＝その色の部分だけが光る
// 3Dを描けない環境では、平らな洋館（building.js）に切り替わる。絵の作り方は紹介映像と同じ（media/P-0001.mp4 と構図・色・動きがそろう）
import * as THREE from './vendor/three.r170.module.min.js';
import {mansionModel} from '../Shared/studio/mansion-model.js?v=20261231-14';
// 順番は メイン・アクセント（窓の明かりもこの色）・差し色・サブ・深い色。1つめは紹介映像の色
const PALETTES=[
 ['#FF4E27','#FFAA38','#1A7CCE','#CE167C','#4B21AD'],
 ['#1F6BFF','#17E5C4','#0AA2F5','#6A2CFF','#0B3A8C'],
 ['#FF5C9A','#FFD27A','#2FA66A','#C22F8E','#6A2C8D'],
 ['#08B6CE','#FFB347','#FF7A00','#FF2E63','#1B4B8F'],
 ['#5FC93A','#F5E949','#0FA3B1','#1E8F5A','#14506B'],
 ['#C04CFF','#FF8AD8','#4A6BFF','#8A2BE2','#2A2F9E']
].map(p=>p.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))));
const ROLES=['メイン','アクセント','差し色','サブ','深い色'],BAND=[4,3,0,1,2],LOOP=232/30,ASPECT=1600/678,WAVES=4,FAR=19,TAU=Math.PI*2;
const lin=c=>c.map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4),rgb=c=>`rgb(${c})`,hex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
const LINEAR=PALETTES.map(p=>BAND.map(i=>lin(p[i])));// 壁のマーブル模様の、色が並ぶ順

const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;w*=.5;}return a;}`;
// なぞった跡の明るさを入れておく、壁と同じ広さの小さな升目
const GX=128,GY=44,X0=-8,X1=8,Y0=-.2,Y1=5.3;

let house;
// 部品ごとに分かれた洋館を、壁・飾り・窓の3つにまとめる（描く回数を減らすため）
export function parts(){
 if(house)return house;
 const g=mansionModel(THREE,{wall:'#010000',trim:'#020000',glass:'#030000',roof:'#040000'}),kind={'010000':0,'020000':1,'030000':2,'040000':1},bag=[[],[],[]];
 g.traverse(o=>{if(!o.isMesh)return;o.updateMatrix();const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();q.computeBoundingBox();const c=q.boundingBox.getCenter(new THREE.Vector3);q.applyMatrix4(o.matrix);bag[kind[o.material.color.getHexString()]??0].push([q,c]);o.geometry.dispose()});
 return house=bag.map(list=>{
  const n=list.reduce((a,[q])=>a+q.attributes.position.count,0),p=new Float32Array(n*3),m=new Float32Array(n*3),c=new Float32Array(n*2);let at=0;
  for(const [q,k] of list){const v=q.attributes.position;p.set(v.array,at*3);m.set(q.attributes.normal.array,at*3);for(let i=0;i<v.count;i++){c[(at+i)*2]=k.x;c[(at+i)*2+1]=k.y}at+=v.count;q.dispose()}
  const out=new THREE.BufferGeometry;out.setAttribute('position',new THREE.BufferAttribute(p,3));out.setAttribute('normal',new THREE.BufferAttribute(m,3));out.setAttribute('ctr',new THREE.BufferAttribute(c,2));return out;
 });
}

export async function start(box,sky,from=0){
 try{return build(box,sky,from)}
 catch(e){console.warn(e);box.replaceChildren();return (await import('./building.js?v=2')).start(box,sky)}
}
function build(box,sky,from){
const canvas=document.createElement('canvas'),still=matchMedia('(prefers-reduced-motion:reduce)');
const r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}),gl=r.getContext();
if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')){r.dispose();throw Error('この環境では3Dを描けません')}
let broken=false;r.debug.onShaderError=(g,p,v,f)=>{broken=true;console.warn(g.getProgramInfoLog(p),g.getShaderInfoLog(f))};
r.setClearColor(0,1);r.outputColorSpace=THREE.LinearSRGBColorSpace;
const S=new THREE.Scene,cam=new THREE.PerspectiveCamera(23,ASPECT,.1,200),EYE=new THREE.Vector3(-11.2,.95,12.6),AIM=new THREE.Vector3(-1.25,1.95,0);

const vecs=n=>Array.from({length:n},()=>new THREE.Vector3),cells=new Uint8Array(GX*GY),trace=new Float32Array(GX*GY),lamp=new THREE.DataTexture(cells,GX,GY,THREE.RedFormat);
lamp.magFilter=lamp.minFilter=THREE.LinearFilter;lamp.unpackAlignment=1;
const U={T:{value:0},P:{value:vecs(WAVES*5)},wv:{value:vecs(WAVES-1)},lv:{value:[1,1,1,1,1]},dim:{value:1},lamp:{value:lamp},now:{value:vecs(5)},px:{value:1}};
const surf=part=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`attribute vec2 ctr;varying vec3 p,n;varying vec2 C;void main(){C=ctr;p=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`precision highp float;varying vec3 p,n;varying vec2 C;uniform float T,dim;uniform vec3 P[${WAVES*5}],wv[${WAVES-1}];uniform float lv[5];uniform sampler2D lamp;${NOISE}
void main(){float m=p.y<0.?1.:0.;vec3 q=vec3(p.x,abs(p.y),p.z);vec3 N=n*(gl_FrontFacing?1.:-1.);if(m>.5)N.y=-N.y;float a=T*6.2831853;
 vec2 s=${part===2?'C':'q.xy'};
 // 押した所から広がる波。通り過ぎた所から、次の配色に変わる
 vec4 w=vec4(1.,0.,0.,0.);float ring=0.;
 ${[0,1,2].map(i=>`{float d=distance(s,wv[${i}].xy),R=wv[${i}].z;float b=R>0.?1.-smoothstep(R-.7,R,d):0.;w=mix(w,vec4(0.,${[0,1,2].map(j=>j===i?'1.':'0.').join(',')}),b);if(R>0.){float y=(d-R+.35)*1.9;ring+=exp(-y*y)*max(0.,1.-R*.075);}}`).join('\n ')}
 ${[0,1,2,3,4].map(j=>`vec3 c${j}=(P[${j}]*w.x+P[${j+5}]*w.y+P[${j+10}]*w.z+P[${j+15}]*w.w)*lv[${j}];`).join('')}
 vec2 u=q.xy*vec2(.34,.4);vec2 o=vec2(cos(a),sin(a));
 float w1=fb(u*1.2+o*.35),w2=fb(u*1.2+vec2(5.2,1.3)-o.yx*.35);float v=fb(u*1.15+2.6*vec2(w1,w2)+vec2(.3*o.x,0.));float k=clamp((v-.26)*2.15,0.,1.);k=fract(k+q.x*.035+.12);
 vec3 c=mix(mix(mix(mix(c0,c1,smoothstep(.1,.25,k)),c2,smoothstep(.36,.48,k)),c3,smoothstep(.58,.74,k)),c4,smoothstep(.76,.86,k));
 float vein=pow(1.-abs(fract(v*9.)-.5)*2.,10.);
 float front=smoothstep(.1,.9,N.z);
 ${part===0?'vec3 col=c*(front*1.15+.05*max(0.,.3+N.y))+c*vein*.5*front;':part===1?'vec3 col=c*(front*1.9+.16);':'float g=smoothstep(.38,.66,fb(vec2(floor(C.x*3.)*3.1,floor(C.y*.9)*1.7)+o*.6));float on=max(g*g,.9*texture2D(lamp,(C-vec2('+X0.toFixed(1)+','+Y0.toFixed(1)+'))/vec2('+(X1-X0).toFixed(1)+','+(Y1-Y0).toFixed(1)+')).r);vec3 col=mix(c*.35,(c3+vec3(0.,.01,.05)*lv[3])*3.4,on);'}
 col*=.36*(.55+.45*smoothstep(0.,3.6,q.y))*(.45+.55*(1.-smoothstep(1.,8.5,abs(q.x+1.))));
 float t=texture2D(lamp,(s-vec2(${X0.toFixed(1)},${Y0.toFixed(1)}))/vec2(${(X1-X0).toFixed(1)},${(Y1-Y0).toFixed(1)})).r;
 col*=max(dim,t*1.45);col+=(c*.8+vec3(.10))*ring*(.12+front);
 if(m>.5)col*=1.05*exp(-abs(p.y)*.16);
 gl_FragColor=vec4(col,1.);}`});
const mats=[surf(0),surf(1),surf(2)],geo=parts(),mirror=new THREE.Group;mirror.scale.y=-1;
geo.forEach((g,i)=>{S.add(new THREE.Mesh(g,mats[i]));mirror.add(new THREE.Mesh(g,mats[i]))});S.add(mirror);

// 投影の光の筋と、ぼけた光の玉・粒。色は配色の何番目かで持ち、配色と一緒に変わる
const rnd=(s=>()=>(s=Math.imul(s^s>>>15,s|1)+0x6D2B79F5|0,((s^s>>>14)>>>0)/4294967296))(12),ORDER=[1,2,3,4,0],own=[];
const tint=`attribute float ci;attribute vec3 amp;uniform vec3 now[5];uniform float T,dim;varying vec3 c;vec3 tone(){return amp*(ci<.5?now[0]:ci<1.5?now[1]:ci<2.5?now[2]:ci<3.5?now[3]:now[4])*(.4+.6*dim);}`;
{const p=[],ci=[],amp=[],o=[3.5,5.6,15];
 for(let i=0;i<26;i++){const x0=-6.9+i*.54,x1=x0+.16+rnd()*.34,k=ORDER[rnd()*5|0],v=[0,0,0].map(()=>.004+rnd()*.012);p.push(...o,x0,4,.4,x1,4,.4,...o,x0,.2,.4,x0,4,.4);for(let j=0;j<6;j++){ci.push(k);amp.push(...(j%3?v.map(n=>n*.35):v))}}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('ci',new THREE.Float32BufferAttribute(ci,1));g.setAttribute('amp',new THREE.Float32BufferAttribute(amp,3));
 const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,vertexShader:tint+`void main(){c=tone()*(.8+.2*sin(6.2831853*T+position.x));gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`});S.add(new THREE.Mesh(g,m));own.push(g,m)}
{const p=[],ci=[],amp=[],d=[],put=(k,at,v,...e)=>{ci.push(k);p.push(...at);amp.push(...v);d.push(...e)};
 for(let i=0;i<30;i++){const k=ORDER[rnd()*5|0];rnd();const at=[-10.6+rnd()*5.5,.15+rnd()*2.6,6.5+rnd()*4],v=[0,0,0].map(()=>.05+rnd()*.13);put(k,at,v,30+rnd()*95,.8,rnd(),.06)}
 for(let i=0;i<150;i++){const k=ORDER[rnd()*5|0],at=[-9+rnd()*15,.1+rnd()*5,1+rnd()*8],v=[0,0,0].map(()=>.4+rnd());put(k,at,v,2+rnd()*4,0,rnd(),.2+rnd()*.3)}
 const g=new THREE.BufferGeometry;for(const [n,a,s] of [['position',p,3],['ci',ci,1],['amp',amp,3],['d',d,4]])g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,vertexShader:tint+`attribute vec4 d;uniform float px;varying float e;void main(){float a=6.2831853*(T+d.z);vec3 q=position+vec3(cos(a),sin(a),sin(a+1.))*d.w;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);gl_PointSize=d.x*px;c=tone()*(.7+.3*sin(a*2.));e=d.y;}`,
 fragmentShader:`varying vec3 c;varying float e;void main(){float r=length(gl_PointCoord-.5)*2.;float s=(1.-smoothstep(e,1.,r))*(.72+.28*smoothstep(.5,1.,r)*step(.5,e));gl_FragColor=vec4(c*s,1.);}`}),o=new THREE.Points(g,m);o.frustumCulled=false;S.add(o);own.push(g,m)}

// ---------- 仕上げ（にじみ・濡れた地面・色） ----------
const rt=(depth=false)=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:depth,samples:depth?4:0});
const main=rt(true),b1=rt(),b2=rt(),b3=rt(),b4=rt(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),QS=new THREE.Scene,qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;QS.add(quad);
const pass=(fs,uniforms)=>{const m=new THREE.ShaderMaterial({depthTest:false,uniforms,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:'precision highp float;varying vec2 v;'+fs});own.push(m);return m},go=(m,t)=>{quad.material=m;r.setRenderTarget(t);r.render(QS,qc)};
const cut=pass(`uniform sampler2D a;void main(){vec3 c=min(texture2D(a,v).rgb,6.);gl_FragColor=vec4(c*smoothstep(.12,.9,max(c.r,max(c.g,c.b))),1.);}`,{a:{value:main.texture}});
const blur=pass(`uniform sampler2D a;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-12;i<=12;i++){float k=exp(-float(i*i)/50.);s+=texture2D(a,v+d*float(i)).rgb*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,{a:{value:null},d:{value:new THREE.Vector2}});
const fin=pass(`uniform sampler2D a,b,c;uniform float T,asp;uniform mat4 inv;uniform vec3 eye;${NOISE}
void main(){vec4 q=inv*vec4(v*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-eye);vec2 u=v;float g=0.;vec3 s=vec3(0.);
 if(d.y<0.){vec3 h=eye-d*eye.y/d.y;if(h.z>.42||h.x<-7.05||eye.x+d.x*(.42-eye.z)/d.z>7.05){g=1.;float n=fb(h.xz*vec2(1.4,2.6))+.25*vn(h.xz*9.+vec2(cos(T*6.283),sin(T*6.283))*.6);float pud=smoothstep(.42,.72,fb(h.xz*.55+3.));u.x+=(n-.6)*.010*(1.6-pud);
  for(int i=0;i<18;i++){float k=(float(i)-8.5)/9.;s+=texture2D(a,u+vec2((n-.6)*k*.006,k*(.05*(1.25-pud)+.004))).rgb;}s/=18.;s*=.45+1.0*pud;}}
 if(g<.5){float r=.0034*smoothstep(.62,1.,v.x)+.0016*(1.-smoothstep(0.,.16,v.x));for(int i=0;i<20;i++){float t=float(i)*2.4,m=sqrt(float(i)/20.);s+=texture2D(a,u+vec2(cos(t),sin(t)*asp)*r*m).rgb;}s/=20.;}
 s+=texture2D(b,v).rgb*.42+texture2D(c,v).rgb*.378;
 s*=1.-.55*smoothstep(.45,1.15,length((v-.5)*vec2(1.25,1.1)));
 s=s*(2.51*s+.03)/(s*(2.43*s+.59)+.14);s=pow(clamp(s,0.,1.),vec3(1./2.2));s=mix(vec3(dot(s,vec3(.3,.6,.1))),s,1.12);
 s+=(h2(v*vec2(917.,533.)+fract(T*17.))-.5)*.018;gl_FragColor=vec4(s,1.);}`,{a:{value:main.texture},b:{value:b1.texture},c:{value:b3.texture},T:U.T,asp:{value:ASPECT},inv:{value:new THREE.Matrix4},eye:{value:cam.position}});

// ---------- 動き ----------
let w=0,h=0,scale=1,t=0,last=0,raf=0,seen=true,pal=0,next=8,solo=-1,soloEnd=0,lit=0,slow=16,count=0,clock=from/LOOP,sway=[0,0];
const base=LINEAR[0].map(c=>c.slice()),waves=[],now=LINEAR[0].map(c=>c.slice()),ptr={x:0,y:0,wx:0,wy:0,on:false,a:0},ray=new THREE.Vector3;
function resize(){
 const b=box.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),fit=Math.min(d,Math.sqrt(1.5e6/Math.max(1,b.width*b.height)))*scale,W=Math.max(2,Math.round(b.width*fit)),H=Math.max(2,Math.round(b.height*fit));
 if(W===w&&H===h)return;w=W;h=H;r.setSize(w,h,false);main.setSize(w,h);for(const [x,k] of [[b1,2],[b2,2],[b3,8],[b4,8]])x.setSize(Math.ceil(w/k),Math.ceil(h/k));
 // 紹介映像（object-fit:cover）と同じ切り取り方
 const a=w/h,tall=Math.max(h,w/ASPECT);cam.aspect=a;cam.fov=2*Math.atan(Math.tan(23*Math.PI/360)*Math.min(1,ASPECT/a))*180/Math.PI;U.px.value=tall*ASPECT/1600;fin.uniforms.asp.value=a;if(canvas.isConnected)draw();
}
function aim(){
 const a=clock*TAU;cam.position.copy(EYE);cam.position.x+=Math.sin(a)*.22+sway[0];cam.position.y+=Math.sin(a+1)*.05+sway[1];cam.lookAt(AIM);cam.updateMatrixWorld();cam.updateProjectionMatrix();
}
// 画面の位置から、正面の壁の上の位置を求める。水面の映り込みを触った時は、映っている元の場所にする
function wall(x,y){ray.set(x*2-1,1-y*2,.5).unproject(cam).sub(cam.position);const k=(.2-cam.position.z)/ray.z;return [cam.position.x+ray.x*k,Math.abs(cam.position.y+ray.y*k)]}
function step(dt){
 t+=dt;if(!still.matches)clock=(clock+dt/LOOP)%1;const ease=1-Math.exp(-dt*6);
 for(const v of waves)v.r+=dt*10;while(waves.length&&waves[0].r>FAR)settleWave();
 ptr.a+=((ptr.on&&t>lit?1:0)-ptr.a)*(1-Math.exp(-dt*5));if(soloEnd&&t>soloEnd)setSolo(-1);U.dim.value=1-.66*ptr.a;// 押した直後は、広がる配色がよく見えるように暗くしない
 // 見る位置も、手の動きにつれて少しだけ動く
 if(!still.matches){const s=1-Math.exp(-dt*2.5);sway[0]+=((ptr.on?(ptr.x-.5)*1.1:0)-sway[0])*s;sway[1]+=((ptr.on?(.5-ptr.y)*.35:0)-sway[1])*s}
 aim();if(ptr.on)[ptr.wx,ptr.wy]=wall(ptr.x,ptr.y);
 const rise=1-Math.exp(-dt*14),fall=Math.exp(-dt*1.3);let any=0;
 for(let j=0,i=0;j<GY;j++){const y=Y0+(j+.5)/GY*(Y1-Y0)-ptr.wy;for(let k=0;k<GX;k++,i++){let v=trace[i]*fall;if(ptr.on){const x=X0+(k+.5)/GX*(X1-X0)-ptr.wx,n=Math.max(0,1-Math.max(0,Math.sqrt(x*x+y*y)-.45)/1.35);if(n>v)v+=(n-v)*rise}trace[i]=v;const c=v*255|0;if(c!==cells[i]){cells[i]=c;any=1}}}
 if(any)lamp.needsUpdate=true;
 for(let j=0;j<5;j++){const to=solo<0?1:BAND[j]===solo?1.6:.035;U.lv.value[j]+=(to-U.lv.value[j])*ease;for(let i=0;i<3;i++)now[j][i]+=(LINEAR[pal][j][i]-now[j][i])*ease;U.now.value[j].set(...now[j]).multiplyScalar(U.lv.value[j])}
 const p=PALETTES[pal];sky.light=solo>=0?[p[solo],p[solo],p[solo]]:[p[0],p[1],p[3]];
 if(!still.matches&&!ptr.on&&solo<0&&t>next)change(-4.5+Math.random()*7,1+Math.random()*2,8);
}
const settleWave=()=>{const v=waves.shift();LINEAR[v.pal].forEach((c,i)=>base[i]=c)};
function draw(){
 for(let i=0;i<WAVES;i++){const c=i?waves[i-1]?LINEAR[waves[i-1].pal]:base:base;for(let j=0;j<5;j++)U.P.value[i*5+j].set(...c[j])}
 for(let i=0;i<WAVES-1;i++){const v=waves[i];U.wv.value[i].set(v?.x??0,v?.y??0,v?.r??0)}
 U.T.value=clock;fin.uniforms.inv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
 r.setRenderTarget(main);r.clear();r.render(S,cam);go(cut,b1);
 const one=(x,y,dx,dy)=>{blur.uniforms.a.value=x.texture;blur.uniforms.d.value.set(dx,dy);go(blur,y)},soft=(x,y,k)=>{one(x,y,k/1280,0);one(y,x,0,k/1280*w/h)};
 soft(b1,b2,1.6);one(b1,b3,0,0);soft(b3,b4,7);soft(b3,b4,9);go(fin,null);
}
function paint(){PALETTES[pal].forEach((c,i)=>{const b=strip.children[i];b.style.background=rgb(c);b.title=`${ROLES[i]} ${hex(c)}`;b.setAttribute('aria-label',`${ROLES[i]} ${hex(c)} の部分だけ光らせる`)})}
function change(x,y,wait=20){
 pal=(pal+1)%PALETTES.length;next=t+wait;lit=t+3;if(waves.length===WAVES-1)settleWave();waves.push({x,y,r:still.matches?FAR+1:.05,pal});paint();if(still.matches)settle();
}
function setSolo(i,sec=0){solo=i;soloEnd=sec?t+sec:0;[...strip.children].forEach((b,j)=>b.classList.toggle('on',j===i));if(still.matches)settle()}
// 動きを減らす設定では、途中を見せずに結果だけを描く
function settle(){for(let i=0;i<40;i++)step(.05);draw()}
function loop(n){
 raf=requestAnimationFrame(loop);const ms=n-last,dt=Math.min(ms/1000,.05);last=n;if(dt<=0||!seen)return;step(dt);draw();
 // 遅い機種では、描く細かさを下げてなめらかさを保つ
 if(ms<200&&++count>15){slow=slow*.95+ms*.05;if(slow>25&&count>50&&scale>.45){scale*=.8;count=0;slow=16;resize()}}
}
function run(){cancelAnimationFrame(raf);if(document.hidden)return;if(still.matches){settle();return}last=performance.now();count=0;raf=requestAnimationFrame(loop)}

const holder=document.createElement('div');holder.innerHTML='<button class="press" type="button" aria-label="洋館の配色を変える"><span class="hint">押すと配色が変わり、なぞると光がともります</span></button><div class="strip">'+'<button type="button"></button>'.repeat(5)+'</div>';
const press=holder.querySelector('.press'),strip=holder.querySelector('.strip'),hint=holder.querySelector('.hint');press.prepend(canvas);
resize();paint();step(1/60);draw();if(broken){r.dispose();throw Error('3Dの準備に失敗しました')}
box.replaceChildren(press,strip);box.classList.add('deep');

const at=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
const move=e=>{[ptr.x,ptr.y]=at(e);ptr.on=true;hint.classList.add('done');if(still.matches)settle()},leave=()=>{ptr.on=false;next=Math.max(next,t+5);if(still.matches)settle()};
press.addEventListener('pointermove',move);press.addEventListener('pointerdown',move);press.addEventListener('pointerleave',leave);press.addEventListener('pointercancel',leave);
press.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()});
press.addEventListener('click',e=>{hint.classList.add('done');change(...(e.detail===0?[-1,2]:wall(...at(e))))});
[...strip.children].forEach((b,i)=>{
 b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')setSolo(i)});b.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')setSolo(-1)});
 b.addEventListener('click',()=>{if(solo!==i||soloEnd)setSolo(i,3)});b.addEventListener('blur',()=>{if(!soloEnd)setSolo(-1)});
});
const sizes=new ResizeObserver(resize),sight=new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting});sizes.observe(box);sight.observe(box);
document.addEventListener('visibilitychange',run);still.addEventListener('change',run);run();
const stop=()=>{cancelAnimationFrame(raf);sizes.disconnect();sight.disconnect();document.removeEventListener('visibilitychange',run);still.removeEventListener('change',run);box.classList.remove('deep');for(const x of [...own,...mats,main,b1,b2,b3,b4,lamp,quad.geometry])x.dispose();r.dispose()};
canvas.addEventListener('webglcontextlost',async()=>{if(!canvas.isConnected)return;stop();box.replaceChildren();(await import('./building.js?v=2')).start(box,sky)},{once:true});
if(new URLSearchParams(location.search).has('test'))window.__building={ptr,waves,get pal(){return pal},get solo(){return solo},get size(){return [w,h,scale]},go(s,c){cancelAnimationFrame(raf);for(let i=0;i<s*30;i++)step(1/30);if(c!=null){clock=c;aim()}draw()}};
return stop;
}
