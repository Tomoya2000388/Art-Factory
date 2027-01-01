// No.P-0005 の「触ってみる」。プロジェクターの映像を、3Dの洋館の形にぴったり合わせる景色。音は出さない
//   紹介映像：ずれて映った色分けが、建物の形に吸い付くように合い、縞に変わって、球が上から下へ通る
//   触ってみる：押すと、映像がそこからゆれてゆがみ、ぴったり戻る。同時に、色分けと縞が入れかわり、球が落ちる
//   start(置き場所, 背景のcanvas, 映像の再生位置, 押した所) 返り値を呼ぶと片付ける。紹介の画像と映像も、この絵を1コマずつ書き出したもの（?test の __calib3d.frame）
//   色分けの絵 media/P-0005-areas.webp は、No.P-0005 で見本の洋館を書き出した画像を、建物の外形で切り抜いたもの
import * as THREE from './vendor/three.r170.module.min.js';
import {parts} from './house3d.js?v=2';
const LOOP=232/30,ASPECT=1600/678,RINGS=5,LIFE=3.2,SPEED=7,BACK=-4,BALLS=6,KINDS=4,R=.46,TAU=Math.PI*2,EYE=new THREE.Vector3(3.9,3.0,14.9),AIM=new THREE.Vector3(-.25,1.62,0),FOV=26,LENS=new THREE.Vector3(-3.35,.55,6.2);
const seedling=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},mix=(a,b,k)=>a+(b-a)*k,clamp=v=>Math.max(0,Math.min(1,v)),soft=v=>{v=clamp(v);return v*v*(3-2*v)};
export async function start(box,sky,from=0,press0=null){
const canvas=document.createElement('canvas'),still=matchMedia('(prefers-reduced-motion:reduce)'),r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}),gl=r.getContext();
if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')){r.dispose();throw Error('この環境では3Dを描けません')}
let broken=false;r.debug.onShaderError=(g,p,v,f)=>{broken=true;console.warn(g.getProgramInfoLog(p),g.getShaderInfoLog(v),g.getShaderInfoLog(f))};
r.setClearColor(0,1);r.outputColorSpace=THREE.LinearSRGBColorSpace;
const S=new THREE.Scene,cam=new THREE.PerspectiveCamera(FOV,ASPECT,.1,200),own=[],rnd=seedling(31);
const tex=await new THREE.TextureLoader().loadAsync(new URL('./media/P-0005-areas.webp?v=2',import.meta.url).href);tex.minFilter=THREE.LinearMipmapLinearFilter;tex.anisotropy=8;own.push(tex);
// ---------- 映像：建物のどこに何が映るか。ゆがみ（mis＝全体のずれ、rg＝押した所からのゆれ）を通して読む ----------
const geo=parts(),bb=new THREE.Box3;for(const g of geo){g.computeBoundingBox();bb.union(g.boundingBox)}const MX=(bb.min.x+bb.max.x)/2,FW=7.02,FH=FW*2*996/3580;
const U={T:{value:0},map:{value:tex},mis:{value:0},wob:{value:0},base:{value:0},show:{value:0},pulse:{value:0},rg:{value:Array.from({length:RINGS},()=>new THREE.Vector4(0,0,-1,0))},ba:{value:Array.from({length:BALLS},()=>new THREE.Vector3(0,99,0))},px:{value:1}};
const IMG=`uniform sampler2D map;uniform float T,mis,wob,base,pulse;uniform vec4 rg[${RINGS}];
vec2 warp(vec2 s){vec2 c=s-vec2(0.,1.9);float a=mis*.075;c=mat2(cos(a),-sin(a),sin(a),cos(a))*c;c*=1.+mis*.07;c.y*=1.+mis*.022*c.x;c.x*=1.+mis*.035*c.y;c+=mis*vec2(-.62,.30);c+=wob*vec2(sin(c.y*1.7),sin(c.x*1.1))*.12;vec2 o=c+vec2(0.,1.9);
 for(int i=0;i<${RINGS};i++){float t=rg[i].z;if(t>=0.){vec2 d=s-rg[i].xy;float l=length(d)+.001;o+=d/l*sin(l*2.1-t*9.)*exp(-t*2.1)*exp(-l*l*.05)*.50*smoothstep(0.,.10,t)*smoothstep(0.,.6,l);}}return o;}
vec2 uvOf(vec2 q){return vec2(.5+q.x/${(FW*2).toFixed(3)},q.y/${FH.toFixed(4)});}
vec3 pic(float k,vec2 u){vec2 e=fwidth(u);float in_=smoothstep(0.,e.x+.0001,u.x)*smoothstep(0.,e.x+.0001,1.-u.x)*smoothstep(0.,e.y+.0001,1.-u.y);vec3 c;
 if(k<.5||(k>1.5&&k<2.5)){c=texture2D(map,clamp(u,.001,.999)).rgb;c=pow(c,vec3(2.2));if(k>1.)c=c.brg;}
 else{float x=k<1.5?u.x*14.:u.y*4.,f=abs(fract(x)-.5)*2.,w=fwidth(x)*2.;c=vec3(.80,.86,.90)*smoothstep(.5-w,.5+w,f);}
 return c*in_;}`;
