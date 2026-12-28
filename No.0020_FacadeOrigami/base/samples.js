// 見本の建物（この作品のために描いたオリジナル）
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
