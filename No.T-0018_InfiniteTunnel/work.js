import {runWork,R,C,N,f,THREE,TAU,EASE,clamp,lerp,smooth} from './base/kit.js?v=20261231-13';
import {buildTunnel,tunnelMaterial,STYLES} from './tunnel.js?v=20261231-13';
const SHAPES={outline:'建物の形',rect:'壁の四角',windows:'窓ごと',bays:'区画ごと',circle:'円',arch:'アーチ',hex:'六角形',diamond:'ひし形',star:'星形'};
const polygon=(n,r,a=0,fn=()=>1)=>Array.from({length:n},(_,i)=>{const t=i/n*TAU+a,k=r*fn(i);return [Math.cos(t)*k,Math.sin(t)*k]});
const T=(name,note,look,thumb)=>({name,note,look,thumb});
const types={
 neon:T('ネオンの回廊','建物の形のまま、光る枠が奥から押し寄せます。',{style:'neon',shape:'outline',cell:.55,colors:['#FF4FD8','#7A5CFF','#31E1FF']}),
 stone:T('石の回廊','灯りの並ぶ石造りの廊下を、奥へ進みます。',{style:'stone',shape:'outline',cell:.75,frame:.07,lamp:1.1,speed:1.2,colors:['#FFE2A8','#FF9A3C'],glow:.7}),
 ship:T('SFの通路','パネルと計器が並ぶ、宇宙船の通路です。',{style:'sf',shape:'outline',cell:.8,frame:.05,lamp:.9,speed:1.6,colors:['#8FF6FF','#1F8BFF']}),
 street:T('建物の谷','読み込んだ建物の壁が、上下左右に続く谷になります。',{style:'facade',shape:'outline',cell:.62,frame:.015,lamp:.9,speed:1.2,pulse:.35,colors:['#FFE2A8','#FF9A3C']}),
 rooms:T('窓の奥の廊下','窓の1つずつが、別々の奥行きを持ちます。',{style:'sf',shape:'windows',cell:1.1,frame:.06,lamp:1.2,speed:1.4,colors:['#FFE2A8','#FF9A3C'],winGlow:0}),
 warp:T('ワープ','光の筋が流れる、円いトンネルです。',{style:'warp',shape:'circle',cell:.8,frame:0,speed:3,bend:.25,colors:['#FFFFFF','#8FF6FF','#7A5CFF']}),
 vortex:T('市松の渦','白黒の市松がねじれる、目の錯覚のトンネルです。',{style:'checker',shape:'outline',cell:.4,frame:0,twist:.12,lamp:1.1,pulse:0,fog:.045,speed:2.5,colors:['#FFFFFF'],glow:0}),
 kaleido:T('万華鏡','六角形の壁に、光の模様が咲き続けます。',{style:'kaleido',shape:'hex',count:3,cell:.8,frame:.03,speed:1,twist:.05,colors:['#FF4D4D','#FFD24D','#4DFF88','#4DC3FF','#B04DFF']}),
 spiral:T('ねじれ枠','枠が少しずつ回りながら、奥へ巻き込まれます。',{style:'neon',shape:'outline',cell:.32,frame:.045,stepTwist:5,speed:2.5,line:.3,colors:['#FFF0B0','#FF7A1A','#FF2A2A']}),
 grid:T('光の格子','細い線だけの空間が、うねりながら続きます。',{style:'grid',shape:'outline',cell:.7,frame:0,bend:.35,speed:1.6,colors:['#8FF6FF','#1F8BFF']}),
 arcade:T('アーチの並び','アーチ形の入口が並び、それぞれ奥へ続きます。',{style:'stone',shape:'arch',count:5,cell:.7,frame:.09,lamp:1,speed:1.1,colors:['#FFE2A8','#FF9A3C']}),
 star:T('星の門','星形の門を、次々にくぐります。',{style:'neon',shape:'star',count:3,cell:.4,frame:.05,stepTwist:4,speed:2,colors:['#FFF3C9','#E8B64A']})
};
runWork({no:'T-0018',rates:{speed:'rate',hue:'rate'},slug:'InfiniteTunnel',title:'Infinite Tunnel 無限トンネル',types,defaults:{winGlow:.8,eyeY:0,glow:.9},colors:['#FF4FD8','#7A5CFF','#31E1FF'],
 timeNote:'「進み続ける」では、最後のコマが最初のコマにつながります。',
 sections:[
  {title:'入口の形',items:[
   C('shape','断面の形',SHAPES,'outline'),
   R('count','入口の数',1,8,1,1,v=>v+' つ',{when:s=>['circle','arch','hex','diamond','star'].includes(s.shape),rnd:[1,5]}),
   R('size','入口の大きさ',.3,1,.01,.92,f.pct,{when:s=>s.shape!=='outline'&&s.shape!=='windows'}),
   C('style','トンネルの質感',{neon:'ネオン枠',stone:'石造り',sf:'SFパネル',facade:'建物の壁',grid:'格子',warp:'光の筋',kaleido:'万華鏡',checker:'市松'},'neon',{cols:4})]},
  {title:'進み方',items:[
   C('flow','始まりと終わり',{loop:'進み続ける（ループ）',open:'壁が開いて始まる',inout:'開いて、閉じる'},'loop',{cols:1}),
   C('door','壁の開き方',{grow:'中心から広がる',fall:'壁が奥へ落ちる',split:'左右に割れる',shutter:'上下に割れる'},'fall',{cols:2,when:s=>s.flow!=='loop'}),
   R('openT','開く時間',.5,6,.1,2.2,f.sec,{live:true,when:s=>s.flow!=='loop'}),
   R('speed','進む速さ',0,8,.1,1.5,v=>v?`毎秒 ${v.toFixed(1)} マス`:'止まる',{live:true,rnd:[.8,3]}),
   C('pace','速さの変化',{even:'一定',up:'だんだん速く',down:'だんだん遅く',rush:'遅い→速い→遅い',beat:'脈打つ'},'even',{live:true}),
   C('back','進む向き',{0:'奥へ進む',1:'後ろへ下がる'},0,{num:true,cols:2,live:true})]},
  {title:'トンネルの形',items:[
   R('cell','1マスの奥行き',.15,2,.01,.55,f.pct,{live:true}),R('frame','枠の太さ',0,.25,.005,.05,f.off(f.pct),{note:'0にすると、枠のない滑らかな筒になります。'}),R('frameD','枠の奥行き',.02,.6,.01,.12,f.pct),
   R('twist','ねじれ',-.4,.4,.005,0,f.off(v=>Math.round(v*57.3)+'° / マス'),{live:true}),R('stepTwist','枠ごとの回転',-30,30,.5,0,f.off(f.deg),{live:true}),
   R('bend','うねり',0,1,.01,0,f.off(f.pct),{live:true,rnd:[0,.35]}),R('bendF','うねりの細かさ',.05,1,.01,.25,f.pct,{live:true,when:s=>s.bend>0}),R('taper','奥の広がり',-.2,.3,.01,0,f.off(f.pct),{live:true})]},
  {title:'トンネルの明かり',items:[
   R('lamp','中の灯り',0,3,.05,.5,f.off(f.pct),{live:true}),R('line','細い線の光',0,2,.05,1,f.off(f.pct),{live:true}),R('pulse','光の波',0,1,.02,.6,f.off(f.pct),{live:true}),R('pulseN','光の波の数',1,8,1,2,f.int,{live:true}),
   R('fog','奥の暗さ',0,.3,.005,.07,f.off(f.pct),{live:true}),R('end','いちばん奥の光',0,4,.05,1,f.off(f.pct),{live:true}),R('dens','模様の細かさ',.4,3,.1,1,f.x,{live:true}),
   R('colStep','マスごとの色の変化',0,.5,.01,.12,f.off(f.pct),{live:true}),C('hue','色の流れ',{0:'止める',1:'ゆっくり',2:'速く'},0,{num:true,live:true})]}
 ],
 build(c,s){
  const {wall}=c,cells=s.shape==='windows'||s.shape==='bays'?34:60;let list=[];
  if(s.shape==='outline')list=c.shapes('outline').slice(0,1).map(p=>p.map(([x,y])=>[wall.cx+(x-wall.cx)*1.006,wall.cy+(y-wall.cy)*1.016])); // 縁に壁が細く残らないよう、わずかに広げる
  if(s.shape==='windows'){list=c.shapes('black').slice(0,80)}
  const rect=(r,k)=>{const w=r.w*k/2,h=r.h*k/2;return [[r.cx-w,r.cy-h],[r.cx+w,r.cy-h],[r.cx+w,r.cy+h],[r.cx-w,r.cy+h]]};
  if(s.shape==='bays')list=c.bays.map(r=>rect(r,s.size));
  if(s.shape==='rect'||!list.length&&s.shape!=='circle')list=list.length?list:[rect(wall,s.shape==='rect'?Math.min(1,s.size/.92):1)];
  if(['circle','arch','hex','diamond','star'].includes(s.shape)){
   const w=wall.w/s.count,r=Math.min(w,wall.h)*.5*s.size;list=[];
   for(let i=0;i<s.count;i++){const x=wall.x0+w*(i+.5);let p;
    if(s.shape==='circle')p=polygon(64,r);if(s.shape==='hex')p=polygon(6,r*1.06,0);if(s.shape==='diamond')p=polygon(4,r);if(s.shape==='star')p=polygon(10,r*1.12,TAU/4,k=>k%2?.5:1);
    if(s.shape==='arch'){const h=wall.h*.5*s.size,q=Math.min(w*.4,h*.8);p=[[-q,-h],[q,-h],...Array.from({length:19},(_,k)=>{const a=k/18*Math.PI;return [Math.cos(a)*q,h-q+Math.sin(a)*q]})]}
    list.push(p.map(([a,b])=>[x+a,(s.shape==='arch'?wall.cy-wall.h*.5*(1-s.size):wall.cy)+b]))}
  }
  const ops=list.map(poly=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [x,y] of poly){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return {poly,cx:(x0+x1)/2,cy:(y0+y1)/2,size:Math.min(x1-x0,y1-y0),x0,x1,y0,y1}});
  // 入口の形をステンシルに描き、壁はその外側、トンネルは内側だけに出す
  const holes=ops.map(o=>{const g=new THREE.ShapeGeometry(new THREE.Shape(o.poly.map(([x,y])=>new THREE.Vector2(x-o.cx,y-o.cy)))),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false,side:THREE.DoubleSide,stencilWrite:true,stencilRef:1,stencilZPass:THREE.ReplaceStencilOp}));m.position.set(o.cx,o.cy,0);m.renderOrder=-10;c.scene.add(m);return m});
  const front=new THREE.Mesh(c.sheet(-c.w/2,-5,c.w/2,5),c.wallMaterial({stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc}));front.renderOrder=-5;c.scene.add(front);
  const mat=tunnelMaterial(),mesh=new THREE.Mesh(buildTunnel(ops,{frame:s.frame,frameD:s.frameD,cells,step:Math.abs(s.twist)+Math.abs(s.stepTwist)>0||s.style==='facade'?.12:.3}),mat);mesh.frustumCulled=false;c.scene.add(mesh);
  const ends=ops.map(o=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,stencilWrite:true,stencilRef:1,stencilFunc:THREE.EqualStencilFunc,uniforms:{c:{value:new THREE.Color},k:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;uniform float k;void main(){float r=length(u);gl_FragColor=vec4(c*k*(exp(-r*r*14.)+exp(-r*4.)*.35)*smoothstep(1.,.6,r),0.);}'}));m.frustumCulled=false;c.scene.add(m);return m});
  // 開くときに動く、元の壁の板
  const slabs=[];if(s.flow!=='loop'&&s.door!=='grow')for(const o of ops){
   const parts=s.door==='split'?[[o.x0,o.y0,o.cx,o.y1,-1,0],[o.cx,o.y0,o.x1,o.y1,1,0]]:s.door==='shutter'?[[o.x0,o.y0,o.x1,o.cy,0,-1],[o.x0,o.cy,o.x1,o.y1,0,1]]:[null];
   for(const p of parts){let g;if(p)g=c.sheet(p[0],p[1],p[2],p[3]);else g=c.uv(new THREE.ExtrudeGeometry(new THREE.Shape(o.poly.map(([x,y])=>new THREE.Vector2(x,y))),{depth:o.size*.06,bevelEnabled:false}).translate(0,0,-o.size*.06));
    g.translate(-o.cx,-o.cy,0);const m=new THREE.Mesh(g,c.wallMaterial({stencilWrite:true,stencilRef:1,stencilFunc:THREE.EqualStencilFunc}));m.userData={o,p,turn:c.rand()-.5,late:c.rand()};m.castShadow=false;c.scene.add(m);slabs.push(m)}
  }
  const u=mat.uniforms,w=c.wallTex.maps;u.uMap.value=w.map;u.uEm.value=w.emissiveMap;u.uBox.value.set(wall.x0/c.w+.5,wall.y0/10+.5,wall.x1/c.w+.5,wall.y1/10+.5);
  return {update(t){
   const N=t.whole('speed',s.speed*s.dur),p=t.p,pace={even:p,up:p*p,down:1-(1-p)**2,rush:EASE.soft(p),beat:p-Math.sin(p*TAU*4)/(TAU*4)*.85}[s.pace],go=s.speed?N*pace:0;
   const L=s.cell;u.uL.value=L;u.uScroll.value=s.back?N-go:go;u.uN.value=N;u.uTwist.value=s.twist;u.uStep.value=s.stepTwist*Math.PI/180;u.uFrame.value=s.frame;u.uTaper.value=s.taper;u.uTime.value=p*(s.back?-1:1);u.uBend.value.set(s.bend,s.bend*.55);u.uFreq.value=s.bendF;u.uPhase.value=p*TAU;
   u.uStyle.value=STYLES[s.style];u.uFog.value=s.fog;u.uLamp.value=s.lamp*(s.style==='neon'||s.style==='grid'||s.style==='warp'||s.style==='kaleido'?.35:1);u.uAmb.value=s.style==='checker'?.35:.05;u.uPulse.value=s.pulse;u.uPulseN.value=Math.max(1,Math.round(s.pulseN*N/12));u.uLine.value=s.line;u.uDens.value=s.dens;u.uColStep.value=(s.colStep?Math.max(1,Math.round(s.colStep*N)):0)/N;u.uHue.value=-p*s.hue;
   u.uPalN.value=s.colors.length;c.pal.forEach((v,i)=>u.uPal.value[i].copy(v));u.uBase.value.set(s.wallColor);u.uWin.value.set(s.winColor).multiplyScalar(s.winGlow);
   const at=t.sec,close=s.flow==='inout'?smooth(0,1,(s.dur-at)/s.openT):1;
   ops.forEach((o,i)=>{
    const late=ops.length>1?(i/(ops.length-1))*.45:0,raw=s.flow==='loop'?1:Math.min(clamp((at/s.openT-late)/(1-late)),s.flow==='inout'?clamp(((s.dur-at-.05)/s.openT-late)/(1-late)):1),k=s.door==='grow'&&s.flow!=='loop'?EASE.inout(raw):raw>0||s.door!=='grow'?1:0;holes[i].scale.setScalar(Math.max(k,1e-4));
    const d=cells*.8,m=ends[i],e=d*u.uFreq.value,b=s.bend,q=d/(1+d*.6);m.position.set(o.cx+b*(Math.sin(e+p*TAU)-Math.sin(p*TAU))*q*o.size,o.cy+b*.55*(Math.cos(e*.83+p*TAU)-Math.cos(p*TAU))*q*o.size,-d*L*o.size);m.scale.setScalar(o.size*(1.6+d*L*.12));m.material.uniforms.c.value.copy(c.palette(u.uHue.value));m.material.uniforms.k.value=s.end*(s.style==='checker'?0:1);m.visible=s.end>0;
    for(const g of slabs)if(g.userData.o===o){const {p:q,turn}=g.userData;g.visible=raw<1;if(q){const v=EASE.inout(raw);g.position.set(o.cx+q[4]*v*(o.x1-o.x0)*.52,o.cy+q[5]*v*(o.y1-o.y0)*.52,-.004)}else{const v=raw**2.2;g.position.set(o.cx,o.cy,-.004-v*cells*L*o.size*.8);g.rotation.set(turn*v*5,(turn-.2)*v*4,turn*v*6)}}
   });
  }};
 }});
