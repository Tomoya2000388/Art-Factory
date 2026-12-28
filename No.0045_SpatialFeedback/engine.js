// 1コマ前（または数コマ前）の絵を少し変形して、その上に素材を重ねる。これを毎コマくり返す
import {createGL,NOISE,PALETTE,paletteUniform} from '../No.0000_Home/studio/glkit.js?v=20261229-3';
const TAU=Math.PI*2,RAD=Math.PI/180;
export const SHAPES={ring:'輪',poly:'多角形',star:'星',bars:'線',dots:'回る点',frame:'画面の枠',sparks:'火花',wave:'波線',picture:'画像・動画',text:'文字'};
export const WARPS={none:'なし',swirl:'渦',flow:'流れ',ripple:'波紋',lens:'レンズ',pinch:'十字に引く',invert:'内外の反転'};
const COMMON=`uniform float asp;const float TAU=6.2831853;mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}`;
const STEP=`in vec2 uv;out vec4 o;${COMMON}${NOISE}${PALETTE}
uniform sampler2D prev,prevG,prevB,meter,pic,txt;uniform int split,shape,warp,mode,edge,hasPic;uniform vec2 center,shift,src,px,picFit,drift;uniform float zoom,ang,warpAmt,warpFreq,warpPh,mirror,soft,hue,sat,gain,contrast,fade,limit,autoLevel,target,size,thick,sides,spin,pulse,colPh,colSpread,srcGain,fill,dustSeed,keep;
vec2 back(vec2 p){p-=center;
 if(mirror>1.){float r=length(p),s=TAU/mirror,a=mod(atan(p.y,p.x)+s*.5,s)-s*.5;p=r*vec2(cos(abs(a)),sin(abs(a)));}
 float r=length(p);
 if(warp==1)p=rot(-warpAmt*.12*exp(-r*r*warpFreq*.35))*p;
 else if(warp==2){vec2 q=p*warpFreq+drift;float e=.05;float n=vnoise(q),nx=vnoise(q+vec2(e,0)),ny=vnoise(q+vec2(0,e));p-=vec2(ny-n,n-nx)/e*warpAmt*.014;}
 else if(warp==3)p-=p/max(r,1e-3)*sin(r*warpFreq*5.-warpPh)*warpAmt*.012;
 else if(warp==4)p*=1.+warpAmt*.05*(r*r-.45);
 else if(warp==5)p*=vec2(1.-warpAmt*.02,1.+warpAmt*.02);
 else if(warp==6)p=mix(p,p/max(dot(p,p),.02)*.5,clamp(abs(warpAmt),0.,1.));
 return rot(-ang)*p/zoom+center-shift;}
vec2 toUv(vec2 p){vec2 u=p/vec2(asp,1)*.5+.5;if(edge==1)u=abs(mod(u+1.,2.)-1.);else if(edge==2)u=fract(u);return u;}
vec4 tap(sampler2D t,vec2 u){if(edge==0){vec2 e=smoothstep(vec2(-.002),vec2(.002),u)*smoothstep(vec2(-.002),vec2(.002),1.-u);return texture(t,u)*e.x*e.y;}return texture(t,u);}
vec4 take(sampler2D t,vec2 u){vec4 c=tap(t,u);if(soft!=0.){vec2 d=px*1.25;vec4 b=(tap(t,u+vec2(d.x,0))+tap(t,u-vec2(d.x,0))+tap(t,u+vec2(0,d.y))+tap(t,u-vec2(0,d.y)))*.25;c=soft>0.?mix(c,b,soft):max(vec4(0),c+(c-b)*-soft*1.6);}return c;}
vec3 turnHue(vec3 c,float a){const vec3 k=vec3(.57735);float s=sin(a),q=cos(a);return c*q+cross(k,c)*s+k*dot(k,c)*(1.-q);}
float line(float d,float w){return smoothstep(w+px.y*1.5,w-px.y*1.5,d);}
vec4 source(vec2 p){vec2 q=rot(-spin)*(p-src);float r=length(q),a=atan(q.y,q.x),w=thick*.12,d=1e3,m=0.,t=a/TAU;
 if(shape==0){d=r-size;}
 else if(shape==1||shape==2){float s=TAU/sides,b=mod(a+s*.5,s)-s*.5;if(shape==1)d=r*cos(b)-size*cos(s*.5);else{vec2 v=r*vec2(cos(b),abs(sin(b))),A=vec2(size,0),B=size*.45*vec2(cos(s*.5),sin(s*.5)),e=B-A,g=v-A;float h=clamp(dot(g,e)/dot(e,e),0.,1.);d=length(g-e*h)*sign(e.x*g.y-e.y*g.x>0.?-1.:1.);}}
 else if(shape==3){float k=q.y/size*2.;d=abs(k)<sides*.5?abs(fract(k+.5*sides)-.5)*size*.5:1e3;d+=0.;m=line(d,w*.5)*step(abs(q.x),size*2.);t=q.x*.25;}
 else if(shape==4){for(int i=0;i<16;i++){if(float(i)>=sides)break;float g=float(i)/sides*TAU;float e=length(q-size*vec2(cos(g),sin(g)))-w*1.6;if(e<d){d=e;t=float(i)/sides;}}m=line(d,0.);}
 else if(shape==5){vec2 e=vec2(asp,1)-abs(p);d=min(e.x,e.y);m=line(d,w);t=atan(p.y,p.x)/TAU;}
 else if(shape==6){for(int i=0;i<24;i++){if(float(i)>=sides*2.)break;vec2 h=h22(vec2(float(i)*3.1,dustSeed+.37));vec2 c=(h*2.-1.)*vec2(asp,1)*size*1.4;float e=length(p-src-c)-w*h.y;if(e<d){d=e;t=h.x;}}m=line(d,0.);}
 else if(shape==7){d=abs(q.y-size*.45*sin(q.x*sides*.8+spin*2.)*cos(q.x*1.1-spin));m=line(d,w*.7);t=q.x*.2;}
 else if(shape==8){vec2 u=q/size*picFit*.5+.5;if(hasPic==1&&all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1)))){vec4 c=texture(pic,u);return c*srcGain*pulse;}return vec4(0);}
 else{vec2 u=q/size*vec2(.25,.5)+.5;m=u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.?texture(txt,u).a:0.;t=q.x*.3;}
 if(shape<3)m=fill>.5?line(d,0.):line(abs(d),w*.5);
 return vec4(paletteLoop(t*colSpread+colPh)*srcGain*pulse,min(1.,pulse))*m;}
void main(){vec2 p=(uv*2.-1.)*vec2(asp,1);vec2 u=toUv(back(p));vec4 c=take(prev,u);if(split==1){c.g=take(prevG,u).g;c.b=take(prevB,u).b;}
 c.rgb=max(turnHue(c.rgb,hue),0.);float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=max(mix(vec3(l),c.rgb,sat),0.);c.rgb=mix(c.rgb,smoothstep(0.,1.,c.rgb),contrast);
 float avg=texture(meter,vec2(.5)).r,level=mix(1.,clamp(target/max(avg,1e-3),.25,1.),autoLevel);
 c*=gain*level*keep;c=max(c-fade,0.);
 vec4 s=source(p);if(mode==0)c=s+c*(1.-min(s.a,1.));else if(mode==1)c+=s;else if(mode==2)c=max(c,s);else if(mode==3)c+=s*(1.-min(c.a,1.));else c=vec4(abs(c.rgb-s.rgb),max(c.a,s.a));
 // 明るさの上限：knee以上をなだらかに押さえ、どんな設定でも1を超えない
 float k=limit*.6,m=max(max(c.r,c.g),c.b);if(m>k)c.rgb*=(k+(limit-k)*(1.-exp(-(m-k)/(limit-k))))/m;
 c.a=clamp(max(c.a,max(max(c.r,c.g),c.b)),0.,1.);
 o=all(equal(c,c))?clamp(c,0.,1.):vec4(0);}`;
