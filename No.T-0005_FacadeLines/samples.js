// 見本の線画（この作品のために描いたオリジナル）。読み込んだ画像と同じ手順で線を取り出す。洋館は全作品共通
import {mansion} from '../No.0000_Home/studio/mansion.js?v=20261231-14';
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
export const SAMPLES={mansion:['洋館',()=>{const {black,line,nothing}=mansion();return {black,line,nothing}}],tower:['ビル',()=>({line:tower()})],boxes:['立体の箱',()=>({line:boxes()})]};
