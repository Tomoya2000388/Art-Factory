// 見本の線画（この作品のために描いたオリジナル）。読み込んだ画像と同じ手順で線を取り出す
function pen(draw){
 const c=document.createElement('canvas');c.width=1920;c.height=1080;const g=c.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,1920,1080);g.strokeStyle='#000';g.lineWidth=3;g.lineJoin='miter';
 // 図形は白で塗ってから線を引く（後から描いたものが手前になる）
 const line=(...p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()};
 const poly=(...p)=>{g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill();g.stroke()};
 const rect=(x,y,w,h)=>poly(x,y,x+w,y,x+w,y+h,x,y+h);
 const circle=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke()};
 const arch=(x,y,w,h)=>{g.beginPath();g.moveTo(x,y+h);g.lineTo(x,y+w/2);g.arc(x+w/2,y+w/2,w/2,Math.PI,0);g.lineTo(x+w,y+h);g.closePath();g.fill();g.stroke()};
 draw({g,line,poly,rect,circle,arch});return c;
}
const mansion=()=>pen(({line,poly,rect,circle,arch})=>{
 for(const [x,l,r] of [[260,-16,0],[1220,0,16]]){              // 左右の翼
  rect(x,400,440,560);
  poly(x+l,364,x+44,270,x+396,270,x+440+r,364);rect(x+l,364,440+r-l,36);rect(x,680,440,16);
  for(let i=0;i<3;i++){
   const a=x+38+i*132;
   arch(a,440,100,206);line(a+50,440,a+50,646);line(a,540,a+100,540);rect(a-10,646,120,14);
   rect(a,736,100,180);line(a+50,736,a+50,916);line(a,796,a+100,796);rect(a-10,916,120,14);
  }
  for(const d of [90,220,350])poly(x+d-28,340,x+d-28,306,x+d,284,x+d+28,306,x+d+28,340);
 }
 poly(912,220,912,84,960,40,1008,84,1008,220);circle(960,106,22); // 小塔
 rect(700,330,520,630);poly(680,290,960,150,1240,290);rect(680,290,560,40);circle(960,238,36);circle(960,238,20); // 中央
 for(const x of [716,836,1032,1152]){rect(x,400,52,470);line(x+17,400,x+17,870);line(x+35,400,x+35,870);rect(x-10,376,72,24);rect(x-10,870,72,24)}
 arch(912,610,96,350);line(960,610,960,960);line(912,706,1008,706);
 arch(912,420,96,140);line(960,420,960,560);line(912,500,1008,500);rect(904,560,112,16);
 for(const x of [784,1100]){rect(x,470,36,110);rect(x,660,36,150);line(x,710,x+36,710);line(x,760,x+36,760)}
 rect(220,960,1480,40);rect(180,1000,1560,40);                 // 基壇
});
const tower=()=>pen(({line,poly,rect})=>{
 rect(640,90,640,950);rect(620,60,680,30);
 for(let y=0;y<11;y++)for(let x=0;x<8;x++)rect(664+x*75,118+y*68,62,48);
 rect(664,870,220,170);rect(1036,870,220,170);rect(900,870,120,170);line(960,870,960,1040);
 for(const x of [719,774,829,1091,1146,1201])line(x,870,x,1040);
 rect(300,430,340,610);for(let y=0;y<7;y++)rect(324,460+y*80,292,50);
 for(let y=0;y<7;y++)for(const x of [397,470,543])line(x,460+y*80,x,510+y*80);
 rect(1280,300,340,740);for(let i=0;i<6;i++)rect(1304+i*50,330,40,680);
 for(let y=1;y<8;y++)for(let i=0;i<6;i++)line(1304+i*50,330+y*85,1344+i*50,330+y*85);
});
const boxes=()=>pen(({poly})=>{
 // 正面・側面・上面の3面が見える箱（室内の立体物用）
 const s=150,a=s*Math.cos(Math.PI/6),b=s/2;
 const cube=(x,y)=>{poly(x,y,x-a,y-b,x-a,y-b+s,x,y+s);poly(x,y,x+a,y-b,x+a,y-b+s,x,y+s);poly(x,y,x-a,y-b,x,y-2*b,x+a,y-b)};
 for(let r=0;r<4;r++)for(let i=0;i<=r;i++)cube(960+(i-r/2)*a*2.12,200+r*(s*1.545));
});
// 窓と建物の外を黒、壁を透明にした画像。横長（3840×1080）
function windows(){
 const c=document.createElement('canvas');c.width=3840;c.height=1080;const g=c.getContext('2d');
 g.fillRect(0,0,3840,1080);g.clearRect(160,70,3520,950);
 for(let y=0;y<3;y++){
  for(const [x,w] of [[330,170],[660,520],[1300,520],[2020,520],[2660,520],[3340,170]])g.fillRect(x,180+y*280,w,w<200?130:160);
 }
 g.beginPath();g.moveTo(1840,1020);g.lineTo(1840,860);g.arc(1920,860,80,Math.PI,0);g.lineTo(2000,1020);g.fill();
 return c;
}
export const SAMPLES={windows:['窓マスク',windows],mansion:['洋館',mansion],tower:['ビル',tower],boxes:['立体の箱',boxes]};
