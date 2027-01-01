import test from 'node:test';import assert from 'node:assert/strict';
import * as E from '../engine.js';import * as P from '../pattern.js';import {sniff} from '../picture.js';
// 小さな絵を文字で描く。# が線
const art=(rows,ink=[0,0,0,255],paper=[0,0,0,0])=>{const w=rows[0].length,h=rows.length,d=new Uint8ClampedArray(w*h*4);rows.forEach((r,y)=>[...r].forEach((c,x)=>d.set(c==='#'?ink:paper,(y*w+x)*4)));return {d,w,h}};
const run=({d,w,h},o={},kind)=>{const k=kind||E.guess(d).kind;return {kind:k,...E.analyze(E.confidence(d,k),w,h,{min:0,...o})}};
const box=(w,h,rects)=>{const a=Array.from({length:h},()=>Array(w).fill('.'));for(const [x0,y0,x1,y1] of rects)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(x===x0||x===x1||y===y0||y===y1)a[y][x]='#';return a.map(r=>r.join(''))};
test('T01 閉じた形：1つ・2区画・入れ子',()=>{assert.equal(run(art(box(40,30,[[5,5,30,20]]))).list.length,1);assert.equal(run(art(box(40,30,[[5,5,18,20],[18,5,30,20]]))).list.length,2);const n=run(art(box(40,30,[[3,3,35,26],[10,10,20,20]])));assert.equal(n.list.length,2);assert.notEqual(n.list[0].color,n.list[1].color)});
test('T01 黒い線・白い線・透過で、同じ結果になる',()=>{const r=box(40,30,[[5,5,18,20],[18,5,30,20]]),a=run(art(r)),b=run(art(r,[0,0,0,255],[255,255,255,255])),c=run(art(r,[255,255,255,255],[0,0,0,255])),e=run(art(r,[255,255,255,255],[0,0,0,0]));assert.deepEqual([a.kind,b.kind,c.kind,e.kind],['alpha','dark','light','alpha']);for(const q of [b,c,e])assert.deepEqual(q.lab,a.lab)});
test('座標：外側は黒、中は塗りの色、線は指定の色',()=>{const p=art(box(40,30,[[5,5,30,20]])),c=E.confidence(p.d,'alpha'),r=E.analyze(c,40,30),o=E.paint(new Uint8ClampedArray(40*30*4),{conf:c,...r},[null,[10,20,30]]),at=(x,y)=>[...o.slice((y*40+x)*4,(y*40+x)*4+4)];assert.deepEqual(at(0,0),[0,0,0,255]);assert.deepEqual(at(4,5),[0,0,0,255]);assert.deepEqual(at(5,5),[255,255,255,255]);assert.deepEqual(at(6,6),[10,20,30,255]);assert.deepEqual(at(29,19),[10,20,30,255]);assert.deepEqual(at(31,20),[0,0,0,255])});
test('T02 切れ目・斜めの線・小さなごみ・画像の端',()=>{
 const g=box(40,30,[[5,5,30,20]]);g[5]=g[5].slice(0,15)+'.'+g[5].slice(16);assert.equal(run(art(g)).list.length,0);assert.equal(run(art(g)).mended,1);assert.equal(run(art(g),{fix:1}).list.length,1);
 const s=Array.from({length:21},(_,y)=>Array.from({length:21},(_,x)=>Math.abs(x-10)+Math.abs(y-10)===8?'#':'.').join(''));assert.equal(run(art(s)).list.length,1); // 1画素の斜めの線からは、もれない
 const t=box(40,30,[[5,5,30,20],[34,3,36,5]]);assert.equal(run(art(t)).list.length,2);assert.equal(run(art(t),{min:16}).list.length,1);assert.equal(run(art(t),{min:16}).noise,1);
 const e=Array.from({length:10},(_,y)=>y===5?'#'.repeat(20):'.'.repeat(20));assert.equal(run(art(e)).list.length,0);assert.equal(run(art(e),{closed:{t:true,l:true,r:true}}).list.length,1);assert.equal(run(art(e),{closed:{t:true,l:true,r:true,b:true}}).list.length,2)});
