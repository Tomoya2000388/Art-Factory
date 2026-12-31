// 振動の場をテクスチャに作り、砂の粒・節線・水面・立体の面として描く。
import {HEAD,LIB} from '../No.0000_Home/studio/lab/lab.js?v=20261231-13';
import {bandOf,BANDS} from '../No.0000_Home/studio/lab/audio.js?v=20261229-6';
import {SLOTS,SETS,PW,RN,RM,profiles,excite,resonance,modesOf} from './modes.js?v=20261231-13';
// 場所ごとの (区画の中の位置 -1〜1, 区画の半分の大きさ)。大きさ0は板の外
const LOCAL=`uniform int area,tiles,hasWin;uniform float ratio,margin;uniform sampler2D win;
vec4 place(vec2 q,out float id){vec2 p=vec2((q.x*2.-1.)*ratio,q.y*2.-1.);id=0.;float s=1.-margin;
 if(area==0)return vec4(p/vec2(ratio,1),ratio,1);
 if(area==1||area==2){float h=min(1.,ratio)*s;vec2 l=p/h;return (area==1?max(abs(l.x),abs(l.y)):length(l))>1.?vec4(0):vec4(l,h,h);}
 if(area==3){float n=float(tiles),c=max(1.,floor(n*ratio+.5));vec2 g=vec2(c,n),k=floor(q*g),h=vec2(ratio/c,1./n)*(1.-margin*1.5);vec2 l=(fract(q*g)*2.-1.)*vec2(ratio/c,1./n)/h;id=k.x+k.y*c+1.;return max(abs(l.x),abs(l.y))>1.?vec4(0):vec4(l,h);}
 if(hasWin==0)return vec4(p/vec2(ratio,1),ratio,1);vec4 w=texelFetch(win,ivec2(q*vec2(textureSize(win,0))),0);if(w.b<=0.)return vec4(0);id=w.a;vec2 h=vec2(floor(w.b),fract(w.b)*2.)/vec2(1000.,1.);return vec4(w.rg,h);}`;
// 振動の大きさと傾き。形ごとの式を直接微分する
const FIELD=HEAD+LOCAL+`out vec4 o;uniform sampler2D prof,sets;uniform int body,used,fold;uniform ivec2 n;uniform float t,vib,rot,waterK;
const float PI=3.14159265;
void main(){vec2 q=gl_FragCoord.xy/vec2(n);float id;vec4 P=place(q,id);if(P.z<=0.){o=vec4(0,0,0,0);return;}
 int row=int(mod(id*7.,${SETS}.));vec2 l=P.xy,hs=P.zw;float W=0.,A=0.;vec2 G=vec2(0);
 float cr=cos(rot),sr=sin(rot);bool spin=body>=2&&rot!=0.;vec2 big=body==1||body==0?l:l*hs/max(hs.x,hs.y)*(area==0||area==4?1.:1.);if(spin)big=mat2(cr,-sr,sr,cr)*big;
 for(int i=0;i<used;i++){vec4 m=texelFetch(sets,ivec2(i,row),0);if(m.w==0.)continue;float w=m.w,v;vec2 g;float ph=vib>0.?cos(t*(1.+.13*float(i))):1.;
  if(body==0){vec2 X=(l+1.)*.5*PI,a=cos(m.x*X),b=cos(m.y*X),da=-m.x*sin(m.x*X),db=-m.y*sin(m.y*X);v=(a.x*b.y+m.z*b.x*a.y)*.7;g=vec2(da.x*b.y+m.z*db.x*a.y,a.x*db.y+m.z*b.x*da.y)*.7*PI*.5/hs;}
  else if(body==1){vec2 X=(l+1.)*.5*PI,a=sin(m.xy*X);v=a.x*a.y;g=m.xy*cos(m.xy*X)*a.yx*PI*.5/hs;}
  else if(body==4){float k=waterK*pow(1.095,m.x);v=0.;g=vec2(0);for(int j=0;j<fold;j++){float an=PI*float(j)/float(fold);vec2 d=vec2(cos(an),sin(an));float x=dot(d,big)*k;v+=cos(x);g-=d*sin(x)*k;}float s=1./sqrt(float(fold));v*=s*.8;g*=s*.8/max(hs.x,hs.y);}
  else{float r=length(big),a=atan(big.y,big.x);vec2 J=texture(prof,vec2((min(r,1.5)/1.5*${PW-1}.+.5)/${PW}.,(m.x*${RM}.+m.y+.5)/${RN*RM}.)).rg;float c=cos(m.x*a);v=J.x*c;vec2 er=r>1e-4?big/r:vec2(1,0);g=(J.y*c*er+J.x*(-m.x*sin(m.x*a))/max(r,.004)*vec2(-er.y,er.x))/max(hs.x,hs.y);}
  if(spin)g=mat2(cr,sr,-sr,cr)*g;W+=w*v*ph;G+=w*g*ph;}
 o=vec4(W,G,1);}`;
