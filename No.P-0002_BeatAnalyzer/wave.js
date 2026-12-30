// 波形の表示と操作。上＝拡大した波形、下の細い帯＝曲全体。
//   押す＝その時刻へ ／ 横にドラッグ＝ずらす ／ ホイール・2本指＝拡大縮小 ／ 印をドラッグ＝動かす
import {BLOCK,RATE} from './dsp.js?v=1';
const SEC=BLOCK/RATE,TOP=30,FOOT=34,MIN=1.5,INK='#f5f4f0',ACC='#00dcef';
export function makeWave(canvas,over,get,on){
 const g=canvas.getContext('2d'),og=over.getContext('2d'),base=document.createElement('canvas'),obase=document.createElement('canvas'),b=base.getContext('2d'),ob=obase.getContext('2d');
 let w=0,h=0,ow=0,oh=0,d=1,a=0,z=1,dirty=true,odirty=true; // a..z＝見えている範囲（秒）
 const X=t=>(t-a)/(z-a)*w,T=x=>a+x/w*(z-a),len=()=>Math.max(.1,get().dur);
 const view=(s,e)=>{const L=len(),n=Math.min(L,Math.max(Math.min(MIN,L),e-s));a=Math.max(0,Math.min(L-n,s));z=a+n;dirty=odirty=true;draw()};
 const zoom=(k,x=w/2)=>{const t=T(x),n=Math.min(len(),Math.max(MIN,(z-a)*k));view(t-x/w*n,t-x/w*n+n)};
 function resize(){
  d=Math.min(devicePixelRatio||1,2);const r=canvas.getBoundingClientRect(),q=over.getBoundingClientRect();if(!r.width)return;
  w=r.width;h=r.height;ow=q.width;oh=q.height;for(const [c,W,H] of [[canvas,w,h],[base,w,h],[over,ow,oh],[obase,ow,oh]]){c.width=Math.round(W*d);c.height=Math.round(H*d)}dirty=odirty=true;draw();
 }
 function body(c,s,e,W,y,H,dim){ // 薄い灰＝音全体、白＝低音
  const {wave}=get();if(!wave)return;const n=wave.hi.length,col=x=>[Math.max(0,Math.floor((s+(e-s)*x/W)/SEC)),Math.min(n,Math.max(Math.floor((s+(e-s)*x/W)/SEC)+1,Math.floor((s+(e-s)*(x+1/d)/W)/SEC)))];
  const up=new Path2D,lo=new Path2D;for(let x=0;x<W;x+=1/d){const [i,j]=col(x);let p=0,m=0,q=0;for(let k=i;k<j;k++){if(wave.hi[k]>p)p=wave.hi[k];if(-wave.lo[k]>m)m=-wave.lo[k];if(wave.bass[k]>q)q=wave.bass[k]}const G=wave.gain;p=Math.min(1,p*G);m=Math.min(1,m*G);q=Math.min(1,q*G);up.rect(x,y-p*H,1/d,Math.max(1/d,(p+m)*H));lo.rect(x,y-q*H,1/d,q*2*H)}
  c.fillStyle=dim?'#4a4f50':'#626867';c.fill(up);c.fillStyle=dim?'#8f9492':'#d9d8d3';c.fill(lo);
 }
 function paint(){
  const {p,ev,ons,sel,wave}=get();b.setTransform(d,0,0,d,0,0);b.fillStyle='#000';b.fillRect(0,0,w,h);if(!p)return;
  const mid=(TOP+h-FOOT)/2,H=(h-FOOT-TOP)/2-4,sec=z-a;b.font='12px Archivo,sans-serif';b.textBaseline='middle';
  if(wave)body(b,a,z,w,mid,H);else{b.fillStyle='#262a2b';b.fillRect(0,mid-.5,w,1)}
  // 時刻の目盛り
  const step=[.1,.25,.5,1,2,5,10,15,30,60,120].find(s=>s/sec*w>=64)||300;b.fillStyle='#8b908f';b.textAlign='left';
  for(let t=Math.ceil(a/step)*step;t<z;t+=step){const x=X(t);b.fillRect(x,h-14,1,14);const m=Math.floor(t/60+1e-9),s=t-m*60;b.fillText(`${m}:${step<1?s.toFixed(step===.25?2:1).padStart(step===.25?5:4,'0'):String(Math.round(s)).padStart(2,'0')}`,x+4,h-7)}
  // 音が鳴った瞬間：丸い点（低い音は大きめ）。使わない設定の時も、薄く出しておく
  const use=p.edit.show.onset,dots=ons.filter(o=>o.t>=a&&o.t<=z);if(dots.length<w/2.5||use){b.fillStyle=use?INK:'#6f7473';for(const o of dots){b.beginPath();b.arc(X(o.t),h-FOOT+9,(o.low?3.4:2)*(dots.length>w/5?.6:1),0,7);b.fill()}}
  // 拍：細い線、小節の頭：太い線と番号
  const bt=ev.filter(e=>e.type==='beat'&&e.t>=a&&e.t<=z),bars=bt.filter(e=>e.down),gap=n=>n?w/n:1e9,thin=gap(bt.length)>=5;
  if(thin){b.fillStyle='rgba(245,244,240,.42)';for(const e of bt)if(!e.down)b.fillRect(X(e.t)-.5,TOP,1,h-TOP-FOOT)}
  let k=1;const bw=bars.length>1?X(bars[1].t)-X(bars[0].t):1e9,every=bars.length>1?bars[1].bar-bars[0].bar:1;while(bw*k<34)k*=2;
  for(const e of bars){const main=(Math.round((e.bar-1)/every))%k===0;if(!main&&bw<5)continue;const x=X(e.t);b.fillStyle=main?INK:'rgba(245,244,240,.55)';b.fillRect(x-1,main?TOP-6:TOP,2,h-TOP-FOOT+(main?6:0));if(main){b.font='700 13px Archivo,sans-serif';b.textAlign=x<14?'left':'center';b.fillText(e.bar,Math.max(2,x),14)}}
  // 自分の印：三角と名前
  if(p.edit.show.manual)for(const m of p.edit.marks){const x=X(m.t);if(x<-200||x>w+10)continue;const y=TOP,s=m.id===sel?9:7;b.fillStyle='#ffd27a';b.fillRect(x-1,y,2,h-FOOT-y);b.beginPath();b.moveTo(x-s,y-2);b.lineTo(x+s,y-2);b.lineTo(x,y+s+2);b.closePath();b.fill();
   if(m.label){b.font='700 12px Archivo,"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';b.textAlign='left';const W=b.measureText(m.label).width;b.fillStyle='rgba(0,0,0,.8)';b.fillRect(x+3,y+11,W+10,20);b.fillStyle='#ffd27a';b.fillText(m.label,x+8,y+21)}if(m.id===sel){b.strokeStyle=INK;b.lineWidth=1.5;b.beginPath();b.moveTo(x-s-3,y-5);b.lineTo(x+s+3,y-5);b.lineTo(x,y+s+6);b.closePath();b.stroke()}}
  shade(b,X,w,h);
 }
 function shade(c,f,W,H){const {p,dur}=get(),i=p.edit.in,o=p.edit.out??dur;c.fillStyle='rgba(0,0,0,.66)';if(i>0)c.fillRect(0,0,f(i),H);if(o<dur)c.fillRect(f(o),0,W-f(o),H);c.fillStyle=INK;if(i>0)c.fillRect(f(i)-1,0,2,H);if(o<dur)c.fillRect(f(o)-1,0,2,H)}
 function paintOver(){
  const {p}=get();ob.setTransform(d,0,0,d,0,0);ob.fillStyle='#0d0f11';ob.fillRect(0,0,ow,oh);if(!p)return;const L=len(),f=t=>t/L*ow;body(ob,0,L,ow,oh/2,oh/2-3,true);
  if(p.edit.show.manual){ob.fillStyle='#ffd27a';for(const m of p.edit.marks)ob.fillRect(f(m.t)-1,0,2,oh)}shade(ob,f,ow,oh);
  if(z-a<L-.01){ob.fillStyle='rgba(245,244,240,.16)';ob.fillRect(f(a),0,Math.max(3,f(z)-f(a)),oh);ob.strokeStyle=INK;ob.lineWidth=1.5;ob.strokeRect(f(a)+.75,.75,Math.max(3,f(z)-f(a))-1.5,oh-1.5)}
 }
 function draw(){
  if(!w)return;if(dirty){paint();dirty=false}if(odirty){paintOver();odirty=false}const {p,time}=get();
  g.setTransform(1,0,0,1,0,0);g.drawImage(base,0,0);og.setTransform(1,0,0,1,0,0);og.drawImage(obase,0,0);if(!p)return;
  g.setTransform(d,0,0,d,0,0);og.setTransform(d,0,0,d,0,0);g.fillStyle=og.fillStyle=ACC;const x=X(time);if(x>=-1&&x<=w+1){g.fillRect(x-1,0,2,h);g.beginPath();g.moveTo(x-6,h);g.lineTo(x+6,h);g.lineTo(x,h-8);g.closePath();g.fill()}og.fillRect(time/len()*ow-1,0,2,oh);
 }
 // 再生に合わせて、端まで来たら次の画面へめくる
 const follow=()=>{if(moving)return;const {time}=get(),n=z-a;if(n>=len()-.01)return;if(time>a+n*.92||time<a)view(time-n*.08,time-n*.08+n)};
 const show=t=>{const n=z-a;if(t<a||t>z)view(t-n/2,t+n/2);else draw()};

 /* 操作 */
 let moving=false;const pts=new Map;let drag=null;
 const pos=(e,c=canvas)=>{const r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 const markAt=(x,y,r)=>{const {p}=get();if(!p?.edit.show.manual)return null;let m=null,v=r;for(const k of p.edit.marks){const q=Math.abs(X(k.t)-x);if(q<v&&y<TOP+34){v=q;m=k}}return m};
 canvas.addEventListener('pointerdown',e=>{
  if(!get().p||e.button)return;const [x,y]=pos(e);pts.set(e.pointerId,x);canvas.setPointerCapture(e.pointerId);
  if(pts.size===2){const [p,q]=[...pts.values()];drag={pinch:true,p,q,s:T(p),e:T(q)};return}if(pts.size>2)return;
  drag={x,a,z,mark:markAt(x,y,e.pointerType==='mouse'?10:22),moved:false};
 });
 canvas.addEventListener('pointermove',e=>{
  const [x,y]=pos(e);if(!pts.has(e.pointerId)){canvas.style.cursor=markAt(x,y,10)?'ew-resize':'';return}pts.set(e.pointerId,x);if(!drag)return;
  if(drag.pinch){if(pts.size<2)return;const [p,q]=[...pts.values()];if(Math.abs(q-p)<20)return;const n=(drag.e-drag.s)/(q-p)*w;if(n<=0)return;view(drag.s-p/w*n,drag.s-p/w*n+n);return}
  if(!drag.moved&&Math.abs(x-drag.x)<5)return;drag.moved=moving=true;
  if(drag.mark)on.dragMark(drag.mark,Math.max(0,Math.min(len()-.001,T(x))));else{const k=(x-drag.x)/w*(drag.z-drag.a);view(drag.a-k,drag.z-k)}
 });
 const up=e=>{
  if(!pts.delete(e.pointerId))return;const q=drag;if(pts.size&&q?.pinch){drag=null;return}drag=null;moving=false;if(!q||q.pinch)return;
  if(q.mark){if(q.moved)on.dropMark(q.mark);else if(e.type==='pointerup')on.pick(q.mark)}else if(!q.moved&&e.type==='pointerup')on.seek(Math.max(0,Math.min(len(),T(pos(e)[0]))));
 };
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('wheel',e=>{if(!get().p)return;e.preventDefault();const k=e.deltaMode?30:1;if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)){const n=(e.deltaX||e.deltaY)*k/w*(z-a);view(a+n,z+n)}else zoom(Math.exp(Math.max(-120,Math.min(120,e.deltaY*k))*.0022),pos(e)[0])},{passive:false});
 let hold=false;const jump=e=>{const L=len(),t=pos(e,over)[0]/ow*L,n=z-a;if(n>=L-.01)on.seek(Math.max(0,Math.min(L,t)));else view(t-n/2,t+n/2)};
 over.addEventListener('pointerdown',e=>{if(!get().p||e.button)return;hold=moving=true;over.setPointerCapture(e.pointerId);jump(e)});over.addEventListener('pointermove',e=>{if(hold)jump(e)});for(const t of ['pointerup','pointercancel'])over.addEventListener(t,()=>{hold=moving=false});
 new ResizeObserver(resize).observe(canvas);document.fonts?.ready.then(()=>{dirty=true;draw()});
 return {draw,redraw(){dirty=odirty=true;draw()},all(){view(0,len())},zoom,follow,show,view,get range(){return [a,z]}};
}
