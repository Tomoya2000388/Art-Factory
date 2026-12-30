// 波形の表示と操作。上＝拡大した波形、下の細い帯＝曲全体。
//   どこでも、押す・ドラッグ＝再生位置を動かす ／ ホイール・2本指＝拡大縮小 ／ Shift＋ホイール・横スクロール・中ボタンのドラッグ＝ずらす
//   印の三角をドラッグ＝印を動かす ／ くり返しの帯の端・まん中をドラッグ＝くり返す範囲を変える
import {BLOCK,RATE,LIFT} from './dsp.js?v=2';
const SEC=BLOCK/RATE,TOP=30,FOOT=36,MIN=1.5,INK='#f5f4f0',ACC='#00dcef';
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
 function body(c,s,e,W,y,H){ // 薄い灰＝音全体、白＝低音
  const {wave}=get();if(!wave)return;const n=wave.hi.length,col=x=>[Math.max(0,Math.floor((s+(e-s)*x/W)/SEC)),Math.min(n,Math.max(Math.floor((s+(e-s)*x/W)/SEC)+1,Math.floor((s+(e-s)*(x+1/d)/W)/SEC)))];
  const up=new Path2D,lo=new Path2D;for(let x=0;x<W;x+=1/d){const [i,j]=col(x);let p=0,m=0,q=0;for(let k=i;k<j;k++){if(wave.hi[k]>p)p=wave.hi[k];if(-wave.lo[k]>m)m=-wave.lo[k];if(wave.bass[k]>q)q=wave.bass[k]}const G=wave.gain;p=Math.min(1,p*G);m=Math.min(1,m*G);q=Math.min(1,q*G);up.rect(x,y-p*H,1/d,Math.max(1/d,(p+m)*H));lo.rect(x,y-q*H,1/d,q*2*H)}
  c.fillStyle='#626867';c.fill(up);c.fillStyle='#d9d8d3';c.fill(lo);
 }
 function paint(){
  const {p,ev,ons,sel,wave}=get();b.setTransform(d,0,0,d,0,0);b.fillStyle='#000';b.fillRect(0,0,w,h);if(!p)return;
  const mid=(TOP+h-FOOT)/2,H=(h-FOOT-TOP)/2-4,sec=z-a;b.font='12px Archivo,sans-serif';b.textBaseline='middle';
  if(wave)body(b,a,z,w,mid,H);else{b.fillStyle='#262a2b';b.fillRect(0,mid-.5,w,1)}
  // 時刻の目盛り
  const step=[.1,.25,.5,1,2,5,10,15,30,60,120].find(s=>s/sec*w>=64)||300;b.fillStyle='#8b908f';b.textAlign='left';
  for(let t=Math.ceil(a/step)*step;t<z;t+=step){const x=X(t);b.fillRect(x,h-14,1,14);const m=Math.floor(t/60+1e-9),s=t-m*60;b.fillText(`${m}:${step<1?s.toFixed(step===.25?2:1).padStart(step===.25?5:4,'0'):String(Math.round(s)).padStart(2,'0')}`,x+4,h-7)}
  // 音が鳴った瞬間：ドン＝大きな丸、パン＝四角、チッ＝短い縦線、その他＝小さな点。使わない設定の時も、薄く出しておく
  const use=p.edit.show.onset,dots=ons.filter(o=>o.t>=a&&o.t<=z);if(dots.length<w/2.5||use){b.fillStyle=b.strokeStyle=use?INK:'#7d8281';const q=dots.length>w/5?.7:1,y=h-FOOT+10;for(const o of dots)sign(b,X(o.t),y,o.k,q)}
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
 function sign(c,x,y,k,q){c.beginPath();if(k&2)c.rect(x-3.4*q,y-3.4*q,6.8*q,6.8*q);else if(k&1)c.arc(x,y,3.8*q,0,7);else if(k&4)c.rect(x-.8,y-4.5*q,1.6,9*q);else c.arc(x,y,1.5,0,7);c.fill()}
 function shade(c,f,W,H){const {p,dur}=get(),i=p.edit.in,o=p.edit.out??dur;c.fillStyle='rgba(0,0,0,.66)';if(i>0)c.fillRect(0,0,f(i),H);if(o<dur)c.fillRect(f(o),0,W-f(o),H);c.fillStyle=INK;if(i>0)c.fillRect(f(i)-1,0,2,H);if(o<dur)c.fillRect(f(o)-1,0,2,H)}
 // 盛り上がり：高いほど、背が高く明るい
 function rise(L){
  const {wave}=get(),v=wave?.lift;if(!v)return;const n=v.length,at=x=>{const f=Math.max(0,Math.min(n-1,x/ow*L*LIFT-.5)),i=Math.floor(f);return v[i]+((v[i+1]??v[i])-v[i])*(f-i)},H=oh-6;
  for(let x=0;x<ow;x+=1/d){const q=at(x),y=Math.max(1,q*H),c=[38,60,72].map((a,i)=>Math.round(a+([255,214,130][i]-a)*q**1.4));ob.fillStyle=`rgb(${c})`;ob.fillRect(x,oh-y,1/d+.3,y)}
  ob.strokeStyle=INK;ob.lineWidth=1.5;ob.beginPath();for(let x=0;x<=ow;x+=2)ob.lineTo(x,oh-Math.max(1,at(x)*H));ob.stroke();
  ob.font='12px Archivo,"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';ob.textBaseline='top';const t='盛り上がり',W=ob.measureText(t).width;ob.fillStyle='rgba(0,0,0,.72)';ob.fillRect(4,3,W+12,19);ob.fillStyle=INK;ob.fillText(t,10,6);
 }
 function paintOver(){
  const {p}=get();ob.setTransform(d,0,0,d,0,0);ob.fillStyle='#0d0f11';ob.fillRect(0,0,ow,oh);if(!p)return;const L=len(),f=t=>t/L*ow;rise(L);
  if(p.edit.show.manual){ob.fillStyle='#ffd27a';for(const m of p.edit.marks)ob.fillRect(f(m.t)-1,0,2,oh)}shade(ob,f,ow,oh);
  if(z-a<L-.01){ob.fillStyle='rgba(245,244,240,.16)';ob.fillRect(f(a),0,Math.max(3,f(z)-f(a)),oh);ob.strokeStyle=INK;ob.lineWidth=1.5;ob.strokeRect(f(a)+.75,.75,Math.max(3,f(z)-f(a))-1.5,oh-1.5)}
 }
 function draw(){
  if(!w)return;if(dirty){paint();dirty=false}if(odirty){paintOver();odirty=false}const {p,time}=get();
  g.setTransform(1,0,0,1,0,0);g.drawImage(base,0,0);og.setTransform(1,0,0,1,0,0);og.drawImage(obase,0,0);if(!p)return;
  g.setTransform(d,0,0,d,0,0);og.setTransform(d,0,0,d,0,0);g.fillStyle=og.fillStyle=ACC;const l=get().loop;if(l){const p=X(l.a),q=X(l.b);g.fillStyle='rgba(0,220,239,.1)';g.fillRect(p,TOP,q-p,h-TOP);g.fillStyle='rgba(0,220,239,.34)';g.fillRect(p,0,q-p,TOP-6);g.fillStyle=ACC;for(const x of [p,q]){g.fillRect(x-1,0,2,h);g.fillRect(x===p?x:x-7,0,7,TOP-6)}og.fillRect(l.a/len()*ow,0,(l.b-l.a)/len()*ow,3)}const x=X(time);if(x>=-1&&x<=w+1){g.fillRect(x-1,0,2,h);g.beginPath();g.moveTo(x-6,h);g.lineTo(x+6,h);g.lineTo(x,h-8);g.closePath();g.fill()}og.fillRect(time/len()*ow-1,0,2,oh);
 }
 // 再生に合わせて、端まで来たら次の画面へめくる
 const follow=()=>{if(moving)return;const {time}=get(),n=z-a;if(n>=len()-.01)return;if(time>a+n*.92||time<a)view(time-n*.08,time-n*.08+n)};
 const show=t=>{const n=z-a;if(t<a||t>z)view(t-n/2,t+n/2);else draw()};

 /* 操作 */
 let moving=false;const pts=new Map;let drag=null;
 const pos=(e,c=canvas)=>{const r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
 const markAt=(x,y,r)=>{const {p}=get();if(!p?.edit.show.manual)return null;let m=null,v=r;for(const k of p.edit.marks){const q=Math.abs(X(k.t)-x);if(q<v&&y<TOP+34){v=q;m=k}}return m};
 // くり返しの帯：左端・右端・まん中のどこを持ったか
 const bandAt=(x,y,r)=>{const l=get().loop;if(!l||y>TOP)return null;const p=X(l.a),q=X(l.b);return Math.abs(x-p)<r&&Math.abs(x-p)<=Math.abs(x-q)?'a':Math.abs(x-q)<r?'b':x>p&&x<q?'all':null};
 // 端まで引っぱったら、その先を出す
 const edge=x=>{const n=z-a;if(n<len()-.01){const k=x<24?-1:x>w-24?1:0;if(k)view(a+k*n*.03,z+k*n*.03)}};
 const limit=t=>Math.max(0,Math.min(len(),t));
 canvas.addEventListener('pointerdown',e=>{
  if(!get().p||e.button>1)return;const [x,y]=pos(e),r=e.pointerType==='mouse'?10:22;e.button&&e.preventDefault();pts.set(e.pointerId,x);canvas.setPointerCapture(e.pointerId);
  if(pts.size===2){if(drag?.scrub)on.scrubEnd();const [p,q]=[...pts.values()];drag={pinch:true,s:T(p),e:T(q)};return}if(pts.size>2)return;moving=true;
  if(e.button===1){drag={pan:true,x,a,z};return}
  const mark=markAt(x,y,r),band=mark?null:bandAt(x,y,r+2);drag=mark?{x,mark}:band?{band,t:T(x),l:{...get().loop}}:{scrub:true};if(drag.scrub)on.scrubStart(limit(T(x)));
 });
 canvas.addEventListener('pointermove',e=>{
  const [x,y]=pos(e);if(!pts.has(e.pointerId)){const m=markAt(x,y,10),k=!m&&bandAt(x,y,12);canvas.style.cursor=m||k==='a'||k==='b'?'ew-resize':k?'grab':'';return}pts.set(e.pointerId,x);if(!drag)return;
  if(drag.pinch){if(pts.size<2)return;const [p,q]=[...pts.values()];if(Math.abs(q-p)<20)return;const n=(drag.e-drag.s)/(q-p)*w;if(n<=0)return;view(drag.s-p/w*n,drag.s-p/w*n+n);return}
  if(drag.pan){const k=(x-drag.x)/w*(drag.z-drag.a);view(drag.a-k,drag.z-k);return}
  if(drag.mark){if(!drag.moved&&Math.abs(x-drag.x)<5)return;drag.moved=true;on.dragMark(drag.mark,Math.min(len()-.001,limit(T(x))));return}
  edge(x);if(drag.band)on.dragLoop(drag.band,drag.l,T(x)-drag.t);else if(drag.scrub)on.scrub(limit(T(x)));
 });
 const up=e=>{
  if(!pts.delete(e.pointerId))return;const q=drag;drag=null;if(!pts.size)moving=false;if(!q)return;
  if(q.scrub)on.scrubEnd();else if(q.band)on.dropLoop();else if(q.mark){if(q.moved)on.dropMark(q.mark);else if(e.type==='pointerup')on.pick(q.mark)}
 };
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('wheel',e=>{if(!get().p)return;e.preventDefault();const k=e.deltaMode?30:1;if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)){const n=(e.deltaX||e.deltaY)*k/w*(z-a);view(a+n,z+n)}else zoom(Math.exp(Math.max(-120,Math.min(120,e.deltaY*k))*.0022),pos(e)[0])},{passive:false});
 let hold=false;const jump=(e,first)=>{const t=limit(pos(e,over)[0]/ow*len()),n=z-a;if(n<len()-.01)view(t-n/2,t+n/2);first?on.scrubStart(t):on.scrub(t)};
 over.addEventListener('pointerdown',e=>{if(!get().p||e.button||hold)return;hold=moving=true;over.setPointerCapture(e.pointerId);jump(e,true)});over.addEventListener('pointermove',e=>{if(hold)jump(e)});for(const t of ['pointerup','pointercancel'])over.addEventListener(t,()=>{if(!hold)return;hold=moving=false;on.scrubEnd()});
 new ResizeObserver(resize).observe(canvas);document.fonts?.ready.then(()=>{dirty=true;draw()});
 return {draw,redraw(){dirty=odirty=true;draw()},all(){view(0,len())},zoom,follow,show,view,get range(){return [a,z]}};
}
