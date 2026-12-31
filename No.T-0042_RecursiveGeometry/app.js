import {createWorkbench,range,choice,toggle,palette,media,note,fmt,samplePicture} from '../No.0000_Home/studio/workbench.js?v=20261231-13';
import {createEngine,RULES,MAX} from './engine.js?v=20261231-13';
import {FINISHES} from '../No.0000_Home/studio/stage3d.js?v=20261229-3';
const {3:_,7:__,...F}=FINISHES,is=(...r)=>s=>r.includes(s.rule),split=s=>RULES[s.rule][1]==='split',solidSplit=['cube','menger','tri','tetra','octa'];
createWorkbench({
 no:'T-0042',file:'RecursiveGeometry',title:'Recursive Geometry',engine:createEngine,
 rates:{speed:'rate',spin:'rate',zoom:'rate'},camera:{min:1.5,max:20},vary:['rule','depth','chance','ratio','ratio2','gap','explode','lift','twist','axis','spin','anim','spreadAngle','copies','finish'],
 defaults:{rule:'panel',depth:6,even:3,chance:.75,ratio:.5,gap:.5,explode:0,lift:1,twist:0,axis:'z',randomTwist:false,hinge:0,uneven:.4,thick:.3,bevel:.4,whole:1,shape:'box',ratio2:.5,branches:2,spreadAngle:32,copies:8,tiltRing:90,sides:4,zoom:1,sway:0,
  anim:'cascade',rest:0,speed:1,spin:0,counter:true,colors:['#1B1E2B','#C8552B','#F2B36B','#F4EDE1'],colorBy:'mixed',finish:1,rough:.35,neon:0,flash:0,shadow:.8,lightYaw:-40,lightPitch:42,enterStyle:'grow',gather:1,dist:5.48},
 sections:[
  ['規則',[choice('rule','くり返す形',Object.fromEntries(Object.entries(RULES).map(([k,v])=>[k,v[0]])),2),range('depth','くり返す深さ',1,12,1,String,s=>s.rule!=='nest'),range('depth','枠の数',4,40,1,String,is('nest')),note((s,api)=>{const M=RULES[s.rule][2];return `いま ${api.engine?.count??0} 個。`+(s.depth>M?`この形の深さは${M}までです。`:'')+((api.engine?.count??0)>=MAX?`上限の${MAX}個に達したので、一部を省いています。`:'')}),
   range('even','必ず分ける深さ',0,8,1,String,s=>s.rule!=='nest'&&s.rule!=='ring'&&s.rule!=='pythagoras'),range('chance','その先を分ける割合',0,1,.05,fmt.pct,s=>s.rule!=='nest'&&s.rule!=='ring'&&s.rule!=='pythagoras'),range('ratio','割る位置のばらつき',0,.9,.05,fmt.or0(fmt.pct),is('panel')),range('ratio2','子の大きさ',.2,.96,.01,fmt.pct,is('satellite','nest','tree')),
   range('branches','枝の数',1,5,1,String,is('tree')),range('spreadAngle','枝の角度',5,85,1,fmt.deg,is('tree','pythagoras')),range('copies','輪の数',3,16,1,String,is('ring')),range('tiltRing','輪の傾き',0,90,5,fmt.or0(fmt.deg),is('ring')),range('sides','枠の角の数',3,8,1,String,is('nest')),
   choice('shape','部品の形',{box:'立方体',ball:'球',oct:'八面体'},3,is('satellite','ring')),range('thick','厚み・太さ',.05,1,.05,fmt.f2,is('panel','tri','nest','tree','pythagoras')),range('bevel','角の丸み',0,2,.1,fmt.or0(fmt.f1)),range('whole','全体の大きさ',.3,3,.05,fmt.x)]],
  ['分解・再構築',[choice('anim','開き方',{cascade:'順に開いて戻る',breathe:'呼吸',still:'開いたまま'},3),range('rest','閉じたときの残り',0,1,.05,fmt.or0(fmt.pct),s=>s.anim!=='still'),range('speed','開閉の速さ',-4,4,.05,fmt.x,s=>s.anim!=='still'),range('uneven','時間のばらつき',0,1,.05,fmt.or0(fmt.pct),s=>s.anim!=='still'),range('explode','離れる距離',0,2,.05,fmt.or0(fmt.f2),s=>!['nest','tree','pythagoras'].includes(s.rule)),range('gap','すき間',0,3,.1,fmt.or0(fmt.f1),split),range('lift','前後にずれる',-3,3,.05,fmt.or0(fmt.sign),is('panel','tri','nest')),range('hinge','末端が扉のように起きる',-90,90,5,fmt.or0(fmt.deg),is('panel'))]],
  ['親子の連動',[note('子は親の回転に乗るので、小さな角度でも深い段ほど大きく動きます。'),range('twist','段ごとのひねり',-180,180,1,fmt.or0(fmt.deg)),choice('axis','ひねる軸',{x:'横',y:'縦',z:'手前',random:'ばらばら'},4,s=>s.twist!==0||s.rule==='nest'),toggle('randomTwist','向きをばらばらにする',s=>s.twist!==0&&s.rule!=='nest'),range('spin','回り続ける速さ',-4,4,.05,fmt.or0(fmt.x),s=>s.rule!=='panel'&&s.rule!=='pythagoras'),toggle('counter','1段おきに逆回転'),range('sway','しなり',0,2,.05,fmt.or0(fmt.f2),is('tree','pythagoras')),range('zoom','奥へ進む速さ',-4,4,.05,fmt.or0(fmt.x),is('nest'))]],
  ['質感・光',[choice('finish','質感',F,3),range('rough','表面の粗さ',.02,1,.02,fmt.pct),range('neon','自発光',0,2,.05,fmt.or0(fmt.f2)),range('flash','先端・前の面の発光',0,3,.05,fmt.or0(fmt.f2)),range('shadow','影',0,1,.05,fmt.or0(fmt.pct)),range('lightYaw','光の向き（横）',-180,180,1,fmt.deg),range('lightPitch','光の向き（縦）',-80,85,1,fmt.deg),{...media('image','色を取る画像・動画',{hint:'部品1つずつに、その場所の色を塗ります。'}),sample:()=>samplePicture(0)}]]],
 themes:[['土と炎',{colors:['#1B1E2B','#C8552B','#F2B36B','#F4EDE1']}],['夜の青',{colors:['#08122E','#1746A2','#4FB7FF','#EAF6FF']}],['石',{colors:['#6E675C','#A39A8C','#D9D2C4','#F1ECE2']}],['森',{colors:['#0E2A22','#1F6B4A','#8CCB5E','#F2FFC9']}],['果実',{colors:['#2B0F2E','#A3195B','#FF6B5E','#FFD39A']}],['電脳',{colors:['#0B0E2E','#5B2BFF','#FF2E93','#00E5FF']}]],
 colorItems:[palette('colors','配色'),choice('colorBy','色の決め方',{mixed:'深さ＋ばらばら',level:'深さ',random:'ばらばら',position:'上下'},2)],
 playItems:[range('loopSec','1周の長さ',2,30,1,fmt.sec,s=>s.play==='loop'),range('inSec','出現の時間',0,10,.1,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,20,.5,fmt.sec,s=>s.play==='once'),range('outSec','消滅の時間',0,10,.1,fmt.sec,s=>s.play==='once'),choice('enterStyle','現れ方・消え方',{grow:'親から順に分かれる',gather:'部品が集まる'},2,s=>s.play==='once')],
 outputs:{depth:['奥行きマップ','手前が白、奥が黒です。']},
 looks:{
  wall:['分かれていく壁',{}],
  facade:['扉だらけの壁',{hinge:55,colors:['#6E675C','#A39A8C','#D9D2C4','#F1ECE2'],finish:0,lift:.3,depth:7,even:5,ratio:.2,gap:.3,anim:'breathe'}],
  cubes:['分解する立方体',{rule:'cube',depth:3,even:1,chance:.7,explode:.55,twist:90,axis:'random',spin:.5,yaw:-28,pitch:22,dist:7,colors:['#08122E','#1746A2','#4FB7FF','#EAF6FF']}],
  sponge:['メンガーの金属',{rule:'menger',depth:3,even:3,explode:.25,gap:0,spin:.5,yaw:-28,pitch:25,dist:6,finish:2,rough:.25,colors:['#8A4A0A','#D89A3A','#FFE6A8'],colorBy:'level',anim:'breathe',bevel:0}],
  triangles:['三角の結晶',{rule:'tri',depth:5,even:3,chance:.7,lift:.9,twist:0,gap:.4,thick:.3,colors:['#0B0E2E','#5B2BFF','#FF2E93','#00E5FF'],colorBy:'random',whole:1.15,yaw:-18,pitch:-12}],
  sierpinski:['四面体の宇宙',{rule:'tetra',depth:5,even:5,explode:.25,gap:0,twist:60,axis:'y',spin:.5,rest:.15,finish:5,yaw:-20,pitch:12,colors:['#2B0F2E','#A3195B','#FF6B5E','#FFD39A'],anim:'breathe',whole:1.2}],
  satellites:['増える衛星',{rule:'satellite',depth:4,even:5,spin:1,shape:'ball',finish:1,yaw:-25,pitch:20,colorBy:'level',flash:.2,colors:['#0E2A22','#1F6B4A','#8CCB5E','#F2FFC9']}],
  tunnel:['終わらない枠',{rule:'nest',depth:30,ratio2:.86,twist:7,anim:'still',lift:.7,thick:.12,finish:4,zoom:1,neon:.2,colors:['#0B0E2E','#5B2BFF','#FF2E93','#00E5FF'],glow:.5,bevel:0}],
  tree:['しなる木',{rule:'tree',depth:9,even:9,ratio2:.76,spreadAngle:28,twist:35,thick:.12,sway:.6,anim:'breathe',rest:.45,colorBy:'level',finish:1,autoCam:'sway',colors:['#5A3A22','#7C8F3A','#C7F07A','#FFFFFF'],whole:1.15}],
  pythagoras:['ピタゴラスの木',{rule:'pythagoras',depth:10,spreadAngle:42,sway:.5,anim:'cascade',thick:.5,colorBy:'level',lightYaw:-30,colors:['#2B0F2E','#A3195B','#FF6B5E','#FFD39A']}],
  orbits:['輪の輪の輪',{rule:'ring',depth:3,copies:10,shape:'ball',tiltRing:90,spin:.6,anim:'breathe',rest:.35,finish:2,rough:.2,yaw:-20,pitch:25,colors:['#1746A2','#4FB7FF','#EAF6FF'],colorBy:'random'}]
 }
});
