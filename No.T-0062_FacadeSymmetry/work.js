import {runWork,R,C,K,N,f,THREE,TAU,clamp,lerp,smooth,rng} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-14';
import {createRelief,shader,fullscreen} from '../No.0000_Home/studio/architecture/relief.js?v=20261231-14';
import {simulate,value,drive} from './sim.js?v=20261231-14';
const T=(name,note,look,thumb=.3,group)=>({name,note,look,thumb,group}),A='左右がそろう',B='対称が壊れる',D='つながりと同調',E='軸が動く';
const types={
 unison:T('左右そろって開く','中心の軸から外へ、左右の窓が同じ動きで開いて光ります。',{story:'sym',wave:'sine',cycles:2,lag:.6,hAmt:1,glowW:1.3,dur:8},.2,A),
 delay:T('時間差の鏡','左が動いたあと、右が同じ動きを遅れてまねします。軸が時間の折り目になります。',{story:'sym',wave:'pulse',cycles:2,lag:.45,delay:.25,axisGlow:1,hAmt:1.1,dur:8,colors:['#FFB25E','#5EC8FF','#FFFFFF']},.18,A),
 canon:T('階ごとの輪唱','下の階から順に動き出し、左右は半拍ずれて追いかけます。',{story:'sym',order:'floor',wave:'saw',cycles:4,lag:1,delay:.5,hAmt:.9,dur:8},.15,A),
 beams:T('鏡あわせの光','2本の光が軸で出会い、左右の影が鏡のように動きます。途中から片方だけがずれます。',{story:'break',t0:.3,t1:.85,beam:'bar',beamK:1.4,glowW:0,hAmt:.2,ambS:.03,mainL:0,beamOff:.8,drift:0,mu:.1,dur:10},.12,A),
 fold:T('軸で折った模様','建物の模様が中心の軸で折り返され、左右対称の織物のように流れます。',{story:'sym',fold:'wave',foldK:1,hAmt:.35,glowW:0,ambS:.5,mainL:.8,dur:8},.3,A),
 lean:T('どちらかに傾く','つり合っていた左右の窓が、ある瞬間から片方だけせり出し、もう片方は沈みます。どちらが勝つかは種（シード）で決まります。',{story:'break',t0:.18,t1:.9,mu:1,drift:0,couple:0,wave:'sine',cycles:2,lag:.3,hAmt:1.2,colors:['#FFE9C9','#FF5A3C','#4C8DFF'],dur:10},.6,B),
 crack:T('1か所からのほころび','1つの窓が乱れ、となりへ、またとなりへと対称が壊れていきます。最後にすべて元へ戻ります。',{story:'break',t0:.08,t1:.92,wake:.5,mu:.7,drift:1.2,couple:.15,links:.7,cycles:3,lag:0,colors:['#DCE8FF','#FF3D6E','#FFC23D'],dur:12},.4,B),
 drift:T('ずれていく拍','同じ速さで動いていた窓が、少しずつ自分の速さで動き始めます。',{story:'break',t0:.1,t1:.92,mu:0,drift:1.6,couple:.05,wave:'pulse',cycles:5,lag:0,glowW:1.8,hAmt:.5,dur:12},.55,B),
 half:T('片側だけの崩れ','左は規則正しいまま、右だけが乱れます。',{story:'break',t0:.15,t1:.9,half:'right',mu:.9,drift:2,couple:0,cycles:3,lag:.4,hAmt:1.2,colors:['#F4F0E6','#F4F0E6','#8C6BFF'],dur:10},.5,B),
 rip:T('折り目が裂ける','軸で折った模様が、右側だけ引き伸ばされて破れ、また元の対称へ戻ります。',{story:'break',t0:.15,t1:.88,fold:'ray',foldK:1,foldBreak:1,mu:.6,drift:0,hAmt:.6,glowW:0,ambS:.5,mainL:.8,dur:10},.5,B),
 sync:T('ばらばらから同調へ','勝手に点滅していた窓が、となりに合わせながら、だんだん1つの拍にそろいます。',{story:'sync',t0:.25,t1:.7,mu:0,drift:1,couple:.7,wave:'pulse',cycles:6,lag:0,glowW:2,hAmt:.4,links:.5,dur:12},.12,D),
 domino:T('となりへ伝わる','1つの窓の動きが、つながりをたどって建物じゅうへ広がります。',{story:'sym',order:'graph',wave:'pulse',cycles:2,lag:.9,links:1.2,hAmt:1,dur:8},.25,D),
 net:T('つながりの光','窓どうし、左右の対どうしを光の線が結び、その上を信号が行き来します。',{story:'sym',order:'random',wave:'pulse',cycles:2,lag:1,links:1.6,arcs:1.2,hAmt:.3,glowW:1,mainL:.18,ambS:.03,dur:8},.3,D),
 trade:T('連成振り子','左が大きく揺れると右が止まり、そのうち揺れが右へ移ります。',{story:'sym',trade:1,tradeN:1,wave:'sine',cycles:8,lag:0,hAmt:1.2,arcs:.6,colors:['#FFFFFF','#FF9A3C','#3CC8FF'],dur:12},.03,D),
 sway:T('揺れる軸','対称の軸が左右に揺れ、動きの中心が建物の上を行き来します。',{story:'sym',axisMove:'sway',axisAmp:.55,axisGlow:1.2,wave:'sine',cycles:2,lag:1.2,hAmt:1,dur:10},.2,E),
 sweep:T('横切る軸','対称の軸が端から端へ動き、通り過ぎた所が折り返されます。',{story:'sym',axisMove:'sweep',axisGlow:1.6,fold:'wave',foldK:1,hAmt:.3,glowW:0,ambS:.5,mainL:.8,dur:10},.3,E),
 spin:T('回る軸','折り目そのものが回り、模様が万華鏡のように組みかわります。',{story:'sym',axisMove:'spin',axisGlow:1,fold:'ray',foldK:1,foldN:2,hAmt:.25,glowW:0,ambS:.55,mainL:.8,colors:['#FFE1A8','#FF4F7A','#3A4BFF','#101430'],dur:12},.15,E),
 stripes:T('折り重なる縞','軸へ向かう斜めの縞が左右から出会い、壊れると食い違います。',{story:'break',t0:.35,t1:.9,fold:'line',foldK:1,foldBreak:.7,mu:.5,drift:0,hAmt:.6,glowW:0,ambS:.5,mainL:.8,colors:['#FFFFFF','#0A0C14'],dur:8},.2,E)
};
const L={live:true},ORDER={axis:'軸から外へ',floor:'階ごと',graph:'つながりの順',random:'ばらばら（左右は同じ）',all:'一斉に'},WAVE={sine:'なめらか',pulse:'光って消える',step:'開く・閉じる',saw:'はじけて戻る',bounce:'はずむ'},AX={none:'止める',sway:'左右に揺れる',sweep:'横切る',spin:'回る'},FOLDS={none:'なし',wave:'波紋',line:'斜めの縞',ray:'放射',grid:'格子',cloud:'流れ',wall:'壁の絵柄'};
const brk=s=>s.story!=='sym',folded=s=>s.fold!=='none',beamOn=s=>s.beam!=='none';
let guides=true;
const FOLD=`uniform sampler2D uWall,uMask;uniform vec2 uWorld,uAxis;uniform vec4 uBox;uniform float uAng,uP,uFreq,uSpeed,uBrk,uSeed,uDelay,uK;uniform int uKind,uN,uFolds;uniform vec3 uCol[6];
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+uSeed)*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h1(i),h1(i+vec2(1,0)),q.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),q.x),q.y);}
float tri(float x){return abs(fract(x)-.5)*2.;}
void main(){vec2 p=(vUv-.5)*uWorld,q=p-uAxis;float c=cos(uAng),s=sin(uAng);q=mat2(c,-s,s,c)*q;float right=smoothstep(-.02,.02,q.x),t=uP-right*uDelay;
 vec2 r=vec2(abs(q.x),q.y);if(uFolds>1){float a=atan(r.x,r.y),k=3.14159/float(uFolds);a=abs(mod(a+k,2.*k)-k);r=length(r)*vec2(sin(a),cos(a));}
 float S=uBox.w,e=uBrk*right;if(e>0.){r+=e*S*.22*(vec2(ns(r/S*4.+3.),ns(r/S*4.+9.))-.5)*2.;r.x*=1.+e*.5;t+=e*.13;}
 vec3 col;if(uKind==6){vec2 x=mat2(c,s,-s,c)*vec2(-r.x,r.y)+uAxis;vec2 uv=x/uWorld+.5;col=mix(texture(uWall,uv).rgb*1.4,vec3(0),texture(uMask,vec2(uv.x,1.-uv.y)).r);}
 else{float v,a=t*uSpeed;vec2 g=r/S*uFreq;
  if(uKind==1)v=length(g-vec2(0,-.5*uFreq))*1.2-a;else if(uKind==2)v=(g.x*.75+g.y)*1.1-a;else if(uKind==3)v=atan(r.x,r.y+S*.5)/3.14159*uFreq*2.+length(g)*.35-a;else if(uKind==4)v=max(abs(fract(g.x-a)-.5),abs(fract(g.y)-.5))*2.+uP*uSpeed;else v=ns(g*1.3+vec2(cos(uP*6.2832),sin(uP*6.2832))*.6)*3.+ns(g*3.)*.8-a;
  float n=float(uN),x=fract(v/n)*n,w=clamp(fwidth(v)*.9,.002,.5),k=floor(x),m=smoothstep(1.-w,1.,fract(x));int i=int(mod(k,n)),j=int(mod(k+1.,n));if(fwidth(v)>.9)m=.5;col=mix(uCol[i],uCol[j],m);}
 o=vec4(col,1.);}`;
