// 案5 工場：何もない白い箱が機械を通ると、作品になって出てくる。
import {context,program,full,texture,release} from '../gl.js';
import {works} from '../catalog.js';
const show=['0053','0048','0022','0041','0051','0010','0013','0005','0052','0019','0021','0009','0050','0049','0008','0037'];
const FS=`uniform vec2 uR,uCam;uniform float uT,uS,uHit,uTall;uniform sampler2D uA;out vec4 o;
const float SP=2.6,LN=4.6;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bx(vec3 p,vec3 b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
float lane(float z){return clamp(floor(z/LN+.5),-5.,0.);}
float roll(float l){return uS*SP+l*.9;}
// x=距離 y=材質（1床 2ベルト 3箱 4機械 5光る枠）
vec2 near(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 map(vec3 p){float l=lane(p.z);vec3 q=p;q.z-=l*LN;vec2 r=vec2(p.y,1.);
 r=near(r,vec2(bx(q-vec3(0.,.82,0.),vec3(80.,.09,.92))-.02,2.));
 r=near(r,vec2(max(bx(vec3(mod(q.x,3.2)-1.6,q.y-.36,abs(q.z)-.7),vec3(.07,.4,.07)),-10.),4.));
 r=near(r,vec2(bx(vec3(q.x,q.y-.82,abs(q.z)-1.),vec3(80.,.14,.05)),4.));
 float x=q.x-roll(l);float bxx=mod(x,SP)-SP*.5;r=near(r,vec2(bx(vec3(bxx,q.y-1.53,q.z),vec3(.6))-.02,3.));
 vec3 g=q-vec3(0.,1.95,0.);float m=max(bx(g,vec3(.95,1.95,1.45))-.05,-bx(g-vec3(0.,-.42,0.),vec3(1.3,.86,.98)));
 m=min(m,bx(g-vec3(0.,1.9,0.),vec3(.5,.42,.7))-.04);m=min(m,length(vec2(length(g.xz-vec2(0.,0.))-.0,0.))-.16+step(5.,g.y)*9.);
 r=near(r,vec2(m,4.));
 r=near(r,vec2(max(abs(bx(g-vec3(0.,-.42,0.),vec3(.97,.9,1.02)))-.025,abs(abs(g.x)-1.)-.03),5.));return r;}
vec3 nor(vec3 p){vec2 e=vec2(.003,-.003);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
vec3 pic(float id,vec2 uv){float k=mod(id,16.);vec2 c=vec2(mod(k,4.),floor(k/4.));uv=clamp(uv,.01,.99);return pow(textureLod(uA,(c+uv)/4.,0.).rgb,vec3(1.8));}
vec3 boxCol(vec3 p,vec3 n,float l){float x=p.x-roll(l);float id=floor(x/SP);vec3 q=vec3(mod(x,SP)-SP*.5,p.y-1.53,p.z-l*LN);vec2 uv=abs(n.x)>.5?q.zy:abs(n.y)>.5?q.xz:q.xy;
 float a=smoothstep(-.02,.02,p.x);return mix(vec3(.42,.41,.39),pic(id*5.+l*3.+80.,uv/1.24+.5)*1.5,a);}
void main(){vec2 uv=(gl_FragCoord.xy*2.-uR)/uR.y;
 vec3 ro=mix(vec3(-3.4,5.1,11.5),vec3(-2.6,7.4,14.5),uTall),ta=mix(vec3(-1.9,1.5,-2.2),vec3(.9,.5,-2.),uTall);ro+=vec3(uCam*vec2(1.3,.7),0.);
 vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);vec3 rd=normalize(f*mix(1.9,1.75,uTall)+uv.x*r+uv.y*u);
 float t=4.;vec2 h=vec2(0.);bool hit=false;for(int i=0;i<96;i++){vec3 p=ro+rd*t;h=map(p);if(h.x<.002*(1.+t*.1)){hit=true;break;}t+=h.x*.85;if(t>60.)break;}
 vec3 fog=vec3(.008,.009,.011),col=fog;
 if(hit){vec3 p=ro+rd*t,n=nor(p);float l=lane(p.z),z=p.z-l*LN;
  float ao=clamp(map(p+n*.35).x/.35,0.,1.)*.65+.35;
  // 天井の照明と、機械の口からもれる光
  float top=(max(n.y,0.)*.55+.07+.18*max(n.z,0.))*mix(.55,1.,smoothstep(-9.,1.,p.x));vec3 gl=vec3(0.);
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 L=vec3(s*1.05,1.6,l*LN)-p;float d=dot(L,L);gl+=vec3(1.,.93,.82)*(max(dot(n,normalize(L)),0.)*.8+.2)/(1.+d*1.5)*(s>0.?1.25:.7);}
  vec3 base=vec3(.05);float rough=1.;
  if(h.y<1.5){{vec2 j=abs(fract(p.xz/3.)-.5);base=vec3(.034)*(max(j.x,j.y)>.494?.5:1.);}}
  else if(h.y<2.5){float w=mod(p.x-uS*SP,.4);base=vec3(.05)*(w<.03?.4:1.);}
  else if(h.y<3.5)base=boxCol(p,n,l);
  else if(h.y<4.5)base=vec3(.075,.078,.083);
  col=base*(top*1.5+gl*(2.8+uHit*4.))*ao;
  if(h.y>2.5&&h.y<3.5)col+=base*smoothstep(0.,.02,p.x)*.75;
  if(h.y>4.5)col=vec3(1.,.93,.8)*(2.6+uHit*6.);
  // 床に映る作品の色
  if(h.y<1.5||(h.y<2.5&&n.y>.5)){float x=p.x-roll(l);vec3 c=pic(floor(x/SP)*5.+l*3.+80.,vec2(.5+(mod(x,SP)/SP-.5)*.7,.35));float dz=h.y<1.5?exp(-abs(abs(z)-1.5)*1.4)*.12:.18;col+=c*dz*smoothstep(-.1,.6,p.x)*ao;}
  col=mix(col,fog,1.-exp(-max(t-mix(10.,15.,uTall),0.)*.085));}
 col=col/(1.+col*.45);col=pow(col,vec3(1./2.2));col+=(hash(gl_FragCoord.xy*.01+fract(uT))-.5)*.012;o=vec4(col,1.);}`;
