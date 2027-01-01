import {createTool,fmt} from './kit.js?v=20261231-14';
import {createEngine} from './engine.js?v=20261231-14';
const morph=s=>['text','human','wall'].includes(s.form),free=s=>s.form!=='wall';
createTool({
 no:'T-0023',name:'Liquid Metal',file:'LiquidMetal',engine:createEngine,rates:{envSpin:'rate'},shape:true,camera:{min:2,max:12},minPitch:-60,lite:true,sec:8,pulse:'しずくの大きさの反応',
 defaults:{form:'drops',motion:'drift',shapeSrc:'text',pose:'dance',count:12,size:.52,vary:.6,spread:1,tension:.55,ripple:.05,rippleFreq:1.4,hold:.45,thick:.22,build:1,env:'studio',envTurn:0,envSpin:0,rough:.08,film:0,bounce:true,metal:'#E9ECEF',colors:['#00C8FF','#FF2E88','#FFB020'],dist:6,fov:36,glow:.25,yaw:0,pitch:6},
 looks:{
  mercury:['水銀のしずく',{}],
  gold:['溶ける金の文字',{form:'text',text:'GOLD',metal:'#FFC24A',env:'studio',count:18,size:.42,tension:.22,hold:.5,ripple:.012,sec:10,yaw:-14,pitch:4,dist:5},['#FFC24A']],
  human:['液体金属の人',{form:'human',pose:'dance',count:14,size:.42,hold:.6,ripple:.035,rippleFreq:2.2,sec:12,dist:7,pitch:3,env:'studio'},['#E9ECEF']],
  split:['分裂と融合',{motion:'split',count:10,size:.62,vary:.35,tension:.7,env:'sunset',ripple:.03},['#FF8A3C','#1F3A78']],
  neon:['ネオンの映り込み',{env:'color',metal:'#FFFFFF',motion:'orbit',count:14,size:.46,ripple:.12,rippleFreq:1.1,rough:.04},['#00C8FF','#FF2E88']],
  ring:['ねじれる輪',{form:'ring',count:5,size:.26,motion:'orbit',env:'studio',metal:'#D9DEE6',ripple:.05,envSpin:1,pitch:24,dist:6},['#D9DEE6']],
  pool:['水銀の池',{form:'pool',motion:'rise',count:14,size:.36,tension:.75,ripple:.14,rippleFreq:1.5,pitch:14,dist:6.5,env:'sunset'},['#FF8A3C','#4A2030']],
  oil:['虹色の膜',{film:.7,metal:'#FFFFFF',motion:'pulse',count:20,size:.42,tension:.6,ripple:.1,env:'studio'},['#7B5CFF','#30E0C0']],
  facade:['建物を流れる金属',{form:'wall',motion:'rise',count:22,size:.42,hold:.5,ripple:.35,thick:.3,tension:.35,clip:'inside',env:'studio',sec:12},['#B8C0CC']],
  zebra:['しま模様の反射',{env:'stripe',motion:'drift',count:9,size:.7,tension:.8,ripple:.09},['#FFFFFF','#111111']]
 },
 themes:[['クローム',{metal:'#E9ECEF'}],['水銀',{metal:'#C9CFD8'}],['金',{metal:'#FFC24A'}],['銅',{metal:'#F08A5A'}],['ローズ',{metal:'#F5B0A8'}],['黒鉄',{metal:'#4A4E57'}],['青鋼',{metal:'#6FA0E8'}],['緑青',{metal:'#5FC9A4'}],['紫',{metal:'#A070F0'}],['赤',{metal:'#E03030'}]],
 colors:[{t:'color',k:'metal',l:'金属の色'},{t:'palette',k:'colors',l:'照明の色（「色の照明」のとき）',max:3}],
 outputs:{height:'高さマップ'},outputNotes:{height:'手前ほど白い素材です。After Effectsの「ディスプレイスメントマップ」などに使えます。'},
 groups:[
  {title:'形',items:[
   {t:'choice',k:'form',l:'何の形になるか',o:{drops:'しずく',text:'文字・ロゴ',human:'人',ring:'輪',pool:'池',wall:'建物の壁'},cols:3,pick:v=>v==='wall'?{clip:'inside'}:{}},
   {t:'text',k:'text',l:'文字（／で改行）',show:s=>s.form==='text'},{t:'files',slots:[['logo','ロゴ・シルエット画像']],show:s=>s.form==='text',note:'透過PNGか、白地に黒の絵を使えます。'},
   {t:'choice',k:'pose',l:'人の動き',o:{dance:'踊る',walk:'歩く',float:'漂う'},show:s=>s.form==='human'},{t:'range',k:'build',l:'体の太さ',min:.6,max:1.8,step:.05,f:fmt.x,show:s=>s.form==='human'},
   {t:'range',k:'hold',l:'形を保つ長さ',min:0,max:1,step:.05,f:v=>v>=1?'ずっと':fmt.pct(v),show:morph,fix:1},
   {t:'range',k:'thick',l:'厚み',min:.05,max:.8,step:.01,f:fmt.f2,show:s=>s.form==='text'||s.form==='wall'},
   {t:'note',x:'「建物の壁」は正面固定で、出力の画素と建物の位置がそのまま重なります。左の「素材・プロジェクト」でBlackを読み込んでください。',show:s=>s.form==='wall'}]},
  {title:'しずくの動き',items:[
   {t:'choice',k:'motion',l:'動き',o:{drift:'漂う',orbit:'めぐる',split:'分裂・融合',rise:'昇る',pulse:'脈打つ'},rand:1},
   {t:'range',k:'count',l:'しずくの数',min:0,max:24,step:1,f:fmt.or0(v=>v+' 個')},{t:'range',k:'size',l:'大きさ',min:.1,max:1.2,step:.02,f:fmt.f2},{t:'range',k:'vary',l:'大きさのばらつき',min:0,max:1,step:.05,f:fmt.pct},
   {t:'range',k:'spread',l:'広がり',min:.2,max:2,step:.05,f:fmt.x},{t:'range',k:'tension',l:'くっつきやすさ（表面張力）',min:.02,max:1.5,step:.02,f:fmt.f2},
   {t:'range',k:'ripple',l:'表面の波',min:0,max:.4,step:.005,f:fmt.or0(fmt.f3)},{t:'range',k:'rippleFreq',l:'波の細かさ',min:.5,max:5,step:.1,f:fmt.f1}]},
  {title:'質感・映り込み',items:[
   {t:'choice',k:'env',l:'映り込む景色',o:{studio:'スタジオ',sunset:'夕景',color:'色の照明',stripe:'しま模様'},cols:4,rand:1},
   {t:'range',k:'envTurn',l:'景色の向き',min:-180,max:180,step:1,f:fmt.deg},{t:'range',k:'envSpin',l:'景色の回転（1周あたり）',min:-3,max:3,step:1,f:fmt.or0(v=>v+' 回')},
   {t:'range',k:'rough',l:'ぼやけ（磨き ⇄ つや消し）',min:0,max:.8,step:.01,f:fmt.pct},{t:'range',k:'film',l:'虹色の膜',min:0,max:1.5,step:.05,f:fmt.or0(fmt.f2)},{t:'toggle',k:'bounce',l:'金属どうしの映り込み'}]}]
});
