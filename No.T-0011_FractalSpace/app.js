import {createWorkbench,range,choice,toggle,palette,note,fmt} from '../No.0000_Home/studio/workbench.js?v=20261231-13';
import {createEngine,SHAPES} from './engine.js?v=20261231-13';
const KIFS=['menger','tetra'],has=(...k)=>s=>k.includes(s.shape)||k.includes(s.shape2);
createWorkbench({
 no:'T-0011',file:'FractalSpace',title:'Fractal Space',engine:createEngine,
 rates:{animSec:'period',morphSec:'period',speed:'rate',hueSpeed:'rate',roll:'rate'},camera:{min:1.2,max:12},
 keep:['auto','aa'],vary:['power','boxScale','kScale','rx','ry','jx','jy','jz','colorSpread','finish','animAmt','hue'],
 defaults:{shape:'bulb',shape2:'julia',mode:'object',morph:0,morphAuto:false,morphSec:12,power:8,boxScale:-1.6,kScale:3,fold:1,rx:0,ry:0,jx:-.2,jy:.6,jz:.2,jw:.2,twist:0,iters:7,animAmt:.25,animSec:12,
  speed:.4,cell:2.6,hole:.55,wide:1,roll:0,finish:0,colors:['#0B1E52','#2F7BFF','#FFC46B','#FF4E6A'],colorShift:0,colorSpread:1.2,hueSpeed:0,shine:.5,halo:.35,ao:1,shadow:.7,fog:0,lightYaw:40,lightPitch:45,detail:.9,steps:140,auto:true,aa:1,dist:4.2,yaw:20,pitch:12,autoCam:'turn',camSec:20},
 sections:[
  ['形',[choice('shape','フラクタル',SHAPES,2),range('iters','細かさ（反復の回数）',3,12,1),
   range('power','べき（花びらの数）',2,12,.1,fmt.f1,has('bulb')),range('boxScale','箱の倍率',-2.6,-1.2,.02,fmt.f2,has('box')),
   range('kScale','縮小の比率',2,3.4,.02,fmt.f2,has(...KIFS)),range('fold','折りたたみの位置',.6,1.4,.01,fmt.f2,has(...KIFS,'apollo')),range('rx','折りの傾き（縦）',-45,45,1,fmt.deg,has(...KIFS)),range('ry','折りの傾き（横）',-45,45,1,fmt.deg,has(...KIFS)),
   range('jx','定数 X',-1,1,.01,fmt.f2,has('julia')),range('jy','定数 Y',-1,1,.01,fmt.f2,has('julia')),range('jz','定数 Z',-1,1,.01,fmt.f2,has('julia')),range('twist','ねじり',-1.5,1.5,.05,fmt.or0(fmt.f2))]],
  ['変形・遷移',[range('animAmt','形のゆらぎ',0,1,.02,fmt.or0(fmt.pct)),range('animSec','ゆらぎの1周',4,40,1,fmt.sec,s=>s.animAmt>0),
   choice('shape2','遷移先の形',SHAPES,2),toggle('morphAuto','2つの形を行き来する'),range('morph','遷移の量',0,1,.01,fmt.or0(fmt.pct),s=>!s.morphAuto),range('morphSec','1往復の時間',4,40,1,fmt.sec,s=>s.morphAuto)]],
  ['空間・飛行',[choice('mode','見せ方',{object:'外から眺める',flight:'中を飛ぶ',zoom:'無限ズーム'},3),range('speed','進む速さ',-2,2,.05,fmt.or0(fmt.x,'停止'),s=>s.mode!=='object'),
   range('cell','並ぶ間隔',1.6,6,.05,fmt.f2,s=>s.mode==='flight'&&!(s.shape==='apollo'&&s.shape2==='apollo')),range('hole','中央の開き',.1,1.4,.05,fmt.f2,s=>s.mode==='zoom'),range('roll','画面の回転',-2,2,.05,fmt.or0(fmt.x)),range('wide','広角',.6,2.2,.05,fmt.x),range('fog','奥の霞み',0,1.5,.05,fmt.or0(fmt.f2)),
   note('「中を飛ぶ」は同じ空間を格子状に繰り返すため、終わりがありません。「ループ」でも継ぎ目なくつながります。',s=>s.mode==='flight'),note('「無限ズーム」は、同じ形を3倍ずつの入れ子にして近づき続けます。',s=>s.mode==='zoom')]],
  ['質感・光',[choice('finish','質感',{0:'石',1:'金属',2:'ネオン',3:'アニメ'},4),range('shine','ハイライト',0,2,.05,fmt.or0(fmt.f2)),range('halo','ふちの光',0,2,.05,fmt.or0(fmt.f2)),range('ao','くぼみの暗さ',0,1,.05,fmt.pct),range('shadow','影',0,1,.05,fmt.or0(fmt.pct)),range('lightYaw','光の向き（横）',-180,180,1,fmt.deg),range('lightPitch','光の向き（縦）',-80,85,1,fmt.deg)]],
  ['画質',[range('detail','輪郭の細かさ（小さいほど精細）',.3,4,.1,fmt.f1),range('steps','計算の深さ',60,260,10),toggle('auto','プレビューを自動で軽くする'),choice('aa','書き出しの画質',{1:'標準',1.5:'高い（重い）'},2),note('プレビューが粗く見えても、録画・PNGは「書き出しの画質」で描きます。')]]],
 themes:[['深海と朝日',{colors:['#0B1E52','#2F7BFF','#FFC46B','#FF4E6A']}],['黄金',{colors:['#2A1200','#B8741A','#FFE08A','#6B2A08']}],['氷',{colors:['#0A2540','#4FB8E8','#EAFBFF','#7E8CFF']}],['溶岩',{colors:['#120304','#8E1010','#FF6A00','#FFE27A']}],['オーロラ',{colors:['#04261F','#12B886','#B4F461','#6A5CFF']}],['白亜',{colors:['#D8D3C8','#FFFFFF','#A9B4C2','#F3E9D8']}]],
 colorItems:[palette('colors','配色（くり返し）'),range('colorSpread','色の幅',.2,5,.05,fmt.f2),range('colorShift','色をずらす',0,1,.01,fmt.f2),range('hueSpeed','色の流れ',-3,3,.1,fmt.or0(fmt.x))],
 outputs:{depth:['奥行きマップ','手前が白、奥が黒です。After Effectsで奥行きを使ったぼかしなどに使えます。']},
 looks:{
  bulb:['マンデルバルブ',{}],
  cathedral:['黄金の大聖堂',{shape:'box',boxScale:-1.74,finish:1,colors:['#2A1200','#B8741A','#FFE08A','#6B2A08'],mode:'flight',cell:2.1,fog:.35,speed:.3,iters:7,animAmt:.1,colorSpread:1.6,autoCam:'off',yaw:0,pitch:0,wide:1.3,glow:.25}],
  apollo:['アポロニウスの回廊',{shape:'apollo',shape2:'apollo',mode:'flight',iters:8,fold:1.02,speed:.2,fog:.22,shine:1,colorSpread:2.2,colors:['#04261F','#12B886','#B4F461','#6A5CFF'],animAmt:.3,autoCam:'off',yaw:0,pitch:0,wide:1.3,halo:.5}],
  zoom:['無限ズーム',{shape:'menger',mode:'zoom',iters:6,rx:6,ry:4,shadow:.6,speed:.35,hole:.45,roll:.2,wide:1.2,colorSpread:1,colors:['#120304','#8E1010','#FF6A00','#FFE27A'],glow:.3,autoCam:'off',yaw:0,pitch:0,animAmt:.15}],
  menger:['ゆがむメンガー',{shape:'menger',rx:0,ry:0,iters:6,animAmt:.22,colors:['#8A7A66','#E9DCC2','#5F7C99','#C98A5A'],shadow:.9,dist:5.6,yaw:35,pitch:22,halo:.1,colorSpread:1.6}],
  julia:['液体のジュリア',{shape:'julia',finish:1,colors:['#0A2540','#4FB8E8','#EAFBFF','#7E8CFF'],animAmt:.7,iters:8,dist:4,colorSpread:.8}],
  coral:['結晶の樹',{shape:'tetra',kScale:2.96,rx:4,ry:-6,animAmt:.4,iters:8,colors:['#FF4E6A','#FFC46B','#7A2BFF'],dist:4.6}],
  neon:['ネオンの遺跡',{shape:'menger',finish:2,rx:20,ry:0,iters:6,mode:'flight',cell:2.4,speed:.35,colors:['#00E5FF','#7A2BFF','#FF2E93'],glow:.6,fog:.4,autoCam:'off',yaw:0,pitch:0,wide:1.4,halo:.2,shadow:0}],
  morph:['うつろう形',{shape:'bulb',shape2:'box',morphAuto:true,morphSec:14,colors:['#04261F','#12B886','#B4F461','#6A5CFF']}],
  swarm:['フラクタルの星群',{shape:'julia',mode:'flight',cell:3.2,speed:.5,fog:.3,colors:['#0B1E52','#2F7BFF','#FFC46B','#FF4E6A'],animAmt:.5,autoCam:'off',yaw:0,pitch:0}]
 }
});
