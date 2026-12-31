// 画素ごとに「渦の流れをさかのぼると、最初どこにあったか」を求め、そこが広がるインクの円の内側なら染める。
// 時刻だけで決まるので、何度書き出しても同じになり、最後は必ず画面全体が染まる
import {samplePicture} from '../No.0000_Home/studio/workbench.js?v=20261231-13';
import {createGL,NOISE,PALETTE,paletteUniform,rgb} from '../No.0000_Home/studio/glkit.js?v=20261231-13';
import {readMask} from '../No.0000_Home/studio/mask.js?v=20261229-3';
const MAX=24,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),H=(n,k)=>{const v=Math.sin(n*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)};
const FIELD=`in vec2 uv;out vec4 o;${NOISE}
uniform float asp,T,flow,freq,rough,detail,rise,drip,fingers,seed,steps;uniform vec4 src[${MAX}];uniform int n;
float psi(vec2 p,float t){return vnoise(p+vec2(t*.6,-t*.35)+seed)+.45*vnoise(p*2.3+vec2(-t*.8,t*.5)+seed*1.7)+.2*vnoise(p*5.1+t+seed*2.3);}
vec2 curl(vec2 p,float t){float e=.04,a=psi(p,t);return vec2(psi(p+vec2(0,e),t)-a,a-psi(p+vec2(e,0),t))/e;}
void main(){vec2 p=(uv*2.-1.)*vec2(asp,1),q=p;float dt=T/steps;
 for(float i=0.;i<steps;i++){float t=T-(i+.5)*dt;q-=(curl(q*freq,t*2.)*flow/freq*1.6+vec2(0,rise))*dt;}
 if(drip>0.){float wob=vnoise(vec2(p.x*2.,p.y*1.6+seed))*.12,c=vnoise(vec2((p.x+wob)*5.+seed,seed*.3)),c2=vnoise(vec2((p.x+wob)*13.,seed));q.y+=drip*T*(c*c*c*2.6+c2*c2*.7);}
 float d=1e3;for(int i=0;i<n;i++){vec2 e=q-src[i].xy;float R=src[i].z;if(R<=0.)continue;float a=atan(e.y,e.x),l=length(e),f=fingers*(vnoise(vec2(cos(a),sin(a))*4.+float(i)*3.7+seed)-.5)*min(R,.8);float k=l-R-f;d=min(d,k)-max(0.,.12-abs(d-k))*max(0.,.12-abs(d-k))/.48;}
 float g=fbm(q*detail+seed),g2=fbm(q*detail*3.1+g*2.+seed);d+=((g-.5)*1.3+(g2-.5)*.5)*rough;
 o=vec4(d,g,g2,length(q-p));}`;
