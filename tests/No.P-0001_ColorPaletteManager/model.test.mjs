// 実行：node --test tests/No.P-0001_ColorPaletteManager/model.test.mjs
import test from 'node:test';import assert from 'node:assert/strict';
import * as C from '../../site/Production_Tools/works/No.P-0001_ColorPaletteManager/colors.js?v=7';import * as M from '../../site/Production_Tools/works/No.P-0001_ColorPaletteManager/model.js?v=7';import {medianCut} from '../../site/Production_Tools/works/No.P-0001_ColorPaletteManager/extract.js?v=7';
const make=(...h)=>{const p=M.newPalette('t');h.forEach(x=>M.addColor(p,x));return p};
const grad=(p,...i)=>p.gradients.push({id:M.uid(),name:'g',type:'linear',angle:90,stops:i.map((n,k)=>({colorId:p.colors[n].id,position:k/(i.length-1)}))});
test('色の変換',()=>{
 assert.equal(C.normalizeHex('#abc'),'#AABBCC');assert.equal(C.normalizeHex('00e5ff'),'#00E5FF');for(const x of ['','#12','#GGGGGG','#12345678','red'])assert.equal(C.normalizeHex(x),null);
 assert.deepEqual(C.hexToHsv('#FF0000'),[0,100,100]);assert.deepEqual(C.hexToHsv('#00FF00'),[120,100,100]);assert.deepEqual(C.hexToHsv('#0000FF'),[240,100,100]);
 assert.equal(C.hsvText('#808080'),'0°, 0%, 50%');assert.deepEqual(C.hexToHsv('#000000'),[0,0,0]);
 for(let i=0;i<0xFFFFFF;i+=4099){const h='#'+i.toString(16).padStart(6,'0').toUpperCase();assert.equal(C.hsvToHex(C.hexToHsv(h)),h);assert.ok(C.roundHsv(C.hexToHsv(h))[0]<360)}
 assert.deepEqual(C.findHexes('A #f00, #00FF00 0000ff / #f00 text 12345678'),['#FF0000','#00FF00','#0000FF']);
});
test('色数と禁止色',()=>{
 const p=make('#FF0000','#000000','#FF0000','#00FF00');const spare=M.addColor(p,'#0000FF',{adopt:false});p.constraints.maxColors=2;
 assert.equal(M.check(p).count,3);assert.equal(M.check(p).over,1);p.constraints.includeBlack=false;assert.equal(M.check(p).count,2);assert.equal(M.check(p).over,0);
 p.constraints.bannedColors.push({id:M.uid(),hex:'#0000FF',reason:''});assert.equal(M.check(p).banned.length,0);assert.equal(M.check(p).bannedReserve.length,1);
 grad(p,0,4);assert.equal(M.check(p).count,3);assert.equal(M.check(p).banned.length,1);
 assert.equal(M.removeColor(p,spare.id),false);p.gradients=[];assert.equal(M.removeColor(p,spare.id),true);
 M.release(p,p.colors[0].id);assert.equal(p.colors.length,4);
});
test('写しは独立',()=>{const p=make('#FF0000','#00FF00');grad(p,0,1);const q=M.clone(p);p.colors[0].hex='#123456';assert.equal(q.colors[0].hex,'#FF0000');assert.equal(M.css(q,q.gradients[0]),'linear-gradient(90deg, #FF0000 0%, #00FF00 100%)');M.validate(M.wrap([p,q]))});
test('JSONの往復と拒否',()=>{
 const p=make('#FF0000','#00FF00','#000000');grad(p,2,0,1);p.constraints={maxColors:4,includeBlack:false,bannedColors:[{id:M.uid(),hex:'#ABCDEF',reason:'理由'}]};p.name='<b>名前</b>';
 const text=JSON.stringify(M.wrap([p]));assert.deepEqual(M.parse(text),[p]);
 const breaks=[d=>d.schemaVersion=2,d=>d.format='x',d=>d.palettes[0].colors[1].id=d.palettes[0].colors[0].id,d=>d.palettes[0].defaultSet[0].colorId='none',d=>d.palettes[0].colors[0].hex='red',d=>d.palettes[0].gradients[0].stops[1].position=0,d=>d.palettes[0].gradients[0].stops[1].position=null,d=>d.palettes[0].defaultSet[0].role='toString',d=>d.palettes[0].constraints.maxColors=0,d=>d.palettes[0].chapters=[{}],d=>delete d.palettes[0].colors,d=>d.palettes.push(d.palettes[0])];
 for(const f of breaks){const d=JSON.parse(text);f(d);assert.throws(()=>M.validate(d),Error,f.toString())}
 assert.throws(()=>M.parse('{'));assert.throws(()=>M.parse('null'));
});
test('画像の色',()=>{
 const px=(...l)=>new Uint8ClampedArray(l.flatMap(([c,n])=>Array(n).fill(c).flat()));
 const a=px([[255,0,0,255],50],[[0,255,0,255],30],[[0,0,255,255],20],[[9,9,9,0],99]);
 assert.deepEqual(medianCut(a,3).map(x=>x.hex),['#FF0000','#00FF00','#0000FF']);assert.deepEqual(medianCut(a,3),medianCut(a,3));
 assert.deepEqual(medianCut(px([[18,52,86,255],10]),5),[{hex:'#123456',share:1}]);assert.throws(()=>medianCut(px([[0,0,0,0],4]),5));
 const r=new Uint8ClampedArray(40000).map((_,i)=>i%4===3?255:(i*7919)%256);assert.equal(medianCut(r,12).length,12);
});
