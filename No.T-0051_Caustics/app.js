import {createTool,fmt} from './kit.js?v=20261231-13';
import {createEngine} from './engine.js?v=20261231-13';
const F=(...a)=>s=>a.includes(s.surf),G=s=>s.goal!=='none';
createTool({
 no:'T-0051',name:'Caustics Generator',file:'Caustics',engine:createEngine,rates:{evo:'rate',ringN:'rate',turn:'rate',lightTurn:'rate'},shape:true,building:true,sec:10,pulse:'波の高さの反応',
 defaults:{surf:'water',scale:1,amount:1,evo:3,choppy:1,waves:18,dir:35,spread:.7,rough:.52,facet:1,lens:.5,turn:1,depth:.75,ior:1.33,disp:.35,spec:7,
  ring:0,ringMode:'drop',ringN:2,ringF:1.2,ringD:1.1,points:[[960,540]],shapeK:0,shapeSrc:'text',text:'LIGHT',goal:'none',goalAnim:'inout',goalHold:.4,goalK:1,goalKeep:.06,goalSoft:2,goalBack:.12,
  lightTilt:0,lightYaw:30,lightMove:0,lightTurn:0,soft:.35,peak:40,cut:.55,gain:1,sharp:1.15,base:.25,rainbow:1,colors:['#1587B8','#7FE6FF','#FFFFFF'],deepCol:'#03263A',floorOn:true,refr:1,glint:0,mesh:900,glow:.4,glowSize:.8},
 looks:{
  pool:['プールの底',{}],
  calm:['静かな水面',{scale:.8,evo:2,rough:.25,depth:1.5,waves:14,colors:['#0E6E74','#8CF2D8','#FFFDF0'],deepCol:'#022A2C',sec:14}],
  drops:['しずくの波紋',{ring:.55,amount:.9,scale:.8,points:[[620,430],[1330,700]],ringN:2,colors:['#2F6BFF','#A8D0FF','#FFFFFF'],deepCol:'#050F33',cut:.75}],
  crystal:['プリズムの虹',{surf:'crystal',scale:1.5,depth:1,ior:1.5,disp:1.5,spec:20,mesh:700,cut:.35,base:0,evo:1,turn:1,lens:.45,facet:1.1,colors:['#FFFFFF'],soft:.8,gain:.55,sec:16,glow:.6}],
  glass:['ガラス越しの光',{surf:'glass',scale:1.1,depth:1.2,ior:1.5,disp:.5,spec:12,soft:.7,evo:1,rough:.3,cut:.7,base:0,colors:['#C98A3C','#FFE0A3','#FFFFFF'],sec:14,lightTurn:1,lightMove:.4}],
  gather:['光が集まって文字になる',{goal:'shape',goalAnim:'inout',goalHold:.35,cut:.35,colors:['#1A7BFF','#8FE3FF','#FFFFFF'],deepCol:'#020A1E',disp:.5,sec:10,amount:1.1}],
  windows:['光が窓に集まる',{goal:'window',goalAnim:'inout',goalHold:.35,cut:.35,colors:['#FF8A2B','#FFD98A','#FFFFFF'],deepCol:'#1A0A02',disp:.4,sec:10,clip:'inside',base:.1},null,true],
  curtain:['型板ガラスの縦筋',{surf:'pane',scale:.8,depth:.9,ior:1.5,disp:.5,spec:16,soft:.7,mesh:700,evo:1,cut:.7,base:0,colors:['#7B5CFF','#FF9AE1','#FFFFFF'],sec:12}],
  letter:['文字のレンズ',{shapeK:1.6,amount:.35,scale:1.1,cut:.7,colors:['#18A999','#C8FFE8','#FFFFFF'],deepCol:'#01201C',depth:.6}],
  gold:['夕日の海',{scale:1.3,evo:4,lightTilt:48,lightYaw:0,depth:.6,colors:['#B33A0E','#FFA23A','#FFF2C8'],deepCol:'#2A0A05',glint:.35,rough:.5}]
 },
 themes:[['水色',{colors:['#1587B8','#7FE6FF','#FFFFFF'],deepCol:'#03263A'}],['深い青',{colors:['#2F6BFF','#A8D0FF','#FFFFFF'],deepCol:'#050F33'}],['緑',{colors:['#0E6E74','#8CF2D8','#FFFDF0'],deepCol:'#022A2C'}],['金',{colors:['#C98A3C','#FFE0A3','#FFFFFF'],deepCol:'#1A0F02'}],['夕焼け',{colors:['#B33A0E','#FFA23A','#FFF2C8'],deepCol:'#2A0A05'}],['紫',{colors:['#7B5CFF','#FF9AE1','#FFFFFF'],deepCol:'#12062E'}],['桃',{colors:['#FF4F7B','#FFC2D1','#FFFFFF'],deepCol:'#2A0410'}],['白',{colors:['#FFFFFF'],deepCol:'#000000'}]],
 colors:[{t:'palette',k:'colors',l:'光の色（弱い → 強い）',max:6},{t:'color',k:'deepCol',l:'下地の色'},{t:'range',k:'base',l:'下地の明るさ',min:0,max:2,step:.05,f:fmt.or0(fmt.f2)},{t:'note',x:'黒を背景に加算で合成するときは、下地の明るさを0にしてください。'}],
 groups:[
  {title:'光を曲げる面',items:[
   {t:'choice',k:'surf',l:'面の種類',o:{water:'水面',glass:'ゆがんだガラス',crystal:'結晶・プリズム',pane:'型板ガラス'},cols:2,pick:v=>v==='water'?{ior:1.33}:{ior:1.5}},
   {t:'range',k:'scale',l:'模様の細かさ',min:.2,max:4,step:.05,f:fmt.x},{t:'range',k:'amount',l:'うねりの強さ',min:0,max:3,step:.02,f:fmt.f2},{t:'range',k:'evo',l:'変化の速さ（1周あたり）',min:0,max:12,step:1,f:fmt.or0(String,'止まる')},
   {t:'range',k:'rough',l:'細かい波',min:0,max:1,step:.02,f:fmt.pct,show:F('water','glass','pane')},{t:'range',k:'choppy',l:'波のよじれ',min:0,max:3,step:.05,f:fmt.f2,show:F('water')},{t:'range',k:'waves',l:'波の数',min:3,max:28,step:1,f:String,show:F('water')},{t:'range',k:'dir',l:'波の向き',min:-180,max:180,step:1,f:fmt.deg,show:F('water')},{t:'range',k:'spread',l:'向きのばらつき',min:.02,max:1,step:.02,f:fmt.pct,show:F('water')},
   {t:'range',k:'facet',l:'面の傾き',min:0,max:3,step:.05,f:fmt.f2,show:F('crystal')},{t:'range',k:'lens',l:'面のふくらみ',min:-2,max:2,step:.05,f:fmt.f2,show:F('crystal')},{t:'range',k:'turn',l:'面の回転（1周あたり）',min:0,max:6,step:1,f:fmt.or0(v=>v+' 回'),show:F('crystal')}]},
  {title:'光が集まる形',items:[
   {t:'choice',k:'goal',l:'集まる先',o:{none:'なし',shape:'文字・ロゴ',image:'画像',window:'建物の窓',edge:'建物の縁'},cols:3},
   {t:'text',k:'text',l:'文字（／で改行）',shape:1,show:s=>s.goal==='shape'||s.shapeK!==0},{t:'files',slots:[['logo','ロゴ・シルエット画像']],show:s=>s.goal==='shape'||s.shapeK!==0},{t:'files',slots:[['goal','光で描く画像（明るい所に集まる）']],show:s=>s.goal==='image'},
   {t:'choice',k:'goalAnim',l:'集まり方',o:{inout:'集まって、ほどける',stay:'ずっと集まる'},show:G},{t:'range',k:'goalHold',l:'形を保つ長さ',min:0,max:.9,step:.05,f:fmt.pct,show:s=>G(s)&&s.goalAnim==='inout'},{t:'range',k:'goalK',l:'集まる強さ',min:0,max:1.3,step:.01,f:fmt.pct,show:G},{t:'range',k:'goalKeep',l:'形の中に残すゆらぎ',min:0,max:.6,step:.01,f:fmt.or0(fmt.pct),show:G},{t:'range',k:'goalBack',l:'形の外に残す光',min:.02,max:1,step:.02,f:fmt.pct,show:G},{t:'range',k:'goalSoft',l:'形のやわらかさ',min:0,max:8,step:1,f:String,show:G},
   {t:'range',k:'shapeK',l:'文字の形のレンズ',min:-3,max:3,step:.05,f:fmt.or0(fmt.f2)}]},
  {title:'波紋',items:[{t:'range',k:'ring',l:'波紋の強さ',min:0,max:4,step:.05,f:fmt.or0(fmt.f2)},{t:'choice',k:'ringMode',l:'波紋の種類',o:{drop:'しずくが落ちる',wave:'出し続ける'},show:s=>s.ring>0},{t:'points',k:'points',l:'波紋の中心',max:12,show:s=>s.ring>0},{t:'range',k:'ringN',l:'落ちる回数（1周あたり）',min:1,max:12,step:1,f:v=>v+' 回',show:s=>s.ring>0&&s.ringMode==='drop'},{t:'range',k:'ringF',l:'広がる速さ',min:.3,max:3,step:.05,f:fmt.f2,show:s=>s.ring>0&&s.ringMode==='drop'},{t:'range',k:'ringD',l:'弱まり方',min:.1,max:4,step:.05,f:fmt.f2,show:s=>s.ring>0}]},
  {title:'光源と屈折',items:[
   {t:'range',k:'depth',l:'面から壁までの距離',min:.05,max:4,step:.01,f:fmt.f2},{t:'range',k:'ior',l:'屈折率',min:1.02,max:2.5,step:.01,f:fmt.f2},{t:'range',k:'disp',l:'虹のにじみ（分光）',min:0,max:3,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'spec',l:'分ける色の数（重さ）',min:3,max:24,step:1,f:String,show:s=>s.disp>0,fix:1},
   {t:'range',k:'lightTilt',l:'光の傾き',min:0,max:70,step:1,f:fmt.deg},{t:'range',k:'lightYaw',l:'光の向き',min:-180,max:180,step:1,f:fmt.deg},{t:'range',k:'lightTurn',l:'光源が回る（1周あたり）',min:-4,max:4,step:1,f:fmt.or0(v=>v+' 回','動かない')},{t:'range',k:'lightMove',l:'光源の動く幅',min:0,max:2,step:.05,f:fmt.f2,show:s=>s.lightTurn!==0},
   {t:'range',k:'soft',l:'光源の大きさ（ぼけ）',min:0,max:6,step:.05,f:fmt.f2}]},
  {title:'模様の仕上げ',items:[{t:'range',k:'gain',l:'光の強さ',min:.1,max:5,step:.05,f:fmt.f2},{t:'range',k:'cut',l:'暗い所を切る',min:0,max:3,step:.02,f:fmt.f2},{t:'range',k:'sharp',l:'線の締まり',min:.5,max:3,step:.05,f:fmt.f2},{t:'range',k:'rainbow',l:'虹色の濃さ',min:0,max:1,step:.05,f:fmt.pct},{t:'range',k:'glint',l:'水面のきらめき',min:0,max:3,step:.05,f:fmt.or0(fmt.f2)},
   {t:'files',slots:[['floor','光を当てる画像（床・壁の写真）']]},{t:'toggle',k:'floorOn',l:'画像に光を当てる'},{t:'range',k:'refr',l:'画像のゆがみ',min:0,max:4,step:.05,f:fmt.or0(fmt.f2)},
   {t:'range',k:'peak',l:'明るさの上限',min:4,max:200,step:2,f:String},{t:'range',k:'mesh',l:'光の網の細かさ（重さ）',min:300,max:1600,step:50,f:String,fix:1}]}]
});
