import {createWorkbench,range,choice,toggle,palette,note,fmt} from '../No.0000_Home/studio/workbench.js?v=20261231-13';
import {createEngine} from './engine.js?v=20261231-13';
import {FINISHES} from '../No.0000_Home/studio/stage3d.js?v=20261229-3';
const flat=s=>s.space==='flat',solid=s=>!flat(s)||['tube','layers'].includes(s.style),{0:a,1:b,2:c,3:d,4:e,5:f}=FINISHES;
createWorkbench({
 no:'T-0012',file:'DifferentialGrowth',title:'Differential Growth',engine:createEngine,
 rates:{flow:'rate'},sim:true,camera:{min:2,max:20},
 plays:{endless:'育ち続ける',once:'成長→保持→巻き戻し'},keep:['obstacle'],vary:['spacing','thick','smooth','where','rate','colorRepeat','start'],
 defaults:{play:'once',inSec:12,holdSec:2,outSec:4,space:'flat',start:'circle',startSize:12,startCount:9,posX:0,posY:0,spacing:26,speed:3,rate:1,maxNodes:9000,where:'all',repel:1,smooth:.35,jitter:.4,windX:0,windY:0,bound:'frame',obstacle:true,
  style:'line',thick:.42,edge:0,ringGap:12,ringCount:24,layerHeight:1.6,finish:1,rough:.3,neon:0,lightYaw:35,lightPitch:45,colors:['#FF4E6A','#FFC46B','#38D9FF','#6A5CFF'],colorBy:'along',colorRepeat:3,flow:.4,dist:5.48},
 sections:[
  ['空間・はじまりの形',[choice('space','育つ空間',{flat:'平面',sphere:'球の表面',ball:'球の中（立体）'},3),choice('start','はじまりの形',{circle:'円',double:'二重の円',star:'花形',many:'たくさんの円',line:'横一本の線',spiral:'渦巻き',windows:'建物の窓'},3,flat),
   note(s=>s.start==='windows'?'「建物の画像」を読み込むと、黒い部分の輪郭から壁へ向かって育ちます（「見本」でも試せます）。':'',s=>flat(s)&&s.start==='windows'),
   range('startSize','はじまりの大きさ',2,70,1,v=>v+'%'),range('startCount','円の数',2,40,1,String,s=>flat(s)&&s.start==='many'),range('posX','位置（横）',-50,50,1,String,flat),range('posY','位置（縦）',-50,50,1,String,flat)]],
  ['成長',[range('spacing','線の間隔',12,70,1,v=>v+' px'),range('speed','育つ速さ',1,10,1),range('rate','点の増えやすさ',.1,4,.1,fmt.x),range('maxNodes','点の上限',500,30000,500,v=>v.toLocaleString()),
   choice('where','よく伸びる所',{all:'全体',curve:'曲がった所',tip:'外側',patch:'まだら'},4),range('repel','線どうしの反発',.3,2.5,.05,fmt.x),range('smooth','なめらかさ',.05,.8,.01,fmt.f2),range('jitter','ゆらぎ',0,2,.05,fmt.or0(fmt.x)),
   range('windX','流される向き（横）',-3,3,.1,fmt.or0(fmt.f1),flat),range('windY','流される向き（上下）',-3,3,.1,fmt.or0(fmt.f1),flat),choice('bound','育つ範囲',{frame:'画面の中',circle:'円の中',none:'制限なし'},3,flat)]],
  ['見せ方',[choice('style','線の種類',{line:'線',ink:'強弱のある線',dots:'粒',fill:'塗り',rings:'年輪',tube:'立体チューブ',layers:'積み重ね（立体）'},3,flat),range('thick','太さ（間隔に対して）',.05,.98,.01,fmt.pct,s=>!flat(s)||!['fill','rings','layers'].includes(s.style)||s.start==='line'),
   range('edge','ふちの線',0,8,.5,fmt.or0(v=>v+' px'),s=>flat(s)&&['fill','rings'].includes(s.style)),range('ringGap','跡を残す間隔',2,40,1,v=>v+' コマ',s=>flat(s)&&['rings','layers'].includes(s.style)),range('ringCount','跡の数',4,60,1,String,s=>flat(s)&&['rings','layers'].includes(s.style)),range('layerHeight','積み重ねの高さ',.3,4,.1,fmt.f1,s=>flat(s)&&s.style==='layers'),
   note('「積み重ね」は「成長→保持→巻き戻し」で表示します。「育ち続ける」ではチューブになります。',s=>flat(s)&&s.style==='layers'),
   choice('finish','質感',{0:a,1:b,2:c,3:d,4:e,5:f},3,solid),range('rough','表面の粗さ',.02,1,.02,fmt.pct,solid),range('neon','自発光',0,2,.05,fmt.or0(fmt.f2),solid),range('lightYaw','光の向き（横）',-180,180,1,fmt.deg,solid),range('lightPitch','光の向き（縦）',-80,85,1,fmt.deg,solid)]]],
 themes:[['夕焼けの海',{colors:['#FF4E6A','#FFC46B','#38D9FF','#6A5CFF']}],['珊瑚',{colors:['#FFE3D0','#FF8A6B','#D83A56','#5A1846']}],['苔',{colors:['#0E3B2E','#2FA36B','#C7F07A']}],['氷',{colors:['#FFFFFF','#8FE3FF','#2A6BFF']}],['金箔',{colors:['#6B3A08','#E8B04A','#FFF1C2']}],['白',{colors:['#FFFFFF']}]],
 colorItems:[palette('colors','線の配色'),choice('colorBy','色の決め方',{along:'線に沿って',age:'生まれた順',curve:'曲がり具合'},3),range('colorRepeat','色のくり返し',1,20,1,String,s=>s.colorBy==='along'),range('flow','色の流れ',-4,4,.1,fmt.or0(fmt.x),s=>s.colorBy==='along')],
 buildingItems:[toggle('obstacle','黒い部分をよけて育つ')],
 playItems:[range('inSec','育つ時間',2,25,.5,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,10,.5,fmt.sec,s=>s.play==='once'),range('outSec','巻き戻しの時間',0,10,.5,fmt.or0(fmt.sec),s=>s.play==='once')],
 outputs:{depth:['奥行きマップ','手前が白、奥が黒です。立体の見せ方で使います。']},
 looks:{
  maze:['迷路の花',{}],
  coral:['珊瑚の年輪',{style:'rings',colors:['#FFE3D0','#FF8A6B','#D83A56','#5A1846'],start:'star',spacing:38,ringGap:14,ringCount:16,maxNodes:6000}],
  brain:['脳のしわ',{space:'sphere',startSize:35,spacing:34,thick:.95,colors:['#FFE3D0','#FF8A6B','#D83A56'],colorBy:'curve',autoCam:'turn',maxNodes:8000,rough:.4,dist:5}],
  tower:['育つ塔',{style:'layers',spacing:44,maxNodes:2600,speed:2,inSec:12,bound:'circle',lightYaw:-30,lightPitch:35,neon:.25,ringGap:8,ringCount:44,layerHeight:1.5,colors:['#0E3B2E','#2FA36B','#C7F07A'],yaw:25,pitch:-38,dist:6.4,autoCam:'sway',startSize:16}],
  gold:['金の管',{style:'tube',finish:2,colors:['#C8892E','#FFE3A0','#E8B04A'],thick:.8,spacing:34,yaw:-18,pitch:-28,autoCam:'sway',maxNodes:7000,rough:.15}],
  neon:['ネオンの迷宮',{start:'many',startCount:8,startSize:10,thick:.18,colors:['#00E5FF','#7A2BFF','#FF2E93'],glow:.9,spacing:24,maxNodes:12000}],
  tide:['満ちていく線',{start:'line',style:'ink',spacing:24,colorBy:'curve',colors:['#8FE3FF','#2A6BFF','#FFFFFF'],speed:3,maxNodes:14000,thick:.22,rate:1.2,glow:.3}],
  knot:['立体の結び目',{space:'ball',startSize:20,spacing:58,thick:.62,finish:5,colors:['#FFFFFF','#8FE3FF','#C9A2FF'],autoCam:'turn',maxNodes:5000,speed:4,dist:5}],
  cells:['増える島',{style:'fill',start:'many',startCount:14,startSize:8,edge:3,colors:['#0E3B2E','#2FA36B','#C7F07A'],spacing:34,where:'curve',rate:2}],
  facade:['窓から広がる',{start:'windows',spacing:22,thick:.32,colorBy:'age',colors:['#FFFFFF','#FFC46B','#FF4E6A','#4A1A6B'],glow:.35,maxNodes:22000,speed:1,rate:.8}]
 }
});
