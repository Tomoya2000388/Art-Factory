// 案7 題字が作品になる：黒い画面の題字だけが、液体金属・結晶・布・砂・薄膜に変わっていく。
import {context,program,full,release} from '../gl.js';
const names=['液体金属','結晶','布','砂','虹色の薄膜'];
const FS=`uniform vec2 uR,uL,uBox;uniform float uT,uA,uB,uW;uniform vec3 uP;uniform sampler2D uD;out vec4 o;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 hash2(vec2 p){float n=hash(p);return vec2(n,hash(p+n+3.7));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
// 題字までの距離。内側が正。単位は画面の高さ=1
float D(vec2 p){return textureLod(uD,p*vec2(uR.y/uR.x,1.),0.).r;}
vec3 studio(vec3 r){float a=smoothstep(.15,.75,r.y)*smoothstep(1.,.4,abs(r.x));float b=smoothstep(.75,.95,sin(r.x*4.+uL.x*2.)*.5+.5)*smoothstep(-.6,.1,r.y);return vec3(.008)+vec3(1.,.97,.92)*a*a*1.9+vec3(.5,.66,.9)*b*1.1+vec3(.05,.055,.065)*max(-r.y,0.);}
// 液体金属：表面張力でふくらんだ形
float hMetal(vec2 p){vec2 q=p+(vec2(noise(p*5.+uT*.35),noise(p*5.+9.-uT*.3))-.5)*.022;float d=D(q);float u=textureLod(uD,q*vec2(uR.y/uR.x,1.),0.).g;return 1.1*sqrt(max(u+exp(-dot(p-uP.xy,p-uP.xy)*160.)*.0004*uP.z*step(0.,d),0.))*.85;}
float hCloth(vec2 p){float w=noise(vec2(p.x*7.+p.y*2.+fbm(p*3.+uT*.12)*3.5,p.y*1.3-uT*.18));float v=noise(vec2(p.x*19.+w*4.,p.y*2.4-uT*.25));float r=1.-abs(2.*w-1.);return (r*r*1.5+v*.35)*.075;}
vec4 mat(vec2 p,float m){float px=1.2/uR.y;vec2 e=vec2(px*1.4,0.);float d=D(p);vec3 L=normalize(vec3(uL,.75));vec3 c=vec3(0.);float al=smoothstep(-px,px,d);
 if(m<.5){float h=hMetal(p);vec2 g=vec2(hMetal(p+e.xy)-hMetal(p-e.xy),hMetal(p+e.yx)-hMetal(p-e.yx))/(2.*e.x);vec3 n=normalize(vec3(-g,1.));vec3 r=reflect(vec3(0.,0.,-1.),n);c=studio(r);c+=pow(max(dot(r,L),0.),60.)*2.;al=smoothstep(.001,.007,h);}
 else if(m<1.5){// 結晶：割れた面ごとに向きが違う
  float s=11.;vec2 q=p*s,i=floor(q),bn=vec2(0.);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=i+vec2(float(x),float(y)),h=hash2(k);h=.5+.42*sin(uT*.13+6.283*h);float dd=length(k+h-q);if(dd<a){b=a;a=dd;bn=k;}else if(dd<b)b=dd;}
  float f=b-a;vec2 h=hash2(bn+7.)-.5;float ed=smoothstep(.0,.016,d);vec2 gd=vec2(D(p+e.xy)-D(p-e.xy),D(p+e.yx)-D(p-e.yx))/(2.*e.x);vec3 n=normalize(vec3(h*1.5-gd*(1.-ed)*1.6,1.));vec3 r=reflect(vec3(0,0,-1),n);
  float th=dot(n,L)*2.4+hash(bn)*2.;vec3 sp=.5+.5*cos(6.283*(th*.35+vec3(0.,.1,.22)));float inn=noise(q*2.6+h*8.);vec2 q2=q*1.7+h*3.+n.xy*1.4;vec2 h2=hash2(floor(q2+fract(q2.yx)*.6))-.5;float dp=pow(max(dot(normalize(vec3(h2*2.2,1.)),L),0.),5.);c=studio(r)*.75+vec3(.05,.17,.30)*(.25+1.7*dp)+sp*.5*dp*inn;c+=vec3(.75,.92,1.)*smoothstep(.035,.0,f)*.55+vec3(.55,.8,1.)*(1.-ed)*.25;c+=pow(max(dot(r,L),0.),24.)*1.6;}
 else if(m<2.5){vec2 q=p;float h=hCloth(q);vec2 g=vec2(hCloth(q+e.xy*2.)-hCloth(q-e.xy*2.),hCloth(q+e.yx*2.)-hCloth(q-e.yx*2.))/(4.*e.x);float ed=smoothstep(0.,.02,d);vec2 gd=vec2(D(p+e.xy)-D(p-e.xy),D(p+e.yx)-D(p-e.yx))/(2.*e.x);vec3 n=normalize(vec3(-g*1.5-gd*(1.-ed)*.9,1.));float df=max(dot(n,L),0.);float sheen=pow(1.-n.z,2.);c=vec3(.62,.03,.045)*(.012+1.5*df*df*df)+vec3(1.,.3,.26)*sheen*.10+vec3(1.,.6,.55)*pow(max(dot(reflect(vec3(0,0,-1),n),L),0.),12.)*.28;c*=.93+.07*sin((p.x+p.y)*uR.y*.9);}
 else if(m<3.5){// 砂：縁から崩れて落ちる
  float gr=uR.y*.42;vec2 k=floor(p*gr);float fall=fbm(vec2(p.x*9.,p.y*2.2+uT*.3));float dd=d+(hash(k)-.5)*.012-smoothstep(.52,.8,fall)*.012;float body=smoothstep(-.001,.002,dd);
  float up=0.;for(int i=1;i<7;i++)up=max(up,smoothstep(0.,.004,D(p+vec2((noise(vec2(p.x*60.,uT))-.5)*.006,float(i)*.011)))*(1.-float(i)/7.));
  float st=step(.86-.12*up,hash(vec2(k.x,floor(p.y*gr*.35+uT*34.+hash(vec2(k.x,1.))*90.))))*up*step(d,0.);
  float dune=fbm(p*vec2(9.,22.)+vec2(0.,uT*.05));float du2=fbm((p+L.xy*.006)*vec2(9.,22.)+vec2(0.,uT*.05));float ed=smoothstep(0.,.022,d);vec2 gd=vec2(D(p+e.xy)-D(p-e.xy),D(p+e.yx)-D(p-e.yx))/(2.*e.x);float df=.5+(dune-du2)*5.+dot(-gd*(1.-ed),L.xy)*.5;
  c=vec3(.86,.62,.34)*clamp(df,.06,1.5)*(.55+.75*hash(k+.5));c+=vec3(1.,.9,.7)*step(.988,hash(k+floor(uT*3.)))*1.1;c=mix(vec3(.8,.58,.32)*(.4+.6*hash(k)),c,body);al=max(body,st*.9);}
 else{float f=fbm(p*3.2+vec2(uT*.07,-uT*.05)+fbm(p*4.-uT*.06)*1.4);float ed=smoothstep(0.,.03,d);float th=f*5.2+(1.-ed)*.35+dot(uL,p)*.6;c=.5+.5*cos(6.283*(th+vec3(0.,.33,.62)));c=c*c*(.35+.9*ed*f*1.5)+vec3(1.)*pow(max(1.-abs(f-.5-uL.x*.1)*7.,0.),3.)*.35;}
 return vec4(c,al);}
void main(){vec2 p=gl_FragCoord.xy/uR.y;float A=uR.x/uR.y;
 float n=fbm(p*6.);float fr=(p.x/A)*.62+n*.42;float k=uW*1.25-.08;float x=smoothstep(k+.015,k-.015,fr);
 vec4 a=mat(p,uA),b=vec4(0.);if(uW>0.)b=mat(p,uB);vec4 m=mix(a,b,x);
 float rim=exp(-pow((fr-k)*42.,2.))*step(.001,uW)*m.a;vec3 c=m.rgb*m.a;c+=vec3(1.,.93,.82)*rim*1.3;
 // 床への淡い映り込みと、文字の光
 c=c/(1.+c*.3);c=pow(max(c,0.),vec3(1./2.2));c+=(hash(gl_FragCoord.xy*.01+fract(uT*.1))-.5)*.01;o=vec4(c+vec3(.008,.009,.01),1.);}`;
