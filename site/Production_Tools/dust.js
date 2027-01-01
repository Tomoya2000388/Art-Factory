// 背景にうっすら漂うホコリ。光（#stage）の手前、文字や映像の後ろに置く。ふだんは見えにくく、光を受けた時だけ少し明るくなる
export function dust(canvas){
 const g=canvas.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)'),rnd=(a,b)=>a+Math.random()*(b-a);let w=0,h=0,list=[],id=0,last=0;
 // 柔らかい粒を1枚だけ描いておき、使い回す
 const dot=document.createElement('canvas');dot.width=dot.height=32;{const q=dot.getContext('2d'),r=q.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'rgba(255,248,236,1)');r.addColorStop(.35,'rgba(255,248,236,.55)');r.addColorStop(1,'rgba(255,248,236,0)');q.fillStyle=r;q.fillRect(0,0,32,32)}
 // near＝手前ほど大きく、ぼけて、速い
 const make=()=>{const near=Math.random()**2.6;return {x:rnd(0,w),y:rnd(0,h),r:1.5+near*6,a:rnd(.3,.7)*(1-near*.72),vx:rnd(-5,9)*(1+near*2),vy:rnd(-7,3)*(1+near*2),p:rnd(0,6.3),s:rnd(.15,.5),sway:rnd(3,12)}};
 function size(){const d=Math.min(devicePixelRatio||1,2),W=innerWidth,H=canvas.clientHeight||innerHeight;if(W===w&&Math.abs(H-h)<2)return;w=W;h=H;canvas.width=w*d;canvas.height=h*d;g.setTransform(d,0,0,d,0,0);const n=Math.round(Math.min(130,w*h/11000));list=Array.from({length:n},(_,i)=>list[i]||make());draw(0)}
 function draw(t){
  g.clearRect(0,0,w,h);
  for(const q of list){const x=q.x+Math.sin(t*q.s+q.p)*q.sway,y=q.y+Math.cos(t*q.s*.8+q.p)*q.sway*.6,k=.5+.5*Math.sin(t*q.s*1.7+q.p*2);g.globalAlpha=q.a*(.3+.7*k*k);g.drawImage(dot,x-q.r,y-q.r,q.r*2,q.r*2)}
 }
 function step(now){
  id=requestAnimationFrame(step);if(now-last<30)return;const dt=Math.min(.1,(now-last)/1000);last=now;
  for(const q of list){q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.x<-20)q.x=w+20;else if(q.x>w+20)q.x=-20;if(q.y<-20)q.y=h+20;else if(q.y>h+20)q.y=-20}
  draw(now/1000);
 }
 const run=()=>{cancelAnimationFrame(id);if(!document.hidden&&!still.matches){last=performance.now();id=requestAnimationFrame(step)}};
 size();addEventListener('resize',size);document.addEventListener('visibilitychange',run);still.addEventListener('change',run);run();
}
