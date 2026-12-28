export const LOOKS={
 pair:['ふたつの波の干渉',{src:'line',count:2,gap:.7,wave:.16,view:'glow',colors:['#2FA8E0','#0B3C6F','#7A1206','#FF5A1F']}],
 slit:['二重スリット',{src:'plane',wave:.13,obst:'slits',slits:2,slitGap:.42,slitW:.13,obstX:-.6,view:'glow',gainV:1.9,wallShow:.35,colors:['#6CF6FF','#5B1AFF','#5B1AFF','#FF2E9A']}],
 rain:['雨の水面',{src:'rain',drops:7,dropSize:.05,speedC:.7,damp:.35,bound:'reflect',view:'liquid',gainV:2.2,colors:['#02060F','#0B3C6F','#2FA8E0','#E8FBFF']}],
 beam:['首を振る光の束',{src:'line',count:12,gap:.075,turn:90,srcX:-1.35,wave:.13,view:'energy',gainV:2.2,trailE:.5,mods:[{k:'phase',to:110,shape:'back',sec:10}],phase:-110,colors:['#07020F','#5B1AFF','#FF2E9A','#6CF6FF']}],
 lens:['レンズで集まる波',{src:'plane',wave:.12,obst:'lens',obstSize:.5,obstX:-.5,kind:'slow',slow:.6,view:'color',wallShow:.18,colors:['#050A18','#17408B','#E8E4D8','#E0452F']}],
 crystal:['柱のあいだを抜ける',{src:'line',count:1,srcX:-1.1,wave:.17,obst:'pillars',pillars:7,obstSize:.32,obstX:.35,view:'glow',gainV:1.9,wallShow:.3,colors:['#52F2A0','#0A7D78','#3C1D7A','#C78BFF']}],
 room:['楕円の部屋（焦点から焦点へ）',{src:'line',count:1,srcX:-.96,mode:'pulse',pulseSec:3.2,wave:.14,obst:'ellipse',obstSize:.85,damp:.05,view:'glow',wallShow:.12,gainV:1.6,colors:['#FFF3CC','#E0A63A','#6B4312','#FF7A6B']}],
 mach:['音より速く動く',{src:'line',count:1,move:'circle',moveR:.55,moveV:1.7,wave:.1,speedC:.55,damp:.6,view:'liquid',gainV:1.6,colors:['#0A0202','#7A1206','#FF5A1F','#FFE9A8']}],
 word:['文字から広がる波',{src:'shape',srcShape:'WAVE',mode:'pulse',pulseSec:2.6,wave:.14,waves:1.5,damp:.4,view:'glow',gainV:1.5,colors:['#5B1AFF','#FF2E9A','#6CF6FF']}],
 mesh:['立体の網',{src:'random',count:4,wave:.3,view:'mesh',mesh:34,height:1,damp:.2,colors:['#0E5E6F','#FF7A6B','#FFE6D5'],cam:{yaw:.45,pitch:.55,dist:3.1},autoCam:'sway',camSec:30}],
 dots:['光の粒の海',{src:'rain',drops:3,dropSize:.09,damp:.25,speedC:.6,bound:'reflect',view:'dots',height:.8,gainV:2,alpha:.7,size:1.4,colors:['#0B3C6F','#2FA8E0','#E8FBFF'],cam:{yaw:.2,pitch:.5,dist:2.2},fov:46}],
 ring:['輪から集まる波',{src:'ring',count:36,ringR:.85,mode:'pulse',pulseSec:2.4,wave:.16,view:'liquid',gainV:1.3,colors:['#07040E','#3C1D7A','#A66BFF','#F6E8FF']}],
 fringe:['干渉のしま（時間平均）',{src:'ring',count:5,ringR:.55,wave:.12,view:'energy',gainV:1.1,colors:['#030A06','#0F5132','#6FCF7A','#F2FFD9']}]
};
