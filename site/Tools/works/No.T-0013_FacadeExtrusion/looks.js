// 動きのタイプ・配色と、すべての設定の初期値
export const DEFAULTS={
 motion:'wave',order:'ltr',walls:'pier',tile:6,repeat:1,stagger:.6,hard:.2,cycle:6,timeBy:'sec',bpm:120,beats:16,once:'loop',originX:.5,originY:.5,
 winOut:.16,wallOut:0,base:0,tilt:0,wallTilt:0,tiltDir:'x',persp:.6,eyeX:.5,eyeY:.7,sway:0,
 lampMove:'sway',lampX:.3,lampY:-.15,lampZ:.55,lampTurns:1,light:1,ambient:.22,shadow:1,soft:.3,ao:.8,fall:.45,gain:1.1,
 skin:'clay',winSkin:'same',fit:'canvas',edge:0,edgeW:3,lineLight:0,leak:0,winLight:0,winBlink:'on',glow:.8,
 colors:['#FFB45C','#FF5E3A'],faces:['#F2EEE6'],side:'#B9B2A6',winColor:'#10141C',lampColor:'#FFF1DC',back:'#05060A'
};
const T=(name,look,note,thumb)=>({name,look,note,thumb});
export const STYLES={
 wave:T('窓のウェーブ',{},'窓が順番にせり出しては沈み、横から当たる光で影が動きます。',.2),
 relief:T('光だけで立体',{motion:'still',winOut:-.1,wallOut:.035,walls:'pier',lampMove:'orbit',lampX:.5,lampY:.5,lampZ:.42,fall:.5,ambient:.16,cycle:8,eyeY:.6},'壁は動かさず、光源が回って影だけが動きます。建物の凹凸を強調する、錯視の基本形です。',.1),
 piano:T('鍵盤',{motion:'pulse',order:'ltr',winOut:.3,stagger:.9,hard:.5,cycle:5,skin:'clay',colors:['#8FF6FF','#1F8BFF','#B04DFF'],faces:['#DDE4F2'],side:'#7F8AA6',edge:.5,winLight:.7,winSkin:'color',lampColor:'#DCE8FF',leak:.6},'窓が鍵盤のように1つずつ飛び出し、光ります。',.45),
 stairs:T('奥行きの連鎖',{motion:'stairs',order:'center',winOut:0,wallOut:.16,walls:'bay',stagger:.9,hard:.6,cycle:8,lampMove:'still',lampX:.1,lampY:-.3,lampZ:.6,eyeY:.55},'窓ごとの区画が、中心から階段状に奥行きを変えていきます。',.3),
 counter:T('窓と壁が入れ替わる',{motion:'wave',order:'diag',winOut:.13,wallOut:-.1,walls:'bay',stagger:.5,cycle:6,lampX:.15},'窓が出ると壁が沈み、壁が出ると窓が沈みます。',.3),
 blocks:T('ブロックの海',{motion:'breathe',order:'random',walls:'tile',tile:7,winOut:.12,wallOut:.12,stagger:1,cycle:8,lampMove:'orbit',lampX:.5,lampY:.3,lampZ:.45,skin:'palette',faces:['#1B2A6B','#3C6FE0','#8FE3FF'],side:'#101A3E',lampColor:'#FFFFFF',eyeY:.5},'壁全体が細かいブロックになり、ばらばらに波打ちます。',.35),
 beat:T('ビートで打ち出す',{motion:'beat',winOut:.28,wallOut:0,repeat:2,stagger:.5,hard:.4,timeBy:'bpm',bpm:128,beats:8,lampMove:'still',lampX:.5,lampY:-.35,lampZ:.6,winSkin:'color',winLight:1,edge:.7,leak:1,ambient:.12,gain:.8,colors:['#FF4FD8','#7A5CFF','#31E1FF'],faces:['#C9CBD8'],side:'#4A4760',lampColor:'#CFC8FF'},'拍に合わせて、窓が光りながら打ち出されます。',.03),
 hop:T('拍で並びが変わる',{motion:'jump',winOut:.14,wallOut:.09,walls:'pier',repeat:1,stagger:.5,hard:.5,timeBy:'bpm',bpm:120,beats:16,lampMove:'sway'},'拍ごとに、窓と柱が新しい奥行きへ動きます。',.3),
 leak:T('裏から漏れる光',{motion:'pulse',order:'random',winOut:.13,wallOut:0,stagger:.85,hard:.1,cycle:8,leak:1.8,winSkin:'same',ambient:.12,gain:.55,shadow:1,lampMove:'still',lampX:.5,lampY:-.3,lampZ:.7,glow:1.3,colors:['#FFD27A','#FF7A2F'],faces:['#8C8A92'],side:'#6A6058'},'窓が浮き上がり、裏側のすき間から光があふれます。',.4),
 door:T('窓が開く',{motion:'pulse',order:'btt',winOut:.03,tilt:58,tiltDir:'y',stagger:.8,cycle:7,leak:1.6,ambient:.16,gain:.75,lampMove:'still',lampX:.2,lampY:-.2,glow:1.1,colors:['#FFF0C0','#FFB347'],faces:['#A9A7B0'],side:'#55505A',repeat:1},'窓が扉のように傾いて開き、中から光が漏れます。',.45),
 domino:T('ドミノの波',{motion:'wave',order:'ltr',walls:'tile',tile:5,winOut:.06,wallOut:.06,tilt:42,wallTilt:1,tiltDir:'y',stagger:1,hard:0,cycle:6,lampMove:'still',lampX:-.1,lampY:.2,lampZ:.6,ambient:.18,eyeY:.5},'壁のタイルが傾きながら、波になって横へ流れます。',.3),
 ripple:T('中心からの波紋',{motion:'ripple',order:'center',walls:'tile',tile:9,winOut:.2,wallOut:.2,stagger:.8,cycle:4,hard:.2,lampMove:'still',lampX:.2,lampY:-.4,lampZ:.7,edge:.25,colors:['#8FF6FF','#1F8BFF'],faces:['#E6EDF4'],side:'#93A4B5',eyeY:.5},'押された点から、壁が波紋になって揺れます。目印「中心」で場所を変えられます。',.32),
 columns:T('柱の行進',{motion:'wave',order:'ltr',walls:'col',winOut:.2,wallOut:.2,stagger:1,hard:.35,cycle:6,lampMove:'still',lampX:.3,lampY:-.35,lampZ:1.1,eyeY:.4,persp:.5},'縦に切った壁が、窓ごと前後に動きます。',.25),
 photo:T('写真のまま立体',{motion:'build',order:'center',skin:'photo',winOut:.1,wallOut:.05,walls:'pier',stagger:.5,cycle:8,ambient:.4,lampMove:'sway',lampX:.5,lampY:-.2,lampZ:.6,light:.9,gain:1.1},'壁に貼った写真や動画のまま、窓と柱がせり出して戻ります。',.45)
};
export const THEMES=[
 ['石と電球',{faces:['#F2EEE6'],side:'#B9B2A6',lampColor:'#FFF1DC',colors:['#FFB45C','#FF5E3A']}],['青い夜',{faces:['#C8D6F0'],side:'#4C5F8A',lampColor:'#BFD4FF',colors:['#8FF6FF','#1F8BFF']}],
 ['ネオン',{faces:['#C9CBD8'],side:'#4A4760',lampColor:'#CFC8FF',colors:['#FF4FD8','#7A5CFF','#31E1FF']}],['金',{faces:['#F0D9A0','#C99A3A'],side:'#7A5520',lampColor:'#FFF4D8',colors:['#FFF3C9','#E8B64A']}],
 ['桜',{faces:['#FFE3EC','#F7A8C4'],side:'#B56A8A',lampColor:'#FFF3F6',colors:['#FFE3EC','#FF6FA5']}],['森',{faces:['#DDE8C8','#7FAE6A'],side:'#4B6A3E',lampColor:'#FFFBE0',colors:['#D8FF7A','#2ED68A']}],
 ['虹',{faces:['#FF6B6B','#FFD86B','#6BE58F','#6BB8FF','#B98CFF'],side:'#3A3F4A',lampColor:'#FFFFFF',colors:['#FF4D4D','#FFD24D','#4DFF88','#4DC3FF','#B04DFF']}],['白黒',{faces:['#FFFFFF'],side:'#8A8A8A',lampColor:'#FFFFFF',colors:['#FFFFFF']}]
];
