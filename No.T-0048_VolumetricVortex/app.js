import {createTool,fmt} from './kit.js?v=20261231-12';
import {createEngine} from './engine.js?v=20261231-12';
const F=(...a)=>s=>a.includes(s.form),front={yaw:0,pitch:0,dist:3.0777,fov:36,panX:0,panY:0,autoCam:'none'};
const KIND={
 smoke:{lit:1,emit:0,absorb:1,aniso:.4,amb:.35,soft:.55,dens:4,stretch:1,flicker:0,stars:0,core:0,colBy:0},
 cloud:{lit:1,emit:0,absorb:1,aniso:.9,amb:.6,soft:.3,dens:7,stretch:1.3,flicker:0,stars:0,core:0,colBy:0},
 fire:{lit:0,emit:1.6,absorb:.35,aniso:0,amb:0,soft:.75,dens:4,stretch:.55,flicker:.35,stars:0,core:0,colBy:0},
 nebula:{lit:.35,emit:.55,absorb:.6,aniso:.3,amb:.4,soft:.8,dens:2.6,stretch:1,flicker:0,stars:.35,core:.5,colBy:3},
 ink:{lit:.8,emit:.12,absorb:1,aniso:.2,amb:.9,soft:.35,dens:6,stretch:.9,flicker:0,stars:0,core:0,colBy:3}
};
createTool({
 no:'T-0048',name:'Volumetric Vortex',file:'VolumetricVortex',engine:createEngine,rates:{flowN:'rate',armN:'rate'},shape:true,building:true,camera:{min:1.2,max:9},sec:12,pulse:'濃さの反応',
 defaults:{form:'fill',kind:'smoke',points:[[560,560],[1360,500]],vR:.75,vSpin:1.4,vDir:'alt',suck:.3,wander:.4,scale:1.3,turb:.9,detail:.45,cover:.86,thick:.55,size:1,taper:1.6,rise:1.6,windK:0,arms:2,armT:2.6,armN:1,
  flow:.5,flowDir:90,flowZ:0,flowN:2,appear:'stay',hold:.4,burst:.6,...KIND.smoke,light:1.8,lightYaw:-55,lightPitch:40,lightCol:'#FFF1DC',coreCol:'#4FA8FF',shadowN:4,steps:56,res:50,shapeSrc:'text',text:'SMOKE',colors:['#8E99AB','#F2F5FA'],...front,glow:.25},
 looks:{
  smoke:['2つの渦の煙',{}],
  tornado:['竜巻',{form:'tornado',vSpin:2.4,suck:.2,scale:1.5,flow:.7,flowN:3,cover:1.05,turb:.6,colors:['#6D7686','#E3E8F0'],dist:3.4,pitch:4,light:2.2}],
  galaxy:['渦巻銀河',{form:'galaxy',kind:'nebula',...KIND.nebula,vSpin:.5,suck:0,pitch:38,dist:3,fov:36,thick:.45,scale:1.8,flow:0,flowN:1,emit:1.1,core:.9,coreCol:'#FFD9A0',colBy:2,colors:['#FFE2B0','#FF6FA8','#5B6BFF','#1B2A7A'],stars:.5,cover:1.1,sec:20,glow:.6}],
  fire:['炎',{form:'plume',kind:'fire',...KIND.fire,points:[[600,1040],[960,1060],[1320,1040]],size:2.2,rise:1.9,taper:.35,flow:1.3,flowN:5,vSpin:.5,scale:1.9,turb:.8,cover:1.15,colors:['#3A0500','#E2370A','#FF9A1F','#FFF0B0'],glow:.7,sec:8}],
  nebula:['星雲',{kind:'nebula',...KIND.nebula,vSpin:.7,suck:.1,flow:0,flowN:1,scale:.95,turb:1.6,cover:1,thick:.8,colors:['#2B1466','#C2338E','#FF8A5A','#58D8E8'],coreCol:'#9FD0FF',sec:24,glow:.6}],
  text:['煙が文字になる',{form:'shape',appear:'inout',hold:.4,burst:1,scale:2.2,detail:.5,cover:1.25,thick:.22,flow:.25,flowN:2,vSpin:.5,soft:.4,dens:9,turb:.5,sec:10}],
  windows:['窓から燃える建物',{form:'window',kind:'fire',...KIND.fire,rise:.5,flow:1.1,flowN:5,scale:2.6,turb:.7,cover:1.15,thick:.2,vSpin:0,suck:0,dens:9,colors:['#3A0500','#E2370A','#FF9A1F','#FFF0B0'],glow:.7,sec:8},null,true],
  wall:['壁をはう霧',{form:'wall',scale:1.2,cover:.95,thick:.25,flow:.7,flowDir:15,vSpin:1,colors:['#3E63FF','#7CE7FF','#FFFFFF'],colBy:3,light:1.6,dens:6,clip:'inside'},null,true],
  ring:['煙の輪',{form:'ring',vSpin:1.6,suck:0,flow:0,scale:2,pitch:-52,dist:3,cover:1.15,turb:.5,colors:['#A56BFF','#FFC2F0'],core:.35,coreCol:'#FF6FD8',flowN:3}],
  ink:['水中のインク',{kind:'ink',...KIND.ink,form:'ball',vSpin:.5,flow:.2,flowDir:-90,scale:1.6,turb:1.8,cover:1.1,colors:['#FF2E63','#FF9A3D','#3D5AFF','#20E3B2'],dist:3.2}],
  storm:['嵐の雲と稲光',{kind:'cloud',...KIND.cloud,scale:.9,cover:1.1,thick:.7,flow:.6,flowDir:0,vSpin:.9,core:.9,flicker:1,coreCol:'#8FB4FF',colors:['#3B4252','#AEB9CC'],light:.9,glow:.5,wander:2}]
 },
 colors:[{t:'palette',k:'colors',l:'煙の色（うすい → 濃い）',max:6},{t:'choice',k:'colBy',l:'色のつけ方',o:{0:'濃さ',1:'高さ',2:'中心から',3:'まだら'},cols:4},{t:'color',k:'lightCol',l:'光の色'},{t:'color',k:'coreCol',l:'中の光の色',show:s=>s.core>0}],
 themes:[['灰',{colors:['#8E99AB','#F2F5FA']}],['炎',{colors:['#3A0500','#E2370A','#FF9A1F','#FFF0B0']}],['青い炎',{colors:['#02103A','#0F4BFF','#4FD2FF','#FFFFFF']}],['星雲',{colors:['#2B1466','#C2338E','#FF8A5A','#58D8E8']}],['緑',{colors:['#04331F','#1FBF6B','#D8FF9A']}],['桃',{colors:['#A56BFF','#FFC2F0']}],['虹',{colors:['#FF2E63','#FF9A3D','#3D5AFF','#20E3B2']}],['墨',{colors:['#0B0C10','#4A505C']}]],
 groups:[
  {title:'種類と形',items:[
   {t:'choice',k:'kind',l:'種類',o:{smoke:'煙',cloud:'雲',fire:'炎',nebula:'星雲',ink:'インク'},cols:5,pick:v=>KIND[v]},
   {t:'choice',k:'form',l:'形',o:{fill:'画面全体',tornado:'竜巻',galaxy:'銀河',ring:'輪',ball:'玉',plume:'立ちのぼる',shape:'文字・ロゴ',window:'窓から',wall:'建物の壁'},cols:3,pick:v=>v==='galaxy'?{yaw:0,pitch:38,dist:3}:v==='ring'?{yaw:0,pitch:-52,dist:3}:v==='wall'?{...front,clip:'inside'}:front},
   {t:'text',k:'text',l:'文字（／で改行）',shape:1,show:F('shape')},{t:'files',slots:[['logo','ロゴ・シルエット画像']],show:F('shape')},
   {t:'range',k:'size',l:'大きさ',min:.3,max:3,step:.05,f:fmt.x,show:F('tornado','galaxy','ring','ball','plume')},{t:'range',k:'thick',l:'奥行き',min:.05,max:1.5,step:.02,f:fmt.f2,show:F('fill','galaxy','shape','window','wall')},{t:'range',k:'rise',l:'のぼる高さ',min:.1,max:3,step:.02,f:fmt.f2,show:F('plume','window')},{t:'range',k:'taper',l:'広がり方',min:.1,max:4,step:.05,f:fmt.f2,show:F('plume','tornado')},{t:'range',k:'windK',l:'横風',min:-2,max:2,step:.05,f:fmt.f2,show:F('plume','window')},
   {t:'range',k:'arms',l:'腕の数',min:1,max:8,step:1,f:String,show:F('galaxy')},{t:'range',k:'armT',l:'腕の巻き',min:-6,max:6,step:.1,f:fmt.f1,show:F('galaxy')},{t:'range',k:'armN',l:'腕の回転（1周あたり、腕1本ぶん）',min:-6,max:6,step:1,f:String,show:F('galaxy')},
   {t:'range',k:'cover',l:'もやの量',min:.3,max:2,step:.01,f:fmt.pct},{t:'range',k:'dens',l:'濃さ',min:.2,max:20,step:.1,f:fmt.f1},{t:'range',k:'soft',l:'輪郭のやわらかさ',min:.05,max:1.5,step:.01,f:fmt.f2},{t:'range',k:'scale',l:'もやの細かさ',min:.3,max:5,step:.05,f:fmt.x},{t:'range',k:'detail',l:'細かい乱れ',min:0,max:1.2,step:.02,f:fmt.pct},{t:'range',k:'stretch',l:'横のび（小さいほど縦長）',min:.2,max:3,step:.05,f:fmt.f2}]},
  {title:'渦・吸引・流れ',items:[
   {t:'points',k:'points',l:'渦の中心・煙の出る所',max:8,show:F('fill','plume','shape','window','wall')},{t:'choice',k:'vDir',l:'渦の向き',o:{alt:'交互',same:'同じ向き'},cols:2,show:F('fill','plume','shape','window','wall')},
   {t:'range',k:'vSpin',l:'渦の強さ',min:-5,max:5,step:.05,f:fmt.f2},{t:'range',k:'vR',l:'渦の広さ',min:.1,max:2,step:.05,f:fmt.f2,show:F('fill','plume','shape','window','wall')},{t:'range',k:'suck',l:'吸引（マイナスで拡散）',min:-1.5,max:1.5,step:.05,f:fmt.f2},{t:'range',k:'wander',l:'中心の動き',min:0,max:4,step:.05,f:fmt.or0(fmt.f2)},
   {t:'range',k:'flow',l:'流れの長さ',min:0,max:4,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'flowDir',l:'流れの向き（90°が上）',min:-180,max:180,step:1,f:fmt.deg},{t:'range',k:'flowZ',l:'手前への流れ',min:-3,max:3,step:.05,f:fmt.f2},{t:'range',k:'flowN',l:'流れの速さ',min:0,max:12,step:1,f:fmt.or0(v=>v+'x','止まる')},{t:'range',k:'turb',l:'乱流',min:0,max:4,step:.05,f:fmt.f2}]},
  {title:'出現・消失',items:[{t:'choice',k:'appear',l:'出方',o:{stay:'ずっと',inout:'出て消える',in:'現れる',out:'消える'},cols:4},{t:'range',k:'hold',l:'形を保つ長さ',min:0,max:.95,step:.05,f:fmt.pct,show:s=>s.appear!=='stay'},{t:'range',k:'burst',l:'散らばり方',min:0,max:3,step:.05,f:fmt.f2,show:s=>s.appear!=='stay'&&['shape','window','wall'].includes(s.form)}]},
  {title:'光',items:[
   {t:'range',k:'lit',l:'光を受ける',min:0,max:2,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'emit',l:'自分で光る',min:0,max:5,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'light',l:'照明の強さ',min:0,max:6,step:.05,f:fmt.f2,show:s=>s.lit>0},{t:'range',k:'lightYaw',l:'照明の横の向き',min:-180,max:180,step:1,f:fmt.deg,show:s=>s.lit>0},{t:'range',k:'lightPitch',l:'照明の高さ',min:-89,max:89,step:1,f:fmt.deg,show:s=>s.lit>0},{t:'range',k:'amb',l:'影の明るさ',min:0,max:2,step:.05,f:fmt.f2,show:s=>s.lit>0},{t:'range',k:'aniso',l:'逆光のかがやき',min:0,max:1.5,step:.05,f:fmt.f2,show:s=>s.lit>0},
   {t:'range',k:'core',l:'渦の中の光',min:0,max:4,step:.05,f:fmt.or0(fmt.f2)},{t:'range',k:'flicker',l:'光のちらつき',min:0,max:1,step:.05,f:fmt.or0(fmt.pct)},{t:'range',k:'absorb',l:'向こうを隠す強さ',min:.1,max:2,step:.05,f:fmt.f2},{t:'range',k:'stars',l:'星',min:0,max:1,step:.02,f:fmt.or0(fmt.pct)}]},
  {title:'計算の細かさ',items:[{t:'range',k:'res',l:'煙を計算する解像度',min:20,max:100,step:5,f:v=>v+'%',fix:1},{t:'range',k:'steps',l:'奥行きの分割',min:20,max:140,step:4,f:String,fix:1},{t:'range',k:'shadowN',l:'影の計算',min:0,max:8,step:1,f:String,fix:1},{t:'note',x:'煙はやわらかいので50%でも十分きれいです。重いときは解像度を下げてください。'}],closed:true}]
});