// 砂：揺れの大きい所ほど強くはじかれ、揺れない節線へ集まる
const SAND=HEAD+LIB+`out vec4 o;uniform sampler2D s,f;uniform int N,frame;uniform float ratio,power,agit,band,back;
vec3 born(int id){vec3 h=hi3(id,frame);return vec3((h.x*2.-1.)*ratio,h.y*2.-1.,h.z);}
void main(){int id=int(gl_FragCoord.x)+int(gl_FragCoord.y)*1024;if(id>=N){o=vec4(9,9,0,0);return;}vec4 p=texelFetch(s,ivec2(gl_FragCoord.xy),0);
 if(frame==0||hi(id,frame+9)<back){o=vec4(born(id),0);if(texture(f,vec2(o.x/ratio,o.y)*.5+.5).a<.5)o.w=-1.;return;}
 vec4 w=texture(f,vec2(p.x/ratio,p.y)*.5+.5);if(p.w<0.||w.a<.5){o=vec4(born(id),0);if(texture(f,vec2(o.x/ratio,o.y)*.5+.5).a<.5)o.w=-1.;return;}
 vec2 g=2.*w.r*w.gb;float L=length(g);vec2 v=-g/(1.+L*.35)*.012*power;float am=abs(w.r);
 float a=hi(id,frame*3+1)*TAU,k=sqrt(hi(id,frame*3+2));v+=vec2(cos(a),sin(a))*k*.02*agit*min(am,1.5); // 揺れが小さい所では摩擦で止まる。止まる強さは粒ごとに違うので、線に自然な幅が出る
 float th=band*(.15+1.3*hi(id,5)*hi(id,6));v*=smoothstep(th*.7,th*1.1+1e-4,am);float m=length(v);v*=min(1.,.03/max(m,1e-6));
 // 節線を飛び越えないように、線までの距離で歩幅を抑える
 float d=am/max(length(w.gb),1e-3);if(dot(v,g)<0.&&agit<4.)v*=min(1.,d/max(length(v),1e-6));
 vec2 q=p.xy+v;if(texture(f,vec2(q.x/ratio,q.y)*.5+.5).a<.5||abs(q.x)>ratio||abs(q.y)>1.)q=p.xy;o=vec4(q,p.z,mix(p.w,am,.25));}`;
