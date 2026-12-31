import {createWorkbench,range,choice,toggle,palette,media,note,action,fmt,samplePicture,sampleBuilding} from '../No.0000_Home/studio/workbench.js?v=20261231-13';
import {createEngine} from './engine.js?v=20261231-13';
const is=(...k)=>s=>k.includes(s.lines),field=s=>s.lines==='field';
createWorkbench({
 no:'T-0053',file:'AdvancedPixelSorting',title:'Advanced Pixel Sorting',engine:createEngine,
 rates:{speed:'rate'},points:{path:{label:'描いたパス',group:'並べ替える線',min:2,max:90,step:.01,digits:3,when:is('path')}},building:false,keep:['path','fine','fit','zoom','shiftX','shiftY'],vary:['sortBy','lines','angle','low','high','length','jitter','cut','reverse','pingpong','move','moveSize','field','fieldFreq'],
 defaults:{demo:'0',fit:'cover',zoom:1,shiftX:0,shiftY:0,lines:'linear',angle:90,wave:0,waveFreq:2,cx:0,cy:0,twist:0,arms:6,field:'noise',fieldFreq:2,fieldTurn:1,path:[[.02,.6],[.2,.35],[.4,.45],[.55,.7],[.75,.6],[.98,.25]],
  sortBy:'luma',reverse:false,pingpong:false,gateBy:'luma',low:.25,high:.85,gateInvert:false,length:45,jitter:.4,cut:'gate',edge:.12,move:'patch',speed:1,moveDepth:1,moveSize:1.5,moveAngle:0,areaInvert:false,onlyMoved:false,fine:'full',mapAmt:0,colors:['#0B0E2E','#5B2BFF','#FF4FA3','#FFF3C4'],play:'loop'},
 sections:[
  ['素材',[{...media('picture','画像・動画',{video:true,hint:'なにも読み込まないときは、下の見本の絵を使います。'}),sample:()=>sampleBuilding(1920,1080)},choice('demo','見本の絵',{0:'夕日',1:'森',2:'夜',move:'動く光'},4),choice('fit','入れ方',{cover:'画面いっぱい',contain:'全体を見せる'},2),range('zoom','拡大',.2,4,.05,fmt.x),range('shiftX','位置（横）',-50,50,1),range('shiftY','位置（縦）',-50,50,1),note('透過PNGでは、絵のある所だけを並べ替えます。')]],
  ['並べ替える線',[choice('lines','線の形',{linear:'まっすぐ・波',circle:'円',spiral:'螺旋',radial:'放射',field:'ベクトル場',path:'描いたパス'},3),
   range('angle','向き',-180,180,1,fmt.deg,s=>s.lines==='linear'||s.lines==='circle'||s.lines==='spiral'||(field(s)&&s.field==='noise')),note('0°が横、90°が縦です。',is('linear')),range('wave','線の波うち',0,100,1,fmt.or0(String),is('linear')),range('waveFreq','波の数',.2,8,.1,fmt.f1,s=>s.lines==='linear'&&s.wave>0),
   note('プレビューの上でドラッグすると、中心が動きます。',is('circle','spiral','radial')),range('cx','中心（横）',-60,60,1,undefined,is('circle','spiral','radial')),range('cy','中心（縦）',-60,60,1,undefined,is('circle','spiral','radial')),range('arms','巻きの細かさ',1,30,1,undefined,is('spiral')),range('twist','ねじれ',-6,6,.1,fmt.or0(fmt.f1),is('radial')),
   choice('field','流れ',{noise:'ゆらぎ',vortex:'渦',contour:'絵の輪郭に沿う'},3,field),range('fieldFreq','流れの細かさ',.3,10,.1,fmt.f1,s=>field(s)&&s.field!=='vortex'),range('fieldTurn','流れの曲がり',0,3,.05,fmt.f2,s=>field(s)&&s.field==='noise'),
   note('プレビューの上でドラッグして線を描くと、その線に沿って並べ替えます。',is('path')),action('パスを見本に戻す',api=>api.set({path:[[.02,.6],[.2,.35],[.4,.45],[.55,.7],[.75,.6],[.98,.25]]}),is('path'))]],
  ['並べ替え方',[choice('sortBy','何の順にするか',{luma:'明るさ',hue:'色相',sat:'彩度',red:'赤',green:'緑',blue:'青'},3),toggle('reverse','逆の順にする'),toggle('pingpong','真ん中を頂点にする'),
   note('下の範囲に入る明るさの所だけを並べ替えます。範囲を狭くすると、元の絵が残ります。'),choice('gateBy','範囲を決める値',{luma:'明るさ',key:'並べ替えと同じ値'},2),range('low','範囲の下',0,1,.01,fmt.pct),range('high','範囲の上',0,1,.01,fmt.pct),toggle('gateInvert','範囲の外を並べ替える'),
   range('length','区間の長さ',0,120,1,v=>v+'%'),range('jitter','長さのばらつき',0,1,.05,fmt.or0(fmt.pct)),choice('cut','区間の切れ目',{gate:'範囲の外だけ',edge:'輪郭でも切る'},2),range('edge','輪郭とみなす差',.01,.6,.01,fmt.pct,s=>s.cut==='edge')]],
  ['動き',[choice('move','動かし方',{none:'なし',patch:'まだらに流れる',wave:'波が通る',breathe:'伸び縮み',sweep:'範囲が移る'},3),range('speed','速さ',-4,4,.05,fmt.x,s=>s.move!=='none'),range('moveDepth','深さ',0,1,.05,fmt.pct,s=>['patch','wave','breathe'].includes(s.move)),range('moveSize','細かさ',.3,8,.1,fmt.f1,s=>['patch','wave'].includes(s.move)),range('moveAngle','波の向き',-180,180,5,fmt.deg,s=>s.move==='wave')]],
  ['かける範囲・仕上げ',[media('area','範囲の画像',{video:false,hint:'白い所（透過PNGなら絵のある所）だけを並べ替えます。建物の壁だけに効かせるときに。'}),toggle('areaInvert','範囲を逆にする',s=>true),toggle('onlyMoved','並べ替えた所だけを残す（ほかは透明）'),range('mapAmt','配色に置き換える',0,1,.05,fmt.or0(fmt.pct)),choice('fine','計算の細かさ',{full:'ふつう',half:'軽い（粗い線）'},2),note((s,api)=>`いまの計算は1コマ約${Math.round(api.engine?.ms??0)}ミリ秒です。書き出しは速さに関係なく正確です。`)]]],
 themes:[['電脳',{colors:['#0B0E2E','#5B2BFF','#FF4FA3','#FFF3C4']}],['炎',{colors:['#120202','#A31400','#FF8A00','#FFF3C4']}],['氷',{colors:['#020616','#0B3B9C','#38D9FF','#F2FBFF']}],['金',{colors:['#0A0501','#7A3E08','#F2B33D','#FFF6D8']}],['白黒',{colors:['#000000','#FFFFFF']}]],
 colorItems:[palette('colors','置き換える配色',6,s=>s.mapAmt>0),note('配色は、「配色に置き換える」を上げると使われます。',s=>!(s.mapAmt>0))],
 playItems:[range('loopSec','1周の長さ',2,30,1,fmt.sec,s=>s.play==='loop'),range('inSec','絵が現れる時間',0,10,.1,fmt.sec,s=>s.play==='once'),range('holdSec','見せる時間',0,20,.5,fmt.sec,s=>s.play==='once'),range('outSec','くずれる時間',0,10,.1,fmt.sec,s=>s.play==='once')],
 looks:{
  melt:['溶け落ちる',{low:.15,high:.95,moveSize:1}],
  glitch:['横に走る',{demo:'2',angle:0,low:.18,high:1,length:75,jitter:.6,move:'wave',moveSize:1.4,moveAngle:75,reverse:true}],
  rings:['回るレコード',{lines:'circle',low:.1,high:.95,length:70,jitter:.2,pingpong:true,move:'breathe',moveDepth:.85}],
  spiral:['螺旋の渦',{lines:'spiral',arms:5,low:.05,high:1,length:110,jitter:.5,pingpong:true,sortBy:'luma',move:'patch'}],
  burst:['放射の光',{lines:'radial',twist:1.2,low:.3,high:1,length:40,reverse:true,move:'patch',moveSize:1,cx:-20,cy:-8}],
  flow:['流れる筆あと',{lines:'field',field:'noise',fieldFreq:2.4,fieldTurn:.9,low:0,high:1,length:14,jitter:.7,pingpong:true,move:'patch',moveDepth:.7,angle:0}],
  contour:['輪郭をなぞる',{lines:'field',field:'contour',fieldFreq:3,low:0,high:1,length:30,jitter:.6,pingpong:true,move:'breathe',moveDepth:.8}],
  vortex:['渦の群れ',{lines:'field',field:'vortex',sortBy:'hue',low:0,high:1,length:50,jitter:.4,pingpong:true,move:'patch',moveDepth:.8,seed:3}],
  path:['描いた線に沿う',{lines:'path',low:.1,high:1,length:55,jitter:.5,move:'patch',moveDepth:.8}],
  scan:['明るさの層',{angle:90,low:.2,high:.65,length:120,jitter:0,move:'sweep',speed:.6}],
  silk:['波うつ布',{angle:80,wave:55,waveFreq:1.4,sortBy:'sat',low:0,high:1,length:40,jitter:.3,pingpong:true,mapAmt:1,move:'wave',moveSize:2,moveDepth:.7}]
 }
});
