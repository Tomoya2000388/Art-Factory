// Processing版の設定と運動方程式をCanvas 2Dに移植した粒子。同じ設定・同じシードなら、必ず同じ動きになる
export const W=1280,H=720,FPS=30;
const FLOW_SCALE=.0025,FLOW_CHANGE=.003,LIFE_SEC=5,LEN=60,TAU=2*Math.PI,BUCKETS=20; // 尾は1秒（60コマ）ぶん。計算は毎秒60回
const mix=(a,b,t)=>a+(b-a)*t,fade=t=>t*t*(3-2*t);
// 番号から決まる乱数。粒子の数が変わっても、ほかの粒子の動きは変わらない
const hash=(a,b,c)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+1,0xc2b2ae35)^Math.imul(c+1,0x27d4eb2f);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return ((h^h>>>15)>>>0)/4294967296};

export function createParticles(){
 const table=new Float32Array(4096);let seed=null,tick=0,list=[];
 function setSeed(s){if(s===seed)return;seed=s;for(let i=0;i<4096;i++)table[i]=hash(s,i,99)}
 // 3次元の滑らかな値ノイズ。Processing noise()の0〜1の範囲に合わせる
 function value(x,y,z){
  const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),a=fade(x-ix),b=fade(y-iy),c=fade(z-iz),n=ix+(iy<<4)+(iz<<8);
  const low=mix(mix(table[n&4095],table[(n+1)&4095],a),mix(table[(n+16)&4095],table[(n+17)&4095],a),b);
  const high=mix(mix(table[(n+256)&4095],table[(n+257)&4095],a),mix(table[(n+272)&4095],table[(n+273)&4095],a),b);return mix(low,high,c);
 }
 function noise(x,y,z){let v=0,amp=.5,w=0;for(let i=0;i<4;i++){v+=amp*value(x,y,z);w+=amp;x*=2;y*=2;z*=2;amp*=.5}return v/w}
 const make=i=>born({i,n:0,hx:new Float32Array(LEN),hy:new Float32Array(LEN)});
 function born(p){const r=k=>hash(seed,p.i,p.n*4+k);p.x=r(0)*W;p.y=r(1)*H;p.vx=p.vy=0;p.life=Math.floor(mix(.2,1,r(2))*LIFE_SEC*60);p.count=p.dead=0;p.n++;return p}
 function resize(n){while(list.length<n)list.push(make(list.length));list.length=n}
 // 渦の中心は at={x,y}（0〜1）。s.power は渦の強さで、1が元のツールと同じ、0で渦なし、マイナスで逆回り。
 // 1を超えた分は、渦の中だけ最高速度も上げる（上げないと、強くしても見た目が変わらない）
 function update(p,s,at){
  if(p.life<=0||p.x<0||p.x>W||p.y<0||p.y>H){if(++p.dead>=LEN)born(p);return}
  p.life--;const a=noise(p.x*FLOW_SCALE,p.y*FLOW_SCALE,tick*FLOW_CHANGE)*TAU*2;p.vx+=Math.cos(a)*.15;p.vy+=Math.sin(a)*.15;
  let top=s.speed;if(at&&s.power){const dx=at.x*W-p.x,dy=at.y*H-p.y,d=Math.hypot(dx,dy);if(d>1&&d<s.swirl){const k=1-d/s.swirl,a=Math.abs(s.power)*k,b=s.power*k;p.vx+=dx/d*.4*a-dy/d*.6*b;p.vy+=dy/d*.4*a+dx/d*.6*b;top*=1+Math.max(0,Math.abs(s.power)-1)*k}}
  const v=Math.hypot(p.vx,p.vy);if(v>top){p.vx*=top/v;p.vy*=top/v}
  p.x+=p.vx;p.y+=p.vy;p.hx[p.count%LEN]=p.x;p.hy[p.count%LEN]=p.y;p.count++;
 }
 return {
  reset(s){setSeed(s.seed);tick=0;list=[];resize(s.count)},
  step(s,at){setSeed(s.seed);resize(s.count);const v={speed:s.speed,swirl:s.swirl,power:s.power};for(let k=0;k<2;k++){tick++;for(const p of list)update(p,v,at)}},
  save:()=>({tick,list:list.map(p=>({...p,hx:p.hx.slice(),hy:p.hy.slice()}))}),
  load(o){tick=o.tick;list=o.list.map(p=>({...p,hx:p.hx.slice(),hy:p.hy.slice()}))},
  // 尾を新しさの順に20の束に分けて描き、最大12万本の線を20回の描画にまとめる
  draw(g,{stroke,width,tail,add}){
   g.globalCompositeOperation=add?'lighter':'source-over';g.lineWidth=width;g.lineCap='butt';g.lineJoin='round';g.strokeStyle=stroke;
   const len=Math.max(2,Math.round(tail*LEN));
   for(let b=BUCKETS-1;b>=0;b--){
    const from=Math.floor(b*(len-1)/BUCKETS),to=Math.floor((b+1)*(len-1)/BUCKETS)-1;if(to<from)continue;
    g.globalAlpha=(220/255)*Math.max(0,1-(from+to)/2/(len-1));g.beginPath();
    for(const p of list){
     const first=Math.max(0,from-p.dead),last=Math.min(to-p.dead,p.count-2);if(first>last)continue;
     let j=(p.count-1-first)%LEN;g.moveTo(p.hx[j],p.hy[j]);for(let k=first;k<=last;k++){j=(p.count-2-k)%LEN;g.lineTo(p.hx[j],p.hy[j])}
    }
    g.stroke();
   }
   g.globalAlpha=1;g.globalCompositeOperation='source-over';
  }
 };
}
