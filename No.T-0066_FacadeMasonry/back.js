import {THREE} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-11';
const masks=new WeakMap;
// 建物の範囲（R）・窓（G）・柱（B）の画素。元画像と同じ細かさで切り抜くために使う
export function maskTexture(c){
 const b=c.b;if(masks.get(b)?.regions===c.regions)return masks.get(b).tex;masks.get(b)?.tex.dispose();const n=b.W*b.H,d=new Uint8Array(n*4),L=b.label,kind=[0,...c.regions.map(r=>r.on===false?0:r.type==='window'||r.type==='door'?1:r.type==='column'?2:0)];
 for(let i=0;i<n;i++){const v=L[i];if(v){d[i*4]=255;const k=kind[v];if(k===1)d[i*4+1]=255;if(k===2)d[i*4+2]=255}d[i*4+3]=255}
 const t=new THREE.DataTexture(d,b.W,b.H);t.minFilter=t.magFilter=THREE.LinearFilter;t.keep=true;t.needsUpdate=true;masks.set(b,{tex:t,regions:c.regions});return t;
}
// 建物の後ろ。階と柱の骨組み、または光
export function createBack(c,rows,cols){
 const pad=(a,n)=>{const o=a.slice(0,n);while(o.length<n)o.push(1e3);return o},U={mode:{value:0},k0:{value:new THREE.Color},k1:{value:new THREE.Color},rows:{value:pad(rows,16)},cols:{value:pad(cols,32)},box:{value:new THREE.Vector4(c.wall.cx,c.wall.cy,c.wall.w,c.wall.h)},p:{value:0},map:{value:null},pow:{value:1},rep:{value:new THREE.Vector4(1,1,0,0)},cw:{value:c.w}};
 const m=new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying vec2 v;void main(){vec4 q=modelMatrix*vec4(position,1.);v=q.xy;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:`varying vec2 v;uniform float mode,p,pow,cw;uniform vec3 k0,k1;uniform float rows[16],cols[32];uniform vec4 box,rep;uniform sampler2D map;
void main(){vec2 u=(v-box.xy)/box.zw;vec3 c=vec3(0.);
if(mode>2.5)c=texture2D(map,vec2(v.x/cw+.5,v.y/10.+.5)*rep.xy+rep.zw).rgb;
else if(mode>1.5){float a=9.,b=9.;for(int i=0;i<16;i++)a=min(a,abs(v.y-rows[i]));for(int i=0;i<32;i++)b=min(b,abs(v.x-cols[i]));float t=box.w*.012;float f=smoothstep(t,t*.6,a),g=smoothstep(t*.6,t*.3,b);c=mix(k1,k0,u.y+.5)*(f*1.2+g*.8+exp(-a/(t*4.))*.25+.03);}
else if(mode>.5)c=mix(k1,k0,smoothstep(-.5,.5,u.y))*(.35+.65*exp(-dot(u,u)*2.5));
gl_FragColor=vec4(c*pow,1.);}`}),o=new THREE.Mesh(new THREE.PlaneGeometry(c.w*4,60),m);o.frustumCulled=false;c.scene.add(o);return {U,mesh:o};
}
