// 3Dモデル（OBJ・GLB）を読み、三角形の並び（xyz×3）にして返す。大きさは高さ2にそろえる
const err=jp=>Object.assign(Error(jp),{jp});
function obj(text){
 const v=[],out=[];for(const line of text.split('\n')){const p=line.trim().split(/\s+/);if(p[0]==='v')v.push(p.slice(1,4).map(Number));else if(p[0]==='f'){const f=p.slice(1).map(x=>{const i=parseInt(x);return v[i<0?v.length+i:i-1]});for(let i=2;i<f.length;i++)if(f[0]&&f[i-1]&&f[i])out.push(...f[0],...f[i-1],...f[i])}}return out;
}
function glb(buf){
 const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546c67)throw err('GLB形式ではありません。');
 const n=dv.getUint32(12,true),js=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n))),bin=20+n+8;
 if(js.extensionsRequired?.some(e=>/draco|meshopt/i.test(e)))throw err('圧縮されたGLB（Draco・Meshopt）は読めません。圧縮なしで書き出してください。');
 const T={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},K={SCALAR:1,VEC3:3};
 const acc=i=>{const a=js.accessors[i],b=js.bufferViews[a.bufferView],C=T[a.componentType],k=K[a.type],sz=C.BYTES_PER_ELEMENT,st=b.byteStride||sz*k,o=bin+(b.byteOffset||0)+(a.byteOffset||0),r=new Float64Array(a.count*k);for(let j=0;j<a.count;j++){const s=new C(buf.slice(o+j*st,o+j*st+sz*k));for(let c=0;c<k;c++)r[j*k+c]=s[c]}return r};
 const mul=(a,b)=>{const r=new Array(16).fill(0);for(let c=0;c<4;c++)for(let q=0;q<4;q++)for(let k=0;k<4;k++)r[c*4+q]+=a[k*4+q]*b[c*4+k];return r},I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],out=[];
 const local=d=>{if(d.matrix)return d.matrix;const [x,y,z,w]=d.rotation||[0,0,0,1],s=d.scale||[1,1,1],t=d.translation||[0,0,0];return [(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,...t,1]};
 const walk=(i,m)=>{const d=js.nodes[i];m=mul(m,local(d));if(d.mesh!=null)for(const p of js.meshes[d.mesh].primitives){if((p.mode??4)!==4||p.attributes.POSITION==null)continue;const v=acc(p.attributes.POSITION),ix=p.indices!=null?acc(p.indices):Float64Array.from({length:v.length/3},(_,k)=>k);for(const k of ix){const x=v[k*3],y=v[k*3+1],z=v[k*3+2];out.push(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14])}}for(const c of d.children||[])walk(c,m)};
 for(const r of js.scenes?.[js.scene||0]?.nodes||js.nodes.map((_,i)=>i))walk(r,I);return out;
}
export async function loadModel(file){
 const name=file.name.toLowerCase();let t;
 if(name.endsWith('.obj'))t=obj(await file.text());else if(name.endsWith('.glb'))t=glb(await file.arrayBuffer());else throw err('OBJかGLBを選んでください。');
 if(t.length<9)throw err('三角形の面が見つかりませんでした。');if(t.length/9>600000)throw err('面の数が多すぎます（60万面まで）。');
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<t.length;i++){const k=i%3;lo[k]=Math.min(lo[k],t[i]);hi[k]=Math.max(hi[k],t[i])}
 const k=Math.min(2/(hi[1]-lo[1]||1),4/(hi[0]-lo[0]||1),2.4/(hi[2]-lo[2]||1)),o=new Float32Array(t.length);for(let i=0;i<t.length;i++)o[i]=(t[i]-(lo[i%3]+hi[i%3])/2)*k;return o;
}
// 三角形の内側を、z方向の線が面を横切る回数で調べる
export function solid(tri){
 const n=220,x0=-2.1,y0=-1.1,sx=n/4.2,sy=n/2.2,cols=Array.from({length:n*n},()=>[]);
 for(let i=0;i<tri.length;i+=9){
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=tri.subarray(i,i+9),d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-12)continue;
  const X0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-x0)*sx-.5)),X1=Math.min(n-1,Math.floor((Math.max(ax,bx,cx)-x0)*sx-.5)),Y0=Math.max(0,Math.ceil((Math.min(ay,by,cy)-y0)*sy-.5)),Y1=Math.min(n-1,Math.floor((Math.max(ay,by,cy)-y0)*sy-.5));
  for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){const px=(x+.5)/sx+x0,py=(y+.5)/sy+y0,u=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/d,v=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/d;if(u>=0&&v>=0&&u+v<=1)cols[y*n+x].push(u*az+v*bz+(1-u-v)*cz)}
 }
 for(const c of cols)c.sort((a,b)=>a-b);
 return (x,y,z)=>{const i=Math.floor((x-x0)*sx),j=Math.floor((y-y0)*sy);if(i<0||j<0||i>=n||j>=n)return false;const c=cols[j*n+i];let k=0;for(const h of c)if(h<z)k++;return k%2===1&&k<c.length};
}
