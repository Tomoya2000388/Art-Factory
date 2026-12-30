// 蔓の伸びる道筋。建物の窓と外形を避けたりなぞったりしながら、空いている所へ枝分かれしていく
import {TAU,clamp,lerp} from './base/kit.js?v=20261231-10';
export function growVines(c,s,r,inside){
 const w=c.wall,H=w.h,cell=H/70,nx=Math.ceil(w.w/cell)+2,ny=Math.ceil(H/cell)+2,D=new Float32Array(nx*ny),win=new Uint8Array(nx*ny),out=new Uint8Array(nx*ny),occ=new Float32Array(nx*ny),seg=[];
 for(const p of c.shapes('outline'))p.forEach((a,i)=>seg.push([a,p[(i+1)%p.length]]));
 const sd=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)};
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=w.x0+(i-.5)*cell,y=w.y0+(j-.5)*cell,k=j*nx+i;let d=9e9;for(const [a,b] of seg)if(!(s.from==='up'&&Math.abs(a[1]-b[1])<H*.03&&a[1]<w.y0+H*.1))d=Math.min(d,sd(x,y,a,b));for(const q of c.windows){const ax=Math.max(q.x0-x,x-q.x1),ay=Math.max(q.y0-y,y-q.y1),e=Math.max(ax,ay)<0?Math.max(ax,ay):Math.hypot(Math.max(ax,0),Math.max(ay,0));if(e<0)win[k]=1;d=Math.min(d,Math.abs(e))}D[k]=d;out[k]=inside(x,y)?0:1}
 const id=(x,y)=>{const i=Math.round((x-w.x0)/cell+.5),j=Math.round((y-w.y0)/cell+.5);return i<0||j<0||i>=nx||j>=ny?-1:j*nx+i},ds=H*.012,vines=[],nodes=[],off=H*.022,mark=(x,y,v)=>{const i=Math.round((x-w.x0)/cell+.5),j=Math.round((y-w.y0)/cell+.5);for(let b=-4;b<=4;b++)for(let a=-4;a<=4;a++){const q=i+a,p=j+b;if(q>=0&&p>=0&&q<nx&&p<ny)occ[p*nx+q]+=v*Math.exp(-(a*a+b*b)/6)}};
 const T={up:[0,1],down:[0,-1],side:[0,.15],window:[0,.25],all:[0,0]}[s.from];
 const walk=(x,y,a,len,birth,gen,rad,parent)=>{
  const P=[],own=[];let t=birth,curl=0,wob=r()*9,turn=(r()-.5)*.1;const n=Math.round(len/ds),born=Math.min(8,n);
  for(let i=0;i<=n;i++){
   P.push([x,y,t,rad*(1-.72*i/n)]);own.push([x,y]);t+=ds*(1+r()*.25);if(own.length>14){const o=own.shift();mark(o[0],o[1],.12)}
   let best=-9e9,ba=a;for(const k of [-.34,-.17,0,.17,.34]){const b=a+k;let v=(r()-.5)*.5*s.wander-Math.abs(k)*.5+Math.sin(wob+i*.16)*k*2.2*s.wander+(T[0]*Math.cos(b)+T[1]*Math.sin(b))*(gen?.9:2.6)*(gen>1?.6:1);for(const m of [3.2,7]){const q=id(x+Math.cos(b)*ds*m,y+Math.sin(b)*ds*m);if(q<0){v-=6;continue}if(out[q])v-=5;if(win[q])v-=(1-s.cover)*5;v-=Math.min(3,occ[q])*1.7*(i<born?.2:1);const e=(D[q]-off)/(H*.028);v+=s.follow*2.6*Math.exp(-e*e)+s.follow*1.1*Math.exp(-D[q]/(H*.16))}if(v>best){best=v;ba=b}}
   a=ba;const X=x+Math.cos(a)*ds,Y=y+Math.sin(a)*ds,q=id(X,Y);if(q<0||(out[q]&&i>3))break;if(win[q]&&s.cover<.35&&i>6)break;x=X;y=Y}
  for(const o of own)mark(o[0],o[1],.12);if(P.length<6)return null;const v={P,gen,parent};vines.push(v);P.forEach((p,i)=>{if(i>3&&i<P.length-2)nodes.push([v,i])});return v;
 };
 const R0=H*.0125*s.thick,L=H*(1.3+r()*.4),starts=s.starts;
 for(let i=0;i<starts;i++){const u=(i+.5+(r()-.5)*.7)/starts;let x,y,a;
  if(s.from==='up'){x=w.x0+w.w*u;y=w.y0+.02*H;a=Math.PI/2+(r()-.5)}else if(s.from==='down'){x=w.x0+w.w*u;y=w.y1-H*.02;for(let k=0;k<40&&(id(x,y)<0||out[id(x,y)]);k++)y-=H*.01;a=-Math.PI/2+(r()-.5)*.6}
  else if(s.from==='side'){const e=i%2;x=e?w.x1-H*.02:w.x0+H*.02;y=w.y0+H*(.1+.8*r());a=(e?Math.PI:0)+(r()-.5)*.8}else if(s.from==='window'&&c.windows.length){const q=c.windows[Math.floor(u*c.windows.length)%c.windows.length],e=Math.floor(r()*4);x=e<2?lerp(q.x0,q.x1,r()):e===2?q.x0-off*.5:q.x1+off*.5;y=e<2?(e?q.y1+off*.5:q.y0-off*.5):lerp(q.y0,q.y1,r());a=[-Math.PI/2,Math.PI/2,Math.PI,0][e]+(r()-.5)*.6}
  else{x=w.x0+w.w*u;y=w.y0+H*(.1+.8*r());a=r()*TAU}
  walk(x,y,a,s.from==='side'?L*2.4:L*(1+r()),r()*H*.25,0,R0*(.8+r()*.5),null)}
 // 空いている所を選んで枝を出す
 const want=s.density*w.w*H*3.1/H*(c.thumb?.75:1);let total=vines.reduce((a,v)=>a+v.P.length*ds,0);
 for(let k=0;k<6000&&total<want&&nodes.length;k++){let b=null,bv=9e9;for(let t=0;t<9;t++){const n=nodes[Math.floor(r()*nodes.length)],p=n[0].P[n[1]],q=id(p[0]+(r()-.5)*H*.12,p[1]+(r()-.5)*H*.12),v=q<0?9:occ[q]+n[0].gen*.12;if(v<bv){bv=v;b=n}}const [v,i]=b,p=v.P[i],q=v.P[i-2],a=Math.atan2(p[1]-q[1],p[0]-q[0])+(r()<.5?-1:1)*(.55+r()*.7),e=walk(p[0],p[1],a,H*(.18+.6*r()**1.4)*(1-.1*v.gen),p[2],Math.min(5,v.gen+1),Math.max(H*.0016,p[3]*.72),v);if(e)total+=e.P.length*ds}
 // 巻きひげ
 if(s.tendril>0){const n=Math.min(700,Math.round(nodes.length*.03*s.tendril));for(let k=0;k<n;k++){const [v,i]=nodes[Math.floor(r()*nodes.length)],p=v.P[i],q=v.P[i-2],sg=r()<.5?-1:1;let a=Math.atan2(p[1]-q[1],p[0]-q[0])+sg*.9,x=p[0],y=p[1],t=p[2];const P=[],m=34,sz=.6+r()*.8;for(let j=0;j<m;j++){P.push([x,y,t,H*.0014*(1-j/m*.6)]);a+=sg*(.02+.42*(j/m)**1.6);x+=Math.cos(a)*ds*.62*sz*(1-j/m*.55);y+=Math.sin(a)*ds*.62*sz*(1-j/m*.55);t+=ds*.9}vines.push({P,gen:9,thin:true})}}
 // 時間を0〜1にそろえる
 const all=vines.flatMap(v=>v.P.map(p=>p[2])).sort((a,b)=>a-b),mx=all[Math.floor(all.length*.985)]||1;for(const v of vines)for(const p of v.P)p[2]=Math.min(1,p[2]/mx)**.75;
 // 苔の広がる時刻（近くの蔓が来たあと）
 const mw=Math.min(256,nx),mh=Math.max(8,Math.round(mw*10/c.w)),M=new Float32Array(mw*mh).fill(9);for(const v of vines)if(!v.thin)for(let i=0;i<v.P.length;i+=3){const p=v.P[i],X=(p[0]/c.w+.5)*mw,Y=(p[1]/10+.5)*mh;for(let b=-7;b<=7;b++)for(let a=-7;a<=7;a++){const x=Math.floor(X+a),y=Math.floor(Y+b);if(x<0||y<0||x>=mw||y>=mh)continue;const d=Math.hypot(a,b)/7;if(d<1){const k=y*mw+x;M[k]=Math.min(M[k],p[2]+d*.75)}}}
 return {vines,moss:{data:M,w:mw,h:mh}};
}