// 1次元の距離変換（Felzenszwalb）を縦横にかける
function edt(f,w,h){const m=Math.max(w,h),d=new Float32Array(m),v=new Int32Array(m),z=new Float32Array(m+1),g=new Float32Array(m);
 const go=(n,get,set)=>{for(let i=0;i<n;i++)g[i]=get(i);let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=1;q<n;q++){let s;do{const r=v[k];s=(g[q]+q*q-g[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=1e20}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;d[q]=(q-v[k])**2+g[v[k]]}for(let i=0;i<n;i++)set(i,d[i])};
 for(let x=0;x<w;x++)go(h,i=>f[i*w+x],(i,q)=>f[i*w+x]=q);for(let y=0;y<h;y++)go(w,i=>f[y*w+i],(i,q)=>f[y*w+i]=q);return f}
export async function start(canvas,{touch,say}){
 const gl=context(canvas),{p,u}=program(gl,full,FS),vao=gl.createVertexArray(),tex=gl.createTexture();
 let a=0,w=0,time=0,go=false,L=[-.5,.6],pr=0;const label=i=>say(`${names[i]}\n${touch?'タップ':'クリック'}すると次の素材に変わります`);label(0);
 function paint(W,H){const k=Math.min(1,1100/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k),b=document.createElement('canvas');b.width=w;b.height=h;const c=b.getContext('2d',{willReadFrequently:true}),tall=h>w,low=innerHeight<520;c.textAlign='center';c.fillStyle='#fff';c.fontStretch='semi-condensed';
  const fit=(t,x,cap)=>{c.font='900 200px Archivo, sans-serif';return Math.min(cap,200*x/c.measureText(t).width)};
  const s=low?fit('ART FACTORY',w*.92,h*.5):tall?fit('FACT',w*.9,h*.2):fit('FACTORY',w*.92,h*.44);c.font=`900 ${s}px Archivo, sans-serif`;const y=low?h*.4:tall?h*.06+s*.72:h*.37;(low?['ART FACTORY']:tall?['ART','FACT','ORY']:['ART','FACTORY']).forEach((l,i)=>c.fillText(l,w/2,y+s*.84*i));
  const im=c.getImageData(0,0,w,h).data,n=w*h,i1=new Float32Array(n),o1=new Float32Array(n);for(let i=0;i<n;i++){const v=im[i*4+3]/255,t=Math.max(0,v-.5),q=Math.max(0,.5-v);i1[i]=v<=0?0:v>=1?1e20:t*t;o1[i]=v>=1?0:v<=0?1e20:q*q}
  edt(i1,w,h);edt(o1,w,h);const d=new Float32Array(n*2),U=new Float32Array(n),at=[];
  // 文字の中に水を張ったような、なめらかなふくらみ（膜の方程式）
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(i1[y*w+x]>.3)at.push(y*w+x);for(let k=0;k<110;k++)for(const i of at)U[i]+=1.86*((U[i-1]+U[i+1]+U[i-w]+U[i+w]+2)/4-U[i]);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,o=((h-1-y)*w+x)*2;d[o]=(Math.sqrt(i1[i])-Math.sqrt(o1[i]))/h;d[o+1]=Math.max(0,U[i])/h/h}
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,w,h,0,gl.RG,gl.FLOAT,d);for(const [q,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,q,v)}
 let size='';
 return {pixels:touch?9e5:1.9e6,resize(W,H){gl.viewport(0,0,W,H);const s=innerWidth+'x'+innerHeight;if(s!==size){size=s;paint(W,H)}},
  frame(t,dt,ptr){time+=dt;if(ptr.tap&&!go)go=true;if(!go&&time>6)go=true;if(go){const o=w;w+=dt/2.6;if(o<.4&&w>=.4)label((a+1)%names.length);if(w>=1){a=(a+1)%names.length;w=0;go=false;time=0}}
   const x=ptr.seen?(ptr.x-.5)*2.2:Math.sin(t*.4)*.9,y=ptr.seen?(.5-ptr.y)*1.8+.15:.55+.2*Math.sin(t*.31),k=1-Math.exp(-dt*4);L[0]+=(x-L[0])*k;L[1]+=(y-L[1])*k;pr+=((ptr.seen?1:0)-pr)*k;
   gl.useProgram(p);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u.uD,0);gl.uniform2f(u.uR,canvas.width,canvas.height);gl.uniform2f(u.uL,...L);gl.uniform1f(u.uT,t);gl.uniform1f(u.uA,a);gl.uniform1f(u.uB,(a+1)%names.length);gl.uniform1f(u.uW,w);gl.uniform3f(u.uP,ptr.x*canvas.width/canvas.height,1-ptr.y,pr);gl.drawArrays(gl.TRIANGLES,0,3)},
  set(i,ww){a=i;w=ww||0;go=!!ww;time=0;label(i)},destroy(){release(gl)}};
}
