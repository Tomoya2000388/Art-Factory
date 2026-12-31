import {createWorkbench,range,choice,toggle,palette,color,media,note,fmt} from '../No.0000_Home/studio/workbench.js?v=20261231-14';
import {createEngine} from './engine.js?v=20261231-14';
const flat=s=>s.space==='flat';
createWorkbench({
 no:'T-0017',file:'OrganicNetwork',title:'Organic Network',engine:createEngine,
 rates:{swaySpeed:'rate',pulseSpeed:'rate'},camera:{min:1.5,max:16},keep:['obstacle'],vary:['wander','angle','thick','pulseGap','colorBy','stiff'],
 defaults:{play:'once',inSec:7,holdSec:4,outSec:3,space:'flat',food:'fill',nutrients:5000,from:'center',seeds:5,step:2.8,reach:45,kill:4,wander:.3,angle:35,stiff:.35,gravity:0,murray:2.4,join:0,maxNodes:26000,obstacle:true,
  thick:4,thin:3,look:'tube',shine:.6,neon:0,colors:['#FF9A5C','#FFE3B0','#FFFFFF'],colorBy:'distance',pulse:.8,pulseSpeed:.6,pulseGap:1.6,pulseRandom:true,pulseColor:'#8FE3FF',dot:0,rootSize:0,rootGlow:0,sway:.15,swaySpeed:.5,ease:false,exitStyle:'tips',lightYaw:-30,lightPitch:45,dist:5.48},
 sections:[
  ['空間・栄養源',[choice('space','育つ空間',{flat:'平面',ball:'球の中',shell:'球の表面',tree:'立体の木'},4),choice('food','栄養源の並べ方',{fill:'全体',ring:'三重の輪',blobs:'かたまり',crown:'木の樹冠'},4,flat),range('nutrients','栄養源の数',200,8000,100,v=>v.toLocaleString()),
   media('food','栄養源の画像（明るい所へ育つ）',{video:false,hint:'ロゴや文字の透過PNGを入れると、その形へ枝が伸びます。'},flat),
   choice('from','伸びはじめる所',{center:'中心',bottom:'下から',top:'上から',sides:'左右から',edges:'画面の周り',random:'ばらばら',windows:'建物の窓'},4,s=>s.space!=='tree'),range('seeds','伸びはじめの数',1,80,1,String,s=>s.space!=='tree'),
   note('「建物の窓」は、建物の透過PNGを読み込むと、黒い部分の縁から伸びます。',s=>flat(s)&&s.from==='windows')]],
  ['枝の伸び方',[range('step','1歩の長さ（細かさ）',1.5,8,.1,fmt.f1),range('reach','栄養を感じる距離',8,150,1),range('kill','栄養源に届いたとみなす距離',2,30,.5,fmt.f1),range('angle','枝分かれの角度',0,90,1,fmt.deg),range('stiff','まっすぐさ',0,2,.05,fmt.f2),range('wander','さまよい',0,1.5,.05,fmt.or0(fmt.f2)),range('gravity','重力（下へ／上へ）',-3,3,.1,fmt.or0(fmt.sign)),range('join','枝先をつなぐ（網目）',0,30,1,fmt.or0(String)),range('maxNodes','節の上限',1000,30000,500,v=>v.toLocaleString())]],
  ['太さ・質感',[range('thick','幹の太さ',.2,16,.1,fmt.f1),range('thin','枝先の太さ',.5,15,.5,fmt.f1),range('murray','太さの受け継ぎ（小さいほど幹が太い）',1.5,4,.1,fmt.f1),choice('look','質感',{tube:'立体',flat:'平塗り',soft:'やわらかい'},3),range('shine','つや',0,1.5,.05,fmt.or0(fmt.f2),s=>s.look==='tube'),range('neon','自発光',0,2,.05,fmt.or0(fmt.f2)),range('lightYaw','光の向き（横）',-180,180,1,fmt.deg,s=>s.look==='tube'),range('lightPitch','光の向き（縦）',-80,85,1,fmt.deg,s=>s.look==='tube')]],
  ['流れる光・動き',[range('pulse','流れる光',0,2,.05,fmt.or0(fmt.f2)),range('pulseSpeed','光の速さ',-3,3,.05,fmt.x,s=>s.pulse>0),range('pulseGap','光の間隔',.3,6,.1,fmt.f1,s=>s.pulse>0),toggle('pulseRandom','光る時をばらばらにする',s=>s.pulse>0),range('dot','栄養源の粒',0,4,.1,fmt.or0(fmt.f1)),range('rootSize','根元の玉（細胞体）',0,40,1,fmt.or0(String)),range('rootGlow','根元の光',0,2,.05,fmt.or0(fmt.f2)),range('sway','ゆらめき',0,2,.05,fmt.or0(fmt.f2)),range('swaySpeed','ゆらめきの速さ',0,3,.1,fmt.x,s=>s.sway>0)]]],
 themes:[['血管',{colors:['#7A0A14','#E8303A','#FF9A8A'],pulseColor:'#FFE0D0'}],['神経',{colors:['#FF9A5C','#FFE3B0','#FFFFFF'],pulseColor:'#8FE3FF'}],['菌糸',{colors:['#FFFFFF','#CDE7E0','#5CC7A8'],pulseColor:'#B4FF6A'}],['葉脈',{colors:['#1C6B3A','#8FE36B','#F2FFC9'],pulseColor:'#FFFFFF'}],['稲妻',{colors:['#FFFFFF','#8FB8FF','#5A3BFF'],pulseColor:'#FFFFFF'}],['黄金',{colors:['#8A5208','#FFD36B','#FFF6D6'],pulseColor:'#FFFFFF'}]],
 colorItems:[palette('colors','枝の配色'),choice('colorBy','色の決め方',{distance:'根元から先へ',birth:'育った順',root:'株ごと',thick:'太さ'},4),color('pulseColor','流れる光・粒の色')],
 buildingItems:[toggle('obstacle','黒い部分をよけて伸びる')],
 playItems:[range('loopSec','1周の長さ',3,30,1,fmt.sec,s=>s.play==='loop'),note('「ループ」は育ちきった姿で、光とゆらめきだけがつながって動きます。',s=>s.play==='loop'),range('inSec','育つ時間',.5,20,.5,fmt.sec,s=>s.play!=='loop'),toggle('ease','ゆっくり始めてゆっくり止まる',s=>s.play!=='loop'),range('holdSec','見せる時間',0,20,.5,fmt.sec,s=>s.play==='once'),range('outSec','退場の時間',0,10,.5,fmt.or0(fmt.sec),s=>s.play==='once'),choice('exitStyle','退場のしかた',{tips:'枝先から縮む',root:'根元から消える',thin:'細くなる'},3,s=>s.play==='once'&&s.outSec>0)],
 outputs:{depth:['奥行きマップ','手前が白、奥が黒です。立体の空間で使います。']},
 looks:{
  neuron:['神経細胞',{from:'random',seeds:9,rootSize:16,rootGlow:.6,thick:4,nutrients:4200,reach:60,wander:.45,glow:.6,murray:2}],
  vessel:['血管',{from:'sides',seeds:6,colors:['#7A0A14','#E8303A','#FF9A8A'],pulseColor:'#FFE0D0',thick:8,thin:1.6,murray:2.2,nutrients:7000,kill:3.2,step:2.4,join:6,pulseGap:1,pulse:.6,stiff:.6}],
  hypha:['菌糸の網',{from:'random',seeds:22,look:'flat',thick:1.4,thin:2.5,colors:['#FFFFFF','#CDE7E0','#5CC7A8'],pulseColor:'#B4FF6A',join:14,wander:.5,nutrients:7500,kill:3,step:2.2,glow:.6,dot:.5,colorBy:'birth'}],
  root:['根',{from:'top',seeds:7,colors:['#8A5A34','#D9B083','#FFF1DC'],pulse:0,gravity:1,thick:9,thin:2.5,wander:.5,nutrients:4200,murray:2,angle:45}],
  bolt:['稲妻',{from:'top',seeds:2,food:'blobs',look:'flat',colors:['#FFFFFF','#8FB8FF','#5A3BFF'],thick:2.4,thin:2,step:5,wander:.75,reach:150,nutrients:900,kill:9,gravity:.6,glow:1.1,inSec:.8,holdSec:.6,outSec:.6,exitStyle:'thin',pulse:1,pulseColor:'#FFFFFF',sway:0}],
  leaf:['葉脈',{from:'bottom',seeds:1,colors:['#1C6B3A','#8FE36B','#F2FFC9'],pulseColor:'#FFFFFF',thick:7,thin:2,join:16,nutrients:8000,kill:3,reach:30,step:2,stiff:.8,wander:.05,murray:2.1}],
  tree:['光る立体の木',{space:'tree',colors:['#8A5208','#FFD36B','#FFF6D6'],pulseColor:'#FFFFFF',thick:14,thin:4,nutrients:4000,reach:70,kill:7,step:4,murray:2,autoCam:'turn',dist:6.4,glow:.3,neon:.2,dot:1.2,pitch:6}],
  brain:['球の神経網',{space:'ball',from:'center',seeds:1,thick:6,nutrients:7000,reach:50,kill:7,step:3.5,colors:['#5A3BFF','#38D9FF','#FFFFFF'],pulseColor:'#FF4FA3',pulse:1.4,autoCam:'turn',dist:6,glow:.5}],
  planet:['惑星をおおう',{space:'shell',from:'random',seeds:8,colors:['#1C6B3A','#8FE36B','#F2FFC9'],pulseColor:'#FFFFFF',join:8,kill:4,thick:4,autoCam:'turn',dist:5.6,nutrients:5000}],
  facade:['窓から這う',{from:'windows',seeds:60,thick:3.4,thin:2.4,colors:['#8A5208','#FFD36B','#FFF6D6'],pulseColor:'#FFFFFF',nutrients:8000,kill:2.6,reach:30,step:1.9,join:4,glow:.7,colorBy:'birth'}]
 }
});
