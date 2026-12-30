// 壁を硬い破片に分ける。破片ごとに膜の高さを読み、持ち上がり、傾き、強く押されると外へはじける。
// 止まっているときは隙間なく並ぶので、元の壁とまったく同じに見える
import {THREE,TAU,clamp} from './base/kit.js?v=20261231-11';
export const BREAK={skin:'膜（割れない）',rock:'岩の破片',shard:'横長の破片',radial:'放射状のひび',tile:'タイル',brick:'れんが',hex:'六角形',cube:'立方体',poly:'ポリゴン',vslat:'縦の板',hslat:'横の板'};
const clip=(P,mx,my,nx,ny)=>{const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],p=(a[0]-mx)*nx+(a[1]-my)*ny,q=(b[0]-mx)*nx+(b[1]-my)*ny;if(p<=0)o.push(a);if(p<0!==q<0&&p!==q){const t=p/(p-q);if(t>0&&t<1)o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o};
// 点の集まりから、ボロノイの多角形を作る
function voronoi(S,B,cell){
 const [x0,y0,x1,y1]=B,g=new Map,key=(a,b)=>a*4096+b,ix=v=>Math.floor((v-x0)/cell)+64,iy=v=>Math.floor((v-y0)/cell)+64;S.forEach((s,i)=>{const k=key(ix(s[0]),iy(s[1]));g.has(k)?g.get(k).push(i):g.set(k,[i])});
 return S.map((s,i)=>{let P=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];const a=ix(s[0]),b=iy(s[1]);for(let r=0;r<40;r++){
   for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){if(Math.max(Math.abs(u),Math.abs(v))!==r)continue;for(const j of g.get(key(a+u,b+v))||[])if(j!==i){const q=S[j];P=clip(P,(s[0]+q[0])/2,(s[1]+q[1])/2,q[0]-s[0],q[1]-s[1])}}
   if(!P.length)return null;const far=Math.max(...P.map(p=>Math.hypot(p[0]-s[0],p[1]-s[1])));if(r*cell>far*2)break}return P.length>2?P:null}).filter(Boolean);
}
export function pieces(c,mode,size,thick,spots,rnd){
 const H=c.wall.h,s=size*H,d=thick*s,B=[-c.w/2-.02,-5.02,c.w/2+.02,5.02],[x0,y0,x1,y1]=B,W=x1-x0,T=y1-y0,cells=[];
 const grid=(w,h,shift=0)=>{const nx=Math.max(1,Math.round(W/w)),ny=Math.max(1,Math.round(T/h));w=W/nx;h=T/ny;for(let j=0;j<ny;j++)for(let i=shift&&j%2?-1:0;i<nx;i++){const a=Math.max(x0,x0+(i+(j%2)*shift)*w),b=Math.min(x1,x0+(i+1+(j%2)*shift)*w);if(b-a>1e-3)cells.push([[a,y0+j*h],[b,y0+j*h],[b,y0+(j+1)*h],[a,y0+(j+1)*h]])}};
 if(mode==='tile')grid(s,s);if(mode==='cube')grid(s*.62,s*.62);if(mode==='brick')grid(s*1.5,s*.6,.5);
 if(mode==='rock'){const S=[],nx=Math.ceil(W/s),ny=Math.ceil(T/s);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const e=spots.length<9?Math.min(9,...spots.map(q=>Math.hypot(x0+(i+.5)*W/nx-q[0],y0+(j+.5)*T/ny-q[1])/H)):9,n=e<.62?(rnd()<.7?4:2):rnd()<.28?3:1;for(let k=0;k<n;k++)S.push([x0+(i+rnd())*W/nx,y0+(j+rnd())*T/ny])}cells.push(...voronoi(S,B,s))}
 if(mode==='shard'){const k=.24,S=[],w=s*.9,nx=Math.ceil(W*k/w),ny=Math.ceil(T/w),near=(x,y)=>spots.length<9&&spots.some(q=>Math.hypot(x-q[0],y-q[1])<H*.6);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=x0+(i+rnd())*W/nx,y=y0+(j+rnd())*T/ny,n=near(x,y)?7:1;for(let m=0;m<n;m++)S.push([(m?x+(rnd()-.5)*W/nx:x)*k,m?y+(rnd()-.5)*w:y])}cells.push(...voronoi(S,[x0*k,y0,x1*k,y1],w).map(P=>P.map(p=>[p[0]/k,p[1]])))}
 if(mode==='radial'){const C=spots.length&&spots.length<9?spots:[[c.wall.cx,c.wall.cy]],S=[],own=(x,y,n)=>{let b=0,e=1e9;C.forEach((q,i)=>{const t=Math.hypot(x-q[0],y-q[1]);if(t<e){e=t;b=i}});return b===n};C.forEach((q,n)=>{let r=s*.45,k=0;const N=Math.max(9,Math.round(20-size*30)),far=Math.hypot(W,T);S.push([q[0]+rnd()*s*.1,q[1]+rnd()*s*.1]);while(r<far){const m=N*(r>s*9?2:1);for(let i=0;i<m;i++){const a=(i+(k%2)*.5+(rnd()-.5)*.55)/m*TAU,t=r*(1+(rnd()-.5)*.28),x=q[0]+Math.cos(a)*t,y=q[1]+Math.sin(a)*t;if(x>x0&&x<x1&&y>y0&&y<y1&&own(x,y,n))S.push([x,y])}r+=Math.max(s*.6,r*.42);k++}});cells.push(...voronoi(S,B,s*1.5))}
 if(mode==='hex'){const S=[],h=s*.866;for(let j=-1;j*h<T+h;j++)for(let i=-1;i*s<W+s;i++)S.push([x0+(i+(j&1)*.5)*s+1e-4*j,y0+j*h]);cells.push(...voronoi(S,B,s))}
 if(mode==='poly'){const nx=Math.round(W/s*1.15),ny=Math.round(T/s*1.15),P=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)P.push([x0+(i+(i&&i<nx?(rnd()-.5)*.62:0))*W/nx,y0+(j+(j&&j<ny?(rnd()-.5)*.62:0))*T/ny]);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=P[j*(nx+1)+i],b=P[j*(nx+1)+i+1],e=P[(j+1)*(nx+1)+i],f=P[(j+1)*(nx+1)+i+1];if(rnd()<.5)cells.push([a,b,f],[a,f,e]);else cells.push([a,b,e],[b,f,e])}}
 if(mode==='vslat'||mode==='hslat'){const v=mode==='vslat',w=s*.42,n=Math.round((v?W:T)/w),m=Math.round((v?T:W)/(H*.012));for(let i=0;i<n;i++){const a=(v?x0:y0)+i*(v?W:T)/n,b=a+(v?W:T)/n,L=[],R=[];for(let j=0;j<=m;j++){const t=(v?y0:x0)+j*(v?T:W)/m;L.push(v?[a,t]:[t,a]);R.push(v?[b,t]:[t,b])}cells.push({a:v?L:R,b:v?R:L,v,mid:(a+b)/2})}}
 const P=[],N=[],CP=[],RN=[],SD=[],I=[],put=(x,y,z,nx,ny,nz,cx,cy,r,sd)=>{P.push(x,y,z);N.push(nx,ny,nz);CP.push(cx,cy);RN.push(...r);SD.push(sd);return SD.length-1};
 for(const e of cells){const r=[rnd(),rnd(),rnd(),rnd()];
  if(!Array.isArray(e)){ // 板。長さの方向には曲がる
   const n=e.a.length,mid=p=>e.v?[e.mid,p[1]]:[p[0],e.mid],strip=(f,g,z0,z1,N3,sd)=>{const q=[];for(let i=0;i<n;i++){const m=mid(e.a[i]);q.push([put(f[i][0],f[i][1],z0,...N3,...m,r,sd),put(g[i][0],g[i][1],z1,...N3,...m,r,sd)])}for(let i=0;i<n-1;i++){const [a,b]=q[i],[k,l]=q[i+1];I.push(a,b,l,a,l,k)}};
   const o=e.v?[-1,0,0]:[0,1,0];strip(e.a,e.b,0,0,[0,0,1],0);strip(e.a,e.a,-d,0,o,1);strip(e.b,e.b,0,-d,o.map(v=>-v||0),1);continue}
  let A=0,cx=0,cy=0;for(let i=0;i<e.length;i++){const [a,b]=[e[i],e[(i+1)%e.length]],k=a[0]*b[1]-b[0]*a[1];A+=k;cx+=(a[0]+b[0])*k;cy+=(a[1]+b[1])*k}if(Math.abs(A)<1e-6)continue;cx/=3*A;cy/=3*A;const poly=mode==='poly',own=p=>poly?p:[cx,cy],q=e.map(p=>put(p[0],p[1],0,0,0,1,...own(p),r,0));for(let i=1;i<q.length-1;i++)I.push(q[0],q[i],q[i+1]);
  if(!poly)for(let i=0;i<e.length;i++){const a=e[i],b=e[(i+1)%e.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[(b[1]-a[1])/l,-(b[0]-a[0])/l,0],v=[[a,0],[a,-d],[b,-d],[b,0]].map(([p,z])=>put(p[0],p[1],z,...n,cx,cy,r,1));I.push(v[0],v[1],v[2],v[0],v[2],v[3])}}
 const g=new THREE.BufferGeometry,set=(k,a,n)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),n));set('position',P,3);set('normal',N,3);set('cp',CP,2);set('rn',RN,4);set('sd',SD,1);g.setIndex(I);c.uv(g);g.userData={thick:d,size:s,count:cells.length,rigid:!['poly','vslat','hslat'].includes(mode),tilt:['cube','poly','vslat','hslat'].includes(mode)?0:1};return g;
}
// 破片を動かす頂点シェーダー
export const PIECE_VS=`attribute vec2 cp;attribute vec4 rn;attribute float sd;uniform sampler2D mT;uniform vec2 wh;uniform vec4 spot[12];uniform float wide,tear,gapK,chaos,tilt,rigid,pH,pS,pD;varying float vH,vS,vZ;varying vec3 vL;varying vec2 vM;
vec3 spin(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
void piece(inout vec3 P,inout vec3 N){
 vec2 u=cp/wh+.5,o=vec2(pS*.22)/wh*rigid;vec4 m=texture2D(mT,u)*.4+(texture2D(mT,u+o)+texture2D(mT,u-o)+texture2D(mT,u+vec2(o.x,-o.y))+texture2D(mT,u+vec2(-o.x,o.y)))*.15;
 float h=m.b,L=smoothstep(.0,.05*pH,h),th=tear*(.75+.5*rn.w),hq=h;if(tear>0.){vec2 w=vec2(pH*.075)/wh;hq=max(h,.25*(texture2D(mT,u+vec2(w.x,0.)).b+texture2D(mT,u-vec2(w.x,0.)).b+texture2D(mT,u+vec2(0.,w.y)).b+texture2D(mT,u-vec2(0.,w.y)).b));}float q=tear>0.?smoothstep(th,th*1.55,hq)*rigid:0.;vH=h;vS=sd;vZ=-P.z/max(pD,1e-4);vL=P;
 float wv=0.;for(int i=0;i<12;i++){vec2 e=cp-spot[i].xy;wv=max(wv,spot[i].w*exp(-dot(e,e)/(spot[i].z*spot[i].z)));}wv*=wide*rigid;L=max(L,min(1.,wv*.7));
 float up=smoothstep(0.,.012*pH,h+wv*pH*.05);P.z*=up;if(sd>.5)N=normalize(mix(vec3(0.,0.,1.),N,up));
 vec3 l=P-vec3(cp,0.);l*=(1.-gapK*.3*L*mix(.5,1.,rn.y)*rigid)*(1.-q);
 vec2 g=clamp(m.rg,-2.2,2.2);if(tilt>0.){vec3 n=normalize(vec3(-g*tilt,1.));vec3 a=vec3(-n.y,n.x,0.);l=l*n.z+cross(a,l)+a*dot(a,l)/(1.+n.z);N=N*n.z+cross(a,N)+a*dot(a,N)/(1.+n.z);}
 if(tilt<.5&&normal.z>.5)N=normalize(vec3(-g*.75,1.));
 float w=((chaos*L+wv*.45)*(rn.w-.5)*1.5*min(1.,tilt)+q*5.*(rn.x-.3))*rigid;vec3 k=normalize(rn.xyz-.5+1e-3);l=spin(l,k,w);N=spin(N,k,w);
 vec2 dir=normalize(-g+(rn.yz-.5)*.9+1e-3);P=vec3(cp,0.)+l;P.z+=h+wv*pH*.085*rn.y+L*rigid*(pD*.35+chaos*(rn.x-.35)*pS*mix(1.5,.6,tilt))+q*pH*.22*(.4+rn.z);P.xy+=dir*q*pH*(.1+.3*rn.y);P.y-=q*q*pH*.12;}
`;
