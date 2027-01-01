// 1つの作品を1つの箱の中で動かす。ギャラリーの大きな絵・見本の小さな絵・作品の画面・書き出しは、すべてこれを使う。
import {folder} from '../catalog.js?v=8';
import * as base from './base.js?v=8';
import {tex} from './tex.js?v=8';
import {ready} from '../ready.js?v=8';
const {clamp,rgb,blend,css,random,PALETTES}=base;
let three;const loaded=new Map;
export function load(id,dim){if(!loaded.has(id))loaded.set(id,(async()=>{const m=await import(`../works/${folder(id)}/work.js?v=${ready[id]||Date.now()}`),K={...base};if(dim==='3D'){three||=import('./space.js?v=8');Object.assign(K,await three)}return prepare(m.default(K))})());return loaded.get(id)}
// 作品の定義の足りない所を補う
export function prepare(W){W.colors||=PALETTES[0].slice(1);W.glow??=.6;W.speed??=1;W.still??=6;W.presets||=[];W.learn||={};for(const p of W.params){p.type||='range';p.step??=1}return W}
export const defaults=W=>({p:Object.fromEntries(W.params.filter(p=>p.type!=='action').map(p=>[p.k,structuredClone(p.v)])),colors:[...W.colors],glow:W.glow,speed:W.speed,seed:1});
// 値を範囲と刻みに収める。URLや保存データなど、外から来た値も必ずここを通す
export function tidy(W,s){const d=defaults(W),o={...d,...s,p:{}};
 for(const p of W.params){if(p.type==='action')continue;let v=s?.p?.[p.k];if(p.type==='range'){v=Number(v);if(v===null||!Number.isFinite(v)||s?.p?.[p.k]==null)v=p.v;const n=Math.round((v-p.min)/p.step)*p.step+p.min;v=clamp(Number(n.toFixed(6)),p.min,p.max)}
  else if(p.type==='pick'){if(!p.opts.some(x=>x[0]===v))v=p.v}else if(p.type==='toggle')v=typeof v==='boolean'?v:p.v;else if(p.type==='data')v=p.clean?p.clean(v)??structuredClone(p.v):structuredClone(p.v);o.p[p.k]=v}
 o.colors=Array.isArray(s?.colors)&&s.colors.length===W.colors.length&&s.colors.every(c=>/^#[0-9a-f]{6}$/i.test(c))?[...s.colors]:d.colors;
 for(const [k,a,b] of[['glow',0,1.5],['speed',0,3],['seed',1,999999]]){const v=Number(o[k]);o[k]=Number.isFinite(v)?clamp(v,a,b):d[k]}o.seed=Math.round(o.seed);
 W.fix?.(o.p);return o}
const make=()=>document.createElement('canvas');
export function stage(box,W,{state,small=false,interactive=!small,onset,onfirst,max=2.6e6}={}){
 const art=make(),guide=make(),names=document.createElement('div'),g=art.getContext('2d'),gg=guide.getContext('2d');art.className='art';guide.className='guide';names.className='names';box.append(art);if(!small)box.append(guide,names);
 let S=tidy(W,state),ramp=[],q=1,dead=false,held=null,handleShow=0,pxr=1;const buf=[0,1,2].map(()=>{const c=make();return[c,c.getContext('2d')]});
 const a={p:S.p,e:{},t:0,w:1,h:1,u:1,l:.0025,px:[1,1],small,guide:false,seed:S.seed,
  // 色。k(i)＝i番目の色、c(t)＝全部の色をなめらかにつないだ0〜1の位置の色。どちらも [r,g,b]
  k:i=>ramp[base.mod(i,ramp.length)],c:t=>{const x=base.fract(t)*ramp.length,i=Math.floor(x);return blend(ramp[i%ramp.length],ramp[(i+1)%ramp.length],x-i)},
  line:t=>{const x=clamp(t)*(ramp.length-1),i=Math.min(ramp.length-2,Math.floor(x));return blend(ramp[i],ramp[i+1],x-i)}, // 端がつながらない並び（最初の色→最後の色）
  css,random:name=>random(S.seed+':'+name),
  // 作品の中の操作で値を変える。done=true で、元に戻すの1回分になる
  set(k,v,done=false){a.p[k]=v;S=tidy(W,{...S,p:a.p});a.p=S.p;onset?.(k,done)},
  text(c,s,x,y,size,color='#fff',align='center',weight=500){c.save();const m=c.getTransform(),z=m.a;c.setTransform(1,0,0,1,x*z+m.e,y*z+m.f);c.font=`${weight} ${size*z}px Archivo,"Hiragino Sans","Noto Sans JP",sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,0,0);c.restore()}};
 const colors=()=>{ramp=S.colors.map(rgb)};
 const jump=()=>{for(const p of W.params)if(p.type==='range')a.e[p.k]=a.p[p.k]};colors();jump();
 const I=W.create(a);
 function size(w,h,r){ // 中心が(0,0)、短い辺の半分が1。右がxの正、下がyの正
  a.u=Math.min(w,h)/2;a.w=w/2/a.u;a.h=h/2/a.u;pxr=r;const W2=Math.max(2,Math.round(w*r)),H2=Math.max(2,Math.round(h*r));if(art.width!==W2||art.height!==H2){art.width=W2;art.height=H2}a.px=[W2,H2];a.l=Math.max(1/420,.75/(a.u*r));
  buf.forEach(([c],i)=>{const k=4<<i;c.width=Math.max(2,Math.ceil(W2/k));c.height=Math.max(2,Math.ceil(H2/k))});I.resize?.()}
 let cw=0,ch=0;
 function fit(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;cw=w;ch=h;const r=Math.min(devicePixelRatio||1,2,Math.sqrt(max/(w*h)))*q;size(w,h,r);const d=Math.min(devicePixelRatio||1,2);guide.width=Math.round(w*d);guide.height=Math.round(h*d);draw()}
 const ro=new ResizeObserver(fit);
 function step(dt){const k=1-Math.exp(-dt*7);for(const p of W.params)if(p.type==='range'){const v=a.p[p.k],e=a.e[p.k],n=e+(v-e)*k;a.e[p.k]=Math.abs(v-n)<(p.max-p.min)*1e-4?v:n}const d=dt*S.speed;a.t+=d;a.real=dt;I.step?.(d,a.t)}
 function draw(){
  const [w,h]=a.px,s=a.u*w/(a.w*2*a.u);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);g.setTransform(s,0,0,s,w/2,h/2);g.lineCap=g.lineJoin='round';g.lineWidth=a.l;g.save();I.draw(g,a.t);g.restore();
  if(S.glow>.01){ // 光のにじみ：小さく縮めた絵を重ね、引きのばして足す
   g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;let from=art;for(const [c,x] of buf){x.globalCompositeOperation='copy';x.imageSmoothingQuality='medium';x.drawImage(from,0,0,c.width,c.height);from=c}
   for(let i=1;i>=0;i--){const [c,x]=buf[i];x.globalCompositeOperation='lighter';x.globalAlpha=.8;x.drawImage(buf[i+1][0],0,0,c.width,c.height);x.globalAlpha=1}
   g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,S.glow*.62);g.imageSmoothingQuality='high';g.drawImage(buf[0][0],0,0,w,h);if(S.glow>1){g.globalAlpha=S.glow-1;g.drawImage(buf[1][0],0,0,w,h)}g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 }
 // 補助線と、つまめる点。作品の絵とは別の層なので、保存した画像や動画には写らない
 const tags=new Map;let used;
 const label=(key,x,y,src,{color='#fff',size=1}={})=>{let e=tags.get(key);if(!e){e=document.createElement('span');names.append(e);tags.set(key,e)}used.add(key);tex(e,src);const u=cw/(a.w*2),X=clamp(cw/2+x*u,22,cw-22),Y=clamp(ch/2+y*u,14,ch-14),t=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-50%) scale(${size})`;if(e._t!==t)e.style.transform=e._t=t;if(e._c!==color)e.style.color=e._c=color;e.hidden=false};
 const handles=()=>interactive&&I.handles?I.handles():[];
 function overlay(dt=0){if(small||!cw)return;handleShow=Math.max(0,handleShow-dt);const u=cw/(a.w*2),d=guide.width/cw;gg.setTransform(1,0,0,1,0,0);gg.clearRect(0,0,guide.width,guide.height);gg.setTransform(u*d,0,0,u*d,guide.width/2,guide.height/2);gg.lineCap=gg.lineJoin='round';gg.lineWidth=1.4/u;a.g=1/u;used=new Set;
  if(a.guide)I.guide?.(gg,label);for(const [k,e] of tags)if(!used.has(k))e.hidden=true;
  const on=a.guide?1:clamp(handleShow);if(on>0)for(const p of handles()){const r=(held?.id===p.id?15:10)/u;gg.globalAlpha=on;gg.strokeStyle='#fff';gg.lineWidth=1.5/u;gg.fillStyle='rgba(0,0,0,.35)';gg.beginPath();gg.arc(p.x,p.y,r,0,7);gg.fill();gg.stroke();gg.fillStyle='#fff';gg.beginPath();gg.arc(p.x,p.y,2.5/u,0,7);gg.fill();gg.globalAlpha=1}}
 // 指とマウス
 const pos=e=>{const r=art.getBoundingClientRect(),u=r.width/(a.w*2);return[(e.clientX-r.left-r.width/2)/u,(e.clientY-r.top-r.height/2)/u]};
 let first=true;const active=new Set;
 if(interactive){handleShow=4;
  art.addEventListener('pointerdown',e=>{if(e.button)return;const [x,y]=pos(e),u=cw/(a.w*2),reach=(e.pointerType==='mouse'?20:34)/u;try{art.setPointerCapture(e.pointerId)}catch{}active.add(e.pointerId);if(first){first=false;onfirst?.()}
   let best=null,d=reach;for(const p of handles()){const k=Math.hypot(p.x-x,p.y-y);if(k<d){d=k;best=p}}if(best){held={...best,pointer:e.pointerId,dx:best.x-x,dy:best.y-y};handleShow=3}else I.down?.(x,y,e.pointerId)});
  art.addEventListener('pointermove',e=>{const [x,y]=pos(e);if(e.pointerType==='mouse'&&I.handles)handleShow=Math.max(handleShow,1.6);if(held?.pointer===e.pointerId){handleShow=3;handles().find(p=>p.id===held.id)?.move(x+held.dx,y+held.dy);return}
   if(active.has(e.pointerId)){for(const c of e.getCoalescedEvents?.()||[e]){const [X,Y]=pos(c);I.move?.(X,Y,e.pointerId)}}else I.hover?.(x,y)});
  const up=e=>{if(!active.delete(e.pointerId))return;if(held?.pointer===e.pointerId)held=null;else I.up?.(...pos(e),e.pointerId);onset?.('',true)};art.addEventListener('pointerup',up);art.addEventListener('pointercancel',up);
  if(I.wheel)art.addEventListener('wheel',e=>{e.preventDefault();I.wheel(e.deltaY)},{passive:false});
 }
 let raf=0,last=0,run=false,avg=16,count=0;
 function loop(now){raf=requestAnimationFrame(loop);const ms=now-last;last=now;if(ms<=0)return;const dt=Math.min(ms/1000,.05);step(o.paused?0:dt);draw();overlay(dt);o.ontick?.(dt);
  if(!small&&ms<200){avg=avg*.95+ms*.05;if(++count>70&&avg>25&&q>.5){q*=.82;count=0;avg=16;fit()}}} // 重い端末では、描く細かさを下げる
 const o={a,W,I,art,paused:false,get state(){return structuredClone({...S,p:a.p})},
  put(s,now=false){S=tidy(W,s);a.p=S.p;a.seed=S.seed;colors();if(now)jump();I.changed?.()},
  start(){if(run||dead)return;run=true;last=performance.now();raf=requestAnimationFrame(loop)},stop(){run=false;cancelAnimationFrame(raf)},
  step,draw,overlay,fit,size,handles,
  to(t){for(let i=0,n=Math.round(t*30);i<n;i++)step(1/30)},
  // 大きさを変えて f を行い、終わったら元の大きさへ戻す（画像・動画の書き出し）
  async as(w,h,f){const r=run;o.stop();ro.disconnect();size(w,h,1);try{return await f(art)}finally{ro.observe(box);fit();if(r)o.start()}},
  destroy(){dead=true;o.stop();ro.disconnect();I.dispose?.();art.remove();guide.remove();names.remove();art.width=1}};
 fit();ro.observe(box);return o;
}
// 止まった1枚を小さく描く（見本の絵）
export function still(W,state,w=320,h=180){const box=document.createElement('div');Object.assign(box.style,{position:'fixed',left:'-9999px',width:w+'px',height:h+'px'});document.body.append(box);const s=stage(box,W,{state,small:true});s.size(w,h,1);s.to(W.still);s.draw();const c=make();c.width=w;c.height=h;const x=c.getContext('2d');x.fillRect(0,0,w,h);x.drawImage(s.art,0,0,w,h);s.destroy();box.remove();return c}
