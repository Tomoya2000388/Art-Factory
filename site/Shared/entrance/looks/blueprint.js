// 案8 設計図：洋館の図面が線で描かれ、窓や柱が立体に起き上がり、映像が灯る。
// その後は図面に戻らず、全作品を順不同で4秒ごとに投影し続ける。押すとすぐ次の作品に進む。
// 建物は、作品の見本と同じ洋館（studio/mansion.js の寸法）を、そのまま立体にしたもの。
// 投影する絵（stills/）はその洋館に合わせて作った3840×1080の素材で、1画素ずつ壁や窓の位置に重なる。
import {context,program,texture,release} from '../gl.js';
import {works as tools} from '../../../Tools/catalog.js?v=10';
import {works as plays} from '../../../Interactive/catalog.js?v=2';
import {MANSION as M} from '../../studio/mansion.js?v=20261231-14';
const works=[...tools.map(w=>({id:w.id,still:new URL(`../../../Tools/media/stills/${w.id}.webp?v=3`,import.meta.url).href})),...plays.map(w=>({id:w.id,still:new URL(`../../../Interactive/media/stills/${w.id}.webp?v=3`,import.meta.url).href}))];
const EACH=4,SWAP=1.2; // 1作品の秒数と、そのうち切り替わりにかける秒数
const U=150,GL=1030,X=1790/U,TOP=996/U,px=x=>(x-1920)/U,py=y=>(GL-y)/U,L=(v=>{const l=Math.hypot(...v);return v.map(a=>a/l)})([-.55,.65,.8]);
const COMMON=`const float X=${X.toFixed(5)},Y=${(860/U).toFixed(5)};
float rise(float x,float u){float k=clamp(u*1.7-(x/X*.5+.5)*.7,0.,1.);return k*k*(3.-2.*k);}
`;
const VS=COMMON+`layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in vec4 k;uniform mat4 uVP,uLP;uniform float uUp;out vec3 P,N;out vec4 Q;out float D;flat out float K;flat out vec2 C;
void main(){vec3 p=a;if(k.x>.5)p.z*=rise(clamp(a.x,-X,X),uUp);P=p;N=n;K=k.x;D=k.y;C=k.zw;Q=uLP*vec4(p+n*.035,1.);gl_Position=uVP*vec4(p,1.);}`;
const DEPTH=COMMON+`layout(location=0) in vec3 a;layout(location=2) in vec4 k;uniform mat4 uLP;uniform float uUp;void main(){vec3 p=a;p.z*=rise(clamp(a.x,-X,X),uUp);gl_Position=uLP*vec4(p,1.);}`;
// 面の種類 K：0紙 1壁 2ガラス 3柱・帯 4窓の内側の側面 5窓を囲む枠。D：窓の縁からの距離。C：その面が属する窓の位置（切り替わりの順番に使う）
const FS=COMMON+`in vec3 P,N;in vec4 Q;in float D;flat in float K;flat in vec2 C;uniform float uUp,uLit,uDraw,uX,uTall,uDark;uniform vec2 uO,uG,uPx;uniform vec3 uEye,uMA,uMB;uniform sampler2D uS,uA,uB;uniform highp sampler2DShadow uD;out vec4 o;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float lineAt(float d,float px){float w=fwidth(d)+1e-5;return smoothstep(px+.7,px-.7,abs(d)/w)*min(1.,.02/w);}
void main(){vec3 n=normalize(N),l=vec3(${L.map(v=>v.toFixed(5)).join(',')});float e=rise(clamp(P.x,-X,X),uUp);bool wall=K>.5;
 // 影：近くの16点を平均してふちを柔らかくする
 float sh=1.;if(uUp>0.){vec3 q=Q.xyz/Q.w*.5+.5;sh=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)sh+=texture(uD,vec3(q.xy+(vec2(float(x),float(y))-1.5)*.0006,q.z-.0012));sh/=16.;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)sh=1.;}
 float df=max(dot(n,l),0.);float ao=1.;
 if(wall){if(K<1.5)ao=.78+.22*smoothstep(.10,.24,D);else if(K<2.5)ao=mix(.42,1.,smoothstep(0.,.3,-D));else if(K>3.5&&K<4.5)ao=mix(1.,.45,smoothstep(0.,1.,D));ao=mix(1.,ao,e);}
 else{float d=bx(P.xy-vec2(0.,Y*.5),vec2(X,Y*.5));ao=1.-.55*exp(-max(d,0.)*2.2)*rise(clamp(P.x,-X,X),uUp);}
 vec3 blue=mix(vec3(.018,.062,.165),vec3(.0035,.0075,.018),uLit*.95);
 // uDark＝1：黒い図面。紙も線も模型も、青みのない色にする
 blue=mix(blue,mix(vec3(.0040,.0044,.0048),vec3(.0022,.0025,.0028),uLit),uDark);vec3 pen=mix(vec3(.86,.93,1.),vec3(.96,.955,.94),uDark);
 vec2 su=vec2((P.x+16.)/32.,(P.y+3.6)/12.);vec4 s4=texture(uS,su);if(su.x<0.||su.x>1.||su.y<0.||su.y>1.)s4=vec4(0.);
 float ink=s4.r*smoothstep(0.,.03,uDraw*1.05-s4.g);
 // 題字と入口に重なる所の線は薄くする
 vec2 sc=gl_FragCoord.xy/uPx;ink*=1.-.86*mix(smoothstep(.40,.30,sc.x)*smoothstep(.56,.52,sc.y),smoothstep(.60,.56,sc.y),uTall);ink*=1.-uLit*.8*smoothstep(-.5,-.8,P.y);
 vec2 g=abs(fract(P.xy/1.25+.5)-.5)*1.25,gs=abs(fract(P.xy/.25+.5)-.5)*.25,fw=fwidth(P.xy)+1e-5;
 float grid=max(smoothstep(1.4,.3,g.x/fw.x)*min(1.,.03/fw.x),smoothstep(1.4,.3,g.y/fw.y)*min(1.,.03/fw.y))*.07+max(smoothstep(1.3,.2,gs.x/fw.x)*min(1.,.022/fw.x),smoothstep(1.3,.2,gs.y/fw.y)*min(1.,.022/fw.y))*.028;
 float light=df*mix(1.,sh,.85);
 vec3 c=blue*(.62+.72*light)*ao;c+=mix(vec3(.75,.86,1.),vec3(.44,.44,.43),uDark)*grid*(1.-uLit*mix(.75,.55,uDark))*(wall?1.-e:1.);
 c+=pen*ink*(wall?.9*(1.-e):.8*(1.-.7*uLit));
 if(wall&&uUp>0.){
  float gls=step(1.5,K)*step(K,2.5),ring=step(4.5,K)*step(.7,n.z),ed=ring*max(lineAt(D-.045,1.),lineAt(D-.105,1.));
  // 起き上がったばかりの白い模型
  vec3 model=mix(mix(vec3(.10,.20,.40),vec3(.40,.56,.82),light),mix(vec3(.050,.052,.055),vec3(.42,.42,.41),light),uDark)*ao*(.75+.25*max(n.z,0.))*(1.-.35*gls);
  float stone=.95+.05*hash(floor(vec2(P.x*1.6+floor(P.y*4.)*.5,P.y*4.)));
  c+=model*e*(1.-uLit)*.85+pen*ed*e*(1.-uLit)*.55;
  float a=smoothstep(0.,.12,uLit*1.4-length((C-vec2(0.,2.5))/vec2(16.,9.))-hash(C)*.15);
  // 絵は洋館と同じ寸法なので、ずらさず、拡大もせずに重ねる
  vec2 iu=vec2(.5+P.x*${(U/3840).toFixed(7)},(P.y*${U}.+${1080-GL}.)/1080.);
  float b=smoothstep(0.,.12,uX*1.5-length((C-uO)/vec2(17.,9.))-hash(C+uO)*.12);
  vec3 im=mix(pow(texture(uA,iu).rgb,vec3(1.7))*uG.x,pow(texture(uB,iu).rgb,vec3(1.7))*uG.y,b)*1.55,tone=mix(uMA,uMB,b);
  vec3 v=normalize(uEye-P);float spec=pow(max(dot(reflect(-l,n),v),0.),40.)*gls*.25;
  // 光の当たらない壁も、夜の石の色で建物に見えるようにする。窓の枠は、作品の色で縁取る
  vec3 night=mix(vec3(.045,.062,.10),vec3(.056,.057,.059),uDark)*(.32+1.15*light)*ao*stone*(1.-.45*gls)+tone*(ed*.55+ring*.05)+spec*vec3(.5,.6,.8);
  float face=max(n.z,0.);vec3 lit=night+im*(face*(.78+.36*light)+(1.-face)*(.07+.12*light))*ao*stone;
  c=mix(c,lit,a*e);c+=(b*(1.-b)*4.)*ring*a*e*(tone*.7+.35);}
 c=mix(c,.55+.45*(1.-exp(-(c-.55)/.45)),step(.55,c));c=pow(max(c,0.),vec3(1./2.2));c+=(hash(gl_FragCoord.xy*.013)-.5)/200.;o=vec4(c,1.);}`;
