import {createGL,rgb} from '../No.0000_Home/studio/glkit.js?v=20261231-14';
import {createStage,sphere,put,mul,move,scale,turn} from '../No.0000_Home/studio/stage3d.js?v=20261229-3';
import {random} from '../No.0000_Home/studio/workbench.js?v=20261231-14';
import {createCreature,mutate,blend} from './creature.js?v=20261231-14';
const TAU=Math.PI*2;
function cone(){const p=[],n=[],idx=[],N=5;for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU,o=p.length/3;p.push(Math.cos(a),Math.sin(a),0,Math.cos(b),Math.sin(b),0,0,0,1);for(const q of [a,b,(a+b)/2])n.push(Math.cos(q),Math.sin(q),.1);idx.push(o,o+1,o+2)}return {pos:new Float32Array(p),nor:new Float32Array(n),idx:new Uint16Array(idx)}}
export function createEngine(){
 const kit=createGL(),stage=createStage(kit),maker=createCreature(),slots=[],one=new Float32Array(20);
 const slot=i=>slots[i]??={body:null,arms:null,frill:null,balls:stage.mesh(sphere(1,16,10)),hair:stage.mesh(cone())};
 return {canvas:kit.canvas,resize(w,h){kit.resize(w,h);stage.resize(w,h)},
  render(s,m){
   const colors={body:s.colors.map(rgb),arms:s.armColors.map(rgb),organs:s.organColors.map(rgb)},items=[],n=s.count,view=m.view(),asp=view.aspect;let id=0;
   const cyc=s.divide==='cycle'?m.phase('divide',TAU/s.divideSec)/TAU%1:0,split=s.divide==='cycle'?(cyc<.12?0:Math.min(1,(cyc-.12)/.6)):s.divide==='fixed'?s.divideAmt:0,sp=split*split*(3-2*split);
   const evo=s.evolve>0?m.wave('evolve',s.evolveSec):0;
   for(let i=0;i<n;i++){
    const r=random(s.seed*13+i),ph=r()*TAU,seed=s.seed+i*17,quality=n>6?.5:n>2?.7:1;
    let g=mutate(s,seed,s.mutation);if(evo>0)g=blend(g,mutate(s,seed+5000,s.evolve),evo);
    const w={pulse:m.phase('pulse',s.pulseSpeed*2.4)+ph,swim:m.phase('swim',s.moveSpeed*1.6)+ph,arm:m.phase('arm',s.moveSpeed*2)+ph,glow:m.phase('glow',s.glowSpeed*2)+ph};
    const dev=Math.min(1,Math.max(0,m.enter*(n>1?1.4:1)-(n>1?.4*i/n:0))),out=1-m.exit*m.exit,k=(n>1?(.62+.5*r())*Math.pow(n,-.36)*1.25:1)*s.bodySize*(.22+.78*dev)*out;
    const px=n>1?(((i*.6180339+.3)%1)*2-1)*Math.max(1.55,view.dist*.27)*asp*.85:0,py=n>1?(((i*.7548777+.5)%1)*2-1)*Math.max(1.25,view.dist*.2):0,pz=n>1?(((i*.5698402)%1)*2-1)*1.8:0;
    const fl=s.drift*.18,x=px+Math.sin(w.swim*1+ph)*fl,y=py+Math.sin(w.swim+ph*2)*fl+(s.bell>.4?Math.sin(w.pulse-1)*.05*s.pulse:0)+m.exit*(s.exitStyle==='swim'?m.exit*5:0),tilt=turn(0,0,1,s.tilt*Math.PI/180+Math.sin(w.swim+1)*.1*s.drift+(n>1?(r()-.5)*1.1:0)),place=mul(move(x,y,pz),mul(tilt,mul(turn(0,1,0,m.phase('spin',s.spin*.5)+(n>1?ph:0)),scale(k))));
    for(const sign of sp>.001?[1,-1]:[1]){
     const q=slot(id++),b=maker.build({g:sp>.001?{...g,bell:0}:g,s,w:sign<0?{...w,arm:w.arm+1}:w,seed,split:sp,sign,colors,dev,quality});
     for(const name of ['body','arms','frill']){const d=b[name];if(!d.idx.length){if(q[name])q[name].count=0;continue}q[name]=q[name]?q[name].update(d):stage.mesh(d);put(one,0,place,[1,1,1],s.neon,name==='body'?s.bodyAlpha:1);q[name].place(one);q[name].finish=name==='body'?Number(s.finish):name==='frill'?7:Number(s.armFinish);items.push(q[name])}
     const nest=(a,c)=>{for(let j=0;j<c;j++){const o=j*20,t=mul(place,a.subarray(o,o+12));for(let e=0;e<12;e++)a[o+e]=t[e]}};
     nest(b.balls,b.ballCount);nest(b.hair,b.hairCount);
     if(b.ballCount){q.balls.place(b.balls,b.ballCount);q.balls.finish=1;items.push(q.balls)}if(b.hairCount){q.hair.place(b.hair,b.hairCount);q.hair.finish=Number(s.armFinish);items.push(q.hair)}
    }
   }
   stage.render(items,{view,finish:Number(s.finish),lightYaw:s.lightYaw,lightPitch:s.lightPitch,rough:s.rough,shadow:.55,radius:4,bright:s.bright,depthMap:m.output==='depth'});return kit.canvas;
  }};
}
