// 動きのタイプと配色。lookに書いた値だけがタイプごとに変わる
const base={inTime:3,hold:3,outTime:1.5,gap:.3,inMode:'draw',outMode:'fade',order:'up',stagger:.7,
 line:1,width:3,head:1,headLen:90,pulse:0,pulseLen:140,pulseGap:700,pulseSpeed:500,
 face:0,faceMode:'fade',faceStart:1.5,faceTime:2.5,faceMotion:'none',beat:.5,shade:.4,
 scan:0,scanFace:0,scanDir:'up',scanWidth:.2,scanTime:2.5,glow:.7,colorBy:'order',colors:['#FFFFFF','#7FD4FF'],faceColors:['#FFD27A','#FF9A4D'],
 // 経路をたどる光（トレーサー）
 tracer:'off',traceRun:'once',traceStep:'smooth',bpm:120,traceBeats:8,waveBeats:4,after:.8,keep:.2,under:0,origin:'bottom',originN:3,branch:1,routes:3,detour:.5,pens:1,bridge:'hidden',snap:6};
const look=o=>({...structuredClone(base),...o});
export const STYLES={
 trim:{name:'順に出て順に消える',look:look({inMode:'draw',outMode:'draw',order:'right',stagger:.6,inTime:3,hold:.5,outTime:3,width:5,glow:.8,colorBy:'across',colors:['#DDEEFF','#C6E23A','#46E000']})},
 dash:{name:'線が駆け抜ける',look:look({inMode:'draw',outMode:'draw',order:'right',stagger:.55,inTime:4,hold:-3,outTime:4,gap:.2,width:6,head:1.6,glow:1,colorBy:'across',colors:['#7FD4FF','#7A5CFF','#FF4FD8']})},
 opening:{name:'線から点灯へ',look:look({face:.85,order:'up',inTime:3.5,faceStart:2.2,hold:2.5})},
 run:{name:'輪郭を走る光',look:look({inTime:0,outTime:0,gap:0,hold:6,line:.12,head:0,pulse:1.5,glow:1,colorBy:'random',colors:['#00E5FF','#7A5CFF','#FF4FD8']})},
 windows:{name:'窓が順に灯る',look:look({inTime:0,line:.18,face:1,faceStart:.2,faceTime:3.5,order:'random',faceMode:'flicker',hold:2.5,outTime:2,glow:.6})},
 scan:{name:'光のスキャン',look:look({inTime:0,outTime:0,gap:0,hold:5,line:.1,scan:1.6,scanFace:.7,scanTime:2.5,scanWidth:.22,glow:1,colorBy:'height',colors:['#3DFFB0','#28C8FF'],faceColors:['#12B886','#1C7ED6']})},
 ripple:{name:'中心から波紋',look:look({inTime:0,outTime:0,gap:0,hold:4,line:.08,scan:1.6,scanFace:.8,scanDir:'out',scanTime:1.33,scanWidth:.25,glow:1,colorBy:'random',colors:['#FFB347','#FF5E62','#C86DD7'],faceColors:['#FF5E62','#7B2FF7']})},
 neon:{name:'ネオン点灯',look:look({inMode:'flicker',outMode:'flicker',inTime:2,outTime:.8,head:0,width:5,glow:1.5,order:'random',stagger:.6,colorBy:'random',colors:['#FF3B8D','#00E1FF','#FFE45C']})},
 build:{name:'線が集まり組み上がる',look:look({inMode:'fly',outMode:'fly',order:'random',stagger:.45,inTime:3,outTime:1.8,head:0,face:.5,faceStart:3,faceTime:1.2,faceColors:['#1F6FEB','#54C8FF']})},
 eq:{name:'イコライザー',look:look({inTime:0,outTime:0,gap:0,hold:6,line:.25,head:0,face:1,faceTime:0,faceStart:0,faceMotion:'eq',beat:.5,order:'up',colorBy:'height',colors:['#3DFFB0','#FFE45C','#FF4F6D'],faceColors:['#1FE08A','#FFE14D','#FF3D5E']})},
 twinkle:{name:'窓のまたたき',look:look({inTime:0,outTime:0,gap:0,hold:6,line:.15,head:0,face:1,faceTime:0,faceStart:0,faceMotion:'twinkle',beat:.5,order:'random',faceColors:['#FFD27A','#FF7AC6','#7FB6FF']})},
 fill:{name:'面が満ちる',look:look({inMode:'center',inTime:1.5,face:1,faceMode:'rise',faceStart:.8,faceTime:3,order:'right',stagger:.75,outTime:1.5,colors:['#FFFFFF'],faceColors:['#4D7CFF','#A64DFF','#FF4D9D']})},
 dots:{name:'点がつながる',look:look({inMode:'dots',outMode:'dots',order:'right',stagger:.4,inTime:3,outTime:2,head:0,width:3,glow:1,pulse:.8,pulseGap:1400,colorBy:'height',colors:['#FFF3C4','#FFC46B','#FF8A5C']})},
 energy:{name:'光が枝分かれして伝わる',look:look({tracer:'spread',traceBeats:8,after:.5,keep:.16,width:4,head:1.8,headLen:160,glow:1.1,hold:.5,outTime:1,colorBy:'along',colors:['#FFFFFF','#38F6FF','#5A5CFF','#FF4FD8']})},
 circuit:{name:'拍で流れる信号',look:look({tracer:'spread',traceRun:'loop',traceStep:'beat',origin:'corners',traceBeats:12,waveBeats:2,after:.4,under:.1,line:1.3,width:4,head:1,headLen:120,glow:1.1,bpm:124,colorBy:'along',colors:['#3DFFB0','#28C8FF','#7A5CFF']})},
 lightning:{name:'走る稲妻',look:look({tracer:'spread',origin:'top',branch:.6,traceBeats:4,after:.22,keep:.03,width:5,head:2.6,headLen:260,glow:1.6,hold:.3,outTime:.3,gap:.4,colorBy:'along',colors:['#FFFFFF','#BFD4FF','#6A7CFF']})},
 stroke:{name:'一筆書き',look:look({tracer:'stroke',origin:'left',traceBeats:20,after:1.2,keep:.75,width:5,head:2.4,headLen:220,glow:1,hold:1.5,outTime:1.2,colorBy:'along',colors:['#FFE45C','#FF7A2F','#FF3B8D']})},
 pens:{name:'8本のペンで一筆書き',look:look({tracer:'stroke',origin:'left',pens:8,traceBeats:12,after:.7,keep:.8,width:4,head:2,headLen:140,glow:.9,hold:1.5,outTime:2,outMode:'draw',colorBy:'across',colors:['#7FD4FF','#7A5CFF','#FF4FD8']})},
 route:{name:'道順を探して進む',look:look({tracer:'route',origin:'left',routes:4,detour:.6,traceBeats:8,after:.8,keep:.45,under:.06,width:6,head:2,headLen:200,glow:1.2,hold:1,outTime:1,colorBy:'random',colors:['#FFF3C4','#FFC46B','#FF5E62']})},
 lights:{name:'光が届いた窓が灯る',look:look({tracer:'spread',origin:'bottom',traceBeats:8,after:.5,keep:.1,width:4,head:1.6,headLen:140,face:.95,faceMode:'fade',hold:2,outTime:1.5,glow:.8,colorBy:'along',colors:['#FFFFFF','#FFD27A'],faceColors:['#FFE2A8','#FF9A4D']})}
};
// 名前, 線の色, 面の色
export const COLOR_THEMES=[
 ['白と電球色',['#FFFFFF','#7FD4FF'],['#FFD27A','#FF9A4D']],
 ['サイバー',['#00E5FF','#7A5CFF','#FF4FD8'],['#0B7285','#5F3DC4','#C2255C']],
 ['ゴールド',['#FFF3C4','#FFC46B','#FF8A5C'],['#F59F00','#D9480F']],
 ['オーロラ',['#3DFFB0','#28C8FF'],['#12B886','#1C7ED6']],
 ['炎',['#FFE45C','#FF7A2F','#FF2E2E'],['#FF922B','#C92A2A']],
 ['桜',['#FFE3EC','#FF9EC4'],['#FF8FB1','#B565D9']],
 ['白一色',['#FFFFFF'],['#FFFFFF']],
 ['レインボー',['#FF4D4D','#FFD43B','#40C057','#339AF0','#9C5CFF'],['#FF4D4D','#FFD43B','#40C057','#339AF0','#9C5CFF']]
];
