// 案8 設計図：図面が線で描かれ、窓や柱が立体に起き上がり、最後に映像が灯る。
import {context,program,full,texture,release} from '../gl.js';
const show=['0053','0041','0048','0051'];
const FS=`uniform vec2 uR,uCam;uniform float uT,uTall,uDraw,uUp,uLit;uniform sampler2D uS,uA;out vec4 o;
const float BW=1.25,FH=1.5,NX=5.,NY=5.;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
vec2 cell(vec2 p){return vec2(clamp(floor(p.x/BW),-NX,NX-1.),clamp(floor(p.y/FH),0.,NY-1.));}
float win(vec2 p,vec2 c){vec2 q=p-(c+.5)*vec2(BW,FH);float a=max(step(c.y,.5),step(NY-1.5,c.y));vec2 h=mix(vec2(.31,.46),vec2(.4,.42),a);float r=bx(q-vec2(0.,-.06*a),h);float arch=min(bx(q-vec2(0.,-.2),vec2(h.x,.36)),length(q-vec2(0.,.16))-h.x);return mix(r,arch,a);}
// 各マスは左から順に起き上がる
float rise(float x){float k=clamp(uUp*1.7-(x/(NX*BW)*.5+.5)*.7,0.,1.);return k*k*(3.-2.*k);}
float map(vec3 p){float e=rise(clamp(p.x,-NX*BW,NX*BW));float H=e*1.5;vec2 c=cell(p.xy);float w=win(p.xy,c);float X=NX*BW,Y=NY*FH;
 float body=max(bx(p.xy-vec2(0.,Y*.5),vec2(X,Y*.5)),p.z-H);float d=max(body,-max(w,-(p.z-H+.55*e)));
 float z=p.z-H;float ring=max(abs(w-.075)-.045,max(z-.09*e,-z-.1));
 float ly=p.y-FH*clamp(floor(p.y/FH+.5),1.,NY);float led=max(max(abs(ly)-.05,abs(p.x)-X-.1*e),max(z-.2*e,-z-.1));
 float lx=p.x-BW*clamp(floor(p.x/BW+.5),-NX,NX);float pil=max(max(abs(lx)-.1,abs(p.y-Y*.5)-Y*.5),max(z-.14*e,-z-.1));
 d=min(min(d,ring),min(led,pil));return min(max(d,-p.z-.0),p.z)*mix(1.,.8,step(.01,uUp));}
vec3 nor(vec3 p){vec2 e=vec2(.004,-.004);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
void main(){vec2 uv=(gl_FragCoord.xy*2.-uR)/uR.y;float Y=NY*FH;
 // 図面を正面から見る → 斜めに回り込む
 float k=smoothstep(0.,1.,uUp);float ang=mix(0.,-.62,k)+uCam.x*.13,el=mix(0.,-.17,k)+uCam.y*.09;float dist=mix(21.5,24.,k)*mix(1.,1.72,uTall);
 vec3 ta=vec3(mix(-2.9,.2,uTall),mix(Y*.5-.95,Y*.5-5.6,uTall),.4);vec3 dir=vec3(sin(ang)*cos(el),sin(el),cos(ang)*cos(el));vec3 ro=ta+dir*dist;
 vec3 f=-dir,r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);vec3 rd=normalize(f*3.6+uv.x*r+uv.y*u);
 float t=(2.-ro.z)/rd.z;bool hit=false;for(int i=0;i<80;i++){vec3 p=ro+rd*t;float d=map(p);if(d<.003){hit=true;break;}t+=d;if(p.z<-.05)break;}
 vec3 p=ro+rd*t;if(!hit)p=ro+rd*(-ro.z/rd.z);vec3 n=hit?nor(p):vec3(0,0,1);
 float X=NX*BW;bool on=abs(p.x)<X+.2&&p.y>-.02&&p.y<Y+.2;float e=rise(clamp(p.x,-X,X));
 vec3 blue=mix(vec3(.018,.062,.165),vec3(.006,.012,.026),uLit*.9);
 vec2 su=vec2((p.x+12.)/24.,(p.y+3.4)/13.5);vec4 sh=vec4(0.);if(su.x>0.&&su.x<1.&&su.y>0.&&su.y<1.)sh=texture(uS,su);
 // 描く順番は図面の絵の緑に入っている
 float ink=sh.r*smoothstep(0.,.03,uDraw*1.05-sh.g);
 vec2 g=abs(fract(p.xy/1.25)-.5);float gw=.5-max(g.x,g.y);float grid=smoothstep(.018,.004,gw)*.055+smoothstep(.02,.004,(.5-max(abs(fract(p.x/.25)-.5),abs(fract(p.y/.25)-.5)))*.2)*.022;
 float grain=hash(floor(gl_FragCoord.xy*.5))*.012;vec3 L=normalize(vec3(-.55,.65,.8));float ao=hit?clamp(map(p+n*.3)/.3,0.,1.)*.6+.4:1.;
 float sha=1.;if(uUp>0.&&uLit<.99){for(int i=1;i<14;i++){float s=float(i)*.17;sha=min(sha,smoothstep(-.02,.12,map(p+n*.03+L*s)+.06*s*0.));}}
 float df=max(dot(n,L),0.)*mix(1.,sha,.7);
 vec3 c=blue*(.55+.75*df)*ao;c+=vec3(.75,.86,1.)*grid*(1.-uLit*.8)*(on?1.-e:1.);c+=vec3(.86,.93,1.)*ink*(on?mix(.9,.55*(1.-uLit),e):.8*(1.-.7*uLit));
 if(on&&uUp>0.){c+=vec3(.16,.24,.38)*df*ao*e*(1.-uLit)*.8;vec2 cc=cell(p.xy);float w=win(p.xy,cc);float edge=smoothstep(.02,.006,abs(w-.03))*step(.0,n.z-.7);c+=vec3(.85,.93,1.)*edge*e*mix(.5,.12,uLit);
  float a=smoothstep(0.,.12,uLit*1.4-length((cc-vec2(-1.,2.))/vec2(10.,6.))-hash(cc)*.15);vec2 iu=vec2(p.x/(2.*X)+.5,p.y/Y);iu.y=(iu.y-.5)*.95*(Y/(2.*X))*1.7778+.5;vec3 im=pow(textureLod(uA,iu,0.).rgb,vec3(1.7))*2.1;
  float gls=step(w,0.)*step(p.z,e*1.5-.3);a*=step(e*.12,p.z);c=mix(c,im*(max(n.z,0.)*.95+.05)*ao*(1.-.45*gls),a*e);}
 c+=grain*blue*3.;c=c/(1.+c*.3);c=pow(c,vec3(1./2.2));o=vec4(c,1.);}`;