export async function start(canvas,{touch,say}){
 const gl=context(canvas),{p,u}=program(gl,full,FS),vao=gl.createVertexArray();
 const sheet=document.createElement('canvas');sheet.width=sheet.height=1440;const c=sheet.getContext('2d');
 await Promise.all(show.map((no,i)=>new Promise(done=>{const im=new Image;im.onload=()=>{const s=im.naturalHeight,x=i%4,y=3-Math.floor(i/4);c.drawImage(im,(im.naturalWidth-s)/2,0,s,s,x*360,y*360,360,360);done()};im.onerror=done;im.src=`../thumbs/${no}.webp`})));
 const tex=texture(gl,sheet);let line=0,from=0,phase=0,hit=0,rush=0,cam=[0,0],tall=0;
 say(`白い箱が、作品になって出てくる\n${touch?'タップ':'クリック'}すると一気に流れます`);
 return {pixels:touch?4.5e5:1.1e6,resize(w,h){gl.viewport(0,0,w,h);tall=Math.max(0,Math.min(1,(h/w-.7)/.8))},
  frame(t,dt,ptr){
   if(ptr.tap)rush=5;
   // 工場の流れ：1箱分進む → 止まって加工 → 進む
   phase+=dt*(rush>0?2.6:.5);if(phase>=1){phase-=1;from++;hit=1;if(rush>0)rush--}
   const k0=Math.min(1,phase/.62),e=k0*k0*(3-2*k0);line=from+e;hit*=Math.exp(-dt*4);
   const tx=ptr.seen?(ptr.x-.5)*2:Math.sin(t*.2)*.6,ty=ptr.seen?(.5-ptr.y)*2:0,k=1-Math.exp(-dt*2.5);cam[0]+=(tx-cam[0])*k;cam[1]+=(ty-cam[1])*k;
   gl.useProgram(p);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u.uA,0);gl.uniform2f(u.uR,canvas.width,canvas.height);gl.uniform2f(u.uCam,cam[0],cam[1]);gl.uniform1f(u.uT,t%10);gl.uniform1f(u.uS,(line+.5)%160);gl.uniform1f(u.uHit,hit);gl.uniform1f(u.uTall,tall);gl.drawArrays(gl.TRIANGLES,0,3)},
  destroy(){release(gl)}};
}
