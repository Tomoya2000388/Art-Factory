// No.P-0003 の「触ってみる」。3Dの洋館へ、集まった動画が次々と流れていく景色。音は出さない
//   紹介映像：動画が検査の光の面を通り、合格は洋館の窓へ入って明かりになり、規格外は黄色くなって落ちる
//   触ってみる：光の面は消え、動画は宙で待つ。押すと、そこから検査の光が広がり、届いた動画が合格と規格外に分かれる
//   start(置き場所, 背景のcanvas, 映像の再生位置, 押した所) 返り値を呼ぶと片付ける。紹介の画像と映像も、この絵を1コマずつ書き出したもの（?test の __inspect3d.frame）
import * as THREE from './vendor/three.r170.module.min.js';
import {parts} from './house3d.js?v=2';
const LOOP=232/30,ASPECT=1600/678,RINGS=5,LIFE=3.4,SPEED=8,BACK=-9,GATE=2.2,HALF=27,N=HALF*2,Z0=15.5,Z1=BACK+.9,TAU=Math.PI*2,EYE=new THREE.Vector3(4.6,4.3,20.5),AIM=new THREE.Vector3(-.9,1.35,-1),FOV=26;
const seedling=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},mix=(a,b,k)=>a+(b-a)*k,clamp=v=>Math.max(0,Math.min(1,v)),soft=v=>{v=clamp(v);return v*v*(3-2*v)};
export async function start(box,sky,from=0,press0=null){
const canvas=document.createElement('canvas'),still=matchMedia('(prefers-reduced-motion:reduce)'),r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}),gl=r.getContext();
if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float')){r.dispose();throw Error('この環境では3Dを描けません')}
let broken=false;r.debug.onShaderError=(g,p,v,f)=>{broken=true;console.warn(g.getProgramInfoLog(p),g.getShaderInfoLog(v),g.getShaderInfoLog(f))};
r.setClearColor(0,1);r.outputColorSpace=THREE.LinearSRGBColorSpace;
const S=new THREE.Scene,cam=new THREE.PerspectiveCamera(FOV,ASPECT,.1,200),own=[],rnd=seedling(31);
// ---------- 建物：窓ごとに明かりの強さを持つ ----------
const geo=parts().map((g,i)=>i===2?g.clone():g),ctr=geo[2].attributes.ctr,wins=[],wi=new Float32Array(ctr.count);own.push(geo[2]);
for(let i=0;i<ctr.count;i++){const x=ctr.getX(i),y=ctr.getY(i);let k=wins.findIndex(w=>Math.abs(w[0]-x)<.12&&Math.abs(w[1]-y)<.12);if(k<0)k=wins.push([x,y])-1;wi[i]=k}
geo[2].setAttribute('wi',new THREE.BufferAttribute(wi,1));const W=wins.length;
const U={T:{value:0},gate:{value:1},lit:{value:new Float32Array(W)},rg:{value:Array.from({length:RINGS},()=>new THREE.Vector4(0,0,0,-1))},px:{value:1}};
const RING=`uniform vec4 rg[${RINGS}];float ring(vec3 s,float k){float a=0.;for(int i=0;i<${RINGS};i++){float t=rg[i].w;if(t>=0.){float d=distance(s,rg[i].xyz)-t*${SPEED.toFixed(1)};a+=exp(-d*d*k)*(1.-smoothstep(${(LIFE-1.2).toFixed(1)},${LIFE.toFixed(1)},t))*smoothstep(0.,.08,t);}}return a;}`;
const wall=part=>new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`${part===2?`attribute float wi;uniform float lit[${W}];`:''}varying vec3 p,n;varying float L,m;void main(){L=${part===2?'lit[int(wi+.5)]':'0.'};n=normal;p=(modelMatrix*vec4(position,1.)).xyz;m=step(p.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
fragmentShader:`precision highp float;varying vec3 p,n;varying float L,m;${RING}void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float front=clamp(N.z,0.,1.),q=min(ring(vec3(p.x,abs(p.y),p.z),2.),1.);
 vec3 c=vec3(.010,.022,.019)*(.5+N.y+front)+vec3(.05,.30,.20)*pow(1.-min(1.,abs(N.z)),2.)*.10+vec3(.03,.13,.09)*${part===1?'.55':'.10'}+vec3(.10,.75,.48)*q*${part===1?'.7':'.16'};
 ${part===2?'c=vec3(.012,.05,.036)+mix(vec3(.10,.95,.52),vec3(.85,1.,.90),clamp(L*.8,0.,1.))*L*1.25+vec3(.1,.7,.45)*q*.35;':''}
 gl_FragColor=vec4(c*mix(1.,.20*exp(-abs(p.y)*.35),m),1.);}`});
const A=new THREE.Group,B=new THREE.Group;A.position.z=B.position.z=BACK;B.scale.y=-1;geo.forEach((g,i)=>{const m=wall(i);own.push(m);A.add(new THREE.Mesh(g,m));B.add(new THREE.Mesh(g,m))});S.add(B,A);
const quad=(mat,w,h)=>{const g=new THREE.PlaneGeometry(w,h),o=new THREE.Mesh(g,mat);own.push(g,mat);o.frustumCulled=false;S.add(o);return o},ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:U},VS='varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}';
// ---------- 床：細い升目と、広がる検査の光 ----------
{const f=quad(new THREE.ShaderMaterial({...ADD,vertexShader:VS,fragmentShader:`precision highp float;varying vec3 p;uniform float gate;${RING}float g(float v,float w){float f=abs(fract(v)-.5);return smoothstep(w,0.,.5-f);}
void main(){vec2 w=fwidth(p.xz)*1.2;float l=max(g(p.x,w.x),g(p.z,w.y)),fade=exp(-dot(p.xz-vec2(0.,-1.),p.xz-vec2(0.,-1.))*.008),q=ring(p,1.6),e=ring(p,60.);float d=abs(p.z-${GATE.toFixed(1)});
 vec3 c=vec3(.05,.30,.20)*l*.07*fade+vec3(.10,.95,.55)*(q*(.05+l*.5)+e*.9)+vec3(.12,1.,.6)*gate*(exp(-d*d*900.)*.55+exp(-d*1.8)*.045)*smoothstep(8.,6.8,abs(p.x));gl_FragColor=vec4(c,1.);}`}),44,34);f.rotation.x=-Math.PI/2;f.position.z=3;f.renderOrder=1}
// ---------- 検査の光の面（紹介映像だけ） ----------
{const g=quad(new THREE.ShaderMaterial({...ADD,vertexShader:VS,fragmentShader:`precision highp float;varying vec3 p;uniform float gate,T;void main(){vec2 q=vec2(abs(p.x)/7.,p.y/5.);float e=min((1.-q.x)*7.,min(p.y,(1.-q.y)*5.)),line=exp(-e*42.)*.8+exp(-e*5.)*.07;float s=abs(p.y-5.*(.5+.5*sin(T*12.5663)));line+=exp(-s*60.)*.42+exp(-s*4.5)*.05;float r=smoothstep(.02,0.,abs(fract(p.y*5.)-.5)-.47)*.0+.008;gl_FragColor=vec4(vec3(.14,1.,.6)*(line+r)*gate,1.);}`}),14,5);g.position.set(0,2.5,GATE);g.renderOrder=3}
// ---------- 動画：1枚ずつ、形も中身も違う ----------
const V=Array.from({length:HALF},(_,i)=>{const bad=i%6===2||i%11===7,k=rnd();const [w,h]=bad?k<.45?[.5,.89]:k<.75?[.8,.8]:[1.6,.5]:[1.17,.66];return {bad,w,h,x:(rnd()*2-1)*5.4,y:.5+rnd()*2.3,ph:(i+rnd()*.7)/HALF,yaw:(rnd()-.5)*.5,seed:rnd(),side:rnd()<.5?-1:1,slot:.2+rnd()*12.6,bob:rnd()}});
{const free=wins.map((w,i)=>i).sort(()=>rnd()-.5);let k=0;for(const v of V)v.win=free[k++%free.length]}
for(let k=0;k<60;k++)for(const a of V)for(const b of V)if(a!==b){const dz=Math.abs(((a.ph-b.ph+.5)%.5+.75)%.5-.25)*24,dx=a.x-b.x,dy=a.y-b.y;if(dz<1.6&&Math.abs(dx)<1.5&&Math.abs(dy)<.85){const s=dy||.1;a.y=Math.max(.5,Math.min(2.9,a.y+Math.sign(s)*.05));a.x=Math.max(-5.6,Math.min(5.6,a.x+Math.sign(dx||1)*.06))}}
const D=Array.from({length:N},(_,i)=>({v:V[i%HALF],half:i<HALF?0:.5,x:0,y:0,z:0,s:1,yaw:0,tilt:0,judge:0,flash:0,a:0,mode:0,t:0,win:0,sx:0,sy:0,sz:0})),order=D.map((_,i)=>i),aP=new Float32Array(N*4),aQ=new Float32Array(N*4),aS=new Float32Array(N*4),attrs=[];
{const g=new THREE.InstancedBufferGeometry,q=new THREE.PlaneGeometry(2,2);g.setIndex(q.index);g.setAttribute('position',q.attributes.position);g.instanceCount=N;for(const [n,a] of [['iP',aP],['iQ',aQ],['iS',aS]]){const t=new THREE.InstancedBufferAttribute(a,4).setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,t);attrs.push(t)}own.push(g,q);
 for(const mir of [-1,1]){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:U,vertexShader:`attribute vec4 iP,iQ,iS;varying vec2 q;flat varying vec2 hs;flat varying vec4 s;flat varying float jg;void main(){hs=iQ.xy*.5*iP.w;q=position.xy*(hs+.34*iP.w);s=iS;jg=floor(iS.x);float c=cos(iQ.w),d=sin(iQ.w);vec3 v=vec3(q.x*c-q.y*d,q.x*d+q.y*c,0.);c=cos(iQ.z);d=sin(iQ.z);v=vec3(v.x*c,v.y,-v.x*d)+iP.xyz;v.y*=${mir.toFixed(1)};gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,
 fragmentShader:`precision highp float;varying vec2 q;flat varying vec2 hs;flat varying vec4 s;flat varying float jg;uniform float T;
float seg(vec2 p,vec2 a,vec2 b){vec2 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));}
// 中身：流れる帯・輪・光の玉・縦の線のどれか
vec3 film(vec2 u,float k,float t){float a=6.2831853*t,v=0.;float n=floor(k*3.99);u*=vec2(1.8,1.);
 if(n<1.){vec2 p=u*1.6;p+=.5*sin(p.yx*2.1+vec2(a,-a)+k*20.);p+=.35*sin(p.yx*3.7+vec2(-a,a));v=.5+.5*sin(p.x*2.2+p.y*3.);v=v*v*.9+pow(1.-abs(v*2.-1.),12.)*.5;}
 else if(n<2.){float r=length(u-vec2(sin(a)*.3,-.1));v=pow(.5+.5*sin(r*26.-a*4.),6.)*exp(-r*.9)*1.3+exp(-r*r*14.)*.8;}
 else if(n<3.){for(int i=0;i<5;i++){float f=float(i);vec2 q=u-vec2(sin(a+f*2.1)*1.3,cos(a*2.+f*1.7)*.55);v+=.018/(.012+dot(q,q));}v=min(v*.6,1.2);}
 else{float c=floor(u.x*7.),e=.25+.7*abs(sin(c*1.7+a)*cos(c*.6-a*2.));v=step(abs(u.y),e)*step(.22,fract(u.x*7.))*(.35+.65*abs(u.y)/e);}
 vec3 c1=mix(vec3(.01,.10,.16),vec3(.01,.14,.07),fract(k*7.)),h=vec3(fract(k*13.)*3.),c2=h.x<1.?mix(vec3(.05,.80,.62),vec3(.05,.45,1.),h.x):h.x<2.?mix(vec3(.05,.45,1.),vec3(.52,.22,1.),h.x-1.):mix(vec3(.75,1.,.45),vec3(.05,.80,.62),h.x-2.);return c1*(.5+.5*u.y*.6+.3)+c2*v*v;}
void main(){vec2 d2=abs(q)-hs;float d=length(max(d2,0.))+min(max(d2.x,d2.y),0.),w=max(fwidth(q.x)+fwidth(q.y),.001),in_=smoothstep(w*.7,-w*.7,d),bad=s.y,fl=s.w>=0.?exp(-fract(s.x)*7.)*step(.5,jg):0.;
 vec3 key=mix(vec3(.16,1.,.58),vec3(1.,.50,.06),bad),f=film(q/hs,fract(s.w*.999+.0005),T);float gray=dot(f,vec3(.3,.6,.1));
 vec3 c=mix(vec3(gray)*vec3(.30,.52,.50)+vec3(.006,.014,.014),mix(f*.95,vec3(1.,.46,.05)*(.16+gray*.55),bad),jg);float edge=smoothstep(w*1.6+.012,0.,abs(d+.006));
 c+=mix(vec3(.20,.34,.31),key*1.05,jg)*edge+key*fl*.38;
 float m=min(hs.x,hs.y)*.42,k=bad>.5?min(seg(q,vec2(-m)*.8,vec2(m)*.8),seg(q,vec2(-m,m)*.8,vec2(m,-m)*.8)):min(seg(q,vec2(-m,-m*.05),vec2(-m*.25,-m*.75)),seg(q,vec2(-m*.25,-m*.75),vec2(m*1.05,m*.75)));
 float mk=smoothstep(m*.13+w,m*.13,k)*jg;c=mix(c,vec3(1.35),mk);
 float glow=exp(-max(d,0.)*9./max(hs.y*2.,.3))*(1.-in_)*jg*(.06+fl*.2)*smoothstep(.34,.1,d);
 float al=in_*.96*s.z;gl_FragColor=vec4((c*in_*s.z+key*glow*s.z)*${mir<0?'.16':'1.'},al*${mir<0?'.0':'1.'});}`,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}),o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=mir<0?0.5:4;S.add(o);own.push(m)}}
