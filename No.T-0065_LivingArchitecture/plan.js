// 建物の上の道を計算する。窓・ひさし・柱・屋根を行き先として、1人ずつ「いつ・どこで・何をするか」を並べる
import {TAU,clamp,lerp,smooth} from '../No.0000_Home/studio/architecture/kit.js?v=20261231-14';
const PI=Math.PI;
// W = {H:身長, wins, cols, wall, topY(x), roofY(x), rnd, dur, sync, beat, speed, jump}
export function world(W){
 const {H,wall,rnd}=W;W.zIn=-H*.3;W.zOut=H*.17;W.zCol=H*.42;W.zClimb=H*.5;W.busy=new Map;
 W.feetIn=w=>Math.min(w.y0+.01,w.y0+w.h*.94-H);
 W.at={
  in:(w,u=0)=>[w.cx+u*Math.max(0,w.w/2-H*.2),W.feetIn(w),W.zIn],low:(w,u=0)=>[w.cx+u*Math.max(0,w.w/2-H*.2),w.y0-H*1.12,W.zIn],side:(w,d)=>[w.cx+d*(w.w/2+H*.42),W.feetIn(w),W.zIn],sill:(w,u=0)=>[w.cx+u*Math.max(0,w.w/2-H*.12),w.y0,W.zOut],ground:x=>[x,wall.y0+.01,W.zOut],roof:x=>[x,W.roofY(x),W.zOut]};
 const free=(w,a,b)=>!(W.busy.get(w.id)||[]).some(q=>q[0]<b&&q[1]>a);W.free=free;W.book=(w,a,b)=>{if(!W.busy.has(w.id))W.busy.set(w.id,[]);W.busy.get(w.id).push([a,b])};
 W.pick=(t,len,score=()=>rnd())=>{let best=null,bs=-1e9;for(const w of W.wins){if(!free(w,t-.2,t+len))continue;const v=score(w);if(v>bs){bs=v;best=w}}return best};
 return W;
}
export class Plan{
 constructor(W,start=0){this.W=W;this.S=[];this.t=start;this.t0=start;this.pos=null}
 d(v){const W=this.W;v/=W.speed;v*=1+(1-W.sync)*(W.rnd()-.5)*.5;return W.beat?Math.max(1,Math.round(v/W.beat))*W.beat:v}
 step(act,dur,to,o={}){const from=o.from||this.pos||to,s={act,a:this.t,b:this.t+dur,from,to,arc:0,yaw:0,...o};this.S.push(s);this.t+=dur;this.pos=to;if(o.win)this.W.book(o.win,s.a,s.b);return this}
 go(act,to,v,o={}){const f=o.from||this.pos,d=Math.hypot(to[0]-f[0],to[1]-f[1]);return this.step(act,Math.max(.12,d/(v*this.W.H*this.W.speed)),to,{yaw:Math.abs(to[0]-f[0])>.01?(to[0]>f[0]?PI/2:-PI/2):0,...o})}
 // 窓の中に現れる・隠れる
 enter(w,how=this.W.rnd()<.5?'side':'low',u=0){const A=this.W.at;if(how==='low')this.step('peek',this.d(.38),A.in(w,u),{from:A.low(w,u),win:w,ease:1});else{const d=this.W.rnd()<.5?1:-1;this.go('walk',A.in(w,u),1.1,{from:A.side(w,d),win:w})}return this}
 leave(w,how='low'){const A=this.W.at,u=(this.pos[0]-w.cx)/Math.max(.01,w.w/2-this.W.H*.2)||0;if(how==='low')this.step('peek',this.d(.3),A.low(w,clamp(u,-1,1)),{win:w,ease:1});else this.go('walk',A.side(w,this.W.rnd()<.5?1:-1),1.2,{win:w});return this}
 act(name,dur,w,o={}){return this.step(name,this.d(dur),this.pos,{win:w,...o})}
 hide(dur){return this.step('hide',dur,this.pos||[0,-99,-9],{gone:true})}
 out(w){return this.step('vault',this.d(.5),this.W.at.sill(w),{win:w,arc:this.W.H*.16,yaw:0,cross:1})}
 in(w){return this.step('vault',this.d(.5),this.W.at.in(w),{win:w,arc:this.W.H*.16,yaw:PI,cross:1})}
 jump(to,o={}){const f=this.pos,dx=to[0]-f[0],dy=to[1]-f[1],H=this.W.H,d=Math.hypot(dx,dy);return this.step(o.act||'jump',this.d(.55+.075*Math.sqrt(d/H)*2),to,{arc:Math.max(H*.28,Math.min(H*1.1,Math.abs(dx)*.16+Math.max(0,-dy)*.05))*this.W.jump,yaw:Math.abs(dx)<H*.3?0:dx>0?PI/2:-PI/2,leap:1,...o})}
 // 柱まで歩いて、よじ登る
 climb(x,y,o={}){const W=this.W;this.step('climb',Math.max(.2,Math.abs(y-this.pos[1])/(W.H*1.05*W.speed)),[x,y,W.zClimb],{from:[x,this.pos[1],W.zClimb],yaw:PI,...o});return this}
 mount(x){return this.step('vault',this.d(.3),[x,this.pos[1]+this.W.H*.05,this.W.zClimb],{yaw:PI,arc:this.W.H*.05})}
 // 長さ T ちょうどにそろえて、ループさせる
 fit(T,rate=1){const k=T/Math.max(.01,this.t-this.t0);for(const s of this.S){s.a=(s.a-this.t0)*k;s.b=(s.b-this.t0)*k}this.T=T;return this}
}
const near=(W,w,t,len,o={})=>W.pick(t,len,q=>{const dx=q.cx-w.cx,dy=q.cy-w.cy,d=Math.hypot(dx,dy*(o.v??1.5));if(q===w||d<W.H*.6||d>W.reach)return -1e9;return -Math.abs(d-W.reach*.45)*(o.k??1)+W.rnd()*W.reach*.7+(o.dir||0)*dx});
const until=(p,T,f)=>{let g=0;while(p.t-p.t0<T-.4&&g++<80)f(g)};
export const SCENES={
 peek(W,i,n){const T=W.dur,p=new Plan(W);p.hide((1-W.sync)*W.rnd()*T/3+.02);until(p,T*.96,()=>{const w=W.pick(p.t,2.6);if(!w)return p.hide(.5);const low=W.rnd()<.75;p.enter(w,low?'low':'side',(W.rnd()-.5)*1.2);p.act('peek',.9+W.rnd(),w);if(W.rnd()<.4)p.act(W.rnd()<.6?'wave':'cheer',1.1,w);p.leave(w,low?'low':'side');p.hide(p.d(.25+.6*W.rnd()))});return p.fit(T)},
 hop(W,i,n){const T=W.dur,p=new Plan(W);p.hide((1-W.sync)*W.rnd()*T*.25+.02);until(p,T*.92,()=>{let w=W.pick(p.t,3);if(!w)return p.hide(.4);p.enter(w,'side').act('idle',.35,w).out(w);for(let k=0,m=2+Math.floor(W.rnd()*4);k<m;k++){const q=near(W,w,p.t,2);if(!q)break;if(W.rnd()<.3)p.act(W.rnd()<.5?'cheer':'idle',.6,w);p.jump(W.at.sill(q),{win:q,win2:w});w=q}p.in(w);if(W.rnd()<.5)p.act('wave',.9,w,{yaw:0});p.leave(w,'side').hide(p.d(.3))});return p.fit(T)},
 climb(W,i,n){const T=W.dur,p=new Plan(W),{wall,H}=W,C=W.cols.length?W.cols:[wall.x0+wall.w*.25,wall.x0+wall.w*.75];const c=C[i%C.length],d=c>wall.cx?1:-1,edge=d>0?wall.x1+H:wall.x0-H;p.hide((1-W.sync)*T*.3*W.rnd()+T*.16*Math.floor(i/C.length)+.02);p.pos=W.at.ground(edge);p.go('walk',W.at.ground(c),1.3).mount(c);const top=W.topY(c)-H*1.05,rows=[...new Set(W.wins.map(w=>Math.round(w.y0*10)/10))].filter(y=>y>wall.y0+H*.4&&y<top).sort((a,b)=>a-b),stop=rows[Math.floor(W.rnd()*rows.length)]??top;
  p.climb(c,Math.min(top,stop+H*.05));p.act('climb',.5,null,{yaw:PI,still:1});const w=W.pick(p.t,3,q=>-Math.hypot(q.cx-c,(q.y0-p.pos[1])*2));if(w){p.jump(W.at.sill(w),{win:w});p.act('cheer',.9,w,{yaw:0});const q=near(W,w,p.t,2);if(q&&W.rnd()<.7)p.jump(W.at.sill(q),{win:q,win2:w}).act('idle',.4,q).in(q).act('wave',1,q,{yaw:0}).leave(q);else p.in(w).act('wave',1,w,{yaw:0}).leave(w)}p.hide(.2);if(p.t<T*.8)p.hide(T*.95-p.t);return p.fit(T)},
 roof(W,i,n){const T=W.dur,p=new Plan(W),{wall,H}=W,m=H*.8,turns=Math.max(1,Math.round(T*W.speed*H*1.25/(wall.w+m*2)));p.roof={off:i/n*(W.sync>.5?1:1)+(1-W.sync)*.02*W.rnd(),turns,x0:wall.x0-m,x1:wall.x1+m,act:W.walkAct||'walk'};p.T=T;return p},
 chase(W,i,n){const T=W.dur,{wall,H}=W;if(!W.route){const p=new Plan(W),R=rowsOf(W);p.pos=[wall.x0-H*1.2,R[0].y,W.zOut];R.forEach((r,j)=>{const d=j%2?-1:1,a=d>0?wall.x0:wall.x1,b=d>0?wall.x1:wall.x0;p.pos=[r.near(a)-d*H*1.2,r.y,W.zOut];if(j)p.step('hide',.25,p.pos,{gone:true});p.go('run',[r.near(b)+d*H*1.2,r.y,W.zOut],3.2,{yaw:d*PI/2})});p.step('hide',.3,p.pos,{gone:true});W.route=p.fit(T)}const q=Object.create(W.route);q.shift=i*Math.min(.45,H*1.15/3.2/H)*(T/(W.route.t-W.route.t0||T))*W.gap;return q},
 ledge(W,i,n){const T=W.dur,{wall,H}=W,R=rowsOf(W),r=R[i%R.length],d=(i+(i/R.length|0))%2?-1:1,p=new Plan(W),a=r.near(d>0?wall.x0:wall.x1),b=r.near(d>0?wall.x1:wall.x0),v=1.5,L=Math.abs(b-a)+H*2;p.pos=[a-d*H,r.y,W.zOut];const seg=Math.max(2,Math.round(L/(H*7)));p.hide(T*.3*W.rnd()*(1-W.sync)+.01);for(let k=1;k<=seg;k++){const x=lerp(a-d*H,b+d*H,k/seg);p.go(W.walkAct||'walk',[x,r.y,W.zOut],v,{yaw:d*PI/2});if(k<seg)p.act(W.rnd()<.6?'sit':'idle',1.2,null,{yaw:W.rnd()<.7?0:d*PI/2})}p.hide(.2);return p.fit(T)},
 cats(W,i,n){if(i%3!==2)return SCENES.ledge(W,i,n);return SCENES.hop(W,i,n)},
 dance(W,i,n){const T=W.dur,p=new Plan(W),w=W.wins[W.order[i%W.order.length]];if(!w)return p.hide(1).fit(T);p.pos=W.at.in(w);const k=Math.max(2,Math.round(T/4));for(let j=0;j<k;j++)p.step(['dance','cheer','dance','wave'][(j+(W.sync>.5?0:i))%4],T/k,p.pos,{win:w});return p.fit(T)},
 clean(W,i,n){const T=W.dur,{H,wall}=W,p=new Plan(W),xs=[...W.wins].sort((a,b)=>a.cx-b.cx),w0=xs[Math.floor((i+.5)/n*xs.length)],col=W.wins.filter(w=>Math.abs(w.cx-w0.cx)<w0.w*.6).sort((a,b)=>b.cy-a.cy),x=w0.cx,top=W.topY(x)+H*.4;p.rope=x;p.pos=[x,top,W.zOut*1.4];for(const w of col){const y=Math.max(wall.y0+.02,w.cy-H*.72);p.step('hang',p.d(.5+Math.abs(p.pos[1]-y)/(H*2)),[x,y,W.zOut*1.4],{yaw:PI,ease:1,roped:1});p.act('wipe',1.8,w,{yaw:PI,roped:1,side:w.w*.22})}p.step('climb',p.d(1+Math.abs(top-p.pos[1])/(H*3)),[x,top,W.zOut*1.4],{yaw:PI,ease:1,roped:1});p.S.forEach(s=>s.roped=1);p.shift0=(1-W.sync)*W.rnd()*T;return p.fit(T)},
 ghosts(W,i,n){const T=W.dur,p=new Plan(W);let w=W.pick(0,2)||W.wins[0];const w0=w,A=W.at;p.pos=A.in(w);p.act('fly',.5,w);until(p,T*.72,()=>{const q=near(W,w,p.t,1.5,{k:.5})||W.wins[Math.floor(W.rnd()*W.wins.length)];p.float(w,q);p.act('fly',.6,q);w=q});if(w!==w0)p.float(w,w0);p.shift0=(1-W.sync)*W.rnd()*T;return p.fit(T)},
 ninja(W,i,n){return [SCENES.hop,SCENES.climb,SCENES.roofrun,SCENES.hop,SCENES.ledge][i%5](W,i,n)},
 roofrun(W,i,n){const T=W.dur,p=new Plan(W),{wall,H}=W;const w=[...W.wins].sort((a,b)=>b.cy-a.cy)[Math.floor(W.rnd()*Math.min(6,W.wins.length))],d=W.rnd()<.5?1:-1,x1=w.cx+d*Math.min(wall.w*.4,H*9),X=clamp(x1,wall.x0+H,wall.x1-H);p.hide(T*.3*W.rnd()+.02);p.enter(w,'low').out(w);p.jump(W.at.roof(w.cx+d*H*.6),{win2:w});const m=8;for(let k=1;k<=m;k++)p.go('run',W.at.roof(lerp(w.cx+d*H*.6,X,k/m)),2.8,{yaw:d*PI/2});p.act('idle',.7,null,{yaw:0});const q=W.pick(p.t,3,v=>-Math.hypot(v.cx-X,(v.cy-p.pos[1])));if(q)p.jump(W.at.sill(q),{win:q}).in(q).leave(q,'side');p.hide(.3);if(p.t<T*.75)p.hide(T*.95-p.t);return p.fit(T)},
 // 登録した道。窓の番号か、画面の点を順に通る
 route(W,i,n){const T=W.dur,p=new Plan(W),L=W.stops;if(L.length<2)return SCENES.hop(W,i,n);const {H,wall}=W;let prev=L[0];if(prev.win)p.enter(prev.win,'side').act('idle',.4,prev.win).out(prev.win);else{p.pos=[prev.x,prev.y,W.zOut];p.act('idle',.4,null)}
  for(const s of L.slice(1)){const to=s.win?W.at.sill(s.win):[s.x,s.y,W.zOut],dx=to[0]-p.pos[0],dy=to[1]-p.pos[1];if(Math.abs(dy)<H*.18&&Math.abs(dx)>H*.3)p.go(Math.abs(dx)>H*5?'run':'walk',to,Math.abs(dx)>H*5?2.8:1.5,{win:s.win});else if(Math.abs(dx)<H*.7&&dy>H*.9){p.mount(p.pos[0]).climb(p.pos[0],to[1]);p.step('vault',p.d(.35),to,{win:s.win,arc:H*.1})}else p.jump(to,{win:s.win,win2:prev.win});if(s.win&&W.rnd()<.35)p.act('cheer',.7,s.win,{yaw:0});prev=s}
  if(prev.win)p.in(prev.win).act('wave',1,prev.win,{yaw:0}).leave(prev.win,'side');else p.act('wave',1,null);p.hide(.25);p.shift0=i/n*T;return p.fit(T)}
};
Plan.prototype.float=function(a,b){const A=this.W.at,H=this.W.H,p=A.in(a),q=A.in(b),d=Math.hypot(q[0]-p[0],q[1]-p[1]);return this.step('fly',Math.max(1.1,d/(H*2.2*this.W.speed)),q,{curve:[p,[p[0],p[1],H*.9],[q[0],q[1],H*.9],q],win:b,win2:a,ease:1,yaw:'path',cross:1})};
// 階ごとの足場。窓の下のそろった高さ
export function rowsOf(W){if(W.rows)return W.rows;const L=[];for(const w of [...W.wins].sort((a,b)=>a.y0-b.y0)){const r=L.find(r=>Math.abs(r.y-w.y0)<W.H*.35);if(r){r.w.push(w);r.y=Math.min(r.y,w.y0)}else L.push({y:w.y0,w:[w]})}const m=Math.max(...L.map(r=>r.w.length)),R=L.filter(r=>r.w.length>=Math.max(1,m*.34)).map(r=>({y:Math.max(W.wall.y0+.01,r.y),near:x=>{const s=W.spans(r.y+W.H*.5),q=s.length?s.reduce((a,b)=>b[1]-b[0]>a[1]-a[0]?b:a):[W.wall.x0,W.wall.x1];return clamp(x,q[0],q[1])}}));return W.rows=R.length?R:[{y:W.wall.y0+.01,near:x=>x}]}
// 時刻 t での位置・向き・動作。直前の動作となめらかにつなぐ
const ANG=(a,b,k)=>{let d=((b-a+PI)%TAU+TAU)%TAU-PI;return a+d*k};
export function sample(p,t,W){
 const H=W.H,T=p.T;t=(((t+(p.shift0||0)-(p.shift||0))%T)+T)%T;
 if(p.roof){const r=p.roof,u=((t/T*r.turns+r.off)%1+1)%1,x=lerp(r.x0,r.x1,u),y=W.roofY(x),e=H*.12,sl=(W.roofY(x+e)-W.roofY(x-e))/(2*e);return {x,y,z:W.zOut,yaw:PI/2,tilt:clamp(Math.atan(sl),-.5,.5)*.35,list:[{act:r.act,w:1,p:t/T*Math.max(1,Math.round((r.x1-r.x0)*r.turns/(H*(r.act==='run'?1.5:.95)))),k:0}],speed:1,win:null}}
 let i=0,a=0,b=p.S.length-1;while(a<=b){const m=a+b>>1;if(p.S[m].b<=t)a=m+1;else b=m-1}i=Math.min(a,p.S.length-1);const s=p.S[i],pr=p.S[(i+p.S.length-1)%p.S.length],k=clamp((t-s.a)/Math.max(1e-4,s.b-s.a)),e=s.ease?smooth(0,1,k):s.leap?clamp((k-.14)/.74):k,o={gone:!!s.gone,win:s.win,win2:s.win2,s,k};
 if(s.curve){const [q0,q1,q2,q3]=s.curve,m=1-e,f=j=>m*m*m*q0[j]+3*m*m*e*q1[j]+3*m*e*e*q2[j]+e*e*e*q3[j];o.x=f(0);o.y=f(1)+Math.sin(e*PI)*H*.25;o.z=f(2)}
 else{o.x=lerp(s.from[0],s.to[0],e);o.y=lerp(s.from[1],s.to[1],e)+s.arc*4*e*(1-e);o.z=lerp(s.from[2],s.to[2],s.cross?smooth(.1,.75,k):e);if(s.leap)o.z+=Math.sin(e*PI)*H*.12}
 if(s.side)o.x+=Math.sin(k*TAU*2)*s.side;
 const dist=s.still?0:Math.hypot(s.to[0]-s.from[0],s.to[1]-s.from[1]),yw=q=>q.yaw==='path'?(q.to[0]>q.from[0]?.9:-.9):q.yaw;const tr=clamp((t-s.a)/Math.min(.18,(s.b-s.a)*.5)),w=smooth(0,1,tr);o.yaw=pr.gone||s.gone?yw(s):ANG(yw(pr),yw(s),w);
 const ph=(q,kk,tt)=>{const d=Math.hypot(q.to[0]-q.from[0],q.to[1]-q.from[1]),stride={walk:.95,sneak:.8,run:1.6,naruto:1.7,climb:.62}[q.act];return stride&&d>1e-4&&!q.still?d*kk/(H*stride):W.rate(q.act,tt)};
 o.list=[{act:s.act,w,p:ph(s,k,t),k}];if(w<1&&!pr.gone)o.list.push({act:pr.act,w:1-w,p:ph(pr,1,pr.b),k:1});else o.list[0].w=1;o.speed=dist/Math.max(.05,s.b-s.a)/H/3;o.flip=0;if(s.leap){o.leap=true;o.flipK=k}return o;
}
// 窓ごとの、人がいる時間
export function visits(plans,W){const V=new Map;for(const p of plans){if(p.roof)continue;const sh=(p.shift0||0)-(p.shift||0);for(const s of p.S)if(!s.gone)for(const w of [s.win,s.win2])if(w){if(!V.has(w.id))V.set(w.id,[]);V.get(w.id).push([s.a-sh,s.b-sh])}}
 return (id,t,T,m=.35)=>{let v=0;for(const [a,b] of V.get(id)||[]){for(const o of [-T,0,T]){const x=t+o;v=Math.max(v,smooth(a-m,a-m*.15,x)*(1-smooth(b+m*.15,b+m,x)))}}return v}}