const wall=part=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`varying vec3 p,n;varying float m;void main(){n=normal;p=(modelMatrix*vec4(position,1.)).xyz;m=step(p.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`precision highp float;varying vec3 p,n;varying float m;${IMG}uniform vec3 ba[${BALLS}];void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float front=smoothstep(.2,.9,N.z);vec2 s=vec2(p.x,abs(p.y));float k=base,edge=0.;
 for(int i=0;i<${RINGS};i++){float t=rg[i].z;if(t>=0.){float d=distance(s,rg[i].xy)-t*${SPEED.toFixed(1)};if(d<0.)k=rg[i].w;edge+=exp(-d*d*16.)*smoothstep(${LIFE.toFixed(1)},.6,t);}}
 vec3 a=pic(k,uvOf(warp(s)));float sh=1.;for(int i=0;i<${BALLS};i++){vec2 d=s-ba[i].xy-vec2(.16,-.10);sh*=1.-.72*ba[i].z*smoothstep(${(R*1.25).toFixed(3)},${(R*.8).toFixed(3)},length(d));}
 vec3 c=vec3(.010,.012,.018)*(.5+N.y+front)+a*front*${['.62','.72','.60'][part]}*sh+a*.02;c+=vec3(.55,.8,1.)*edge*(.05+front*.30);c+=a*front*pulse*.55;
 gl_FragColor=vec4(c*mix(1.,.24*exp(-abs(p.y)*.32),m),1.);}`});
const A=new THREE.Group,B=new THREE.Group;A.position.set(-MX,0,BACK);B.position.copy(A.position);B.scale.y=-1;geo.forEach((g,i)=>{const m=wall(i);own.push(m);A.add(new THREE.Mesh(g,m));B.add(new THREE.Mesh(g,m))});S.add(B,A);
const ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:U},VS='varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}';
// ---------- 調整用の網：ずれている時だけ、四隅の点と網の目が浮かぶ ----------
{const g=new THREE.PlaneGeometry(18,8),m=new THREE.ShaderMaterial({...ADD,vertexShader:VS,fragmentShader:`precision highp float;varying vec3 p;${IMG}uniform float show;void main(){vec2 u=uvOf(warp(p.xy)),w=fwidth(u)*1.1;vec2 g=u*vec2(12.,4.),gw=w*vec2(12.,4.),f=abs(fract(g-.5)-.5);float in_=step(-.002,u.x)*step(u.x,1.002)*step(-.002,u.y)*step(u.y,1.002);float l=max(smoothstep(gw.x,0.,f.x),smoothstep(gw.y,0.,f.y))*in_;
 vec2 c=vec2(step(.5,u.x),step(.5,u.y)),d=(u-c)*vec2(${(FW*2).toFixed(3)},${FH.toFixed(4)});float r=length(d),px=w.x*${(FW*2).toFixed(3)},h=smoothstep(px,0.,abs(r-.17)-.02)+smoothstep(px,0.,r-.07);gl_FragColor=vec4((vec3(.75,.95,1.)*l*.34+vec3(1.)*h*.95)*show*step(0.,p.y+.35),1.);}`}),o=new THREE.Mesh(g,m);o.position.set(0,3.2,BACK+.62);o.renderOrder=5;S.add(o);own.push(g,m)}
// ---------- プロジェクターと、建物へ向かう光 ----------
{const lens=LENS,z=BACK+.5,q=[[-FW,0],[FW,0],[FW,FH],[-FW,FH]].map(([x,y])=>new THREE.Vector3(x,y,z)),P=[],K=[];for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];for(const v of [lens,a,b]){P.push(v.x,v.y,v.z);K.push(v===lens?0:1)}}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('k',new THREE.Float32BufferAttribute(K,1));const m=new THREE.ShaderMaterial({...ADD,vertexShader:'attribute float k;varying float v;void main(){v=k;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;varying float v;void main(){gl_FragColor=vec4(vec3(.55,.75,1.)*(.005+.045*pow(1.-v,3.)),1.);}'}),o=new THREE.Mesh(g,m);o.renderOrder=6;S.add(o);own.push(g,m);
 const lg=new THREE.BufferGeometry;lg.setAttribute('position',new THREE.Float32BufferAttribute(q.flatMap(v=>[lens.x,lens.y,lens.z,v.x,v.y,v.z]),3));lg.setAttribute('k',new THREE.Float32BufferAttribute([0,1,0,1,0,1,0,1],1));const lm=new THREE.ShaderMaterial({...ADD,vertexShader:m.vertexShader,fragmentShader:'precision highp float;varying float v;void main(){gl_FragColor=vec4(vec3(.7,.85,1.)*(.07+.30*pow(1.-v,2.)),1.);}'}),lo=new THREE.LineSegments(lg,lm);lo.renderOrder=6;S.add(lo);own.push(lg,lm);
 // 本体：黒い箱と、光るレンズ
 const dir=new THREE.Vector3(0,FH/2,z).sub(lens).normalize(),yaw=Math.atan2(-dir.x,-dir.z),body=new THREE.BoxGeometry(1.3,.46,1.1),bm=y=>new THREE.ShaderMaterial({uniforms:U,vertexShader:`varying vec3 n,q;void main(){q=position;n=normalize((modelMatrix*vec4(normal,0.)).xyz);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,fragmentShader:`precision highp float;varying vec3 n,q;void main(){vec3 a=vec3(.65,.23,.55)-abs(q);float e=a.x+a.y+a.z-max(a.x,max(a.y,a.z)),w=fwidth(e);float vent=step(.45,fract(q.x*11.))*step(abs(q.x),.55)*step(abs(q.y),.12)*step(.57,q.z);gl_FragColor=vec4((vec3(.012,.014,.018)*(.7+max(n.y,0.)*1.6+max(n.x,0.)*.6)*(1.-vent*.8)+vec3(.55,.65,.75)*smoothstep(w*1.2+.006,0.,e)*.30)*${y},1.);}`});own.push(body);
 for(const mir of [1,-1]){const mt=bm(mir>0?'1.':'.18');mt.side=THREE.DoubleSide;own.push(mt);const G=new THREE.Group,o=new THREE.Mesh(body,mt);o.position.z=.62;G.add(o);G.position.set(lens.x,lens.y*mir,lens.z);G.scale.y=mir;G.rotation.y=yaw;S.add(G)}
 const gg=new THREE.PlaneGeometry(2.6,2.6),gm=new THREE.ShaderMaterial({...ADD,depthTest:false,vertexShader:'varying vec2 v;void main(){v=uv-.5;vec4 c=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);gl_Position=projectionMatrix*(c+vec4(position.xy,0.,0.));}',fragmentShader:'precision highp float;varying vec2 v;uniform float pulse;void main(){float d=length(v);gl_FragColor=vec4(vec3(.75,.88,1.)*(exp(-d*d*900.)*1.6+exp(-d*13.)*.14*smoothstep(.5,.2,d))*(1.+pulse*.6),1.);}'}),go2=new THREE.Mesh(gg,gm);go2.position.copy(lens);go2.renderOrder=7;S.add(go2);own.push(gg,gm)}
