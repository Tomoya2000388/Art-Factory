// 配色と見本。見本は DEFAULTS（元のツールの初期値）からの差分だけを書く
export const THEMES=[
 // 先頭の4つは元のツールの配色
 ['マゼンタ×シアン',['#FF007F','#00D4FF']],
 ['ゴールド×ルビー',['#FFAA00','#E11D48']],
 ['パープル×ホワイト',['#7C3AED','#FFFFFF']],
 ['クリムゾン×アイス',['#DC2626','#BAE6FD']],
 ['炎',['#FFE08A','#FF6A00','#8F0A12']],
 ['深海',['#C8F4FF','#1478FF','#1B0F6B']],
 ['夕焼け',['#FFD166','#F0476A','#5B2A9D']],
 ['蓮',['#FFF1B8','#FF9EC4','#E0348B']],
 ['銀',['#FFFFFF','#8E98A8']],
 ['白',['#FFFFFF']]
];
export const DEFAULTS={
 look:'original',layout:'disc',count:1200,angle:137.508,spread:.42,zDepth:.018,scale:.28,sizeIn:.45,sizeOut:1.2,
 shape:'sphere',orient:'tumble',tumble:.4,lean:0,finish:'standard',
 rotSpeed:.35,waveAmp:1.2,waveSpeed:2.2,angleMorph:0,flow:0,tilt:0,
 colors:['#FF007F','#00D4FF'],colorBy:'radius',arms:21,
 play:'endless',loopSec:10,inSec:2,holdSec:3,outSec:1.5,inType:'center',outType:'outer',
 autoCam:'off',camPeriod:12,camSway:25,cam:[0,-14,24],target:[0,0,0],
 background:'#00FF00',guard:true
};
export const LOOKS={
 original:['元のツール',{}],
 sunflower:['ひまわり',{count:1600,spread:.36,zDepth:-.004,shape:'drop',orient:'face',scale:.42,sizeIn:.5,sizeOut:1.05,waveAmp:.5,waveSpeed:1.6,rotSpeed:.15,colors:['#6B2A0A','#FFAA00','#FFE08A'],cam:[0,-15,30]}],
 lotus:['蓮の花',{count:140,spread:.62,zDepth:-.012,shape:'petal',orient:'face',lean:78,scale:2.1,sizeIn:.3,sizeOut:1.15,waveAmp:.25,waveSpeed:1.4,rotSpeed:.2,colors:['#FFF1B8','#FF9EC4','#E0348B'],cam:[0,-21,21],target:[0,-1,0]}],
 spring:['湧き出し',{count:1500,spread:.42,zDepth:0,shape:'coin',orient:'face',scale:.36,sizeIn:.15,sizeOut:1.25,waveAmp:0,flow:24,rotSpeed:0,colorBy:'arm',arms:21,colors:['#FFFFFF','#FF007F','#00D4FF'],finish:'flat',cam:[0,0,30]}],
 planet:['結晶の球',{layout:'sphere',count:1100,spread:.5,shape:'octahedron',orient:'face',scale:.36,sizeIn:1,sizeOut:1,waveAmp:.6,waveSpeed:2,rotSpeed:.4,tilt:-60,finish:'metal',colors:['#C8F4FF','#1478FF','#1B0F6B'],cam:[0,3,26]}],
 pine:['らせんの柱',{layout:'cylinder',count:900,spread:.52,shape:'box',orient:'face',scale:.4,sizeIn:1,sizeOut:1,waveAmp:.7,waveSpeed:2.4,rotSpeed:.5,tilt:-78,colorBy:'arm',arms:21,colors:['#FFD166','#F0476A','#5B2A9D'],cam:[0,3,30]}],
 urchin:['とげのドーム',{layout:'dome',count:900,spread:.46,shape:'spike',orient:'face',scale:.5,sizeIn:1,sizeOut:.8,waveAmp:1,waveSpeed:2.6,rotSpeed:.3,colors:['#FFE08A','#FF6A00','#8F0A12'],cam:[0,-23,22],target:[0,-.8,0]}],
 arms:['8本の腕',{angle:135.2,count:1400,spread:.4,zDepth:.004,shape:'ring',orient:'face',scale:.42,sizeIn:.3,sizeOut:1.4,waveAmp:.8,rotSpeed:.4,angleMorph:.35,finish:'metal',colors:['#FFFFFF','#8E98A8'],cam:[0,-11,32]}]
};
