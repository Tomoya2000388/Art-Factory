// 反応拡散をメッシュの点の上で解く。点の番号をテクスチャの画素に割り当て、となりの番号表をたどって拡散させる（UVの継ぎ目がない）
import {createGL,PALETTE,paletteUniform,rgb} from '../No.0000_Home/studio/glkit.js?v=20261231-14';
import {ENV} from '../No.0000_Home/studio/stage3d.js?v=20261229-3';
import {random} from '../No.0000_Home/studio/workbench.js?v=20261231-14';
import {SAMPLES,polygonize,remesh,rings} from './model.js?v=20261231-14';
export const KINDS={spots:['水玉',.0367,.0649],stripes:['しま・迷路',.0545,.062],coral:['珊瑚',.0545,.0628],worms:['うねる虫',.046,.063],mitosis:['分裂する細胞',.0367,.0632],holes:['穴あき',.039,.058],chaos:['うごめく渦',.026,.051],pulse:['ゆらぐ波',.018,.0488]};
const COMMON=`uniform highp sampler2D posT,na,nb,st;uniform int tw,num;ivec2 at(float i){int k=int(i+.5);return ivec2(k%tw,k/tw);}
#define EACH(X) for(int z1=0;z1<2;z1++){vec4 zq=z1==0?A:B;for(int z2=0;z2<4;z2++){float j=zq[z2];if(j<0.)continue;X}}
`;
const HEAD='in vec2 uv;out vec4 o;'+COMMON;
const STEP=HEAD+`uniform float F1,K1,F2,K2,grad,size,wobble,phase;uniform vec4 poke[8];uniform int pokes;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);if(p.y*tw+p.x>=num){o=vec4(0);return;}vec4 A=texelFetch(na,p,0),B=texelFetch(nb,p,0),c=texelFetch(st,p,0);vec2 s=vec2(0);float n=0.;EACH(s+=texelFetch(st,at(j),0).xy;n+=1.;)vec2 L=n>0.?s/n-c.xy:vec2(0);
 vec3 P=texelFetch(posT,p,0).xyz;float g=grad*smoothstep(-.9,.9,P.y),f=mix(F1,F2,g)+wobble*.004*sin(P.x*3.+phase)*sin(P.y*2.7+phase*1.3)*sin(P.z*3.1+phase),k=mix(K1,K2,g);
 float r=c.x*c.y*c.y;vec2 v=c.xy+vec2(size*L.x-r+f*(1.-c.x),size*.5*L.y+r-(f+k)*c.y);for(int i=0;i<pokes;i++)if(distance(P,poke[i].xyz)<poke[i].w)v=vec2(.5,.35);
 v=clamp(v,0.,1.);o=vec4(v,mix(c.z,smoothstep(.12,.32,v.y),.06),max(c.w*.9995,v.y));}`;
