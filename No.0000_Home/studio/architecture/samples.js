// 見本の建物（Art Factoryのために描いたオリジナル）。Black・Line・Nothing・写真代わりの絵と、柱・梁などの部材（parts）を返す
const make=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return c};
const noise=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
const path=(g,p)=>{g.beginPath();p.forEach(q=>g.lineTo(q[0],q[1]));g.closePath()};
const R=(type,x0,y0,x1,y1,more)=>({type,loops:[[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]],more}),P=(type,p,more)=>({type,loops:[p],more});
function pictures(W,H,{outline,windows,lines,bands,tone,parts}){
 const outside=g=>{g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='destination-out';path(g,outline);g.fill();g.globalCompositeOperation='source-over'};
 const shape=(g,{x,y,w,h,arch,round})=>{g.beginPath();if(round)g.arc(x+w/2,y+h/2,w/2,0,7);else if(arch){g.moveTo(x,y+h);g.lineTo(x,y+w/2);g.arc(x+w/2,y+w/2,w/2,Math.PI,0);g.lineTo(x+w,y+h);g.closePath()}else g.rect(x,y,w,h)};
 const frame=(g,q)=>{ // 窓枠：縦の桟と横の桟
  const {x,y,w,h,n=2,arch}=q;g.save();shape(g,q);g.clip();g.beginPath();for(let i=1;i<n;i++){const X=Math.round(x+w*i/n);g.moveTo(X-3,y);g.lineTo(X-3,y+h);g.moveTo(X+3,y);g.lineTo(X+3,y+h)}const Y=arch?y+w/2:y+h*.32;g.moveTo(x,Y);g.lineTo(x+w,Y);g.moveTo(x,Y+7);g.lineTo(x+w,Y+7);g.stroke();g.restore();
  shape(g,q);g.stroke();
 };
 return {parts,
  nothing:make(W,H,outside),
  black:make(W,H,g=>{outside(g);g.fillStyle='#000';for(const q of windows){shape(g,q);g.fill()}}),
  line:make(W,H,g=>{outside(g);g.strokeStyle='#000';g.lineWidth=2;windows.forEach(q=>frame(g,q));g.save();path(g,outline);g.clip();lines(g);g.restore()}),
  photo:make(W,H,g=>{
   const f=g.createLinearGradient(0,0,0,H);f.addColorStop(0,tone[0]);f.addColorStop(1,tone[1]);g.fillStyle=f;g.fillRect(0,0,W,H);
   const s=H/27;for(let r=0;r*s<H;r++)for(let c=-1;c*s*2.6<W;c++){const v=noise(r*91+c*7);g.fillStyle=v>.5?`rgba(255,250,235,${(v-.5)*.2})`:`rgba(40,25,10,${(.5-v)*.26})`;g.fillRect(c*s*2.6+(r%2)*s*1.3+1,r*s+1,s*2.6-2,s-2)}
   bands(g);g.strokeStyle='rgba(40,28,18,.55)';g.lineWidth=2;lines(g);
   for(const q of windows){g.fillStyle='rgba(255,248,230,.55)';g.fillRect(q.x-12,q.y+q.h,q.w+24,12);const d=g.createLinearGradient(0,q.y,0,q.y+q.h);d.addColorStop(0,'#5d7f92');d.addColorStop(1,'#16242e');g.fillStyle=d;shape(g,q);g.fill();g.strokeStyle='#e9e0cc';g.lineWidth=6;frame(g,q)}
  })
 };
}
// 洋館：横長の左右対称。アーチ窓、付け柱、中央の破風
function palace(){
 const W=3840,H=1080,windows=[],pil=[];
 for(const [x0,n,step] of [[250,4,262],[2664,4,262]])for(let i=0;i<n;i++){const x=x0+i*step;windows.push({x,y:252,w:140,h:170},{x,y:512,w:140,h:200,arch:true},{x,y:800,w:140,h:170});}
 for(let i=0;i<5;i++){const x=189+i*262;pil.push(x,3840-x)}
 for(const x of [1450,1640,2060,2250])windows.push({x,y:300,w:140,h:200,arch:true},{x,y:590,w:140,h:160});
 windows.push({x:1810,y:270,w:220,h:270,arch:true,n:4},{x:1810,y:700,w:220,h:320,arch:true,n:2});
 for(const x of [1450,1640,2060,2250])windows.push({x,y:850,w:140,h:140});
 const outline=[[130,1030],[130,170],[1340,170],[1340,190],[1390,190],[1390,140],[1920,34],[2450,140],[2450,190],[2500,190],[2500,170],[3710,170],[3710,1030]];
 const lines=g=>{g.beginPath();for(const y of [212,470,760])for(const [a,b] of [[130,1390],[2450,3710]])for(const d of [0,14]){g.moveTo(a,y+d);g.lineTo(b,y+d)}for(const y of [196,214,560,574,800,814]){g.moveTo(1390,y);g.lineTo(2450,y)}for(const x of pil)for(const d of [-19,19]){g.moveTo(x+d,226);g.lineTo(x+d,1030)}for(const x of [1420,1615,1785,2045,2225,2420])for(const d of [-12,12]){g.moveTo(x+d,214);g.lineTo(x+d,1030)}g.moveTo(1440,176);g.lineTo(1920,80);g.lineTo(2400,176);g.closePath();g.stroke();g.beginPath();g.arc(1920,146,34,0,7);g.stroke()};
 const bands=g=>{for(const x of pil){const f=g.createLinearGradient(x-19,0,x+19,0);f.addColorStop(0,'rgba(255,250,235,.6)');f.addColorStop(1,'rgba(60,40,20,.35)');g.fillStyle=f;g.fillRect(x-19,226,38,804)}g.fillStyle='rgba(255,250,235,.35)';for(const y of [212,470,760]){g.fillRect(130,y,1260,14);g.fillRect(2450,y,1260,14)}};
 const parts=[P('roof',[[1390,190],[1390,140],[1920,34],[2450,140],[2450,190]],{depth:.05}),P('ornament',[[1470,170],[1920,84],[2370,170]],{depth:-.03,name:'破風'}),P('ornament',Array.from({length:28},(_,i)=>[1920+34*Math.cos(i/14*Math.PI),140+34*Math.sin(i/14*Math.PI)]),{depth:.05,profile:'round',name:'円飾り'})];
 for(const [a,b] of [[130,1390],[2450,3710]]){parts.push(R('roof',a,170,b,212,{depth:.03}));for(const y of [212,470,760])parts.push(R('beam',a,y,b,y+16))}for(const y of [196,560,800])parts.push(R('beam',1390,y,2450,y+18));
 for(const x of pil)parts.push(R('column',x-19,228,x+19,1030));for(const x of [1420,1615,1785,2045,2225,2420])parts.push(R('column',x-14,214,x+14,1030));
 return pictures(W,H,{outline,windows,lines,bands,parts,tone:['#d9c49c','#a98a62']});
}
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
export const SAMPLES={palace:['洋館',palace],tower:['ビル',tower],house:['塔のある家（非対称）',house]};
