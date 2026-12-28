// くり返しても継ぎ目の出ない、立体のもやもや（64×64×64）
import {rng} from './gl.js?v=20261229-1VER';
export function cloudNoise(n=64){
 const r=rng(20260),out=new Float32Array(n*n*n),F=x=>x*x*x*(x*(x*6-15)+10);
 let a=1;for(const f of [4,8,16,32]){
  const G=new Float32Array(f*f*f*3);for(let i=0;i<f*f*f;i++){const z=r()*2-1,t=r()*Math.PI*2,s=Math.sqrt(1-z*z);G[i*3]=Math.cos(t)*s;G[i*3+1]=Math.sin(t)*s;G[i*3+2]=z}
  const I=new Int32Array(n),J=new Int32Array(n),T=new Float32Array(n),U=new Float32Array(n);for(let i=0;i<n;i++){const x=i/n*f;I[i]=x|0;J[i]=(I[i]+1)%f;T[i]=x-I[i];U[i]=F(T[i])}
  const g=(x,y,z,dx,dy,dz)=>{const k=(z*f*f+y*f+x)*3;return G[k]*dx+G[k+1]*dy+G[k+2]*dz};let p=0;
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,p++){const X=T[x],Y=T[y],Z=T[z],u=U[x],v=U[y],w=U[z],i=I[x],i1=J[x],j=I[y],j1=J[y],k=I[z],k1=J[z];
   const c00=g(i,j,k,X,Y,Z)*(1-u)+g(i1,j,k,X-1,Y,Z)*u,c10=g(i,j1,k,X,Y-1,Z)*(1-u)+g(i1,j1,k,X-1,Y-1,Z)*u,c01=g(i,j,k1,X,Y,Z-1)*(1-u)+g(i1,j,k1,X-1,Y,Z-1)*u,c11=g(i,j1,k1,X,Y-1,Z-1)*(1-u)+g(i1,j1,k1,X-1,Y-1,Z-1)*u;
   out[p]+=a*((c00*(1-v)+c10*v)*(1-w)+(c01*(1-v)+c11*v)*w)}
  a*=.52}
 let lo=1e9,hi=-1e9;for(const v of out){if(v<lo)lo=v;if(v>hi)hi=v}const o=new Uint8Array(out.length);for(let i=0;i<o.length;i++)o[i]=Math.max(0,Math.min(255,((out[i]-lo)/(hi-lo)*1.5-.25)*255));return o;
}
