// No.P-0002 の「触ってみる」。3Dの洋館と、曲の音を並べた波の景色。音は出さない
//   始めると、紹介映像で流れている音の波は沈み、押した時の波だけになる。建物も、波が届いた時だけ光る（2026-12-31の要望）
//   押す＝押した所から、音の形をした波が広がり、建物に届くと窓が光る。start(置き場所, 背景のcanvas, 映像の再生位置, 押した所) 返り値を呼ぶと片付ける
//   紹介の画像と映像（media/P-0002.webp・mp4）も、この絵を1コマずつ書き出したもの（?test の __beat3d.frame）
import * as THREE from './vendor/three.r170.module.min.js';
import {parts} from './house3d.js?v=2';
const MAX=0.2762,LOOP=232/30,BEAT=60/124,ASPECT=1600/678,RINGS=6,LIFE=5.5,SPEED=6.5,BACK=-9,TAU=Math.PI*2,EYE=new THREE.Vector3(-2.6,3.1,21.5),AIM=new THREE.Vector3(.9,1.05,0),FOV=31;
export async function start(box,sky,from=0,press0=null){
const pic=await new THREE.TextureLoader().loadAsync(new URL('./media/P-0002-wave.png?v=1',import.meta.url).href);
const canvas=document.createElement('canvas'),still=matchMedia('(prefers-reduced-motion:reduce)'),r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}),gl=r.getContext();
if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')){r.dispose();throw Error('この環境では3Dを描けません')}
let broken=false;r.debug.onShaderError=(g,p,v,f)=>{broken=true;console.warn(g.getProgramInfoLog(p),g.getShaderInfoLog(v),g.getShaderInfoLog(f))};
r.setClearColor(0,1);r.outputColorSpace=THREE.LinearSRGBColorSpace;
pic.colorSpace=THREE.NoColorSpace;pic.flipY=false;pic.generateMipmaps=false;pic.minFilter=pic.magFilter=THREE.LinearFilter;pic.wrapT=THREE.RepeatWrapping;
const S=new THREE.Scene,cam=new THREE.PerspectiveCamera(FOV,ASPECT,.1,200),own=[pic];
const U={T:{value:0},live:{value:1},hit:{value:0},B:{value:pic},rg:{value:Array.from({length:RINGS},()=>new THREE.Vector3(0,0,-1))},px:{value:1},lw:{value:.004}};
// 波紋：広がるほど弱くなる。s は床の上の位置
const RING=`uniform vec3 rg[${RINGS}];float ring(vec2 s){float a=0.;for(int i=0;i<${RINGS};i++){float t=rg[i].z;if(t>=0.){float d=distance(s,rg[i].xy)-t*${SPEED.toFixed(1)};float f=1.-t/${LIFE.toFixed(1)};a+=exp(-d*d*1.5)*f*smoothstep(0.,.12,t);}}return a;}`;
// 建物の光：波が届いた所から光り、通り過ぎると1秒ほどで消える。遠くで押した波でも、はっきり光る
const REACH=`uniform vec3 rg[${RINGS}];float reach(vec2 s){float a=0.;for(int i=0;i<${RINGS};i++){float t=rg[i].z;if(t>=0.){float d=distance(s,rg[i].xy)-t*${SPEED.toFixed(1)};a=max(a,(d>0.?exp(-d*d*2.):exp(d*.42))*(1.-smoothstep(${(LIFE-1).toFixed(1)},${LIFE.toFixed(1)},t))*smoothstep(0.,.12,t));}}return a;}`;
// ---------- 建物 ----------
const wall=part=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`attribute vec2 ctr;varying vec3 p,n;varying vec2 C;void main(){C=ctr;p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`precision highp float;varying vec3 p,n;varying vec2 C;uniform float T,hit,live;${REACH}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float front=clamp(N.z,0.,1.),w=min(reach(vec2(${part===2?'C.x':'p.x'},${(BACK+.5).toFixed(1)})),1.);vec3 base=vec3(.012,.02,.04)*(.5+N.y+front),col;
 ${part===2?`float id=floor(C.x*3.1+40.),fl=floor(C.y*.9),on=.5+.5*sin(id*2.3+fl*1.7+T*12.5664);vec3 c=mix(vec3(.05,.25,1.),vec3(.05,1.,.8),1.-smoothstep(0.,3.,abs(C.x)));c=mix(c,vec3(.6,.15,1.),step(.72,h2(vec2(id,fl))));col=c*(mix(.035,.25+on*.4+hit*.18,live)+w*(.75+.35*on));`:
 `col=base*(.6+hit*.3*live)+vec3(.04,.22,.5)*pow(1.-min(1.,abs(N.z)),2.)*.12+vec3(.03,.10,.30)*${part===1?'(.3+hit*.12*live+w*.9)':'w*.35'};`}
 gl_FragColor=vec4(col,1.);}`});
const A=new THREE.Group;A.position.z=BACK;parts().forEach((g,i)=>{const m=wall(i);own.push(m);A.add(new THREE.Mesh(g,m))});S.add(A);
// ---------- 音の波：1本の線が、ある瞬間の音の高さごとの強さ。建物から手前へ流れる ----------
{const L=86,V=300,zs=new Float32Array(L).map((_,i)=>i/(L-1));
 for(const line of [false,true]){const p=[],id=[];for(let k=0;k<=V;k++){const x=k/V*2-1;p.push(x,line?1:0,0,x,line?0:-1,0);if(k<V){const a=k*2;id.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const g=new THREE.InstancedBufferGeometry;g.instanceCount=L;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(id);g.setAttribute('z0',new THREE.InstancedBufferAttribute(zs,1));
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`attribute float z0;uniform float T,lw,live;uniform sampler2D B;varying float h,x,z,w;${RING}
   float amp(float X,float Z){float u=abs(X)*1.02;float s=texture2D(B,vec2(clamp(u,.005,.995),fract(T-Z*.36)+.5/232.)).r;s=s*s*MAXV;float q=.52+.30*sin(X*47.+Z*31.)*sin(X*23.-Z*17.)+.18*sin(X*131.+Z*53.);return s*q*smoothstep(1.02,.8,abs(X));}
   void main(){x=position.x;z=z0;h=amp(x,z);h=mix(h,(amp(x-.012,z)+amp(x+.012,z))*.5,.5)*(1.-.35*smoothstep(.35,1.,z));vec2 s=vec2(x*(9.5+z*3.),-6.5+z*24.);w=ring(s)*smoothstep(1.,.86,abs(x));
    float s0=h*11.*(.55+z*.7);float y=s0*live+w*(.75+s0*.55);h*=max(live,min(w,1.));vec3 q=vec3(s.x,position.y>.5?y:(position.y<-.5?-.6:y-.02),s.y);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);${line?'gl_Position.y+=position.y>.5?lw*(1.+z*1.2)*gl_Position.w:0.;':''}}`.replace('MAXV',MAX.toFixed(4)),
   fragmentShader:line?`varying float h,x,z,w;void main(){float u=abs(x);vec3 c=mix(vec3(.45,.10,1.),vec3(.03,.32,1.),smoothstep(0.,.3,u));c=mix(c,vec3(.02,.9,.85),smoothstep(.3,.75,u));float k=h;float b=.14+min(k*14.,1.7);c=mix(c,vec3(.8,.95,1.),max(smoothstep(.12,.26,k)*.6,min(w,1.)*.28));gl_FragColor=vec4(c*(b+w*.75)*(1.-smoothstep(.86,1.,u))*(.35+.65*smoothstep(0.,.25,z))*(1.-.75*smoothstep(.72,1.,z)),1.);}`:`varying float h,x,z,w;void main(){gl_FragColor=vec4(vec3(0.,.004,.012)+vec3(.0,.012,.05)*min(w,1.),1.);}`});
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;S.add(o);own.push(g,m)}}
// ---------- 宙に浮く小さな粒 ----------
{const rnd=(s=>()=>(s=Math.imul(s^s>>>15,s|1)+0x6D2B79F5|0,((s^s>>>14)>>>0)/4294967296))(77),p=[],c=[],d=[],P=[[.05,.3,1],[.02,.9,.8],[.5,.12,1]];
 const put=(at,q,k,big)=>{p.push(...at);c.push(...q.map(v=>v*k));d.push(...big)};
 for(let i=0;i<120;i++){const q=P[rnd()*3|0];put([(rnd()-.5)*26,.6+rnd()**1.6*7,-12+rnd()*30],q,.25+rnd()*.7,[3+rnd()*5,rnd(),.12+rnd()*.3,0])}
 for(let i=0;i<8;i++){const q=P[rnd()*3|0];put([(rnd()-.5)*9-2,rnd()*4+.4,15+rnd()*3],q,.02+rnd()*.03,[60+rnd()*120,rnd(),.12,.55])}
 const g=new THREE.BufferGeometry;for(const [n,a,k] of [['position',p,3],['col',c,3],['d',d,4]])g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,vertexShader:`attribute vec3 col;attribute vec4 d;uniform float T,px;varying vec3 c;varying float e;void main(){float a=6.2831853*(T+d.y);gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cos(a),sin(a),sin(a+1.))*d.z,1.);gl_PointSize=d.x*px;c=col*(.7+.3*sin(a*2.));e=d.w;}`,fragmentShader:`varying vec3 c;varying float e;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(1.-smoothstep(e,1.,r))*(.72+.28*smoothstep(.5,1.,r)*step(.5,e)),1.);}`}),o=new THREE.Points(g,m);o.frustumCulled=false;S.add(o);own.push(g,m)}
// ---------- 仕上げ：光のにじみは、ごく弱く ----------
const rt=(depth=false)=>{const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:depth,samples:depth?4:0});own.push(t);return t},main=rt(true),b1=rt(),b2=rt(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),QS=new THREE.Scene,qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;QS.add(quad);own.push(quad.geometry);
const pass=(fs,uniforms)=>{const m=new THREE.ShaderMaterial({depthTest:false,uniforms,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:'precision highp float;varying vec2 v;'+fs});own.push(m);return m},go=(m,t)=>{quad.material=m;r.setRenderTarget(t);r.render(QS,qc)};
const blur=pass(`uniform sampler2D a;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/32.);s+=min(texture2D(a,v+d*float(i)).rgb,4.)*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,{a:{value:null},d:{value:new THREE.Vector2}});
const fin=pass(`uniform sampler2D a,b;uniform float T;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 s=texture2D(a,v).rgb+texture2D(b,v).rgb*.2;s*=1.-.55*smoothstep(.45,1.15,length((v-.5)*vec2(1.25,1.1)));s=s*(2.51*s+.03)/(s*(2.43*s+.59)+.14);s=pow(clamp(s,0.,1.),vec3(1./2.2));s=mix(vec3(dot(s,vec3(.3,.6,.1))),s,1.12);s+=(h2(v*vec2(917.,533.)+fract(T*17.))-.5)*.014;gl_FragColor=vec4(s,1.);}`,{a:{value:main.texture},b:{value:b1.texture},T:U.T});

