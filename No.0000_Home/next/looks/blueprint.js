// 案8 設計図：図面が線で描かれ、窓や柱が立体に起き上がり、映像が灯る。
// その後は図面に戻らず、全作品を順不同で4秒ごとに投影し続ける。押すとすぐ次の作品に進む。
// 建物は三角形の面で組み、MSAAと影の地図で描く（画面の画素数いっぱいまで細かく描ける）。
import {context,program,texture,release} from '../gl.js';
import {works} from '../catalog.js';
const EACH=4,SWAP=1.2; // 1作品の秒数と、そのうち切り替わりにかける秒数
const BW=1.25,FH=1.5,NX=5,NY=5,X=NX*BW,Y=NY*FH,L=(v=>{const l=Math.hypot(...v);return v.map(a=>a/l)})([-.55,.65,.8]);
const COMMON=`const float BW=1.25,FH=1.5,NX=5.,NY=5.,X=6.25,Y=7.5;
float rise(float x,float u){float k=clamp(u*1.7-(x/X*.5+.5)*.7,0.,1.);return k*k*(3.-2.*k);}
`;
const VS=COMMON+`layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in float k;uniform mat4 uVP,uLP;uniform float uUp;out vec3 P,N;out float K;out vec4 Q;
void main(){vec3 p=a;if(k>.5)p.z*=rise(clamp(a.x,-X,X),uUp);P=p;N=n;K=k;Q=uLP*vec4(p+n*.035,1.);gl_Position=uVP*vec4(p,1.);}`;
const DEPTH=COMMON+`layout(location=0) in vec3 a;layout(location=2) in float k;uniform mat4 uLP;uniform float uUp;void main(){vec3 p=a;p.z*=rise(clamp(a.x,-X,X),uUp);gl_Position=uLP*vec4(p,1.);}`;
// 面の種類 K：0紙 1壁 2ガラス 3枠・柱・帯 4窓の内側の側面
const FS=COMMON+`in vec3 P,N;in float K;in vec4 Q;uniform float uUp,uLit,uDraw,uX,uTall;uniform vec2 uO,uG;uniform vec3 uCA,uCB,uEye;uniform sampler2D uS,uA,uB;uniform highp sampler2DShadow uD;out vec4 o;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float win(vec2 p,vec2 c){vec2 q=p-(c+.5)*vec2(BW,FH);float a=max(step(c.y,.5),step(NY-1.5,c.y));if(a<.5)return bx(q,vec2(.31,.46));return min(bx(q-vec2(0.,-.2),vec2(.4,.36)),length(q-vec2(0.,.16))-.4);}
float lineAt(float d,float px){float w=fwidth(d)+1e-5;return smoothstep(px+.7,px-.7,abs(d)/w)*min(1.,.02/w);}
void main(){vec3 n=normalize(N),l=vec3(${L.map(v=>v.toFixed(5)).join(',')});float e=rise(clamp(P.x,-X,X),uUp);bool wall=K>.5;
 vec2 cc=vec2(clamp(floor(P.x/BW),-NX,NX-1.),clamp(floor(P.y/FH),0.,NY-1.));float w=win(P.xy,cc);
 // 影：近くの16点を平均してふちを柔らかくする
 float sh=1.;if(uUp>0.){vec3 q=Q.xyz/Q.w*.5+.5;sh=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)sh+=texture(uD,vec3(q.xy+(vec2(float(x),float(y))-1.5)*.00085,q.z-.0012));sh/=16.;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)sh=1.;}
 float df=max(dot(n,l),0.);float z=P.z/max(e,.02);
 float ao=1.;
 if(wall){if(K<1.5){float px=abs(P.x-BW*clamp(floor(P.x/BW+.5),-NX,NX))-.1,ly=abs(P.y-FH*clamp(floor(P.y/FH+.5),0.,NY))-.05;ao=mix(1.,.62+.38*smoothstep(0.,.16,min(px,ly)),step(.7,n.z))*(.8+.2*smoothstep(.12,.2,w));}
  else if(K<2.5)ao=mix(.42,1.,smoothstep(0.,.30,-w));else if(K>3.5)ao=mix(.45,1.,smoothstep(.95,1.5,z));ao=mix(1.,ao,e);}
 else{float d=bx(P.xy-vec2(0.,Y*.5),vec2(X,Y*.5));ao=1.-.55*exp(-max(d,0.)*2.2)*rise(clamp(P.x,-X,X),uUp);}
 vec3 blue=mix(vec3(.018,.062,.165),vec3(.0035,.0075,.018),uLit*.95);
 vec2 su=vec2((P.x+12.)/24.,(P.y+3.4)/13.5);vec4 s4=texture(uS,su);if(su.x<0.||su.x>1.||su.y<0.||su.y>1.)s4=vec4(0.);
 float ink=s4.r*smoothstep(0.,.03,uDraw*1.05-s4.g);
 ink*=1.-uTall*smoothstep(-2.2,-2.28,P.y);ink*=1.-uLit*.8*smoothstep(-1.2,-1.5,P.y); // 縦長の画面では、題字に重なる図面名を消す
 vec2 g=abs(fract(P.xy/1.25+.5)-.5)*1.25,gs=abs(fract(P.xy/.25+.5)-.5)*.25,fw=fwidth(P.xy)+1e-5;
 float grid=max(smoothstep(1.4,.3,g.x/fw.x)*min(1.,.03/fw.x),smoothstep(1.4,.3,g.y/fw.y)*min(1.,.03/fw.y))*.07+max(smoothstep(1.3,.2,gs.x/fw.x)*min(1.,.022/fw.x),smoothstep(1.3,.2,gs.y/fw.y)*min(1.,.022/fw.y))*.028;
 float light=df*mix(1.,sh,.85);
 vec3 c=blue*(.62+.72*light)*ao;c+=vec3(.75,.86,1.)*grid*(1.-uLit*.75)*(wall?1.-e:1.);
 c+=vec3(.86,.93,1.)*ink*(wall?.9*(1.-e):.8*(1.-.7*uLit));
 if(wall&&uUp>0.){
  float front=step(.7,n.z),gls=step(1.5,K)*step(K,2.5);
  float ed=max(lineAt(w-.03,.9),lineAt(w-.12,.9))*front*step(K,3.5)*(1.-gls);
  // 起き上がったばかりの白い模型
  vec3 model=mix(vec3(.10,.20,.40),vec3(.40,.56,.82),light)*ao*(.75+.25*max(n.z,0.))*(1.-.35*gls);
  float stone=.93+.07*hash(floor(vec2(P.x*1.6+floor(P.y*4.)*.5,P.y*4.)));
  c+=model*e*(1.-uLit)*.85+vec3(.85,.93,1.)*ed*e*(1.-uLit)*.55;
  // 映像。光の当たらない壁も、夜の石の色と窓の線で建物に見えるようにする
  float a=smoothstep(0.,.12,uLit*1.4-length((cc-vec2(-1.,2.))/vec2(10.,6.))-hash(cc)*.15);
  vec2 iu=vec2(P.x/(2.*X),(P.y/Y-.5)*(Y/(2.*X))*1.7778);
  float b=smoothstep(0.,.12,uX*1.42-length((cc-uO)/vec2(10.,6.))-hash(cc+uO)*.15);
  vec3 im=mix(pow(texture(uA,iu*uCA.z+uCA.xy).rgb,vec3(1.7))*uG.x,pow(texture(uB,iu*uCB.z+uCB.xy).rgb,vec3(1.7))*uG.y,b)*1.55;
  vec3 v=normalize(uEye-P);float spec=pow(max(dot(reflect(-l,n),v),0.),40.)*gls*.25;
  vec3 night=vec3(.045,.062,.10)*(.32+1.15*light)*ao*stone*(1.-.45*gls)+vec3(.42,.56,.80)*ed*.22+spec*vec3(.5,.6,.8);
  float face=max(n.z,0.);vec3 lit=night+im*(face*(.72+.42*light)+(1.-face)*(.07+.12*light))*ao*stone*(1.-.42*gls);
  c=mix(c,lit,a*e);
  c+=(b*(1.-b)*4.)*max(ed,lineAt(w-.03,2.2)*front*(1.-gls))*a*e*1.3;}
 c=mix(c,.55+.45*(1.-exp(-(c-.55)/.45)),step(.55,c));c=pow(max(c,0.),vec3(1./2.2));c+=(hash(gl_FragCoord.xy*.013)-.5)/200.;o=vec4(c,1.);}`;
