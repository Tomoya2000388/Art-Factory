// 連立常微分方程式の一覧。fは dx/dt・dy/dt・dz/dt、pは係数a〜f、cとsは画面に収めるための中心と縮尺、dtは1回の刻み、vは色の基準にする速さ。
export const VARS=['x','y','z','t','a','b','c','d','e','f'];
export const SYSTEMS={
 lorenz:{label:'Lorenz',f:['a*(y-x)','x*(b-z)-y','x*y-c*z'],p:[10,28,2.667,0,0,0],c:[0,0,24.6],s:0.045,v:200,dt:.0035,seed:[1,1,20]},
 rossler:{label:'Rössler',f:['-y-z','x+a*y','b+z*(x-c)'],p:[.2,.2,5.7,0,0,0],c:[1,-1.4,9.6],s:0.082,v:15.3,dt:.02,seed:[4,0,1]},
 aizawa:{label:'Aizawa',f:['(z-b)*x-d*y','d*x+(z-b)*y','c+a*z-z^3/3-(x^2+y^2)*(1+e*z)+f*z*x^3'],p:[.95,.7,.6,3.5,.25,.1],c:[0,0,0.74],s:0.66,v:5.1,dt:.008,seed:[.1,0,0]},
 thomas:{label:'Thomas',f:['sin(y)-a*x','sin(z)-a*y','sin(x)-a*z'],p:[.19,0,0,0,0,0],c:[0,0,0],s:0.23,v:1.5,dt:.05,seed:[1.1,1.1,-.01]},
 halvorsen:{label:'Halvorsen',f:['-a*x-4*y-4*z-y^2','-a*y-4*z-4*x-z^2','-a*z-4*x-4*y-x^2'],p:[1.4,0,0,0,0,0],c:[-3.3,-3.3,-3.3],s:0.1,v:75,dt:.005,seed:[-1.5,-1.5,1]},
 dadras:{label:'Dadras',f:['y-a*x+b*y*z','c*y-x*z+z','d*x*y-e*z'],p:[3,2.7,1.7,2,9,0],c:[0.8,-0.9,0.3],s:0.1,v:35,dt:.008,seed:[1,1,0]},
 fourwing:{label:'四つ羽',f:['a*x+y*z','b*x+c*y-x*z','-z-x*y'],p:[.2,.01,-.4,0,0,0],c:[0,0,-0.1],s:0.42,v:1.1,dt:.03,seed:[1.3,-.18,.01]},
 chen:{label:'Chen',f:['a*(y-x)','(c-a)*x-x*z+c*y','x*y-b*z'],p:[35,3,28,0,0,0],c:[0.5,0.5,25.3],s:0.043,v:381,dt:.0018,seed:[-.1,.5,2]},
 custom:{label:'式を自分で書く',f:['a*(y-x)','x*(b-z)-y','x*y-c*z'],p:[10,28,2.667,0,0,0],c:[0,0,24.6],s:0.045,v:200,dt:.0035,seed:[1,1,20]}
};