const GRAINV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D s,f;uniform mat4 vp;uniform float size,asp,hop,time,ratio;uniform int three,colorBy;out vec2 q;out float vC,vR;
void main(){int k=gl_VertexID,i=gl_InstanceID;q=vec2(k==1||k==2||k==4?1:-1,k==2||k==4||k==5?1:-1);vec4 p=texelFetch(s,ivec2(i&1023,i>>10),0);if(p.w<0.){gl_Position=vec4(2,2,2,1);return;}
 vC=colorBy==0?p.z:colorBy==1?clamp(1.-p.w*1.6,0.,1.):length(p.xy);vR=.65+.5*fract(p.z*91.7);vec4 c;
 if(three>0){float h=p.w*hop*.35*abs(sin(time*(4.+3.*p.z)+p.z*60.))*(.3+fract(p.z*37.));float w=texture(f,vec2(p.x/ratio,p.y)*.5+.5).r;c=vp*vec4(p.x,h+w*.03,-p.y,1);}else c=vec4(p.x/ratio,p.y,0,1);
 c.xy+=q*size*vR*vec2(asp,1);gl_Position=c;}`;
const GRAINF=HEAD+LIB+`in vec2 q;in float vC,vR;out vec4 o;uniform float alpha;uniform int grain;void main(){float l=dot(q,q);if(l>1.)discard;vec3 c=pal(vC);if(grain>0){float a=smoothstep(1.,.6,l);o=vec4(c*(.55+.6*max(0.,.6+.5*q.y-.2*q.x)*vR),1.)*a;}else{float a=alpha*exp(-l*2.2);o=vec4(c*a,a);}}`;
const VIEW=HEAD+LIB+LOCAL+`in vec2 uv;out vec4 o;uniform sampler2D f;uniform int mode,contours;uniform float lineW,gloss,lightAng,relief,gainF,res,plateLight;
vec3 env(vec3 r){float y=r.y*.5+.5;vec3 c=mix(vec3(.02),vec3(.7),smoothstep(.35,.95,y));return c+vec3(1.8)*smoothstep(.93,.985,dot(r,normalize(vec3(cos(lightAng),sin(lightAng),.9))));}
void main(){vec4 w=texture(f,uv);float id;vec4 P=place(uv,id);float in1=P.z>0.?1.:0.;if(w.a<.01||in1<.5){o=vec4(0);return;}w/=w.a;float h=w.r*gainF;vec2 g=w.gb*gainF;float px=2./res;
 if(mode==0){float k=0.,d=max(length(g),.35);for(int i=0;i<contours;i++){float v=float(i)*.32;float e=abs(abs(h)-v)/(d*px*lineW*1.6);k+=(exp(-e*e)+.18*exp(-e*.35))*(1.-.6*float(i)/float(contours));}vec3 c=pal(clamp(abs(h)*.8+.25*sin(length(P.xy)*2.),0.,1.));o=vec4(c*k,min(k,1.));}
 else if(mode==1){vec3 c=pal(.5+.5*tanh(h*1.4));o=vec4(c,1);}
 else{vec3 N=normalize(vec3(-g*relief*.12,1)),L=normalize(vec3(cos(lightAng),sin(lightAng),.7));vec3 b=pal(.5+.5*tanh(h*1.2));
  if(mode==2){vec3 H=normalize(L+vec3(0,0,1));o=vec4(b*(.15+.95*max(dot(N,L),0.))+pow(max(dot(N,H),0.),50.)*gloss*(.3+b),1);}
  else{vec3 R=reflect(vec3(0,0,-1),N),e=env(R);float ca=pow(clamp(.5+.5*h,0.,1.),4.);vec3 c=mix(b*.3,b,.5)*(.2+e*1.4)+e*e*gloss*.4+pal(1.)*ca*.5;o=vec4(c,1);}}
 }`;
const MESHV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D f;uniform mat4 vp;uniform ivec2 g;uniform float height,ratio;out vec2 q;out vec3 wp;
void main(){int c=gl_VertexID/6,k=gl_VertexID%6;ivec2 d=ivec2(k==1||k==2||k==4?1:0,k==2||k==4||k==5?1:0);q=vec2(ivec2(c%g.x,c/g.x)+d)/vec2(g);vec4 w=textureLod(f,q,0.);wp=vec3((q.x*2.-1.)*ratio,w.r*height*.35,1.-q.y*2.);gl_Position=vp*vec4(wp,1);}`;
const MESHF=HEAD+LIB+`in vec2 q;in vec3 wp;out vec4 o;uniform sampler2D f;uniform vec3 eye;uniform float height,gloss,lightAng,mesh,res;
void main(){vec4 w=texture(f,q);if(w.a<.9)discard;vec2 g=w.gb*height*.35;vec3 N=normalize(vec3(-g.x,1,g.y)),V=normalize(eye-wp),L=normalize(vec3(cos(lightAng),.8,-sin(lightAng)));if(dot(N,V)<0.)N=-N;vec3 b=pal(.5+.5*tanh(w.r*1.3));
 float d=max(dot(N,L),0.),fr=pow(1.-max(dot(N,V),0.),3.);vec3 c=b*(.12+.9*d)+pow(max(dot(N,normalize(L+V)),0.),60.)*gloss*(.3+b)+fr*b*.7;
 if(mesh>0.){vec2 u=wp.xz*mesh,e=abs(fract(u)-.5)/fwidth(u);float l=1.-smoothstep(.4,1.6,min(.5/fwidth(u).x-e.x,.5/fwidth(u).y-e.y));c=c*.25+b*l*1.5;}o=vec4(c,1);}`;
