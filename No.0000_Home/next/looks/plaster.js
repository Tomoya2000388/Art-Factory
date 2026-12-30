// 案2 石膏：白い壁から題字と角柱がせり出し、光の向きで影だけが動く。
import {context,program,full,texture,release} from '../gl.js';
const FS=`uniform vec2 uR;uniform float uT,uCell;uniform vec3 uSun;uniform sampler2D uM;uniform vec3 uTap;out vec4 o;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// 高さ。単位は画面の高さ=1。題字は一枚の板、まわりは角柱の波
float field(vec2 c){vec2 p=(c+.5)*uCell;vec4 m=textureLod(uM,p*vec2(uR.y/uR.x,1.),4.5);
 float a=sin(length(p-vec2(.35,.3))*15.-uT*.55),b=sin(p.x*7.+sin(p.y*5.+uT*.21)*1.7+uT*.3);
 float w=smoothstep(-.35,1.6,a+b*.8);float dr=length(p-uTap.xy)-uTap.z*.9;w+=exp(-dr*dr*160.)*exp(-uTap.z*1.3)*1.1;
 return w*.085*(1.-smoothstep(.0,.25,m.r+m.g*7.))*(.85+.3*hash(c));}
float H(vec2 p){float t=textureLod(uM,p*vec2(uR.y/uR.x,1.),0.).r*.07;vec2 g=p/uCell,c=floor(g),q=abs(fract(g)-.5);float e=smoothstep(.485,.455,max(q.x,q.y));return max(t,field(c)*e);}
void main(){vec2 p=gl_FragCoord.xy/uR.y;float px=1./uR.y;float h=H(p);
 vec2 g=vec2(H(p+vec2(px*1.3,0.))-H(p-vec2(px*1.3,0.)),H(p+vec2(0.,px*1.3))-H(p-vec2(0.,px*1.3)))/(2.6*px);
 g=clamp(g,-3.,3.);vec3 n=normalize(vec3(-g,1.6));
 vec3 L=normalize(uSun);float sh=1.;float j=hash(gl_FragCoord.xy*.013);
 float len=.1/max(L.z,.12)*length(L.xy);vec2 dir=normalize(L.xy);float sl=L.z/length(L.xy);
 for(int i=0;i<44;i++){float s=(float(i)+.3+j)/44.;s=s*s*.35+s*.65;s*=len;float q=H(p+dir*s);sh=min(sh,1.-smoothstep(0.,.0035+s*.055,q-h-s*sl));}
 float ao=0.;for(int i=0;i<8;i++){float a=(float(i)+j)*2.399,r=.007+.0045*float(i);ao+=clamp((H(p+vec2(cos(a),sin(a))*r)-h)/r*.55,0.,1.);}ao=1.-ao/8.*.75;
 float d=max(dot(n,L),0.);
 vec3 warm=vec3(1.,.975,.94),cool=vec3(.63,.665,.72);
 float grain=(hash(gl_FragCoord.xy*.0071)-.5)*.02;
 vec3 c=vec3(.93,.925,.91)*(warm*d*sh*.9+cool*(.4+.12*n.y)*ao);c+=h*.5;c+=grain;
 o=vec4(pow(clamp(c,0.,1.),vec3(1./1.12)),1.);}`;
export async function start(canvas,{touch,say}){
 const gl=context(canvas),{p,u}=program(gl,full,FS),vao=gl.createVertexArray(),board=document.createElement('canvas');
 let tex=null,sun=[-.6,.5,.42],tap=[0,0,9],cell=.05;
 say(touch?'指でなぞると、光の向きが変わります':'マウスで光の向きが変わります');
 function paint(w,h){
  const k=Math.min(1,2048/Math.max(w,h));board.width=w*k;board.height=h*k;const c=board.getContext('2d'),W=board.width,V=board.height,tall=V>W;
  c.fillStyle='#000';c.fillRect(0,0,W,V);
  const fit=(t,max,cap)=>{let s=cap;for(;s>8;s-=2){c.font=`800 ${s}px Archivo, sans-serif`;if(c.measureText(t).width<=max)break}return s};
  c.letterSpacing='0px';const pad=W*(tall?.055:.045);const s=fit('Factory',W*(tall?.89:.72),V*(tall?.3:.36));c.font=`800 ${s}px Archivo, sans-serif`;c.textBaseline='alphabetic';
  // 題字（赤）
  const y=tall?V*.27:V*.33;c.filter=`blur(${Math.max(.6,V/1300)}px)`;c.fillStyle='#f00';c.fillText('Art',pad-s*.03,y);c.fillText('Factory',pad-s*.03,y+s*.8);
  // 選択ボタンのまわりは、柱を出さない（緑）
  c.globalCompositeOperation='lighter';c.filter=`blur(${V*.03}px)`;c.fillStyle='#0f0';const m=document.querySelector('.tag').getBoundingClientRect(),d=document.querySelector('.doors').getBoundingClientRect(),nn=document.getElementById('note').getBoundingClientRect(),kk=W/innerWidth;
  for(const r of [m,d,nn])c.fillRect((r.left-14)*kk,(r.top-10)*kk,(Math.min(r.width,r===m?360:r.width)+28)*kk,(r.height+20)*kk);
  c.globalCompositeOperation='source-over';c.filter='none';
  if(tex)gl.deleteTexture(tex);tex=texture(gl,board,{mip:true});cell=tall?.034:.05;
 }
 return {pixels:touch?6e5:1.5e6,resize(w,h){gl.viewport(0,0,w,h);paint(w,h)},
  frame(t,dt,ptr){
   const A=canvas.width/canvas.height;let x=-Math.cos(t*.11+.5),y=.55+.25*Math.sin(t*.17);if(ptr.seen){x=(ptr.x-.5)*2.4;y=(.5-ptr.y)*2.2;const l=Math.hypot(x,y);if(l<.25){x*=.25/(l||1);y=y*.25/(l||1)+(l?0:.25)}}
   const k=1-Math.exp(-dt*4);sun[0]+=(x-sun[0])*k;sun[1]+=(y-sun[1])*k;
   if(ptr.tap)tap=[ptr.tap.x*A,1-ptr.tap.y,0];else tap[2]+=dt;
   gl.useProgram(p);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u.uM,0);
   gl.uniform2f(u.uR,canvas.width,canvas.height);gl.uniform1f(u.uT,t);gl.uniform1f(u.uCell,cell);gl.uniform3f(u.uSun,sun[0],sun[1],.62);gl.uniform3f(u.uTap,...tap);gl.drawArrays(gl.TRIANGLES,0,3)},
  destroy(){release(gl)}};
}
