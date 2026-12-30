import {createWorkbench,range,choice,toggle,palette,color,media,note,fmt,samplePicture} from '../No.0000_Home/studio/workbench.js?v=20261231-10';
import {createEngine} from './engine.js?v=20261231-10';
import {FINISHES} from '../No.0000_Home/studio/stage3d.js?v=20261229-3';
const flat=s=>s.form==='flat',panel=s=>s.form==='panel',solid=s=>s.form==='solid',deep=s=>!flat(s);
createWorkbench({
 no:'T-0040',file:'DynamicVoronoi',title:'Dynamic Voronoi',engine:createEngine,
 rates:{speed:'rate',waveSpeed:'rate',colorFlow:'rate',mergeSec:'period'},camera:{min:2,max:20},vary:['arrange','count','motion','gap','height','heightVar','wave','sizeVar','look','metric','finish','order'],
 defaults:{form:'panel',arrange:'random',count:180,windows:false,motion:'drift',move:.6,speed:.8,sizeVar:.3,pulse:0,metric:'euclid',pw:4,solid:'ball',explode:.2,
  gap:.35,height:.6,heightVar:.5,bevel:.6,pyramid:0,tilt:0,look:'glass',line:3,edgeAmt:.8,edgeGlow:18,edgeColor:'#FFFFFF',shine:.5,relief:.6,fill:1,wave:'center',waveSpeed:1,merge:0,mergeAuto:false,mergeSec:10,vanish:0,appear:'rise',order:'center',stagger:1.5,
  colors:['#14213D','#3A6EA5','#F2B84B','#FFF3D6'],colorBy:'cellid',colorFlow:0,colorLoop:false,finish:1,neon:0,rough:.3,shadow:.75,lightYaw:-40,lightPitch:40,dist:5.48},
 sections:[
  ['形・母点',[choice('form','見せ方',{flat:'平面',panel:'押し出しパネル',solid:'立体の割れ目'},3),choice('arrange','母点の並べ方',{random:'ばらばら',grid:'格子',brick:'れんが',spiral:'らせん',rings:'同心円'},3,s=>!solid(s)),choice('solid','全体の形',{ball:'球',cube:'立方体'},2,solid),range('count','セルの数',4,1000,1,String),note('「立体の割れ目」は160個までです。',s=>solid(s)&&s.count>160),toggle('windows','窓の中心を母点にする',(s,a)=>!!a.sources.building&&s.arrange==='random'&&!solid(s)),range('sizeVar','大きさのばらつき',0,1,.05,fmt.or0(fmt.pct),s=>!solid(s)),
   choice('metric','距離の測り方',{euclid:'ふつう',manhattan:'ひし形',chebyshev:'四角',hexagon:'六角',power:'べき乗'},3,flat),range('pw','べき',.6,8,.1,fmt.f1,s=>flat(s)&&s.metric==='power')]],
  ['動き',[choice('motion','母点の動き',{drift:'漂う',swirl:'渦',breath:'呼吸',wave:'波',chaos:'整列⇄混沌',flow:'流れる'},3,s=>!solid(s)),range('move','動く量',0,2,.05,fmt.or0(fmt.pct)),range('speed','動く速さ',0,4,.05,fmt.x),range('pulse','大きさの脈動',0,1,.05,fmt.or0(fmt.pct),s=>!solid(s)),choice('wave','波の伝わり方',{none:'なし',center:'中心から',left:'左から',up:'下から',random:'ばらばら'},3),range('waveSpeed','波の速さ',-4,4,.1,fmt.x,s=>s.wave!=='none'||flat(s)),
   range('merge','となりと結合',0,1,.05,fmt.or0(fmt.pct),s=>!solid(s)&&!s.mergeAuto),toggle('mergeAuto','結合と分離をくり返す',s=>!solid(s)),range('mergeSec','結合の1往復',3,30,1,fmt.sec,s=>!solid(s)&&s.mergeAuto),range('vanish','消えているセルの割合',0,1,.05,fmt.or0(fmt.pct),s=>!solid(s))]],
  ['立体・質感',[range('gap','すき間',0,3,.05,fmt.f2),range('height','押し出しの高さ',0,3,.05,fmt.f2,panel),range('heightVar','高さのばらつき',0,1,.05,fmt.or0(fmt.pct),panel),range('bevel','角の丸み',0,3,.05,fmt.or0(fmt.f2),panel),range('pyramid','とがり',0,3,.05,fmt.or0(fmt.f2),panel),range('explode','離れる量',0,3,.05,fmt.or0(fmt.f2),solid),range('tilt','セルの回転',0,180,1,fmt.or0(fmt.deg)),choice('finish','質感',FINISHES,4),range('neon','自発光',0,2,.05,fmt.or0(fmt.f2)),range('rough','表面の粗さ',.02,1,.02,fmt.pct),range('shadow','影',0,1,.05,fmt.or0(fmt.pct)),range('lightYaw','光の向き（横）',-180,180,1,fmt.deg),range('lightPitch','光の向き（縦）',-80,85,1,fmt.deg)].map(i=>({...i,when:s=>deep(s)&&(!i.when||i.when(s))}))],
  ['セルの絵・境界線',[choice('look','セルの絵',{glass:'ステンドグラス',cell:'細胞',bubble:'泡',ripple:'波紋',line:'線だけ'},3),range('fill','セルの濃さ',0,1,.05,fmt.pct,s=>s.look!=='line'),range('relief','ふちの厚み',0,1.5,.05,fmt.f2,s=>s.look==='glass'),range('shine','つや',0,2,.05,fmt.or0(fmt.f2)),range('line','境界線の太さ',0,30,.5,v=>v+' px'),range('edgeAmt','境界線の光',0,2,.05,fmt.or0(fmt.f2)),range('edgeGlow','光の広がり',1,80,1,v=>v+' px',s=>s.edgeAmt>0)].map(i=>({...i,when:s=>flat(s)&&(!i.when||i.when(s))}))],
  ['画像でモザイク',[{...media('image','画像・動画',{hint:'セルの色を、この絵から取ります。「色の決め方」で選びます。'}),sample:()=>samplePicture(0)}]]],
 themes:[['夜明け',{colors:['#14213D','#3A6EA5','#F2B84B','#FFF3D6'],edgeColor:'#FFFFFF'}],['ステンドグラス',{colors:['#C1121F','#F2B705','#1B7F5C','#1D4ED8','#7A2BFF'],edgeColor:'#0A0A0A'}],['溶岩',{colors:['#1C0B08','#5A140A','#A8280E'],edgeColor:'#FF9A2E'}],['電脳',{colors:['#0B0E2E','#1B2A78','#5A1AA8'],edgeColor:'#00E5FF'}],['大理石',{colors:['#FFFFFF','#DAD5CC','#B8B0A2'],edgeColor:'#E8B04A'}],['若葉',{colors:['#0E3B2E','#2FA36B','#C7F07A'],edgeColor:'#F2FFC9'}]],
 colorItems:[palette('colors','セルの配色'),choice('colorBy','色の決め方',{cellid:'ばらばら',height:'上下',center:'中心から',wave:'波に合わせる',cell:'画像（モザイク）',image:'画像（そのまま）'},3),toggle('colorLoop','配色を折り返す'),range('colorFlow','色の流れ',-3,3,.1,fmt.or0(fmt.x)),color('edgeColor','境界線の色',flat)],
 playItems:[range('loopSec','1周の長さ',3,30,1,fmt.sec,s=>s.play==='loop'),range('inSec','出現の時間',0,10,.1,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,20,.5,fmt.sec,s=>s.play==='once'),range('outSec','消滅の時間',0,10,.1,fmt.sec,s=>s.play==='once'),choice('appear','現れ方・消え方',{rise:'せり上がる',scale:'大きくなる',spin:'回転する',fly:'手前から飛ぶ'},2,s=>s.play==='once'&&panel(s)),choice('order','順番',{left:'左から',bottom:'下から',center:'中心から',edge:'外側から',random:'ばらばら'},3,s=>s.play==='once'),range('stagger','時間差',0,5,.1,fmt.f1,s=>s.play==='once')],
 outputs:{depth:['奥行きマップ','手前が白、奥が黒です。立体の見せ方で使います。']},
 looks:{
  terrace:['せり上がる大地',{autoCam:'sway',yaw:-12,pitch:-26,dist:6}],
  stained:['ステンドグラス',{form:'flat',look:'glass',colors:['#C1121F','#F2B705','#1B7F5C','#1D4ED8','#7A2BFF'],edgeColor:'#0A0A0A',line:6,edgeAmt:1,edgeGlow:2,count:90,shine:.8}],
  magma:['溶岩のひび',{form:'flat',look:'cell',colors:['#1C0B08','#5A140A','#A8280E'],edgeColor:'#FF9A2E',count:70,line:3,edgeGlow:24,edgeAmt:1.1,glow:.5,shine:0,sizeVar:.7,wave:'random'}],
  neon:['ネオンの網',{form:'flat',look:'line',edgeColor:'#00E5FF',count:140,line:2,edgeGlow:14,edgeAmt:1.4,glow:.8,motion:'swirl',move:1}],
  gold:['金と石のタイル',{colors:['#FFFFFF','#DAD5CC','#B8B0A2'],finish:1,count:260,gap:.5,tilt:14,wave:'left',height:.35,rough:.2,pyramid:.25}],
  crystal:['砕けた水晶玉',{form:'solid',solid:'ball',count:90,finish:3,colors:['#8FE3FF','#FFFFFF','#C9A2FF'],explode:.45,gap:.3,autoCam:'turn',dist:4.6,neon:.15}],
  cube:['分かれる立方体',{form:'solid',solid:'cube',count:60,finish:2,colors:['#C8892E','#FFE3A0','#DDE6F2'],explode:.6,wave:'center',autoCam:'turn',yaw:30,pitch:22,dist:6,rough:.15}],
  manhattan:['電子回路の街',{form:'flat',metric:'manhattan',look:'ripple',colors:['#0B0E2E','#1B2A78','#5A1AA8'],edgeColor:'#00E5FF',count:80,line:2,arrange:'random',motion:'flow',edgeGlow:10}],
  merge:['結合する細胞',{form:'flat',look:'bubble',mergeAuto:true,count:220,colors:['#0E3B2E','#2FA36B','#C7F07A'],edgeColor:'#F2FFC9',line:2.5,edgeGlow:10,glow:.25}],
  spiral:['ひまわりの鱗',{arrange:'spiral',motion:'breath',count:420,colors:['#5A1846','#D83A56','#FFC46B'],colorBy:'center',finish:5,height:.5,heightVar:0,pyramid:.6,gap:.3,autoCam:'sway',pitch:-18,dist:6}]
 }
});
