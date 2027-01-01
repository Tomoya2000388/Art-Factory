// 歪み補正の絵：等間隔の縞と、上から下へ動く球。画面の見本と書き出しは、同じこの関数で描く。
//   コマ k の球の中心は x=W/2、y=-r+mod(L×n×k/N, L)、L=H+2r。画面の外で折り返すので、くり返しても跳ばない
export const autoBand=W=>Math.max(1,Math.round(W/32)),autoBall=(W,H)=>Math.max(4,Math.round(Math.min(W,H)*.1));
export const frames=(sec,fps)=>Math.round(sec*fps);
export function ballAt(k,N,{H,d,laps}){const r=d/2,L=H+2*r;return -r+(L*laps*k/N)%L}
export const speed=({H,d,laps},T)=>(H+d)*laps/T;
export function stripes(g,W,H,{band,dir}){g.fillStyle='#000';g.fillRect(0,0,W,H);g.fillStyle='#fff';for(let i=0;i*band<(dir==='v'?W:H);i+=2)dir==='v'?g.fillRect(i*band,0,band,H):g.fillRect(0,i*band,W,band)}
// 白い縞の上でも黒い縞の上でも、円の形がはっきり分かるように、明るい縁と暗い縁を重ねる
function ball(g,x,y,d){
 const r=d/2,disc=(q,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,q,0,Math.PI*2);g.fill()};disc(r,'#00262b');disc(r*.95,'#e9ffff');disc(r*.88,'#00262b');
 const s=g.createRadialGradient(x-r*.32,y-r*.36,r*.04,x-r*.1,y-r*.12,r*1.02);s.addColorStop(0,'#fff');s.addColorStop(.12,'#b9fbff');s.addColorStop(.42,'#12cbd6');s.addColorStop(.8,'#058a99');s.addColorStop(1,'#045562');disc(r*.83,s);
}
// back＝縞の1枚、cut＝使わない所を黒くする型抜き（全面の時は null）
export function drawWarp(g,W,H,{back,cut},d,y){g.drawImage(back,0,0);ball(g,W/2,y,d);if(cut)g.drawImage(cut,0,0)}
