// No.P-0006 の「触ってみる」。整理券を持った人の列が順に建物へ入り、入った人数だけ、壁に花が咲く景色。音は出さない
//   紹介映像：3組が順に入る。花は咲いて、花びらになって舞い上がる。つなぎ目はない
//   触ってみる：押すと次の組が呼ばれて進み、押した所に花が咲く
//   start(置き場所, 背景のcanvas, 映像の再生位置, 押した所) 返り値を呼ぶと片付ける。紹介の画像と映像も、この絵を1コマずつ書き出したもの（?test の __queue3d.frame）
//   花の絵 media/P-0006-flowers.webp は、No.P-0006 の券の花（flower.js）を1枚に並べたもの
import * as THREE from './vendor/three.r170.module.min.js';
import {parts} from './house3d.js?v=2';
const LOOP=232/30,ASPECT=1600/678,BACK=-4,TAU=Math.PI*2,EYE=new THREE.Vector3(5.2,2.15,12.4),AIM=new THREE.Vector3(.15,1.78,0),FOV=29,WALL=BACK+1.35,GROUPS=11,SPR=170,PPL=40;
const SIZE=[2,4,3],TINT=[[1,.31,.60],[1,.55,.20],[.35,.47,1]];
const seedling=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},mix=(a,b,k)=>a+(b-a)*k,clamp=v=>Math.max(0,Math.min(1,v)),soft=v=>{v=clamp(v);return v*v*(3-2*v)},hash=n=>{const r=seedling(n*7919+13);r();return r};
export async function start(box,sky,from=0,press0=null){
const canvas=document.createElement('canvas'),still=matchMedia('(prefers-reduced-motion:reduce)'),r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}),gl=r.getContext();
if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')){r.dispose();throw Error('この環境では3Dを描けません')}
let broken=false;r.debug.onShaderError=(g,p,v,f)=>{broken=true;console.warn(g.getProgramInfoLog(p),g.getShaderInfoLog(v),g.getShaderInfoLog(f))};
r.setClearColor(0,1);r.outputColorSpace=THREE.LinearSRGBColorSpace;
const S=new THREE.Scene,cam=new THREE.PerspectiveCamera(FOV,ASPECT,.1,200),own=[],rnd=seedling(31);
const tex=await new THREE.TextureLoader().loadAsync(new URL('./media/P-0006-flowers.webp?v=1',import.meta.url).href);tex.minFilter=THREE.LinearMipmapLinearFilter;tex.anisotropy=8;own.push(tex);
const geo=parts(),bb=new THREE.Box3;for(const g of geo){g.computeBoundingBox();bb.union(g.boundingBox)}const MX=(bb.min.x+bb.max.x)/2;
// ---------- 列の道：手前から折り返しながら、中央の入口へ ----------
const way=new THREE.CatmullRomCurve3([[0,WALL-.5],[0,WALL+1.0],[.3,WALL+2.0],[2.2,WALL+2.75],[4.2,WALL+3.3],[3.2,WALL+4.5],[.2,WALL+4.7],[-3.0,WALL+4.9],[-4.9,WALL+5.9],[-3.4,WALL+7.1],[-.6,WALL+7.5],[2.4,WALL+8.3]].map(([x,z])=>new THREE.Vector3(x,0,z)));way.arcLengthDivisions=600;const LONG=way.getLength(),STEP=LONG/(GROUPS-.4),pt=new THREE.Vector3,tan=new THREE.Vector3;
// 花と入口の明かり。建物と床を照らす（xyz＝場所、w＝強さ）
const LIT=10,U={T:{value:0},px:{value:1},map:{value:tex},door:{value:0},la:{value:Array.from({length:LIT},()=>new THREE.Vector4)},lc:{value:Array.from({length:LIT},()=>new THREE.Vector3)}};
const GLOW=`uniform vec4 la[${LIT}];uniform vec3 lc[${LIT}];uniform float door;vec3 glow(vec3 p,vec3 N){vec3 c=vec3(0.);for(int i=0;i<${LIT};i++){vec3 d=la[i].xyz+vec3(0.,0.,.7)-p;float l=dot(d,d);c+=lc[i]*la[i].w*(.35+.65*max(dot(N,normalize(d)),0.))/(1.+l*1.9);}vec3 d=vec3(0.,.8,${(WALL+.2).toFixed(2)})-p;c+=vec3(1.,.72,.42)*(.55+door)*(.3+.7*max(dot(N,normalize(d)),0.))/(1.+dot(d,d)*1.4);return c;}`;
const wall=part=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:'varying vec3 p,n;varying float m;void main(){n=normal;p=(modelMatrix*vec4(position,1.)).xyz;m=step(p.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
fragmentShader:`precision highp float;varying vec3 p,n;varying float m;${GLOW}void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);vec3 q=vec3(p.x,abs(p.y),p.z);float front=smoothstep(.2,.9,N.z);vec3 base=vec3(${['.50,.50,.54','.80,.80,.86','.10,.11,.15'][part]});
 vec3 c=base*(vec3(.014,.018,.032)*(.35+.5*max(N.y,0.)+front*(1.05-.10*q.y))+vec3(.03,.035,.05)*max(dot(N,normalize(vec3(.7,.25,.35))),0.));c+=base*glow(q,N)*1.05;${part===2?'c+=vec3(1.,.66,.34)*front*.055*step(.5,fract(sin(dot(floor(q.xy*vec2(.9,.8)),vec2(12.9,78.2)))*437.5));':''}
 gl_FragColor=vec4(c*mix(1.,.22*exp(-abs(p.y)*.30),m),1.);}`});
