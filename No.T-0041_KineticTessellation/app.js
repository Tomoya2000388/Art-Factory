import {createWorkbench,range,choice,toggle,palette,color,media,note,fmt,samplePicture} from '../No.0000_Home/studio/workbench.js?v=20261231-13';
import {createEngine,TILES} from './engine.js?v=20261231-13';
import {FINISHES} from '../No.0000_Home/studio/stage3d.js?v=20261229-3';
const {3:_,7:__,...F}=FINISHES;
createWorkbench({
 no:'T-0041',file:'KineticTessellation',title:'Kinetic Tessellation',engine:createEngine,
 rates:{speed:'rate'},camera:{min:2,max:20},vary:['tile','split','motion','rows','angle','axis','wave','spread','curve','finish','lift','twist'],
 defaults:{tile:'square',rows:9,split:'whole',gap:.4,thick:.12,bevel:.6,motion:'rotate',angle:180,hinge:'center',axis:90,alternate:false,twist:0,lift:0,scatter:0,shrink:0,part:0,partLag:0,
  wave:'line',waveDir:0,originX:0,originY:0,spread:1.2,speed:1,curve:'step',hold:.5,colors:['#F4F1EA','#D9D3C7'],backColors:['#1D4ED8','#38D9FF'],colorBy:'tile',finish:1,rough:.3,neon:0,flash:0,backGlow:.1,plate:false,plateColor:'#FF9A2E',plateGlow:1,shadow:.8,lightYaw:-40,lightPitch:40,enterStyle:'flip',enterOrder:'wave',stagger:1.5,dist:5.48},
 sections:[
  ['タイル',[choice('tile','形',Object.fromEntries(Object.entries(TILES).map(([k,v])=>[k,v[0]])),2),range('rows','縦に並ぶ数（細かさ）',2,24,1),choice('split','1枚の分け方',{whole:'分けない',half:'両開き',petal:'花びら',iris:'絞り'},4),range('gap','すき間',0,4,.1,fmt.f1),range('thick','厚み',.02,1,.02,fmt.f2),range('bevel','角の丸み',0,2,.1,fmt.or0(fmt.f1))]],
  ['変形',[choice('motion','動き',{rotate:'回転・開閉',auxetic:'角でつながる回転',none:'回転なし'},3),range('angle','回転の角度',0,360,5,fmt.deg,s=>s.motion!=='none'),
   choice('hinge','回転軸の位置',{center:'中心',0:'辺 1',1:'辺 2',2:'辺 3'},4,s=>s.motion==='rotate'&&s.split==='whole'),range('axis','回転軸の向き',0,180,5,fmt.deg,s=>s.motion==='rotate'&&s.split==='whole'&&s.hinge==='center'),note('「角でつながる回転」は、となりと角がつながったまま回り、すき間が開閉します。四角形は45°、三角形は60°で開ききります。',s=>s.motion==='auxetic'),
   toggle('alternate','互い違いに逆向き'),range('partLag','分けた面の時間差',0,3,.1,fmt.or0(fmt.f1),s=>s.split!=='whole'),range('part','分けた面を離す',0,1,.05,fmt.or0(fmt.f2),s=>s.split!=='whole'),range('lift','押し出し',-2,3,.05,fmt.or0(fmt.sign)),range('twist','面内のひねり',-180,180,5,fmt.or0(fmt.deg)),range('shrink','縮む',0,1,.05,fmt.or0(fmt.pct),s=>s.motion!=='auxetic'),range('scatter','外へ分離',0,2,.05,fmt.or0(fmt.f2))]],
  ['波の伝わり方',[choice('wave','伝わり方',{line:'一方向',ring:'円',square:'四角',spiral:'渦',cells:'まだら',random:'ばらばら',same:'同時'},4),range('waveDir','向き',-180,180,5,fmt.deg,s=>s.wave==='line'),range('originX','中心（横）',-50,50,1,String,s=>['ring','square','spiral'].includes(s.wave)),range('originY','中心（縦）',-50,50,1,String,s=>['ring','square','spiral'].includes(s.wave)),range('spread','波の数・遅れ',0,5,.1,fmt.f1),range('speed','速さ',-4,4,.05,fmt.x),choice('curve','動き方',{step:'止まりながら',sine:'なめらか',spin:'回り続ける'},3),range('hold','止まる長さ',0,1,.05,fmt.pct,s=>s.curve==='step')]],
  ['質感・光',[choice('finish','質感',F,3),range('rough','表面の粗さ',.02,1,.02,fmt.pct),range('neon','自発光',0,2,.05,fmt.or0(fmt.f2)),range('flash','動いた所を光らせる',0,3,.05,fmt.or0(fmt.f2)),range('backGlow','裏面の発光',0,2,.05,fmt.or0(fmt.f2)),toggle('plate','奥の光る面'),{...color('plateColor','奥の面の色'),when:s=>s.plate},range('plateGlow','奥の面の明るさ',0,2,.05,fmt.f2,s=>s.plate),range('shadow','影',0,1,.05,fmt.or0(fmt.pct)),range('lightYaw','光の向き（横）',-180,180,1,fmt.deg),range('lightPitch','光の向き（縦）',-80,85,1,fmt.deg)]],
  ['画像でモザイク',[{...media('front','表の画像・動画',{hint:'1枚ごとに、この絵の色を塗ります。'}),sample:()=>samplePicture(0)},{...media('back','裏の画像・動画',{hint:'裏返ると、この絵に変わります。'}),sample:()=>samplePicture(1)}]]],
 themes:[['白と青',{colors:['#F4F1EA','#D9D3C7'],backColors:['#1D4ED8','#38D9FF']}],['黒と金',{colors:['#17171A','#2A2A30'],backColors:['#B8741A','#FFE08A']}],['夕焼け',{colors:['#3D1A4F','#7A2B5C'],backColors:['#FF5D73','#FFC46B']}],['森',{colors:['#123A2C','#1F6B4A'],backColors:['#C7F07A','#F2FFC9']}],['石',{colors:['#B9B0A2','#D9D2C4','#A39A8C'],backColors:['#7A7266','#E9E2D4']}],['電脳',{colors:['#0B0E2E','#1B2A78'],backColors:['#FF2E93','#00E5FF']}]],
 colorItems:[palette('colors','表の配色'),palette('backColors','裏の配色'),choice('colorBy','色の決め方',{tile:'互い違い',random:'ばらばら',position:'上下',wave:'動きに合わせる'},4)],
 playItems:[range('loopSec','1周の長さ',2,30,1,fmt.sec,s=>s.play==='loop'),range('inSec','出現の時間',0,10,.1,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,20,.5,fmt.sec,s=>s.play==='once'),range('outSec','消滅の時間',0,10,.1,fmt.sec,s=>s.play==='once'),choice('enterStyle','現れ方・消え方',{flip:'裏返る',scale:'大きくなる',fly:'手前から飛ぶ'},3,s=>s.play==='once'),choice('enterOrder','順番',{wave:'波と同じ',same:'同時'},2,s=>s.play==='once'),range('stagger','時間差',0,5,.1,fmt.f1,s=>s.play==='once')],
 outputs:{depth:['奥行きマップ','手前が白、奥が黒です。']},
 looks:{
  flip:['裏返る壁',{}],
  auxetic:['角でつながる四角',{motion:'auxetic',angle:45,wave:'ring',curve:'sine',colors:['#17171A','#2A2A30'],plate:true,plateColor:'#FF9A2E',gap:0,rows:10,spread:1.5,thick:.2,glow:.3}],
  bloom:['花開く三角',{tile:'tri',split:'petal',angle:115,wave:'ring',colors:['#3D1A4F','#7A2B5C'],backColors:['#FF5D73','#FFC46B'],plate:true,plateColor:'#FFC46B',rows:7,partLag:.6,yaw:-14,pitch:-22,autoCam:'sway',dist:6}],
  hexagon:['六角の花びら',{tile:'hex',split:'petal',angle:135,wave:'spiral',colors:['#123A2C','#1F6B4A'],backColors:['#C7F07A','#F2FFC9'],plate:true,plateColor:'#EAFFB0',rows:6,partLag:1.4,spread:1}],
  cubes:['浮き上がる立方体',{tile:'rhomb',motion:'none',lift:.9,wave:'cells',curve:'sine',colors:['#4B5A78','#8FA3C8','#E9EEF8'],backColors:['#4B5A78','#8FA3C8','#E9EEF8'],finish:0,rows:8,thick:.6,shadow:.5,gap:.1,spread:2}],
  gate:['両開きの扉',{split:'half',angle:110,wave:'square',rows:5,colors:['#B9B0A2','#D9D2C4','#A39A8C'],plate:true,plateColor:'#FFC46B',gap:.3,glow:.2,backColors:['#7A7266','#E9E2D4'],hold:.7}],
  iris:['絞りの壁',{tile:'hex',split:'iris',angle:120,motion:'open',wave:'ring',colors:['#DDE6F2','#8FA3BD'],backColors:['#8FA3BD'],finish:2,plate:true,plateColor:'#00A6D6',rows:5,rough:.15,glow:.4}],
  shingle:['うろこの波',{tile:'tri',hinge:'0',angle:75,wave:'line',waveDir:60,curve:'sine',colors:['#17171A','#2A2A30'],backColors:['#B8741A','#FFE08A'],finish:2,backGlow:.4,plate:true,plateColor:'#8A4A0A',rows:12,spread:2.4,rough:.2}],
  burst:['飛び散って戻る',{motion:'rotate',angle:360,axis:45,scatter:.7,lift:1.6,wave:'ring',curve:'sine',spread:.7,colors:['#0B0E2E','#1B2A78'],backColors:['#FF2E93','#00E5FF'],backGlow:.7,rows:8,colorBy:'random',yaw:-15,pitch:-15,dist:7.5}],
  spin:['回り続ける羽根',{tile:'hex',curve:'spin',axis:0,wave:'spiral',colors:['#F4F1EA'],backColors:['#D83A56','#FFC46B'],rows:10,spread:1,finish:5}]
 }
});
