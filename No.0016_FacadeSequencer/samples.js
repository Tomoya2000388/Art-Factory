// 見本の建物（この作品のために描いたオリジナル）。Black・Line・Nothingと、壁に貼る絵の4枚を返す
const make=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return c};
const noise=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
const path=(g,p)=>{g.beginPath();p.forEach(q=>g.lineTo(q[0],q[1]));g.closePath()};
function pictures(W,H,{outline,windows,lines,bands,tone}){
 const outside=g=>{g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='destination-out';path(g,outline);g.fill();g.globalCompositeOperation='source-over'};
 const shape=(g,{x,y,w,h,arch})=>{g.beginPath();if(arch){g.moveTo(x,y+h);g.lineTo(x,y+w/2);g.arc(x+w/2,y+w/2,w/2,Math.PI,0);g.lineTo(x+w,y+h);g.closePath()}else g.rect(x,y,w,h)};
 const frame=(g,q)=>{ // 窓枠：縦の桟と横の桟
  const {x,y,w,h,n=2,arch}=q;g.save();shape(g,q);g.clip();g.beginPath();for(let i=1;i<n;i++){const X=Math.round(x+w*i/n);g.moveTo(X-3,y);g.lineTo(X-3,y+h);g.moveTo(X+3,y);g.lineTo(X+3,y+h)}const Y=arch?y+w/2:y+h*.32;g.moveTo(x,Y);g.lineTo(x+w,Y);g.moveTo(x,Y+7);g.lineTo(x+w,Y+7);g.stroke();g.restore();
  shape(g,q);g.stroke();
 };
 return {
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
 for(const [x0,n,step] of [[250,4,262],[2540,4,262]])for(let i=0;i<n;i++){const x=x0+i*step;windows.push({x,y:252,w:140,h:170},{x,y:512,w:140,h:200,arch:true},{x,y:800,w:140,h:170});pil.push(x-61)}
 for(const s of [250+4*262-61,2540+4*262-61])pil.push(s);
 for(const x of [1450,1640,2060,2250])windows.push({x,y:300,w:140,h:200,arch:true},{x,y:590,w:140,h:160});
 windows.push({x:1810,y:270,w:220,h:270,arch:true,n:4},{x:1810,y:700,w:220,h:320,arch:true,n:2});
 for(const x of [1450,1640,2060,2250])windows.push({x,y:850,w:140,h:140});
 const outline=[[130,1030],[130,170],[1340,170],[1340,190],[1390,190],[1390,140],[1920,34],[2450,140],[2450,190],[2500,190],[2500,170],[3710,170],[3710,1030]];
 const lines=g=>{g.beginPath();for(const y of [212,470,760])for(const [a,b] of [[130,1390],[2450,3710]])for(const d of [0,14]){g.moveTo(a,y+d);g.lineTo(b,y+d)}for(const y of [196,214,560,574,800,814]){g.moveTo(1390,y);g.lineTo(2450,y)}for(const x of pil)for(const d of [-19,19]){g.moveTo(x+d,226);g.lineTo(x+d,1030)}for(const x of [1420,1615,1785,2045,2225,2420])for(const d of [-12,12]){g.moveTo(x+d,214);g.lineTo(x+d,1030)}g.moveTo(1440,176);g.lineTo(1920,80);g.lineTo(2400,176);g.closePath();g.stroke();g.beginPath();g.arc(1920,146,34,0,7);g.stroke()};
 const bands=g=>{for(const x of pil){const f=g.createLinearGradient(x-19,0,x+19,0);f.addColorStop(0,'rgba(255,250,235,.6)');f.addColorStop(1,'rgba(60,40,20,.35)');g.fillStyle=f;g.fillRect(x-19,226,38,804)}g.fillStyle='rgba(255,250,235,.35)';for(const y of [212,470,760]){g.fillRect(130,y,1260,14);g.fillRect(2450,y,1260,14)}};
 return pictures(W,H,{outline,windows,lines,bands,tone:['#d9c49c','#a98a62']});
}
// ビル：1920×1080。同じ大きさの窓が並ぶ
function tower(){
 const W=1920,H=1080,windows=[];for(let r=0;r<6;r++)for(let c=0;c<10;c++)windows.push({x:282+c*138,y:118+r*136,w:104,h:88,n:2});
 windows.push({x:282,y:942,w:380,h:98,n:5},{x:1248,y:942,w:380,h:98,n:5},{x:810,y:930,w:290,h:110,n:4});
 return pictures(W,H,{outline:[[240,1040],[240,70],[1680,70],[1680,1040]],windows,lines:g=>{g.beginPath();for(let r=0;r<=6;r++){const y=100+r*136-8;g.moveTo(240,y);g.lineTo(1680,y)}g.stroke()},bands:()=>{},tone:['#aab4bd','#77828c']});
}
export const SAMPLES={palace:['洋館（3840×1080）',palace],tower:['ビル（1920×1080）',tower]};
