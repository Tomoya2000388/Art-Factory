import {createGL,PALETTE,paletteUniform,rgb} from '../../../Shared/studio/glkit.js?v=20261231-14';
import {readMask} from '../../../Shared/studio/mask.js?v=20261229-3';
import {buildNetwork} from './network.js?v=20261231-14';
const SWAY=`uniform float sway,swayT;vec3 bend(vec3 p){return p+sway*vec3(sin(p.y*2.1+swayT+p.z),sin(p.x*1.7+swayT*1.+1.3),sin(p.x*1.3+p.y+swayT+4.))*.06;}`;
const VS=`layout(location=0) in vec4 a;layout(location=1) in vec4 b;layout(location=2) in vec4 t;layout(location=3) in vec4 m;
uniform mat4 vp;uniform vec3 eye;uniform float grow,fade,thick,thin,px;uniform int exitMode;${SWAY}
out vec2 q;out float along,L,ra,rb,dep,born;out vec3 P,Vx,Vy,Vz;flat out vec4 M;
void main(){float g=grow;if(exitMode==0)g*=1.-fade;float k=clamp((g-t.x)/max(1e-4,t.y-t.x),0.,1.);
 vec3 A=bend(a.xyz),B=bend(b.xyz);B=mix(A,B,k);
 float age=clamp((g-t.x)*2.2+.12,0.,1.),z=exitMode==2?1.-fade:1.;ra=(thin+thick*a.w*age)*z;rb=(thin+thick*b.w*clamp((g-t.y)*2.2+.12,0.,1.))*z;if(exitMode==1&&t.x<fade*1.02)k=0.;
 vec3 d=B-A;float l=length(d);vec3 x=l>1e-5?d/l:vec3(1,0,0),v=normalize(eye-(A+B)*.5),y=normalize(cross(v,x)+vec3(1e-6));vec3 zc=cross(x,y);
 vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);float R=max(ra,rb)+px;vec3 p=mix(A-x*R,B+x*R,c.x)+y*(c.y*2.-1.)*R;q=vec2(mix(-R,l+R,c.x),(c.y*2.-1.)*R);L=l;along=c.x;dep=mix(t.z,mix(t.z,t.w,k),clamp(q.x/max(l,1e-5),0.,1.));born=t.x;P=p;Vx=x;Vy=y;Vz=zc;M=m;
 gl_Position=k<=0.||g<=t.x?vec4(2,2,2,1):vp*vec4(p,1);}`;
const FS=`in vec2 q;in float along,L,ra,rb,dep,born;in vec3 P,Vx,Vy,Vz;flat in vec4 M;out vec4 o;
uniform float px,pulse,pulseLen,pulseW,flow,maxDep,neon,shine,rootGlow,grow;uniform int colorBy,look,depthOut;uniform vec3 light,pulseC;uniform vec2 zr;uniform vec3 eye;${PALETTE}
void main(){float h=clamp(q.x/max(L,1e-5),0.,1.),r=mix(ra,rb,h),d=length(q-vec2(h*L,0));float e=max(fwidth(d),1e-5),cov=clamp((r-d)/e+.5,0.,1.);if(cov<.02)discard;
 if(depthOut==1){o=vec4(vec3(clamp((zr.y-distance(eye,P))/(zr.y-zr.x),0.,1.)),cov);return;}
 float s=clamp(q.y/r,-1.,1.);vec3 n=Vy*s+Vz*sqrt(max(0.,1.-s*s));
 float key=colorBy==0?dep/maxDep:colorBy==1?born:colorBy==2?M.x:1.-clamp((r-.002)*22.,0.,1.);vec3 base=palette(key);base*=base;
 float dl=max(0.,dot(n,light)),sp=pow(max(0.,dot(reflect(-light,n),vec3(0,0,1))),30.);
 vec3 c=look==0?base:look==1?base*(.22+1.1*dl)+sp*shine:base*(.25+1.3*pow(1.-abs(s),1.2));
 float w=fract((dep-flow+M.x*pulseLen*pulseW)/pulseLen),pp=exp(-pow(min(w,1.-w)*pulseLen/.11,2.));c+=pulseC*pulseC*pp*pulse*2.2+base*neon;
 c+=base*rootGlow*exp(-dep*2.5)*1.6+pulseC*pulseC*smoothstep(.05,0.,grow-born)*step(grow,.999)*1.2;
 o=vec4(sqrt(clamp(c/(1.+max(0.,max(c.r,max(c.g,c.b))-1.)*.5),0.,1.)),cov);}`;
