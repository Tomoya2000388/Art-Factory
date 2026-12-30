import {createTool,fmt} from './kit.js?v=20261231-11';
import {createEngine} from './engine.js?v=20261231-11';
const L=(...a)=>s=>a.includes(s.layout),wallCam={yaw:0,pitch:0,dist:3.0777,fov:36,panX:0,panY:0},NEON=['#2B5BFF','#23D5FF','#F4FBFF'];
createTool({
 no:'T-0030',name:'Fiber Optics',file:'FiberOptics',engine:createEngine,rates:{spin:'rate',flow:'rate'},shape:true,camera:{min:.8,max:9},sec:8,pulse:'光の強さの反応',
 defaults:{layout:'lamp',target:'edge',shapeSrc:'text',text:'LIGHT',points:[[960,1160]],count:7000,branches:9,fan:1,reach:1,repel:.6,curl:.8,bundle:.05,twist:.6,spin:0,sway:.35,swayF:1,loose:.04,anim:'none',hold:.5,
  width:1,segs:40,showLine:true,freq:1.2,flow:3,tail:.18,base:.16,pulseK:.8,tip:1.4,tipB:1.6,twinkle:.4,colorBy:0,colors:NEON,yaw:0,pitch:8,dist:3.9,fov:36,glow:.6},
 looks:{
  lamp:['ファイバーランプ',{}],
  text:['文字へ集まる束',{layout:'shape',anim:'gather',hold:.55,count:9000,twist:1.2,bundle:.1,yaw:-18,pitch:6,dist:4,sec:10,base:.1,tip:1.1,colors:['#FF2E88','#FFB45A','#FFFFFF']}],
  wall:['建物の縁へ伸びる光',{layout:'wall',clip:'inside',points:[[40,1080],[1880,1080],[960,0]],count:9000,anim:'grow',hold:.45,sway:.15,base:.14,sec:10,tip:.8,colors:['#0C49FF','#2CE6FF','#FFFFFF'],...wallCam}],
  cable:['ねじれて流れる束',{layout:'cable',count:9000,branches:7,bundle:.17,twist:3,spin:1,flow:4,freq:2,sway:.4,colorBy:2,colors:['#FF3D7F','#FFB02E','#2EE6C8','#4C6BFF'],tip:0,dist:3.3,width:.8}],
  tree:['光の木',{layout:'tree',count:9000,branches:9,bundle:.07,twist:1,anim:'grow',hold:.55,colors:['#1E7BFF','#6CF5C0','#F6FFD8'],dist:4,pitch:4,autoCam:'turn',sec:12}],
  sphere:['光の球',{layout:'sphere',count:10000,curl:1.4,reach:1,colors:['#7A2BFF','#FF4FD8','#FFE3F6'],twinkle:.8,autoCam:'turn',bundle:.02,pitch:12,sec:12,dist:4.2}],
  curtain:['光のカーテン',{layout:'curtain',count:9000,reach:1,bundle:0,sway:.9,flow:2,freq:1,base:.12,colors:['#FFB347','#FF6A3D','#FFF1CF'],pitch:0,dist:3.1,tip:1}],
  data:['走るデータ',{layout:'cable',count:3000,branches:14,bundle:.03,twist:.6,flow:9,freq:4,tail:.08,base:.05,pulseK:1.8,colorBy:1,colors:['#00FFA3','#00B7FF','#FFFFFF'],tip:0,curl:.4,width:1.3,dist:3.2}],
  stars:['先端だけの星空',{layout:'sphere',count:14000,showLine:false,reach:1.8,twinkle:1,tip:1,colorBy:1,colors:['#FFFFFF','#A8C8FF','#FFD9A8'],dist:2.6,autoCam:'turn',sec:20,flow:0}]
 },
 themes:[['青白',{colors:NEON}],['桃と橙',{colors:['#FF2E88','#FFB45A','#FFFFFF']}],['紫',{colors:['#7A2BFF','#FF4FD8','#FFE3F6']}],['緑',{colors:['#00C46A','#B6FF6E','#FBFFE8']}],['金',{colors:['#B56A00','#FFC64A','#FFF6D8']}],['赤',{colors:['#B00020','#FF4A3A','#FFE0D0']}],['虹',{colors:['#FF3D7F','#FFB02E','#7CF25A','#2EE6C8','#4C6BFF','#C04CFF']}],['白',{colors:['#FFFFFF']}],['電球',{colors:['#FFB347','#FFF1CF']}],['深海',{colors:['#002B7A','#00A8C8','#C8FFF4']}]],
 colors:[{t:'palette',k:'colors',l:'光の色（根元 → 先端）',max:6}],
 groups:[
  {title:'形',items:[
   {t:'choice',k:'layout',l:'並べ方',o:{lamp:'ランプ',shape:'文字・ロゴ',wall:'建物',cable:'ケーブル',tree:'木',sphere:'球',curtain:'カーテン'},cols:4,pick:v=>v==='wall'?{...wallCam,clip:'inside'}:{}},
   {t:'text',k:'text',l:'文字（／で改行）',show:L('shape'),shape:1},{t:'files',slots:[['logo','ロゴ・シルエット画像']],show:L('shape')},
   {t:'choice',k:'target',l:'光が届く所',o:{edge:'窓や壁の縁',wall:'壁の全面',window:'窓の中'},show:L('wall')},
   {t:'points',k:'points',l:'束の根元',max:8,show:L('wall','shape')},
   {t:'range',k:'count',l:'本数',min:200,max:40000,step:100,f:fmt.n(' 本'),fix:1},{t:'range',k:'branches',l:'束の数',min:1,max:24,step:1,f:String,show:L('cable','tree','lamp','curtain')},
   {t:'range',k:'fan',l:'広がり',min:.1,max:2,step:.05,f:fmt.x,show:L('lamp','cable','tree','shape','wall')},{t:'range',k:'reach',l:'長さ・奥行き',min:.3,max:2,step:.05,f:fmt.x,show:s=>!['cable','wall'].includes(s.layout)},
   {t:'range',k:'curl',l:'曲がり',min:0,max:2.5,step:.05,f:fmt.f2,show:L('cable','sphere','wall')},{t:'range',k:'repel',l:'先端どうしの反発',min:0,max:1,step:.1,f:fmt.or0(fmt.pct),show:L('shape','wall')},
   {t:'note',x:'カメラが「正面」・距離3.08・画角36°のとき、先端の位置が出力の画素と建物に重なります。',show:L('wall')}]},
  {title:'束・ねじれ・ゆれ',items:[
   {t:'range',k:'bundle',l:'束の太さ',min:0,max:.5,step:.005,f:fmt.f3},{t:'range',k:'twist',l:'ねじれ',min:-6,max:6,step:.1,f:v=>v.toFixed(1)+' 回'},{t:'range',k:'spin',l:'束の回転（1周あたり）',min:-4,max:4,step:1,f:fmt.or0(v=>v+' 回')},{t:'range',k:'loose',l:'ほつれ',min:0,max:1,step:.01,f:fmt.or0(fmt.pct)},
   {t:'range',k:'sway',l:'ゆれ',min:0,max:2,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'swayF',l:'ゆれの細かさ',min:.2,max:4,step:.1,f:fmt.f1}]},
  {title:'登場の動き',items:[{t:'choice',k:'anim',l:'1周の中の動き',o:{none:'ずっと出ている',grow:'伸びて戻る',gather:'集まって散る'}},{t:'range',k:'hold',l:'形を保つ長さ',min:0,max:.95,step:.05,f:fmt.pct,show:s=>s.anim!=='none'},{t:'note',x:'「集まって散る」は文字・ロゴと建物で効果的です。',show:s=>s.anim==='gather'}]},
  {title:'光',items:[
   {t:'choice',k:'colorBy',l:'色のつけ方',o:{0:'根元→先端',1:'1本ごと',2:'束ごと',3:'流れる',4:'ロゴの色'},cols:3},
   {t:'range',k:'flow',l:'光の流れ（1周あたり）',min:-12,max:12,step:1,f:fmt.or0(v=>v+' 回','流さない')},{t:'range',k:'freq',l:'光の粒の間隔（1本に）',min:.2,max:8,step:.1,f:v=>v.toFixed(1)+' 個'},{t:'range',k:'tail',l:'光の尾',min:.02,max:1,step:.01,f:fmt.pct},
   {t:'range',k:'pulseK',l:'流れる光の強さ',min:0,max:4,step:.05,f:fmt.f2},{t:'range',k:'base',l:'線そのものの明るさ',min:0,max:1.5,step:.01,f:fmt.f2},{t:'toggle',k:'showLine',l:'線を見せる'},{t:'range',k:'width',l:'線の太さ',min:.2,max:6,step:.1,f:fmt.f1},
   {t:'range',k:'tip',l:'先端の光の大きさ',min:0,max:6,step:.1,f:fmt.or0(fmt.f1)},{t:'range',k:'tipB',l:'先端の明るさ',min:0,max:5,step:.1,f:fmt.f1},{t:'range',k:'twinkle',l:'先端のまたたき',min:0,max:1,step:.05,f:fmt.or0(fmt.pct)},
   {t:'range',k:'segs',l:'曲線のなめらかさ（重さ）',min:12,max:96,step:4,f:String,fix:1}]}]
});
