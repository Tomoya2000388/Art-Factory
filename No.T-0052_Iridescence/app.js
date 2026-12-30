import {createTool,fmt} from './kit.js?v=20261231-11';
import {createEngine} from './engine.js?v=20261231-11';
const F=(...a)=>s=>a.includes(s.form),D3=F('bubble','swarm','blob','ring');
createTool({
 no:'T-0052',name:'Iridescence Lab',file:'Iridescence',engine:createEngine,rates:{evo:'rate',flowN:'rate',spin:'rate',rise:'rate'},shape:true,building:true,camera:{min:1.2,max:9},sec:12,pulse:'膜の厚さの反応',
 defaults:{form:'film',thick:420,vary:.9,grad:.35,scale:.9,evo:1,swirl:1,flow:0,flowN:1,flowDir:-90,n1:1.33,n2:1,angleK:1,bump:.35,bumpS:.7,crease:0,strength:3,vivid:1.2,rough:.5,base:0,baseCol:'#101418',envCol:'#FFFFFF',env:'studio',
  colorMode:'real',colors:['#FF4FA3','#FFD84F','#3BE8B0','#3C7BFF'],bands:0,grating:0,rim:.5,count:16,bubSize:1,rise:1,edge:1,shapeD:1,cover:.55,ground:1,spin:0,blobK:1,shapeSrc:'text',text:'PRISM',yaw:0,pitch:0,dist:3.4,fov:36,glow:.25},
 looks:{
  soap:['シャボン膜',{},['#FF6FB5','#7CF2C4','#5AA0FF']],
  bubble:['シャボン玉',{form:'bubble',env:'studio',rough:.05,vary:.55,grad:.5,thick:480,bump:.12,scale:1.1,strength:2.4,swirl:1.3},['#9BE8FF','#FF9BE0','#FFE69B']],
  swarm:['シャボン玉の群れ',{form:'swarm',env:'sky',rough:.03,vary:.45,grad:.4,thick:430,bump:.1,strength:2.4,sec:16},['#B9F0FF','#FFC2EC']],
  oil:['路面の油膜',{form:'oil',thick:520,vary:.5,scale:1,grad:0,n1:1.47,n2:1.33,base:.22,baseCol:'#23262B',strength:1.1,rough:.8,bump:.1,env:'sky',vivid:1.6},['#2A2E33','#C85BFF','#3BE8B0']],
  pearl:['真珠のしずく',{form:'blob',n1:1.55,n2:1.9,thick:360,vary:.3,base:.55,baseCol:'#EFE4DC',strength:.75,rough:.35,vivid:1,bump:.05,grad:0,rim:.3},['#FFF3EC','#FFD3E6','#CFEBFF']],
  foil:['ホログラム箔',{form:'film',crease:1.4,bumpS:.45,n1:1.5,n2:3,thick:460,vary:.25,grad:0,strength:.55,rough:.12,vivid:1.7,grating:.45,bump:.3,sec:10},['#C9B8FF','#8CFFE6','#FFB3D9']],
  beetle:['玉虫色のリング',{form:'ring',n1:1.6,n2:3.2,thick:330,vary:.18,strength:.8,rough:.12,vivid:2,grad:0,pitch:28,autoCam:'turn',base:0,bump:.05},['#0F8F4E','#C9E33B','#C2453B']],
  text:['虹色の文字',{form:'shape',n1:1.5,n2:2.6,thick:430,vary:.35,strength:1.3,rough:.12,vivid:1.7,bump:.2,edge:1},['#FF6FB5','#FFE36F','#6FD8FF']],
  wall:['虹が流れる建物',{form:'wall',clip:'inside',n1:1.5,n2:2.4,thick:450,vary:.7,strength:.75,rough:.5,vivid:1.7,flow:1.2,flowN:1,grad:0,scale:.7,edge:.8,bump:.15},['#7C5CFF','#3BE8B0','#FFB45A'],true],
  titan:['チタンの焼き色',{form:'film',n1:2.4,n2:3,thick:135,vary:.4,grad:.1,strength:.34,rough:.9,vivid:2.2,scale:.55,swirl:.5,bump:.05,env:'flat'},['#C9A24B','#7B3FA0','#2F6BD8']],
  pop:['色を選べる虹膜',{colorMode:'palette',n1:1.4,strength:3,vary:1.2,env:'flat',swirl:1.6,flow:.8,colors:['#FF2E88','#FFB02E','#2EE6C8','#6A3CFF']},['#FF2E88','#FFB02E','#2EE6C8']]
 },
 colors:[{t:'choice',k:'colorMode',l:'虹の色',o:{real:'本物の薄膜の色',palette:'自分で選ぶ'},cols:2},{t:'palette',k:'colors',l:'くり返す色',max:6,show:s=>s.colorMode==='palette'},{t:'color',k:'envCol',l:'まわりの光の色'},{t:'color',k:'baseCol',l:'下地の色'},{t:'range',k:'base',l:'下地の明るさ',min:0,max:2,step:.05,f:fmt.or0(fmt.f2)}],
 themes:[['本物の色',{colorMode:'real'}],['ネオン',{colorMode:'palette',colors:['#FF2E88','#FFB02E','#2EE6C8','#6A3CFF']}],['桜と空',{colorMode:'palette',colors:['#FFB7D5','#BFE3FF','#FFFFFF']}],['金と銅',{colorMode:'palette',colors:['#FFD27A','#C8642B','#FFF3D0']}],['青緑',{colorMode:'palette',colors:['#00E0C6','#0A5BFF','#C8FFF4']}],['夕焼け',{colorMode:'palette',colors:['#FF5A36','#FFC24A','#8A2BFF']}]],
 outputs:{thick:'膜の厚さ'},outputNotes:{thick:'膜が厚い所ほど白い素材です。After Effectsの置き換えマットや、色づけの元に使えます。立体の形では、平面で見た厚さになります。'},
 groups:[
  {title:'形',items:[
   {t:'choice',k:'form',l:'膜をはる形',o:{film:'平らな膜',bubble:'シャボン玉',swarm:'玉の群れ',oil:'油膜',shape:'文字・ロゴ',wall:'建物の壁',blob:'しずく',ring:'リング'},cols:4,pick:v=>v==='wall'?{clip:'inside'}:{}},
   {t:'text',k:'text',l:'文字（／で改行）',shape:1,show:F('shape')},{t:'files',slots:[['logo','ロゴ・シルエット画像']],show:F('shape')},
   {t:'range',k:'edge',l:'縁の丸み',min:.1,max:3,step:.05,f:fmt.f2,show:F('shape','wall')},{t:'range',k:'shapeD',l:'縁の厚み',min:0,max:2,step:.05,f:fmt.f2,show:F('shape','wall')},
   {t:'range',k:'count',l:'玉の数',min:1,max:32,step:1,f:String,show:F('swarm')},{t:'range',k:'bubSize',l:'玉の大きさ',min:.3,max:2,step:.05,f:fmt.x,show:F('bubble','swarm')},{t:'range',k:'rise',l:'昇る回数（1周あたり）',min:0,max:4,step:1,f:fmt.or0(v=>v+' 回','ただよう'),show:F('swarm')},
   {t:'range',k:'cover',l:'油の広がり',min:0,max:1,step:.02,f:fmt.pct,show:F('oil')},{t:'range',k:'ground',l:'路面のざらつき',min:0,max:2,step:.05,f:fmt.f2,show:F('oil')},
   {t:'range',k:'blobK',l:'形のゆがみ',min:0,max:2,step:.05,f:fmt.f2,show:F('blob','ring')},{t:'range',k:'spin',l:'回転（1周あたり）',min:-3,max:3,step:1,f:fmt.or0(v=>v+' 回'),show:F('blob','ring')},
   {t:'note',x:'平らな膜・油膜・文字・建物は正面固定です。カメラの設定は、シャボン玉・しずく・リングに効きます。'}]},
  {title:'膜の厚さ',items:[
   {t:'range',k:'thick',l:'厚さ',min:0,max:1400,step:10,f:v=>v+' nm'},{t:'range',k:'vary',l:'厚さのむら',min:0,max:2,step:.02,f:fmt.f2},{t:'range',k:'grad',l:'下ほど厚い（重みで垂れる）',min:-1.5,max:1.5,step:.05,f:fmt.f2},{t:'range',k:'scale',l:'むらの細かさ',min:.2,max:4,step:.05,f:fmt.x},{t:'range',k:'bands',l:'色の段（0でなめらか）',min:0,max:60,step:1,f:fmt.or0(String,'なめらか')}]},
  {title:'流れ',items:[{t:'range',k:'evo',l:'ゆらぎ（1周あたり）',min:0,max:5,step:1,f:fmt.or0(v=>v+' 回','止まる')},{t:'range',k:'swirl',l:'うず',min:0,max:4,step:.05,f:fmt.f2},{t:'range',k:'flow',l:'流れの長さ',min:0,max:4,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'flowN',l:'流れの速さ',min:1,max:6,step:1,f:v=>v+'x',show:s=>s.flow>0},{t:'range',k:'flowDir',l:'流れの向き',min:-180,max:180,step:1,f:fmt.deg,show:s=>s.flow>0}]},
  {title:'膜の光り方',items:[
   {t:'range',k:'n1',l:'膜の屈折率',min:1.05,max:3,step:.01,f:fmt.f2},{t:'range',k:'n2',l:'膜の下の屈折率',min:1,max:4,step:.05,f:fmt.f2},{t:'range',k:'angleK',l:'見る角度での色の変化',min:0,max:1,step:.02,f:fmt.pct},
   {t:'range',k:'strength',l:'反射の強さ',min:.1,max:8,step:.05,f:fmt.f2},{t:'range',k:'vivid',l:'虹の濃さ',min:0,max:3,step:.05,f:fmt.f2},{t:'range',k:'grating',l:'ホログラムの虹（回折）',min:0,max:2,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'rim',l:'輪郭の光',min:0,max:2,step:.05,f:fmt.or0(fmt.f2),show:D3},
   {t:'choice',k:'env',l:'映りこむ光',o:{studio:'スタジオ',sky:'空',ring:'リング',flat:'均一'},cols:4},{t:'range',k:'rough',l:'映りこみのぼけ',min:0,max:1,step:.02,f:fmt.pct}]},
  {title:'表面のでこぼこ',items:[{t:'range',k:'bump',l:'うねり',min:0,max:2.5,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'bumpS',l:'うねりの細かさ',min:.2,max:5,step:.1,f:fmt.x},{t:'range',k:'crease',l:'折り目（箔）',min:0,max:4,step:.05,f:fmt.or0(fmt.f2),show:F('film')}]}]
});
