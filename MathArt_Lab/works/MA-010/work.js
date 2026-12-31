// 箱の小さな劇場：6まいの長方形の紙が折り上がり、切りぬきから光がもれる箱になる
export default ({THREE,space,TAU,PI,clamp,mix,mod,css,blend,glow,noise,ease,hash})=>{
 const names=['下','まえ','うしろ','左','右','上'];
 // 面の大きさ [よこ, たて]：下・まえ・うしろ・左・右・上
 const size=(w,h,d)=>[[w,d],[w,h],[w,h],[d,h],[d,h],[w,d]];
 const cleanF=v=>Array.isArray(v)&&v.length===6&&v.every(n=>Number.isInteger(n)&&n>=0&&n<6)?[...v]:undefined;
 return {
 hint:'なぞると回り、紙をおすと色がかわります',colors:['#ff7a5c','#ffd166','#2ec4b6','#5a7bff','#ff6fb5','#a78bff'],glow:.45,still:4,
 params:[
  {k:'fold',ja:'おる',min:0,max:1,step:.01,v:.82,main:true,nice:[.55,1]},
  {k:'auto',ja:'ひとりでに 開いたり とじたり',type:'toggle',v:true,main:true},
  {k:'w',ja:'よこの長さ',min:2,max:8,v:5,unit:'こ分',main:true,nice:[3,7]},
  {k:'h',ja:'高さ',min:2,max:8,v:4,unit:'こ分',main:true,nice:[3,7]},
  {k:'d',ja:'おく行き',min:2,max:8,v:4,unit:'こ分',main:true,nice:[3,6]},
  {k:'cut',ja:'切りぬき',type:'pick',opts:[['dot','丸'],['dia','ひし形'],['bar','しま'],['flower','花'],['none','なし']],v:'flower',main:true},
  {k:'boxes',ja:'まわりの小さなはこ',min:0,max:12,v:7,unit:'こ',main:true,nice:[3,12]},
  {k:'light',ja:'中の光',min:0,max:1.5,step:.05,v:1},
  {k:'spin',ja:'ゆっくり回す',min:0,max:1,step:.05,v:.35},
  {k:'face',ja:'紙の色',type:'data',v:[3,0,1,2,4,5],clean:cleanF},
 ],
 presets:[
  {ja:'さいころの家',p:{w:4,h:4,d:4,cut:'dot',fold:1,auto:false,boxes:10},colors:['#ffffff','#ffb3c7','#8fd8ff','#c79bff','#ffe08a','#9af0c8']},
  {ja:'開いた色紙',p:{fold:.12,auto:false,cut:'dia',w:5,h:5,d:4,boxes:0},colors:['#ff5d5d','#ffb347','#ffe66b','#5be08a','#5aa9ff','#b06bff']},
  {ja:'細長い塔',p:{w:3,h:8,d:3,cut:'bar',boxes:9,fold:.95},colors:['#0fd4ff','#2b7bff','#5b5bff','#2be0a8','#b6f5ff','#8a6bff']},
  {ja:'夕やけのはこ',p:{w:7,h:3,d:5,cut:'flower',boxes:12,light:1.4},colors:['#ff4d3d','#ff8a3c','#ffc861','#ff5fa2','#7a5cff','#ffd9a0']}],
 create(a){const pill=(g,x,y,w,h=13)=>{g.fillStyle='rgba(0,0,0,.72)';g.beginPath();g.roundRect(x-w*a.g,y-h*a.g,2*w*a.g,2*h*a.g,h*a.g);g.fill()};let sp=null,main=null,minis=[],T=0,tap=null,key='',pop=Array(6).fill(0);const tex=new Map,ray=new THREE.Raycaster;
  // 切りぬきの絵。白い所が紙、すき間が光
  const paper=(cut,r,c)=>{const k=cut+r.toFixed(2)+c.join();if(tex.has(k))return tex.get(k);const cv=document.createElement('canvas'),H=256,W=Math.max(64,Math.min(512,Math.round(H*r)));cv.width=W;cv.height=H;const g=cv.getContext('2d'),G=g.createLinearGradient(0,0,W,H);G.addColorStop(0,css(blend(c,[255,255,255],.12)));G.addColorStop(1,css(blend(c,[0,0,30],.35)));g.fillStyle=G;g.fillRect(0,0,W,H);
   const hot=css(blend(c,[255,250,230],.7)),nx=Math.max(1,Math.round(W/64)),ny=4,sx=W/nx,sy=H/ny;g.fillStyle=hot;g.strokeStyle=css([0,0,0],.3);g.shadowColor=css(blend(c,[255,240,200],.7));g.shadowBlur=10;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=(i+.5)*sx,y=(j+.5)*sy,q=Math.min(sx,sy)*.34;g.beginPath();if(cut==='dot')g.arc(x,y,q*(.55+.4*((i+j)%2)),0,TAU);else if(cut==='dia'){g.moveTo(x,y-q*1.1);g.lineTo(x+q*.8,y);g.lineTo(x,y+q*1.1);g.lineTo(x-q*.8,y);g.closePath()}else if(cut==='bar'){if(j===0)for(const o of[-.25,.25])g.rect(x+o*sx-sx*.07,H*.08,sx*.14,H*.84)}else if(cut==='flower'){for(let m=0;m<6;m++){const u=m/6*TAU+(i+j)*.5;g.moveTo(x,y);g.ellipse(x+Math.cos(u)*q*.62,y+Math.sin(u)*q*.62,q*.46,q*.2,u,0,TAU)}}g.fill()}
   g.shadowBlur=0;g.strokeStyle=css(blend(c,[255,255,255],.75),.95);g.lineWidth=5;g.strokeRect(2.5,2.5,W-5,H-5);const x=new THREE.CanvasTexture(cv);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=4;if(tex.size>140){for(const v of tex.values())v.dispose();tex.clear()}tex.set(k,x);return x};
  const quad=new THREE.PlaneGeometry(1,1).translate(0,.5,0); // 下の辺を軸におる
  // 箱：下の紙のまわりに4まい、うしろの紙の先に上の紙がつながる
  const box=()=>{const root=new THREE.Group,F=[];const mk=()=>{const m=new THREE.Mesh(quad,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:false}));F.push(m);return m};const J=[];const base=mk();root.add(base);for(let i=1;i<5;i++){const j=new THREE.Group,h=new THREE.Group;j.add(h);h.add(mk());root.add(j);J.push([j,h])}const top=new THREE.Group;J[1][1].add(top);top.add(mk());return{root,F,J,top}};
  const pose=(b,w,h,d,f)=>{const S=size(w,h,d),[A,B,C,L,R,U]=b.F;A.rotation.x=-PI/2;A.position.set(0,0,d/2);A.scale.set(w,d,1);const q=f=>f*PI/2,side=clamp(f*1.35),lid=clamp((f-.35)/.65);[[b.J[0],0,[0,0,d/2]],[b.J[1],PI,[0,0,-d/2]],[b.J[2],-PI/2,[-w/2,0,0]],[b.J[3],PI/2,[w/2,0,0]]].forEach(([[j,hh],y,p])=>{j.position.set(...p);j.rotation.y=y;hh.rotation.x=PI/2-q(side)});[B,C,L,R].forEach((m,i)=>m.scale.set(S[i+1][0],S[i+1][1],1));b.top.position.y=h;b.top.rotation.x=-q(lid);U.scale.set(w,d,1)};
  const skin=(b,w,h,d,cols)=>{const S=size(w,h,d);b.F.forEach((m,i)=>{m.material.map=paper(a.p.cut,S[i][0]/S[i][1],cols[i]);m.material.needsUpdate=true})};
  const build=()=>{const p=a.p;if(!sp){sp=space(a,{fov:34,distance:6.1,yaw:.55,pitch:.42,min:3,max:9,limit:1.5});main=box();sp.scene.add(main.root)}const k=JSON.stringify([p.w,p.h,p.d,p.cut,p.face,p.boxes,a.k(0),a.k(1),a.k(2),a.k(3),a.k(4),a.k(5)]);if(k===key)return;key=k;skin(main,p.w,p.h,p.d,p.face.map(i=>a.k(i)));while(minis.length>p.boxes){const m=minis.pop();sp.scene.remove(m.root);m.F.forEach(x=>x.material.dispose())}const R=a.random('mini');for(let i=0;i<p.boxes;i++){let m=minis[i];if(!m){m=minis[i]=box();sp.scene.add(m.root)}m.dim=[R.int(2,5),R.int(2,6),R.int(2,5)];m.ph=R()*TAU;m.off=R();skin(m,...m.dim,[0,1,2,3,4,5].map(j=>a.k(j+i)))}};
  const foldNow=()=>a.p.auto?clamp(a.e.fold*(.72+.42*Math.sin(T*.55+1.2))):a.e.fold;
  return {
  facts:()=>({fold:foldNow()}),
  step(dt){T+=dt;sp?.step(a.real||dt);if(sp&&!tap)sp.turn(dt*.25*a.p.spin);pop=pop.map(v=>v*Math.exp(-dt*4))},
  down(x,y,id){tap={x,y,d:0};sp?.down(x,y,id)},move(x,y,id){if(tap){tap.d=Math.max(tap.d,Math.hypot(x-tap.x,y-tap.y))}sp?.move(x,y,id)},
  up(x,y,id){sp?.up(id);if(tap&&tap.d<.03&&sp){ray.setFromCamera(new THREE.Vector2(x/a.w,-y/a.h),sp.camera);const h=ray.intersectObjects(main.F)[0];if(h){const i=main.F.indexOf(h.object);pop[i]=1;a.set('face',a.p.face.map((c,j)=>j===i?(c+1)%6:c))}}tap=null},wheel:d=>sp?.wheel(d),
  draw(g,t){build();const p=a.p,z=1.9/Math.max(5.6,Math.hypot(p.w,p.h,p.d)),f=foldNow(),e=ease(f);main.root.scale.setScalar(z);main.root.position.set(0,-p.h*z*.42,0);pose(main,a.e.w,a.e.h,a.e.d,f);
   main.F.forEach((m,i)=>{const b=.2+.3*a.e.light+pop[i]*.6+.05*Math.sin(t*1.1+i);m.material.color.setScalar(b)});
   const n=p.boxes;minis.forEach((m,i)=>{const q=i/n*TAU+t*.07,r=2.05+.25*Math.sin(i*2.4),y=-.55+1.25*Math.sin(i*1.9+t*.13)*.55;m.root.position.set(Math.cos(q)*r,y,Math.sin(q)*r);m.root.rotation.set(.2*Math.sin(t*.3+m.ph),t*.3+m.ph,.2*Math.cos(t*.25+m.ph));m.root.scale.setScalar(.072);pose(m,...m.dim,clamp(.62+.55*Math.sin(t*.6+m.ph)));m.F.forEach(x=>x.material.color.setScalar(.16+.26*a.e.light))});
   sp.place();sp.camera.updateMatrixWorld();g.globalCompositeOperation='lighter';const c=sp.at(0,0,0),w=glow(blend(a.k(p.face[0]),[255,235,200],.4));w(g,c[0],c[1],1.5,.3*a.e.light);
   // 光のすじ：箱の中から広がる
   g.save();g.translate(c[0],c[1]);for(let i=0;i<54;i++){const q=i/54*TAU+t*.04,l=.75+.65*(.5+.5*noise(i*.9,t*.25)),G=g.createLinearGradient(0,0,Math.cos(q)*l,Math.sin(q)*l);G.addColorStop(.2,css(a.k(i),.26*a.e.light));G.addColorStop(1,css(a.k(i),0));g.strokeStyle=G;g.lineWidth=a.l*(1+2*(i%3===0));g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(q)*l,Math.sin(q)*l);g.stroke()}g.restore();
   g.globalCompositeOperation='source-over';sp.render(g);g.globalCompositeOperation='lighter';w(g,c[0],c[1],.8,.3*a.e.light*(1-.5*e))},
  guide(g,label){if(!main)return;main.F.forEach((m,i)=>{const v=new THREE.Vector3(0,.5,0).applyMatrix4(m.matrixWorld),q=sp.at(v.x,v.y,v.z);if(foldNow()<.75||sp.camera.position.clone().sub(v).dot(v.clone().sub(new THREE.Vector3(0,0,0)))>0)pill(g,q[0],q[1],names[i].length*8+6),label('f'+i,q[0],q[1],`\\text{${names[i]}}`,{size:1.1})})},
  dispose(){sp?.dispose();quad.dispose();for(const v of tex.values())v.dispose()}
 }},
 learn:{
  about:'{箱|はこ}の{面|めん}は6つ。むかい合う{面|めん}は、同じ形で同じ大きさです。',
  tex(p){const {w,h,d}=p,sq=[[w,d],[w,h],[d,h]].filter(q=>q[0]===q[1]).length*2;return[{note:'同じ形の{面|めん}が 2つずつ、3組',tex:'2+2+2=6'},{note:sq===6?'6つの{面|めん}が、ぜんぶ正方形です（さいころの形）':sq?`正方形の{面|めん}が${sq}つ、長方形の{面|めん}が${6-sq}つ`:'6つの{面|めん}が、ぜんぶ長方形です'}]},
  table:p=>{const S=size(p.w,p.h,p.d);return{head:['{面|めん}','よこ','たて','形','数'],rows:[['上と下',0],['まえとうしろ',1],['左と右',3]].map(([n,i])=>[n,S[i][0],S[i][1],S[i][0]===S[i][1]?'正方形':'長方形',2])}},
  ask:['「おる」を0にして、{面|めん}がいくつあるか数えましょう。','ぜんぶの{面|めん}が正方形になる長さをさがしましょう。','「上」とむかい合っている{面|めん}は どれですか。'],
  more:p=>[{note:'{辺|へん}と{頂点|ちょうてん}の数（{箱|はこ}の形なら、いつも同じ）',tex:'\\text{辺}\\ 12\\quad\\text{頂点}\\ 8'},{note:'ひらいた形を{展開図|てんかいず}といいます。4年生で学びます。'}]
 },
 check(){const S=size(5,4,3),n=q=>q.join();return[['面は6つ',S.length===6],['向かい合う面は同じ形',n(S[0])===n(S[5])&&n(S[1])===n(S[2])&&n(S[3])===n(S[4])],['折ると上の紙のおく行きが下と同じ',S[5][1]===S[0][1]]]}
}};
