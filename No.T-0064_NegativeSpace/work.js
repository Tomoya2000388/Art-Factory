import {runWork,R,C,K,N,f,THREE,TAU,clamp,lerp,smooth} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-11';
import {createRelief} from '../No.0000_Home/studio/architecture/relief.js?v=20261231-11';
import {createFigure,ORDERS,SHAPES,LINES,ENC} from './figure.js?v=20261231-11';
const T=(name,note,look,thumb=.12,group)=>({name,note,look,thumb,group}),A='実体が空間になる',B='図と地',D='だまし絵の縞',BW=['#FFFFFF','#050505'];
const types={
 swap:T('へこみと出っ張りの交代','窓が奥から手前へせり出し、柱が壁の中へ沈みます。白い模型の陰影だけで見せます。',{make:'relief',enc:'fill',mono:1,dNeg:1.4,dPos:1.2,dur:8},.62,A),
 ripple:T('裏返りの波','中心から外へ、凹凸の裏返りが波になって広がります。',{make:'relief',mono:1,order:'center',stagger:.45,trans:.16,dNeg:1.5,dPos:1.3,dur:8},.3,A),
 shuffle:T('ばらばらに裏返る','窓と柱が1つずつ、違うタイミングで裏返ります。',{make:'relief',mono:1,order:'random',stagger:1,trans:.14,dNeg:1.5,dPos:1.4,dur:10},.35,A),
 contra:T('光と奥行きの食い違い','視点の動きは「出っ張り」、陰影は「へこみ」を示します。見ているうちに凹凸が分からなくなります。',{make:'relief',mono:1,turns:0,invStart:1,contra:'swap',vpMove:'sway',vpAmp:.9,vpDist:.9,dNeg:1.6,dPos:1.2,dur:8},.25,A),
 hollow:T('壁が巨大な空洞になる','壁が底の見えない空洞に変わり、窓だけが柱のように残ります。',{make:'cavity',turns:1,trans:.3,cavPos:1.5,cavNeg:.7,lightE:52,colors:['#F4EFE6','#0B1430'],vpMove:'orbit',vpAmp:.5,fog:.3,dur:10},.42,A),
 colhole:T('柱が穴に見える','柱と梁が、建物の奥へ抜ける細い穴になります。',{make:'cavity',rCol:'neg',rBeam:'neg',rWin:'pos',turns:0,cavNeg:2,lightE:52,ambL:.06,vpMove:'sway',vpAmp:.35,fog:.7,dur:8},.25,A),
 tunnel:T('窓の奥の縞トンネル','どの窓も奥へ続く縞のトンネルになり、縞が奥から流れてきます。',{make:'cavity',turns:0,cavNeg:3,lightE:60,bandA:1,bandN:1.6,bandV:4,vpMove:'orbit',vpAmp:.45,vpDist:.55,fog:.07,colors:BW,dur:8},.1,A),
 abyss:T('底が光る空洞','空洞の底から光が上がり、実体と空間が入れ替わります。',{make:'cavity',turns:1,trans:.3,cavPos:1.4,cavNeg:1.4,lightE:50,glowB:1,fog:.55,ambL:.1,vpMove:'orbit',vpAmp:.4,colors:['#C9D2E8','#FF7A2E'],dur:10},.4,A),
 flash:T('白黒の反転','実体は白、空間は黒。拍に合わせて一斉に入れ替わります。',{make:'flat',turns:4,trans:.03,dur:8},.05,B),
 circle:T('反転する円','円の中だけ、図と地がひっくり返ります。円が重なると元へ戻ります。',{make:'flat',turns:0,shape:'circle',shapeN:3,shapeSize:1.1,dur:10},.2,B),
 checker:T('市松の反転','市松模様がすべり、窓と壁の白黒が細かく組みかわります。',{make:'flat',turns:0,shape:'checker',shapeSize:.42,shapeV:1,dur:8},.12,B),
 sector:T('回る反転','中心から広がる扇が回り、建物の図と地を切りかえていきます。',{make:'flat',turns:0,shape:'sector',shapeN:5,shapeV:1,dur:10},.1,B),
 grow:T('窓が壁を食べる','窓の形がふくらんで壁をのみこみ、残った壁の細い骨組みが今度は図になります。',{make:'flat',turns:0,grow:.75,growMove:'pulse',dur:8},.3,B),
 thick:T('太さで描く縞','同じ縞の太さだけで、建物が浮かんだり消えたりします。',{make:'flat',enc:'thick',freq:3.2,lineV:6,angle:0,duty:.55,turns:1,trans:.25,dur:8},.1,D),
 cross:T('向きで描く縞','実体は横縞、空間は縦縞。輪郭線がないのに形が見えます。',{make:'flat',enc:'dir',freq:3,lineV:6,angle:45,turns:1,trans:.12,order:'ltr',stagger:.3,dur:8},.1,D),
 rings:T('輪郭から広がる輪','建物の輪郭が、壁の中へ何重にも広がっていきます。',{make:'flat',enc:'shift',lines:'rings',freq:2.6,lineV:6,oppose:'true',turns:0,dur:8},.1,D),
 vanish:T('消失点への線','すべての線が1点へ集まり、実体と空間で明暗が食い違います。点は動かせます。',{make:'flat',enc:'shift',lines:'radial',freq:3,lineV:4,turns:0,vpMove:'eight',vpAmp:.5,dur:8},.1,D),
 bulge:T('縞で立体に見せる','平らなまま、縞の曲がりだけで窓と柱をふくらませます。',{make:'flat',enc:'thick',freq:4,lineV:4,bulge:1,duty:.6,turns:1,trans:.35,dur:8},.1,D),
 dots:T('大きさで描く点','点の大きさだけで実体と空間を描き分け、点が大きくなったり小さくなったりします。',{make:'flat',enc:'thick',lines:'dots',freq:3,lineV:2,angle:30,turns:2,trans:.25,order:'ltr',stagger:.35,dur:8},.1,D),
 warp:T('縞の壁が裏返る','縞を貼った壁の凹凸が裏返り、縞の折れ目で奥行きを見せます。',{make:'relief',enc:'thick',freq:3,lineV:4,mono:1,order:'center',stagger:.3,trans:.2,dNeg:1.6,dPos:1.4,vpMove:'orbit',vpAmp:.8,vpDist:.7,ambL:.45,dur:8},.3,D)
};
const ROLE={pos:'実体',neg:'空間'},ORDER={all:'一斉に',ltr:'左から',rtl:'右から',btt:'下から',ttb:'上から',center:'中心から',random:'ばらばら'},L={live:true};
const rel=s=>s.make==='relief',cav=s=>s.make==='cavity',flat=s=>s.make!=='cavity',lined=s=>flat(s)&&s.enc!=='fill',deep=v=>v?f.x(v):'平ら';
const roleOf=s=>r=>({window:s.rWin,door:s.rWin,column:s.rCol,wall:s.rWall,beam:s.rBeam,ornament:s.rBeam,roof:s.rRoof}[r.type]==='neg'?-1:1);
let guides=true;
function vp(s,p){const a=p*TAU,m=s.vpAmp;let x=s.vpX,y=s.vpY;if(s.vpMove==='orbit'){x+=Math.cos(a)*m;y+=Math.sin(a)*m}if(s.vpMove==='sway')x+=Math.sin(a)*m;if(s.vpMove==='eight'){x+=Math.sin(a)*m;y+=Math.sin(a*2)*m*.5}return [x,y]}
function light(s,p){const a=(s.lightA+(s.lightMove==='turn'?p*360:s.lightMove==='sway'?Math.sin(p*TAU)*60:0))*Math.PI/180,k=Math.cos(s.lightE*Math.PI/180);return [Math.sin(a)*k,Math.cos(a)*k,Math.sin(s.lightE*Math.PI/180)]}
runWork({no:'T-0064',rates:{turns:'rate',bandV:'rate',lineV:'rate',shapeV:'rate'},slug:'NegativeSpace',title:'Negative Space 実体と空間の反転',types,typeTitle:'反転のタイプ',colors:['#F4EFE6','#0A0C14'],colorLabel:'色（1つめ：実体・明るい側／2つめ：空間・暗い側／3つめから：差し色）',
 hide:['light','lightX','lightY','amb','shadow','env','persp','eyeX','eyeY','eyeMove','eyeAmp','winGlow','winColor','wallColor'],defaults:{glow:0,wall:'stone'},media:{A:'壁に貼る映像'},rawOutputs:['figure','depth','mask'],
 outputs:{normal:'完成',figure:'図と地のマット',shade:'影だけ（白い壁）',depth:'奥行き',mask:'窓のマット',matte:'建物のマット'},
 outputNotes:{normal:'建物の形に切り抜いた完成映像です。',figure:'その瞬間に「実体」に見える所が白、「空間」に見える所が黒になります。Aeでルミナンスマットに使えます。',shade:'白い模型の陰影です。Aeで「乗算」で重ねます。図と地・縞のタイプでは真っ白になります。',depth:'手前ほど白い奥行きマップです。平らなタイプでは1色になります。',mask:'窓と入口が白になります。反転しません。'},
 sections:[
  {title:'作り方と反転',items:[C('make','見せ方',{relief:'凹凸',cavity:'奥の空洞',flat:'平らな図'},'flat',{cols:3,live:true}),R('turns','1本の中で裏返って戻る回数',0,16,1,1,f.off(v=>v+' 回','裏返さない'),L),R('invStart','はじめの状態',0,1,1,0,v=>v?'裏返し':'そのまま',L),R('trans','裏返るのにかける時間',.02,.5,.01,.2,f.pct,{live:true,when:s=>s.turns>0}),C('order','裏返る順',ORDER,'all',{cols:4,live:true,when:s=>s.turns>0}),R('stagger','順番のずれ',0,2,.05,.4,f.pct,{live:true,when:s=>s.turns>0&&s.order!=='all'}),C('unit','そろえる単位',{region:'窓や柱ごと',pixel:'なめらかな境目'},'region',{cols:2,live:true,when:s=>s.make==='flat'&&s.turns>0&&!['all','random'].includes(s.order)}),
   R('grow','輪郭の太らせ',-1,1,.01,0,v=>v?(v>0?'空間を太らせる ':'実体を太らせる ')+Math.abs(Math.round(v*100))+'%':'なし',{...L,rnd:[-.1,.2],when:s=>!rel(s)}),C('growMove','輪郭の動き',{none:'止める',pulse:'行って戻る',breath:'両側へ息をする'},'none',{live:true,when:s=>!rel(s)&&s.grow!==0})]},
  {title:'実体と空間の分け方',items:[C('rWin','窓・入口',ROLE,'neg',{cols:2}),C('rCol','柱',ROLE,'pos',{cols:2}),C('rWall','壁',ROLE,'pos',{cols:2}),C('rBeam','梁・装飾',ROLE,'pos',{cols:2}),C('rRoof','屋根',ROLE,'pos',{cols:2}),N('窓と柱の見分けは推定です。違うときは「領域を編集する」で種類を直すと、ここの分け方が反映されます。')]},
  {title:'凹凸',items:[R('dNeg','空間の深さ',-3,4,.05,1.2,deep,{...L,rnd:[.7,2]}),R('dPos','実体の出っ張り',-3,4,.05,1.2,deep,{...L,rnd:[.6,2]}),R('bevel','角の丸み',.5,30,.5,3,v=>v+' px',L),C('mono','塗り分け',{1:'陰影だけ',0:'白黒も付ける'},0,{cols:2,num:true,live:true}),C('contra','陰影の食い違い',{off:'なし',on:'いつも逆',swap:'交互に変わる'},'off',{cols:3,live:true})].map(i=>({...i,when:rel}))},
  {title:'奥の空洞',items:[R('cavNeg','空間の奥行き',0,8,.05,1.2,v=>'壁の高さの '+f.pct(v),{...L,rnd:[.6,3]}),R('cavPos','裏返ったときの壁の奥行き',0,8,.05,1.2,v=>'壁の高さの '+f.pct(v),{...L,rnd:[.6,3]}),R('fog','奥の暗さ',0,1,.01,.2,f.off(f.pct),L),R('glowB','底からの光（2つめの色）',0,3,.05,0,f.off(f.pct),L),R('bandA','側面の縞',0,1,.05,0,f.off(f.pct),L),R('bandN','縞の細かさ',.3,6,.1,1.6,f.n1,{live:true,when:s=>cav(s)&&s.bandA>0}),R('bandV','縞の流れ（1本あたり）',-24,24,1,4,f.off(v=>(v>0?'手前へ ':'奥へ ')+Math.abs(v)+' 本','止める'),{live:true,when:s=>cav(s)&&s.bandA>0})].map(i=>({when:cav,...i}))},
  {title:'縞と点',items:[C('enc','描き分け方',{fill:'塗り',thick:'太さ',dir:'向き',shift:'ずれ'},'fill',{cols:4,live:true,when:flat}),C('lines','縞の形',{line:'まっすぐ',rings:'輪郭にそう',radial:'消失点から放射',target:'消失点の同心円',dots:'点'},'line',{cols:3,live:true,when:lined}),R('freq','細かさ',.5,12,.1,3,f.n1,{live:true,when:lined}),R('angle','角度',-90,90,1,0,f.deg,{live:true,when:s=>lined(s)&&['line','dots'].includes(s.lines)}),R('lineV','流れる本数（1本あたり）',-32,32,1,4,f.off(v=>v+' 本','止める'),{live:true,when:lined}),R('duty','太さの差・明るい縞の割合',.1,.9,.02,.5,f.pct,{live:true,when:lined}),R('bulge','縞の曲がり（立体感）',-3,3,.05,0,f.off(f.pct),{...L,rnd:[0,1.2],when:s=>lined(s)&&s.lines!=='rings'}),R('edge','輪郭線の太さ',0,.06,.001,0,f.off(v=>(v*100).toFixed(1)+'%'),{live:true,when:flat}),C('colBy','差し色の付け方（3色以上のとき）',{two:'使わない',region:'窓や柱ごと',stripe:'縞ごと'},'region',{live:true,when:flat})].concat([C('oppose','空間側の縞',{false:'同じ向きに流す',true:'逆向きに流す'},'false',{cols:2,live:true,when:lined})])},
  {title:'反転させる図形',items:[C('shape','図形',{none:'なし',circle:'円',band:'帯',checker:'市松',sector:'扇',diag:'斜めの帯'},'none',{cols:3,live:true}),R('shapeSize','大きさ',.05,3,.01,.6,v=>'壁の高さの '+f.pct(v),{live:true,when:s=>s.shape!=='none'&&s.shape!=='sector'}),R('shapeN','数',1,16,1,1,String,{live:true,when:s=>['circle','sector'].includes(s.shape)}),R('shapeV','1本で動く回数',-8,8,1,1,f.off(v=>v+' 回','止める'),{live:true,when:s=>s.shape!=='none'}),R('shapeX','中心の左右',-1,1,.01,0,f.side,{live:true,when:s=>['circle','sector'].includes(s.shape)}),R('shapeY','中心の高さ',-1,1,.01,0,f.tall,{live:true,when:s=>['circle','sector'].includes(s.shape)}),N('図形の中だけ、実体と空間が入れ替わります。「平らな図」と「凹凸」で使えます。')].map(i=>({...i,when:s=>flat(s)&&(!i.when||i.when(s))}))},
  {title:'光',items:[R('lightA','光の向き',-180,180,1,-40,v=>v===0?'真上から':f.deg(v),L),R('lightE','光の角度（低いほど影が長い）',8,85,1,32,f.deg,L),C('lightMove','光の動き',{none:'止める',turn:'一周する',sway:'左右に揺れる'},'none',{cols:3,live:true}),R('powL','コントラスト',0,3,.05,1.5,f.pct,L),R('ambL','影の中の明るさ',0,1,.01,.12,f.off(f.pct,'真っ黒'),L),R('softL','影のやわらかさ',0,1,.01,.2,f.off(f.pct,'くっきり'),L),R('texL','壁の絵柄の濃さ',0,1,.02,0,f.off(f.pct,'白い模型'),L)].map(i=>({...i,when:s=>s.make!=='flat'}))},
  {title:'消失点（見る位置）',items:[R('vpX','左右',-2,2,.01,0,f.side,{...L,rnd:[-.4,.4]}),R('vpY','高さ',-2,2,.01,0,f.tall,{...L,rnd:[-.4,.4]}),R('vpDist','視点の距離（近いほど奥が広がる）',.2,4,.05,.8,v=>'横幅の '+f.x(v),{live:true,when:s=>s.make!=='flat'}),C('vpMove','動き',{none:'止める',orbit:'円',sway:'左右',eight:'8の字'},'none',{cols:4,live:true}),R('vpAmp','動く幅',0,2,.02,.5,f.pct,{live:true,when:s=>s.vpMove!=='none'}),R('quality2','計算の細かさ（重さ）',.5,2,.25,1,f.x,{live:true,when:rel}),N('画面の「点」はドラッグで動かせます。壁の正面は、視点を動かしても元の画素からずれません。')]}
 ],
 build(c,s){
  const role=roleOf(s),fig=createFigure(c,role),r=createRelief(c,{thumb:c.thumb}),S=c.wall.h,w=c.wall;c.wallMaterial();const maps=c.wallTex.maps;let q=null,fq=null,cq=null,make='flat',out='normal';const roles=c.regions.map(role);
  return {update(t,s){
   make=s.make;out=s.output;const [vx,vy]=vp(s,t.p),X=w.cx+vx*w.w/2,Y=w.cy+vy*S/2,Z=s.vpDist*c.w,cyc=s.turns*t.p+s.invStart*.5,rk=fig.rank(s.order,s.seed),n=fig.colors(c.pal.slice(0,c.palN.value).map(v=>'#'+v.getHexString())),order=s.turns?ORDERS.indexOf(s.order):0;
   const gm=s.growMove==='pulse'?(.5-.5*Math.cos(t.p*TAU)):s.growMove==='breath'?Math.sin(t.p*TAU):1,L=light(s,t.p),com={uVp:[X,Y],uCyc:cyc,uTr:s.trans,uStag:s.order==='all'?0:s.stagger,uGrow:make==='relief'?0:-s.grow*gm*S*.12,uE:Z,uOrder:order,uUnitPx:s.unit==='pixel'?1:0,uN:n};
   fq={...com,uShape:SHAPES.indexOf(s.shape),uSize:s.shapeSize,uCount:s.shapeN,uTime:t.p*s.shapeV,uC:[s.shapeX,s.shapeY],uLine:LINES.indexOf(s.lines),uEnc:ENC.indexOf(s.enc),uColBy:{two:0,region:1,stripe:2}[s.colBy],uPh:-t.p*s.lineV,uFreq:s.freq*10/S,uAng:s.angle*Math.PI/180,uOpp:String(s.oppose)==='true'?1:0,uEdge:s.edge*S,uBulge:s.bulge,uDuty:s.duty,uMode:out==='figure'?2:0};
   if(make==='cavity')cq={...com,uDn:s.cavNeg*S,uDp:s.cavPos*S,uSoft:s.softL*.6,uAmb:s.ambL,uPow:s.powL*.8,uFog:s.fog*.6*10/S,uTex:s.texL,uWall:maps.map||null,uBandN:s.bandN*10/S,uBandPh:-t.p*s.bandV,uBandA:s.bandA,uGlowB:s.glowB,uLight:L,uMode:out==='shade'?1:out==='depth'?3:0};
   if(make==='relief'){
    const iv=k=>{const a=((cyc-k*(s.order==='all'?0:s.stagger))%1+1)%1;return smooth(0,s.trans,a)-smooth(.5,.5+s.trans,a)};
    for(const g of r.regions){const m=roles[g.index],i=s.turns?iv(rk(g.index)):s.invStart,j=lerp(1,-1,i);g.h=g.type==='wall'?0:g.type==='roof'?Math.max(0,g.r.depth):(m<0?-1:1)*Math.max(.012,Math.abs(g.r.depth))*(m<0?s.dNeg:s.dPos)*j;g.bevel=g.type==='wall'?1:s.bevel;g.color.setRGB(1,1,1)}
    const inv=s.contra==='on'?-1:s.contra==='swap'?clamp(Math.cos(t.p*TAU)*2.2,-1,1):1,col=v=>v.map(x=>x*s.powL*1.25);
    q={lights:[{kind:'sun',pos:L,color:col([1,1,1]),soft:s.softL}],eye:[X,Y,Z],amb:s.ambL,ao:.9,shadow:1,fall:0,spec:0,bump:maps.bumpMap,bumpK:s.texL*.6,line:0,invert:inv,quality:s.quality2,frame:t.frame,tex:1,mode:{normal:0,shade:1,depth:3,mask:4}[out]??0};
   }
   this.mono=s.enc==='fill'?s.mono:0;this.texL=s.texL;this.map=maps.map;this.pal=c.pal[0];
  },draw(rt){
   if(out==='mask'){r.draw(rt,{...(q||{}),lights:[],mode:4,parallax:false});return}
   if(out==='figure'||make==='flat'){if(out==='depth'||out==='shade')fig.figure({...fq,uMode:2,uShape:0,uCyc:.5+fq.uTr,uGrow:99},rt);else fig.figure(fq,rt);return}
   if(make==='cavity'){fig.cavity(cq,rt);return}
   if(this.mono>=.999){q.albedo=this.texL>0?this.map:null;q.tex=this.texL;for(const g of r.regions)g.color.copy(this.pal)}else{q.albedo=fig.sheet(fq,rt.width,rt.height)}
   r.draw(rt,q);
  },dispose(){r.dispose();fig.dispose()}};
 },
 setup(a){const d=document.createElement('div');d.className='af-control';d.innerHTML='<div class="ff-grid" style="--cols:1;margin-top:0"><button id="guides" type="button" aria-pressed="true">消失点の目印を表示 <span class="af-key">H</span></button></div>';a.panel('目印').append(d);a.$('guides').onclick=()=>{guides=!guides;a.refresh()};
  const g=a.guide;let drag=null;g.addEventListener('pointerdown',e=>{const h=e.target.dataset.h;if(h===undefined||a.locked())return;drag=h;g.setPointerCapture(e.pointerId)});
  g.addEventListener('pointermove',e=>{if(drag===null)return;const [x,y]=a.toPixel(e),b=a.b,p=[(x-b.wall.x0)/b.w*2-1,1-(y-b.wall.y0)/b.h*2].map(v=>+clamp(v,-2,2).toFixed(2));if(drag==='vp')a.set({vpX:p[0],vpY:p[1]});else a.set({shapeX:clamp(p[0],-1,1),shapeY:clamp(p[1],-1,1)})});g.addEventListener('pointerup',()=>{drag=null})},
 key(e,a){if(e.code==='KeyH'){guides=!guides;a.refresh()}},
 refresh(a){
  const g=a.guide,s=a.state,b=a.b;a.$('guides').setAttribute('aria-pressed',String(guides));if(!b)return;const useVp=s.make!=='flat'||(s.enc!=='fill'&&['radial','target'].includes(s.lines)),useSh=flat(s)&&['circle','sector'].includes(s.shape),on=guides&&!a.editing()&&(useVp||useSh);g.classList.toggle('on',on);if(!on)return;
  const u=b.W/1000*(b.W/b.H>2.5?1.3:1),dot=(px,py,l,h,k)=>{const x=clamp(b.wall.x0+(px+1)/2*b.w,u*12,b.W-u*12),y=clamp(b.wall.y0+(1-py)/2*b.h,u*12,b.H-u*12);return `<g><circle cx="${x}" cy="${y}" r="${u*11}" fill="#000b" stroke="${k}" stroke-width="${u*2}" data-h="${h}" style="cursor:grab"/><text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="#fff" font-size="${u*10}" font-weight="700" pointer-events="none">${l}</text></g>`};
  g.style.cursor='default';g.innerHTML=(useVp?dot(s.vpX,s.vpY,'点','vp','#7fd6ff'):'')+(useSh?dot(s.shapeX,s.shapeY,'図','sh','#ff9ad5'):'');
 }
});
