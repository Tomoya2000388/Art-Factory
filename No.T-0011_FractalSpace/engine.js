// フラクタル空間：距離関数（Distance Estimator）をレイマーチングで描く
import {createGL,NOISE,PALETTE,paletteUniform} from '../No.0000_Home/studio/glkit.js?v=20261231-14';
export const SHAPES={bulb:'マンデルバルブ',box:'マンデルボックス',julia:'ジュリア集合',menger:'メンガー（KIFS）',tetra:'シェルピンスキー（KIFS）',apollo:'アポロニウス'};
const ids=Object.keys(SHAPES);
// 形と見せ方は定数として埋めこみ、組み合わせごとに別のプログラムにする。1本にまとめると、Windows（Direct3D）では変換が100秒以上終わらない
const FS=`in vec2 uv;out vec4 o;
uniform vec3 eye,right,up,back;uniform vec2 lens;const int shapeA=SHAPE_A,shapeB=SHAPE_B,mode=MODE;uniform int steps,shadeMode,iters;uniform float morph,power,boxScale,kScale,fold,twist,cell,travel,zoom,hole,eps,fog,ao,glowAmt,colorShift,colorSpread,shadowAmt,shine,reveal,dolly,roll;uniform vec4 jc;uniform vec3 light;uniform mat3 kr;uniform int depthOut;
${PALETTE}${NOISE}
vec4 trap;
float bulb(vec3 p){vec3 z=p;float dr=1.,r=0.;for(int i=0;i<iters;i++){r=length(z);if(r>2.)break;trap=min(trap,vec4(abs(z),r));float th=acos(clamp(z.z/r,-1.,1.))*power,ph=atan(z.y,z.x)*power;dr=pow(r,power-1.)*power*dr+1.;z=pow(r,power)*vec3(sin(th)*cos(ph),sin(ph)*sin(th),cos(th))+p;}return .5*log(max(r,1e-6))*r/dr;}
float mbox(vec3 p){float s=boxScale,e=s>0.?2.*(s+1.)/(s-1.):4.5;p*=e/1.15;vec3 z=p;float dr=1.;for(int i=0;i<iters+3;i++){z=clamp(z,-1.,1.)*2.-z;float r=dot(z,z);if(r<.25){z*=4.;dr*=4.;}else if(r<1.){z/=r;dr/=r;}z=z*s+p;dr=dr*abs(s)+1.;trap=min(trap,vec4(abs(z)*.25,r*.6));}return (length(z)-abs(s-1.))/dr*1.15/e;}
float julia(vec3 p){vec4 z=vec4(p,0);float d2=1.,m=dot(z,z);for(int i=0;i<iters+3;i++){d2*=4.*m;z=vec4(z.x*z.x-dot(z.yzw,z.yzw),2.*z.x*z.yzw)+jc;m=dot(z,z);trap=min(trap,vec4(abs(z.xyz),m));if(m>16.)break;}return .25*sqrt(m/d2)*log(m);}
float menger(vec3 p){float s=1.;p*=1.15;for(int i=0;i<iters-1;i++){p=kr*p;p=abs(p);if(p.x<p.y)p.xy=p.yx;if(p.x<p.z)p.xz=p.zx;if(p.y<p.z)p.yz=p.zy;p=p*kScale-vec3(1,1,1)*(kScale-1.)*fold;if(p.z<-.5*(kScale-1.)*fold)p.z+=(kScale-1.)*fold;s*=kScale;trap=min(trap,vec4(abs(p)*.5,dot(p,p)*.35));}vec3 q=abs(p)-1.;return (length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.))/s/1.15;}
float tetra(vec3 p){float s=1.;float k=kScale*.67+.0;p*=.95;for(int i=0;i<iters+3;i++){p=kr*p;if(p.x+p.y<0.)p.xy=-p.yx;if(p.x+p.z<0.)p.xz=-p.zx;if(p.y+p.z<0.)p.yz=-p.zy;p=p*k-vec3(1)*(k-1.)*fold;s*=k;trap=min(trap,vec4(abs(p)*.6,dot(p,p)*.4));}return (length(p)-1.1)/s/.95;}
float apollo(vec3 p){p*=1.;float s=1.;for(int i=0;i<iters;i++){p=-1.+2.*fract(.5*p+.5);float r=dot(p,p),k=(.9+fold*.35)/r;p*=k;s*=k;trap=min(trap,vec4(abs(p)*.5,r));}return .25*abs(p.y)/s;}
float one(int k,vec3 p){
 if(k==0)return bulb(p*1.05)/1.05;if(k==1)return mbox(p);if(k==2)return julia(p*1.1)/1.1;if(k==3)return menger(p);if(k==4)return tetra(p);
 return mode==1?apollo(p):max(apollo(p),length(p)-1.25);}
float shape(vec3 p){if(twist!=0.){float a=p.y*twist,c=cos(a),s=sin(a);p.xz=mat2(c,-s,s,c)*p.xz;}
 float d=one(shapeA,p);if(morph>.001&&shapeA!=shapeB){float e=one(shapeB,p);d=mix(d,e,morph);}return twist!=0.?d*.7:d;}
float map(vec3 p){
 trap=vec4(10);
 if(mode==1){float c=(shapeA==5&&shapeB==5)?0.:cell;if(c>0.)p=mod(p+c*.5,c)-c*.5;return shape(p);}
 if(mode==2){ // 同じ形を等比で入れ子にする。穴の中から次の形が現れ続ける
  float r=length(p),L=log(3.),k0=floor(log(max(r,1e-4))/L-zoom),d=1e9;vec4 best=vec4(10);
  for(int i=0;i<3;i++){float s=exp((k0+float(i)+zoom)*L);if(s<.02||s>40.)continue;trap=vec4(10);float e=shape(p/s)*s;vec3 a=normalize(vec3(0,0,1));float ax=dot(p,a),rad=length(p-a*ax);float cone=(hole*max(ax,-.0)-rad)*.8+hole*.12*s;e=max(e,cone);if(e<d){d=e;best=trap;}}
  trap=best;return d;}
 return shape(p);}
vec3 normal(vec3 p,float h){vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*h)+k.yyx*map(p+k.yyx*h)+k.yxy*map(p+k.yxy*h)+k.xxx*map(p+k.xxx*h));}
vec3 sky(vec3 d){return mix(vec3(.05,.06,.09),vec3(.45,.5,.6),smoothstep(-.4,1.,d.y))+vec3(1.4)*smoothstep(.72,.9,dot(d,light));}
void main(){
 vec2 q=(uv*2.-1.)*lens;float cr=cos(roll),sr=sin(roll);q=mat2(cr,-sr,sr,cr)*q;vec3 rd=normalize(right*q.x+up*q.y-back),ro=eye;
 if(mode==1){float hc=(shapeA==5&&shapeB==5)?1.:cell*.5;vec3 e=vec3(hc,hc,0);if(shapeA==5&&shapeB==5)e=vec3(0,0,0);ro=e+vec3(sin(travel*6.2832/ (hc*2.))*.12*hc,cos(travel*6.2832/(hc*2.))*.08*hc,-travel);}
 float t=0.,mx=mode==1?14.:mode==2?30.:length(eye)+3.,d=0.,near=1e9;int n=0;bool hit=false;
 if(mode==0){float b=dot(ro,rd),c=dot(ro,ro)-3.2,h=b*b-c;if(h<0.){o=vec4(0);return;}t=max(0.,-b-sqrt(h));}
 t+=mode==1?.02:0.;float hash=h21(gl_FragCoord.xy);
 for(int i=0;i<steps;i++){vec3 p=ro+rd*t;d=map(p);n=i;near=min(near,d/max(t,.1));if(d<eps*max(t,.05)){hit=true;break;}t+=d*.92;if(t>mx)break;}
 if(!hit&&d<eps*6.*t&&t<mx)hit=true;
 float st=float(n)/float(steps),halo=glowAmt*(exp(-near*22.)*.5+st*st*.8);vec3 gc=palette(.85);gc*=gc;
 if(mode==1)halo*=hit?.6:0.;
 if(!hit){float a=clamp(halo,0.,1.);if(depthOut==1){o=vec4(0,0,0,1);return;}o=vec4(sqrt(gc)*a,a)*reveal;return;}
 vec3 p=ro+rd*t;map(p);vec4 tr=trap;
 if(depthOut==1){float a=mode==0?length(eye)-1.4:0.,b=mode==0?length(eye)+1.2:mx*.6;o=vec4(vec3(clamp(1.-(t-a)/(b-a),0.,1.)),1);return;}
 float key=clamp(tr.w*.75+tr.x*.35,0.,1.);
 if(reveal<1.){float cut=fract(tr.x*1.7+tr.y*2.3+tr.w)*.55+.45*clamp(length(p)*.7,0.,1.);if(mode!=0)cut=.5*cut+.5*clamp(t/8.,0.,1.);if(cut>reveal*1.02){o=vec4(0);return;}halo+=smoothstep(.07,0.,reveal*1.02-cut)*2.;}
 vec3 N=normal(p,max(eps*t*1.5,2e-5));
 float occ=1.;{float s=0.,w=1.;for(int i=1;i<=4;i++){float h=.012*float(i*i)*(mode==0?1.:1.5);s+=(h-map(p+N*h))*w;w*=.7;}occ=clamp(1.-s*5.,0.,1.);}
 occ=mix(1.,occ*(1.-st*.6),ao);
 float sh=1.;if(shadowAmt>0.){float s=.01+eps*t*3.;for(int i=0;i<22;i++){float h=map(p+N*eps*t*3.+light*s);sh=min(sh,9.*h/s);if(h<.0004)break;s+=clamp(h,.01,.25);if(s>2.5)break;}sh=mix(1.,clamp(sh,0.,1.),shadowAmt);}
 vec3 base=paletteLoop(key*colorSpread+colorShift);base*=base;vec3 V=-rd;float nl=max(0.,dot(N,light)),nv=max(0.,dot(N,V)),fr=pow(1.-nv,4.);vec3 R=reflect(rd,N),c;
 if(shadeMode==1)c=mix(base,vec3(1),.05)*sky(R)*2.3*occ*(.5+.5*sh)+base*.08;
 else if(shadeMode==2)c=base*(pow(1.-nv,1.6)*1.8+.06)+gc*pow(st,1.5)*1.5;
 else if(shadeMode==3){float l=nl*sh*.8+.2*occ;c=base*(l>.55?1.:l>.25?.55:.22);c*=smoothstep(.12,.3,nv);}
 else c=base*(nl*sh*1.7+(.18+.32*(N.y*.5+.5))*occ)+sky(R)*fr*.28*occ*mix(vec3(1),base,.6);
 c+=vec3(1)*pow(max(0.,dot(R,light)),40.)*sh*shine*1.4;
 c+=gc*halo;float f=exp(-max(0.,t-(mode==0?length(eye)-1.:0.))*fog*(mode==0?1.2:.55));float a=mix(1.,f,1.);if(mode!=0)a*=smoothstep(mx,mx*.6,t);
 c=c*(1.+c*.1)/(1.+c*.35);c=sqrt(clamp(c,0.,1.));o=vec4(c*a,a);}`;