// ---------- 球：縞の前を、上から下へ。床では水に入るように消える ----------
const balls=[];{const g=new THREE.SphereGeometry(R,48,32);own.push(g);for(let i=0;i<BALLS;i++)for(const mir of [1,-1]){const m=new THREE.ShaderMaterial({transparent:true,uniforms:{a:{value:0}},vertexShader:'varying vec3 n,w;void main(){n=normal;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:`precision highp float;varying vec3 n,w;uniform float a;void main(){if(w.y*${mir}.<0.)discard;vec3 N=normalize(n),V=normalize(cameraPosition-w);N.y*=${mir}.;V.y*=${mir}.;float f=1.-max(dot(N,V),0.),d=max(dot(N,normalize(vec3(-.45,.55,.8))),0.),h=pow(max(dot(reflect(-V,N),normalize(vec3(-.45,.6,.75))),0.),60.);vec3 q=reflect(-V,N);float st=smoothstep(.42,.58,abs(fract(q.x*3.5)-.5)*2.)*smoothstep(.1,-.5,q.z);vec3 c=mix(vec3(.00,.10,.13),vec3(.02,.62,.70),d)+vec3(.25,.85,.95)*pow(f,3.)*.8+vec3(.55,.75,.8)*st*.25+vec3(1.2)*h;gl_FragColor=vec4(c*${mir>0?'1.':'.22*exp(w.y*.5)'},a);}`}),o=new THREE.Mesh(g,m);o.scale.y=mir;o.renderOrder=mir>0?4:.5;S.add(o);own.push(m);(balls[i]??=[]).push(o)}}
// ---------- 床：細い升目と、建物からこぼれる光、球が入った時の輪 ----------
{const g=new THREE.PlaneGeometry(44,34),m=new THREE.ShaderMaterial({...ADD,vertexShader:VS,fragmentShader:`precision highp float;varying vec3 p;uniform vec3 ba[${BALLS}];float g(float v,float w){float f=abs(fract(v)-.5);return smoothstep(w,0.,.5-f);}void main(){vec2 w=fwidth(p.xz)*1.2;float l=max(g(p.x,w.x),g(p.z,w.y)),fade=exp(-dot(p.xz-vec2(0.,1.),p.xz-vec2(0.,1.))*.009);vec3 c=vec3(.22,.28,.36)*l*.06*fade;
 for(int i=0;i<${BALLS};i++){float y=ba[i].y,t=(${R.toFixed(2)}-y)/${(R*2).toFixed(2)};if(t>0.&&t<5.){float d=length(p.xz-vec2(ba[i].x,${(BACK+1.25).toFixed(2)}));for(int j=0;j<2;j++){float e=(d-max(0.,t-float(j)*.55)*.75)*16.;c+=vec3(.25,.9,1.)*exp(-e*e)*exp(-t*.9)*.5*step(0.,t-float(j)*.55);}}}
 gl_FragColor=vec4(c,1.);}`}),f=new THREE.Mesh(g,m);f.rotation.x=-Math.PI/2;f.position.z=3;f.renderOrder=1;S.add(f);own.push(g,m)}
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
let w=0,h=0,scale=1,t=0,last=0,raf=0,seen=true,slow=16,count=0,clock=(from/LOOP)%1,sway=[0,0],next=1,idle=0;const ptr={x:.5,y:.5,on:false},ray=new THREE.Vector3,rings=[],drops=[],TOP=FH+R*1.6;
const LIGHT=[[47,107,255],[255,67,192],[255,212,0]];
function resize(){const b=box.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),fit=Math.min(d,Math.sqrt(1.8e6/Math.max(1,b.width*b.height)))*scale;view(Math.max(2,Math.round(b.width*fit)),Math.max(2,Math.round(b.height*fit)));if(canvas.isConnected)draw()}
function view(W,H){if(W===w&&H===h)return;w=W;h=H;r.setSize(w,h,false);main.setSize(w,h);for(const x of [b1,b2])x.setSize(Math.ceil(w/3),Math.ceil(h/3));
 // 紹介の映像（object-fit:cover）と同じ切り取り方
 const a=w/h;cam.aspect=a;cam.fov=2*Math.atan(Math.tan(FOV*Math.PI/360)*Math.min(1,ASPECT/a))*180/Math.PI;U.px.value=Math.max(h,w/ASPECT)*ASPECT/1600}
function aim(){const a=clock*TAU;cam.position.copy(EYE);cam.position.x+=Math.sin(a)*.25+sway[0];cam.position.y+=Math.sin(a+1)*.06+sway[1];cam.lookAt(AIM);cam.updateMatrixWorld();cam.updateProjectionMatrix()}
// 紹介映像：時刻だけで決まる。ずれる → 吸い付く → 縞と球 → 色分けに戻りながら、またずれる
function promo(){
 const c=clock,k=(c-.06)*LOOP,back=soft((c-.90)/.10),spring=c<.06?1:c<.5?Math.exp(-k*2.3)*Math.cos(k*5.2):0;U.mis.value=c>.88?back:spring;U.wob.value=Math.sin(c*TAU*2)*.5*Math.abs(U.mis.value);
 U.show.value=clamp(Math.abs(U.mis.value)*2.2+.0);U.pulse.value=c>.06?Math.exp(-Math.pow((k-1.15)*2.6,2.))*.9:0;rings.length=0;drops.length=0;U.base.value=0;
 if(c>=.40)rings.push({x:-FW,y:0,t:Math.min(9,(c-.40)*LOOP*1.05),k:1});if(c>=.80)rings.push({x:FW,y:FH,t:(c-.80)*LOOP*1.45,k:0});
 for(const [x,at] of [[0,.43],[-4.35,.50],[4.35,.56]]){const q=(c-at)/.30;if(q>0&&q<1.5)drops.push({x,y:TOP-q*(TOP+R*1.1)})}
}
function live(dt){
 for(const o of rings)o.t+=dt;while(rings.length&&rings[0].t>LIFE){U.base.value=rings[0].k;rings.shift()}
 for(const o of drops)o.y-=dt*2.15;while(drops.length&&drops[0].y<-R*9)drops.shift();
 const e=Math.exp(-dt*4);U.mis.value*=e;U.wob.value*=e;U.pulse.value*=Math.exp(-dt*3);U.show.value=clamp(Math.max(U.show.value*Math.exp(-dt*1.6),Math.abs(U.mis.value)*2));
 // しばらく押さない時は、球だけが静かに通る
 idle+=dt;if(idle>4&&!still.matches){idle=0;drop((Math.random()*2-1)*5,TOP)}
}
function drop(x,y){drops.push({x,y});drops.sort((a,b)=>a.y-b.y);if(drops.length>BALLS)drops.shift()}
// 押した所（建物の面の上）
function spot(x,y){ray.set(x*2-1,1-y*2,.5).unproject(cam).sub(cam.position).normalize();const k=(BACK+.3-cam.position.z)/ray.z;return [Math.max(-FW,Math.min(FW,cam.position.x+ray.x*k)),Math.max(.2,Math.min(FH,cam.position.y+ray.y*k))]}
function tap(x,y){const [a,b]=spot(x,y);if(rings.length>=RINGS){U.base.value=rings[0].k;rings.shift()}rings.push({x:a,y:b,t:0,k:next});next=(next+1)%KINDS;U.show.value=1;idle=0;drop(a,Math.max(b,R*2));sky.light=LIGHT}
function step(dt){
 t+=dt;if(!still.matches)clock=(clock+dt/LOOP)%1;
 if(!still.matches){const s=1-Math.exp(-dt*2.5);sway[0]+=((ptr.on?(ptr.x-.5)*1.8:0)-sway[0])*s;sway[1]+=((ptr.on?(.5-ptr.y)*.5:0)-sway[1])*s}
 live(dt);aim();
}
function draw(){
 U.T.value=clock;for(let i=0;i<RINGS;i++){const v=rings[i];U.rg.value[i].set(v?.x??0,v?.y??0,v?v.t:-1,v?.k??0)}
 for(let i=0;i<BALLS;i++){const v=drops[i],on=!!v&&v.y>-R;U.ba.value[i].set(v?.x??0,v?.y??99,on?1:0);for(const [j,o] of balls[i].entries()){o.visible=on;if(on){o.position.set(v.x,v.y*(j?-1:1),BACK+1.25);o.material.uniforms.a.value=soft((TOP-v.y)/.5+.02)}}}
 r.setRenderTarget(main);r.clear();r.render(S,cam);const one=(x,y,dx,dy)=>{blur.uniforms.a.value=x.texture;blur.uniforms.d.value.set(dx,dy);go(blur,y)};one(main,b2,2/1280,0);one(b2,b1,0,2/1280*w/h);go(fin,null);
}
function loop(n){raf=requestAnimationFrame(loop);const ms=n-last,dt=Math.min(ms/1000,.05);last=n;if(dt<=0||!seen)return;step(dt);draw();
 // 遅い機種では、描く細かさを下げてなめらかさを保つ
 if(ms<200&&++count>15){slow=slow*.95+ms*.05;if(slow>25&&count>50&&scale>.45){scale*=.8;count=0;slow=16;resize()}}}
// 動きを減らす設定では動かさず、押した後の絵を1枚だけ見せる
function run(){cancelAnimationFrame(raf);if(document.hidden)return;if(still.matches){step(0);draw();return}last=performance.now();count=0;raf=requestAnimationFrame(loop)}
const press=document.createElement('button');press.type='button';press.className='press';press.setAttribute('aria-label','映像をゆらして、建物に合わせる');press.innerHTML='<span class="hint">押すと、映像がゆがんで、ぴったり戻ります</span>';press.prepend(canvas);const hint=press.lastChild;
// 紹介映像の続きから始める
promo();next=U.base.value=rings.length?rings.at(-1).k:0;next=(next+1)%KINDS;resize();aim();draw();if(broken){r.dispose();throw Error('3Dの準備に失敗しました')}
const FIRST=[.62,.45],hit=(x,y)=>{tap(x,y);if(still.matches){for(let i=0;i<24;i++)live(1/30);draw()}};
box.replaceChildren(press);box.classList.add('deep');hit(...(press0||FIRST));
const at=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
press.addEventListener('pointermove',e=>{[ptr.x,ptr.y]=at(e);ptr.on=true});for(const n of ['pointerleave','pointercancel'])press.addEventListener(n,()=>ptr.on=false);press.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')ptr.on=false});
press.addEventListener('click',e=>{hint.classList.add('done');hit(...(e.detail===0?FIRST:at(e)))});
const sizes=new ResizeObserver(resize),sight=new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting});sizes.observe(box);sight.observe(box);document.addEventListener('visibilitychange',run);still.addEventListener('change',run);run();
const stop=()=>{cancelAnimationFrame(raf);sizes.disconnect();sight.disconnect();document.removeEventListener('visibilitychange',run);still.removeEventListener('change',run);box.classList.remove('deep');for(const x of own)x.dispose();r.dispose()};
if(new URLSearchParams(location.search).has('test'))window.__calib3d={rings,drops,U,go(s){cancelAnimationFrame(raf);for(let i=0;i<s*30;i++)step(1/30);draw()},hit,
 // 紹介の画像と映像の1コマ
 frame(f,W,H){cancelAnimationFrame(raf);sizes.disconnect();view(W,H);clock=f/232;sway=[0,0];aim();promo();draw();return canvas.toDataURL('image/png')}};
return stop;
}