// 形そのものを育てる：濃い所を法線の方へ押し出し、しわにならないように少しならす
const GROW=HEAD+`uniform highp sampler2D norT,orgT;uniform float rate,relax,limit;void main(){ivec2 p=ivec2(gl_FragCoord.xy);if(p.y*tw+p.x>=num){o=vec4(0);return;}vec4 A=texelFetch(na,p,0),B=texelFetch(nb,p,0);vec3 P=texelFetch(posT,p,0).xyz,s=vec3(0);float n=0.;EACH(s+=texelFetch(posT,at(j),0).xyz;n+=1.;)vec3 org=texelFetch(orgT,p,0).xyz;float c=texelFetch(st,p,0).z,d=length(P-org);P+=texelFetch(norT,p,0).xyz*rate*c*max(0.,1.-d/limit);if(n>0.)P+=(s/n-P)*relax;o=vec4(P,1);}`;
const NORMAL=HEAD+`void main(){ivec2 p=ivec2(gl_FragCoord.xy);if(p.y*tw+p.x>=num){o=vec4(0);return;}vec4 A=texelFetch(na,p,0),B=texelFetch(nb,p,0);vec3 P=texelFetch(posT,p,0).xyz,n=vec3(0),f=vec3(0),l=vec3(0);bool has=false;float k=0.;vec3 avg=vec3(0);EACH(vec3 e=texelFetch(posT,at(j),0).xyz-P;if(has)n+=cross(l,e);else{f=e;has=true;}l=e;k+=1.;avg+=e;)if(k>2.)n+=cross(l,f);float q=length(n);vec3 N=q>1e-9?n/q:normalize(P);o=vec4(N,dot(avg/max(k,1.),N)*40.);}`;
const LIFT=HEAD+`uniform highp sampler2D norT;uniform float height,edge,amt,reveal;void main(){ivec2 p=ivec2(gl_FragCoord.xy);if(p.y*tw+p.x>=num){o=vec4(0);return;}vec4 A=texelFetch(na,p,0),B=texelFetch(nb,p,0),c=texelFetch(st,p,0);float s=c.z*2.,n=2.;EACH(s+=texelFetch(st,at(j),0).z;n+=1.;)c.z=s/n;float h=mix(c.z,sqrt(max(0.,c.z)),edge);o=vec4(texelFetch(posT,p,0).xyz+texelFetch(norT,p,0).xyz*height*h*amt,c.z);}`;
const VS=`layout(location=0) in float id;uniform highp sampler2D posT,norT,st;uniform int tw;uniform mat4 vp;out vec3 P,N;out vec4 C;void main(){int k=int(id+.5);ivec2 q=ivec2(k%tw,k/tw);vec4 p=texelFetch(posT,q,0),n=texelFetch(norT,q,0);P=p.xyz;N=n.xyz;C=vec4(p.w,0.,n.w,p.y);gl_Position=vp*vec4(P,1);}`;
const FS=`in vec3 P,N;in vec4 C;out vec4 o;uniform vec3 eye,light,base,rim;uniform int finA,finB,only,depthOut;uniform float rough,neon,ao,amt,show,bright;uniform vec2 zr;${PALETTE}${ENV}
vec3 shadeIt(int f,vec3 b,vec3 n,vec3 v,float cav){float nv=max(0.,dot(n,v)),dl=max(0.,dot(n,light)),hemi=.5+.5*n.y,fr=pow(1.-nv,5.);vec3 e=env(reflect(-v,n),rough),h=normalize(light+v);float sp=max(0.,dot(n,h));
 if(f==1)return b*(dl*1.4+mix(.12,.42,hemi))*cav+(e*(.05+.75*fr)+pow(sp,mix(220.,18.,rough)))*cav;if(f==2){vec3 q=b+(1.-b)*fr;return (e*q*1.4+q*pow(sp,mix(260.,14.,rough))*2.)*cav+b*.04;}if(f==4)return b*(.2+1.8*pow(1.-nv,1.7));if(f==5){vec3 ir=.5+.5*cos(6.283*(vec3(0,.33,.67)+nv*1.3+.15*n.y));return (mix(b,ir*ir,.55)*(dl*1.1+mix(.2,.5,hemi))+pow(sp,90.))*cav+e*(.1+.8*fr);}return b*(dl*1.6+mix(.1,.42,hemi))*cav;}
void main(){if(depthOut==1){o=vec4(vec3(clamp((zr.y-distance(eye,P))/(zr.y-zr.x),0.,1.)),1);return;}
 float c=clamp(C.x*amt,0.,1.),w=max(fwidth(c),.02),mk=smoothstep(.5-w,.5+w,c);if(only==1&&c<.5)discard;if(show<1.&&fract(sin(dot(floor(P*60.),vec3(12.9,78.2,37.7)))*43758.5)*.5+(P.y+1.)*.25>show)discard;
 vec3 n=normalize(N),v=normalize(eye-P);bool backSide=!gl_FrontFacing;if(dot(n,v)<0.)n=-n;float cav=mix(1.,clamp(1.-C.z*1.6,.25,1.25),ao);vec3 b0=base*base,b1=palette(clamp((c-.3)*1.5,0.,1.));b1*=b1;
 vec3 col=mix(shadeIt(finA,b0,n,v,cav),shadeIt(finB,b1,n,v,cav),mk);col+=b1*neon*mk+rim*rim*exp(-pow((c-.5)*7.,2.))*neon*1.3;if(backSide)col*=.35;
 col*=bright;col=col*(1.+col*.12)/(1.+col*.42);o=vec4(sqrt(clamp(col,0.,1.)),1);}`;