export function createEngine(){
 const kit=createGL(),progs={},prog=(a,b,m)=>progs[[a,b,m]]??=kit.program(FS.replace("SHAPE_A",a).replace("SHAPE_B",b).replace("MODE",m));let W=1920,H=1080,scale=.6,slow=0,last=0;
 const rot=(x,y)=>{const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y);return new Float32Array([c,b*d,-a*d,0,a,b,d,-b*c,a*c])};
 return {canvas:kit.canvas,get scale(){return scale},set scale(v){scale=v},resize(w,h){W=w;H=h},
  render(s,m){
   // プレビューは、描画の速さに合わせて細かさを自動で変える。書き出しは必ず設定どおりの細かさ
   const k=m.recording?s.aa:scale*Math.min(1,1920/W);const now=performance.now(),gap=now-last;last=now;
   if(!m.recording&&s.auto&&gap<400){slow=slow*.9+gap*.1;if(slow>42){scale=Math.max(.25,scale*.96)}else if(slow<22)scale=Math.min(1,scale*1.01)}
   if(!s.auto&&!m.recording)scale=1;
   // 1%きざみの変化でcanvasを作り直し続けないよう、8画素単位にそろえる
   const w=Math.max(16,Math.round(W*k/64)*64),h=Math.max(16,Math.round(w*H/W));if(kit.canvas.width!==w||kit.canvas.height!==h)kit.resize(w,h);
   const v=m.view(),a=m.phase('anim',Math.PI*2/s.animSec),b=s.animAmt,mv=s.morphAuto?m.wave('morph',s.morphSec):s.morph,cell=s.cell,period=s.shape==='apollo'&&s.shape2==='apollo'?2:cell;
   const travel=m.phase('fly',s.speed*Math.PI*2/period)*period/(Math.PI*2),z=m.phase('zoom',s.speed*Math.PI*.6)/(Math.PI*2);
   const grow=(1-Math.pow(1-m.enter,3))*(1-m.exit*m.exit),ly=s.lightYaw*Math.PI/180,lp=s.lightPitch*Math.PI/180;
   const eye=s.mode==='zoom'?[0,0,1]:v.eye;
   kit.pass(prog(ids.indexOf(s.shape),ids.indexOf(s.shape2),{object:0,flight:1,zoom:2}[s.mode]),{eye,right:v.right,up:v.up,back:v.back,lens:[v.tan*v.aspect*s.wide,v.tan*s.wide],steps:s.steps,iters:s.iters,shadeMode:Number(s.finish),
    morph:mv,power:s.power+Math.sin(a)*b*2,boxScale:s.boxScale+Math.sin(a)*b*.25,kScale:s.kScale,fold:s.fold+Math.sin(a)*b*.06,twist:s.twist,cell,travel,zoom:z,hole:s.hole,
    eps:s.detail/1000/Math.max(.5,H/1080),fog:s.fog,ao:s.ao,glowAmt:s.halo,colorShift:s.colorShift+m.phase('hue',s.hueSpeed*Math.PI*.2)/(Math.PI*2),colorSpread:s.colorSpread,shadowAmt:s.shadow,shine:s.shine,reveal:grow,roll:m.phase('roll',s.roll*.5),
    jc:[s.jx+Math.cos(a)*b*.12,s.jy+Math.sin(a)*b*.12,s.jz+Math.sin(a+1)*b*.1,s.jw],light:[Math.sin(ly)*Math.cos(lp),Math.sin(lp),Math.cos(ly)*Math.cos(lp)],kr:rot((s.rx+Math.sin(a)*b*14)*Math.PI/180,(s.ry+Math.cos(a)*b*14)*Math.PI/180),depthOut:m.output==='depth'?1:0,...paletteUniform(s.colors)});
   return kit.canvas;
  }};
}
