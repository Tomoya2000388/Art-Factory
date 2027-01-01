import test from 'node:test';import assert from 'node:assert/strict';import {analyze,RATE} from '../../site/Production_Tools/works/No.P-0002_BeatAnalyzer/dsp.js';
const make=(sec,f)=>{const x=new Float32Array(Math.round(sec*RATE));f((t,a=.8,hz=1500,d=.02)=>{const s=Math.round(t*RATE);for(let i=0;i<d*6*RATE&&s+i<x.length;i++)x[s+i]+=a*Math.sin(2*Math.PI*hz*i/RATE)*Math.exp(-i/RATE/d)},x);return x};
const clicks=(bpm,sec,off=.37)=>make(sec,hit=>{for(let n=0;off+n*60/bpm<sec;n++)hit(off+n*60/bpm)});
for(const bpm of [60,90,120,137.5,180])test(`一定テンポ ${bpm}`,()=>{
 const r=analyze(clicks(bpm,30));const T=60/bpm;console.log(bpm,r.bpm,r.anchor,r.confidence,r.candidates.map(c=>c.bpm+':'+c.score).join(' '));
 assert.ok(Math.abs(r.bpm-bpm)<=.2);assert.ok(Math.abs(r.anchor-.37)<.02);
 let hit=0,n=0;for(let t=.37;t<30;t+=T){n++;if(r.onsets.some(o=>Math.abs(o.t-t)<.06))hit++}assert.ok(hit/n>=.95);
});
for(const bpm of [120,137.5])test(`5分の終わりでのずれ ${bpm}`,()=>{const r=analyze(clicks(bpm,300)),n=Math.floor((300-.37)*bpm/60),d=Math.abs(r.anchor+n*60/r.bpm-(.37+n*60/bpm));console.log('drift ms',d*1000);assert.ok(d<=.05)});
test('ドラム風（四つ打ち＋裏のハイハット）',()=>{const x=make(60,hit=>{for(let n=0;n<120;n++){const t=.5+n*60/126;if(t<60){hit(t,.9,60,.08);hit(t+30/126,.3,6000,.01);if(n%2)hit(t,.5,1800,.05)}}});const r=analyze(x);console.log(r.bpm,r.anchor,r.confidence);assert.ok(Math.abs(r.bpm-126)<.05);assert.ok(Math.abs(r.anchor-.5)<.03)});
test('無音・正弦波・雑音・短い音',()=>{
 assert.equal(analyze(new Float32Array(RATE*10)).bpm,null);assert.equal(analyze(new Float32Array(0)).bpm,null);
 const s=analyze(Float32Array.from({length:RATE*20},(_,i)=>.5*Math.sin(i*440*2*Math.PI/RATE)));console.log('sine',s.bpm,s.confidence,s.onsets.length);assert.notEqual(s.confidence,'high');
 let q=1;const n=analyze(Float32Array.from({length:RATE*30},()=>((q=q*16807%2147483647)/2147483647-.5)));console.log('noise',n.bpm,n.confidence,n.onsets.length);assert.ok(['low','unavailable'].includes(n.confidence));
 assert.equal(analyze(clicks(120,3)).bpm,null);
});
test('だんだん速くなる曲は、自信を高いと言わない',()=>{const x=make(60,hit=>{let t=.4,b=100;while(t<60){hit(t);t+=60/b;b+=.4}});const r=analyze(x);console.log('accel',r.bpm,r.confidence,r.debug?.steady);assert.notEqual(r.confidence,'high')});
test('見本の曲：裏拍のベースやハイハットに引っぱられない',async()=>{const {synth,DEMO}=await import('../../site/Production_Tools/works/No.P-0002_BeatAnalyzer/demo.js'),t=Date.now(),x=synth(RATE);console.log('synth ms',Date.now()-t);const r=analyze(x);console.log('demo',r.bpm,r.anchor,r.confidence,r.debug);assert.equal(r.bpm,DEMO.bpm);assert.ok(Math.abs(r.anchor-DEMO.start)<.02);assert.notEqual(r.confidence,'low')});
test('音の種類と盛り上がり：見本の曲',async()=>{const {synth,DEMO}=await import('../../site/Production_Tools/works/No.P-0002_BeatAnalyzer/demo.js'),r=analyze(synth(RATE)),T=60/DEMO.bpm,n={low:0,clap:0,hat:0},wrong=[];
 for(const o of r.onsets.filter(o=>o.z>=2.5)){const q=Math.round((o.t-DEMO.start)/T*4),part=Math.floor(q/128),b=((q%16)+16)%16;if(part===2||part>3)continue;if(b%4===0&&o.k&1)n.low++;if((part===1||part===3)&&(b===4||b===12)&&o.k&2)n.clap++;if(b%4&&o.k&4)n.hat++;if(b%4&&o.k&2)wrong.push(o.t)}
 console.log(n,'wrong',wrong.length);assert.ok(n.low>=94&&n.clap===32&&n.hat>=90&&wrong.length<=6);const at=t=>r.lift[Math.round(t*4)];assert.ok(at(24)>.6&&at(40)<.35&&at(54)>.6)});