runWork({no:'T-0062',rates:{cycles:'rate',tradeN:'rate',axisN:'rate',foldV:'rate',beamN:'rate'},slug:'FacadeSymmetry',title:'Facade Symmetry 建築の対称性',types,typeTitle:'対称と崩れのタイプ',colors:['#FFE3B8','#FF7A3C','#5EA8FF'],colorLabel:'色（1つめ：そろっている時／2つめ：左がずれた時／3つめ：右がずれた時）。折り返し模様では全部の色を使います',
 hide:['light','lightX','lightY','amb','shadow','env','winGlow','winColor'],defaults:{glow:.6,persp:1.4,eyeY:0,wall:'stone',wallColor:'#D9D4CC'},media:{A:'壁に貼る映像'},rawOutputs:['diff','depth','mask'],keep:['wall','wallColor'],
 outputs:{normal:'完成',light:'光だけ',shade:'影だけ（白い壁）',diff:'崩れのマット',depth:'奥行き',mask:'窓のマット',matte:'建物のマット'},
 outputNotes:{normal:'建物の形に切り抜いた完成映像です。',light:'光が当たった所と窓の光だけです。Aeで「加算」か「スクリーン」で重ねます。',shade:'白い模型の陰影です。Aeで「乗算」で重ねます。',diff:'左右の対がずれている所ほど白くなります。Aeで、崩れた所だけに効果を掛けるときに使えます。',depth:'手前ほど白い奥行きマップです。',mask:'窓と入口が白になります。'},
 sections:[
  {title:'対称の動き',items:[C('order','動く順',ORDER,'axis',{live:true}),C('wave','動き方',WAVE,'sine',{cols:3,live:true}),R('cycles','1本の中の回数',1,16,1,2,v=>v+' 回',L),R('lag','順番のずれ',0,2,.05,.5,f.off(f.pct,'同時'),L),R('delay','右側の時間差',0,1,.01,0,f.off(v=>'1回の '+f.pct(v),'なし（鏡どおり）'),L),R('trade','左右で揺れをやりとりする',0,1,.02,0,f.off(f.pct),L),R('tradeN','やりとりの回数',1,8,1,1,v=>v+' 往復',{live:true,when:s=>s.trade>0}),C('lone','左右の相手がいない部分',{own:'一緒に動き、崩れもする',sym:'崩れない',still:'動かさない'},'own',{live:true,note:'左右の対は「領域を編集する」の「左右の対」で、手で組み直せます。軸の位置と、対にするずれの許容もそこで変えます。'})]},
  {title:'対称の崩れ',items:[C('story','1本の流れ',{sym:'ずっと対称',break:'対称→崩れ→対称',sync:'ばらばら→同調',broken:'ずっと崩れたまま'},'sym',{cols:2,live:true}),R('t0','崩れ始める時',0,.8,.01,.15,f.pct,{live:true,when:s=>['break','sync'].includes(s.story)}),R('t1','元へ戻り終わる時',.2,1,.01,.9,f.pct,{live:true,when:s=>['break','sync'].includes(s.story)}),R('fade','崩れの立ち上がり',.02,.4,.01,.12,f.pct,{live:true,when:s=>s.story==='break'}),
   R('mu','つり合いの不安定さ（分岐）',0,1.5,.02,.6,f.off(f.n2,'0（傾かない）'),{live:true,when:brk}),R('leanAmt','傾きの大きさ',0,1.2,.02,1,f.pct,{live:true,when:s=>brk(s)&&s.mu>0}),R('drift','拍のずれやすさ',0,3,.05,.6,f.off(f.pct),{live:true,when:brk}),R('couple','となりと合わせる強さ',0,2,.02,.2,f.off(f.pct),{live:true,when:brk}),R('bind','左右の対で合わせる強さ',0,2,.02,0,f.off(f.pct),{live:true,when:brk}),R('flow','傾きがとなりへ移る強さ',0,2,.02,.2,f.off(f.pct),{live:true,when:brk}),R('wake','1か所から広がる時間',0,.9,.02,0,f.off(f.pct,'全体が同時に'),{live:true,when:s=>s.story==='break'}),C('half','崩れる側',{both:'両方',left:'左だけ',right:'右だけ'},'both',{cols:3,live:true,when:brk}),N('同じシードなら、何度書き出しても同じ崩れ方になります。1本の最初と最後は必ず対称に戻るので、つないでくり返せます。')]},
  {title:'対称の軸',items:[R('axisX','軸の位置（建物の軸から）',-1,1,.01,0,f.side,{...L,rnd:false}),C('axisMove','軸の動き',AX,'none',{cols:4,live:true}),R('axisAmp','揺れる幅',0,1,.02,.5,f.pct,{live:true,when:s=>s.axisMove==='sway'}),R('axisN','動く回数',1,8,1,1,v=>v+' 回',{live:true,when:s=>s.axisMove!=='none'}),R('axisTilt','軸のかたむき',-90,90,1,0,f.deg,{live:true,when:folded}),R('axisGlow','軸の光',0,3,.05,0,f.off(f.pct),L)]},
  {title:'動きの見せ方',items:[R('hAmt','奥行きの動き',0,3,.05,1,f.off(f.x),L),R('hBase','もとの凹凸',0,3,.05,1,f.off(f.x,'平ら'),L),R('colMove','柱・梁も動かす',0,1.5,.05,.4,f.off(f.pct),L),R('glowW','窓の光',0,4,.05,1,f.off(f.pct),L),R('glowC','柱・梁の光',0,2,.05,0,f.off(f.pct),L),R('spillS','まわりにこぼれる光',0,3,.05,1.2,f.off(f.pct),L),R('links','となりとのつながりの線',0,3,.05,0,f.off(f.pct),L),R('arcs','左右の対を結ぶ線',0,3,.05,0,f.off(f.pct),L),R('lineW','線の太さ',.3,4,.1,1,f.x,{live:true,when:s=>s.links>0||s.arcs>0})]},
  {title:'軸で折る模様',items:[C('fold','模様',FOLDS,'none',{cols:4,live:true}),R('foldK','模様の濃さ',0,1,.02,1,f.pct,{live:true,when:folded}),R('foldFreq','細かさ',.5,16,.1,5,f.n1,{live:true,when:s=>folded(s)&&s.fold!=='wall'}),R('foldV','流れ（1本あたり）',-24,24,1,4,f.off(v=>v+' 本','止める'),{live:true,when:s=>folded(s)&&s.fold!=='wall'}),R('foldN','折り重ねる数',1,12,1,1,v=>v===1?'軸だけ':v+' 重',{live:true,when:folded}),R('foldBreak','崩れたときの歪み',0,2,.02,0,f.off(f.pct),{live:true,when:s=>folded(s)&&brk(s)})]},
  {title:'光',items:[R('mainL','正面上からの光',0,3,.05,.4,f.off(f.pct),L),R('ambS','影の中の明るさ',0,1,.01,.05,f.off(f.pct,'真っ黒'),L),R('softS','影のやわらかさ',0,1,.01,.25,f.off(f.pct,'くっきり'),L),C('beam','鏡あわせの光',{none:'なし',bar:'縦の光の棒',point:'光の玉'},'none',{cols:3,live:true}),R('beamK','光の強さ',0,4,.05,1.2,f.pct,{live:true,when:beamOn}),R('beamZ','壁からの距離',.06,1.5,.01,.25,v=>'壁の高さの '+f.pct(v),{live:true,when:beamOn}),R('beamN','行き来する回数',1,8,1,1,v=>v+' 回',{live:true,when:beamOn}),R('beamOff','崩れたときの右の光のずれ',0,2,.02,.5,f.off(f.pct),{live:true,when:s=>beamOn(s)&&brk(s)}),R('texS','壁の絵柄の濃さ',0,1,.02,.7,f.off(f.pct,'白い模型'),L),R('calc','影の細かさ（重さ）',.5,2,.25,1,f.x,L)]}
 ],
 build(c,s){
  const r=createRelief(c,{thumb:c.thumb}),b=c.b,S=c.wall.h,w=c.wall,U=c.U;c.wallMaterial();const maps=c.wallTex.maps,num=new Map(b.regions.map(q=>[q.id,q.index]));
  const X=x=>(x-b.W/2)*U,Y=y=>(b.H/2-y)*U,movable=q=>!['wall','roof'].includes(q.type)&&q.visible;
  // 計算に入れる領域と、その間のつながりだけを取り出す
  const list=b.regions.filter(movable),at=new Map(list.map((q,i)=>[q.id,i])),nodes=list.map(q=>{return {id:q.id,x:(q.cx-b.wall.x0)/b.w,y:(q.cy-b.wall.y0)/b.w,pair:q.pair,side:0,open:q.type==='window'||q.type==='door',floor:q.floor}});
  list.forEach((q,i)=>{const o=q.pair&&q.pair!==q.id?b.byId.get(q.pair):null;nodes[i].side=o?(q.cx<o.cx||(q.cx===o.cx&&q.index<o.index)?-1:1):0});
  const links=b.links.filter(l=>at.has(l[0])&&at.has(l[1])).map(l=>[at.get(l[0]),at.get(l[1])]),floors=Math.max(1,...nodes.map(q=>q.floor)),pairs=[];nodes.forEach((q,i)=>{const j=at.get(q.pair);if(j>i)pairs.push([i,j])});
  const white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;const cols=Array.from({length:6},()=>new THREE.Vector3),mk=new Uint8Array(b.W*b.H);mk.set(b.masks.outside);const mask=new THREE.DataTexture(mk,b.W,b.H,THREE.RedFormat);mask.minFilter=mask.magFilter=THREE.LinearFilter;mask.unpackAlignment=1;mask.needsUpdate=true;
  const fold=shader(FOLD,{uWall:white,uMask:mask,uWorld:new THREE.Vector2(c.w,10),uAxis:new THREE.Vector2,uBox:new THREE.Vector4(w.cx,w.cy,w.w,w.h),uAng:0,uP:0,uFreq:5,uSpeed:4,uBrk:0,uSeed:1,uDelay:0,uK:0,uKind:1,uN:3,uFolds:1,uCol:cols});let sheet=null;
  // 線（つながり・左右の対・軸）。細い板を1枚ずつ置く
  const SEG=c.thumb?10:22,maxL=links.length+pairs.length*SEG+1,geo=new THREE.PlaneGeometry(1,1),mat=new THREE.ShaderMaterial({transparent:true,blending:THREE.AdditiveBlending,depthTest:false,vertexShader:'varying vec2 v;varying vec3 k;void main(){v=uv;k=instanceColor;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;varying vec3 k;void main(){float d=abs(v.y-.5)*2.;gl_FragColor=vec4(k*(exp(-d*d*24.)+.18*exp(-d*3.5)*(1.-d)),1.);}'}),lines=new THREE.InstancedMesh(geo,mat,maxL);lines.frustumCulled=false;lines.setColorAt(0,new THREE.Color);c.scene.add(lines);
  const M=new THREE.Matrix4,Q=new THREE.Quaternion,V=new THREE.Vector3,Z=new THREE.Vector3(0,0,1),G=new THREE.Vector3,kc=new THREE.Color,ca=new THREE.Color,cb=new THREE.Color,wc=new THREE.Color;let li=0,sim=null,key='',q=null,out='normal',useFold=false;
  const line=(x0,y0,x1,y1,wd,col)=>{if(li>=maxL)return;const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy);Q.setFromAxisAngle(Z,Math.atan2(dy,dx));M.compose(V.set((x0+x1)/2,(y0+y1)/2,.001),Q,G.set(l,wd,1));lines.setMatrixAt(li,M);lines.setColorAt(li,col);li++};
  return {update(t,s){
   const p=t.p,e=drive(s,p);out=s.output;const k=JSON.stringify([s.seed,s.story,s.t0,s.t1,s.fade,s.mu,s.drift,s.couple,s.bind,s.flow,s.wake,s.lone]);if(k!==key){key=k;sim=simulate(nodes,links,s)}
   const base=(b.axis.x-b.wall.x0)/b.w,mv=s.axisMove,a=p*TAU*s.axisN,ax=base+s.axisX*.5+(mv==='sway'?Math.sin(a)*s.axisAmp*.5:mv==='sweep'?((p*s.axisN+.5)%1-.5)*1.3:0),axW=w.cx+(ax-.5)*w.w,ang=s.axisTilt*Math.PI/180+(mv==='spin'?p*Math.PI*s.axisN:0);
   const rank=nodes.map((n,i)=>{if(s.order==='all')return 0;if(s.order==='axis')return Math.abs(n.x-ax)*1.6;if(s.order==='floor')return (n.floor-1)/floors;if(s.order==='graph')return sim.far[i];const m=at.get(n.pair)??i;return rng(s.seed*13+Math.min(i,m)*7+1)()});
   ca.copy(c.pal[0]);const n=Math.min(6,c.palN.value);for(let i=0;i<n;i++)cols[i].set(c.pal[i].r,c.pal[i].g,c.pal[i].b);
   wc.set(s.wall==='photo'||s.wall==='media'?'#ffffff':s.wallColor);const vals=nodes.map((node,i)=>{const o=value(sim,nodes,i,p,s,rank[i]);if(s.half!=='both'&&s.story!=='sym'&&node.side&&(node.side<0)!==(s.half==='left')){return {v:value({...sim,at:()=>0},nodes,i,p,s,rank[i]).v,d:0}}return o});
   for(const g of r.regions){g.color.copy(wc);g.emit.setRGB(0,0,0);const i=at.get(g.id),op=g.type==='window'||g.type==='door';if(op&&s.wall!=='photo'&&s.wall!=='media')g.color.multiplyScalar(2.6);g.h=g.r.depth*s.hBase;g.bevel=g.type==='wall'?1:4;if(i===undefined)continue;
    const {v,d}=vals[i],o=nodes[i],u=clamp((v+1)/2);g.h+=v*s.hAmt*(op?.11:.05*s.colMove);kc.copy(ca).lerp(cb.copy(c.pal[Math.min(n-1,o.side>0?2:1)]),clamp(d));const l=Math.pow(u,2.2)*(op?s.glowW*1.05:s.glowC);g.emit.setRGB(kc.r*l,kc.g*l,kc.b*l);if(out==='diff'){g.emit.setRGB(d,d,d)}}
   const lights=[];if(s.mainL>0)lights.push({kind:'sun',pos:[0,.75,.9],color:[1,.97,.92].map(v=>v*s.mainL*1.1),soft:s.softS});
   if(s.beam!=='none'){const bx=q=>(.5-.5*Math.cos(q*TAU*s.beamN))*.62+.02;for(const sd of [-1,1]){const off=sd>0?e*s.beamOff:0,x=axW+sd*bx(p+off*.25-(sd>0?s.delay*.5:0))*w.w*(1+off*.15),y=w.cy+(s.beam==='point'?.1+off*.35:0)*S;kc.copy(ca).lerp(cb.copy(c.pal[Math.min(n-1,sd>0?2:1)]),e);lights.push({kind:s.beam==='bar'?'barV':'point',pos:[x,y,s.beamZ*S],color:[kc.r,kc.g,kc.b].map(v=>v*s.beamK*.75),soft:s.softS,range:S*.75,aim:[S*.8,0]})}}
   useFold=s.fold!=='none'&&s.foldK>0;const fu=fold.uniforms;if(useFold){fu.uAxis.value.set(axW,w.cy);fu.uAng.value=ang;fu.uP.value=p;fu.uFreq.value=s.foldFreq;fu.uSpeed.value=s.foldV*(s.fold==='grid'?1:Math.max(2,n)/2);fu.uBrk.value=e*s.foldBreak;fu.uSeed.value=s.seed%97;fu.uDelay.value=s.delay*.5;fu.uKind.value={wave:1,line:2,ray:3,grid:4,cloud:5,wall:6}[s.fold];fu.uN.value=Math.max(2,n);if(n===1)cols[1].set(0,0,0);fu.uFolds.value=s.foldN;fu.uWall.value=maps.map||white;for(const g of r.regions)g.color.setRGB(1,1,1).lerp(wc,1-s.foldK)}
   li=0;const lw=S*.024*s.lineW,pos=i=>[X(list[i].cx),Y(list[i].cy)];
   if(out==='normal'||out==='light'){
    if(s.links>0)links.forEach(([i,j])=>{if(!nodes[i].open||!nodes[j].open)return;const o=clamp(((vals[i].v+vals[j].v)/2+1)/2),k=s.links*(.05+1.1*Math.pow(o,3));kc.copy(ca).lerp(cb.copy(c.pal[1%n]),Math.max(vals[i].d,vals[j].d)).multiplyScalar(k);line(...pos(i),...pos(j),lw,kc)});
    if(s.arcs>0)pairs.forEach(([i,j])=>{if(!nodes[i].open)return;const [x0,y0]=pos(i),[x1,y1]=pos(j),hgt=Math.abs(x1-x0)*.16,dir=y0>w.cy?1:-1,f=k=>{const u=k/SEG;return [lerp(x0,x1,u),lerp(y0,y1,u)+hgt*4*u*(1-u)*dir]},ph=((p*s.cycles-rank[i]*s.lag)%1+1)%1;for(let k=0;k<SEG;k++){const u=(k+.5)/SEG,pul=Math.exp(-(((u-ph*1.3+.15)*6)**2))+Math.exp(-(((1-u-ph*1.3+.15)*6)**2));kc.copy(ca).lerp(cb.copy(c.pal[(u<.5?1:2)%n]),.7).multiplyScalar(s.arcs*(.06+pul*1.3));line(...f(k),...f(k+1),lw,kc)}});
    if(s.axisGlow>0){const l=w.w,dx=Math.sin(ang)*l,dy=Math.cos(ang)*l;kc.copy(ca).multiplyScalar(s.axisGlow*(.8+.2*Math.sin(p*TAU*s.cycles)));line(axW-dx,w.cy-dy,axW+dx,w.cy+dy,S*.05*s.lineW,kc)}
   }
   lines.count=li;lines.visible=li>0;lines.instanceMatrix.needsUpdate=true;lines.instanceColor.needsUpdate=true;
   q={lights,eye:c.eye.toArray(),amb:s.ambS,ao:.8,shadow:1,fall:.9,spec:.15,rough:.5,tex:useFold?1:s.texS,albedo:maps.map,bump:maps.bumpMap,bumpK:s.texS*.6,lamp:out==='diff'?null:maps.emissiveMap,pane:.8,spill:s.spillS,line:.005,quality:s.calc,frame:t.frame,mode:{normal:0,shade:1,light:2,depth:3,mask:4}[out]??0};
   if(out==='diff')Object.assign(q,{lights:[],amb:0,spec:0,spill:0,line:0,parallax:false});
  },draw(rt,cam){if(useFold&&out!=='diff'&&out!=='mask'){if(!sheet||sheet.width!==rt.width||sheet.height!==rt.height){sheet?.dispose();sheet=new THREE.WebGLRenderTarget(rt.width,rt.height,{type:THREE.HalfFloatType,depthBuffer:false,colorSpace:THREE.LinearSRGBColorSpace});sheet.texture.keep=true}fullscreen(c.renderer,fold,sheet);q.albedo=sheet.texture}r.draw(rt,q);if(lines.visible){c.renderer.setRenderTarget(rt);c.renderer.render(c.scene,cam)}},
  dispose(){r.dispose();fold.dispose();mask.dispose();white.dispose();sheet?.dispose();geo.dispose();mat.dispose();lines.dispose()}};
 },
 setup(a){const d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:1;margin-top:0"><button id="guides" type="button" aria-pressed="true">軸の目印を表示 <span class="af-key">H</span></button></div><p id="sym-note" class="af-note"></p>';a.panel('目印').append(d);a.$('guides').onclick=()=>{guides=!guides;a.refresh()};
  const g=a.guide;let drag=false;g.addEventListener('pointerdown',e=>{if(e.target.dataset.h===undefined||a.locked())return;drag=true;g.setPointerCapture(e.pointerId)});
  g.addEventListener('pointermove',e=>{if(!drag)return;const [x]=a.toPixel(e),b=a.b;a.set({axisX:+clamp((x-b.axis.x)/b.w*2,-1,1).toFixed(2)})});g.addEventListener('pointerup',()=>{drag=false})},
 key(e,a){if(e.code==='KeyH'){guides=!guides;a.refresh()}},
 refresh(a){
  const g=a.guide,s=a.state,b=a.b;a.$('guides').setAttribute('aria-pressed',String(guides));if(!b)return;const l=b.regions.filter(r=>!['wall','roof'].includes(r.type)&&r.visible),on2=l.filter(r=>r.pair===r.id).length,two=l.filter(r=>r.pair&&r.pair!==r.id).length/2,no=l.filter(r=>!r.pair).length;
  a.$('sym-note').textContent=`左右の対 ${two} 組、軸の上 ${on2} か所、相手なし ${no} か所。${b.axis.auto&&b.axis.score<.3?'左右対称な並びが見つからなかったので、軸は建物の中央に置いています。無理に対にはしていません。':b.axis.auto?'軸は自動で見つけました。':'軸は手で決めた位置です。'}`;
  const on=guides&&!a.editing();g.classList.toggle('on',on);if(!on)return;const u=b.W/1000*(b.W/b.H>2.5?1.3:1),x=clamp(b.axis.x+s.axisX*b.w/2,u*12,b.W-u*12),y=b.wall.y1-b.h*.06;
  g.style.cursor='default';g.innerHTML=`<path d="M${x} ${b.wall.y0}V${b.wall.y1}" stroke="#7fffd0" stroke-width="${u*1.5}" stroke-dasharray="${u*6} ${u*5}" pointer-events="none"/><g><circle cx="${x}" cy="${y}" r="${u*11}" fill="#000b" stroke="#7fffd0" stroke-width="${u*2}" data-h="axis" style="cursor:ew-resize"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="#fff" font-size="${u*10}" font-weight="700" pointer-events="none">軸</text></g>`;
 }
});
