// 薄膜干渉の色。膜の厚さ（横 0〜1600nm）と見る角度（縦 cosθ）ごとに、波長別の反射率を足し合わせる
export const LW=512,LH=48,TMAX=1600;
const g=(x,m,a,b)=>Math.exp(-.5*((x-m)*(x<m?a:b))**2);
// 等色関数の近似（Wyman, Sloan, Shirley 2013）
const cmf=l=>[1.056*g(l,599.8,1/37.9,1/31)+.362*g(l,442,1/16,1/26.7)-.065*g(l,501.1,1/20.4,1/26.2),.821*g(l,568.8,1/46.9,1/40.5)+.286*g(l,530.9,1/16.3,1/31.1),1.217*g(l,437,1/11.8,1/36)+.681*g(l,459,1/26,1/13.8)];
const M=[3.2406,-1.5372,-.4986,-.9689,1.8758,.0415,.0557,-.204,1.057],rgb=c=>[0,1,2].map(i=>M[i*3]*c[0]+M[i*3+1]*c[1]+M[i*3+2]*c[2]);
export function filmLUT(n1,n2){
 const L=[],W=[0,0,0];for(let l=390;l<=720;l+=10){const c=rgb(cmf(l));L.push([l,c]);c.forEach((v,i)=>W[i]+=v)}
 const out=new Float32Array(LW*LH*4);
 for(let j=0;j<LH;j++){
  const c0=Math.max(.02,j/(LH-1)),s=Math.sqrt(1-c0*c0),c1=Math.sqrt(Math.max(0,1-(s/n1)**2)),c2=Math.sqrt(Math.max(0,1-(s/n2)**2));
  const pol=[[(c0-n1*c1)/(c0+n1*c1),(n1*c1-n2*c2)/(n1*c1+n2*c2)],[(n1*c0-c1)/(n1*c0+c1),(n2*c1-n1*c2)/(n2*c1+n1*c2)]];
  for(let i=0;i<LW;i++){const t=i/(LW-1)*TMAX,o=[0,0,0];
   for(const [l,c] of L){const cd=Math.cos(4*Math.PI*n1*t*c1/l);let R=0;for(const [a,b] of pol)R+=.5*(a*a+b*b+2*a*b*cd)/(1+a*a*b*b+2*a*b*cd);for(let k=0;k<3;k++)o[k]+=c[k]*R}
   const p=(j*LW+i)*4;for(let k=0;k<3;k++)out[p+k]=Math.max(0,o[k]/W[k]);out[p+3]=1}
 }
 return out;
}
