import {createGL,rgb,PALETTE,paletteUniform} from '../../../Shared/studio/glkit.js?v=20261231-14';
import {createStage,identity,put} from '../../../Shared/studio/stage3d.js?v=20261229-3';
import {readMask} from '../../../Shared/studio/mask.js?v=20261229-3';
import {random} from '../../../Shared/studio/workbench.js?v=20261231-14';
import {layout,moveSites,cells,solids} from './sites.js?v=20261231-14';
const TAU=Math.PI*2,ease=t=>t*t*(3-2*t),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const DIST=`uniform int metric;uniform float pw;float dist(vec2 d){vec2 a=abs(d);if(metric==1)return (a.x+a.y)*.8;if(metric==2)return max(a.x,a.y)*1.1;if(metric==3)return pow(pow(a.x,pw)+pow(a.y,pw),1./pw);if(metric==4)return max(a.x*.866+a.y*.5,a.y)*1.05;return length(d);}`;
// 1点ずつ、距離を深度として重ね書きし、いちばん近い点の番号を画素に残す（どんな距離の測り方でも使える）
const NV=`layout(location=0) in vec4 site;uniform vec2 half_;uniform float R;flat out float id;flat out vec4 S;out vec2 p;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;p=c*R;S=site;id=float(gl_InstanceID);gl_Position=vec4((site.xy+p)/half_,0,1);}`;
const NF=`flat in float id;flat in vec4 S;in vec2 p;out vec4 o;uniform float R;${DIST}void main(){float d=dist(p)-S.z;gl_FragDepth=clamp((d+R)/(R*3.),0.,1.);o=vec4(S.xy,id,1);}`;
const SF=`in vec2 uv;out vec4 o;uniform highp sampler2D near,info;uniform sampler2D img;uniform vec2 half_;uniform int look,colorBy,hasImg,tw;uniform float line,glowW,edgeAmt,merge,shine,fillAmt,px,relief,t;uniform vec3 edgeC;${DIST}${PALETTE}
vec4 inf(float id,int row){return texelFetch(info,ivec2(int(id+.5)%tw,int(id+.5)/tw*3+row),0);}
void main(){vec2 P=(uv*2.-1.)*half_;vec4 n=texture(near,uv);if(n.w<.5){o=vec4(0);return;}vec4 a=inf(n.z,0),b=inf(n.z,1),im=inf(n.z,2);float d1=dist(P-n.xy)-a.x,e=1e3,eIn=1e3;vec2 dir=vec2(0);
 for(int r=1;r<=4;r++)for(int k=0;k<12;k++){float A=float(k)*.5236+float(r)*.26;vec2 q=P+vec2(cos(A),sin(A))*(r==1?px*1.5:glowW*float(r-1)*.36+line);vec4 m=texture(near,clamp(q/half_*.5+.5,.001,.999));if(abs(m.z-n.z)<.5||m.w<.5)continue;vec4 c=inf(m.z,0);float d2=dist(P-m.xy)-c.x,w=(d2-d1)*.5/max(.35,length(m.xy-n.xy)>0.?1.:1.);if(metric==0)w=(d2*d2-d1*d1)/(2.*max(1e-4,length(m.xy-n.xy)));float same=abs(c.y-a.y)<.5?merge:0.;w+=same*3.*line+same*glowW;if(w<e){e=w;dir=normalize(m.xy-n.xy);}}
 float vis=b.x,size=a.z,f=clamp(d1/size,0.,1.);vec3 base=palette(a.w);base*=base;if(hasImg==1&&colorBy==4){base=im.rgb*im.rgb;}if(hasImg==1&&colorBy==5){vec4 z=texture(img,uv);base=z.rgb*z.rgb;}
 float aa=px*1.2,ln=smoothstep(line+aa,line-aa,e),gl=exp(-max(0.,e-line)/max(.004,glowW*.32));vec3 c;float al=1.;
 float in_=smoothstep(line,line+relief*.22+.001,e);
 if(look==0){vec3 N=normalize(vec3(dir*(1.-in_)*1.2,1.));float l=max(0.,dot(N,normalize(vec3(-.5,.6,.75))));c=base*(.35+.8*l)+pow(max(0.,dot(reflect(vec3(0,0,-1),N),normalize(vec3(-.4,.55,.7)))),24.)*shine;}
 else if(look==1){c=base*(1.25-f*1.1);c+=pow(1.-f,8.)*shine;}
 else if(look==2){c=vec3(0);al=0.;}
 else if(look==3){float s=.5+.5*cos(d1/size*18.-t);c=mix(base*.12,base*1.3,smoothstep(.45,.55,s));}
 else {c=base*(.55+.6*f*f)+vec3(1)*pow(clamp(dot(normalize(P-n.xy+1e-4),vec2(-.6,.8))*f,0.,1.),6.)*shine*.8;}
 c*=b.y;al*=fillAmt*vis;c*=al;vec3 ec=edgeC*edgeC;float ea=clamp(max(ln,gl*edgeAmt*.75),0.,1.)*max(vis,b.z)*min(1.,edgeAmt*1.5);c=c*(1.-ln*min(1.,edgeAmt*1.5)*vis)+ec*(ln*1.1+gl*edgeAmt)*max(vis,b.z)*min(1.,edgeAmt*1.5);al=max(al,ea);
 c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-1.)*.6);c=sqrt(clamp(c,0.,1.));o=vec4(min(c,vec3(1)),al);o.rgb=min(o.rgb,vec3(1));if(al<=0.)o=vec4(0);else o.rgb=min(o.rgb,vec3(sqrt(al)));o.a=max(o.a,max(o.r,max(o.g,o.b))*step(al,.999));}`;
