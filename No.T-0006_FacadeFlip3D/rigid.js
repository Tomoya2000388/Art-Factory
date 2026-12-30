// 剛体変換（回転 r：行優先3×3、移動 p）。座標はAfter Effectsと同じく x右・y下・z奥
export const ID={r:[1,0,0,0,1,0,0,0,1],p:[0,0,0]};
export const mul=(a,b)=>{
 const A=a.r,B=b.r,r=new Array(9);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)r[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];
 return {r,p:apply(a,b.p[0],b.p[1],b.p[2])};
};
export const apply=({r,p},x,y,z=0)=>[r[0]*x+r[1]*y+r[2]*z+p[0],r[3]*x+r[4]*y+r[5]*z+p[1],r[6]*x+r[7]*y+r[8]*z+p[2]];
export const inv=({r,p})=>{
 const q=[r[0],r[3],r[6],r[1],r[4],r[7],r[2],r[5],r[8]],v=apply({r:q,p:[0,0,0]},p[0],p[1],p[2]);
 return {r:q,p:[-v[0],-v[1],-v[2]]};
};
export const move=(x,y,z)=>({r:ID.r,p:[x,y,z]});
export const chain=(...m)=>m.reduce(mul);
// 軸は 'x' 'y' 'z' または単位ベクトル
export const spin=(axis,t)=>{
 const [x,y,z]=axis==='x'?[1,0,0]:axis==='y'?[0,1,0]:axis==='z'?[0,0,1]:axis,c=Math.cos(t),s=Math.sin(t),k=1-c;
 return {r:[c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k],p:[0,0,0]};
};
export const about=(c,axis,t)=>chain(move(c[0],c[1],c[2]),spin(axis,t),move(-c[0],-c[1],-c[2]));
// 列ベクトルから作る
export const basis=(ex,ey,ez,p)=>({r:[ex[0],ey[0],ez[0],ex[1],ey[1],ez[1],ex[2],ey[2],ez[2]],p});
// After Effectsの「方向」（度）。AEの回転は Rx・Ry・Rz の順に掛かる
export function aeOrientation({r}){
 const b=Math.asin(Math.max(-1,Math.min(1,r[2]))),deg=v=>v*180/Math.PI;let a,c;
 if(Math.cos(b)>.0005){c=-Math.atan2(r[1],r[0]);a=-Math.atan2(r[5],r[8])}else{a=Math.atan2(r[3],r[4])*(b>0?1:-1);c=0}
 return [deg(a),deg(b),deg(c)];
}