const outlineOf=(q,g=0)=>{const w=q.w/2/U+g,cx=px(q.x+q.w/2),b=py(q.y+q.h)-g,r=[[cx-w,b],[cx+w,b]];if(q.arch){const y=py(q.y+q.w/2);for(let i=0;i<=28;i++){const t=Math.PI*i/28;r.push([cx+Math.cos(t)*w,y+Math.sin(t)*w])}}else r.push([cx+w,py(q.y)+g],[cx-w,py(q.y)+g]);return r};
// 建物の形。奥行きは「起き上がり」に掛け合わせる値で持つ
function mesh(){
 const v=[],F=[0,0,1],mids=M.windows.map(q=>[px(q.x+q.w/2),py(q.y+q.h/2)]);
 const home=(x,y)=>{let b=mids[0],d=1e9;for(const m of mids){const e=(m[0]-x)**2+(m[1]-y)**2;if(e<d){d=e;b=m}}return b};
 let cell=null;
 const tri=(a,b,c,na,nb,nc,k,da=1,db=1,dc=1)=>{const h=cell||home((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3);v.push(...a,...na,k,da,...h,...b,...nb,k,db,...h,...c,...nc,k,dc,...h)},quad=(a,b,c,d,n,k,da=1,db=1)=>{tri(a,b,c,n,n,n,k,da,db,db);tri(a,c,d,n,n,n,k,da,db,da)};
 // x方向は細かく分け、左から順に起き上がれるようにする
 const box=(x0,x1,y0,y1,z0,z1,k)=>{const n=Math.max(1,Math.ceil((x1-x0)/.45));for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n;quad([a,y0,z1],[b,y0,z1],[b,y1,z1],[a,y1,z1],F,k);quad([a,y1,z1],[b,y1,z1],[b,y1,z0],[a,y1,z0],[0,1,0],k);quad([a,y0,z0],[b,y0,z0],[b,y0,z1],[a,y0,z1],[0,-1,0],k)}
  quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],k);quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],k)};
 const pbox=(x0,x1,y0,y1,z0,z1,k)=>box(px(x0),px(x1),py(y1),py(y0),z0,z1,k),MID=.4,mid=x=>x>1390&&x<2450; // 中央の棟は手前に出す
 const hit=(q,t)=>{const dx=Math.cos(t),dy=Math.sin(t);let best=99;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],ex=b[0]-a[0],ey=b[1]-a[1],d=dx*ey-dy*ex;if(Math.abs(d)<1e-9)continue;const s=(a[0]*ey-a[1]*ex)/d,u=(a[0]*dy-a[1]*dx)/d;if(s>0&&u>-1e-6&&u<1+1e-6)best=Math.min(best,s)}return [dx*best,dy*best]};
 // 窓が1つずつ入る区画に壁を分ける
 const bays=[[189,451],[451,713],[713,975],[975,1237],[1390,1615],[1615,1785],[1785,2045],[2045,2225],[2225,2450],[2603,2865],[2865,3127],[3127,3389],[3389,3651]],plain=(x0,x1,y0,y1,z)=>{const n=Math.max(1,Math.ceil((x1-x0)/68));for(let i=0;i<n;i++){const a=px(x0+(x1-x0)*i/n),b=px(x0+(x1-x0)*(i+1)/n);quad([a,py(y1),z],[b,py(y1),z],[b,py(y0),z],[a,py(y0),z],F,1)}};
 for(const [a,b] of bays){const c=mid((a+b)/2),z=1.5+(c?MID:0),col=M.windows.filter(q=>q.x>=a&&q.x<b).sort((p,q)=>p.y-q.y);let y=c?196:170;
  col.forEach((q,i)=>{const nx=col[i+1],y1=nx?(c?(q.y<500?560:800):(q.y<400?470:760)):GL,cx=px(q.x+q.w/2),cy=py(q.y+q.h/2);cell=[cx,cy];
   const loc=r=>r.map(p=>[p[0]-cx,p[1]-cy]),gs=[-.045,0,.02,.115],qs=gs.map(g=>loc(outlineOf(q,g))),rect=loc([[px(a),py(y1)],[px(b),py(y1)],[px(b),py(y)],[px(a),py(y)]]);
   const T=[...new Set([...rect,...qs.flat()].map(p=>+Math.atan2(p[1],p[0]).toFixed(5)))].sort((a,b)=>a-b),R=[...qs,rect].map(q=>T.map(t=>hit(q,t))),at=(p,z)=>[cx+p[0],cy+p[1],z];
   const strip=(A,B,za,zb,k,nf,da=1,db=1)=>{for(let m=0;m<T.length;m++){const o=(m+1)%T.length;quad(at(A[m],za),at(B[m],zb),at(B[o],zb),at(A[o],za),nf?nf(A[m],A[o]):F,k,da,db)}};
   // quadのa,dが内側、b,cが外側
   const inn=(a,b)=>{const x=b[1]-a[1],y=a[0]-b[0],l=Math.hypot(x,y)||1;return [-x/l,-y/l,0]},out=(a,b)=>inn(a,b).map(x=>-x),G=z-.5;
   for(let m=0;m<T.length;m++){const o=(m+1)%T.length,far=.45;tri(at(R[1][m],z),at(R[4][m],z),at(R[4][o],z),F,F,F,1,0,far,far);tri(at(R[1][m],z),at(R[4][o],z),at(R[1][o],z),F,F,F,1,0,far,0)}
   strip(R[1],R[1],z,G,4,inn,0,1);
   for(let m=0;m<T.length;m++){const o=(m+1)%T.length;tri(at([0,0],G),at(R[1][m],G),at(R[1][o],G),F,F,F,2,-.4,0,0)}
   strip(R[0],R[1],G+.07,G+.07,3);strip(R[0],R[0],G+.07,G,3,inn);
   strip(R[2],R[3],z+.075,z+.075,5,null,.02,.115);strip(R[3],R[3],z+.075,z,3,out);strip(R[2],R[2],z+.075,z,3,inn);
   // 桟、窓台、アーチの要石
   const w=q.w/2/U,b0=py(q.y+q.h),t0=py(q.y),N=q.n||2,ty=q.arch?py(q.y+q.w/2):py(q.y+q.h*.32);for(let j=1;j<N;j++){const x=cx-w+2*w*j/N,h=q.arch?Math.sqrt(Math.max(0,w*w-(x-cx)**2))+ty:t0;box(x-.018,x+.018,b0,h-.01,G,G+.055,3)}box(cx-w,cx+w,ty-.018,ty+.018,G,G+.05,3);
   if(q.y+q.h<1010)box(cx-w-.15,cx+w+.15,b0-.19,b0-.115,z,z+.17,3);if(q.arch)box(cx-.05,cx+.05,t0+.03,t0+.2,z,z+.12,3);
   y=y1});cell=null}
 plain(130,189,170,GL,1.5);plain(1237,1340,170,GL,1.5);plain(1340,1390,190,GL,1.5);plain(2450,2500,190,GL,1.5);plain(2500,2603,170,GL,1.5);plain(3651,3710,170,GL,1.5);
 // 中央の破風
 const zc=1.5+MID,edge=x=>140-106*(1-Math.abs(x-1920)/530);
 for(let i=0;i<24;i++){const a=1390+1060*i/24,b=1390+1060*(i+1)/24;quad([px(a),py(196),zc],[px(b),py(196),zc],[px(b),py(edge(b)),zc],[px(a),py(edge(a)),zc],F,1);
  const ya=py(edge(a)),yb=py(edge(b)),h=.13,z=zc+.3,m=[a<1920?-.196:.196,.98,0];quad([px(a),ya-h,z],[px(b),yb-h,z],[px(b),yb+.03,z],[px(a),ya+.03,z],F,3);quad([px(a),ya+.03,z],[px(b),yb+.03,z],[px(b),yb+.03,0],[px(a),ya+.03,0],m,3);quad([px(a),ya-h,zc],[px(b),yb-h,zc],[px(b),yb-h,z],[px(a),ya-h,z],m.map(x=>-x),3)}
 for(const s of [-1,1]){const x=s*530/U,y=py(140);quad([x,y-.13,s<0?0:zc+.3],[x,y-.13,s<0?zc+.3:0],[x,y+.03,s<0?zc+.3:0],[x,y+.03,s<0?0:zc+.3],[s,0,0],3)}
 {const o=M.pediment.map(p=>[px(p[0]),py(p[1])]),c=[0,py(147)],i=o.map(p=>[c[0]+(p[0]-c[0])*.93,c[1]+(p[1]-c[1])*.74]);for(let k=0;k<3;k++){const m=(k+1)%3,N=10;for(let j=0;j<N;j++){const f=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],A=f(o[k],o[m],j/N),B=f(o[k],o[m],(j+1)/N),C=f(i[k],i[m],j/N),D=f(i[k],i[m],(j+1)/N),z=zc+.08;quad([...C,z],[...A,z],[...B,z],[...D,z],F,5,.02,.115)}}}
 {const [cx,cy,r]=[0,py(M.medallion[1]),M.medallion[2]/U];for(let i=0;i<40;i++){const p=(t,r,z)=>[cx+Math.cos(t)*r,cy+Math.sin(t)*r,z],a=i/20*Math.PI,b=(i+1)/20*Math.PI,q=t=>[Math.cos(t),Math.sin(t),0];tri([cx,cy,zc+.17],p(a,r*.7,zc+.13),p(b,r*.7,zc+.13),F,F,F,3);quad(p(a,r*.7,zc+.16),p(a,r,zc+.16),p(b,r,zc+.16),p(b,r*.7,zc+.16),F,5,.02,.115);quad(p(a,r,zc+.16),p(a,r,zc),p(b,r,zc),p(b,r,zc+.16),q((a+b)/2),3)}}
 // 付け柱（柱頭・柱脚つき）
 for(const x of M.pil){pbox(x-19,x+19,226,GL,1.5,1.61,3);for(const y of M.bands){pbox(x-24,x+24,y+16,y+30,1.5,1.645,3)}for(const y of [470,760,GL])pbox(x-24,x+24,y-22,y,1.5,1.64,3)}
 for(const x of M.mid){pbox(x-13,x+13,214,GL,zc,zc+.11,3);for(const y of M.midBands)pbox(x-17,x+17,y+18,y+30,zc,zc+.145,3);for(const y of [560,800,GL])pbox(x-17,x+17,y-20,y,zc,zc+.14,3)}
 // 帯と軒
 for(const [a,b,s,t] of [[130,1390,-1,0],[2450,3710,0,1]]){for(const y of [470,760]){pbox(a+6*s,b+6*t,y,y+15,0,1.70,3);pbox(a+3*s,b+3*t,y+15,y+22,0,1.665,3)}
  const c=a<1920?a:2500,d=a<1920?1340:b;pbox(c+8*s,d+8*t,212,220,0,1.67,3);pbox(c+12*s,d+12*t,184,197,0,1.84,3);pbox(c+17*s,d+17*t,168,184,0,1.92,3);const n=Math.round((d-c)/22);for(let i=0;i<n;i++){const x=c+(i+.5)*(d-c)/n;pbox(x-6,x+6,198,211,1.5,1.79,3)}
  pbox(a<1920?1340:2450,a<1920?1390:2500,186,204,0,1.68,3);pbox(a,b,1018,GL,0,1.7,3);pbox(a,a+.1,170,GL,0,1.499,1);pbox(b-.1,b,170,GL,0,1.499,1)}
 for(const y of [560,800]){pbox(1384,2456,y,y+16,0,zc+.21,3);pbox(1387,2453,y+16,y+23,0,zc+.17,3)}pbox(1380,2460,184,200,0,zc+.27,3);pbox(1385,2455,200,212,0,zc+.2,3);const nd=48;for(let i=0;i<nd;i++){const x=1390+(i+.5)*1060/nd;pbox(x-6,x+6,212,222,zc,zc+.16,3)}
 pbox(1390,1789,1018,GL,0,zc+.2,3);pbox(2051,2450,1018,GL,0,zc+.2,3);
 pbox(1390,1390.1,140,GL,0,zc-.001,1);pbox(2449.9,2450,140,GL,0,zc-.001,1);
 const n=v.length/10;for(const t of [[[-130,-130,0],[130,-130,0],[130,130,0]],[[-130,-130,0],[130,130,0],[-130,130,0]]])tri(...t,F,F,F,0);
 return {data:new Float32Array(v),n};
}
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
const view=(eye,f)=>{const r=norm(cross(f,[0,1,0])),u=cross(r,f);return {r,u,m:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1])}};
// 図面。赤=線の濃さ、緑=描く順番。座標は洋館の画素（1画素=13.36mm）で書く
function sheet(big){const W=4800,H=1800,Q=(big?6144:4096)/W,b=document.createElement('canvas');b.width=W*Q;b.height=H*Q;const c=b.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,b.width,b.height);c.scale(Q,Q);c.translate(2400-1920,H-3.6*U-GL);
 const pen=(o,w=2,v=255)=>{c.strokeStyle=c.fillStyle=`rgb(${v},${Math.round(o*255)},0)`;c.lineWidth=w},line=(...p)=>{c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke()},text=(s,x,y,f,a='center')=>{c.font=`${f} Archivo, sans-serif`;c.textAlign=a;c.textBaseline='middle';c.fillText(s,x,y)};
 const axes=[...M.pil,...M.mid].sort((a,b)=>a-b),fl=[[GL,'GL'],[760,'2F'],[470,'3F'],[170,'RF']],mm=v=>(Math.round(v*1.336)*10).toLocaleString('en-US');
 axes.forEach((x,i)=>{const o=.02+i*.007;pen(o,2,130);c.setLineDash([34,8,7,8]);line(x,GL+190,x,x>1390&&x<2450?20:110);c.setLineDash([]);pen(o,3,220);c.beginPath();c.arc(x,GL+226,34,0,7);c.stroke();text(i+1,x,GL+228,'500 34px')});
 fl.forEach(([y,t],i)=>{const o=.14+i*.015;pen(o,2,130);c.setLineDash([34,8,7,8]);line(-60,y,3900,y);c.setLineDash([]);pen(o,3,230);text(t,3920,y,'500 38px','left')});
 pen(.24,6);c.beginPath();M.outline.forEach(p=>c.lineTo(...p));c.closePath();c.stroke();
 pen(.30,3,210);for(const [a,b] of [[130,1390],[2450,3710]])for(const y of M.bands)for(const d of [0,14])line(a,y+d,b,y+d);for(const y of M.midBands)for(const d of [0,16])line(1390,y+d,2450,y+d);line(...M.pediment.flat(),...M.pediment[0]);c.beginPath();c.arc(...M.medallion,0,7);c.stroke();
 for(const x of M.pil){pen(.33+x/3840*.12,2.6,190);for(const d of [-19,19])line(x+d,226,x+d,GL)}for(const x of M.mid){pen(.33+x/3840*.12,2.6,190);for(const d of [-12,12])line(x+d,214,x+d,GL)}
 for(const q of M.windows){const o=.4+(q.x/3840*.6+q.y/1080*.4)*.42,shape=g=>{c.beginPath();if(q.arch){const r=q.w/2+g,x=q.x+q.w/2;c.moveTo(x-r,q.y+q.h+g);c.lineTo(x-r,q.y+q.w/2);c.arc(x,q.y+q.w/2,r,Math.PI,0);c.lineTo(x+r,q.y+q.h+g);c.closePath()}else c.rect(q.x-g,q.y-g,q.w+2*g,q.h+2*g);c.stroke()};
  pen(o,4.6);shape(0);pen(o+.02,2.6,190);shape(16);pen(o+.04,2.2,170);const N=q.n||2,ty=q.arch?q.y+q.w/2:q.y+q.h*.32;for(let i=1;i<N;i++){const x=q.x+q.w*i/N;line(x,q.arch?q.y+q.w/2-Math.sqrt((q.w/2)**2-(x-q.x-q.w/2)**2):q.y,x,q.y+q.h)}line(q.x,ty,q.x+q.w,ty)}
 // 寸法線
 pen(.88,3,220);const tick=(x,y)=>line(x-11,y+11,x+11,y-11),dy=GL+130;line(axes[0],dy,axes.at(-1),dy);axes.forEach(x=>tick(x,dy));for(let i=1;i<axes.length;i++)text(mm(axes[i]-axes[i-1]),(axes[i]+axes[i-1])/2,dy-24,'400 27px');
 line(0,GL,0,170);fl.forEach(f=>tick(0,f[0]));for(let i=1;i<fl.length;i++){c.save();c.translate(-26,(fl[i][0]+fl[i-1][0])/2);c.rotate(-Math.PI/2);text(mm(fl[i-1][0]-fl[i][0]),0,0,'400 27px');c.restore()}
 pen(.94,3,230);text('FRONT ELEVATION',2600,GL+330,'600 46px','left');text('S = 1:100',3080,GL+331,'400 32px','left');return b}