export function createEngine(api){
 const kit=createGL(),{gl}=kit,stage=createStage(kit),nearP=kit.program(NF,NV),shadeP=kit.program(SF),va=gl.createVertexArray(),vb=gl.createBuffer(),img=kit.image(),TW=128;gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(0,1);gl.bindVertexArray(null);
 let W=1920,H=1080,key='',list=[],mask=null,maskKey='',near=null,depth=null,info=null,mesh=null,imgKey='',pix=null,groups=[];const place=new Float32Array(20);put(place,0,identity,[1,1,1]);
 function resize(w,h){W=w;H=h;kit.resize(w,h);stage.resize(w,h);near?.free();if(depth)gl.deleteRenderbuffer(depth);near=kit.target(w,h,'rgba32f',{linear:false});depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,near.fbo);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 function prepare(s){
  const hw=2*W/H,b=api.sources.building,mk=b?b.version+'|'+W+H:'';if(mk!==maskKey){maskKey=mk;mask=b?readMask(b.el,1080*W/H,1080):null}
  const k=[s.seed,s.count,s.arrange,s.windows,hw,mk,s.form==='solid'].join();if(k!==key){key=k;list=layout(s,hw,mask);const r=random(s.seed+99);groups=Array.from({length:Math.max(2,Math.round(list.length/7))},()=>[(r()*2-1)*hw,(r()*2-1)*2]);if(!info||info.h<Math.ceil(list.length/TW)*3){info?.free();info=kit.texture(TW,Math.ceil(1500/TW)*3,'rgba32f',{linear:false})}}
  const i=api.sources.image;if(i){const v=i.version;if(v!==imgKey){imgKey=v;img.set(i.el);const c=document.createElement('canvas');c.width=192;c.height=108;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i.el,0,0,192,108);pix=g.getImageData(0,0,192,108).data}}else{pix=null;imgKey=''}
  return hw;
 }
 // 出現・消滅の順番（0〜1）
 function order(s,x,y,o,hw){switch(s.order){case'left':return clamp((x+hw)/(2*hw));case'bottom':return clamp((y+2)/4);case'center':return clamp(Math.hypot(x,y)/Math.hypot(hw,2));case'edge':return 1-clamp(Math.hypot(x,y)/Math.hypot(hw,2));default:return o.v}}
 const pal=(c,t)=>{if(c.length===1)return c[0];const x=clamp(t)*(c.length-1),i=Math.min(c.length-2,x|0),f=x-i;return c[i].map((v,k)=>v+(c[i+1][k]-v)*f)};
 return {canvas:kit.canvas,resize,render(s,m){
  const hw=prepare(s),spacing=Math.sqrt(hw*8/s.count),ph={move:m.phase('move',s.speed*.8),flow:m.phase('flow',s.speed*.35),wave:m.phase('wave',s.waveSpeed*1.4),color:m.phase('color',s.colorFlow*.5)/TAU},cols=s.colors.map(rgb),view=m.view();
  const show=(q)=>{const a=ease(clamp((m.enter*(1+s.stagger)-q*s.stagger)*1)),b=ease(clamp(m.exit*(1+s.stagger)-q*s.stagger));return a*(1-b)};
  if(s.form==='solid'){
   const n=Math.min(160,s.count),r=random(s.seed),pts=[];for(let i=0;i<n;i++){const a=[r()*TAU,r()*TAU,r()*TAU],b=[r()*1.9-.95,r()*1.9-.95,r()*1.9-.95],amp=s.move*.28;let p=b.map((v,k)=>v+Math.sin(ph.move*(1+(i+k)%2)+a[k])*amp);if(s.solid==='ball'){const l=Math.hypot(...p);if(l>.95)p=p.map(v=>v/l*.95)}pts.push(p)}
   const shapes=solids(pts,s.gap*.06,s.solid==='ball'),pos=[],nor=[],col=[],idx=[];
   shapes.forEach((faces,i)=>{if(!faces?.length)return;const o={v:(i*.618)%1},p=pts[i],l=Math.hypot(...p)||1,q=order({...s},p[0]*hw*.8,p[1]*2,o,hw),k=show(q),w=.5+.5*Math.sin(ph.wave-(s.wave==='center'?l*3:s.wave==='left'?p[0]*3:o.v*TAU)),ex=s.explode*.5*(s.wave==='none'?1:w)+(1-k)*1.6,c=pal(cols,(s.colorBy==='height'?p[1]*.5+.5:s.colorBy==='wave'?w:o.v)+0),ang=(1-k)*3+s.tilt*.02*w,ca=Math.cos(ang),sa=Math.sin(ang);if(k<.004)return;
    for(const f of faces){const b=pos.length/3,u=f[1].map((v,e)=>v-f[0][e]),v=f[2].map((x,e)=>x-f[0][e]);let nn=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const L=Math.hypot(...nn)||1;nn=nn.map(x=>x/L);const cc=[0,1,2].map(e=>f.reduce((S,x)=>S+x[e],0)/f.length);if((cc[0]-p[0])*nn[0]+(cc[1]-p[1])*nn[1]+(cc[2]-p[2])*nn[2]<0)nn=nn.map(x=>-x);
     const rot=x=>[x[0]*ca+x[2]*sa,x[1],-x[0]*sa+x[2]*ca];for(const x of f){const y=rot(x.map((e,t)=>(e-p[t])*k));for(let e=0;e<3;e++)pos.push((y[e]+p[e]*(1+ex))*1.25);nor.push(...rot(nn));const z=f.rim?1:1.15;col.push(c[0]*z,c[1]*z,c[2]*z,1)}for(let t=1;t<f.length-1;t++)idx.push(b,b+t,b+t+1)}});
   return draw3(s,m,view,pos,nor,col,idx,2.8);
  }
  let P=moveSites(list,s,ph,hw,spacing);const wv=P.map(([x,y],i)=>s.wave==='none'?1:.5+.5*Math.sin(ph.wave-(s.wave==='center'?Math.hypot(x,y)*2:s.wave==='left'?x*1.6:s.wave==='up'?y*2:list[i].a))),grp=P.map(([x,y])=>{let b=0,d=1e9;groups.forEach((g,k)=>{const e=(g[0]-x)**2+(g[1]-y)**2;if(e<d){d=e;b=k}});return b}),mg=s.mergeAuto?m.wave('merge',s.mergeSec):s.merge;
  const shown=P.map(([x,y],i)=>show(order(s,x,y,list[i],hw))*(s.vanish>0?ease(clamp((.5+.5*Math.sin(ph.wave*.7+list[i].b)-s.vanish*.9+.1)*5)):1)),radius=P.map((_,i)=>(list[i].u-.5)*s.sizeVar*spacing*.9+(s.pulse?(wv[i]-.5)*s.pulse*spacing*.5:0));
  const tone=i=>{const [x,y]=P[i],o=list[i];let t=s.colorBy==='height'?(y+2)/4:s.colorBy==='wave'?wv[i]:s.colorBy==='center'?Math.hypot(x,y)/Math.hypot(hw,2):o.h;t=t*(1-mg)+((grp[i]*.618)%1)*mg;t=((t+ph.color)%1+1)%1;return s.colorFlow||s.colorLoop?1-Math.abs(t*2-1):t},sample=([x,y])=>{const a=Math.min(191,Math.max(0,(x/hw*.5+.5)*192|0)),b=Math.min(107,Math.max(0,(.5-y/4)*108|0)),k=(b*192+a)*4;return [pix[k]/255,pix[k+1]/255,pix[k+2]/255]};
  if(s.form==='panel'){
   const polys=cells(P,radius.map(r=>Math.sign(r)*r*r+r*spacing),[-hw-.02,-2.02,hw+.02,2.02],(i,j)=>s.gap*.05*(grp[i]===grp[j]?1-mg:1)),pos=[],nor=[],col=[],idx=[],bev=s.bevel*.05;
   polys.forEach((g,i)=>{if(!g||g.length<3)return;const k=shown[i];if(k<.004)return;let cx=0,cy=0;for(const p of g){cx+=p[0]/g.length;cy+=p[1]/g.length}const o=list[i],h=(s.height*(s.heightVar?(1-s.heightVar)+s.heightVar*2*(mg>.5?(grp[i]*.618)%1:o.v):1)*(s.wave==='none'?1:.15+.85*wv[i]*1.3)+.03),z=(s.appear==='rise'?h*k:h)+(s.appear==='fly'?(1-k)*5:0),sc=s.appear==='rise'?1:ease(clamp(k*1.4)),flip=(s.appear==='spin'?(1-k)*Math.PI:0)+s.tilt*Math.PI/180*(s.wave==='none'?Math.sin(ph.wave+o.a):wv[i]*2-1),ax=o.a,ux=Math.cos(ax),uy=Math.sin(ax),cf=Math.cos(flip),sf=Math.sin(flip),c=pix&&[ 'cell','image'].includes(s.colorBy)?sample(P[i]):pal(cols,tone(i));
    // 傾き：セルごとに違う軸のまわりに回す
    const R=(x,y,zz)=>{const d=x*ux+y*uy,px=x-d*ux,py=y-d*uy,e=-x*uy+y*ux;return [d*ux-uy*(e*cf-zz*sf),d*uy+ux*(e*cf-zz*sf),e*sf+zz*cf]},add=(pts,n,sh)=>{const b=pos.length/3,nn=R(...n);for(const p of pts){const q=R((p[0]-cx)*sc,(p[1]-cy)*sc,p[2]-z*.5);pos.push(q[0]+cx,q[1]+cy,q[2]+z*.5);nor.push(...nn);col.push(c[0]*sh,c[1]*sh,c[2]*sh,1)}for(let t=1;t<pts.length-1;t++)idx.push(b,b+t,b+t+1)};
    let rad=1e9;for(let e=0;e<g.length;e++){const a=g[e],b=g[(e+1)%g.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;rad=Math.min(rad,Math.abs((b[0]-a[0])*(a[1]-cy)-(b[1]-a[1])*(a[0]-cx))/l)}const bk=Math.max(0,1-Math.min(bev,rad*.8)/Math.max(rad,1e-4)),top=g.map(p=>[cx+(p[0]-cx)*bk,cy+(p[1]-cy)*bk,z]),zb=Math.max(0,z-Math.min(bev,z*.8));add(top,[0,0,1],1);
    if(s.pyramid>0){const b=pos.length/3-g.length;idx.length-=(g.length-2)*3;const ap=[cx,cy,z+s.pyramid*rad];for(let e=0;e<g.length;e++){const a=top[e],q=top[(e+1)%g.length],u=[q[0]-a[0],q[1]-a[1],q[2]-a[2]],v=[ap[0]-a[0],ap[1]-a[1],ap[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;add([a,q,ap],n.map(x=>x/l),1)}}
    for(let e=0;e<g.length;e++){const a=g[e],b=g[(e+1)%g.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-5)continue;const nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l;add([[...a,0],[...b,0],[...b,zb],[...a,zb]],[nx,ny,0],.8);if(bev)add([[...a,zb],[...b,zb],top[(e+1)%g.length],top[e]],[nx*.7071,ny*.7071,.7071],1.15)}
   });
   return draw3(s,m,view,pos,nor,col,idx,Math.hypot(hw,2)*1.15);
  }
  const n=P.length,sd=new Float32Array(n*4),inf=new Float32Array(info.w*info.h*4),put4=(i,row,v)=>inf.set(v,(((i/TW|0)*3+row)*TW+i%TW)*4);
  for(let i=0;i<n;i++){const [x,y]=P[i],c=pix?sample(P[i]):[1,1,1];sd.set([x,y,radius[i]*.6,0],i*4);put4(i,0,[radius[i]*.6,grp[i],spacing*.8,tone(i)]);put4(i,1,[shown[i],.55+.45*wv[i]*1.6,0,0]);put4(i,2,[...c,1])}
  info.set(inf);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,sd,gl.DYNAMIC_DRAW);
  const metric={euclid:0,manhattan:1,chebyshev:2,power:3,hexagon:4}[s.metric],R=spacing*3.4,half_=[hw,2];
  kit.bind(near);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(va);nearP.use({half_,R,metric,pw:s.pw});gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.disable(gl.DEPTH_TEST);
  kit.pass(shadeP,{near,info,img:img.tex,half_,tw:TW,look:{glass:0,cell:1,line:2,ripple:3,bubble:4}[s.look],colorBy:s.colorBy==='image'?5:s.colorBy==='cell'?4:0,hasImg:pix?1:0,line:s.line/540,glowW:s.edgeGlow/270,edgeAmt:s.edgeAmt,merge:mg,shine:s.shine,fillAmt:s.fill,px:4/H*.5,relief:s.relief,t:ph.wave*2,edgeC:rgb(s.edgeColor),metric,pw:s.pw,...paletteUniform(s.colors)});return kit.canvas;
 }};
 function draw3(s,m,view,pos,nor,col,idx,radius){const d={pos:new Float32Array(pos),nor:new Float32Array(nor),col:new Float32Array(col),idx:new Uint32Array(idx)};mesh=mesh?mesh.update(d):stage.mesh(d);place[15]=s.neon;mesh.place(place);stage.render([mesh],{view,finish:Number(s.finish),lightYaw:s.lightYaw,lightPitch:s.lightPitch,rough:s.rough,shadow:s.shadow,radius,depthMap:m.output==='depth'});return kit.canvas}
}
