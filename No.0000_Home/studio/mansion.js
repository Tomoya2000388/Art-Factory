// 洋館：全作品で使う、ただ1つの見本の建物（Art Factoryのために描いたオリジナル）。
// 形を変える時は、必ずこのファイルだけを直す。作品ごとの写しは作らない。
//   mansion()            3840×1080の Black・Line・Nothing・写真代わりの絵と、柱・梁などの部材（parts）
//   mansionBlack(w,h)    指定の大きさに、形の比率を保って収めたBlack画像（余白は建物の外＝黒）
//   mansionDrawing()     白地に黒の線画
//   MANSION              寸法（窓・外形・柱・帯）。Homeの立体の建物も、ここから組み立てる
const make=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return c};
const noise=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
export const path=(g,p)=>{g.beginPath();p.forEach(q=>g.lineTo(q[0],q[1]));g.closePath()};
export const R=(type,x0,y0,x1,y1,more)=>({type,loops:[[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]],more}),P=(type,p,more)=>({type,loops:[p],more});
export function pictures(W,H,{outline,windows,lines,bands,tone,parts}){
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
// 横長の左右対称。アーチ窓、付け柱、中央の破風
export const MANSION=(()=>{
 const W=3840,H=1080,windows=[],pil=[];
 for(const [x0,n,step] of [[250,4,262],[2664,4,262]])for(let i=0;i<n;i++){const x=x0+i*step;windows.push({x,y:252,w:140,h:170},{x,y:512,w:140,h:200,arch:true},{x,y:800,w:140,h:170});}
 for(let i=0;i<5;i++){const x=189+i*262;pil.push(x,3840-x)}
 for(const x of [1450,1640,2060,2250])windows.push({x,y:300,w:140,h:200,arch:true},{x,y:590,w:140,h:160});
 windows.push({x:1810,y:270,w:220,h:270,arch:true,n:4},{x:1810,y:700,w:220,h:320,arch:true,n:2});
 for(const x of [1450,1640,2060,2250])windows.push({x,y:850,w:140,h:140});
 const outline=[[130,1030],[130,170],[1340,170],[1340,190],[1390,190],[1390,140],[1920,34],[2450,140],[2450,190],[2500,190],[2500,170],[3710,170],[3710,1030]];
 return {W,H,windows,outline,pil,mid:[1420,1615,1785,2045,2225,2420],bands:[212,470,760],midBands:[196,560,800],pediment:[[1440,176],[1920,80],[2400,176]],medallion:[1920,146,34]};
})();
export function mansion(){
 const {W,H,windows,outline,pil}=MANSION;
 const lines=g=>{g.beginPath();for(const y of [212,470,760])for(const [a,b] of [[130,1390],[2450,3710]])for(const d of [0,14]){g.moveTo(a,y+d);g.lineTo(b,y+d)}for(const y of [196,214,560,574,800,814]){g.moveTo(1390,y);g.lineTo(2450,y)}for(const x of pil)for(const d of [-19,19]){g.moveTo(x+d,226);g.lineTo(x+d,1030)}for(const x of [1420,1615,1785,2045,2225,2420])for(const d of [-12,12]){g.moveTo(x+d,214);g.lineTo(x+d,1030)}g.moveTo(1440,176);g.lineTo(1920,80);g.lineTo(2400,176);g.closePath();g.stroke();g.beginPath();g.arc(1920,146,34,0,7);g.stroke()};
 const bands=g=>{for(const x of pil){const f=g.createLinearGradient(x-19,0,x+19,0);f.addColorStop(0,'rgba(255,250,235,.6)');f.addColorStop(1,'rgba(60,40,20,.35)');g.fillStyle=f;g.fillRect(x-19,226,38,804)}g.fillStyle='rgba(255,250,235,.35)';for(const y of [212,470,760]){g.fillRect(130,y,1260,14);g.fillRect(2450,y,1260,14)}};
 const parts=[P('roof',[[1390,190],[1390,140],[1920,34],[2450,140],[2450,190]],{depth:.05}),P('ornament',[[1470,170],[1920,84],[2370,170]],{depth:-.03,name:'破風'}),P('ornament',Array.from({length:28},(_,i)=>[1920+34*Math.cos(i/14*Math.PI),140+34*Math.sin(i/14*Math.PI)]),{depth:.05,profile:'round',name:'円飾り'})];
 for(const [a,b] of [[130,1390],[2450,3710]]){parts.push(R('roof',a,170,b,212,{depth:.03}));for(const y of [212,470,760])parts.push(R('beam',a,y,b,y+16))}for(const y of [196,560,800])parts.push(R('beam',1390,y,2450,y+18));
 for(const x of pil)parts.push(R('column',x-19,228,x+19,1030));for(const x of [1420,1615,1785,2045,2225,2420])parts.push(R('column',x-14,214,x+14,1030));
 return pictures(W,H,{outline,windows,lines,bands,parts,tone:['#d9c49c','#a98a62']});
}
function fit(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g);return c}
let blackOnce=null;
export function mansionBlack(w=3840,h=1080){
 const b=blackOnce??=mansion().black;
 return fit(w,h,g=>{const k=Math.min(w/b.width,h/b.height),x=Math.round((w-b.width*k)/2),y=Math.round((h-b.height*k)/2),W=Math.round(b.width*k),H=Math.round(b.height*k);g.fillRect(0,0,w,h);g.clearRect(x,y,W,H);g.imageSmoothingQuality='high';g.drawImage(b,x,y,W,H)});
}
export const mansionDrawing=()=>{const l=mansion().line,{W,H,outline}=MANSION;return fit(W,H,g=>{
 g.fillStyle='#fff';g.fillRect(0,0,W,H);g.save();g.beginPath();outline.forEach(p=>g.lineTo(...p));g.closePath();g.clip();g.drawImage(l,0,0);g.restore();g.strokeStyle='#000';g.lineWidth=3;g.stroke()})};
