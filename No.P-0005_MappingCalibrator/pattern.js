// 歪み補正の絵：等間隔の縞と、上から下へ動く球。画面の見本と書き出しは、同じこの関数で描く。
//   コマ k の球の中心は x=W/2、y=-r+mod(L×n×k/N, L)、L=H+2r。画面の外で折り返すので、くり返しても跳ばない
export const autoBand=W=>Math.max(1,Math.round(W/32)),autoBall=(W,H)=>Math.max(4,Math.round(Math.min(W,H)*.1));
export const frames=(sec,fps)=>Math.round(sec*fps);
export function ballAt(k,N,{H,d,laps}){const r=d/2,L=H+2*r;return -r+(L*laps*k/N)%L}
export const speed=({H,d,laps},T)=>(H+d)*laps/T;
// 縞：角度は縦の縞を0度として、右へ倒すと＋。縞は線に直角な向きへ進むので、見た目は左から右へ流れる。
//   1回のくり返しで、ちょうど整数組（赤＋青）だけ進むので、つなぎ目で跳ばない。flow＝1秒に通る縞の本数（0は止まる）
// 色の組み合わせ。最初の1組が標準
export const PAIRS=[['赤と青','#FF3838','#2E7DFF'],['黄と紫','#FFD21F','#7A3DFF'],['緑とピンク','#1FD85F','#FF3FB4'],['水色とオレンジ','#18D9FF','#FF7A1A'],['黄と青','#FFD21F','#2456FF'],['白と黒','#FFFFFF','#000000']];
export const COLORS=PAIRS[0].slice(1);
export const pairs=(flow,T)=>flow>0?Math.max(1,Math.round(flow*T/2)):0;
// 横へ進む速さ（px/秒）。角度で横向きの間隔が広がる分も入れる
export const drift=({band,angle,flow},T)=>pairs(flow,T)*2*band/Math.cos(angle*Math.PI/180)/T;
export function stripes(g,W,H,{band,angle,flow,colors},k=0,N=1,T=1){
 const a=angle*Math.PI/180,c=Math.cos(a),q=Math.sin(a),far=Math.hypot(W,H)+band*2,P=band*2,low=Math.min(0,H*q),high=W*c+Math.max(0,H*q),move=(pairs(flow,T)*k/N%1)*P;
 g.fillStyle=colors[1];g.fillRect(0,0,W,H);g.save();g.beginPath();g.rect(0,0,W,H);g.clip();g.transform(c,q,-q,c,0,0);g.fillStyle=colors[0];
 for(let x=Math.floor(low/P)*P-P+move;x<high;x+=P)g.fillRect(x,-far,band,far*2);g.restore();
}
// どの色の縞の上でも、円の形がはっきり分かるように、白い球に暗い縁を重ねる
function ball(g,x,y,d){
 const r=d/2,disc=(q,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,q,0,Math.PI*2);g.fill()};disc(r,'#0b0d12');
 const s=g.createRadialGradient(x-r*.32,y-r*.36,r*.04,x-r*.1,y-r*.12,r*1.05);s.addColorStop(0,'#fff');s.addColorStop(.45,'#f6f7fa');s.addColorStop(.8,'#c3c9d4');s.addColorStop(1,'#8c94a3');disc(r*.93,s);
}
// look＝縞の設定、cut＝使わない所を黒くする型抜き（まだ無い時は null）
export function drawWarp(g,W,H,look,cut,d,y,k,N,T){stripes(g,W,H,look,k,N,T);ball(g,W/2,y,d);if(cut)g.drawImage(cut,0,0)}