const DV=`layout(location=0) in vec4 a;uniform mat4 vp;uniform float size,grow,H,tw,root,fade;${SWAY}out float on;out float k;void main(){k=a.w<0.?1.:0.;on=a.w<0.?1.:step(grow,a.w)*(1.-fade);gl_Position=vp*vec4(bend(a.xyz),1);float s=a.w<0.?root*(1.-fade)*clamp(grow*6.+.2,0.,1.):size*(.6+.4*sin(tw+float(gl_VertexID)*2.4));gl_PointSize=min(H*s/gl_Position.w,250.);if(on<=0.||s<=0.)gl_Position=vec4(2,2,2,1);}`;
const DF=`in float on;in float k;out vec4 o;uniform vec3 col,rc;uniform vec3 light;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float d=length(p);float e=fwidth(d);float c=clamp((1.-d)/e,0.,1.);if(c<.02)discard;vec3 n=vec3(p,sqrt(max(0.,1.-d*d)));vec3 b=k>.5?rc*(.35+.9*max(0.,dot(n,light)))+pow(max(0.,dot(n,normalize(light+vec3(0,0,1)))),40.)*.6:col;o=vec4(min(b,1.),c);}`;
export function createEngine(api){
 const kit=createGL(undefined,{antialias:true}),{gl}=kit,line=kit.program(FS,VS),dot=kit.program(DF,DV),va=gl.createVertexArray(),vb=gl.createBuffer(),da=gl.createVertexArray(),db=gl.createBuffer();
 gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(i,1)}
 gl.bindVertexArray(da);gl.bindBuffer(gl.ARRAY_BUFFER,db);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
 const KEYS=['seed','space','food','nutrients','from','seeds','step','reach','kill','wander','angle','stiff','gravity','murray','join','maxNodes','obstacle'];
 let W=1920,H=1080,key='',net=null,mask=null,maskKey='';
 function brightness(){const f=api.sources.food;if(!f)return null;const c=document.createElement('canvas'),w=320,h=Math.round(320*H/W);c.width=w;c.height=h;const g=c.getContext('2d');const k=Math.min(w/f.w,h/f.h)*.92;g.drawImage(f.el,(w-f.w*k)/2,(h-f.h*k)/2,f.w*k,f.h*k);const d=g.getImageData(0,0,w,h).data;return (u,v)=>{const i=(Math.min(h-1,v*h|0)*w+Math.min(w-1,u*w|0))*4;return d[i+3]/255*(.04+.96*Math.max(d[i],d[i+1],d[i+2])/255)}}
 function rebuild(s){
  const b=s.space==='flat'?api.sources.building:null,mk=b?b.version+'|'+W+'x'+H:'';if(mk!==maskKey){maskKey=mk;mask=b?readMask(b.el,1080*W/H,1080):null}
  const k=KEYS.map(x=>s[x]).join()+mk+(api.sources.food?.version||0)+W/H;if(k===key)return;key=k;net=buildNetwork(s,W/H,mask,s.space==='flat'?brightness():null);
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,net.seg,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,db);gl.bufferData(gl.ARRAY_BUFFER,net.dots,gl.STATIC_DRAW);
 }
 return {canvas:kit.canvas,get net(){return net},resize(w,h){W=w;H=h;kit.resize(w,h)},
  render(s,m){
   rebuild(s);const v=m.view(),TAU=Math.PI*2,ly=s.lightYaw*Math.PI/180,lp=s.lightPitch*Math.PI/180;
   let grow=s.play==='endless'?Math.min(1,m.t/Math.max(.1,s.inSec)):m.enter;grow=s.ease?grow*grow*(3-2*grow):grow;
   const light=[Math.sin(ly)*Math.cos(lp),Math.sin(lp),Math.cos(ly)*Math.cos(lp)],pc=rgb(s.pulseColor),swayT=m.phase('sway',s.swaySpeed*1.2),px=1.2*4/H,common={vp:v.vp,eye:v.eye,grow:grow*1.001,fade:m.exit,sway:s.sway,swayT,light};
   kit.bind(null);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.depthFunc(gl.LEQUAL);
   gl.bindVertexArray(va);line.use({...common,thick:s.thick/100,thin:s.thin/1000,px,exitMode:{tips:0,root:1,thin:2}[s.exitStyle],pulse:s.pulse,pulseLen:s.pulseGap,pulseW:s.pulseRandom?1:0,flow:m.phase('pulse',s.pulseSpeed*TAU/s.pulseGap)/TAU*s.pulseGap,maxDep:Math.max(.1,net.maxDepth),neon:s.neon,shine:s.shine,rootGlow:s.rootGlow,colorBy:{distance:0,birth:1,root:2,thick:3}[s.colorBy],look:{flat:0,tube:1,soft:2}[s.look],pulseC:pc,depthOut:m.output==='depth'?1:0,zr:[v.dist-2,v.dist+2],...paletteUniform(s.colors)});
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,net.seg.length/16);
   if(m.output!=='depth'&&(s.dot>0||s.rootSize>0)){gl.bindVertexArray(da);dot.use({...common,size:s.dot/250,root:s.rootSize/100,H:H*1.37,tw:m.phase('tw',2),col:pc,rc:rgb(s.colors[0])});gl.drawArrays(gl.POINTS,0,net.dots.length/4)}
   gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.bindVertexArray(null);return kit.canvas;
  }};
}
