// 背景の粒。今並んでいる作品の絵から色をもらい、画面全体をゆっくり流れる。主役は作品なので、毎秒30コマまでに抑え、スクロール中は止める。
import {context,program,texture} from '../entrance/gl.js';
const NOISE=`uniform float uT;
float psi(vec2 p){return sin(p.x*1.9+uT*.13+1.4*sin(p.y*1.1-uT*.09))+.55*sin(p.y*3.1+uT*.17+1.2*sin(p.x*2.3+uT*.07))+.3*sin((p.x+p.y)*4.7-uT*.21);}
vec2 flow(vec2 p){float e=.02,a=psi(p);return vec2(psi(p+vec2(0,e))-a,a-psi(p+vec2(e,0)))/e*.3;}`;
const DOT=NOISE+`uniform vec2 uV;uniform vec4 uR;uniform float uU,uL,uP,uS,uG;uniform sampler2D uA;out vec3 vc;
float h1(float n){return fract(sin(n)*43758.5453);}
void main(){float id=float(gl_VertexID),life=5.+5.*h1(id*1.31+uS),tt=uT/life+h1(id*2.17+uS),k=floor(tt),a=fract(tt);
 vec2 u=vec2(h1(id*3.7+k*1.9+uS),h1(id*5.3+k*2.7+uS*1.7));vec2 q=(u-.5)*2.;float d=pow(pow(abs(q.x),3.)+pow(abs(q.y),3.),1./3.);
 vec3 c=textureLod(uA,u,2.).rgb;c=min(c*uG,vec3(1));float l=max(c.r,max(c.g,c.b));
 vec2 p=uR.xy+vec2(q.x,-q.y)*.5*uR.z*vec2(1,.5625);float go=a*uU*.95;
 for(int i=0;i<6;i++){vec2 f=flow(p/uU*1.6);p+=f*go/6.*(.6+.8*h1(id*7.1));}
 vec2 s=p/uV;float show=smoothstep(.12,.4,l);
 float fade=smoothstep(0.,.18,a)*(1.-smoothstep(.55,1.,a));vc=c/max(l,.2)*fade*show*uL*(.35+.65*l);
 gl_Position=show*fade<.01?vec4(3,3,0,1):vec4(s*vec2(2,-2)+vec2(-1,1),0,1);gl_PointSize=uP*(.7+1.5*pow(h1(id*9.7),6.));}`;
