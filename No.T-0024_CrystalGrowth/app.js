import {createTool,fmt} from './kit.js?v=20261231-14';
import {createEngine} from './engine.js?v=20261231-14';
const frost=s=>s.mode==='frost',gem=s=>s.mode==='gem',sec=v=>v.toFixed(1)+' 秒',ICE=['#2E6BD6','#8FD0FF','#FFFFFF'];
const wallCam={yaw:0,pitch:0,dist:3.0777,fov:36,panX:0,panY:0};
createTool({
 no:'T-0024',name:'Crystal Growth',file:'CrystalGrowth',engine:createEngine,rates:{envSpin:'rate'},live:s=>s.mode==='gem',shape:true,stateful:true,building:true,camera:{min:1.5,max:10},lite:true,sec:12,pulse:'光ときらめきの反応',keep:['fine'],
 defaults:{mode:'frost',area:'all',nucleus:'points',points:[[960,540]],count:8,align:false,stagger:.5,sym:6,aniso:.05,latent:1.6,branch:.02,speed:24,fine:960,growSec:9,
  shapeSrc:'text',text:'ICE',relief:1.4,milk:.35,sparkle:.5,fresh:.25,gloss:1,colorBy:0,colors:ICE,lights:['#FFFFFF','#A8C8FF','#5A6CFF'],lightDir:-40,
  end:'none',endAt:9.5,endDur:2,layout:'cluster',kind:'quartz',gems:90,length:1.5,width:.17,vary:.8,tilt:.7,spreadR:1,band:.12,growDur:2.2,ior:1.55,disp:.6,density:.5,core:0,rough:.1,metal:false,bounces:4,envSpin:0,gravity:2.5,
  yaw:0,pitch:10,dist:4.6,fov:36,glow:.3},
 looks:{
  snow:['雪の結晶',{align:true}],
  frost:['窓に広がる霜',{nucleus:'border',count:10,stagger:2.5,branch:.04,milk:.45}],
  wall:['建物の縁から育つ氷',{area:'wall',nucleus:'edge',count:22,stagger:3,latent:1.7,branch:.03,clip:'wall',milk:.5}],
  amethyst:['紫水晶の群れ',{mode:'gem',colors:['#5B1FA8','#A45CFF','#E6CCFF'],gems:110,core:.25,dist:4.8,pitch:12},['#5B1FA8','#E6CCFF']],
  rock:['水晶の球',{mode:'gem',layout:'ball',gems:170,length:1.05,width:.11,tilt:.35,colors:['#EAF6FF','#BFE4FF'],lights:['#FFFFFF','#7FD0FF','#FF9AD5'],disp:1.4,envSpin:1,pitch:0},['#EAF6FF','#7FD0FF']],
  emerald:['窓枠に生える宝石',{mode:'gem',layout:'wall',gems:1300,length:.26,width:.04,tilt:.6,band:.07,colors:['#0E9A5A','#7CFFC0'],lights:['#FFFFFF','#B8FFE0','#30D0FF'],growSec:8,density:.4,clip:'inside',core:.3,...wallCam},['#0E9A5A','#7CFFC0']],
  text:['文字に育つ結晶',{mode:'gem',layout:'text',text:'GEM',gems:620,length:.55,width:.06,tilt:.6,colors:['#FF2A6A','#FF9ABF'],lights:['#FFFFFF','#FFC0D8','#8060FF'],yaw:-14,pitch:8,dist:3.4,core:.3,end:'burst',endAt:9},['#FF2A6A','#FF9ABF']],
  pyrite:['金属の立方体',{mode:'gem',kind:'cube',layout:'ball',gems:70,length:.85,vary:1,metal:true,colors:['#C89A3A','#F5DC90'],lights:['#FFF6E0','#FFD9A0','#9FB4FF'],tilt:1.4,pitch:18,envSpin:1},['#C89A3A','#F5DC90']],
  cave:['光る洞窟の床',{mode:'gem',layout:'floor',gems:420,length:1.1,width:.11,colors:['#0A6CFF','#50E8FF','#C080FF'],core:.9,milk:.6,density:.7,pitch:16,dist:4.6,lights:['#A8D8FF','#5060FF','#FF60D0'],glow:.7},['#0A6CFF','#C080FF']],
  dend:['金の樹枝',{sym:4,aniso:.05,latent:1.8,branch:.05,nucleus:'random',count:14,stagger:2,colors:['#7A3E00','#FFB020','#FFF0B0'],milk:.7,relief:2,align:false},['#7A3E00','#FFB020']]
 },
 themes:[['氷',{colors:ICE}],['紫水晶',{colors:['#5B1FA8','#A45CFF','#E6CCFF']}],['翠玉',{colors:['#0E9A5A','#7CFFC0']}],['紅玉',{colors:['#C00828','#FF6A80']}],['青玉',{colors:['#0A35C8','#6AB0FF']}],['黄玉',{colors:['#E08A10','#FFE08A']}],['水晶',{colors:['#EAF6FF','#BFE4FF']}],['黄鉄鉱',{colors:['#C89A3A','#F5DC90']}],['蛍石',{colors:['#30D0A0','#5070FF','#C070FF']}],['虹',{colors:['#FF4A6A','#FFC040','#40E0A0','#40A0FF','#B060FF']}]],
 colors:[{t:'palette',k:'colors',l:'結晶の色',max:6},{t:'palette',k:'lights',l:'照明の色（宝石のとき）',max:3}],
 outputs:{height:'高さ・奥行き'},outputNotes:{height:'霜は厚い所ほど、宝石は手前ほど白い素材です。'},
 groups:[
  {title:'結晶の種類',items:[{t:'choice',k:'mode',l:'作り方',o:{frost:'霜・雪（平面）',gem:'鉱石・宝石（立体）'},cols:2,reset:1},
   {t:'choice',k:'area',l:'育つ場所',o:{all:'全面',wall:'建物の壁',window:'窓の中',text:'文字・ロゴ'},cols:4,reset:1,show:frost},
   {t:'choice',k:'nucleus',l:'種を置く所',o:{points:'指定した位置',random:'ばらばら',edge:'縁から',border:'画面の端から'},cols:2,reset:1,show:frost},
   {t:'points',k:'points',l:'種の位置',max:16,reset:1,show:s=>frost(s)&&s.nucleus==='points'},
   {t:'range',k:'count',l:'種の数',min:1,max:60,step:1,f:String,reset:1,show:s=>frost(s)&&s.nucleus!=='points'},{t:'range',k:'stagger',l:'種が生まれる時間差',min:0,max:8,step:.1,f:fmt.or0(sec,'同時'),reset:1,show:frost},
   {t:'choice',k:'layout',l:'並べ方',o:{cluster:'群晶',ball:'球',floor:'床一面',ring:'輪',wall:'建物の壁の縁',window:'窓の中',text:'文字・ロゴ'},cols:3,reset:1,show:gem,pick:v=>v==='wall'||v==='window'?{...wallCam}:{}},
   {t:'choice',k:'kind',l:'結晶の形',o:{quartz:'六角の柱',needle:'針',cube:'立方体',octa:'八面体',mix:'混ぜる'},cols:5,reset:1,show:gem},
   {t:'text',k:'text',l:'文字（／で改行）',reset:1,shape:1,show:s=>frost(s)?s.area==='text':s.layout==='text'},{t:'files',slots:[['logo','ロゴ・シルエット画像']],show:s=>frost(s)?s.area==='text':s.layout==='text'},
   {t:'note',x:'カメラが「正面」・距離3.08・画角36°のとき、根元の位置が出力の画素と建物に重なります。',show:s=>gem(s)&&['wall','window','text'].includes(s.layout)}]},
  {title:'育ち方',items:[
   {t:'range',k:'growSec',l:'育つ時間',min:1,max:40,step:.5,f:sec},{t:'range',k:'speed',l:'成長の速さ',min:2,max:40,step:1,f:String,show:frost},
   {t:'choice',k:'sym',l:'枝の対称',o:{4:'4方向',5:'5方向',6:'6方向',8:'8方向'},cols:4,reset:1,show:frost},{t:'range',k:'aniso',l:'枝のまっすぐさ',min:0,max:.06,step:.002,f:fmt.f3,show:frost},{t:'range',k:'latent',l:'枝分かれの細さ（潜熱）',min:.8,max:2.4,step:.05,f:fmt.f2,show:frost},{t:'range',k:'branch',l:'枝の乱れ',min:0,max:.15,step:.005,f:fmt.f3,show:frost},{t:'toggle',k:'align',l:'結晶の向きをそろえる',reset:1,show:frost},
   {t:'choice',k:'fine',l:'計算の細かさ',o:{640:'粗い',960:'標準',1440:'細かい'},reset:1,show:frost,fix:1},
   {t:'range',k:'gems',l:'結晶の数',min:1,max:1400,step:1,f:String,reset:1,show:gem},{t:'range',k:'length',l:'長さ',min:.05,max:3,step:.01,f:fmt.f2,reset:1,show:gem},{t:'range',k:'width',l:'太さ',min:.01,max:.5,step:.005,f:fmt.f3,reset:1,show:gem},{t:'range',k:'vary',l:'大きさのばらつき',min:0,max:1,step:.05,f:fmt.pct,reset:1,show:gem},{t:'range',k:'tilt',l:'傾きのばらつき',min:0,max:2,step:.05,f:fmt.f2,reset:1,show:gem},
   {t:'range',k:'spreadR',l:'広がり',min:.2,max:2.5,step:.05,f:fmt.x,reset:1,show:s=>gem(s)&&['cluster','floor','ring'].includes(s.layout)},{t:'range',k:'band',l:'縁からの幅',min:.02,max:.6,step:.01,f:fmt.f2,reset:1,show:s=>gem(s)&&['wall','window'].includes(s.layout)},{t:'range',k:'growDur',l:'1本が伸びる時間',min:.2,max:8,step:.1,f:sec,show:gem}]},
  {title:'終わり方',items:[{t:'choice',k:'end',l:'消え方',o:{none:'残す',rewind:'縮んで戻る',burst:'砕けて飛ぶ',melt:'溶ける・落ちる'},cols:4,pick:(v,s)=>v==='burst'&&s.mode==='frost'?{end:'melt'}:{}},{t:'range',k:'endAt',l:'消え始める時刻',min:.5,max:50,step:.1,f:sec,show:s=>s.end!=='none'},{t:'range',k:'endDur',l:'消えるまでの時間',min:.2,max:15,step:.1,f:sec,show:s=>s.end!=='none'},{t:'range',k:'gravity',l:'重力',min:-3,max:8,step:.1,f:fmt.f1,show:s=>gem(s)&&['burst','melt'].includes(s.end)},{t:'note',x:'「縮んで戻る」を1回の長さの中で終わらせると、何もない画面から始まり、何もない画面で終わります。'}]},
  {title:'質感・光',items:[
   {t:'choice',k:'colorBy',l:'色のつけ方',o:{0:'育った順',1:'結晶ごと',2:'厚み',3:'上下'},cols:4,show:frost},{t:'range',k:'relief',l:'凹凸',min:0,max:5,step:.05,f:fmt.f2,show:frost},{t:'range',k:'fresh',l:'育つ先端の光',min:0,max:2,step:.05,f:sec,show:frost},
   {t:'range',k:'milk',l:'白くにごる',min:0,max:1.5,step:.05,f:fmt.f2},{t:'range',k:'gloss',l:'光の強さ',min:0,max:3,step:.05,f:fmt.f2},{t:'range',k:'sparkle',l:'きらめき',min:0,max:3,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'lightDir',l:'光の向き',min:-180,max:180,step:1,f:fmt.deg},
   {t:'range',k:'density',l:'色の濃さ',min:0,max:3,step:.05,f:fmt.f2,show:s=>gem(s)&&!s.metal},{t:'range',k:'core',l:'根元の光',min:0,max:3,step:.05,f:fmt.or0(fmt.f2),show:s=>gem(s)&&!s.metal},{t:'range',k:'ior',l:'屈折率',min:1.05,max:2.6,step:.01,f:v=>v.toFixed(2)+(v<1.35?'（氷）':v<1.6?'（水晶）':v<1.9?'（宝石）':'（ダイヤ級）'),show:s=>gem(s)&&!s.metal},{t:'range',k:'disp',l:'虹色の分かれ方',min:0,max:3,step:.05,f:fmt.or0(fmt.f2),show:s=>gem(s)&&!s.metal},
   {t:'range',k:'rough',l:'照明のぼやけ',min:0,max:1,step:.05,f:fmt.pct,show:gem},{t:'range',k:'envSpin',l:'照明の回転（1回の長さで）',min:-4,max:4,step:1,f:fmt.or0(v=>v+' 周'),show:gem},{t:'range',k:'bounces',l:'中での反射回数（重さ）',min:1,max:8,step:1,f:String,show:s=>gem(s)&&!s.metal,fix:1},{t:'toggle',k:'metal',l:'金属の結晶',show:gem}]}]
});
