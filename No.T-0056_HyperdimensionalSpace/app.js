import {createWorkbench,range,choice,toggle,palette,note,action,fmt} from '../No.0000_Home/studio/workbench.js?v=20261231-11';
import {createEngine,PLANES,STEREO} from './engine.js?v=20261231-11';
import {SHAPES} from './polytopes.js?v=20261231-11';
import {FINISHES} from '../No.0000_Home/studio/stage3d.js?v=20261229-3';
const {3:_,7:__,...F}=FINISHES,four=s=>STEREO.includes(s.shape)||s.dim===4,still={sXY:0,sXZ:0,sYZ:0,sXW:0,sYW:0,sZW:0},gem={edge:.5,vertex:0,faces:'cells',faceFinish:1};
createWorkbench({
 no:'T-0056',file:'HyperdimensionalSpace',title:'Hyperdimensional Space',engine:createEngine,
 rates:{...Object.fromEntries(['XY','XZ','YZ','XW','YW','ZW'].map(k=>['s'+k,'rate'])),high:'rate',cutSpeed:'rate'},camera:{min:1,max:20},vary:['shape','proj','eye','sXY','sXW','sYW','sZW','faces','shrink','colorBy','finish','edge','vertex'],
 defaults:{shape:'cell8',dim:5,sideP:12,sideQ:12,caps:false,proj:'persp',eye:1.9,reach:5,whole:1,...still,sXW:1,sYZ:.5,aXY:0,aXZ:0,aYZ:0,aXW:0,aYW:0,aZW:0,high:.6,tilt:true,
  edge:1.6,vertex:3,thickBy:true,faces:'skin',faceFinish:7,alpha:.55,shrink:0,peel:1,section:false,cut:0,cutMove:.9,cutSpeed:1,cutEdge:1,ghost:true,
  colors:['#1746FF','#38D9FF','#A9ECFF','#FFB86B'],colorBy:'depth',finish:1,rough:.25,neon:.15,pulse:0,shadow:.4,lightYaw:-35,lightPitch:45,enterStyle:'grow',dist:5.48,yaw:-20,pitch:14,glow:.15},
 sections:[
  ['図形',[choice('shape','種類',SHAPES,2),note((s,api)=>api.engine?.info||''),range('dim','次元',3,8,1,v=>v+'次元',s=>['cube','simplex','ortho'].includes(s.shape)),range('sideP','1つめの多角形',3,32,1,v=>v+'角形',s=>s.shape==='duo'),range('sideQ','2つめの多角形',3,32,1,v=>v+'角形',s=>s.shape==='duo'),
   {...toggle('caps','多角形のふたも描く'),when:s=>s.shape==='duo'},note('ふたを描かないと、4次元の球面にのる平らなトーラスだけになります。',s=>s.shape==='duo'&&!s.caps),
   note('頂点は定義どおりの座標から計算しています。すべての辺の長さが等しいことと、頂点−辺＋面−胞＝0になることを確かめてあります。',s=>STEREO.includes(s.shape)),range('whole','全体の大きさ',.3,3,.05,fmt.x)]],
  ['4次元の回転',[note('4次元では、軸ではなく「2本の軸がつくる平面」の中で回ります。Wを含む3つが、4次元目へ向かう回転です。'),...PLANES.map(([n])=>range('s'+n,`${n}の回転の速さ`,-4,4,.05,fmt.or0(fmt.x))),range('high','5次元目から先の回転',-4,4,.05,fmt.or0(fmt.x),s=>!four(s)),
   action('二重回転（すべての点が円を描く）',api=>api.set({...still,sXY:1,sZW:1})),action('4次元目の回転だけにする',api=>api.set({...still,sXW:1})),toggle('tilt','最初に少し傾ける')]],
  ['止めた角度',PLANES.map(([n])=>range('a'+n,`${n}の角度`,-180,180,1,fmt.or0(fmt.deg)))],
  ['射影と断面',[choice('proj','3次元への写し方',{persp:'透視射影',ortho:'平行射影',stereo:'立体射影（曲線）'},3),note('立体射影は、4次元の球面に描いた図形を写します。辺が円弧になります。4次元の図形だけで使えます。',s=>s.proj==='stereo'),range('eye','4次元の視点の近さ',1.05,8,.05,fmt.f2,s=>s.proj==='persp'),
   range('reach','見せる広さ',1.5,13,.1,fmt.f1,s=>s.proj==='stereo'&&four(s)),
   {...toggle('section','3次元の空間で切った断面'),when:four},note('立体を平面で切ると切り口が平面図形になるように、4次元の図形を3次元空間で切ると、切り口は立体になります。',s=>s.section&&four(s)),range('cut','切る位置',-1,1,.01,fmt.sign,s=>s.section&&four(s)),range('cutMove','切る位置の動き',0,1,.05,fmt.or0(fmt.f2),s=>s.section&&four(s)),range('cutSpeed','動く速さ',.1,4,.1,fmt.x,s=>s.section&&four(s)&&s.cutMove>0),range('cutEdge','切り口の線',0,5,.1,fmt.or0(fmt.f1),s=>s.section&&four(s)),{...toggle('ghost','元の骨組みも見せる'),when:s=>s.section&&four(s)}]],
  ['頂点・辺・面',[range('vertex','頂点の大きさ',0,10,.1,fmt.or0(fmt.f1)),range('edge','辺の太さ',0,8,.1,fmt.or0(fmt.f1)),toggle('thickBy','4次元の遠近を太さに出す'),choice('faces','面の見せ方',{none:'なし',skin:'面',cells:'胞（立体）'},3,s=>!(s.section&&four(s))),note('胞は、この図形を囲む立体です。4次元の図形でだけ使えます。',s=>s.faces==='cells'&&!s.section),
   choice('faceFinish','面の質感',FINISHES,3),range('alpha','面の濃さ',.05,1,.05,fmt.pct,s=>[3,7].includes(Number(s.faceFinish))),range('shrink','面・胞のすき間',0,.9,.01,fmt.or0(fmt.pct)),range('peel','見せる胞の割合',.05,1,.01,fmt.pct,s=>s.faces==='cells'&&!s.section)]],
  ['質感・光',[choice('finish','頂点と辺の質感',F,3),range('rough','表面の粗さ',.02,1,.02,fmt.pct),range('neon','自発光',0,2,.05,fmt.or0(fmt.f2)),range('pulse','明滅',0,2,.05,fmt.or0(fmt.f2)),range('shadow','影',0,1,.05,fmt.or0(fmt.pct)),range('lightYaw','光の向き（横）',-180,180,1,fmt.deg),range('lightPitch','光の向き（縦）',-80,85,1,fmt.deg)]]],
 themes:[['氷',{colors:['#1746FF','#38D9FF','#A9ECFF','#FFB86B']}],['夕焼け',{colors:['#3D1A8F','#FF2E63','#FFC46B','#FFF3C4']}],['電脳',{colors:['#5B2BFF','#FF2E93','#00E5FF']}],['金',{colors:['#8A4A0A','#F2B33D','#FFF6D8']}],['森',{colors:['#0F6B4A','#8CCB5E','#F4FFF1']}],['虹',{colors:['#FF3D5E','#FFB347','#5BE08A','#38B6FF','#8A5CFF']}],['白',{colors:['#FFFFFF']}]],
 colorItems:[palette('colors','配色'),choice('colorBy','色の決め方',{depth:'4次元目の奥行き',order:'元の位置',hopf:'ホップ束',mixed:'ばらばら'},2),note('ホップ束は、4次元の球面を、互いにからみ合う円に分ける色分けです。二重回転と合わせると、色が円に沿って流れます。',s=>s.colorBy==='hopf')],
 playItems:[range('loopSec','1周の長さ',2,30,1,fmt.sec,s=>s.play==='loop'),range('inSec','出現の時間',0,10,.1,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,20,.5,fmt.sec,s=>s.play==='once'),range('outSec','消滅の時間',0,10,.1,fmt.sec,s=>s.play==='once'),choice('enterStyle','現れ方・消え方',{grow:'端から組み上がる',dims:'次元が1つずつ増える',fade:'全体が育つ'},3,s=>s.play==='once'),note('「次元が1つずつ増える」は、点→線→面→立体→高次元の順に広がります。',s=>s.play==='once'&&s.enterStyle==='dims')],
 outputs:{depth:['奥行きマップ','手前が白、奥が黒です。']},
 looks:{
  tesseract:['超立方体',{}],
  cell24:['24胞体の結晶',{shape:'cell24',eye:2.2,edge:1,vertex:2.2,colors:['#5B2BFF','#FF2E93','#00E5FF'],alpha:.4,sXW:.6,sYW:.4,sYZ:0,faceFinish:3}],
  cell120:['120胞体の骨組み',{shape:'cell120',faces:'none',edge:.9,vertex:1.4,eye:1.6,colors:['#8A4A0A','#F2B33D','#FFF6D8'],finish:2,sXW:.5,sYZ:.3,neon:.1}],
  cell600:['600胞体の光',{shape:'cell600',faces:'none',edge:.6,vertex:1.6,eye:1.5,finish:4,neon:.15,glow:.7,colors:['#3D1A8F','#FF2E63','#FFC46B'],sXW:.5,sYZ:.3}],
  dodeca:['ばらける十二面体',{shape:'cell120',...gem,edge:0,shrink:.35,eye:1.5,peel:.5,whole:1.25,colors:['#0F6B4A','#8CCB5E','#F4FFF1'],sXW:0,sYW:0,sYZ:0,sXZ:.8,aXW:0,colorBy:'order',faceFinish:1,neon:.05}],
  bubbles:['泡のような立体射影',{shape:'cell120',proj:'stereo',faces:'none',edge:1.1,vertex:0,colors:['#FF3D5E','#FFB347','#5BE08A','#38B6FF','#8A5CFF'],colorBy:'hopf',...still,sXY:.6,sZW:.6,finish:1,whole:.9}],
  soap:['しゃぼんの24胞体',{shape:'cell24',proj:'stereo',faces:'skin',faceFinish:7,alpha:.9,edge:1.1,vertex:2,colorBy:'hopf',colors:['#5B2BFF','#FF2E93','#FFB86B','#00E5FF'],...still,sXW:.6,sYZ:.6,reach:4,whole:.8}],
  torus:['からみ合うトーラス',{shape:'duo',sideP:28,sideQ:28,proj:'stereo',faces:'skin',faceFinish:5,shrink:.18,edge:0,vertex:0,colorBy:'hopf',colors:['#FF3D5E','#FFB347','#5BE08A','#38B6FF','#8A5CFF'],...still,sXW:.6,sXY:.5,whole:.8,reach:5,shadow:.7}],
  slice:['切り口の変身',{shape:'cell120',section:true,ghost:false,colorBy:'mixed',faceFinish:1,neon:0,shrink:.03,cutEdge:.8,colors:['#3D1A8F','#FF2E63','#FFC46B'],...still,sXZ:.4,sXW:.4,whole:1.15,shadow:.7}],
  slice600:['骨組みの中の断面',{shape:'cell8',section:true,ghost:true,colorBy:'mixed',faceFinish:1,cutEdge:1.6,colors:['#1746FF','#38D9FF','#A9ECFF','#FFB86B'],proj:'ortho',edge:1.4,vertex:2,...still,sXW:.5,sXZ:.3,whole:1.3,shadow:.6}],
  cube7:['7次元の立方体',{shape:'cube',dim:7,faces:'none',edge:.45,vertex:1.4,eye:2.4,finish:4,neon:.5,glow:.6,colors:['#5B2BFF','#FF2E93','#00E5FF'],sXW:.5,sYZ:.3,high:.6}]
 }
});
