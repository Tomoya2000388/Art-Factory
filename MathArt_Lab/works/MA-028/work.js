// 体積の街：1辺1cmの立方体を積み上げた建物の街。まわりには、同じ体積で形のちがう建物を建てられる
export default ({THREE,space,TAU,PI,clamp,mix,easeOut,css,blend,random,mod})=>{
 const vol=p=>p.w*p.d*p.h;
 const factors=(V,m=12)=>{const o=[];for(let w=1;w<=m;w++)if(V%w===0)for(let d=1;d<=m;d++)if(V/w%d===0&&V/w/d<=30)o.push([w,d,V/w/d]);return o};
 // 直方体の表に見える立方体だけ（中にかくれた分は描かない）。i は下のだんから数えた番号
 const cubes=(w,d,h)=>{const o=[];for(let y=0;y<h;y++)for(let z=0;z<d;z++)for(let x=0;x<w;x++)if(!x||!y||!z||x===w-1||y===h-1||z===d-1)o.push([x,y,z,y*w*d+z*w+x]);return o};
 const side={tri:3,hex:6,cyl:40},NAME={box:'直方体',tri:'三角柱',hex:'六角柱',cyl:'円柱'};
 return {
 hint:'なぞると街が回ります。押すと1だん高くなります',colors:['#ff7ab8','#8a7bff','#3fb8ff','#46e8c8','#ffd98a'],glow:.75,still:9,
 params:[
  {k:'w',ja:'横',min:1,max:8,v:3,unit:'cm',main:true,nice:[2,6]},
  {k:'d',ja:'たて',min:1,max:8,v:4,unit:'cm',main:true,nice:[2,6],if:p=>p.shape==='box'||p.shape==='mix'},
  {k:'h',ja:'高さ',min:1,max:12,v:6,unit:'cm',main:true,nice:[3,12]},
  {k:'shape',ja:'建物の形',type:'pick',opts:[...Object.entries(NAME),['mix','いろいろ']],v:'box',main:true},
  {k:'city',ja:'まわりの街',type:'pick',opts:[['same','同じ体積'],['free','ばらばら'],['none','なし']],v:'same',main:true},
  {k:'size',ja:'街の広さ',min:1,max:3,v:2,main:true,fixed:true,if:p=>p.city!=='none'},
  {k:'split',ja:'だんをはなす',min:0,max:1,step:.05,v:0,learn:true,fixed:true},
  {k:'edge',ja:'まどの光',min:0,max:1,step:.05,v:.65,nice:[.4,1]},
  {k:'turn',ja:'回る速さ',min:-2,max:2,step:.1,v:.5,nice:[-1,1]},
 ],
 fix(p){if(p.shape!=='box'&&p.shape!=='mix')p.d=p.w;if(p.shape==='mix'&&p.city==='same')p.city='free'},
 presets:[
  {ja:'光のとう',p:{w:2,d:2,h:12,city:'free'},colors:['#ff4d3d','#ff8a3c','#ffc861','#ffe9b8','#ff5fa2']},
  {ja:'円柱の都市',p:{w:4,d:4,h:8,shape:'cyl',city:'free'},colors:['#2be0a8','#0fd4ff','#2b7bff','#5b5bff','#b6f5ff']},
  {ja:'六角のみなと',p:{w:4,d:4,h:4,shape:'hex',city:'free',size:3},colors:['#ffd773','#ffb347','#e08b3a','#fff1c9','#8fb7c9']},
  {ja:'かさねた板',p:{w:6,d:6,h:7,city:'none',split:.8},colors:['#ff8fd8','#b48cff','#7f8cff','#66e0ff','#ffffff']},
  {ja:'いろいろな形',p:{w:4,d:4,h:6,shape:'mix',city:'free',size:3},colors:['#b7f06a','#4be38a','#23c4a7','#5aa9ff','#f6e58d']}],
 create(a){let sp,ms={},texs={},T0=0,list=[],key='',bump=0,press=null;const MAX=a.small?2200:4200;
  const paint=round=>{const c=document.createElement('canvas');c.width=round?512:64;c.height=64;const x=c.getContext('2d');x.fillStyle='#2a2a2a';x.fillRect(0,0,c.width,64);const n=round?16:1,s=c.width/n;for(let i=0;i<n;i++){const G=x.createLinearGradient(0,0,0,64);G.addColorStop(0,'#5a5a5a');G.addColorStop(1,'#1c1c1c');x.fillStyle=G;x.fillRect(i*s+4,4,s-8,56);x.strokeStyle='#fff';x.lineWidth=round?2.5:5;x.strokeRect(i*s+1,1,s-2,62);x.strokeStyle='#777';x.lineWidth=1.5;x.strokeRect(i*s+16*(s/64),16,s-32*(s/64),32)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.anisotropy=4;return t};
  const cap=()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#333';x.fillRect(0,0,128,128);x.strokeStyle='#aaa';x.lineWidth=2;for(let i=1;i<5;i++){x.beginPath();x.arc(64,64,i*14,0,TAU);x.stroke()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
  const init=()=>{sp=space(a,{fov:36,distance:6.2,yaw:.65,pitch:.62,limit:1.4,min:2.5,max:13});texs={box:paint(false),cyl:paint(true),cap:cap()};for(const k of Object.keys(NAME)){const n=k==='box'?MAX:400,G=k==='box'?new THREE.BoxGeometry(.94,.94,.94):new THREE.CylinderGeometry(.5,.5,.94,side[k],1);const m=new THREE.InstancedMesh(G,new THREE.MeshBasicMaterial({map:k==='box'?texs.box:texs.cyl}),n);m.frustumCulled=false;m.setColorAt(0,new THREE.Color(1,1,1));ms[k]=m;sp.scene.add(m)}
   for(const k of['tri','hex','cyl']){ms[k].material.dispose();const s=new THREE.MeshBasicMaterial({map:texs.cyl}),c=new THREE.MeshBasicMaterial({map:texs.cap});ms[k].material=[s,c,c]}
   const v=[];for(let i=-12;i<=12;i++)v.push(i/2.4,0,-5,i/2.4,0,5,-5,0,i/2.4,5,0,i/2.4);const G=new THREE.BufferGeometry;G.setAttribute('position',new THREE.Float32BufferAttribute(v,3));const l=new THREE.LineSegments(G,new THREE.LineBasicMaterial({transparent:true,opacity:.22}));sp.scene.add(l);ms.grid=l};
  const build=()=>{const p=a.p,k=[p.w,p.d,p.h,p.shape,p.city,p.size,a.seed].join();if(k===key)return;key=k;const R=a.random('city'),V=vol(p),sq=p.shape!=='box'&&p.shape!=='mix',F0=factors(V,sq?8:6).filter(f=>f[2]<=16&&(!sq||f[0]===f[1])),F=F0.length?F0:[[p.w,p.d,p.h]],kinds=Object.keys(NAME),pick=i=>p.shape==='mix'?kinds[i%4]:p.shape;list=[{x:0,z:0,s:[p.w,sq?p.w:p.d,p.h],kind:pick(0),main:true}];
   if(p.city!=='none'){const n=p.size,sl=[];for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)if(i||j)sl.push([i,j,Math.hypot(i,j)]);sl.sort((x,y)=>x[2]-y[2]);let used=cubes(p.w,p.d,p.h).length;sl.forEach(([i,j],q)=>{let s=p.city==='same'?R.pick(F):[R.int(1,Math.max(2,p.w)),R.int(1,Math.max(2,p.d)),R.int(1,p.h+3)];const kind=pick(q+1);if(kind!=='box')s[1]=s[0];const c=kind==='box'?cubes(...s).length:s[2];if(used+c>MAX)return;used+=c;list.push({i,j,s,kind})});
    // 列・行ごとのはばを、入る建物に合わせて決める
    const W={},D={};for(const b of list){const i=b.i||0,j=b.j||0;W[i]=Math.max(W[i]||0,b.s[0]);D[j]=Math.max(D[j]||0,b.s[1])}const at=(M,i)=>{let x=0;for(let q=0;q<Math.abs(i);q++){const u=Math.sign(i)*q,v=Math.sign(i)*(q+1);x+=((M[u]||1)+(M[v]||1))/2+1.4}return x*Math.sign(i)};for(const b of list)if(!b.main){b.x=at(W,b.i);b.z=at(D,b.j)}}
   for(const b of list)b.c=b.kind==='box'?cubes(...b.s):Array.from({length:b.s[2]},(_,y)=>[0,y,0,y*b.s[0]*b.s[1]])};
  const scale=()=>1.9/Math.max(a.e.w*1.2,a.e.d*1.2,a.e.h*(1+a.p.split*.8),a.p.city==='none'?4:12);
  return {
  replay(){T0=a.t},down(x,y,i){sp?.down(x,y,i);press=[x,y]},move(x,y,i){sp?.move(x,y,i);if(press&&Math.hypot(x-press[0],y-press[1])>.05)press=null},up(x,y,i){sp?.up(i);if(press){a.set('h',a.p.h>=12?1:a.p.h+1);bump=1}press=null},wheel:d=>sp?.wheel(d),
  step(dt){if(!sp)return;const r=a.real||dt;sp.turn(dt*a.p.turn*.12);sp.step(r);bump*=Math.exp(-r*2)},
  draw(g,t){if(!sp)init();build();const S=scale(),H=a.p.h*(1+a.p.split*.8)*S;sp.view.target.set(0,H*.42,0);ms.grid.material.color.set(css(a.k(2)));const n={box:0,tri:0,hex:0,cyl:0},M=new THREE.Matrix4,C=new THREE.Color,el=t-T0,top=Math.max(...list.map(b=>b.s[2]),8);
   list.forEach((b,q)=>{const m=ms[b.kind],V=b.s[0]*b.s[1]*b.s[2],speed=V/4.5,start=b.main?.1:.5+Math.hypot(b.x,b.z)*.12,tall=1+(b.main?a.p.split*.8:0);for(const [x,y,z,i] of b.c){const f=clamp((el-start-i/speed)*1.6);if(f<=0||n[b.kind]>=m.instanceMatrix.count)continue;const drop=(1-easeOut(f))*5,Y=(y*tall+.5+drop)*S;if(b.kind==='box')M.makeScale(S,S,S).setPosition((b.x+x-(b.s[0]-1)/2)*S,Y,(b.z+z-(b.s[1]-1)/2)*S);else M.makeScale(S*b.s[0],S,S*b.s[1]).setPosition(b.x*S,Y,b.z*S);
     m.setMatrixAt(n[b.kind],M);const u=y/Math.max(1,top-1),wave=.5+.5*Math.sin(t*1.1-y*.75+(b.x+x)*.35+(b.z+z)*.3),lit=(b.main?1.15:.62)*(.35+a.e.edge*(.35+.75*wave*wave))+(b.main&&y===b.s[2]-1?bump*.8:0)+(1-f)*.6,c=blend(a.line(u),a.k(4),b.main?.12+.2*wave:0);C.setRGB(c[0]/255*lit,c[1]/255*lit,c[2]/255*lit,THREE.SRGBColorSpace);m.setColorAt(n[b.kind]++,C)}});
   for(const k in n){const m=ms[k];m.count=n[k];m.visible=n[k]>0;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}sp.render(g)},
  guide(g,label){if(!sp)return;const p=a.p,S=scale(),w=p.w*S/2,d=p.d*S/2,h=p.h*(1+p.split*.8)*S,near=Math.cos(sp.view.yaw)>=0?1:-1,ns=Math.sin(sp.view.yaw)>=0?1:-1,ln=(u,v,key,s)=>{const A=sp.at(...u),B=sp.at(...v);g.strokeStyle='#fff';g.lineWidth=2.5*a.g;g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke();const O=sp.at(0,key==='h'?h/2:0,0),X=(A[0]+B[0])/2,Y=(A[1]+B[1])/2,q=Math.hypot(X-O[0],Y-O[1])||1;label(key,X+(X-O[0])/q*.12,Y+(Y-O[1])/q*.09,`${s}\\,\\mathrm{cm}`,{size:.9})};ln([-w,0,d*near],[w,0,d*near],'w',p.w);if(p.shape==='box'||p.shape==='mix')ln([w*ns,0,-d],[w*ns,0,d],'d',p.d);ln([w*ns,0,-d*near],[w*ns,h,-d*near],'h',p.h)},
  dispose(){for(const k in texs)texs[k].dispose();for(const k in NAME)ms[k]?.dispose();sp?.dispose()}
 }},
 learn:{
  about:'まん中の明るい建物を見ましょう。小さな{立方体|りっぽうたい}1つは、1{辺|ぺん}が1cmです。',
  tex(p){const V=vol(p);if(p.shape==='tri'||p.shape==='hex'||p.shape==='cyl')return[{note:`この形は${NAME[p.shape]}です`},{note:'上と下の{面|めん}（{底面|ていめん}）は、{合同|ごうどう}で{平行|へいこう}です'},{note:p.shape==='cyl'?'横の{面|めん}（{側面|そくめん}）は、{曲面|きょくめん}です':`横の{面|めん}（{側面|そくめん}）は長方形で、ぜんぶで${side[p.shape]}つあります`},{note:'{体積|たいせき}の求め方は、6年生で学びます'}];
   return[{note:'1だん分の{立方体|りっぽうたい}の{数|かず}',tex:`${p.d}\\times ${p.w}=${p.d*p.w}\\ (\\text{こ})`},{note:`それが ${p.h}だん`,tex:`${p.d*p.w}\\times ${p.h}=${V}\\ (\\text{こ})`},{note:'{体積|たいせき}＝たて×横×高さ',tex:`${p.d}\\times ${p.w}\\times ${p.h}=${V}\\ (\\mathrm{cm^3})`}]},
  table(p){const V=vol(p),F=factors(V).filter(f=>f[1]<=f[0]&&f[0]<=f[2]).slice(0,8);return{head:['たて','横','高さ',`{体積|たいせき}`],rows:(F.length?F:[[p.w,p.d,p.h]]).map(f=>[f[1]+'cm',f[0]+'cm',f[2]+'cm',V+'cm³'])}},
  ask:['高さを2倍にすると、{体積|たいせき}は何倍になりますか。','{体積|たいせき}が24cm³の{直方体|ちょくほうたい}は、何通り作れますか。','{角柱|かくちゅう}と{円柱|えんちゅう}の、にているところとちがうところはどこですか。']
 },
 check(){let ok=true;for(let w=1;w<8;w++)for(let d=1;d<8;d++)for(let h=1;h<8;h++){const c=cubes(w,d,h),hid=Math.max(0,w-2)*Math.max(0,d-2)*Math.max(0,h-2);ok&&=c.length+hid===w*d*h}return[['見える数＋中にかくれた数＝体積',ok],['まわりの建物も同じ体積',factors(72).every(f=>f[0]*f[1]*f[2]===72)]]}
}};
