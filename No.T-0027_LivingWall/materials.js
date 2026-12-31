// 壁とモデルに共通の質感。絵柄はすべてシェーダーの計算で作る
import {THREE} from './base/kit.js?v=20261231-14';
import {NOISE} from './membrane.js?v=20261231-14';
export const FINISH={wall:'壁のまま',plaster:'石膏',marble:'白い大理石',bmarble:'黒い大理石',sand:'砂岩',clay:'素焼きの土',ceramic:'ひび焼き陶器',rubber:'ゴム',wood:'木',moss:'苔',rust:'さびた鉄',bronze:'青銅',copper:'銅',gold:'金',chrome:'液体の金属',black:'黒曜石',jade:'翡翠',ice:'氷',pearl:'真珠',lava:'溶岩',neon:'光の網目',light:'光る'};
const ID=Object.keys(FINISH);
export const finishId=k=>['wall','rubber'].includes(k)?0:Math.max(0,ID.indexOf(k));
export const GLOSSY=new Set(['marble','bmarble','ceramic','rubber','bronze','copper','gold','chrome','black','jade','ice','pearl','neon']);
const at=k=>`k==${ID.indexOf(k)}`;
export const MATL=NOISE+`
float fb(vec3 p){return n3(p)*.5+n3(p*2.03+7.1)*.25+n3(p*4.1+3.7)*.125+n3(p*8.3+1.9)*.0625;}
vec2 cel(vec3 x){vec3 n=floor(x),f=fract(x);float a=9.,b=9.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=vec3(i,j,k),o=vec3(h3(n+g+1.3),h3(n+g+5.7),h3(n+g+9.1));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}
// p: 高さを1とした位置、v: 面と視線の向き。c 色、r 粗さ、m 金属、e 発光、b 凹凸
void matl(int k,vec3 p,float v,vec3 g0,vec3 g1,out vec3 c,out float r,out float m,out vec3 e,out float b){
 float n=fb(p*6.);c=vec3(.8);r=.8;m=0.;e=vec3(0.);b=0.;
 if(${at('plaster')}){float q=fb(p*22.);c=vec3(.60,.59,.57)*(.85+.25*n);r=.95;b=q*.5;}
 else if(${at('marble')}||${at('bmarble')}){float q=abs(sin(p.x*4.+p.y*7.+p.z*3.+fb(p*3.)*15.)),w=abs(sin(p.x*13.-p.y*9.+fb(p*7.+4.)*17.)),t=pow(1.-q,7.)+.45*pow(1.-w,10.);bool d=${at('bmarble')};c=d?mix(vec3(.018,.018,.022),vec3(.85,.62,.3),min(1.,t)):mix(vec3(.54,.53,.52),vec3(.17,.18,.21),min(1.,t*.85))*(.9+.2*n);r=d?.16:.3;}
 else if(${at('sand')}){float q=sin(p.y*46.+n*9.),w=fb(p*40.);c=mix(vec3(.72,.52,.33),vec3(.88,.72,.50),.5+.5*q)*(.8+.4*w);r=.97;b=q*.22+w*.7;}
 else if(${at('clay')}){float q=sin(p.y*85.+n*5.);c=vec3(.60,.27,.155)*(.72+.55*n);r=.9;b=q*.16+n*.6;}
 else if(${at('ceramic')}){vec2 q=cel(p*13.+n*.6),w=cel(p*31.);float l=min(1.,.8*smoothstep(.035,.008,q.y)+.3*smoothstep(.04,.01,w.y));c=mix(vec3(.50,.55,.52),vec3(.13,.10,.075),l);r=.13+.4*l;b=-l*.35;}
 else if(${at('wood')}){vec3 q=p*vec3(1.,.12,1.);float w=length(q.xz+vec2(.35,.9)+.12*n3(p*vec3(3.,.8,3.)))*26.,s=fract(w),l=smoothstep(0.,.75,s)*smoothstep(1.,.86,s),f=n3(p*vec3(130.,5.,130.));c=mix(vec3(.50,.27,.12),vec3(.22,.095,.035),l)*(.75+.45*f);r=.62;b=l*.3+f*.25;}
 else if(${at('moss')}){float q=fb(p*26.),w=smoothstep(.36,.56,fb(p*4.+9.));c=mix(vec3(.30,.29,.26)*(.7+.6*q),mix(vec3(.05,.13,.02),vec3(.30,.46,.08),q*1.3),w);r=1.;b=q*1.7*w+q*.5;}
 else if(${at('rust')}){float q=fb(p*17.),w=smoothstep(.36,.54,fb(p*3.6+2.)+.22*q);c=mix(vec3(.30,.31,.33),mix(vec3(.17,.055,.02),vec3(.62,.24,.055),q*1.25),w);r=mix(.4,.95,w);m=mix(.9,.05,w);b=q*w*1.2;}
 else if(${at('bronze')}){float q=fb(p*13.),w=smoothstep(.42,.62,fb(p*6.5+6.)+.24*q);c=mix(vec3(.46,.27,.115),mix(vec3(.05,.17,.14),vec3(.17,.36,.29),q),w);r=mix(.32,.9,w);m=1.-w;b=q*w*.8;}
 else if(${at('copper')}){c=vec3(.93,.44,.27)*(.85+.25*n);r=.2+.2*n;m=1.;}
 else if(${at('gold')}){c=vec3(.93,.60,.17);r=.22+.16*n;m=1.;}
 else if(${at('chrome')}){c=vec3(.80,.83,.88);r=.12;m=1.;}
 else if(${at('black')}){c=vec3(.012,.012,.018);r=.08+.16*n;m=.1;b=n3(p*9.)*.35;}
 else if(${at('jade')}){float q=fb(p*5.+fb(p*4.)*3.);c=mix(vec3(.035,.24,.14),vec3(.50,.72,.50),smoothstep(.25,.72,q));r=.16;e=c*.09*(1.-v);}
 else if(${at('ice')}){vec2 q=cel(p*5.+n);float l=smoothstep(.07,.0,q.y),f=1.-v;c=mix(vec3(.38,.62,.76),vec3(.93,.98,1.),clamp(l+n*.7+f*f*.6,0.,1.));r=.1+.35*l;e=vec3(.02,.09,.14)*(1.+3.*f*f);b=q.x*.5-l*.2;}
 else if(${at('pearl')}){vec3 q=.5+.5*cos(6.2832*(v*1.1+n*.35+vec3(0.,.33,.67)));c=mix(vec3(.62,.60,.60),q,.2);r=.17;m=.28;}
 else if(${at('lava')}){vec2 q=cel(p*5.5+fb(p*7.)*1.1);float l=smoothstep(.17,.0,q.y),w=fb(p*30.),h=smoothstep(.52,.74,fb(p*3.));c=vec3(.045,.036,.032)*(.5+1.2*w);r=.95;e=mix(g0,g1,pow(l,5.))*(pow(l,4.)*1.9+l*l*.22+h*l*.25);b=w*1.3-l*1.4;}
 else if(${at('neon')}){vec3 q=p*17.,l=abs(fract(q)-.5)/max(fwidth(q)*1.1,vec3(.045));float w=max(max(smoothstep(1.,.25,l.x)*step(fwidth(q.x),.45),smoothstep(1.,.25,l.y)*step(fwidth(q.y),.45)),smoothstep(1.,.25,l.z)*step(fwidth(q.z),.45)*.6);c=vec3(.012);r=.25;m=.4;e=mix(g0,g1,clamp(p.y+.5,0.,1.))*(w*1.7+pow(1.-v,3.)*.9);}
 else if(${at('light')}){c=vec3(.03);r=.6;e=mix(g0,g1,clamp(p.y+.5,0.,1.))*(.55+1.1*pow(1.-v,2.)+.3*n);}
}
vec3 rough3(vec3 N,vec3 P,float b,float k){vec3 a=dFdx(P),d=dFdy(P),x=cross(d,N),y=cross(N,a);float t=dot(a,x);vec3 g=sign(t)*(dFdx(b)*x+dFdy(b)*y);return normalize(abs(t)*N-k*g);}
`;
// 部品をシェーダーの決まった場所へ差し込む。CALL は色を決める場所に置く
export const CALL=P=>`matl(mk,${P},abs(dot(normalize(vViewPosition),normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))))),mc0,mc1,mC,mR,mM,mE,mB);`;
export const MATL_U='uniform int mk;uniform float mG,mN;uniform vec3 mc0,mc1;vec3 mC,mE=vec3(0.);float mR,mM,mB=0.;\n'+MATL;
export const finish=f=>f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(mk>0)roughnessFactor=mR;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(mk>0)metalnessFactor=mM;').replace('#include <clearcoat_normal_fragment_begin>','if(mk>0)normal=rough3(normal,-vViewPosition,mB,mN);\n#include <clearcoat_normal_fragment_begin>').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(mk>0)totalEmissiveRadiance+=mE*mG;');
export const matlUniforms=()=>({mk:{value:0},mG:{value:1},mN:{value:1},mc0:{value:new THREE.Color},mc1:{value:new THREE.Color}});
// 中のモデル用。模様は、形が動いても表面に付いたまま
export function modelMaterial(m,kind,U,unit){
 U.mS={value:unit};m.onBeforeCompile=o=>{Object.assign(o.uniforms,U);o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vP;uniform float mS;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvP=${kind==='serpent'?'vec3(uv.x*.12,uv.y*.09,0.)':'position*mS'};`);
  o.fragmentShader=finish(o.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vP;\n'+MATL_U).replace('#include <color_fragment>',`if(mk>0){${CALL('vP')}diffuseColor.rgb=mC;}
#ifdef USE_COLOR
mE*=vColor.r;
#endif
#include <color_fragment>`))};m.customProgramCacheKey=()=>'inner'+(kind==='serpent');return m;
}