const DOTF='in vec3 vc;out vec4 o;void main(){vec2 p=gl_PointCoord-.5;float a=smoothstep(.5,.1,length(p));o=vec4(vc*a*.55,1);}';
const FADE='uniform sampler2D uA;uniform float uK;in vec2 uv;out vec4 o;void main(){vec3 c=texture(uA,uv).rgb;o=vec4(max(c*uK-.0012,0.),1);}';
const COMP='uniform sampler2D uA;in vec2 uv;out vec4 o;void main(){vec3 c=texture(uA,uv).rgb;o=vec4(1.-exp(-c*1.9),1);}';
const FV='out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mini=document.createElement('canvas');mini.width=32;mini.height=18;const mc=mini.getContext('2d',{willReadFrequently:true});
const gain=im=>{mc.drawImage(im,0,0,32,18);const d=mc.getImageData(0,0,32,18).data;let l=0;for(let i=0;i<d.length;i+=4)l+=Math.max(d[i],d[i+1],d[i+2])/255;l/=576;return clamp(.24/Math.max(l,.02),.82,2.1)};
export function flow(canvas,{still,phone,root}){
 const gl=context(canvas,{alpha:false}),P={dot:program(gl,DOT,DOTF),fade:program(gl,FV,FADE),comp:program(gl,FV,COMP)};gl.bindVertexArray(gl.createVertexArray());
 if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw Error('この端末では背景の粒を描けません');
 let W=1,H=1,buf=[],src=[],time=100+Math.random()*400,then=0,raf=0,scale=1,slow=33,hold=0,count=0,run=0,want='';
 const uni=(p,n,...v)=>{const l=p.u[n];if(l)gl['uniform'+v.length+'f'](l,...v)},tex=(p,t)=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.u.uA,0)};
 function resize(){
  W=innerWidth;H=innerHeight;const s=Math.min(devicePixelRatio||1,1.25,Math.sqrt((phone?3.5e5:8e5)/(W*H)))*scale,w=Math.max(2,Math.round(W*s)),h=Math.max(2,Math.round(H*s));if(canvas.width===w&&canvas.height===h)return;
  canvas.width=w;canvas.height=h;for(const b of buf){gl.deleteTexture(b.t);gl.deleteFramebuffer(b.f)}
  buf=[0,1].map(()=>{const t=gl.createTexture(),f=gl.createFramebuffer(),bw=Math.ceil(w/1.5),bh=Math.ceil(h/1.5);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,bw,bh);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
   gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);return {t,f,w:bw,h:bh}});
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);frame(0);
 }
 // 色のもとになる絵を、画面全体に散らして置く
 function show(nos){
  want=nos.join();const key=want;for(const s of src)s.to=0;const cols=W>H?3:2,rows=W>H?3:4,n=cols*rows;if(!nos.length)return;
  const uniq=[...new Set(nos)].slice(0,phone?4:9);
  uniq.forEach(async(no,j)=>{const im=new Image;im.src=`${root}media/thumbs/${no}.webp?v=2`;try{await im.decode()}catch{return}if(want!==key)return;const t=texture(gl,im,{mip:true}),g=gain(im);
   for(let i=j;i<n;i+=uniq.length){const c=i%cols,r=Math.floor(i/cols);src.push({t,g,own:i===j,x:(c+.5)/cols,y:(r+.5)/rows,s:1.35/cols,a:0,to:1,id:i+j*.37})}wake()});
 }
 function frame(dt){
  time+=dt;for(const s of src)s.a+=(s.to-s.a)*(1-Math.exp(-dt*1.6));
  const gone=src.filter(s=>!s.to&&s.a<.01);if(gone.length){src=src.filter(s=>!gone.includes(s));for(const t of new Set(gone.map(s=>s.t)))if(!src.some(s=>s.t===t))gl.deleteTexture(t)}
  const [a,b]=buf;gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);let p=P.fade;gl.useProgram(p.p);tex(p,a.t);uni(p,'uK',Math.exp(-dt*1.4));gl.drawArrays(gl.TRIANGLES,0,3);
  p=P.dot;gl.useProgram(p.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);uni(p,'uT',time);uni(p,'uV',W,H);const U=Math.max(W>H?W/3:W*.8,260);uni(p,'uU',U);uni(p,'uP',Math.max(1,1.3*canvas.width/W));
  for(const s of src){uni(p,'uR',s.x*W,s.y*H,Math.max(s.s*W,s.s*H*.9),0);uni(p,'uL',s.a);uni(p,'uG',s.g);uni(p,'uS',s.id*.37);tex(p,s.t);gl.drawArrays(gl.POINTS,0,phone?1100:2400)}
  gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);p=P.comp;gl.useProgram(p.p);tex(p,b.t);gl.drawArrays(gl.TRIANGLES,0,3);buf.reverse();
 }
 function loop(now){raf=requestAnimationFrame(loop);const ms=now-then;if(ms<30||now<hold)return;then=now;frame(Math.min(ms/1000,.05));
  if(++count>40){slow=slow*.95+ms*.05;if(slow>45&&scale>.45&&count>90){scale*=.75;count=0;slow=33;resize()}}if(still&&++run>150){cancelAnimationFrame(raf);raf=0}}
 function wake(){run=0;if(!raf&&!document.hidden){then=performance.now();raf=requestAnimationFrame(loop)}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else wake()});
 canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(raf);raf=1;canvas.style.display='none'});
 resize();wake();return {show,rest(){hold=performance.now()+180;count=0;slow=33},resize,frame,stop(){cancelAnimationFrame(raf);raf=1},err:()=>gl.getError()};
}
