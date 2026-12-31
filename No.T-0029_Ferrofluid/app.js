import {createTool,fmt} from './kit.js?v=20261231-12';
import {createEngine} from './engine.js?v=20261231-12';
const flat=s=>s.form!=='ball',c=[[960,540]];
createTool({
 no:'T-0029',name:'Ferrofluid',file:'Ferrofluid',engine:createEngine,rates:{moveSpeed:'rate'},shape:true,stateful:true,building:true,camera:{min:1.2,max:8},lite:true,sec:12,pulse:'とげの伸びの反応',
 cams:[['正面',{yaw:0,pitch:0}],['斜め下から',{yaw:0,pitch:-48}],['斜め',{yaw:-35,pitch:-25}],['真横',{yaw:0,pitch:-74}]],
 defaults:{form:'plane',region:'puddle',shapeSrc:'text',poles:c,reach:.8,strength:1.1,move:'wander',moveAmt:.25,moveSpeed:.8,breath:.15,density:30,spike:1,swell:.7,sharp:.35,lean:.6,wobble:.4,speed:12,warm:true,env:'studio',shine:1,rough:.12,film:0,envTurn:0,body:'#0A0A0D',colors:['#1E90FF','#FF2D6F','#FFC46B'],yaw:0,pitch:-48,dist:3.2,fov:36,glow:.25},
 looks:{
  classic:['黒い鏡のとげ',{},['#0A0A0D','#D0D4DC']],
  ball:['とげの球',{form:'ball',density:40,spike:.8,pitch:8,dist:5.4,reach:.9,move:'orbit',poles:[[560,380],[1360,700],[960,900]],swell:.6,env:'studio'},['#0A0A0D','#D0D4DC']],
  neon:['ネオンの反射',{env:'color',region:'puddle',poles:[[620,540],[1300,540]],move:'orbit',moveAmt:.3,reach:.6,pitch:-44,density:34},['#1E90FF','#FF2D6F']],
  facade:['壁から生えるとげ',{region:'wall',clip:'inside',poles:[[500,400],[1420,700]],reach:1.15,move:'sweep',moveAmt:.6,pitch:0,yaw:0,dist:3.0777,fov:36,density:44,lean:.9,strength:1.3,spike:1.5,sharp:.25},['#0A0A0D','#9AA2B0']],
  text:['文字のとげ',{region:'text',text:'FLUX',poles:[[500,540],[1420,540]],move:'sweep',moveAmt:.3,reach:1.4,density:58,spike:1.1,pitch:-24,yaw:-12,dist:3.5,strength:1.2},['#0A0A0D','#D0D4DC']],
  oil:['虹色の油',{film:.8,env:'studio',shine:1.5,poles:[[700,400],[1250,700],[960,540]],region:'fill',reach:.55,density:36,swell:.8,dist:2.6},['#7B5CFF','#30E0C0']],
  gold:['金の液',{env:'color',colors:['#FFB347','#FF7A18','#FFE2A0'],body:'#5A3200',shine:1.4,reach:.85,density:24,spike:1.15},['#FFB347','#5A3200']],
  beat:['拍ではねる',{sync:'bpm',bpm:120,syncAmt:.8,strength:.5,move:'none',reach:1,density:30,breath:0,env:'color',colors:['#39FFB0','#2060FF','#FFFFFF']},['#39FFB0','#2060FF']],
  birth:['静かな水面から誕生',{warm:false,speed:7,move:'none',breath:0,reach:1.2,density:36,pitch:-52,sec:14},['#0A0A0D','#5C6270']]
 },
 keep:[],
 themes:[['黒×青桃',{body:'#0A0A0D',colors:['#1E90FF','#FF2D6F','#FFC46B']}],['深海',{body:'#02131C',colors:['#00D0FF','#0050FF','#9CF6FF']}],['溶岩',{body:'#1C0400',colors:['#FF4A10','#FFB000','#FF1040']}],['金',{body:'#5A3200',colors:['#FFB347','#FF7A18','#FFE2A0']}],['毒',{body:'#061404',colors:['#7CFF2E','#00FFA0','#E0FF60']}],['紫',{body:'#12041E',colors:['#9B4DFF','#FF4DE1','#5CC8FF']}],['銀',{body:'#3A3D42',colors:['#FFFFFF','#C8D4E4','#FFFFFF']}],['紅白',{body:'#300008',colors:['#FFFFFF','#FF1030','#FFFFFF']}]],
 colors:[{t:'color',k:'body',l:'液体の色'},{t:'palette',k:'colors',l:'照明の色（「色の照明」のとき）',max:3}],
 outputs:{height:'高さマップ'},outputNotes:{height:'高い所ほど白い素材です。After Effectsの「ディスプレイスメントマップ」などに使えます。'},
 groups:[
  {title:'形',items:[
   {t:'choice',k:'form',l:'形',o:{plane:'面',ball:'球'},cols:2,reset:1},
   {t:'choice',k:'region',l:'液体のある所',o:{fill:'全面',puddle:'磁石のまわり',text:'文字・ロゴ',wall:'建物の壁'},cols:2,reset:1,show:flat},
   {t:'text',k:'text',l:'文字（／で改行）',show:s=>flat(s)&&s.region==='text',shape:1,reset:1},{t:'files',slots:[['logo','ロゴ・シルエット画像']],show:s=>flat(s)&&s.region==='text'},
   {t:'note',x:'カメラを「正面」、距離を3.08、画角を36°にすると、面の位置が出力の画素と重なります（見本「壁から生えるとげ」の設定）。',show:s=>flat(s)&&s.region==='wall'},
   {t:'range',k:'density',l:'とげの細かさ',min:16,max:90,step:1,f:v=>'横に約 '+v+' 本',reset:1},{t:'range',k:'spike',l:'とげの高さ',min:0,max:2.5,step:.05,f:fmt.x},{t:'range',k:'sharp',l:'とげの鋭さ',min:0,max:1,step:.02,f:fmt.pct},
   {t:'range',k:'swell',l:'液面の盛り上がり',min:0,max:2,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'lean',l:'磁石へ傾く',min:-1.5,max:2,step:.05,f:fmt.f2,show:flat},{t:'range',k:'wobble',l:'液面のゆらぎ',min:0,max:2,step:.05,f:fmt.or0(fmt.f2)}]},
  {title:'磁石',items:[
   {t:'points',k:'poles',l:'磁石の位置',max:8},
   {t:'range',k:'strength',l:'磁力',min:0,max:2.5,step:.05,f:fmt.f2},{t:'range',k:'reach',l:'届く範囲',min:.15,max:2,step:.05,f:fmt.f2},
   {t:'choice',k:'move',l:'磁石の動き',o:{none:'止める',wander:'さまよう',orbit:'回る',sweep:'左右',blink:'順に点く'},rand:1},
   {t:'range',k:'moveAmt',l:'動く幅',min:0,max:1.2,step:.05,f:fmt.f2,show:s=>!['none','blink'].includes(s.move)},{t:'range',k:'moveSpeed',l:'動く速さ',min:0,max:3,step:.05,f:fmt.x},{t:'range',k:'breath',l:'磁力の強弱',min:0,max:1,step:.05,f:fmt.or0(fmt.pct)}]},
  {title:'液体の反応',closed:true,items:[{t:'range',k:'speed',l:'とげの育つ速さ',min:2,max:30,step:1,f:String,show:flat},{t:'toggle',k:'warm',l:'最初からとげがある',reset:1,fix:1},{t:'note',x:'OFFにすると、静かな液面からとげが生まれる様子で始まります。'}]},
  {title:'質感・映り込み',items:[{t:'choice',k:'env',l:'照明',o:{studio:'スタジオ',color:'色の照明'},cols:2,rand:1},{t:'range',k:'envTurn',l:'照明の向き',min:-180,max:180,step:1,f:fmt.deg},{t:'range',k:'shine',l:'反射の強さ',min:0,max:3,step:.05,f:fmt.f2},{t:'range',k:'rough',l:'ぼやけ',min:0,max:1,step:.02,f:fmt.pct},{t:'range',k:'film',l:'虹色の膜',min:0,max:1.5,step:.05,f:fmt.or0(fmt.f2)}]}]
});