export function createEngine(api){
 const kit=createGL(undefined,{antialias:true}),{gl}=kit,P=Object.fromEntries(Object.entries({step:STEP,grow:GROW,normal:NORMAL,lift:LIFT}).map(([k,v])=>[k,kit.program(v)])),draw=kit.program(FS,VS),va=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();
 let mesh=null,key='',tex=null,H=1080,model=null;
 function prepare(s){
  const m=api.sources.model,k=(m?'file'+m.version:s.shape)+s.quality;if(k===key)return;key=k;const n={low:110,mid:170,high:236}[s.quality];
  mesh=m?.mesh?remesh(m.mesh,{low:20000,mid:50000,high:100000}[s.quality]):polygonize(SAMPLES[s.shape][1],n);const count=mesh.pos.length/3,tw=512,th=Math.ceil(count/tw),r=rings(mesh),a=new Float32Array(tw*th*4).fill(-1),b=new Float32Array(tw*th*4).fill(-1),p=new Float32Array(tw*th*4);
  for(let i=0;i<count;i++){for(let c=0;c<4;c++){a[i*4+c]=r[i*8+c];b[i*4+c]=r[i*8+4+c]}for(let c=0;c<3;c++)p[i*4+c]=mesh.pos[i*3+c]}
  if(tex)for(const t of Object.values(tex))t.free?.();const O={linear:false};
  tex={na:kit.texture(tw,th,'rgba32f',{...O,data:a}),nb:kit.texture(tw,th,'rgba32f',{...O,data:b}),org:kit.texture(tw,th,'rgba32f',{...O,data:p}),pos:kit.pair(tw,th,'rgba32f',O),state:kit.pair(tw,th,'rgba32f',O),nor:kit.target(tw,th,'rgba16f',O),fin:kit.target(tw,th,'rgba32f',O),finN:kit.target(tw,th,'rgba16f',O)};
  mesh.count=count;mesh.tw=tw;mesh.th=th;gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:count},(_,i)=>i),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,1,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.idx,gl.STATIC_DRAW);gl.bindVertexArray(null);
 }
 const base=()=>({na:tex.na,nb:tex.nb,tw:mesh.tw,num:mesh.count});let pokes=[];
 function reset(s){
  prepare(s);const r=random(s.seed),{tw,th,count,pos}=mesh,d=new Float32Array(tw*th*4),seeds=[];
  for(let i=0;i<s.seeds;i++){let best=0,far=-1;for(let k=0;k<12;k++){const v=(r()*count|0)*3,q=seeds.length?Math.min(...seeds.map(e=>Math.hypot(pos[e]-pos[v],pos[e+1]-pos[v+1],pos[e+2]-pos[v+2]))):0;if(q>far){far=q;best=v}}
   if(i===0&&s.seedAt!=='random'){let b=0,m=-1e9;for(let v=0;v<count*3;v+=3){const q=s.seedAt==='top'?pos[v+1]:s.seedAt==='bottom'?-pos[v+1]:pos[v+2]-Math.abs(pos[v])*.5-Math.abs(pos[v+1]-.2)*.3;if(q>m){m=q;b=v}}best=b}seeds.push(best)}
  const R=s.seedSize/100;for(let i=0;i<count;i++){let v=0;if(s.start==='noise')v=r()<.06?.6:0;else for(const e of seeds)if(Math.hypot(pos[i*3]-pos[e],pos[i*3+1]-pos[e+1],pos[i*3+2]-pos[e+2])<R*(.7+r()*.6))v=.35;d[i*4]=v?.5:1;d[i*4+1]=v}
  // 計算用テクスチャへ初期値を書く
  for(const t of [tex.state.read,tex.pos.read]){gl.bindTexture(gl.TEXTURE_2D,t.tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)}
  const up=(t,data)=>{const tmp=kit.texture(tw,th,'rgba32f',{linear:false,data});kit.pass(copy,{t:tmp},t);tmp.free()};up(tex.state.read,d);kit.pass(copy,{t:tex.org},tex.pos.read);pokes=[];run(s,s.warm,0);
 }
 const copy=kit.program('in vec2 uv;out vec4 o;uniform highp sampler2D t;void main(){o=texelFetch(t,ivec2(gl_FragCoord.xy),0);}');
 function run(s,n,phase){
  const a=KINDS[s.kind],b=KINDS[s.kind2];
  for(let i=0;i<n;i++){kit.pass(P.step,{...base(),st:tex.state.read,posT:tex.org,F1:a[1]+s.feed/1000,K1:a[2]+s.kill/1000,F2:b[1]+s.feed/1000,K2:b[2]+s.kill/1000,grad:s.gradient,size:s.scale,wobble:s.wobble,phase,poke:new Float32Array(32),pokes:0},tex.state.write);tex.state.swap()}
 }
 function step(s,m){
  const hold=s.play==='once'&&m.t>s.inSec;if(!(hold&&s.freeze))run(s,Math.round(s.speed),m.t*.7);
  if(s.grow>0&&!hold)for(let i=0;i<2;i++){kit.pass(P.normal,{...base(),posT:tex.pos.read},tex.nor);kit.pass(P.grow,{...base(),posT:tex.pos.read,norT:tex.nor,orgT:tex.org,st:tex.state.read,rate:s.grow*.0009,relax:s.relax*.25,limit:s.growMax},tex.pos.write);tex.pos.swap()}
 }
 return {canvas:kit.canvas,resize(w,h){H=h;kit.resize(w,h)},reset,step,get mesh(){return mesh},
  source(k){if(k==='model')api.restart()},changed(s,keys){if(keys.some(k=>['shape','quality','start','seeds','seedAt','seedSize','warm'].includes(k)))api.restart()},
  render(s,m){
   const ex=m.exit*m.exit*(3-2*m.exit),amt=(s.exitStyle==='heal'?1-ex:1),v=m.view(),ly=s.lightYaw*Math.PI/180,lp=s.lightPitch*Math.PI/180;
   kit.pass(P.normal,{...base(),posT:tex.pos.read},tex.nor);kit.pass(P.lift,{...base(),posT:tex.pos.read,norT:tex.nor,st:tex.state.read,height:s.height*.1,edge:s.round,amt},tex.fin);kit.pass(P.normal,{...base(),posT:tex.fin},tex.finN);
   kit.bind(null);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(va);
   draw.use({posT:tex.fin,norT:tex.finN,st:tex.state.read,tw:mesh.tw,vp:v.vp,eye:v.eye,light:[Math.sin(ly)*Math.cos(lp),Math.sin(lp),Math.cos(ly)*Math.cos(lp)],base:rgb(s.baseColor),rim:rgb(s.rimColor),finA:Number(s.finishA),finB:Number(s.finishB),only:s.only?1:0,rough:s.rough,neon:s.neon,ao:s.ao,amt,show:s.exitStyle==='dissolve'?1.02-ex*1.05:2,bright:s.bright,depthOut:m.output==='depth'?1:0,zr:[v.dist-1.4,v.dist+1.4],...paletteUniform(s.colors)});
   gl.drawElements(gl.TRIANGLES,mesh.idx.length,gl.UNSIGNED_INT,0);gl.bindVertexArray(null);return kit.canvas;
  }};
}
