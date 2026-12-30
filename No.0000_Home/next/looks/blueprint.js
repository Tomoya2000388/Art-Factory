// 案8 設計図：図面が線で描かれ、窓や柱が立体に起き上がり、映像が灯る。
// その後は図面に戻らず、全作品を順不同で4秒ごとに投影し続ける。
import {context,program,full,texture,release} from '../gl.js';
import {works} from '../catalog.js';
const EACH=4,SWAP=1.2; // 1作品の秒数と、そのうち切り替わりにかける秒数
const FS=`uniform vec2 uR,uCam;uniform float uT,uTall,uDraw,uUp,uLit,uX;uniform vec2 uO,uG;uniform vec3 uCA,uCB;uniform sampler2D uS,uA,uB;out vec4 o;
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
  float a=smoothstep(0.,.12,uLit*1.4-length((cc-vec2(-1.,2.))/vec2(10.,6.))-hash(cc)*.15);vec2 iu=vec2(p.x/(2.*X),(p.y/Y-.5)*(Y/(2.*X))*1.7778);
  // 次の作品は、毎回違う窓から1マスずつ広がる
  float b=smoothstep(0.,.12,uX*1.42-length((cc-uO)/vec2(10.,6.))-hash(cc+uO)*.15);vec3 im=mix(pow(textureLod(uA,iu*uCA.z+uCA.xy,0.).rgb,vec3(1.7))*uG.x,pow(textureLod(uB,iu*uCB.z+uCB.xy,0.).rgb,vec3(1.7))*uG.y,b)*2.1;
  float glow=b*(1.-b)*4.*smoothstep(.03,.008,abs(w-.03))*step(.7,n.z);
  float gls=step(w,0.)*step(p.z,e*1.5-.3);a*=step(e*.12,p.z);vec3 night=vec3(.045,.062,.10)*(.3+1.1*df)*ao*(1.-.5*gls)+vec3(.42,.56,.80)*smoothstep(.022,.006,abs(w-.03))*step(.7,n.z)*.3;c=mix(c,night+im*(max(n.z,0.)*.95+.05)*ao*(1.-.45*gls),a*e);c+=glow*a*e*1.2;}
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
 // 黒い余白の多い作品は、絵のある所に寄せて明るさもそろえる
 const mini=document.createElement('canvas');mini.width=64;mini.height=36;const mc=mini.getContext('2d',{willReadFrequently:true});
 const frame=im=>{mc.drawImage(im,0,0,64,36);const d=mc.getImageData(0,0,64,36).data,X=new Float32Array(64),Y=new Float32Array(36);let n=0;for(let i=0;i<2304;i++){const v=Math.max(d[i*4],d[i*4+1],d[i*4+2]);if(v>38){n++;X[i%64]++;Y[i>>6]++}}
  if(n<12)return {x:.5,y:.5,s:.95,g:1.6};const cut=(A)=>{let q=0,a=0,b=A.length;for(let i=0;i<A.length;i++){q+=A[i];if(q<=n*.02)a=i+1;if(q<n*.98)b=i+2}return [a/A.length,Math.min(1,b/A.length)]},[x0,x1]=cut(X),[y0,y1]=cut(Y);
  // 絵が壁を埋めるように、短い方に合わせて切り出す
  const s=Math.max(.42,Math.min(.95,Math.min(x1-x0,(y1-y0)/1.067)*1.04)),lim=(v,h)=>h>=.5?.5:Math.max(h,Math.min(1-h,v));
  let sum=0,m=0;const cx=lim((x0+x1)/2,s*.5),cy=lim((y0+y1)/2,s*.534);for(let y=0;y<36;y++)for(let x=0;x<64;x++)if(Math.abs(x/64-cx)<s*.5&&Math.abs(y/36-cy)<s*.534){const i=(y*64+x)*4;sum+=Math.max(d[i],d[i+1],d[i+2])/255;m++}
  return {x:cx,y:1-cy,s,g:Math.max(.85,Math.min(2.2,.42/(sum/Math.max(1,m)+.02)))}};
 // 全作品を切り混ぜて順に出す。一巡するまで同じ作品は出ない
 let deck=[],last=null;const pull=()=>{if(!deck.length){deck=[...works];for(let i=deck.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[deck[i],deck[k]]=[deck[k],deck[i]]}if(deck.at(-1)===last)deck.unshift(deck.pop())}return last=deck.pop()};
 const load=async no=>{for(let n=0;n<8;n++){const w=no?works.find(w=>w.no===no):pull(),im=new Image;im.src=`../thumbs/${w.no}.webp`;try{await im.decode();return {w,im,tex:null,c:frame(im)}}catch{}}throw Error('作品の画像を読み込めません')};
 const ready=s=>{s.tex||=texture(gl,s.im)};
 let a=await load(),b=null,age=0,ageB=0,swap=-1,org=[0,2],time=0,cam=[0,0],tall=0,gone=false;ready(a);
 const fetchNext=()=>load().then(s=>{if(!gone)b=s}).catch(()=>{});void fetchNext();
 const S=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)},LIT=9,DONE=11.6;
 return {pixels:touch?5e5:1.2e6,resize(w,h){gl.viewport(0,0,w,h);tall=Math.max(0,Math.min(1,(h/w-.7)/.8))},
  frame(t,dt,ptr){
   time=still?DONE:Math.min(DONE,time+dt);if(time>=DONE)age+=dt;
   if(time>=DONE&&!still){
    if(swap<0&&age>=EACH&&b){swap=0;ageB=0;org=[Math.floor(Math.random()*10)-5,Math.floor(Math.random()*5)];ready(b)}
    if(swap>=0){swap+=dt/SWAP;ageB+=dt;if(swap>=1){gl.deleteTexture(a.tex);a=b;b=null;age=ageB;swap=-1;void fetchNext()}}}
   const on=swap>.4?b:a;say(time<5.2?'図面を描いています':time<LIT?'立体に起こしています':`投影中\nNo.${on.w.no} ${on.w.name}`);
   const ink=Math.min(1,time/5),up=S(5.2,9,time),lit=S(LIT,DONE,time),view=(s,x)=>[s.c.x,s.c.y,s.c.s*(1-.06*Math.min(1,x/(EACH+SWAP)))],nx=b||a;
   const tx=ptr.seen?(ptr.x-.5)*2:Math.sin(t*.25)*.6,ty=ptr.seen?(.5-ptr.y)*2:0,k=1-Math.exp(-dt*2.5);cam[0]+=(tx-cam[0])*k;cam[1]+=(ty-cam[1])*k;
   gl.useProgram(p);gl.bindVertexArray(vao);[draw,a.tex,(b&&b.tex)||a.tex].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});gl.uniform1i(u.uS,0);gl.uniform1i(u.uA,1);gl.uniform1i(u.uB,2);gl.uniform2f(u.uR,canvas.width,canvas.height);gl.uniform2f(u.uCam,...cam);gl.uniform1f(u.uT,t%10);gl.uniform1f(u.uTall,tall);gl.uniform1f(u.uDraw,ink);gl.uniform1f(u.uUp,up);gl.uniform1f(u.uLit,lit);gl.uniform1f(u.uX,Math.max(0,swap));gl.uniform2f(u.uO,...org);gl.uniform3f(u.uCA,...view(a,age));gl.uniform3f(u.uCB,...view(nx,ageB));gl.uniform2f(u.uG,a.c.g,nx.c.g);gl.drawArrays(gl.TRIANGLES,0,3)},
  set(x){time=x;still=false},async pick(no){a=await load(no);ready(a);age=1;swap=-1;time=DONE},state:()=>({time,swap,now:a.w.no,next:b?.w.no}),destroy(){gone=true;release(gl)}};
}
