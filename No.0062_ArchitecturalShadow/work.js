import {runWork,R,C,K,N,f,THREE,TAU,clamp,lerp,smooth,rng} from '../No.0000_Home/studio/architecture/kit.js?v=20261229-1';
import {createRelief,kelvin} from '../No.0000_Home/studio/architecture/relief.js?v=20261229-1';
import {FIGURES,createFigures,loadSheets} from './figures.js?v=20261229-1';
const T=(name,note,look,thumb=.5,group)=>({name,note,look,thumb,group}),A='光が動く',B='人や動物の影',D='影そのものを変える';
const types={
 cross:T('巨大な光が横切る','大きな光の玉が建物の前を通り過ぎ、柱と窓枠の影が光を追って伸び縮みします。',{path:'cross',lampZ:.42,lampY:.45,power:1.5,showLamp:1,dur:8},.36,A),
 emerge:T('暗闇から現れる','真横から差す低い光だけで、凹凸のふちと質感が闇から浮かび上がります。',{kind:'barV',path:'cross',lampZ:.13,power:.9,fall:1,range:.5,amb:0,spec:.8,rough:.35,soft:.12,tempK:7600,dWin:1.3,dCol:1.4,dur:9},.4,A),
 day:T('朝から夕方まで','太陽が東から西へ動き、影の向きと光の色が1日ぶん変わります。',{kind:'sun',path:'day',power:1.25,amb:.12,colorBy:'day',soft:.12,dur:12},.22,A),
 orbit:T('光が周りを回る','光が建物の周りを回り、影が時計の針のように一回転します。',{path:'orbit',lampX:0,lampY:.05,ampX:.75,ampY:1.1,lampZ:.5,power:1.3,dur:8},.1,A),
 twin:T('2色の光','左右の違う色の光が行き交い、影が2色に分かれて重なります。',{count:2,path:'sway',ampX:.85,colorBy:'palette',colors:['#FF3D6E','#2E7BFF'],lampZ:.5,power:1.4,amb:.02,dur:8},.12,A),
 bulb:T('ゆれる電球','つり下げた電球が振り子のように揺れ、影が大きく左右に振れます。',{path:'pendulum',lampX:0,lampZ:.45,ampX:.5,power:1.5,tempK:2700,showLamp:.7,soft:.15,range:.75,dur:6},.1,A),
 fire:T('足元の炎','下から照らす炎がゆらぎ、梁や窓の影が上へ踊ります。',{path:'still',count:3,lampX:0,lampY:-1.02,ampX:.62,lampZ:.32,flicker:.75,tempK:1900,power:1.5,range:.55,soft:.4,amb:.015,dur:6},.3,A),
 storm:T('稲妻','違う場所から青白い光が一瞬だけ走り、そのたびに影の形が変わります。',{path:'jump',flash:1,lampZ:.45,lampY:.7,tempK:9500,power:2.6,soft:.03,amb:.012,turns:6,dur:6},.02,A),
 inside:T('建物の内側から光る','窓が内側から順に灯り、光がまわりの柱と壁へこぼれます。',{path:'still',power:.12,winLight:2,spill:1.6,amb:.03,winOrder:'random',winColorL:'#FFB05A',dur:8},.45,A),
 giant:T('巨大な人影が歩く','壁いっぱいの人の影が横切ります。影は柱と窓の凹凸に沿って曲がります。',{figure:'walk',figSize:.92,figCount:2,figLaps:1,path:'still',lampX:-.25,lampY:-.15,lampZ:1.6,power:1.5,range:2.2,tempK:3300,soft:.1,dur:10},.3,B),
 dance:T('踊る人の影','足元の光に照らされた踊り手の影が、建物の上で踊ります。',{figure:'dance',figSize:.85,figCount:3,path:'sway',ampX:.18,lampY:-.5,lampZ:1.7,power:1.5,range:2.2,tempK:3000,soft:.08,dur:13.5},.55,B),
 crowd:T('行き交う人々','たくさんの人が、街灯の前を行き交います。',{figure:'crowd',figSize:.5,figCount:6,figLaps:1,path:'still',lampX:.3,lampY:-.5,lampZ:1.5,power:1.5,range:2,tempK:4300,soft:.14,dur:12},.4,B),
 birds:T('鳥の群れ','鳥の大きな影が、光の中を渡っていきます。',{figure:'birds',figSize:.34,figCount:5,figLaps:1,path:'still',kind:'sun',lampX:-.6,lampY:.75,power:1.35,amb:.12,soft:.1,tempK:5200,dur:9},.45,B),
 deer:T('鹿の影','森の生き物の影が、ゆっくりと建物を通り過ぎます。',{figure:'beast',figSize:.72,figCount:2,figLaps:1,figSpeed:.7,path:'still',lampX:.2,lampY:-.35,lampZ:1.7,power:1.5,range:2.2,tempK:6800,soft:.12,dur:12},.4,B),
 leaves:T('木漏れ日','風に揺れる枝と葉の影が、壁の上でゆらめきます。',{figure:'leaves',figSize:.8,path:'sway',kind:'sun',lampX:-.35,lampY:.8,ampX:.06,power:1.5,amb:.13,soft:.28,tempK:4700,dur:8},.4,B),
 free:T('影だけが動く','光は止まったまま、影だけが光から離れて勝手に回り出します。',{path:'still',lampX:-.35,lampY:.55,lampZ:.8,shiftMove:'orbit',shiftAmt:1.1,power:1.35,dur:8},.3,D),
 flip:T('凹凸が裏返る','影の付き方が裏返り、同じ壁のまま、へこみと出っ張りが入れ替わって見えます。',{path:'sway',ampX:.3,lampX:-.3,lampY:.65,lampZ:.8,flipLight:'swap',power:1.35,amb:.14,dur:8},.2,D),
 breathe:T('深さが息をする','窓と柱の奥行きがゆっくり変わり、影が伸びたり縮んだりします。',{path:'still',lampX:-.55,lampY:.6,lampZ:.6,breath:.9,power:1.4,order:'center',dur:8},.25,D)
};
const KIND={point:'点（電球）',sun:'太陽（平行）',spot:'スポット',barV:'縦の光の棒',barH:'横の光の棒'},PATH={still:'止める',cross:'横切る',rise:'下から上へ',sway:'左右に往復',orbit:'回る',pendulum:'振り子',day:'太陽の道',jump:'拍ごとに飛ぶ',draw:'自分で描く'};
const ORDER={ltr:'左から',rtl:'右から',btt:'下から',center:'中心から',random:'ばらばら',all:'一斉に'},moving=s=>s.path!=='still',hasFig=s=>s.figure!=='none',deep=v=>v?f.x(v):'平ら';
const L={live:true},PATHS=[[-.8,-.5],[-.3,.7],[.3,-.3],[.85,.6]];
const rank=(c,q,o,seed)=>o==='all'?0:o==='ltr'?(q.r.cx-c.b.wall.x0)/c.b.w:o==='rtl'?(c.b.wall.x1-q.r.cx)/c.b.w:o==='btt'?(c.b.wall.y1-q.r.cy)/c.b.h:o==='center'?Math.hypot(q.r.cx-(c.b.wall.x0+c.b.wall.x1)/2,q.r.cy-(c.b.wall.y0+c.b.wall.y1)/2)/Math.hypot(c.b.w,c.b.h)*2:rng(seed*31+q.index)();
let guides=true;
// 1本の中の位置pでの、i番目の光（壁の中心から半幅・半高さを1とした位置と、明るさ）
function lamp(s,i,p,seed){
 const n=s.count,o=n>1?i/n:0,k=Math.max(1,Math.round(s.turns)),u=((p*k+o*s.spread)%1+1)%1,a=u*TAU;let x=s.lampX,y=s.lampY,g=1;
 if(s.path==='still')x+=n>1?(i/(n-1)*2-1)*s.ampX:0;
 if(s.path==='cross'){x=lerp(-1.45,1.45,u);if(s.back==='swap'&&Math.floor(p*k+o)%2)x=-x;y+=Math.sin(u*Math.PI)*s.ampY*.3;g=smooth(0,.08,u)*(1-smooth(.92,1,u))}
 if(s.path==='rise'){y=lerp(-1.7,1.7,u);g=smooth(0,.08,u)*(1-smooth(.92,1,u))}
 if(s.path==='sway')x+=Math.sin(a)*s.ampX;
 if(s.path==='orbit'){x+=Math.sin(a)*s.ampX*1.2;y+=Math.cos(a)*s.ampY}
 if(s.path==='pendulum'){const q=Math.sin(a)*s.ampX;x+=(n>1?(i/(n-1)*2-1)*.7:0)+Math.sin(q)*.9;y=1.5-Math.cos(q)*(1.5-s.lampY)}
 if(s.path==='day'){const q=u*Math.PI;x=-Math.cos(q)*1.5;y=Math.sin(q)*1.1-.05;g=smooth(0,.1,u)*(1-smooth(.9,1,u))}
 if(s.path==='jump'){const m=Math.floor(p*k+1e-6),r=rng(seed*97+m*13+i*7);x=r()*2.2-1.1;y=(r()*1.4-.2)*Math.max(.2,s.ampY)+s.lampY*.4}
 if(s.path==='draw'){const P=s.points||PATHS,m=P.length,q=u*m,j=Math.floor(q)%m,t=q-Math.floor(q),h=(a,b,c,d)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),at=(d,e)=>P[(j+d+m)%m][e];x=h(at(-1,0),at(0,0),at(1,0),at(2,0));y=h(at(-1,1),at(0,1),at(1,1),at(2,1))}
 if(s.flash>0){const m=p*k,w=m-Math.floor(m),r=rng(seed*5+Math.floor(m)*3+i);g*=lerp(1,Math.exp(-w*9)*(.75+.25*Math.sign(Math.sin(w*70)))+Math.exp(-Math.abs(w-.22-.1*r())*40)*.6,s.flash)}
 if(s.flicker>0){let q=0;for(const [m,w] of [[3,.35],[7,.3],[13,.22],[23,.13]])q+=Math.sin(p*TAU*m*Math.max(1,Math.round(s.dur/6))+i*2.1+m)*w;g*=1+q*s.flicker;x+=q*.03*s.flicker;y+=q*.05*s.flicker}
 return {x,y,g,u};
}
const hexLin=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b]};
loadSheets().catch(e=>console.warn(e)).finally(()=>{runWork({no:'0062',slug:'ArchitecturalShadow',title:'Architectural Shadow 建築の影',types,typeTitle:'光と影のタイプ',colors:['#FFB45C','#3E7BFF'],colorLabel:'光の色（「光の色」が「配色」のとき）',
 hide:['light','lightX','lightY','amb','shadow','env'],defaults:{glow:.7,persp:1.1,eyeY:-.25,wall:'stone',winGlow:0,wallColor:'#E4DACB',expo:1},media:{A:'壁に貼る映像',B:'影にする画像・映像'},rawOutputs:['depth','mask','shadow'],keep:['wall','wallColor'],live:['points'],
 outputs:{normal:'完成',shade:'影だけ（白い壁）',light:'光だけ',shadow:'影のマット',depth:'奥行き',mask:'窓のマット',matte:'建物のマット'},
 outputNotes:{normal:'建物の形に切り抜いた完成映像です。',shade:'白い模型の陰影です。Aeで建物の映像に「乗算」で重ねます。',light:'暗い部分の下地を抜いた、光が当たった所と窓明かりだけです。Aeで「加算」か「スクリーン」で重ねます。',shadow:'影の濃い所ほど白くなります。ルミナンスマットに使えます。',depth:'手前ほど白い奥行きマップです。',mask:'窓と入口が白になります。'},
 sections:[
  {title:'光源',items:[C('kind','光源の種類',KIND,'point',{cols:3,live:true}),C('path','光の動き',PATH,'cross',{cols:3,live:true}),R('turns','1本の中の回数',1,16,1,1,v=>v+' 回',{live:true,when:moving}),R('count','光の数',1,4,1,1,v=>v+' 個',L),R('spread','光どうしのずれ',0,1,.02,1,f.pct,{live:true,when:s=>s.count>1&&moving(s)}),
   R('lampX','光の左右',-1.5,1.5,.01,0,f.side,{...L,rnd:[-.6,.6]}),R('lampY','光の高さ',-1.6,1.6,.01,.4,f.tall,{...L,rnd:[-.4,.9]}),R('lampZ','壁からの距離（近いほど影が長い）',.06,3,.01,.6,v=>'壁の高さの '+f.pct(v),{...L,rnd:[.25,.9]}),R('ampX','動く幅（左右）',0,1.5,.02,.6,f.pct,L),R('ampY','動く幅（上下）',0,1.5,.02,.6,f.pct,L),C('back','次の回',{same:'同じ向き',swap:'逆向き'},'same',{cols:2,live:true,when:s=>s.path==='cross'&&s.turns>1}),
   R('power','光の強さ',0,4,.05,1.3,f.pct,L),C('colorBy','光の色の決め方',{temp:'色温度',palette:'配色',day:'時刻で変わる'},'temp',{live:true}),R('tempK','色温度',1500,12000,100,4000,v=>v+' K',{...L,rnd:[2200,9000],when:s=>s.colorBy==='temp'}),R('fall','遠くを暗く',0,1,.02,.85,f.off(f.pct,'均一'),L),R('range','光の届く距離',.2,4,.05,1,v=>'壁の高さの '+f.pct(v),{live:true,when:s=>s.fall>0&&s.kind!=='sun'}),R('cone','スポットの広さ',5,60,1,22,f.deg,{live:true,when:s=>s.kind==='spot'}),R('flicker','炎のゆらぎ',0,1,.02,0,f.off(f.pct),L),R('flash','点滅（回数に合わせる）',0,1,.02,0,f.off(f.pct),L),R('showLamp','光そのものを見せる',0,2,.05,0,f.off(f.pct),L),
   N('画面の「光」の目印はドラッグで動かせます。「自分で描く」では1〜4の点を動かすと、光の通り道になります。目印は録画に映りません。')]},
  {title:'影',items:[R('shadow','影の濃さ',0,1,.01,1,f.off(f.pct),L),R('soft','影のやわらかさ',0,1,.01,.2,f.off(f.pct,'くっきり'),L),R('ao','すみの陰（接触影）',0,2,.05,.8,f.off(f.pct),L),R('amb','影の中の明るさ',0,.6,.005,.05,f.off(v=>(v*100).toFixed(1)+'%','真っ黒'),L),K('ambColor','影の色','#8FA6D8',L),
   C('shiftMove','影だけを動かす',{none:'動かさない',orbit:'回す',sway:'左右',set:'ずらしたまま'},'none',{cols:4,live:true}),R('shiftAmt','影のずれ',0,2.5,.05,.8,f.pct,{live:true,when:s=>s.shiftMove!=='none'}),R('shiftA','ずらす向き',0,360,5,0,f.deg,{live:true,when:s=>s.shiftMove==='set'}),C('flipLight','陰影の裏返し（へこみ⇔出っ張り）',{off:'しない',on:'裏返す',swap:'交互に変わる'},'off',{live:true})]},
  {title:'建物の凹凸',items:[R('dWin','窓の深さ',-3,4,.05,1,deep,{...L,rnd:[.6,1.8]}),R('dCol','柱の出っ張り',-3,4,.05,1,deep,{...L,rnd:[.6,2]}),R('dBeam','梁・庇・屋根・装飾の出っ張り',-3,4,.05,1,deep,{...L,rnd:[.6,1.8]}),R('line','Lineの線の彫り',0,.03,.001,.006,f.off(v=>(v*100).toFixed(1)+'%'),L),R('bevel','角の丸み',.5,30,.5,4,v=>v+' px',L),R('breath','深さが息をする',0,1.5,.02,0,f.off(f.pct),L),C('order','息をする順',ORDER,'center',{live:true,when:s=>s.breath>0}),
   N('領域ごとの深さと断面（丸み・角すいなど）は「領域を編集する」で決めます。ここでは種類ごとに何倍にするかを変えます。')]},
  {title:'人や動物の影',items:[C('figure','影の主',FIGURES,'none',{cols:3,live:true}),R('figCount','数',1,12,1,2,v=>v+' つ',{live:true,when:hasFig}),R('figSize','大きさ',.1,1.8,.02,.8,v=>'壁の高さの '+f.pct(v),{live:true,when:hasFig}),R('figY','足元の高さ',-.5,.8,.01,0,f.off(f.pct,'地面'),{live:true,when:hasFig}),R('figZ','壁からの距離',.02,1.2,.01,.12,v=>'壁の高さの '+f.pct(v),{live:true,when:hasFig}),R('figSpeed','動きの速さ',.2,3,.05,1,f.x,{live:true,when:hasFig}),R('figLaps','1本で横切る回数',0,6,1,1,f.off(v=>v+' 回','その場'),{live:true,when:hasFig}),C('figDir','進む向き',{ltr:'右へ',rtl:'左へ'},'ltr',{cols:2,live:true,when:hasFig}),R('figVary','ばらつき',0,1,.05,.6,f.off(f.pct),{live:true,when:hasFig}),N('影の主は、光が当たっている所だけに映ります。人の影は、光が壁から離れているほど実物に近い大きさになります。',{when:hasFig})]},
  {title:'窓の明かり（内側からの光）',items:[R('winLight','窓の明かり',0,4,.05,0,f.off(f.pct),L),K('winColorL','明かりの色','#FFB868',L),C('winOrder','灯る順',{...ORDER,on:'つけたまま'},'random',{cols:4,live:true}),R('spill','まわりにこぼれる光',0,3,.05,1,f.off(f.pct),L)]},
  {title:'表面',items:[R('tex','壁の絵柄の濃さ',0,1,.02,.85,f.off(f.pct,'白い模型'),L),R('bump','ざらつき',0,2,.05,.6,f.off(f.pct),L),R('spec','つや',0,2,.02,.25,f.off(f.pct),L),R('rough','つやのぼけ',.08,1,.02,.45,f.pct,L),R('metal','金属らしさ',0,1,.02,0,f.off(f.pct),L),R('calc','影の細かさ（重さ）',.5,2,.25,1,f.x,{live:true,note:'重いときは下げ、段が見えるときは上げます。'})]}
 ],
 build(c,s){
  const r=createRelief(c,{thumb:c.thumb}),fig=createFigures(c),S=c.wall.h,w=c.wall;c.wallMaterial();const maps=c.wallTex.maps,tint=new THREE.Color,glowMat=new THREE.SpriteMaterial({map:halo(),blending:THREE.AdditiveBlending,depthTest:false,transparent:true}),sprites=[];glowMat.map.keep=true;
  for(let i=0;i<4;i++){const o=new THREE.Sprite(glowMat.clone());c.scene.add(o);sprites.push(o)}let q=null;
  return {update(t,s){
   const mul=y=>y==='window'||y==='door'?s.dWin:y==='column'?s.dCol:y==='wall'?1:s.dBeam;tint.set(s.wall==='photo'||s.wall==='media'?'#ffffff':s.wallColor);const wl=hexLin(s.winColorL);
   for(const g of r.regions){const k=rank(c,g,s.order,s.seed),m=s.breath?1+s.breath*Math.sin((t.p-k*.5)*TAU):1;g.h=g.r.depth*mul(g.type)*m;g.bevel=g.type==='wall'?1:s.bevel;g.color.copy(tint);const open=g.type==='window'||g.type==='door';if(open){if(s.wall!=='photo'&&s.wall!=='media')g.color.multiplyScalar(3.2);let e=1;if(s.winOrder!=='on'){const o=rank(c,g,s.winOrder,s.seed)*.55,v=t.p;e=smooth(o,o+.12,v)*(1-smooth(.86+o*.12,.93+o*.12,v))}const j=1-.25*rng(g.index+3)();g.emit.setRGB(...wl.map(v=>v*e*s.winLight*j))}}
   const lights=[],P=Math.max(0,s.power)*1.9;for(let i=0;i<s.count;i++){const l=lamp(s,i,t.p,s.seed),x=w.cx+l.x*w.w/2,y=w.cy+l.y*S/2,z=s.lampZ*S;let col=s.colorBy==='temp'?kelvin(s.tempK):s.colorBy==='palette'?c.palette(i/Math.max(1,c.palN.value)).toArray():kelvin(lerp(1900,6200,Math.pow(clamp(Math.sin(l.u*Math.PI)),1.7)));const mx=Math.max(...col),g=P*l.g*(s.count>1?1.25/Math.sqrt(s.count):1)*(s.kind==='sun'?1.05:s.fall>.3?.36:1);col=col.map(v=>Math.max(0,v/mx*g));
    const sun=s.kind==='sun';lights.push({kind:s.kind,pos:sun?[l.x*1.5,l.y*1.1,Math.max(.12,s.lampZ*1.2)]:[x,y,z],color:col,soft:s.soft,range:s.range*S*1.25,aim:s.kind==='spot'?[lerp(x,w.cx,.25),lerp(y,w.cy,.6)]:[s.kind==='barV'?S*.75:w.w*.6,0],cone:Math.cos(s.cone*Math.PI/180)});
    const o=sprites[i],on=s.showLamp>0&&!sun&&s.output==='normal';o.visible=on;if(on){o.position.set(x,y,z);const d=S*(.55+.3*s.showLamp);o.scale.set(s.kind==='barV'?d*.35:s.kind==='barH'?w.w*1.4:d,s.kind==='barV'?S*2:s.kind==='barH'?d*.35:d,1);o.material.color.setRGB(...col.map(v=>v*s.showLamp*2.2))}}
   for(let i=s.count;i<4;i++)sprites[i].visible=false;
   const a=s.shiftMove==='orbit'?t.p*TAU:s.shiftA*Math.PI/180,sh=s.shiftMove==='none'?[0,0]:s.shiftMove==='sway'?[Math.sin(t.p*TAU)*s.shiftAmt*S,0]:[Math.cos(a)*s.shiftAmt*S,Math.sin(a)*s.shiftAmt*S],inv=s.flipLight==='on'?-1:s.flipLight==='swap'?Math.max(-1,Math.min(1,Math.cos(t.p*TAU)*2.2)):1;
   q={lights,eye:c.eye.toArray(),amb:s.amb,ambColor:hexLin(s.ambColor).map(v=>v*1.6),ao:s.ao,shadow:s.shadow,fall:s.fall,spec:s.spec,rough:s.rough,metal:s.metal,albedo:maps.map,tex:s.tex,bump:maps.bumpMap,bumpK:s.bump,lamp:maps.emissiveMap,pane:.85,spill:s.spill,line:s.line,shift:sh,invert:inv,quality:s.calc,frame:t.frame,mode:{normal:0,shade:1,light:2,depth:3,mask:4,shadow:5,matte:0}[s.output],occluder:hasFig(s)?fig.draw(t,s):null,occluderZ:s.figZ*S};
  },draw(rt,cam){r.draw(rt,q);if(sprites.some(o=>o.visible)){c.renderer.setRenderTarget(rt);c.renderer.render(c.scene,cam)}},dispose(){r.dispose();fig.dispose()}};
 },
 setup(a){a.state.points=structuredClone(PATHS);const d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:1;margin-top:0"><button id="guides" type="button" aria-pressed="true">光の目印を表示 <span class="af-key">H</span></button></div>';document.querySelector('#custom .af-section').append(d);a.$('guides').onclick=()=>{guides=!guides;a.refresh()};a.guideKey='';
  const g=a.guide;let drag=null;g.addEventListener('pointerdown',e=>{const h=e.target.dataset.h;if(h===undefined||a.locked())return;drag=h;g.setPointerCapture(e.pointerId)});
  g.addEventListener('pointermove',e=>{if(drag===null)return;const [x,y]=a.toPixel(e),b=a.b,p=[clamp((x-b.wall.x0)/b.w*2-1,-1.5,1.5),clamp(1-(y-b.wall.y0)/b.h*2,-1.6,1.6)].map(v=>+v.toFixed(2));if(drag==='lamp')a.set({lampX:p[0],lampY:p[1]});else{a.state.points=a.state.points.map((q,i)=>i===+drag?p:q);a.refresh()}});g.addEventListener('pointerup',()=>{drag=null})},
 loadFav(v){const p=v.points;if(Array.isArray(p)&&p.length===4&&p.every(q=>Array.isArray(q)&&q.every(Number.isFinite)))window.artwork.state.points=p.map(q=>[clamp(q[0],-1.5,1.5),clamp(q[1],-1.6,1.6)])},
 key(e,a){if(e.code==='KeyH'){guides=!guides;a.refresh()}},
 refresh(a){
  const g=a.guide,s=a.state,b=a.b;a.$('guides').setAttribute('aria-pressed',String(guides));if(!b)return;const on=guides&&!a.editing();g.classList.toggle('on',on);if(!on)return;const u=b.W/1000*(b.W/b.H>2.5?1.3:1),px=p=>[clamp(b.wall.x0+(p[0]+1)/2*b.w,u*12,b.W-u*12),clamp(b.wall.y0+(1-p[1])/2*b.h,u*12,b.H-u*12)],dot=(p,l,h,c)=>{const [x,y]=px(p);return `<g><circle cx="${x}" cy="${y}" r="${u*11}" fill="#000b" stroke="${c}" stroke-width="${u*2}" data-h="${h}" style="cursor:grab"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="#fff" font-size="${u*10}" font-weight="700" pointer-events="none">${l}</text></g>`};
  g.style.cursor='default';let h='';if(s.path==='draw'){const l=[];for(let i=0;i<=60;i++){const q=lamp({...s,turns:1,count:1,flicker:0,flash:0},0,i/60%1,1);l.push(px([q.x,q.y]).join(' '))}h+=`<path d="M${l.join('L')}" fill="none" stroke="#ffd27a" stroke-width="${u*1.5}" stroke-dasharray="${u*6} ${u*5}" pointer-events="none"/>`+(s.points||PATHS).map((p,i)=>dot(p,i+1,i,'#ffd27a')).join('')}else if(!['cross','rise','day'].includes(s.path)||s.path==='cross')h=dot([s.lampX,s.lampY],'光','lamp','#ffd27a');g.innerHTML=h;
 }
})});
function halo(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=g.createRadialGradient(128,128,0,128,128,128);for(const [p,a] of [[0,1],[.1,1],[.14,.55],[.25,.24],[.45,.085],[.7,.02],[1,0]])r.addColorStop(p,`rgba(255,255,255,${a})`);g.fillStyle=r;g.fillRect(0,0,256,256);return new THREE.CanvasTexture(c)}