const DOTV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D f;uniform mat4 vp;uniform ivec2 g;uniform float height,ratio,size,asp;out vec2 q;out float vC;
void main(){int k=gl_VertexID,i=gl_InstanceID;q=vec2(k==1||k==2||k==4?1:-1,k==2||k==4||k==5?1:-1);vec2 u=(vec2(i%g.x,i/g.x)+.5)/vec2(g);vec4 w=textureLod(f,u,0.);if(w.a<.5){gl_Position=vec4(2,2,2,1);return;}vC=w.r;vec4 c=vp*vec4((u.x*2.-1.)*ratio,w.r*height*.35,1.-u.y*2.,1);c.xy+=q*size*(.5+abs(w.r))*vec2(asp,1);gl_Position=c;}`;
const DOTF=HEAD+LIB+`in vec2 q;in float vC;out vec4 o;uniform float alpha;void main(){float l=dot(q,q);if(l>1.)discard;float a=exp(-l*2.5)*alpha*(.25+abs(vC));o=vec4(pal(.5+.5*tanh(vC*1.6))*a,a);}`;

export function createEngine(lab){
 const {kit}=lab,{gl}=kit;let W=0,H=0,field=null,sand=null,N=0,prof={},setTex=null,win=null,phase=0,mic=null,info={hz:0,modes:[]};
 const three=p=>['surface','dots'].includes(p.view)||p.view==='sand'&&p.space;
 const AREA={full:0,square:1,circle:2,tile:3,window:4},BODY={plate:0,rect:1,drum:2,disc:3,water:4},ratio=()=>lab.size[0]/lab.size[1];
 function buffers(p){
  const h=p.area==='window'||p.area==='tile'?900:720,w=Math.round(h*ratio()/2)*2;if(w!==W||h!==H){field?.free();W=w;H=h;field=kit.target(W,H,'rgba16f',{linear:true})}
  const n=Math.round(p.count);if(n!==N){sand?.free();N=n;sand=kit.pair(1024,Math.ceil(N/1024),'rgba32f')}
  setTex??=kit.texture(SLOTS,SETS,'rgba32f');
 }
 // 窓ごとの囲みを求め、その中の位置と大きさを書き込む
 function windows(){
  if(win)gl.deleteTexture(win);win=null;const w=960,h=Math.round(960/ratio()),m=lab.maskField(w,h);if(!m)return;const d=new Float32Array(w*h*4),seen=new Uint8Array(w*h),q=new Int32Array(w*h);let id=0;
  for(let i=0;i<w*h;i++){if(seen[i]||m[i]<.5)continue;let a=0,b=0,x0=w,x1=0,y0=h,y1=0,side=false;q[b++]=i;seen[i]=1;while(a<b){const k=q[a++],x=k%w,y=k/w|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);if(!x||x===w-1||y===h-1)side=true;for(const [j,ok] of [[k-1,x>0],[k+1,x<w-1],[k-w,y>0],[k+w,y<h-1]])if(ok&&!seen[j]&&m[j]>=.5){seen[j]=1;q[b++]=j}}
   if(side||b<30)continue;id++;const hx=(x1-x0+1)/2,hy=(y1-y0+1)/2;for(let j=0;j<b;j++){const k=q[j],e=k*4;d[e]=(k%w+.5-x0-hx)/hx;d[e+1]=((k/w|0)+.5-y0-hy)/hy;d[e+2]=Math.max(1,Math.round(hx/h*2*1000))+Math.min(.999,hy/h);d[e+3]=id}}
  win=kit.texture(w,h,'rgba32f',{data:d});
 }
 // 今の周波数。自動で上げる、段階で変える、拍で変える
 function frequency(p,frame){
  const t=lab.run('speed',frame),k=t/p.sweepSec,mix=u=>p.freq*Math.pow(p.sweepTo/p.freq,u),jump=i=>{let a=(i*2654435761+p.seed*97)>>>0;a^=a>>>15;a=Math.imul(a,0x2c1b3c6d)>>>0;a^=a>>>12;return (a>>>0)/4294967295};
  if(p.sweep==='up')return mix(k%1);if(p.sweep==='back')return mix(.5-.5*Math.cos(k*Math.PI));if(p.sweep==='step')return mix(i6(Math.floor(k)));if(p.sweep==='beat')return mix(jump(Math.floor(lab.run('bpm',frame)/60/p.sweepBeats+1e-6)));return p.freq;
 }
 const i6=i=>(i%8)/7;
 function spectrum(p){ // 曲かマイクの、周波数ごとの強さ
  if(p.source==='mic'&&mic)return mic.read();const m=lab.music;if(p.source==='music'&&m){const f=Math.min(m.frames-1,Math.floor(lab.now));return {bands:m.bands.subarray(f*BANDS,(f+1)*BANDS),pitch:m.pitch[f],level:m.level[f]}}return null;
 }
 function choose(p,frame){
  const rat=p.area==='full'&&p.body==='rect'?ratio():1,d=new Float32Array(SLOTS*SETS*4),spec=p.source==='music'||p.source==='mic'?spectrum(p):null;let list,hz=frequency(p,frame);const many=p.spread>0&&['tile','window'].includes(p.area);let first=null;
  // 曲がないときは、代わりに周波数を往復させて見せる
  if((p.source==='music'||p.source==='mic')&&!spec)hz=300*Math.pow(5,.5-.5*Math.cos(frame/30*.7));
  for(let s=0;s<(many?SETS:1);s++){
   const u=many?Math.pow(2,((s*5%SETS)/(SETS-1)-.5)*2*p.spread):1;
   if(p.source==='modes')list=Array.from({length:Math.round(p.modes)},(_,i)=>{const n=Math.round(p['n'+(i+1)]),m=Math.round(p['m'+(i+1)]),k=many?s*3%5:0;return p.body==='plate'?[n+k,m,p.sign==='minus'?-1:1,p['a'+(i+1)]]:p.body==='rect'?[Math.max(1,n+k),Math.max(1,m),1,p['a'+(i+1)]]:p.body==='water'?[n*2+k,0,1,p['a'+(i+1)]]:[Math.min(RN-1,n+k),Math.min(RM-1,Math.max(0,m-1)),1,p['a'+(i+1)]]});
   else if(spec&&p.listen==='all'){const b=spec.bands,top=Math.max(.05,...b);list=excite(p.body,rat,p.drive,f=>{const i=bandOf(f/u);return i>=0&&i<BANDS?Math.pow(b[i]/top,2.5):0},16);const lv=Math.min(1,spec.level*1.3+.02);list.forEach(m=>m[3]*=lv)}
   else{const f=Math.min(4200,(spec?Math.min(3000,Math.max(60,spec.pitch))*p.shift:hz)*u);list=excite(p.body,rat,p.drive,resonance(f,p.width));if(!s)info.hz=f;if(spec){const lv=Math.min(1,spec.level*1.3+.02);list.forEach(m=>m[3]*=lv)}}
   let sum=Math.sqrt(list.reduce((a,m)=>a+m[3]*m[3],0))||1;const quiet=spec?Math.min(1,sum):1;if(sum<.02)sum=.02;for(let i=0;i<list.length;i++)d.set([list[i][0],list[i][1],list[i][2],list[i][3]/sum*Math.max(.05,quiet)*p.amp],(s*SLOTS+i)*4);if(!s)first=list;
  }
  if(!many)for(let s=1;s<SETS;s++)d.copyWithin(s*SLOTS*4,0,SLOTS*4);info.modes=first;info.spec=spec;
  gl.bindTexture(gl.TEXTURE_2D,setTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,SLOTS,SETS,gl.RGBA,gl.FLOAT,d);return SLOTS;
 }
 const locals=p=>({area:AREA[p.area],tiles:Math.round(p.tiles),ratio:ratio(),margin:p.margin,win,hasWin:!!win});
 function drawField(p,frame,vibrate){
  const used=choose(p,frame),free=p.body==='disc';if(!prof[free])prof[free]=kit.texture(PW,RN*RM,'rg32f',{linear:true,data:profiles(free)});
  // 表の縦は混ぜないように、行の中心を読む
  kit.draw(kit.program(FIELD),{...locals(p),prof:prof[free],sets:setTex,body:BODY[p.body],used,fold:Math.round(p.fold),n:[W,H],t:phase,vib:vibrate?1:0,rot:p.rot*Math.PI/180+frame/30*p.spin*.2,waterK:['tile','window'].includes(p.area)?3.5:9},field);
 }
 return {
  info:()=>info,setMic(m){mic=m},get mic(){return mic},
  reset(p){buffers(p);windows();phase=0;drawField(p,0,false);const u={s:sand.read.tex,f:field.tex,N,ratio:ratio()};for(let i=0;i<2;i++){kit.draw(kit.program(SAND),{...u,s:sand.read.tex,frame:0,power:1,agit:1,band:0,back:0},sand.write);sand.swap()}
   for(let i=0;i<p.settle;i++)sift(p,-1-i)},
  resize(){field?.free();field=null;W=0},
  changed(k){if(k==='building'&&W)windows()},
  step(p,frame){phase+=p.vib*p.speed*.35;if(p.view==='sand'){drawField(p,frame,false);const n=Math.max(1,Math.round(p.agility*p.speed*2));for(let i=0;i<n;i++)sift(p,frame*8+i)}},
  scene:p=>p.view==='surface'||p.view==='sand'&&p.space?{depth:true,samples:4}:{},
  render(to,p,frame){
   const c=three(p)?lab.matrices():null,com={...lab.common(),f:field.tex,ratio:ratio(),lightAng:p.light*Math.PI/180,gloss:p.gloss,height:p.height};
   if(p.view!=='sand')drawField(p,frame,p.vib>0);
   if(p.view==='surface'){const g=[Math.round(300*Math.min(2,ratio())),300];kit.draw(kit.program(MESHF,MESHV),{...com,vp:c.vp,eye:c.eye,g,mesh:p.mesh},to,{count:g[0]*g[1]*6,clear:[0,0,0,0],depth:true});return}
   if(p.view==='dots'){const n=Math.round(p.dotRows),g=[Math.round(n*ratio()),n];kit.draw(kit.program(DOTF,DOTV),{...com,vp:c.vp,g,size:p.size*.012*lab.state.cam.dist*.5,asp:to.h/to.w,alpha:p.alpha*6},to,{count:6,instances:g[0]*g[1],clear:[0,0,0,0],blend:'add'});return}
   if(p.view!=='sand'){kit.draw(kit.program(VIEW),{...com,...locals(p),mode:{lines:0,color:1,relief:2,liquid:3}[p.view],contours:Math.round(p.contours),lineW:p.lineW,relief:p.relief,gainF:1,res:to.h},to,{clear:[0,0,0,0]});return}
   kit.draw(kit.program(HEAD+'out vec4 o;void main(){o=vec4(0);}'),{},to,{clear:[0,0,0,0]});
   const real=p.grain==='real';kit.draw(kit.program(GRAINF,GRAINV),{...com,s:sand.read.tex,vp:c?.vp,three:!!c,size:p.size*.0032*(c?lab.state.cam.dist*.75:1),asp:to.h/to.w,hop:p.hop,time:lab.run('speed',frame),colorBy:{random:0,still:1,radius:2}[p.colorBy],alpha:p.alpha,grain:real},to,{count:6,instances:N,blend:real?'over':'add'});
  }
 };
 function sift(p,k){kit.draw(kit.program(SAND),{...lab.common(),s:sand.read.tex,f:field.tex,N,frame:k===0?1:Math.abs(k)+1,ratio:ratio(),power:p.power,agit:p.agit,band:p.band,back:k<0?0:p.back*.004},sand.write);sand.swap()}
}
