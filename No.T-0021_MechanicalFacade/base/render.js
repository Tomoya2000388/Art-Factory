// 描画の仕上げ。HDRで描いた3Dに、にじみ・モーションブラー・建物の形の切り抜きを掛けてcanvasへ出す
import * as THREE from '../vendor/three.r170.module.min.js';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(fs,uniforms,extra={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 vUv;\n'+fs,uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,v])=>[k,{value:v}])),depthTest:false,depthWrite:false,blending:THREE.NoBlending,...extra});
const LEVELS=6;
export function createPipeline(canvas){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.NoToneMapping;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.autoClear=false;
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.Camera();quad.frustumCulled=false;qs.add(quad);
 const run=(mat,to)=>{quad.material=mat;renderer.setRenderTarget(to);renderer.render(qs,qc)};
 const add=pass('uniform sampler2D t;uniform float w;void main(){gl_FragColor=texture2D(t,vUv)*w;}',{t:null,w:1},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,transparent:true});
 const down=pass(`uniform sampler2D t;uniform vec2 px;uniform float first;
vec3 s(vec2 o){vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(24.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.85,1.7,l);c/=1.+.12*l;}return c;}
void main(){vec3 c=s(vec2(0))*.25+(s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)))*.125+(s(vec2(2,0))+s(vec2(-2,0))+s(vec2(0,2))+s(vec2(0,-2)))*.0625;gl_FragColor=vec4(c,1.);}`,{t:null,px:new THREE.Vector2,first:0});
 const up=pass(`uniform sampler2D t,b;uniform vec2 px;uniform float k;
void main(){vec3 c=vec3(0);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float w=(i==0?2.:1.)*(j==0?2.:1.)/16.;c+=texture2D(t,vUv+vec2(i,j)*px).rgb*w;}gl_FragColor=vec4(texture2D(b,vUv).rgb+c*k,1.);}`,{t:null,b:null,px:new THREE.Vector2,k:1});
 const final=pass(`uniform sampler2D t,g,m;uniform float glow,expo,winCut,matte,sat,clip,alpha,raw;uniform vec3 bg;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec4 s=texture2D(t,vUv);vec2 k=texture2D(m,vec2(vUv.x,1.-vUv.y)).rg;float a=clamp(s.a,0.,1.);vec3 c;
 if(raw>.5)c=s.rgb;
 else if(matte>.5)c=vec3(a);
 else{c=(s.rgb+texture2D(g,vUv).rgb*glow)*expo;float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);
  float pk=max(c.r,max(c.g,c.b)),f=pk<.75?pk:.75+.25*(1.-exp(-(pk-.75)/.25));c*=f/max(pk,1e-5);c=mix(c,vec3(f),clamp((pk-1.6)*.09,0.,.75));
  c+=bg*(1.-a);c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy)-.5)/255.;}
 float M=mix(1.,k.r,clip)*(winCut>1.5?k.g:winCut>.5?1.-k.g:1.);
 if(alpha>.5){float A=clamp(max(a,max(c.r,max(c.g,c.b))),0.,1.);gl_FragColor=vec4(c/max(A,.004),A*M);}else gl_FragColor=vec4(c*M,1.);}`,{t:null,g:null,m:null,glow:1,expo:1,winCut:0,matte:0,sat:1,clip:1,alpha:0,raw:0,bg:new THREE.Color(0)});
 const sets=new Map();
 function targets(w,h,ms){
  const key=w+'x'+h+'x'+ms;if(sets.has(key)){const v=sets.get(key);sets.delete(key);sets.set(key,v);return v}
  while(sets.size>1){const [k,v]=sets.entries().next().value;v.all.forEach(t=>t.dispose());sets.delete(k)}
  const o={type:THREE.HalfFloatType,colorSpace:THREE.LinearSRGBColorSpace,generateMipmaps:false},rt=new THREE.WebGLRenderTarget(w,h,{...o,samples:ms,depthBuffer:true,stencilBuffer:true}),acc=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:false});
  const dn=[],un=[];for(let i=0,x=w,y=h;i<LEVELS;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);dn.push(new THREE.WebGLRenderTarget(x,y,{...o,depthBuffer:false}));if(i<LEVELS-1)un.push(new THREE.WebGLRenderTarget(x,y,{...o,depthBuffer:false}))}
  const v={rt,acc,dn,un,all:[rt,acc,...dn,...un]};sets.set(key,v);return v;
 }
 let W=1920,H=1080,mask=null;
 return {renderer,
  setBuilding(b){
   W=b.W;H=b.H;renderer.setSize(W,H,false);const n=W*H,d=new Uint8Array(n*2),{outside,black}=b.masks;for(let i=0;i<n;i++){d[i*2]=255-outside[i];d[i*2+1]=black&&outside[i]<128?black[i]:0}
   mask?.dispose();mask=new THREE.DataTexture(d,W,H,THREE.RGFormat,THREE.UnsignedByteType);mask.minFilter=mask.magFilter=THREE.LinearFilter;mask.unpackAlignment=1;mask.needsUpdate=true;
  },
  // steps: 1回ごとに場面を進めて描く関数の並び。複数なら平均してモーションブラーにする
  render(steps,{scale=1,glow=1,expo=1,sat=1,winCut=0,matte=false,clip=true,alpha=false,raw=false,bg='#000000',thumb=null}={}){
   const w=thumb?thumb[0]*2:Math.round(W*scale),h=thumb?thumb[1]*2:Math.round(H*scale),T=targets(w,h,4);let src=T.rt;
   const draw=f=>{f(()=>{renderer.setRenderTarget(T.rt);renderer.setClearColor(0,0);renderer.clear(true,true,true)},T.rt)};
   if(steps.length>1){renderer.setRenderTarget(T.acc);renderer.setClearColor(0,0);renderer.clear();for(const f of steps){draw(f);add.uniforms.t.value=T.rt.texture;add.uniforms.w.value=1/steps.length;run(add,T.acc)}src=T.acc}else draw(steps[0]);
   let from=src;if(glow>0&&!matte&&!raw){
    T.dn.forEach((t,i)=>{down.uniforms.t.value=from.texture;down.uniforms.px.value.set(1/from.width,1/from.height);down.uniforms.first.value=i?0:1;run(down,t);from=t});
    for(let i=LEVELS-2;i>=0;i--){up.uniforms.t.value=from.texture;up.uniforms.b.value=T.dn[i].texture;up.uniforms.px.value.set(1/from.width,1/from.height);up.uniforms.k.value=.95;run(up,T.un[i]);from=T.un[i]}
   }
   const u=final.uniforms;u.t.value=src.texture;u.g.value=T.un[0].texture;u.m.value=mask;u.raw.value=raw?1:0;u.glow.value=matte||raw?0:glow*.22;u.expo.value=expo;u.sat.value=sat;u.winCut.value=winCut;u.clip.value=clip?1:0;u.alpha.value=alpha?1:0;u.matte.value=matte?1:0;u.bg.value.set(bg);
   if(alpha){ // 透過PNG用。背景なしの色と不透明度を読み出す（上下を戻して返す）
    u.bg.value.set(0);u.clip.value=clip?1:0;const o=new THREE.WebGLRenderTarget(W,H,{depthBuffer:false,generateMipmaps:false}),px=new Uint8Array(W*H*4),im=new ImageData(W,H);run(final,o);renderer.readRenderTargetPixels(o,0,0,W,H,px);for(let y=0;y<H;y++)im.data.set(px.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);o.dispose();renderer.setRenderTarget(null);u.alpha.value=0;return im;
   }
   renderer.setRenderTarget(null);if(thumb)renderer.setViewport(0,0,thumb[0],thumb[1]);else renderer.setViewport(0,0,W,H);run(final,null);renderer.setViewport(0,0,W,H);
  }};
}
// 金属やガラスに映り込む、横長の照明を並べた部屋
export function makeEnvironment(renderer,tint='#ffffff'){
 const s=new THREE.Scene(),m=(c,k)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}),box=(w,h,x,y,z,c,k)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m(c,k));o.position.set(x,y,z);o.lookAt(0,0,0);s.add(o)};
 s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float y=p.y*.5+.5;gl_FragColor=vec4(mix(vec3(.05,.045,.05),vec3(.32,.36,.44),y*y),1.);}'})));
 box(30,7,-10,22,20,'#fff4e2',5);box(9,30,-30,4,14,'#bcd8ff',3);box(7,34,28,2,18,'#ffd2a0',4);box(26,5,6,-20,24,'#8fb0ff',1.2);box(16,3,10,9,34,'#ffffff',3);box(3,16,-13,-4,34,'#ffffff',2);
 const g=new THREE.PMREMGenerator(renderer),t=g.fromScene(s,.03).texture;g.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});return t;
}
