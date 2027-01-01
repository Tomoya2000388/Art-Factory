// Art Factory Studio V2：プレビューの画質（フル・1/2・1/4）。After Effectsの「解像度」と同じく、見る時だけ粗く描いて軽くする。
// 作品の canvas と WebGL2 の間に入り、画面と同じ大きさの描き込み先だけを実際には小さく確保する。
// 作品側の計算（座標・線の太さ・粒の大きさ）はフルの大きさのまま行うので、作品のコードを変えずに、構図も見た目もほぼ同じになる。
// 画質がフルの時（k=1）は、何も変えずにそのまま渡す。書き出しとPNG保存の間は、必ずフルに戻すこと。
const G=WebGL2RenderingContext;
// texStorage2D で確保する形式を、あとから大きさを変えられる texImage2D に直すための対応表
const FORMATS={
 [G.R8]:[G.RED,G.UNSIGNED_BYTE],[G.RG8]:[G.RG,G.UNSIGNED_BYTE],[G.RGB8]:[G.RGB,G.UNSIGNED_BYTE],[G.RGBA8]:[G.RGBA,G.UNSIGNED_BYTE],[G.SRGB8_ALPHA8]:[G.RGBA,G.UNSIGNED_BYTE],[G.RGB10_A2]:[G.RGBA,G.UNSIGNED_INT_2_10_10_10_REV],
 [G.R16F]:[G.RED,G.HALF_FLOAT],[G.RG16F]:[G.RG,G.HALF_FLOAT],[G.RGBA16F]:[G.RGBA,G.HALF_FLOAT],[G.R32F]:[G.RED,G.FLOAT],[G.RG32F]:[G.RG,G.FLOAT],[G.RGBA32F]:[G.RGBA,G.FLOAT],[G.R11F_G11F_B10F]:[G.RGB,G.HALF_FLOAT],
 [G.DEPTH_COMPONENT16]:[G.DEPTH_COMPONENT,G.UNSIGNED_SHORT],[G.DEPTH_COMPONENT24]:[G.DEPTH_COMPONENT,G.UNSIGNED_INT],[G.DEPTH_COMPONENT32F]:[G.DEPTH_COMPONENT,G.FLOAT],[G.DEPTH24_STENCIL8]:[G.DEPTH_STENCIL,G.UNSIGNED_INT_24_8]
};
const DEPTH=new Set([G.DEPTH_COMPONENT,G.DEPTH_STENCIL]),proto=HTMLCanvasElement.prototype,W=Object.getOwnPropertyDescriptor(proto,'width'),H=Object.getOwnPropertyDescriptor(proto,'height');
// 必ず奇数にする。作品が計算に使う半分・1/4の格子と同じ大きさにならず、シェーダーの中で取り違えない
const small=(n,k)=>k===1?n:Math.max(1,Math.floor(n*k)|1);

