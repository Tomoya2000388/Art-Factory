// 衝撃波のタイプ。BASEとの差分だけを書く。位置・背景・出力・シードはタイプを変えても引き継ぐ。
const BASE={
 form:'ring',tilt:0,roll:0,colors:['#E9FFFF','#74F1FA','#27B9D6'],smoke:'#8C8580',core:'#FF9A45',
 life:2,power:2.4,size:2.2,waves:1,delay:.25,gap:.2,
 line:1,width:.07,body:0,contour:0,rays:0,fiber:0,beads:0,arcs:0,dust:0,dustHeight:.3,fire:0,rough:0,
 flash:.8,glow:.6,white:.6,exposure:1,
 sparks:0,sparkSize:1,sparkTrail:.5,sparkSpeed:1,sparkSpread:.5,gravity:0,
 distort:0,chroma:0
};
const LIST={
 plasma:{name:'プラズマ粒子',colors:['#CFFBFF','#5FEFFA','#1FB4D6'],white:.35,line:.85,body:1,contour:.9,power:2,rays:.12,fiber:1,beads:1,rough:.008,sparks:320,sparkTrail:.45,sparkSize:.9,sparkSpread:.3,flash:1,distort:30},
 energy:{name:'エネルギー',colors:['#FFFFFF','#6FB2FF','#2A4BFF','#6A1BE0'],core:'#6FA8FF',size:2,width:.09,body:.7,contour:.35,rays:1.1,rough:.09,sparks:160,sparkTrail:1.2,sparkSize:.7,line:.7,glow:.7,white:.25,distort:30},
 blast:{name:'爆炎',colors:['#FFE9B0','#FF9A2E','#E8380D','#5A1206'],smoke:'#4A403A',core:'#FFB35C',life:2.4,power:3,size:1.25,line:.08,width:.08,rays:.05,fire:1.4,dust:.9,dustHeight:.45,white:.3,rough:.12,sparks:420,sparkTrail:.9,sparkSpeed:1.5,gravity:.35,flash:1.2,glow:.8,distort:45},
 thunder:{name:'電撃',colors:['#FFFFFF','#C9A6FF','#7A3CFF'],core:'#B48CFF',life:1.4,power:2.2,size:1.7,line:.2,width:.05,body:.15,arcs:2,rough:.14,sparks:140,sparkSize:.6,sparkTrail:.8,glow:1.1,distort:15},
 dust:{name:'砂ぼこり',colors:['#FFF2D8','#E9CF9F'],smoke:'#C2AC8C',core:'#FFE2AE',tilt:74,life:2.8,power:3,size:1.7,line:0,width:.12,dust:1.7,dustHeight:.42,rough:.1,sparks:120,sparkSize:.8,sparkTrail:.2,sparkSpread:.8,gravity:.5,flash:.35,glow:.3,distort:25},
 ground:{name:'地面エネルギー',colors:['#FFFDE8','#FFC83D','#FF6A00'],core:'#FFC860',tilt:72,life:1.8,size:1.8,width:.09,body:.6,rays:.8,fiber:.4,rough:.05,dust:.25,smoke:'#6B5A48',dustHeight:.2,sparks:300,sparkSpread:1.6,sparkTrail:.6,gravity:.45,waves:2,delay:.3,glow:.9,distort:30},
 sphere:{name:'エネルギー球',form:'sphere',colors:['#F0FFFA','#4DF0C0','#0C8FA8'],core:'#A8FFE4',tilt:20,life:2,size:1.5,power:2.2,width:.06,body:.7,contour:.8,sparks:200,sparkSize:.7,glow:.8,distort:40},
 dome:{name:'ドーム爆発',form:'dome',colors:['#FFF6E0','#FF8A3C','#D91E5B'],core:'#FFC58A',tilt:76,life:2.2,size:1.35,power:2.6,width:.07,body:.8,contour:.7,rays:.4,dust:.7,smoke:'#7A625A',dustHeight:.2,rough:.03,sparks:260,sparkSpeed:1.3,gravity:.5,glow:.8,distort:35},
 sonic:{name:'ソニックブーム',colors:['#FFFFFF','#DCEBF5','#9FB9CC'],smoke:'#E6EDF2',core:'#FFFFFF',life:1.1,power:1.7,size:2.4,line:.5,width:.13,body:.35,rays:1.6,dust:.22,dustHeight:.08,rough:.03,flash:.4,glow:.35,distort:70,chroma:.3},
 simple:{name:'シンプルリング',colors:['#FF4F81','#FFC2D3'],life:1.8,power:2.4,size:1.1,waves:3,delay:.2,width:.035,line:1.4,flash:0,glow:.12,white:0},
 ripple:{name:'水の波紋',colors:['#BFE8FF','#6CC8FF','#2C8BD9'],core:'#D8F2FF',tilt:66,life:3,power:1.6,size:1.7,waves:4,delay:.45,width:.05,line:.7,body:.22,rough:.012,flash:.12,glow:.25,white:.2,sparks:60,sparkSize:.8,sparkTrail:.15,sparkSpeed:.35,sparkSpread:2.5,gravity:.6,distort:35},
 warp:{name:'空間のゆがみ',colors:['#FFFFFF','#CFE3FF'],core:'#DCEBFF',life:1.6,power:2,size:2.3,line:.06,width:.12,body:.05,flash:.12,glow:.2,distort:130,chroma:.6}
};
export const STYLES=Object.fromEntries(Object.entries(LIST).map(([k,{name,...v}])=>[k,{name,look:{...BASE,...v}}]));
export const COLOR_THEMES=[
 ['シアン',['#E9FFFF','#74F1FA','#27B9D6'],'#FF9A45'],['ブルー',['#FFFFFF','#6FB2FF','#2A4BFF'],'#8FC0FF'],
 ['ファイア',['#FFE9B0','#FF9A2E','#E8380D'],'#FFB35C'],['マゼンタ',['#FFF0FA','#FF5FB8','#9B2BE0'],'#FFB0DC'],
 ['エメラルド',['#F0FFFA','#4DF0A0','#0C9A7A'],'#C8FFE4'],['ゴールド',['#FFFDE8','#FFD45C','#E08A00'],'#FFE6A0'],
 ['レッド',['#FFECEC','#FF4545','#9E0A1E'],'#FFB08A'],['ホワイト',['#FFFFFF','#E5EAF0','#9AA7B5'],'#FFFFFF']
];
