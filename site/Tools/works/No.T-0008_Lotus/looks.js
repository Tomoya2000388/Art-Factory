// 配色と見本。見本は DEFAULTS（初期値。出力サイズ以外は元のツールと同じ）からの差分だけを書く
// 配色: [名前, 花びら（根元→先端）, がく（根元→先端）, しべ, 芯の光, 粒]
export const THEMES=[
 // 先頭の4つは元のツールの配色
 ['黄金＆紅蓮',['#9F1239','#FB7185'],['#4C0519','#F59E0B'],'#FBBF24','#FEF08A','#FCD34D'],
 ['桜＆紫苑',['#BE185D','#F9A8D4'],['#581C87','#E879F9'],'#FBBF24','#FDE047','#F472B6'],
 ['白金＆琉璃',['#1D4ED8','#F8FAFC'],['#312E81','#60A5FA'],'#FCD34D','#FEF9C3','#93C5FD'],
 ['極彩ネオン',['#86198F','#FF2A85'],['#3B0764','#38BDF8'],'#FDE047','#FFFFFF','#F0ABFC'],
 ['純金',['#5A2C04','#C9820F','#FFC23D'],['#3D1D04','#FFC44D'],'#FFD76A','#FFF3C4','#FFE08A'],
 ['白蓮',['#C4809E','#EBCBDA','#FFF8FA'],['#7C5C74','#F2D5E2'],'#FFCB52','#FFF1B0','#FFFFFF'],
 ['夕焼け',['#5B2A9D','#F0476A','#FFD166'],['#2B1055','#FF8E53'],'#FFD166','#FFE9B8','#FFB36B'],
 ['青い夜',['#0B1B5E','#2E6BFF','#A9D8FF'],['#0A0F3C','#4C7DFF'],'#BFE3FF','#EAF6FF','#8FC2FF'],
 ['紫の霧',['#2E1065','#8B5CF6','#E9D5FF'],['#1E0A45','#C084FC'],'#F5D0FE','#FFFFFF','#D8B4FE'],
 ['灯火',['#FFE3A1','#FF9A3C','#C22E1A'],['#4A1206','#FF7A2F'],'#FFD27A','#FFF1C9','#FFB24D'],
 ['墨と紅',['#1A1418','#5A1424','#E0263F'],['#120C10','#8C1C30'],'#E9B44C','#FFD98A','#E0455A'],
 ['銀',['#4A5060','#AEB6C6','#FFFFFF'],['#2A2E3A','#C9D1E0'],'#E8ECF5','#FFFFFF','#DDE4F2']
];
export const themeState=t=>({colors:[...t[1]],sepal:[...t[2]],stamenC:t[3],coreC:t[4],dustC:t[5]});
export const DEFAULTS={
 look:'original',seed:1,
 form:'lotus',petalMul:1,petalL:1,petalW:1,curl:0,sepals:true,core:'glow',finish:'standard',glow:1.35,lineW:2.5,
 layout:'flow',dir:'left',count:32,scaleMult:1,sizeVar:1,depthSpread:1,flowSpeed:1,float:1,
 orient:'omni',angleSpread:1,tumbleSpeed:1,
 bloom:'cycle',bloomSpeed:1,bias:0,bpm:120,beatEvery:2,order:'same',petalLag:0,explode:0,
 aura:true,dust:280,dustSize:.22,dustShape:'square',dustMove:'left',twinkle:0,shower:0,halo:0,haloSize:16,
 stem:0,leaves:26,ripples:8,reflect:true,
 play:'endless',loopSec:12,inSec:2.5,holdSec:4,outSec:2.5,inType:'bloom',outType:'scatter',
 ...themeState(THEMES[0]),leafC:'#17607A',hueVar:0,hueSpeed:0,
 background:'#000000',guard:true,guardPower:1,remap:'gold',
 bloomGlow:0,glowSize:1,kaleido:0,mirror:false,
 autoCam:'off',camPeriod:12,camSway:25,camPush:.4,cam:[0,0,26.5],target:[0,0,0],
 size:'hd'
};
const theme=i=>themeState(THEMES[i]),calm={sizeVar:0,angleSpread:0};
export const LOOKS={
 original:['元のツール',{}],
 single:['大輪の一輪',{...theme(1),layout:'single',orient:'up',angleSpread:.12,tumbleSpeed:.5,bloom:'cycle',bloomSpeed:.7,petalLag:.5,dust:160,dustShape:'dot',dustSize:.14,dustMove:'up',cam:[0,13,22]}],
 pond:['夜の蓮池',{...theme(5),glow:.95,layout:'pond',orient:'up',angleSpread:.12,tumbleSpeed:.15,count:20,sizeVar:.8,bloomSpeed:.5,flowSpeed:.4,aura:false,stem:0,dust:140,dustShape:'soft',dustSize:.22,dustMove:'drift',twinkle:.8,dustC:'#FFE08A',bloomGlow:.35,cam:[0,7,21],target:[0,0,-2]}],
 mandala:['曼荼羅',{...theme(0),layout:'mandala',orient:'out',...calm,count:37,tumbleSpeed:.6,bloom:'wave',order:'center',bloomSpeed:1.2,aura:false,dust:0,halo:.5,haloSize:26}],
 wall:['花の壁・波',{...theme(6),layout:'grid',orient:'out',...calm,count:49,flowSpeed:0,tumbleSpeed:.4,bloom:'wave',order:'left',bloomSpeed:1.6,aura:false,dust:0}],
 beat:['拍で咲く',{...theme(3),layout:'mandala',orient:'out',...calm,count:19,depthSpread:1.25,scaleMult:1.3,bloom:'beat',order:'same',bpm:120,beatEvery:2,aura:true,dust:120,dustShape:'star',dustSize:.16,dustMove:'drift',twinkle:.9,bloomGlow:.4}],
 gold:['黄金の一輪',{...theme(4),layout:'single',orient:'up',angleSpread:.1,finish:'metal',form:'thousand',bloomSpeed:.6,petalLag:.6,aura:false,halo:.75,haloSize:26,dust:220,dustShape:'star',dustSize:.12,dustMove:'up',twinkle:.9,bloomGlow:.35,cam:[0,15,20]}],
 glass:['ガラスの蓮',{...theme(7),layout:'single',orient:'up',angleSpread:.2,finish:'glass',form:'lily',glow:1.5,bloomSpeed:.6,aura:false,dust:120,dustShape:'soft',dustSize:.18,dustMove:'up',bloomGlow:.6,autoCam:'turn',camPeriod:16,cam:[0,11,23]}],
 line:['線画の蓮',{...theme(5),layout:'flow',dir:'left',finish:'line',count:22,scaleMult:1.25,glow:1.2,core:'pod',aura:false,dust:0,lineW:2.5}],
 neon:['ネオン',{...theme(3),layout:'ring',orient:'front',angleSpread:.2,finish:'neon',form:'sword',count:9,sizeVar:0,glow:1.6,aura:false,dust:0,bloomGlow:.8,lineW:3.5,bloom:'wave',order:'left'}],
 aurora:['オーロラ千弁',{...theme(8),layout:'single',orient:'up',angleSpread:.15,finish:'aurora',form:'thousand',bloomSpeed:.6,petalLag:.8,hueSpeed:1,aura:false,dust:200,dustShape:'soft',dustMove:'up',bloomGlow:.4,cam:[0,17,18]}],
 lantern:['灯籠流し',{...theme(9),layout:'pond',orient:'up',angleSpread:.1,tumbleSpeed:.2,finish:'lantern',form:'round',count:26,bloom:'hold',bias:-.45,flowSpeed:1.2,leaves:0,ripples:5,aura:false,dust:100,dustShape:'soft',dustSize:.2,dustMove:'up',bloomGlow:.7,cam:[0,6,22],target:[0,0,-2]}],
 tunnel:['花のトンネル',{...theme(6),layout:'tunnel',orient:'out',angleSpread:.15,count:81,sizeVar:.4,bloom:'cycle',aura:false,dust:200,dustShape:'dot',dustSize:.12,dustMove:'drift',hueVar:12,cam:[0,0,26.5]}],
 burst:['湧き出す花',{...theme(1),layout:'burst',orient:'out',angleSpread:.3,count:48,bloom:'cycle',flowSpeed:1,aura:false,dust:0,hueVar:25}],
 helix:['昇るらせん',{...theme(2),glow:.95,layout:'helix',orient:'out',angleSpread:.2,count:34,sizeVar:.3,flowSpeed:1.2,aura:true,dust:260,dustShape:'star',dustSize:.12,dustMove:'up',twinkle:.7,cam:[0,2,27]}],
 kusudama:['花の球',{...theme(10),layout:'sphere',orient:'out',...calm,count:32,form:'mum',bloom:'wave',order:'center',aura:false,dust:0,autoCam:'off',cam:[0,6,24]}],
 kaleido:['万華鏡',{...theme(6),layout:'flow',count:72,scaleMult:1.15,finish:'cel',form:'crystal',kaleido:8,hueVar:40,aura:false,dust:120,dustShape:'star',flowSpeed:.8}],
 petals:['花吹雪',{...theme(5),glow:.95,layout:'flow',dir:'down',count:8,scaleMult:.9,flowSpeed:.5,shower:170,aura:false,dust:60,dustShape:'dot',dustSize:.1,dustMove:'down'}]
};
export const FORMS_LABEL={lotus:'蓮（元の形）',lily:'睡蓮',thousand:'千弁',round:'丸弁',sword:'剣弁',mum:'菊',crystal:'結晶'};
