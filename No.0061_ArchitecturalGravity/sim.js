// 建物を舞台にした2Dの剛体シミュレーション（Planck.js = Box2D）。
// 1/120秒の固定刻みで計算し、毎コマの位置を記録する。同じ設定とシードなら、何度再生しても書き出しても同じ動きになる
import * as lib from './vendor/planck.min.js';
const pl=globalThis.planck||lib.default,{Vec2,World,Circle,Box,Polygon,Chain,Edge,RevoluteJoint}=pl,TAU=Math.PI*2,FPS=30;
export const K=2.4; // 壁の座標1を、物理の世界の何mとして扱うか
const v2=(x,y)=>new Vec2(x*K,y*K);
export class Sim{
 constructor({gravity,frames,max=400,rand,sub=4,mutual=true}){
  Object.assign(this,{gravity,frames,rand,sub,mutual});this.world=new World({gravity:new Vec2(0,0),allowSleep:true});this.bodies=[];this.statics=[];this.done=-1;this.max=max;
  this.X=new Float32Array(max*frames*4);this.count=0;this.hits=[];this.glow=new Map;this.spawns=[];this.holes=[];this.movers=[];this.hooks=[];this.box=null;this.killed=0;
  this.world.on('post-solve',(c,imp)=>{const n=imp.normalImpulses[0]||0,A=c.getFixtureA(),B=c.getFixtureB(),a=A.getUserData()||A.getBody().getUserData(),b=B.getUserData()||B.getBody().getUserData();const dyn=A.getBody().isDynamic()?A.getBody():B.getBody(),v=n/Math.max(1e-4,dyn.getMass());if(v<1.1*K*.5)return;const m=c.getWorldManifold(null);if(!m?.points?.[0])return;const p=m.points[0],pw=Math.min(1,v/(9*K*.5));for(const u of [a,b])if(u?.region!==undefined)(this.fresh??=[]).push([u.region,pw]);const who=dyn.getUserData()?.i??-1,last=this.last??=new Map;if(this.now>=0&&pw>.12&&this.hits.length<4000&&!(this.now-last.get(who)<6)&&last.set(who,this.now))this.hits.push({f:this.now,x:p.x/K,y:p.y/K,p:pw,b:(a?.i??b?.i)??0})});
 }
 // 動かない形。loops は壁の座標の輪郭
 solid(points,{region,bounce=.3,friction=.5,open=false}={}){const p=points.filter((v,i)=>{const n=points[(i+1)%points.length];return Math.hypot(v[0]-n[0],v[1]-n[1])>.02}).map(v=>v2(...v));if(p.length<(open?2:3))return;const b=this.world.createBody();b.createFixture({shape:new Chain(p,!open),friction,restitution:bounce,userData:{region}});this.statics.push(b);return b}
 slab(cx,cy,w,h,a,{region,bounce=.3,friction=.5}={}){const b=this.world.createBody({position:v2(cx,cy),angle:a||0});b.createFixture({shape:new Box(w/2*K,h/2*K),friction,restitution:bounce,userData:{region}});this.statics.push(b);return b}
 // 動く物を登録する。kind: ball / box / gem / bar
 add(d){
  if(this.count>=this.max)return null;const i=this.count++,o={i,...d,alive:!d.at,scale:1,s:d.s??1};this.bodies.push(o);
  const make=(x,y,vx=0,vy=0,a=0,w=0)=>{const b=this.world.createBody({type:d.type||'dynamic',position:v2(x,y),angle:a,angularVelocity:w,linearVelocity:v2(vx,vy),linearDamping:d.damp||0,angularDamping:d.adamp??.15,bullet:!!d.bullet});const f={density:d.density||1,friction:d.friction??.4,restitution:d.bounce??.4,filterGroupIndex:this.mutual||d.solid?0:-1,userData:{i}};
   if(d.kind==='ball')b.createFixture({shape:new Circle(d.r*K),...f});else if(d.kind==='gem'){const n=6;b.createFixture({shape:new Polygon(Array.from({length:n},(_,j)=>v2(Math.cos(j/n*TAU)*d.r,Math.sin(j/n*TAU)*d.r))),...f})}else if(d.kind==='cross')for(const t of [0,Math.PI/2])b.createFixture({shape:new Box(d.w/2*K,d.h/2*K,new Vec2(0,0),t),...f});else b.createFixture({shape:new Box(d.w/2*K,d.h/2*K),...f});b.setUserData({i,region:d.region});o.body=b;o.alive=true;o.scale=1;o.age=0;return b};
  o.make=make;if(!d.at)make(d.x,d.y,d.vx,d.vy,d.a,d.spin);else this.spawns.push({t:d.at,o});return o;
 }
 kill(o){if(o.body){this.world.destroyBody(o.body);o.body=null}o.alive=false}
 pin(o,ax,ay){const g=this.world.createBody({position:v2(ax,ay)});this.world.createJoint(new RevoluteJoint({},g,o.body,v2(ax,ay)));return g}
 write(f){const {X,max}=this;for(let i=0;i<this.count;i++){const o=this.bodies[i],k=(f*max+i)*4;if(!o.alive||!o.body){X[k+3]=0;continue}const p=o.body.getPosition();X[k]=p.x/K;X[k+1]=p.y/K;X[k+2]=o.body.getAngle();X[k+3]=o.scale}
  const g={};const prev=this.glow.get(f-1)||{};for(const k in prev){const v=prev[k]*.86;if(v>.01)g[k]=v}for(const [r,p] of this.fresh||[])g[r]=Math.min(1.6,(g[r]||0)+p);this.fresh=null;this.glow.set(f,g)}
 // f コマ目まで計算を進める
 run(f,budget=1e9){
  f=Math.min(f,this.frames-1);const t0=performance.now(),dt=1/FPS/this.sub;
  while(this.done<f){
   const n=this.done+1;this.now=n;
   if(n>0)for(let s=0;s<this.sub;s++){
    const t=(n-1+(s+1)/this.sub)/FPS,g=this.gravity(t);this.world.setGravity(new Vec2(g[0]*K,g[1]*K));if(this.g0&&(Math.abs(g[0]-this.g0[0])+Math.abs(g[1]-this.g0[1]))>.02)for(const o of this.bodies)o.body?.setAwake(true);this.g0=g;
    while(this.spawns.length&&this.next()<=t){const {o}=this.spawns.pop();o.start?o.start(o):o.make(o.x,o.y,o.vx,o.vy,o.a,o.spin)}
    for(const h of this.hooks)h(t,dt,this);
    if(this.holes.length)for(const o of this.bodies){if(!o.body||o.type==='kinematic'||o.fixed)continue;if(o.out>t){o.scale=Math.min(1,o.scale+dt*3);continue}const p=o.body.getPosition(),x=p.x/K,y=p.y/K;let best=null,bd=1e9;for(const h of this.holes){const d=Math.hypot(h.x-x,h.y-y);if(d<bd){bd=d;best=h}}const h=best;if(!h)continue;if(bd<h.R){const k=h.k*o.body.getMass()*K/(.35+bd/h.R*1.6),nx=(h.x-x)/(bd||1),ny=(h.y-y)/(bd||1);o.body.applyForceToCenter(new Vec2((nx-ny*h.swirl)*k,(ny+nx*h.swirl)*k),true);const v=o.body.getLinearVelocity();o.body.applyForceToCenter(new Vec2(-v.x*o.body.getMass()*h.drag,-v.y*o.body.getMass()*h.drag),true)}if(bd<h.r){o.scale-=dt*3.2;if(o.scale<=.02){(this.fresh??=[]).push([h.region,.35]);this.swallow?.(o,h,t);if(o.body&&o.scale<=.02)this.kill(o)}}else if(o.scale<1)o.scale=Math.min(1,o.scale+dt*3)}
    this.world.step(dt,8,4);
    const cap=46*K*.5;for(const o of this.bodies){if(!o.body)continue;const v=o.body.getLinearVelocity(),l=v.length();if(l>cap)o.body.setLinearVelocity(v.clone().mul(cap/l));const p=o.body.getPosition(),b=this.box;if(b&&(p.y/K<b.y0||p.x/K<b.x0||p.x/K>b.x1||p.y/K>b.y1)){this.kill(o);this.lost?.(o,t)}}
   }
   this.write(n);this.done=n;if(performance.now()-t0>budget)break;
  }
  return this.done>=f;
 }
 next(){if(!this.sorted){this.spawns.sort((a,b)=>b.t-a.t);this.sorted=true}return this.spawns.at(-1).t}
 at(f,i,out){const a=Math.max(0,Math.min(this.frames-1,Math.floor(f))),b=Math.min(this.frames-1,a+1),k=Math.min(1,Math.max(0,f-a)),X=this.X,p=(a*this.max+i)*4,q=(b*this.max+i)*4;const s0=X[p+3],s1=X[q+3];out.s=s0&&s1?s0+(s1-s0)*k:0;if(!s0&&s1){out.s=0}if(s0&&!s1&&k<.5)out.s=s0;const w=s0&&s1?k:0,jump=Math.abs(X[q]-X[p])+Math.abs(X[q+1]-X[p+1])>3?0:w;out.x=X[p]+(X[q]-X[p])*jump;out.y=X[p+1]+(X[q+1]-X[p+1])*jump;out.a=X[p+2]+(X[q+2]-X[p+2])*jump;return out}
 lamp(f,id){const a=this.glow.get(Math.floor(f));return a?.[id]||0}
}