export async function start(canvas,{touch,say,still,dark}){
 const gl=context(canvas,{antialias:true}),main=program(gl,VS,FS),dep=program(gl,DEPTH,'void main(){}'),geo=mesh(),vao=gl.createVertexArray(),buf=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,geo.data,gl.STATIC_DRAW);[[3,0],[3,12],[4,24]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o)});
 const an=gl.getExtension('EXT_texture_filter_anisotropic'),sharp=t=>{if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(16,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return t};
 const draw=sharp(texture(gl,sheet(!touch&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=6144),{mip:true}));
 // 影の地図
 const SZ=touch?2048:4096,smap=gl.createTexture(),fbo=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,smap);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SZ,SZ);
 for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,smap,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const LV=view([L[0]*30,TOP/2+L[1]*30,L[2]*30],L.map(x=>-x)).m,LP=mul(new Float32Array([1/12.6,0,0,0,0,1/12.6,0,0,0,0,-1/14,0,0,0,-30/14,1]),LV);
 // 絵の明るさをそろえ、窓の縁取りに使う色（明るい所の平均）を取り出す
 const mini=document.createElement('canvas');mini.width=128;mini.height=36;const mc=mini.getContext('2d',{willReadFrequently:true});
 const read=im=>{mc.drawImage(im,0,0,128,36);const d=mc.getImageData(0,0,128,36).data,c=[0,0,0];let w=0,lum=0,n=0;for(let i=0;i<d.length;i+=4){const v=Math.max(d[i],d[i+1],d[i+2])/255;if(v>.06){lum+=v;n++}const k=v*v;w+=k;for(let j=0;j<3;j++)c[j]+=d[i+j]/255*k}
  const t=c.map(x=>x/(w||1)),m=Math.max(...t,.01);return {g:n?Math.max(.85,Math.min(1.9,.5/(lum/n))):1,t:t.map(x=>(x/m)**1.7)}};
 // 全作品を切り混ぜて順に出す。一巡するまで同じ作品は出ない
 let deck=[],last=null;const pull=()=>{if(!deck.length){deck=[...works];for(let i=deck.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[deck[i],deck[k]]=[deck[k],deck[i]]}if(deck.at(-1)===last)deck.unshift(deck.pop())}return last=deck.pop()};
 const load=async no=>{for(let n=0;n<8;n++){const w=no?works.find(w=>w.id===no):pull();{const im=new Image;im.src=w.still;try{await im.decode();if(gone)return null;return {w,c:read(im),tex:sharp(texture(gl,small(im),{mip:true}))}}catch{}}}throw Error('作品の画像を読み込めません')};
 // スマホでは、画面の画素数に見合う大きさにしてから渡す
 const small=im=>{if(!touch)return im;const c=document.createElement('canvas');c.width=2048;c.height=576;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,2048,576);return c};
 let gone=false,busy=false,a=await load(),b=null,age=0,ageB=0,swap=-1,want=0,org=[0,2.5],time=0,ptrs=[0,0],turn=0,tall=0,shadowAt=-1,cam=null;const queue=[];
 // 続けて押されても待たせないよう、3作品先まで読んでおく
 const fill=async()=>{if(busy||gone||still)return;busy=true;try{while(queue.length<3&&!gone){const s=await load();if(s)queue.push(s)}}catch{}busy=false};void fill();
 const S=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)},LIT=9,DONE=11.6;
 // 押した所にある窓。建物の外なら、おまかせ
 const cellAt=(x,y)=>{if(!cam)return null;const A=canvas.width/canvas.height,ux=(x*2-1)*A/3.6,uy=(1-y*2)/3.6,d=[0,1,2].map(i=>cam.f[i]+cam.r[i]*ux+cam.u[i]*uy),t=(1.5-cam.eye[2])/d[2],px=cam.eye[0]+d[0]*t,py=cam.eye[1]+d[1]*t;return Math.abs(px)<X&&py>0&&py<TOP?[px,py]:null};
 const begin=o=>{b=queue.shift();void fill();swap=0;ageB=0;org=o||[(Math.random()*2-1)*X*.8,Math.random()*5]},settle=()=>{gl.deleteTexture(a.tex);a=b;b=null;age=ageB;swap=-1};
 return {pixels:touch?4.5e6:9e6,resize(w,h){tall=Math.max(0,Math.min(1,(h/w-.7)/.8))},
  frame(t,dt,ptr){
   time=still?DONE:Math.min(DONE,time+dt);
   if(ptr.tap&&!still){if(time<LIT)time=time<5.2?5.2:LIT;else{time=DONE;want=1;ptr={...ptr,at:cellAt(ptr.tap.x,ptr.tap.y)};if(swap>=0)settle()}}
   if(time>=DONE&&!still){age+=dt;if(swap<0&&(want||age>=EACH)&&queue.length){begin(ptr.at);want=0}if(swap>=0){swap+=dt/SWAP;ageB+=dt;if(swap>=1)settle()}}
   const on=swap>.4?b:a;say(time<5.2?'図面を描いています':time<LIT?'立体に起こしています':`投影中：${on.w.id[0]==='I'?'インタラクティブ ':''}No.${on.w.no} ${on.w.name} ${on.w.ja}${still?'':touch?'\nタップで次の作品へ':'\nクリックで次の作品へ'}`);
   const ink=Math.min(1,time/5),up=S(5.2,9,time),lit=S(LIT,DONE,time),nx=b||a;
   // カメラ：起き上がった後は、左右・上下・遠近をゆっくり回り続ける
   if(time>5.2)turn+=dt;const k=1-Math.exp(-dt*2.5);ptrs[0]+=((ptr.seen&&!touch?(ptr.x-.5)*2:0)-ptrs[0])*k;ptrs[1]+=((ptr.seen&&!touch?(.5-ptr.y)*2:0)-ptrs[1])*k;
   const go=S(0,7,turn),yaw=up*-.44*(Math.cos(turn*.135)*go+1-go)+ptrs[0]*.07,el=up*(-.09+go*.13*Math.sin(turn*.093))+ptrs[1]*.05,near=1+up*go*.09*Math.sin(turn*.071);
   const A=canvas.width/canvas.height,wide=1-tall,dist=(wide*Math.max(30,53/A)+tall*46)*(1+.05*up)*near,ta=[wide*.0+tall*up*go*4.6*Math.sin(turn*.11),wide*(-.75-Math.max(0,53/A-30)*.12)-tall*3.9,.6],dir=[Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el)],eye=ta.map((v,i)=>v+dir[i]*dist),f=dir.map(v=>-v),V=view(eye,f),n=dist*.45,z=dist*4;cam={eye,f,r:V.r,u:V.u};
   const VP=mul(new Float32Array([3.6/A,0,0,0,0,3.6,0,0,0,0,-(z+n)/(z-n),-1,0,0,-2*z*n/(z-n),0]),V.m);
   gl.enable(gl.DEPTH_TEST);gl.bindVertexArray(vao);
   if(up>0&&up!==shadowAt){shadowAt=up;gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,SZ,SZ);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(dep.p);gl.uniformMatrix4fv(dep.u.uLP,false,LP);gl.uniform1f(dep.u.uUp,up);gl.drawArrays(gl.TRIANGLES,0,geo.n);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
   const u=main.u;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(main.p);
   [draw,a.tex,nx.tex,smap].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.uS,0);gl.uniform1i(u.uA,1);gl.uniform1i(u.uB,2);gl.uniform1i(u.uD,3);
   gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uLP,false,LP);gl.uniform3f(u.uEye,...eye);gl.uniform1f(u.uDraw,ink);gl.uniform1f(u.uTall,tall);gl.uniform1f(u.uDark,dark?1:0);gl.uniform1f(u.uUp,up);gl.uniform1f(u.uLit,lit);gl.uniform1f(u.uX,Math.max(0,swap));gl.uniform2f(u.uO,...org);gl.uniform3f(u.uMA,...a.c.t);gl.uniform3f(u.uMB,...nx.c.t);gl.uniform2f(u.uPx,canvas.width,canvas.height);gl.uniform2f(u.uG,a.c.g,nx.c.g);
   if(up>0)gl.drawArrays(gl.TRIANGLES,0,geo.n);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,2);gl.drawArrays(gl.TRIANGLES,geo.n,6);gl.disable(gl.POLYGON_OFFSET_FILL)},
  set(x,y){time=x;still=false;if(y!=null)turn=y},async pick(no){a=await load(no);age=1;swap=-1;time=DONE},state:()=>({time,swap,now:a.w.id,next:b?.w.id,queue:queue.length}),tris:geo.n/3,destroy(){gone=true;release(gl)}};
}