const A=new THREE.Group,B=new THREE.Group;A.position.set(-MX,0,BACK);B.position.copy(A.position);B.scale.y=-1;geo.forEach((g,i)=>{const m=wall(i);own.push(m);A.add(new THREE.Mesh(g,m));B.add(new THREE.Mesh(g,m))});S.add(B,A);
const ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:U},VS='varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}';
// ---------- 床：列の道が、細い光の線で見える ----------
{const g=new THREE.PlaneGeometry(44,34),m=new THREE.ShaderMaterial({...ADD,vertexShader:VS,fragmentShader:`precision highp float;varying vec3 p;${GLOW}float g(float v,float w){float f=abs(fract(v)-.5);return smoothstep(w,0.,.5-f);}void main(){vec2 w=fwidth(p.xz)*1.2;float l=max(g(p.x,w.x),g(p.z,w.y)),fade=exp(-dot(p.xz-vec2(0.,1.),p.xz-vec2(0.,1.))*.009);vec3 c=vec3(.22,.28,.36)*l*.05*fade;c+=glow(p,vec3(0.,1.,0.))*.10;gl_FragColor=vec4(c,1.);}`}),f=new THREE.Mesh(g,m);f.rotation.x=-Math.PI/2;f.position.z=3;f.renderOrder=1;S.add(f);own.push(g,m)}
{const P=[],V=[],I=[];const n=420;for(let i=0;i<=n;i++){way.getPointAt(i/n,pt);way.getTangentAt(i/n,tan);for(const s of [-1,1]){P.push(pt.x-tan.z*s*.62,.004,pt.z+tan.x*s*.62);V.push(s,i/n*LONG)}if(i<n)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('k',new THREE.Float32BufferAttribute(V,2));g.setIndex(I);const m=new THREE.ShaderMaterial({...ADD,vertexShader:'attribute vec2 k;varying vec2 v;void main(){v=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`precision highp float;varying vec2 v;uniform float T;void main(){float w=fwidth(v.x)*1.3,e=smoothstep(w,0.,1.-abs(v.x));float run=pow(.5+.5*cos(6.2831853*(v.y/${(LONG/6).toFixed(4)}+T*3.)),8.);gl_FragColor=vec4(vec3(.75,.85,1.)*(e*(.20+.5*run)+.010),1.);}`}),o=new THREE.Mesh(g,m);o.renderOrder=2;S.add(o);own.push(g,m)}
// ---------- 人：小さな光の駒。床に映る ----------
const inst=(g,names,n)=>{const q=new THREE.InstancedBufferGeometry;q.index=g.index;for(const k of ['position','normal','uv'])if(g.attributes[k])q.setAttribute(k,g.attributes[k]);const a={};for(const [k,s] of Object.entries(names)){a[k]=new THREE.InstancedBufferAttribute(new Float32Array(n*s),s);a[k].setUsage(THREE.DynamicDrawUsage);q.setAttribute(k,a[k])}q.instanceCount=0;own.push(q);return{q,a}};
const lathe=new THREE.LatheGeometry([[0,0],[.15,0],[.155,.03],[.10,.20],[.062,.42],[.05,.47],[.03,.475]].map(([x,y])=>new THREE.Vector2(x,y)),28),ball=new THREE.SphereGeometry(.092,24,16);ball.translate(0,.545,0);own.push(lathe,ball);
const folk=[lathe,ball].map(g=>inst(g,{at:4,tint:4},PPL));
for(const {q} of folk)for(const mir of [1,-1]){const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,uniforms:U,vertexShader:`attribute vec4 at,tint;varying vec3 n,w;varying vec4 c;void main(){vec3 q=position*at.w;q.y*=${mir}.;w=q+at.xyz*vec3(1.,${mir}.,1.);n=normal;c=tint;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`precision highp float;varying vec3 n,w;varying vec4 c;${GLOW}void main(){vec3 q=vec3(w.x,abs(w.y),w.z),N=normalize(n),V=normalize(cameraPosition*vec3(1.,${mir}.,1.)-q);V.y=abs(V.y);float f=1.-abs(dot(N,V));vec3 k=mix(vec3(1.),c.rgb,.90)*(.10+.34*max(dot(N,normalize(vec3(.5,.7,.6))),0.))+c.rgb*pow(f,1.8)*1.3+glow(q,N)*.28;gl_FragColor=vec4(k*${mir>0?'1.':'.20*exp(-q.y*1.2)'},c.a);}`}),o=new THREE.Mesh(q,m);o.frustumCulled=false;o.renderOrder=mir>0?5:3;S.add(o);own.push(m)}
// ---------- 券：白い光の札。QRコードの模様と、時間の線 ----------
const slab=new THREE.PlaneGeometry(.46,.74);own.push(slab);const cards=inst(slab,{at:4,turn:2},GROUPS+4);
for(const mir of [1,-1]){const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:U,vertexShader:`attribute vec4 at;attribute vec2 turn;varying vec2 v;varying float a;void main(){v=uv;a=turn.y;float c=cos(turn.x),s=sin(turn.x);vec3 q=position*at.w;q=vec3(q.x*c,q.y,q.x*s)+at.xyz;q.y*=${mir}.;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
 fragmentShader:`precision highp float;varying vec2 v;varying float a;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float eye(vec2 g,vec2 c){vec2 d=abs(g-c);float m=max(d.x,d.y);return step(m,3.5)*(1.-step(m,2.5)*step(1.5,m));}
 void main(){vec2 q=(v-vec2(.13,.10))/vec2(.74,.46),g=floor(q*17.)+.5;float in_=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.),k=step(.52,h(g));for(int i=0;i<3;i++){vec2 c=i==0?vec2(3.5,3.5):i==1?vec2(3.5,13.5):vec2(13.5,13.5),d=abs(g-c);if(max(d.x,d.y)<4.6)k=eye(g,c);}float line=step(.13,v.x)*step(v.x,.87)*step(abs(v.y-.80),.045)+step(.13,v.x)*step(v.x,.50)*step(abs(v.y-.68),.018);float ink=max(k*in_,line);gl_FragColor=vec4(mix(vec3(.80,.82,.88),vec3(.02),ink)*${mir>0?'1.':'.2'},a);}`}),o=new THREE.Mesh(cards.q,m);o.frustumCulled=false;o.renderOrder=mir>0?6:3.5;S.add(o);own.push(m)}
// ---------- 花と花びら ----------
const quad=new THREE.PlaneGeometry(2,2);own.push(quad);const bloom=inst(quad,{at:4,how:4},SPR);// how: 絵の番号, 回転, 開き, 透け
for(const mir of [1,-1]){const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:U,vertexShader:`attribute vec4 at,how;varying vec2 v;varying vec4 c;void main(){c=how;v=position.xy;float a=how.y,co=cos(a),s=sin(a);vec2 q=mat2(co,s,-s,co)*(position.xy*vec2(how.x>5.5?how.z:1.,1.))*at.w;vec3 w=vec3(q,0.)+at.xyz;w.z+=dot(q,q)*.10/max(at.w,.01);w.y*=${mir}.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`precision highp float;varying vec2 v;varying vec4 c;uniform sampler2D map;void main(){float r=length(v);float id=floor(c.x+.5);vec2 cell=vec2(mod(id,4.),id<3.5?1.:0.),u=(cell+(v*.985+1.)*.5)/vec2(4.,2.);vec4 t=texture2D(map,u);float a=t.a*c.w;if(c.x<5.5)a*=smoothstep(c.z*1.12,c.z*1.12-.16,r);vec3 k=pow(t.rgb/max(t.a,.001)*t.a,vec3(2.1));gl_FragColor=vec4(k*.92*${mir>0?'1.':'.20'},a*${mir>0?'1.':'.9'});}`}),o=new THREE.Mesh(bloom.q,m);o.frustumCulled=false;o.renderOrder=mir>0?7:3.2;S.add(o);own.push(m)}
// ---------- 宙に浮く小さな粒 ----------
{const p=[],d=[];for(let i=0;i<130;i++){p.push((rnd()-.5)*26,.3+rnd()**1.5*6.5,-10+rnd()*28);d.push(2+rnd()*4,rnd(),.1+rnd()*.3)}const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('d',new THREE.Float32BufferAttribute(d,3));
 const m=new THREE.ShaderMaterial({...ADD,vertexShader:'attribute vec3 d;uniform float T,px;varying float b;void main(){float a=6.2831853*(T+d.y);gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cos(a),sin(a),sin(a+1.))*d.z,1.);gl_PointSize=d.x*px;b=.10+.16*sin(a*2.)*sin(a*2.);}',fragmentShader:'varying float b;void main(){gl_FragColor=vec4(vec3(.80,.90,1.)*b*smoothstep(1.,0.,length(gl_PointCoord-.5)*2.),1.);}'}),o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=2;S.add(o);own.push(g,m)}
// ---------- 仕上げ：光のにじみは、ごく弱く ----------
const rt=(depth=false)=>{const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:depth,samples:depth?4:0});own.push(t);return t},main=rt(true),b1=rt(),b2=rt(),full=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),QS=new THREE.Scene,qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);full.frustumCulled=false;QS.add(full);own.push(full.geometry);
const pass=(fs,uniforms)=>{const m=new THREE.ShaderMaterial({depthTest:false,uniforms,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;varying vec2 v;'+fs});own.push(m);return m},go=(m,t)=>{full.material=m;r.setRenderTarget(t);r.render(QS,qc)};
const blur=pass('uniform sampler2D a;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/32.);s+=min(texture2D(a,v+d*float(i)).rgb,4.)*k;w+=k;}gl_FragColor=vec4(s/w,1.);}',{a:{value:null},d:{value:new THREE.Vector2}});
const fin=pass(`uniform sampler2D a,b;uniform float T;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 s=texture2D(a,v).rgb+texture2D(b,v).rgb*.22;s*=1.-.55*smoothstep(.45,1.15,length((v-.5)*vec2(1.25,1.1)));s=s*(2.51*s+.03)/(s*(2.43*s+.59)+.14);s=pow(clamp(s,0.,1.),vec3(1./2.2));s=mix(vec3(dot(s,vec3(.3,.6,.1))),s,1.1);s+=(h2(v*vec2(917.,533.)+fract(T*17.))-.5)*.014;gl_FragColor=vec4(s,1.);}`,{a:{value:main.texture},b:{value:b1.texture},T:U.T});

// ---------- 動き ----------
let w=0,h=0,scale=1,t=0,last=0,raf=0,seen=true,slow=16,count=0,clock=(from/LOOP)%1,sway=[0,0],line=0,call=0,idle=0,serial=0;const ptr={x:.5,y:.5,on:false},ray=new THREE.Vector3,flowers=[];
const LIGHT=[[255,79,154],[255,154,61],[91,123,255]];
function resize(){const b=box.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),fit=Math.min(d,Math.sqrt(1.8e6/Math.max(1,b.width*b.height)))*scale;view(Math.max(2,Math.round(b.width*fit)),Math.max(2,Math.round(b.height*fit)));if(canvas.isConnected)draw()}
function view(W,H){if(W===w&&H===h)return;w=W;h=H;r.setSize(w,h,false);main.setSize(w,h);for(const x of [b1,b2])x.setSize(Math.ceil(w/3),Math.ceil(h/3));
 const a=w/h;cam.aspect=a;cam.fov=2*Math.atan(Math.tan(FOV*Math.PI/360)*Math.min(1,ASPECT/a))*180/Math.PI;U.px.value=Math.max(h,w/ASPECT)*ASPECT/1600}
function aim(){const a=clock*TAU;cam.position.copy(EYE);cam.position.x+=Math.sin(a)*.28+sway[0];cam.position.y+=Math.sin(a+1)*.05+sway[1];cam.lookAt(AIM);cam.updateMatrixWorld();cam.updateProjectionMatrix()}
// n組目が入った時に咲く花（3組でひと回り）。入口のまわりから、壁いっぱいへ
const SPOT=[[[-1.35,2.75,1.05],[1.0,1.95,.80]],[[3.35,2.45,1.18],[5.1,1.5,.82],[1.75,3.65,.72],[5.5,3.15,.78]],[[-3.55,1.75,1.12],[-5.35,2.75,.95],[-3.0,3.55,.70]]];
const burst=n=>SPOT[((n%3)+3)%3].map(([x,y,s],i)=>({x,y,s,k:(n*2+i*5+600)%6,a:(n*1.7+i*2.1)%TAU,d:i*.16,seed:((n%3)+3)%3*10+i,c:TINT[(n*2+i*5+600)%6%3]}));
const LIVE=7.2;
// 花ひとつの一生：咲く→ゆれる→花びらになって舞い上がる
let ns=0,lights=[];
const sprite=(x,y,z,s,k,a,o,al)=>{if(ns>=SPR||al<=.01)return;bloom.a.at.setXYZW(ns,x,y,z,s);bloom.a.how.setXYZW(ns,k,a,o,al);ns++};
function plant(f,age){
 const q=age-f.d;if(q<0)return;const open=1-Math.exp(-q*2.6)*Math.cos(q*3.2)*(q<3?1:0),gone=soft((q-(LIVE-2.6))/1.5),s=f.s*(.35+.65*Math.min(1.06,open)),al=clamp(q*6)*(1-gone);
 sprite(f.x,f.y,WALL+.10+f.s*.1+(f.seed%10)*.02,s*(1+gone*.12),f.k,f.a+Math.sin(q*.9+f.seed)*.05+(1-clamp(open))*-1.1,clamp(.12+open),al);lights.push([f.x,f.y,WALL,Math.min(1,open)*(1-gone)*f.s*1.25,f.c]);
 const z=q-(LIVE-2.9);if(z>0){const r=hash(f.seed+1);for(let i=0;i<9;i++){const a=i/9*TAU+r()*.5,v=.25+r()*.4,up=.5+r()*.7,l=clamp(z*3-r()*.8)*(1-soft((z-1.7)/1.1)),d=f.s*.55;sprite(f.x+Math.cos(a)*(d+v*z)+Math.sin(z*2+i)*.12,f.y+Math.sin(a)*(d+v*z*.5)+up*z*z*.35,WALL+.35+z*.35*r(),f.s*.24,6+i%2,a-Math.PI/2+z*(r()-.5)*2,Math.cos(z*3+i)*.7+.3,l)}}
}
// 列：adv＝これまでに入った組の数（小数は歩いている途中）
function people(adv){
 let np=0,nc=0;const base=Math.floor(adv),f=adv-base;for(let i=0;i<GROUPS+1;i++){const n=base+i,d=(i+1-f)*STEP-STEP*.42;if(d<-.0||d>LONG)continue;way.getPointAt(clamp(d/LONG),pt);way.getTangentAt(clamp(d/LONG),tan);const g=((n%3)+3)%3,size=SIZE[g],c=TINT[g],r=hash(g+50),walk=Math.sin(f*Math.PI),a=clamp((d-.25)/.7)*clamp((LONG-d)/1.2);
  for(let j=0;j<size&&np<PPL;j++){const row=j>>1,side=size===1?0:size===3&&j===2?0:(j%2?1:-1),x=pt.x-tan.z*side*.19+tan.x*(row-.25)*.38+(r()-.5)*.06,z=pt.z+tan.x*side*.19+tan.z*(row-.25)*.38+(r()-.5)*.06,y=Math.abs(Math.sin(f*Math.PI*5+j*1.7))*.035*walk,s=.98+r()*.28;for(const k of folk){k.a.at.setXYZW(np,x,y,z,s);k.a.tint.setXYZW(np,c[0],c[1],c[2],a)}np++}
  cards.a.at.setXYZW(nc,pt.x,1.22+Math.sin(TAU*clock*2+g*2)*.035+(1-clamp((d-.3)/.9))*.5,pt.z,1);cards.a.turn.setXY(nc,Math.sin(TAU*clock+g*2.1)*.22-.12+(1-clamp((d-.2)/1.2))*3,clamp((d-.35)/.6)*clamp((LONG-d)/1.2));nc++}
 for(const k of folk){k.q.instanceCount=np;k.a.at.needsUpdate=k.a.tint.needsUpdate=true}cards.q.instanceCount=nc;cards.a.at.needsUpdate=cards.a.turn.needsUpdate=true;
}
const walk=q=>{const n=Math.floor(q);return n+soft((q-n)/.62)};
// 紹介映像：時刻だけで決まる。1回りで3組
function promo(){ns=0;lights=[];const q=clock*3;people(walk(q)+3);U.door.value=Math.exp(-Math.pow((q%1-.58)*7,2))*1.1;
 for(let n=0;n<3;n++){const at=(n+.5)/3*LOOP,age=((clock*LOOP-at)%LOOP+LOOP)%LOOP;for(const f of burst(n))plant(f,age)}}
function live(dt){
 const goal=call;if(line<goal){const v=Math.min(3.4,1.15+(goal-line)*.9),b=Math.floor(line+1e-6),n=line+dt*v*(.25+Math.sin(Math.PI*clamp((line-b)*.92+.06))*.9);if(Math.floor(n+1e-6)>b){line=b+1;enter(b)}else line=Math.min(n,goal)}
 for(const f of flowers)f.age+=dt;while(flowers.length&&flowers[0].age>LIVE+.6)flowers.shift();U.door.value*=Math.exp(-dt*2.4);
 idle+=dt;if(idle>LOOP/3&&!still.matches){idle=0;call++}
}
function enter(n){U.door.value=1.1;for(const f of burst(n))flowers.push({f,age:0});while(flowers.length>17)flowers.shift()}
function show(){ns=0;lights=[];people(line);for(const o of flowers)plant(o.f,o.age)}
function spot(x,y){ray.set(x*2-1,1-y*2,.5).unproject(cam).sub(cam.position).normalize();const k=(WALL-cam.position.z)/ray.z;return[Math.max(-6.4,Math.min(6.4,cam.position.x+ray.x*k)),Math.max(.45,Math.min(4.2,cam.position.y+ray.y*k))]}
function tap(x,y){const [a,b]=spot(x,y),n=serial++,k=(n*5+1)%6;flowers.push({f:{x:a,y:b,s:.95+(n%3)*.14,k,a:n*1.3,d:0,seed:40+n%30,c:TINT[k%3]},age:0});while(flowers.length>17)flowers.shift();call=Math.min(call+1,Math.floor(line)+4);idle=0;sky.light=LIGHT}
function step(dt){
 t+=dt;if(!still.matches)clock=(clock+dt/LOOP)%1;
 if(!still.matches){const s=1-Math.exp(-dt*2.5);sway[0]+=((ptr.on?(ptr.x-.5)*1.8:0)-sway[0])*s;sway[1]+=((ptr.on?(.5-ptr.y)*.5:0)-sway[1])*s}
 live(dt);show();aim();
}
function draw(){
 U.T.value=clock;bloom.q.instanceCount=ns;bloom.a.at.needsUpdate=bloom.a.how.needsUpdate=true;lights.sort((a,b)=>b[3]-a[3]);for(let i=0;i<LIT;i++){const l=lights[i];if(l){U.la.value[i].set(l[0],l[1],l[2],l[3]*.8);U.lc.value[i].set(...l[4])}else U.la.value[i].w=0}
 r.setRenderTarget(main);r.clear();r.render(S,cam);const one=(x,y,dx,dy)=>{blur.uniforms.a.value=x.texture;blur.uniforms.d.value.set(dx,dy);go(blur,y)};one(main,b2,2/1280,0);one(b2,b1,0,2/1280*w/h);go(fin,null);
}
function loop(n){raf=requestAnimationFrame(loop);const ms=n-last,dt=Math.min(ms/1000,.05);last=n;if(dt<=0||!seen)return;step(dt);draw();
 // 遅い機種では、描く細かさを下げてなめらかさを保つ
 if(ms<200&&++count>15){slow=slow*.95+ms*.05;if(slow>25&&count>50&&scale>.45){scale*=.8;count=0;slow=16;resize()}}}
// 動きを減らす設定では動かさず、押した後の絵を1枚だけ見せる
function run(){cancelAnimationFrame(raf);if(document.hidden)return;if(still.matches){step(0);draw();return}last=performance.now();count=0;raf=requestAnimationFrame(loop)}
const press=document.createElement('button');press.type='button';press.className='press';press.setAttribute('aria-label','次の組を呼んで、花を咲かせる');press.innerHTML='<span class="hint">押すと、次の組が入り、花が咲きます</span>';press.prepend(canvas);const hint=press.lastChild;
// 紹介映像の続きから始める
{const q=clock*3;line=walk(q)+3;call=Math.ceil(line-1e-6);for(let n=0;n<3;n++){const at=(n+.5)/3*LOOP,age=((clock*LOOP-at)%LOOP+LOOP)%LOOP;for(const f of burst(n))flowers.push({f,age})}flowers.sort((a,b)=>b.age-a.age)}
resize();show();aim();draw();if(broken){r.dispose();throw Error('3Dの準備に失敗しました')}
const FIRST=[.60,.42],hit=(x,y)=>{tap(x,y);if(still.matches){for(let i=0;i<45;i++)live(1/30);show();draw()}};
box.replaceChildren(press);box.classList.add('deep');hit(...(press0||FIRST));
const at=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
press.addEventListener('pointermove',e=>{[ptr.x,ptr.y]=at(e);ptr.on=true});for(const n of ['pointerleave','pointercancel'])press.addEventListener(n,()=>ptr.on=false);press.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')ptr.on=false});
press.addEventListener('click',e=>{hint.classList.add('done');hit(...(e.detail===0?FIRST:at(e)))});
const sizes=new ResizeObserver(resize),sight=new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting});sizes.observe(box);sight.observe(box);document.addEventListener('visibilitychange',run);still.addEventListener('change',run);run();
const stop=()=>{cancelAnimationFrame(raf);sizes.disconnect();sight.disconnect();document.removeEventListener('visibilitychange',run);still.removeEventListener('change',run);box.classList.remove('deep');for(const x of own)x.dispose();r.dispose()};
if(new URLSearchParams(location.search).has('test'))window.__queue3d={flowers,go(s){cancelAnimationFrame(raf);for(let i=0;i<s*30;i++)step(1/30);draw()},hit,
 // 紹介の画像と映像の1コマ
 frame(f,W,H){cancelAnimationFrame(raf);sizes.disconnect();view(W,H);clock=f/232;sway=[0,0];aim();promo();draw();return canvas.toDataURL('image/png')}};
return stop;
}
