// 洋館の3Dモデル。mansion.js の寸法を、そのまま閉じた立体の組み合わせにする（切る・砕く・粒にする作品でも使えるように、穴のない立体だけで組む）
// 使い方： mansionModel(THREE) → THREE.Group（正面が+Z、地面がy=0、幅およそ14）
import {MANSION as M} from './mansion.js?v=20261231-10';
export function mansionModel(THREE,colors={}){
 const c={wall:'#b9a88c',trim:'#e3d8c2',glass:'#39465a',roof:'#5d6b74',...colors},mats=Object.fromEntries(Object.entries(c).map(([k,v])=>[k,new THREE.MeshStandardMaterial({color:new THREE.Color(v)})]));
 const G=new THREE.Group,U=255,X=x=>(x-1920)/U,Y=y=>(1030-y)/U,add=(g,m,z)=>{const o=new THREE.Mesh(g,mats[m]);o.position.z=z;G.add(o)};
 const shape=(pts,S=THREE.Shape)=>{const s=new S;pts.forEach(([x,y],i)=>i?s.lineTo(X(x),Y(y)):s.moveTo(X(x),Y(y)));s.closePath();return s};
 const solid=(s,z0,z1,m)=>add(new THREE.ExtrudeGeometry(s,{depth:z1-z0,bevelEnabled:false}),m,z0),box=(x0,x1,y0,y1,z0,z1,m='trim')=>{const g=new THREE.BoxGeometry((x1-x0)/U,(y1-y0)/U,z1-z0);g.translate((X(x0)+X(x1))/2,(Y(y0)+Y(y1))/2,(z0+z1)/2);add(g,m,0)};
 const edge=(q,g=0)=>{const l=q.x-g,r=q.x+q.w+g,b=Math.min(1030,q.y+q.h+g),p=[[l,b],[r,b]];if(q.arch){const cx=q.x+q.w/2,cy=q.y+q.w/2,R=q.w/2+g;for(let i=0;i<=14;i++){const t=Math.PI*i/14;p.push([cx+Math.cos(t)*R,cy-Math.sin(t)*R])}}else p.push([r,q.y-g],[l,q.y-g]);return p};
 const wingL=[[130,1030],[130,170],[1340,170],[1340,190],[1390,190],[1390,1030]],wingR=wingL.map(([x,y])=>[3840-x,y]).reverse(),center=[[1390,1030],[1390,140],[1920,34],[2450,140],[2450,1030]];
 // 奥の本体（窓の奥の面になる）と、窓の穴が開いた手前の壁
 for(const [o,test,z] of [[wingL,q=>q.x<1390,0],[wingR,q=>q.x>2450,0],[center,q=>q.x>1390&&q.x<2450,.24]]){
  solid(shape(o),-2.6,z-.26,'wall');const s=shape(o),list=M.windows.filter(test);for(const q of list)s.holes.push(shape(edge(q),THREE.Path));solid(s,z-.26,z,'wall');
  for(const q of list){solid(shape(edge(q)),z-.26,z-.2,'glass');const f=shape(edge(q,16));f.holes.push(shape(edge(q,3),THREE.Path));solid(f,z,z+.05,'trim');
   const N=q.n||2,ty=q.arch?q.y+q.w/2:q.y+q.h*.32;for(let i=1;i<N;i++){const x=q.x+q.w*i/N,top=q.arch?ty-Math.sqrt((q.w/2)**2-(x-q.x-q.w/2)**2):q.y;box(x-4,x+4,top,q.y+q.h,z-.2,z-.15)}box(q.x,q.x+q.w,ty-4,ty+4,z-.2,z-.155);
   if(q.y+q.h<1010)box(q.x-22,q.x+q.w+22,q.y+q.h+16,q.y+q.h+28,z,z+.11)}}
 for(const x of M.pil){box(x-19,x+19,226,1030,0,.08);for(const y of [226,486,776])box(x-24,x+24,y,y+14,0,.105)}
 for(const x of M.mid)box(x-13,x+13,214,1030,.24,.32);
 for(const s of [0,1]){const f=(a,b)=>s?[3840-b,3840-a]:[a,b];for(const y of [470,760])box(...f(122,1390),y,y+15,-2.65,.15);box(...f(118,1340),170,184,-2.7,.28);box(...f(122,1340),184,214,-2.65,.17);box(...f(1340,1390),188,204,-2.65,.14);box(...f(122,1390),1016,1030,-2.65,.13)}
 for(const y of M.midBands)box(1382,2458,y,y+16,-2.65,.40);
 // 破風の軒と屋根、三角の飾り枠、円飾り
 for(const s of [-1,1]){const x=530*s,p=[[1920+x*1.03,146],[1920+x*1.03,128],[1920,18],[1920,40]];solid(shape(s<0?p:[...p].reverse()),-2.7,.46,'roof')}
 {const p=M.pediment,cx=1920,cy=147,s=shape(p);s.holes.push(shape(p.map(([x,y])=>[cx+(x-cx)*.93,cy+(y-cy)*.74]),THREE.Path));solid(s,.24,.30,'trim')}
 {const [x,y,r]=M.medallion,ring=[];for(let i=0;i<28;i++)ring.push([x+Math.cos(i/14*Math.PI)*r,y+Math.sin(i/14*Math.PI)*r]);solid(shape(ring),.24,.34,'trim')}
 return G;
}