const METER=`out vec4 o;uniform sampler2D t;void main(){float s=0.;for(int y=0;y<14;y++)for(int x=0;x<18;x++){vec3 c=texture(t,(vec2(x,y)+.5)/vec2(18,14)).rgb;s+=max(c.r,max(c.g,c.b))*.6+dot(c,vec3(.133));}o=vec4(s/252.);}`;
const SHOW=`in vec2 uv;out vec4 o;${PALETTE}uniform sampler2D t;uniform float expo,mapAmt,show,black;uniform int alphaMode;
void main(){vec4 c=texture(t,uv);float l=max(c.r,max(c.g,c.b));c.rgb=mix(c.rgb,palette(l)*smoothstep(0.,.25,l),mapAmt);c.rgb=max(c.rgb-black,0.)/(1.-black);c.rgb*=expo;float m=max(c.r,max(c.g,c.b));if(m>.7){c.rgb*=(.7+.3*(1.-exp(-(m-.7)/.3)))/m;m=max(c.r,max(c.g,c.b));}float a=alphaMode==0?m:max(m,c.a);o=vec4(c.rgb,min(a,1.))*show;}`;
export function createEngine(api){
 const kit=createGL(),step=kit.program(STEP),meter=kit.program(METER),shown=kit.program(SHOW),pic=kit.image(),txt=kit.image(),one=kit.target(1,1,'rgba16f',{linear:false});
 let W=1920,H=1080,ring=[],head=0,key='',last=-1,ready=false,picKey='',txtKey='';
 const total=s=>s.play==='loop'?Math.round(s.loopSec*30):0;
 function allocate(s){const need=1+Math.max(s.delay,s.split?s.delay+s.split*2:0),k=(need>6?.5:1)*(s.fine==='half'?.5:1)*Math.min(1,1920/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k),id=[need,w,h].join();if(id===key)return;key=id;for(const t of ring)t.free();ring=Array.from({length:need},()=>kit.target(w,h,'rgba16f'));head=0;ready=false}
 function clear(){const gl=kit.gl;for(const t of ring){kit.bind(t);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}}
 function load(s){
  const src=api.sources.picture;if(src&&picKey!==src.version+'|'+src.name){picKey=src.version+'|'+src.name;pic.set(src.el)}
  if(s.shape==='text'&&txtKey!==s.text+s.bold){txtKey=s.text+s.bold;const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d');let z=700;const f=()=>g.font=`${s.bold?900:300} ${z}px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif`;f();const t=s.text||' ';z=Math.min(700,z*1960/Math.max(1,g.measureText(t).width));f();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,1024,532);txt.set(c)}
 }
 // f=コマ番号。ループでは1周で必ず元の角度に戻る
 function advance(s,f,enter=1,exit=0){
  const n=total(s),ph=v=>{if(!v)return 0;if(!n)return v*f/30;const t=Math.round(v*s.loopSec/TAU)||Math.sign(v);return TAU*t*f/n},a=ph(s.moveSpeed*1.2),R=s.moveSize*.02,asp=W/H,base=[s.posX/50*asp,-s.posY/50];
  const mv=s.move==='circle'?[Math.cos(a),Math.sin(a)]:s.move==='eight'?[Math.sin(a)*1.4,Math.sin(a*2)*.7]:s.move==='line'?[Math.sin(a)*asp,0]:s.move==='wander'?[Math.sin(a)*.9+Math.sin(a*3+1)*.5,Math.cos(a*2+.5)*.6+Math.sin(a*5)*.25]:[0,0];
  const b=ph(s.beat*TAU),beat=s.beat?Math.pow(.5+.5*Math.cos(b),12):1,osc=Math.sin(ph(s.swaySpeed*1.2)),d=k=>ring[(head-k+1+ring.length*4)%ring.length],size=s.srcSize*.01,src=api.sources.picture,ia=src?src.w/src.h:1,g=ph(.9);
  kit.pass(meter,{t:d(1)},one);head=(head+1)%ring.length;const back=k=>ring[(head-k+ring.length*4)%ring.length];
  kit.pass(step,{...paletteUniform(s.colors),prev:back(s.delay),prevG:back(s.delay+(s.split||0)),prevB:back(s.delay+(s.split||0)*2),split:s.split?1:0,meter:one,pic,txt,hasPic:src?1:0,asp,px:[1/ring[0].w,1/ring[0].h],
   center:[s.centerX/50*asp,-s.centerY/50],shift:[s.shiftX*.002,-s.shiftY*.002],zoom:(s.zoom+s.swayZoom*osc)/100,ang:(s.angle+s.swayAngle*osc)*RAD,warp:Object.keys(WARPS).indexOf(s.warp),warpAmt:s.warpAmt,warpFreq:s.warpFreq,warpPh:ph(3),drift:[Math.cos(g)*.7+s.seed%97,Math.sin(g)*.7],mirror:s.fold,edge:{black:0,mirror:1,repeat:2}[s.edge],
   soft:s.soft,hue:s.hue*RAD,sat:s.sat,gain:s.gain,contrast:s.contrast,fade:s.fade*.02,limit:s.limit,autoLevel:s.autoLevel,target:s.target,
   shape:Object.keys(SHAPES).indexOf(s.shape),mode:{over:0,add:1,max:2,under:3,diff:4}[s.mode],src:[base[0]+mv[0]*R,base[1]+mv[1]*R],size,thick:s.thick,sides:s.sides,spin:ph(s.spin*1.2),fill:s.fill?1:0,pulse:(s.beat?1-s.beatDepth+s.beatDepth*beat:1)*enter*(1-Math.min(1,exit*3)),colPh:ph(s.colorSpeed*.8)/TAU,colSpread:s.colorSpread,srcGain:s.srcGain,picFit:ia>1?[1/1,ia]:[1/ia,1],dustSeed:Math.floor((n?f%n:f)/2)%997+s.seed%89,keep:1-exit*.12},ring[head]);
 }
 // 書き出しでは、すでに1周ぶん続いていたかのような絵から始める（プレビューは空から始め、2周目からつながる）
 function warm(s,m){load(s);clear();const n=total(s);if(n&&s.seamless&&m.recording)for(let f=-Math.min(n,360)+1;f<=0;f++)advance(s,f);else advance(s,0,s.play==='once'?(s.inSec?0:1):1);last=0;ready=true}
 return {canvas:kit.canvas,resize(w,h){W=w;H=h;key='';kit.resize(w,h)},
 reset(s){const n=total(s);if(n&&ready&&last===n-1&&s.seamless){load(s);advance(s,n);last=0;return}ready=false},
 step(s,m){allocate(s);load(s);if(!ready)warm(s,m);advance(s,m.frame,m.enter,m.exit);last=m.frame},
 render(s,m){allocate(s);if(!ready)warm(s,m);kit.pass(shown,{...paletteUniform(s.mapColors),t:ring[head],expo:s.expo,mapAmt:s.mapAmt,black:s.black,alphaMode:s.solid?1:0,show:1-Math.max(0,m.exit*2-1)});return kit.canvas},
 pointer(type,x,y,s){if(type!=='up')api.set({posX:Math.round((x-.5)*100),posY:Math.round((y-.5)*100)})}};
}