const SHOW=`in vec2 uv;out vec4 o;${NOISE}${PALETTE}
uniform sampler2D field,A,B;uniform float asp,soft,band,ink,edgeDark,refr,relief,grain,lineGlow,T;uniform vec2 px,fitA,fitB;uniform vec4 colA,colB;uniform int kindA,kindB,view;uniform vec3 lineCol;
vec4 pick(int kind,sampler2D t,vec2 fit,vec4 c,vec2 u){if(kind==2)return vec4(0);if(kind==1)return c;vec2 q=(clamp(u,.001,.999)-.5)*fit+.5;vec2 k=step(vec2(0),q)*step(q,vec2(1));return texture(t,q)*k.x*k.y;}
void main(){vec4 f=texture(field,uv);float gr=(vnoise(uv*vec2(asp,1)*340.)-.5)*grain;float d=f.x+gr*.12;
 vec2 g=vec2(texture(field,uv+vec2(px.x*2.,0)).x-texture(field,uv-vec2(px.x*2.,0)).x,texture(field,uv+vec2(0,px.y*2.)).x-texture(field,uv-vec2(0,px.y*2.)).x)/(px*4.)/vec2(asp,1)*.5;
 float started=step(1e-5,T),s=soft+px.y*2.;float inside=smoothstep(s,-s,d)*started,rev=smoothstep(s*1.5,-s*1.5,d+band*(1.+(f.y-.5)*1.4))*started;if(T>=1.){inside=1.;rev=1.;}
 vec2 bend=clamp(g,-2.,2.)*refr*.03*exp(-abs(d)*22.)*step(T,.9999);
 vec4 a=pick(kindA,A,fitA,colA,uv+bend),b=pick(kindB,B,fitB,colB,uv-bend);
 float depth=clamp(-d/max(band,.02),0.,1.);vec3 c=palette(clamp(depth*.65+(f.z-.35)*.9,0.,1.));
 vec3 N=normalize(vec3(-g*relief*.35,1));float dif=dot(N,normalize(vec3(-.4,.7,.8))),sp=pow(max(dot(N,normalize(vec3(-.3,.5,1))),0.),60.);c=mix(c,c*(.35+dif*.9)+sp*.8,min(1.,relief));
 c*=1.-edgeDark*.75*exp(-max(-d,0.)*28.)*inside;
 // インクの層：縁から band の幅だけ残り、その奥に次の絵が現れる
 float layer=inside*(1.-rev)*ink;vec4 inkc=vec4(c,1)*layer;
 vec4 r;if(view==1){o=vec4(vec3(1),1)*rev;return;}if(view==2)r=inkc;else{vec4 under=mix(a,b,ink>.01?rev:inside);if(ink>.01)under=mix(a*(1.-inside*step(.999,ink)),b,rev);r=inkc+under*(1.-layer);}
 r.rgb+=lineCol*lineGlow*exp(-abs(d+(ink>.01?band*(1.+(f.y-.5)*1.4):0.))*70.)*started*step(T,.9999);
 r.a=clamp(max(r.a,max(r.r,max(r.g,r.b))),0.,1.);o=clamp(r,0.,1.);}`;
