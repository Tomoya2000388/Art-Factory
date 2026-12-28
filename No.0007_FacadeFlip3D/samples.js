// 見本の建物と見本の映像（この作品のために描いたオリジナル）
const make=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));return c};
const COLS=[[330,190],[680,500],[1290,500],[2050,500],[2660,500],[3320,190]],ROWS=[250,520,790];
const roof=g=>{g.beginPath();g.moveTo(150,1030);g.lineTo(150,130);g.lineTo(1560,130);g.lineTo(1560,70);g.lineTo(2280,70);g.lineTo(2280,130);g.lineTo(3690,130);g.lineTo(3690,1030);g.closePath()};
const outside=g=>{g.fillStyle='#000';g.fillRect(0,0,3840,1080);g.globalCompositeOperation='destination-out';roof(g);g.fill();g.globalCompositeOperation='source-over'};
const each=f=>{for(const y of ROWS)for(const [x,w] of COLS)f(x,y,w,140)};
export const sampleBuilding=()=>({
 nothing:make(3840,1080,outside),
 black:make(3840,1080,g=>{outside(g);each((x,y,w,h)=>g.fillRect(x,y,w,h))}),
 line:make(3840,1080,g=>{outside(g);g.lineWidth=2;each((x,y,w,h)=>{g.strokeRect(x-1,y,w+2,h);g.strokeRect(x-14,y-26,w+28,26);const n=w>300?6:2;for(let i=1;i<n;i++)g.strokeRect(Math.round(x+w*i/n)-4,y,8,h);if(n>2){g.beginPath();g.moveTo(x,y+36);g.lineTo(x+w,y+36);g.stroke()}})})
});
const rnd=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)};
// 見本の映像A：夕焼け色のれんが壁、B：夜の光の壁。窓の位置は読み込んだ建物に合わせる
export function footage(which,b){
 const {W,H,wall,windows}=b,w=wall.x1-wall.x0,h=wall.y1-wall.y0;
 return make(W,H,g=>{
  const t=g.createLinearGradient(wall.x0,wall.y0,wall.x1,wall.y1);
  for(const [p,c] of which==='A'?[[0,'#ff8a3c'],[.5,'#e2413f'],[1,'#7d2468']]:[[0,'#0c2a6b'],[.5,'#0f86a8'],[1,'#4b2bb0']])t.addColorStop(p,c);
  g.fillStyle=t;g.fillRect(0,0,W,H);
  if(which==='A'){
   const s=h/26;for(let r=0;r*s<H;r++)for(let c=-1;c*s*2.4<W;c++){const v=rnd(r*91+c*7);g.fillStyle=v>.5?`rgba(255,235,190,${(v-.5)*.28})`:`rgba(40,0,30,${(.5-v)*.42})`;g.fillRect(c*s*2.4+(r%2)*s*1.2+2,r*s+2,s*2.4-4,s-4)}
  }else{
   g.lineWidth=Math.max(2,h/330);const s=h/14;
   for(let r=0;r*s<H;r++)for(let c=0;c*s<W;c++){const v=rnd(r*53+c*17);g.strokeStyle=`rgba(150,240,255,${.12+v*.4})`;g.beginPath();if(v>.5){g.arc(c*s,r*s,s/2,0,1.571);g.moveTo(c*s+s/2,r*s+s);g.arc(c*s+s,r*s+s,s/2,3.142,4.713)}else{g.arc(c*s+s,r*s,s/2,1.571,3.142);g.moveTo(c*s,r*s+s/2);g.arc(c*s,r*s+s,s/2,-1.571,0)}g.stroke()}
  }
  for(const q of windows){
   const f=g.createLinearGradient(0,q.y0,0,q.y1);if(which==='A'){f.addColorStop(0,'#fff3c4');f.addColorStop(1,'#ffb347')}else{f.addColorStop(0,'#e8fdff');f.addColorStop(1,'#54e0ff')}
   g.fillStyle=f;g.fillRect(q.x0,q.y0,q.x1-q.x0,q.y1-q.y0);
  }
 });
}
// Ae合成用版の仮素材。向きと位置が分かるテストカード
export function testCard(which,b){
 const {W,H,wall}=b,h=wall.y1-wall.y0;
 return make(W,H,g=>{
  g.fillStyle=which==='A'?'#c9562f':'#2468b8';g.fillRect(0,0,W,H);const s=h/8;
  for(let y=0;y*s<h+s;y++)for(let x=0;x*s<W;x++)if((x+y)%2){g.fillStyle='rgba(255,255,255,.09)';g.fillRect(wall.x0+x*s,wall.y0+y*s,s,s)}
  g.fillStyle='rgba(255,255,255,.92)';g.font=`800 ${h/3.4}px system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';
  for(const r of b.bays)g.fillText(which,(r.x0+r.x1)/2,(r.y0+r.y1)/2);
 });
}
