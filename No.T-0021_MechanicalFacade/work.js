import {runWork,R,C,f,THREE,TAU,EASE,clamp,lerp} from './base/kit.js?v=20261231-14';
import {SPOKES,merge,cyl,box,gearGeometry,meshed,scratches,plate,pipe,belt,dial} from './parts.js?v=20261231-14';
const V3=THREE.Vector3,M4=THREE.Matrix4,Q4=THREE.Quaternion,Z=new V3(0,0,1);
// 金属の組み合わせ［主な歯車、差し色、軸や枠、背面の鉄板、粗さ］
const METALS={brass:['真鍮と銅',['#E0AC48','#C06A35','#8C6A3A','#D9C08A'],'#4A4038','#2B2420',.32],iron:['黒鉄',['#7C828C','#5C6068','#A8763E','#8F959E'],'#33363C','#1C1E22',.42],gold:['金と銀',['#FFC85A','#E9EDF2','#F0B040','#C9D0DA'],'#7A6A4A','#241E14',.2],copper:['銅と緑青',['#D07A48','#5FA08C','#B8653A','#7FB8A4'],'#4A3A30','#1E2422',.45],white:['白いSF',['#EEF2F6','#C6D0DC','#FFFFFF','#8FA0B4'],'#2A3442','#141A24',.28],black:['黒い機械',['#24262C','#3A3E46','#1A1C20','#50555E'],'#6A6F78','#0A0B0D',.22]};
const COVER={none:'壁なし（機械だけ）',window:'窓の奥に見せる',door:'壁が開いて見える'},DOORS={swing:'両開き',slide:'上下に引き込む',quarter:'四隅へ引き込む',flip:'回転する',louver:'羽板が回る'};
const T=(name,note,look,thumb=.5)=>({name,note,look,thumb});
const types={
 steam:T('蒸気機関','歯車とピストン、配管がそろったスチームパンクです。',{piston:1,pipes:7,belts:2,gauges:4,steam:.7,cover:'none'}),
 gears:T('歯車の壁','大小の歯車が、壁一面でかみ合います。',{fill:1,layers:3}),
 doors:T('開くからくり','壁が区画ごとに開き、中の機械が動いているのが見えます。',{cover:'door',door:'swing',pipes:4,belts:1,gauges:2,steam:.4,dur:12},.45),
 windows:T('窓の奥の機械','窓だけが開口になり、奥で歯車が回ります。',{cover:'window',fill:1,layers:3,module:.8,lamp:1.6},.4),
 clock:T('大時計','中央の大時計が、早回しで時を刻みます。',{clock:1,fill:.9,layers:3,metal:'gold'}),
 engine:T('ピストン機関','ずらりと並ぶピストンが、順に上下します。',{piston:1,fill:.25,pipes:5,steam:.6,gauges:3,metal:'iron',turns:4}),
 belts:T('ベルトと滑車','歯付きのベルトが、離れた歯車どうしをつなぎます。',{belts:7,fill:.6,layers:2,metal:'copper'}),
 pipes:T('配管と圧力計','折れ曲がる配管、揺れる針、噴き出す蒸気です。',{pipes:16,fill:.25,layers:1,gauges:9,steam:1,metal:'copper'}),
 blocks:T('押し出す壁','背後のシャフトが壁のブロックを押し、波のように出入りします。',{cover:'push',fill:.8,layers:2,push:1.5,persp:.9,order:'ltr'},.3),
 future:T('SFの機構','白い機械が、光の輪とともに静かに回ります。',{metal:'white',ring:1,fill:.9,layers:3,cover:'door',door:'quarter',colors:['#8FF6FF','#1F8BFF'],lamp:1.4,dur:12},.45)
};
const covers={...COVER,push:'壁を押し出す'};
runWork({no:'T-0021',rates:{turns:'rate',clockTurn:'rate'},slug:'MechanicalFacade',title:'Mechanical Facade 機械仕掛けの建物',types,defaults:{persp:.6,eyeY:.05,env:1,light:1.1,lightX:-.55,lightY:.75,amb:.15,winGlow:.7,glow:.8},colors:['#FFC070','#FF7A2A'],colorLabel:'灯りの色',
 timeNote:'回転の量をそろえてあるため、最後のコマは最初のコマにつながります。',
 sections:[
  {title:'壁の見せ方',items:[
   C('cover','壁',covers,'none',{cols:2}),C('door','開き方',DOORS,'swing',{when:s=>s.cover==='door',rnd:true}),
   C('order','開く順番',{center:'中央から',ltr:'左から',up:'下から',random:'ばらばら',all:'一斉に'},'center',{when:s=>s.cover==='door'||s.cover==='push',rnd:true}),
   R('hold','開いている時間',.1,.8,.01,.4,f.pct,{live:true,when:s=>s.cover==='door'}),R('push','押し出す量',.1,2,.02,.8,f.pct,{live:true,when:s=>s.cover==='push'})]},
  {title:'歯車',items:[
   C('metal','金属の種類',Object.fromEntries(Object.entries(METALS).map(([k,v])=>[k,v[0]])),'brass',{cols:3,rnd:true}),
   R('fill','歯車の量',0,1,.05,.8,f.off(f.pct)),R('module','歯車の大きさ',.5,1.8,.05,1,f.pct,{rnd:[.7,1.3]}),R('layers','重なり',1,3,1,2,v=>v+' 層'),
   R('turns','回る速さ',1,12,1,2,v=>v+'（歯 '+v*36+' 枚ぶん）',{live:true,rnd:[1,4]}),C('rev','回る向き',{0:'標準',1:'逆'},0,{num:true,cols:2,live:true}),C('tick','動き方',{even:'なめらか',step:'カチカチと刻む'},'even',{cols:2,live:true}),
   R('ring','光の輪',0,2,.05,0,f.off(f.pct),{live:true})]},
  {title:'加える部品',items:[
   R('piston','ピストン',0,1,1,0,f.off(()=>'あり')),R('clock','大時計',0,1,1,0,f.off(()=>'あり')),R('clockTurn','時計の早回し',0,6,1,1,f.off(v=>'短針 '+v+' 周','止める'),{live:true,when:s=>s.clock>0}),
   R('belts','ベルト',0,10,1,0,f.off(v=>v+' 本'),{rnd:[0,4]}),R('pipes','配管',0,24,1,3,f.off(v=>v+' 本'),{rnd:[0,12]}),R('gauges','圧力計',0,12,1,0,f.off(v=>v+' 個'),{rnd:[0,6]}),R('steam','蒸気',0,2,.05,0,f.off(f.pct),{live:true,rnd:[0,1]})]},
  {title:'機械の中の灯り',items:[R('lamp','灯りの強さ',0,3,.05,1,f.off(f.pct),{live:true}),R('flick','灯りのゆらぎ',0,1,.02,.3,f.off(f.pct),{live:true})]}
 ],
 build(c,s){
  const {wall,scene}=c,r=c.rand,H=wall.h,m=H*.0175*s.module,th=H*.045,[,metals,dark,backC,rough]=METALS[s.metal],scr=scratches(r),covered=s.cover!=='none',G=new THREE.Group;scene.add(G);G.position.z=covered?-H*.09:H*.09;
  const metal=(color,o={})=>new THREE.MeshStandardMaterial({color,metalness:s.metal==='white'?.55:1,roughness:rough*1.6,roughnessMap:scr,bumpMap:scr,bumpScale:.6,...o}),add=(g,mt,z=0,parent=G)=>{const o=new THREE.Mesh(g,mt);o.castShadow=o.receiveShadow=true;o.position.z=z;parent.add(o);return o},main=metal('#ffffff'),frame=metal(dark),spin=[];
  const LZ=[-H*.1,-H*.185,-H*.27],PZ=-H*.4;
  const back=add(new THREE.PlaneGeometry(c.w*1.5,15),new THREE.MeshStandardMaterial({map:plate(c.w*1.5,15,backC),roughness:.75,metalness:.35}),PZ);back.castShadow=false;
  // ---------- 歯車の配置 ----------
  const gears=[],R0=n=>m*n/2,out=n=>R0(n)+m,x0=wall.x0-m*3,x1=wall.x1+m*3,y0=wall.y0-m*3,y1=wall.y1+m*3,keep=[];
  const free=(x,y,q,L,skip)=>x>x0&&x<x1&&y>y0&&y<y1&&!gears.some(g=>g.L===L&&g!==skip&&Math.hypot(g.x-x,g.y-y)<out(g.n)+q+m*.35)&&!keep.some(k=>(k.L===L||k.L<0)&&Math.hypot(k.x-x,k.y-y)<k.r+q);
  const push=g=>{gears.push(g);return g};
  const phase=(g,phi)=>{let a;if(!g.parent)a=phi+(g.off||0);else if(g.link==='shaft'||g.link==='belt')a=phase(g.parent,phi)+(g.off||0);else a=meshed(phase(g.parent,phi),g.parent.n,g.n,g.th);return a};
  if(s.clock)keep.push({x:wall.cx,y:wall.cy,r:H*.4,L:0});
  // ピストンの列。となり合う円板どうしが歯でかみ合う
  const pistons=[];if(s.piston){const n=18,q=R0(n),d=q*2,k=Math.max(2,Math.floor((wall.w-m*4)/d)),bx=wall.cx-(k-1)*d/2,by=wall.y0+q*1.25+m;let prev=null;for(let i=0;i<k;i++){const g=push({n,x:bx+i*d,y:by,L:0,parent:prev,th:0,c:i%2});pistons.push({g});prev=g;keep.push({x:g.x,y:by+q*2.4,r:q*.95,L:0},{x:g.x,y:by+q*3.7,r:q*.95,L:0})}}
  const sizes=[12,18,24,24,36,48];if(!gears.length)push({n:[24,36,18][Math.floor(r()*3)],x:s.clock?wall.cx+H*.4+m*12:wall.cx+(r()-.5)*H,y:wall.cy+(r()-.5)*H*.3,L:0,parent:null,c:0});
  if(s.clock)push({n:48,x:wall.cx,y:wall.cy,L:1,parent:gears[0],link:'shaft',c:0,off:0});
  const belts=[];
  const tries=Math.round((c.thumb?1400:3200)*s.fill+60),cap=Math.round(240*s.fill);
  for(let i=0;i<tries&&gears.length<cap+pistons.length+2;i++){
   const p=gears[Math.floor(r()*gears.length)];
   if(s.layers>1&&r()<.16&&p.L<s.layers-1&&!gears.some(g=>g.link==='shaft'&&g.parent===p)){const n=[p.n*2,p.n*3,p.n][Math.floor(r()*3)];if(SPOKES[n]&&free(p.x,p.y,out(n),p.L+1)){push({n,x:p.x,y:p.y,L:p.L+1,parent:p,link:'shaft',c:Math.floor(r()*4)});continue}}
   if(belts.length<s.belts&&r()<.2&&p.L===0&&!belts.some(b=>b.a===p||b.b===p)&&p.n<=24&&!pistons.some(q=>q.g===p)){const pitch=Math.PI*m,k=Math.round((H*(.55+r()*.8))/(pitch/2)),d=k*pitch/2,a=(Math.floor(r()*8)/8+.03)*TAU,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;if(free(x,y,out(p.n),0)){const g=push({n:p.n,x,y,L:0,parent:p,link:'belt',c:p.c});belts.push({a:p,b:g,d,ang:a,n:Math.min(p.n,12)});continue}}
   const n=sizes[Math.floor(r()*sizes.length)],a=r()*TAU,d=R0(p.n)+R0(n),x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;if(free(x,y,out(n),p.L,p))push({n,x,y,L:p.L,parent:p,th:a,c:Math.floor(r()*4)});
  }
  const byN=new Map;for(const g of gears){if(!byN.has(g.n))byN.set(g.n,[]);byN.get(g.n).push(g)}
  for(const [n,list] of byN){const o=new THREE.InstancedMesh(gearGeometry(n,m,th),main,list.length),col=new THREE.Color;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;list.forEach((g,i)=>{g.mesh=o;g.i=i;col.set(metals[(g.c+g.L)%metals.length]).multiplyScalar(1-g.L*.12);o.setColorAt(i,col)});G.add(o)}
  // 軸。裏の鉄板まで通す
  {const o=new THREE.InstancedMesh(cyl(m*.95,1,20,0,0,-.5),frame,gears.length),t=new M4;gears.forEach((g,i)=>o.setMatrixAt(i,t.makeScale(1,1,Math.max(.1,LZ[g.L]-PZ)).setPosition(g.x,g.y,LZ[g.L])));o.castShadow=true;o.frustumCulled=false;G.add(o)}
  // 光の輪
  const ringG=[],ringM=new THREE.MeshBasicMaterial;for(const g of gears)if(g.n>=24&&g.L<2)ringG.push(new THREE.TorusGeometry(R0(g.n)*.72,m*.16,8,72).translate(g.x,g.y,LZ[g.L]+th*.62));const rings=ringG.length?add(merge(ringG),ringM):null;if(rings)rings.castShadow=false;
  // ---------- ピストン ----------
  const rod=metal(metals[3]),cylM=metal(metals[1]);
  for(const p of pistons){const q=R0(18);p.a=q*.56;p.l=q*1.95;p.z=LZ[0]+th*.9;const top=p.g.y+p.a+p.l;
   p.rod=add(merge([box(q*.2,p.l,th*.34,0,p.l/2),cyl(q*.23,th*.5,24),cyl(q*.17,th*.5,24,0,p.l),cyl(q*.09,th*.8,6),cyl(q*.08,th*.8,6,0,p.l)]),rod,p.z);
   p.head=add(merge([new THREE.CylinderGeometry(q*.42,q*.42,q*.62,40).translate(0,q*.16,0),new THREE.CylinderGeometry(q*.445,q*.445,q*.07,40).translate(0,q*.36,0),new THREE.CylinderGeometry(q*.445,q*.445,q*.07,40).translate(0,q*.22,0)]),metal(metals[0]),p.z);
   const yb=top-p.a*2-q*.2,yt=top+q*.62;add(merge([box(q*.16,yt-yb,q*.7,-q*.56,(yt+yb)/2),box(q*.16,yt-yb,q*.7,q*.56,(yt+yb)/2),box(q*1.34,q*.2,q*.84,0,yt+q*.08),...[...Array(5)].flatMap((_,i)=>[box(q*.3,q*.05,q*.78,-q*.62,yb+(yt-yb)*(i+.7)/5.4),box(q*.3,q*.05,q*.78,q*.62,yb+(yt-yb)*(i+.7)/5.4)]),new THREE.CylinderGeometry(q*.17,q*.17,q*.5,20).translate(0,yt+q*.4,0)]),cylM,p.z).position.x=p.g.x;
   p.fire=add(new THREE.PlaneGeometry(q*.95,q*.5),new THREE.MeshBasicMaterial,p.z-q*.3);p.fire.position.set(p.g.x,yt-q*.22,p.z-q*.3);p.fire.castShadow=false;p.pin=add(cyl(q*.12,th*1.2,20),frame,LZ[0]+th*.5)}
  // ---------- ベルト ----------
  for(const b of belts){const g=belt(b.d,b.ang,R0(b.n)*1.0,th*.95,m*.34),L=g.userData.length,k=Math.round(L/(Math.PI*m)),cv=document.createElement('canvas');cv.width=64;cv.height=4;const x=cv.getContext('2d');x.fillStyle='#3a2a1e';x.fillRect(0,0,64,4);x.fillStyle='#a8784a';x.fillRect(0,0,38,4);x.fillStyle='#e0b27a';x.fillRect(0,0,6,4);b.tex=new THREE.CanvasTexture(cv);b.tex.colorSpace=THREE.SRGBColorSpace;b.tex.wrapS=b.tex.wrapT=THREE.RepeatWrapping;b.tex.repeat.set(k/L,1);const o=add(g,new THREE.MeshStandardMaterial({map:b.tex,roughness:.8}),LZ[0]+th*1.6);o.position.x=b.a.x;o.position.y=b.a.y;b.pul=[b.a,b.b].map(q=>{const p=add(merge([new THREE.TorusGeometry(R0(b.n)-m*.7,m*.6,10,48),cyl(R0(b.n)*.3,th*1.5,30),...[0,1,2].map(i=>box(R0(b.n)*1.8,m*.8,th*.5).rotateZ(i*Math.PI/3)),new THREE.TorusGeometry(R0(b.n)-m*.2,m*.22,8,48).translate(0,0,th*.5),]),rod,LZ[0]+th*1.6);p.material=rod;p.position.x=q.x;p.position.y=q.y;p.userData.g=q;return p})}
  // ---------- 配管 ----------
  const vents=[],pm=[metal(metals[1]),metal(metals[3]),frame];for(let i=0;i<s.pipes;i++){const q=H*(.012+.02*r()**2),z=(i%4===0?LZ[0]+th*1.1:PZ+q*2.2+(i%3)*H*.03),up=r()<.5,P=[];let x=wall.x0+(i+.2+r()*.6)/s.pipes*wall.w,y=up?wall.y0-1:wall.y1+1,d=up?1:-1;P.push([x,y,z]);const n=2+Math.floor(r()*2);for(let k=0;k<n;k++){y+=d*H*(.18+r()*.22);P.push([x,y,z]);x+=(r()<.5?-1:1)*H*(.15+r()*.5);P.push([x,y,z])}P.push([x,d>0?wall.y1+1:wall.y0-1,z]);add(pipe(P,q),pm[i%3]);const v=P[1+2*Math.floor(r()*n)];vents.push([v[0],v[1],z+q])}
  for(const p of pistons)vents.push([p.g.x,p.g.y+p.a+p.l+R0(18)*1.2,p.z]);if(!vents.length)for(let i=0;i<8;i++)vents.push([wall.x0+r()*wall.w,wall.y0+r()*H*.5,LZ[1]]);
  // ---------- 圧力計 ----------
  const gt=s.gauges?dial('gauge'):null,gauges=[];for(let i=0;i<s.gauges;i++){const q=H*(.05+.035*r()),x=wall.x0+(i+.5)/s.gauges*wall.w+(r()-.5)*H*.25,y=wall.cy+(r()-.5)*H*.62,z=LZ[0]+th*2.6,o=new THREE.Group;o.position.set(x,y,z);G.add(o);add(merge([new THREE.TorusGeometry(q,q*.13,12,48),cyl(q,q*.3,40,0,0,-q*.2),cyl(q*.12,z-PZ,12,0,0,-(z-PZ)/2)]),pm[i%2],0,o);add(new THREE.CircleGeometry(q,48),new THREE.MeshStandardMaterial({map:gt,roughness:.6,emissiveMap:gt,emissive:'#ffffff',emissiveIntensity:.25}),q*.02,o).castShadow=false;const hand=add(merge([box(q*.07,q*.86,q*.04,0,q*.32),cyl(q*.12,q*.08,20)]),new THREE.MeshStandardMaterial({color:'#14100c',roughness:.5}),q*.08,o);gauges.push({hand,a:r(),k:1+Math.floor(r()*3)})}
  // ---------- 大時計 ----------
  let clock=null;if(s.clock){const q=H*.42,o=new THREE.Group,z=LZ[0]+th*1.7;o.position.set(wall.cx,wall.cy,z);G.add(o);const gold=metal(metals[0]),glass=new THREE.MeshBasicMaterial({transparent:true,opacity:.16,depthWrite:false}),num=dial('clock',{ink:'#fff'});add(merge([new THREE.TorusGeometry(q,q*.045,16,128),new THREE.TorusGeometry(q*.72,q*.018,12,128),new THREE.TorusGeometry(q*1.055,q*.02,12,128),...[...Array(12)].map((_,i)=>cyl(q*.028,q*.1,16,Math.cos(i*TAU/12)*q*1.03,Math.sin(i*TAU/12)*q*1.03))]),gold,0,o);const face=add(new THREE.RingGeometry(q*.72,q*.985,128),new THREE.MeshStandardMaterial({color:'#1a1410',roughness:.4,metalness:.4}),-q*.02,o);const nm=add(new THREE.PlaneGeometry(q*1.94,q*1.94),new THREE.MeshBasicMaterial({map:num,transparent:true,depthWrite:false}),q*.015,o);nm.castShadow=false;add(new THREE.CircleGeometry(q*.72,96),glass,-q*.01,o).castShadow=false;
   const hand=(l,w)=>{const h=new THREE.Shape([[0,-l*.2],[w*.5,-l*.18],[w*.35,0],[w*.5,l*.55],[w*1.4,l*.68],[0,l],[-w*1.4,l*.68],[-w*.5,l*.55],[-w*.35,0],[-w*.5,-l*.18]].map(p=>new THREE.Vector2(...p)));return new THREE.ExtrudeGeometry(h,{depth:q*.03,bevelThickness:q*.006,bevelSize:q*.006,bevelSegments:1})};clock={num:nm.material,glass,h:add(hand(q*.52,q*.05),gold,q*.07,o),m:add(hand(q*.85,q*.035),gold,q*.13,o)};add(cyl(q*.06,q*.22,32,0,0,q*.12),gold,0,o)}
  // ---------- 灯り ----------
  const lamps=[];for(let i=0;i<4;i++){const l=new THREE.PointLight(0xffffff,1,H*2.2,1);l.position.set(wall.x0+(i+.5)/4*wall.w,wall.cy+(i%2?-1:1)*H*.2,-H*.0);G.add(l);lamps.push({l,k:r()})}
  // ---------- 蒸気 ----------
  const NP=vents.length*16,sg=new THREE.InstancedBufferGeometry;sg.index=new THREE.PlaneGeometry(1,1).index;sg.setAttribute('position',new THREE.PlaneGeometry(1,1).attributes.position);sg.setAttribute('uv',new THREE.PlaneGeometry(1,1).attributes.uv);const so=new Float32Array(NP*3),sr=new Float32Array(NP*4);for(let i=0;i<NP;i++){const v=vents[i%vents.length];so.set(v,i*3);sr.set([r(),r(),r(),(i%vents.length)/vents.length],i*4)}sg.setAttribute('aO',new THREE.InstancedBufferAttribute(so,3));sg.setAttribute('aR',new THREE.InstancedBufferAttribute(sr,4));sg.instanceCount=NP;
  const steamM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},k:{value:1},H:{value:H},c:{value:new THREE.Color},cyc:{value:4}},vertexShader:'attribute vec3 aO;attribute vec4 aR;varying vec2 u;varying float a,s;uniform float t,H,cyc;void main(){u=uv*2.-1.;float ph=t*cyc+aR.w*3.;float f=fract(ph+aR.x*.45);s=aR.y*50.;a=smoothstep(0.,.08,f)*pow(1.-f,1.6);vec3 p=aO+vec3((aR.y-.5)*f*H*.2,f*H*(.18+.22*aR.z),f*H*.06);float q=H*(.03+.16*f)*(.7+aR.z*.6);vec4 v=viewMatrix*modelMatrix*vec4(p,1.);v.xy+=position.xy*q;gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec2 u;varying float a,s;uniform vec3 c;uniform float k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float r=length(u),d=n(u*2.2+s)*.65+n(u*5.+s)*.35,q=smoothstep(1.,.15,r+(d-.5)*.9)*a*k*.42;if(q<.004)discard;gl_FragColor=vec4(c*q,q);}',blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});const steam=new THREE.Mesh(sg,steamM);steam.frustumCulled=false;steam.renderOrder=5;G.add(steam);
  // ---------- 壁 ----------
  const doors=[],inner=new THREE.MeshStandardMaterial({map:plate(H*1.2,H*.8,dark),roughness:.55,metalness:.5}),edge=metal(dark),wm=c.wallMaterial(),D=H*.03,hole=(rects,depth=D*2)=>{const sh=new THREE.Shape([[-c.w/2,-5],[c.w/2,-5],[c.w/2,5],[-c.w/2,5]].map(p=>new THREE.Vector2(...p)));for(const q of rects)sh.holes.push(new THREE.Path([[q.x0,q.y0],[q.x0,q.y1],[q.x1,q.y1],[q.x1,q.y0]].map(p=>new THREE.Vector2(...p))));add(c.uv(new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false}).translate(0,0,-depth)),wm,0,scene)},shrink=(q,k)=>({x0:q.x0+k,x1:q.x1-k,y0:q.y0+k,y1:q.y1-k,w:q.w-k*2,h:q.h-k*2,cx:q.cx,cy:q.cy});
  const order=(x,y)=>({ltr:(x-wall.x0)/wall.w,center:Math.abs(x-wall.cx)/wall.w*2,up:(y-wall.y0)/H,random:r(),all:0}[s.order]);
  if(s.cover==='window'){const W=(c.windows.length?c.windows:c.bays.map(b=>shrink(b,Math.min(b.w,b.h)*.2)));hole(W);const t=H*.018,L=[];for(const q of W)for(const [a,b,w,h] of [[q.cx,q.y0,q.w+t*2,t],[q.cx,q.y1,q.w+t*2,t],[q.x0,q.cy,t,q.h],[q.x1,q.cy,t,q.h]])L.push(box(w,h,D*2,a,b,D*.3));add(merge(L),edge,0,scene)}
  if(s.cover==='door'){const B=c.bays.map(b=>shrink(b,Math.min(b.w,b.h)*.045));hole(B);const t=H*.014,L=[];for(const q of B)for(const [a,b,w,h] of [[q.cx,q.y0,q.w+t,t],[q.cx,q.y1,q.w+t,t],[q.x0,q.cy,t,q.h],[q.x1,q.cy,t,q.h]])L.push(box(w,h,D*1.4,a,b,-D*.4));add(merge(L),edge,0,scene);
   for(const q of B){const l=order(q.cx,q.cy),piece=(a0,b0,a1,b1,px,py,kind,sg=1)=>{const g=c.uv(new THREE.BoxGeometry(a1-a0-.02,b1-b0-.02,D).translate((a0+a1)/2,(b0+b1)/2,-D/2)).translate(-px,-py,0),o=add(g,[edge,edge,edge,edge,wm,inner],0,scene);o.position.set(px,py,-.01);doors.push({o,px,py,l,kind,sg,w:a1-a0,h:b1-b0})};
    if(s.door==='swing'){piece(q.x0,q.y0,q.cx,q.y1,q.x0,q.cy,'swing',-1);piece(q.cx,q.y0,q.x1,q.y1,q.x1,q.cy,'swing',1)}
    if(s.door==='slide'){piece(q.x0,q.y0,q.x1,q.cy,q.cx,q.cy,'sy',-1);piece(q.x0,q.cy,q.x1,q.y1,q.cx,q.cy,'sy',1)}
    if(s.door==='quarter')for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])piece(a?q.cx:q.x0,b?q.cy:q.y0,a?q.x1:q.cx,b?q.y1:q.cy,q.cx,q.cy,'quarter',[a?1:-1,b?1:-1]);
    if(s.door==='flip')piece(q.x0,q.y0,q.x1,q.y1,q.cx,q.cy,'flip',1);
    if(s.door==='louver'){const n=Math.max(3,Math.round(q.w/(H*.09)));for(let i=0;i<n;i++){const a=q.x0+q.w*i/n,b=q.x0+q.w*(i+1)/n;piece(a,q.y0,b,q.y1,(a+b)/2,q.cy,'louver',1)}}}}
  if(s.cover==='push'){const L=[];for(const b of c.bays){const n=Math.max(1,Math.round(b.w/b.h*1.6)),k=2;for(let i=0;i<n;i++)for(let j=0;j<k;j++)L.push([b.x0+b.w*i/n,b.y0+b.h*j/k,b.x0+b.w*(i+1)/n,b.y0+b.h*(j+1)/k])}for(const [a,b,e,d] of L){const x=(a+e)/2,y=(b+d)/2,g=c.uv(new THREE.BoxGeometry(e-a-.03,d-b-.03,H*.06).translate(x,y,-H*.03)).translate(-x,-y,0),o=add(g,[edge,edge,edge,edge,wm,edge],0,scene);o.position.set(x,y,0);const sh=add(merge([new THREE.CylinderGeometry(H*.012,H*.012,H,12).rotateX(Math.PI/2).translate(0,0,-H*.56),cyl(H*.03,H*.02,20,0,0,-H*.07)]),rod,0,scene);sh.position.set(x,y,0);doors.push({o,sh,px:x,py:y,l:order(x,y),kind:'push'})}}
  const M=new M4,q=new Q4,one=new V3(1,1,1),pos=new V3,col=new THREE.Color;
  return {update(t){
   const dir=s.rev?-1:1,tp=s.tick==='step'?(()=>{const n=Math.max(8,Math.round(s.dur*2)),u=t.p*n,i=Math.floor(u);return (i+EASE.back(clamp((u-i)*2.6)))/n})():t.p,first=gears[0],phi=dir*tp*TAU*s.turns*36/first.n;
   for(const g of gears){const a=phase(g,phi);g.a=a;q.setFromAxisAngle(Z,a);g.mesh.setMatrixAt(g.i,M.compose(pos.set(g.x,g.y,LZ[g.L]),q,one))}for(const g of gears)g.mesh.instanceMatrix.needsUpdate=true;
   for(const p of pistons){const a=p.g.a,px=Math.cos(a)*p.a,py=Math.sin(a)*p.a,y=py+Math.sqrt(p.l*p.l-px*px);p.pin.position.set(p.g.x+px,p.g.y+py,LZ[0]+th*.5);p.rod.position.set(p.g.x+px,p.g.y+py,p.z);p.rod.rotation.z=Math.atan2(px,y-py);p.head.position.set(p.g.x,p.g.y+y,p.z);const b=Math.max(0,Math.sin(a))**8;p.fire.material.color.copy(c.palette(.6)).multiplyScalar((.15+3*b)*s.lamp)}
   for(const b of belts){for(const p of b.pul)p.rotation.z=p.userData.g.a;b.tex.offset.x=-((b.a.a-phase(b.a,0))*b.n/TAU%1)}
   for(const g of gauges)g.hand.rotation.z=1.9-2.6*(.5+.32*Math.sin(t.p*TAU*g.k+g.a*9)+.1*Math.sin(t.p*TAU*(g.k*5+2)+g.a*20));
   if(clock){const k=dir*tp*TAU*s.clockTurn;clock.h.rotation.z=-k-1.05;clock.m.rotation.z=-k*12-.0;clock.num.color.copy(c.palette(0)).multiplyScalar(1.3*Math.max(.6,s.lamp));clock.glass.color.copy(c.palette(.4)).multiplyScalar(s.lamp)}
   for(const {l,k} of lamps){l.color.copy(c.palette(k));l.intensity=s.lamp*9*(1+s.flick*.5*(Math.sin(t.p*TAU*13+k*40)*.5+Math.sin(t.p*TAU*29+k*70)*.5))}
   if(rings){rings.visible=s.ring>0;ringM.color.copy(c.palette(t.p)).multiplyScalar(s.ring*2.4)}
   steam.visible=s.steam>0;steamM.uniforms.t.value=t.p;steamM.uniforms.k.value=s.steam;steamM.uniforms.cyc.value=Math.max(1,Math.round(s.dur/2.5));steamM.uniforms.c.value.copy(col.set('#dfe3ea').lerp(c.palette(.2),.35)).multiplyScalar(.55*s.light+.2);
   const h=s.hold,mv=(1-h)*.5,P=t.p;for(const d of doors){
    if(d.kind==='push'){const z=(.5-.5*Math.cos((P*2-d.l*1.6)*TAU))**2*s.push*H*.16;d.o.position.z=z;d.sh.position.z=z;continue}
    const st=.04+d.l*mv*.55,k=mv*.42,a=EASE.inout(clamp((P-st)/k)),b=EASE.inout(clamp((P-(1-.04-(1-d.l)*mv*.55-k))/k)),o=a-b;
    if(d.kind==='swing'){d.o.rotation.y=d.sg*o*1.95}if(d.kind==='sy'){d.o.position.set(d.px,d.py+d.sg*o*d.h*.97,-.01-Math.min(1,o*8)*D*1.5)}if(d.kind==='quarter'){const e=Math.min(1,o*5);d.o.position.set(d.px+d.sg[0]*o*d.w*.96,d.py+d.sg[1]*o*d.h*.96,-.01-e*D*1.5)}if(d.kind==='flip')d.o.rotation.y=o*Math.PI*.5;if(d.kind==='louver')d.o.rotation.y=o*1.5}
  }};
 }});
