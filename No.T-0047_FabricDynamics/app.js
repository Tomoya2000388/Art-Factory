import {createTool,fmt} from './kit.js?v=20261231-13';
import {createEngine} from './engine.js?v=20261231-13';
const L=(...a)=>s=>a.includes(s.layout),E=(...a)=>s=>a.includes(s.event),front={yaw:0,pitch:0,dist:3.0777,fov:36,panX:0,panY:0,autoCam:'none'};
const MAT={
 silk:{gloss:.66,aniso:.6,sheen:.12,trans:.25,weave:0,metal:.12,sheer:0,stiff:.05,wrinkle:0,rim:.1,air:1,elastic:0},
 satin:{gloss:.85,aniso:.8,sheen:.15,trans:.1,weave:0,metal:.35,sheer:0,stiff:.12,wrinkle:0,rim:.05,air:.9,elastic:0},
 velvet:{gloss:.05,aniso:0,sheen:1.6,trans:0,weave:0,metal:0,sheer:0,stiff:.3,wrinkle:.1,rim:0,air:.5,elastic:0},
 cotton:{gloss:.05,aniso:0,sheen:.15,trans:.25,weave:.35,metal:0,sheer:0,stiff:.3,wrinkle:.6,rim:0,air:.9,elastic:0},
 organza:{gloss:.5,aniso:.4,sheen:.5,trans:.6,weave:.3,metal:0,sheer:.72,stiff:.15,wrinkle:.05,rim:.3,air:1.6,elastic:0},
 lame:{gloss:.9,aniso:.25,sheen:.1,trans:0,weave:.25,metal:1,sheer:0,stiff:.2,wrinkle:.5,rim:.1,air:.7,elastic:0},
 rubber:{gloss:.75,aniso:0,sheen:.05,trans:.15,weave:0,metal:0,sheer:0,stiff:.1,wrinkle:0,rim:.15,air:.6,elastic:.8},
 paper:{gloss:.02,aniso:0,sheen:.05,trans:.4,weave:0,metal:0,sheer:0,stiff:.85,wrinkle:1,rim:0,air:1.1,elastic:0}
};
createTool({
 no:'T-0047',name:'Fabric Dynamics',file:'FabricDynamics',engine:createEngine,stateful:true,shape:true,building:true,camera:{min:.8,max:9},sec:8,pulse:'風の反応',
 defaults:{layout:'curtain',sizeW:1.06,sizeH:1.06,full:.7,pleats:11,slack:.03,hooks:40,points:[[200,60],[960,60],[1720,60]],settle:true,obj:'sphere',objSize:.55,dropY:.75,
  reliefSrc:'none',relief:.16,reliefIn:false,press:0,shapeSrc:'text',text:'REVEAL',
  event:'none',order:'left',at:.25,dur:2,cutType:'burst',points2:[[960,540]],tear:false,strength:.35,ball:false,ballR:.28,ballV:5,
  wind:1,windYaw:0,gust:1,gustSize:1,gravity:1,speed:1,drag:.35,friction:.5,stiff:.04,air:1,elastic:0,cells:150,quality:10,
  mat:'silk',...MAT.silk,threads:160,colors:['#C8102E','#7A0018'],backCol:'#4A0010',pattern:'v',repeat:12,imgOn:true,
  light:.95,lightYaw:-38,lightPitch:42,lightCol:'#FFF3E2',amb:.34,shadowK:.9,floorOn:true,floorCol:'#30343C',floorShadow:.7,...front,glow:.12},
 looks:{
  curtain:['ゆれる幕',{},['#C8102E','#7A0018']],
  stage:['緞帳が開く',{mat:'velvet',...MAT.velvet,event:'open',at:.2,dur:3.5,full:.9,pleats:16,wind:.2,colors:['#A30A1E','#5C0010'],backCol:'#30000A',sec:8,sizeW:1.1}],
  wrap:['建物を包んで除幕',{layout:'wall',reliefSrc:'building',relief:.13,press:1.3,sizeW:1.02,sizeH:1.02,slack:.05,event:'drop',order:'left',at:.4,dur:1.8,wind:.35,mat:'satin',...MAT.satin,colors:['#D9DCE2'],backCol:'#8E939E',lightYaw:-62,lightPitch:30,sec:7},null,true],
  emerge:['布から文字が押し出る',{layout:'frame',reliefSrc:'shape',relief:.3,reliefIn:true,at:.1,dur:2.5,slack:0,press:4,wind:.1,mat:'rubber',...MAT.rubber,colors:['#1B50FF'],backCol:'#0A1E66',lightYaw:-55,lightPitch:35,sec:6}],
  drape:['見えない物に布がかかる',{layout:'drape',mat:'silk',...MAT.silk,colors:['#F2ECE2'],backCol:'#CFC6B8',wind:0,yaw:18,pitch:20,dist:4.6,fov:36,panX:0,panY:-.15,autoCam:'none',sizeW:.86,sizeH:.86,lightYaw:-40,lightPitch:52,friction:.6,sec:5}],
  flag:['風になびく旗',{layout:'flag',windYaw:78,wind:5.5,hooks:2,mat:'silk',...MAT.silk,colors:['#0B3D91','#F4F6FA','#D7263D'],pattern:'sh',repeat:3,backCol:'#8A93A8',gust:.9,gravity:.6,yaw:-12,pitch:2,dist:3.6,sec:10}],
  organza:['透ける布',{mat:'organza',...MAT.organza,full:.9,pleats:9,wind:1.8,hooks:14,colors:['#7FE3FF','#E9A6FF'],backCol:'#B9C8FF',pattern:'h',lightYaw:150,lightPitch:30,sec:10,glow:.35}],
  rip:['裂けて開く',{layout:'wall',mat:'cotton',...MAT.cotton,event:'cut',cutType:'burst',at:.18,dur:.8,tear:true,strength:.55,ball:true,ballR:.22,ballV:7,wind:1.4,windYaw:0,hooks:40,colors:['#E8E2D4'],backCol:'#B7AE9B',slack:.01,sec:5,quality:10}],
  strips:['短冊に切れてなびく',{layout:'wall',mat:'silk',...MAT.silk,event:'cut',cutType:'strips',at:.12,dur:2,wind:2.2,hooks:40,colors:['#FF7A18','#FF2D78','#6A2CFF'],pattern:'h',backCol:'#FFB060',sec:8}],
  gold:['金の布が吹き飛ぶ',{layout:'wall',mat:'lame',...MAT.lame,event:'blow',order:'center',at:.3,dur:1.2,wind:1,windYaw:20,colors:['#E2A32B'],backCol:'#8A5A10',slack:.06,sec:5,glow:.35}]
 },
 themes:[['深紅',{colors:['#C8102E','#7A0018'],backCol:'#4A0010'}],['白',{colors:['#F2F0EA'],backCol:'#C9C5BB'}],['黒',{colors:['#1A1B1F'],backCol:'#0C0C0F'}],['金',{colors:['#E2A32B'],backCol:'#8A5A10'}],['銀',{colors:['#D9DCE2'],backCol:'#8E939E'}],['青',{colors:['#1B50FF','#0A1E66'],backCol:'#0A1440'}],['夕焼け',{colors:['#FF7A18','#FF2D78','#6A2CFF'],backCol:'#FFB060'}],['若草',{colors:['#C6E86A','#2E9E5B'],backCol:'#1D5C38'}],['桜',{colors:['#FFE3EC','#FF9DBB'],backCol:'#E27A9C'}]],
 colors:[{t:'palette',k:'colors',l:'布の表の色',max:6},{t:'color',k:'backCol',l:'布の裏の色'},{t:'color',k:'lightCol',l:'光の色'},
  {t:'choice',k:'pattern',l:'模様',o:{v:'上→下',h:'左→右',sv:'縦じま',sh:'横じま',check:'市松',angle:'見る角度'},cols:3},{t:'range',k:'repeat',l:'模様の数',min:1,max:60,step:1,f:String,show:s=>['sv','sh','check'].includes(s.pattern)},
  {t:'files',slots:[['cloth','布に貼る画像']]},{t:'toggle',k:'imgOn',l:'画像を布に貼る'}],
 outputs:{shadow:'影'},outputNotes:{shadow:'布が壁（床）に落とす影の濃さです。After Effectsで黒い平面のルミナンスマットに使うと、建物へ影を落とせます。'},
 groups:[
  {title:'布のかけ方',items:[
   {t:'choice',k:'layout',l:'かけ方',o:{curtain:'幕',wall:'壁を覆う',corners:'四隅',frame:'枠に張る',points:'好きな点',flag:'旗',drape:'物にかける'},cols:4,reset:1,pick:v=>v==='drape'?{yaw:18,pitch:20,dist:4.6,panY:-.15,windYaw:0,wind:0,event:'none',reliefSrc:'none',gravity:1}:v==='flag'?{yaw:-12,pitch:2,dist:3.6,panY:0,windYaw:78,wind:5.5,gravity:.6,hooks:2,reliefSrc:'none'}:{...front,windYaw:0,wind:1,gravity:1,hooks:40}},
   {t:'points',k:'points',l:'布を留める点',max:16,show:L('points'),reset:1},
   {t:'range',k:'hooks',l:'留める数',min:2,max:40,step:1,f:v=>v>=40?'すきまなく':v+' か所',show:L('curtain','wall','flag'),reset:1},
   {t:'range',k:'full',l:'ひだの深さ（生地の余り）',min:0,max:1.5,step:.05,f:fmt.pct,show:L('curtain'),reset:1},{t:'range',k:'pleats',l:'ひだの数',min:3,max:36,step:1,f:String,show:L('curtain'),reset:1},{t:'range',k:'slack',l:'たるみ',min:0,max:.4,step:.01,f:fmt.pct,show:s=>!['curtain','drape','flag'].includes(s.layout),reset:1},
   {t:'range',k:'sizeW',l:'布の幅',min:.2,max:1.6,step:.02,f:fmt.x,reset:1},{t:'range',k:'sizeH',l:'布の高さ',min:.2,max:1.6,step:.02,f:fmt.x,reset:1},
   {t:'choice',k:'obj',l:'下にある物',o:{sphere:'球',box:'箱',cyl:'円柱',cone:'円すい'},show:L('drape'),reset:1},{t:'range',k:'objSize',l:'物の大きさ',min:.2,max:.9,step:.02,f:fmt.f2,show:L('drape'),reset:1},{t:'range',k:'dropY',l:'落とす高さ',min:.2,max:2.5,step:.05,f:fmt.f2,show:L('drape'),reset:1},
   {t:'toggle',k:'settle',l:'落ち着いた状態から始める',show:s=>s.layout!=='drape',reset:1}]},
  {title:'布の向こうの形',items:[
   {t:'choice',k:'reliefSrc',l:'布の向こうにある物',o:{none:'なし',building:'建物の凹凸',shape:'文字・ロゴ'},cols:3,reset:1,show:s=>!['drape','flag'].includes(s.layout),pick:v=>v==='none'?{}:{press:Math.max(.5,1)}},
   {t:'text',k:'text',l:'文字（／で改行）',show:s=>s.reliefSrc==='shape',shape:1},{t:'files',slots:[['logo','ロゴ・シルエット画像']],show:s=>s.reliefSrc==='shape'},
   {t:'range',k:'relief',l:'出っぱり',min:0,max:.6,step:.01,f:fmt.f2,show:s=>s.reliefSrc!=='none',reset:1},{t:'toggle',k:'reliefIn',l:'途中から押し出す',show:s=>s.reliefSrc!=='none',reset:1},
   {t:'range',k:'press',l:'壁への吸い付き',min:0,max:6,step:.1,f:fmt.or0(fmt.f1)},
   {t:'note',x:'カメラが正面のとき、凹凸の位置が出力の画素と建物に重なります。'}]},
  {title:'できごと',items:[
   {t:'choice',k:'event',l:'途中で起きること',o:{none:'なし',drop:'落ちる',up:'上がる',open:'左右に開く',slide:'片側へ寄る',blow:'吹き飛ぶ',cut:'切れる'},cols:4,reset:1},
   {t:'range',k:'at',l:'始まる時',min:0,max:.95,step:.01,f:fmt.pct,reset:1},{t:'range',k:'dur',l:'かける時間',min:.1,max:10,step:.1,f:fmt.sec||(v=>v.toFixed(1)+' 秒'),reset:1},
   {t:'choice',k:'order',l:'外れる順番',o:{all:'一度に',left:'左から',right:'右から',center:'中央から',rand:'ばらばら'},cols:3,show:E('drop','blow'),reset:1},
   {t:'choice',k:'cutType',l:'切れ方',o:{burst:'点から放射',v:'縦に1本',h:'横に1本',strips:'短冊'},cols:4,show:E('cut'),reset:1},
   {t:'toggle',k:'ball',l:'見えない球が突き抜ける',reset:1},{t:'range',k:'ballR',l:'球の大きさ',min:.05,max:.9,step:.01,f:fmt.f2,show:s=>s.ball,reset:1},{t:'range',k:'ballV',l:'球の速さ',min:.5,max:14,step:.5,f:fmt.f1,show:s=>s.ball,reset:1},
   {t:'points',k:'points2',l:'切れる点・球の位置',max:8,show:s=>s.ball||s.event==='cut'&&s.cutType==='burst',reset:1},
   {t:'toggle',k:'tear',l:'引っ張られると裂ける',reset:1},{t:'range',k:'strength',l:'裂けにくさ',min:.05,max:1.5,step:.05,f:fmt.pct,show:s=>s.tear,reset:1}]},
  {title:'風と重さ',items:[
   {t:'range',k:'wind',l:'風の強さ',min:0,max:12,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'windYaw',l:'風の向き（0°は手前向き、90°は右）',min:-180,max:180,step:1,f:fmt.deg},{t:'range',k:'gust',l:'風のむら',min:0,max:2.5,step:.05,f:fmt.f2},{t:'range',k:'gustSize',l:'むらの細かさ',min:.2,max:4,step:.1,f:fmt.f1},
   {t:'range',k:'gravity',l:'重力',min:-1,max:4,step:.05,f:fmt.f2},{t:'range',k:'speed',l:'時間の速さ',min:.1,max:2,step:.05,f:fmt.x},{t:'range',k:'drag',l:'空気の抵抗',min:0,max:4,step:.05,f:fmt.f2}]},
  {title:'生地',items:[
   {t:'choice',k:'mat',l:'生地',o:{silk:'シルク',satin:'サテン',velvet:'ベルベット',cotton:'綿',organza:'オーガンジー',lame:'ラメ',rubber:'ゴム膜',paper:'紙'},cols:4,pick:v=>MAT[v]},
   {t:'range',k:'stiff',l:'かたさ',min:0,max:1,step:.01,f:fmt.pct},{t:'range',k:'elastic',l:'伸びやすさ',min:0,max:1,step:.02,f:fmt.or0(fmt.pct)},{t:'range',k:'air',l:'風の受けやすさ',min:.1,max:3,step:.05,f:fmt.f2},{t:'range',k:'friction',l:'すべりにくさ',min:0,max:1,step:.05,f:fmt.pct},
   {t:'range',k:'gloss',l:'つや',min:0,max:1,step:.01,f:fmt.pct},{t:'range',k:'aniso',l:'糸に沿ったつや',min:0,max:1,step:.01,f:fmt.pct},{t:'range',k:'metal',l:'金属感',min:0,max:1,step:.01,f:fmt.pct},{t:'range',k:'sheen',l:'毛足の光',min:0,max:3,step:.05,f:fmt.f2},{t:'range',k:'trans',l:'光を通す量',min:0,max:1.5,step:.05,f:fmt.f2},{t:'range',k:'sheer',l:'透け',min:0,max:1,step:.02,f:fmt.or0(fmt.pct)},
   {t:'range',k:'wrinkle',l:'細かいしわ',min:0,max:2,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'weave',l:'織り目',min:0,max:1.5,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'threads',l:'織り目の細かさ',min:20,max:400,step:10,f:String,show:s=>s.weave>0}],closed:true},
  {title:'光と影',items:[
   {t:'range',k:'light',l:'光の強さ',min:0,max:4,step:.05,f:fmt.f2},{t:'range',k:'lightYaw',l:'光の横の向き',min:-180,max:180,step:1,f:fmt.deg},{t:'range',k:'lightPitch',l:'光の高さ',min:-20,max:88,step:1,f:fmt.deg},{t:'range',k:'amb',l:'まわりの明るさ',min:0,max:2,step:.05,f:fmt.f2},{t:'range',k:'rim',l:'輪郭の光',min:0,max:2,step:.05,f:fmt.or0(fmt.f2)},
   {t:'range',k:'shadowK',l:'布の中の影',min:0,max:1,step:.05,f:fmt.pct},{t:'range',k:'floorShadow',l:'壁・床へ落ちる影',min:0,max:1,step:.05,f:fmt.pct},{t:'toggle',k:'floorOn',l:'床を見せる',show:L('drape')},{t:'color',k:'floorCol',l:'床の色',show:s=>s.layout==='drape'&&s.floorOn}],closed:true},
  {title:'計算の細かさ',items:[{t:'range',k:'cells',l:'布の網の細かさ',min:50,max:260,step:10,f:String,reset:1,fix:1},{t:'range',k:'quality',l:'計算の回数',min:4,max:24,step:1,f:String,fix:1},{t:'note',x:'重いときは網の細かさを80くらいにしてください。書き出しは重くてもコマ落ちしません。'}],closed:true}]
});
