// 点灯シーケンサーの描画（WebGL2）。クリップごとに、領域の番号の絵と領域ごとの値を組み合わせて光を重ねる
import {edgeDistance} from './building.js?v=20261231-12';
import {evaluate,keysOf,FILLS,TARGETS} from './pattern.js?v=20261231-12';
import {soundOf} from './audio.js?v=20261231-12';
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255),fills=Object.keys(FILLS),HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const QUAD=HEAD+`out vec2 uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const MASK=`uniform sampler2D uMask;uniform vec2 uRes;`;
const NOISE=`float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}`;
const CLIP=HEAD+`in vec2 uv;out vec4 o;`+MASK+NOISE+`uniform sampler2D uId,uData,uTex;uniform int uFill,uSet,uCount;uniform float uDetail,uTime,uUnit;uniform vec4 uFit;
vec3 pic(vec2 p){return texture(uTex,(p-uFit.xy)/uFit.zw).rgb;}
void main(){vec2 q=vec2(uv.x,1.-uv.y),px=q*uRes;vec4 m=texture(uMask,q);vec2 e=floor(texelFetch(uId,ivec2(px),0).rg*255.+.5);int id=int(e.x+e.y*256.);if(id==0||id>uCount)discard;
 vec4 A=texelFetch(uData,ivec2(id-1,0),0),B=texelFetch(uData,ivec2(id-1,1),0),R=texelFetch(uData,ivec2(id-1,2),0);float a=A.a;if(a<=.001)discard;
 float cov=(1.-m.r)*(uSet==0?m.g:uSet==1?1.:uSet==2?m.b:1.-m.g);vec2 z=R.zw-R.xy,r=clamp((px-R.xy)/z,0.,1.);vec3 c=A.rgb;float v=a,s=2./min(z.x,z.y);
 vec2 l=min(px-R.xy,R.zw-px);float d=m.a*63.75;if(uSet!=0)d=min(d,min(l.x,l.y));float n=floor(3.+uDetail*uDetail*40.);
 if(uFill==1)v=smoothstep(0.,s*2.,a*(1.+s*2.)-(1.-r.y));else if(uFill==2)v=smoothstep(0.,s*2.,a*(1.+s*2.)-r.x);
 else if(uFill==3){vec2 g=abs(r-.5)*2.;v=smoothstep(0.,s*3.,a*(1.45+s*3.)-length(g));}
 else if(uFill==4){float w=(1.5+uDetail*14.)*uUnit;v=a*(smoothstep(w+uUnit,w-uUnit,d)+.35*exp(-d/(w*2.5)));}
 else if(uFill==5){float y=abs(fract(r.y*n)-.5)*2.;v=smoothstep(0.,.12,a*1.12-y);}
 else if(uFill==6){vec2 g=(r-vec2(.5+(B.x-.5)*.5,.22))*vec2(z.x/z.y,1.);v=a*(.28+.95*exp(-dot(g,g)*4.5))*(1.-.75*m.b)*mix(.6,1.,fract(B.x*7.7));c=mix(c,c*vec3(1.,.82,.6),fract(B.x*3.3)*.6);if(fract(B.x*13.7)<uDetail){float t=smoothstep(.02,-.02,abs(abs(r.x-.5)-.5)-.17-.02*sin(r.y*20.));v*=1.-.6*t;}}
 else if(uFill==7){float k=max(4.*uUnit,(.02+.12*(1.-uDetail))*uRes.y*.5);v=step(hash(floor(px/k)+B.x*91.),a);}
 else if(uFill==8)v=a*mix(1.,pow(1.-r.y,1.+uDetail*4.),.95);
 else if(uFill==9)v=a*smoothstep(.15,.85,noise(px/uUnit*(.01+uDetail*.05)+vec2(uTime*.5,-uTime*1.4))*.65+noise(px/uUnit*(.02+uDetail*.11)-uTime)*.35);
 else if(uFill==10)c=pic(px);
 else if(uFill==11){vec2 g=(r-.5)*z;float k=max(z.x/uFit.z,z.y/uFit.w);c=texture(uTex,g/(uFit.zw*k)+.5).rgb;}
 v*=cov*B.w;o=vec4(c*v,min(v,1.));}`;
const GLOW=HEAD+`in vec2 uv;uniform sampler2D uA;uniform vec2 uStep;out vec4 o;void main(){vec4 a=vec4(0);float s=0.;for(int i=-8;i<=8;i++){float w=exp(-float(i*i)/26.);a+=texture(uA,uv+uStep*float(i))*w;s+=w;}o=a/s;}`;
const FINAL=HEAD+`in vec2 uv;out vec4 o;`+MASK+`uniform sampler2D uA,uG1,uG2,uTex,uId;uniform vec4 uFit;uniform float uGlow,uBackLight,uLine;uniform vec3 uWall,uWin;uniform int uBase,uMode;
vec3 hue(float h){return clamp(abs(fract(h+vec3(0,2./3.,1./3.))*6.-3.)-1.,0.,1.);}
void main(){vec2 q=vec2(uv.x,1.-uv.y),px=q*uRes;vec4 s=texture(uA,uv),m=texture(uMask,q);float in_=1.-m.r;
 if(uMode==3){vec2 e=floor(texelFetch(uId,ivec2(px),0).rg*255.+.5);float id=e.x+e.y*256.;o=vec4(id<.5?vec3(0):(.35+.65*hue(fract(id*.381966)))*(fract(id*.5)<.25?.7:1.)*in_,1);return;}
 if(uMode==4){o=vec4(vec3(m.g*in_),1);return;}
 if(uMode==2){o=vec4(vec3(clamp(s.a,0.,1.)*in_),1);return;}
 vec3 g=(texture(uG1,uv).rgb*.5+texture(uG2,uv).rgb*.65)*uGlow,c=(s.rgb+g)*in_;float k=max(c.r,max(c.g,c.b));c=min(c/max(1.,k)+max(0.,k-1.)*.1,1.);
 if(uMode==5){float a=clamp(max(max(c.r,max(c.g,c.b)),0.),0.,1.);o=vec4(a>0.?min(c/a,1.):vec3(0),a);return;}
 if(uMode==0){vec3 b=uBase==2?texture(uTex,(px-uFit.xy)/uFit.zw).rgb*uBackLight:uBase==1?mix(uWall,uWin,m.g):vec3(0);b+=uLine*m.b*.5;c+=b*in_*(1.-.5*clamp(s.a,0.,1.));}
 float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;o=vec4(min(c,1.)+n/255.*step(.003,c),1);}`;

export function createEngine({canvas,onLost}){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL2を使えません。');if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw Error('光を重ねる機能を使えません。');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost?.()});
 const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=fs=>{const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,QUAD));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};let unit=0;for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]={at:gl.getUniformLocation(p,a.name),type:a.type,unit:a.type===gl.SAMPLER_2D?unit++:0}}return {p,u}};
 const P={clip:program(CLIP),glow:program(GLOW),final:program(FINAL)};gl.bindVertexArray(gl.createVertexArray());gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 const KIND={[gl.RGBA8]:[gl.RGBA,gl.UNSIGNED_BYTE],[gl.RG8]:[gl.RG,gl.UNSIGNED_BYTE],[gl.RGBA16F]:[gl.RGBA,gl.HALF_FLOAT],[gl.RGBA32F]:[gl.RGBA,gl.FLOAT]};
 const texture=(w,h,format,linear,data=null)=>{const t=gl.createTexture(),f=linear?gl.LINEAR:gl.NEAREST;gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,...KIND[format],data);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};
 const target=(w,h,f=gl.RGBA16F)=>{const a=texture(w,h,f,true),b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,a,0);return {w,h,a,f:b}};
 const free=o=>{gl.deleteTexture(o.a);gl.deleteFramebuffer(o.f)};
 const pass=(name,out,set)=>{
  gl.bindFramebuffer(gl.FRAMEBUFFER,out?out.f:null);gl.viewport(0,0,out?out.w:canvas.width,out?out.h:canvas.height);const {p,u}=P[name];gl.useProgram(p);
  for(const [k,v] of Object.entries(set)){const q=u[k];if(!q)continue;if(q.type===gl.SAMPLER_2D){gl.activeTexture(gl.TEXTURE0+q.unit);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(q.at,q.unit)}else if(q.type===gl.FLOAT)gl.uniform1f(q.at,v);else if(q.type===gl.INT)gl.uniform1i(q.at,v);else if(q.type===gl.FLOAT_VEC2)gl.uniform2fv(q.at,v);else if(q.type===gl.FLOAT_VEC3)gl.uniform3fv(q.at,v);else gl.uniform4fv(q.at,v)}
  gl.drawArrays(gl.TRIANGLES,0,3);
 };
 let b=null,mask=null,photo=null,bufs=null,size='',sets={},track=null;const data=texture(1,1,gl.RGBA32F,false);
 function setMedia(_,src,w,h){if(photo)gl.deleteTexture(photo.t);const t=texture(1,1,gl.RGBA8,true,new Uint8Array([90,90,96,255]));if(src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);photo={t,w,h}}
 setMedia('tex',null,1,1);
 function setBuilding(next){
  b=next;const {W,H,masks:{outside,black,line}}=b;canvas.width=W;canvas.height=H;for(const s of Object.values(sets))if(s.tex)gl.deleteTexture(s.tex);sets={};
  const d=edgeDistance(b),m=new Uint8Array(W*H*4);b.hasLine=line.some(v=>v>127);
  for(let i=0;i<W*H;i++){m[i*4]=outside[i];m[i*4+1]=black[i];m[i*4+2]=b.hasLine?line[i]:d[i]<2?255:0;m[i*4+3]=Math.min(255,d[i]*4)}
  if(mask)gl.deleteTexture(mask);mask=texture(W,H,gl.RGBA8,true,m);
 }
 // 窓も含めて壁全体を分けるタイル。建物の外だけのものは除く
 function tilesOf(tile){
  const {W,wall:{x0,y0},masks:{outside}}=b,n=Math.max(1,Math.round(b.w/b.h*tile)),X=i=>Math.round(x0+b.w*i/n),Y=j=>Math.round(y0+b.h*j/tile),out=[];
  for(let j=0;j<tile;j++)for(let i=0;i<n;i++){const r={x0:X(i),y0:Y(j),x1:X(i+1),y1:Y(j+1)};let on=false;for(let y=r.y0+1;y<r.y1&&!on;y+=4)for(let x=r.x0+1;x<r.x1;x+=4)if(outside[y*W+x]<128){on=true;break}if(on)out.push({...r,cx:(r.x0+r.x1)/2,cy:(r.y0+r.y1)/2})}return out;
 }
 // 対象の種類ごとに、領域の一覧と番号の絵を作る（初めて使うときだけ）
 function setOf(kind,tile){
  const key=kind==='tiles'?kind+tile:kind;if(sets[key])return sets[key];const {W,H,wall}=b;let items;
  if(kind==='windows')items=b.windows;else if(kind==='whole')items=[{...wall,cx:(wall.x0+wall.x1)/2,cy:(wall.y0+wall.y1)/2}];
  else{const from={piers:'pier',walls:'pier',bays:'bay',floors:'row',cols:'col',lines:'bay'}[kind];items=from?b.cells(from):tilesOf(tile);if(kind==='piers')items=items.filter(r=>r.kind==='柱');if(kind==='walls')items=items.filter(r=>r.kind!=='柱')}
  const id=new Uint16Array(W*H);
  if(kind==='windows'){for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,l=b.label;id[i]=l[i]||l[i-1]||l[i+1]||l[i-W]||l[i+W]}}
  else items.forEach((r,i)=>{for(let y=Math.max(0,r.y0);y<Math.min(H,r.y1);y++)id.fill(i+1,y*W+r.x0,y*W+r.x1)});
  const x0=Math.min(...items.map(r=>r.x0)),x1=Math.max(...items.map(r=>r.x1)),low=items.map(r=>r.cy),hi=Math.max(...low),lo=Math.min(...low),n=Math.max(1,items.length),box=new Float32Array(n*4);items.forEach((r,i)=>box.set([r.x0,r.y0,r.x1,r.y1],i*4));
  // vは高さ（いちばん下の段が0）。周波数の表示で、下の段から点くように使う
  return sets[key]={key,kind,items,id,box,x0,w:Math.max(1,x1-x0),v:low.map(y=>hi-lo>1?(hi-y)/(hi-lo)*.92:0),tex:texture(W,H,gl.RG8,false,new Uint8Array(id.buffer)),keys:{}};
 }
 const cached=(set,c,s)=>{const custom=c.order==='custom'?s.custom[c.target]:0,key=[c.order,c.part,c.kind==='ripple',c.ox,c.oy,s.seed,custom?custom.join():''].join('|');const k=set.keys;if(!k[key]){if(Object.keys(k).length>60)set.keys={};set.keys[key]=keysOf(c,set,b,s.seed,s.custom)}return set.keys[key]};
 const fitOf=()=>{const {W,H}=b,k=Math.max(W/photo.w,H/photo.h);return [(W-photo.w*k)/2,(H-photo.h*k)/2,photo.w*k,photo.h*k]};
 function draw(frame,s,output,out,alpha){
  const {W,H}=b,key=W+'x'+H;if(size!==key){bufs?.forEach(free);const q=Math.min(1,960/W),w=Math.round(W*q),h=Math.round(H*q);bufs=[target(W,H),target(w,h),target(w,h),target(w>>2,h>>2),target(w>>2,h>>2)];size=key}
  const [full,g1,g2,h1,h2]=bufs,beat=frame/30*s.bpm/60,sound=soundOf(track,s),fit=fitOf(),res=[W,H];
  gl.bindFramebuffer(gl.FRAMEBUFFER,full.f);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  if(output!=='ids'&&output!=='windows'){
   gl.enable(gl.BLEND);
   for(const c of s.clips.slice().sort((x,y)=>x.row-y.row)){ // 下の段ほど手前に重なる
    if(beat<c.t-1e-6||beat>=c.t+c.d-1e-6)continue;const set=setOf(c.target,s.tile),n=set.items.length;if(!n)continue;const v=new Float32Array(n*12);
    if(!evaluate(c,set,cached(set,c,s),beat,s.seed,c.colors.map(hex),sound,v))continue;v.set(set.box,n*8);
    gl.bindTexture(gl.TEXTURE_2D,data);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,n,3,0,gl.RGBA,gl.FLOAT,v);
    if(c.blend==='add')gl.blendFunc(gl.ONE,gl.ONE);else gl.blendFunc(c.blend==='cut'?gl.ZERO:gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    pass('clip',full,{uMask:mask,uRes:res,uId:set.tex,uData:data,uTex:photo.t,uFit:fit,uFill:fills.indexOf(c.fill),uSet:{windows:0,tiles:1,lines:2}[c.target]??3,uCount:n,uDetail:c.detail,uTime:beat*.5,uUnit:H/1080});
   }
   gl.disable(gl.BLEND);
  }
  pass('glow',g1,{uA:full.a,uStep:[1.5/g1.w,0]});pass('glow',g2,{uA:g1.a,uStep:[0,1.5/g1.h]});pass('glow',h1,{uA:g2.a,uStep:[1.6/h1.w,0]});pass('glow',h2,{uA:h1.a,uStep:[0,1.6/h1.h]});
  pass('final',out,{uMask:mask,uRes:res,uA:full.a,uG1:g2.a,uG2:h2.a,uTex:photo.t,uId:setOf(s.idSet,s.tile).tex,uFit:fit,uGlow:s.glow,uBackLight:s.backLight,uLine:s.lineLight,uWall:hex(s.wallColor),uWin:hex(s.winColor),uBase:{none:0,color:1,photo:2}[s.base],uMode:alpha?5:{normal:0,light:1,matte:2,ids:3,windows:4}[output]});
 }
 return {
  render(frame,s,output='normal'){if(b)draw(frame,s,output,null,false)},setBuilding,setMedia,setOf,setTrack(t){track=t},
  transparentImage(frame,s){const {W,H}=b,o=target(W,H,gl.RGBA8),d=new Uint8Array(W*H*4);draw(frame,s,'light',o,true);gl.bindFramebuffer(gl.FRAMEBUFFER,o.f);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,d);free(o);const img=new ImageData(W,H);for(let y=0;y<H;y++)img.data.set(d.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);return img}
 };
}