// 図面。赤=線の濃さ、緑=描く順番
function sheet(){const W=2400,H=1350,b=document.createElement('canvas');b.width=W;b.height=H;const c=b.getContext('2d'),k=100,X=x=>(x+12)*k,Y=y=>H-(y+3.4)*k;c.fillStyle='#000';c.fillRect(0,0,W,H);
 const pen=(o,w=2,v=255)=>{c.strokeStyle=c.fillStyle=`rgb(${v},${Math.round(o*255)},0)`;c.lineWidth=w};const line=(a,b,d,e)=>{c.beginPath();c.moveTo(X(a),Y(b));c.lineTo(X(d),Y(e));c.stroke()};
 const BW=1.25,FH=1.5,NX=5,NY=5,T=NY*FH,R=NX*BW;
 for(let i=-NX;i<=NX;i++){const o=.02+(i+NX)*.012;pen(o,1.6,150);c.setLineDash([26,6,5,6]);line(i*BW,-1.5,i*BW,T+.75);c.setLineDash([]);pen(o,2,220);c.beginPath();c.arc(X(i*BW),Y(-1.82),30,0,7);c.stroke();c.font='500 30px Archivo, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+NX+1),X(i*BW),Y(-1.84))}
 for(let j=0;j<=NY;j++){const o=.16+j*.015;pen(o,1.6,150);c.setLineDash([26,6,5,6]);line(-R-1.2,j*FH,R+1.2,j*FH);c.setLineDash([]);pen(o,2,230);c.font='500 26px Archivo, sans-serif';c.textAlign='left';c.fillText(j===0?'GL':j===NY?'RF':(j+1)+'F',X(R+1.35),Y(j*FH))}
 pen(.26,5);c.strokeRect(X(-R),Y(T),2*R*k,T*k);
 for(let j=0;j<NY;j++)for(let i=-NX;i<NX;i++){const o=.3+((i+NX)/10*.5+j/5*.5)*.5,x=(i+.5)*BW,y=(j+.5)*FH,arch=j===0||j===NY-1;
  const shape=(g)=>{c.beginPath();if(arch){const r=.4+g;c.moveTo(X(x-r),Y(y-.56-g));c.lineTo(X(x-r),Y(y+.16));c.arc(X(x),Y(y+.16),r*k,Math.PI,0);c.lineTo(X(x+r),Y(y-.56-g));c.closePath()}else c.rect(X(x-.31-g),Y(y+.46+g),(.62+2*g)*k,(.92+2*g)*k);c.stroke()};pen(o,3.4);shape(0);pen(o+.02,2,200);shape(.1);pen(o+.04,1.6,170);line(x,y-.5,x,y+.45);line(x-.3,y,x+.3,y)}
 // 寸法線
 pen(.88,2,220);const tick=(x,y)=>{c.beginPath();c.moveTo(X(x)-9,Y(y)+9);c.lineTo(X(x)+9,Y(y)-9);c.stroke()};line(-R,-.95,R,-.95);for(let i=-NX;i<=NX;i++)tick(i*BW,-.95);c.font='400 21px Archivo, sans-serif';c.textAlign='center';for(let i=-NX;i<NX;i++)c.fillText('2,500',X((i+.5)*BW),Y(-.76));
 line(-R-.85,0,-R-.85,T);for(let j=0;j<=NY;j++)tick(-R-.85,j*FH);for(let j=0;j<NY;j++){c.save();c.translate(X(-R-1.03),Y((j+.5)*FH));c.rotate(-Math.PI/2);c.fillText('3,000',0,0);c.restore()}
 pen(.94,2,230);c.textAlign='left';c.font='600 34px Archivo, sans-serif';c.fillText('FRONT ELEVATION',X(-R),Y(-2.55));c.font='400 24px Archivo, sans-serif';c.fillText('S = 1:100',X(-R+3.5),Y(-2.56));return b}
export async function start(canvas,{touch,say,still}){
 const gl=context(canvas),{p,u}=program(gl,full,FS),vao=gl.createVertexArray(),draw=texture(gl,sheet(),{mip:true});const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
 const pics=await Promise.all(show.map(no=>new Promise(done=>{const im=new Image;im.onload=()=>done(texture(gl,im));im.onerror=()=>done(texture(gl,null));im.src=`../thumbs/${no}.webp`})));
 let time=0,i=0,cam=[0,0],tall=0;const S=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)};
 const stages=[[0,'図面を描く'],[5.2,'立体に起こす'],[9,'映像を灯す'],[15,'図面に戻る']];
 return {pixels:touch?5e5:1.2e6,resize(w,h){gl.viewport(0,0,w,h);tall=Math.max(0,Math.min(1,(h/w-.7)/.8))},
  frame(t,dt,ptr){time+=dt;if(still)time=12;if(ptr.tap){const n=stages.find(s=>s[0]>time+.3);time=n?n[0]:0;if(!n)i=(i+1)%show.length}if(time>18.4){time=0;i=(i+1)%show.length}
   say(`${stages.filter(s=>s[0]<=time).at(-1)[1]}\n${touch?'タップ':'クリック'}すると次の段階へ進みます`);
   const ink=Math.min(1,time/5)*(1-S(17.6,18.4,time)),up=S(5.2,9,time)*(1-S(15.4,17.8,time)),lit=S(9,11.6,time)*(1-S(14.6,15.8,time));
   const tx=ptr.seen?(ptr.x-.5)*2:Math.sin(t*.25)*.6,ty=ptr.seen?(.5-ptr.y)*2:0,k=1-Math.exp(-dt*2.5);cam[0]+=(tx-cam[0])*k;cam[1]+=(ty-cam[1])*k;
   gl.useProgram(p);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,draw);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,pics[i]);gl.uniform1i(u.uS,0);gl.uniform1i(u.uA,1);gl.uniform2f(u.uR,canvas.width,canvas.height);gl.uniform2f(u.uCam,...cam);gl.uniform1f(u.uT,t%10);gl.uniform1f(u.uTall,tall);gl.uniform1f(u.uDraw,ink);gl.uniform1f(u.uUp,up);gl.uniform1f(u.uLit,lit);gl.drawArrays(gl.TRIANGLES,0,3)},
  set(x){time=x;still=false},destroy(){release(gl)}};
}
