// 演出（クリップの並び）と配色、すべての設定の初期値
import {CLIP,TARGETS,PATTERNS} from './pattern.js?v=20261231-13';
const GLOBAL={bpm:120,beats:32,tile:9,custom:{},audioStart:0,snap:'1.0',idSet:'windows',base:'none',backLight:.25,wallColor:'#14161E',winColor:'#05060A',lineLight:0,glow:.7};
const warm=['#FFC46B','#FF6A3D'],ice=['#8FF6FF','#1F8BFF'],neon=['#FF4FD8','#7A5CFF','#31E1FF'],bow=['#FF4D4D','#FFD24D','#4DFF88','#4DC3FF','#B04DFF'],white=['#FFFFFF'],lamp=['#FFE2A8','#FFB45C','#FFD9C0'];
export const makeClip=o=>({...structuredClone(CLIP),...o});
// c(始まり, 長さ, 段, 動き, 対象, その他)
const c=(t,d,row,kind,target,o={})=>makeClip({t,d,row,kind,target,...o});
const S=(name,look,note,thumb=.4)=>({name,note,thumb,look:{...look,...structuredClone(look.clips[0])}});
export const DEFAULTS={...GLOBAL,...structuredClone(CLIP),clips:[makeClip({})]};
export const STYLES={
 opening:S('光の開演',{bpm:110,beats:32,clips:[
  c(0,8,0,'build','lines',{order:'btt',rate:'clip',attack:.3,colors:ice,level:.8}),c(8,24,0,'hold','lines',{colors:ice,level:.35,fadeOut:4}),
  c(8,8,1,'build','windows',{order:'center',rate:'clip',attack:.12,fill:'up',colors:lamp,colorBy:'random',fadeOut:.5}),c(16,8,1,'wave','windows',{order:'ltr',rate:'4.0',spread:1.5,colors:['#8FF6FF','#FFFFFF','#FFC46B']}),
  c(16,8,2,'chase','piers',{order:'ltr',rate:'2.0',spread:1,colors:ice,fill:'fade',level:.7}),c(24,4,1,'check','windows',{rate:'0.5',colors:white,release:.9}),c(24,4,2,'ripple','bays',{rate:'2.0',colors:ice,level:.6}),
  c(28,1,3,'flash','whole',{rate:'1.0',colors:white,release:1}),c(28,4,1,'drain','windows',{order:'random',rate:'clip',attack:.1,colors:lamp,colorBy:'random',fill:'room'})]},'線が立ち上がり、窓に明かりが入り、波と市松を経て閃光で終わる、ひと続きの演出です。',.55),
 chase:S('追いかける光',{bpm:128,beats:16,clips:[
  c(0,8,0,'chase','windows',{order:'ltr',rate:'2.0',colors:neon}),c(8,8,0,'chase','windows',{order:'diag',rate:'1.0',spread:1.5,colors:neon}),c(0,16,1,'chase','piers',{order:'rtl',rate:'2.0',colors:['#31E1FF'],fill:'fade',level:.6}),c(4,12,2,'chase','lines',{order:'ttb',rate:'4.0',colors:neon,level:.6})]},'窓が左から右へ、柱が逆向きに流れます。',.3),
 ripples:S('波紋',{bpm:96,beats:16,tile:14,clips:[
  c(0,16,0,'ripple','tiles',{rate:'4.0',spread:2,release:.4,attack:.25,colors:['#D8FBFF','#2F9BFF','#1B2AA8'],ox:.3,oy:.4}),c(2,14,1,'ripple','tiles',{rate:'4.0',spread:1,release:.35,attack:.3,colors:['#FFD9F2','#B04DFF'],ox:.75,oy:.6,level:.8}),c(0,16,2,'ripple','windows',{rate:'4.0',release:.6,colors:white,ox:.3,oy:.4,level:.6})]},'壁に落ちた光が、輪になって広がります。画面の目印「中心」で場所を変えられます。',.35),
 checker:S('市松ビート',{bpm:126,beats:16,tile:6,clips:[
  c(0,16,0,'check','windows',{rate:'1.0',attack:.02,release:.9,colorBy:'cycle',colors:['#FFD24D','#FF4FD8','#31E1FF']}),c(0,16,1,'check','tiles',{rate:'2.0',release:1,colorBy:'cycle',colors:['#3B2AFF','#8A1BFF'],level:.45}),c(8,8,2,'flash','lines',{rate:'1.0',colors:white,release:.7}),c(14,2,3,'random','windows',{rate:'0.25',colors:white,release:.8,density:.4})]},'拍ごとに、窓と壁の市松が入れ替わります。',.03),
 night:S('夜の部屋',{bpm:90,beats:32,base:'color',wallColor:'#0B0E1A',winColor:'#04050A',glow:.5,clips:[
  c(0,16,0,'build','windows',{order:'random',rate:'clip',attack:.02,fill:'room',colors:lamp,colorBy:'random',detail:.6}),c(16,8,0,'hold','windows',{fill:'room',colors:lamp,colorBy:'random',detail:.6}),c(24,8,0,'drain','windows',{order:'random',rate:'clip',attack:.02,fill:'room',colors:lamp,colorBy:'random',detail:.6}),
  c(14,10,1,'twinkle','windows',{fill:'noise',density:.3,rate:'2.0',colors:['#7FB6FF','#BFD4FF'],colorBy:'random',level:.7,detail:.2})]},'ばらばらの部屋に明かりが灯り、また消えていきます。テレビの光もまざります。',.6),
 equalizer:S('イコライザー',{bpm:124,beats:16,tile:14,clips:[
  c(0,16,0,'eq','tiles',{colors:['#31E1FF','#7A5CFF','#FF4FD8'],level:.9}),c(0,16,1,'flash','windows',{rate:'1.0',colors:white,release:.5,react:'low',level:.8}),c(0,16,2,'hold','lines',{colors:['#31E1FF'],react:'high',level:.8})]},'壁が音の高さごとに伸び縮みします。音声を読み込むと、その音に合わせて動きます。',.02),
 cascade:S('上から降る光',{bpm:112,beats:16,tile:8,clips:[
  c(0,16,0,'wave','floors',{order:'ttb',rate:'4.0',spread:1,release:.2,fill:'fade',colors:['#FFF3C9','#E8B64A'],level:.8}),c(0,16,1,'chase','windows',{order:'ttb',rate:'2.0',spread:.8,fill:'up',colors:['#FFF3C9','#FF9A3D']}),c(8,8,2,'random','piers',{rate:'0.5',density:.35,colors:['#FFF8E0'],fill:'fade',release:.9})]},'階ごとの光が、上から下へ流れ落ちます。',.4),
 stacking:S('積み上がる窓',{bpm:120,beats:32,clips:[
  c(0,28,0,'stack','windows',{order:'btt',rate:'clip',colors:bow,colorBy:'order'}),c(28,2,0,'flash','windows',{rate:'0.5',colors:bow}),c(30,2,0,'drain','windows',{order:'ttb',rate:'clip',attack:.1,colors:bow}),c(0,28,1,'hold','lines',{colors:['#4DC3FF'],level:.25})]},'光が上から降りてきて、下の窓から順に積み重なります。',.6),
 piano:S('光の鍵盤',{bpm:132,beats:16,clips:[
  c(0,8,0,'random','cols',{rate:'0.5',density:.22,release:1,colors:bow,colorBy:'order',fill:'fade',detail:.3}),c(8,8,0,'random','cols',{rate:'0.25',density:.18,release:1,colors:bow,colorBy:'order',fill:'fade',detail:.3}),c(0,16,1,'random','windows',{rate:'0.5',density:.2,release:.9,colors:bow,colorBy:'order'}),c(0,16,2,'hold','piers',{colors:['#FFFFFF'],level:.06})]},'縦の列が、鍵盤をたたくようにばらばらに光ります。',.07),
 neonframe:S('ネオンの窓枠',{bpm:118,beats:16,glow:1.3,clips:[
  c(0,16,0,'chase','windows',{order:'spiral',rate:'4.0',spread:2,release:.7,fill:'outline',colors:neon,detail:.3}),c(0,16,1,'twinkle','bays',{rate:'4.0',fill:'outline',density:.5,colors:['#7A5CFF'],detail:.05,level:.6}),c(8,8,2,'check','windows',{rate:'1.0',fill:'iris',colors:['#FF4FD8','#31E1FF'],colorBy:'cycle',level:.5})]},'窓のふちだけが、うず巻きの順に光ります。',.45),
 buildup:S('盛り上げて一斉点灯',{bpm:128,beats:32,tile:7,clips:[
  c(0,8,0,'chase','windows',{order:'ltr',rate:'4.0',colors:ice}),c(8,4,0,'chase','windows',{order:'rtl',rate:'2.0',colors:ice}),c(12,2,0,'random','windows',{rate:'0.5',colors:white}),c(14,2,0,'random','windows',{rate:'0.25',colors:white,density:.7}),c(8,8,1,'build','piers',{order:'edges',rate:'clip',attack:.2,colors:['#1F8BFF'],fill:'up',level:.6}),
  c(16,16,2,'flash','whole',{rate:'4.0',colors:['#FF4FD8','#7A5CFF'],colorBy:'cycle',release:.9,level:.8}),c(16,16,0,'check','windows',{rate:'0.5',release:1,colors:['#FFFFFF','#31E1FF'],colorBy:'cycle'}),c(16,16,1,'ripple','tiles',{rate:'2.0',release:.5,colors:neon,level:.7}),c(16,16,3,'chase','lines',{order:'center',rate:'1.0',colors:white})]},'拍がだんだん細かくなり、16拍目で建物全体が一斉に光ります。',.53),
 picture:S('映像が現れる',{bpm:100,beats:24,tile:12,clips:[
  c(0,8,0,'build','tiles',{order:'random',rate:'clip',attack:.15,fill:'media',colors:white}),c(8,8,0,'hold','tiles',{fill:'media',colors:white}),c(16,8,0,'drain','tiles',{order:'diag',rate:'clip',attack:.15,fill:'media',colors:white}),c(8,8,1,'wave','windows',{order:'ltr',rate:'4.0',fill:'each',colors:white}),c(15,2,2,'chase','tiles',{order:'diag',rate:'2.0',release:.2,colors:white,level:.5})]},'写真や動画が、タイルごとに現れて消えます。窓の1つずつにも映せます。',.25),
 blinds:S('ブラインド',{bpm:104,beats:16,clips:[
  c(0,16,0,'inout','windows',{order:'ltr',rate:'8.0',attack:.35,fill:'blinds',detail:.35,colors:['#FFF0C0','#FF9A5C']}),c(0,16,1,'inout','walls',{order:'rtl',rate:'8.0',attack:.35,fill:'side',colors:['#3A5BFF','#8FD0FF'],level:.55}),c(0,16,2,'wave','piers',{order:'center',rate:'8.0',colors:['#1B2A6B','#5A7CFF'],level:.5})]},'窓のブラインドが順番に開き、壁の色が横に満ちます。',.2),
 scan:S('柱のスキャン',{bpm:120,beats:16,clips:[
  c(0,16,0,'bounce','cols',{order:'ltr',rate:'4.0',release:.3,colors:['#8FF6FF'],fill:'flat',level:.7}),c(0,16,1,'bounce','floors',{order:'ttb',rate:'8.0',release:.3,colors:['#2ED68A'],level:.5}),c(0,16,2,'bounce','lines',{order:'ltr',rate:'4.0',release:.8,colors:['#D8FFFA'],level:1}),c(4,12,3,'twinkle','windows',{rate:'2.0',density:.4,colors:['#8FF6FF'],level:.8,fill:'pixels'})]},'縦と横の光が建物を往復し、通った所の線が浮かびます。',.36)
};
export const THEMES=[['電球',{colors:warm}],['氷',{colors:ice}],['ネオン',{colors:neon}],['虹',{colors:bow}],['金',{colors:['#FFF3C9','#E8B64A']}],['森',{colors:['#D8FF7A','#2ED68A']}],['桜',{colors:['#FFE3EC','#FF6FA5']}],['白',{colors:white}]];
export const nameOf=k=>`${TARGETS[k.target]}：${PATTERNS[k.kind]}`;