// 建物の形。奥行きは「起き上がり」に掛け合わせる値で持つ
function mesh(){
 const v=[],tri=(a,b,c,na,nb,nc,k)=>{v.push(...a,...na,k,...b,...nb,k,...c,...nc,k)},quad=(a,b,c,d,n,k,n2=n)=>{tri(a,b,c,n,n2,n2,k);tri(a,c,d,n,n2,n,k)};
 const F=[0,0,1];
 // x方向は細かく分け、左から順に起き上がれるようにする
 const box=(x0,x1,y0,y1,z0,z1,k)=>{const n=Math.max(1,Math.ceil((x1-x0)/.3125));for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n;quad([a,y0,z1],[b,y0,z1],[b,y1,z1],[a,y1,z1],F,k);quad([a,y1,z1],[b,y1,z1],[b,y1,z0],[a,y1,z0],[0,1,0],k);quad([a,y0,z0],[b,y0,z0],[b,y0,z1],[a,y0,z1],[0,-1,0],k)}
  quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],k);quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],k)};
 // 窓の外形（gだけ外へ広げる）を、中心から見た角度で並べる
 const shape=(arch,g)=>{const q=[];if(arch){const r=.4+g;q.push([-r,-.56-g],[r,-.56-g],[r,.16]);for(let i=1;i<28;i++){const t=Math.PI*i/28;q.push([Math.cos(t)*r,.16+Math.sin(t)*r])}q.push([-r,.16])}else{const w=.31+g,h=.46+g;q.push([-w,-h],[w,-h],[w,h],[-w,h])}return q};
 const hit=(q,t)=>{const dx=Math.cos(t),dy=Math.sin(t);let best=9;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],ex=b[0]-a[0],ey=b[1]-a[1],d=dx*ey-dy*ex;if(Math.abs(d)<1e-9)continue;const s=(a[0]*ey-a[1]*ex)/d,u=(a[0]*dy-a[1]*dx)/d;if(s>0&&u>-1e-6&&u<1+1e-6)best=Math.min(best,s)}return [dx*best,dy*best]};
 for(let j=0;j<NY;j++)for(let i=-NX;i<NX;i++){const arch=j===0||j===NY-1,cx=(i+.5)*BW,cy=(j+.5)*FH,at=(p,z)=>[cx+p[0],cy+p[1],z],cell=[[-BW/2,-FH/2],[BW/2,-FH/2],[BW/2,FH/2],[-BW/2,FH/2]],gs=[-.055,0,.03,.12],qs=gs.map(g=>shape(arch,g));
  const T=[...new Set([...cell,...qs.flat()].map(p=>+Math.atan2(p[1],p[0]).toFixed(5)))].sort((a,b)=>a-b);
  const R=[...qs,cell].map(q=>T.map(t=>hit(q,t))),strip=(A,B,za,zb,k,nf)=>{for(let m=0;m<T.length;m++){const o=(m+1)%T.length;const n=nf?nf(A[m],A[o]):F;quad(at(A[m],za),at(B[m],zb),at(B[o],zb),at(A[o],za),n,k)}};
  const inn=(a,b)=>{const x=b[1]-a[1],y=a[0]-b[0],l=Math.hypot(x,y)||1;return [-x/l,-y/l,0]},out=(a,b)=>inn(a,b).map(x=>-x);
  strip(R[1],R[4],1.5,1.5,1);strip(R[1],R[1],1.5,.95,4,inn);
  for(let m=0;m<T.length;m++){const o=(m+1)%T.length;tri(at([0,0],.95),at(R[1][m],.95),at(R[1][o],.95),F,F,F,2)}
  strip(R[0],R[1],1.03,1.03,3);strip(R[0],R[0],1.03,.95,3,inn);
  strip(R[2],R[3],1.59,1.59,3);strip(R[3],R[3],1.59,1.5,3,out);strip(R[2],R[2],1.59,1.5,3,inn);
  const w=arch?.4:.31,b=arch?-.56:-.46,t=arch?.56:.46;box(cx-.018,cx+.018,cy+b,cy+t,.95,1.02,3);box(cx-w,cx+w,cy-.018,cy+.018,.95,1.02,3);
  box(cx-w-.15,cx+w+.15,cy+b-.17,cy+b-.09,1.5,1.7,3);
  if(arch)box(cx-.055,cx+.055,cy+.5,cy+.72,1.5,1.66,3)}
 for(let i=-NX;i<=NX;i++){const x=i*BW,a=Math.max(-X,x-.1),b=Math.min(X,x+.1);box(a,b,0,Y,1.5,1.63,3);for(let j=0;j<NY;j++){box(Math.max(-X,x-.13),Math.min(X,x+.13),j*FH+(j?.05:0),j*FH+.17,1.5,1.665,3);box(Math.max(-X,x-.13),Math.min(X,x+.13),(j+1)*FH-.2,(j+1)*FH-.12,1.5,1.665,3)}}
 for(let j=1;j<NY;j++){box(-X-.06,X+.06,j*FH-.05,j*FH+.05,0,1.72,3);box(-X-.03,X+.03,j*FH-.1,j*FH-.05,0,1.67,3)}
 // 軒：歯飾りつき
 box(-X-.05,X+.05,Y-.1,Y,0,1.7,3);for(let i=0;i<50;i++){const x=-X+.125+i*.25;box(x-.06,x+.06,Y-.02,Y+.08,1.5,1.83,3)}box(-X-.14,X+.14,Y+.08,Y+.2,0,1.92,3);box(-X-.18,X+.18,Y+.2,Y+.26,0,1.97,3);
 box(-X-.05,X+.05,0,.06,0,1.7,3);
 box(-X,-X+.001,0,Y,0,1.5,1);box(X-.001,X,0,Y,0,1.5,1);box(-X,X,Y,Y+.08,0,1.5,1);
 const n=v.length/7;for(const [a,b,c] of [[[-90,-90,0],[90,-90,0],[90,90,0]],[[-90,-90,0],[90,90,0],[-90,90,0]]])tri(a,b,c,F,F,F,0);
 return {data:new Float32Array(v),n};
}
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
const view=(eye,f)=>{const r=norm(cross(f,[0,1,0])),u=cross(r,f);return {r,u,m:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1])}};
// 図面。赤=線の濃さ、緑=描く順番
function sheet(){const Q=4096/2400,W=2400,H=1350,b=document.createElement('canvas');b.width=4096;b.height=2304;const c=b.getContext('2d'),k=100,X=x=>(x+12)*k,Y=y=>H-(y+3.4)*k;c.scale(Q,Q);c.fillStyle='#000';c.fillRect(0,0,W,H);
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
 const gl=context(canvas,{antialias:true}),main=program(gl,VS,FS),dep=program(gl,DEPTH,'void main(){}'),geo=mesh(),vao=gl.createVertexArray(),buf=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,geo.data,gl.STATIC_DRAW);[[3,0],[3,12],[1,24]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o)});
 const an=gl.getExtension('EXT_texture_filter_anisotropic'),sharp=t=>{if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(16,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return t};
 const draw=sharp(texture(gl,sheet(),{mip:true}));
 // 影の地図
 const SZ=touch?2048:4096,smap=gl.createTexture(),fbo=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,smap);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SZ,SZ);
 for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,smap,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const LV=view([L[0]*20,Y/2+L[1]*20,L[2]*20],L.map(x=>-x)).m,LP=mul(new Float32Array([1/8.6,0,0,0,0,1/8.6,0,0,0,0,-1/15,0,0,0,-20/15,1]),LV);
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
 const load=async no=>{for(let n=0;n<8;n++){const w=no?works.find(w=>w.no===no):pull();for(const d of ['stills','thumbs']){const im=new Image;im.src=`../${d}/${w.no}.webp`;try{await im.decode();if(gone)return null;return {w,c:frame(im),tex:sharp(texture(gl,im,{mip:true}))}}catch{}}}throw Error('作品の画像を読み込めません')};
 let gone=false,busy=false,a=await load(),b=null,age=0,ageB=0,swap=-1,want=0,org=[0,2],time=0,ptrs=[0,0],turn=0,tall=0,shadowAt=-1,cam=null;const queue=[];
 // 続けて押されても待たせないよう、3作品先まで読んでおく
 const fill=async()=>{if(busy||gone||still)return;busy=true;try{while(queue.length<3&&!gone){const s=await load();if(s)queue.push(s)}}catch{}busy=false};void fill();
 const S=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)},LIT=9,DONE=11.6;
 // 押した所にある窓。建物の外なら、おまかせ
 const cellAt=(x,y)=>{if(!cam)return null;const A=canvas.width/canvas.height,ux=(x*2-1)*A/3.6,uy=(1-y*2)/3.6,d=[0,1,2].map(i=>cam.f[i]+cam.r[i]*ux+cam.u[i]*uy),t=(1.5-cam.eye[2])/d[2],px=cam.eye[0]+d[0]*t,py=cam.eye[1]+d[1]*t;return Math.abs(px)<X&&py>0&&py<Y?[Math.floor(px/BW),Math.floor(py/FH)]:null};
 const begin=o=>{b=queue.shift();void fill();swap=0;ageB=0;org=o||[Math.floor(Math.random()*10)-5,Math.floor(Math.random()*5)]},settle=()=>{gl.deleteTexture(a.tex);a=b;b=null;age=ageB;swap=-1};
 return {pixels:touch?4.5e6:9e6,resize(w,h){tall=Math.max(0,Math.min(1,(h/w-.7)/.8))},
  frame(t,dt,ptr){
   time=still?DONE:Math.min(DONE,time+dt);
   if(ptr.tap&&!still){if(time<LIT)time=time<5.2?5.2:LIT;else{time=DONE;want=1;ptr={...ptr,at:cellAt(ptr.tap.x,ptr.tap.y)};if(swap>=0)settle()}}
   if(time>=DONE&&!still){age+=dt;if(swap<0&&(want||age>=EACH)&&queue.length){begin(ptr.at);want=0}if(swap>=0){swap+=dt/SWAP;ageB+=dt;if(swap>=1)settle()}}
   const on=swap>.4?b:a;say(time<5.2?'図面を描いています':time<LIT?'立体に起こしています':`投影中：No.${on.w.no} ${on.w.name}${still?'':touch?'\nタップで次の作品へ':'\nクリックで次の作品へ'}`);
   const ink=Math.min(1,time/5),up=S(5.2,9,time),lit=S(LIT,DONE,time),see=(s,x)=>[s.c.x,s.c.y,s.c.s*(1-.06*Math.min(1,x/(EACH+SWAP)))],nx=b||a;
   // カメラ：起き上がった後は、左右・上下・遠近をゆっくり回り続ける
   if(time>5.2)turn+=dt;const k=1-Math.exp(-dt*2.5);ptrs[0]+=((ptr.seen&&!touch?(ptr.x-.5)*2:0)-ptrs[0])*k;ptrs[1]+=((ptr.seen&&!touch?(.5-ptr.y)*2:0)-ptrs[1])*k;
   const go=S(0,7,turn),yaw=up*(-.60*Math.cos(turn*.135)*go-.60*(1-go))+ptrs[0]*.07,el=up*(-.15+go*(.02+.19*Math.sin(turn*.093)))+ptrs[1]*.05,near=1+up*go*.09*Math.sin(turn*.071);
   const dist=(21.5+2.5*up)*(1+.78*tall)*near,ta=[-2.9+3.05*tall,Y*.5-.95-4.75*tall,.5],dir=[Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el)],eye=ta.map((v,i)=>v+dir[i]*dist),f=dir.map(v=>-v),V=view(eye,f),A=canvas.width/canvas.height,n=dist*.45,z=dist*4;cam={eye,f,r:V.r,u:V.u};
   const VP=mul(new Float32Array([3.6/A,0,0,0,0,3.6,0,0,0,0,-(z+n)/(z-n),-1,0,0,-2*z*n/(z-n),0]),V.m);
   gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(vao);
   if(up>0&&up!==shadowAt){shadowAt=up;gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,SZ,SZ);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(dep.p);gl.uniformMatrix4fv(dep.u.uLP,false,LP);gl.uniform1f(dep.u.uUp,up);gl.drawArrays(gl.TRIANGLES,0,geo.n);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
   const u=main.u;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(main.p);
   [draw,a.tex,nx.tex,smap].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.uS,0);gl.uniform1i(u.uA,1);gl.uniform1i(u.uB,2);gl.uniform1i(u.uD,3);
   gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uLP,false,LP);gl.uniform3f(u.uEye,...eye);gl.uniform1f(u.uDraw,ink);gl.uniform1f(u.uTall,tall);gl.uniform1f(u.uUp,up);gl.uniform1f(u.uLit,lit);gl.uniform1f(u.uX,Math.max(0,swap));gl.uniform2f(u.uO,...org);gl.uniform3f(u.uCA,...see(a,age));gl.uniform3f(u.uCB,...see(nx,ageB));gl.uniform2f(u.uG,a.c.g,nx.c.g);
   if(up>0)gl.drawArrays(gl.TRIANGLES,0,geo.n);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,2);gl.drawArrays(gl.TRIANGLES,geo.n,6);gl.disable(gl.POLYGON_OFFSET_FILL)},
  set(x,y){time=x;still=false;if(y!=null)turn=y},async pick(no){a=await load(no);age=1;swap=-1;time=DONE},state:()=>({time,swap,now:a.w.no,next:b?.w.no,queue:queue.length}),tris:geo.n/3,destroy(){gone=true;release(gl)}};
}