test('薄い線と、広い黒',()=>{const p=art(box(60,40,[[10,8,30,20],[30,8,50,20]]),[0,0,0,90]);for(let y=0;y<40;y++)for(let x=0;x<60;x++)if(x<6||y<6||x>53||y>33)p.d[(y*60+x)*4+3]=255;const r=run(p);assert.equal(r.list.length,3);assert.equal(r.solid[0],1);assert.equal(r.lab[0],0)});
test('建物の形だけ：中の線で途切れない',()=>{const p=art(box(40,30,[[5,5,18,20],[18,5,30,20]])),c=E.confidence(p.d,'alpha'),r=E.analyze(c,40,30),o=E.stencil(new Uint8ClampedArray(4800),{conf:c,...r},[0,1,1]),a=(x,y)=>o[(y*40+x)*4+3];assert.equal(a(18,10),0);assert.equal(a(0,0),255);const q=E.stencil(new Uint8ClampedArray(4800),{conf:c,...r},[0,1,0]);assert.equal(q[(10*40+25)*4+3],255)});
test('同じ入力なら、同じ番号と色',()=>{const p=art(box(80,30,[[5,5,18,20],[18,5,30,20],[40,3,60,25]]));assert.deepEqual(run(p),run(p))});
test('球の動き：コマ数・つなぎ目・等速',()=>{const o={H:1080,d:108,laps:2};assert.equal(P.frames(10,30),300);assert.equal(P.ballAt(0,300,o),-54);assert.ok(Math.abs(P.ballAt(150,300,o)+54)<1e-6);const step=P.ballAt(1,300,o)-P.ballAt(0,300,o);assert.ok(Math.abs(step-P.speed(o,10)/30)<1e-9);assert.ok(Math.abs(P.ballAt(299,300,o)+step-(1080+54))<1e-6);assert.equal(P.autoBand(1920),60)});
test('縞：左から右へ進み、くり返しのつなぎ目で跳ばない',()=>{
 // 塗った四角を、元の座標へ戻して、その点の色を調べる
 const at=(o,k,N,T,x,y)=>{let m=[1,0],c='';const g={save(){},restore(){},beginPath(){},rect(){},clip(){},transform(a,b){m=[a,b]},set fillStyle(v){this.c=v},get fillStyle(){return this.c},fillRect(X,Y,W,H){const u=x*m[0]+y*m[1],v=-x*m[1]+y*m[0];if(u>=X&&u<X+W&&v>=Y&&v<Y+H)c=this.c}};P.stripes(g,1920,1080,o,k,N,T);return c};
 const [R,B]=P.COLORS;for(const angle of [30,-30,0,60,-60]){const o={band:60,angle,flow:1,colors:P.COLORS},c=Math.cos(angle*Math.PI/180),px=P.drift(o,10)/30;assert.equal(P.pairs(1,10),5);assert.ok(px>0);
  for(const [x,y] of [[700,300],[1700,1070],[3,1000],[1500,5]]){assert.equal(at(o,0,300,10,x,y),at(o,300,300,10,x,y));assert.notEqual(at(o,0,300,10,x,y),at(o,0,300,10,x+60/c,y));assert.equal(at(o,0,300,10,x,y),at(o,10,300,10,x+px*10,y))}}
 assert.equal(P.pairs(0,10),0);assert.equal(at({band:60,angle:30,flow:0,colors:P.COLORS},7,300,10,1,0),R)});
test('種類：窓・枠・壁に分かれ、左右・上下で対称の色になる',()=>{
 const R=[[2,2,197,117]];for(const x of [15,65,115,165])for(const y of [12,50,88])R.push([x,y,x+20,y+18]);const a=run(art(box(200,120,R)),{min:4}),k=q=>a.list.filter(o=>o.kind===q);assert.equal(k('wall').length,1);assert.equal(k('window').length,12);
 const at=(x,y)=>a.list[a.lab[y*200+x]-1].tone,g=[25,75,125,175].map(x=>[20,58,96].map(y=>at(x,y)));assert.deepEqual(g[0],g[3]);assert.deepEqual(g[1],g[2]);for(const c of g)assert.equal(c[0],c[2]);assert.notEqual(g[0][0],g[1][0]);
 const b=run(art(box(200,120,[[2,2,197,117],[40,30,120,80],[40,30,78,80],[78,30,82,80]])),{min:4});assert.deepEqual(b.list.map(o=>o.kind).sort(),['frame','wall','window','window'])});
test('画像でないものを断る',()=>{assert.equal(sniff(new TextEncoder().encode('GIF89a....')),null);assert.equal(sniff(new Uint8Array([0xff,0xd8,0xff,0xe0])),'JPEG')});
