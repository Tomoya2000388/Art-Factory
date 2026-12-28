// 立体を並べて描く小さな3D描画部品（glkit.jsの上で動く）。光・影・映り込み・質感・奥行きマップに対応する。
const V=`layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aCol;
layout(location=3) in vec4 r0;layout(location=4) in vec4 r1;layout(location=5) in vec4 r2;layout(location=6) in vec4 iCol;layout(location=7) in vec4 iExt;
uniform mat4 vp,shadowVP;out vec3 P,N;out vec4 C,E;out vec4 S;
void main(){vec4 p=vec4(aPos,1);P=vec3(dot(r0,p),dot(r1,p),dot(r2,p));
vec3 a=r0.xyz,b=r1.xyz,c=r2.xyz;vec3 n=vec3(dot(cross(b,c),aNor),dot(cross(c,a),aNor),dot(cross(a,b),aNor));N=n*(dot(a,cross(b,c))<0.?-1.:1.);
C=vec4(iCol.rgb*aCol.rgb,iCol.a);E=vec4(iExt.x*aCol.a,iExt.yzw);S=shadowVP*vec4(P,1);gl_Position=vp*vec4(P,1);}`;
export const ENV=`vec3 env(vec3 d,float r){float s=mix(.04,.45,r);vec3 c=mix(vec3(.035,.04,.055),vec3(.32,.36,.44),smoothstep(-.35,.95,d.y));
c+=vec3(1.9)*smoothstep(.55-s,.55+s,d.y)*smoothstep(.5+s,.5-s,abs(d.x-.25));
c+=vec3(1.25,1.15,1.05)*smoothstep(.62-s,.62+s,d.x)*smoothstep(.55+s,.55-s,abs(d.y-.12));
c+=vec3(.55,.75,1.1)*smoothstep(.72-s,.72+s,-d.x)*smoothstep(.35+s,.35-s,abs(d.y+.05));return c;}`;
const F=`in vec3 P,N;in vec4 C,E,S;out vec4 o;uniform vec3 eye,light;uniform int finish,mode;uniform float shade,rough,bright;uniform vec2 range;uniform sampler2DShadow shadowMap;
${ENV}
float shadow(vec3 n){vec3 s=S.xyz/S.w*.5+.5;if(shade<=0.||s.z>1.||any(lessThan(s.xy,vec2(0)))||any(greaterThan(s.xy,vec2(1))))return 1.;float b=.0012+.004*(1.-max(0.,dot(n,light))),k=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)k+=texture(shadowMap,vec3(s.xy+vec2(x,y)*1.3/2048.,s.z-b));return mix(1.,k/9.,shade);}
void main(){vec3 v=normalize(eye-P),n=normalize(N);if(dot(n,v)<0.)n=-n;float nv=max(0.,dot(n,v)),a=E.x;
if(mode==1){float d=clamp((range.y-distance(eye,P))/(range.y-range.x),0.,1.);o=vec4(vec3(d),1);return;}
vec3 base=C.rgb*C.rgb,c;float sh=shadow(n),dl=max(0.,dot(n,light))*sh,hemi=.5+.5*n.y;vec3 r=reflect(-v,n),e=env(r,rough);float fr=pow(1.-nv,5.);vec3 h=normalize(light+v);
if(finish==1){c=base*(dl*1.5+mix(.12,.42,hemi))+e*(.05+.75*fr)+pow(max(0.,dot(n,h)),mix(260.,18.,rough))*sh*1.1;}
else if(finish==2){vec3 f=base+(1.-base)*fr;c=e*f*1.35*(.45+.55*sh)+f*pow(max(0.,dot(n,h)),mix(300.,14.,rough))*sh*2.+base*.05;}
else if(finish==3){float f=.06+.94*pow(1.-nv,3.);c=base*(.18+.5*pow(1.-nv,1.5))+e*f+pow(max(0.,dot(n,h)),180.)*1.6;a*=clamp(.16+f+max(0.,dot(c,vec3(.33))-.4),0.,1.);c*=E.x;}
else if(finish==4){c=base*(.12+1.7*pow(1.-nv,1.7));}
else if(finish==5){vec3 ir=.5+.5*cos(6.283*(vec3(0,.33,.67)+nv*1.3+.15*n.y));c=mix(base,ir*ir,.55)*(dl*1.1+mix(.2,.5,hemi))+e*(.12+.8*fr)+pow(max(0.,dot(n,h)),90.)*sh;}
else if(finish==6){c=base;}
else if(finish==7){float f=pow(1.-nv,2.2);c=base*(.25+.9*dl+1.5*f)+e*(.03+.35*fr)+pow(max(0.,dot(n,h)),70.)*sh*.9;a*=clamp(.13+.8*f+.25*max(0.,dot(c,vec3(.33))-.55),0.,1.);}
else c=base*(dl*1.65+mix(.1,.42,hemi));
c+=base*C.a*2.2;c*=bright;c=finish==6?c:c*(1.+c*.12)/(1.+c*.42);c=sqrt(clamp(c,0.,1.));
o=finish==3?vec4(min(c*max(a,E.x*.0)+0.,vec3(a)),a):vec4(c*a,a);}`;
export const FINISHES={0:'マット',1:'つや',2:'金属',3:'ガラス',4:'ネオン',5:'真珠',6:'平塗り',7:'ゼリー'};
export function createStage(kit){
 const {gl}=kit,main=kit.program(F,V),depthOnly=kit.program('void main(){}',V.replace('gl_Position=vp*vec4(P,1);','gl_Position=S;')),copy=kit.program('in vec2 uv;out vec4 o;uniform sampler2D t;void main(){o=texture(t,uv);}');
 let W=0,H=0,ms=null,color=null,depth=null,flat=null,samples=Math.min(4,gl.getParameter(gl.MAX_SAMPLES));
 const shadowTex=gl.createTexture(),shadowF=gl.createFramebuffer();
 gl.bindTexture(gl.TEXTURE_2D,shadowTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,2048,2048,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 gl.bindFramebuffer(gl.FRAMEBUFFER,shadowF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadowTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 function resize(w,h){
  if(w===W&&h===H)return;W=w;H=h;if(ms){gl.deleteFramebuffer(ms);gl.deleteRenderbuffer(color);gl.deleteRenderbuffer(depth);flat.free()}
  ms=gl.createFramebuffer();color=gl.createRenderbuffer();depth=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,ms);
  gl.bindRenderbuffer(gl.RENDERBUFFER,color);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);flat=kit.target(w,h);
 }
 // 形。{pos,nor,col?(rgb+不透明度),idx}。updateで毎コマ書きかえられる
 function mesh(data){
  const vao=gl.createVertexArray(),bufs=[0,1,2,3,4].map(()=>gl.createBuffer()),m={vao,count:0,instances:1,
   update({pos,nor,col,idx}){
    gl.bindVertexArray(vao);[[pos,3],[nor,3],[col,4]].forEach(([a,n],i)=>{if(a){gl.bindBuffer(gl.ARRAY_BUFFER,bufs[i]);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)}});
    m.hasColor=m.hasColor||!!col;if(idx){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bufs[3]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.DYNAMIC_DRAW);m.count=idx.length;m.type=idx instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT}gl.bindVertexArray(null);return m},
   // 1個あたり20個の数：行列の3行（12）＋色rgbと発光（4）＋不透明度と予備（4）
   place(array,count=array.length/20){gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,bufs[4]);gl.bufferData(gl.ARRAY_BUFFER,array.subarray(0,count*20),gl.DYNAMIC_DRAW);for(let i=0;i<5;i++){gl.enableVertexAttribArray(3+i);gl.vertexAttribPointer(3+i,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(3+i,1)}gl.bindVertexArray(null);m.instances=count;return m},
   free(){gl.deleteVertexArray(vao);for(const b of bufs)gl.deleteBuffer(b)}};
  return m.update(data);
 }
 const paint=m=>{if(!m.count||!m.instances)return;gl.bindVertexArray(m.vao);if(!m.hasColor)gl.vertexAttrib4f(2,1,1,1,1);gl.drawElementsInstanced(gl.TRIANGLES,m.count,m.type,0,m.instances)};
 function render(items,{view,finish=1,lightYaw=35,lightPitch=45,shadow=.7,rough=.25,bright=1,radius=8,depthMap=false,toCanvas=true}){
  const y=(lightYaw*Math.PI)/180+Math.atan2(view.back[0],view.back[2])*0,p=(lightPitch*Math.PI)/180,L=[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)];
  const R=[Math.cos(y),0,-Math.sin(y)],U=[L[1]*R[2]-L[2]*R[1],L[2]*R[0]-L[0]*R[2],L[0]*R[1]-L[1]*R[0]],k=1/radius,q=-.5/radius;
  const shadowVP=new Float32Array([R[0]*k,U[0]*k,L[0]*q,0,R[1]*k,U[1]*k,L[1]*q,0,R[2]*k,U[2]*k,L[2]*q,0,0,0,0,1]);
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.CULL_FACE);
  const shaded=shadow>0&&![4,6].includes(finish)&&!depthMap;
  if(shaded){gl.bindFramebuffer(gl.FRAMEBUFFER,shadowF);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);depthOnly.use({shadowVP});for(const m of items)if(![3,7].includes(m.finish??finish))paint(m)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const clear=f=>f===3||f===7,kind=m=>m.finish??finish;
  if(!depthMap){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
  // 不透明なものを先に、透けるものは裏面→表面の順に後から描く。meshごとにfinishを指定できる
  let now=null;const use=f=>{if(f===now)return;now=f;main.use({vp:view.vp,shadowVP,eye:view.eye,light:L,finish:f,mode:depthMap?1:0,shade:shaded&&![4,6].includes(f)?shadow:0,rough,bright,range:[Math.max(.1,view.dist-radius),view.dist+radius],shadowMap:shadowTex})};
  for(const m of items)if(depthMap||!clear(kind(m))){use(kind(m));paint(m)}
  if(!depthMap){gl.depthMask(false);gl.enable(gl.CULL_FACE);for(const side of [gl.FRONT,gl.BACK]){gl.cullFace(side);for(const m of items)if(clear(kind(m))){use(kind(m));paint(m)}}gl.disable(gl.CULL_FACE)}
  gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,flat.fbo);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  if(toCanvas)kit.pass(copy,{t:flat});return flat;
 }
 return {resize,mesh,render,get result(){return flat}};
}
// ---------- 形 ----------
const pack=(p,n,i)=>({pos:new Float32Array(p),nor:new Float32Array(n),idx:p.length/3>65535?new Uint32Array(i):new Uint16Array(i)});
// 断面の多角形を厚みzで押し出す（bevelで角を落とす）
export function prism(poly,depth=1,bevel=0){
 const p=[],n=[],idx=[],N=poly.length,face=(pts,nor)=>{const b=p.length/3;for(const v of pts){p.push(...v);n.push(...nor)}for(let i=1;i<pts.length-1;i++)idx.push(b,b+i,b+i+1)};
 const cx=poly.reduce((s,v)=>s+v[0],0)/N,cy=poly.reduce((s,v)=>s+v[1],0)/N,inn=poly.map(([x,y])=>{const d=Math.hypot(x-cx,y-cy)||1,k=Math.max(0,1-bevel*1.3/d);return [cx+(x-cx)*k,cy+(y-cy)*k]}),z=depth/2,zz=z-Math.min(bevel,z*.9);
 face(inn.map(v=>[...v,z]),[0,0,1]);face([...inn].reverse().map(v=>[...v,-z]),[0,0,-1]);
 for(let i=0;i<N;i++){const a=poly[i],b=poly[(i+1)%N],c=inn[i],d=inn[(i+1)%N],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l;
  face([[...a,-zz],[...b,-zz],[...b,zz],[...a,zz]],[nx,ny,0]);
  if(bevel){const s=Math.SQRT1_2;face([[...a,zz],[...b,zz],[...d,z],[...c,z]],[nx*s,ny*s,s]);face([[...b,-zz],[...a,-zz],[...c,-z],[...d,-z]],[nx*s,ny*s,-s])}}
 return pack(p,n,idx);
}
export const box=(w=1,h=1,d=1,bevel=0)=>prism([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],d,bevel);
export function sphere(r=1,a=32,b=20){const p=[],n=[],idx=[];for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){const t=j/b*Math.PI,u=i/a*Math.PI*2,v=[Math.sin(t)*Math.cos(u),Math.cos(t),-Math.sin(t)*Math.sin(u)];p.push(...v.map(x=>x*r));n.push(...v)}for(let j=0;j<b;j++)for(let i=0;i<a;i++){const k=j*(a+1)+i;idx.push(k,k+a+1,k+1,k+1,k+a+1,k+a+2)}return pack(p,n,idx)}
// 長さ1（z方向 0→1）・太さ1の筒。place用の行列はbetween()で作る
export function cylinder(sides=10){const p=[],n=[],idx=[];for(let i=0;i<=sides;i++){const a=i/sides*Math.PI*2,x=Math.cos(a),y=Math.sin(a);p.push(x,y,0,x,y,1);n.push(x,y,0,x,y,0)}for(let i=0;i<sides;i++)idx.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3);return pack(p,n,idx)}
// place用の配列に1個ぶんを書く。m=行列3行（12個）
export function put(out,i,m,c,glow=0,alpha=1){const o=i*20;for(let k=0;k<12;k++)out[o+k]=m[k];out[o+12]=c[0];out[o+13]=c[1];out[o+14]=c[2];out[o+15]=glow;out[o+16]=alpha}
export function between(a,b,ra){let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];const l=Math.hypot(x,y,z)||1e-6;x/=l;y/=l;z/=l;const s=z<0?-1:1,k=-1/(s+z),q=x*y*k;const u=[1+s*x*x*k,s*q,-s*x],v=[q,s+y*y*k,-y];return [u[0]*ra,v[0]*ra,x*l,a[0],u[1]*ra,v[1]*ra,y*l,a[1],u[2]*ra,v[2]*ra,z*l,a[2]]}
export const identity=[1,0,0,0,0,1,0,0,0,0,1,0];
export const mul=(a,b)=>{const o=new Array(12);for(let r=0;r<3;r++)for(let c=0;c<4;c++)o[r*4+c]=a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+(c===3?a[r*4+3]:0);return o};
export const move=(x,y,z)=>[1,0,0,x,0,1,0,y,0,0,1,z];
export const scale=(x,y=x,z=x)=>[x,0,0,0,0,y,0,0,0,0,z,0];
export const turn=(ax,ay,az,t)=>{const l=Math.hypot(ax,ay,az)||1,x=ax/l,y=ay/l,z=az/l,c=Math.cos(t),s=Math.sin(t),k=1-c;return [x*x*k+c,x*y*k-z*s,x*z*k+y*s,0,y*x*k+z*s,y*y*k+c,y*z*k-x*s,0,z*x*k-y*s,z*y*k+x*s,z*z*k+c,0]};
