import {createTool,fmt} from './kit.js?v=20261231-14';
import {createEngine} from './engine.js?v=20261231-14';
import {loadModel} from './models.js?v=20261231-14';
const col=s=>s.scene==='collapse',pour=s=>s.scene==='pour'||s.scene==='facade',wall=s=>s.scene==='facade'||col(s)&&s.shape==='wall',sec=v=>v.toFixed(1)+' 秒';
const SAND=['#8A5A2B','#D9A860','#F3D9A0'];
const SHAPES={text:'文字・ロゴ',sphere:'球',cube:'立方体',torus:'輪',human:'人',castle:'砂の城',model:'3Dモデル',wall:'建物の壁'};
createTool({
 no:'T-0022',name:'Granular Matter',file:'GranularMatter',engine:createEngine,rates:{slow:'rate'},shape:true,stateful:true,building:true,camera:{min:1.5,max:10},minPitch:-10,lite:true,sec:8,keep:['amount'],
 unload:{model(api,set){api.model=null;if(api.state.shape==='model')set({shape:'text'})}},
 loaders:{async model(f,api,set){api.model=await loadModel(f);set({shape:'model',scene:'collapse'})}},dropSlot:f=>/\.(obj|glb)$/i.test(f.name)?'model':null,
 cams:[['正面',{yaw:0,pitch:6}],['斜め',{yaw:-32,pitch:20}],['真上',{yaw:0,pitch:80}],['低く',{yaw:14,pitch:1}]],
 defaults:{scene:'collapse',shape:'text',goalShape:'same',shapeSrc:'text',text:'SAND',text2:'DUST',depth:.4,amount:64,sub:6,slow:1,start:.6,spread:1.8,order:'left',rebuild:false,backAt:5,backDur:1.6,backSpread:.8,backOrder:'bottom',
  points:[[960,120]],mouth:.09,pile:1,pourSec:6,neck:.07,solid:'window',floor:true,friction:.6,cohesion:0,gravity:5,wind:0,windDir:0,turb:0,
  fine:16,jitter:.6,colorBy:0,colorVar:.22,rough:.4,glint:.25,heat:0,sun:1,lightDir:-42,lightHeight:42,ambient:.8,rimAmt:.25,shadow:.85,ground:.5,colors:SAND,light:'#FFF2DC',rim:'#6FA8FF',floorC:'#5A4630',yaw:-16,pitch:12,dist:5.6,fov:34,glow:.15},
 looks:{
  sand:['砂の文字が崩れる',{}],
  castle:['砂の城の崩壊',{shape:'castle',order:'top',spread:2.6,yaw:-28,pitch:18,dist:6,friction:.75,cohesion:.2}],
  human:['砂の人が風に散る',{shape:'human',order:'top',spread:4.5,wind:1.1,turb:.8,gravity:2.2,yaw:0,pitch:5,dist:4.6,sec:9,colors:['#B07A45','#E8C590','#FFF0CC']}],
  hourglass:['砂時計',{scene:'hourglass',sec:14,yaw:0,pitch:8,dist:4.4,friction:.35,colors:['#C98A3A','#FFD488'],ground:0}],
  pour:['注いで山になる',{scene:'pour',pourSec:7,sec:10,points:[[960,60]],yaw:0,pitch:16,dist:5,friction:.8,colorBy:3,colors:['#FF5A7A','#FFC24A','#3FD0C0','#4F7BFF']}],
  gold:['金の粉でロゴ再生',{rebuild:true,order:'random',spread:1.2,backAt:4,sec:8,colors:['#7A4A08','#FFB52E','#FFE9A8'],glint:1.2,text:'GOLD',light:'#FFE8C0',floorC:'#241806',yaw:0,pitch:6,glow:.4},['#FFB52E','#7A4A08']],
  facade:['窓の上に積もる',{scene:'facade',clip:'inside',points:[[330,20],[700,20],[960,20],[1220,20],[1590,20]],pourSec:7,sec:11,friction:.9,cohesion:.25,colors:['#DDE8F5','#FFFFFF'],light:'#FFFFFF',mouth:.1,pile:1.3,lightDir:-30,ambient:1.1,colorVar:.12},['#FFFFFF','#A9BFD8']],
  wall:['壁が砂になって崩れる',{shape:'wall',clip:'none',order:'bottom',spread:2.6,rebuild:true,backAt:6,sec:10,depth:.25,colors:['#9C8F80','#D8CCBC'],amount:64,lightHeight:35},['#D8CCBC','#9C8F80'],true],
  ember:['火の粉になって消える',{shape:'text',text:'FIRE',order:'bottom',spread:3.2,wind:.8,windDir:62,turb:1.2,gravity:.5,heat:1.1,colors:['#FF3A08','#FF9A20','#FFE08A'],ambient:.12,sun:.35,ground:0,glow:.9,glint:0,sec:7,yaw:0,pitch:3},['#FF3A08','#FFE08A']],
  morph:['文字から文字へ',{text:'SAND',goalShape:'text2',rebuild:true,order:'center',spread:1,backAt:3.4,sec:7,colorBy:1,colors:['#2B6CFF','#7FE0FF','#FFFFFF'],yaw:0,pitch:6,floorC:'#10233A'}]
 },
 themes:[['砂',{colors:SAND}],['白砂・雪',{colors:['#C9D6E6','#FFFFFF']}],['金粉',{colors:['#7A4A08','#FFB52E','#FFE9A8']}],['鉄粉',{colors:['#15171B','#5A616C']}],['赤土',{colors:['#5A1E10','#B8502C','#E89060']}],['藍',{colors:['#0A1C4A','#2F6BE0','#BFE0FF']}],['抹茶',{colors:['#23400F','#7FB03A','#E2F2A8']}],['桜',{colors:['#E0608A','#FFB8CE','#FFF0F4']}],['色砂',{colors:['#FF5A7A','#FFC24A','#3FD0C0','#4F7BFF']}],['灰',{colors:['#2A2A2C','#77777A','#C8C8CA']}]],
 colors:[{t:'palette',k:'colors',l:'粒の色',max:6},{t:'color',k:'light',l:'光の色'},{t:'color',k:'rim',l:'逆からの光の色'},{t:'color',k:'floorC',l:'床の色'}],
 outputs:{depth:'奥行きマップ'},outputNotes:{depth:'手前が白、奥が黒の素材です。'},
 groups:[
  {title:'場面',items:[
   {t:'choice',k:'scene',l:'何をするか',o:{collapse:'形が崩れる',pour:'注ぐ',hourglass:'砂時計',facade:'建物に積もる'},cols:2,reset:1,pick:v=>v==='facade'?{clip:'inside'}:{}},
   {t:'choice',k:'shape',l:'元の形',o:SHAPES,cols:4,reset:1,show:col},
   {t:'text',k:'text',l:'文字（／で改行）',reset:1,shape:1,show:s=>col(s)&&s.shape==='text'},{t:'files',slots:[['logo','ロゴ・シルエット画像']],show:s=>col(s)&&s.shape==='text'},
   {t:'files',slots:[['model','3Dモデル']],accept:'.obj,.glb',show:s=>col(s)&&s.shape==='model',note:'OBJかGLB（圧縮なし・60万面まで）。閉じた形のモデルが向いています。読み込むまでは球で表示します。'},
   {t:'range',k:'depth',l:'厚み',min:.1,max:1.2,step:.05,f:fmt.f2,reset:1,show:s=>col(s)&&['text','wall'].includes(s.shape)||s.scene==='facade'},
   {t:'choice',k:'solid',l:'粒が当たるもの',o:{window:'窓（上に積もる）',wall:'壁（窓の中にたまる）'},cols:2,reset:1,show:s=>s.scene==='facade'},{t:'toggle',k:'floor',l:'画面の下で止める',reset:1,show:wall},
   {t:'points',k:'points',l:'注ぎ口',max:8,reset:1,show:pour,note:'「窓の中にためる」ときは、窓の中に置いてください。'},
   {t:'range',k:'mouth',l:'注ぎ口の太さ',min:.03,max:.5,step:.01,f:fmt.f2,reset:1,show:pour},{t:'range',k:'pourSec',l:'注ぐ時間',min:1,max:20,step:.5,f:sec,reset:1,show:pour},{t:'range',k:'pile',l:'注ぐ量',min:.2,max:3,step:.05,f:fmt.x,reset:1,show:pour},
   {t:'range',k:'neck',l:'くびれの太さ',min:.04,max:.2,step:.005,f:fmt.f3,reset:1,show:s=>s.scene==='hourglass'},
   {t:'note',x:'「建物の壁」と「建物に積もる」は正面固定で、出力の画素と建物の位置がそのまま重なります。',show:wall}]},
  {title:'崩れ方',items:[
   {t:'range',k:'start',l:'動き出すまで',min:0,max:5,step:.1,f:sec,reset:1},{t:'range',k:'spread',l:'崩れが広がる時間',min:0,max:12,step:.1,f:fmt.or0(sec,'一斉'),reset:1,show:col},
   {t:'choice',k:'order',l:'崩れる順番',o:{all:'一斉',top:'上から',bottom:'下から',left:'左から',right:'右から',center:'中心から',random:'ばらばら'},cols:4,reset:1,show:col,rand:1},
   {t:'toggle',k:'rebuild',l:'もう一度組み上がる',reset:1,show:col},
   {t:'choice',k:'goalShape',l:'組み上がる形',o:{same:'元の形',text2:'別の文字',sphere:'球',cube:'立方体',human:'人',castle:'砂の城'},reset:1,show:s=>col(s)&&s.rebuild&&s.shape!=='wall'},{t:'text',k:'text2',l:'別の文字',reset:1,show:s=>col(s)&&s.rebuild&&s.goalShape==='text2'},
   {t:'range',k:'backAt',l:'組み上がり始める時刻',min:1,max:20,step:.1,f:sec,reset:1,show:s=>col(s)&&s.rebuild},{t:'range',k:'backDur',l:'1粒が戻る時間',min:.4,max:5,step:.1,f:sec,show:s=>col(s)&&s.rebuild},{t:'range',k:'backSpread',l:'組み上がりの時間差',min:0,max:6,step:.1,f:sec,reset:1,show:s=>col(s)&&s.rebuild},
   {t:'choice',k:'backOrder',l:'組み上がる順番',o:{bottom:'下から',left:'左から',random:'ばらばら'},reset:1,show:s=>col(s)&&s.rebuild}]},
  {title:'粒の物理',items:[
   {t:'choice',k:'amount',l:'粒の数',o:{16:'1.6万',32:'3.3万',64:'6.6万',128:'13万'},cols:4,reset:1,fix:1},
   {t:'range',k:'friction',l:'摩擦（山の急さ）',min:0,max:1.5,step:.05,f:fmt.f2},{t:'range',k:'cohesion',l:'くっつきやすさ（湿り気）',min:0,max:1,step:.05,f:fmt.or0(fmt.f2,'乾いた砂')},{t:'range',k:'gravity',l:'重力',min:-3,max:12,step:.1,f:fmt.f1},
   {t:'range',k:'wind',l:'風の強さ',min:0,max:4,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'windDir',l:'風の向き（0°=右、90°=上）',min:-180,max:180,step:1,f:fmt.deg},{t:'range',k:'turb',l:'風の乱れ',min:0,max:3,step:.05,f:fmt.or0(fmt.f2)},
   {t:'range',k:'slow',l:'時間の速さ',min:.2,max:1.5,step:.05,f:fmt.x,reset:1},{t:'range',k:'sub',l:'計算の細かさ（重さ）',min:3,max:12,step:1,f:v=>v+' 回/コマ'}]},
  {title:'粒の見た目・光',items:[
   {t:'choice',k:'fine',l:'1粒の描き方',o:{1:'大きな粒',4:'粗い砂',8:'砂',16:'細かい砂',32:'粉'},cols:5},{t:'range',k:'jitter',l:'大きさのばらつき',min:0,max:1,step:.05,f:fmt.pct},
   {t:'choice',k:'colorBy',l:'色のつけ方',o:{0:'ばらばら',1:'高さ',3:'しま（地層）',2:'速さ',4:'ロゴの色'},cols:5},{t:'range',k:'colorVar',l:'明るさのむら',min:0,max:1.2,step:.05,f:fmt.pct},
   {t:'range',k:'glint',l:'きらめき',min:0,max:3,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'heat',l:'発光（火の粉）',min:0,max:3,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'rough',l:'ざらつき',min:0,max:1,step:.05,f:fmt.pct},
   {t:'range',k:'sun',l:'光の強さ',min:0,max:3,step:.05,f:fmt.f2},{t:'range',k:'lightDir',l:'光の向き',min:-180,max:180,step:1,f:fmt.deg},{t:'range',k:'lightHeight',l:'光の高さ',min:5,max:88,step:1,f:fmt.deg},{t:'range',k:'ambient',l:'影の明るさ',min:0,max:2,step:.05,f:fmt.f2},{t:'range',k:'rimAmt',l:'逆からの光',min:0,max:2,step:.05,f:fmt.f2},{t:'range',k:'shadow',l:'落ちる影',min:0,max:1,step:.05,f:fmt.pct},{t:'range',k:'ground',l:'床を見せる',min:0,max:1,step:.05,f:fmt.or0(fmt.pct,'なし'),show:s=>!wall(s)}]}]
});
