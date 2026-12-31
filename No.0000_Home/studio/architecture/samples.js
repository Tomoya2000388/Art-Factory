// 見本の建物。洋館は全作品共通（../mansion.js）。ビルと塔のある家は、ここで Black・Line・Nothing・写真代わりの絵と部材（parts）を描く
import {mansion,pictures,R,P,path} from '../mansion.js?v=20261231-14';
// ビル：1920×1080。同じ大きさの窓が並ぶ
function tower(){
 const W=1920,H=1080,windows=[];for(let r=0;r<6;r++)for(let c=0;c<10;c++)windows.push({x:282+c*138,y:118+r*136,w:104,h:88,n:2});
 windows.push({x:282,y:942,w:380,h:98,n:5},{x:1248,y:942,w:380,h:98,n:5},{x:810,y:930,w:290,h:110,n:4});
 const parts=[];for(let r=0;r<=6;r++){const y=100+r*136-8;parts.push(R('beam',240,y-7,1680,y+7,{depth:.035}))}for(let c=0;c<=10;c++){const x=265+c*138;parts.push(R('column',x-9,70,x+9,c>0&&c<10&&c!==3&&c!==7?910:1040,{profile:'bevel'}))}
 return pictures(W,H,{parts,outline:[[240,1040],[240,70],[1680,70],[1680,1040]],windows,lines:g=>{g.beginPath();for(let r=0;r<=6;r++){const y=100+r*136-8;g.moveTo(240,y);g.lineTo(1680,y)}g.stroke()},bands:()=>{},tone:['#aab4bd','#77828c']});
}
// 塔のある家：1920×1080の左右非対称。とがった塔、片流れの低い棟、丸窓、ずれた入口、大きさの違う窓
function house(){
 const W=1920,H=1080,outline=[[150,1040],[150,430],[120,430],[330,60],[540,430],[510,430],[510,520],[1130,290],[1200,316],[1200,240],[1290,240],[1290,349],[1790,535],[1760,560],[1760,1040]];
 const windows=[{x:285,y:270,w:90,h:90,round:true},{x:235,y:480,w:190,h:210,arch:true},{x:215,y:780,w:90,h:150},{x:355,y:780,w:90,h:150},{x:640,y:570,w:120,h:190,arch:true},{x:820,y:570,w:120,h:190,arch:true},{x:1000,y:570,w:120,h:190,arch:true},{x:1085,y:400,w:80,h:80,round:true},{x:1290,y:570,w:380,h:170,n:4},{x:600,y:830,w:300,h:130,n:3},{x:1010,y:805,w:170,h:235,arch:true},{x:1310,y:830,w:130,h:130},{x:1520,y:830,w:130,h:130}];
 const parts=[P('roof',[[120,430],[330,60],[540,430]],{depth:.06}),P('roof',[[510,520],[1130,290],[1790,535],[1760,560],[1760,585],[1130,350],[510,580]],{depth:.05,name:'大屋根'}),R('ornament',1200,240,1290,372,{depth:.08,profile:'flat',name:'煙突'}),R('beam',150,722,510,740),R('beam',510,782,1760,800),R('beam',215,692,445,706,{depth:.045}),R('column',150,430,178,1040,{profile:'bevel'}),R('column',482,430,510,1040,{profile:'bevel'}),R('column',1190,600,1222,1040),R('column',1732,585,1760,1040),R('beam',1270,744,1690,758,{depth:.045}),P('beam',[[960,790],[1230,790],[1215,770],[975,770]],{depth:.1,name:'入口の庇'})];
 for(const x of [600,790,970,1150])parts.push(R('column',x-9,600,x+9,782));
 const lines=g=>{g.beginPath();for(const q of parts)for(const l of q.loops){l.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath()}g.stroke()};
 const bands=g=>{for(const q of parts){path(g,q.loops[0]);g.fillStyle=q.type==='roof'?'rgba(90,45,35,.75)':'rgba(255,246,228,.4)';g.fill()}};
 return pictures(W,H,{outline,windows,lines,bands,parts,tone:['#c9b8a6','#8f7a6a']});
}
export const SAMPLES={palace:['洋館',mansion],tower:['ビル',tower],house:['塔のある家（非対称）',house]};