export function createEngine(api){
 const kit=createGL(),pf=kit.program(FIELD),ps=kit.program(SHOW),tex={A:kit.image(),B:kit.image()},have={},demo={};let W=1920,Ht=1080,field=null,srcs=[],srcKey='',reachR=3;
 function sources(s){
  const asp=W/Ht,b=api.sources.building,key=[s.place,s.count,s.seed,s.spreadStart,asp,s.place==='click'?JSON.stringify(s.points):'',s.place==='windows'&&b?b.version+b.name:''].join();if(key===srcKey)return;srcKey=key;let p=[];const n=Math.min(MAX,s.count);
  if(s.place==='click')p=s.points.map(q=>[(q[0]*2-1)*asp,1-q[1]*2]);
  else if(s.place==='windows'&&b){const m=readMask(b.el,W,Ht,480);p=m.islands.map(i=>[i.x/540,-i.y/540]).filter(q=>Math.abs(q[0])<asp&&Math.abs(q[1])<1)}
  else if(s.place==='center')p=[[0,0]];
  else for(let i=0;i<n;i++){const u=(i+.5+(H(i,s.seed+1)-.5)*.8)/n*2-1,v=H(i,s.seed+2)*2-1;p.push(s.place==='top'?[u*asp,1.08]:s.place==='bottom'?[u*asp,-1.08]:s.place==='left'?[-asp*1.05,u]:s.place==='right'?[asp*1.05,u]:s.place==='around'?(()=>{const a=i/n*Math.PI*2+H(i,s.seed)*.5;return [Math.cos(a)*asp*1.1,Math.sin(a)*1.15]})():(()=>{let best=null,bd=-1;for(let k=0;k<12;k++){const q=[(H(i*13+k,s.seed+3)*2-1)*asp*.85,(H(i*13+k,s.seed+4)*2-1)*.85];const d=Math.min(9,...p.map(r=>Math.hypot(r[0]-q[0],r[1]-q[1])));if(d>bd){bd=d;best=q}}return best})())}
  if(!p.length)p=[[0,0]];if(p.length>MAX)p=p.map((q,i)=>[H(i,s.seed+9),q]).sort((a,b)=>a[0]-b[0]).slice(0,MAX).map(q=>q[1]);
  srcs=p.map((q,i)=>[q[0],q[1],i&&p.length>1?H(i,s.seed+5):0]);
  // 画面のどの点にも届く半径（いちばん遠い所までの距離）
  reachR=0;for(let y=-1;y<=1.01;y+=.1)for(let x=-asp;x<=asp+.01;x+=.1){let d=9;for(const q of srcs)d=Math.min(d,Math.hypot(q[0]-x,q[1]-y));reachR=Math.max(reachR,d)}
 }
 const load=(k,s,i)=>{const src=api.sources[k==='A'?'before':'after'];const id=src?src.version+src.name:'demo';if(have[k]!==id){have[k]=id;tex[k].set(src?src.el:demo[k]??=samplePicture(i))}const t=tex[k],r=(t.w/t.h)/(W/Ht);return s.fit==='cover'?(r>1?[1/r,1]:[1,r]):(r>1?[1,r]:[1/r,1])};
 return {canvas:kit.canvas,resize(w,h){W=w;Ht=h;kit.resize(w,h);field?.free();const k=Math.min(.5,960/Math.max(w,h));field=kit.target(Math.round(w*k),Math.round(h*k),'rgba16f')},
 render(s,m){
  sources(s);const fit={A:load('A',s,0),B:load('B',s,1)};let t,flip=false;
  if(m.loop!==null&&m.loop!==undefined){const f=m.loop*2%2;flip=f>=1;t=clamp((f%1)/(1-s.rest))}else if(m.exit>0){flip=true;t=m.exit}else t=m.enter;
  const T=Math.pow(clamp(t),s.curve),margin=.25+s.rough*.95+s.flow*.35+s.fingers*.4+s.band*1.75+s.soft*2+Math.abs(s.rise)*1.2,buf=new Float32Array(MAX*4);
  srcs.forEach((q,i)=>{const dl=q[2]*s.stagger*.7,k=clamp((T-dl)/(1-dl));buf.set([q[0],q[1],k*(reachR+margin),0],i*4)});
  const fast=s.quality==='fast'&&!m.recording;
  kit.pass(pf,{asp:W/Ht,T,flow:s.flow,freq:s.freq,rough:s.rough*clamp(T*6),detail:s.detail,rise:s.rise,drip:s.drip,fingers:s.fingers,seed:(s.seed%97)*1.37+(flip?31.7:0),steps:fast?12:s.steps,src:buf,n:srcs.length},field);
  const col=h=>[...rgb(h),1],K={image:0,color:1,none:2},a={k:K[s.fromKind],c:col(s.fromColor),t:tex.A,f:fit.A},b={k:K[s.toKind],c:col(s.toColor),t:tex.B,f:fit.B},x=flip?b:a,y=flip?a:b;
  kit.pass(ps,{...paletteUniform(s.colors),field,A:x.t,B:y.t,kindA:x.k,kindB:y.k,colA:x.c,colB:y.c,fitA:x.f,fitB:y.f,asp:W/Ht,px:[1/W,1/Ht],soft:s.soft,band:s.ink>0?s.band:0,ink:s.ink,edgeDark:s.edgeDark,refr:s.refr,relief:s.relief,grain:s.grain,lineGlow:s.lineGlow,lineCol:rgb(s.lineColor),T:t>=1?1:T,view:m.output==='reveal'?1:m.output==='ink'?2:0});
  return kit.canvas},
 pointer(type,x,y,s){if(type==='down'&&s.place==='click')api.set({points:[...s.points,[+x.toFixed(4),+y.toFixed(4)]].slice(-MAX)})}};
}
