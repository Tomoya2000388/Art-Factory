import {THREE} from '../../../Shared/studio/architecture/kit.js?v=20261231-14';
const masks=new WeakMap;
// 建物の範囲（R）・窓（G）・柱（B）の画素。元画像と同じ細かさで切り抜くために使う
export function maskTexture(c){
 const b=c.b;if(masks.get(b)?.regions===c.regions)return masks.get(b).tex;masks.get(b)?.tex.dispose();const n=b.W*b.H,d=new Uint8Array(n*4),L=b.label,kind=[0,...c.regions.map(r=>r.on===false?0:r.type==='window'||r.type==='door'?1:r.type==='column'?2:0)];
 for(let i=0;i<n;i++){const v=L[i];if(v){d[i*4]=255;const k=kind[v];if(k===1)d[i*4+1]=255;if(k===2)d[i*4+2]=255}d[i*4+3]=255}
 const t=new THREE.DataTexture(d,b.W,b.H);t.minFilter=t.magFilter=THREE.LinearFilter;t.keep=true;t.needsUpdate=true;masks.set(b,{tex:t,regions:c.regions});return t;
}
// 皮の奥の世界。光・骨組み・星空・肉・映像
export function createInner(c,rows,cols){
 const pad=(a,n)=>{const o=a.slice(0,n);while(o.length<n)o.push(1e3);return o},U={mode:{value:0},k0:{value:new THREE.Color},k1:{value:new THREE.Color},rows:{value:pad(rows,16)},cols:{value:pad(cols,32)},box:{value:new THREE.Vector4(c.wall.cx,c.wall.cy,c.wall.w,c.wall.h)},p:{value:0},map:{value:null},lum:{value:1},rep:{value:new THREE.Vector4(1,1,0,0)},tm:{value:0},cw:{value:c.w}};
 const m=new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 v;void main(){vec4 q=modelMatrix*vec4(position,1.);v=q.xy;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:`varying vec2 v;uniform float mode,p,lum,cw,tm;uniform vec3 k0,k1;uniform float rows[16],cols[32];uniform vec4 box,rep;uniform sampler2D map;
float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*vv(p);p=p*2.03+17.;w*=.5;}return a;}
void main(){vec2 u=(v-box.xy)/box.zw;vec3 c=vec3(0.);
if(mode>4.5){float beat=.5+.5*sin(tm);vec2 q=v*.55;float n=fb(q+vec2(.12*sin(tm),0.)),r=pow(1.-abs(2.*fb(q*1.3+n*1.6)-1.),10.),r2=pow(1.-abs(2.*fb(q*3.1+n)-1.),14.);c=mix(k1*.12,k1*.5,n)+k0*(r*(.7+.6*beat)+r2*.35);}
else if(mode>3.5){vec2 q=v*.28;float n=fb(q+fb(q*1.7+vec2(cos(tm),sin(tm))*.12)*1.4);c=mix(vec3(.004,.006,.015),k1*.55,smoothstep(.42,.85,n))+k0*pow(smoothstep(.55,.95,n),2.)*.8;for(int l=0;l<3;l++){float z=6.+float(l)*7.;vec2 g=v*z*.18+vec2(float(l)*3.3,0.),i=floor(g),f=fract(g)-.5;float h=hh(i+float(l)*17.);vec2 o=vec2(hh(i+3.),hh(i+8.))*.7-.35;float d=length(f-o);c+=mix(vec3(1.),k0,.3)*step(.72,h)*smoothstep(.09,.0,d)*(1.1+.9*sin(tm*(1.+floor(h*4.))+h*40.));}}
else if(mode>2.5)c=texture2D(map,vec2(v.x/cw+.5,v.y/10.+.5)*rep.xy+rep.zw).rgb;
else if(mode>1.5){float a=9.,b=9.;for(int i=0;i<16;i++)a=min(a,abs(v.y-rows[i]));for(int i=0;i<32;i++)b=min(b,abs(v.x-cols[i]));float t=box.w*.012;float f=smoothstep(t,t*.6,a),g=smoothstep(t*.6,t*.3,b);c=mix(k1,k0,u.y+.5)*(f*1.2+g*.8+exp(-a/(t*4.))*.25+.03);}
else if(mode>.5)c=mix(k1,k0,smoothstep(-.5,.5,u.y))*(.35+.65*exp(-dot(u,u)*2.5));
gl_FragColor=vec4(c*lum,1.);}`}),o=new THREE.Mesh(new THREE.PlaneGeometry(c.w*4,60),m);o.frustumCulled=false;c.scene.add(o);return {U,mesh:o};
}
