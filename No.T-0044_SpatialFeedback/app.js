import {createWorkbench,range,choice,toggle,palette,media,note,text,fmt,samplePicture} from '../No.0000_Home/studio/workbench.js?v=20261231-12';
import {createEngine,SHAPES,WARPS} from './engine.js?v=20261231-12';
const is=(...k)=>s=>k.includes(s.shape),deg1=v=>v.toFixed(1)+'°';
createWorkbench({
 no:'T-0044',file:'SpatialFeedback',title:'Spatial Feedback',engine:createEngine,
 rates:{moveSpeed:'rate',beat:'rate',swaySpeed:'rate',spin:'rate',colorSpeed:'rate'},sim:true,keep:['text'],vary:['zoom','angle','hue','warp','warpAmt','warpFreq','fold','shape','sides','spin','delay','split','move','soft'],
 defaults:{shape:'poly',srcSize:45,thick:.2,sides:4,fill:false,text:'LOOP',bold:true,posX:0,posY:0,move:'none',moveSize:20,moveSpeed:1,spin:.5,beat:0,beatDepth:1,srcGain:1,mode:'max',
  zoom:104,angle:2,shiftX:0,shiftY:0,centerX:0,centerY:0,swayZoom:0,swayAngle:0,swaySpeed:1,delay:1,split:0,warp:'none',warpAmt:1,warpFreq:2,fold:1,edge:'black',
  hue:3,sat:1,gain:.97,contrast:0,soft:0,fade:.05,limit:1,autoLevel:.5,target:.35,colors:['#FF2E63','#FFC46B','#38D9FF','#6A5CFF'],colorSpeed:.5,colorSpread:1,expo:1.2,black:0,mapAmt:0,mapColors:['#050514','#5B2BFF','#FF4FA3','#FFF3C4'],solid:false,fine:'full',seamless:true},
 sections:[
  ['重ねる素材',[choice('shape','素材',SHAPES,5),{...media('picture','画像・動画',{video:true,hint:'素材を「画像・動画」にすると使います。透過PNGも使えます。'}),sample:()=>samplePicture(1),when:is('picture')},text('text','文字',{max:16,when:is('text')}),{...toggle('bold','太字'),when:is('text')},
   range('srcSize','大きさ',2,200,1,v=>v+'%',s=>s.shape!=='frame'),range('thick','太さ',.02,2,.02,fmt.f2,s=>!['picture','text'].includes(s.shape)&&!(s.fill&&['ring','poly','star'].includes(s.shape))),range('sides','数・角',2,16,1,String,is('poly','star','bars','dots','sparks','wave')),toggle('fill','塗りつぶす',is('ring','poly','star')),
   note('プレビューの上でドラッグすると、素材の位置が動きます。'),range('posX','位置（横）',-50,50,1),range('posY','位置（縦）',-50,50,1),choice('move','動く道筋',{none:'止まる',circle:'円',eight:'8の字',line:'左右',wander:'さまよう'},3),range('moveSize','動く幅',0,50,1,v=>v+'%',s=>s.move!=='none'),range('moveSpeed','動く速さ',-6,6,.1,fmt.x,s=>s.move!=='none'),range('spin','回る速さ',-6,6,.1,fmt.or0(fmt.x)),
   range('beat','点滅（1秒の回数）',0,8,.25,fmt.or0(v=>v+'回')),range('beatDepth','点滅の深さ',0,1,.05,fmt.pct,s=>s.beat>0),choice('mode','重ね方',{over:'上に',under:'下に',max:'明るい方',add:'足す',diff:'差'},5)]],
  ['くり返す変形',[note('1コマごとにかける変形です。小さな値でも、くり返すと大きく変わります。'),range('zoom','拡大・縮小',50,150,.5,v=>v.toFixed(1)+'%'),range('angle','回転',-90,90,.5,deg1),range('shiftX','ずらす（横）',-50,50,.5,fmt.or0(fmt.f1)),range('shiftY','ずらす（縦）',-50,50,.5,fmt.or0(fmt.f1)),range('centerX','中心（横）',-50,50,1),range('centerY','中心（縦）',-50,50,1),
   range('swayZoom','拡大のゆれ',0,20,.5,fmt.or0(fmt.f1)),range('swayAngle','回転のゆれ',0,45,.5,fmt.or0(deg1)),range('swaySpeed','ゆれの速さ',.1,6,.1,fmt.x,s=>s.swayZoom>0||s.swayAngle>0),choice('edge','画面の外',{black:'何もない',mirror:'鏡',repeat:'くり返す'},3)]],
  ['座標のゆがみ',[choice('warp','ゆがみ',WARPS,3),range('warpAmt','強さ',-4,4,.05,fmt.sign,s=>s.warp!=='none'),range('warpFreq','細かさ',.2,10,.1,fmt.f1,s=>['swirl','flow','ripple'].includes(s.warp)),range('fold','万華鏡の分割',1,16,1,v=>v<2?'なし':String(v))]],
  ['時間の遅れ',[range('delay','何コマ前を使うか',1,30,1,v=>v+'コマ'),range('split','色ごとの遅れ',0,8,1,fmt.or0(v=>v+'コマ')),note('遅れの合計が6コマ以上になると、メモリを節約するため、計算用の絵を半分の細かさにします。',s=>s.delay+s.split*2>=6)]],
  ['色と安定',[range('hue','色相を回す',-60,60,.5,fmt.or0(deg1)),range('sat','彩度',.8,1.2,.005,v=>v.toFixed(3)),range('gain','残す割合',.5,1.1,.005,v=>(v*100).toFixed(1)+'%'),range('fade','暗い所を消す',0,1,.01,fmt.or0(fmt.f2)),range('contrast','くっきりさせる',0,1,.02,fmt.or0(fmt.pct)),range('soft','ぼかす／とがらせる',-1,1,.02,fmt.or0(fmt.sign)),
   note('残す割合が100%を超えても、下の2つが白飛びと発散を止めます。'),range('autoLevel','自動で明るさを抑える',0,1,.05,fmt.or0(fmt.pct)),range('target','抑え始める平均の明るさ',.05,1,.05,fmt.pct,s=>s.autoLevel>0),range('limit','明るさの上限',.2,1,.05,fmt.pct),range('expo','仕上げの明るさ',.2,3,.05,fmt.x),range('black','黒を締める',0,.5,.01,fmt.or0(fmt.pct)),range('mapAmt','明るさを配色に置き換える',0,1,.05,fmt.or0(fmt.pct)),toggle('solid','素材の形を不透明にする'),choice('fine','計算の細かさ',{full:'ふつう',half:'軽い'},2)]]],
 themes:[['虹',{colors:['#FF2E63','#FFC46B','#38D9FF','#6A5CFF'],mapColors:['#050514','#5B2BFF','#FF4FA3','#FFF3C4']}],['炎',{colors:['#FF3D00','#FFB300','#FFF3C4'],mapColors:['#120202','#A31400','#FF8A00','#FFF3C4']}],['氷',{colors:['#1746FF','#38D9FF','#F2FBFF'],mapColors:['#020616','#0B3B9C','#38D9FF','#F2FBFF']}],['金',{colors:['#8A4A0A','#FFC46B','#FFF3C4'],mapColors:['#0A0501','#7A3E08','#F2B33D','#FFF6D8']}],['草',{colors:['#0F8F78','#B6F36A','#F4FFF1'],mapColors:['#010D0A','#0F6B4A','#B6F36A','#F4FFF1']}],['白',{colors:['#FFFFFF'],mapColors:['#000000','#FFFFFF']}]],
 colorKey:'colors',colorItems:[palette('colors','素材の配色'),range('colorSpeed','色が流れる速さ',-4,4,.1,fmt.or0(fmt.x)),range('colorSpread','色のくり返し',0,6,1,fmt.or0(String)),palette('mapColors','置き換える配色',6,s=>s.mapAmt>0)],
 playItems:[range('loopSec','1周の長さ',2,30,1,fmt.sec,s=>s.play==='loop'),toggle('seamless','ループの継ぎ目をなくす',s=>s.play==='loop'),note('頭のコマより前に1周ぶん計算して、終わりと頭をつなげます。残す割合がとても高いと、わずかにずれることがあります。',s=>s.play==='loop'&&s.seamless),range('inSec','現れる時間',0,10,.1,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,20,.5,fmt.sec,s=>s.play==='once'),range('outSec','消える時間',0,10,.1,fmt.sec,s=>s.play==='once')],
 looks:{
  tunnel:['四角のトンネル',{beat:3,thick:.5,zoom:105,angle:2.5,colorSpeed:1.5,autoLevel:.3}],
  bloom:['光の花',{shape:'dots',sides:9,srcSize:20,thick:.4,zoom:104.5,angle:7,beat:3,hue:4,spin:1,gain:.99,mode:'add',colorSpeed:1,autoLevel:.3}],
  droste:['合わせ鏡の部屋',{shape:'frame',thick:.5,zoom:88,angle:7,hue:12,gain:.96,spin:0,colorSpeed:1,mode:'over',swayAngle:4,sat:1.01,fade:0}],
  smoke:['流れる煙',{shape:'wave',srcSize:30,thick:.3,sides:3,zoom:101,angle:0,shiftY:-3,warp:'flow',warpAmt:1.6,warpFreq:2.6,hue:1.5,gain:.985,soft:.12,spin:1.4,posY:22,autoLevel:.3,colors:['#1746FF','#38D9FF','#F2FBFF']}],
  echo:['文字の残像',{shape:'text',srcSize:70,zoom:96.5,angle:0,delay:3,hue:14,gain:.93,spin:0,move:'eight',moveSize:16,mode:'over',colorSpread:0,colorSpeed:.5,edge:'black',sat:1}],
  prism:['色ずれの輪',{shape:'ring',srcSize:22,thick:.18,delay:1,split:2,zoom:106,angle:0,hue:0,gain:.95,colors:['#FFFFFF'],move:'wander',moveSize:26,mode:'max',spin:0}],
  fire:['燃える文字',{shape:'text',srcSize:80,posY:12,zoom:100.5,angle:0,shiftY:-6,warp:'flow',warpAmt:1.3,warpFreq:3.4,soft:.2,gain:.955,hue:0,mode:'max',mapAmt:1,mapColors:['#120202','#A31400','#FF8A00','#FFF3C4'],colors:['#FFFFFF'],spin:0,autoLevel:0}],
  mandala:['万華鏡',{shape:'star',sides:5,srcSize:24,thick:.2,posX:18,fold:8,zoom:94,angle:9,hue:8,spin:1,gain:.97,edge:'mirror',move:'circle',moveSize:10,mode:'max'}],
  whirl:['大きな渦',{shape:'dots',sides:5,srcSize:70,thick:.35,warp:'swirl',warpAmt:2.4,warpFreq:1.2,zoom:98.5,angle:1.5,hue:2,gain:.985,spin:1,mode:'max',soft:.05,colors:['#FF3D00','#FFB300','#FFF3C4']}],
  ripples:['ゆがむ波紋',{shape:'ring',srcSize:6,thick:.25,warp:'flow',warpAmt:.25,warpFreq:1.5,zoom:104.5,angle:0,beat:2,hue:0,gain:.99,mode:'add',spin:0,colors:['#0F8F78','#B6F36A','#F4FFF1'],colorSpeed:1.5,autoLevel:.2,fade:0,expo:1.6}],
  picture:['絵の中の絵',{shape:'picture',srcSize:170,zoom:72,angle:14,gain:.97,hue:0,spin:0,mode:'under',autoLevel:0,swayAngle:10,swayZoom:3,solid:true,fade:0,expo:1.6}]
 }
});