// ---------- 動き ----------
let w=0,h=0,scale=1,t=0,last=0,raf=0,seen=true,slow=16,count=0,clock=from/LOOP,sway=[0,0];const rings=[],ptr={x:.5,y:.5,on:false},ray=new THREE.Vector3;
function resize(){
 const b=box.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),fit=Math.min(d,Math.sqrt(1.8e6/Math.max(1,b.width*b.height)))*scale;view(Math.max(2,Math.round(b.width*fit)),Math.max(2,Math.round(b.height*fit)));if(canvas.isConnected)draw();
}
function view(W,H){
 if(W===w&&H===h)return;w=W;h=H;r.setSize(w,h,false);main.setSize(w,h);for(const x of [b1,b2])x.setSize(Math.ceil(w/3),Math.ceil(h/3));
 // 紹介の映像（object-fit:cover）と同じ切り取り方
 const a=w/h,tall=Math.max(h,w/ASPECT);cam.aspect=a;cam.fov=2*Math.atan(Math.tan(FOV*Math.PI/360)*Math.min(1,ASPECT/a))*180/Math.PI;U.px.value=tall*ASPECT/1600;U.lw.value=3.4/678*(tall/h);
}
function aim(){const a=clock*TAU;cam.position.copy(EYE);cam.position.x+=Math.sin(a)*.22+sway[0];cam.position.y+=Math.sin(a+1)*.05+sway[1];cam.lookAt(AIM);cam.updateMatrixWorld();cam.updateProjectionMatrix()}
// 押した所の、床の上の位置。建物や空を押した時は、その下の建物のきわから広がる
function floor(x,y){ray.set(x*2-1,1-y*2,.5).unproject(cam).sub(cam.position);const k=ray.y<0?-cam.position.y/ray.y:1e9,z=cam.position.z+ray.z*k;if(z>BACK+1)return [cam.position.x+ray.x*k,z];const q=(BACK+.5-cam.position.z)/ray.z;return [Math.max(-8,Math.min(8,cam.position.x+ray.x*q)),BACK+1]}
function wave(x,z){rings.push({x,z,t:0});if(rings.length>RINGS)rings.shift();sky.light=[[31,107,255],[23,229,196],[122,60,255]]}
function step(dt){
 t+=dt;if(!still.matches)clock=(clock+dt/LOOP)%1;for(const v of rings)v.t+=dt;while(rings.length&&rings[0].t>LIFE)rings.shift();
 if(!still.matches){const s=1-Math.exp(-dt*2.5);sway[0]+=((ptr.on?(ptr.x-.5)*1.8:0)-sway[0])*s;sway[1]+=((ptr.on?(.5-ptr.y)*.5:0)-sway[1])*s;}
 // 始めた後は、元から流れている音の波を沈める。残るのは、押した所から広がる波だけ
 U.live.value=still.matches?0:Math.max(0,U.live.value-dt/1.1);
 aim();
}
function draw(){
 U.T.value=clock;U.hit.value=Math.exp(-(clock*LOOP/BEAT%1)*4.2);for(let i=0;i<RINGS;i++){const v=rings[i];U.rg.value[i].set(v?.x??0,v?.z??0,v?v.t:-1)}
 r.setRenderTarget(main);r.clear();r.render(S,cam);
 const one=(x,y,dx,dy)=>{blur.uniforms.a.value=x.texture;blur.uniforms.d.value.set(dx,dy);go(blur,y)};one(main,b2,2/1280,0);one(b2,b1,0,2/1280*w/h);go(fin,null);
}
function loop(n){
 raf=requestAnimationFrame(loop);const ms=n-last,dt=Math.min(ms/1000,.05);last=n;if(dt<=0||!seen)return;step(dt);draw();
 // 遅い機種では、描く細かさを下げてなめらかさを保つ
 if(ms<200&&++count>15){slow=slow*.95+ms*.05;if(slow>25&&count>50&&scale>.45){scale*=.8;count=0;slow=16;resize()}}
}
// 動きを減らす設定では動かさず、押した時に広がった後の波を1枚だけ見せる
function run(){cancelAnimationFrame(raf);if(document.hidden)return;if(still.matches){step(0);draw();return}last=performance.now();count=0;raf=requestAnimationFrame(loop)}
const press=document.createElement('button');press.type='button';press.className='press';press.setAttribute('aria-label','波を起こす');press.innerHTML='<span class="hint">押すと、そこから波が広がります</span>';press.prepend(canvas);const hint=press.lastChild;
resize();step(1/60);draw();if(broken){r.dispose();throw Error('3Dの準備に失敗しました')}
const hit=(x,y)=>{wave(...floor(x,y));if(still.matches){for(const v of rings)v.t=.8;draw()}};
box.replaceChildren(press);box.classList.add('deep');hit(...(press0||[.55,.75]));
const at=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
press.addEventListener('pointermove',e=>{[ptr.x,ptr.y]=at(e);ptr.on=true});for(const n of ['pointerleave','pointercancel'])press.addEventListener(n,()=>ptr.on=false);press.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')ptr.on=false});
press.addEventListener('click',e=>{hint.classList.add('done');hit(...(e.detail===0?[.55,.75]:at(e)))});
const sizes=new ResizeObserver(resize),sight=new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting});sizes.observe(box);sight.observe(box);document.addEventListener('visibilitychange',run);still.addEventListener('change',run);run();
const stop=()=>{cancelAnimationFrame(raf);sizes.disconnect();sight.disconnect();document.removeEventListener('visibilitychange',run);still.removeEventListener('change',run);box.classList.remove('deep');for(const x of own)x.dispose();r.dispose()};
if(new URLSearchParams(location.search).has('test'))window.__beat3d={rings,get size(){return [w,h,scale]},go(s){cancelAnimationFrame(raf);for(let i=0;i<s*30;i++)step(1/30);draw()},
 // 紹介の画像と映像の1コマ。波紋は出さない
 frame(f,W,H){cancelAnimationFrame(raf);sizes.disconnect();view(W,H);clock=f/232;sway=[0,0];rings.length=0;U.live.value=1;aim();draw();return canvas.toDataURL('image/png')}};
return stop;
}