// ---------- シェーダーの書き換え：画素の番号・点の大きさを、フルの大きさでの値に読み替える ----------
const HEAD=`
uniform highp vec4 af_full;uniform highp vec2 af_k;
#define af_FragCoord vec4(gl_FragCoord.xy*af_k,gl_FragCoord.zw)
`;
const fetcher=(s,v)=>`highp ${v} af_fetch(highp ${s} t,highp ivec2 p,int l){return texelFetch(t,l==0&&textureSize(t,0)==ivec2(af_full.zw)?ivec2(vec2(p)*af_full.zw/af_full.xy):p,l);}
highp ivec2 af_size(highp ${s} t,int l){ivec2 z=textureSize(t,l);return l==0&&z==ivec2(af_full.zw)?ivec2(af_full.xy):z;}
`;
const flat=(s,v)=>`highp ${v} af_fetch(highp ${s} t,highp ivec3 p,int l){return texelFetch(t,p,l);}
highp ivec3 af_size(highp ${s} t,int l){return textureSize(t,l);}
`;
const FETCH=fetcher('sampler2D','vec4')+fetcher('isampler2D','ivec4')+fetcher('usampler2D','uvec4')+'highp ivec2 af_size(highp sampler2DShadow t,int l){return textureSize(t,l);}\n'+flat('sampler2DArray','vec4')+flat('sampler3D','vec4');
function rewrite(gl,type,src){
 const frag=type===gl.FRAGMENT_SHADER,coord=frag&&/\bgl_FragCoord\b/.test(src),point=!frag&&/\bgl_PointSize\b/.test(src),fetch=/\b(texelFetch|textureSize)\s*\(/.test(src);
 if(!coord&&!point&&!fetch||!/^\s*#version 300 es/.test(src))return src;
 if(coord)src=src.replace(/\bgl_FragCoord\b/g,'af_FragCoord');
 if(fetch)src=src.replace(/\btexelFetch(\s*\()/g,'af_fetch$1').replace(/\btextureSize(\s*\()/g,'af_size$1');
 if(point)src=src.replace(/\bgl_PointSize\b/g,'af_point').replace(/\bvoid\s+main\s*\(\s*(void)?\s*\)/,'void af_main()')+'\nvoid main(){af_main();gl_PointSize=af_point/af_k.x;}\n';
 // #version・#extension は先頭に残す
 const lines=src.replace(/^\s+/,'').split('\n');let at=1;for(let i=1;i<lines.length;i++)if(/^\s*#extension/.test(lines[i]))at=i+1;
 lines.splice(at,0,HEAD.replace('#define af_FragCoord',coord?'#define af_FragCoord':'#define af_unused')+(point?'highp float af_point=1.;\n':'')+(fetch?FETCH:''));
 return lines.join('\n');
}

// 作品が別の canvas（下書き用）に描いてから画面へ写す場合は、その canvas でも呼ぶ。画質は1ページで共通
const all=[];
export function createPreviewScale(canvas){
 let w=canvas.width,h=canvas.height,k=1,gl=null,ctx=null,raw=null,setRaw=null;
 const real=()=>[small(w,k),small(h,k)],base=(a=1,b=0,c=0,d=1,e=0,f=0)=>{const [p,q]=real(),x=w?p/w:1,y=h?q/h:1;setRaw(a*x,b*y,c*x,d*y,e*x,f*y)};
 const apply=()=>{const [a,b]=real();W.set.call(canvas,a);H.set.call(canvas,b);if(ctx)base()};
 // 作品からは、いつもフルの大きさに見せる
 Object.defineProperties(canvas,{
  width:{configurable:true,get:()=>w,set(v){w=Math.max(0,v|0);W.set.call(canvas,small(w,k));if(ctx)base();fit()}},
  height:{configurable:true,get:()=>h,set(v){h=Math.max(0,v|0);H.set.call(canvas,small(h,k));if(ctx)base();fit()}}
 });
 const get=canvas.getContext.bind(canvas);
 canvas.getContext=(type,o)=>{
  const c=get(type,o);
  if(c&&type==='webgl2'&&!gl){gl=c;wrap()}
  else if(c&&type==='2d'&&!ctx){ctx=c;setRaw=c.setTransform.bind(c);c.setTransform=(a,b,d,e,f,g)=>{if(typeof a==='object'){const m=a;base(m.a,m.b,m.c,m.d,m.e,m.f)}else base(a,b,d,e,f,g)};c.resetTransform=()=>base();
   const t=c.getTransform.bind(c);c.getTransform=()=>{const [p,q]=real();return new DOMMatrix([w/p,0,0,h/q,0,0]).multiply(t())}}
  return c;
 };
 // この canvas を別の 2D canvas に写す時（見本の絵など）も、フルの大きさの座標で切り出せるようにする
 const P=CanvasRenderingContext2D.prototype,draw=P.drawImage;
 P.drawImage=function(i,...a){
  if(i!==canvas||k===1)return draw.call(this,i,...a);
  if(a.length===2)return draw.call(this,i,a[0],a[1],w,h);
  if(a.length===8){const [x,y]=real();return draw.call(this,i,a[0]*x/w,a[1]*y/h,a[2]*x/w,a[3]*y/h,a[4],a[5],a[6],a[7])}
  return draw.call(this,i,...a);
 };

 // ---------- WebGL2 ----------
 let fit=()=>{},change=()=>{},blurred=()=>false;
 function wrap(){
  raw={};for(const n of ['activeTexture','bindTexture','texStorage2D','texImage2D','texSubImage2D','bindRenderbuffer','renderbufferStorage','renderbufferStorageMultisample','framebufferTexture2D','framebufferRenderbuffer','bindFramebuffer','viewport','scissor','blitFramebuffer','readPixels','shaderSource','linkProgram','useProgram','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements','clear','deleteTexture','deleteRenderbuffer','deleteFramebuffer','clearBufferfv','clearBufferfi','clearBufferiv','clearBufferuiv'])raw[n]=gl[n].bind(gl);
  let unit=0,rb=null,read=null,write=null,program=null,view=[0,0,w,h],cut=[0,0,w,h];
  const units=new Map,texs=new Map,rbs=new Map,fbs=new Map,progs=new WeakMap;
  const bound=()=>units.get(unit)||null;
  // 画面と同じ形で、画面以上の大きさのものだけを小さくする。計算用の細かい格子などには触れない
  const matches=m=>m.w>=w*.99&&m.h>=h*.99&&Math.abs(m.w/m.h-w/h)<.02;
  const wanted=m=>k<1&&matches(m)&&(!m.tex||m.attached&&!m.data)?k:1;
  const ONE=[1,1],ratio=m=>m.k===1||!m.w?ONE:[small(m.w,m.k)/m.w,small(m.h,m.k)/m.h];// 横・縦の縮み具合
  const scaleOf=f=>{if(!f)return ratio({w,h,k});const a=fbs.get(f);if(!a)return ONE;for(const m of a.values())return ratio(m);return ONE};
  function area(){const s=scaleOf(write);raw.viewport(...rect(view,s));raw.scissor(...rect(cut,s))}
  const rect=([x,y,a,b],[s,t])=>s===1&&t===1?[x,y,a,b]:[Math.round(x*s),Math.round(y*t),Math.max(a?1:0,Math.round((x+a)*s)-Math.round(x*s)),Math.max(b?1:0,Math.round((y+b)*t)-Math.round(y*t))];
  const image=(m,l,a,b)=>raw.texImage2D(gl.TEXTURE_2D,l,m.format,a,b,0,m.f,m.t,null);
  function alloc(m,s){for(let l=0;l<m.levels;l++)image(m,l,small(m.w>>l||1,s),small(m.h>>l||1,s))}
  // 中身を保ったまま大きさを変える
  function copy(from,a,b,to,c,d){
   const f=gl.createFramebuffer(),g=gl.createFramebuffer();raw.bindFramebuffer(gl.READ_FRAMEBUFFER,f);raw.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,from,0);raw.bindFramebuffer(gl.DRAW_FRAMEBUFFER,g);raw.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,to,0);
   if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE&&gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)raw.blitFramebuffer(0,0,a,b,0,0,c,d,gl.COLOR_BUFFER_BIT,gl.NEAREST);
   raw.bindFramebuffer(gl.READ_FRAMEBUFFER,read);raw.bindFramebuffer(gl.DRAW_FRAMEBUFFER,write);raw.deleteFramebuffer(f);raw.deleteFramebuffer(g);
  }
  function resizeTex(t,m){
   const s=wanted(m);if(s===m.k)return;
   const a=[small(m.w,m.k),small(m.h,m.k)],b=[small(m.w,s),small(m.h,s)],keep=!DEPTH.has(m.f),cutting=gl.isEnabled(gl.SCISSOR_TEST);if(cutting)gl.disable(gl.SCISSOR_TEST);
   raw.activeTexture(gl.TEXTURE0);
   const make=(x,y)=>{const n=gl.createTexture();raw.bindTexture(gl.TEXTURE_2D,n);image(m,0,x,y);return n};
   if(keep){
    // フルで描いてあった中身は控えておく。粗い間に描き直されなければ、フルに戻す時にそのまま戻す
    if(m.k===1&&!m.backup){m.backup=make(...a);copy(t,...a,m.backup,...a);m.dirty=false}
    let from=m.backup&&!m.dirty?m.backup:null,size=[m.w,m.h],temp=null;
    if(!from){temp=make(...a);copy(t,...a,temp,...a);from=temp;size=a}
    raw.bindTexture(gl.TEXTURE_2D,t);alloc(m,s);copy(from,...size,t,...b);
    if(s===1)m.soft=!m.backup||m.dirty;// 粗い絵を引き伸ばしただけ。フルで描き直されるまでの印
    if(temp)raw.deleteTexture(temp);if(s===1&&m.backup){raw.deleteTexture(m.backup);m.backup=null}
   }else{raw.bindTexture(gl.TEXTURE_2D,t);alloc(m,s)}
   m.k=s;raw.bindTexture(gl.TEXTURE_2D,units.get(0)||null);raw.activeTexture(gl.TEXTURE0+unit);if(cutting)gl.enable(gl.SCISSOR_TEST);
  }
  const store=m=>{const a=small(m.w,m.k),b=small(m.h,m.k);m.samples?raw.renderbufferStorageMultisample(gl.RENDERBUFFER,m.samples,m.format,a,b):raw.renderbufferStorage(gl.RENDERBUFFER,m.format,a,b)};
  change=()=>{soft=k===1;for(const [t,m] of texs)resizeTex(t,m);for(const [r,m] of rbs){const s=wanted(m);if(s!==m.k){m.k=s;raw.bindRenderbuffer(gl.RENDERBUFFER,r);store(m)}}raw.bindRenderbuffer(gl.RENDERBUFFER,rb);area()};
  let queued=false;fit=()=>{if(k<1&&!queued){queued=true;queueMicrotask(()=>{queued=false;if(k<1)change()})}else area()};

  gl.activeTexture=u=>{unit=u-gl.TEXTURE0;raw.activeTexture(u)};
  gl.bindTexture=(t,x)=>{if(t===gl.TEXTURE_2D)units.set(unit,x);raw.bindTexture(t,x)};
  const forget=t=>{const m=texs.get(t);if(m?.backup)raw.deleteTexture(m.backup);texs.delete(t)};
  function empty(format,f,t,levels,a,b){
   const x=bound(),old=texs.get(x),m={tex:true,format,f,t,levels,w:a,h:b,k:1,attached:old?.attached,data:false,backup:null,dirty:false};
   forget(x);texs.set(x,m);m.k=wanted(m);alloc(m,m.k);
   for(const a of fbs.values())for(const [p,q] of a)if(q===old)a.set(p,m);
   if(write)area();
  }
  gl.texStorage2D=(t,levels,format,a,b)=>{const f=FORMATS[format];if(t!==gl.TEXTURE_2D||!f||levels!==1){raw.texStorage2D(t,levels,format,a,b);return}empty(format,f[0],f[1],1,a,b);gl.texParameteri(t,gl.TEXTURE_MAX_LEVEL,0)};
  gl.texImage2D=(...a)=>{
   if(a[0]===gl.TEXTURE_2D&&a[1]===0&&a.length===9&&a[8]===null){empty(a[2],a[6],a[7],1,a[3],a[4]);return}
   if(a[0]===gl.TEXTURE_2D&&a[1]===0)forget(bound());raw.texImage2D(...a);
  };
  gl.texSubImage2D=(...a)=>{if(a[0]===gl.TEXTURE_2D){const x=bound(),m=texs.get(x);if(m&&!m.data){m.data=true;resizeTex(x,m)}}raw.texSubImage2D(...a)};
  gl.deleteTexture=t=>{forget(t);raw.deleteTexture(t)};
  gl.bindRenderbuffer=(t,r)=>{rb=r;raw.bindRenderbuffer(t,r)};
  const storage=(samples,format,a,b)=>{const old=rbs.get(rb),m={samples,format,w:a,h:b,k:1};m.k=wanted(m);rbs.set(rb,m);store(m);for(const a of fbs.values())for(const [p,q] of a)if(q===old)a.set(p,m)};
  gl.renderbufferStorage=(t,format,a,b)=>storage(0,format,a,b);
  gl.renderbufferStorageMultisample=(t,s,format,a,b)=>storage(s,format,a,b);
  gl.deleteRenderbuffer=r=>{rbs.delete(r);raw.deleteRenderbuffer(r)};
  const attach=(t,p,m)=>{const f=t===gl.READ_FRAMEBUFFER?read:write;if(!f)return;let a=fbs.get(f);if(!a)fbs.set(f,a=new Map);m?a.set(p,m):a.delete(p);if(f===write)area()};
  gl.framebufferTexture2D=(t,p,q,x,l)=>{const m=x&&texs.get(x);if(m){m.attached=true;resizeTex(x,m)}raw.framebufferTexture2D(t,p,q,x,l);attach(t,p,m||(x?{k:1}:null))};
  gl.framebufferRenderbuffer=(t,p,q,r)=>{raw.framebufferRenderbuffer(t,p,q,r);attach(t,p,rbs.get(r)||(r?{k:1}:null))};
  gl.deleteFramebuffer=f=>{fbs.delete(f);if(read===f)read=null;if(write===f)write=null;raw.deleteFramebuffer(f);area()};
  gl.bindFramebuffer=(t,f)=>{const was=scaleOf(write);if(t!==gl.DRAW_FRAMEBUFFER)read=f;if(t!==gl.READ_FRAMEBUFFER)write=f;raw.bindFramebuffer(t,f);if(k<1){const now=scaleOf(write);if(now[0]!==was[0]||now[1]!==was[1])area()}};
  gl.viewport=(...a)=>{view=a;raw.viewport(...rect(a,scaleOf(write)))};
  gl.scissor=(...a)=>{cut=a;raw.scissor(...rect(a,scaleOf(write)))};
  let soft=false;const touched=()=>{if((k<1||soft)&&write)for(const m of fbs.get(write)?.values()||[]){if(k<1){if(m.backup)m.dirty=true}else m.soft=false}};
  blurred=()=>{const v=soft&&[...texs.values()].some(m=>m.soft);if(soft){soft=false;for(const m of texs.values())m.soft=false}return v};
  gl.blitFramebuffer=(a,b,c,d,e,f,g,i,mask,filter)=>{const s=scaleOf(read),t=scaleOf(write);touched();raw.blitFramebuffer(...[a,b,c,d].map((x,j)=>Math.round(x*s[j&1])),...[e,f,g,i].map((x,j)=>Math.round(x*t[j&1])),mask,filter)};
  gl.readPixels=(x,y,a,b,f,t,out,...r)=>{
   const s=scaleOf(read);if(s[0]===1&&s[1]===1||!ArrayBuffer.isView(out)){raw.readPixels(x,y,a,b,f,t,out,...r);return}
   const [X,Y,A,B]=rect([x,y,a,b],s),n=out.length/(a*b)|0,tmp=new out.constructor(A*B*n);raw.readPixels(X,Y,A,B,f,t,tmp);
   for(let j=0;j<b;j++){const q=Math.min(B-1,j*B/b|0)*A;for(let i=0;i<a;i++){const p=(q+Math.min(A-1,i*A/a|0))*n,o=(j*a+i)*n;for(let c=0;c<n;c++)out[o+c]=tmp[p+c]}}
  };
  gl.shaderSource=(s,src)=>raw.shaderSource(s,rewrite(gl,gl.getShaderParameter(s,gl.SHADER_TYPE),src));
  gl.linkProgram=p=>{raw.linkProgram(p);progs.delete(p)};
  gl.useProgram=p=>{program=p;raw.useProgram(p)};
  function ready(){
   touched();if(!program)return;let u=progs.get(program);
   if(!u){u={full:gl.getUniformLocation(program,'af_full'),k:gl.getUniformLocation(program,'af_k'),a:'',b:0};progs.set(program,u)}
   if(u.k){const [x,y]=scaleOf(write);if(u.b!==x+y*7){u.b=x+y*7;gl.uniform2f(u.k,1/x,1/y)}}
   if(u.full){const key=w+'/'+h+'/'+k;if(u.a!==key){u.a=key;gl.uniform4f(u.full,w,h,...(k<1?real():[-1,-1]))}}
  }
  for(const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements'])gl[n]=(...a)=>{ready();raw[n](...a)};
  for(const n of ['clear','clearBufferfv','clearBufferfi','clearBufferiv','clearBufferuiv'])gl[n]=(...a)=>{touched();raw[n](...a)};
 }
 const mine={
  sync(){
   if(!gl||gl.isContextLost())return null;
   const s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!s)return null;gl.flush();
   return ()=>{if(gl.isContextLost()||gl.getSyncParameter(s,gl.SYNC_STATUS)===gl.SIGNALED){gl.deleteSync(s);return true}return false};
  },
  get scale(){return k},
  // フルに戻して1回描いた後に呼ぶ。粗いまま使い回されている下絵が残っていればtrue
  blurred:()=>blurred(),
  // 変えたらtrue。呼んだ側で描き直す
  set(v){if(v===k)return false;k=v;apply();if(gl)change();return true}
 };
 if(all[0]?.scale<1)mine.set(all[0].scale);
 all.push(mine);
 return {get scale(){return k},
  // 今までの描画をGPUが描き終えたかを調べる関数を返す
  fence(){const list=all.map(s=>s.sync()).filter(Boolean);return ()=>{while(list.length&&list[0]())list.shift();return !list.length}},
  set:v=>all.map(s=>s.set(v)).some(Boolean),blurred:()=>all.map(s=>s.blurred()).some(Boolean)};
}
