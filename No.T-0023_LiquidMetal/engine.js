// 液体金属。SDF（距離関数）を足し合わせた形を、レイマーチングで1画素ずつ描く
import {rng,distanceField,lin} from './gl.js?v=20261231-12';
const TAU=Math.PI*2,MAX=24;
const FS=`in vec2 uv;out vec4 o;
uniform vec4 balls[${MAX}];uniform int count,form,envType,bounce;uniform sampler2D shape;uniform vec2 shapeScale;
uniform vec3 eye,right,up,fwd;uniform vec2 lens;uniform float k,phase,ripple,rippleFreq,amount,thick,rough,film,far,pxCone,height,envTurn,fres;
uniform vec3 bones[16];uniform float boneR[15];uniform vec3 metal,cA,cB,cC;uniform float dentAmt;
float smin(float a,float b,float s){float h=max(s-abs(a-b),0.)/s;return min(a,b)-h*h*h*s/6.;}
float seg(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float waves(vec3 p){float t=phase*6.28318;p*=rippleFreq;
 return (sin(p.x*1.7+p.y*.9+t*2.)+sin(p.y*2.1-p.z*1.3+p.x*.4-t*3.)+sin(p.z*1.9+p.x*2.3+t)*.8+sin((p.x-p.y)*3.7+t*4.)*.35)*.3;}
float flatShape(vec3 p){
 vec2 q=p.xy*shapeScale+.5;float d=texture(shape,clamp(q,0.,1.)).r;vec2 e=max(abs(p.xy)-.5/shapeScale,0.);d+=length(e);
 float z=abs(p.z)-thick,r=min(thick,.16);vec2 w=vec2(d+r,z+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
float body(vec3 p){
 float d=length((p-bones[0])*vec3(1.1,.92,1.))-.3;
 const ivec2 L[14]=ivec2[14](ivec2(0,1),ivec2(1,2),ivec2(2,3),ivec2(1,4),ivec2(4,5),ivec2(5,6),ivec2(1,7),ivec2(7,8),ivec2(8,9),ivec2(3,10),ivec2(10,11),ivec2(3,12),ivec2(12,13),ivec2(4,7));
 for(int i=0;i<14;i++)d=smin(d,seg(p,bones[L[i].x],bones[L[i].y],boneR[i]),.16);
 return d;}
float map(vec3 p){
 float d=1e5;
 if(form==1||form==5)d=flatShape(p)+(1.-amount)*.9;
 else if(form==2){float b=length(p)-4.;d=b>.5?b:body(p)+(1.-amount)*.8;}
 else if(form==3){float a=atan(p.z,p.x);vec2 q=vec2(length(p.xz)-1.35,p.y);float s=a*1.5+phase*6.28318;q=mat2(cos(s),-sin(s),sin(s),cos(s))*q;vec2 w=abs(q)-vec2(.34,.05);d=(length(max(w,0.))+min(max(w.x,w.y),0.)-.13)*.8;}
 else if(form==4)d=p.y+1.15;
 float w=ripple>0.&&d<1.?waves(p)*ripple:0.;
 for(int i=0;i<count;i++){float b=length(p-balls[i].xyz)-balls[i].w;d=smin(d,b,k);}
 return d-w*.5;
}
vec3 normal(vec3 p,float e){vec2 h=vec2(1,-1)*e;return normalize(h.xyy*map(p+h.xyy)+h.yyx*map(p+h.yyx)+h.yxy*map(p+h.yxy)+h.xxx*map(p+h.xxx));}
float box(vec3 d,vec3 c,vec3 u,vec2 s){float z=dot(d,c);if(z<=0.)return 0.;vec3 v=normalize(cross(c,u));u=cross(v,c);vec2 q=vec2(dot(d,v),dot(d,u))/z;float e=.015+rough*.6;vec2 a=smoothstep(s+e,s-e*.6,abs(q));return a.x*a.y;}
vec3 env(vec3 d){
 float c=cos(envTurn),s=sin(envTurn);d.xz=mat2(c,-s,s,c)*d.xz;float y=d.y;vec3 r;
 if(envType==0){ // スタジオ
  r=mix(vec3(.015,.016,.02),vec3(.16,.17,.19),smoothstep(-.9,.9,y));r+=vec3(.42)*exp(-abs(y+.02)*(9.-rough*7.));
  r+=3.2*box(d,normalize(vec3(-.8,.75,.7)),vec3(0,1,0),vec2(.5,.32));r+=2.2*box(d,normalize(vec3(1.,.15,.55)),vec3(0,1,0),vec2(.13,.9));
  r+=1.4*box(d,normalize(vec3(-.2,.3,-1.)),vec3(0,1,0),vec2(1.1,.1));r+=1.1*box(d,normalize(vec3(.1,-1.,.4)),vec3(1,0,0),vec2(.35,.7));
 }else if(envType==1){ // 夕景
  r=mix(vec3(.9,.28,.08),vec3(.05,.1,.32),smoothstep(-.02,.7,y));r=mix(vec3(.03,.02,.035),r,smoothstep(-.06-rough*.3,.04+rough*.3,y));
  float a=max(dot(d,normalize(vec3(.5,.14,-.8))),0.);r+=vec3(5.,2.3,.8)*pow(a,mix(260.,8.,rough))+vec3(.9,.35,.1)*pow(a,6.);r+=vec3(1.4,1.,.9)*box(d,normalize(vec3(-.6,.9,.6)),vec3(0,1,0),vec2(.5,.2));
 }else if(envType==2){ // 選んだ色の照明
  r=cA*.05+vec3(.01);r+=cA*3.*box(d,normalize(vec3(-1.,.3,.5)),vec3(0,1,0),vec2(.22,1.1));r+=cB*3.*box(d,normalize(vec3(1.,.2,.4)),vec3(0,1,0),vec2(.22,1.1));
  r+=cC*2.6*box(d,normalize(vec3(0.,1.,.25)),vec3(1,0,0),vec2(.18,1.2));r+=mix(cA,cB,.5+.5*sin(d.x*3.))*.5*exp(-abs(y)*7.);r+=vec3(1.2)*box(d,normalize(vec3(.1,.5,1.)),vec3(0,1,0),vec2(.28,.05));
 }else{ // しま模様
  float b=8.+0.*y,f=abs(fract((d.y+d.x*.25)*b*.5)-.5)*2.;r=vec3(smoothstep(.5-.04-rough*.4,.5+.04+rough*.4,f))*mix(.35,2.,smoothstep(-.6,.8,y))+.02;
 }
 return r;
}
vec3 thin(float c){float d=film*(620.+260.*sin(c*2.));vec3 p=6.28318*2.*1.4*d*sqrt(1.-(1.-c*c)/1.96)/vec3(640.,540.,450.);return .5-.5*cos(p);}
vec3 shade(vec3 p,vec3 rd,vec3 n){
 float c=clamp(-dot(rd,n),0.,1.);vec3 r=reflect(rd,n),F=metal+(1.-metal)*pow(1.-c,5.)*fres,L=env(r);
 if(bounce==1){float t=.05;for(int i=0;i<22;i++){float d=map(p+n*.02+r*t);if(d<.004){vec3 q=p+n*.02+r*t,m=normal(q,.004);L=env(reflect(r,m))*metal*.85;break;}t+=max(d,.012);if(t>3.)break;}}
 float ao=clamp(.35+.65*map(p+n*.22)/.22,0.,1.);vec3 col=L*F*ao;
 if(film>0.)col*=mix(vec3(1),thin(c)*1.7,.85*min(1.,film*2.));
 return col;
}
void main(){
 vec2 q=uv*2.-1.;vec3 ro=eye,rd;
 if(form==5){ro=vec3(q.x*lens.x/lens.y,q.y,3.);rd=vec3(0,0,-1);}
 else rd=normalize(fwd+right*q.x*lens.x+up*q.y*lens.y);
 float t=form==5?1.2:max(.05,length(eye)-far),end=form==5?4.2:form==4?26.:length(eye)+far,best=1e5,bt=t,d=0.;bool hit=false;
 for(int i=0;i<110;i++){
  d=map(ro+rd*t);float px=form==5?pxCone:pxCone*t;
  if(d<px*.35){hit=true;break;}
  float s=d/px;if(s<best){best=s;bt=t;}
  t+=d*.86;if(t>end)break;
 }
 if(!hit&&t<end&&d<.02)hit=true;
 float a=hit?1.:clamp(1.-best*.9,0.,1.);if(!hit)t=bt;
 if(a<=0.){o=vec4(0);return;}
 vec3 p=ro+rd*t,n=normal(p,max(.0015,pxCone*2.));
 vec3 view=form==5?normalize(vec3(p.xy*.22,-1.)):rd;
 if(form==4)a*=smoothstep(26.,9.,t);
 if(height>.5){o=vec4(vec3(clamp(form==5||form==1?(p.z+.4)/.8:(length(eye)+2.-t)/4.,0.,1.))*a,a);return;}
 o=vec4(shade(p,view,n)*a,a);
}`;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export const FORMS={drops:0,text:1,human:2,ring:3,pool:4,wall:5};
export function createEngine(G,api){
 const prog=G.program(FS);let shapeTex=null,key='',targets=[],data=new Float32Array(MAX*4);
 // 距離の絵を少しぼかし、映り込みに段が出ないようにする
 function soften(d,w,h,n){let a=d,b=new Float32Array(w*h);for(let k=0;k<n;k++){for(let y=0;y<h;y++)for(let x=0;x<w;x++){let s=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)s+=a[Math.min(h-1,Math.max(0,y+j))*w+Math.min(w-1,Math.max(0,x+i))]*(i?1:2)*(j?1:2);b[y*w+x]=s/16}[a,b]=[b,a]}return a}
 function setShape(s){
  const wall=s.form==='wall',b=api.building,id=wall?'b'+(b?.version||0)+api.size:'s'+api.shape?.version;if(id===key)return;key=id;
  let w=512,h=288,sdf,scale;
  if(wall){
   const asp=api.size[0]/api.size[1];w=Math.round(Math.min(1024,512*Math.max(1,asp/1.78)));h=Math.round(w/asp);const a=new Float32Array(w*h);
   if(b)for(let y=0;y<h;y++)for(let x=0;x<w;x++)a[y*w+x]=b.wall[Math.floor((y+.5)/h*b.h)*b.w+Math.floor((x+.5)/w*b.w)];
   else for(let y=0;y<h;y++)for(let x=0;x<w;x++)a[y*w+x]=x>w*.06&&x<w*.94&&y>h*.1&&y<h*.9?1:0;
   sdf=distanceField(a,w,h);const u=2/h;for(let i=0;i<w*h;i++)sdf[i]*=u;scale=[1/(2*asp),.5];targets=pick(a,w,h,2*asp,2);
  }else{sdf=Float32Array.from(api.shape.sdf);const u=5/w;for(let i=0;i<w*h;i++)sdf[i]*=u;scale=[1/5,1/(5*h/w)];targets=pick(api.shape.alpha,w,h,5,5*h/w)}
  sdf=soften(sdf,w,h,wall?2:4);const up=new Float32Array(w*h);for(let y=0;y<h;y++)up.set(sdf.subarray(y*w,(y+1)*w),(h-1-y)*w);
  if(shapeTex)G.gl.deleteTexture(shapeTex.tex);shapeTex=G.texture(w,h,{fmt:G.linear32?'r32f':'r16f',data:up});shapeTex.scale=scale;
 }
 function pick(a,w,h,W,H){const r=rng(5),out=[];for(let i=0;i<20000&&out.length<MAX;i++){const x=Math.floor(r()*w),y=Math.floor(r()*h);if(a[y*w+x]<.6)continue;const p=[(x/w-.5)*W,(.5-y/h)*H,0];if(out.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>.35*(1-i/20000)*Math.min(1,W/5)))out.push(p)}while(out.length<MAX)out.push([0,0,0]);return out}
 // 人のかたちの関節。歩く・踊る・漂うを1周でくり返す
 function pose(s,p){
  const t=p*TAU*Math.max(1,Math.round(s.sec/2.4)),S=Math.sin,C=Math.cos,o=[],add=(a,l,x,y,z=0)=>{const m=Math.hypot(x,y,z)||1;o.push([a[0]+x/m*l,a[1]+y/m*l,a[2]+z/m*l]);return o.at(-1)};
  const dance=s.pose==='dance',walk=s.pose==='walk',bob=(walk?.06*Math.abs(C(t)):dance?.09*S(t*2):.05*S(t))+.0,hip=[dance?.12*S(t):0,-.12+bob,0];
  const tw=dance?.35*S(t):walk?.12*S(t):.05*S(t),neck=[hip[0]*.4-tw*.2,hip[1]+1.02,0],head=[neck[0]-tw*.1,neck[1]+.42,.03];
  o.push(head,neck,[(hip[0]+neck[0])/2,hip[1]+.45,.03],hip);
  const arm=sd=>{const sh=add(neck,.42,sd,-.12,sd*tw);let a,e;
   if(walk){const w=S(t)*sd;a=[sd*.18,-1,-w*.7];e=[sd*.05,-.75,.45-w*.5]}
   else if(dance){const w=S(t+sd);a=[sd,.35+w*.8,.3*C(t)];e=[sd*(.4+.4*C(t*2+sd)),.9+w*.4,.35]}
   else{a=[sd,-.35+.25*S(t+sd),.1];e=[sd*.8,.1+.35*S(t+sd*.6),.25]}
   const el=add(sh,.55,...a);add(el,.52,...e)};
  arm(-1);arm(1);
  const leg=sd=>{const w=S(t)*sd,h=[hip[0]+sd*.17,hip[1]-.08,0];let a,e;if(walk){a=[sd*.05,-1,w*.6];e=[0,-1,Math.min(0,-.25+w*.45)-.05]}else if(dance){a=[sd*(.3+.12*S(t)),-1,.25*w];e=[sd*.05,-1,-.2]}else{a=[sd*.2,-1,.1*w];e=[sd*.12,-1,-.12+.08*w]}const kn=add(h,.72,...a);add(kn,.72,...e)};
  leg(-1);leg(1);while(o.length<16)o.push([0,0,0]);return o; // 0頭 1首 2胸 3腰 4-6左腕 7-9右腕 10-11左脚 12-13右脚
 }
 const RAD=[.1,.24,.22,.13,.105,.08,.13,.105,.08,.17,.12,.17,.12,.15,.1];
 function place(s,p,pulse,bones){
  const r=rng(s.seed),n=s.count,form=s.form,morph=['text','human','wall'].includes(form);
  // 集まる→形を保つ→ほどける。holdが大きいほど長く形を保つ
  let gather=0;if(morph){if(s.hold>=1)gather=1;else{const e=(1-s.hold)/2,x=Math.min(p,1-p)*2;gather=smooth((x-e*.55)/(e*1.1+.05))}}
  const asp=api.size[0]/api.size[1],W=form==='wall'?asp:2.3,H=form==='wall'?1:1.35;
  for(let i=0;i<MAX;i++){
   const a=r(),b=r(),c=r(),d=r(),e=r(),f=r(),n1=1+Math.floor(a*2),n2=1+Math.floor(b*3),q=k=>TAU*k;let x,y,z,R=s.size*(1-s.vary+s.vary*(.35+1.3*c));
   if(s.motion==='orbit'){const g=q(p*(1+(i%2))+a),l=(.35+1.5*b)*s.spread;x=Math.cos(g)*l;z=Math.sin(g)*l;y=Math.sin(q(p*n2+d))*.7*s.spread*(e-.2)}
   else if(s.motion==='split'){const pair=i>>1,g=.5-.5*Math.cos(q(p*2+pair*.17)),dir=(i%2?1:-1)*g*.75,an=pair*2.4+d*.2,l=pair?(.6+.32*Math.sqrt(pair))*s.spread:0;x=Math.cos(an)*l+Math.cos(an*2.3)*dir*s.spread;y=Math.sin(an)*l*.75+Math.sin(an*2.3)*dir*s.spread;z=Math.sin(pair*4.1)*.4;R*=1.05-.18*g}
   else if(s.motion==='rise'){const g=(p*n1+a)%1;x=(b*2-1)*W*.62*s.spread+Math.sin(q(p*n2+c))*.12;z=(d-.5)*1.1;y=-2.1+g*4.2;R*=Math.sin(Math.min(1,g*1.25)*Math.PI*.5+.12)*Math.min(1,(1-g)*7)}
   else if(s.motion==='pulse'){const g=.5+.5*Math.cos(q(p*2)),an=i*2.39996,yy=1-2*(i+.5)/n,l=Math.sqrt(Math.max(0,1-yy*yy)),m=(.35+1.15*g)*s.spread;x=Math.cos(an)*l*m;z=Math.sin(an)*l*m;y=yy*m}
   else{x=(Math.sin(q(p*n1+a))*.7+Math.sin(q(p*n2+c))*.4)*1.5*s.spread;y=(Math.sin(q(p*n2+b))*.6+Math.cos(q(p*n1+d))*.4)*1.05*s.spread;z=(Math.sin(q(p*n1+e))+Math.sin(q(p*2+f))*.4)*.65*s.spread}
   if(form==='pool'){if(s.motion==='rise')y=y*.62+.1;else y=y*.55-.15}
   if(form==='wall'){x*=asp/2.4;y*=.62;z=z*.12+.05;R*=.55}
   if(morph&&gather>0){
    const tg=form==='human'?bones[i%14]:targets[i%targets.length],g=smooth(gather*1.5-i/n*.5),lag=1-g;
    x=x*lag+tg[0]*g;y=y*lag+tg[1]*g+Math.sin(g*Math.PI)*.15*(d-.5);z=z*lag+tg[2]*g;R*=1-(form==='human'?.8:.72)*g;if(s.hold>=1&&g>.99)R*=.6;
   }
   R*=1+pulse*.35;data[i*4]=x;data[i*4+1]=y;data[i*4+2]=z;data[i*4+3]=Math.max(.001,R);
  }
  return morph?smooth(gather*1.25-.2):1;
 }
 return {render(s,{phase,frame,target,w,h,output}){
  setShape(s);const pulse=api.pulse(frame),bones=pose(s,phase),amount=place(s,phase,pulse,bones),cam=api.view(frame),pal=s.colors.map(lin),at=i=>pal[i%pal.length],wall=s.form==='wall';
  const lens=wall?[w/h,1]:[cam.aspect/cam.k,1/cam.k];
  G.pass(prog,target,{balls:data,count:s.count,form:FORMS[s.form],envType:{studio:0,sunset:1,color:2,stripe:3}[s.env],bounce:s.bounce?1:0,shape:shapeTex,shapeScale:shapeTex.scale,eye:cam.eye,right:cam.right,up:cam.up,fwd:cam.fwd,lens,
   k:Math.max(.02,s.tension*(wall?.55:1)),phase,ripple:s.ripple*(1+pulse*1.5)*(wall?.35:1),rippleFreq:s.rippleFreq*(wall?2.2:1),amount,thick:wall?s.thick*.35:s.thick,rough:s.rough,film:s.film,far:s.form==='pool'?40:4.6,pxCone:wall?2/h:lens[1]*2/h,height:output==='height'?1:0,envTurn:s.envTurn*Math.PI/180+(s.envSpin?phase*TAU*s.envSpin:0),fres:1,
   bones:bones.flat(),boneR:RAD.map(r=>r*s.build),metal:lin(s.metal),cA:at(0),cB:at(1),cC:at(2)});
 }};
}