// ---------- 宙に浮く小さな粒 ----------
{const p=[],d=[];for(let i=0;i<130;i++){p.push((rnd()-.5)*26,.3+rnd()**1.5*6.5,-10+rnd()*28);d.push(2+rnd()*4,rnd(),.1+rnd()*.3)}const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('d',new THREE.Float32BufferAttribute(d,3));
 const m=new THREE.ShaderMaterial({...ADD,vertexShader:'attribute vec3 d;uniform float T,px;varying float b;void main(){float a=6.2831853*(T+d.y);gl_Position=projectionMatrix*viewMatrix*vec4(position+vec3(cos(a),sin(a),sin(a+1.))*d.z,1.);gl_PointSize=d.x*px;b=.10+.16*sin(a*2.)*sin(a*2.);}',fragmentShader:'varying float b;void main(){gl_FragColor=vec4(vec3(.45,1.,.75)*b*smoothstep(1.,0.,length(gl_PointCoord-.5)*2.),1.);}'}),o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=2;S.add(o);own.push(g,m)}
// ---------- 仕上げ：光のにじみは、ごく弱く ----------
const rt=(depth=false)=>{const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:depth,samples:depth?4:0});own.push(t);return t},main=rt(true),b1=rt(),b2=rt(),full=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),QS=new THREE.Scene,qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);full.frustumCulled=false;QS.add(full);own.push(full.geometry);
const pass=(fs,uniforms)=>{const m=new THREE.ShaderMaterial({depthTest:false,uniforms,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;varying vec2 v;'+fs});own.push(m);return m},go=(m,t)=>{full.material=m;r.setRenderTarget(t);r.render(QS,qc)};
const blur=pass('uniform sampler2D a;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/32.);s+=min(texture2D(a,v+d*float(i)).rgb,4.)*k;w+=k;}gl_FragColor=vec4(s/w,1.);}',{a:{value:null},d:{value:new THREE.Vector2}});
const fin=pass(`uniform sampler2D a,b;uniform float T;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec3 s=texture2D(a,v).rgb+texture2D(b,v).rgb*.22;s*=1.-.55*smoothstep(.45,1.15,length((v-.5)*vec2(1.25,1.1)));s=s*(2.51*s+.03)/(s*(2.43*s+.59)+.14);s=pow(clamp(s,0.,1.),vec3(1./2.2));s=mix(vec3(dot(s,vec3(.3,.6,.1))),s,1.1);s+=(h2(v*vec2(917.,533.)+fract(T*17.))-.5)*.014;gl_FragColor=vec4(s,1.);}`,{a:{value:main.texture},b:{value:b1.texture},T:U.T});

// ---------- 動き ----------
let w=0,h=0,scale=1,t=0,last=0,raf=0,seen=true,slow=16,count=0,clock=from/LOOP,sway=[0,0];const rings=[],ptr={x:.5,y:.5,on:false},ray=new THREE.Vector3,lit=U.lit.value;
const UG=(Z0-GATE)/(Z0-Z1),LAND=.93; // 光の面を通る所と、窓に着く所（流れの中の割合）
const path=(v,z)=>v.x-6.2*Math.pow(clamp((z-GATE)/(Z0-GATE)),1.5); // 手前の左から、弧を描いて入ってくる
// 合格：窓へ向かって小さくなる。k は 0→1
function fly(o,k,x,y,z,win){const e=soft(k),[wx,wy]=wins[win];o.x=mix(x,wx,e);o.y=mix(y,wy,e)+Math.sin(Math.PI*k)*.35;o.z=mix(z,Z1-.25,k);o.s=mix(1,.42,e);o.yaw=o.v.yaw*(1-e);o.tilt=0}
// 規格外：傾きながら横へ落ちる
function drop(o,k,x,y,z){o.x=x+o.v.side*k*1.5;o.y=mix(y,-.1,k*k);o.z=z-k*.8;o.s=1;o.yaw=o.v.yaw+k*.5*o.v.side;o.tilt=-o.v.side*k*.95}
function promo(){ // 紹介映像：時刻だけで決まる。映像2回分で1周し、同じ動画が半周ずれて2枚あるので、つなぎ目がない
 lit.fill(0);
 for(const o of D){const v=o.v,u=(clock/2+v.ph+o.half)%1,z=mix(Z0,Z1,u),y=v.y+Math.sin(TAU*(clock+v.bob))*.05;o.a=soft(u/.07);o.flash=0;
  if(u<UG){Object.assign(o,{x:path(v,z),y,z,s:1,yaw:v.yaw,tilt:0,judge:0})}
  else{const k=(u-UG)/(LAND-UG);o.judge=1;o.flash=(u-UG)*LOOP*2;if(v.bad){drop(o,clamp((k-.12)*1.15),v.x,y,GATE-(k*2.2));o.a=1-soft((k-.55)/.3)}else{fly(o,clamp(k),v.x,y,GATE,v.win);o.a=1-soft((k-.93)/.07)}}
  if(!v.bad){const q=(u-LAND+1)%1;lit[v.win]=Math.max(lit[v.win],soft(q/.012)*Math.exp(-q*3.4)*(1-soft((q-.86)/.14)))}}
}
// 触ってみる：0＝待つ 1＝光が届いた 2＝窓へ／落ちる 3＝次が来るまで休む
let nextWin=0;const freeWin=()=>{let best=0,low=9;for(let i=0;i<W;i++){const k=(i*17+nextWin)%W;if(lit[k]<low-.05){low=lit[k];best=k}}nextWin++;lit[best]=Math.max(lit[best],.06);return best};
function live(dt){
 for(let i=0;i<W;i++)lit[i]*=Math.exp(-dt*.06);
 for(const [i,o] of D.entries()){const v=o.v;o.t+=dt;
  if(o.mode===3){o.a=0;if(o.t>0){o.mode=0;o.judge=0;o.x=path(v,Z0)-1.5;o.y=v.y;o.z=17;o.s=1;o.yaw=v.yaw;o.tilt=0;o.bobT=Math.random()*9}continue}
  if(o.mode===0){const e=1-Math.exp(-dt*.75),z=(v.slot+(o.half?6.4:0))%12.8+.2;o.a=Math.min(1,o.a+dt*1.2);o.x=mix(o.x,path(v,z)*.8+(o.half?1.2:-.4),e);o.y=mix(o.y,v.y+Math.sin(t*.8+v.bob*9+i)*.09,e*1.6);o.z=mix(o.z,z,e);o.yaw=mix(o.yaw,v.yaw,e);o.tilt=mix(o.tilt,0,e);o.s=mix(o.s,1,e);
   if(o.a>.5)for(const q of rings)if(q.t<LIFE-1&&Math.hypot(o.x-q.x,o.y-q.y,o.z-q.z)<q.t*SPEED){o.mode=1;o.t=0;o.judge=1;o.flash=0;break}}
  else if(o.mode===1){o.flash=o.t;if(o.t>.55+v.seed*.35){o.mode=2;o.t=0;o.flash0=o.flash;[o.sx,o.sy,o.sz]=[o.x,o.y,o.z];if(!v.bad)o.win=freeWin()}}
  else if(o.mode===2){o.flash=o.flash0+o.t;const k=clamp(o.t/(v.bad?1.5:1.1+o.sz*.07));if(v.bad){drop(o,k,o.sx,o.sy,o.sz);o.a=1-soft((k-.5)/.5)}else{fly(o,k,o.sx,o.sy,o.sz,o.win);o.a=1-soft((k-.9)/.1);if(k>=1)lit[o.win]=1}if(k>=1){o.mode=3;o.t=-(1.2+Math.random()*3)}}}
}
function upload(){const dx=cam.position.x,dy=cam.position.y,dz=cam.position.z;for(const o of D)o.far=(o.x-dx)**2+(o.y-dy)**2+(o.z-dz)**2;order.sort((a,b)=>D[b].far-D[a].far);order.forEach((k,i)=>{const o=D[k],v=o.v;aP.set([o.x,o.y,o.z,o.s],i*4);aQ.set([v.w,v.h,o.yaw,o.tilt],i*4);aS.set([o.judge+Math.min(.999,Math.max(0,o.flash)*.5)*o.judge,v.bad&&o.judge?1:0,o.a,v.seed],i*4)});for(const a of attrs)a.needsUpdate=true}
function resize(){const b=box.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),fit=Math.min(d,Math.sqrt(1.8e6/Math.max(1,b.width*b.height)))*scale;view(Math.max(2,Math.round(b.width*fit)),Math.max(2,Math.round(b.height*fit)));if(canvas.isConnected)draw()}
function view(W,H){if(W===w&&H===h)return;w=W;h=H;r.setSize(w,h,false);main.setSize(w,h);for(const x of [b1,b2])x.setSize(Math.ceil(w/3),Math.ceil(h/3));
 // 紹介の映像（object-fit:cover）と同じ切り取り方
 const a=w/h;cam.aspect=a;cam.fov=2*Math.atan(Math.tan(FOV*Math.PI/360)*Math.min(1,ASPECT/a))*180/Math.PI;U.px.value=Math.max(h,w/ASPECT)*ASPECT/1600}
function aim(){const a=clock*TAU;cam.position.copy(EYE);cam.position.x+=Math.sin(a)*.22+sway[0];cam.position.y+=Math.sin(a+1)*.05+sway[1];cam.lookAt(AIM);cam.updateMatrixWorld();cam.updateProjectionMatrix()}
// 押した所：動画があればその場所、なければ床、空や建物なら建物の手前
function spot(x,y){ray.set(x*2-1,1-y*2,.5).unproject(cam).sub(cam.position).normalize();let hit=null,near=1e9;for(const o of D){if(o.mode!==0||o.a<.5)continue;const k=(o.z-cam.position.z)/ray.z;if(k<=0||k>near)continue;const px=cam.position.x+ray.x*k,py=cam.position.y+ray.y*k;if(Math.abs(px-o.x)<o.v.w/2&&Math.abs(py-o.y)<o.v.h/2){near=k;hit=[px,py,o.z]}}if(hit)return hit;
 const k=ray.y<0?-cam.position.y/ray.y:1e9,z=cam.position.z+ray.z*k;if(z>BACK+1)return [cam.position.x+ray.x*k,0,z];const q=(BACK+1-cam.position.z)/ray.z;return [Math.max(-8,Math.min(8,cam.position.x+ray.x*q)),Math.max(0,Math.min(5,cam.position.y+ray.y*q)),BACK+1]}
function wave(x,y,z){rings.push({x,y,z,t:0});if(rings.length>RINGS)rings.shift();sky.light=LIGHT}
const LIGHT=[[43,255,154],[233,255,244],[255,176,32]];
function step(dt){
 t+=dt;if(!still.matches)clock=(clock+dt/LOOP)%2;for(const v of rings)v.t+=dt;while(rings.length&&rings[0].t>LIFE)rings.shift();
 if(!still.matches){const s=1-Math.exp(-dt*2.5);sway[0]+=((ptr.on?(ptr.x-.5)*1.8:0)-sway[0])*s;sway[1]+=((ptr.on?(.5-ptr.y)*.5:0)-sway[1])*s}
 U.gate.value=still.matches?0:Math.max(0,U.gate.value-dt/.9);live(dt);aim();
}
function draw(){
 U.T.value=clock;for(let i=0;i<RINGS;i++){const v=rings[i];U.rg.value[i].set(v?.x??0,v?.y??0,v?.z??0,v?v.t:-1)}upload();
 r.setRenderTarget(main);r.clear();r.render(S,cam);const one=(x,y,dx,dy)=>{blur.uniforms.a.value=x.texture;blur.uniforms.d.value.set(dx,dy);go(blur,y)};one(main,b2,2/1280,0);one(b2,b1,0,2/1280*w/h);go(fin,null);
}
function loop(n){raf=requestAnimationFrame(loop);const ms=n-last,dt=Math.min(ms/1000,.05);last=n;if(dt<=0||!seen)return;step(dt);draw();
 // 遅い機種では、描く細かさを下げてなめらかさを保つ
 if(ms<200&&++count>15){slow=slow*.95+ms*.05;if(slow>25&&count>50&&scale>.45){scale*=.8;count=0;slow=16;resize()}}}
// 動きを減らす設定では動かさず、押した後の絵を1枚だけ見せる
function run(){cancelAnimationFrame(raf);if(document.hidden)return;if(still.matches){step(0);draw();return}last=performance.now();count=0;raf=requestAnimationFrame(loop)}
// 紹介映像の続きから始める。検査がまだの動画はそのまま待ち、済んだ動画は窓へ入る・落ちる
function begin(){promo();for(const o of D){const v=o.v,u=(clock/2+v.ph+o.half)%1,k=(u-UG)/(LAND-UG);o.win=v.win;if(u<UG){o.mode=0;o.t=0}else if(k<.9){o.mode=2;o.t=k*.6;o.flash0=1;[o.sx,o.sy,o.sz]=[v.x,v.y,GATE];if(o.t>=1.5)o.mode=3}else{o.mode=3;o.t=-Math.random()*3}}}
const press=document.createElement('button');press.type='button';press.className='press';press.setAttribute('aria-label','検査の光を広げる');press.innerHTML='<span class="hint">押すと、そこから検査の光が広がります</span>';press.prepend(canvas);const hint=press.lastChild;
begin();resize();step(1/60);draw();if(broken){r.dispose();throw Error('3Dの準備に失敗しました')}
const FIRST=[.45,.72],hit=(x,y)=>{wave(...spot(x,y));if(still.matches){for(let i=0;i<70;i++){for(const v of rings)v.t+=1/30;live(1/30)}draw()}};
box.replaceChildren(press);box.classList.add('deep');hit(...(press0||FIRST));
const at=e=>{const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
press.addEventListener('pointermove',e=>{[ptr.x,ptr.y]=at(e);ptr.on=true});for(const n of ['pointerleave','pointercancel'])press.addEventListener(n,()=>ptr.on=false);press.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')ptr.on=false});
press.addEventListener('click',e=>{hint.classList.add('done');hit(...(e.detail===0?FIRST:at(e)))});
const sizes=new ResizeObserver(resize),sight=new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting});sizes.observe(box);sight.observe(box);document.addEventListener('visibilitychange',run);still.addEventListener('change',run);run();
const stop=()=>{cancelAnimationFrame(raf);sizes.disconnect();sight.disconnect();document.removeEventListener('visibilitychange',run);still.removeEventListener('change',run);box.classList.remove('deep');for(const x of own)x.dispose();r.dispose()};
if(new URLSearchParams(location.search).has('test'))window.__inspect3d={D,rings,lit,wins,get size(){return [w,h,scale]},go(s,q=[]){cancelAnimationFrame(raf);for(let i=0;i<s*30;i++){step(1/30)}draw()},hit,
 // 紹介の画像と映像の1コマ
 frame(f,W,H){cancelAnimationFrame(raf);sizes.disconnect();view(W,H);clock=f/232;sway=[0,0];rings.length=0;U.gate.value=1;aim();promo();draw();return canvas.toDataURL('image/png')}};
return stop;
}
