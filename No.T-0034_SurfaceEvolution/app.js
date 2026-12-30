import {createWorkbench,range,choice,toggle,palette,color,media,note,fmt} from '../No.0000_Home/studio/workbench.js?v=20261231-11';
import {createEngine,KINDS} from './engine.js?v=20261231-11';
import {SAMPLES,readModel} from './model.js?v=20261231-11';
const names=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v[0]])),F={0:'マット',1:'つや',2:'金属',4:'ネオン',5:'真珠'};
createWorkbench({
 no:'T-0034',file:'SurfaceEvolution',title:'Surface Evolution',engine:createEngine,sim:true,camera:{min:2,max:14},plays:{endless:'育ち続ける',once:'出現→保持→退場'},keep:['quality'],vary:['kind','kind2','gradient','height','round','scale','finishA','finishB','seeds'],
 defaults:{play:'once',inSec:9,holdSec:3,outSec:2.5,shape:'bust',quality:'mid',kind:'coral',kind2:'spots',gradient:0,feed:0,kill:0,scale:.45,speed:26,wobble:0,start:'seeds',seeds:3,seedAt:'top',seedSize:10,warm:0,height:.55,round:.5,grow:0,growMax:.5,relax:.4,
  baseColor:'#2A2F45',colors:['#FF4E6A','#FFC46B','#FFF1D6'],rimColor:'#38D9FF',finishA:1,finishB:1,only:false,neon:.15,rough:.3,ao:.8,bright:1,freeze:false,exitStyle:'heal',lightYaw:-35,lightPitch:45,dist:4,yaw:-18,pitch:4,autoCam:'sway',camAmp:25},
 sections:[
  ['立体',[choice('shape','見本の立体',names(SAMPLES),4,(s,a)=>!a.sources.model),{...media('model','3Dモデル（GLB・OBJ・STL）',{hint:'読み込むと、見本の代わりに使います。動き（アニメーション）と色は使いません。'}),accept:'.glb,.obj,.stl',read:async f=>({mesh:await readModel(f)})},choice('quality','表面の細かさ',{low:'軽い',mid:'標準',high:'細かい'},3),note((s,a)=>a.engine?.mesh?`表面の点：${a.engine.mesh.count.toLocaleString()}個。モデルの大きさは自動でそろえます。`:'')]],
  ['反応拡散',[choice('kind','模様の種類',names(KINDS),4),range('gradient','上へ行くほど別の模様にする',0,1,.05,fmt.or0(fmt.pct)),choice('kind2','上の模様',names(KINDS),4,s=>s.gradient>0),range('scale','模様の大きさ',.25,1,.05,fmt.x),range('speed','育つ速さ',1,60,1),range('feed','供給の微調整',-12,12,.2,fmt.sign),range('kill','消滅の微調整',-5,5,.1,fmt.sign),range('wobble','反応のゆらぎ',0,1,.05,fmt.or0(fmt.pct)),
   choice('start','はじまり',{seeds:'種から広がる',noise:'全体から同時に'},2),range('seeds','種の数',1,24,1,String,s=>s.start==='seeds'),choice('seedAt','最初の種の位置',{top:'上',bottom:'下',front:'正面',random:'ばらばら'},4,s=>s.start==='seeds'),range('seedSize','種の大きさ',3,40,1,String,s=>s.start==='seeds'),range('warm','あらかじめ育てておく',0,4000,100,fmt.or0(v=>v+' 回'))]],
  ['隆起・形の変化',[range('height','模様の隆起',-2,3,.05,fmt.or0(fmt.sign)),range('round','隆起の丸み',0,1,.05,fmt.pct),range('grow','体そのものを育てる',0,3,.05,fmt.or0(fmt.f2)),range('growMax','育つ限度',.1,1.5,.05,fmt.f2,s=>s.grow>0),range('relax','形をならす',0,1,.05,fmt.pct,s=>s.grow>0),note('「体そのものを育てる」は、模様の濃い所の表面を少しずつ外へ押し出し、元の形には戻りません。',s=>s.grow>0)]],
  ['質感・光',[choice('finishA','地の質感',F,5),choice('finishB','模様の質感',F,5),toggle('only','模様の所だけを残す（透かし彫り）'),range('neon','模様の発光',0,2,.05,fmt.or0(fmt.f2)),range('rough','表面の粗さ',.02,1,.02,fmt.pct),range('ao','くぼみの暗さ',0,1,.05,fmt.pct),range('bright','明るさ',.4,2.5,.05,fmt.x),range('lightYaw','光の向き（横）',-180,180,1,fmt.deg),range('lightPitch','光の向き（縦）',-80,85,1,fmt.deg)]]],
 themes:[['目覚め',{colors:['#FF4E6A','#FFC46B','#FFF1D6'],baseColor:'#2A2F45',rimColor:'#38D9FF'}],['ヒョウモンダコ',{colors:['#0A3BFF','#38D9FF'],baseColor:'#E8B04A',rimColor:'#10204A'}],['苔むす',{colors:['#0E3B2E','#2FA36B','#C7F07A'],baseColor:'#8A8478',rimColor:'#C7F07A'}],['金継ぎ',{colors:['#B8741A','#FFE08A'],baseColor:'#F4F1EA',rimColor:'#FFE08A'}],['溶岩',{colors:['#FF3A00','#FFB03A','#FFF2B0'],baseColor:'#1C1210',rimColor:'#FF6A00'}],['電脳',{colors:['#7A2BFF','#FF2E93'],baseColor:'#0B0E1E',rimColor:'#00E5FF'}]],
 colorItems:[palette('colors','模様の配色（ふち → 中心）'),color('baseColor','地の色'),color('rimColor','境目の光')],
 playItems:[range('inSec','育つ時間',2,30,.5,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,15,.5,fmt.sec,s=>s.play==='once'),toggle('freeze','見せる間は模様を止める',s=>s.play==='once'),range('outSec','退場の時間',0,8,.5,fmt.or0(fmt.sec),s=>s.play==='once'),choice('exitStyle','退場のしかた',{heal:'元の姿に戻る',dissolve:'粒になって消える'},2,s=>s.play==='once')],
 outputs:{depth:['奥行きマップ','手前が白、奥が黒です。']},
 looks:{
  awake:['目覚める胸像',{}],
  octopus:['擬態する球',{shape:'sphere',kind:'spots',colors:['#0A3BFF','#38D9FF'],baseColor:'#E8B04A',rimColor:'#10204A',height:.5,seeds:6,seedAt:'random',dist:3.6}],
  kintsugi:['金継ぎの顔',{kind:'stripes',colors:['#B8741A','#FFE08A'],baseColor:'#F4F1EA',rimColor:'#FFE08A',finishA:1,finishB:2,height:.25,seeds:2,seedAt:'front',neon:0,rough:.18}],
  moss:['苔むす獣',{shape:'beast',kind:'worms',colors:['#0E3B2E','#2FA36B','#C7F07A'],baseColor:'#8A8478',rimColor:'#C7F07A',finishA:0,finishB:0,height:.7,scale:.35,seeds:8,seedAt:'top',yaw:25,neon:0,rough:.8}],
  lava:['溶岩の人',{shape:'figure',kind:'holes',colors:['#FF3A00','#FFB03A','#FFF2B0'],baseColor:'#1C1210',rimColor:'#FF6A00',height:-.5,finishA:0,finishB:4,neon:.8,glow:.7,seeds:4,seedAt:'bottom',dist:4.2}],
  lace:['透かし彫りの輪',{shape:'torus',kind:'stripes',only:true,finishB:2,colors:['#C8892E','#FFE3A0'],height:.6,seeds:5,neon:0,pitch:18,rough:.15,seedAt:'random'}],
  cyber:['電脳の結び目',{shape:'knot',kind:'mitosis',colors:['#7A2BFF','#FF2E93'],baseColor:'#0B0E1E',rimColor:'#00E5FF',neon:1,glow:.6,seeds:10,seedAt:'random',height:.9,autoCam:'turn'}],
  mutate:['変わり果てる体',{shape:'figure',kind:'coral',grow:1.4,growMax:.3,height:.5,finishA:5,finishB:5,colors:['#FFD9C2','#FF7A5C','#D83A56'],baseColor:'#E9E2F2',seeds:5,seedAt:'random',neon:0,dist:4.4}],
  blend:['しまから水玉へ',{shape:'gyroid',kind:'stripes',kind2:'spots',gradient:1,start:'noise',colors:['#38D9FF','#FFFFFF'],baseColor:'#6A1AFF',autoCam:'turn',height:.35,dist:3.6}],
  heart:['うごめく心臓',{shape:'heart',kind:'chaos',colors:['#E8303A','#FF9A8A'],baseColor:'#5A0A14',rimColor:'#FFE0D0',height:.6,wobble:.6,rough:.15,seeds:6,seedAt:'random',play:'endless'}]
 }
});
