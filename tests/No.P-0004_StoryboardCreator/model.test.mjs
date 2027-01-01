import test from 'node:test';import assert from 'node:assert/strict';
import {GRADES} from '../../site/Production_Tools/works/No.P-0004_StoryboardCreator/kanji.js';
const load=async f=>import('../../site/Production_Tools/works/No.P-0004_StoryboardCreator/'+f);
const W=await load('words.js'),L=await load('layout.js'),I=await load('line.js');
const measure=(t,s)=>[...t].reduce((a,c)=>a+(c.charCodeAt(0)<256?.6:1),0)*s;
const S=(o={})=>({layout:'scene',pages:2,num:true,start:1,memo:true,grade:'free',info:{},...o});
test('配当表の字数と重なり',()=>{assert.deepEqual(GRADES.map(t=>[...t].length),[80,160,200,202,193,191]);assert.equal(new Set(GRADES.join('')).size,1026)});
test('見出しは、どの学年でも使える漢字だけ。全ての形の全ページで確かめる',()=>{for(const [g] of W.LEVELS)for(const layout in L.LAYOUTS)for(const memo of [true,false]){const p=L.sheet(S({layout,grade:g,memo}),measure,3.5);for(let i=0;i<p.pages;i++)for(const o of p.page(i))if(o.t==='text')assert.deepEqual(W.check(o.v,g),[],o.v)}});
test('学年の検査',()=>{
 const q=(t,g)=>W.check(t,g).map(x=>[x.c,x.grade]);
 assert.deepEqual(q('庄内よつば学園',1),[['庄',0],['内',2],['園',2]]);assert.deepEqual(q('作品名',1),[['作',2],['品',3]]);assert.deepEqual(q('作品名',3),[]);assert.deepEqual(q('庄内よつば学園','free'),[]);
 for(let g=1;g<6;g++){assert.deepEqual(W.check(GRADES[g-1],g),[]);assert.equal(W.check(GRADES[g],g).length,GRADES[g].length)}
 assert.equal(q('一',0).length,1);assert.deepEqual(q('かなカナーABC123 !、。・「」',0),[]);
 for(const c of ['々','〆','〇','國','髙','﨑','\uFA19','𠮷','㈱','㍻','㊗'])assert.ok(q(c,6).length,c);assert.ok(q('山\uFE00',6).length);assert.ok(q('山\u{E0100}',6).length);
});
test('枚数と番号：欠け・重なり・余りがない',()=>{for(const layout in L.LAYOUTS)for(const pages of [1,3,100])for(const start of [1,9999]){const p=L.sheet(S({layout,pages,start}),measure,1.78),per=L.LAYOUTS[layout].per;assert.equal(p.pages,pages);let nums=[],pics=0;for(let i=0;i<pages;i++){const o=p.page(i);nums.push(...o.filter(x=>x.t==='text'&&x.s===5&&/^\d+$/.test(x.v)).map(x=>+x.v));const g=o.filter(x=>x.t==='img').length;assert.equal(g,per);pics+=g}assert.deepEqual(nums,layout==='time'?[]:Array.from({length:pages*per},(_,i)=>start+i));assert.equal(pics,pages*per)}
 for(const layout in L.LAYOUTS)assert.ok(!L.sheet(S({layout,num:false}),measure,1.78).page(0).some(x=>x.t==='text'&&/^\d+$/.test(x.v)));
 for(const layout in L.LAYOUTS)for(const [grade] of W.LEVELS){const p=L.sheet(S({layout,grade,pages:100,num:false}),measure,1.78);for(const i of [0,99])assert.equal(p.page(i).filter(o=>o.v?.startsWith(`${i+1}／100`)).length,1)}});
test('全部が余白の内側に収まり、画像の比率が変わらない（文字は上限いっぱい）',()=>{const n={title:40,person:24,work:40,part:60,staff:40,song:80,name:40},info=Object.fromEntries(Object.entries(n).map(([k,v])=>[k,'国'.repeat(v)]));
 for(const layout in L.LAYOUTS)for(const memo of [true,false])for(const dark of [true,false])for(const r of [.3,1,1.78,9])for(const [grade] of W.LEVELS){const p=L.sheet(S({layout,memo,info,grade}),measure,r,dark),a=L.M-.3,o1=p.page(0);assert.ok(!o1.over,JSON.stringify([layout,grade]));for(const o of o1){const len=o.t==='text'?measure(o.v,o.s):0,x=o.x-(o.a==='end'?len:o.a==='middle'?len/2:0),x2=o.t==='line'?Math.max(o.x,o.x2):o.t==='text'?x+len:o.x+o.w,y2=o.t==='line'?Math.max(o.y,o.y2):o.t==='text'?o.y:o.y+o.h,y=o.t==='text'?o.y-o.s*.9:o.y;assert.ok(x>=a&&y>=a&&x2<=p.w-a&&y2<=p.h-a,JSON.stringify([layout,grade,o]));if(o.t==='img')assert.ok(Math.abs(o.w/o.h-r)<1e-6)}}});
test('画像の見分け',()=>{const b=s=>Uint8Array.from(s,c=>c.charCodeAt(0));assert.equal(I.sniff(b('GIF89a..............')),null);assert.equal(I.sniff(b('<svg xmlns=')),null);assert.equal(I.sniff(b('RIFF1234WEBPVP8X1234\x02')),'moving');assert.equal(I.sniff(b('RIFF1234WEBPVP8 1234\x00')),'WebP');assert.equal(I.sniff(b('\x89PNG\r\n\x1a\n\0\0\0\x08acTL\0\0\0\0')),'moving');assert.equal(I.sniff(b('\xff\xd8\xff\xe0')),'JPEG')});
test('塗りの中だけに印が付き、細い線は残る',()=>{const w=60,h=40,d=new Uint8ClampedArray(w*h*4).fill(255),set=(x,y)=>{d[(y*w+x)*4]=d[(y*w+x)*4+1]=d[(y*w+x)*4+2]=0};for(let y=0;y<h;y++)for(let x=0;x<20;x++)set(x,y);for(let y=0;y<h;y++){set(40,y);set(41,y)}const {out}=I.inside(d,w,h,3);assert.equal(out[20*w+10],1);assert.equal(out[20*w+18],0);assert.equal(out[20*w+40],0);assert.equal(out[0],1)});
test('濃さを変えるのは細い線だけ：広い塗りは、ふちまで拾う',()=>{const w=60,h=40,d=new Uint8ClampedArray(w*h*4).fill(255);for(let y=0;y<h;y++)for(const x of [...Array(20).keys(),40])d[(y*w+x)*4]=d[(y*w+x)*4+1]=d[(y*w+x)*4+2]=0;const f=I.fills(d,w,h,3);assert.equal(f[20*w],1);assert.equal(f[20*w+19],1);assert.equal(f[20*w+40],0);assert.equal(f[20*w+25],0)});
