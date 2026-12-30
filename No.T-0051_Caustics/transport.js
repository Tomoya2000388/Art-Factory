// 一様な光を、絵の明るさどおりに集めるための移動量を求める。
// 密度の流れ（Moser法）を使うので、ポアソン方程式を1回解き、粒を流すだけで済む
export function transport(img,w,h,aspect,floor){
 // img: 0〜1の明るさ（先頭の行が上）。戻り値は、各点がどこへ動くか（画面の縦の半分＝1）
 const n=w*h,rho=new Float64Array(n);let mean=0;for(let i=0;i<n;i++){rho[i]=img[i]+floor;mean+=rho[i]}mean/=n;for(let i=0;i<n;i++)rho[i]/=mean;
 const dct=(m)=>{const c=new Float64Array(m*m);for(let k=0;k<m;k++)for(let x=0;x<m;x++)c[k*m+x]=Math.cos(Math.PI*k*(x+.5)/m)*(k?Math.sqrt(2/m):Math.sqrt(1/m));return c};
 const cx=dct(w),cy=dct(h);
 const rows=(a,c,inv)=>{const o=new Float64Array(n);for(let j=0;j<h;j++)for(let k=0;k<w;k++){const v=a[j*w+k];if(inv){if(v!==0)for(let x=0;x<w;x++)o[j*w+x]+=v*c[k*w+x]}else{let s=0;for(let x=0;x<w;x++)s+=a[j*w+x]*c[k*w+x];o[j*w+k]=s}}return o};
 const cols=(a,c,inv)=>{const o=new Float64Array(n);for(let k=0;k<h;k++)for(let y=0;y<h;y++){const q=inv?c[y*h+k]:c[k*h+y];for(let x=0;x<w;x++)o[k*w+x]+=q*a[y*w+x]}return o};
 const dx=2*aspect/w,dy=2/h,f=new Float64Array(n);for(let i=0;i<n;i++)f[i]=1-rho[i];
 let F=cols(rows(f,cx,false),cy,false);for(let j=0;j<h;j++)for(let k=0;k<w;k++){const l=(2-2*Math.cos(Math.PI*k/w))/dx/dx+(2-2*Math.cos(Math.PI*j/h))/dy/dy;F[j*w+k]=l>1e-12?-F[j*w+k]/l:0}
 const phi=rows(cols(F,cy,true),cx,true),vx=new Float32Array(n),vy=new Float32Array(n);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i;vx[k]=i>0&&i<w-1?(phi[k+1]-phi[k-1])/(2*dx):0;vy[k]=j>0&&j<h-1?(phi[k+w]-phi[k-w])/(2*dy):0}
 const at=(a,u,v)=>{u=Math.max(0,Math.min(w-1.001,u));v=Math.max(0,Math.min(h-1.001,v));const i=u|0,j=v|0,k=j*w+i;u-=i;v-=j;return (a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+w]*(1-u)+a[k+w+1]*u)*v};
 const out=new Float32Array(n*4),T=36;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){let u=i,v=j;for(let s=0;s<T;s++){const t=(s+.5)/T,r0=1-t+t*at(rho,u,v),a=u+at(vx,u,v)/r0/T/dx*.5,b=v+at(vy,u,v)/r0/T/dy*.5,r1=1-t+t*at(rho,a,b);u+=at(vx,a,b)/r1/T/dx;v+=at(vy,a,b)/r1/T/dy}
  const k=((h-1-j)*w+i)*4;out[k]=(u-i)*dx;out[k+1]=-(v-j)*dy;out[k+3]=1}
 return out;
}
